;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_melp_daitai_v1"
  const FS_DB_NAME = "melp-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "melp-daitai-data.json"

  const TRIAGE_META = {
    urgent: { label: "至急・隔離対応", badgeClass: "badge-urgent", priority: 1 },
    priority: { label: "優先確認", badgeClass: "badge-priority", priority: 2 },
    normal: { label: "通常受付", badgeClass: "badge-normal", priority: 3 },
  }

  const STATUS_META = {
    waiting: { label: "受付済・待機中", badgeClass: "badge-waiting" },
    examining: { label: "診察中", badgeClass: "badge-examining" },
    done: { label: "診察済・転記完", badgeClass: "badge-done" },
  }

  const SYMPTOM_OPTIONS = [
    { key: "発熱", redFlag: true },
    { key: "胸痛・胸部圧迫感", redFlag: true },
    { key: "息苦しさ・呼吸苦", redFlag: true },
    { key: "激しい腹痛・嘔吐", redFlag: true },
    { key: "咳・痰", redFlag: false },
    { key: "咽頭痛（のどの痛み）", redFlag: false },
    { key: "鼻水・くしゃみ", redFlag: false },
    { key: "頭痛・めまい", redFlag: false },
    { key: "下痢・胃もたれ", redFlag: false },
    { key: "発疹・かゆみ", redFlag: false },
    { key: "関節痛・倦怠感", redFlag: false },
    { key: "定期処方・健診相談", redFlag: false },
  ]

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function createSampleTemplates() {
    return [
      {
        id: "tpl-fever",
        name: "発熱・感染症外来",
        department: "内科・発熱外来",
        estimatedMinutes: 3,
        active: true,
        triageRule: "37.5℃以上の発熱または48時間以内の感染者接触で隔離ブース案内",
        questions: [
          "いつから発熱・症状が始まりましたか",
          "最高体温と現在の体温（測定時刻）",
          "周囲（家族・職場・学校）にコロナ・インフルエンザ陽性者はいますか",
          "市販の抗原検査キットの使用結果",
          "解熱鎮痛剤の服用有無と時刻",
        ],
      },
      {
        id: "tpl-internal",
        name: "内科一般（初診）",
        department: "一般内科",
        estimatedMinutes: 4,
        active: true,
        triageRule: "胸痛・呼吸苦・意識朦朧がある場合は受付直後に看護師トリアージ",
        questions: [
          "本日もっとも気になる症状と発症時期",
          "症状の程度（安静時・労作時の変化）",
          "これまでの既往歴・手術歴",
          "現在服用中のお薬・お薬手帳の有無",
          "薬・食物アレルギーの有無",
        ],
      },
      {
        id: "tpl-lifestyle",
        name: "生活習慣病・定期再診",
        department: "一般内科",
        estimatedMinutes: 2,
        active: true,
        triageRule: "自宅血圧160/100以上または強いめまい・胸部症状がある場合は優先確認",
        questions: [
          "前回の受診から体調の変化はありますか",
          "直近の自宅血圧・血糖値の目安",
          "残薬の日数と処方希望日数",
          "副作用と思われる症状の有無",
        ],
      },
      {
        id: "tpl-pediatrics",
        name: "小児科（発熱・体調不良）",
        department: "小児科",
        estimatedMinutes: 4,
        active: true,
        triageRule: "水分摂取不可・ぐったりしている・生後3か月未満の発熱は最優先",
        questions: [
          "現在の体重（kg）と体温",
          "水分・食事の摂取状況と排尿回数",
          "けいれん歴や喘息の有無",
          "通園・通学先での流行状況",
        ],
      },
      {
        id: "tpl-gi",
        name: "胃腸・腹痛外来",
        department: "消化器内科",
        estimatedMinutes: 3,
        active: true,
        triageRule: "吐血・黒色便・耐えがたい激痛がある場合は至急対応",
        questions: [
          "痛む場所（みぞおち・右下腹部・全体など）",
          "直近24時間の食事内容と排便状況",
          "嘔吐・下痢の回数と血便の有無",
          "胃カメラ・大腸カメラの受診歴",
        ],
      },
      {
        id: "tpl-allergy",
        name: "アレルギー・花粉症外来",
        department: "アレルギー科",
        estimatedMinutes: 2,
        active: true,
        triageRule: "喉の腫れ・喘鳴・全身蕁麻疹（アナフィラキシー疑い）は至急対応",
        questions: [
          "主な症状（くしゃみ・鼻閉・目のかゆみ・皮膚症状）",
          "眠気の少ない薬や点鼻・点眼薬の希望",
          "過去に効果があった薬剤名",
          "希望する処方日数（30日/60日など）",
        ],
      },
    ]
  }

  function createSampleIntakes() {
    const today = todayIso()
    return [
      {
        id: "mp-101",
        receiptNo: "A-001",
        receivedAt: `${today} 09:05`,
        patientName: "高橋 健太",
        patientKana: "タカハシ ケンタ",
        age: 34,
        gender: "男性",
        visitType: "初診",
        phone: "090-0000-1101",
        templateId: "tpl-fever",
        templateName: "発熱・感染症外来",
        temperature: 38.6,
        triage: "urgent",
        status: "waiting",
        symptoms: ["発熱", "咽頭痛（のどの痛み）", "関節痛・倦怠感"],
        onset: "昨夜21時頃から悪寒と発熱",
        chiefComplaint:
          "昨夜から38.6℃の発熱とのどの強い痛み。同居の子どもが2日前にインフルエンザA型と診断。市販の解熱剤は今朝6時に1回服用。",
        history: "特記事項なし",
        medications: "市販カロナール相当（今朝6時）",
        allergies: "なし",
        pregnancyNote: "該当なし",
        extraNotes: "自家用車で来院、車内待機中。検査希望。",
      },
      {
        id: "mp-102",
        receiptNo: "A-002",
        receivedAt: `${today} 09:14`,
        patientName: "佐藤 美咲",
        patientKana: "サトウ ミサキ",
        age: 62,
        gender: "女性",
        visitType: "再診",
        phone: "090-0000-1102",
        templateId: "tpl-internal",
        templateName: "内科一般（初診）",
        temperature: 36.5,
        triage: "urgent",
        status: "examining",
        symptoms: ["胸痛・胸部圧迫感", "息苦しさ・呼吸苦"],
        onset: "今朝7時頃から階段昇降時に胸部圧迫感",
        chiefComplaint:
          "今朝ゴミ出しで階段を上った際、胸の真ん中が締め付けられる感覚が5分ほど続いた。現在は安静で軽快しているが軽い息苦しさが残る。",
        history: "高血圧症（5年前より通院中）、脂質異常症",
        medications: "アムロジピン5mg 朝1錠、ロスバスタチン2.5mg",
        allergies: "造影剤で軽度発疹歴あり",
        pregnancyNote: "該当なし",
        extraNotes: "心電図チェック優先。受付でバイタル測定済（BP 148/92, SpO2 97%）。",
      },
      {
        id: "mp-103",
        receiptNo: "A-003",
        receivedAt: `${today} 09:26`,
        patientName: "鈴木 陽菜",
        patientKana: "スズキ ヒナ",
        age: 6,
        gender: "女性",
        visitType: "初診",
        phone: "090-0000-1103",
        templateId: "tpl-pediatrics",
        templateName: "小児科（発熱・体調不良）",
        temperature: 37.9,
        triage: "priority",
        status: "waiting",
        symptoms: ["発熱", "咳・痰", "鼻水・くしゃみ"],
        onset: "昨日夕方から鼻水と咳、今朝37.9℃",
        chiefComplaint:
          "昨日から鼻水と湿った咳が続き、今朝微熱あり。体重19.5kg。水分はリンゴジュースを少しずつ飲めている。保育園でRSウイルスが数名発生。",
        history: "熱性けいれんなし、軽度アトピー性皮膚炎",
        medications: "なし",
        allergies: "ペニシリン系抗生剤で蕁麻疹",
        pregnancyNote: "該当なし",
        extraNotes: "抗生剤処方時はペニシリン系禁忌に注意。",
      },
      {
        id: "mp-104",
        receiptNo: "A-004",
        receivedAt: `${today} 09:38`,
        patientName: "田中 誠一",
        patientKana: "タナカ セイイチ",
        age: 51,
        gender: "男性",
        visitType: "再診",
        phone: "090-0000-1104",
        templateId: "tpl-lifestyle",
        templateName: "生活習慣病・定期再診",
        temperature: 36.4,
        triage: "normal",
        status: "done",
        symptoms: ["定期処方・健診相談"],
        onset: "定期受診（前回から1か月）",
        chiefComplaint:
          "高血圧の定期処方希望。自宅血圧は朝平均132/84mmHgで安定。自覚症状なし。残薬はあと4日分。60日処方を希望。",
        history: "高血圧症、痛風（コントロール良好）",
        medications: "オルメサルタン20mg、フェブキソスタット10mg",
        allergies: "なし",
        pregnancyNote: "該当なし",
        extraNotes: "次回採血予定。特定健診の結果表を持参。",
      },
      {
        id: "mp-105",
        receiptNo: "A-005",
        receivedAt: `${today} 09:50`,
        patientName: "伊藤 由美子",
        patientKana: "イトウ ユミコ",
        age: 29,
        gender: "女性",
        visitType: "初診",
        phone: "090-0000-1105",
        templateId: "tpl-gi",
        templateName: "胃腸・腹痛外来",
        temperature: 36.8,
        triage: "normal",
        status: "waiting",
        symptoms: ["下痢・胃もたれ"],
        onset: "昨夜の夕食後からみぞおちの鈍痛と軟便2回",
        chiefComplaint:
          "昨夜20時頃からみぞおち付近がシクシク痛み、軽い吐き気と軟便が2回。血便・嘔吐はなし。仕事が繁忙期でここ1週間睡眠不足。",
        history: "特記事項なし（胃カメラ歴なし）",
        medications: "なし",
        allergies: "甲殻類（エビで口腔内かゆみ）",
        pregnancyNote: "妊娠の可能性なし",
        extraNotes: "内服薬で様子を見たい希望。",
      },
      {
        id: "mp-106",
        receiptNo: "A-006",
        receivedAt: `${today} 10:02`,
        patientName: "渡辺 浩二",
        patientKana: "ワタナベ コウジ",
        age: 45,
        gender: "男性",
        visitType: "再診",
        phone: "090-0000-1106",
        templateId: "tpl-allergy",
        templateName: "アレルギー・花粉症外来",
        temperature: 36.3,
        triage: "normal",
        status: "done",
        symptoms: ["鼻水・くしゃみ", "発疹・かゆみ"],
        onset: "1週間前からくしゃみ・目のかゆみ悪化",
        chiefComplaint:
          "例年のスギ花粉症。車通勤のため眠気の出にくい内服薬（ビラノア等）と点眼薬・点鼻薬を60日分希望。",
        history: "アレルギー性鼻炎・結膜炎",
        medications: "なし",
        allergies: "スギ・ヒノキ花粉",
        pregnancyNote: "該当なし",
        extraNotes: "昨年と同じ処方で問題なければ希望。",
      },
    ]
  }

  function createEmptyDraft(templateId) {
    return {
      templateId: templateId || "tpl-fever",
      patientName: "",
      patientKana: "",
      age: "",
      gender: "女性",
      visitType: "初診",
      phone: "",
      temperature: "36.6",
      triageMode: "auto",
      manualTriage: "normal",
      symptoms: ["発熱"],
      onset: "",
      chiefComplaint: "",
      history: "",
      medications: "",
      allergies: "なし",
      pregnancyNote: "該当なし",
      extraNotes: "",
      summaryFormat: "soap",
    }
  }

  function createDefaultState() {
    return {
      activeTab: "inbox",
      intakes: createSampleIntakes(),
      templates: createSampleTemplates(),
      filters: {
        query: "",
        triage: "all",
        status: "all",
        templateId: "all",
      },
      draft: createEmptyDraft("tpl-fever"),
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        filters: { ...base.filters, ...(parsed.filters || {}) },
        draft: { ...base.draft, ...(parsed.draft || {}) },
        intakes: Array.isArray(parsed.intakes) ? parsed.intakes : base.intakes,
        templates: Array.isArray(parsed.templates) ? parsed.templates : base.templates,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for File System Access API
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) {
          db.createObjectStore(FS_STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToDb(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function deleteHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch {
      showToast("ブラウザ保存に失敗しました。容量をご確認ください。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
        showToast("PCフォルダへの自動書き込みに失敗しました。再接続してください。")
      }
    }
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) {
      renderStorageBar()
      return
    }
    try {
      const saved = await loadHandleFromDb()
      if (!saved) {
        renderStorageBar()
        return
      }
      dirHandle = saved
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        try {
          const fh = await dirHandle.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.intakes)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // File does not exist yet
        }
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
      folderNeedsReconnect = false
    }
    renderStorageBar()
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。手動で選択してください。")
      }
      document.body.removeChild(ta)
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function evaluateTriage(tempVal, symptoms) {
    const temp = parseFloat(tempVal)
    const list = Array.isArray(symptoms) ? symptoms : []
    const hasSevereRedFlag =
      list.includes("胸痛・胸部圧迫感") ||
      list.includes("息苦しさ・呼吸苦") ||
      list.includes("激しい腹痛・嘔吐")

    if (hasSevereRedFlag) {
      return {
        level: "urgent",
        reason: "レッドフラッグ症状（胸痛・呼吸苦・激しい腹痛等）あり。直ちに看護師確認を推奨。",
      }
    }
    if (!Number.isNaN(temp) && temp >= 38.0) {
      return {
        level: "urgent",
        reason: `高熱（${temp.toFixed(1)}℃）のため発熱・隔離動線での優先案内を推奨。`,
      }
    }
    if (!Number.isNaN(temp) && temp >= 37.5) {
      return {
        level: "priority",
        reason: `微熱〜発熱（${temp.toFixed(1)}℃）あり。感染対策ブース・優先確認を推奨。`,
      }
    }
    if (list.includes("発熱")) {
      return {
        level: "priority",
        reason: "発熱の申告あり。検温再確認と隔離要否の判断を推奨。",
      }
    }
    return {
      level: "normal",
      reason: "緊急レッドフラッグなし。通常受付順で診察案内可能です。",
    }
  }

  function getEffectiveDraftTriage(draft) {
    const auto = evaluateTriage(draft.temperature, draft.symptoms)
    if (draft.triageMode === "manual") {
      return {
        level: draft.manualTriage || "normal",
        reason: `手動指定（自動判定参考：${TRIAGE_META[auto.level].label}）`,
      }
    }
    return auto
  }

  function buildChartSummary(record, format) {
    const triageLabel = (TRIAGE_META[record.triage] && TRIAGE_META[record.triage].label) || "通常"
    const tempStr =
      record.temperature !== "" && record.temperature != null ? `${record.temperature}℃` : "未測定"
    const symStr =
      Array.isArray(record.symptoms) && record.symptoms.length > 0
        ? record.symptoms.join("・")
        : "選択なし"
    const ageStr = record.age !== "" && record.age != null ? `${record.age}歳` : "年齢未入力"
    const nameStr = record.patientName || "（氏名未入力）"
    const kanaStr = record.patientKana ? `（${record.patientKana}）` : ""

    if (format === "handoff") {
      return [
        `【受付申し送り｜${triageLabel}】`,
        `受付：${record.receiptNo || "新規"} / ${record.visitType || "初診"} / ${record.templateName || "一般問診"}`,
        `患者：${nameStr}${kanaStr} ${ageStr}・${record.gender || ""}`,
        `体温：${tempStr} / 主な症状：${symStr}`,
        `経過：${record.onset || "未記載"}`,
        `主訴：${record.chiefComplaint || "未記載"}`,
        `注意：アレルギー[${record.allergies || "なし"}] / 服薬[${record.medications || "なし"}]`,
        record.extraNotes ? `備考：${record.extraNotes}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    }

    if (format === "bullet") {
      return [
        `■ Web問診転記（${record.templateName || "一般問診"} / ${record.visitType || "初診"}）`,
        `・患者：${nameStr}${kanaStr}（${ageStr}・${record.gender || ""}）`,
        `・トリアージ：${triageLabel} / 体温：${tempStr}`,
        `・該当症状：${symStr}`,
        `・発症時期：${record.onset || "未記載"}`,
        `・詳細経過：${record.chiefComplaint || "未記載"}`,
        `・既往歴：${record.history || "特記なし"}`,
        `・内服薬：${record.medications || "なし"}`,
        `・アレルギー：${record.allergies || "なし"}`,
        `・妊娠/授乳：${record.pregnancyNote || "該当なし"}`,
        record.extraNotes ? `・受付メモ：${record.extraNotes}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    }

    // Default: SOAP format
    return [
      `【Web問診要約（SOAP転記用）】`,
      `# 受付区分：${record.visitType || "初診"} / ${record.templateName || "一般問診"} / トリアージ：${triageLabel}`,
      `# 患者：${nameStr}${kanaStr} ${ageStr} ${record.gender || ""}`,
      "",
      "[S] 主訴・経過",
      `  症状：${symStr}`,
      `  発症：${record.onset || "未記載"}`,
      `  詳細：${record.chiefComplaint || "未記載"}`,
      "",
      "[O] バイタル・背景情報",
      `  体温：${tempStr}`,
      `  既往歴：${record.history || "特記なし"}`,
      `  服薬中：${record.medications || "なし"}`,
      `  アレルギー：${record.allergies || "なし"}`,
      `  妊娠・授乳：${record.pregnancyNote || "該当なし"}`,
      "",
      "[A/P 確認メモ]",
      `  ${record.extraNotes || "診察時に症状経過およびバイタルを再確認。"}`,
    ].join("\n")
  }

  // Folder handlers
  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
      renderDataTab()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ連携に失敗しました。")
      }
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
        renderDataTab()
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await deleteHandleFromDb().catch(() => {})
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存は継続します）")
    renderStorageBar()
    renderDataTab()
  }

  // Render: Storage Bar
  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")

    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"

    let statusText = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) {
      statusText += `（最終保存 ${lastSavedAt}）`
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${statusText}</span>
        </div>
        <div class="btn-row">
          ${
            fsSupported
              ? folderConnected
                ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
                : folderNeedsReconnect
                  ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>
                     <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
              : `<span style="font-size:0.78rem;">※フォルダ自動保存はChrome/Edge対応</span>`
          }
        </div>
      </div>
    `

    const connectBtn = document.getElementById("btn-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const reconnectBtn = document.getElementById("btn-reconnect-folder")
    if (reconnectBtn) reconnectBtn.addEventListener("click", reconnectFolder)
    const disconnectBtn = document.getElementById("btn-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)
  }

  // Render: Tab 1 (Inbox & Triage)
  function renderInboxTab() {
    const panel = document.getElementById("tab-inbox")
    const totalCount = state.intakes.length
    const urgentCount = state.intakes.filter((i) => i.triage === "urgent").length
    const waitingCount = state.intakes.filter((i) => i.status === "waiting").length
    const doneCount = state.intakes.filter((i) => i.status === "done").length

    const q = (state.filters.query || "").trim().toLowerCase()
    const filtered = state.intakes
      .filter((item) => {
        if (state.filters.triage !== "all" && item.triage !== state.filters.triage) return false
        if (state.filters.status !== "all" && item.status !== state.filters.status) return false
        if (state.filters.templateId !== "all" && item.templateId !== state.filters.templateId) {
          return false
        }
        if (q) {
          const hay = [
            item.receiptNo,
            item.patientName,
            item.patientKana,
            item.chiefComplaint,
            item.templateName,
            (item.symptoms || []).join(" "),
            item.allergies,
          ]
            .join(" ")
            .toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        const pa = (TRIAGE_META[a.triage] && TRIAGE_META[a.triage].priority) || 9
        const pb = (TRIAGE_META[b.triage] && TRIAGE_META[b.triage].priority) || 9
        if (pa !== pb) return pa - pb
        return String(b.receivedAt || "").localeCompare(String(a.receivedAt || ""))
      })

    const tplOptions = state.templates
      .map(
        (t) =>
          `<option value="${escapeHtml(t.id)}" ${state.filters.templateId === t.id ? "selected" : ""}>${escapeHtml(t.name)}</option>`,
      )
      .join("")

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">本日の受付問診</div>
          <div class="kpi-value primary">${totalCount}件</div>
          <div class="kpi-sub">Web事前回答の合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">至急・隔離トリアージ</div>
          <div class="kpi-value danger">${urgentCount}件</div>
          <div class="kpi-sub">高熱・胸痛・呼吸苦など</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未診察（待機中）</div>
          <div class="kpi-value warning">${waitingCount}件</div>
          <div class="kpi-sub">受付済・呼び出し待ち</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">診察済・カルテ転記完</div>
          <div class="kpi-value success">${doneCount}件</div>
          <div class="kpi-sub">対応完了した問診</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">受付済みWeb問診一覧（緊急度トリアージ順）</h2>
            <p class="card-subtitle">至急・隔離ケースを上位に自動表示します。ワンクリックで電子カルテ用SOAP要約をコピーできます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-go-new-intake">＋ 新規問診を入力</button>
        </div>

        <div class="filter-bar">
          <input
            type="search"
            id="filter-query"
            class="form-input"
            placeholder="患者名・カナ・症状・主訴で検索..."
            value="${escapeHtml(state.filters.query)}"
          />
          <select id="filter-triage" class="form-select" aria-label="緊急度フィルタ">
            <option value="all" ${state.filters.triage === "all" ? "selected" : ""}>緊急度：すべて</option>
            <option value="urgent" ${state.filters.triage === "urgent" ? "selected" : ""}>至急・隔離対応</option>
            <option value="priority" ${state.filters.triage === "priority" ? "selected" : ""}>優先確認</option>
            <option value="normal" ${state.filters.triage === "normal" ? "selected" : ""}>通常受付</option>
          </select>
          <select id="filter-status" class="form-select" aria-label="ステータスフィルタ">
            <option value="all" ${state.filters.status === "all" ? "selected" : ""}>状態：すべて</option>
            <option value="waiting" ${state.filters.status === "waiting" ? "selected" : ""}>受付済・待機中</option>
            <option value="examining" ${state.filters.status === "examining" ? "selected" : ""}>診察中</option>
            <option value="done" ${state.filters.status === "done" ? "selected" : ""}>診察済・転記完</option>
          </select>
          <select id="filter-template" class="form-select" aria-label="テンプレートフィルタ">
            <option value="all" ${state.filters.templateId === "all" ? "selected" : ""}>問診種別：すべて</option>
            ${tplOptions}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する受付問診がありません</h3>
                <p>検索条件を変更するか、「新規問診を入力」から回答を追加してください。</p>
                <button type="button" class="btn btn-primary btn-sm" id="btn-empty-new-intake">新規問診を入力する</button>
              </div>`
            : `<div class="intake-list">
                ${filtered
                  .map((item) => {
                    const tMeta = TRIAGE_META[item.triage] || TRIAGE_META.normal
                    const sMeta = STATUS_META[item.status] || STATUS_META.waiting
                    const chips = (item.symptoms || [])
                      .map((sym) => {
                        const opt = SYMPTOM_OPTIONS.find((o) => o.key === sym)
                        const isFlag = opt && opt.redFlag
                        return `<span class="symptom-chip ${isFlag ? "flag" : ""}">${escapeHtml(sym)}</span>`
                      })
                      .join("")
                    return `
                      <article class="intake-item triage-${escapeHtml(item.triage)}" data-id="${escapeHtml(item.id)}">
                        <div class="intake-top">
                          <div class="intake-title-wrap">
                            <span class="badge ${tMeta.badgeClass}">${escapeHtml(tMeta.label)}</span>
                            <span class="badge ${sMeta.badgeClass}">${escapeHtml(sMeta.label)}</span>
                            <span class="badge badge-first">${escapeHtml(item.visitType)}</span>
                            <h3 class="patient-name">${escapeHtml(item.receiptNo)} ${escapeHtml(item.patientName)}</h3>
                            <span class="patient-kana">${escapeHtml(item.patientKana)}（${escapeHtml(item.age)}歳・${escapeHtml(item.gender)}）</span>
                          </div>
                          <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(item.receivedAt)}</span>
                        </div>

                        <div class="intake-meta">
                          <span>問診：<strong>${escapeHtml(item.templateName)}</strong></span>
                          <span>体温：<strong>${escapeHtml(item.temperature)}℃</strong></span>
                          <span>アレルギー：<strong>${escapeHtml(item.allergies || "なし")}</strong></span>
                          <span>服薬：<strong>${escapeHtml(item.medications || "なし")}</strong></span>
                        </div>

                        <div class="symptom-chips">${chips}</div>

                        <p class="intake-summary-line"><strong>主訴・経過：</strong>${escapeHtml(item.chiefComplaint)}</p>

                        <div class="intake-actions">
                          <div class="btn-row">
                            <label style="font-size:0.78rem;color:var(--text-muted);display:inline-flex;align-items:center;gap:6px;">
                              状態：
                              <select class="status-inline-select" data-action="status" data-id="${escapeHtml(item.id)}">
                                <option value="waiting" ${item.status === "waiting" ? "selected" : ""}>受付済・待機中</option>
                                <option value="examining" ${item.status === "examining" ? "selected" : ""}>診察中</option>
                                <option value="done" ${item.status === "done" ? "selected" : ""}>診察済・転記完</option>
                              </select>
                            </label>
                          </div>
                          <div class="btn-row">
                            <button type="button" class="btn btn-accent btn-sm" data-action="copy-soap" data-id="${escapeHtml(item.id)}">📋 カルテ用SOAPコピー</button>
                            <button type="button" class="btn btn-sm" data-action="detail" data-id="${escapeHtml(item.id)}">詳細・要約表示</button>
                            <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(item.id)}">削除</button>
                          </div>
                        </div>
                      </article>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-go-new-intake").addEventListener("click", () => {
      switchTab("intake")
    })
    const emptyBtn = document.getElementById("btn-empty-new-intake")
    if (emptyBtn) {
      emptyBtn.addEventListener("click", () => switchTab("intake"))
    }

    document.getElementById("filter-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderInboxTab()
    })
    document.getElementById("filter-triage").addEventListener("change", (e) => {
      state.filters.triage = e.target.value
      renderInboxTab()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderInboxTab()
    })
    document.getElementById("filter-template").addEventListener("change", (e) => {
      state.filters.templateId = e.target.value
      renderInboxTab()
    })

    panel.querySelectorAll('[data-action="status"]').forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-id")
        const target = state.intakes.find((i) => i.id === id)
        if (!target) return
        target.status = e.target.value
        persistState()
        renderInboxTab()
        showToast(`「${target.patientName}」様のステータスを更新しました`)
      })
    })

    panel.querySelectorAll('[data-action="copy-soap"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        const target = state.intakes.find((i) => i.id === id)
        if (!target) return
        copyToClipboard(
          buildChartSummary(target, "soap"),
          `「${target.patientName}」様のカルテ用SOAP要約をコピーしました`,
        )
      })
    })

    panel.querySelectorAll('[data-action="detail"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        const target = state.intakes.find((i) => i.id === id)
        if (target) openIntakeDetailModal(target)
      })
    })

    panel.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        const target = state.intakes.find((i) => i.id === id)
        if (!target) return
        if (!window.confirm(`「${target.patientName}」様の受付問診を削除しますか？`)) return
        state.intakes = state.intakes.filter((i) => i.id !== id)
        persistState()
        renderInboxTab()
        showToast("問診データを削除しました")
      })
    })
  }

  function openIntakeDetailModal(item) {
    const root = document.getElementById("modal-root")
    let fmt = "soap"

    const renderModal = () => {
      const summaryText = buildChartSummary(item, fmt)
      root.innerHTML = `
        <div class="modal-card">
          <div class="modal-header">
            <h3 class="modal-title">${escapeHtml(item.receiptNo)} ${escapeHtml(item.patientName)}（${escapeHtml(item.age)}歳・${escapeHtml(item.gender)}）</h3>
            <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
          </div>
          <div class="form-group">
            <div class="btn-row">
              <button type="button" class="btn btn-sm ${fmt === "soap" ? "btn-primary" : ""}" data-fmt="soap">SOAP形式</button>
              <button type="button" class="btn btn-sm ${fmt === "bullet" ? "btn-primary" : ""}" data-fmt="bullet">箇条書きカルテ</button>
              <button type="button" class="btn btn-sm ${fmt === "handoff" ? "btn-primary" : ""}" data-fmt="handoff">受付申し送り</button>
            </div>
          </div>
          <pre class="summary-box">${escapeHtml(summaryText)}</pre>
          <div class="btn-row" style="margin-top:14px;justify-content:flex-end;">
            <button type="button" class="btn btn-accent btn-sm" id="modal-copy-summary">テキストをコピー</button>
            <button type="button" class="btn btn-sm" id="modal-close-footer">閉じる</button>
          </div>
        </div>
      `

      root.querySelectorAll("[data-fmt]").forEach((b) => {
        b.addEventListener("click", () => {
          fmt = b.getAttribute("data-fmt")
          renderModal()
        })
      })
      document.getElementById("modal-copy-summary").addEventListener("click", () => {
        copyToClipboard(summaryText, "カルテ用要約テキストをコピーしました")
      })
      document.getElementById("modal-close-btn").addEventListener("click", closeModal)
      document.getElementById("modal-close-footer").addEventListener("click", closeModal)
    }

    root.classList.remove("hidden")
    renderModal()
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  // Render: Tab 2 (Intake Form + Live Chart Summary)
  function renderIntakeTab() {
    const panel = document.getElementById("tab-intake")
    const d = state.draft
    const selectedTpl =
      state.templates.find((t) => t.id === d.templateId) || state.templates[0] || null
    const triageEval = getEffectiveDraftTriage(d)
    const previewRecord = {
      ...d,
      receiptNo: `A-${String(state.intakes.length + 1).padStart(3, "0")}`,
      templateName: selectedTpl ? selectedTpl.name : "一般問診",
      triage: triageEval.level,
    }
    const summaryText = buildChartSummary(previewRecord, d.summaryFormat || "soap")

    const tplOptions = state.templates
      .filter((t) => t.active)
      .map(
        (t) =>
          `<option value="${escapeHtml(t.id)}" ${d.templateId === t.id ? "selected" : ""}>${escapeHtml(t.name)}（${escapeHtml(t.department)}）</option>`,
      )
      .join("")

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. Web問診入力フォーム</h2>
              <p class="card-subtitle">患者スマホ入力または受付代理入力を想定。入力と同時に右側のカルテ用要約が自動更新されます。</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="draft-template">問診テンプレート</label>
            <select id="draft-template" class="form-select">${tplOptions}</select>
            ${
              selectedTpl
                ? `<div class="form-hint">トリアージ目安：${escapeHtml(selectedTpl.triageRule)}</div>`
                : ""
            }
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="draft-name">患者氏名（必須）</label>
              <input type="text" id="draft-name" class="form-input" placeholder="例：山田 太郎" value="${escapeHtml(d.patientName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-kana">フリガナ</label>
              <input type="text" id="draft-kana" class="form-input" placeholder="例：ヤマダ タロウ" value="${escapeHtml(d.patientKana)}" />
            </div>
          </div>

          <div class="form-row-3">
            <div class="form-group">
              <label class="form-label" for="draft-age">年齢</label>
              <input type="number" id="draft-age" class="form-input" min="0" max="120" placeholder="例：38" value="${escapeHtml(d.age)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-gender">性別</label>
              <select id="draft-gender" class="form-select">
                <option value="女性" ${d.gender === "女性" ? "selected" : ""}>女性</option>
                <option value="男性" ${d.gender === "男性" ? "selected" : ""}>男性</option>
                <option value="その他・未回答" ${d.gender === "その他・未回答" ? "selected" : ""}>その他・未回答</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-visit-type">区分</label>
              <select id="draft-visit-type" class="form-select">
                <option value="初診" ${d.visitType === "初診" ? "selected" : ""}>初診</option>
                <option value="再診" ${d.visitType === "再診" ? "selected" : ""}>再診</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="draft-temp">体温（℃）</label>
              <input type="number" id="draft-temp" class="form-input" step="0.1" min="34.0" max="42.5" value="${escapeHtml(d.temperature)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-triage-mode">緊急度トリアージ判定</label>
              <select id="draft-triage-mode" class="form-select">
                <option value="auto" ${d.triageMode === "auto" ? "selected" : ""}>自動判定（体温・レッドフラッグ連動）</option>
                <option value="manual" ${d.triageMode === "manual" ? "selected" : ""}>手動指定</option>
              </select>
            </div>
          </div>

          ${
            d.triageMode === "manual"
              ? `<div class="form-group">
                  <label class="form-label" for="draft-manual-triage">手動トリアージ区分</label>
                  <select id="draft-manual-triage" class="form-select">
                    <option value="urgent" ${d.manualTriage === "urgent" ? "selected" : ""}>至急・隔離対応</option>
                    <option value="priority" ${d.manualTriage === "priority" ? "selected" : ""}>優先確認</option>
                    <option value="normal" ${d.manualTriage === "normal" ? "selected" : ""}>通常受付</option>
                  </select>
                </div>`
              : ""
          }

          <div class="form-group">
            <label class="form-label">当てはまる症状（複数選択可・赤枠はレッドフラッグ）</label>
            <div class="check-grid">
              ${SYMPTOM_OPTIONS.map((opt) => {
                const checked = Array.isArray(d.symptoms) && d.symptoms.includes(opt.key)
                return `
                  <label class="check-card ${checked ? "checked" : ""} ${opt.redFlag ? "is-redflag" : ""}">
                    <input type="checkbox" class="draft-symptom-cb" value="${escapeHtml(opt.key)}" ${checked ? "checked" : ""} />
                    <span>${escapeHtml(opt.key)}</span>
                  </label>
                `
              }).join("")}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="draft-onset">発症時期・いつから</label>
            <input type="text" id="draft-onset" class="form-input" placeholder="例：昨日の夕方頃から" value="${escapeHtml(d.onset)}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="draft-complaint">主訴・具体的な経過（必須）</label>
            <textarea id="draft-complaint" class="form-textarea" placeholder="例：38.2℃の発熱と咳が続いている。市販薬を昨夜服用。">${escapeHtml(d.chiefComplaint)}</textarea>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="draft-history">既往歴・持病</label>
              <input type="text" id="draft-history" class="form-input" placeholder="例：高血圧、喘息など" value="${escapeHtml(d.history)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-meds">現在服用中の薬</label>
              <input type="text" id="draft-meds" class="form-input" placeholder="例：アムロジピン5mg" value="${escapeHtml(d.medications)}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="draft-allergies">アレルギー（薬・食物）</label>
              <input type="text" id="draft-allergies" class="form-input" placeholder="例：なし / ペニシリン系" value="${escapeHtml(d.allergies)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-pregnancy">妊娠・授乳の可能性</label>
              <select id="draft-pregnancy" class="form-select">
                <option value="該当なし" ${d.pregnancyNote === "該当なし" ? "selected" : ""}>該当なし</option>
                <option value="妊娠中" ${d.pregnancyNote === "妊娠中" ? "selected" : ""}>妊娠中</option>
                <option value="妊娠の可能性あり" ${d.pregnancyNote === "妊娠の可能性あり" ? "selected" : ""}>妊娠の可能性あり</option>
                <option value="授乳中" ${d.pregnancyNote === "授乳中" ? "selected" : ""}>授乳中</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="draft-extra">受付メモ・申し送り</label>
            <input type="text" id="draft-extra" class="form-input" placeholder="例：車内待機中、お薬手帳持参" value="${escapeHtml(d.extraNotes)}" />
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-submit-intake">受付問診一覧へ登録する</button>
            <button type="button" class="btn" id="btn-clear-draft">入力をクリア</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">2. カルテ用要約テキスト（自動生成）</h2>
              <p class="card-subtitle">電子カルテへそのまま貼り付けできる形式でリアルタイム生成します。</p>
            </div>
          </div>

          <div class="triage-alert-box ${escapeHtml(triageEval.level)}">
            <strong>トリアージ判定：${escapeHtml(TRIAGE_META[triageEval.level].label)}</strong><br />
            ${escapeHtml(triageEval.reason)}
          </div>

          <div class="summary-toolbar">
            <div class="btn-row">
              <button type="button" class="btn btn-sm ${d.summaryFormat === "soap" ? "btn-primary" : ""}" data-draft-fmt="soap">SOAP形式</button>
              <button type="button" class="btn btn-sm ${d.summaryFormat === "bullet" ? "btn-primary" : ""}" data-draft-fmt="bullet">箇条書き</button>
              <button type="button" class="btn btn-sm ${d.summaryFormat === "handoff" ? "btn-primary" : ""}" data-draft-fmt="handoff">受付申し送り</button>
            </div>
            <button type="button" class="btn btn-accent btn-sm" id="btn-copy-draft-summary">📋 要約をコピー</button>
          </div>

          <pre class="summary-box" id="draft-summary-preview">${escapeHtml(summaryText)}</pre>

          ${
            selectedTpl
              ? `<div class="form-group" style="margin-top:14px;margin-bottom:0;">
                  <div class="form-label">選択中テンプレートの確認設問（${escapeHtml(selectedTpl.name)}）</div>
                  <ol class="question-list">
                    ${selectedTpl.questions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}
                  </ol>
                </div>`
              : ""
          }
        </div>
      </div>
    `

    const updatePreviewOnly = () => {
      const evalRes = getEffectiveDraftTriage(state.draft)
      const tpl = state.templates.find((t) => t.id === state.draft.templateId)
      const rec = {
        ...state.draft,
        receiptNo: `A-${String(state.intakes.length + 1).padStart(3, "0")}`,
        templateName: tpl ? tpl.name : "一般問診",
        triage: evalRes.level,
      }
      const pre = document.getElementById("draft-summary-preview")
      if (pre) pre.textContent = buildChartSummary(rec, state.draft.summaryFormat || "soap")
      const alertBox = panel.querySelector(".triage-alert-box")
      if (alertBox) {
        alertBox.className = `triage-alert-box ${evalRes.level}`
        alertBox.innerHTML = `<strong>トリアージ判定：${escapeHtml(TRIAGE_META[evalRes.level].label)}</strong><br />${escapeHtml(evalRes.reason)}`
      }
      persistState()
    }

    const bindInput = (id, key) => {
      const el = document.getElementById(id)
      if (!el) return
      el.addEventListener("input", (e) => {
        state.draft[key] = e.target.value
        updatePreviewOnly()
      })
    }

    bindInput("draft-name", "patientName")
    bindInput("draft-kana", "patientKana")
    bindInput("draft-age", "age")
    bindInput("draft-temp", "temperature")
    bindInput("draft-onset", "onset")
    bindInput("draft-complaint", "chiefComplaint")
    bindInput("draft-history", "history")
    bindInput("draft-meds", "medications")
    bindInput("draft-allergies", "allergies")
    bindInput("draft-extra", "extraNotes")

    document.getElementById("draft-template").addEventListener("change", (e) => {
      state.draft.templateId = e.target.value
      persistState()
      renderIntakeTab()
    })
    document.getElementById("draft-gender").addEventListener("change", (e) => {
      state.draft.gender = e.target.value
      updatePreviewOnly()
    })
    document.getElementById("draft-visit-type").addEventListener("change", (e) => {
      state.draft.visitType = e.target.value
      updatePreviewOnly()
    })
    document.getElementById("draft-pregnancy").addEventListener("change", (e) => {
      state.draft.pregnancyNote = e.target.value
      updatePreviewOnly()
    })
    document.getElementById("draft-triage-mode").addEventListener("change", (e) => {
      state.draft.triageMode = e.target.value
      persistState()
      renderIntakeTab()
    })
    const manualSel = document.getElementById("draft-manual-triage")
    if (manualSel) {
      manualSel.addEventListener("change", (e) => {
        state.draft.manualTriage = e.target.value
        updatePreviewOnly()
      })
    }

    panel.querySelectorAll(".draft-symptom-cb").forEach((cb) => {
      cb.addEventListener("change", () => {
        const checked = Array.from(panel.querySelectorAll(".draft-symptom-cb:checked")).map(
          (el) => el.value,
        )
        state.draft.symptoms = checked
        cb.closest(".check-card").classList.toggle("checked", cb.checked)
        updatePreviewOnly()
      })
    })

    panel.querySelectorAll("[data-draft-fmt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.draft.summaryFormat = btn.getAttribute("data-draft-fmt")
        persistState()
        renderIntakeTab()
      })
    })

    document.getElementById("btn-copy-draft-summary").addEventListener("click", () => {
      const pre = document.getElementById("draft-summary-preview")
      copyToClipboard(pre ? pre.textContent : "", "カルテ用要約テキストをコピーしました")
    })

    document.getElementById("btn-clear-draft").addEventListener("click", () => {
      state.draft = createEmptyDraft(state.draft.templateId)
      persistState()
      renderIntakeTab()
      showToast("入力フォームをクリアしました")
    })

    document.getElementById("btn-submit-intake").addEventListener("click", () => {
      if (!state.draft.patientName.trim()) {
        showToast("患者氏名を入力してください")
        return
      }
      if (!state.draft.chiefComplaint.trim()) {
        showToast("主訴・具体的な経過を入力してください")
        return
      }
      const tpl = state.templates.find((t) => t.id === state.draft.templateId)
      const evalRes = getEffectiveDraftTriage(state.draft)
      const nowTime = new Date().toLocaleTimeString("ja-JP", {
        hour: "2-digit",
        minute: "2-digit",
      })
      const nextNum = state.intakes.length + 1
      const newRecord = {
        id: `mp-${Date.now()}`,
        receiptNo: `A-${String(nextNum).padStart(3, "0")}`,
        receivedAt: `${todayIso()} ${nowTime}`,
        patientName: state.draft.patientName.trim(),
        patientKana: state.draft.patientKana.trim(),
        age: state.draft.age ? Number(state.draft.age) : "",
        gender: state.draft.gender,
        visitType: state.draft.visitType,
        phone: state.draft.phone || "",
        templateId: state.draft.templateId,
        templateName: tpl ? tpl.name : "一般問診",
        temperature: state.draft.temperature ? Number(state.draft.temperature) : 36.5,
        triage: evalRes.level,
        status: "waiting",
        symptoms: Array.isArray(state.draft.symptoms) ? [...state.draft.symptoms] : [],
        onset: state.draft.onset.trim(),
        chiefComplaint: state.draft.chiefComplaint.trim(),
        history: state.draft.history.trim() || "特記事項なし",
        medications: state.draft.medications.trim() || "なし",
        allergies: state.draft.allergies.trim() || "なし",
        pregnancyNote: state.draft.pregnancyNote,
        extraNotes: state.draft.extraNotes.trim(),
      }
      state.intakes.unshift(newRecord)
      state.draft = createEmptyDraft(state.draft.templateId)
      persistState()
      showToast(`「${newRecord.patientName}」様の問診を受付登録しました`)
      switchTab("inbox")
    })
  }

  // Render: Tab 3 (Template Manager)
  function renderTemplatesTab() {
    const panel = document.getElementById("tab-templates")
    const activeCount = state.templates.filter((t) => t.active).length

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">問診テンプレート管理（${state.templates.length}件・公開中 ${activeCount}件）</h2>
            <p class="card-subtitle">診療科や症状ごとの問診セット・トリアージ基準を自由にカスタマイズできます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-template">＋ テンプレートを追加</button>
        </div>

        ${
          state.templates.length === 0
            ? `<div class="empty-state">
                <h3>テンプレートが登録されていません</h3>
                <p>「テンプレートを追加」から新規作成してください。</p>
              </div>`
            : `<div class="template-grid">
                ${state.templates
                  .map(
                    (tpl) => `
                  <article class="template-card ${tpl.active ? "" : "is-inactive"}">
                    <div class="intake-top">
                      <div>
                        <h3 class="patient-name">${escapeHtml(tpl.name)}</h3>
                        <div class="patient-kana">${escapeHtml(tpl.department)} / 目安 ${escapeHtml(tpl.estimatedMinutes)}分</div>
                      </div>
                      <span class="badge ${tpl.active ? "badge-done" : "badge-waiting"}">${tpl.active ? "公開中" : "停止中"}</span>
                    </div>
                    <div class="intake-summary-line">
                      <strong>トリアージ基準：</strong>${escapeHtml(tpl.triageRule)}
                    </div>
                    <div>
                      <div style="font-size:0.78rem;font-weight:700;margin-bottom:4px;">設定設問（${tpl.questions.length}項目）</div>
                      <ol class="question-list">
                        ${tpl.questions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}
                      </ol>
                    </div>
                    <div class="btn-row" style="margin-top:auto;">
                      <button type="button" class="btn btn-primary btn-sm" data-tpl-use="${escapeHtml(tpl.id)}">この問診を入力</button>
                      <button type="button" class="btn btn-sm" data-tpl-edit="${escapeHtml(tpl.id)}">編集</button>
                      <button type="button" class="btn btn-sm" data-tpl-toggle="${escapeHtml(tpl.id)}">${tpl.active ? "停止する" : "公開する"}</button>
                      <button type="button" class="btn btn-danger btn-sm" data-tpl-del="${escapeHtml(tpl.id)}">削除</button>
                    </div>
                  </article>
                `,
                  )
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-template").addEventListener("click", () => {
      openTemplateModal(null)
    })

    panel.querySelectorAll("[data-tpl-use]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tpl-use")
        const target = state.templates.find((t) => t.id === id)
        if (!target) return
        if (!target.active) {
          target.active = true
        }
        state.draft.templateId = id
        persistState()
        switchTab("intake")
      })
    })

    panel.querySelectorAll("[data-tpl-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tpl-edit")
        const target = state.templates.find((t) => t.id === id)
        if (target) openTemplateModal(target)
      })
    })

    panel.querySelectorAll("[data-tpl-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tpl-toggle")
        const target = state.templates.find((t) => t.id === id)
        if (!target) return
        target.active = !target.active
        persistState()
        renderTemplatesTab()
        showToast(`「${target.name}」を${target.active ? "公開" : "停止"}に変更しました`)
      })
    })

    panel.querySelectorAll("[data-tpl-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tpl-del")
        const target = state.templates.find((t) => t.id === id)
        if (!target) return
        if (!window.confirm(`テンプレート「${target.name}」を削除しますか？`)) return
        state.templates = state.templates.filter((t) => t.id !== id)
        persistState()
        renderTemplatesTab()
        showToast("テンプレートを削除しました")
      })
    })
  }

  function openTemplateModal(existing) {
    const root = document.getElementById("modal-root")
    const isEdit = Boolean(existing)
    const tpl = existing || {
      id: "",
      name: "",
      department: "一般内科",
      estimatedMinutes: 3,
      active: true,
      triageRule: "",
      questions: ["症状が始まった時期", "現在もっともつらい症状", "服薬中のお薬・アレルギー"],
    }

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? "問診テンプレートを編集" : "問診テンプレートを新規作成"}</h3>
          <button type="button" class="modal-close" id="tpl-modal-close" aria-label="閉じる">×</button>
        </div>
        <div class="form-group">
          <label class="form-label" for="tpl-name">テンプレート名（必須）</label>
          <input type="text" id="tpl-name" class="form-input" placeholder="例：整形外科（腰痛・関節痛）" value="${escapeHtml(tpl.name)}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="tpl-dept">対象診療科</label>
            <input type="text" id="tpl-dept" class="form-input" value="${escapeHtml(tpl.department)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="tpl-min">想定回答時間（分）</label>
            <input type="number" id="tpl-min" class="form-input" min="1" max="30" value="${escapeHtml(tpl.estimatedMinutes)}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="tpl-rule">トリアージ判断メモ</label>
          <input type="text" id="tpl-rule" class="form-input" placeholder="例：強いしびれ・歩行困難がある場合は優先案内" value="${escapeHtml(tpl.triageRule)}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="tpl-questions">設問項目（1行に1項目）</label>
          <textarea id="tpl-questions" class="form-textarea" style="min-height:120px;">${escapeHtml((tpl.questions || []).join("\n"))}</textarea>
        </div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn btn-sm" id="tpl-modal-cancel">キャンセル</button>
          <button type="button" class="btn btn-primary btn-sm" id="tpl-modal-save">保存する</button>
        </div>
      </div>
    `
    root.classList.remove("hidden")

    document.getElementById("tpl-modal-close").addEventListener("click", closeModal)
    document.getElementById("tpl-modal-cancel").addEventListener("click", closeModal)
    document.getElementById("tpl-modal-save").addEventListener("click", () => {
      const name = document.getElementById("tpl-name").value.trim()
      if (!name) {
        showToast("テンプレート名を入力してください")
        return
      }
      const department = document.getElementById("tpl-dept").value.trim() || "一般内科"
      const estimatedMinutes = Math.max(1, Number(document.getElementById("tpl-min").value) || 3)
      const triageRule = document.getElementById("tpl-rule").value.trim() || "通常受付基準を適用"
      const questions = document
        .getElementById("tpl-questions")
        .value.split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)

      if (isEdit) {
        existing.name = name
        existing.department = department
        existing.estimatedMinutes = estimatedMinutes
        existing.triageRule = triageRule
        existing.questions = questions
      } else {
        state.templates.push({
          id: `tpl-${Date.now()}`,
          name,
          department,
          estimatedMinutes,
          active: true,
          triageRule,
          questions,
        })
      }
      persistState()
      closeModal()
      renderTemplatesTab()
      showToast(`テンプレート「${name}」を保存しました`)
    })
  }

  // Render: Tab 4 (Data Management)
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザではブラウザ内保存（localStorage）が使われます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" id="data-save-now">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" id="data-disconnect-folder">連携を解除</button>` : ""}
            `
                : `<span class="form-hint">現在のブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">
            受付済みWeb問診の全件を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">問診一覧CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            受付問診・問診テンプレート・入力下書きをまとめてJSON形式で保存・復元できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            クリニック向けのサンプル問診6件とテンプレート6件を復元するか、受付問診を0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件を復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">受付問診を0件に初期化</button>
          </div>
        </div>
      </div>
    `

    const dConnect = document.getElementById("data-connect-folder")
    if (dConnect) dConnect.addEventListener("click", connectFolder)
    const dReconnect = document.getElementById("data-reconnect-folder")
    if (dReconnect) dReconnect.addEventListener("click", reconnectFolder)
    const dDisconnect = document.getElementById("data-disconnect-folder")
    if (dDisconnect) dDisconnect.addEventListener("click", disconnectFolder)
    const dSaveNow = document.getElementById("data-save-now")
    if (dSaveNow) {
      dSaveNow.addEventListener("click", async () => {
        await persistState()
        showToast("PCフォルダへ最新データを保存しました")
      })
    }

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "受付番号",
        "受付日時",
        "患者氏名",
        "フリガナ",
        "年齢",
        "性別",
        "初診/再診",
        "問診テンプレート",
        "体温",
        "トリアージ",
        "ステータス",
        "選択症状",
        "発症時期",
        "主訴・経過",
        "既往歴",
        "服薬中",
        "アレルギー",
        "妊娠・授乳",
        "受付メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.intakes.map((i) => [
        i.receiptNo,
        i.receivedAt,
        i.patientName,
        i.patientKana,
        i.age,
        i.gender,
        i.visitType,
        i.templateName,
        i.temperature,
        (TRIAGE_META[i.triage] && TRIAGE_META[i.triage].label) || i.triage,
        (STATUS_META[i.status] && STATUS_META[i.status].label) || i.status,
        (i.symptoms || []).join("・"),
        i.onset,
        i.chiefComplaint,
        i.history,
        i.medications,
        i.allergies,
        i.pregnancyNote,
        i.extraNotes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`melp-daitai-intakes-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("問診一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(
        `melp-daitai-backup-${stamp}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!parsed || !Array.isArray(parsed.intakes)) {
          showToast("有効なバックアップJSONではありません。")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在の問診データとテンプレートをサンプル6件で上書き復元しますか？")) {
        return
      }
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm("受付済みの全問診データを0件に初期化しますか？この操作は元に戻せません。")
      ) {
        return
      }
      state.intakes = []
      persistState()
      renderAll()
      showToast("受付問診データを0件に初期化しました")
    })
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    if (tabName === "inbox") renderInboxTab()
    if (tabName === "intake") renderIntakeTab()
    if (tabName === "templates") renderTemplatesTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderInboxTab()
    renderIntakeTab()
    renderTemplatesTab()
    renderDataTab()
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  document.getElementById("modal-root").addEventListener("click", (e) => {
    if (e.target.id === "modal-root") closeModal()
  })

  renderAll()
  initFolderHandle()
})()
