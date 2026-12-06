;(() => {
  "use strict"

  const STORAGE_KEY = "repitte_daitai_board_v1"
  const IDB_NAME = "repitte_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "repitte-board-data.json"

  const STATUS_LABELS = {
    confirmed: "確定済",
    pending: "仮予約",
    visited: "来店済",
    cancelled: "キャンセル",
  }

  const REPEAT_LABELS = {
    needed: "リピート案内待ち",
    sent: "案内済",
    booked: "次回予約済",
  }

  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))
  const VALID_REPEATS = new Set(Object.keys(REPEAT_LABELS))

  let state = {
    version: 1,
    menus: [],
    staff: [],
    bookings: [],
  }

  let editingBookingId = null
  let editingMenuId = null
  let editingStaffId = null

  const filters = {
    keyword: "",
    staffId: "all",
    status: "all",
    repeatStatus: "all",
  }

  let fsDirHandle = null
  let fsPendingHandle = null
  let lastSavedAt = ""
  let toastTimer = null

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
  }

  function formatDateTime(date) {
    return `${formatDate(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  }

  function offsetDays(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return formatDate(d)
  }

  function createSeedState() {
    return {
      version: 1,
      menus: [
        { id: "MN-001", name: "カット＋髪質改善トリートメント", minutes: 90, price: 11800 },
        { id: "MN-002", name: "パリジェンヌラッシュリフト", minutes: 60, price: 6600 },
        { id: "MN-003", name: "定額ジェルネイル（オフ込）", minutes: 90, price: 7700 },
        { id: "MN-004", name: "骨盤矯正＋全身もみほぐし整体", minutes: 60, price: 6800 },
      ],
      staff: [
        { id: "ST-001", name: "高橋 優子", role: "店長 / 髪質改善・カット担当" },
        { id: "ST-002", name: "中村 彩", role: "アイリスト・ネイリスト" },
        { id: "ST-003", name: "鈴木 健太", role: "整体・ドライヘッドスパ担当" },
      ],
      bookings: [
        {
          id: "KR-001",
          date: offsetDays(0),
          time: "10:00",
          customer: "佐藤 美穂",
          contact: "miho_s（LINE） / 090-1122-3344",
          menuId: "MN-001",
          staffId: "ST-001",
          visits: 7,
          nextDate: offsetDays(42),
          status: "confirmed",
          repeatStatus: "booked",
          karte:
            "根元6レベルアッシュ＋毛先8レベル。乾燥しやすいためオイル仕上げ好み。45日周期で安定来店。",
        },
        {
          id: "KR-002",
          date: offsetDays(0),
          time: "13:00",
          customer: "小林 恵理",
          contact: "eri.k（LINE） / 090-9988-7766",
          menuId: "MN-002",
          staffId: "ST-002",
          visits: 4,
          nextDate: offsetDays(30),
          status: "confirmed",
          repeatStatus: "needed",
          karte:
            "右目のみやや下がりまつ毛のためロッドM使用。施術後コーティング美容液の購入に関心あり。",
        },
        {
          id: "KR-003",
          date: offsetDays(-3),
          time: "15:30",
          customer: "森川 玲奈",
          contact: "rena_m（LINE） / 080-5544-3322",
          menuId: "MN-003",
          staffId: "ST-002",
          visits: 6,
          nextDate: offsetDays(25),
          status: "visited",
          repeatStatus: "needed",
          karte:
            "スキンベージュ＋細フレンチ仕上げ。オフィス規定のためパーツ控えめ。3週間後に次回案内送付予定。",
        },
        {
          id: "KR-004",
          date: offsetDays(1),
          time: "11:00",
          customer: "田中 健一",
          contact: "tanaka_k（LINE） / 080-5566-7788",
          menuId: "MN-004",
          staffId: "ST-003",
          visits: 5,
          nextDate: offsetDays(14),
          status: "confirmed",
          repeatStatus: "sent",
          karte:
            "デスクワークによる右肩甲骨と腰のハリ強め。強めの圧が好み。2週間おきのメンテ継続中。",
        },
        {
          id: "KR-005",
          date: offsetDays(2),
          time: "14:00",
          customer: "山口 真由",
          contact: "mayu_y（LINE） / 070-2211-8899",
          menuId: "MN-001",
          staffId: "ST-001",
          visits: 1,
          nextDate: offsetDays(35),
          status: "pending",
          repeatStatus: "needed",
          karte:
            "Instagram経由の初回仮予約。敏感肌のためカラー剤パッチテストとカウンセリング15分確保。",
        },
        {
          id: "KR-006",
          date: offsetDays(-10),
          time: "17:00",
          customer: "渡辺 直樹",
          contact: "naoki_w（LINE） / 070-2233-4455",
          menuId: "MN-004",
          staffId: "ST-003",
          visits: 9,
          nextDate: offsetDays(4),
          status: "visited",
          repeatStatus: "sent",
          karte:
            "施術後に首の可動域改善。次回推奨日が近いためLINEで空き枠案内を送付済み（返信待ち）。",
        },
      ],
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function generateId(prefix, list) {
    let maxNum = 0
    const regex = new RegExp(`^${prefix}-(\\d+)$`)
    for (const row of list) {
      const m = String(row.id || "").match(regex)
      if (m) {
        const num = Number(m[1])
        if (num > maxNum) maxNum = num
      }
    }
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3000)
  }

  function normalizeState(raw) {
    const menus = Array.isArray(raw?.menus)
      ? raw.menus
          .filter((m) => m && typeof m.name === "string" && m.name.trim())
          .map((m, idx) => ({
            id:
              typeof m.id === "string" && m.id.trim()
                ? m.id.trim()
                : `MN-${String(idx + 1).padStart(3, "0")}`,
            name: m.name.trim(),
            minutes: Math.max(10, Number(m.minutes) || 60),
            price: Math.max(0, Number(m.price) || 0),
          }))
      : []

    const staff = Array.isArray(raw?.staff)
      ? raw.staff
          .filter((s) => s && typeof s.name === "string" && s.name.trim())
          .map((s, idx) => ({
            id:
              typeof s.id === "string" && s.id.trim()
                ? s.id.trim()
                : `ST-${String(idx + 1).padStart(3, "0")}`,
            name: s.name.trim(),
            role: typeof s.role === "string" ? s.role.trim() : "",
          }))
      : []

    const bookings = Array.isArray(raw?.bookings)
      ? raw.bookings
          .filter((b) => b && typeof b.customer === "string" && b.customer.trim())
          .map((b, idx) => ({
            id:
              typeof b.id === "string" && b.id.trim()
                ? b.id.trim()
                : `KR-${String(idx + 1).padStart(3, "0")}`,
            date: typeof b.date === "string" && b.date ? b.date : offsetDays(0),
            time: typeof b.time === "string" && b.time ? b.time : "10:00",
            customer: b.customer.trim(),
            contact: typeof b.contact === "string" ? b.contact.trim() : "",
            menuId: typeof b.menuId === "string" ? b.menuId.trim() : "",
            staffId: typeof b.staffId === "string" ? b.staffId.trim() : "",
            visits: Math.max(1, Number(b.visits) || 1),
            nextDate: typeof b.nextDate === "string" ? b.nextDate : "",
            status: VALID_STATUSES.has(b.status) ? b.status : "confirmed",
            repeatStatus: VALID_REPEATS.has(b.repeatStatus) ? b.repeatStatus : "needed",
            karte: typeof b.karte === "string" ? b.karte : "",
          }))
      : []

    return { version: 1, menus, staff, bookings }
  }

  // --- IndexedDB for File System Access API ---
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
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

  async function idbSetHandle(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  }

  async function idbGetHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly")
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => {
        db.close()
        resolve(req.result || null)
      }
      req.onerror = () => {
        db.close()
        reject(req.error)
      }
    })
  }

  async function idbClearHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  }

  function isFsSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function writeStateToFolder(handle) {
    const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function readStateFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: false })
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  function saveLocalOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatDateTime(new Date())
    } catch {
      // Ignore quota errors
    }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        state = createSeedState()
        saveLocalOnly()
        return
      }
      state = normalizeState(JSON.parse(raw))
    } catch {
      state = createSeedState()
      saveLocalOnly()
    }
  }

  async function saveState() {
    saveLocalOnly()
    if (fsDirHandle) {
      try {
        await writeStateToFolder(fsDirHandle)
        lastSavedAt = formatDateTime(new Date())
      } catch {
        fsPendingHandle = fsDirHandle
        fsDirHandle = null
        showToast(
          "フォルダへの自動保存に失敗しました。再接続してください（localStorageには保存済み）",
        )
      }
    }
    renderStorageStatus()
  }

  async function restoreSavedFolderHandle() {
    if (!isFsSupported()) {
      renderStorageStatus()
      return
    }
    try {
      const handle = await idbGetHandle()
      if (!handle) {
        renderStorageStatus()
        return
      }
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsDirHandle = handle
        fsPendingHandle = null
        const folderState = await readStateFromFolder(handle)
        if (folderState) {
          state = folderState
          saveLocalOnly()
          renderAll()
        }
      } else {
        fsPendingHandle = handle
        fsDirHandle = null
      }
    } catch {
      fsDirHandle = null
      fsPendingHandle = null
    }
    renderStorageStatus()
  }

  async function connectFolder() {
    if (!isFsSupported()) {
      showToast("お使いのブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で動作します）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const existing = await readStateFromFolder(handle)
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダ「${handle.name}」に既存データ（${DATA_FILENAME}）が見つかりました。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データで上書き保存する`,
        )
        if (shouldLoad) {
          state = existing
          resetAllEditStates()
        }
      }
      fsDirHandle = handle
      fsPendingHandle = null
      await idbSetHandle(handle)
      await saveState()
      renderAll()
      showToast(`フォルダ「${handle.name}」への自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!fsPendingHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsPendingHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsDirHandle = fsPendingHandle
        fsPendingHandle = null
        const folderState = await readStateFromFolder(fsDirHandle)
        if (folderState) {
          const shouldLoad = window.confirm(
            `フォルダ「${fsDirHandle.name}」のデータ（${DATA_FILENAME}）を読み込みますか？\n\nOK：フォルダのデータを読み込む\nキャンセル：現在の画面データで上書き保存する`,
          )
          if (shouldLoad) {
            state = folderState
            resetAllEditStates()
          }
        }
        await saveState()
        renderAll()
        showToast(`フォルダ「${fsDirHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "フォルダ自動保存の連携を解除して、ブラウザ内保存（localStorage）のみに戻しますか？",
      )
    ) {
      return
    }
    fsDirHandle = null
    fsPendingHandle = null
    try {
      await idbClearHandle()
    } catch {
      // Ignore
    }
    renderStorageStatus()
    showToast("フォルダ連携を解除しました（localStorageへ保存継続）")
  }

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

  function getMenuById(id) {
    return state.menus.find((m) => m.id === id)
  }

  function getStaffById(id) {
    return state.staff.find((s) => s.id === id)
  }

  function renderStorageStatus() {
    const bar = document.getElementById("storage-bar")
    const barText = document.getElementById("storage-status-text")
    const btnBarConnect = document.getElementById("btn-bar-connect")
    const btnBarReconnect = document.getElementById("btn-bar-reconnect")

    const dataStatus = document.getElementById("data-fs-status")
    const btnFsConnect = document.getElementById("btn-fs-connect")
    const btnFsReconnect = document.getElementById("btn-fs-reconnect")
    const btnFsDisconnect = document.getElementById("btn-fs-disconnect")

    bar.classList.remove("is-connected", "is-reconnect")
    const timeSuffix = lastSavedAt ? `（最終保存: ${lastSavedAt}）` : ""

    if (!isFsSupported()) {
      const msg = `保存先: ブラウザ内保存（localStorage）※フォルダ自動保存非対応ブラウザ ${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.classList.add("hidden")
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
      return
    }

    if (fsDirHandle) {
      bar.classList.add("is-connected")
      const msg = `保存先: PCフォルダ「${fsDirHandle.name}/${DATA_FILENAME}」へ自動保存中 ${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.textContent = "保存フォルダを変更"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを変更"
      btnFsConnect.classList.remove("hidden")
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.remove("hidden")
      return
    }

    if (fsPendingHandle) {
      bar.classList.add("is-reconnect")
      const msg = `保存先: ブラウザ内保存中（前回フォルダ「${fsPendingHandle.name}」への再接続が必要） ${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.textContent = "別フォルダを選択"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnFsConnect.textContent = "別フォルダを選択"
      btnFsConnect.classList.remove("hidden")
      btnFsReconnect.classList.remove("hidden")
      btnFsDisconnect.classList.remove("hidden")
      return
    }

    const msg = `保存先: ブラウザ内保存（localStorage） ${timeSuffix}`
    barText.textContent = msg
    dataStatus.textContent = msg
    btnBarConnect.textContent = "フォルダ自動保存を設定"
    btnBarConnect.classList.remove("hidden")
    btnBarReconnect.classList.add("hidden")
    btnFsConnect.textContent = "保存フォルダを選択"
    btnFsConnect.classList.remove("hidden")
    btnFsReconnect.classList.add("hidden")
    btnFsDisconnect.classList.add("hidden")
  }

  function renderSelectOptions() {
    const filterStaff = document.getElementById("filter-staff")
    const fMenu = document.getElementById("f-menu")
    const fStaff = document.getElementById("f-staff")

    const prevMenu = fMenu.value
    const prevStaff = fStaff.value

    filterStaff.innerHTML =
      `<option value="all">すべての担当スタッフ</option>` +
      state.staff
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
    filterStaff.value = state.staff.some((s) => s.id === filters.staffId) ? filters.staffId : "all"

    if (state.menus.length === 0) {
      fMenu.innerHTML = `<option value="">（先にタブ3でメニューを登録してください）</option>`
    } else {
      fMenu.innerHTML = state.menus
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}（${m.minutes}分 / ¥${m.price.toLocaleString()}）</option>`,
        )
        .join("")
      if (prevMenu && state.menus.some((m) => m.id === prevMenu)) {
        fMenu.value = prevMenu
      }
    }

    if (state.staff.length === 0) {
      fStaff.innerHTML = `<option value="">（先にタブ3でスタッフを登録してください）</option>`
    } else {
      fStaff.innerHTML = state.staff
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
      if (prevStaff && state.staff.some((s) => s.id === prevStaff)) {
        fStaff.value = prevStaff
      }
    }
  }

  function renderRepeatChips() {
    document.querySelectorAll("#repeat-chips .chip-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.repeat === filters.repeatStatus)
    })
  }

  function renderKpis() {
    const total = state.bookings.length
    const confirmed = state.bookings.filter((b) => b.status === "confirmed").length
    const repeatNeeded = state.bookings.filter(
      (b) => b.repeatStatus === "needed" && b.status !== "cancelled",
    ).length
    const sales = state.bookings
      .filter((b) => b.status !== "cancelled")
      .reduce((acc, b) => acc + (getMenuById(b.menuId)?.price || 0), 0)

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-confirmed").textContent = `${confirmed}件`
    document.getElementById("kpi-repeat").textContent = `${repeatNeeded}名`
    document.getElementById("kpi-sales").textContent = `¥${sales.toLocaleString()}`
  }

  function renderBookingList() {
    const kw = filters.keyword.trim().toLowerCase()
    const filtered = state.bookings
      .filter((b) => {
        if (filters.staffId !== "all" && b.staffId !== filters.staffId) return false
        if (filters.status !== "all" && b.status !== filters.status) return false
        if (filters.repeatStatus !== "all" && b.repeatStatus !== filters.repeatStatus) return false
        if (kw) {
          const menu = getMenuById(b.menuId)
          const staff = getStaffById(b.staffId)
          const hay = [
            b.id,
            b.customer,
            b.contact,
            b.karte,
            menu ? menu.name : "",
            staff ? staff.name : "",
          ]
            .join(" ")
            .toLowerCase()
          if (!hay.includes(kw)) return false
        }
        return true
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))

    document.getElementById("list-count-text").textContent =
      `${filtered.length}件を表示中（全${state.bookings.length}件）`

    const listEl = document.getElementById("booking-list")
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state">条件に一致する予約・カルテがありません。検索条件を緩めるか「＋ 新規予約・カルテ登録」から追加してください。</div>`
      return
    }

    listEl.innerHTML = filtered
      .map((b) => {
        const menu = getMenuById(b.menuId)
        const staff = getStaffById(b.staffId)
        const statusLabel = STATUS_LABELS[b.status] || b.status
        const repeatLabel = REPEAT_LABELS[b.repeatStatus] || b.repeatStatus

        return `<article class="record-card status-${escapeHtml(b.status)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(b.id)} ｜ ${escapeHtml(b.date)} ${escapeHtml(b.time)}</div>
              <h3 class="record-title">${escapeHtml(b.customer)}（累計${b.visits}回目）</h3>
              <div class="record-sub">${escapeHtml(menu ? menu.name : "未設定メニュー")}${menu ? `（${menu.minutes}分 / ¥${menu.price.toLocaleString()}）` : ""}</div>
            </div>
            <div class="record-badges">
              <span class="badge badge-status-${escapeHtml(b.status)}">${escapeHtml(statusLabel)}</span>
              <span class="badge badge-repeat-${escapeHtml(b.repeatStatus)}">${escapeHtml(repeatLabel)}</span>
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">担当スタッフ</span>
              <span class="meta-value">${escapeHtml(staff ? staff.name : "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">LINE名・連絡先</span>
              <span class="meta-value">${escapeHtml(b.contact || "—")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">次回推奨日</span>
              <span class="meta-value">${escapeHtml(b.nextDate || "未設定")}</span>
            </div>
          </div>

          ${b.karte ? `<div class="record-memo">${escapeHtml(b.karte)}</div>` : ""}

          <div class="record-footer">
            <div class="btn-row">
              ${b.status !== "visited" && b.status !== "cancelled" ? `<button type="button" class="btn btn-primary btn-sm" data-action="visit" data-id="${escapeHtml(b.id)}">来店済（回数+1）</button>` : ""}
              ${b.repeatStatus === "needed" ? `<button type="button" class="btn btn-secondary btn-sm" data-action="repeat-sent" data-id="${escapeHtml(b.id)}">リピート案内済</button>` : ""}
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(b.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(b.id)}">削除</button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasterLists() {
    const menuList = document.getElementById("menu-master-list")
    if (state.menus.length === 0) {
      menuList.innerHTML = `<div class="empty-state compact">施術メニューがまだ登録されていません。</div>`
    } else {
      menuList.innerHTML = state.menus
        .map(
          (m) => `<div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(m.name)}</span>
              <span class="master-desc">${m.minutes}分 ／ ¥${m.price.toLocaleString()}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-menu-edit="${escapeHtml(m.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-menu-del="${escapeHtml(m.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }

    const staffList = document.getElementById("staff-master-list")
    if (state.staff.length === 0) {
      staffList.innerHTML = `<div class="empty-state compact">担当スタッフがまだ登録されていません。</div>`
    } else {
      staffList.innerHTML = state.staff
        .map(
          (s) => `<div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(s.name)}</span>
              <span class="master-desc">${escapeHtml(s.role || "メモなし")}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-staff-edit="${escapeHtml(s.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-staff-del="${escapeHtml(s.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }
  }

  function resetBookingForm() {
    editingBookingId = null
    document.getElementById("booking-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = offsetDays(0)
    document.getElementById("f-time").value = "10:00"
    document.getElementById("f-visits").value = "1"
    document.getElementById("f-next-date").value = offsetDays(30)
    document.getElementById("f-status").value = "confirmed"
    document.getElementById("f-repeat-status").value = "needed"
    document.getElementById("form-heading").textContent = "新規予約・施術カルテの登録"
    document.getElementById("btn-form-submit").textContent = "予約とカルテを保存"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function startEditBooking(id) {
    const b = state.bookings.find((item) => item.id === id)
    if (!b) return
    editingBookingId = b.id
    document.getElementById("f-id").value = b.id
    document.getElementById("f-date").value = b.date
    document.getElementById("f-time").value = b.time
    document.getElementById("f-customer").value = b.customer
    document.getElementById("f-contact").value = b.contact || ""
    document.getElementById("f-menu").value = b.menuId
    document.getElementById("f-staff").value = b.staffId
    document.getElementById("f-visits").value = String(b.visits)
    document.getElementById("f-next-date").value = b.nextDate || ""
    document.getElementById("f-status").value = b.status
    document.getElementById("f-repeat-status").value = b.repeatStatus
    document.getElementById("f-karte").value = b.karte || ""
    document.getElementById("form-heading").textContent = `予約・カルテを編集（${b.id}）`
    document.getElementById("btn-form-submit").textContent = "変更を上書き保存"
    document.getElementById("form-edit-banner-text").textContent =
      `編集中: ${b.customer}様（${b.date} ${b.time}）`
    document.getElementById("form-edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  function resetMenuForm() {
    editingMenuId = null
    document.getElementById("menu-form").reset()
    document.getElementById("mm-id").value = ""
    document.getElementById("mm-minutes").value = "60"
    document.getElementById("mm-price").value = "8800"
    document.getElementById("btn-mm-submit").textContent = "メニューを追加"
    document.getElementById("btn-mm-cancel").classList.add("hidden")
  }

  function resetStaffForm() {
    editingStaffId = null
    document.getElementById("staff-form").reset()
    document.getElementById("ms-id").value = ""
    document.getElementById("btn-ms-submit").textContent = "スタッフを追加"
    document.getElementById("btn-ms-cancel").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetBookingForm()
    resetMenuForm()
    resetStaffForm()
  }

  function renderAll() {
    renderSelectOptions()
    renderRepeatChips()
    renderKpis()
    renderBookingList()
    renderMasterLists()
    renderStorageStatus()
  }

  function csvCell(v) {
    return `"${String(v ?? "").replace(/"/g, '""')}"`
  }

  function downloadFile(filename, content, mimeType) {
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

  function exportCsv() {
    const header = [
      "カルテID",
      "来店日",
      "開始時刻",
      "お客様名",
      "LINE名・連絡先",
      "施術メニュー",
      "金額",
      "担当スタッフ",
      "累計来店回数",
      "次回推奨日",
      "予約ステータス",
      "リピート案内状況",
      "施術カルテメモ",
    ]
    const rows = state.bookings.map((b) => {
      const menu = getMenuById(b.menuId)
      const staff = getStaffById(b.staffId)
      return [
        b.id,
        b.date,
        b.time,
        b.customer,
        b.contact,
        menu ? menu.name : "",
        menu ? menu.price : 0,
        staff ? staff.name : "",
        b.visits,
        b.nextDate,
        STATUS_LABELS[b.status] || b.status,
        REPEAT_LABELS[b.repeatStatus] || b.repeatStatus,
        b.karte,
      ]
        .map(csvCell)
        .join(",")
    })
    const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n")
    downloadFile(`repitte-karte-${formatDate(new Date())}.csv`, csv, "text/csv;charset=utf-8")
    showToast("CSVファイルをダウンロードしました")
  }

  function exportJson() {
    downloadFile(
      `repitte-backup-${formatDate(new Date())}.json`,
      JSON.stringify(state, null, 2),
      "application/json",
    )
    showToast("JSONバックアップを保存しました")
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetBookingForm()
      switchTab("form")
    })
    document.getElementById("btn-list-new").addEventListener("click", () => {
      resetBookingForm()
      switchTab("form")
    })
    document.getElementById("btn-bar-data").addEventListener("click", () => switchTab("data"))
    document.getElementById("btn-bar-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-bar-reconnect").addEventListener("click", reconnectFolder)
    document.getElementById("btn-fs-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-fs-reconnect").addEventListener("click", reconnectFolder)
    document.getElementById("btn-fs-disconnect").addEventListener("click", disconnectFolder)

    document.getElementById("filter-keyword").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderBookingList()
    })
    document.getElementById("filter-staff").addEventListener("change", (e) => {
      filters.staffId = e.target.value
      renderBookingList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderBookingList()
    })
    document.getElementById("repeat-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-repeat]")
      if (!btn) return
      filters.repeatStatus = btn.dataset.repeat
      renderRepeatChips()
      renderBookingList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.keyword = ""
      filters.staffId = "all"
      filters.status = "all"
      filters.repeatStatus = "all"
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-staff").value = "all"
      document.getElementById("filter-status").value = "all"
      renderRepeatChips()
      renderBookingList()
    })

    document.getElementById("booking-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const target = state.bookings.find((b) => b.id === id)
      if (!target) return

      if (action === "visit") {
        target.status = "visited"
        target.visits = Number(target.visits) + 1
        await saveState()
        renderKpis()
        renderBookingList()
        showToast(`${target.customer}様を来店済（累計${target.visits}回）に更新しました`)
      } else if (action === "repeat-sent") {
        target.repeatStatus = "sent"
        await saveState()
        renderKpis()
        renderBookingList()
        showToast(`${target.customer}様をリピート案内済にしました`)
      } else if (action === "edit") {
        startEditBooking(id)
      } else if (action === "delete") {
        if (!window.confirm(`${target.customer}様のカルテ（${target.id}）を削除しますか？`)) return
        state.bookings = state.bookings.filter((b) => b.id !== id)
        await saveState()
        renderKpis()
        renderBookingList()
        showToast("予約・カルテを削除しました")
      }
    })

    document.getElementById("btn-cancel-edit").addEventListener("click", resetBookingForm)
    document.getElementById("btn-form-clear").addEventListener("click", resetBookingForm)

    document.getElementById("booking-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const customer = document.getElementById("f-customer").value.trim()
      const date = document.getElementById("f-date").value
      const time = document.getElementById("f-time").value
      const menuId = document.getElementById("f-menu").value
      const staffId = document.getElementById("f-staff").value

      if (!customer || !date || !time || !menuId || !staffId) {
        showToast("必須項目（来店日・開始時刻・お客様名・メニュー・担当）を入力してください")
        return
      }

      const record = {
        id: editingBookingId || generateId("KR", state.bookings),
        date,
        time,
        customer,
        contact: document.getElementById("f-contact").value.trim(),
        menuId,
        staffId,
        visits: Math.max(1, Number(document.getElementById("f-visits").value) || 1),
        nextDate: document.getElementById("f-next-date").value,
        status: document.getElementById("f-status").value,
        repeatStatus: document.getElementById("f-repeat-status").value,
        karte: document.getElementById("f-karte").value.trim(),
      }

      if (editingBookingId) {
        state.bookings = state.bookings.map((b) => (b.id === editingBookingId ? record : b))
        showToast("予約・施術カルテを更新しました")
      } else {
        state.bookings.unshift(record)
        showToast("新規予約・施術カルテを登録しました")
      }

      await saveState()
      resetBookingForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("menu-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("mm-name").value.trim()
      if (!name) {
        showToast("メニュー名を入力してください")
        return
      }
      const item = {
        id: editingMenuId || generateId("MN", state.menus),
        name,
        minutes: Math.max(10, Number(document.getElementById("mm-minutes").value) || 60),
        price: Math.max(0, Number(document.getElementById("mm-price").value) || 0),
      }
      if (editingMenuId) {
        state.menus = state.menus.map((m) => (m.id === editingMenuId ? item : m))
        showToast("メニューを更新しました")
      } else {
        state.menus.push(item)
        showToast("メニューを追加しました")
      }
      await saveState()
      resetMenuForm()
      renderAll()
    })

    document.getElementById("btn-mm-cancel").addEventListener("click", resetMenuForm)

    document.getElementById("menu-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-menu-edit]")
      const delBtn = e.target.closest("[data-menu-del]")
      if (editBtn) {
        const m = getMenuById(editBtn.dataset.menuEdit)
        if (!m) return
        editingMenuId = m.id
        document.getElementById("mm-id").value = m.id
        document.getElementById("mm-name").value = m.name
        document.getElementById("mm-minutes").value = String(m.minutes)
        document.getElementById("mm-price").value = String(m.price)
        document.getElementById("btn-mm-submit").textContent = "メニューを更新"
        document.getElementById("btn-mm-cancel").classList.remove("hidden")
      } else if (delBtn) {
        const id = delBtn.dataset.menuDel
        if (state.menus.length <= 1) {
          showToast("メニューは最低1件残してください")
          return
        }
        if (!window.confirm("このメニューを削除しますか？")) return
        state.menus = state.menus.filter((m) => m.id !== id)
        await saveState()
        resetMenuForm()
        renderAll()
        showToast("メニューを削除しました")
      }
    })

    document.getElementById("staff-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("ms-name").value.trim()
      if (!name) {
        showToast("スタッフ名を入力してください")
        return
      }
      const item = {
        id: editingStaffId || generateId("ST", state.staff),
        name,
        role: document.getElementById("ms-role").value.trim(),
      }
      if (editingStaffId) {
        state.staff = state.staff.map((s) => (s.id === editingStaffId ? item : s))
        showToast("スタッフ情報を更新しました")
      } else {
        state.staff.push(item)
        showToast("スタッフを追加しました")
      }
      await saveState()
      resetStaffForm()
      renderAll()
    })

    document.getElementById("btn-ms-cancel").addEventListener("click", resetStaffForm)

    document.getElementById("staff-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-staff-edit]")
      const delBtn = e.target.closest("[data-staff-del]")
      if (editBtn) {
        const s = getStaffById(editBtn.dataset.staffEdit)
        if (!s) return
        editingStaffId = s.id
        document.getElementById("ms-id").value = s.id
        document.getElementById("ms-name").value = s.name
        document.getElementById("ms-role").value = s.role || ""
        document.getElementById("btn-ms-submit").textContent = "スタッフを更新"
        document.getElementById("btn-ms-cancel").classList.remove("hidden")
      } else if (delBtn) {
        const id = delBtn.dataset.staffDel
        if (state.staff.length <= 1) {
          showToast("スタッフは最低1名残してください")
          return
        }
        if (!window.confirm("このスタッフを削除しますか？")) return
        state.staff = state.staff.filter((s) => s.id !== id)
        await saveState()
        resetStaffForm()
        renderAll()
        showToast("スタッフを削除しました")
      }
    })

    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJson)

    document.getElementById("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || ""))
          if (!Array.isArray(parsed.bookings)) {
            throw new Error("Invalid format")
          }
          state = normalizeState(parsed)
          resetAllEditStates()
          await saveState()
          renderAll()
          showToast("JSONファイルからデータを復元しました")
        } catch {
          showToast("JSONファイルの形式が正しくありません")
        } finally {
          e.target.value = ""
        }
      }
      reader.readAsText(file)
    })

    document.getElementById("btn-reseed-sample").addEventListener("click", async () => {
      if (!window.confirm("現在のデータを初期サンプルデータ（6件）へ戻しますか？")) return
      state = createSeedState()
      resetAllEditStates()
      await saveState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", async () => {
      if (
        !window.confirm(
          "すべての予約・カルテデータを0件に初期化しますか？（メニュー・スタッフ設定は残ります）",
        )
      ) {
        return
      }
      state.bookings = []
      resetBookingForm()
      await saveState()
      renderAll()
      showToast("予約・カルテデータを0件に初期化しました")
    })
  }

  function init() {
    loadLocalState()
    bindEvents()
    resetBookingForm()
    renderAll()
    restoreSavedFolderHandle()
  }

  init()
})()
