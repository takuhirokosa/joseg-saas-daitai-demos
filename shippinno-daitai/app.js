;(() => {
  "use strict"

  const APP_ID = "shippinno-daitai"
  const ACTIONS = {}
  const INPUTS = {}
  const TAB_RENDERERS = {
    shipments: renderShipmentsTab,
    rules: renderRulesTab,
    csv: renderCsvTab,
  }
  const DATA_CSV_DESC =
    "モール受注一覧・自動振り分けルール・出荷指示を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。"
  const DATA_JSON_DESC =
    "モール受注・振り分けルール・追跡番号・CSV画面の入力内容をまとめてJSON形式で保存・復元できます。"

  const MALLS = [
    "楽天市場",
    "Amazonマーケットプレイス",
    "Yahoo!ショッピング",
    "自社EC（Shopify）",
    "Qoo10",
    "メルカリShops",
  ]
  const WAREHOUSES = ["東京・江東倉庫", "大阪・茨木倉庫", "福岡・新宮倉庫"]
  const CARRIERS = ["ヤマト運輸", "佐川急便", "日本郵便", "福山通運"]
  const TEMPS = ["常温", "冷蔵", "冷凍"]
  const STATUSES = ["未振り分け", "振り分け済", "出荷指示済", "出荷済"]
  const STATUS_BADGE = {
    未振り分け: "badge-red",
    振り分け済: "badge-amber",
    出荷指示済: "badge-blue",
    出荷済: "badge-green",
  }
  const REGION_PREFS = {
    北海道: ["北海道"],
    東北: ["青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県"],
    関東: ["茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県"],
    中部: [
      "新潟県",
      "富山県",
      "石川県",
      "福井県",
      "山梨県",
      "長野県",
      "岐阜県",
      "静岡県",
      "愛知県",
    ],
    近畿: ["三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"],
    中国: ["鳥取県", "島根県", "岡山県", "広島県", "山口県"],
    四国: ["徳島県", "香川県", "愛媛県", "高知県"],
    "九州・沖縄": [
      "福岡県",
      "佐賀県",
      "長崎県",
      "熊本県",
      "大分県",
      "宮崎県",
      "鹿児島県",
      "沖縄県",
    ],
  }
  const REGIONS = Object.keys(REGION_PREFS)
  const ALL_PREFS = REGIONS.flatMap((r) => REGION_PREFS[r])

  const SHIP_HEADERS = [
    "出荷指示番号",
    "受注番号",
    "モール",
    "倉庫",
    "配送業者",
    "温度帯",
    "代引",
    "代引金額",
    "お届け先氏名",
    "都道府県",
    "お届け先住所",
    "SKU",
    "商品名",
    "数量",
    "重量(kg)",
  ]

  const CSV_SETS = [
    {
      id: "orders",
      label: "モール受注CSV",
      headers: [
        "モール",
        "受注番号",
        "受注日",
        "購入者",
        "都道府県",
        "商品",
        "重量(kg)",
        "温度帯",
        "代引",
        "金額",
        "倉庫",
        "配送業者",
        "ステータス",
        "追跡番号",
      ],
      rows: () =>
        state.orders.map((o) => [
          o.mall,
          o.orderNo,
          o.date,
          o.buyer,
          o.pref,
          o.items.map((i) => `${i.name}×${i.qty}`).join(" / "),
          o.weightKg,
          o.temp,
          o.cod ? "代引" : "",
          o.amount,
          o.warehouse,
          o.carrier,
          o.status,
          o.tracking,
        ]),
    },
    {
      id: "rules",
      label: "振り分けルールCSV",
      headers: [
        "優先順位",
        "ルール名",
        "モール条件",
        "配送先地方",
        "温度帯",
        "重量上限(kg)",
        "代引条件",
        "倉庫",
        "配送業者",
        "有効",
      ],
      rows: () =>
        sortedRules().map((r) => [
          r.priority,
          r.name,
          r.mall === "all" ? "すべて" : r.mall,
          r.region === "all" ? "全国" : r.region,
          r.temp === "all" ? "すべて" : r.temp,
          r.maxWeight || "制限なし",
          r.cod === "all" ? "問わない" : r.cod === "yes" ? "代引のみ" : "代引以外",
          r.warehouse,
          r.carrier,
          r.enabled ? "有効" : "無効",
        ]),
    },
    {
      id: "shipping-instructions",
      label: "出荷指示CSV（全倉庫）",
      headers: SHIP_HEADERS,
      rows: () => shipRows(instructionOrders("all")),
    },
  ]

  function createSampleRules() {
    const r = (id, priority, name, mall, region, temp, maxWeight, cod, warehouse, carrier) => ({
      id,
      priority,
      name,
      mall,
      region,
      temp,
      maxWeight,
      cod,
      warehouse,
      carrier,
      enabled: true,
    })
    return [
      r(
        "rl-1",
        1,
        "クール商品は東京倉庫からクール便",
        "all",
        "all",
        "クール",
        0,
        "all",
        "東京・江東倉庫",
        "ヤマト運輸",
      ),
      r(
        "rl-2",
        2,
        "代引注文はコレクト対応の東京倉庫",
        "all",
        "all",
        "all",
        0,
        "yes",
        "東京・江東倉庫",
        "ヤマト運輸",
      ),
      r(
        "rl-3",
        3,
        "九州・沖縄向けは福岡倉庫から佐川",
        "all",
        "九州・沖縄",
        "all",
        0,
        "all",
        "福岡・新宮倉庫",
        "佐川急便",
      ),
      r(
        "rl-4",
        4,
        "近畿向けは大阪倉庫から佐川",
        "all",
        "近畿",
        "all",
        0,
        "all",
        "大阪・茨木倉庫",
        "佐川急便",
      ),
      r(
        "rl-5",
        5,
        "2kg以下の軽量品は日本郵便（東京）",
        "all",
        "all",
        "all",
        2,
        "no",
        "東京・江東倉庫",
        "日本郵便",
      ),
      r(
        "rl-6",
        6,
        "上記以外（全国）は東京倉庫・ヤマト",
        "all",
        "all",
        "all",
        0,
        "all",
        "東京・江東倉庫",
        "ヤマト運輸",
      ),
    ]
  }

  function createSampleOrders() {
    const o = (
      id,
      mall,
      orderNo,
      offset,
      buyer,
      pref,
      address,
      items,
      weightKg,
      temp,
      cod,
      amount,
      extra,
    ) => ({
      id,
      mall,
      orderNo,
      date: dayOffset(offset),
      buyer,
      pref,
      address,
      items,
      weightKg,
      temp,
      cod,
      amount,
      warehouse: "",
      carrier: "",
      ruleId: "",
      status: "未振り分け",
      shipNo: "",
      tracking: "",
      shippedAt: "",
      ...(extra || {}),
    })
    return [
      o(
        "mo-1",
        "楽天市場",
        "R-241207-10031",
        0,
        "田中 美咲",
        "東京都",
        "世田谷区桜新町1-2-3 サクラハイツ201",
        [{ sku: "HNY-500", name: "国産有機はちみつ 500g", qty: 2 }],
        1.6,
        "常温",
        false,
        4680,
      ),
      o(
        "mo-2",
        "Amazonマーケットプレイス",
        "503-1182049-7731",
        0,
        "佐藤 健一",
        "大阪府",
        "吹田市江坂町4-5-6",
        [{ sku: "BEF-GIFT", name: "国産和牛ギフト 冷凍 600g", qty: 1 }],
        2.4,
        "冷凍",
        false,
        12800,
      ),
      o(
        "mo-3",
        "Yahoo!ショッピング",
        "yshop-88214",
        -1,
        "鈴木 陽子",
        "福岡県",
        "福岡市博多区博多駅前2-8-1",
        [{ sku: "JUC-MKN", name: "九州産みかんジュース 1L", qty: 6 }],
        6.8,
        "常温",
        false,
        5940,
      ),
      o(
        "mo-4",
        "自社EC（Shopify）",
        "SH-1045",
        -1,
        "高橋 和也",
        "北海道",
        "札幌市中央区南3条西5-7",
        [{ sku: "CSE-N01", name: "手帳型スマホケース ネイビー", qty: 1 }],
        0.2,
        "常温",
        false,
        3280,
        {
          warehouse: "東京・江東倉庫",
          carrier: "日本郵便",
          ruleId: "rl-5",
          status: "振り分け済",
        },
      ),
      o(
        "mo-5",
        "楽天市場",
        "R-241206-10018",
        -2,
        "伊藤 さくら",
        "愛知県",
        "名古屋市中区栄3-4-5 栄ビル3F",
        [{ sku: "COF-200", name: "自家焙煎コーヒー豆 200g", qty: 3 }],
        0.8,
        "常温",
        true,
        3960,
        {
          warehouse: "東京・江東倉庫",
          carrier: "ヤマト運輸",
          ruleId: "rl-2",
          status: "出荷指示済",
          shipNo: "SHP-241207-001",
        },
      ),
      o(
        "mo-6",
        "Qoo10",
        "Q-77120931",
        -3,
        "渡辺 大輔",
        "兵庫県",
        "神戸市中央区三宮町1-9-1",
        [{ sku: "CSM-SET", name: "スキンケアセット 3点", qty: 2 }],
        1.2,
        "常温",
        false,
        7600,
        {
          warehouse: "大阪・茨木倉庫",
          carrier: "佐川急便",
          ruleId: "rl-4",
          status: "出荷済",
          shipNo: "SHP-241205-002",
          tracking: "466300182741",
          shippedAt: dayOffset(-2),
        },
      ),
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "shipments",
      orders: createSampleOrders(),
      rules: createSampleRules(),
      filters: { status: "all", mall: "all", query: "" },
      csv: { warehouse: "all", trackingText: "" },
      ruleTestOrderId: "mo-1",
    }
  }

  function mergeState(parsed) {
    if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.rules)) return null
    const base = createDefaultState()
    return {
      ...base,
      ...parsed,
      filters: { ...base.filters, ...(parsed.filters || {}) },
      csv: { ...base.csv, ...(parsed.csv || {}) },
    }
  }

  function resetToZero(s) {
    s.orders = []
    s.rules = []
    s.filters = { status: "all", mall: "all", query: "" }
    s.csv = { warehouse: "all", trackingText: "" }
    s.ruleTestOrderId = ""
  }

  // ----- ルール判定 -----
  function regionOf(pref) {
    return REGIONS.find((r) => REGION_PREFS[r].includes(pref)) || ""
  }

  function sortedRules() {
    return [...state.rules].sort((a, b) => a.priority - b.priority)
  }

  function ruleMatches(rule, o) {
    if (!rule.enabled) return false
    if (rule.mall !== "all" && rule.mall !== o.mall) return false
    if (rule.region !== "all" && regionOf(o.pref) !== rule.region) return false
    if (rule.temp === "クール") {
      if (o.temp === "常温") return false
    } else if (rule.temp !== "all" && rule.temp !== o.temp) return false
    if (rule.maxWeight > 0 && o.weightKg > rule.maxWeight) return false
    if (rule.cod === "yes" && !o.cod) return false
    if (rule.cod === "no" && o.cod) return false
    return true
  }

  function findRule(o) {
    return sortedRules().find((r) => ruleMatches(r, o)) || null
  }

  function ruleSummary(r) {
    const parts = []
    parts.push(r.mall === "all" ? "全モール" : r.mall)
    parts.push(r.region === "all" ? "全国" : r.region)
    if (r.temp !== "all") parts.push(r.temp === "クール" ? "冷蔵・冷凍" : r.temp)
    if (r.maxWeight > 0) parts.push(`${r.maxWeight}kg以下`)
    if (r.cod === "yes") parts.push("代引のみ")
    if (r.cod === "no") parts.push("代引以外")
    return parts.join("／")
  }

  function ruleName(id) {
    const r = byId(state.rules, id)
    return r ? r.name : ""
  }

  function applyRulesToUnassigned() {
    let ok = 0
    let miss = 0
    state.orders
      .filter((o) => o.status === "未振り分け")
      .forEach((o) => {
        const r = findRule(o)
        if (r) {
          o.warehouse = r.warehouse
          o.carrier = r.carrier
          o.ruleId = r.id
          o.status = "振り分け済"
          ok += 1
        } else {
          miss += 1
        }
      })
    return { ok, miss }
  }

  function instructionOrders(warehouse) {
    return state.orders.filter(
      (o) => o.status === "出荷指示済" && (warehouse === "all" || o.warehouse === warehouse),
    )
  }

  function shipRows(orders) {
    return orders.flatMap((o) =>
      o.items.map((i) => [
        o.shipNo,
        o.orderNo,
        o.mall,
        o.warehouse,
        o.carrier,
        o.temp,
        o.cod ? "代引" : "",
        o.cod ? o.amount : "",
        o.buyer,
        o.pref,
        o.address,
        i.sku,
        i.name,
        i.qty,
        o.weightKg,
      ]),
    )
  }

  function nextShipNo() {
    const d = todayStr().slice(2).replace(/-/g, "")
    const max = state.orders.reduce((mx, o) => {
      const m = /^SHP-(\d{6})-(\d+)$/.exec(o.shipNo || "")
      return m && m[1] === d ? Math.max(mx, Number(m[2])) : mx
    }, 0)
    return `SHP-${d}-${String(max + 1).padStart(3, "0")}`
  }

  function itemsText(o) {
    return o.items.map((i) => `${i.name}×${i.qty}`).join("、")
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

  // ===== タブ1：モール受注→出荷指示一覧 =====
  const DUMMY_POOL = [
    {
      mall: "楽天市場",
      buyer: "小林 優子",
      pref: "神奈川県",
      address: "横浜市西区みなとみらい2-2-1",
      items: [{ sku: "TEA-ORG", name: "有機ほうじ茶 ティーバッグ 50包", qty: 2 }],
      weightKg: 0.9,
      temp: "常温",
      cod: false,
      amount: 3000,
    },
    {
      mall: "Amazonマーケットプレイス",
      buyer: "山本 拓海",
      pref: "沖縄県",
      address: "那覇市牧志3-1-2",
      items: [{ sku: "SWT-FZ", name: "国産いちごアイス 6個入", qty: 1 }],
      weightKg: 1.4,
      temp: "冷凍",
      cod: false,
      amount: 3480,
    },
    {
      mall: "Yahoo!ショッピング",
      buyer: "中村 恵",
      pref: "京都府",
      address: "京都市下京区烏丸通七条下ル",
      items: [{ sku: "SOP-ORG", name: "オーガニック石けん ギフト", qty: 3 }],
      weightKg: 1.1,
      temp: "常温",
      cod: false,
      amount: 5400,
    },
    {
      mall: "メルカリShops",
      buyer: "松本 翔",
      pref: "宮城県",
      address: "仙台市青葉区一番町3-4-5",
      items: [{ sku: "TWL-IMB", name: "今治タオル フェイス 2枚組", qty: 2 }],
      weightKg: 0.7,
      temp: "常温",
      cod: true,
      amount: 4400,
    },
    {
      mall: "自社EC（Shopify）",
      buyer: "井上 真理",
      pref: "広島県",
      address: "広島市中区紙屋町1-1-1",
      items: [
        { sku: "SPC-MIX", name: "スパイスセット 12種", qty: 1 },
        { sku: "SLT-ISL", name: "島塩 500g", qty: 2 },
      ],
      weightKg: 1.8,
      temp: "常温",
      cod: false,
      amount: 4980,
    },
  ]

  function renderShipmentsTab() {
    const panel = document.getElementById("tab-shipments")
    const count = (st) => state.orders.filter((o) => o.status === st).length
    const f = state.filters

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">未振り分け</div><div class="kpi-value" style="color:var(--danger);">${count("未振り分け")}件</div><div class="kpi-sub">ルール適用待ち</div></div>
        <div class="kpi-card"><div class="kpi-label">振り分け済</div><div class="kpi-value accent">${count("振り分け済")}件</div><div class="kpi-sub">出荷指示への切替待ち</div></div>
        <div class="kpi-card"><div class="kpi-label">出荷指示済</div><div class="kpi-value primary">${count("出荷指示済")}件</div><div class="kpi-sub">追跡番号の反映待ち</div></div>
        <div class="kpi-card"><div class="kpi-label">出荷済</div><div class="kpi-value success">${count("出荷済")}件</div><div class="kpi-sub">全${state.orders.length}件中</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">モール受注 → 出荷指示一覧</h2>
            <p class="card-subtitle">① 受注を取り込む → ② ルールで自動振り分け → ③ 出荷指示にする → ④「CSV生成・追跡番号」タブへ。</p>
          </div>
        </div>
        <div class="btn-row" style="margin-bottom:12px;">
          <button type="button" class="btn btn-sm" data-act="ship-add">＋ 受注を手入力</button>
          <button type="button" class="btn btn-sm" data-act="ship-dummy">ダミー受注を3件取り込む</button>
          <button type="button" class="btn btn-primary btn-sm" data-act="ship-apply">⚙ ルールで自動振り分け</button>
          <button type="button" class="btn btn-accent btn-sm" data-act="ship-instruct-all">振り分け済をまとめて出荷指示へ</button>
        </div>
        <div class="chip-row" style="margin-bottom:10px;">
          ${[
            { value: "all", label: `すべて（${state.orders.length}）` },
            ...STATUSES.map((s) => ({ value: s, label: `${s}（${count(s)}）` })),
          ]
            .map(
              (o) =>
                `<button type="button" class="chip ${f.status === o.value ? "active" : ""}" data-act="ship-filter" data-id="${h(o.value)}">${h(o.label)}</button>`,
            )
            .join("")}
        </div>
        <div class="filter-bar">
          <input type="search" class="form-input" id="ship-query" placeholder="受注番号・購入者・商品名で検索" value="${h(f.query)}" data-input="ship-query" />
          <select class="form-select" data-change="ship-mall" aria-label="モール絞り込み">
            ${optionsHtml([{ value: "all", label: "すべてのモール" }, ...MALLS.map((m) => ({ value: m, label: m }))], f.mall)}
          </select>
        </div>
        <div id="ship-list" class="mini-list"></div>
      </div>
    `
    renderShipList()
  }

  function renderShipList() {
    const box = document.getElementById("ship-list")
    if (!box) return
    const f = state.filters
    const q = f.query.trim().toLowerCase()
    const list = state.orders
      .filter((o) => f.status === "all" || o.status === f.status)
      .filter((o) => f.mall === "all" || o.mall === f.mall)
      .filter(
        (o) => !q || [o.orderNo, o.buyer, itemsText(o), o.mall].join(" ").toLowerCase().includes(q),
      )
      .sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : b.orderNo.localeCompare(a.orderNo),
      )
    if (!list.length) {
      box.innerHTML = emptyState(
        "該当する受注がありません",
        "条件を変えるか、「ダミー受注を3件取り込む」を押してください。",
      )
      return
    }
    box.innerHTML = list
      .map((o) => {
        const assigned = o.warehouse
          ? `<span class="small">📦 <strong>${h(o.warehouse)}</strong>／🚚 <strong>${h(o.carrier)}</strong>${o.ruleId ? `<span class="muted">（${h(ruleName(o.ruleId) || "手動")}）</span>` : `<span class="muted">（手動）</span>`}</span>`
          : `<span class="small" style="color:var(--danger);">振り分け先が未設定です</span>`
        return `<div class="order-card">
          <div class="order-card-top">
            <div>
              <div class="order-no">${h(o.orderNo)}</div>
              <div class="chip-row" style="margin-top:6px;">
                ${badge(o.status, STATUS_BADGE[o.status])}
                ${badge(o.mall, "badge-gray")}
                ${o.temp !== "常温" ? badge(o.temp, "badge-blue") : ""}
                ${o.cod ? badge("代引", "badge-amber") : ""}
              </div>
            </div>
            <div class="order-amount">${formatYen(o.amount)}</div>
          </div>
          <p class="order-sub"><strong>${h(o.buyer)}</strong>（${h(o.pref)}）　${h(itemsText(o))}／${h(o.weightKg)}kg／受注 ${h(shortDate(o.date))}</p>
          <p class="order-sub">${assigned}${o.shipNo ? `　<span class="muted">指示番号 ${h(o.shipNo)}</span>` : ""}${o.tracking ? `　<span class="muted">追跡 ${h(o.tracking)}</span>` : ""}</p>
          <div class="btn-row" style="margin-top:10px;">
            ${o.status === "未振り分け" ? `<button type="button" class="btn btn-primary btn-sm" data-act="ship-auto" data-id="${h(o.id)}">ルールで振り分け</button>` : ""}
            ${o.status === "振り分け済" ? `<button type="button" class="btn btn-accent btn-sm" data-act="ship-instruct" data-id="${h(o.id)}">出荷指示にする</button>` : ""}
            ${o.status === "出荷指示済" ? `<button type="button" class="btn btn-sm" data-act="ship-revert" data-id="${h(o.id)}">指示を取り消す</button>` : ""}
            ${o.status !== "出荷済" ? `<button type="button" class="btn btn-sm" data-act="ship-manual" data-id="${h(o.id)}">手動で振り分け</button>` : ""}
            <button type="button" class="btn btn-danger btn-sm" data-act="ship-del" data-id="${h(o.id)}">削除</button>
          </div>
        </div>`
      })
      .join("")
  }

  INPUTS["ship-query"] = (v) => {
    state.filters.query = v
    renderShipList()
    persistState()
  }
  INPUTS["ship-mall"] = (v) => {
    state.filters.mall = v
    saveAndRender("shipments")
  }
  ACTIONS["ship-filter"] = (id) => {
    state.filters.status = id
    saveAndRender("shipments")
  }

  ACTIONS["ship-apply"] = () => {
    if (!state.orders.some((o) => o.status === "未振り分け")) {
      showToast("未振り分けの受注はありません")
      return
    }
    const r = applyRulesToUnassigned()
    showToast(`${r.ok}件を自動振り分けしました${r.miss ? `（${r.miss}件は該当ルールなし）` : ""}`)
    saveAndRender("shipments")
  }
  ACTIONS["ship-auto"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    const r = findRule(o)
    if (!r) {
      showToast("該当するルールがありません。ルールを追加するか手動で振り分けてください")
      return
    }
    Object.assign(o, {
      warehouse: r.warehouse,
      carrier: r.carrier,
      ruleId: r.id,
      status: "振り分け済",
    })
    showToast(`「${r.name}」で振り分けました`)
    saveAndRender("shipments")
  }
  ACTIONS["ship-instruct"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    o.status = "出荷指示済"
    o.shipNo = o.shipNo || nextShipNo()
    showToast(`出荷指示 ${o.shipNo} を作成しました`)
    saveAndRender("shipments")
  }
  ACTIONS["ship-instruct-all"] = () => {
    const targets = state.orders.filter((o) => o.status === "振り分け済")
    if (!targets.length) {
      showToast("振り分け済の受注はありません")
      return
    }
    targets.forEach((o) => {
      o.status = "出荷指示済"
      o.shipNo = o.shipNo || nextShipNo()
    })
    showToast(`${targets.length}件を出荷指示にしました`)
    saveAndRender("shipments")
  }
  ACTIONS["ship-revert"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    o.status = "振り分け済"
    showToast("出荷指示を取り消しました（振り分け済に戻しました）")
    saveAndRender("shipments")
  }
  ACTIONS["ship-del"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    confirmAction(`受注 ${o.orderNo} を削除しますか？`, () => {
      state.orders = state.orders.filter((x) => x.id !== id)
      showToast("受注を削除しました")
      saveAndRender("shipments")
    })
  }
  ACTIONS["ship-manual"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    openFormModal({
      title: `手動で振り分け：${o.orderNo}`,
      fields: [
        {
          name: "warehouse",
          label: "倉庫",
          type: "select",
          options: WAREHOUSES.map((w) => ({ value: w, label: w })),
          value: o.warehouse || WAREHOUSES[0],
        },
        {
          name: "carrier",
          label: "配送業者",
          type: "select",
          options: CARRIERS.map((c) => ({ value: c, label: c })),
          value: o.carrier || CARRIERS[0],
        },
      ],
      submitLabel: "振り分ける",
      onSubmit: (v) => {
        Object.assign(o, { warehouse: v.warehouse, carrier: v.carrier, ruleId: "" })
        if (o.status === "未振り分け") o.status = "振り分け済"
        showToast("手動で振り分けました")
        saveAndRender("shipments")
      },
    })
  }
  ACTIONS["ship-add"] = () => {
    openFormModal({
      title: "モール受注を手入力",
      fields: [
        {
          name: "mall",
          label: "モール",
          type: "select",
          options: MALLS.map((m) => ({ value: m, label: m })),
          value: MALLS[0],
        },
        {
          name: "orderNo",
          label: "受注番号",
          type: "text",
          required: true,
          value: `M-${Date.now().toString().slice(-8)}`,
        },
        { name: "buyer", label: "購入者名", type: "text", required: true, value: "" },
        {
          name: "pref",
          label: "都道府県",
          type: "select",
          options: ALL_PREFS.map((p) => ({ value: p, label: p })),
          value: "東京都",
        },
        { name: "address", label: "お届け先住所", type: "text", value: "", full: true },
        { name: "sku", label: "SKU", type: "text", value: "ITEM-001" },
        { name: "itemName", label: "商品名", type: "text", required: true, value: "" },
        { name: "qty", label: "数量", type: "number", min: 1, value: 1 },
        { name: "amount", label: "金額（円）", type: "number", min: 0, step: 100, value: 3000 },
        { name: "weightKg", label: "重量（kg）", type: "number", min: 0, step: 0.1, value: 1 },
        {
          name: "temp",
          label: "温度帯",
          type: "select",
          options: TEMPS.map((t) => ({ value: t, label: t })),
          value: "常温",
        },
        {
          name: "cod",
          label: "代引",
          type: "select",
          options: [
            { value: "no", label: "代引ではない" },
            { value: "yes", label: "代引" },
          ],
          value: "no",
        },
      ],
      submitLabel: "取り込む",
      onSubmit: (v) => {
        if (!v.orderNo || !v.buyer || !v.itemName) return false
        state.orders.unshift({
          id: uid("mo"),
          mall: v.mall,
          orderNo: v.orderNo,
          date: todayStr(),
          buyer: v.buyer,
          pref: v.pref,
          address: v.address,
          items: [{ sku: v.sku, name: v.itemName, qty: Math.max(1, Math.floor(v.qty)) }],
          weightKg: Math.max(0, v.weightKg),
          temp: v.temp,
          cod: v.cod === "yes",
          amount: Math.max(0, v.amount),
          warehouse: "",
          carrier: "",
          ruleId: "",
          status: "未振り分け",
          shipNo: "",
          tracking: "",
          shippedAt: "",
        })
        showToast("受注を取り込みました")
        saveAndRender("shipments")
      },
    })
  }
  ACTIONS["ship-dummy"] = () => {
    const picks = []
    const pool = [...DUMMY_POOL]
    while (picks.length < 3 && pool.length) {
      picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
    }
    picks.forEach((p, idx) => {
      state.orders.unshift({
        id: uid("mo"),
        ...p,
        items: p.items.map((i) => ({ ...i })),
        orderNo: `D-${Date.now().toString().slice(-7)}${idx}`,
        date: todayStr(),
        warehouse: "",
        carrier: "",
        ruleId: "",
        status: "未振り分け",
        shipNo: "",
        tracking: "",
        shippedAt: "",
      })
    })
    showToast("ダミー受注を3件取り込みました（外部モールには接続していません）")
    saveAndRender("shipments")
  }

  // ===== タブ2：自動振り分けルール設定 =====
  function renderRulesTab() {
    const panel = document.getElementById("tab-rules")
    const rules = sortedRules()
    if (!byId(state.orders, state.ruleTestOrderId) && state.orders.length) {
      state.ruleTestOrderId = state.orders[0].id
    }
    const testOrder = byId(state.orders, state.ruleTestOrderId)
    let testHtml = `<p class="muted small">テストする受注がありません。</p>`
    if (testOrder) {
      const hit = findRule(testOrder)
      testHtml = hit
        ? `<div class="alert alert-ok">✅ 優先順位${hit.priority}「${h(hit.name)}」に一致 → <strong>${h(hit.warehouse)}／${h(hit.carrier)}</strong></div>`
        : `<div class="alert alert-err">どのルールにも一致しません。最後に「全国」の受け皿ルールを置くと取りこぼしを防げます。</div>`
    }

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">自動振り分けルール</h2>
            <p class="card-subtitle">優先順位の小さい順に判定し、最初に一致したルールの倉庫・配送業者に振り分けます（先勝ち）。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="rule-add">＋ ルールを追加</button>
        </div>
        ${
          rules.length
            ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th class="num">順位</th><th>ルール名／条件</th><th>振り分け先</th><th>状態</th><th></th></tr></thead>
          <tbody>
          ${rules
            .map(
              (r, idx) => `<tr ${r.enabled ? "" : 'style="opacity:.55;"'}>
              <td class="num"><strong>${h(r.priority)}</strong></td>
              <td><strong>${h(r.name)}</strong><div class="small muted">${h(ruleSummary(r))}</div></td>
              <td>${h(r.warehouse)}<div class="small muted">${h(r.carrier)}</div></td>
              <td>${r.enabled ? badge("有効", "badge-green") : badge("無効", "badge-gray")}</td>
              <td class="act">
                <button type="button" class="btn btn-sm" data-act="rule-up" data-id="${h(r.id)}" ${idx === 0 ? "disabled" : ""} aria-label="順位を上げる">↑</button>
                <button type="button" class="btn btn-sm" data-act="rule-down" data-id="${h(r.id)}" ${idx === rules.length - 1 ? "disabled" : ""} aria-label="順位を下げる">↓</button>
                <button type="button" class="btn btn-sm" data-act="rule-toggle" data-id="${h(r.id)}">${r.enabled ? "無効に" : "有効に"}</button>
                <button type="button" class="btn btn-sm" data-act="rule-edit" data-id="${h(r.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-act="rule-del" data-id="${h(r.id)}">削除</button>
              </td>
            </tr>`,
            )
            .join("")}
          </tbody></table></div>`
            : emptyState(
                "ルールがありません",
                "「＋ ルールを追加」から倉庫・配送業者の振り分け条件を設定してください。",
              )
        }
      </div>

      <div class="card">
        <h2 class="card-title">ルールのテスト</h2>
        <p class="card-subtitle">受注を選ぶと、今のルールでどこへ振り分けられるかを確認できます（受注自体は変更されません）。</p>
        <div class="form-group" style="margin-top:12px;">
          <select class="form-select" data-change="rule-test" aria-label="テストする受注">
            ${
              state.orders.length
                ? optionsHtml(
                    state.orders.map((o) => ({
                      value: o.id,
                      label: `${o.orderNo}｜${o.pref}｜${o.temp}${o.cod ? "｜代引" : ""}｜${o.weightKg}kg`,
                    })),
                    state.ruleTestOrderId,
                  )
                : "<option>受注がありません</option>"
            }
          </select>
        </div>
        ${testHtml}
      </div>
    `
  }

  INPUTS["rule-test"] = (v) => {
    state.ruleTestOrderId = v
    saveAndRender("rules")
  }

  function ruleFields(r) {
    return [
      {
        name: "name",
        label: "ルール名",
        type: "text",
        required: true,
        value: r ? r.name : "",
        full: true,
      },
      {
        name: "priority",
        label: "優先順位（小さいほど先）",
        type: "number",
        min: 1,
        value: r ? r.priority : state.rules.length + 1,
      },
      {
        name: "enabled",
        label: "状態",
        type: "select",
        options: [
          { value: "1", label: "有効" },
          { value: "0", label: "無効" },
        ],
        value: r ? (r.enabled ? "1" : "0") : "1",
      },
      {
        name: "mall",
        label: "モール条件",
        type: "select",
        options: [
          { value: "all", label: "すべてのモール" },
          ...MALLS.map((m) => ({ value: m, label: m })),
        ],
        value: r ? r.mall : "all",
      },
      {
        name: "region",
        label: "配送先の地方",
        type: "select",
        options: [{ value: "all", label: "全国" }, ...REGIONS.map((x) => ({ value: x, label: x }))],
        value: r ? r.region : "all",
      },
      {
        name: "temp",
        label: "温度帯条件",
        type: "select",
        options: [
          { value: "all", label: "問わない" },
          { value: "常温", label: "常温のみ" },
          { value: "クール", label: "冷蔵・冷凍（クール便）" },
          { value: "冷蔵", label: "冷蔵のみ" },
          { value: "冷凍", label: "冷凍のみ" },
        ],
        value: r ? r.temp : "all",
      },
      {
        name: "maxWeight",
        label: "重量の上限（kg・0=制限なし）",
        type: "number",
        min: 0,
        step: 0.5,
        value: r ? r.maxWeight : 0,
      },
      {
        name: "cod",
        label: "代引条件",
        type: "select",
        options: [
          { value: "all", label: "問わない" },
          { value: "yes", label: "代引のみ" },
          { value: "no", label: "代引以外" },
        ],
        value: r ? r.cod : "all",
      },
      {
        name: "warehouse",
        label: "振り分け先の倉庫",
        type: "select",
        options: WAREHOUSES.map((w) => ({ value: w, label: w })),
        value: r ? r.warehouse : WAREHOUSES[0],
      },
      {
        name: "carrier",
        label: "振り分け先の配送業者",
        type: "select",
        options: CARRIERS.map((c) => ({ value: c, label: c })),
        value: r ? r.carrier : CARRIERS[0],
      },
    ]
  }
  function ruleFromValues(v) {
    return {
      ...v,
      priority: Math.max(1, Math.floor(v.priority)),
      maxWeight: Math.max(0, v.maxWeight),
      enabled: v.enabled === "1",
    }
  }
  ACTIONS["rule-add"] = () => {
    openFormModal({
      title: "振り分けルールを追加",
      fields: ruleFields(null),
      submitLabel: "追加する",
      onSubmit: (v) => {
        if (!v.name) return false
        state.rules.push({ id: uid("rl"), ...ruleFromValues(v) })
        showToast("ルールを追加しました")
        saveAndRender("rules")
      },
    })
  }
  ACTIONS["rule-edit"] = (id) => {
    const r = byId(state.rules, id)
    if (!r) return
    openFormModal({
      title: "振り分けルールを編集",
      fields: ruleFields(r),
      submitLabel: "更新する",
      onSubmit: (v) => {
        if (!v.name) return false
        Object.assign(r, ruleFromValues(v))
        showToast("ルールを更新しました")
        saveAndRender("rules")
      },
    })
  }
  ACTIONS["rule-del"] = (id) => {
    const r = byId(state.rules, id)
    if (!r) return
    confirmAction(`ルール「${r.name}」を削除しますか？`, () => {
      state.rules = state.rules.filter((x) => x.id !== id)
      showToast("ルールを削除しました")
      saveAndRender("rules")
    })
  }
  ACTIONS["rule-toggle"] = (id) => {
    const r = byId(state.rules, id)
    if (!r) return
    r.enabled = !r.enabled
    saveAndRender("rules")
  }
  function moveRule(id, dir) {
    const list = sortedRules()
    const idx = list.findIndex((r) => r.id === id)
    const swap = idx + dir
    if (idx < 0 || swap < 0 || swap >= list.length) return
    list.forEach((r, i) => {
      r.priority = i + 1
    })
    const tmp = list[idx].priority
    list[idx].priority = list[swap].priority
    list[swap].priority = tmp
    saveAndRender("rules")
  }
  ACTIONS["rule-up"] = (id) => moveRule(id, -1)
  ACTIONS["rule-down"] = (id) => moveRule(id, 1)

  // ===== タブ3：出荷指示CSV生成＆追跡番号反映 =====
  function parseTrackingText(text) {
    const lines = String(text || "")
      .replace(/^﻿/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    const pairs = []
    lines.forEach((line) => {
      const cells = line.split(/[,，\t]/).map((c) => c.replace(/^"|"$/g, "").trim())
      if (cells.length < 2) return
      pairs.push({ key: cells[0], tracking: cells[1] })
    })
    return pairs
  }

  function applyTracking(pairs) {
    let ok = 0
    const missing = []
    pairs.forEach((p) => {
      const o = state.orders.find((x) => x.orderNo === p.key || x.shipNo === p.key)
      if (o && p.tracking && !/追跡/.test(p.tracking)) {
        o.tracking = p.tracking
        o.status = "出荷済"
        o.shippedAt = todayStr()
        ok += 1
      } else if (!o && !/受注番号|注文番号|指示番号/.test(p.key)) {
        missing.push(p.key)
      }
    })
    return { ok, missing }
  }

  function csvPreview(headers, rows) {
    return [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c == null ? "" : c).replace(/"/g, '""')}"`).join(","))
      .join("\n")
  }

  function mallRows() {
    return state.orders
      .filter((o) => o.status === "出荷済" && o.tracking)
      .map((o) => [o.orderNo, o.mall, o.carrier, o.tracking, o.shippedAt || o.date])
  }
  const MALL_HEADERS = ["注文番号", "モール", "配送業者", "お問い合わせ番号（追跡番号）", "出荷日"]

  function renderCsvTab() {
    const panel = document.getElementById("tab-csv")
    const wh = state.csv.warehouse
    const targets = instructionOrders(wh)
    const rows = shipRows(targets)
    const pending = state.orders.filter((o) => o.status === "出荷指示済")
    const mRows = mallRows()

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">1. 出荷指示CSVを生成</h2>
            <p class="card-subtitle">「出荷指示済」の受注を倉庫ごとにCSV化します。ご利用の倉庫・WMSの取込形式に合わせて列を調整してください。</p>
          </div>
        </div>
        <div class="filter-bar">
          <select class="form-select" data-change="csv-warehouse" aria-label="対象倉庫" style="flex:1 1 220px;">
            ${optionsHtml([{ value: "all", label: "すべての倉庫" }, ...WAREHOUSES.map((w) => ({ value: w, label: w }))], wh)}
          </select>
          <button type="button" class="btn btn-primary btn-sm" data-act="csv-ship-download" ${rows.length ? "" : "disabled"}>出荷指示CSVをダウンロード（${targets.length}件）</button>
        </div>
        ${
          rows.length
            ? `<pre class="csv-preview">${h(csvPreview(SHIP_HEADERS, rows))}</pre>`
            : `<div class="alert alert-warn">出荷指示済の受注がありません。「出荷指示一覧」タブで受注を「出荷指示にする」と、ここに表示されます。</div>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">2. 追跡番号を反映</h2>
            <p class="card-subtitle">倉庫から戻ってきた「受注番号,追跡番号」を貼り付けるか、CSVファイルを選ぶと、まとめて「出荷済」にします。</p>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="trk-text">貼り付け（1行1件：受注番号,追跡番号）</label>
          <textarea id="trk-text" class="form-textarea" style="min-height:110px;" placeholder="例：R-241206-10018,466300182999" data-input="trk-text">${h(state.csv.trackingText)}</textarea>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" data-act="trk-bulk">貼り付けた追跡番号を反映</button>
          <button type="button" class="btn btn-sm" data-act="trk-sample">出荷指示済から例を入力</button>
          <label class="btn btn-sm" for="trk-file">CSVファイルから読み込み</label>
          <input type="file" id="trk-file" accept=".csv,text/csv,text/plain" class="hidden" data-change="trk-file" />
        </div>
        <div id="trk-result"></div>

        <h3 style="margin:18px 0 8px;font-size:0.95rem;">1件ずつ入力して反映（出荷指示済：${pending.length}件）</h3>
        ${
          pending.length
            ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th>受注番号</th><th>配送業者</th><th>追跡番号</th><th></th></tr></thead>
          <tbody>
          ${pending
            .map(
              (o) => `<tr>
              <td><strong>${h(o.orderNo)}</strong><div class="small muted">${h(o.buyer)}／${h(o.shipNo)}</div></td>
              <td>${h(o.carrier)}</td>
              <td><input type="text" class="form-input" id="trk-${h(o.id)}" placeholder="12桁の追跡番号" style="min-width:150px;" /></td>
              <td class="act"><button type="button" class="btn btn-accent btn-sm" data-act="trk-one" data-id="${h(o.id)}">反映</button></td>
            </tr>`,
            )
            .join("")}
          </tbody></table></div>`
            : `<p class="muted small">反映待ちの出荷指示はありません。</p>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">3. モール反映用CSV（出荷済み・追跡番号つき）</h2>
            <p class="card-subtitle">追跡番号を反映した受注を、モール管理画面へ登録するための一覧として書き出します。</p>
          </div>
        </div>
        <div class="btn-row" style="margin-bottom:10px;">
          <button type="button" class="btn btn-primary btn-sm" data-act="csv-mall-download" ${mRows.length ? "" : "disabled"}>モール反映用CSVをダウンロード（${mRows.length}件）</button>
        </div>
        ${mRows.length ? `<pre class="csv-preview">${h(csvPreview(MALL_HEADERS, mRows))}</pre>` : `<p class="muted small">追跡番号つきの出荷済み受注がまだありません。</p>`}
      </div>
    `
  }

  INPUTS["csv-warehouse"] = (v) => {
    state.csv.warehouse = v
    saveAndRender("csv")
  }
  INPUTS["trk-text"] = (v) => {
    state.csv.trackingText = v
    persistState()
  }
  INPUTS["trk-file"] = async (_v, el) => {
    const file = el.files && el.files[0]
    if (!file) return
    try {
      const buf = await file.arrayBuffer()
      const text = new TextDecoder("utf-8").decode(buf)
      state.csv.trackingText = text.replace(/^﻿/, "")
      persistState()
      renderCsvTab()
      showToast("CSVを読み込みました。「貼り付けた追跡番号を反映」を押してください")
    } catch {
      showToast("ファイルを読み込めませんでした")
    }
    el.value = ""
  }

  function showTrackingResult(r) {
    const box = document.getElementById("trk-result")
    if (!box) return
    box.innerHTML = `<div class="alert ${r.ok ? "alert-ok" : "alert-warn"}">${r.ok}件を「出荷済」にしました。${
      r.missing.length ? `一致しなかった番号：${h(r.missing.join("、"))}` : ""
    }</div>`
  }

  ACTIONS["csv-ship-download"] = () => {
    const targets = instructionOrders(state.csv.warehouse)
    if (!targets.length) return
    const whIndex = WAREHOUSES.indexOf(state.csv.warehouse)
    const wh = state.csv.warehouse === "all" || whIndex < 0 ? "all" : `wh${whIndex + 1}`
    downloadCsv(`${APP_ID}-shipping-${wh}-${stampStr()}.csv`, SHIP_HEADERS, shipRows(targets))
    showToast("出荷指示CSVをダウンロードしました")
  }
  ACTIONS["csv-mall-download"] = () => {
    downloadCsv(`${APP_ID}-mall-tracking-${stampStr()}.csv`, MALL_HEADERS, mallRows())
    showToast("モール反映用CSVをダウンロードしました")
  }
  ACTIONS["trk-sample"] = () => {
    const pending = state.orders.filter((o) => o.status === "出荷指示済")
    if (!pending.length) {
      showToast("出荷指示済の受注がありません")
      return
    }
    state.csv.trackingText = pending
      .map(
        (o, i) =>
          `${o.orderNo},${String(466300000000 + (Date.now() % 100000000) + i * 7919).slice(0, 12)}`,
      )
      .join("\n")
    persistState()
    renderCsvTab()
  }
  ACTIONS["trk-bulk"] = () => {
    const pairs = parseTrackingText(state.csv.trackingText)
    if (!pairs.length) {
      showToast("「受注番号,追跡番号」の形式で入力してください")
      return
    }
    const r = applyTracking(pairs)
    if (r.ok) state.csv.trackingText = ""
    persistState()
    renderCsvTab()
    showTrackingResult(r)
    showToast(`${r.ok}件に追跡番号を反映しました`)
  }
  ACTIONS["trk-one"] = (id) => {
    const o = byId(state.orders, id)
    const input = document.getElementById(`trk-${id}`)
    const val = input ? input.value.trim() : ""
    if (!o || !val) {
      showToast("追跡番号を入力してください")
      return
    }
    o.tracking = val
    o.status = "出荷済"
    o.shippedAt = todayStr()
    showToast(`${o.orderNo} を出荷済にしました`)
    saveAndRender("csv")
  }

  renderAll()
  initFolderHandle()
})()
