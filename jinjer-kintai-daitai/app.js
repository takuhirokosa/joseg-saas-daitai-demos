;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_jinjer_kintai_daitai_v1"
  const FS_DB_NAME = "jinjer-kintai-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "jinjer-kintai-daitai-data.json"

  const REQ_STATUS = {
    pending: { label: "承認待ち", badgeClass: "badge-warn" },
    approved: { label: "承認済", badgeClass: "badge-ok" },
    rejected: { label: "差戻し", badgeClass: "badge-danger" },
  }

  function createSampleRecords() {
    return [
      {
        id: "kt-1",
        employee: "山田 太郎",
        department: "営業部",
        date: "2026-12-01",
        clockIn: "08:55",
        clockOut: "20:30",
        breakMin: 60,
        monthlyOvertime: 48.5,
        paidLeaveLeft: 12,
        status: "正常",
        note: "大型提案資料作成のため残業。",
      },
      {
        id: "kt-2",
        employee: "佐藤 花子",
        department: "開発部",
        date: "2026-12-01",
        clockIn: "09:30",
        clockOut: "21:45",
        breakMin: 60,
        monthlyOvertime: 63.0,
        paidLeaveLeft: 8,
        status: "残業超過",
        note: "リリース直前対応。特別条項発動済。",
      },
      {
        id: "kt-3",
        employee: "高橋 一郎",
        department: "総務部",
        date: "2026-12-02",
        clockIn: "08:50",
        clockOut: "18:10",
        breakMin: 60,
        monthlyOvertime: 14.5,
        paidLeaveLeft: 15,
        status: "正常",
        note: "定時退社ベースで安定稼働。",
      },
      {
        id: "kt-4",
        employee: "鈴木 真由美",
        department: "経理部",
        date: "2026-12-02",
        clockIn: "09:00",
        clockOut: "19:40",
        breakMin: 60,
        monthlyOvertime: 34.0,
        paidLeaveLeft: 10,
        status: "注意",
        note: "月次決算締め作業のため残業増加。",
      },
      {
        id: "kt-5",
        employee: "中村 健二",
        department: "CS部",
        date: "2026-12-03",
        clockIn: "09:05",
        clockOut: "18:20",
        breakMin: 60,
        monthlyOvertime: 21.0,
        paidLeaveLeft: 11,
        status: "打刻修正中",
        note: "外出直帰のため退勤打刻を修正申請済。",
      },
      {
        id: "kt-6",
        employee: "小林 美穂",
        department: "人事部",
        date: "2026-12-04",
        clockIn: "08:58",
        clockOut: "18:05",
        breakMin: 60,
        monthlyOvertime: 18.0,
        paidLeaveLeft: 14,
        status: "正常",
        note: "採用面接対応。定時内完了。",
      },
    ]
  }

  function createSampleRequests() {
    return [
      {
        id: "rq-1",
        employee: "中村 健二",
        department: "CS部",
        type: "打刻修正",
        targetDate: "2026-12-03",
        detail: "退勤 18:20（客先直帰のため打刻漏れ）",
        status: "pending",
      },
      {
        id: "rq-2",
        employee: "山田 太郎",
        department: "営業部",
        type: "残業申請",
        targetDate: "2026-12-05",
        detail: "18:00〜20:30（2.5時間：四半期提案書作成）",
        status: "pending",
      },
      {
        id: "rq-3",
        employee: "高橋 一郎",
        department: "総務部",
        type: "有給休暇",
        targetDate: "2026-12-12",
        detail: "全日有給（私用のため）",
        status: "approved",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "punch",
      activeEmployee: "山田 太郎",
      todayPunch: {
        clockIn: "",
        breakStart: "",
        breakEnd: "",
        clockOut: "",
      },
      records: createSampleRecords(),
      requests: createSampleRequests(),
      filters: {
        query: "",
        department: "all",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        todayPunch: { ...base.todayPunch, ...(parsed.todayPunch || {}) },
        filters: { ...base.filters, ...(parsed.filters || {}) },
        records: Array.isArray(parsed.records) ? parsed.records : base.records,
        requests: Array.isArray(parsed.requests) ? parsed.requests : base.requests,
      }
    } catch {
      return createDefaultState()
    }
  }

  function openHandleDb() {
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
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function deleteHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch {
      showToast("ブラウザ保存に失敗しました。容量をご確認ください。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
        showToast("PCフォルダへの自動書き込みに失敗しました。再接続してください。")
      }
    }
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) {
      renderStorageBar()
      return
    }
    try {
      const saved = await loadHandleFromDb()
      if (!saved) {
        renderStorageBar()
        return
      }
      dirHandle = saved
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        try {
          const fh = await dirHandle.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.records)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore
        }
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
      folderNeedsReconnect = false
    }
    renderStorageBar()
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function parseMin(timeStr) {
    if (!timeStr || !timeStr.includes(":")) return null
    const [h, m] = timeStr.split(":").map(Number)
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null
    return h * 60 + m
  }

  function calcWorkHours(rec) {
    const start = parseMin(rec.clockIn)
    const end = parseMin(rec.clockOut)
    if (start == null || end == null) return 0
    const mins = Math.max(0, end - start - (Number(rec.breakMin) || 0))
    return Math.round((mins / 60) * 100) / 100
  }

  function getOvertimeLevel(hours) {
    const h = Number(hours) || 0
    if (h >= 60) return { label: "危険（60h超）", badgeClass: "badge-danger", barClass: "danger" }
    if (h >= 45) return { label: "警告（45h超）", badgeClass: "badge-danger", barClass: "danger" }
    if (h >= 30) return { label: "注意（30h超）", badgeClass: "badge-warn", barClass: "warn" }
    return { label: "正常", badgeClass: "badge-ok", barClass: "" }
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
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
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await deleteHandleFromDb().catch(() => {})
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存は継続します）")
    renderStorageBar()
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")
    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"
    let statusText = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${statusText}</span>
        </div>
        <div class="btn-row">
          ${
            fsSupported
              ? folderConnected
                ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
                : folderNeedsReconnect
                  ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>
                     <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
              : `<span style="font-size:0.78rem;">※フォルダ自動保存はChrome/Edge対応</span>`
          }
        </div>
      </div>
    `
    const c = document.getElementById("btn-connect-folder")
    if (c) c.addEventListener("click", connectFolder)
    const r = document.getElementById("btn-reconnect-folder")
    if (r) r.addEventListener("click", reconnectFolder)
    const d = document.getElementById("btn-disconnect-folder")
    if (d) d.addEventListener("click", disconnectFolder)
  }

  function nowTimeText() {
    return new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
  }

  function renderPunchTab() {
    const panel = document.getElementById("tab-punch")
    const departments = [...new Set(state.records.map((r) => r.department))].filter(Boolean)
    const q = (state.filters.query || "").trim().toLowerCase()
    const filtered = state.records.filter((r) => {
      if (state.filters.department !== "all" && r.department !== state.filters.department) {
        return false
      }
      if (q) {
        const s = `${r.employee} ${r.department} ${r.status} ${r.note}`.toLowerCase()
        if (!s.includes(q)) return false
      }
      return true
    })

    const alertCount = state.records.filter((r) => (Number(r.monthlyOvertime) || 0) >= 45).length
    const pendingReqs = state.requests.filter((r) => r.status === "pending").length
    const avgOvertime =
      state.records.length > 0
        ? state.records.reduce((s, r) => s + (Number(r.monthlyOvertime) || 0), 0) /
          state.records.length
        : 0

    const todayStr = new Date().toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "short",
    })

    panel.innerHTML = `
      <div class="punch-box">
        <div>
          <div class="punch-date">${escapeHtml(todayStr)} ／ 対象社員：${escapeHtml(state.activeEmployee)}</div>
          <div class="punch-clock" id="live-clock">${nowTimeText()}</div>
          <div class="kpi-sub">
            出勤：<strong>${state.todayPunch.clockIn || "未打刻"}</strong> ／
            休憩：<strong>${state.todayPunch.breakStart || "--:--"}〜${state.todayPunch.breakEnd || "--:--"}</strong> ／
            退勤：<strong>${state.todayPunch.clockOut || "未打刻"}</strong>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-clock-in">出勤打刻</button>
          <button type="button" class="btn" id="btn-break-start">休憩開始</button>
          <button type="button" class="btn" id="btn-break-end">休憩終了</button>
          <button type="button" class="btn btn-accent" id="btn-clock-out">退勤打刻＆台帳記録</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録勤怠レコード</div>
          <div class="kpi-value primary">${state.records.length}件</div>
          <div class="kpi-sub">当月集計対象</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均月間残業時間</div>
          <div class="kpi-value">${avgOvertime.toFixed(1)}h</div>
          <div class="kpi-sub">全社員ベース</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">36協定 45h超過</div>
          <div class="kpi-value ${alertCount > 0 ? "danger" : "success"}">${alertCount}名</div>
          <div class="kpi-sub">要産業医・上長フォロー</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未処理の申請</div>
          <div class="kpi-value ${pendingReqs > 0 ? "warning" : "success"}">${pendingReqs}件</div>
          <div class="kpi-sub">修正・有給・残業申請</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">月次勤怠一覧（${filtered.length}件）</h2>
            <p class="card-subtitle">日次打刻と当月累計残業・有給残日数を一覧確認できます。</p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-go-requests">＋ 修正・有給申請へ</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="filter-query" class="form-input" placeholder="社員名・部署・メモで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="filter-dept" class="form-select">
            <option value="all">全部署</option>
            ${departments.map((d) => `<option value="${escapeHtml(d)}" ${state.filters.department === d ? "selected" : ""}>${escapeHtml(d)}</option>`).join("")}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">条件に一致する勤怠データがありません。</div>`
            : `
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>社員名</th>
                  <th>部署</th>
                  <th>日付</th>
                  <th>出勤〜退勤</th>
                  <th>実働</th>
                  <th>当月残業</th>
                  <th>有給残</th>
                  <th>判定</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map((r) => {
                    const lv = getOvertimeLevel(r.monthlyOvertime)
                    return `
                      <tr>
                        <td><strong>${escapeHtml(r.employee)}</strong></td>
                        <td>${escapeHtml(r.department)}</td>
                        <td>${escapeHtml(r.date)}</td>
                        <td>${escapeHtml(r.clockIn)}〜${escapeHtml(r.clockOut)}</td>
                        <td>${calcWorkHours(r).toFixed(1)}h</td>
                        <td><strong>${Number(r.monthlyOvertime).toFixed(1)}h</strong></td>
                        <td>${r.paidLeaveLeft}日</td>
                        <td><span class="badge ${lv.badgeClass}">${lv.label}</span></td>
                        <td><button type="button" class="btn btn-danger btn-sm" data-del-rec="${escapeHtml(r.id)}">削除</button></td>
                      </tr>
                    `
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        }
      </div>
    `

    document.getElementById("btn-clock-in").addEventListener("click", () => {
      state.todayPunch.clockIn = nowTimeText()
      persistState()
      renderPunchTab()
      showToast(`出勤打刻を記録しました（${state.todayPunch.clockIn}）`)
    })
    document.getElementById("btn-break-start").addEventListener("click", () => {
      state.todayPunch.breakStart = nowTimeText()
      persistState()
      renderPunchTab()
      showToast(`休憩開始を記録しました（${state.todayPunch.breakStart}）`)
    })
    document.getElementById("btn-break-end").addEventListener("click", () => {
      state.todayPunch.breakEnd = nowTimeText()
      persistState()
      renderPunchTab()
      showToast(`休憩終了を記録しました（${state.todayPunch.breakEnd}）`)
    })
    document.getElementById("btn-clock-out").addEventListener("click", () => {
      const outTime = nowTimeText()
      state.todayPunch.clockOut = outTime
      const inTime = state.todayPunch.clockIn || "09:00"
      const todayIso = new Date().toISOString().slice(0, 10)
      state.records.unshift({
        id: `kt-${Date.now()}`,
        employee: state.activeEmployee,
        department: "営業部",
        date: todayIso,
        clockIn: inTime,
        clockOut: outTime,
        breakMin: 60,
        monthlyOvertime: 26.5,
        paidLeaveLeft: 12,
        status: "正常",
        note: "本日打刻ボタンから自動記録。",
      })
      persistState()
      renderAll()
      showToast(`退勤打刻（${outTime}）を月次勤怠へ記録しました`)
    })
    document
      .getElementById("btn-go-requests")
      .addEventListener("click", () => switchTab("requests"))
    document.getElementById("filter-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderPunchTab()
    })
    document.getElementById("filter-dept").addEventListener("change", (e) => {
      state.filters.department = e.target.value
      renderPunchTab()
    })
    panel.querySelectorAll("[data-del-rec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-rec")
        if (!window.confirm("この勤怠レコードを削除しますか？")) return
        state.records = state.records.filter((r) => r.id !== id)
        persistState()
        renderAll()
        showToast("勤怠レコードを削除しました")
      })
    })
  }

  function renderRequestsTab() {
    const panel = document.getElementById("tab-requests")
    const todayIso = new Date().toISOString().slice(0, 10)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">打刻修正・有給/残業申請を登録</h2>
              <p class="card-subtitle">申請を登録すると右側のワークフロー一覧へ即座に反映されます。</p>
            </div>
          </div>

          <form id="request-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="r-emp">申請者名</label>
                <input type="text" id="r-emp" class="form-input" required placeholder="例：山田 太郎" value="山田 太郎" />
              </div>
              <div class="form-group">
                <label class="form-label" for="r-dept">部署</label>
                <input type="text" id="r-dept" class="form-input" required placeholder="例：営業部" value="営業部" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="r-type">申請種別</label>
                <select id="r-type" class="form-select">
                  <option value="打刻修正">打刻修正</option>
                  <option value="有給休暇">有給休暇</option>
                  <option value="残業申請">残業申請</option>
                  <option value="休日出勤">休日出勤</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="r-date">対象日</label>
                <input type="date" id="r-date" class="form-input" required value="${todayIso}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="r-detail">申請内容・理由</label>
              <textarea id="r-detail" class="form-textarea" required placeholder="例：18:00〜20:00 提案資料作成のため残業申請"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">申請を提出する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">申請ワークフロー一覧（${state.requests.length}件）</h3>
              <p class="card-subtitle">上長承認・差戻しをワンクリックで切り替えられます。</p>
            </div>
          </div>
          ${
            state.requests.length === 0
              ? `<div class="empty-state">申請はありません。</div>`
              : `<div class="item-list">
                  ${state.requests
                    .map((rq) => {
                      const meta = REQ_STATUS[rq.status] || REQ_STATUS.pending
                      return `
                        <div class="item-card">
                          <div class="item-top">
                            <div class="item-title-wrap">
                              <h4 class="item-name">【${escapeHtml(rq.type)}】${escapeHtml(rq.employee)}（${escapeHtml(rq.targetDate)}）</h4>
                              <span class="badge ${meta.badgeClass}">${meta.label}</span>
                            </div>
                          </div>
                          <div class="item-meta"><span>部署：<strong>${escapeHtml(rq.department)}</strong></span></div>
                          <p class="item-note">${escapeHtml(rq.detail)}</p>
                          <div class="item-actions">
                            ${rq.status !== "approved" ? `<button type="button" class="btn btn-primary btn-sm" data-req-approve="${escapeHtml(rq.id)}">承認</button>` : ""}
                            ${rq.status !== "rejected" ? `<button type="button" class="btn btn-warning btn-sm" data-req-reject="${escapeHtml(rq.id)}">差戻し</button>` : ""}
                            <button type="button" class="btn btn-danger btn-sm" data-req-del="${escapeHtml(rq.id)}">削除</button>
                          </div>
                        </div>
                      `
                    })
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `

    document.getElementById("request-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const emp = document.getElementById("r-emp").value.trim()
      const dept = document.getElementById("r-dept").value.trim()
      const type = document.getElementById("r-type").value
      const targetDate = document.getElementById("r-date").value
      const detail = document.getElementById("r-detail").value.trim()
      if (!emp || !detail) return
      state.requests.unshift({
        id: `rq-${Date.now()}`,
        employee: emp,
        department: dept,
        type,
        targetDate,
        detail,
        status: "pending",
      })
      persistState()
      renderAll()
      showToast(`${type}を提出しました`)
    })

    panel.querySelectorAll("[data-req-approve]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rq = state.requests.find((x) => x.id === btn.getAttribute("data-req-approve"))
        if (!rq) return
        rq.status = "approved"
        persistState()
        renderAll()
        showToast(`${rq.employee}さんの申請を承認しました`)
      })
    })
    panel.querySelectorAll("[data-req-reject]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rq = state.requests.find((x) => x.id === btn.getAttribute("data-req-reject"))
        if (!rq) return
        rq.status = "rejected"
        persistState()
        renderAll()
        showToast(`${rq.employee}さんの申請を差戻しました`)
      })
    })
    panel.querySelectorAll("[data-req-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("この申請を削除しますか？")) return
        const id = btn.getAttribute("data-req-del")
        state.requests = state.requests.filter((x) => x.id !== id)
        persistState()
        renderAll()
        showToast("申請を削除しました")
      })
    })
  }

  function renderOvertimeTab() {
    const panel = document.getElementById("tab-overtime")
    const sorted = [...state.records].sort(
      (a, b) => (Number(b.monthlyOvertime) || 0) - (Number(a.monthlyOvertime) || 0),
    )
    const dangerCount = sorted.filter((r) => (Number(r.monthlyOvertime) || 0) >= 60).length
    const over45Count = sorted.filter(
      (r) => (Number(r.monthlyOvertime) || 0) >= 45 && (Number(r.monthlyOvertime) || 0) < 60,
    ).length
    const warn30Count = sorted.filter(
      (r) => (Number(r.monthlyOvertime) || 0) >= 30 && (Number(r.monthlyOvertime) || 0) < 45,
    ).length
    const safeCount = sorted.filter((r) => (Number(r.monthlyOvertime) || 0) < 30).length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">危険（月60h以上）</div>
          <div class="kpi-value danger">${dangerCount}名</div>
          <div class="kpi-sub">割増50%・特別条項上限注意</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">警告（月45〜59.9h）</div>
          <div class="kpi-value danger">${over45Count}名</div>
          <div class="kpi-sub">36協定原則上限を超過</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">注意（月30〜44.9h）</div>
          <div class="kpi-value warning">${warn30Count}名</div>
          <div class="kpi-sub">月末ペース調整推奨</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">正常（月30h未満）</div>
          <div class="kpi-value success">${safeCount}名</div>
          <div class="kpi-sub">基準範囲内</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">社員別 36協定 残業アラート集計（基準：原則45h / 特別条項80h）</h2>
            <p class="card-subtitle">残業時間の多い順に自動ソートし、超過リスクを可視化しています。</p>
          </div>
        </div>

        <div class="bar-chart">
          ${sorted
            .map((r) => {
              const h = Number(r.monthlyOvertime) || 0
              const lv = getOvertimeLevel(h)
              const pct = Math.min(100, Math.round((h / 80) * 100))
              return `
                <div class="bar-row">
                  <div class="bar-row-label">
                    <span>${escapeHtml(r.employee)}（${escapeHtml(r.department)}） <span class="badge ${lv.badgeClass}">${lv.label}</span></span>
                    <span>${h.toFixed(1)}時間 / 80h上限目安</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill ${lv.barClass}" style="width:${Math.max(3, pct)}%"></div>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>

        <div class="info-box">
          <strong>36協定チェックポイント：</strong>
          時間外労働の上限は原則「月45時間・年360時間」です。特別条項付きでも「単月100時間未満（休日労働含む）」「複数月平均80時間以内」「月45時間超は年6回まで」の基準を満たす必要があります。
        </div>
      </div>
    `
  }

  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）が使われます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" id="data-save-now">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" id="data-disconnect-folder">連携を解除</button>` : ""}
            `
                : `<span class="form-hint">現在のブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">
            月次勤怠・残業時間・有給残日数を、Excelや給与ソフトへ取り込みやすいUTF-8（BOM付き）CSVで出力します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            勤怠レコード・申請履歴・本日の打刻状態をまとめてJSON形式で保存・復元できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            日本企業向けのサンプル勤怠6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件を復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>
    `

    const dConnect = document.getElementById("data-connect-folder")
    if (dConnect) dConnect.addEventListener("click", connectFolder)
    const dReconnect = document.getElementById("data-reconnect-folder")
    if (dReconnect) dReconnect.addEventListener("click", reconnectFolder)
    const dDisconnect = document.getElementById("data-disconnect-folder")
    if (dDisconnect) dDisconnect.addEventListener("click", disconnectFolder)
    const dSaveNow = document.getElementById("data-save-now")
    if (dSaveNow) {
      dSaveNow.addEventListener("click", async () => {
        await persistState()
        showToast("PCフォルダへ最新データを保存しました")
      })
    }

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "ID",
        "社員名",
        "部署",
        "日付",
        "出勤",
        "退勤",
        "休憩(分)",
        "実働時間",
        "当月残業(h)",
        "有給残日数",
        "36協定判定",
        "メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.records.map((r) => [
        r.id,
        r.employee,
        r.department,
        r.date,
        r.clockIn,
        r.clockOut,
        r.breakMin,
        calcWorkHours(r),
        r.monthlyOvertime,
        r.paidLeaveLeft,
        getOvertimeLevel(r.monthlyOvertime).label,
        r.note,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`jinjer-kintai-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `jinjer-kintai-daitai-backup-${stamp}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!parsed || !Array.isArray(parsed.records)) {
          showToast("有効なバックアップJSONではありません。")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在の勤怠データをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録されている勤怠レコードと申請を0件に初期化しますか？")) return
      state.records = []
      state.requests = []
      persistState()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    if (tabName === "punch") renderPunchTab()
    if (tabName === "requests") renderRequestsTab()
    if (tabName === "overtime") renderOvertimeTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderPunchTab()
    renderRequestsTab()
    renderOvertimeTab()
    renderDataTab()
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  setInterval(() => {
    const el = document.getElementById("live-clock")
    if (el) el.textContent = nowTimeText()
  }, 15000)

  renderAll()
  initFolderHandle()
})()
