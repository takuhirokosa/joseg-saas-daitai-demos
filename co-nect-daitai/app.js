;(() => {
  "use strict"

  const APP_ID = "co-nect-daitai"
  const ACTIONS = {}
  const INPUTS = {}
  const TAB_RENDERERS = {
    standing: renderStandingTab,
    received: renderReceivedTab,
    history: renderHistoryTab,
  }
  const DATA_CSV_DESC =
    "発注明細・仕入先マスタ・定番セットを、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。"
  const DATA_JSON_DESC = "仕入先・定番セット・発注履歴をまとめてJSON形式で保存・復元できます。"

  const STATUS_FLOW = ["発注済", "受注確認済", "納品済"]
  const STATUS_BADGE = {
    発注済: "badge-amber",
    受注確認済: "badge-blue",
    納品済: "badge-green",
  }
  const PERIODS = [
    { value: "month", label: "今月" },
    { value: "30d", label: "直近30日" },
    { value: "all", label: "全期間" },
  ]

  const CSV_SETS = [
    {
      id: "orders",
      label: "発注明細CSV",
      headers: [
        "発注番号",
        "発注日",
        "納品予定日",
        "仕入先",
        "ステータス",
        "品名",
        "単位",
        "単価",
        "数量",
        "金額",
        "メモ",
      ],
      rows: () =>
        state.orders.flatMap((o) =>
          o.lines.map((l) => [
            o.no,
            o.date,
            o.deliveryDate,
            supplierName(o.supplierId),
            o.status,
            l.name,
            l.unit,
            l.price,
            l.qty,
            l.price * l.qty,
            o.memo,
          ]),
        ),
    },
    {
      id: "suppliers",
      label: "仕入先マスタCSV",
      headers: [
        "ID",
        "仕入先名",
        "カテゴリ",
        "締切時刻",
        "リードタイム(日)",
        "最低発注額",
        "担当者",
        "メモ",
      ],
      rows: () =>
        state.suppliers.map((s) => [
          s.id,
          s.name,
          s.category,
          `${s.cutoffHour}:00`,
          s.leadDays,
          s.minOrder,
          s.contact,
          s.note,
        ]),
    },
    {
      id: "sets",
      label: "定番セットCSV",
      headers: ["セット名", "仕入先", "品名", "単位", "単価", "数量", "金額"],
      rows: () =>
        state.sets.flatMap((s) =>
          s.lines.map((l) => [
            s.title,
            supplierName(s.supplierId),
            l.name,
            l.unit,
            l.price,
            l.qty,
            l.price * l.qty,
          ]),
        ),
    },
  ]

  function createSampleSuppliers() {
    return [
      {
        id: "s-1",
        name: "築地中央水産株式会社",
        category: "鮮魚・水産",
        cutoffHour: 16,
        leadDays: 1,
        minOrder: 10000,
        contact: "営業 岡田様",
        note: "朝6時着。天候で入荷変動あり。",
      },
      {
        id: "s-2",
        name: "青果ファーム山田",
        category: "野菜・果物",
        cutoffHour: 18,
        leadDays: 1,
        minOrder: 5000,
        contact: "山田様",
        note: "市場休場日は前日に連絡。",
      },
      {
        id: "s-3",
        name: "株式会社東都ミート",
        category: "精肉",
        cutoffHour: 15,
        leadDays: 1,
        minOrder: 15000,
        contact: "受注課 石井様",
        note: "冷蔵便。ブロック肉は前々日までに相談。",
      },
      {
        id: "s-4",
        name: "米屋のきむら",
        category: "米・乾物",
        cutoffHour: 17,
        leadDays: 2,
        minOrder: 8000,
        contact: "木村様",
        note: "精米は注文日の翌日実施。",
      },
      {
        id: "s-5",
        name: "関東ドリンクサプライ有限会社",
        category: "酒・ドリンク",
        cutoffHour: 14,
        leadDays: 1,
        minOrder: 20000,
        contact: "配送 村田様",
        note: "樽生は前日14時まで。空き樽回収あり。",
      },
      {
        id: "s-6",
        name: "株式会社ライフパック資材",
        category: "消耗品・容器",
        cutoffHour: 17,
        leadDays: 2,
        minOrder: 5000,
        contact: "カスタマー 森様",
        note: "テイクアウト容器は季節で欠品あり。",
      },
    ]
  }

  function createSampleSets() {
    const L = (name, unit, price, qty) => ({ name, unit, price, qty })
    return [
      {
        id: "set-1",
        supplierId: "s-1",
        title: "鮮魚 朝の定番",
        lines: [
          L("真鯛 刺身用", "kg", 3800, 3),
          L("ブリ 切身", "kg", 2900, 4),
          L("あさり 砂抜き済", "kg", 1500, 5),
        ],
      },
      {
        id: "set-2",
        supplierId: "s-2",
        title: "野菜 日次ベース",
        lines: [
          L("キャベツ", "玉", 180, 20),
          L("玉ねぎ", "kg", 160, 15),
          L("大根", "本", 150, 12),
          L("ねぎ", "束", 220, 10),
        ],
      },
      {
        id: "set-3",
        supplierId: "s-3",
        title: "精肉 週末セット",
        lines: [
          L("国産豚バラ スライス", "kg", 1650, 8),
          L("鶏もも肉", "kg", 980, 10),
          L("牛ロース 焼肉用", "kg", 4200, 3),
        ],
      },
      {
        id: "set-4",
        supplierId: "s-4",
        title: "米・乾物 月次",
        lines: [
          L("コシヒカリ 10kg", "袋", 5400, 4),
          L("だし昆布", "袋", 1800, 2),
          L("かつお節 削り", "袋", 950, 6),
        ],
      },
      {
        id: "set-5",
        supplierId: "s-5",
        title: "ドリンク 補充",
        lines: [
          L("生ビール 樽 19L", "樽", 21000, 1),
          L("ウーロン茶 缶 24本", "箱", 2400, 2),
          L("ハイボール缶 24本", "箱", 4200, 2),
        ],
      },
      {
        id: "set-6",
        supplierId: "s-6",
        title: "消耗品 テイクアウト",
        lines: [
          L("弁当容器 中 50枚", "袋", 1100, 6),
          L("割り箸 100膳", "袋", 480, 8),
          L("レジ袋 L 100枚", "袋", 650, 4),
        ],
      },
    ]
  }

  function createSampleOrders() {
    const sets = createSampleSets()
    const sups = createSampleSuppliers()
    const mk = (id, no, offset, setId, status, memo, scale) => {
      const set = sets.find((s) => s.id === setId)
      const sup = sups.find((s) => s.id === set.supplierId)
      const date = dayOffset(offset)
      return {
        id,
        no,
        date,
        supplierId: set.supplierId,
        setId,
        lines: set.lines.map((l) => ({ ...l, qty: Math.max(1, Math.round(l.qty * (scale || 1))) })),
        status,
        deliveryDate: addDays(date, sup.leadDays),
        memo,
      }
    }
    return [
      mk("od-1", "PO-0006", 0, "set-2", "発注済", "ワンタップ発注（定番）", 1),
      mk("od-2", "PO-0005", -1, "set-1", "受注確認済", "週末の予約分を増量", 1.5),
      mk("od-3", "PO-0004", -3, "set-3", "納品済", "", 1),
      mk("od-4", "PO-0003", -5, "set-5", "納品済", "イベント前の補充", 2),
      mk("od-5", "PO-0002", -8, "set-6", "納品済", "", 1),
      mk("od-6", "PO-0001", -12, "set-4", "納品済", "初回の月次発注", 1),
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "standing",
      suppliers: createSampleSuppliers(),
      sets: createSampleSets(),
      orders: createSampleOrders(),
      filters: { status: "all", period: "month", historyQuery: "" },
    }
  }

  function mergeState(parsed) {
    if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.suppliers)) return null
    const base = createDefaultState()
    return {
      ...base,
      ...parsed,
      sets: Array.isArray(parsed.sets) ? parsed.sets : [],
      filters: { ...base.filters, ...(parsed.filters || {}) },
    }
  }

  function resetToZero(s) {
    s.suppliers = []
    s.sets = []
    s.orders = []
    s.filters = { status: "all", period: "month", historyQuery: "" }
  }

  // ----- 計算ロジック -----
  function supplierName(id) {
    const s = byId(state.suppliers, id)
    return s ? s.name : "（削除済み仕入先）"
  }
  function linesTotal(lines) {
    return sumBy(lines, (l) => l.price * l.qty)
  }
  function nextOrderNo() {
    const max = state.orders.reduce((mx, o) => {
      const n = Number(String(o.no).replace(/\D/g, ""))
      return Number.isFinite(n) && n > mx ? n : mx
    }, 0)
    return `PO-${String(max + 1).padStart(4, "0")}`
  }
  // 締切時刻を過ぎていれば納品を1日後ろへ。日曜は休配として翌日へ。
  function estimateDelivery(supplier, now) {
    const base = now || new Date()
    const late = base.getHours() >= (supplier ? supplier.cutoffHour : 17)
    const lead = (supplier ? supplier.leadDays : 1) + (late ? 1 : 0)
    let d = addDays(isoDate(base), lead)
    if (new Date(`${d}T00:00:00`).getDay() === 0) d = addDays(d, 1)
    return { date: d, late }
  }
  function cutoffInfo(supplier) {
    const now = new Date()
    const est = estimateDelivery(supplier, now)
    return est.late
      ? {
          text: `締切${supplier.cutoffHour}:00を過ぎています → 納品目安 ${shortDate(est.date)}`,
          cls: "badge-amber",
        }
      : {
          text: `締切${supplier.cutoffHour}:00まで受付中 → 納品目安 ${shortDate(est.date)}`,
          cls: "badge-green",
        }
  }
  function parseLines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((row) => row.trim())
      .filter(Boolean)
      .map((row) => {
        const [name, unit, price, qty] = row.split(/[,，、\t]/).map((x) => x.trim())
        return {
          name: name || "",
          unit: unit || "個",
          price: Math.max(0, num(price, 0)),
          qty: Math.max(1, Math.floor(num(qty, 1))),
        }
      })
      .filter((l) => l.name)
  }
  function linesToText(lines) {
    return lines.map((l) => `${l.name},${l.unit},${l.price},${l.qty}`).join("\n")
  }

  function placeOrder(supplierId, lines, opts) {
    const supplier = byId(state.suppliers, supplierId)
    if (!supplier || !lines.length) {
      showToast("仕入先または明細がありません")
      return null
    }
    const total = linesTotal(lines)
    if (total < supplier.minOrder) {
      const ok = window.confirm(
        `${supplier.name} の最低発注額 ${formatYen(supplier.minOrder)} に ${formatYen(supplier.minOrder - total)} 足りません。このまま発注しますか？`,
      )
      if (!ok) return null
    }
    const est = estimateDelivery(supplier)
    const order = {
      id: uid("od"),
      no: nextOrderNo(),
      date: todayStr(),
      supplierId,
      setId: (opts && opts.setId) || "",
      lines: lines.map((l) => ({ name: l.name, unit: l.unit, price: l.price, qty: l.qty })),
      status: "発注済",
      deliveryDate: est.date,
      memo: (opts && opts.memo) || "",
    }
    state.orders.unshift(order)
    return order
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

  // ===== タブ1：定番発注リスト＆ワンタップ発注 =====
  function renderStandingTab() {
    const panel = document.getElementById("tab-standing")
    const today = todayStr()
    const month = today.slice(0, 7)
    const todayOrders = state.orders.filter((o) => o.date === today)
    const monthSpend = sumBy(
      state.orders.filter((o) => o.date.slice(0, 7) === month),
      (o) => linesTotal(o.lines),
    )
    const waiting = state.orders.filter((o) => o.status !== "納品済").length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">今日の発注</div><div class="kpi-value primary">${todayOrders.length}件</div><div class="kpi-sub">${formatYen(sumBy(todayOrders, (o) => linesTotal(o.lines)))}</div></div>
        <div class="kpi-card"><div class="kpi-label">今月の仕入額</div><div class="kpi-value">${formatYen(monthSpend)}</div><div class="kpi-sub">発注日が今月の合計</div></div>
        <div class="kpi-card"><div class="kpi-label">納品待ち</div><div class="kpi-value accent">${waiting}件</div><div class="kpi-sub">発注済・受注確認済</div></div>
        <div class="kpi-card"><div class="kpi-label">定番セット</div><div class="kpi-value success">${state.sets.length}セット</div><div class="kpi-sub">仕入先${state.suppliers.length}社</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">定番発注リスト</h2>
            <p class="card-subtitle">毎回ほぼ同じ内容の発注を「セット」にして、ワンタップで発注データ化します（日曜休配を考慮した納品目安つき）。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="set-add">＋ 定番セットを追加</button>
        </div>
        ${
          state.sets.length
            ? `<div class="set-grid">${state.sets.map(setCardHtml).join("")}</div>`
            : emptyState(
                "定番セットがありません",
                "「＋ 定番セットを追加」から、よく頼む品目を登録してください。",
              )
        }
      </div>
    `
  }

  function setCardHtml(set) {
    const sup = byId(state.suppliers, set.supplierId)
    const total = linesTotal(set.lines)
    const info = sup ? cutoffInfo(sup) : null
    const short = sup && total < sup.minOrder
    return `<div class="set-card">
      <div>
        <strong>${h(set.title)}</strong>
        <div class="small muted">${h(sup ? sup.name : "（削除済み仕入先）")}</div>
      </div>
      ${info ? `<div>${badge(info.text, info.cls)}</div>` : ""}
      <ul style="margin:0;padding-left:18px;font-size:0.84rem;">
        ${set.lines.map((l) => `<li>${h(l.name)} ${l.qty}${h(l.unit)} <span class="muted">（${formatYen(l.price)}）</span></li>`).join("")}
      </ul>
      <div class="summary-line big" style="margin-top:0;"><span>合計</span><span>${formatYen(total)}</span></div>
      ${short ? `<div class="small" style="color:var(--warning);">⚠ 最低発注額${formatYen(sup.minOrder)}に未達</div>` : ""}
      <button type="button" class="btn btn-primary" data-act="set-order" data-id="${h(set.id)}">⚡ ワンタップ発注</button>
      <div class="btn-row">
        <button type="button" class="btn btn-sm" data-act="set-adjust" data-id="${h(set.id)}">数量を変えて発注</button>
        <button type="button" class="btn btn-sm" data-act="set-edit" data-id="${h(set.id)}">編集</button>
        <button type="button" class="btn btn-danger btn-sm" data-act="set-del" data-id="${h(set.id)}">削除</button>
      </div>
    </div>`
  }

  ACTIONS["set-order"] = (id) => {
    const set = byId(state.sets, id)
    if (!set) return
    const order = placeOrder(set.supplierId, set.lines, {
      setId: set.id,
      memo: "ワンタップ発注（定番）",
    })
    if (!order) return
    showToast(`${order.no} を発注しました（納品目安 ${shortDate(order.deliveryDate)}）`)
    saveAndRender("standing")
  }
  ACTIONS["set-adjust"] = (id) => {
    const set = byId(state.sets, id)
    if (!set) return
    openFormModal({
      title: `${set.title}：数量を変えて発注`,
      intro: "1行1品目（品名,単位,単価,数量）の形式です。数量だけ変えて発注できます。",
      fields: [
        {
          name: "lines",
          label: "明細",
          type: "textarea",
          value: linesToText(set.lines),
          full: true,
        },
      ],
      submitLabel: "この内容で発注",
      onSubmit: (v) => {
        const lines = parseLines(v.lines)
        if (!lines.length) return false
        const order = placeOrder(set.supplierId, lines, { setId: set.id, memo: "数量調整して発注" })
        if (!order) return false
        showToast(`${order.no} を発注しました`)
        saveAndRender("standing")
      },
    })
  }
  function setFields(set) {
    return [
      {
        name: "title",
        label: "セット名",
        type: "text",
        required: true,
        value: set ? set.title : "",
      },
      {
        name: "supplierId",
        label: "仕入先",
        type: "select",
        options: state.suppliers.map((s) => ({ value: s.id, label: s.name })),
        value: set ? set.supplierId : (state.suppliers[0] || {}).id,
      },
      {
        name: "lines",
        label: "明細（1行1品目：品名,単位,単価,数量）",
        type: "textarea",
        value: set ? linesToText(set.lines) : "例：キャベツ,玉,180,20",
        full: true,
        hint: "カンマ区切りで入力します。",
      },
    ]
  }
  ACTIONS["set-add"] = () => {
    if (!state.suppliers.length) {
      showToast("先に仕入先を登録してください（受注・仕入先別集計タブ）")
      return
    }
    openFormModal({
      title: "定番セットを追加",
      fields: setFields(null),
      submitLabel: "追加する",
      onSubmit: (v) => {
        const lines = parseLines(v.lines)
        if (!v.title || !lines.length) {
          window.alert("セット名と明細（1行以上）を入力してください。")
          return false
        }
        state.sets.push({ id: uid("set"), title: v.title, supplierId: v.supplierId, lines })
        showToast("定番セットを追加しました")
        saveAndRender("standing")
      },
    })
  }
  ACTIONS["set-edit"] = (id) => {
    const set = byId(state.sets, id)
    if (!set) return
    openFormModal({
      title: "定番セットを編集",
      fields: setFields(set),
      submitLabel: "更新する",
      onSubmit: (v) => {
        const lines = parseLines(v.lines)
        if (!v.title || !lines.length) {
          window.alert("セット名と明細（1行以上）を入力してください。")
          return false
        }
        Object.assign(set, { title: v.title, supplierId: v.supplierId, lines })
        showToast("定番セットを更新しました")
        saveAndRender("standing")
      },
    })
  }
  ACTIONS["set-del"] = (id) => {
    const set = byId(state.sets, id)
    if (!set) return
    confirmAction(`定番セット「${set.title}」を削除しますか？`, () => {
      state.sets = state.sets.filter((x) => x.id !== id)
      showToast("定番セットを削除しました")
      saveAndRender("standing")
    })
  }

  // ===== タブ2：受注一覧・仕入先別集計 =====
  function inPeriod(o, period) {
    if (period === "all") return true
    if (period === "30d") return o.date >= dayOffset(-30)
    return o.date.slice(0, 7) === todayStr().slice(0, 7)
  }

  function renderReceivedTab() {
    const panel = document.getElementById("tab-received")
    const f = state.filters
    const periodOrders = state.orders.filter((o) => inPeriod(o, f.period))
    const grouped = {}
    periodOrders.forEach((o) => {
      const g =
        grouped[o.supplierId] || (grouped[o.supplierId] = { count: 0, amount: 0, waiting: 0 })
      g.count += 1
      g.amount += linesTotal(o.lines)
      if (o.status !== "納品済") g.waiting += 1
    })
    const rows = Object.keys(grouped)
      .map((id) => ({ id, ...grouped[id] }))
      .sort((a, b) => b.amount - a.amount)
    const totalAmount = sumBy(rows, (r) => r.amount)

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">仕入先別集計</h2>
            <p class="card-subtitle">どの仕入先にいくら発注しているかを期間別に確認できます。</p>
          </div>
          <select class="form-select" style="width:auto;" data-change="period" aria-label="集計期間">${optionsHtml(PERIODS, f.period)}</select>
        </div>
        ${
          rows.length
            ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th>仕入先</th><th class="num">発注数</th><th class="num">金額</th><th>構成比</th><th class="num">納品待ち</th></tr></thead>
          <tbody>
          ${rows
            .map((r) => {
              const pct = totalAmount ? Math.round((r.amount / totalAmount) * 100) : 0
              return `<tr>
                <td><strong>${h(supplierName(r.id))}</strong></td>
                <td class="num">${r.count}件</td>
                <td class="num">${formatYen(r.amount)}</td>
                <td style="min-width:110px;"><div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(3, pct)}%"></div></div><span class="small muted">${pct}%</span></td>
                <td class="num">${r.waiting}件</td>
              </tr>`
            })
            .join("")}
          <tr class="row-total"><td>合計</td><td class="num">${sumBy(rows, (r) => r.count)}件</td><td class="num">${formatYen(totalAmount)}</td><td></td><td class="num">${sumBy(rows, (r) => r.waiting)}件</td></tr>
          </tbody></table></div>`
            : emptyState(
                "この期間の発注はありません",
                "期間を「全期間」に変えるか、定番発注から発注してください。",
              )
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">受注一覧（発注の進行管理）</h2>
            <p class="card-subtitle">仕入先が受注を確認したら「受注確認済」、届いたら「納品済」へ進めます。</p>
          </div>
        </div>
        <div class="chip-row" style="margin-bottom:12px;">
          ${[{ value: "all", label: "すべて" }, ...STATUS_FLOW.map((s) => ({ value: s, label: s }))]
            .map(
              (o) =>
                `<button type="button" class="chip ${f.status === o.value ? "active" : ""}" data-act="status-filter" data-id="${h(o.value)}">${h(o.label)}</button>`,
            )
            .join("")}
        </div>
        <div id="received-list" class="mini-list"></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">仕入先マスタ</h2>
            <p class="card-subtitle">締切時刻・リードタイム・最低発注額を設定すると、発注時の納品目安と注意表示に使われます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="sup-add">＋ 仕入先を追加</button>
        </div>
        ${
          state.suppliers.length
            ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th>仕入先</th><th>カテゴリ</th><th class="num">締切</th><th class="num">リードタイム</th><th class="num">最低発注額</th><th></th></tr></thead>
          <tbody>
          ${state.suppliers
            .map(
              (s) => `<tr>
              <td><strong>${h(s.name)}</strong><div class="small muted">${h(s.contact)}</div></td>
              <td>${h(s.category)}</td>
              <td class="num">${h(s.cutoffHour)}:00</td>
              <td class="num">${h(s.leadDays)}日</td>
              <td class="num">${formatYen(s.minOrder)}</td>
              <td class="act"><button type="button" class="btn btn-sm" data-act="sup-edit" data-id="${h(s.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-act="sup-del" data-id="${h(s.id)}">削除</button></td>
            </tr>`,
            )
            .join("")}
          </tbody></table></div>`
            : emptyState("仕入先がありません", "「＋ 仕入先を追加」から登録してください。")
        }
      </div>
    `
    renderReceivedList()
  }

  function renderReceivedList() {
    const box = document.getElementById("received-list")
    if (!box) return
    const list = state.orders
      .filter((o) => state.filters.status === "all" || o.status === state.filters.status)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.no.localeCompare(a.no)))
    if (!list.length) {
      box.innerHTML = emptyState(
        "該当する発注がありません",
        "ステータスを変えるか、定番発注から発注してください。",
      )
      return
    }
    box.innerHTML = list
      .map((o) => {
        const idx = STATUS_FLOW.indexOf(o.status)
        const next = idx >= 0 && idx < STATUS_FLOW.length - 1 ? STATUS_FLOW[idx + 1] : null
        return `<div class="order-card">
          <div class="order-card-top">
            <div>
              <div class="order-no">${h(o.no)}　${h(supplierName(o.supplierId))}</div>
              <div class="chip-row" style="margin-top:6px;">
                ${badge(o.status, STATUS_BADGE[o.status])}
                <span class="small muted">発注 ${h(shortDate(o.date))}／納品予定 ${h(shortDate(o.deliveryDate))}</span>
              </div>
            </div>
            <div class="order-amount">${formatYen(linesTotal(o.lines))}</div>
          </div>
          <p class="order-sub">${h(o.lines.map((l) => `${l.name} ${l.qty}${l.unit}`).join("、"))}</p>
          ${o.memo ? `<p class="order-sub">📝 ${h(o.memo)}</p>` : ""}
          <div class="btn-row" style="margin-top:10px;">
            ${next ? `<button type="button" class="btn btn-primary btn-sm" data-act="po-advance" data-id="${h(o.id)}">→ ${h(next)}にする</button>` : `<span class="small muted">納品完了</span>`}
            <button type="button" class="btn btn-danger btn-sm" data-act="po-del" data-id="${h(o.id)}">削除</button>
          </div>
        </div>`
      })
      .join("")
  }

  INPUTS["period"] = (v) => {
    state.filters.period = v
    saveAndRender("received")
  }
  ACTIONS["status-filter"] = (id) => {
    state.filters.status = id
    saveAndRender("received")
  }
  ACTIONS["po-advance"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    const idx = STATUS_FLOW.indexOf(o.status)
    if (idx < STATUS_FLOW.length - 1) o.status = STATUS_FLOW[idx + 1]
    showToast(`${o.no} を「${o.status}」にしました`)
    saveAndRender("received")
  }
  ACTIONS["po-del"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    confirmAction(`発注 ${o.no} を削除しますか？`, () => {
      state.orders = state.orders.filter((x) => x.id !== id)
      showToast("発注を削除しました")
      saveAndRender(state.activeTab)
    })
  }

  function supplierFields(s) {
    return [
      {
        name: "name",
        label: "仕入先名",
        type: "text",
        required: true,
        value: s ? s.name : "",
        full: true,
      },
      { name: "category", label: "カテゴリ", type: "text", value: s ? s.category : "" },
      { name: "contact", label: "担当者", type: "text", value: s ? s.contact : "" },
      {
        name: "cutoffHour",
        label: "発注締切（時）",
        type: "number",
        min: 0,
        max: 23,
        value: s ? s.cutoffHour : 17,
        hint: "この時刻を過ぎると納品目安が1日後ろへ",
      },
      {
        name: "leadDays",
        label: "リードタイム（日）",
        type: "number",
        min: 0,
        max: 14,
        value: s ? s.leadDays : 1,
      },
      {
        name: "minOrder",
        label: "最低発注額（円）",
        type: "number",
        min: 0,
        step: 1000,
        value: s ? s.minOrder : 5000,
      },
      { name: "note", label: "メモ", type: "textarea", value: s ? s.note : "", full: true },
    ]
  }
  function normalizeSupplier(v) {
    return {
      ...v,
      cutoffHour: Math.min(23, Math.max(0, Math.floor(v.cutoffHour))),
      leadDays: Math.min(14, Math.max(0, Math.floor(v.leadDays))),
      minOrder: Math.max(0, v.minOrder),
    }
  }
  ACTIONS["sup-add"] = () => {
    openFormModal({
      title: "仕入先を追加",
      fields: supplierFields(null),
      submitLabel: "追加する",
      onSubmit: (v) => {
        if (!v.name) return false
        state.suppliers.push({ id: uid("s"), ...normalizeSupplier(v) })
        showToast("仕入先を追加しました")
        saveAndRender("received")
      },
    })
  }
  ACTIONS["sup-edit"] = (id) => {
    const s = byId(state.suppliers, id)
    if (!s) return
    openFormModal({
      title: "仕入先を編集",
      fields: supplierFields(s),
      submitLabel: "更新する",
      onSubmit: (v) => {
        if (!v.name) return false
        Object.assign(s, normalizeSupplier(v))
        showToast("仕入先を更新しました")
        saveAndRender("received")
      },
    })
  }
  ACTIONS["sup-del"] = (id) => {
    const s = byId(state.suppliers, id)
    if (!s) return
    confirmAction(`仕入先「${s.name}」と定番セットを削除しますか？（過去の発注は残ります）`, () => {
      state.suppliers = state.suppliers.filter((x) => x.id !== id)
      state.sets = state.sets.filter((x) => x.supplierId !== id)
      showToast("仕入先を削除しました")
      saveAndRender("received")
    })
  }

  // ===== タブ3：発注履歴・リピート発注 =====
  function topItems() {
    const map = {}
    state.orders.forEach((o) => {
      o.lines.forEach((l) => {
        const key = `${l.name}｜${l.unit}`
        const m =
          map[key] || (map[key] = { name: l.name, unit: l.unit, count: 0, qty: 0, amount: 0 })
        m.count += 1
        m.qty += l.qty
        m.amount += l.qty * l.price
      })
    })
    return Object.keys(map)
      .map((k) => map[k])
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
  }

  function renderHistoryTab() {
    const panel = document.getElementById("tab-history")
    const top = topItems()
    const maxAmt = top.length ? top[0].amount : 1
    panel.innerHTML = `
      <div class="card">
        <h2 class="card-title">よく頼む品目 TOP5（金額順）</h2>
        <p class="card-subtitle">発注履歴から集計しています。定番セットに入れる品目選びの目安になります。</p>
        <div style="margin-top:12px;">
        ${
          top.length
            ? top
                .map(
                  (t) => `<div class="hbar-row">
              <span class="hbar-name" title="${h(t.name)}">${h(t.name)}</span>
              <span class="hbar-track"><span class="hbar-fill" style="display:block;width:${Math.max(3, Math.round((t.amount / maxAmt) * 100))}%"></span></span>
              <span class="hbar-val">${formatYen(t.amount)}</span>
            </div>`,
                )
                .join("")
            : `<p class="muted small">発注履歴がまだありません。</p>`
        }
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">発注履歴</h2>
            <p class="card-subtitle">「リピート発注」で同じ内容をもう一度発注できます。</p>
          </div>
        </div>
        <div class="filter-bar">
          <input type="search" class="form-input" id="hist-query" placeholder="仕入先・品名・発注番号で検索" value="${h(state.filters.historyQuery)}" data-input="hist-query" />
        </div>
        <div id="history-list" class="mini-list"></div>
      </div>
    `
    renderHistoryList()
  }

  function renderHistoryList() {
    const box = document.getElementById("history-list")
    if (!box) return
    const q = state.filters.historyQuery.trim().toLowerCase()
    const list = state.orders
      .filter((o) => {
        if (!q) return true
        return [o.no, supplierName(o.supplierId), ...o.lines.map((l) => l.name)]
          .join(" ")
          .toLowerCase()
          .includes(q)
      })
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.no.localeCompare(a.no)))
    if (!list.length) {
      box.innerHTML = emptyState("該当する履歴がありません", "検索ワードを変えてください。")
      return
    }
    box.innerHTML = list
      .map(
        (o) => `<div class="order-card">
        <div class="order-card-top">
          <div>
            <div class="order-no">${h(o.date)}　${h(supplierName(o.supplierId))}</div>
            <div class="chip-row" style="margin-top:6px;">${badge(o.status, STATUS_BADGE[o.status])}<span class="small muted">${h(o.no)}</span></div>
          </div>
          <div class="order-amount">${formatYen(linesTotal(o.lines))}</div>
        </div>
        <p class="order-sub">${h(o.lines.map((l) => `${l.name} ${l.qty}${l.unit}`).join("、"))}</p>
        <div class="btn-row" style="margin-top:10px;">
          <button type="button" class="btn btn-primary btn-sm" data-act="repeat" data-id="${h(o.id)}">🔁 リピート発注</button>
          <button type="button" class="btn btn-sm" data-act="to-set" data-id="${h(o.id)}">定番セットに登録</button>
          <button type="button" class="btn btn-danger btn-sm" data-act="po-del" data-id="${h(o.id)}">削除</button>
        </div>
      </div>`,
      )
      .join("")
  }

  INPUTS["hist-query"] = (v) => {
    state.filters.historyQuery = v
    renderHistoryList()
    persistState()
  }
  ACTIONS["repeat"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    const order = placeOrder(o.supplierId, o.lines, {
      setId: o.setId,
      memo: `${o.no} のリピート発注`,
    })
    if (!order) return
    showToast(`${order.no} をリピート発注しました（納品目安 ${shortDate(order.deliveryDate)}）`)
    saveAndRender("history")
  }
  ACTIONS["to-set"] = (id) => {
    const o = byId(state.orders, id)
    if (!o) return
    if (!byId(state.suppliers, o.supplierId)) {
      showToast("仕入先が削除されているため登録できません")
      return
    }
    openFormModal({
      title: "定番セットに登録",
      fields: [
        {
          name: "title",
          label: "セット名",
          type: "text",
          required: true,
          value: `${supplierName(o.supplierId)} 定番`,
          full: true,
        },
      ],
      submitLabel: "登録する",
      onSubmit: (v) => {
        if (!v.title) return false
        state.sets.push({
          id: uid("set"),
          title: v.title,
          supplierId: o.supplierId,
          lines: o.lines.map((l) => ({ ...l })),
        })
        showToast("定番セットに登録しました（定番発注リストで確認できます）")
        saveAndRender("history")
      },
    })
  }

  renderAll()
  initFolderHandle()
})()
