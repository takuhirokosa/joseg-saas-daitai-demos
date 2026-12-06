;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_square_reserve_daitai_v1"
  const FS_DB_NAME = "square-reserve-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "square-reserve-daitai-data.json"

  const STAFF_LIST = ["佐藤 美咲", "高橋 健太", "中村 彩乃"]

  const SERVICE_MENUS = [
    { id: "cut", name: "デザインカット", duration: 60, price: 5500 },
    { id: "color", name: "オーガニックカラー", duration: 60, price: 7700 },
    { id: "treatment", name: "髪質改善トリートメント", duration: 30, price: 4400 },
    { id: "spa", name: "炭酸ヘッドスパ", duration: 30, price: 3850 },
    { id: "perm", name: "低温デジタルパーマ", duration: 90, price: 9900 },
    { id: "brow", name: "眉デザイン＆ケア", duration: 20, price: 2200 },
  ]

  const STATUS_META = {
    confirmed: { label: "予約確定", badgeClass: "badge-confirmed" },
    checked_in: { label: "来店・施術中", badgeClass: "badge-checkedin" },
    completed: { label: "会計済", badgeClass: "badge-done" },
    cancelled: { label: "キャンセル", badgeClass: "badge-cancelled" },
  }

  const TIME_SLOTS = [
    "10:00",
    "10:30",
    "11:00",
    "11:30",
    "12:00",
    "12:30",
    "13:00",
    "13:30",
    "14:00",
    "14:30",
    "15:00",
    "15:30",
    "16:00",
    "16:30",
    "17:00",
    "17:30",
    "18:00",
    "18:30",
    "19:00",
  ]

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function timeToMin(hhmm) {
    const [h, m] = String(hhmm || "10:00")
      .split(":")
      .map((n) => Number(n) || 0)
    return h * 60 + m
  }

  function minToTime(totalMin) {
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
  }

  function createSampleCustomers() {
    const today = todayIso()
    return [
      {
        id: "sr-c1",
        name: "伊藤 真由美",
        kana: "イトウ マユミ",
        phone: "090-1122-3344",
        visitCount: 8,
        lastVisit: today,
        preferredStaff: "佐藤 美咲",
        karteNote: "カラー剤は低刺激タイプ希望。左サイドが跳ねやすいので内側を軽く調整。",
      },
      {
        id: "sr-c2",
        name: "渡辺 浩司",
        kana: "ワタナベ コウジ",
        phone: "080-2233-4455",
        visitCount: 5,
        lastVisit: today,
        preferredStaff: "高橋 健太",
        karteNote: "ツーブロック6mm。ヘッドスパは強めマッサージがお好み。",
      },
      {
        id: "sr-c3",
        name: "鈴木 絵里",
        kana: "スズキ エリ",
        phone: "090-3344-5566",
        visitCount: 12,
        lastVisit: today,
        preferredStaff: "佐藤 美咲",
        karteNote: "白髪ぼかしハイライト継続中。ドリンクは温かいルイボスティー。",
      },
      {
        id: "sr-c4",
        name: "加藤 優子",
        kana: "カトウ ユウコ",
        phone: "070-4455-6677",
        visitCount: 3,
        lastVisit: today,
        preferredStaff: "中村 彩乃",
        karteNote: "乾燥しやすい髪質のため、仕上げにオイル多め。静かに過ごしたい派。",
      },
      {
        id: "sr-c5",
        name: "山本 大輔",
        kana: "ヤマモト ダイスケ",
        phone: "090-5566-7788",
        visitCount: 1,
        lastVisit: today,
        preferredStaff: "高橋 健太",
        karteNote: "初回Web予約。ビジネス向けの清潔感あるショートスタイル希望。",
      },
      {
        id: "sr-c6",
        name: "森田 陽子",
        kana: "モリタ ヨウコ",
        phone: "080-6677-8899",
        visitCount: 6,
        lastVisit: today,
        preferredStaff: "中村 彩乃",
        karteNote: "前髪は眉下キープ。次回はデジタルパーマの相談予定。",
      },
    ]
  }

  function createSampleBookings() {
    const today = todayIso()
    return [
      {
        id: "sr-b1",
        date: today,
        startTime: "10:00",
        endTime: "12:00",
        duration: 120,
        customerId: "sr-c1",
        customerName: "伊藤 真由美",
        staff: "佐藤 美咲",
        menuIds: ["cut", "color"],
        menuNames: "デザインカット + オーガニックカラー",
        price: 13200,
        nominationFee: 550,
        totalPrice: 13750,
        status: "completed",
        note: "前回と同じ8トーンのアッシュブラウン希望",
      },
      {
        id: "sr-b2",
        date: today,
        startTime: "11:00",
        endTime: "12:30",
        duration: 90,
        customerId: "sr-c2",
        customerName: "渡辺 浩司",
        staff: "高橋 健太",
        menuIds: ["cut", "spa"],
        menuNames: "デザインカット + 炭酸ヘッドスパ",
        price: 9350,
        nominationFee: 0,
        totalPrice: 9350,
        status: "checked_in",
        note: "午後に商談あり、セット仕上げ希望",
      },
      {
        id: "sr-b3",
        date: today,
        startTime: "13:00",
        endTime: "14:30",
        duration: 90,
        customerId: "sr-c3",
        customerName: "鈴木 絵里",
        staff: "佐藤 美咲",
        menuIds: ["color", "treatment"],
        menuNames: "オーガニックカラー + 髪質改善トリートメント",
        price: 12100,
        nominationFee: 550,
        totalPrice: 12650,
        status: "confirmed",
        note: "根元リタッチ中心で毛先はツヤ重視",
      },
      {
        id: "sr-b4",
        date: today,
        startTime: "14:00",
        endTime: "15:30",
        duration: 90,
        customerId: "sr-c4",
        customerName: "加藤 優子",
        staff: "中村 彩乃",
        menuIds: ["cut", "treatment"],
        menuNames: "デザインカット + 髪質改善トリートメント",
        price: 9900,
        nominationFee: 0,
        totalPrice: 9900,
        status: "confirmed",
        note: "肩につかないボブへイメージチェンジ予定",
      },
      {
        id: "sr-b5",
        date: today,
        startTime: "15:30",
        endTime: "16:50",
        duration: 80,
        customerId: "sr-c5",
        customerName: "山本 大輔",
        staff: "高橋 健太",
        menuIds: ["cut", "brow"],
        menuNames: "デザインカット + 眉デザイン＆ケア",
        price: 7700,
        nominationFee: 0,
        totalPrice: 7700,
        status: "confirmed",
        note: "初来店のためカウンセリング10分多めに確保",
      },
      {
        id: "sr-b6",
        date: today,
        startTime: "17:00",
        endTime: "18:30",
        duration: 90,
        customerId: "sr-c6",
        customerName: "森田 陽子",
        staff: "中村 彩乃",
        menuIds: ["perm"],
        menuNames: "低温デジタルパーマ",
        price: 9900,
        nominationFee: 550,
        totalPrice: 10450,
        status: "confirmed",
        note: "仕事帰り来店、遅れる場合は電話連絡あり",
      },
    ]
  }

  function createDefaultState() {
    const today = todayIso()
    return {
      activeTab: "schedule",
      selectedDate: today,
      scheduleFilter: { staff: "all", status: "all" },
      customerSearch: "",
      customers: createSampleCustomers(),
      bookings: createSampleBookings(),
      draft: {
        customerMode: "existing",
        customerId: "sr-c1",
        newName: "",
        newKana: "",
        newPhone: "",
        date: today,
        startTime: "16:00",
        staff: STAFF_LIST[0],
        menuIds: ["cut", "treatment"],
        nomination: true,
        note: "",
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
        customers: Array.isArray(parsed.customers) ? parsed.customers : base.customers,
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : base.bookings,
        scheduleFilter: { ...base.scheduleFilter, ...(parsed.scheduleFilter || {}) },
        draft: { ...base.draft, ...(parsed.draft || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB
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
          if (parsed && Array.isArray(parsed.bookings)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // Not created yet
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
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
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
    if (lastSavedAt) {
      statusText += `（最終保存 ${lastSavedAt}）`
    }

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

    const connectBtn = document.getElementById("btn-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const reconnectBtn = document.getElementById("btn-reconnect-folder")
    if (reconnectBtn) reconnectBtn.addEventListener("click", reconnectFolder)
    const disconnectBtn = document.getElementById("btn-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)
  }

  function findStaffConflict(date, staff, startTime, duration, excludeId) {
    const startA = timeToMin(startTime)
    const endA = startA + duration
    return state.bookings.find((b) => {
      if (b.id === excludeId || b.status === "cancelled") return false
      if (b.date !== date || b.staff !== staff) return false
      const startB = timeToMin(b.startTime)
      const endB = timeToMin(b.endTime)
      return startA < endB && startB < endA
    })
  }

  // Tab 1: Today's Schedule
  function renderScheduleTab() {
    const panel = document.getElementById("tab-schedule")
    const dayBookings = state.bookings
      .filter((b) => b.date === state.selectedDate)
      .sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime))

    const activeDay = dayBookings.filter((b) => b.status !== "cancelled")
    const checkedOrDone = activeDay.filter((b) =>
      ["checked_in", "completed"].includes(b.status),
    ).length
    const totalRevenue = activeDay.reduce((sum, b) => sum + (Number(b.totalPrice) || 0), 0)
    const totalMinutes = activeDay.reduce((sum, b) => sum + (Number(b.duration) || 0), 0)

    const filtered = dayBookings.filter((b) => {
      if (state.scheduleFilter.staff !== "all" && b.staff !== state.scheduleFilter.staff) {
        return false
      }
      if (state.scheduleFilter.status !== "all" && b.status !== state.scheduleFilter.status) {
        return false
      }
      return true
    })

    const hourlySlots = [
      "10:00",
      "11:00",
      "12:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "18:00",
      "19:00",
    ]

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">対象日の有効予約</div>
          <div class="kpi-value primary">${activeDay.length}件</div>
          <div class="kpi-sub">${escapeHtml(state.selectedDate)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">来店済・会計済</div>
          <div class="kpi-value">${checkedOrDone}件</div>
          <div class="kpi-sub">残り来店待ち ${Math.max(0, activeDay.length - checkedOrDone)}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">見込み売上合計</div>
          <div class="kpi-value accent">${formatYen(totalRevenue)}</div>
          <div class="kpi-sub">指名料・税込合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">合計施術枠</div>
          <div class="kpi-value">${totalMinutes}分</div>
          <div class="kpi-sub">約 ${(totalMinutes / 60).toFixed(1)}時間分</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">時間帯別 予約カレンダー＆一覧</h2>
            <p class="card-subtitle">日付・担当スタッフ別に当日の空き状況と来店ステータスを管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-go-booking">＋ 新規予約を登録</button>
        </div>

        <div class="filter-bar">
          <input type="date" id="sched-date" class="form-input" style="max-width:190px;" value="${escapeHtml(state.selectedDate)}" />
          <select id="sched-staff" class="form-select">
            <option value="all">全スタッフ</option>
            ${STAFF_LIST.map(
              (s) =>
                `<option value="${escapeHtml(s)}" ${state.scheduleFilter.staff === s ? "selected" : ""}>${escapeHtml(s)}</option>`,
            ).join("")}
          </select>
          <select id="sched-status" class="form-select">
            <option value="all">全ステータス</option>
            ${Object.entries(STATUS_META)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${state.scheduleFilter.status === k ? "selected" : ""}>${v.label}</option>`,
              )
              .join("")}
          </select>
          <button type="button" class="btn btn-sm" id="btn-today">本日へ戻す</button>
        </div>

        <div class="slot-strip">
          ${hourlySlots
            .map((hour) => {
              const sMin = timeToMin(hour)
              const eMin = sMin + 60
              const hits = activeDay.filter(
                (b) => timeToMin(b.startTime) < eMin && timeToMin(b.endTime) > sMin,
              )
              return `
                <div class="slot-cell ${hits.length > 0 ? "has-booking" : ""}">
                  <div class="slot-time">${hour}台</div>
                  <div class="slot-count">${hits.length > 0 ? `${hits.length}件 施術中` : "空きあり"}</div>
                </div>
              `
            })
            .join("")}
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>この条件の予約はありません</h3>
                <p>日付やフィルタを変更するか、新規予約を登録してください。</p>
                <button type="button" class="btn btn-primary btn-sm" id="btn-go-booking-empty">＋ 新規予約を登録</button>
              </div>`
            : `<div class="item-list">
                ${filtered
                  .map((b) => {
                    const meta = STATUS_META[b.status] || {
                      label: b.status,
                      badgeClass: "badge-cancelled",
                    }
                    const nextMap = {
                      confirmed: { next: "checked_in", label: "来店受付" },
                      checked_in: { next: "completed", label: "会計完了" },
                    }
                    const nextAct = nextMap[b.status]
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="time-pill">${escapeHtml(b.startTime)} - ${escapeHtml(b.endTime)}</span>
                            <h3 class="item-title">${escapeHtml(b.customerName)} 様</h3>
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                          </div>
                          <div class="btn-row">
                            ${
                              nextAct
                                ? `<button type="button" class="btn btn-primary btn-sm" data-next-booking="${escapeHtml(b.id)}" data-next-status="${nextAct.next}">${nextAct.label}</button>`
                                : ""
                            }
                            ${
                              b.status !== "cancelled" && b.status !== "completed"
                                ? `<button type="button" class="btn btn-sm" data-cancel-booking="${escapeHtml(b.id)}">キャンセル</button>`
                                : ""
                            }
                            <button type="button" class="btn btn-danger btn-sm" data-del-booking="${escapeHtml(b.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>メニュー：<strong>${escapeHtml(b.menuNames)}</strong></span>
                          <span>担当：<strong>${escapeHtml(b.staff)}</strong></span>
                          <span>所要：<strong>${b.duration}分</strong></span>
                          <span>会計予定：<strong>${formatYen(b.totalPrice)}</strong>${b.nominationFee ? "（指名料込）" : ""}</span>
                        </div>
                        ${b.note ? `<p class="karte-note">予約メモ：${escapeHtml(b.note)}</p>` : ""}
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-go-booking").addEventListener("click", () => switchTab("booking"))
    const emptyBtn = document.getElementById("btn-go-booking-empty")
    if (emptyBtn) emptyBtn.addEventListener("click", () => switchTab("booking"))

    document.getElementById("sched-date").addEventListener("change", (e) => {
      state.selectedDate = e.target.value || todayIso()
      renderScheduleTab()
    })
    document.getElementById("sched-staff").addEventListener("change", (e) => {
      state.scheduleFilter.staff = e.target.value
      renderScheduleTab()
    })
    document.getElementById("sched-status").addEventListener("change", (e) => {
      state.scheduleFilter.status = e.target.value
      renderScheduleTab()
    })
    document.getElementById("btn-today").addEventListener("click", () => {
      state.selectedDate = todayIso()
      renderScheduleTab()
    })

    panel.querySelectorAll("[data-next-booking]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-next-booking")
        const nextStatus = btn.getAttribute("data-next-status")
        const bk = state.bookings.find((item) => item.id === id)
        if (!bk) return
        bk.status = nextStatus
        persistState()
        renderScheduleTab()
        showToast(
          `${bk.customerName} 様のステータスを「${STATUS_META[nextStatus].label}」にしました`,
        )
      })
    })

    panel.querySelectorAll("[data-cancel-booking]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-cancel-booking")
        const bk = state.bookings.find((item) => item.id === id)
        if (!bk) return
        if (!window.confirm(`${bk.customerName} 様の予約をキャンセル扱いにしますか？`)) return
        bk.status = "cancelled"
        persistState()
        renderScheduleTab()
        showToast("予約をキャンセル済にしました")
      })
    })

    panel.querySelectorAll("[data-del-booking]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-booking")
        const bk = state.bookings.find((item) => item.id === id)
        if (!bk) return
        if (!window.confirm(`${bk.customerName} 様の予約を削除しますか？`)) return
        state.bookings = state.bookings.filter((item) => item.id !== id)
        persistState()
        renderScheduleTab()
        showToast("予約を削除しました")
      })
    })
  }

  // Tab 2: New Booking (auto duration & price calculation)
  function renderBookingTab() {
    const panel = document.getElementById("tab-booking")
    const d = state.draft
    const selectedMenus = SERVICE_MENUS.filter((m) => (d.menuIds || []).includes(m.id))
    const totalDuration = selectedMenus.reduce((sum, m) => sum + m.duration, 0)
    const menuPrice = selectedMenus.reduce((sum, m) => sum + m.price, 0)
    const nominationFee = d.nomination ? 550 : 0
    const totalPrice = menuPrice + nominationFee
    const endTime = minToTime(timeToMin(d.startTime) + Math.max(totalDuration, 30))
    const conflict =
      totalDuration > 0
        ? findStaffConflict(d.date, d.staff, d.startTime, totalDuration, null)
        : null

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">新規予約登録</h2>
              <p class="card-subtitle">メニューを選ぶと所要時間・終了時刻・税込料金が自動計算されます。</p>
            </div>
          </div>

          <form id="new-booking-form">
            <div class="form-group">
              <label class="form-label">顧客の指定方法</label>
              <div class="btn-row">
                <label class="btn btn-sm ${d.customerMode === "existing" ? "btn-primary" : ""}" style="cursor:pointer;">
                  <input type="radio" name="cust-mode" value="existing" ${d.customerMode === "existing" ? "checked" : ""} class="hidden" />
                  既存顧客から選ぶ
                </label>
                <label class="btn btn-sm ${d.customerMode === "new" ? "btn-primary" : ""}" style="cursor:pointer;">
                  <input type="radio" name="cust-mode" value="new" ${d.customerMode === "new" ? "checked" : ""} class="hidden" />
                  新規顧客を同時登録
                </label>
              </div>
            </div>

            ${
              d.customerMode === "existing"
                ? `<div class="form-group">
                    <label class="form-label" for="bk-customer">顧客を選択 *</label>
                    <select id="bk-customer" class="form-select">
                      ${
                        state.customers.length === 0
                          ? `<option value="">（顧客未登録：新規登録に切り替えてください）</option>`
                          : state.customers
                              .map(
                                (c) =>
                                  `<option value="${escapeHtml(c.id)}" ${d.customerId === c.id ? "selected" : ""}>${escapeHtml(c.name)}（来店${c.visitCount}回 / ${escapeHtml(c.phone)}）</option>`,
                              )
                              .join("")
                      }
                    </select>
                  </div>`
                : `<div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="bk-new-name">お客様氏名 *</label>
                      <input type="text" id="bk-new-name" class="form-input" value="${escapeHtml(d.newName)}" placeholder="例：田中 花子" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="bk-new-kana">フリガナ</label>
                      <input type="text" id="bk-new-kana" class="form-input" value="${escapeHtml(d.newKana)}" placeholder="例：タナカ ハナコ" />
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="bk-new-phone">電話番号</label>
                    <input type="tel" id="bk-new-phone" class="form-input" value="${escapeHtml(d.newPhone)}" placeholder="例：090-0000-1234" />
                  </div>`
            }

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="bk-date">予約日 *</label>
                <input type="date" id="bk-date" class="form-input" value="${escapeHtml(d.date)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="bk-start">開始時間 *</label>
                <select id="bk-start" class="form-select">
                  ${TIME_SLOTS.map(
                    (t) =>
                      `<option value="${t}" ${d.startTime === t ? "selected" : ""}>${t}</option>`,
                  ).join("")}
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="bk-staff">担当スタッフ</label>
                <select id="bk-staff" class="form-select">
                  ${STAFF_LIST.map(
                    (s) =>
                      `<option value="${escapeHtml(s)}" ${d.staff === s ? "selected" : ""}>${escapeHtml(s)}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">指名オプション</label>
                <label style="display:flex;align-items:center;gap:8px;padding:9px 10px;border:1px solid var(--border);border-radius:8px;cursor:pointer;font-size:0.86rem;">
                  <input type="checkbox" id="bk-nomination" ${d.nomination ? "checked" : ""} />
                  <span>スタッフ指名あり（＋550円）</span>
                </label>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">施術メニュー（複数選択可） *</label>
              <div class="menu-grid">
                ${SERVICE_MENUS.map((m) => {
                  const checked = (d.menuIds || []).includes(m.id)
                  return `
                    <label class="menu-card ${checked ? "selected" : ""}">
                      <input type="checkbox" class="bk-menu-chk" value="${m.id}" ${checked ? "checked" : ""} />
                      <span>
                        <span class="menu-card-title">${escapeHtml(m.name)}</span>
                        <span class="menu-card-meta">${m.duration}分 ／ ${formatYen(m.price)}</span>
                      </span>
                    </label>
                  `
                }).join("")}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="bk-note">ご要望・施術メモ</label>
              <textarea id="bk-note" class="form-textarea" placeholder="例：カラーの明るさ相談、駐車場利用など">${escapeHtml(d.note)}</textarea>
            </div>

            <button type="submit" class="btn btn-primary">この内容で予約を登録する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">自動計算プレビュー</h2>
              <p class="card-subtitle">選択中メニューの合計所要時間と税込料金</p>
            </div>
          </div>

          <div class="calc-box">
            <div class="calc-row">
              <span>予約日時</span>
              <strong>${escapeHtml(d.date)} ${escapeHtml(d.startTime)} 〜 ${endTime}</strong>
            </div>
            <div class="calc-row">
              <span>担当スタッフ</span>
              <strong>${escapeHtml(d.staff)}</strong>
            </div>
            <div class="calc-row">
              <span>合計所要時間</span>
              <strong>${totalDuration}分</strong>
            </div>
            <div class="calc-row">
              <span>メニュー小計（${selectedMenus.length}件）</span>
              <strong>${formatYen(menuPrice)}</strong>
            </div>
            <div class="calc-row">
              <span>指名料</span>
              <strong>${formatYen(nominationFee)}</strong>
            </div>
            <div class="calc-total">
              <span>お会計予定（税込）</span>
              <span>${formatYen(totalPrice)}</span>
            </div>
          </div>

          ${
            conflict
              ? `<div class="warn-box">
                  ⚠️ 時間重複アラート：${escapeHtml(d.staff)} は ${escapeHtml(conflict.startTime)}〜${escapeHtml(conflict.endTime)} に ${escapeHtml(conflict.customerName)} 様の予約が入っています。
                </div>`
              : `<p class="form-hint" style="margin-top:12px;">✅ 選択した時間帯は担当スタッフの空き枠です。</p>`
          }
        </div>
      </div>
    `

    panel.querySelectorAll('input[name="cust-mode"]').forEach((r) => {
      r.addEventListener("change", (e) => {
        state.draft.customerMode = e.target.value
        renderBookingTab()
      })
    })
    const bkCust = document.getElementById("bk-customer")
    if (bkCust) {
      bkCust.addEventListener("change", (e) => {
        state.draft.customerId = e.target.value
      })
    }
    const newNameEl = document.getElementById("bk-new-name")
    if (newNameEl)
      newNameEl.addEventListener("input", (e) => (state.draft.newName = e.target.value))
    const newKanaEl = document.getElementById("bk-new-kana")
    if (newKanaEl)
      newKanaEl.addEventListener("input", (e) => (state.draft.newKana = e.target.value))
    const newPhoneEl = document.getElementById("bk-new-phone")
    if (newPhoneEl)
      newPhoneEl.addEventListener("input", (e) => (state.draft.newPhone = e.target.value))

    document.getElementById("bk-date").addEventListener("change", (e) => {
      state.draft.date = e.target.value || todayIso()
      renderBookingTab()
    })
    document.getElementById("bk-start").addEventListener("change", (e) => {
      state.draft.startTime = e.target.value
      renderBookingTab()
    })
    document.getElementById("bk-staff").addEventListener("change", (e) => {
      state.draft.staff = e.target.value
      renderBookingTab()
    })
    document.getElementById("bk-nomination").addEventListener("change", (e) => {
      state.draft.nomination = e.target.checked
      renderBookingTab()
    })
    panel.querySelectorAll(".bk-menu-chk").forEach((chk) => {
      chk.addEventListener("change", () => {
        const ids = Array.from(panel.querySelectorAll(".bk-menu-chk:checked")).map((c) => c.value)
        state.draft.menuIds = ids
        renderBookingTab()
      })
    })
    document.getElementById("bk-note").addEventListener("input", (e) => {
      state.draft.note = e.target.value
    })

    document.getElementById("new-booking-form").addEventListener("submit", (e) => {
      e.preventDefault()
      if (selectedMenus.length === 0) {
        showToast("施術メニューを1つ以上選択してください")
        return
      }
      let customerId = state.draft.customerId
      let customerName = ""

      if (state.draft.customerMode === "new" || state.customers.length === 0) {
        const name = (state.draft.newName || "").trim()
        if (!name) {
          showToast("お客様氏名を入力してください")
          return
        }
        const newCust = {
          id: `sr-c-${Date.now()}`,
          name,
          kana: (state.draft.newKana || "").trim(),
          phone: (state.draft.newPhone || "").trim() || "未登録",
          visitCount: 1,
          lastVisit: state.draft.date,
          preferredStaff: state.draft.staff,
          karteNote: state.draft.note.trim() || "新規登録",
        }
        state.customers.unshift(newCust)
        customerId = newCust.id
        customerName = newCust.name
      } else {
        const cust = state.customers.find((c) => c.id === customerId)
        if (!cust) {
          showToast("顧客を選択してください")
          return
        }
        cust.visitCount = (Number(cust.visitCount) || 0) + 1
        cust.lastVisit = state.draft.date
        customerName = cust.name
      }

      const booking = {
        id: `sr-b-${Date.now()}`,
        date: state.draft.date,
        startTime: state.draft.startTime,
        endTime,
        duration: totalDuration,
        customerId,
        customerName,
        staff: state.draft.staff,
        menuIds: [...state.draft.menuIds],
        menuNames: selectedMenus.map((m) => m.name).join(" + "),
        price: menuPrice,
        nominationFee,
        totalPrice,
        status: "confirmed",
        note: state.draft.note.trim(),
      }

      state.bookings.push(booking)
      state.selectedDate = booking.date
      state.draft.newName = ""
      state.draft.newKana = ""
      state.draft.newPhone = ""
      state.draft.note = ""
      persistState()
      showToast(
        `${customerName} 様の予約（${booking.startTime}〜${booking.endTime}）を登録しました`,
      )
      switchTab("schedule")
    })
  }

  // Tab 3: Customers & Karte
  function renderCustomersTab() {
    const panel = document.getElementById("tab-customers")
    const q = (state.customerSearch || "").trim().toLowerCase()
    const filtered = state.customers.filter((c) => {
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        (c.kana || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        (c.karteNote || "").toLowerCase().includes(q)
      )
    })

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">顧客カルテ・来店履歴（${state.customers.length}名）</h2>
            <p class="card-subtitle">施術の好み・注意点などのカルテ記録と、紐づく予約履歴を一覧管理できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-customer">＋ 顧客カルテを追加</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="cust-search" class="form-input" placeholder="氏名・フリガナ・電話番号・カルテメモで検索..." value="${escapeHtml(state.customerSearch)}" />
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する顧客カルテがありません</h3>
                <p>検索条件を変えるか、新規顧客カルテを登録してください。</p>
              </div>`
            : `<div class="item-list">
                ${filtered
                  .map((c) => {
                    const history = state.bookings
                      .filter((b) => b.customerId === c.id)
                      .sort((a, b) => (a.date < b.date ? 1 : -1))
                    const totalSpent = history
                      .filter((b) => b.status !== "cancelled")
                      .reduce((sum, b) => sum + (Number(b.totalPrice) || 0), 0)
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h3 class="item-title">${escapeHtml(c.name)} 様</h3>
                            ${c.kana ? `<span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(c.kana)}</span>` : ""}
                            <span class="badge badge-done">来店 ${c.visitCount}回</span>
                          </div>
                          <div class="btn-row">
                            <button type="button" class="btn btn-sm" data-edit-cust="${escapeHtml(c.id)}">カルテ編集</button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-cust="${escapeHtml(c.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>電話：<strong>${escapeHtml(c.phone)}</strong></span>
                          <span>担当傾向：<strong>${escapeHtml(c.preferredStaff || "指名なし")}</strong></span>
                          <span>最終来店：<strong>${escapeHtml(c.lastVisit || "-")}</strong></span>
                          <span>予約台帳累計：<strong>${formatYen(totalSpent)}</strong></span>
                        </div>
                        <p class="karte-note"><strong>カルテ記録：</strong>${escapeHtml(c.karteNote || "記録なし")}</p>
                        ${
                          history.length > 0
                            ? `<div class="history-list">
                                ${history
                                  .slice(0, 3)
                                  .map(
                                    (h) => `
                                    <div class="history-row">
                                      <span>${escapeHtml(h.date)} ${escapeHtml(h.startTime)} ／ ${escapeHtml(h.menuNames)}（担当：${escapeHtml(h.staff)}）</span>
                                      <strong>${formatYen(h.totalPrice)}</strong>
                                    </div>
                                  `,
                                  )
                                  .join("")}
                              </div>`
                            : ""
                        }
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document
      .getElementById("btn-add-customer")
      .addEventListener("click", () => openCustomerModal(null))
    document.getElementById("cust-search").addEventListener("input", (e) => {
      state.customerSearch = e.target.value
      renderCustomersTab()
    })

    panel.querySelectorAll("[data-edit-cust]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cust = state.customers.find((c) => c.id === btn.getAttribute("data-edit-cust"))
        if (cust) openCustomerModal(cust)
      })
    })
    panel.querySelectorAll("[data-del-cust]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-cust")
        const cust = state.customers.find((c) => c.id === id)
        if (!cust) return
        if (!window.confirm(`${cust.name} 様のカルテを削除しますか？`)) return
        state.customers = state.customers.filter((c) => c.id !== id)
        persistState()
        renderCustomersTab()
        showToast("顧客カルテを削除しました")
      })
    })
  }

  function openCustomerModal(customer) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    const isEdit = Boolean(customer)
    const c = customer || {
      name: "",
      kana: "",
      phone: "",
      visitCount: 1,
      lastVisit: todayIso(),
      preferredStaff: STAFF_LIST[0],
      karteNote: "",
    }

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? "顧客カルテを編集" : "新規顧客カルテを登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="cust-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-name">氏名 *</label>
              <input type="text" id="mc-name" class="form-input" required value="${escapeHtml(c.name)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-kana">フリガナ</label>
              <input type="text" id="mc-kana" class="form-input" value="${escapeHtml(c.kana || "")}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-phone">電話番号</label>
              <input type="tel" id="mc-phone" class="form-input" value="${escapeHtml(c.phone || "")}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-staff">主な担当スタッフ</label>
              <select id="mc-staff" class="form-select">
                ${STAFF_LIST.map(
                  (s) =>
                    `<option value="${escapeHtml(s)}" ${c.preferredStaff === s ? "selected" : ""}>${escapeHtml(s)}</option>`,
                ).join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-visits">来店回数</label>
              <input type="number" id="mc-visits" class="form-input" min="0" value="${Number(c.visitCount) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-last">最終来店日</label>
              <input type="date" id="mc-last" class="form-input" value="${escapeHtml(c.lastVisit || todayIso())}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mc-note">施術カルテ・好み・注意事項</label>
            <textarea id="mc-note" class="form-textarea">${escapeHtml(c.karteNote || "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "更新する" : "登録する"}</button>
          </div>
        </form>
      </div>
    `

    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("cust-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("mc-name").value.trim()
      if (!name) return
      const payload = {
        id: isEdit ? customer.id : `sr-c-${Date.now()}`,
        name,
        kana: document.getElementById("mc-kana").value.trim(),
        phone: document.getElementById("mc-phone").value.trim() || "未登録",
        preferredStaff: document.getElementById("mc-staff").value,
        visitCount: Math.max(
          0,
          Math.floor(Number(document.getElementById("mc-visits").value) || 0),
        ),
        lastVisit: document.getElementById("mc-last").value || todayIso(),
        karteNote: document.getElementById("mc-note").value.trim(),
      }
      if (isEdit) {
        state.customers = state.customers.map((item) => (item.id === customer.id ? payload : item))
        showToast("顧客カルテを更新しました")
      } else {
        state.customers.unshift(payload)
        showToast("新規顧客カルテを登録しました")
      }
      persistState()
      closeModal()
      renderCustomersTab()
    })
  }

  // Tab 4: Data Management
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
            Excelで文字化けしにくいUTF-8（BOM付き）形式で、予約台帳または顧客カルテ一覧を書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-bookings-csv">予約台帳CSV出力</button>
            <button type="button" class="btn btn-sm" id="btn-export-customers-csv">顧客カルテCSV出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            予約一覧・顧客カルテをまとめてJSON形式で保存・復元できます。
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
            サロン向けのサンプル予約6件・顧客カルテ6名を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-bookings-csv").addEventListener("click", () => {
      const headers = [
        "予約ID",
        "予約日",
        "開始",
        "終了",
        "所要時間(分)",
        "顧客名",
        "担当スタッフ",
        "メニュー",
        "合計金額(税込)",
        "ステータス",
        "メモ",
      ]
      const rows = state.bookings.map((b) => [
        b.id,
        b.date,
        b.startTime,
        b.endTime,
        b.duration,
        b.customerName,
        b.staff,
        b.menuNames,
        b.totalPrice,
        (STATUS_META[b.status] && STATUS_META[b.status].label) || b.status,
        b.note,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`square-reserve-bookings-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("予約台帳CSVをダウンロードしました")
    })

    document.getElementById("btn-export-customers-csv").addEventListener("click", () => {
      const headers = [
        "顧客ID",
        "氏名",
        "フリガナ",
        "電話番号",
        "来店回数",
        "最終来店日",
        "担当スタッフ",
        "カルテメモ",
      ]
      const rows = state.customers.map((c) => [
        c.id,
        c.name,
        c.kana,
        c.phone,
        c.visitCount,
        c.lastVisit,
        c.preferredStaff,
        c.karteNote,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`square-reserve-customers-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("顧客カルテCSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(
        `square-reserve-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.bookings)) {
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
      if (!window.confirm("現在の予約・顧客カルテをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録されている予約・顧客カルテをすべて0件に初期化しますか？")) return
      state.bookings = []
      state.customers = []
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
    if (tabName === "booking") renderBookingTab()
    if (tabName === "customers") renderCustomersTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderScheduleTab()
    renderBookingTab()
    renderCustomersTab()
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
