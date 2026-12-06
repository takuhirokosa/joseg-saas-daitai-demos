;(() => {
  "use strict"

  const STORAGE_KEY = "mf_seikyusho_daitai_v1"
  const IDB_NAME = "mf_seikyusho_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const AUTO_SAVE_FILE = "mf-seikyusho-daitai-data.json"

  const DEFAULT_COMPANY = {
    name: "株式会社さくらDXソリューションズ",
    invoiceNo: "T5180001123456",
    address: "〒450-0002 愛知県名古屋市中村区名駅3-12-8 さくらビル5F",
    contact: "TEL: 052-555-0190 / billing@sakura-dx.example.jp",
    bank: "三菱UFJ銀行 名古屋営業部（普）1234567\n口座名義：カ）サクラディーエックスソリューションズ",
  }

  const DEFAULT_CLIENTS = [
    "株式会社あおば商事 御中",
    "合同会社みなとデザイン 御中",
    "東海精密工業株式会社 御中",
    "医療法人社団わかば会 御中",
    "株式会社ひかりフードサービス 御中",
    "名駅コンサルティング株式会社 御中",
  ]

  function createSampleInvoices() {
    return [
      {
        id: "inv-1001",
        docNo: "INV-202603-018",
        issueDate: "2026-03-31",
        dueDate: "2026-04-30",
        clientName: "株式会社あおば商事 御中",
        subject: "2026年3月度 業務システム保守・運用サポート費",
        status: "入金済",
        paidAmount: 165000,
        paidDate: "2026-04-20",
        notes: "振込手数料は貴社にてご負担をお願いいたします。",
        items: [
          {
            name: "業務システム月額保守（スタンダード）",
            qty: 1,
            unit: "式",
            unitPrice: 120000,
            taxRate: 10,
          },
          {
            name: "追加帳票レイアウト調整作業",
            qty: 3,
            unit: "時間",
            unitPrice: 10000,
            taxRate: 10,
          },
        ],
      },
      {
        id: "inv-1002",
        docNo: "INV-202604-001",
        issueDate: "2026-04-01",
        dueDate: "2026-04-30",
        clientName: "合同会社みなとデザイン 御中",
        subject: "LP改善・AIチャット導線構築フェーズ1",
        status: "送付済",
        paidAmount: 0,
        paidDate: "",
        notes: "ご検収後、月末までにお振込みをお願いいたします。",
        items: [
          {
            name: "要件定義・ワイヤーフレーム設計",
            qty: 1,
            unit: "式",
            unitPrice: 140000,
            taxRate: 10,
          },
          { name: "フォーム連携・テスト実装", qty: 1, unit: "式", unitPrice: 90000, taxRate: 10 },
        ],
      },
      {
        id: "inv-1003",
        docNo: "INV-202602-012",
        issueDate: "2026-02-28",
        dueDate: "2026-03-31",
        clientName: "東海精密工業株式会社 御中",
        subject: "社内在庫管理ツール初期導入・操作研修費",
        status: "送付済",
        paidAmount: 0,
        paidDate: "",
        notes: "支払期限超過中。経理ご担当者様へリマインド連絡済。",
        items: [
          {
            name: "在庫管理アプリ初期設定・データ移行",
            qty: 1,
            unit: "式",
            unitPrice: 180000,
            taxRate: 10,
          },
          {
            name: "現場スタッフ向け操作説明会（2時間）",
            qty: 1,
            unit: "回",
            unitPrice: 40000,
            taxRate: 10,
          },
        ],
      },
      {
        id: "inv-1004",
        docNo: "INV-202604-002",
        issueDate: "2026-04-05",
        dueDate: "2026-05-10",
        clientName: "株式会社ひかりフードサービス 御中",
        subject: "店舗DX支援費および試食用サンプル食材（軽減8%混在）",
        status: "一部入金",
        paidAmount: 50000,
        paidDate: "2026-04-12",
        notes: "※印は軽減税率（8%）対象品目です。着手金50,000円を入金消込済。",
        items: [
          {
            name: "受発注シート自動化コンサルティング",
            qty: 1,
            unit: "式",
            unitPrice: 100000,
            taxRate: 10,
          },
          {
            name: "※テスト撮影用パッケージ飲料・食品セット",
            qty: 10,
            unit: "箱",
            unitPrice: 2500,
            taxRate: 8,
          },
        ],
      },
      {
        id: "inv-1005",
        docNo: "INV-202604-003",
        issueDate: "2026-04-10",
        dueDate: "2026-05-31",
        clientName: "医療法人社団わかば会 御中",
        subject: "2026年4月度 予約導線メンテナンス顧問料",
        status: "入金済",
        paidAmount: 88000,
        paidDate: "2026-04-18",
        notes: "毎月末締め翌月末払い（今月は早期入金確認済）。",
        items: [
          {
            name: "予約システム保守・月次レポート作成",
            qty: 1,
            unit: "ヶ月",
            unitPrice: 80000,
            taxRate: 10,
          },
        ],
      },
      {
        id: "inv-1006",
        docNo: "INV-202604-004",
        issueDate: "2026-04-15",
        dueDate: "2026-05-31",
        clientName: "名駅コンサルティング株式会社 御中",
        subject: "AI業務活用ワークショップ企画・教材作成（ドラフト）",
        status: "下書き",
        paidAmount: 0,
        paidDate: "",
        notes: "開催日確定後にPDF送付予定。",
        items: [
          {
            name: "ワークショップ講師料（半日）",
            qty: 1,
            unit: "回",
            unitPrice: 150000,
            taxRate: 10,
          },
          {
            name: "配布スライド・実践プロンプト集制作",
            qty: 1,
            unit: "式",
            unitPrice: 60000,
            taxRate: 10,
          },
        ],
      },
    ]
  }

  function createDefaultState() {
    return {
      version: 1,
      company: { ...DEFAULT_COMPANY },
      clients: [...DEFAULT_CLIENTS],
      invoices: createSampleInvoices(),
    }
  }

  let state = createDefaultState()
  let selectedStatusChip = ""
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let toastTimer = null
  let draftItems = []

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(n) {
    return "¥" + Math.round(Number(n) || 0).toLocaleString("ja-JP")
  }

  function getTodayStr() {
    const d = new Date()
    const p = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  }

  function calcInvoiceTotals(items) {
    let sub10 = 0
    let sub8 = 0
    let sub0 = 0
    ;(items || []).forEach((it) => {
      const qty = Math.max(0, Number(it.qty) || 0)
      const price = Math.max(0, Number(it.unitPrice) || 0)
      const line = Math.round(qty * price)
      const rate = Number(it.taxRate)
      if (rate === 8) sub8 += line
      else if (rate === 0) sub0 += line
      else sub10 += line
    })
    const tax10 = Math.floor(sub10 * 0.1)
    const tax8 = Math.floor(sub8 * 0.08)
    const subtotal = sub10 + sub8 + sub0
    const taxTotal = tax10 + tax8
    const grandTotal = subtotal + taxTotal
    return { sub10, tax10, sub8, tax8, sub0, subtotal, taxTotal, grandTotal }
  }

  function getDisplayStatus(inv) {
    const { grandTotal } = calcInvoiceTotals(inv.items)
    const unpaid = Math.max(0, grandTotal - (Number(inv.paidAmount) || 0))
    if (inv.status === "入金済" || (grandTotal > 0 && unpaid === 0)) return "入金済"
    if (inv.status !== "下書き" && unpaid > 0 && inv.dueDate && inv.dueDate < getTodayStr()) {
      return "期限超過"
    }
    return inv.status || "下書き"
  }

  function getStatusBadgeClass(status) {
    if (status === "入金済") return "badge-paid"
    if (status === "送付済") return "badge-sent"
    if (status === "一部入金") return "badge-partial"
    if (status === "期限超過") return "badge-overdue"
    return "badge-draft"
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2800)
  }

  // IndexedDB Handle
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
        app: "mf-seikyusho-daitai",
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
      const fh = await dirHandle.getFileHandle(AUTO_SAVE_FILE, { create: true })
      const writable = await fh.createWritable()
      await writable.write(serializeState())
      await writable.close()
      if (showSuccessToast) showToast(`フォルダ「${dirHandle.name}」に保存しました`)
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
      // ignore
    }
    if (folderConnected && dirHandle) {
      writeStateToFolder(false)
    }
  }

  function normalizeLoadedData(parsed) {
    const raw = parsed && parsed.data ? parsed.data : parsed
    if (!raw || !Array.isArray(raw.invoices)) return null
    return {
      version: 1,
      company: {
        name: raw.company?.name || DEFAULT_COMPANY.name,
        invoiceNo: raw.company?.invoiceNo || DEFAULT_COMPANY.invoiceNo,
        address: raw.company?.address || DEFAULT_COMPANY.address,
        contact: raw.company?.contact || DEFAULT_COMPANY.contact,
        bank: raw.company?.bank || DEFAULT_COMPANY.bank,
      },
      clients:
        Array.isArray(raw.clients) && raw.clients.length > 0 ? raw.clients : [...DEFAULT_CLIENTS],
      invoices: raw.invoices.map((inv, idx) => ({
        id: inv.id || `inv-${Date.now()}-${idx}`,
        docNo: inv.docNo || `INV-${idx + 1}`,
        issueDate: inv.issueDate || getTodayStr(),
        dueDate: inv.dueDate || getTodayStr(),
        clientName: inv.clientName || "取引先未設定 御中",
        subject: inv.subject || "ご請求",
        status: inv.status || "下書き",
        paidAmount: Math.max(0, Number(inv.paidAmount) || 0),
        paidDate: inv.paidDate || "",
        notes: inv.notes || "",
        items:
          Array.isArray(inv.items) && inv.items.length > 0
            ? inv.items.map((it) => ({
                name: it.name || "品目",
                qty: Math.max(0, Number(it.qty) || 1),
                unit: it.unit || "式",
                unitPrice: Math.max(0, Number(it.unitPrice) || 0),
                taxRate: [10, 8, 0].includes(Number(it.taxRate)) ? Number(it.taxRate) : 10,
              }))
            : [{ name: "品目", qty: 1, unit: "式", unitPrice: 0, taxRate: 10 }],
      })),
    }
  }

  function loadStateFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const normalized = normalizeLoadedData(JSON.parse(raw))
      if (normalized) state = normalized
    } catch {
      // default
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
      folderConnected = perm === "granted"
      folderNeedsReconnect = !folderConnected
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
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToIdb(dirHandle)
      await writeStateToFolder(true)
      updateStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ接続に失敗しました")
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
      showToast("再接続に失敗しました")
    }
    updateStorageBar()
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await clearHandleFromIdb()
    updateStorageBar()
    showToast("PCフォルダ連携を解除しました")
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

  function switchTab(tabName) {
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

  // Invoice Sheet HTML Builder (for both live preview & print)
  function buildInvoiceSheetHtml(inv) {
    const t = calcInvoiceTotals(inv.items)
    const comp = state.company
    const itemRowsHtml = (inv.items || [])
      .map((it) => {
        const line = Math.round((Number(it.qty) || 0) * (Number(it.unitPrice) || 0))
        const rateLabel =
          Number(it.taxRate) === 8 ? "8%※" : Number(it.taxRate) === 0 ? "非課税" : "10%"
        return `
          <tr>
            <td>${escapeHtml(it.name)}</td>
            <td class="num">${escapeHtml(it.qty)} ${escapeHtml(it.unit)}</td>
            <td class="num">${formatYen(it.unitPrice)}</td>
            <td class="num">${rateLabel}</td>
            <td class="num">${formatYen(line)}</td>
          </tr>
        `
      })
      .join("")

    const bankHtml = escapeHtml(comp.bank).replace(/\n/g, "<br />")

    return `
      <div class="sheet-title-bar">
        <div class="sheet-title">請 求 書</div>
        <div class="sheet-meta">
          <div>請求書番号：<strong>${escapeHtml(inv.docNo)}</strong></div>
          <div>発行日：${escapeHtml(inv.issueDate)}</div>
          <div>お支払期限：<strong>${escapeHtml(inv.dueDate)}</strong></div>
        </div>
      </div>

      <div class="sheet-parties">
        <div>
          <div class="sheet-client-name">${escapeHtml(inv.clientName)}</div>
          <div>件名：<strong>${escapeHtml(inv.subject)}</strong></div>
          <div style="font-size:11.5px;color:#475569;margin-top:4px;">下記の通りご請求申し上げます。</div>
          <div class="sheet-total-banner">
            <span>ご請求金額（税込）</span>
            <strong>${formatYen(t.grandTotal)} -</strong>
          </div>
        </div>
        <div class="sheet-sender">
          <div class="sheet-sender-name">${escapeHtml(comp.name)}</div>
          <div>登録番号：<strong>${escapeHtml(comp.invoiceNo)}</strong></div>
          <div>${escapeHtml(comp.address)}</div>
          <div>${escapeHtml(comp.contact)}</div>
        </div>
      </div>

      <table class="sheet-table">
        <thead>
          <tr>
            <th>品目・内容</th>
            <th class="num">数量</th>
            <th class="num">単価</th>
            <th class="num">税率</th>
            <th class="num">金額（税抜）</th>
          </tr>
        </thead>
        <tbody>${itemRowsHtml}</tbody>
      </table>

      <div class="sheet-bottom-grid">
        <div>
          <table class="sheet-tax-table">
            <thead>
              <tr>
                <th>税率区分</th>
                <th class="num">対象額（税抜）</th>
                <th class="num">消費税額</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>10%対象</td>
                <td class="num">${formatYen(t.sub10)}</td>
                <td class="num">${formatYen(t.tax10)}</td>
              </tr>
              <tr>
                <td>8%対象（軽減税率※）</td>
                <td class="num">${formatYen(t.sub8)}</td>
                <td class="num">${formatYen(t.tax8)}</td>
              </tr>
              ${
                t.sub0 > 0
                  ? `<tr><td>非課税対象</td><td class="num">${formatYen(t.sub0)}</td><td class="num">¥0</td></tr>`
                  : ""
              }
            </tbody>
          </table>
        </div>
        <div>
          <table class="sheet-tax-table">
            <tbody>
              <tr><th>小計（税抜）</th><td class="num">${formatYen(t.subtotal)}</td></tr>
              <tr><th>消費税合計</th><td class="num">${formatYen(t.taxTotal)}</td></tr>
              <tr><th>合計（税込）</th><td class="num"><strong>${formatYen(t.grandTotal)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="sheet-bank-box">
        <div><strong>【お振込先】</strong></div>
        <div>${bankHtml}</div>
        ${inv.notes ? `<div style="margin-top:8px;"><strong>【備考】</strong> ${escapeHtml(inv.notes)}</div>` : ""}
      </div>
    `
  }

  function printInvoiceObject(inv) {
    const mount = document.getElementById("printMount")
    mount.innerHTML = `<div class="invoice-sheet">${buildInvoiceSheetHtml(inv)}</div>`
    window.print()
  }

  // Filters & List Rendering
  function populateSelects() {
    const months = Array.from(
      new Set(state.invoices.map((i) => (i.issueDate || "").slice(0, 7)).filter(Boolean)),
    ).sort((a, b) => b.localeCompare(a))

    const fm = document.getElementById("filterMonth")
    const prevM = fm.value
    fm.innerHTML =
      `<option value="">すべての月</option>` +
      months.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("")
    if (months.includes(prevM)) fm.value = prevM

    const cp = document.getElementById("selectClientPreset")
    cp.innerHTML =
      `<option value="">-- 取引先マスタから選択 --</option>` +
      state.clients
        .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
        .join("")
  }

  function renderStatusChips() {
    const statuses = ["下書き", "送付済", "一部入金", "期限超過", "入金済"]
    const counts = { "": state.invoices.length }
    statuses.forEach((s) => {
      counts[s] = state.invoices.filter((inv) => getDisplayStatus(inv) === s).length
    })
    const items = [
      { key: "", label: `すべて (${counts[""]})` },
      ...statuses.map((s) => ({ key: s, label: `${s} (${counts[s]})` })),
    ]
    document.getElementById("statusChips").innerHTML = items
      .map(
        (it) =>
          `<button type="button" class="chip ${selectedStatusChip === it.key ? "active" : ""}" data-status="${escapeHtml(it.key)}">${escapeHtml(it.label)}</button>`,
      )
      .join("")
  }

  function getFilteredInvoices() {
    const q = (document.getElementById("filterSearch").value || "").trim().toLowerCase()
    const month = document.getElementById("filterMonth").value
    const sort = document.getElementById("filterSort").value

    const list = state.invoices.filter((inv) => {
      const dispStatus = getDisplayStatus(inv)
      if (selectedStatusChip && dispStatus !== selectedStatusChip) return false
      if (month && !(inv.issueDate || "").startsWith(month)) return false
      if (q) {
        const hay = [
          inv.docNo,
          inv.clientName,
          inv.subject,
          inv.notes,
          ...(inv.items || []).map((it) => it.name),
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    list.sort((a, b) => {
      const ta = calcInvoiceTotals(a.items).grandTotal
      const tb = calcInvoiceTotals(b.items).grandTotal
      const ua = Math.max(0, ta - (Number(a.paidAmount) || 0))
      const ub = Math.max(0, tb - (Number(b.paidAmount) || 0))
      if (sort === "dueAsc") return (a.dueDate || "").localeCompare(b.dueDate || "")
      if (sort === "amountDesc") return tb - ta
      if (sort === "unpaidDesc") return ub - ua
      return (b.issueDate || "").localeCompare(a.issueDate || "")
    })
    return list
  }

  function renderList() {
    const filtered = getFilteredInvoices()

    let totalGrand = 0
    let totalTax = 0
    let totalPaid = 0
    let totalUnpaid = 0
    let paidCount = 0
    let overdueCount = 0

    filtered.forEach((inv) => {
      const t = calcInvoiceTotals(inv.items)
      const paid = Math.min(t.grandTotal, Math.max(0, Number(inv.paidAmount) || 0))
      const unpaid = Math.max(0, t.grandTotal - paid)
      totalGrand += t.grandTotal
      totalTax += t.taxTotal
      totalPaid += paid
      totalUnpaid += unpaid
      const st = getDisplayStatus(inv)
      if (st === "入金済") paidCount += 1
      if (st === "期限超過") overdueCount += 1
    })

    document.getElementById("kpiCount").textContent = `${filtered.length}件`
    document.getElementById("kpiCountSub").textContent = `全${state.invoices.length}件中`
    document.getElementById("kpiTotalAmount").textContent = formatYen(totalGrand)
    document.getElementById("kpiTotalSub").textContent = `消費税計 ${formatYen(totalTax)}`
    document.getElementById("kpiPaidAmount").textContent = formatYen(totalPaid)
    document.getElementById("kpiPaidSub").textContent = `入金完了 ${paidCount}件`
    document.getElementById("kpiUnpaidAmount").textContent = formatYen(totalUnpaid)
    document.getElementById("kpiUnpaidSub").textContent = `期限超過 ${overdueCount}件`
    document.getElementById("listCountText").textContent =
      `${filtered.length}件表示 / 全${state.invoices.length}件`

    const tbody = document.getElementById("invoiceTableBody")
    const mobile = document.getElementById("invoiceMobileCards")
    const empty = document.getElementById("invoiceEmptyState")

    if (filtered.length === 0) {
      tbody.innerHTML = ""
      mobile.innerHTML = ""
      empty.classList.remove("hidden")
      return
    }
    empty.classList.add("hidden")

    tbody.innerHTML = filtered
      .map((inv) => {
        const t = calcInvoiceTotals(inv.items)
        const paid = Math.max(0, Number(inv.paidAmount) || 0)
        const unpaid = Math.max(0, t.grandTotal - paid)
        const st = getDisplayStatus(inv)
        const reconcileBtn =
          st !== "入金済"
            ? `<button type="button" class="btn btn-xs btn-success" data-action="reconcile" data-id="${escapeHtml(inv.id)}">全額消込</button>`
            : ""

        return `
          <tr>
            <td>
              <div class="cell-main">${escapeHtml(inv.docNo)}</div>
              <div class="cell-sub">発行: ${escapeHtml(inv.issueDate)}</div>
            </td>
            <td>
              <div class="cell-main">${escapeHtml(inv.clientName)}</div>
              <div class="cell-sub">${escapeHtml(inv.subject)}</div>
            </td>
            <td>
              <div class="cell-main">${escapeHtml(inv.dueDate)}</div>
              ${inv.paidDate ? `<div class="cell-sub">入金日: ${escapeHtml(inv.paidDate)}</div>` : ""}
            </td>
            <td class="num">
              <div class="cell-main">${formatYen(t.grandTotal)}</div>
              <div class="cell-sub">税 ${formatYen(t.taxTotal)}</div>
            </td>
            <td class="num">
              <div class="cell-sub">済 ${formatYen(paid)}</div>
              <div class="cell-main" style="color:${unpaid > 0 ? "var(--danger)" : "var(--success)"}">残 ${formatYen(unpaid)}</div>
            </td>
            <td><span class="badge ${getStatusBadgeClass(st)}">${escapeHtml(st)}</span></td>
            <td>
              <div class="btn-row">
                ${reconcileBtn}
                <button type="button" class="btn btn-xs btn-accent" data-action="print" data-id="${escapeHtml(inv.id)}">A4印刷</button>
                <button type="button" class="btn btn-xs" data-action="edit" data-id="${escapeHtml(inv.id)}">編集</button>
                <button type="button" class="btn btn-xs" data-action="duplicate" data-id="${escapeHtml(inv.id)}">複製</button>
                <button type="button" class="btn btn-xs btn-danger" data-action="delete" data-id="${escapeHtml(inv.id)}">削除</button>
              </div>
            </td>
          </tr>
        `
      })
      .join("")

    mobile.innerHTML = filtered
      .map((inv) => {
        const t = calcInvoiceTotals(inv.items)
        const paid = Math.max(0, Number(inv.paidAmount) || 0)
        const unpaid = Math.max(0, t.grandTotal - paid)
        const st = getDisplayStatus(inv)
        const reconcileBtn =
          st !== "入金済"
            ? `<button type="button" class="btn btn-xs btn-success" data-action="reconcile" data-id="${escapeHtml(inv.id)}">全額消込</button>`
            : ""

        return `
          <article class="inv-card">
            <div class="inv-card-top">
              <span class="badge ${getStatusBadgeClass(st)}">${escapeHtml(st)}</span>
              <div class="inv-card-amount">${formatYen(t.grandTotal)}</div>
            </div>
            <div class="cell-main">${escapeHtml(inv.clientName)}</div>
            <div class="cell-sub">${escapeHtml(inv.docNo)} ／ ${escapeHtml(inv.subject)}</div>
            <div class="inv-card-meta">
              <span>発行: ${escapeHtml(inv.issueDate)}</span>
              <span>期限: ${escapeHtml(inv.dueDate)}</span>
              <span>未入金: <strong>${formatYen(unpaid)}</strong></span>
            </div>
            <div class="btn-row">
              ${reconcileBtn}
              <button type="button" class="btn btn-xs btn-accent" data-action="print" data-id="${escapeHtml(inv.id)}">A4印刷</button>
              <button type="button" class="btn btn-xs" data-action="edit" data-id="${escapeHtml(inv.id)}">編集</button>
              <button type="button" class="btn btn-xs btn-danger" data-action="delete" data-id="${escapeHtml(inv.id)}">削除</button>
            </div>
          </article>
        `
      })
      .join("")
  }

  // Form & Live Preview
  function collectFormInvoiceObject() {
    return {
      id: document.getElementById("editId").value || `inv-${Date.now()}`,
      docNo: document.getElementById("inputDocNo").value.trim() || "INV-DRAFT",
      issueDate: document.getElementById("inputIssueDate").value || getTodayStr(),
      dueDate: document.getElementById("inputDueDate").value || getTodayStr(),
      clientName: document.getElementById("inputClientName").value.trim() || "（取引先未入力）",
      subject: document.getElementById("inputSubject").value.trim() || "（件名未入力）",
      status: document.getElementById("inputStatus").value,
      paidAmount: Math.max(0, Number(document.getElementById("inputPaidAmount").value) || 0),
      paidDate: document.getElementById("inputPaidDate").value,
      notes: document.getElementById("inputNotes").value.trim(),
      items: draftItems.map((it) => ({ ...it })),
    }
  }

  function renderDraftItems() {
    const container = document.getElementById("itemRowsContainer")
    container.innerHTML = draftItems
      .map(
        (it, idx) => `
        <div class="item-row" data-row-idx="${idx}">
          <input type="text" data-field="name" value="${escapeHtml(it.name)}" placeholder="品目・作業内容" />
          <input type="number" data-field="qty" min="0" step="1" value="${escapeHtml(it.qty)}" placeholder="数量" />
          <input type="text" data-field="unit" value="${escapeHtml(it.unit)}" placeholder="単位" />
          <input type="number" data-field="unitPrice" min="0" step="1" value="${escapeHtml(it.unitPrice)}" placeholder="単価" />
          <select data-field="taxRate">
            <option value="10" ${Number(it.taxRate) === 10 ? "selected" : ""}>10%</option>
            <option value="8" ${Number(it.taxRate) === 8 ? "selected" : ""}>軽減8%</option>
            <option value="0" ${Number(it.taxRate) === 0 ? "selected" : ""}>非課税</option>
          </select>
          <button type="button" class="btn btn-xs btn-danger" data-remove-row="${idx}">削除</button>
        </div>
      `,
      )
      .join("")
    updateLivePreview()
  }

  function updateLivePreview() {
    const inv = collectFormInvoiceObject()
    const t = calcInvoiceTotals(inv.items)
    document.getElementById("formTotalsBox").innerHTML = `
      <div>税抜小計<strong>${formatYen(t.subtotal)}</strong></div>
      <div>10%消費税<strong>${formatYen(t.tax10)}</strong></div>
      <div>8%軽減消費税<strong>${formatYen(t.tax8)}</strong></div>
      <div>請求合計（税込）<strong>${formatYen(t.grandTotal)}</strong></div>
    `
    document.getElementById("livePrintPreview").innerHTML = buildInvoiceSheetHtml(inv)
  }

  function resetForm(goTab = false) {
    const today = getTodayStr()
    const seq = String(state.invoices.length + 1).padStart(3, "0")
    document.getElementById("editId").value = ""
    document.getElementById("formTitle").textContent = "新規請求書の作成（インボイス対応）"
    document.getElementById("formSubmitBtn").textContent = "この請求書を保存する"
    document.getElementById("inputDocNo").value = `INV-${today.slice(0, 7).replace("-", "")}-${seq}`
    document.getElementById("inputIssueDate").value = today
    document.getElementById("inputDueDate").value = today
    document.getElementById("inputStatus").value = "下書き"
    document.getElementById("selectClientPreset").value = ""
    document.getElementById("inputClientName").value = ""
    document.getElementById("inputSubject").value = ""
    document.getElementById("inputPaidAmount").value = "0"
    document.getElementById("inputPaidDate").value = ""
    document.getElementById("inputNotes").value = "振込手数料は貴社にてご負担をお願いいたします。"
    draftItems = [
      { name: "業務支援・保守費用", qty: 1, unit: "式", unitPrice: 100000, taxRate: 10 },
    ]
    renderDraftItems()
    if (goTab) switchTab("form")
  }

  function openEditForm(id) {
    const inv = state.invoices.find((i) => i.id === id)
    if (!inv) return
    document.getElementById("editId").value = inv.id
    document.getElementById("formTitle").textContent = `請求書の編集（${inv.docNo}）`
    document.getElementById("formSubmitBtn").textContent = "変更を保存する"
    document.getElementById("inputDocNo").value = inv.docNo
    document.getElementById("inputIssueDate").value = inv.issueDate
    document.getElementById("inputDueDate").value = inv.dueDate
    document.getElementById("inputStatus").value = inv.status
    document.getElementById("inputClientName").value = inv.clientName
    document.getElementById("inputSubject").value = inv.subject
    document.getElementById("inputPaidAmount").value = String(inv.paidAmount || 0)
    document.getElementById("inputPaidDate").value = inv.paidDate || ""
    document.getElementById("inputNotes").value = inv.notes || ""
    draftItems = inv.items.map((it) => ({ ...it }))
    renderDraftItems()
    switchTab("form")
  }

  function handleFormSubmit(ev) {
    ev.preventDefault()
    const inv = collectFormInvoiceObject()
    if (!inv.docNo || !inv.clientName || inv.clientName === "（取引先未入力）" || !inv.subject) {
      showToast("必須項目（請求書番号・取引先名・件名）を入力してください")
      return
    }
    const editId = document.getElementById("editId").value
    if (editId) {
      const idx = state.invoices.findIndex((i) => i.id === editId)
      if (idx >= 0) state.invoices[idx] = inv
      showToast(`請求書「${inv.docNo}」を更新しました`)
    } else {
      state.invoices.unshift(inv)
      showToast(`請求書「${inv.docNo}」を登録しました`)
    }
    persistState()
    renderAll()
    resetForm(false)
    switchTab("list")
  }

  // Settings
  function renderSettings() {
    document.getElementById("compName").value = state.company.name
    document.getElementById("compInvoiceNo").value = state.company.invoiceNo
    document.getElementById("compAddress").value = state.company.address
    document.getElementById("compContact").value = state.company.contact
    document.getElementById("compBank").value = state.company.bank

    document.getElementById("clientList").innerHTML = state.clients
      .map(
        (c, idx) => `
        <li class="tag-item">
          <span>${escapeHtml(c)}</span>
          <button type="button" class="btn btn-xs btn-danger" data-del-client="${idx}">削除</button>
        </li>
      `,
      )
      .join("")
  }

  // CSV & JSON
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

  function exportLedgerCsv() {
    if (state.invoices.length === 0) {
      showToast("出力対象の請求書がありません")
      return
    }
    const header = [
      "請求書番号",
      "発行日",
      "支払期限",
      "ステータス",
      "取引先名",
      "件名",
      "税抜小計",
      "10%消費税",
      "8%消費税",
      "税込請求額",
      "入金済額",
      "未入金残高",
      "入金確認日",
    ]
    const lines = [header.map(csvCell).join(",")]
    state.invoices.forEach((inv) => {
      const t = calcInvoiceTotals(inv.items)
      const paid = Math.max(0, Number(inv.paidAmount) || 0)
      const unpaid = Math.max(0, t.grandTotal - paid)
      lines.push(
        [
          inv.docNo,
          inv.issueDate,
          inv.dueDate,
          getDisplayStatus(inv),
          inv.clientName,
          inv.subject,
          t.subtotal,
          t.tax10,
          t.tax8,
          t.grandTotal,
          paid,
          unpaid,
          inv.paidDate,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      `mf-seikyusho-ledger-${getTodayStr()}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`請求・入金消込台帳CSV（${state.invoices.length}件）を出力しました`)
  }

  function exportSalesJournalCsv() {
    const targets = state.invoices.filter((i) => i.status !== "下書き")
    if (targets.length === 0) {
      showToast("送付済・入金済の請求書がありません")
      return
    }
    const header = [
      "取引No",
      "取引日",
      "借方勘定科目",
      "借方金額(円)",
      "貸方勘定科目",
      "貸方税区分",
      "貸方金額(円)",
      "摘要",
    ]
    const lines = [header.map(csvCell).join(",")]
    targets.forEach((inv, idx) => {
      const t = calcInvoiceTotals(inv.items)
      lines.push(
        [
          idx + 1,
          (inv.issueDate || "").replace(/-/g, "/"),
          "売掛金",
          t.grandTotal,
          "売上高",
          t.sub8 > 0 ? "課税売上 10%/8%混在" : "課税売上 10%",
          t.grandTotal,
          `${inv.clientName} ${inv.subject}（${inv.docNo}）`,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      `mf-seikyusho-journal-${getTodayStr()}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`売掛仕訳CSV（${targets.length}件）を出力しました`)
  }

  function exportJson() {
    downloadBlob(
      serializeState(),
      `mf-seikyusho-backup-${getTodayStr()}.json`,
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
        const normalized = normalizeLoadedData(JSON.parse(String(reader.result || "")))
        if (!normalized) {
          showToast("このアプリのJSON形式ではありません")
          return
        }
        if (!window.confirm(`JSONから ${normalized.invoices.length} 件の請求書を復元しますか？`)) {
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
    updateLivePreview()
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })
    document.getElementById("headerNewBtn").addEventListener("click", () => resetForm(true))

    // Storage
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
    ;["filterSearch", "filterMonth", "filterSort"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderList)
      document.getElementById(id).addEventListener("change", renderList)
    })
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      document.getElementById("filterSearch").value = ""
      document.getElementById("filterMonth").value = ""
      document.getElementById("filterSort").value = "issueDesc"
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

    // List Actions
    const onListAction = (ev) => {
      const btn = ev.target.closest("button[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      const inv = state.invoices.find((i) => i.id === id)
      if (!inv) return

      if (action === "reconcile") {
        const t = calcInvoiceTotals(inv.items)
        inv.paidAmount = t.grandTotal
        inv.paidDate = getTodayStr()
        inv.status = "入金済"
        persistState()
        renderAll()
        showToast(`「${inv.docNo}」を全額入金消込（${formatYen(t.grandTotal)}）しました`)
      } else if (action === "print") {
        printInvoiceObject(inv)
      } else if (action === "edit") {
        openEditForm(id)
      } else if (action === "duplicate") {
        const copy = {
          ...inv,
          id: `inv-${Date.now()}`,
          docNo: `${inv.docNo}-COPY`,
          status: "下書き",
          paidAmount: 0,
          paidDate: "",
          items: inv.items.map((it) => ({ ...it })),
        }
        state.invoices.unshift(copy)
        persistState()
        renderAll()
        showToast("請求書を複製しました")
      } else if (action === "delete") {
        if (!window.confirm(`請求書「${inv.docNo}（${inv.clientName}）」を削除しますか？`)) return
        state.invoices = state.invoices.filter((i) => i.id !== id)
        persistState()
        renderAll()
        showToast("請求書を削除しました")
      }
    }
    document.getElementById("invoiceTableBody").addEventListener("click", onListAction)
    document.getElementById("invoiceMobileCards").addEventListener("click", onListAction)

    // Form
    document.getElementById("invoiceForm").addEventListener("submit", handleFormSubmit)
    document.getElementById("formResetBtn").addEventListener("click", () => resetForm(false))
    document.getElementById("formCancelBtn").addEventListener("click", () => switchTab("list"))
    document.getElementById("selectClientPreset").addEventListener("change", (ev) => {
      if (ev.target.value) {
        document.getElementById("inputClientName").value = ev.target.value
        updateLivePreview()
      }
    })
    document.getElementById("addItemRowBtn").addEventListener("click", () => {
      draftItems.push({ name: "", qty: 1, unit: "式", unitPrice: 0, taxRate: 10 })
      renderDraftItems()
    })

    document.getElementById("itemRowsContainer").addEventListener("input", (ev) => {
      const row = ev.target.closest(".item-row")
      if (!row) return
      const idx = Number(row.dataset.rowIdx)
      const field = ev.target.dataset.field
      if (!field || !draftItems[idx]) return
      draftItems[idx][field] =
        field === "qty" || field === "unitPrice" || field === "taxRate"
          ? Number(ev.target.value) || 0
          : ev.target.value
      updateLivePreview()
    })

    document.getElementById("itemRowsContainer").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-remove-row]")
      if (!btn) return
      if (draftItems.length <= 1) {
        showToast("明細行は最低1行必要です")
        return
      }
      draftItems.splice(Number(btn.dataset.removeRow), 1)
      renderDraftItems()
    })
    ;[
      "inputDocNo",
      "inputIssueDate",
      "inputDueDate",
      "inputStatus",
      "inputClientName",
      "inputSubject",
      "inputPaidAmount",
      "inputPaidDate",
      "inputNotes",
    ].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateLivePreview)
      document.getElementById(id).addEventListener("change", updateLivePreview)
    })

    document
      .getElementById("btnPrintCurrent")
      .addEventListener("click", () => printInvoiceObject(collectFormInvoiceObject()))
    document
      .getElementById("btnPrintFromPreview")
      .addEventListener("click", () => printInvoiceObject(collectFormInvoiceObject()))

    // Settings
    document.getElementById("saveCompanyBtn").addEventListener("click", () => {
      state.company = {
        name: document.getElementById("compName").value.trim() || DEFAULT_COMPANY.name,
        invoiceNo: document.getElementById("compInvoiceNo").value.trim().toUpperCase(),
        address: document.getElementById("compAddress").value.trim(),
        contact: document.getElementById("compContact").value.trim(),
        bank: document.getElementById("compBank").value.trim(),
      }
      persistState()
      updateLivePreview()
      showToast("自社インボイス・振込先情報を保存しました")
    })

    document.getElementById("addClientBtn").addEventListener("click", () => {
      const inp = document.getElementById("newClientName")
      const val = inp.value.trim()
      if (!val || state.clients.includes(val)) return
      state.clients.push(val)
      inp.value = ""
      persistState()
      renderAll()
      showToast(`取引先「${val}」を追加しました`)
    })

    document.getElementById("clientList").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-del-client]")
      if (!btn) return
      state.clients.splice(Number(btn.dataset.delClient), 1)
      persistState()
      renderAll()
      showToast("取引先を削除しました")
    })

    // Data & Reset
    document.getElementById("quickLedgerCsvBtn").addEventListener("click", exportLedgerCsv)
    document.getElementById("exportLedgerCsvBtn").addEventListener("click", exportLedgerCsv)
    document
      .getElementById("exportSalesJournalCsvBtn")
      .addEventListener("click", exportSalesJournalCsv)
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
      if (
        !window.confirm(
          "請求書データをすべて削除して空にしますか？（自社情報・取引先マスタは維持されます）",
        )
      ) {
        return
      }
      state.invoices = []
      persistState()
      renderAll()
      showToast("請求書データをすべて空にしました")
    })
  }

  // Boot
  loadStateFromLocalStorage()
  bindEvents()
  renderAll()
  resetForm(false)
  initFolderConnection()
})()
