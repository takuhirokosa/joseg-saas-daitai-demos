;(() => {
  "use strict"

  const STORAGE_KEY = "bakuraku_seikyusho_daitai_v1"
  const IDB_NAME = "bakuraku_seikyusho_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const DATA_FILENAME = "bakuraku-seikyusho-data.json"

  const supportsFS =
    typeof window !== "undefined" && typeof window.showDirectoryPicker === "function"

  const STATUS_CLASS_MAP = {
    承認待ち: "badge-pending",
    "承認済・支払待ち": "badge-approved",
    支払完了: "badge-paid",
    差戻し: "badge-rejected",
  }

  /* ---------------- Utilities ---------------- */

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatYMD(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function getTodayYMD() {
    return formatYMD(new Date())
  }

  function getMonthEndYMD(offsetMonths) {
    const now = new Date()
    const d = new Date(now.getFullYear(), now.getMonth() + 1 + offsetMonths, 0)
    return formatYMD(d)
  }

  function getRelativeYMD(offsetDays) {
    const d = new Date()
    d.setDate(d.getDate() + offsetDays)
    return formatYMD(d)
  }

  function getCurrentTimeHHMMSS() {
    const now = new Date()
    return `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`
  }

  function yen(n) {
    return `¥${Number(n || 0).toLocaleString("ja-JP")}`
  }

  function isValidInvoiceNo(no) {
    return /^T\d{13}$/.test((no || "").trim())
  }

  function calcTaxBreakdown(amount, taxCategory) {
    const total = Math.max(0, Math.round(Number(amount) || 0))
    if (taxCategory === "課税仕入 8%(軽減)") {
      const tax = Math.floor((total * 8) / 108)
      return { net: total - tax, tax }
    }
    if (taxCategory === "非課税・対象外") {
      return { net: total, tax: 0 }
    }
    const tax = Math.floor((total * 10) / 110)
    return { net: total - tax, tax }
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(showToast._timer)
    showToast._timer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3000)
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement("a")
    const url = URL.createObjectURL(blob)
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  /* ---------------- Seed Data (6 Realistic Japanese Companies) ---------------- */

  function createSeedState() {
    const payThisMonth = getMonthEndYMD(0)
    const payPrevMonth = getMonthEndYMD(-1)
    return {
      version: 1,
      accounts: [
        "外注費",
        "支払手数料",
        "通信費",
        "広告宣伝費",
        "消耗品費",
        "地代家賃",
        "業務委託費",
        "ソフトウェア利用料",
      ],
      departments: ["本社管理", "営業部", "開発・DX推進", "マーケティング"],
      approvers: [
        { id: "ap-1", name: "高田 誠一", role: "代表取締役" },
        { id: "ap-2", name: "高橋 由美", role: "経理・総務部長" },
        { id: "ap-3", name: "中村 健司", role: "開発リーダー" },
      ],
      vendors: [
        {
          id: "vd-1",
          name: "株式会社クラウドクラフト",
          invoiceNo: "T1010401099881",
          defaultAccount: "外注費",
          bankInfo: "みずほ銀行 渋谷支店 普通 1048291",
        },
        {
          id: "vd-2",
          name: "みなと中央税理士法人",
          invoiceNo: "T2011005004412",
          defaultAccount: "支払手数料",
          bankInfo: "三井住友銀行 新橋支店 普通 4501182",
        },
        {
          id: "vd-3",
          name: "デザイン工房 佐藤（個人）",
          invoiceNo: "",
          defaultAccount: "外注費",
          bankInfo: "楽天銀行 第一営業支店 普通 7782310",
        },
        {
          id: "vd-4",
          name: "株式会社サーバーリンクス",
          invoiceNo: "T5010001122334",
          defaultAccount: "通信費",
          bankInfo: "三菱UFJ銀行 丸の内支店 普通 0912345",
        },
        {
          id: "vd-5",
          name: "株式会社オフィスサプライ東京",
          invoiceNo: "T8010401055667",
          defaultAccount: "消耗品費",
          bankInfo: "りそな銀行 神田支店 普通 3341209",
        },
        {
          id: "vd-6",
          name: "合同会社アドパートナーズ",
          invoiceNo: "T3011103077889",
          defaultAccount: "広告宣伝費",
          bankInfo: "GMOあおぞらネット銀行 法人営業部 普通 8821044",
        },
      ],
      bills: [
        {
          id: "bill-1",
          vendor: "株式会社クラウドクラフト",
          invoiceNo: "T1010401099881",
          subject: "コーポレートLP刷新・レスポンシブ実装費",
          accountTitle: "外注費",
          taxCategory: "課税仕入 10%",
          dept: "マーケティング",
          approver: "高田 誠一",
          receiveMethod: "メールPDF",
          receiveDate: getRelativeYMD(-4),
          payDate: payThisMonth,
          amount: 242000,
          status: "承認待ち",
          bankInfo: "みずほ銀行 渋谷支店 普通 1048291",
          memo: "共有ドライブ /受領請求書/202612_クラウドクラフト_242000.pdf 保管済。納品検収待ち",
        },
        {
          id: "bill-2",
          vendor: "みなと中央税理士法人",
          invoiceNo: "T2011005004412",
          subject: "月次税務顧問・記帳チェック料",
          accountTitle: "支払手数料",
          taxCategory: "課税仕入 10%",
          dept: "本社管理",
          approver: "高橋 由美",
          receiveMethod: "メールPDF",
          receiveDate: getRelativeYMD(-6),
          payDate: payThisMonth,
          amount: 55000,
          status: "承認済・支払待ち",
          bankInfo: "三井住友銀行 新橋支店 普通 4501182",
          memo: "毎月定額。当月末の総合振込予定リストへ計上済",
        },
        {
          id: "bill-3",
          vendor: "デザイン工房 佐藤（個人）",
          invoiceNo: "",
          subject: "展示会チラシ・導入事例パンフレット制作費",
          accountTitle: "外注費",
          taxCategory: "課税仕入 10%(80%控除)",
          dept: "営業部",
          approver: "高田 誠一",
          receiveMethod: "回収フォーム",
          receiveDate: getRelativeYMD(-3),
          payDate: payThisMonth,
          amount: 66000,
          status: "承認待ち",
          bankInfo: "楽天銀行 第一営業支店 普通 7782310",
          memo: "免税事業者（T番号なし）。80%経過措置区分で仕訳CSV出力予定",
        },
        {
          id: "bill-4",
          vendor: "株式会社サーバーリンクス",
          invoiceNo: "T5010001122334",
          subject: "業務用クラウドサーバー・保守利用料",
          accountTitle: "通信費",
          taxCategory: "課税仕入 10%",
          dept: "開発・DX推進",
          approver: "中村 健司",
          receiveMethod: "Webダウンロード",
          receiveDate: getRelativeYMD(-5),
          payDate: payThisMonth,
          amount: 38500,
          status: "承認済・支払待ち",
          bankInfo: "三菱UFJ銀行 丸の内支店 普通 0912345",
          memo: "管理画面よりPDF取得・電帳法命名規則でリネーム保存済",
        },
        {
          id: "bill-5",
          vendor: "株式会社オフィスサプライ東京",
          invoiceNo: "T8010401055667",
          subject: "複合機カウンター保守・トナー費",
          accountTitle: "消耗品費",
          taxCategory: "課税仕入 10%",
          dept: "本社管理",
          approver: "高橋 由美",
          receiveMethod: "郵送（スキャン済）",
          receiveDate: getRelativeYMD(-28),
          payDate: payPrevMonth,
          amount: 19800,
          status: "支払完了",
          bankInfo: "りそな銀行 神田支店 普通 3341209",
          memo: "前月末振込完了。原本スキャン＋タイムスタンプ相当履歴保管済",
        },
        {
          id: "bill-6",
          vendor: "合同会社アドパートナーズ",
          invoiceNo: "T3011103077889",
          subject: "検索広告運用代行費（月次レポート込）",
          accountTitle: "広告宣伝費",
          taxCategory: "課税仕入 10%",
          dept: "マーケティング",
          approver: "高田 誠一",
          receiveMethod: "メールPDF",
          receiveDate: getRelativeYMD(-30),
          payDate: payPrevMonth,
          amount: 165000,
          status: "支払完了",
          bankInfo: "GMOあおぞらネット銀行 法人営業部 普通 8821044",
          memo: "前月末振込完了・仕訳CSVを会計ソフトへ取込済",
        },
      ],
    }
  }

  function createEmptyState() {
    const base = createSeedState()
    return {
      version: 1,
      accounts: base.accounts,
      departments: base.departments,
      approvers: base.approvers,
      vendors: [],
      bills: [],
    }
  }

  /* ---------------- State & File System Access ---------------- */

  let state = createSeedState()
  const fsState = {
    dirHandle: null,
    connected: false,
    needsReconnect: false,
    folderName: "",
    lastSavedAt: "",
  }

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        resolve(null)
        return
      }
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveDirHandleToIdb(handle) {
    try {
      const db = await openIdb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors
    }
  }

  async function loadDirHandleFromIdb() {
    try {
      const db = await openIdb()
      if (!db) return null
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

  async function clearDirHandleFromIdb() {
    try {
      const db = await openIdb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore
    }
  }

  function normalizeState(raw) {
    const seed = createSeedState()
    const safe = raw && typeof raw === "object" ? raw : {}
    return {
      version: 1,
      accounts:
        Array.isArray(safe.accounts) && safe.accounts.length > 0
          ? safe.accounts.map((x) => String(x))
          : seed.accounts,
      departments:
        Array.isArray(safe.departments) && safe.departments.length > 0
          ? safe.departments.map((x) => String(x))
          : seed.departments,
      approvers:
        Array.isArray(safe.approvers) && safe.approvers.length > 0
          ? safe.approvers.map((a) => ({
              id: String(a.id || generateId("ap")),
              name: String(a.name || "担当者"),
              role: String(a.role || "承認者"),
            }))
          : seed.approvers,
      vendors: Array.isArray(safe.vendors)
        ? safe.vendors.map((v) => ({
            id: String(v.id || generateId("vd")),
            name: String(v.name || ""),
            invoiceNo: String(v.invoiceNo || ""),
            defaultAccount: String(v.defaultAccount || "外注費"),
            bankInfo: String(v.bankInfo || ""),
          }))
        : [],
      bills: Array.isArray(safe.bills)
        ? safe.bills.map((b) => ({
            id: String(b.id || generateId("bill")),
            vendor: String(b.vendor || ""),
            invoiceNo: String(b.invoiceNo || ""),
            subject: String(b.subject || ""),
            accountTitle: String(b.accountTitle || "外注費"),
            taxCategory: String(b.taxCategory || "課税仕入 10%"),
            dept: String(b.dept || "本社管理"),
            approver: String(b.approver || ""),
            receiveMethod: String(b.receiveMethod || "メールPDF"),
            receiveDate: String(b.receiveDate || getTodayYMD()),
            payDate: String(b.payDate || getTodayYMD()),
            amount: Number.isFinite(Number(b.amount)) ? Math.max(0, Number(b.amount)) : 0,
            status: STATUS_CLASS_MAP[b.status] ? b.status : "承認待ち",
            bankInfo: String(b.bankInfo || ""),
            memo: String(b.memo || ""),
          }))
        : [],
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        state = createSeedState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        return
      }
      state = normalizeState(JSON.parse(raw))
    } catch {
      state = createSeedState()
    }
  }

  async function writeToConnectedFolder() {
    if (!fsState.connected || !fsState.dirHandle) return
    try {
      const fileHandle = await fsState.dirHandle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      fsState.lastSavedAt = getCurrentTimeHHMMSS()
      renderStorageBar()
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
      renderStorageBar()
      showToast("PCフォルダへの自動保存に失敗しました。再接続してください。")
    }
  }

  function saveState(toastMsg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ保存領域（localStorage）への保存に失敗しました。")
    }
    if (fsState.connected && fsState.dirHandle) {
      writeToConnectedFolder()
    } else {
      renderStorageBar()
    }
    if (toastMsg) showToast(toastMsg)
  }

  async function connectFolder() {
    if (!supportsFS) {
      showToast("このブラウザはPCフォルダ自動保存に未対応です（localStorageで保存されます）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsState.dirHandle = handle
      fsState.folderName = handle.name || "選択フォルダ"
      fsState.connected = true
      fsState.needsReconnect = false
      await saveDirHandleToIdb(handle)

      try {
        const existing = await handle.getFileHandle(DATA_FILENAME, { create: false })
        const file = await existing.getFile()
        const parsed = JSON.parse(await file.text())
        if (
          parsed &&
          Array.isArray(parsed.bills) &&
          window.confirm(
            `選択したフォルダに既存の「${DATA_FILENAME}」が見つかりました。フォルダ内のデータを読み込みますか？（キャンセルを押すと現在の画面データで上書き保存します）`,
          )
        ) {
          state = normalizeState(parsed)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
          renderAll()
        }
      } catch {
        // File does not exist yet
      }

      await writeToConnectedFolder()
      renderStorageBar()
      showToast(`PCフォルダ「${fsState.folderName}」へ自動保存を連携しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携を完了できませんでした。")
    }
  }

  async function reconnectFolder() {
    if (!fsState.dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsState.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsState.connected = true
        fsState.needsReconnect = false
        await writeToConnectedFolder()
        renderStorageBar()
        showToast(`PCフォルダ「${fsState.folderName}」へ再接続しました。`)
      } else {
        showToast("フォルダへの書き込み許可が得られませんでした。")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました。もう一度フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    fsState.dirHandle = null
    fsState.connected = false
    fsState.needsReconnect = false
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    await clearDirHandleFromIdb()
    renderStorageBar()
    showToast("PCフォルダ連携を解除しました（以降はブラウザ内に保存されます）。")
  }

  async function restoreSavedFolderHandle() {
    if (!supportsFS) return
    const handle = await loadDirHandleFromIdb()
    if (!handle) return
    fsState.dirHandle = handle
    fsState.folderName = handle.name || "選択フォルダ"
    try {
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsState.connected = true
        fsState.needsReconnect = false
      } else {
        fsState.connected = false
        fsState.needsReconnect = true
      }
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
    }
    renderStorageBar()
  }

  /* ---------------- Rendering ---------------- */

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    const text = document.getElementById("storage-status-text")
    const dataText = document.getElementById("data-fs-status")
    const topPick = document.getElementById("btn-pick-folder-top")
    const topRecon = document.getElementById("btn-reconnect-folder-top")
    const topDisc = document.getElementById("btn-disconnect-folder-top")
    const dataPick = document.getElementById("btn-pick-folder-data")
    const dataRecon = document.getElementById("btn-reconnect-folder-data")
    const dataDisc = document.getElementById("btn-disconnect-folder-data")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!supportsFS) {
      const msg =
        "保存先：ブラウザ内（localStorage）に自動保存中（このブラウザはPCフォルダ自動保存未対応）"
      text.textContent = msg
      dataText.textContent = msg
      topPick.classList.add("hidden")
      topRecon.classList.add("hidden")
      topDisc.classList.add("hidden")
      dataPick.classList.add("hidden")
      dataRecon.classList.add("hidden")
      dataDisc.classList.add("hidden")
      return
    }

    if (fsState.connected) {
      bar.classList.add("is-connected")
      const savedNote = fsState.lastSavedAt ? `（最終保存 ${fsState.lastSavedAt}）` : ""
      const msg = `保存先：PCフォルダ「${fsState.folderName}/${DATA_FILENAME}」＋ブラウザに自動保存中${savedNote}`
      text.textContent = msg
      dataText.textContent = msg
      topPick.classList.add("hidden")
      topRecon.classList.add("hidden")
      topDisc.classList.remove("hidden")
      dataPick.classList.add("hidden")
      dataRecon.classList.add("hidden")
      dataDisc.classList.remove("hidden")
    } else if (fsState.needsReconnect) {
      bar.classList.add("is-reconnect")
      const msg = `PCフォルダ「${fsState.folderName}」は再接続が必要です（現在はブラウザ内へ保存中）`
      text.textContent = msg
      dataText.textContent = msg
      topPick.classList.add("hidden")
      topRecon.classList.remove("hidden")
      topDisc.classList.remove("hidden")
      dataPick.classList.add("hidden")
      dataRecon.classList.remove("hidden")
      dataDisc.classList.remove("hidden")
    } else {
      const msg = "保存先：ブラウザ内（localStorage）に自動保存中"
      text.textContent = msg
      dataText.textContent =
        "未連携：PCフォルダを選ぶと更新のたびにJSONファイルへ自動保存されます。"
      topPick.classList.remove("hidden")
      topRecon.classList.add("hidden")
      topDisc.classList.add("hidden")
      dataPick.classList.remove("hidden")
      dataRecon.classList.add("hidden")
      dataDisc.classList.add("hidden")
    }
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", active ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function renderSelects() {
    const deptFilter = document.getElementById("filter-dept")
    const prevDeptFilter = deptFilter.value
    deptFilter.innerHTML =
      `<option value="">すべて</option>` +
      state.departments
        .map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`)
        .join("")
    if (state.departments.includes(prevDeptFilter)) deptFilter.value = prevDeptFilter

    const deptSelect = document.getElementById("dept-select")
    const prevDept = deptSelect.value
    deptSelect.innerHTML = state.departments
      .map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`)
      .join("")
    if (state.departments.includes(prevDept)) deptSelect.value = prevDept

    const acctSelect = document.getElementById("account-title")
    const prevAcct = acctSelect.value
    acctSelect.innerHTML = state.accounts
      .map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`)
      .join("")
    if (state.accounts.includes(prevAcct)) acctSelect.value = prevAcct

    const newVendorAcct = document.getElementById("new-vendor-account")
    newVendorAcct.innerHTML = state.accounts
      .map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`)
      .join("")

    const approverSelect = document.getElementById("approver-select")
    const prevApp = approverSelect.value
    approverSelect.innerHTML = state.approvers
      .map(
        (a) =>
          `<option value="${escapeHtml(a.name)}">${escapeHtml(a.name)}（${escapeHtml(a.role)}）</option>`,
      )
      .join("")
    if (state.approvers.some((a) => a.name === prevApp)) approverSelect.value = prevApp

    const vendorPreset = document.getElementById("vendor-preset")
    vendorPreset.innerHTML =
      `<option value="">-- 取引先を選択すると口座・科目を自動セット --</option>` +
      state.vendors
        .map(
          (v) =>
            `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name)}（${escapeHtml(v.defaultAccount)}）</option>`,
        )
        .join("")
  }

  function renderKpis() {
    let penAmt = 0
    let penCnt = 0
    let appAmt = 0
    let appCnt = 0
    let paidAmt = 0
    let paidCnt = 0
    let noInvCnt = 0
    let noInvAmt = 0

    for (const b of state.bills) {
      const amt = Number(b.amount) || 0
      if (b.status === "承認待ち") {
        penAmt += amt
        penCnt++
      } else if (b.status === "承認済・支払待ち") {
        appAmt += amt
        appCnt++
      } else if (b.status === "支払完了") {
        paidAmt += amt
        paidCnt++
      }
      if (!isValidInvoiceNo(b.invoiceNo)) {
        noInvCnt++
        noInvAmt += amt
      }
    }

    document.getElementById("kpi-pending-amount").textContent = yen(penAmt)
    document.getElementById("kpi-pending-count").textContent = `${penCnt}件`
    document.getElementById("kpi-approved-amount").textContent = yen(appAmt)
    document.getElementById("kpi-approved-count").textContent = `${appCnt}件`
    document.getElementById("kpi-paid-amount").textContent = yen(paidAmt)
    document.getElementById("kpi-paid-count").textContent = `${paidCnt}件`
    document.getElementById("kpi-noinv-count").textContent = `${noInvCnt}件`
    document.getElementById("kpi-noinv-amount").textContent = yen(noInvAmt)
  }

  function getFilteredBills() {
    const q = document.getElementById("filter-query").value.trim().toLowerCase()
    const st = document.getElementById("filter-status").value
    const dp = document.getElementById("filter-dept").value
    const mo = document.getElementById("filter-month").value

    return state.bills.filter((b) => {
      if (st && b.status !== st) return false
      if (dp && b.dept !== dp) return false
      if (mo && !String(b.payDate || "").startsWith(mo)) return false
      if (q) {
        const hay =
          `${b.vendor} ${b.invoiceNo} ${b.subject} ${b.accountTitle} ${b.taxCategory} ${b.dept} ${b.approver} ${b.bankInfo} ${b.memo}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  function renderBillList() {
    const filtered = getFilteredBills()
    const totalAmount = filtered.reduce((sum, b) => sum + (Number(b.amount) || 0), 0)
    document.getElementById("list-summary-text").textContent =
      `表示中：${filtered.length}件（全${state.bills.length}件）／ 表示合計：${yen(totalAmount)}`

    const container = document.getElementById("bill-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する受領請求書がありません。「＋ 新規登録」から追加してください。</div>`
      return
    }

    container.innerHTML = filtered
      .map((b) => {
        const okInv = isValidInvoiceNo(b.invoiceNo)
        const badgeCls = STATUS_CLASS_MAP[b.status] || "badge-pending"
        const { net, tax } = calcTaxBreakdown(b.amount, b.taxCategory)
        let primaryAction = ""
        if (b.status === "承認待ち") {
          primaryAction = `
            <button type="button" class="btn btn-primary btn-sm" data-next="${escapeHtml(b.id)}" data-status="承認済・支払待ち">承認する</button>
            <button type="button" class="btn btn-warning btn-sm" data-next="${escapeHtml(b.id)}" data-status="差戻し">差戻し</button>
          `
        } else if (b.status === "承認済・支払待ち") {
          primaryAction = `<button type="button" class="btn btn-primary btn-sm" data-next="${escapeHtml(b.id)}" data-status="支払完了">支払完了にする</button>`
        } else if (b.status === "差戻し") {
          primaryAction = `<button type="button" class="btn btn-secondary btn-sm" data-next="${escapeHtml(b.id)}" data-status="承認待ち">再申請（承認待ちへ）</button>`
        }

        return `
          <article class="doc-item">
            <div class="doc-top">
              <div class="doc-badges">
                <span class="badge ${badgeCls}">${escapeHtml(b.status)}</span>
                <span class="inv-pill ${okInv ? "inv-ok" : "inv-warn"}">
                  ${okInv ? `適格:${escapeHtml(b.invoiceNo)}` : "インボイス未登録・要確認"}
                </span>
                <span class="acct-pill">${escapeHtml(b.accountTitle)} / ${escapeHtml(b.taxCategory)}</span>
              </div>
              <div class="doc-amount-box">
                <div class="doc-amount">${yen(b.amount)}</div>
                <div class="doc-tax-sub">税抜 ${yen(net)}・税 ${yen(tax)}</div>
              </div>
            </div>
            <h3 class="doc-title">${escapeHtml(b.vendor)}｜${escapeHtml(b.subject)}</h3>
            <div class="doc-meta">
              <span>支払予定日：<strong>${escapeHtml(b.payDate)}</strong></span>
              <span>受領日：${escapeHtml(b.receiveDate)}</span>
              <span>部門：${escapeHtml(b.dept)}</span>
              <span>承認者：${escapeHtml(b.approver)}</span>
              <span>経路：${escapeHtml(b.receiveMethod)}</span>
            </div>
            ${b.bankInfo ? `<div class="doc-meta"><span>振込先：${escapeHtml(b.bankInfo)}</span></div>` : ""}
            ${b.memo ? `<div class="doc-memo">メモ：${escapeHtml(b.memo)}</div>` : ""}
            <div class="doc-actions">
              ${primaryAction}
              <button type="button" class="btn btn-sm" data-edit="${escapeHtml(b.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(b.id)}">削除</button>
            </div>
          </article>
        `
      })
      .join("")
  }

  function renderMasters() {
    const vList = document.getElementById("vendor-master-list")
    if (state.vendors.length === 0) {
      vList.innerHTML = `<div class="empty-state">取引先マスタは未登録です。</div>`
    } else {
      vList.innerHTML = state.vendors
        .map(
          (v) => `
            <div class="master-item">
              <div class="master-item-info">
                <strong>${escapeHtml(v.name)}</strong>
                <div class="master-item-sub">
                  科目：${escapeHtml(v.defaultAccount)} ／ 登録番号：${v.invoiceNo ? escapeHtml(v.invoiceNo) : "未登録"} ／ 口座：${v.bankInfo ? escapeHtml(v.bankInfo) : "未設定"}
                </div>
              </div>
              <button type="button" class="btn btn-danger btn-sm" data-del-vendor="${escapeHtml(v.id)}">削除</button>
            </div>
          `,
        )
        .join("")
    }

    document.getElementById("account-list").innerHTML = state.accounts
      .map(
        (a) => `
          <div class="master-item">
            <div class="master-item-info"><strong>${escapeHtml(a)}</strong></div>
            <button type="button" class="btn btn-sm" data-del-account="${escapeHtml(a)}">削除</button>
          </div>
        `,
      )
      .join("")

    document.getElementById("dept-list").innerHTML = state.departments
      .map(
        (d) => `
          <div class="master-item">
            <div class="master-item-info"><strong>${escapeHtml(d)}</strong></div>
            <button type="button" class="btn btn-sm" data-del-dept="${escapeHtml(d)}">削除</button>
          </div>
        `,
      )
      .join("")

    document.getElementById("approver-list").innerHTML = state.approvers
      .map(
        (a) => `
          <div class="master-item">
            <div class="master-item-info">
              <strong>${escapeHtml(a.name)}</strong>
              <span class="master-item-sub">（${escapeHtml(a.role)}）</span>
            </div>
            <button type="button" class="btn btn-sm" data-del-approver="${escapeHtml(a.id)}">削除</button>
          </div>
        `,
      )
      .join("")
  }

  function updateFormHelpers() {
    const invVal = document.getElementById("invoice-no").value.trim()
    const invHint = document.getElementById("invoice-check-hint")
    invHint.classList.remove("ok", "warn")
    if (!invVal) {
      invHint.textContent = "空欄の場合は「インボイス未登録・要確認」として表示されます。"
    } else if (isValidInvoiceNo(invVal)) {
      invHint.textContent = "形式OK：適格請求書発行事業者番号（T＋13桁）の形式に一致しています。"
      invHint.classList.add("ok")
    } else {
      invHint.textContent = "形式注意：T＋半角数字13桁で入力してください（例：T1010401099881）。"
      invHint.classList.add("warn")
    }

    const amt = Number(document.getElementById("amount").value) || 0
    const taxCat = document.getElementById("tax-category").value
    const { net, tax } = calcTaxBreakdown(amt, taxCat)
    document.getElementById("tax-preview").textContent =
      `目安：税抜 ${yen(net)} ＋ 消費税 ${yen(tax)}（${taxCat}）`
  }

  function resetForm() {
    document.getElementById("bill-form").reset()
    document.getElementById("edit-id").value = ""
    document.getElementById("form-heading").textContent = "受領請求書の新規登録"
    document.getElementById("btn-cancel-edit").classList.add("hidden")
    document.getElementById("receive-date").value = getTodayYMD()
    document.getElementById("pay-date").value = getMonthEndYMD(0)
    updateFormHelpers()
  }

  function renderAll() {
    renderSelects()
    renderKpis()
    renderBillList()
    renderMasters()
    renderStorageBar()
  }

  /* ---------------- CSV / JSON Export ---------------- */

  function toCsv(header, rows) {
    return [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
  }

  function exportJournalCsv() {
    const header = [
      "取引日",
      "借方勘定科目",
      "借方部門",
      "借方税区分",
      "借方金額(税込)",
      "借方消費税目安",
      "貸方勘定科目",
      "貸方金額",
      "摘要",
      "取引先",
      "インボイス番号",
      "承認ステータス",
    ]
    const rows = state.bills.map((b) => {
      const { tax } = calcTaxBreakdown(b.amount, b.taxCategory)
      const creditAccount = b.status === "支払完了" ? "普通預金" : "未払金"
      return [
        b.status === "支払完了" ? b.payDate : b.receiveDate,
        b.accountTitle,
        b.dept,
        b.taxCategory,
        b.amount,
        tax,
        creditAccount,
        b.amount,
        `${b.vendor} ${b.subject}`,
        b.vendor,
        b.invoiceNo || "未登録",
        b.status,
      ]
    })
    const csv = toCsv(header, rows)
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      `bakuraku-daitai-journal-${getTodayYMD()}.csv`,
    )
    showToast("会計仕訳CSVをダウンロードしました。")
  }

  function exportPaymentCsv() {
    const header = [
      "支払予定日",
      "ステータス",
      "請求元(取引先)",
      "インボイス番号",
      "税込金額",
      "振込先口座",
      "摘要",
      "負担部門",
      "承認者",
      "受領日",
      "受領経路",
      "メモ",
    ]
    const rows = state.bills.map((b) => [
      b.payDate,
      b.status,
      b.vendor,
      b.invoiceNo || "未登録",
      b.amount,
      b.bankInfo,
      b.subject,
      b.dept,
      b.approver,
      b.receiveDate,
      b.receiveMethod,
      b.memo,
    ])
    const csv = toCsv(header, rows)
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      `bakuraku-daitai-payments-${getTodayYMD()}.csv`,
    )
    showToast("支払予定一覧CSVをダウンロードしました。")
  }

  /* ---------------- Event Listeners ---------------- */

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  function openNewForm() {
    resetForm()
    switchTab("form")
  }

  document.getElementById("btn-header-new").addEventListener("click", openNewForm)
  document.getElementById("btn-quick-new").addEventListener("click", openNewForm)
  document.getElementById("btn-quick-journal-csv").addEventListener("click", exportJournalCsv)

  document.getElementById("filter-query").addEventListener("input", renderBillList)
  document.getElementById("filter-status").addEventListener("change", renderBillList)
  document.getElementById("filter-dept").addEventListener("change", renderBillList)
  document.getElementById("filter-month").addEventListener("change", renderBillList)
  document.getElementById("btn-reset-filters").addEventListener("click", () => {
    document.getElementById("filter-query").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-dept").value = ""
    document.getElementById("filter-month").value = ""
    renderBillList()
  })

  document.getElementById("bill-list").addEventListener("click", (e) => {
    const nxt = e.target.closest("[data-next]")
    if (nxt) {
      const target = state.bills.find((b) => b.id === nxt.dataset.next)
      if (target) {
        target.status = nxt.dataset.status
        saveState(`ステータスを「${target.status}」に更新しました。`)
        renderAll()
      }
      return
    }
    const ed = e.target.closest("[data-edit]")
    if (ed) {
      const target = state.bills.find((b) => b.id === ed.dataset.edit)
      if (target) {
        document.getElementById("edit-id").value = target.id
        document.getElementById("vendor-preset").value = ""
        document.getElementById("vendor-name").value = target.vendor
        document.getElementById("invoice-no").value = target.invoiceNo || ""
        document.getElementById("bill-subject").value = target.subject
        document.getElementById("bill-status").value = target.status
        document.getElementById("account-title").value = target.accountTitle
        document.getElementById("tax-category").value = target.taxCategory
        document.getElementById("dept-select").value = target.dept
        document.getElementById("approver-select").value = target.approver
        document.getElementById("receive-method").value = target.receiveMethod
        document.getElementById("receive-date").value = target.receiveDate
        document.getElementById("pay-date").value = target.payDate
        document.getElementById("amount").value = target.amount
        document.getElementById("bank-info").value = target.bankInfo || ""
        document.getElementById("bill-memo").value = target.memo || ""
        document.getElementById("form-heading").textContent = `受領請求書を編集：${target.vendor}`
        document.getElementById("btn-cancel-edit").classList.remove("hidden")
        updateFormHelpers()
        switchTab("form")
      }
      return
    }
    const del = e.target.closest("[data-del]")
    if (del) {
      const target = state.bills.find((b) => b.id === del.dataset.del)
      if (!target) return
      if (!window.confirm(`「${target.vendor}／${target.subject}」を削除しますか？`)) return
      state.bills = state.bills.filter((b) => b.id !== target.id)
      saveState("受領請求書を削除しました。")
      renderAll()
    }
  })

  document.getElementById("vendor-preset").addEventListener("change", (e) => {
    const v = state.vendors.find((x) => x.id === e.target.value)
    if (!v) return
    document.getElementById("vendor-name").value = v.name
    document.getElementById("invoice-no").value = v.invoiceNo || ""
    if (state.accounts.includes(v.defaultAccount)) {
      document.getElementById("account-title").value = v.defaultAccount
    }
    document.getElementById("tax-category").value = isValidInvoiceNo(v.invoiceNo)
      ? "課税仕入 10%"
      : "課税仕入 10%(80%控除)"
    document.getElementById("bank-info").value = v.bankInfo || ""
    updateFormHelpers()
    showToast(`「${v.name}」の取引先情報を自動入力しました。`)
  })

  document.getElementById("invoice-no").addEventListener("input", updateFormHelpers)
  document.getElementById("amount").addEventListener("input", updateFormHelpers)
  document.getElementById("tax-category").addEventListener("change", updateFormHelpers)

  document.getElementById("bill-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const payload = {
      id: editId || generateId("bill"),
      vendor: document.getElementById("vendor-name").value.trim(),
      invoiceNo: document.getElementById("invoice-no").value.trim(),
      subject: document.getElementById("bill-subject").value.trim(),
      status: document.getElementById("bill-status").value,
      accountTitle: document.getElementById("account-title").value,
      taxCategory: document.getElementById("tax-category").value,
      dept: document.getElementById("dept-select").value,
      approver: document.getElementById("approver-select").value,
      receiveMethod: document.getElementById("receive-method").value,
      receiveDate: document.getElementById("receive-date").value,
      payDate: document.getElementById("pay-date").value,
      amount: Math.max(0, Math.round(Number(document.getElementById("amount").value) || 0)),
      bankInfo: document.getElementById("bank-info").value.trim(),
      memo: document.getElementById("bill-memo").value.trim(),
    }

    const idx = state.bills.findIndex((b) => b.id === payload.id)
    if (idx >= 0) {
      state.bills[idx] = payload
      saveState("受領請求書を更新しました。")
    } else {
      state.bills.unshift(payload)
      saveState("受領請求書を登録しました。")
    }
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("btn-reset-form").addEventListener("click", resetForm)
  document.getElementById("btn-cancel-edit").addEventListener("click", () => {
    resetForm()
    switchTab("list")
  })

  /* Masters */
  document.getElementById("vendor-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("new-vendor-name").value.trim()
    if (!name) return
    state.vendors.unshift({
      id: generateId("vd"),
      name,
      invoiceNo: document.getElementById("new-vendor-inv").value.trim(),
      defaultAccount: document.getElementById("new-vendor-account").value,
      bankInfo: document.getElementById("new-vendor-bank").value.trim(),
    })
    document.getElementById("vendor-master-form").reset()
    saveState("取引先マスタを追加しました。")
    renderAll()
  })

  document.getElementById("vendor-master-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-vendor]")
    if (!btn) return
    state.vendors = state.vendors.filter((v) => v.id !== btn.dataset.delVendor)
    saveState("取引先マスタを削除しました。")
    renderAll()
  })

  document.getElementById("account-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("new-account-name").value.trim()
    if (!name || state.accounts.includes(name)) return
    state.accounts.push(name)
    document.getElementById("account-form").reset()
    saveState("勘定科目を追加しました。")
    renderAll()
  })

  document.getElementById("account-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-account]")
    if (!btn) return
    if (state.accounts.length <= 1) {
      showToast("勘定科目は最低1件必要です。")
      return
    }
    state.accounts = state.accounts.filter((a) => a !== btn.dataset.delAccount)
    saveState("勘定科目を削除しました。")
    renderAll()
  })

  document.getElementById("dept-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("new-dept-name").value.trim()
    if (!name || state.departments.includes(name)) return
    state.departments.push(name)
    document.getElementById("dept-form").reset()
    saveState("負担部門を追加しました。")
    renderAll()
  })

  document.getElementById("dept-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-dept]")
    if (!btn) return
    if (state.departments.length <= 1) {
      showToast("負担部門は最低1件必要です。")
      return
    }
    state.departments = state.departments.filter((d) => d !== btn.dataset.delDept)
    saveState("負担部門を削除しました。")
    renderAll()
  })

  document.getElementById("approver-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("new-approver-name").value.trim()
    const role = document.getElementById("new-approver-role").value.trim()
    if (!name || !role) return
    state.approvers.push({ id: generateId("ap"), name, role })
    document.getElementById("approver-form").reset()
    saveState("承認者を追加しました。")
    renderAll()
  })

  document.getElementById("approver-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-approver]")
    if (!btn) return
    if (state.approvers.length <= 1) {
      showToast("承認者は最低1件必要です。")
      return
    }
    state.approvers = state.approvers.filter((a) => a.id !== btn.dataset.delApprover)
    saveState("承認者を削除しました。")
    renderAll()
  })

  /* Data & FS Controls */
  document.getElementById("btn-pick-folder-top").addEventListener("click", connectFolder)
  document.getElementById("btn-pick-folder-data").addEventListener("click", connectFolder)
  document.getElementById("btn-reconnect-folder-top").addEventListener("click", reconnectFolder)
  document.getElementById("btn-reconnect-folder-data").addEventListener("click", reconnectFolder)
  document.getElementById("btn-disconnect-folder-top").addEventListener("click", disconnectFolder)
  document.getElementById("btn-disconnect-folder-data").addEventListener("click", disconnectFolder)

  document.getElementById("btn-export-journal-csv").addEventListener("click", exportJournalCsv)
  document.getElementById("btn-export-pay-csv").addEventListener("click", exportPaymentCsv)

  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadBlob(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
      `bakuraku-daitai-backup-${getTodayYMD()}.json`,
    )
    showToast("JSONバックアップを書き出しました。")
  })

  document.getElementById("input-import-json").addEventListener("change", async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!parsed || !Array.isArray(parsed.bills)) {
        showToast("対応していないJSON形式です。")
        return
      }
      if (!window.confirm("現在のデータを上書きしてJSONバックアップを復元しますか？")) return
      state = normalizeState(parsed)
      saveState("JSONからデータを復元しました。")
      renderAll()
    } catch {
      showToast("JSONの読み込みに失敗しました。")
    } finally {
      e.target.value = ""
    }
  })

  document.getElementById("btn-reseed-sample").addEventListener("click", () => {
    if (
      !window.confirm(
        "現在の請求書・マスタを破棄し、初期サンプルデータ（日本企業6件）へ戻しますか？",
      )
    ) {
      return
    }
    state = createSeedState()
    saveState("初期サンプルデータ（6件）を再投入しました。")
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("btn-reset-all").addEventListener("click", () => {
    if (
      !window.confirm(
        "登録済みの受領請求書と取引先マスタをすべて0件に初期化します。よろしいですか？",
      )
    ) {
      return
    }
    state = createEmptyState()
    saveState("全データを0件に初期化しました。")
    resetForm()
    renderAll()
    switchTab("list")
  })

  /* ---------------- Boot ---------------- */
  loadState()
  renderAll()
  resetForm()
  restoreSavedFolderHandle()
})()
