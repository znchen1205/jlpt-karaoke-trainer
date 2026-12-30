// Gemini API 整合模組：
// 1. Gemini Live API (BidiGenerateContent WebSocket 雙向即時語音家教)
// 2. Gemini REST API (原生聽音重音批改 + AI 動態出題)
(function () {
  "use strict";

  const STORAGE_KEYS = {
    apiKey: "jlpt_karaoke_gemini_key",
    restModel: "jlpt_karaoke_gemini_rest_model",
    liveModel: "jlpt_karaoke_gemini_live_model",
    topicPrompt: "jlpt_karaoke_gemini_topic"
  };

  const DEFAULT_REST_MODEL = "gemini-3.5-flash-lite";
  const DEFAULT_LIVE_MODEL = "gemini-live-1";
  const DEPRECATED_REST = new Set(["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]);
  const DEPRECATED_LIVE = new Set([
    "gemini-2.5-flash-native-audio-preview-12-2025",
    "gemini-live-2.5-flash-native-audio"
  ]);

  function getConfig() {
    let restModel = (localStorage.getItem(STORAGE_KEYS.restModel) || "").trim();
    if (!restModel || DEPRECATED_REST.has(restModel)) {
      restModel = DEFAULT_REST_MODEL;
      localStorage.setItem(STORAGE_KEYS.restModel, restModel);
    }

    let liveModel = (localStorage.getItem(STORAGE_KEYS.liveModel) || "").trim();
    if (!liveModel || DEPRECATED_LIVE.has(liveModel)) {
      liveModel = DEFAULT_LIVE_MODEL;
      localStorage.setItem(STORAGE_KEYS.liveModel, liveModel);
    }

    return {
      apiKey: (localStorage.getItem(STORAGE_KEYS.apiKey) || "").trim(),
      restModel,
      liveModel,
      topicPrompt: (localStorage.getItem(STORAGE_KEYS.topicPrompt) || "").trim()
    };
  }

  function saveConfig({ apiKey, restModel, liveModel, topicPrompt }) {
    if (apiKey !== undefined) localStorage.setItem(STORAGE_KEYS.apiKey, apiKey.trim());
    if (restModel !== undefined)
      localStorage.setItem(STORAGE_KEYS.restModel, restModel.trim() || DEFAULT_REST_MODEL);
    if (liveModel !== undefined)
      localStorage.setItem(STORAGE_KEYS.liveModel, liveModel.trim() || DEFAULT_LIVE_MODEL);
    if (topicPrompt !== undefined)
      localStorage.setItem(STORAGE_KEYS.topicPrompt, topicPrompt.trim());
  }

  function clearApiKey() {
    localStorage.removeItem(STORAGE_KEYS.apiKey);
  }

  // ==================== 工具函式：Base64 與 PCM 音訊轉換 ====================
  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToUint8Array(base64) {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || "");
        const idx = res.indexOf(",");
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function downsampleFloat32ToInt16(float32Array, inputSampleRate, targetRate) {
    if (inputSampleRate === targetRate) {
      const out = new Int16Array(float32Array.length);
      for (let i = 0; i < float32Array.length; i++) {
        const s = Math.max(-1, Math.min(1, float32Array[i]));
        out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      return out;
    }
    const ratio = inputSampleRate / targetRate;
    const newLength = Math.floor(float32Array.length / ratio);
    const out = new Int16Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const idx = i * ratio;
      const idxFloor = Math.floor(idx);
      const idxCeil = Math.min(idxFloor + 1, float32Array.length - 1);
      const frac = idx - idxFloor;
      const sample =
        float32Array[idxFloor] * (1 - frac) + float32Array[idxCeil] * frac;
      const clamped = Math.max(-1, Math.min(1, sample));
      out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    }
    return out;
  }

  // ==================== 模式 B-1：Gemini 原生聽音重音＆文法結構化詞塊批改 ====================
  async function gradeRecordingWithGemini({ question, audioBlob, transcript }) {
    const cfg = getConfig();
    if (!cfg.apiKey) {
      throw new Error("尚未設定 Gemini API Key，請先點擊右上角「設定」填入免費 Key。");
    }

    const refJapanese = question.chunks.map((c) => c.surface).join("");
    const refPitch = question.chunks.map((c) => c.reading).join(" ");
    const indexedChunks = question.chunks
      .map((c, idx) => `  [${idx}] ${c.surface}（標準重音：${c.reading}）`)
      .join("\n");

    const hasAudio = Boolean(audioBlob && audioBlob.size > 0);
    const modeNote = hasAudio
      ? `- 瀏覽器初步辨識文字（僅供參考，請優先以實際音訊發音與高低音調為準）：${transcript || "（無文字稿）"}`
      : `- 作答模式：靜音鍵盤打字造句（無錄音檔），學習者輸入的日文句子為：「${transcript || ""}」。請針對該文字句診斷動詞／形容詞變化、助詞接續與敬語自然度（pitch 分數請給 4 或 5 作為參考，並可選 1 個本句最需留意的重音陷阱詞塊以 type="pitch" 溫馨提醒重音核位置）。`;

    const promptText = `你是一位精通「東京標準語高低重音 (Pitch Accent)」與 JLPT N5-N2 口說教學的專業日文家教。
請針對學習者的作答進行「高低重音語調」、「動詞／形容詞變化」、「助詞與文法接續」、「敬語自然度」的精準詞塊級定位診斷。

【題目資訊】
- 級別與特訓：${question.level} / ${question.categoryLabel} (${question.grammarPoint || question.targetBadge || ""})
- 中文題目：${question.zh}
- 情境說明：${question.situation || "一般口語"}
- 參考日文：${refJapanese}
- 參考重音標記（＼代表此拍後下降，無＼代表平板型[0]）：${refPitch}
- 詞塊索引對照表（chunkIndex 從 0 到 ${question.chunks.length - 1}）：
${indexedChunks}
${modeNote}

請嚴格輸出 JSON 物件（不要加 markdown 圍欄），結構如下：
{
  "heardJapanese": "你從音訊中實際聽到的日文句子",
  "scores": {
    "grammar": 1到5整數,
    "keigo": 1到5整數,
    "pitch": 1到5整數
  },
  "overallSummary": "繁體中文一句話精簡總評（35字內；若學習者使用不同但合法道地的日文講法請先肯定）",
  "betterTip": "繁體中文一句話母語跟讀或發音訣竅",
  "chunkIssues": [
    {
      "chunkIndex": 對應上方詞塊索引整數 (0 ~ ${question.chunks.length - 1}),
      "type": "pitch" | "grammar" | "particle" | "keigo" | "pronunciation",
      "badge": "釘在該詞塊下方的極簡標籤（10字內，例如：重音 頭高→平板[0]、重音核應在第2拍、五段ない形 り→ら、漏唸助詞を）",
      "detail": "針對該詞塊的一句話具體修正說明（說明標準哪一拍低、哪一拍高或正確變化，以及剛才錄音偏在哪裡）"
    }
  ]
}
注意：若某詞塊發音與重音皆自然正確，請勿列入 chunkIssues；若整句完全正確，chunkIssues 請回傳空陣列 []。`;

    const parts = [{ text: promptText }];
    if (audioBlob && audioBlob.size > 0) {
      const base64Audio = await blobToBase64(audioBlob);
      parts.push({
        inline_data: {
          mime_type: audioBlob.type || "audio/webm",
          data: base64Audio
        }
      });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cfg.restModel
    )}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json"
        }
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || `Gemini API 錯誤 (${res.status})`);
    }
    const rawText = (
      data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("\n") || ""
    ).trim();

    if (!rawText) {
      throw new Error("Gemini 未回傳批改內容");
    }

    // 解析結構化 JSON，並組裝可展開的完整文字報告；若模型回傳純文字亦安全降級
    try {
      const cleaned = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      const scores = parsed.scores || {};
      const gScore = Number(scores.grammar) || 4;
      const kScore = Number(scores.keigo) || 4;
      const pScore = Number(scores.pitch) || 4;

      const validIssues = Array.isArray(parsed.chunkIssues)
        ? parsed.chunkIssues
            .filter(
              (it) =>
                it &&
                Number.isInteger(Number(it.chunkIndex)) &&
                Number(it.chunkIndex) >= 0 &&
                Number(it.chunkIndex) < question.chunks.length &&
                it.badge
            )
            .map((it) => ({
              chunkIndex: Number(it.chunkIndex),
              type: String(it.type || "pitch"),
              badge: String(it.badge).trim(),
              detail: String(it.detail || "").trim()
            }))
        : [];

      const lines = [];
      if (parsed.heardJapanese) {
        lines.push(`【你實際說出的日文】\n${parsed.heardJapanese}`);
      }
      lines.push(
        `【綜合評分】\n文法接續 ${gScore}/5 · 敬語自然度 ${kScore}/5 · 重音語調 ${pScore}/5`
      );
      if (parsed.overallSummary) {
        lines.push(`【整體講評】\n${parsed.overallSummary}`);
      }
      if (validIssues.length > 0) {
        const issueLines = validIssues.map((it) => {
          const surf = question.chunks[it.chunkIndex]?.surface || `詞塊 ${it.chunkIndex + 1}`;
          return `• [${surf}] (${it.badge})：${it.detail}`;
        });
        lines.push(`【詞塊定位修正】\n${issueLines.join("\n")}`);
      }
      if (parsed.betterTip) {
        lines.push(`【母語跟讀訣竅】\n${parsed.betterTip}`);
      }

      return {
        heardJapanese: String(parsed.heardJapanese || ""),
        scores: { grammar: gScore, keigo: kScore, pitch: pScore },
        overallSummary: String(parsed.overallSummary || ""),
        betterTip: String(parsed.betterTip || ""),
        chunkIssues: validIssues,
        rawReport: lines.join("\n\n")
      };
    } catch (_) {
      return {
        heardJapanese: "",
        scores: null,
        overallSummary: rawText.split("\n").find((l) => l.trim()) || "AI 批改已完成",
        betterTip: "",
        chunkIssues: [],
        rawReport: rawText
      };
    }
  }

  // ==================== 模式 B-2：Gemini AI 動態出題 (JSON) ====================
  async function generateQuestionsWithGemini({ level, category, customTopic, count = 3 }) {
    const cfg = getConfig();
    if (!cfg.apiKey) {
      throw new Error("尚未設定 Gemini API Key，請先點擊右上角「🔑 Gemini API」填入免費 Key。");
    }

    const levelStr = level === "ALL" ? "N5 到 N2 混合" : level;
    const catMap = {
      ALL: "動詞變化、敬語轉換、易錯文法接續、東京重音陷阱混合",
      verb: "動詞變化（て形/ない形/可能/意向/使役受身/口語縮約）",
      keigo: "敬語轉換（尊敬語、謙讓語、商務緩衝語）",
      grammar: "JLPT 易錯文法接續（詞塊綁定）",
      accent: "東京標準語高低重音陷阱（起伏變化、同音異義、複合動詞）"
    };
    const catStr = catMap[category] || catMap.ALL;

    const prompt = `請幫我設計 ${count} 題全新的「JLPT 中翻日卡拉OK口說練習題」。
目標級別：${levelStr}
特訓主題：${catStr}
${customTopic ? `學習者特別要求：${customTopic}` : ""}

請嚴格輸出 JSON 陣列（不要加 markdown 圍欄），每題物件結構如下：
{
  "level": "N5" | "N4" | "N3" | "N2",
  "category": "verb" | "keigo" | "grammar" | "accent",
  "categoryLabel": "動詞變化" | "敬語轉換" | "文法接續" | "重音陷阱",
  "targetBadge": "簡短考點標籤，例如 ～うちに 或 謙讓語（對客戶）",
  "zh": "自然流暢的繁體中文題目（10~25字，適合一口氣口說）",
  "situation": "簡短情境與對象提示",
  "chunks": [
    { "surface": "漢字與送假名詞塊", "reading": "純平假名或片假名並用「＼」標出東京標準重音下降核（平板型不加＼，每個 chunk 最多一個＼）" }
  ],
  "grammarHint": "繁體中文文法接續或動詞變化提示（不要直接破梗整句答案）",
  "accentHint": "繁體中文重音規律提示（解釋為何在該拍下降或平板）",
  "breakdown": "關鍵變化拆解",
  "trap": "華語母語者常見口說陷阱提醒"
}
務必確保每個 chunk 的 reading 都是正確的東京標準語 NHK 重音，且只包含假名與「＼」（不可含漢字或標點）。`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cfg.restModel
    )}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.75,
          responseMimeType: "application/json"
        }
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || `Gemini API 錯誤 (${res.status})`);
    }

    const rawText =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "[]";
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed) ? parsed : parsed.questions || [];

    return list
      .filter((q) => q && q.zh && Array.isArray(q.chunks) && q.chunks.length > 0)
      .map((q, idx) => {
        const primaryCat = ["verb", "keigo", "grammar", "accent"].includes(q.category)
          ? q.category
          : "grammar";
        return {
          id: `ai-${Date.now()}-${idx}`,
          level: ["N5", "N4", "N3", "N2"].includes(q.level) ? q.level : "N3",
          tags: [primaryCat],
          categoryLabel: q.categoryLabel || "AI 特訓",
          grammarPoint: `✨ ${q.targetBadge || q.grammarPoint || "AI 動態特訓"}`,
          zh: q.zh,
          chunks: q.chunks.map((c) => ({
            surface: String(c.surface || ""),
            reading: String(c.reading || "")
          })),
          grammarHint: q.grammarHint || "",
          accentHint: q.accentHint || "",
          breakdown: q.breakdown || "",
          trap: q.trap || ""
        };
      });
  }

  // ==================== 模式 A：Gemini Live API 即時雙向語音家教 ====================
  class GeminiLiveCoach {
    constructor({ onStatus, onLog, onError }) {
      this.onStatus = onStatus || (() => {});
      this.onLog = onLog || (() => {});
      this.onError = onError || (() => {});

      this.ws = null;
      this.isConnected = false;
      this.micStream = null;
      this.inputAudioCtx = null;
      this.processorNode = null;
      this.outputAudioCtx = null;
      this.nextPlayTime = 0;
      this.activeSources = [];
      this.aiTextBuffer = "";
      this.userTextBuffer = "";
    }

    buildSystemInstruction(question) {
      const qContext = question
        ? `\n目前學習者畫面上的練習題如下：
- 級別與考點：${question.level} / ${question.categoryLabel} (${question.targetBadge || ""})
- 中文題目：${question.zh}
- 參考日文：${question.chunks.map((c) => c.surface).join("")}
- 參考東京重音：${question.chunks.map((c) => c.reading).join(" ")}
- 關鍵陷阱：${question.trap || ""}`
        : "";

      return `你是親切、專業且節奏明快的「JLPT 日文口說與東京重音即時家教」。
你的任務是透過即時語音跟台灣／華語學習者做「中翻日口說對練」，特別專注於：動詞變化、敬語轉換、文法接續、東京標準語高低重音。
互動原則：
1. 請用自然簡潔的繁體中文引導與點評，並用清晰標準的東京日文唸出正確示範句（每次回覆保持精簡，大約 10~20 秒內說完，讓學習者有充分時間開口練習）。
2. 聽到學習者開口說日文時，直接針對他們的「語調重音高低」、「動詞變化」或「敬語是否誤用」給即時回饋；若講得很好，熱情稱讚後可追問一個進階變化（例如：改成敬語版／否定形／過去式）或出下一句練習。
3. 連線剛開始時，先簡短打招呼並直接請學習者試著把目前畫面上的中文題目翻成日文說出來。${qContext}`;
    }

    async connect(currentQuestion) {
      const cfg = getConfig();
      if (!cfg.apiKey) {
        throw new Error("尚未設定 Gemini API Key，請先點擊右上角「🔑 Gemini API」填入免費 Key。");
      }

      this.disconnect();
      this.onStatus("connecting", "連線中...");

      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(
        cfg.apiKey
      )}`;

      await this._startMicCapture();

      return new Promise((resolve, reject) => {
        const ws = new WebSocket(wsUrl);
        this.ws = ws;
        let settled = false;

        ws.onopen = () => {
          const setupPayload = {
            setup: {
              model: `models/${cfg.liveModel}`,
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: "Aoede"
                    }
                  }
                }
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction: {
                parts: [{ text: this.buildSystemInstruction(currentQuestion) }]
              }
            }
          };
          ws.send(JSON.stringify(setupPayload));
        };

        ws.onmessage = async (event) => {
          try {
            const raw =
              event.data instanceof Blob ? await event.data.text() : String(event.data);
            const msg = JSON.parse(raw);

            if (msg.setupComplete) {
              this.isConnected = true;
              this.onStatus("connected", "通話中（可直接開口說日文）");
              this.onLog("system", "✅ 已連線至 Gemini Live 即時語音家教！請直接對麥克風說話。");
              if (!settled) {
                settled = true;
                resolve();
              }
              // 觸發家教先打招呼並開始考題
              this.sendText("老師你好！請開始考我目前畫面上這題，聽我唸完幫我糾正文法跟重音。");
              return;
            }

            const sc = msg.serverContent;
            if (!sc) return;

            // 使用者插話打斷 AI 時，立刻清空播放佇列
            if (sc.interrupted) {
              this._stopAudioPlayback();
            }

            // 接收即時輸入語音轉錄
            if (sc.inputTranscription && sc.inputTranscription.text) {
              this.userTextBuffer += sc.inputTranscription.text;
            }

            // 接收 AI 語音轉錄文字
            if (sc.outputTranscription && sc.outputTranscription.text) {
              this.aiTextBuffer += sc.outputTranscription.text;
            }

            // 接收 AI 原生語音音訊 (24kHz PCM) 或文字
            if (sc.modelTurn && Array.isArray(sc.modelTurn.parts)) {
              for (const part of sc.modelTurn.parts) {
                if (part.inlineData && part.inlineData.data) {
                  this._enqueuePcm24k(part.inlineData.data);
                }
                if (part.text) {
                  this.aiTextBuffer += part.text;
                }
              }
            }

            if (sc.turnComplete) {
              if (this.userTextBuffer.trim()) {
                this.onLog("user", this.userTextBuffer.trim());
                this.userTextBuffer = "";
              }
              if (this.aiTextBuffer.trim()) {
                this.onLog("ai", this.aiTextBuffer.trim());
                this.aiTextBuffer = "";
              }
            }
          } catch (err) {
            console.error("Live message parse error:", err);
          }
        };

        ws.onerror = () => {
          const msg = "Gemini Live WebSocket 連線失敗，請檢查 API Key 或 Live 模型名稱是否正確。";
          this.onError(msg);
          if (!settled) {
            settled = true;
            reject(new Error(msg));
          }
          this.disconnect();
        };

        ws.onclose = (ev) => {
          const wasConnected = this.isConnected;
          this.disconnect();
          if (!settled) {
            settled = true;
            reject(new Error(`連線被伺服器關閉 (code ${ev.code}: ${ev.reason || "請確認 API Key 與模型名稱"})`));
          } else if (wasConnected) {
            this.onLog("system", `通話已結束 (code ${ev.code})。`);
          }
        };
      });
    }

    async _startMicCapture() {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      this.micStream = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.inputAudioCtx = new AudioCtx();
      if (this.inputAudioCtx.state === "suspended") {
        await this.inputAudioCtx.resume();
      }
      const source = this.inputAudioCtx.createMediaStreamSource(stream);

      // 4096 buffer 確保各瀏覽器穩定無卡頓，並透過靜音節點避免回授
      const processor = this.inputAudioCtx.createScriptProcessor(4096, 1, 1);
      const muteGain = this.inputAudioCtx.createGain();
      muteGain.gain.value = 0;
      this.processorNode = processor;

      processor.onaudioprocess = (e) => {
        if (!this.isConnected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
          return;
        }
        const floatData = e.inputBuffer.getChannelData(0);
        const pcm16 = downsampleFloat32ToInt16(
          floatData,
          this.inputAudioCtx.sampleRate,
          16000
        );
        const b64 = arrayBufferToBase64(pcm16.buffer);
        this.ws.send(
          JSON.stringify({
            realtimeInput: {
              mediaChunks: [
                {
                  mimeType: "audio/pcm;rate=16000",
                  data: b64
                }
              ]
            }
          })
        );
      };

      source.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(this.inputAudioCtx.destination);
    }

    _enqueuePcm24k(base64Data) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.outputAudioCtx) {
        this.outputAudioCtx = new AudioCtx({ sampleRate: 24000 });
      }
      if (this.outputAudioCtx.state === "suspended") {
        this.outputAudioCtx.resume();
      }

      const bytes = base64ToUint8Array(base64Data);
      const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
      const float32 = new Float32Array(int16.length);
      for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / 32768;
      }

      const audioBuf = this.outputAudioCtx.createBuffer(1, float32.length, 24000);
      audioBuf.copyToChannel(float32, 0);

      const src = this.outputAudioCtx.createBufferSource();
      src.buffer = audioBuf;
      src.connect(this.outputAudioCtx.destination);

      const now = this.outputAudioCtx.currentTime;
      const startAt = Math.max(now + 0.02, this.nextPlayTime);
      src.start(startAt);
      this.nextPlayTime = startAt + audioBuf.duration;

      this.activeSources.push(src);
      src.onended = () => {
        this.activeSources = this.activeSources.filter((s) => s !== src);
      };
    }

    _stopAudioPlayback() {
      this.activeSources.forEach((s) => {
        try {
          s.stop();
        } catch (_) {}
      });
      this.activeSources = [];
      this.nextPlayTime = 0;
    }

    sendText(text) {
      if (!this.isConnected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      this.ws.send(
        JSON.stringify({
          clientContent: {
            turns: [{ role: "user", parts: [{ text }] }],
            turnComplete: true
          }
        })
      );
      this.onLog("user", text);
    }

    syncQuestion(question) {
      if (!question || !this.isConnected) return;
      const refJp = question.chunks.map((c) => c.surface).join("");
      const refPitch = question.chunks.map((c) => c.reading).join(" ");
      this.sendText(
        `我換到新題目了！\n中文題目：${question.zh}（${question.level} ${question.categoryLabel}）\n參考解答：${refJp}\n重音核：${refPitch}\n請聽我說這一句，或引導我練習！`
      );
    }

    disconnect() {
      this.isConnected = false;
      this._stopAudioPlayback();

      if (this.processorNode) {
        try {
          this.processorNode.disconnect();
        } catch (_) {}
        this.processorNode = null;
      }
      if (this.inputAudioCtx) {
        try {
          this.inputAudioCtx.close();
        } catch (_) {}
        this.inputAudioCtx = null;
      }
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      if (this.ws) {
        try {
          this.ws.onclose = null;
          this.ws.onerror = null;
          this.ws.close();
        } catch (_) {}
        this.ws = null;
      }
      this.onStatus("disconnected", "未連線");
    }
  }

  // ==================== 即時串流語音轉文字引擎 (解決 Android Edge/Chrome 麥克風衝突與無即時辨識問題) ====================
  let transcribeModelUnsupported = false;

  class GeminiRealtimeTranscriber {
    constructor({ onTranscript, onStatus, onError }) {
      this.onTranscript = onTranscript || (() => {});
      this.onStatus = onStatus || (() => {});
      this.onError = onError || (() => {});

      this.ws = null;
      this.isReady = false;
      this.isStopping = false;
      this.aborted = false;

      this.audioCtx = null;
      this.ownsAudioCtx = false;
      this.sourceNode = null;
      this.processorNode = null;
      this.muteGain = null;

      // 連線握手期間的音訊緩衝（確保按下錄音立刻開口的第 1 個音節也不漏接）
      this.pendingChunks = [];
      this.maxPendingChunks = 120; // 約 5 秒緩衝

      // 串流文字狀態機（同時相容 interim+final 與增量 delta 兩種協定）
      this.finalizedTurnsText = "";
      this.currentTurnCommitted = "";
      this.interimText = "";
      this.modelTurnText = "";
      this.sawInterimField = false;
      this.sawInputTranscriptionField = false;
    }

    getCurrentText() {
      if (this.sawInputTranscriptionField || this.sawInterimField) {
        return (this.finalizedTurnsText + this.currentTurnCommitted + this.interimText).trim();
      }
      return this.modelTurnText.trim();
    }

    async start(stream, sharedAudioCtx) {
      const cfg = getConfig();
      if (!cfg.apiKey || !stream) {
        throw new Error("缺少 API Key 或麥克風音訊串流");
      }

      this.aborted = false;
      this.isStopping = false;
      this.pendingChunks = [];

      // 1. 立即掛載 PCM 擷取並寫入 pendingChunks，0 毫秒起就開始收音
      await this._attachStreamCapture(stream, sharedAudioCtx);

      // 2. 優先連線低延遲即時聽寫模型 gemini-transcribe-live-1，若不支援自動無縫切換至 gemini-live-1
      const preferDedicated = !transcribeModelUnsupported;
      try {
        await this._connectSocket(cfg, preferDedicated);
      } catch (err) {
        if (this.aborted) return;
        if (preferDedicated) {
          transcribeModelUnsupported = true;
          await this._connectSocket(cfg, false);
        } else {
          throw err;
        }
      }
    }

    async _attachStreamCapture(stream, sharedAudioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (sharedAudioCtx && sharedAudioCtx.state !== "closed") {
        this.audioCtx = sharedAudioCtx;
        this.ownsAudioCtx = false;
      } else {
        this.audioCtx = new AudioCtx();
        this.ownsAudioCtx = true;
      }

      if (this.audioCtx.state === "suspended") {
        try {
          await this.audioCtx.resume();
        } catch (_) {}
      }

      const source = this.audioCtx.createMediaStreamSource(stream);
      // 2048 samples @ 48kHz ≈ 42.6ms 極低延遲串流幀
      const processor = this.audioCtx.createScriptProcessor(2048, 1, 1);
      const muteGain = this.audioCtx.createGain();
      muteGain.gain.value = 0;

      this.sourceNode = source;
      this.processorNode = processor;
      this.muteGain = muteGain;

      processor.onaudioprocess = (e) => {
        if (this.aborted || this.isStopping) return;
        const floatData = e.inputBuffer.getChannelData(0);
        const pcm16 = downsampleFloat32ToInt16(floatData, this.audioCtx.sampleRate, 16000);
        const b64 = arrayBufferToBase64(pcm16.buffer);

        if (this.isReady && this.ws && this.ws.readyState === WebSocket.OPEN) {
          this._sendPcmBase64(b64);
        } else {
          if (this.pendingChunks.length >= this.maxPendingChunks) {
            this.pendingChunks.shift();
          }
          this.pendingChunks.push(b64);
        }
      };

      source.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(this.audioCtx.destination);
    }

    _sendPcmBase64(b64) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      this.ws.send(
        JSON.stringify({
          realtimeInput: {
            mediaChunks: [
              {
                mimeType: "audio/pcm;rate=16000",
                data: b64
              }
            ]
          }
        })
      );
    }

    _connectSocket(cfg, useDedicatedTranscribeModel) {
      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(
        cfg.apiKey
      )}`;

      return new Promise((resolve, reject) => {
        const ws = new WebSocket(wsUrl);
        this.ws = ws;
        this.isReady = false;
        let settled = false;

        const handshakeTimer = setTimeout(() => {
          if (!settled) {
            settled = true;
            try {
              ws.close();
            } catch (_) {}
            reject(new Error("即時語音連線逾時"));
          }
        }, 2600);

        ws.onopen = () => {
          const setupPayload = useDedicatedTranscribeModel
            ? {
                setup: {
                  model: "models/gemini-transcribe-live-1",
                  generationConfig: {
                    responseModalities: ["TEXT"]
                  },
                  inputAudioTranscription: {
                    languageCodes: ["ja-JP"]
                  },
                  systemInstruction: {
                    parts: [
                      {
                        text: "You are a strict verbatim Japanese (ja-JP) speech-to-text transcriber. Transcribe incoming spoken Japanese audio into Japanese text verbatim, preserving exact verb conjugations and particles spoken without auto-correcting grammar mistakes. Output only the Japanese transcript."
                      }
                    ]
                  }
                }
              }
            : {
                setup: {
                  model: `models/${cfg.liveModel}`,
                  generationConfig: {
                    responseModalities: ["AUDIO"],
                    speechConfig: {
                      voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: "Aoede" }
                      }
                    }
                  },
                  inputAudioTranscription: {},
                  systemInstruction: {
                    parts: [
                      {
                        text: "You are a silent listener for JLPT Japanese speaking practice (日本語). Listen silently while the user speaks Japanese. When a turn ends, reply only with 'はい'."
                      }
                    ]
                  }
                }
              };

          ws.send(JSON.stringify(setupPayload));
        };

        ws.onmessage = async (event) => {
          if (this.aborted) return;
          try {
            const raw =
              event.data instanceof Blob ? await event.data.text() : String(event.data);
            const msg = JSON.parse(raw);

            if (msg.setupComplete) {
              clearTimeout(handshakeTimer);
              this.isReady = true;
              // 立即把握手期間已說出的音訊送出
              while (this.pendingChunks.length > 0 && ws.readyState === WebSocket.OPEN) {
                this._sendPcmBase64(this.pendingChunks.shift());
              }
              this.onStatus("listening");
              if (!settled) {
                settled = true;
                resolve();
              }
              return;
            }

            const sc = msg.serverContent;
            if (!sc) return;

            let updated = false;

            if (sc.interimInputTranscription && typeof sc.interimInputTranscription.text === "string") {
              this.sawInterimField = true;
              this.interimText = sc.interimInputTranscription.text;
              updated = true;
            }

            if (sc.inputTranscription && typeof sc.inputTranscription.text === "string") {
              this.sawInputTranscriptionField = true;
              const incoming = sc.inputTranscription.text;
              if (
                !this.sawInterimField &&
                this.currentTurnCommitted.length >= 2 &&
                incoming.length > this.currentTurnCommitted.length &&
                incoming.startsWith(this.currentTurnCommitted)
              ) {
                this.currentTurnCommitted = incoming;
              } else {
                this.currentTurnCommitted += incoming;
              }
              this.interimText = "";
              updated = true;
            }

            if (
              useDedicatedTranscribeModel &&
              !this.sawInputTranscriptionField &&
              !this.sawInterimField &&
              sc.modelTurn &&
              Array.isArray(sc.modelTurn.parts)
            ) {
              for (const part of sc.modelTurn.parts) {
                if (part.text) {
                  this.modelTurnText += part.text;
                  updated = true;
                }
              }
            }

            if (sc.turnComplete) {
              if (this.currentTurnCommitted) {
                this.finalizedTurnsText += this.currentTurnCommitted;
                this.currentTurnCommitted = "";
              }
              if (this.interimText) {
                this.finalizedTurnsText += this.interimText;
                this.interimText = "";
              }
            }

            if (updated) {
              const liveText = this.getCurrentText();
              if (liveText) {
                this.onTranscript(liveText);
              }
            }
          } catch (_) {}
        };

        ws.onerror = () => {
          clearTimeout(handshakeTimer);
          if (!settled) {
            settled = true;
            reject(new Error("即時語音 WebSocket 連線失敗"));
          } else if (!this.isStopping && !this.aborted) {
            this.onError("即時語音連線中斷");
          }
        };

        ws.onclose = (ev) => {
          clearTimeout(handshakeTimer);
          this.isReady = false;
          if (!settled) {
            settled = true;
            reject(new Error(`WebSocket closed (${ev.code})`));
          }
        };
      });
    }

    _detachAudioNodes() {
      if (this.processorNode) {
        try {
          this.processorNode.onaudioprocess = null;
          this.processorNode.disconnect();
        } catch (_) {}
        this.processorNode = null;
      }
      if (this.sourceNode) {
        try {
          this.sourceNode.disconnect();
        } catch (_) {}
        this.sourceNode = null;
      }
      if (this.muteGain) {
        try {
          this.muteGain.disconnect();
        } catch (_) {}
        this.muteGain = null;
      }
      if (this.ownsAudioCtx && this.audioCtx) {
        try {
          this.audioCtx.close();
        } catch (_) {}
      }
      this.audioCtx = null;
    }

    // 停止收音並送出短暫靜音幀促發尾音結算，保留 650ms 接收最後一個音節
    stopWithDrain() {
      if (this.aborted || this.isStopping) return;
      this.isStopping = true;
      this._detachAudioNodes();

      if (this.isReady && this.ws && this.ws.readyState === WebSocket.OPEN) {
        const silentPcm = new Int16Array(1600); // 100ms 16kHz silence
        const silentB64 = arrayBufferToBase64(silentPcm.buffer);
        for (let k = 0; k < 3; k++) {
          this._sendPcmBase64(silentB64);
        }
        const closingWs = this.ws;
        setTimeout(() => {
          try {
            closingWs.close();
          } catch (_) {}
        }, 650);
        this.ws = null;
        this.isReady = false;
      } else {
        this.abort();
      }
    }

    abort() {
      this.aborted = true;
      this.isStopping = true;
      this.isReady = false;
      this.pendingChunks = [];
      this._detachAudioNodes();
      if (this.ws) {
        try {
          this.ws.onclose = null;
          this.ws.onerror = null;
          this.ws.onmessage = null;
          this.ws.close();
        } catch (_) {}
        this.ws = null;
      }
    }
  }

  // 備援單次極速轉寫（當瀏覽器不支援 Web Speech 且 WebSocket 被網路阻擋時，錄完自動補填空格）
  async function transcribeAudioWithGemini(audioBlob) {
    const cfg = getConfig();
    if (!cfg.apiKey || !audioBlob || audioBlob.size === 0) return "";

    const base64Audio = await blobToBase64(audioBlob);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cfg.restModel
    )}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: "請將這段日文口說音訊逐字轉寫為日文平假名（務必保留說話者實際發音的助詞或動詞變化錯誤，絕對不要自動修正文法；若無日文語音請回傳空字串；只輸出純平假名，不要任何標點符號、空格或說明）。"
              },
              {
                inline_data: {
                  mime_type: audioBlob.type || "audio/webm",
                  data: base64Audio
                }
              }
            ]
          }
        ],
        generationConfig: { temperature: 0.0 }
      })
    });

    if (!res.ok) return "";
    const data = await res.json();
    return (
      data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || ""
    ).trim();
  }

  window.GeminiIntegration = {
    getConfig,
    saveConfig,
    clearApiKey,
    gradeRecordingWithGemini,
    generateQuestionsWithGemini,
    transcribeAudioWithGemini,
    GeminiRealtimeTranscriber,
    GeminiLiveCoach
  };
})();
