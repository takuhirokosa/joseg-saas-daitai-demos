;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_craftbank_office_daitai_v1"
  const FS_DB_NAME = "craftbank-office-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "craftbank-office-daitai-data.json"

  const PROJECT_STATUS_META = {
    estimating: { label: "見積中", badgeClass: "badge-muted" },
    scheduled: { label: "着工前", badgeClass: "badge-info" },
    in_progress: { label: "施工中", badgeClass: "badge-warning" },
    completed: { label: "完工済", badgeClass: "badge-success" },
    billed: { label: "請求済", badgeClass: "badge-success" },
  }

  const COST_CATEGORY_LABELS = {
    subcontract: "外注費",
    material: "材料費",
    labor: "労務費",
    expense: "現場経費",
  }

  const PAY_STATUS_META = {
    unbilled: { label: "請求待ち", badgeClass: "badge-muted" },
    scheduled: { label: "支払予定（請求済）", badgeClass: "badge-warning" },
    paid: { label: "支払済", badgeClass: "badge-success" },
  }

  function getTodayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function getCurrentMonthKey() {
    return new Date().toISOString().slice(0, 7)
  }

  function addMonthsKey(offset) {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() + offset)
    return d.toISOString().slice(0, 7)
  }

  function createSampleProjects() {
    const today = getTodayIso()
    const thisMonth = getCurrentMonthKey()
    const nextMonth = addMonthsKey(1)
    return [
      {
        id: "pj-1",
        code: "K26-011",
        name: "名古屋市中区・オフィスビル4F内装改修工事",
        clientName: "株式会社名城商事",
        manager: "現場監督・山本",
        status: "in_progress",
        contractYen: 4800000,
        targetMarginRate: 28,
        startDate: `${thisMonth}-02`,
        endDate: `${nextMonth}-20`,
        billingMonth: nextMonth,
        notes: "夜間搬入あり。照明器具の納期遅延に注意し、電気班と工程調整中。",
        updatedAt: today,
      },
      {
        id: "pj-2",
        code: "K26-014",
        name: "一宮市・木造戸建 外壁塗装＆屋根カバー工法",
        clientName: "加藤 茂樹 様",
        manager: "現場監督・小林",
        status: "completed",
        contractYen: 1950000,
        targetMarginRate: 30,
        startDate: `${thisMonth}-01`,
        endDate: `${thisMonth}-24`,
        billingMonth: thisMonth,
        notes: "足場解体まで完了。施主最終立会いOK。月末に完了請求書を発行予定。",
        updatedAt: today,
      },
      {
        id: "pj-3",
        code: "K26-018",
        name: "岡崎市・食品工場 冷凍冷蔵空調設備更新工事",
        clientName: "三河フードプロセス(株)",
        manager: "現場監督・佐々木",
        status: "in_progress",
        contractYen: 6400000,
        targetMarginRate: 25,
        startDate: `${thisMonth}-05`,
        endDate: `${nextMonth}-15`,
        billingMonth: nextMonth,
        notes: "追加工事（ダクト断熱やり替え）で外注原価が上昇。追加見積の承認交渉中。",
        updatedAt: today,
      },
      {
        id: "pj-4",
        code: "K26-021",
        name: "春日井市・歯科クリニック新規開業 内装・給排水工事",
        clientName: "医療法人さくら歯科",
        manager: "現場監督・山本",
        status: "scheduled",
        contractYen: 8200000,
        targetMarginRate: 28,
        startDate: `${nextMonth}-01`,
        endDate: `${addMonthsKey(2)}-25`,
        billingMonth: addMonthsKey(2),
        notes: "着工前打合せ完了。医療機器搬入前の床下配管図面を確定済。",
        updatedAt: today,
      },
      {
        id: "pj-5",
        code: "K26-023",
        name: "刈谷市・賃貸マンション共用部LED化＆屋上防水工事",
        clientName: "刈谷プロパティ管理(有)",
        manager: "現場監督・小林",
        status: "billed",
        contractYen: 3100000,
        targetMarginRate: 30,
        startDate: `${addMonthsKey(-1)}-10`,
        endDate: `${thisMonth}-10`,
        billingMonth: thisMonth,
        notes: "完了報告書と請求書を送付済。翌月末に入金予定。",
        updatedAt: today,
      },
      {
        id: "pj-6",
        code: "K26-025",
        name: "豊田市・物流倉庫 電動シャッター交換＆動力電源増設",
        clientName: "中部ロジスティクス(株)",
        manager: "現場監督・佐々木",
        status: "estimating",
        contractYen: 2650000,
        targetMarginRate: 25,
        startDate: `${nextMonth}-10`,
        endDate: `${nextMonth}-28`,
        billingMonth: addMonthsKey(2),
        notes: "相見積もり中。協力会社2社から資材・施工見積を回収済。",
        updatedAt: today,
      },
    ]
  }

  function createSampleCosts() {
    const thisMonth = getCurrentMonthKey()
    const nextMonth = addMonthsKey(1)
    return [
      {
        id: "cs-1",
        projectId: "pj-1",
        category: "subcontract",
        vendorName: "尾張内装ワークス",
        itemName: "軽鉄・ボード・クロス貼替一式",
        amountYen: 1850000,
        payMonth: nextMonth,
        payStatus: "scheduled",
        invoiceChecked: true,
        memo: "請求書受領済（20日締め翌月末払い）",
      },
      {
        id: "cs-2",
        projectId: "pj-1",
        category: "subcontract",
        vendorName: "東海電設工業(株)",
        itemName: "LED照明・LAN配線改修工事",
        amountYen: 1120000,
        payMonth: nextMonth,
        payStatus: "unbilled",
        invoiceChecked: false,
        memo: "完工後に出来高検収して請求受領予定",
      },
      {
        id: "cs-3",
        projectId: "pj-1",
        category: "material",
        vendorName: "愛知資材リース(株)",
        itemName: "床タイルカーペット・養生資材",
        amountYen: 380000,
        payMonth: thisMonth,
        payStatus: "paid",
        invoiceChecked: true,
        memo: "納品書と照合済・振込完了",
      },
      {
        id: "cs-4",
        projectId: "pj-2",
        category: "subcontract",
        vendorName: "三河塗装建装(有)",
        itemName: "外壁シリコン塗装・シーリング打替",
        amountYen: 840000,
        payMonth: thisMonth,
        payStatus: "scheduled",
        invoiceChecked: true,
        memo: "請求書照合済・今月末振込予約",
      },
      {
        id: "cs-5",
        projectId: "pj-2",
        category: "subcontract",
        vendorName: "名古屋足場仮設(株)",
        itemName: "クサビ式足場架設・解体（180㎡）",
        amountYen: 260000,
        payMonth: thisMonth,
        payStatus: "paid",
        invoiceChecked: true,
        memo: "解体完了確認後、支払済",
      },
      {
        id: "cs-6",
        projectId: "pj-2",
        category: "material",
        vendorName: "愛知資材リース(株)",
        itemName: "ガルバリウム屋根材・副資材",
        amountYen: 230000,
        payMonth: thisMonth,
        payStatus: "scheduled",
        invoiceChecked: true,
        memo: "納品書突合OK",
      },
      {
        id: "cs-7",
        projectId: "pj-3",
        category: "subcontract",
        vendorName: "中部空調設備(株)",
        itemName: "業務用パッケージ空調機入替・冷媒配管",
        amountYen: 3950000,
        payMonth: nextMonth,
        payStatus: "scheduled",
        invoiceChecked: true,
        memo: "中間請求分＋追加工事見込を計上",
      },
      {
        id: "cs-8",
        projectId: "pj-3",
        category: "subcontract",
        vendorName: "東海電設工業(株)",
        itemName: "動力盤改修・制御盤配線工事",
        amountYen: 1180000,
        payMonth: nextMonth,
        payStatus: "unbilled",
        invoiceChecked: false,
        memo: "ダクト断熱追加分により原価圧迫中（要追加見積）",
      },
      {
        id: "cs-9",
        projectId: "pj-3",
        category: "expense",
        vendorName: "名古屋足場仮設(株)",
        itemName: "クレーン揚重・高所作業車手配",
        amountYen: 340000,
        payMonth: thisMonth,
        payStatus: "scheduled",
        invoiceChecked: false,
        memo: "請求書到着待ち",
      },
      {
        id: "cs-10",
        projectId: "pj-4",
        category: "subcontract",
        vendorName: "尾張内装ワークス",
        itemName: "診察室造作・パーテーション施工（見積）",
        amountYen: 3400000,
        payMonth: addMonthsKey(2),
        payStatus: "unbilled",
        invoiceChecked: false,
        memo: "着工前発注済",
      },
      {
        id: "cs-11",
        projectId: "pj-4",
        category: "subcontract",
        vendorName: "中部空調設備(株)",
        itemName: "給排水・換気ダクト・空調工事（見積）",
        amountYen: 2350000,
        payMonth: addMonthsKey(2),
        payStatus: "unbilled",
        invoiceChecked: false,
        memo: "配管図面確定済",
      },
      {
        id: "cs-12",
        projectId: "pj-5",
        category: "subcontract",
        vendorName: "三河塗装建装(有)",
        itemName: "屋上ウレタン塗膜防水工事一式",
        amountYen: 1320000,
        payMonth: thisMonth,
        payStatus: "paid",
        invoiceChecked: true,
        memo: "保証書受領・支払完了",
      },
      {
        id: "cs-13",
        projectId: "pj-5",
        category: "subcontract",
        vendorName: "東海電設工業(株)",
        itemName: "共用廊下・階段LED器具交換",
        amountYen: 690000,
        payMonth: thisMonth,
        payStatus: "scheduled",
        invoiceChecked: true,
        memo: "今月末振込予定",
      },
      {
        id: "cs-14",
        projectId: "pj-6",
        category: "material",
        vendorName: "愛知資材リース(株)",
        itemName: "電動重量シャッター本体一式（見積）",
        amountYen: 1280000,
        payMonth: nextMonth,
        payStatus: "unbilled",
        invoiceChecked: false,
        memo: "受注確定後に正式発注予定",
      },
      {
        id: "cs-15",
        projectId: "pj-6",
        category: "subcontract",
        vendorName: "東海電設工業(株)",
        itemName: "動力電源増設・ブレーカー取付（見積）",
        amountYen: 640000,
        payMonth: nextMonth,
        payStatus: "unbilled",
        invoiceChecked: false,
        memo: "現場調査済",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "projects",
      projects: createSampleProjects(),
      costs: createSampleCosts(),
      selectedCostProjectId: "pj-1",
      filters: {
        projectQuery: "",
        projectStatus: "all",
        vendorQuery: "",
        vendorPayStatus: "all",
        vendorMonth: "all",
      },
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
        filters: {
          ...base.filters,
          ...(parsed.filters || {}),
        },
        projects: Array.isArray(parsed.projects) ? parsed.projects : base.projects,
        costs: Array.isArray(parsed.costs) ? parsed.costs : base.costs,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for FileSystemDirectoryHandle persistence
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
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.projects)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // File not yet created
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

  function calcProjectProfit(project) {
    const costTotal = state.costs
      .filter((c) => c.projectId === project.id)
      .reduce((sum, c) => sum + (Number(c.amountYen) || 0), 0)
    const contract = Number(project.contractYen) || 0
    const profit = contract - costTotal
    const marginRate = contract > 0 ? Math.round((profit / contract) * 1000) / 10 : 0
    const targetRate = Number(project.targetMarginRate) || 25
    return {
      contract,
      costTotal,
      profit,
      marginRate,
      targetRate,
      isLowMargin: contract > 0 && marginRate < targetRate,
    }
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
        showToast("コピーに失敗しました。手動で選択してください。")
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

  // Folder connection handlers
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
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) {
      statusText += `（最終保存 ${lastSavedAt}）`
    }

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
              : `<span style="font-size:0.78rem;">※フォルダ自動保存はChrome/Edge対応</span>`
          }
        </div>
      </div>
    `

    const connectBtn = document.getElementById("btn-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const reconnectBtn = document.getElementById("btn-reconnect-folder")
    if (reconnectBtn) reconnectBtn.addEventListener("click", reconnectFolder)
    const disconnectBtn = document.getElementById("btn-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)
  }

  // Modal Helpers
  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openProjectModal(projectId) {
    const editing = projectId ? state.projects.find((p) => p.id === projectId) : null
    const p = editing || {
      id: "",
      code: `K26-${String(state.projects.length + 26).padStart(3, "0")}`,
      name: "",
      clientName: "",
      manager: "",
      status: "estimating",
      contractYen: 2500000,
      targetMarginRate: 28,
      startDate: getTodayIso(),
      endDate: getTodayIso(),
      billingMonth: getCurrentMonthKey(),
      notes: "",
    }

    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${editing ? "工事案件を編集" : "新しい工事案件を登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="project-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pj-code">工事番号</label>
              <input id="pj-code" class="form-input" value="${escapeHtml(p.code)}" placeholder="例：K26-030" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pj-status">進捗ステータス</label>
              <select id="pj-status" class="form-select">
                <option value="estimating" ${p.status === "estimating" ? "selected" : ""}>見積中</option>
                <option value="scheduled" ${p.status === "scheduled" ? "selected" : ""}>着工前</option>
                <option value="in_progress" ${p.status === "in_progress" ? "selected" : ""}>施工中</option>
                <option value="completed" ${p.status === "completed" ? "selected" : ""}>完工済</option>
                <option value="billed" ${p.status === "billed" ? "selected" : ""}>請求済</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="pj-name">工事案件名 *</label>
            <input id="pj-name" class="form-input" required value="${escapeHtml(p.name)}" placeholder="例：名古屋市栄・店舗内装改修工事" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pj-client">発注元（施主・元請）*</label>
              <input id="pj-client" class="form-input" required value="${escapeHtml(p.clientName)}" placeholder="例：株式会社〇〇商事" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pj-manager">現場担当者</label>
              <input id="pj-manager" class="form-input" value="${escapeHtml(p.manager)}" placeholder="例：現場監督・山本" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pj-contract">受注・見積金額（税抜・円）*</label>
              <input id="pj-contract" type="number" min="0" step="10000" required class="form-input" value="${Number(p.contractYen) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pj-target-margin">目標粗利率（%）</label>
              <input id="pj-target-margin" type="number" min="0" max="90" step="1" class="form-input" value="${Number(p.targetMarginRate) || 25}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pj-start">着工予定日</label>
              <input id="pj-start" type="date" class="form-input" value="${escapeHtml(p.startDate)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pj-end">完工予定日</label>
              <input id="pj-end" type="date" class="form-input" value="${escapeHtml(p.endDate)}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="pj-billing-month">請求予定月</label>
            <input id="pj-billing-month" type="month" class="form-input" value="${escapeHtml(p.billingMonth)}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="pj-notes">現場・原価メモ</label>
            <textarea id="pj-notes" class="form-textarea" placeholder="追加工事の見込、納期注意点、請求条件など">${escapeHtml(p.notes)}</textarea>
          </div>

          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "案件を登録"}</button>
          </div>
        </form>
      </div>
    `

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("project-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `pj-${Date.now()}`,
        code: document.getElementById("pj-code").value.trim(),
        name: document.getElementById("pj-name").value.trim(),
        clientName: document.getElementById("pj-client").value.trim(),
        manager: document.getElementById("pj-manager").value.trim(),
        status: document.getElementById("pj-status").value,
        contractYen: Math.max(0, Number(document.getElementById("pj-contract").value) || 0),
        targetMarginRate: Math.max(
          0,
          Math.min(90, Number(document.getElementById("pj-target-margin").value) || 25),
        ),
        startDate: document.getElementById("pj-start").value,
        endDate: document.getElementById("pj-end").value,
        billingMonth: document.getElementById("pj-billing-month").value,
        notes: document.getElementById("pj-notes").value.trim(),
        updatedAt: getTodayIso(),
      }
      if (!payload.name || !payload.clientName) return

      if (editing) {
        state.projects = state.projects.map((item) => (item.id === editing.id ? payload : item))
        showToast(`案件「${payload.name}」を更新しました`)
      } else {
        state.projects.unshift(payload)
        state.selectedCostProjectId = payload.id
        showToast(`案件「${payload.name}」を登録しました`)
      }
      closeModal()
      persistState()
      renderAll()
    })
  }

  // Tab 1: Projects & Gross Profit Board
  function renderProjectsTab() {
    const panel = document.getElementById("tab-projects")
    let totalContract = 0
    let totalCost = 0
    let lowMarginCount = 0

    const enriched = state.projects.map((p) => {
      const m = calcProjectProfit(p)
      totalContract += m.contract
      totalCost += m.costTotal
      if (m.isLowMargin) lowMarginCount += 1
      return { project: p, metrics: m }
    })

    const totalProfit = totalContract - totalCost
    const avgMargin = totalContract > 0 ? Math.round((totalProfit / totalContract) * 1000) / 10 : 0

    const q = (state.filters.projectQuery || "").trim().toLowerCase()
    const st = state.filters.projectStatus || "all"
    const visible = enriched.filter(({ project: p }) => {
      if (st !== "all" && p.status !== st) return false
      if (q) {
        const hay = `${p.code} ${p.name} ${p.clientName} ${p.manager}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">受注・見積総額</div>
          <div class="kpi-value primary">${formatYen(totalContract)}</div>
          <div class="kpi-sub">登録案件 ${state.projects.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">発注・実行原価合計</div>
          <div class="kpi-value">${formatYen(totalCost)}</div>
          <div class="kpi-sub">原価明細 ${state.costs.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">見込粗利合計</div>
          <div class="kpi-value ${totalProfit >= 0 ? "success" : "danger"}">${formatYen(totalProfit)}</div>
          <div class="kpi-sub">受注額 − 実行原価</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">全体平均粗利率</div>
          <div class="kpi-value ${avgMargin >= 25 ? "success" : avgMargin >= 18 ? "warning" : "danger"}">${avgMargin}%</div>
          <div class="kpi-sub">目標割れ案件 ${lowMarginCount}件</div>
        </div>
      </div>

      ${
        lowMarginCount > 0
          ? `
        <div class="alert-box danger">
          <strong>粗利率低下アラート：</strong>
          目標粗利率を下回っている工事案件が <strong>${lowMarginCount}件</strong> あります。発注原価の内訳を確認し、追加工事の見積交渉や原価見直しを行ってください。
        </div>
      `
          : ""
      }

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">工事案件＆粗利ボード</h2>
            <p class="card-subtitle">案件ごとの受注額・実行原価・粗利額・粗利率を一覧で確認できます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-project">＋ 工事案件を追加</button>
        </div>

        <div class="filter-bar">
          <input
            type="text"
            id="pj-search"
            class="form-input"
            placeholder="工事番号・案件名・発注元・担当者で検索..."
            value="${escapeHtml(state.filters.projectQuery)}"
          />
          <select id="pj-status-filter" class="form-select">
            <option value="all" ${st === "all" ? "selected" : ""}>すべての進捗</option>
            <option value="estimating" ${st === "estimating" ? "selected" : ""}>見積中</option>
            <option value="scheduled" ${st === "scheduled" ? "selected" : ""}>着工前</option>
            <option value="in_progress" ${st === "in_progress" ? "selected" : ""}>施工中</option>
            <option value="completed" ${st === "completed" ? "selected" : ""}>完工済</option>
            <option value="billed" ${st === "billed" ? "selected" : ""}>請求済</option>
          </select>
        </div>

        ${
          visible.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する工事案件がありません</h3>
            <p>検索条件を変更するか、「工事案件を追加」から新規登録してください。</p>
          </div>
        `
            : `
          <div class="record-list">
            ${visible
              .map(({ project: p, metrics: m }) => {
                const stMeta = PROJECT_STATUS_META[p.status] || PROJECT_STATUS_META.estimating
                const alertClass =
                  m.marginRate < 15 ? "alert-danger" : m.isLowMargin ? "alert-warning" : ""
                const barClass =
                  m.marginRate >= m.targetRate
                    ? "success"
                    : m.marginRate >= 15
                      ? "warning"
                      : "danger"
                const barWidth = Math.max(0, Math.min(100, Math.round(m.marginRate)))
                return `
                  <article class="record-item ${alertClass}">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-muted">${escapeHtml(p.code || "-")}</span>
                        <h3 class="record-name">${escapeHtml(p.name)}</h3>
                        <span class="badge ${stMeta.badgeClass}">${stMeta.label}</span>
                        ${
                          m.isLowMargin
                            ? `<span class="badge badge-danger">目標${m.targetRate}%割れ</span>`
                            : `<span class="badge badge-success">粗利${m.marginRate}%</span>`
                        }
                      </div>
                      <div class="record-actions">
                        <button type="button" class="btn btn-sm btn-accent" data-open-costs="${escapeHtml(p.id)}">原価登録へ</button>
                        <button type="button" class="btn btn-sm" data-edit-project="${escapeHtml(p.id)}">編集</button>
                        <button type="button" class="btn btn-sm btn-danger" data-delete-project="${escapeHtml(p.id)}">削除</button>
                      </div>
                    </div>
                    <div class="record-meta">
                      <span>発注元：<strong>${escapeHtml(p.clientName)}</strong></span>
                      <span>担当：<strong>${escapeHtml(p.manager || "-")}</strong></span>
                      <span>受注額：<strong>${formatYen(m.contract)}</strong></span>
                      <span>原価計：<strong>${formatYen(m.costTotal)}</strong></span>
                      <span>粗利額：<strong style="color:${m.profit >= 0 ? "var(--success)" : "var(--danger)"}">${formatYen(m.profit)}（${m.marginRate}%）</strong></span>
                      <span>請求予定：<strong>${escapeHtml(p.billingMonth || "-")}</strong></span>
                    </div>
                    <div class="bar-track" title="粗利率 ${m.marginRate}%">
                      <div class="bar-fill ${barClass}" style="width:${barWidth}%"></div>
                    </div>
                    ${p.notes ? `<p class="record-notes">${escapeHtml(p.notes)}</p>` : ""}
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document
      .getElementById("btn-add-project")
      .addEventListener("click", () => openProjectModal(null))
    document.getElementById("pj-search").addEventListener("input", (e) => {
      state.filters.projectQuery = e.target.value
      renderProjectsTab()
    })
    document.getElementById("pj-status-filter").addEventListener("change", (e) => {
      state.filters.projectStatus = e.target.value
      renderProjectsTab()
    })
    panel.querySelectorAll("[data-open-costs]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCostProjectId = btn.getAttribute("data-open-costs")
        switchTab("costs")
      })
    })
    panel.querySelectorAll("[data-edit-project]").forEach((btn) => {
      btn.addEventListener("click", () => openProjectModal(btn.getAttribute("data-edit-project")))
    })
    panel.querySelectorAll("[data-delete-project]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-project")
        const target = state.projects.find((p) => p.id === id)
        if (!target) return
        if (!window.confirm(`案件「${target.name}」と紐づく発注原価明細を削除しますか？`)) {
          return
        }
        state.projects = state.projects.filter((p) => p.id !== id)
        state.costs = state.costs.filter((c) => c.projectId !== id)
        if (state.selectedCostProjectId === id) {
          state.selectedCostProjectId = state.projects[0] ? state.projects[0].id : ""
        }
        persistState()
        renderAll()
        showToast("工事案件を削除しました")
      })
    })
  }

  // Tab 2: Estimate & Order Cost Entry (Auto Gross Margin)
  function renderCostsTab() {
    const panel = document.getElementById("tab-costs")
    if (state.projects.length === 0) {
      panel.innerHTML = `
        <div class="card">
          <div class="empty-state">
            <h3>工事案件が登録されていません</h3>
            <p>先に「工事案件＆粗利」タブから工事案件を1件以上登録してください。</p>
            <button type="button" class="btn btn-primary" id="btn-go-projects">工事案件を追加する</button>
          </div>
        </div>
      `
      document
        .getElementById("btn-go-projects")
        .addEventListener("click", () => openProjectModal(null))
      return
    }

    let currentProject = state.projects.find((p) => p.id === state.selectedCostProjectId)
    if (!currentProject) {
      currentProject = state.projects[0]
      state.selectedCostProjectId = currentProject.id
    }

    const metrics = calcProjectProfit(currentProject)
    const projectCosts = state.costs.filter((c) => c.projectId === currentProject.id)
    const knownVendors = Array.from(new Set(state.costs.map((c) => c.vendorName).filter(Boolean)))

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">対象工事案件の選択＆粗利率自動計算</h2>
            <p class="card-subtitle">受注金額や発注原価を変更すると、粗利額・粗利率がリアルタイムに再計算されます。</p>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="cost-project-select">対象工事案件</label>
            <select id="cost-project-select" class="form-select">
              ${state.projects
                .map(
                  (p) =>
                    `<option value="${escapeHtml(p.id)}" ${p.id === currentProject.id ? "selected" : ""}>[${escapeHtml(p.code)}] ${escapeHtml(p.name)}（${escapeHtml(p.clientName)}）</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="quick-contract-yen">受注・見積金額（税抜・円）を即変更</label>
            <div style="display:flex;gap:8px;">
              <input id="quick-contract-yen" type="number" min="0" step="10000" class="form-input" value="${metrics.contract}" />
              <button type="button" class="btn btn-primary" id="btn-update-contract">反映</button>
            </div>
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">受注・見積金額</div>
          <div class="kpi-value primary">${formatYen(metrics.contract)}</div>
          <div class="kpi-sub">目標粗利率 ${metrics.targetRate}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">発注・実行原価計</div>
          <div class="kpi-value">${formatYen(metrics.costTotal)}</div>
          <div class="kpi-sub">登録明細 ${projectCosts.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">粗利額</div>
          <div class="kpi-value ${metrics.profit >= 0 ? "success" : "danger"}">${formatYen(metrics.profit)}</div>
          <div class="kpi-sub">受注額 − 原価計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">粗利率（自動計算）</div>
          <div class="kpi-value ${metrics.isLowMargin ? "danger" : "success"}">${metrics.marginRate}%</div>
          <div class="kpi-sub">${metrics.isLowMargin ? `目標より ${(metrics.targetRate - metrics.marginRate).toFixed(1)}pt 不足` : "目標粗利率をクリア"}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 class="card-title">発注原価・見積明細を追加</h3>
          <p class="card-subtitle">金額を入力すると、追加後の見込粗利率を下にプレビューします。</p>
          <form id="cost-add-form" style="margin-top:12px;">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="cs-category">原価区分</label>
                <select id="cs-category" class="form-select">
                  <option value="subcontract">外注費</option>
                  <option value="material">材料費</option>
                  <option value="labor">労務費</option>
                  <option value="expense">現場経費</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="cs-pay-month">支払予定月</label>
                <input id="cs-pay-month" type="month" class="form-input" value="${escapeHtml(currentProject.billingMonth || getCurrentMonthKey())}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="cs-vendor">協力会社・仕入先名 *</label>
              <input id="cs-vendor" class="form-input" list="vendor-datalist" required placeholder="例：東海電設工業(株)" />
              <datalist id="vendor-datalist">
                ${knownVendors.map((v) => `<option value="${escapeHtml(v)}"></option>`).join("")}
              </datalist>
            </div>

            <div class="form-group">
              <label class="form-label" for="cs-item">工種・発注内容 *</label>
              <input id="cs-item" class="form-input" required placeholder="例：LED照明器具・配線工事一式" />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="cs-amount">発注・原価金額（税抜・円）*</label>
                <input id="cs-amount" type="number" min="0" step="1000" required class="form-input" value="200000" />
              </div>
              <div class="form-group">
                <label class="form-label" for="cs-pay-status">支払ステータス</label>
                <select id="cs-pay-status" class="form-select">
                  <option value="unbilled">請求待ち</option>
                  <option value="scheduled">支払予定（請求済）</option>
                  <option value="paid">支払済</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="cs-memo">備考・条件メモ</label>
              <input id="cs-memo" class="form-input" placeholder="例：20日締め翌月末払い・見積番号#104" />
            </div>

            <div id="margin-preview-box" class="margin-preview"></div>

            <button type="submit" class="btn btn-primary" style="width:100%;">この原価明細を登録する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">登録済みの発注原価明細（${projectCosts.length}件）</h3>
              <p class="card-subtitle">不要な明細の削除やステータス変更が即時反映されます。</p>
            </div>
          </div>

          ${
            projectCosts.length === 0
              ? `
            <div class="empty-state">
              <h3>まだ原価明細が登録されていません</h3>
              <p>左のフォームから外注費や材料費を追加すると、粗利率が自動で計算されます。</p>
            </div>
          `
              : `
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>区分 / 協力会社</th>
                    <th>工種・内容</th>
                    <th class="text-right">金額（税抜）</th>
                    <th>支払月 / 状態</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  ${projectCosts
                    .map((c) => {
                      const pm = PAY_STATUS_META[c.payStatus] || PAY_STATUS_META.unbilled
                      return `
                        <tr>
                          <td>
                            <span class="badge badge-muted">${escapeHtml(COST_CATEGORY_LABELS[c.category] || c.category)}</span><br />
                            <strong>${escapeHtml(c.vendorName)}</strong>
                          </td>
                          <td>
                            <div>${escapeHtml(c.itemName)}</div>
                            ${c.memo ? `<div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(c.memo)}</div>` : ""}
                          </td>
                          <td class="text-right"><strong>${formatYen(c.amountYen)}</strong></td>
                          <td>
                            <div>${escapeHtml(c.payMonth || "-")}</div>
                            <span class="badge ${pm.badgeClass}">${pm.label}</span>
                          </td>
                          <td>
                            <button type="button" class="btn btn-sm btn-danger" data-delete-cost="${escapeHtml(c.id)}">削除</button>
                          </td>
                        </tr>
                      `
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          `
          }
        </div>
      </div>
    `

    const updatePreview = () => {
      const box = document.getElementById("margin-preview-box")
      const addAmount = Math.max(0, Number(document.getElementById("cs-amount").value) || 0)
      const nextCost = metrics.costTotal + addAmount
      const nextProfit = metrics.contract - nextCost
      const nextRate =
        metrics.contract > 0 ? Math.round((nextProfit / metrics.contract) * 1000) / 10 : 0
      const low = metrics.contract > 0 && nextRate < metrics.targetRate
      box.innerHTML = `
        <div class="margin-preview-row">
          <span>追加後の原価合計：</span>
          <strong>${formatYen(nextCost)}</strong>
        </div>
        <div class="margin-preview-row">
          <span>追加後の見込粗利額：</span>
          <strong style="color:${nextProfit >= 0 ? "var(--success)" : "var(--danger)"}">${formatYen(nextProfit)}</strong>
        </div>
        <div class="margin-preview-row">
          <span>追加後の見込粗利率：</span>
          <strong style="color:${low ? "var(--danger)" : "var(--success)"}">${nextRate}% ${low ? `（目標${metrics.targetRate}%割れ注意）` : "（目標達成圏）"}</strong>
        </div>
      `
    }

    updatePreview()

    document.getElementById("cs-amount").addEventListener("input", updatePreview)
    document.getElementById("cost-project-select").addEventListener("change", (e) => {
      state.selectedCostProjectId = e.target.value
      persistState()
      renderCostsTab()
    })
    document.getElementById("btn-update-contract").addEventListener("click", () => {
      const val = Math.max(0, Number(document.getElementById("quick-contract-yen").value) || 0)
      currentProject.contractYen = val
      currentProject.updatedAt = getTodayIso()
      persistState()
      renderAll()
      showToast("受注・見積金額を更新し、粗利率を再計算しました")
    })

    document.getElementById("cost-add-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const vendorName = document.getElementById("cs-vendor").value.trim()
      const itemName = document.getElementById("cs-item").value.trim()
      const amountYen = Math.max(0, Number(document.getElementById("cs-amount").value) || 0)
      if (!vendorName || !itemName) return
      const payStatus = document.getElementById("cs-pay-status").value
      state.costs.unshift({
        id: `cs-${Date.now()}`,
        projectId: currentProject.id,
        category: document.getElementById("cs-category").value,
        vendorName,
        itemName,
        amountYen,
        payMonth: document.getElementById("cs-pay-month").value,
        payStatus,
        invoiceChecked: payStatus !== "unbilled",
        memo: document.getElementById("cs-memo").value.trim(),
      })
      persistState()
      renderAll()
      showToast("発注原価を登録し、粗利率を自動計算しました")
    })

    panel.querySelectorAll("[data-delete-cost]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-cost")
        if (!window.confirm("この原価明細を削除しますか？")) return
        state.costs = state.costs.filter((c) => c.id !== id)
        persistState()
        renderAll()
        showToast("原価明細を削除しました")
      })
    })
  }

  // Tab 3: Subcontractor Payment & Billing Schedule
  function renderVendorsTab() {
    const panel = document.getElementById("tab-vendors")
    const projectMap = new Map(state.projects.map((p) => [p.id, p]))

    // Unique months for filter
    const months = Array.from(new Set(state.costs.map((c) => c.payMonth).filter(Boolean))).sort()
    const vQuery = (state.filters.vendorQuery || "").trim().toLowerCase()
    const vStatus = state.filters.vendorPayStatus || "all"
    const vMonth = state.filters.vendorMonth || "all"

    const filtered = state.costs.filter((c) => {
      if (vStatus !== "all" && c.payStatus !== vStatus) return false
      if (vMonth !== "all" && c.payMonth !== vMonth) return false
      if (vQuery) {
        const pj = projectMap.get(c.projectId)
        const hay = `${c.vendorName} ${c.itemName} ${pj ? pj.name : ""}`.toLowerCase()
        if (!hay.includes(vQuery)) return false
      }
      return true
    })

    // Aggregate totals
    let scheduledTotal = 0
    let unbilledTotal = 0
    let paidTotal = 0
    const vendorAggMap = new Map()

    for (const c of filtered) {
      const amt = Number(c.amountYen) || 0
      if (c.payStatus === "paid") paidTotal += amt
      else if (c.payStatus === "scheduled") scheduledTotal += amt
      else unbilledTotal += amt

      const vName = c.vendorName || "未設定"
      if (!vendorAggMap.has(vName)) {
        vendorAggMap.set(vName, { name: vName, count: 0, total: 0, unpaid: 0, paid: 0 })
      }
      const agg = vendorAggMap.get(vName)
      agg.count += 1
      agg.total += amt
      if (c.payStatus === "paid") agg.paid += amt
      else agg.unpaid += amt
    }

    const vendorSummaries = Array.from(vendorAggMap.values()).sort((a, b) => b.unpaid - a.unpaid)

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">支払予定（請求受領済）</div>
          <div class="kpi-value warning">${formatYen(scheduledTotal)}</div>
          <div class="kpi-sub">振込準備が必要な金額</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">請求待ち（発注済）</div>
          <div class="kpi-value primary">${formatYen(unbilledTotal)}</div>
          <div class="kpi-sub">今後の請求書到着見込</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">支払完了済</div>
          <div class="kpi-value success">${formatYen(paidTotal)}</div>
          <div class="kpi-sub">振込・精算完了分</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">対象協力会社数</div>
          <div class="kpi-value">${vendorSummaries.length}社</div>
          <div class="kpi-sub">明細合計 ${filtered.length}件</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">協力会社別 支払・請求サマリー</h2>
            <p class="card-subtitle">未払残高が大きい協力会社から順に表示されます。</p>
          </div>
          <button type="button" class="btn btn-sm btn-warning" id="btn-copy-payment-summary">支払予定一覧をコピー</button>
        </div>

        <div class="filter-bar">
          <input
            type="text"
            id="vendor-search"
            class="form-input"
            placeholder="協力会社名・工事名・工種で検索..."
            value="${escapeHtml(state.filters.vendorQuery)}"
          />
          <select id="vendor-month-filter" class="form-select">
            <option value="all" ${vMonth === "all" ? "selected" : ""}>すべての支払月</option>
            ${months.map((m) => `<option value="${escapeHtml(m)}" ${vMonth === m ? "selected" : ""}>${escapeHtml(m)}</option>`).join("")}
          </select>
          <select id="vendor-status-filter" class="form-select">
            <option value="all" ${vStatus === "all" ? "selected" : ""}>すべての支払状態</option>
            <option value="scheduled" ${vStatus === "scheduled" ? "selected" : ""}>支払予定（請求済）</option>
            <option value="unbilled" ${vStatus === "unbilled" ? "selected" : ""}>請求待ち</option>
            <option value="paid" ${vStatus === "paid" ? "selected" : ""}>支払済</option>
          </select>
        </div>

        ${
          vendorSummaries.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する協力会社データがありません</h3>
            <p>フィルタ条件を変更するか、「見積・発注原価」タブから発注明細を追加してください。</p>
          </div>
        `
            : `
          <div class="grid-3">
            ${vendorSummaries
              .map(
                (v) => `
              <div class="vendor-card">
                <h3 class="vendor-name">${escapeHtml(v.name)}</h3>
                <div class="vendor-stat"><span>発注件数</span><strong>${v.count}件</strong></div>
                <div class="vendor-stat"><span>発注合計</span><strong>${formatYen(v.total)}</strong></div>
                <div class="vendor-stat"><span>未払・支払予定</span><strong style="color:${v.unpaid > 0 ? "var(--warning)" : "var(--success)"}">${formatYen(v.unpaid)}</strong></div>
                <div class="vendor-stat"><span>支払済</span><strong>${formatYen(v.paid)}</strong></div>
              </div>
            `,
              )
              .join("")}
          </div>

          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>支払予定月</th>
                  <th>協力会社</th>
                  <th>工事案件 / 工種</th>
                  <th class="text-right">金額（税抜）</th>
                  <th>請求書照合</th>
                  <th>支払ステータス</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .slice()
                  .sort((a, b) => String(a.payMonth || "").localeCompare(String(b.payMonth || "")))
                  .map((c) => {
                    const pj = projectMap.get(c.projectId)
                    return `
                      <tr>
                        <td style="white-space:nowrap;"><strong>${escapeHtml(c.payMonth || "-")}</strong></td>
                        <td><strong>${escapeHtml(c.vendorName)}</strong></td>
                        <td>
                          <div style="font-size:0.78rem;color:var(--text-muted);">${pj ? `[${escapeHtml(pj.code)}] ${escapeHtml(pj.name)}` : "案件なし"}</div>
                          <div>${escapeHtml(c.itemName)}</div>
                        </td>
                        <td class="text-right"><strong>${formatYen(c.amountYen)}</strong></td>
                        <td>
                          <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:0.8rem;">
                            <input type="checkbox" data-check-invoice="${escapeHtml(c.id)}" ${c.invoiceChecked ? "checked" : ""} />
                            ${c.invoiceChecked ? "照合済" : "未照合"}
                          </label>
                        </td>
                        <td>
                          <select class="form-select" style="padding:5px 8px;font-size:0.8rem;min-width:140px;" data-pay-status-select="${escapeHtml(c.id)}" aria-label="支払ステータス変更">
                            <option value="unbilled" ${c.payStatus === "unbilled" ? "selected" : ""}>請求待ち</option>
                            <option value="scheduled" ${c.payStatus === "scheduled" ? "selected" : ""}>支払予定（請求済）</option>
                            <option value="paid" ${c.payStatus === "paid" ? "selected" : ""}>支払済</option>
                          </select>
                        </td>
                      </tr>
                    `
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        }
      </div>
    `

    document.getElementById("vendor-search").addEventListener("input", (e) => {
      state.filters.vendorQuery = e.target.value
      renderVendorsTab()
    })
    document.getElementById("vendor-month-filter").addEventListener("change", (e) => {
      state.filters.vendorMonth = e.target.value
      renderVendorsTab()
    })
    document.getElementById("vendor-status-filter").addEventListener("change", (e) => {
      state.filters.vendorPayStatus = e.target.value
      renderVendorsTab()
    })

    document.getElementById("btn-copy-payment-summary").addEventListener("click", () => {
      const targetRows = filtered.filter((c) => c.payStatus !== "paid")
      if (targetRows.length === 0) {
        showToast("未払・支払予定の明細はありません")
        return
      }
      const lines = [
        `【協力会社 支払予定サマリー】（${targetRows.length}件 / 計 ${formatYen(scheduledTotal + unbilledTotal)}）`,
        ...vendorSummaries
          .filter((v) => v.unpaid > 0)
          .map((v) => `・${v.name}：未払計 ${formatYen(v.unpaid)}（対象 ${v.count}件）`),
      ]
      copyToClipboard(lines.join("\n"), "支払予定サマリーをコピーしました")
    })

    panel.querySelectorAll("[data-check-invoice]").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const id = cb.getAttribute("data-check-invoice")
        const target = state.costs.find((c) => c.id === id)
        if (!target) return
        target.invoiceChecked = Boolean(e.target.checked)
        if (target.invoiceChecked && target.payStatus === "unbilled") {
          target.payStatus = "scheduled"
        }
        persistState()
        renderVendorsTab()
        showToast(target.invoiceChecked ? "請求書を照合済にしました" : "照合チェックを外しました")
      })
    })

    panel.querySelectorAll("[data-pay-status-select]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = sel.getAttribute("data-pay-status-select")
        const target = state.costs.find((c) => c.id === id)
        if (!target) return
        target.payStatus = e.target.value
        if (target.payStatus !== "unbilled") {
          target.invoiceChecked = true
        }
        persistState()
        renderVendorsTab()
        showToast("支払ステータスを更新しました")
      })
    })
  }

  // Tab 4: Data Management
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
          <p class="card-subtitle">
            工事案件＆粗利台帳や協力会社別の発注・支払一覧を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-projects-csv">工事案件＆粗利CSV</button>
            <button type="button" class="btn btn-sm" id="btn-export-costs-csv">発注原価・支払CSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            全工事案件と発注原価・協力会社支払データをまとめてJSON形式で保存・復元できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            日本の建設会社・工務店向けサンプル案件6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件を復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>
    `

    const dConnect = document.getElementById("data-connect-folder")
    if (dConnect) dConnect.addEventListener("click", connectFolder)
    const dReconnect = document.getElementById("data-reconnect-folder")
    if (dReconnect) dReconnect.addEventListener("click", reconnectFolder)
    const dDisconnect = document.getElementById("data-disconnect-folder")
    if (dDisconnect) dDisconnect.addEventListener("click", disconnectFolder)
    const dSaveNow = document.getElementById("data-save-now")
    if (dSaveNow) {
      dSaveNow.addEventListener("click", async () => {
        await persistState()
        showToast("PCフォルダへ最新データを保存しました")
      })
    }

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-projects-csv").addEventListener("click", () => {
      const headers = [
        "工事番号",
        "案件名",
        "発注元",
        "担当者",
        "進捗",
        "受注金額",
        "実行原価計",
        "粗利額",
        "粗利率(%)",
        "目標粗利率(%)",
        "着工日",
        "完工日",
        "請求予定月",
        "メモ",
      ]
      const rows = state.projects.map((p) => {
        const m = calcProjectProfit(p)
        return [
          p.code,
          p.name,
          p.clientName,
          p.manager,
          (PROJECT_STATUS_META[p.status] && PROJECT_STATUS_META[p.status].label) || p.status,
          m.contract,
          m.costTotal,
          m.profit,
          m.marginRate,
          m.targetRate,
          p.startDate,
          p.endDate,
          p.billingMonth,
          p.notes,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`craftbank-office-projects-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("工事案件＆粗利CSVをダウンロードしました")
    })

    document.getElementById("btn-export-costs-csv").addEventListener("click", () => {
      const projectMap = new Map(state.projects.map((p) => [p.id, p]))
      const headers = [
        "工事番号",
        "工事案件名",
        "原価区分",
        "協力会社・仕入先",
        "工種・内容",
        "金額(税抜)",
        "支払予定月",
        "請求書照合",
        "支払ステータス",
        "備考",
      ]
      const rows = state.costs.map((c) => {
        const pj = projectMap.get(c.projectId)
        return [
          pj ? pj.code : "",
          pj ? pj.name : "",
          COST_CATEGORY_LABELS[c.category] || c.category,
          c.vendorName,
          c.itemName,
          c.amountYen,
          c.payMonth,
          c.invoiceChecked ? "照合済" : "未照合",
          (PAY_STATUS_META[c.payStatus] && PAY_STATUS_META[c.payStatus].label) || c.payStatus,
          c.memo,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`craftbank-office-costs-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("発注原価・支払CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(
        `craftbank-office-backup-${stamp}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!parsed || !Array.isArray(parsed.projects)) {
          showToast("有効なバックアップJSONではありません。")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在の工事案件・原価データをサンプル6件で上書き復元しますか？")) {
        return
      }
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全工事案件・原価明細を0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.projects = []
      state.costs = []
      state.selectedCostProjectId = ""
      persistState()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    if (tabName === "projects") renderProjectsTab()
    if (tabName === "costs") renderCostsTab()
    if (tabName === "vendors") renderVendorsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderProjectsTab()
    renderCostsTab()
    renderVendorsTab()
    renderDataTab()
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  renderAll()
  initFolderHandle()
})()
