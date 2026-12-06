;(() => {
  "use strict"

  const STORAGE_KEY = "geniee_sfa_daitai_state_v1"
  const FS_DB_NAME = "geniee_sfa_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILE_NAME = "geniee-sfa-daitai-data.json"

  const KIND_LABELS = {
    active: "進行中",
    won: "受注",
    lost: "失注",
  }

  const state = {
    deals: [],
    stages: [],
    reps: [],
    activeTab: "list",
    filters: {
      search: "",
      stage: "",
      rep: "",
      sort: "nextActionAsc",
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
    const safe = Number.isFinite(n) ? Math.round(n) : 0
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

  function getMonthOffsetDate(monthOffset, day) {
    const now = new Date()
    const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
    target.setDate(Math.min(day, lastDay))
    return formatDateYmd(target)
  }

  function getCurrentYearMonthKey() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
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

  function getStageObj(stageName) {
    return (
      state.stages.find((s) => s.name === stageName) || {
        id: "",
        name: stageName || "未設定",
        kind: "active",
        defaultProb: 20,
      }
    )
  }

  function isDealActive(deal) {
    return getStageObj(deal.stage).kind === "active"
  }

  function isDealWon(deal) {
    return getStageObj(deal.stage).kind === "won"
  }

  function isDealLost(deal) {
    return getStageObj(deal.stage).kind === "lost"
  }

  function isDealOverdue(deal, todayYmd) {
    if (!isDealActive(deal) || !deal.nextActionDate) return false
    return deal.nextActionDate < todayYmd
  }

  function calcWeighted(deal) {
    if (isDealLost(deal)) return 0
    const amt = Number(deal.amount) || 0
    const prob = Math.min(100, Math.max(0, Number(deal.probability) || 0))
    return Math.round((amt * prob) / 100)
  }

  function getNextStage(currentStageName) {
    const idx = state.stages.findIndex((s) => s.name === currentStageName)
    if (idx < 0) return null
    if (state.stages[idx].kind !== "active") return null
    for (let i = idx + 1; i < state.stages.length; i += 1) {
      if (state.stages[i].kind === "active" || state.stages[i].kind === "won") {
        return state.stages[i]
      }
    }
    return null
  }

  function createSeedData() {
    const nowIso = getNowIso()
    return {
      stages: [
        { id: "ST-001", name: "初回アポ・発掘", kind: "active", defaultProb: 20 },
        { id: "ST-002", name: "課題ヒアリング", kind: "active", defaultProb: 40 },
        { id: "ST-003", name: "提案・デモ実施", kind: "active", defaultProb: 60 },
        { id: "ST-004", name: "見積・稟議中", kind: "active", defaultProb: 80 },
        { id: "ST-005", name: "受注", kind: "won", defaultProb: 100 },
        { id: "ST-006", name: "失注", kind: "lost", defaultProb: 0 },
      ],
      reps: [
        {
          id: "REP-001",
          name: "高橋 亮介",
          role: "営業リーダー / 製造・物流",
          monthlyTarget: 3500000,
        },
        { id: "REP-002", name: "中村 優花", role: "法人営業 / 建築・医療", monthlyTarget: 2500000 },
        { id: "REP-003", name: "小林 拓海", role: "新規開拓 / インサイド", monthlyTarget: 2000000 },
      ],
      deals: [
        {
          id: "GN-001",
          company: "株式会社中部テック精機",
          contact: "製造部 部長 佐々木 誠",
          dealName: "生産計画・納期回答ボードの導入支援",
          rep: "高橋 亮介",
          stage: "見積・稟議中",
          amount: 1580000,
          probability: 80,
          nextActionDate: getDayOffsetDate(-2),
          expectedCloseDate: getMonthOffsetDate(0, 24),
          activityType: "見積・資料送付",
          nextTask: "社長稟議の結果確認と導入キックオフ日程調整",
          memo: "最終見積158万円を提出済み。現場リーダー層は導入に前向き。今週中に稟議通過の連絡待ち。",
          updatedAt: nowIso,
        },
        {
          id: "GN-002",
          company: "新栄ロジスティクス株式会社",
          contact: "業務部 課長 斎藤 健二",
          dealName: "配車・傭車コスト集計＆案件管理SFA構築",
          rep: "高橋 亮介",
          stage: "提案・デモ実施",
          amount: 1120000,
          probability: 60,
          nextActionDate: getDayOffsetDate(2),
          expectedCloseDate: getMonthOffsetDate(0, 28),
          activityType: "オンライン商談",
          nextTask: "Excel台帳からの初回移行テスト結果を共有",
          memo: "デモ画面で営業3名の週次会議が15分に短縮できる点を評価。次回は専務同席で見積提示予定。",
          updatedAt: nowIso,
        },
        {
          id: "GN-003",
          company: "株式会社リーフホーム設計",
          contact: "代表取締役 松田 裕子",
          dealName: "リフォーム見積・施主対応履歴の一元管理",
          rep: "中村 優花",
          stage: "受注",
          amount: 840000,
          probability: 100,
          nextActionDate: getDayOffsetDate(5),
          expectedCloseDate: getMonthOffsetDate(0, 10),
          activityType: "訪問商談",
          nextTask: "初期マスタ設定とスタッフ操作説明会を実施",
          memo: "今月受注確定。既存顧客250件のCSV取込とスマホ閲覧の初期設定を進めていく。",
          updatedAt: nowIso,
        },
        {
          id: "GN-004",
          company: "株式会社富士見メディカルサプライ",
          contact: "営業推進室 室長 藤田 剛志",
          dealName: "病院・クリニック向け定期訪問SFA刷新",
          rep: "中村 優花",
          stage: "課題ヒアリング",
          amount: 1350000,
          probability: 40,
          nextActionDate: getDayOffsetDate(1),
          expectedCloseDate: getMonthOffsetDate(1, 18),
          activityType: "電話フォロー",
          nextTask: "現行SFAの解約時期と必須項目リストを回収",
          memo: "現行クラウドSFAの月額固定費が重いことが課題。まずは営業5名の活動履歴と見積管理から小さく切替検討。",
          updatedAt: nowIso,
        },
        {
          id: "GN-005",
          company: "栄光フードサービス株式会社",
          contact: "法人営業部 係長 橋本 陽介",
          dealName: "飲食店向け卸売商談パイプライン管理",
          rep: "小林 拓海",
          stage: "初回アポ・発掘",
          amount: 680000,
          probability: 20,
          nextActionDate: getDayOffsetDate(4),
          expectedCloseDate: getMonthOffsetDate(1, 25),
          activityType: "メール連絡",
          nextTask: "初回オンラインヒアリング（30分）を実施",
          memo: "問い合わせフォーム経由。営業マンごとにExcel管理がバラバラで、失注理由や再提案時期が追えていない。",
          updatedAt: nowIso,
        },
        {
          id: "GN-006",
          company: "株式会社オーシャンITソリューションズ",
          contact: "事業開発部 マネージャー 加藤 翔",
          dealName: "保守契約更新・アップセル管理ボード",
          rep: "小林 拓海",
          stage: "失注",
          amount: 920000,
          probability: 0,
          nextActionDate: "",
          expectedCloseDate: getMonthOffsetDate(0, 5),
          activityType: "メール連絡",
          nextTask: "半年後に来期予算で再アプローチ",
          memo: "今期は基幹会計リプレイスを優先するため見送り。来期Q2に再検討したいとのこと。",
          updatedAt: nowIso,
        },
      ],
    }
  }

  function normalizeDataset(raw) {
    const seed = createSeedData()
    const nowIso = getNowIso()
    const stages =
      Array.isArray(raw?.stages) && raw.stages.length > 0
        ? raw.stages
            .map((s, i) => ({
              id: String(s?.id || `ST-${String(i + 1).padStart(3, "0")}`),
              name: String(s?.name || "").trim(),
              kind: ["active", "won", "lost"].includes(s?.kind) ? s.kind : "active",
              defaultProb: Math.min(100, Math.max(0, Number(s?.defaultProb) || 0)),
            }))
            .filter((s) => s.name)
        : seed.stages

    const reps =
      Array.isArray(raw?.reps) && raw.reps.length > 0
        ? raw.reps
            .map((r, i) => ({
              id: String(r?.id || `REP-${String(i + 1).padStart(3, "0")}`),
              name: String(r?.name || "").trim(),
              role: String(r?.role || "").trim(),
              monthlyTarget: Math.max(0, Number(r?.monthlyTarget) || 0),
            }))
            .filter((r) => r.name)
        : seed.reps

    const rawDeals = Array.isArray(raw?.deals) ? raw.deals : []
    const defaultStage = stages[0]?.name || "初回アポ・発掘"
    const deals = rawDeals.map((d, idx) => {
      const stageName = String(d?.stage || defaultStage).trim()
      const stObj = stages.find((s) => s.name === stageName)
      const probNum = Number(d?.probability)
      return {
        id: String(d?.id || `GN-${String(idx + 1).padStart(3, "0")}`),
        company: String(d?.company || "").trim(),
        contact: String(d?.contact || "").trim(),
        dealName: String(d?.dealName || "").trim(),
        rep: String(d?.rep || reps[0]?.name || "").trim(),
        stage: stageName || defaultStage,
        amount: Math.max(0, Number(d?.amount) || 0),
        probability: Number.isFinite(probNum)
          ? Math.min(100, Math.max(0, probNum))
          : (stObj?.defaultProb ?? 20),
        nextActionDate: String(d?.nextActionDate || ""),
        expectedCloseDate: String(d?.expectedCloseDate || ""),
        activityType: String(d?.activityType || "訪問商談").trim(),
        nextTask: String(d?.nextTask || "").trim(),
        memo: String(d?.memo || "").trim(),
        updatedAt: String(d?.updatedAt || nowIso),
      }
    })
    return { deals, stages, reps }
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
      deals: state.deals,
      stages: state.stages,
      reps: state.reps,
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
        state.deals = normalized.deals
        state.stages = normalized.stages
        state.reps = normalized.reps
        state.fs.lastSavedAt = parsed.updatedAt || ""
        return
      }
    } catch {
      // Fallback
    }
    const seed = createSeedData()
    state.deals = seed.deals
    state.stages = seed.stages
    state.reps = seed.reps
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
        if (folderData && Array.isArray(folderData.deals)) {
          const normalized = normalizeDataset(folderData)
          state.deals = normalized.deals
          state.stages = normalized.stages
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
      if (existing && Array.isArray(existing.deals)) {
        const useFolder = window.confirm(
          `選択したフォルダに既存の ${FS_FILE_NAME} が見つかりました。\n「OK」でフォルダ内のデータを読み込み、「キャンセル」で現在の画面データで上書き保存します。`,
        )
        if (useFolder) {
          const normalized = normalizeDataset(existing)
          state.deals = normalized.deals
          state.stages = normalized.stages
          state.reps = normalized.reps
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
    const stageFilter = document.getElementById("filter-stage")
    stageFilter.innerHTML =
      `<option value="">すべてのステージ</option>` +
      state.stages
        .map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`)
        .join("")
    stageFilter.value = state.stages.some((s) => s.name === state.filters.stage)
      ? state.filters.stage
      : ""

    const repFilter = document.getElementById("filter-rep")
    repFilter.innerHTML =
      `<option value="">すべての担当営業</option>` +
      state.reps
        .map((r) => `<option value="${escapeHtml(r.name)}">${escapeHtml(r.name)}</option>`)
        .join("")
    repFilter.value = state.reps.some((r) => r.name === state.filters.rep) ? state.filters.rep : ""

    const fStage = document.getElementById("f-stage")
    const prevS = fStage.value
    fStage.innerHTML = state.stages
      .map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`)
      .join("")
    if (state.stages.some((s) => s.name === prevS)) fStage.value = prevS

    const fRep = document.getElementById("f-rep")
    const prevR = fRep.value
    fRep.innerHTML = state.reps
      .map((r) => `<option value="${escapeHtml(r.name)}">${escapeHtml(r.name)}</option>`)
      .join("")
    if (state.reps.some((r) => r.name === prevR)) fRep.value = prevR
  }

  function renderKpis() {
    const todayYmd = formatDateYmd(new Date())
    const ymKey = getCurrentYearMonthKey()

    const activeDeals = state.deals.filter(isDealActive)
    const wonCount = state.deals.filter(isDealWon).length
    const lostCount = state.deals.filter(isDealLost).length

    const pipelineTotal = activeDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
    const weightedTotal = activeDeals.reduce((sum, d) => sum + calcWeighted(d), 0)

    const monthDeals = state.deals.filter(
      (d) => !isDealLost(d) && (d.expectedCloseDate || "").startsWith(ymKey),
    )
    const monthAmount = monthDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
    const overdueCount = state.deals.filter((d) => isDealOverdue(d, todayYmd)).length

    document.getElementById("kpi-active-count").textContent = `${activeDeals.length}件`
    document.getElementById("kpi-active-sub").textContent =
      `全${state.deals.length}件（受注 ${wonCount} / 失注 ${lostCount}）`
    document.getElementById("kpi-pipeline-amount").textContent = formatCurrency(pipelineTotal)
    document.getElementById("kpi-weighted-sub").textContent =
      `確度加重見込：${formatCurrency(weightedTotal)}`
    document.getElementById("kpi-month-count").textContent = `${monthDeals.length}件`
    document.getElementById("kpi-month-sub").textContent =
      `対象月見込：${formatCurrency(monthAmount)}`
    document.getElementById("kpi-overdue-count").textContent = `${overdueCount}件`
  }

  function renderStageChips() {
    const wrap = document.getElementById("stage-chips")
    const counts = new Map()
    state.deals.forEach((d) => counts.set(d.stage, (counts.get(d.stage) || 0) + 1))

    const allChip = `<button type="button" class="chip-btn ${state.filters.stage === "" ? "active" : ""}" data-chip-stage="">すべて (${state.deals.length})</button>`
    const stageChips = state.stages
      .map(
        (s) =>
          `<button type="button" class="chip-btn ${state.filters.stage === s.name ? "active" : ""}" data-chip-stage="${escapeHtml(s.name)}">${escapeHtml(s.name)} (${counts.get(s.name) || 0})</button>`,
      )
      .join("")
    wrap.innerHTML = allChip + stageChips
  }

  function getFilteredDeals() {
    const q = state.filters.search.trim().toLowerCase()
    const filtered = state.deals.filter((d) => {
      if (state.filters.stage && d.stage !== state.filters.stage) return false
      if (state.filters.rep && d.rep !== state.filters.rep) return false
      if (q) {
        const hay =
          `${d.company} ${d.contact} ${d.dealName} ${d.rep} ${d.stage} ${d.nextTask} ${d.memo}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return filtered.sort((a, b) => {
      if (state.filters.sort === "closeDateAsc") {
        return (a.expectedCloseDate || "9999-12-31").localeCompare(
          b.expectedCloseDate || "9999-12-31",
        )
      }
      if (state.filters.sort === "amountDesc") {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0)
      }
      if (state.filters.sort === "updatedDesc") {
        return (b.updatedAt || "").localeCompare(a.updatedAt || "")
      }
      return (a.nextActionDate || "9999-12-31").localeCompare(b.nextActionDate || "9999-12-31")
    })
  }

  function renderList() {
    const todayYmd = formatDateYmd(new Date())
    const filtered = getFilteredDeals()
    document.getElementById("list-count-text").textContent =
      `全${state.deals.length}件中 ${filtered.length}件を表示`

    const container = document.getElementById("deal-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する商談がありません。絞り込みを解除するか新規商談を登録してください。</div>`
      return
    }

    container.innerHTML = filtered
      .map((d) => {
        const stObj = getStageObj(d.stage)
        const overdue = isDealOverdue(d, todayYmd)
        const nextSt = getNextStage(d.stage)
        return `
        <article class="record-card">
          <div class="record-top">
            <div class="record-badges">
              <span class="badge badge-stage-${escapeHtml(stObj.kind)}">${escapeHtml(d.stage)}</span>
              <span class="badge badge-neutral">確度 ${escapeHtml(d.probability)}%</span>
              <span class="badge badge-neutral">${escapeHtml(d.activityType)}</span>
              ${overdue ? `<span class="badge badge-overdue">次回アクション超過</span>` : ""}
            </div>
            <span class="meta-label">ID：${escapeHtml(d.id)}</span>
          </div>

          <h3 class="record-title">${escapeHtml(d.dealName)}</h3>
          <div class="record-company">
            ${escapeHtml(d.company)}${d.contact ? ` ／ 先方担当：${escapeHtml(d.contact)}` : ""}
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">見込金額（加重）</span>
              <span class="meta-value">${formatCurrency(d.amount)}</span>
              <span class="meta-sub">加重：${formatCurrency(calcWeighted(d))}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">担当営業</span>
              <span class="meta-value">${escapeHtml(d.rep || "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">次回アクション日</span>
              <span class="meta-value ${overdue ? "is-overdue" : ""}">${escapeHtml(d.nextActionDate || "未設定")}</span>
              ${d.nextTask ? `<span class="meta-sub">${escapeHtml(d.nextTask)}</span>` : ""}
            </div>
            <div class="meta-item">
              <span class="meta-label">受注予定日</span>
              <span class="meta-value">${escapeHtml(d.expectedCloseDate || "未設定")}</span>
            </div>
          </div>

          ${d.memo ? `<div class="record-memo">${escapeHtml(d.memo)}</div>` : ""}

          <form class="quick-log-row" data-log-form="${escapeHtml(d.id)}">
            <input
              type="text"
              class="quick-log-input"
              placeholder="活動履歴を1行追記（例：見積フォロー電話・来週再確認）"
              aria-label="活動履歴を追記"
            />
            <button type="submit" class="btn btn-sm">活動追記</button>
          </form>

          <div class="record-footer">
            <div class="quick-status-wrap">
              <span class="quick-status-label">ステージ変更：</span>
              <select class="quick-status-select" data-quick-stage="${escapeHtml(d.id)}" aria-label="ステージを変更">
                ${state.stages
                  .map(
                    (s) =>
                      `<option value="${escapeHtml(s.name)}" ${d.stage === s.name ? "selected" : ""}>${escapeHtml(s.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="btn-row">
              ${
                nextSt
                  ? `<button type="button" class="btn btn-primary btn-sm" data-advance="${escapeHtml(d.id)}">「${escapeHtml(nextSt.name)}」へ進める</button>`
                  : ""
              }
              <button type="button" class="btn btn-sm" data-edit="${escapeHtml(d.id)}">編集</button>
              <button type="button" class="btn btn-sm" data-del="${escapeHtml(d.id)}">削除</button>
            </div>
          </div>
        </article>
      `
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("stage-master-list").innerHTML =
      state.stages.length === 0
        ? `<div class="empty-state">ステージが未登録です。</div>`
        : state.stages
            .map(
              (s) => `
          <div class="master-item">
            <div class="master-item-info">
              <strong>${escapeHtml(s.name)}</strong>
              <span class="master-item-sub">区分：${escapeHtml(KIND_LABELS[s.kind] || s.kind)} ／ 既定確度：${escapeHtml(s.defaultProb)}%</span>
            </div>
            <button type="button" class="btn btn-sm" data-del-stage="${escapeHtml(s.id)}">削除</button>
          </div>
        `,
            )
            .join("")

    document.getElementById("rep-master-list").innerHTML =
      state.reps.length === 0
        ? `<div class="empty-state">担当営業が未登録です。</div>`
        : state.reps
            .map(
              (r) => `
          <div class="master-item">
            <div class="master-item-info">
              <strong>${escapeHtml(r.name)}</strong>
              <span class="master-item-sub">${escapeHtml(r.role || "担当エリア未設定")} ／ 月間目標：${formatCurrency(r.monthlyTarget)}</span>
            </div>
            <button type="button" class="btn btn-sm" data-del-rep="${escapeHtml(r.id)}">削除</button>
          </div>
        `,
            )
            .join("")
  }

  function renderAll() {
    renderSelects()
    renderKpis()
    renderStageChips()
    renderList()
    renderMasters()
  }

  function resetForm() {
    state.editingId = null
    document.getElementById("deal-form").reset()
    const firstStage = state.stages[0]
    if (firstStage) {
      document.getElementById("f-stage").value = firstStage.name
      document.getElementById("f-prob").value = firstStage.defaultProb
    }
    document.getElementById("f-next-action").value = getDayOffsetDate(3)
    document.getElementById("f-close-date").value = getMonthOffsetDate(0, 25)
    document.getElementById("form-title").textContent = "商談・活動履歴の新規登録"
    document.getElementById("form-submit-btn").textContent = "この内容で保存する"
    document.getElementById("edit-banner").classList.add("hidden")
  }

  function startEdit(id) {
    const item = state.deals.find((d) => d.id === id)
    if (!item) return
    state.editingId = item.id
    document.getElementById("f-company").value = item.company
    document.getElementById("f-contact").value = item.contact
    document.getElementById("f-deal-name").value = item.dealName
    document.getElementById("f-rep").value = item.rep
    document.getElementById("f-stage").value = item.stage
    document.getElementById("f-amount").value = item.amount
    document.getElementById("f-prob").value = item.probability
    document.getElementById("f-next-action").value = item.nextActionDate
    document.getElementById("f-close-date").value = item.expectedCloseDate
    document.getElementById("f-activity-type").value = item.activityType
    document.getElementById("f-next-task").value = item.nextTask
    document.getElementById("f-memo").value = item.memo
    document.getElementById("form-title").textContent = `商談を編集：${item.company}`
    document.getElementById("form-submit-btn").textContent = "変更を保存する"
    document.getElementById("edit-banner-text").textContent =
      `編集中：${item.company} ／ ${item.dealName}`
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
      "顧客企業名",
      "先方担当者",
      "商談案件名",
      "担当営業",
      "パイプラインステージ",
      "見込金額",
      "受注確度(%)",
      "確度加重見込額",
      "次回アクション日",
      "次回アクション内容",
      "受注予定日",
      "最新活動種別",
      "活動履歴・商談メモ",
    ]
    const rows = state.deals.map((d) => [
      d.id,
      d.company,
      d.contact,
      d.dealName,
      d.rep,
      d.stage,
      d.amount,
      d.probability,
      calcWeighted(d),
      d.nextActionDate,
      d.nextTask,
      d.expectedCloseDate,
      d.activityType,
      d.memo,
    ])
    const csv = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      "geniee-sfa-daitai-deals.csv",
    )
    showToast("商談パイプラインCSVをダウンロードしました。")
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
      if (!Array.isArray(parsed.deals)) {
        showToast("有効な商談バックアップJSONではありません。")
        return
      }
      const normalized = normalizeDataset(parsed)
      state.deals = normalized.deals
      state.stages = normalized.stages
      state.reps = normalized.reps
      await persistState()
      renderAll()
      showToast(`JSONから${state.deals.length}件の商談データを復元しました。`)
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

    document.getElementById("stage-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-stage]")
      if (!btn) return
      state.filters.stage = btn.dataset.chipStage
      document.getElementById("filter-stage").value = state.filters.stage
      renderStageChips()
      renderList()
    })

    document.getElementById("filter-search").addEventListener("input", (e) => {
      state.filters.search = e.target.value
      renderList()
    })
    document.getElementById("filter-stage").addEventListener("change", (e) => {
      state.filters.stage = e.target.value
      renderStageChips()
      renderList()
    })
    document.getElementById("filter-rep").addEventListener("change", (e) => {
      state.filters.rep = e.target.value
      renderList()
    })
    document.getElementById("filter-sort").addEventListener("change", (e) => {
      state.filters.sort = e.target.value
      renderList()
    })
    document.getElementById("filter-reset-btn").addEventListener("click", () => {
      state.filters = { search: "", stage: "", rep: "", sort: "nextActionAsc" }
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-stage").value = ""
      document.getElementById("filter-rep").value = ""
      document.getElementById("filter-sort").value = "nextActionAsc"
      renderStageChips()
      renderList()
    })

    document.getElementById("f-stage").addEventListener("change", (e) => {
      const st = getStageObj(e.target.value)
      document.getElementById("f-prob").value = st.defaultProb
    })

    document.getElementById("deal-list").addEventListener("click", async (e) => {
      const advBtn = e.target.closest("[data-advance]")
      if (advBtn) {
        const deal = state.deals.find((d) => d.id === advBtn.dataset.advance)
        if (!deal) return
        const nextSt = getNextStage(deal.stage)
        if (!nextSt) return
        deal.stage = nextSt.name
        deal.probability = nextSt.defaultProb
        deal.updatedAt = getNowIso()
        await persistState()
        renderAll()
        showToast(`「${deal.dealName}」を「${nextSt.name}」へ進めました。`)
        return
      }
      const editBtn = e.target.closest("[data-edit]")
      if (editBtn) {
        startEdit(editBtn.dataset.edit)
        return
      }
      const delBtn = e.target.closest("[data-del]")
      if (delBtn) {
        const deal = state.deals.find((d) => d.id === delBtn.dataset.del)
        if (!deal) return
        if (!window.confirm(`「${deal.company}／${deal.dealName}」を削除しますか？`)) return
        state.deals = state.deals.filter((d) => d.id !== deal.id)
        await persistState()
        renderAll()
        showToast("商談データを削除しました。")
      }
    })

    document.getElementById("deal-list").addEventListener("change", async (e) => {
      const sel = e.target.closest("[data-quick-stage]")
      if (!sel) return
      const deal = state.deals.find((d) => d.id === sel.dataset.quickStage)
      if (!deal) return
      const st = getStageObj(sel.value)
      deal.stage = st.name
      deal.probability = st.defaultProb
      deal.updatedAt = getNowIso()
      await persistState()
      renderAll()
      showToast(`ステージを「${deal.stage}」（確度${deal.probability}%）へ変更しました。`)
    })

    document.getElementById("deal-list").addEventListener("submit", async (e) => {
      const form = e.target.closest("[data-log-form]")
      if (!form) return
      e.preventDefault()
      const input = form.querySelector("input")
      const note = input?.value.trim()
      if (!note) return
      const deal = state.deals.find((d) => d.id === form.dataset.logForm)
      if (!deal) return
      const today = formatDateYmd(new Date())
      deal.memo = `[${today}] ${note}${deal.memo ? `\n${deal.memo}` : ""}`
      deal.updatedAt = getNowIso()
      await persistState()
      renderAll()
      showToast("活動履歴を追記しました。")
    })

    document.getElementById("deal-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const payload = {
        id: state.editingId || `GN-${String(Date.now()).slice(-6)}`,
        company: document.getElementById("f-company").value.trim(),
        contact: document.getElementById("f-contact").value.trim(),
        dealName: document.getElementById("f-deal-name").value.trim(),
        rep: document.getElementById("f-rep").value,
        stage: document.getElementById("f-stage").value,
        amount: Math.max(0, Number(document.getElementById("f-amount").value) || 0),
        probability: Math.min(
          100,
          Math.max(0, Number(document.getElementById("f-prob").value) || 0),
        ),
        nextActionDate: document.getElementById("f-next-action").value,
        expectedCloseDate: document.getElementById("f-close-date").value,
        activityType: document.getElementById("f-activity-type").value,
        nextTask: document.getElementById("f-next-task").value.trim(),
        memo: document.getElementById("f-memo").value.trim(),
        updatedAt: getNowIso(),
      }
      const idx = state.deals.findIndex((d) => d.id === payload.id)
      if (idx >= 0) {
        state.deals[idx] = payload
        showToast("商談情報を更新しました。")
      } else {
        state.deals.unshift(payload)
        showToast("新しい商談をパイプラインへ登録しました。")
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

    document.getElementById("stage-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("new-stage-name").value.trim()
      const kind = document.getElementById("new-stage-kind").value
      const defaultProb = Math.min(
        100,
        Math.max(0, Number(document.getElementById("new-stage-prob").value) || 0),
      )
      if (!name) return
      if (state.stages.some((s) => s.name === name)) {
        showToast("同名のステージがすでに登録されています。")
        return
      }
      state.stages.push({ id: `ST-${String(Date.now()).slice(-5)}`, name, kind, defaultProb })
      e.target.reset()
      await persistState()
      renderAll()
      showToast(`ステージ「${name}」を追加しました。`)
    })

    document.getElementById("stage-master-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-stage]")
      if (!btn) return
      if (state.stages.length <= 1) {
        showToast("ステージは最低1件残す必要があります。")
        return
      }
      const target = state.stages.find((s) => s.id === btn.dataset.delStage)
      if (!target) return
      if (!window.confirm(`ステージ「${target.name}」を削除しますか？`)) return
      state.stages = state.stages.filter((s) => s.id !== target.id)
      await persistState()
      renderAll()
      showToast(`ステージ「${target.name}」を削除しました。`)
    })

    document.getElementById("rep-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("new-rep-name").value.trim()
      const role = document.getElementById("new-rep-role").value.trim()
      const monthlyTarget = Math.max(
        0,
        Number(document.getElementById("new-rep-target").value) || 0,
      )
      if (!name) return
      if (state.reps.some((r) => r.name === name)) {
        showToast("同名の担当営業がすでに登録されています。")
        return
      }
      state.reps.push({ id: `REP-${String(Date.now()).slice(-5)}`, name, role, monthlyTarget })
      e.target.reset()
      await persistState()
      renderAll()
      showToast(`担当営業「${name}」を追加しました。`)
    })

    document.getElementById("rep-master-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-rep]")
      if (!btn) return
      if (state.reps.length <= 1) {
        showToast("担当営業は最低1名残す必要があります。")
        return
      }
      const target = state.reps.find((r) => r.id === btn.dataset.delRep)
      if (!target) return
      if (!window.confirm(`担当営業「${target.name}」を削除しますか？`)) return
      state.reps = state.reps.filter((r) => r.id !== target.id)
      await persistState()
      renderAll()
      showToast(`担当営業「${target.name}」を削除しました。`)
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
          "現在の商談・ステージ・担当営業データを初期サンプル（6社）で上書き再投入します。よろしいですか？",
        )
      ) {
        return
      }
      const seed = createSeedData()
      state.deals = seed.deals
      state.stages = seed.stages
      state.reps = seed.reps
      await persistState()
      resetForm()
      renderAll()
      showToast("初期サンプルデータ（6件）を再投入しました。")
    })

    document.getElementById("reset-all-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "登録済みの全商談データを削除し、0件へ初期化します。この操作は元に戻せません。実行しますか？",
        )
      ) {
        return
      }
      state.deals = []
      await persistState()
      resetForm()
      renderAll()
      showToast("全商談データを0件に初期化しました。")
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
