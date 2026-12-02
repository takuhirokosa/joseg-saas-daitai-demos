;(() => {
  "use strict"

  const STORAGE_KEY = "timerex_daitai_demo_v1"
  const IDB_NAME = "timerex_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const DATA_FILENAME = "timerex-daitai-data.json"
  const ONLINE_LOCATION_ID = "online"
  const VISIT_LOCATION_ID = "visit"

  const STATUS_OPTIONS = ["確定", "調整中", "キャンセル"]

  let state = {
    version: 1,
    calendarTypes: [],
    resources: [],
    bookings: [],
  }

  let activeTab = "list"
  let filters = {
    keyword: "",
    status: "",
    memberId: "",
    locationId: "",
  }

  let editingBookingId = ""
  let editingCalendarTypeId = ""
  let editingResourceId = ""

  let dirHandle = null
  let pendingDirHandle = null
  let toastTimer = null

  const $ = (id) => document.getElementById(id)

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatDateOffset(offsetDays) {
    const d = new Date()
    d.setDate(d.getDate() + offsetDays)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    return `${yyyy}-${mm}-${dd}`
  }

  function formatTodayCompact() {
    return formatDateOffset(0).replace(/-/g, "")
  }

  function generateId(prefix) {
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
    const ts = Date.now().toString(36).slice(-4).toUpperCase()
    return `${prefix}-${ts}${rand}`
  }

  function computeEndTime(startTime, durationMinutes) {
    if (!startTime || !/^\d{2}:\d{2}$/.test(startTime)) return ""
    const [h, m] = startTime.split(":").map(Number)
    const mins = Number(durationMinutes) || 30
    const total = h * 60 + m + mins
    const endH = Math.floor(total / 60) % 24
    const endM = total % 60
    return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`
  }

  function createSeedState() {
    return {
      version: 1,
      calendarTypes: [
        {
          id: "cal-1",
          name: "初回ヒアリング（オンライン）",
          duration: 30,
          description: "新規お問い合わせ・導入前の課題ヒアリング用",
        },
        {
          id: "cal-2",
          name: "製品デモ・見積相談",
          duration: 60,
          description: "画面デモと料金プラン・導入スケジュールのご提案",
        },
        {
          id: "cal-3",
          name: "オンボーディング・定例MTG",
          duration: 45,
          description: "既存顧客向けの運用支援・定例振り返り",
        },
      ],
      resources: [
        {
          id: "res-1",
          name: "佐藤 健太",
          type: "担当者",
          availability: "平日 10:00〜18:00",
        },
        {
          id: "res-2",
          name: "高橋 美咲",
          type: "担当者",
          availability: "平日 09:30〜17:30",
        },
        {
          id: "res-3",
          name: "第1会議室（6名・モニター有）",
          type: "会議室",
          availability: "平日 09:00〜19:00",
        },
        {
          id: "res-4",
          name: "応接ブースA（4名・防音）",
          type: "会議室",
          availability: "平日 10:00〜18:00",
        },
      ],
      bookings: [
        {
          id: "BK-1001",
          title: "営業DXツール導入の初回ヒアリング",
          guestName: "田中 一郎 様",
          company: "株式会社あおば商事",
          email: "i.tanaka@aoba-shoji.example.jp",
          calendarTypeId: "cal-1",
          calendarTypeLabel: "初回ヒアリング（オンライン）",
          memberId: "res-1",
          memberLabel: "佐藤 健太",
          locationId: ONLINE_LOCATION_ID,
          locationLabel: "オンライン（Zoom / Google Meet）",
          date: formatDateOffset(0),
          startTime: "10:30",
          duration: 30,
          status: "確定",
          memo: "現在スプレッドシートで案件管理中。15名規模での移行コストと権限設計を確認したい。",
        },
        {
          id: "BK-1002",
          title: "全社導入向け 製品デモ・お見積り相談",
          guestName: "鈴木 陽子 様",
          company: "ミライ物流株式会社",
          email: "y.suzuki@mirai-logistics.example.jp",
          calendarTypeId: "cal-2",
          calendarTypeLabel: "製品デモ・見積相談",
          memberId: "res-2",
          memberLabel: "高橋 美咲",
          locationId: "res-3",
          locationLabel: "第1会議室（6名・モニター有）",
          date: formatDateOffset(0),
          startTime: "14:00",
          duration: 60,
          status: "確定",
          memo: "ご来社3名予定。大型モニターで管理画面デモを実施、紙の見積書3部を用意。",
        },
        {
          id: "BK-1003",
          title: "採用面接・日程調整フローの運用相談",
          guestName: "中村 浩二 様",
          company: "ネクストワークス株式会社",
          email: "k.nakamura@nextworks.example.jp",
          calendarTypeId: "cal-1",
          calendarTypeLabel: "初回ヒアリング（オンライン）",
          memberId: "res-1",
          memberLabel: "佐藤 健太",
          locationId: ONLINE_LOCATION_ID,
          locationLabel: "オンライン（Zoom / Google Meet）",
          date: formatDateOffset(1),
          startTime: "11:00",
          duration: 30,
          status: "調整中",
          memo: "候補日2案を提示済み。先方の人事部長ご都合の返答待ち。",
        },
        {
          id: "BK-1004",
          title: "導入後1ヶ月 オンボーディング定例MTG",
          guestName: "山本 彩花 様",
          company: "さくらメディカルクリニック",
          email: "a.yamamoto@sakura-clinic.example.jp",
          calendarTypeId: "cal-3",
          calendarTypeLabel: "オンボーディング・定例MTG",
          memberId: "res-2",
          memberLabel: "高橋 美咲",
          locationId: "res-4",
          locationLabel: "応接ブースA（4名・防音）",
          date: formatDateOffset(2),
          startTime: "15:00",
          duration: 45,
          status: "確定",
          memo: "受付スタッフ向けの予約通知運用とCSV出力手順の定着状況を確認。",
        },
        {
          id: "BK-1005",
          title: "代理店パートナー契約・共同セミナー打合せ",
          guestName: "小林 誠 様",
          company: "東日本デジタルパートナーズ株式会社",
          email: "m.kobayashi@ej-digital.example.jp",
          calendarTypeId: "cal-2",
          calendarTypeLabel: "製品デモ・見積相談",
          memberId: "res-1",
          memberLabel: "佐藤 健太",
          locationId: "res-3",
          locationLabel: "第1会議室（6名・モニター有）",
          date: formatDateOffset(3),
          startTime: "16:00",
          duration: 60,
          status: "調整中",
          memo: "来月の共催ウェビナー日程と集客ページ案をすり合わせ予定。",
        },
        {
          id: "BK-1006",
          title: "バックオフィス自動化ツールの比較相談",
          guestName: "伊藤 健一 様",
          company: "株式会社フロンティア製作所",
          email: "k.ito@frontier-mfg.example.jp",
          calendarTypeId: "cal-1",
          calendarTypeLabel: "初回ヒアリング（オンライン）",
          memberId: "res-2",
          memberLabel: "高橋 美咲",
          locationId: ONLINE_LOCATION_ID,
          locationLabel: "オンライン（Zoom / Google Meet）",
          date: formatDateOffset(4),
          startTime: "13:30",
          duration: 30,
          status: "キャンセル",
          memo: "先方社内会議の都合により一時キャンセル。来週改めて再調整予定。",
        },
      ],
    }
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // --- Helpers for Master Resolution ---
  function getMembers() {
    return state.resources.filter((r) => r.type === "担当者")
  }

  function getRooms() {
    return state.resources.filter((r) => r.type === "会議室")
  }

  function resolveCalendarTypeName(booking) {
    if (!booking.calendarTypeId) return booking.calendarTypeLabel || "未設定"
    const found = state.calendarTypes.find((c) => c.id === booking.calendarTypeId)
    if (found) return found.name
    return booking.calendarTypeLabel ? `${booking.calendarTypeLabel}（削除済）` : "未設定"
  }

  function resolveMemberName(booking) {
    if (!booking.memberId) return booking.memberLabel || "未割当"
    const found = state.resources.find((r) => r.id === booking.memberId)
    if (found) return found.name
    return booking.memberLabel ? `${booking.memberLabel}（削除済）` : "未割当"
  }

  function resolveLocationName(booking) {
    if (booking.locationId === ONLINE_LOCATION_ID) {
      return "オンライン（Zoom / Google Meet）"
    }
    if (booking.locationId === VISIT_LOCATION_ID) {
      return "訪問・その他"
    }
    if (!booking.locationId) return booking.locationLabel || "未設定"
    const found = state.resources.find((r) => r.id === booking.locationId)
    if (found) return found.name
    return booking.locationLabel ? `${booking.locationLabel}（削除済）` : "未設定"
  }

  function isRoomBooking(booking) {
    if (booking.status === "キャンセル") return false
    if (
      !booking.locationId ||
      booking.locationId === ONLINE_LOCATION_ID ||
      booking.locationId === VISIT_LOCATION_ID
    ) {
      return false
    }
    const found = state.resources.find((r) => r.id === booking.locationId)
    if (found) return found.type === "会議室"
    return true
  }

  function getStatusClass(status) {
    if (status === "確定") return "confirmed"
    if (status === "キャンセル") return "cancelled"
    return "pending"
  }

  // --- Persistence (localStorage + File System Access API + IndexedDB) ---
  function isFileSystemSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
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

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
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

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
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

  async function clearHandleFromIdb() {
    try {
      const db = await openHandleDb()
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

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ内保存（localStorage）への書き込みに失敗しました。")
    }
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    try {
      const fileHandle = await dirHandle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
    } catch {
      showToast("ローカルフォルダへの自動保存に失敗しました。localStorageには保存されています。")
    }
  }

  async function readStateFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: false })
      const file = await fileHandle.getFile()
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (isValidStateObject(parsed)) {
        return normalizeState(parsed)
      }
    } catch {
      // File may not exist yet
    }
    return null
  }

  function persistState() {
    saveToLocalStorage()
    if (dirHandle) {
      void writeStateToFolder()
    }
  }

  function isValidStateObject(obj) {
    return (
      obj &&
      typeof obj === "object" &&
      Array.isArray(obj.bookings) &&
      Array.isArray(obj.calendarTypes) &&
      Array.isArray(obj.resources)
    )
  }

  function normalizeState(raw) {
    return {
      version: 1,
      calendarTypes: raw.calendarTypes.map((c) => ({
        id: String(c.id || generateId("cal")),
        name: String(c.name || "").trim() || "無題の種別",
        duration: Math.max(5, Number(c.duration) || 30),
        description: String(c.description || "").trim(),
      })),
      resources: raw.resources.map((r) => ({
        id: String(r.id || generateId("res")),
        name: String(r.name || "").trim() || "無題",
        type: r.type === "会議室" ? "会議室" : "担当者",
        availability: String(r.availability || "").trim() || "平日 10:00〜18:00",
      })),
      bookings: raw.bookings.map((b) => ({
        id: String(b.id || generateId("BK")),
        title: String(b.title || "").trim() || "無題の予定",
        guestName: String(b.guestName || "").trim(),
        company: String(b.company || "").trim(),
        email: String(b.email || "").trim(),
        calendarTypeId: String(b.calendarTypeId || ""),
        calendarTypeLabel: String(b.calendarTypeLabel || ""),
        memberId: String(b.memberId || ""),
        memberLabel: String(b.memberLabel || ""),
        locationId: String(b.locationId || ONLINE_LOCATION_ID),
        locationLabel: String(b.locationLabel || ""),
        date: String(b.date || formatDateOffset(0)),
        startTime: String(b.startTime || "10:00"),
        duration: Math.max(5, Number(b.duration) || 30),
        status: STATUS_OPTIONS.includes(b.status) ? b.status : "調整中",
        memo: String(b.memo || "").trim(),
      })),
    }
  }

  function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (isValidStateObject(parsed)) {
          state = normalizeState(parsed)
          return
        }
      }
    } catch {
      // Fall back to seed
    }
    state = createSeedState()
    saveToLocalStorage()
  }

  function updateStorageBar() {
    const bar = $("storageBar")
    const text = $("storageStatusText")
    const barReconnect = $("barReconnectBtn")
    const barConnect = $("barConnectBtn")
    const barDisconnect = $("barDisconnectBtn")
    const dataConnect = $("dataConnectFolderBtn")
    const dataDisconnect = $("dataDisconnectFolderBtn")
    const fsNote = $("fsSupportNote")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!isFileSystemSupported()) {
      text.textContent =
        "保存先：ブラウザ内保存（localStorage）※このブラウザはフォルダ直接保存非対応"
      barReconnect.classList.add("hidden")
      barConnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      fsNote.textContent =
        "現在ご利用のブラウザはローカルフォルダ直接保存（File System Access API）非対応のため、自動的にブラウザ内（localStorage）へ保存されます。JSON書き出しでバックアップできます。"
      return
    }

    if (dirHandle) {
      bar.classList.add("is-connected")
      text.textContent = `保存先：ローカルフォルダ「${dirHandle.name}」/${DATA_FILENAME}（自動保存中）`
      barReconnect.classList.add("hidden")
      barConnect.classList.add("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.textContent = "別の保存フォルダを選ぶ"
      dataDisconnect.classList.remove("hidden")
    } else if (pendingDirHandle) {
      bar.classList.add("is-reconnect")
      text.textContent = `前回の保存フォルダ「${pendingDirHandle.name}」への再接続が可能です（現在はブラウザ内保存）`
      barReconnect.classList.remove("hidden")
      barConnect.classList.remove("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.textContent = "保存フォルダを選ぶ"
      dataDisconnect.classList.add("hidden")
    } else {
      text.textContent = "保存先：ブラウザ内保存（localStorage）"
      barReconnect.classList.add("hidden")
      barConnect.classList.remove("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.textContent = "保存フォルダを選ぶ"
      dataDisconnect.classList.add("hidden")
    }
  }

  async function initStoredFolderHandle() {
    if (!isFileSystemSupported()) {
      updateStorageBar()
      return
    }
    const saved = await loadHandleFromIdb()
    if (!saved) {
      updateStorageBar()
      return
    }
    try {
      const perm = await saved.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        dirHandle = saved
        const folderState = await readStateFromFolder(dirHandle)
        if (folderState) {
          state = folderState
          saveToLocalStorage()
          renderAll()
        } else {
          await writeStateToFolder()
        }
      } else {
        pendingDirHandle = saved
      }
    } catch {
      pendingDirHandle = null
    }
    updateStorageBar()
  }

  async function connectFolder() {
    if (!isFileSystemSupported()) {
      showToast("お使いのブラウザはフォルダ自動保存に対応していません。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      pendingDirHandle = null
      await saveHandleToIdb(handle)
      const folderState = await readStateFromFolder(handle)
      if (
        folderState &&
        confirm(
          `選択フォルダ内に既存の ${DATA_FILENAME} が見つかりました。\nフォルダ側のデータを読み込みますか？（「キャンセル」を選ぶと現在の画面データで上書き保存します）`,
        )
      ) {
        state = folderState
        saveToLocalStorage()
        resetAllEditStates()
        resetFiltersState()
        renderAll()
      } else {
        await writeStateToFolder()
      }
      updateStorageBar()
      showToast(`ローカルフォルダ「${handle.name}」に接続しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ接続をキャンセルしたか、権限が許可されませんでした。")
    }
  }

  async function reconnectFolder() {
    if (!pendingDirHandle) return
    try {
      const perm = await pendingDirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        dirHandle = pendingDirHandle
        pendingDirHandle = null
        const folderState = await readStateFromFolder(dirHandle)
        if (folderState) {
          state = folderState
          saveToLocalStorage()
          resetAllEditStates()
          resetFiltersState()
          renderAll()
        } else {
          await writeStateToFolder()
        }
        updateStorageBar()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました。`)
      }
    } catch {
      showToast("フォルダへの再接続が許可されませんでした。")
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    pendingDirHandle = null
    await clearHandleFromIdb()
    updateStorageBar()
    showToast("フォルダ連携を解除し、ブラウザ内保存へ切り替えました。")
  }

  // --- Tabs ---
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // --- Render Functions ---
  function renderKpis() {
    const total = state.bookings.length
    const confirmed = state.bookings.filter((b) => b.status === "確定").length
    const pending = state.bookings.filter((b) => b.status === "調整中").length
    const roomUsage = state.bookings.filter((b) => isRoomBooking(b)).length

    $("kpiTotal").textContent = `${total}件`
    $("kpiConfirmed").textContent = `${confirmed}件`
    $("kpiPending").textContent = `${pending}件`
    $("kpiRoomUsage").textContent = `${roomUsage}件`
    $("tabListCount").textContent = String(total)
  }

  function renderFilterSelects() {
    const memberSelect = $("memberFilter")
    const members = getMembers()
    if (filters.memberId && !members.some((m) => m.id === filters.memberId)) {
      filters.memberId = ""
    }
    memberSelect.innerHTML =
      `<option value="">すべて</option>` +
      members
        .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`)
        .join("")
    memberSelect.value = filters.memberId

    const roomSelect = $("roomFilter")
    const rooms = getRooms()
    const validLocations = new Set([
      "",
      ONLINE_LOCATION_ID,
      VISIT_LOCATION_ID,
      ...rooms.map((r) => r.id),
    ])
    if (!validLocations.has(filters.locationId)) {
      filters.locationId = ""
    }
    roomSelect.innerHTML =
      `<option value="">すべて</option>` +
      `<option value="${ONLINE_LOCATION_ID}">オンライン（Zoom / Google Meet）</option>` +
      rooms
        .map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}</option>`)
        .join("") +
      `<option value="${VISIT_LOCATION_ID}">訪問・その他</option>`
    roomSelect.value = filters.locationId

    $("statusFilter").value = filters.status
    $("searchInput").value = filters.keyword

    document.querySelectorAll("#statusChips .chip-btn").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.status === filters.status)
    })
  }

  function getFilteredBookings() {
    const kw = filters.keyword.trim().toLowerCase()
    return state.bookings
      .filter((b) => {
        if (filters.status && b.status !== filters.status) return false
        if (filters.memberId && b.memberId !== filters.memberId) return false
        if (filters.locationId && b.locationId !== filters.locationId) return false
        if (kw) {
          const haystack = [
            b.id,
            b.title,
            b.guestName,
            b.company,
            b.email,
            b.memo,
            resolveCalendarTypeName(b),
            resolveMemberName(b),
            resolveLocationName(b),
          ]
            .join(" ")
            .toLowerCase()
          if (!haystack.includes(kw)) return false
        }
        return true
      })
      .sort((a, b) => {
        const keyA = `${a.date || "9999-99-99"} ${a.startTime || "99:99"}`
        const keyB = `${b.date || "9999-99-99"} ${b.startTime || "99:99"}`
        return keyA.localeCompare(keyB)
      })
  }

  function renderBookingList() {
    const container = $("bookingList")
    const filtered = getFilteredBookings()
    $("listResultSummary").textContent =
      `${filtered.length}件を表示中（全${state.bookings.length}件）`

    if (state.bookings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>登録されている予定は0件です。</strong></p>
          <p>新しい予定を登録するか、サンプルデータを投入してお試しください。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">
              ＋ 新規予定を登録
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">
              サンプルデータを再投入
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>条件に一致する予定が見つかりませんでした。</strong></p>
          <p>検索キーワードやステータス・担当者・会議室の絞り込み条件を変更してください。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-empty-action="reset-filters">
              絞り込みを解除
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((b) => {
        const statusCls = getStatusClass(b.status)
        const endTime = computeEndTime(b.startTime, b.duration)
        const timeRange = endTime ? `${b.startTime}〜${endTime}` : b.startTime || "未設定"
        const calName = resolveCalendarTypeName(b)
        const memberName = resolveMemberName(b)
        const locationName = resolveLocationName(b)

        return `
          <article class="record-card status-${statusCls}" data-booking-id="${escapeHtml(b.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(b.id)}</div>
                <h3 class="record-title">${escapeHtml(b.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-${statusCls}">${escapeHtml(b.status)}</span>
                <span class="badge badge-calendar">${escapeHtml(calName)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">日時・所要時間</span>
                <span class="meta-value">${escapeHtml(b.date)} ${escapeHtml(timeRange)}</span>
                <span class="meta-sub">${escapeHtml(b.duration)}分</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">取引先・相手先</span>
                <span class="meta-value">${escapeHtml(b.guestName || "未入力")}</span>
                ${b.company ? `<span class="meta-sub">${escapeHtml(b.company)}</span>` : ""}
                ${b.email ? `<span class="meta-sub">${escapeHtml(b.email)}</span>` : ""}
              </div>
              <div class="meta-item">
                <span class="meta-label">担当者</span>
                <span class="meta-value">${escapeHtml(memberName)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">会議室・オンライン</span>
                <span class="meta-value">${escapeHtml(locationName)}</span>
              </div>
            </div>

            ${b.memo ? `<div class="record-memo">${escapeHtml(b.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="quick-status-label" for="qs-${escapeHtml(b.id)}">ステータス変更：</label>
                <select
                  id="qs-${escapeHtml(b.id)}"
                  class="quick-status-select"
                  data-quick-status="${escapeHtml(b.id)}"
                  aria-label="ステータスをすぐ変更"
                >
                  ${STATUS_OPTIONS.map(
                    (st) =>
                      `<option value="${st}"${b.status === st ? " selected" : ""}>${st}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-edit-booking="${escapeHtml(b.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-delete-booking="${escapeHtml(b.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  function renderBookingFormSelects(preserveValues = true) {
    const calSelect = $("bookingCalendarType")
    const memberSelect = $("bookingMember")
    const locSelect = $("bookingLocation")

    const prevCal = preserveValues ? calSelect.value : ""
    const prevMember = preserveValues ? memberSelect.value : ""
    const prevLoc = preserveValues ? locSelect.value : ""

    const calOptions = [`<option value="">（未選択）</option>`]
    state.calendarTypes.forEach((c) => {
      calOptions.push(
        `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（${escapeHtml(c.duration)}分）</option>`,
      )
    })
    calSelect.innerHTML = calOptions.join("")

    const memberOptions = [`<option value="">（未割当）</option>`]
    getMembers().forEach((m) => {
      memberOptions.push(
        `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}（${escapeHtml(m.availability)}）</option>`,
      )
    })
    memberSelect.innerHTML = memberOptions.join("")

    const locOptions = [
      `<option value="${ONLINE_LOCATION_ID}">オンライン（Zoom / Google Meet）</option>`,
    ]
    getRooms().forEach((r) => {
      locOptions.push(
        `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}（${escapeHtml(r.availability)}）</option>`,
      )
    })
    locOptions.push(`<option value="${VISIT_LOCATION_ID}">訪問・その他</option>`)
    locSelect.innerHTML = locOptions.join("")

    if (preserveValues) {
      if (prevCal && Array.from(calSelect.options).some((o) => o.value === prevCal)) {
        calSelect.value = prevCal
      }
      if (prevMember && Array.from(memberSelect.options).some((o) => o.value === prevMember)) {
        memberSelect.value = prevMember
      }
      if (prevLoc && Array.from(locSelect.options).some((o) => o.value === prevLoc)) {
        locSelect.value = prevLoc
      }
    }
  }

  function renderMasterLists() {
    const calList = $("calendarTypeList")
    if (state.calendarTypes.length === 0) {
      calList.innerHTML = `<div class="master-empty">調整カレンダー種別は0件です。下のフォームから追加できます。</div>`
    } else {
      calList.innerHTML = state.calendarTypes
        .map(
          (c) => `
          <div class="master-item">
            <div class="master-info">
              <div class="master-title-row">
                <span class="master-name">${escapeHtml(c.name)}</span>
                <span class="badge badge-calendar">${escapeHtml(c.duration)}分</span>
              </div>
              ${c.description ? `<span class="master-desc">${escapeHtml(c.description)}</span>` : ""}
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-cal="${escapeHtml(c.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-delete-cal="${escapeHtml(c.id)}">
                削除
              </button>
            </div>
          </div>
        `,
        )
        .join("")
    }

    const resList = $("resourceList")
    if (state.resources.length === 0) {
      resList.innerHTML = `<div class="master-empty">担当者・会議室は0件です。下のフォームから追加できます。</div>`
    } else {
      resList.innerHTML = state.resources
        .map((r) => {
          const badgeCls = r.type === "会議室" ? "badge-resource-room" : "badge-resource-member"
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-title-row">
                  <span class="badge ${badgeCls}">${escapeHtml(r.type)}</span>
                  <span class="master-name">${escapeHtml(r.name)}</span>
                </div>
                <span class="master-desc">受付時間帯：${escapeHtml(r.availability)}</span>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-res="${escapeHtml(r.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-res="${escapeHtml(r.id)}">
                  削除
                </button>
              </div>
            </div>
          `
        })
        .join("")
    }
  }

  function renderAll() {
    renderKpis()
    renderFilterSelects()
    renderBookingList()
    renderBookingFormSelects(true)
    renderMasterLists()
  }

  // --- Booking Form Actions ---
  function resetBookingForm() {
    editingBookingId = ""
    $("bookingId").value = ""
    $("bookingForm").reset()
    renderBookingFormSelects(false)
    $("bookingDate").value = formatDateOffset(1)
    $("bookingStartTime").value = "10:00"
    $("bookingStatus").value = "調整中"

    if (state.calendarTypes.length > 0) {
      $("bookingCalendarType").value = state.calendarTypes[0].id
      $("bookingDuration").value = String(state.calendarTypes[0].duration)
    } else {
      $("bookingDuration").value = "30"
    }
    const members = getMembers()
    if (members.length > 0) {
      $("bookingMember").value = members[0].id
    }
    $("bookingLocation").value = ONLINE_LOCATION_ID

    $("formHeading").textContent = "予定の新規登録"
    $("bookingSubmitBtn").textContent = "予定を登録する"
    $("bookingEditBanner").classList.add("hidden")
  }

  function startEditBooking(id) {
    const booking = state.bookings.find((b) => b.id === id)
    if (!booking) return

    editingBookingId = booking.id
    renderBookingFormSelects(false)

    $("bookingId").value = booking.id
    $("bookingTitle").value = booking.title
    $("bookingGuestName").value = booking.guestName
    $("bookingCompany").value = booking.company
    $("bookingEmail").value = booking.email
    $("bookingDate").value = booking.date
    $("bookingStartTime").value = booking.startTime
    $("bookingDuration").value = String(booking.duration)
    $("bookingStatus").value = booking.status
    $("bookingMemo").value = booking.memo

    const ensureOption = (selectEl, value, label) => {
      if (!value) {
        selectEl.value = ""
        return
      }
      if (!Array.from(selectEl.options).some((o) => o.value === value)) {
        const opt = document.createElement("option")
        opt.value = value
        opt.textContent = `${label || value}（削除済）`
        selectEl.appendChild(opt)
      }
      selectEl.value = value
    }

    ensureOption($("bookingCalendarType"), booking.calendarTypeId, booking.calendarTypeLabel)
    ensureOption($("bookingMember"), booking.memberId, booking.memberLabel)
    ensureOption($("bookingLocation"), booking.locationId, booking.locationLabel)

    $("formHeading").textContent = "予定の編集"
    $("bookingSubmitBtn").textContent = "変更を保存する"
    $("bookingEditBannerText").textContent = `編集中：${booking.id}「${booking.title}」`
    $("bookingEditBanner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function handleBookingSubmit(event) {
    event.preventDefault()

    const title = $("bookingTitle").value.trim()
    const guestName = $("bookingGuestName").value.trim()
    const company = $("bookingCompany").value.trim()
    const email = $("bookingEmail").value.trim()
    const calendarTypeId = $("bookingCalendarType").value
    const memberId = $("bookingMember").value
    const locationId = $("bookingLocation").value || ONLINE_LOCATION_ID
    const date = $("bookingDate").value
    const startTime = $("bookingStartTime").value
    const duration = Number($("bookingDuration").value)
    const status = $("bookingStatus").value
    const memo = $("bookingMemo").value.trim()

    if (!title) {
      showToast("件名を入力してください。")
      $("bookingTitle").focus()
      return
    }
    if (!guestName) {
      showToast("取引先・相手名を入力してください。")
      $("bookingGuestName").focus()
      return
    }
    if (!date) {
      showToast("日付を選択してください。")
      $("bookingDate").focus()
      return
    }
    if (!startTime) {
      showToast("開始時刻を入力してください。")
      $("bookingStartTime").focus()
      return
    }
    if (!Number.isFinite(duration) || duration < 5) {
      showToast("所要時間は5分以上で入力してください。")
      $("bookingDuration").focus()
      return
    }

    const calObj = state.calendarTypes.find((c) => c.id === calendarTypeId)
    const memObj = state.resources.find((r) => r.id === memberId)
    const locObj = state.resources.find((r) => r.id === locationId)

    const existing = editingBookingId ? state.bookings.find((b) => b.id === editingBookingId) : null

    const record = {
      id: existing ? existing.id : generateId("BK"),
      title,
      guestName,
      company,
      email,
      calendarTypeId,
      calendarTypeLabel: calObj ? calObj.name : existing ? existing.calendarTypeLabel : "",
      memberId,
      memberLabel: memObj ? memObj.name : existing ? existing.memberLabel : "",
      locationId,
      locationLabel:
        locationId === ONLINE_LOCATION_ID
          ? "オンライン（Zoom / Google Meet）"
          : locationId === VISIT_LOCATION_ID
            ? "訪問・その他"
            : locObj
              ? locObj.name
              : existing
                ? existing.locationLabel
                : "",
      date,
      startTime,
      duration,
      status: STATUS_OPTIONS.includes(status) ? status : "調整中",
      memo,
    }

    if (existing) {
      const idx = state.bookings.findIndex((b) => b.id === existing.id)
      if (idx >= 0) state.bookings[idx] = record
      showToast(`予定「${record.title}」を更新しました。`)
    } else {
      state.bookings.unshift(record)
      showToast(`予定「${record.title}」を登録しました。`)
    }

    persistState()
    resetBookingForm()
    renderAll()
    switchTab("list")
  }

  function deleteBooking(id) {
    const target = state.bookings.find((b) => b.id === id)
    if (!target) return
    if (!confirm(`予定「${target.title}」（${target.date} ${target.startTime}）を削除しますか？`)) {
      return
    }
    state.bookings = state.bookings.filter((b) => b.id !== id)
    if (editingBookingId === id) {
      resetBookingForm()
    }
    persistState()
    renderAll()
    showToast(`予定「${target.title}」を削除しました。`)
  }

  function updateQuickStatus(id, newStatus) {
    const target = state.bookings.find((b) => b.id === id)
    if (!target || !STATUS_OPTIONS.includes(newStatus)) return
    target.status = newStatus
    persistState()
    renderAll()
    showToast(`「${target.title}」のステータスを「${newStatus}」へ変更しました。`)
  }

  // --- Calendar Type Master CRUD ---
  function resetCalendarTypeForm() {
    editingCalendarTypeId = ""
    $("calendarTypeId").value = ""
    $("calendarTypeForm").reset()
    $("calendarTypeDuration").value = "30"
    $("calendarTypeSubmitBtn").textContent = "カレンダー種別を追加"
    $("calendarTypeEditBanner").classList.add("hidden")
  }

  function startEditCalendarType(id) {
    const item = state.calendarTypes.find((c) => c.id === id)
    if (!item) return
    editingCalendarTypeId = item.id
    $("calendarTypeId").value = item.id
    $("calendarTypeName").value = item.name
    $("calendarTypeDuration").value = String(item.duration)
    $("calendarTypeDesc").value = item.description
    $("calendarTypeSubmitBtn").textContent = "変更を保存"
    $("calendarTypeEditBannerText").textContent = `編集中：${item.name}`
    $("calendarTypeEditBanner").classList.remove("hidden")
    $("calendarTypeName").focus()
  }

  function handleCalendarTypeSubmit(event) {
    event.preventDefault()
    const name = $("calendarTypeName").value.trim()
    const duration = Number($("calendarTypeDuration").value)
    const description = $("calendarTypeDesc").value.trim()

    if (!name) {
      showToast("カレンダー種別名を入力してください。")
      $("calendarTypeName").focus()
      return
    }
    if (!Number.isFinite(duration) || duration < 5) {
      showToast("所要時間は5分以上で入力してください。")
      $("calendarTypeDuration").focus()
      return
    }

    if (editingCalendarTypeId) {
      const idx = state.calendarTypes.findIndex((c) => c.id === editingCalendarTypeId)
      if (idx >= 0) {
        state.calendarTypes[idx] = { id: editingCalendarTypeId, name, duration, description }
      }
      state.bookings.forEach((b) => {
        if (b.calendarTypeId === editingCalendarTypeId) {
          b.calendarTypeLabel = name
        }
      })
      showToast(`カレンダー種別「${name}」を更新しました。`)
    } else {
      state.calendarTypes.push({
        id: generateId("cal"),
        name,
        duration,
        description,
      })
      showToast(`カレンダー種別「${name}」を追加しました。`)
    }

    persistState()
    resetCalendarTypeForm()
    renderAll()
  }

  function deleteCalendarType(id) {
    const item = state.calendarTypes.find((c) => c.id === id)
    if (!item) return
    if (!confirm(`調整カレンダー種別「${item.name}」を削除しますか？`)) {
      return
    }
    state.calendarTypes = state.calendarTypes.filter((c) => c.id !== id)
    if (editingCalendarTypeId === id) {
      resetCalendarTypeForm()
    }
    persistState()
    renderAll()
    showToast(`カレンダー種別「${item.name}」を削除しました。`)
  }

  // --- Resource (Member / Room) Master CRUD ---
  function resetResourceForm() {
    editingResourceId = ""
    $("resourceId").value = ""
    $("resourceForm").reset()
    $("resourceType").value = "担当者"
    $("resourceSubmitBtn").textContent = "担当者・会議室を追加"
    $("resourceEditBanner").classList.add("hidden")
  }

  function startEditResource(id) {
    const item = state.resources.find((r) => r.id === id)
    if (!item) return
    editingResourceId = item.id
    $("resourceId").value = item.id
    $("resourceName").value = item.name
    $("resourceType").value = item.type
    $("resourceAvailability").value = item.availability
    $("resourceSubmitBtn").textContent = "変更を保存"
    $("resourceEditBannerText").textContent = `編集中：${item.name}（${item.type}）`
    $("resourceEditBanner").classList.remove("hidden")
    $("resourceName").focus()
  }

  function handleResourceSubmit(event) {
    event.preventDefault()
    const name = $("resourceName").value.trim()
    const type = $("resourceType").value === "会議室" ? "会議室" : "担当者"
    const availability = $("resourceAvailability").value.trim()

    if (!name) {
      showToast("名前を入力してください。")
      $("resourceName").focus()
      return
    }
    if (!availability) {
      showToast("受付時間帯を入力してください。")
      $("resourceAvailability").focus()
      return
    }

    if (editingResourceId) {
      const idx = state.resources.findIndex((r) => r.id === editingResourceId)
      if (idx >= 0) {
        state.resources[idx] = { id: editingResourceId, name, type, availability }
      }
      state.bookings.forEach((b) => {
        if (b.memberId === editingResourceId) b.memberLabel = name
        if (b.locationId === editingResourceId) b.locationLabel = name
      })
      showToast(`${type}「${name}」を更新しました。`)
    } else {
      state.resources.push({
        id: generateId("res"),
        name,
        type,
        availability,
      })
      showToast(`${type}「${name}」を追加しました。`)
    }

    persistState()
    resetResourceForm()
    renderAll()
  }

  function deleteResource(id) {
    const item = state.resources.find((r) => r.id === id)
    if (!item) return
    if (!confirm(`${item.type}「${item.name}」を削除しますか？`)) {
      return
    }
    state.resources = state.resources.filter((r) => r.id !== id)
    if (editingResourceId === id) {
      resetResourceForm()
    }
    if (filters.memberId === id) filters.memberId = ""
    if (filters.locationId === id) filters.locationId = ""
    persistState()
    renderAll()
    showToast(`${item.type}「${item.name}」を削除しました。`)
  }

  // --- Data Export / Import / Reseed / Reset ---
  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function csvEscape(value) {
    const s = String(value ?? "")
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  function exportCsv() {
    const headers = [
      "ID",
      "件名",
      "ステータス",
      "日付",
      "開始時刻",
      "終了時刻",
      "所要時間(分)",
      "調整カレンダー種別",
      "担当者",
      "会議室・オンライン",
      "取引先・相手名",
      "会社名",
      "メール",
      "メモ",
    ]
    const rows = [headers.map(csvEscape).join(",")]
    state.bookings.forEach((b) => {
      rows.push(
        [
          b.id,
          b.title,
          b.status,
          b.date,
          b.startTime,
          computeEndTime(b.startTime, b.duration),
          b.duration,
          resolveCalendarTypeName(b),
          resolveMemberName(b),
          resolveLocationName(b),
          b.guestName,
          b.company,
          b.email,
          b.memo,
        ]
          .map(csvEscape)
          .join(","),
      )
    })

    const csvContent = "\uFEFF" + rows.join("\r\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    triggerDownload(blob, `timerex-daitai-bookings-${formatTodayCompact()}.csv`)
    showToast(`予定${state.bookings.length}件をUTF-8（BOM付き）CSVで出力しました。`)
  }

  function exportJson() {
    const payload = {
      ...state,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    triggerDownload(blob, `timerex-daitai-backup-${formatTodayCompact()}.json`)
    showToast("JSONバックアップを書き出しました。")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!isValidStateObject(parsed)) {
        showToast("JSONファイルの形式が正しくありません。")
        return
      }
      if (
        !confirm(
          `現在のデータを上書きしてJSON（予定${parsed.bookings.length}件・種別${parsed.calendarTypes.length}件・マスタ${parsed.resources.length}件）を復元しますか？`,
        )
      ) {
        return
      }
      state = normalizeState(parsed)
      resetAllEditStates()
      resetFiltersState()
      persistState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    }
  }

  function reseedSampleData() {
    if (
      !confirm(
        "現在のデータを上書きしてサンプルデータ（予定6件・カレンダー種別3件・担当者/会議室4件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSeedState()
    resetAllEditStates()
    resetFiltersState()
    persistState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  function resetAllData() {
    if (
      !confirm(
        "すべての予定・カレンダー種別・担当者/会議室マスタを0件に初期化しますか？この操作は取り消せません。",
      )
    ) {
      return
    }
    state = {
      version: 1,
      calendarTypes: [],
      resources: [],
      bookings: [],
    }
    resetAllEditStates()
    resetFiltersState()
    persistState()
    renderAll()
    showToast("すべてのデータを0件に初期化しました。")
  }

  function resetAllEditStates() {
    resetBookingForm()
    resetCalendarTypeForm()
    resetResourceForm()
  }

  function resetFiltersState() {
    filters = {
      keyword: "",
      status: "",
      memberId: "",
      locationId: "",
    }
  }

  // --- Event Listeners ---
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header new button
    $("headerNewBtn").addEventListener("click", () => {
      resetBookingForm()
      switchTab("form")
      $("bookingTitle").focus()
    })

    // Storage bar & Data tab folder buttons
    $("barConnectBtn").addEventListener("click", connectFolder)
    $("dataConnectFolderBtn").addEventListener("click", connectFolder)
    $("barReconnectBtn").addEventListener("click", reconnectFolder)
    $("barDisconnectBtn").addEventListener("click", disconnectFolder)
    $("dataDisconnectFolderBtn").addEventListener("click", disconnectFolder)

    // Filters
    $("searchInput").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderBookingList()
    })

    $("statusFilter").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderFilterSelects()
      renderBookingList()
    })

    $("memberFilter").addEventListener("change", (e) => {
      filters.memberId = e.target.value
      renderBookingList()
    })

    $("roomFilter").addEventListener("change", (e) => {
      filters.locationId = e.target.value
      renderBookingList()
    })

    $("resetFiltersBtn").addEventListener("click", () => {
      resetFiltersState()
      renderFilterSelects()
      renderBookingList()
    })

    $("statusChips").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip-btn")
      if (!chip) return
      filters.status = chip.dataset.status || ""
      renderFilterSelects()
      renderBookingList()
    })

    // Booking list delegation
    $("bookingList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-booking]")
      if (editBtn) {
        startEditBooking(editBtn.dataset.editBooking)
        return
      }
      const delBtn = e.target.closest("[data-delete-booking]")
      if (delBtn) {
        deleteBooking(delBtn.dataset.deleteBooking)
        return
      }
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const action = emptyBtn.dataset.emptyAction
        if (action === "new") {
          resetBookingForm()
          switchTab("form")
        } else if (action === "reseed") {
          reseedSampleData()
        } else if (action === "reset-filters") {
          resetFiltersState()
          renderFilterSelects()
          renderBookingList()
        }
      }
    })

    $("bookingList").addEventListener("change", (e) => {
      const select = e.target.closest("[data-quick-status]")
      if (!select) return
      updateQuickStatus(select.dataset.quickStatus, select.value)
    })

    // Booking form
    $("bookingForm").addEventListener("submit", handleBookingSubmit)
    $("cancelBookingEditBtn").addEventListener("click", () => {
      resetBookingForm()
      showToast("予定の編集をキャンセルしました。")
    })
    $("bookingResetBtn").addEventListener("click", () => {
      resetBookingForm()
    })
    $("bookingCalendarType").addEventListener("change", (e) => {
      if (editingBookingId) return
      const cal = state.calendarTypes.find((c) => c.id === e.target.value)
      if (cal) {
        $("bookingDuration").value = String(cal.duration)
      }
    })

    // Calendar Type Master
    $("calendarTypeForm").addEventListener("submit", handleCalendarTypeSubmit)
    $("cancelCalendarTypeEditBtn").addEventListener("click", resetCalendarTypeForm)
    $("calendarTypeList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-cal]")
      if (editBtn) {
        startEditCalendarType(editBtn.dataset.editCal)
        return
      }
      const delBtn = e.target.closest("[data-delete-cal]")
      if (delBtn) {
        deleteCalendarType(delBtn.dataset.deleteCal)
      }
    })

    // Resource Master
    $("resourceForm").addEventListener("submit", handleResourceSubmit)
    $("cancelResourceEditBtn").addEventListener("click", resetResourceForm)
    $("resourceList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-res]")
      if (editBtn) {
        startEditResource(editBtn.dataset.editRes)
        return
      }
      const delBtn = e.target.closest("[data-delete-res]")
      if (delBtn) {
        deleteResource(delBtn.dataset.deleteRes)
      }
    })

    // Data tab actions
    $("exportCsvBtn").addEventListener("click", exportCsv)
    $("exportJsonBtn").addEventListener("click", exportJson)
    $("importJsonInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      await importJsonFile(file)
      e.target.value = ""
    })
    $("reseedSampleBtn").addEventListener("click", reseedSampleData)
    $("resetAllDataBtn").addEventListener("click", resetAllData)
  }

  // --- Init ---
  function init() {
    loadInitialState()
    bindEvents()
    resetBookingForm()
    renderAll()
    void initStoredFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
