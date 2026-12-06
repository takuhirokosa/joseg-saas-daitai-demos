;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_nextengine_daitai_v1"
  const FS_DB_NAME = "nextengine-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "nextengine-daitai-data.json"

  const MALL_META = {
    rakuten: { label: "楽天市場", badgeClass: "badge-mall-rakuten" },
    amazon: { label: "Amazon", badgeClass: "badge-mall-amazon" },
    shopify: { label: "自社EC（Shopify）", badgeClass: "badge-mall-shopify" },
    yahoo: { label: "Yahoo!ショッピング", badgeClass: "badge-mall-yahoo" },
    qoo10: { label: "Qoo10", badgeClass: "badge-mall-qoo10" },
    mercari: { label: "メルカリShops", badgeClass: "badge-mall-mercari" },
  }

  const ORDER_STATUS_META = {
    new: { label: "新規受付", badgeClass: "badge-st-new" },
    allocated: { label: "在庫引当済", badgeClass: "badge-st-allocated" },
    ready: { label: "出荷指示済", badgeClass: "badge-st-ready" },
    shipped: { label: "出荷完了", badgeClass: "badge-st-shipped" },
    hold: { label: "確認待ち（保留）", badgeClass: "badge-st-hold" },
  }

  const CARRIER_META = {
    yamato: { label: "ヤマト運輸（B2クラウド）", prefix: "4910" },
    sagawa: { label: "佐川急便（e飛伝III）", prefix: "3620" },
    jppost: { label: "日本郵便（クリックポスト）", prefix: "1840" },
  }

  function createSampleInventory() {
    const today = new Date().toISOString().slice(0, 10)
    return [
      {
        sku: "NB-MUG-350-BLK",
        name: "真空断熱ステンレスマグ 350ml（マットブラック）",
        category: "キッチン雑貨",
        unitPrice: 2980,
        physicalStock: 42,
        safetyStock: 15,
        location: "A-01-2",
        malls: "楽天 / Amazon / 自社EC / Yahoo!",
        updatedAt: today,
      },
      {
        sku: "NB-DRIP-01",
        name: "名古屋自家焙煎ドリップバッグ 20袋ギフトセット",
        category: "食品・飲料",
        unitPrice: 3600,
        physicalStock: 11,
        safetyStock: 12,
        location: "B-03-1",
        malls: "楽天 / 自社EC / Yahoo!",
        updatedAt: today,
      },
      {
        sku: "NB-TOWEL-IMABARI",
        name: "今治オーガニックバスタオル 2枚組（アイボリー）",
        category: "日用品",
        unitPrice: 4400,
        physicalStock: 26,
        safetyStock: 10,
        location: "C-02-4",
        malls: "楽天 / Amazon / メルカリShops",
        updatedAt: today,
      },
      {
        sku: "NB-AROMA-HINOKI",
        name: "木曽ひのき天然アロマオイル 30ml",
        category: "リラクゼーション",
        unitPrice: 2450,
        physicalStock: 4,
        safetyStock: 8,
        location: "A-04-3",
        malls: "Amazon / Qoo10 / 自社EC",
        updatedAt: today,
      },
      {
        sku: "NB-CASE-PC14",
        name: "撥水フェルトPCスリーブケース 14インチ（チャコール）",
        category: "ガジェット雑貨",
        unitPrice: 3280,
        physicalStock: 19,
        safetyStock: 8,
        location: "D-01-1",
        malls: "Amazon / 楽天 / 自社EC",
        updatedAt: today,
      },
      {
        sku: "NB-TEA-MATCHA",
        name: "西尾産 一番摘み抹茶ラテベース 500ml",
        category: "食品・飲料",
        unitPrice: 1980,
        physicalStock: 2,
        safetyStock: 10,
        location: "B-01-5",
        malls: "楽天 / Yahoo! / Qoo10",
        updatedAt: today,
      },
    ]
  }

  function createSampleOrders() {
    return [
      {
        id: "ORD-261206-001",
        mall: "rakuten",
        mallOrderNo: "392841-20261206-0891234",
        orderedAt: "2026-12-06 09:15",
        customerName: "株式会社東海ワークス 佐藤 健一",
        zip: "450-0002",
        address: "愛知県名古屋市中村区名駅3-15-10",
        phone: "052-555-0101",
        sku: "NB-MUG-350-BLK",
        qty: 4,
        unitPrice: 2980,
        status: "ready",
        carrier: "yamato",
        trackingNo: "4910-8821-3301",
        memo: "領収書同梱希望（宛名：株式会社東海ワークス）",
      },
      {
        id: "ORD-261206-002",
        mall: "amazon",
        mallOrderNo: "250-8841920-1142809",
        orderedAt: "2026-12-06 09:48",
        customerName: "高橋 美由紀",
        zip: "150-0001",
        address: "東京都渋谷区神宮前4-12-8-302",
        phone: "03-5555-0182",
        sku: "NB-AROMA-HINOKI",
        qty: 2,
        unitPrice: 2450,
        status: "allocated",
        carrier: "yamato",
        trackingNo: "",
        memo: "置き配指定：玄関前",
      },
      {
        id: "ORD-261206-003",
        mall: "shopify",
        mallOrderNo: "EC-10482",
        orderedAt: "2026-12-06 10:12",
        customerName: "有限会社三河デザイン 鈴木 誠",
        zip: "444-0045",
        address: "愛知県岡崎市康生通東2-20",
        phone: "0564-55-0199",
        sku: "NB-DRIP-01",
        qty: 3,
        unitPrice: 3600,
        status: "ready",
        carrier: "sagawa",
        trackingNo: "3620-4419-7720",
        memo: "お歳暮のし（外熨斗・名入れあり）",
      },
      {
        id: "ORD-261206-004",
        mall: "yahoo",
        mallOrderNo: "nagoya-craft-10029418",
        orderedAt: "2026-12-06 10:35",
        customerName: "田中 陽子",
        zip: "530-0001",
        address: "大阪府大阪市北区梅田2-5-12-901",
        phone: "06-6555-0144",
        sku: "NB-TEA-MATCHA",
        qty: 2,
        unitPrice: 1980,
        status: "hold",
        carrier: "jppost",
        trackingNo: "",
        memo: "番地抜け確認中。メール送信済・安全在庫割れ注意。",
      },
      {
        id: "ORD-261206-005",
        mall: "qoo10",
        mallOrderNo: "882910441",
        orderedAt: "2026-12-06 11:04",
        customerName: "伊藤 沙織",
        zip: "810-0001",
        address: "福岡県福岡市中央区天神1-9-17",
        phone: "092-555-0133",
        sku: "NB-CASE-PC14",
        qty: 1,
        unitPrice: 3280,
        status: "new",
        carrier: "jppost",
        trackingNo: "",
        memo: "メガ割注文・14時までの受注は当日出荷対象",
      },
      {
        id: "ORD-261205-098",
        mall: "mercari",
        mallOrderNo: "m99201847261",
        orderedAt: "2026-12-05 16:40",
        customerName: "中村 大輔",
        zip: "060-0005",
        address: "北海道札幌市中央区北5条西4-7",
        phone: "011-555-0177",
        sku: "NB-TOWEL-IMABARI",
        qty: 2,
        unitPrice: 4400,
        status: "shipped",
        carrier: "sagawa",
        trackingNo: "3620-1182-9045",
        memo: "出荷完了・追跡番号通知済み",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "orders",
      orders: createSampleOrders(),
      inventory: createSampleInventory(),
      orderFilters: {
        query: "",
        mall: "all",
        status: "all",
      },
      inventoryFilters: {
        query: "",
        alertOnly: "all",
      },
      shippingCarrierFilter: "all",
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
        orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
        inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
        orderFilters: { ...base.orderFilters, ...(parsed.orderFilters || {}) },
        inventoryFilters: { ...base.inventoryFilters, ...(parsed.inventoryFilters || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB helpers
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
          if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.inventory)) {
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

  function nowStamp() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  function getItemBySku(sku) {
    return state.inventory.find((item) => item.sku === sku) || null
  }

  // Allocated qty = orders in allocated or ready status
  function getAllocatedQty(sku) {
    let sum = 0
    for (const o of state.orders) {
      if (o.sku === sku && (o.status === "allocated" || o.status === "ready")) {
        sum += Number(o.qty) || 0
      }
    }
    return sum
  }

  function getStockInfo(item) {
    const physical = Math.max(0, Number(item.physicalStock) || 0)
    const allocated = getAllocatedQty(item.sku)
    const freeStock = physical - allocated
    const safety = Math.max(0, Number(item.safetyStock) || 0)
    let level = "ok"
    if (freeStock <= 0) level = "out"
    else if (freeStock <= safety) level = "low"
    return { physical, allocated, freeStock, safety, level }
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

  // Modal helpers
  function openModal(html) {
    const root = document.getElementById("modal-root")
    root.innerHTML = `<div class="modal-card">${html}</div>`
    root.classList.remove("hidden")
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    const closeBtn = root.querySelector(".modal-close")
    if (closeBtn) closeBtn.addEventListener("click", closeModal)
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  // Tab 1: Multi-mall Orders
  function renderOrdersTab() {
    const panel = document.getElementById("tab-orders")
    const totalAmount = state.orders.reduce(
      (acc, o) => acc + (Number(o.qty) || 0) * (Number(o.unitPrice) || 0),
      0,
    )
    const unshippedCount = state.orders.filter((o) => o.status !== "shipped").length
    const holdCount = state.orders.filter((o) => o.status === "hold").length
    const alertStockCount = state.inventory.filter((it) => getStockInfo(it).level !== "ok").length

    const of = state.orderFilters
    const q = (of.query || "").trim().toLowerCase()
    const filtered = state.orders.filter((o) => {
      if (of.mall !== "all" && o.mall !== of.mall) return false
      if (of.status !== "all" && o.status !== of.status) return false
      if (q) {
        const item = getItemBySku(o.sku)
        const hay =
          `${o.id} ${o.mallOrderNo} ${o.customerName} ${o.sku} ${item ? item.name : ""} ${o.address} ${o.memo}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">受注件数（全モール）</div>
          <div class="kpi-value primary">${state.orders.length} 件</div>
          <div class="kpi-sub">未出荷 ${unshippedCount} 件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">受注合計金額</div>
          <div class="kpi-value">${formatYen(totalAmount)}</div>
          <div class="kpi-sub">楽天・Amazon・自社EC等</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">確認待ち（保留）</div>
          <div class="kpi-value ${holdCount > 0 ? "danger" : "success"}">${holdCount} 件</div>
          <div class="kpi-sub">住所不備・備考要確認</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">安全在庫アラート</div>
          <div class="kpi-value ${alertStockCount > 0 ? "warning" : "success"}">${alertStockCount} SKU</div>
          <div class="kpi-sub">フリー在庫が安全在庫以下</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">複数モール受注一覧</h2>
            <p class="card-subtitle">楽天・Amazon・自社EC・Yahoo!等の受注を1画面で集約し、在庫引当から出荷指示まで進めます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-accent btn-sm" id="btn-batch-allocate">新規受注を一括引当</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-new-order">＋ 受注を手動登録</button>
          </div>
        </div>

        <div class="filter-bar">
          <input
            type="text"
            id="ord-search-input"
            class="form-input"
            placeholder="受注番号・顧客名・SKU・商品名・メモで検索..."
            value="${escapeHtml(of.query)}"
          />
          <select id="ord-mall-filter" class="form-select">
            <option value="all" ${of.mall === "all" ? "selected" : ""}>すべてのモール</option>
            ${Object.entries(MALL_META)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${of.mall === k ? "selected" : ""}>${v.label}</option>`,
              )
              .join("")}
          </select>
          <select id="ord-status-filter" class="form-select">
            <option value="all" ${of.status === "all" ? "selected" : ""}>すべてのステータス</option>
            ${Object.entries(ORDER_STATUS_META)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${of.status === k ? "selected" : ""}>${v.label}</option>`,
              )
              .join("")}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する受注がありません</h3>
            <p>検索条件を変更するか、新規受注を登録してください。</p>
          </div>
        `
            : `
          <div class="item-list">
            ${filtered
              .map((o) => {
                const mall = MALL_META[o.mall] || { label: o.mall, badgeClass: "badge-tag" }
                const st = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.new
                const item = getItemBySku(o.sku)
                const subtotal = (Number(o.qty) || 0) * (Number(o.unitPrice) || 0)
                const carrier = CARRIER_META[o.carrier] ? CARRIER_META[o.carrier].label : o.carrier
                return `
                  <article class="list-card ${o.status === "hold" ? "is-alert" : ""}">
                    <div class="list-card-top">
                      <div class="list-title-wrap">
                        <span class="badge ${mall.badgeClass}">${mall.label}</span>
                        <span class="badge ${st.badgeClass}">${st.label}</span>
                        <h3 class="list-title">${escapeHtml(o.customerName)} 様（${escapeHtml(o.id)}）</h3>
                      </div>
                      <strong>${formatYen(subtotal)}</strong>
                    </div>
                    <div class="list-meta">
                      <span>モール注文番号：<strong>${escapeHtml(o.mallOrderNo)}</strong></span>
                      <span>受注日時：${escapeHtml(o.orderedAt)}</span>
                      <span>商品：<strong>${escapeHtml(item ? item.name : o.sku)}</strong> × <strong>${o.qty}</strong></span>
                      <span>SKU：<code>${escapeHtml(o.sku)}</code></span>
                      <span>配送：${escapeHtml(carrier)}</span>
                    </div>
                    <div class="list-meta">
                      <span>送付先：〒${escapeHtml(o.zip)} ${escapeHtml(o.address)}（TEL: ${escapeHtml(o.phone)}）</span>
                    </div>
                    ${o.memo ? `<p class="list-note">備考：${escapeHtml(o.memo)}</p>` : ""}
                    <div class="list-actions">
                      ${
                        o.status === "new" || o.status === "hold"
                          ? `<button type="button" class="btn btn-primary btn-sm" data-ord-action="allocate" data-id="${escapeHtml(o.id)}">在庫引当する</button>`
                          : ""
                      }
                      ${
                        o.status === "allocated"
                          ? `<button type="button" class="btn btn-accent btn-sm" data-ord-action="ready" data-id="${escapeHtml(o.id)}">出荷指示へ進める</button>`
                          : ""
                      }
                      ${
                        o.status === "ready"
                          ? `<button type="button" class="btn btn-sm" data-ord-action="goto-shipping" data-id="${escapeHtml(o.id)}">🚚 出荷画面で確認</button>`
                          : ""
                      }
                      <button type="button" class="btn btn-sm" data-ord-action="edit" data-id="${escapeHtml(o.id)}">編集</button>
                      <button type="button" class="btn btn-danger btn-sm" data-ord-action="delete" data-id="${escapeHtml(o.id)}">削除</button>
                    </div>
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document.getElementById("btn-new-order").addEventListener("click", () => openOrderModal(null))
    document.getElementById("btn-batch-allocate").addEventListener("click", () => {
      let count = 0
      for (const o of state.orders) {
        if (o.status === "new") {
          const item = getItemBySku(o.sku)
          if (item && getStockInfo(item).freeStock >= Number(o.qty)) {
            o.status = "allocated"
            count += 1
          }
        }
      }
      if (count > 0) {
        persistState()
        renderAll()
        showToast(`新規受注 ${count} 件の在庫引当を完了しました`)
      } else {
        showToast("引当可能な新規受注がありません（在庫不足または対象0件）")
      }
    })

    document.getElementById("ord-search-input").addEventListener("input", (e) => {
      state.orderFilters.query = e.target.value
      renderOrdersTab()
    })
    document.getElementById("ord-mall-filter").addEventListener("change", (e) => {
      state.orderFilters.mall = e.target.value
      renderOrdersTab()
    })
    document.getElementById("ord-status-filter").addEventListener("change", (e) => {
      state.orderFilters.status = e.target.value
      renderOrdersTab()
    })

    panel.querySelectorAll("[data-ord-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-ord-action")
        const id = btn.getAttribute("data-id")
        const order = state.orders.find((o) => o.id === id)
        if (!order) return

        if (action === "allocate") {
          const item = getItemBySku(order.sku)
          if (item && getStockInfo(item).freeStock < Number(order.qty)) {
            showToast(
              `SKU「${order.sku}」のフリー在庫が不足しています。在庫タブで入庫してください。`,
            )
            return
          }
          order.status = "allocated"
          persistState()
          renderAll()
          showToast(`受注 ${order.id} を「在庫引当済」にしました`)
        } else if (action === "ready") {
          order.status = "ready"
          persistState()
          renderAll()
          showToast(`受注 ${order.id} を「出荷指示済」へ進めました`)
        } else if (action === "goto-shipping") {
          switchTab("shipping")
        } else if (action === "edit") {
          openOrderModal(id)
        } else if (action === "delete") {
          if (!window.confirm(`受注「${order.id}」を削除しますか？`)) return
          state.orders = state.orders.filter((o) => o.id !== id)
          persistState()
          renderAll()
          showToast("受注を削除しました")
        }
      })
    })
  }

  function openOrderModal(orderId) {
    const existing = orderId ? state.orders.find((o) => o.id === orderId) : null
    const defaultSku = state.inventory[0] ? state.inventory[0].sku : ""
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${existing ? "受注データを編集" : "新規受注を手動登録"}</h3>
        <button type="button" class="modal-close" aria-label="閉じる">×</button>
      </div>
      <form id="order-editor-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="oe-mall">受注モール</label>
            <select id="oe-mall" class="form-select">
              ${Object.entries(MALL_META)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${existing && existing.mall === k ? "selected" : ""}>${v.label}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="oe-mall-no">モール注文番号</label>
            <input type="text" id="oe-mall-no" class="form-input" required value="${escapeHtml(existing ? existing.mallOrderNo : `EC-${Math.floor(10000 + Math.random() * 90000)}`)}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="oe-customer">購入者氏名・法人名</label>
            <input type="text" id="oe-customer" class="form-input" required value="${escapeHtml(existing ? existing.customerName : "")}" placeholder="例：山田 太郎" />
          </div>
          <div class="form-group">
            <label class="form-label" for="oe-phone">電話番号</label>
            <input type="text" id="oe-phone" class="form-input" value="${escapeHtml(existing ? existing.phone : "052-555-0100")}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="oe-zip">郵便番号</label>
            <input type="text" id="oe-zip" class="form-input" value="${escapeHtml(existing ? existing.zip : "460-0008")}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="oe-address">送付先住所</label>
            <input type="text" id="oe-address" class="form-input" required value="${escapeHtml(existing ? existing.address : "")}" placeholder="愛知県名古屋市中区栄..." />
          </div>
        </div>
        <div class="form-row-3">
          <div class="form-group">
            <label class="form-label" for="oe-sku">商品（SKU）</label>
            <select id="oe-sku" class="form-select">
              ${state.inventory
                .map(
                  (it) =>
                    `<option value="${escapeHtml(it.sku)}" ${(existing ? existing.sku : defaultSku) === it.sku ? "selected" : ""}>${escapeHtml(it.sku)}：${escapeHtml(it.name)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="oe-qty">数量</label>
            <input type="number" id="oe-qty" class="form-input" min="1" required value="${existing ? existing.qty : 1}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="oe-carrier">配送業者</label>
            <select id="oe-carrier" class="form-select">
              ${Object.entries(CARRIER_META)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${existing && existing.carrier === k ? "selected" : ""}>${v.label}</option>`,
                )
                .join("")}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="oe-status">ステータス</label>
            <select id="oe-status" class="form-select">
              ${Object.entries(ORDER_STATUS_META)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${(existing ? existing.status : "new") === k ? "selected" : ""}>${v.label}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="oe-tracking">送り状番号（任意）</label>
            <input type="text" id="oe-tracking" class="form-input" value="${escapeHtml(existing ? existing.trackingNo : "")}" placeholder="出荷指示タブで自動採番も可" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="oe-memo">備考・配送指示メモ</label>
          <textarea id="oe-memo" class="form-textarea">${escapeHtml(existing ? existing.memo : "")}</textarea>
        </div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="btn-cancel-order">キャンセル</button>
          <button type="submit" class="btn btn-primary">${existing ? "更新する" : "受注を登録"}</button>
        </div>
      </form>
    `)

    document.getElementById("btn-cancel-order").addEventListener("click", closeModal)
    document.getElementById("order-editor-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const sku = document.getElementById("oe-sku").value
      const item = getItemBySku(sku)
      const payload = {
        mall: document.getElementById("oe-mall").value,
        mallOrderNo: document.getElementById("oe-mall-no").value.trim(),
        customerName: document.getElementById("oe-customer").value.trim(),
        phone: document.getElementById("oe-phone").value.trim(),
        zip: document.getElementById("oe-zip").value.trim(),
        address: document.getElementById("oe-address").value.trim(),
        sku,
        qty: Math.max(1, Number(document.getElementById("oe-qty").value) || 1),
        unitPrice: item ? item.unitPrice : existing ? existing.unitPrice : 0,
        carrier: document.getElementById("oe-carrier").value,
        status: document.getElementById("oe-status").value,
        trackingNo: document.getElementById("oe-tracking").value.trim(),
        memo: document.getElementById("oe-memo").value.trim(),
      }
      if (existing) {
        Object.assign(existing, payload)
        showToast("受注データを更新しました")
      } else {
        const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "")
        state.orders.unshift({
          id: `ORD-${stamp}-${String(Math.floor(100 + Math.random() * 900))}`,
          orderedAt: nowStamp(),
          ...payload,
        })
        showToast("新規受注を登録しました")
      }
      persistState()
      closeModal()
      renderAll()
    })
  }

  // Tab 2: Unified Inventory & Safety Stock Alert
  function renderInventoryTab() {
    const panel = document.getElementById("tab-inventory")
    const enriched = state.inventory.map((it) => ({ item: it, info: getStockInfo(it) }))
    const lowItems = enriched.filter((e) => e.info.level === "low")
    const outItems = enriched.filter((e) => e.info.level === "out")
    const totalPhysical = enriched.reduce((acc, e) => acc + e.info.physical, 0)
    const totalAllocated = enriched.reduce((acc, e) => acc + e.info.allocated, 0)

    const invF = state.inventoryFilters
    const q = (invF.query || "").trim().toLowerCase()
    const filtered = enriched.filter(({ item, info }) => {
      if (invF.alertOnly === "alert" && info.level === "ok") return false
      if (q) {
        const hay =
          `${item.sku} ${item.name} ${item.category} ${item.location} ${item.malls}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">管理SKU数</div>
          <div class="kpi-value primary">${state.inventory.length} SKU</div>
          <div class="kpi-sub">複数モール共通在庫</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">倉庫実在庫 合計</div>
          <div class="kpi-value">${totalPhysical.toLocaleString("ja-JP")} 点</div>
          <div class="kpi-sub">引当済 ${totalAllocated.toLocaleString("ja-JP")} 点</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">安全在庫割れ</div>
          <div class="kpi-value ${lowItems.length > 0 ? "warning" : "success"}">${lowItems.length} SKU</div>
          <div class="kpi-sub">発注・補充の検討対象</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">欠品（フリー在庫0以下）</div>
          <div class="kpi-value ${outItems.length > 0 ? "danger" : "success"}">${outItems.length} SKU</div>
          <div class="kpi-sub">売り越し防止アラート</div>
        </div>
      </div>

      ${
        lowItems.length + outItems.length > 0
          ? `
        <div class="alert-box">
          <strong>安全在庫アラート（${lowItems.length + outItems.length} SKU）：</strong>
          ${[...outItems, ...lowItems]
            .map(
              ({ item, info }) =>
                `${escapeHtml(item.name)}（フリー在庫 ${info.freeStock} / 安全在庫 ${info.safety}）`,
            )
            .join(" ／ ")}
        </div>
      `
          : `
        <div class="alert-box ok">
          <strong>在庫ステータス良好：</strong> すべてのSKUでフリー在庫が安全在庫数を上回っています。
        </div>
      `
      }

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">在庫一元管理・安全在庫アラート</h2>
            <p class="card-subtitle">「フリー在庫 ＝ 実在庫 − 引当済」を自動計算し、全モールの売り越しを防ぎます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-item">＋ 商品SKUを追加</button>
        </div>

        <div class="filter-bar">
          <input
            type="text"
            id="inv-search-input"
            class="form-input"
            placeholder="SKU・商品名・ロケーション・出品モールで検索..."
            value="${escapeHtml(invF.query)}"
          />
          <select id="inv-alert-filter" class="form-select">
            <option value="all" ${invF.alertOnly === "all" ? "selected" : ""}>すべての商品</option>
            <option value="alert" ${invF.alertOnly === "alert" ? "selected" : ""}>アラート対象のみ</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する商品がありません</h3>
            <p>検索条件を変更するか、新しいSKUを登録してください。</p>
          </div>
        `
            : `
          <div class="item-list">
            ${filtered
              .map(({ item, info }) => {
                const badgeClass =
                  info.level === "out"
                    ? "badge-stock-out"
                    : info.level === "low"
                      ? "badge-stock-low"
                      : "badge-stock-ok"
                const badgeText =
                  info.level === "out"
                    ? "欠品・売り越し注意"
                    : info.level === "low"
                      ? "安全在庫割れ"
                      : "在庫適正"
                const cardClass =
                  info.level === "out" ? "is-alert" : info.level === "low" ? "is-warn" : ""
                return `
                  <article class="list-card ${cardClass}">
                    <div class="list-card-top">
                      <div class="list-title-wrap">
                        <span class="badge ${badgeClass}">${badgeText}</span>
                        <span class="badge badge-tag">${escapeHtml(item.sku)}</span>
                        <h3 class="list-title">${escapeHtml(item.name)}</h3>
                      </div>
                      <strong>${formatYen(item.unitPrice)}</strong>
                    </div>

                    <div class="stock-meter-wrap">
                      <div class="stock-metric">
                        <span class="stock-metric-label">倉庫 実在庫</span>
                        <span class="stock-metric-val">${info.physical}</span>
                      </div>
                      <div class="stock-metric">
                        <span class="stock-metric-label">受注 引当済</span>
                        <span class="stock-metric-val">${info.allocated}</span>
                      </div>
                      <div class="stock-metric">
                        <span class="stock-metric-label">フリー在庫（販売可）</span>
                        <span class="stock-metric-val ${info.level === "out" ? "danger" : info.level === "low" ? "warning" : "success"}">${info.freeStock}</span>
                      </div>
                      <div class="stock-metric">
                        <span class="stock-metric-label">安全在庫（発注点）</span>
                        <span class="stock-metric-val">${info.safety}</span>
                      </div>
                    </div>

                    <div class="list-meta">
                      <span>棚番：<strong>${escapeHtml(item.location || "-")}</strong></span>
                      <span>カテゴリ：${escapeHtml(item.category || "-")}</span>
                      <span>連動モール：<strong>${escapeHtml(item.malls || "-")}</strong></span>
                      <span>更新日：${escapeHtml(item.updatedAt || "-")}</span>
                    </div>

                    <div class="list-actions">
                      <button type="button" class="btn btn-accent btn-sm" data-inv-action="add10" data-sku="${escapeHtml(item.sku)}">＋10 入庫</button>
                      <button type="button" class="btn btn-sm" data-inv-action="add1" data-sku="${escapeHtml(item.sku)}">＋1</button>
                      <button type="button" class="btn btn-sm" data-inv-action="sub1" data-sku="${escapeHtml(item.sku)}">−1</button>
                      <button type="button" class="btn btn-sm" data-inv-action="edit" data-sku="${escapeHtml(item.sku)}">設定・棚卸</button>
                      <button type="button" class="btn btn-danger btn-sm" data-inv-action="delete" data-sku="${escapeHtml(item.sku)}">削除</button>
                    </div>
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document
      .getElementById("btn-new-item")
      .addEventListener("click", () => openInventoryModal(null))
    document.getElementById("inv-search-input").addEventListener("input", (e) => {
      state.inventoryFilters.query = e.target.value
      renderInventoryTab()
    })
    document.getElementById("inv-alert-filter").addEventListener("change", (e) => {
      state.inventoryFilters.alertOnly = e.target.value
      renderInventoryTab()
    })

    panel.querySelectorAll("[data-inv-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-inv-action")
        const sku = btn.getAttribute("data-sku")
        const item = getItemBySku(sku)
        if (!item) return
        const today = new Date().toISOString().slice(0, 10)
        if (action === "add10") {
          item.physicalStock = Number(item.physicalStock) + 10
          item.updatedAt = today
          persistState()
          renderAll()
          showToast(`${item.sku} を +10 入庫しました`)
        } else if (action === "add1") {
          item.physicalStock = Number(item.physicalStock) + 1
          item.updatedAt = today
          persistState()
          renderAll()
        } else if (action === "sub1") {
          item.physicalStock = Math.max(0, Number(item.physicalStock) - 1)
          item.updatedAt = today
          persistState()
          renderAll()
        } else if (action === "edit") {
          openInventoryModal(sku)
        } else if (action === "delete") {
          if (!window.confirm(`商品SKU「${item.sku}」を削除しますか？`)) return
          state.inventory = state.inventory.filter((it) => it.sku !== sku)
          persistState()
          renderAll()
          showToast("商品SKUを削除しました")
        }
      })
    })
  }

  function openInventoryModal(sku) {
    const existing = sku ? getItemBySku(sku) : null
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${existing ? "商品在庫・安全在庫を編集" : "新規商品SKUを登録"}</h3>
        <button type="button" class="modal-close" aria-label="閉じる">×</button>
      </div>
      <form id="inv-editor-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ie-sku">商品コード（SKU）</label>
            <input type="text" id="ie-sku" class="form-input" required value="${escapeHtml(existing ? existing.sku : "")}" ${existing ? "readonly" : ""} placeholder="例：NB-MUG-500-WHT" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ie-category">カテゴリ</label>
            <input type="text" id="ie-category" class="form-input" value="${escapeHtml(existing ? existing.category : "キッチン雑貨")}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="ie-name">商品名</label>
          <input type="text" id="ie-name" class="form-input" required value="${escapeHtml(existing ? existing.name : "")}" placeholder="例：真空断熱ステンレスマグ 500ml" />
        </div>
        <div class="form-row-3">
          <div class="form-group">
            <label class="form-label" for="ie-price">販売単価（円）</label>
            <input type="number" id="ie-price" class="form-input" min="0" required value="${existing ? existing.unitPrice : 2500}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ie-stock">実在庫数</label>
            <input type="number" id="ie-stock" class="form-input" min="0" required value="${existing ? existing.physicalStock : 20}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ie-safety">安全在庫数</label>
            <input type="number" id="ie-safety" class="form-input" min="0" required value="${existing ? existing.safetyStock : 10}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ie-loc">倉庫ロケーション（棚番）</label>
            <input type="text" id="ie-loc" class="form-input" value="${escapeHtml(existing ? existing.location : "A-01-1")}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ie-malls">連動出品モール</label>
            <input type="text" id="ie-malls" class="form-input" value="${escapeHtml(existing ? existing.malls : "楽天 / Amazon / 自社EC")}" />
          </div>
        </div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="btn-cancel-inv">キャンセル</button>
          <button type="submit" class="btn btn-primary">${existing ? "更新する" : "商品を登録"}</button>
        </div>
      </form>
    `)

    document.getElementById("btn-cancel-inv").addEventListener("click", closeModal)
    document.getElementById("inv-editor-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const newSku = document.getElementById("ie-sku").value.trim()
      if (!newSku) return
      const today = new Date().toISOString().slice(0, 10)
      const data = {
        sku: newSku,
        name: document.getElementById("ie-name").value.trim(),
        category: document.getElementById("ie-category").value.trim() || "一般",
        unitPrice: Math.max(0, Number(document.getElementById("ie-price").value) || 0),
        physicalStock: Math.max(0, Number(document.getElementById("ie-stock").value) || 0),
        safetyStock: Math.max(0, Number(document.getElementById("ie-safety").value) || 0),
        location: document.getElementById("ie-loc").value.trim() || "-",
        malls: document.getElementById("ie-malls").value.trim() || "-",
        updatedAt: today,
      }
      if (existing) {
        Object.assign(existing, data)
        showToast("商品在庫を更新しました")
      } else {
        if (getItemBySku(newSku)) {
          showToast("同じSKUコードが既に存在します。")
          return
        }
        state.inventory.unshift(data)
        showToast("新規商品SKUを登録しました")
      }
      persistState()
      closeModal()
      renderAll()
    })
  }

  // Tab 3: Shipping Instructions & Waybill CSV Export
  function renderShippingTab() {
    const panel = document.getElementById("tab-shipping")
    const carrierFilter = state.shippingCarrierFilter || "all"

    const shipTargets = state.orders.filter((o) => {
      if (o.status !== "allocated" && o.status !== "ready") return false
      if (carrierFilter !== "all" && o.carrier !== carrierFilter) return false
      return true
    })

    const readyCount = shipTargets.filter((o) => o.status === "ready").length
    const allocatedCount = shipTargets.filter((o) => o.status === "allocated").length
    const shippedCount = state.orders.filter((o) => o.status === "shipped").length

    // Picking summary grouped by SKU
    const pickingMap = new Map()
    for (const o of shipTargets) {
      const prev = pickingMap.get(o.sku) || 0
      pickingMap.set(o.sku, prev + (Number(o.qty) || 0))
    }

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">出荷対象合計</div>
          <div class="kpi-value primary">${shipTargets.length} 件</div>
          <div class="kpi-sub">引当済＋出荷指示済</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">出荷指示済（CSV出力可）</div>
          <div class="kpi-value warning">${readyCount} 件</div>
          <div class="kpi-sub">送り状発行待ち</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">引当済（指示待ち）</div>
          <div class="kpi-value">${allocatedCount} 件</div>
          <div class="kpi-sub">出荷指示へ昇格可能</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">出荷完了済</div>
          <div class="kpi-value success">${shippedCount} 件</div>
          <div class="kpi-sub">実在庫減算済</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">出荷指示・送り状CSV出力</h2>
            <p class="card-subtitle">配送業者別に送り状番号を採番し、B2クラウド／e飛伝III／クリックポスト向けのUTF-8 BOM付CSVを出力します。</p>
          </div>
          <div class="btn-row">
            <select id="ship-carrier-filter" class="form-select" style="width:auto;">
              <option value="all" ${carrierFilter === "all" ? "selected" : ""}>すべての配送業者</option>
              ${Object.entries(CARRIER_META)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${carrierFilter === k ? "selected" : ""}>${v.label}</option>`,
                )
                .join("")}
            </select>
            <button type="button" class="btn btn-sm" id="btn-auto-tracking">未採番の送り状番号を仮採番</button>
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-waybill-csv">送り状CSVを出力（BOM付）</button>
          </div>
        </div>

        ${
          shipTargets.length === 0
            ? `
          <div class="empty-state">
            <h3>現在の出荷対象受注はありません</h3>
            <p>「複数モール受注」タブで受注を「在庫引当済」または「出荷指示済」に進めると、ここに表示されます。</p>
          </div>
        `
            : `
          <div class="item-list">
            ${shipTargets
              .map((o) => {
                const mall = MALL_META[o.mall] || { label: o.mall, badgeClass: "badge-tag" }
                const st = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.allocated
                const item = getItemBySku(o.sku)
                return `
                  <article class="list-card">
                    <div class="list-card-top">
                      <div class="list-title-wrap">
                        <span class="badge ${mall.badgeClass}">${mall.label}</span>
                        <span class="badge ${st.badgeClass}">${st.label}</span>
                        <h3 class="list-title">${escapeHtml(o.customerName)} 様（${escapeHtml(o.id)}）</h3>
                      </div>
                      <span class="badge badge-tag">棚番：${escapeHtml(item ? item.location : "-")}</span>
                    </div>

                    <div class="list-meta">
                      <span>商品：<strong>${escapeHtml(item ? item.name : o.sku)}</strong> × <strong>${o.qty}</strong></span>
                      <span>〒${escapeHtml(o.zip)} ${escapeHtml(o.address)}（TEL: ${escapeHtml(o.phone)}）</span>
                    </div>

                    <div class="form-row">
                      <div>
                        <label class="form-label">配送業者</label>
                        <select class="form-select js-ship-carrier" data-id="${escapeHtml(o.id)}">
                          ${Object.entries(CARRIER_META)
                            .map(
                              ([k, v]) =>
                                `<option value="${k}" ${o.carrier === k ? "selected" : ""}>${v.label}</option>`,
                            )
                            .join("")}
                        </select>
                      </div>
                      <div>
                        <label class="form-label">送り状番号（追跡番号）</label>
                        <input
                          type="text"
                          class="form-input js-ship-tracking"
                          data-id="${escapeHtml(o.id)}"
                          value="${escapeHtml(o.trackingNo || "")}"
                          placeholder="例：4910-8821-3301"
                        />
                      </div>
                    </div>

                    <div class="list-actions">
                      ${
                        o.status === "allocated"
                          ? `<button type="button" class="btn btn-sm" data-ship-action="mark-ready" data-id="${escapeHtml(o.id)}">出荷指示済にする</button>`
                          : ""
                      }
                      <button type="button" class="btn btn-primary btn-sm" data-ship-action="complete" data-id="${escapeHtml(o.id)}">出荷完了（実在庫を減算）</button>
                    </div>
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>

      <div class="card">
        <h3 class="card-title">倉庫ピッキング集計リスト（出荷対象分）</h3>
        <p class="card-subtitle">出荷待ち・出荷指示済の受注をSKUごとに合算した棚出し用リストです。</p>
        ${
          pickingMap.size === 0
            ? `<p class="form-hint" style="margin-top:10px;">ピッキング対象の商品はありません。</p>`
            : `
          <div class="table-scroll" style="margin-top:10px;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>棚番</th>
                  <th>SKU</th>
                  <th>商品名</th>
                  <th>ピッキング合計数</th>
                  <th>現在実在庫</th>
                </tr>
              </thead>
              <tbody>
                ${Array.from(pickingMap.entries())
                  .map(([sku, qty]) => {
                    const item = getItemBySku(sku)
                    return `
                      <tr>
                        <td><strong>${escapeHtml(item ? item.location : "-")}</strong></td>
                        <td><code>${escapeHtml(sku)}</code></td>
                        <td>${escapeHtml(item ? item.name : "マスタ未登録")}</td>
                        <td><strong>${qty} 点</strong></td>
                        <td>${item ? item.physicalStock : 0} 点</td>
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

    document.getElementById("ship-carrier-filter").addEventListener("change", (e) => {
      state.shippingCarrierFilter = e.target.value
      persistState()
      renderShippingTab()
    })

    document.getElementById("btn-auto-tracking").addEventListener("click", () => {
      let updated = 0
      for (const o of shipTargets) {
        if (!o.trackingNo) {
          const prefix = (CARRIER_META[o.carrier] && CARRIER_META[o.carrier].prefix) || "4910"
          const mid = String(Math.floor(1000 + Math.random() * 9000))
          const tail = String(Math.floor(1000 + Math.random() * 9000))
          o.trackingNo = `${prefix}-${mid}-${tail}`
          if (o.status === "allocated") o.status = "ready"
          updated += 1
        }
      }
      if (updated > 0) {
        persistState()
        renderAll()
        showToast(`${updated} 件に送り状番号を仮採番しました`)
      } else {
        showToast("未採番の対象受注はありません")
      }
    })

    document.getElementById("btn-export-waybill-csv").addEventListener("click", () => {
      if (shipTargets.length === 0) {
        showToast("出力対象の出荷データがありません")
        return
      }
      const escCsv = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const headers = [
        "お客様管理番号",
        "モール名",
        "モール注文番号",
        "配送業者",
        "送り状番号",
        "お届け先郵便番号",
        "お届け先住所",
        "お届け先名",
        "お届け先電話番号",
        "品名（SKU・数量）",
        "配送メモ",
      ]
      const rows = shipTargets.map((o) => {
        const mall = MALL_META[o.mall] ? MALL_META[o.mall].label : o.mall
        const carrier = CARRIER_META[o.carrier] ? CARRIER_META[o.carrier].label : o.carrier
        const item = getItemBySku(o.sku)
        const productText = `${item ? item.name : o.sku} ×${o.qty}`
        return [
          o.id,
          mall,
          o.mallOrderNo,
          carrier,
          o.trackingNo || "",
          o.zip,
          o.address,
          o.customerName,
          o.phone,
          productText,
          o.memo || "",
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(escCsv).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`nextengine-daitai-waybill-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast(`送り状CSV（${shipTargets.length}件・UTF-8 BOM付）を出力しました`)
    })

    panel.querySelectorAll(".js-ship-carrier").forEach((el) => {
      el.addEventListener("change", (e) => {
        const o = state.orders.find((x) => x.id === e.target.getAttribute("data-id"))
        if (!o) return
        o.carrier = e.target.value
        persistState()
        showToast("配送業者を変更しました")
      })
    })

    panel.querySelectorAll(".js-ship-tracking").forEach((el) => {
      el.addEventListener("change", (e) => {
        const o = state.orders.find((x) => x.id === e.target.getAttribute("data-id"))
        if (!o) return
        o.trackingNo = e.target.value.trim()
        persistState()
        showToast("送り状番号を保存しました")
      })
    })

    panel.querySelectorAll("[data-ship-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-ship-action")
        const id = btn.getAttribute("data-id")
        const order = state.orders.find((x) => x.id === id)
        if (!order) return

        if (action === "mark-ready") {
          order.status = "ready"
          persistState()
          renderAll()
          showToast(`受注 ${order.id} を「出荷指示済」にしました`)
        } else if (action === "complete") {
          if (
            !window.confirm(
              `受注 ${order.id} を出荷完了にし、実在庫を ${order.qty} 点減算しますか？`,
            )
          ) {
            return
          }
          const item = getItemBySku(order.sku)
          if (item) {
            item.physicalStock = Math.max(0, Number(item.physicalStock) - Number(order.qty))
            item.updatedAt = new Date().toISOString().slice(0, 10)
          }
          order.status = "shipped"
          persistState()
          renderAll()
          showToast(`受注 ${order.id} の出荷を完了し、実在庫を減算しました`)
        }
      })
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
            受注一覧・在庫一覧の全件を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-orders-csv">受注一覧CSVをダウンロード</button>
            <button type="button" class="btn btn-sm" id="btn-export-inventory-csv">在庫一覧CSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            複数モール受注・商品在庫マスタ・出荷指示設定をまとめてJSON形式で保存・復元できます。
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
            日本EC企業向けのサンプル受注6件・在庫SKU6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件ずつを復元</button>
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

    const escCsv = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-orders-csv").addEventListener("click", () => {
      const headers = [
        "受注ID",
        "モール",
        "モール注文番号",
        "受注日時",
        "購入者名",
        "郵便番号",
        "住所",
        "電話番号",
        "SKU",
        "商品名",
        "数量",
        "単価",
        "小計",
        "ステータス",
        "配送業者",
        "送り状番号",
        "備考",
      ]
      const rows = state.orders.map((o) => {
        const mall = MALL_META[o.mall] ? MALL_META[o.mall].label : o.mall
        const st = ORDER_STATUS_META[o.status] ? ORDER_STATUS_META[o.status].label : o.status
        const carrier = CARRIER_META[o.carrier] ? CARRIER_META[o.carrier].label : o.carrier
        const item = getItemBySku(o.sku)
        return [
          o.id,
          mall,
          o.mallOrderNo,
          o.orderedAt,
          o.customerName,
          o.zip,
          o.address,
          o.phone,
          o.sku,
          item ? item.name : "",
          o.qty,
          o.unitPrice,
          (Number(o.qty) || 0) * (Number(o.unitPrice) || 0),
          st,
          carrier,
          o.trackingNo,
          o.memo,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(escCsv).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`nextengine-daitai-orders-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("受注一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-inventory-csv").addEventListener("click", () => {
      const headers = [
        "SKU",
        "商品名",
        "カテゴリ",
        "販売単価",
        "倉庫実在庫",
        "引当済数",
        "フリー在庫",
        "安全在庫",
        "棚番",
        "連動モール",
        "更新日",
      ]
      const rows = state.inventory.map((it) => {
        const info = getStockInfo(it)
        return [
          it.sku,
          it.name,
          it.category,
          it.unitPrice,
          info.physical,
          info.allocated,
          info.freeStock,
          info.safety,
          it.location,
          it.malls,
          it.updatedAt,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(escCsv).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`nextengine-daitai-inventory-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("在庫一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `nextengine-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.inventory)) {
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
      if (!window.confirm("現在の受注・在庫データをサンプル6件ずつで上書き復元しますか？")) {
        return
      }
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全受注と全商品在庫を0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.orders = []
      state.inventory = []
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
    if (tabName === "orders") renderOrdersTab()
    if (tabName === "inventory") renderInventoryTab()
    if (tabName === "shipping") renderShippingTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderOrdersTab()
    renderInventoryTab()
    renderShippingTab()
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
