;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_seikyukanri_robo_daitai_v1"
  const FS_DB_NAME = "seikyukanri-robo-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "seikyukanri-robo-data.json"

  const CYCLE_LABELS = {
    monthly: "毎月",
    quarterly: "四半期",
    yearly: "年額一括",
  }

  const METHOD_LABELS = {
    bank: "銀行振込",
    debit: "口座振替",
    card: "法人カード",
  }

  function createSampleContracts() {
    return [
      {
        id: "ctr-1",
        clientName: "株式会社栄マーケティング",
        planName: "MA運用保守・スタンダードプラン",
        cycle: "monthly",
        unitPrice: 120000,
        taxRate: 10,
        billingDay: 25,
        paymentTerm: "翌月末",
        paymentMethod: "bank",
        status: "active",
        contactEmail: "keiri@sakae-mkt.co.jp",
      },
      {
        id: "ctr-2",
        clientName: "株式会社名駅クラウド総研",
        planName: "SaaS基幹サポート・エンタープライズ",
        cycle: "monthly",
        unitPrice: 280000,
        taxRate: 10,
        billingDay: 20,
        paymentTerm: "翌月末",
        paymentMethod: "debit",
        status: "active",
        contactEmail: "billing@meieki-cloud.jp",
      },
      {
        id: "ctr-3",
        clientName: "医療法人あおばデンタルクリニック",
        planName: "Web予約システム月額利用料",
        cycle: "monthly",
        unitPrice: 45000,
        taxRate: 10,
        billingDay: 28,
        paymentTerm: "翌月20日",
        paymentMethod: "debit",
        status: "active",
        contactEmail: "admin@aoba-dental.or.jp",
      },
      {
        id: "ctr-4",
        clientName: "株式会社北陸ロジスティクス",
        planName: "倉庫在庫API連携・月額ライセンス",
        cycle: "monthly",
        unitPrice: 85000,
        taxRate: 10,
        billingDay: 25,
        paymentTerm: "翌月末",
        paymentMethod: "bank",
        status: "active",
        contactEmail: "finance@hokuriku-logi.co.jp",
      },
      {
        id: "ctr-5",
        clientName: "株式会社サンライズ不動産販売",
        planName: "物件ポータル自動同期（四半期契約）",
        cycle: "quarterly",
        unitPrice: 195000,
        taxRate: 10,
        billingDay: 25,
        paymentTerm: "翌月末",
        paymentMethod: "bank",
        status: "active",
        contactEmail: "keiri@sunrise-fudosan.co.jp",
      },
      {
        id: "ctr-6",
        clientName: "有限会社やまびこフーズ",
        planName: "受発注クラウド・ライトプラン",
        cycle: "monthly",
        unitPrice: 32000,
        taxRate: 10,
        billingDay: 25,
        paymentTerm: "翌月末",
        paymentMethod: "card",
        status: "paused",
        contactEmail: "info@yamabiko-foods.co.jp",
      },
    ]
  }

  function createSampleBillings() {
    return [
      {
        id: "bil-202603-01",
        billingNo: "RB-202603-001",
        contractId: "ctr-1",
        clientName: "株式会社栄マーケティング",
        planName: "MA運用保守・スタンダードプラン",
        billingMonth: "2026-03",
        subtotal: 120000,
        tax: 12000,
        total: 132000,
        dueDate: "2026-04-30",
        paymentMethod: "bank",
        status: "overdue",
        dunningStage: "一次催促済",
        paidDate: "",
      },
      {
        id: "bil-202603-02",
        billingNo: "RB-202603-002",
        contractId: "ctr-4",
        clientName: "株式会社北陸ロジスティクス",
        planName: "倉庫在庫API連携・月額ライセンス",
        billingMonth: "2026-03",
        subtotal: 85000,
        tax: 8500,
        total: 93500,
        dueDate: "2026-04-30",
        paymentMethod: "bank",
        status: "overdue",
        dunningStage: "未催促",
        paidDate: "",
      },
      {
        id: "bil-202604-01",
        billingNo: "RB-202604-001",
        contractId: "ctr-2",
        clientName: "株式会社名駅クラウド総研",
        planName: "SaaS基幹サポート・エンタープライズ",
        billingMonth: "2026-04",
        subtotal: 280000,
        tax: 28000,
        total: 308000,
        dueDate: "2026-05-31",
        paymentMethod: "debit",
        status: "unpaid",
        dunningStage: "引落予定",
        paidDate: "",
      },
      {
        id: "bil-202604-02",
        billingNo: "RB-202604-002",
        contractId: "ctr-3",
        clientName: "医療法人あおばデンタルクリニック",
        planName: "Web予約システム月額利用料",
        billingMonth: "2026-04",
        subtotal: 45000,
        tax: 4500,
        total: 49500,
        dueDate: "2026-05-20",
        paymentMethod: "debit",
        status: "unpaid",
        dunningStage: "引落予定",
        paidDate: "",
      },
      {
        id: "bil-202603-03",
        billingNo: "RB-202603-003",
        contractId: "ctr-2",
        clientName: "株式会社名駅クラウド総研",
        planName: "SaaS基幹サポート・エンタープライズ",
        billingMonth: "2026-03",
        subtotal: 280000,
        tax: 28000,
        total: 308000,
        dueDate: "2026-04-30",
        paymentMethod: "debit",
        status: "paid",
        dunningStage: "消込済",
        paidDate: "2026-04-27",
      },
      {
        id: "bil-202603-04",
        billingNo: "RB-202603-004",
        contractId: "ctr-5",
        clientName: "株式会社サンライズ不動産販売",
        planName: "物件ポータル自動同期（四半期契約）",
        billingMonth: "2026-03",
        subtotal: 195000,
        tax: 19500,
        total: 214500,
        dueDate: "2026-04-30",
        paymentMethod: "bank",
        status: "paid",
        dunningStage: "消込済",
        paidDate: "2026-04-28",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "contracts",
      contracts: createSampleContracts(),
      billings: createSampleBillings(),
      filters: {
        query: "",
        status: "all",
      },
      targetMonth: "2026-05",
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
        contracts: Array.isArray(parsed.contracts) ? parsed.contracts : base.contracts,
        billings: Array.isArray(parsed.billings) ? parsed.billings : base.billings,
      }
    } catch {
      return createDefaultState()
    }
  }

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
      showToast("ブラウザ保存に失敗しました。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
        showToast("PCフォルダへの自動書き込みに失敗しました。")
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
          if (parsed && Array.isArray(parsed.contracts)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore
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

  function calcMrr(contract) {
    if (contract.status !== "active") return 0
    const price = Number(contract.unitPrice) || 0
    if (contract.cycle === "quarterly") return Math.round(price / 3)
    if (contract.cycle === "yearly") return Math.round(price / 12)
    return price
  }

  function computeDueDate(monthStr) {
    const [y, m] = String(monthStr || "2026-05")
      .split("-")
      .map(Number)
    const nextMonthEnd = new Date(y, m + 1, 0)
    const yy = nextMonthEnd.getFullYear()
    const mm = String(nextMonthEnd.getMonth() + 1).padStart(2, "0")
    const dd = String(nextMonthEnd.getDate()).padStart(2, "0")
    return `${yy}-${mm}-${dd}`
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
      showToast(message || "コピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "コピーしました")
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
      "storage-bar" +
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

  // Tab 1: Contracts
  function renderContractsTab() {
    const panel = document.getElementById("tab-contracts")
    const activeContracts = state.contracts.filter((c) => c.status === "active")
    const totalMrr = activeContracts.reduce((sum, c) => sum + calcMrr(c), 0)
    const unpaidTotal = state.billings
      .filter((b) => b.status !== "paid")
      .reduce((sum, b) => sum + (Number(b.total) || 0), 0)
    const overdueTotal = state.billings
      .filter((b) => b.status === "overdue")
      .reduce((sum, b) => sum + (Number(b.total) || 0), 0)

    const q = (state.filters.query || "").trim().toLowerCase()
    const filtered = state.contracts.filter((c) => {
      if (state.filters.status !== "all" && c.status !== state.filters.status) return false
      if (q && !`${c.clientName} ${c.planName}`.toLowerCase().includes(q)) return false
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">月次継続売上（MRR・税抜）</div>
          <div class="kpi-value primary">${formatYen(totalMrr)}</div>
          <div class="kpi-sub">稼働契約の月換算合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">稼働中の定期契約</div>
          <div class="kpi-value success">${activeContracts.length}件</div>
          <div class="kpi-sub">全${state.contracts.length}件中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未入金残高（税込）</div>
          <div class="kpi-value warning">${formatYen(unpaidTotal)}</div>
          <div class="kpi-sub">引落予定・振込待ち</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未収アラート（期日超過）</div>
          <div class="kpi-value danger">${formatYen(overdueTotal)}</div>
          <div class="kpi-sub">${state.billings.filter((b) => b.status === "overdue").length}件要対応</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">定期課金・月額契約マスタ</h2>
            <p class="card-subtitle">月額・四半期・年額の継続契約を管理し、毎月の請求書を自動一括生成します。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-new-contract">＋ 新規定期契約を追加</button>
        </div>

        <div class="filter-bar">
          <input type="search" class="form-input" id="ctr-search" placeholder="顧客名・プラン名で検索..." value="${escapeHtml(state.filters.query)}" />
          <select class="form-select" id="ctr-status">
            <option value="all" ${state.filters.status === "all" ? "selected" : ""}>すべて</option>
            <option value="active" ${state.filters.status === "active" ? "selected" : ""}>稼働中</option>
            <option value="paused" ${state.filters.status === "paused" ? "selected" : ""}>一時停止</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">該当する契約がありません。</div>`
            : `<div class="item-list">
                ${filtered
                  .map(
                    (c) => `
                  <div class="item-card">
                    <div class="item-top">
                      <div class="item-title-wrap">
                        <span class="badge ${c.status === "active" ? "badge-active" : "badge-paused"}">${c.status === "active" ? "稼働中" : "一時停止"}</span>
                        <span class="badge badge-cycle">${CYCLE_LABELS[c.cycle] || "毎月"}</span>
                        <h3 class="item-name">${escapeHtml(c.clientName)}</h3>
                      </div>
                      <div class="item-price">${formatYen(c.unitPrice)}<span style="font-size:0.76rem;font-weight:500;color:var(--text-muted);">（税抜）</span></div>
                    </div>
                    <div class="item-meta">
                      <span><strong>プラン：</strong>${escapeHtml(c.planName)}</span>
                      <span><strong>請求日：</strong>毎月${Number(c.billingDay)}日</span>
                      <span><strong>支払サイト：</strong>${escapeHtml(c.paymentTerm)}</span>
                      <span><strong>回収方法：</strong>${METHOD_LABELS[c.paymentMethod] || "銀行振込"}</span>
                      <span><strong>送付先：</strong>${escapeHtml(c.contactEmail)}</span>
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn btn-sm" data-edit-ctr="${escapeHtml(c.id)}">編集</button>
                      <button type="button" class="btn btn-sm ${c.status === "active" ? "btn-warning" : "btn-success"}" data-toggle-ctr="${escapeHtml(c.id)}">${c.status === "active" ? "一時停止にする" : "稼働再開"}</button>
                      <button type="button" class="btn btn-sm btn-danger" data-del-ctr="${escapeHtml(c.id)}">削除</button>
                    </div>
                  </div>
                `,
                  )
                  .join("")}
              </div>`
        }
      </div>
    `

    document
      .getElementById("btn-new-contract")
      .addEventListener("click", () => openContractModal(null))
    document.getElementById("ctr-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderContractsTab()
      const inp = document.getElementById("ctr-search")
      if (inp) {
        inp.focus()
        inp.setSelectionRange(inp.value.length, inp.value.length)
      }
    })
    document.getElementById("ctr-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderContractsTab()
    })
    panel.querySelectorAll("[data-edit-ctr]").forEach((btn) => {
      btn.addEventListener("click", () => openContractModal(btn.dataset.editCtr))
    })
    panel.querySelectorAll("[data-toggle-ctr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = state.contracts.find((x) => x.id === btn.dataset.toggleCtr)
        if (!c) return
        c.status = c.status === "active" ? "paused" : "active"
        persistState()
        renderAll()
        showToast(`${c.clientName}を${c.status === "active" ? "稼働中" : "一時停止"}に変更しました`)
      })
    })
    panel.querySelectorAll("[data-del-ctr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = state.contracts.find((x) => x.id === btn.dataset.delCtr)
        if (!c) return
        if (!window.confirm(`契約「${c.clientName} / ${c.planName}」を削除しますか？`)) return
        state.contracts = state.contracts.filter((x) => x.id !== c.id)
        persistState()
        renderAll()
        showToast("契約を削除しました")
      })
    })
  }

  // Tab 2: Schedule & Bulk Generate
  function renderScheduleTab() {
    const panel = document.getElementById("tab-schedule")
    const targetMonth = state.targetMonth || "2026-05"
    const activeContracts = state.contracts.filter((c) => c.status === "active")
    const alreadyIds = new Set(
      state.billings.filter((b) => b.billingMonth === targetMonth).map((b) => b.contractId),
    )

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">自動請求スケジュール＆一括生成</h2>
            <p class="card-subtitle">対象請求月を選び、稼働中契約から請求データを重複チェック付きで一括生成します。</p>
          </div>
        </div>

        <div class="schedule-bar">
          <div>
            <label class="form-label" for="schedule-month">請求対象月</label>
            <input type="month" class="form-input" id="schedule-month" value="${escapeHtml(targetMonth)}" style="width:180px;" />
          </div>
          <button type="button" class="btn btn-primary" id="btn-bulk-generate">⚡ 選択した契約の請求を一括生成</button>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:36px;text-align:center;">選択</th>
                <th>顧客名</th>
                <th>プラン</th>
                <th>周期</th>
                <th>回収方法</th>
                <th class="num">税込請求額</th>
                <th>${escapeHtml(targetMonth)} 生成状態</th>
              </tr>
            </thead>
            <tbody>
              ${activeContracts
                .map((c) => {
                  const tax = Math.floor(
                    (Number(c.unitPrice) || 0) * ((Number(c.taxRate) || 10) / 100),
                  )
                  const total = (Number(c.unitPrice) || 0) + tax
                  const done = alreadyIds.has(c.id)
                  return `
                    <tr>
                      <td style="text-align:center;">
                        <input type="checkbox" class="gen-check" value="${escapeHtml(c.id)}" ${done ? "disabled" : "checked"} />
                      </td>
                      <td><strong>${escapeHtml(c.clientName)}</strong></td>
                      <td>${escapeHtml(c.planName)}</td>
                      <td>${CYCLE_LABELS[c.cycle] || "毎月"}</td>
                      <td>${METHOD_LABELS[c.paymentMethod] || "銀行振込"}</td>
                      <td class="num">${formatYen(total)}</td>
                      <td>${done ? `<span class="badge badge-paid">生成済</span>` : `<span class="badge badge-unpaid">未生成</span>`}</td>
                    </tr>
                  `
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">生成済み請求履歴（全${state.billings.length}件）</h2>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>請求番号</th>
                <th>請求月</th>
                <th>顧客名</th>
                <th>支払期日</th>
                <th>回収方法</th>
                <th class="num">税込金額</th>
                <th>状態</th>
              </tr>
            </thead>
            <tbody>
              ${state.billings
                .map((b) => {
                  const badge =
                    b.status === "paid"
                      ? `<span class="badge badge-paid">消込済</span>`
                      : b.status === "overdue"
                        ? `<span class="badge badge-overdue">期日超過</span>`
                        : `<span class="badge badge-unpaid">未入金</span>`
                  return `
                    <tr>
                      <td class="mono">${escapeHtml(b.billingNo)}</td>
                      <td>${escapeHtml(b.billingMonth)}</td>
                      <td>${escapeHtml(b.clientName)}</td>
                      <td>${escapeHtml(b.dueDate)}</td>
                      <td>${METHOD_LABELS[b.paymentMethod] || "銀行振込"}</td>
                      <td class="num">${formatYen(b.total)}</td>
                      <td>${badge}</td>
                    </tr>
                  `
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `

    document.getElementById("schedule-month").addEventListener("change", (e) => {
      state.targetMonth = e.target.value
      persistState()
      renderScheduleTab()
    })

    document.getElementById("btn-bulk-generate").addEventListener("click", () => {
      const checked = Array.from(panel.querySelectorAll(".gen-check:checked")).map((el) => el.value)
      if (checked.length === 0) {
        showToast("生成対象の契約が選択されていません（または生成済みです）")
        return
      }
      const ym = state.targetMonth.replace("-", "")
      const dueDate = computeDueDate(state.targetMonth)
      let count = 0
      checked.forEach((cid) => {
        const c = state.contracts.find((x) => x.id === cid)
        if (!c) return
        const subtotal = Number(c.unitPrice) || 0
        const tax = Math.floor(subtotal * ((Number(c.taxRate) || 10) / 100))
        count += 1
        state.billings.unshift({
          id: `bil-${Date.now()}-${count}`,
          billingNo: `RB-${ym}-${String(state.billings.length + count).padStart(3, "0")}`,
          contractId: c.id,
          clientName: c.clientName,
          planName: c.planName,
          billingMonth: state.targetMonth,
          subtotal,
          tax,
          total: subtotal + tax,
          dueDate,
          paymentMethod: c.paymentMethod,
          status: "unpaid",
          dunningStage: c.paymentMethod === "debit" ? "引落予定" : "未催促",
          paidDate: "",
        })
      })
      persistState()
      renderAll()
      showToast(`${state.targetMonth}分の請求データを${count}件一括生成しました`)
    })
  }

  // Tab 3: Alerts & Reconciliation
  function renderAlertsTab() {
    const panel = document.getElementById("tab-alerts")
    const unpaid = state.billings.filter((b) => b.status !== "paid")

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">未収アラート＆入金消込ボード（${unpaid.length}件）</h2>
            <p class="card-subtitle">期日超過の請求を優先表示します。入金確認後はワンクリックで消込完了できます。</p>
          </div>
        </div>

        ${
          unpaid.length === 0
            ? `<div class="empty-state">未収・未入金の請求はありません。</div>`
            : `<div class="item-list">
                ${unpaid
                  .map(
                    (b) => `
                  <div class="item-card ${b.status === "overdue" ? "is-overdue" : ""}">
                    <div class="item-top">
                      <div class="item-title-wrap">
                        <span class="badge ${b.status === "overdue" ? "badge-overdue" : "badge-unpaid"}">${b.status === "overdue" ? "期日超過アラート" : "入金待ち"}</span>
                        <h3 class="item-name">${escapeHtml(b.clientName)}</h3>
                        <span class="mono" style="color:var(--text-muted);">${escapeHtml(b.billingNo)}</span>
                      </div>
                      <div class="item-price">${formatYen(b.total)}</div>
                    </div>
                    <div class="item-meta">
                      <span><strong>対象月：</strong>${escapeHtml(b.billingMonth)}</span>
                      <span><strong>プラン：</strong>${escapeHtml(b.planName)}</span>
                      <span><strong>支払期日：</strong>${escapeHtml(b.dueDate)}</span>
                      <span><strong>回収方法：</strong>${METHOD_LABELS[b.paymentMethod] || "銀行振込"}</span>
                      <span><strong>督促状況：</strong>${escapeHtml(b.dunningStage || "未催促")}</span>
                    </div>
                    <div class="item-actions">
                      <select class="form-select" style="width:auto;min-width:140px;padding:5px 8px;font-size:0.8rem;" data-dunning="${escapeHtml(b.id)}">
                        <option value="未催促" ${b.dunningStage === "未催促" ? "selected" : ""}>未催促</option>
                        <option value="引落予定" ${b.dunningStage === "引落予定" ? "selected" : ""}>引落予定</option>
                        <option value="一次催促済" ${b.dunningStage === "一次催促済" ? "selected" : ""}>一次催促済</option>
                        <option value="再催促済" ${b.dunningStage === "再催促済" ? "selected" : ""}>再催促済</option>
                        <option value="入金確約済" ${b.dunningStage === "入金確約済" ? "selected" : ""}>入金確約済</option>
                      </select>
                      <button type="button" class="btn btn-sm btn-warning" data-copy-alert="${escapeHtml(b.id)}">督促文面コピー</button>
                      <button type="button" class="btn btn-sm btn-success" data-pay-bil="${escapeHtml(b.id)}">入金消込を完了</button>
                    </div>
                  </div>
                `,
                  )
                  .join("")}
              </div>`
        }
      </div>
    `

    panel.querySelectorAll("[data-dunning]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const b = state.billings.find((x) => x.id === sel.dataset.dunning)
        if (!b) return
        b.dunningStage = sel.value
        persistState()
        showToast("督促状況を更新しました")
      })
    })

    panel.querySelectorAll("[data-copy-alert]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const b = state.billings.find((x) => x.id === btn.dataset.copyAlert)
        if (!b) return
        const msg = `${b.clientName} 経理ご担当者様\n\nいつもお世話になっております。\n${b.billingMonth}分のご請求（${b.billingNo} / ${b.planName}：${formatYen(b.total)}・お支払期日 ${b.dueDate}）につきまして、ご入金状況のご確認をお願い申し上げます。`
        copyToClipboard(msg, "督促メール文面をコピーしました")
      })
    })

    panel.querySelectorAll("[data-pay-bil]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const b = state.billings.find((x) => x.id === btn.dataset.payBil)
        if (!b) return
        b.status = "paid"
        b.dunningStage = "消込済"
        b.paidDate = new Date().toISOString().slice(0, 10)
        persistState()
        renderAll()
        showToast(`${b.clientName}（${formatYen(b.total)}）を入金消込しました`)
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
              <h2 class="card-title">CSV出力（UTF-8 BOM付き）</h2>
              <p class="card-subtitle">定期契約一覧・請求消込履歴をExcel対応CSVで出力します。</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-csv-contracts">定期契約CSV出力</button>
            <button type="button" class="btn" id="btn-csv-billings">請求・消込履歴CSV出力</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">JSONバックアップ＆復元</h2>
              <p class="card-subtitle">契約マスタと全請求履歴をまとめてバックアップ・復元できます。</p>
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

    const toCsv = (headers, rows) =>
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(","))
        .join("\r\n")

    document.getElementById("btn-csv-contracts").addEventListener("click", () => {
      const headers = [
        "顧客名",
        "プラン名",
        "請求周期",
        "税抜単価",
        "税率",
        "請求日",
        "支払サイト",
        "回収方法",
        "状態",
        "送付先メール",
      ]
      const rows = state.contracts.map((c) => [
        c.clientName,
        c.planName,
        CYCLE_LABELS[c.cycle] || c.cycle,
        c.unitPrice,
        `${c.taxRate}%`,
        `毎月${c.billingDay}日`,
        c.paymentTerm,
        METHOD_LABELS[c.paymentMethod] || c.paymentMethod,
        c.status === "active" ? "稼働中" : "一時停止",
        c.contactEmail,
      ])
      downloadFile(
        `seikyukanri-contracts-${new Date().toISOString().slice(0, 10)}.csv`,
        toCsv(headers, rows),
        "text/csv;charset=utf-8",
      )
      showToast("定期契約CSVをダウンロードしました")
    })

    document.getElementById("btn-csv-billings").addEventListener("click", () => {
      const headers = [
        "請求番号",
        "請求月",
        "顧客名",
        "プラン名",
        "税抜",
        "消費税",
        "税込合計",
        "支払期日",
        "回収方法",
        "ステータス",
        "督促状況",
        "消込日",
      ]
      const rows = state.billings.map((b) => [
        b.billingNo,
        b.billingMonth,
        b.clientName,
        b.planName,
        b.subtotal,
        b.tax,
        b.total,
        b.dueDate,
        METHOD_LABELS[b.paymentMethod] || b.paymentMethod,
        b.status === "paid" ? "消込済" : b.status === "overdue" ? "期日超過" : "未入金",
        b.dunningStage,
        b.paidDate,
      ])
      downloadFile(
        `seikyukanri-billings-${new Date().toISOString().slice(0, 10)}.csv`,
        toCsv(headers, rows),
        "text/csv;charset=utf-8",
      )
      showToast("請求・消込履歴CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(
        `seikyukanri-robo-backup-${new Date().toISOString().slice(0, 10)}.json`,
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
        if (!parsed || !Array.isArray(parsed.contracts)) {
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
      if (!window.confirm("現在の契約・請求データを初期化し、サンプルデータ（6件）へ戻しますか？"))
        return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータへ初期化しました")
    })
  }

  function openContractModal(id) {
    const existing = id ? state.contracts.find((c) => c.id === id) : null
    const c = existing || {
      clientName: "",
      planName: "",
      cycle: "monthly",
      unitPrice: 50000,
      taxRate: 10,
      billingDay: 25,
      paymentTerm: "翌月末",
      paymentMethod: "bank",
      status: "active",
      contactEmail: "",
    }
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${existing ? "定期契約を編集" : "新規定期契約を追加"}</h3>
          <button type="button" class="modal-close" id="btn-close-modal" aria-label="閉じる">×</button>
        </div>
        <div class="form-group">
          <label class="form-label" for="m-client">顧客企業名 *</label>
          <input type="text" class="form-input" id="m-client" value="${escapeHtml(c.clientName)}" placeholder="例：株式会社中部テック" />
        </div>
        <div class="form-group">
          <label class="form-label" for="m-plan">契約プラン名 *</label>
          <input type="text" class="form-input" id="m-plan" value="${escapeHtml(c.planName)}" placeholder="例：月額サポートプラン" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="m-cycle">請求周期</label>
            <select class="form-select" id="m-cycle">
              <option value="monthly" ${c.cycle === "monthly" ? "selected" : ""}>毎月</option>
              <option value="quarterly" ${c.cycle === "quarterly" ? "selected" : ""}>四半期</option>
              <option value="yearly" ${c.cycle === "yearly" ? "selected" : ""}>年額一括</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-price">税抜金額（円）</label>
            <input type="number" class="form-input" id="m-price" min="0" step="1000" value="${Number(c.unitPrice) || 0}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="m-day">毎月請求日</label>
            <input type="number" class="form-input" id="m-day" min="1" max="28" value="${Number(c.billingDay) || 25}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-method">回収方法</label>
            <select class="form-select" id="m-method">
              <option value="bank" ${c.paymentMethod === "bank" ? "selected" : ""}>銀行振込</option>
              <option value="debit" ${c.paymentMethod === "debit" ? "selected" : ""}>口座振替</option>
              <option value="card" ${c.paymentMethod === "card" ? "selected" : ""}>法人カード</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="m-term">支払サイト</label>
            <input type="text" class="form-input" id="m-term" value="${escapeHtml(c.paymentTerm)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-email">請求書送付先メール</label>
            <input type="email" class="form-input" id="m-email" value="${escapeHtml(c.contactEmail)}" />
          </div>
        </div>
        <div class="btn-row" style="justify-content:flex-end;margin-top:12px;">
          <button type="button" class="btn" id="btn-cancel-modal">キャンセル</button>
          <button type="button" class="btn btn-primary" id="btn-save-modal">保存する</button>
        </div>
      </div>
    `
    const close = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("btn-close-modal").addEventListener("click", close)
    document.getElementById("btn-cancel-modal").addEventListener("click", close)
    root.onclick = (e) => {
      if (e.target === root) close()
    }
    document.getElementById("btn-save-modal").addEventListener("click", () => {
      const clientName = document.getElementById("m-client").value.trim()
      const planName = document.getElementById("m-plan").value.trim()
      if (!clientName || !planName) {
        showToast("顧客企業名と契約プラン名を入力してください")
        return
      }
      const next = {
        id: existing ? existing.id : `ctr-${Date.now()}`,
        clientName,
        planName,
        cycle: document.getElementById("m-cycle").value,
        unitPrice: Math.max(0, Number(document.getElementById("m-price").value) || 0),
        taxRate: 10,
        billingDay: Math.min(28, Math.max(1, Number(document.getElementById("m-day").value) || 25)),
        paymentTerm: document.getElementById("m-term").value.trim() || "翌月末",
        paymentMethod: document.getElementById("m-method").value,
        status: existing ? existing.status : "active",
        contactEmail: document.getElementById("m-email").value.trim(),
      }
      if (existing) {
        const idx = state.contracts.findIndex((x) => x.id === existing.id)
        if (idx >= 0) state.contracts[idx] = next
      } else {
        state.contracts.unshift(next)
      }
      persistState()
      close()
      renderAll()
      showToast(existing ? "契約を更新しました" : "新規定期契約を追加しました")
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
    renderContractsTab()
    renderScheduleTab()
    renderAlertsTab()
    renderDataTab()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  switchTab(state.activeTab || "contracts")
  initFolderHandle()
})()
