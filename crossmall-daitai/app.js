;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_crossmall_daitai_v1"
  const FS_DB_NAME = "crossmall-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "crossmall-daitai-data.json"

  const MALLS = [
    { key: "rakuten", label: "楽天市場" },
    { key: "amazon", label: "Amazon" },
    { key: "yahoo", label: "Yahoo!ショッピング" },
    { key: "own", label: "自社EC" },
  ]

  const ORDER_STATUSES = [
    { value: "new", label: "新規受注", badgeClass: "badge-info" },
    { value: "picking", label: "ピッキング中", badgeClass: "badge-low" },
    { value: "packed", label: "梱包済", badgeClass: "badge-low" },
    { value: "shipped", label: "出荷完了", badgeClass: "badge-ok" },
    { value: "cancelled", label: "キャンセル", badgeClass: "badge-muted" },
  ]

  const ORDER_STATUS_MAP = Object.fromEntries(ORDER_STATUSES.map((s) => [s.value, s]))

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function createSampleProducts() {
    const today = todayIso()
    return [
      {
        id: "cm-p1",
        sku: "MUG-MASHIKO-02",
        name: "美濃焼 益子風マグカップ ペアセット（木箱入）",
        category: "キッチン・食器",
        price: 3980,
        totalStock: 48,
        reorderPoint: 15,
        alloc: { rakuten: 18, amazon: 14, yahoo: 10, own: 6 },
        location: "名古屋第1倉庫 A-03",
        updatedAt: today,
      },
      {
        id: "cm-p2",
        sku: "TWL-SENSHU-03",
        name: "泉州タオル ホテル仕様 厚手バスタオル 3枚組",
        category: "生活雑貨",
        price: 4680,
        totalStock: 12,
        reorderPoint: 20,
        alloc: { rakuten: 5, amazon: 4, yahoo: 2, own: 1 },
        location: "名古屋第1倉庫 B-11",
        updatedAt: today,
      },
      {
        id: "cm-p3",
        sku: "POT-TSUBAME-600",
        name: "燕三条 ステンレス細口ドリップポット 600ml",
        category: "キッチン・食器",
        price: 5400,
        totalStock: 31,
        reorderPoint: 10,
        alloc: { rakuten: 10, amazon: 12, yahoo: 5, own: 4 },
        location: "名古屋第1倉庫 A-08",
        updatedAt: today,
      },
      {
        id: "cm-p4",
        sku: "JCE-AZUMINO-06",
        name: "信州安曇野 完熟りんごジュース 100% 6本入",
        category: "食品・飲料",
        price: 3480,
        totalStock: 0,
        reorderPoint: 12,
        alloc: { rakuten: 0, amazon: 0, yahoo: 0, own: 0 },
        location: "常温定温庫 C-02",
        updatedAt: today,
      },
      {
        id: "cm-p5",
        sku: "SYR-SETOUCHI-01",
        name: "瀬戸内レモン＆生姜 クラフトジンジャーシロップ 500ml",
        category: "食品・飲料",
        price: 2160,
        totalStock: 64,
        reorderPoint: 18,
        alloc: { rakuten: 24, amazon: 18, yahoo: 12, own: 10 },
        location: "常温定温庫 C-05",
        updatedAt: today,
      },
      {
        id: "cm-p6",
        sku: "DEO-KISHU-04",
        name: "紀州備長炭 消臭・除湿リネンバッグ 4個セット",
        category: "生活雑貨",
        price: 2980,
        totalStock: 9,
        reorderPoint: 10,
        alloc: { rakuten: 3, amazon: 3, yahoo: 2, own: 1 },
        location: "名古屋第1倉庫 B-04",
        updatedAt: today,
      },
    ]
  }

  function createSampleOrders() {
    const today = todayIso()
    return [
      {
        id: "cm-o1",
        orderNo: "RK-2026-8841",
        mall: "rakuten",
        customerName: "山田 太郎",
        sku: "MUG-MASHIKO-02",
        productName: "美濃焼 益子風マグカップ ペアセット（木箱入）",
        qty: 2,
        amount: 7960,
        status: "new",
        trackingNo: "",
        orderDate: today,
        note: "ギフト包装希望（のし：御祝）",
      },
      {
        id: "cm-o2",
        orderNo: "AMZ-503-99214",
        mall: "amazon",
        customerName: "高橋 美穂",
        sku: "POT-TSUBAME-600",
        productName: "燕三条 ステンレス細口ドリップポット 600ml",
        qty: 1,
        amount: 5400,
        status: "picking",
        trackingNo: "",
        orderDate: today,
        note: "お急ぎ便指定",
      },
      {
        id: "cm-o3",
        orderNo: "YH-2026-4410",
        mall: "yahoo",
        customerName: "佐藤 健一",
        sku: "TWL-SENSHU-03",
        productName: "泉州タオル ホテル仕様 厚手バスタオル 3枚組",
        qty: 2,
        amount: 9360,
        status: "packed",
        trackingNo: "4912-3380-1124",
        orderDate: today,
        note: "午前中配達指定",
      },
      {
        id: "cm-o4",
        orderNo: "EC-2026-1092",
        mall: "own",
        customerName: "株式会社中部ライフスタイル",
        sku: "SYR-SETOUCHI-01",
        productName: "瀬戸内レモン＆生姜 クラフトジンジャーシロップ 500ml",
        qty: 6,
        amount: 12960,
        status: "shipped",
        trackingNo: "4912-3380-0981",
        orderDate: today,
        note: "法人まとめ買い・請求書同封",
      },
      {
        id: "cm-o5",
        orderNo: "RK-2026-8845",
        mall: "rakuten",
        customerName: "中村 由紀子",
        sku: "DEO-KISHU-04",
        productName: "紀州備長炭 消臭・除湿リネンバッグ 4個セット",
        qty: 1,
        amount: 2980,
        status: "new",
        trackingNo: "",
        orderDate: today,
        note: "宅配ボックス可",
      },
      {
        id: "cm-o6",
        orderNo: "AMZ-503-99230",
        mall: "amazon",
        customerName: "小林 誠",
        sku: "SYR-SETOUCHI-01",
        productName: "瀬戸内レモン＆生姜 クラフトジンジャーシロップ 500ml",
        qty: 2,
        amount: 4320,
        status: "shipped",
        trackingNo: "4912-3380-1042",
        orderDate: today,
        note: "",
      },
    ]
  }

  function createSampleLogs() {
    const today = todayIso()
    return [
      {
        id: "log-1",
        at: `${today} 09:15`,
        sku: "MUG-MASHIKO-02",
        productName: "美濃焼 益子風マグカップ ペアセット（木箱入）",
        delta: 20,
        afterStock: 48,
        reason: "岐阜窯元より定期入庫",
      },
      {
        id: "log-2",
        at: `${today} 10:05`,
        sku: "TWL-SENSHU-03",
        productName: "泉州タオル ホテル仕様 厚手バスタオル 3枚組",
        delta: -4,
        afterStock: 12,
        reason: "楽天・Yahoo!受注引当",
      },
    ]
  }

  function createDefaultState() {
    const products = createSampleProducts()
    return {
      activeTab: "inventory",
      products,
      orders: createSampleOrders(),
      stockLogs: createSampleLogs(),
      selectedSkuId: products[0].id,
      inventoryFilter: { query: "", category: "all", stockStatus: "all" },
      orderFilter: { query: "", mall: "all", status: "all" },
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
        products: Array.isArray(parsed.products) ? parsed.products : base.products,
        orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
        stockLogs: Array.isArray(parsed.stockLogs) ? parsed.stockLogs : base.stockLogs,
        inventoryFilter: { ...base.inventoryFilter, ...(parsed.inventoryFilter || {}) },
        orderFilter: { ...base.orderFilter, ...(parsed.orderFilter || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for FileSystemDirectoryHandle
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
          if (parsed && Array.isArray(parsed.products)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // File not created yet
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

  function getStockStatus(product) {
    const qty = Number(product.totalStock) || 0
    const rp = Number(product.reorderPoint) || 0
    if (qty <= 0) return { key: "out", label: "欠品", badgeClass: "badge-out" }
    if (qty <= rp) return { key: "low", label: "発注点割れ", badgeClass: "badge-low" }
    return { key: "ok", label: "正常在庫", badgeClass: "badge-ok" }
  }

  function mallLabel(mallKey) {
    const found = MALLS.find((m) => m.key === mallKey)
    return found ? found.label : mallKey
  }

  function sumAlloc(alloc) {
    const a = alloc || {}
    return (
      (Number(a.rakuten) || 0) +
      (Number(a.amazon) || 0) +
      (Number(a.yahoo) || 0) +
      (Number(a.own) || 0)
    )
  }

  function autoDistributeStock(totalStock) {
    const total = Math.max(0, Math.floor(Number(totalStock) || 0))
    const rakuten = Math.floor(total * 0.35)
    const amazon = Math.floor(total * 0.3)
    const yahoo = Math.floor(total * 0.2)
    const own = Math.max(0, total - rakuten - amazon - yahoo)
    return { rakuten, amazon, yahoo, own }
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

  // Tab 1: Inventory Master
  function renderInventoryTab() {
    const panel = document.getElementById("tab-inventory")
    const products = state.products
    const totalSku = products.length
    const totalUnits = products.reduce((sum, p) => sum + (Number(p.totalStock) || 0), 0)
    const alertCount = products.filter((p) => getStockStatus(p).key !== "ok").length
    const totalAllocated = products.reduce((sum, p) => sum + sumAlloc(p.alloc), 0)

    const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean)))
    const q = (state.inventoryFilter.query || "").trim().toLowerCase()
    const filtered = products.filter((p) => {
      if (
        state.inventoryFilter.category !== "all" &&
        p.category !== state.inventoryFilter.category
      ) {
        return false
      }
      if (
        state.inventoryFilter.stockStatus !== "all" &&
        getStockStatus(p).key !== state.inventoryFilter.stockStatus
      ) {
        return false
      }
      if (!q) return true
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.location || "").toLowerCase().includes(q)
      )
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録SKU数</div>
          <div class="kpi-value primary">${totalSku}件</div>
          <div class="kpi-sub">多店舗共通マスタ</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">倉庫総在庫数</div>
          <div class="kpi-value">${totalUnits.toLocaleString("ja-JP")}点</div>
          <div class="kpi-sub">全SKUの物理在庫合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">欠品・発注点割れ</div>
          <div class="kpi-value ${alertCount > 0 ? "danger" : "success"}">${alertCount}件</div>
          <div class="kpi-sub">補充検討が必要なSKU</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">モール配分合計</div>
          <div class="kpi-value success">${totalAllocated.toLocaleString("ja-JP")}点</div>
          <div class="kpi-sub">4モール合計出品在庫</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">商品マスタ・多店舗在庫一覧</h2>
            <p class="card-subtitle">SKUごとの総在庫と、楽天市場・Amazon・Yahoo!・自社ECへの割当数を一元確認できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-sku">＋ 新規SKUを登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="inv-search" class="form-input" placeholder="SKUコード・商品名・棚番で検索..." value="${escapeHtml(state.inventoryFilter.query)}" />
          <select id="inv-category" class="form-select">
            <option value="all">全カテゴリ</option>
            ${categories
              .map(
                (cat) =>
                  `<option value="${escapeHtml(cat)}" ${state.inventoryFilter.category === cat ? "selected" : ""}>${escapeHtml(cat)}</option>`,
              )
              .join("")}
          </select>
          <select id="inv-status" class="form-select">
            <option value="all" ${state.inventoryFilter.stockStatus === "all" ? "selected" : ""}>全在庫状態</option>
            <option value="ok" ${state.inventoryFilter.stockStatus === "ok" ? "selected" : ""}>正常在庫</option>
            <option value="low" ${state.inventoryFilter.stockStatus === "low" ? "selected" : ""}>発注点割れ</option>
            <option value="out" ${state.inventoryFilter.stockStatus === "out" ? "selected" : ""}>欠品</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する商品SKUがありません</h3>
                <p>検索条件を変えるか、新規SKUを登録してください。</p>
                <button type="button" class="btn btn-primary btn-sm" id="btn-add-sku-empty">＋ 新規SKUを登録</button>
              </div>`
            : `<div class="item-list">
                ${filtered
                  .map((p) => {
                    const st = getStockStatus(p)
                    const total = Math.max(Number(p.totalStock) || 0, 1)
                    const allocSum = sumAlloc(p.alloc)
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="sku-code">${escapeHtml(p.sku)}</span>
                            <h3 class="item-title">${escapeHtml(p.name)}</h3>
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                          </div>
                          <div class="btn-row">
                            <button type="button" class="btn btn-accent btn-sm" data-alloc-id="${escapeHtml(p.id)}">在庫・配分調整</button>
                            <button type="button" class="btn btn-sm" data-edit-sku="${escapeHtml(p.id)}">編集</button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-sku="${escapeHtml(p.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>カテゴリ：<strong>${escapeHtml(p.category)}</strong></span>
                          <span>単価：<strong>${formatYen(p.price)}</strong></span>
                          <span>総在庫：<strong>${p.totalStock}点</strong>（発注点 ${p.reorderPoint}点）</span>
                          <span>配分済：<strong>${allocSum}点</strong></span>
                          <span>保管棚：<strong>${escapeHtml(p.location || "未設定")}</strong></span>
                        </div>
                        <div class="mall-grid">
                          ${MALLS.map((m) => {
                            const qVal = (p.alloc && Number(p.alloc[m.key])) || 0
                            const pct = Math.min(100, Math.round((qVal / total) * 100))
                            return `
                              <div class="mall-box">
                                <div class="mall-name">${m.label}</div>
                                <div class="mall-qty">${qVal}点</div>
                                <div class="mall-bar"><div class="mall-bar-fill" style="width:${pct}%"></div></div>
                              </div>
                            `
                          }).join("")}
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-sku").addEventListener("click", () => openSkuModal(null))
    const emptyBtn = document.getElementById("btn-add-sku-empty")
    if (emptyBtn) emptyBtn.addEventListener("click", () => openSkuModal(null))

    document.getElementById("inv-search").addEventListener("input", (e) => {
      state.inventoryFilter.query = e.target.value
      renderInventoryTab()
    })
    document.getElementById("inv-category").addEventListener("change", (e) => {
      state.inventoryFilter.category = e.target.value
      renderInventoryTab()
    })
    document.getElementById("inv-status").addEventListener("change", (e) => {
      state.inventoryFilter.stockStatus = e.target.value
      renderInventoryTab()
    })

    panel.querySelectorAll("[data-alloc-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedSkuId = btn.getAttribute("data-alloc-id")
        switchTab("allocation")
      })
    })
    panel.querySelectorAll("[data-edit-sku]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = state.products.find((p) => p.id === btn.getAttribute("data-edit-sku"))
        if (target) openSkuModal(target)
      })
    })
    panel.querySelectorAll("[data-del-sku]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-sku")
        const target = state.products.find((p) => p.id === id)
        if (!target) return
        if (!window.confirm(`SKU「${target.sku}（${target.name}）」を削除しますか？`)) return
        state.products = state.products.filter((p) => p.id !== id)
        if (state.selectedSkuId === id) {
          state.selectedSkuId = state.products[0] ? state.products[0].id : ""
        }
        persistState()
        renderInventoryTab()
        showToast("SKUを削除しました")
      })
    })
  }

  function openSkuModal(product) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    const isEdit = Boolean(product)
    const p = product || {
      sku: "",
      name: "",
      category: "生活雑貨",
      price: 3000,
      totalStock: 20,
      reorderPoint: 10,
      location: "名古屋第1倉庫 A-01",
    }

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? "SKUマスタを編集" : "新規SKUを登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="sku-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-sku">SKUコード *</label>
              <input type="text" id="m-sku" class="form-input" required value="${escapeHtml(p.sku)}" placeholder="例：MUG-MINO-01" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-cat">カテゴリ</label>
              <input type="text" id="m-cat" class="form-input" value="${escapeHtml(p.category)}" placeholder="例：キッチン・食器" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-name">商品名 *</label>
            <input type="text" id="m-name" class="form-input" required value="${escapeHtml(p.name)}" placeholder="例：美濃焼 湯呑みセット" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-price">販売単価（税込円）</label>
              <input type="number" id="m-price" class="form-input" min="0" value="${Number(p.price) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-loc">保管棚番</label>
              <input type="text" id="m-loc" class="form-input" value="${escapeHtml(p.location || "")}" placeholder="例：名古屋第1倉庫 A-01" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-stock">倉庫総在庫数</label>
              <input type="number" id="m-stock" class="form-input" min="0" value="${Number(p.totalStock) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-rp">発注点（安全在庫）</label>
              <input type="number" id="m-rp" class="form-input" min="0" value="${Number(p.reorderPoint) || 0}" />
            </div>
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

    document.getElementById("sku-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const sku = document.getElementById("m-sku").value.trim()
      const name = document.getElementById("m-name").value.trim()
      if (!sku || !name) return
      const totalStock = Math.max(
        0,
        Math.floor(Number(document.getElementById("m-stock").value) || 0),
      )
      const payload = {
        id: isEdit ? product.id : `cm-p-${Date.now()}`,
        sku,
        name,
        category: document.getElementById("m-cat").value.trim() || "その他",
        price: Math.max(0, Math.floor(Number(document.getElementById("m-price").value) || 0)),
        totalStock,
        reorderPoint: Math.max(0, Math.floor(Number(document.getElementById("m-rp").value) || 0)),
        alloc: isEdit ? product.alloc : autoDistributeStock(totalStock),
        location: document.getElementById("m-loc").value.trim(),
        updatedAt: todayIso(),
      }
      if (isEdit) {
        state.products = state.products.map((item) => (item.id === product.id ? payload : item))
        showToast("SKUマスタを更新しました")
      } else {
        state.products.unshift(payload)
        state.selectedSkuId = payload.id
        showToast("新規SKUを登録しました（モール在庫を自動配分済）")
      }
      persistState()
      closeModal()
      renderInventoryTab()
    })
  }

  // Tab 2: Stock Adjustment & Mall Allocation
  function renderAllocationTab() {
    const panel = document.getElementById("tab-allocation")
    if (state.products.length === 0) {
      panel.innerHTML = `
        <div class="card">
          <div class="empty-state">
            <h3>商品が登録されていません</h3>
            <p>先に「商品・在庫一覧」タブからSKUを登録してください。</p>
          </div>
        </div>
      `
      return
    }

    let current = state.products.find((p) => p.id === state.selectedSkuId) || state.products[0]
    state.selectedSkuId = current.id
    const allocSum = sumAlloc(current.alloc)
    const diff = current.totalStock - allocSum
    const isOver = allocSum > current.totalStock

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. 在庫入出庫・棚卸調整</h2>
              <p class="card-subtitle">対象SKUの倉庫在庫を増減し、入出庫履歴を自動記録します。</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="alloc-sku-select">対象商品（SKU）</label>
            <select id="alloc-sku-select" class="form-select">
              ${state.products
                .map(
                  (p) =>
                    `<option value="${escapeHtml(p.id)}" ${p.id === current.id ? "selected" : ""}>[${escapeHtml(p.sku)}] ${escapeHtml(p.name)}（在庫 ${p.totalStock}点）</option>`,
                )
                .join("")}
            </select>
          </div>

          <div class="item-meta" style="margin-bottom:14px;">
            <span>現在総在庫：<strong>${current.totalStock}点</strong></span>
            <span>発注点：<strong>${current.reorderPoint}点</strong></span>
            <span>保管棚：<strong>${escapeHtml(current.location || "未設定")}</strong></span>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="adj-type">区分</label>
              <select id="adj-type" class="form-select">
                <option value="in">＋ 入庫（仕入・補充）</option>
                <option value="out">－ 出庫（棚卸減・破損・店頭移動）</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="adj-qty">数量</label>
              <input type="number" id="adj-qty" class="form-input" min="1" value="10" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="adj-reason">理由・メモ</label>
            <input type="text" id="adj-reason" class="form-input" placeholder="例：メーカー定期入庫 / 棚卸差異調整" />
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-apply-stock">在庫数を反映する</button>
            <button type="button" class="btn btn-sm" id="btn-quick-plus5">＋5点入庫</button>
            <button type="button" class="btn btn-sm" id="btn-quick-minus1">－1点出庫</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">2. 多店舗モール在庫配分</h2>
              <p class="card-subtitle">総在庫 ${current.totalStock}点 を各モールの販売力に合わせて配分します。</p>
            </div>
          </div>

          <div class="alloc-summary ${isOver ? "is-over" : ""}" id="alloc-summary-box">
            倉庫総在庫：<strong>${current.totalStock}点</strong> ／ 配分合計：<strong>${allocSum}点</strong> ／ 未配分バッファ：<strong>${diff}点</strong>
            ${isOver ? "<br>※配分合計が倉庫総在庫を超えています（売り越し注意）。" : ""}
          </div>

          <div class="form-row-4">
            ${MALLS.map(
              (m) => `
                <div class="form-group">
                  <label class="form-label" for="alloc-${m.key}">${m.label}</label>
                  <input type="number" id="alloc-${m.key}" class="form-input alloc-input" data-mall="${m.key}" min="0" value="${(current.alloc && Number(current.alloc[m.key])) || 0}" />
                </div>
              `,
            ).join("")}
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-save-alloc">配分を確定保存</button>
            <button type="button" class="btn btn-accent btn-sm" id="btn-auto-alloc">推奨比率で自動配分（35/30/20/15%）</button>
            <button type="button" class="btn btn-sm" id="btn-equal-alloc">4モール均等配分</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">直近の在庫増減ログ</h2>
            <p class="card-subtitle">入庫・出庫・受注引当の履歴（最新15件を表示）</p>
          </div>
        </div>
        ${
          state.stockLogs.length === 0
            ? `<div class="empty-state"><p>在庫変動ログはまだありません。</p></div>`
            : `<div class="log-list">
                ${state.stockLogs
                  .slice(0, 15)
                  .map(
                    (log) => `
                    <div class="log-item">
                      <div class="log-item-head">
                        <span>[${escapeHtml(log.sku)}] ${escapeHtml(log.productName)}</span>
                        <span class="badge ${log.delta >= 0 ? "badge-ok" : "badge-low"}">${log.delta >= 0 ? `+${log.delta}` : log.delta}点 → 残${log.afterStock}点</span>
                      </div>
                      <div style="color:var(--text-muted);">${escapeHtml(log.at)} ／ ${escapeHtml(log.reason || "手動調整")}</div>
                    </div>
                  `,
                  )
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("alloc-sku-select").addEventListener("change", (e) => {
      state.selectedSkuId = e.target.value
      renderAllocationTab()
    })

    const applyDelta = (delta, reason) => {
      const nextStock = Math.max(0, (Number(current.totalStock) || 0) + delta)
      const actualDelta = nextStock - (Number(current.totalStock) || 0)
      current.totalStock = nextStock
      current.updatedAt = todayIso()
      if (sumAlloc(current.alloc) > nextStock) {
        current.alloc = autoDistributeStock(nextStock)
      }
      const nowStr = `${todayIso()} ${new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}`
      state.stockLogs.unshift({
        id: `log-${Date.now()}`,
        at: nowStr,
        sku: current.sku,
        productName: current.name,
        delta: actualDelta,
        afterStock: nextStock,
        reason: reason || (actualDelta >= 0 ? "入庫調整" : "出庫調整"),
      })
      persistState()
      renderAllocationTab()
      showToast(
        `在庫を${actualDelta >= 0 ? `+${actualDelta}` : actualDelta}点更新しました（残${nextStock}点）`,
      )
    }

    document.getElementById("btn-apply-stock").addEventListener("click", () => {
      const type = document.getElementById("adj-type").value
      const qty = Math.max(1, Math.floor(Number(document.getElementById("adj-qty").value) || 0))
      const reason = document.getElementById("adj-reason").value.trim()
      applyDelta(type === "in" ? qty : -qty, reason)
    })
    document.getElementById("btn-quick-plus5").addEventListener("click", () => {
      applyDelta(5, "クイック入庫（+5）")
    })
    document.getElementById("btn-quick-minus1").addEventListener("click", () => {
      applyDelta(-1, "クイック出庫（-1）")
    })

    document.getElementById("btn-save-alloc").addEventListener("click", () => {
      const nextAlloc = {}
      MALLS.forEach((m) => {
        nextAlloc[m.key] = Math.max(
          0,
          Math.floor(Number(document.getElementById(`alloc-${m.key}`).value) || 0),
        )
      })
      current.alloc = nextAlloc
      current.updatedAt = todayIso()
      persistState()
      renderAllocationTab()
      showToast("モール別在庫配分を保存しました")
    })

    document.getElementById("btn-auto-alloc").addEventListener("click", () => {
      current.alloc = autoDistributeStock(current.totalStock)
      current.updatedAt = todayIso()
      persistState()
      renderAllocationTab()
      showToast("推奨比率で4モールへ自動配分しました")
    })

    document.getElementById("btn-equal-alloc").addEventListener("click", () => {
      const base = Math.floor(current.totalStock / 4)
      const rem = current.totalStock - base * 4
      current.alloc = {
        rakuten: base + (rem > 0 ? 1 : 0),
        amazon: base + (rem > 1 ? 1 : 0),
        yahoo: base + (rem > 2 ? 1 : 0),
        own: base,
      }
      current.updatedAt = todayIso()
      persistState()
      renderAllocationTab()
      showToast("4モールへ均等配分しました")
    })
  }

  // Tab 3: Orders & Shipping Status
  function renderOrdersTab() {
    const panel = document.getElementById("tab-orders")
    const orders = state.orders
    const activeOrders = orders.filter((o) => o.status !== "cancelled")
    const pendingCount = orders.filter((o) =>
      ["new", "picking", "packed"].includes(o.status),
    ).length
    const shippedCount = orders.filter((o) => o.status === "shipped").length
    const totalSales = activeOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0)

    const q = (state.orderFilter.query || "").trim().toLowerCase()
    const filtered = orders.filter((o) => {
      if (state.orderFilter.mall !== "all" && o.mall !== state.orderFilter.mall) return false
      if (state.orderFilter.status !== "all" && o.status !== state.orderFilter.status) return false
      if (!q) return true
      return (
        o.orderNo.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.sku.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q)
      )
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">受注件数</div>
          <div class="kpi-value primary">${orders.length}件</div>
          <div class="kpi-sub">全モール取り込み済</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未出荷（処理待ち）</div>
          <div class="kpi-value ${pendingCount > 0 ? "warning" : "success"}">${pendingCount}件</div>
          <div class="kpi-sub">新規・ピッキング・梱包</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">出荷完了</div>
          <div class="kpi-value success">${shippedCount}件</div>
          <div class="kpi-sub">送り状発行・発送済</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">有効受注金額</div>
          <div class="kpi-value">${formatYen(totalSales)}</div>
          <div class="kpi-sub">キャンセル除く合計</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">受注・出荷ステータス一覧</h2>
            <p class="card-subtitle">複数モールの受注を一画面でステータス更新・送り状管理できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-order">＋ 受注を追加</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="ord-search" class="form-input" placeholder="受注番号・購入者名・商品名で検索..." value="${escapeHtml(state.orderFilter.query)}" />
          <select id="ord-mall" class="form-select">
            <option value="all">全モール</option>
            ${MALLS.map(
              (m) =>
                `<option value="${m.key}" ${state.orderFilter.mall === m.key ? "selected" : ""}>${m.label}</option>`,
            ).join("")}
          </select>
          <select id="ord-status" class="form-select">
            <option value="all">全ステータス</option>
            ${ORDER_STATUSES.map(
              (s) =>
                `<option value="${s.value}" ${state.orderFilter.status === s.value ? "selected" : ""}>${s.label}</option>`,
            ).join("")}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する受注データがありません</h3>
                <p>絞り込み条件を解除するか、新規受注を追加してください。</p>
              </div>`
            : `<div class="item-list">
                ${filtered
                  .map((o) => {
                    const meta = ORDER_STATUS_MAP[o.status] || {
                      label: o.status,
                      badgeClass: "badge-muted",
                    }
                    const nextStepMap = {
                      new: { next: "picking", label: "ピッキング開始" },
                      picking: { next: "packed", label: "梱包完了にする" },
                      packed: { next: "shipped", label: "出荷完了にする" },
                    }
                    const nextAction = nextStepMap[o.status]
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="sku-code">${escapeHtml(o.orderNo)}</span>
                            <span class="badge badge-info">${escapeHtml(mallLabel(o.mall))}</span>
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                            <h3 class="item-title">${escapeHtml(o.customerName)} 様</h3>
                          </div>
                          <div class="btn-row">
                            ${
                              nextAction
                                ? `<button type="button" class="btn btn-primary btn-sm" data-next-order="${escapeHtml(o.id)}" data-next-status="${nextAction.next}">${nextAction.label}</button>`
                                : ""
                            }
                            <button type="button" class="btn btn-sm" data-edit-order="${escapeHtml(o.id)}">詳細・送り状</button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-order="${escapeHtml(o.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>商品：<strong>[${escapeHtml(o.sku)}] ${escapeHtml(o.productName)}</strong></span>
                          <span>数量：<strong>${o.qty}点</strong></span>
                          <span>金額：<strong>${formatYen(o.amount)}</strong></span>
                          <span>受注日：<strong>${escapeHtml(o.orderDate)}</strong></span>
                          ${o.trackingNo ? `<span>送り状：<strong>${escapeHtml(o.trackingNo)}</strong></span>` : ""}
                        </div>
                        ${o.note ? `<div style="font-size:0.82rem;color:var(--text-muted);background:var(--surface-muted);padding:7px 10px;border-radius:6px;">備考：${escapeHtml(o.note)}</div>` : ""}
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-order").addEventListener("click", () => openOrderModal(null))
    document.getElementById("ord-search").addEventListener("input", (e) => {
      state.orderFilter.query = e.target.value
      renderOrdersTab()
    })
    document.getElementById("ord-mall").addEventListener("change", (e) => {
      state.orderFilter.mall = e.target.value
      renderOrdersTab()
    })
    document.getElementById("ord-status").addEventListener("change", (e) => {
      state.orderFilter.status = e.target.value
      renderOrdersTab()
    })

    panel.querySelectorAll("[data-next-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-next-order")
        const nextStatus = btn.getAttribute("data-next-status")
        const ord = state.orders.find((o) => o.id === id)
        if (!ord) return
        ord.status = nextStatus
        if (nextStatus === "shipped" && !ord.trackingNo) {
          ord.trackingNo = `4912-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`
        }
        persistState()
        renderOrdersTab()
        showToast(`受注 ${ord.orderNo} を「${ORDER_STATUS_MAP[nextStatus].label}」へ更新しました`)
      })
    })

    panel.querySelectorAll("[data-edit-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ord = state.orders.find((o) => o.id === btn.getAttribute("data-edit-order"))
        if (ord) openOrderModal(ord)
      })
    })

    panel.querySelectorAll("[data-del-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-order")
        const ord = state.orders.find((o) => o.id === id)
        if (!ord) return
        if (!window.confirm(`受注「${ord.orderNo}」を削除しますか？`)) return
        state.orders = state.orders.filter((o) => o.id !== id)
        persistState()
        renderOrdersTab()
        showToast("受注データを削除しました")
      })
    })
  }

  function openOrderModal(order) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    const isEdit = Boolean(order)
    const firstProd = state.products[0] || { sku: "SKU-001", name: "サンプル商品", price: 3000 }
    const o = order || {
      orderNo: `EC-${todayIso().slice(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`,
      mall: "rakuten",
      customerName: "",
      sku: firstProd.sku,
      productName: firstProd.name,
      qty: 1,
      amount: firstProd.price,
      status: "new",
      trackingNo: "",
      orderDate: todayIso(),
      note: "",
    }

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? "受注・出荷詳細を編集" : "新規受注を登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="order-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mo-no">受注番号 *</label>
              <input type="text" id="mo-no" class="form-input" required value="${escapeHtml(o.orderNo)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mo-mall">受注モール</label>
              <select id="mo-mall" class="form-select">
                ${MALLS.map(
                  (m) =>
                    `<option value="${m.key}" ${o.mall === m.key ? "selected" : ""}>${m.label}</option>`,
                ).join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mo-customer">購入者名 *</label>
              <input type="text" id="mo-customer" class="form-input" required value="${escapeHtml(o.customerName)}" placeholder="例：田中 一郎" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mo-date">受注日</label>
              <input type="date" id="mo-date" class="form-input" value="${escapeHtml(o.orderDate)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mo-sku">商品選択</label>
            <select id="mo-sku" class="form-select">
              ${state.products
                .map(
                  (p) =>
                    `<option value="${escapeHtml(p.sku)}" ${o.sku === p.sku ? "selected" : ""}>[${escapeHtml(p.sku)}] ${escapeHtml(p.name)}（${formatYen(p.price)}）</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mo-qty">数量</label>
              <input type="number" id="mo-qty" class="form-input" min="1" value="${Number(o.qty) || 1}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mo-status">出荷ステータス</label>
              <select id="mo-status" class="form-select">
                ${ORDER_STATUSES.map(
                  (s) =>
                    `<option value="${s.value}" ${o.status === s.value ? "selected" : ""}>${s.label}</option>`,
                ).join("")}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mo-tracking">送り状番号</label>
            <input type="text" id="mo-tracking" class="form-input" value="${escapeHtml(o.trackingNo || "")}" placeholder="例：4912-3380-1124" />
          </div>
          <div class="form-group">
            <label class="form-label" for="mo-note">配送・備考メモ</label>
            <textarea id="mo-note" class="form-textarea">${escapeHtml(o.note || "")}</textarea>
          </div>
          ${
            !isEdit
              ? `<div class="form-group">
                  <label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;cursor:pointer;">
                    <input type="checkbox" id="mo-deduct" checked />
                    <span>登録と同時に対象SKUの倉庫在庫を引き当てる</span>
                  </label>
                </div>`
              : ""
          }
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

    document.getElementById("order-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const orderNo = document.getElementById("mo-no").value.trim()
      const customerName = document.getElementById("mo-customer").value.trim()
      if (!orderNo || !customerName) return
      const skuCode = document.getElementById("mo-sku").value
      const prod = state.products.find((p) => p.sku === skuCode)
      const qty = Math.max(1, Math.floor(Number(document.getElementById("mo-qty").value) || 1))
      const unitPrice = prod ? Number(prod.price) || 0 : 0
      const mall = document.getElementById("mo-mall").value

      const payload = {
        id: isEdit ? order.id : `cm-o-${Date.now()}`,
        orderNo,
        mall,
        customerName,
        sku: skuCode,
        productName: prod ? prod.name : o.productName,
        qty,
        amount: unitPrice * qty,
        status: document.getElementById("mo-status").value,
        trackingNo: document.getElementById("mo-tracking").value.trim(),
        orderDate: document.getElementById("mo-date").value || todayIso(),
        note: document.getElementById("mo-note").value.trim(),
      }

      if (isEdit) {
        state.orders = state.orders.map((item) => (item.id === order.id ? payload : item))
        showToast("受注情報を更新しました")
      } else {
        state.orders.unshift(payload)
        const deduct = document.getElementById("mo-deduct")
        if (deduct && deduct.checked && prod) {
          prod.totalStock = Math.max(0, (Number(prod.totalStock) || 0) - qty)
          if (prod.alloc && prod.alloc[mall] != null) {
            prod.alloc[mall] = Math.max(0, (Number(prod.alloc[mall]) || 0) - qty)
          }
          const nowStr = `${todayIso()} ${new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}`
          state.stockLogs.unshift({
            id: `log-${Date.now()}`,
            at: nowStr,
            sku: prod.sku,
            productName: prod.name,
            delta: -qty,
            afterStock: prod.totalStock,
            reason: `受注引当（${orderNo} / ${mallLabel(mall)}）`,
          })
        }
        showToast("新規受注を登録しました")
      }

      persistState()
      closeModal()
      renderOrdersTab()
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
            Excelで文字化けしにくいUTF-8（BOM付き）形式で、商品マスタ在庫一覧または受注一覧を書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-inv-csv">商品在庫CSV出力</button>
            <button type="button" class="btn btn-sm" id="btn-export-ord-csv">受注・出荷CSV出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            商品マスタ・モール配分・受注一覧・在庫変動ログをまとめてJSON形式で保存・復元できます。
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
            日本EC企業向けのサンプル商品6件・受注6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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

    document.getElementById("btn-export-inv-csv").addEventListener("click", () => {
      const headers = [
        "SKU",
        "商品名",
        "カテゴリ",
        "販売単価",
        "倉庫総在庫",
        "発注点",
        "在庫ステータス",
        "楽天市場",
        "Amazon",
        "Yahoo!ショッピング",
        "自社EC",
        "保管棚",
        "更新日",
      ]
      const rows = state.products.map((p) => [
        p.sku,
        p.name,
        p.category,
        p.price,
        p.totalStock,
        p.reorderPoint,
        getStockStatus(p).label,
        (p.alloc && p.alloc.rakuten) || 0,
        (p.alloc && p.alloc.amazon) || 0,
        (p.alloc && p.alloc.yahoo) || 0,
        (p.alloc && p.alloc.own) || 0,
        p.location,
        p.updatedAt,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`crossmall-inventory-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("商品在庫CSVをダウンロードしました")
    })

    document.getElementById("btn-export-ord-csv").addEventListener("click", () => {
      const headers = [
        "受注番号",
        "モール",
        "購入者名",
        "SKU",
        "商品名",
        "数量",
        "金額",
        "ステータス",
        "送り状番号",
        "受注日",
        "備考",
      ]
      const rows = state.orders.map((o) => [
        o.orderNo,
        mallLabel(o.mall),
        o.customerName,
        o.sku,
        o.productName,
        o.qty,
        o.amount,
        (ORDER_STATUS_MAP[o.status] && ORDER_STATUS_MAP[o.status].label) || o.status,
        o.trackingNo,
        o.orderDate,
        o.note,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`crossmall-orders-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("受注・出荷CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(
        `crossmall-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.products)) {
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
      if (!window.confirm("現在の商品・受注データをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録されている商品・受注・在庫ログをすべて0件に初期化しますか？")) return
      state.products = []
      state.orders = []
      state.stockLogs = []
      state.selectedSkuId = ""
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
    if (tabName === "inventory") renderInventoryTab()
    if (tabName === "allocation") renderAllocationTab()
    if (tabName === "orders") renderOrdersTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderInventoryTab()
    renderAllocationTab()
    renderOrdersTab()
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
