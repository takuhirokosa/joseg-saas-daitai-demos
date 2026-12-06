;(() => {
  "use strict"

  const STORAGE_KEY = "rakurakumeisai_daitai_demo_v1"
  const IDB_NAME = "rakurakumeisai_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_KEY = "autoSaveDir"
  const AUTO_SAVE_FILENAME = "rakurakumeisai-daitai-data.json"

  const DOC_TYPES = ["請求書", "納品書", "支払明細"]
  const SEND_METHODS = ["Web発行", "メールPDF", "郵送"]
  const SEND_STATUSES = ["未送付", "送付済"]

  const TYPE_PREFIX = {
    請求書: "INV",
    納品書: "DLV",
    支払明細: "PAY",
  }

  const METHOD_BADGE_CLASS = {
    Web発行: "badge-method-web",
    メールPDF: "badge-method-email",
    郵送: "badge-method-mail",
  }

  let state = createInitialSeed()
  let dirHandle = null
  let folderState = "local" // "local" | "connected" | "reconnect" | "unsupported"
  let toastTimer = null

  const filters = {
    search: "",
    sendMethod: "",
    status: "",
    sort: "issueDateDesc",
  }

  // ---------- Date & Calc Helpers ----------

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function todayIso() {
    const now = new Date()
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
  }

  function currentYearMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`
  }

  function shiftMonthDate(monthOffset, day) {
    const now = new Date()
    const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
    const safeDay = Math.min(day, lastDay)
    return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(safeDay)}`
  }

  function endOfNextMonthIso(baseIso) {
    const base = baseIso ? new Date(`${baseIso}T00:00:00`) : new Date()
    if (Number.isNaN(base.getTime())) return todayIso()
    const d = new Date(base.getFullYear(), base.getMonth() + 2, 0)
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function formatDateTimeShort(iso) {
    if (!iso) return ""
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ""
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    const num = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0
    return `¥${num.toLocaleString("ja-JP")}`
  }

  function calcItemSubtotal(item) {
    const qty = Number(item.qty) || 0
    const unitPrice = Number(item.unitPrice) || 0
    return Math.floor(qty * unitPrice)
  }

  function calcDocTotals(doc) {
    const items = Array.isArray(doc.items) ? doc.items : []
    let sub10 = 0
    let sub8 = 0
    let sub0 = 0
    for (const item of items) {
      const sub = calcItemSubtotal(item)
      const rate = Number(item.taxRate ?? 10)
      if (rate === 8) sub8 += sub
      else if (rate === 0) sub0 += sub
      else sub10 += sub
    }
    const tax10 = Math.floor(sub10 * 0.1)
    const tax8 = Math.floor(sub8 * 0.08)
    const subtotal = sub10 + sub8 + sub0
    const tax = tax10 + tax8
    const total = subtotal + tax
    return { subtotal, sub10, sub8, sub0, tax10, tax8, tax, total }
  }

  function suggestDocNumber(docType) {
    const prefix = TYPE_PREFIX[docType] || "INV"
    const year = new Date().getFullYear()
    const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`)
    let maxNum = 0
    for (const d of state.documents) {
      const m = String(d.docNumber || "").match(pattern)
      if (m) {
        maxNum = Math.max(maxNum, parseInt(m[1], 10))
      }
    }
    return `${prefix}-${year}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // ---------- Seed Data (6 Realistic Japanese SMB Records) ----------

  function createInitialSeed() {
    const year = new Date().getFullYear()
    const company = {
      name: "合同会社あおばシステム",
      invoiceNo: "T1234567890123",
      address: "〒450-0002 愛知県名古屋市中村区名駅3-12-8 名駅スクエア5F",
      tel: "TEL 052-000-1234 / billing@aoba-sys.jp",
      bankInfo: "三菱UFJ銀行 名古屋駅前支店 普通 1234567 カ）アオバシステム",
    }

    const clients = [
      {
        id: "cli-1",
        name: "株式会社さくら商事",
        honorific: "御中",
        sendMethod: "Web発行",
        contact: "経理部 佐藤様",
        email: "keiri@sakura-shoji.example.jp",
        address: "〒104-0061 東京都中央区銀座4-10-5 銀座ビル6F",
        term: "月末締め・翌月末払い",
      },
      {
        id: "cli-2",
        name: "有限会社みどり製作所",
        honorific: "御中",
        sendMethod: "メールPDF",
        contact: "総務課 鈴木様",
        email: "soumu@midori-mfg.example.jp",
        address: "〒448-0027 愛知県刈谷市相生町2-18-3",
        term: "月末締め・翌月末払い",
      },
      {
        id: "cli-3",
        name: "合同会社ひかりコンサルティング",
        honorific: "御中",
        sendMethod: "郵送",
        contact: "代表社員 田中様",
        email: "",
        address: "〒530-0001 大阪府大阪市北区梅田1-8-17 第一生命ビル9F",
        term: "20日締め・翌月末払い",
      },
      {
        id: "cli-4",
        name: "株式会社あおば食品卸",
        honorific: "御中",
        sendMethod: "Web発行",
        contact: "仕入管理部 高橋様",
        email: "invoice@aoba-foods.example.jp",
        address: "〒460-0008 愛知県名古屋市中区栄3-5-12",
        term: "月末締め・翌月末払い",
      },
      {
        id: "cli-5",
        name: "鈴木工業株式会社",
        honorific: "御中",
        sendMethod: "メールPDF",
        contact: "生産管理部 伊藤様",
        email: "billing@suzuki-kogyo.example.jp",
        address: "〒222-0033 神奈川県横浜市港北区新横浜2-5-12",
        term: "月末締め・翌々月10日払い",
      },
      {
        id: "cli-6",
        name: "社会保険労務士法人わかば事務所",
        honorific: "御中",
        sendMethod: "郵送",
        contact: "事務長 渡辺様",
        email: "",
        address: "〒160-0022 東京都新宿区新宿3-15-9 新宿プラザ4F",
        term: "月末締め・翌月末払い",
      },
    ]

    const documents = [
      {
        id: "doc-1",
        docNumber: `INV-${year}-001`,
        docType: "請求書",
        subject: "基幹業務クラウド月額保守・監視費（当月分）",
        clientId: "cli-1",
        clientName: "株式会社さくら商事",
        clientHonorific: "御中",
        sendMethod: "Web発行",
        status: "送付済",
        sentAt: `${shiftMonthDate(0, 1)}T10:15:00`,
        issueDate: shiftMonthDate(0, 1),
        dueDate: shiftMonthDate(1, 31),
        invoiceNo: company.invoiceNo,
        items: [
          { name: "クラウドサーバー定額保守・死活監視", qty: 1, unitPrice: 65000, taxRate: 10 },
          { name: "定例オンラインサポート（月2回）", qty: 2, unitPrice: 15000, taxRate: 10 },
        ],
        bankInfo: company.bankInfo,
        notes: "Web請求書ポータルへ公開通知済み。振込手数料は貴社ご負担にてお願いいたします。",
      },
      {
        id: "doc-2",
        docNumber: `INV-${year}-002`,
        docType: "請求書",
        subject: "受発注CSV自動取込ツール改修費",
        clientId: "cli-2",
        clientName: "有限会社みどり製作所",
        clientHonorific: "御中",
        sendMethod: "メールPDF",
        status: "未送付",
        sentAt: "",
        issueDate: shiftMonthDate(0, 3),
        dueDate: shiftMonthDate(1, 31),
        invoiceNo: company.invoiceNo,
        items: [
          { name: "CSV変換ロジック追加開発", qty: 1, unitPrice: 140000, taxRate: 10 },
          { name: "受入テスト・操作マニュアル更新", qty: 1, unitPrice: 35000, taxRate: 10 },
        ],
        bankInfo: company.bankInfo,
        notes: "検収書受領済み。経理ご担当者様宛てにPDF添付メールで送付予定。",
      },
      {
        id: "doc-3",
        docNumber: `INV-${year}-003`,
        docType: "請求書",
        subject: "業務デジタル化顧問コンサルティング（当月分）",
        clientId: "cli-3",
        clientName: "合同会社ひかりコンサルティング",
        clientHonorific: "御中",
        sendMethod: "郵送",
        status: "未送付",
        sentAt: "",
        issueDate: shiftMonthDate(0, 5),
        dueDate: shiftMonthDate(1, 31),
        invoiceNo: company.invoiceNo,
        items: [
          { name: "月次DX定例アドバイザリー", qty: 1, unitPrice: 120000, taxRate: 10 },
          { name: "社内業務フロー図作成支援", qty: 1, unitPrice: 40000, taxRate: 10 },
        ],
        bankInfo: company.bankInfo,
        notes: "先方規定により紙原本の郵送が必要。印刷・押印後に普通郵便で発送。",
      },
      {
        id: "doc-4",
        docNumber: `INV-${year}-004`,
        docType: "請求書",
        subject: "在庫管理システム利用料および試飲用サンプル手配費",
        clientId: "cli-4",
        clientName: "株式会社あおば食品卸",
        clientHonorific: "御中",
        sendMethod: "Web発行",
        status: "送付済",
        sentAt: `${shiftMonthDate(0, 4)}T14:30:00`,
        issueDate: shiftMonthDate(0, 4),
        dueDate: shiftMonthDate(1, 31),
        invoiceNo: company.invoiceNo,
        items: [
          { name: "在庫管理Webアプリ月額利用料", qty: 1, unitPrice: 50000, taxRate: 10 },
          {
            name: "撮影・テスト用飲料サンプル（軽減税率対象）",
            qty: 10,
            unitPrice: 1200,
            taxRate: 8,
          },
        ],
        bankInfo: company.bankInfo,
        notes: "標準10%と軽減8%の混在インボイス記載済み。",
      },
      {
        id: "doc-5",
        docNumber: `DLV-${year}-005`,
        docType: "納品書",
        subject: "現場タブレット用点検チェックシート納品一式",
        clientId: "cli-5",
        clientName: "鈴木工業株式会社",
        clientHonorific: "御中",
        sendMethod: "メールPDF",
        status: "未送付",
        sentAt: "",
        issueDate: shiftMonthDate(0, 6),
        dueDate: shiftMonthDate(2, 10),
        invoiceNo: company.invoiceNo,
        items: [
          { name: "点検フォーム設計・帳票テンプレート作成", qty: 3, unitPrice: 28000, taxRate: 10 },
          { name: "CSVエクスポート機能組み込み", qty: 1, unitPrice: 45000, taxRate: 10 },
        ],
        bankInfo: company.bankInfo,
        notes: "検収用納品書。確認完了後に月末締めで請求書を発行予定。",
      },
      {
        id: "doc-6",
        docNumber: `INV-${year}-006`,
        docType: "請求書",
        subject: "顧問先ポータル導入支援および初期設定（前月分）",
        clientId: "cli-6",
        clientName: "社会保険労務士法人わかば事務所",
        clientHonorific: "御中",
        sendMethod: "郵送",
        status: "送付済",
        sentAt: `${shiftMonthDate(-1, 28)}T16:40:00`,
        issueDate: shiftMonthDate(-1, 28),
        dueDate: shiftMonthDate(0, 31),
        invoiceNo: company.invoiceNo,
        items: [
          { name: "ポータル初期セットアップ・権限設計", qty: 1, unitPrice: 180000, taxRate: 10 },
          { name: "スタッフ向け操作説明会（オンライン）", qty: 1, unitPrice: 30000, taxRate: 10 },
        ],
        bankInfo: company.bankInfo,
        notes: "前月末に郵送発送済み。",
      },
    ]

    return {
      version: 1,
      company,
      clients,
      documents,
      updatedAt: new Date().toISOString(),
    }
  }

  function createEmptyState() {
    return {
      version: 1,
      company: {
        name: "",
        invoiceNo: "",
        address: "",
        tel: "",
        bankInfo: "",
      },
      clients: [],
      documents: [],
      updatedAt: new Date().toISOString(),
    }
  }

  // ---------- Persistence (localStorage + File System Access API) ----------

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createInitialSeed()
    const company =
      raw.company && typeof raw.company === "object"
        ? {
            name: String(raw.company.name || ""),
            invoiceNo: String(raw.company.invoiceNo || ""),
            address: String(raw.company.address || ""),
            tel: String(raw.company.tel || ""),
            bankInfo: String(raw.company.bankInfo || ""),
          }
        : createEmptyState().company
    const clients = Array.isArray(raw.clients) ? raw.clients : []
    const documents = Array.isArray(raw.documents) ? raw.documents : []
    return {
      version: 1,
      company,
      clients,
      documents,
      updatedAt: raw.updatedAt || new Date().toISOString(),
    }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createInitialSeed()
      return normalizeState(JSON.parse(raw))
    } catch {
      return createInitialSeed()
    }
  }

  async function saveState() {
    state.updatedAt = new Date().toISOString()
    const payload = JSON.stringify(state, null, 2)
    try {
      localStorage.setItem(STORAGE_KEY, payload)
    } catch {
      // ignore quota error
    }
    if (dirHandle && folderState === "connected") {
      try {
        const fileHandle = await dirHandle.getFileHandle(AUTO_SAVE_FILENAME, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(payload)
        await writable.close()
      } catch {
        folderState = "reconnect"
        updateStorageBarUI()
      }
    }
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB not supported"))
        return
      }
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveDirHandleToIdb(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadDirHandleFromIdb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly")
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function clearDirHandleFromIdb() {
    try {
      const db = await openHandleDb()
      return new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => resolve()
      })
    } catch {
      // ignore
    }
  }

  async function initFolderSync() {
    if (typeof window.showDirectoryPicker !== "function") {
      folderState = "unsupported"
      updateStorageBarUI()
      return
    }
    try {
      const savedHandle = await loadDirHandleFromIdb()
      if (!savedHandle) {
        folderState = "local"
        updateStorageBarUI()
        return
      }
      dirHandle = savedHandle
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderState = "connected"
        await tryLoadFromConnectedFolder()
      } else {
        folderState = "reconnect"
      }
    } catch {
      folderState = "local"
    }
    updateStorageBarUI()
  }

  async function tryLoadFromConnectedFolder() {
    if (!dirHandle) return
    try {
      const fileHandle = await dirHandle.getFileHandle(AUTO_SAVE_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      if (text.trim()) {
        state = normalizeState(JSON.parse(text))
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state, null, 2))
        } catch {
          // ignore
        }
        renderAll()
      }
    } catch {
      await saveState()
    }
  }

  async function pickSaveFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("このブラウザはフォルダ自動保存に未対応です（localStorageへ保存中）。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      await saveDirHandleToIdb(dirHandle)
      folderState = "connected"
      await saveState()
      updateStorageBarUI()
      showToast(`フォルダ「${dirHandle.name}」への自動保存を有効にしました。`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ選択を完了できませんでした。")
      }
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) {
      await pickSaveFolder()
      return
    }
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderState = "connected"
        await tryLoadFromConnectedFolder()
        updateStorageBarUI()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました。`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした。")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    await clearDirHandleFromIdb()
    folderState = typeof window.showDirectoryPicker === "function" ? "local" : "unsupported"
    updateStorageBarUI()
    showToast("フォルダ連携を解除しました（localStorage保存に切替）。")
  }

  function updateStorageBarUI() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const dataStatus = document.getElementById("data-folder-status")

    const btnPickTop = document.getElementById("btn-pick-folder-top")
    const btnReconTop = document.getElementById("btn-reconnect-folder-top")
    const btnDiscTop = document.getElementById("btn-disconnect-folder-top")

    const btnPickData = document.getElementById("btn-pick-folder")
    const btnReconData = document.getElementById("btn-reconnect-folder")
    const btnDiscData = document.getElementById("btn-disconnect-folder")

    bar.classList.remove("is-connected", "is-reconnect")

    if (folderState === "connected" && dirHandle) {
      bar.classList.add("is-connected")
      const msg = `保存先：ローカルフォルダ「${dirHandle.name}/${AUTO_SAVE_FILENAME}」へ自動保存中（＋localStorage）`
      statusText.textContent = msg
      dataStatus.textContent = msg
      btnPickTop.classList.add("hidden")
      btnReconTop.classList.add("hidden")
      btnDiscTop.classList.remove("hidden")
      btnPickData.classList.remove("hidden")
      btnReconData.classList.add("hidden")
      btnDiscData.classList.remove("hidden")
    } else if (folderState === "reconnect" && dirHandle) {
      bar.classList.add("is-reconnect")
      const msg = `前回連携フォルダ「${dirHandle.name}」の再接続待ち（現在はlocalStorageへ保存中）`
      statusText.textContent = msg
      dataStatus.textContent = msg
      btnPickTop.classList.add("hidden")
      btnReconTop.classList.remove("hidden")
      btnDiscTop.classList.remove("hidden")
      btnPickData.classList.remove("hidden")
      btnReconData.classList.remove("hidden")
      btnDiscData.classList.remove("hidden")
    } else if (folderState === "unsupported") {
      const msg =
        "保存先：ブラウザ内（localStorage）に自動保存中 ※このブラウザはフォルダ自動保存に未対応"
      statusText.textContent = msg
      dataStatus.textContent = msg
      btnPickTop.classList.add("hidden")
      btnReconTop.classList.add("hidden")
      btnDiscTop.classList.add("hidden")
      btnPickData.classList.add("hidden")
      btnReconData.classList.add("hidden")
      btnDiscData.classList.add("hidden")
    } else {
      const msg = "保存先：ブラウザ内（localStorage）に自動保存中"
      statusText.textContent = msg
      dataStatus.textContent = msg
      btnPickTop.classList.remove("hidden")
      btnReconTop.classList.add("hidden")
      btnDiscTop.classList.add("hidden")
      btnPickData.classList.remove("hidden")
      btnReconData.classList.add("hidden")
      btnDiscData.classList.add("hidden")
    }
  }

  // ---------- Tab Navigation ----------

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", active ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // ---------- Render: KPIs & List ----------

  function renderKpis() {
    const docs = state.documents
    const ym = currentYearMonth()
    const [y, m] = ym.split("-")
    const thisMonthDocs = docs.filter((d) => String(d.issueDate || "").startsWith(ym))
    const unsentDocs = docs.filter((d) => d.status === "未送付")
    const sentDocs = docs.filter((d) => d.status === "送付済")

    const unsentAmount = unsentDocs.reduce((sum, d) => sum + calcDocTotals(d).total, 0)
    const sentAmount = sentDocs.reduce((sum, d) => sum + calcDocTotals(d).total, 0)
    const totalAmount = docs.reduce((sum, d) => sum + calcDocTotals(d).total, 0)

    document.getElementById("kpi-month-label").textContent = `今月発行件数（${y}年${Number(m)}月）`
    document.getElementById("kpi-month-count").textContent = `${thisMonthDocs.length}件`
    document.getElementById("kpi-month-sub").textContent = `全登録：${docs.length}件`

    document.getElementById("kpi-unsent-count").textContent = `${unsentDocs.length}件`
    document.getElementById("kpi-unsent-amount").textContent = formatYen(unsentAmount)

    document.getElementById("kpi-sent-count").textContent = `${sentDocs.length}件`
    document.getElementById("kpi-sent-amount").textContent = formatYen(sentAmount)

    document.getElementById("kpi-total-amount").textContent = formatYen(totalAmount)
    document.getElementById("kpi-total-sub").textContent = `対象帳票：${docs.length}件`
  }

  function renderStatusChips() {
    const container = document.getElementById("status-chips")
    const counts = {
      "": state.documents.length,
      未送付: state.documents.filter((d) => d.status === "未送付").length,
      送付済: state.documents.filter((d) => d.status === "送付済").length,
    }

    const chips = [
      { value: "", label: `すべて (${counts[""]})` },
      { value: "未送付", label: `未送付 (${counts["未送付"]})` },
      { value: "送付済", label: `送付済 (${counts["送付済"]})` },
    ]

    container.innerHTML = chips
      .map(
        (c) => `
        <button type="button" class="chip-btn ${filters.status === c.value ? "active" : ""}" data-chip-status="${escapeHtml(c.value)}">
          ${escapeHtml(c.label)}
        </button>
      `,
      )
      .join("")
  }

  function getFilteredDocuments() {
    const q = filters.search.trim().toLowerCase()
    let list = state.documents.filter((d) => {
      if (filters.sendMethod && d.sendMethod !== filters.sendMethod) return false
      if (filters.status && d.status !== filters.status) return false
      if (q) {
        const itemText = (d.items || []).map((i) => i.name).join(" ")
        const hay =
          `${d.docNumber} ${d.docType} ${d.subject} ${d.clientName} ${d.sendMethod} ${d.notes} ${itemText}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    list = [...list].sort((a, b) => {
      if (filters.sort === "issueDateAsc") {
        return String(a.issueDate || "").localeCompare(String(b.issueDate || ""))
      }
      if (filters.sort === "dueDateAsc") {
        return String(a.dueDate || "9999-99-99").localeCompare(String(b.dueDate || "9999-99-99"))
      }
      if (filters.sort === "amountDesc") {
        return calcDocTotals(b).total - calcDocTotals(a).total
      }
      return String(b.issueDate || "").localeCompare(String(a.issueDate || ""))
    })

    return list
  }

  function renderDocumentList() {
    renderKpis()
    renderStatusChips()

    const filtered = getFilteredDocuments()
    const visibleUnsentCount = filtered.filter((d) => d.status === "未送付").length
    const bulkBtn = document.getElementById("btn-bulk-send-visible")
    bulkBtn.disabled = visibleUnsentCount === 0
    bulkBtn.textContent =
      visibleUnsentCount > 0
        ? `表示中の未送付（${visibleUnsentCount}件）を一括で送付済にする`
        : "表示中の未送付はありません"

    const container = document.getElementById("doc-list")
    if (state.documents.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されている帳票はまだありません（0件）。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">＋ 最初の請求書を作成する</button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">サンプルデータを再投入</button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>検索・絞り込み条件に一致する帳票がありません。</p>
          <button type="button" class="btn btn-sm" data-empty-action="reset-filters">絞り込み条件をリセット</button>
        </div>
      `
      return
    }

    const today = todayIso()

    container.innerHTML = filtered
      .map((doc) => {
        const totals = calcDocTotals(doc)
        const isSent = doc.status === "送付済"
        const methodBadge = METHOD_BADGE_CLASS[doc.sendMethod] || "badge-method-web"
        const isOverdue = !isSent && doc.dueDate && doc.dueDate < today
        const itemSummary = (doc.items || [])
          .map(
            (i) =>
              `${i.name}（${i.qty}×${formatYen(i.unitPrice)} / 税${Number(i.taxRate ?? 10)}%）`,
          )
          .join(" / ")

        return `
          <article class="record-card ${isSent ? "status-sent" : "status-unsent"}" data-doc-id="${escapeHtml(doc.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(doc.docNumber || "番号未設定")}</div>
                <h3 class="record-title">${escapeHtml(doc.subject)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-type">${escapeHtml(doc.docType || "請求書")}</span>
                <span class="badge ${methodBadge}">${escapeHtml(doc.sendMethod || "Web発行")}</span>
                <span class="badge ${isSent ? "badge-status-sent" : "badge-status-unsent"}">${escapeHtml(doc.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">取引先</span>
                <span class="meta-value">${escapeHtml(doc.clientName)}${doc.clientHonorific ? ` ${escapeHtml(doc.clientHonorific)}` : ""}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">請求合計（税込）</span>
                <span class="meta-value is-amount">${formatYen(totals.total)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">発行日</span>
                <span class="meta-value">${escapeHtml(doc.issueDate || "-")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">支払期日</span>
                <span class="meta-value ${isOverdue ? "is-overdue" : ""}">
                  ${escapeHtml(doc.dueDate || "-")}${isOverdue ? "（期日超過）" : ""}
                </span>
              </div>
            </div>

            ${
              itemSummary
                ? `<div class="record-memo"><strong>品目明細：</strong>${escapeHtml(itemSummary)}</div>`
                : ""
            }

            <div class="record-footer">
              <div class="sent-info">
                ${
                  isSent
                    ? `送付記録：${escapeHtml(formatDateTimeShort(doc.sentAt) || "送付済")}`
                    : "送付待ち（ワンクリックで送付済へ変更できます）"
                }
              </div>
              <div class="btn-row">
                ${
                  !isSent
                    ? `<button type="button" class="btn btn-success btn-sm" data-action="mark-sent" data-id="${escapeHtml(doc.id)}">送付済にする</button>`
                    : `<button type="button" class="btn btn-sm" data-action="mark-unsent" data-id="${escapeHtml(doc.id)}">未送付に戻す</button>`
                }
                <button type="button" class="btn btn-secondary btn-sm" data-action="preview" data-id="${escapeHtml(doc.id)}">
                  印刷プレビュー
                </button>
                <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(doc.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(doc.id)}">
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  // ---------- Render: Document Form ----------

  function populateClientSelect() {
    const clientSelect = document.getElementById("doc-client-select")
    const prevVal = clientSelect.value
    clientSelect.innerHTML = `
      <option value="">-- マスタから選ぶ（または下欄に直接入力） --</option>
      ${state.clients
        .map(
          (c) =>
            `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（${escapeHtml(c.sendMethod || "Web発行")}）</option>`,
        )
        .join("")}
    `
    if (state.clients.some((c) => c.id === prevVal)) {
      clientSelect.value = prevVal
    }
  }

  function createLineItemRowElement(item = { name: "", qty: 1, unitPrice: 0, taxRate: 10 }) {
    const rate = Number(item.taxRate ?? 10)
    const row = document.createElement("div")
    row.className = "line-item-row"
    row.innerHTML = `
      <div class="field-group item-name-col">
        <label class="field-label">品目・内容<span class="req">*</span></label>
        <input type="text" class="item-name" required value="${escapeHtml(item.name)}" placeholder="例：クラウド保守運用費" />
      </div>
      <div class="field-group">
        <label class="field-label">数量</label>
        <input type="number" class="item-qty" min="0" step="1" value="${escapeHtml(item.qty)}" />
      </div>
      <div class="field-group">
        <label class="field-label">単価（税抜）</label>
        <input type="number" class="item-price" min="0" step="1" value="${escapeHtml(item.unitPrice)}" />
      </div>
      <div class="field-group">
        <label class="field-label">税率</label>
        <select class="item-tax">
          <option value="10" ${rate === 10 ? "selected" : ""}>10%（標準）</option>
          <option value="8" ${rate === 8 ? "selected" : ""}>8%（軽減）</option>
          <option value="0" ${rate === 0 ? "selected" : ""}>0%（非課税）</option>
        </select>
      </div>
      <div class="field-group item-subtotal-col">
        <label class="field-label">小計（税抜）</label>
        <div class="line-item-subtotal">${formatYen(calcItemSubtotal(item))}</div>
      </div>
      <div class="item-remove-col">
        <button type="button" class="btn btn-danger btn-sm btn-remove-item" title="この品目行を削除">削除</button>
      </div>
    `
    return row
  }

  function renderLineItems(items) {
    const container = document.getElementById("line-items-container")
    container.innerHTML = ""
    const list = items && items.length ? items : [{ name: "", qty: 1, unitPrice: 0, taxRate: 10 }]
    for (const item of list) {
      container.appendChild(createLineItemRowElement(item))
    }
    recalculateFormTotals()
  }

  function readLineItemsFromForm() {
    const rows = document.querySelectorAll("#line-items-container .line-item-row")
    const items = []
    rows.forEach((row) => {
      const name = row.querySelector(".item-name").value.trim()
      const qty = Number(row.querySelector(".item-qty").value) || 0
      const unitPrice = Number(row.querySelector(".item-price").value) || 0
      const taxRate = Number(row.querySelector(".item-tax").value)
      items.push({ name, qty, unitPrice, taxRate })
    })
    return items
  }

  function recalculateFormTotals() {
    const rows = document.querySelectorAll("#line-items-container .line-item-row")
    const items = []
    rows.forEach((row) => {
      const qty = Number(row.querySelector(".item-qty").value) || 0
      const unitPrice = Number(row.querySelector(".item-price").value) || 0
      const taxRate = Number(row.querySelector(".item-tax").value)
      const lineSub = Math.floor(qty * unitPrice)
      row.querySelector(".line-item-subtotal").textContent = formatYen(lineSub)
      items.push({ qty, unitPrice, taxRate })
    })
    const totals = calcDocTotals({ items })
    document.getElementById("calc-subtotal").textContent = formatYen(totals.subtotal)
    document.getElementById("calc-tax-10").textContent = formatYen(totals.tax10)
    document.getElementById("calc-tax-8").textContent = formatYen(totals.tax8)
    document.getElementById("calc-total").textContent = formatYen(totals.total)
  }

  function resetDocumentForm(defaultType = "請求書") {
    populateClientSelect()
    const issue = todayIso()

    document.getElementById("doc-id").value = ""
    document.getElementById("doc-type").value = defaultType
    document.getElementById("doc-number").value = suggestDocNumber(defaultType)
    document.getElementById("doc-subject").value = ""
    document.getElementById("doc-client-select").value = ""
    document.getElementById("doc-send-method").value = "Web発行"
    document.getElementById("doc-client-name").value = ""
    document.getElementById("doc-client-honorific").value = "御中"
    document.getElementById("doc-issue-date").value = issue
    document.getElementById("doc-due-date").value = endOfNextMonthIso(issue)
    document.getElementById("doc-invoice-no").value = state.company.invoiceNo || ""
    document.getElementById("doc-status").value = "未送付"
    document.getElementById("doc-bank").value = state.company.bankInfo || ""
    document.getElementById("doc-notes").value = "振込手数料は貴社にてご負担をお願いいたします。"

    renderLineItems([{ name: "", qty: 1, unitPrice: 0, taxRate: 10 }])

    document.getElementById("form-heading").textContent = "新規請求書・明細を作成"
    document.getElementById("btn-save-doc").textContent = "帳票を保存"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function loadDocumentIntoForm(docId) {
    const doc = state.documents.find((d) => d.id === docId)
    if (!doc) return
    populateClientSelect()

    document.getElementById("doc-id").value = doc.id
    document.getElementById("doc-type").value = DOC_TYPES.includes(doc.docType)
      ? doc.docType
      : "請求書"
    document.getElementById("doc-number").value = doc.docNumber || ""
    document.getElementById("doc-subject").value = doc.subject || ""
    document.getElementById("doc-client-select").value = state.clients.some(
      (c) => c.id === doc.clientId,
    )
      ? doc.clientId
      : ""
    document.getElementById("doc-send-method").value = SEND_METHODS.includes(doc.sendMethod)
      ? doc.sendMethod
      : "Web発行"
    document.getElementById("doc-client-name").value = doc.clientName || ""
    document.getElementById("doc-client-honorific").value = doc.clientHonorific ?? "御中"
    document.getElementById("doc-issue-date").value = doc.issueDate || todayIso()
    document.getElementById("doc-due-date").value = doc.dueDate || ""
    document.getElementById("doc-invoice-no").value = doc.invoiceNo ?? state.company.invoiceNo ?? ""
    document.getElementById("doc-status").value = SEND_STATUSES.includes(doc.status)
      ? doc.status
      : "未送付"
    document.getElementById("doc-bank").value = doc.bankInfo || ""
    document.getElementById("doc-notes").value = doc.notes || ""

    renderLineItems(doc.items)

    document.getElementById("form-heading").textContent = `帳票を編集：${doc.docNumber}`
    document.getElementById("btn-save-doc").textContent = "変更を保存"
    document.getElementById("form-edit-banner-text").textContent =
      `編集中：${doc.docNumber}（${doc.subject}）`
    document.getElementById("form-edit-banner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function saveDocumentFromForm(openPreviewAfter = false) {
    const form = document.getElementById("doc-form")
    if (!form.reportValidity()) return

    const items = readLineItemsFromForm().filter((i) => i.name.length > 0)
    if (items.length === 0) {
      showToast("品目明細を1行以上入力してください。")
      return
    }

    const editId = document.getElementById("doc-id").value.trim()
    const existing = editId ? state.documents.find((d) => d.id === editId) : null
    const nextStatus = document.getElementById("doc-status").value
    const sentAt = nextStatus === "送付済" ? existing?.sentAt || new Date().toISOString() : ""

    const record = {
      id: editId || uid("doc"),
      docNumber: document.getElementById("doc-number").value.trim(),
      docType: document.getElementById("doc-type").value,
      subject: document.getElementById("doc-subject").value.trim(),
      clientId: document.getElementById("doc-client-select").value,
      clientName: document.getElementById("doc-client-name").value.trim(),
      clientHonorific: document.getElementById("doc-client-honorific").value.trim(),
      sendMethod: document.getElementById("doc-send-method").value,
      status: nextStatus,
      sentAt,
      issueDate: document.getElementById("doc-issue-date").value,
      dueDate: document.getElementById("doc-due-date").value,
      invoiceNo: document.getElementById("doc-invoice-no").value.trim(),
      items,
      bankInfo: document.getElementById("doc-bank").value.trim(),
      notes: document.getElementById("doc-notes").value.trim(),
    }

    if (editId) {
      const idx = state.documents.findIndex((d) => d.id === editId)
      if (idx >= 0) {
        state.documents[idx] = record
      } else {
        state.documents.unshift(record)
      }
      showToast(`帳票「${record.docNumber}」を更新しました。`)
    } else {
      state.documents.unshift(record)
      showToast(`帳票「${record.docNumber}」を作成しました。`)
    }

    await saveState()
    renderDocumentList()
    resetDocumentForm()
    switchTab("list")

    if (openPreviewAfter) {
      openPreviewModal(record.id)
    }
  }

  // ---------- Render: Master (Clients & Company) ----------

  function renderClientList() {
    const container = document.getElementById("client-list")
    if (state.clients.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>取引先マスタが未登録です。下のフォームから追加してください。</p>
        </div>
      `
      return
    }

    container.innerHTML = state.clients
      .map((c) => {
        const methodBadge = METHOD_BADGE_CLASS[c.sendMethod] || "badge-method-web"
        return `
          <div class="master-item">
            <div class="master-info">
              <div class="master-name-row">
                <span class="master-name">${escapeHtml(c.name)}${c.honorific ? ` ${escapeHtml(c.honorific)}` : ""}</span>
                <span class="badge ${methodBadge}">${escapeHtml(c.sendMethod || "Web発行")}</span>
              </div>
              <div class="master-desc">担当：${escapeHtml(c.contact || "未設定")}${c.term ? ` ／ ${escapeHtml(c.term)}` : ""}</div>
              ${c.email ? `<div class="master-desc">メール：${escapeHtml(c.email)}</div>` : ""}
              ${c.address ? `<div class="master-desc">住所：${escapeHtml(c.address)}</div>` : ""}
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-client-action="edit" data-id="${escapeHtml(c.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-client-action="delete" data-id="${escapeHtml(c.id)}">削除</button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function resetClientForm() {
    document.getElementById("client-id").value = ""
    document.getElementById("client-name").value = ""
    document.getElementById("client-send-method").value = "Web発行"
    document.getElementById("client-honorific").value = "御中"
    document.getElementById("client-contact").value = ""
    document.getElementById("client-email").value = ""
    document.getElementById("client-address").value = ""
    document.getElementById("client-term").value = ""
    document.getElementById("btn-save-client").textContent = "取引先を追加"
    document.getElementById("client-edit-banner").classList.add("hidden")
  }

  function loadClientIntoForm(id) {
    const c = state.clients.find((item) => item.id === id)
    if (!c) return
    document.getElementById("client-id").value = c.id
    document.getElementById("client-name").value = c.name || ""
    document.getElementById("client-send-method").value = SEND_METHODS.includes(c.sendMethod)
      ? c.sendMethod
      : "Web発行"
    document.getElementById("client-honorific").value = c.honorific ?? "御中"
    document.getElementById("client-contact").value = c.contact || ""
    document.getElementById("client-email").value = c.email || ""
    document.getElementById("client-address").value = c.address || ""
    document.getElementById("client-term").value = c.term || ""
    document.getElementById("btn-save-client").textContent = "取引先を更新"
    document.getElementById("client-edit-banner-text").textContent = `編集中：${c.name}`
    document.getElementById("client-edit-banner").classList.remove("hidden")
  }

  function renderCompanyForm() {
    document.getElementById("company-name").value = state.company.name || ""
    document.getElementById("company-invoice-no").value = state.company.invoiceNo || ""
    document.getElementById("company-address").value = state.company.address || ""
    document.getElementById("company-tel").value = state.company.tel || ""
    document.getElementById("company-bank").value = state.company.bankInfo || ""
  }

  // ---------- Printable Invoice Preview Modal ----------

  function openPreviewModal(docId) {
    const doc = state.documents.find((d) => d.id === docId)
    if (!doc) return

    const clientMaster = state.clients.find((c) => c.id === doc.clientId)
    const totals = calcDocTotals(doc)
    const regNo = doc.invoiceNo || state.company.invoiceNo || ""
    const amountLabel =
      doc.docType === "納品書"
        ? "納品合計金額（税込）"
        : doc.docType === "支払明細"
          ? "お支払合計金額（税込）"
          : "ご請求金額（税込）"

    const sheet = document.getElementById("print-sheet")
    sheet.innerHTML = `
      <div class="sheet-header">
        <h2 class="sheet-doc-type">${escapeHtml(doc.docType || "請求書")}</h2>
        <div class="sheet-meta-right">
          <div>帳票番号：<strong>${escapeHtml(doc.docNumber)}</strong></div>
          <div>発行日：${escapeHtml(doc.issueDate || "-")}</div>
          ${doc.dueDate ? `<div>お支払期日：${escapeHtml(doc.dueDate)}</div>` : ""}
          <div>送付方法：${escapeHtml(doc.sendMethod || "Web発行")}（${escapeHtml(doc.status)}）</div>
        </div>
      </div>

      <div class="sheet-parties">
        <div>
          <div class="sheet-client-name">
            ${escapeHtml(doc.clientName)}${doc.clientHonorific ? `　${escapeHtml(doc.clientHonorific)}` : ""}
          </div>
          ${clientMaster?.address ? `<div>${escapeHtml(clientMaster.address)}</div>` : ""}
          ${clientMaster?.contact ? `<div>ご担当：${escapeHtml(clientMaster.contact)}</div>` : ""}
          ${clientMaster?.email ? `<div>送付先：${escapeHtml(clientMaster.email)}</div>` : ""}
          <div style="margin-top: 8px;"><strong>件名：</strong>${escapeHtml(doc.subject)}</div>
        </div>
        <div class="sheet-issuer">
          <div class="sheet-issuer-name">${escapeHtml(state.company.name || "（発行元未設定）")}</div>
          ${regNo ? `<div>登録番号：${escapeHtml(regNo)}</div>` : ""}
          ${state.company.address ? `<div>${escapeHtml(state.company.address)}</div>` : ""}
          ${state.company.tel ? `<div>${escapeHtml(state.company.tel)}</div>` : ""}
        </div>
      </div>

      <div class="sheet-summary-box">
        <div>
          <div style="font-size:0.82rem;color:#475569;">${amountLabel}</div>
          <div class="sheet-grand-total">${formatYen(totals.total)}</div>
        </div>
        <div style="font-size:0.82rem;color:#475569;">
          （税抜 ${formatYen(totals.subtotal)} ＋ 消費税 ${formatYen(totals.tax)}）
        </div>
      </div>

      <div class="sheet-table-wrap">
        <table class="sheet-table">
          <thead>
            <tr>
              <th>品目・内容</th>
              <th class="num" style="width:64px;">数量</th>
              <th class="num" style="width:104px;">単価（税抜）</th>
              <th class="num" style="width:68px;">税率</th>
              <th class="num" style="width:112px;">金額（税抜）</th>
            </tr>
          </thead>
          <tbody>
            ${(doc.items || [])
              .map(
                (item) => `
                <tr>
                  <td>${escapeHtml(item.name)}</td>
                  <td class="num">${Number(item.qty).toLocaleString("ja-JP")}</td>
                  <td class="num">${formatYen(item.unitPrice)}</td>
                  <td class="num">${Number(item.taxRate ?? 10)}%</td>
                  <td class="num">${formatYen(calcItemSubtotal(item))}</td>
                </tr>
              `,
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <table class="sheet-totals">
        <tbody>
          <tr>
            <th>小計（税抜）</th>
            <td>${formatYen(totals.subtotal)}</td>
          </tr>
          ${
            totals.sub10 > 0
              ? `<tr><th>10%対象（税抜 ${formatYen(totals.sub10)}）消費税</th><td>${formatYen(totals.tax10)}</td></tr>`
              : ""
          }
          ${
            totals.sub8 > 0
              ? `<tr><th>軽減8%対象（税抜 ${formatYen(totals.sub8)}）消費税</th><td>${formatYen(totals.tax8)}</td></tr>`
              : ""
          }
          <tr class="is-grand">
            <th>合計金額（税込）</th>
            <td>${formatYen(totals.total)}</td>
          </tr>
        </tbody>
      </table>

      ${
        doc.bankInfo
          ? `
          <div class="sheet-box">
            <div class="sheet-box-title">お振込先</div>
            <div>${escapeHtml(doc.bankInfo)}</div>
          </div>
        `
          : ""
      }

      ${
        doc.notes
          ? `
          <div class="sheet-box">
            <div class="sheet-box-title">備考</div>
            <div>${escapeHtml(doc.notes)}</div>
          </div>
        `
          : ""
      }
    `

    document.getElementById("preview-modal-title").textContent =
      `印刷プレビュー：${doc.docNumber}（${doc.docType || "請求書"}）`
    document.getElementById("preview-modal").classList.remove("hidden")
  }

  function closePreviewModal() {
    document.getElementById("preview-modal").classList.add("hidden")
  }

  // ---------- CSV / JSON Export & Import ----------

  function csvEscape(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportCsv() {
    const headers = [
      "帳票番号",
      "帳票種別",
      "送付状態",
      "送付方法",
      "送付日時",
      "取引先名",
      "件名",
      "発行日",
      "支払期日",
      "インボイス登録番号",
      "小計(税抜)",
      "消費税(10%)",
      "消費税(8%)",
      "合計(税込)",
      "品目明細",
      "振込先",
      "備考",
    ]
    const rows = state.documents.map((d) => {
      const totals = calcDocTotals(d)
      const itemsText = (d.items || [])
        .map((i) => `${i.name}:${i.qty}x${i.unitPrice}(${Number(i.taxRate ?? 10)}%)`)
        .join(" / ")
      return [
        d.docNumber,
        d.docType,
        d.status,
        d.sendMethod,
        formatDateTimeShort(d.sentAt),
        `${d.clientName}${d.clientHonorific ? ` ${d.clientHonorific}` : ""}`,
        d.subject,
        d.issueDate,
        d.dueDate,
        d.invoiceNo || state.company.invoiceNo || "",
        totals.subtotal,
        totals.tax10,
        totals.tax8,
        totals.total,
        itemsText,
        d.bankInfo,
        d.notes,
      ]
        .map(csvEscape)
        .join(",")
    })

    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `rakurakumeisai-daitai-ledger-${todayIso()}.csv`)
    showToast(`CSV（${state.documents.length}件）をダウンロードしました。`)
  }

  function exportJson() {
    const json = JSON.stringify(state, null, 2)
    const blob = new Blob([json], { type: "application/json;charset=utf-8;" })
    downloadBlob(blob, `rakurakumeisai-daitai-backup-${todayIso()}.json`)
    showToast("JSONバックアップを保存しました。")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !Array.isArray(parsed.documents) ||
        !Array.isArray(parsed.clients)
      ) {
        showToast("JSONの形式が正しくありません（documents / clients が必要です）。")
        return
      }
      const ok = window.confirm(
        `現在のデータを上書きしてJSONを復元しますか？\n（復元対象：帳票${parsed.documents.length}件・取引先${parsed.clients.length}社）`,
      )
      if (!ok) return

      state = normalizeState(parsed)
      await saveState()
      resetDocumentForm()
      resetClientForm()
      renderAll()
      showToast("JSONからデータを復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    }
  }

  async function handleReseedSample() {
    const ok = window.confirm(
      "現在のデータを初期サンプルデータ（帳票6件・取引先6社・自社設定）で上書きしますか？",
    )
    if (!ok) return
    state = createInitialSeed()
    await saveState()
    resetDocumentForm()
    resetClientForm()
    renderAll()
    showToast("サンプルデータ（6件）を再投入しました。")
  }

  async function handleResetAll() {
    const ok = window.confirm(
      "すべての帳票・取引先マスタ・自社設定を完全に削除し、0件へ初期化しますか？\nこの操作は取り消せません。",
    )
    if (!ok) return
    state = createEmptyState()
    await saveState()
    resetDocumentForm()
    resetClientForm()
    renderAll()
    showToast("全データを0件に初期化しました。")
  }

  // ---------- Render All ----------

  function renderAll() {
    renderDocumentList()
    renderClientList()
    renderCompanyForm()
    populateClientSelect()
    updateStorageBarUI()
  }

  // ---------- Event Binding ----------

  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header new button
    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetDocumentForm()
      switchTab("form")
      window.scrollTo({ top: 0, behavior: "smooth" })
    })

    // Folder sync buttons
    document.getElementById("btn-pick-folder-top").addEventListener("click", pickSaveFolder)
    document.getElementById("btn-pick-folder").addEventListener("click", pickSaveFolder)
    document.getElementById("btn-reconnect-folder-top").addEventListener("click", reconnectFolder)
    document.getElementById("btn-reconnect-folder").addEventListener("click", reconnectFolder)
    document.getElementById("btn-disconnect-folder-top").addEventListener("click", disconnectFolder)
    document.getElementById("btn-disconnect-folder").addEventListener("click", disconnectFolder)

    // Filters
    document.getElementById("filter-search").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderDocumentList()
    })
    document.getElementById("filter-method").addEventListener("change", (e) => {
      filters.sendMethod = e.target.value
      renderDocumentList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderDocumentList()
    })
    document.getElementById("filter-sort").addEventListener("change", (e) => {
      filters.sort = e.target.value
      renderDocumentList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.search = ""
      filters.sendMethod = ""
      filters.status = ""
      filters.sort = "issueDateDesc"
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-method").value = ""
      document.getElementById("filter-status").value = ""
      document.getElementById("filter-sort").value = "issueDateDesc"
      renderDocumentList()
    })

    // Status chips
    document.getElementById("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      document.getElementById("filter-status").value = filters.status
      renderDocumentList()
    })

    // Bulk mark sent
    document.getElementById("btn-bulk-send-visible").addEventListener("click", async () => {
      const targets = getFilteredDocuments().filter((d) => d.status === "未送付")
      if (targets.length === 0) return
      const ok = window.confirm(
        `現在表示されている未送付の帳票 ${targets.length} 件をまとめて「送付済」にしますか？`,
      )
      if (!ok) return
      const now = new Date().toISOString()
      for (const doc of targets) {
        doc.status = "送付済"
        doc.sentAt = now
      }
      await saveState()
      renderDocumentList()
      showToast(`${targets.length}件の帳票を一括で「送付済」に更新しました。`)
    })

    // Document list actions
    document.getElementById("doc-list").addEventListener("click", async (e) => {
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const act = emptyBtn.dataset.emptyAction
        if (act === "new") {
          resetDocumentForm()
          switchTab("form")
        } else if (act === "reseed") {
          await handleReseedSample()
        } else if (act === "reset-filters") {
          document.getElementById("btn-reset-filters").click()
        }
        return
      }

      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      const target = state.documents.find((d) => d.id === id)
      if (!target) return

      if (action === "mark-sent") {
        target.status = "送付済"
        target.sentAt = new Date().toISOString()
        await saveState()
        renderDocumentList()
        showToast(`「${target.docNumber}」を送付済にしました。`)
      } else if (action === "mark-unsent") {
        target.status = "未送付"
        target.sentAt = ""
        await saveState()
        renderDocumentList()
        showToast(`「${target.docNumber}」を未送付に戻しました。`)
      } else if (action === "preview") {
        openPreviewModal(id)
      } else if (action === "edit") {
        loadDocumentIntoForm(id)
      } else if (action === "delete") {
        const ok = window.confirm(
          `帳票「${target.docNumber}（${target.subject}）」を削除しますか？\nこの操作は取り消せません。`,
        )
        if (!ok) return
        state.documents = state.documents.filter((d) => d.id !== id)
        if (document.getElementById("doc-id").value === id) {
          resetDocumentForm()
        }
        await saveState()
        renderDocumentList()
        showToast(`帳票「${target.docNumber}」を削除しました。`)
      }
    })

    // Document form events
    document.getElementById("doc-type").addEventListener("change", (e) => {
      if (!document.getElementById("doc-id").value) {
        document.getElementById("doc-number").value = suggestDocNumber(e.target.value)
      }
    })

    document.getElementById("doc-client-select").addEventListener("change", (e) => {
      const cli = state.clients.find((c) => c.id === e.target.value)
      if (!cli) return
      document.getElementById("doc-client-name").value = cli.name
      document.getElementById("doc-client-honorific").value = cli.honorific ?? "御中"
      if (SEND_METHODS.includes(cli.sendMethod)) {
        document.getElementById("doc-send-method").value = cli.sendMethod
      }
    })

    document.getElementById("btn-fill-company-bank").addEventListener("click", () => {
      document.getElementById("doc-bank").value = state.company.bankInfo || ""
      document.getElementById("doc-invoice-no").value = state.company.invoiceNo || ""
      showToast("自社設定の振込先口座とインボイス登録番号を反映しました。")
    })

    document.getElementById("btn-add-item-row").addEventListener("click", () => {
      const container = document.getElementById("line-items-container")
      container.appendChild(
        createLineItemRowElement({ name: "", qty: 1, unitPrice: 0, taxRate: 10 }),
      )
      recalculateFormTotals()
    })

    const lineItemsContainer = document.getElementById("line-items-container")
    lineItemsContainer.addEventListener("input", (e) => {
      if (e.target.classList.contains("item-qty") || e.target.classList.contains("item-price")) {
        recalculateFormTotals()
      }
    })
    lineItemsContainer.addEventListener("change", (e) => {
      if (e.target.classList.contains("item-tax")) {
        recalculateFormTotals()
      }
    })
    lineItemsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-remove-item")
      if (!btn) return
      const rows = lineItemsContainer.querySelectorAll(".line-item-row")
      if (rows.length <= 1) {
        showToast("品目明細は最低1行必要です。")
        return
      }
      btn.closest(".line-item-row").remove()
      recalculateFormTotals()
    })

    document.getElementById("doc-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      await saveDocumentFromForm(false)
    })

    document.getElementById("btn-save-and-preview").addEventListener("click", async () => {
      await saveDocumentFromForm(true)
    })

    document.getElementById("btn-cancel-doc-edit").addEventListener("click", () => {
      if (window.confirm("編集中の内容を破棄して新規作成フォームへ戻りますか？")) {
        resetDocumentForm()
      }
    })

    document.getElementById("btn-clear-doc-form").addEventListener("click", () => {
      if (window.confirm("入力中のフォーム内容をクリアしますか？")) {
        resetDocumentForm()
      }
    })

    // Client master events
    document.getElementById("client-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-client-action]")
      if (!btn) return
      const action = btn.dataset.clientAction
      const id = btn.dataset.id

      if (action === "edit") {
        loadClientIntoForm(id)
      } else if (action === "delete") {
        const target = state.clients.find((c) => c.id === id)
        if (!target) return
        const ok = window.confirm(`取引先「${target.name}」をマスタから削除しますか？`)
        if (!ok) return
        state.clients = state.clients.filter((c) => c.id !== id)
        if (document.getElementById("client-id").value === id) {
          resetClientForm()
        }
        await saveState()
        renderClientList()
        populateClientSelect()
        showToast(`取引先「${target.name}」を削除しました。`)
      }
    })

    document.getElementById("client-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const id = document.getElementById("client-id").value.trim()
      const name = document.getElementById("client-name").value.trim()
      if (!name) return

      const record = {
        id: id || uid("cli"),
        name,
        sendMethod: document.getElementById("client-send-method").value,
        honorific: document.getElementById("client-honorific").value,
        contact: document.getElementById("client-contact").value.trim(),
        email: document.getElementById("client-email").value.trim(),
        address: document.getElementById("client-address").value.trim(),
        term: document.getElementById("client-term").value.trim(),
      }

      if (id) {
        const idx = state.clients.findIndex((c) => c.id === id)
        if (idx >= 0) state.clients[idx] = record
        showToast(`取引先「${record.name}」を更新しました。`)
      } else {
        state.clients.push(record)
        showToast(`取引先「${record.name}」を追加しました。`)
      }

      await saveState()
      resetClientForm()
      renderClientList()
      populateClientSelect()
    })

    document.getElementById("btn-cancel-client-edit").addEventListener("click", resetClientForm)
    document.getElementById("btn-reset-client-form").addEventListener("click", resetClientForm)

    // Company form events
    document.getElementById("company-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      state.company = {
        name: document.getElementById("company-name").value.trim(),
        invoiceNo: document.getElementById("company-invoice-no").value.trim(),
        address: document.getElementById("company-address").value.trim(),
        tel: document.getElementById("company-tel").value.trim(),
        bankInfo: document.getElementById("company-bank").value.trim(),
      }
      await saveState()
      showToast("自社発行元・インボイス設定を保存しました。")
    })

    // Data tab actions
    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJson)
    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files?.[0]
      await importJsonFile(file)
      e.target.value = ""
    })
    document.getElementById("btn-reseed-sample").addEventListener("click", handleReseedSample)
    document.getElementById("btn-reset-all").addEventListener("click", handleResetAll)

    // Preview modal events
    document.getElementById("btn-print-now").addEventListener("click", () => {
      window.print()
    })
    document.getElementById("btn-close-preview").addEventListener("click", closePreviewModal)
    document.getElementById("preview-modal").addEventListener("click", (e) => {
      if (e.target.id === "preview-modal") {
        closePreviewModal()
      }
    })
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closePreviewModal()
      }
    })
  }

  // ---------- Init ----------

  async function init() {
    state = loadFromLocalStorage()
    bindEvents()
    resetDocumentForm()
    renderAll()
    await initFolderSync()
  }

  init()
})()
