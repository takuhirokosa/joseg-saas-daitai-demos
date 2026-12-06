;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_reservia_daitai_v1"
  const FS_DB_NAME = "reservia-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "reservia-daitai-data.json"

  const STYLISTS = [
    { id: "st-sato", name: "佐藤 健太", role: "店長・ディレクター", nominationFee: 550 },
    { id: "st-takahashi", name: "高橋 美咲", role: "トップスタイリスト", nominationFee: 550 },
    { id: "st-suzuki", name: "鈴木 彩花", role: "スタイリスト", nominationFee: 550 },
    { id: "st-tanaka", name: "田中 蓮", role: "Jr.スタイリスト", nominationFee: 0 },
  ]

  const MENUS = [
    { id: "m-cut", name: "デザインカット", durationMin: 60, priceYen: 5500 },
    { id: "m-color", name: "イルミナカラー（フル）", durationMin: 90, priceYen: 7700 },
    { id: "m-perm", name: "デジタルパーマ", durationMin: 90, priceYen: 8800 },
    { id: "m-straight", name: "縮毛矯正（ストレート）", durationMin: 150, priceYen: 15400 },
    { id: "m-treatment", name: "内部補修トリートメント", durationMin: 30, priceYen: 4400 },
    { id: "m-spa", name: "アロマヘッドスパ", durationMin: 30, priceYen: 3850 },
    { id: "m-bangs", name: "前髪カット", durationMin: 15, priceYen: 1100 },
    { id: "m-brow", name: "眉カット＆整え", durationMin: 15, priceYen: 1100 },
  ]

  const COUPONS = [
    { id: "none", label: "クーポンなし", type: "none", value: 0 },
    { id: "first10", label: "初回Web予約 10%OFF", type: "percent", value: 10 },
    { id: "repeat500", label: "リピーター次回予約 500円OFF", type: "fixed", value: 500 },
    { id: "intro1000", label: "ご紹介特典 1,000円OFF", type: "fixed", value: 1000 },
  ]

  const STATUS_META = {
    confirmed: { label: "予約確定", badgeClass: "badge-confirmed" },
    in_service: { label: "来店・施術中", badgeClass: "badge-in_service" },
    done: { label: "会計済", badgeClass: "badge-done" },
    cancelled: { label: "キャンセル", badgeClass: "badge-cancelled" },
  }

  const START_SLOTS = [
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

  function timeToMinutes(hhmm) {
    const [h, m] = String(hhmm || "10:00")
      .split(":")
      .map((n) => parseInt(n, 10) || 0)
    return h * 60 + m
  }

  function minutesToTime(totalMin) {
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
  }

  function formatYen(amount) {
    return `${Math.round(amount).toLocaleString("ja-JP")}円`
  }

  function createSampleCustomers() {
    const today = todayIso()
    return [
      {
        id: "cu-1",
        name: "山田 花子",
        kana: "ヤマダ ハナコ",
        phone: "090-0000-2101",
        visits: 12,
        totalSpend: 168300,
        lastVisit: today,
        preferredStylistId: "st-sato",
        hairProfile: "軟毛・細め・乾燥しやすい",
        carteNotes:
          "イルミナオーシャン8トーン定番。前髪は目にかからない長さ。次回予約で毎回6週間周期。",
      },
      {
        id: "cu-2",
        name: "小林 翔太",
        kana: "コバヤシ ショウタ",
        phone: "090-0000-2102",
        visits: 4,
        totalSpend: 24200,
        lastVisit: today,
        preferredStylistId: "st-suzuki",
        hairProfile: "硬毛・直毛・ハチ張り気味",
        carteNotes: "ツーブロック6mm、トップはワックスで動きが出るように軽め。強めのスパ好み。",
      },
      {
        id: "cu-3",
        name: "中村 結衣",
        kana: "ナカムラ ユイ",
        phone: "090-0000-2103",
        visits: 1,
        totalSpend: 14410,
        lastVisit: today,
        preferredStylistId: "st-takahashi",
        hairProfile: "クセ強め・カラー履歴あり（毛先ブリーチ1回）",
        carteNotes: "自社Web予約より初来店。毛先は酸性ストレート薬剤でダメージ配慮が必要。",
      },
      {
        id: "cu-4",
        name: "加藤 梨沙",
        kana: "カトウ リサ",
        phone: "090-0000-2104",
        visits: 7,
        totalSpend: 89100,
        lastVisit: today,
        preferredStylistId: "st-sato",
        hairProfile: "普通毛・量多め",
        carteNotes: "ボブ維持。内巻きに収まるように量感調整。頭皮やや敏感のため保護オイル必須。",
      },
      {
        id: "cu-5",
        name: "吉田 大輔",
        kana: "ヨシダ ダイスケ",
        phone: "090-0000-2105",
        visits: 3,
        totalSpend: 19800,
        lastVisit: today,
        preferredStylistId: "st-tanaka",
        hairProfile: "普通毛・ややクセあり",
        carteNotes: "営業職のため清潔感重視のショート。眉カットセットで毎月来店。",
      },
      {
        id: "cu-6",
        name: "松本 美穂",
        kana: "マツモト ミホ",
        phone: "090-0000-2106",
        visits: 5,
        totalSpend: 72600,
        lastVisit: today,
        preferredStylistId: "st-takahashi",
        hairProfile: "普通毛・パーマかかりにくい",
        carteNotes: "大きめロッドでゆるふわデジタルパーマ希望。仕上げはバーム軽め。",
      },
    ]
  }

  function createSampleBookings() {
    const today = todayIso()
    return [
      {
        id: "bk-201",
        date: today,
        startTime: "10:00",
        durationMin: 180,
        stylistId: "st-sato",
        customerId: "cu-1",
        customerName: "山田 花子",
        customerPhone: "090-0000-2101",
        visitCategory: "リピーター",
        menuIds: ["m-cut", "m-color", "m-treatment"],
        nominated: true,
        nominationFee: 550,
        couponId: "repeat500",
        discountYen: 500,
        totalPrice: 17650,
        channel: "次回予約（店頭）",
        status: "done",
        notes: "前回と同じアッシュ系8トーン希望。",
      },
      {
        id: "bk-202",
        date: today,
        startTime: "10:30",
        durationMin: 90,
        stylistId: "st-suzuki",
        customerId: "cu-2",
        customerName: "小林 翔太",
        customerPhone: "090-0000-2102",
        visitCategory: "リピーター",
        menuIds: ["m-cut", "m-spa"],
        nominated: false,
        nominationFee: 0,
        couponId: "none",
        discountYen: 0,
        totalPrice: 9350,
        channel: "LINE予約",
        status: "in_service",
        notes: "サイドすっきり6mm。ヘッドスパ強めで。",
      },
      {
        id: "bk-203",
        date: today,
        startTime: "11:00",
        durationMin: 150,
        stylistId: "st-takahashi",
        customerId: "cu-3",
        customerName: "中村 結衣",
        customerPhone: "090-0000-2103",
        visitCategory: "新規",
        menuIds: ["m-straight"],
        nominated: true,
        nominationFee: 550,
        couponId: "first10",
        discountYen: 1540,
        totalPrice: 14410,
        channel: "自社Web予約",
        status: "in_service",
        notes: "Instagramを見て指名。自然なストレート希望。",
      },
      {
        id: "bk-204",
        date: today,
        startTime: "13:30",
        durationMin: 90,
        stylistId: "st-sato",
        customerId: "cu-4",
        customerName: "加藤 梨沙",
        customerPhone: "090-0000-2104",
        visitCategory: "リピーター",
        menuIds: ["m-cut", "m-treatment"],
        nominated: true,
        nominationFee: 550,
        couponId: "repeat500",
        discountYen: 500,
        totalPrice: 9950,
        channel: "LINE予約",
        status: "confirmed",
        notes: "肩につかないボブにメンテナンス。",
      },
      {
        id: "bk-205",
        date: today,
        startTime: "14:00",
        durationMin: 75,
        stylistId: "st-tanaka",
        customerId: "cu-5",
        customerName: "吉田 大輔",
        customerPhone: "090-0000-2105",
        visitCategory: "リピーター",
        menuIds: ["m-cut", "m-brow"],
        nominated: false,
        nominationFee: 0,
        couponId: "none",
        discountYen: 0,
        totalPrice: 6600,
        channel: "電話予約",
        status: "confirmed",
        notes: "15:30までに退店希望。",
      },
      {
        id: "bk-206",
        date: today,
        startTime: "15:00",
        durationMin: 180,
        stylistId: "st-takahashi",
        customerId: "cu-6",
        customerName: "松本 美穂",
        customerPhone: "090-0000-2106",
        visitCategory: "リピーター",
        menuIds: ["m-cut", "m-perm", "m-treatment"],
        nominated: true,
        nominationFee: 550,
        couponId: "none",
        discountYen: 0,
        totalPrice: 19250,
        channel: "自社Web予約",
        status: "confirmed",
        notes: "毛先中心のゆるめパーマ相談。",
      },
    ]
  }

  function createEmptyBookingDraft() {
    return {
      customerId: "",
      customerName: "",
      customerPhone: "",
      visitCategory: "新規",
      date: todayIso(),
      startTime: "16:00",
      stylistId: "st-sato",
      nominated: true,
      menuIds: ["m-cut", "m-treatment"],
      couponId: "none",
      channel: "自社Web予約",
      notes: "",
    }
  }

  function createDefaultState() {
    return {
      activeTab: "schedule",
      bookings: createSampleBookings(),
      customers: createSampleCustomers(),
      scheduleFilters: {
        date: todayIso(),
        stylistId: "all",
        status: "all",
      },
      customerFilters: {
        query: "",
        segment: "all",
        stylistId: "all",
      },
      bookingDraft: createEmptyBookingDraft(),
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
        scheduleFilters: { ...base.scheduleFilters, ...(parsed.scheduleFilters || {}) },
        customerFilters: { ...base.customerFilters, ...(parsed.customerFilters || {}) },
        bookingDraft: { ...base.bookingDraft, ...(parsed.bookingDraft || {}) },
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : base.bookings,
        customers: Array.isArray(parsed.customers) ? parsed.customers : base.customers,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for File System Access API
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
          // File not yet created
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

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。手動で選択してください。")
      }
      document.body.removeChild(ta)
    }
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

  function getStylist(id) {
    return STYLISTS.find((s) => s.id === id) || STYLISTS[0]
  }

  function getMenuNames(menuIds) {
    return (menuIds || [])
      .map((id) => {
        const m = MENUS.find((x) => x.id === id)
        return m ? m.name : id
      })
      .join(" ＋ ")
  }

  function calculateBookingTotals(draft) {
    const selectedMenus = MENUS.filter((m) => (draft.menuIds || []).includes(m.id))
    const menuSubtotal = selectedMenus.reduce((sum, m) => sum + m.priceYen, 0)
    const durationMin = selectedMenus.reduce((sum, m) => sum + m.durationMin, 0)
    const stylist = getStylist(draft.stylistId)
    const nominationFee = draft.nominated ? stylist.nominationFee : 0
    const coupon = COUPONS.find((c) => c.id === draft.couponId) || COUPONS[0]
    let discountYen = 0
    if (coupon.type === "percent") {
      discountYen = Math.round((menuSubtotal * coupon.value) / 100)
    } else if (coupon.type === "fixed") {
      discountYen = Math.min(menuSubtotal, coupon.value)
    }
    const totalPrice = Math.max(0, menuSubtotal + nominationFee - discountYen)
    const startMin = timeToMinutes(draft.startTime)
    const endTime = minutesToTime(startMin + Math.max(15, durationMin))
    return {
      selectedMenus,
      menuSubtotal,
      durationMin,
      nominationFee,
      discountYen,
      totalPrice,
      endTime,
      stylist,
    }
  }

  function findTimeConflicts(date, stylistId, startTime, durationMin, excludeId) {
    const newStart = timeToMinutes(startTime)
    const newEnd = newStart + Math.max(15, durationMin)
    return state.bookings.filter((b) => {
      if (b.id === excludeId) return false
      if (b.status === "cancelled") return false
      if (b.date !== date || b.stylistId !== stylistId) return false
      const bStart = timeToMinutes(b.startTime)
      const bEnd = bStart + (Number(b.durationMin) || 60)
      return newStart < bEnd && bStart < newEnd
    })
  }

  function getCustomerSegment(visits) {
    const v = Number(visits) || 0
    if (v >= 5) return { key: "vip", label: "VIP（5回以上）", badgeClass: "badge-vip" }
    if (v >= 2) return { key: "repeat", label: "リピーター", badgeClass: "badge-repeat" }
    return { key: "new", label: "新規", badgeClass: "badge-new" }
  }

  function buildBookingConfirmMessage(draft, calc) {
    const cust = draft.customerName || "お客様"
    const menuList = calc.selectedMenus.map((m) => `・${m.name}`).join("\n") || "・メニュー未選択"
    return [
      `${cust} 様`,
      "",
      "ご予約ありがとうございます。以下の内容で承りました。",
      `■ 日時：${draft.date} ${draft.startTime}〜${calc.endTime}（目安 ${calc.durationMin}分）`,
      `■ 担当：${calc.stylist.name}（${draft.nominated ? "指名あり" : "フリー"}）`,
      "■ メニュー：",
      menuList,
      `■ お会計目安：${formatYen(calc.totalPrice)}（税込）`,
      draft.notes ? `■ ご要望：${draft.notes}` : "",
      "",
      "変更・キャンセルの際は前日までにご連絡くださいませ。",
    ]
      .filter(Boolean)
      .join("\n")
  }

  // Folder handlers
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
      renderDataTab()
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
        renderDataTab()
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
    renderDataTab()
  }

  // Render: Storage Bar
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

  // Render: Tab 1 (Schedule Board by Stylist)
  function renderScheduleTab() {
    const panel = document.getElementById("tab-schedule")
    const sf = state.scheduleFilters
    const dayBookings = state.bookings.filter((b) => b.date === sf.date)
    const activeDayBookings = dayBookings.filter((b) => b.status !== "cancelled")
    const totalSales = activeDayBookings.reduce((s, b) => s + (Number(b.totalPrice) || 0), 0)
    const totalMin = activeDayBookings.reduce((s, b) => s + (Number(b.durationMin) || 0), 0)
    const nominatedCount = activeDayBookings.filter((b) => b.nominated).length
    const nomRate =
      activeDayBookings.length > 0
        ? Math.round((nominatedCount / activeDayBookings.length) * 100)
        : 0

    const visibleStylists =
      sf.stylistId === "all" ? STYLISTS : STYLISTS.filter((s) => s.id === sf.stylistId)

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">対象日の予約件数</div>
          <div class="kpi-value primary">${activeDayBookings.length}件</div>
          <div class="kpi-sub">${escapeHtml(sf.date)}（キャンセル除く）</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">本日の売上見込</div>
          <div class="kpi-value success">${formatYen(totalSales)}</div>
          <div class="kpi-sub">平均単価 ${activeDayBookings.length ? formatYen(totalSales / activeDayBookings.length) : "0円"}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">合計施術時間</div>
          <div class="kpi-value accent">${(totalMin / 60).toFixed(1)}時間</div>
          <div class="kpi-sub">延べ ${totalMin}分</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">指名予約率</div>
          <div class="kpi-value">${nomRate}%</div>
          <div class="kpi-sub">指名 ${nominatedCount}件 / 全${activeDayBookings.length}件</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">本日のサロン予約表（スタイリスト別）</h2>
            <p class="card-subtitle">スタイリストごとの予約枠・施術時間・ステータスを一覧で管理できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-go-booking">＋ 新規予約を登録</button>
        </div>

        <div class="filter-bar">
          <input type="date" id="sched-date" class="form-input" value="${escapeHtml(sf.date)}" aria-label="予約日" />
          <select id="sched-stylist" class="form-select" aria-label="スタイリスト絞り込み">
            <option value="all" ${sf.stylistId === "all" ? "selected" : ""}>スタイリスト：全員</option>
            ${STYLISTS.map(
              (s) =>
                `<option value="${escapeHtml(s.id)}" ${sf.stylistId === s.id ? "selected" : ""}>${escapeHtml(s.name)}（${escapeHtml(s.role)}）</option>`,
            ).join("")}
          </select>
          <select id="sched-status" class="form-select" aria-label="ステータス絞り込み">
            <option value="all" ${sf.status === "all" ? "selected" : ""}>状態：すべて</option>
            <option value="confirmed" ${sf.status === "confirmed" ? "selected" : ""}>予約確定</option>
            <option value="in_service" ${sf.status === "in_service" ? "selected" : ""}>来店・施術中</option>
            <option value="done" ${sf.status === "done" ? "selected" : ""}>会計済</option>
            <option value="cancelled" ${sf.status === "cancelled" ? "selected" : ""}>キャンセル</option>
          </select>
        </div>

        <div class="stylist-board">
          ${visibleStylists
            .map((stylist) => {
              const items = dayBookings
                .filter((b) => b.stylistId === stylist.id)
                .filter((b) => sf.status === "all" || b.status === sf.status)
                .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
              const activeItems = items.filter((b) => b.status !== "cancelled")
              const stSales = activeItems.reduce((s, b) => s + (Number(b.totalPrice) || 0), 0)
              const stMin = activeItems.reduce((s, b) => s + (Number(b.durationMin) || 0), 0)
              return `
                <div class="stylist-column">
                  <div class="stylist-header">
                    <div>
                      <h3 class="stylist-name">${escapeHtml(stylist.name)}</h3>
                      <div style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(stylist.role)}</div>
                    </div>
                    <div class="stylist-stats">${activeItems.length}件 / ${stMin}分 / ${formatYen(stSales)}</div>
                  </div>
                  ${
                    items.length === 0
                      ? `<div class="empty-state" style="padding:20px 10px;">
                          <p style="margin:0;">この条件の予約はありません</p>
                        </div>`
                      : items
                          .map((b) => {
                            const endTime = minutesToTime(
                              timeToMinutes(b.startTime) + (Number(b.durationMin) || 60),
                            )
                            const stMeta = STATUS_META[b.status] || STATUS_META.confirmed
                            return `
                              <article class="booking-card status-${escapeHtml(b.status)}">
                                <div class="booking-top">
                                  <span class="booking-time">${escapeHtml(b.startTime)}〜${escapeHtml(endTime)}（${escapeHtml(b.durationMin)}分）</span>
                                  <span class="badge ${stMeta.badgeClass}">${escapeHtml(stMeta.label)}</span>
                                </div>
                                <div class="booking-top">
                                  <span class="booking-customer">${escapeHtml(b.customerName)} 様</span>
                                  <div class="btn-row" style="gap:4px;">
                                    <span class="badge ${b.visitCategory === "新規" ? "badge-new" : "badge-repeat"}">${escapeHtml(b.visitCategory)}</span>
                                    <span class="badge ${b.nominated ? "badge-vip" : "badge-cancelled"}">${b.nominated ? "指名" : "フリー"}</span>
                                  </div>
                                </div>
                                <div class="booking-meta">
                                  <span>メニュー：<strong>${escapeHtml(getMenuNames(b.menuIds))}</strong></span>
                                  <span>金額：<strong>${formatYen(b.totalPrice)}</strong></span>
                                  <span>経路：${escapeHtml(b.channel)}</span>
                                </div>
                                ${b.notes ? `<p class="booking-note">${escapeHtml(b.notes)}</p>` : ""}
                                <div class="booking-actions">
                                  <select class="status-inline-select" data-bk-status="${escapeHtml(b.id)}" aria-label="予約ステータス変更">
                                    <option value="confirmed" ${b.status === "confirmed" ? "selected" : ""}>予約確定</option>
                                    <option value="in_service" ${b.status === "in_service" ? "selected" : ""}>来店・施術中</option>
                                    <option value="done" ${b.status === "done" ? "selected" : ""}>会計済</option>
                                    <option value="cancelled" ${b.status === "cancelled" ? "selected" : ""}>キャンセル</option>
                                  </select>
                                  <button type="button" class="btn btn-danger btn-sm" data-bk-del="${escapeHtml(b.id)}">削除</button>
                                </div>
                              </article>
                            `
                          })
                          .join("")
                  }
                </div>
              `
            })
            .join("")}
        </div>
      </div>
    `

    document.getElementById("btn-go-booking").addEventListener("click", () => {
      state.bookingDraft.date = state.scheduleFilters.date
      switchTab("booking")
    })
    document.getElementById("sched-date").addEventListener("change", (e) => {
      state.scheduleFilters.date = e.target.value || todayIso()
      renderScheduleTab()
    })
    document.getElementById("sched-stylist").addEventListener("change", (e) => {
      state.scheduleFilters.stylistId = e.target.value
      renderScheduleTab()
    })
    document.getElementById("sched-status").addEventListener("change", (e) => {
      state.scheduleFilters.status = e.target.value
      renderScheduleTab()
    })

    panel.querySelectorAll("[data-bk-status]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-bk-status")
        const target = state.bookings.find((b) => b.id === id)
        if (!target) return
        target.status = e.target.value
        persistState()
        renderScheduleTab()
        showToast(`「${target.customerName}」様の予約ステータスを更新しました`)
      })
    })

    panel.querySelectorAll("[data-bk-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-bk-del")
        const target = state.bookings.find((b) => b.id === id)
        if (!target) return
        if (
          !window.confirm(
            `「${target.customerName}」様の予約（${target.startTime}）を削除しますか？`,
          )
        ) {
          return
        }
        state.bookings = state.bookings.filter((b) => b.id !== id)
        persistState()
        renderScheduleTab()
        showToast("予約を削除しました")
      })
    })
  }

  // Render: Tab 2 (New Booking Form + Auto Calculation)
  function renderBookingTab() {
    const panel = document.getElementById("tab-booking")
    const d = state.bookingDraft
    const calc = calculateBookingTotals(d)
    const conflicts = findTimeConflicts(d.date, d.stylistId, d.startTime, calc.durationMin, null)
    const confirmMsg = buildBookingConfirmMessage(d, calc)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. 新規予約の入力</h2>
              <p class="card-subtitle">メニューを選ぶと所要時間・終了時刻・税込料金・時間重複チェックが自動更新されます。</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="bk-existing-cust">既存顧客カルテから選ぶ（任意）</label>
            <select id="bk-existing-cust" class="form-select">
              <option value="">-- 新規または手入力 --</option>
              ${state.customers
                .map(
                  (c) =>
                    `<option value="${escapeHtml(c.id)}" ${d.customerId === c.id ? "selected" : ""}>${escapeHtml(c.name)}（来店${c.visits}回・主担当：${escapeHtml(getStylist(c.preferredStylistId).name)}）</option>`,
                )
                .join("")}
            </select>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="bk-cust-name">お客様氏名（必須）</label>
              <input type="text" id="bk-cust-name" class="form-input" placeholder="例：佐々木 優子" value="${escapeHtml(d.customerName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="bk-cust-phone">電話番号</label>
              <input type="text" id="bk-cust-phone" class="form-input" placeholder="例：090-0000-9999" value="${escapeHtml(d.customerPhone)}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="bk-date">予約日</label>
              <input type="date" id="bk-date" class="form-input" value="${escapeHtml(d.date)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="bk-start-time">開始時刻</label>
              <select id="bk-start-time" class="form-select">
                ${START_SLOTS.map(
                  (t) =>
                    `<option value="${t}" ${d.startTime === t ? "selected" : ""}>${t}</option>`,
                ).join("")}
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="bk-stylist">担当スタイリスト</label>
              <select id="bk-stylist" class="form-select">
                ${STYLISTS.map(
                  (s) =>
                    `<option value="${escapeHtml(s.id)}" ${d.stylistId === s.id ? "selected" : ""}>${escapeHtml(s.name)}（指名料 ${formatYen(s.nominationFee)}）</option>`,
                ).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="bk-nominated">指名区分</label>
              <select id="bk-nominated" class="form-select">
                <option value="yes" ${d.nominated ? "selected" : ""}>指名あり</option>
                <option value="no" ${!d.nominated ? "selected" : ""}>フリー（指名なし）</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">施術メニュー（複数選択可・時間＆料金を自動計算）</label>
            <div class="menu-grid">
              ${MENUS.map((m) => {
                const checked = (d.menuIds || []).includes(m.id)
                return `
                  <label class="menu-card ${checked ? "checked" : ""}">
                    <input type="checkbox" class="bk-menu-cb" value="${escapeHtml(m.id)}" ${checked ? "checked" : ""} />
                    <span>
                      <span class="menu-card-title">${escapeHtml(m.name)}</span>
                      <span class="menu-card-meta">${m.durationMin}分 / ${formatYen(m.priceYen)}</span>
                    </span>
                  </label>
                `
              }).join("")}
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="bk-coupon">クーポン・割引</label>
              <select id="bk-coupon" class="form-select">
                ${COUPONS.map(
                  (c) =>
                    `<option value="${escapeHtml(c.id)}" ${d.couponId === c.id ? "selected" : ""}>${escapeHtml(c.label)}</option>`,
                ).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="bk-channel">予約経路</label>
              <select id="bk-channel" class="form-select">
                <option value="自社Web予約" ${d.channel === "自社Web予約" ? "selected" : ""}>自社Web予約</option>
                <option value="LINE予約" ${d.channel === "LINE予約" ? "selected" : ""}>LINE予約</option>
                <option value="次回予約（店頭）" ${d.channel === "次回予約（店頭）" ? "selected" : ""}>次回予約（店頭）</option>
                <option value="電話予約" ${d.channel === "電話予約" ? "selected" : ""}>電話予約</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="bk-notes">ご要望・施術メモ</label>
            <textarea id="bk-notes" class="form-textarea" placeholder="例：暗めのアッシュ希望、18時までに出たい">${escapeHtml(d.notes)}</textarea>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-save-booking">この内容で予約を登録する</button>
            <button type="button" class="btn" id="btn-reset-booking-draft">入力をクリア</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">2. 所要時間・料金 自動計算サマリー</h2>
              <p class="card-subtitle">ダブルブッキングの有無とお客様向け確認メッセージを即時生成します。</p>
            </div>
          </div>

          ${
            conflicts.length > 0
              ? `<div class="conflict-box">
                  <strong>⚠️ 時間帯重複アラート：</strong>
                  ${escapeHtml(calc.stylist.name)} には ${escapeHtml(d.date)} ${conflicts.map((c) => `${c.startTime}（${c.customerName}様）`).join("、")} の予約と重なっています。開始時刻または担当者を調整してください。
                </div>`
              : `<div class="ok-box">
                  <strong>✅ 予約枠OK：</strong>
                  ${escapeHtml(calc.stylist.name)} の ${escapeHtml(d.date)} ${escapeHtml(d.startTime)}〜${escapeHtml(calc.endTime)} は空き枠です。
                </div>`
          }

          <div class="calc-summary">
            <div class="calc-row">
              <span>施術予定時間</span>
              <strong>${escapeHtml(d.startTime)}〜${escapeHtml(calc.endTime)}（計 ${calc.durationMin}分）</strong>
            </div>
            <div class="calc-row">
              <span>メニュー小計（${calc.selectedMenus.length}件）</span>
              <span>${formatYen(calc.menuSubtotal)}</span>
            </div>
            <div class="calc-row">
              <span>指名料（${d.nominated ? escapeHtml(calc.stylist.name) : "フリー"}）</span>
              <span>${formatYen(calc.nominationFee)}</span>
            </div>
            <div class="calc-row">
              <span>クーポン割引</span>
              <span>-${formatYen(calc.discountYen)}</span>
            </div>
            <div class="calc-total">
              <span>合計金額（税込）</span>
              <span>${formatYen(calc.totalPrice)}</span>
            </div>
          </div>

          <div class="card-header" style="margin-bottom:8px;">
            <span class="form-label" style="margin:0;">お客様向け予約確認文（LINE / SMS送信用）</span>
            <button type="button" class="btn btn-accent btn-sm" id="btn-copy-confirm-msg">📋 確認文をコピー</button>
          </div>
          <pre class="message-preview" id="bk-confirm-preview">${escapeHtml(confirmMsg)}</pre>
        </div>
      </div>
    `

    document.getElementById("bk-existing-cust").addEventListener("change", (e) => {
      const cid = e.target.value
      d.customerId = cid
      const found = state.customers.find((c) => c.id === cid)
      if (found) {
        d.customerName = found.name
        d.customerPhone = found.phone
        d.stylistId = found.preferredStylistId
        d.visitCategory = found.visits >= 1 ? "リピーター" : "新規"
      } else {
        d.visitCategory = "新規"
      }
      persistState()
      renderBookingTab()
    })

    const bindRefresh = (id, key, transform) => {
      const el = document.getElementById(id)
      if (!el) return
      el.addEventListener("change", (e) => {
        d[key] = transform ? transform(e.target.value) : e.target.value
        persistState()
        renderBookingTab()
      })
    }

    document.getElementById("bk-cust-name").addEventListener("input", (e) => {
      d.customerName = e.target.value
      const pre = document.getElementById("bk-confirm-preview")
      if (pre) pre.textContent = buildBookingConfirmMessage(d, calculateBookingTotals(d))
      persistState()
    })
    document.getElementById("bk-cust-phone").addEventListener("input", (e) => {
      d.customerPhone = e.target.value
      persistState()
    })
    document.getElementById("bk-notes").addEventListener("input", (e) => {
      d.notes = e.target.value
      const pre = document.getElementById("bk-confirm-preview")
      if (pre) pre.textContent = buildBookingConfirmMessage(d, calculateBookingTotals(d))
      persistState()
    })

    bindRefresh("bk-date", "date")
    bindRefresh("bk-start-time", "startTime")
    bindRefresh("bk-stylist", "stylistId")
    bindRefresh("bk-nominated", "nominated", (v) => v === "yes")
    bindRefresh("bk-coupon", "couponId")
    bindRefresh("bk-channel", "channel")

    panel.querySelectorAll(".bk-menu-cb").forEach((cb) => {
      cb.addEventListener("change", () => {
        d.menuIds = Array.from(panel.querySelectorAll(".bk-menu-cb:checked")).map((el) => el.value)
        persistState()
        renderBookingTab()
      })
    })

    document.getElementById("btn-copy-confirm-msg").addEventListener("click", () => {
      const pre = document.getElementById("bk-confirm-preview")
      copyToClipboard(pre ? pre.textContent : "", "予約確認メッセージをコピーしました")
    })

    document.getElementById("btn-reset-booking-draft").addEventListener("click", () => {
      state.bookingDraft = createEmptyBookingDraft()
      persistState()
      renderBookingTab()
      showToast("予約入力フォームをクリアしました")
    })

    document.getElementById("btn-save-booking").addEventListener("click", () => {
      if (!d.customerName.trim()) {
        showToast("お客様氏名を入力してください")
        return
      }
      if (!Array.isArray(d.menuIds) || d.menuIds.length === 0) {
        showToast("施術メニューを1つ以上選択してください")
        return
      }
      const c = calculateBookingTotals(d)
      const conf = findTimeConflicts(d.date, d.stylistId, d.startTime, c.durationMin, null)
      if (conf.length > 0) {
        if (
          !window.confirm(
            "同じスタイリストの既存予約と時間帯が重複しています。このまま登録しますか？",
          )
        ) {
          return
        }
      }

      let customerId = d.customerId
      let existingCust = state.customers.find((x) => x.id === customerId)
      if (!existingCust) {
        customerId = `cu-${Date.now()}`
        existingCust = {
          id: customerId,
          name: d.customerName.trim(),
          kana: "",
          phone: d.customerPhone.trim(),
          visits: 1,
          totalSpend: c.totalPrice,
          lastVisit: d.date,
          preferredStylistId: d.stylistId,
          hairProfile: "初回来店時に記入",
          carteNotes: d.notes.trim() || "新規予約より自動作成",
        }
        state.customers.unshift(existingCust)
      } else {
        existingCust.visits = (Number(existingCust.visits) || 0) + 1
        existingCust.totalSpend = (Number(existingCust.totalSpend) || 0) + c.totalPrice
        existingCust.lastVisit = d.date
        existingCust.preferredStylistId = d.stylistId
      }

      const newBooking = {
        id: `bk-${Date.now()}`,
        date: d.date,
        startTime: d.startTime,
        durationMin: c.durationMin,
        stylistId: d.stylistId,
        customerId,
        customerName: d.customerName.trim(),
        customerPhone: d.customerPhone.trim(),
        visitCategory: existingCust.visits >= 2 ? "リピーター" : "新規",
        menuIds: [...d.menuIds],
        nominated: d.nominated,
        nominationFee: c.nominationFee,
        couponId: d.couponId,
        discountYen: c.discountYen,
        totalPrice: c.totalPrice,
        channel: d.channel,
        status: "confirmed",
        notes: d.notes.trim(),
      }
      state.bookings.push(newBooking)
      state.scheduleFilters.date = d.date
      state.bookingDraft = createEmptyBookingDraft()
      persistState()
      showToast(`「${newBooking.customerName}」様の予約を登録しました`)
      switchTab("schedule")
    })
  }

  // Render: Tab 3 (Customers & Repeat Analytics)
  function renderCustomersTab() {
    const panel = document.getElementById("tab-customers")
    const cf = state.customerFilters
    const totalCust = state.customers.length
    const repeatCust = state.customers.filter((c) => (Number(c.visits) || 0) >= 2).length
    const repeatRate = totalCust > 0 ? Math.round((repeatCust / totalCust) * 100) : 0
    const totalVisits = state.customers.reduce((s, c) => s + (Number(c.visits) || 0), 0)
    const totalLtv = state.customers.reduce((s, c) => s + (Number(c.totalSpend) || 0), 0)
    const avgUnit = totalVisits > 0 ? Math.round(totalLtv / totalVisits) : 0

    const q = (cf.query || "").trim().toLowerCase()
    const filtered = state.customers
      .filter((c) => {
        const seg = getCustomerSegment(c.visits)
        if (cf.segment !== "all" && seg.key !== cf.segment) return false
        if (cf.stylistId !== "all" && c.preferredStylistId !== cf.stylistId) return false
        if (q) {
          const hay = [c.name, c.kana, c.phone, c.hairProfile, c.carteNotes].join(" ").toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => (Number(b.visits) || 0) - (Number(a.visits) || 0))

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録顧客カルテ</div>
          <div class="kpi-value primary">${totalCust}名</div>
          <div class="kpi-sub">累計来店 ${totalVisits}回</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">リピート率（2回以上）</div>
          <div class="kpi-value accent">${repeatRate}%</div>
          <div class="kpi-sub">リピーター ${repeatCust}名 / 全${totalCust}名</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均客単価</div>
          <div class="kpi-value success">${formatYen(avgUnit)}</div>
          <div class="kpi-sub">1来店あたりの平均</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計売上（LTV合計）</div>
          <div class="kpi-value">${formatYen(totalLtv)}</div>
          <div class="kpi-sub">登録顧客の累計利用額</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">顧客カルテ・来店回数＆リピート集計</h2>
            <p class="card-subtitle">髪質・薬剤履歴・来店回数を一元管理し、ワンクリックで次回予約登録へ引き継げます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-customer">＋ 顧客カルテを追加</button>
        </div>

        <div class="filter-bar">
          <input type="search" id="cust-query" class="form-input" placeholder="氏名・カナ・電話・薬剤メモで検索..." value="${escapeHtml(cf.query)}" />
          <select id="cust-segment" class="form-select" aria-label="顧客区分">
            <option value="all" ${cf.segment === "all" ? "selected" : ""}>区分：すべて</option>
            <option value="vip" ${cf.segment === "vip" ? "selected" : ""}>VIP（5回以上）</option>
            <option value="repeat" ${cf.segment === "repeat" ? "selected" : ""}>リピーター（2〜4回）</option>
            <option value="new" ${cf.segment === "new" ? "selected" : ""}>新規（1回）</option>
          </select>
          <select id="cust-stylist" class="form-select" aria-label="主担当スタイリスト">
            <option value="all" ${cf.stylistId === "all" ? "selected" : ""}>主担当：全員</option>
            ${STYLISTS.map(
              (s) =>
                `<option value="${escapeHtml(s.id)}" ${cf.stylistId === s.id ? "selected" : ""}>${escapeHtml(s.name)}</option>`,
            ).join("")}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する顧客カルテがありません</h3>
                <p>検索条件を変更するか、新規顧客カルテを登録してください。</p>
              </div>`
            : `<div class="customer-list">
                ${filtered
                  .map((c) => {
                    const seg = getCustomerSegment(c.visits)
                    const st = getStylist(c.preferredStylistId)
                    const unit = c.visits > 0 ? Math.round(c.totalSpend / c.visits) : 0
                    return `
                      <article class="customer-card">
                        <div class="customer-head">
                          <div>
                            <h3 class="customer-name">${escapeHtml(c.name)} 様</h3>
                            <div class="customer-kana">${escapeHtml(c.kana || "カナ未登録")} / ${escapeHtml(c.phone || "電話未登録")}</div>
                          </div>
                          <span class="badge ${seg.badgeClass}">${escapeHtml(seg.label)}</span>
                        </div>

                        <div class="customer-metrics">
                          <div class="metric-mini">
                            <div class="metric-mini-label">来店回数</div>
                            <div class="metric-mini-val">${c.visits}回</div>
                          </div>
                          <div class="metric-mini">
                            <div class="metric-mini-label">累計利用</div>
                            <div class="metric-mini-val">${formatYen(c.totalSpend)}</div>
                          </div>
                          <div class="metric-mini">
                            <div class="metric-mini-label">平均単価</div>
                            <div class="metric-mini-val">${formatYen(unit)}</div>
                          </div>
                        </div>

                        <div class="booking-meta">
                          <span>主担当：<strong>${escapeHtml(st.name)}</strong></span>
                          <span>最終来店：<strong>${escapeHtml(c.lastVisit || "-")}</strong></span>
                          <span>髪質：<strong>${escapeHtml(c.hairProfile || "未記入")}</strong></span>
                        </div>

                        <p class="booking-note"><strong>カルテ・薬剤メモ：</strong>${escapeHtml(c.carteNotes || "なし")}</p>

                        <div class="btn-row" style="margin-top:auto;">
                          <button type="button" class="btn btn-primary btn-sm" data-cust-book="${escapeHtml(c.id)}">この顧客で新規予約</button>
                          <button type="button" class="btn btn-sm" data-cust-edit="${escapeHtml(c.id)}">カルテ編集</button>
                          <button type="button" class="btn btn-danger btn-sm" data-cust-del="${escapeHtml(c.id)}">削除</button>
                        </div>
                      </article>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-customer").addEventListener("click", () => {
      openCustomerModal(null)
    })
    document.getElementById("cust-query").addEventListener("input", (e) => {
      state.customerFilters.query = e.target.value
      renderCustomersTab()
    })
    document.getElementById("cust-segment").addEventListener("change", (e) => {
      state.customerFilters.segment = e.target.value
      renderCustomersTab()
    })
    document.getElementById("cust-stylist").addEventListener("change", (e) => {
      state.customerFilters.stylistId = e.target.value
      renderCustomersTab()
    })

    panel.querySelectorAll("[data-cust-book]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-cust-book")
        const target = state.customers.find((c) => c.id === id)
        if (!target) return
        state.bookingDraft = {
          ...createEmptyBookingDraft(),
          customerId: target.id,
          customerName: target.name,
          customerPhone: target.phone,
          stylistId: target.preferredStylistId,
          visitCategory: target.visits >= 1 ? "リピーター" : "新規",
          couponId: target.visits >= 1 ? "repeat500" : "first10",
        }
        persistState()
        switchTab("booking")
      })
    })

    panel.querySelectorAll("[data-cust-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-cust-edit")
        const target = state.customers.find((c) => c.id === id)
        if (target) openCustomerModal(target)
      })
    })

    panel.querySelectorAll("[data-cust-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-cust-del")
        const target = state.customers.find((c) => c.id === id)
        if (!target) return
        if (!window.confirm(`「${target.name}」様の顧客カルテを削除しますか？`)) return
        state.customers = state.customers.filter((c) => c.id !== id)
        persistState()
        renderCustomersTab()
        showToast("顧客カルテを削除しました")
      })
    })
  }

  function openCustomerModal(existing) {
    const root = document.getElementById("modal-root")
    const isEdit = Boolean(existing)
    const c = existing || {
      id: "",
      name: "",
      kana: "",
      phone: "",
      visits: 1,
      totalSpend: 0,
      lastVisit: todayIso(),
      preferredStylistId: "st-sato",
      hairProfile: "",
      carteNotes: "",
    }

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? "顧客カルテを編集" : "顧客カルテを新規作成"}</h3>
          <button type="button" class="modal-close" id="cust-modal-close" aria-label="閉じる">×</button>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="m-cust-name">氏名（必須）</label>
            <input type="text" id="m-cust-name" class="form-input" value="${escapeHtml(c.name)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-cust-kana">フリガナ</label>
            <input type="text" id="m-cust-kana" class="form-input" value="${escapeHtml(c.kana)}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="m-cust-phone">電話番号</label>
            <input type="text" id="m-cust-phone" class="form-input" value="${escapeHtml(c.phone)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-cust-stylist">主担当スタイリスト</label>
            <select id="m-cust-stylist" class="form-select">
              ${STYLISTS.map(
                (s) =>
                  `<option value="${escapeHtml(s.id)}" ${c.preferredStylistId === s.id ? "selected" : ""}>${escapeHtml(s.name)}</option>`,
              ).join("")}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="m-cust-visits">来店回数</label>
            <input type="number" id="m-cust-visits" class="form-input" min="0" value="${escapeHtml(c.visits)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-cust-spend">累計利用金額（円）</label>
            <input type="number" id="m-cust-spend" class="form-input" min="0" step="100" value="${escapeHtml(c.totalSpend)}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="m-cust-hair">髪質・特徴</label>
          <input type="text" id="m-cust-hair" class="form-input" placeholder="例：軟毛・カラー履歴あり" value="${escapeHtml(c.hairProfile)}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="m-cust-notes">施術・薬剤カルテメモ</label>
          <textarea id="m-cust-notes" class="form-textarea">${escapeHtml(c.carteNotes)}</textarea>
        </div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn btn-sm" id="cust-modal-cancel">キャンセル</button>
          <button type="button" class="btn btn-primary btn-sm" id="cust-modal-save">保存する</button>
        </div>
      </div>
    `
    root.classList.remove("hidden")

    document.getElementById("cust-modal-close").addEventListener("click", closeModal)
    document.getElementById("cust-modal-cancel").addEventListener("click", closeModal)
    document.getElementById("cust-modal-save").addEventListener("click", () => {
      const name = document.getElementById("m-cust-name").value.trim()
      if (!name) {
        showToast("氏名を入力してください")
        return
      }
      const updated = {
        name,
        kana: document.getElementById("m-cust-kana").value.trim(),
        phone: document.getElementById("m-cust-phone").value.trim(),
        preferredStylistId: document.getElementById("m-cust-stylist").value,
        visits: Math.max(0, Number(document.getElementById("m-cust-visits").value) || 0),
        totalSpend: Math.max(0, Number(document.getElementById("m-cust-spend").value) || 0),
        hairProfile: document.getElementById("m-cust-hair").value.trim(),
        carteNotes: document.getElementById("m-cust-notes").value.trim(),
      }
      if (isEdit) {
        Object.assign(existing, updated)
      } else {
        state.customers.unshift({
          id: `cu-${Date.now()}`,
          lastVisit: todayIso(),
          ...updated,
        })
      }
      persistState()
      closeModal()
      renderCustomersTab()
      showToast(`「${name}」様のカルテを保存しました`)
    })
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  // Render: Tab 4 (Data Management)
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザではブラウザ内保存（localStorage）が使われます。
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
            予約台帳または顧客カルテの全件を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-bookings-csv">予約台帳CSVをダウンロード</button>
            <button type="button" class="btn btn-sm" id="btn-export-customers-csv">顧客カルテCSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            予約台帳・顧客カルテ・入力下書きをまとめてJSON形式で保存・復元できます。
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
            美容室向けのサンプル予約6件・顧客カルテ6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "開始時刻",
        "終了時刻",
        "所要時間(分)",
        "担当スタイリスト",
        "指名",
        "お客様氏名",
        "電話番号",
        "区分",
        "施術メニュー",
        "割引額",
        "合計金額",
        "予約経路",
        "ステータス",
        "メモ",
      ]
      const rows = state.bookings.map((b) => [
        b.id,
        b.date,
        b.startTime,
        minutesToTime(timeToMinutes(b.startTime) + (Number(b.durationMin) || 60)),
        b.durationMin,
        getStylist(b.stylistId).name,
        b.nominated ? "指名" : "フリー",
        b.customerName,
        b.customerPhone,
        b.visitCategory,
        getMenuNames(b.menuIds),
        b.discountYen,
        b.totalPrice,
        b.channel,
        (STATUS_META[b.status] && STATUS_META[b.status].label) || b.status,
        b.notes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`reservia-daitai-bookings-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("予約台帳CSVをダウンロードしました")
    })

    document.getElementById("btn-export-customers-csv").addEventListener("click", () => {
      const headers = [
        "顧客ID",
        "氏名",
        "フリガナ",
        "電話番号",
        "区分",
        "来店回数",
        "累計利用金額",
        "最終来店日",
        "主担当スタイリスト",
        "髪質・特徴",
        "カルテメモ",
      ]
      const rows = state.customers.map((c) => [
        c.id,
        c.name,
        c.kana,
        c.phone,
        getCustomerSegment(c.visits).label,
        c.visits,
        c.totalSpend,
        c.lastVisit,
        getStylist(c.preferredStylistId).name,
        c.hairProfile,
        c.carteNotes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`reservia-daitai-customers-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("顧客カルテCSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(
        `reservia-daitai-backup-${stamp}.json`,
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
      if (!window.confirm("現在の予約台帳と顧客カルテをサンプル6件で上書き復元しますか？")) {
        return
      }
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全予約・全顧客カルテを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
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

  document.getElementById("modal-root").addEventListener("click", (e) => {
    if (e.target.id === "modal-root") closeModal()
  })

  renderAll()
  initFolderHandle()
})()
