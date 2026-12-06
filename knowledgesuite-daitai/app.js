;(() => {
  "use strict"

  const STORAGE_KEY = "knowledgesuite_daitai_state_v1"
  const FS_DB_NAME = "knowledgesuite_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILE_NAME = "knowledgesuite-daitai-data.json"

  const RECORD_TYPES = ["顧客マスタ", "商談案件", "営業日報"]
  const CLOSED_STATUSES = ["完了・受注", "失注・保留"]

  const state = {
    records: [],
    statuses: [],
    members: [],
    activeTab: "list",
    filters: {
      type: "",
      search: "",
      status: "",
      owner: "",
      sort: "dateDesc",
    },
    editingId: null,
    fs: {
      supported: typeof window !== "undefined" && typeof window.showDirectoryPicker === "function",
      handle: null,
      connected: false,
      needsReconnect: false,
      folderName: "",
      lastSavedAt: "",
    },
  }

  let toastTimer = null

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatCurrency(amount) {
    const n = Number(amount)
    const safe = Number.isFinite(n) && n > 0 ? Math.round(n) : 0
    return `¥${safe.toLocaleString("ja-JP")}`
  }

  function formatDateYmd(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, "0")
    const d = String(date.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function getDayOffsetDate(offset) {
    const d = new Date()
    d.setDate(d.getDate() + offset)
    return formatDateYmd(d)
  }

  function getNowIso() {
    return new Date().toISOString()
  }

  function formatShortTime(iso) {
    if (!iso) return ""
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ""
    return d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  function isOverdue(record, todayYmd) {
    if (!record.nextDate) return false
    if (CLOSED_STATUSES.includes(record.status)) return false
    return record.nextDate < todayYmd
  }

  function createSeedData() {
    const nowIso = getNowIso()
    return {
      statuses: [
        "初回接触",
        "ヒアリング中",
        "提案・見積中",
        "稟議・最終調整",
        "完了・受注",
        "失注・保留",
      ],
      members: [
        { id: "M-001", name: "佐藤 健太", dept: "法人営業一課" },
        { id: "M-002", name: "鈴木 美咲", dept: "法人営業二課" },
        { id: "M-003", name: "田中 大輔", dept: "フィールド営業" },
        { id: "M-004", name: "伊藤 真由美", dept: "営業事務・サポート" },
      ],
      records: [
        {
          id: "KS-001",
          type: "商談案件",
          company: "株式会社名古屋金属製作所",
          contact: "生産管理部 部長 岡田 剛",
          title: "受注台帳・納品スケジュール共有アプリの段階導入",
          owner: "佐藤 健太",
          status: "稟議・最終調整",
          amount: 1650000,
          activityDate: getDayOffsetDate(-2),
          nextDate: getDayOffsetDate(-1),
          memo: "最終見積165万円を提出済み。工場と営業の12名がID課金なしで閲覧できる点を高く評価。今週中に社長決裁の確認コール実施。",
          updatedAt: nowIso,
        },
        {
          id: "KS-002",
          type: "営業日報",
          company: "協和冷凍運輸株式会社",
          contact: "配車課長 井上 智弘",
          title: "【訪問日報】配車日報のペーパーレス化ヒアリング実施",
          owner: "田中 大輔",
          status: "ヒアリング中",
          amount: 880000,
          activityDate: getDayOffsetDate(-1),
          nextDate: getDayOffsetDate(3),
          memo: "ドライバー18名分の点呼・配車メモを事務所PCで一元管理したい要望。現行SFAはユーザー単価がネック。次回デモ画面を持参予定。",
          updatedAt: nowIso,
        },
        {
          id: "KS-003",
          type: "顧客マスタ",
          company: "株式会社わかば介護サービス",
          contact: "施設長 松本 由紀子",
          title: "既存顧客カルテ（3事業所・連絡窓口集約）",
          owner: "鈴木 美咲",
          status: "完了・受注",
          amount: 620000,
          activityDate: getDayOffsetDate(-14),
          nextDate: getDayOffsetDate(12),
          memo: "年次保守契約中。第3事業所のケアマネ向けシフト連絡表の追加相談あり。来月定例訪問で要件確認。",
          updatedAt: nowIso,
        },
        {
          id: "KS-004",
          type: "商談案件",
          company: "大和建設コンサルタント株式会社",
          contact: "技術部 次長 山本 達郎",
          title: "現場点検写真・顧客対応履歴の一元管理ボード導入",
          owner: "佐藤 健太",
          status: "提案・見積中",
          amount: 1200000,
          activityDate: getDayOffsetDate(-4),
          nextDate: getDayOffsetDate(2),
          memo: "協力会社への共有用CSV出力が必須条件。初回見積120万円を送付済みで、来週月曜にオンラインで仕様すり合わせ。",
          updatedAt: nowIso,
        },
        {
          id: "KS-005",
          type: "営業日報",
          company: "株式会社ひかり印刷工房",
          contact: "代表取締役 吉田 隆",
          title: "【商談日報】見積フォロー＆印刷仕様書管理の課題聴取",
          owner: "鈴木 美咲",
          status: "提案・見積中",
          amount: 540000,
          activityDate: getDayOffsetDate(0),
          nextDate: getDayOffsetDate(5),
          memo: "営業事務の伊藤さんとも連携し、過去案件の版下・リピート履歴を1画面で引けるサンプルを提示。好感触。",
          updatedAt: nowIso,
        },
        {
          id: "KS-006",
          type: "顧客マスタ",
          company: "社会福祉法人あおば福祉会",
          contact: "事務局長 原田 健司",
          title: "法人本部・問い合わせ＆対応履歴台帳（導入検討先）",
          owner: "伊藤 真由美",
          status: "初回接触",
          amount: 0,
          activityDate: getDayOffsetDate(-5),
          nextDate: getDayOffsetDate(4),
          memo: "Web問い合わせより資料請求。複数拠点の事務スタッフ全員で使える固定費の低い台帳を探している。資料送付済み。",
          updatedAt: nowIso,
        },
      ],
    }
  }

  function normalizeDataset(raw) {
    const seed = createSeedData()
    const nowIso = getNowIso()
    const statuses =
      Array.isArray(raw?.statuses) && raw.statuses.length > 0
        ? raw.statuses.map((s) => String(s).trim()).filter(Boolean)
        : seed.statuses
    const members =
      Array.isArray(raw?.members) && raw.members.length > 0
        ? raw.members
            .map((m, i) =>
              typeof m === "string"
                ? { id: `M-${String(i + 1).padStart(3, "0")}`, name: m.trim(), dept: "" }
                : {
                    id: String(m?.id || `M-${String(i + 1).padStart(3, "0")}`),
                    name: String(m?.name || "").trim(),
                    dept: String(m?.dept || "").trim(),
                  },
            )
            .filter((m) => m.name)
        : seed.members
    const rawRecords = Array.isArray(raw?.records) ? raw.records : []
    const records = rawRecords.map((r, idx) => ({
      id: String(r?.id || `KS-${String(idx + 1).padStart(3, "0")}`),
      type: RECORD_TYPES.includes(r?.type) ? r.type : "商談案件",
      company: String(r?.company || "").trim(),
      contact: String(r?.contact || "").trim(),
      title: String(r?.title || "").trim(),
      owner: String(r?.owner || members[0]?.name || "").trim(),
      status: String(r?.status || statuses[0] || "初回接触").trim(),
      amount: Math.max(0, Number(r?.amount) || 0),
      activityDate: String(r?.activityDate || formatDateYmd(new Date())),
      nextDate: String(r?.nextDate || ""),
      memo: String(r?.memo || "").trim(),
      updatedAt: String(r?.updatedAt || nowIso),
    }))
    return { records, statuses, members }
  }

  /* ---------- IndexedDB for File System Access API ---------- */

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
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
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore
    }
  }

  async function loadHandleFromDb() {
    try {
      const db = await openHandleDb()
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
      const db = await openHandleDb()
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

  /* ---------- Persistence ---------- */

  function getSerializablePayload() {
    return {
      version: 1,
      updatedAt: getNowIso(),
      records: state.records,
      statuses: state.statuses,
      members: state.members,
    }
  }

  function saveToLocalStorage(payload) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore
    }
  }

  async function writeToConnectedFolder(payload) {
    if (!state.fs.connected || !state.fs.handle) return false
    try {
      const fileHandle = await state.fs.handle.getFileHandle(FS_FILE_NAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(payload, null, 2))
      await writable.close()
      return true
    } catch {
      state.fs.connected = false
      state.fs.needsReconnect = true
      updateStorageUI()
      showToast("フォルダへの自動保存に失敗したため、ブラウザ内保存へ切り替えました。")
      return false
    }
  }

  async function readFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(FS_FILE_NAME)
      const file = await fileHandle.getFile()
      return JSON.parse(await file.text())
    } catch {
      return null
    }
  }

  async function persistState() {
    const payload = getSerializablePayload()
    saveToLocalStorage(payload)
    if (state.fs.connected && state.fs.handle) {
      await writeToConnectedFolder(payload)
    }
    state.fs.lastSavedAt = payload.updatedAt
    updateStorageUI()
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        const normalized = normalizeDataset(parsed)
        state.records = normalized.records
        state.statuses = normalized.statuses
        state.members = normalized.members
        state.fs.lastSavedAt = parsed.updatedAt || ""
        return
      }
    } catch {
      // Fallback
    }
    const seed = createSeedData()
    state.records = seed.records
    state.statuses = seed.statuses
    state.members = seed.members
    saveToLocalStorage(getSerializablePayload())
  }

  async function initFolderHandle() {
    if (!state.fs.supported) {
      updateStorageUI()
      return
    }
    const handle = await loadHandleFromDb()
    if (!handle) {
      updateStorageUI()
      return
    }
    state.fs.handle = handle
    state.fs.folderName = handle.name || "選択済みフォルダ"
    try {
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.connected = true
        state.fs.needsReconnect = false
        const folderData = await readFromFolder(handle)
        if (folderData && Array.isArray(folderData.records)) {
          const normalized = normalizeDataset(folderData)
          state.records = normalized.records
          state.statuses = normalized.statuses
          state.members = normalized.members
          saveToLocalStorage(getSerializablePayload())
          renderAll()
        }
      } else {
        state.fs.connected = false
        state.fs.needsReconnect = true
      }
    } catch {
      state.fs.connected = false
      state.fs.needsReconnect = true
    }
    updateStorageUI()
  }

  async function connectFolder() {
    if (!state.fs.supported) {
      showToast("お使いのブラウザはフォルダ自動保存に非対応です（ブラウザ内へ自動保存されます）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      state.fs.handle = handle
      state.fs.folderName = handle.name || "指定フォルダ"
      state.fs.connected = true
      state.fs.needsReconnect = false
      await saveHandleToDb(handle)

      const existing = await readFromFolder(handle)
      if (existing && Array.isArray(existing.records)) {
        const useFolder = window.confirm(
          `選択したフォルダに既存の ${FS_FILE_NAME} が見つかりました。\n「OK」でフォルダ内のデータを読み込み、「キャンセル」で現在の画面データで上書き保存します。`,
        )
        if (useFolder) {
          const normalized = normalizeDataset(existing)
          state.records = normalized.records
          state.statuses = normalized.statuses
          state.members = normalized.members
          saveToLocalStorage(getSerializablePayload())
          renderAll()
          updateStorageUI()
          showToast(`フォルダ「${state.fs.folderName}」のデータを読み込みました。`)
          return
        }
      }
      await persistState()
      showToast(`フォルダ「${state.fs.folderName}」への自動保存を開始しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携を完了できませんでした。")
    }
  }

  async function reconnectFolder() {
    if (!state.fs.handle) {
      await connectFolder()
      return
    }
    try {
      const perm = await state.fs.handle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.connected = true
        state.fs.needsReconnect = false
        await persistState()
        showToast(`フォルダ「${state.fs.folderName}」へ再接続しました。`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    state.fs.handle = null
    state.fs.connected = false
    state.fs.needsReconnect = false
    state.fs.folderName = ""
    await clearHandleFromDb()
    updateStorageUI()
    showToast("フォルダ連携を解除しました（以降はブラウザ内へ自動保存）。")
  }

  function updateStorageUI() {
    const bar = document.getElementById("storage-bar")
    const text = document.getElementById("storage-status-text")
    const topReconnect = document.getElementById("storage-reconnect-btn")
    const fsReconnect = document.getElementById("fs-reconnect-btn")
    const fsDisconnect = document.getElementById("fs-disconnect-btn")
    const fsConnect = document.getElementById("fs-connect-btn")
    const fsSupport = document.getElementById("fs-support-text")

    const timeStr = state.fs.lastSavedAt
      ? `（最終保存 ${formatShortTime(state.fs.lastSavedAt)}）`
      : ""

    bar.classList.remove("is-connected", "is-reconnect")
    if (state.fs.connected) {
      bar.classList.add("is-connected")
      text.textContent = `保存先：PCフォルダ「${state.fs.folderName}」へ自動保存中${timeStr}`
      topReconnect.classList.add("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.remove("hidden")
    } else if (state.fs.needsReconnect) {
      bar.classList.add("is-reconnect")
      text.textContent = `保存先：フォルダ「${state.fs.folderName}」の再接続待ち（現在はブラウザ内保存）`
      topReconnect.classList.remove("hidden")
      fsReconnect.classList.remove("hidden")
      fsDisconnect.classList.remove("hidden")
    } else {
      text.textContent = `保存先：ブラウザ内（localStorage）自動保存${timeStr}`
      topReconnect.classList.add("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.add("hidden")
    }

    if (!state.fs.supported) {
      fsConnect.disabled = true
      fsConnect.textContent = "このブラウザはフォルダ連携非対応"
      fsSupport.textContent =
        "現在お使いのブラウザはフォルダ自動保存APIに非対応です。データはブラウザ内（localStorage）へ自動保存されるため、共有やバックアップはJSON／CSV出力をご利用ください。"
    }
  }

  /* ---------- UI Rendering ---------- */

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", active ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function renderSelects() {
    const statusFilter = document.getElementById("filter-status")
    statusFilter.innerHTML =
      `<option value="">すべてのステータス</option>` +
      state.statuses
        .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
        .join("")
    statusFilter.value = state.statuses.includes(state.filters.status) ? state.filters.status : ""

    const ownerFilter = document.getElementById("filter-owner")
    ownerFilter.innerHTML =
      `<option value="">すべてのメンバー</option>` +
      state.members
        .map((m) => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}</option>`)
        .join("")
    ownerFilter.value = state.members.some((m) => m.name === state.filters.owner)
      ? state.filters.owner
      : ""

    const fStatus = document.getElementById("f-status")
    const prevS = fStatus.value
    fStatus.innerHTML = state.statuses
      .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
      .join("")
    if (state.statuses.includes(prevS)) fStatus.value = prevS

    const fOwner = document.getElementById("f-owner")
    const prevO = fOwner.value
    fOwner.innerHTML = state.members
      .map((m) => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}</option>`)
      .join("")
    if (state.members.some((m) => m.name === prevO)) fOwner.value = prevO
  }

  function renderKpis() {
    const todayYmd = formatDateYmd(new Date())
    const weekAgoYmd = getDayOffsetDate(-7)

    const customers = state.records.filter((r) => r.type === "顧客マスタ").length
    const deals = state.records.filter((r) => r.type === "商談案件")
    const reports = state.records.filter((r) => r.type === "営業日報")
    const activeDeals = deals.filter((r) => !CLOSED_STATUSES.includes(r.status))
    const activeAmount = activeDeals.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
    const recentReports = reports.filter((r) => (r.activityDate || "") >= weekAgoYmd).length
    const overdueCount = state.records.filter((r) => isOverdue(r, todayYmd)).length

    document.getElementById("kpi-total-count").textContent = `${state.records.length}件`
    document.getElementById("kpi-breakdown").textContent =
      `顧客 ${customers} / 商談 ${deals.length} / 日報 ${reports.length}`
    document.getElementById("kpi-deal-amount").textContent = formatCurrency(activeAmount)
    document.getElementById("kpi-deal-sub").textContent = `進行中商談 ${activeDeals.length}件`
    document.getElementById("kpi-report-count").textContent = `${recentReports}件`
    document.getElementById("kpi-member-sub").textContent = `登録メンバー ${state.members.length}名`
    document.getElementById("kpi-overdue-count").textContent = `${overdueCount}件`
  }

  function renderTypeChips() {
    const wrap = document.getElementById("type-chips")
    const counts = new Map()
    state.records.forEach((r) => counts.set(r.type, (counts.get(r.type) || 0) + 1))

    const chips = [
      `<button type="button" class="chip-btn ${state.filters.type === "" ? "active" : ""}" data-chip-type="">すべて (${state.records.length})</button>`,
      ...RECORD_TYPES.map(
        (t) =>
          `<button type="button" class="chip-btn ${state.filters.type === t ? "active" : ""}" data-chip-type="${escapeHtml(t)}">${escapeHtml(t)} (${counts.get(t) || 0})</button>`,
      ),
    ]
    wrap.innerHTML = chips.join("")
  }

  function getFilteredRecords() {
    const q = state.filters.search.trim().toLowerCase()
    const filtered = state.records.filter((r) => {
      if (state.filters.type && r.type !== state.filters.type) return false
      if (state.filters.status && r.status !== state.filters.status) return false
      if (state.filters.owner && r.owner !== state.filters.owner) return false
      if (q) {
        const hay =
          `${r.company} ${r.contact} ${r.title} ${r.owner} ${r.status} ${r.memo}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return filtered.sort((a, b) => {
      if (state.filters.sort === "nextAsc") {
        const da = a.nextDate || "9999-12-31"
        const db = b.nextDate || "9999-12-31"
        return da.localeCompare(db)
      }
      if (state.filters.sort === "amountDesc") {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0)
      }
      return (b.activityDate || "").localeCompare(a.activityDate || "")
    })
  }

  function renderList() {
    const todayYmd = formatDateYmd(new Date())
    const filtered = getFilteredRecords()
    document.getElementById("list-count-text").textContent =
      `全${state.records.length}件中 ${filtered.length}件を表示`

    const container = document.getElementById("record-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致するレコードがありません。絞り込みを解除するか新規登録してください。</div>`
      return
    }

    container.innerHTML = filtered
      .map((r) => {
        const overdue = isOverdue(r, todayYmd)
        return `
        <article class="record-card">
          <div class="record-top">
            <div class="record-badges">
              <span class="badge badge-type-${escapeHtml(r.type)}">${escapeHtml(r.type)}</span>
              <span class="badge badge-status">${escapeHtml(r.status)}</span>
              ${overdue ? `<span class="badge badge-overdue">次回対応 期限超過</span>` : ""}
            </div>
            <span class="meta-label">ID：${escapeHtml(r.id)}</span>
          </div>

          <h3 class="record-title">${escapeHtml(r.title)}</h3>
          <div class="record-company">
            ${escapeHtml(r.company)}${r.contact ? ` ／ 先方担当：${escapeHtml(r.contact)}` : ""}
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">自社担当</span>
              <span class="meta-value">${escapeHtml(r.owner || "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">見込・取引額</span>
              <span class="meta-value">${r.amount > 0 ? formatCurrency(r.amount) : "—"}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">実施日・登録日</span>
              <span class="meta-value">${escapeHtml(r.activityDate || "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">次回対応予定日</span>
              <span class="meta-value ${overdue ? "is-overdue" : ""}">${escapeHtml(r.nextDate || "未設定")}</span>
            </div>
          </div>

          ${r.memo ? `<div class="record-memo">${escapeHtml(r.memo)}</div>` : ""}

          <div class="record-footer">
            <div class="quick-status-wrap">
              <span class="quick-status-label">ステータス更新：</span>
              <select class="quick-status-select" data-quick-status="${escapeHtml(r.id)}" aria-label="ステータスを変更">
                ${state.statuses
                  .map(
                    (s) =>
                      `<option value="${escapeHtml(s)}" ${r.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit="${escapeHtml(r.id)}">編集</button>
              <button type="button" class="btn btn-sm" data-del="${escapeHtml(r.id)}">削除</button>
            </div>
          </div>
        </article>
      `
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("status-master-list").innerHTML =
      state.statuses.length === 0
        ? `<div class="empty-state">ステータスが未登録です。</div>`
        : state.statuses
            .map(
              (s) => `
          <div class="master-item">
            <div class="master-item-info"><strong>${escapeHtml(s)}</strong></div>
            <button type="button" class="btn btn-sm" data-del-status="${escapeHtml(s)}">削除</button>
          </div>
        `,
            )
            .join("")

    document.getElementById("member-master-list").innerHTML =
      state.members.length === 0
        ? `<div class="empty-state">メンバーが未登録です。</div>`
        : state.members
            .map(
              (m) => `
          <div class="master-item">
            <div class="master-item-info">
              <strong>${escapeHtml(m.name)}</strong>
              ${m.dept ? `<span class="master-item-sub">${escapeHtml(m.dept)}</span>` : ""}
            </div>
            <button type="button" class="btn btn-sm" data-del-member="${escapeHtml(m.id)}">削除</button>
          </div>
        `,
            )
            .join("")
  }

  function renderAll() {
    renderSelects()
    renderKpis()
    renderTypeChips()
    renderList()
    renderMasters()
  }

  function resetForm() {
    state.editingId = null
    document.getElementById("record-form").reset()
    document.getElementById("f-activity-date").value = formatDateYmd(new Date())
    document.getElementById("form-title").textContent = "顧客・商談・日報の新規登録"
    document.getElementById("form-submit-btn").textContent = "この内容で保存する"
    document.getElementById("edit-banner").classList.add("hidden")
  }

  function startEdit(id) {
    const item = state.records.find((r) => r.id === id)
    if (!item) return
    state.editingId = item.id
    document.getElementById("f-type").value = item.type
    document.getElementById("f-status").value = item.status
    document.getElementById("f-company").value = item.company
    document.getElementById("f-contact").value = item.contact
    document.getElementById("f-title").value = item.title
    document.getElementById("f-owner").value = item.owner
    document.getElementById("f-amount").value = item.amount || ""
    document.getElementById("f-activity-date").value = item.activityDate
    document.getElementById("f-next-date").value = item.nextDate
    document.getElementById("f-memo").value = item.memo
    document.getElementById("form-title").textContent = `レコードを編集：${item.company}`
    document.getElementById("form-submit-btn").textContent = "変更を保存する"
    document.getElementById("edit-banner-text").textContent =
      `編集中（${item.type}）：${item.company} ／ ${item.title}`
    document.getElementById("edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  /* ---------- Export / Import ---------- */

  function downloadBlob(blob, filename) {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  function exportCsv() {
    const header = [
      "ID",
      "種別",
      "顧客企業名",
      "先方担当者",
      "件名・タイトル",
      "自社担当者",
      "ステータス",
      "見込金額",
      "実施日・登録日",
      "次回対応予定日",
      "日報・商談メモ",
    ]
    const rows = state.records.map((r) => [
      r.id,
      r.type,
      r.company,
      r.contact,
      r.title,
      r.owner,
      r.status,
      r.amount,
      r.activityDate,
      r.nextDate,
      r.memo,
    ])
    const csv = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      "knowledgesuite-daitai-records.csv",
    )
    showToast("全レコードCSVをダウンロードしました。")
  }

  function exportJson() {
    downloadBlob(
      new Blob([JSON.stringify(getSerializablePayload(), null, 2)], {
        type: "application/json",
      }),
      FS_FILE_NAME,
    )
    showToast("JSONバックアップを保存しました。")
  }

  async function importJson(file) {
    try {
      const parsed = JSON.parse(await file.text())
      if (!Array.isArray(parsed.records)) {
        showToast("有効なバックアップJSONではありません。")
        return
      }
      const normalized = normalizeDataset(parsed)
      state.records = normalized.records
      state.statuses = normalized.statuses
      state.members = normalized.members
      await persistState()
      renderAll()
      showToast(`JSONから${state.records.length}件のレコードを復元しました。`)
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    }
  }

  /* ---------- Event Binding ---------- */

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("header-new-btn").addEventListener("click", () => {
      resetForm()
      switchTab("form")
    })
    document.getElementById("list-new-btn").addEventListener("click", () => {
      resetForm()
      switchTab("form")
    })
    document.getElementById("storage-open-data-btn").addEventListener("click", () => {
      switchTab("data")
    })
    document.getElementById("storage-reconnect-btn").addEventListener("click", reconnectFolder)

    document.getElementById("type-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-type]")
      if (!btn) return
      state.filters.type = btn.dataset.chipType
      renderTypeChips()
      renderList()
    })

    document.getElementById("filter-search").addEventListener("input", (e) => {
      state.filters.search = e.target.value
      renderList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderList()
    })
    document.getElementById("filter-owner").addEventListener("change", (e) => {
      state.filters.owner = e.target.value
      renderList()
    })
    document.getElementById("filter-sort").addEventListener("change", (e) => {
      state.filters.sort = e.target.value
      renderList()
    })
    document.getElementById("filter-reset-btn").addEventListener("click", () => {
      state.filters = { type: "", search: "", status: "", owner: "", sort: "dateDesc" }
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-status").value = ""
      document.getElementById("filter-owner").value = ""
      document.getElementById("filter-sort").value = "dateDesc"
      renderTypeChips()
      renderList()
    })

    document.getElementById("record-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit]")
      if (editBtn) {
        startEdit(editBtn.dataset.edit)
        return
      }
      const delBtn = e.target.closest("[data-del]")
      if (delBtn) {
        const item = state.records.find((r) => r.id === delBtn.dataset.del)
        if (!item) return
        if (!window.confirm(`「${item.company}／${item.title}」を削除しますか？`)) return
        state.records = state.records.filter((r) => r.id !== item.id)
        await persistState()
        renderAll()
        showToast("レコードを削除しました。")
      }
    })

    document.getElementById("record-list").addEventListener("change", async (e) => {
      const sel = e.target.closest("[data-quick-status]")
      if (!sel) return
      const item = state.records.find((r) => r.id === sel.dataset.quickStatus)
      if (!item) return
      item.status = sel.value
      item.updatedAt = getNowIso()
      await persistState()
      renderAll()
      showToast(`ステータスを「${item.status}」へ更新しました。`)
    })

    document.getElementById("record-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const payload = {
        id: state.editingId || `KS-${String(Date.now()).slice(-6)}`,
        type: document.getElementById("f-type").value,
        status: document.getElementById("f-status").value,
        company: document.getElementById("f-company").value.trim(),
        contact: document.getElementById("f-contact").value.trim(),
        title: document.getElementById("f-title").value.trim(),
        owner: document.getElementById("f-owner").value,
        amount: Math.max(0, Number(document.getElementById("f-amount").value) || 0),
        activityDate: document.getElementById("f-activity-date").value,
        nextDate: document.getElementById("f-next-date").value,
        memo: document.getElementById("f-memo").value.trim(),
        updatedAt: getNowIso(),
      }
      const idx = state.records.findIndex((r) => r.id === payload.id)
      if (idx >= 0) {
        state.records[idx] = payload
        showToast("レコードを更新しました。")
      } else {
        state.records.unshift(payload)
        showToast(`${payload.type}を登録しました。`)
      }
      await persistState()
      resetForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("form-reset-btn").addEventListener("click", resetForm)
    document.getElementById("cancel-edit-btn").addEventListener("click", () => {
      resetForm()
      switchTab("list")
    })

    document.getElementById("status-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("new-status-name").value.trim()
      if (!name) return
      if (state.statuses.includes(name)) {
        showToast("同名のステータスがすでに登録されています。")
        return
      }
      state.statuses.push(name)
      e.target.reset()
      await persistState()
      renderAll()
      showToast(`ステータス「${name}」を追加しました。`)
    })

    document.getElementById("status-master-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-status]")
      if (!btn) return
      if (state.statuses.length <= 1) {
        showToast("ステータスは最低1件残す必要があります。")
        return
      }
      const name = btn.dataset.delStatus
      if (!window.confirm(`ステータス「${name}」を削除しますか？`)) return
      state.statuses = state.statuses.filter((s) => s !== name)
      await persistState()
      renderAll()
      showToast(`ステータス「${name}」を削除しました。`)
    })

    document.getElementById("member-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("new-member-name").value.trim()
      const dept = document.getElementById("new-member-dept").value.trim()
      if (!name) return
      if (state.members.some((m) => m.name === name)) {
        showToast("同名のメンバーがすでに登録されています。")
        return
      }
      state.members.push({ id: `M-${String(Date.now()).slice(-5)}`, name, dept })
      e.target.reset()
      await persistState()
      renderAll()
      showToast(`メンバー「${name}」を追加しました。`)
    })

    document.getElementById("member-master-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-member]")
      if (!btn) return
      if (state.members.length <= 1) {
        showToast("メンバーは最低1名残す必要があります。")
        return
      }
      const target = state.members.find((m) => m.id === btn.dataset.delMember)
      if (!target) return
      if (!window.confirm(`メンバー「${target.name}」を削除しますか？`)) return
      state.members = state.members.filter((m) => m.id !== target.id)
      await persistState()
      renderAll()
      showToast(`メンバー「${target.name}」を削除しました。`)
    })

    document.getElementById("fs-connect-btn").addEventListener("click", connectFolder)
    document.getElementById("fs-reconnect-btn").addEventListener("click", reconnectFolder)
    document.getElementById("fs-disconnect-btn").addEventListener("click", disconnectFolder)
    document.getElementById("export-csv-btn").addEventListener("click", exportCsv)
    document.getElementById("export-json-btn").addEventListener("click", exportJson)
    document.getElementById("import-json-input").addEventListener("change", async (e) => {
      const file = e.target.files?.[0]
      if (file) await importJson(file)
      e.target.value = ""
    })

    document.getElementById("reseed-sample-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "現在のレコード・ステータス・メンバーを初期サンプル（6社）で上書き再投入します。よろしいですか？",
        )
      ) {
        return
      }
      const seed = createSeedData()
      state.records = seed.records
      state.statuses = seed.statuses
      state.members = seed.members
      await persistState()
      resetForm()
      renderAll()
      showToast("初期サンプルデータ（6件）を再投入しました。")
    })

    document.getElementById("reset-all-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "登録済みの全レコードを削除し、0件へ初期化します。この操作は元に戻せません。実行しますか？",
        )
      ) {
        return
      }
      state.records = []
      await persistState()
      resetForm()
      renderAll()
      showToast("全レコードを0件に初期化しました。")
    })
  }

  /* ---------- Boot ---------- */

  loadInitialState()
  bindEvents()
  resetForm()
  renderAll()
  updateStorageUI()
  initFolderHandle()
})()
