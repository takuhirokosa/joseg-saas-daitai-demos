;(() => {
  "use strict"

  const STORAGE_KEY = "esalesmanager_daitai_state_v1"
  const FS_DB_NAME = "esalesmanager_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILE_NAME = "esalesmanager-daitai-data.json"

  const COLOR_PALETTE = {
    blue: { color: "#0369a1", bg: "#e0f2fe", label: "ブルー" },
    teal: { color: "#0f766e", bg: "#e6f4f1", label: "ティール" },
    amber: { color: "#b45309", bg: "#fef3c7", label: "アンバー" },
    purple: { color: "#7c3aed", bg: "#ede9fe", label: "パープル" },
    green: { color: "#15803d", bg: "#dcfce7", label: "グリーン" },
    red: { color: "#b91c1c", bg: "#fee2e2", label: "レッド" },
    slate: { color: "#475569", bg: "#f1f5f9", label: "グレー" },
  }

  const KIND_LABELS = {
    active: "進行中",
    won: "受注",
    lost: "失注",
  }

  const state = {
    deals: [],
    phases: [],
    reps: [],
    activeTab: "list",
    filters: {
      search: "",
      phase: "",
      rep: "",
      sort: "nextActionAsc",
      overdueOnly: false,
    },
    editingDealId: null,
    editingPhaseId: null,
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

  function getDayOffsetDate(dayOffset) {
    const d = new Date()
    d.setDate(d.getDate() + dayOffset)
    return formatDateYmd(d)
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

  function getPhaseObj(phaseName) {
    return (
      state.phases.find((p) => p.name === phaseName) || {
        id: "",
        name: phaseName || "未設定",
        kind: "active",
        defaultProb: 20,
        colorKey: "slate",
      }
    )
  }

  function getPhasePalette(colorKey) {
    return COLOR_PALETTE[colorKey] || COLOR_PALETTE.teal
  }

  function isDealActive(deal) {
    const p = getPhaseObj(deal.phase)
    return p.kind === "active"
  }

  function isDealWon(deal) {
    const p = getPhaseObj(deal.phase)
    return p.kind === "won"
  }

  function isDealLost(deal) {
    const p = getPhaseObj(deal.phase)
    return p.kind === "lost"
  }

  function isDealOverdue(deal, todayYmd) {
    if (!isDealActive(deal)) return false
    if (!deal.nextActionDate) return false
    return deal.nextActionDate < todayYmd
  }

  function calcWeightedAmount(deal) {
    if (!deal || isDealLost(deal)) return 0
    const amount = Number(deal.amount) || 0
    const prob = Math.min(100, Math.max(0, Number(deal.probability) || 0))
    return Math.round((amount * prob) / 100)
  }

  function getNextAdvancePhase(currentPhaseName) {
    const idx = state.phases.findIndex((p) => p.name === currentPhaseName)
    if (idx < 0) return null
    const current = state.phases[idx]
    if (current.kind !== "active") return null
    for (let i = idx + 1; i < state.phases.length; i += 1) {
      if (state.phases[i].kind === "active" || state.phases[i].kind === "won") {
        return state.phases[i]
      }
    }
    return null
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

  function createDefaultPhases() {
    return [
      { id: "PH-001", name: "初回訪問・アポ", kind: "active", defaultProb: 20, colorKey: "blue" },
      { id: "PH-002", name: "ヒアリング", kind: "active", defaultProb: 40, colorKey: "teal" },
      { id: "PH-003", name: "見積・提案", kind: "active", defaultProb: 60, colorKey: "amber" },
      {
        id: "PH-004",
        name: "最終調整・稟議",
        kind: "active",
        defaultProb: 80,
        colorKey: "purple",
      },
      { id: "PH-005", name: "受注", kind: "won", defaultProb: 100, colorKey: "green" },
      { id: "PH-006", name: "失注", kind: "lost", defaultProb: 0, colorKey: "red" },
    ]
  }

  function createDefaultReps() {
    return [
      {
        id: "REP-001",
        name: "佐藤 健太",
        role: "営業リーダー / 法人新規",
        monthlyTarget: 3000000,
      },
      {
        id: "REP-002",
        name: "鈴木 美咲",
        role: "法人営業 / 既存深耕",
        monthlyTarget: 2500000,
      },
      {
        id: "REP-003",
        name: "田中 大輔",
        role: "フィールド営業",
        monthlyTarget: 2000000,
      },
    ]
  }

  function createSeedData() {
    const nowIso = getNowIso()
    const phases = createDefaultPhases()
    const reps = createDefaultReps()

    const deals = [
      {
        id: "ES-001",
        companyName: "株式会社ミナト機工",
        contactPerson: "製造部 工場長 吉田 健一",
        dealName: "工場設備の定期点検＆保全履歴アプリ導入",
        salesRep: "佐藤 健太",
        phase: "最終調整・稟議",
        amount: 1450000,
        probability: 80,
        nextActionDate: getDayOffsetDate(-3),
        expectedCloseDate: getMonthOffsetDate(0, 22),
        memo: "最終見積と運用スケジュールを提出済み。工場長は賛成しており、今週中に社長稟議の結果確認コールを実施予定。",
        updatedAt: nowIso,
      },
      {
        id: "ES-002",
        companyName: "青葉ホームサービス株式会社",
        contactPerson: "代表取締役 村田 浩二",
        dealName: "リフォーム見積・現地調査写真共有システム",
        salesRep: "鈴木 美咲",
        phase: "見積・提案",
        amount: 980000,
        probability: 60,
        nextActionDate: getDayOffsetDate(2),
        expectedCloseDate: getMonthOffsetDate(0, 28),
        memo: "スマホでの現場写真アップロードと見積連動をデモ済み。次回訪問で2パターンの導入プランを比較提案する。",
        updatedAt: nowIso,
      },
      {
        id: "ES-003",
        companyName: "株式会社やまびこ食品卸",
        contactPerson: "営業課長 木村 拓也",
        dealName: "得意先別ルート営業日報・受発注ボード導入",
        salesRep: "佐藤 健太",
        phase: "受注",
        amount: 720000,
        probability: 100,
        nextActionDate: getDayOffsetDate(5),
        expectedCloseDate: getMonthOffsetDate(0, 10),
        memo: "正式注文書を受領済み。営業メンバー6名向けの初期マスタ登録と来週の操作説明会を準備中。",
        updatedAt: nowIso,
      },
      {
        id: "ES-004",
        companyName: "有限会社さくら運送",
        contactPerson: "配車係長 井上 達也",
        dealName: "ドライバー点呼・配送進捗モバイル報告ツール",
        salesRep: "田中 大輔",
        phase: "ヒアリング",
        amount: 840000,
        probability: 40,
        nextActionDate: getDayOffsetDate(-5),
        expectedCloseDate: getMonthOffsetDate(1, 15),
        memo: "紙の運転日報からの脱却がテーマ。現行の点呼簿サンプル回収が遅延しているため、本日中にフォロー連絡を入れる。",
        updatedAt: nowIso,
      },
      {
        id: "ES-005",
        companyName: "医療法人社団ひまわり歯科クリニック",
        contactPerson: "事務長 佐々木 奈緒",
        dealName: "複数分院のスタッフシフト＆備品発注管理",
        salesRep: "鈴木 美咲",
        phase: "初回訪問・アポ",
        amount: 620000,
        probability: 20,
        nextActionDate: getDayOffsetDate(4),
        expectedCloseDate: getMonthOffsetDate(1, 25),
        memo: "3院分のシフト調整と消耗品発注のExcel管理に課題あり。次回オンライン面談で現状業務フローを詳細ヒアリング。",
        updatedAt: nowIso,
      },
      {
        id: "ES-006",
        companyName: "有限会社カワムラ電設",
        contactPerson: "専務取締役 川村 誠",
        dealName: "現場別原価集計・請求書発行ワークフロー構築",
        salesRep: "田中 大輔",
        phase: "見積・提案",
        amount: 1150000,
        probability: 50,
        nextActionDate: getDayOffsetDate(1),
        expectedCloseDate: getMonthOffsetDate(0, 26),
        memo: "工事案件ごとの粗利集計と請求漏れ防止を重視。明日15時に経理担当者同席で試作画面のレビュー会を実施予定。",
        updatedAt: nowIso,
      },
    ]

    return { deals, phases, reps }
  }

  function normalizeDataset(raw) {
    const nowIso = getNowIso()
    const rawPhases =
      Array.isArray(raw?.phases) && raw.phases.length > 0 ? raw.phases : createDefaultPhases()
    const phases = rawPhases.map((p, index) => {
      const kind = ["active", "won", "lost"].includes(p?.kind) ? p.kind : "active"
      const colorKey = COLOR_PALETTE[p?.colorKey] ? p.colorKey : "teal"
      const probNum = Number(p?.defaultProb)
      return {
        id: String(p?.id || `PH-${String(index + 1).padStart(3, "0")}`),
        name: String(p?.name || `フェーズ${index + 1}`).trim(),
        kind,
        defaultProb: Number.isFinite(probNum) ? Math.min(100, Math.max(0, probNum)) : 20,
        colorKey,
      }
    })

    const rawReps = Array.isArray(raw?.reps) ? raw.reps : createDefaultReps()
    const reps = rawReps.map((r, index) => ({
      id: String(r?.id || `REP-${String(index + 1).padStart(3, "0")}`),
      name: String(r?.name || "").trim(),
      role: String(r?.role || "").trim(),
      monthlyTarget: Math.max(0, Number(r?.monthlyTarget) || 0),
    }))

    const rawDeals = Array.isArray(raw?.deals) ? raw.deals : []
    const defaultPhaseName = phases[0]?.name || "初回訪問・アポ"
    const deals = rawDeals.map((d, index) => {
      const phaseName = String(d?.phase || defaultPhaseName).trim()
      const matchedPhase = phases.find((p) => p.name === phaseName)
      const probNum = Number(d?.probability)
      return {
        id: String(d?.id || `ES-${String(index + 1).padStart(3, "0")}`),
        companyName: String(d?.companyName || "").trim(),
        contactPerson: String(d?.contactPerson || "").trim(),
        dealName: String(d?.dealName || "").trim(),
        salesRep: String(d?.salesRep || "").trim(),
        phase: phaseName || defaultPhaseName,
        amount: Math.max(0, Number(d?.amount) || 0),
        probability: Number.isFinite(probNum)
          ? Math.min(100, Math.max(0, probNum))
          : (matchedPhase?.defaultProb ?? 20),
        nextActionDate: String(d?.nextActionDate || ""),
        expectedCloseDate: String(d?.expectedCloseDate || ""),
        memo: String(d?.memo || ""),
        updatedAt: String(d?.updatedAt || nowIso),
      }
    })

    return { deals, phases, reps }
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
      // Ignore IndexedDB errors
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
      phases: state.phases,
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
        state.phases = normalized.phases
        state.reps = normalized.reps
        state.fs.lastSavedAt = parsed.updatedAt || ""
        return
      }
    } catch {
      // Fallback to seed data
    }
    const seed = createSeedData()
    state.deals = seed.deals
    state.phases = seed.phases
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
          state.phases = normalized.phases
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
          state.phases = normalized.phases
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
        state.phases = normalized.phases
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
    const todayYmd = formatDateYmd(new Date())
    const currentMonth = getCurrentYearMonth()

    const activeDeals = state.deals.filter((d) => isDealActive(d))
    const wonDeals = state.deals.filter((d) => isDealWon(d))
    const lostDeals = state.deals.filter((d) => isDealLost(d))

    const pipelineTotal = activeDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
    const weightedTotal = activeDeals.reduce((sum, d) => sum + calcWeightedAmount(d), 0)

    const thisMonthDeals = state.deals.filter(
      (d) => !isDealLost(d) && String(d.expectedCloseDate || "").startsWith(currentMonth.key),
    )
    const thisMonthAmount = thisMonthDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
    const thisMonthWonCount = thisMonthDeals.filter((d) => isDealWon(d)).length

    const overdueCount = activeDeals.filter((d) => isDealOverdue(d, todayYmd)).length

    document.getElementById("kpi-active-count").textContent = `${activeDeals.length}件`
    document.getElementById("kpi-active-sub").textContent =
      `全${state.deals.length}件（受注 ${wonDeals.length} / 失注 ${lostDeals.length}）`

    document.getElementById("kpi-pipeline-amount").textContent = formatCurrency(pipelineTotal)
    document.getElementById("kpi-pipeline-sub").textContent =
      `確度加重見込：${formatCurrency(weightedTotal)}`

    document.getElementById("kpi-month-count").textContent = `${thisMonthDeals.length}件`
    document.getElementById("kpi-month-sub").textContent =
      `${currentMonth.label}：${formatCurrency(thisMonthAmount)}（受注済 ${thisMonthWonCount}件）`

    document.getElementById("kpi-overdue-count").textContent = `${overdueCount}件`
    document.getElementById("kpi-overdue-sub").textContent =
      overdueCount > 0 ? "期限超過の進行中商談あり" : "期限超過なし（良好）"
  }

  function renderFilterOptions() {
    const phaseSelect = document.getElementById("filter-phase")
    const repSelect = document.getElementById("filter-rep")

    const phaseNames = state.phases.map((p) => p.name)
    if (state.filters.phase && !phaseNames.includes(state.filters.phase)) {
      state.filters.phase = ""
    }

    phaseSelect.innerHTML = ['<option value="">すべてのフェーズ</option>']
      .concat(
        state.phases.map(
          (p) =>
            `<option value="${escapeHtml(p.name)}"${
              state.filters.phase === p.name ? " selected" : ""
            }>${escapeHtml(p.name)}</option>`,
        ),
      )
      .join("")

    const repSet = new Set()
    state.reps.forEach((r) => {
      if (r.name) repSet.add(r.name)
    })
    state.deals.forEach((d) => {
      if (d.salesRep) repSet.add(d.salesRep)
    })
    const repNames = Array.from(repSet)
    if (state.filters.rep && !repSet.has(state.filters.rep)) {
      state.filters.rep = ""
    }

    repSelect.innerHTML = ['<option value="">すべての担当営業</option>']
      .concat(
        repNames.map(
          (name) =>
            `<option value="${escapeHtml(name)}"${
              state.filters.rep === name ? " selected" : ""
            }>${escapeHtml(name)}</option>`,
        ),
      )
      .join("")

    // Phase chips
    const chipsEl = document.getElementById("phase-chips")
    const counts = new Map()
    state.deals.forEach((d) => {
      counts.set(d.phase, (counts.get(d.phase) || 0) + 1)
    })

    const allChip = `<button type="button" class="chip-btn${
      state.filters.phase === "" ? " active" : ""
    }" data-chip-phase="">すべて (${state.deals.length})</button>`

    const phaseChips = state.phases.map((p) => {
      const count = counts.get(p.name) || 0
      const isActive = state.filters.phase === p.name
      const palette = getPhasePalette(p.colorKey)
      return `<button type="button" class="chip-btn${
        isActive ? " active" : ""
      }" data-chip-phase="${escapeHtml(p.name)}"><span class="chip-dot" style="background:${
        palette.color
      }"></span>${escapeHtml(p.name)} (${count})</button>`
    })

    chipsEl.innerHTML = [allChip, ...phaseChips].join("")
  }

  function getFilteredDeals() {
    const q = state.filters.search.trim().toLowerCase()
    const todayYmd = formatDateYmd(new Date())

    const filtered = state.deals.filter((deal) => {
      if (state.filters.phase && deal.phase !== state.filters.phase) return false
      if (state.filters.rep && deal.salesRep !== state.filters.rep) return false
      if (state.filters.overdueOnly && !isDealOverdue(deal, todayYmd)) return false
      if (q) {
        const haystack = [
          deal.id,
          deal.companyName,
          deal.contactPerson,
          deal.dealName,
          deal.salesRep,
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
      if (sortKey === "closeDateAsc") {
        return (a.expectedCloseDate || "9999-12-31").localeCompare(
          b.expectedCloseDate || "9999-12-31",
        )
      }
      if (sortKey === "updatedDesc") {
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
      }
      return (a.nextActionDate || "9999-12-31").localeCompare(b.nextActionDate || "9999-12-31")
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
          <p>登録されている商談・活動報告データはまだありません（0件）。</p>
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
        const phaseObj = getPhaseObj(deal.phase)
        const palette = getPhasePalette(phaseObj.colorKey)
        const weighted = calcWeightedAmount(deal)
        const overdue = isDealOverdue(deal, todayYmd)
        const nextPhase = getNextAdvancePhase(deal.phase)
        const probClass =
          deal.probability >= 70
            ? "badge-prob-high"
            : deal.probability >= 40
              ? "badge-prob-mid"
              : "badge-prob-low"

        const phaseOptions = state.phases
          .map(
            (p) =>
              `<option value="${escapeHtml(p.name)}"${
                deal.phase === p.name ? " selected" : ""
              }>${escapeHtml(p.name)}</option>`,
          )
          .join("")

        return `
          <article class="record-card${overdue ? " is-overdue-card" : ""}" style="border-left-color:${palette.color};" data-deal-id="${escapeHtml(deal.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(deal.id)} ／ ${escapeHtml(deal.companyName || "企業名未設定")}</div>
                <h3 class="record-title">${escapeHtml(deal.dealName)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge" style="background:${palette.bg};color:${palette.color};border-color:${palette.color}33;">
                  ${escapeHtml(deal.phase)}
                </span>
                <span class="badge ${probClass}">確度 ${escapeHtml(deal.probability)}%</span>
                ${overdue ? `<span class="badge badge-overdue">次回アクション期限超過</span>` : ""}
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">顧客担当者 / 担当営業</span>
                <span class="meta-value">${escapeHtml(deal.contactPerson || "未設定")}</span>
                <span class="meta-sub">担当営業：${escapeHtml(deal.salesRep || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">見込金額 / 確度加重</span>
                <span class="meta-value">${escapeHtml(formatCurrency(deal.amount))}</span>
                <span class="meta-sub">加重見込：${escapeHtml(formatCurrency(weighted))}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">次回アクション日</span>
                <span class="meta-value${overdue ? " is-overdue" : ""}">
                  ${escapeHtml(deal.nextActionDate || "未設定")}${overdue ? "（超過）" : ""}
                </span>
              </div>
              <div class="meta-item">
                <span class="meta-label">受注予定日</span>
                <span class="meta-value">${escapeHtml(deal.expectedCloseDate || "未設定")}</span>
              </div>
            </div>

            ${deal.memo ? `<div class="record-memo">${escapeHtml(deal.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                ${
                  nextPhase
                    ? `<button type="button" class="btn btn-primary btn-sm" data-action="advance-phase" data-id="${escapeHtml(deal.id)}" data-next-phase="${escapeHtml(nextPhase.name)}">
                        「${escapeHtml(nextPhase.name)}」へ進める
                      </button>`
                    : ""
                }
                <select
                  aria-label="フェーズを直接変更"
                  class="quick-status-select"
                  data-action="quick-phase"
                  data-id="${escapeHtml(deal.id)}"
                >
                  ${phaseOptions}
                </select>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-action="edit-deal" data-id="${escapeHtml(deal.id)}">
                  編集・活動追記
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

  /* ---------- Rendering: Deal Form ---------- */

  function populateDealFormSelects() {
    const phaseEl = document.getElementById("deal-phase")
    const prevPhase = phaseEl.value
    phaseEl.innerHTML = state.phases
      .map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`)
      .join("")
    if (prevPhase && state.phases.some((p) => p.name === prevPhase)) {
      phaseEl.value = prevPhase
    } else if (state.phases.length > 0) {
      phaseEl.value = state.phases[0].name
    }

    const repEl = document.getElementById("deal-rep")
    const prevRep = repEl.value
    const repNames = state.reps.map((r) => r.name).filter(Boolean)
    if (repNames.length === 0) {
      repEl.innerHTML = '<option value="未割当">未割当</option>'
    } else {
      repEl.innerHTML = repNames
        .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
        .join("")
    }
    if (prevRep && repNames.includes(prevRep)) {
      repEl.value = prevRep
    }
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
    populateDealFormSelects()
    const firstPhase = state.phases[0]
    if (firstPhase) {
      document.getElementById("deal-phase").value = firstPhase.name
      document.getElementById("deal-probability").value = String(firstPhase.defaultProb)
    } else {
      document.getElementById("deal-probability").value = "20"
    }
    document.getElementById("deal-next-action-date").value = getDayOffsetDate(3)
    document.getElementById("deal-close-date").value = getMonthOffsetDate(0, 25)
    document.getElementById("deal-form-heading").textContent = "新規商談・活動報告の登録"
    document.getElementById("deal-submit-btn").textContent = "商談・活動報告を登録する"
    document.getElementById("deal-edit-banner").classList.add("hidden")
    updateWeightedPreview()
  }

  function startEditDeal(dealId) {
    const deal = state.deals.find((d) => d.id === dealId)
    if (!deal) return
    state.editingDealId = deal.id
    populateDealFormSelects()

    const repEl = document.getElementById("deal-rep")
    if (deal.salesRep && !Array.from(repEl.options).some((o) => o.value === deal.salesRep)) {
      repEl.insertAdjacentHTML(
        "beforeend",
        `<option value="${escapeHtml(deal.salesRep)}">${escapeHtml(deal.salesRep)}</option>`,
      )
    }

    const phaseEl = document.getElementById("deal-phase")
    if (deal.phase && !Array.from(phaseEl.options).some((o) => o.value === deal.phase)) {
      phaseEl.insertAdjacentHTML(
        "beforeend",
        `<option value="${escapeHtml(deal.phase)}">${escapeHtml(deal.phase)}</option>`,
      )
    }

    document.getElementById("deal-id").value = deal.id
    document.getElementById("deal-company").value = deal.companyName
    document.getElementById("deal-contact").value = deal.contactPerson
    document.getElementById("deal-name").value = deal.dealName
    repEl.value = deal.salesRep
    phaseEl.value = deal.phase
    document.getElementById("deal-amount").value = String(deal.amount)
    document.getElementById("deal-probability").value = String(deal.probability)
    document.getElementById("deal-next-action-date").value = deal.nextActionDate
    document.getElementById("deal-close-date").value = deal.expectedCloseDate
    document.getElementById("deal-memo").value = deal.memo

    document.getElementById("deal-form-heading").textContent = `商談・活動報告の編集（${deal.id}）`
    document.getElementById("deal-submit-btn").textContent = "変更を保存する"
    document.getElementById("deal-edit-banner-text").textContent =
      `編集中：${deal.companyName}｜${deal.dealName}`
    document.getElementById("deal-edit-banner").classList.remove("hidden")
    updateWeightedPreview()
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  /* ---------- Rendering: Masters ---------- */

  function renderPhaseMaster() {
    const listEl = document.getElementById("phase-master-list")
    document.getElementById("phase-count-badge").textContent = `${state.phases.length}件`

    if (state.phases.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state empty-state-compact">
          <p>フェーズが登録されていません。下のフォームから追加してください。</p>
        </div>
      `
      return
    }

    listEl.innerHTML = state.phases
      .map((phase, idx) => {
        const palette = getPhasePalette(phase.colorKey)
        const dealCount = state.deals.filter((d) => d.phase === phase.name).length
        return `
          <div class="master-item" data-phase-id="${escapeHtml(phase.id)}">
            <div class="master-info">
              <div class="master-name">
                <span class="chip-dot" style="background:${palette.color};"></span>
                <span>${idx + 1}. ${escapeHtml(phase.name)}</span>
              </div>
              <div class="master-desc">
                区分：${escapeHtml(KIND_LABELS[phase.kind] || "進行中")} ／ 標準確度：${phase.defaultProb}% ／ 該当商談：${dealCount}件
              </div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="edit-phase" data-id="${escapeHtml(phase.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-phase" data-id="${escapeHtml(phase.id)}">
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
          <p>担当営業が登録されていません。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    listEl.innerHTML = state.reps
      .map((rep) => {
        const repDeals = state.deals.filter((d) => d.salesRep === rep.name)
        const activeSum = repDeals
          .filter((d) => isDealActive(d))
          .reduce((s, d) => s + (Number(d.amount) || 0), 0)
        const wonSum = repDeals
          .filter((d) => isDealWon(d))
          .reduce((s, d) => s + (Number(d.amount) || 0), 0)
        const rate = rep.monthlyTarget > 0 ? Math.round((wonSum / rep.monthlyTarget) * 100) : 0

        return `
          <div class="master-item" data-rep-id="${escapeHtml(rep.id)}">
            <div class="master-info">
              <div class="master-name">${escapeHtml(rep.name)}</div>
              <div class="master-desc">
                ${rep.role ? `${escapeHtml(rep.role)} ／ ` : ""}月間目標：${escapeHtml(formatCurrency(rep.monthlyTarget))}
              </div>
              <div class="master-desc">
                担当：${repDeals.length}件 ／ 進行中見込：${escapeHtml(formatCurrency(activeSum))} ／ 受注済：${escapeHtml(formatCurrency(wonSum))}（達成率 ${rate}%）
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

  function resetPhaseForm() {
    state.editingPhaseId = null
    document.getElementById("phase-form").reset()
    document.getElementById("phase-id").value = ""
    document.getElementById("phase-kind").value = "active"
    document.getElementById("phase-default-prob").value = "50"
    document.getElementById("phase-color").value = "teal"
    document.getElementById("phase-submit-btn").textContent = "フェーズを追加"
    document.getElementById("phase-edit-banner").classList.add("hidden")
  }

  function startEditPhase(phaseId) {
    const phase = state.phases.find((p) => p.id === phaseId)
    if (!phase) return
    state.editingPhaseId = phase.id
    document.getElementById("phase-id").value = phase.id
    document.getElementById("phase-name").value = phase.name
    document.getElementById("phase-kind").value = phase.kind
    document.getElementById("phase-default-prob").value = String(phase.defaultProb)
    document.getElementById("phase-color").value = phase.colorKey
    document.getElementById("phase-submit-btn").textContent = "フェーズを更新"
    document.getElementById("phase-edit-banner-text").textContent = `編集中：${phase.name}`
    document.getElementById("phase-edit-banner").classList.remove("hidden")
    document.getElementById("phase-name").focus()
  }

  function resetRepForm() {
    state.editingRepId = null
    document.getElementById("rep-form").reset()
    document.getElementById("rep-id").value = ""
    document.getElementById("rep-submit-btn").textContent = "担当営業を追加"
    document.getElementById("rep-edit-banner").classList.add("hidden")
  }

  function startEditRep(repId) {
    const rep = state.reps.find((r) => r.id === repId)
    if (!rep) return
    state.editingRepId = rep.id
    document.getElementById("rep-id").value = rep.id
    document.getElementById("rep-name").value = rep.name
    document.getElementById("rep-role").value = rep.role
    document.getElementById("rep-target").value = String(rep.monthlyTarget)
    document.getElementById("rep-submit-btn").textContent = "担当営業を更新"
    document.getElementById("rep-edit-banner-text").textContent = `編集中：${rep.name}`
    document.getElementById("rep-edit-banner").classList.remove("hidden")
    document.getElementById("rep-name").focus()
  }

  function resetAllEditStates() {
    resetDealForm()
    resetPhaseForm()
    resetRepForm()
    state.filters.search = ""
    state.filters.phase = ""
    state.filters.rep = ""
    state.filters.overdueOnly = false
    document.getElementById("filter-search").value = ""
    document.getElementById("filter-overdue-only").checked = false
    document.getElementById("filter-sort").value = state.filters.sort
  }

  function renderAll() {
    renderKpis()
    renderFilterOptions()
    renderDealList()
    populateDealFormSelects()
    renderPhaseMaster()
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
      "顧客企業名",
      "担当者",
      "案件名",
      "担当営業",
      "フェーズ",
      "見込金額(円)",
      "受注確度(%)",
      "確度加重見込(円)",
      "次回アクション日",
      "受注予定日",
      "商談メモ・活動報告",
      "最終更新日時",
    ]
    const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`
    const rows = state.deals.map((d) => [
      d.id,
      d.companyName,
      d.contactPerson,
      d.dealName,
      d.salesRep,
      d.phase,
      d.amount,
      d.probability,
      calcWeightedAmount(d),
      d.nextActionDate,
      d.expectedCloseDate,
      d.memo,
      d.updatedAt,
    ])
    const csvBody = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n")
    const blob = new Blob([`\uFEFF${csvBody}`], { type: "text/csv;charset=utf-8;" })
    const stamp = formatDateYmd(new Date()).replace(/-/g, "")
    downloadBlob(blob, `esalesmanager-daitai-deals-${stamp}.csv`)
    showToast(`商談・活動報告データ（${state.deals.length}件）をCSV出力しました。`)
  }

  function exportJson() {
    const payload = getSerializablePayload()
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    const stamp = formatDateYmd(new Date()).replace(/-/g, "")
    downloadBlob(blob, `esalesmanager-daitai-backup-${stamp}.json`)
    showToast("全データ（商談・フェーズ・担当営業）をJSONバックアップしました。")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || !Array.isArray(parsed.deals)) {
        showToast("JSON形式が正しくありません（deals 配列が必要です）。")
        return
      }
      const phaseCount = Array.isArray(parsed.phases) ? parsed.phases.length : state.phases.length
      const repCount = Array.isArray(parsed.reps) ? parsed.reps.length : state.reps.length
      const ok = window.confirm(
        `バックアップファイルから復元しますか？\n（商談 ${parsed.deals.length}件・フェーズ ${phaseCount}種・担当営業 ${repCount}名）\n現在のデータは上書きされます。`,
      )
      if (!ok) return

      const normalized = normalizeDataset(parsed)
      state.deals = normalized.deals
      state.phases = normalized.phases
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
      "初期サンプルデータ（商談6件・フェーズ6種・営業3名）を再投入しますか？\n現在のデータは上書きされます。",
    )
    if (!ok) return
    const seed = createSeedData()
    state.deals = seed.deals
    state.phases = seed.phases
    state.reps = seed.reps
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("サンプルデータ（6件）を再投入しました。")
  }

  async function resetAllData() {
    const ok = window.confirm(
      "すべての商談・活動報告データを0件に初期化しますか？\n（フェーズ・担当営業マスタは初期設定に戻ります。この操作は取り消せません）",
    )
    if (!ok) return
    state.deals = []
    state.phases = createDefaultPhases()
    state.reps = createDefaultReps()
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("全商談データを0件に初期化しました。")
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
      document.getElementById("deal-company").focus()
    })

    document.getElementById("list-add-deal-btn").addEventListener("click", () => {
      resetDealForm()
      switchTab("form")
      document.getElementById("deal-company").focus()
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

    document.getElementById("filter-rep").addEventListener("change", (e) => {
      state.filters.rep = e.target.value
      renderDealList()
    })

    document.getElementById("filter-sort").addEventListener("change", (e) => {
      state.filters.sort = e.target.value
      renderDealList()
    })

    document.getElementById("filter-overdue-only").addEventListener("change", (e) => {
      state.filters.overdueOnly = e.target.checked
      renderDealList()
    })

    document.getElementById("filter-reset-btn").addEventListener("click", () => {
      state.filters.search = ""
      state.filters.phase = ""
      state.filters.rep = ""
      state.filters.sort = "nextActionAsc"
      state.filters.overdueOnly = false
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-sort").value = "nextActionAsc"
      document.getElementById("filter-overdue-only").checked = false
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

    // Deal list actions
    const dealListEl = document.getElementById("deal-list")
    dealListEl.addEventListener("change", async (e) => {
      const select = e.target.closest('[data-action="quick-phase"]')
      if (!select) return
      const deal = state.deals.find((d) => d.id === select.dataset.id)
      if (!deal) return
      const newPhaseName = select.value
      const targetPhase = getPhaseObj(newPhaseName)
      deal.phase = newPhaseName
      if (targetPhase.kind === "won") {
        deal.probability = 100
      } else if (targetPhase.kind === "lost") {
        deal.probability = 0
      } else {
        deal.probability = targetPhase.defaultProb
      }
      deal.updatedAt = getNowIso()
      await persistState()
      renderAll()
      showToast(`「${deal.companyName}」のフェーズを「${newPhaseName}」へ更新しました。`)
    })

    dealListEl.addEventListener("click", async (e) => {
      const advBtn = e.target.closest('[data-action="advance-phase"]')
      if (advBtn) {
        const deal = state.deals.find((d) => d.id === advBtn.dataset.id)
        const nextPhaseName = advBtn.dataset.nextPhase
        if (!deal || !nextPhaseName) return
        const nextPhaseObj = getPhaseObj(nextPhaseName)
        deal.phase = nextPhaseName
        deal.probability = nextPhaseObj.kind === "won" ? 100 : nextPhaseObj.defaultProb
        deal.updatedAt = getNowIso()
        await persistState()
        renderAll()
        showToast(`「${deal.companyName}」を「${nextPhaseName}」へ進めました。`)
        return
      }

      const editBtn = e.target.closest('[data-action="edit-deal"]')
      if (editBtn) {
        startEditDeal(editBtn.dataset.id)
        return
      }

      const deleteBtn = e.target.closest('[data-action="delete-deal"]')
      if (deleteBtn) {
        const deal = state.deals.find((d) => d.id === deleteBtn.dataset.id)
        if (!deal) return
        const ok = window.confirm(`商談「${deal.companyName}｜${deal.dealName}」を削除しますか？`)
        if (!ok) return
        state.deals = state.deals.filter((d) => d.id !== deal.id)
        if (state.editingDealId === deal.id) {
          resetDealForm()
        }
        await persistState()
        renderAll()
        showToast(`商談「${deal.dealName}」を削除しました。`)
        return
      }

      const emptyAction = e.target.closest("[data-empty-action]")
      if (emptyAction) {
        const type = emptyAction.dataset.emptyAction
        if (type === "new") {
          resetDealForm()
          switchTab("form")
          document.getElementById("deal-company").focus()
        } else if (type === "reseed") {
          await reseedSampleData()
        } else if (type === "clear-filter") {
          state.filters.search = ""
          state.filters.phase = ""
          state.filters.rep = ""
          state.filters.overdueOnly = false
          document.getElementById("filter-search").value = ""
          document.getElementById("filter-overdue-only").checked = false
          renderFilterOptions()
          renderDealList()
        }
      }
    })

    // Deal form events
    document.getElementById("deal-phase").addEventListener("change", (e) => {
      const phaseObj = getPhaseObj(e.target.value)
      if (!state.editingDealId || phaseObj.kind === "won" || phaseObj.kind === "lost") {
        document.getElementById("deal-probability").value = String(phaseObj.defaultProb)
      }
      updateWeightedPreview()
    })

    document.getElementById("deal-amount").addEventListener("input", updateWeightedPreview)
    document.getElementById("deal-probability").addEventListener("input", updateWeightedPreview)

    document.getElementById("deal-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const companyName = document.getElementById("deal-company").value.trim()
      const contactPerson = document.getElementById("deal-contact").value.trim()
      const dealName = document.getElementById("deal-name").value.trim()
      const salesRep = document.getElementById("deal-rep").value.trim()
      const phase = document.getElementById("deal-phase").value
      const amount = Math.max(0, Number(document.getElementById("deal-amount").value) || 0)
      const probability = Math.min(
        100,
        Math.max(0, Number(document.getElementById("deal-probability").value) || 0),
      )
      const nextActionDate = document.getElementById("deal-next-action-date").value
      const expectedCloseDate = document.getElementById("deal-close-date").value
      const memo = document.getElementById("deal-memo").value.trim()

      if (
        !companyName ||
        !contactPerson ||
        !dealName ||
        !salesRep ||
        !nextActionDate ||
        !expectedCloseDate
      ) {
        showToast("必須項目を入力してください。")
        return
      }

      if (state.editingDealId) {
        const target = state.deals.find((d) => d.id === state.editingDealId)
        if (target) {
          target.companyName = companyName
          target.contactPerson = contactPerson
          target.dealName = dealName
          target.salesRep = salesRep
          target.phase = phase
          target.amount = amount
          target.probability = probability
          target.nextActionDate = nextActionDate
          target.expectedCloseDate = expectedCloseDate
          target.memo = memo
          target.updatedAt = getNowIso()
          await persistState()
          resetDealForm()
          renderAll()
          switchTab("list")
          showToast(`商談「${companyName}｜${dealName}」を更新しました。`)
          return
        }
      }

      const newDeal = {
        id: generateId("ES", state.deals),
        companyName,
        contactPerson,
        dealName,
        salesRep,
        phase,
        amount,
        probability,
        nextActionDate,
        expectedCloseDate,
        memo,
        updatedAt: getNowIso(),
      }
      state.deals.unshift(newDeal)
      await persistState()
      resetDealForm()
      renderAll()
      switchTab("list")
      showToast(`新規商談「${companyName}｜${dealName}」を登録しました。`)
    })

    document.getElementById("deal-reset-btn").addEventListener("click", () => {
      if (state.editingDealId) {
        const ok = window.confirm("編集内容を破棄して新規登録モードに戻りますか？")
        if (!ok) return
      }
      resetDealForm()
    })

    document.getElementById("deal-cancel-edit-btn").addEventListener("click", () => {
      resetDealForm()
    })

    // Phase master CRUD
    document.getElementById("phase-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest('[data-action="edit-phase"]')
      if (editBtn) {
        startEditPhase(editBtn.dataset.id)
        return
      }
      const deleteBtn = e.target.closest('[data-action="delete-phase"]')
      if (deleteBtn) {
        if (state.phases.length <= 1) {
          showToast("フェーズは最低1件以上必要です。")
          return
        }
        const phase = state.phases.find((p) => p.id === deleteBtn.dataset.id)
        if (!phase) return
        const usedCount = state.deals.filter((d) => d.phase === phase.name).length
        const msg =
          usedCount > 0
            ? `フェーズ「${phase.name}」を削除しますか？（現在 ${usedCount}件の商談が設定されています。該当商談のフェーズ表示はそのまま残ります）`
            : `フェーズ「${phase.name}」をマスタから削除しますか？`
        if (!window.confirm(msg)) return
        state.phases = state.phases.filter((p) => p.id !== phase.id)
        if (state.editingPhaseId === phase.id) {
          resetPhaseForm()
        }
        await persistState()
        renderAll()
        showToast(`フェーズ「${phase.name}」を削除しました。`)
      }
    })

    document.getElementById("phase-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("phase-name").value.trim()
      const kind = document.getElementById("phase-kind").value
      const defaultProb = Math.min(
        100,
        Math.max(0, Number(document.getElementById("phase-default-prob").value) || 0),
      )
      const colorKey = document.getElementById("phase-color").value
      if (!name) {
        showToast("フェーズ名を入力してください。")
        return
      }

      const duplicate = state.phases.find((p) => p.name === name && p.id !== state.editingPhaseId)
      if (duplicate) {
        showToast("同じ名前のフェーズがすでに存在します。")
        return
      }

      if (state.editingPhaseId) {
        const target = state.phases.find((p) => p.id === state.editingPhaseId)
        if (target) {
          const oldName = target.name
          target.name = name
          target.kind = kind
          target.defaultProb = defaultProb
          target.colorKey = colorKey
          if (oldName !== name) {
            state.deals.forEach((d) => {
              if (d.phase === oldName) d.phase = name
            })
            if (state.filters.phase === oldName) {
              state.filters.phase = name
            }
          }
          await persistState()
          resetPhaseForm()
          renderAll()
          showToast(`フェーズ「${name}」を更新しました。`)
          return
        }
      }

      state.phases.push({
        id: generateId("PH", state.phases),
        name,
        kind,
        defaultProb,
        colorKey,
      })
      await persistState()
      resetPhaseForm()
      renderAll()
      showToast(`フェーズ「${name}」を追加しました。`)
    })

    document.getElementById("phase-reset-btn").addEventListener("click", resetPhaseForm)
    document.getElementById("phase-cancel-edit-btn").addEventListener("click", resetPhaseForm)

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
        const ok = window.confirm(`担当営業「${rep.name}」をマスタから削除しますか？`)
        if (!ok) return
        state.reps = state.reps.filter((r) => r.id !== rep.id)
        if (state.editingRepId === rep.id) {
          resetRepForm()
        }
        await persistState()
        renderAll()
        showToast(`担当営業「${rep.name}」を削除しました。`)
      }
    })

    document.getElementById("rep-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("rep-name").value.trim()
      const role = document.getElementById("rep-role").value.trim()
      const monthlyTarget = Math.max(0, Number(document.getElementById("rep-target").value) || 0)
      if (!name) {
        showToast("氏名を入力してください。")
        return
      }

      const duplicate = state.reps.find((r) => r.name === name && r.id !== state.editingRepId)
      if (duplicate) {
        showToast("同じ氏名の担当営業がすでに登録されています。")
        return
      }

      if (state.editingRepId) {
        const target = state.reps.find((r) => r.id === state.editingRepId)
        if (target) {
          const oldName = target.name
          target.name = name
          target.role = role
          target.monthlyTarget = monthlyTarget
          if (oldName !== name) {
            state.deals.forEach((d) => {
              if (d.salesRep === oldName) d.salesRep = name
            })
            if (state.filters.rep === oldName) {
              state.filters.rep = name
            }
          }
          await persistState()
          resetRepForm()
          renderAll()
          showToast(`担当営業「${name}」を更新しました。`)
          return
        }
      }

      state.reps.push({
        id: generateId("REP", state.reps),
        name,
        role,
        monthlyTarget,
      })
      await persistState()
      resetRepForm()
      renderAll()
      showToast(`担当営業「${name}」を追加しました。`)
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
    bindEvents()
    resetDealForm()
    renderAll()
    initFolderHandle()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
