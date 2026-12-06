;(() => {
  "use strict"

  const STORAGE_KEY = "mf_keihi_daitai_v1"
  const IDB_NAME = "mf_keihi_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const AUTO_SAVE_FILE = "mf-keihi-daitai-data.json"

  const STATUSES = ["承認待ち", "承認済", "精算済", "差戻し"]

  const DEFAULT_ACCOUNTS = [
    "旅費交通費",
    "会議費",
    "接待交際費",
    "消耗品費",
    "通信費",
    "外注費",
    "荷造運賃",
    "広告宣伝費",
    "新聞図書費",
    "雑費",
  ]

  const DEFAULT_PAYMENT_RULES = [
    { name: "従業員立替（現金）", creditAccount: "未払金" },
    { name: "法人クレジットカード", creditAccount: "未払金（法人カード）" },
    { name: "個人カード立替", creditAccount: "未払金" },
    { name: "小口現金", creditAccount: "小口現金" },
    { name: "普通預金振込", creditAccount: "普通預金" },
  ]

  const DEFAULT_APPLICANTS = ["佐藤 健太", "鈴木 彩香", "田中 裕樹", "山本 梨花"]
  const DEFAULT_DEPARTMENTS = ["営業部", "開発部", "管理部", "マーケティング部"]

  function createSampleExpenses() {
    return [
      {
        id: "exp-1001",
        date: "2026-04-03",
        applicant: "佐藤 健太",
        department: "営業部",
        vendor: "JR東海（スマートEX）",
        invoiceNo: "T9180001018695",
        receiptNo: "REC-202604-001",
        account: "旅費交通費",
        taxCategory: "課税仕入 10%",
        amount: 22600,
        paymentMethod: "法人クレジットカード",
        summary: "名古屋本社⇔東京支店 出張往復新幹線（株式会社あおば商事 商談）",
        receiptMemo: "EX領収書PDFを4月分フォルダへ格納済。往路のぞみ12号・復路のぞみ45号。",
        status: "承認済",
        createdAt: "2026-04-03T18:10:00+09:00",
      },
      {
        id: "exp-1002",
        date: "2026-04-05",
        applicant: "鈴木 彩香",
        department: "マーケティング部",
        vendor: "珈琲館 銀座並木通り店",
        invoiceNo: "T4010401071234",
        receiptNo: "REC-202604-002",
        account: "会議費",
        taxCategory: "課税仕入 10%",
        amount: 3480,
        paymentMethod: "従業員立替（現金）",
        summary: "LP刷新プロジェクト打ち合わせ飲食代（4名）",
        receiptMemo: "先方：合同会社みなとデザイン2名、自社2名。1人あたり870円。",
        status: "承認待ち",
        createdAt: "2026-04-05T15:30:00+09:00",
      },
      {
        id: "exp-1003",
        date: "2026-04-07",
        applicant: "田中 裕樹",
        department: "開発部",
        vendor: "ヨドバシカメラ マルチメディア名古屋松坂屋店",
        invoiceNo: "T7011101021234",
        receiptNo: "REC-202604-003",
        account: "消耗品費",
        taxCategory: "課税仕入 10%",
        amount: 8980,
        paymentMethod: "法人クレジットカード",
        summary: "会議室用 USB-Cマルチハブ＆HDMIケーブル購入",
        receiptMemo: "レシート原本を管理部トレー提出済。備品台帳へ記載不要（1万円未満）。",
        status: "精算済",
        createdAt: "2026-04-07T11:20:00+09:00",
      },
      {
        id: "exp-1004",
        date: "2026-04-09",
        applicant: "山本 梨花",
        department: "管理部",
        vendor: "セブン-イレブン 名駅桜通店",
        invoiceNo: "T3010001008844",
        receiptNo: "REC-202604-004",
        account: "会議費",
        taxCategory: "課税仕入 8%（軽減）",
        amount: 2160,
        paymentMethod: "小口現金",
        summary: "来客用ペットボトル緑茶12本・個包装菓子",
        receiptMemo: "軽減税率8%対象品のみ。レシート印字鮮明。",
        status: "承認待ち",
        createdAt: "2026-04-09T10:05:00+09:00",
      },
      {
        id: "exp-1005",
        date: "2026-04-11",
        applicant: "鈴木 彩香",
        department: "マーケティング部",
        vendor: "個人デザイナー 高橋スタジオ（免税事業者）",
        invoiceNo: "",
        receiptNo: "REC-202604-005",
        account: "外注費",
        taxCategory: "課税仕入 10%",
        amount: 33000,
        paymentMethod: "普通預金振込",
        summary: "春キャンペーン用バナー3点制作費",
        receiptMemo:
          "インボイス未登録（免税事業者）のため経過措置80%控除の確認要。請求書PDF添付要。",
        status: "差戻し",
        createdAt: "2026-04-11T16:40:00+09:00",
      },
      {
        id: "exp-1006",
        date: "2026-04-14",
        applicant: "佐藤 健太",
        department: "営業部",
        vendor: "ヤマト運輸 名古屋名駅営業所",
        invoiceNo: "T1010001092605",
        receiptNo: "REC-202604-006",
        account: "荷造運賃",
        taxCategory: "課税仕入 10%",
        amount: 4620,
        paymentMethod: "個人カード立替",
        summary: "展示会パンフレット・ノベルティ2箱発送費（大阪会場宛）",
        receiptMemo: "着払い不可のため個人カード立替。送り状控えNo.4412-9018-3321。",
        status: "承認済",
        createdAt: "2026-04-14T14:15:00+09:00",
      },
    ]
  }

  function createDefaultState() {
    return {
      version: 1,
      expenses: createSampleExpenses(),
      accounts: [...DEFAULT_ACCOUNTS],
      paymentRules: DEFAULT_PAYMENT_RULES.map((r) => ({ ...r })),
      applicants: [...DEFAULT_APPLICANTS],
      departments: [...DEFAULT_DEPARTMENTS],
    }
  }

  let state = createDefaultState()
  let activeTab = "list"
  let selectedStatusChip = ""
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let toastTimer = null

  // Helpers
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    const n = Number(amount) || 0
    return "¥" + n.toLocaleString("ja-JP")
  }

  function isValidInvoiceNo(val) {
    return /^T\d{13}$/.test((val || "").trim().toUpperCase())
  }

  function calcTaxBreakdown(amount, taxCategory) {
    const gross = Math.max(0, Math.round(Number(amount) || 0))
    if (taxCategory.includes("10%")) {
      const tax = Math.floor((gross * 10) / 110)
      return { gross, tax, net: gross - tax }
    }
    if (taxCategory.includes("8%")) {
      const tax = Math.floor((gross * 8) / 108)
      return { gross, tax, net: gross - tax }
    }
    return { gross, tax: 0, net: gross }
  }

  function getCreditAccount(paymentMethod) {
    const rule = state.paymentRules.find((r) => r.name === paymentMethod)
    return rule ? rule.creditAccount : "未払金"
  }

  function getStatusBadgeClass(status) {
    if (status === "承認待ち") return "badge-pending"
    if (status === "承認済") return "badge-approved"
    if (status === "精算済") return "badge-settled"
    return "badge-rejected"
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2800)
  }

  // IndexedDB for File System Access API Handle
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearHandleFromIdb() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  function serializeState() {
    return JSON.stringify(
      {
        app: "mf-keihi-daitai",
        savedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2,
    )
  }

  async function writeStateToFolder(showSuccessToast = false) {
    if (!dirHandle || !folderConnected) return false
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        folderConnected = false
        folderNeedsReconnect = true
        updateStorageBar()
        return false
      }
      const fileHandle = await dirHandle.getFileHandle(AUTO_SAVE_FILE, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(serializeState())
      await writable.close()
      if (showSuccessToast) {
        showToast(`フォルダ「${dirHandle.name}」に保存しました`)
      }
      updateStorageBar()
      return true
    } catch {
      folderConnected = false
      folderNeedsReconnect = true
      updateStorageBar()
      return false
    }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, serializeState())
    } catch {
      // ignore quota errors
    }
    if (folderConnected && dirHandle) {
      writeStateToFolder(false)
    }
  }

  function normalizeLoadedData(parsed) {
    const raw = parsed && parsed.data ? parsed.data : parsed
    if (!raw || !Array.isArray(raw.expenses)) return null
    return {
      version: 1,
      expenses: raw.expenses.map((e, i) => ({
        id: e.id || `exp-${Date.now()}-${i}`,
        date: e.date || new Date().toISOString().slice(0, 10),
        applicant: e.applicant || DEFAULT_APPLICANTS[0],
        department: e.department || DEFAULT_DEPARTMENTS[0],
        vendor: e.vendor || "名称未設定",
        invoiceNo: (e.invoiceNo || "").trim().toUpperCase(),
        receiptNo: e.receiptNo || "",
        account: e.account || DEFAULT_ACCOUNTS[0],
        taxCategory: e.taxCategory || "課税仕入 10%",
        amount: Math.max(0, Math.round(Number(e.amount) || 0)),
        paymentMethod: e.paymentMethod || DEFAULT_PAYMENT_RULES[0].name,
        summary: e.summary || "",
        receiptMemo: e.receiptMemo || "",
        status: STATUSES.includes(e.status) ? e.status : "承認待ち",
        createdAt: e.createdAt || new Date().toISOString(),
      })),
      accounts:
        Array.isArray(raw.accounts) && raw.accounts.length > 0
          ? raw.accounts
          : [...DEFAULT_ACCOUNTS],
      paymentRules:
        Array.isArray(raw.paymentRules) && raw.paymentRules.length > 0
          ? raw.paymentRules
          : DEFAULT_PAYMENT_RULES.map((r) => ({ ...r })),
      applicants:
        Array.isArray(raw.applicants) && raw.applicants.length > 0
          ? raw.applicants
          : [...DEFAULT_APPLICANTS],
      departments:
        Array.isArray(raw.departments) && raw.departments.length > 0
          ? raw.departments
          : [...DEFAULT_DEPARTMENTS],
    }
  }

  function loadStateFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      const normalized = normalizeLoadedData(parsed)
      if (normalized) state = normalized
    } catch {
      // keep defaults
    }
  }

  async function initFolderConnection() {
    if (!("showDirectoryPicker" in window)) {
      updateStorageBar()
      return
    }
    const saved = await loadHandleFromIdb()
    if (!saved) {
      updateStorageBar()
      return
    }
    dirHandle = saved
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
      folderNeedsReconnect = true
    }
    updateStorageBar()
  }

  async function connectFolder() {
    if (!("showDirectoryPicker" in window)) {
      showToast("お使いのブラウザはPCフォルダ自動保存に未対応です（PC版Chrome / Edge推奨）")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToIdb(dirHandle)
      await writeStateToFolder(true)
      updateStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続に失敗しました")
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
        await writeStateToFolder(true)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください")
    }
    updateStorageBar()
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await clearHandleFromIdb()
    updateStorageBar()
    showToast("PCフォルダ連携を解除しました（localStorage自動保存は継続）")
  }

  function updateStorageBar() {
    const bar = document.getElementById("storageBar")
    const statusText = document.getElementById("storageStatusText")
    const dataStatus = document.getElementById("dataFolderStatus")
    const barConnect = document.getElementById("barConnectFolderBtn")
    const barReconnect = document.getElementById("barReconnectFolderBtn")
    const barSaveNow = document.getElementById("barSaveNowBtn")
    const dataConnect = document.getElementById("dataConnectFolderBtn")
    const dataReconnect = document.getElementById("dataReconnectFolderBtn")
    const dataSaveNow = document.getElementById("dataSaveNowBtn")
    const dataDisconnect = document.getElementById("dataDisconnectFolderBtn")

    bar.classList.remove("is-folder", "is-warning")

    if (folderConnected && dirHandle) {
      bar.classList.add("is-folder")
      const msg = `保存先：PCフォルダ「${dirHandle.name}」＋ localStorage に自動保存中`
      statusText.textContent = msg
      dataStatus.textContent = `${msg}（ファイル名：${AUTO_SAVE_FILE}）`
      barConnect.textContent = "フォルダ変更"
      barReconnect.classList.add("hidden")
      barSaveNow.classList.remove("hidden")
      dataConnect.textContent = "フォルダを変更"
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (folderNeedsReconnect && dirHandle) {
      bar.classList.add("is-warning")
      const msg = `保存先：localStorage（PCフォルダ「${dirHandle.name}」は再接続待ち）`
      statusText.textContent = msg
      dataStatus.textContent = msg
      barConnect.textContent = "別フォルダを選択"
      barReconnect.classList.remove("hidden")
      barSaveNow.classList.add("hidden")
      dataConnect.textContent = "別フォルダを選択"
      dataReconnect.classList.remove("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else {
      const msg = "保存先：ブラウザ内（localStorage）に自動保存中"
      statusText.textContent = msg
      dataStatus.textContent =
        "showDirectoryPicker" in window
          ? "現在の保存先：ブラウザ内（localStorage）のみ。PCフォルダを選ぶと自動バックアップされます。"
          : "現在の保存先：ブラウザ内（localStorage）のみ（このブラウザはPCフォルダ自動保存未対応のためJSON書き出しをご利用ください）。"
      barConnect.textContent = "PCフォルダ自動保存を選択"
      barReconnect.classList.add("hidden")
      barSaveNow.classList.add("hidden")
      dataConnect.textContent = "保存フォルダを選択"
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  // Tab Switching
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Filtering
  function getFilteredExpenses() {
    const q = (document.getElementById("filterSearch").value || "").trim().toLowerCase()
    const month = document.getElementById("filterMonth").value
    const account = document.getElementById("filterAccount").value
    const payment = document.getElementById("filterPayment").value
    const invoice = document.getElementById("filterInvoice").value
    const sort = document.getElementById("filterSort").value

    const list = state.expenses.filter((item) => {
      if (selectedStatusChip && item.status !== selectedStatusChip) return false
      if (month && !(item.date || "").startsWith(month)) return false
      if (account && item.account !== account) return false
      if (payment && item.paymentMethod !== payment) return false
      if (invoice === "registered" && !isValidInvoiceNo(item.invoiceNo)) return false
      if (invoice === "missing" && isValidInvoiceNo(item.invoiceNo)) return false
      if (q) {
        const hay = [
          item.vendor,
          item.summary,
          item.receiptMemo,
          item.applicant,
          item.department,
          item.account,
          item.invoiceNo,
          item.receiptNo,
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    list.sort((a, b) => {
      if (sort === "dateAsc") return (a.date || "").localeCompare(b.date || "")
      if (sort === "amountDesc") return (b.amount || 0) - (a.amount || 0)
      if (sort === "amountAsc") return (a.amount || 0) - (b.amount || 0)
      return (b.date || "").localeCompare(a.date || "")
    })

    return list
  }

  // Populate Select Options
  function populateSelects() {
    const months = Array.from(
      new Set(state.expenses.map((e) => (e.date || "").slice(0, 7)).filter(Boolean)),
    ).sort((a, b) => b.localeCompare(a))

    const filterMonth = document.getElementById("filterMonth")
    const prevMonth = filterMonth.value
    filterMonth.innerHTML =
      `<option value="">すべての月</option>` +
      months.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("")
    if (months.includes(prevMonth)) filterMonth.value = prevMonth

    const filterAccount = document.getElementById("filterAccount")
    const prevAccount = filterAccount.value
    filterAccount.innerHTML =
      `<option value="">すべての科目</option>` +
      state.accounts
        .map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`)
        .join("")
    if (state.accounts.includes(prevAccount)) filterAccount.value = prevAccount

    const filterPayment = document.getElementById("filterPayment")
    const prevPayment = filterPayment.value
    filterPayment.innerHTML =
      `<option value="">すべて</option>` +
      state.paymentRules
        .map((r) => `<option value="${escapeHtml(r.name)}">${escapeHtml(r.name)}</option>`)
        .join("")
    if (state.paymentRules.some((r) => r.name === prevPayment)) filterPayment.value = prevPayment

    const inputApplicant = document.getElementById("inputApplicant")
    const prevApplicant = inputApplicant.value
    inputApplicant.innerHTML = state.applicants
      .map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`)
      .join("")
    if (state.applicants.includes(prevApplicant)) inputApplicant.value = prevApplicant

    const inputDepartment = document.getElementById("inputDepartment")
    const prevDept = inputDepartment.value
    inputDepartment.innerHTML = state.departments
      .map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`)
      .join("")
    if (state.departments.includes(prevDept)) inputDepartment.value = prevDept

    const inputStatus = document.getElementById("inputStatus")
    const prevStatus = inputStatus.value
    inputStatus.innerHTML = STATUSES.map(
      (s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`,
    ).join("")
    if (STATUSES.includes(prevStatus)) inputStatus.value = prevStatus

    const inputAccount = document.getElementById("inputAccount")
    const prevInAcc = inputAccount.value
    inputAccount.innerHTML = state.accounts
      .map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`)
      .join("")
    if (state.accounts.includes(prevInAcc)) inputAccount.value = prevInAcc

    const inputPaymentMethod = document.getElementById("inputPaymentMethod")
    const prevInPay = inputPaymentMethod.value
    inputPaymentMethod.innerHTML = state.paymentRules
      .map(
        (r) =>
          `<option value="${escapeHtml(r.name)}">${escapeHtml(r.name)}（貸方：${escapeHtml(r.creditAccount)}）</option>`,
      )
      .join("")
    if (state.paymentRules.some((r) => r.name === prevInPay)) inputPaymentMethod.value = prevInPay
  }

  function renderStatusChips() {
    const container = document.getElementById("statusChips")
    const counts = { "": state.expenses.length }
    STATUSES.forEach((s) => {
      counts[s] = state.expenses.filter((e) => e.status === s).length
    })
    const items = [
      { key: "", label: `すべて (${counts[""]})` },
      ...STATUSES.map((s) => ({ key: s, label: `${s} (${counts[s]})` })),
    ]
    container.innerHTML = items
      .map(
        (it) =>
          `<button type="button" class="chip ${selectedStatusChip === it.key ? "active" : ""}" data-status="${escapeHtml(it.key)}">${escapeHtml(it.label)}</button>`,
      )
      .join("")
  }

  function renderList() {
    const filtered = getFilteredExpenses()

    // KPIs
    const totalAmount = filtered.reduce((sum, e) => sum + e.amount, 0)
    const pendingList = filtered.filter((e) => e.status === "承認待ち")
    const pendingAmount = pendingList.reduce((sum, e) => sum + e.amount, 0)
    const approvedList = filtered.filter((e) => e.status === "承認済" || e.status === "精算済")
    const approvedAmount = approvedList.reduce((sum, e) => sum + e.amount, 0)
    const invoiceMissing = filtered.filter((e) => !isValidInvoiceNo(e.invoiceNo))

    document.getElementById("kpiTotalCount").textContent = `${filtered.length}件`
    document.getElementById("kpiTotalAmountSub").textContent = `合計 ${formatYen(totalAmount)}`
    document.getElementById("kpiPendingCount").textContent = `${pendingList.length}件`
    document.getElementById("kpiPendingAmountSub").textContent =
      `承認待ち合計 ${formatYen(pendingAmount)}`
    document.getElementById("kpiApprovedAmount").textContent = formatYen(approvedAmount)
    document.getElementById("kpiApprovedCountSub").textContent = `対象 ${approvedList.length}件`
    document.getElementById("kpiInvoiceAlertCount").textContent = `${invoiceMissing.length}件`
    document.getElementById("kpiInvoiceAlertSub").textContent =
      invoiceMissing.length > 0 ? "免税・番号未入力あり" : "すべてT番号入力済"

    document.getElementById("listCountText").textContent =
      `${filtered.length}件表示 / 全${state.expenses.length}件`

    const tbody = document.getElementById("expenseTableBody")
    const mobile = document.getElementById("expenseMobileCards")
    const empty = document.getElementById("expenseEmptyState")

    if (filtered.length === 0) {
      tbody.innerHTML = ""
      mobile.innerHTML = ""
      empty.classList.remove("hidden")
    } else {
      empty.classList.add("hidden")

      tbody.innerHTML = filtered
        .map((e) => {
          const credit = getCreditAccount(e.paymentMethod)
          const invOk = isValidInvoiceNo(e.invoiceNo)
          const invBadge = invOk
            ? `<span class="badge badge-invoice-ok">適格 ${escapeHtml(e.invoiceNo)}</span>`
            : `<span class="badge badge-invoice-none">インボイス未登録/要確認</span>`

          const quickAction =
            e.status === "承認待ち"
              ? `<button type="button" class="btn btn-xs btn-accent" data-action="approve" data-id="${escapeHtml(e.id)}">承認</button>`
              : e.status === "承認済"
                ? `<button type="button" class="btn btn-xs btn-success" data-action="settle" data-id="${escapeHtml(e.id)}">精算済へ</button>`
                : ""

          return `
            <tr>
              <td>
                <div class="cell-main">${escapeHtml(e.date)}</div>
                <div class="cell-sub">${escapeHtml(e.applicant)}（${escapeHtml(e.department)}）</div>
              </td>
              <td>
                <div class="cell-main">${escapeHtml(e.vendor)}</div>
                <div class="cell-sub">${escapeHtml(e.summary)}</div>
                <div class="cell-sub">${invBadge} ${e.receiptNo ? `<span>証憑: ${escapeHtml(e.receiptNo)}</span>` : ""}</div>
                ${e.receiptMemo ? `<div class="cell-sub">📝 ${escapeHtml(e.receiptMemo)}</div>` : ""}
              </td>
              <td>
                <div class="cell-main">${escapeHtml(e.account)}</div>
                <div class="cell-sub">${escapeHtml(e.taxCategory)}</div>
              </td>
              <td class="num">
                <div class="cell-main">${formatYen(e.amount)}</div>
                <div class="cell-sub">税 ${formatYen(calcTaxBreakdown(e.amount, e.taxCategory).tax)}</div>
              </td>
              <td>
                <div class="cell-main">${escapeHtml(e.paymentMethod)}</div>
                <div class="cell-sub">貸方：${escapeHtml(credit)}</div>
              </td>
              <td>
                <span class="badge ${getStatusBadgeClass(e.status)}">${escapeHtml(e.status)}</span>
              </td>
              <td>
                <div class="btn-row">
                  ${quickAction}
                  <button type="button" class="btn btn-xs" data-action="edit" data-id="${escapeHtml(e.id)}">編集</button>
                  <button type="button" class="btn btn-xs" data-action="duplicate" data-id="${escapeHtml(e.id)}">複製</button>
                  <button type="button" class="btn btn-xs btn-danger" data-action="delete" data-id="${escapeHtml(e.id)}">削除</button>
                </div>
              </td>
            </tr>
          `
        })
        .join("")

      mobile.innerHTML = filtered
        .map((e) => {
          const credit = getCreditAccount(e.paymentMethod)
          const invOk = isValidInvoiceNo(e.invoiceNo)
          const invBadge = invOk
            ? `<span class="badge badge-invoice-ok">適格 ${escapeHtml(e.invoiceNo)}</span>`
            : `<span class="badge badge-invoice-none">インボイス要確認</span>`

          const quickAction =
            e.status === "承認待ち"
              ? `<button type="button" class="btn btn-xs btn-accent" data-action="approve" data-id="${escapeHtml(e.id)}">承認</button>`
              : e.status === "承認済"
                ? `<button type="button" class="btn btn-xs btn-success" data-action="settle" data-id="${escapeHtml(e.id)}">精算済へ</button>`
                : ""

          return `
            <article class="expense-card">
              <div class="expense-card-top">
                <div>
                  <span class="badge ${getStatusBadgeClass(e.status)}">${escapeHtml(e.status)}</span>
                  ${invBadge}
                </div>
                <div class="expense-card-amount">${formatYen(e.amount)}</div>
              </div>
              <div class="cell-main">${escapeHtml(e.vendor)}</div>
              <div class="cell-sub">${escapeHtml(e.summary)}</div>
              ${e.receiptMemo ? `<div class="cell-sub">📝 ${escapeHtml(e.receiptMemo)}</div>` : ""}
              <div class="expense-card-meta">
                <span>📅 ${escapeHtml(e.date)}</span>
                <span>👤 ${escapeHtml(e.applicant)}</span>
                <span>🏷️ ${escapeHtml(e.account)}（${escapeHtml(e.taxCategory)}）</span>
                <span>💳 ${escapeHtml(e.paymentMethod)} → 貸方:${escapeHtml(credit)}</span>
              </div>
              <div class="btn-row">
                ${quickAction}
                <button type="button" class="btn btn-xs" data-action="edit" data-id="${escapeHtml(e.id)}">編集</button>
                <button type="button" class="btn btn-xs" data-action="duplicate" data-id="${escapeHtml(e.id)}">複製</button>
                <button type="button" class="btn btn-xs btn-danger" data-action="delete" data-id="${escapeHtml(e.id)}">削除</button>
              </div>
            </article>
          `
        })
        .join("")
    }

    // Account summary
    const accMap = new Map()
    filtered.forEach((e) => {
      accMap.set(e.account, (accMap.get(e.account) || 0) + e.amount)
    })
    const summaryGrid = document.getElementById("accountSummaryGrid")
    if (accMap.size === 0) {
      summaryGrid.innerHTML = `<div class="cell-sub">表示中のデータがありません。</div>`
    } else {
      summaryGrid.innerHTML = Array.from(accMap.entries())
        .sort((a, b) => b[1] - a[1])
        .map(
          ([acc, sum]) => `
            <div class="summary-item">
              <span class="summary-name">${escapeHtml(acc)}</span>
              <span class="summary-val">${formatYen(sum)}</span>
            </div>
          `,
        )
        .join("")
    }
  }

  // Form Logic
  function updateFormHelpers() {
    const amount = Number(document.getElementById("inputAmount").value) || 0
    const taxCat = document.getElementById("inputTaxCategory").value
    const invVal = (document.getElementById("inputInvoiceNo").value || "").trim().toUpperCase()
    const account = document.getElementById("inputAccount").value
    const paymentMethod = document.getElementById("inputPaymentMethod").value
    const vendor = (document.getElementById("inputVendor").value || "").trim()
    const summary = (document.getElementById("inputSummary").value || "").trim()
    const date = document.getElementById("inputDate").value || "-"

    const { gross, tax, net } = calcTaxBreakdown(amount, taxCat)
    document.getElementById("taxCalcHint").textContent =
      `内消費税：${formatYen(tax)}（税抜本体：${formatYen(net)}）`

    const invHint = document.getElementById("invoiceCheckHint")
    invHint.classList.remove("is-ok", "is-err")
    if (!invVal) {
      invHint.textContent = "未入力：免税事業者または番号未確認としてマークされます。"
    } else if (isValidInvoiceNo(invVal)) {
      invHint.textContent = "OK：T＋13桁の形式を満たしています（実在確認は国税庁サイト等で実施）。"
      invHint.classList.add("is-ok")
    } else {
      invHint.textContent = "形式エラー：半角T＋数字13桁で入力してください（例：T1010001000001）。"
      invHint.classList.add("is-err")
    }

    const creditAccount = getCreditAccount(paymentMethod)
    const previewBody = document.getElementById("journalPreviewBody")
    previewBody.innerHTML = `
      <div class="journal-box">
        <strong>借方（経費）</strong><br />
        ${escapeHtml(account)} ／ ${escapeHtml(taxCat)}<br />
        金額：<strong>${formatYen(gross)}</strong>（税 ${formatYen(tax)}）
      </div>
      <div class="journal-box">
        <strong>貸方（支払）</strong><br />
        ${escapeHtml(creditAccount)}（${escapeHtml(paymentMethod)}）<br />
        取引日：${escapeHtml(date)} ／ 摘要：${escapeHtml(vendor ? `${vendor} ${summary}` : summary || "（未入力）")}
      </div>
    `
  }

  function resetForm(switchToNew = false) {
    document.getElementById("editId").value = ""
    document.getElementById("formTitle").textContent = "新規 領収書メモ・経費登録"
    document.getElementById("formSubmitBtn").textContent = "この内容で登録する"
    document.getElementById("inputDate").value = new Date().toISOString().slice(0, 10)
    document.getElementById("inputVendor").value = ""
    document.getElementById("inputInvoiceNo").value = ""
    document.getElementById("inputReceiptNo").value = ""
    document.getElementById("inputAmount").value = ""
    document.getElementById("inputTaxCategory").value = "課税仕入 10%"
    document.getElementById("inputSummary").value = ""
    document.getElementById("inputReceiptMemo").value = ""
    document.getElementById("inputStatus").value = "承認待ち"
    if (state.accounts.length > 0) document.getElementById("inputAccount").value = state.accounts[0]
    if (state.applicants.length > 0)
      document.getElementById("inputApplicant").value = state.applicants[0]
    if (state.departments.length > 0)
      document.getElementById("inputDepartment").value = state.departments[0]
    if (state.paymentRules.length > 0)
      document.getElementById("inputPaymentMethod").value = state.paymentRules[0].name
    updateFormHelpers()
    if (switchToNew) switchTab("form")
  }

  function openEditForm(id) {
    const item = state.expenses.find((e) => e.id === id)
    if (!item) return
    document.getElementById("editId").value = item.id
    document.getElementById("formTitle").textContent = "経費・領収書メモの編集"
    document.getElementById("formSubmitBtn").textContent = "変更を保存する"
    document.getElementById("inputDate").value = item.date
    document.getElementById("inputApplicant").value = item.applicant
    document.getElementById("inputDepartment").value = item.department
    document.getElementById("inputStatus").value = item.status
    document.getElementById("inputVendor").value = item.vendor
    document.getElementById("inputInvoiceNo").value = item.invoiceNo
    document.getElementById("inputReceiptNo").value = item.receiptNo
    document.getElementById("inputAccount").value = item.account
    document.getElementById("inputTaxCategory").value = item.taxCategory
    document.getElementById("inputAmount").value = String(item.amount)
    document.getElementById("inputPaymentMethod").value = item.paymentMethod
    document.getElementById("inputSummary").value = item.summary
    document.getElementById("inputReceiptMemo").value = item.receiptMemo
    updateFormHelpers()
    switchTab("form")
  }

  function handleFormSubmit(ev) {
    ev.preventDefault()
    const date = document.getElementById("inputDate").value
    const vendor = document.getElementById("inputVendor").value.trim()
    const summary = document.getElementById("inputSummary").value.trim()
    const amount = Math.round(Number(document.getElementById("inputAmount").value) || 0)
    const invoiceNo = document.getElementById("inputInvoiceNo").value.trim().toUpperCase()

    if (!date || !vendor || !summary || amount <= 0) {
      showToast("必須項目（発生日・支払先・金額・摘要）を入力してください")
      return
    }
    if (invoiceNo && !isValidInvoiceNo(invoiceNo)) {
      showToast("インボイス番号は半角T＋数字13桁、または空欄にしてください")
      return
    }

    const editId = document.getElementById("editId").value
    const record = {
      id: editId || `exp-${Date.now()}`,
      date,
      applicant: document.getElementById("inputApplicant").value,
      department: document.getElementById("inputDepartment").value,
      vendor,
      invoiceNo,
      receiptNo: document.getElementById("inputReceiptNo").value.trim(),
      account: document.getElementById("inputAccount").value,
      taxCategory: document.getElementById("inputTaxCategory").value,
      amount,
      paymentMethod: document.getElementById("inputPaymentMethod").value,
      summary,
      receiptMemo: document.getElementById("inputReceiptMemo").value.trim(),
      status: document.getElementById("inputStatus").value,
      createdAt: new Date().toISOString(),
    }

    if (editId) {
      const idx = state.expenses.findIndex((e) => e.id === editId)
      if (idx >= 0) {
        record.createdAt = state.expenses[idx].createdAt
        state.expenses[idx] = record
      }
      showToast("経費データを更新しました")
    } else {
      state.expenses.unshift(record)
      showToast("新しい経費・領収書メモを登録しました")
    }

    persistState()
    renderAll()
    resetForm(false)
    switchTab("list")
  }

  // Settings Rendering
  function renderSettings() {
    document.getElementById("accountList").innerHTML = state.accounts
      .map(
        (acc, idx) => `
        <li class="tag-item">
          <span>${escapeHtml(acc)}</span>
          <button type="button" class="btn btn-xs btn-danger" data-del-type="account" data-idx="${idx}">削除</button>
        </li>
      `,
      )
      .join("")

    document.getElementById("paymentRuleList").innerHTML = state.paymentRules
      .map(
        (r, idx) => `
        <li class="tag-item">
          <span><strong>${escapeHtml(r.name)}</strong> → 貸方：${escapeHtml(r.creditAccount)}</span>
          <button type="button" class="btn btn-xs btn-danger" data-del-type="payment" data-idx="${idx}">削除</button>
        </li>
      `,
      )
      .join("")

    document.getElementById("applicantList").innerHTML = state.applicants
      .map(
        (a, idx) => `
        <li class="tag-item">
          <span>${escapeHtml(a)}</span>
          <button type="button" class="btn btn-xs btn-danger" data-del-type="applicant" data-idx="${idx}">削除</button>
        </li>
      `,
      )
      .join("")

    document.getElementById("deptList").innerHTML = state.departments
      .map(
        (d, idx) => `
        <li class="tag-item">
          <span>${escapeHtml(d)}</span>
          <button type="button" class="btn btn-xs btn-danger" data-del-type="dept" data-idx="${idx}">削除</button>
        </li>
      `,
      )
      .join("")
  }

  // CSV & JSON Export
  function csvCell(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }

  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportJournalCsv(onlyApproved) {
    const rows = onlyApproved
      ? state.expenses.filter((e) => e.status === "承認済" || e.status === "精算済")
      : state.expenses

    if (rows.length === 0) {
      showToast("出力対象の経費データがありません")
      return
    }

    const header = [
      "取引No",
      "取引日",
      "借方勘定科目",
      "借方部門",
      "借方税区分",
      "借方金額(円)",
      "借方税額",
      "貸方勘定科目",
      "貸方税区分",
      "貸方金額(円)",
      "摘要",
      "仕訳メモ",
      "タグ",
      "インボイス登録番号",
    ]

    const lines = [header.map(csvCell).join(",")]
    rows.forEach((e, idx) => {
      const { gross, tax } = calcTaxBreakdown(e.amount, e.taxCategory)
      const credit = getCreditAccount(e.paymentMethod)
      const line = [
        idx + 1,
        (e.date || "").replace(/-/g, "/"),
        e.account,
        e.department,
        e.taxCategory,
        gross,
        tax,
        credit,
        "対象外",
        gross,
        `${e.vendor} ${e.summary}`,
        `${e.receiptNo ? `[${e.receiptNo}] ` : ""}${e.receiptMemo}`,
        `${e.applicant}|${e.status}`,
        e.invoiceNo || "未登録",
      ]
      lines.push(line.map(csvCell).join(","))
    })

    const today = new Date().toISOString().slice(0, 10)
    const suffix = onlyApproved ? "approved" : "all"
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      `mf-keihi-journal-${suffix}-${today}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`会計仕訳CSV（${rows.length}件）を出力しました`)
  }

  function exportDetailCsv() {
    if (state.expenses.length === 0) {
      showToast("出力対象の経費データがありません")
      return
    }
    const header = [
      "発生日",
      "ステータス",
      "申請者",
      "部門",
      "支払先",
      "インボイス登録番号",
      "証憑番号",
      "勘定科目",
      "税区分",
      "税込金額",
      "支払方法",
      "貸方科目",
      "摘要",
      "領収書メモ",
    ]
    const lines = [header.map(csvCell).join(",")]
    state.expenses.forEach((e) => {
      lines.push(
        [
          e.date,
          e.status,
          e.applicant,
          e.department,
          e.vendor,
          e.invoiceNo,
          e.receiptNo,
          e.account,
          e.taxCategory,
          e.amount,
          e.paymentMethod,
          getCreditAccount(e.paymentMethod),
          e.summary,
          e.receiptMemo,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    const today = new Date().toISOString().slice(0, 10)
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      `mf-keihi-receipts-${today}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`領収書メモ一覧CSV（${state.expenses.length}件）を出力しました`)
  }

  function exportJson() {
    const today = new Date().toISOString().slice(0, 10)
    downloadBlob(
      serializeState(),
      `mf-keihi-backup-${today}.json`,
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを書き出しました")
  }

  function handleImportJson(ev) {
    const file = ev.target.files && ev.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        const normalized = normalizeLoadedData(parsed)
        if (!normalized) {
          showToast("このアプリのJSON形式ではありません")
          return
        }
        if (!window.confirm(`JSONから ${normalized.expenses.length} 件のデータを復元しますか？`)) {
          return
        }
        state = normalized
        persistState()
        renderAll()
        showToast("JSONデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました")
      } finally {
        ev.target.value = ""
      }
    }
    reader.readAsText(file)
  }

  function renderAll() {
    populateSelects()
    renderStatusChips()
    renderList()
    renderSettings()
    updateFormHelpers()
  }

  // Event Binding
  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("headerNewBtn").addEventListener("click", () => resetForm(true))

    // Storage actions
    document.getElementById("barConnectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("barReconnectFolderBtn").addEventListener("click", reconnectFolder)
    document
      .getElementById("barSaveNowBtn")
      .addEventListener("click", () => writeStateToFolder(true))
    document.getElementById("dataConnectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
    document
      .getElementById("dataSaveNowBtn")
      .addEventListener("click", () => writeStateToFolder(true))
    document.getElementById("dataDisconnectFolderBtn").addEventListener("click", disconnectFolder)

    // Filters
    ;[
      "filterSearch",
      "filterMonth",
      "filterAccount",
      "filterPayment",
      "filterInvoice",
      "filterSort",
    ].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderList)
      document.getElementById(id).addEventListener("change", renderList)
    })

    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      document.getElementById("filterSearch").value = ""
      document.getElementById("filterMonth").value = ""
      document.getElementById("filterAccount").value = ""
      document.getElementById("filterPayment").value = ""
      document.getElementById("filterInvoice").value = ""
      document.getElementById("filterSort").value = "dateDesc"
      selectedStatusChip = ""
      renderStatusChips()
      renderList()
    })

    document.getElementById("statusChips").addEventListener("click", (ev) => {
      const chip = ev.target.closest(".chip")
      if (!chip) return
      selectedStatusChip = chip.dataset.status || ""
      renderStatusChips()
      renderList()
    })

    // List row actions (delegated)
    const handleListAction = (ev) => {
      const btn = ev.target.closest("button[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      const item = state.expenses.find((e) => e.id === id)
      if (!item) return

      if (action === "approve") {
        item.status = "承認済"
        persistState()
        renderAll()
        showToast("「承認済」に更新しました")
      } else if (action === "settle") {
        item.status = "精算済"
        persistState()
        renderAll()
        showToast("「精算済」に更新しました")
      } else if (action === "edit") {
        openEditForm(id)
      } else if (action === "duplicate") {
        const copy = {
          ...item,
          id: `exp-${Date.now()}`,
          status: "承認待ち",
          createdAt: new Date().toISOString(),
        }
        state.expenses.unshift(copy)
        persistState()
        renderAll()
        showToast("経費データを複製しました")
      } else if (action === "delete") {
        if (!window.confirm(`「${item.vendor}（${formatYen(item.amount)}）」を削除しますか？`)) {
          return
        }
        state.expenses = state.expenses.filter((e) => e.id !== id)
        persistState()
        renderAll()
        showToast("経費データを削除しました")
      }
    }
    document.getElementById("expenseTableBody").addEventListener("click", handleListAction)
    document.getElementById("expenseMobileCards").addEventListener("click", handleListAction)

    // Form
    document.getElementById("expenseForm").addEventListener("submit", handleFormSubmit)
    document.getElementById("formResetBtn").addEventListener("click", () => resetForm(false))
    document.getElementById("formCancelBtn").addEventListener("click", () => switchTab("list"))
    ;[
      "inputDate",
      "inputVendor",
      "inputInvoiceNo",
      "inputAccount",
      "inputTaxCategory",
      "inputAmount",
      "inputPaymentMethod",
      "inputSummary",
    ].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateFormHelpers)
      document.getElementById(id).addEventListener("change", updateFormHelpers)
    })

    // Settings Add
    document.getElementById("addAccountBtn").addEventListener("click", () => {
      const inp = document.getElementById("newAccountInput")
      const val = inp.value.trim()
      if (!val || state.accounts.includes(val)) return
      state.accounts.push(val)
      inp.value = ""
      persistState()
      renderAll()
      showToast(`勘定科目「${val}」を追加しました`)
    })

    document.getElementById("addPaymentBtn").addEventListener("click", () => {
      const nameInp = document.getElementById("newPaymentNameInput")
      const creditInp = document.getElementById("newPaymentCreditInput")
      const name = nameInp.value.trim()
      const creditAccount = creditInp.value.trim() || "未払金"
      if (!name || state.paymentRules.some((r) => r.name === name)) return
      state.paymentRules.push({ name, creditAccount })
      nameInp.value = ""
      creditInp.value = ""
      persistState()
      renderAll()
      showToast(`支払方法「${name}」を追加しました`)
    })

    document.getElementById("addApplicantBtn").addEventListener("click", () => {
      const inp = document.getElementById("newApplicantInput")
      const val = inp.value.trim()
      if (!val || state.applicants.includes(val)) return
      state.applicants.push(val)
      inp.value = ""
      persistState()
      renderAll()
      showToast(`申請者「${val}」を追加しました`)
    })

    document.getElementById("addDeptBtn").addEventListener("click", () => {
      const inp = document.getElementById("newDeptInput")
      const val = inp.value.trim()
      if (!val || state.departments.includes(val)) return
      state.departments.push(val)
      inp.value = ""
      persistState()
      renderAll()
      showToast(`部門「${val}」を追加しました`)
    })

    // Settings Delete
    document.getElementById("panel-settings").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-del-type]")
      if (!btn) return
      const type = btn.dataset.delType
      const idx = Number(btn.dataset.idx)
      if (type === "account" && state.accounts.length > 1) state.accounts.splice(idx, 1)
      else if (type === "payment" && state.paymentRules.length > 1)
        state.paymentRules.splice(idx, 1)
      else if (type === "applicant" && state.applicants.length > 1) state.applicants.splice(idx, 1)
      else if (type === "dept" && state.departments.length > 1) state.departments.splice(idx, 1)
      else {
        showToast("最低1件は残す必要があります")
        return
      }
      persistState()
      renderAll()
      showToast("マスタ項目を削除しました")
    })

    // Exports & Reset
    document
      .getElementById("quickJournalCsvBtn")
      .addEventListener("click", () => exportJournalCsv(true))
    document
      .getElementById("exportApprovedJournalCsvBtn")
      .addEventListener("click", () => exportJournalCsv(true))
    document
      .getElementById("exportAllJournalCsvBtn")
      .addEventListener("click", () => exportJournalCsv(false))
    document.getElementById("exportDetailCsvBtn").addEventListener("click", exportDetailCsv)
    document.getElementById("exportJsonBtn").addEventListener("click", exportJson)
    document.getElementById("importJsonInput").addEventListener("change", handleImportJson)

    document.getElementById("resetSampleBtn").addEventListener("click", () => {
      if (!window.confirm("現在のデータを破棄し、サンプルデータ6件に初期化しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      resetForm(false)
      showToast("サンプルデータ6件に初期化しました")
    })

    document.getElementById("clearAllDataBtn").addEventListener("click", () => {
      if (!window.confirm("経費データをすべて削除して空にしますか？（マスタ設定は維持されます）")) {
        return
      }
      state.expenses = []
      persistState()
      renderAll()
      showToast("経費データをすべて空にしました")
    })
  }

  // Boot
  loadStateFromLocalStorage()
  bindEvents()
  renderAll()
  resetForm(false)
  initFolderConnection()
})()
