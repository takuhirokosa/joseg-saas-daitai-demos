;(() => {
  "use strict"

  const STORAGE_KEY = "board_daitai_demo_v1"
  const FS_DB_NAME = "board_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "board-daitai-data.json"

  const STATUSES = ["見積中", "受注・請求前", "請求済", "入金済"]

  const STATUS_META = {
    見積中: {
      cardClass: "status-quote",
      badgeClass: "badge-quote",
      dotColor: "#64748b",
    },
    "受注・請求前": {
      cardClass: "status-ordered",
      badgeClass: "badge-ordered",
      dotColor: "#b45309",
    },
    請求済: {
      cardClass: "status-billed",
      badgeClass: "badge-billed",
      dotColor: "#0369a1",
    },
    入金済: {
      cardClass: "status-paid",
      badgeClass: "badge-paid",
      dotColor: "#15803d",
    },
  }

  const state = {
    projects: [],
    clients: [],
    items: [],
    filters: {
      keyword: "",
      status: "",
      client: "",
      payment: "",
    },
    activeTab: "list",
    editingProjectId: null,
    editingClientId: null,
    editingItemId: null,
    fs: {
      supported: typeof window.showDirectoryPicker === "function",
      dirHandle: null,
      status: "local", // "local" | "connected" | "reconnect"
      lastSavedAt: null,
    },
  }

  let toastTimer = null

  /* ---------- Utilities ---------- */

  function getTodayIso() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function offsetDateIso(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }

  function formatDateStamp() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    return `${y}${m}${d}`
  }

  function formatTimeShort(isoStr) {
    if (!isoStr) return ""
    const d = new Date(isoStr)
    if (Number.isNaN(d.getTime())) return ""
    const hh = String(d.getHours()).padStart(2, "0")
    const mm = String(d.getMinutes()).padStart(2, "0")
    return `${hh}:${mm}`
  }

  function toNonNegInt(val) {
    const n = Number(val)
    if (!Number.isFinite(n) || n < 0) return 0
    return Math.round(n)
  }

  function calcTax(estimateAmount) {
    return Math.floor(toNonNegInt(estimateAmount) * 0.1)
  }

  function calcTotalWithTax(estimateAmount) {
    const base = toNonNegInt(estimateAmount)
    return base + calcTax(base)
  }

  function calcProfit(estimateAmount, outsourceCost) {
    return toNonNegInt(estimateAmount) - toNonNegInt(outsourceCost)
  }

  function calcMarginRate(estimateAmount, outsourceCost) {
    const base = toNonNegInt(estimateAmount)
    if (base <= 0) return "0.0"
    const profit = calcProfit(base, outsourceCost)
    return ((profit / base) * 100).toFixed(1)
  }

  function formatYen(amount) {
    const n = Math.round(Number(amount) || 0)
    if (n < 0) {
      return `-¥${Math.abs(n).toLocaleString("ja-JP")}`
    }
    return `¥${n.toLocaleString("ja-JP")}`
  }

  function isOverdue(project) {
    if (!project || project.status === "入金済") return false
    if (!project.paymentDate) return false
    return project.paymentDate < getTodayIso()
  }

  function isUnpaid(project) {
    return Boolean(project && project.status !== "入金済")
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function csvCell(val) {
    const s = String(val == null ? "" : val)
    return `"${s.replace(/"/g, '""')}"`
  }

  function generateProjectId() {
    const year = new Date().getFullYear()
    const prefix = `PJ-${year}-`
    let maxNum = 0
    for (const p of state.projects) {
      if (typeof p.id === "string" && p.id.startsWith(prefix)) {
        const num = parseInt(p.id.slice(prefix.length), 10)
        if (Number.isFinite(num) && num > maxNum) maxNum = num
      }
    }
    return `${prefix}${String(maxNum + 1).padStart(3, "0")}`
  }

  function generateMasterId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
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

  /* ---------- Sample Data ---------- */

  function createSampleData() {
    const nowIso = new Date().toISOString()
    const year = new Date().getFullYear()
    return {
      clients: [
        {
          id: "CL-001",
          name: "株式会社ミライワークス",
          terms: "月末締め・翌月末払い",
          contact: "マーケティング部 佐藤様",
        },
        {
          id: "CL-002",
          name: "青葉商事株式会社",
          terms: "20日締め・翌月末払い",
          contact: "情報システム課 鈴木様",
        },
        {
          id: "CL-003",
          name: "合同会社クラフトデザイン",
          terms: "月末締め・翌々月10日払い",
          contact: "代表 高橋様",
        },
        {
          id: "CL-004",
          name: "株式会社ネクストリテール",
          terms: "月末締め・翌月25日払い",
          contact: "EC事業部 渡辺様",
        },
      ],
      items: [
        {
          id: "IT-001",
          name: "コーポレートサイト制作（一式）",
          unitPrice: 650000,
          unit: "式",
        },
        {
          id: "IT-002",
          name: "Webシステム開発・保守支援",
          unitPrice: 350000,
          unit: "人月",
        },
        {
          id: "IT-003",
          name: "LP制作・改善パッケージ",
          unitPrice: 220000,
          unit: "式",
        },
      ],
      projects: [
        {
          id: `PJ-${year}-001`,
          name: "コーポレートサイト全面リニューアル",
          client: "株式会社ミライワークス",
          owner: "山田 太郎",
          estimateAmount: 1200000,
          outsourceCost: 420000,
          status: "入金済",
          billingDate: offsetDateIso(-45),
          paymentDate: offsetDateIso(-15),
          memo: "第2フェーズ納品完了。指定口座への着金を確認し消込済み。",
          updatedAt: nowIso,
        },
        {
          id: `PJ-${year}-002`,
          name: "社内在庫管理ダッシュボード構築",
          client: "青葉商事株式会社",
          owner: "佐藤 花子",
          estimateAmount: 950000,
          outsourceCost: 300000,
          status: "請求済",
          billingDate: offsetDateIso(-35),
          paymentDate: offsetDateIso(-5),
          memo: "請求書PDF送付済み。入金予定日を過ぎているため先方経理へ確認連絡中。",
          updatedAt: nowIso,
        },
        {
          id: `PJ-${year}-003`,
          name: "新商品プロモーションLP制作",
          client: "株式会社ネクストリテール",
          owner: "山田 太郎",
          estimateAmount: 380000,
          outsourceCost: 110000,
          status: "請求済",
          billingDate: offsetDateIso(-10),
          paymentDate: offsetDateIso(20),
          memo: "公開検収完了。請求書発行済み（翌月25日入金予定）。",
          updatedAt: nowIso,
        },
        {
          id: `PJ-${year}-004`,
          name: "ブランドサイト保守・月次改善（今月分）",
          client: "合同会社クラフトデザイン",
          owner: "鈴木 健太",
          estimateAmount: 180000,
          outsourceCost: 40000,
          status: "受注・請求前",
          billingDate: offsetDateIso(5),
          paymentDate: offsetDateIso(45),
          memo: "月次レポート提出後に月末締めで請求書を発行予定。",
          updatedAt: nowIso,
        },
        {
          id: `PJ-${year}-005`,
          name: "EC会員マイページUI改修案件",
          client: "株式会社ネクストリテール",
          owner: "佐藤 花子",
          estimateAmount: 640000,
          outsourceCost: 210000,
          status: "見積中",
          billingDate: offsetDateIso(25),
          paymentDate: offsetDateIso(55),
          memo: "概算見積を提出済み。次回定例ミーティングでスコープ確定予定。",
          updatedAt: nowIso,
        },
        {
          id: `PJ-${year}-006`,
          name: "業務自動化スクリプト導入支援",
          client: "青葉商事株式会社",
          owner: "鈴木 健太",
          estimateAmount: 480000,
          outsourceCost: 80000,
          status: "入金済",
          billingDate: offsetDateIso(-60),
          paymentDate: offsetDateIso(-30),
          memo: "検収書受領・入金消込完了。",
          updatedAt: nowIso,
        },
      ],
    }
  }

  /* ---------- IndexedDB for FileSystemDirectoryHandle ---------- */

  function openFsDb() {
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
    try {
      const db = await openFsDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore IndexedDB errors
    }
  }

  async function loadHandleFromDb() {
    try {
      const db = await openFsDb()
      const handle = await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
      db.close()
      return handle
    } catch {
      return null
    }
  }

  async function clearHandleFromDb() {
    try {
      const db = await openFsDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore
    }
  }

  /* ---------- Persistence (localStorage + File System Access API) ---------- */

  function buildPayload() {
    return {
      version: 1,
      app: "board-daitai",
      exportedAt: new Date().toISOString(),
      projects: state.projects,
      clients: state.clients,
      items: state.items,
    }
  }

  function sanitizeProject(raw) {
    const status = STATUSES.includes(raw.status) ? raw.status : "見積中"
    return {
      id: String(raw.id || generateProjectId()),
      name: String(raw.name || "").trim(),
      client: String(raw.client || "").trim(),
      owner: String(raw.owner || "").trim(),
      estimateAmount: toNonNegInt(raw.estimateAmount),
      outsourceCost: toNonNegInt(raw.outsourceCost),
      status,
      billingDate: String(raw.billingDate || ""),
      paymentDate: String(raw.paymentDate || ""),
      memo: String(raw.memo || ""),
      updatedAt: String(raw.updatedAt || new Date().toISOString()),
    }
  }

  function sanitizeClient(raw) {
    return {
      id: String(raw.id || generateMasterId("CL")),
      name: String(raw.name || "").trim(),
      terms: String(raw.terms || "").trim(),
      contact: String(raw.contact || "").trim(),
    }
  }

  function sanitizeItem(raw) {
    return {
      id: String(raw.id || generateMasterId("IT")),
      name: String(raw.name || "").trim(),
      unitPrice: toNonNegInt(raw.unitPrice),
      unit: String(raw.unit || "式").trim(),
    }
  }

  function applyPayload(data) {
    state.projects = Array.isArray(data.projects) ? data.projects.map(sanitizeProject) : []
    state.clients = Array.isArray(data.clients) ? data.clients.map(sanitizeClient) : []
    state.items = Array.isArray(data.items) ? data.items.map(sanitizeItem) : []
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPayload()))
    } catch {
      showToast("ブラウザ保存容量の上限に達したため保存できませんでした。")
    }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return false
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== "object") return false
      applyPayload(parsed)
      return true
    } catch {
      return false
    }
  }

  async function writeToFolder(silent) {
    if (!state.fs.dirHandle || state.fs.status !== "connected") return false
    try {
      const perm = await state.fs.dirHandle.queryPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        state.fs.status = "reconnect"
        renderStorageBar()
        return false
      }
      const fileHandle = await state.fs.dirHandle.getFileHandle(FS_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(buildPayload(), null, 2))
      await writable.close()
      state.fs.lastSavedAt = new Date().toISOString()
      renderStorageBar()
      if (!silent) {
        showToast(`フォルダ「${state.fs.dirHandle.name}」へ保存しました。`)
      }
      return true
    } catch {
      if (!silent) {
        showToast("フォルダへの保存に失敗しました。localStorageには保存されています。")
      }
      return false
    }
  }

  async function readFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(FS_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (parsed && Array.isArray(parsed.projects)) {
        applyPayload(parsed)
        saveToLocalStorage()
        return true
      }
    } catch {
      // File may not exist yet; we will write current state on next save
    }
    return false
  }

  async function persistAll() {
    saveToLocalStorage()
    if (state.fs.status === "connected" && state.fs.dirHandle) {
      await writeToFolder(true)
    }
  }

  async function initFolderHandle() {
    if (!state.fs.supported) {
      renderStorageBar()
      return
    }
    const savedHandle = await loadHandleFromDb()
    if (!savedHandle) {
      renderStorageBar()
      return
    }
    state.fs.dirHandle = savedHandle
    try {
      const perm = await savedHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.status = "connected"
        const loaded = await readFromFolder(savedHandle)
        if (loaded) {
          renderAll()
        }
      } else {
        state.fs.status = "reconnect"
      }
    } catch {
      state.fs.status = "reconnect"
    }
    renderStorageBar()
  }

  async function handlePickFolder() {
    if (!state.fs.supported) {
      showToast(
        "このブラウザはフォルダ自動保存に非対応です。ブラウザ内保存（localStorage）とJSONバックアップをご利用ください。",
      )
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const perm = await handle.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
        return
      }
      state.fs.dirHandle = handle
      state.fs.status = "connected"
      await saveHandleToDb(handle)
      await writeToFolder(false)
      renderStorageBar()
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ選択を完了できませんでした。")
    }
  }

  async function handleReconnectFolder() {
    if (!state.fs.dirHandle) return
    try {
      const perm = await state.fs.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.status = "connected"
        await writeToFolder(false)
        renderStorageBar()
      } else {
        showToast("権限が許可されませんでした。localStorageで継続します。")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました。")
    }
  }

  async function handleDisconnectFolder() {
    state.fs.dirHandle = null
    state.fs.status = "local"
    state.fs.lastSavedAt = null
    await clearHandleFromDb()
    renderStorageBar()
    showToast("フォルダ連携を解除し、ブラウザ内保存（localStorage）へ切り替えました。")
  }

  /* ---------- Filtering ---------- */

  function getFilteredProjects() {
    const kw = state.filters.keyword.trim().toLowerCase()
    return state.projects.filter((p) => {
      if (state.filters.status && p.status !== state.filters.status) return false
      if (state.filters.client && p.client !== state.filters.client) return false
      if (state.filters.payment === "unpaid" && !isUnpaid(p)) return false
      if (state.filters.payment === "overdue" && !isOverdue(p)) return false
      if (kw) {
        const haystack = [p.id, p.name, p.client, p.owner, p.status, p.memo].join(" ").toLowerCase()
        if (!haystack.includes(kw)) return false
      }
      return true
    })
  }

  /* ---------- Rendering ---------- */

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const pickBtn = document.getElementById("bar-pick-folder-btn")
    const reconnectBtn = document.getElementById("bar-reconnect-btn")
    const disconnectBtn = document.getElementById("bar-disconnect-btn")
    const dataStatus = document.getElementById("data-fs-status")
    const dataSaveBtn = document.getElementById("data-save-folder-btn")
    const dataDisconnectBtn = document.getElementById("data-disconnect-folder-btn")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!state.fs.supported) {
      statusText.textContent =
        "保存先：ブラウザ内保存（localStorage）※このブラウザはフォルダ自動保存に非対応"
      pickBtn.classList.add("hidden")
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.add("hidden")
      dataStatus.textContent =
        "お使いのブラウザは File System Access API に非対応のため、ブラウザ内保存（localStorage）へ自動フォールバックしています。定期的な JSON バックアップ保存をおすすめします。"
      dataSaveBtn.classList.add("hidden")
      dataDisconnectBtn.classList.add("hidden")
      return
    }

    if (state.fs.status === "connected" && state.fs.dirHandle) {
      bar.classList.add("is-connected")
      const timeNote = state.fs.lastSavedAt
        ? `（最終保存 ${formatTimeShort(state.fs.lastSavedAt)}）`
        : ""
      statusText.textContent = `保存先：ローカルフォルダ自動保存「${state.fs.dirHandle.name} / ${FS_FILENAME}」${timeNote}`
      pickBtn.classList.remove("hidden")
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.remove("hidden")
      dataStatus.textContent = `ローカルフォルダ「${state.fs.dirHandle.name}」内の ${FS_FILENAME} と自動同期中です（localStorageにも同時保存）。`
      dataSaveBtn.classList.remove("hidden")
      dataDisconnectBtn.classList.remove("hidden")
    } else if (state.fs.status === "reconnect" && state.fs.dirHandle) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `保存先：フォルダ「${state.fs.dirHandle.name}」への再接続が必要です（現在はlocalStorageに一時保存中）`
      pickBtn.classList.remove("hidden")
      reconnectBtn.classList.remove("hidden")
      disconnectBtn.classList.remove("hidden")
      dataStatus.textContent = `前回連携したフォルダ「${state.fs.dirHandle.name}」への再許可が必要です。上部または下部のボタンから再接続してください。`
      dataSaveBtn.classList.add("hidden")
      dataDisconnectBtn.classList.remove("hidden")
    } else {
      statusText.textContent =
        "保存先：ブラウザ内保存（localStorage）｜Chrome/Edgeならフォルダ自動保存にも対応"
      pickBtn.classList.remove("hidden")
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.add("hidden")
      dataStatus.textContent =
        "現在はブラウザ内保存（localStorage）で動作中です。「保存先フォルダを選択」を押すと、指定したローカルフォルダ内の JSON ファイルへ自動保存できます。"
      dataSaveBtn.classList.add("hidden")
      dataDisconnectBtn.classList.add("hidden")
    }
  }

  function renderKpis() {
    const totalCount = state.projects.length
    let totalBilledWithTax = 0
    let totalPaidWithTax = 0
    let unpaidCount = 0
    let overdueCount = 0

    for (const p of state.projects) {
      const total = calcTotalWithTax(p.estimateAmount)
      totalBilledWithTax += total
      if (p.status === "入金済") {
        totalPaidWithTax += total
      } else {
        unpaidCount += 1
        if (isOverdue(p)) overdueCount += 1
      }
    }

    document.getElementById("kpi-total-count").textContent = `${totalCount}件`
    document.getElementById("kpi-total-billed").textContent = formatYen(totalBilledWithTax)
    document.getElementById("kpi-total-paid").textContent = formatYen(totalPaidWithTax)
    document.getElementById("kpi-unpaid-overdue").textContent =
      `${unpaidCount}件（超過${overdueCount}件）`
  }

  function renderFilterOptions() {
    const clientSelect = document.getElementById("filter-client")
    const namesSet = new Set()
    for (const c of state.clients) {
      if (c.name) namesSet.add(c.name)
    }
    for (const p of state.projects) {
      if (p.client) namesSet.add(p.client)
    }
    const names = Array.from(namesSet)

    if (state.filters.client && !namesSet.has(state.filters.client)) {
      state.filters.client = ""
    }

    clientSelect.innerHTML =
      `<option value="">すべての取引先</option>` +
      names
        .map(
          (name) =>
            `<option value="${escapeHtml(name)}"${
              state.filters.client === name ? " selected" : ""
            }>${escapeHtml(name)}</option>`,
        )
        .join("")

    document.getElementById("filter-keyword").value = state.filters.keyword
    document.getElementById("filter-status").value = state.filters.status
    document.getElementById("filter-payment").value = state.filters.payment
  }

  function renderStatusChips() {
    const container = document.getElementById("status-chips")
    const counts = { "": state.projects.length }
    for (const s of STATUSES) counts[s] = 0
    for (const p of state.projects) {
      if (counts[p.status] != null) counts[p.status] += 1
    }

    const chips = [
      { value: "", label: `すべて (${counts[""]})`, dot: "" },
      ...STATUSES.map((s) => ({
        value: s,
        label: `${s} (${counts[s]})`,
        dot: STATUS_META[s].dotColor,
      })),
    ]

    container.innerHTML = chips
      .map((chip) => {
        const isActive = state.filters.status === chip.value
        const dotHtml = chip.dot
          ? `<span class="chip-dot" style="background:${chip.dot}"></span>`
          : ""
        return `<button type="button" class="chip-btn${isActive ? " active" : ""}" data-chip-status="${escapeHtml(
          chip.value,
        )}">${dotHtml}${escapeHtml(chip.label)}</button>`
      })
      .join("")
  }

  function renderProjectList() {
    const container = document.getElementById("record-list")
    const filtered = getFilteredProjects()

    const filteredProfit = filtered.reduce(
      (sum, p) => sum + calcProfit(p.estimateAmount, p.outsourceCost),
      0,
    )
    document.getElementById("list-count-text").textContent =
      `${filtered.length}件を表示中（全${state.projects.length}件）`
    document.getElementById("list-profit-text").textContent =
      `表示中の粗利合計（税抜）：${formatYen(filteredProfit)}`

    if (state.projects.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されている案件はまだありません。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">
              ＋ 新規案件を登録する
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">
              サンプルデータを投入する
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>絞り込み条件に一致する案件が見つかりませんでした。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-sm" data-empty-action="reset-filter">
              絞り込み条件をリセット
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((p) => {
        const meta = STATUS_META[p.status] || STATUS_META["見積中"]
        const overdue = isOverdue(p)
        const tax = calcTax(p.estimateAmount)
        const total = calcTotalWithTax(p.estimateAmount)
        const profit = calcProfit(p.estimateAmount, p.outsourceCost)
        const margin = calcMarginRate(p.estimateAmount, p.outsourceCost)

        const statusOptions = STATUSES.map(
          (s) =>
            `<option value="${escapeHtml(s)}"${p.status === s ? " selected" : ""}>${escapeHtml(
              s,
            )}</option>`,
        ).join("")

        return `
          <article class="record-card ${meta.cardClass}" data-project-id="${escapeHtml(p.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <span class="record-id">${escapeHtml(p.id)}</span>
                <h3 class="record-title">${escapeHtml(p.name)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${meta.badgeClass}">${escapeHtml(p.status)}</span>
                ${overdue ? `<span class="badge badge-overdue">入金期限超過</span>` : ""}
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">取引先 / 担当</span>
                <span class="meta-value">${escapeHtml(p.client)}</span>
                <span class="meta-sub">担当：${escapeHtml(p.owner || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">請求予定（税込）</span>
                <span class="meta-value">${formatYen(total)}</span>
                <span class="meta-sub">税抜 ${formatYen(p.estimateAmount)} / 税 ${formatYen(tax)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">粗利（税抜） / 外注原価</span>
                <span class="meta-value${profit < 0 ? " is-negative" : ""}">${formatYen(profit)}（${margin}%）</span>
                <span class="meta-sub">外注原価：${formatYen(p.outsourceCost)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">請求予定日 / 入金予定日</span>
                <span class="meta-value${overdue ? " is-overdue" : ""}">入金：${escapeHtml(
                  p.paymentDate || "未設定",
                )}</span>
                <span class="meta-sub">請求：${escapeHtml(p.billingDate || "未設定")}</span>
              </div>
            </div>

            ${p.memo ? `<div class="record-memo">${escapeHtml(p.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="quick-status-label" for="qs-${escapeHtml(p.id)}">ステータス変更</label>
                <select
                  id="qs-${escapeHtml(p.id)}"
                  class="quick-status-select"
                  data-action="quick-status"
                  data-id="${escapeHtml(p.id)}"
                >
                  ${statusOptions}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-project"
                  data-id="${escapeHtml(p.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-project"
                  data-id="${escapeHtml(p.id)}"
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

  function renderFormMasterHelpers() {
    const datalist = document.getElementById("client-datalist")
    datalist.innerHTML = state.clients
      .map((c) => `<option value="${escapeHtml(c.name)}"></option>`)
      .join("")

    const presetSelect = document.getElementById("form-item-preset")
    const prevVal = presetSelect.value
    presetSelect.innerHTML =
      `<option value="">品目を選択してください</option>` +
      state.items
        .map(
          (item) =>
            `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}（${formatYen(
              item.unitPrice,
            )} / ${escapeHtml(item.unit)}）</option>`,
        )
        .join("")
    if (state.items.some((i) => i.id === prevVal)) {
      presetSelect.value = prevVal
    }

    updateClientHint()
  }

  function updateClientHint() {
    const clientName = document.getElementById("project-client").value.trim()
    const hintEl = document.getElementById("project-client-hint")
    const matched = state.clients.find((c) => c.name === clientName)
    if (matched) {
      const parts = []
      if (matched.terms) parts.push(`支払サイト：${matched.terms}`)
      if (matched.contact) parts.push(`窓口：${matched.contact}`)
      hintEl.textContent = parts.join(" ／ ")
    } else if (state.clients.length === 0) {
      hintEl.textContent = "取引先マスタは0社です（直接入力して登録できます）。"
    } else {
      hintEl.textContent = ""
    }
  }

  function updateFormCalculation() {
    const estimate = toNonNegInt(document.getElementById("project-estimate").value)
    const outsource = toNonNegInt(document.getElementById("project-outsource").value)
    const tax = calcTax(estimate)
    const total = calcTotalWithTax(estimate)
    const profit = calcProfit(estimate, outsource)
    const margin = calcMarginRate(estimate, outsource)

    document.getElementById("calc-tax").textContent = formatYen(tax)
    document.getElementById("calc-total").textContent = formatYen(total)
    const profitEl = document.getElementById("calc-profit")
    profitEl.textContent = formatYen(profit)
    profitEl.classList.toggle("is-negative", profit < 0)
    document.getElementById("calc-margin").textContent = `${margin}%`
  }

  function renderMasterLists() {
    const clientList = document.getElementById("client-master-list")
    const clientCount = document.getElementById("client-count-badge")
    clientCount.textContent = `${state.clients.length}社`

    if (state.clients.length === 0) {
      clientList.innerHTML = `<div class="empty-state empty-state-compact">登録済みの取引先はありません。下のフォームから追加できます。</div>`
    } else {
      clientList.innerHTML = state.clients
        .map(
          (c) => `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(c.name)}</span>
              <span class="master-desc">支払条件：${escapeHtml(c.terms || "未設定")}</span>
              ${c.contact ? `<span class="master-desc">担当窓口：${escapeHtml(c.contact)}</span>` : ""}
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-master-action="edit-client" data-id="${escapeHtml(
                c.id,
              )}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-master-action="delete-client" data-id="${escapeHtml(
                c.id,
              )}">削除</button>
            </div>
          </div>
        `,
        )
        .join("")
    }

    const itemList = document.getElementById("item-master-list")
    const itemCount = document.getElementById("item-count-badge")
    itemCount.textContent = `${state.items.length}品目`

    if (state.items.length === 0) {
      itemList.innerHTML = `<div class="empty-state empty-state-compact">登録済みの定番品目はありません。下のフォームから追加できます。</div>`
    } else {
      itemList.innerHTML = state.items
        .map(
          (item) => `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(item.name)}</span>
              <span class="master-desc">標準単価（税抜）：${formatYen(
                item.unitPrice,
              )} ／ 単位：${escapeHtml(item.unit)}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-master-action="edit-item" data-id="${escapeHtml(
                item.id,
              )}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-master-action="delete-item" data-id="${escapeHtml(
                item.id,
              )}">削除</button>
            </div>
          </div>
        `,
        )
        .join("")
    }
  }

  function renderAll() {
    renderStorageBar()
    renderKpis()
    renderFilterOptions()
    renderStatusChips()
    renderProjectList()
    renderFormMasterHelpers()
    updateFormCalculation()
    renderMasterLists()
  }

  /* ---------- Tab Navigation ---------- */

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  /* ---------- Project Form Operations ---------- */

  function resetProjectForm() {
    state.editingProjectId = null
    document.getElementById("project-id").value = ""
    document.getElementById("project-name").value = ""
    document.getElementById("project-client").value = ""
    document.getElementById("project-owner").value = ""
    document.getElementById("project-estimate").value = ""
    document.getElementById("project-outsource").value = "0"
    document.getElementById("project-status").value = "見積中"
    document.getElementById("project-billing-date").value = getTodayIso()
    document.getElementById("project-payment-date").value = offsetDateIso(30)
    document.getElementById("project-memo").value = ""
    document.getElementById("form-heading").textContent = "新規案件を登録"
    document.getElementById("project-submit-btn").textContent = "案件を登録する"
    document.getElementById("project-edit-banner").classList.add("hidden")
    updateClientHint()
    updateFormCalculation()
  }

  function startEditProject(id) {
    const target = state.projects.find((p) => p.id === id)
    if (!target) return
    state.editingProjectId = target.id
    document.getElementById("project-id").value = target.id
    document.getElementById("project-name").value = target.name
    document.getElementById("project-client").value = target.client
    document.getElementById("project-owner").value = target.owner
    document.getElementById("project-estimate").value = String(target.estimateAmount)
    document.getElementById("project-outsource").value = String(target.outsourceCost)
    document.getElementById("project-status").value = target.status
    document.getElementById("project-billing-date").value = target.billingDate
    document.getElementById("project-payment-date").value = target.paymentDate
    document.getElementById("project-memo").value = target.memo
    document.getElementById("form-heading").textContent = `案件を編集（${target.id}）`
    document.getElementById("project-submit-btn").textContent = "変更を保存する"
    document.getElementById("project-edit-banner-text").textContent =
      `編集中：${target.id}「${target.name}」`
    document.getElementById("project-edit-banner").classList.remove("hidden")
    updateClientHint()
    updateFormCalculation()
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleProjectSubmit(e) {
    e.preventDefault()
    const nameEl = document.getElementById("project-name")
    const clientEl = document.getElementById("project-client")
    const ownerEl = document.getElementById("project-owner")
    const estimateEl = document.getElementById("project-estimate")
    const outsourceEl = document.getElementById("project-outsource")
    const statusEl = document.getElementById("project-status")
    const billingDateEl = document.getElementById("project-billing-date")
    const paymentDateEl = document.getElementById("project-payment-date")
    const memoEl = document.getElementById("project-memo")

    const name = nameEl.value.trim()
    const client = clientEl.value.trim()
    const owner = ownerEl.value.trim()
    const estimateRaw = estimateEl.value.trim()
    const billingDate = billingDateEl.value
    const paymentDate = paymentDateEl.value

    if (!name) {
      nameEl.focus()
      showToast("案件名を入力してください。")
      return
    }
    if (!client) {
      clientEl.focus()
      showToast("取引先名を入力してください。")
      return
    }
    if (!owner) {
      ownerEl.focus()
      showToast("担当者を入力してください。")
      return
    }
    if (estimateRaw === "" || Number(estimateRaw) < 0 || !Number.isFinite(Number(estimateRaw))) {
      estimateEl.focus()
      showToast("見積金額（税抜）を0以上の数値で入力してください。")
      return
    }
    if (!billingDate) {
      billingDateEl.focus()
      showToast("請求予定日を入力してください。")
      return
    }
    if (!paymentDate) {
      paymentDateEl.focus()
      showToast("入金予定日を入力してください。")
      return
    }

    const record = {
      id: state.editingProjectId || generateProjectId(),
      name,
      client,
      owner,
      estimateAmount: toNonNegInt(estimateRaw),
      outsourceCost: toNonNegInt(outsourceEl.value),
      status: STATUSES.includes(statusEl.value) ? statusEl.value : "見積中",
      billingDate,
      paymentDate,
      memo: memoEl.value.trim(),
      updatedAt: new Date().toISOString(),
    }

    if (state.editingProjectId) {
      const idx = state.projects.findIndex((p) => p.id === state.editingProjectId)
      if (idx >= 0) {
        state.projects[idx] = record
      } else {
        state.projects.unshift(record)
      }
      showToast(`案件「${record.name}」を更新しました。`)
    } else {
      state.projects.unshift(record)
      showToast(`案件「${record.name}」を登録しました。`)
    }

    resetProjectForm()
    await persistAll()
    renderAll()
    switchTab("list")
  }

  async function handleDeleteProject(id) {
    const target = state.projects.find((p) => p.id === id)
    if (!target) return
    if (!window.confirm(`案件「${target.name}」（${target.id}）を削除しますか？`)) {
      return
    }
    state.projects = state.projects.filter((p) => p.id !== id)
    if (state.editingProjectId === id) {
      resetProjectForm()
    }
    await persistAll()
    renderAll()
    showToast(`案件「${target.name}」を削除しました。`)
  }

  async function handleQuickStatusChange(id, nextStatus) {
    const target = state.projects.find((p) => p.id === id)
    if (!target || !STATUSES.includes(nextStatus)) return
    target.status = nextStatus
    target.updatedAt = new Date().toISOString()
    await persistAll()
    renderAll()
    showToast(`「${target.name}」を「${nextStatus}」へ変更しました。`)
  }

  function applyStandardItem(mode) {
    const presetId = document.getElementById("form-item-preset").value
    if (!presetId) {
      showToast("反映する定番品目を選択してください。")
      return
    }
    const item = state.items.find((i) => i.id === presetId)
    if (!item) return

    const estimateEl = document.getElementById("project-estimate")
    const currentVal = toNonNegInt(estimateEl.value)
    const nextVal = mode === "add" ? currentVal + item.unitPrice : item.unitPrice
    estimateEl.value = String(nextVal)
    updateFormCalculation()
    showToast(
      mode === "add"
        ? `「${item.name}」（${formatYen(item.unitPrice)}）を見積金額へ加算しました。`
        : `「${item.name}」（${formatYen(item.unitPrice)}）を見積金額へセットしました。`,
    )
  }

  /* ---------- Client Master Operations ---------- */

  function resetClientForm() {
    state.editingClientId = null
    document.getElementById("client-id").value = ""
    document.getElementById("client-name").value = ""
    document.getElementById("client-terms").value = ""
    document.getElementById("client-contact").value = ""
    document.getElementById("client-submit-btn").textContent = "取引先を追加"
    document.getElementById("client-edit-banner").classList.add("hidden")
  }

  function startEditClient(id) {
    const target = state.clients.find((c) => c.id === id)
    if (!target) return
    state.editingClientId = target.id
    document.getElementById("client-id").value = target.id
    document.getElementById("client-name").value = target.name
    document.getElementById("client-terms").value = target.terms
    document.getElementById("client-contact").value = target.contact
    document.getElementById("client-submit-btn").textContent = "取引先を更新"
    document.getElementById("client-edit-banner-text").textContent = `編集中：${target.name}`
    document.getElementById("client-edit-banner").classList.remove("hidden")
    document.getElementById("client-name").focus()
  }

  async function handleClientSubmit(e) {
    e.preventDefault()
    const nameEl = document.getElementById("client-name")
    const termsEl = document.getElementById("client-terms")
    const contactEl = document.getElementById("client-contact")

    const name = nameEl.value.trim()
    const terms = termsEl.value.trim()
    const contact = contactEl.value.trim()

    if (!name) {
      nameEl.focus()
      showToast("会社名を入力してください。")
      return
    }
    if (!terms) {
      termsEl.focus()
      showToast("締日・支払サイトを入力してください。")
      return
    }

    if (state.editingClientId) {
      const target = state.clients.find((c) => c.id === state.editingClientId)
      if (target) {
        const oldName = target.name
        target.name = name
        target.terms = terms
        target.contact = contact
        if (oldName !== name) {
          for (const p of state.projects) {
            if (p.client === oldName) p.client = name
          }
          if (state.filters.client === oldName) {
            state.filters.client = name
          }
        }
      }
      showToast(`取引先「${name}」を更新しました。`)
    } else {
      state.clients.push({
        id: generateMasterId("CL"),
        name,
        terms,
        contact,
      })
      showToast(`取引先「${name}」を追加しました。`)
    }

    resetClientForm()
    await persistAll()
    renderAll()
  }

  async function handleDeleteClient(id) {
    const target = state.clients.find((c) => c.id === id)
    if (!target) return
    const usedCount = state.projects.filter((p) => p.client === target.name).length
    const msg =
      usedCount > 0
        ? `取引先「${target.name}」を削除しますか？（既存案件${usedCount}件の取引先名テキストはそのまま残ります）`
        : `取引先「${target.name}」を削除しますか？`
    if (!window.confirm(msg)) return

    state.clients = state.clients.filter((c) => c.id !== id)
    if (state.editingClientId === id) {
      resetClientForm()
    }
    await persistAll()
    renderAll()
    showToast(`取引先「${target.name}」を削除しました。`)
  }

  /* ---------- Standard Item Master Operations ---------- */

  function resetItemForm() {
    state.editingItemId = null
    document.getElementById("item-id").value = ""
    document.getElementById("item-name").value = ""
    document.getElementById("item-price").value = ""
    document.getElementById("item-unit").value = ""
    document.getElementById("item-submit-btn").textContent = "品目を追加"
    document.getElementById("item-edit-banner").classList.add("hidden")
  }

  function startEditItem(id) {
    const target = state.items.find((i) => i.id === id)
    if (!target) return
    state.editingItemId = target.id
    document.getElementById("item-id").value = target.id
    document.getElementById("item-name").value = target.name
    document.getElementById("item-price").value = String(target.unitPrice)
    document.getElementById("item-unit").value = target.unit
    document.getElementById("item-submit-btn").textContent = "品目を更新"
    document.getElementById("item-edit-banner-text").textContent = `編集中：${target.name}`
    document.getElementById("item-edit-banner").classList.remove("hidden")
    document.getElementById("item-name").focus()
  }

  async function handleItemSubmit(e) {
    e.preventDefault()
    const nameEl = document.getElementById("item-name")
    const priceEl = document.getElementById("item-price")
    const unitEl = document.getElementById("item-unit")

    const name = nameEl.value.trim()
    const priceRaw = priceEl.value.trim()
    const unit = unitEl.value.trim()

    if (!name) {
      nameEl.focus()
      showToast("品目名を入力してください。")
      return
    }
    if (priceRaw === "" || Number(priceRaw) < 0 || !Number.isFinite(Number(priceRaw))) {
      priceEl.focus()
      showToast("標準単価（税抜）を0以上の数値で入力してください。")
      return
    }
    if (!unit) {
      unitEl.focus()
      showToast("単位を入力してください。")
      return
    }

    if (state.editingItemId) {
      const target = state.items.find((i) => i.id === state.editingItemId)
      if (target) {
        target.name = name
        target.unitPrice = toNonNegInt(priceRaw)
        target.unit = unit
      }
      showToast(`品目「${name}」を更新しました。`)
    } else {
      state.items.push({
        id: generateMasterId("IT"),
        name,
        unitPrice: toNonNegInt(priceRaw),
        unit,
      })
      showToast(`品目「${name}」を追加しました。`)
    }

    resetItemForm()
    await persistAll()
    renderAll()
  }

  async function handleDeleteItem(id) {
    const target = state.items.find((i) => i.id === id)
    if (!target) return
    if (!window.confirm(`定番品目「${target.name}」を削除しますか？`)) return

    state.items = state.items.filter((i) => i.id !== id)
    if (state.editingItemId === id) {
      resetItemForm()
    }
    await persistAll()
    renderAll()
    showToast(`品目「${target.name}」を削除しました。`)
  }

  /* ---------- Export / Import / Reset ---------- */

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

  function handleExportCsv() {
    const headers = [
      "案件ID",
      "案件名",
      "取引先名",
      "担当者",
      "ステータス",
      "見積金額(税抜)",
      "消費税(10%)",
      "請求予定金額(税込)",
      "外注原価(税抜)",
      "粗利(税抜)",
      "粗利率(%)",
      "請求予定日",
      "入金予定日",
      "備考",
      "更新日時",
    ]
    const rows = state.projects.map((p) => {
      const tax = calcTax(p.estimateAmount)
      const total = calcTotalWithTax(p.estimateAmount)
      const profit = calcProfit(p.estimateAmount, p.outsourceCost)
      const margin = calcMarginRate(p.estimateAmount, p.outsourceCost)
      return [
        p.id,
        p.name,
        p.client,
        p.owner,
        p.status,
        p.estimateAmount,
        tax,
        total,
        p.outsourceCost,
        profit,
        margin,
        p.billingDate,
        p.paymentDate,
        p.memo,
        p.updatedAt,
      ]
        .map(csvCell)
        .join(",")
    })
    const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `board-daitai-projects-${formatDateStamp()}.csv`)
    showToast(`案件データ（${state.projects.length}件）をCSV出力しました。`)
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(buildPayload(), null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    downloadBlob(blob, `board-daitai-backup-${formatDateStamp()}.json`)
    showToast("JSONバックアップを保存しました。")
  }

  async function handleImportJson(e) {
    const input = e.target
    const file = input.files && input.files[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.projects)) {
        showToast("バックアップJSONの形式が正しくありません。")
        return
      }
      const msg = `現在のデータを上書きし、JSONファイル（案件${parsed.projects.length}件）から復元しますか？`
      if (!window.confirm(msg)) return

      applyPayload(parsed)
      resetFilters()
      resetProjectForm()
      resetClientForm()
      resetItemForm()
      await persistAll()
      renderAll()
      showToast("JSONバックアップからデータを復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    } finally {
      input.value = ""
    }
  }

  async function handleReseedSample() {
    const msg =
      "現在の案件・取引先・品目データをサンプルデータ（6案件・4取引先・3品目）で上書き再投入しますか？"
    if (!window.confirm(msg)) return

    applyPayload(createSampleData())
    resetFilters()
    resetProjectForm()
    resetClientForm()
    resetItemForm()
    await persistAll()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  async function handleResetAll() {
    const msg =
      "すべての案件・取引先マスタ・定番品目マスタを0件に初期化しますか？（この操作は取り消せません）"
    if (!window.confirm(msg)) return

    state.projects = []
    state.clients = []
    state.items = []
    resetFilters()
    resetProjectForm()
    resetClientForm()
    resetItemForm()
    await persistAll()
    renderAll()
    showToast("すべてのデータを0件にリセットしました。")
  }

  function resetFilters() {
    state.filters = {
      keyword: "",
      status: "",
      client: "",
      payment: "",
    }
  }

  /* ---------- Event Binding ---------- */

  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Header new button
    document.getElementById("header-new-btn").addEventListener("click", () => {
      resetProjectForm()
      switchTab("form")
      document.getElementById("project-name").focus()
    })

    // Storage bar & data tab folder buttons
    document.getElementById("bar-pick-folder-btn").addEventListener("click", handlePickFolder)
    document.getElementById("bar-reconnect-btn").addEventListener("click", handleReconnectFolder)
    document.getElementById("bar-disconnect-btn").addEventListener("click", handleDisconnectFolder)
    document.getElementById("data-pick-folder-btn").addEventListener("click", handlePickFolder)
    document.getElementById("data-save-folder-btn").addEventListener("click", () => {
      writeToFolder(false)
    })
    document
      .getElementById("data-disconnect-folder-btn")
      .addEventListener("click", handleDisconnectFolder)

    // Filters
    document.getElementById("filter-keyword").addEventListener("input", (e) => {
      state.filters.keyword = e.target.value
      renderProjectList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderStatusChips()
      renderProjectList()
    })
    document.getElementById("filter-client").addEventListener("change", (e) => {
      state.filters.client = e.target.value
      renderProjectList()
    })
    document.getElementById("filter-payment").addEventListener("change", (e) => {
      state.filters.payment = e.target.value
      renderProjectList()
    })
    document.getElementById("filter-reset-btn").addEventListener("click", () => {
      resetFilters()
      renderFilterOptions()
      renderStatusChips()
      renderProjectList()
    })

    // Status chips
    document.getElementById("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      state.filters.status = btn.dataset.chipStatus
      document.getElementById("filter-status").value = state.filters.status
      renderStatusChips()
      renderProjectList()
    })

    // Record list delegated actions
    const recordList = document.getElementById("record-list")
    recordList.addEventListener("click", (e) => {
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const action = emptyBtn.dataset.emptyAction
        if (action === "new") {
          resetProjectForm()
          switchTab("form")
        } else if (action === "reseed") {
          handleReseedSample()
        } else if (action === "reset-filter") {
          resetFilters()
          renderFilterOptions()
          renderStatusChips()
          renderProjectList()
        }
        return
      }

      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      if (action === "edit-project") {
        startEditProject(id)
      } else if (action === "delete-project") {
        handleDeleteProject(id)
      }
    })

    recordList.addEventListener("change", (e) => {
      const select = e.target.closest('[data-action="quick-status"]')
      if (!select) return
      handleQuickStatusChange(select.dataset.id, select.value)
    })

    // Project form
    document.getElementById("project-form").addEventListener("submit", handleProjectSubmit)
    document.getElementById("project-reset-btn").addEventListener("click", () => {
      resetProjectForm()
      showToast("入力フォームをクリアしました。")
    })
    document.getElementById("project-cancel-edit-btn").addEventListener("click", () => {
      resetProjectForm()
    })
    document.getElementById("project-estimate").addEventListener("input", updateFormCalculation)
    document.getElementById("project-outsource").addEventListener("input", updateFormCalculation)
    document.getElementById("project-client").addEventListener("input", updateClientHint)
    document.getElementById("apply-item-replace-btn").addEventListener("click", () => {
      applyStandardItem("replace")
    })
    document.getElementById("apply-item-add-btn").addEventListener("click", () => {
      applyStandardItem("add")
    })

    // Master forms & lists
    document.getElementById("client-form").addEventListener("submit", handleClientSubmit)
    document.getElementById("client-cancel-edit-btn").addEventListener("click", resetClientForm)
    document.getElementById("item-form").addEventListener("submit", handleItemSubmit)
    document.getElementById("item-cancel-edit-btn").addEventListener("click", resetItemForm)

    document.getElementById("panel-master").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-master-action]")
      if (!btn) return
      const action = btn.dataset.masterAction
      const id = btn.dataset.id
      if (action === "edit-client") startEditClient(id)
      else if (action === "delete-client") handleDeleteClient(id)
      else if (action === "edit-item") startEditItem(id)
      else if (action === "delete-item") handleDeleteItem(id)
    })

    // Data management
    document.getElementById("export-csv-btn").addEventListener("click", handleExportCsv)
    document.getElementById("export-json-btn").addEventListener("click", handleExportJson)
    document.getElementById("import-json-input").addEventListener("change", handleImportJson)
    document.getElementById("reseed-sample-btn").addEventListener("click", handleReseedSample)
    document.getElementById("reset-all-btn").addEventListener("click", handleResetAll)
  }

  /* ---------- Init ---------- */

  function init() {
    const loaded = loadFromLocalStorage()
    if (!loaded) {
      applyPayload(createSampleData())
      saveToLocalStorage()
    }
    resetProjectForm()
    bindEvents()
    renderAll()
    initFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
