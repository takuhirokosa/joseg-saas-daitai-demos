;(() => {
  "use strict"

  const STORAGE_KEY = "hubspot_daitai_state_v1"
  const FS_DB_NAME = "hubspot_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "saveDir"
  const FS_FILENAME = "hubspot-daitai-data.json"

  const CATEGORY_LABELS = {
    open: "商談中",
    won: "受注済",
    lost: "失注",
  }

  let state = null
  let activeTab = "list"
  let editingDealId = null
  let editingStageId = null
  let editingOwnerId = null
  let dealProbManuallyEdited = false

  const filters = {
    search: "",
    stageId: "all",
    ownerId: "all",
    sort: "closeDateAsc",
  }

  // File System Access API runtime state
  const fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    connected: false,
    needsReconnect: false,
    lastSavedAt: null,
  }

  let toastTimer = null

  /* ---------------------------------------------------------
   * Utilities
   * --------------------------------------------------------- */
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    const num = Number(amount) || 0
    return `¥${Math.round(num).toLocaleString("ja-JP")}`
  }

  function clampNumber(val, min, max, fallback = 0) {
    const n = Number(val)
    if (!Number.isFinite(n)) return fallback
    return Math.min(max, Math.max(min, n))
  }

  function formatDateYmd(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, "0")
    const d = String(date.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function getTodayYmd() {
    return formatDateYmd(new Date())
  }

  function getCurrentYearMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  }

  function getMonthDate(monthOffset, day) {
    const now = new Date()
    const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)
    const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
    target.setDate(Math.min(day, maxDay))
    return formatDateYmd(target)
  }

  function formatTimestamp(isoStr) {
    if (!isoStr) return "-"
    const d = new Date(isoStr)
    if (Number.isNaN(d.getTime())) return "-"
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const mm = String(d.getMinutes()).padStart(2, "0")
    return `${y}/${m}/${day} ${hh}:${mm}`
  }

  function generateId(prefix) {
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

  function hexToRgba(hex, alpha) {
    const cleaned = String(hex || "").replace("#", "")
    if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
      return `rgba(15, 118, 110, ${alpha})`
    }
    const r = parseInt(cleaned.slice(0, 2), 16)
    const g = parseInt(cleaned.slice(2, 4), 16)
    const b = parseInt(cleaned.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  /* ---------------------------------------------------------
   * Default Seed Data (6 stages, 3 sales reps, 6 B2B deals)
   * --------------------------------------------------------- */
  function createDefaultStages() {
    return [
      { id: "stg-1", name: "初回接触", defaultProbability: 10, color: "#64748b", category: "open" },
      {
        id: "stg-2",
        name: "ヒアリング",
        defaultProbability: 25,
        color: "#0284c7",
        category: "open",
      },
      {
        id: "stg-3",
        name: "提案・見積",
        defaultProbability: 50,
        color: "#0f766e",
        category: "open",
      },
      { id: "stg-4", name: "最終調整", defaultProbability: 80, color: "#d97706", category: "open" },
      { id: "stg-5", name: "受注", defaultProbability: 100, color: "#15803d", category: "won" },
      { id: "stg-6", name: "失注", defaultProbability: 0, color: "#b91c1c", category: "lost" },
    ]
  }

  function createDefaultOwners() {
    return [
      { id: "own-1", name: "佐藤 健一", area: "関東・中堅製造業" },
      { id: "own-2", name: "高橋 美咲", area: "SaaS・ITスタートアップ" },
      { id: "own-3", name: "鈴木 翔太", area: "西日本・小売/サービス業" },
    ]
  }

  function createSampleState() {
    const nowIso = new Date().toISOString()
    return {
      version: 1,
      stages: createDefaultStages(),
      owners: createDefaultOwners(),
      deals: [
        {
          id: "DEAL-101",
          title: "クラウド勤怠管理システム全社導入",
          company: "株式会社ミナト製作所",
          contactName: "山田 隆",
          contactInfo: "yamada@minato-mfg.co.jp / 03-5555-0101",
          stageId: "stg-4",
          amount: 2400000,
          probability: 80,
          closeDate: getMonthDate(0, 25),
          ownerId: "own-1",
          nextAction:
            "今週金曜14時に役員決裁前の最終見積すり合わせ。導入スケジュール案を送付済み。",
          updatedAt: nowIso,
        },
        {
          id: "DEAL-102",
          title: "営業支援CRMリプレイス＆データ移行",
          company: "朝日ロジスティクス株式会社",
          contactName: "中村 恵子",
          contactInfo: "k.nakamura@asahi-logi.jp / 06-6666-0202",
          stageId: "stg-3",
          amount: 1800000,
          probability: 50,
          closeDate: getMonthDate(0, 28),
          ownerId: "own-3",
          nextAction: "現行Excel顧客リストの移行工数見積を提示。来週火曜に現場デモ実施予定。",
          updatedAt: nowIso,
        },
        {
          id: "DEAL-103",
          title: "カスタマーサポートAIチャットボット構築",
          company: "株式会社ネクストブリッジ",
          contactName: "伊藤 悠真",
          contactInfo: "ito@nextbridge.co.jp / 03-5555-0303",
          stageId: "stg-2",
          amount: 1500000,
          probability: 25,
          closeDate: getMonthDate(1, 15),
          ownerId: "own-2",
          nextAction: "月間問い合わせ件数とFAQ資料の提供待ち。受領後にPoC提案書を作成。",
          updatedAt: nowIso,
        },
        {
          id: "DEAL-104",
          title: "受発注Webポータル刷新プロジェクト",
          company: "富士食品卸株式会社",
          contactName: "渡辺 誠",
          contactInfo: "watanabe@fuji-foods.co.jp / 052-777-0404",
          stageId: "stg-1",
          amount: 3200000,
          probability: 10,
          closeDate: getMonthDate(2, 20),
          ownerId: "own-1",
          nextAction: "展示会名刺交換からの初回オンライン面談を日程調整中（候補日3案送付済み）。",
          updatedAt: nowIso,
        },
        {
          id: "DEAL-105",
          title: "年間保守＆月次レポート自動化プラン",
          company: "株式会社グリーンテック",
          contactName: "小林 麻衣",
          contactInfo: "kobayashi@greentech-jp.com / 03-5555-0505",
          stageId: "stg-5",
          amount: 1200000,
          probability: 100,
          closeDate: getMonthDate(0, 10),
          ownerId: "own-2",
          nextAction: "電子契約締結完了。キックオフMTGの招待を送信し、請求書を発行予定。",
          updatedAt: nowIso,
        },
        {
          id: "DEAL-106",
          title: "多店舗在庫連携ツール導入相談",
          company: "関西リテールパートナーズ株式会社",
          contactName: "加藤 浩二",
          contactInfo: "kato@kansai-retail.jp / 06-6666-0606",
          stageId: "stg-6",
          amount: 950000,
          probability: 0,
          closeDate: getMonthDate(-1, 20),
          ownerId: "own-3",
          nextAction: "今期予算見送りにより失注。来期4月予算編成タイミング（2月頃）に再提案予定。",
          updatedAt: nowIso,
        },
      ],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return createSampleState()
    }

    const stages =
      Array.isArray(raw.stages) && raw.stages.length > 0
        ? raw.stages.map((s, idx) => ({
            id: String(s.id || `stg-${idx + 1}`),
            name: String(s.name || "未設定ステージ").trim() || "未設定ステージ",
            defaultProbability: clampNumber(s.defaultProbability, 0, 100, 30),
            color: /^#[0-9a-fA-F]{6}$/.test(String(s.color || "")) ? s.color : "#0f766e",
            category: ["open", "won", "lost"].includes(s.category) ? s.category : "open",
          }))
        : createDefaultStages()

    const owners = Array.isArray(raw.owners)
      ? raw.owners.map((o, idx) => ({
          id: String(o.id || `own-${idx + 1}`),
          name: String(o.name || "担当者").trim() || "担当者",
          area: String(o.area || "").trim(),
        }))
      : createDefaultOwners()

    const stageIds = new Set(stages.map((s) => s.id))
    const ownerIds = new Set(owners.map((o) => o.id))
    const fallbackStageId = stages[0].id

    const deals = Array.isArray(raw.deals)
      ? raw.deals.map((d, idx) => ({
          id: String(d.id || `DEAL-${idx + 1}`),
          title: String(d.title || "無題の商談").trim() || "無題の商談",
          company: String(d.company || "").trim(),
          contactName: String(d.contactName || "").trim(),
          contactInfo: String(d.contactInfo || "").trim(),
          stageId: stageIds.has(d.stageId) ? d.stageId : fallbackStageId,
          amount: Math.max(0, Number(d.amount) || 0),
          probability: clampNumber(d.probability, 0, 100, 0),
          closeDate: String(d.closeDate || "").trim(),
          ownerId: ownerIds.has(d.ownerId) ? d.ownerId : "",
          nextAction: String(d.nextAction || "").trim(),
          updatedAt: d.updatedAt || new Date().toISOString(),
        }))
      : []

    return {
      version: 1,
      stages,
      owners,
      deals,
    }
  }

  /* ---------------------------------------------------------
   * IndexedDB for File System Access API Directory Handle
   * --------------------------------------------------------- */
  function openFsDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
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

  async function saveHandleToIdb(handle) {
    try {
      const db = await openFsDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors in restricted environments
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openFsDb()
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearHandleFromIdb() {
    try {
      const db = await openFsDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore
    }
  }

  /* ---------------------------------------------------------
   * Storage Persistence (localStorage + File System Access API)
   * --------------------------------------------------------- */
  function loadStateFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createSampleState()
      return normalizeState(JSON.parse(raw))
    } catch {
      return createSampleState()
    }
  }

  async function writeStateToFolder() {
    if (!fsState.connected || !fsState.dirHandle) return
    try {
      const fileHandle = await fsState.dirHandle.getFileHandle(FS_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      const payload = JSON.stringify(
        {
          ...state,
          exportedAt: new Date().toISOString(),
        },
        null,
        2,
      )
      await writable.write(payload)
      await writable.close()
      fsState.lastSavedAt = new Date().toISOString()
      renderStorageBar()
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
      renderStorageBar()
      renderDataTabStatus()
      showToast("フォルダ自動保存に失敗しました。再接続してください（ブラウザ内保存は完了）。")
    }
  }

  async function readStateFromFolder() {
    if (!fsState.dirHandle) return null
    try {
      const fileHandle = await fsState.dirHandle.getFileHandle(FS_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ内保存（localStorage）の容量上限に達しました。")
    }
    if (fsState.connected && fsState.dirHandle) {
      writeStateToFolder()
    }
  }

  async function initFolderConnection() {
    if (!fsState.supported) {
      renderStorageBar()
      renderDataTabStatus()
      return
    }
    const savedHandle = await loadHandleFromIdb()
    if (!savedHandle) {
      renderStorageBar()
      renderDataTabStatus()
      return
    }
    fsState.dirHandle = savedHandle
    try {
      const perm = await savedHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsState.connected = true
        fsState.needsReconnect = false
      } else {
        fsState.connected = false
        fsState.needsReconnect = true
      }
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
    }
    renderStorageBar()
    renderDataTabStatus()
  }

  async function connectFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に非対応です（ブラウザ内保存をご利用ください）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsState.dirHandle = handle
      fsState.connected = true
      fsState.needsReconnect = false
      await saveHandleToIdb(handle)

      const existing = await readStateFromFolder()
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダ内に既存の「${FS_FILENAME}」が見つかりました。\nフォルダ内のデータを読み込みますか？\n（「キャンセル」を選ぶと現在の画面データでフォルダ側を上書き保存します）`,
        )
        if (shouldLoad) {
          state = existing
          resetAllEditStates()
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
          renderAll()
          showToast(`フォルダ「${handle.name}」からデータを読み込みました。`)
          return
        }
      }

      await writeStateToFolder()
      renderStorageBar()
      renderDataTabStatus()
      showToast(`フォルダ「${handle.name}」への自動保存を開始しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!fsState.dirHandle) return
    try {
      const perm = await fsState.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsState.connected = true
        fsState.needsReconnect = false
        await writeStateToFolder()
        renderStorageBar()
        renderDataTabStatus()
        showToast(`フォルダ「${fsState.dirHandle.name}」に再接続しました。`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function loadFromConnectedFolder() {
    if (!fsState.connected || !fsState.dirHandle) {
      showToast("先に保存フォルダへ接続してください。")
      return
    }
    const loaded = await readStateFromFolder()
    if (!loaded) {
      showToast(`フォルダ内に ${FS_FILENAME} が見つかりませんでした。`)
      return
    }
    if (
      !window.confirm(
        `フォルダ内の ${FS_FILENAME} で現在のデータを上書き復元しますか？（商談 ${loaded.deals.length}件）`,
      )
    ) {
      return
    }
    state = loaded
    resetAllEditStates()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    renderAll()
    showToast("フォルダからデータを読み込みました。")
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "PCフォルダ自動保存の連携を解除しますか？（保存済みファイルは削除されません）",
      )
    ) {
      return
    }
    fsState.dirHandle = null
    fsState.connected = false
    fsState.needsReconnect = false
    fsState.lastSavedAt = null
    await clearHandleFromIdb()
    renderStorageBar()
    renderDataTabStatus()
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存は継続されます）。")
  }

  /* ---------------------------------------------------------
   * Helpers for Lookup & Calculations
   * --------------------------------------------------------- */
  function getStageById(stageId) {
    return state.stages.find((s) => s.id === stageId) || null
  }

  function getOwnerById(ownerId) {
    return state.owners.find((o) => o.id === ownerId) || null
  }

  function getNextOpenOrWonStage(currentStageId) {
    const idx = state.stages.findIndex((s) => s.id === currentStageId)
    if (idx === -1) return null
    const current = state.stages[idx]
    if (current.category !== "open") return null
    for (let i = idx + 1; i < state.stages.length; i += 1) {
      if (state.stages[i].category === "open" || state.stages[i].category === "won") {
        return state.stages[i]
      }
    }
    return null
  }

  function resetAllEditStates() {
    editingDealId = null
    editingStageId = null
    editingOwnerId = null
    dealProbManuallyEdited = false
    filters.search = ""
    filters.stageId = "all"
    filters.ownerId = "all"
  }

  /* ---------------------------------------------------------
   * Rendering: Storage Bar & Data Tab
   * --------------------------------------------------------- */
  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return

    bar.classList.remove("is-connected", "is-reconnect")

    let statusHtml = ""
    let actionsHtml = ""

    if (fsState.connected && fsState.dirHandle) {
      bar.classList.add("is-connected")
      const savedText = fsState.lastSavedAt
        ? `（最終自動保存: ${formatTimestamp(fsState.lastSavedAt)}）`
        : ""
      statusHtml = `<strong>📁 PCフォルダ自動保存中：</strong> ${escapeHtml(fsState.dirHandle.name)} / ${FS_FILENAME}${savedText}`
      actionsHtml = `
        <button type="button" class="btn btn-sm" data-storage-action="go-data">データ管理</button>
      `
    } else if (fsState.needsReconnect && fsState.dirHandle) {
      bar.classList.add("is-reconnect")
      statusHtml = `<strong>⚠️ フォルダ再接続が必要です：</strong> 前回の保存先「${escapeHtml(fsState.dirHandle.name)}」（現在はブラウザ内保存のみ）`
      actionsHtml = `
        <button type="button" class="btn btn-warning btn-sm" data-storage-action="reconnect">再接続する</button>
        <button type="button" class="btn btn-sm" data-storage-action="go-data">データ管理</button>
      `
    } else if (fsState.supported) {
      statusHtml = `<strong>💾 保存先：</strong> ブラウザ内（localStorage）に自動保存中 — PCフォルダ自動保存も設定できます`
      actionsHtml = `
        <button type="button" class="btn btn-secondary btn-sm" data-storage-action="connect">PCフォルダ自動保存を設定</button>
      `
    } else {
      statusHtml = `<strong>💾 保存先：</strong> ブラウザ内（localStorage）に自動保存中（定期的なJSONバックアップ推奨）`
      actionsHtml = `
        <button type="button" class="btn btn-sm" data-storage-action="go-data">バックアップ</button>
      `
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status-text">${statusHtml}</div>
        <div class="storage-actions">${actionsHtml}</div>
      </div>
    `
  }

  function renderDataTabStatus() {
    const detail = document.getElementById("fs-status-detail")
    const btnConnect = document.getElementById("btn-fs-connect")
    const btnReconnect = document.getElementById("btn-fs-reconnect")
    const btnLoad = document.getElementById("btn-fs-load")
    const btnDisconnect = document.getElementById("btn-fs-disconnect")

    if (!detail || !btnConnect) return

    if (!fsState.supported) {
      detail.innerHTML =
        "現在ご利用のブラウザは File System Access API（PCフォルダ自動保存）に非対応のため、<strong>ブラウザ内保存（localStorage）</strong>で動作しています。データ保護には下の「JSONバックアップを保存」をご利用ください。"
      btnConnect.classList.add("hidden")
      btnReconnect.classList.add("hidden")
      btnLoad.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
      return
    }

    btnConnect.classList.remove("hidden")

    if (fsState.connected && fsState.dirHandle) {
      detail.innerHTML = `接続中フォルダ：<strong>${escapeHtml(fsState.dirHandle.name)}</strong>（ファイル名: <code>${FS_FILENAME}</code>）。変更のたびに自動で上書き保存されます。`
      btnConnect.textContent = "別のフォルダに変更"
      btnReconnect.classList.add("hidden")
      btnLoad.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (fsState.needsReconnect && fsState.dirHandle) {
      detail.innerHTML = `前回のフォルダ「<strong>${escapeHtml(fsState.dirHandle.name)}</strong>」への権限確認が必要です。「フォルダへ再接続」を押すと自動保存が再開されます。`
      btnConnect.textContent = "別のフォルダを選択"
      btnReconnect.classList.remove("hidden")
      btnLoad.classList.add("hidden")
      btnDisconnect.classList.remove("hidden")
    } else {
      detail.innerHTML = `対応ブラウザ（PC版Chrome / Edge等）では、指定フォルダ内の <code>${FS_FILENAME}</code> へ変更のたびに自動保存できます。未設定時はブラウザ内保存（localStorage）に自動保存されます。`
      btnConnect.textContent = "保存フォルダを選択"
      btnReconnect.classList.add("hidden")
      btnLoad.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
    }
  }

  /* ---------------------------------------------------------
   * Rendering: Tab 1 (KPI, Filters, Deal List)
   * --------------------------------------------------------- */
  function renderKpis() {
    const container = document.getElementById("kpi-grid")
    if (!container) return

    const currentYm = getCurrentYearMonth()
    let totalCount = state.deals.length
    let openCount = 0
    let openAmount = 0
    let weightedAmount = 0
    let wonCount = 0
    let wonAmount = 0
    let thisMonthCount = 0
    let thisMonthAmount = 0

    for (const deal of state.deals) {
      const stage = getStageById(deal.stageId)
      const category = stage ? stage.category : "open"
      const amt = Number(deal.amount) || 0
      const prob = clampNumber(deal.probability, 0, 100, 0)

      if (category === "open") {
        openCount += 1
        openAmount += amt
        weightedAmount += (amt * prob) / 100
      } else if (category === "won") {
        wonCount += 1
        wonAmount += amt
      }

      if (deal.closeDate && deal.closeDate.startsWith(currentYm) && category !== "lost") {
        thisMonthCount += 1
        thisMonthAmount += amt
      }
    }

    container.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">総商談数</div>
        <div class="kpi-value">${totalCount}件</div>
        <div class="kpi-sub">商談中 ${openCount}件 / 受注 ${wonCount}件</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">商談中金額合計</div>
        <div class="kpi-value is-primary">${formatYen(openAmount)}</div>
        <div class="kpi-sub">加重見込額 ${formatYen(weightedAmount)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">受注済金額</div>
        <div class="kpi-value is-success">${formatYen(wonAmount)}</div>
        <div class="kpi-sub">受注案件 ${wonCount}件</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">今月クローズ予定</div>
        <div class="kpi-value is-warning">${thisMonthCount}件</div>
        <div class="kpi-sub">対象金額 ${formatYen(thisMonthAmount)}</div>
      </div>
    `
  }

  function renderFilterControls() {
    const searchInput = document.getElementById("filter-search")
    const stageSelect = document.getElementById("filter-stage")
    const ownerSelect = document.getElementById("filter-owner")
    const sortSelect = document.getElementById("filter-sort")
    const chipsContainer = document.getElementById("stage-chips")

    if (searchInput && searchInput.value !== filters.search) {
      searchInput.value = filters.search
    }

    if (stageSelect) {
      const stageExists =
        filters.stageId === "all" || state.stages.some((s) => s.id === filters.stageId)
      if (!stageExists) filters.stageId = "all"

      stageSelect.innerHTML = [
        `<option value="all">すべてのステージ</option>`,
        ...state.stages.map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（${s.defaultProbability}%）</option>`,
        ),
      ].join("")
      stageSelect.value = filters.stageId
    }

    if (ownerSelect) {
      const ownerExists =
        filters.ownerId === "all" ||
        filters.ownerId === "unassigned" ||
        state.owners.some((o) => o.id === filters.ownerId)
      if (!ownerExists) filters.ownerId = "all"

      ownerSelect.innerHTML = [
        `<option value="all">すべての営業担当</option>`,
        ...state.owners.map(
          (o) => `<option value="${escapeHtml(o.id)}">${escapeHtml(o.name)}</option>`,
        ),
        `<option value="unassigned">未割当</option>`,
      ].join("")
      ownerSelect.value = filters.ownerId
    }

    if (sortSelect) {
      sortSelect.value = filters.sort
    }

    if (chipsContainer) {
      const counts = new Map()
      for (const d of state.deals) {
        counts.set(d.stageId, (counts.get(d.stageId) || 0) + 1)
      }

      const chipsHtml = [
        `<button type="button" class="chip-btn ${filters.stageId === "all" ? "active" : ""}" data-chip-stage="all">すべて (${state.deals.length})</button>`,
        ...state.stages.map((s) => {
          const cnt = counts.get(s.id) || 0
          const activeClass = filters.stageId === s.id ? "active" : ""
          return `
            <button type="button" class="chip-btn ${activeClass}" data-chip-stage="${escapeHtml(s.id)}">
              <span class="chip-dot" style="background:${escapeHtml(s.color)}"></span>
              ${escapeHtml(s.name)} (${cnt})
            </button>
          `
        }),
      ].join("")

      chipsContainer.innerHTML = chipsHtml
    }
  }

  function getFilteredDeals() {
    const q = filters.search.trim().toLowerCase()

    const filtered = state.deals.filter((deal) => {
      if (filters.stageId !== "all" && deal.stageId !== filters.stageId) {
        return false
      }
      if (filters.ownerId === "unassigned") {
        if (deal.ownerId) return false
      } else if (filters.ownerId !== "all" && deal.ownerId !== filters.ownerId) {
        return false
      }
      if (q) {
        const stage = getStageById(deal.stageId)
        const owner = getOwnerById(deal.ownerId)
        const haystack = [
          deal.id,
          deal.title,
          deal.company,
          deal.contactName,
          deal.contactInfo,
          deal.nextAction,
          stage ? stage.name : "",
          owner ? owner.name : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    filtered.sort((a, b) => {
      if (filters.sort === "amountDesc") {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0)
      }
      if (filters.sort === "probabilityDesc") {
        return (Number(b.probability) || 0) - (Number(a.probability) || 0)
      }
      if (filters.sort === "updatedDesc") {
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
      }
      // closeDateAsc (empty dates last)
      const da = a.closeDate || "9999-12-31"
      const db = b.closeDate || "9999-12-31"
      return da.localeCompare(db)
    })

    return filtered
  }

  function renderDealList() {
    const listEl = document.getElementById("deal-list")
    const countEl = document.getElementById("list-count-text")
    if (!listEl) return

    const deals = getFilteredDeals()
    const today = getTodayYmd()

    if (countEl) {
      countEl.textContent = `表示中：${deals.length}件 / 全${state.deals.length}件`
    }

    if (state.deals.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p><strong>登録されている商談はまだありません（0件）。</strong></p>
          <p>新しい商談を登録するか、デモ用のサンプル商談を再投入して動作を試せます。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" data-empty-action="new-deal">
              ＋ 新規商談を登録する
            </button>
            <button type="button" class="btn btn-warning" data-empty-action="reseed">
              サンプルデータを再投入
            </button>
          </div>
        </div>
      `
      return
    }

    if (deals.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>現在の検索・絞り込み条件に一致する商談はありません。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary" data-empty-action="reset-filters">
              絞り込みを解除する
            </button>
          </div>
        </div>
      `
      return
    }

    listEl.innerHTML = deals
      .map((deal) => {
        const stage = getStageById(deal.stageId)
        const owner = getOwnerById(deal.ownerId)
        const stageName = stage ? stage.name : "未設定"
        const stageColor = stage ? stage.color : "#64748b"
        const stageCategory = stage ? stage.category : "open"
        const ownerName = owner ? owner.name : "未割当"
        const weighted = Math.round(
          ((Number(deal.amount) || 0) * (Number(deal.probability) || 0)) / 100,
        )
        const isOverdue = stageCategory === "open" && deal.closeDate && deal.closeDate < today
        const nextStage = getNextOpenOrWonStage(deal.stageId)

        const stageOptionsHtml = state.stages
          .map(
            (s) =>
              `<option value="${escapeHtml(s.id)}" ${s.id === deal.stageId ? "selected" : ""}>${escapeHtml(s.name)} (${s.defaultProbability}%)</option>`,
          )
          .join("")

        const advanceBtnHtml = nextStage
          ? `<button type="button" class="btn btn-secondary btn-sm" data-deal-action="advance" data-deal-id="${escapeHtml(deal.id)}">次へ進む → ${escapeHtml(nextStage.name)}</button>`
          : ""

        const contactLine = [deal.contactName, deal.contactInfo].filter(Boolean).join(" / ")

        return `
          <article class="record-card" style="border-left-color: ${escapeHtml(stageColor)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(deal.id)}</div>
                <h3 class="record-title">${escapeHtml(deal.title)}</h3>
                <div class="record-company">${escapeHtml(deal.company || "会社名未設定")}</div>
              </div>
              <div class="record-badges">
                <span class="badge" style="background: ${hexToRgba(stageColor, 0.14)}; color: ${escapeHtml(stageColor)}; border-color: ${hexToRgba(stageColor, 0.3)}">
                  ${escapeHtml(stageName)}
                </span>
                <span class="badge badge-prob">確度 ${clampNumber(deal.probability, 0, 100, 0)}%</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">予定金額</span>
                <span class="meta-value">${formatYen(deal.amount)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">加重見込額</span>
                <span class="meta-value">${formatYen(weighted)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">クローズ予定日</span>
                <span class="meta-value ${isOverdue ? "is-overdue" : ""}">
                  ${escapeHtml(deal.closeDate || "未設定")}${isOverdue ? "（期限超過）" : ""}
                </span>
              </div>
              <div class="meta-item">
                <span class="meta-label">営業担当</span>
                <span class="meta-value">${escapeHtml(ownerName)}</span>
              </div>
            </div>

            ${
              contactLine
                ? `<div class="record-contact-line">担当者・連絡先：${escapeHtml(contactLine)}</div>`
                : ""
            }

            ${
              deal.nextAction
                ? `<div class="record-memo"><strong>次回アクション・メモ：</strong>\n${escapeHtml(deal.nextAction)}</div>`
                : ""
            }

            <div class="record-footer">
              <div class="quick-status-wrap">
                <select
                  class="quick-status-select"
                  aria-label="${escapeHtml(deal.title)}のステージ変更"
                  data-deal-stage-select="${escapeHtml(deal.id)}"
                >
                  ${stageOptionsHtml}
                </select>
                ${advanceBtnHtml}
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-sm"
                  data-deal-action="edit"
                  data-deal-id="${escapeHtml(deal.id)}"
                >
                  ✏️ 全項目編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-deal-action="delete"
                  data-deal-id="${escapeHtml(deal.id)}"
                >
                  🗑️ 削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  /* ---------------------------------------------------------
   * Rendering: Tab 2 (Deal Form)
   * --------------------------------------------------------- */
  function populateDealFormDropdowns(selectedStageId, selectedOwnerId) {
    const stageSelect = document.getElementById("deal-stage")
    const ownerSelect = document.getElementById("deal-owner")

    if (stageSelect) {
      stageSelect.innerHTML = state.stages
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（デフォルト確度 ${s.defaultProbability}%）</option>`,
        )
        .join("")
      if (selectedStageId && state.stages.some((s) => s.id === selectedStageId)) {
        stageSelect.value = selectedStageId
      } else if (state.stages.length > 0) {
        stageSelect.value = state.stages[0].id
      }
    }

    if (ownerSelect) {
      ownerSelect.innerHTML = [
        `<option value="">未割当</option>`,
        ...state.owners.map(
          (o) =>
            `<option value="${escapeHtml(o.id)}">${escapeHtml(o.name)}${o.area ? `（${escapeHtml(o.area)}）` : ""}</option>`,
        ),
      ].join("")
      if (selectedOwnerId && state.owners.some((o) => o.id === selectedOwnerId)) {
        ownerSelect.value = selectedOwnerId
      } else {
        ownerSelect.value = ""
      }
    }
  }

  function renderDealForm() {
    const heading = document.getElementById("form-heading")
    const submitBtn = document.getElementById("btn-deal-submit")
    const banner = document.getElementById("deal-edit-banner")
    const bannerText = document.getElementById("deal-edit-banner-text")

    const deal = editingDealId ? state.deals.find((d) => d.id === editingDealId) : null
    if (editingDealId && !deal) {
      editingDealId = null
    }

    if (deal) {
      heading.textContent = "商談情報を編集"
      submitBtn.textContent = "変更を保存する"
      banner.classList.remove("hidden")
      bannerText.textContent = `編集中：${deal.id}「${deal.title}」`
      populateDealFormDropdowns(deal.stageId, deal.ownerId)

      document.getElementById("deal-title").value = deal.title
      document.getElementById("deal-company").value = deal.company
      document.getElementById("deal-contact").value = deal.contactName
      document.getElementById("deal-contact-info").value = deal.contactInfo
      document.getElementById("deal-amount").value = deal.amount
      document.getElementById("deal-probability").value = deal.probability
      document.getElementById("deal-close-date").value = deal.closeDate
      document.getElementById("deal-next-action").value = deal.nextAction
      dealProbManuallyEdited = true
    } else {
      heading.textContent = "新規商談を登録"
      submitBtn.textContent = "商談を登録する"
      banner.classList.add("hidden")
      const firstStage = state.stages[0] || null
      const firstOwner = state.owners[0] || null
      populateDealFormDropdowns(firstStage ? firstStage.id : "", firstOwner ? firstOwner.id : "")

      document.getElementById("deal-title").value = ""
      document.getElementById("deal-company").value = ""
      document.getElementById("deal-contact").value = ""
      document.getElementById("deal-contact-info").value = ""
      document.getElementById("deal-amount").value = ""
      document.getElementById("deal-probability").value = firstStage
        ? firstStage.defaultProbability
        : 10
      document.getElementById("deal-close-date").value = getMonthDate(0, 28)
      document.getElementById("deal-next-action").value = ""
      dealProbManuallyEdited = false
    }
  }

  /* ---------------------------------------------------------
   * Rendering: Tab 3 (Master Management)
   * --------------------------------------------------------- */
  function renderStageMaster() {
    const listEl = document.getElementById("stage-master-list")
    const banner = document.getElementById("stage-edit-banner")
    const bannerText = document.getElementById("stage-edit-banner-text")
    const submitBtn = document.getElementById("btn-stage-submit")

    if (!listEl) return

    const usageMap = new Map()
    for (const d of state.deals) {
      usageMap.set(d.stageId, (usageMap.get(d.stageId) || 0) + 1)
    }

    listEl.innerHTML = state.stages
      .map((s) => {
        const cnt = usageMap.get(s.id) || 0
        const catClass =
          s.category === "won"
            ? "badge-category-won"
            : s.category === "lost"
              ? "badge-category-lost"
              : "badge-category-open"
        const catLabel = CATEGORY_LABELS[s.category] || "商談中"

        return `
          <div class="master-item">
            <div class="master-info">
              <span class="master-swatch" style="background: ${escapeHtml(s.color)}"></span>
              <div>
                <div class="master-name">${escapeHtml(s.name)}</div>
                <div class="master-desc">
                  デフォルト確度 ${s.defaultProbability}% ・ 商談 ${cnt}件
                </div>
              </div>
              <span class="badge ${catClass}">${catLabel}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-stage-action="edit" data-stage-id="${escapeHtml(s.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-stage-action="delete" data-stage-id="${escapeHtml(s.id)}">削除</button>
            </div>
          </div>
        `
      })
      .join("")

    const editingStage = editingStageId ? state.stages.find((s) => s.id === editingStageId) : null
    if (editingStageId && !editingStage) {
      editingStageId = null
    }

    if (editingStage) {
      banner.classList.remove("hidden")
      bannerText.textContent = `ステージ編集中：「${editingStage.name}」`
      submitBtn.textContent = "ステージを更新"
      document.getElementById("stage-name").value = editingStage.name
      document.getElementById("stage-prob").value = editingStage.defaultProbability
      document.getElementById("stage-category").value = editingStage.category
      document.getElementById("stage-color").value = editingStage.color
    } else {
      banner.classList.add("hidden")
      submitBtn.textContent = "ステージを追加"
      document.getElementById("stage-name").value = ""
      document.getElementById("stage-prob").value = 30
      document.getElementById("stage-category").value = "open"
      document.getElementById("stage-color").value = "#0f766e"
    }
  }

  function renderOwnerMaster() {
    const listEl = document.getElementById("owner-master-list")
    const banner = document.getElementById("owner-edit-banner")
    const bannerText = document.getElementById("owner-edit-banner-text")
    const submitBtn = document.getElementById("btn-owner-submit")

    if (!listEl) return

    const usageMap = new Map()
    for (const d of state.deals) {
      if (d.ownerId) {
        usageMap.set(d.ownerId, (usageMap.get(d.ownerId) || 0) + 1)
      }
    }

    if (state.owners.length === 0) {
      listEl.innerHTML = `<div class="empty-state"><p>営業担当が登録されていません。下のフォームから追加してください。</p></div>`
    } else {
      listEl.innerHTML = state.owners
        .map((o) => {
          const cnt = usageMap.get(o.id) || 0
          return `
            <div class="master-item">
              <div class="master-info">
                <div>
                  <div class="master-name">${escapeHtml(o.name)}</div>
                  <div class="master-desc">
                    ${escapeHtml(o.area || "担当領域未設定")} ・ 担当商談 ${cnt}件
                  </div>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-owner-action="edit" data-owner-id="${escapeHtml(o.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-owner-action="delete" data-owner-id="${escapeHtml(o.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }

    const editingOwner = editingOwnerId ? state.owners.find((o) => o.id === editingOwnerId) : null
    if (editingOwnerId && !editingOwner) {
      editingOwnerId = null
    }

    if (editingOwner) {
      banner.classList.remove("hidden")
      bannerText.textContent = `営業担当編集中：「${editingOwner.name}」`
      submitBtn.textContent = "営業担当を更新"
      document.getElementById("owner-name").value = editingOwner.name
      document.getElementById("owner-area").value = editingOwner.area
    } else {
      banner.classList.add("hidden")
      submitBtn.textContent = "営業担当を追加"
      document.getElementById("owner-name").value = ""
      document.getElementById("owner-area").value = ""
    }
  }

  /* ---------------------------------------------------------
   * Tab Switching & Full Render
   * --------------------------------------------------------- */
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })

    if (tabName === "list") {
      renderKpis()
      renderFilterControls()
      renderDealList()
    } else if (tabName === "form") {
      renderDealForm()
    } else if (tabName === "master") {
      renderStageMaster()
      renderOwnerMaster()
    } else if (tabName === "data") {
      renderDataTabStatus()
    }
  }

  function renderAll() {
    renderStorageBar()
    renderKpis()
    renderFilterControls()
    renderDealList()
    renderDealForm()
    renderStageMaster()
    renderOwnerMaster()
    renderDataTabStatus()
  }

  /* ---------------------------------------------------------
   * Actions: Deals CRUD
   * --------------------------------------------------------- */
  function handleDealSubmit(event) {
    event.preventDefault()

    const title = document.getElementById("deal-title").value.trim()
    const company = document.getElementById("deal-company").value.trim()
    const contactName = document.getElementById("deal-contact").value.trim()
    const contactInfo = document.getElementById("deal-contact-info").value.trim()
    const stageId = document.getElementById("deal-stage").value
    const ownerId = document.getElementById("deal-owner").value
    const amount = Math.max(0, Number(document.getElementById("deal-amount").value) || 0)
    const probability = clampNumber(document.getElementById("deal-probability").value, 0, 100, 0)
    const closeDate = document.getElementById("deal-close-date").value
    const nextAction = document.getElementById("deal-next-action").value.trim()

    if (!title) {
      showToast("商談名を入力してください。")
      document.getElementById("deal-title").focus()
      return
    }
    if (!company) {
      showToast("会社名を入力してください。")
      document.getElementById("deal-company").focus()
      return
    }
    if (!stageId || !getStageById(stageId)) {
      showToast("商談ステージを選択してください。")
      return
    }

    const nowIso = new Date().toISOString()

    if (editingDealId) {
      const idx = state.deals.findIndex((d) => d.id === editingDealId)
      if (idx !== -1) {
        state.deals[idx] = {
          ...state.deals[idx],
          title,
          company,
          contactName,
          contactInfo,
          stageId,
          ownerId,
          amount,
          probability,
          closeDate,
          nextAction,
          updatedAt: nowIso,
        }
      }
      editingDealId = null
      saveState()
      showToast(`商談「${title}」を更新しました。`)
    } else {
      const nextNum = state.deals.length + 101
      let newId = `DEAL-${nextNum}`
      while (state.deals.some((d) => d.id === newId)) {
        newId = generateId("DEAL").toUpperCase()
      }
      state.deals.unshift({
        id: newId,
        title,
        company,
        contactName,
        contactInfo,
        stageId,
        ownerId,
        amount,
        probability,
        closeDate,
        nextAction,
        updatedAt: nowIso,
      })
      saveState()
      showToast(`新規商談「${title}」を登録しました。`)
    }

    renderAll()
    switchTab("list")
  }

  function startEditDeal(dealId) {
    const deal = state.deals.find((d) => d.id === dealId)
    if (!deal) return
    editingDealId = deal.id
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function deleteDeal(dealId) {
    const deal = state.deals.find((d) => d.id === dealId)
    if (!deal) return
    if (
      !window.confirm(
        `商談「${deal.title}」（${deal.company}）を削除しますか？\nこの操作は取り消せません。`,
      )
    ) {
      return
    }
    state.deals = state.deals.filter((d) => d.id !== dealId)
    if (editingDealId === dealId) {
      editingDealId = null
    }
    saveState()
    renderAll()
    showToast(`商談「${deal.title}」を削除しました。`)
  }

  function updateDealStage(dealId, newStageId) {
    const deal = state.deals.find((d) => d.id === dealId)
    const stage = getStageById(newStageId)
    if (!deal || !stage) return

    deal.stageId = stage.id
    deal.probability = stage.defaultProbability
    deal.updatedAt = new Date().toISOString()

    saveState()
    renderKpis()
    renderFilterControls()
    renderDealList()
    showToast(
      `「${deal.title}」を「${stage.name}」（確度${stage.defaultProbability}%）へ更新しました。`,
    )
  }

  function advanceDealStage(dealId) {
    const deal = state.deals.find((d) => d.id === dealId)
    if (!deal) return
    const nextStage = getNextOpenOrWonStage(deal.stageId)
    if (!nextStage) return
    updateDealStage(dealId, nextStage.id)
  }

  /* ---------------------------------------------------------
   * Actions: Stage Master CRUD
   * --------------------------------------------------------- */
  function handleStageSubmit(event) {
    event.preventDefault()
    const name = document.getElementById("stage-name").value.trim()
    const defaultProbability = clampNumber(document.getElementById("stage-prob").value, 0, 100, 30)
    const category = document.getElementById("stage-category").value
    const color = document.getElementById("stage-color").value || "#0f766e"

    if (!name) {
      showToast("ステージ名を入力してください。")
      document.getElementById("stage-name").focus()
      return
    }

    if (editingStageId) {
      const target = state.stages.find((s) => s.id === editingStageId)
      if (target) {
        target.name = name
        target.defaultProbability = defaultProbability
        target.category = ["open", "won", "lost"].includes(category) ? category : "open"
        target.color = color
      }
      editingStageId = null
      saveState()
      renderAll()
      showToast(`ステージ「${name}」を更新しました。`)
    } else {
      state.stages.push({
        id: generateId("stg"),
        name,
        defaultProbability,
        category: ["open", "won", "lost"].includes(category) ? category : "open",
        color,
      })
      saveState()
      renderAll()
      showToast(`ステージ「${name}」を追加しました。`)
    }
  }

  function deleteStage(stageId) {
    if (state.stages.length <= 1) {
      showToast("商談ステージは最低1件必要なため削除できません。")
      return
    }
    const target = state.stages.find((s) => s.id === stageId)
    if (!target) return

    const affectedCount = state.deals.filter((d) => d.stageId === stageId).length
    const remainingFirst = state.stages.find((s) => s.id !== stageId)
    const msg =
      affectedCount > 0
        ? `ステージ「${target.name}」を削除しますか？\nこのステージを使用中の商談 ${affectedCount}件は「${remainingFirst.name}」へ自動で移動されます。`
        : `ステージ「${target.name}」を削除しますか？`

    if (!window.confirm(msg)) return

    state.stages = state.stages.filter((s) => s.id !== stageId)
    if (affectedCount > 0 && remainingFirst) {
      state.deals.forEach((d) => {
        if (d.stageId === stageId) {
          d.stageId = remainingFirst.id
        }
      })
    }
    if (editingStageId === stageId) {
      editingStageId = null
    }
    if (filters.stageId === stageId) {
      filters.stageId = "all"
    }
    saveState()
    renderAll()
    showToast(`ステージ「${target.name}」を削除しました。`)
  }

  /* ---------------------------------------------------------
   * Actions: Owner Master CRUD
   * --------------------------------------------------------- */
  function handleOwnerSubmit(event) {
    event.preventDefault()
    const name = document.getElementById("owner-name").value.trim()
    const area = document.getElementById("owner-area").value.trim()

    if (!name) {
      showToast("営業担当の氏名を入力してください。")
      document.getElementById("owner-name").focus()
      return
    }

    if (editingOwnerId) {
      const target = state.owners.find((o) => o.id === editingOwnerId)
      if (target) {
        target.name = name
        target.area = area
      }
      editingOwnerId = null
      saveState()
      renderAll()
      showToast(`営業担当「${name}」を更新しました。`)
    } else {
      state.owners.push({
        id: generateId("own"),
        name,
        area,
      })
      saveState()
      renderAll()
      showToast(`営業担当「${name}」を追加しました。`)
    }
  }

  function deleteOwner(ownerId) {
    const target = state.owners.find((o) => o.id === ownerId)
    if (!target) return

    const affectedCount = state.deals.filter((d) => d.ownerId === ownerId).length
    const msg =
      affectedCount > 0
        ? `営業担当「${target.name}」を削除しますか？\n担当中の商談 ${affectedCount}件は「未割当」になります。`
        : `営業担当「${target.name}」を削除しますか？`

    if (!window.confirm(msg)) return

    state.owners = state.owners.filter((o) => o.id !== ownerId)
    if (affectedCount > 0) {
      state.deals.forEach((d) => {
        if (d.ownerId === ownerId) {
          d.ownerId = ""
        }
      })
    }
    if (editingOwnerId === ownerId) {
      editingOwnerId = null
    }
    if (filters.ownerId === ownerId) {
      filters.ownerId = "all"
    }
    saveState()
    renderAll()
    showToast(`営業担当「${target.name}」を削除しました。`)
  }

  /* ---------------------------------------------------------
   * Actions: Data Export / Import / Reseed / Reset
   * --------------------------------------------------------- */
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

  function escapeCsvCell(value) {
    const str = String(value ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function exportCsv() {
    const headers = [
      "商談ID",
      "商談名",
      "会社名",
      "担当者氏名",
      "メール・電話",
      "商談ステージ",
      "予定金額",
      "受注確度(%)",
      "加重見込額",
      "クローズ予定日",
      "営業担当",
      "次回アクション・メモ",
      "最終更新日時",
    ]

    const rows = state.deals.map((d) => {
      const stage = getStageById(d.stageId)
      const owner = getOwnerById(d.ownerId)
      const weighted = Math.round(((Number(d.amount) || 0) * (Number(d.probability) || 0)) / 100)
      return [
        d.id,
        d.title,
        d.company,
        d.contactName,
        d.contactInfo,
        stage ? stage.name : "",
        Number(d.amount) || 0,
        clampNumber(d.probability, 0, 100, 0),
        weighted,
        d.closeDate,
        owner ? owner.name : "未割当",
        d.nextAction,
        formatTimestamp(d.updatedAt),
      ]
        .map(escapeCsvCell)
        .join(",")
    })

    const csvText = `\uFEFF${[headers.map(escapeCsvCell).join(","), ...rows].join("\r\n")}`
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `hubspot-daitai-deals-${getTodayYmd()}.csv`)
    showToast(`商談 ${state.deals.length}件をCSV（UTF-8 BOM付）で書き出しました。`)
  }

  function exportJson() {
    const payload = JSON.stringify(
      {
        ...state,
        exportedAt: new Date().toISOString(),
      },
      null,
      2,
    )
    const blob = new Blob([payload], { type: "application/json;charset=utf-8;" })
    downloadBlob(blob, `hubspot-daitai-backup-${getTodayYmd()}.json`)
    showToast("JSONバックアップファイルを書き出しました。")
  }

  function handleImportJson(event) {
    const input = event.target
    const file = input.files && input.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.deals)) {
          showToast("無効なJSONバックアップ形式です。")
          input.value = ""
          return
        }
        const normalized = normalizeState(parsed)
        if (
          !window.confirm(
            `選択したJSONファイルで現在のデータを上書き復元しますか？\n（商談 ${normalized.deals.length}件・ステージ ${normalized.stages.length}件・営業担当 ${normalized.owners.length}件）`,
          )
        ) {
          input.value = ""
          return
        }
        state = normalized
        resetAllEditStates()
        saveState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました。")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました。ファイル形式を確認してください。")
      } finally {
        input.value = ""
      }
    }
    reader.readAsText(file, "utf-8")
  }

  function reseedSampleData() {
    if (
      !window.confirm(
        "現在のデータを破棄して、初期サンプルデータ（商談6件・ステージ6件・営業担当3名）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSampleState()
    resetAllEditStates()
    saveState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  function resetAllDataToZero() {
    if (
      !window.confirm(
        "登録されているすべての商談データを削除し、0件に初期化しますか？\n（ステージ設定と営業担当マスタは残ります。この操作は取り消せません）",
      )
    ) {
      return
    }
    state.deals = []
    editingDealId = null
    filters.search = ""
    filters.stageId = "all"
    filters.ownerId = "all"
    saveState()
    renderAll()
    showToast("すべての商談データを0件に初期化しました。")
  }

  /* ---------------------------------------------------------
   * Event Listeners
   * --------------------------------------------------------- */
  function bindEvents() {
    // Header quick new deal button
    document.getElementById("btn-header-new").addEventListener("click", () => {
      editingDealId = null
      switchTab("form")
      window.scrollTo({ top: 0, behavior: "smooth" })
    })

    // Storage bar actions
    document.getElementById("storage-bar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-storage-action]")
      if (!btn) return
      const action = btn.dataset.storageAction
      if (action === "connect") connectFolder()
      if (action === "reconnect") reconnectFolder()
      if (action === "go-data") switchTab("data")
    })

    // Tab navigation
    document.getElementById("tab-nav").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn")
      if (!btn || !btn.dataset.tab) return
      switchTab(btn.dataset.tab)
    })

    // Filters
    document.getElementById("filter-search").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderDealList()
    })

    document.getElementById("filter-stage").addEventListener("change", (e) => {
      filters.stageId = e.target.value
      renderFilterControls()
      renderDealList()
    })

    document.getElementById("filter-owner").addEventListener("change", (e) => {
      filters.ownerId = e.target.value
      renderDealList()
    })

    document.getElementById("filter-sort").addEventListener("change", (e) => {
      filters.sort = e.target.value
      renderDealList()
    })

    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.search = ""
      filters.stageId = "all"
      filters.ownerId = "all"
      filters.sort = "closeDateAsc"
      renderFilterControls()
      renderDealList()
      showToast("検索・絞り込みを解除しました。")
    })

    document.getElementById("stage-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-stage]")
      if (!btn) return
      filters.stageId = btn.dataset.chipStage
      renderFilterControls()
      renderDealList()
    })

    // Deal list actions (delegated)
    const dealListEl = document.getElementById("deal-list")
    dealListEl.addEventListener("click", (e) => {
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const act = emptyBtn.dataset.emptyAction
        if (act === "new-deal") {
          editingDealId = null
          switchTab("form")
        } else if (act === "reseed") {
          reseedSampleData()
        } else if (act === "reset-filters") {
          filters.search = ""
          filters.stageId = "all"
          filters.ownerId = "all"
          renderFilterControls()
          renderDealList()
        }
        return
      }

      const actionBtn = e.target.closest("[data-deal-action]")
      if (!actionBtn) return
      const { dealAction, dealId } = actionBtn.dataset
      if (dealAction === "advance") advanceDealStage(dealId)
      if (dealAction === "edit") startEditDeal(dealId)
      if (dealAction === "delete") deleteDeal(dealId)
    })

    dealListEl.addEventListener("change", (e) => {
      const select = e.target.closest("[data-deal-stage-select]")
      if (!select) return
      updateDealStage(select.dataset.dealStageSelect, select.value)
    })

    // Deal form events
    document.getElementById("deal-form").addEventListener("submit", handleDealSubmit)

    document.getElementById("deal-stage").addEventListener("change", (e) => {
      const stage = getStageById(e.target.value)
      if (stage && !dealProbManuallyEdited) {
        document.getElementById("deal-probability").value = stage.defaultProbability
      }
    })

    document.getElementById("deal-probability").addEventListener("input", () => {
      dealProbManuallyEdited = true
    })

    document.getElementById("btn-cancel-deal-edit").addEventListener("click", () => {
      editingDealId = null
      renderDealForm()
      showToast("新規登録モードに戻りました。")
    })

    document.getElementById("btn-deal-reset").addEventListener("click", () => {
      editingDealId = null
      renderDealForm()
      showToast("入力内容をクリアしました。")
    })

    // Stage master events
    document.getElementById("stage-form").addEventListener("submit", handleStageSubmit)

    document.getElementById("btn-cancel-stage-edit").addEventListener("click", () => {
      editingStageId = null
      renderStageMaster()
    })

    document.getElementById("stage-master-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-stage-action]")
      if (!btn) return
      const { stageAction, stageId } = btn.dataset
      if (stageAction === "edit") {
        editingStageId = stageId
        renderStageMaster()
        document.getElementById("stage-name").focus()
      } else if (stageAction === "delete") {
        deleteStage(stageId)
      }
    })

    // Owner master events
    document.getElementById("owner-form").addEventListener("submit", handleOwnerSubmit)

    document.getElementById("btn-cancel-owner-edit").addEventListener("click", () => {
      editingOwnerId = null
      renderOwnerMaster()
    })

    document.getElementById("owner-master-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-owner-action]")
      if (!btn) return
      const { ownerAction, ownerId } = btn.dataset
      if (ownerAction === "edit") {
        editingOwnerId = ownerId
        renderOwnerMaster()
        document.getElementById("owner-name").focus()
      } else if (ownerAction === "delete") {
        deleteOwner(ownerId)
      }
    })

    // Data tab events
    document.getElementById("btn-fs-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-fs-reconnect").addEventListener("click", reconnectFolder)
    document.getElementById("btn-fs-load").addEventListener("click", loadFromConnectedFolder)
    document.getElementById("btn-fs-disconnect").addEventListener("click", disconnectFolder)
    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJson)
    document.getElementById("input-import-json").addEventListener("change", handleImportJson)
    document.getElementById("btn-reseed-sample").addEventListener("click", reseedSampleData)
    document.getElementById("btn-reset-all").addEventListener("click", resetAllDataToZero)
  }

  /* ---------------------------------------------------------
   * Bootstrap
   * --------------------------------------------------------- */
  function init() {
    state = loadStateFromLocalStorage()
    bindEvents()
    renderAll()
    initFolderConnection()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
