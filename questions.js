// JLPT N5-N2 卡拉OK口說特訓題庫（62 題多標籤精華版）
// 重音標記規則：在平假名中以「＼」標示重音核（此拍之後音調下降）；無「＼」代表平板型 [0]。
// 多標籤 tags：可同時包含 "verb"（動詞變化）、"keigo"（敬語實戰）、"grammar"（文法接續）、"accent"（重音陷阱）。

window.JLPT_QUESTIONS = [
  // ==================== N5 (15 題) ====================
  {
    id: "n5-01",
    level: "N5",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "～ないでください（五段ない形）",
    zh: "請不要在這裡拍照。",
    chunks: [
      { surface: "ここで", reading: "ここで" },
      { surface: "写真を", reading: "しゃしんを" },
      { surface: "撮らないで", reading: "とら＼ないで" },
      { surface: "ください", reading: "くださ＼い" }
    ],
    acceptedKanjiMap: { "ここ": "ここ", "写真": "しゃしん", "撮ら": "とら", "取ら": "とら", "下さい": "ください" },
    grammarHint: "五段動詞「撮る」➔ 語尾 u 段改 a 段「撮ら」＋「ないでください」。",
    accentHint: "頭高動詞「と＼る [1]」變ない形時，重音往後移到「ら」：とら＼ない [2]！",
    breakdown: "撮る（と＼る [1]）➔ 撮らない（とら＼ない [2]）➔ 撮らないでください",
    trap: "別把「撮る」當成一段動詞說成「❌ 撮ないで」，「しゃしん [0]」是平板型。"
  },
  {
    id: "n5-02",
    level: "N5",
    tags: ["grammar", "accent"],
    categoryLabel: "文法接續",
    grammarPoint: "い形容詞過去式（～かった）",
    zh: "昨天非常熱，但今天很涼爽。",
    chunks: [
      { surface: "昨日は", reading: "きの＼うは" },
      { surface: "とても", reading: "とても" },
      { surface: "暑かったですが", reading: "あ＼つかったですが" },
      { surface: "今日は", reading: "きょ＼うは" },
      { surface: "涼しいです", reading: "すずし＼いです" }
    ],
    acceptedKanjiMap: { "昨日": "きのう", "暑かった": "あつかった", "熱かった": "あつかった", "今日": "きょう", "涼しい": "すずしい" },
    grammarHint: "い形容詞過去式：去「い」＋「かった」（暑い ➔ 暑かった）。轉折用「ですが」。",
    accentHint: "超重要法則！「あつ＼い [2]」變過去式時，重音往前跳到第 1 拍變成「あ＼つかった [1]」！",
    breakdown: "暑い（あつ＼い [2]）➔ 暑かった（あ＼つかった [1]）；涼しい（すずし＼い [3]）",
    trap: "最常唸成「❌ あつか＼った」，起伏型形容詞加「かった」重音必前移！"
  },
  {
    id: "n5-03",
    level: "N5",
    tags: ["grammar", "accent"],
    categoryLabel: "文法接續",
    grammarPoint: "～たり～たりする（た形列舉）",
    zh: "週末我常在家聽音樂或看書。",
    chunks: [
      { surface: "週末は", reading: "しゅうまつは" },
      { surface: "家で", reading: "いえ＼で" },
      { surface: "音楽を", reading: "お＼んがくを" },
      { surface: "聴いたり", reading: "きいたり" },
      { surface: "本を", reading: "ほ＼んを" },
      { surface: "読んだり", reading: "よ＼んだり" },
      { surface: "します", reading: "しま＼す" }
    ],
    acceptedKanjiMap: { "週末": "しゅうまつ", "家": "いえ", "音楽": "おんがく", "聴いたり": "きいたり", "聞いたり": "きいたり", "本": "ほん", "読んだり": "よんだり" },
    grammarHint: "列舉動作用「動詞た形＋り、動詞た形＋り＋します」（結尾不可漏掉します）。",
    accentHint: "平板「聴く [0]」➔「きいたり [0]」維持平板；頭高「よ＼む [1]」➔「よ＼んだり [1]」維持頭高！",
    breakdown: "聴く ➔ 聴いた＋り（イ音便）；読む ➔ 読んだ＋り（撥音便濁化）＋ します",
    trap: "口說常忘記最後的「します」，或把「読んだり」清音唸成「❌ 読んたり」。"
  },
  {
    id: "n5-04",
    level: "N5",
    tags: ["verb", "accent"],
    categoryLabel: "動詞變化",
    grammarPoint: "て形連續動作（平板 vs 起伏重音）",
    zh: "昨天去了東京，吃了拉麵。",
    chunks: [
      { surface: "昨日", reading: "きの＼う" },
      { surface: "東京へ", reading: "とうきょうへ" },
      { surface: "行って", reading: "いって" },
      { surface: "ラーメンを", reading: "ラ＼ーメンを" },
      { surface: "食べました", reading: "たべま＼した" }
    ],
    acceptedKanjiMap: { "昨日": "きのう", "東京": "とうきょう", "行って": "いって", "食べ": "たべ" },
    grammarHint: "「行く」是五段て形例外：行って（いって），不是「❌ いいて」。",
    accentHint: "平板「行く [0]」➔「いって [0]」平板推進；「～ました」重音固定落在「ま」：たべま＼した！",
    breakdown: "行く ➔ 行って（例外促音便）；食べる ➔ 食べました",
    trap: "注意「東京（とうきょう [0]）」是平板型，不要唸成「❌ と＼うきょう」。"
  },
  {
    id: "n5-05",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～てもいいですか（徵求許可）",
    zh: "不好意思，請問我可以坐這裡嗎？",
    chunks: [
      { surface: "すみません", reading: "すみませ＼ん" },
      { surface: "ここに", reading: "ここに" },
      { surface: "座っても", reading: "すわっても" },
      { surface: "いいですか", reading: "い＼いですか" }
    ],
    acceptedKanjiMap: { "座って": "すわって" },
    grammarHint: "徵求許可用「動詞て形＋もいいですか」。五段「座る」屬促音便 ➔「座って」。",
    accentHint: "「すわる [0]」是平板動詞，變「すわっても [0]」也全程保持平板高音！",
    breakdown: "座る（すわる [0]）➔ 座って（すわって [0]）＋ もいいですか",
    trap: "別忘了促音「っ」唸成「❌ すわても」，促音要確實佔滿一整拍！"
  },
  {
    id: "n5-06",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～てはいけません（禁止）",
    zh: "不能進入這個房間喔。",
    chunks: [
      { surface: "この部屋に", reading: "このへや＼に" },
      { surface: "入っては", reading: "は＼いっては" },
      { surface: "いけませんよ", reading: "いけませ＼んよ" }
    ],
    acceptedKanjiMap: { "部屋": "へや", "入って": "はいって" },
    grammarHint: "「入る（はいる）」是偽一段的五段動詞！て形是促音便「入って（はいって）」。",
    accentHint: "「は＼いる [1]」是頭高型，變て形一樣守在第 1 拍「は＼いっては [1]」！",
    breakdown: "入る（五段動詞）➔ 入って ＋ はいけません（禁止）",
    trap: "超經典陷阱：別把「入る」當一段動詞說成「❌ 入て（はいて）」！"
  },
  {
    id: "n5-07",
    level: "N5",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "～なければなりません（必須）",
    zh: "明天之前必須把這本書還回去。",
    chunks: [
      { surface: "明日までに", reading: "あした＼までに" },
      { surface: "この本を", reading: "このほ＼んを" },
      { surface: "返さなければ", reading: "かえさ＼なければ" },
      { surface: "なりません", reading: "なりませ＼ん" }
    ],
    acceptedKanjiMap: { "明日": "あした", "本": "ほん", "返さ": "かえさ" },
    grammarHint: "「必須…」＝動詞ない形去い＋ければなりません。期限前完成用「までに」。",
    accentHint: "「か＼えす [1]」變ない形「かえさ＼ない [3]」，接「なければ」重音維持在「さ」！",
    breakdown: "返す ➔ 返さない ➔ 返さなければなりません",
    trap: "別把期限「までに（明天前）」講成持續「まで（直到明天）」。"
  },
  {
    id: "n5-08",
    level: "N5",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "～たいです（個人願望）",
    zh: "明年我想去日本賞櫻花。",
    chunks: [
      { surface: "来年", reading: "らいねん" },
      { surface: "日本へ", reading: "にほ＼んへ" },
      { surface: "桜を", reading: "さくらを" },
      { surface: "見に行きたいです", reading: "み＼にいきた＼いです" }
    ],
    acceptedKanjiMap: { "来年": "らいねん", "日本": "にほん", "桜": "さくら", "見に": "みに", "行き": "いき" },
    grammarHint: "移動目的「去見／去看」＝ます形語幹＋に＋行く（見に行く）➔ 願望「見に行きたいです」。",
    accentHint: "平板動詞加「たい」重音落在「た」：いきた＼い [3]！",
    breakdown: "見る ➔ 見に（目的）＋ 行く ➔ 行きたいです",
    trap: "移動目的助詞要用「に」（見に行く），不要誤用成「を」或「で」。"
  },
  {
    id: "n5-09",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～ながら（同時進行）",
    zh: "我喜歡一邊喝咖啡一邊工作。",
    chunks: [
      { surface: "コーヒーを", reading: "コーヒ＼ーを" },
      { surface: "飲みながら", reading: "のみ＼ながら" },
      { surface: "仕事をするのが", reading: "しごとをする＼のが" },
      { surface: "好きです", reading: "すき＼です" }
    ],
    acceptedKanjiMap: { "飲み": "のみ", "仕事": "しごと", "好き": "すき" },
    grammarHint: "「一邊 A 一邊 B」＝動詞ます形去ます＋ながら（主動作放後面）；動詞名詞化用「の＋が好きです」。",
    accentHint: "「コーヒ＼ー [3]」重音在「ヒ」；「しごと [0]」平板、「すき＼ [2]」尾高接です下降。",
    breakdown: "飲む ➔ 飲み＋ながら；仕事をする＋の（名詞化）＋が好きです",
    trap: "「ながら」前面只能接ます形語幹（飲みながら），不能接「❌ 飲んでながら」。"
  },
  {
    id: "n5-10",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～ことができます（能力表達）",
    zh: "我會講一點日文。",
    chunks: [
      { surface: "私は", reading: "わたしは" },
      { surface: "日本語を", reading: "にほんごを" },
      { surface: "少し", reading: "すこ＼し" },
      { surface: "話すことが", reading: "はな＼すことが" },
      { surface: "できます", reading: "できま＼す" }
    ],
    acceptedKanjiMap: { "私": "わたし", "日本語": "にほんご", "少し": "すこし", "話す": "はなす" },
    grammarHint: "「會／能夠…」＝動詞辭書形＋ことができます（前接助詞「が」）。",
    accentHint: "「わたし [0]」、「にほんご [0]」皆平板；「はな＼す [2]」重音落在「な」。",
    breakdown: "話す（辭書形）＋ ことができます",
    trap: "「ことができます」前面一定要用辭書形（話す），不可用ます形「❌ 話しますことができます」。"
  },
  {
    id: "n5-11",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～たことがあります（經驗）",
    zh: "你曾經爬過富士山嗎？",
    chunks: [
      { surface: "富士山に", reading: "ふ＼じさんに" },
      { surface: "登ったことが", reading: "のぼったこと＼が" },
      { surface: "ありますか", reading: "ありま＼すか" }
    ],
    acceptedKanjiMap: { "富士山": "ふじさん", "登った": "のぼった" },
    grammarHint: "表達經驗「曾經…過」＝動詞た形＋ことがあります。爬山助詞用「に（登る）」。",
    accentHint: "「ふ＼じさん [1]」是頭高型（重音在「ふ」），「のぼる [0]」➔「のぼった [0]」平板！",
    breakdown: "登る（のぼる [0]）➔ 登った（た形）＋ ことがありますか",
    trap: "千萬別用原形講成「❌ 登ることがありますか」（意思會變成「偶爾會爬」）。"
  },
  {
    id: "n5-12",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "普通體＋と思います（推測意見）",
    zh: "我覺得明天應該會下雨。",
    chunks: [
      { surface: "明日は", reading: "あした＼は" },
      { surface: "雨が", reading: "あ＼めが" },
      { surface: "降ると", reading: "ふ＼ると" },
      { surface: "思います", reading: "おもいま＼す" }
    ],
    acceptedKanjiMap: { "明日": "あした", "雨": "あめ", "降る": "ふる", "思い": "おもい" },
    grammarHint: "「と思います」前面必須接**普通體**（動詞辭書形／ない形／た形），不接ます形！",
    accentHint: "「雨（あ＼め [1]）」與「降る（ふ＼る [1]）」都是頭高型，兩拍起頭俐落下降！",
    breakdown: "降る（普通體）＋ と ＋ 思います",
    trap: "初學者常說成「❌ 降りますと思います」，記住引用「と」前面要降回普通體！"
  },
  {
    id: "n5-13",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "辭書形＋前に（在…之前）",
    zh: "每天睡覺前我都會刷牙。",
    chunks: [
      { surface: "毎日", reading: "ま＼いにち" },
      { surface: "寝る前に", reading: "ねるま＼えに" },
      { surface: "歯を", reading: "は＼を" },
      { surface: "磨きます", reading: "みがきま＼す" }
    ],
    acceptedKanjiMap: { "毎日": "まいにち", "寝る": "ねる", "前": "まえ", "歯": "は", "磨き": "みがき" },
    grammarHint: "「～前に」前面動詞**永遠用辭書形**（就算整句是過去式也用辭書形！），名詞才加「の」。",
    accentHint: "「ねる [0]」平板接「ま＼えに [1]」；「は＼を [1]」牙齒是頭高型！",
    breakdown: "寝る（辭書形）＋ 前に；歯を磨く（刷牙固定搭配）",
    trap: "絕不可接過去式說成「❌ 寝た前に」！"
  },
  {
    id: "n5-14",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "た形＋後で（在…之後）",
    zh: "工作結束後，要不要一起去喝一杯？",
    chunks: [
      { surface: "仕事が", reading: "しごとが" },
      { surface: "終わった", reading: "おわった" },
      { surface: "後で", reading: "あ＼とで" },
      { surface: "一緒に", reading: "いっしょに" },
      { surface: "飲みに行きませんか", reading: "の＼みにいきませ＼んか" }
    ],
    acceptedKanjiMap: { "仕事": "しごと", "終わった": "おわった", "後で": "あとで", "一緒": "いっしょ", "飲み": "のみ", "行き": "いき" },
    grammarHint: "「～後で」前面動詞**永遠用た形**（終わった後で）；禮貌邀約用「～ませんか」。",
    accentHint: "「おわる [0]」➔「おわった [0]」維持平板；「あ＼とで [1]」頭高下降。",
    breakdown: "終わる ➔ 終わった（た形）＋ 後で；飲みに行く ➔ 飲みに行きませんか",
    trap: "剛好跟「前に」相反，「後で」不能接辭書形「❌ 終わる後で」！"
  },
  {
    id: "n5-15",
    level: "N5",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "た形／ない形＋ほうがいい（建議）",
    zh: "感冒了的話，還是早點休息比較好喔。",
    chunks: [
      { surface: "風邪を", reading: "かぜを" },
      { surface: "引いたら", reading: "ひいたら" },
      { surface: "早く", reading: "は＼やく" },
      { surface: "休んだほうが", reading: "やす＼んだほ＼うが" },
      { surface: "いいですよ", reading: "い＼いですよ" }
    ],
    acceptedKanjiMap: { "風邪": "かぜ", "引いたら": "ひいたら", "早く": "はやく", "休んだ": "やすんだ", "方": "ほう" },
    grammarHint: "正面建議「還是…比較好」習慣用**た形＋ほうがいい**（休んだほうがいい）；否定建議用ない形。",
    accentHint: "「かぜ [0]」與「ひく [0]」皆平板；「はや＼い [2]」副詞化前移成「は＼やく [1]」！",
    breakdown: "風邪を引く（感冒固定搭配）➔ 引いたら；休む ➔ 休んだ＋ほうがいい",
    trap: "給具體建議時用た形（休んだほうがいい）比辭書形自然得多。"
  },

  // ==================== N4 (16 題) ====================
  {
    id: "n4-01",
    level: "N4",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "可能形＋ようになる（能力達成）",
    zh: "不用看字典也能讀日文報導了。",
    chunks: [
      { surface: "辞書を", reading: "じ＼しょを" },
      { surface: "見なくても", reading: "み＼なくても" },
      { surface: "日本語の", reading: "にほんごの" },
      { surface: "記事が", reading: "き＼じが" },
      { surface: "読めるように", reading: "よめ＼るように" },
      { surface: "なりました", reading: "なりま＼した" }
    ],
    acceptedKanjiMap: { "辞書": "じしょ", "見": "み", "日本語": "にほんご", "記事": "きじ", "読める": "よめる" },
    grammarHint: "「不用…也」＝ない形去い＋くても；能力達成＝可能形（読む➔読める）＋ようになりました。",
    accentHint: "五段起伏動詞變可能形，重音移到 e 段拍上：「よ＼む [1]」➔「よめ＼る [2]」！",
    breakdown: "見る ➔ 見なくても；読む ➔ 読める（可能形，前接助詞「が」）＋ ようになる",
    trap: "別把五段動詞可能形多加られる變成「❌ 読められる」。"
  },
  {
    id: "n4-02",
    level: "N4",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "使役受身縮約（～される・被迫）",
    zh: "昨天被部長逼著喝了好幾杯酒。",
    chunks: [
      { surface: "昨日は", reading: "きの＼うは" },
      { surface: "部長に", reading: "ぶちょうに" },
      { surface: "お酒を", reading: "おさけを" },
      { surface: "何杯も", reading: "な＼んばいも" },
      { surface: "飲まされました", reading: "のまされま＼した" }
    ],
    acceptedKanjiMap: { "昨日": "きのう", "部長": "ぶちょう", "お酒": "おさけ", "酒": "さけ", "何杯": "なんばい", "飲まされ": "のまされ" },
    grammarHint: "五段動詞（除す結尾外）使役受身常縮約為「a段＋される」：飲む ➔ 飲まされる！",
    accentHint: "「～ました」重音永遠落在「ま」拍之後：のまされま＼した（した低音）！",
    breakdown: "飲む ➔ 飲ませられる ➔ 縮約「飲まされる」➔ 飲まされました；逼迫者用「に」",
    trap: "口說幾乎都用縮約形「飲まされました」（但「話す」只能說「話させられました」）。"
  },
  {
    id: "n4-03",
    level: "N4",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "尊敬語：ご覧になる（看）",
    zh: "課長，您已經看過今天早上的資料了嗎？",
    chunks: [
      { surface: "課長", reading: "かちょう" },
      { surface: "今朝の", reading: "け＼さの" },
      { surface: "資料は", reading: "し＼りょうは" },
      { surface: "もう", reading: "も＼う" },
      { surface: "ご覧に", reading: "ごらんに" },
      { surface: "なりましたか", reading: "なりま＼したか" }
    ],
    acceptedKanjiMap: { "課長": "かちょう", "今朝": "けさ", "資料": "しりょう", "ご覧": "ごらん", "御覧": "ごらん" },
    grammarHint: "對方的「看（見る）」轉為尊敬語「ご覧になる（ごらんになる）」。",
    accentHint: "「かちょう [0]」與「ごらんに [0]」皆平板；「し＼りょう [1]」是頭高型！",
    breakdown: "見る ➔ 尊敬語「ご覧になる」➔ ご覧になりましたか",
    trap: "絕不可把謙讓語「拝見する」用在課長身上（❌ 課長は拝見しましたか＝大失禮）！"
  },
  {
    id: "n4-04",
    level: "N4",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "謙讓語：伺う＋御社（拜訪）",
    zh: "我明天下午兩點會去貴公司拜訪。",
    chunks: [
      { surface: "明日の", reading: "あした＼の" },
      { surface: "午後", reading: "ご＼ご" },
      { surface: "二時に", reading: "に＼じに" },
      { surface: "御社へ", reading: "お＼んしゃへ" },
      { surface: "伺います", reading: "うかがいま＼す" }
    ],
    acceptedKanjiMap: { "明日": "あした", "午後": "ごご", "二時": "にじ", "2時": "にじ", "御社": "おんしゃ", "伺い": "うかがい" },
    grammarHint: "口頭稱呼對方公司用「御社（おんしゃ）」；拜訪對方用謙讓語「伺います」。",
    accentHint: "「あした＼ [3]」是尾高型，接助詞「の」後音調下降（あした＼の）！",
    breakdown: "貴公司（口頭）➔ 御社；行く／訪ねる ➔ 謙讓語「伺う」➔ 伺います",
    trap: "口頭勿講書面語「❌ 貴社（きしゃ）」，也避免雙重敬語「❌ 伺わせていただきます」。"
  },
  {
    id: "n4-05",
    level: "N4",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～ないことにしている（個人習慣）",
    zh: "為了健康，我規定自己晚上不吃甜食。",
    chunks: [
      { surface: "健康のために", reading: "けんこうのため＼に" },
      { surface: "夜は", reading: "よ＼るは" },
      { surface: "甘いものを", reading: "あまいもの＼を" },
      { surface: "食べないことに", reading: "たべ＼ないことに" },
      { surface: "しています", reading: "していま＼す" }
    ],
    acceptedKanjiMap: { "健康": "けんこう", "為": "ため", "夜": "よる", "甘い": "あまい", "物": "もの", "食べ": "たべ" },
    grammarHint: "自己決定的持續習慣＝動詞辭書形／ない形＋ことにしています。",
    accentHint: "「あまい [0]」平板；「たべ＼る [2]」變ない形重音仍在「べ」：たべ＼ない [2]！",
    breakdown: "健康＋の＋ために；食べない（ない形）＋ ことにしています",
    trap: "別跟外在規定「ことになっています」搞混！"
  },
  {
    id: "n4-06",
    level: "N4",
    tags: ["grammar", "accent"],
    categoryLabel: "文法接續",
    grammarPoint: "同音異義重音：雨[1] vs 飴[0]",
    zh: "因為開始下雨了，我在車站前買了糖果和雨傘。",
    chunks: [
      { surface: "雨が", reading: "あ＼めが" },
      { surface: "降って", reading: "ふ＼って" },
      { surface: "きたので", reading: "きた＼ので" },
      { surface: "駅前で", reading: "えきま＼えで" },
      { surface: "飴と", reading: "あめと" },
      { surface: "傘を", reading: "か＼さを" },
      { surface: "買いました", reading: "かいま＼した" }
    ],
    acceptedKanjiMap: { "雨": "あめ", "降って": "ふって", "来た": "きた", "駅前": "えきまえ", "飴": "あめ", "傘": "かさ", "買い": "かい" },
    grammarHint: "開始出現某變化用「て形＋くる」（降ってきた）＋原因「ので」。",
    accentHint: "「雨（あ＼めが）」頭高馬上掉；「飴（あめと）」平板連助詞一路維持高音！",
    breakdown: "雨（あ＼め [1]）vs 飴（あめ [0]）；傘（か＼さ [1]）也是頭高型",
    trap: "把「飴と」唸成頭高「あ＼めと」會變成「買了雨水和雨傘」！"
  },
  {
    id: "n4-07",
    level: "N4",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "受身形（迷惑被動：～られる）",
    zh: "在滿員電車裡被人踩到了腳。",
    chunks: [
      { surface: "満員電車で", reading: "まんいんで＼んしゃで" },
      { surface: "知らない人に", reading: "しらないひと＼に" },
      { surface: "足を", reading: "あし＼を" },
      { surface: "踏まれました", reading: "ふまれま＼した" }
    ],
    acceptedKanjiMap: { "満員電車": "まんいんでんしゃ", "知らない": "しらない", "人": "ひと", "足": "あし", "踏まれ": "ふまれ" },
    grammarHint: "五段動詞受身形：語尾改 a 段＋れる（踏む ➔ 踏まれる）。受害部位用「足を」，行為者用「に」。",
    accentHint: "「あし＼ [2]」是尾高型，接助詞「を」後音調下降（あし＼を）！",
    breakdown: "踏む ➔ 踏まれる（迷惑受身）➔ 踏まれました",
    trap: "行為者助詞要用「に（知らない人に）」，不能用「から」。"
  },
  {
    id: "n4-08",
    level: "N4",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "使役形（讓／叫人做：～させる）",
    zh: "明天請讓我請假休息一天吧。",
    chunks: [
      { surface: "明日は", reading: "あした＼は" },
      { surface: "一日", reading: "いちにち" },
      { surface: "休ませて", reading: "やすま＼せて" },
      { surface: "いただけませんか", reading: "いただけませ＼んか" }
    ],
    acceptedKanjiMap: { "明日": "あした", "一日": "いちにち", "休ませて": "やすませて" },
    grammarHint: "禮貌請求許可「請讓我做…」＝使役て形（休む ➔ 休ませて）＋いただけませんか。",
    accentHint: "「やす＼む [2]」變使役形「やすませ＼る [4]」，て形「やすま＼せて [3]」。",
    breakdown: "休む ➔ 休ませる（使役）➔ 休ませていただけませんか（請求允許）",
    trap: "這句是日本職場請假神句！別漏掉使役的「せ」講成「❌ 休んでいただけませんか」（那會變成叫上司休息）。"
  },
  {
    id: "n4-09",
    level: "N4",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "條件形：～ば（假定條件）",
    zh: "只要每天練習，日文一定會變好。",
    chunks: [
      { surface: "毎日", reading: "ま＼いにち" },
      { surface: "練習すれば", reading: "れんしゅうすれ＼ば" },
      { surface: "日本語は", reading: "にほんごは" },
      { surface: "きっと", reading: "きっと" },
      { surface: "上手になります", reading: "じょうず＼になりま＼す" }
    ],
    acceptedKanjiMap: { "毎日": "まいにち", "練習": "れんしゅう", "日本語": "にほんご", "上手": "じょうず" },
    grammarHint: "動詞條件ば形：五段改 e 段＋ば，する ➔ すれば（練習すれば）。",
    accentHint: "「れんしゅうする [0]」變ば形重音固定落在「ば」前一拍：れんしゅうすれ＼ば！",
    breakdown: "練習する ➔ 練習すれば；上手（な形容詞）＋になる",
    trap: "「ば」前面若是動作動詞，後句一般不放命令／請求（請求改用「たら」）。"
  },
  {
    id: "n4-10",
    level: "N4",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～たら（完成後條件＋請求）",
    zh: "到了車站之後，請聯絡我一聲。",
    chunks: [
      { surface: "駅に", reading: "え＼きに" },
      { surface: "着いたら", reading: "つ＼いたら" },
      { surface: "電話を", reading: "でんわを" },
      { surface: "してください", reading: "してくださ＼い" }
    ],
    acceptedKanjiMap: { "駅": "えき", "着いたら": "ついたら", "電話": "でんわ", "下さい": "ください" },
    grammarHint: "「完成 A 之後請做 B」＝動詞た形＋ら（着く ➔ 着いた＋ら＝着いたら）。",
    accentHint: "「つ＼く [1]」頭高型，變「つ＼いたら [1]」維持第 1 拍高音後下降！",
    breakdown: "着く（つ＼く [1]）➔ 着いたら（た形＋ら）＋ してください",
    trap: "後句是「してください（請求）」時要用「着いたら」，用「❌ 着けばしてください」很不自然！"
  },
  {
    id: "n4-11",
    level: "N4",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "～てみる＋意向形（試著做）",
    zh: "我想試著去那家新開的拉麵店看看。",
    chunks: [
      { surface: "新しい", reading: "あたらし＼い" },
      { surface: "ラーメン屋に", reading: "ラ＼ーメンやに" },
      { surface: "行って", reading: "いって" },
      { surface: "みようと", reading: "みよ＼うと" },
      { surface: "思います", reading: "おもいま＼す" }
    ],
    acceptedKanjiMap: { "新しい": "あたらしい", "屋": "や", "行って": "いって", "思い": "おもい" },
    grammarHint: "「試著做…」＝て形＋みる；「打算…」＝意向形（みる ➔ みよう）＋と思います。",
    accentHint: "意向形鐵則：重音一律落在「よ／お」拍前一位：「みよ＼う [2]」！",
    breakdown: "行く ➔ 行ってみる ➔ 行ってみよう＋と思います",
    trap: "補助動詞「みる」習慣寫平假名「行ってみる」，不要寫漢字「行って見る」。"
  },
  {
    id: "n4-12",
    level: "N4",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "～てしまう（遺憾／不小心）",
    zh: "我不小心把重要雨傘忘在電車上了。",
    chunks: [
      { surface: "大事な", reading: "だいじ＼な" },
      { surface: "傘を", reading: "か＼さを" },
      { surface: "電車に", reading: "でんしゃに" },
      { surface: "忘れて", reading: "わすれて" },
      { surface: "しまいました", reading: "しまいま＼した" }
    ],
    acceptedKanjiMap: { "大事": "だいじ", "傘": "かさ", "電車": "でんしゃ", "忘れて": "わすれて" },
    grammarHint: "表達遺憾或不小心做完＝動詞て形＋しまいました。忘在某處助詞用「に（電車に忘れる）」。",
    accentHint: "「でんしゃ [0]」與「わすれる [0]」都是平板型，不要唸成頭高型！",
    breakdown: "電車に（遺落處）＋ 忘れる ➔ 忘れてしまいました",
    trap: "「把東西忘在電車上」助詞用「電車に忘れる」最道地（表示東西留在那裡）。"
  },
  {
    id: "n4-13",
    level: "N4",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～ようにする（努力做到）",
    zh: "我盡量每天走路三十分鐘。",
    chunks: [
      { surface: "毎日", reading: "ま＼いにち" },
      { surface: "三十分は", reading: "さんじゅ＼っぷんは" },
      { surface: "歩くように", reading: "ある＼くよ＼うに" },
      { surface: "しています", reading: "していま＼す" }
    ],
    acceptedKanjiMap: { "毎日": "まいにち", "三十分": "さんじゅっぷん", "30分": "さんじゅっぷん", "歩く": "あるく" },
    grammarHint: "持續努力讓自己做到某事＝動詞辭書形／ない形＋ようにしています。",
    accentHint: "「ある＼く [2]」重音在「る」；「三十分」讀作「さんじゅ＼っぷん」（非さんじっぷん較少用）。",
    breakdown: "歩く（辭書形）＋ ようにしています（持續努力習慣）",
    trap: "「ようにする」偏重「努力提醒自己做到」，「ことにする」偏重「明確定下規則」。"
  },
  {
    id: "n4-14",
    level: "N4",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～ことになっている（規定／慣例）",
    zh: "在這間房間裡規定要脫鞋子。",
    chunks: [
      { surface: "この部屋では", reading: "このへや＼では" },
      { surface: "靴を", reading: "くつ＼を" },
      { surface: "脱ぐことに", reading: "ぬ＼ぐことに" },
      { surface: "なっています", reading: "なっていま＼す" }
    ],
    acceptedKanjiMap: { "部屋": "へや", "靴": "くつ", "脱ぐ": "ぬぐ" },
    grammarHint: "客觀規定／規則＝動詞辭書形／ない形＋ことになっています。",
    accentHint: "「くつ＼ [2]」尾高型接「を」下降；「ぬ＼ぐ [1]」是頭高型！",
    breakdown: "脱ぐ（辭書形）＋ ことになっています（既定規則）",
    trap: "規定是外在的，所以用自動詞「なっています」，不能用「❌ しています」。"
  },
  {
    id: "n4-15",
    level: "N4",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "尊敬語：いらっしゃる（在／來／去）",
    zh: "老師現在正在研究室裡。",
    chunks: [
      { surface: "先生は", reading: "せんせ＼いは" },
      { surface: "今", reading: "い＼ま" },
      { surface: "研究室に", reading: "けんきゅうしつに" },
      { surface: "いらっしゃいます", reading: "いらっしゃいま＼す" }
    ],
    acceptedKanjiMap: { "先生": "せんせい", "今": "いま", "研究室": "けんきゅうしつ" },
    grammarHint: "「いる／行く／来る」的通用尊敬語都是「いらっしゃる」，ます形為特殊變化「いらっしゃいます」（去掉ら的 r 音！）。",
    accentHint: "「せんせ＼い [3]」重音在「せ」；「けんきゅうしつ [0]」平板型。",
    breakdown: "いる ➔ いらっしゃる ➔ いらっしゃいます（特殊ます形）",
    trap: "千萬別唸成「❌ いらっしゃります」，ます形要去掉 r 變「いらっしゃいます」！"
  },
  {
    id: "n4-16",
    level: "N4",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "謙讓語：拝見する（拜讀）",
    zh: "我剛剛已經拜讀過您的郵件了。",
    chunks: [
      { surface: "先ほど", reading: "さきほど" },
      { surface: "メールを", reading: "メ＼ールを" },
      { surface: "拝見", reading: "はいけん" },
      { surface: "いたしました", reading: "いたしま＼した" }
    ],
    acceptedKanjiMap: { "先ほど": "さきほど", "先程": "さきほど", "拝見": "はいけん", "致し": "いたし" },
    grammarHint: "「剛剛（さっき）」的商務語為「先ほど」；自己看對方的文件／郵件用謙讓語「拝見いたしました」。",
    accentHint: "「さきほど [0]」與「はいけん [0]」全為平板型，唸起來從容穩重！",
    breakdown: "さっき ➔ 先ほど；見る ➔ 謙讓語「拝見する」➔ 拝見いたしました",
    trap: "「拝見する」已經是謙讓語，別畫蛇添足講成雙重敬語「❌ 拝見させていただきました」。"
  },

  // ==================== N3 (17 題) ====================
  {
    id: "n3-01",
    level: "N3",
    tags: ["grammar", "accent"],
    categoryLabel: "文法接續",
    grammarPoint: "～うちに（趁著…）",
    zh: "趁湯還熱的時候，請快點喝吧。",
    chunks: [
      { surface: "スープが", reading: "ス＼ープが" },
      { surface: "熱いうちに", reading: "あつ＼いうちに" },
      { surface: "早く", reading: "は＼やく" },
      { surface: "飲んで", reading: "の＼んで" },
      { surface: "ください", reading: "くださ＼い" }
    ],
    acceptedKanjiMap: { "熱い": "あつい", "内": "うち", "早く": "はやく", "速く": "はやく", "飲んで": "のんで", "下さい": "ください" },
    grammarHint: "「～うちに」接續：い形容詞直接＋うちに（名詞才加「の」、な形容詞加「な」）。",
    accentHint: "「はや＼い [2]」改副詞「く形」時，重音前移至第 1 拍變成「は＼やく [1]」！",
    breakdown: "熱い（原形）＋ うちに；早い（はや＼い [2]）➔ 早く（は＼やく [1]）",
    trap: "嚴禁在い形容詞後多加「の」說成「❌ 熱いのうちに」！"
  },
  {
    id: "n3-02",
    level: "N3",
    tags: ["grammar", "accent"],
    categoryLabel: "文法接續",
    grammarPoint: "～最中に（正在…的時候）",
    zh: "正在開會的時候，手機突然響了起來。",
    chunks: [
      { surface: "会議の", reading: "か＼いぎの" },
      { surface: "最中に", reading: "さ＼いちゅうに" },
      { surface: "急に", reading: "きゅうに" },
      { surface: "スマホが", reading: "スマホが" },
      { surface: "鳴り出しました", reading: "なりだしま＼した" }
    ],
    acceptedKanjiMap: { "会議": "かいぎ", "最中": "さいちゅう", "急": "きゅう", "鳴り出し": "なりだし" },
    grammarHint: "「～最中に」前接「名詞＋の」或「動詞ている形」；突然開始用「ます形去ます＋出す」。",
    accentHint: "讀作「さ＼いちゅう [1]」（頭高型）；和菓子點心才讀「もなか」！",
    breakdown: "会議＋の＋最中に；鳴る ➔ 鳴り出す（突然響起）",
    trap: "常忘記名詞中間的「の」（❌ 会議最中に），或動詞忘了用進行式「ている」。"
  },
  {
    id: "n3-03",
    level: "N3",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～たばかりなのに（才剛…卻）",
    zh: "明明才剛吃過午飯，肚子卻又餓了。",
    chunks: [
      { surface: "さっき", reading: "さ＼っき" },
      { surface: "昼ご飯を", reading: "ひるご＼はんを" },
      { surface: "食べた", reading: "た＼べた" },
      { surface: "ばかりなのに", reading: "ば＼かりなのに" },
      { surface: "もう", reading: "も＼う" },
      { surface: "お腹が", reading: "おなかが" },
      { surface: "空きました", reading: "すきま＼した" }
    ],
    acceptedKanjiMap: { "昼ご飯": "ひるごはん", "昼御飯": "ひるごはん", "食べた": "たべた", "お腹": "おなか", "空き": "すき" },
    grammarHint: "「剛做完」＝動詞た形＋ばかり；後接「のに」必須加「な」➔「ばかりなのに」！",
    accentHint: "「たべ＼る [2]」變た形重音前移成「た＼べた [1]」；「おなか [0]」平板型！",
    breakdown: "食べた（た形）＋ ばかり ＋ な ＋ のに",
    trap: "超多人漏掉「な」直接說成「❌ 食べたばかりのに」！"
  },
  {
    id: "n3-04",
    level: "N3",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "口語縮約：～ておく ➔ ～とく",
    zh: "下次開會之前，我會先把這份資料讀好。",
    chunks: [
      { surface: "次の", reading: "つぎ＼の" },
      { surface: "会議までに", reading: "か＼いぎまでに" },
      { surface: "この資料を", reading: "このし＼りょうを" },
      { surface: "読んどきます", reading: "よ＼んどきます" }
    ],
    acceptedKanjiMap: { "次": "つぎ", "会議": "かいぎ", "資料": "しりょう", "読んどき": "よんどき", "読んでおき": "よんでおき" },
    grammarHint: "事前準備「～ておく／～でおく」口語縮約為「～とく／～どく」（禮貌體：読んどきます）。",
    accentHint: "「よ＼む [1]」➔「よ＼んどきます」（濁音 ど 不可唸成清音 と）。",
    breakdown: "会議＋までに（期限）；読んでおきます ➔ 口語縮約「読んどきます」",
    trap: "「で＋おく」縮約是濁音「どく（読んどく）」，不是清音「❌ 読んとく」！"
  },
  {
    id: "n3-05",
    level: "N3",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "尊敬語公式：お～になる",
    zh: "部長您今天大約幾點會回去呢？",
    chunks: [
      { surface: "部長は", reading: "ぶちょうは" },
      { surface: "今日", reading: "きょ＼う" },
      { surface: "何時ごろ", reading: "な＼んじごろ" },
      { surface: "お帰りに", reading: "おかえりに" },
      { surface: "なりますか", reading: "なりま＼すか" }
    ],
    acceptedKanjiMap: { "部長": "ぶちょう", "今日": "きょう", "何時": "なんじ", "頃": "ごろ", "お帰り": "おかえり" },
    grammarHint: "標準尊敬語公式：「お＋ます形語幹＋になる」（帰る ➔ お帰りになる）。",
    accentHint: "「か＼える [1]」加「お」變名詞形「おかえり [0]」後轉為平板型！",
    breakdown: "帰る（か＼える [1]）➔ お帰りになる ➔ お帰りになりますか",
    trap: "嚴禁雙重敬語「❌ お帰りになられますか」！"
  },
  {
    id: "n3-06",
    level: "N3",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "謙讓語公式：お～いたす",
    zh: "詳細的行程，我稍後會用電子郵件寄給您。",
    chunks: [
      { surface: "詳しい", reading: "くわし＼い" },
      { surface: "日程は", reading: "にっていは" },
      { surface: "後ほど", reading: "のちほど" },
      { surface: "メールで", reading: "メ＼ールで" },
      { surface: "お送り", reading: "おおくり" },
      { surface: "いたします", reading: "いたしま＼す" }
    ],
    acceptedKanjiMap: { "詳しい": "くわしい", "日程": "にってい", "後ほど": "のちほど", "お送り": "おおくり", "致し": "いたし" },
    grammarHint: "「あとで」商務語＝「後ほど（のちほど）」；我寄給您用謙讓語「お送りいたします」。",
    accentHint: "「にってい [0]」、「のちほど [0]」、「おおくり [0]」全為平板型，語調平穩專業！",
    breakdown: "あとで ➔ 後ほど；送る ➔ 謙讓語「お送りいたします」",
    trap: "別誤用成尊敬語「❌ お送りになります」（那會變成客戶寄給你）！"
  },
  {
    id: "n3-07",
    level: "N3",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "口語縮約：～てしまう ➔ ～ちゃう",
    zh: "我不小心把截止日期忘得一乾二淨了。",
    chunks: [
      { surface: "締め切りを", reading: "しめきりを" },
      { surface: "うっかり", reading: "うっか＼り" },
      { surface: "忘れちゃいました", reading: "わすれちゃいま＼した" }
    ],
    acceptedKanjiMap: { "締め切り": "しめきり", "締切": "しめきり", "忘れ": "わすれ" },
    grammarHint: "「～てしまう」在口語中縮約為「～ちゃう」（濁音でしまう ➔ じゃう）：忘れてしまう ➔ 忘れちゃう！",
    accentHint: "「しめきり [0]」平板；「うっか＼り [3]」重音在「か」。",
    breakdown: "忘れてしまいました ➔ 口語縮約「忘れちゃいました」",
    trap: "對熟識同事可用「忘れちゃいました」，對大客戶或上司請用完整「忘れてしまいました」。"
  },
  {
    id: "n3-08",
    level: "N3",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "口語縮約：～なければ ➔ ～なきゃ",
    zh: "差不多得開始準備了，不然會來不及喔。",
    chunks: [
      { surface: "そろそろ", reading: "そ＼ろそろ" },
      { surface: "準備しなきゃ", reading: "じゅ＼んびしなきゃ" },
      { surface: "間に合わないよ", reading: "まにあわ＼ないよ" }
    ],
    acceptedKanjiMap: { "準備": "じゅんび", "間に合わ": "まにあわ" },
    grammarHint: "「～なければ」口語縮約為「～なきゃ」（準備しなければ ➔ 準備しなきゃ）。",
    accentHint: "「そ＼ろそろ [1]」與「じゅ＼んび [1]」皆頭高型；「まにあ＼う [3]」➔「まにあわ＼ない [4]」。",
    breakdown: "準備しなければ ➔ 準備しなきゃ；間に合う（趕得上）➔ 間に合わない",
    trap: "「間に合う」的否定是五段「間に合わない」，不是「❌ 間に合いない」。"
  },
  {
    id: "n3-09",
    level: "N3",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～おかげで（多虧…）",
    zh: "多虧大家幫忙，工作才能這麼早結束。",
    chunks: [
      { surface: "皆さんが", reading: "みな＼さんが" },
      { surface: "手伝ってくれた", reading: "てつだ＼ってくれた" },
      { surface: "おかげで", reading: "おかげで" },
      { surface: "早く", reading: "は＼やく" },
      { surface: "終わりました", reading: "おわりま＼した" }
    ],
    acceptedKanjiMap: { "皆さん": "みなさん", "手伝って": "てつだって", "早く": "はやく", "終わり": "おわり" },
    grammarHint: "感謝原因「多虧…」＝普通體＋おかげで（動詞多用た形，名詞加「の」、な形容詞加「な」）。",
    accentHint: "「みな＼さん [2]」重音在「な」；「おかげで [0]」平板型！",
    breakdown: "手伝ってくれる ➔ 手伝ってくれた＋おかげで（正面感謝原因）",
    trap: "「おかげで」只能用於「好的結果」（用於壞結果會帶強烈反諷意味）。"
  },
  {
    id: "n3-10",
    level: "N3",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～せいで（都怪…）",
    zh: "都怪昨晚熬夜到很晚，今天睡過頭了。",
    chunks: [
      { surface: "昨夜", reading: "ゆうべ＼" },
      { surface: "遅くまで", reading: "おそく＼まで" },
      { surface: "起きていた", reading: "お＼きていた" },
      { surface: "せいで", reading: "せ＼いで" },
      { surface: "寝坊しました", reading: "ねぼうしま＼した" }
    ],
    acceptedKanjiMap: { "昨夜": "ゆうべ", "遅く": "おそく", "起きて": "おきて", "寝坊": "ねぼう" },
    grammarHint: "負面歸咎原因「都怪…」＝普通體＋せいで（名詞加「の」）。",
    accentHint: "「お＼きる [2]」➔「お＼きていた [1]」重音前移；「せ＼いで [1]」頭高型！",
    breakdown: "起きている ➔ 起きていた＋せいで（負面原因）；寝坊する（睡過頭）",
    trap: "「せいで」只用於不好的結果，不可用來感謝別人。"
  },
  {
    id: "n3-11",
    level: "N3",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～はずだ（客觀推論・應該）",
    zh: "照時間算，他應該已經到車站了。",
    chunks: [
      { surface: "彼は", reading: "か＼れは" },
      { surface: "もう", reading: "も＼う" },
      { surface: "駅に", reading: "え＼きに" },
      { surface: "着いている", reading: "つ＼いている" },
      { surface: "はずです", reading: "はず＼です" }
    ],
    acceptedKanjiMap: { "彼": "かれ", "駅": "えき", "着いて": "ついて" },
    grammarHint: "根據線索合理推斷「照理應該…」＝普通體＋はずです（名詞加「の」、な形容詞加「な」）。",
    accentHint: "「か＼れ [1]」、「え＼き [1]」、「つ＼く [1]」連三個頭高型，節奏非常鮮明！",
    breakdown: "着いている（完成狀態）＋ はずです",
    trap: "「已經到達的狀態」用「着いているはずです」比「着くはずです（將會到達）」精準！"
  },
  {
    id: "n3-12",
    level: "N3",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～わけがない（絕不可能）",
    zh: "這麼難的題目，我怎麼可能解得出來。",
    chunks: [
      { surface: "こんなに", reading: "こんなに" },
      { surface: "難しい", reading: "むずかし＼い" },
      { surface: "問題が", reading: "もんだいが" },
      { surface: "解けるわけが", reading: "とけ＼るわけが" },
      { surface: "ありません", reading: "ありませ＼ん" }
    ],
    acceptedKanjiMap: { "難しい": "むずかしい", "問題": "もんだい", "解ける": "とける" },
    grammarHint: "強烈否定可能性「絕不可能…」＝普通體＋わけがない／わけがありません。",
    accentHint: "「と＼く [1]」可能形重音後移至「け」：とけ＼る [2]！",
    breakdown: "解く ➔ 解ける（可能形）＋ わけがありません",
    trap: "別跟「～わけではない（並非…）」搞混！「わけがない」是 100% 否定可能性。"
  },
  {
    id: "n3-13",
    level: "N3",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～てばかりいる（老是只做…）",
    zh: "放假的時候我老是只顧著玩遊戲。",
    chunks: [
      { surface: "休みの日は", reading: "やすみのひ＼は" },
      { surface: "ゲームを", reading: "ゲ＼ームを" },
      { surface: "してばかり", reading: "してば＼かり" },
      { surface: "います", reading: "いま＼す" }
    ],
    acceptedKanjiMap: { "休み": "やすみ", "日": "ひ" },
    grammarHint: "「老是只做某事（帶責怪/自嘲）」＝動詞て形＋ばかりいる（注意跟「たばかり（剛做完）」區分！）。",
    accentHint: "「ゲ＼ーム [1]」頭高型；「ば＼かり [1]」重音落在「ば」。",
    breakdown: "する ➔ して＋ばかりいます（反覆只做這件事）",
    trap: "超愛考區別：「たばかり＝剛做完」vs「てばかりいる＝老是只做」！"
  },
  {
    id: "n3-14",
    level: "N3",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～ことにした（當場決定）",
    zh: "今天太累了，所以我決定早點回家。",
    chunks: [
      { surface: "今日は", reading: "きょ＼うは" },
      { surface: "疲れたので", reading: "つか＼れたので" },
      { surface: "早く", reading: "は＼やく" },
      { surface: "帰ることに", reading: "か＼えることに" },
      { surface: "しました", reading: "しま＼した" }
    ],
    acceptedKanjiMap: { "今日": "きょう", "疲れた": "つかれた", "早く": "はやく", "帰る": "かえる" },
    grammarHint: "單次下定決心「決定要…」＝動詞辭書形／ない形＋ことにしました。",
    accentHint: "「つか＼れる [3]」變た形重音前移成「つか＼れた [2]」；「か＼える [1]」頭高型！",
    breakdown: "帰る（辭書形）＋ ことにしました（單次決定）",
    trap: "單次決定用「ことにしました」，長期持續習慣才用「ことにしています」。"
  },
  {
    id: "n3-15",
    level: "N3",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "尊謙混用：いらっしゃるうちに＋ご報告いたす",
    zh: "趁社長還在的時候，我向他報告這件事。",
    chunks: [
      { surface: "社長が", reading: "しゃちょうが" },
      { surface: "いらっしゃる", reading: "いらっしゃ＼る" },
      { surface: "うちに", reading: "うちに" },
      { surface: "本件を", reading: "ほ＼んけんを" },
      { surface: "ご報告", reading: "ごほうこく" },
      { surface: "いたします", reading: "いたしま＼す" }
    ],
    acceptedKanjiMap: { "社長": "しゃちょう", "本件": "ほんけん", "ご報告": "ごほうこく", "御報告": "ごほうこく", "致し": "いたし" },
    grammarHint: "同一句內對象切換：社長「在」用尊敬語「いらっしゃる」＋「うちに」；我「報告」用謙讓語「ご報告いたします」。",
    accentHint: "「しゃちょう [0]」與「ごほうこく [0]」平板；「いらっしゃ＼る [4]」重音在「しゃ」！",
    breakdown: "いる ➔ いらっしゃる＋うちに；報告する ➔ ご報告いたします",
    trap: "最容易搞混主詞把敬語反過來！先確認每個動作的主語是「對方」還是「自己」。"
  },
  {
    id: "n3-16",
    level: "N3",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "尊敬語：ご存じでしょうか（您知道嗎）",
    zh: "請問部長知道這件事嗎？",
    chunks: [
      { surface: "部長は", reading: "ぶちょうは" },
      { surface: "この件を", reading: "このけ＼んを" },
      { surface: "ご存じ", reading: "ごぞ＼んじ" },
      { surface: "でしょうか", reading: "でしょ＼うか" }
    ],
    acceptedKanjiMap: { "部長": "ぶちょう", "件": "けん", "ご存じ": "ごぞんじ", "ご存知": "ごぞんじ" },
    grammarHint: "「知っている」的尊敬語是「ご存じだ／ご存じです」，疑問句用「ご存じでしょうか」非常柔和禮貌！",
    accentHint: "「ごぞ＼んじ [2]」重音在「ぞ」，「でしょ＼うか [2]」重音在「しょ」。",
    breakdown: "知っている ➔ 尊敬語「ご存じです」➔ ご存じでしょうか",
    trap: "千萬別講成「❌ ご存じですか」加上「知っていますか」或誤用謙讓語「❌ 存じておりますか」！(存じる是謙讓語)"
  },
  {
    id: "n3-17",
    level: "N3",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "濁音口語縮約：～んでおく ➔ ～んどく",
    zh: "喉嚨會乾，出門前我先把水喝好。",
    chunks: [
      { surface: "喉が", reading: "の＼どが" },
      { surface: "渇くから", reading: "かわ＼くから" },
      { surface: "出かける前に", reading: "でかけるま＼えに" },
      { surface: "水を", reading: "みずを" },
      { surface: "飲んどきます", reading: "のんどきま＼す" }
    ],
    acceptedKanjiMap: { "喉": "のど", "渇く": "かわく", "出かける": "でかける", "前": "まえ", "水": "みず", "飲んどき": "のんどき" },
    grammarHint: "撥音便動詞（飲む・読む・呼ぶ）接「～ておく」是濁音「～んでおく」，口語縮約也要保留濁音變「～んどく」（不是 のんとく）！",
    accentHint: "「の＼ど [1]」頭高型；「みず [0]」平板型；「のんどきま＼す」重音落在「ま」。",
    breakdown: "飲む ➔ 飲んでおきます ➔ 口語縮約「飲んどきます」",
    trap: "五段撥音便縮約最常漏掉濁音講成「❌ 飲んときます」，記得「んでおく ➔ んどく、んでしまう ➔ んじゃう」！"
  },

  // ==================== N2 (16 題) ====================
  {
    id: "n2-01",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～ざるを得ない（不得不）",
    zh: "因為颱風接近，明天的活動不得不取消。",
    chunks: [
      { surface: "台風が", reading: "たいふ＼うが" },
      { surface: "近づいて", reading: "ちかづ＼いて" },
      { surface: "いるため", reading: "いるため＼" },
      { surface: "明日の", reading: "あした＼の" },
      { surface: "イベントは", reading: "イベントは" },
      { surface: "中止せざるを", reading: "ちゅうしせ＼ざるを" },
      { surface: "得ません", reading: "えませ＼ん" }
    ],
    acceptedKanjiMap: { "台風": "たいふう", "近づいて": "ちかづいて", "為": "ため", "明日": "あした", "中止": "ちゅうし", "得ません": "えません" },
    grammarHint: "「不得不…」＝動詞ない形去ない＋ざるを得ない；唯獨「する」必須變為「せざるを得ない」！",
    accentHint: "「たいふ＼う [3]」重音在「ふ」；「えませ＼ん [3]」重音在「せ」。",
    breakdown: "近づいている＋ため；中止する ➔ 中止せざるを得ません",
    trap: "口說超常誤講「❌ 中止しざるを得ません」，把「せざるを得ない」當成固定詞塊背熟！"
  },
  {
    id: "n2-02",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～かねない（有可能導致壞結果）",
    zh: "如果就這樣放著不管，很可能會演變成大問題。",
    chunks: [
      { surface: "このまま", reading: "このまま" },
      { surface: "放っておくと", reading: "ほうっておくと" },
      { surface: "大きな", reading: "お＼おきな" },
      { surface: "問題に", reading: "もんだいに" },
      { surface: "なりかねません", reading: "なりかねませ＼ん" }
    ],
    acceptedKanjiMap: { "放って": "ほうって", "大きな": "おおきな", "問題": "もんだい" },
    grammarHint: "擔心負面結果＝動詞ます形去ます＋かねない（なる ➔ なりかねません）。",
    accentHint: "「このまま [0]」、「ほうっておくと [0]」、「もんだいに [0]」連續平板推進，在「お＼おきな [1]」做對比！",
    breakdown: "放っておく＋と；なる ➔ なりかねません",
    trap: "別跟「～かねる（難以做到）」搞混！「～かねない」意思是「很有可能會發生壞事」。"
  },
  {
    id: "n2-03",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～にもかかわらず（儘管…卻）",
    zh: "儘管下著大雨，還是有很多客人光臨。",
    chunks: [
      { surface: "大雨にも", reading: "おおあ＼めにも" },
      { surface: "かかわらず", reading: "かかわ＼らず" },
      { surface: "大勢の", reading: "おおぜ＼いの" },
      { surface: "お客様が", reading: "おきゃくさ＼まが" },
      { surface: "いらっしゃいました", reading: "いらっしゃいま＼した" }
    ],
    acceptedKanjiMap: { "大雨": "おおあめ", "大勢": "おおぜい", "お客様": "おきゃくさま", "お客さま": "おきゃくさま" },
    grammarHint: "名詞／な形容詞語幹「直接接」にもかかわらず（大雨＋にもかかわらず），不加だ／な／の！",
    accentHint: "複合名詞重音常落後項第 1 拍：「おおあ＼め [3]」；「おきゃくさ＼ま [4]」重音在「さ」！",
    breakdown: "大雨（直接接）＋ にもかかわらず；来る ➔ 尊敬語「いらっしゃいました」",
    trap: "口說常誤加「な」變成「❌ 大雨なにもかかわらず」或漏掉「に」。"
  },
  {
    id: "n2-04",
    level: "N2",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "商務謙讓：～させていただく",
    zh: "如果您方便的話，請容我這邊為您說明。",
    chunks: [
      { surface: "よろしければ", reading: "よろし＼ければ" },
      { surface: "私から", reading: "わたくしから" },
      { surface: "ご説明させて", reading: "ごせつめいさせて" },
      { surface: "いただきます", reading: "いただきま＼す" }
    ],
    acceptedKanjiMap: { "宜しければ": "よろしければ", "私": "わたくし", "ご説明": "ごせつめい", "御説明": "ごせつめい", "頂き": "いただき" },
    grammarHint: "「いいですか」商務條件形＝「よろしければ」；漢語サ變動詞使役＋いただく：「ご説明させていただきます」。",
    accentHint: "商務自稱「わたくし [0]」與「ごせつめいさせて [0]」全程平板！",
    breakdown: "いいですか ➔ よろしければ；説明する ➔ ご説明させていただきます",
    trap: "小心「さ入れ言葉」錯誤：絕不可多加一個さ變成「❌ 説明ささせていただきます」！"
  },
  {
    id: "n2-05",
    level: "N2",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "謙讓語：お目にかかる＋しております",
    zh: "我非常期待下週能與社長您見面。",
    chunks: [
      { surface: "来週", reading: "らいしゅう" },
      { surface: "社長に", reading: "しゃちょうに" },
      { surface: "お目に", reading: "おめ＼に" },
      { surface: "かかれるのを", reading: "かかれ＼るのを" },
      { surface: "楽しみに", reading: "たのしみ＼に" },
      { surface: "しております", reading: "しておりま＼す" }
    ],
    acceptedKanjiMap: { "来週": "らいしゅう", "社長": "しゃちょう", "お目": "おめ", "楽しみに": "たのしみに" },
    grammarHint: "「会う」謙讓語＝「お目にかかる」➔ 可能形「お目にかかれる」；「しています」升級為「しております」。",
    accentHint: "「かか＼る [2]」變可能形重音後移一拍成「かかれ＼る [3]」；「らいしゅう [0]」平板。",
    breakdown: "会える ➔ お目にかかれる（謙讓＋可能）；しています ➔ しております",
    trap: "見面對象助詞用「社長に（お目にかかる）」，別把謙讓語套成尊敬語。"
  },
  {
    id: "n2-06",
    level: "N2",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "意向形＋としたところに（正要…時）",
    zh: "正想要出門的時候，宅配剛好送到了。",
    chunks: [
      { surface: "ちょうど", reading: "ちょうど" },
      { surface: "出かけようと", reading: "でかけよ＼うと" },
      { surface: "したところに", reading: "したところ＼に" },
      { surface: "宅配便が", reading: "たくはいびんが" },
      { surface: "届きました", reading: "とどきま＼した" }
    ],
    acceptedKanjiMap: { "出かけ": "でかけ", "所": "ところ", "宅配便": "たくはいびん", "届き": "とどき" },
    grammarHint: "「正打算做 A 那一刻發生 B」＝動詞意向形（出かけよう）＋としたところに。",
    accentHint: "意向形重音鐵則：一律落在「よ／お」前一拍：「でかけよ＼う [4]」！",
    breakdown: "出かける（平板 [0]）➔ 意向形「出かけよう」＋ としたところに",
    trap: "自動詞「届く（包裹送到）」別誤講成他動詞「❌ 宅配便が届けました」！"
  },
  {
    id: "n2-07",
    level: "N2",
    tags: ["verb", "accent"],
    categoryLabel: "動詞變化",
    grammarPoint: "複合動詞＆中頓形（～てしまい）",
    zh: "不小心忘記帶錢包，只好又折返回車站了。",
    chunks: [
      { surface: "うっかり", reading: "うっか＼り" },
      { surface: "財布を", reading: "さいふを" },
      { surface: "忘れてしまい", reading: "わすれてしまい" },
      { surface: "駅まで", reading: "え＼きまで" },
      { surface: "引き返しました", reading: "ひきかえしま＼した" }
    ],
    acceptedKanjiMap: { "財布": "さいふ", "忘れて": "わすれて", "駅": "えき", "引き返し": "ひきかえし" },
    grammarHint: "中段連接可用「ます形去ます（忘れてしまい、…）」比連續「て形」更有 N2 俐落感。",
    accentHint: "「さいふ [0]」、「わすれる [0]」、「しまう [0]」全是平板型，直到「え＼きまで [1]」才下墜！",
    breakdown: "忘れてしまう ➔ 中頓形「忘れてしまい」；複合動詞「引き返す（ひきか＼えす [3]）」",
    trap: "「財布（さいふ [0]）」常被唸成起伏型，跟著藍色高音軌平穩唱過去！"
  },
  {
    id: "n2-08",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～わけにはいかない（於情理不能…）",
    zh: "因為有重要會議，所以不能請假。",
    chunks: [
      { surface: "大事な", reading: "だいじ＼な" },
      { surface: "会議が", reading: "か＼いぎが" },
      { surface: "あるので", reading: "あ＼るので" },
      { surface: "休むわけには", reading: "やす＼むわけには" },
      { surface: "いきません", reading: "いきませ＼ん" }
    ],
    acceptedKanjiMap: { "大事": "だいじ", "会議": "かいぎ", "休む": "やすむ" },
    grammarHint: "「因社會常理／責任而不能…」＝動詞辭書形＋わけにはいかない（いきません）。",
    accentHint: "「やす＼む [2]」重音在「す」；「いきませ＼ん [4]」重音在「せ」。",
    breakdown: "休む（辭書形）＋ わけにはいきません（不能請假）",
    trap: "別忘了助詞「は」（わけにはいきません），如果變成「ないわけにはいかない」意思則是「不能不…（不得不）」。"
  },
  {
    id: "n2-09",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～どころか（別說…連…都）",
    zh: "忙到別說吃午飯了，連水都沒時間喝。",
    chunks: [
      { surface: "忙しくて", reading: "いそが＼しくて" },
      { surface: "昼ご飯どころか", reading: "ひるご＼はんどころか" },
      { surface: "水も", reading: "みずも" },
      { surface: "飲めませんでした", reading: "のめませ＼んでした" }
    ],
    acceptedKanjiMap: { "忙しくて": "いそがしくて", "昼ご飯": "ひるごはん", "水": "みず", "飲め": "のめ" },
    grammarHint: "「豈止／別說 A，甚至連 B 都…」＝名詞／普通體直接＋どころか（不加の／な）。",
    accentHint: "「いそがし＼い [4]」變て形重音前移成「いそが＼しくて [3]」；「みず [0]」平板！",
    breakdown: "昼ご飯（直接接）＋ どころか；飲む ➔ 可能否定「飲めませんでした」",
    trap: "「どころか」前面名詞直接接，不要多加「の」說成「❌ 昼ご飯のどころか」。"
  },
  {
    id: "n2-10",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～に違いない（主觀確信・一定）",
    zh: "如果是他的話，一定會考上的。",
    chunks: [
      { surface: "彼なら", reading: "か＼れなら" },
      { surface: "きっと", reading: "きっと" },
      { surface: "合格するに", reading: "ごうかくする＼に" },
      { surface: "違いありません", reading: "ちがいありませ＼ん" }
    ],
    acceptedKanjiMap: { "彼": "かれ", "合格": "ごうかく", "違い": "ちがい" },
    grammarHint: "強烈主觀確信「一定／肯定…」＝普通體直接＋に違いない／に違いありません（名詞・な形容詞直接接，不加だ）。",
    accentHint: "「ごうかく [0]」平板，「ちがいありませ＼ん」重音落在「せ」。",
    breakdown: "彼＋なら（如果是他）；合格する＋に違いありません",
    trap: "名詞與な形容詞接「に違いない」時不要加「だ」或「な」（如「犯人に違いない」）。"
  },
  {
    id: "n2-11",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～に伴って（伴隨著…）",
    zh: "伴隨著日圓貶值，進口商品的價格正在上漲。",
    chunks: [
      { surface: "円安に", reading: "えんやすに" },
      { surface: "伴って", reading: "ともな＼って" },
      { surface: "輸入品の", reading: "ゆにゅうひんの" },
      { surface: "価格が", reading: "かかくが" },
      { surface: "上がっています", reading: "あがっていま＼す" }
    ],
    acceptedKanjiMap: { "円安": "えんやす", "伴って": "ともなって", "輸入品": "ゆにゅうひん", "価格": "かかく", "上がって": "あがって" },
    grammarHint: "「伴隨 A 變化，B 也隨之變化」＝名詞／動詞辭書形＋に伴って（ともなって）。",
    accentHint: "「えんやす [0]」、「ゆにゅうひん [0]」、「かかく [0]」全為平板型，「ともな＼う [3]」重音在「な」！",
    breakdown: "円安＋に伴って；上がる（自動詞）➔ 上がっています",
    trap: "價格自己上漲要用自動詞「価格が上がっています」，別用他動詞「❌ 上げています」。"
  },
  {
    id: "n2-12",
    level: "N2",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "～かねる（難以做到・商務委婉拒絕）",
    zh: "非常抱歉，我們恐怕難以滿足您的要求。",
    chunks: [
      { surface: "申し訳", reading: "もうしわけ" },
      { surface: "ありませんが", reading: "ありませ＼んが" },
      { surface: "ご要望には", reading: "ごようぼうに＼は" },
      { surface: "お応え", reading: "おこたえ" },
      { surface: "しかねます", reading: "しかねま＼す" }
    ],
    acceptedKanjiMap: { "申し訳": "もうしわけ", "ご要望": "ごようぼう", "お応え": "おこたえ", "お答え": "おこたえ" },
    grammarHint: "商務委婉拒絕神句＝動詞ます形去ます＋かねます（答える ➔ お応えしかねます／分かりかねます）。",
    accentHint: "「もうしわけ [0]」、「おこたえ [0]」平板；「しかねま＼す」重音在「ま」！",
    breakdown: "申し訳ありませんが（道歉開場）；応える ➔ お応えしかねます（難以答應）",
    trap: "對客戶拒絕時用「～かねます」比「❌ できません（做不到）」禮貌十倍！"
  },
  {
    id: "n2-13",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～たものだ（懷念過去常做）",
    zh: "小時候我常常在這條河裡游泳呢。",
    chunks: [
      { surface: "子供の頃は", reading: "こどものこ＼ろは" },
      { surface: "よく", reading: "よ＼く" },
      { surface: "この川で", reading: "このかわ＼で" },
      { surface: "泳いだ", reading: "およ＼いだ" },
      { surface: "ものです", reading: "もの＼です" }
    ],
    acceptedKanjiMap: { "子供": "こども", "子ども": "こども", "頃": "ころ", "川": "かわ", "泳いだ": "およいだ" },
    grammarHint: "懷念過去經常做的事＝動詞**た形**＋ものだ／ものです（常搭配「よく」「昔は」）。",
    accentHint: "「およ＼ぐ [2]」➔「およ＼いだ [2]」重音守在「よ」；「かわ＼ [2]」尾高接「で」下降！",
    breakdown: "泳ぐ ➔ 泳いだ（た形）＋ ものです（懷舊感嘆）",
    trap: "表達懷舊只能接過去式「た形＋ものだ」，若接辭書形則是「理當如此／常識」。"
  },
  {
    id: "n2-14",
    level: "N2",
    tags: ["keigo"],
    categoryLabel: "敬語實戰",
    grammarPoint: "商務緩衝敬語：恐れ入りますが",
    zh: "不好意思打擾一下，請問可以再請教一次您的大名嗎？",
    chunks: [
      { surface: "恐れ入りますが", reading: "おそれいりま＼すが" },
      { surface: "もう一度", reading: "も＼ういちど" },
      { surface: "お名前を", reading: "おなまえを" },
      { surface: "お伺い", reading: "おうかがい" },
      { surface: "できますか", reading: "できま＼すか" }
    ],
    acceptedKanjiMap: { "恐れ入り": "おそれいり", "一度": "いちど", "お名前": "おなまえ", "お伺い": "おうかがい" },
    grammarHint: "比「すみませんが」更高級的商務開場緩衝語＝「恐れ入りますが」；「請教（聞く）」謙讓語＝「伺う」。",
    accentHint: "「おなまえ [0]」與「おうかがい [0]」全為平板型，語調極具禮貌專業感！",
    breakdown: "恐れ入りますが（緩衝敬語）；聞く ➔ お伺いできますか（能向您請教嗎）",
    trap: "接電話聽不清楚對方名字時，直接用這句比「❌ もう一度言ってください」高雅得多！"
  },
  {
    id: "n2-15",
    level: "N2",
    tags: ["grammar"],
    categoryLabel: "文法接續",
    grammarPoint: "～につけて（每當…就自然想起）",
    zh: "每當聽到這首歌，就會想起學生時代。",
    chunks: [
      { surface: "この曲を", reading: "このきょくを" },
      { surface: "聴くにつけて", reading: "きくにつ＼けて" },
      { surface: "学生時代を", reading: "がくせいじ＼だいを" },
      { surface: "思い出します", reading: "おもいだしま＼す" }
    ],
    acceptedKanjiMap: { "曲": "きょく", "聴く": "きく", "聞く": "きく", "学生時代": "がくせいじだい", "思い出し": "おもいだし" },
    grammarHint: "「每當看到／聽到…就自然湧起情感或回憶」＝動詞辭書形＋につけて（常接思い出す、感じる）。",
    accentHint: "「がくせいじ＼だい [5]」重音落在「じ」；「おもいだしま＼す」重音在「ま」。",
    breakdown: "聴く（辭書形）＋ につけて；思い出す（想起）",
    trap: "「～につけて」後面多接「自然產生的情感／回憶」，不能接意志性的計畫或命令。"
  }  ,
  {
    id: "n2-16",
    level: "N2",
    tags: ["verb"],
    categoryLabel: "動詞變化",
    grammarPoint: "サ變使役陷阱：させる（嚴禁さ入れ言葉）",
    zh: "這項企劃請務必讓我來負責。",
    chunks: [
      { surface: "この企画は", reading: "このきかくは" },
      { surface: "ぜひ", reading: "ぜ＼ひ" },
      { surface: "私に", reading: "わたしに" },
      { surface: "担当させて", reading: "たんとうさせて" },
      { surface: "ください", reading: "くださ＼い" }
    ],
    acceptedKanjiMap: { "企画": "きかく", "是非": "ぜひ", "私": "わたし", "担当": "たんとう" },
    grammarHint: "サ變動詞「～する」的使役形直接變「～させる」（担当する ➔ 担当させて），絕對不能多加一個「さ」！",
    accentHint: "「きかく [0]」、「わたし [0]」、「たんとうさせて [0]」連串平板型，只有「ぜ＼ひ [1]」頭高突顯決心！",
    breakdown: "担当する ➔ 担当させる（使役形）➔ 担当させてください（請求允許自己做）",
    trap: "日本母語者與考生最常犯的「さ入れ言葉」陷阱：千萬別講成「❌ 担当ささせてください」！"
  }
];
