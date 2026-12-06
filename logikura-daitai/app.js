;(() => {
  "use strict"

  const STORAGE_KEY = "logikura_daitai_board_v1"
  const IDB_NAME = "logikura_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "logikura-board-data.json"

  const AUDIT_LABELS = {
    checked: "棚卸済",
    unchecked: "棚卸未確認",
    diff: "差異あり（要調査）",
  }

  const VALID_AUDITS = new Set(Object.keys(AUDIT_LABELS))

  let state = {
    version: 1,
    warehouses: [],
    suppliers: [],
    items: [],
  }

  let editingItemId = null
  let editingWarehouseId = null
  let editingSupplierId = null

  const filters = {
    keyword: "",
    warehouseId: "all",
    alert: "all",
    category: "all",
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
      warehouses: [
        { id: "WH-001", name: "名古屋港 第1物流倉庫", note: "EC出荷メイン・常温保管" },
        { id: "WH-002", name: "栄フラッグシップ店舗バックヤード", note: "店頭補充・店舗受取用" },
        { id: "WH-003", name: "春日井 第2資材センター", note: "段ボール・梱包資材・大型品" },
      ],
      suppliers: [
        { id: "SP-001", name: "株式会社あいちコスメ製造", note: "OEM生産 / リードタイム10営業日" },
        { id: "SP-002", name: "尾張テキスタイル商事株式会社", note: "アパレル卸 / 最小ロット20枚" },
        { id: "SP-003", name: "株式会社東海パッケージ", note: "段ボール・緩衝材 / 中2営業日納品" },
        { id: "SP-004", name: "三河ロースタリー合同会社", note: "焙煎豆 / 毎週火・金出荷" },
      ],
      items: [
        {
          id: "INV-001",
          sku: "SKN-LTN-200",
          name: "ボタニカル保湿ローション 200ml",
          category: "スキンケア",
          warehouseId: "WH-001",
          rack: "A-01-2",
          supplierId: "SP-001",
          stock: 42,
          reorder: 20,
          shipOrder: 8,
          unitCost: 1150,
          auditStatus: "checked",
          auditDate: offsetDays(-2),
          memo: "定期便出荷分8本を引当済。ロット2610を先入れ先出しで出荷すること。",
        },
        {
          id: "INV-002",
          sku: "APP-TSH-BLK-L",
          name: "ヘビーウェイト無地Tシャツ（ブラック / L）",
          category: "アパレル",
          warehouseId: "WH-001",
          rack: "B-04-1",
          supplierId: "SP-002",
          stock: 9,
          reorder: 15,
          shipOrder: 4,
          unitCost: 980,
          auditStatus: "checked",
          auditDate: offsetDays(-5),
          memo: "発注点割れ！本日中に尾張テキスタイル商事へ50枚追加発注予定。",
        },
        {
          id: "INV-003",
          sku: "COF-BLD-250",
          name: "自社焙煎ハウスブレンド豆 250g",
          category: "食品・飲料",
          warehouseId: "WH-002",
          rack: "S-02-1",
          supplierId: "SP-004",
          stock: 26,
          reorder: 12,
          shipOrder: 5,
          unitCost: 620,
          auditStatus: "unchecked",
          auditDate: offsetDays(-14),
          memo: "週末の店頭イベント用に5袋取り置き中。賞味期限ラベル貼付を確認。",
        },
        {
          id: "INV-004",
          sku: "PKG-BOX-60",
          name: "宅配60サイズ 無地段ボール（20枚束）",
          category: "梱包資材",
          warehouseId: "WH-003",
          rack: "C-01-1",
          supplierId: "SP-003",
          stock: 7,
          reorder: 10,
          shipOrder: 0,
          unitCost: 1480,
          auditStatus: "checked",
          auditDate: offsetDays(-1),
          memo: "月末セール前で消費増。発注点割れのため20束手配済み（明日午前着予定）。",
        },
        {
          id: "INV-005",
          sku: "SKN-SRM-030",
          name: "高濃度ビタミンC美容液 30ml",
          category: "スキンケア",
          warehouseId: "WH-001",
          rack: "A-02-4",
          supplierId: "SP-001",
          stock: 31,
          reorder: 15,
          shipOrder: 6,
          unitCost: 1680,
          auditStatus: "diff",
          auditDate: offsetDays(-3),
          memo: "前回棚卸しで帳簿と実棚に-1本の差異あり。破損・サンプル払出履歴を確認中。",
        },
        {
          id: "INV-006",
          sku: "APP-TOT-NAT",
          name: "キャンバストートバッグ（ナチュラル）",
          category: "アパレル",
          warehouseId: "WH-002",
          rack: "S-05-2",
          supplierId: "SP-002",
          stock: 54,
          reorder: 20,
          shipOrder: 3,
          unitCost: 540,
          auditStatus: "checked",
          auditDate: offsetDays(-4),
          memo: "ノベルティ兼用。EC出荷指示3点は本日15時のヤマト便で発送予定。",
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
    const warehouses = Array.isArray(raw?.warehouses)
      ? raw.warehouses
          .filter((w) => w && typeof w.name === "string" && w.name.trim())
          .map((w, idx) => ({
            id:
              typeof w.id === "string" && w.id.trim()
                ? w.id.trim()
                : `WH-${String(idx + 1).padStart(3, "0")}`,
            name: w.name.trim(),
            note: typeof w.note === "string" ? w.note.trim() : "",
          }))
      : []

    const suppliers = Array.isArray(raw?.suppliers)
      ? raw.suppliers
          .filter((s) => s && typeof s.name === "string" && s.name.trim())
          .map((s, idx) => ({
            id:
              typeof s.id === "string" && s.id.trim()
                ? s.id.trim()
                : `SP-${String(idx + 1).padStart(3, "0")}`,
            name: s.name.trim(),
            note: typeof s.note === "string" ? s.note.trim() : "",
          }))
      : []

    const items = Array.isArray(raw?.items)
      ? raw.items
          .filter((i) => i && typeof i.name === "string" && i.name.trim())
          .map((i, idx) => ({
            id:
              typeof i.id === "string" && i.id.trim()
                ? i.id.trim()
                : `INV-${String(idx + 1).padStart(3, "0")}`,
            sku:
              typeof i.sku === "string" && i.sku.trim()
                ? i.sku.trim()
                : `SKU-${String(idx + 1).padStart(3, "0")}`,
            name: i.name.trim(),
            category: typeof i.category === "string" ? i.category.trim() : "",
            warehouseId: typeof i.warehouseId === "string" ? i.warehouseId.trim() : "",
            rack: typeof i.rack === "string" ? i.rack.trim() : "",
            supplierId: typeof i.supplierId === "string" ? i.supplierId.trim() : "",
            stock: Math.max(0, Number(i.stock) || 0),
            reorder: Math.max(0, Number(i.reorder) || 0),
            shipOrder: Math.max(0, Number(i.shipOrder) || 0),
            unitCost: Math.max(0, Number(i.unitCost) || 0),
            auditStatus: VALID_AUDITS.has(i.auditStatus) ? i.auditStatus : "unchecked",
            auditDate: typeof i.auditDate === "string" ? i.auditDate : "",
            memo: typeof i.memo === "string" ? i.memo : "",
          }))
      : []

    return { version: 1, warehouses, suppliers, items }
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

  function getWarehouseById(id) {
    return state.warehouses.find((w) => w.id === id)
  }

  function getSupplierById(id) {
    return state.suppliers.find((s) => s.id === id)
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
    const filterWh = document.getElementById("filter-warehouse")
    const fWh = document.getElementById("f-warehouse")
    const fSup = document.getElementById("f-supplier")

    const prevWh = fWh.value
    const prevSup = fSup.value

    filterWh.innerHTML =
      `<option value="all">すべての倉庫・拠点</option>` +
      state.warehouses
        .map((w) => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.name)}</option>`)
        .join("")
    filterWh.value = state.warehouses.some((w) => w.id === filters.warehouseId)
      ? filters.warehouseId
      : "all"

    if (state.warehouses.length === 0) {
      fWh.innerHTML = `<option value="">（先にタブ3で倉庫を登録してください）</option>`
    } else {
      fWh.innerHTML = state.warehouses
        .map((w) => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.name)}</option>`)
        .join("")
      if (prevWh && state.warehouses.some((w) => w.id === prevWh)) {
        fWh.value = prevWh
      }
    }

    fSup.innerHTML =
      `<option value="">未指定</option>` +
      state.suppliers
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
    if (prevSup && state.suppliers.some((s) => s.id === prevSup)) {
      fSup.value = prevSup
    }
  }

  function renderCategoryChips() {
    const container = document.getElementById("category-chips")
    const categories = Array.from(new Set(state.items.map((i) => i.category).filter(Boolean)))
    const chips = [
      `<button type="button" class="chip-btn ${filters.category === "all" ? "active" : ""}" data-category="all">すべてのカテゴリ</button>`,
      ...categories.map(
        (cat) =>
          `<button type="button" class="chip-btn ${filters.category === cat ? "active" : ""}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`,
      ),
    ]
    container.innerHTML = chips.join("")
  }

  function renderKpis() {
    const skuCount = state.items.length
    const totalStock = state.items.reduce((sum, i) => sum + Number(i.stock || 0), 0)
    const alertCount = state.items.filter((i) => Number(i.stock) <= Number(i.reorder)).length
    const pendingShip = state.items.reduce((sum, i) => sum + Number(i.shipOrder || 0), 0)

    document.getElementById("kpi-sku").textContent = `${skuCount}件`
    document.getElementById("kpi-stock").textContent = `${totalStock.toLocaleString()}点`
    document.getElementById("kpi-alert").textContent = `${alertCount}件`
    document.getElementById("kpi-pending-ship").textContent = `${pendingShip.toLocaleString()}点`
  }

  function auditBadgeClass(status) {
    if (status === "checked") return "badge-success"
    if (status === "diff") return "badge-warning"
    return "badge-neutral"
  }

  function renderItemList() {
    const kw = filters.keyword.trim().toLowerCase()
    const filtered = state.items.filter((i) => {
      if (filters.warehouseId !== "all" && i.warehouseId !== filters.warehouseId) return false
      if (filters.category !== "all" && i.category !== filters.category) return false
      if (filters.alert === "low" && Number(i.stock) > Number(i.reorder)) return false
      if (filters.alert === "shipping" && Number(i.shipOrder) <= 0) return false
      if (filters.alert === "unchecked" && i.auditStatus === "checked") return false
      if (kw) {
        const wh = getWarehouseById(i.warehouseId)
        const sup = getSupplierById(i.supplierId)
        const hay = [
          i.id,
          i.sku,
          i.name,
          i.category,
          i.rack,
          i.memo,
          wh ? wh.name : "",
          sup ? sup.name : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    document.getElementById("list-count-text").textContent =
      `${filtered.length}件を表示中（全${state.items.length}SKU）`

    const listEl = document.getElementById("item-list")
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state">条件に一致する在庫SKUがありません。条件をクリアするか「＋ 新規SKUを登録」から追加してください。</div>`
      return
    }

    listEl.innerHTML = filtered
      .map((i) => {
        const wh = getWarehouseById(i.warehouseId)
        const sup = getSupplierById(i.supplierId)
        const isLow = Number(i.stock) <= Number(i.reorder)
        const cardClass = isLow ? "is-low" : i.auditStatus === "diff" ? "is-diff" : ""
        const stockValue = Number(i.stock) * Number(i.unitCost || 0)

        return `<article class="record-card ${cardClass}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(i.sku)} ｜ 棚番: ${escapeHtml(i.rack || "未設定")}</div>
              <h3 class="record-title">${escapeHtml(i.name)}</h3>
              <div class="record-sub">${escapeHtml(wh ? wh.name : "未設定倉庫")}${i.category ? ` ／ ${escapeHtml(i.category)}` : ""}</div>
            </div>
            <div class="record-badges">
              <span class="badge ${isLow ? "badge-danger" : "badge-primary"}">在庫 ${i.stock} 点（発注点 ${i.reorder}）</span>
              ${i.shipOrder > 0 ? `<span class="badge badge-warning">出荷指示 ${i.shipOrder} 点</span>` : ""}
              <span class="badge ${auditBadgeClass(i.auditStatus)}">${escapeHtml(AUDIT_LABELS[i.auditStatus] || i.auditStatus)}</span>
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">仕入先</span>
              <span class="meta-value">${escapeHtml(sup ? sup.name : "未指定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">在庫評価額（単価）</span>
              <span class="meta-value">¥${stockValue.toLocaleString()}（@¥${Number(i.unitCost || 0).toLocaleString()}）</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">最終棚卸日</span>
              <span class="meta-value">${escapeHtml(i.auditDate || "未実施")}</span>
            </div>
          </div>

          ${i.memo ? `<div class="record-memo">${escapeHtml(i.memo)}</div>` : ""}

          <div class="record-footer">
            <div class="btn-row">
              <button type="button" class="btn btn-primary btn-sm" data-action="in" data-id="${escapeHtml(i.id)}">＋1 入荷</button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="out" data-id="${escapeHtml(i.id)}">−1 出荷</button>
              ${i.shipOrder > 0 ? `<button type="button" class="btn btn-warning btn-sm" data-action="ship-all" data-id="${escapeHtml(i.id)}">出荷指示(${i.shipOrder})を完了</button>` : ""}
              ${i.auditStatus !== "checked" ? `<button type="button" class="btn btn-sm" data-action="audit-ok" data-id="${escapeHtml(i.id)}">棚卸確定</button>` : ""}
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(i.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(i.id)}">削除</button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasterLists() {
    const whList = document.getElementById("warehouse-master-list")
    if (state.warehouses.length === 0) {
      whList.innerHTML = `<div class="empty-state compact">倉庫がまだ登録されていません。</div>`
    } else {
      whList.innerHTML = state.warehouses
        .map(
          (w) => `<div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(w.name)}</span>
              <span class="master-desc">${escapeHtml(w.note || "備考なし")}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-wh-edit="${escapeHtml(w.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-wh-del="${escapeHtml(w.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }

    const supList = document.getElementById("supplier-master-list")
    if (state.suppliers.length === 0) {
      supList.innerHTML = `<div class="empty-state compact">仕入先がまだ登録されていません。</div>`
    } else {
      supList.innerHTML = state.suppliers
        .map(
          (s) => `<div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(s.name)}</span>
              <span class="master-desc">${escapeHtml(s.note || "備考なし")}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-sup-edit="${escapeHtml(s.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-sup-del="${escapeHtml(s.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }
  }

  function resetItemForm() {
    editingItemId = null
    document.getElementById("item-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-stock").value = "20"
    document.getElementById("f-reorder").value = "10"
    document.getElementById("f-ship-order").value = "0"
    document.getElementById("f-unit-cost").value = "1200"
    document.getElementById("f-audit-status").value = "checked"
    document.getElementById("f-audit-date").value = offsetDays(0)
    document.getElementById("form-heading").textContent = "新規SKU在庫・入出荷情報の登録"
    document.getElementById("btn-form-submit").textContent = "SKU在庫を保存する"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function startEditItem(id) {
    const i = state.items.find((item) => item.id === id)
    if (!i) return
    editingItemId = i.id
    document.getElementById("f-id").value = i.id
    document.getElementById("f-sku").value = i.sku
    document.getElementById("f-name").value = i.name
    document.getElementById("f-category").value = i.category || ""
    document.getElementById("f-warehouse").value = i.warehouseId
    document.getElementById("f-rack").value = i.rack || ""
    document.getElementById("f-supplier").value = i.supplierId || ""
    document.getElementById("f-stock").value = String(i.stock)
    document.getElementById("f-reorder").value = String(i.reorder)
    document.getElementById("f-ship-order").value = String(i.shipOrder)
    document.getElementById("f-unit-cost").value = String(i.unitCost)
    document.getElementById("f-audit-status").value = i.auditStatus
    document.getElementById("f-audit-date").value = i.auditDate || ""
    document.getElementById("f-memo").value = i.memo || ""
    document.getElementById("form-heading").textContent = `SKU在庫を編集（${i.sku}）`
    document.getElementById("btn-form-submit").textContent = "変更を上書き保存"
    document.getElementById("form-edit-banner-text").textContent = `編集中: ${i.sku} ${i.name}`
    document.getElementById("form-edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  function resetWarehouseForm() {
    editingWarehouseId = null
    document.getElementById("warehouse-form").reset()
    document.getElementById("mw-id").value = ""
    document.getElementById("btn-mw-submit").textContent = "倉庫を追加"
    document.getElementById("btn-mw-cancel").classList.add("hidden")
  }

  function resetSupplierForm() {
    editingSupplierId = null
    document.getElementById("supplier-form").reset()
    document.getElementById("ms-id").value = ""
    document.getElementById("btn-ms-submit").textContent = "仕入先を追加"
    document.getElementById("btn-ms-cancel").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetItemForm()
    resetWarehouseForm()
    resetSupplierForm()
  }

  function renderAll() {
    renderSelectOptions()
    renderCategoryChips()
    renderKpis()
    renderItemList()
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
      "ID",
      "SKU",
      "商品名",
      "カテゴリ",
      "保管倉庫",
      "棚番",
      "仕入先",
      "現在在庫数",
      "発注点",
      "出荷指示数",
      "原価単価",
      "在庫評価額",
      "棚卸ステータス",
      "最終棚卸日",
      "メモ",
    ]
    const rows = state.items.map((i) => {
      const wh = getWarehouseById(i.warehouseId)
      const sup = getSupplierById(i.supplierId)
      return [
        i.id,
        i.sku,
        i.name,
        i.category,
        wh ? wh.name : "",
        i.rack,
        sup ? sup.name : "",
        i.stock,
        i.reorder,
        i.shipOrder,
        i.unitCost,
        Number(i.stock) * Number(i.unitCost || 0),
        AUDIT_LABELS[i.auditStatus] || i.auditStatus,
        i.auditDate,
        i.memo,
      ]
        .map(csvCell)
        .join(",")
    })
    const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n")
    downloadFile(`logikura-inventory-${formatDate(new Date())}.csv`, csv, "text/csv;charset=utf-8")
    showToast("CSVファイルをダウンロードしました")
  }

  function exportJson() {
    downloadFile(
      `logikura-backup-${formatDate(new Date())}.json`,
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
      resetItemForm()
      switchTab("form")
    })
    document.getElementById("btn-list-new").addEventListener("click", () => {
      resetItemForm()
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
      renderItemList()
    })
    document.getElementById("filter-warehouse").addEventListener("change", (e) => {
      filters.warehouseId = e.target.value
      renderItemList()
    })
    document.getElementById("filter-alert").addEventListener("change", (e) => {
      filters.alert = e.target.value
      renderItemList()
    })
    document.getElementById("category-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-category]")
      if (!btn) return
      filters.category = btn.dataset.category
      renderCategoryChips()
      renderItemList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.keyword = ""
      filters.warehouseId = "all"
      filters.alert = "all"
      filters.category = "all"
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-warehouse").value = "all"
      document.getElementById("filter-alert").value = "all"
      renderCategoryChips()
      renderItemList()
    })

    document.getElementById("item-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const target = state.items.find((i) => i.id === id)
      if (!target) return

      if (action === "in") {
        target.stock = Number(target.stock) + 1
        await saveState()
        renderKpis()
        renderItemList()
        showToast(`${target.sku} を +1 入荷しました（現在 ${target.stock} 点）`)
      } else if (action === "out") {
        if (Number(target.stock) <= 0) {
          showToast("在庫数が0点のため出荷できません")
          return
        }
        target.stock = Math.max(0, Number(target.stock) - 1)
        await saveState()
        renderKpis()
        renderItemList()
        showToast(`${target.sku} を -1 出荷しました（現在 ${target.stock} 点）`)
      } else if (action === "ship-all") {
        const qty = Number(target.shipOrder)
        if (qty <= 0) return
        if (Number(target.stock) < qty) {
          showToast(`在庫数（${target.stock}点）が出荷指示数（${qty}点）より不足しています`)
          return
        }
        target.stock = Number(target.stock) - qty
        target.shipOrder = 0
        await saveState()
        renderKpis()
        renderItemList()
        showToast(`${target.sku} の出荷指示 ${qty} 点を完了しました`)
      } else if (action === "audit-ok") {
        target.auditStatus = "checked"
        target.auditDate = offsetDays(0)
        await saveState()
        renderKpis()
        renderItemList()
        showToast(`${target.sku} の棚卸しを確定しました`)
      } else if (action === "edit") {
        startEditItem(id)
      } else if (action === "delete") {
        if (!window.confirm(`${target.sku}（${target.name}）を削除しますか？`)) return
        state.items = state.items.filter((i) => i.id !== id)
        await saveState()
        renderCategoryChips()
        renderKpis()
        renderItemList()
        showToast("SKU在庫を削除しました")
      }
    })

    document.getElementById("btn-cancel-edit").addEventListener("click", resetItemForm)
    document.getElementById("btn-form-clear").addEventListener("click", resetItemForm)

    document.getElementById("item-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const sku = document.getElementById("f-sku").value.trim()
      const name = document.getElementById("f-name").value.trim()
      const warehouseId = document.getElementById("f-warehouse").value

      if (!sku || !name || !warehouseId) {
        showToast("必須項目（SKU・商品名・保管倉庫）を入力してください")
        return
      }

      const record = {
        id: editingItemId || generateId("INV", state.items),
        sku,
        name,
        category: document.getElementById("f-category").value.trim(),
        warehouseId,
        rack: document.getElementById("f-rack").value.trim(),
        supplierId: document.getElementById("f-supplier").value,
        stock: Math.max(0, Number(document.getElementById("f-stock").value) || 0),
        reorder: Math.max(0, Number(document.getElementById("f-reorder").value) || 0),
        shipOrder: Math.max(0, Number(document.getElementById("f-ship-order").value) || 0),
        unitCost: Math.max(0, Number(document.getElementById("f-unit-cost").value) || 0),
        auditStatus: document.getElementById("f-audit-status").value,
        auditDate: document.getElementById("f-audit-date").value,
        memo: document.getElementById("f-memo").value.trim(),
      }

      if (editingItemId) {
        state.items = state.items.map((i) => (i.id === editingItemId ? record : i))
        showToast("SKU在庫情報を更新しました")
      } else {
        state.items.unshift(record)
        showToast("新規SKU在庫を登録しました")
      }

      await saveState()
      resetItemForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("warehouse-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("mw-name").value.trim()
      if (!name) {
        showToast("倉庫・拠点名を入力してください")
        return
      }
      const item = {
        id: editingWarehouseId || generateId("WH", state.warehouses),
        name,
        note: document.getElementById("mw-note").value.trim(),
      }
      if (editingWarehouseId) {
        state.warehouses = state.warehouses.map((w) => (w.id === editingWarehouseId ? item : w))
        showToast("倉庫情報を更新しました")
      } else {
        state.warehouses.push(item)
        showToast("倉庫を追加しました")
      }
      await saveState()
      resetWarehouseForm()
      renderAll()
    })

    document.getElementById("btn-mw-cancel").addEventListener("click", resetWarehouseForm)

    document.getElementById("warehouse-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-wh-edit]")
      const delBtn = e.target.closest("[data-wh-del]")
      if (editBtn) {
        const w = getWarehouseById(editBtn.dataset.whEdit)
        if (!w) return
        editingWarehouseId = w.id
        document.getElementById("mw-id").value = w.id
        document.getElementById("mw-name").value = w.name
        document.getElementById("mw-note").value = w.note || ""
        document.getElementById("btn-mw-submit").textContent = "倉庫を更新"
        document.getElementById("btn-mw-cancel").classList.remove("hidden")
      } else if (delBtn) {
        const id = delBtn.dataset.whDel
        if (state.warehouses.length <= 1) {
          showToast("倉庫は最低1拠点残してください")
          return
        }
        if (!window.confirm("この倉庫を削除しますか？")) return
        state.warehouses = state.warehouses.filter((w) => w.id !== id)
        await saveState()
        resetWarehouseForm()
        renderAll()
        showToast("倉庫を削除しました")
      }
    })

    document.getElementById("supplier-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("ms-name").value.trim()
      if (!name) {
        showToast("仕入先名を入力してください")
        return
      }
      const item = {
        id: editingSupplierId || generateId("SP", state.suppliers),
        name,
        note: document.getElementById("ms-note").value.trim(),
      }
      if (editingSupplierId) {
        state.suppliers = state.suppliers.map((s) => (s.id === editingSupplierId ? item : s))
        showToast("仕入先を更新しました")
      } else {
        state.suppliers.push(item)
        showToast("仕入先を追加しました")
      }
      await saveState()
      resetSupplierForm()
      renderAll()
    })

    document.getElementById("btn-ms-cancel").addEventListener("click", resetSupplierForm)

    document.getElementById("supplier-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-sup-edit]")
      const delBtn = e.target.closest("[data-sup-del]")
      if (editBtn) {
        const s = getSupplierById(editBtn.dataset.supEdit)
        if (!s) return
        editingSupplierId = s.id
        document.getElementById("ms-id").value = s.id
        document.getElementById("ms-name").value = s.name
        document.getElementById("ms-note").value = s.note || ""
        document.getElementById("btn-ms-submit").textContent = "仕入先を更新"
        document.getElementById("btn-ms-cancel").classList.remove("hidden")
      } else if (delBtn) {
        const id = delBtn.dataset.supDel
        if (!window.confirm("この仕入先を削除しますか？")) return
        state.suppliers = state.suppliers.filter((s) => s.id !== id)
        await saveState()
        resetSupplierForm()
        renderAll()
        showToast("仕入先を削除しました")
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
          if (!Array.isArray(parsed.items)) {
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
          "すべてのSKU在庫データを0件に初期化しますか？（倉庫・仕入先設定は残ります）",
        )
      ) {
        return
      }
      state.items = []
      resetItemForm()
      await saveState()
      renderAll()
      showToast("SKU在庫データを0件に初期化しました")
    })
  }

  function init() {
    loadLocalState()
    bindEvents()
    resetItemForm()
    renderAll()
    restoreSavedFolderHandle()
  }

  init()
})()
