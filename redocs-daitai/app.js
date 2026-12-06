;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_redocs_daitai_v1"
  const FS_DB_NAME = "redocs-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "redocs-daitai-data.json"

  const OCCUPANCY_META = {
    occupied: { label: "入居中", badgeClass: "badge-success" },
    vacant: { label: "空室（募集中）", badgeClass: "badge-danger" },
    notice: { label: "退去予定", badgeClass: "badge-warning" },
  }

  const RENEWAL_META = {
    unprocessed: { label: "未対応", badgeClass: "badge-warning" },
    notified: { label: "案内発送済", badgeClass: "badge-info" },
    completed: { label: "更新完了", badgeClass: "badge-success" },
    leaving: { label: "退去手続中", badgeClass: "badge-danger" },
  }

  const PAYMENT_META = {
    paid: { label: "入金済", badgeClass: "badge-success" },
    partial: { label: "一部入金", badgeClass: "badge-warning" },
    unpaid: { label: "未入金・滞納", badgeClass: "badge-danger" },
  }

  function getTodayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function getCurrentMonthKey() {
    return new Date().toISOString().slice(0, 7)
  }

  function addDaysIso(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }

  function createSampleRooms() {
    const today = getTodayIso()
    return [
      {
        id: "rm-1",
        propertyName: "メゾン栄テラス",
        roomNumber: "201",
        address: "愛知県名古屋市中区栄3-14-8",
        layout: "1LDK (42.5㎡)",
        ownerName: "鈴木不動産興産(株)",
        occupancyStatus: "occupied",
        tenantName: "高橋 健太",
        tenantPhone: "090-4120-8831",
        guarantor: "全保連（初回50%・年1万円）",
        rentYen: 86000,
        commonFeeYen: 6000,
        parkingFeeYen: 0,
        contractStart: "2024-06-01",
        renewalDate: addDaysIso(24),
        renewalFeeYen: 43000,
        renewalStatus: "notified",
        notes: "更新案内書を発送済。来週中に返送予定。",
        updatedAt: today,
      },
      {
        id: "rm-2",
        propertyName: "メゾン栄テラス",
        roomNumber: "305",
        address: "愛知県名古屋市中区栄3-14-8",
        layout: "1LDK (42.5㎡)",
        ownerName: "鈴木不動産興産(株)",
        occupancyStatus: "occupied",
        tenantName: "佐藤 美咲",
        tenantPhone: "080-5512-3049",
        guarantor: "日本セーフティー",
        rentYen: 88000,
        commonFeeYen: 6000,
        parkingFeeYen: 11000,
        contractStart: "2025-04-01",
        renewalDate: addDaysIso(210),
        renewalFeeYen: 44000,
        renewalStatus: "completed",
        notes: "毎月27日に口座振替で遅れなく入金。敷地内駐車場1台契約中。",
        updatedAt: today,
      },
      {
        id: "rm-3",
        propertyName: "グランドハイツ名駅南",
        roomNumber: "504",
        address: "愛知県名古屋市中村区名駅南2-8-15",
        layout: "2LDK (58.0㎡)",
        ownerName: "東海アセット管理(同)",
        occupancyStatus: "occupied",
        tenantName: "株式会社クラフト企画（社宅）",
        tenantPhone: "052-551-9204",
        guarantor: "フォーシーズ（法人プラン）",
        rentYen: 128000,
        commonFeeYen: 8000,
        parkingFeeYen: 16500,
        contractStart: "2024-05-01",
        renewalDate: addDaysIso(48),
        renewalFeeYen: 64000,
        renewalStatus: "unprocessed",
        notes: "法人社宅契約。総務部宛に更新見積書と請求書を送付する必要あり。",
        updatedAt: today,
      },
      {
        id: "rm-4",
        propertyName: "グランドハイツ名駅南",
        roomNumber: "601",
        address: "愛知県名古屋市中村区名駅南2-8-15",
        layout: "2LDK (58.0㎡)",
        ownerName: "東海アセット管理(同)",
        occupancyStatus: "vacant",
        tenantName: "",
        tenantPhone: "",
        guarantor: "",
        rentYen: 130000,
        commonFeeYen: 8000,
        parkingFeeYen: 0,
        contractStart: "",
        renewalDate: "",
        renewalFeeYen: 0,
        renewalStatus: "unprocessed",
        notes: "原状回復クリーニング完了。ポータルサイト掲載＆仲介3社へ募集図面配布済。",
        updatedAt: today,
      },
      {
        id: "rm-5",
        propertyName: "パークサイド千種",
        roomNumber: "102",
        address: "愛知県名古屋市千種区今池4-11-2",
        layout: "1K (26.4㎡)",
        ownerName: "渡辺 誠一",
        occupancyStatus: "notice",
        tenantName: "中村 悠斗",
        tenantPhone: "070-2284-7710",
        guarantor: "全保連",
        rentYen: 61000,
        commonFeeYen: 4000,
        parkingFeeYen: 0,
        contractStart: "2024-03-15",
        renewalDate: addDaysIso(12),
        renewalFeeYen: 30500,
        renewalStatus: "leaving",
        notes: "転勤に伴い来月末で退去予定。立会い日程を調整中。",
        updatedAt: today,
      },
      {
        id: "rm-6",
        propertyName: "リバーコート金山",
        roomNumber: "403",
        address: "愛知県名古屋市中区金山1-16-4",
        layout: "1DK (34.0㎡)",
        ownerName: "名南エステート(株)",
        occupancyStatus: "occupied",
        tenantName: "伊藤 隆弘",
        tenantPhone: "090-7741-0932",
        guarantor: "Casa（家賃保証）",
        rentYen: 74000,
        commonFeeYen: 5000,
        parkingFeeYen: 0,
        contractStart: "2024-07-01",
        renewalDate: addDaysIso(75),
        renewalFeeYen: 37000,
        renewalStatus: "unprocessed",
        notes: "当月分の振込確認が取れていないため要架電。保証会社への代位弁済期限を確認。",
        updatedAt: today,
      },
    ]
  }

  function createSamplePayments(monthKey) {
    const today = getTodayIso()
    return {
      [monthKey]: {
        "rm-1": {
          status: "paid",
          paidYen: 92000,
          paidDate: `${monthKey}-01`,
          memo: "三菱UFJ銀行振込確認済",
        },
        "rm-2": {
          status: "paid",
          paidYen: 105000,
          paidDate: `${monthKey}-01`,
          memo: "口座振替済",
        },
        "rm-3": {
          status: "partial",
          paidYen: 136000,
          paidDate: `${monthKey}-03`,
          memo: "駐車場代16,500円分が未着。総務部へ確認依頼済",
        },
        "rm-5": {
          status: "paid",
          paidYen: 65000,
          paidDate: today,
          memo: "最終月家賃の振込を確認",
        },
        "rm-6": {
          status: "unpaid",
          paidYen: 0,
          paidDate: "",
          memo: "支払期日超過。SMSと電話で1次督促予定",
        },
      },
    }
  }

  function createDefaultState() {
    const monthKey = getCurrentMonthKey()
    return {
      activeTab: "properties",
      rooms: createSampleRooms(),
      paymentsByMonth: createSamplePayments(monthKey),
      selectedMonth: monthKey,
      filters: {
        propertyQuery: "",
        occupancyStatus: "all",
        contractFilter: "all",
        paymentStatus: "all",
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
        filters: {
          ...base.filters,
          ...(parsed.filters || {}),
        },
        rooms: Array.isArray(parsed.rooms) ? parsed.rooms : base.rooms,
        paymentsByMonth:
          parsed.paymentsByMonth && typeof parsed.paymentsByMonth === "object"
            ? parsed.paymentsByMonth
            : base.paymentsByMonth,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for FileSystemDirectoryHandle persistence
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
          if (parsed && Array.isArray(parsed.rooms)) {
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

  function formatYen(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
  }

  function getMonthlyTotal(room) {
    return (
      (Number(room.rentYen) || 0) +
      (Number(room.commonFeeYen) || 0) +
      (Number(room.parkingFeeYen) || 0)
    )
  }

  function daysUntil(dateStr) {
    if (!dateStr) return null
    const target = new Date(`${dateStr}T00:00:00`)
    if (Number.isNaN(target.getTime())) return null
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  }

  function getPaymentRecord(monthKey, room) {
    const monthMap = state.paymentsByMonth[monthKey] || {}
    const existing = monthMap[room.id]
    if (existing) return existing
    return {
      status: "unpaid",
      paidYen: 0,
      paidDate: "",
      memo: "",
    }
  }

  function setPaymentRecord(monthKey, roomId, record) {
    if (!state.paymentsByMonth[monthKey]) {
      state.paymentsByMonth[monthKey] = {}
    }
    state.paymentsByMonth[monthKey][roomId] = record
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

  // Folder connection handlers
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

  // Modal Helpers
  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openRoomModal(roomId) {
    const editing = roomId ? state.rooms.find((r) => r.id === roomId) : null
    const r = editing || {
      id: "",
      propertyName: "",
      roomNumber: "",
      address: "",
      layout: "1LDK (40.0㎡)",
      ownerName: "",
      occupancyStatus: "occupied",
      tenantName: "",
      tenantPhone: "",
      guarantor: "全保連",
      rentYen: 80000,
      commonFeeYen: 5000,
      parkingFeeYen: 0,
      contractStart: getTodayIso(),
      renewalDate: addDaysIso(730),
      renewalFeeYen: 40000,
      renewalStatus: "unprocessed",
      notes: "",
    }

    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${editing ? "部屋・契約情報を編集" : "新しい管理部屋・契約を登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="room-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-property">物件名 *</label>
              <input id="rm-property" class="form-input" required value="${escapeHtml(r.propertyName)}" placeholder="例：メゾン栄テラス" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-number">号室 *</label>
              <input id="rm-number" class="form-input" required value="${escapeHtml(r.roomNumber)}" placeholder="例：201" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-owner">オーナー名</label>
              <input id="rm-owner" class="form-input" value="${escapeHtml(r.ownerName)}" placeholder="例：鈴木不動産興産(株)" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-layout">間取り・面積</label>
              <input id="rm-layout" class="form-input" value="${escapeHtml(r.layout)}" placeholder="例：1LDK (42.5㎡)" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="rm-address">物件所在地</label>
            <input id="rm-address" class="form-input" value="${escapeHtml(r.address)}" placeholder="例：愛知県名古屋市中区栄3-14-8" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-status">入居ステータス</label>
              <select id="rm-status" class="form-select">
                <option value="occupied" ${r.occupancyStatus === "occupied" ? "selected" : ""}>入居中</option>
                <option value="notice" ${r.occupancyStatus === "notice" ? "selected" : ""}>退去予定</option>
                <option value="vacant" ${r.occupancyStatus === "vacant" ? "selected" : ""}>空室（募集中）</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-tenant">契約者名（入居者）</label>
              <input id="rm-tenant" class="form-input" value="${escapeHtml(r.tenantName)}" placeholder="空室の場合は空欄" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-phone">連絡先電話番号</label>
              <input id="rm-phone" class="form-input" value="${escapeHtml(r.tenantPhone)}" placeholder="例：090-1234-5678" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-guarantor">保証会社・プラン</label>
              <input id="rm-guarantor" class="form-input" value="${escapeHtml(r.guarantor)}" placeholder="例：全保連" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-rent">月額賃料（円）</label>
              <input id="rm-rent" type="number" min="0" step="1000" class="form-input" value="${Number(r.rentYen) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-common">共益費・管理費（円）</label>
              <input id="rm-common" type="number" min="0" step="500" class="form-input" value="${Number(r.commonFeeYen) || 0}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-parking">駐車場代（円）</label>
              <input id="rm-parking" type="number" min="0" step="500" class="form-input" value="${Number(r.parkingFeeYen) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-renewal-fee">更新料目安（円）</label>
              <input id="rm-renewal-fee" type="number" min="0" step="1000" class="form-input" value="${Number(r.renewalFeeYen) || 0}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-start">契約開始日</label>
              <input id="rm-start" type="date" class="form-input" value="${escapeHtml(r.contractStart)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-renewal-date">次回更新日</label>
              <input id="rm-renewal-date" type="date" class="form-input" value="${escapeHtml(r.renewalDate)}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="rm-renewal-status">更新対応ステータス</label>
            <select id="rm-renewal-status" class="form-select">
              <option value="unprocessed" ${r.renewalStatus === "unprocessed" ? "selected" : ""}>未対応</option>
              <option value="notified" ${r.renewalStatus === "notified" ? "selected" : ""}>案内発送済</option>
              <option value="completed" ${r.renewalStatus === "completed" ? "selected" : ""}>更新完了</option>
              <option value="leaving" ${r.renewalStatus === "leaving" ? "selected" : ""}>退去手続中</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="rm-notes">特約・管理メモ</label>
            <textarea id="rm-notes" class="form-textarea" placeholder="更新条件、修繕履歴、連絡時の注意点など">${escapeHtml(r.notes)}</textarea>
          </div>

          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "登録する"}</button>
          </div>
        </form>
      </div>
    `

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("room-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `rm-${Date.now()}`,
        propertyName: document.getElementById("rm-property").value.trim(),
        roomNumber: document.getElementById("rm-number").value.trim(),
        address: document.getElementById("rm-address").value.trim(),
        layout: document.getElementById("rm-layout").value.trim(),
        ownerName: document.getElementById("rm-owner").value.trim(),
        occupancyStatus: document.getElementById("rm-status").value,
        tenantName: document.getElementById("rm-tenant").value.trim(),
        tenantPhone: document.getElementById("rm-phone").value.trim(),
        guarantor: document.getElementById("rm-guarantor").value.trim(),
        rentYen: Math.max(0, Number(document.getElementById("rm-rent").value) || 0),
        commonFeeYen: Math.max(0, Number(document.getElementById("rm-common").value) || 0),
        parkingFeeYen: Math.max(0, Number(document.getElementById("rm-parking").value) || 0),
        contractStart: document.getElementById("rm-start").value,
        renewalDate: document.getElementById("rm-renewal-date").value,
        renewalFeeYen: Math.max(0, Number(document.getElementById("rm-renewal-fee").value) || 0),
        renewalStatus: document.getElementById("rm-renewal-status").value,
        notes: document.getElementById("rm-notes").value.trim(),
        updatedAt: getTodayIso(),
      }
      if (!payload.propertyName || !payload.roomNumber) return

      if (editing) {
        state.rooms = state.rooms.map((item) => (item.id === editing.id ? payload : item))
        showToast(`${payload.propertyName} ${payload.roomNumber}号室を更新しました`)
      } else {
        state.rooms.unshift(payload)
        showToast(`${payload.propertyName} ${payload.roomNumber}号室を登録しました`)
      }
      closeModal()
      persistState()
      renderAll()
    })
  }

  function openPaymentModal(roomId) {
    const room = state.rooms.find((r) => r.id === roomId)
    if (!room) return
    const monthKey = state.selectedMonth
    const expected = getMonthlyTotal(room)
    const rec = getPaymentRecord(monthKey, room)

    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(monthKey)} 入金消込・督促メモ編集</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <div class="alert-box info">
          <strong>${escapeHtml(room.propertyName)} ${escapeHtml(room.roomNumber)}号室</strong>（契約者：${escapeHtml(room.tenantName || "未設定")}）<br />
          月額請求合計：<strong>${formatYen(expected)}</strong>（賃料 ${formatYen(room.rentYen)}＋共益費 ${formatYen(room.commonFeeYen)}＋駐車場 ${formatYen(room.parkingFeeYen)}）
        </div>
        <form id="payment-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pay-status">入金ステータス</label>
              <select id="pay-status" class="form-select">
                <option value="paid" ${rec.status === "paid" ? "selected" : ""}>入金済</option>
                <option value="partial" ${rec.status === "partial" ? "selected" : ""}>一部入金</option>
                <option value="unpaid" ${rec.status === "unpaid" ? "selected" : ""}>未入金・滞納</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="pay-yen">実入金額（円）</label>
              <input id="pay-yen" type="number" min="0" step="500" class="form-input" value="${Number(rec.paidYen) || 0}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="pay-date">入金確認日</label>
            <input id="pay-date" type="date" class="form-input" value="${escapeHtml(rec.paidDate || getTodayIso())}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="pay-memo">消込・督促メモ</label>
            <textarea id="pay-memo" class="form-textarea" placeholder="振込名義、口座振替結果、督促連絡履歴など">${escapeHtml(rec.memo)}</textarea>
          </div>

          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">消込内容を保存</button>
          </div>
        </form>
      </div>
    `

    document.getElementById("pay-status").addEventListener("change", (e) => {
      const yenInput = document.getElementById("pay-yen")
      if (e.target.value === "paid") yenInput.value = expected
      if (e.target.value === "unpaid") yenInput.value = 0
    })

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("payment-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const status = document.getElementById("pay-status").value
      const paidYen = Math.max(0, Number(document.getElementById("pay-yen").value) || 0)
      const paidDate = status === "unpaid" ? "" : document.getElementById("pay-date").value
      const memo = document.getElementById("pay-memo").value.trim()
      setPaymentRecord(monthKey, room.id, { status, paidYen, paidDate, memo })
      closeModal()
      persistState()
      renderPaymentsTab()
      showToast(`${room.propertyName} ${room.roomNumber}号室の消込を保存しました`)
    })
  }

  // Tab 1: Properties & Occupancy KPI
  function renderPropertiesTab() {
    const panel = document.getElementById("tab-properties")
    const totalRooms = state.rooms.length
    const occupiedRooms = state.rooms.filter((r) => r.occupancyStatus !== "vacant").length
    const vacantRooms = totalRooms - occupiedRooms
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 1000) / 10 : 0
    const actualMonthlyIncome = state.rooms
      .filter((r) => r.occupancyStatus !== "vacant")
      .reduce((sum, r) => sum + getMonthlyTotal(r), 0)
    const fullMonthlyIncome = state.rooms.reduce((sum, r) => sum + getMonthlyTotal(r), 0)

    // Group by property
    const propMap = new Map()
    for (const r of state.rooms) {
      const key = r.propertyName || "未設定物件"
      if (!propMap.has(key)) {
        propMap.set(key, { name: key, total: 0, occupied: 0, income: 0 })
      }
      const item = propMap.get(key)
      item.total += 1
      if (r.occupancyStatus !== "vacant") {
        item.occupied += 1
        item.income += getMonthlyTotal(r)
      }
    }
    const propertySummaries = Array.from(propMap.values())

    const q = (state.filters.propertyQuery || "").trim().toLowerCase()
    const st = state.filters.occupancyStatus || "all"
    const filtered = state.rooms.filter((r) => {
      if (st !== "all" && r.occupancyStatus !== st) return false
      if (q) {
        const hay =
          `${r.propertyName} ${r.roomNumber} ${r.tenantName} ${r.ownerName} ${r.address}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">管理総戸数</div>
          <div class="kpi-value">${totalRooms}戸</div>
          <div class="kpi-sub">物件数 ${propertySummaries.length}棟</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">全体入居率</div>
          <div class="kpi-value ${occupancyRate >= 90 ? "success" : occupancyRate >= 75 ? "primary" : "warning"}">${occupancyRate}%</div>
          <div class="kpi-sub">入居中・退去予定 ${occupiedRooms}戸 ／ 空室 ${vacantRooms}戸</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">現行月額賃料合計</div>
          <div class="kpi-value primary">${formatYen(actualMonthlyIncome)}</div>
          <div class="kpi-sub">賃料＋共益費＋駐車場</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">満室想定月額</div>
          <div class="kpi-value">${formatYen(fullMonthlyIncome)}</div>
          <div class="kpi-sub">空室損失 ${formatYen(fullMonthlyIncome - actualMonthlyIncome)}/月</div>
        </div>
      </div>

      ${
        propertySummaries.length > 0
          ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">物件別 入居率サマリー</h2>
              <p class="card-subtitle">棟ごとの稼働状況と現行月額収入を一覧で確認できます。</p>
            </div>
          </div>
          <div class="bar-list">
            ${propertySummaries
              .map((p) => {
                const rate = p.total > 0 ? Math.round((p.occupied / p.total) * 100) : 0
                const barClass = rate === 100 ? "success" : rate >= 70 ? "" : "warning"
                return `
                  <div class="bar-row">
                    <div class="bar-row-label">
                      <span>${escapeHtml(p.name)}（${p.occupied}/${p.total}戸）</span>
                      <span>入居率 ${rate}% ／ 月額 ${formatYen(p.income)}</span>
                    </div>
                    <div class="bar-track">
                      <div class="bar-fill ${barClass}" style="width:${rate}%"></div>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>
      `
          : ""
      }

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">管理物件・部屋台帳</h2>
            <p class="card-subtitle">空室状況・契約者・月額条件をまとめて管理し、1クリックで編集できます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-room">＋ 部屋・契約を追加</button>
        </div>

        <div class="filter-bar">
          <input
            type="text"
            id="prop-search"
            class="form-input"
            placeholder="物件名・号室・契約者・オーナー名で検索..."
            value="${escapeHtml(state.filters.propertyQuery)}"
          />
          <select id="prop-status-filter" class="form-select">
            <option value="all" ${st === "all" ? "selected" : ""}>すべての状態</option>
            <option value="occupied" ${st === "occupied" ? "selected" : ""}>入居中のみ</option>
            <option value="notice" ${st === "notice" ? "selected" : ""}>退去予定のみ</option>
            <option value="vacant" ${st === "vacant" ? "selected" : ""}>空室（募集中）のみ</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する部屋がありません</h3>
            <p>検索条件を変更するか、右上の「部屋・契約を追加」から新規登録してください。</p>
          </div>
        `
            : `
          <div class="record-list">
            ${filtered
              .map((r) => {
                const meta = OCCUPANCY_META[r.occupancyStatus] || OCCUPANCY_META.occupied
                const monthly = getMonthlyTotal(r)
                return `
                  <article class="record-item">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <h3 class="record-name">${escapeHtml(r.propertyName)} ${escapeHtml(r.roomNumber)}号室</h3>
                        <span class="badge ${meta.badgeClass}">${meta.label}</span>
                        <span class="badge badge-muted">${escapeHtml(r.layout || "-")}</span>
                      </div>
                      <div class="record-actions">
                        <button type="button" class="btn btn-sm" data-edit-room="${escapeHtml(r.id)}">編集</button>
                        <button type="button" class="btn btn-sm btn-danger" data-delete-room="${escapeHtml(r.id)}">削除</button>
                      </div>
                    </div>
                    <div class="record-meta">
                      <span>オーナー：<strong>${escapeHtml(r.ownerName || "-")}</strong></span>
                      <span>契約者：<strong>${escapeHtml(r.tenantName || "空室")}</strong></span>
                      <span>月額合計：<strong>${formatYen(monthly)}</strong>（賃料 ${formatYen(r.rentYen)} / 共益 ${formatYen(r.commonFeeYen)}${r.parkingFeeYen ? ` / 駐車 ${formatYen(r.parkingFeeYen)}` : ""}）</span>
                      <span>次回更新：<strong>${escapeHtml(r.renewalDate || "-")}</strong></span>
                    </div>
                    ${r.notes ? `<p class="record-notes">${escapeHtml(r.notes)}</p>` : ""}
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document.getElementById("btn-add-room").addEventListener("click", () => openRoomModal(null))
    document.getElementById("prop-search").addEventListener("input", (e) => {
      state.filters.propertyQuery = e.target.value
      renderPropertiesTab()
    })
    document.getElementById("prop-status-filter").addEventListener("change", (e) => {
      state.filters.occupancyStatus = e.target.value
      renderPropertiesTab()
    })
    panel.querySelectorAll("[data-edit-room]").forEach((btn) => {
      btn.addEventListener("click", () => openRoomModal(btn.getAttribute("data-edit-room")))
    })
    panel.querySelectorAll("[data-delete-room]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-room")
        const target = state.rooms.find((r) => r.id === id)
        if (!target) return
        if (
          !window.confirm(`${target.propertyName} ${target.roomNumber}号室を台帳から削除しますか？`)
        ) {
          return
        }
        state.rooms = state.rooms.filter((r) => r.id !== id)
        persistState()
        renderAll()
        showToast("部屋データを削除しました")
      })
    })
  }

  // Tab 2: Contracts & Renewal Alerts
  function renderContractsTab() {
    const panel = document.getElementById("tab-contracts")
    const activeRooms = state.rooms.filter((r) => r.occupancyStatus !== "vacant")

    const withDays = activeRooms
      .map((r) => ({ room: r, days: daysUntil(r.renewalDate) }))
      .sort((a, b) => {
        const da = a.days == null ? 99999 : a.days
        const db = b.days == null ? 99999 : b.days
        return da - db
      })

    const urgentCount = withDays.filter(
      (x) => x.days != null && x.days <= 30 && x.room.renewalStatus !== "completed",
    ).length
    const soonCount = withDays.filter(
      (x) => x.days != null && x.days > 30 && x.days <= 90 && x.room.renewalStatus !== "completed",
    ).length
    const pendingRenewalFee = withDays
      .filter((x) => x.days != null && x.days <= 90 && x.room.renewalStatus !== "completed")
      .reduce((sum, x) => sum + (Number(x.room.renewalFeeYen) || 0), 0)

    const filterMode = state.filters.contractFilter || "all"
    const visible = withDays.filter((x) => {
      if (filterMode === "alert90") {
        return x.days != null && x.days <= 90 && x.room.renewalStatus !== "completed"
      }
      if (filterMode === "unprocessed") {
        return x.room.renewalStatus === "unprocessed"
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働契約件数</div>
          <div class="kpi-value">${activeRooms.length}件</div>
          <div class="kpi-sub">入居中・退去予定</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">30日以内・期限超過</div>
          <div class="kpi-value ${urgentCount > 0 ? "danger" : "success"}">${urgentCount}件</div>
          <div class="kpi-sub">最優先で案内・立会い確認</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">31〜90日以内の更新</div>
          <div class="kpi-value ${soonCount > 0 ? "warning" : "primary"}">${soonCount}件</div>
          <div class="kpi-sub">更新案内書の作成対象</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">90日以内 更新料見込</div>
          <div class="kpi-value primary">${formatYen(pendingRenewalFee)}</div>
          <div class="kpi-sub">未完了案件の合計</div>
        </div>
      </div>

      ${
        urgentCount + soonCount > 0
          ? `
        <div class="alert-box ${urgentCount > 0 ? "danger" : "warning"}">
          <strong>更新時期アラート：</strong>
          90日以内に更新期限を迎える未完了契約が <strong>${urgentCount + soonCount}件</strong>（うち30日以内・超過 ${urgentCount}件）あります。更新案内書の発送と保証会社の更新手続を確認してください。
        </div>
      `
          : ""
      }

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">賃貸契約・更新スケジュール一覧</h2>
            <p class="card-subtitle">更新日が近い順に自動並び替え。ステータス切替や案内文コピーができます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-contract">＋ 新規契約を登録</button>
        </div>

        <div class="filter-bar">
          <select id="contract-filter" class="form-select">
            <option value="all" ${filterMode === "all" ? "selected" : ""}>すべての稼働契約（${withDays.length}件）</option>
            <option value="alert90" ${filterMode === "alert90" ? "selected" : ""}>90日以内の要対応のみ</option>
            <option value="unprocessed" ${filterMode === "unprocessed" ? "selected" : ""}>未対応のみ</option>
          </select>
        </div>

        ${
          visible.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する契約がありません</h3>
            <p>フィルタを「すべての稼働契約」に切り替えるか、新規契約を登録してください。</p>
          </div>
        `
            : `
          <div class="record-list">
            ${visible
              .map(({ room: r, days }) => {
                const renMeta = RENEWAL_META[r.renewalStatus] || RENEWAL_META.unprocessed
                let alertClass = ""
                let dayBadge = `<span class="badge badge-muted">更新日未設定</span>`
                if (days != null) {
                  if (days < 0) {
                    dayBadge = `<span class="badge badge-danger">${Math.abs(days)}日超過</span>`
                    if (r.renewalStatus !== "completed") alertClass = "alert-danger"
                  } else if (days <= 30) {
                    dayBadge = `<span class="badge badge-danger">残り${days}日</span>`
                    if (r.renewalStatus !== "completed") alertClass = "alert-danger"
                  } else if (days <= 90) {
                    dayBadge = `<span class="badge badge-warning">残り${days}日</span>`
                    if (r.renewalStatus !== "completed") alertClass = "alert-warning"
                  } else {
                    dayBadge = `<span class="badge badge-info">残り${days}日</span>`
                  }
                }
                return `
                  <article class="record-item ${alertClass}">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <h3 class="record-name">${escapeHtml(r.propertyName)} ${escapeHtml(r.roomNumber)}号室 ／ ${escapeHtml(r.tenantName || "契約者未設定")}</h3>
                        ${dayBadge}
                        <span class="badge ${renMeta.badgeClass}">${renMeta.label}</span>
                      </div>
                      <div class="record-actions">
                        <select class="form-select" style="width:auto;padding:5px 8px;font-size:0.8rem;" data-renewal-select="${escapeHtml(r.id)}" aria-label="更新ステータス変更">
                          <option value="unprocessed" ${r.renewalStatus === "unprocessed" ? "selected" : ""}>未対応</option>
                          <option value="notified" ${r.renewalStatus === "notified" ? "selected" : ""}>案内発送済</option>
                          <option value="completed" ${r.renewalStatus === "completed" ? "selected" : ""}>更新完了</option>
                          <option value="leaving" ${r.renewalStatus === "leaving" ? "selected" : ""}>退去手続中</option>
                        </select>
                        <button type="button" class="btn btn-sm" data-copy-renewal="${escapeHtml(r.id)}">案内文コピー</button>
                        <button type="button" class="btn btn-sm" data-edit-contract="${escapeHtml(r.id)}">編集</button>
                      </div>
                    </div>
                    <div class="record-meta">
                      <span>契約開始：<strong>${escapeHtml(r.contractStart || "-")}</strong></span>
                      <span>次回更新日：<strong>${escapeHtml(r.renewalDate || "-")}</strong></span>
                      <span>更新料：<strong>${formatYen(r.renewalFeeYen)}</strong></span>
                      <span>保証会社：<strong>${escapeHtml(r.guarantor || "-")}</strong></span>
                      <span>連絡先：<strong>${escapeHtml(r.tenantPhone || "-")}</strong></span>
                    </div>
                    ${r.notes ? `<p class="record-notes">${escapeHtml(r.notes)}</p>` : ""}
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document.getElementById("btn-add-contract").addEventListener("click", () => openRoomModal(null))
    document.getElementById("contract-filter").addEventListener("change", (e) => {
      state.filters.contractFilter = e.target.value
      renderContractsTab()
    })
    panel.querySelectorAll("[data-renewal-select]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = sel.getAttribute("data-renewal-select")
        const target = state.rooms.find((r) => r.id === id)
        if (!target) return
        target.renewalStatus = e.target.value
        target.updatedAt = getTodayIso()
        persistState()
        renderContractsTab()
        showToast("更新ステータスを変更しました")
      })
    })
    panel.querySelectorAll("[data-edit-contract]").forEach((btn) => {
      btn.addEventListener("click", () => openRoomModal(btn.getAttribute("data-edit-contract")))
    })
    panel.querySelectorAll("[data-copy-renewal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-copy-renewal")
        const r = state.rooms.find((item) => item.id === id)
        if (!r) return
        const text = [
          `${r.tenantName || "ご契約者"} 様`,
          "",
          `平素は格別のご高配を賜り厚く御礼申し上げます。`,
          `ご契約中の「${r.propertyName} ${r.roomNumber}号室」につきまして、`,
          `次回契約更新日（${r.renewalDate || "未定"}）が近づいてまいりました。`,
          `・月額賃料等合計：${formatYen(getMonthlyTotal(r))}`,
          `・更新料目安：${formatYen(r.renewalFeeYen)}`,
          `更新をご希望の場合は同封の更新合意書へご記入のうえご返送ください。`,
          `退去をご希望の場合は解約予告期限までにご連絡をお願いいたします。`,
        ].join("\n")
        copyToClipboard(text, "更新案内テンプレートをコピーしました")
      })
    })
  }

  // Tab 3: Monthly Rent Reconciliation & Arrears Check
  function renderPaymentsTab() {
    const panel = document.getElementById("tab-payments")
    const monthKey = state.selectedMonth || getCurrentMonthKey()
    const billableRooms = state.rooms.filter((r) => r.occupancyStatus !== "vacant")

    let expectedTotal = 0
    let paidTotal = 0
    let unpaidCount = 0

    const rows = billableRooms.map((r) => {
      const expected = getMonthlyTotal(r)
      const rec = getPaymentRecord(monthKey, r)
      const paid = Math.max(0, Number(rec.paidYen) || 0)
      const diff = Math.max(0, expected - paid)
      expectedTotal += expected
      paidTotal += Math.min(expected, paid)
      if (rec.status !== "paid" || diff > 0) {
        unpaidCount += 1
      }
      return { room: r, expected, rec, paid, diff }
    })

    const arrearsTotal = Math.max(0, expectedTotal - paidTotal)
    const collectionRate =
      expectedTotal > 0 ? Math.round((paidTotal / expectedTotal) * 1000) / 10 : 100

    const pFilter = state.filters.paymentStatus || "all"
    const visible = rows.filter((item) => {
      if (pFilter === "all") return true
      if (pFilter === "arrears") return item.rec.status !== "paid" || item.diff > 0
      return item.rec.status === pFilter
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">${escapeHtml(monthKey)} 請求総額</div>
          <div class="kpi-value">${formatYen(expectedTotal)}</div>
          <div class="kpi-sub">請求対象 ${billableRooms.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">入金消込済</div>
          <div class="kpi-value success">${formatYen(paidTotal)}</div>
          <div class="kpi-sub">回収率 ${collectionRate}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未入金・滞納残高</div>
          <div class="kpi-value ${arrearsTotal > 0 ? "danger" : "success"}">${formatYen(arrearsTotal)}</div>
          <div class="kpi-sub">要確認 ${unpaidCount}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">回収率バー</div>
          <div class="kpi-value primary">${collectionRate}%</div>
          <div class="bar-track" style="margin-top:6px;">
            <div class="bar-fill ${collectionRate >= 95 ? "success" : collectionRate >= 80 ? "warning" : "danger"}" style="width:${Math.min(100, collectionRate)}%"></div>
          </div>
        </div>
      </div>

      ${
        unpaidCount > 0
          ? `
        <div class="alert-box danger">
          <strong>滞納・未消込アラート：</strong>
          ${escapeHtml(monthKey)}分で未入金または一部未着の部屋が <strong>${unpaidCount}件（計 ${formatYen(arrearsTotal)}）</strong> あります。保証会社への代位弁済申請期限を過ぎないようご確認ください。
        </div>
      `
          : `
        <div class="alert-box info">
          <strong>全件消込完了：</strong>
          ${escapeHtml(monthKey)}分の家賃請求はすべて入金消込済みです。
        </div>
      `
      }

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">月次家賃 入金消込＆滞納チェック</h2>
            <p class="card-subtitle">対象月を切り替えて1クリックで満額消込、または一部入金・督促メモを管理できます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm btn-warning" id="btn-copy-arrears">未入金リストをコピー</button>
          </div>
        </div>

        <div class="filter-bar">
          <input
            type="month"
            id="pay-month-input"
            class="form-input"
            style="flex:0 1 180px;"
            value="${escapeHtml(monthKey)}"
            aria-label="対象月"
          />
          <select id="pay-status-filter" class="form-select">
            <option value="all" ${pFilter === "all" ? "selected" : ""}>すべて表示（${rows.length}件）</option>
            <option value="arrears" ${pFilter === "arrears" ? "selected" : ""}>未入金・一部入金のみ（${unpaidCount}件）</option>
            <option value="paid" ${pFilter === "paid" ? "selected" : ""}>入金済のみ</option>
          </select>
        </div>

        ${
          visible.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する請求データがありません</h3>
            <p>フィルタ条件を変更するか、物件・部屋一覧から入居中の部屋を登録してください。</p>
          </div>
        `
            : `
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>物件・号室</th>
                  <th>契約者 / 保証会社</th>
                  <th class="text-right">請求合計</th>
                  <th class="text-right">入金額</th>
                  <th class="text-right">未収残高</th>
                  <th>状態 / 確認日</th>
                  <th>メモ・操作</th>
                </tr>
              </thead>
              <tbody>
                ${visible
                  .map(({ room: r, expected, rec, paid, diff }) => {
                    const pMeta = PAYMENT_META[rec.status] || PAYMENT_META.unpaid
                    return `
                      <tr>
                        <td>
                          <strong>${escapeHtml(r.propertyName)}</strong><br />
                          <span>${escapeHtml(r.roomNumber)}号室</span>
                        </td>
                        <td>
                          <strong>${escapeHtml(r.tenantName || "-")}</strong><br />
                          <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(r.guarantor || "-")}</span>
                        </td>
                        <td class="text-right"><strong>${formatYen(expected)}</strong></td>
                        <td class="text-right">${formatYen(paid)}</td>
                        <td class="text-right" style="color:${diff > 0 ? "var(--danger)" : "var(--success)"};font-weight:700;">
                          ${formatYen(diff)}
                        </td>
                        <td>
                          <span class="badge ${pMeta.badgeClass}">${pMeta.label}</span><br />
                          <span style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(rec.paidDate || "未確認")}</span>
                        </td>
                        <td>
                          ${
                            rec.memo
                              ? `<div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:6px;max-width:220px;word-break:break-word;">${escapeHtml(rec.memo)}</div>`
                              : ""
                          }
                          <div class="btn-row">
                            ${
                              rec.status !== "paid"
                                ? `<button type="button" class="btn btn-sm btn-success" data-quick-pay="${escapeHtml(r.id)}">満額消込</button>`
                                : `<button type="button" class="btn btn-sm" data-quick-unpay="${escapeHtml(r.id)}">未入金に戻す</button>`
                            }
                            <button type="button" class="btn btn-sm" data-edit-pay="${escapeHtml(r.id)}">詳細・メモ</button>
                          </div>
                        </td>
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

    document.getElementById("pay-month-input").addEventListener("change", (e) => {
      if (!e.target.value) return
      state.selectedMonth = e.target.value
      persistState()
      renderPaymentsTab()
    })
    document.getElementById("pay-status-filter").addEventListener("change", (e) => {
      state.filters.paymentStatus = e.target.value
      renderPaymentsTab()
    })

    document.getElementById("btn-copy-arrears").addEventListener("click", () => {
      const arrearsRows = rows.filter((x) => x.rec.status !== "paid" || x.diff > 0)
      if (arrearsRows.length === 0) {
        showToast("未入金・滞納はありません")
        return
      }
      const lines = [
        `【${monthKey} 家賃未入金・滞納チェック一覧】（${arrearsRows.length}件 / 合計 ${formatYen(arrearsTotal)}）`,
        ...arrearsRows.map(
          (x) =>
            `・${x.room.propertyName} ${x.room.roomNumber}号室 / ${x.room.tenantName} / 未収 ${formatYen(x.diff)}（保証：${x.room.guarantor || "なし"} / TEL：${x.room.tenantPhone || "-"}）`,
        ),
      ]
      copyToClipboard(lines.join("\n"), "未入金リストをクリップボードへコピーしました")
    })

    panel.querySelectorAll("[data-quick-pay]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-quick-pay")
        const r = state.rooms.find((item) => item.id === id)
        if (!r) return
        const prev = getPaymentRecord(monthKey, r)
        setPaymentRecord(monthKey, id, {
          status: "paid",
          paidYen: getMonthlyTotal(r),
          paidDate: getTodayIso(),
          memo: prev.memo || "満額入金消込済",
        })
        persistState()
        renderPaymentsTab()
        showToast(`${r.propertyName} ${r.roomNumber}号室を満額消込しました`)
      })
    })

    panel.querySelectorAll("[data-quick-unpay]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-quick-unpay")
        const r = state.rooms.find((item) => item.id === id)
        if (!r) return
        const prev = getPaymentRecord(monthKey, r)
        setPaymentRecord(monthKey, id, {
          status: "unpaid",
          paidYen: 0,
          paidDate: "",
          memo: prev.memo,
        })
        persistState()
        renderPaymentsTab()
        showToast(`${r.propertyName} ${r.roomNumber}号室を未入金に戻しました`)
      })
    })

    panel.querySelectorAll("[data-edit-pay]").forEach((btn) => {
      btn.addEventListener("click", () => openPaymentModal(btn.getAttribute("data-edit-pay")))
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
            物件・契約台帳や当月の家賃入金消込一覧を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-rooms-csv">物件・契約CSVを出力</button>
            <button type="button" class="btn btn-sm" id="btn-export-payments-csv">家賃消込CSVを出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            物件・契約台帳と月別入金消込データをまとめてJSON形式で保存・復元できます。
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
            日本の不動産管理会社向けサンプル6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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

    document.getElementById("btn-export-rooms-csv").addEventListener("click", () => {
      const headers = [
        "ID",
        "物件名",
        "号室",
        "所在地",
        "間取り",
        "オーナー名",
        "入居ステータス",
        "契約者名",
        "電話番号",
        "保証会社",
        "月額賃料",
        "共益費",
        "駐車場代",
        "月額合計",
        "契約開始日",
        "次回更新日",
        "更新料",
        "更新ステータス",
        "メモ",
      ]
      const rows = state.rooms.map((r) => [
        r.id,
        r.propertyName,
        r.roomNumber,
        r.address,
        r.layout,
        r.ownerName,
        (OCCUPANCY_META[r.occupancyStatus] && OCCUPANCY_META[r.occupancyStatus].label) ||
          r.occupancyStatus,
        r.tenantName,
        r.tenantPhone,
        r.guarantor,
        r.rentYen,
        r.commonFeeYen,
        r.parkingFeeYen,
        getMonthlyTotal(r),
        r.contractStart,
        r.renewalDate,
        r.renewalFeeYen,
        (RENEWAL_META[r.renewalStatus] && RENEWAL_META[r.renewalStatus].label) || r.renewalStatus,
        r.notes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`redocs-daitai-rooms-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("物件・契約CSVをダウンロードしました")
    })

    document.getElementById("btn-export-payments-csv").addEventListener("click", () => {
      const monthKey = state.selectedMonth || getCurrentMonthKey()
      const headers = [
        "対象月",
        "物件名",
        "号室",
        "契約者名",
        "保証会社",
        "請求合計",
        "入金額",
        "未収残高",
        "入金ステータス",
        "入金確認日",
        "メモ",
      ]
      const rows = state.rooms
        .filter((r) => r.occupancyStatus !== "vacant")
        .map((r) => {
          const expected = getMonthlyTotal(r)
          const rec = getPaymentRecord(monthKey, r)
          const paid = Math.max(0, Number(rec.paidYen) || 0)
          return [
            monthKey,
            r.propertyName,
            r.roomNumber,
            r.tenantName,
            r.guarantor,
            expected,
            paid,
            Math.max(0, expected - paid),
            (PAYMENT_META[rec.status] && PAYMENT_META[rec.status].label) || rec.status,
            rec.paidDate,
            rec.memo,
          ]
        })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      downloadFile(`redocs-daitai-payments-${monthKey}.csv`, csv, "text/csv;charset=utf-8")
      showToast(`${monthKey}分の家賃消込CSVをダウンロードしました`)
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(
        `redocs-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.rooms)) {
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
      if (!window.confirm("現在の物件・契約・入金データをサンプル6件で上書き復元しますか？")) {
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
          "登録されている全物件・契約・入金データを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.rooms = []
      state.paymentsByMonth = {}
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
    if (tabName === "properties") renderPropertiesTab()
    if (tabName === "contracts") renderContractsTab()
    if (tabName === "payments") renderPaymentsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderPropertiesTab()
    renderContractsTab()
    renderPaymentsTab()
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
