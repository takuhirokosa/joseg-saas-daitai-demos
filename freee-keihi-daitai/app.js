;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_freee_keihi_daitai_v1"
  const FS_DB_NAME = "freee-keihi-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "freee-keihi-data.json"

  const ACCOUNTS = ["旅費交通費", "会議費", "接待交際費", "消耗品費", "通信費", "新聞図書費"]

  const INVOICE_TYPES = {
    qualified_10: { label: "適格請求書（10%）", rate: 10, deductionRate: 1.0 },
    qualified_8: { label: "適格請求書（軽減8%）", rate: 8, deductionRate: 1.0 },
    transit_exempt: { label: "公共交通機関特例（3万円未満・10%）", rate: 10, deductionRate: 1.0 },
    non_qualified_80: { label: "免税事業者（80%控除経過措置・10%）", rate: 10, deductionRate: 0.8 },
  }

  const STATUS_META = {
    pending: { label: "承認待ち", badgeClass: "badge-pending" },
    approved: { label: "承認済（振込待ち）", badgeClass: "badge-approved" },
    paid: { label: "振込完了", badgeClass: "badge-paid" },
    returned: { label: "差し戻し", badgeClass: "badge-returned" },
  }

  function createSampleExpenses() {
    return [
      {
        id: "exp-1",
        date: "2026-04-28",
        employee: "佐藤 健太",
        department: "法人営業部",
        entryType: "transit",
        account: "旅費交通費",
        vendor: "JR東海（名古屋⇔東京 新幹線）",
        summary: "クライアント定例訪問（往復・指定席）",
        amount: 22600,
        invoiceType: "transit_exempt",
        regNo: "",
        status: "approved",
        memo: "公共交通機関特例（3万円未満）適用",
      },
      {
        id: "exp-2",
        date: "2026-04-27",
        employee: "田中 美咲",
        department: "マーケティング部",
        entryType: "receipt",
        account: "会議費",
        vendor: "株式会社星乃珈琲店 名駅店",
        summary: "新規提案打ち合わせ・飲食代（3名）",
        amount: 3960,
        invoiceType: "qualified_10",
        regNo: "T4010001098123",
        status: "pending",
        memo: "領収書インボイス番号確認済",
      },
      {
        id: "exp-3",
        date: "2026-04-25",
        employee: "山本 亮",
        department: "システム開発部",
        entryType: "receipt",
        account: "消耗品費",
        vendor: "ビックカメラ名古屋駅西店",
        summary: "検証用USB-Cハブ・HDMIケーブル購入",
        amount: 8800,
        invoiceType: "qualified_10",
        regNo: "T7013301012345",
        status: "approved",
        memo: "社内備品台帳へ登録済",
      },
      {
        id: "exp-4",
        date: "2026-04-24",
        employee: "佐藤 健太",
        department: "法人営業部",
        entryType: "receipt",
        account: "接待交際費",
        vendor: "和食処さかえ庵（個人経営）",
        summary: "取引先役員との会食費（4名）",
        amount: 26400,
        invoiceType: "non_qualified_80",
        regNo: "",
        status: "pending",
        memo: "免税事業者のため経過措置80%控除で処理",
      },
      {
        id: "exp-5",
        date: "2026-04-22",
        employee: "伊藤 直樹",
        department: "管理本部",
        entryType: "receipt",
        account: "会議費",
        vendor: "セブン-イレブン名古屋錦店",
        summary: "社内研修用ペットボトル飲料（軽減税率）",
        amount: 3240,
        invoiceType: "qualified_8",
        regNo: "T6010001055555",
        status: "paid",
        memo: "4月度立替精算にて振込完了",
      },
      {
        id: "exp-6",
        date: "2026-04-20",
        employee: "田中 美咲",
        department: "マーケティング部",
        entryType: "receipt",
        account: "新聞図書費",
        vendor: "ジュンク堂書店 名古屋栄店",
        summary: "BtoBマーケティング・生成AI実務書籍2冊",
        amount: 5280,
        invoiceType: "qualified_10",
        regNo: "T9010001077777",
        status: "returned",
        memo: "領収書の宛名未記載のため再提出依頼中",
      },
    ]
  }

  function createDefaultDraft() {
    return {
      entryType: "receipt",
      date: new Date().toISOString().slice(0, 10),
      employee: "佐藤 健太",
      department: "法人営業部",
      account: "会議費",
      vendor: "",
      summary: "",
      amount: 5500,
      invoiceType: "qualified_10",
      regNo: "T1234567890123",
      memo: "",
      fromStation: "名古屋",
      toStation: "栄",
      oneWayFare: 210,
      isRoundTrip: true,
    }
  }

  function createDefaultState() {
    return {
      activeTab: "expenses",
      expenses: createSampleExpenses(),
      filters: { month: "all", status: "all", query: "" },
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
        draft: { ...base.draft, ...(parsed.draft || {}) },
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : base.expenses,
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
          if (parsed && Array.isArray(parsed.expenses)) {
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

  function calcTaxBreakdown(grossAmount, invoiceType) {
    const gross = Math.max(0, Number(grossAmount) || 0)
    const meta = INVOICE_TYPES[invoiceType] || INVOICE_TYPES.qualified_10
    const tax = Math.floor((gross * meta.rate) / (100 + meta.rate))
    const net = gross - tax
    const deductibleTax = Math.floor(tax * meta.deductionRate)
    return { gross, net, tax, deductibleTax, rate: meta.rate, label: meta.label }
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

  // Tab 1: Expenses List & Monthly Summary
  function renderExpensesTab() {
    const panel = document.getElementById("tab-expenses")
    const totalAmount = state.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0)
    const pendingCount = state.expenses.filter((e) => e.status === "pending").length
    const readyToPay = state.expenses
      .filter((e) => e.status === "approved")
      .reduce((s, e) => s + (Number(e.amount) || 0), 0)
    const qualifiedCount = state.expenses.filter((e) => e.invoiceType !== "non_qualified_80").length
    const qualifiedRate =
      state.expenses.length > 0 ? Math.round((qualifiedCount / state.expenses.length) * 100) : 0

    // Category aggregation
    const catMap = {}
    for (const e of state.expenses) {
      catMap[e.account] = (catMap[e.account] || 0) + (Number(e.amount) || 0)
    }
    const catEntries = Object.entries(catMap).sort((a, b) => b[1] - a[1])
    const maxCat = catEntries.length > 0 ? catEntries[0][1] : 1

    const months = Array.from(
      new Set(state.expenses.map((e) => String(e.date || "").slice(0, 7)).filter(Boolean)),
    )
      .sort()
      .reverse()

    const f = state.filters
    const q = (f.query || "").trim().toLowerCase()
    const filtered = state.expenses.filter((e) => {
      if (f.month !== "all" && !String(e.date || "").startsWith(f.month)) return false
      if (f.status !== "all" && e.status !== f.status) return false
      if (q && !`${e.employee} ${e.vendor} ${e.summary} ${e.account}`.toLowerCase().includes(q))
        return false
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">経費申請 合計（税込）</div>
          <div class="kpi-value primary">${formatYen(totalAmount)}</div>
          <div class="kpi-sub">全${state.expenses.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">承認待ち件数</div>
          <div class="kpi-value warning">${pendingCount}件</div>
          <div class="kpi-sub">経理・上長チェック待ち</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">承認済・振込待ち合計</div>
          <div class="kpi-value accent">${formatYen(readyToPay)}</div>
          <div class="kpi-sub">社員立替精算予定</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">インボイス適格・特例率</div>
          <div class="kpi-value success">${qualifiedRate}%</div>
          <div class="kpi-sub">${qualifiedCount} / ${state.expenses.length}件</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">勘定科目別 集計サマリー</h2>
          </div>
          <button type="button" class="btn btn-primary" id="btn-go-register">＋ 領収書・交通費を登録</button>
        </div>
        <div class="cat-bars">
          ${catEntries
            .map(
              ([cat, val]) => `
            <div class="cat-bar-row">
              <div class="cat-bar-head"><span>${escapeHtml(cat)}</span><span>${formatYen(val)}</span></div>
              <div class="cat-track"><div class="cat-fill" style="width:${Math.max(4, Math.round((val / maxCat) * 100))}%;"></div></div>
            </div>
          `,
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">経費精算一覧</h2>
            <p class="card-subtitle">税込金額から税抜額・消費税額・仕入税額控除額を自動算出して表示します。</p>
          </div>
        </div>

        <div class="filter-bar">
          <input type="search" class="form-input" id="exp-search" placeholder="申請者・支払先・勘定科目・摘要で検索..." value="${escapeHtml(f.query)}" />
          <select class="form-select" id="exp-month">
            <option value="all" ${f.month === "all" ? "selected" : ""}>すべての月</option>
            ${months.map((m) => `<option value="${escapeHtml(m)}" ${f.month === m ? "selected" : ""}>${escapeHtml(m)}</option>`).join("")}
          </select>
          <select class="form-select" id="exp-status">
            <option value="all" ${f.status === "all" ? "selected" : ""}>すべての状態</option>
            <option value="pending" ${f.status === "pending" ? "selected" : ""}>承認待ち</option>
            <option value="approved" ${f.status === "approved" ? "selected" : ""}>承認済（振込待ち）</option>
            <option value="paid" ${f.status === "paid" ? "selected" : ""}>振込完了</option>
            <option value="returned" ${f.status === "returned" ? "selected" : ""}>差し戻し</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">該当する経費データがありません。</div>`
            : `<div class="item-list">
                ${filtered
                  .map((e) => {
                    const st = STATUS_META[e.status] || STATUS_META.pending
                    const tax = calcTaxBreakdown(e.amount, e.invoiceType)
                    return `
                      <div class="exp-card">
                        <div class="exp-top">
                          <div class="exp-title-wrap">
                            <span class="badge badge-cat">${escapeHtml(e.account)}</span>
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                            <h3 class="exp-name">${escapeHtml(e.vendor)}</h3>
                          </div>
                          <div class="exp-amount">${formatYen(e.amount)}</div>
                        </div>
                        <div class="exp-meta">
                          <span><strong>利用日：</strong>${escapeHtml(e.date)}</span>
                          <span><strong>申請者：</strong>${escapeHtml(e.employee)}（${escapeHtml(e.department)}）</span>
                          <span><strong>摘要：</strong>${escapeHtml(e.summary)}</span>
                          <span><strong>区分：</strong>${escapeHtml(tax.label)}</span>
                          <span><strong>税内訳：</strong>税抜 ${formatYen(tax.net)} / 税 ${formatYen(tax.tax)}（控除 ${formatYen(tax.deductibleTax)}）</span>
                        </div>
                        <div class="exp-actions">
                          ${
                            e.status === "pending"
                              ? `<button type="button" class="btn btn-sm btn-primary" data-app-exp="${escapeHtml(e.id)}">承認する</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-sm btn-danger" data-del-exp="${escapeHtml(e.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document
      .getElementById("btn-go-register")
      .addEventListener("click", () => switchTab("register"))
    document.getElementById("exp-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderExpensesTab()
      const inp = document.getElementById("exp-search")
      if (inp) {
        inp.focus()
        inp.setSelectionRange(inp.value.length, inp.value.length)
      }
    })
    document.getElementById("exp-month").addEventListener("change", (e) => {
      state.filters.month = e.target.value
      persistState()
      renderExpensesTab()
    })
    document.getElementById("exp-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderExpensesTab()
    })
    panel.querySelectorAll("[data-app-exp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const exp = state.expenses.find((x) => x.id === btn.dataset.appExp)
        if (!exp) return
        exp.status = "approved"
        persistState()
        renderAll()
        showToast(`${exp.employee}さんの経費（${formatYen(exp.amount)}）を承認しました`)
      })
    })
    panel.querySelectorAll("[data-del-exp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const exp = state.expenses.find((x) => x.id === btn.dataset.delExp)
        if (!exp) return
        if (!window.confirm(`経費「${exp.vendor}（${formatYen(exp.amount)}）」を削除しますか？`))
          return
        state.expenses = state.expenses.filter((x) => x.id !== exp.id)
        persistState()
        renderAll()
        showToast("経費データを削除しました")
      })
    })
  }

  // Tab 2: Register Receipt / Transit
  function renderRegisterTab() {
    const panel = document.getElementById("tab-register")
    const d = state.draft
    const calcAmount =
      d.entryType === "transit"
        ? (Number(d.oneWayFare) || 0) * (d.isRoundTrip ? 2 : 1)
        : Number(d.amount) || 0
    const tax = calcTaxBreakdown(calcAmount, d.invoiceType)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">領収書・交通費の新規登録</h2>
              <p class="card-subtitle">勘定科目とインボイス区分を選ぶと、消費税額と仕入税額控除額を自動計算します。</p>
            </div>
          </div>

          <div class="segment-row">
            <button type="button" class="segment-btn ${d.entryType === "receipt" ? "active" : ""}" data-etype="receipt">🧾 領収書経費</button>
            <button type="button" class="segment-btn ${d.entryType === "transit" ? "active" : ""}" data-etype="transit">🚃 交通費精算</button>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rg-date">利用日</label>
              <input type="date" class="form-input" id="rg-date" value="${escapeHtml(d.date)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rg-account">勘定科目</label>
              <select class="form-select" id="rg-account">
                ${ACCOUNTS.map((a) => `<option value="${escapeHtml(a)}" ${d.account === a ? "selected" : ""}>${escapeHtml(a)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rg-emp">申請者氏名 *</label>
              <input type="text" class="form-input" id="rg-emp" value="${escapeHtml(d.employee)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rg-dept">所属部署</label>
              <input type="text" class="form-input" id="rg-dept" value="${escapeHtml(d.department)}" />
            </div>
          </div>

          ${
            d.entryType === "transit"
              ? `
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="rg-from">乗車駅・出発地 *</label>
                    <input type="text" class="form-input" id="rg-from" value="${escapeHtml(d.fromStation)}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="rg-to">降車駅・到着地 *</label>
                    <input type="text" class="form-input" id="rg-to" value="${escapeHtml(d.toStation)}" />
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="rg-fare">片道運賃（円）</label>
                    <input type="number" class="form-input" id="rg-fare" min="0" step="10" value="${Number(d.oneWayFare) || 0}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="rg-round">片道／往復</label>
                    <select class="form-select" id="rg-round">
                      <option value="round" ${d.isRoundTrip ? "selected" : ""}>往復（×2）</option>
                      <option value="oneway" ${!d.isRoundTrip ? "selected" : ""}>片道（×1）</option>
                    </select>
                  </div>
                </div>
              `
              : `
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="rg-vendor">支払先・店舗名 *</label>
                    <input type="text" class="form-input" id="rg-vendor" value="${escapeHtml(d.vendor)}" placeholder="例：株式会社〇〇珈琲店" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="rg-amount">税込金額（円）*</label>
                    <input type="number" class="form-input" id="rg-amount" min="0" step="10" value="${Number(d.amount) || 0}" />
                  </div>
                </div>
              `
          }

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rg-invtype">インボイス・税率区分</label>
              <select class="form-select" id="rg-invtype">
                ${Object.entries(INVOICE_TYPES)
                  .map(
                    ([k, v]) =>
                      `<option value="${k}" ${d.invoiceType === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="rg-regno">登録番号（T+13桁・任意）</label>
              <input type="text" class="form-input mono" id="rg-regno" value="${escapeHtml(d.regNo)}" placeholder="T1234567890123" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="rg-summary">利用目的・摘要 *</label>
            <input type="text" class="form-input" id="rg-summary" value="${escapeHtml(d.summary)}" placeholder="例：〇〇社との打ち合わせ飲食代（2名）" />
          </div>

          <button type="button" class="btn btn-primary" id="btn-submit-exp">この内容で経費を申請登録する</button>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">消費税・仕入税額控除 自動計算</h2>
              <p class="card-subtitle">インボイス区分に応じた経理仕訳の内訳プレビュー</p>
            </div>
          </div>

          <div class="summary-box" id="rg-tax-box">
            <div class="summary-line"><span>税込精算金額</span><strong>${formatYen(tax.gross)}</strong></div>
            <div class="summary-line"><span>税抜本体額</span><span>${formatYen(tax.net)}</span></div>
            <div class="summary-line"><span>消費税額（${tax.rate}%）</span><span>${formatYen(tax.tax)}</span></div>
            <div class="summary-line summary-total"><span>仕入税額控除額</span><span>${formatYen(tax.deductibleTax)}</span></div>
          </div>
        </div>
      </div>
    `

    const updateTaxBox = () => {
      const amt =
        state.draft.entryType === "transit"
          ? (Number(state.draft.oneWayFare) || 0) * (state.draft.isRoundTrip ? 2 : 1)
          : Number(state.draft.amount) || 0
      const t = calcTaxBreakdown(amt, state.draft.invoiceType)
      const box = document.getElementById("rg-tax-box")
      if (!box) return
      box.innerHTML = `
        <div class="summary-line"><span>税込精算金額</span><strong>${formatYen(t.gross)}</strong></div>
        <div class="summary-line"><span>税抜本体額</span><span>${formatYen(t.net)}</span></div>
        <div class="summary-line"><span>消費税額（${t.rate}%）</span><span>${formatYen(t.tax)}</span></div>
        <div class="summary-line summary-total"><span>仕入税額控除額</span><span>${formatYen(t.deductibleTax)}</span></div>
      `
    }

    panel.querySelectorAll("[data-etype]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.draft.entryType = btn.dataset.etype
        if (state.draft.entryType === "transit") {
          state.draft.account = "旅費交通費"
          state.draft.invoiceType = "transit_exempt"
        }
        persistState()
        renderRegisterTab()
      })
    })

    const bind = (id, key, isNum) => {
      const el = document.getElementById(id)
      if (!el) return
      const fn = () => {
        state.draft[key] = isNum ? Number(el.value) || 0 : el.value
        persistState()
        updateTaxBox()
      }
      el.addEventListener("input", fn)
      el.addEventListener("change", fn)
    }
    bind("rg-date", "date")
    bind("rg-account", "account")
    bind("rg-emp", "employee")
    bind("rg-dept", "department")
    bind("rg-vendor", "vendor")
    bind("rg-amount", "amount", true)
    bind("rg-invtype", "invoiceType")
    bind("rg-regno", "regNo")
    bind("rg-summary", "summary")
    bind("rg-from", "fromStation")
    bind("rg-to", "toStation")
    bind("rg-fare", "oneWayFare", true)

    const roundSel = document.getElementById("rg-round")
    if (roundSel) {
      roundSel.addEventListener("change", () => {
        state.draft.isRoundTrip = roundSel.value === "round"
        persistState()
        updateTaxBox()
      })
    }

    document.getElementById("btn-submit-exp").addEventListener("click", () => {
      const dr = state.draft
      const isTransit = dr.entryType === "transit"
      const vendor = isTransit
        ? `交通機関（${dr.fromStation.trim()} ⇔ ${dr.toStation.trim()}）`
        : dr.vendor.trim()
      const amount = isTransit
        ? (Number(dr.oneWayFare) || 0) * (dr.isRoundTrip ? 2 : 1)
        : Number(dr.amount) || 0

      if (!dr.employee.trim() || !vendor || amount <= 0 || !dr.summary.trim()) {
        showToast("申請者・支払先（区間）・金額・摘要を入力してください")
        return
      }
      state.expenses.unshift({
        id: `exp-${Date.now()}`,
        date: dr.date,
        employee: dr.employee.trim(),
        department: dr.department.trim() || "所属部署",
        entryType: dr.entryType,
        account: dr.account,
        vendor,
        summary: dr.summary.trim(),
        amount,
        invoiceType: dr.invoiceType,
        regNo: dr.regNo.trim(),
        status: "pending",
        memo: isTransit ? (dr.isRoundTrip ? "往復精算" : "片道精算") : "",
      })
      state.draft.vendor = ""
      state.draft.summary = ""
      persistState()
      switchTab("expenses")
      showToast(`経費（${formatYen(amount)}）を申請登録しました`)
    })
  }

  // Tab 3: Approval Workflow & Payout List
  function renderWorkflowTab() {
    const panel = document.getElementById("tab-workflow")
    const pendingList = state.expenses.filter((e) => e.status === "pending")
    const approvedList = state.expenses.filter((e) => e.status === "approved")

    // Group approved by employee for bank transfer summary
    const payoutMap = {}
    for (const e of approvedList) {
      if (!payoutMap[e.employee]) {
        payoutMap[e.employee] = {
          employee: e.employee,
          department: e.department,
          count: 0,
          total: 0,
        }
      }
      payoutMap[e.employee].count += 1
      payoutMap[e.employee].total += Number(e.amount) || 0
    }
    const payouts = Object.values(payoutMap)

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">承認待ちワークフロー（${pendingList.length}件）</h2>
            <p class="card-subtitle">上長・経理担当として承認または差し戻しを実行できます。</p>
          </div>
        </div>
        ${
          pendingList.length === 0
            ? `<div class="empty-state">承認待ちの経費申請はありません。</div>`
            : `<div class="item-list">
                ${pendingList
                  .map((e) => {
                    const tax = calcTaxBreakdown(e.amount, e.invoiceType)
                    return `
                      <div class="exp-card">
                        <div class="exp-top">
                          <div class="exp-title-wrap">
                            <span class="badge badge-cat">${escapeHtml(e.account)}</span>
                            <h3 class="exp-name">${escapeHtml(e.employee)} — ${escapeHtml(e.vendor)}</h3>
                          </div>
                          <div class="exp-amount">${formatYen(e.amount)}</div>
                        </div>
                        <div class="exp-meta">
                          <span><strong>利用日：</strong>${escapeHtml(e.date)}</span>
                          <span><strong>摘要：</strong>${escapeHtml(e.summary)}</span>
                          <span><strong>区分：</strong>${escapeHtml(tax.label)}</span>
                        </div>
                        <div class="exp-actions">
                          <button type="button" class="btn btn-sm btn-primary" data-wf-approve="${escapeHtml(e.id)}">承認して振込対象へ</button>
                          <button type="button" class="btn btn-sm btn-danger" data-wf-return="${escapeHtml(e.id)}">差し戻し</button>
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
            <h2 class="card-title">社員別 振込予定一覧（承認済 ${approvedList.length}件）</h2>
            <p class="card-subtitle">承認済みの立替経費を社員ごとに自動合算します。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" id="btn-export-payout-csv">振込一覧CSV出力</button>
            <button type="button" class="btn btn-sm btn-success" id="btn-mark-all-paid">すべて振込完了にする</button>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>社員氏名</th>
                <th>所属部署</th>
                <th class="num">対象件数</th>
                <th class="num">振込合計金額</th>
              </tr>
            </thead>
            <tbody>
              ${
                payouts.length === 0
                  ? `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">振込待ちの承認済みデータはありません</td></tr>`
                  : payouts
                      .map(
                        (p) => `
                      <tr>
                        <td><strong>${escapeHtml(p.employee)}</strong></td>
                        <td>${escapeHtml(p.department)}</td>
                        <td class="num">${p.count}件</td>
                        <td class="num"><strong>${formatYen(p.total)}</strong></td>
                      </tr>
                    `,
                      )
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>
    `

    panel.querySelectorAll("[data-wf-approve]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const exp = state.expenses.find((x) => x.id === btn.dataset.wfApprove)
        if (!exp) return
        exp.status = "approved"
        persistState()
        renderAll()
        showToast("承認して振込一覧へ追加しました")
      })
    })
    panel.querySelectorAll("[data-wf-return]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const exp = state.expenses.find((x) => x.id === btn.dataset.wfReturn)
        if (!exp) return
        exp.status = "returned"
        persistState()
        renderAll()
        showToast("申請を差し戻しました")
      })
    })

    document.getElementById("btn-mark-all-paid").addEventListener("click", () => {
      if (approvedList.length === 0) return showToast("振込待ちデータがありません")
      approvedList.forEach((e) => {
        e.status = "paid"
      })
      persistState()
      renderAll()
      showToast(`${approvedList.length}件を振込完了にしました`)
    })

    document.getElementById("btn-export-payout-csv").addEventListener("click", () => {
      if (payouts.length === 0) return showToast("出力対象の振込データがありません")
      const headers = ["社員氏名", "所属部署", "件数", "振込合計金額"]
      const rows = payouts.map((p) => [p.employee, p.department, p.count, p.total])
      const csv =
        "\uFEFF" +
        [headers, ...rows]
          .map((r) => r.map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile(
        `keihi-payout-${new Date().toISOString().slice(0, 10)}.csv`,
        csv,
        "text/csv;charset=utf-8",
      )
      showToast("振込一覧CSVをダウンロードしました")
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
              <h2 class="card-title">経費仕訳CSV出力（UTF-8 BOM付き）</h2>
              <p class="card-subtitle">会計ソフト取込やExcel集計に使える全経費CSVを出力します。</p>
            </div>
          </div>
          <button type="button" class="btn btn-primary" id="btn-export-csv">経費精算CSVをダウンロード</button>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">JSONバックアップ＆復元</h2>
              <p class="card-subtitle">全経費データをJSON形式でバックアップ・復元できます。</p>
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

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "利用日",
        "申請者",
        "部署",
        "勘定科目",
        "支払先",
        "摘要",
        "税込金額",
        "税抜金額",
        "消費税額",
        "仕入税額控除額",
        "インボイス区分",
        "登録番号",
        "ステータス",
      ]
      const rows = state.expenses.map((e) => {
        const t = calcTaxBreakdown(e.amount, e.invoiceType)
        return [
          e.date,
          e.employee,
          e.department,
          e.account,
          e.vendor,
          e.summary,
          t.gross,
          t.net,
          t.tax,
          t.deductibleTax,
          t.label,
          e.regNo || "",
          (STATUS_META[e.status] || STATUS_META.pending).label,
        ]
      })
      const csv =
        "\uFEFF" +
        [headers, ...rows]
          .map((r) => r.map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile(
        `freee-keihi-${new Date().toISOString().slice(0, 10)}.csv`,
        csv,
        "text/csv;charset=utf-8",
      )
      showToast("経費精算CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(
        `freee-keihi-backup-${new Date().toISOString().slice(0, 10)}.json`,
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
        if (!parsed || !Array.isArray(parsed.expenses)) {
          showToast("有効なバックアップJSONではありません")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONから経費データを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました")
      }
      e.target.value = ""
    })

    document.getElementById("btn-data-folder").addEventListener("click", connectFolder)
    document.getElementById("btn-reset-sample").addEventListener("click", () => {
      if (!window.confirm("現在の経費データを初期化し、サンプルデータ（6件）へ戻しますか？")) return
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
    renderExpensesTab()
    renderRegisterTab()
    renderWorkflowTab()
    renderDataTab()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  switchTab(state.activeTab || "expenses")
  initFolderHandle()
})()
