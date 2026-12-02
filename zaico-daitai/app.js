;(() => {
  "use strict"

  const STORAGE_KEY = "zaico_daitai_demo_v1"
  const IDB_NAME = "zaico_daitai_fs_handles_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const DATA_FILENAME = "zaico-daitai-data.json"
  const ALLOWED_UNITS = ["個", "箱", "本", "袋"]

  const nowIso = () => new Date().toISOString()

  function createSeedState() {
    const timestamp = nowIso()
    return {
      version: 1,
      updatedAt: timestamp,
      locations: [
        {
          id: "loc-1",
          name: "第1倉庫 A棚",
          description: "主力商品・回転率の高い梱包資材エリア",
        },
        {
          id: "loc-2",
          name: "第2倉庫 B棚",
          description: "予備在庫・電子部品・季節品保管エリア",
        },
        {
          id: "loc-3",
          name: "事務所バックヤード",
          description: "消耗品・発送用ラベル・事務備品",
        },
      ],
      suppliers: [
        {
          id: "sup-1",
          name: "株式会社ヤマト資材商事",
          leadTime: "2〜3営業日",
          contactMemo: "担当：高橋 / メール発注（午前締切）",
        },
        {
          id: "sup-2",
          name: "東京オフィスサプライ株式会社",
          leadTime: "翌営業日",
          contactMemo: "Web発注ポータル（15時締切・当日出荷）",
        },
        {
          id: "sup-3",
          name: "東海パーツ工業株式会社",
          leadTime: "5〜7営業日",
          contactMemo: "担当：鈴木 / ロット発注時は事前確認要",
        },
      ],
      items: [
        {
          id: "item-1",
          sku: "SKU-1001",
          name: "ダンボール箱 60サイズ（宅配用）",
          category: "梱包資材",
          locationId: "loc-1",
          stock: 18,
          unit: "箱",
          reorderPoint: 30,
          unitPrice: 85,
          supplierId: "sup-1",
          note: "EC発送の主力サイズ。月末前に残数確認必須。",
          updatedAt: timestamp,
        },
        {
          id: "item-2",
          sku: "SKU-1002",
          name: "緩衝材プチプチ ロール（1200mm×42m）",
          category: "梱包資材",
          locationId: "loc-1",
          stock: 14,
          unit: "本",
          reorderPoint: 5,
          unitPrice: 1680,
          supplierId: "sup-1",
          note: "割れ物商品の梱包に使用。",
          updatedAt: timestamp,
        },
        {
          id: "item-3",
          sku: "SKU-2001",
          name: "サーマル送り状ラベルロール（1000枚巻）",
          category: "消耗品",
          locationId: "loc-3",
          stock: 3,
          unit: "本",
          reorderPoint: 6,
          unitPrice: 1250,
          supplierId: "sup-2",
          note: "配送ラベルプリンタ専用。欠品すると出荷停止。",
          updatedAt: timestamp,
        },
        {
          id: "item-4",
          sku: "SKU-2002",
          name: "クラフト粘着テープ 50mm×50m",
          category: "消耗品",
          locationId: "loc-3",
          stock: 45,
          unit: "個",
          reorderPoint: 15,
          unitPrice: 210,
          supplierId: "sup-2",
          note: "1ケース50巻単位で発注すると割安。",
          updatedAt: timestamp,
        },
        {
          id: "item-5",
          sku: "SKU-3001",
          name: "USB-C 充電ケーブル 1.5m（同梱用）",
          category: "電子部品",
          locationId: "loc-2",
          stock: 120,
          unit: "本",
          reorderPoint: 40,
          unitPrice: 380,
          supplierId: "sup-3",
          note: "検品済みロット。保証交換用も兼ねる。",
          updatedAt: timestamp,
        },
        {
          id: "item-6",
          sku: "SKU-3002",
          name: "チャック付きポリ袋 A5サイズ（100枚入）",
          category: "梱包資材",
          locationId: "loc-2",
          stock: 22,
          unit: "袋",
          reorderPoint: 10,
          unitPrice: 490,
          supplierId: "sup-1",
          note: "小物パーツの仕分け・防水梱包用。",
          updatedAt: timestamp,
        },
      ],
    }
  }

  let state = loadState()
  let activeTab = "list"
  let editingItemId = null
  let editingLocationId = null
  let editingSupplierId = null
  let filters = {
    keyword: "",
    category: "",
    locationId: "",
    alert: "all",
  }

  let fsDirHandle = null
  let fsConnected = false
  let toastTimer = null

  const els = {
    storageBar: document.getElementById("storage-bar"),
    storageStatusText: document.getElementById("storage-status-text"),
    barPickFolderBtn: document.getElementById("bar-pick-folder-btn"),
    barReconnectBtn: document.getElementById("bar-reconnect-btn"),
    barSaveNowBtn: document.getElementById("bar-save-now-btn"),
    headerNewItemBtn: document.getElementById("header-new-item-btn"),
    tabBtns: Array.from(document.querySelectorAll(".tab-btn")),
    tabPanels: Array.from(document.querySelectorAll(".tab-panel")),

    // KPI
    kpiItemCount: document.getElementById("kpi-item-count"),
    kpiTotalStock: document.getElementById("kpi-total-stock"),
    kpiAlertCount: document.getElementById("kpi-alert-count"),
    kpiTotalValue: document.getElementById("kpi-total-value"),

    // Filters & List
    filterKeyword: document.getElementById("filter-keyword"),
    filterCategory: document.getElementById("filter-category"),
    filterLocation: document.getElementById("filter-location"),
    filterAlert: document.getElementById("filter-alert"),
    filterResetBtn: document.getElementById("filter-reset-btn"),
    alertChips: document.getElementById("alert-chips"),
    listSummaryBar: document.getElementById("list-summary-bar"),
    inventoryList: document.getElementById("inventory-list"),

    // Item Form
    itemFormTitle: document.getElementById("item-form-title"),
    itemEditBanner: document.getElementById("item-edit-banner"),
    itemEditBannerText: document.getElementById("item-edit-banner-text"),
    itemCancelEditBtn: document.getElementById("item-cancel-edit-btn"),
    itemForm: document.getElementById("item-form"),
    itemId: document.getElementById("item-id"),
    itemSku: document.getElementById("item-sku"),
    itemName: document.getElementById("item-name"),
    itemCategory: document.getElementById("item-category"),
    itemLocation: document.getElementById("item-location"),
    itemStock: document.getElementById("item-stock"),
    itemUnit: document.getElementById("item-unit"),
    itemReorderPoint: document.getElementById("item-reorder-point"),
    itemUnitPrice: document.getElementById("item-unit-price"),
    itemSupplier: document.getElementById("item-supplier"),
    itemNote: document.getElementById("item-note"),
    itemSubmitBtn: document.getElementById("item-submit-btn"),
    itemResetBtn: document.getElementById("item-reset-btn"),

    // Master: Location
    locationMasterList: document.getElementById("location-master-list"),
    locationEditBanner: document.getElementById("location-edit-banner"),
    locationEditBannerText: document.getElementById("location-edit-banner-text"),
    locationCancelEditBtn: document.getElementById("location-cancel-edit-btn"),
    locationForm: document.getElementById("location-form"),
    locationId: document.getElementById("location-id"),
    locationName: document.getElementById("location-name"),
    locationDesc: document.getElementById("location-desc"),
    locationSubmitBtn: document.getElementById("location-submit-btn"),
    locationResetBtn: document.getElementById("location-reset-btn"),

    // Master: Supplier
    supplierMasterList: document.getElementById("supplier-master-list"),
    supplierEditBanner: document.getElementById("supplier-edit-banner"),
    supplierEditBannerText: document.getElementById("supplier-edit-banner-text"),
    supplierCancelEditBtn: document.getElementById("supplier-cancel-edit-btn"),
    supplierForm: document.getElementById("supplier-form"),
    supplierId: document.getElementById("supplier-id"),
    supplierName: document.getElementById("supplier-name"),
    supplierLeadtime: document.getElementById("supplier-leadtime"),
    supplierContact: document.getElementById("supplier-contact"),
    supplierSubmitBtn: document.getElementById("supplier-submit-btn"),
    supplierResetBtn: document.getElementById("supplier-reset-btn"),

    // Data tab
    fsDetailStatus: document.getElementById("fs-detail-status"),
    dataPickFolderBtn: document.getElementById("data-pick-folder-btn"),
    dataReconnectFolderBtn: document.getElementById("data-reconnect-folder-btn"),
    dataSaveNowBtn: document.getElementById("data-save-now-btn"),
    dataDisconnectFolderBtn: document.getElementById("data-disconnect-folder-btn"),
    exportCsvBtn: document.getElementById("export-csv-btn"),
    exportJsonBtn: document.getElementById("export-json-btn"),
    importJsonInput: document.getElementById("import-json-input"),
    reseedSampleBtn: document.getElementById("reseed-sample-btn"),
    resetAllBtn: document.getElementById("reset-all-btn"),

    toast: document.getElementById("toast"),
  }

  function generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    const num = Number(amount) || 0
    return `¥${Math.round(num).toLocaleString("ja-JP")}`
  }

  function formatNumber(num) {
    return (Number(num) || 0).toLocaleString("ja-JP")
  }

  function isAlertItem(item) {
    return Number(item.stock) <= Number(item.reorderPoint)
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== "object") return createSeedState()
    const locations = Array.isArray(raw.locations)
      ? raw.locations
          .filter((loc) => loc && typeof loc.name === "string" && loc.name.trim())
          .map((loc) => ({
            id: typeof loc.id === "string" && loc.id ? loc.id : generateId("loc"),
            name: loc.name.trim(),
            description: typeof loc.description === "string" ? loc.description.trim() : "",
          }))
      : []

    const suppliers = Array.isArray(raw.suppliers)
      ? raw.suppliers
          .filter((sup) => sup && typeof sup.name === "string" && sup.name.trim())
          .map((sup) => ({
            id: typeof sup.id === "string" && sup.id ? sup.id : generateId("sup"),
            name: sup.name.trim(),
            leadTime: typeof sup.leadTime === "string" ? sup.leadTime.trim() : "",
            contactMemo: typeof sup.contactMemo === "string" ? sup.contactMemo.trim() : "",
          }))
      : []

    const validLocationIds = new Set(locations.map((l) => l.id))
    const validSupplierIds = new Set(suppliers.map((s) => s.id))

    const items = Array.isArray(raw.items)
      ? raw.items
          .filter((item) => item && typeof item.name === "string" && item.name.trim())
          .map((item) => ({
            id: typeof item.id === "string" && item.id ? item.id : generateId("item"),
            sku: typeof item.sku === "string" && item.sku.trim() ? item.sku.trim() : "SKU-UNKNOWN",
            name: item.name.trim(),
            category: typeof item.category === "string" ? item.category.trim() : "",
            locationId: validLocationIds.has(item.locationId) ? item.locationId : "",
            stock: Math.max(0, Math.floor(Number(item.stock) || 0)),
            unit: ALLOWED_UNITS.includes(item.unit) ? item.unit : "個",
            reorderPoint: Math.max(0, Math.floor(Number(item.reorderPoint) || 0)),
            unitPrice: Math.max(0, Math.floor(Number(item.unitPrice) || 0)),
            supplierId: validSupplierIds.has(item.supplierId) ? item.supplierId : "",
            note: typeof item.note === "string" ? item.note.trim() : "",
            updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : nowIso(),
          }))
      : []

    return {
      version: 1,
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : nowIso(),
      locations,
      suppliers,
      items,
    }
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) return createSeedState()
      return sanitizeState(JSON.parse(saved))
    } catch {
      return createSeedState()
    }
  }

  async function persistState(options = {}) {
    state.updatedAt = nowIso()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザの保存容量が上限に達しました。JSONバックアップをお試しください。")
    }
    if (fsDirHandle && fsConnected && !options.skipFs) {
      try {
        await writeToFsFolder(fsDirHandle, state)
      } catch {
        fsConnected = false
        updateStorageUi()
        showToast("ローカルフォルダへの自動保存に失敗しました。再接続をお試しください。")
      }
    }
  }

  function showToast(message) {
    els.toast.textContent = message
    els.toast.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden")
    }, 3200)
  }

  // IndexedDB helpers for FileSystemDirectoryHandle persistence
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

  async function saveDirHandleToDb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors gracefully
    }
  }

  async function loadDirHandleFromDb() {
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

  async function clearDirHandleFromDb() {
    try {
      const db = await openHandleDb()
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

  async function writeToFsFolder(dirHandle, data) {
    const fileHandle = await dirHandle.getFileHandle(DATA_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(data, null, 2))
    await writable.close()
  }

  async function readFromFsFolder(dirHandle) {
    try {
      const fileHandle = await dirHandle.getFileHandle(DATA_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      if (!text.trim()) return null
      return sanitizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  function supportsFsAccess() {
    return typeof window.showDirectoryPicker === "function"
  }

  function updateStorageUi() {
    const supported = supportsFsAccess()
    els.storageBar.classList.remove("is-connected", "is-reconnect")

    if (!supported) {
      els.storageStatusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（フォルダ連携はPC版Chrome/Edge対応）"
      els.barPickFolderBtn.classList.add("hidden")
      els.barReconnectBtn.classList.add("hidden")
      els.barSaveNowBtn.classList.add("hidden")
      els.dataPickFolderBtn.classList.add("hidden")
      els.dataReconnectFolderBtn.classList.add("hidden")
      els.dataSaveNowBtn.classList.add("hidden")
      els.dataDisconnectFolderBtn.classList.add("hidden")
      els.fsDetailStatus.textContent =
        "現在のブラウザは File System Access API に非対応のため、localStorage へ自動保存しています。JSONバックアップで別端末へ移行できます。"
      return
    }

    if (fsDirHandle && fsConnected) {
      els.storageBar.classList.add("is-connected")
      const folderName = fsDirHandle.name || "選択済みフォルダ"
      els.storageStatusText.textContent = `保存先：ローカルフォルダ「${folderName}」(${DATA_FILENAME}) へ自動保存中`
      els.barPickFolderBtn.classList.remove("hidden")
      els.barReconnectBtn.classList.add("hidden")
      els.barSaveNowBtn.classList.remove("hidden")
      els.dataPickFolderBtn.classList.remove("hidden")
      els.dataReconnectFolderBtn.classList.add("hidden")
      els.dataSaveNowBtn.classList.remove("hidden")
      els.dataDisconnectFolderBtn.classList.remove("hidden")
      els.fsDetailStatus.textContent = `接続中：ローカルフォルダ「${folderName}」内の ${DATA_FILENAME} へ更新のたびに自動保存しています。`
    } else if (fsDirHandle && !fsConnected) {
      els.storageBar.classList.add("is-reconnect")
      const folderName = fsDirHandle.name || "前回のフォルダ"
      els.storageStatusText.textContent = `保存先：前回のフォルダ「${folderName}」は再許可待ち（現在はlocalStorageに保存中）`
      els.barPickFolderBtn.classList.remove("hidden")
      els.barReconnectBtn.classList.remove("hidden")
      els.barSaveNowBtn.classList.add("hidden")
      els.dataPickFolderBtn.classList.remove("hidden")
      els.dataReconnectFolderBtn.classList.remove("hidden")
      els.dataSaveNowBtn.classList.add("hidden")
      els.dataDisconnectFolderBtn.classList.remove("hidden")
      els.fsDetailStatus.textContent = `前回の保存先フォルダ「${folderName}」が記憶されています。「フォルダへ再接続」を押すと自動保存を再開できます。`
    } else {
      els.storageStatusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（フォルダ選択でローカルファイル自動保存が可能）"
      els.barPickFolderBtn.classList.remove("hidden")
      els.barReconnectBtn.classList.add("hidden")
      els.barSaveNowBtn.classList.add("hidden")
      els.dataPickFolderBtn.classList.remove("hidden")
      els.dataReconnectFolderBtn.classList.add("hidden")
      els.dataSaveNowBtn.classList.add("hidden")
      els.dataDisconnectFolderBtn.classList.add("hidden")
      els.fsDetailStatus.textContent =
        "Chrome / Edge の File System Access API を使うと、指定フォルダ内の JSON ファイルへ自動保存できます。未接続時は localStorage へ自動保存されます。"
    }
  }

  async function initFileSystemHandle() {
    if (!supportsFsAccess()) {
      updateStorageUi()
      return
    }
    const savedHandle = await loadDirHandleFromDb()
    if (savedHandle) {
      fsDirHandle = savedHandle
      try {
        const perm = await savedHandle.queryPermission({ mode: "readwrite" })
        if (perm === "granted") {
          fsConnected = true
          const fileData = await readFromFsFolder(savedHandle)
          if (fileData) {
            state = fileData
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } else {
          fsConnected = false
        }
      } catch {
        fsConnected = false
      }
    }
    updateStorageUi()
  }

  async function handlePickFolder() {
    if (!supportsFsAccess()) {
      showToast("このブラウザはフォルダ自動保存に対応していません。")
      return
    }
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsDirHandle = dirHandle
      fsConnected = true
      await saveDirHandleToDb(dirHandle)

      const existing = await readFromFsFolder(dirHandle)
      if (existing) {
        const useFile = window.confirm(
          `選択したフォルダに既存の ${DATA_FILENAME} が見つかりました。\nフォルダ内のデータを読み込みますか？（キャンセルすると現在の画面データで上書き保存します）`,
        )
        if (useFile) {
          state = existing
          resetAllEditStates()
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
          renderAll()
          updateStorageUi()
          showToast("フォルダ内のデータを読み込み、自動保存を接続しました。")
          return
        }
      }
      await writeToFsFolder(dirHandle, state)
      updateStorageUi()
      showToast(`フォルダ「${dirHandle.name}」への自動保存を開始しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択をキャンセルまたは失敗しました。")
    }
  }

  async function handleReconnectFolder() {
    if (!fsDirHandle) return
    try {
      const perm = await fsDirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        await writeToFsFolder(fsDirHandle, state)
        updateStorageUi()
        showToast(`フォルダ「${fsDirHandle.name}」へ再接続しました。`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました。もう一度フォルダを選択してください。")
    }
  }

  async function handleSaveNowToFolder() {
    if (!fsDirHandle || !fsConnected) return
    try {
      await writeToFsFolder(fsDirHandle, state)
      showToast(`${DATA_FILENAME} へ最新データを保存しました。`)
    } catch {
      fsConnected = false
      updateStorageUi()
      showToast("ファイル保存に失敗しました。フォルダへ再接続してください。")
    }
  }

  async function handleDisconnectFolder() {
    const ok = window.confirm(
      "ローカルフォルダとの自動保存連携を解除しますか？（フォルダ内のファイル自体は削除されません）",
    )
    if (!ok) return
    fsDirHandle = null
    fsConnected = false
    await clearDirHandleFromDb()
    updateStorageUi()
    showToast("フォルダ連携を解除しました（localStorage保存を継続します）。")
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    els.tabBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    els.tabPanels.forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Lookups
  function getLocationById(id) {
    return state.locations.find((loc) => loc.id === id) || null
  }

  function getSupplierById(id) {
    return state.suppliers.find((sup) => sup.id === id) || null
  }

  function resetAllEditStates() {
    resetItemForm()
    resetLocationForm()
    resetSupplierForm()
  }

  // Rendering: KPI
  function renderKpis() {
    const itemCount = state.items.length
    const totalStock = state.items.reduce((sum, item) => sum + (Number(item.stock) || 0), 0)
    const alertCount = state.items.filter((item) => isAlertItem(item)).length
    const totalValue = state.items.reduce(
      (sum, item) => sum + (Number(item.stock) || 0) * (Number(item.unitPrice) || 0),
      0,
    )

    els.kpiItemCount.textContent = `${formatNumber(itemCount)} 件`
    els.kpiTotalStock.textContent = `${formatNumber(totalStock)} 点`
    els.kpiAlertCount.textContent = `${formatNumber(alertCount)} 件`
    els.kpiAlertCount.classList.toggle("is-danger", alertCount > 0)
    els.kpiAlertCount.classList.toggle("is-ok", alertCount === 0)
    els.kpiTotalValue.textContent = formatYen(totalValue)
  }

  // Rendering: Filter dropdowns & form selects
  function renderSelectOptions() {
    // Filter category
    const categories = Array.from(
      new Set(state.items.map((item) => item.category).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b, "ja"))

    if (filters.category && !categories.includes(filters.category)) {
      filters.category = ""
    }
    els.filterCategory.innerHTML =
      `<option value="">すべてのカテゴリ</option>` +
      categories
        .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
        .join("")
    els.filterCategory.value = filters.category

    // Filter location
    if (filters.locationId && !getLocationById(filters.locationId)) {
      filters.locationId = ""
    }
    els.filterLocation.innerHTML =
      `<option value="">すべての保管場所</option>` +
      state.locations
        .map((loc) => `<option value="${escapeHtml(loc.id)}">${escapeHtml(loc.name)}</option>`)
        .join("")
    els.filterLocation.value = filters.locationId

    // Item form location select
    const currentItemLoc = els.itemLocation.value
    els.itemLocation.innerHTML =
      `<option value="">未設定</option>` +
      state.locations
        .map((loc) => `<option value="${escapeHtml(loc.id)}">${escapeHtml(loc.name)}</option>`)
        .join("")
    els.itemLocation.value = getLocationById(currentItemLoc) ? currentItemLoc : ""

    // Item form supplier select
    const currentItemSup = els.itemSupplier.value
    els.itemSupplier.innerHTML =
      `<option value="">未設定</option>` +
      state.suppliers
        .map((sup) => `<option value="${escapeHtml(sup.id)}">${escapeHtml(sup.name)}</option>`)
        .join("")
    els.itemSupplier.value = getSupplierById(currentItemSup) ? currentItemSup : ""
  }

  function syncAlertFilterUi() {
    els.filterAlert.value = filters.alert
    els.alertChips.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.alertFilter === filters.alert)
    })
  }

  function getFilteredItems() {
    const kw = filters.keyword.trim().toLowerCase()
    return state.items.filter((item) => {
      if (filters.category && item.category !== filters.category) return false
      if (filters.locationId && item.locationId !== filters.locationId) return false
      const alert = isAlertItem(item)
      if (filters.alert === "alert" && !alert) return false
      if (filters.alert === "normal" && alert) return false
      if (kw) {
        const loc = getLocationById(item.locationId)
        const sup = getSupplierById(item.supplierId)
        const haystack = [
          item.sku,
          item.name,
          item.category,
          item.note,
          loc ? loc.name : "",
          sup ? sup.name : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(kw)) return false
      }
      return true
    })
  }

  // Rendering: Inventory List
  function renderInventoryList() {
    const total = state.items.length
    const filtered = getFilteredItems()

    if (total === 0) {
      els.listSummaryBar.textContent = "登録品目：0 件"
      els.inventoryList.innerHTML = `
        <div class="empty-state">
          <p>登録されている在庫品目がまだありません。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-action="go-new-item">
              ＋ 新規品目を登録する
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-action="reseed-inline">
              サンプルデータを再投入する
            </button>
          </div>
        </div>
      `
      return
    }

    const alertInFiltered = filtered.filter((item) => isAlertItem(item)).length
    els.listSummaryBar.innerHTML = `
      <span>表示中：<strong>${formatNumber(filtered.length)}</strong> / ${formatNumber(total)} 品目</span>
      <span>うち発注点割れ：<strong>${formatNumber(alertInFiltered)}</strong> 件</span>
    `

    if (filtered.length === 0) {
      els.inventoryList.innerHTML = `
        <div class="empty-state">
          <p>条件に一致する在庫品目が見つかりませんでした。</p>
          <button type="button" class="btn btn-sm" data-action="clear-filters">
            絞り込み条件をリセット
          </button>
        </div>
      `
      return
    }

    // Show alert items first, then by SKU
    const sorted = [...filtered].sort((a, b) => {
      const aAlert = isAlertItem(a) ? 0 : 1
      const bAlert = isAlertItem(b) ? 0 : 1
      if (aAlert !== bAlert) return aAlert - bAlert
      return a.sku.localeCompare(b.sku, "ja")
    })

    els.inventoryList.innerHTML = sorted
      .map((item) => {
        const alert = isAlertItem(item)
        const loc = getLocationById(item.locationId)
        const sup = getSupplierById(item.supplierId)
        const value = (Number(item.stock) || 0) * (Number(item.unitPrice) || 0)
        const shortage = Math.max(0, Number(item.reorderPoint) - Number(item.stock))

        return `
          <article class="record-card ${alert ? "is-alert" : ""}" data-item-id="${escapeHtml(item.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(item.sku)}</div>
                <h3 class="record-title">${escapeHtml(item.name)}</h3>
              </div>
              <div class="record-badges">
                ${
                  alert
                    ? `<span class="badge badge-alert">発注点割れ${shortage > 0 ? `（あと${formatNumber(shortage)}${escapeHtml(item.unit)}不足）` : "（要発注）"}</span>`
                    : `<span class="badge badge-normal">在庫正常</span>`
                }
                ${
                  item.category
                    ? `<span class="badge badge-category">${escapeHtml(item.category)}</span>`
                    : ""
                }
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">現在在庫 / 発注点</span>
                <span class="meta-value ${alert ? "is-alert-text" : ""}">
                  ${formatNumber(item.stock)} ${escapeHtml(item.unit)}
                </span>
                <span class="meta-sub">発注点：${formatNumber(item.reorderPoint)} ${escapeHtml(item.unit)}</span>
              </div>

              <div class="meta-item">
                <span class="meta-label">保管場所</span>
                <span class="meta-value">${loc ? escapeHtml(loc.name) : "未設定"}</span>
              </div>

              <div class="meta-item">
                <span class="meta-label">仕入先</span>
                <span class="meta-value">${sup ? escapeHtml(sup.name) : "未設定"}</span>
                ${
                  sup && sup.leadTime
                    ? `<span class="meta-sub">目安：${escapeHtml(sup.leadTime)}</span>`
                    : ""
                }
              </div>

              <div class="meta-item">
                <span class="meta-label">単価 / 在庫評価額</span>
                <span class="meta-value">${formatYen(value)}</span>
                <span class="meta-sub">単価：${formatYen(item.unitPrice)}</span>
              </div>
            </div>

            ${item.note ? `<div class="record-memo">${escapeHtml(item.note)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-adjust-wrap">
                <button
                  type="button"
                  class="btn btn-stock-in btn-sm"
                  data-action="stock-in"
                  data-id="${escapeHtml(item.id)}"
                >
                  +1 入庫
                </button>
                <button
                  type="button"
                  class="btn btn-stock-out btn-sm"
                  data-action="stock-out"
                  data-id="${escapeHtml(item.id)}"
                >
                  -1 出庫
                </button>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-item"
                  data-id="${escapeHtml(item.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-item"
                  data-id="${escapeHtml(item.id)}"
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

  // Rendering: Masters
  function renderLocationMaster() {
    if (state.locations.length === 0) {
      els.locationMasterList.innerHTML = `
        <div class="empty-state empty-state-compact">
          保管場所が登録されていません。下のフォームから追加してください。
        </div>
      `
      return
    }

    els.locationMasterList.innerHTML = state.locations
      .map((loc) => {
        const count = state.items.filter((item) => item.locationId === loc.id).length
        return `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(loc.name)}</span>
              ${loc.description ? `<span class="master-desc">${escapeHtml(loc.description)}</span>` : ""}
              <span class="master-usage">紐づく品目：${formatNumber(count)} 件</span>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="edit-location"
                data-id="${escapeHtml(loc.id)}"
              >
                編集
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-action="delete-location"
                data-id="${escapeHtml(loc.id)}"
              >
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderSupplierMaster() {
    if (state.suppliers.length === 0) {
      els.supplierMasterList.innerHTML = `
        <div class="empty-state empty-state-compact">
          仕入先が登録されていません。下のフォームから追加してください。
        </div>
      `
      return
    }

    els.supplierMasterList.innerHTML = state.suppliers
      .map((sup) => {
        const count = state.items.filter((item) => item.supplierId === sup.id).length
        return `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(sup.name)}</span>
              ${
                sup.leadTime
                  ? `<span class="master-desc">リードタイム目安：${escapeHtml(sup.leadTime)}</span>`
                  : ""
              }
              ${
                sup.contactMemo
                  ? `<span class="master-desc">連絡先メモ：${escapeHtml(sup.contactMemo)}</span>`
                  : ""
              }
              <span class="master-usage">紐づく品目：${formatNumber(count)} 件</span>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="edit-supplier"
                data-id="${escapeHtml(sup.id)}"
              >
                編集
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-action="delete-supplier"
                data-id="${escapeHtml(sup.id)}"
              >
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderAll() {
    renderKpis()
    renderSelectOptions()
    syncAlertFilterUi()
    renderInventoryList()
    renderLocationMaster()
    renderSupplierMaster()
  }

  // Item CRUD
  async function adjustStock(itemId, delta) {
    const item = state.items.find((it) => it.id === itemId)
    if (!item) return

    if (delta < 0 && item.stock <= 0) {
      showToast(`「${item.name}」の在庫はすでに 0 ${item.unit} です。`)
      return
    }

    item.stock = Math.max(0, Number(item.stock) + delta)
    item.updatedAt = nowIso()
    await persistState()
    renderAll()

    const label = delta > 0 ? `+${delta} 入庫` : `${delta} 出庫`
    const alertSuffix = isAlertItem(item) ? "（発注点割れ！）" : ""
    showToast(`「${item.name}」を ${label} → 残 ${item.stock}${item.unit}${alertSuffix}`)
  }

  function startEditItem(itemId) {
    const item = state.items.find((it) => it.id === itemId)
    if (!item) return

    editingItemId = item.id
    els.itemId.value = item.id
    els.itemSku.value = item.sku
    els.itemName.value = item.name
    els.itemCategory.value = item.category
    renderSelectOptions()
    els.itemLocation.value = item.locationId || ""
    els.itemStock.value = String(item.stock)
    els.itemUnit.value = ALLOWED_UNITS.includes(item.unit) ? item.unit : "個"
    els.itemReorderPoint.value = String(item.reorderPoint)
    els.itemUnitPrice.value = String(item.unitPrice)
    els.itemSupplier.value = item.supplierId || ""
    els.itemNote.value = item.note || ""

    els.itemFormTitle.textContent = "在庫品目の編集"
    els.itemSubmitBtn.textContent = "変更を保存する"
    els.itemEditBannerText.textContent = `編集中：${item.sku} / ${item.name}`
    els.itemEditBanner.classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function resetItemForm() {
    editingItemId = null
    els.itemForm.reset()
    els.itemId.value = ""
    els.itemStock.value = "0"
    els.itemReorderPoint.value = "5"
    els.itemUnitPrice.value = "0"
    els.itemUnit.value = "個"
    els.itemFormTitle.textContent = "新規在庫品目の登録"
    els.itemSubmitBtn.textContent = "品目を登録する"
    els.itemEditBanner.classList.add("hidden")
  }

  async function handleItemFormSubmit(event) {
    event.preventDefault()

    const sku = els.itemSku.value.trim()
    const name = els.itemName.value.trim()
    const category = els.itemCategory.value.trim()
    const locationId = els.itemLocation.value
    const stock = Number(els.itemStock.value)
    const unit = els.itemUnit.value
    const reorderPoint = Number(els.itemReorderPoint.value)
    const unitPrice = Number(els.itemUnitPrice.value)
    const supplierId = els.itemSupplier.value
    const note = els.itemNote.value.trim()

    if (!sku) {
      showToast("品番 / SKU を入力してください。")
      els.itemSku.focus()
      return
    }
    if (!name) {
      showToast("品名を入力してください。")
      els.itemName.focus()
      return
    }
    if (Number.isNaN(stock) || stock < 0) {
      showToast("現在在庫数は 0 以上の数値を入力してください。")
      els.itemStock.focus()
      return
    }
    if (Number.isNaN(reorderPoint) || reorderPoint < 0) {
      showToast("発注点は 0 以上の数値を入力してください。")
      els.itemReorderPoint.focus()
      return
    }
    if (Number.isNaN(unitPrice) || unitPrice < 0) {
      showToast("単価は 0 以上の数値を入力してください。")
      els.itemUnitPrice.focus()
      return
    }

    const payload = {
      sku,
      name,
      category,
      locationId: getLocationById(locationId) ? locationId : "",
      stock: Math.floor(stock),
      unit: ALLOWED_UNITS.includes(unit) ? unit : "個",
      reorderPoint: Math.floor(reorderPoint),
      unitPrice: Math.floor(unitPrice),
      supplierId: getSupplierById(supplierId) ? supplierId : "",
      note,
      updatedAt: nowIso(),
    }

    if (editingItemId) {
      const idx = state.items.findIndex((it) => it.id === editingItemId)
      if (idx !== -1) {
        state.items[idx] = { ...state.items[idx], ...payload }
        await persistState()
        resetItemForm()
        renderAll()
        switchTab("list")
        showToast(`「${payload.name}」を更新しました。`)
        return
      }
    }

    state.items.unshift({
      id: generateId("item"),
      ...payload,
    })
    await persistState()
    resetItemForm()
    renderAll()
    switchTab("list")
    showToast(`「${payload.name}」を登録しました。`)
  }

  async function deleteItem(itemId) {
    const item = state.items.find((it) => it.id === itemId)
    if (!item) return

    const ok = window.confirm(`「${item.sku} / ${item.name}」を削除しますか？`)
    if (!ok) return

    state.items = state.items.filter((it) => it.id !== itemId)
    if (editingItemId === itemId) {
      resetItemForm()
    }
    await persistState()
    renderAll()
    showToast(`「${item.name}」を削除しました。`)
  }

  // Location Master CRUD
  function startEditLocation(locId) {
    const loc = getLocationById(locId)
    if (!loc) return
    editingLocationId = loc.id
    els.locationId.value = loc.id
    els.locationName.value = loc.name
    els.locationDesc.value = loc.description || ""
    els.locationSubmitBtn.textContent = "保管場所を更新"
    els.locationEditBannerText.textContent = `編集中：${loc.name}`
    els.locationEditBanner.classList.remove("hidden")
    els.locationName.focus()
  }

  function resetLocationForm() {
    editingLocationId = null
    els.locationForm.reset()
    els.locationId.value = ""
    els.locationSubmitBtn.textContent = "保管場所を追加"
    els.locationEditBanner.classList.add("hidden")
  }

  async function handleLocationSubmit(event) {
    event.preventDefault()
    const name = els.locationName.value.trim()
    const description = els.locationDesc.value.trim()
    if (!name) {
      showToast("保管場所名を入力してください。")
      els.locationName.focus()
      return
    }

    if (editingLocationId) {
      const loc = getLocationById(editingLocationId)
      if (loc) {
        loc.name = name
        loc.description = description
        await persistState()
        resetLocationForm()
        renderAll()
        showToast(`保管場所「${name}」を更新しました。`)
        return
      }
    }

    state.locations.push({
      id: generateId("loc"),
      name,
      description,
    })
    await persistState()
    resetLocationForm()
    renderAll()
    showToast(`保管場所「${name}」を追加しました。`)
  }

  async function deleteLocation(locId) {
    const loc = getLocationById(locId)
    if (!loc) return
    const linkedCount = state.items.filter((item) => item.locationId === locId).length
    const msg =
      linkedCount > 0
        ? `保管場所「${loc.name}」を削除しますか？\n（紐づく ${linkedCount} 件の品目は保管場所「未設定」になります）`
        : `保管場所「${loc.name}」を削除しますか？`

    if (!window.confirm(msg)) return

    state.locations = state.locations.filter((l) => l.id !== locId)
    state.items.forEach((item) => {
      if (item.locationId === locId) item.locationId = ""
    })
    if (editingLocationId === locId) {
      resetLocationForm()
    }
    if (filters.locationId === locId) {
      filters.locationId = ""
    }
    await persistState()
    renderAll()
    showToast(`保管場所「${loc.name}」を削除しました。`)
  }

  // Supplier Master CRUD
  function startEditSupplier(supId) {
    const sup = getSupplierById(supId)
    if (!sup) return
    editingSupplierId = sup.id
    els.supplierId.value = sup.id
    els.supplierName.value = sup.name
    els.supplierLeadtime.value = sup.leadTime || ""
    els.supplierContact.value = sup.contactMemo || ""
    els.supplierSubmitBtn.textContent = "仕入先を更新"
    els.supplierEditBannerText.textContent = `編集中：${sup.name}`
    els.supplierEditBanner.classList.remove("hidden")
    els.supplierName.focus()
  }

  function resetSupplierForm() {
    editingSupplierId = null
    els.supplierForm.reset()
    els.supplierId.value = ""
    els.supplierSubmitBtn.textContent = "仕入先を追加"
    els.supplierEditBanner.classList.add("hidden")
  }

  async function handleSupplierSubmit(event) {
    event.preventDefault()
    const name = els.supplierName.value.trim()
    const leadTime = els.supplierLeadtime.value.trim()
    const contactMemo = els.supplierContact.value.trim()
    if (!name) {
      showToast("仕入先名を入力してください。")
      els.supplierName.focus()
      return
    }

    if (editingSupplierId) {
      const sup = getSupplierById(editingSupplierId)
      if (sup) {
        sup.name = name
        sup.leadTime = leadTime
        sup.contactMemo = contactMemo
        await persistState()
        resetSupplierForm()
        renderAll()
        showToast(`仕入先「${name}」を更新しました。`)
        return
      }
    }

    state.suppliers.push({
      id: generateId("sup"),
      name,
      leadTime,
      contactMemo,
    })
    await persistState()
    resetSupplierForm()
    renderAll()
    showToast(`仕入先「${name}」を追加しました。`)
  }

  async function deleteSupplier(supId) {
    const sup = getSupplierById(supId)
    if (!sup) return
    const linkedCount = state.items.filter((item) => item.supplierId === supId).length
    const msg =
      linkedCount > 0
        ? `仕入先「${sup.name}」を削除しますか？\n（紐づく ${linkedCount} 件の品目は仕入先「未設定」になります）`
        : `仕入先「${sup.name}」を削除しますか？`

    if (!window.confirm(msg)) return

    state.suppliers = state.suppliers.filter((s) => s.id !== supId)
    state.items.forEach((item) => {
      if (item.supplierId === supId) item.supplierId = ""
    })
    if (editingSupplierId === supId) {
      resetSupplierForm()
    }
    await persistState()
    renderAll()
    showToast(`仕入先「${sup.name}」を削除しました。`)
  }

  // Export / Import / Reseed / Reset
  function csvCell(value) {
    const str = String(value ?? "").replace(/"/g, '""')
    return `"${str}"`
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function getDateStamp() {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}${m}${day}`
  }

  function handleExportCsv() {
    const headers = [
      "品番/SKU",
      "品名",
      "カテゴリ",
      "保管場所",
      "現在在庫数",
      "単位",
      "発注点",
      "アラート状態",
      "単価(円)",
      "在庫評価額(円)",
      "仕入先",
      "備考",
      "更新日時",
    ]
    const rows = state.items.map((item) => {
      const loc = getLocationById(item.locationId)
      const sup = getSupplierById(item.supplierId)
      const value = (Number(item.stock) || 0) * (Number(item.unitPrice) || 0)
      return [
        item.sku,
        item.name,
        item.category,
        loc ? loc.name : "",
        item.stock,
        item.unit,
        item.reorderPoint,
        isAlertItem(item) ? "発注点割れ" : "正常",
        item.unitPrice,
        value,
        sup ? sup.name : "",
        item.note,
        item.updatedAt,
      ]
        .map(csvCell)
        .join(",")
    })

    const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `zaico-daitai-inventory-${getDateStamp()}.csv`)
    showToast(`CSVファイル（${state.items.length}件）を出力しました。`)
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    downloadBlob(blob, `zaico-daitai-backup-${getDateStamp()}.json`)
    showToast("JSONバックアップを保存しました。")
  }

  async function handleImportJson(event) {
    const file = event.target.files && event.target.files[0]
    event.target.value = ""
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items)) {
        showToast("有効なバックアップJSONファイルではありません。")
        return
      }

      const ok = window.confirm(
        `「${file.name}」からデータを復元しますか？\n現在の在庫品目・マスタデータは上書きされます。`,
      )
      if (!ok) return

      state = sanitizeState(parsed)
      resetAllEditStates()
      filters = { keyword: "", category: "", locationId: "", alert: "all" }
      els.filterKeyword.value = ""
      await persistState()
      renderAll()
      showToast(`JSONから ${state.items.length} 件の在庫品目を復元しました。`)
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。ファイル形式を確認してください。")
    }
  }

  async function handleReseedSample() {
    const ok = window.confirm(
      "初期サンプルデータ（6品目・3保管場所・3仕入先）を再投入しますか？\n現在のデータは上書きされます。",
    )
    if (!ok) return

    state = createSeedState()
    resetAllEditStates()
    filters = { keyword: "", category: "", locationId: "", alert: "all" }
    els.filterKeyword.value = ""
    await persistState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  async function handleResetAll() {
    const ok = window.confirm(
      "すべての在庫品目・保管場所マスタ・仕入先マスタを 0 件に初期化しますか？\nこの操作は取り消せません。",
    )
    if (!ok) return

    state = {
      version: 1,
      updatedAt: nowIso(),
      locations: [],
      suppliers: [],
      items: [],
    }
    resetAllEditStates()
    filters = { keyword: "", category: "", locationId: "", alert: "all" }
    els.filterKeyword.value = ""
    await persistState()
    renderAll()
    showToast("全データを0件に初期化しました。")
  }

  function clearFilters() {
    filters = { keyword: "", category: "", locationId: "", alert: "all" }
    els.filterKeyword.value = ""
    renderSelectOptions()
    syncAlertFilterUi()
    renderInventoryList()
  }

  // Event bindings
  function bindEvents() {
    els.tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    els.headerNewItemBtn.addEventListener("click", () => {
      resetItemForm()
      switchTab("form")
      els.itemSku.focus()
    })

    // Storage bar & Data tab FS buttons
    els.barPickFolderBtn.addEventListener("click", handlePickFolder)
    els.barReconnectBtn.addEventListener("click", handleReconnectFolder)
    els.barSaveNowBtn.addEventListener("click", handleSaveNowToFolder)
    els.dataPickFolderBtn.addEventListener("click", handlePickFolder)
    els.dataReconnectFolderBtn.addEventListener("click", handleReconnectFolder)
    els.dataSaveNowBtn.addEventListener("click", handleSaveNowToFolder)
    els.dataDisconnectFolderBtn.addEventListener("click", handleDisconnectFolder)

    // Filters
    els.filterKeyword.addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderInventoryList()
    })
    els.filterCategory.addEventListener("change", (e) => {
      filters.category = e.target.value
      renderInventoryList()
    })
    els.filterLocation.addEventListener("change", (e) => {
      filters.locationId = e.target.value
      renderInventoryList()
    })
    els.filterAlert.addEventListener("change", (e) => {
      filters.alert = e.target.value
      syncAlertFilterUi()
      renderInventoryList()
    })
    els.alertChips.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn")
      if (!btn) return
      filters.alert = btn.dataset.alertFilter || "all"
      syncAlertFilterUi()
      renderInventoryList()
    })
    els.filterResetBtn.addEventListener("click", clearFilters)

    // Inventory list delegated actions
    els.inventoryList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "stock-in") {
        adjustStock(id, 1)
      } else if (action === "stock-out") {
        adjustStock(id, -1)
      } else if (action === "edit-item") {
        startEditItem(id)
      } else if (action === "delete-item") {
        deleteItem(id)
      } else if (action === "go-new-item") {
        resetItemForm()
        switchTab("form")
        els.itemSku.focus()
      } else if (action === "reseed-inline") {
        handleReseedSample()
      } else if (action === "clear-filters") {
        clearFilters()
      }
    })

    // Item form
    els.itemForm.addEventListener("submit", handleItemFormSubmit)
    els.itemCancelEditBtn.addEventListener("click", () => {
      resetItemForm()
      showToast("編集をキャンセルしました。")
    })
    els.itemResetBtn.addEventListener("click", resetItemForm)

    // Location master
    els.locationForm.addEventListener("submit", handleLocationSubmit)
    els.locationCancelEditBtn.addEventListener("click", resetLocationForm)
    els.locationResetBtn.addEventListener("click", resetLocationForm)
    els.locationMasterList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      if (btn.dataset.action === "edit-location") {
        startEditLocation(btn.dataset.id)
      } else if (btn.dataset.action === "delete-location") {
        deleteLocation(btn.dataset.id)
      }
    })

    // Supplier master
    els.supplierForm.addEventListener("submit", handleSupplierSubmit)
    els.supplierCancelEditBtn.addEventListener("click", resetSupplierForm)
    els.supplierResetBtn.addEventListener("click", resetSupplierForm)
    els.supplierMasterList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      if (btn.dataset.action === "edit-supplier") {
        startEditSupplier(btn.dataset.id)
      } else if (btn.dataset.action === "delete-supplier") {
        deleteSupplier(btn.dataset.id)
      }
    })

    // Data tab actions
    els.exportCsvBtn.addEventListener("click", handleExportCsv)
    els.exportJsonBtn.addEventListener("click", handleExportJson)
    els.importJsonInput.addEventListener("change", handleImportJson)
    els.reseedSampleBtn.addEventListener("click", handleReseedSample)
    els.resetAllBtn.addEventListener("click", handleResetAll)
  }

  // Boot
  bindEvents()
  renderAll()
  initFileSystemHandle()
})()
