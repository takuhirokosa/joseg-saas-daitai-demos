;(() => {
  "use strict"

  const STORAGE_KEY = "hrmos_kintai_daitai_v1"
  const IDB_NAME = "hrmos_kintai_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const DATA_FILENAME = "hrmos-kintai-data.json"
  const PAID_LEAVE_TYPE = "有給休暇"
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
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatYMD(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function getTodayYMD() {
    return formatYMD(new Date())
  }

  function getRelativeYMD(offsetDays) {
    const d = new Date()
    d.setDate(d.getDate() + offsetDays)
    return formatYMD(d)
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

  function formatHours(minutes) {
    const safe = Math.max(0, Math.round(minutes || 0))
    return `${(safe / 60).toFixed(1)}h`
  }

  function formatJpDuration(minutes) {
    const safe = Math.max(0, Math.round(minutes || 0))
    const h = Math.floor(safe / 60)
    const m = safe % 60
    if (h === 0) return `${m}分`
    if (m === 0) return `${h}時間`
    return `${h}時間${m}分`
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(showToast._timer)
    showToast._timer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3000)
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement("a")
    const url = URL.createObjectURL(blob)
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  /* ---------------- Seed Data (6 Realistic Small-Team Records) ---------------- */

  function createSeedState() {
    return {
      version: 1,
      members: [
        {
          id: "mem-yamada",
          name: "山田 健太",
          dept: "プロダクト開発部",
          employmentType: "正社員",
          scheduledHours: 8,
          overtimeAlertHours: 35,
        },
        {
          id: "mem-sato",
          name: "佐藤 美咲",
          dept: "法人営業部",
          employmentType: "正社員",
          scheduledHours: 8,
          overtimeAlertHours: 35,
        },
        {
          id: "mem-suzuki",
          name: "鈴木 翔太",
          dept: "カスタマーサクセス",
          employmentType: "契約社員",
          scheduledHours: 8,
          overtimeAlertHours: 30,
        },
        {
          id: "mem-takahashi",
          name: "高橋 彩香",
          dept: "バックオフィス",
          employmentType: "パート・アルバイト",
          scheduledHours: 6,
          overtimeAlertHours: 15,
        },
      ],
      workTypes: [
        {
          id: "wt-office",
          name: "通常出社",
          startTime: "09:00",
          endTime: "18:00",
          breakMinutes: 60,
        },
        {
          id: "wt-remote",
          name: "リモートワーク",
          startTime: "09:00",
          endTime: "18:00",
          breakMinutes: 60,
        },
        {
          id: "wt-direct",
          name: "直行直帰",
          startTime: "09:30",
          endTime: "18:30",
          breakMinutes: 60,
        },
        {
          id: "wt-holiday",
          name: "休日出勤",
          startTime: "10:00",
          endTime: "17:00",
          breakMinutes: 60,
        },
      ],
      records: [
        {
          id: "rec-1",
          memberId: "mem-yamada",
          memberNameSnapshot: "山田 健太",
          date: getRelativeYMD(-5),
          workType: "通常出社",
          clockIn: "09:00",
          clockOut: "20:30",
          breakMinutes: 60,
          status: "確定",
          memo: "新機能リリース前チェック・障害テスト対応（残業2.5h）",
        },
        {
          id: "rec-2",
          memberId: "mem-sato",
          memberNameSnapshot: "佐藤 美咲",
          date: getRelativeYMD(-4),
          workType: "直行直帰",
          clockIn: "09:15",
          clockOut: "19:45",
          breakMinutes: 60,
          status: "確定",
          memo: "大手見込み顧客2社へ提案訪問・見積書送付（残業1.5h）",
        },
        {
          id: "rec-3",
          memberId: "mem-suzuki",
          memberNameSnapshot: "鈴木 翔太",
          date: getRelativeYMD(-3),
          workType: "リモートワーク",
          clockIn: "09:00",
          clockOut: "18:00",
          breakMinutes: 60,
          status: "確定",
          memo: "オンボーディング定例MTG・問い合わせ対応",
        },
        {
          id: "rec-4",
          memberId: "mem-takahashi",
          memberNameSnapshot: "高橋 彩香",
          date: getRelativeYMD(-2),
          workType: "リモートワーク",
          clockIn: "09:30",
          clockOut: "16:15",
          breakMinutes: 45,
          status: "確定",
          memo: "請求書照合・月次勤怠締め前チェック",
        },
        {
          id: "rec-5",
          memberId: "mem-sato",
          memberNameSnapshot: "佐藤 美咲",
          date: getRelativeYMD(-1),
          workType: PAID_LEAVE_TYPE,
          clockIn: "",
          clockOut: "",
          breakMinutes: 0,
          status: "有給",
          memo: "年次有給休暇（事前承認済）",
        },
        {
          id: "rec-6",
          memberId: "mem-yamada",
          memberNameSnapshot: "山田 健太",
          date: getTodayYMD(),
          workType: "リモートワーク",
          clockIn: "09:05",
          clockOut: "",
          breakMinutes: 60,
          status: "勤務中",
          memo: "スプリント開発・コードレビュー対応中（退勤打刻待ち）",
        },
      ],
    }
  }

  function createEmptyRecordsState() {
    const base = createSeedState()
    return {
      version: 1,
      members: state.members.length > 0 ? state.members : base.members,
      workTypes: state.workTypes.length > 0 ? state.workTypes : base.workTypes,
      records: [],
    }
  }

  /* ---------------- State & File System Access ---------------- */

  let state = createSeedState()
  const fsState = {
    dirHandle: null,
    connected: false,
    needsReconnect: false,
    folderName: "",
    lastSavedAt: "",
  }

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
      // Ignore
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

  function normalizeState(raw) {
    const seed = createSeedState()
    const safe = raw && typeof raw === "object" ? raw : {}
    return {
      version: 1,
      members:
        Array.isArray(safe.members) && safe.members.length > 0
          ? safe.members.map((m) => ({
              id: String(m.id || generateId("mem")),
              name: String(m.name || "メンバー"),
              dept: String(m.dept || "一般"),
              employmentType: String(m.employmentType || "正社員"),
              scheduledHours: Number.isFinite(Number(m.scheduledHours))
                ? Math.max(1, Number(m.scheduledHours))
                : 8,
              overtimeAlertHours: Number.isFinite(Number(m.overtimeAlertHours))
                ? Math.max(5, Number(m.overtimeAlertHours))
                : 35,
            }))
          : seed.members,
      workTypes:
        Array.isArray(safe.workTypes) && safe.workTypes.length > 0
          ? safe.workTypes.map((w) => ({
              id: String(w.id || generateId("wt")),
              name: String(w.name || "通常出社"),
              startTime: String(w.startTime || "09:00"),
              endTime: String(w.endTime || "18:00"),
              breakMinutes: Number.isFinite(Number(w.breakMinutes))
                ? Math.max(0, Number(w.breakMinutes))
                : 60,
            }))
          : seed.workTypes,
      records: Array.isArray(safe.records)
        ? safe.records.map((r) => ({
            id: String(r.id || generateId("rec")),
            memberId: String(r.memberId || ""),
            memberNameSnapshot: String(r.memberNameSnapshot || ""),
            date: String(r.date || getTodayYMD()),
            workType: String(r.workType || "通常出社"),
            clockIn: String(r.clockIn || ""),
            clockOut: String(r.clockOut || ""),
            breakMinutes: Number.isFinite(Number(r.breakMinutes))
              ? Math.max(0, Number(r.breakMinutes))
              : 0,
            status: ["確定", "勤務中", "打刻漏れ確認", "有給"].includes(r.status)
              ? r.status
              : "確定",
            memo: String(r.memo || ""),
          }))
        : [],
    }
  }

  function loadState() {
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

  function saveState(toastMsg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ保存領域（localStorage）への保存に失敗しました。")
    }
    if (fsState.connected && fsState.dirHandle) {
      writeToConnectedFolder()
    } else {
      renderStorageBar()
    }
    if (toastMsg) showToast(toastMsg)
  }

  async function connectFolder() {
    if (!supportsFS) {
      showToast("このブラウザはPCフォルダ自動保存に未対応です（localStorageで保存されます）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsState.dirHandle = handle
      fsState.folderName = handle.name || "選択フォルダ"
      fsState.connected = true
      fsState.needsReconnect = false
      await saveDirHandleToIdb(handle)

      try {
        const existing = await handle.getFileHandle(DATA_FILENAME, { create: false })
        const file = await existing.getFile()
        const parsed = JSON.parse(await file.text())
        if (
          parsed &&
          Array.isArray(parsed.records) &&
          window.confirm(
            `選択したフォルダに既存の「${DATA_FILENAME}」が見つかりました。フォルダ内のデータを読み込みますか？（キャンセルを押すと現在の画面データで上書き保存します）`,
          )
        ) {
          state = normalizeState(parsed)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
          renderAll()
        }
      } catch {
        // File does not exist yet
      }

      await writeToConnectedFolder()
      renderStorageBar()
      showToast(`PCフォルダ「${fsState.folderName}」へ自動保存を連携しました。`)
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
        showToast(`PCフォルダ「${fsState.folderName}」へ再接続しました。`)
      } else {
        showToast("フォルダへの書き込み許可が得られませんでした。")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました。もう一度フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    fsState.dirHandle = null
    fsState.connected = false
    fsState.needsReconnect = false
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    await clearDirHandleFromIdb()
    renderStorageBar()
    showToast("PCフォルダ連携を解除しました（以降はブラウザ内に保存されます）。")
  }

  async function restoreSavedFolderHandle() {
    if (!supportsFS) return
    const handle = await loadDirHandleFromIdb()
    if (!handle) return
    fsState.dirHandle = handle
    fsState.folderName = handle.name || "選択フォルダ"
    try {
      const perm = await handle.queryPermission({ mode: "readwrite" })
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

  /* ---------------- Attendance Calculations ---------------- */

  function findMember(memberId) {
    return state.members.find((m) => m.id === memberId) || null
  }

  function calcRecordMetrics(rec) {
    if (rec.status === "有給" || rec.workType === PAID_LEAVE_TYPE) {
      return { workMinutes: 0, overtimeMinutes: 0, breakWarning: false, missingClock: false }
    }
    const inMin = parseTimeToMinutes(rec.clockIn)
    const outMin = parseTimeToMinutes(rec.clockOut)
    if (inMin === null || outMin === null) {
      const missingClock =
        rec.status === "打刻漏れ確認" || (rec.status === "勤務中" && rec.date < getTodayYMD())
      return { workMinutes: 0, overtimeMinutes: 0, breakWarning: false, missingClock }
    }
    let span = outMin - inMin
    if (span < 0) span += 24 * 60
    const brk = Math.max(0, Number(rec.breakMinutes) || 0)
    const workMinutes = Math.max(0, span - brk)
    const member = findMember(rec.memberId)
    const scheduledMinutes = (member ? member.scheduledHours : 8) * 60
    const overtimeMinutes = Math.max(0, workMinutes - scheduledMinutes)
    const breakWarning = (workMinutes > 480 && brk < 60) || (workMinutes > 360 && brk < 45)
    return { workMinutes, overtimeMinutes, breakWarning, missingClock: false }
  }

  /* ---------------- Rendering ---------------- */

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    const text = document.getElementById("storage-status-text")
    const dataText = document.getElementById("data-fs-status")
    const topPick = document.getElementById("btn-pick-folder-top")
    const topRecon = document.getElementById("btn-reconnect-folder-top")
    const topDisc = document.getElementById("btn-disconnect-folder-top")
    const dataPick = document.getElementById("btn-pick-folder-data")
    const dataRecon = document.getElementById("btn-reconnect-folder-data")
    const dataDisc = document.getElementById("btn-disconnect-folder-data")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!supportsFS) {
      const msg =
        "保存先：ブラウザ内（localStorage）に自動保存中（このブラウザはPCフォルダ自動保存未対応）"
      text.textContent = msg
      dataText.textContent = msg
      topPick.classList.add("hidden")
      topRecon.classList.add("hidden")
      topDisc.classList.add("hidden")
      dataPick.classList.add("hidden")
      dataRecon.classList.add("hidden")
      dataDisc.classList.add("hidden")
      return
    }

    if (fsState.connected) {
      bar.classList.add("is-connected")
      const savedNote = fsState.lastSavedAt ? `（最終保存 ${fsState.lastSavedAt}）` : ""
      const msg = `保存先：PCフォルダ「${fsState.folderName}/${DATA_FILENAME}」＋ブラウザに自動保存中${savedNote}`
      text.textContent = msg
      dataText.textContent = msg
      topPick.classList.add("hidden")
      topRecon.classList.add("hidden")
      topDisc.classList.remove("hidden")
      dataPick.classList.add("hidden")
      dataRecon.classList.add("hidden")
      dataDisc.classList.remove("hidden")
    } else if (fsState.needsReconnect) {
      bar.classList.add("is-reconnect")
      const msg = `PCフォルダ「${fsState.folderName}」は再接続が必要です（現在はブラウザ内へ保存中）`
      text.textContent = msg
      dataText.textContent = msg
      topPick.classList.add("hidden")
      topRecon.classList.remove("hidden")
      topDisc.classList.remove("hidden")
      dataPick.classList.add("hidden")
      dataRecon.classList.remove("hidden")
      dataDisc.classList.remove("hidden")
    } else {
      const msg = "保存先：ブラウザ内（localStorage）に自動保存中"
      text.textContent = msg
      dataText.textContent = "未連携：PCフォルダを選ぶと打刻・修正のたびにJSONへ自動保存されます。"
      topPick.classList.remove("hidden")
      topRecon.classList.add("hidden")
      topDisc.classList.add("hidden")
      dataPick.classList.remove("hidden")
      dataRecon.classList.add("hidden")
      dataDisc.classList.add("hidden")
    }
  }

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

  function renderSelects() {
    const punchMem = document.getElementById("punch-member")
    const prevPunchMem = punchMem.value
    punchMem.innerHTML = state.members
      .map(
        (m) =>
          `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}（${escapeHtml(m.dept)}）</option>`,
      )
      .join("")
    if (state.members.some((m) => m.id === prevPunchMem)) punchMem.value = prevPunchMem

    const filterMem = document.getElementById("filter-member")
    const prevFilterMem = filterMem.value
    filterMem.innerHTML =
      `<option value="">全員</option>` +
      state.members
        .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`)
        .join("")
    if (state.members.some((m) => m.id === prevFilterMem)) filterMem.value = prevFilterMem

    const recMem = document.getElementById("rec-member")
    const prevRecMem = recMem.value
    recMem.innerHTML = state.members
      .map(
        (m) =>
          `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}（${escapeHtml(m.dept)}）</option>`,
      )
      .join("")
    if (state.members.some((m) => m.id === prevRecMem)) recMem.value = prevRecMem

    const punchWt = document.getElementById("punch-worktype")
    const prevPunchWt = punchWt.value
    punchWt.innerHTML = state.workTypes
      .map((w) => `<option value="${escapeHtml(w.name)}">${escapeHtml(w.name)}</option>`)
      .join("")
    if (state.workTypes.some((w) => w.name === prevPunchWt)) punchWt.value = prevPunchWt

    const recWt = document.getElementById("rec-worktype")
    const prevRecWt = recWt.value
    recWt.innerHTML =
      state.workTypes
        .map((w) => `<option value="${escapeHtml(w.name)}">${escapeHtml(w.name)}</option>`)
        .join("") + `<option value="${PAID_LEAVE_TYPE}">${PAID_LEAVE_TYPE}</option>`
    if (prevRecWt) recWt.value = prevRecWt
  }

  function renderPunchStatus() {
    const memberId = document.getElementById("punch-member").value
    const note = document.getElementById("punch-status-note")
    const today = getTodayYMD()
    const member = findMember(memberId)
    if (!member) {
      note.textContent = "メンバーを登録すると打刻できます。"
      return
    }
    const todayRec = state.records.find((r) => r.memberId === memberId && r.date === today)
    if (!todayRec) {
      note.textContent = `${member.name}さんの本日（${formatDateWithWeekday(today)}）の打刻はまだありません。`
    } else if (todayRec.status === "有給") {
      note.textContent = `${member.name}さんの本日は「有給休暇」として登録済みです。`
    } else if (todayRec.status === "勤務中") {
      note.textContent = `${member.name}さんは現在「勤務中」です（出勤 ${todayRec.clockIn || "--:--"} ／ ${todayRec.workType}）。退勤時に「退勤打刻」を押してください。`
    } else {
      const m = calcRecordMetrics(todayRec)
      note.textContent = `${member.name}さんの本日は「確定」済みです（${todayRec.clockIn}〜${todayRec.clockOut}／実働 ${formatJpDuration(m.workMinutes)}・残業 ${formatJpDuration(m.overtimeMinutes)}）。`
    }
  }

  function getFilteredRecords() {
    const q = document.getElementById("filter-query").value.trim().toLowerCase()
    const memberId = document.getElementById("filter-member").value
    const status = document.getElementById("filter-status").value
    const month = document.getElementById("filter-month").value

    return state.records
      .filter((r) => {
        if (memberId && r.memberId !== memberId) return false
        if (status && r.status !== status) return false
        if (month && !String(r.date || "").startsWith(month)) return false
        if (q) {
          const mem = findMember(r.memberId)
          const hay =
            `${r.memberNameSnapshot} ${mem ? mem.dept : ""} ${r.workType} ${r.status} ${r.memo} ${r.date}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  }

  function buildMemberSummaries() {
    const month = document.getElementById("filter-month").value
    const targetRecords = month
      ? state.records.filter((r) => String(r.date || "").startsWith(month))
      : state.records

    return state.members.map((m) => {
      const recs = targetRecords.filter((r) => r.memberId === m.id)
      let workDays = 0
      let leaveDays = 0
      let totalWorkMin = 0
      let totalOtMin = 0
      let alertItems = 0

      for (const r of recs) {
        if (r.status === "有給" || r.workType === PAID_LEAVE_TYPE) {
          leaveDays++
          continue
        }
        workDays++
        const calc = calcRecordMetrics(r)
        totalWorkMin += calc.workMinutes
        totalOtMin += calc.overtimeMinutes
        if (calc.breakWarning || calc.missingClock || calc.overtimeMinutes >= 120) {
          alertItems++
        }
      }

      const otHours = totalOtMin / 60
      const limit = m.overtimeAlertHours || 35
      let level = "ok"
      let statusLabel = "正常範囲"
      if (otHours >= 45 || otHours >= limit) {
        level = "danger"
        statusLabel = "上限警戒（要面談）"
      } else if (otHours >= limit * 0.7 || alertItems > 0) {
        level = "warn"
        statusLabel = alertItems > 0 ? "要確認（長時間/打刻）" : "残業注意"
      }

      return {
        member: m,
        workDays,
        leaveDays,
        totalWorkMin,
        totalOtMin,
        limit,
        level,
        statusLabel,
        alertItems,
      }
    })
  }

  function renderKpisAndSummary() {
    const filtered = getFilteredRecords()
    let workRecs = 0
    let leaveRecs = 0
    let totalWorkMin = 0
    let totalOtMin = 0
    let alertCount = 0

    for (const r of filtered) {
      if (r.status === "有給" || r.workType === PAID_LEAVE_TYPE) {
        leaveRecs++
      } else {
        workRecs++
        const m = calcRecordMetrics(r)
        totalWorkMin += m.workMinutes
        totalOtMin += m.overtimeMinutes
        if (m.breakWarning || m.missingClock || m.overtimeMinutes >= 120) {
          alertCount++
        }
      }
    }

    document.getElementById("kpi-count").textContent = `${filtered.length}件`
    document.getElementById("kpi-count-sub").textContent =
      `出勤 ${workRecs}件 / 有給 ${leaveRecs}件`
    document.getElementById("kpi-work-hours").textContent = formatHours(totalWorkMin)
    document.getElementById("kpi-work-sub").textContent = `合計 ${formatJpDuration(totalWorkMin)}`
    document.getElementById("kpi-overtime-hours").textContent = formatHours(totalOtMin)
    document.getElementById("kpi-overtime-sub").textContent = `合計 ${formatJpDuration(totalOtMin)}`
    document.getElementById("kpi-alert-count").textContent = `${alertCount}件`
    document.getElementById("kpi-alert-sub").textContent =
      alertCount > 0 ? "単日2h超残業・休憩不足・打刻漏れ" : "異常・打刻漏れなし"

    const month = document.getElementById("filter-month").value
    document.getElementById("summary-period-label").textContent = month
      ? `対象月：${month} のメンバー別集計＆36協定・残業チェック`
      : "全期間のメンバー別集計＆残業チェック（対象月フィルタで月次切替）"

    const summaries = buildMemberSummaries()
    const grid = document.getElementById("member-summary-grid")
    if (summaries.length === 0) {
      grid.innerHTML = `<div class="empty-state">メンバーが登録されていません。</div>`
      return
    }

    grid.innerHTML = summaries
      .map((s) => {
        const otH = s.totalOtMin / 60
        const pct = Math.min(100, Math.round((otH / Math.max(1, s.limit)) * 100))
        const cardCls = s.level === "danger" ? "is-danger" : s.level === "warn" ? "is-warn" : ""
        const badgeCls =
          s.level === "danger" ? "badge-danger" : s.level === "warn" ? "badge-warn" : "badge-ok"
        const barCls = s.level === "danger" ? "is-danger" : s.level === "warn" ? "is-warn" : ""
        return `
          <div class="summary-card ${cardCls}">
            <div class="summary-top">
              <div>
                <div class="summary-name">${escapeHtml(s.member.name)}</div>
                <div class="summary-dept">${escapeHtml(s.member.dept)} ／ ${escapeHtml(s.member.employmentType)}（所定${s.member.scheduledHours}h）</div>
              </div>
              <span class="badge ${badgeCls}">${escapeHtml(s.statusLabel)}</span>
            </div>
            <div class="summary-metrics">
              <span>出勤：<strong>${s.workDays}日</strong></span>
              <span>有給：<strong>${s.leaveDays}日</strong></span>
              <span>実働：<strong>${formatHours(s.totalWorkMin)}</strong></span>
              <span>残業：<strong>${formatHours(s.totalOtMin)}</strong> / 警告基準 ${s.limit}h</span>
            </div>
            <div class="summary-bar-track" aria-hidden="true">
              <div class="summary-bar-fill ${barCls}" style="width: ${pct}%"></div>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderRecordList() {
    const filtered = getFilteredRecords()
    document.getElementById("record-list-meta").textContent =
      `表示中：${filtered.length}件（全${state.records.length}件）`

    const container = document.getElementById("record-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する勤怠レコードがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((r) => {
        const mem = findMember(r.memberId)
        const name = mem ? mem.name : r.memberNameSnapshot || "不明メンバー"
        const dept = mem ? mem.dept : "-"
        const calc = calcRecordMetrics(r)

        let statusBadgeCls = "badge-ok"
        if (r.status === "勤務中") statusBadgeCls = "badge-working"
        else if (r.status === "打刻漏れ確認") statusBadgeCls = "badge-danger"
        else if (r.status === "有給") statusBadgeCls = "badge-leave"

        const alerts = []
        if (calc.overtimeMinutes >= 120) {
          alerts.push(`<span class="badge badge-warn">残業2h超</span>`)
        }
        if (calc.breakWarning) {
          alerts.push(`<span class="badge badge-danger">法定休憩要確認</span>`)
        }
        if (calc.missingClock) {
          alerts.push(`<span class="badge badge-danger">退勤未打刻</span>`)
        }

        const timeLabel =
          r.status === "有給"
            ? "有給休暇（終日）"
            : `${r.clockIn || "--:--"} 〜 ${r.clockOut || "--:--"}（休憩 ${r.breakMinutes}分）`

        return `
          <article class="record-item">
            <div class="record-top">
              <div class="record-badges">
                <span class="badge ${statusBadgeCls}">${escapeHtml(r.status)}</span>
                <span class="badge badge-neutral">${escapeHtml(r.workType)}</span>
                ${alerts.join("")}
              </div>
              <div class="record-time-summary">
                ${r.status === "有給" ? "実働 0.0h" : `実働 ${formatHours(calc.workMinutes)} ／ 残業 ${formatHours(calc.overtimeMinutes)}`}
              </div>
            </div>
            <h3 class="record-title">${escapeHtml(formatDateWithWeekday(r.date))}｜${escapeHtml(name)}（${escapeHtml(dept)}）</h3>
            <div class="record-meta">
              <span>時刻：${escapeHtml(timeLabel)}</span>
            </div>
            ${r.memo ? `<div class="record-memo">メモ：${escapeHtml(r.memo)}</div>` : ""}
            <div class="record-actions">
              <button type="button" class="btn btn-sm" data-edit-rec="${escapeHtml(r.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-rec="${escapeHtml(r.id)}">削除</button>
            </div>
          </article>
        `
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("member-master-list").innerHTML = state.members
      .map(
        (m) => `
          <div class="master-item">
            <div class="master-item-info">
              <strong>${escapeHtml(m.name)}</strong>
              <div class="master-item-sub">
                部署：${escapeHtml(m.dept)} ／ ${escapeHtml(m.employmentType)} ／ 1日所定 ${m.scheduledHours}h ／ 月間残業警告 ${m.overtimeAlertHours}h
              </div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-del-member="${escapeHtml(m.id)}">削除</button>
          </div>
        `,
      )
      .join("")

    document.getElementById("worktype-master-list").innerHTML = state.workTypes
      .map(
        (w) => `
          <div class="master-item">
            <div class="master-item-info">
              <strong>${escapeHtml(w.name)}</strong>
              <div class="master-item-sub">
                標準：${escapeHtml(w.startTime)}〜${escapeHtml(w.endTime)}（休憩 ${w.breakMinutes}分）
              </div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-del-wt="${escapeHtml(w.id)}">削除</button>
          </div>
        `,
      )
      .join("")
  }

  function updateFormCalcPreview() {
    const preview = document.getElementById("calc-preview")
    const memberId = document.getElementById("rec-member").value
    const workType = document.getElementById("rec-worktype").value
    const status = document.getElementById("rec-status").value
    const clockIn = document.getElementById("rec-clock-in").value
    const clockOut = document.getElementById("rec-clock-out").value
    const breakMinutes = Number(document.getElementById("rec-break").value) || 0

    preview.classList.remove("is-warn")
    if (status === "有給" || workType === PAID_LEAVE_TYPE) {
      preview.textContent = "有給休暇として登録されます（実働0h・残業0h）。"
      return
    }
    const calc = calcRecordMetrics({
      memberId,
      workType,
      status,
      clockIn,
      clockOut,
      breakMinutes,
      date: document.getElementById("rec-date").value,
    })
    if (!clockIn || !clockOut) {
      preview.textContent = "出勤時刻と退勤時刻の両方を入力すると実働・残業を自動計算します。"
      return
    }
    const warnParts = []
    if (calc.breakWarning) {
      warnParts.push("法定休憩（6h超45分・8h超60分）が不足しています")
    }
    if (calc.overtimeMinutes >= 120) {
      warnParts.push("単日残業が2時間以上です")
    }
    if (warnParts.length > 0) {
      preview.classList.add("is-warn")
    }
    preview.textContent =
      `自動計算：実働 ${formatJpDuration(calc.workMinutes)}（${formatHours(calc.workMinutes)}）／ 残業 ${formatJpDuration(calc.overtimeMinutes)}（${formatHours(calc.overtimeMinutes)}）` +
      (warnParts.length > 0 ? ` ｜ 注意：${warnParts.join("・")}` : " ｜ 法定休憩チェックOK")
  }

  function resetRecordForm() {
    document.getElementById("record-form").reset()
    document.getElementById("edit-record-id").value = ""
    document.getElementById("form-heading").textContent = "勤怠レコードの新規登録"
    document.getElementById("btn-cancel-edit").classList.add("hidden")
    document.getElementById("rec-date").value = getTodayYMD()
    document.getElementById("rec-clock-in").value = "09:00"
    document.getElementById("rec-clock-out").value = "18:00"
    document.getElementById("rec-break").value = 60
    document.getElementById("rec-status").value = "確定"
    updateFormCalcPreview()
  }

  function renderAll() {
    renderSelects()
    renderPunchStatus()
    renderKpisAndSummary()
    renderRecordList()
    renderMasters()
    renderStorageBar()
  }

  /* ---------------- CSV Export ---------------- */

  function toCsv(header, rows) {
    return [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
  }

  function exportDailyCsv() {
    const header = [
      "日付",
      "氏名",
      "部署",
      "雇用形態",
      "勤務区分",
      "ステータス",
      "出勤時刻",
      "退勤時刻",
      "休憩(分)",
      "実働(分)",
      "実働(時間)",
      "残業(分)",
      "残業(時間)",
      "メモ",
    ]
    const rows = getFilteredRecords().map((r) => {
      const mem = findMember(r.memberId)
      const calc = calcRecordMetrics(r)
      return [
        r.date,
        mem ? mem.name : r.memberNameSnapshot,
        mem ? mem.dept : "",
        mem ? mem.employmentType : "",
        r.workType,
        r.status,
        r.clockIn,
        r.clockOut,
        r.breakMinutes,
        calc.workMinutes,
        (calc.workMinutes / 60).toFixed(2),
        calc.overtimeMinutes,
        (calc.overtimeMinutes / 60).toFixed(2),
        r.memo,
      ]
    })
    const csv = toCsv(header, rows)
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      `hrmos-daitai-daily-${getTodayYMD()}.csv`,
    )
    showToast("日次勤怠CSVをダウンロードしました。")
  }

  function exportSummaryCsv() {
    const month = document.getElementById("filter-month").value || "全期間"
    const header = [
      "集計期間",
      "氏名",
      "部署",
      "雇用形態",
      "出勤日数",
      "有給日数",
      "総実働(時間)",
      "総残業(時間)",
      "月間残業警告基準(時間)",
      "残業チェック判定",
    ]
    const rows = buildMemberSummaries().map((s) => [
      month,
      s.member.name,
      s.member.dept,
      s.member.employmentType,
      s.workDays,
      s.leaveDays,
      (s.totalWorkMin / 60).toFixed(2),
      (s.totalOtMin / 60).toFixed(2),
      s.limit,
      s.statusLabel,
    ])
    const csv = toCsv(header, rows)
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      `hrmos-daitai-summary-${getTodayYMD()}.csv`,
    )
    showToast("メンバー別月次集計CSVをダウンロードしました。")
  }

  /* ---------------- Event Listeners ---------------- */

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("punch-member").addEventListener("change", renderPunchStatus)

  document.getElementById("btn-clock-in").addEventListener("click", () => {
    const memberId = document.getElementById("punch-member").value
    const workType = document.getElementById("punch-worktype").value
    const member = findMember(memberId)
    if (!member) return
    const today = getTodayYMD()
    const nowTime = getCurrentTimeHHMM()
    const wt = state.workTypes.find((w) => w.name === workType)
    const existing = state.records.find((r) => r.memberId === memberId && r.date === today)
    if (existing) {
      if (
        !window.confirm(
          `${member.name}さんの本日分は登録済みです。出勤時刻を ${nowTime} で上書きしますか？`,
        )
      ) {
        return
      }
      existing.workType = workType
      existing.clockIn = nowTime
      existing.status = existing.clockOut ? "確定" : "勤務中"
      saveState(`${member.name}さんの出勤時刻を ${nowTime} に更新しました。`)
    } else {
      state.records.unshift({
        id: generateId("rec"),
        memberId: member.id,
        memberNameSnapshot: member.name,
        date: today,
        workType,
        clockIn: nowTime,
        clockOut: "",
        breakMinutes: wt ? wt.breakMinutes : 60,
        status: "勤務中",
        memo: "クイック出勤打刻",
      })
      saveState(`${member.name}さんの出勤を ${nowTime} で打刻しました。`)
    }
    renderAll()
  })

  document.getElementById("btn-clock-out").addEventListener("click", () => {
    const memberId = document.getElementById("punch-member").value
    const member = findMember(memberId)
    if (!member) return
    const today = getTodayYMD()
    const nowTime = getCurrentTimeHHMM()
    const existing = state.records.find((r) => r.memberId === memberId && r.date === today)
    if (!existing) {
      showToast(
        `${member.name}さんの本日の出勤打刻が見つかりません。先に出勤打刻を行ってください。`,
      )
      return
    }
    existing.clockOut = nowTime
    existing.status = "確定"
    saveState(`${member.name}さんの退勤を ${nowTime} で打刻しました。`)
    renderAll()
  })

  document.getElementById("btn-paid-leave").addEventListener("click", () => {
    const memberId = document.getElementById("punch-member").value
    const member = findMember(memberId)
    if (!member) return
    const today = getTodayYMD()
    const existing = state.records.find((r) => r.memberId === memberId && r.date === today)
    if (existing) {
      if (!window.confirm(`${member.name}さんの本日分を「有給休暇」へ変更しますか？`)) return
      existing.workType = PAID_LEAVE_TYPE
      existing.clockIn = ""
      existing.clockOut = ""
      existing.breakMinutes = 0
      existing.status = "有給"
      existing.memo = "年次有給休暇（クイック登録）"
    } else {
      state.records.unshift({
        id: generateId("rec"),
        memberId: member.id,
        memberNameSnapshot: member.name,
        date: today,
        workType: PAID_LEAVE_TYPE,
        clockIn: "",
        clockOut: "",
        breakMinutes: 0,
        status: "有給",
        memo: "年次有給休暇（クイック登録）",
      })
    }
    saveState(`${member.name}さんの本日を有給休暇として登録しました。`)
    renderAll()
  })

  document.getElementById("btn-quick-summary-csv").addEventListener("click", exportSummaryCsv)
  document.getElementById("btn-quick-new-record").addEventListener("click", () => {
    resetRecordForm()
    switchTab("form")
  })

  document.getElementById("filter-query").addEventListener("input", () => {
    renderKpisAndSummary()
    renderRecordList()
  })
  document.getElementById("filter-member").addEventListener("change", () => {
    renderKpisAndSummary()
    renderRecordList()
  })
  document.getElementById("filter-status").addEventListener("change", () => {
    renderKpisAndSummary()
    renderRecordList()
  })
  document.getElementById("filter-month").addEventListener("change", () => {
    renderKpisAndSummary()
    renderRecordList()
  })
  document.getElementById("btn-reset-filters").addEventListener("click", () => {
    document.getElementById("filter-query").value = ""
    document.getElementById("filter-member").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-month").value = ""
    renderKpisAndSummary()
    renderRecordList()
  })

  document.getElementById("record-list").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-edit-rec]")
    if (ed) {
      const target = state.records.find((r) => r.id === ed.dataset.editRec)
      if (!target) return
      document.getElementById("edit-record-id").value = target.id
      document.getElementById("rec-member").value = target.memberId
      document.getElementById("rec-date").value = target.date
      document.getElementById("rec-worktype").value = target.workType
      document.getElementById("rec-clock-in").value = target.clockIn
      document.getElementById("rec-clock-out").value = target.clockOut
      document.getElementById("rec-break").value = target.breakMinutes
      document.getElementById("rec-status").value = target.status
      document.getElementById("rec-memo").value = target.memo
      document.getElementById("form-heading").textContent =
        `勤怠レコードを編集：${target.date} ${target.memberNameSnapshot}`
      document.getElementById("btn-cancel-edit").classList.remove("hidden")
      updateFormCalcPreview()
      switchTab("form")
      return
    }
    const del = e.target.closest("[data-del-rec]")
    if (del) {
      const target = state.records.find((r) => r.id === del.dataset.delRec)
      if (!target) return
      if (!window.confirm(`${target.date}（${target.memberNameSnapshot}）の勤怠を削除しますか？`)) {
        return
      }
      state.records = state.records.filter((r) => r.id !== target.id)
      saveState("勤怠レコードを削除しました。")
      renderAll()
    }
  })
  ;[
    "rec-member",
    "rec-worktype",
    "rec-clock-in",
    "rec-clock-out",
    "rec-break",
    "rec-status",
    "rec-date",
  ].forEach((id) => {
    document.getElementById(id).addEventListener("change", updateFormCalcPreview)
    document.getElementById(id).addEventListener("input", updateFormCalcPreview)
  })

  document.getElementById("rec-worktype").addEventListener("change", (e) => {
    const val = e.target.value
    if (val === PAID_LEAVE_TYPE) {
      document.getElementById("rec-status").value = "有給"
      document.getElementById("rec-clock-in").value = ""
      document.getElementById("rec-clock-out").value = ""
      document.getElementById("rec-break").value = 0
    } else {
      const wt = state.workTypes.find((w) => w.name === val)
      if (wt && !document.getElementById("edit-record-id").value) {
        document.getElementById("rec-clock-in").value = wt.startTime
        document.getElementById("rec-clock-out").value = wt.endTime
        document.getElementById("rec-break").value = wt.breakMinutes
      }
    }
    updateFormCalcPreview()
  })

  document.getElementById("record-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-record-id").value
    const memberId = document.getElementById("rec-member").value
    const member = findMember(memberId)
    const status = document.getElementById("rec-status").value
    const workType = document.getElementById("rec-worktype").value
    const isLeave = status === "有給" || workType === PAID_LEAVE_TYPE

    const payload = {
      id: editId || generateId("rec"),
      memberId,
      memberNameSnapshot: member ? member.name : "メンバー",
      date: document.getElementById("rec-date").value,
      workType: isLeave ? PAID_LEAVE_TYPE : workType,
      clockIn: isLeave ? "" : document.getElementById("rec-clock-in").value,
      clockOut: isLeave ? "" : document.getElementById("rec-clock-out").value,
      breakMinutes: isLeave
        ? 0
        : Math.max(0, Number(document.getElementById("rec-break").value) || 0),
      status: isLeave ? "有給" : status,
      memo: document.getElementById("rec-memo").value.trim(),
    }

    const idx = state.records.findIndex((r) => r.id === payload.id)
    if (idx >= 0) {
      state.records[idx] = payload
      saveState("勤怠レコードを更新しました。")
    } else {
      state.records.unshift(payload)
      saveState("勤怠レコードを登録しました。")
    }
    resetRecordForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("btn-reset-record-form").addEventListener("click", resetRecordForm)
  document.getElementById("btn-cancel-edit").addEventListener("click", () => {
    resetRecordForm()
    switchTab("list")
  })

  /* Masters */
  document.getElementById("member-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("new-member-name").value.trim()
    const dept = document.getElementById("new-member-dept").value.trim()
    if (!name || !dept) return
    state.members.push({
      id: generateId("mem"),
      name,
      dept,
      employmentType: document.getElementById("new-member-emp").value,
      scheduledHours: Math.max(1, Number(document.getElementById("new-member-hours").value) || 8),
      overtimeAlertHours: Math.max(
        5,
        Number(document.getElementById("new-member-ot-limit").value) || 35,
      ),
    })
    document.getElementById("member-form").reset()
    document.getElementById("new-member-hours").value = 8
    document.getElementById("new-member-ot-limit").value = 35
    saveState("チームメンバーを追加しました。")
    renderAll()
  })

  document.getElementById("member-master-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-member]")
    if (!btn) return
    if (state.members.length <= 1) {
      showToast("メンバーは最低1名必要です。")
      return
    }
    state.members = state.members.filter((m) => m.id !== btn.dataset.delMember)
    saveState("チームメンバーを削除しました。")
    renderAll()
  })

  document.getElementById("worktype-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("new-wt-name").value.trim()
    if (!name) return
    state.workTypes.push({
      id: generateId("wt"),
      name,
      startTime: document.getElementById("new-wt-start").value,
      endTime: document.getElementById("new-wt-end").value,
      breakMinutes: Math.max(0, Number(document.getElementById("new-wt-break").value) || 0),
    })
    document.getElementById("worktype-form").reset()
    document.getElementById("new-wt-start").value = "09:00"
    document.getElementById("new-wt-end").value = "18:00"
    document.getElementById("new-wt-break").value = 60
    saveState("勤務区分を追加しました。")
    renderAll()
  })

  document.getElementById("worktype-master-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-wt]")
    if (!btn) return
    if (state.workTypes.length <= 1) {
      showToast("勤務区分は最低1件必要です。")
      return
    }
    state.workTypes = state.workTypes.filter((w) => w.id !== btn.dataset.delWt)
    saveState("勤務区分を削除しました。")
    renderAll()
  })

  /* Data & FS Controls */
  document.getElementById("btn-pick-folder-top").addEventListener("click", connectFolder)
  document.getElementById("btn-pick-folder-data").addEventListener("click", connectFolder)
  document.getElementById("btn-reconnect-folder-top").addEventListener("click", reconnectFolder)
  document.getElementById("btn-reconnect-folder-data").addEventListener("click", reconnectFolder)
  document.getElementById("btn-disconnect-folder-top").addEventListener("click", disconnectFolder)
  document.getElementById("btn-disconnect-folder-data").addEventListener("click", disconnectFolder)

  document.getElementById("btn-export-daily-csv").addEventListener("click", exportDailyCsv)
  document.getElementById("btn-export-summary-csv").addEventListener("click", exportSummaryCsv)

  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadBlob(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
      `hrmos-daitai-backup-${getTodayYMD()}.json`,
    )
    showToast("JSONバックアップを書き出しました。")
  })

  document.getElementById("input-import-json").addEventListener("change", async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!parsed || !Array.isArray(parsed.records)) {
        showToast("対応していないJSON形式です。")
        return
      }
      if (!window.confirm("現在のデータを上書きしてJSONバックアップを復元しますか？")) return
      state = normalizeState(parsed)
      saveState("JSONからデータを復元しました。")
      renderAll()
    } catch {
      showToast("JSONの読み込みに失敗しました。")
    } finally {
      e.target.value = ""
    }
  })

  document.getElementById("btn-reseed-sample").addEventListener("click", () => {
    if (!window.confirm("現在の勤怠データ・マスタを破棄し、初期サンプル（6件）へ戻しますか？")) {
      return
    }
    state = createSeedState()
    saveState("初期サンプルデータ（6件）を再投入しました。")
    resetRecordForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("btn-reset-all").addEventListener("click", () => {
    if (!window.confirm("登録済みの勤怠レコードをすべて0件に初期化します。よろしいですか？")) {
      return
    }
    state = createEmptyRecordsState()
    saveState("勤怠レコードを0件に初期化しました。")
    resetRecordForm()
    renderAll()
    switchTab("list")
  })

  /* ---------------- Clock & Boot ---------------- */
  function startClock() {
    const el = document.getElementById("header-clock")
    if (!el) return
    const tick = () => {
      el.textContent = getCurrentTimeHHMMSS()
    }
    tick()
    setInterval(tick, 1000)
  }

  loadState()
  startClock()
  renderAll()
  resetRecordForm()
  restoreSavedFolderHandle()
})()
