;(() => {
  "use strict"

  const STORAGE_KEY = "salesforce_daitai_state_v1"
  const FS_DB_NAME = "salesforce_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILE_NAME = "salesforce-daitai-data.json"

  const PHASES = [
    { name: "リード", color: "#64748b", bg: "#f1f5f9", defaultProb: 10 },
    { name: "アポ済", color: "#0369a1", bg: "#e0f2fe", defaultProb: 20 },
    { name: "ヒアリング", color: "#0f766e", bg: "#e6f4f1", defaultProb: 40 },
    { name: "提案・見積", color: "#b45309", bg: "#fef3c7", defaultProb: 60 },
    { name: "クロージング", color: "#7c3aed", bg: "#ede9fe", defaultProb: 80 },
    { name: "受注", color: "#15803d", bg: "#dcfce7", defaultProb: 100 },
    { name: "失注", color: "#b91c1c", bg: "#fee2e2", defaultProb: 0 },
  ]

  const PHASE_MAP = new Map(PHASES.map((p) => [p.name, p]))

  const state = {
    deals: [],
    accounts: [],
    reps: [],
    activeTab: "list",
    filters: {
      search: "",
      phase: "",
      owner: "",
      sort: "closeDateAsc",
    },
    editingDealId: null,
    editingAccountId: null,
    editingRepId: null,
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

  /* ---------- Utilities ---------- */

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatCurrency(amount) {
    const num = Number(amount)
    const safe = Number.isFinite(num) ? Math.round(num) : 0
    return `¥${safe.toLocaleString("ja-JP")}`
  }

  function formatDateYmd(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, "0")
    const d = String(date.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function getMonthOffsetDate(monthOffset, day) {
    const now = new Date()
    const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
    target.setDate(Math.min(day, lastDay))
    return formatDateYmd(target)
  }

  function getCurrentYearMonth() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    return { key: `${y}-${m}`, label: `${y}年${now.getMonth() + 1}月` }
  }

  function getNowIso() {
    return new Date().toISOString()
  }

  function formatShortTime(iso) {
    if (!iso) return ""
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ""
    const hh = String(d.getHours()).padStart(2, "0")
    const mm = String(d.getMinutes()).padStart(2, "0")
    const ss = String(d.getSeconds()).padStart(2, "0")
    return `${hh}:${mm}:${ss}`
  }

  function generateId(prefix, existingList) {
    const existing = new Set(existingList.map((item) => item.id))
    let num = existingList.length + 1
    while (existing.has(`${prefix}-${String(num).padStart(3, "0")}`)) {
      num += 1
    }
    return `${prefix}-${String(num).padStart(3, "0")}`
  }

  function calcWeightedAmount(deal) {
    if (!deal || deal.phase === "失注") return 0
    const amount = Number(deal.amount) || 0
    const prob = Math.min(100, Math.max(0, Number(deal.probability) || 0))
    return Math.round((amount * prob) / 100)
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

  /* ---------- Seed Data ---------- */

  function createSeedData() {
    const nowIso = getNowIso()
    const accounts = [
      {
        id: "ACC-001",
        name: "株式会社あかつき精機",
        industry: "精密機械製造",
        contactPerson: "高橋 誠（情報システム部長）",
        contactInfo: "03-5555-0101 / takahashi@akatsuki-seiki.example",
      },
      {
        id: "ACC-002",
        name: "三葉ロジスティクス株式会社",
        industry: "物流・倉庫",
        contactPerson: "渡辺 由紀（業務改革推進室）",
        contactInfo: "06-5555-0204 / watanabe@mitsuba-logi.example",
      },
      {
        id: "ACC-003",
        name: "北星フーズ株式会社",
        industry: "食品卸・加工",
        contactPerson: "中村 隆志（営業本部長）",
        contactInfo: "052-5555-0318 / nakamura@hokusei-foods.example",
      },
      {
        id: "ACC-004",
        name: "彩都メディカルサポート株式会社",
        industry: "医療機器商社",
        contactPerson: "小林 恵美（経営企画課）",
        contactInfo: "045-5555-0422 / kobayashi@saito-med.example",
      },
    ]

    const reps = [
      {
        id: "REP-001",
        name: "佐藤 健太",
        monthlyTarget: 3000000,
      },
      {
        id: "REP-002",
        name: "鈴木 美咲",
        monthlyTarget: 2500000,
      },
      {
        id: "REP-003",
        name: "田中 大輔",
        monthlyTarget: 2000000,
      },
    ]

    const deals = [
      {
        id: "OPP-001",
        name: "受発注クラウド刷新およびEDI連携導入",
        accountName: "株式会社あかつき精機",
        keyPerson: "高橋 誠（情報システム部長）",
        phase: "クロージング",
        amount: 2400000,
        probability: 80,
        expectedCloseDate: getMonthOffsetDate(0, 22),
        owner: "佐藤 健太",
        memo: "最終見積提示済み。今月中旬の役員決裁会議を通過すれば正式発注見込み。保守SLA条件も合意済み。",
        updatedAt: nowIso,
      },
      {
        id: "OPP-002",
        name: "倉庫在庫リアルタイム可視化ダッシュボード構築",
        accountName: "三葉ロジスティクス株式会社",
        keyPerson: "渡辺 由紀（業務改革推進室）",
        phase: "提案・見積",
        amount: 1850000,
        probability: 60,
        expectedCloseDate: getMonthOffsetDate(0, 28),
        owner: "鈴木 美咲",
        memo: "2拠点パイロット構成で見積提出済み。競合1社と比較中だが、短納期と現場カスタマイズ性で高評価。",
        updatedAt: nowIso,
      },
      {
        id: "OPP-003",
        name: "営業日報・顧客カルテ一元化SFA導入",
        accountName: "北星フーズ株式会社",
        keyPerson: "中村 隆志（営業本部長）",
        phase: "受注",
        amount: 1200000,
        probability: 100,
        expectedCloseDate: getMonthOffsetDate(0, 10),
        owner: "佐藤 健太",
        memo: "正式発注書受領済み。来月1日の本番稼働に向けて、既存顧客リスト320社の初期インポートを進行中。",
        updatedAt: nowIso,
      },
      {
        id: "OPP-004",
        name: "医療機器メンテナンス契約更新アラート自動化",
        accountName: "彩都メディカルサポート株式会社",
        keyPerson: "小林 恵美（経営企画課）",
        phase: "ヒアリング",
        amount: 1500000,
        probability: 40,
        expectedCloseDate: getMonthOffsetDate(1, 15),
        owner: "田中 大輔",
        memo: "現行Excel台帳の更新漏れ課題をヒアリング完了。次回デモで通知フローと権限設計を提示予定。",
        updatedAt: nowIso,
      },
      {
        id: "OPP-005",
        name: "展示会リード自動取り込み＆追客シナリオ整備",
        accountName: "株式会社あかつき精機",
        keyPerson: "高橋 誠（情報システム部長）",
        phase: "アポ済",
        amount: 950000,
        probability: 20,
        expectedCloseDate: getMonthOffsetDate(1, 25),
        owner: "鈴木 美咲",
        memo: "来週火曜14時に営業企画チーム同席でオンライン初回ヒアリング確定。",
        updatedAt: nowIso,
      },
      {
        id: "OPP-006",
        name: "請求書発行・売掛消込ワークフロー連携",
        accountName: "三葉ロジスティクス株式会社",
        keyPerson: "渡辺 由紀（業務改革推進室）",
        phase: "リード",
        amount: 1100000,
        probability: 10,
        expectedCloseDate: getMonthOffsetDate(2, 10),
        owner: "田中 大輔",
        memo: "既存商談の打ち合わせ時に経理部門の課題として挙がった追加案件。来月中に詳細ヒアリング予定。",
        updatedAt: nowIso,
      },
    ]

    return { deals, accounts, reps }
  }

  function normalizeDataset(raw) {
    const nowIso = getNowIso()
    const rawDeals = Array.isArray(raw?.deals) ? raw.deals : []
    const rawAccounts = Array.isArray(raw?.accounts) ? raw.accounts : []
    const rawReps = Array.isArray(raw?.reps) ? raw.reps : []

    const deals = rawDeals.map((d, index) => {
      const phase = PHASE_MAP.has(d?.phase) ? d.phase : "リード"
      const defaultProb = PHASE_MAP.get(phase).defaultProb
      const probNum = Number(d?.probability)
      return {
        id: String(d?.id || `OPP-${String(index + 1).padStart(3, "0")}`),
        name: String(d?.name || "").trim(),
        accountName: String(d?.accountName || "").trim(),
        keyPerson: String(d?.keyPerson || "").trim(),
        phase,
        amount: Math.max(0, Number(d?.amount) || 0),
        probability: Number.isFinite(probNum) ? Math.min(100, Math.max(0, probNum)) : defaultProb,
        expectedCloseDate: String(d?.expectedCloseDate || ""),
        owner: String(d?.owner || "").trim(),
        memo: String(d?.memo || ""),
        updatedAt: String(d?.updatedAt || nowIso),
      }
    })

    const accounts = rawAccounts.map((a, index) => ({
      id: String(a?.id || `ACC-${String(index + 1).padStart(3, "0")}`),
      name: String(a?.name || "").trim(),
      industry: String(a?.industry || "").trim(),
      contactPerson: String(a?.contactPerson || "").trim(),
      contactInfo: String(a?.contactInfo || "").trim(),
    }))

    const reps = rawReps.map((r, index) => ({
      id: String(r?.id || `REP-${String(index + 1).padStart(3, "0")}`),
      name: String(r?.name || "").trim(),
      monthlyTarget: Math.max(0, Number(r?.monthlyTarget) || 0),
    }))

    return { deals, accounts, reps }
  }

  /* ---------- IndexedDB for File System Access API Handle ---------- */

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
      // Ignore IndexedDB errors in restricted environments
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
      deals: state.deals,
      accounts: state.accounts,
      reps: state.reps,
    }
  }

  function saveToLocalStorage(payload) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore quota/private mode errors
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
      const text = await file.text()
      return JSON.parse(text)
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
        state.deals = normalized.deals
        state.accounts = normalized.accounts
        state.reps = normalized.reps
        state.fs.lastSavedAt = parsed.updatedAt || ""
        return
      }
    } catch {
      // Fallback to seed data
    }
    const seed = createSeedData()
    state.deals = seed.deals
    state.accounts = seed.accounts
    state.reps = seed.reps
    const payload = getSerializablePayload()
    saveToLocalStorage(payload)
    state.fs.lastSavedAt = payload.updatedAt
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
        if (folderData && Array.isArray(folderData.deals)) {
          const normalized = normalizeDataset(folderData)
          state.deals = normalized.deals
          state.accounts = normalized.accounts
          state.reps = normalized.reps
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
      showToast("お使いのブラウザはフォルダ自動保存に非対応です（ブラウザ内自動保存を使用中）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      state.fs.handle = handle
      state.fs.folderName = handle.name || "連携フォルダ"
      state.fs.connected = true
      state.fs.needsReconnect = false
      await saveHandleToDb(handle)

      const existing = await readFromFolder(handle)
      if (existing && Array.isArray(existing.deals)) {
        const shouldLoad = window.confirm(
          `選択したフォルダ内に既存の ${FS_FILE_NAME} が見つかりました。\nフォルダ内のデータを読み込みますか？\n（「キャンセル」を選ぶと、現在の画面データでフォルダ内ファイルを上書き保存します）`,
        )
        if (shouldLoad) {
          const normalized = normalizeDataset(existing)
          state.deals = normalized.deals
          state.accounts = normalized.accounts
          state.reps = normalized.reps
          resetAllEditStates()
          saveToLocalStorage(getSerializablePayload())
          renderAll()
          updateStorageUI()
          showToast(`フォルダ「${state.fs.folderName}」からデータを読み込みました。`)
          return
        }
      }

      await persistState()
      showToast(`フォルダ「${state.fs.folderName}」と連携し、自動保存を開始しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携がキャンセルされたか、権限の取得に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!state.fs.handle) {
      await connectFolder()
      return
    }
    try {
      const perm = await state.fs.handle.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
        return
      }
      state.fs.connected = true
      state.fs.needsReconnect = false
      const existing = await readFromFolder(state.fs.handle)
      if (existing && Array.isArray(existing.deals)) {
        const normalized = normalizeDataset(existing)
        state.deals = normalized.deals
        state.accounts = normalized.accounts
        state.reps = normalized.reps
        resetAllEditStates()
        saveToLocalStorage(getSerializablePayload())
        renderAll()
      } else {
        await persistState()
      }
      updateStorageUI()
      showToast(`フォルダ「${state.fs.folderName}」へ再接続しました。`)
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    const ok = window.confirm(
      "ローカルフォルダとの自動保存連携を解除しますか？（ブラウザ内のデータは保持されます）",
    )
    if (!ok) return
    state.fs.handle = null
    state.fs.connected = false
    state.fs.needsReconnect = false
    state.fs.folderName = ""
    await clearHandleFromDb()
    updateStorageUI()
    showToast("フォルダ連携を解除し、ブラウザ内保存へ切り替えました。")
  }

  function updateStorageUI() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const reconnectBtn = document.getElementById("storage-reconnect-btn")
    const fsSupportText = document.getElementById("fs-support-text")
    const fsConnectBtn = document.getElementById("fs-connect-btn")
    const fsReconnectBtn = document.getElementById("fs-reconnect-btn")
    const fsDisconnectBtn = document.getElementById("fs-disconnect-btn")

    const timeSuffix = state.fs.lastSavedAt
      ? `（最終保存 ${formatShortTime(state.fs.lastSavedAt)}）`
      : ""

    bar.classList.remove("is-connected", "is-reconnect")
    reconnectBtn.classList.add("hidden")
    fsReconnectBtn.classList.add("hidden")
    fsDisconnectBtn.classList.add("hidden")

    if (state.fs.connected) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：ローカルフォルダ「${state.fs.folderName}」＋ブラウザ内 自動保存中${timeSuffix}`
      fsDisconnectBtn.classList.remove("hidden")
      fsConnectBtn.textContent = "別の保存フォルダへ変更"
    } else if (state.fs.needsReconnect) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `前回連携フォルダ「${state.fs.folderName}」は再接続待ちです（現在はブラウザ内へ保存中）${timeSuffix}`
      reconnectBtn.classList.remove("hidden")
      fsReconnectBtn.classList.remove("hidden")
      fsDisconnectBtn.classList.remove("hidden")
      fsConnectBtn.textContent = "別の保存フォルダを選択"
    } else {
      statusText.textContent = `保存先：ブラウザ内（localStorage）自動保存${timeSuffix}`
      fsConnectBtn.textContent = "保存フォルダを選択・連携"
    }

    if (!state.fs.supported) {
      fsConnectBtn.disabled = true
      fsSupportText.textContent =
        "現在のブラウザは File System Access API 非対応のため、ブラウザ内（localStorage）自動保存モードで動作しています。データの持ち出しにはCSV出力またはJSONバックアップをご利用ください。"
    }
  }

  /* ---------- Tabs ---------- */

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  /* ---------- Rendering: KPIs & Filters ---------- */

  function renderKpis() {
    const totalCount = state.deals.length
    const wonDeals = state.deals.filter((d) => d.phase === "受注")
    const lostDeals = state.deals.filter((d) => d.phase === "失注")
    const activeCount = totalCount - wonDeals.length - lostDeals.length

    const weightedTotal = state.deals.reduce((sum, d) => sum + calcWeightedAmount(d), 0)
    const wonTotal = wonDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0)

    const currentMonth = getCurrentYearMonth()
    const thisMonthCount = state.deals.filter(
      (d) => d.phase !== "失注" && String(d.expectedCloseDate || "").startsWith(currentMonth.key),
    ).length

    document.getElementById("kpi-total-count").textContent = `${totalCount}件`
    document.getElementById("kpi-total-sub").textContent =
      `進行中 ${activeCount}件 / 受注 ${wonDeals.length}件 / 失注 ${lostDeals.length}件`
    document.getElementById("kpi-weighted-amount").textContent = formatCurrency(weightedTotal)
    document.getElementById("kpi-won-amount").textContent = formatCurrency(wonTotal)
    document.getElementById("kpi-won-sub").textContent = `受注 ${wonDeals.length}件の合計`
    document.getElementById("kpi-this-month-count").textContent = `${thisMonthCount}件`
    document.getElementById("kpi-this-month-sub").textContent =
      `${currentMonth.label}予定（失注除く）`
  }

  function renderFilterOptions() {
    const phaseSelect = document.getElementById("filter-phase")
    const ownerSelect = document.getElementById("filter-owner")

    const phaseOptions = ['<option value="">すべてのフェーズ</option>'].concat(
      PHASES.map(
        (p) =>
          `<option value="${escapeHtml(p.name)}"${
            state.filters.phase === p.name ? " selected" : ""
          }>${escapeHtml(p.name)}</option>`,
      ),
    )
    phaseSelect.innerHTML = phaseOptions.join("")

    const ownerSet = new Set()
    state.reps.forEach((r) => {
      if (r.name) ownerSet.add(r.name)
    })
    state.deals.forEach((d) => {
      if (d.owner) ownerSet.add(d.owner)
    })
    const owners = Array.from(ownerSet)

    if (state.filters.owner && !ownerSet.has(state.filters.owner)) {
      state.filters.owner = ""
    }

    const ownerOptions = ['<option value="">すべての担当営業</option>'].concat(
      owners.map(
        (name) =>
          `<option value="${escapeHtml(name)}"${
            state.filters.owner === name ? " selected" : ""
          }>${escapeHtml(name)}</option>`,
      ),
    )
    ownerSelect.innerHTML = ownerOptions.join("")

    // Phase chips
    const chipsEl = document.getElementById("phase-chips")
    const counts = new Map(PHASES.map((p) => [p.name, 0]))
    state.deals.forEach((d) => {
      counts.set(d.phase, (counts.get(d.phase) || 0) + 1)
    })

    const allChip = `<button type="button" class="chip-btn${
      state.filters.phase === "" ? " active" : ""
    }" data-chip-phase="">すべて (${state.deals.length})</button>`

    const phaseChips = PHASES.map((p) => {
      const count = counts.get(p.name) || 0
      const isActive = state.filters.phase === p.name
      return `<button type="button" class="chip-btn${
        isActive ? " active" : ""
      }" data-chip-phase="${escapeHtml(p.name)}"><span class="chip-dot" style="background:${
        p.color
      }"></span>${escapeHtml(p.name)} (${count})</button>`
    })

    chipsEl.innerHTML = [allChip, ...phaseChips].join("")
  }

  function getFilteredDeals() {
    const q = state.filters.search.trim().toLowerCase()
    const filtered = state.deals.filter((deal) => {
      if (state.filters.phase && deal.phase !== state.filters.phase) return false
      if (state.filters.owner && deal.owner !== state.filters.owner) return false
      if (q) {
        const haystack = [
          deal.id,
          deal.name,
          deal.accountName,
          deal.keyPerson,
          deal.owner,
          deal.phase,
          deal.memo,
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    const sortKey = state.filters.sort
    filtered.sort((a, b) => {
      if (sortKey === "amountDesc") {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0)
      }
      if (sortKey === "weightedDesc") {
        return calcWeightedAmount(b) - calcWeightedAmount(a)
      }
      if (sortKey === "updatedDesc") {
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
      }
      const dateA = a.expectedCloseDate || "9999-12-31"
      const dateB = b.expectedCloseDate || "9999-12-31"
      return dateA.localeCompare(dateB)
    })

    return filtered
  }

  function renderDealList() {
    const listEl = document.getElementById("deal-list")
    const resultCountEl = document.getElementById("list-result-count")
    const filtered = getFilteredDeals()
    const todayYmd = formatDateYmd(new Date())

    resultCountEl.textContent = `表示中：${filtered.length}件（全${state.deals.length}件）`

    if (state.deals.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>登録されている商談データはまだありません（0件）。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">＋ 新規商談を登録</button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">サンプルデータを再投入</button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>現在の検索・絞り込み条件に一致する商談がありません。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-sm" data-empty-action="clear-filter">絞り込みを解除</button>
          </div>
        </div>
      `
      return
    }

    listEl.innerHTML = filtered
      .map((deal) => {
        const phaseInfo = PHASE_MAP.get(deal.phase) || PHASES[0]
        const weighted = calcWeightedAmount(deal)
        const isClosed = deal.phase === "受注" || deal.phase === "失注"
        const isOverdue = !isClosed && deal.expectedCloseDate && deal.expectedCloseDate < todayYmd
        const probClass =
          deal.probability >= 70
            ? "badge-prob-high"
            : deal.probability >= 40
              ? "badge-prob-mid"
              : "badge-prob-low"

        const phaseOptions = PHASES.map(
          (p) =>
            `<option value="${escapeHtml(p.name)}"${
              deal.phase === p.name ? " selected" : ""
            }>${escapeHtml(p.name)}</option>`,
        ).join("")

        return `
          <article class="record-card" style="border-left-color:${phaseInfo.color};" data-deal-id="${escapeHtml(deal.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(deal.id)}</div>
                <h3 class="record-title">${escapeHtml(deal.name)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge" style="background:${phaseInfo.bg};color:${phaseInfo.color};border-color:${phaseInfo.color}33;">
                  ${escapeHtml(deal.phase)}
                </span>
                <span class="badge ${probClass}">確度 ${escapeHtml(deal.probability)}%</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">取引先企業 / キーマン</span>
                <span class="meta-value">${escapeHtml(deal.accountName || "未設定")}</span>
                ${
                  deal.keyPerson
                    ? `<span class="meta-sub">${escapeHtml(deal.keyPerson)}</span>`
                    : ""
                }
              </div>
              <div class="meta-item">
                <span class="meta-label">金額 / 加重予測</span>
                <span class="meta-value">${escapeHtml(formatCurrency(deal.amount))}</span>
                <span class="meta-sub">加重予測：${escapeHtml(formatCurrency(weighted))}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">完了予定日</span>
                <span class="meta-value${isOverdue ? " is-overdue" : ""}">
                  ${escapeHtml(deal.expectedCloseDate || "未設定")}${isOverdue ? "（期限超過）" : ""}
                </span>
              </div>
              <div class="meta-item">
                <span class="meta-label">担当営業</span>
                <span class="meta-value">${escapeHtml(deal.owner || "未設定")}</span>
              </div>
            </div>

            ${deal.memo ? `<div class="record-memo">${escapeHtml(deal.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="quick-status-label" for="quick-phase-${escapeHtml(deal.id)}">フェーズ即更新：</label>
                <select
                  id="quick-phase-${escapeHtml(deal.id)}"
                  class="quick-status-select"
                  data-action="quick-phase"
                  data-id="${escapeHtml(deal.id)}"
                >
                  ${phaseOptions}
                </select>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-action="edit-deal" data-id="${escapeHtml(deal.id)}">
                  全項目を編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete-deal" data-id="${escapeHtml(deal.id)}">
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  /* ---------- Rendering: Deal Form & Datalists ---------- */

  function populateDealFormSelects() {
    const phaseEl = document.getElementById("deal-phase")
    const currentVal = phaseEl.value || "リード"
    phaseEl.innerHTML = PHASES.map(
      (p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`,
    ).join("")
    phaseEl.value = PHASE_MAP.has(currentVal) ? currentVal : "リード"

    const accountList = document.getElementById("account-datalist")
    accountList.innerHTML = state.accounts
      .map((a) => `<option value="${escapeHtml(a.name)}"></option>`)
      .join("")

    const repList = document.getElementById("rep-datalist")
    repList.innerHTML = state.reps
      .map((r) => `<option value="${escapeHtml(r.name)}"></option>`)
      .join("")
  }

  function updateWeightedPreview() {
    const amount = Number(document.getElementById("deal-amount").value) || 0
    const prob = Number(document.getElementById("deal-probability").value) || 0
    const phase = document.getElementById("deal-phase").value
    const weighted = calcWeightedAmount({ amount, probability: prob, phase })
    document.getElementById("deal-weighted-preview").textContent = formatCurrency(weighted)
  }

  function resetDealForm() {
    state.editingDealId = null
    document.getElementById("deal-form").reset()
    document.getElementById("deal-id").value = ""
    document.getElementById("deal-phase").value = "リード"
    document.getElementById("deal-probability").value = "10"
    document.getElementById("deal-close-date").value = getMonthOffsetDate(0, 25)
    document.getElementById("deal-form-heading").textContent = "新規商談の登録"
    document.getElementById("deal-submit-btn").textContent = "商談を登録する"
    document.getElementById("deal-edit-banner").classList.add("hidden")
    updateWeightedPreview()
  }

  function startEditDeal(dealId) {
    const deal = state.deals.find((d) => d.id === dealId)
    if (!deal) return
    state.editingDealId = deal.id
    document.getElementById("deal-id").value = deal.id
    document.getElementById("deal-name").value = deal.name
    document.getElementById("deal-account").value = deal.accountName
    document.getElementById("deal-keyperson").value = deal.keyPerson
    document.getElementById("deal-phase").value = deal.phase
    document.getElementById("deal-owner").value = deal.owner
    document.getElementById("deal-amount").value = String(deal.amount)
    document.getElementById("deal-probability").value = String(deal.probability)
    document.getElementById("deal-close-date").value = deal.expectedCloseDate
    document.getElementById("deal-memo").value = deal.memo

    document.getElementById("deal-form-heading").textContent = `商談の編集（${deal.id}）`
    document.getElementById("deal-submit-btn").textContent = "変更を保存する"
    document.getElementById("deal-edit-banner-text").textContent =
      `編集中：${deal.id}「${deal.name}」`
    document.getElementById("deal-edit-banner").classList.remove("hidden")
    updateWeightedPreview()
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  /* ---------- Rendering: Masters ---------- */

  function renderAccountMaster() {
    const listEl = document.getElementById("account-master-list")
    document.getElementById("account-count-badge").textContent = `${state.accounts.length}社`

    if (state.accounts.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state empty-state-compact">
          <p>取引先企業が登録されていません。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    listEl.innerHTML = state.accounts
      .map((acc) => {
        const metaParts = [
          acc.industry ? `業種：${acc.industry}` : "",
          acc.contactPerson ? `担当：${acc.contactPerson}` : "",
          acc.contactInfo ? `連絡先：${acc.contactInfo}` : "",
        ].filter(Boolean)

        return `
          <div class="master-item" data-account-id="${escapeHtml(acc.id)}">
            <div class="master-info">
              <div class="master-name">${escapeHtml(acc.name)}</div>
              <div class="master-desc">${escapeHtml(metaParts.join(" ／ ") || "詳細未登録")}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="edit-account" data-id="${escapeHtml(acc.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-account" data-id="${escapeHtml(acc.id)}">
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderRepMaster() {
    const listEl = document.getElementById("rep-master-list")
    document.getElementById("rep-count-badge").textContent = `${state.reps.length}名`

    if (state.reps.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state empty-state-compact">
          <p>営業担当が登録されていません。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    listEl.innerHTML = state.reps
      .map((rep) => {
        const repDeals = state.deals.filter((d) => d.owner === rep.name)
        const weightedSum = repDeals.reduce((s, d) => s + calcWeightedAmount(d), 0)
        const wonSum = repDeals
          .filter((d) => d.phase === "受注")
          .reduce((s, d) => s + (Number(d.amount) || 0), 0)
        const rate = rep.monthlyTarget > 0 ? Math.round((weightedSum / rep.monthlyTarget) * 100) : 0

        return `
          <div class="master-item" data-rep-id="${escapeHtml(rep.id)}">
            <div class="master-info">
              <div class="master-name">${escapeHtml(rep.name)}</div>
              <div class="master-desc">
                目標月間売上：${escapeHtml(formatCurrency(rep.monthlyTarget))} ／ 担当商談：${repDeals.length}件
              </div>
              <div class="master-desc">
                加重予測：${escapeHtml(formatCurrency(weightedSum))}（目標比 ${rate}%）／ 受注確定：${escapeHtml(formatCurrency(wonSum))}
              </div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="edit-rep" data-id="${escapeHtml(rep.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-rep" data-id="${escapeHtml(rep.id)}">
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function resetAccountForm() {
    state.editingAccountId = null
    document.getElementById("account-form").reset()
    document.getElementById("account-id").value = ""
    document.getElementById("account-submit-btn").textContent = "取引先を追加"
    document.getElementById("account-edit-banner").classList.add("hidden")
  }

  function startEditAccount(accountId) {
    const acc = state.accounts.find((a) => a.id === accountId)
    if (!acc) return
    state.editingAccountId = acc.id
    document.getElementById("account-id").value = acc.id
    document.getElementById("account-name").value = acc.name
    document.getElementById("account-industry").value = acc.industry
    document.getElementById("account-contact-person").value = acc.contactPerson
    document.getElementById("account-contact-info").value = acc.contactInfo
    document.getElementById("account-submit-btn").textContent = "取引先を更新"
    document.getElementById("account-edit-banner-text").textContent = `編集中：${acc.name}`
    document.getElementById("account-edit-banner").classList.remove("hidden")
    document.getElementById("account-name").focus()
  }

  function resetRepForm() {
    state.editingRepId = null
    document.getElementById("rep-form").reset()
    document.getElementById("rep-id").value = ""
    document.getElementById("rep-submit-btn").textContent = "営業担当を追加"
    document.getElementById("rep-edit-banner").classList.add("hidden")
  }

  function startEditRep(repId) {
    const rep = state.reps.find((r) => r.id === repId)
    if (!rep) return
    state.editingRepId = rep.id
    document.getElementById("rep-id").value = rep.id
    document.getElementById("rep-name").value = rep.name
    document.getElementById("rep-target").value = String(rep.monthlyTarget)
    document.getElementById("rep-submit-btn").textContent = "営業担当を更新"
    document.getElementById("rep-edit-banner-text").textContent = `編集中：${rep.name}`
    document.getElementById("rep-edit-banner").classList.remove("hidden")
    document.getElementById("rep-name").focus()
  }

  function resetAllEditStates() {
    resetDealForm()
    resetAccountForm()
    resetRepForm()
    state.filters.search = ""
    state.filters.phase = ""
    state.filters.owner = ""
    document.getElementById("filter-search").value = ""
    document.getElementById("filter-sort").value = state.filters.sort
  }

  function renderAll() {
    renderKpis()
    renderFilterOptions()
    renderDealList()
    populateDealFormSelects()
    renderAccountMaster()
    renderRepMaster()
    updateWeightedPreview()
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

  function exportCsv() {
    const headers = [
      "商談ID",
      "商談名",
      "取引先企業名",
      "キーマン氏名",
      "フェーズ",
      "金額(円)",
      "受注確度(%)",
      "加重売上予測(円)",
      "完了予定日",
      "担当営業",
      "商談活動メモ",
      "更新日時",
    ]
    const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`
    const rows = state.deals.map((d) => [
      d.id,
      d.name,
      d.accountName,
      d.keyPerson,
      d.phase,
      d.amount,
      d.probability,
      calcWeightedAmount(d),
      d.expectedCloseDate,
      d.owner,
      d.memo,
      d.updatedAt,
    ])
    const csvBody = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n")
    const blob = new Blob([`\uFEFF${csvBody}`], { type: "text/csv;charset=utf-8;" })
    const stamp = formatDateYmd(new Date()).replace(/-/g, "")
    downloadBlob(blob, `salesforce-daitai-deals-${stamp}.csv`)
    showToast(`商談データ（${state.deals.length}件）をCSV出力しました。`)
  }

  function exportJson() {
    const payload = getSerializablePayload()
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    const stamp = formatDateYmd(new Date()).replace(/-/g, "")
    downloadBlob(blob, `salesforce-daitai-backup-${stamp}.json`)
    showToast("全データ（商談・マスタ）をJSONバックアップしました。")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (
        !parsed ||
        !Array.isArray(parsed.deals) ||
        !Array.isArray(parsed.accounts) ||
        !Array.isArray(parsed.reps)
      ) {
        showToast("JSON形式が正しくありません（deals / accounts / reps が必要です）。")
        return
      }
      const ok = window.confirm(
        `バックアップファイルから復元しますか？\n（商談 ${parsed.deals.length}件・取引先 ${parsed.accounts.length}社・営業担当 ${parsed.reps.length}名）\n現在のデータは上書きされます。`,
      )
      if (!ok) return

      const normalized = normalizeDataset(parsed)
      state.deals = normalized.deals
      state.accounts = normalized.accounts
      state.reps = normalized.reps
      resetAllEditStates()
      await persistState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。ファイル内容を確認してください。")
    }
  }

  async function reseedSampleData() {
    const ok = window.confirm(
      "体験用サンプルデータ（商談6件・取引先4社・営業3名）を再投入しますか？\n現在のデータは上書きされます。",
    )
    if (!ok) return
    const seed = createSeedData()
    state.deals = seed.deals
    state.accounts = seed.accounts
    state.reps = seed.reps
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  async function resetAllData() {
    const ok = window.confirm(
      "すべての商談・取引先企業マスタ・営業担当マスタを0件に初期化しますか？\nこの操作は取り消せません。",
    )
    if (!ok) return
    state.deals = []
    state.accounts = []
    state.reps = []
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("全データを0件に初期化しました。")
  }

  /* ---------- Event Listeners ---------- */

  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Header & quick navigation buttons
    document.getElementById("header-new-deal-btn").addEventListener("click", () => {
      resetDealForm()
      switchTab("form")
      document.getElementById("deal-name").focus()
    })

    document.getElementById("list-add-deal-btn").addEventListener("click", () => {
      resetDealForm()
      switchTab("form")
      document.getElementById("deal-name").focus()
    })

    document.getElementById("storage-open-data-btn").addEventListener("click", () => {
      switchTab("data")
    })

    document.getElementById("storage-reconnect-btn").addEventListener("click", reconnectFolder)

    // Filters
    document.getElementById("filter-search").addEventListener("input", (e) => {
      state.filters.search = e.target.value
      renderDealList()
    })

    document.getElementById("filter-phase").addEventListener("change", (e) => {
      state.filters.phase = e.target.value
      renderFilterOptions()
      renderDealList()
    })

    document.getElementById("filter-owner").addEventListener("change", (e) => {
      state.filters.owner = e.target.value
      renderDealList()
    })

    document.getElementById("filter-sort").addEventListener("change", (e) => {
      state.filters.sort = e.target.value
      renderDealList()
    })

    document.getElementById("filter-reset-btn").addEventListener("click", () => {
      state.filters.search = ""
      state.filters.phase = ""
      state.filters.owner = ""
      state.filters.sort = "closeDateAsc"
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-sort").value = "closeDateAsc"
      renderFilterOptions()
      renderDealList()
    })

    document.getElementById("phase-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-phase]")
      if (!btn) return
      state.filters.phase = btn.dataset.chipPhase
      renderFilterOptions()
      renderDealList()
    })

    // Deal list actions (delegated)
    const dealListEl = document.getElementById("deal-list")
    dealListEl.addEventListener("change", async (e) => {
      const select = e.target.closest('[data-action="quick-phase"]')
      if (!select) return
      const deal = state.deals.find((d) => d.id === select.dataset.id)
      if (!deal) return
      const newPhase = select.value
      const oldPhase = deal.phase
      deal.phase = newPhase
      if (newPhase === "受注") {
        deal.probability = 100
      } else if (newPhase === "失注") {
        deal.probability = 0
      } else if (oldPhase === "失注" && deal.probability === 0) {
        deal.probability = PHASE_MAP.get(newPhase)?.defaultProb ?? 10
      }
      deal.updatedAt = getNowIso()
      await persistState()
      renderAll()
      showToast(`「${deal.name}」のフェーズを「${newPhase}」へ更新しました。`)
    })

    dealListEl.addEventListener("click", async (e) => {
      const editBtn = e.target.closest('[data-action="edit-deal"]')
      if (editBtn) {
        startEditDeal(editBtn.dataset.id)
        return
      }

      const deleteBtn = e.target.closest('[data-action="delete-deal"]')
      if (deleteBtn) {
        const deal = state.deals.find((d) => d.id === deleteBtn.dataset.id)
        if (!deal) return
        const ok = window.confirm(`商談「${deal.name}」（${deal.id}）を削除しますか？`)
        if (!ok) return
        state.deals = state.deals.filter((d) => d.id !== deal.id)
        if (state.editingDealId === deal.id) {
          resetDealForm()
        }
        await persistState()
        renderAll()
        showToast(`商談「${deal.name}」を削除しました。`)
        return
      }

      const emptyAction = e.target.closest("[data-empty-action]")
      if (emptyAction) {
        const type = emptyAction.dataset.emptyAction
        if (type === "new") {
          resetDealForm()
          switchTab("form")
          document.getElementById("deal-name").focus()
        } else if (type === "reseed") {
          await reseedSampleData()
        } else if (type === "clear-filter") {
          state.filters.search = ""
          state.filters.phase = ""
          state.filters.owner = ""
          document.getElementById("filter-search").value = ""
          renderFilterOptions()
          renderDealList()
        }
      }
    })

    // Deal form events
    document.getElementById("deal-phase").addEventListener("change", (e) => {
      const phaseInfo = PHASE_MAP.get(e.target.value)
      if (
        phaseInfo &&
        (!state.editingDealId || e.target.value === "受注" || e.target.value === "失注")
      ) {
        document.getElementById("deal-probability").value = String(phaseInfo.defaultProb)
      }
      updateWeightedPreview()
    })

    document.getElementById("deal-amount").addEventListener("input", updateWeightedPreview)
    document.getElementById("deal-probability").addEventListener("input", updateWeightedPreview)

    document.getElementById("deal-account").addEventListener("change", (e) => {
      const keyPersonInput = document.getElementById("deal-keyperson")
      if (keyPersonInput.value.trim()) return
      const matched = state.accounts.find((a) => a.name === e.target.value.trim())
      if (matched && matched.contactPerson) {
        keyPersonInput.value = matched.contactPerson
      }
    })

    document.getElementById("deal-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("deal-name").value.trim()
      const accountName = document.getElementById("deal-account").value.trim()
      const keyPerson = document.getElementById("deal-keyperson").value.trim()
      const phase = document.getElementById("deal-phase").value
      const owner = document.getElementById("deal-owner").value.trim()
      const amount = Math.max(0, Number(document.getElementById("deal-amount").value) || 0)
      const probability = Math.min(
        100,
        Math.max(0, Number(document.getElementById("deal-probability").value) || 0),
      )
      const expectedCloseDate = document.getElementById("deal-close-date").value
      const memo = document.getElementById("deal-memo").value.trim()

      if (!name || !accountName || !owner || !expectedCloseDate) {
        showToast("必須項目を入力してください。")
        return
      }

      if (state.editingDealId) {
        const target = state.deals.find((d) => d.id === state.editingDealId)
        if (target) {
          target.name = name
          target.accountName = accountName
          target.keyPerson = keyPerson
          target.phase = phase
          target.owner = owner
          target.amount = amount
          target.probability = probability
          target.expectedCloseDate = expectedCloseDate
          target.memo = memo
          target.updatedAt = getNowIso()
          await persistState()
          resetDealForm()
          renderAll()
          switchTab("list")
          showToast(`商談「${name}」を更新しました。`)
          return
        }
      }

      const newDeal = {
        id: generateId("OPP", state.deals),
        name,
        accountName,
        keyPerson,
        phase,
        amount,
        probability,
        expectedCloseDate,
        owner,
        memo,
        updatedAt: getNowIso(),
      }
      state.deals.unshift(newDeal)
      await persistState()
      resetDealForm()
      renderAll()
      switchTab("list")
      showToast(`新規商談「${name}」を登録しました。`)
    })

    document.getElementById("deal-reset-btn").addEventListener("click", () => {
      if (state.editingDealId) {
        const ok = window.confirm("編集内容を破棄して新規作成モードに戻りますか？")
        if (!ok) return
      }
      resetDealForm()
    })

    document.getElementById("deal-cancel-edit-btn").addEventListener("click", () => {
      resetDealForm()
    })

    // Account master CRUD
    document.getElementById("account-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest('[data-action="edit-account"]')
      if (editBtn) {
        startEditAccount(editBtn.dataset.id)
        return
      }
      const deleteBtn = e.target.closest('[data-action="delete-account"]')
      if (deleteBtn) {
        const acc = state.accounts.find((a) => a.id === deleteBtn.dataset.id)
        if (!acc) return
        const ok = window.confirm(`取引先企業「${acc.name}」をマスタから削除しますか？`)
        if (!ok) return
        state.accounts = state.accounts.filter((a) => a.id !== acc.id)
        if (state.editingAccountId === acc.id) {
          resetAccountForm()
        }
        await persistState()
        renderAll()
        showToast(`取引先企業「${acc.name}」を削除しました。`)
      }
    })

    document.getElementById("account-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("account-name").value.trim()
      const industry = document.getElementById("account-industry").value.trim()
      const contactPerson = document.getElementById("account-contact-person").value.trim()
      const contactInfo = document.getElementById("account-contact-info").value.trim()
      if (!name) {
        showToast("企業名を入力してください。")
        return
      }

      if (state.editingAccountId) {
        const target = state.accounts.find((a) => a.id === state.editingAccountId)
        if (target) {
          target.name = name
          target.industry = industry
          target.contactPerson = contactPerson
          target.contactInfo = contactInfo
          await persistState()
          resetAccountForm()
          renderAll()
          showToast(`取引先企業「${name}」を更新しました。`)
          return
        }
      }

      state.accounts.push({
        id: generateId("ACC", state.accounts),
        name,
        industry,
        contactPerson,
        contactInfo,
      })
      await persistState()
      resetAccountForm()
      renderAll()
      showToast(`取引先企業「${name}」を追加しました。`)
    })

    document.getElementById("account-reset-btn").addEventListener("click", resetAccountForm)
    document.getElementById("account-cancel-edit-btn").addEventListener("click", resetAccountForm)

    // Sales rep master CRUD
    document.getElementById("rep-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest('[data-action="edit-rep"]')
      if (editBtn) {
        startEditRep(editBtn.dataset.id)
        return
      }
      const deleteBtn = e.target.closest('[data-action="delete-rep"]')
      if (deleteBtn) {
        const rep = state.reps.find((r) => r.id === deleteBtn.dataset.id)
        if (!rep) return
        const ok = window.confirm(`営業担当「${rep.name}」をマスタから削除しますか？`)
        if (!ok) return
        state.reps = state.reps.filter((r) => r.id !== rep.id)
        if (state.editingRepId === rep.id) {
          resetRepForm()
        }
        await persistState()
        renderAll()
        showToast(`営業担当「${rep.name}」を削除しました。`)
      }
    })

    document.getElementById("rep-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("rep-name").value.trim()
      const monthlyTarget = Math.max(0, Number(document.getElementById("rep-target").value) || 0)
      if (!name) {
        showToast("氏名を入力してください。")
        return
      }

      if (state.editingRepId) {
        const target = state.reps.find((r) => r.id === state.editingRepId)
        if (target) {
          target.name = name
          target.monthlyTarget = monthlyTarget
          await persistState()
          resetRepForm()
          renderAll()
          showToast(`営業担当「${name}」を更新しました。`)
          return
        }
      }

      state.reps.push({
        id: generateId("REP", state.reps),
        name,
        monthlyTarget,
      })
      await persistState()
      resetRepForm()
      renderAll()
      showToast(`営業担当「${name}」を追加しました。`)
    })

    document.getElementById("rep-reset-btn").addEventListener("click", resetRepForm)
    document.getElementById("rep-cancel-edit-btn").addEventListener("click", resetRepForm)

    // Data tab actions
    document.getElementById("fs-connect-btn").addEventListener("click", connectFolder)
    document.getElementById("fs-reconnect-btn").addEventListener("click", reconnectFolder)
    document.getElementById("fs-disconnect-btn").addEventListener("click", disconnectFolder)
    document.getElementById("export-csv-btn").addEventListener("click", exportCsv)
    document.getElementById("export-json-btn").addEventListener("click", exportJson)

    document.getElementById("import-json-input").addEventListener("change", async (e) => {
      const input = e.target
      const file = input.files && input.files[0]
      await importJsonFile(file)
      input.value = ""
    })

    document.getElementById("reseed-sample-btn").addEventListener("click", reseedSampleData)
    document.getElementById("reset-all-btn").addEventListener("click", resetAllData)
  }

  /* ---------- Init ---------- */

  function init() {
    loadInitialState()
    populateDealFormSelects()
    resetDealForm()
    bindEvents()
    renderAll()
    updateStorageUI()
    initFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
