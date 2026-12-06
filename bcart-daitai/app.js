;(() => {
  "use strict"

  const APP_ID = "bcart-daitai"
  const ACTIONS = {}
  const INPUTS = {}
  const TAB_RENDERERS = {
    orders: renderOrdersTab,
    pricing: renderPricingTab,
    "order-sim": renderSimTab,
  }
  const DATA_CSV_DESC =
    "受注明細・取引先別掛率・取引先別卸価格表を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。"
  const DATA_JSON_DESC =
    "取引先・商品・特別価格・受注・Web発注カートをまとめてJSON形式で保存・復元できます。"

  const TAX_RATE = 0.1
  const FREE_SHIPPING_FROM = 50000
  const SHIPPING_FEE = 1500
  const ORDER_FLOW = ["受付", "出荷準備中", "出荷済", "請求済", "入金済"]
  const STATUS_BADGE = {
    受付: "badge-gray",
    出荷準備中: "badge-amber",
    出荷済: "badge-blue",
    請求済: "badge-primary",
    入金済: "badge-green",
  }
  const RANKS = ["S", "A", "B", "C"]
  const TERMS = [
    { value: "eom_next_eom", label: "月末締め 翌月末払い", closeDay: 31, payMonths: 1, payDay: 31 },
    {
      value: "d20_next_d10",
      label: "20日締め 翌月10日払い",
      closeDay: 20,
      payMonths: 1,
      payDay: 10,
    },
    { value: "d15_next_eom", label: "15日締め 翌月末払い", closeDay: 15, payMonths: 1, payDay: 31 },
    {
      value: "eom_next2_d10",
      label: "月末締め 翌々月10日払い",
      closeDay: 31,
      payMonths: 2,
      payDay: 10,
    },
    { value: "prepaid", label: "前払い（掛売なし）", closeDay: 31, payMonths: 0, payDay: 0 },
  ]

  const CSV_SETS = [
    {
      id: "orders",
      label: "受注明細CSV",
      headers: [
        "受注番号",
        "受注日",
        "取引先",
        "支払区分",
        "ステータス",
        "SKU",
        "商品名",
        "数量",
        "上代",
        "卸単価",
        "明細金額",
        "送料",
        "税込合計",
      ],
      rows: () =>
        state.orders.flatMap((o) =>
          o.lines.map((l) => {
            const p = byId(state.products, l.productId)
            return [
              o.no,
              o.date,
              custName(o.customerId),
              o.payment,
              o.status,
              p ? p.sku : "",
              p ? p.name : "（削除済み商品）",
              l.qty,
              p ? p.listPrice : "",
              l.unitPrice,
              l.qty * l.unitPrice,
              o.shipping,
              calcTotals(o.lines, o.shipping).total,
            ]
          }),
        ),
    },
    {
      id: "customers",
      label: "取引先・掛率CSV",
      headers: [
        "ID",
        "取引先名",
        "ランク",
        "掛率(%)",
        "支払条件",
        "与信枠",
        "売掛残高",
        "担当者",
        "メモ",
      ],
      rows: () =>
        state.customers.map((c) => [
          c.id,
          c.name,
          c.rank,
          c.rate,
          termLabel(c.term),
          c.creditLimit,
          outstandingOf(c.id),
          c.contact,
          c.note,
        ]),
    },
    {
      id: "price-list",
      label: "取引先別卸価格表CSV",
      headers: [
        "取引先",
        "掛率(%)",
        "SKU",
        "商品名",
        "上代",
        "卸単価",
        "特別価格",
        "入数",
        "最小発注数",
      ],
      rows: () =>
        state.customers.flatMap((c) =>
          state.products.map((p) => [
            c.name,
            c.rate,
            p.sku,
            p.name,
            p.listPrice,
            unitPriceFor(c.id, p.id),
            findSpecial(c.id, p.id) ? "あり" : "",
            p.lot,
            p.minQty,
          ]),
        ),
    },
  ]

  function createSampleCustomers() {
    return [
      {
        id: "c-1",
        name: "株式会社ホームセンターみなと",
        rank: "S",
        rate: 68,
        term: "eom_next_eom",
        creditLimit: 3000000,
        contact: "仕入部 青木様",
        note: "全国12店舗。年間契約。月初に一括発注が多い。",
      },
      {
        id: "c-2",
        name: "有限会社山田金物店",
        rank: "C",
        rate: 82,
        term: "d20_next_d10",
        creditLimit: 400000,
        contact: "山田様（店主）",
        note: "電話・FAXからの置き換え対象。少量多品種。",
      },
      {
        id: "c-3",
        name: "ナチュラルキッチン株式会社",
        rank: "A",
        rate: 72,
        term: "eom_next_eom",
        creditLimit: 1500000,
        contact: "商品企画 高橋様",
        note: "自社EC＋実店舗8店。ギフト期に増量。",
      },
      {
        id: "c-4",
        name: "株式会社北斗ライフサプライ",
        rank: "B",
        rate: 76,
        term: "d15_next_eom",
        creditLimit: 900000,
        contact: "購買課 中村様",
        note: "介護施設向けの備品卸。防災品の引き合いが強い。",
      },
      {
        id: "c-5",
        name: "合同会社ふじさわ雑貨",
        rank: "C",
        rate: 85,
        term: "prepaid",
        creditLimit: 0,
        contact: "藤沢様",
        note: "新規取引先。初回3か月は前払い。",
      },
      {
        id: "c-6",
        name: "サクラ生協 事業連合",
        rank: "A",
        rate: 70,
        term: "eom_next2_d10",
        creditLimit: 2000000,
        contact: "共同購入部 小林様",
        note: "カタログ掲載品のまとめ発注。支払は翌々月。",
      },
    ]
  }

  function createSampleProducts() {
    return [
      {
        id: "p-1",
        sku: "HM-1001",
        name: "業務用ステンレス保存容器 3点セット",
        listPrice: 4800,
        lot: 6,
        minQty: 6,
        stock: 240,
      },
      {
        id: "p-2",
        sku: "HM-1102",
        name: "国産ヒノキ まな板（中）",
        listPrice: 3900,
        lot: 4,
        minQty: 4,
        stock: 96,
      },
      {
        id: "p-3",
        sku: "HM-2005",
        name: "今治タオル ギフトセット（3枚入）",
        listPrice: 2800,
        lot: 10,
        minQty: 10,
        stock: 400,
      },
      {
        id: "p-4",
        sku: "HM-3010",
        name: "有機ほうじ茶 ティーバッグ（50包）",
        listPrice: 1500,
        lot: 12,
        minQty: 12,
        stock: 520,
      },
      {
        id: "p-5",
        sku: "HM-4007",
        name: "備長炭 消臭ボックス（大）",
        listPrice: 980,
        lot: 24,
        minQty: 24,
        stock: 1200,
      },
      {
        id: "p-6",
        sku: "HM-5020",
        name: "防災用 LEDランタン（乾電池式）",
        listPrice: 5400,
        lot: 5,
        minQty: 5,
        stock: 80,
      },
    ]
  }

  function createSampleSpecials() {
    return [
      { id: "sp-1", customerId: "c-1", productId: "p-6", price: 3300 },
      { id: "sp-2", customerId: "c-4", productId: "p-6", price: 3500 },
      { id: "sp-3", customerId: "c-3", productId: "p-4", price: 960 },
    ]
  }

  function createSampleOrders() {
    const mk = (id, no, offset, customerId, items, status, payment, note) => {
      const lines = items.map(([productId, qty]) => ({
        productId,
        qty,
        unitPrice: calcUnitPrice(
          createSampleCustomers().find((c) => c.id === customerId),
          createSampleProducts().find((p) => p.id === productId),
          createSampleSpecials(),
        ),
      }))
      const sub = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0)
      return {
        id,
        no,
        date: dayOffset(offset),
        customerId,
        lines,
        status,
        payment,
        shipping: sub >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE,
        note,
      }
    }
    return [
      mk(
        "o-1",
        "BC-0006",
        -2,
        "c-1",
        [
          ["p-1", 60],
          ["p-6", 30],
          ["p-5", 240],
        ],
        "受付",
        "掛売",
        "月初一括発注。12店舗分に仕分けて出荷。",
      ),
      mk(
        "o-2",
        "BC-0005",
        -6,
        "c-3",
        [
          ["p-4", 120],
          ["p-3", 50],
        ],
        "出荷準備中",
        "掛売",
        "ギフト期の先行手配。のし対応あり。",
      ),
      mk(
        "o-3",
        "BC-0004",
        -11,
        "c-2",
        [
          ["p-2", 8],
          ["p-5", 24],
        ],
        "出荷済",
        "掛売",
        "電話受注をWeb発注へ置き換えた初回。",
      ),
      mk(
        "o-4",
        "BC-0003",
        -17,
        "c-6",
        [
          ["p-3", 100],
          ["p-4", 60],
        ],
        "請求済",
        "掛売",
        "カタログ掲載品のまとめ発注。",
      ),
      mk(
        "o-5",
        "BC-0002",
        -24,
        "c-4",
        [
          ["p-6", 20],
          ["p-1", 12],
        ],
        "請求済",
        "掛売",
        "防災備蓄の追加。納品書は施設別に分割。",
      ),
      mk(
        "o-6",
        "BC-0001",
        -35,
        "c-5",
        [
          ["p-2", 4],
          ["p-5", 24],
        ],
        "入金済",
        "前払い",
        "初回取引。銀行振込の入金確認済み。",
      ),
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "orders",
      customers: createSampleCustomers(),
      products: createSampleProducts(),
      specials: createSampleSpecials(),
      orders: createSampleOrders(),
      filters: { query: "", status: "all" },
      previewCustomerId: "c-1",
      sim: { customerId: "c-1", payment: "掛売", cart: [] },
    }
  }

  function mergeState(parsed) {
    if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.customers)) return null
    const base = createDefaultState()
    return {
      ...base,
      ...parsed,
      customers: parsed.customers,
      products: Array.isArray(parsed.products) ? parsed.products : base.products,
      specials: Array.isArray(parsed.specials) ? parsed.specials : [],
      filters: { ...base.filters, ...(parsed.filters || {}) },
      sim: { ...base.sim, ...(parsed.sim || {}), cart: (parsed.sim && parsed.sim.cart) || [] },
    }
  }

  function resetToZero(s) {
    s.customers = []
    s.products = []
    s.specials = []
    s.orders = []
    s.sim = { customerId: "", payment: "掛売", cart: [] }
    s.previewCustomerId = ""
    s.filters = { query: "", status: "all" }
  }

  // ----- 計算ロジック -----
  function calcUnitPrice(customer, product, specials) {
    if (!customer || !product) return 0
    const sp = (specials || []).find(
      (s) => s.customerId === customer.id && s.productId === product.id,
    )
    if (sp) return Math.round(Number(sp.price))
    return Math.floor((Number(product.listPrice) * Number(customer.rate)) / 100)
  }

  function unitPriceFor(customerId, productId) {
    return calcUnitPrice(
      byId(state.customers, customerId),
      byId(state.products, productId),
      state.specials,
    )
  }

  function findSpecial(customerId, productId) {
    return (
      state.specials.find((s) => s.customerId === customerId && s.productId === productId) || null
    )
  }

  function calcTotals(lines, shipping) {
    const subtotal = sumBy(lines, (l) => l.qty * l.unitPrice)
    const ship = Number(shipping) || 0
    const tax = Math.floor((subtotal + ship) * TAX_RATE)
    return { subtotal, shipping: ship, tax, total: subtotal + ship + tax }
  }

  function termInfo(value) {
    return TERMS.find((t) => t.value === value) || TERMS[0]
  }

  function termLabel(value) {
    return termInfo(value).label
  }

  function custName(id) {
    const c = byId(state.customers, id)
    return c ? c.name : "（削除済み取引先）"
  }

  function outstandingOf(customerId) {
    return sumBy(
      state.orders.filter(
        (o) => o.customerId === customerId && o.payment === "掛売" && o.status !== "入金済",
      ),
      (o) => calcTotals(o.lines, o.shipping).total,
    )
  }

  function monthEnd(y, m) {
    return new Date(y, m + 1, 0).getDate()
  }

  function dueDateFor(orderDate, term) {
    const t = termInfo(term)
    if (t.payMonths === 0) return ""
    const d = new Date(`${orderDate}T00:00:00`)
    let y = d.getFullYear()
    let m = d.getMonth()
    const closeDay = t.closeDay === 31 ? monthEnd(y, m) : t.closeDay
    if (d.getDate() > closeDay) m += 1
    m += t.payMonths
    y += Math.floor(m / 12)
    m = ((m % 12) + 12) % 12
    const day = t.payDay === 31 ? monthEnd(y, m) : Math.min(t.payDay, monthEnd(y, m))
    return `${y}-${pad2(m + 1)}-${pad2(day)}`
  }

  function closingLabel(orderDate, term) {
    const t = termInfo(term)
    if (t.payMonths === 0) return "締め処理なし"
    const d = new Date(`${orderDate}T00:00:00`)
    let y = d.getFullYear()
    let m = d.getMonth()
    const closeDay = t.closeDay === 31 ? monthEnd(y, m) : t.closeDay
    if (d.getDate() > closeDay) m += 1
    y += Math.floor(m / 12)
    m = ((m % 12) + 12) % 12
    const day = t.closeDay === 31 ? monthEnd(y, m) : t.closeDay
    return `${y}-${pad2(m + 1)}-${pad2(day)} 締め`
  }

  function nextOrderNo() {
    const max = state.orders.reduce((mx, o) => {
      const n = Number(String(o.no).replace(/\D/g, ""))
      return Number.isFinite(n) && n > mx ? n : mx
    }, 0)
    return `BC-${String(max + 1).padStart(4, "0")}`
  }

  // ===== 共通コア（保存・フォルダ連携・CSV・JSON・モーダル・タブ） =====
  const STORAGE_KEY = "joseg_" + APP_ID.replace(/-/g, "_") + "_v1"
  const FS_DB_NAME = APP_ID + "-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = APP_ID + "-data.json"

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
      return mergeState(JSON.parse(raw)) || createDefaultState()
    } catch {
      return createDefaultState()
    }
  }

  // ----- ユーティリティ -----
  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }
  const h = escapeHtml

  function formatYen(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function isoDate(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function todayStr() {
    return isoDate(new Date())
  }

  function dayOffset(n) {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return isoDate(d)
  }

  function addDays(dateStr, n) {
    const d = new Date(`${dateStr}T00:00:00`)
    if (Number.isNaN(d.getTime())) return dateStr
    d.setDate(d.getDate() + n)
    return isoDate(d)
  }

  function shortDate(dateStr) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || "")
    return m ? `${Number(m[2])}/${Number(m[3])}` : dateStr || "-"
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`
  }

  function num(v, fallback) {
    const n = Number(v)
    return Number.isFinite(n) ? n : fallback == null ? 0 : fallback
  }

  function byId(list, id) {
    return (list || []).find((x) => x.id === id) || null
  }

  function sumBy(list, fn) {
    return (list || []).reduce((s, x) => s + (Number(fn(x)) || 0), 0)
  }

  function optionsHtml(options, selected) {
    return options
      .map(
        (o) =>
          `<option value="${h(o.value)}" ${String(o.value) === String(selected) ? "selected" : ""}>${h(o.label)}</option>`,
      )
      .join("")
  }

  function badge(text, cls) {
    return `<span class="badge ${cls || ""}">${h(text)}</span>`
  }

  function emptyState(title, text) {
    return `<div class="empty-state"><h3>${h(title)}</h3><p>${h(text)}</p></div>`
  }

  function toCsv(headers, rows) {
    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
    return "﻿" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
  }

  function stampStr() {
    return todayStr().replace(/-/g, "")
  }

  // ----- トースト・ダウンロード・コピー -----
  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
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

  function downloadCsv(filename, headers, rows) {
    downloadFile(filename, toCsv(headers, rows), "text/csv;charset=utf-8")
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

  // ----- IndexedDB（フォルダハンドル保持） -----
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) db.createObjectStore(FS_STORE_NAME)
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
          const merged = mergeState(JSON.parse(await f.text()))
          if (merged) {
            state = merged
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // まだ保存ファイルがない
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
      refreshDataTab()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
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
        refreshDataTab()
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
    refreshDataTab()
  }

  async function saveToPcNow() {
    if (folderConnected && dirHandle) {
      await persistState()
      showToast("PCフォルダへ最新データを保存しました")
      return
    }
    if (fsSupported) {
      await connectFolder()
      return
    }
    downloadFile(
      `${APP_ID}-backup-${stampStr()}.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("このブラウザはフォルダ保存非対応のため、JSONファイルとして保存しました")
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
    let statusText = "保存先：ブラウザ内（localStorage）に自動保存中"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${h(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${h(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${statusText}</span>
        </div>
        <div class="btn-row">
          ${
            folderNeedsReconnect
              ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>`
              : ""
          }
          <button type="button" class="btn btn-sm btn-primary" id="btn-save-pc">${
            folderConnected ? "PCフォルダへ今すぐ保存" : "PCフォルダへ保存"
          }</button>
          ${
            folderConnected || folderNeedsReconnect
              ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">連携を解除</button>`
              : ""
          }
        </div>
      </div>
    `
    const save = document.getElementById("btn-save-pc")
    if (save) save.addEventListener("click", saveToPcNow)
    const re = document.getElementById("btn-reconnect-folder")
    if (re) re.addEventListener("click", reconnectFolder)
    const dis = document.getElementById("btn-disconnect-folder")
    if (dis) dis.addEventListener("click", disconnectFolder)
  }

  // ----- 汎用フォームモーダル -----
  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
    root.onclick = null
  }

  function fieldHtml(f) {
    const id = `mf-${f.name}`
    const val = f.value == null ? "" : f.value
    const req = f.required ? "required" : ""
    let control = ""
    if (f.type === "select") {
      control = `<select id="${id}" class="form-select" ${req}>${optionsHtml(f.options || [], val)}</select>`
    } else if (f.type === "textarea") {
      control = `<textarea id="${id}" class="form-textarea" ${req} placeholder="${h(f.placeholder || "")}">${h(val)}</textarea>`
    } else if (f.type === "number") {
      control = `<input type="number" id="${id}" class="form-input" ${req} value="${h(val)}" ${f.min != null ? `min="${f.min}"` : ""} ${f.max != null ? `max="${f.max}"` : ""} step="${f.step || 1}" />`
    } else {
      control = `<input type="${f.type || "text"}" id="${id}" class="form-input" ${req} value="${h(val)}" placeholder="${h(f.placeholder || "")}" />`
    }
    return `<div class="form-group ${f.full ? "span-2" : ""}">
      <label class="form-label" for="${id}">${h(f.label)}${f.required ? " *" : ""}</label>
      ${control}
      ${f.hint ? `<div class="form-hint">${h(f.hint)}</div>` : ""}
    </div>`
  }

  function openFormModal(opts) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${h(opts.title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="modal-form">
          ${opts.intro ? `<p class="card-subtitle" style="margin:0 0 12px;">${h(opts.intro)}</p>` : ""}
          <div class="form-grid">${opts.fields.map(fieldHtml).join("")}</div>
          <div class="btn-row" style="justify-content:flex-end;margin-top:6px;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${h(opts.submitLabel || "保存する")}</button>
          </div>
        </form>
      </div>
    `
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const values = {}
      opts.fields.forEach((f) => {
        const el = document.getElementById(`mf-${f.name}`)
        const raw = el ? el.value : ""
        values[f.name] = f.type === "number" ? num(raw, 0) : String(raw).trim()
      })
      const ok = opts.onSubmit(values)
      if (ok !== false) closeModal()
    })
  }

  function confirmAction(message, fn) {
    if (window.confirm(message)) fn()
  }

  // ----- データ管理タブ -----
  function refreshDataTab() {
    if (state.activeTab === "data") renderDataTab()
  }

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
          <p class="card-subtitle">${h(DATA_CSV_DESC)}</p>
          <div class="btn-row" style="margin-top:12px;">
            ${CSV_SETS.map(
              (s) =>
                `<button type="button" class="btn btn-accent btn-sm" data-csv="${h(s.id)}">${h(s.label)}</button>`,
            ).join("")}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">${h(DATA_JSON_DESC)}</p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            サンプルデータ（各6件）を復元するか、登録データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプルを復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>
    `

    const on = (id, fn) => {
      const el = document.getElementById(id)
      if (el) el.addEventListener("click", fn)
    }
    on("data-connect-folder", connectFolder)
    on("data-reconnect-folder", reconnectFolder)
    on("data-disconnect-folder", disconnectFolder)
    on("data-save-now", async () => {
      await persistState()
      showToast("PCフォルダへ最新データを保存しました")
    })

    panel.querySelectorAll("[data-csv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const set = CSV_SETS.find((s) => s.id === btn.getAttribute("data-csv"))
        if (!set) return
        downloadCsv(`${APP_ID}-${set.id}-${stampStr()}.csv`, set.headers, set.rows())
        showToast(`${set.label}をダウンロードしました`)
      })
    })

    on("btn-export-json", () => {
      downloadFile(
        `${APP_ID}-backup-${stampStr()}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const merged = mergeState(JSON.parse(await file.text()))
        if (!merged) {
          showToast("有効なバックアップJSONではありません。")
        } else {
          state = merged
          await persistState()
          renderAll()
          showToast("JSONからデータを復元しました")
        }
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    on("btn-restore-sample", () => {
      confirmAction("現在のデータをサンプル（各6件）で上書き復元しますか？", () => {
        state = createDefaultState()
        persistState()
        renderAll()
        showToast("サンプルデータを復元しました")
      })
    })

    on("btn-reset-all", () => {
      confirmAction(
        "登録されている全データを0件に初期化しますか？この操作は元に戻せません。",
        () => {
          resetToZero(state)
          persistState()
          renderAll()
          showToast("全データを0件に初期化しました")
        },
      )
    })
  }

  // ----- タブ制御 -----
  function applyTabVisibility() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  function renderTab(name) {
    if (name === "data") renderDataTab()
    else if (TAB_RENDERERS[name]) TAB_RENDERERS[name]()
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    applyTabVisibility()
    renderTab(tabName)
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    Object.keys(TAB_RENDERERS).forEach((k) => TAB_RENDERERS[k]())
    renderDataTab()
    applyTabVisibility()
  }

  function saveAndRender(tabName) {
    persistState()
    renderTab(tabName)
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  // イベント委譲：data-act 属性のボタンをタブごとに処理
  document.querySelector(".app-main").addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]")
    if (!el) return
    const handler = ACTIONS[el.getAttribute("data-act")]
    if (handler) handler(el.getAttribute("data-id"), el, e)
  })
  document.querySelector(".app-main").addEventListener("input", (e) => {
    const el = e.target.closest("[data-input]")
    if (!el) return
    const handler = INPUTS[el.getAttribute("data-input")]
    if (handler) handler(el.value, el, e)
  })
  document.querySelector(".app-main").addEventListener("change", (e) => {
    const el = e.target.closest("[data-change]")
    if (!el) return
    const handler = INPUTS[el.getAttribute("data-change")]
    if (handler) handler(el.value, el, e)
  })

  // ===== タブ1：法人受注＆売上KPI =====
  function renderOrdersTab() {
    const panel = document.getElementById("tab-orders")
    const since = dayOffset(-30)
    const recent = state.orders.filter((o) => o.date >= since)
    const sales30 = sumBy(recent, (o) => calcTotals(o.lines, o.shipping).subtotal)
    const outstanding = sumBy(
      state.orders.filter((o) => o.payment === "掛売" && o.status !== "入金済"),
      (o) => calcTotals(o.lines, o.shipping).total,
    )
    const avg = state.orders.length
      ? sumBy(state.orders, (o) => calcTotals(o.lines, o.shipping).subtotal) / state.orders.length
      : 0
    const waiting = state.orders.filter(
      (o) => o.status === "受付" || o.status === "出荷準備中",
    ).length

    const byCust = {}
    recent.forEach((o) => {
      byCust[o.customerId] = (byCust[o.customerId] || 0) + calcTotals(o.lines, o.shipping).subtotal
    })
    const ranking = Object.keys(byCust)
      .map((id) => ({ id, amount: byCust[id] }))
      .sort((a, b) => b.amount - a.amount)
    const maxAmt = ranking.length ? ranking[0].amount : 1

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">直近30日の売上（税抜）</div><div class="kpi-value primary">${formatYen(sales30)}</div><div class="kpi-sub">${recent.length}件の受注</div></div>
        <div class="kpi-card"><div class="kpi-label">対応待ちの受注</div><div class="kpi-value accent">${waiting}件</div><div class="kpi-sub">受付・出荷準備中</div></div>
        <div class="kpi-card"><div class="kpi-label">売掛残高（税込）</div><div class="kpi-value">${formatYen(outstanding)}</div><div class="kpi-sub">掛売で未入金の合計</div></div>
        <div class="kpi-card"><div class="kpi-label">平均受注額（税抜）</div><div class="kpi-value success">${formatYen(avg)}</div><div class="kpi-sub">全${state.orders.length}件の平均</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">取引先別の売上（直近30日・税抜）</h2>
            <p class="card-subtitle">どの取引先に売上が偏っているかを一目で確認できます。</p>
          </div>
        </div>
        ${
          ranking.length
            ? ranking
                .map(
                  (r) => `<div class="hbar-row">
                    <span class="hbar-name" title="${h(custName(r.id))}">${h(custName(r.id))}</span>
                    <span class="hbar-track"><span class="hbar-fill" style="display:block;width:${Math.max(3, Math.round((r.amount / maxAmt) * 100))}%"></span></span>
                    <span class="hbar-val">${formatYen(r.amount)}</span>
                  </div>`,
                )
                .join("")
            : `<p class="muted small">直近30日の受注はまだありません。</p>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">法人受注一覧</h2>
            <p class="card-subtitle">ステータスを進めると、出荷→請求→入金まで管理できます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-act="order-new">＋ Web発注から新規受注を作る</button>
          </div>
        </div>
        <div class="filter-bar">
          <input type="search" class="form-input" id="ord-query" placeholder="受注番号・取引先・商品名で検索" value="${h(state.filters.query)}" data-input="ord-query" />
          <select class="form-select" data-change="ord-status" aria-label="ステータス絞り込み">
            ${optionsHtml([{ value: "all", label: "すべてのステータス" }, ...ORDER_FLOW.map((s) => ({ value: s, label: s }))], state.filters.status)}
          </select>
        </div>
        <div id="orders-list" class="mini-list"></div>
      </div>
    `
    renderOrderList()
  }

  function renderOrderList() {
    const box = document.getElementById("orders-list")
    if (!box) return
    const q = state.filters.query.trim().toLowerCase()
    const list = state.orders
      .filter((o) => state.filters.status === "all" || o.status === state.filters.status)
      .filter((o) => {
        if (!q) return true
        const hay = [
          o.no,
          custName(o.customerId),
          ...o.lines.map((l) => (byId(state.products, l.productId) || {}).name || ""),
        ]
          .join(" ")
          .toLowerCase()
        return hay.includes(q)
      })
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.no.localeCompare(a.no)))
    if (!list.length) {
      box.innerHTML = emptyState(
        "該当する受注がありません",
        "条件を変えるか、Web発注シミュレーションから受注を登録してください。",
      )
      return
    }
    box.innerHTML = list
      .map((o) => {
        const t = calcTotals(o.lines, o.shipping)
        const idx = ORDER_FLOW.indexOf(o.status)
        const next = idx >= 0 && idx < ORDER_FLOW.length - 1 ? ORDER_FLOW[idx + 1] : null
        const items = o.lines
          .map((l) => {
            const p = byId(state.products, l.productId)
            return `${p ? p.name : "（削除済み商品）"} ×${l.qty}`
          })
          .join("、")
        const due =
          o.payment === "掛売"
            ? dueDateFor(o.date, (byId(state.customers, o.customerId) || {}).term)
            : ""
        return `<div class="order-card">
          <div class="order-card-top">
            <div>
              <div class="order-no">${h(o.no)}　${h(custName(o.customerId))}</div>
              <div class="chip-row" style="margin-top:6px;">
                ${badge(o.status, STATUS_BADGE[o.status])}
                ${badge(o.payment, o.payment === "掛売" ? "badge-amber" : "badge-gray")}
                <span class="small muted">受注日 ${h(o.date)}${due ? `／支払期日 ${h(due)}` : ""}</span>
              </div>
            </div>
            <div class="order-amount">${formatYen(t.total)}<div class="small muted" style="font-weight:500;text-align:right;">税抜 ${formatYen(t.subtotal)}</div></div>
          </div>
          <p class="order-sub">${h(items)}</p>
          ${o.note ? `<p class="order-sub">📝 ${h(o.note)}</p>` : ""}
          <div class="btn-row" style="margin-top:10px;">
            ${next ? `<button type="button" class="btn btn-primary btn-sm" data-act="order-advance" data-id="${h(o.id)}">→ ${h(next)}へ進める</button>` : `<span class="small muted">完了済み</span>`}
            <button type="button" class="btn btn-sm" data-act="order-edit" data-id="${h(o.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-act="order-del" data-id="${h(o.id)}">削除</button>
          </div>
        </div>`
      })
      .join("")
  }

  INPUTS["ord-query"] = (v) => {
    state.filters.query = v
    renderOrderList()
    persistState()
  }
  INPUTS["ord-status"] = (v) => {
    state.filters.status = v
    renderOrderList()
    persistState()
  }

  ACTIONS["order-new"] = () => switchTab("order-sim")
  ACTIONS["order-advance"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    const idx = ORDER_FLOW.indexOf(o.status)
    if (idx < 0 || idx >= ORDER_FLOW.length - 1) return
    o.status = ORDER_FLOW[idx + 1]
    showToast(`${o.no} を「${o.status}」にしました`)
    saveAndRender("orders")
  }
  ACTIONS["order-edit"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    openFormModal({
      title: `受注 ${o.no} を編集`,
      intro:
        "明細（商品・数量）の変更はWeb発注シミュレーションから新規受注として登録し直してください。",
      fields: [
        {
          name: "status",
          label: "ステータス",
          type: "select",
          options: ORDER_FLOW.map((s) => ({ value: s, label: s })),
          value: o.status,
        },
        {
          name: "payment",
          label: "支払区分",
          type: "select",
          options: [
            { value: "掛売", label: "掛売（請求書払い）" },
            { value: "前払い", label: "前払い" },
          ],
          value: o.payment,
        },
        { name: "note", label: "メモ", type: "textarea", value: o.note, full: true },
      ],
      submitLabel: "更新する",
      onSubmit: (v) => {
        o.status = v.status
        o.payment = v.payment
        o.note = v.note
        showToast("受注を更新しました")
        saveAndRender("orders")
      },
    })
  }
  ACTIONS["order-del"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    confirmAction(`受注 ${o.no} を削除しますか？`, () => {
      state.orders = state.orders.filter((x) => x.id !== id)
      showToast("受注を削除しました")
      saveAndRender("orders")
    })
  }

  // ===== タブ2：掛率・卸価格マスタ =====
  function renderPricingTab() {
    const panel = document.getElementById("tab-pricing")
    if (!byId(state.customers, state.previewCustomerId) && state.customers.length) {
      state.previewCustomerId = state.customers[0].id
    }
    const pv = byId(state.customers, state.previewCustomerId)
    const custOpts = state.customers.map((c) => ({
      value: c.id,
      label: `${c.name}（掛率${c.rate}%）`,
    }))

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">取引先マスタ・掛率</h2>
            <p class="card-subtitle">取引先ごとの掛率（上代に対する卸価格の%）と支払条件、与信枠を管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="cust-add">＋ 取引先を追加</button>
        </div>
        ${
          state.customers.length
            ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th>取引先</th><th>ランク</th><th class="num">掛率</th><th>支払条件</th><th class="num">与信枠</th><th class="num">売掛残高</th><th></th></tr></thead>
          <tbody>
          ${state.customers
            .map((c) => {
              const out = outstandingOf(c.id)
              const over = c.creditLimit > 0 && out > c.creditLimit
              return `<tr>
                <td><strong>${h(c.name)}</strong><div class="small muted">${h(c.contact)}</div></td>
                <td>${badge(c.rank, "badge-primary")}</td>
                <td class="num"><strong>${h(c.rate)}%</strong></td>
                <td>${h(termLabel(c.term))}</td>
                <td class="num">${c.term === "prepaid" ? "—" : formatYen(c.creditLimit)}</td>
                <td class="num" ${over ? 'style="color:var(--danger);font-weight:800;"' : ""}>${formatYen(out)}</td>
                <td class="act">
                  <button type="button" class="btn btn-sm" data-act="cust-edit" data-id="${h(c.id)}">編集</button>
                  <button type="button" class="btn btn-danger btn-sm" data-act="cust-del" data-id="${h(c.id)}">削除</button>
                </td>
              </tr>`
            })
            .join("")}
          </tbody></table></div>`
            : emptyState(
                "取引先が登録されていません",
                "「＋ 取引先を追加」から掛率つきで登録できます。",
              )
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">商品マスタ・取引先別 卸価格表</h2>
            <p class="card-subtitle">取引先を選ぶと、掛率（または特別価格）を反映した卸単価が自動計算されます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="prod-add">＋ 商品を追加</button>
        </div>
        <div class="filter-bar">
          <select class="form-select" data-change="preview-customer" aria-label="価格表示する取引先" style="flex:1 1 100%;max-width:100%;">
            ${custOpts.length ? optionsHtml(custOpts, state.previewCustomerId) : `<option>取引先未登録</option>`}
          </select>
        </div>
        ${
          state.products.length
            ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th>SKU</th><th>商品名</th><th class="num">上代</th><th class="num">卸単価</th><th class="num">実質掛率</th><th class="num">入数／最小</th><th class="num">在庫</th><th></th></tr></thead>
          <tbody>
          ${state.products
            .map((p) => {
              const price = pv ? unitPriceFor(pv.id, p.id) : 0
              const sp = pv ? findSpecial(pv.id, p.id) : null
              const eff = p.listPrice ? Math.round((price / p.listPrice) * 1000) / 10 : 0
              return `<tr>
                <td>${h(p.sku)}</td>
                <td><strong>${h(p.name)}</strong></td>
                <td class="num">${formatYen(p.listPrice)}</td>
                <td class="num"><strong>${pv ? formatYen(price) : "—"}</strong> ${sp ? badge("特別価格", "badge-amber") : ""}</td>
                <td class="num">${pv ? `${eff}%` : "—"}</td>
                <td class="num">${p.lot}／${p.minQty}</td>
                <td class="num">${p.stock.toLocaleString("ja-JP")}</td>
                <td class="act">
                  <button type="button" class="btn btn-sm" data-act="prod-edit" data-id="${h(p.id)}">編集</button>
                  <button type="button" class="btn btn-danger btn-sm" data-act="prod-del" data-id="${h(p.id)}">削除</button>
                </td>
              </tr>`
            })
            .join("")}
          </tbody></table></div>`
            : emptyState(
                "商品が登録されていません",
                "「＋ 商品を追加」から上代・入数つきで登録できます。",
              )
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">取引先×商品の特別価格（掛率より優先）</h2>
            <p class="card-subtitle">キャンペーンや個別交渉価格など、掛率計算を上書きする価格を登録します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="sp-add">＋ 特別価格を追加</button>
        </div>
        ${
          state.specials.length
            ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th>取引先</th><th>商品</th><th class="num">掛率計算なら</th><th class="num">特別価格</th><th></th></tr></thead>
          <tbody>
          ${state.specials
            .map((s) => {
              const c = byId(state.customers, s.customerId)
              const p = byId(state.products, s.productId)
              const normal = c && p ? Math.floor((p.listPrice * c.rate) / 100) : 0
              return `<tr>
                <td>${h(c ? c.name : "（削除済み）")}</td>
                <td>${h(p ? p.name : "（削除済み）")}</td>
                <td class="num">${formatYen(normal)}</td>
                <td class="num"><strong>${formatYen(s.price)}</strong></td>
                <td class="act"><button type="button" class="btn btn-danger btn-sm" data-act="sp-del" data-id="${h(s.id)}">削除</button></td>
              </tr>`
            })
            .join("")}
          </tbody></table></div>`
            : `<p class="muted small">特別価格はありません。</p>`
        }
      </div>
    `
  }

  INPUTS["preview-customer"] = (v) => {
    state.previewCustomerId = v
    saveAndRender("pricing")
  }

  function customerFields(c) {
    return [
      {
        name: "name",
        label: "取引先名",
        type: "text",
        required: true,
        value: c ? c.name : "",
        full: true,
      },
      {
        name: "rank",
        label: "ランク",
        type: "select",
        options: RANKS.map((r) => ({ value: r, label: r })),
        value: c ? c.rank : "B",
      },
      {
        name: "rate",
        label: "掛率（%）",
        type: "number",
        min: 10,
        max: 100,
        step: 0.5,
        value: c ? c.rate : 75,
        hint: "上代×掛率＝卸単価（円未満切り捨て）",
      },
      {
        name: "term",
        label: "支払条件",
        type: "select",
        options: TERMS.map((t) => ({ value: t.value, label: t.label })),
        value: c ? c.term : "eom_next_eom",
        full: true,
      },
      {
        name: "creditLimit",
        label: "与信枠（円）",
        type: "number",
        min: 0,
        step: 10000,
        value: c ? c.creditLimit : 500000,
      },
      { name: "contact", label: "担当者", type: "text", value: c ? c.contact : "" },
      { name: "note", label: "メモ", type: "textarea", value: c ? c.note : "", full: true },
    ]
  }

  ACTIONS["cust-add"] = () => {
    openFormModal({
      title: "取引先を追加",
      fields: customerFields(null),
      submitLabel: "追加する",
      onSubmit: (v) => {
        if (!v.name) return false
        state.customers.push({ id: uid("c"), ...v, rate: Math.min(100, Math.max(10, v.rate)) })
        showToast("取引先を追加しました")
        saveAndRender("pricing")
      },
    })
  }
  ACTIONS["cust-edit"] = (id) => {
    const c = byId(state.customers, id)
    if (!c) return
    openFormModal({
      title: "取引先・掛率を編集",
      fields: customerFields(c),
      submitLabel: "更新する",
      onSubmit: (v) => {
        if (!v.name) return false
        Object.assign(c, v, { rate: Math.min(100, Math.max(10, v.rate)) })
        showToast("取引先を更新しました")
        saveAndRender("pricing")
      },
    })
  }
  ACTIONS["cust-del"] = (id) => {
    const c = byId(state.customers, id)
    if (!c) return
    confirmAction(`取引先「${c.name}」を削除しますか？（過去の受注は残ります）`, () => {
      state.customers = state.customers.filter((x) => x.id !== id)
      state.specials = state.specials.filter((s) => s.customerId !== id)
      if (state.sim.customerId === id) state.sim.customerId = ""
      showToast("取引先を削除しました")
      saveAndRender("pricing")
    })
  }

  function productFields(p) {
    return [
      { name: "sku", label: "SKU", type: "text", required: true, value: p ? p.sku : "" },
      { name: "name", label: "商品名", type: "text", required: true, value: p ? p.name : "" },
      {
        name: "listPrice",
        label: "上代（円）",
        type: "number",
        min: 1,
        value: p ? p.listPrice : 1000,
      },
      { name: "stock", label: "在庫数", type: "number", min: 0, value: p ? p.stock : 100 },
      {
        name: "lot",
        label: "入数（発注単位）",
        type: "number",
        min: 1,
        value: p ? p.lot : 1,
        hint: "数量は入数の倍数で発注",
      },
      { name: "minQty", label: "最小発注数", type: "number", min: 1, value: p ? p.minQty : 1 },
    ]
  }

  ACTIONS["prod-add"] = () => {
    openFormModal({
      title: "商品を追加",
      fields: productFields(null),
      submitLabel: "追加する",
      onSubmit: (v) => {
        if (!v.sku || !v.name) return false
        state.products.push({
          id: uid("p"),
          ...v,
          lot: Math.max(1, v.lot),
          minQty: Math.max(1, v.minQty),
        })
        showToast("商品を追加しました")
        saveAndRender("pricing")
      },
    })
  }
  ACTIONS["prod-edit"] = (id) => {
    const p = byId(state.products, id)
    if (!p) return
    openFormModal({
      title: "商品を編集",
      fields: productFields(p),
      submitLabel: "更新する",
      onSubmit: (v) => {
        if (!v.sku || !v.name) return false
        Object.assign(p, v, { lot: Math.max(1, v.lot), minQty: Math.max(1, v.minQty) })
        showToast("商品を更新しました")
        saveAndRender("pricing")
      },
    })
  }
  ACTIONS["prod-del"] = (id) => {
    const p = byId(state.products, id)
    if (!p) return
    confirmAction(`商品「${p.name}」を削除しますか？`, () => {
      state.products = state.products.filter((x) => x.id !== id)
      state.specials = state.specials.filter((s) => s.productId !== id)
      state.sim.cart = state.sim.cart.filter((l) => l.productId !== id)
      showToast("商品を削除しました")
      saveAndRender("pricing")
    })
  }

  ACTIONS["sp-add"] = () => {
    if (!state.customers.length || !state.products.length) {
      showToast("先に取引先と商品を登録してください")
      return
    }
    openFormModal({
      title: "特別価格を追加",
      intro: "同じ取引先×商品の特別価格がある場合は上書きされます。",
      fields: [
        {
          name: "customerId",
          label: "取引先",
          type: "select",
          options: state.customers.map((c) => ({ value: c.id, label: c.name })),
          value: state.customers[0].id,
          full: true,
        },
        {
          name: "productId",
          label: "商品",
          type: "select",
          options: state.products.map((p) => ({ value: p.id, label: `${p.sku} ${p.name}` })),
          value: state.products[0].id,
          full: true,
        },
        { name: "price", label: "特別価格（円）", type: "number", min: 1, value: 1000 },
      ],
      submitLabel: "追加する",
      onSubmit: (v) => {
        if (v.price < 1) return false
        state.specials = state.specials.filter(
          (s) => !(s.customerId === v.customerId && s.productId === v.productId),
        )
        state.specials.push({ id: uid("sp"), ...v })
        showToast("特別価格を登録しました")
        saveAndRender("pricing")
      },
    })
  }
  ACTIONS["sp-del"] = (id) => {
    state.specials = state.specials.filter((s) => s.id !== id)
    showToast("特別価格を削除しました")
    saveAndRender("pricing")
  }

  // ===== タブ3：Web発注シミュレーション =====
  function simCalc() {
    const sim = state.sim
    const customer = byId(state.customers, sim.customerId)
    const lines = []
    const errors = []
    sim.cart.forEach((cl) => {
      const p = byId(state.products, cl.productId)
      if (!p) return
      const unitPrice = customer ? unitPriceFor(customer.id, p.id) : 0
      const issues = []
      if (cl.qty < p.minQty) issues.push(`最小発注数${p.minQty}に満たない`)
      if (cl.qty % p.lot !== 0) issues.push(`入数${p.lot}の倍数で入力`)
      if (cl.qty > p.stock) issues.push(`在庫${p.stock}を超過`)
      issues.forEach((i) => errors.push(`${p.name}：${i}`))
      lines.push({ product: p, qty: cl.qty, unitPrice, issues })
    })
    const sub = sumBy(lines, (l) => l.qty * l.unitPrice)
    const shipping = lines.length && sub < FREE_SHIPPING_FROM ? SHIPPING_FEE : 0
    const totals = calcTotals(
      lines.map((l) => ({ qty: l.qty, unitPrice: l.unitPrice })),
      shipping,
    )
    return { customer, lines, errors, totals }
  }

  function renderSimTab() {
    const panel = document.getElementById("tab-order-sim")
    const sim = state.sim
    if (!byId(state.customers, sim.customerId) && state.customers.length) {
      sim.customerId = state.customers[0].id
    }
    const calc = simCalc()
    const { customer, lines, errors, totals } = calc
    const term = customer ? termInfo(customer.term) : null
    const isPrepaidCustomer = !!term && term.payMonths === 0
    if (isPrepaidCustomer && sim.payment === "掛売") sim.payment = "前払い"
    const today = todayStr()

    let creditHtml = ""
    let dueHtml = ""
    let blocked = errors.length > 0 || !lines.length || !customer
    if (customer && sim.payment === "掛売") {
      const out = outstandingOf(customer.id)
      const after = out + totals.total
      const room = customer.creditLimit - after
      if (customer.creditLimit > 0 && room < 0) {
        creditHtml = `<div class="alert alert-err">与信枠オーバー：売掛残高 ${formatYen(out)} ＋ 今回 ${formatYen(totals.total)} ＝ ${formatYen(after)}（与信枠 ${formatYen(customer.creditLimit)} を ${formatYen(-room)} 超過）。前払いへ切り替えるか、数量を調整してください。</div>`
        blocked = true
      } else {
        creditHtml = `<div class="alert alert-ok">与信OK：発注後の売掛残高 ${formatYen(after)}／与信枠 ${formatYen(customer.creditLimit)}（残り ${formatYen(room)}）</div>`
      }
      dueHtml = `<div class="summary-line"><span>請求締め</span><span>${h(closingLabel(today, customer.term))}</span></div>
        <div class="summary-line"><span>支払期日（掛売）</span><strong>${h(dueDateFor(today, customer.term))}</strong></div>`
    } else if (customer) {
      dueHtml = `<div class="summary-line"><span>支払方法</span><span>前払い（入金確認後に出荷）</span></div>`
    }

    const custOpts = state.customers.map((c) => ({
      value: c.id,
      label: `${c.name}（掛率${c.rate}%）`,
    }))
    const prodOpts = state.products.map((p) => ({
      value: p.id,
      label: `${p.sku} ${p.name}（入数${p.lot}）`,
    }))

    panel.innerHTML = `
      <div class="grid-2">
        <div>
          <div class="card">
            <h2 class="card-title">1. 取引先と支払方法</h2>
            <p class="card-subtitle">取引先を選ぶと、その掛率が自動で適用されます（Web発注画面を取引先が見るイメージ）。</p>
            <div class="form-group" style="margin-top:12px;">
              <label class="form-label" for="sim-customer">発注する取引先</label>
              <select id="sim-customer" class="form-select" data-change="sim-customer">${custOpts.length ? optionsHtml(custOpts, sim.customerId) : `<option>取引先未登録</option>`}</select>
            </div>
            <div class="form-group">
              <label class="form-label" for="sim-payment">支払方法</label>
              <select id="sim-payment" class="form-select" data-change="sim-payment">
                ${optionsHtml(
                  [
                    { value: "掛売", label: "掛売（月次請求・請求書払い）" },
                    { value: "前払い", label: "前払い（銀行振込）" },
                  ],
                  sim.payment,
                )}
              </select>
              ${isPrepaidCustomer ? `<div class="form-hint">この取引先は前払い条件のため、掛売は選べません。</div>` : ""}
            </div>
          </div>

          <div class="card">
            <h2 class="card-title">2. 商品をカートへ</h2>
            <div class="form-group" style="margin-top:12px;">
              <label class="form-label" for="sim-product">商品</label>
              <select id="sim-product" class="form-select">${prodOpts.length ? optionsHtml(prodOpts, "") : `<option>商品未登録</option>`}</select>
            </div>
            <div class="form-group">
              <label class="form-label" for="sim-qty">数量（入数の倍数）</label>
              <input type="number" id="sim-qty" class="form-input" min="1" value="12" />
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" data-act="cart-add">カートに追加</button>
              <button type="button" class="btn" data-act="cart-sample">サンプル商品を入れる</button>
              <button type="button" class="btn" data-act="cart-clear">カートを空にする</button>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. 見積・請求シミュレーション</h2>
          ${
            lines.length
              ? `<div class="table-scroll"><table class="data-table">
            <thead><tr><th>商品</th><th class="num">上代</th><th class="num">卸単価</th><th class="num">数量</th><th class="num">小計</th><th></th></tr></thead>
            <tbody>
            ${lines
              .map((l) => {
                const sp = customer ? findSpecial(customer.id, l.product.id) : null
                return `<tr>
                  <td><strong>${h(l.product.name)}</strong>
                    <div class="small muted">${sp ? "特別価格適用" : customer ? `上代×${customer.rate}%` : ""}</div>
                    ${l.issues.map((i) => `<div class="small" style="color:var(--danger);">⚠ ${h(i)}</div>`).join("")}
                  </td>
                  <td class="num">${formatYen(l.product.listPrice)}</td>
                  <td class="num"><strong>${formatYen(l.unitPrice)}</strong></td>
                  <td class="num"><input type="number" class="inline-qty" min="1" value="${l.qty}" data-change="cart-qty" data-id="${h(l.product.id)}" aria-label="数量" /></td>
                  <td class="num">${formatYen(l.qty * l.unitPrice)}</td>
                  <td class="act"><button type="button" class="btn btn-danger btn-sm" data-act="cart-del" data-id="${h(l.product.id)}">×</button></td>
                </tr>`
              })
              .join("")}
            </tbody></table></div>
            <div style="margin-top:12px;">
              <div class="summary-line"><span>小計（税抜）</span><span>${formatYen(totals.subtotal)}</span></div>
              <div class="summary-line"><span>送料（${FREE_SHIPPING_FROM.toLocaleString("ja-JP")}円以上で無料）</span><span>${formatYen(totals.shipping)}</span></div>
              <div class="summary-line"><span>消費税（10%）</span><span>${formatYen(totals.tax)}</span></div>
              <div class="summary-line big"><span>合計（税込）</span><span>${formatYen(totals.total)}</span></div>
              ${dueHtml}
            </div>
            ${creditHtml}
            ${errors.length ? `<div class="alert alert-warn">数量を直すと登録できます（${errors.length}件の指摘）。</div>` : ""}
            <div class="btn-row" style="margin-top:14px;">
              <button type="button" class="btn btn-accent" data-act="sim-submit" ${blocked ? "disabled" : ""}>この内容で受注として登録</button>
            </div>`
              : emptyState(
                  "カートが空です",
                  "左の「商品をカートへ」から追加すると、掛率が自動計算されます。",
                )
          }
        </div>
      </div>
    `
  }

  INPUTS["sim-customer"] = (v) => {
    state.sim.customerId = v
    saveAndRender("order-sim")
  }
  INPUTS["sim-payment"] = (v) => {
    state.sim.payment = v
    saveAndRender("order-sim")
  }
  INPUTS["cart-qty"] = (v, el) => {
    const line = state.sim.cart.find((l) => l.productId === el.getAttribute("data-id"))
    if (line) line.qty = Math.max(1, Math.floor(num(v, 1)))
    saveAndRender("order-sim")
  }

  function addToCart(productId, qty) {
    const p = byId(state.products, productId)
    if (!p) return
    const existing = state.sim.cart.find((l) => l.productId === productId)
    if (existing) existing.qty += qty
    else state.sim.cart.push({ productId, qty })
  }

  ACTIONS["cart-add"] = () => {
    const pid = document.getElementById("sim-product").value
    const qty = Math.max(1, Math.floor(num(document.getElementById("sim-qty").value, 1)))
    if (!byId(state.products, pid)) {
      showToast("商品を選んでください")
      return
    }
    addToCart(pid, qty)
    showToast("カートに追加しました")
    saveAndRender("order-sim")
  }
  ACTIONS["cart-sample"] = () => {
    state.sim.cart = []
    state.products.slice(0, 3).forEach((p) => addToCart(p.id, p.minQty * 2))
    showToast("サンプル商品をカートに入れました")
    saveAndRender("order-sim")
  }
  ACTIONS["cart-clear"] = () => {
    state.sim.cart = []
    saveAndRender("order-sim")
  }
  ACTIONS["cart-del"] = (id) => {
    state.sim.cart = state.sim.cart.filter((l) => l.productId !== id)
    saveAndRender("order-sim")
  }
  ACTIONS["sim-submit"] = () => {
    const { customer, lines, errors, totals } = simCalc()
    if (!customer || !lines.length || errors.length) {
      showToast("数量や取引先を確認してください")
      return
    }
    if (state.sim.payment === "掛売") {
      const after = outstandingOf(customer.id) + totals.total
      if (customer.creditLimit > 0 && after > customer.creditLimit) {
        showToast("与信枠を超えるため登録できません")
        return
      }
    }
    const order = {
      id: uid("o"),
      no: nextOrderNo(),
      date: todayStr(),
      customerId: customer.id,
      lines: lines.map((l) => ({ productId: l.product.id, qty: l.qty, unitPrice: l.unitPrice })),
      status: "受付",
      payment: state.sim.payment,
      shipping: totals.shipping,
      note: "Web発注シミュレーションから登録",
    }
    state.orders.unshift(order)
    lines.forEach((l) => {
      l.product.stock = Math.max(0, l.product.stock - l.qty)
    })
    state.sim.cart = []
    showToast(`受注 ${order.no} を登録しました`)
    switchTab("orders")
  }

  renderAll()
  initFolderHandle()
})()
