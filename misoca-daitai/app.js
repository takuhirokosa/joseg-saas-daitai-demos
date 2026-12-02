;(() => {
  "use strict"

  const STORAGE_KEY = "misoca_daitai_demo_v1"
  const IDB_NAME = "misoca_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_KEY = "autoSaveDir"
  const AUTO_SAVE_FILENAME = "misoca-daitai-data.json"

  const DOC_TYPES = ["請求書", "見積書", "納品書"]
  const DOC_STATUSES = ["下書き", "送付済", "入金済"]

  const STATUS_META = {
    下書き: { color: "#64748b", cardClass: "status-draft", badgeClass: "badge-status-draft" },
    送付済: { color: "#0369a1", cardClass: "status-sent", badgeClass: "badge-status-sent" },
    入金済: { color: "#15803d", cardClass: "status-paid", badgeClass: "badge-status-paid" },
  }

  const TYPE_BADGE_CLASS = {
    請求書: "badge-type-invoice",
    見積書: "badge-type-quote",
    納品書: "badge-type-delivery",
  }

  const TYPE_PREFIX = {
    請求書: "INV",
    見積書: "EST",
    納品書: "DLV",
  }

  let state = createInitialSeed()
  let currentTab = "list"
  let dirHandle = null
  let folderState = "local" // "local" | "connected" | "reconnect" | "unsupported"
  let toastTimer = null

  const filters = {
    search: "",
    docType: "",
    status: "",
    sort: "issueDateDesc",
  }

  // ---------- Seed Data ----------

  function createInitialSeed() {
    const companies = [
      {
        id: "comp-1",
        name: "合同会社あおばデジタルスタジオ",
        invoiceNo: "T1234567890123",
        address: "〒150-0001 東京都渋谷区神宮前2-14-8 青葉ビル3F",
        bankInfo: "みずほ銀行 渋谷支店 普通 1234567 カ）アオバデジタルスタジオ",
      },
    ]

    const clients = [
      {
        id: "cli-1",
        name: "株式会社さくら商事",
        honorific: "御中",
        contact: "経理部 佐藤様",
        address: "〒104-0061 東京都中央区銀座4-10-5 銀座ビル6F",
      },
      {
        id: "cli-2",
        name: "有限会社みどり製作所",
        honorific: "御中",
        contact: "製造管理課 鈴木様",
        address: "〒222-0033 神奈川県横浜市港北区新横浜2-5-12",
      },
      {
        id: "cli-3",
        name: "合同会社ひかりコンサルティング",
        honorific: "御中",
        contact: "代表社員 田中様",
        address: "〒530-0001 大阪府大阪市北区梅田1-8-17",
      },
      {
        id: "cli-4",
        name: "高橋デザイン事務所",
        honorific: "様",
        contact: "代表 高橋様",
        address: "〒160-0022 東京都新宿区新宿3-15-9",
      },
    ]

    const defaultBank = companies[0].bankInfo

    const documents = [
      {
        id: "doc-1",
        docNumber: "INV-2026-001",
        docType: "請求書",
        subject: "コーポレートサイト改修およびスマホ対応一式",
        clientId: "cli-1",
        clientName: "株式会社さくら商事",
        clientHonorific: "御中",
        companyId: "comp-1",
        issueDate: "2026-04-30",
        dueDate: "2026-05-31",
        status: "入金済",
        items: [
          { name: "トップ・下層ページデザイン改修", qty: 1, unitPrice: 180000 },
          { name: "レスポンシブ実装・表示速度改善", qty: 1, unitPrice: 120000 },
        ],
        bankInfo: defaultBank,
        notes: "振込手数料は貴社にてご負担をお願いいたします。",
      },
      {
        id: "doc-2",
        docNumber: "INV-2026-002",
        docType: "請求書",
        subject: "月額Web保守・サーバー運用費（2026年5月分）",
        clientId: "cli-2",
        clientName: "有限会社みどり製作所",
        clientHonorific: "御中",
        companyId: "comp-1",
        issueDate: "2026-05-01",
        dueDate: "2026-05-31",
        status: "送付済",
        items: [
          { name: "Webサイト定額保守・軽微更新", qty: 1, unitPrice: 45000 },
          { name: "SSL更新・定期バックアップ監視", qty: 1, unitPrice: 15000 },
        ],
        bankInfo: defaultBank,
        notes: "毎月月末締め・翌月末払い契約分となります。",
      },
      {
        id: "doc-3",
        docNumber: "INV-2026-003",
        docType: "請求書",
        subject: "業務効率化ツール導入コンサルティング（第1期）",
        clientId: "cli-3",
        clientName: "合同会社ひかりコンサルティング",
        clientHonorific: "御中",
        companyId: "comp-1",
        issueDate: "2026-05-10",
        dueDate: "2026-06-10",
        status: "送付済",
        items: [
          { name: "業務フロー棚卸し・要件整理（2回）", qty: 2, unitPrice: 80000 },
          { name: "管理画面プロトタイプ構築", qty: 1, unitPrice: 140000 },
        ],
        bankInfo: defaultBank,
        notes: "検収完了後のご請求書となります。",
      },
      {
        id: "doc-4",
        docNumber: "EST-2026-004",
        docType: "見積書",
        subject: "採用特設ランディングページ新規制作のお見積り",
        clientId: "cli-1",
        clientName: "株式会社さくら商事",
        clientHonorific: "御中",
        companyId: "comp-1",
        issueDate: "2026-05-12",
        dueDate: "2026-06-12",
        status: "送付済",
        items: [
          { name: "構成企画・ワイヤーフレーム作成", qty: 1, unitPrice: 80000 },
          { name: "LPデザイン・HTML/CSSコーディング", qty: 1, unitPrice: 220000 },
          { name: "エントリーフォーム実装・動作確認", qty: 1, unitPrice: 40000 },
        ],
        bankInfo: defaultBank,
        notes: "本お見積りの有効期限は発行日より1か月間とさせていただきます。",
      },
      {
        id: "doc-5",
        docNumber: "INV-2026-005",
        docType: "請求書",
        subject: "プロモーション用バナー制作（5点）",
        clientId: "cli-4",
        clientName: "高橋デザイン事務所",
        clientHonorific: "様",
        companyId: "comp-1",
        issueDate: "2026-05-15",
        dueDate: "2026-06-30",
        status: "下書き",
        items: [{ name: "SNS広告用バナーデザイン制作", qty: 5, unitPrice: 12000 }],
        bankInfo: defaultBank,
        notes: "最終データ納品後に送付予定のドラフトです。",
      },
      {
        id: "doc-6",
        docNumber: "DLV-2026-006",
        docType: "納品書",
        subject: "社内マニュアルPDF化およびテンプレート納品一式",
        clientId: "cli-2",
        clientName: "有限会社みどり製作所",
        clientHonorific: "御中",
        companyId: "comp-1",
        issueDate: "2026-05-14",
        dueDate: "2026-05-31",
        status: "送付済",
        items: [
          { name: "マニュアル構成整理・執筆補助", qty: 1, unitPrice: 55000 },
          { name: "PDFレイアウト調整・納品データ作成", qty: 1, unitPrice: 35000 },
        ],
        bankInfo: "",
        notes: "データ納品完了分。別途請求書を発行いたします。",
      },
    ]

    return {
      version: 1,
      activeCompanyId: "comp-1",
      companies,
      clients,
      documents,
      updatedAt: new Date().toISOString(),
    }
  }

  function createEmptyState() {
    return {
      version: 1,
      activeCompanyId: "",
      companies: [],
      clients: [],
      documents: [],
      updatedAt: new Date().toISOString(),
    }
  }

  // ---------- Helpers ----------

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

  function todayIso() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function endOfNextMonthIso(baseIso) {
    const base = baseIso ? new Date(`${baseIso}T00:00:00`) : new Date()
    if (Number.isNaN(base.getTime())) return todayIso()
    const d = new Date(base.getFullYear(), base.getMonth() + 2, 0)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }

  function calcItemSubtotal(item) {
    const qty = Number(item.qty) || 0
    const unitPrice = Number(item.unitPrice) || 0
    return Math.floor(qty * unitPrice)
  }

  function calcDocTotals(doc) {
    const items = Array.isArray(doc.items) ? doc.items : []
    const subtotal = items.reduce((sum, item) => sum + calcItemSubtotal(item), 0)
    const tax = Math.floor(subtotal * 0.1)
    const total = subtotal + tax
    return { subtotal, tax, total }
  }

  function suggestDocNumber(docType) {
    const prefix = TYPE_PREFIX[docType] || "DOC"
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

  function getActiveCompany() {
    if (!state.companies.length) return null
    return state.companies.find((c) => c.id === state.activeCompanyId) || state.companies[0]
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

  // ---------- Persistence (localStorage + File System Access API) ----------

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createInitialSeed()
    const companies = Array.isArray(raw.companies) ? raw.companies : []
    const clients = Array.isArray(raw.clients) ? raw.clients : []
    const documents = Array.isArray(raw.documents) ? raw.documents : []
    const activeCompanyId = companies.some((c) => c.id === raw.activeCompanyId)
      ? raw.activeCompanyId
      : companies[0]?.id || ""
    return {
      version: 1,
      activeCompanyId,
      companies,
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
      // file does not exist yet; write current state on next save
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
    currentTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // ---------- Render: KPIs & List ----------

  function renderKpis() {
    const docs = state.documents
    const invoices = docs.filter((d) => d.docType === "請求書")
    const invoiceTotal = invoices.reduce((sum, d) => sum + calcDocTotals(d).total, 0)
    const paidTotal = invoices
      .filter((d) => d.status === "入金済")
      .reduce((sum, d) => sum + calcDocTotals(d).total, 0)
    const unpaidCount = invoices.filter((d) => d.status !== "入金済").length

    document.getElementById("kpi-total-count").textContent = `${docs.length}件`
    document.getElementById("kpi-invoice-total").textContent = formatYen(invoiceTotal)
    document.getElementById("kpi-paid-total").textContent = formatYen(paidTotal)
    document.getElementById("kpi-unpaid-count").textContent = `${unpaidCount}件`
  }

  function renderStatusChips() {
    const container = document.getElementById("status-chips")
    const counts = { "": state.documents.length }
    for (const s of DOC_STATUSES) {
      counts[s] = state.documents.filter((d) => d.status === s).length
    }

    const chips = [
      { value: "", label: `すべて (${counts[""]})`, color: "#0f766e" },
      ...DOC_STATUSES.map((s) => ({
        value: s,
        label: `${s} (${counts[s]})`,
        color: STATUS_META[s].color,
      })),
    ]

    container.innerHTML = chips
      .map(
        (c) => `
        <button type="button" class="chip-btn ${filters.status === c.value ? "active" : ""}" data-chip-status="${escapeHtml(c.value)}">
          <span class="chip-dot" style="background:${c.color}"></span>
          ${escapeHtml(c.label)}
        </button>
      `,
      )
      .join("")
  }

  function getFilteredDocuments() {
    const q = filters.search.trim().toLowerCase()
    let list = state.documents.filter((d) => {
      if (filters.docType && d.docType !== filters.docType) return false
      if (filters.status && d.status !== filters.status) return false
      if (q) {
        const itemText = (d.items || []).map((i) => i.name).join(" ")
        const hay =
          `${d.docNumber} ${d.docType} ${d.subject} ${d.clientName} ${d.notes} ${itemText}`.toLowerCase()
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

    const container = document.getElementById("doc-list")
    if (state.documents.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されている書類はまだありません（0件）。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">＋ 最初の書類を作成する</button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">サンプルデータを再投入</button>
          </div>
        </div>
      `
      return
    }

    const filtered = getFilteredDocuments()
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>検索・絞り込み条件に一致する書類がありません。</p>
          <button type="button" class="btn btn-sm" data-empty-action="reset-filters">絞り込み条件をリセット</button>
        </div>
      `
      return
    }

    const today = todayIso()

    container.innerHTML = filtered
      .map((doc) => {
        const totals = calcDocTotals(doc)
        const sMeta = STATUS_META[doc.status] || STATUS_META["下書き"]
        const typeBadge = TYPE_BADGE_CLASS[doc.docType] || "badge-type-delivery"
        const isOverdue =
          doc.docType === "請求書" && doc.status !== "入金済" && doc.dueDate && doc.dueDate < today
        const itemSummary = (doc.items || [])
          .map((i) => `${i.name}（${i.qty}×${formatYen(i.unitPrice)}）`)
          .join(" / ")

        return `
          <article class="record-card ${sMeta.cardClass}" data-doc-id="${escapeHtml(doc.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(doc.docNumber || "番号未設定")}</div>
                <h3 class="record-title">${escapeHtml(doc.subject)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${typeBadge}">${escapeHtml(doc.docType)}</span>
                <span class="badge ${sMeta.badgeClass}">${escapeHtml(doc.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">取引先</span>
                <span class="meta-value">${escapeHtml(doc.clientName)}${doc.clientHonorific ? ` ${escapeHtml(doc.clientHonorific)}` : ""}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">合計金額（税込）</span>
                <span class="meta-value is-amount">${formatYen(totals.total)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">発行日</span>
                <span class="meta-value">${escapeHtml(doc.issueDate || "-")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">${doc.docType === "見積書" ? "有効期限" : "支払期限"}</span>
                <span class="meta-value ${isOverdue ? "is-overdue" : ""}">
                  ${escapeHtml(doc.dueDate || "-")}${isOverdue ? "（期限超過）" : ""}
                </span>
              </div>
            </div>

            ${
              itemSummary
                ? `<div class="record-memo"><strong>明細：</strong>${escapeHtml(itemSummary)}</div>`
                : ""
            }

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="meta-label" for="qs-${escapeHtml(doc.id)}">ステータス変更</label>
                <select id="qs-${escapeHtml(doc.id)}" class="quick-status-select" data-action="quick-status" data-id="${escapeHtml(doc.id)}">
                  ${DOC_STATUSES.map(
                    (st) =>
                      `<option value="${escapeHtml(st)}" ${doc.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="btn-row">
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

  function populateFormSelects() {
    const clientSelect = document.getElementById("doc-client-select")
    const prevClientVal = clientSelect.value
    clientSelect.innerHTML = `
      <option value="">-- マスタから選ぶ（または下欄に直接入力） --</option>
      ${state.clients
        .map(
          (c) =>
            `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}${c.honorific ? ` ${escapeHtml(c.honorific)}` : ""}</option>`,
        )
        .join("")}
    `
    if (state.clients.some((c) => c.id === prevClientVal)) {
      clientSelect.value = prevClientVal
    }

    const companySelect = document.getElementById("doc-company-select")
    const prevCompVal = companySelect.value
    if (state.companies.length === 0) {
      companySelect.innerHTML = `<option value="">（自社発行元情報が未登録です）</option>`
    } else {
      companySelect.innerHTML = state.companies
        .map(
          (c) =>
            `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}${c.invoiceNo ? `（${escapeHtml(c.invoiceNo)}）` : ""}</option>`,
        )
        .join("")
      if (state.companies.some((c) => c.id === prevCompVal)) {
        companySelect.value = prevCompVal
      } else if (state.activeCompanyId) {
        companySelect.value = state.activeCompanyId
      }
    }
  }

  function createLineItemRowElement(item = { name: "", qty: 1, unitPrice: 0 }) {
    const row = document.createElement("div")
    row.className = "line-item-row"
    row.innerHTML = `
      <div class="field-group item-name-col">
        <label class="field-label">品目・内容<span class="req">*</span></label>
        <input type="text" class="item-name" required value="${escapeHtml(item.name)}" placeholder="例：Webサイトデザイン制作" />
      </div>
      <div class="field-group">
        <label class="field-label">数量</label>
        <input type="number" class="item-qty" min="0" step="1" value="${escapeHtml(item.qty)}" />
      </div>
      <div class="field-group">
        <label class="field-label">単価（税抜）</label>
        <input type="number" class="item-price" min="0" step="1" value="${escapeHtml(item.unitPrice)}" />
      </div>
      <div class="field-group item-subtotal-col">
        <label class="field-label">小計（税抜）</label>
        <div class="line-item-subtotal">${formatYen(calcItemSubtotal(item))}</div>
      </div>
      <div class="item-remove-col">
        <button type="button" class="btn btn-danger btn-sm btn-remove-item" title="この明細行を削除">削除</button>
      </div>
    `
    return row
  }

  function renderLineItems(items) {
    const container = document.getElementById("line-items-container")
    container.innerHTML = ""
    const list = items && items.length ? items : [{ name: "", qty: 1, unitPrice: 0 }]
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
      items.push({ name, qty, unitPrice })
    })
    return items
  }

  function recalculateFormTotals() {
    const rows = document.querySelectorAll("#line-items-container .line-item-row")
    let subtotal = 0
    rows.forEach((row) => {
      const qty = Number(row.querySelector(".item-qty").value) || 0
      const unitPrice = Number(row.querySelector(".item-price").value) || 0
      const lineSub = Math.floor(qty * unitPrice)
      subtotal += lineSub
      row.querySelector(".line-item-subtotal").textContent = formatYen(lineSub)
    })
    const tax = Math.floor(subtotal * 0.1)
    const total = subtotal + tax
    document.getElementById("calc-subtotal").textContent = formatYen(subtotal)
    document.getElementById("calc-tax").textContent = formatYen(tax)
    document.getElementById("calc-total").textContent = formatYen(total)
  }

  function resetDocumentForm(defaultType = "請求書") {
    populateFormSelects()
    const issue = todayIso()
    const activeComp = getActiveCompany()

    document.getElementById("doc-id").value = ""
    document.getElementById("doc-type").value = defaultType
    document.getElementById("doc-number").value = suggestDocNumber(defaultType)
    document.getElementById("doc-subject").value = ""
    document.getElementById("doc-client-select").value = ""
    document.getElementById("doc-client-name").value = ""
    document.getElementById("doc-client-honorific").value = "御中"
    document.getElementById("doc-issue-date").value = issue
    document.getElementById("doc-due-date").value = endOfNextMonthIso(issue)
    document.getElementById("doc-status").value = "下書き"
    document.getElementById("doc-company-select").value = activeComp ? activeComp.id : ""
    document.getElementById("doc-bank").value = activeComp ? activeComp.bankInfo || "" : ""
    document.getElementById("doc-notes").value = "振込手数料は貴社にてご負担をお願いいたします。"

    renderLineItems([{ name: "", qty: 1, unitPrice: 0 }])

    document.getElementById("form-heading").textContent = "新規書類を作成"
    document.getElementById("btn-save-doc").textContent = "書類を保存"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function loadDocumentIntoForm(docId) {
    const doc = state.documents.find((d) => d.id === docId)
    if (!doc) return
    populateFormSelects()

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
    document.getElementById("doc-client-name").value = doc.clientName || ""
    document.getElementById("doc-client-honorific").value = doc.clientHonorific ?? "御中"
    document.getElementById("doc-issue-date").value = doc.issueDate || todayIso()
    document.getElementById("doc-due-date").value = doc.dueDate || ""
    document.getElementById("doc-status").value = DOC_STATUSES.includes(doc.status)
      ? doc.status
      : "下書き"
    document.getElementById("doc-company-select").value = state.companies.some(
      (c) => c.id === doc.companyId,
    )
      ? doc.companyId
      : getActiveCompany()?.id || ""
    document.getElementById("doc-bank").value = doc.bankInfo || ""
    document.getElementById("doc-notes").value = doc.notes || ""

    renderLineItems(doc.items)

    document.getElementById("form-heading").textContent = `書類を編集：${doc.docNumber}`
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
      showToast("明細行を1行以上入力してください。")
      return
    }

    const editId = document.getElementById("doc-id").value.trim()
    const record = {
      id: editId || uid("doc"),
      docNumber: document.getElementById("doc-number").value.trim(),
      docType: document.getElementById("doc-type").value,
      subject: document.getElementById("doc-subject").value.trim(),
      clientId: document.getElementById("doc-client-select").value,
      clientName: document.getElementById("doc-client-name").value.trim(),
      clientHonorific: document.getElementById("doc-client-honorific").value.trim(),
      companyId: document.getElementById("doc-company-select").value,
      issueDate: document.getElementById("doc-issue-date").value,
      dueDate: document.getElementById("doc-due-date").value,
      status: document.getElementById("doc-status").value,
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
      showToast(`書類「${record.docNumber}」を更新しました。`)
    } else {
      state.documents.unshift(record)
      showToast(`書類「${record.docNumber}」を作成しました。`)
    }

    await saveState()
    renderDocumentList()
    resetDocumentForm()
    switchTab("list")

    if (openPreviewAfter) {
      openPreviewModal(record.id)
    }
  }

  // ---------- Render: Master (Companies & Clients) ----------

  function renderCompanyList() {
    const container = document.getElementById("company-list")
    if (state.companies.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>自社発行元情報が未登録です。下のフォームから追加してください。</p>
        </div>
      `
      return
    }

    container.innerHTML = state.companies
      .map((c) => {
        const isActive = c.id === state.activeCompanyId
        return `
          <div class="master-item ${isActive ? "is-active" : ""}">
            <div class="master-info">
              <div class="master-name-row">
                <span class="master-name">${escapeHtml(c.name)}</span>
                ${isActive ? `<span class="badge badge-type-invoice">既定の発行元</span>` : ""}
              </div>
              <div class="master-desc">登録番号：${escapeHtml(c.invoiceNo || "未設定")}</div>
              <div class="master-desc">住所：${escapeHtml(c.address || "未設定")}</div>
              <div class="master-desc">振込先：${escapeHtml(c.bankInfo || "未設定")}</div>
            </div>
            <div class="btn-row">
              ${
                !isActive
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-company-action="activate" data-id="${escapeHtml(c.id)}">既定に設定</button>`
                  : ""
              }
              <button type="button" class="btn btn-sm" data-company-action="edit" data-id="${escapeHtml(c.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-company-action="delete" data-id="${escapeHtml(c.id)}">削除</button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function resetCompanyForm() {
    document.getElementById("company-id").value = ""
    document.getElementById("company-name").value = ""
    document.getElementById("company-invoice-no").value = ""
    document.getElementById("company-address").value = ""
    document.getElementById("company-bank").value = ""
    document.getElementById("btn-save-company").textContent = "自社情報を追加"
    document.getElementById("company-edit-banner").classList.add("hidden")
  }

  function loadCompanyIntoForm(id) {
    const c = state.companies.find((item) => item.id === id)
    if (!c) return
    document.getElementById("company-id").value = c.id
    document.getElementById("company-name").value = c.name || ""
    document.getElementById("company-invoice-no").value = c.invoiceNo || ""
    document.getElementById("company-address").value = c.address || ""
    document.getElementById("company-bank").value = c.bankInfo || ""
    document.getElementById("btn-save-company").textContent = "自社情報を更新"
    document.getElementById("company-edit-banner-text").textContent = `編集中：${c.name}`
    document.getElementById("company-edit-banner").classList.remove("hidden")
  }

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
      .map(
        (c) => `
        <div class="master-item">
          <div class="master-info">
            <div class="master-name-row">
              <span class="master-name">${escapeHtml(c.name)}${c.honorific ? ` ${escapeHtml(c.honorific)}` : ""}</span>
            </div>
            <div class="master-desc">担当者：${escapeHtml(c.contact || "未設定")}</div>
            <div class="master-desc">住所：${escapeHtml(c.address || "未設定")}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-client-action="edit" data-id="${escapeHtml(c.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-client-action="delete" data-id="${escapeHtml(c.id)}">削除</button>
          </div>
        </div>
      `,
      )
      .join("")
  }

  function resetClientForm() {
    document.getElementById("client-id").value = ""
    document.getElementById("client-name").value = ""
    document.getElementById("client-honorific").value = "御中"
    document.getElementById("client-contact").value = ""
    document.getElementById("client-address").value = ""
    document.getElementById("btn-save-client").textContent = "取引先を追加"
    document.getElementById("client-edit-banner").classList.add("hidden")
  }

  function loadClientIntoForm(id) {
    const c = state.clients.find((item) => item.id === id)
    if (!c) return
    document.getElementById("client-id").value = c.id
    document.getElementById("client-name").value = c.name || ""
    document.getElementById("client-honorific").value = c.honorific ?? "御中"
    document.getElementById("client-contact").value = c.contact || ""
    document.getElementById("client-address").value = c.address || ""
    document.getElementById("btn-save-client").textContent = "取引先を更新"
    document.getElementById("client-edit-banner-text").textContent = `編集中：${c.name}`
    document.getElementById("client-edit-banner").classList.remove("hidden")
  }

  // ---------- Printable Invoice Preview Modal ----------

  function openPreviewModal(docId) {
    const doc = state.documents.find((d) => d.id === docId)
    if (!doc) return

    const company = state.companies.find((c) => c.id === doc.companyId) || getActiveCompany()
    const clientMaster = state.clients.find((c) => c.id === doc.clientId)
    const totals = calcDocTotals(doc)
    const amountLabel =
      doc.docType === "見積書"
        ? "御見積金額（税込）"
        : doc.docType === "納品書"
          ? "納品合計金額（税込）"
          : "ご請求金額（税込）"
    const dueLabel = doc.docType === "見積書" ? "有効期限" : "お支払期限"

    const sheet = document.getElementById("print-sheet")
    sheet.innerHTML = `
      <div class="sheet-header">
        <h2 class="sheet-doc-type">${escapeHtml(doc.docType)}</h2>
        <div class="sheet-meta-right">
          <div>書類番号：<strong>${escapeHtml(doc.docNumber)}</strong></div>
          <div>発行日：${escapeHtml(doc.issueDate || "-")}</div>
          ${doc.dueDate ? `<div>${dueLabel}：${escapeHtml(doc.dueDate)}</div>` : ""}
        </div>
      </div>

      <div class="sheet-parties">
        <div>
          <div class="sheet-client-name">
            ${escapeHtml(doc.clientName)}${doc.clientHonorific ? `　${escapeHtml(doc.clientHonorific)}` : ""}
          </div>
          ${clientMaster?.address ? `<div>${escapeHtml(clientMaster.address)}</div>` : ""}
          ${clientMaster?.contact ? `<div>ご担当：${escapeHtml(clientMaster.contact)}</div>` : ""}
          <div style="margin-top: 8px;"><strong>件名：</strong>${escapeHtml(doc.subject)}</div>
        </div>
        <div class="sheet-issuer">
          ${
            company
              ? `
              <div class="sheet-issuer-name">${escapeHtml(company.name)}</div>
              ${company.invoiceNo ? `<div>登録番号：${escapeHtml(company.invoiceNo)}</div>` : ""}
              ${company.address ? `<div>${escapeHtml(company.address)}</div>` : ""}
            `
              : `<div class="sheet-issuer-name">（発行元情報未設定）</div>`
          }
        </div>
      </div>

      <div class="sheet-summary-box">
        <div>
          <div style="font-size:0.82rem;color:#475569;">${amountLabel}</div>
          <div class="sheet-grand-total">${formatYen(totals.total)}</div>
        </div>
        <div style="font-size:0.82rem;color:#475569;">
          （税抜 ${formatYen(totals.subtotal)} ＋ 消費税10% ${formatYen(totals.tax)}）
        </div>
      </div>

      <div class="sheet-table-wrap">
        <table class="sheet-table">
          <thead>
            <tr>
              <th>品目・内容</th>
              <th class="num" style="width:72px;">数量</th>
              <th class="num" style="width:110px;">単価（税抜）</th>
              <th class="num" style="width:120px;">金額（税抜）</th>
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
          <tr>
            <th>消費税（10%対象）</th>
            <td>${formatYen(totals.tax)}</td>
          </tr>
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
      `印刷プレビュー：${doc.docNumber}（${doc.docType}）`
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
      "書類番号",
      "書類種別",
      "ステータス",
      "件名",
      "取引先名",
      "発行日",
      "支払期限",
      "小計(税抜)",
      "消費税(10%)",
      "合計(税込)",
      "明細内容",
      "振込先",
      "備考",
    ]
    const rows = state.documents.map((d) => {
      const totals = calcDocTotals(d)
      const itemsText = (d.items || []).map((i) => `${i.name}:${i.qty}x${i.unitPrice}`).join(" / ")
      return [
        d.docNumber,
        d.docType,
        d.status,
        d.subject,
        `${d.clientName}${d.clientHonorific ? ` ${d.clientHonorific}` : ""}`,
        d.issueDate,
        d.dueDate,
        totals.subtotal,
        totals.tax,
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
    downloadBlob(blob, `misoca-daitai-ledger-${todayIso()}.csv`)
    showToast(`CSV（${state.documents.length}件）をダウンロードしました。`)
  }

  function exportJson() {
    const json = JSON.stringify(state, null, 2)
    const blob = new Blob([json], { type: "application/json;charset=utf-8;" })
    downloadBlob(blob, `misoca-daitai-backup-${todayIso()}.json`)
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
        !Array.isArray(parsed.companies) ||
        !Array.isArray(parsed.clients)
      ) {
        showToast("JSONの形式が正しくありません（documents / companies / clients が必要です）。")
        return
      }
      const ok = window.confirm(
        `現在のデータを上書きしてJSONを復元しますか？\n（復元対象：書類${parsed.documents.length}件・自社情報${parsed.companies.length}件・取引先${parsed.clients.length}件）`,
      )
      if (!ok) return

      state = normalizeState(parsed)
      await saveState()
      resetDocumentForm()
      resetCompanyForm()
      resetClientForm()
      renderAll()
      showToast("JSONからデータを復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    }
  }

  // ---------- Render All ----------

  function renderAll() {
    renderDocumentList()
    renderCompanyList()
    renderClientList()
    populateFormSelects()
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

    // Header new doc
    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetDocumentForm()
      switchTab("form")
      window.scrollTo({ top: 0, behavior: "smooth" })
    })

    // Folder sync buttons (top & data tab)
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
    document.getElementById("filter-type").addEventListener("change", (e) => {
      filters.docType = e.target.value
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
      filters.docType = ""
      filters.status = ""
      filters.sort = "issueDateDesc"
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-type").value = ""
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

    // Document list actions (delegated)
    const docListEl = document.getElementById("doc-list")
    docListEl.addEventListener("click", async (e) => {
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

      if (action === "preview") {
        openPreviewModal(id)
      } else if (action === "edit") {
        loadDocumentIntoForm(id)
      } else if (action === "delete") {
        const target = state.documents.find((d) => d.id === id)
        if (!target) return
        const ok = window.confirm(
          `書類「${target.docNumber}（${target.subject}）」を削除しますか？\nこの操作は取り消せません。`,
        )
        if (!ok) return
        state.documents = state.documents.filter((d) => d.id !== id)
        if (document.getElementById("doc-id").value === id) {
          resetDocumentForm()
        }
        await saveState()
        renderDocumentList()
        showToast(`書類「${target.docNumber}」を削除しました。`)
      }
    })

    docListEl.addEventListener("change", async (e) => {
      const sel = e.target.closest('[data-action="quick-status"]')
      if (!sel) return
      const id = sel.dataset.id
      const target = state.documents.find((d) => d.id === id)
      if (!target) return
      target.status = sel.value
      await saveState()
      renderDocumentList()
      showToast(`「${target.docNumber}」のステータスを「${target.status}」に変更しました。`)
    })

    // Document form events
    document.getElementById("doc-type").addEventListener("change", (e) => {
      // Only auto-update number when creating a new document
      if (!document.getElementById("doc-id").value) {
        document.getElementById("doc-number").value = suggestDocNumber(e.target.value)
      }
    })

    document.getElementById("doc-client-select").addEventListener("change", (e) => {
      const cli = state.clients.find((c) => c.id === e.target.value)
      if (!cli) return
      document.getElementById("doc-client-name").value = cli.name
      document.getElementById("doc-client-honorific").value = cli.honorific ?? "御中"
    })

    document.getElementById("btn-fill-company-bank").addEventListener("click", () => {
      const compId = document.getElementById("doc-company-select").value
      const comp = state.companies.find((c) => c.id === compId) || getActiveCompany()
      if (!comp || !comp.bankInfo) {
        showToast("選択中の自社情報に振込先口座が登録されていません。")
        return
      }
      document.getElementById("doc-bank").value = comp.bankInfo
      showToast("自社マスタの振込先口座を反映しました。")
    })

    document.getElementById("btn-add-item-row").addEventListener("click", () => {
      const container = document.getElementById("line-items-container")
      container.appendChild(createLineItemRowElement({ name: "", qty: 1, unitPrice: 0 }))
      recalculateFormTotals()
    })

    const lineItemsContainer = document.getElementById("line-items-container")
    lineItemsContainer.addEventListener("input", (e) => {
      if (e.target.classList.contains("item-qty") || e.target.classList.contains("item-price")) {
        recalculateFormTotals()
      }
    })
    lineItemsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-remove-item")
      if (!btn) return
      const rows = lineItemsContainer.querySelectorAll(".line-item-row")
      if (rows.length <= 1) {
        showToast("明細行は最低1行必要です。")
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

    // Company master events
    document.getElementById("company-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-company-action]")
      if (!btn) return
      const action = btn.dataset.companyAction
      const id = btn.dataset.id

      if (action === "activate") {
        state.activeCompanyId = id
        await saveState()
        renderCompanyList()
        populateFormSelects()
        showToast("既定の発行元を変更しました。")
      } else if (action === "edit") {
        loadCompanyIntoForm(id)
      } else if (action === "delete") {
        const target = state.companies.find((c) => c.id === id)
        if (!target) return
        const ok = window.confirm(`自社発行元情報「${target.name}」を削除しますか？`)
        if (!ok) return
        state.companies = state.companies.filter((c) => c.id !== id)
        if (state.activeCompanyId === id) {
          state.activeCompanyId = state.companies[0]?.id || ""
        }
        if (document.getElementById("company-id").value === id) {
          resetCompanyForm()
        }
        await saveState()
        renderCompanyList()
        populateFormSelects()
        showToast(`自社情報「${target.name}」を削除しました。`)
      }
    })

    document.getElementById("company-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const id = document.getElementById("company-id").value.trim()
      const name = document.getElementById("company-name").value.trim()
      if (!name) return

      const record = {
        id: id || uid("comp"),
        name,
        invoiceNo: document.getElementById("company-invoice-no").value.trim(),
        address: document.getElementById("company-address").value.trim(),
        bankInfo: document.getElementById("company-bank").value.trim(),
      }

      if (id) {
        const idx = state.companies.findIndex((c) => c.id === id)
        if (idx >= 0) state.companies[idx] = record
        showToast(`自社情報「${record.name}」を更新しました。`)
      } else {
        state.companies.push(record)
        if (!state.activeCompanyId) {
          state.activeCompanyId = record.id
        }
        showToast(`自社情報「${record.name}」を追加しました。`)
      }

      await saveState()
      resetCompanyForm()
      renderCompanyList()
      populateFormSelects()
    })

    document.getElementById("btn-cancel-company-edit").addEventListener("click", resetCompanyForm)
    document.getElementById("btn-reset-company-form").addEventListener("click", resetCompanyForm)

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
        populateFormSelects()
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
        honorific: document.getElementById("client-honorific").value,
        contact: document.getElementById("client-contact").value.trim(),
        address: document.getElementById("client-address").value.trim(),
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
      populateFormSelects()
    })

    document.getElementById("btn-cancel-client-edit").addEventListener("click", resetClientForm)
    document.getElementById("btn-reset-client-form").addEventListener("click", resetClientForm)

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

  async function handleReseedSample() {
    const ok = window.confirm(
      "現在のデータを初期サンプルデータ（書類6件・自社情報1件・取引先4件）で上書きしますか？",
    )
    if (!ok) return
    state = createInitialSeed()
    await saveState()
    resetDocumentForm()
    resetCompanyForm()
    resetClientForm()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  async function handleResetAll() {
    const ok = window.confirm(
      "すべての書類・自社情報・取引先マスタを完全に削除し、0件へ初期化しますか？\nこの操作は取り消せません。",
    )
    if (!ok) return
    state = createEmptyState()
    await saveState()
    resetDocumentForm()
    resetCompanyForm()
    resetClientForm()
    renderAll()
    showToast("全データを0件に初期化しました。")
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
