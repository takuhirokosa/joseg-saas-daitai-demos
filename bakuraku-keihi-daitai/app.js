;(() => {
  "use strict"

  const STORAGE_KEY = "bakuraku_keihi_daitai_v1"
  const IDB_NAME = "bakuraku_keihi_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"
  const AUTO_SAVE_FILE = "bakuraku-keihi-daitai-data.json"

  const STATUSES = ["上長承認待ち", "経理最終承認待ち", "最終承認済", "差戻し"]

  const DEFAULT_CATEGORIES = [
    "経費精算",
    "購買稟議",
    "外注・契約稟議",
    "出張申請",
    "交際費事前申請",
  ]

  const DEFAULT_ACCOUNTS = [
    "消耗品費",
    "旅費交通費",
    "外注費",
    "接待交際費",
    "通信費",
    "会議費",
    "新聞図書費",
    "広告宣伝費",
  ]

  const DEFAULT_APPLICANTS = ["高橋 誠", "伊藤 優子", "渡辺 大輔", "斉藤 麻衣"]
  const DEFAULT_DEPARTMENTS = ["開発部", "営業部", "マーケティング部", "管理部"]

  function createSampleRequests() {
    return [
      {
        id: "req-1001",
        reqNo: "REQ-202604-001",
        date: "2026-04-04",
        category: "購買稟議",
        applicant: "高橋 誠",
        department: "開発部",
        title: "開発チーム用 27インチ4Kモニター2台・ドック購入",
        vendor: "株式会社ビックカメラ 法人営業部",
        invoiceNo: "T4013301001234",
        account: "消耗品費",
        amount: 148000,
        reason: "4月入社のエンジニア2名分の開発環境整備。相見積もり2社比較済み。",
        attachmentMemo: "20260404_ビックカメラ見積書.pdf",
        approverComment: "上長承認済（開発部長）。経理にて予算枠・資産計上区分を確認中。",
        status: "経理最終承認待ち",
      },
      {
        id: "req-1002",
        reqNo: "REQ-202604-002",
        date: "2026-04-06",
        category: "経費精算",
        applicant: "伊藤 優子",
        department: "営業部",
        title: "東京エリア顧客訪問 出張新幹線・宿泊費精算",
        vendor: "JR東海 / ホテルメッツ東京",
        invoiceNo: "T9180001018695",
        account: "旅費交通費",
        amount: 36400,
        reason: "大手見込顧客2社への提案プレゼンに伴う1泊2日出張精算。",
        attachmentMemo: "20260406_出張領収書一式.pdf",
        approverComment: "旅費規程内・インボイス番号確認済。4月給与合算で振込予定。",
        status: "最終承認済",
      },
      {
        id: "req-1003",
        reqNo: "REQ-202604-003",
        date: "2026-04-08",
        category: "外注・契約稟議",
        applicant: "斉藤 麻衣",
        department: "マーケティング部",
        title: "採用LPデザイン・コーディング外注（フリーランス）",
        vendor: "個人事業主 中村デザイン室（免税事業者）",
        invoiceNo: "",
        account: "外注費",
        amount: 180000,
        reason: "夏採用に向けたLP刷新。納期3週間・修正2回込みの見積り。",
        attachmentMemo: "20260408_業務委託見積書.pdf",
        approverComment:
          "インボイス未登録（免税事業者）のため、経過措置80%控除および契約書の確認後に再提出願います。",
        status: "差戻し",
      },
      {
        id: "req-1004",
        reqNo: "REQ-202604-004",
        date: "2026-04-10",
        category: "経費精算",
        applicant: "渡辺 大輔",
        department: "営業部",
        title: "株式会社あおば商事 役員2名との会食費精算",
        vendor: "和食ダイニング 錦庵 名駅本店",
        invoiceNo: "T6180001054321",
        account: "接待交際費",
        amount: 28600,
        reason: "年間保守契約更新に向けた情報交換会（先方2名・自社2名、計4名）。",
        attachmentMemo: "20260410_錦庵領収書.jpg",
        approverComment: "",
        status: "上長承認待ち",
      },
      {
        id: "req-1005",
        reqNo: "REQ-202604-005",
        date: "2026-04-12",
        category: "出張申請",
        applicant: "伊藤 優子",
        department: "営業部",
        title: "大阪DX展示会 2泊3日 事前出張稟議（2名分）",
        vendor: "JR西日本 / 宿泊手配一式",
        invoiceNo: "T5120001059668",
        account: "旅費交通費",
        amount: 64000,
        reason: "ブース運営・商談対応のため営業2名で参加。5万円以上のため2段階承認対象。",
        attachmentMemo: "20260412_展示会出張行程表.pdf",
        approverComment: "",
        status: "上長承認待ち",
      },
      {
        id: "req-1006",
        reqNo: "REQ-202604-006",
        date: "2026-04-14",
        category: "経費精算",
        applicant: "高橋 誠",
        department: "開発部",
        title: "社内輪読会用 技術書籍5冊購入",
        vendor: "丸善 名古屋本店",
        invoiceNo: "T2010001128899",
        account: "新聞図書費",
        amount: 16500,
        reason: "AI実装・セキュリティ設計のチーム学習用書籍。社内本棚で共有。",
        attachmentMemo: "20260414_丸善レシート.jpg",
        approverComment: "承認済。領収書原本受領完了。",
        status: "最終承認済",
      },
    ]
  }

  function createDefaultState() {
    return {
      version: 1,
      twoStepThreshold: 50000,
      categories: [...DEFAULT_CATEGORIES],
      accounts: [...DEFAULT_ACCOUNTS],
      applicants: [...DEFAULT_APPLICANTS],
      departments: [...DEFAULT_DEPARTMENTS],
      requests: createSampleRequests(),
    }
  }

  let state = createDefaultState()
  let selectedStatusChip = ""
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let toastTimer = null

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

  function isValidInvoiceNo(val) {
    return /^T\d{13}$/.test((val || "").trim().toUpperCase())
  }

  function requiresTwoSteps(amount) {
    return (Number(amount) || 0) >= state.twoStepThreshold
  }

  function getStatusBadgeClass(status) {
    if (status === "上長承認待ち") return "badge-step1"
    if (status === "経理最終承認待ち") return "badge-step2"
    if (status === "最終承認済") return "badge-approved"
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

  // IndexedDB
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
        app: "bakuraku-keihi-daitai",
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
    if (!raw || !Array.isArray(raw.requests)) return null
    return {
      version: 1,
      twoStepThreshold: Math.max(1000, Number(raw.twoStepThreshold) || 50000),
      categories:
        Array.isArray(raw.categories) && raw.categories.length > 0
          ? raw.categories
          : [...DEFAULT_CATEGORIES],
      accounts:
        Array.isArray(raw.accounts) && raw.accounts.length > 0
          ? raw.accounts
          : [...DEFAULT_ACCOUNTS],
      applicants:
        Array.isArray(raw.applicants) && raw.applicants.length > 0
          ? raw.applicants
          : [...DEFAULT_APPLICANTS],
      departments:
        Array.isArray(raw.departments) && raw.departments.length > 0
          ? raw.departments
          : [...DEFAULT_DEPARTMENTS],
      requests: raw.requests.map((r, i) => ({
        id: r.id || `req-${Date.now()}-${i}`,
        reqNo: r.reqNo || `REQ-${i + 1}`,
        date: r.date || getTodayStr(),
        category: r.category || DEFAULT_CATEGORIES[0],
        applicant: r.applicant || DEFAULT_APPLICANTS[0],
        department: r.department || DEFAULT_DEPARTMENTS[0],
        title: r.title || "無題の申請",
        vendor: r.vendor || "",
        invoiceNo: (r.invoiceNo || "").trim().toUpperCase(),
        account: r.account || DEFAULT_ACCOUNTS[0],
        amount: Math.max(0, Math.round(Number(r.amount) || 0)),
        reason: r.reason || "",
        attachmentMemo: r.attachmentMemo || "",
        approverComment: r.approverComment || "",
        status: STATUSES.includes(r.status) ? r.status : "上長承認待ち",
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

  function populateSelects() {
    const fill = (id, list, allLabel) => {
      const sel = document.getElementById(id)
      const prev = sel.value
      sel.innerHTML =
        (allLabel ? `<option value="">${escapeHtml(allLabel)}</option>` : "") +
        list.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("")
      if (list.includes(prev)) sel.value = prev
    }

    fill("filterCategory", state.categories, "すべての種別")
    fill("inputCategory", state.categories, null)
    fill("inputStatus", STATUSES, null)
    fill("inputApplicant", state.applicants, null)
    fill("inputDept", state.departments, null)
    fill("inputAccount", state.accounts, null)
  }

  function renderStatusChips() {
    const counts = { "": state.requests.length }
    STATUSES.forEach((s) => {
      counts[s] = state.requests.filter((r) => r.status === s).length
    })
    const items = [
      { key: "", label: `すべて (${counts[""]})` },
      ...STATUSES.map((s) => ({ key: s, label: `${s} (${counts[s]})` })),
    ]
    document.getElementById("statusChips").innerHTML = items
      .map(
        (it) =>
          `<button type="button" class="chip ${selectedStatusChip === it.key ? "active" : ""}" data-status="${escapeHtml(it.key)}">${escapeHtml(it.label)}</button>`,
      )
      .join("")
  }

  function getFilteredRequests() {
    const q = (document.getElementById("filterSearch").value || "").trim().toLowerCase()
    const cat = document.getElementById("filterCategory").value
    const inv = document.getElementById("filterInvoice").value
    const sort = document.getElementById("filterSort").value

    const list = state.requests.filter((r) => {
      if (selectedStatusChip && r.status !== selectedStatusChip) return false
      if (cat && r.category !== cat) return false
      if (inv === "ok" && !isValidInvoiceNo(r.invoiceNo)) return false
      if (inv === "missing" && isValidInvoiceNo(r.invoiceNo)) return false
      if (q) {
        const hay = [
          r.reqNo,
          r.title,
          r.vendor,
          r.applicant,
          r.department,
          r.category,
          r.account,
          r.invoiceNo,
          r.reason,
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    list.sort((a, b) => {
      if (sort === "amountDesc") return (b.amount || 0) - (a.amount || 0)
      if (sort === "dateAsc") return (a.date || "").localeCompare(b.date || "")
      return (b.date || "").localeCompare(a.date || "")
    })
    return list
  }

  function renderList() {
    const filtered = getFilteredRequests()

    const totalAmount = filtered.reduce((s, r) => s + r.amount, 0)
    const pendingList = filtered.filter(
      (r) => r.status === "上長承認待ち" || r.status === "経理最終承認待ち",
    )
    const pendingAmount = pendingList.reduce((s, r) => s + r.amount, 0)
    const approvedList = filtered.filter((r) => r.status === "最終承認済")
    const approvedAmount = approvedList.reduce((s, r) => s + r.amount, 0)
    const alertList = filtered.filter(
      (r) => !isValidInvoiceNo(r.invoiceNo) || r.status === "差戻し",
    )

    document.getElementById("kpiCount").textContent = `${filtered.length}件`
    document.getElementById("kpiCountSub").textContent = `申請総額 ${formatYen(totalAmount)}`
    document.getElementById("kpiPendingCount").textContent = `${pendingList.length}件`
    document.getElementById("kpiPendingSub").textContent = `承認待ち ${formatYen(pendingAmount)}`
    document.getElementById("kpiApprovedAmount").textContent = formatYen(approvedAmount)
    document.getElementById("kpiApprovedSub").textContent = `最終承認済 ${approvedList.length}件`
    document.getElementById("kpiAlertCount").textContent = `${alertList.length}件`
    document.getElementById("listCountText").textContent =
      `${filtered.length}件表示 / 全${state.requests.length}件`

    const tbody = document.getElementById("requestTableBody")
    const mobile = document.getElementById("requestMobileCards")
    const empty = document.getElementById("requestEmptyState")

    if (filtered.length === 0) {
      tbody.innerHTML = ""
      mobile.innerHTML = ""
      empty.classList.remove("hidden")
      return
    }
    empty.classList.add("hidden")

    const buildActionButtons = (r) => {
      const twoStep = requiresTwoSteps(r.amount)
      let approveBtn = ""
      if (r.status === "上長承認待ち") {
        approveBtn = twoStep
          ? `<button type="button" class="btn btn-xs btn-accent" data-action="step1" data-id="${escapeHtml(r.id)}">上長承認→経理へ</button>`
          : `<button type="button" class="btn btn-xs btn-success" data-action="final" data-id="${escapeHtml(r.id)}">承認完了</button>`
      } else if (r.status === "経理最終承認待ち") {
        approveBtn = `<button type="button" class="btn btn-xs btn-success" data-action="final" data-id="${escapeHtml(r.id)}">最終承認</button>`
      }
      const rejectBtn =
        r.status === "上長承認待ち" || r.status === "経理最終承認待ち"
          ? `<button type="button" class="btn btn-xs btn-warning" data-action="reject" data-id="${escapeHtml(r.id)}">差戻し</button>`
          : ""
      return `
        ${approveBtn}
        ${rejectBtn}
        <button type="button" class="btn btn-xs" data-action="edit" data-id="${escapeHtml(r.id)}">編集</button>
        <button type="button" class="btn btn-xs" data-action="duplicate" data-id="${escapeHtml(r.id)}">複製</button>
        <button type="button" class="btn btn-xs btn-danger" data-action="delete" data-id="${escapeHtml(r.id)}">削除</button>
      `
    }

    tbody.innerHTML = filtered
      .map((r) => {
        const invOk = isValidInvoiceNo(r.invoiceNo)
        const invBadge = invOk
          ? `<span class="badge badge-inv-ok">適格 ${escapeHtml(r.invoiceNo)}</span>`
          : `<span class="badge badge-inv-none">T番号未登録・要確認</span>`
        const routeText = requiresTwoSteps(r.amount)
          ? "2段階決裁（上長→経理）"
          : "1段階決裁（上長）"
        return `
          <tr>
            <td>
              <div class="cell-main">${escapeHtml(r.reqNo)}</div>
              <div class="cell-sub">${escapeHtml(r.date)} ／ ${escapeHtml(r.applicant)}（${escapeHtml(r.department)}）</div>
            </td>
            <td>
              <div><span class="badge badge-cat">${escapeHtml(r.category)}</span></div>
              <div class="cell-main">${escapeHtml(r.title)}</div>
              <div class="cell-sub">取引先：${escapeHtml(r.vendor)} ${r.attachmentMemo ? `／ 📎 ${escapeHtml(r.attachmentMemo)}` : ""}</div>
              ${r.approverComment ? `<div class="cell-sub">💬 ${escapeHtml(r.approverComment)}</div>` : ""}
            </td>
            <td>
              <div class="cell-main">${escapeHtml(r.account)}</div>
              <div>${invBadge}</div>
            </td>
            <td class="num">
              <div class="cell-main">${formatYen(r.amount)}</div>
            </td>
            <td>
              <div><span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status)}</span></div>
              <div class="cell-sub">${routeText}</div>
            </td>
            <td><div class="btn-row">${buildActionButtons(r)}</div></td>
          </tr>
        `
      })
      .join("")

    mobile.innerHTML = filtered
      .map((r) => {
        const invOk = isValidInvoiceNo(r.invoiceNo)
        const invBadge = invOk
          ? `<span class="badge badge-inv-ok">適格 ${escapeHtml(r.invoiceNo)}</span>`
          : `<span class="badge badge-inv-none">T番号要確認</span>`
        const routeText = requiresTwoSteps(r.amount) ? "2段階決裁" : "1段階決裁"
        return `
          <article class="req-card">
            <div class="req-card-top">
              <div>
                <span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
                <span class="badge badge-cat">${escapeHtml(r.category)}</span>
              </div>
              <div class="req-card-amount">${formatYen(r.amount)}</div>
            </div>
            <div class="cell-main">${escapeHtml(r.title)}</div>
            <div class="cell-sub">${escapeHtml(r.vendor)} ／ ${invBadge}</div>
            ${r.approverComment ? `<div class="cell-sub">💬 ${escapeHtml(r.approverComment)}</div>` : ""}
            <div class="req-card-meta">
              <span>${escapeHtml(r.reqNo)}</span>
              <span>📅 ${escapeHtml(r.date)}</span>
              <span>👤 ${escapeHtml(r.applicant)}</span>
              <span>🏷️ ${escapeHtml(r.account)}</span>
              <span>🔀 ${routeText}</span>
            </div>
            <div class="btn-row">${buildActionButtons(r)}</div>
          </article>
        `
      })
      .join("")
  }

  // Form Helpers
  function updateFormHelpers() {
    const invVal = (document.getElementById("inputInvoiceNo").value || "").trim().toUpperCase()
    const amount = Number(document.getElementById("inputAmount").value) || 0

    const hint = document.getElementById("invoiceHint")
    hint.classList.remove("is-ok", "is-err")
    if (!invVal) {
      hint.textContent = "未入力：免税事業者またはインボイス未確認として警告バッジが付きます。"
    } else if (isValidInvoiceNo(invVal)) {
      hint.textContent = "OK：T＋13桁の形式を満たしています。"
      hint.classList.add("is-ok")
    } else {
      hint.textContent = "形式エラー：半角T＋数字13桁で入力してください。"
      hint.classList.add("is-err")
    }

    const twoStep = requiresTwoSteps(amount)
    document.getElementById("routePreview").innerHTML = twoStep
      ? `<strong>自動判定された承認ルート：2段階決裁（上長承認 → 経理・役員最終承認）</strong><br />申請金額が基準額（${formatYen(state.twoStepThreshold)}）以上のため、経理の最終確認が必要です。`
      : `<strong>自動判定された承認ルート：1段階決裁（上長承認で完了）</strong><br />申請金額が基準額（${formatYen(state.twoStepThreshold)}）未満のため、上長承認のみで完了できます。`
  }

  function resetForm(goTab = false) {
    const today = getTodayStr()
    const seq = String(state.requests.length + 1).padStart(3, "0")
    document.getElementById("editId").value = ""
    document.getElementById("formTitle").textContent = "新規 稟議・経費申請の起票"
    document.getElementById("formSubmitBtn").textContent = "この内容で申請・保存する"
    document.getElementById("inputReqNo").value = `REQ-${today.slice(0, 7).replace("-", "")}-${seq}`
    document.getElementById("inputDate").value = today
    if (state.categories.length > 0)
      document.getElementById("inputCategory").value = state.categories[0]
    document.getElementById("inputStatus").value = "上長承認待ち"
    if (state.applicants.length > 0)
      document.getElementById("inputApplicant").value = state.applicants[0]
    if (state.departments.length > 0)
      document.getElementById("inputDept").value = state.departments[0]
    if (state.accounts.length > 0) document.getElementById("inputAccount").value = state.accounts[0]
    document.getElementById("inputTitle").value = ""
    document.getElementById("inputVendor").value = ""
    document.getElementById("inputInvoiceNo").value = ""
    document.getElementById("inputAmount").value = ""
    document.getElementById("inputReason").value = ""
    document.getElementById("inputAttachmentMemo").value = ""
    document.getElementById("inputApproverComment").value = ""
    updateFormHelpers()
    if (goTab) switchTab("form")
  }

  function openEditForm(id) {
    const r = state.requests.find((x) => x.id === id)
    if (!r) return
    document.getElementById("editId").value = r.id
    document.getElementById("formTitle").textContent = `申請の編集（${r.reqNo}）`
    document.getElementById("formSubmitBtn").textContent = "変更を保存する"
    document.getElementById("inputReqNo").value = r.reqNo
    document.getElementById("inputDate").value = r.date
    document.getElementById("inputCategory").value = r.category
    document.getElementById("inputStatus").value = r.status
    document.getElementById("inputApplicant").value = r.applicant
    document.getElementById("inputDept").value = r.department
    document.getElementById("inputTitle").value = r.title
    document.getElementById("inputVendor").value = r.vendor
    document.getElementById("inputInvoiceNo").value = r.invoiceNo
    document.getElementById("inputAccount").value = r.account
    document.getElementById("inputAmount").value = String(r.amount)
    document.getElementById("inputReason").value = r.reason
    document.getElementById("inputAttachmentMemo").value = r.attachmentMemo
    document.getElementById("inputApproverComment").value = r.approverComment
    updateFormHelpers()
    switchTab("form")
  }

  function handleFormSubmit(ev) {
    ev.preventDefault()
    const date = document.getElementById("inputDate").value
    const title = document.getElementById("inputTitle").value.trim()
    const vendor = document.getElementById("inputVendor").value.trim()
    const amount = Math.round(Number(document.getElementById("inputAmount").value) || 0)
    const invoiceNo = document.getElementById("inputInvoiceNo").value.trim().toUpperCase()

    if (!date || !title || !vendor || amount <= 0) {
      showToast("必須項目（申請日・件名・取引先・金額）を入力してください")
      return
    }
    if (invoiceNo && !isValidInvoiceNo(invoiceNo)) {
      showToast("インボイス番号は半角T＋数字13桁、または空欄にしてください")
      return
    }

    const editId = document.getElementById("editId").value
    const record = {
      id: editId || `req-${Date.now()}`,
      reqNo: document.getElementById("inputReqNo").value.trim() || `REQ-${Date.now()}`,
      date,
      category: document.getElementById("inputCategory").value,
      applicant: document.getElementById("inputApplicant").value,
      department: document.getElementById("inputDept").value,
      title,
      vendor,
      invoiceNo,
      account: document.getElementById("inputAccount").value,
      amount,
      reason: document.getElementById("inputReason").value.trim(),
      attachmentMemo: document.getElementById("inputAttachmentMemo").value.trim(),
      approverComment: document.getElementById("inputApproverComment").value.trim(),
      status: document.getElementById("inputStatus").value,
    }

    if (editId) {
      const idx = state.requests.findIndex((x) => x.id === editId)
      if (idx >= 0) state.requests[idx] = record
      showToast(`申請「${record.reqNo}」を更新しました`)
    } else {
      state.requests.unshift(record)
      showToast(`新規申請「${record.reqNo}」を起票しました`)
    }

    persistState()
    renderAll()
    resetForm(false)
    switchTab("list")
  }

  // Settings
  function renderSettings() {
    document.getElementById("settingTwoStepThreshold").value = String(state.twoStepThreshold)

    const renderTagList = (id, list, delType) => {
      document.getElementById(id).innerHTML = list
        .map(
          (v, idx) => `
          <li class="tag-item">
            <span>${escapeHtml(v)}</span>
            <button type="button" class="btn btn-xs btn-danger" data-del-type="${delType}" data-idx="${idx}">削除</button>
          </li>
        `,
        )
        .join("")
    }
    renderTagList("categoryList", state.categories, "category")
    renderTagList("accountList", state.accounts, "account")
    renderTagList("applicantList", state.applicants, "applicant")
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

  function exportApprovedCsv() {
    const rows = state.requests.filter((r) => r.status === "最終承認済")
    if (rows.length === 0) {
      showToast("最終承認済の申請がありません")
      return
    }
    const header = [
      "申請番号",
      "取引日",
      "借方勘定科目",
      "借方部門",
      "借方金額(円)",
      "貸方勘定科目",
      "貸方金額(円)",
      "摘要",
      "インボイス番号",
      "証憑メモ",
    ]
    const lines = [header.map(csvCell).join(",")]
    rows.forEach((r) => {
      lines.push(
        [
          r.reqNo,
          (r.date || "").replace(/-/g, "/"),
          r.account,
          r.department,
          r.amount,
          "未払金",
          r.amount,
          `${r.vendor} ${r.title}（${r.applicant}）`,
          r.invoiceNo || "未登録",
          r.attachmentMemo,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      `bakuraku-approved-journal-${getTodayStr()}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`最終承認済 仕訳CSV（${rows.length}件）を出力しました`)
  }

  function exportAllLedgerCsv() {
    if (state.requests.length === 0) {
      showToast("出力対象の申請がありません")
      return
    }
    const header = [
      "申請番号",
      "申請日",
      "ステータス",
      "決裁ルート",
      "申請種別",
      "申請者",
      "部署",
      "件名",
      "取引先",
      "インボイス番号",
      "インボイス判定",
      "勘定科目",
      "金額(円)",
      "申請理由",
      "承認者コメント",
    ]
    const lines = [header.map(csvCell).join(",")]
    state.requests.forEach((r) => {
      lines.push(
        [
          r.reqNo,
          r.date,
          r.status,
          requiresTwoSteps(r.amount) ? "2段階決裁" : "1段階決裁",
          r.category,
          r.applicant,
          r.department,
          r.title,
          r.vendor,
          r.invoiceNo,
          isValidInvoiceNo(r.invoiceNo) ? "適格形式OK" : "未登録/要確認",
          r.account,
          r.amount,
          r.reason,
          r.approverComment,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      `bakuraku-requests-ledger-${getTodayStr()}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`全申請インボイス台帳CSV（${state.requests.length}件）を出力しました`)
  }

  function exportJson() {
    downloadBlob(
      serializeState(),
      `bakuraku-keihi-backup-${getTodayStr()}.json`,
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
        if (!window.confirm(`JSONから ${normalized.requests.length} 件の申請を復元しますか？`)) {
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
    ;["filterSearch", "filterCategory", "filterInvoice", "filterSort"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderList)
      document.getElementById(id).addEventListener("change", renderList)
    })
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      document.getElementById("filterSearch").value = ""
      document.getElementById("filterCategory").value = ""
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

    // List Actions
    const onListAction = (ev) => {
      const btn = ev.target.closest("button[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      const r = state.requests.find((x) => x.id === id)
      if (!r) return

      if (action === "step1") {
        r.status = "経理最終承認待ち"
        r.approverComment = r.approverComment || "上長承認済（経理最終確認へ回付）"
        persistState()
        renderAll()
        showToast(`「${r.reqNo}」を上長承認し、経理最終承認へ進めました`)
      } else if (action === "final") {
        r.status = "最終承認済"
        r.approverComment = r.approverComment || "最終承認済（仕訳出力対象）"
        persistState()
        renderAll()
        showToast(`「${r.reqNo}」を最終承認しました`)
      } else if (action === "reject") {
        const msg = window.prompt("差戻し理由を入力してください（任意）", r.approverComment || "")
        if (msg === null) return
        r.status = "差戻し"
        r.approverComment = msg.trim() || "内容確認のため差戻し"
        persistState()
        renderAll()
        showToast(`「${r.reqNo}」を差戻しました`)
      } else if (action === "edit") {
        openEditForm(id)
      } else if (action === "duplicate") {
        const copy = {
          ...r,
          id: `req-${Date.now()}`,
          reqNo: `${r.reqNo}-COPY`,
          status: "上長承認待ち",
          approverComment: "",
        }
        state.requests.unshift(copy)
        persistState()
        renderAll()
        showToast("申請データを複製しました")
      } else if (action === "delete") {
        if (!window.confirm(`申請「${r.reqNo}（${r.title}）」を削除しますか？`)) return
        state.requests = state.requests.filter((x) => x.id !== id)
        persistState()
        renderAll()
        showToast("申請データを削除しました")
      }
    }
    document.getElementById("requestTableBody").addEventListener("click", onListAction)
    document.getElementById("requestMobileCards").addEventListener("click", onListAction)

    // Form
    document.getElementById("requestForm").addEventListener("submit", handleFormSubmit)
    document.getElementById("formResetBtn").addEventListener("click", () => resetForm(false))
    document.getElementById("formCancelBtn").addEventListener("click", () => switchTab("list"))
    ;["inputInvoiceNo", "inputAmount"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateFormHelpers)
    })

    // Settings
    document.getElementById("saveThresholdBtn").addEventListener("click", () => {
      state.twoStepThreshold = Math.max(
        1000,
        Number(document.getElementById("settingTwoStepThreshold").value) || 50000,
      )
      persistState()
      renderAll()
      showToast(`2段階承認の基準額を ${formatYen(state.twoStepThreshold)} に保存しました`)
    })

    document.getElementById("addCategoryBtn").addEventListener("click", () => {
      const inp = document.getElementById("newCategoryInput")
      const val = inp.value.trim()
      if (!val || state.categories.includes(val)) return
      state.categories.push(val)
      inp.value = ""
      persistState()
      renderAll()
      showToast(`申請種別「${val}」を追加しました`)
    })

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

    document.getElementById("panel-settings").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-del-type]")
      if (!btn) return
      const type = btn.dataset.delType
      const idx = Number(btn.dataset.idx)
      if (type === "category" && state.categories.length > 1) state.categories.splice(idx, 1)
      else if (type === "account" && state.accounts.length > 1) state.accounts.splice(idx, 1)
      else if (type === "applicant" && state.applicants.length > 1) state.applicants.splice(idx, 1)
      else {
        showToast("最低1件は残す必要があります")
        return
      }
      persistState()
      renderAll()
      showToast("マスタ項目を削除しました")
    })

    // Data & Reset
    document.getElementById("quickCsvBtn").addEventListener("click", exportApprovedCsv)
    document.getElementById("exportApprovedCsvBtn").addEventListener("click", exportApprovedCsv)
    document.getElementById("exportAllLedgerCsvBtn").addEventListener("click", exportAllLedgerCsv)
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
      if (!window.confirm("申請データをすべて削除して空にしますか？（マスタ設定は維持されます）")) {
        return
      }
      state.requests = []
      persistState()
      renderAll()
      showToast("申請データをすべて空にしました")
    })
  }

  // Boot
  loadStateFromLocalStorage()
  bindEvents()
  renderAll()
  resetForm(false)
  initFolderConnection()
})()
