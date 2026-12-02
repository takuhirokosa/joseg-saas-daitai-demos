;(() => {
  "use strict"

  const STORAGE_KEY = "jobcan_kintai_daitai_v1"
  const IDB_NAME = "jobcan_kintai_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const DATA_FILENAME = "jobcan-kintai-data.json"
  const PAID_LEAVE_NAME = "有給"

  const EMPLOYMENT_TYPES = ["正社員", "パート・アルバイト", "契約社員", "業務委託"]
  const STATUS_OPTIONS = ["確定", "勤務中", "シフト予定"]
  const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"]

  const supportsFS =
    typeof window !== "undefined" && typeof window.showDirectoryPicker === "function"

  /* ---------------- Utilities ---------------- */

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDateYMD(dateObj) {
    const y = dateObj.getFullYear()
    const m = pad2(dateObj.getMonth() + 1)
    const d = pad2(dateObj.getDate())
    return `${y}-${m}-${d}`
  }

  function getTodayYMD() {
    return formatDateYMD(new Date())
  }

  function getRelativeDateYMD(offsetDays) {
    const d = new Date()
    d.setDate(d.getDate() + offsetDays)
    return formatDateYMD(d)
  }

  function getCurrentTimeHHMM() {
    const now = new Date()
    return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`
  }

  function getCurrentTimeHHMMSS() {
    const now = new Date()
    return `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`
  }

  function formatDateWithWeekday(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd || "-"
    const [y, m, d] = ymd.split("-").map(Number)
    const dt = new Date(y, m - 1, d)
    return `${ymd} (${WEEKDAYS_JA[dt.getDay()]})`
  }

  function parseTimeToMinutes(hhmm) {
    if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null
    const [h, m] = hhmm.split(":").map(Number)
    if (Number.isNaN(h) || Number.isNaN(m)) return null
    return h * 60 + m
  }

  function formatMinutesToHoursText(minutes) {
    const safe = Math.max(0, Math.round(minutes || 0))
    const hours = (safe / 60).toFixed(1)
    return `${hours}h`
  }

  function formatMinutesToJpDuration(minutes) {
    const safe = Math.max(0, Math.round(minutes || 0))
    const h = Math.floor(safe / 60)
    const m = safe % 60
    if (h === 0) return `${m}分`
    if (m === 0) return `${h}時間`
    return `${h}時間${m}分`
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    clearTimeout(showToast._timer)
    showToast._timer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  /* ---------------- Seed Data ---------------- */

  function createSeedState() {
    return {
      version: 1,
      staff: [
        {
          id: "st-sato",
          name: "佐藤 健太",
          employmentType: "正社員",
          scheduledHours: 8,
        },
        {
          id: "st-suzuki",
          name: "鈴木 美咲",
          employmentType: "パート・アルバイト",
          scheduledHours: 6,
        },
        {
          id: "st-takahashi",
          name: "高橋 翔太",
          employmentType: "契約社員",
          scheduledHours: 8,
        },
      ],
      shiftPatterns: [
        {
          id: "sp-early",
          name: "早番",
          startTime: "08:00",
          endTime: "17:00",
          breakMinutes: 60,
        },
        {
          id: "sp-normal",
          name: "通常",
          startTime: "09:00",
          endTime: "18:00",
          breakMinutes: 60,
        },
        {
          id: "sp-late",
          name: "遅番",
          startTime: "12:00",
          endTime: "21:00",
          breakMinutes: 60,
        },
        {
          id: "sp-holiday",
          name: "休日出勤",
          startTime: "09:00",
          endTime: "17:00",
          breakMinutes: 60,
        },
      ],
      records: [
        {
          id: "rec-1",
          staffId: "st-sato",
          staffNameSnapshot: "佐藤 健太",
          date: getRelativeDateYMD(-5),
          shiftType: "通常",
          clockIn: "09:00",
          clockOut: "19:00",
          breakMinutes: 60,
          status: "確定",
          memo: "月次棚卸・来月シフト調整対応",
        },
        {
          id: "rec-2",
          staffId: "st-suzuki",
          staffNameSnapshot: "鈴木 美咲",
          date: getRelativeDateYMD(-4),
          shiftType: "早番",
          clockIn: "08:00",
          clockOut: "14:45",
          breakMinutes: 45,
          status: "確定",
          memo: "開店準備・レジ立ち上げ担当",
        },
        {
          id: "rec-3",
          staffId: "st-takahashi",
          staffNameSnapshot: "高橋 翔太",
          date: getRelativeDateYMD(-3),
          shiftType: "遅番",
          clockIn: "12:00",
          clockOut: "21:30",
          breakMinutes: 60,
          status: "確定",
          memo: "閉店締め作業・発注確認（残業30分）",
        },
        {
          id: "rec-4",
          staffId: "st-sato",
          staffNameSnapshot: "佐藤 健太",
          date: getRelativeDateYMD(-2),
          shiftType: "休日出勤",
          clockIn: "09:00",
          clockOut: "18:30",
          breakMinutes: 60,
          status: "確定",
          memo: "週末イベント応援出勤（振替休日は翌週予定）",
        },
        {
          id: "rec-5",
          staffId: "st-suzuki",
          staffNameSnapshot: "鈴木 美咲",
          date: getRelativeDateYMD(-1),
          shiftType: PAID_LEAVE_NAME,
          clockIn: "",
          clockOut: "",
          breakMinutes: 0,
          status: "確定",
          memo: "年次有給休暇（事前申請済）",
        },
        {
          id: "rec-6",
          staffId: "st-takahashi",
          staffNameSnapshot: "高橋 翔太",
          date: getTodayYMD(),
          shiftType: "早番",
          clockIn: "08:00",
          clockOut: "",
          breakMinutes: 60,
          status: "勤務中",
          memo: "朝礼・店舗オープン担当（退勤打刻待ち）",
        },
      ],
    }
  }

  /* ---------------- App State ---------------- */

  let state = createSeedState()

  const ui = {
    activeTab: "list",
    punchStaffId: "",
    punchShiftType: "通常",
    filters: {
      query: "",
      staffId: "",
      shiftType: "",
      month: "",
    },
    editingRecordId: null,
    editingStaffId: null,
    editingShiftId: null,
  }

  const fsState = {
    dirHandle: null,
    connected: false,
    needsReconnect: false,
    folderName: "",
    lastSavedAt: "",
  }

  /* ---------------- IndexedDB for DirectoryHandle ---------------- */

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        resolve(null)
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
    try {
      const db = await openIdb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors in restricted environments
    }
  }

  async function loadDirHandleFromIdb() {
    try {
      const db = await openIdb()
      if (!db) return null
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearDirHandleFromIdb() {
    try {
      const db = await openIdb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore
    }
  }

  /* ---------------- Persistence ---------------- */

  function normalizeState(raw) {
    const safe = raw && typeof raw === "object" ? raw : {}
    return {
      version: 1,
      staff: Array.isArray(safe.staff)
        ? safe.staff.map((s) => ({
            id: String(s.id || generateId("st")),
            name: String(s.name || "名称未設定"),
            employmentType: String(s.employmentType || "正社員"),
            scheduledHours: Number.isFinite(Number(s.scheduledHours))
              ? Math.max(0.5, Number(s.scheduledHours))
              : 8,
          }))
        : [],
      shiftPatterns: Array.isArray(safe.shiftPatterns)
        ? safe.shiftPatterns.map((p) => ({
            id: String(p.id || generateId("sp")),
            name: String(p.name || "シフト"),
            startTime: String(p.startTime || "09:00"),
            endTime: String(p.endTime || "18:00"),
            breakMinutes: Number.isFinite(Number(p.breakMinutes))
              ? Math.max(0, Number(p.breakMinutes))
              : 60,
          }))
        : [],
      records: Array.isArray(safe.records)
        ? safe.records.map((r) => ({
            id: String(r.id || generateId("rec")),
            staffId: String(r.staffId || ""),
            staffNameSnapshot: String(r.staffNameSnapshot || ""),
            date: String(r.date || getTodayYMD()),
            shiftType: String(r.shiftType || "通常"),
            clockIn: String(r.clockIn || ""),
            clockOut: String(r.clockOut || ""),
            breakMinutes: Number.isFinite(Number(r.breakMinutes))
              ? Math.max(0, Number(r.breakMinutes))
              : 0,
            status: STATUS_OPTIONS.includes(r.status) ? r.status : "確定",
            memo: String(r.memo || ""),
          }))
        : [],
    }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        state = createSeedState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        return
      }
      state = normalizeState(JSON.parse(raw))
    } catch {
      state = createSeedState()
    }
  }

  async function writeToConnectedFolder() {
    if (!fsState.connected || !fsState.dirHandle) return
    try {
      const fileHandle = await fsState.dirHandle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      fsState.lastSavedAt = getCurrentTimeHHMMSS()
      renderStorageBar()
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
      renderStorageBar()
      showToast("PCフォルダへの自動保存に失敗しました。再接続してください。")
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ保存領域（localStorage）への書き込みに失敗しました。")
    }
    if (fsState.connected && fsState.dirHandle) {
      writeToConnectedFolder()
    }
  }

  async function connectFolder() {
    if (!supportsFS) {
      showToast("このブラウザはPCフォルダ自動保存に未対応です（ブラウザ内保存で動作します）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsState.dirHandle = handle
      fsState.folderName = handle.name || "選択フォルダ"
      fsState.connected = true
      fsState.needsReconnect = false
      await saveDirHandleToIdb(handle)

      // Check if existing file is in the folder
      try {
        const existingFile = await handle.getFileHandle(DATA_FILENAME, { create: false })
        const file = await existingFile.getFile()
        const text = await file.text()
        const parsed = JSON.parse(text)
        if (
          parsed &&
          Array.isArray(parsed.records) &&
          window.confirm(
            `選択したフォルダに既存の「${DATA_FILENAME}」が見つかりました。フォルダ内のデータを読み込みますか？（「キャンセル」を押すと現在の画面データでフォルダへ上書き保存します）`,
          )
        ) {
          state = normalizeState(parsed)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
          syncSelectionsAfterMutation()
          renderAll()
        }
      } catch {
        // File does not exist yet; will be created below
      }

      await writeToConnectedFolder()
      renderStorageBar()
      if (ui.activeTab === "data") renderDataPanel()
      showToast(`PCフォルダ「${fsState.folderName}」と連携しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携を完了できませんでした。")
    }
  }

  async function reconnectFolder() {
    if (!fsState.dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsState.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsState.connected = true
        fsState.needsReconnect = false
        await writeToConnectedFolder()
        renderStorageBar()
        if (ui.activeTab === "data") renderDataPanel()
        showToast(`PCフォルダ「${fsState.folderName}」へ再接続しました。`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      showToast("フォルダの再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "PCフォルダ自動保存の連携を解除しますか？（フォルダ内のファイル自体は削除されません）",
      )
    ) {
      return
    }
    fsState.dirHandle = null
    fsState.connected = false
    fsState.needsReconnect = false
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    await clearDirHandleFromIdb()
    renderStorageBar()
    if (ui.activeTab === "data") renderDataPanel()
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存に切替）。")
  }

  async function initFolderHandle() {
    if (!supportsFS) return
    const savedHandle = await loadDirHandleFromIdb()
    if (!savedHandle) return
    fsState.dirHandle = savedHandle
    fsState.folderName = savedHandle.name || "選択フォルダ"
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
  }

  /* ---------------- Domain Helpers ---------------- */

  function getStaffById(staffId) {
    return state.staff.find((s) => s.id === staffId) || null
  }

  function getStaffDisplayName(rec) {
    const found = getStaffById(rec.staffId)
    return found ? found.name : rec.staffNameSnapshot || "（削除済スタッフ）"
  }

  function getStaffEmploymentType(rec) {
    const found = getStaffById(rec.staffId)
    return found ? found.employmentType : "-"
  }

  function getStaffScheduledHours(staffId) {
    const found = getStaffById(staffId)
    return found ? Number(found.scheduledHours) || 8 : 8
  }

  function calculateAttendance(rec) {
    const scheduledHours = getStaffScheduledHours(rec.staffId)
    const scheduledMinutes = Math.round(scheduledHours * 60)

    if (rec.shiftType === PAID_LEAVE_NAME && (!rec.clockIn || !rec.clockOut)) {
      return {
        workMinutes: 0,
        overtimeMinutes: 0,
        isPaidLeave: true,
        isInProgress: false,
        scheduledHours,
      }
    }

    const inMin = parseTimeToMinutes(rec.clockIn)
    const outMin = parseTimeToMinutes(rec.clockOut)

    if (inMin !== null && outMin === null) {
      return {
        workMinutes: 0,
        overtimeMinutes: 0,
        isPaidLeave: false,
        isInProgress: true,
        scheduledHours,
      }
    }

    if (inMin === null || outMin === null) {
      return {
        workMinutes: 0,
        overtimeMinutes: 0,
        isPaidLeave: rec.shiftType === PAID_LEAVE_NAME,
        isInProgress: false,
        scheduledHours,
      }
    }

    let adjustedOut = outMin
    if (adjustedOut < inMin) {
      adjustedOut += 24 * 60
    }
    const gross = adjustedOut - inMin
    const brk = Math.max(0, Number(rec.breakMinutes) || 0)
    const workMinutes = Math.max(0, gross - brk)
    const overtimeMinutes = Math.max(0, workMinutes - scheduledMinutes)

    return {
      workMinutes,
      overtimeMinutes,
      isPaidLeave: false,
      isInProgress: false,
      scheduledHours,
    }
  }

  function getShiftBadgeClass(shiftType) {
    if (shiftType === "早番") return "badge-shift-early"
    if (shiftType === "通常") return "badge-shift-normal"
    if (shiftType === "遅番") return "badge-shift-late"
    if (shiftType === PAID_LEAVE_NAME) return "badge-shift-paid"
    if (shiftType === "休日出勤") return "badge-shift-holiday"
    return "badge-shift-custom"
  }

  function getStatusBadgeClass(status) {
    if (status === "確定") return "badge-status-confirmed"
    if (status === "勤務中") return "badge-status-working"
    return "badge-status-planned"
  }

  function getAllShiftOptionsForSelect() {
    const names = state.shiftPatterns.map((p) => p.name)
    if (!names.includes(PAID_LEAVE_NAME)) {
      names.push(PAID_LEAVE_NAME)
    }
    return names
  }

  function getFilteredRecords() {
    const q = ui.filters.query.trim().toLowerCase()
    return state.records
      .filter((rec) => {
        if (ui.filters.staffId && rec.staffId !== ui.filters.staffId) return false
        if (ui.filters.shiftType && rec.shiftType !== ui.filters.shiftType) return false
        if (ui.filters.month && !rec.date.startsWith(ui.filters.month)) return false
        if (q) {
          const staffName = getStaffDisplayName(rec).toLowerCase()
          const haystack =
            `${staffName} ${rec.date} ${rec.shiftType} ${rec.status} ${rec.memo}`.toLowerCase()
          if (!haystack.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date)
        return (b.clockIn || "").localeCompare(a.clockIn || "")
      })
  }

  function syncSelectionsAfterMutation() {
    if (ui.punchStaffId && !getStaffById(ui.punchStaffId)) {
      ui.punchStaffId = state.staff[0] ? state.staff[0].id : ""
    } else if (!ui.punchStaffId && state.staff[0]) {
      ui.punchStaffId = state.staff[0].id
    }

    const availableShifts = getAllShiftOptionsForSelect()
    if (ui.punchShiftType && !availableShifts.includes(ui.punchShiftType)) {
      ui.punchShiftType = state.shiftPatterns[0] ? state.shiftPatterns[0].name : PAID_LEAVE_NAME
    }

    if (ui.filters.staffId && !getStaffById(ui.filters.staffId)) {
      ui.filters.staffId = ""
    }
    if (
      ui.filters.shiftType &&
      !availableShifts.includes(ui.filters.shiftType) &&
      !state.records.some((r) => r.shiftType === ui.filters.shiftType)
    ) {
      ui.filters.shiftType = ""
    }
    if (ui.editingRecordId && !state.records.some((r) => r.id === ui.editingRecordId)) {
      ui.editingRecordId = null
    }
    if (ui.editingStaffId && !getStaffById(ui.editingStaffId)) {
      ui.editingStaffId = null
    }
    if (ui.editingShiftId && !state.shiftPatterns.some((p) => p.id === ui.editingShiftId)) {
      ui.editingShiftId = null
    }
  }

  /* ---------------- Render: Storage Bar & Tabs ---------------- */

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return

    bar.classList.remove("is-connected", "is-reconnect")

    let statusText = ""
    let actionsHtml = ""

    if (fsState.connected) {
      bar.classList.add("is-connected")
      const savedNote = fsState.lastSavedAt ? `（最終保存 ${fsState.lastSavedAt}）` : ""
      statusText = `✅ PCフォルダ自動保存中：${escapeHtml(fsState.folderName)} / ${DATA_FILENAME} ${escapeHtml(savedNote)}`
      actionsHtml = `
        <button type="button" class="btn btn-sm" data-fs-action="disconnect">連携解除</button>
      `
    } else if (fsState.needsReconnect) {
      bar.classList.add("is-reconnect")
      statusText = `⚠️ PCフォルダ「${escapeHtml(fsState.folderName)}」への再接続が必要です（現在はブラウザ内保存）`
      actionsHtml = `
        <button type="button" class="btn btn-sm btn-warning" data-fs-action="reconnect">🔄 フォルダへ再接続</button>
        <button type="button" class="btn btn-sm" data-fs-action="disconnect">解除</button>
      `
    } else if (supportsFS) {
      statusText =
        "💾 保存先：ブラウザ内（localStorage）｜PCフォルダを選ぶと自動バックアップできます"
      actionsHtml = `
        <button type="button" class="btn btn-sm btn-secondary" data-fs-action="connect">📂 PCフォルダ自動保存を設定</button>
      `
    } else {
      statusText =
        "💾 保存先：ブラウザ内（localStorage）｜JSONバックアップは「保存・CSV出力」タブから実行できます"
      actionsHtml = ""
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status-text">${statusText}</div>
        ${actionsHtml ? `<div class="storage-actions">${actionsHtml}</div>` : ""}
      </div>
    `
  }

  function switchTab(tabName) {
    ui.activeTab = tabName
    document.querySelectorAll("#tab-nav .tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
    renderActivePanel()
  }

  function renderActivePanel() {
    if (ui.activeTab === "list") renderListPanel()
    if (ui.activeTab === "form") renderFormPanel()
    if (ui.activeTab === "master") renderMasterPanel()
    if (ui.activeTab === "data") renderDataPanel()
  }

  function renderAll() {
    renderStorageBar()
    renderActivePanel()
  }

  /* ---------------- Render: Tab 1 (List + Quick Punch + KPI) ---------------- */

  function renderListPanel() {
    const panel = document.getElementById("panel-list")
    if (!panel) return

    const today = getTodayYMD()
    const punchStaffId = ui.punchStaffId || (state.staff[0] ? state.staff[0].id : "")
    ui.punchStaffId = punchStaffId

    const shiftOptionsForPunch = state.shiftPatterns.map((p) => p.name)
    if (shiftOptionsForPunch.length === 0) {
      shiftOptionsForPunch.push("通常")
    }
    if (!shiftOptionsForPunch.includes(ui.punchShiftType)) {
      ui.punchShiftType = shiftOptionsForPunch[0]
    }

    const todayOpenRecord = punchStaffId
      ? state.records.find(
          (r) => r.staffId === punchStaffId && r.date === today && r.clockIn && !r.clockOut,
        )
      : null
    const todayDoneRecord = punchStaffId
      ? state.records.find(
          (r) => r.staffId === punchStaffId && r.date === today && r.clockIn && r.clockOut,
        )
      : null

    let punchNote = ""
    if (state.staff.length === 0) {
      punchNote =
        "⚠️ スタッフが登録されていません。「スタッフ・シフトマスタ」タブでスタッフを追加してください。"
    } else if (todayOpenRecord) {
      punchNote = `🟡 本日（${today}）は ${escapeHtml(todayOpenRecord.clockIn)} に出勤打刻済み（勤務中）です。退勤時に「退勤打刻」を押してください。`
    } else if (todayDoneRecord) {
      punchNote = `✅ 本日（${today}）は ${escapeHtml(todayDoneRecord.clockIn)}〜${escapeHtml(todayDoneRecord.clockOut)} で退勤打刻済みです。`
    } else {
      punchNote = `🕒 本日（${today}）の打刻はまだありません。スタッフを選んでワンクリックで出勤打刻できます。`
    }

    // Distinct months for filter
    const monthSet = new Set([today.slice(0, 7)])
    state.records.forEach((r) => {
      if (r.date && r.date.length >= 7) monthSet.add(r.date.slice(0, 7))
    })
    const months = Array.from(monthSet).sort().reverse()

    // All shift types for filter
    const filterShiftSet = new Set(getAllShiftOptionsForSelect())
    state.records.forEach((r) => {
      if (r.shiftType) filterShiftSet.add(r.shiftType)
    })
    const filterShifts = Array.from(filterShiftSet)

    panel.innerHTML = `
      <div class="card punch-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">⏱️ ワンクリック出退勤打刻（クイック打刻）</h2>
            <p class="card-subtitle">スタッフを選んで「出勤打刻」「退勤打刻」を押すと、現在時刻で自動記録・実働計算されます。</p>
          </div>
        </div>
        <div class="punch-grid">
          <div class="field-group">
            <label class="field-label" for="punch-staff">打刻スタッフ</label>
            <select id="punch-staff" ${state.staff.length === 0 ? "disabled" : ""}>
              ${
                state.staff.length === 0
                  ? `<option value="">スタッフが未登録です</option>`
                  : state.staff
                      .map(
                        (s) =>
                          `<option value="${escapeHtml(s.id)}" ${s.id === punchStaffId ? "selected" : ""}>${escapeHtml(s.name)}（${escapeHtml(s.employmentType)}）</option>`,
                      )
                      .join("")
              }
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="punch-shift">シフトパターン（出勤時）</label>
            <select id="punch-shift" ${state.staff.length === 0 ? "disabled" : ""}>
              ${shiftOptionsForPunch
                .map(
                  (name) =>
                    `<option value="${escapeHtml(name)}" ${name === ui.punchShiftType ? "selected" : ""}>${escapeHtml(name)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="punch-buttons">
            <button type="button" id="btn-punch-in" class="btn btn-success" ${state.staff.length === 0 ? "disabled" : ""}>
              🟢 出勤打刻
            </button>
            <button type="button" id="btn-punch-out" class="btn btn-primary" ${state.staff.length === 0 ? "disabled" : ""}>
              🔴 退勤打刻
            </button>
          </div>
        </div>
        <div class="punch-status-note">${punchNote}</div>
      </div>

      <div id="kpi-container" class="kpi-grid"></div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">🔍 勤怠・シフト絞り込み</h2>
          <button type="button" class="btn btn-sm btn-primary" id="btn-go-new-record">
            ＋ 新規シフト・勤怠登録
          </button>
        </div>
        <div class="filter-grid">
          <div class="field-group">
            <label class="field-label" for="filter-query">キーワード検索</label>
            <input
              type="text"
              id="filter-query"
              placeholder="スタッフ名・備考・シフト名で検索..."
              value="${escapeHtml(ui.filters.query)}"
            />
          </div>
          <div class="field-group">
            <label class="field-label" for="filter-staff">スタッフ</label>
            <select id="filter-staff">
              <option value="">すべてのスタッフ</option>
              ${state.staff
                .map(
                  (s) =>
                    `<option value="${escapeHtml(s.id)}" ${s.id === ui.filters.staffId ? "selected" : ""}>${escapeHtml(s.name)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="filter-shift">シフト種別</label>
            <select id="filter-shift">
              <option value="">すべてのシフト</option>
              ${filterShifts
                .map(
                  (name) =>
                    `<option value="${escapeHtml(name)}" ${name === ui.filters.shiftType ? "selected" : ""}>${escapeHtml(name)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="filter-month">対象月</label>
            <select id="filter-month">
              <option value="">全期間</option>
              ${months
                .map(
                  (m) =>
                    `<option value="${escapeHtml(m)}" ${m === ui.filters.month ? "selected" : ""}>${escapeHtml(m)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <button type="button" class="btn" id="btn-reset-filters">条件クリア</button>
        </div>
      </div>

      <div id="record-list-container"></div>
    `

    renderListRecordsAndKpi()
  }

  function renderListRecordsAndKpi() {
    const kpiEl = document.getElementById("kpi-container")
    const listEl = document.getElementById("record-list-container")
    if (!kpiEl || !listEl) return

    const filtered = getFilteredRecords()

    let totalWorkMinutes = 0
    let totalOvertimeMinutes = 0
    let workDayCount = 0
    let confirmedCount = 0

    filtered.forEach((rec) => {
      const calc = calculateAttendance(rec)
      totalWorkMinutes += calc.workMinutes
      totalOvertimeMinutes += calc.overtimeMinutes
      if (rec.shiftType !== PAID_LEAVE_NAME && (rec.clockIn || rec.status === "確定")) {
        workDayCount += 1
      }
      if (rec.status === "確定") {
        confirmedCount += 1
      }
    })

    kpiEl.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">総勤務日数</div>
        <div class="kpi-value">${workDayCount}日</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">総実働時間</div>
        <div class="kpi-value is-primary">${formatMinutesToHoursText(totalWorkMinutes)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">残業合計</div>
        <div class="kpi-value ${totalOvertimeMinutes > 0 ? "is-warning" : ""}">${formatMinutesToHoursText(totalOvertimeMinutes)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">シフト確定件数</div>
        <div class="kpi-value is-success">${confirmedCount}件</div>
      </div>
    `

    const hasActiveFilter = Boolean(
      ui.filters.query || ui.filters.staffId || ui.filters.shiftType || ui.filters.month,
    )

    if (filtered.length === 0) {
      const emptyMsg =
        state.records.length === 0
          ? "勤怠・シフトデータが0件です。上のクイック打刻または「シフト・勤怠登録」から追加してください。"
          : "条件に一致する勤怠・シフト記録が見つかりませんでした。"
      listEl.innerHTML = `
        <div class="empty-state">
          <p>${escapeHtml(emptyMsg)}</p>
          <div class="btn-row" style="justify-content: center;">
            ${
              hasActiveFilter
                ? `<button type="button" class="btn btn-secondary" data-empty-action="clear-filters">絞り込み条件をクリア</button>`
                : ""
            }
            <button type="button" class="btn btn-primary" data-empty-action="go-form">＋ 新規シフト・勤怠登録</button>
            ${
              state.records.length === 0
                ? `<button type="button" class="btn" data-empty-action="reseed">🔄 サンプルデータを再投入</button>`
                : ""
            }
          </div>
        </div>
      `
      return
    }

    const cardsHtml = filtered
      .map((rec) => {
        const calc = calculateAttendance(rec)
        const staffName = getStaffDisplayName(rec)
        const empType = getStaffEmploymentType(rec)
        const cardModClass =
          rec.status === "勤務中"
            ? "is-working"
            : rec.shiftType === PAID_LEAVE_NAME
              ? "is-paid"
              : rec.shiftType === "休日出勤"
                ? "is-holiday"
                : ""

        let timeText = "-"
        if (rec.shiftType === PAID_LEAVE_NAME && !rec.clockIn && !rec.clockOut) {
          timeText = "終日（有給）"
        } else if (rec.clockIn && rec.clockOut) {
          timeText = `${rec.clockIn} 〜 ${rec.clockOut}`
        } else if (rec.clockIn && !rec.clockOut) {
          timeText = `${rec.clockIn} 〜 勤務中`
        } else {
          timeText = "未打刻"
        }

        const workDisplay = calc.isPaidLeave
          ? "0.0h（有給）"
          : calc.isInProgress
            ? "打刻中"
            : `${formatMinutesToHoursText(calc.workMinutes)} (${formatMinutesToJpDuration(calc.workMinutes)})`

        const overtimeDisplay =
          calc.isPaidLeave || calc.isInProgress
            ? "-"
            : `${formatMinutesToHoursText(calc.overtimeMinutes)}`

        return `
          <article class="record-card ${cardModClass}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-date">${escapeHtml(formatDateWithWeekday(rec.date))}</div>
                <h3 class="record-title">${escapeHtml(staffName)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${getShiftBadgeClass(rec.shiftType)}">${escapeHtml(rec.shiftType)}</span>
                <span class="badge ${getStatusBadgeClass(rec.status)}">${escapeHtml(rec.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">出勤 〜 退勤</span>
                <span class="meta-value">${escapeHtml(timeText)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">休憩</span>
                <span class="meta-value">${Number(rec.breakMinutes) || 0}分</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">実働時間（自動計算）</span>
                <span class="meta-value">${escapeHtml(workDisplay)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">残業（所定${calc.scheduledHours}h超）</span>
                <span class="meta-value ${calc.overtimeMinutes > 0 ? "is-overtime" : ""}">${escapeHtml(overtimeDisplay)}</span>
              </div>
            </div>

            ${rec.memo ? `<div class="record-memo">${escapeHtml(rec.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="record-subinfo">雇用形態：${escapeHtml(empType)}</div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm btn-secondary" data-record-action="edit" data-id="${escapeHtml(rec.id)}">
                  ✏️ 編集
                </button>
                <button type="button" class="btn btn-sm btn-danger" data-record-action="delete" data-id="${escapeHtml(rec.id)}">
                  🗑️ 削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")

    listEl.innerHTML = `
      <div class="list-summary-bar">
        <span>表示中：<strong>${filtered.length}件</strong>（全${state.records.length}件）</span>
        <span>※ 残業はスタッフマスタの所定労働時間を超過した実働分を簡易自動計算しています</span>
      </div>
      <div class="record-list">${cardsHtml}</div>
    `
  }

  /* ---------------- Quick Punch Handlers ---------------- */

  function handlePunchIn() {
    if (state.staff.length === 0) {
      showToast("先に「スタッフ・シフトマスタ」でスタッフを登録してください。")
      return
    }
    const staffId = ui.punchStaffId || state.staff[0].id
    const staff = getStaffById(staffId)
    if (!staff) return

    const today = getTodayYMD()
    const existingOpen = state.records.find(
      (r) => r.staffId === staffId && r.date === today && r.clockIn && !r.clockOut,
    )
    if (existingOpen) {
      showToast(`${staff.name}さんは本日すでに出勤打刻済み（${existingOpen.clockIn}〜）です。`)
      return
    }

    const pattern = state.shiftPatterns.find((p) => p.name === ui.punchShiftType)
    const nowTime = getCurrentTimeHHMM()

    const newRec = {
      id: generateId("rec"),
      staffId: staff.id,
      staffNameSnapshot: staff.name,
      date: today,
      shiftType: ui.punchShiftType || "通常",
      clockIn: nowTime,
      clockOut: "",
      breakMinutes: pattern ? pattern.breakMinutes : 60,
      status: "勤務中",
      memo: "クイック打刻（出勤）",
    }

    state.records.unshift(newRec)
    saveState()
    renderListPanel()
    showToast(`${staff.name}さんの出勤打刻（${nowTime}）を記録しました。`)
  }

  function handlePunchOut() {
    if (state.staff.length === 0) {
      showToast("先に「スタッフ・シフトマスタ」でスタッフを登録してください。")
      return
    }
    const staffId = ui.punchStaffId || state.staff[0].id
    const staff = getStaffById(staffId)
    if (!staff) return

    const today = getTodayYMD()
    const openRec = state.records.find(
      (r) => r.staffId === staffId && r.date === today && r.clockIn && !r.clockOut,
    )
    if (!openRec) {
      showToast(
        `${staff.name}さんの本日の出勤打刻（勤務中）が見つかりません。先に出勤打刻を行ってください。`,
      )
      return
    }

    const nowTime = getCurrentTimeHHMM()
    openRec.clockOut = nowTime
    openRec.status = "確定"
    const calc = calculateAttendance(openRec)

    saveState()
    renderListPanel()
    showToast(
      `${staff.name}さんの退勤打刻（${nowTime}）を確定しました（実働 ${formatMinutesToHoursText(calc.workMinutes)}）。`,
    )
  }

  /* ---------------- Render: Tab 2 (Full Create/Edit Form) ---------------- */

  function renderFormPanel() {
    const panel = document.getElementById("panel-form")
    if (!panel) return

    const editingRec = ui.editingRecordId
      ? state.records.find((r) => r.id === ui.editingRecordId) || null
      : null

    if (ui.editingRecordId && !editingRec) {
      ui.editingRecordId = null
    }

    const defaultPattern =
      state.shiftPatterns.find((p) => p.name === "通常") || state.shiftPatterns[0] || null

    const formValues = editingRec
      ? { ...editingRec }
      : {
          staffId: state.staff[0] ? state.staff[0].id : "",
          date: getTodayYMD(),
          shiftType: defaultPattern ? defaultPattern.name : PAID_LEAVE_NAME,
          clockIn: defaultPattern ? defaultPattern.startTime : "09:00",
          clockOut: defaultPattern ? defaultPattern.endTime : "18:00",
          breakMinutes: defaultPattern ? defaultPattern.breakMinutes : 60,
          status: "確定",
          memo: "",
        }

    const shiftOptions = getAllShiftOptionsForSelect()
    if (formValues.shiftType && !shiftOptions.includes(formValues.shiftType)) {
      shiftOptions.push(formValues.shiftType)
    }

    const staffOptionsHtml =
      state.staff.length === 0
        ? `<option value="">スタッフが未登録です（マスタから追加してください）</option>`
        : state.staff
            .map(
              (s) =>
                `<option value="${escapeHtml(s.id)}" ${s.id === formValues.staffId ? "selected" : ""}>${escapeHtml(s.name)}（${escapeHtml(s.employmentType)} / 所定${s.scheduledHours}h）</option>`,
            )
            .join("")

    // Include deleted staff option when editing a legacy record whose staff was deleted
    const legacyStaffOption =
      editingRec && formValues.staffId && !getStaffById(formValues.staffId)
        ? `<option value="${escapeHtml(formValues.staffId)}" selected>${escapeHtml(editingRec.staffNameSnapshot || "削除済スタッフ")}（削除済）</option>`
        : ""

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${editingRec ? "✏️ シフト・勤怠記録を編集" : "📝 シフト・勤怠記録を新規登録"}</h2>
            <p class="card-subtitle">シフト予定の事前登録や、打刻漏れ・有給休暇・休日出勤の手動登録・修正ができます。</p>
          </div>
        </div>

        ${
          editingRec
            ? `
          <div class="edit-banner">
            <span><strong>編集中：</strong>${escapeHtml(formatDateWithWeekday(editingRec.date))} / ${escapeHtml(getStaffDisplayName(editingRec))}</span>
            <button type="button" class="btn btn-sm" id="btn-cancel-record-edit">編集をキャンセル</button>
          </div>
        `
            : ""
        }

        ${
          state.staff.length === 0 && !editingRec
            ? `
          <div class="empty-state">
            <p>スタッフが0名のため新規登録できません。先に「スタッフ・シフトマスタ」でスタッフを登録してください。</p>
            <button type="button" class="btn btn-primary" id="btn-go-master-from-form">⚙️ スタッフマスタへ移動</button>
          </div>
        `
            : `
          <form id="record-form" class="form-grid" novalidate>
            <div class="field-group">
              <label class="field-label" for="form-staff">スタッフ<span class="req">*</span></label>
              <select id="form-staff" name="staffId" required>
                ${legacyStaffOption}${staffOptionsHtml}
              </select>
            </div>

            <div class="field-group">
              <label class="field-label" for="form-date">日付<span class="req">*</span></label>
              <input type="date" id="form-date" name="date" value="${escapeHtml(formValues.date)}" required />
            </div>

            <div class="field-group">
              <label class="field-label" for="form-shift">シフトパターン<span class="req">*</span></label>
              <select id="form-shift" name="shiftType" required>
                ${shiftOptions
                  .map(
                    (name) =>
                      `<option value="${escapeHtml(name)}" ${name === formValues.shiftType ? "selected" : ""}>${escapeHtml(name)}</option>`,
                  )
                  .join("")}
              </select>
              <span class="field-hint">パターン変更時に「標準時刻を反映」ボタンで開始・終了・休憩を一括入力できます。</span>
            </div>

            <div class="field-group">
              <label class="field-label" for="form-status">確定ステータス</label>
              <select id="form-status" name="status">
                ${STATUS_OPTIONS.map(
                  (st) =>
                    `<option value="${escapeHtml(st)}" ${st === formValues.status ? "selected" : ""}>${escapeHtml(st)}</option>`,
                ).join("")}
              </select>
            </div>

            <div class="field-group">
              <label class="field-label" for="form-clock-in">出勤時刻</label>
              <input type="time" id="form-clock-in" name="clockIn" value="${escapeHtml(formValues.clockIn)}" />
              <span class="field-hint">有給休暇や未打刻のシフト予定は空欄可</span>
            </div>

            <div class="field-group">
              <label class="field-label" for="form-clock-out">退勤時刻</label>
              <input type="time" id="form-clock-out" name="clockOut" value="${escapeHtml(formValues.clockOut)}" />
              <span class="field-hint">勤務中・有給休暇は空欄可（日跨ぎシフトにも対応）</span>
            </div>

            <div class="field-group">
              <label class="field-label" for="form-break">休憩時間（分）</label>
              <input
                type="number"
                id="form-break"
                name="breakMinutes"
                min="0"
                max="480"
                step="5"
                value="${Number(formValues.breakMinutes) || 0}"
              />
            </div>

            <div class="field-group" style="justify-content: flex-end;">
              <button type="button" class="btn btn-secondary" id="btn-apply-shift-defaults">
                ⏱️ 選択シフトの標準時刻・休憩を反映
              </button>
            </div>

            <div class="form-full">
              <div class="calc-preview" id="form-calc-preview"></div>
            </div>

            <div class="field-group form-full">
              <label class="field-label" for="form-memo">備考（申し送り・残業理由など）</label>
              <textarea id="form-memo" name="memo" placeholder="例：月次締め作業のため残業30分、振替休日予定など">${escapeHtml(formValues.memo)}</textarea>
            </div>

            <div class="form-full btn-row">
              <button type="submit" class="btn btn-primary">
                ${editingRec ? "💾 変更を保存する" : "＋ 勤怠・シフトを登録する"}
              </button>
              <button type="button" class="btn" id="btn-reset-record-form">
                ${editingRec ? "編集をキャンセル" : "入力をリセット"}
              </button>
            </div>
          </form>
        `
        }
      </div>
    `

    updateFormCalcPreview()
  }

  function updateFormCalcPreview() {
    const previewEl = document.getElementById("form-calc-preview")
    const form = document.getElementById("record-form")
    if (!previewEl || !form) return

    const draft = {
      staffId: form.elements.staffId ? form.elements.staffId.value : "",
      shiftType: form.elements.shiftType ? form.elements.shiftType.value : "",
      clockIn: form.elements.clockIn ? form.elements.clockIn.value : "",
      clockOut: form.elements.clockOut ? form.elements.clockOut.value : "",
      breakMinutes: form.elements.breakMinutes ? Number(form.elements.breakMinutes.value) || 0 : 0,
    }

    const calc = calculateAttendance(draft)
    if (calc.isPaidLeave) {
      previewEl.innerHTML = `
        <span>📊 自動計算プレビュー：<strong>有給休暇（実働 0.0h / 残業 0.0h）</strong></span>
      `
    } else if (calc.isInProgress) {
      previewEl.innerHTML = `
        <span>📊 自動計算プレビュー：<strong>勤務中（退勤時刻を入力すると実働・残業が自動計算されます）</strong></span>
      `
    } else if (!draft.clockIn || !draft.clockOut) {
      previewEl.innerHTML = `
        <span>📊 自動計算プレビュー：出勤・退勤時刻を入力すると実働時間と残業時間を自動計算します。</span>
      `
    } else {
      previewEl.innerHTML = `
        <span>📊 実働時間：<strong>${formatMinutesToHoursText(calc.workMinutes)}（${formatMinutesToJpDuration(calc.workMinutes)}）</strong></span>
        <span>残業時間（所定${calc.scheduledHours}h超）：<strong>${formatMinutesToHoursText(calc.overtimeMinutes)}</strong></span>
      `
    }
  }

  function applyShiftDefaultsToForm() {
    const form = document.getElementById("record-form")
    if (!form) return
    const shiftName = form.elements.shiftType.value
    if (shiftName === PAID_LEAVE_NAME) {
      form.elements.clockIn.value = ""
      form.elements.clockOut.value = ""
      form.elements.breakMinutes.value = "0"
      form.elements.status.value = "確定"
      updateFormCalcPreview()
      showToast("有給休暇の標準設定（時刻なし・休憩0分）を反映しました。")
      return
    }
    const pattern = state.shiftPatterns.find((p) => p.name === shiftName)
    if (!pattern) {
      showToast("選択したシフトパターンの標準時刻がマスタに見つかりません。")
      return
    }
    form.elements.clockIn.value = pattern.startTime
    form.elements.clockOut.value = pattern.endTime
    form.elements.breakMinutes.value = String(pattern.breakMinutes)
    updateFormCalcPreview()
    showToast(
      `「${pattern.name}」の標準時刻（${pattern.startTime}〜${pattern.endTime}・休憩${pattern.breakMinutes}分）を反映しました。`,
    )
  }

  function handleRecordFormSubmit(e) {
    e.preventDefault()
    const form = e.target
    const staffId = form.elements.staffId.value.trim()
    const date = form.elements.date.value.trim()
    const shiftType = form.elements.shiftType.value.trim()
    const clockIn = form.elements.clockIn.value.trim()
    const clockOut = form.elements.clockOut.value.trim()
    const breakMinutes = Math.max(0, Number(form.elements.breakMinutes.value) || 0)
    const status = form.elements.status.value.trim() || "確定"
    const memo = form.elements.memo.value.trim()

    if (!staffId) {
      showToast("スタッフを選択してください。")
      return
    }
    if (!date) {
      showToast("日付を入力してください。")
      return
    }
    if (!shiftType) {
      showToast("シフトパターンを選択してください。")
      return
    }

    const staff = getStaffById(staffId)

    if (ui.editingRecordId) {
      const idx = state.records.findIndex((r) => r.id === ui.editingRecordId)
      if (idx !== -1) {
        state.records[idx] = {
          ...state.records[idx],
          staffId,
          staffNameSnapshot: staff ? staff.name : state.records[idx].staffNameSnapshot,
          date,
          shiftType,
          clockIn,
          clockOut,
          breakMinutes,
          status,
          memo,
        }
      }
      ui.editingRecordId = null
      saveState()
      showToast("勤怠・シフト記録を更新しました。")
      switchTab("list")
      return
    }

    state.records.unshift({
      id: generateId("rec"),
      staffId,
      staffNameSnapshot: staff ? staff.name : "",
      date,
      shiftType,
      clockIn,
      clockOut,
      breakMinutes,
      status,
      memo,
    })
    saveState()
    showToast("勤怠・シフト記録を登録しました。")
    switchTab("list")
  }

  /* ---------------- Render: Tab 3 (Staff & Shift Pattern Masters) ---------------- */

  function renderMasterPanel() {
    const panel = document.getElementById("panel-master")
    if (!panel) return

    const editingStaff = ui.editingStaffId ? getStaffById(ui.editingStaffId) : null
    const editingShift = ui.editingShiftId
      ? state.shiftPatterns.find((p) => p.id === ui.editingShiftId) || null
      : null

    const staffListHtml =
      state.staff.length === 0
        ? `<div class="empty-state"><p>スタッフが登録されていません。下のフォームから追加してください。</p></div>`
        : state.staff
            .map(
              (s) => `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(s.name)}</span>
              <span class="master-desc">${escapeHtml(s.employmentType)} ／ 所定労働時間：${s.scheduledHours}h</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm btn-secondary" data-staff-action="edit" data-id="${escapeHtml(s.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-staff-action="delete" data-id="${escapeHtml(s.id)}">削除</button>
            </div>
          </div>
        `,
            )
            .join("")

    const shiftListHtml =
      state.shiftPatterns.length === 0
        ? `<div class="empty-state"><p>シフトパターンが登録されていません。下のフォームから追加してください。</p></div>`
        : state.shiftPatterns
            .map(
              (p) => `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(p.name)}</span>
              <span class="master-desc">${escapeHtml(p.startTime)} 〜 ${escapeHtml(p.endTime)} ／ 標準休憩：${p.breakMinutes}分</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm btn-secondary" data-shift-action="edit" data-id="${escapeHtml(p.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-shift-action="delete" data-id="${escapeHtml(p.id)}">削除</button>
            </div>
          </div>
        `,
            )
            .join("")

    panel.innerHTML = `
      <div class="master-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">👥 スタッフマスタ（${state.staff.length}名）</h2>
              <p class="card-subtitle">所定労働時間は残業時間の自動計算基準に使われます。</p>
            </div>
          </div>
          <div class="master-list">${staffListHtml}</div>

          <form id="staff-form" class="master-form" novalidate>
            ${
              editingStaff
                ? `
              <div class="edit-banner">
                <span>編集中：<strong>${escapeHtml(editingStaff.name)}</strong></span>
                <button type="button" class="btn btn-sm" id="btn-cancel-staff-edit">キャンセル</button>
              </div>
            `
                : ""
            }
            <div class="field-group">
              <label class="field-label" for="staff-name">氏名<span class="req">*</span></label>
              <input
                type="text"
                id="staff-name"
                name="name"
                placeholder="例：山田 花子"
                value="${escapeHtml(editingStaff ? editingStaff.name : "")}"
                required
              />
            </div>
            <div class="master-form-grid">
              <div class="field-group">
                <label class="field-label" for="staff-emp">雇用形態<span class="req">*</span></label>
                <select id="staff-emp" name="employmentType">
                  ${EMPLOYMENT_TYPES.map(
                    (t) =>
                      `<option value="${escapeHtml(t)}" ${editingStaff && editingStaff.employmentType === t ? "selected" : ""}>${escapeHtml(t)}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="field-group">
                <label class="field-label" for="staff-hours">所定労働時間（h）<span class="req">*</span></label>
                <input
                  type="number"
                  id="staff-hours"
                  name="scheduledHours"
                  min="1"
                  max="16"
                  step="0.5"
                  value="${editingStaff ? editingStaff.scheduledHours : 8}"
                  required
                />
              </div>
            </div>
            <div class="btn-row">
              <button type="submit" class="btn btn-primary">
                ${editingStaff ? "💾 スタッフを更新" : "＋ スタッフを追加"}
              </button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🕒 シフトパターンマスタ（${state.shiftPatterns.length}件）</h2>
              <p class="card-subtitle">打刻・勤怠登録時の標準時刻・標準休憩として利用されます（有給は固定区分として選択可能）。</p>
            </div>
          </div>
          <div class="master-list">${shiftListHtml}</div>

          <form id="shift-form" class="master-form" novalidate>
            ${
              editingShift
                ? `
              <div class="edit-banner">
                <span>編集中：<strong>${escapeHtml(editingShift.name)}</strong></span>
                <button type="button" class="btn btn-sm" id="btn-cancel-shift-edit">キャンセル</button>
              </div>
            `
                : ""
            }
            <div class="field-group">
              <label class="field-label" for="shift-name">パターン名<span class="req">*</span></label>
              <input
                type="text"
                id="shift-name"
                name="name"
                placeholder="例：中番・時短勤務など"
                value="${escapeHtml(editingShift ? editingShift.name : "")}"
                required
              />
            </div>
            <div class="master-form-grid">
              <div class="field-group">
                <label class="field-label" for="shift-start">開始時刻<span class="req">*</span></label>
                <input
                  type="time"
                  id="shift-start"
                  name="startTime"
                  value="${escapeHtml(editingShift ? editingShift.startTime : "09:00")}"
                  required
                />
              </div>
              <div class="field-group">
                <label class="field-label" for="shift-end">終了時刻<span class="req">*</span></label>
                <input
                  type="time"
                  id="shift-end"
                  name="endTime"
                  value="${escapeHtml(editingShift ? editingShift.endTime : "18:00")}"
                  required
                />
              </div>
            </div>
            <div class="field-group">
              <label class="field-label" for="shift-break">標準休憩（分）<span class="req">*</span></label>
              <input
                type="number"
                id="shift-break"
                name="breakMinutes"
                min="0"
                max="300"
                step="5"
                value="${editingShift ? editingShift.breakMinutes : 60}"
                required
              />
            </div>
            <div class="btn-row">
              <button type="submit" class="btn btn-primary">
                ${editingShift ? "💾 シフトパターンを更新" : "＋ シフトパターンを追加"}
              </button>
            </div>
          </form>
        </div>
      </div>
    `
  }

  function handleStaffFormSubmit(e) {
    e.preventDefault()
    const form = e.target
    const name = form.elements.name.value.trim()
    const employmentType = form.elements.employmentType.value
    const scheduledHours = Number(form.elements.scheduledHours.value)

    if (!name) {
      showToast("スタッフの氏名を入力してください。")
      return
    }
    if (!Number.isFinite(scheduledHours) || scheduledHours <= 0 || scheduledHours > 24) {
      showToast("所定労働時間は0.5〜24の範囲で入力してください。")
      return
    }

    if (ui.editingStaffId) {
      const target = getStaffById(ui.editingStaffId)
      if (target) {
        target.name = name
        target.employmentType = employmentType
        target.scheduledHours = scheduledHours
        state.records.forEach((r) => {
          if (r.staffId === target.id) r.staffNameSnapshot = name
        })
      }
      ui.editingStaffId = null
      saveState()
      syncSelectionsAfterMutation()
      renderMasterPanel()
      showToast(`スタッフ「${name}」を更新しました。`)
      return
    }

    state.staff.push({
      id: generateId("st"),
      name,
      employmentType,
      scheduledHours,
    })
    saveState()
    syncSelectionsAfterMutation()
    renderMasterPanel()
    showToast(`スタッフ「${name}」を追加しました。`)
  }

  function handleShiftFormSubmit(e) {
    e.preventDefault()
    const form = e.target
    const name = form.elements.name.value.trim()
    const startTime = form.elements.startTime.value.trim()
    const endTime = form.elements.endTime.value.trim()
    const breakMinutes = Math.max(0, Number(form.elements.breakMinutes.value) || 0)

    if (!name) {
      showToast("シフトパターン名を入力してください。")
      return
    }
    if (!startTime || !endTime) {
      showToast("開始時刻と終了時刻を入力してください。")
      return
    }

    if (ui.editingShiftId) {
      const target = state.shiftPatterns.find((p) => p.id === ui.editingShiftId)
      if (target) {
        const oldName = target.name
        target.name = name
        target.startTime = startTime
        target.endTime = endTime
        target.breakMinutes = breakMinutes
        if (oldName !== name) {
          state.records.forEach((r) => {
            if (r.shiftType === oldName) r.shiftType = name
          })
        }
      }
      ui.editingShiftId = null
      saveState()
      syncSelectionsAfterMutation()
      renderMasterPanel()
      showToast(`シフトパターン「${name}」を更新しました。`)
      return
    }

    if (state.shiftPatterns.some((p) => p.name === name)) {
      showToast("同名のシフトパターンがすでに登録されています。")
      return
    }

    state.shiftPatterns.push({
      id: generateId("sp"),
      name,
      startTime,
      endTime,
      breakMinutes,
    })
    saveState()
    syncSelectionsAfterMutation()
    renderMasterPanel()
    showToast(`シフトパターン「${name}」を追加しました。`)
  }

  /* ---------------- Render: Tab 4 (Data / FS / CSV / JSON / Reset) ---------------- */

  function renderDataPanel() {
    const panel = document.getElementById("panel-data")
    if (!panel) return

    const fsDesc = fsState.connected
      ? `現在「${escapeHtml(fsState.folderName)} / ${DATA_FILENAME}」へ自動保存しています。`
      : fsState.needsReconnect
        ? `以前連携したフォルダ「${escapeHtml(fsState.folderName)}」への再接続待ちです。`
        : supportsFS
          ? "Chrome / Edge などのPCブラウザでは、指定フォルダへ変更のたび自動保存できます（localStorageと併用）。"
          : "現在のブラウザはフォルダ自動保存に未対応のため、ブラウザ内（localStorage）に自動保存しています。"

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">💾 データ保存・給与ソフト連携CSV・バックアップ</h2>
            <p class="card-subtitle">現在の登録件数：勤怠・シフト ${state.records.length}件 ／ スタッフ ${state.staff.length}名 ／ シフトパターン ${state.shiftPatterns.length}件</p>
          </div>
        </div>

        <div class="data-grid">
          <div class="data-box">
            <h3>📂 PCフォルダ自動保存（File System Access API）</h3>
            <p>${fsDesc}</p>
            <div class="btn-row">
              ${
                fsState.connected
                  ? `<button type="button" class="btn btn-secondary" data-fs-action="save-now">💾 今すぐフォルダへ保存</button>
                     <button type="button" class="btn" data-fs-action="disconnect">連携を解除</button>`
                  : fsState.needsReconnect
                    ? `<button type="button" class="btn btn-warning" data-fs-action="reconnect">🔄 フォルダへ再接続</button>
                       <button type="button" class="btn" data-fs-action="connect">別フォルダを選択</button>`
                    : `<button type="button" class="btn btn-primary" data-fs-action="connect" ${!supportsFS ? "disabled" : ""}>📂 保存先フォルダを選択</button>`
              }
            </div>
          </div>

          <div class="data-box">
            <h3>📊 給与ソフト用 CSV エクスポート（UTF-8 BOM付）</h3>
            <p>Excelで文字化けしない UTF-8（BOM付き）形式で出力します。給与計算ソフトへの取込や社労士共有に活用できます。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="btn-export-daily-csv">
                📥 日次勤怠CSVを出力
              </button>
              <button type="button" class="btn btn-secondary" id="btn-export-summary-csv">
                📊 スタッフ別月次集計CSV
              </button>
            </div>
          </div>

          <div class="data-box">
            <h3>🔄 JSON バックアップ＆復元</h3>
            <p>マスタと勤怠データを丸ごとJSON形式で保存・復元できます。別PCへの移行や定期バックアップにご利用ください。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary" id="btn-export-json">
                💾 JSONバックアップ保存
              </button>
              <label class="file-input-label" for="input-import-json">
                📂 JSONから復元
              </label>
              <input type="file" id="input-import-json" class="file-input-hidden" accept=".json,application/json" />
            </div>
          </div>

          <div class="data-box danger-zone">
            <h3>⚠️ サンプル再投入・全データ初期化</h3>
            <p>動作テストをやり直したい場合や、空の状態（0件）から自社のスタッフ・シフトを登録し直したい場合に使います。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-warning" id="btn-reseed-sample">
                🔄 サンプルデータを再投入
              </button>
              <button type="button" class="btn btn-danger" id="btn-reset-all">
                🗑️ 全データを初期化（0件）
              </button>
            </div>
          </div>
        </div>
      </div>
    `
  }

  /* ---------------- CSV & JSON Exports / Imports ---------------- */

  function csvEscape(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportDailyCsv() {
    const headers = [
      "日付",
      "曜日",
      "スタッフ名",
      "雇用形態",
      "シフトパターン",
      "ステータス",
      "出勤時刻",
      "退勤時刻",
      "休憩分",
      "実働時間(h)",
      "残業時間(h)",
      "備考",
    ]

    const sorted = [...state.records].sort((a, b) => a.date.localeCompare(b.date))
    const rows = sorted.map((rec) => {
      const calc = calculateAttendance(rec)
      const dt = /^\d{4}-\d{2}-\d{2}$/.test(rec.date)
        ? WEEKDAYS_JA[
            new Date(
              ...rec.date.split("-").map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))),
            ).getDay()
          ]
        : ""
      return [
        rec.date,
        dt,
        getStaffDisplayName(rec),
        getStaffEmploymentType(rec),
        rec.shiftType,
        rec.status,
        rec.clockIn,
        rec.clockOut,
        rec.breakMinutes,
        (calc.workMinutes / 60).toFixed(2),
        (calc.overtimeMinutes / 60).toFixed(2),
        rec.memo,
      ]
        .map(csvEscape)
        .join(",")
    })

    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const stamp = getTodayYMD().replace(/-/g, "")
    downloadBlob(csv, `kintai-daily-${stamp}.csv`, "text/csv;charset=utf-8")
    showToast(`日次勤怠CSV（${sorted.length}件）を出力しました。`)
  }

  function exportPayrollSummaryCsv() {
    const headers = [
      "スタッフ名",
      "雇用形態",
      "所定労働時間(h)",
      "出勤日数",
      "有給日数",
      "休日出勤日数",
      "総実働時間(h)",
      "総残業時間(h)",
    ]

    const map = new Map()
    state.staff.forEach((s) => {
      map.set(s.id, {
        name: s.name,
        employmentType: s.employmentType,
        scheduledHours: s.scheduledHours,
        workDays: 0,
        paidDays: 0,
        holidayDays: 0,
        workMinutes: 0,
        overtimeMinutes: 0,
      })
    })

    state.records.forEach((rec) => {
      if (!map.has(rec.staffId)) {
        map.set(rec.staffId, {
          name: getStaffDisplayName(rec),
          employmentType: "-",
          scheduledHours: 8,
          workDays: 0,
          paidDays: 0,
          holidayDays: 0,
          workMinutes: 0,
          overtimeMinutes: 0,
        })
      }
      const agg = map.get(rec.staffId)
      const calc = calculateAttendance(rec)
      if (rec.shiftType === PAID_LEAVE_NAME) {
        agg.paidDays += 1
      } else {
        if (rec.clockIn || rec.status === "確定") agg.workDays += 1
        if (rec.shiftType === "休日出勤") agg.holidayDays += 1
      }
      agg.workMinutes += calc.workMinutes
      agg.overtimeMinutes += calc.overtimeMinutes
    })

    const rows = Array.from(map.values()).map((agg) =>
      [
        agg.name,
        agg.employmentType,
        agg.scheduledHours,
        agg.workDays,
        agg.paidDays,
        agg.holidayDays,
        (agg.workMinutes / 60).toFixed(2),
        (agg.overtimeMinutes / 60).toFixed(2),
      ]
        .map(csvEscape)
        .join(","),
    )

    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const stamp = getTodayYMD().replace(/-/g, "")
    downloadBlob(csv, `kintai-payroll-summary-${stamp}.csv`, "text/csv;charset=utf-8")
    showToast(`給与ソフト用・スタッフ別集計CSV（${rows.length}名分）を出力しました。`)
  }

  function exportJsonBackup() {
    const stamp = getTodayYMD().replace(/-/g, "")
    downloadBlob(
      JSON.stringify(state, null, 2),
      `jobcan-kintai-backup-${stamp}.json`,
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました。")
  }

  function handleJsonImportFile(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.records)) {
          showToast("有効な勤怠バックアップJSONファイルではありません。")
          return
        }
        if (
          !window.confirm(
            `選択したJSONファイル（勤怠 ${parsed.records.length}件）で現在のデータを上書き復元しますか？`,
          )
        ) {
          return
        }
        state = normalizeState(parsed)
        ui.editingRecordId = null
        ui.editingStaffId = null
        ui.editingShiftId = null
        ui.filters = { query: "", staffId: "", shiftType: "", month: "" }
        syncSelectionsAfterMutation()
        saveState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました。")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました。形式を確認してください。")
      }
    }
    reader.readAsText(file)
  }

  function handleReseedSample() {
    if (
      !window.confirm(
        "現在のデータを上書きして、サンプルデータ（スタッフ3名・シフトパターン4件・勤怠6件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSeedState()
    ui.editingRecordId = null
    ui.editingStaffId = null
    ui.editingShiftId = null
    ui.filters = { query: "", staffId: "", shiftType: "", month: "" }
    syncSelectionsAfterMutation()
    saveState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  function handleResetAll() {
    if (
      !window.confirm(
        "勤怠記録・スタッフマスタ・シフトパターンをすべて削除し、0件に初期化しますか？この操作は元に戻せません。",
      )
    ) {
      return
    }
    state = {
      version: 1,
      staff: [],
      shiftPatterns: [],
      records: [],
    }
    ui.editingRecordId = null
    ui.editingStaffId = null
    ui.editingShiftId = null
    ui.punchStaffId = ""
    ui.punchShiftType = "通常"
    ui.filters = { query: "", staffId: "", shiftType: "", month: "" }
    saveState()
    renderAll()
    showToast("すべてのデータを0件に初期化しました。")
  }

  /* ---------------- Event Delegation ---------------- */

  function bindEvents() {
    // Tab navigation
    document.getElementById("tab-nav")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn")
      if (!btn || !btn.dataset.tab) return
      switchTab(btn.dataset.tab)
    })

    // Global click delegation
    document.addEventListener("click", (e) => {
      // Storage / FS actions
      const fsBtn = e.target.closest("[data-fs-action]")
      if (fsBtn) {
        const action = fsBtn.dataset.fsAction
        if (action === "connect") connectFolder()
        if (action === "reconnect") reconnectFolder()
        if (action === "disconnect") disconnectFolder()
        if (action === "save-now") {
          writeToConnectedFolder().then(() => showToast("PCフォルダへ保存しました。"))
        }
        return
      }

      // Quick punch buttons
      if (e.target.closest("#btn-punch-in")) {
        handlePunchIn()
        return
      }
      if (e.target.closest("#btn-punch-out")) {
        handlePunchOut()
        return
      }

      // Navigate to new record
      if (e.target.closest("#btn-go-new-record")) {
        ui.editingRecordId = null
        switchTab("form")
        return
      }

      // Reset filters
      if (e.target.closest("#btn-reset-filters")) {
        ui.filters = { query: "", staffId: "", shiftType: "", month: "" }
        renderListPanel()
        return
      }

      // Empty state actions
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const act = emptyBtn.dataset.emptyAction
        if (act === "clear-filters") {
          ui.filters = { query: "", staffId: "", shiftType: "", month: "" }
          renderListPanel()
        } else if (act === "go-form") {
          ui.editingRecordId = null
          switchTab("form")
        } else if (act === "reseed") {
          handleReseedSample()
        }
        return
      }

      // Record card actions
      const recBtn = e.target.closest("[data-record-action]")
      if (recBtn) {
        const id = recBtn.dataset.id
        const action = recBtn.dataset.recordAction
        if (action === "edit") {
          ui.editingRecordId = id
          switchTab("form")
        } else if (action === "delete") {
          const target = state.records.find((r) => r.id === id)
          const label = target
            ? `${target.date} ${getStaffDisplayName(target)}（${target.shiftType}）`
            : "この記録"
          if (!window.confirm(`${label} を削除しますか？`)) return
          state.records = state.records.filter((r) => r.id !== id)
          if (ui.editingRecordId === id) ui.editingRecordId = null
          saveState()
          renderListPanel()
          showToast("勤怠・シフト記録を削除しました。")
        }
        return
      }

      // Form buttons
      if (e.target.closest("#btn-apply-shift-defaults")) {
        applyShiftDefaultsToForm()
        return
      }
      if (e.target.closest("#btn-cancel-record-edit")) {
        ui.editingRecordId = null
        renderFormPanel()
        showToast("編集をキャンセルしました。")
        return
      }
      if (e.target.closest("#btn-reset-record-form")) {
        if (ui.editingRecordId) {
          ui.editingRecordId = null
          renderFormPanel()
          showToast("編集をキャンセルしました。")
        } else {
          renderFormPanel()
        }
        return
      }
      if (e.target.closest("#btn-go-master-from-form")) {
        switchTab("master")
        return
      }

      // Master staff actions
      const staffBtn = e.target.closest("[data-staff-action]")
      if (staffBtn) {
        const id = staffBtn.dataset.id
        const action = staffBtn.dataset.staffAction
        if (action === "edit") {
          ui.editingStaffId = id
          renderMasterPanel()
        } else if (action === "delete") {
          const target = getStaffById(id)
          if (!target) return
          const relatedCount = state.records.filter((r) => r.staffId === id).length
          const extra =
            relatedCount > 0
              ? `\n※ 紐づく勤怠記録が${relatedCount}件あります（記録自体は氏名表示を保持して残ります）。`
              : ""
          if (!window.confirm(`スタッフ「${target.name}」を削除しますか？${extra}`)) return
          state.staff = state.staff.filter((s) => s.id !== id)
          syncSelectionsAfterMutation()
          saveState()
          renderMasterPanel()
          showToast(`スタッフ「${target.name}」を削除しました。`)
        }
        return
      }

      if (e.target.closest("#btn-cancel-staff-edit")) {
        ui.editingStaffId = null
        renderMasterPanel()
        return
      }

      // Master shift pattern actions
      const shiftBtn = e.target.closest("[data-shift-action]")
      if (shiftBtn) {
        const id = shiftBtn.dataset.id
        const action = shiftBtn.dataset.shiftAction
        if (action === "edit") {
          ui.editingShiftId = id
          renderMasterPanel()
        } else if (action === "delete") {
          const target = state.shiftPatterns.find((p) => p.id === id)
          if (!target) return
          if (!window.confirm(`シフトパターン「${target.name}」を削除しますか？`)) return
          state.shiftPatterns = state.shiftPatterns.filter((p) => p.id !== id)
          syncSelectionsAfterMutation()
          saveState()
          renderMasterPanel()
          showToast(`シフトパターン「${target.name}」を削除しました。`)
        }
        return
      }

      if (e.target.closest("#btn-cancel-shift-edit")) {
        ui.editingShiftId = null
        renderMasterPanel()
        return
      }

      // Data tab buttons
      if (e.target.closest("#btn-export-daily-csv")) {
        exportDailyCsv()
        return
      }
      if (e.target.closest("#btn-export-summary-csv")) {
        exportPayrollSummaryCsv()
        return
      }
      if (e.target.closest("#btn-export-json")) {
        exportJsonBackup()
        return
      }
      if (e.target.closest("#btn-reseed-sample")) {
        handleReseedSample()
        return
      }
      if (e.target.closest("#btn-reset-all")) {
        handleResetAll()
        return
      }
    })

    // Change / Input delegation
    document.addEventListener("change", (e) => {
      const target = e.target
      if (target.id === "punch-staff") {
        ui.punchStaffId = target.value
        renderListPanel()
        return
      }
      if (target.id === "punch-shift") {
        ui.punchShiftType = target.value
        return
      }
      if (target.id === "filter-staff") {
        ui.filters.staffId = target.value
        renderListRecordsAndKpi()
        return
      }
      if (target.id === "filter-shift") {
        ui.filters.shiftType = target.value
        renderListRecordsAndKpi()
        return
      }
      if (target.id === "filter-month") {
        ui.filters.month = target.value
        renderListRecordsAndKpi()
        return
      }
      if (target.id === "input-import-json") {
        const file = target.files && target.files[0]
        handleJsonImportFile(file)
        target.value = ""
        return
      }
      if (target.closest("#record-form")) {
        if (target.id === "form-shift" && !ui.editingRecordId) {
          applyShiftDefaultsToForm()
        } else {
          updateFormCalcPreview()
        }
      }
    })

    document.addEventListener("input", (e) => {
      const target = e.target
      if (target.id === "filter-query") {
        ui.filters.query = target.value
        renderListRecordsAndKpi()
        return
      }
      if (target.closest("#record-form")) {
        updateFormCalcPreview()
      }
    })

    // Form submit delegation
    document.addEventListener("submit", (e) => {
      if (e.target.id === "record-form") {
        handleRecordFormSubmit(e)
      } else if (e.target.id === "staff-form") {
        handleStaffFormSubmit(e)
      } else if (e.target.id === "shift-form") {
        handleShiftFormSubmit(e)
      }
    })
  }

  /* ---------------- Clock & Bootstrap ---------------- */

  function startClock() {
    const clockEl = document.getElementById("header-clock")
    if (!clockEl) return
    const tick = () => {
      clockEl.textContent = `${getTodayYMD()} ${getCurrentTimeHHMMSS()}`
    }
    tick()
    setInterval(tick, 1000)
  }

  function init() {
    loadFromLocalStorage()
    syncSelectionsAfterMutation()
    bindEvents()
    startClock()
    renderAll()
    initFolderHandle()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
