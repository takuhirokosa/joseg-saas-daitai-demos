;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_invoy_daitai_v1"
  const FS_DB_NAME = "invoy-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "invoy-daitai-data.json"

  const DOC_TYPE_META = {
    invoice: { label: "請求書", badgeClass: "badge-invoice", prefix: "INV" },
    estimate: { label: "見積書", badgeClass: "badge-estimate", prefix: "EST" },
    delivery: { label: "納品書", badgeClass: "badge-delivery", prefix: "DLV" },
  }

  const STATUS_META = {
    draft: { label: "下書き", badgeClass: "badge-draft" },
    sent: { label: "送付済", badgeClass: "badge-sent" },
    paid: { label: "入金済・完了", badgeClass: "badge-paid" },
  }

  function createSampleClients() {
    return [
      {
        id: "cl-1",
        name: "株式会社ミッドランド製作所",
        contact: "経理部 鈴木様",
        regNo: "T3180001055123",
      },
      {
        id: "cl-2",
        name: "株式会社あいちフーズ流通",
        contact: "総務課 高橋様",
        regNo: "T5180001088456",
      },
      {
        id: "cl-3",
        name: "合同会社ネクストクラフト",
        contact: "代表 伊藤様",
        regNo: "T7180003012789",
      },
      { id: "cl-4", name: "栄中央税理士法人", contact: "担当 渡辺様", regNo: "T2180005099321" },
      {
        id: "cl-5",
        name: "株式会社グリーン建築設計",
        contact: "管理部 佐藤様",
        regNo: "T9180001066543",
      },
      {
        id: "cl-6",
        name: "有限会社さくら印刷工芸",
        contact: "業務部 田中様",
        regNo: "T4180002033210",
      },
    ]
  }

  function createSampleItems() {
    return [
      { id: "it-1", name: "Webサイト保守・更新サポート（月額）", unitPrice: 55000, taxRate: 10 },
      { id: "it-2", name: "業務自動化ツール設計・開発一式", unitPrice: 240000, taxRate: 10 },
      { id: "it-3", name: "LPデザイン・コーディング制作", unitPrice: 150000, taxRate: 10 },
      { id: "it-4", name: "AI活用ワークショップ講師料（半日）", unitPrice: 80000, taxRate: 10 },
      {
        id: "it-5",
        name: "贈答用・試食用コーヒー豆セット（軽減税率）",
        unitPrice: 4000,
        taxRate: 8,
      },
      { id: "it-6", name: "ドメイン・SSL証明書更新代行", unitPrice: 12000, taxRate: 10 },
    ]
  }

  function createSampleDocs() {
    return [
      {
        id: "doc-1",
        docType: "invoice",
        docNo: "INV-202604-011",
        clientName: "株式会社ミッドランド製作所",
        subject: "4月分 Web保守および自動化ツール追加改修費",
        issueDate: "2026-04-30",
        dueDate: "2026-05-31",
        status: "sent",
        issuerName: "合同会社オートDXラボ",
        issuerRegNo: "T1180003099999",
        bankInfo: "三菱UFJ銀行 名古屋営業部 普通 1234567 カ）オートディーエックスラボ",
        items: [
          { name: "Webサイト保守・更新サポート（月額）", qty: 1, unitPrice: 55000, taxRate: 10 },
          { name: "フォーム連携スクリプト改修", qty: 1, unitPrice: 45000, taxRate: 10 },
        ],
      },
      {
        id: "doc-2",
        docType: "estimate",
        docNo: "EST-202605-003",
        clientName: "株式会社あいちフーズ流通",
        subject: "受発注クラウド導入および試食品サンプル一式",
        issueDate: "2026-05-01",
        dueDate: "2026-05-31",
        status: "sent",
        issuerName: "合同会社オートDXラボ",
        issuerRegNo: "T1180003099999",
        bankInfo: "三菱UFJ銀行 名古屋営業部 普通 1234567",
        items: [
          { name: "業務自動化ツール設計・開発一式", qty: 1, unitPrice: 240000, taxRate: 10 },
          {
            name: "贈答用・試食用コーヒー豆セット（軽減税率）",
            qty: 5,
            unitPrice: 4000,
            taxRate: 8,
          },
        ],
      },
      {
        id: "doc-3",
        docType: "delivery",
        docNo: "DLV-202604-007",
        clientName: "合同会社ネクストクラフト",
        subject: "新製品LPデザイン・コーディング納品分",
        issueDate: "2026-04-26",
        dueDate: "2026-05-31",
        status: "paid",
        issuerName: "合同会社オートDXラボ",
        issuerRegNo: "T1180003099999",
        bankInfo: "三菱UFJ銀行 名古屋営業部 普通 1234567",
        items: [{ name: "LPデザイン・コーディング制作", qty: 1, unitPrice: 150000, taxRate: 10 }],
      },
      {
        id: "doc-4",
        docType: "invoice",
        docNo: "INV-202603-029",
        clientName: "栄中央税理士法人",
        subject: "所内AI活用ワークショップ講師料（3月開催）",
        issueDate: "2026-03-31",
        dueDate: "2026-04-30",
        status: "paid",
        issuerName: "合同会社オートDXラボ",
        issuerRegNo: "T1180003099999",
        bankInfo: "三菱UFJ銀行 名古屋営業部 普通 1234567",
        items: [
          { name: "AI活用ワークショップ講師料（半日）", qty: 2, unitPrice: 80000, taxRate: 10 },
        ],
      },
      {
        id: "doc-5",
        docType: "estimate",
        docNo: "EST-202605-004",
        clientName: "株式会社グリーン建築設計",
        subject: "施工事例ギャラリー刷新お見積り",
        issueDate: "2026-05-02",
        dueDate: "2026-06-01",
        status: "draft",
        issuerName: "合同会社オートDXラボ",
        issuerRegNo: "T1180003099999",
        bankInfo: "三菱UFJ銀行 名古屋営業部 普通 1234567",
        items: [
          { name: "LPデザイン・コーディング制作", qty: 1, unitPrice: 150000, taxRate: 10 },
          { name: "ドメイン・SSL証明書更新代行", qty: 1, unitPrice: 12000, taxRate: 10 },
        ],
      },
      {
        id: "doc-6",
        docType: "invoice",
        docNo: "INV-202604-015",
        clientName: "有限会社さくら印刷工芸",
        subject: "印刷見積フォーム自動化サポート（4月分）",
        issueDate: "2026-04-30",
        dueDate: "2026-05-31",
        status: "sent",
        issuerName: "合同会社オートDXラボ",
        issuerRegNo: "T1180003099999",
        bankInfo: "三菱UFJ銀行 名古屋営業部 普通 1234567",
        items: [
          { name: "Webサイト保守・更新サポート（月額）", qty: 1, unitPrice: 55000, taxRate: 10 },
        ],
      },
    ]
  }

  function createEmptyDraft() {
    const today = new Date().toISOString().slice(0, 10)
    const due = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
    return {
      id: null,
      docType: "invoice",
      docNo: `INV-${today.replace(/-/g, "").slice(0, 6)}-020`,
      clientName: "株式会社ミッドランド製作所",
      subject: "システム保守・運用サポート",
      issueDate: today,
      dueDate: due,
      status: "draft",
      issuerName: "合同会社オートDXラボ",
      issuerRegNo: "T1180003099999",
      bankInfo: "三菱UFJ銀行 名古屋営業部 普通 1234567",
      items: [
        { name: "Webサイト保守・更新サポート（月額）", qty: 1, unitPrice: 55000, taxRate: 10 },
      ],
    }
  }

  function createDefaultState() {
    return {
      activeTab: "docs",
      docs: createSampleDocs(),
      clients: createSampleClients(),
      items: createSampleItems(),
      filters: { docType: "all", query: "" },
      draft: createEmptyDraft(),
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
        docs: Array.isArray(parsed.docs) ? parsed.docs : base.docs,
        clients: Array.isArray(parsed.clients) ? parsed.clients : base.clients,
        items: Array.isArray(parsed.items) ? parsed.items : base.items,
        draft: parsed.draft && Array.isArray(parsed.draft.items) ? parsed.draft : base.draft,
      }
    } catch {
      return createDefaultState()
    }
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"))
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(FS_STORE_NAME)) {
          req.result.createObjectStore(FS_STORE_NAME)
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
      showToast("ブラウザ保存に失敗しました。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
      }
    }
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) return renderStorageBar()
    try {
      const saved = await loadHandleFromDb()
      if (!saved) return renderStorageBar()
      dirHandle = saved
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        try {
          const fh = await dirHandle.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.docs)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore
        }
      } else {
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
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

  function formatYen(n) {
    return `${Math.round(Number(n) || 0).toLocaleString("ja-JP")}円`
  }

  function calcTotals(items) {
    let sub10 = 0
    let sub8 = 0
    let sub0 = 0
    for (const it of items || []) {
      const line = (Number(it.qty) || 0) * (Number(it.unitPrice) || 0)
      if (Number(it.taxRate) === 8) sub8 += line
      else if (Number(it.taxRate) === 0) sub0 += line
      else sub10 += line
    }
    const tax10 = Math.floor(sub10 * 0.1)
    const tax8 = Math.floor(sub8 * 0.08)
    const subtotal = sub10 + sub8 + sub0
    const taxTotal = tax10 + tax8
    return { sub10, sub8, sub0, tax10, tax8, subtotal, taxTotal, grandTotal: subtotal + taxTotal }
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

  async function connectFolder() {
    if (!fsSupported) return showToast("このブラウザはPCフォルダ自動保存に非対応です。")
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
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
      "storage-bar no-print" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")
    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"
    let statusText = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内`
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

  // Tab 1: Docs List
  function renderDocsTab() {
    const panel = document.getElementById("tab-docs")
    const invTotal = state.docs
      .filter((d) => d.docType === "invoice")
      .reduce((s, d) => s + calcTotals(d.items).grandTotal, 0)
    const estTotal = state.docs
      .filter((d) => d.docType === "estimate")
      .reduce((s, d) => s + calcTotals(d.items).grandTotal, 0)
    const unpaidInv = state.docs
      .filter((d) => d.docType === "invoice" && d.status !== "paid")
      .reduce((s, d) => s + calcTotals(d.items).grandTotal, 0)

    const f = state.filters
    const q = (f.query || "").trim().toLowerCase()
    const filtered = state.docs.filter((d) => {
      if (f.docType !== "all" && d.docType !== f.docType) return false
      if (q && !`${d.docNo} ${d.clientName} ${d.subject}`.toLowerCase().includes(q)) return false
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">請求書 合計（税込）</div>
          <div class="kpi-value primary">${formatYen(invTotal)}</div>
          <div class="kpi-sub">${state.docs.filter((d) => d.docType === "invoice").length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">見積書 提案額合計</div>
          <div class="kpi-value accent">${formatYen(estTotal)}</div>
          <div class="kpi-sub">${state.docs.filter((d) => d.docType === "estimate").length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">請求書・未入金残高</div>
          <div class="kpi-value warning">${formatYen(unpaidInv)}</div>
          <div class="kpi-sub">入金確認待ち</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">登録マスタ件数</div>
          <div class="kpi-value success">${state.clients.length}社 / ${state.items.length}品目</div>
          <div class="kpi-sub">帳票作成時にワンクリック引用</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">請求書・見積書・納品書 一覧</h2>
            <p class="card-subtitle">見積書から請求書へのワンクリック変換や、印刷プレビュー呼び出しに対応しています。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-new-doc">＋ 新規帳票を作成</button>
        </div>

        <div class="segment-row">
          <button type="button" class="segment-btn ${f.docType === "all" ? "active" : ""}" data-dtype="all">すべて (${state.docs.length})</button>
          <button type="button" class="segment-btn ${f.docType === "invoice" ? "active" : ""}" data-dtype="invoice">請求書 (${state.docs.filter((d) => d.docType === "invoice").length})</button>
          <button type="button" class="segment-btn ${f.docType === "estimate" ? "active" : ""}" data-dtype="estimate">見積書 (${state.docs.filter((d) => d.docType === "estimate").length})</button>
          <button type="button" class="segment-btn ${f.docType === "delivery" ? "active" : ""}" data-dtype="delivery">納品書 (${state.docs.filter((d) => d.docType === "delivery").length})</button>
        </div>

        <div class="filter-bar">
          <input type="search" class="form-input" id="doc-search" placeholder="帳票番号・取引先名・件名で検索..." value="${escapeHtml(f.query)}" />
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">該当する帳票がありません。</div>`
            : `<div class="item-list">
                ${filtered
                  .map((d) => {
                    const dt = DOC_TYPE_META[d.docType] || DOC_TYPE_META.invoice
                    const st = STATUS_META[d.status] || STATUS_META.draft
                    const totals = calcTotals(d.items)
                    return `
                      <div class="doc-card">
                        <div class="doc-top">
                          <div class="doc-title-wrap">
                            <span class="badge ${dt.badgeClass}">${dt.label}</span>
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                            <h3 class="doc-name">${escapeHtml(d.clientName)}</h3>
                            <span class="mono" style="color:var(--text-muted);">${escapeHtml(d.docNo)}</span>
                          </div>
                          <div class="doc-amount">${formatYen(totals.grandTotal)}</div>
                        </div>
                        <div class="doc-meta">
                          <span><strong>件名：</strong>${escapeHtml(d.subject)}</span>
                          <span><strong>発行日：</strong>${escapeHtml(d.issueDate)}</span>
                          <span><strong>期限：</strong>${escapeHtml(d.dueDate)}</span>
                        </div>
                        <div class="doc-actions">
                          <button type="button" class="btn btn-sm btn-primary" data-edit-doc="${escapeHtml(d.id)}">編集・印刷プレビュー</button>
                          ${
                            d.docType === "estimate"
                              ? `<button type="button" class="btn btn-sm" data-convert-inv="${escapeHtml(d.id)}">請求書へ変換</button>`
                              : ""
                          }
                          ${
                            d.status !== "paid"
                              ? `<button type="button" class="btn btn-sm btn-success" data-mark-paid="${escapeHtml(d.id)}">完了・入金済</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-sm btn-danger" data-del-doc="${escapeHtml(d.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-new-doc").addEventListener("click", () => {
      state.draft = createEmptyDraft()
      persistState()
      switchTab("editor")
    })
    panel.querySelectorAll("[data-dtype]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.docType = btn.dataset.dtype
        persistState()
        renderDocsTab()
      })
    })
    document.getElementById("doc-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderDocsTab()
      const inp = document.getElementById("doc-search")
      if (inp) {
        inp.focus()
        inp.setSelectionRange(inp.value.length, inp.value.length)
      }
    })
    panel.querySelectorAll("[data-edit-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const doc = state.docs.find((x) => x.id === btn.dataset.editDoc)
        if (!doc) return
        state.draft = JSON.parse(JSON.stringify(doc))
        persistState()
        switchTab("editor")
      })
    })
    panel.querySelectorAll("[data-convert-inv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const doc = state.docs.find((x) => x.id === btn.dataset.convertInv)
        if (!doc) return
        const clone = JSON.parse(JSON.stringify(doc))
        clone.id = `doc-${Date.now()}`
        clone.docType = "invoice"
        clone.docNo = `INV-${new Date().toISOString().slice(0, 7).replace("-", "")}-${String(state.docs.length + 1).padStart(3, "0")}`
        clone.status = "draft"
        state.docs.unshift(clone)
        persistState()
        renderAll()
        showToast(`見積書から請求書「${clone.docNo}」を作成しました`)
      })
    })
    panel.querySelectorAll("[data-mark-paid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const doc = state.docs.find((x) => x.id === btn.dataset.markPaid)
        if (!doc) return
        doc.status = "paid"
        persistState()
        renderAll()
        showToast(`${doc.docNo}を完了・入金済にしました`)
      })
    })
    panel.querySelectorAll("[data-del-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const doc = state.docs.find((x) => x.id === btn.dataset.delDoc)
        if (!doc) return
        if (!window.confirm(`帳票「${doc.docNo}（${doc.clientName}）」を削除しますか？`)) return
        state.docs = state.docs.filter((x) => x.id !== doc.id)
        persistState()
        renderAll()
        showToast("帳票を削除しました")
      })
    })
  }

  // Tab 2: Editor & Print Preview
  function buildPrintSheetHtml(d) {
    const dt = DOC_TYPE_META[d.docType] || DOC_TYPE_META.invoice
    const t = calcTotals(d.items)
    const totalTitle =
      d.docType === "estimate"
        ? "御見積金額（税込）"
        : d.docType === "delivery"
          ? "納品合計金額（税込）"
          : "ご請求金額（税込）"
    return `
      <div class="sheet-banner">${dt.label}</div>
      <div class="sheet-head">
        <div>
          <div style="font-size:1.05rem;font-weight:700;border-bottom:1px solid #334155;padding-bottom:4px;margin-bottom:6px;">
            ${escapeHtml(d.clientName || "取引先未入力")} 御中
          </div>
          <div><strong>件名：</strong>${escapeHtml(d.subject || "（未入力）")}</div>
          <div><strong>発行日：</strong>${escapeHtml(d.issueDate)} ／ <strong>期限：</strong>${escapeHtml(d.dueDate)}</div>
        </div>
        <div style="text-align:right;font-size:0.8rem;">
          <div class="mono">No. ${escapeHtml(d.docNo)}</div>
          <div style="font-weight:700;margin-top:4px;">${escapeHtml(d.issuerName)}</div>
          <div class="mono">登録番号：${escapeHtml(d.issuerRegNo)}</div>
        </div>
      </div>

      <div class="sheet-total-bar">
        <span style="font-weight:700;">${totalTitle}</span>
        <span class="sheet-total-val">${formatYen(t.grandTotal)}</span>
      </div>

      <div class="table-scroll" style="margin-bottom:12px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>品目・摘要</th>
              <th class="num">数量</th>
              <th class="num">単価</th>
              <th class="num">税率</th>
              <th class="num">金額（税抜）</th>
            </tr>
          </thead>
          <tbody>
            ${d.items
              .map(
                (it) => `
              <tr>
                <td>${escapeHtml(it.name || "-")}${Number(it.taxRate) === 8 ? " ※" : ""}</td>
                <td class="num">${Number(it.qty) || 0}</td>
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

      <div style="display:flex;justify-content:flex-end;">
        <div style="min-width:240px;font-size:0.82rem;">
          <div style="display:flex;justify-content:space-between;padding:3px 0;"><span>税抜小計</span><strong>${formatYen(t.subtotal)}</strong></div>
          <div style="display:flex;justify-content:space-between;padding:3px 0;"><span>10%対象（税${formatYen(t.tax10)}）</span><span>${formatYen(t.sub10)}</span></div>
          ${t.sub8 > 0 ? `<div style="display:flex;justify-content:space-between;padding:3px 0;"><span>※8%軽減対象（税${formatYen(t.tax8)}）</span><span>${formatYen(t.sub8)}</span></div>` : ""}
          <div style="display:flex;justify-content:space-between;padding:5px 0;border-top:2px solid var(--primary);font-weight:800;font-size:0.95rem;">
            <span>合計（税込）</span><span>${formatYen(t.grandTotal)}</span>
          </div>
        </div>
      </div>

      ${
        d.docType === "invoice" && d.bankInfo
          ? `<div style="margin-top:12px;padding:8px 10px;background:#f8fafc;border:1px solid var(--border);border-radius:6px;font-size:0.78rem;">
              <strong>お振込先：</strong>${escapeHtml(d.bankInfo)}
             </div>`
          : ""
      }
    `
  }

  function renderEditorTab() {
    const panel = document.getElementById("tab-editor")
    const d = state.draft
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card no-print">
          <div class="card-header">
            <div>
              <h2 class="card-title">${d.id ? "帳票を編集" : "新規帳票を作成"}</h2>
              <p class="card-subtitle">取引先・品目マスタから選んで即座にインボイス対応帳票を作成できます。</p>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ed-type">帳票種別</label>
              <select class="form-select" id="ed-type">
                <option value="invoice" ${d.docType === "invoice" ? "selected" : ""}>請求書</option>
                <option value="estimate" ${d.docType === "estimate" ? "selected" : ""}>見積書</option>
                <option value="delivery" ${d.docType === "delivery" ? "selected" : ""}>納品書</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ed-no">帳票番号</label>
              <input type="text" class="form-input mono" id="ed-no" value="${escapeHtml(d.docNo)}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="ed-client-pick">取引先マスタから引用</label>
            <select class="form-select" id="ed-client-pick">
              <option value="">-- 取引先を選んで自動入力 --</option>
              ${state.clients.map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}（${escapeHtml(c.contact)}）</option>`).join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="ed-client">取引先名 *</label>
            <input type="text" class="form-input" id="ed-client" value="${escapeHtml(d.clientName)}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="ed-subject">件名 *</label>
            <input type="text" class="form-input" id="ed-subject" value="${escapeHtml(d.subject)}" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ed-issue">発行日</label>
              <input type="date" class="form-input" id="ed-issue" value="${escapeHtml(d.issueDate)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ed-due">支払・有効期限</label>
              <input type="date" class="form-input" id="ed-due" value="${escapeHtml(d.dueDate)}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ed-issuer">発行元社名</label>
              <input type="text" class="form-input" id="ed-issuer" value="${escapeHtml(d.issuerName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ed-regno">自社インボイス番号</label>
              <input type="text" class="form-input mono" id="ed-regno" value="${escapeHtml(d.issuerRegNo)}" />
            </div>
          </div>

          <div class="form-group">
            <div class="card-header" style="margin-bottom:8px;">
              <span class="form-label" style="margin:0;">明細行</span>
              <div class="btn-row">
                <select class="form-select" id="ed-item-pick" style="width:auto;max-width:200px;padding:4px 8px;font-size:0.78rem;">
                  <option value="">＋ 品目マスタから追加</option>
                  ${state.items.map((it) => `<option value="${escapeHtml(it.id)}">${escapeHtml(it.name)} (${formatYen(it.unitPrice)})</option>`).join("")}
                </select>
                <button type="button" class="btn btn-sm" id="btn-ed-add-line">＋ 空行追加</button>
              </div>
            </div>
            <div id="ed-lines">
              ${d.items
                .map(
                  (it, idx) => `
                <div class="line-item-row" data-idx="${idx}">
                  <input type="text" class="form-input item-name-input" data-f="name" value="${escapeHtml(it.name)}" placeholder="品目名" />
                  <input type="number" class="form-input" data-f="qty" min="1" value="${Number(it.qty) || 1}" />
                  <input type="number" class="form-input" data-f="unitPrice" min="0" step="100" value="${Number(it.unitPrice) || 0}" />
                  <select class="form-select" data-f="taxRate">
                    <option value="10" ${Number(it.taxRate) === 10 ? "selected" : ""}>10%</option>
                    <option value="8" ${Number(it.taxRate) === 8 ? "selected" : ""}>8%</option>
                    <option value="0" ${Number(it.taxRate) === 0 ? "selected" : ""}>非課税</option>
                  </select>
                  <button type="button" class="btn btn-sm btn-danger" data-del="${idx}">×</button>
                </div>
              `,
                )
                .join("")}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="ed-bank">振込先口座情報</label>
            <input type="text" class="form-input" id="ed-bank" value="${escapeHtml(d.bankInfo)}" />
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-save-doc">帳票を保存する</button>
            <button type="button" class="btn" id="btn-print-doc">🖨️ 印刷 / PDF保存</button>
            <button type="button" class="btn" id="btn-new-blank">新規リセット</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header no-print">
            <div>
              <h2 class="card-title">リアルタイム印刷プレビュー</h2>
              <p class="card-subtitle">入力に合わせてA4印刷レイアウトが即時反映されます。</p>
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="btn-print-doc-top">🖨️ 印刷する</button>
          </div>
          <div class="print-sheet" id="print-sheet-preview">
            ${buildPrintSheetHtml(d)}
          </div>
        </div>
      </div>
    `

    const refreshPreview = () => {
      const sheet = document.getElementById("print-sheet-preview")
      if (sheet) sheet.innerHTML = buildPrintSheetHtml(state.draft)
    }

    const bind = (id, key) => {
      const el = document.getElementById(id)
      if (!el) return
      const fn = () => {
        state.draft[key] = el.value
        persistState()
        refreshPreview()
      }
      el.addEventListener("input", fn)
      el.addEventListener("change", fn)
    }
    bind("ed-type", "docType")
    bind("ed-no", "docNo")
    bind("ed-client", "clientName")
    bind("ed-subject", "subject")
    bind("ed-issue", "issueDate")
    bind("ed-due", "dueDate")
    bind("ed-issuer", "issuerName")
    bind("ed-regno", "issuerRegNo")
    bind("ed-bank", "bankInfo")

    document.getElementById("ed-client-pick").addEventListener("change", (e) => {
      if (!e.target.value) return
      state.draft.clientName = e.target.value
      document.getElementById("ed-client").value = e.target.value
      persistState()
      refreshPreview()
    })

    document.getElementById("ed-item-pick").addEventListener("change", (e) => {
      const it = state.items.find((x) => x.id === e.target.value)
      if (!it) return
      state.draft.items.push({
        name: it.name,
        qty: 1,
        unitPrice: it.unitPrice,
        taxRate: it.taxRate,
      })
      e.target.value = ""
      persistState()
      renderEditorTab()
    })

    panel.querySelectorAll("#ed-lines .line-item-row").forEach((row) => {
      const idx = Number(row.dataset.idx)
      row.querySelectorAll("[data-f]").forEach((el) => {
        const fn = () => {
          const f = el.dataset.f
          state.draft.items[idx][f] = f === "name" ? el.value : Number(el.value) || 0
          persistState()
          refreshPreview()
        }
        el.addEventListener("input", fn)
        el.addEventListener("change", fn)
      })
    })

    panel.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.draft.items.length <= 1) return showToast("明細は最低1行必要です")
        state.draft.items.splice(Number(btn.dataset.del), 1)
        persistState()
        renderEditorTab()
      })
    })

    document.getElementById("btn-ed-add-line").addEventListener("click", () => {
      state.draft.items.push({ name: "", qty: 1, unitPrice: 10000, taxRate: 10 })
      persistState()
      renderEditorTab()
    })

    document.getElementById("btn-print-doc").addEventListener("click", () => window.print())
    document.getElementById("btn-print-doc-top").addEventListener("click", () => window.print())

    document.getElementById("btn-new-blank").addEventListener("click", () => {
      state.draft = createEmptyDraft()
      persistState()
      renderEditorTab()
      showToast("新規帳票フォームへリセットしました")
    })

    document.getElementById("btn-save-doc").addEventListener("click", () => {
      const dr = state.draft
      if (!dr.clientName.trim() || !dr.subject.trim()) {
        showToast("取引先名と件名を入力してください")
        return
      }
      const saved = JSON.parse(JSON.stringify(dr))
      if (saved.id) {
        const idx = state.docs.findIndex((x) => x.id === saved.id)
        if (idx >= 0) state.docs[idx] = saved
        else state.docs.unshift(saved)
      } else {
        saved.id = `doc-${Date.now()}`
        saved.status = "sent"
        state.docs.unshift(saved)
      }
      state.draft = createEmptyDraft()
      persistState()
      switchTab("docs")
      showToast(`帳票「${saved.docNo}」を保存しました`)
    })
  }

  // Tab 3: Masters
  function renderMastersTab() {
    const panel = document.getElementById("tab-masters")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">取引先マスタ（${state.clients.length}社）</h2>
              <p class="card-subtitle">よく使う取引先のインボイス登録番号を事前登録します。</p>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <input type="text" class="form-input" id="mc-name" placeholder="会社名 *" />
            </div>
            <div class="form-group">
              <input type="text" class="form-input" id="mc-contact" placeholder="担当者名" />
            </div>
          </div>
          <div class="form-row" style="margin-bottom:12px;">
            <input type="text" class="form-input mono" id="mc-reg" placeholder="T1234567890123" />
            <button type="button" class="btn btn-primary" id="btn-add-client">＋ 取引先を登録</button>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr><th>会社名</th><th>担当</th><th>登録番号</th><th></th></tr>
              </thead>
              <tbody>
                ${state.clients
                  .map(
                    (c) => `
                  <tr>
                    <td><strong>${escapeHtml(c.name)}</strong></td>
                    <td>${escapeHtml(c.contact)}</td>
                    <td class="mono">${escapeHtml(c.regNo)}</td>
                    <td><button type="button" class="btn btn-sm btn-danger" data-del-cl="${escapeHtml(c.id)}">削除</button></td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">品目マスタ（${state.items.length}件）</h2>
              <p class="card-subtitle">定番メニュー・単価・税率を登録し、帳票へ1クリック追加します。</p>
            </div>
          </div>
          <div class="form-group">
            <input type="text" class="form-input" id="mi-name" placeholder="品目名 *" />
          </div>
          <div class="form-row" style="margin-bottom:12px;">
            <input type="number" class="form-input" id="mi-price" placeholder="単価（税抜）" value="50000" />
            <div class="btn-row">
              <select class="form-select" id="mi-tax" style="flex:1;">
                <option value="10">10%</option>
                <option value="8">8%軽減</option>
                <option value="0">非課税</option>
              </select>
              <button type="button" class="btn btn-primary" id="btn-add-item">＋ 登録</button>
            </div>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr><th>品目名</th><th class="num">単価</th><th class="num">税率</th><th></th></tr>
              </thead>
              <tbody>
                ${state.items
                  .map(
                    (it) => `
                  <tr>
                    <td>${escapeHtml(it.name)}</td>
                    <td class="num">${formatYen(it.unitPrice)}</td>
                    <td class="num">${Number(it.taxRate)}%</td>
                    <td><button type="button" class="btn btn-sm btn-danger" data-del-it="${escapeHtml(it.id)}">削除</button></td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `

    document.getElementById("btn-add-client").addEventListener("click", () => {
      const name = document.getElementById("mc-name").value.trim()
      if (!name) return showToast("会社名を入力してください")
      state.clients.unshift({
        id: `cl-${Date.now()}`,
        name,
        contact: document.getElementById("mc-contact").value.trim() || "ご担当者様",
        regNo: document.getElementById("mc-reg").value.trim() || "未登録",
      })
      persistState()
      renderAll()
      showToast("取引先をマスタへ登録しました")
    })

    document.getElementById("btn-add-item").addEventListener("click", () => {
      const name = document.getElementById("mi-name").value.trim()
      if (!name) return showToast("品目名を入力してください")
      state.items.unshift({
        id: `it-${Date.now()}`,
        name,
        unitPrice: Math.max(0, Number(document.getElementById("mi-price").value) || 0),
        taxRate: Number(document.getElementById("mi-tax").value) || 0,
      })
      persistState()
      renderAll()
      showToast("品目をマスタへ登録しました")
    })

    panel.querySelectorAll("[data-del-cl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.clients = state.clients.filter((c) => c.id !== btn.dataset.delCl)
        persistState()
        renderAll()
        showToast("取引先を削除しました")
      })
    })
    panel.querySelectorAll("[data-del-it]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.items = state.items.filter((it) => it.id !== btn.dataset.delIt)
        persistState()
        renderAll()
        showToast("品目を削除しました")
      })
    })
  }

  // Tab 4: Data
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSVエクスポート（UTF-8 BOM付き）</h2>
              <p class="card-subtitle">帳票一覧をExcel対応のCSV形式で書き出します。</p>
            </div>
          </div>
          <button type="button" class="btn btn-primary" id="btn-csv-docs">帳票一覧CSVをダウンロード</button>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">JSONバックアップ＆復元</h2>
              <p class="card-subtitle">全帳票と取引先・品目マスタをJSONファイルで保存・復元できます。</p>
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
            <h2 class="card-title">PCフォルダ自動保存・サンプル初期化</h2>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-data-folder">PCフォルダを連携する</button>
          <button type="button" class="btn btn-danger" id="btn-reset-sample">サンプルデータ（6件）へ初期化</button>
        </div>
      </div>
    `

    document.getElementById("btn-csv-docs").addEventListener("click", () => {
      const headers = [
        "帳票種別",
        "帳票番号",
        "取引先名",
        "件名",
        "発行日",
        "期限",
        "税抜小計",
        "消費税",
        "税込合計",
        "ステータス",
      ]
      const rows = state.docs.map((d) => {
        const t = calcTotals(d.items)
        return [
          (DOC_TYPE_META[d.docType] || DOC_TYPE_META.invoice).label,
          d.docNo,
          d.clientName,
          d.subject,
          d.issueDate,
          d.dueDate,
          t.subtotal,
          t.taxTotal,
          t.grandTotal,
          (STATUS_META[d.status] || STATUS_META.draft).label,
        ]
      })
      const csv =
        "\uFEFF" +
        [headers, ...rows]
          .map((r) => r.map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile(
        `invoy-docs-${new Date().toISOString().slice(0, 10)}.csv`,
        csv,
        "text/csv;charset=utf-8",
      )
      showToast("帳票一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(
        `invoy-daitai-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!parsed || !Array.isArray(parsed.docs)) {
          showToast("有効なバックアップJSONではありません")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました")
      }
      e.target.value = ""
    })

    document.getElementById("btn-data-folder").addEventListener("click", connectFolder)
    document.getElementById("btn-reset-sample").addEventListener("click", () => {
      if (!window.confirm("現在の帳票・マスタを破棄し、サンプルデータ（6件）へ初期化しますか？"))
        return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータへ初期化しました")
    })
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
    renderDocsTab()
    renderEditorTab()
    renderMastersTab()
    renderDataTab()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  switchTab(state.activeTab || "docs")
  initFolderHandle()
})()
