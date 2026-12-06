;(() => {
  "use strict"

  const STORAGE_KEY = "selecttype_daitai_board_v1"
  const IDB_NAME = "selecttype_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "selecttype-board-data.json"

  const STATUS_LABELS = {
    pending: "仮予約",
    confirmed: "確定済",
    done: "完了",
    cancelled: "キャンセル",
  }

  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))

  let state = {
    version: 1,
    slots: [],
    resources: [],
    bookings: [],
  }

  let editingBookingId = null
  let editingSlotId = null
  let editingResourceId = null

  const filters = {
    keyword: "",
    slotId: "all",
    status: "all",
    type: "all",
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
      slots: [
        {
          id: "SL-001",
          name: "業務DX・AI導入 個別相談（45分）",
          type: "個別相談",
          capacity: 1,
          price: 0,
        },
        {
          id: "SL-002",
          name: "モデルハウス完成見学会（各回3組）",
          type: "見学・来店",
          capacity: 6,
          price: 0,
        },
        {
          id: "SL-003",
          name: "中小企業向け 補助金活用セミナー",
          type: "セミナー・イベント",
          capacity: 20,
          price: 3300,
        },
        {
          id: "SL-004",
          name: "撮影スタジオA（2時間パック）",
          type: "施設・スタジオ",
          capacity: 8,
          price: 13200,
        },
      ],
      resources: [
        { id: "RS-001", name: "Zoom第1ルーム（担当：森田）", note: "法人オンライン相談用" },
        { id: "RS-002", name: "名東モデルハウス（担当：林）", note: "駐車場3台・キッズスペース有" },
        {
          id: "RS-003",
          name: "栄セミナールームB（担当：岡本）",
          note: "プロジェクター・Wi-Fi完備",
        },
        { id: "RS-004", name: "スタジオA（担当：青木）", note: "白ホリ・LEDライト2灯付" },
      ],
      bookings: [
        {
          id: "BK-001",
          date: offsetDays(1),
          time: "10:00",
          slotId: "SL-001",
          resourceId: "RS-001",
          customer: "高橋 誠",
          company: "株式会社みらい工務店",
          contact: "takahashi@mirai-koumuten.example / 052-555-0112",
          people: 2,
          status: "confirmed",
          channel: "公式サイト予約フォーム",
          memo: "事前アンケート：紙の工程表と予約台帳を自社アプリ化したい。役員1名同席予定。",
        },
        {
          id: "BK-002",
          date: offsetDays(2),
          time: "13:30",
          slotId: "SL-002",
          resourceId: "RS-002",
          customer: "西村 沙織",
          company: "個人（ご家族来店）",
          contact: "nishimura@example.jp / 090-4411-2233",
          people: 3,
          status: "confirmed",
          channel: "Instagram広告LP",
          memo: "事前アンケート：来年秋頃の着工を検討中。土地探しと資金計画も相談希望。",
        },
        {
          id: "BK-003",
          date: offsetDays(3),
          time: "14:00",
          slotId: "SL-003",
          resourceId: "RS-003",
          customer: "中川 浩二",
          company: "中部精密部品株式会社",
          contact: "nakagawa@chubu-seimitsu.example / 0565-22-8901",
          people: 2,
          status: "pending",
          channel: "メールマガジン",
          memo: "請求書払い希望のため経理確認中。確認完了後に確定メール送付予定。",
        },
        {
          id: "BK-004",
          date: offsetDays(4),
          time: "11:00",
          slotId: "SL-004",
          resourceId: "RS-004",
          customer: "白石 奈緒",
          company: "合同会社ルミナス企画",
          contact: "shiraishi@luminous-plan.example / 080-7788-9900",
          people: 4,
          status: "confirmed",
          channel: "リピート電話予約",
          memo: "EC用アパレル秋物撮影。ハンガーラック2台とスチームアイロン貸出希望。",
        },
        {
          id: "BK-005",
          date: offsetDays(-1),
          time: "15:00",
          slotId: "SL-001",
          resourceId: "RS-001",
          customer: "石田 健一",
          company: "あおい税理士法人",
          contact: "ishida@aoi-tax.example / 052-888-3410",
          people: 1,
          status: "done",
          channel: "紹介リンク",
          memo: "相談完了。確定申告期の顧問先面談予約フォームを来月までに導入予定。",
        },
        {
          id: "BK-006",
          date: offsetDays(5),
          time: "16:30",
          slotId: "SL-003",
          resourceId: "RS-003",
          customer: "小川 裕子",
          company: "株式会社リーフ・キッチン",
          contact: "ogawa@leaf-kitchen.example / 070-3322-1199",
          people: 1,
          status: "cancelled",
          channel: "公式サイト予約フォーム",
          memo: "店舗シフト調整のため日程変更希望。次回開催日程を後日案内予定。",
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
    const slots = Array.isArray(raw?.slots)
      ? raw.slots
          .filter((s) => s && typeof s.name === "string" && s.name.trim())
          .map((s, idx) => ({
            id:
              typeof s.id === "string" && s.id.trim()
                ? s.id.trim()
                : `SL-${String(idx + 1).padStart(3, "0")}`,
            name: s.name.trim(),
            type: typeof s.type === "string" && s.type.trim() ? s.type.trim() : "個別相談",
            capacity: Math.max(1, Number(s.capacity) || 1),
            price: Math.max(0, Number(s.price) || 0),
          }))
      : []

    const resources = Array.isArray(raw?.resources)
      ? raw.resources
          .filter((r) => r && typeof r.name === "string" && r.name.trim())
          .map((r, idx) => ({
            id:
              typeof r.id === "string" && r.id.trim()
                ? r.id.trim()
                : `RS-${String(idx + 1).padStart(3, "0")}`,
            name: r.name.trim(),
            note: typeof r.note === "string" ? r.note.trim() : "",
          }))
      : []

    const bookings = Array.isArray(raw?.bookings)
      ? raw.bookings
          .filter((b) => b && typeof b.customer === "string" && b.customer.trim())
          .map((b, idx) => ({
            id:
              typeof b.id === "string" && b.id.trim()
                ? b.id.trim()
                : `BK-${String(idx + 1).padStart(3, "0")}`,
            date: typeof b.date === "string" && b.date ? b.date : offsetDays(0),
            time: typeof b.time === "string" && b.time ? b.time : "10:00",
            slotId: typeof b.slotId === "string" ? b.slotId.trim() : "",
            resourceId: typeof b.resourceId === "string" ? b.resourceId.trim() : "",
            customer: b.customer.trim(),
            company: typeof b.company === "string" ? b.company.trim() : "",
            contact: typeof b.contact === "string" ? b.contact.trim() : "",
            people: Math.max(1, Number(b.people) || 1),
            status: VALID_STATUSES.has(b.status) ? b.status : "confirmed",
            channel: typeof b.channel === "string" ? b.channel.trim() : "",
            memo: typeof b.memo === "string" ? b.memo : "",
          }))
      : []

    return { version: 1, slots, resources, bookings }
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

  function getSlotById(id) {
    return state.slots.find((s) => s.id === id)
  }

  function getResourceById(id) {
    return state.resources.find((r) => r.id === id)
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
    const filterSlot = document.getElementById("filter-slot")
    const fSlot = document.getElementById("f-slot")
    const fResource = document.getElementById("f-resource")

    const prevFSlot = fSlot.value
    const prevFResource = fResource.value

    filterSlot.innerHTML =
      `<option value="all">すべての予約枠</option>` +
      state.slots
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
    filterSlot.value = state.slots.some((s) => s.id === filters.slotId) ? filters.slotId : "all"

    if (state.slots.length === 0) {
      fSlot.innerHTML = `<option value="">（先にタブ3で予約枠を登録してください）</option>`
    } else {
      fSlot.innerHTML = state.slots
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（定員${s.capacity}名 / ${s.price > 0 ? `¥${s.price.toLocaleString()}` : "無料"}）</option>`,
        )
        .join("")
      if (prevFSlot && state.slots.some((s) => s.id === prevFSlot)) {
        fSlot.value = prevFSlot
      }
    }

    fResource.innerHTML =
      `<option value="">未割り当て</option>` +
      state.resources
        .map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}</option>`)
        .join("")
    if (prevFResource && state.resources.some((r) => r.id === prevFResource)) {
      fResource.value = prevFResource
    }
  }

  function renderTypeChips() {
    const container = document.getElementById("type-chips")
    const types = Array.from(new Set(state.slots.map((s) => s.type).filter(Boolean)))
    const chips = [
      `<button type="button" class="chip-btn ${filters.type === "all" ? "active" : ""}" data-type="all">すべて</button>`,
      ...types.map(
        (t) =>
          `<button type="button" class="chip-btn ${filters.type === t ? "active" : ""}" data-type="${escapeHtml(t)}">${escapeHtml(t)}</button>`,
      ),
    ]
    container.innerHTML = chips.join("")
  }

  function renderKpis() {
    const total = state.bookings.length
    const confirmed = state.bookings.filter((b) => b.status === "confirmed").length
    const pending = state.bookings.filter((b) => b.status === "pending").length
    const done = state.bookings.filter((b) => b.status === "done").length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-confirmed").textContent = `${confirmed}件`
    document.getElementById("kpi-pending").textContent = `${pending}件`
    document.getElementById("kpi-done").textContent = `${done}件`
  }

  function renderBookingList() {
    const kw = filters.keyword.trim().toLowerCase()
    const filtered = state.bookings
      .filter((b) => {
        const slot = getSlotById(b.slotId)
        const res = getResourceById(b.resourceId)
        if (filters.slotId !== "all" && b.slotId !== filters.slotId) return false
        if (filters.status !== "all" && b.status !== filters.status) return false
        if (filters.type !== "all" && (!slot || slot.type !== filters.type)) return false
        if (kw) {
          const hay = [
            b.id,
            b.customer,
            b.company,
            b.contact,
            b.channel,
            b.memo,
            slot ? slot.name : "",
            slot ? slot.type : "",
            res ? res.name : "",
          ]
            .join(" ")
            .toLowerCase()
          if (!hay.includes(kw)) return false
        }
        return true
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))

    document.getElementById("list-count-text").textContent =
      `${filtered.length}件を表示中（全${state.bookings.length}件）`

    const listEl = document.getElementById("booking-list")
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state">条件に一致する予約データがありません。検索条件を緩めるか「＋ 新規予約を登録」から追加してください。</div>`
      return
    }

    listEl.innerHTML = filtered
      .map((b) => {
        const slot = getSlotById(b.slotId)
        const res = getResourceById(b.resourceId)
        const slotName = slot ? slot.name : "未設定の予約枠"
        const slotType = slot ? slot.type : "—"
        const feeText =
          slot && slot.price > 0 ? `¥${(slot.price * b.people).toLocaleString()}` : "無料"
        const statusLabel = STATUS_LABELS[b.status] || b.status

        return `<article class="record-card status-${escapeHtml(b.status)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(b.id)} ｜ ${escapeHtml(b.date)} ${escapeHtml(b.time)}</div>
              <h3 class="record-title">${escapeHtml(b.customer)}${b.company ? `（${escapeHtml(b.company)}）` : ""}</h3>
              <div class="record-sub">${escapeHtml(slotName)}</div>
            </div>
            <div class="record-badges">
              <span class="badge badge-status-${escapeHtml(b.status)}">${escapeHtml(statusLabel)}</span>
              <span class="badge badge-accent">${escapeHtml(slotType)}</span>
              <span class="badge badge-neutral">${b.people}名 / ${escapeHtml(feeText)}</span>
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">担当・会場</span>
              <span class="meta-value">${escapeHtml(res ? res.name : "未割り当て")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">連絡先</span>
              <span class="meta-value">${escapeHtml(b.contact || "—")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">流入経路</span>
              <span class="meta-value">${escapeHtml(b.channel || "—")}</span>
            </div>
          </div>

          ${b.memo ? `<div class="record-memo">${escapeHtml(b.memo)}</div>` : ""}

          <div class="record-footer">
            <div class="btn-row">
              ${b.status === "pending" ? `<button type="button" class="btn btn-primary btn-sm" data-action="confirm" data-id="${escapeHtml(b.id)}">確定済にする</button>` : ""}
              ${b.status === "confirmed" ? `<button type="button" class="btn btn-secondary btn-sm" data-action="done" data-id="${escapeHtml(b.id)}">参加・来店完了</button>` : ""}
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(b.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(b.id)}">削除</button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasterLists() {
    const slotList = document.getElementById("slot-master-list")
    if (state.slots.length === 0) {
      slotList.innerHTML = `<div class="empty-state compact">予約枠がまだ登録されていません。</div>`
    } else {
      slotList.innerHTML = state.slots
        .map(
          (s) => `<div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(s.name)}</span>
              <span class="master-desc">${escapeHtml(s.type)} ／ 定員${s.capacity}名 ／ ${s.price > 0 ? `¥${s.price.toLocaleString()}` : "無料"}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-slot-edit="${escapeHtml(s.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-slot-del="${escapeHtml(s.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }

    const resList = document.getElementById("resource-master-list")
    if (state.resources.length === 0) {
      resList.innerHTML = `<div class="empty-state compact">担当・会場リソースがまだ登録されていません。</div>`
    } else {
      resList.innerHTML = state.resources
        .map(
          (r) => `<div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(r.name)}</span>
              <span class="master-desc">${escapeHtml(r.note || "メモなし")}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-res-edit="${escapeHtml(r.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-res-del="${escapeHtml(r.id)}">削除</button>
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
    document.getElementById("f-date").value = offsetDays(1)
    document.getElementById("f-time").value = "10:00"
    document.getElementById("f-people").value = "1"
    document.getElementById("f-status").value = "confirmed"
    document.getElementById("form-heading").textContent = "新規予約・顧客の登録"
    document.getElementById("btn-form-submit").textContent = "予約を保存する"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function startEditBooking(id) {
    const b = state.bookings.find((item) => item.id === id)
    if (!b) return
    editingBookingId = b.id
    document.getElementById("f-id").value = b.id
    document.getElementById("f-date").value = b.date
    document.getElementById("f-time").value = b.time
    document.getElementById("f-slot").value = b.slotId
    document.getElementById("f-resource").value = b.resourceId || ""
    document.getElementById("f-customer").value = b.customer
    document.getElementById("f-company").value = b.company || ""
    document.getElementById("f-contact").value = b.contact || ""
    document.getElementById("f-people").value = String(b.people)
    document.getElementById("f-status").value = b.status
    document.getElementById("f-channel").value = b.channel || ""
    document.getElementById("f-memo").value = b.memo || ""
    document.getElementById("form-heading").textContent = `予約を編集（${b.id}）`
    document.getElementById("btn-form-submit").textContent = "変更を上書き保存"
    document.getElementById("form-edit-banner-text").textContent =
      `編集中: ${b.customer}（${b.date} ${b.time}）`
    document.getElementById("form-edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  function resetSlotForm() {
    editingSlotId = null
    document.getElementById("slot-form").reset()
    document.getElementById("ms-id").value = ""
    document.getElementById("ms-capacity").value = "1"
    document.getElementById("ms-price").value = "0"
    document.getElementById("btn-ms-submit").textContent = "予約枠を追加"
    document.getElementById("btn-ms-cancel").classList.add("hidden")
  }

  function resetResourceForm() {
    editingResourceId = null
    document.getElementById("resource-form").reset()
    document.getElementById("mr-id").value = ""
    document.getElementById("btn-mr-submit").textContent = "リソースを追加"
    document.getElementById("btn-mr-cancel").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetBookingForm()
    resetSlotForm()
    resetResourceForm()
  }

  function renderAll() {
    renderSelectOptions()
    renderTypeChips()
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
      "予約ID",
      "予約日",
      "開始時刻",
      "予約枠",
      "種別",
      "担当・会場",
      "申込者名",
      "会社・団体名",
      "連絡先",
      "人数",
      "ステータス",
      "流入経路",
      "アンケート・メモ",
    ]
    const rows = state.bookings.map((b) => {
      const slot = getSlotById(b.slotId)
      const res = getResourceById(b.resourceId)
      return [
        b.id,
        b.date,
        b.time,
        slot ? slot.name : "",
        slot ? slot.type : "",
        res ? res.name : "",
        b.customer,
        b.company,
        b.contact,
        b.people,
        STATUS_LABELS[b.status] || b.status,
        b.channel,
        b.memo,
      ]
        .map(csvCell)
        .join(",")
    })
    const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n")
    downloadFile(`selecttype-bookings-${formatDate(new Date())}.csv`, csv, "text/csv;charset=utf-8")
    showToast("CSVファイルをダウンロードしました")
  }

  function exportJson() {
    downloadFile(
      `selecttype-backup-${formatDate(new Date())}.json`,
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
    document.getElementById("filter-slot").addEventListener("change", (e) => {
      filters.slotId = e.target.value
      renderBookingList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderBookingList()
    })
    document.getElementById("type-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-type]")
      if (!btn) return
      filters.type = btn.dataset.type
      renderTypeChips()
      renderBookingList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.keyword = ""
      filters.slotId = "all"
      filters.status = "all"
      filters.type = "all"
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-slot").value = "all"
      document.getElementById("filter-status").value = "all"
      renderTypeChips()
      renderBookingList()
    })

    document.getElementById("booking-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const target = state.bookings.find((b) => b.id === id)
      if (!target) return

      if (action === "confirm") {
        target.status = "confirmed"
        await saveState()
        renderKpis()
        renderBookingList()
        showToast(`${target.customer}様の予約を確定済にしました`)
      } else if (action === "done") {
        target.status = "done"
        await saveState()
        renderKpis()
        renderBookingList()
        showToast(`${target.customer}様の予約を完了にしました`)
      } else if (action === "edit") {
        startEditBooking(id)
      } else if (action === "delete") {
        if (!window.confirm(`${target.customer}様の予約（${target.id}）を削除しますか？`)) return
        state.bookings = state.bookings.filter((b) => b.id !== id)
        await saveState()
        renderKpis()
        renderBookingList()
        showToast("予約を削除しました")
      }
    })

    document.getElementById("btn-cancel-edit").addEventListener("click", resetBookingForm)
    document.getElementById("btn-form-clear").addEventListener("click", resetBookingForm)

    document.getElementById("booking-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const customer = document.getElementById("f-customer").value.trim()
      const date = document.getElementById("f-date").value
      const time = document.getElementById("f-time").value
      const slotId = document.getElementById("f-slot").value

      if (!customer || !date || !time || !slotId) {
        showToast("必須項目（予約日・開始時刻・予約枠・お名前）を入力してください")
        return
      }

      const record = {
        id: editingBookingId || generateId("BK", state.bookings),
        date,
        time,
        slotId,
        resourceId: document.getElementById("f-resource").value,
        customer,
        company: document.getElementById("f-company").value.trim(),
        contact: document.getElementById("f-contact").value.trim(),
        people: Math.max(1, Number(document.getElementById("f-people").value) || 1),
        status: document.getElementById("f-status").value,
        channel: document.getElementById("f-channel").value.trim(),
        memo: document.getElementById("f-memo").value.trim(),
      }

      if (editingBookingId) {
        state.bookings = state.bookings.map((b) => (b.id === editingBookingId ? record : b))
        showToast("予約内容を更新しました")
      } else {
        state.bookings.unshift(record)
        showToast("新規予約を登録しました")
      }

      await saveState()
      resetBookingForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("slot-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("ms-name").value.trim()
      if (!name) {
        showToast("予約枠名を入力してください")
        return
      }
      const item = {
        id: editingSlotId || generateId("SL", state.slots),
        name,
        type: document.getElementById("ms-type").value,
        capacity: Math.max(1, Number(document.getElementById("ms-capacity").value) || 1),
        price: Math.max(0, Number(document.getElementById("ms-price").value) || 0),
      }
      if (editingSlotId) {
        state.slots = state.slots.map((s) => (s.id === editingSlotId ? item : s))
        showToast("予約枠を更新しました")
      } else {
        state.slots.push(item)
        showToast("予約枠を追加しました")
      }
      await saveState()
      resetSlotForm()
      renderAll()
    })

    document.getElementById("btn-ms-cancel").addEventListener("click", resetSlotForm)

    document.getElementById("slot-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-slot-edit]")
      const delBtn = e.target.closest("[data-slot-del]")
      if (editBtn) {
        const s = getSlotById(editBtn.dataset.slotEdit)
        if (!s) return
        editingSlotId = s.id
        document.getElementById("ms-id").value = s.id
        document.getElementById("ms-name").value = s.name
        document.getElementById("ms-type").value = s.type
        document.getElementById("ms-capacity").value = String(s.capacity)
        document.getElementById("ms-price").value = String(s.price)
        document.getElementById("btn-ms-submit").textContent = "予約枠を更新"
        document.getElementById("btn-ms-cancel").classList.remove("hidden")
      } else if (delBtn) {
        const id = delBtn.dataset.slotDel
        if (state.slots.length <= 1) {
          showToast("予約枠は最低1件残してください")
          return
        }
        if (!window.confirm("この予約枠を削除しますか？")) return
        state.slots = state.slots.filter((s) => s.id !== id)
        await saveState()
        resetSlotForm()
        renderAll()
        showToast("予約枠を削除しました")
      }
    })

    document.getElementById("resource-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("mr-name").value.trim()
      if (!name) {
        showToast("担当・会場名を入力してください")
        return
      }
      const item = {
        id: editingResourceId || generateId("RS", state.resources),
        name,
        note: document.getElementById("mr-note").value.trim(),
      }
      if (editingResourceId) {
        state.resources = state.resources.map((r) => (r.id === editingResourceId ? item : r))
        showToast("リソースを更新しました")
      } else {
        state.resources.push(item)
        showToast("リソースを追加しました")
      }
      await saveState()
      resetResourceForm()
      renderAll()
    })

    document.getElementById("btn-mr-cancel").addEventListener("click", resetResourceForm)

    document.getElementById("resource-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-res-edit]")
      const delBtn = e.target.closest("[data-res-del]")
      if (editBtn) {
        const r = getResourceById(editBtn.dataset.resEdit)
        if (!r) return
        editingResourceId = r.id
        document.getElementById("mr-id").value = r.id
        document.getElementById("mr-name").value = r.name
        document.getElementById("mr-note").value = r.note || ""
        document.getElementById("btn-mr-submit").textContent = "リソースを更新"
        document.getElementById("btn-mr-cancel").classList.remove("hidden")
      } else if (delBtn) {
        const id = delBtn.dataset.resDel
        if (!window.confirm("この担当・会場リソースを削除しますか？")) return
        state.resources = state.resources.filter((r) => r.id !== id)
        await saveState()
        resetResourceForm()
        renderAll()
        showToast("リソースを削除しました")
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
          "すべての予約データを0件に初期化しますか？（予約枠・リソース設定は残ります）",
        )
      ) {
        return
      }
      state.bookings = []
      resetBookingForm()
      await saveState()
      renderAll()
      showToast("予約データを0件に初期化しました")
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
