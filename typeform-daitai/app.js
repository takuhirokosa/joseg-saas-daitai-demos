;(() => {
  "use strict"

  const STORAGE_KEY = "typeform_daitai_demo_v1"
  const FS_DB_NAME = "typeform_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "save_dir_handle"
  const FS_DATA_FILENAME = "typeform-daitai-data.json"

  const CATEGORY_OPTIONS = ["診断", "アンケート", "リード獲得", "申込"]
  const STATUS_OPTIONS = ["公開中", "下書き", "終了"]

  function createSeedState() {
    return {
      forms: [
        {
          id: "FRM-101",
          name: "DX・業務自動化レベル診断（1分チェック）",
          category: "診断",
          status: "公開中",
          welcomeHeading: "4つの質問に答えるだけで、今すぐ自動化すべき業務がわかります",
          questionsText: [
            "現在もっとも手作業の負担が大きい業務はどれですか？|顧客対応・問い合わせ,請求書・経理処理,週次・月次の集計レポート,SNS・メルマガ運用",
            "チームや店舗の人数規模を教えてください|1人（個人事業）,2〜5名,6〜20名,21名以上",
            "現在よく使っているツールに最も近いものは？|スプレッドシート中心,LINE・メール中心,SaaSを複数併用,紙・Excelが中心",
            "今後3ヶ月以内に改善したい目標は？|作業時間を週5時間以上削減,問い合わせ対応の漏れ防止,外注・ツール費のコスト削減",
          ].join("\n"),
          completionMessage:
            "診断が完了しました！回答内容をもとに、優先度の高い自動化ステップをご案内します。",
          completionRate: 84,
          updatedAt: "2026-04-14 16:20",
        },
        {
          id: "FRM-102",
          name: "セミナー参加後アンケート（満足度＆次回テーマ）",
          category: "アンケート",
          status: "公開中",
          welcomeHeading: "本日のオンライン勉強会はいかがでしたか？（所要時間：約30秒）",
          questionsText: [
            "本日のセミナー全体の満足度を教えてください|大変満足,満足,普通,やや不満",
            "特に参考になったパートはどれですか？|AI活用デモの実演,コスト削減の比較事例,質疑応答コーナー,配布テンプレートの解説",
            "次回のテーマで興味があるものを教えてください|顧客管理アプリの自作,予約・受付フォームの自動化,社内マニュアル検索AI,LP・ブログ記事の制作効率化",
            "講師へのメッセージや改善要望があれば自由にご記入ください|",
          ].join("\n"),
          completionMessage:
            "アンケートへのご協力ありがとうございました！特典資料のダウンロード案内をお送りします。",
          completionRate: 91,
          updatedAt: "2026-04-15 09:10",
        },
        {
          id: "FRM-103",
          name: "無料個別相談・導入ヒアリングフォーム",
          category: "リード獲得",
          status: "公開中",
          welcomeHeading: "ご相談内容に合わせて最適な代替ツール案をご用意します",
          questionsText: [
            "現在見直しを検討中のツールカテゴリは？|フォーム・アンケート（Typeform等）,予約・日程調整ツール,顧客管理・CRM,チャットボット・FAQ",
            "毎月のSaaS利用料の目安を教えてください|1万円未満,1万〜3万円,3万〜10万円,10万円以上",
            "導入・移行を希望するタイミングは？|今すぐ進めたい,1〜3ヶ月以内,半年以内,まずは情報収集のみ",
            "ご希望の連絡方法をお選びください|メール,オンライン面談（30分）,チャットツール",
          ].join("\n"),
          completionMessage:
            "ヒアリングへのご回答ありがとうございます。2営業日以内に担当よりご連絡いたします。",
          completionRate: 76,
          updatedAt: "2026-04-12 18:45",
        },
        {
          id: "FRM-104",
          name: "新機能β版モニター参加申込フォーム",
          category: "申込",
          status: "下書き",
          welcomeHeading: "新テンプレート＆集計ボードβ版の先行モニターを募集しています",
          questionsText: [
            "参加を希望するモニター枠を選んでください|個人・フリーランス枠,法人チーム枠,制作パートナー枠",
            "主に利用する端末環境を教えてください|PC（Chrome / Edge）,PC（Safari）,スマートフォン中心",
            "モニター期間中に試してみたい用途をご記入ください|",
          ].join("\n"),
          completionMessage:
            "モニター申込を受け付けました！選考結果はメールにて順次ご案内いたします。",
          completionRate: 68,
          updatedAt: "2026-04-10 11:30",
        },
      ],
      templates: [
        {
          id: "TPL-01",
          name: "BtoBリード獲得・課題ヒアリング基本セット",
          useCase: "リード獲得・初回商談前ヒアリング",
          questionsText: [
            "現在もっとも解決したい課題は？|新規リード獲得,業務工数の削減,ツール費用の圧縮,属人化の解消",
            "導入検討の時期を教えてください|すぐ検討したい,3ヶ月以内,半年以内,情報収集中",
            "ご予算感の目安を教えてください|月額1万円未満,月額1〜5万円,初期買い切り希望,未定",
          ].join("\n"),
        },
        {
          id: "TPL-02",
          name: "イベント・ウェビナー満足度調査テンプレート",
          useCase: "アンケート・開催後フォロー",
          questionsText: [
            "本日の満足度を教えてください|大変満足,満足,普通,改善してほしい",
            "内容の難易度はいかがでしたか？|ちょうどよかった,少し易しかった,少し難しかった",
            "ご感想や次回取り上げてほしいテーマをご記入ください|",
          ].join("\n"),
        },
        {
          id: "TPL-03",
          name: "3問クイック診断・タイプ判定テンプレート",
          useCase: "診断・メルマガ登録導線",
          questionsText: [
            "現在の運用フェーズに最も近いものは？|これから立ち上げ,手動運用で限界,ツール乗り換え検討中",
            "一番重視するポイントは？|導入のスピード,月額コストの安さ,カスタマイズの自由度",
            "理想のゴールを1つ選んでください|完全自動化したい,チームで共有したい,外注費を減らしたい",
          ].join("\n"),
        },
      ],
      responses: [
        {
          id: "RES-501",
          formId: "FRM-101",
          formName: "DX・業務自動化レベル診断（1分チェック）",
          submittedAt: "2026-04-15 10:24",
          summary: [
            "Q1. 現在もっとも手作業の負担が大きい業務はどれですか？ → 請求書・経理処理",
            "Q2. チームや店舗の人数規模を教えてください → 2〜5名",
            "Q3. 現在よく使っているツールに最も近いものは？ → スプレッドシート中心",
            "Q4. 今後3ヶ月以内に改善したい目標は？ → 作業時間を週5時間以上削減",
          ].join("\n"),
        },
        {
          id: "RES-502",
          formId: "FRM-101",
          formName: "DX・業務自動化レベル診断（1分チェック）",
          submittedAt: "2026-04-15 11:05",
          summary: [
            "Q1. 現在もっとも手作業の負担が大きい業務はどれですか？ → 顧客対応・問い合わせ",
            "Q2. チームや店舗の人数規模を教えてください → 1人（個人事業）",
            "Q3. 現在よく使っているツールに最も近いものは？ → LINE・メール中心",
            "Q4. 今後3ヶ月以内に改善したい目標は？ → 問い合わせ対応の漏れ防止",
          ].join("\n"),
        },
        {
          id: "RES-503",
          formId: "FRM-102",
          formName: "セミナー参加後アンケート（満足度＆次回テーマ）",
          submittedAt: "2026-04-15 14:12",
          summary: [
            "Q1. 本日のセミナー全体の満足度を教えてください → 大変満足",
            "Q2. 特に参考になったパートはどれですか？ → AI活用デモの実演",
            "Q3. 次回のテーマで興味があるものを教えてください → 予約・受付フォームの自動化",
            "Q4. 講師へのメッセージや改善要望があれば自由にご記入ください → 実画面を見ながら学べてわかりやすかったです。",
          ].join("\n"),
        },
        {
          id: "RES-504",
          formId: "FRM-102",
          formName: "セミナー参加後アンケート（満足度＆次回テーマ）",
          submittedAt: "2026-04-15 15:40",
          summary: [
            "Q1. 本日のセミナー全体の満足度を教えてください → 満足",
            "Q2. 特に参考になったパートはどれですか？ → コスト削減の比較事例",
            "Q3. 次回のテーマで興味があるものを教えてください → 顧客管理アプリの自作",
            "Q4. 講師へのメッセージや改善要望があれば自由にご記入ください → テンプレート配布が助かります。",
          ].join("\n"),
        },
        {
          id: "RES-505",
          formId: "FRM-103",
          formName: "無料個別相談・導入ヒアリングフォーム",
          submittedAt: "2026-04-16 09:18",
          summary: [
            "Q1. 現在見直しを検討中のツールカテゴリは？ → フォーム・アンケート（Typeform等）",
            "Q2. 毎月のSaaS利用料の目安を教えてください → 1万〜3万円",
            "Q3. 導入・移行を希望するタイミングは？ → 1〜3ヶ月以内",
            "Q4. ご希望の連絡方法をお選びください → オンライン面談（30分）",
          ].join("\n"),
        },
      ],
    }
  }

  let state = loadFromLocalStorage()
  let activeTab = "list"
  let filters = {
    keyword: "",
    category: "",
    status: "",
    responseFormId: "",
  }

  let runner = {
    activeFormId: null,
    step: 0, // 0 = welcome, 1..N = question index (step - 1), N + 1 = done
    answers: [],
    textDraft: "",
  }

  let fsDirHandle = null
  let fsStatus = "local" // "local" | "connected" | "reconnect"
  let toastTimer = null

  const $ = (id) => document.getElementById(id)

  function nowFormatted() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function parseQuestions(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const pipeIdx = line.indexOf("|")
        if (pipeIdx === -1) {
          return { prompt: line, choices: [] }
        }
        const prompt = line.slice(0, pipeIdx).trim()
        const rawChoices = line.slice(pipeIdx + 1).trim()
        const choices = rawChoices
          ? rawChoices
              .split(/[,、]/)
              .map((c) => c.trim())
              .filter(Boolean)
          : []
        return { prompt: prompt || "質問", choices }
      })
  }

  function generateId(prefix) {
    const rand = Math.floor(100 + Math.random() * 900)
    const tail = String(Date.now()).slice(-3)
    return `${prefix}-${rand}${tail}`
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return createSeedState()
    }
    const forms = Array.isArray(raw.forms)
      ? raw.forms.map((f) => ({
          id: String(f.id || generateId("FRM")),
          name: String(f.name || "無題のフォーム"),
          category: CATEGORY_OPTIONS.includes(f.category) ? f.category : "アンケート",
          status: STATUS_OPTIONS.includes(f.status) ? f.status : "下書き",
          welcomeHeading: String(f.welcomeHeading || ""),
          questionsText: String(f.questionsText || ""),
          completionMessage: String(f.completionMessage || ""),
          completionRate: Number.isFinite(Number(f.completionRate))
            ? Math.max(0, Math.min(100, Math.round(Number(f.completionRate))))
            : 80,
          updatedAt: String(f.updatedAt || nowFormatted()),
        }))
      : []
    const templates = Array.isArray(raw.templates)
      ? raw.templates.map((t) => ({
          id: String(t.id || generateId("TPL")),
          name: String(t.name || "無題テンプレート"),
          useCase: String(t.useCase || "汎用"),
          questionsText: String(t.questionsText || ""),
        }))
      : []
    const responses = Array.isArray(raw.responses)
      ? raw.responses.map((r) => ({
          id: String(r.id || generateId("RES")),
          formId: String(r.formId || ""),
          formName: String(r.formName || "不明なフォーム"),
          submittedAt: String(r.submittedAt || nowFormatted()),
          summary: String(r.summary || ""),
        }))
      : []
    return { forms, templates, responses }
  }

  function loadFromLocalStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        const seed = createSeedState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
        return seed
      }
      return normalizeState(JSON.parse(saved))
    } catch {
      return createSeedState()
    }
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors in restricted environments
    }

    if (fsDirHandle && fsStatus === "connected") {
      try {
        const fileHandle = await fsDirHandle.getFileHandle(FS_DATA_FILENAME, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(JSON.stringify(state, null, 2))
        await writable.close()
      } catch {
        fsStatus = "reconnect"
        updateStorageBar()
      }
    }
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // IndexedDB helpers for File System Access API directory handle
  function openFsDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB not supported"))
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

  async function saveStoredHandle(handle) {
    try {
      const db = await openFsDb()
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
    } catch {
      // Ignore IndexedDB errors
    }
  }

  async function loadStoredHandle() {
    try {
      const db = await openFsDb()
      return await new Promise((resolve) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => resolve(null)
      })
    } catch {
      return null
    }
  }

  async function clearStoredHandle() {
    try {
      const db = await openFsDb()
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
    } catch {
      // Ignore
    }
  }

  function isFsApiSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function initFolderStorage() {
    if (!isFsApiSupported()) {
      fsStatus = "local"
      updateStorageBar()
      return
    }
    const stored = await loadStoredHandle()
    if (!stored) {
      fsStatus = "local"
      updateStorageBar()
      return
    }
    fsDirHandle = stored
    try {
      const perm = await fsDirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsStatus = "connected"
        await syncFromFolderOrWrite()
      } else {
        fsStatus = "reconnect"
      }
    } catch {
      fsStatus = "reconnect"
    }
    updateStorageBar()
  }

  async function syncFromFolderOrWrite() {
    if (!fsDirHandle) return
    try {
      const fileHandle = await fsDirHandle.getFileHandle(FS_DATA_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      if (text.trim()) {
        state = normalizeState(JSON.parse(text))
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        renderAll()
        return
      }
    } catch {
      // File doesn't exist yet; write current state
    }
    await persistState()
  }

  async function connectFolder() {
    if (!isFsApiSupported()) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存を利用中）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsDirHandle = handle
      fsStatus = "connected"
      await saveStoredHandle(handle)
      await syncFromFolderOrWrite()
      updateStorageBar()
      showToast(`フォルダ「${handle.name}」へ自動保存を接続しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続に失敗しました。ブラウザ内保存を継続します。")
      }
    }
  }

  async function reconnectFolder() {
    if (!fsDirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsDirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsStatus = "connected"
        await syncFromFolderOrWrite()
        updateStorageBar()
        showToast(`フォルダ「${fsDirHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選択し直してください")
    }
  }

  async function disconnectFolder() {
    fsDirHandle = null
    fsStatus = "local"
    await clearStoredHandle()
    updateStorageBar()
    showToast("フォルダ接続を解除しました（ブラウザ内保存に切替）")
  }

  function updateStorageBar() {
    const bar = $("storageBar")
    const text = $("storageStatusText")
    const btnBarConnect = $("btnBarConnectFolder")
    const btnBarReconnect = $("btnBarReconnectFolder")
    const btnBarDisconnect = $("btnBarDisconnectFolder")
    const btnConnect = $("btnConnectFolder")
    const btnReconnect = $("btnReconnectFolder")
    const btnDisconnect = $("btnDisconnectFolder")
    const dataDesc = $("dataFolderDescription")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!isFsApiSupported()) {
      text.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（フォルダ保存非対応ブラウザ）"
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnBarDisconnect.classList.add("hidden")
      btnConnect.disabled = true
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
      if (dataDesc) {
        dataDesc.textContent =
          "お使いのブラウザはFile System Access APIに非対応のため、ブラウザ内（localStorage）に自動保存されています。JSONバックアップも併用できます。"
      }
      return
    }

    if (fsStatus === "connected" && fsDirHandle) {
      bar.classList.add("is-connected")
      text.textContent = `保存先：ローカルフォルダ「${fsDirHandle.name} / ${FS_DATA_FILENAME}」に自動保存中`
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnBarDisconnect.classList.remove("hidden")
      btnConnect.classList.remove("hidden")
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (fsStatus === "reconnect" && fsDirHandle) {
      bar.classList.add("is-reconnect")
      text.textContent = `保存先：フォルダ「${fsDirHandle.name}」への再接続が必要です（現在はブラウザ内に一時保存中）`
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnBarDisconnect.classList.remove("hidden")
      btnConnect.classList.remove("hidden")
      btnReconnect.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else {
      text.textContent = "保存先：ブラウザ内（localStorage）に自動保存中"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.add("hidden")
      btnBarDisconnect.classList.add("hidden")
      btnConnect.classList.remove("hidden")
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
    }
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // KPI rendering
  function renderKpis() {
    const totalForms = state.forms.length
    const totalResponses = state.responses.length
    const publishedForms = state.forms.filter((f) => f.status === "公開中").length
    const avgCompletion =
      totalForms > 0
        ? Math.round(
            state.forms.reduce((acc, f) => acc + (Number(f.completionRate) || 0), 0) / totalForms,
          )
        : 0

    $("kpiTotalForms").textContent = `${totalForms}件`
    $("kpiTotalResponses").textContent = `${totalResponses}件`
    $("kpiPublishedForms").textContent = `${publishedForms}件`
    $("kpiAvgCompletion").textContent = `${avgCompletion}%`
  }

  function getResponseCountForForm(formId) {
    return state.responses.filter((r) => r.formId === formId).length
  }

  function getStatusBadgeClass(status) {
    if (status === "公開中") return "badge-published"
    if (status === "下書き") return "badge-draft"
    return "badge-closed"
  }

  function getCardStatusClass(status) {
    if (status === "下書き") return "status-draft"
    if (status === "終了") return "status-closed"
    return ""
  }

  // Tab 1: Form list rendering
  function renderFormList() {
    const container = $("formListContainer")
    const keyword = filters.keyword.trim().toLowerCase()
    const filtered = state.forms.filter((form) => {
      if (filters.category && form.category !== filters.category) return false
      if (filters.status && form.status !== filters.status) return false
      if (keyword) {
        const hay = `${form.name} ${form.welcomeHeading} ${form.questionsText}`.toLowerCase()
        if (!hay.includes(keyword)) return false
      }
      return true
    })

    if (state.forms.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されているフォームは 0 件です。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-action="empty-create">
              新規フォームを作成
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-action="empty-reseed">
              サンプルデータを再投入
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>検索・絞り込み条件に一致するフォームがありません。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="empty-clear-filters">
              絞り込みをクリア
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((form) => {
        const questions = parseQuestions(form.questionsText)
        const respCount = getResponseCountForForm(form.id)
        const previewQuestions = questions
          .slice(0, 2)
          .map((q, i) => `Q${i + 1}. ${q.prompt}`)
          .join(" ／ ")
        const moreLabel = questions.length > 2 ? ` ほか${questions.length - 2}問` : ""
        const isRunning = runner.activeFormId === form.id

        return `
          <article class="record-card ${getCardStatusClass(form.status)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(form.id)} ・ 更新：${escapeHtml(form.updatedAt)}</div>
                <h3 class="record-title">${escapeHtml(form.name)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-category">${escapeHtml(form.category)}</span>
                <span class="badge ${getStatusBadgeClass(form.status)}">${escapeHtml(form.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">設問数</span>
                <span class="meta-value">${questions.length}問</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">回答数</span>
                <span class="meta-value">${respCount}件</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">完了率</span>
                <span class="meta-value">${escapeHtml(form.completionRate)}%</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">ウェルカム見出し</span>
                <span class="meta-value">${escapeHtml(form.welcomeHeading || "未設定")}</span>
              </div>
            </div>

            <div class="record-memo">
              ${escapeHtml(previewQuestions || "質問が未登録です")}${escapeHtml(moreLabel)}
            </div>

            <div class="record-footer">
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  data-action="preview-form"
                  data-id="${escapeHtml(form.id)}"
                >
                  ${isRunning ? "▶ 体験ランナーを表示中" : "▶ 1問1答をテスト体験"}
                </button>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-form"
                  data-id="${escapeHtml(form.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-form"
                  data-id="${escapeHtml(form.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  // Interactive 1-question-at-a-time preview runner
  function openRunner(formId) {
    const form = state.forms.find((f) => f.id === formId)
    if (!form) return
    runner = {
      activeFormId: form.id,
      step: 0,
      answers: [],
      textDraft: "",
    }
    renderRunner()
    renderFormList()
    const card = $("previewRunnerCard")
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "nearest" })
    }
  }

  function closeRunner() {
    runner = {
      activeFormId: null,
      step: 0,
      answers: [],
      textDraft: "",
    }
    renderRunner()
    renderFormList()
  }

  function renderRunner() {
    const card = $("previewRunnerCard")
    const stage = $("runnerStage")
    if (!runner.activeFormId) {
      card.classList.add("hidden")
      stage.innerHTML = ""
      return
    }

    const form = state.forms.find((f) => f.id === runner.activeFormId)
    if (!form) {
      closeRunner()
      return
    }

    const questions = parseQuestions(form.questionsText)
    const total = questions.length
    card.classList.remove("hidden")
    $("runnerFormTitle").textContent = form.name

    if (total === 0) {
      $("runnerStepLabel").textContent = "設問なし"
      $("runnerPercentLabel").textContent = "0%"
      $("runnerProgressFill").style.width = "0%"
      stage.innerHTML = `
        <p class="runner-desc">このフォームには質問が登録されていません。「編集」から質問を追加してください。</p>
      `
      return
    }

    if (runner.step === 0) {
      $("runnerStepLabel").textContent = `全 ${total} 問 ・ 開始前`
      $("runnerPercentLabel").textContent = "0%"
      $("runnerProgressFill").style.width = "0%"
      stage.innerHTML = `
        <div class="runner-kicker">${escapeHtml(form.category)}フォーム（1問1答プレビュー）</div>
        <h3 class="runner-heading">${escapeHtml(form.welcomeHeading || form.name)}</h3>
        <p class="runner-desc">全 ${total} 問の質問に1問ずつ回答できます。送信したテスト回答はブラウザ内の「回答ログ一覧」に即時反映されます。</p>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" data-runner-action="start">
            回答をはじめる →
          </button>
        </div>
      `
      return
    }

    if (runner.step <= total) {
      const qIdx = runner.step - 1
      const question = questions[qIdx]
      const currentVal = runner.answers[qIdx] || ""
      const pct = Math.round((qIdx / total) * 100)
      $("runnerStepLabel").textContent = `Q${runner.step} / ${total}`
      $("runnerPercentLabel").textContent = `${pct}%`
      $("runnerProgressFill").style.width = `${pct}%`

      const isLast = runner.step === total
      let inputHtml = ""

      if (question.choices.length > 0) {
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        inputHtml = `
          <div class="runner-choices">
            ${question.choices
              .map((choice, idx) => {
                const selected = currentVal === choice ? "is-selected" : ""
                const key = letters[idx] || String(idx + 1)
                return `
                  <button
                    type="button"
                    class="choice-btn ${selected}"
                    data-runner-action="select-choice"
                    data-choice="${escapeHtml(choice)}"
                  >
                    <span class="choice-key">${escapeHtml(key)}</span>
                    <span>${escapeHtml(choice)}</span>
                  </button>
                `
              })
              .join("")}
          </div>
        `
      } else {
        inputHtml = `
          <div class="field-group">
            <label class="field-label" for="runnerFreeText">自由記述（任意）</label>
            <textarea
              id="runnerFreeText"
              rows="3"
              placeholder="回答を入力してください..."
            >${escapeHtml(currentVal)}</textarea>
          </div>
        `
      }

      stage.innerHTML = `
        <div class="runner-kicker">質問 ${runner.step} / ${total}</div>
        <h3 class="runner-heading">${escapeHtml(question.prompt)}</h3>
        ${inputHtml}
        <div class="runner-nav">
          <button type="button" class="btn btn-sm" data-runner-action="prev">← 戻る</button>
          <button type="button" class="btn btn-primary" data-runner-action="next">
            ${isLast ? "回答を送信する" : "次へ →"}
          </button>
        </div>
      `
      return
    }

    // Completed screen
    $("runnerStepLabel").textContent = `完了（${total} / ${total}）`
    $("runnerPercentLabel").textContent = "100%"
    $("runnerProgressFill").style.width = "100%"

    const summaryItems = questions
      .map(
        (q, i) => `
          <li>
            <span class="runner-summary-q">Q${i + 1}. ${escapeHtml(q.prompt)}</span>
            <span class="runner-summary-a">${escapeHtml(runner.answers[i] || "（未入力）")}</span>
          </li>
        `,
      )
      .join("")

    stage.innerHTML = `
      <div class="runner-kicker">テスト回答を保存しました</div>
      <h3 class="runner-heading">${escapeHtml(form.completionMessage || "ご回答ありがとうございました！")}</h3>
      <ul class="runner-summary-list">${summaryItems}</ul>
      <div class="btn-row">
        <button type="button" class="btn btn-primary btn-sm" data-runner-action="restart">
          もう一度体験する
        </button>
        <button type="button" class="btn btn-secondary btn-sm" data-runner-action="goto-logs">
          回答ログを見る
        </button>
        <button type="button" class="btn btn-sm" data-runner-action="close">
          閉じる
        </button>
      </div>
    `
  }

  function submitRunnerResponse(form, questions) {
    const summaryLines = questions.map(
      (q, idx) => `Q${idx + 1}. ${q.prompt} → ${runner.answers[idx] || "（未入力）"}`,
    )
    const newResponse = {
      id: generateId("RES"),
      formId: form.id,
      formName: form.name,
      submittedAt: nowFormatted(),
      summary: summaryLines.join("\n"),
    }
    state.responses.unshift(newResponse)

    // Nudge completion rate slightly upward toward 100% upon completion
    form.completionRate = Math.min(100, Math.round((Number(form.completionRate) || 80) * 0.9 + 10))
    persistState()
    renderKpis()
    renderFormList()
    renderResponses()
    showToast(`「${form.name}」のテスト回答を回答ログに保存しました`)
  }

  // Tab 2: Form editor
  function updateQuestionCountHint() {
    const count = parseQuestions($("inputQuestions").value).length
    $("questionCountHint").textContent =
      `「|」の後ろに選択肢をカンマ区切りで記入します。選択肢を省略すると自由記述欄になります（現在 ${count} 問）。`
  }

  function renderTemplateApplyDropdown() {
    const select = $("selectTemplateApply")
    const current = select.value
    select.innerHTML =
      `<option value="">質問テンプレから読み込み...</option>` +
      state.templates
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（${parseQuestions(t.questionsText).length}問）</option>`,
        )
        .join("")
    if (state.templates.some((t) => t.id === current)) {
      select.value = current
    }
  }

  function resetFormEditor() {
    $("editingFormId").value = ""
    $("surveyForm").reset()
    $("formEditorHeading").textContent = "新規フォーム作成"
    $("btnSaveForm").textContent = "フォームを保存する"
    $("formEditBanner").classList.add("hidden")
    updateQuestionCountHint()
  }

  function startEditForm(formId) {
    const form = state.forms.find((f) => f.id === formId)
    if (!form) return
    $("editingFormId").value = form.id
    $("inputFormName").value = form.name
    $("inputFormCategory").value = form.category
    $("inputFormStatus").value = form.status
    $("inputWelcomeHeading").value = form.welcomeHeading
    $("inputQuestions").value = form.questionsText
    $("inputCompletionMessage").value = form.completionMessage
    $("formEditorHeading").textContent = "フォームを編集"
    $("btnSaveForm").textContent = "変更を保存する"
    $("formEditBannerText").textContent = `編集中：${form.name}（${form.id}）`
    $("formEditBanner").classList.remove("hidden")
    updateQuestionCountHint()
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Tab 3: Templates CRUD
  function renderTemplates() {
    const container = $("templateListContainer")
    $("templateCountBadge").textContent = `${state.templates.length}件`
    renderTemplateApplyDropdown()

    if (state.templates.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>質問テンプレートはまだありません。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    container.innerHTML = state.templates
      .map((tpl) => {
        const questions = parseQuestions(tpl.questionsText)
        return `
          <div class="master-item">
            <div class="master-item-top">
              <div>
                <div class="master-name">${escapeHtml(tpl.name)}</div>
                <div class="master-desc">用途：${escapeHtml(tpl.useCase)} ・ ${questions.length}問</div>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  削除
                </button>
              </div>
            </div>
            <div class="master-preview">${escapeHtml(tpl.questionsText)}</div>
          </div>
        `
      })
      .join("")
  }

  function resetTemplateEditor() {
    $("editingTemplateId").value = ""
    $("templateForm").reset()
    $("templateEditBanner").classList.add("hidden")
    $("btnSaveTemplate").textContent = "テンプレートを追加"
  }

  function startEditTemplate(templateId) {
    const tpl = state.templates.find((t) => t.id === templateId)
    if (!tpl) return
    $("editingTemplateId").value = tpl.id
    $("inputTemplateName").value = tpl.name
    $("inputTemplateUseCase").value = tpl.useCase
    $("inputTemplateQuestions").value = tpl.questionsText
    $("templateEditBannerText").textContent = `編集中：${tpl.name}`
    $("templateEditBanner").classList.remove("hidden")
    $("btnSaveTemplate").textContent = "テンプレートを更新"
    $("inputTemplateName").focus()
  }

  // Tab 3: Responses list & edit/delete
  function renderResponseFormFilter() {
    const select = $("filterResponseForm")
    const prev = filters.responseFormId
    const options = state.forms
      .map((f) => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`)
      .join("")
    select.innerHTML = `<option value="">すべてのフォームの回答</option>${options}`
    if (prev && state.forms.some((f) => f.id === prev)) {
      select.value = prev
    } else {
      filters.responseFormId = ""
      select.value = ""
    }
  }

  function renderResponses() {
    renderResponseFormFilter()
    const container = $("responseListContainer")
    const filtered = state.responses.filter((r) => {
      if (filters.responseFormId && r.formId !== filters.responseFormId) return false
      return true
    })
    $("responseCountBadge").textContent = `${filtered.length}件`

    if (state.responses.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>回答ログはまだ 0 件です。フォーム一覧から「1問1答をテスト体験」で回答を送信するとここに記録されます。</p>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>選択中のフォームに対する回答ログはありません。</p>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map(
        (res) => `
          <div class="master-item">
            <div class="master-item-top">
              <div>
                <div class="master-name">${escapeHtml(res.formName)}</div>
                <div class="master-desc">回答日時：${escapeHtml(res.submittedAt)} ・ ID：${escapeHtml(res.id)}</div>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-response"
                  data-id="${escapeHtml(res.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-response"
                  data-id="${escapeHtml(res.id)}"
                >
                  削除
                </button>
              </div>
            </div>
            <div class="master-preview">${escapeHtml(res.summary)}</div>
          </div>
        `,
      )
      .join("")
  }

  function resetResponseEditor() {
    $("editingResponseId").value = ""
    $("responseEditForm").reset()
    $("responseEditForm").classList.add("hidden")
  }

  function startEditResponse(responseId) {
    const res = state.responses.find((r) => r.id === responseId)
    if (!res) return
    $("editingResponseId").value = res.id
    $("inputResponseDate").value = res.submittedAt
    $("inputResponseFormName").value = res.formName
    $("inputResponseSummary").value = res.summary
    $("responseEditBannerText").textContent = `編集中：${res.id}（${res.formName}）`
    $("responseEditForm").classList.remove("hidden")
    $("inputResponseDate").focus()
  }

  // CSV & JSON export/import
  function csvCell(val) {
    const str = String(val ?? "")
    return `"${str.replace(/"/g, '""')}"`
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function dateStamp() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  }

  function exportFormsCsv() {
    const headers = [
      "フォームID",
      "フォーム名",
      "カテゴリ",
      "ステータス",
      "設問数",
      "回答数",
      "完了率(%)",
      "ウェルカム見出し",
      "質問リスト",
      "完了メッセージ",
      "更新日時",
    ]
    const rows = state.forms.map((f) => [
      f.id,
      f.name,
      f.category,
      f.status,
      parseQuestions(f.questionsText).length,
      getResponseCountForForm(f.id),
      f.completionRate,
      f.welcomeHeading,
      f.questionsText.replace(/\r?\n/g, " / "),
      f.completionMessage,
      f.updatedAt,
    ])
    const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `typeform-daitai-forms-${dateStamp()}.csv`,
    )
    showToast("フォーム一覧CSV（UTF-8 BOM付き）を出力しました")
  }

  function exportResponsesCsv() {
    const headers = ["回答ID", "回答日時", "フォームID", "フォーム名", "回答内容"]
    const rows = state.responses.map((r) => [
      r.id,
      r.submittedAt,
      r.formId,
      r.formName,
      r.summary.replace(/\r?\n/g, " / "),
    ])
    const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `typeform-daitai-responses-${dateStamp()}.csv`,
    )
    showToast("回答ログCSV（UTF-8 BOM付き）を出力しました")
  }

  function exportJsonBackup() {
    const json = JSON.stringify(state, null, 2)
    downloadBlob(
      new Blob([json], { type: "application/json;charset=utf-8;" }),
      `typeform-daitai-backup-${dateStamp()}.json`,
    )
    showToast("JSONバックアップを保存しました")
  }

  function handleJsonImport(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (
          !parsed ||
          typeof parsed !== "object" ||
          (!Array.isArray(parsed.forms) &&
            !Array.isArray(parsed.templates) &&
            !Array.isArray(parsed.responses))
        ) {
          showToast("有効なバックアップJSON形式ではありません")
          return
        }
        const ok = window.confirm(
          "現在のデータを上書きして、選択したJSONファイルから復元しますか？",
        )
        if (!ok) return
        state = normalizeState(parsed)
        closeRunner()
        resetFormEditor()
        resetTemplateEditor()
        resetResponseEditor()
        persistState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      }
    }
    reader.readAsText(file)
  }

  function renderAll() {
    renderKpis()
    renderRunner()
    renderFormList()
    renderTemplates()
    renderResponses()
    updateQuestionCountHint()
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    $("btnQuickNewForm").addEventListener("click", () => {
      if ($("editingFormId").value) {
        if (!window.confirm("編集中の内容を破棄して新規フォーム作成へ切り替えますか？")) {
          return
        }
      }
      resetFormEditor()
      switchTab("form")
      $("inputFormName").focus()
    })

    // Storage bar & Data tab folder actions
    $("btnBarConnectFolder").addEventListener("click", connectFolder)
    $("btnBarReconnectFolder").addEventListener("click", reconnectFolder)
    $("btnBarDisconnectFolder").addEventListener("click", disconnectFolder)
    $("btnConnectFolder").addEventListener("click", connectFolder)
    $("btnReconnectFolder").addEventListener("click", reconnectFolder)
    $("btnDisconnectFolder").addEventListener("click", disconnectFolder)

    // Search & Filters
    $("searchKeyword").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderFormList()
    })
    $("filterCategory").addEventListener("change", (e) => {
      filters.category = e.target.value
      renderFormList()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      syncStatusChips()
      renderFormList()
    })
    $("btnClearFilters").addEventListener("click", () => {
      clearAllFilters()
    })
    $("statusChips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-status-chip]")
      if (!chip) return
      filters.status = chip.dataset.statusChip || ""
      $("filterStatus").value = filters.status
      syncStatusChips()
      renderFormList()
    })

    // Form list delegated actions
    $("formListContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "preview-form") {
        openRunner(id)
      } else if (action === "edit-form") {
        startEditForm(id)
      } else if (action === "delete-form") {
        const target = state.forms.find((f) => f.id === id)
        if (!target) return
        if (!window.confirm(`フォーム「${target.name}」を削除しますか？`)) return
        state.forms = state.forms.filter((f) => f.id !== id)
        if (runner.activeFormId === id) {
          closeRunner()
        }
        if ($("editingFormId").value === id) {
          resetFormEditor()
        }
        persistState()
        renderAll()
        showToast(`フォーム「${target.name}」を削除しました`)
      } else if (action === "empty-create") {
        resetFormEditor()
        switchTab("form")
      } else if (action === "empty-reseed") {
        reseedSampleData()
      } else if (action === "empty-clear-filters") {
        clearAllFilters()
      }
    })

    // Preview runner interactions
    $("btnCloseRunner").addEventListener("click", closeRunner)
    $("runnerStage").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-runner-action]")
      if (!btn) return
      const action = btn.dataset.runnerAction
      const form = state.forms.find((f) => f.id === runner.activeFormId)
      if (!form) return
      const questions = parseQuestions(form.questionsText)

      if (action === "start") {
        runner.step = 1
        runner.answers = questions.map(() => "")
        renderRunner()
      } else if (action === "select-choice") {
        const qIdx = runner.step - 1
        runner.answers[qIdx] = btn.dataset.choice || ""
        if (runner.step < questions.length) {
          runner.step += 1
          renderRunner()
        } else {
          runner.step = questions.length + 1
          submitRunnerResponse(form, questions)
          renderRunner()
        }
      } else if (action === "prev") {
        const freeText = $("runnerFreeText")
        if (freeText && runner.step >= 1 && runner.step <= questions.length) {
          runner.answers[runner.step - 1] = freeText.value.trim()
        }
        runner.step = Math.max(0, runner.step - 1)
        renderRunner()
      } else if (action === "next") {
        const qIdx = runner.step - 1
        const currentQ = questions[qIdx]
        const freeText = $("runnerFreeText")
        if (freeText) {
          runner.answers[qIdx] = freeText.value.trim()
        } else if (currentQ && currentQ.choices.length > 0 && !runner.answers[qIdx]) {
          showToast("選択肢を1つ選んでから進んでください")
          return
        }
        if (runner.step < questions.length) {
          runner.step += 1
          renderRunner()
        } else {
          runner.step = questions.length + 1
          submitRunnerResponse(form, questions)
          renderRunner()
        }
      } else if (action === "restart") {
        runner.step = 0
        runner.answers = []
        renderRunner()
      } else if (action === "goto-logs") {
        filters.responseFormId = form.id
        renderResponses()
        switchTab("master")
      } else if (action === "close") {
        closeRunner()
      }
    })

    // Tab 2: Form create/edit
    $("inputQuestions").addEventListener("input", updateQuestionCountHint)

    $("btnApplyTemplate").addEventListener("click", () => {
      const tplId = $("selectTemplateApply").value
      if (!tplId) {
        showToast("反映する質問テンプレートを選択してください")
        return
      }
      const tpl = state.templates.find((t) => t.id === tplId)
      if (!tpl) return
      if ($("inputQuestions").value.trim()) {
        if (!window.confirm("現在入力中の質問リストをテンプレートの内容で上書きしますか？")) {
          return
        }
      }
      $("inputQuestions").value = tpl.questionsText
      updateQuestionCountHint()
      showToast(`テンプレート「${tpl.name}」の質問を反映しました`)
    })

    $("btnCancelFormEdit").addEventListener("click", () => {
      if (!window.confirm("フォームの編集をキャンセルしますか？未保存の変更は破棄されます。")) {
        return
      }
      resetFormEditor()
      showToast("編集をキャンセルしました")
    })

    $("btnResetFormInputs").addEventListener("click", () => {
      if (!window.confirm("入力中のフォーム内容をクリアしますか？")) return
      resetFormEditor()
    })

    $("surveyForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("inputFormName").value.trim()
      const category = $("inputFormCategory").value
      const status = $("inputFormStatus").value
      const welcomeHeading = $("inputWelcomeHeading").value.trim()
      const questionsText = $("inputQuestions").value.trim()
      const completionMessage = $("inputCompletionMessage").value.trim()

      if (!name || !welcomeHeading || !questionsText || !completionMessage) {
        showToast("必須項目をすべて入力してください")
        return
      }

      const editingId = $("editingFormId").value
      if (editingId) {
        const target = state.forms.find((f) => f.id === editingId)
        if (target) {
          target.name = name
          target.category = category
          target.status = status
          target.welcomeHeading = welcomeHeading
          target.questionsText = questionsText
          target.completionMessage = completionMessage
          target.updatedAt = nowFormatted()
        }
        if (runner.activeFormId === editingId) {
          runner.step = 0
          runner.answers = []
        }
        showToast(`フォーム「${name}」を更新しました`)
      } else {
        state.forms.unshift({
          id: generateId("FRM"),
          name,
          category,
          status,
          welcomeHeading,
          questionsText,
          completionMessage,
          completionRate: 80,
          updatedAt: nowFormatted(),
        })
        showToast(`新規フォーム「${name}」を作成しました`)
      }

      persistState()
      resetFormEditor()
      renderAll()
      switchTab("list")
    })

    // Tab 3: Templates CRUD
    $("templateListContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "edit-template") {
        startEditTemplate(id)
      } else if (action === "delete-template") {
        const target = state.templates.find((t) => t.id === id)
        if (!target) return
        if (!window.confirm(`質問テンプレート「${target.name}」を削除しますか？`)) return
        state.templates = state.templates.filter((t) => t.id !== id)
        if ($("editingTemplateId").value === id) {
          resetTemplateEditor()
        }
        persistState()
        renderTemplates()
        showToast(`テンプレート「${target.name}」を削除しました`)
      }
    })

    $("btnCancelTemplateEdit").addEventListener("click", () => {
      if (!window.confirm("テンプレートの編集をキャンセルしますか？")) return
      resetTemplateEditor()
    })

    $("templateForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("inputTemplateName").value.trim()
      const useCase = $("inputTemplateUseCase").value.trim()
      const questionsText = $("inputTemplateQuestions").value.trim()

      if (!name || !useCase || !questionsText) {
        showToast("テンプレートの必須項目を入力してください")
        return
      }

      const editingId = $("editingTemplateId").value
      if (editingId) {
        const target = state.templates.find((t) => t.id === editingId)
        if (target) {
          target.name = name
          target.useCase = useCase
          target.questionsText = questionsText
        }
        showToast(`テンプレート「${name}」を更新しました`)
      } else {
        state.templates.unshift({
          id: generateId("TPL"),
          name,
          useCase,
          questionsText,
        })
        showToast(`テンプレート「${name}」を追加しました`)
      }

      persistState()
      resetTemplateEditor()
      renderTemplates()
    })

    // Tab 3: Responses CRUD
    $("filterResponseForm").addEventListener("change", (e) => {
      filters.responseFormId = e.target.value
      renderResponses()
    })

    $("responseListContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "edit-response") {
        startEditResponse(id)
      } else if (action === "delete-response") {
        const target = state.responses.find((r) => r.id === id)
        if (!target) return
        if (
          !window.confirm(`回答ログ（${target.submittedAt} / ${target.formName}）を削除しますか？`)
        ) {
          return
        }
        state.responses = state.responses.filter((r) => r.id !== id)
        if ($("editingResponseId").value === id) {
          resetResponseEditor()
        }
        persistState()
        renderKpis()
        renderFormList()
        renderResponses()
        showToast("回答ログを削除しました")
      }
    })

    $("btnCancelResponseEdit").addEventListener("click", () => {
      if (!window.confirm("回答ログの編集をキャンセルしますか？")) return
      resetResponseEditor()
    })

    $("responseEditForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const editingId = $("editingResponseId").value
      const target = state.responses.find((r) => r.id === editingId)
      if (!target) return
      target.submittedAt = $("inputResponseDate").value.trim() || target.submittedAt
      target.formName = $("inputResponseFormName").value.trim() || target.formName
      target.summary = $("inputResponseSummary").value.trim() || target.summary
      persistState()
      resetResponseEditor()
      renderResponses()
      showToast("回答ログを更新しました")
    })

    // Tab 4: Data actions
    $("btnExportFormsCsv").addEventListener("click", exportFormsCsv)
    $("btnExportResponsesCsv").addEventListener("click", exportResponsesCsv)
    $("btnExportJson").addEventListener("click", exportJsonBackup)

    $("inputImportJson").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      handleJsonImport(file)
      e.target.value = ""
    })

    $("btnReseedSample").addEventListener("click", reseedSampleData)
    $("btnResetAllData").addEventListener("click", resetAllDataToZero)
  }

  function syncStatusChips() {
    document.querySelectorAll("[data-status-chip]").forEach((chip) => {
      chip.classList.toggle("active", (chip.dataset.statusChip || "") === filters.status)
    })
  }

  function clearAllFilters() {
    filters.keyword = ""
    filters.category = ""
    filters.status = ""
    $("searchKeyword").value = ""
    $("filterCategory").value = ""
    $("filterStatus").value = ""
    syncStatusChips()
    renderFormList()
  }

  function reseedSampleData() {
    if (
      !window.confirm(
        "現在のデータを上書きして、サンプルデータ（フォーム4件・テンプレ3件・回答5件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSeedState()
    closeRunner()
    resetFormEditor()
    resetTemplateEditor()
    resetResponseEditor()
    clearAllFilters()
    filters.responseFormId = ""
    persistState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  function resetAllDataToZero() {
    if (
      !window.confirm(
        "すべてのフォーム・質問テンプレート・回答ログを削除して 0 件に初期化しますか？この操作は取り消せません。",
      )
    ) {
      return
    }
    state = { forms: [], templates: [], responses: [] }
    closeRunner()
    resetFormEditor()
    resetTemplateEditor()
    resetResponseEditor()
    clearAllFilters()
    filters.responseFormId = ""
    persistState()
    renderAll()
    showToast("すべてのデータを 0 件に初期化しました")
  }

  // Init
  bindEvents()
  renderAll()
  initFolderStorage()
})()
