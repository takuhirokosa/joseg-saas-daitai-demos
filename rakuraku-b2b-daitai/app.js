;(() => {
  "use strict"

  const APP_ID = "rakuraku-b2b-daitai"
  const ACTIONS = {}
  const INPUTS = {}
  const TAB_RENDERERS = {
    board: renderBoardTab,
    prices: renderPricesTab,
    docs: renderDocsTab,
  }
  const DATA_CSV_DESC =
    "受注明細・取引先別単価（最小ロット）・取引先マスタを、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。"
  const DATA_JSON_DESC =
    "取引先・品目・取引先別単価・受注・発行元情報をまとめてJSON形式で保存・復元できます。"

  const TAX_RATE = 0.1
  const FLOW = ["受注", "出荷準備", "納品済", "請求済"]
  const FLOW_BADGE = {
    受注: "badge-gray",
    出荷準備: "badge-amber",
    納品済: "badge-blue",
    請求済: "badge-green",
  }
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
  ]

  const CSV_SETS = [
    {
      id: "orders",
      label: "受注明細CSV",
      headers: [
        "受注番号",
        "受注日",
        "納品予定日",
        "取引先",
        "ステータス",
        "品目コード",
        "品名",
        "数量",
        "単位",
        "単価",
        "金額",
      ],
      rows: () =>
        state.orders.flatMap((o) =>
          o.lines.map((l) => {
            const it = byId(state.items, l.itemId)
            return [
              o.no,
              o.date,
              o.deliveryDate,
              partnerName(o.partnerId),
              o.status,
              it ? it.code : "",
              it ? it.name : "（削除済み品目）",
              l.qty,
              it ? it.unit : "",
              l.unitPrice,
              l.qty * l.unitPrice,
            ]
          }),
        ),
    },
    {
      id: "partner-prices",
      label: "取引先別単価CSV",
      headers: [
        "取引先",
        "品目コード",
        "品名",
        "標準単価",
        "取引先単価",
        "割引率(%)",
        "最小ロット",
      ],
      rows: () =>
        state.partnerPrices.map((pp) => {
          const it = byId(state.items, pp.itemId)
          const base = it ? it.basePrice : 0
          return [
            partnerName(pp.partnerId),
            it ? it.code : "",
            it ? it.name : "（削除済み品目）",
            base,
            pp.price,
            base ? Math.round((1 - pp.price / base) * 1000) / 10 : 0,
            pp.minLot,
          ]
        }),
    },
    {
      id: "partners",
      label: "取引先マスタCSV",
      headers: ["ID", "取引先名", "住所", "担当者", "支払条件", "メモ"],
      rows: () =>
        state.partners.map((p) => [p.id, p.name, p.address, p.contact, termLabel(p.term), p.note]),
    },
  ]

  function createSamplePartners() {
    return [
      {
        id: "pt-1",
        name: "株式会社マルヨシ食品",
        address: "東京都足立区千住旭町12-3",
        contact: "購買部 渡辺様",
        term: "eom_next_eom",
        note: "毎週月・木に定期発注。",
      },
      {
        id: "pt-2",
        name: "北関東メディカル株式会社",
        address: "埼玉県さいたま市大宮区桜木町4-8",
        contact: "物流課 佐々木様",
        term: "d20_next_d10",
        note: "納品書は施設ごとに分けて同梱。",
      },
      {
        id: "pt-3",
        name: "有限会社花里フラワー",
        address: "千葉県船橋市本町6-1-15",
        contact: "花里様（代表）",
        term: "d15_next_eom",
        note: "FAX注文からの置き換え中。",
      },
      {
        id: "pt-4",
        name: "東海パッケージ株式会社",
        address: "愛知県一宮市栄3-22-7",
        contact: "資材課 山口様",
        term: "eom_next2_d10",
        note: "年間契約。単価は半期ごとに改定。",
      },
      {
        id: "pt-5",
        name: "株式会社みらい建材",
        address: "神奈川県厚木市中町2-9-1",
        contact: "経理 木村様",
        term: "eom_next_eom",
        note: "現場直送が多い。納品先を備考に記載。",
      },
      {
        id: "pt-6",
        name: "九州フーズサービス株式会社",
        address: "福岡県久留米市東町18-4",
        contact: "仕入担当 林様",
        term: "eom_next_eom",
        note: "大口。最小ロット割れは受注不可。",
      },
    ]
  }

  function createSampleItems() {
    return [
      {
        id: "it-1",
        code: "WTR-500",
        name: "国産天然水 500ml（24本入）",
        unit: "箱",
        basePrice: 2200,
      },
      {
        id: "it-2",
        code: "BOX-M20",
        name: "配送用段ボール Mサイズ（20枚束）",
        unit: "束",
        basePrice: 1800,
      },
      {
        id: "it-3",
        code: "GLV-N100",
        name: "ニトリル手袋 Mサイズ（100枚入）",
        unit: "箱",
        basePrice: 780,
      },
      { id: "it-4", code: "SOY-1L", name: "業務用醤油 1L", unit: "本", basePrice: 520 },
      {
        id: "it-5",
        code: "PTW-40",
        name: "業務用ペーパータオル（200枚×40袋）",
        unit: "ケース",
        basePrice: 3600,
      },
      { id: "it-6", code: "ALC-5L", name: "アルコール除菌剤 5L", unit: "缶", basePrice: 3200 },
    ]
  }

  function createSamplePartnerPrices() {
    const pp = (id, partnerId, itemId, price, minLot) => ({ id, partnerId, itemId, price, minLot })
    return [
      pp("pp-1", "pt-1", "it-1", 1980, 10),
      pp("pp-2", "pt-1", "it-4", 460, 12),
      pp("pp-3", "pt-1", "it-5", 3300, 5),
      pp("pp-4", "pt-2", "it-3", 690, 20),
      pp("pp-5", "pt-2", "it-6", 2900, 4),
      pp("pp-6", "pt-2", "it-5", 3400, 5),
      pp("pp-7", "pt-3", "it-2", 1700, 5),
      pp("pp-8", "pt-4", "it-2", 1450, 30),
      pp("pp-9", "pt-5", "it-3", 720, 10),
      pp("pp-10", "pt-5", "it-2", 1650, 10),
      pp("pp-11", "pt-6", "it-1", 1900, 30),
      pp("pp-12", "pt-6", "it-4", 440, 24),
    ]
  }

  function createSampleOrders() {
    const prices = createSamplePartnerPrices()
    const items = createSampleItems()
    const mk = (id, no, offset, partnerId, specs, status, deliveryOffset, note) => ({
      id,
      no,
      date: dayOffset(offset),
      partnerId,
      lines: specs.map(([itemId, qty]) => {
        const hit = prices.find((p) => p.partnerId === partnerId && p.itemId === itemId)
        const it = items.find((i) => i.id === itemId)
        return { itemId, qty, unitPrice: hit ? hit.price : it.basePrice }
      }),
      status,
      deliveryDate: dayOffset(deliveryOffset),
      note,
    })
    return [
      mk(
        "r-1",
        "RB-0006",
        0,
        "pt-6",
        [
          ["it-1", 60],
          ["it-4", 48],
        ],
        "受注",
        3,
        "大口。九州倉庫より出荷。",
      ),
      mk(
        "r-2",
        "RB-0005",
        -1,
        "pt-1",
        [
          ["it-1", 20],
          ["it-5", 10],
        ],
        "受注",
        2,
        "木曜定期便に同梱。",
      ),
      mk(
        "r-3",
        "RB-0004",
        -3,
        "pt-2",
        [
          ["it-3", 40],
          ["it-6", 8],
        ],
        "出荷準備",
        1,
        "納品書は施設別に2通。",
      ),
      mk(
        "r-4",
        "RB-0003",
        -6,
        "pt-5",
        [
          ["it-3", 20],
          ["it-2", 20],
        ],
        "納品済",
        -3,
        "現場直送：厚木市中町の資材置場。",
      ),
      mk("r-5", "RB-0002", -10, "pt-4", [["it-2", 60]], "請求済", -7, "半期契約単価で請求済み。"),
      mk(
        "r-6",
        "RB-0001",
        -14,
        "pt-3",
        [["it-2", 10]],
        "請求済",
        -11,
        "初回のWeb発注。FAXから移行。",
      ),
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "board",
      partners: createSamplePartners(),
      items: createSampleItems(),
      partnerPrices: createSamplePartnerPrices(),
      orders: createSampleOrders(),
      priceFilterPartnerId: "pt-1",
      issuer: {
        name: "株式会社オートトレード（サンプル）",
        address: "〒100-0001 東京都千代田区千代田1-1-1 サンプルビル5F",
        tel: "03-0000-0000",
        regNo: "T1234567890123",
        bank: "サンプル銀行 本店 普通 1234567 カ）オートトレード",
      },
      doc: { type: "delivery", orderId: "r-4", partnerId: "pt-5", month: todayStr().slice(0, 7) },
    }
  }

  function mergeState(parsed) {
    if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.partners)) return null
    const base = createDefaultState()
    return {
      ...base,
      ...parsed,
      items: Array.isArray(parsed.items) ? parsed.items : base.items,
      partnerPrices: Array.isArray(parsed.partnerPrices) ? parsed.partnerPrices : [],
      issuer: { ...base.issuer, ...(parsed.issuer || {}) },
      doc: { ...base.doc, ...(parsed.doc || {}) },
    }
  }

  function resetToZero(s) {
    s.partners = []
    s.items = []
    s.partnerPrices = []
    s.orders = []
    s.priceFilterPartnerId = ""
    s.doc = { ...s.doc, orderId: "", partnerId: "" }
  }

  // ----- 計算ロジック -----
  function termInfo(value) {
    return TERMS.find((t) => t.value === value) || TERMS[0]
  }
  function termLabel(value) {
    return termInfo(value).label
  }
  function partnerName(id) {
    const p = byId(state.partners, id)
    return p ? p.name : "（削除済み取引先）"
  }
  function findPartnerPrice(partnerId, itemId) {
    return state.partnerPrices.find((p) => p.partnerId === partnerId && p.itemId === itemId) || null
  }
  function priceFor(partnerId, itemId) {
    const pp = findPartnerPrice(partnerId, itemId)
    if (pp) return { price: pp.price, minLot: pp.minLot, custom: true }
    const it = byId(state.items, itemId)
    return { price: it ? it.basePrice : 0, minLot: 1, custom: false }
  }
  function orderSubtotal(o) {
    return sumBy(o.lines, (l) => l.qty * l.unitPrice)
  }
  function totalsOf(subtotal) {
    const tax = Math.floor(subtotal * TAX_RATE)
    return { subtotal, tax, total: subtotal + tax }
  }
  function monthEnd(y, m) {
    return new Date(y, m + 1, 0).getDate()
  }
  function dueDateForMonth(month, term) {
    const t = termInfo(term)
    const [yy, mm] = month.split("-").map(Number)
    let y = yy
    let m = mm - 1 + t.payMonths
    y += Math.floor(m / 12)
    m = ((m % 12) + 12) % 12
    const day = t.payDay === 31 ? monthEnd(y, m) : Math.min(t.payDay, monthEnd(y, m))
    return `${y}-${pad2(m + 1)}-${pad2(day)}`
  }
  function nextOrderNo() {
    const max = state.orders.reduce((mx, o) => {
      const n = Number(String(o.no).replace(/\D/g, ""))
      return Number.isFinite(n) && n > mx ? n : mx
    }, 0)
    return `RB-${String(max + 1).padStart(4, "0")}`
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

  // ===== タブ1：取引先受注ボード =====
  function renderBoardTab() {
    const panel = document.getElementById("tab-board")
    const sum = (status) =>
      sumBy(
        state.orders.filter((o) => o.status === status),
        orderSubtotal,
      )
    const thisMonth = todayStr().slice(0, 7)
    const monthSales = sumBy(
      state.orders.filter((o) => o.date.slice(0, 7) === thisMonth),
      orderSubtotal,
    )

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">今月の受注額（税抜）</div><div class="kpi-value primary">${formatYen(monthSales)}</div><div class="kpi-sub">受注日が今月の合計</div></div>
        <div class="kpi-card"><div class="kpi-label">出荷待ち（受注＋出荷準備）</div><div class="kpi-value accent">${state.orders.filter((o) => o.status === "受注" || o.status === "出荷準備").length}件</div><div class="kpi-sub">${formatYen(sum("受注") + sum("出荷準備"))}</div></div>
        <div class="kpi-card"><div class="kpi-label">請求待ち（納品済）</div><div class="kpi-value">${formatYen(sum("納品済"))}</div><div class="kpi-sub">納品書・請求書の作成対象</div></div>
        <div class="kpi-card"><div class="kpi-label">請求済（税抜）</div><div class="kpi-value success">${formatYen(sum("請求済"))}</div><div class="kpi-sub">全${state.orders.length}件中</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">取引先受注ボード</h2>
            <p class="card-subtitle">カード右下の「◀ ▶」でステータスを進めます。納品済になったら「書類を作る」から納品書・請求書へ。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="order-add">＋ 受注を登録</button>
        </div>
        <div class="kanban">
          ${FLOW.map((st) => {
            const list = state.orders
              .filter((o) => o.status === st)
              .sort((a, b) => (a.deliveryDate < b.deliveryDate ? -1 : 1))
            return `<div class="kanban-col">
              <div class="kanban-col-head"><span>${h(st)}</span><span class="kanban-count">${list.length}</span></div>
              ${list.length ? list.map((o) => orderCardHtml(o)).join("") : `<p class="small muted">なし</p>`}
            </div>`
          }).join("")}
        </div>
      </div>
    `
  }

  function orderCardHtml(o) {
    const idx = FLOW.indexOf(o.status)
    const sub = orderSubtotal(o)
    const items = o.lines
      .map((l) => {
        const it = byId(state.items, l.itemId)
        return `${it ? it.name : "（削除済み）"} ×${l.qty}`
      })
      .join("、")
    return `<div class="order-card">
      <div class="order-no">${h(o.no)}</div>
      <div class="order-sub"><strong>${h(partnerName(o.partnerId))}</strong></div>
      <div class="order-sub">${h(items)}</div>
      <div class="order-sub">納品予定 ${h(shortDate(o.deliveryDate))}／<strong>${formatYen(sub)}</strong>（税抜）</div>
      ${o.note ? `<div class="order-sub">📝 ${h(o.note)}</div>` : ""}
      <div class="btn-row" style="margin-top:8px;">
        <button type="button" class="btn btn-sm" data-act="order-back" data-id="${h(o.id)}" ${idx <= 0 ? "disabled" : ""} aria-label="ひとつ戻す">◀</button>
        <button type="button" class="btn btn-primary btn-sm" data-act="order-next" data-id="${h(o.id)}" ${idx >= FLOW.length - 1 ? "disabled" : ""} aria-label="ひとつ進める">▶ ${idx < FLOW.length - 1 ? h(FLOW[idx + 1]) : "完了"}</button>
      </div>
      <div class="btn-row" style="margin-top:6px;">
        ${o.status === "納品済" || o.status === "請求済" ? `<button type="button" class="btn btn-accent btn-sm" data-act="order-doc" data-id="${h(o.id)}">書類を作る</button>` : ""}
        <button type="button" class="btn btn-sm" data-act="order-edit" data-id="${h(o.id)}">編集</button>
        <button type="button" class="btn btn-danger btn-sm" data-act="order-del" data-id="${h(o.id)}">削除</button>
      </div>
    </div>`
  }

  ACTIONS["order-next"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    const idx = FLOW.indexOf(o.status)
    if (idx < FLOW.length - 1) o.status = FLOW[idx + 1]
    showToast(`${o.no} を「${o.status}」へ進めました`)
    saveAndRender("board")
  }
  ACTIONS["order-back"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    const idx = FLOW.indexOf(o.status)
    if (idx > 0) o.status = FLOW[idx - 1]
    showToast(`${o.no} を「${o.status}」へ戻しました`)
    saveAndRender("board")
  }
  ACTIONS["order-doc"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    state.doc = { ...state.doc, type: "delivery", orderId: o.id, partnerId: o.partnerId }
    switchTab("docs")
  }
  ACTIONS["order-del"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    confirmAction(`受注 ${o.no} を削除しますか？`, () => {
      state.orders = state.orders.filter((x) => x.id !== id)
      showToast("受注を削除しました")
      saveAndRender("board")
    })
  }
  ACTIONS["order-edit"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    openFormModal({
      title: `受注 ${o.no} を編集`,
      intro: "明細を変えたい場合は、削除して「＋ 受注を登録」から登録し直してください。",
      fields: [
        {
          name: "status",
          label: "ステータス",
          type: "select",
          options: FLOW.map((s) => ({ value: s, label: s })),
          value: o.status,
        },
        { name: "deliveryDate", label: "納品予定日", type: "date", value: o.deliveryDate },
        {
          name: "note",
          label: "備考（納品先・指示）",
          type: "textarea",
          value: o.note,
          full: true,
        },
      ],
      submitLabel: "更新する",
      onSubmit: (v) => {
        Object.assign(o, {
          status: v.status,
          deliveryDate: v.deliveryDate || o.deliveryDate,
          note: v.note,
        })
        showToast("受注を更新しました")
        saveAndRender("board")
      },
    })
  }
  ACTIONS["order-add"] = () => {
    if (!state.partners.length || !state.items.length) {
      showToast("先に取引先と品目を登録してください")
      return
    }
    const itemOpts = state.items.map((i) => ({ value: i.id, label: `${i.code} ${i.name}` }))
    const optional = [{ value: "", label: "（なし）" }, ...itemOpts]
    openFormModal({
      title: "受注を登録（取引先別単価を自動適用）",
      intro:
        "最小ロットに満たない明細は登録できません。単価は「単価・最小ロット」タブの設定から自動で入ります。",
      fields: [
        {
          name: "partnerId",
          label: "取引先",
          type: "select",
          options: state.partners.map((p) => ({ value: p.id, label: p.name })),
          value: state.partners[0].id,
          full: true,
        },
        {
          name: "item1",
          label: "品目1",
          type: "select",
          options: itemOpts,
          value: state.items[0].id,
        },
        { name: "qty1", label: "数量1", type: "number", min: 1, value: 10 },
        { name: "item2", label: "品目2（任意）", type: "select", options: optional, value: "" },
        { name: "qty2", label: "数量2", type: "number", min: 1, value: 10 },
        { name: "item3", label: "品目3（任意）", type: "select", options: optional, value: "" },
        { name: "qty3", label: "数量3", type: "number", min: 1, value: 10 },
        { name: "deliveryDate", label: "納品予定日", type: "date", value: dayOffset(3) },
        { name: "note", label: "備考", type: "text", value: "" },
      ],
      submitLabel: "登録する",
      onSubmit: (v) => {
        const lines = []
        const errs = []
        ;[1, 2, 3].forEach((n) => {
          const itemId = v[`item${n}`]
          const qty = Math.floor(v[`qty${n}`])
          if (!itemId) return
          const pr = priceFor(v.partnerId, itemId)
          const it = byId(state.items, itemId)
          if (qty < pr.minLot)
            errs.push(`${it.name}：最小ロット${pr.minLot}${it.unit}に満たない（${qty}）`)
          const exist = lines.find((l) => l.itemId === itemId)
          if (exist) exist.qty += qty
          else lines.push({ itemId, qty, unitPrice: pr.price })
        })
        if (!lines.length) return false
        if (errs.length) {
          window.alert("登録できません。\n" + errs.join("\n"))
          return false
        }
        state.orders.unshift({
          id: uid("r"),
          no: nextOrderNo(),
          date: todayStr(),
          partnerId: v.partnerId,
          lines,
          status: "受注",
          deliveryDate: v.deliveryDate || dayOffset(3),
          note: v.note,
        })
        showToast("受注を登録しました")
        saveAndRender("board")
      },
    })
  }

  // ===== タブ2：取引先別単価・最小ロット =====
  function renderPricesTab() {
    const panel = document.getElementById("tab-prices")
    if (!byId(state.partners, state.priceFilterPartnerId) && state.partners.length) {
      state.priceFilterPartnerId = state.partners[0].id
    }
    const pid = state.priceFilterPartnerId
    const rows = state.items.map((it) => ({ it, pp: findPartnerPrice(pid, it.id) }))

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">取引先別 単価・最小ロット</h2>
            <p class="card-subtitle">取引先を選び、品目ごとの専用単価と最小ロットを設定します。未設定の品目は標準単価・ロット1で受注されます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="pp-add">＋ 単価を設定</button>
        </div>
        <div class="chip-row" style="margin-bottom:12px;">
          ${state.partners.map((p) => `<button type="button" class="chip ${p.id === pid ? "active" : ""}" data-act="pp-filter" data-id="${h(p.id)}">${h(p.name)}</button>`).join("") || `<span class="muted small">取引先が未登録です。</span>`}
        </div>
        ${
          state.items.length && state.partners.length
            ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th>品目</th><th class="num">標準単価</th><th class="num">取引先単価</th><th class="num">割引率</th><th class="num">最小ロット</th><th></th></tr></thead>
          <tbody>
          ${rows
            .map(({ it, pp }) => {
              const disc =
                pp && it.basePrice ? Math.round((1 - pp.price / it.basePrice) * 1000) / 10 : 0
              return `<tr>
                <td><strong>${h(it.name)}</strong><div class="small muted">${h(it.code)}／${h(it.unit)}</div></td>
                <td class="num">${formatYen(it.basePrice)}</td>
                <td class="num">${pp ? `<strong>${formatYen(pp.price)}</strong>` : `<span class="muted">標準</span>`}</td>
                <td class="num">${pp ? `${disc}%引` : "—"}</td>
                <td class="num">${pp ? `${pp.minLot}${h(it.unit)}` : "1"}</td>
                <td class="act">
                  ${
                    pp
                      ? `<button type="button" class="btn btn-sm" data-act="pp-edit" data-id="${h(pp.id)}">編集</button>
                         <button type="button" class="btn btn-danger btn-sm" data-act="pp-del" data-id="${h(pp.id)}">解除</button>`
                      : `<button type="button" class="btn btn-sm" data-act="pp-quick" data-id="${h(it.id)}">設定</button>`
                  }
                </td>
              </tr>`
            })
            .join("")}
          </tbody></table></div>`
            : emptyState("品目または取引先がありません", "下のマスタから追加してください。")
        }
      </div>

      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">品目マスタ</h2>
            <button type="button" class="btn btn-primary btn-sm" data-act="item-add">＋ 追加</button>
          </div>
          ${
            state.items.length
              ? `<div class="table-scroll"><table class="data-table"><thead><tr><th>品目</th><th class="num">標準単価</th><th></th></tr></thead><tbody>
            ${state.items
              .map(
                (it) => `<tr>
              <td><strong>${h(it.name)}</strong><div class="small muted">${h(it.code)}／${h(it.unit)}</div></td>
              <td class="num">${formatYen(it.basePrice)}</td>
              <td class="act"><button type="button" class="btn btn-sm" data-act="item-edit" data-id="${h(it.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-act="item-del" data-id="${h(it.id)}">削除</button></td></tr>`,
              )
              .join("")}
            </tbody></table></div>`
              : emptyState("品目がありません", "「＋ 追加」から登録できます。")
          }
        </div>
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">取引先マスタ</h2>
            <button type="button" class="btn btn-primary btn-sm" data-act="partner-add">＋ 追加</button>
          </div>
          ${
            state.partners.length
              ? `<div class="table-scroll"><table class="data-table"><thead><tr><th>取引先</th><th>支払条件</th><th></th></tr></thead><tbody>
            ${state.partners
              .map(
                (p) => `<tr>
              <td><strong>${h(p.name)}</strong><div class="small muted">${h(p.contact)}</div></td>
              <td>${h(termLabel(p.term))}</td>
              <td class="act"><button type="button" class="btn btn-sm" data-act="partner-edit" data-id="${h(p.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-act="partner-del" data-id="${h(p.id)}">削除</button></td></tr>`,
              )
              .join("")}
            </tbody></table></div>`
              : emptyState("取引先がありません", "「＋ 追加」から登録できます。")
          }
        </div>
      </div>
    `
  }

  ACTIONS["pp-filter"] = (id) => {
    state.priceFilterPartnerId = id
    saveAndRender("prices")
  }

  function ppFields(pp, partnerId, itemId) {
    return [
      {
        name: "partnerId",
        label: "取引先",
        type: "select",
        options: state.partners.map((p) => ({ value: p.id, label: p.name })),
        value: pp ? pp.partnerId : partnerId,
        full: true,
      },
      {
        name: "itemId",
        label: "品目",
        type: "select",
        options: state.items.map((i) => ({ value: i.id, label: `${i.code} ${i.name}` })),
        value: pp ? pp.itemId : itemId,
        full: true,
      },
      {
        name: "price",
        label: "取引先単価（円）",
        type: "number",
        min: 1,
        value: pp ? pp.price : (byId(state.items, itemId) || {}).basePrice || 1000,
      },
      { name: "minLot", label: "最小ロット", type: "number", min: 1, value: pp ? pp.minLot : 1 },
    ]
  }

  function savePartnerPrice(editing, v) {
    if (v.price < 1) return false
    const dup = state.partnerPrices.find(
      (x) =>
        x.partnerId === v.partnerId && x.itemId === v.itemId && (!editing || x.id !== editing.id),
    )
    if (dup) {
      window.alert("同じ取引先×品目の単価がすでにあります。編集から変更してください。")
      return false
    }
    const rec = {
      partnerId: v.partnerId,
      itemId: v.itemId,
      price: v.price,
      minLot: Math.max(1, Math.floor(v.minLot)),
    }
    if (editing) Object.assign(editing, rec)
    else state.partnerPrices.push({ id: uid("pp"), ...rec })
    showToast("単価を保存しました")
    saveAndRender("prices")
    return true
  }

  ACTIONS["pp-add"] = () => {
    if (!state.partners.length || !state.items.length) {
      showToast("先に取引先と品目を登録してください")
      return
    }
    openFormModal({
      title: "取引先別単価を設定",
      fields: ppFields(null, state.priceFilterPartnerId || state.partners[0].id, state.items[0].id),
      submitLabel: "設定する",
      onSubmit: (v) => savePartnerPrice(null, v),
    })
  }
  ACTIONS["pp-quick"] = (itemId) => {
    openFormModal({
      title: "取引先別単価を設定",
      fields: ppFields(null, state.priceFilterPartnerId, itemId),
      submitLabel: "設定する",
      onSubmit: (v) => savePartnerPrice(null, v),
    })
  }
  ACTIONS["pp-edit"] = (id) => {
    const pp = byId(state.partnerPrices, id)
    if (!pp) return
    openFormModal({
      title: "取引先別単価を編集",
      fields: ppFields(pp),
      submitLabel: "更新する",
      onSubmit: (v) => savePartnerPrice(pp, v),
    })
  }
  ACTIONS["pp-del"] = (id) => {
    confirmAction("この取引先別単価を解除し、標準単価に戻しますか？", () => {
      state.partnerPrices = state.partnerPrices.filter((x) => x.id !== id)
      showToast("単価を解除しました")
      saveAndRender("prices")
    })
  }

  function itemFields(it) {
    return [
      { name: "code", label: "品目コード", type: "text", required: true, value: it ? it.code : "" },
      { name: "unit", label: "単位", type: "text", required: true, value: it ? it.unit : "箱" },
      {
        name: "name",
        label: "品名",
        type: "text",
        required: true,
        value: it ? it.name : "",
        full: true,
      },
      {
        name: "basePrice",
        label: "標準単価（円）",
        type: "number",
        min: 1,
        value: it ? it.basePrice : 1000,
      },
    ]
  }
  ACTIONS["item-add"] = () => {
    openFormModal({
      title: "品目を追加",
      fields: itemFields(null),
      submitLabel: "追加する",
      onSubmit: (v) => {
        if (!v.code || !v.name) return false
        state.items.push({ id: uid("it"), ...v })
        showToast("品目を追加しました")
        saveAndRender("prices")
      },
    })
  }
  ACTIONS["item-edit"] = (id) => {
    const it = byId(state.items, id)
    if (!it) return
    openFormModal({
      title: "品目を編集",
      fields: itemFields(it),
      submitLabel: "更新する",
      onSubmit: (v) => {
        if (!v.code || !v.name) return false
        Object.assign(it, v)
        showToast("品目を更新しました")
        saveAndRender("prices")
      },
    })
  }
  ACTIONS["item-del"] = (id) => {
    const it = byId(state.items, id)
    if (!it) return
    confirmAction(`品目「${it.name}」と関連する取引先別単価を削除しますか？`, () => {
      state.items = state.items.filter((x) => x.id !== id)
      state.partnerPrices = state.partnerPrices.filter((x) => x.itemId !== id)
      showToast("品目を削除しました")
      saveAndRender("prices")
    })
  }

  function partnerFields(p) {
    return [
      {
        name: "name",
        label: "取引先名",
        type: "text",
        required: true,
        value: p ? p.name : "",
        full: true,
      },
      { name: "address", label: "住所", type: "text", value: p ? p.address : "", full: true },
      { name: "contact", label: "担当者", type: "text", value: p ? p.contact : "" },
      {
        name: "term",
        label: "支払条件",
        type: "select",
        options: TERMS.map((t) => ({ value: t.value, label: t.label })),
        value: p ? p.term : "eom_next_eom",
      },
      { name: "note", label: "メモ", type: "textarea", value: p ? p.note : "", full: true },
    ]
  }
  ACTIONS["partner-add"] = () => {
    openFormModal({
      title: "取引先を追加",
      fields: partnerFields(null),
      submitLabel: "追加する",
      onSubmit: (v) => {
        if (!v.name) return false
        state.partners.push({ id: uid("pt"), ...v })
        showToast("取引先を追加しました")
        saveAndRender("prices")
      },
    })
  }
  ACTIONS["partner-edit"] = (id) => {
    const p = byId(state.partners, id)
    if (!p) return
    openFormModal({
      title: "取引先を編集",
      fields: partnerFields(p),
      submitLabel: "更新する",
      onSubmit: (v) => {
        if (!v.name) return false
        Object.assign(p, v)
        showToast("取引先を更新しました")
        saveAndRender("prices")
      },
    })
  }
  ACTIONS["partner-del"] = (id) => {
    const p = byId(state.partners, id)
    if (!p) return
    confirmAction(
      `取引先「${p.name}」と関連する単価を削除しますか？（過去の受注は残ります）`,
      () => {
        state.partners = state.partners.filter((x) => x.id !== id)
        state.partnerPrices = state.partnerPrices.filter((x) => x.partnerId !== id)
        showToast("取引先を削除しました")
        saveAndRender("prices")
      },
    )
  }

  // ===== タブ3：納品書・請求書プレビュー =====
  function docOrders() {
    return state.orders.filter((o) => o.status === "納品済" || o.status === "請求済")
  }

  function paperDelivery(o) {
    const iss = state.issuer
    const partner = byId(state.partners, o.partnerId)
    const t = totalsOf(orderSubtotal(o))
    return `<div id="print-area" class="paper">
      <h3>納 品 書</h3>
      <div class="paper-head">
        <div>
          <div class="paper-to">${h(partner ? partner.name : "（削除済み取引先）")} 御中</div>
          <div>${h(partner ? partner.address : "")}</div>
          <div class="paper-sum">合計金額（税込）　${formatYen(t.total)}</div>
        </div>
        <div>
          <div>納品書番号：DN-${h(o.no)}</div>
          <div>納品日：${h(o.deliveryDate)}</div>
          <div>受注日：${h(o.date)}</div>
          <div style="margin-top:8px;"><strong>${h(iss.name)}</strong></div>
          <div>${h(iss.address)}</div>
          <div>TEL ${h(iss.tel)}</div>
          <div>登録番号 ${h(iss.regNo)}</div>
        </div>
      </div>
      <table class="data-table">
        <thead><tr><th>品名</th><th class="num">数量</th><th>単位</th><th class="num">単価</th><th class="num">金額</th></tr></thead>
        <tbody>
        ${o.lines
          .map((l) => {
            const it = byId(state.items, l.itemId)
            return `<tr><td>${h(it ? it.name : "（削除済み品目）")}</td><td class="num">${l.qty}</td><td>${h(it ? it.unit : "")}</td><td class="num">${formatYen(l.unitPrice)}</td><td class="num">${formatYen(l.qty * l.unitPrice)}</td></tr>`
          })
          .join("")}
        <tr class="row-total"><td colspan="4" class="num">小計</td><td class="num">${formatYen(t.subtotal)}</td></tr>
        <tr class="row-total"><td colspan="4" class="num">消費税（10%）</td><td class="num">${formatYen(t.tax)}</td></tr>
        <tr class="row-total"><td colspan="4" class="num">合計</td><td class="num">${formatYen(t.total)}</td></tr>
        </tbody>
      </table>
      <div class="paper-note">備考：${h(o.note || "なし")}<br />上記の通り納品いたしました。ご査収のほどお願い申し上げます。</div>
    </div>`
  }

  function invoiceTargets() {
    const d = state.doc
    return docOrders().filter(
      (o) => o.partnerId === d.partnerId && o.deliveryDate.slice(0, 7) === d.month,
    )
  }

  function paperInvoice() {
    const iss = state.issuer
    const d = state.doc
    const partner = byId(state.partners, d.partnerId)
    const orders = invoiceTargets().sort((a, b) => (a.deliveryDate < b.deliveryDate ? -1 : 1))
    const sub = sumBy(orders, orderSubtotal)
    const t = totalsOf(sub)
    const due = partner ? dueDateForMonth(d.month, partner.term) : ""
    return `<div id="print-area" class="paper">
      <h3>請 求 書</h3>
      <div class="paper-head">
        <div>
          <div class="paper-to">${h(partner ? partner.name : "（取引先を選択）")} 御中</div>
          <div>${h(partner ? partner.address : "")}</div>
          <div class="paper-sum">ご請求金額（税込）　${formatYen(t.total)}</div>
          <div>お支払期日：<strong>${h(due)}</strong></div>
        </div>
        <div>
          <div>請求書番号：INV-${h(d.month.replace("-", ""))}-${h((partner ? partner.id : "xx").replace(/\D/g, "").padStart(2, "0"))}</div>
          <div>請求対象月：${h(d.month)}</div>
          <div>発行日：${h(todayStr())}</div>
          <div style="margin-top:8px;"><strong>${h(iss.name)}</strong></div>
          <div>${h(iss.address)}</div>
          <div>TEL ${h(iss.tel)}</div>
          <div>登録番号 ${h(iss.regNo)}</div>
        </div>
      </div>
      ${
        orders.length
          ? `<table class="data-table">
        <thead><tr><th>納品日</th><th>納品書No.</th><th>品名</th><th class="num">数量</th><th class="num">単価</th><th class="num">金額</th></tr></thead>
        <tbody>
        ${orders
          .flatMap((o) =>
            o.lines.map((l) => {
              const it = byId(state.items, l.itemId)
              return `<tr><td>${h(shortDate(o.deliveryDate))}</td><td>DN-${h(o.no)}</td><td>${h(it ? it.name : "（削除済み品目）")}</td><td class="num">${l.qty}</td><td class="num">${formatYen(l.unitPrice)}</td><td class="num">${formatYen(l.qty * l.unitPrice)}</td></tr>`
            }),
          )
          .join("")}
        <tr class="row-total"><td colspan="5" class="num">小計</td><td class="num">${formatYen(t.subtotal)}</td></tr>
        <tr class="row-total"><td colspan="5" class="num">消費税（10%）</td><td class="num">${formatYen(t.tax)}</td></tr>
        <tr class="row-total"><td colspan="5" class="num">ご請求合計</td><td class="num">${formatYen(t.total)}</td></tr>
        </tbody></table>`
          : `<p class="muted">この取引先・この月に「納品済／請求済」の受注がありません。</p>`
      }
      <div class="paper-note">お振込先：${h(iss.bank)}<br />恐れ入りますが、振込手数料はご負担をお願いいたします。</div>
    </div>`
  }

  function renderDocsTab() {
    const panel = document.getElementById("tab-docs")
    const d = state.doc
    const targets = docOrders()
    if (!byId(targets, d.orderId) && targets.length) d.orderId = targets[0].id
    if (!byId(state.partners, d.partnerId) && state.partners.length)
      d.partnerId = state.partners[0].id
    const order = byId(state.orders, d.orderId)
    const isInvoice = d.type === "invoice"
    const invTargets = isInvoice ? invoiceTargets() : []

    panel.innerHTML = `
      <div class="grid-2">
        <div>
          <div class="card">
            <h2 class="card-title">書類の設定</h2>
            <div class="form-group" style="margin-top:12px;">
              <label class="form-label" for="doc-type">書類の種類</label>
              <select id="doc-type" class="form-select" data-change="doc-type">
                ${optionsHtml(
                  [
                    { value: "delivery", label: "納品書（受注1件ごと）" },
                    { value: "invoice", label: "請求書（取引先×月でまとめる）" },
                  ],
                  d.type,
                )}
              </select>
            </div>
            ${
              isInvoice
                ? `<div class="form-group"><label class="form-label" for="doc-partner">請求先</label>
                  <select id="doc-partner" class="form-select" data-change="doc-partner">${optionsHtml(
                    state.partners.map((p) => ({ value: p.id, label: p.name })),
                    d.partnerId,
                  )}</select></div>
                <div class="form-group"><label class="form-label" for="doc-month">請求対象月</label>
                  <input type="month" id="doc-month" class="form-input" value="${h(d.month)}" data-change="doc-month" /></div>`
                : `<div class="form-group"><label class="form-label" for="doc-order">納品書を作る受注</label>
                  <select id="doc-order" class="form-select" data-change="doc-order">${
                    targets.length
                      ? optionsHtml(
                          targets.map((o) => ({
                            value: o.id,
                            label: `${o.no}｜${partnerName(o.partnerId)}｜${o.status}`,
                          })),
                          d.orderId,
                        )
                      : `<option>納品済の受注がありません</option>`
                  }</select>
                  <div class="form-hint">ステータスが「納品済」「請求済」の受注が対象です。</div></div>`
            }
            <div class="btn-row">
              <button type="button" class="btn btn-primary btn-sm" data-act="doc-print">🖨️ 印刷／PDF保存</button>
              <button type="button" class="btn btn-accent btn-sm" data-act="doc-html">HTMLで保存</button>
              ${isInvoice ? `<button type="button" class="btn btn-sm" data-act="doc-mark" ${invTargets.some((o) => o.status === "納品済") ? "" : "disabled"}>対象を「請求済」にする</button>` : ""}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2 class="card-title">発行元情報（自社）</h2>
              <button type="button" class="btn btn-sm" data-act="issuer-edit">編集</button></div>
            <p class="small muted" style="margin:0;word-break:break-word;">${h(state.issuer.name)}<br />${h(state.issuer.address)}<br />TEL ${h(state.issuer.tel)}／登録番号 ${h(state.issuer.regNo)}<br />${h(state.issuer.bank)}</p>
          </div>
        </div>
        <div>
          ${
            isInvoice
              ? state.partners.length
                ? paperInvoice()
                : emptyState("取引先がありません", "取引先を登録してください。")
              : order
                ? paperDelivery(order)
                : emptyState(
                    "納品書にできる受注がありません",
                    "受注ボードで「納品済」まで進めると、ここから作成できます。",
                  )
          }
        </div>
      </div>
    `
  }

  INPUTS["doc-type"] = (v) => {
    state.doc.type = v
    saveAndRender("docs")
  }
  INPUTS["doc-order"] = (v) => {
    state.doc.orderId = v
    saveAndRender("docs")
  }
  INPUTS["doc-partner"] = (v) => {
    state.doc.partnerId = v
    saveAndRender("docs")
  }
  INPUTS["doc-month"] = (v) => {
    if (v) state.doc.month = v
    saveAndRender("docs")
  }

  ACTIONS["doc-print"] = () => {
    if (!document.getElementById("print-area")) {
      showToast("印刷できる書類がありません")
      return
    }
    window.print()
  }
  ACTIONS["doc-html"] = () => {
    const el = document.getElementById("print-area")
    if (!el) {
      showToast("保存できる書類がありません")
      return
    }
    const css =
      "body{font-family:-apple-system,'Hiragino Sans','Yu Gothic',Meiryo,sans-serif;margin:24px;color:#111827}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border-bottom:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9}.num{text-align:right}.row-total td{font-weight:700;background:#f8fafc}h3{text-align:center;letter-spacing:.3em}.paper-head{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:14px;font-size:13px}.paper-to{font-size:16px;font-weight:700;border-bottom:1px solid #111827;display:inline-block}.paper-sum{font-size:17px;font-weight:800;margin:8px 0}.paper-note{font-size:12px;color:#475569;margin-top:12px}"
    const title = state.doc.type === "invoice" ? "請求書" : "納品書"
    downloadFile(
      `${APP_ID}-${state.doc.type}-${stampStr()}.html`,
      `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head><body>${el.innerHTML}</body></html>`,
      "text/html;charset=utf-8",
    )
    showToast(`${title}をHTMLとして保存しました`)
  }
  ACTIONS["doc-mark"] = () => {
    const targets = invoiceTargets().filter((o) => o.status === "納品済")
    if (!targets.length) return
    confirmAction(`${targets.length}件の受注を「請求済」にしますか？`, () => {
      targets.forEach((o) => {
        o.status = "請求済"
      })
      showToast(`${targets.length}件を請求済にしました`)
      saveAndRender("docs")
    })
  }
  ACTIONS["issuer-edit"] = () => {
    const i = state.issuer
    openFormModal({
      title: "発行元情報を編集",
      fields: [
        { name: "name", label: "会社名", type: "text", value: i.name, full: true },
        { name: "address", label: "住所", type: "text", value: i.address, full: true },
        { name: "tel", label: "電話番号", type: "text", value: i.tel },
        { name: "regNo", label: "登録番号（インボイス）", type: "text", value: i.regNo },
        { name: "bank", label: "振込先", type: "text", value: i.bank, full: true },
      ],
      submitLabel: "保存する",
      onSubmit: (v) => {
        Object.assign(state.issuer, v)
        showToast("発行元情報を保存しました")
        saveAndRender("docs")
      },
    })
  }

  renderAll()
  initFolderHandle()
})()
