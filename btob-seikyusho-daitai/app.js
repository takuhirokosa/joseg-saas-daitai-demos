;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_btob_seikyusho_daitai_v1"
  const FS_DB_NAME = "btob-seikyusho-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "btob-seikyusho-data.json"

  const STATUS_META = {
    unpaid: { label: "未入金・未払", badgeClass: "badge-unpaid" },
    overdue: { label: "期日超過", badgeClass: "badge-overdue" },
    paid: { label: "消込完了", badgeClass: "badge-paid" },
    review: { label: "承認確認中", badgeClass: "badge-review" },
  }

  const REMINDER_META = {
    none: "未催促",
    first: "一次催促済",
    second: "再催促済",
    promised: "入金予定確認済",
  }

  function createSampleInvoices() {
    return [
      {
        id: "inv-2026-001",
        invoiceNo: "INV-202604-001",
        direction: "issued",
        partnerName: "株式会社東海精密工業",
        invoiceRegNo: "T4180001023456",
        subject: "生産管理システム保守・月額サポート（4月分）",
        issueDate: "2026-04-30",
        dueDate: "2026-05-31",
        status: "unpaid",
        reminderStatus: "none",
        paidDate: "",
        paidAmount: 0,
        memo: "毎月月末締め・翌月末振込。経理部・山田様宛。",
        items: [
          { name: "クラウド保守・監視基本料", qty: 1, unitPrice: 180000, taxRate: 10 },
          { name: "データ連携バッチ追加改修", qty: 1, unitPrice: 65000, taxRate: 10 },
        ],
      },
      {
        id: "inv-2026-002",
        invoiceNo: "INV-202603-018",
        direction: "issued",
        partnerName: "有限会社みらい食品卸",
        invoiceRegNo: "T8011002098765",
        subject: "受発注ポータル運用費および梱包資材手配",
        issueDate: "2026-03-31",
        dueDate: "2026-04-30",
        status: "overdue",
        reminderStatus: "first",
        paidDate: "",
        paidAmount: 0,
        memo: "5/2に一次催促メール送付済。週明け着金確認予定。",
        items: [
          { name: "受発注Webシステム利用料（3月分）", qty: 1, unitPrice: 95000, taxRate: 10 },
          {
            name: "試食用サンプル食品パック（軽減税率対象）",
            qty: 20,
            unitPrice: 1500,
            taxRate: 8,
          },
        ],
      },
      {
        id: "inv-2026-003",
        invoiceNo: "INV-202603-014",
        direction: "issued",
        partnerName: "桜井物流株式会社",
        invoiceRegNo: "T2120001145678",
        subject: "配車表DXツール導入コンサルティング（完了分）",
        issueDate: "2026-03-25",
        dueDate: "2026-04-25",
        status: "paid",
        reminderStatus: "none",
        paidDate: "2026-04-24",
        paidAmount: 418000,
        memo: "三菱UFJ銀行へ全額着金確認済。",
        items: [
          { name: "業務ヒアリング・要件定義", qty: 1, unitPrice: 160000, taxRate: 10 },
          { name: "現場向け配車表アプリ構築", qty: 1, unitPrice: 220000, taxRate: 10 },
        ],
      },
      {
        id: "inv-2026-004",
        invoiceNo: "INV-202604-004",
        direction: "issued",
        partnerName: "中部メディカルサービス株式会社",
        invoiceRegNo: "T6180001087654",
        subject: "院内予約フォーム改修・運用支援（4月分）",
        issueDate: "2026-04-30",
        dueDate: "2026-05-31",
        status: "review",
        reminderStatus: "none",
        paidDate: "",
        paidAmount: 0,
        memo: "先方検収完了連絡待ち。",
        items: [
          { name: "予約フォーム多言語対応", qty: 1, unitPrice: 120000, taxRate: 10 },
          { name: "月額ヘルプデスク", qty: 1, unitPrice: 40000, taxRate: 10 },
        ],
      },
      {
        id: "inv-2026-005",
        invoiceNo: "RCV-202604-102",
        direction: "received",
        partnerName: "株式会社クラウドインフラジャパン",
        invoiceRegNo: "T9010401054321",
        subject: "本番サーバー・バックアップ利用料（4月分）",
        issueDate: "2026-04-30",
        dueDate: "2026-05-25",
        status: "unpaid",
        reminderStatus: "none",
        paidDate: "",
        paidAmount: 0,
        memo: "インボイス番号照合済。5/25総合振込バッチ予約予定。",
        items: [
          { name: "マネージドDBサーバー（Pro）", qty: 2, unitPrice: 24000, taxRate: 10 },
          { name: "オブジェクトストレージ保守", qty: 1, unitPrice: 12000, taxRate: 10 },
        ],
      },
      {
        id: "inv-2026-006",
        invoiceNo: "RCV-202603-089",
        direction: "received",
        partnerName: "株式会社デザインスタジオ栄",
        invoiceRegNo: "T5180001077788",
        subject: "製品パンフレット・Webバナー制作費",
        issueDate: "2026-03-31",
        dueDate: "2026-04-30",
        status: "paid",
        reminderStatus: "none",
        paidDate: "2026-04-28",
        paidAmount: 198000,
        memo: "支払完了・仕訳計上済。",
        items: [
          { name: "A4三つ折りパンフレットデザイン", qty: 1, unitPrice: 130000, taxRate: 10 },
          { name: "LP用バナー一式（5点）", qty: 1, unitPrice: 50000, taxRate: 10 },
        ],
      },
    ]
  }

  function createDefaultDraft() {
    const today = new Date().toISOString().slice(0, 10)
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
    return {
      direction: "issued",
      invoiceNo: `INV-${today.replace(/-/g, "").slice(0, 6)}-009`,
      partnerName: "",
      invoiceRegNo: "T1180001012345",
      subject: "",
      issueDate: today,
      dueDate: nextMonth,
      memo: "",
      items: [{ name: "月額システム運用保守料", qty: 1, unitPrice: 100000, taxRate: 10 }],
    }
  }

  function createDefaultState() {
    return {
      activeTab: "list",
      invoices: createSampleInvoices(),
      filters: {
        direction: "all",
        status: "all",
        query: "",
      },
      draft: createDefaultDraft(),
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
        filters: { ...base.filters, ...(parsed.filters || {}) },
        draft: {
          ...base.draft,
          ...(parsed.draft || {}),
          items:
            parsed.draft && Array.isArray(parsed.draft.items) && parsed.draft.items.length > 0
              ? parsed.draft.items
              : base.draft.items,
        },
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : base.invoices,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for File System Access API handle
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
    const fh = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fh.createWritable()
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
          if (parsed && Array.isArray(parsed.invoices)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore if not created yet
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

  function calcInvoiceTotals(items) {
    let sub10 = 0
    let sub8 = 0
    let sub0 = 0
    for (const item of items || []) {
      const line = (Number(item.qty) || 0) * (Number(item.unitPrice) || 0)
      const rate = Number(item.taxRate)
      if (rate === 8) sub8 += line
      else if (rate === 0) sub0 += line
      else sub10 += line
    }
    const tax10 = Math.floor(sub10 * 0.1)
    const tax8 = Math.floor(sub8 * 0.08)
    const subtotal = sub10 + sub8 + sub0
    const taxTotal = tax10 + tax8
    const grandTotal = subtotal + taxTotal
    return { sub10, sub8, sub0, tax10, tax8, subtotal, taxTotal, grandTotal }
  }

  function isValidInvoiceRegNo(regNo) {
    return /^T\d{13}$/.test(String(regNo || "").trim())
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
        showToast("コピーに失敗しました")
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

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはPCフォルダ自動保存に非対応です。")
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
        showToast("書き込み権限が許可されませんでした。")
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
    showToast("PCフォルダ連携を解除しました")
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
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です`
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
            fsSupported
              ? folderConnected
                ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
                : folderNeedsReconnect
                  ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>
                     <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
              : `<span style="font-size:0.78rem;">※PCフォルダ自動保存はChrome/Edge対応</span>`
          }
        </div>
      </div>
    `
    const c = document.getElementById("btn-connect-folder")
    if (c) c.addEventListener("click", connectFolder)
    const r = document.getElementById("btn-reconnect-folder")
    if (r) r.addEventListener("click", reconnectFolder)
    const d = document.getElementById("btn-disconnect-folder")
    if (d) d.addEventListener("click", disconnectFolder)
  }

  // Tab 1: List
  function renderListTab() {
    const panel = document.getElementById("tab-list")
    let issuedTotal = 0
    let receivedTotal = 0
    let unpaidIssued = 0
    let overdueCount = 0

    for (const inv of state.invoices) {
      const t = calcInvoiceTotals(inv.items).grandTotal
      if (inv.direction === "issued") {
        issuedTotal += t
        if (inv.status !== "paid") unpaidIssued += t
      } else {
        receivedTotal += t
      }
      if (inv.status === "overdue") overdueCount += 1
    }

    const f = state.filters
    const q = (f.query || "").trim().toLowerCase()
    const filtered = state.invoices.filter((inv) => {
      if (f.direction !== "all" && inv.direction !== f.direction) return false
      if (f.status !== "all" && inv.status !== f.status) return false
      if (q) {
        const hay =
          `${inv.invoiceNo} ${inv.partnerName} ${inv.subject} ${inv.invoiceRegNo}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">発行請求書 合計（税込）</div>
          <div class="kpi-value primary">${formatYen(issuedTotal)}</div>
          <div class="kpi-sub">${state.invoices.filter((i) => i.direction === "issued").length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">受取請求書 合計（税込）</div>
          <div class="kpi-value">${formatYen(receivedTotal)}</div>
          <div class="kpi-sub">${state.invoices.filter((i) => i.direction === "received").length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">発行・未入金残高</div>
          <div class="kpi-value warning">${formatYen(unpaidIssued)}</div>
          <div class="kpi-sub">消込待ち・承認中含む</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">期日超過アラート</div>
          <div class="kpi-value danger">${overdueCount}件</div>
          <div class="kpi-sub">早急な催促確認が必要</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">発行・受取 請求書一覧</h2>
            <p class="card-subtitle">適格請求書（インボイス）番号と10%/8%税額内訳を一元管理します。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-go-create">＋ 新規請求書を作成</button>
        </div>

        <div class="segment-row">
          <button type="button" class="segment-btn ${f.direction === "all" ? "active" : ""}" data-dir="all">すべて (${state.invoices.length})</button>
          <button type="button" class="segment-btn ${f.direction === "issued" ? "active" : ""}" data-dir="issued">発行請求書 (${state.invoices.filter((i) => i.direction === "issued").length})</button>
          <button type="button" class="segment-btn ${f.direction === "received" ? "active" : ""}" data-dir="received">受取請求書 (${state.invoices.filter((i) => i.direction === "received").length})</button>
        </div>

        <div class="filter-bar">
          <input type="search" class="form-input" id="filter-query" placeholder="取引先名・請求書番号・件名・T番号で検索..." value="${escapeHtml(f.query)}" />
          <select class="form-select" id="filter-status">
            <option value="all" ${f.status === "all" ? "selected" : ""}>すべてのステータス</option>
            <option value="unpaid" ${f.status === "unpaid" ? "selected" : ""}>未入金・未払</option>
            <option value="overdue" ${f.status === "overdue" ? "selected" : ""}>期日超過</option>
            <option value="review" ${f.status === "review" ? "selected" : ""}>承認確認中</option>
            <option value="paid" ${f.status === "paid" ? "selected" : ""}>消込完了</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">該当する請求書がありません。条件を変えるか新規作成してください。</div>`
            : `<div class="item-list">
                ${filtered
                  .map((inv) => {
                    const totals = calcInvoiceTotals(inv.items)
                    const st = STATUS_META[inv.status] || STATUS_META.unpaid
                    const dirBadge =
                      inv.direction === "issued"
                        ? `<span class="badge badge-issued">発行</span>`
                        : `<span class="badge badge-received">受取</span>`
                    const validReg = isValidInvoiceRegNo(inv.invoiceRegNo)
                    return `
                      <div class="invoice-card ${inv.status === "overdue" ? "is-overdue" : ""}">
                        <div class="invoice-top">
                          <div class="invoice-title-wrap">
                            ${dirBadge}
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                            <h3 class="invoice-company">${escapeHtml(inv.partnerName)}</h3>
                            <span class="mono" style="color:var(--text-muted);">${escapeHtml(inv.invoiceNo)}</span>
                          </div>
                          <div class="invoice-amount">${formatYen(totals.grandTotal)}</div>
                        </div>
                        <div class="invoice-meta">
                          <span><strong>件名：</strong>${escapeHtml(inv.subject)}</span>
                          <span><strong>発行日：</strong>${escapeHtml(inv.issueDate)}</span>
                          <span><strong>支払期日：</strong>${escapeHtml(inv.dueDate)}</span>
                          <span><strong>インボイス番号：</strong><span class="mono">${escapeHtml(inv.invoiceRegNo || "未登録")}</span>${validReg ? "（適格）" : "（要確認）"}</span>
                          <span><strong>税内訳：</strong>10%対象 ${formatYen(totals.sub10)}（税${formatYen(totals.tax10)}）${totals.sub8 > 0 ? ` / 8%対象 ${formatYen(totals.sub8)}（税${formatYen(totals.tax8)}）` : ""}</span>
                        </div>
                        <div class="invoice-actions">
                          <button type="button" class="btn btn-sm" data-view-id="${escapeHtml(inv.id)}">明細を見る</button>
                          ${
                            inv.status !== "paid"
                              ? `<button type="button" class="btn btn-sm btn-success" data-pay-id="${escapeHtml(inv.id)}">入金/支払消込</button>`
                              : `<button type="button" class="btn btn-sm" data-unpay-id="${escapeHtml(inv.id)}">未消込に戻す</button>`
                          }
                          <button type="button" class="btn btn-sm btn-danger" data-del-id="${escapeHtml(inv.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-go-create").addEventListener("click", () => switchTab("create"))
    panel.querySelectorAll("[data-dir]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.direction = btn.dataset.dir
        persistState()
        renderListTab()
      })
    })
    document.getElementById("filter-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderListTab()
      const inp = document.getElementById("filter-query")
      if (inp) {
        inp.focus()
        inp.setSelectionRange(inp.value.length, inp.value.length)
      }
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderListTab()
    })

    panel.querySelectorAll("[data-view-id]").forEach((btn) => {
      btn.addEventListener("click", () => openInvoiceModal(btn.dataset.viewId))
    })
    panel.querySelectorAll("[data-pay-id]").forEach((btn) => {
      btn.addEventListener("click", () => markAsPaid(btn.dataset.payId))
    })
    panel.querySelectorAll("[data-unpay-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inv = state.invoices.find((i) => i.id === btn.dataset.unpayId)
        if (!inv) return
        inv.status = "unpaid"
        inv.paidDate = ""
        inv.paidAmount = 0
        persistState()
        renderAll()
        showToast("未消込ステータスへ戻しました")
      })
    })
    panel.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inv = state.invoices.find((i) => i.id === btn.dataset.delId)
        if (!inv) return
        if (!window.confirm(`請求書「${inv.invoiceNo}（${inv.partnerName}）」を削除しますか？`))
          return
        state.invoices = state.invoices.filter((i) => i.id !== inv.id)
        persistState()
        renderAll()
        showToast("請求書を削除しました")
      })
    })
  }

  function markAsPaid(id) {
    const inv = state.invoices.find((i) => i.id === id)
    if (!inv) return
    const totals = calcInvoiceTotals(inv.items)
    inv.status = "paid"
    inv.paidDate = new Date().toISOString().slice(0, 10)
    inv.paidAmount = totals.grandTotal
    persistState()
    renderAll()
    showToast(`${inv.partnerName}（${formatYen(totals.grandTotal)}）を消込完了にしました`)
  }

  // Tab 2: Create Invoice
  function renderCreateTab() {
    const panel = document.getElementById("tab-create")
    const d = state.draft
    const totals = calcInvoiceTotals(d.items)
    const regOk = isValidInvoiceRegNo(d.invoiceRegNo)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">適格請求書（インボイス）作成</h2>
              <p class="card-subtitle">発行・受取区分と明細を入力すると、10%・軽減8%の消費税を自動計算します。</p>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="draft-direction">発行／受取区分</label>
              <select class="form-select" id="draft-direction">
                <option value="issued" ${d.direction === "issued" ? "selected" : ""}>発行請求書（売掛・請求する）</option>
                <option value="received" ${d.direction === "received" ? "selected" : ""}>受取請求書（買掛・支払う）</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-no">請求書番号</label>
              <input type="text" class="form-input mono" id="draft-no" value="${escapeHtml(d.invoiceNo)}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="draft-partner">取引先企業名 *</label>
              <input type="text" class="form-input" id="draft-partner" placeholder="例：株式会社名古屋テクノス" value="${escapeHtml(d.partnerName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-regno">適格請求書発行事業者番号（T+13桁）</label>
              <input type="text" class="form-input mono" id="draft-regno" placeholder="T1234567890123" value="${escapeHtml(d.invoiceRegNo)}" />
              <div class="form-hint" style="color:${regOk ? "var(--success)" : "var(--warning)"};">
                ${regOk ? "✓ 適格請求書番号の形式（T＋数字13桁）に適合しています" : "※ T＋半角数字13桁で入力してください（免税事業者の場合は空欄可）"}
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="draft-subject">件名 *</label>
            <input type="text" class="form-input" id="draft-subject" placeholder="例：クラウド導入支援・保守費用（5月分）" value="${escapeHtml(d.subject)}" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="draft-issue">発行日</label>
              <input type="date" class="form-input" id="draft-issue" value="${escapeHtml(d.issueDate)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="draft-due">支払期日</label>
              <input type="date" class="form-input" id="draft-due" value="${escapeHtml(d.dueDate)}" />
            </div>
          </div>

          <div class="form-group">
            <div class="card-header" style="margin-bottom:8px;">
              <span class="form-label" style="margin:0;">品目明細（10% / 軽減8% / 非課税）</span>
              <button type="button" class="btn btn-sm" id="btn-add-line">＋ 行を追加</button>
            </div>
            <div class="line-item-row line-item-head">
              <span>品目・摘要</span>
              <span>数量</span>
              <span>単価（税抜）</span>
              <span>税率</span>
              <span></span>
            </div>
            <div id="draft-lines">
              ${d.items
                .map(
                  (it, idx) => `
                  <div class="line-item-row" data-line-idx="${idx}">
                    <input type="text" class="form-input item-name-input" data-field="name" value="${escapeHtml(it.name)}" placeholder="品目名" />
                    <input type="number" class="form-input" data-field="qty" min="1" value="${Number(it.qty) || 1}" />
                    <input type="number" class="form-input" data-field="unitPrice" min="0" step="100" value="${Number(it.unitPrice) || 0}" />
                    <select class="form-select" data-field="taxRate">
                      <option value="10" ${Number(it.taxRate) === 10 ? "selected" : ""}>10%</option>
                      <option value="8" ${Number(it.taxRate) === 8 ? "selected" : ""}>8%軽減</option>
                      <option value="0" ${Number(it.taxRate) === 0 ? "selected" : ""}>非課税</option>
                    </select>
                    <button type="button" class="btn btn-sm btn-danger" data-del-line="${idx}" title="行削除">×</button>
                  </div>
                `,
                )
                .join("")}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="draft-memo">社内メモ・振込条件</label>
            <textarea class="form-textarea" id="draft-memo" placeholder="振込先口座や先方担当者メモなど">${escapeHtml(d.memo)}</textarea>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-save-invoice">この内容で請求書を登録</button>
            <button type="button" class="btn" id="btn-reset-draft">入力をクリア</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">インボイス税額自動計算プレビュー</h2>
              <p class="card-subtitle">税率ごとの対象額と消費税額（端数切捨て）をリアルタイム計算</p>
            </div>
          </div>

          <div class="summary-box" id="draft-summary">
            <div class="summary-line"><span>小計（税抜合計）</span><strong>${formatYen(totals.subtotal)}</strong></div>
            <div class="summary-line"><span>10%対象（税抜）</span><span>${formatYen(totals.sub10)}</span></div>
            <div class="summary-line"><span>消費税（10%）</span><span>${formatYen(totals.tax10)}</span></div>
            <div class="summary-line"><span>8%軽減対象（税抜）</span><span>${formatYen(totals.sub8)}</span></div>
            <div class="summary-line"><span>消費税（8%軽減）</span><span>${formatYen(totals.tax8)}</span></div>
            ${totals.sub0 > 0 ? `<div class="summary-line"><span>非課税対象</span><span>${formatYen(totals.sub0)}</span></div>` : ""}
            <div class="summary-line"><span>消費税合計</span><strong>${formatYen(totals.taxTotal)}</strong></div>
            <div class="summary-line summary-total"><span>ご請求金額（税込）</span><span>${formatYen(totals.grandTotal)}</span></div>
          </div>

          <div class="info-box" style="margin-top:14px;">
            <strong>適格請求書の必須チェック：</strong><br />
            1. 発行事業者名・登録番号（T＋13桁）<br />
            2. 取引年月日・取引内容（軽減税率対象は明記）<br />
            3. 税率ごとに区分した合計対価の額および消費税額
          </div>
        </div>
      </div>
    `

    const syncField = (id, key) => {
      const el = document.getElementById(id)
      if (!el) return
      el.addEventListener("input", () => {
        state.draft[key] = el.value
        persistState()
        if (key === "invoiceRegNo") renderCreateTab()
      })
      el.addEventListener("change", () => {
        state.draft[key] = el.value
        persistState()
      })
    }
    syncField("draft-direction", "direction")
    syncField("draft-no", "invoiceNo")
    syncField("draft-partner", "partnerName")
    syncField("draft-regno", "invoiceRegNo")
    syncField("draft-subject", "subject")
    syncField("draft-issue", "issueDate")
    syncField("draft-due", "dueDate")
    syncField("draft-memo", "memo")

    panel.querySelectorAll("#draft-lines .line-item-row").forEach((row) => {
      const idx = Number(row.dataset.lineIdx)
      row.querySelectorAll("[data-field]").forEach((input) => {
        const handler = () => {
          const field = input.dataset.field
          state.draft.items[idx][field] = field === "name" ? input.value : Number(input.value) || 0
          persistState()
          updateDraftSummaryOnly()
        }
        input.addEventListener("input", handler)
        input.addEventListener("change", handler)
      })
    })

    panel.querySelectorAll("[data-del-line]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.draft.items.length <= 1) {
          showToast("明細は最低1行必要です")
          return
        }
        state.draft.items.splice(Number(btn.dataset.delLine), 1)
        persistState()
        renderCreateTab()
      })
    })

    document.getElementById("btn-add-line").addEventListener("click", () => {
      state.draft.items.push({ name: "", qty: 1, unitPrice: 10000, taxRate: 10 })
      persistState()
      renderCreateTab()
    })

    document.getElementById("btn-reset-draft").addEventListener("click", () => {
      state.draft = createDefaultDraft()
      persistState()
      renderCreateTab()
      showToast("入力フォームを初期化しました")
    })

    document.getElementById("btn-save-invoice").addEventListener("click", () => {
      const dr = state.draft
      if (!dr.partnerName.trim()) {
        showToast("取引先企業名を入力してください")
        return
      }
      if (!dr.subject.trim()) {
        showToast("件名を入力してください")
        return
      }
      const validItems = dr.items.filter((it) => String(it.name || "").trim() !== "")
      if (validItems.length === 0) {
        showToast("品目明細を1行以上入力してください")
        return
      }
      const newInv = {
        id: `inv-${Date.now()}`,
        invoiceNo: dr.invoiceNo.trim() || `INV-${Date.now().toString().slice(-6)}`,
        direction: dr.direction,
        partnerName: dr.partnerName.trim(),
        invoiceRegNo: dr.invoiceRegNo.trim(),
        subject: dr.subject.trim(),
        issueDate: dr.issueDate,
        dueDate: dr.dueDate,
        status: "unpaid",
        reminderStatus: "none",
        paidDate: "",
        paidAmount: 0,
        memo: dr.memo.trim(),
        items: validItems.map((it) => ({
          name: it.name.trim(),
          qty: Math.max(1, Number(it.qty) || 1),
          unitPrice: Math.max(0, Number(it.unitPrice) || 0),
          taxRate: Number(it.taxRate) || 0,
        })),
      }
      state.invoices.unshift(newInv)
      state.draft = createDefaultDraft()
      persistState()
      switchTab("list")
      showToast(`請求書「${newInv.invoiceNo}」を登録しました`)
    })
  }

  function updateDraftSummaryOnly() {
    const box = document.getElementById("draft-summary")
    if (!box) return
    const totals = calcInvoiceTotals(state.draft.items)
    box.innerHTML = `
      <div class="summary-line"><span>小計（税抜合計）</span><strong>${formatYen(totals.subtotal)}</strong></div>
      <div class="summary-line"><span>10%対象（税抜）</span><span>${formatYen(totals.sub10)}</span></div>
      <div class="summary-line"><span>消費税（10%）</span><span>${formatYen(totals.tax10)}</span></div>
      <div class="summary-line"><span>8%軽減対象（税抜）</span><span>${formatYen(totals.sub8)}</span></div>
      <div class="summary-line"><span>消費税（8%軽減）</span><span>${formatYen(totals.tax8)}</span></div>
      ${totals.sub0 > 0 ? `<div class="summary-line"><span>非課税対象</span><span>${formatYen(totals.sub0)}</span></div>` : ""}
      <div class="summary-line"><span>消費税合計</span><strong>${formatYen(totals.taxTotal)}</strong></div>
      <div class="summary-line summary-total"><span>ご請求金額（税込）</span><span>${formatYen(totals.grandTotal)}</span></div>
    `
  }

  // Tab 3: Reconcile & Reminders
  function renderReconcileTab() {
    const panel = document.getElementById("tab-reconcile")
    const targets = state.invoices.filter((i) => i.status !== "paid")
    const paidList = state.invoices.filter((i) => i.status === "paid")

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">未消込・期日超過の入金消込＆催促管理</h2>
            <p class="card-subtitle">入金確認後のワンクリック消込と、期日超過先への催促ステータス管理・文面コピーが行えます。</p>
          </div>
        </div>

        ${
          targets.length === 0
            ? `<div class="empty-state">未消込の請求書はありません。すべて消込完了しています。</div>`
            : `<div class="item-list">
                ${targets
                  .map((inv) => {
                    const totals = calcInvoiceTotals(inv.items)
                    const st = STATUS_META[inv.status] || STATUS_META.unpaid
                    return `
                      <div class="invoice-card ${inv.status === "overdue" ? "is-overdue" : ""}">
                        <div class="invoice-top">
                          <div class="invoice-title-wrap">
                            <span class="badge ${inv.direction === "issued" ? "badge-issued" : "badge-received"}">${inv.direction === "issued" ? "発行" : "受取"}</span>
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                            <h3 class="invoice-company">${escapeHtml(inv.partnerName)}</h3>
                            <span class="mono" style="color:var(--text-muted);">${escapeHtml(inv.invoiceNo)}</span>
                          </div>
                          <div class="invoice-amount">${formatYen(totals.grandTotal)}</div>
                        </div>
                        <div class="invoice-meta">
                          <span><strong>件名：</strong>${escapeHtml(inv.subject)}</span>
                          <span><strong>支払期日：</strong>${escapeHtml(inv.dueDate)}</span>
                          <span><strong>催促状況：</strong>${escapeHtml(REMINDER_META[inv.reminderStatus] || "未催促")}</span>
                        </div>
                        <div class="invoice-actions">
                          <select class="form-select" style="width:auto;min-width:150px;padding:5px 8px;font-size:0.8rem;" data-rem-select="${escapeHtml(inv.id)}">
                            <option value="none" ${inv.reminderStatus === "none" ? "selected" : ""}>未催促</option>
                            <option value="first" ${inv.reminderStatus === "first" ? "selected" : ""}>一次催促済</option>
                            <option value="second" ${inv.reminderStatus === "second" ? "selected" : ""}>再催促済</option>
                            <option value="promised" ${inv.reminderStatus === "promised" ? "selected" : ""}>入金予定確認済</option>
                          </select>
                          ${
                            inv.direction === "issued"
                              ? `<button type="button" class="btn btn-sm btn-warning" data-copy-rem="${escapeHtml(inv.id)}">催促メール文面をコピー</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-sm btn-success" data-rec-pay="${escapeHtml(inv.id)}">消込完了にする</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">消込完了履歴（${paidList.length}件）</h2>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>区分</th>
                <th>請求書番号</th>
                <th>取引先</th>
                <th>消込日</th>
                <th class="num">消込金額（税込）</th>
              </tr>
            </thead>
            <tbody>
              ${
                paidList.length === 0
                  ? `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">消込完了データはありません</td></tr>`
                  : paidList
                      .map((inv) => {
                        const t = calcInvoiceTotals(inv.items).grandTotal
                        return `
                          <tr>
                            <td>${inv.direction === "issued" ? "発行" : "受取"}</td>
                            <td class="mono">${escapeHtml(inv.invoiceNo)}</td>
                            <td>${escapeHtml(inv.partnerName)}</td>
                            <td>${escapeHtml(inv.paidDate || "-")}</td>
                            <td class="num">${formatYen(inv.paidAmount || t)}</td>
                          </tr>
                        `
                      })
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>
    `

    panel.querySelectorAll("[data-rem-select]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const inv = state.invoices.find((i) => i.id === sel.dataset.remSelect)
        if (!inv) return
        inv.reminderStatus = sel.value
        persistState()
        showToast("催促ステータスを更新しました")
      })
    })

    panel.querySelectorAll("[data-copy-rem]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inv = state.invoices.find((i) => i.id === btn.dataset.copyRem)
        if (!inv) return
        const totals = calcInvoiceTotals(inv.items)
        const text = `${inv.partnerName} ご担当者様\n\nいつも大変お世話になっております。\n下記請求書につきまして、お支払期日（${inv.dueDate}）を過ぎておりますが、現時点でご入金の確認が取れておりません。\n\n・請求書番号：${inv.invoiceNo}\n・件名：${inv.subject}\n・ご請求金額：${formatYen(totals.grandTotal)}（税込）\n\n行き違いでお振込み済みの場合はご容赦ください。ご確認のほどよろしくお願い申し上げます。`
        copyToClipboard(text, "催促メール文面をコピーしました")
      })
    })

    panel.querySelectorAll("[data-rec-pay]").forEach((btn) => {
      btn.addEventListener("click", () => markAsPaid(btn.dataset.recPay))
    })
  }

  // Tab 4: Data Management
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSVエクスポート（UTF-8 BOM付き）</h2>
              <p class="card-subtitle">Excelで文字化けせずそのまま開ける請求書台帳CSVを出力します。</p>
            </div>
          </div>
          <p style="font-size:0.84rem;color:var(--text-muted);margin-top:0;">
            登録中の全${state.invoices.length}件（発行・受取区分、インボイス登録番号、10%/8%税額、消込状況を含む）を出力します。
          </p>
          <button type="button" class="btn btn-primary" id="btn-export-csv">請求書一覧CSVをダウンロード</button>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">JSONバックアップ＆復元</h2>
              <p class="card-subtitle">別PCへの移行や定期退避に使える完全バックアップファイルです。</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-export-json">JSONバックアップ保存</button>
            <label class="btn" style="cursor:pointer;">
              JSONから復元
              <input type="file" id="input-import-json" accept="application/json,.json" style="display:none;" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">PCフォルダ自動保存・サンプルデータ初期化</h2>
            <p class="card-subtitle">Chrome/EdgeではPC上のローカルフォルダへJSONを毎回自動保存できます。</p>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-data-folder">PCフォルダを連携する</button>
          <button type="button" class="btn btn-danger" id="btn-reset-sample">サンプルデータ（6件）へ初期化</button>
        </div>
      </div>
    `

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "請求書番号",
        "区分",
        "取引先名",
        "インボイス番号",
        "件名",
        "発行日",
        "支払期日",
        "税抜小計",
        "10%消費税",
        "8%消費税",
        "税込合計",
        "ステータス",
        "催促状況",
        "消込日",
      ]
      const rows = state.invoices.map((inv) => {
        const t = calcInvoiceTotals(inv.items)
        return [
          inv.invoiceNo,
          inv.direction === "issued" ? "発行" : "受取",
          inv.partnerName,
          inv.invoiceRegNo,
          inv.subject,
          inv.issueDate,
          inv.dueDate,
          t.subtotal,
          t.tax10,
          t.tax8,
          t.grandTotal,
          (STATUS_META[inv.status] || STATUS_META.unpaid).label,
          REMINDER_META[inv.reminderStatus] || "未催促",
          inv.paidDate || "",
        ]
      })
      const csv =
        "\uFEFF" +
        [headers, ...rows]
          .map((row) =>
            row.map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(","),
          )
          .join("\r\n")
      downloadFile(
        `btob-seikyusho-${new Date().toISOString().slice(0, 10)}.csv`,
        csv,
        "text/csv;charset=utf-8",
      )
      showToast("UTF-8 BOM付きCSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(
        `btob-seikyusho-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップをダウンロードしました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!parsed || !Array.isArray(parsed.invoices)) {
          showToast("有効なバックアップJSONではありません")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast(`JSONから${state.invoices.length}件の請求書を復元しました`)
      } catch {
        showToast("JSONの読み込みに失敗しました")
      }
      e.target.value = ""
    })

    document.getElementById("btn-data-folder").addEventListener("click", connectFolder)

    document.getElementById("btn-reset-sample").addEventListener("click", () => {
      if (
        !window.confirm(
          "現在のデータをすべて破棄し、初期サンプルデータ（6件）へ戻します。よろしいですか？",
        )
      ) {
        return
      }
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ（6件）へ初期化しました")
    })
  }

  // Modal
  function openInvoiceModal(id) {
    const inv = state.invoices.find((i) => i.id === id)
    if (!inv) return
    const t = calcInvoiceTotals(inv.items)
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(inv.invoiceNo)} — ${escapeHtml(inv.partnerName)}</h3>
          <button type="button" class="modal-close" id="btn-close-modal" aria-label="閉じる">×</button>
        </div>
        <div class="invoice-meta" style="margin-bottom:12px;">
          <span><strong>区分：</strong>${inv.direction === "issued" ? "発行請求書" : "受取請求書"}</span>
          <span><strong>件名：</strong>${escapeHtml(inv.subject)}</span>
          <span><strong>発行日：</strong>${escapeHtml(inv.issueDate)}</span>
          <span><strong>支払期日：</strong>${escapeHtml(inv.dueDate)}</span>
          <span><strong>登録番号：</strong><span class="mono">${escapeHtml(inv.invoiceRegNo || "未登録")}</span></span>
        </div>
        <div class="table-scroll" style="margin-bottom:12px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>品目</th>
                <th class="num">数量</th>
                <th class="num">単価</th>
                <th class="num">税率</th>
                <th class="num">金額（税抜）</th>
              </tr>
            </thead>
            <tbody>
              ${inv.items
                .map(
                  (it) => `
                  <tr>
                    <td>${escapeHtml(it.name)}</td>
                    <td class="num">${Number(it.qty)}</td>
                    <td class="num">${formatYen(it.unitPrice)}</td>
                    <td class="num">${Number(it.taxRate)}%</td>
                    <td class="num">${formatYen((Number(it.qty) || 0) * (Number(it.unitPrice) || 0))}</td>
                  </tr>
                `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
        <div class="summary-box">
          <div class="summary-line"><span>税抜小計</span><span>${formatYen(t.subtotal)}</span></div>
          <div class="summary-line"><span>消費税（10%：${formatYen(t.tax10)} ／ 8%：${formatYen(t.tax8)}）</span><span>${formatYen(t.taxTotal)}</span></div>
          <div class="summary-line summary-total"><span>合計金額（税込）</span><span>${formatYen(t.grandTotal)}</span></div>
        </div>
        ${inv.memo ? `<p style="font-size:0.83rem;color:var(--text-muted);margin-top:12px;"><strong>メモ：</strong>${escapeHtml(inv.memo)}</p>` : ""}
      </div>
    `
    document.getElementById("btn-close-modal").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    renderAll()
  }

  function renderAll() {
    renderStorageBar()
    renderListTab()
    renderCreateTab()
    renderReconcileTab()
    renderDataTab()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  switchTab(state.activeTab || "list")
  initFolderHandle()
})()
