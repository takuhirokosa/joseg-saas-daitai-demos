;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_shifuopu_daitai_v1"
  const FS_DB_NAME = "shifuopu-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "shifuopu-daitai-data.json"

  const DAYS = ["月", "火", "水", "木", "金", "土", "日"]
  const STATUS_META = {
    confirmed: { label: "確定", badgeClass: "badge-confirmed" },
    requested: { label: "希望提出", badgeClass: "badge-requested" },
    adjust: { label: "要調整", badgeClass: "badge-adjust" },
  }

  const TIME_SLOTS = [
    { key: "morning", label: "早番（09:00〜13:00）", start: 9, end: 13, required: 2 },
    { key: "afternoon", label: "中番（13:00〜17:00）", start: 13, end: 17, required: 2 },
    { key: "evening", label: "遅番（17:00〜22:00）", start: 17, end: 22, required: 2 },
  ]

  function createSampleShifts() {
    return [
      {
        id: "sh-1",
        staffName: "佐藤 美咲",
        store: "新宿本店",
        role: "レジ・接客",
        day: "月",
        startTime: "09:00",
        endTime: "15:00",
        breakMin: 45,
        hourlyWage: 1350,
        status: "confirmed",
        note: "開店準備対応可能。リーダー枠。",
      },
      {
        id: "sh-2",
        staffName: "鈴木 健太",
        store: "新宿本店",
        role: "キッチン",
        day: "月",
        startTime: "13:00",
        endTime: "21:00",
        breakMin: 60,
        hourlyWage: 1400,
        status: "confirmed",
        note: "夕方ピーク帯の仕込み担当。",
      },
      {
        id: "sh-3",
        staffName: "高橋 結衣",
        store: "新宿本店",
        role: "ホール",
        day: "火",
        startTime: "17:00",
        endTime: "22:00",
        breakMin: 0,
        hourlyWage: 1280,
        status: "requested",
        note: "大学授業後のシフト希望。17時入り確定なら出勤可。",
      },
      {
        id: "sh-4",
        staffName: "田中 翔太",
        store: "渋谷駅前店",
        role: "レジ・接客",
        day: "水",
        startTime: "10:00",
        endTime: "18:00",
        breakMin: 60,
        hourlyWage: 1320,
        status: "confirmed",
        note: "ヘルプ勤務。交通費別途500円。",
      },
      {
        id: "sh-5",
        staffName: "伊藤 さくら",
        store: "新宿本店",
        role: "ホール",
        day: "金",
        startTime: "16:00",
        endTime: "22:00",
        breakMin: 45,
        hourlyWage: 1300,
        status: "adjust",
        note: "18時開始へ後ろ倒しできるか相談中。",
      },
      {
        id: "sh-6",
        staffName: "渡辺 大輔",
        store: "渋谷駅前店",
        role: "キッチン",
        day: "土",
        startTime: "09:00",
        endTime: "17:00",
        breakMin: 60,
        hourlyWage: 1450,
        status: "confirmed",
        note: "週末ピーク帯のメイン担当。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "schedule",
      shifts: createSampleShifts(),
      filters: {
        query: "",
        store: "all",
        status: "all",
      },
      budgetYen: 65000,
      requiredPerSlot: 2,
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingId = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        filters: { ...base.filters, ...(parsed.filters || {}) },
        shifts: Array.isArray(parsed.shifts) ? parsed.shifts : base.shifts,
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
          if (parsed && Array.isArray(parsed.shifts)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore if file not created yet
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

  function formatYen(amount) {
    return `${Math.round(amount).toLocaleString("ja-JP")}円`
  }

  function parseHour(timeStr) {
    const [h, m] = String(timeStr || "09:00")
      .split(":")
      .map(Number)
    return (Number.isFinite(h) ? h : 9) + (Number.isFinite(m) ? m : 0) / 60
  }

  function calcShiftHours(shift) {
    const start = parseHour(shift.startTime)
    const end = parseHour(shift.endTime)
    const gross = Math.max(0, end - start)
    const breakH = Math.max(0, Number(shift.breakMin) || 0) / 60
    return Math.max(0, Math.round((gross - breakH) * 100) / 100)
  }

  function calcShiftCost(shift) {
    return Math.round(calcShiftHours(shift) * (Number(shift.hourlyWage) || 0))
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
      if (err && err.name !== "AbortError") {
        showToast("フォルダ連携に失敗しました。")
      }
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

  function getFilteredShifts() {
    const q = (state.filters.query || "").trim().toLowerCase()
    return state.shifts.filter((s) => {
      if (state.filters.store !== "all" && s.store !== state.filters.store) return false
      if (state.filters.status !== "all" && s.status !== state.filters.status) return false
      if (q) {
        const text = `${s.staffName} ${s.store} ${s.role} ${s.day} ${s.note}`.toLowerCase()
        if (!text.includes(q)) return false
      }
      return true
    })
  }

  function renderScheduleTab() {
    const panel = document.getElementById("tab-schedule")
    const filtered = getFilteredShifts()
    const stores = [...new Set(state.shifts.map((s) => s.store))].filter(Boolean)
    const confirmedCount = state.shifts.filter((s) => s.status === "confirmed").length
    const pendingCount = state.shifts.filter((s) => s.status !== "confirmed").length
    const totalCost = state.shifts.reduce((sum, s) => sum + calcShiftCost(s), 0)
    const totalHours = state.shifts.reduce((sum, s) => sum + calcShiftHours(s), 0)

    const staffList = [...new Set(filtered.map((s) => s.staffName))]

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">今週の登録シフト</div>
          <div class="kpi-value primary">${state.shifts.length}件</div>
          <div class="kpi-sub">実働合計 ${totalHours.toFixed(1)} 時間</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">確定シフト</div>
          <div class="kpi-value success">${confirmedCount}件</div>
          <div class="kpi-sub">割当完了済の枠</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未確定・要調整</div>
          <div class="kpi-value warning">${pendingCount}件</div>
          <div class="kpi-sub">希望提出・調整中の枠</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">週間概算人件費</div>
          <div class="kpi-value">${formatYen(totalCost)}</div>
          <div class="kpi-sub">予算 ${formatYen(state.budgetYen)}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">週間シフト表（月〜日）</h2>
            <p class="card-subtitle">シフト枠をクリックすると編集・確定切替ができます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-jump-assign">＋ 新規シフト登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="filter-query" class="form-input" placeholder="スタッフ名・職種・メモで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="filter-store" class="form-select">
            <option value="all">全店舗</option>
            ${stores.map((st) => `<option value="${escapeHtml(st)}" ${state.filters.store === st ? "selected" : ""}>${escapeHtml(st)}</option>`).join("")}
          </select>
          <select id="filter-status" class="form-select">
            <option value="all">全ステータス</option>
            <option value="confirmed" ${state.filters.status === "confirmed" ? "selected" : ""}>確定</option>
            <option value="requested" ${state.filters.status === "requested" ? "selected" : ""}>希望提出</option>
            <option value="adjust" ${state.filters.status === "adjust" ? "selected" : ""}>要調整</option>
          </select>
        </div>

        ${
          staffList.length === 0
            ? `<div class="empty-state">条件に一致するシフトがありません。</div>`
            : `
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>スタッフ</th>
                  ${DAYS.map((d) => `<th>${d}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${staffList
                  .map((staff) => {
                    const rowShifts = filtered.filter((s) => s.staffName === staff)
                    return `
                      <tr>
                        <td><strong>${escapeHtml(staff)}</strong><div class="kpi-sub">${escapeHtml(rowShifts[0].store)}</div></td>
                        ${DAYS.map((day) => {
                          const cellShifts = rowShifts.filter((s) => s.day === day)
                          if (cellShifts.length === 0) return `<td style="color:#94a3b8;">—</td>`
                          return `<td>${cellShifts
                            .map(
                              (s) =>
                                `<span class="shift-chip ${s.status}" data-edit-id="${escapeHtml(s.id)}">${escapeHtml(s.startTime)}-${escapeHtml(s.endTime)}<br>${escapeHtml(s.role)}</span>`,
                            )
                            .join("")}</td>`
                        }).join("")}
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

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">シフト希望・割当一覧（${filtered.length}件）</h3>
        </div>
        ${
          filtered.length === 0
            ? `<div class="empty-state">シフトが登録されていません。</div>`
            : `<div class="item-list">
                ${filtered
                  .map((s) => {
                    const meta = STATUS_META[s.status] || STATUS_META.requested
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h4 class="item-name">${escapeHtml(s.staffName)}（${escapeHtml(s.day)}曜 ${escapeHtml(s.startTime)}〜${escapeHtml(s.endTime)}）</h4>
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                          </div>
                          <div class="item-actions">
                            ${s.status !== "confirmed" ? `<button type="button" class="btn btn-primary btn-sm" data-confirm-id="${escapeHtml(s.id)}">確定する</button>` : ""}
                            <button type="button" class="btn btn-sm" data-edit-id="${escapeHtml(s.id)}">編集</button>
                            <button type="button" class="btn btn-danger btn-sm" data-delete-id="${escapeHtml(s.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>店舗：<strong>${escapeHtml(s.store)}</strong></span>
                          <span>職種：<strong>${escapeHtml(s.role)}</strong></span>
                          <span>実働：<strong>${calcShiftHours(s)}時間</strong>（休憩${s.breakMin}分）</span>
                          <span>概算人件費：<strong>${formatYen(calcShiftCost(s))}</strong>（時給${s.hourlyWage.toLocaleString("ja-JP")}円）</span>
                        </div>
                        ${s.note ? `<p class="item-note">${escapeHtml(s.note)}</p>` : ""}
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-jump-assign").addEventListener("click", () => {
      editingId = null
      switchTab("assign")
    })
    document.getElementById("filter-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderScheduleTab()
    })
    document.getElementById("filter-store").addEventListener("change", (e) => {
      state.filters.store = e.target.value
      renderScheduleTab()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderScheduleTab()
    })

    panel.querySelectorAll("[data-confirm-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-confirm-id")
        const target = state.shifts.find((x) => x.id === id)
        if (!target) return
        target.status = "confirmed"
        persistState()
        renderAll()
        showToast(`${target.staffName}さんのシフトを確定しました`)
      })
    })
    panel.querySelectorAll("[data-edit-id]").forEach((el) => {
      el.addEventListener("click", () => {
        editingId = el.getAttribute("data-edit-id")
        switchTab("assign")
      })
    })
    panel.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-id")
        if (!window.confirm("このシフト枠を削除しますか？")) return
        state.shifts = state.shifts.filter((x) => x.id !== id)
        persistState()
        renderAll()
        showToast("シフト枠を削除しました")
      })
    })
  }

  function renderAssignTab() {
    const panel = document.getElementById("tab-assign")
    const target = editingId ? state.shifts.find((s) => s.id === editingId) : null
    const pendingList = state.shifts.filter((s) => s.status !== "confirmed")

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${target ? "シフト割当を編集" : "スタッフ希望提出・新規シフト登録"}</h2>
              <p class="card-subtitle">希望シフトの提出から店舗管理者の割当確定まで1画面で行えます。</p>
            </div>
            ${target ? `<button type="button" class="btn btn-sm" id="btn-cancel-edit">新規登録へ戻る</button>` : ""}
          </div>

          <form id="shift-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="f-staff">スタッフ名</label>
                <input type="text" id="f-staff" class="form-input" required placeholder="例：山田 花子" value="${escapeHtml(target ? target.staffName : "")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-store">店舗・拠点</label>
                <input type="text" id="f-store" class="form-input" required placeholder="例：新宿本店" value="${escapeHtml(target ? target.store : "新宿本店")}" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="f-role">担当ポジション</label>
                <input type="text" id="f-role" class="form-input" required placeholder="例：レジ・接客 / キッチン" value="${escapeHtml(target ? target.role : "ホール")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-day">曜日</label>
                <select id="f-day" class="form-select">
                  ${DAYS.map((d) => `<option value="${d}" ${(target ? target.day : "月") === d ? "selected" : ""}>${d}曜日</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="form-row-3">
              <div class="form-group">
                <label class="form-label" for="f-start">開始時刻</label>
                <input type="time" id="f-start" class="form-input" required value="${escapeHtml(target ? target.startTime : "09:00")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-end">終了時刻</label>
                <input type="time" id="f-end" class="form-input" required value="${escapeHtml(target ? target.endTime : "17:00")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-break">休憩（分）</label>
                <input type="number" id="f-break" class="form-input" min="0" max="180" step="15" value="${target ? target.breakMin : 45}" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="f-wage">時給（円）</label>
                <input type="number" id="f-wage" class="form-input" min="800" max="5000" step="10" required value="${target ? target.hourlyWage : 1300}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-status">ステータス</label>
                <select id="f-status" class="form-select">
                  <option value="requested" ${(target ? target.status : "requested") === "requested" ? "selected" : ""}>希望提出</option>
                  <option value="confirmed" ${target && target.status === "confirmed" ? "selected" : ""}>確定</option>
                  <option value="adjust" ${target && target.status === "adjust" ? "selected" : ""}>要調整</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="f-note">備考・連絡事項</label>
              <textarea id="f-note" class="form-textarea" placeholder="例：18時以降も延長可、ヘルプ可など">${escapeHtml(target ? target.note : "")}</textarea>
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">${target ? "変更を保存する" : "シフト希望を登録する"}</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">未確定の希望シフト（${pendingList.length}件）</h3>
              <p class="card-subtitle">ワンクリックで確定へ切り替えられます。</p>
            </div>
          </div>
          ${
            pendingList.length === 0
              ? `<div class="empty-state">未確定のシフト希望はありません。すべて割当完了しています。</div>`
              : `<div class="item-list">
                  ${pendingList
                    .map((s) => {
                      const meta = STATUS_META[s.status] || STATUS_META.requested
                      return `
                        <div class="item-card">
                          <div class="item-top">
                            <div class="item-title-wrap">
                              <h4 class="item-name">${escapeHtml(s.staffName)}（${escapeHtml(s.day)} ${escapeHtml(s.startTime)}〜${escapeHtml(s.endTime)}）</h4>
                              <span class="badge ${meta.badgeClass}">${meta.label}</span>
                            </div>
                          </div>
                          <div class="item-meta">
                            <span>${escapeHtml(s.store)} / ${escapeHtml(s.role)}</span>
                            <span>概算 ${formatYen(calcShiftCost(s))}</span>
                          </div>
                          ${s.note ? `<p class="item-note">${escapeHtml(s.note)}</p>` : ""}
                          <div class="item-actions">
                            <button type="button" class="btn btn-primary btn-sm" data-quick-confirm="${escapeHtml(s.id)}">割当確定</button>
                            <button type="button" class="btn btn-sm" data-quick-edit="${escapeHtml(s.id)}">編集</button>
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

    const cancelBtn = document.getElementById("btn-cancel-edit")
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        editingId = null
        renderAssignTab()
      })
    }

    document.getElementById("shift-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const entry = {
        id: target ? target.id : `sh-${Date.now()}`,
        staffName: document.getElementById("f-staff").value.trim(),
        store: document.getElementById("f-store").value.trim(),
        role: document.getElementById("f-role").value.trim(),
        day: document.getElementById("f-day").value,
        startTime: document.getElementById("f-start").value,
        endTime: document.getElementById("f-end").value,
        breakMin: Math.max(0, Number(document.getElementById("f-break").value) || 0),
        hourlyWage: Math.max(0, Number(document.getElementById("f-wage").value) || 0),
        status: document.getElementById("f-status").value,
        note: document.getElementById("f-note").value.trim(),
      }
      if (!entry.staffName) return
      if (target) {
        state.shifts = state.shifts.map((s) => (s.id === target.id ? entry : s))
        editingId = null
        showToast("シフト割当を更新しました")
      } else {
        state.shifts.unshift(entry)
        showToast("シフト希望を登録しました")
      }
      persistState()
      renderAll()
    })

    panel.querySelectorAll("[data-quick-confirm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-quick-confirm")
        const s = state.shifts.find((x) => x.id === id)
        if (!s) return
        s.status = "confirmed"
        persistState()
        renderAll()
        showToast(`${s.staffName}さんのシフトを確定しました`)
      })
    })
    panel.querySelectorAll("[data-quick-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingId = btn.getAttribute("data-quick-edit")
        renderAssignTab()
      })
    })
  }

  function renderAnalyticsTab() {
    const panel = document.getElementById("tab-analytics")
    const totalCost = state.shifts.reduce((sum, s) => sum + calcShiftCost(s), 0)
    const budgetDiff = state.budgetYen - totalCost
    const dayCosts = DAYS.map((day) => {
      const list = state.shifts.filter((s) => s.day === day)
      const cost = list.reduce((sum, s) => sum + calcShiftCost(s), 0)
      const hours = list.reduce((sum, s) => sum + calcShiftHours(s), 0)
      return { day, count: list.length, cost, hours }
    })
    const maxDayCost = Math.max(15000, ...dayCosts.map((d) => d.cost))
    const reqCount = Math.max(1, Number(state.requiredPerSlot) || 2)

    let shortageSlots = 0
    const matrixRows = TIME_SLOTS.map((slot) => {
      const cells = DAYS.map((day) => {
        const active = state.shifts.filter((s) => {
          if (s.day !== day) return false
          const st = parseHour(s.startTime)
          const en = parseHour(s.endTime)
          return st < slot.end && en > slot.start
        }).length
        if (active < reqCount) shortageSlots += 1
        return { day, active }
      })
      return { slot, cells }
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">週間概算人件費</div>
          <div class="kpi-value primary">${formatYen(totalCost)}</div>
          <div class="kpi-sub">登録シフト全件ベース</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">週間人件費予算</div>
          <div class="kpi-value">${formatYen(state.budgetYen)}</div>
          <div class="kpi-sub">下で即時変更可能</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">予算残高 / 超過</div>
          <div class="kpi-value ${budgetDiff >= 0 ? "success" : "danger"}">${budgetDiff >= 0 ? `残 ${formatYen(budgetDiff)}` : `超過 ${formatYen(Math.abs(budgetDiff))}`}</div>
          <div class="kpi-sub">${budgetDiff >= 0 ? "予算内に収まっています" : "シフト調整または予算見直し推奨"}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">人員不足の時間帯</div>
          <div class="kpi-value ${shortageSlots > 0 ? "danger" : "success"}">${shortageSlots}枠</div>
          <div class="kpi-sub">必要人数 ${reqCount}名基準（全21枠中）</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">時間帯別 過不足チェック（早番・中番・遅番）</h2>
            <p class="card-subtitle">各時間帯の配置人数と必要人数を比較し、不足枠を赤で強調表示します。</p>
          </div>
          <div class="btn-row" style="align-items:center;">
            <label class="form-label" for="req-per-slot" style="margin:0;">1時間帯の必要人数</label>
            <input type="number" id="req-per-slot" class="form-input" style="width:84px;" min="1" max="20" value="${reqCount}" />
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>時間帯</th>
                ${DAYS.map((d) => `<th>${d}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${matrixRows
                .map(
                  ({ slot, cells }) => `
                <tr>
                  <td><strong>${escapeHtml(slot.label)}</strong></td>
                  ${cells
                    .map(({ active }) => {
                      const diff = active - reqCount
                      const badge =
                        diff < 0
                          ? `<span class="badge badge-short">不足 ${active}/${reqCount}</span>`
                          : diff === 0
                            ? `<span class="badge badge-confirmed">適正 ${active}/${reqCount}</span>`
                            : `<span class="badge badge-requested">余裕 ${active}/${reqCount}</span>`
                      return `<td>${badge}</td>`
                    })
                    .join("")}
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">曜日別 人件費グラフ＆予算設定</h3>
            <p class="card-subtitle">週間予算を変更して、予算超過の有無をシミュレーションできます。</p>
          </div>
          <div class="btn-row" style="align-items:center;">
            <label class="form-label" for="budget-input" style="margin:0;">週間予算（円）</label>
            <input type="number" id="budget-input" class="form-input" style="width:130px;" step="5000" min="10000" value="${state.budgetYen}" />
          </div>
        </div>
        <div class="bar-chart">
          ${dayCosts
            .map((d) => {
              const pct = Math.min(100, Math.round((d.cost / maxDayCost) * 100))
              return `
                <div class="bar-row">
                  <div class="bar-row-label">
                    <span>${d.day}曜日（${d.count}名 / ${d.hours.toFixed(1)}h）</span>
                    <span>${formatYen(d.cost)}</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill ${d.cost > state.budgetYen / 5 ? "over" : ""}" style="width:${Math.max(2, pct)}%"></div>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
        <div class="info-box">
          <strong>運用のヒント：</strong>不足枠が多い曜日・時間帯は「希望提出・割当」タブからヘルプ要員や他店舗応援を割り当て、人件費予算とバランスを取りながら確定してください。
        </div>
      </div>
    `

    document.getElementById("req-per-slot").addEventListener("change", (e) => {
      state.requiredPerSlot = Math.max(1, Number(e.target.value) || 2)
      persistState()
      renderAnalyticsTab()
    })
    document.getElementById("budget-input").addEventListener("change", (e) => {
      state.budgetYen = Math.max(0, Number(e.target.value) || 0)
      persistState()
      renderAnalyticsTab()
    })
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
            シフト全件と概算人件費を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            シフトデータと人件費予算設定をまとめてJSON形式で保存・復元できます。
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
            日本店舗向けのサンプルシフト6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "スタッフ名",
        "店舗",
        "職種",
        "曜日",
        "開始",
        "終了",
        "休憩(分)",
        "実働時間",
        "時給(円)",
        "概算人件費(円)",
        "ステータス",
        "備考",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.shifts.map((s) => [
        s.id,
        s.staffName,
        s.store,
        s.role,
        s.day,
        s.startTime,
        s.endTime,
        s.breakMin,
        calcShiftHours(s),
        s.hourlyWage,
        calcShiftCost(s),
        (STATUS_META[s.status] && STATUS_META[s.status].label) || s.status,
        s.note,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`shifuopu-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `shifuopu-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.shifts)) {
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
      if (!window.confirm("現在のシフトデータをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      editingId = null
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm("登録されている全シフトを0件に初期化しますか？この操作は元に戻せません。")
      ) {
        return
      }
      state.shifts = []
      editingId = null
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
    if (tabName === "schedule") renderScheduleTab()
    if (tabName === "assign") renderAssignTab()
    if (tabName === "analytics") renderAnalyticsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderScheduleTab()
    renderAssignTab()
    renderAnalyticsTab()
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

  renderAll()
  initFolderHandle()
})()
