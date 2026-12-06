;(() => {
  "use strict"

  const STORAGE_KEY = "mf_kintai_daitai_v1"
  const IDB_NAME = "mf_kintai_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const AUTO_SAVE_FILE = "mf-kintai-daitai-data.json"

  const WORK_TYPES = [
    "通常出勤",
    "テレワーク",
    "時差出勤",
    "休日出勤",
    "有給休暇",
    "半休（午後）",
    "欠勤",
  ]

  const DEFAULT_MEMBERS = [
    { name: "山田 拓也", dept: "営業部" },
    { name: "中村 美穂", dept: "開発部" },
    { name: "小林 蓮", dept: "開発部" },
    { name: "加藤 結衣", dept: "管理部" },
  ]

  function createSampleRecords() {
    return [
      {
        id: "att-1001",
        date: "2026-04-06",
        member: "山田 拓也",
        workType: "通常出勤",
        clockIn: "08:55",
        clockOut: "18:30",
        breakMinutes: 60,
        note: "名古屋市内 取引先2社訪問（定時＋35分）",
      },
      {
        id: "att-1002",
        date: "2026-04-06",
        member: "中村 美穂",
        workType: "テレワーク",
        clockIn: "09:00",
        clockOut: "20:15",
        breakMinutes: 60,
        note: "新機能リリース前の結合テスト対応（残業2.25h）",
      },
      {
        id: "att-1003",
        date: "2026-04-07",
        member: "小林 蓮",
        workType: "テレワーク",
        clockIn: "09:30",
        clockOut: "",
        breakMinutes: 60,
        note: "退勤打刻漏れ（翌日確認待ち）",
      },
      {
        id: "att-1004",
        date: "2026-04-07",
        member: "加藤 結衣",
        workType: "有給休暇",
        clockIn: "",
        clockOut: "",
        breakMinutes: 0,
        note: "私用のため全休取得（事前承認済）",
      },
      {
        id: "att-1005",
        date: "2026-04-08",
        member: "中村 美穂",
        workType: "時差出勤",
        clockIn: "08:00",
        clockOut: "19:30",
        breakMinutes: 60,
        note: "顧客向け導入説明会リハーサル＆障害調査（残業2.5h）",
      },
      {
        id: "att-1006",
        date: "2026-04-11",
        member: "山田 拓也",
        workType: "休日出勤",
        clockIn: "10:00",
        clockOut: "16:00",
        breakMinutes: 60,
        note: "展示会ブース設営対応（振替休日は翌週取得予定）",
      },
    ]
  }

  function createDefaultState() {
    return {
      version: 1,
      rules: {
        standardHours: 8,
        defaultBreakMinutes: 60,
        warnOvertimeHours: 35,
        dangerOvertimeHours: 45,
      },
      members: DEFAULT_MEMBERS.map((m) => ({ ...m })),
      records: createSampleRecords(),
    }
  }

  let state = createDefaultState()
  let selectedAlertChip = ""
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let toastTimer = null

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function getTodayStr() {
    const d = new Date()
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function getNowTimeStr() {
    const d = new Date()
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }

  function parseTimeToMinutes(hhmm) {
    if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null
    const [h, m] = hhmm.split(":").map(Number)
    return h * 60 + m
  }

  function evaluateRecord(rec) {
    if (rec.workType === "有給休暇" || rec.workType === "欠勤") {
      return {
        workMinutes: 0,
        overtimeMinutes: 0,
        status: "ok",
        label: rec.workType,
      }
    }

    const inMin = parseTimeToMinutes(rec.clockIn)
    const outMin = parseTimeToMinutes(rec.clockOut)
    if (inMin === null && outMin === null) {
      return { workMinutes: 0, overtimeMinutes: 0, status: "danger", label: "未打刻" }
    }
    if (inMin !== null && outMin === null) {
      return { workMinutes: 0, overtimeMinutes: 0, status: "danger", label: "退勤打刻漏れ" }
    }
    if (inMin === null && outMin !== null) {
      return { workMinutes: 0, overtimeMinutes: 0, status: "danger", label: "出勤打刻漏れ" }
    }

    let span = outMin - inMin
    if (span < 0) span += 24 * 60
    const brk = Math.max(0, Number(rec.breakMinutes) || 0)
    const workMinutes = Math.max(0, span - brk)
    const stdMinutes =
      rec.workType === "半休（午後）"
        ? Math.round((state.rules.standardHours * 60) / 2)
        : Math.round(state.rules.standardHours * 60)
    const overtimeMinutes =
      rec.workType === "休日出勤" ? workMinutes : Math.max(0, workMinutes - stdMinutes)

    if (overtimeMinutes >= 120) {
      return { workMinutes, overtimeMinutes, status: "warn", label: "長時間残業注意" }
    }
    return { workMinutes, overtimeMinutes, status: "ok", label: "正常" }
  }

  function formatHours(minutes) {
    return (minutes / 60).toFixed(2) + "h"
  }

  function getMemberDept(name) {
    const found = state.members.find((m) => m.name === name)
    return found ? found.dept : "未設定"
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2800)
  }

  // IndexedDB Handle Persistence
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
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

  async function clearHandleFromIdb() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  function serializeState() {
    return JSON.stringify(
      {
        app: "mf-kintai-daitai",
        savedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2,
    )
  }

  async function writeStateToFolder(showSuccessToast = false) {
    if (!dirHandle || !folderConnected) return false
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        folderConnected = false
        folderNeedsReconnect = true
        updateStorageBar()
        return false
      }
      const fh = await dirHandle.getFileHandle(AUTO_SAVE_FILE, { create: true })
      const writable = await fh.createWritable()
      await writable.write(serializeState())
      await writable.close()
      if (showSuccessToast) showToast(`フォルダ「${dirHandle.name}」に保存しました`)
      updateStorageBar()
      return true
    } catch {
      folderConnected = false
      folderNeedsReconnect = true
      updateStorageBar()
      return false
    }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, serializeState())
    } catch {
      // ignore
    }
    if (folderConnected && dirHandle) {
      writeStateToFolder(false)
    }
  }

  function normalizeLoadedData(parsed) {
    const raw = parsed && parsed.data ? parsed.data : parsed
    if (!raw || !Array.isArray(raw.records)) return null
    return {
      version: 1,
      rules: {
        standardHours: Number(raw.rules?.standardHours) || 8,
        defaultBreakMinutes: Number(raw.rules?.defaultBreakMinutes) ?? 60,
        warnOvertimeHours: Number(raw.rules?.warnOvertimeHours) || 35,
        dangerOvertimeHours: Number(raw.rules?.dangerOvertimeHours) || 45,
      },
      members:
        Array.isArray(raw.members) && raw.members.length > 0
          ? raw.members.map((m) => ({
              name: m.name || "名称未設定",
              dept: m.dept || "未設定",
            }))
          : DEFAULT_MEMBERS.map((m) => ({ ...m })),
      records: raw.records.map((r, i) => ({
        id: r.id || `att-${Date.now()}-${i}`,
        date: r.date || getTodayStr(),
        member: r.member || DEFAULT_MEMBERS[0].name,
        workType: WORK_TYPES.includes(r.workType) ? r.workType : "通常出勤",
        clockIn: r.clockIn || "",
        clockOut: r.clockOut || "",
        breakMinutes: Math.max(0, Number(r.breakMinutes) || 0),
        note: r.note || "",
      })),
    }
  }

  function loadStateFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const normalized = normalizeLoadedData(JSON.parse(raw))
      if (normalized) state = normalized
    } catch {
      // keep default
    }
  }

  async function initFolderConnection() {
    if (!("showDirectoryPicker" in window)) {
      updateStorageBar()
      return
    }
    const saved = await loadHandleFromIdb()
    if (!saved) {
      updateStorageBar()
      return
    }
    dirHandle = saved
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      folderConnected = perm === "granted"
      folderNeedsReconnect = !folderConnected
    } catch {
      folderConnected = false
      folderNeedsReconnect = true
    }
    updateStorageBar()
  }

  async function connectFolder() {
    if (!("showDirectoryPicker" in window)) {
      showToast("お使いのブラウザはPCフォルダ自動保存に未対応です（PC版Chrome / Edge推奨）")
      return
    }
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToIdb(dirHandle)
      await writeStateToFolder(true)
      updateStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ接続に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder(true)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続に失敗しました")
    }
    updateStorageBar()
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await clearHandleFromIdb()
    updateStorageBar()
    showToast("PCフォルダ連携を解除しました")
  }

  function updateStorageBar() {
    const bar = document.getElementById("storageBar")
    const statusText = document.getElementById("storageStatusText")
    const dataStatus = document.getElementById("dataFolderStatus")
    const barConnect = document.getElementById("barConnectFolderBtn")
    const barReconnect = document.getElementById("barReconnectFolderBtn")
    const barSaveNow = document.getElementById("barSaveNowBtn")
    const dataConnect = document.getElementById("dataConnectFolderBtn")
    const dataReconnect = document.getElementById("dataReconnectFolderBtn")
    const dataSaveNow = document.getElementById("dataSaveNowBtn")
    const dataDisconnect = document.getElementById("dataDisconnectFolderBtn")

    bar.classList.remove("is-folder", "is-warning")
    if (folderConnected && dirHandle) {
      bar.classList.add("is-folder")
      const msg = `保存先：PCフォルダ「${dirHandle.name}」＋ localStorage に自動保存中`
      statusText.textContent = msg
      dataStatus.textContent = `${msg}（ファイル名：${AUTO_SAVE_FILE}）`
      barConnect.textContent = "フォルダ変更"
      barReconnect.classList.add("hidden")
      barSaveNow.classList.remove("hidden")
      dataConnect.textContent = "フォルダを変更"
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (folderNeedsReconnect && dirHandle) {
      bar.classList.add("is-warning")
      const msg = `保存先：localStorage（PCフォルダ「${dirHandle.name}」は再接続待ち）`
      statusText.textContent = msg
      dataStatus.textContent = msg
      barConnect.textContent = "別フォルダを選択"
      barReconnect.classList.remove("hidden")
      barSaveNow.classList.add("hidden")
      dataConnect.textContent = "別フォルダを選択"
      dataReconnect.classList.remove("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else {
      const msg = "保存先：ブラウザ内（localStorage）に自動保存中"
      statusText.textContent = msg
      dataStatus.textContent =
        "showDirectoryPicker" in window
          ? "現在の保存先：ブラウザ内（localStorage）のみ。PCフォルダを選ぶと自動バックアップされます。"
          : "現在の保存先：ブラウザ内（localStorage）のみ（このブラウザはPCフォルダ自動保存未対応のためJSON書き出しをご利用ください）。"
      barConnect.textContent = "PCフォルダ自動保存を選択"
      barReconnect.classList.add("hidden")
      barSaveNow.classList.add("hidden")
      dataConnect.textContent = "保存フォルダを選択"
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  // Clock
  function startClock() {
    const el = document.getElementById("headerClock")
    const tick = () => {
      const d = new Date()
      el.textContent = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
    }
    tick()
    setInterval(tick, 1000)
  }

  // Tab Switch
  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Quick Punch
  function updatePunchStatusNote() {
    const member = document.getElementById("punchMember").value
    const today = getTodayStr()
    const rec = state.records.find((r) => r.date === today && r.member === member)
    const noteEl = document.getElementById("punchStatusNote")
    if (!rec) {
      noteEl.textContent = `本日（${today}）の「${member}」の打刻はまだありません。`
    } else {
      noteEl.textContent = `本日（${today}）の「${member}」：${rec.workType} ／ 出勤 ${rec.clockIn || "--:--"} ／ 退勤 ${rec.clockOut || "--:--"}`
    }
  }

  function handleQuickPunch(type) {
    const member = document.getElementById("punchMember").value
    const workType = document.getElementById("punchWorkType").value
    const today = getTodayStr()
    const nowTime = getNowTimeStr()
    let rec = state.records.find((r) => r.date === today && r.member === member)

    if (type === "paid") {
      if (rec) {
        rec.workType = "有給休暇"
        rec.clockIn = ""
        rec.clockOut = ""
        rec.breakMinutes = 0
        rec.note = "ワンクリック有給登録"
      } else {
        state.records.unshift({
          id: `att-${Date.now()}`,
          date: today,
          member,
          workType: "有給休暇",
          clockIn: "",
          clockOut: "",
          breakMinutes: 0,
          note: "ワンクリック有給登録",
        })
      }
      persistState()
      renderAll()
      showToast(`${member} の本日分を「有給休暇」で登録しました`)
      return
    }

    if (type === "in") {
      if (rec) {
        rec.clockIn = nowTime
        rec.workType = workType
      } else {
        state.records.unshift({
          id: `att-${Date.now()}`,
          date: today,
          member,
          workType,
          clockIn: nowTime,
          clockOut: "",
          breakMinutes: state.rules.defaultBreakMinutes,
          note: "ワンクリック出勤打刻",
        })
      }
      persistState()
      renderAll()
      showToast(`${member} の出勤打刻（${nowTime}）を記録しました`)
    } else if (type === "out") {
      if (rec) {
        rec.clockOut = nowTime
      } else {
        state.records.unshift({
          id: `att-${Date.now()}`,
          date: today,
          member,
          workType,
          clockIn: "",
          clockOut: nowTime,
          breakMinutes: state.rules.defaultBreakMinutes,
          note: "ワンクリック退勤打刻（出勤時刻要確認）",
        })
      }
      persistState()
      renderAll()
      showToast(`${member} の退勤打刻（${nowTime}）を記録しました`)
    }
  }

  // Filters & Rendering
  function populateSelects() {
    const memberNames = state.members.map((m) => m.name)

    const fillSelect = (id, options, includeAllLabel) => {
      const sel = document.getElementById(id)
      const prev = sel.value
      sel.innerHTML =
        (includeAllLabel ? `<option value="">${escapeHtml(includeAllLabel)}</option>` : "") +
        options.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")
      if (options.includes(prev)) sel.value = prev
    }

    fillSelect("punchMember", memberNames, null)
    fillSelect(
      "punchWorkType",
      WORK_TYPES.filter((w) => w !== "有給休暇" && w !== "欠勤"),
      null,
    )
    fillSelect("filterMember", memberNames, "すべてのメンバー")
    fillSelect("filterWorkType", WORK_TYPES, "すべて")
    fillSelect("inputMember", memberNames, null)
    fillSelect("inputWorkType", WORK_TYPES, null)

    const months = Array.from(
      new Set(state.records.map((r) => (r.date || "").slice(0, 7)).filter(Boolean)),
    ).sort((a, b) => b.localeCompare(a))
    fillSelect("filterMonth", months, "すべての月")
  }

  function getFilteredRecords() {
    const q = (document.getElementById("filterSearch").value || "").trim().toLowerCase()
    const month = document.getElementById("filterMonth").value
    const member = document.getElementById("filterMember").value
    const workType = document.getElementById("filterWorkType").value

    return state.records
      .filter((r) => {
        const ev = evaluateRecord(r)
        if (selectedAlertChip === "alert" && ev.status === "ok") return false
        if (selectedAlertChip === "missing" && ev.status !== "danger") return false
        if (selectedAlertChip === "overtime" && ev.overtimeMinutes <= 0) return false
        if (month && !(r.date || "").startsWith(month)) return false
        if (member && r.member !== member) return false
        if (workType && r.workType !== workType) return false
        if (q) {
          const hay = [r.member, getMemberDept(r.member), r.workType, r.note, r.date]
            .join(" ")
            .toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
  }

  function renderAlertChips() {
    const all = state.records.length
    const alerts = state.records.filter((r) => evaluateRecord(r).status !== "ok").length
    const missing = state.records.filter((r) => evaluateRecord(r).status === "danger").length
    const ot = state.records.filter((r) => evaluateRecord(r).overtimeMinutes > 0).length

    const items = [
      { key: "", label: `すべて (${all})` },
      { key: "alert", label: `要確認・残業注意 (${alerts})` },
      { key: "missing", label: `打刻漏れ (${missing})` },
      { key: "overtime", label: `残業あり (${ot})` },
    ]
    document.getElementById("alertChips").innerHTML = items
      .map(
        (it) =>
          `<button type="button" class="chip ${selectedAlertChip === it.key ? "active" : ""}" data-chip="${escapeHtml(it.key)}">${escapeHtml(it.label)}</button>`,
      )
      .join("")
  }

  function renderListAndSummary() {
    const filtered = getFilteredRecords()

    let totalWorkMin = 0
    let totalOtMin = 0
    let alertCount = 0
    let workDays = 0
    let paidDays = 0

    filtered.forEach((r) => {
      const ev = evaluateRecord(r)
      totalWorkMin += ev.workMinutes
      totalOtMin += ev.overtimeMinutes
      if (ev.status !== "ok") alertCount += 1
      if (r.workType === "有給休暇") paidDays += 1
      else if (r.workType !== "欠勤") workDays += 1
    })

    document.getElementById("kpiCount").textContent = `${filtered.length}件`
    document.getElementById("kpiCountSub").textContent = `出勤系 ${workDays}件 / 有給 ${paidDays}件`
    document.getElementById("kpiWorkHours").textContent = formatHours(totalWorkMin)
    document.getElementById("kpiOvertimeHours").textContent = formatHours(totalOtMin)
    document.getElementById("kpiAlertCount").textContent = `${alertCount}件`
    document.getElementById("listCountText").textContent =
      `${filtered.length}件表示 / 全${state.records.length}件`

    // Member Monthly Summary
    const summaryEl = document.getElementById("memberSummaryGrid")
    summaryEl.innerHTML = state.members
      .map((m) => {
        const recs = filtered.filter((r) => r.member === m.name)
        let wMin = 0
        let oMin = 0
        let days = 0
        let paid = 0
        let missing = 0
        recs.forEach((r) => {
          const ev = evaluateRecord(r)
          wMin += ev.workMinutes
          oMin += ev.overtimeMinutes
          if (r.workType === "有給休暇") paid += 1
          else if (r.workType !== "欠勤") days += 1
          if (ev.status === "danger") missing += 1
        })
        const otHours = oMin / 60
        let badge = `<span class="badge badge-ok">基準内</span>`
        if (otHours >= state.rules.dangerOvertimeHours) {
          badge = `<span class="badge badge-danger">残業警戒 (${state.rules.dangerOvertimeHours}h超)</span>`
        } else if (otHours >= state.rules.warnOvertimeHours) {
          badge = `<span class="badge badge-warn">残業注意 (${state.rules.warnOvertimeHours}h超)</span>`
        } else if (missing > 0) {
          badge = `<span class="badge badge-danger">打刻漏れ ${missing}件</span>`
        }

        return `
          <div class="member-summary-card">
            <div class="member-summary-head">
              <div><strong>${escapeHtml(m.name)}</strong> <span class="cell-sub">(${escapeHtml(m.dept)})</span></div>
              ${badge}
            </div>
            <div class="member-summary-metrics">
              <div class="metric-box"><span class="cell-sub">出勤</span><strong>${days}日</strong></div>
              <div class="metric-box"><span class="cell-sub">有給</span><strong>${paid}日</strong></div>
              <div class="metric-box"><span class="cell-sub">総実働</span><strong>${formatHours(wMin)}</strong></div>
              <div class="metric-box"><span class="cell-sub">総残業</span><strong>${formatHours(oMin)}</strong></div>
            </div>
          </div>
        `
      })
      .join("")

    // Table & Mobile Cards
    const tbody = document.getElementById("attendanceTableBody")
    const mobile = document.getElementById("attendanceMobileCards")
    const empty = document.getElementById("attendanceEmptyState")

    if (filtered.length === 0) {
      tbody.innerHTML = ""
      mobile.innerHTML = ""
      empty.classList.remove("hidden")
      return
    }
    empty.classList.add("hidden")

    tbody.innerHTML = filtered
      .map((r) => {
        const ev = evaluateRecord(r)
        const badgeCls =
          ev.status === "danger" ? "badge-danger" : ev.status === "warn" ? "badge-warn" : "badge-ok"
        return `
          <tr>
            <td>
              <div class="cell-main">${escapeHtml(r.date)}</div>
              <div class="cell-sub">${escapeHtml(r.member)}（${escapeHtml(getMemberDept(r.member))}）</div>
            </td>
            <td><span class="badge badge-info">${escapeHtml(r.workType)}</span></td>
            <td>
              <div class="cell-main">${escapeHtml(r.clockIn || "--:--")} 〜 ${escapeHtml(r.clockOut || "--:--")}</div>
              <div class="cell-sub">休憩 ${r.breakMinutes}分</div>
            </td>
            <td class="num"><strong>${formatHours(ev.workMinutes)}</strong></td>
            <td class="num">${formatHours(ev.overtimeMinutes)}</td>
            <td><span class="badge ${badgeCls}">${escapeHtml(ev.label)}</span></td>
            <td><div class="cell-sub">${escapeHtml(r.note || "-")}</div></td>
            <td>
              <div class="btn-row">
                <button type="button" class="btn btn-xs" data-action="edit" data-id="${escapeHtml(r.id)}">修正</button>
                <button type="button" class="btn btn-xs btn-danger" data-action="delete" data-id="${escapeHtml(r.id)}">削除</button>
              </div>
            </td>
          </tr>
        `
      })
      .join("")

    mobile.innerHTML = filtered
      .map((r) => {
        const ev = evaluateRecord(r)
        const badgeCls =
          ev.status === "danger" ? "badge-danger" : ev.status === "warn" ? "badge-warn" : "badge-ok"
        return `
          <article class="att-card">
            <div class="att-card-top">
              <div>
                <strong>${escapeHtml(r.date)}</strong> ${escapeHtml(r.member)}
              </div>
              <span class="badge ${badgeCls}">${escapeHtml(ev.label)}</span>
            </div>
            <div class="att-card-meta">
              <span class="badge badge-info">${escapeHtml(r.workType)}</span>
              <span>🕒 ${escapeHtml(r.clockIn || "--:--")}〜${escapeHtml(r.clockOut || "--:--")}（休憩${r.breakMinutes}分）</span>
              <span>実働 <strong>${formatHours(ev.workMinutes)}</strong></span>
              <span>残業 <strong>${formatHours(ev.overtimeMinutes)}</strong></span>
            </div>
            ${r.note ? `<div class="cell-sub" style="margin-bottom:8px;">📝 ${escapeHtml(r.note)}</div>` : ""}
            <div class="btn-row">
              <button type="button" class="btn btn-xs" data-action="edit" data-id="${escapeHtml(r.id)}">修正</button>
              <button type="button" class="btn btn-xs btn-danger" data-action="delete" data-id="${escapeHtml(r.id)}">削除</button>
            </div>
          </article>
        `
      })
      .join("")
  }

  // Form
  function updateCalcPreview() {
    const temp = {
      workType: document.getElementById("inputWorkType").value,
      clockIn: document.getElementById("inputClockIn").value,
      clockOut: document.getElementById("inputClockOut").value,
      breakMinutes: Number(document.getElementById("inputBreakMinutes").value) || 0,
    }
    const ev = evaluateRecord(temp)
    document.getElementById("calcPreview").innerHTML =
      `実働時間：<strong>${formatHours(ev.workMinutes)}</strong> ／ 残業時間：<strong>${formatHours(ev.overtimeMinutes)}</strong>（判定：${escapeHtml(ev.label)}）`
  }

  function resetForm(goTab = false) {
    document.getElementById("editId").value = ""
    document.getElementById("formTitle").textContent = "勤怠登録・打刻修正"
    document.getElementById("formSubmitBtn").textContent = "この内容で保存する"
    document.getElementById("inputDate").value = getTodayStr()
    if (state.members.length > 0)
      document.getElementById("inputMember").value = state.members[0].name
    document.getElementById("inputWorkType").value = "通常出勤"
    document.getElementById("inputClockIn").value = "09:00"
    document.getElementById("inputClockOut").value = "18:00"
    document.getElementById("inputBreakMinutes").value = String(state.rules.defaultBreakMinutes)
    document.getElementById("inputNote").value = ""
    updateCalcPreview()
    if (goTab) switchTab("form")
  }

  function openEditForm(id) {
    const rec = state.records.find((r) => r.id === id)
    if (!rec) return
    document.getElementById("editId").value = rec.id
    document.getElementById("formTitle").textContent = "勤怠レコードの修正"
    document.getElementById("formSubmitBtn").textContent = "修正を保存する"
    document.getElementById("inputDate").value = rec.date
    document.getElementById("inputMember").value = rec.member
    document.getElementById("inputWorkType").value = rec.workType
    document.getElementById("inputClockIn").value = rec.clockIn
    document.getElementById("inputClockOut").value = rec.clockOut
    document.getElementById("inputBreakMinutes").value = String(rec.breakMinutes)
    document.getElementById("inputNote").value = rec.note
    updateCalcPreview()
    switchTab("form")
  }

  function handleFormSubmit(ev) {
    ev.preventDefault()
    const date = document.getElementById("inputDate").value
    const member = document.getElementById("inputMember").value
    if (!date || !member) {
      showToast("日付とメンバーを入力してください")
      return
    }

    const editId = document.getElementById("editId").value
    const rec = {
      id: editId || `att-${Date.now()}`,
      date,
      member,
      workType: document.getElementById("inputWorkType").value,
      clockIn: document.getElementById("inputClockIn").value,
      clockOut: document.getElementById("inputClockOut").value,
      breakMinutes: Math.max(0, Number(document.getElementById("inputBreakMinutes").value) || 0),
      note: document.getElementById("inputNote").value.trim(),
    }

    if (editId) {
      const idx = state.records.findIndex((r) => r.id === editId)
      if (idx >= 0) state.records[idx] = rec
      showToast("勤怠レコードを修正しました")
    } else {
      state.records.unshift(rec)
      showToast("勤怠レコードを登録しました")
    }

    persistState()
    renderAll()
    resetForm(false)
    switchTab("list")
  }

  // Settings
  function renderSettings() {
    document.getElementById("settingStandardHours").value = String(state.rules.standardHours)
    document.getElementById("settingDefaultBreak").value = String(state.rules.defaultBreakMinutes)
    document.getElementById("settingWarnOvertime").value = String(state.rules.warnOvertimeHours)
    document.getElementById("settingDangerOvertime").value = String(state.rules.dangerOvertimeHours)

    document.getElementById("memberList").innerHTML = state.members
      .map(
        (m, idx) => `
        <li class="tag-item">
          <span><strong>${escapeHtml(m.name)}</strong>（${escapeHtml(m.dept)}）</span>
          <button type="button" class="btn btn-xs btn-danger" data-del-member="${idx}">削除</button>
        </li>
      `,
      )
      .join("")
  }

  // CSV & JSON
  function csvCell(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }

  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportMonthlyCsv() {
    const filtered = getFilteredRecords()
    const header = [
      "対象フィルタ月",
      "氏名",
      "部署",
      "出勤日数",
      "有給日数",
      "総実働時間(h)",
      "総残業時間(h)",
      "打刻漏れ件数",
    ]
    const monthLabel = document.getElementById("filterMonth").value || "全期間"
    const lines = [header.map(csvCell).join(",")]
    state.members.forEach((m) => {
      const recs = filtered.filter((r) => r.member === m.name)
      let wMin = 0
      let oMin = 0
      let days = 0
      let paid = 0
      let missing = 0
      recs.forEach((r) => {
        const ev = evaluateRecord(r)
        wMin += ev.workMinutes
        oMin += ev.overtimeMinutes
        if (r.workType === "有給休暇") paid += 1
        else if (r.workType !== "欠勤") days += 1
        if (ev.status === "danger") missing += 1
      })
      lines.push(
        [
          monthLabel,
          m.name,
          m.dept,
          days,
          paid,
          (wMin / 60).toFixed(2),
          (oMin / 60).toFixed(2),
          missing,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    const today = getTodayStr()
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      `mf-kintai-monthly-${today}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast("メンバー別 月次勤怠集計CSVを出力しました")
  }

  function exportDailyCsv() {
    if (state.records.length === 0) {
      showToast("出力対象の勤怠データがありません")
      return
    }
    const header = [
      "日付",
      "氏名",
      "部署",
      "勤務区分",
      "出勤時刻",
      "退勤時刻",
      "休憩(分)",
      "実働(h)",
      "残業(h)",
      "チェック判定",
      "備考",
    ]
    const lines = [header.map(csvCell).join(",")]
    state.records.forEach((r) => {
      const ev = evaluateRecord(r)
      lines.push(
        [
          r.date,
          r.member,
          getMemberDept(r.member),
          r.workType,
          r.clockIn,
          r.clockOut,
          r.breakMinutes,
          (ev.workMinutes / 60).toFixed(2),
          (ev.overtimeMinutes / 60).toFixed(2),
          ev.label,
          r.note,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      `mf-kintai-daily-${getTodayStr()}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`日次打刻明細CSV（${state.records.length}件）を出力しました`)
  }

  function exportJson() {
    downloadBlob(
      serializeState(),
      `mf-kintai-backup-${getTodayStr()}.json`,
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを書き出しました")
  }

  function handleImportJson(ev) {
    const file = ev.target.files && ev.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const normalized = normalizeLoadedData(JSON.parse(String(reader.result || "")))
        if (!normalized) {
          showToast("このアプリのJSON形式ではありません")
          return
        }
        if (
          !window.confirm(`JSONから ${normalized.records.length} 件の勤怠データを復元しますか？`)
        ) {
          return
        }
        state = normalized
        persistState()
        renderAll()
        showToast("JSONデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました")
      } finally {
        ev.target.value = ""
      }
    }
    reader.readAsText(file)
  }

  function renderAll() {
    populateSelects()
    updatePunchStatusNote()
    renderAlertChips()
    renderListAndSummary()
    renderSettings()
    updateCalcPreview()
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Storage
    document.getElementById("barConnectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("barReconnectFolderBtn").addEventListener("click", reconnectFolder)
    document
      .getElementById("barSaveNowBtn")
      .addEventListener("click", () => writeStateToFolder(true))
    document.getElementById("dataConnectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
    document
      .getElementById("dataSaveNowBtn")
      .addEventListener("click", () => writeStateToFolder(true))
    document.getElementById("dataDisconnectFolderBtn").addEventListener("click", disconnectFolder)

    // Quick Punch
    document.getElementById("punchMember").addEventListener("change", updatePunchStatusNote)
    document.getElementById("btnClockIn").addEventListener("click", () => handleQuickPunch("in"))
    document.getElementById("btnClockOut").addEventListener("click", () => handleQuickPunch("out"))
    document
      .getElementById("btnPaidLeave")
      .addEventListener("click", () => handleQuickPunch("paid"))
    document.getElementById("openNewFormBtn").addEventListener("click", () => resetForm(true))

    // Filters
    ;["filterSearch", "filterMonth", "filterMember", "filterWorkType"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderListAndSummary)
      document.getElementById(id).addEventListener("change", renderListAndSummary)
    })
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      document.getElementById("filterSearch").value = ""
      document.getElementById("filterMonth").value = ""
      document.getElementById("filterMember").value = ""
      document.getElementById("filterWorkType").value = ""
      selectedAlertChip = ""
      renderAlertChips()
      renderListAndSummary()
    })
    document.getElementById("alertChips").addEventListener("click", (ev) => {
      const chip = ev.target.closest(".chip")
      if (!chip) return
      selectedAlertChip = chip.dataset.chip || ""
      renderAlertChips()
      renderListAndSummary()
    })

    // Row Actions
    const onRowAction = (ev) => {
      const btn = ev.target.closest("button[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      if (action === "edit") openEditForm(id)
      else if (action === "delete") {
        const rec = state.records.find((r) => r.id === id)
        if (!rec) return
        if (!window.confirm(`${rec.date}（${rec.member}）の勤怠レコードを削除しますか？`)) return
        state.records = state.records.filter((r) => r.id !== id)
        persistState()
        renderAll()
        showToast("勤怠レコードを削除しました")
      }
    }
    document.getElementById("attendanceTableBody").addEventListener("click", onRowAction)
    document.getElementById("attendanceMobileCards").addEventListener("click", onRowAction)

    // Form
    document.getElementById("attendanceForm").addEventListener("submit", handleFormSubmit)
    document.getElementById("formResetBtn").addEventListener("click", () => resetForm(false))
    document.getElementById("formCancelBtn").addEventListener("click", () => switchTab("list"))
    ;["inputWorkType", "inputClockIn", "inputClockOut", "inputBreakMinutes"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateCalcPreview)
      document.getElementById(id).addEventListener("change", updateCalcPreview)
    })

    // Settings
    document.getElementById("saveRuleSettingsBtn").addEventListener("click", () => {
      state.rules.standardHours = Math.max(
        4,
        Number(document.getElementById("settingStandardHours").value) || 8,
      )
      state.rules.defaultBreakMinutes = Math.max(
        0,
        Number(document.getElementById("settingDefaultBreak").value) || 60,
      )
      state.rules.warnOvertimeHours = Math.max(
        5,
        Number(document.getElementById("settingWarnOvertime").value) || 35,
      )
      state.rules.dangerOvertimeHours = Math.max(
        10,
        Number(document.getElementById("settingDangerOvertime").value) || 45,
      )
      persistState()
      renderAll()
      showToast("勤務・残業アラート設定を保存しました")
    })

    document.getElementById("addMemberBtn").addEventListener("click", () => {
      const nameInp = document.getElementById("newMemberName")
      const deptInp = document.getElementById("newMemberDept")
      const name = nameInp.value.trim()
      const dept = deptInp.value.trim() || "未設定"
      if (!name || state.members.some((m) => m.name === name)) return
      state.members.push({ name, dept })
      nameInp.value = ""
      deptInp.value = ""
      persistState()
      renderAll()
      showToast(`メンバー「${name}」を追加しました`)
    })

    document.getElementById("memberList").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-del-member]")
      if (!btn) return
      if (state.members.length <= 1) {
        showToast("最低1名は残す必要があります")
        return
      }
      state.members.splice(Number(btn.dataset.delMember), 1)
      persistState()
      renderAll()
      showToast("メンバーを削除しました")
    })

    // Data Exports & Reset
    document.getElementById("quickMonthlyCsvBtn").addEventListener("click", exportMonthlyCsv)
    document.getElementById("exportMonthlyCsvBtn").addEventListener("click", exportMonthlyCsv)
    document.getElementById("exportDailyCsvBtn").addEventListener("click", exportDailyCsv)
    document.getElementById("exportJsonBtn").addEventListener("click", exportJson)
    document.getElementById("importJsonInput").addEventListener("change", handleImportJson)

    document.getElementById("resetSampleBtn").addEventListener("click", () => {
      if (!window.confirm("現在のデータを破棄し、サンプルデータ6件に初期化しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      resetForm(false)
      showToast("サンプルデータ6件に初期化しました")
    })

    document.getElementById("clearAllDataBtn").addEventListener("click", () => {
      if (
        !window.confirm("勤怠データをすべて削除して空にしますか？（メンバー設定は維持されます）")
      ) {
        return
      }
      state.records = []
      persistState()
      renderAll()
      showToast("勤怠データをすべて空にしました")
    })
  }

  // Boot
  loadStateFromLocalStorage()
  startClock()
  bindEvents()
  renderAll()
  resetForm(false)
  initFolderConnection()
})()
