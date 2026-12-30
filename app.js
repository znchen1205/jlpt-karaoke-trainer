// JLPT 卡拉OK口說特訓機 - 核心互動引擎
(function () {
  "use strict";

  const SMALL_KANA = new Set("ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ".split(""));

  // 將片假名轉為平假名以便統一語音比對
  function kataToHira(str) {
    return str.replace(/[\u30a1-\u30f6]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0x60);
    });
  }

  // 解析單一詞塊的假名與重音核「＼」，輸出每一拍(Mora)的高低音(H/L)與下降點
  function parseReadingToMoras(rawReading) {
    const normalized = rawReading
      .replace(/[\\／'/]/g, "＼")
      .replace(/[、。！？!?.,「」『』（）()・]/g, "")
      .trim();
    const moras = [];

    for (let i = 0; i < normalized.length; i++) {
      const ch = normalized[i];
      if (ch === "＼") {
        if (moras.length > 0) {
          moras[moras.length - 1].dropAfter = true;
        }
        continue;
      }
      if (/\s/.test(ch)) continue;

      if (SMALL_KANA.has(ch) && moras.length > 0) {
        moras[moras.length - 1].text += ch;
        moras[moras.length - 1].hira = kataToHira(moras[moras.length - 1].text);
      } else {
        moras.push({
          text: ch,
          hira: kataToHira(ch),
          dropAfter: false,
          pitch: "L",
          spokenHit: false,
          spokenWrong: null,
          spokenMissed: false,
          userPitchNorm: null,
          userPitchSt: null,
          userPitchMismatch: null,
          extraBefore: [],
          extraAfter: []
        });
      }
    }

    // 計算東京標準語高低音軌 (單一アクセント句，亦相容多核輸入)
    const firstDrop = moras.findIndex((m) => m.dropAfter);
    if (moras.length === 1) {
      moras[0].pitch = firstDrop === 0 ? "H" : "L";
    } else if (firstDrop === -1) {
      // 平板型 [0]：第 1 拍低，第 2 拍起全高
      moras[0].pitch = "L";
      for (let i = 1; i < moras.length; i++) moras[i].pitch = "H";
    } else if (firstDrop === 0) {
      // 頭高型 [1]：第 1 拍高，第 2 拍起全低
      moras[0].pitch = "H";
      for (let i = 1; i < moras.length; i++) moras[i].pitch = "L";
    } else {
      // 中高／尾高型 [k]：第 1 拍低，第 2 ~ k 拍高，k+1 拍起低
      moras[0].pitch = "L";
      for (let i = 1; i <= firstDrop; i++) moras[i].pitch = "H";
      for (let i = firstDrop + 1; i < moras.length; i++) moras[i].pitch = "L";
    }

    return {
      moras,
      accentNumber: firstDrop === -1 ? 0 : firstDrop + 1
    };
  }

  // ==================== 狀態管理 ====================
  const DONE_STORAGE_KEY = "jlpt_karaoke_done_ids";
  function loadDoneIds() {
    try {
      const arr = JSON.parse(localStorage.getItem(DONE_STORAGE_KEY) || "[]");
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }
  function saveDoneIds(set) {
    try {
      localStorage.setItem(DONE_STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {}
  }

  function questionHasTag(q, cat) {
    if (cat === "ALL") return true;
    if (Array.isArray(q.tags)) return q.tags.includes(cat);
    return q.category === cat;
  }

  const state = {
    allQuestions: [...(window.JLPT_QUESTIONS || [])],
    filteredQuestions: [],
    currentIndex: 0,
    levelFilter: "ALL",
    catFilter: "ALL",
    catalogLevelFilter: "ALL",
    doneIds: loadDoneIds(),
    displayMode: "blind", // 'blind' | 'pitch-only' | 'karaoke'
    showGrammarHint: false,
    peekFirstChunk: false,
    revealedCurrent: false,
    peekedChunks: new Set(),
    parsedChunks: [],
    flatMoras: [],
    streak: 0,
    completedCurrent: false,

    // 語音辨識與錄音／靜音鍵盤模式
    isListening: false,
    isKeyboardMode: false,
    isComposingIME: false,
    lastInputSource: "voice",
    hasRecordedAttempt: false,
    isPlayingUserAudio: false,
    isComparingAB: false,
    abCompareTimer: null,
    userAudioWatchdog: null,
    userAudioRafId: null,
    userSpeechWindow: null,
    lastPitchFrames: null,
    liveF0Frames: [],
    liveF0Nodes: null,
    aiReport: null,
    selectedIssueChunkIndex: null,
    speakingChunkIndex: null,
    recordStartMs: 0,
    lastRecordDurationMs: 0,
    karaokeEndWatchdog: null,
    recognition: null,
    mediaRecorder: null,
    activeMicStream: null,
    realtimeTranscriber: null,
    committedSpeechPrefix: "",
    recordedChunks: [],
    lastAudioBlob: null,
    lastRawTranscript: "",
    userAudioUrl: null,
    userAudioEl: null,
    liveCoach: null,

    // TTS 卡拉OK滾動
    isPlayingKaraoke: false,
    karaokeRafId: null,
    countInTimer: null,
    voices: [],
    audioCtx: null
  };

  // ==================== DOM 參照 ====================
  const els = {
    btnFilterToggle: document.getElementById("btnFilterToggle"),
    filterSummaryText: document.getElementById("filterSummaryText"),
    filterDrawer: document.getElementById("filterDrawer"),
    promptBox: document.getElementById("promptBox"),
    levelFilters: document.getElementById("levelFilters"),
    categoryFilters: document.getElementById("categoryFilters"),
    questionBadges: document.getElementById("questionBadges"),
    streakBadge: document.getElementById("streakBadge"),
    questionCounter: document.getElementById("questionCounter"),
    chinesePrompt: document.getElementById("chinesePrompt"),
    modeTabs: document.querySelectorAll(".mode-tab"),
    btnGrammarHint: document.getElementById("btnGrammarHint"),
    grammarHintDrawer: document.getElementById("grammarHintDrawer"),
    hintGrammarText: document.getElementById("hintGrammarText"),
    hintAccentText: document.getElementById("hintAccentText"),
    countInBanner: document.getElementById("countInBanner"),
    karaokeTrack: document.getElementById("karaokeTrack"),
    micIndicator: document.getElementById("micIndicator"),
    micStatusText: document.getElementById("micStatusText"),
    pitchMiniLegend: document.getElementById("pitchMiniLegend"),
    btnQuickKeyboard: document.getElementById("btnQuickKeyboard"),
    quickKeyboardLabel: document.getElementById("quickKeyboardLabel"),
    accuracyScore: document.getElementById("accuracyScore"),
    inlineDiagBox: document.getElementById("inlineDiagBox"),
    inlineDiagTitle: document.getElementById("inlineDiagTitle"),
    btnInlineDiagAction: document.getElementById("btnInlineDiagAction"),
    inlineDiagBody: document.getElementById("inlineDiagBody"),
    transcriptRow: document.getElementById("transcriptRow"),
    liveTranscript: document.getElementById("liveTranscript"),
    diagnosticTip: document.getElementById("diagnosticTip"),
    manualInputRow: document.getElementById("manualInputRow"),
    manualJapaneseInput: document.getElementById("manualJapaneseInput"),
    btnSubmitManual: document.getElementById("btnSubmitManual"),
    postRecordBar: document.getElementById("postRecordBar"),
    btnPrev: document.getElementById("btnPrev"),
    btnNext: document.getElementById("btnNext"),
    btnSpeak: document.getElementById("btnSpeak"),
    btnSpeakLabel: document.getElementById("btnSpeakLabel"),
    btnPlayKaraoke: document.getElementById("btnPlayKaraoke"),
    btnPlayLabel: document.getElementById("btnPlayLabel"),
    btnReplayUser: document.getElementById("btnReplayUser"),
    btnCompareAB: document.getElementById("btnCompareAB"),
    btnRedoQuestion: document.getElementById("btnRedoQuestion"),
    speedSelect: document.getElementById("speedSelect"),
    voiceSelect: document.getElementById("voiceSelect"),
    chkCountIn: document.getElementById("chkCountIn"),
    btnToggleManual: document.getElementById("btnToggleManual"),
    btnShuffle: document.getElementById("btnShuffle"),
    btnAddCustom: document.getElementById("btnAddCustom"),
    analysisCard: document.getElementById("analysisCard"),
    pitchNotationSummary: document.getElementById("pitchNotationSummary"),
    ansFullKanji: document.getElementById("ansFullKanji"),
    ansBreakdown: document.getElementById("ansBreakdown"),
    ansTrap: document.getElementById("ansTrap"),
    customModal: document.getElementById("customModal"),
    btnCloseModal: document.getElementById("btnCloseModal"),
    btnSaveCustom: document.getElementById("btnSaveCustom"),
    customZh: document.getElementById("customZh"),
    customLevel: document.getElementById("customLevel"),
    customCat: document.getElementById("customCat"),
    customSurface: document.getElementById("customSurface"),
    customReading: document.getElementById("customReading"),
    customHint: document.getElementById("customHint"),
    // Gemini & Catalog UI
    btnOpenCatalog: document.getElementById("btnOpenCatalog"),
    catalogModal: document.getElementById("catalogModal"),
    btnCloseCatalogModal: document.getElementById("btnCloseCatalogModal"),
    catalogSearchInput: document.getElementById("catalogSearchInput"),
    catalogLevelTabs: document.getElementById("catalogLevelTabs"),
    catalogSummary: document.getElementById("catalogSummary"),
    catalogList: document.getElementById("catalogList"),
    btnGeminiSettings: document.getElementById("btnGeminiSettings"),
    apiKeyStatusDot: document.getElementById("apiKeyStatusDot"),
    btnToggleLivePanel: document.getElementById("btnToggleLivePanel"),
    btnGeminiGrade: document.getElementById("btnGeminiGrade"),
    btnGeminiGenerate: document.getElementById("btnGeminiGenerate"),
    geminiGradeCard: document.getElementById("geminiGradeCard"),
    geminiGradeContent: document.getElementById("geminiGradeContent"),
    btnCloseGradeCard: document.getElementById("btnCloseGradeCard"),
    geminiLivePanel: document.getElementById("geminiLivePanel"),
    liveConnBadge: document.getElementById("liveConnBadge"),
    btnLiveConnect: document.getElementById("btnLiveConnect"),
    btnLiveSyncQ: document.getElementById("btnLiveSyncQ"),
    btnCloseLivePanel: document.getElementById("btnCloseLivePanel"),
    liveTranscriptLog: document.getElementById("liveTranscriptLog"),
    liveTextInput: document.getElementById("liveTextInput"),
    btnLiveSendText: document.getElementById("btnLiveSendText"),
    geminiSettingsModal: document.getElementById("geminiSettingsModal"),
    btnCloseGeminiModal: document.getElementById("btnCloseGeminiModal"),
    geminiApiKeyInput: document.getElementById("geminiApiKeyInput"),
    geminiRestModelInput: document.getElementById("geminiRestModelInput"),
    geminiLiveModelInput: document.getElementById("geminiLiveModelInput"),
    geminiTopicPromptInput: document.getElementById("geminiTopicPromptInput"),
    btnClearGeminiKey: document.getElementById("btnClearGeminiKey"),
    btnSaveGeminiSettings: document.getElementById("btnSaveGeminiSettings")
  };

  // ==================== 音效合成器 (節拍器 & 過關音效) ====================
  function ensureAudioCtx() {
    if (!state.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) state.audioCtx = new Ctx();
    }
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }
    return state.audioCtx;
  }

  function playMetronomeClick(isGoBeat) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isGoBeat ? 880 : 587.33, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }

  function playSuccessChime() {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.07;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  // ==================== 題庫篩選與載入 ====================
  const LEVEL_LABELS = { ALL: "全部", N5: "N5", N4: "N4", N3: "N3", N2: "N2" };
  const CAT_LABELS = { ALL: "綜合", verb: "動詞", keigo: "敬語", grammar: "文法" };

  function updateFilterCounts() {
    els.levelFilters.querySelectorAll(".chip").forEach((btn) => {
      const lvl = btn.dataset.level;
      const count = state.allQuestions.filter((q) => lvl === "ALL" || q.level === lvl).length;
      btn.innerHTML = `${LEVEL_LABELS[lvl] || lvl}<span class="chip-count">${count}</span>`;
    });

    els.categoryFilters.querySelectorAll(".chip").forEach((btn) => {
      const cat = btn.dataset.cat;
      const count = state.allQuestions.filter((q) => {
        const matchLvl = state.levelFilter === "ALL" || q.level === state.levelFilter;
        return matchLvl && questionHasTag(q, cat);
      }).length;
      btn.innerHTML = `${CAT_LABELS[cat] || cat}<span class="chip-count">${count}</span>`;
      btn.classList.toggle("empty-cat", count === 0);
    });

    if (els.filterSummaryText) {
      els.filterSummaryText.textContent = `${LEVEL_LABELS[state.levelFilter] || state.levelFilter}・${CAT_LABELS[state.catFilter] || state.catFilter}`;
    }
  }

  function applyFilters(preserveQuestionId) {
    updateFilterCounts();

    let matched = state.allQuestions.filter((q) => {
      const matchLevel = state.levelFilter === "ALL" || q.level === state.levelFilter;
      return matchLevel && questionHasTag(q, state.catFilter);
    });

    // 若該級別＋特訓組合剛好為 0 題（如 N5＋敬語實戰），自動放寬為跨級別該特訓並提示
    if (matched.length === 0) {
      matched = state.allQuestions.filter((q) => questionHasTag(q, state.catFilter));
      if (matched.length > 0) {
        state.levelFilter = "ALL";
        els.levelFilters.querySelectorAll(".chip").forEach((c) => {
          c.classList.toggle("active", c.dataset.level === "ALL");
        });
        updateFilterCounts();
      } else {
        matched = [...state.allQuestions];
      }
    }

    state.filteredQuestions = matched;
    if (preserveQuestionId) {
      const foundIdx = matched.findIndex((q) => q.id === preserveQuestionId);
      state.currentIndex = foundIdx >= 0 ? foundIdx : 0;
    } else {
      state.currentIndex = 0;
    }
    loadCurrentQuestion();
  }

  function getCurrentQuestion() {
    return state.filteredQuestions[state.currentIndex];
  }

  function setKeyboardMode(enabled, shouldFocus) {
    state.isKeyboardMode = Boolean(enabled);
    if (state.isKeyboardMode && state.isListening) {
      stopListening(false);
    }
    if (els.manualInputRow) {
      els.manualInputRow.classList.toggle("hidden", !state.isKeyboardMode);
    }
    if (els.btnQuickKeyboard) {
      els.btnQuickKeyboard.classList.toggle("active", state.isKeyboardMode);
    }
    if (els.quickKeyboardLabel) {
      els.quickKeyboardLabel.textContent = state.isKeyboardMode ? "打字中" : "打字";
    }
    if (els.btnToggleManual) {
      els.btnToggleManual.textContent = state.isKeyboardMode ? "收起鍵盤" : "鍵盤輸入";
    }
    if (state.isKeyboardMode) {
      if (!state.hasRecordedAttempt) {
        els.micStatusText.textContent = els.manualJapaneseInput.value.trim()
          ? "打字輸入中（按送出對答案）"
          : "靜音打字待命";
      }
      if (shouldFocus && els.manualJapaneseInput) {
        els.manualJapaneseInput.focus();
      }
    } else if (!state.isListening && !state.hasRecordedAttempt) {
      els.micStatusText.textContent = "待命中";
    }
  }

  function updatePostRecordBarVisibility() {
    if (!els.postRecordBar) return;
    const show = !state.isListening && state.hasRecordedAttempt;
    els.postRecordBar.classList.toggle("hidden", !show);
    const isPureKeyboardReview =
      state.lastInputSource === "keyboard" && !state.userAudioUrl && !state.lastAudioBlob;
    els.postRecordBar.classList.toggle("keyboard-only-review", isPureKeyboardReview);
  }

  function loadCurrentQuestion() {
    stopKaraokePlayback();
    stopUserAudioPlayback();
    if (state.realtimeTranscriber) {
      state.realtimeTranscriber.abort();
      state.realtimeTranscriber = null;
    }
    stopListening(false);

    const q = getCurrentQuestion();
    if (!q) return;

    state.peekFirstChunk = false;
    state.revealedCurrent = false;
    state.peekedChunks.clear();
    state.showGrammarHint = false;
    state.completedCurrent = false;
    state.hasRecordedAttempt = false;
    state.userSpeechWindow = null;
    state.lastPitchFrames = null;
    state.aiReport = null;
    state.selectedIssueChunkIndex = null;
    state.speakingChunkIndex = null;
    els.btnGrammarHint.classList.remove("active");
    els.grammarHintDrawer.classList.add("hidden");
    els.diagnosticTip.classList.add("hidden");
    if (els.inlineDiagBox) els.inlineDiagBox.classList.add("hidden");
    if (els.pitchMiniLegend) els.pitchMiniLegend.classList.add("hidden");
    els.manualJapaneseInput.value = "";
    state.isComposingIME = false;
    els.accuracyScore.textContent = "--%";
    els.accuracyScore.parentElement?.classList.remove("score-high", "score-mid");
    els.micIndicator.classList.remove("done-ok");
    els.micStatusText.textContent = state.isKeyboardMode ? "靜音打字待命" : "待命中";
    els.liveTranscript.textContent = "";
    els.transcriptRow.classList.add("hidden");
    updatePostRecordBarVisibility();

    // 清除上一題錄音與 AI 批改卡
    if (state.userAudioUrl) {
      URL.revokeObjectURL(state.userAudioUrl);
      state.userAudioUrl = null;
    }
    state.lastAudioBlob = null;
    state.lastRawTranscript = "";
    els.btnReplayUser.disabled = true;
    els.btnCompareAB.disabled = true;
    els.btnGeminiGrade.classList.remove("ai-done");
    els.btnGeminiGrade.textContent = "AI 批改";
    els.geminiGradeCard.classList.add("hidden");

    // 更新無框極簡標籤與題目
    const gpLabel = q.grammarPoint || q.targetBadge || "";
    els.questionBadges.innerHTML = gpLabel
      ? `${q.level} · ${q.categoryLabel} · <strong>${gpLabel}</strong>`
      : `${q.level} · ${q.categoryLabel}`;
    els.questionCounter.textContent = `${state.currentIndex + 1} / ${state.filteredQuestions.length}`;
    els.chinesePrompt.textContent = q.zh;

    els.hintGrammarText.textContent = q.breakdown || q.grammarHint || "注意動詞時態與助詞接續。";
    els.hintAccentText.textContent = q.accentHint || "第一、二拍高低必不同，重音核後維持低音。";

    // 解析每一詞塊與拍數
    state.parsedChunks = [];
    state.flatMoras = [];
    const notationParts = [];

    q.chunks.forEach((ch, cIdx) => {
      const parsed = parseReadingToMoras(ch.reading);
      const chunkObj = {
        chunkIndex: cIdx,
        surface: ch.surface,
        reading: ch.reading,
        accentNumber: parsed.accentNumber,
        acousticIssue: null,
        aiIssue: null,
        moras: parsed.moras
      };
      parsed.moras.forEach((m) => {
        m.chunkIndex = cIdx;
        m.globalIndex = state.flatMoras.length;
        state.flatMoras.push(m);
      });
      state.parsedChunks.push(chunkObj);
      notationParts.push(`${ch.reading} [${parsed.accentNumber}]`);
    });

    // 更新底部解析卡內容
    els.pitchNotationSummary.textContent = notationParts.join(" ｜ ");
    els.ansFullKanji.textContent = q.chunks.map((c) => c.surface).join("");
    els.ansBreakdown.textContent = q.breakdown || q.grammarHint || "";
    els.ansTrap.textContent = q.trap || "留意助詞與長短音拍數。";

    updateAnalysisVisibility();
    renderKaraokeTrack();
  }

  function updateAnalysisVisibility() {
    // 解析重點已濃縮整合進上方「提示」抽屜，過關時不再自動彈出底部巨型解析卡干擾畫面
    if (els.analysisCard) {
      els.analysisCard.classList.add("hidden");
    }
  }

  // 判斷重音導唱模式下，該拍是否為「開頭／結尾／詞塊末尾助詞」骨架提示
  const TWO_MORA_PARTICLES = new Set([
    "から", "まで", "ので", "のに", "には", "では", "ても", "でも", "だけ", "ほど", "より", "けど", "とか"
  ]);
  const ONE_MORA_PARTICLES = new Set([
    "は", "が", "を", "に", "で", "へ", "と", "も", "の", "か", "よ", "ね", "わ", "や"
  ]);

  function getPitchScaffoldType(chunk, mIdx, totalChunks) {
    const len = chunk.moras.length;
    const isFirstChunk = chunk.chunkIndex === 0;
    const isLastChunk = chunk.chunkIndex === totalChunks - 1;

    // 1. 檢查詞塊末尾助詞（需前面至少保留 1 拍詞幹，避免短詞整塊破梗）
    if (len >= 3) {
      const lastTwo = chunk.moras[len - 2].hira + chunk.moras[len - 1].hira;
      if (TWO_MORA_PARTICLES.has(lastTwo) && mIdx >= len - 2) {
        return "particle";
      }
    }
    if (len >= 2) {
      const lastOne = chunk.moras[len - 1].hira;
      if (ONE_MORA_PARTICLES.has(lastOne) && mIdx === len - 1) {
        return "particle";
      }
    }

    // 2. 整句開頭、整句結尾，以及每個詞塊的開頭第 1 拍
    if (isFirstChunk && mIdx === 0) return "edge";
    if (isLastChunk && mIdx === len - 1) return "edge";
    if (mIdx === 0 && len >= 2) return "edge";

    return null;
  }

  // ==================== HTML 安全跳脫與詞塊單獨發音 ====================
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clearABSyncCursor() {
    document.querySelectorAll(".mora-cell.ab-cursor-a").forEach((el) => {
      el.classList.remove("ab-cursor-a");
    });
    document.querySelectorAll(".ab-cursor-tag").forEach((el) => {
      el.remove();
    });
  }

  function setABSyncCursorOnCell(cell, label, isBSeg) {
    clearABSyncCursor();
    if (!cell) return;
    if (!isBSeg) {
      cell.classList.add("ab-cursor-a");
    }
    const tag = document.createElement("span");
    tag.className = isBSeg ? "ab-cursor-tag b-seg" : "ab-cursor-tag";
    tag.textContent = label;
    cell.appendChild(tag);
  }

  // ==================== 本機聲學基頻 (F0) 實測音高分析引擎 ====================
  // 採用 McLeod 風格正規化自相關 (NSDF first-major-peak)，避免八度音減半誤判 (75Hz ~ 420Hz)
  function detectFramePitchHz(samples, sampleRate) {
    const n = samples.length;
    if (n < 64) return { rms: 0, f0: 0, clarity: 0 };

    let sumSq = 0;
    for (let i = 0; i < n; i++) {
      sumSq += samples[i] * samples[i];
    }
    const rms = Math.sqrt(sumSq / n);
    if (rms < 0.0065) {
      return { rms, f0: 0, clarity: 0 };
    }

    const stride = Math.max(1, Math.round(sampleRate / 16000));
    const effRate = sampleRate / stride;
    const m = Math.floor(n / stride);
    const down = new Float32Array(m);
    let mean = 0;
    for (let i = 0; i < m; i++) {
      const v = samples[i * stride];
      down[i] = v;
      mean += v;
    }
    mean /= Math.max(1, m);
    for (let i = 0; i < m; i++) down[i] -= mean;

    const minLag = Math.max(2, Math.floor(effRate / 420));
    const maxLag = Math.min(m - 4, Math.ceil(effRate / 75));
    if (maxLag <= minLag + 2) return { rms, f0: 0, clarity: 0 };

    const nsdf = new Float32Array(maxLag + 2);
    for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
      let acf = 0;
      let norm = 0;
      const limit = m - lag;
      for (let i = 0; i < limit; i++) {
        const a = down[i];
        const b = down[i + lag];
        acf += a * b;
        norm += a * a + b * b;
      }
      nsdf[lag] = norm > 1e-9 ? (2 * acf) / norm : 0;
    }

    // 收集所有正值區間的局部峰值
    const peaks = [];
    let globalMax = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      const val = nsdf[lag];
      if (val > 0.45 && val >= nsdf[lag - 1] && val > nsdf[lag + 1]) {
        peaks.push({ lag, val });
        if (val > globalMax) globalMax = val;
      }
    }

    if (peaks.length === 0 || globalMax < 0.52) {
      return { rms, f0: 0, clarity: globalMax };
    }

    // 選取第一個達到 globalMax * 0.82 的主峰，精準鎖定基頻 F0 而非次諧波
    const threshold = Math.max(0.52, globalMax * 0.82);
    const chosen = peaks.find((p) => p.val >= threshold) || peaks[0];

    // 拋物線插值提升亞取樣頻率精度
    const l = chosen.lag;
    const y1 = nsdf[l - 1];
    const y2 = nsdf[l];
    const y3 = nsdf[l + 1];
    const denom = y1 - 2 * y2 + y3;
    const delta = Math.abs(denom) > 1e-7 ? (0.5 * (y1 - y3)) / denom : 0;
    const refinedLag = l + Math.max(-0.5, Math.min(0.5, delta));

    return {
      rms,
      f0: effRate / refinedLag,
      clarity: chosen.val
    };
  }

  function extractPitchFramesFromPcm(channelData, sampleRate) {
    const hopSec = 0.02; // 20ms 一幀 (50Hz)
    const winSec = 0.036; // 36ms 視窗
    const hopSamples = Math.max(1, Math.round(sampleRate * hopSec));
    const winSamples = Math.max(128, Math.round(sampleRate * winSec));
    const frames = [];

    for (let start = 0; start + winSamples <= channelData.length; start += hopSamples) {
      const slice = channelData.subarray(start, start + winSamples);
      const res = detectFramePitchHz(slice, sampleRate);
      frames.push({
        tSec: (start + winSamples * 0.5) / sampleRate,
        rms: res.rms,
        f0: res.f0,
        clarity: res.clarity
      });
    }
    return frames;
  }

  function medianOf(arr) {
    if (!arr || arr.length === 0) return null;
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
  }

  function percentileOf(sortedArr, p) {
    if (sortedArr.length === 0) return 0;
    const idx = Math.max(0, Math.min(sortedArr.length - 1, p * (sortedArr.length - 1)));
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    const frac = idx - lo;
    return sortedArr[lo] * (1 - frac) + sortedArr[hi] * frac;
  }

  function clearAcousticPitchData() {
    state.flatMoras.forEach((m) => {
      m.userPitchNorm = null;
      m.userPitchSt = null;
      m.userPitchMismatch = null;
    });
    state.parsedChunks.forEach((ch) => {
      ch.acousticIssue = null;
    });
  }

  function applyAcousticPitchToMoras(frames) {
    clearAcousticPitchData();
    if (!Array.isArray(frames) || frames.length < 4 || state.flatMoras.length === 0) {
      return;
    }

    // 1. 找出有聲說話區段 [startSec, endSec]，同步供 AB 比對 A 段游標對位使用
    let peakRms = 0;
    frames.forEach((f) => {
      if (f.rms > peakRms) peakRms = f.rms;
    });
    const voiceGate = Math.max(0.008, peakRms * 0.14);
    let firstIdx = frames.findIndex((f) => f.rms >= voiceGate || f.f0 > 0);
    let lastIdx = -1;
    for (let i = frames.length - 1; i >= 0; i--) {
      if (frames[i].rms >= voiceGate || frames[i].f0 > 0) {
        lastIdx = i;
        break;
      }
    }
    if (firstIdx === -1 || lastIdx <= firstIdx) {
      firstIdx = 0;
      lastIdx = frames.length - 1;
    }

    const totalDur = frames[frames.length - 1].tSec + 0.02;
    const startSec = Math.max(0, frames[firstIdx].tSec - 0.03);
    const endSec = Math.min(totalDur, frames[lastIdx].tSec + 0.04);
    if (endSec - startSec >= 0.18) {
      state.userSpeechWindow = { startSec, endSec, totalSec: totalDur };
    }

    // 2. 將有聲 F0 轉為半音階 (Semitones) 並做 3 點中位數平滑濾除爆破音毛刺
    const rawSt = frames.map((f) => (f.f0 >= 75 && f.f0 <= 420 ? 12 * Math.log2(f.f0 / 100) : null));
    const smoothSt = rawSt.map((val, idx) => {
      if (val === null) return null;
      const win = [];
      for (let k = -1; k <= 1; k++) {
        const v = rawSt[idx + k];
        if (v !== null && v !== undefined) win.push(v);
      }
      return medianOf(win);
    });

    const allVoicedSt = smoothSt.filter((v, idx) => v !== null && idx >= firstIdx && idx <= lastIdx);
    if (allVoicedSt.length < 3) return;

    const sortedSt = [...allVoicedSt].sort((a, b) => a - b);
    const uttLow = percentileOf(sortedSt, 0.16);
    const uttHigh = percentileOf(sortedSt, 0.84);
    const uttSpread = uttHigh - uttLow;

    // 3. 對應到使用者實際發音的拍子（若尚無轉寫文字則先對應全句拍子）
    const spokenMoras = state.flatMoras.filter((m) => m.spokenHit || m.spokenWrong);
    const activeMoras = spokenMoras.length >= 2 ? spokenMoras : state.flatMoras;
    const mCount = activeMoras.length;
    const spanSec = Math.max(0.2, endSec - startSec);

    activeMoras.forEach((mora, idx) => {
      const mStart = startSec + (idx / mCount) * spanSec;
      const mEnd = startSec + ((idx + 1) / mCount) * spanSec;
      const pad = (mEnd - mStart) * 0.12;
      const coreLo = mStart + pad;
      const coreHi = mEnd - pad;

      const vals = [];
      for (let fi = firstIdx; fi <= lastIdx; fi++) {
        const t = frames[fi].tSec;
        if (t >= coreLo && t <= coreHi && smoothSt[fi] !== null) {
          vals.push(smoothSt[fi]);
        }
      }
      // 若該拍為無聲母音（如 し、す、く），放寬取拍邊界鄰近有聲幀
      if (vals.length === 0) {
        for (let fi = firstIdx; fi <= lastIdx; fi++) {
          const t = frames[fi].tSec;
          if (t >= mStart - 0.025 && t <= mEnd + 0.025 && smoothSt[fi] !== null) {
            vals.push(smoothSt[fi]);
          }
        }
      }
      if (vals.length > 0) {
        mora.userPitchSt = medianOf(vals);
      }
    });

    // 同詞塊內若夾有 1 拍無聲子音空洞，以相鄰有聲拍線性補間讓曲線不斷裂
    state.parsedChunks.forEach((chunk) => {
      const ms = chunk.moras;
      for (let i = 0; i < ms.length; i++) {
        if (ms[i].userPitchSt === null && (ms[i].spokenHit || ms[i].spokenWrong || spokenMoras.length < 2)) {
          const prev = i > 0 ? ms[i - 1].userPitchSt : null;
          const next = i + 1 < ms.length ? ms[i + 1].userPitchSt : null;
          if (prev !== null && next !== null) ms[i].userPitchSt = 0.5 * (prev + next);
          else if (prev !== null) ms[i].userPitchSt = prev;
          else if (next !== null) ms[i].userPitchSt = next;
        }
      }
    });

    // 4. 正規化音高座標 (0~1) 並依東京重音三大對比規則標記顯著高低反轉
    const effectiveSpread = Math.max(2.1, uttSpread);
    state.parsedChunks.forEach((chunk) => {
      const measured = chunk.moras.filter((m) => m.userPitchSt !== null);
      if (measured.length === 0) return;

      const chunkMean =
        measured.reduce((acc, m) => acc + m.userPitchSt, 0) / measured.length;

      chunk.moras.forEach((m) => {
        if (m.userPitchSt === null) return;
        const uttNorm = (m.userPitchSt - uttLow) / effectiveSpread;
        const chkNorm = 0.5 + (m.userPitchSt - chunkMean) / effectiveSpread;
        const blended = 0.52 * uttNorm + 0.48 * chkNorm;
        m.userPitchNorm = Math.max(0.06, Math.min(0.94, blended));
      });

      // 需全句有足夠語調起伏 (>= 1.1 半音) 且該詞塊至少 2 拍有聲才判定高低走音，避免平淡環境雜訊誤報
      if (uttSpread < 1.1 || chunk.moras.length < 2 || measured.length < 2) return;

      const m0 = chunk.moras[0];
      const m1 = chunk.moras[1];

      // 規則 A：句頭第 1、2 拍高低反轉（最常見：平板型 [0] 唸成頭高型，或頭高型 [1] 沒降下來）
      if (m0.userPitchSt !== null && m1.userPitchSt !== null) {
        if (m0.pitch === "L" && m1.pitch === "H" && m0.userPitchSt - m1.userPitchSt > 0.75) {
          m0.userPitchMismatch = "too-high";
          m1.userPitchMismatch = "too-low";
          // 平板型若首拍飆高變頭高型，後面同樣掉在低音的「應高拍」一併標橘點（不重複畫箭頭）
          for (let i = 2; i < chunk.moras.length; i++) {
            const mi = chunk.moras[i];
            if (mi.pitch === "H" && mi.userPitchSt !== null && m0.userPitchSt - mi.userPitchSt > 0.75) {
              mi.userPitchMismatch = "low-dot";
            }
          }
          chunk.acousticIssue =
            chunk.accentNumber === 0
              ? "實測偏頭高（平板型首拍應壓低→次拍升高維持）"
              : "首拍起音過高（首拍應低→次拍再升高）";
        } else if (m0.pitch === "H" && m1.pitch === "L" && m1.userPitchSt - m0.userPitchSt > 0.75) {
          m0.userPitchMismatch = "too-low";
          m1.userPitchMismatch = "too-high";
          chunk.acousticIssue = "頭高型未下降（首拍應高→次拍立刻壓低）";
        }
      }

      // 規則 B：中高型重音核 (＼) 後未下降
      for (let i = 0; i < chunk.moras.length - 1; i++) {
        const cur = chunk.moras[i];
        const nxt = chunk.moras[i + 1];
        if (
          cur.dropAfter &&
          cur.pitch === "H" &&
          nxt.pitch === "L" &&
          cur.userPitchSt !== null &&
          nxt.userPitchSt !== null &&
          nxt.userPitchSt - cur.userPitchSt > 0.55
        ) {
          nxt.userPitchMismatch = "too-high";
          if (!chunk.acousticIssue) {
            chunk.acousticIssue = `重音核「${cur.text}＼」後未下降`;
          }
        }
      }

      // 規則 C：平板型 [0] 中後段提前大幅掉落
      if (chunk.accentNumber === 0 && !chunk.acousticIssue && m1.userPitchSt !== null) {
        for (let i = 2; i < chunk.moras.length; i++) {
          const mi = chunk.moras[i];
          if (mi.pitch === "H" && mi.userPitchSt !== null && m1.userPitchSt - mi.userPitchSt > 1.75) {
            mi.userPitchMismatch = "too-low";
            chunk.acousticIssue = "平板型尾音掉落（次拍起應平推高音不降）";
          }
        }
      }
    });
  }

  function tryParseWavPcm(arrayBuf) {
    if (!arrayBuf || arrayBuf.byteLength < 46) return null;
    const dv = new DataView(arrayBuf);
    // Check "RIFF" and "WAVE"
    if (dv.getUint32(0, false) !== 0x52494646 || dv.getUint32(8, false) !== 0x57415645) {
      return null;
    }
    const channels = dv.getUint16(22, true) || 1;
    const sampleRate = dv.getUint32(24, true) || 16000;
    const bitsPerSample = dv.getUint16(34, true) || 16;
    if (bitsPerSample !== 16) return null;

    let offset = 12;
    while (offset + 8 <= dv.byteLength) {
      const chunkId = dv.getUint32(offset, false);
      const chunkSize = dv.getUint32(offset + 4, true);
      if (chunkId === 0x64617461) {
        const dataStart = offset + 8;
        const availBytes = Math.min(chunkSize, dv.byteLength - dataStart);
        const totalFrames = Math.floor(availBytes / (2 * channels));
        const out = new Float32Array(totalFrames);
        for (let i = 0; i < totalFrames; i++) {
          out[i] = dv.getInt16(dataStart + i * 2 * channels, true) / 32768;
        }
        return { channelData: out, sampleRate };
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }
    return null;
  }

  async function analyzeUserAudioBlob(blob) {
    let frames = null;
    if (blob && blob.size > 0) {
      try {
        const ab = await blob.arrayBuffer();
        const wavParsed = tryParseWavPcm(ab);
        if (wavParsed && wavParsed.channelData.length > 0) {
          frames = extractPitchFramesFromPcm(wavParsed.channelData, wavParsed.sampleRate);
        } else {
          const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
          const decCtx = OfflineCtx ? new OfflineCtx(1, 1, 16000) : ensureAudioCtx();
          if (decCtx) {
            const decoded = await Promise.race([
              decCtx.decodeAudioData(ab.slice(0)),
              new Promise((resolve) => setTimeout(() => resolve(null), 650))
            ]);
            if (decoded && decoded.length > 0) {
              frames = extractPitchFramesFromPcm(decoded.getChannelData(0), decoded.sampleRate);
            }
          }
        }
      } catch (_) {}
    }
    if ((!frames || frames.length < 4) && state.liveF0Frames.length >= 4) {
      frames = [...state.liveF0Frames];
    }
    if (frames && frames.length >= 4) {
      state.lastPitchFrames = frames;
      applyAcousticPitchToMoras(frames);
      renderKaraokeTrack();
      updateInlineDiagnostics();
    }
  }

  function attachLiveF0Tap(stream) {
    detachLiveF0Tap();
    const ctx = ensureAudioCtx();
    if (!ctx || !stream) return;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(2048, 1, 1);
      const mute = ctx.createGain();
      mute.gain.value = 0;
      const startCtxTime = ctx.currentTime;
      state.liveF0Frames = [];

      proc.onaudioprocess = (ev) => {
        if (!state.isListening) return;
        const buf = ev.inputBuffer.getChannelData(0);
        const res = detectFramePitchHz(buf, ctx.sampleRate);
        state.liveF0Frames.push({
          tSec: Math.max(0, ctx.currentTime - startCtxTime),
          rms: res.rms,
          f0: res.f0,
          clarity: res.clarity
        });
      };

      source.connect(proc);
      proc.connect(mute);
      mute.connect(ctx.destination);
      state.liveF0Nodes = { source, proc, mute };
    } catch (_) {}
  }

  function detachLiveF0Tap() {
    if (!state.liveF0Nodes) return;
    try {
      state.liveF0Nodes.proc.onaudioprocess = null;
      state.liveF0Nodes.source.disconnect();
      state.liveF0Nodes.proc.disconnect();
      state.liveF0Nodes.mute.disconnect();
    } catch (_) {}
    state.liveF0Nodes = null;
  }

  // ==================== 單屏內嵌診斷列（整合錯字、實測 F0 重音與 AI 詞塊標籤） ====================
  function updateInlineDiagnostics() {
    if (!els.inlineDiagBox) return;
    if (state.isListening || !state.hasRecordedAttempt) {
      els.inlineDiagBox.classList.add("hidden");
      return;
    }

    // 模式 1：已完成 AI 聽音結構化批改
    if (state.aiReport) {
      const rep = state.aiReport;
      const issues = rep.chunkIssues || [];
      const pitchScoreStr = rep.scores ? ` · 語調 ${rep.scores.pitch}/5` : "";
      const isCardOpen = !els.geminiGradeCard.classList.contains("hidden");
      els.btnInlineDiagAction.textContent = isCardOpen ? "收起評語 ▴" : "完整評語 ▾";

      if (issues.length === 0) {
        els.inlineDiagBox.classList.add("diag-ok");
        els.inlineDiagTitle.textContent = `AI 聽音通過${pitchScoreStr}`;
        els.inlineDiagBody.innerHTML = escapeHtml(
          rep.overallSummary || "高低重音、動詞變化與助詞接續皆自然正確！"
        );
      } else {
        els.inlineDiagBox.classList.remove("diag-ok");
        els.inlineDiagTitle.textContent = `AI 詞塊診斷（點標籤切換）${pitchScoreStr}`;
        const activeIssue =
          issues.find((it) => it.chunkIndex === state.selectedIssueChunkIndex) || issues[0];
        const chunkSurf = state.parsedChunks[activeIssue.chunkIndex]?.surface || "";
        const hlClass = activeIssue.type === "pitch" ? "hl-amber" : "hl-rose";
        els.inlineDiagBody.innerHTML = `<strong class="${hlClass}">[${escapeHtml(
          chunkSurf
        )}]</strong> ${escapeHtml(activeIssue.detail || activeIssue.badge)}`;
      }
      els.inlineDiagBox.classList.remove("hidden");
      return;
    }

    // 模式 2：錄音結束即時本機診斷（錯字雙層對照 + 本機 F0 重音偏差）
    const pitchChunks = state.parsedChunks.filter((c) => Boolean(c.acousticIssue));
    const kanaIssueParts = [];
    state.parsedChunks.forEach((chunk) => {
      const wrongList = [];
      chunk.moras.forEach((m) => {
        if (m.spokenWrong) wrongList.push(`「${m.text}」誤唸「${m.spokenWrong}」`);
        else if (m.spokenMissed) wrongList.push(`漏唸「${m.text}」`);
      });
      if (wrongList.length > 0) {
        kanaIssueParts.push({
          chunkIndex: chunk.chunkIndex,
          surface: chunk.surface,
          desc: wrongList.slice(0, 2).join("、")
        });
      }
    });

    const hasMeasuredPitch = state.flatMoras.some((m) => m.userPitchNorm !== null);
    const hasAnySpeech = Boolean(state.lastRawTranscript) || hasMeasuredPitch;
    if (!hasAnySpeech) {
      els.inlineDiagBox.classList.add("hidden");
      return;
    }

    els.btnInlineDiagAction.textContent = "點詞塊單獨聽";

    if (pitchChunks.length === 0 && kanaIssueParts.length === 0) {
      const isKbOnly =
        state.lastInputSource === "keyboard" && !state.userAudioUrl && !hasMeasuredPitch;
      els.inlineDiagBox.classList.add("diag-ok");
      els.inlineDiagTitle.textContent = hasMeasuredPitch
        ? "實測診斷：假名與高低重音軌吻合"
        : "實測診斷：假名與變化全數正確";
      els.inlineDiagBody.innerHTML = hasMeasuredPitch
        ? "各詞塊實測音高起伏與東京標準音軌一致，可點 <strong class=\"hl-emerald\">AB比對</strong> 或 <strong class=\"hl-emerald\">AI 批改</strong> 複核語感。"
        : isKbOnly
          ? "不便開口時可點各詞塊小喇叭聽東京重音默唸，或點 <strong class=\"hl-emerald\">AI 批改</strong> 檢查句型敬語。"
          : "可點 <strong class=\"hl-emerald\">AB比對</strong> 檢查高低重音，或點任一詞塊單獨重聽。";
      els.inlineDiagBox.classList.remove("hidden");
      return;
    }

    els.inlineDiagBox.classList.remove("diag-ok");
    const headCounts = [];
    if (pitchChunks.length > 0) headCounts.push(`${pitchChunks.length} 處重音偏差`);
    if (kanaIssueParts.length > 0) headCounts.push(`${kanaIssueParts.length} 處假名誤讀`);
    els.inlineDiagTitle.textContent = `實測診斷：${headCounts.join(" · ")}`;

    const bodySegments = [];
    pitchChunks.slice(0, 2).forEach((ch) => {
      bodySegments.push(
        `<strong class="hl-amber">${escapeHtml(ch.surface)}</strong> ${escapeHtml(
          ch.acousticIssue
        )}`
      );
    });
    kanaIssueParts.slice(0, 2).forEach((kp) => {
      bodySegments.push(
        `<strong class="hl-rose">${escapeHtml(kp.surface)}</strong> ${escapeHtml(kp.desc)}`
      );
    });
    els.inlineDiagBody.innerHTML = bodySegments.join("；") + "。";
    els.inlineDiagBox.classList.remove("hidden");
  }

  // ==================== 繪製 DAM/JOYSOUND 風格重音＆卡拉OK字幕軌 ====================
  function drawChunkF0Polylines() {
    if (state.isListening) return;
    state.parsedChunks.forEach((chunk) => {
      const chunkEl = els.karaokeTrack.querySelector(
        `.karaoke-chunk[data-chunk-index="${chunk.chunkIndex}"]`
      );
      if (!chunkEl) return;
      const svg = chunkEl.querySelector(".f0-svg-overlay");
      const wrap = chunkEl.querySelector(".chunk-pitch-wrap");
      if (!svg || !wrap) return;

      const measuredPoints = [];
      let hasMismatch = false;
      const laneHeight =
        chunkEl.querySelector(".pitch-lane")?.offsetHeight ||
        (window.innerWidth <= 680 ? 20 : 22);
      const cells = chunkEl.querySelectorAll(".mora-cell");

      chunk.moras.forEach((mora, idx) => {
        if (mora.userPitchNorm === null) return;
        if (mora.userPitchMismatch) hasMismatch = true;
        const cell = cells[idx];
        const cx =
          cell && cell.offsetWidth > 0
            ? cell.offsetLeft + cell.offsetWidth * 0.5
            : idx * 31 + 15;
        const cy = ((1 - mora.userPitchNorm) * 0.66 + 0.17) * laneHeight;
        measuredPoints.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
      });

      if (measuredPoints.length < 2) {
        svg.innerHTML = "";
        return;
      }

      const totalW = wrap.offsetWidth > 0 ? wrap.offsetWidth : chunk.moras.length * 31;
      svg.setAttribute("viewBox", `0 0 ${totalW} ${laneHeight}`);
      const strokeColor = hasMismatch ? "#f59e0b" : "#34d399";
      const strokeWidth = hasMismatch ? "1.9" : "1.5";
      svg.innerHTML = `<polyline points="${measuredPoints.join(
        " "
      )}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-dasharray="3 2" opacity="0.9" />`;
    });
  }

  function renderKaraokeTrack() {
    els.karaokeTrack.innerHTML = "";
    els.karaokeTrack.classList.toggle("mode-karaoke", state.displayMode === "karaoke");

    const showPostReview = !state.isListening && state.hasRecordedAttempt;
    const anyPitchMeasured =
      !state.isListening && state.flatMoras.some((m) => m.userPitchNorm !== null);
    if (els.pitchMiniLegend) {
      els.pitchMiniLegend.classList.toggle("hidden", !anyPitchMeasured);
    }

    const totalChunks = state.parsedChunks.length;
    state.parsedChunks.forEach((chunk) => {
      const isChunkPeeked =
        state.revealedCurrent ||
        state.peekedChunks.has(chunk.chunkIndex) ||
        (chunk.chunkIndex === 0 && state.peekFirstChunk);
      const allMorasHit = chunk.moras.every((m) => m.spokenHit);
      const hasPitchIssue =
        !state.isListening &&
        (Boolean(chunk.acousticIssue) ||
          chunk.aiIssue?.type === "pitch" ||
          chunk.moras.some((m) => Boolean(m.userPitchMismatch)));
      const hasKanaIssue =
        chunk.moras.some((m) => Boolean(m.spokenWrong) || (showPostReview && m.spokenMissed)) ||
        (!state.isListening && Boolean(chunk.aiIssue) && chunk.aiIssue.type !== "pitch");

      const chunkEl = document.createElement("div");
      chunkEl.className = "karaoke-chunk";
      if (hasPitchIssue) chunkEl.classList.add("has-pitch-issue");
      if (hasKanaIssue) chunkEl.classList.add("has-kana-issue");
      if (state.selectedIssueChunkIndex === chunk.chunkIndex) {
        chunkEl.classList.add("selected-issue");
      }
      if (state.speakingChunkIndex === chunk.chunkIndex) {
        chunkEl.classList.add("chunk-speaking");
      }
      chunkEl.dataset.chunkIndex = chunk.chunkIndex;
      chunkEl.title = showPostReview
        ? `點擊單獨重聽「${chunk.surface}」標準重音`
        : "點擊此詞塊可單獨偷看／隱藏提示";

      const hideKanji =
        state.displayMode !== "karaoke" &&
        !isChunkPeeked &&
        !allMorasHit &&
        !showPostReview;
      if (hideKanji) {
        chunkEl.classList.add("mask-kanji");
      }

      chunkEl.addEventListener("click", () => {
        if (showPostReview) {
          if (chunk.aiIssue || chunk.acousticIssue || hasKanaIssue) {
            state.selectedIssueChunkIndex = chunk.chunkIndex;
            updateInlineDiagnostics();
          }
          speakSingleChunk(chunk.chunkIndex);
          return;
        }
        if (state.peekedChunks.has(chunk.chunkIndex)) {
          state.peekedChunks.delete(chunk.chunkIndex);
        } else {
          state.peekedChunks.add(chunk.chunkIndex);
        }
        renderKaraokeTrack();
      });

      const pitchWrap = document.createElement("div");
      pitchWrap.className = "chunk-pitch-wrap";

      const f0Svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      f0Svg.setAttribute("class", "f0-svg-overlay");
      pitchWrap.appendChild(f0Svg);

      const moraRow = document.createElement("div");
      moraRow.className = "mora-row";

      chunk.moras.forEach((mora, mIdx) => {
        if (mora.extraBefore && mora.extraBefore.length > 0) {
          const pill = document.createElement("span");
          pill.className = "extra-mora-pill";
          pill.textContent = "+" + mora.extraBefore.join("");
          pill.title = "多講的拍子";
          moraRow.appendChild(pill);
        }

        const cell = document.createElement("div");
        cell.className = "mora-cell";
        cell.dataset.globalIndex = mora.globalIndex;

        const scaffoldType =
          state.displayMode === "pitch-only"
            ? getPitchScaffoldType(chunk, mIdx, totalChunks)
            : null;

        const isMissedVisible = showPostReview && mora.spokenMissed && !mora.spokenHit;
        const isWrongOrMissed = Boolean(mora.spokenWrong) || isMissedVisible;

        const isRevealed =
          state.displayMode === "karaoke" ||
          isChunkPeeked ||
          mora.spokenHit ||
          Boolean(scaffoldType);
        const showPitch =
          state.displayMode === "karaoke" ||
          state.displayMode === "pitch-only" ||
          isChunkPeeked ||
          mora.spokenHit ||
          isWrongOrMissed ||
          (!state.isListening && mora.userPitchNorm !== null);

        if (!showPitch) cell.classList.add("blind-hidden");
        if (!isRevealed && !isWrongOrMissed) cell.classList.add("mask-text");

        if (mora.spokenHit) {
          cell.classList.add("spoken-hit");
        } else if (mora.spokenWrong) {
          cell.classList.add("spoken-wrong");
        } else if (isMissedVisible) {
          cell.classList.add("spoken-missed");
        } else if (scaffoldType && !isChunkPeeked) {
          cell.classList.add("scaffold-hint");
          if (scaffoldType === "particle") cell.classList.add("particle-hint");
        }

        // 高低音程軌道 (Pitch Lane：標準線 + 本機 F0 圓點與偏差箭頭)
        const lane = document.createElement("div");
        lane.className = "pitch-lane";

        const bar = document.createElement("div");
        bar.className = `pitch-bar ${mora.pitch === "H" ? "high" : "low"}`;
        lane.appendChild(bar);

        const nextMora = chunk.moras[mIdx + 1];
        if (mora.dropAfter) {
          const dropStep = document.createElement("div");
          dropStep.className = "pitch-step drop-kernel";
          lane.appendChild(dropStep);

          const arrow = document.createElement("span");
          arrow.className = "kernel-arrow";
          arrow.textContent = "↘";
          lane.appendChild(arrow);
        } else if (nextMora && nextMora.pitch !== mora.pitch) {
          const step = document.createElement("div");
          step.className = "pitch-step";
          lane.appendChild(step);
        }

        if (!state.isListening && mora.userPitchNorm !== null) {
          const dot = document.createElement("span");
          dot.className = mora.userPitchMismatch ? "f0-dot mismatch" : "f0-dot ok";
          const topPct = Math.round(((1 - mora.userPitchNorm) * 0.66 + 0.17) * 100);
          dot.style.top = `${topPct}%`;
          lane.appendChild(dot);

          if (mora.userPitchMismatch === "too-high" || mora.userPitchMismatch === "too-low") {
            const errArr = document.createElement("span");
            errArr.className = `pitch-err-arrow ${mora.userPitchMismatch}`;
            errArr.textContent = mora.userPitchMismatch === "too-high" ? "↑" : "↓";
            lane.appendChild(errArr);
          }
        }

        // 卡拉OK假名方塊：
        // - 錄音進行中 + 盲說：講錯僅顯示「✕り」避免提前破梗
        // - 停止錄音檢討態 或 非盲說模式：錯字格上下雙層同時顯示「✕り（上） / ら（下）」或「漏 / を」
        const box = document.createElement("div");
        box.className = "mora-box";

        const useDualDiff =
          !mora.spokenHit &&
          isWrongOrMissed &&
          (showPostReview || state.displayMode !== "blind");

        if (useDualDiff) {
          box.classList.add("dual-diff");
          if (mora.text.length >= 2) box.classList.add("double-kana");

          const saidSpan = document.createElement("span");
          saidSpan.className = "wrong-said";
          saidSpan.textContent = mora.spokenWrong ? `✕${mora.spokenWrong}` : "漏";

          const targetSpan = document.createElement("span");
          targetSpan.className = "wrong-target";
          targetSpan.textContent = mora.text;

          box.appendChild(saidSpan);
          box.appendChild(targetSpan);
        } else {
          const showLiveBlindWrong =
            !showPostReview &&
            state.displayMode === "blind" &&
            !mora.spokenHit &&
            Boolean(mora.spokenWrong);
          const displayKana = showLiveBlindWrong ? `✕${mora.spokenWrong}` : mora.text;
          if (displayKana.length >= 2) {
            box.classList.add("double-kana");
          }
          const span = document.createElement("span");
          span.className = "mora-text";
          span.textContent = displayKana;
          box.appendChild(span);
        }

        cell.appendChild(lane);
        cell.appendChild(box);
        moraRow.appendChild(cell);

        if (mora.extraAfter && mora.extraAfter.length > 0) {
          const pillAfter = document.createElement("span");
          pillAfter.className = "extra-mora-pill";
          pillAfter.textContent = "+" + mora.extraAfter.join("");
          pillAfter.title = "多講的拍子";
          moraRow.appendChild(pillAfter);
        }
      });

      pitchWrap.appendChild(moraRow);
      chunkEl.appendChild(pitchWrap);

      const footer = document.createElement("div");
      footer.className = "chunk-footer";

      const kanjiSub = document.createElement("span");
      kanjiSub.className = "chunk-kanji";
      kanjiSub.textContent = chunk.surface;

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "chunk-play-btn";
      playBtn.title = `單獨聽「${chunk.surface}」標準發音`;
      playBtn.setAttribute("aria-label", `播放 ${chunk.surface}`);
      playBtn.innerHTML =
        '<svg class="ico-mini-spk" viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path></svg>';
      playBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        speakSingleChunk(chunk.chunkIndex);
      });

      footer.appendChild(kanjiSub);
      footer.appendChild(playBtn);
      chunkEl.appendChild(footer);

      if (!state.isListening && chunk.aiIssue) {
        const badgeBtn = document.createElement("button");
        badgeBtn.type = "button";
        const isAmber = chunk.aiIssue.type === "pitch";
        badgeBtn.className = `chunk-ai-badge ${isAmber ? "amber" : "rose"}`;
        badgeBtn.textContent = chunk.aiIssue.badge;
        badgeBtn.title = "點擊查看此詞塊修正說明並重聽標準音";
        badgeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.selectedIssueChunkIndex = chunk.chunkIndex;
          renderKaraokeTrack();
          updateInlineDiagnostics();
          speakSingleChunk(chunk.chunkIndex);
        });
        chunkEl.appendChild(badgeBtn);
      }

      els.karaokeTrack.appendChild(chunkEl);
    });

    // 錄音進行中時，在句尾最後一個詞塊旁直接顯示「■ 停止錄音」鍵
    if (state.isListening) {
      const stopTile = document.createElement("button");
      stopTile.type = "button";
      stopTile.id = "btnStopAtEnd";
      stopTile.className = "sentence-end-stop-btn";
      stopTile.innerHTML = "<span>■</span><span>停止錄音</span>";
      stopTile.title = "說完句尾點此停止錄音，展開回放、AB比對、AI批改與重做";
      const handleStopTrigger = (e) => {
        e.preventDefault();
        e.stopPropagation();
        stopListening(true);
      };
      stopTile.addEventListener("pointerdown", handleStopTrigger);
      stopTile.addEventListener("click", handleStopTrigger);
      els.karaokeTrack.appendChild(stopTile);
    }

    if (anyPitchMeasured) {
      drawChunkF0Polylines();
    }
  }

  // ==================== 卡拉OK TTS 領唱與滾動高亮 ====================
  function populateVoices() {
    if (!("speechSynthesis" in window)) return;
    const all = window.speechSynthesis.getVoices();
    const jaVoices = all.filter((v) => v.lang && v.lang.toLowerCase().startsWith("ja"));
    state.voices = jaVoices;

    const prevVal = els.voiceSelect.value;
    els.voiceSelect.innerHTML = '<option value="">自動選擇最佳日文語音</option>';
    jaVoices.forEach((v, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `${v.name} (${v.lang})`;
      els.voiceSelect.appendChild(opt);
    });
    if (prevVal && jaVoices[Number(prevVal)]) {
      els.voiceSelect.value = prevVal;
    }
  }

  function pickBestJapaneseVoice() {
    if (els.voiceSelect.value !== "" && state.voices[Number(els.voiceSelect.value)]) {
      return state.voices[Number(els.voiceSelect.value)];
    }
    // 優先挑選自然神經語音 (Microsoft Nanami / Keita / Google 日本語 / Kyoko)
    const preferred = ["Nanami", "Keita", "Google 日本語", "Natural", "Haruka", "Kyoko"];
    for (const key of preferred) {
      const found = state.voices.find((v) => v.name.includes(key));
      if (found) return found;
    }
    return state.voices[0] || null;
  }

  function clearKaraokeSingingClasses() {
    document.querySelectorAll(".mora-cell.singing, .mora-cell.sung").forEach((el) => {
      el.classList.remove("singing", "sung");
    });
    document.querySelectorAll(".karaoke-chunk.chunk-active, .karaoke-chunk.chunk-speaking").forEach((el) => {
      el.classList.remove("chunk-active", "chunk-speaking");
    });
    state.speakingChunkIndex = null;
    clearABSyncCursor();
  }

  // 點擊單一詞塊或小喇叭：單獨播放該詞塊標準日文發音並掃描該詞塊重音拍
  function speakSingleChunk(chunkIndex) {
    if (!("speechSynthesis" in window)) return;
    const chunk = state.parsedChunks[chunkIndex];
    if (!chunk) return;

    stopKaraokePlayback(false);
    stopUserAudioPlayback(false);
    if (state.isListening) return;

    const rate = parseFloat(els.speedSelect.value) || 0.85;
    const utter = new SpeechSynthesisUtterance(chunk.surface);
    utter.lang = "ja-JP";
    utter.rate = rate;
    utter.volume = 1;
    const voice = pickBestJapaneseVoice();
    if (voice) utter.voice = voice;

    state.speakingChunkIndex = chunkIndex;
    state.isPlayingKaraoke = true;
    const chunkEl = els.karaokeTrack.querySelector(
      `.karaoke-chunk[data-chunk-index="${chunkIndex}"]`
    );
    if (chunkEl) chunkEl.classList.add("chunk-speaking");
    els.micStatusText.textContent = `單詞示範：${chunk.surface}`;

    const cells = chunkEl ? Array.from(chunkEl.querySelectorAll(".mora-cell")) : [];
    const totalM = Math.max(1, cells.length);
    const estMs = Math.max(420, totalM * (145 / rate));
    let startT = null;
    let done = false;

    const finishChunk = () => {
      if (done) return;
      done = true;
      if (state.karaokeEndWatchdog) {
        clearTimeout(state.karaokeEndWatchdog);
        state.karaokeEndWatchdog = null;
      }
      state.isPlayingKaraoke = false;
      clearKaraokeSingingClasses();
      els.micStatusText.textContent = state.hasRecordedAttempt ? "已完成" : "待命中";
    };

    const stepChunk = (now) => {
      if (!state.isPlayingKaraoke || done) return;
      if (!startT) startT = now;
      const prog = Math.min(0.99, (now - startT) / estMs);
      const idx = Math.min(totalM - 1, Math.floor(prog * totalM));
      cells.forEach((c, i) => {
        c.classList.toggle("singing", i === idx);
        c.classList.toggle("sung", i < idx);
      });
      state.karaokeRafId = requestAnimationFrame(stepChunk);
    };

    utter.onstart = () => {
      if (!startT) startT = performance.now();
      state.karaokeRafId = requestAnimationFrame(stepChunk);
    };
    utter.onend = finishChunk;
    utter.onerror = finishChunk;

    window.speechSynthesis.speak(utter);
    state.karaokeEndWatchdog = setTimeout(finishChunk, estMs + 1100);
  }

  function stopKaraokePlayback(keepABFlag) {
    if (state.countInTimer) {
      clearInterval(state.countInTimer);
      state.countInTimer = null;
    }
    if (state.karaokeEndWatchdog) {
      clearTimeout(state.karaokeEndWatchdog);
      state.karaokeEndWatchdog = null;
    }
    if (state.karaokeRafId) {
      cancelAnimationFrame(state.karaokeRafId);
      state.karaokeRafId = null;
    }
    if ("speechSynthesis" in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }
    els.countInBanner.classList.add("hidden");
    els.karaokeTrack.classList.remove("karaoke-playing");
    state.isPlayingKaraoke = false;
    els.btnPlayLabel.textContent = "導讀";
    if (!keepABFlag && state.isComparingAB) {
      state.isComparingAB = false;
      els.btnCompareAB.textContent = "AB比對";
      els.btnCompareAB.classList.remove("playing-active");
    }
    clearKaraokeSingingClasses();
  }

  function startKaraokePlayback(withCountIn, keepABFlag) {
    if (state.isPlayingKaraoke) {
      stopKaraokePlayback();
      return;
    }
    stopUserAudioPlayback(keepABFlag);
    if (state.isListening) {
      stopListening(true);
    }

    const q = getCurrentQuestion();
    if (!q) return;

    state.isPlayingKaraoke = true;
    els.karaokeTrack.classList.add("karaoke-playing");
    els.btnPlayLabel.textContent = "停止";

    const useCountIn = withCountIn && els.chkCountIn.checked;
    const rate = parseFloat(els.speedSelect.value) || 0.85;

    if (useCountIn) {
      let beat = 3;
      const beatIntervalMs = Math.round(560 / rate);
      els.countInBanner.textContent = `預備跟讀... ${beat}`;
      els.countInBanner.classList.remove("hidden");
      playMetronomeClick(false);

      state.countInTimer = setInterval(() => {
        beat--;
        if (beat > 0) {
          els.countInBanner.textContent = `預備跟讀... ${beat}`;
          playMetronomeClick(false);
        } else {
          clearInterval(state.countInTimer);
          state.countInTimer = null;
          els.countInBanner.textContent = "請同步開口跟讀";
          playMetronomeClick(true);
          speakWithKaraokeWipe(q, rate);
        }
      }, beatIntervalMs);
    } else {
      speakWithKaraokeWipe(q, rate);
    }
  }

  function speakWithKaraokeWipe(q, rate) {
    if (!("speechSynthesis" in window)) {
      alert("您的瀏覽器不支援 Web Speech TTS 語音合成，請使用 Chrome 或 Edge。");
      stopKaraokePlayback();
      return;
    }

    const wasBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
    if (wasBusy) {
      window.speechSynthesis.cancel();
    }

    // 用無頓號自然句發音，保留自然語流
    const naturalSentence = q.chunks.map((c) => c.surface).join("");
    const utter = new SpeechSynthesisUtterance(naturalSentence);
    utter.lang = "ja-JP";
    utter.rate = rate;
    utter.volume = 1;

    const voice = pickBestJapaneseVoice();
    if (voice) utter.voice = voice;

    const moraCells = Array.from(els.karaokeTrack.querySelectorAll(".mora-cell"));
    const totalMoras = moraCells.length;

    // 預估每拍時間（日文母語 1.0x 約 125~135ms/拍，加上句尾餘韻）
    const msPerMora = 138 / rate;
    const totalEstimatedMs = Math.max(800, totalMoras * msPerMora);

    let startTime = null;
    let speechEnded = false;

    function finishPlayback() {
      if (speechEnded) return;
      speechEnded = true;
      if (state.karaokeEndWatchdog) {
        clearTimeout(state.karaokeEndWatchdog);
        state.karaokeEndWatchdog = null;
      }
      moraCells.forEach((c) => {
        c.classList.remove("singing");
        c.classList.add("sung");
      });
      const finishedAB = state.isComparingAB;
      setTimeout(() => {
        if (state.isPlayingKaraoke) {
          stopKaraokePlayback(false);
          if (finishedAB) {
            els.micIndicator.classList.add("done-ok");
            els.micStatusText.textContent = "AB 重音比對完成";
          }
        }
      }, 420);
    }

    function stepFrame(now) {
      if (!state.isPlayingKaraoke || speechEnded) return;
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(0.99, elapsed / totalEstimatedMs);
      const activeIdx = Math.min(totalMoras - 1, Math.floor(progress * totalMoras));

      moraCells.forEach((cell, idx) => {
        if (idx < activeIdx) {
          cell.classList.remove("singing");
          cell.classList.add("sung");
        } else if (idx === activeIdx) {
          cell.classList.add("singing");
          cell.classList.remove("sung");
        } else {
          cell.classList.remove("singing", "sung");
        }
      });

      if (state.isComparingAB && moraCells[activeIdx]) {
        setABSyncCursorOnCell(moraCells[activeIdx], "B 標準音", true);
      }

      const activeChunkIdx = state.flatMoras[activeIdx]?.chunkIndex;
      document.querySelectorAll(".karaoke-chunk").forEach((chEl) => {
        chEl.classList.toggle(
          "chunk-active",
          Number(chEl.dataset.chunkIndex) === activeChunkIdx
        );
      });

      state.karaokeRafId = requestAnimationFrame(stepFrame);
    }

    utter.onstart = () => {
      if (!startTime) startTime = performance.now();
      state.karaokeRafId = requestAnimationFrame(stepFrame);
    };

    utter.onend = finishPlayback;

    utter.onerror = () => {
      speechEnded = true;
      stopKaraokePlayback(false);
    };

    // 避免 Android Chromium 同一個 tick 內 cancel() 與 speak() 競態互砍
    const launchSpeak = () => {
      if (!state.isPlayingKaraoke) return;
      window.speechSynthesis.speak(utter);
      setTimeout(() => {
        if (state.isPlayingKaraoke && !startTime && !speechEnded) {
          startTime = performance.now();
          state.karaokeRafId = requestAnimationFrame(stepFrame);
        }
      }, 180);
      // 行動版 TTS onend 萬一漏觸發時的自動收尾保護
      state.karaokeEndWatchdog = setTimeout(() => {
        if (state.isPlayingKaraoke && !speechEnded) {
          finishPlayback();
        }
      }, totalEstimatedMs + 1800);
    };

    if (wasBusy) {
      setTimeout(launchSpeak, 55);
    } else {
      launchSpeak();
    }
  }

  // ==================== 口語輸入 (SpeechRecognition + Gemini Live STT + MediaRecorder) ====================
  const PUNCT_RE = /[、。！？!?.,\s「」『』（）()・~～ー—\-]/g;
  const HIRA_CHAR_RE = /^[\u3041-\u3096ー]$/;

  // 從單一詞塊 (surface, cleanRead) 自動拆解「漢字詞幹 ➔ 平假名讀音」，
  // 確保使用者只講到一半（如只講「写真」還沒講「を」）或動詞變化講錯（如「撮り」而非「撮ら」）時也能即時轉為假名填格！
  function extractKanjiReadingPairs(rawSurface, cleanRead) {
    const pairs = [];
    const cleanSurf = rawSurface.replace(/[、。！？!?.,\s「」『』（）()・]/g, "");
    if (!cleanSurf || !cleanRead) return pairs;

    pairs.push([cleanSurf, cleanRead]);

    const hiraSurf = kataToHira(cleanSurf);
    let p = 0;
    while (
      p < hiraSurf.length &&
      p < cleanRead.length &&
      HIRA_CHAR_RE.test(hiraSurf[p]) &&
      hiraSurf[p] === cleanRead[p]
    ) {
      p++;
    }

    let sSurf = hiraSurf.length;
    let sRead = cleanRead.length;
    while (
      sSurf > p &&
      sRead > p &&
      HIRA_CHAR_RE.test(hiraSurf[sSurf - 1]) &&
      hiraSurf[sSurf - 1] === cleanRead[sRead - 1]
    ) {
      sSurf--;
      sRead--;
    }

    const coreOrig = cleanSurf.slice(p, sSurf);
    const coreHiraSurf = hiraSurf.slice(p, sSurf);
    const coreRead = cleanRead.slice(p, sRead);

    if (coreOrig && coreRead && coreOrig !== coreRead) {
      pairs.push([coreOrig, coreRead]);

      // 若漢字詞幹中間夾有送假名（如「持ち帰」➔「もちかえ」），進一步用假名錨點切分各漢字讀音
      const tokens = coreHiraSurf.match(/[\u3041-\u3096ー]+|[^\u3041-\u3096ー]+/g);
      const origTokens = coreOrig.match(/[\u3041-\u3096\u30a1-\u30f6ー]+|[^\u3041-\u3096\u30a1-\u30f6ー]+/g);
      if (tokens && origTokens && tokens.length === origTokens.length && tokens.length >= 3) {
        let pattern = "^";
        const kanjiIndices = [];
        tokens.forEach((tk, idx) => {
          if (HIRA_CHAR_RE.test(tk[0])) {
            pattern += tk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          } else {
            pattern += "(.+?)";
            kanjiIndices.push(idx);
          }
        });
        pattern += "$";
        try {
          const m = coreRead.match(new RegExp(pattern));
          if (m) {
            kanjiIndices.forEach((tokIdx, groupIdx) => {
              const kText = origTokens[tokIdx];
              const rText = m[groupIdx + 1];
              if (kText && rText) pairs.push([kText, rText]);
            });
          }
        } catch (_) {}
      }
    }

    return pairs;
  }

  const COMMON_KANJI_FALLBACK = [
    ["今日", "きょう"], ["昨日", "きのう"], ["明日", "あした"], ["毎日", "まいにち"],
    ["今週", "こんしゅう"], ["来週", "らいしゅう"], ["先週", "せんしゅう"],
    ["今年", "ことし"], ["来年", "らいねん"], ["去年", "きょねん"],
    ["時間", "じかん"], ["電話", "でんわ"], ["電車", "でんしゃ"], ["仕事", "しごと"],
    ["会社", "かいしゃ"], ["先生", "せんせい"], ["学生", "がくせい"], ["友達", "ともだち"],
    ["大丈夫", "だいじょうぶ"], ["本当", "ほんとう"], ["元気", "げんき"], ["天気", "てんき"],
    ["私", "わたし"], ["僕", "ぼく"], ["彼", "かれ"], ["何", "なに"], ["今", "いま"],
    ["人", "ひと"], ["方", "かた"], ["日", "ひ"], ["時", "じ"], ["分", "ふん"],
    ["行", "い"], ["来", "き"], ["見", "み"], ["言", "い"], ["思", "おも"],
    ["知", "し"], ["出", "で"], ["入", "はい"], ["買", "か"], ["書", "か"],
    ["聞", "き"], ["聴", "き"], ["読", "よ"], ["飲", "の"], ["食", "た"],
    ["話", "はな"], ["待", "ま"], ["持", "も"], ["帰", "かえ"], ["使", "つか"],
    ["作", "つく"], ["撮", "と"], ["取", "と"], ["座", "すわ"], ["立", "た"],
    ["寝", "ね"], ["起", "お"], ["開", "あ"], ["閉", "し"], ["忘", "わす"],
    ["覚", "おぼ"], ["教", "おし"], ["借", "か"], ["貸", "か"], ["返", "かえ"],
    ["送", "おく"], ["届", "とど"], ["決", "き"], ["調", "しら"], ["選", "えら"],
    ["10", "じゅう"], ["１０", "じゅう"],
    ["1", "いち"], ["１", "いち"], ["一", "いち"],
    ["2", "に"], ["２", "に"], ["二", "に"],
    ["3", "さん"], ["３", "さん"], ["三", "さん"],
    ["4", "よん"], ["４", "よん"], ["四", "よん"],
    ["5", "ご"], ["５", "ご"], ["五", "ご"],
    ["6", "ろく"], ["６", "ろく"], ["六", "ろく"],
    ["7", "なな"], ["７", "なな"], ["七", "なな"],
    ["8", "はち"], ["８", "はち"], ["八", "はち"],
    ["9", "きゅう"], ["９", "きゅう"], ["九", "きゅう"]
  ];

  function normalizeJapaneseToHira(rawText, q) {
    let text = rawText.replace(/[、。！？!?.,\s「」『』（）()・]/g, "");

    // 1. 先將題目詞塊 surface 與自動拆解出的漢字詞幹轉為平假名
    const replacements = [];
    q.chunks.forEach((ch) => {
      const cleanRead = kataToHira(
        ch.reading.replace(/[＼\\／'/、。！？!?.,\s「」『』（）()・]/g, "")
      );
      extractKanjiReadingPairs(ch.surface, cleanRead).forEach((pair) => {
        replacements.push(pair);
      });
    });

    // 2. 加入題目額外允許的同音/異體漢字映射
    if (q.acceptedKanjiMap) {
      Object.entries(q.acceptedKanjiMap).forEach(([k, v]) => {
        const cleanK = k.replace(/[、。！？!?.,\s「」『』（）()・]/g, "");
        const cleanV = kataToHira(v.replace(/[＼\\／'/]/g, ""));
        if (cleanK && cleanV) replacements.push([cleanK, cleanV]);
      });
    }

    // 依長度由長到短替換，避免短詞先切碎長詞
    replacements.sort((a, b) => b[0].length - a[0].length);
    for (const [kanji, hira] of replacements) {
      if (kanji && text.includes(kanji)) {
        text = text.split(kanji).join(hira);
      }
    }

    // 3. 若使用者講了題目以外的其他漢字（如講錯單字），以常用漢字表兜底轉為平假名
    for (const [kanji, hira] of COMMON_KANJI_FALLBACK) {
      if (text.includes(kanji)) {
        text = text.split(kanji).join(hira);
      }
    }

    // 去除可能混入的英文字母或雜訊符號，避免干擾假名拍數對齊
    return kataToHira(text).replace(/[A-Za-z0-9_"'`~^|<>\[\]{}@#$%&*+=:;/?\\-]/g, "");
  }

  // 將平假名字串拆成拍 (Mora) 陣列，供序列對齊
  function splitHiraToMoraStrings(hiraStr) {
    const res = [];
    for (let i = 0; i < hiraStr.length; i++) {
      const ch = hiraStr[i];
      if (SMALL_KANA.has(ch) && res.length > 0) {
        res[res.length - 1] += ch;
      } else {
        res.push(ch);
      }
    }
    return res;
  }

  function isSameMora(spoken, targetHira) {
    return (
      spoken === targetHira ||
      (spoken === "わ" && targetHira === "は") ||
      (spoken === "お" && targetHira === "を") ||
      (spoken === "え" && targetHira === "へ")
    );
  }

  // 半全域序列對齊 (Prefix-aware Edit Distance)：
  // 將使用者實際說出的拍子逐格貼入目標空格（命中=綠字、替換錯字=紅字、多講=紅氣泡）
  function alignSpokenMorasDetailed(spokenMoraList, targetMoras) {
    const m = spokenMoraList.length;
    const n = targetMoras.length;

    targetMoras.forEach((t) => {
      t.spokenHit = false;
      t.spokenWrong = null;
      t.spokenMissed = false;
      t.extraBefore = [];
      t.extraAfter = [];
    });

    if (m === 0 || n === 0) return;

    const dp = Array.from({ length: m + 1 }, () => new Float64Array(n + 1));
    const bt = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1));
    // 1: match/sub (diag), 2: insert extra spoken (up), 3: delete target (left)

    for (let i = 1; i <= m; i++) {
      dp[i][0] = i * 1.0;
      bt[i][0] = 2;
    }
    for (let j = 1; j <= n; j++) {
      dp[0][j] = j * 1.0;
      bt[0][j] = 3;
    }

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const match = isSameMora(spokenMoraList[i - 1], targetMoras[j - 1].hira);
        // 替換成本設為 0.85 (< 插入/刪除 1.0)，確保講錯字時優先填入當前空格標紅字，而非變成格外的 +X 氣泡
        const diagCost = dp[i - 1][j - 1] + (match ? 0 : 0.85);
        const upCost = dp[i - 1][j] + 1.0;
        const leftCost = dp[i][j - 1] + 1.0;

        if (diagCost <= upCost && diagCost <= leftCost) {
          dp[i][j] = diagCost;
          bt[i][j] = 1;
        } else if (upCost <= leftCost) {
          dp[i][j] = upCost;
          bt[i][j] = 2;
        } else {
          dp[i][j] = leftCost;
          bt[i][j] = 3;
        }
      }
    }

    // 找出最適合目前口說進度的前綴終點 bestJ（說到一半不會亂把後半段塞滿）
    let bestJ = Math.min(m, n);
    let bestCost = dp[m][bestJ];
    for (let j = 1; j <= n; j++) {
      if (
        dp[m][j] < bestCost - 0.001 ||
        (Math.abs(dp[m][j] - bestCost) <= 0.001 && Math.abs(j - m) < Math.abs(bestJ - m))
      ) {
        bestCost = dp[m][j];
        bestJ = j;
      }
    }

    // 回溯對齊結果
    const ops = [];
    let i = m;
    let j = bestJ;
    while (i > 0 || j > 0) {
      const move = bt[i][j];
      if (i > 0 && j > 0 && move === 1) {
        ops.push({ type: "diag", s: spokenMoraList[i - 1], tIdx: j - 1 });
        i--;
        j--;
      } else if (i > 0 && (j === 0 || move === 2)) {
        ops.push({ type: "ins", s: spokenMoraList[i - 1], beforeIdx: j });
        i--;
      } else {
        ops.push({ type: "del", tIdx: j - 1 });
        j--;
      }
    }
    ops.reverse();

    for (const op of ops) {
      if (op.type === "diag") {
        const target = targetMoras[op.tIdx];
        if (isSameMora(op.s, target.hira)) {
          target.spokenHit = true;
        } else {
          target.spokenWrong = op.s;
        }
      } else if (op.type === "ins") {
        if (op.beforeIdx < n) {
          targetMoras[op.beforeIdx].extraBefore.push(op.s);
        } else if (n > 0) {
          targetMoras[n - 1].extraAfter.push(op.s);
        }
      } else if (op.type === "del") {
        targetMoras[op.tIdx].spokenMissed = true;
      }
    }

    // 若已停止錄音且使用者至少講了半句以上，句尾漏講的拍子也標記為漏唸以便檢討
    if (!state.isListening && state.hasRecordedAttempt && m >= Math.ceil(n * 0.5)) {
      for (let k = bestJ; k < n; k++) {
        if (!targetMoras[k].spokenHit && !targetMoras[k].spokenWrong) {
          targetMoras[k].spokenMissed = true;
        }
      }
    }
  }

  // 智慧文法與接續錯誤診斷（極簡模式：僅在偵測到具體文法接續陷阱時提示，不顯示冗長祝賀橫幅）
  function diagnoseCommonTraps(rawTranscript, normalizedHira) {
    const tips = [];
    if (normalizedHira.includes("あついのうちに")) {
      tips.push("接續提醒：い形容詞「熱い」直接加「うちに」，不加「の」。");
    }
    if (normalizedHira.includes("ばかりのに")) {
      tips.push("接續提醒：「～たばかり」接「のに」需加「な」➔「ばかりなのに」。");
    }
    if (normalizedHira.includes("しざるを")) {
      tips.push("變化提醒：「する」接「ざるを得ない」須改為「せざるを得ません」。");
    }
    if (normalizedHira.includes("ささせて")) {
      tips.push("さ入れ言葉提醒：サ變動詞使役為「説明させて」，多了一個「さ」。");
    }
    if (normalizedHira.includes("おおあめなにも") || normalizedHira.includes("おおあめのにも")) {
      tips.push("接續提醒：名詞直接接「にもかかわらず」，不加「な／の」。");
    }
    if (normalizedHira.includes("おかえりになられ")) {
      tips.push("雙重敬語提醒：「お帰りになる」已是尊敬語，不必再加「られる」。");
    }

    if (tips.length > 0) {
      els.diagnosticTip.textContent = tips[0];
      els.diagnosticTip.className = "diagnostic-tip warn";
      els.diagnosticTip.classList.remove("hidden");
    } else {
      els.diagnosticTip.classList.add("hidden");
    }
  }

  function evaluateTranscript(rawText) {
    const q = getCurrentQuestion();
    if (!q || !rawText.trim()) return;

    state.lastRawTranscript = rawText.trim();
    els.liveTranscript.textContent = rawText;

    const normHira = normalizeJapaneseToHira(rawText, q);
    const spokenMoras = splitHiraToMoraStrings(normHira);
    alignSpokenMorasDetailed(spokenMoras, state.flatMoras);

    const totalHits = state.flatMoras.filter((m) => m.spokenHit).length;
    const accuracy = Math.round((totalHits / Math.max(1, state.flatMoras.length)) * 100);
    els.accuracyScore.textContent = `${accuracy}%`;
    els.accuracyScore.parentElement?.classList.toggle("score-high", accuracy >= 88);
    els.accuracyScore.parentElement?.classList.toggle(
      "score-mid",
      accuracy > 0 && accuracy < 88
    );

    if (!state.isListening && state.lastPitchFrames) {
      applyAcousticPitchToMoras(state.lastPitchFrames);
    }

    renderKaraokeTrack();
    diagnoseCommonTraps(rawText, normHira);
    updateInlineDiagnostics();

    if (accuracy >= 88 && !state.completedCurrent) {
      state.completedCurrent = true;
      state.streak++;
      state.doneIds.add(q.id);
      saveDoneIds(state.doneIds);
      els.streakBadge.textContent = `連 ${state.streak}`;
      els.streakBadge.classList.remove("hidden");
      els.micIndicator.classList.add("done-ok");
      playSuccessChime();
      updateAnalysisVisibility();
    }
  }

  async function startAudioRecording(enableRestFallbackOnStop) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      state.activeMicStream = stream;
      state.recordedChunks = [];
      attachLiveF0Tap(stream);
      const recorder = new MediaRecorder(stream);
      state.mediaRecorder = recorder;
      const questionAtStart = getCurrentQuestion();

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) state.recordedChunks.push(e.data);
      };

      recorder.onstop = async () => {
        detachLiveF0Tap();
        if (state.recordStartMs > 0) {
          state.lastRecordDurationMs = Math.max(600, Date.now() - state.recordStartMs);
          state.recordStartMs = 0;
        }
        stream.getTracks().forEach((t) => t.stop());
        if (state.activeMicStream === stream) {
          state.activeMicStream = null;
        }
        if (state.recordedChunks.length > 0) {
          if (state.userAudioUrl) URL.revokeObjectURL(state.userAudioUrl);
          const mimeType = recorder.mimeType || "audio/webm";
          const blob = new Blob(state.recordedChunks, { type: mimeType });
          state.lastAudioBlob = blob;
          state.userAudioUrl = URL.createObjectURL(blob);
          els.btnReplayUser.disabled = false;
          els.btnCompareAB.disabled = false;

          // 立即執行本機聲學 F0 音高分析，在音軌疊加實測高低虛線與走音箭頭（零延遲）
          if (getCurrentQuestion() === questionAtStart) {
            await analyzeUserAudioBlob(blob);
          }

          // 保底機制：若即時串流因網路阻擋未收到任何文字，錄音結束後自動用音檔極速補填空格
          if (
            enableRestFallbackOnStop &&
            window.GeminiIntegration &&
            window.GeminiIntegration.getConfig().apiKey
          ) {
            await new Promise((r) => setTimeout(r, 450));
            if (
              !state.lastRawTranscript &&
              !state.isListening &&
              getCurrentQuestion() === questionAtStart
            ) {
              els.micStatusText.textContent = "⏳ 正在辨識剛才的口說填入空格...";
              try {
                const fallbackText =
                  await window.GeminiIntegration.transcribeAudioWithGemini(blob);
                if (fallbackText && getCurrentQuestion() === questionAtStart) {
                  evaluateTranscript(fallbackText);
                  els.micStatusText.textContent = "已完成";
                } else if (!state.lastRawTranscript) {
                  els.micStatusText.textContent = "未偵測到清晰日文語音，請再試一次";
                }
              } catch (_) {
                els.micStatusText.textContent = "錄音已完成（可點 Gemini 聽音批改）";
              }
            }
          }
        }
      };

      state.recordStartMs = Date.now();
      recorder.start();
      return stream;
    } catch (err) {
      return null;
    }
  }

  function resetCurrentSpokenSlots() {
    state.lastRawTranscript = "";
    state.committedSpeechPrefix = "";
    state.userSpeechWindow = null;
    state.lastPitchFrames = null;
    state.aiReport = null;
    state.selectedIssueChunkIndex = null;
    state.flatMoras.forEach((m) => {
      m.spokenHit = false;
      m.spokenWrong = null;
      m.spokenMissed = false;
      m.userPitchNorm = null;
      m.userPitchSt = null;
      m.userPitchMismatch = null;
      m.extraBefore = [];
      m.extraAfter = [];
    });
    state.parsedChunks.forEach((ch) => {
      ch.acousticIssue = null;
      ch.aiIssue = null;
    });
    els.accuracyScore.textContent = "--%";
    els.accuracyScore.parentElement?.classList.remove("score-high", "score-mid");
    els.micIndicator.classList.remove("done-ok");
    els.btnGeminiGrade.classList.remove("ai-done");
    els.btnGeminiGrade.textContent = "AI 批改";
    els.liveTranscript.textContent = "";
    els.transcriptRow.classList.add("hidden");
    els.diagnosticTip.classList.add("hidden");
    if (els.inlineDiagBox) els.inlineDiagBox.classList.add("hidden");
    if (els.pitchMiniLegend) els.pitchMiniLegend.classList.add("hidden");
    renderKaraokeTrack();
  }

  function toggleListening() {
    if (state.isListening) {
      stopListening(true);
    } else {
      startListening();
    }
  }

  function startNativeSpeechRecognition({ onFatalError }) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return false;

    const rec = new SpeechRec();
    rec.lang = "ja-JP";
    rec.interimResults = true;
    rec.continuous = true;
    state.recognition = rec;

    let latestSessionFinal = "";
    let fatalOccurred = false;

    rec.onresult = (event) => {
      let sessionFinal = "";
      let sessionInterim = "";
      for (let i = 0; i < event.results.length; i++) {
        const seg = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          sessionFinal += seg;
        } else {
          sessionInterim += seg;
        }
      }
      latestSessionFinal = sessionFinal;
      const fullText = state.committedSpeechPrefix + sessionFinal + sessionInterim;
      if (fullText.trim()) {
        evaluateTranscript(fullText);
      }
    };

    rec.onerror = (event) => {
      const err = event.error;
      if (
        err === "not-allowed" ||
        err === "service-not-allowed" ||
        err === "audio-capture" ||
        err === "network"
      ) {
        fatalOccurred = true;
        state.recognition = null;
        if (typeof onFatalError === "function") {
          onFatalError(err);
        }
      }
    };

    rec.onend = () => {
      if (latestSessionFinal) {
        state.committedSpeechPrefix += latestSessionFinal;
        latestSessionFinal = "";
      }
      // 若使用者仍在口說中（只是短暫停頓換氣）且未發生錯誤，自動無縫續接辨識
      if (state.isListening && !fatalOccurred && state.recognition === rec) {
        try {
          rec.start();
          return;
        } catch (_) {}
      }
      if (state.recognition === rec) {
        state.recognition = null;
      }
    };

    try {
      rec.start();
      return true;
    } catch (err) {
      state.recognition = null;
      if (typeof onFatalError === "function") {
        onFatalError("start-failed");
      }
      return false;
    }
  }

  async function launchGeminiRealtimeStt(stream, sharedCtx) {
    const GI = window.GeminiIntegration;
    if (!GI || !GI.GeminiRealtimeTranscriber || !stream) return false;

    if (state.realtimeTranscriber) {
      state.realtimeTranscriber.abort();
    }

    const activeQuestion = getCurrentQuestion();
    const transcriber = new GI.GeminiRealtimeTranscriber({
      onTranscript: (liveText) => {
        if (getCurrentQuestion() !== activeQuestion) return;
        evaluateTranscript(liveText);
      },
      onStatus: (st) => {
        if (st === "listening" && state.isListening) {
          els.micStatusText.textContent = "即時聽寫填字中...";
        }
      },
      onError: () => {}
    });

    state.realtimeTranscriber = transcriber;
    try {
      await transcriber.start(stream, sharedCtx);
      return true;
    } catch (_) {
      if (state.realtimeTranscriber === transcriber) {
        state.realtimeTranscriber.abort();
        state.realtimeTranscriber = null;
      }
      return false;
    }
  }

  // 靜音鍵盤草稿即時預填（組字確定後從左到右填格，不提前破梗後半句漢字與漏字，不提前跳檢討列）
  function previewManualDraft(rawText) {
    const q = getCurrentQuestion();
    if (!q) return;

    const trimmed = String(rawText || "").trim();
    if (state.hasRecordedAttempt && state.lastInputSource === "keyboard") {
      state.hasRecordedAttempt = false;
      updatePostRecordBarVisibility();
      if (els.inlineDiagBox) els.inlineDiagBox.classList.add("hidden");
    }

    if (!trimmed) {
      resetCurrentSpokenSlots();
      els.micStatusText.textContent = state.isKeyboardMode ? "靜音打字待命" : "待命中";
      return;
    }

    state.lastRawTranscript = trimmed;
    const normHira = normalizeJapaneseToHira(trimmed, q);
    const spokenMoras = splitHiraToMoraStrings(normHira);
    alignSpokenMorasDetailed(spokenMoras, state.flatMoras);

    const totalHits = state.flatMoras.filter((m) => m.spokenHit).length;
    const accuracy = Math.round((totalHits / Math.max(1, state.flatMoras.length)) * 100);
    els.accuracyScore.textContent = `${accuracy}%`;
    els.accuracyScore.parentElement?.classList.toggle("score-high", accuracy >= 88);
    els.accuracyScore.parentElement?.classList.toggle(
      "score-mid",
      accuracy > 0 && accuracy < 88
    );

    els.micIndicator.classList.remove("done-ok");
    els.micStatusText.textContent = "打字輸入中（按送出對答案）";
    renderKaraokeTrack();
  }

  function submitManualInput() {
    const val = (els.manualJapaneseInput?.value || "").trim();
    if (!val) {
      els.manualJapaneseInput?.focus();
      return;
    }
    state.lastInputSource = "keyboard";
    state.hasRecordedAttempt = true;
    evaluateTranscript(val);
    els.micIndicator.classList.add("done-ok");
    els.micStatusText.textContent = "鍵盤作答完成";
    updatePostRecordBarVisibility();
  }

  async function startListening() {
    stopKaraokePlayback();
    stopUserAudioPlayback();
    if (state.realtimeTranscriber) {
      state.realtimeTranscriber.abort();
      state.realtimeTranscriber = null;
    }

    // 點擊口說鍵時自動切回語音模式，隱藏鍵盤草稿列
    if (state.isKeyboardMode) {
      setKeyboardMode(false, false);
    }
    state.lastInputSource = "voice";

    // 開始新一輪錄音時隱藏檢討列，並清空本題舊填字
    state.hasRecordedAttempt = false;
    state.isListening = true;
    updatePostRecordBarVisibility();
    resetCurrentSpokenSlots();

    // 在點擊手勢同步解鎖 AudioContext，確保行動版瀏覽器音訊處理器 100% 正常觸發
    const sharedCtx = ensureAudioCtx();

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
    const GI = window.GeminiIntegration;
    const hasGeminiKey = Boolean(GI && GI.getConfig().apiKey);
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    els.btnSpeak.classList.add("recording");
    els.btnSpeakLabel.textContent = "停止";
    els.micIndicator.classList.remove("done-ok");
    els.micIndicator.classList.add("listening");
    els.micStatusText.textContent = "即時聽寫填字中...";

    // 情境 A：行動裝置 + 已設定 Gemini API Key
    if (isMobile && hasGeminiKey) {
      els.micStatusText.textContent = "啟動聽寫中（可直接開口）...";
      const stream = await startAudioRecording(true);
      if (!stream) {
        stopListening(false);
        setKeyboardMode(true, true);
        els.micStatusText.textContent = "無法存取麥克風，已切換至靜音打字輸入";
        return;
      }
      if (!state.isListening) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const wsOk = await launchGeminiRealtimeStt(stream, sharedCtx);
      if (!wsOk && state.isListening) {
        els.micStatusText.textContent = "錄音中（按句尾停止後自動填字）...";
      }
      return;
    }

    // 情境 B：行動裝置 + 尚未設定 Gemini API Key
    if (isMobile && !hasGeminiKey) {
      if (SpeechRec) {
        const started = startNativeSpeechRecognition({
          onFatalError: async (err) => {
            if (!state.isListening) return;
            const fallbackStream = await startAudioRecording(false);
            if (fallbackStream && state.isListening) {
              els.micStatusText.textContent =
                "⚠️ 此瀏覽器不支援內建聽寫（已開啟純錄音；點右上 ⚙️ 設定免費 API Key 即可即時填字）";
            } else {
              stopListening(false);
              setKeyboardMode(true, true);
              els.micStatusText.textContent = `⚠️ 無法啟動語音辨識 (${err})，已切換至打字輸入`;
            }
          }
        });
        if (started) return;
      }

      stopListening(false);
      setKeyboardMode(true, true);
      els.micStatusText.textContent =
        "⚠️ 請點右上「設定」填入免費 Gemini API Key 啟用口說，或直接打字練習";
      return;
    }

    // 情境 C：桌面版瀏覽器
    let nativeFailed = false;
    if (SpeechRec) {
      startNativeSpeechRecognition({
        onFatalError: (err) => {
          nativeFailed = true;
          if (!state.isListening) return;
          if (hasGeminiKey && state.activeMicStream) {
            launchGeminiRealtimeStt(state.activeMicStream, sharedCtx);
          } else if (err === "not-allowed") {
            stopListening(false);
            setKeyboardMode(true, true);
            els.micStatusText.textContent = "⚠️ 麥克風權限被拒絕，已切換至靜音打字輸入";
          }
        }
      });
    } else {
      nativeFailed = true;
    }

    const stream = await startAudioRecording(hasGeminiKey);
    if (!state.isListening) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      return;
    }

    if (nativeFailed) {
      if (stream && hasGeminiKey) {
        const wsOk = await launchGeminiRealtimeStt(stream, sharedCtx);
        if (!wsOk && state.isListening) {
          els.micStatusText.textContent = "🔴 錄音中（按句尾停止後自動填字）...";
        }
      } else if (!stream) {
        stopListening(false);
        setKeyboardMode(true, true);
        els.micStatusText.textContent = "⚠️ 無法存取麥克風，已切換至靜音打字輸入";
      }
    }
  }

  function stopListening(markAttemptFinished) {
    const wasListening = state.isListening;
    state.isListening = false;
    if (markAttemptFinished && wasListening) {
      state.hasRecordedAttempt = true;
    }

    els.btnSpeak.classList.remove("recording");
    els.btnSpeakLabel.textContent = "口說";
    els.micIndicator.classList.remove("listening");
    els.micStatusText.textContent = state.lastRawTranscript
      ? "已完成"
      : state.hasRecordedAttempt
        ? "錄音完成"
        : "待命中";

    if (state.recognition) {
      const rec = state.recognition;
      state.recognition = null;
      try {
        rec.stop();
      } catch (_) {}
    }

    if (state.realtimeTranscriber) {
      state.realtimeTranscriber.stopWithDrain();
      state.realtimeTranscriber = null;
    }

    if (state.mediaRecorder && state.mediaRecorder.state !== "inactive") {
      try {
        state.mediaRecorder.stop();
      } catch (_) {}
    } else if (state.activeMicStream) {
      detachLiveF0Tap();
      state.activeMicStream.getTracks().forEach((t) => t.stop());
      state.activeMicStream = null;
    }

    // 停止錄音後補齊句尾漏唸標記並刷新單屏診斷列
    if (state.hasRecordedAttempt && state.lastRawTranscript) {
      const q = getCurrentQuestion();
      if (q) {
        const normHira = normalizeJapaneseToHira(state.lastRawTranscript, q);
        alignSpokenMorasDetailed(splitHiraToMoraStrings(normHira), state.flatMoras);
      }
    }

    renderKaraokeTrack();
    updateInlineDiagnostics();
    updatePostRecordBarVisibility();
  }

  function stopUserAudioPlayback(keepABFlag) {
    if (state.abCompareTimer) {
      clearTimeout(state.abCompareTimer);
      state.abCompareTimer = null;
    }
    if (state.userAudioWatchdog) {
      clearTimeout(state.userAudioWatchdog);
      state.userAudioWatchdog = null;
    }
    if (state.userAudioRafId) {
      cancelAnimationFrame(state.userAudioRafId);
      state.userAudioRafId = null;
    }
    clearABSyncCursor();
    if (state.userAudioEl) {
      try {
        state.userAudioEl.onended = null;
        state.userAudioEl.onerror = null;
        state.userAudioEl.pause();
        state.userAudioEl.currentTime = 0;
      } catch (_) {}
      state.userAudioEl = null;
    }
    state.isPlayingUserAudio = false;
    els.btnReplayUser.textContent = "回放";
    els.btnReplayUser.classList.remove("playing-active");

    if (!keepABFlag) {
      state.isComparingAB = false;
      els.btnCompareAB.textContent = "AB比對";
      els.btnCompareAB.classList.remove("playing-active");
    }
  }

  function redoCurrentQuestion() {
    stopKaraokePlayback();
    stopUserAudioPlayback();
    if (state.isListening) {
      stopListening(false);
    }
    if (state.userAudioUrl) {
      URL.revokeObjectURL(state.userAudioUrl);
      state.userAudioUrl = null;
    }
    state.lastAudioBlob = null;
    state.hasRecordedAttempt = false;
    state.completedCurrent = false;
    state.revealedCurrent = false;
    state.peekedChunks.clear();
    els.btnReplayUser.disabled = true;
    els.btnCompareAB.disabled = true;
    els.geminiGradeCard.classList.add("hidden");
    if (els.manualJapaneseInput) {
      els.manualJapaneseInput.value = "";
    }
    state.isComposingIME = false;
    resetCurrentSpokenSlots();
    updateAnalysisVisibility();
    updatePostRecordBarVisibility();
    els.micStatusText.textContent = state.isKeyboardMode ? "靜音打字待命" : "已重置";
    if (state.isKeyboardMode && els.manualJapaneseInput) {
      els.manualJapaneseInput.focus();
    }
  }

  function playUserRecording(onEndedCallback, isPartOfAB) {
    if (!state.userAudioUrl) return;

    // 若單純點「🔁 回放」時正在回放，則切換為停止
    if (!isPartOfAB && state.isPlayingUserAudio && !state.isComparingAB) {
      stopUserAudioPlayback(false);
      els.micStatusText.textContent = "已停止回放";
      return;
    }

    // 關鍵修復：傳入 isPartOfAB 以保留 state.isComparingAB = true，不再誤把 B 段取消！
    stopKaraokePlayback(isPartOfAB);
    stopUserAudioPlayback(isPartOfAB);
    ensureAudioCtx();

    const audio = new Audio(state.userAudioUrl);
    state.userAudioEl = audio;
    state.isPlayingUserAudio = true;

    if (isPartOfAB) {
      els.micStatusText.textContent = "AB 比對 · A 段（你的錄音）";
      els.btnCompareAB.textContent = "A ▸ B 比對";
    } else {
      els.btnReplayUser.textContent = "停止";
      els.btnReplayUser.classList.add("playing-active");
      els.micStatusText.textContent = "正在回放錄音...";
    }

    // 計算 A 段同步掃描字格列表與發聲時間窗
    const allCells = Array.from(els.karaokeTrack.querySelectorAll(".mora-cell"));
    const spokenCells = allCells.filter((cell) => {
      const gIdx = Number(cell.dataset.globalIndex);
      const m = state.flatMoras[gIdx];
      return m && (m.spokenHit || m.spokenWrong);
    });
    const cursorCells = spokenCells.length >= 2 ? spokenCells : allCells;
    const estTotalSec = Math.max(0.6, (state.lastRecordDurationMs || 1800) / 1000);
    const winStartSec = state.userSpeechWindow ? state.userSpeechWindow.startSec : 0.06;
    const winEndSec = state.userSpeechWindow
      ? Math.max(winStartSec + 0.25, state.userSpeechWindow.endSec)
      : Math.max(winStartSec + 0.25, estTotalSec - 0.08);
    const playWallStartMs = performance.now();

    let endedHandled = false;
    const stepUserCursor = () => {
      if (endedHandled || !state.isPlayingUserAudio || state.userAudioEl !== audio) return;
      const curSec =
        Number.isFinite(audio.currentTime) && audio.currentTime > 0.01
          ? audio.currentTime
          : (performance.now() - playWallStartMs) / 1000;
      if (cursorCells.length > 0 && curSec >= winStartSec - 0.04) {
        const prog = Math.max(
          0,
          Math.min(0.999, (curSec - winStartSec) / Math.max(0.2, winEndSec - winStartSec))
        );
        const cIdx = Math.min(cursorCells.length - 1, Math.floor(prog * cursorCells.length));
        setABSyncCursorOnCell(
          cursorCells[cIdx],
          isPartOfAB ? "A 你的音" : "回放",
          false
        );
      }
      state.userAudioRafId = requestAnimationFrame(stepUserCursor);
    };

    const handleEnded = () => {
      if (endedHandled) return;
      endedHandled = true;
      if (state.userAudioWatchdog) {
        clearTimeout(state.userAudioWatchdog);
        state.userAudioWatchdog = null;
      }
      if (state.userAudioRafId) {
        cancelAnimationFrame(state.userAudioRafId);
        state.userAudioRafId = null;
      }
      clearABSyncCursor();
      state.isPlayingUserAudio = false;
      state.userAudioEl = null;
      els.btnReplayUser.textContent = "回放";
      els.btnReplayUser.classList.remove("playing-active");
      if (typeof onEndedCallback === "function") {
        onEndedCallback();
      } else {
        els.micStatusText.textContent = "回放完畢";
      }
    };

    audio.onended = handleEnded;
    audio.onerror = () => {
      stopUserAudioPlayback(false);
      els.micStatusText.textContent = "⚠️ 錄音回放失敗，請重新錄製一次";
    };

    // 保險計時：部分行動版 WebM 容器無 duration 標頭時，若超過實際錄音秒數 + 900ms 仍未觸發 onended 則自動推進至 B 段
    if (state.lastRecordDurationMs > 0) {
      state.userAudioWatchdog = setTimeout(() => {
        if (state.isPlayingUserAudio && state.userAudioEl === audio) {
          try {
            audio.pause();
          } catch (_) {}
          handleEnded();
        }
      }, state.lastRecordDurationMs + 900);
    }

    audio.play()
      .then(() => {
        if (!endedHandled && state.isPlayingUserAudio) {
          state.userAudioRafId = requestAnimationFrame(stepUserCursor);
        }
      })
      .catch(() => {
        stopUserAudioPlayback(false);
        els.micStatusText.textContent = "⚠️ 瀏覽器阻擋音訊播放，請再點一次";
      });
  }

  function compareAB() {
    if (!state.userAudioUrl && !state.lastAudioBlob) return;

    // 若已在 AB 比對播放中，再按一次即可隨時停止
    if (state.isComparingAB) {
      stopUserAudioPlayback(false);
      stopKaraokePlayback(false);
      els.micStatusText.textContent = "已停止 AB 比對";
      return;
    }

    // 1. 先清理舊播放狀態（必須在設為 true 與解鎖 TTS 之前執行！）
    stopKaraokePlayback(false);
    stopUserAudioPlayback(false);

    // 2. 趁點擊手勢有效時預先喚醒手機端 Web Speech TTS 引擎（使用極短無聲日文單音，確保 Android 不略過空字串）
    if ("speechSynthesis" in window && !window.speechSynthesis.speaking) {
      try {
        const unlockUtter = new SpeechSynthesisUtterance("あ");
        unlockUtter.lang = "ja-JP";
        unlockUtter.volume = 0;
        unlockUtter.rate = 3.0;
        window.speechSynthesis.speak(unlockUtter);
      } catch (_) {}
    }

    // 3. 標記進入 AB 比對模式，播完 A 段後無縫接續 B 段標準重音導讀
    state.isComparingAB = true;
    els.btnCompareAB.textContent = "停止";
    els.btnCompareAB.classList.add("playing-active");

    playUserRecording(() => {
      if (!state.isComparingAB) return;
      els.micStatusText.textContent = "B段：播放標準重音導讀...";
      state.abCompareTimer = setTimeout(() => {
        state.abCompareTimer = null;
        if (!state.isComparingAB) return;
        startKaraokePlayback(false, true);
      }, 260);
    }, true);
  }

  // ==================== 事件綁定 ====================
  function setMobileFilterDrawerOpen(open) {
    if (!els.filterDrawer || !els.btnFilterToggle) return;
    els.filterDrawer.classList.toggle("mobile-collapsed", !open);
    els.btnFilterToggle.classList.toggle("open", open);
    els.btnFilterToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function bindEvents() {
    // 行動版頂部篩選抽屜開關（點擊外部自動收起）
    if (els.btnFilterToggle) {
      els.btnFilterToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        const isClosed = els.filterDrawer.classList.contains("mobile-collapsed");
        setMobileFilterDrawerOpen(isClosed);
      });
    }

    document.addEventListener("click", (e) => {
      if (
        window.innerWidth < 900 &&
        els.filterDrawer &&
        !els.filterDrawer.classList.contains("mobile-collapsed") &&
        !els.filterDrawer.contains(e.target) &&
        !els.btnFilterToggle.contains(e.target)
      ) {
        setMobileFilterDrawerOpen(false);
      }
    });

    // 級別篩選
    els.levelFilters.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      els.levelFilters.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      state.levelFilter = btn.dataset.level;
      applyFilters();
    });

    // 特訓主題篩選
    els.categoryFilters.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      els.categoryFilters.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      state.catFilter = btn.dataset.cat;
      applyFilters();
    });

    // 字幕顯示模式切換
    els.modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        els.modeTabs.forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        state.displayMode = tab.dataset.mode;
        updateAnalysisVisibility();
        renderKaraokeTrack();
      });
    });

    // 提示按鈕
    els.btnGrammarHint.addEventListener("click", () => {
      state.showGrammarHint = !state.showGrammarHint;
      els.btnGrammarHint.classList.toggle("active", state.showGrammarHint);
      els.grammarHintDrawer.classList.toggle("hidden", !state.showGrammarHint);
    });

    // 主控制列與檢討列
    els.btnSpeak.addEventListener("click", toggleListening);
    els.btnPlayKaraoke.addEventListener("click", () => startKaraokePlayback(true));
    els.btnReplayUser.addEventListener("click", () => playUserRecording(null, false));
    els.btnCompareAB.addEventListener("click", compareAB);
    els.btnRedoQuestion.addEventListener("click", redoCurrentQuestion);

    // 內嵌診斷列右上角動作鍵（AI 批改後切換展開完整評語；尚未批改時播放首個問題詞塊示範音）
    if (els.btnInlineDiagAction) {
      els.btnInlineDiagAction.addEventListener("click", () => {
        if (state.aiReport) {
          els.geminiGradeCard.classList.toggle("hidden");
          updateInlineDiagnostics();
          if (!els.geminiGradeCard.classList.contains("hidden")) {
            els.geminiGradeCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
          return;
        }
        const firstIssueChunk = state.parsedChunks.find(
          (c) =>
            Boolean(c.acousticIssue) ||
            c.moras.some((m) => Boolean(m.spokenWrong) || Boolean(m.spokenMissed))
        );
        if (firstIssueChunk) {
          speakSingleChunk(firstIssueChunk.chunkIndex);
        } else {
          startKaraokePlayback(false);
        }
      });
    }

    // 視窗縮放時重繪 SVG 實測音高折線座標
    window.addEventListener("resize", () => {
      if (!state.isListening && state.flatMoras.some((m) => m.userPitchNorm !== null)) {
        drawChunkF0Polylines();
      }
    });

    // 題目卡支援手機左右滑動快速換題
    if (els.promptBox) {
      let touchStartX = null;
      let touchStartY = null;
      els.promptBox.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
          }
        },
        { passive: true }
      );
      els.promptBox.addEventListener(
        "touchend",
        (e) => {
          if (touchStartX === null || e.changedTouches.length === 0) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          touchStartX = null;
          touchStartY = null;
          if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.6) {
            if (dx < 0) els.btnNext.click();
            else els.btnPrev.click();
          }
        },
        { passive: true }
      );
    }

    els.btnPrev.addEventListener("click", () => {
      state.currentIndex =
        (state.currentIndex - 1 + state.filteredQuestions.length) %
        state.filteredQuestions.length;
      loadCurrentQuestion();
    });

    els.btnNext.addEventListener("click", () => {
      state.currentIndex = (state.currentIndex + 1) % state.filteredQuestions.length;
      loadCurrentQuestion();
    });

    // 靜音鍵盤輸入（頂部快捷膠囊 + 抽屜按鈕雙入口同步）
    const handleToggleKeyboard = () => {
      setMobileFilterDrawerOpen(false);
      setKeyboardMode(!state.isKeyboardMode, true);
    };
    els.btnToggleManual.addEventListener("click", handleToggleKeyboard);
    if (els.btnQuickKeyboard) {
      els.btnQuickKeyboard.addEventListener("click", handleToggleKeyboard);
    }

    // 日文輸入法 (IME) 組字保護：正在拼羅馬字或選漢字時不提前觸發填格或 Enter 誤送出
    els.manualJapaneseInput.addEventListener("compositionstart", () => {
      state.isComposingIME = true;
    });

    els.manualJapaneseInput.addEventListener("compositionend", (e) => {
      state.isComposingIME = false;
      if (state.isListening) {
        evaluateTranscript(e.target.value);
      } else {
        previewManualDraft(e.target.value);
      }
    });

    els.manualJapaneseInput.addEventListener("input", (e) => {
      if (e.isComposing || state.isComposingIME) return;
      const val = e.target.value;
      if (state.isListening) {
        state.flatMoras.forEach((m) => (m.spokenHit = false));
        if (val.trim()) evaluateTranscript(val);
        else resetCurrentSpokenSlots();
      } else {
        previewManualDraft(val);
      }
    });

    els.manualJapaneseInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        if (e.isComposing || state.isComposingIME || e.keyCode === 229) return;
        e.preventDefault();
        submitManualInput();
      }
    });

    if (els.btnSubmitManual) {
      els.btnSubmitManual.addEventListener("click", submitManualInput);
    }

    // 隨機洗牌
    els.btnShuffle.addEventListener("click", () => {
      setMobileFilterDrawerOpen(false);
      for (let i = state.filteredQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [state.filteredQuestions[i], state.filteredQuestions[j]] = [
          state.filteredQuestions[j],
          state.filteredQuestions[i]
        ];
      }
      state.currentIndex = 0;
      loadCurrentQuestion();
    });

    // 自訂題目 Modal
    els.btnAddCustom.addEventListener("click", () => {
      setMobileFilterDrawerOpen(false);
      els.customModal.classList.remove("hidden");
    });
    els.btnCloseModal.addEventListener("click", () => {
      els.customModal.classList.add("hidden");
    });
    els.customModal.addEventListener("click", (e) => {
      if (e.target === els.customModal) els.customModal.classList.add("hidden");
    });

    els.btnSaveCustom.addEventListener("click", () => {
      const zh = els.customZh.value.trim();
      const surfaces = els.customSurface.value.trim().split(/\s+/).filter(Boolean);
      const readings = els.customReading.value.trim().split(/\s+/).filter(Boolean);
      if (!zh || readings.length === 0) {
        alert("請填寫中文題目與平假名重音標記！");
        return;
      }
      const chunks = readings.map((r, idx) => ({
        surface: surfaces[idx] || r.replace(/[＼\\／'/]/g, ""),
        reading: r
      }));
      const catNames = {
        grammar: "文法接續",
        verb: "動詞變化",
        keigo: "敬語轉換",
        accent: "重音陷阱"
      };
      const newQ = {
        id: "custom-" + Date.now(),
        level: els.customLevel.value,
        tags: [els.customCat.value],
        categoryLabel: catNames[els.customCat.value] || "自訂特訓",
        grammarPoint: "自訂口說句",
        zh,
        chunks,
        grammarHint: els.customHint.value.trim() || "自訂練習句",
        accentHint: "依照您標記的「＼」位置繪製高低重音軌"
      };
      state.allQuestions.unshift(newQ);
      els.customModal.classList.add("hidden");
      els.customZh.value = "";
      els.customSurface.value = "";
      els.customReading.value = "";
      els.customHint.value = "";
      applyFilters();
    });

    // 全域鍵盤快捷鍵
    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!els.customModal.classList.contains("hidden")) return;
      if (!els.geminiSettingsModal.classList.contains("hidden")) return;
      if (!els.catalogModal.classList.contains("hidden")) return;

      if (e.code === "Space") {
        e.preventDefault();
        startKaraokePlayback(true);
      } else if (e.code === "Enter") {
        e.preventDefault();
        toggleListening();
      } else if (e.key === "g" || e.key === "G") {
        e.preventDefault();
        els.btnGrammarHint.click();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        els.btnNext.click();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        els.btnPrev.click();
      }
    });
  }

  // ==================== 文法與題庫目錄 ====================
  function renderCatalog() {
    const keyword = (els.catalogSearchInput.value || "").trim().toLowerCase();
    const curQ = getCurrentQuestion();

    const list = state.allQuestions.filter((q) => {
      const lvlMatch =
        state.catalogLevelFilter === "ALL" ||
        (state.catalogLevelFilter === "accent"
          ? questionHasTag(q, "accent")
          : q.level === state.catalogLevelFilter);
      if (!lvlMatch) return false;
      if (!keyword) return true;
      const haystack = [
        q.level,
        q.categoryLabel,
        q.grammarPoint || q.targetBadge || "",
        q.zh,
        q.grammarHint || "",
        q.chunks.map((c) => c.surface).join("")
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(keyword);
    });

    const doneCount = list.filter((q) => state.doneIds.has(q.id)).length;
    els.catalogSummary.textContent = `顯示 ${list.length} 題（已完成 ${doneCount} 題）— 點擊任一考點直接跳題練習`;
    els.catalogList.innerHTML = "";

    if (list.length === 0) {
      els.catalogList.innerHTML =
        '<div class="live-msg system">找不到符合條件的文法，可試試其他關鍵字或用「✨ AI 動態出 3 題」生成！</div>';
      return;
    }

    list.forEach((q) => {
      const item = document.createElement("div");
      item.className = "catalog-item" + (curQ && curQ.id === q.id ? " is-current" : "");

      const main = document.createElement("div");
      main.className = "catalog-item-main";
      const gp = q.grammarPoint || q.targetBadge || q.categoryLabel;
      const doneMark = state.doneIds.has(q.id) ? '<span class="catalog-done">已練</span>' : "";

      main.innerHTML = `
        <div class="catalog-item-top">
          <span class="catalog-lvl">${q.level}</span>
          <span class="catalog-gp">${gp}</span>
          ${doneMark}
        </div>
        <div class="catalog-zh">${q.zh}</div>
      `;

      const aiBtn = document.createElement("button");
      aiBtn.className = "btn-ai-more";
      aiBtn.textContent = "+3題";
      aiBtn.title = `讓 Gemini 針對「${gp}」再出 3 題不同情境`;
      aiBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (!window.GeminiIntegration) return;
        const cfg = window.GeminiIntegration.getConfig();
        if (!cfg.apiKey) {
          els.catalogModal.classList.add("hidden");
          els.btnGeminiSettings.click();
          return;
        }
        aiBtn.disabled = true;
        aiBtn.textContent = "⏳ 出題中";
        try {
          const newQs = await window.GeminiIntegration.generateQuestionsWithGemini({
            level: q.level,
            category: "ALL",
            customTopic: `請專門針對「${gp}」這個文法／變化考點，設計 3 個不同生活或商務情境的口說例句。`,
            count: 3
          });
          if (newQs.length > 0) {
            state.allQuestions = [...newQs, ...state.allQuestions];
            state.levelFilter = "ALL";
            state.catFilter = "ALL";
            els.levelFilters.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.level === "ALL"));
            els.categoryFilters.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.cat === "ALL"));
            els.catalogModal.classList.add("hidden");
            applyFilters(newQs[0].id);
            els.diagnosticTip.textContent = `✨ 已針對「${gp}」新增 ${newQs.length} 題卡拉OK特訓，馬上開練！`;
            els.diagnosticTip.className = "diagnostic-tip perfect";
            els.diagnosticTip.classList.remove("hidden");
          }
        } catch (err) {
          alert(`AI 出題失敗：${err.message}`);
        } finally {
          aiBtn.disabled = false;
          aiBtn.textContent = "✨ +3題";
        }
      });

      item.addEventListener("click", () => {
        // 跳題：若目前篩選不包含這題，切到「全部＋綜合」以確保必能跳到
        const inCurrent = state.filteredQuestions.some((fq) => fq.id === q.id);
        if (!inCurrent) {
          state.levelFilter = "ALL";
          state.catFilter = "ALL";
          els.levelFilters.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.level === "ALL"));
          els.categoryFilters.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.cat === "ALL"));
        }
        els.catalogModal.classList.add("hidden");
        applyFilters(q.id);
      });

      item.appendChild(main);
      item.appendChild(aiBtn);
      els.catalogList.appendChild(item);
    });
  }

  function bindCatalogEvents() {
    els.btnOpenCatalog.addEventListener("click", () => {
      els.catalogModal.classList.remove("hidden");
      renderCatalog();
    });

    els.btnCloseCatalogModal.addEventListener("click", () => {
      els.catalogModal.classList.add("hidden");
    });

    els.catalogModal.addEventListener("click", (e) => {
      if (e.target === els.catalogModal) els.catalogModal.classList.add("hidden");
    });

    els.catalogSearchInput.addEventListener("input", renderCatalog);

    els.catalogLevelTabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      els.catalogLevelTabs.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      state.catalogLevelFilter = btn.dataset.clevel;
      renderCatalog();
    });
  }

  // ==================== Gemini 整合邏輯 ====================
  function refreshGeminiKeyStatus() {
    if (!window.GeminiIntegration) return;
    const cfg = window.GeminiIntegration.getConfig();
    const hasKey = Boolean(cfg.apiKey);
    els.apiKeyStatusDot.classList.toggle("on", hasKey);
    els.apiKeyStatusDot.classList.toggle("off", !hasKey);
  }

  function appendLiveLog(role, text) {
    const div = document.createElement("div");
    div.className = `live-msg ${role}`;
    const prefix = role === "user" ? "🧑 你：" : role === "ai" ? "🤖 Gemini 家教：" : "";
    div.textContent = prefix + text;
    els.liveTranscriptLog.appendChild(div);
    els.liveTranscriptLog.scrollTop = els.liveTranscriptLog.scrollHeight;
  }

  function bindGeminiEvents() {
    if (!window.GeminiIntegration) return;
    const GI = window.GeminiIntegration;

    // 1. 設定視窗
    els.btnGeminiSettings.addEventListener("click", () => {
      const cfg = GI.getConfig();
      els.geminiApiKeyInput.value = cfg.apiKey;
      els.geminiRestModelInput.value = cfg.restModel;
      els.geminiLiveModelInput.value = cfg.liveModel;
      els.geminiTopicPromptInput.value = cfg.topicPrompt;
      els.geminiSettingsModal.classList.remove("hidden");
    });

    els.btnCloseGeminiModal.addEventListener("click", () => {
      els.geminiSettingsModal.classList.add("hidden");
    });

    els.geminiSettingsModal.addEventListener("click", (e) => {
      if (e.target === els.geminiSettingsModal) {
        els.geminiSettingsModal.classList.add("hidden");
      }
    });

    els.btnSaveGeminiSettings.addEventListener("click", () => {
      GI.saveConfig({
        apiKey: els.geminiApiKeyInput.value,
        restModel: els.geminiRestModelInput.value,
        liveModel: els.geminiLiveModelInput.value,
        topicPrompt: els.geminiTopicPromptInput.value
      });
      refreshGeminiKeyStatus();
      els.geminiSettingsModal.classList.add("hidden");
    });

    els.btnClearGeminiKey.addEventListener("click", () => {
      GI.clearApiKey();
      els.geminiApiKeyInput.value = "";
      refreshGeminiKeyStatus();
    });

    // 2. 模式 B-1：Gemini 原生聽音重音＆詞塊結構化定位批改
    els.btnCloseGradeCard.addEventListener("click", () => {
      els.geminiGradeCard.classList.add("hidden");
      updateInlineDiagnostics();
    });

    els.btnGeminiGrade.addEventListener("click", async () => {
      const cfg = GI.getConfig();
      if (!cfg.apiKey) {
        els.btnGeminiSettings.click();
        return;
      }
      if (state.isListening) {
        stopListening(true);
        await new Promise((r) => setTimeout(r, 500));
      }
      if (!state.lastAudioBlob && !state.lastRawTranscript) {
        alert("請先點上方「口說」講完日文並按「停止錄音」，再點「AI 批改」喔！");
        return;
      }
      const q = getCurrentQuestion();
      if (!q) return;

      els.btnGeminiGrade.disabled = true;
      els.btnGeminiGrade.textContent = "分析中...";
      els.micStatusText.textContent = "AI 正在聽音定位重音與文法...";

      try {
        const result = await GI.gradeRecordingWithGemini({
          question: q,
          audioBlob: state.lastAudioBlob,
          transcript: state.lastRawTranscript
        });

        const structured =
          typeof result === "string"
            ? {
                heardJapanese: "",
                scores: null,
                overallSummary: result.split("\n")[0] || "AI 批改完成",
                betterTip: "",
                chunkIssues: [],
                rawReport: result
              }
            : result;

        state.aiReport = structured;
        state.parsedChunks.forEach((ch) => {
          ch.aiIssue = null;
        });
        (structured.chunkIssues || []).forEach((iss) => {
          if (state.parsedChunks[iss.chunkIndex] && !state.parsedChunks[iss.chunkIndex].aiIssue) {
            state.parsedChunks[iss.chunkIndex].aiIssue = iss;
          }
        });

        state.selectedIssueChunkIndex =
          structured.chunkIssues && structured.chunkIssues.length > 0
            ? structured.chunkIssues[0].chunkIndex
            : null;

        els.geminiGradeContent.textContent = structured.rawReport || "";
        // 預設保持收起大報告卡，將結果直接釘在詞塊標籤與單屏精簡診斷列（點「完整評語 ▾」才展開）
        els.geminiGradeCard.classList.add("hidden");
        els.btnGeminiGrade.classList.add("ai-done");
        els.btnGeminiGrade.textContent = "AI 已標記";
        els.micIndicator.classList.add("done-ok");
        els.micStatusText.textContent = "AI 聽音詞塊定位完成";

        renderKaraokeTrack();
        updateInlineDiagnostics();
      } catch (err) {
        els.geminiGradeCard.classList.remove("hidden");
        els.geminiGradeContent.textContent = `⚠️ 批改失敗：${err.message}`;
        els.btnGeminiGrade.textContent = "AI 批改";
        els.micStatusText.textContent = "AI 批改失敗";
      } finally {
        els.btnGeminiGrade.disabled = false;
      }
    });

    // 3. 模式 B-2：Gemini AI 動態出題
    els.btnGeminiGenerate.addEventListener("click", async () => {
      const cfg = GI.getConfig();
      if (!cfg.apiKey) {
        els.btnGeminiSettings.click();
        return;
      }

      const origText = els.btnGeminiGenerate.textContent;
      els.btnGeminiGenerate.textContent = "⏳ Gemini 出題中...";
      els.btnGeminiGenerate.disabled = true;

      try {
        const newQs = await GI.generateQuestionsWithGemini({
          level: state.levelFilter,
          category: state.catFilter,
          customTopic: cfg.topicPrompt,
          count: 3
        });
        if (newQs.length === 0) {
          alert("Gemini 未回傳有效題目，請再試一次。");
        } else {
          state.allQuestions = [...newQs, ...state.allQuestions];
          setMobileFilterDrawerOpen(false);
          applyFilters();
          els.diagnosticTip.textContent = `✨ 已加入 ${newQs.length} 題 Gemini 客製化卡拉OK新題目（含東京重音軌），現在可以直接開始盲說挑戰！`;
          els.diagnosticTip.className = "diagnostic-tip perfect";
          els.diagnosticTip.classList.remove("hidden");
        }
      } catch (err) {
        alert(`AI 出題失敗：${err.message}`);
      } finally {
        els.btnGeminiGenerate.textContent = origText;
        els.btnGeminiGenerate.disabled = false;
      }
    });

    // 4. 模式 A：Gemini Live API 即時雙向語音家教
    state.liveCoach = new GI.GeminiLiveCoach({
      onStatus: (status, label) => {
        els.liveConnBadge.textContent = label;
        els.liveConnBadge.className = `live-badge ${status}`;
        const connected = status === "connected";
        els.btnLiveConnect.textContent = connected ? "結束通話" : "開始通話";
        els.btnLiveConnect.classList.toggle("active", connected);
        els.btnLiveSyncQ.disabled = !connected;
        els.liveTextInput.disabled = !connected;
        els.btnLiveSendText.disabled = !connected;
      },
      onLog: (role, text) => appendLiveLog(role, text),
      onError: (msg) => appendLiveLog("system", `⚠️ ${msg}`)
    });

    els.btnToggleLivePanel.addEventListener("click", () => {
      els.geminiLivePanel.classList.toggle("hidden");
      if (!els.geminiLivePanel.classList.contains("hidden")) {
        els.geminiLivePanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    els.btnCloseLivePanel.addEventListener("click", () => {
      if (state.liveCoach && state.liveCoach.isConnected) {
        state.liveCoach.disconnect();
      }
      els.geminiLivePanel.classList.add("hidden");
    });

    els.btnLiveConnect.addEventListener("click", async () => {
      if (state.liveCoach.isConnected) {
        state.liveCoach.disconnect();
        return;
      }
      const cfg = GI.getConfig();
      if (!cfg.apiKey) {
        els.btnGeminiSettings.click();
        return;
      }
      // 避免與瀏覽器內建語音辨識搶麥克風
      stopListening(false);
      stopKaraokePlayback();
      stopUserAudioPlayback();

      try {
        await state.liveCoach.connect(getCurrentQuestion());
      } catch (err) {
        appendLiveLog("system", `⚠️ 無法連線：${err.message}`);
      }
    });

    els.btnLiveSyncQ.addEventListener("click", () => {
      state.liveCoach.syncQuestion(getCurrentQuestion());
    });

    const sendLiveText = () => {
      const txt = els.liveTextInput.value.trim();
      if (!txt || !state.liveCoach.isConnected) return;
      state.liveCoach.sendText(txt);
      els.liveTextInput.value = "";
    };

    els.btnLiveSendText.addEventListener("click", sendLiveText);
    els.liveTextInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        sendLiveText();
      }
    });

    refreshGeminiKeyStatus();
  }

  // ==================== 初始化 ====================
  if ("speechSynthesis" in window) {
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }
  bindEvents();
  bindCatalogEvents();
  bindGeminiEvents();
  applyFilters();
})();
