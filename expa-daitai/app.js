;(() => {
  "use strict"

  const STORAGE_KEY = "expa_daitai_demo_v1"
  const IDB_NAME = "expa_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "expa-daitai-data.json"

  const MAIL_STATUSES = ["配信中", "ステップ完了", "解除済み"]
  const SEMINAR_STATUSES = ["未申込", "申込済", "参加済", "キャンセル"]
  const SEMINAR_FORMATS = ["オンライン", "会場開催", "ハイブリッド"]

  function getTodayString() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function createSeedData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      sequences: [
        {
          id: "SEQ-001",
          name: "資料請求後7日間ステップメール",
          totalSteps: 7,
          summary:
            "1通目: 導入ガイドPDF送付 / 3通目: 中小企業の業務改善事例 / 5通目: 費用対効果シミュレーション / 7通目: 無料オンラインセミナー案内",
        },
        {
          id: "SEQ-002",
          name: "セミナー参加後フォロー配信（5通）",
          totalSteps: 5,
          summary:
            "当日: 配布資料＆アーカイブURL / 2日目: よくある質問回答 / 4日目: 導入チェックリスト / 5日目: 個別相談枠の最終案内",
        },
        {
          id: "SEQ-003",
          name: "既存顧客向け月次活用ニュースレター",
          totalSteps: 12,
          summary:
            "毎月第2火曜日に新機能テンプレート・運用改善ヒント・ユーザー事例インタビューを定期配信",
        },
      ],
      seminars: [
        {
          id: "SEM-001",
          name: "中小企業のためのAI業務自動化・実践セミナー",
          date: "2026-12-18",
          format: "オンライン",
          fee: 0,
          capacity: 50,
        },
        {
          id: "SEM-002",
          name: "メルマガ×顧客台帳でリピート率を上げる設計ワークショップ",
          date: "2026-12-22",
          format: "ハイブリッド",
          fee: 5500,
          capacity: 24,
        },
        {
          id: "SEM-003",
          name: "経営者向け・自社専用DXツール内製化 集中勉強会（名古屋会場）",
          date: "2027-01-15",
          format: "会場開催",
          fee: 19800,
          capacity: 12,
        },
      ],
      customers: [
        {
          id: "CUS-001",
          company: "株式会社ミドリ工務店",
          name: "高橋 健一",
          email: "takahashi@midori-koumuten.example.jp",
          mailStatus: "配信中",
          sequenceId: "SEQ-002",
          stepProgress: 3,
          seminarId: "SEM-002",
          seminarStatus: "参加済",
          amount: 5500,
          memo: "リフォームOB顧客向けの定期点検メルマガと相談会受付を一元化したいと相談あり。来週見積り提示予定。",
          updatedAt: "2026-12-03",
        },
        {
          id: "CUS-002",
          company: "有限会社サクラ精密製作所",
          name: "佐藤 美穂",
          email: "sato@sakura-seimitsu.example.jp",
          mailStatus: "ステップ完了",
          sequenceId: "SEQ-001",
          stepProgress: 7,
          seminarId: "SEM-003",
          seminarStatus: "申込済",
          amount: 19800,
          memo: "名古屋会場の勉強会へ決済済み。展示会名刺リスト（約450件）のフォロー配信設計が主目的。",
          updatedAt: "2026-12-04",
        },
        {
          id: "CUS-003",
          company: "合同会社ミナト会計サポート",
          name: "鈴木 達也",
          email: "suzuki@minato-kaikei.example.jp",
          mailStatus: "配信中",
          sequenceId: "SEQ-001",
          stepProgress: 4,
          seminarId: "SEM-001",
          seminarStatus: "申込済",
          amount: 0,
          memo: "顧問先向けニュースレターと確定申告オンライン説明会の受付管理を検討中。",
          updatedAt: "2026-12-05",
        },
        {
          id: "CUS-004",
          company: "株式会社あおぞら物流",
          name: "中村 剛",
          email: "nakamura@aozora-butsuryu.example.jp",
          mailStatus: "配信中",
          sequenceId: "SEQ-001",
          stepProgress: 2,
          seminarId: "",
          seminarStatus: "未申込",
          amount: 0,
          memo: "資料請求フォームより登録。荷主企業向けの定期連絡メールの開封率改善に関心あり。",
          updatedAt: "2026-12-02",
        },
        {
          id: "CUS-005",
          company: "医療法人社団ひまわり歯科クリニック",
          name: "田中 裕子",
          email: "tanaka@himawari-dental.example.jp",
          mailStatus: "ステップ完了",
          sequenceId: "SEQ-003",
          stepProgress: 12,
          seminarId: "SEM-002",
          seminarStatus: "参加済",
          amount: 25300,
          memo: "ワークショップ＋個別導入テンプレート購入済み。院内勉強会の案内配信に活用中。",
          updatedAt: "2026-12-01",
        },
        {
          id: "CUS-006",
          company: "株式会社カエデ食品販売",
          name: "伊藤 誠",
          email: "ito@kaede-foods.example.jp",
          mailStatus: "解除済み",
          sequenceId: "SEQ-001",
          stepProgress: 5,
          seminarId: "SEM-001",
          seminarStatus: "キャンセル",
          amount: 0,
          memo: "繁忙期のためセミナー日程合わずキャンセル。春先に再度案内希望との連絡あり。",
          updatedAt: "2026-11-28",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      sequences: [],
      seminars: [],
      customers: [],
    }
  }

  const state = {
    data: createSeedData(),
    activeTab: "list",
    filters: {
      keyword: "",
      mailStatus: "",
      seminarStatus: "",
    },
    editingCustomerId: null,
    editingSequenceId: null,
    editingSeminarId: null,
    fs: {
      supported: typeof window.showDirectoryPicker === "function",
      dirHandle: null,
      status: "local",
      folderName: "",
      lastSavedAt: "",
    },
    toastTimer: null,
  }

  const $ = (id) => document.getElementById(id)

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    const num = Number(amount) || 0
    if (num === 0) return "無料（¥0）"
    return `¥${num.toLocaleString("ja-JP")}`
  }

  function formatYenPlain(amount) {
    const num = Number(amount) || 0
    return `¥${num.toLocaleString("ja-JP")}`
  }

  function sanitizeNonNegativeInt(value, fallback = 0) {
    const n = Math.floor(Number(value))
    if (!Number.isFinite(n) || n < 0) return fallback
    return n
  }

  function generateNextId(prefix, list) {
    let maxNum = 0
    for (const row of list) {
      const m = String(row.id || "").match(/(\d+)$/)
      if (m) {
        const n = Number(m[1])
        if (n > maxNum) maxNum = n
      }
    }
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function normalizeData(raw) {
    if (!raw || typeof raw !== "object") return null

    const rawSeqs = Array.isArray(raw.sequences) ? raw.sequences : []
    const rawSems = Array.isArray(raw.seminars) ? raw.seminars : []
    const rawCusts = Array.isArray(raw.customers) ? raw.customers : []

    const sequences = rawSeqs
      .filter((s) => s && typeof s === "object" && String(s.name || "").trim())
      .map((s, idx) => ({
        id: String(s.id || `SEQ-${String(idx + 1).padStart(3, "0")}`),
        name: String(s.name).trim(),
        totalSteps: Math.max(1, sanitizeNonNegativeInt(s.totalSteps, 1)),
        summary: String(s.summary || "").trim(),
      }))

    const seminars = rawSems
      .filter((s) => s && typeof s === "object" && String(s.name || "").trim())
      .map((s, idx) => ({
        id: String(s.id || `SEM-${String(idx + 1).padStart(3, "0")}`),
        name: String(s.name).trim(),
        date: String(s.date || "").trim(),
        format: SEMINAR_FORMATS.includes(s.format) ? s.format : SEMINAR_FORMATS[0],
        fee: sanitizeNonNegativeInt(s.fee, 0),
        capacity: Math.max(1, sanitizeNonNegativeInt(s.capacity, 30)),
      }))

    const customers = rawCusts
      .filter((c) => c && typeof c === "object" && String(c.name || "").trim())
      .map((c, idx) => ({
        id: String(c.id || `CUS-${String(idx + 1).padStart(3, "0")}`),
        company: String(c.company || "個人・屋号未設定").trim(),
        name: String(c.name).trim(),
        email: String(c.email || "").trim(),
        mailStatus: MAIL_STATUSES.includes(c.mailStatus) ? c.mailStatus : "配信中",
        sequenceId: String(c.sequenceId || ""),
        stepProgress: sanitizeNonNegativeInt(c.stepProgress, 0),
        seminarId: String(c.seminarId || ""),
        seminarStatus: SEMINAR_STATUSES.includes(c.seminarStatus) ? c.seminarStatus : "未申込",
        amount: sanitizeNonNegativeInt(c.amount, 0),
        memo: String(c.memo || "").trim(),
        updatedAt: String(c.updatedAt || getTodayString()),
      }))

    return {
      version: 1,
      updatedAt: String(raw.updatedAt || new Date().toISOString()),
      sequences,
      seminars,
      customers,
    }
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (state.toastTimer) clearTimeout(state.toastTimer)
    state.toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // LocalStorage
  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      return normalizeData(JSON.parse(raw))
    } catch {
      return null
    }
  }

  function saveToLocalStorage() {
    try {
      state.data.updatedAt = new Date().toISOString()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data))
      return true
    } catch {
      return false
    }
  }

  // IndexedDB for File System Access API
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("IndexedDB unavailable"))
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

  async function saveStoredDirHandle(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore IDB errors
    }
  }

  async function loadStoredDirHandle() {
    try {
      const db = await openHandleDb()
      const handle = await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
      db.close()
      return handle
    } catch {
      return null
    }
  }

  async function clearStoredDirHandle() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore
    }
  }

  async function writeDataToFolder(handle) {
    const fileHandle = await handle.getFileHandle(FS_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state.data, null, 2))
    await writable.close()
    const now = new Date()
    state.fs.lastSavedAt = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes(),
    ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
  }

  async function readDataFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(FS_FILENAME, { create: false })
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeData(JSON.parse(text))
    } catch {
      return null
    }
  }

  async function persistData() {
    saveToLocalStorage()
    if (state.fs.status === "connected" && state.fs.dirHandle) {
      try {
        await writeDataToFolder(state.fs.dirHandle)
        renderStorageStatus()
      } catch {
        state.fs.status = "reconnect"
        renderStorageStatus()
        showToast("フォルダへの自動保存に失敗しました。再接続してください（localStorage保存済み）")
      }
    }
  }

  async function initFileSystemState() {
    if (!state.fs.supported) {
      state.fs.status = "unsupported"
      renderStorageStatus()
      return
    }
    const storedHandle = await loadStoredDirHandle()
    if (!storedHandle) {
      state.fs.status = "local"
      renderStorageStatus()
      return
    }
    state.fs.dirHandle = storedHandle
    state.fs.folderName = storedHandle.name || "選択済みフォルダ"
    try {
      const perm = await storedHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.status = "connected"
        const fileData = await readDataFromFolder(storedHandle)
        if (fileData) {
          state.data = fileData
          saveToLocalStorage()
          renderAll()
        }
      } else {
        state.fs.status = "reconnect"
      }
    } catch {
      state.fs.status = "reconnect"
    }
    renderStorageStatus()
  }

  async function connectFolder() {
    if (!state.fs.supported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（localStorageで自動保存されます）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      state.fs.dirHandle = handle
      state.fs.folderName = handle.name || "選択フォルダ"
      state.fs.status = "connected"
      await saveStoredDirHandle(handle)

      const existing = await readDataFromFolder(handle)
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダに既存の「${FS_FILENAME}」が見つかりました。\nフォルダ内のデータを読み込みますか？\n（「キャンセル」を選ぶと、現在の画面データで上書き保存します）`,
        )
        if (shouldLoad) {
          state.data = existing
          resetAllEditStates()
          saveToLocalStorage()
          renderAll()
          showToast(`フォルダ「${state.fs.folderName}」からデータを読み込みました`)
          renderStorageStatus()
          return
        }
      }

      await writeDataToFolder(handle)
      renderStorageStatus()
      showToast(`フォルダ「${state.fs.folderName}」へ自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携に失敗しました。ブラウザ権限をご確認ください。")
    }
  }

  async function reconnectFolder() {
    if (!state.fs.dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await state.fs.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.status = "connected"
        await writeDataToFolder(state.fs.dirHandle)
        renderStorageStatus()
        showToast(`フォルダ「${state.fs.folderName}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続できませんでした。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm("ローカルフォルダとの自動保存連携を解除しますか？（データ自体は消えません）")
    ) {
      return
    }
    state.fs.dirHandle = null
    state.fs.folderName = ""
    state.fs.lastSavedAt = ""
    state.fs.status = state.fs.supported ? "local" : "unsupported"
    await clearStoredDirHandle()
    renderStorageStatus()
    showToast("フォルダ連携を解除しました（localStorage保存へ切替）")
  }

  function renderStorageStatus() {
    const bar = $("storage-bar")
    const statusText = $("storage-status-text")
    const barConnect = $("bar-connect-btn")
    const barReconnect = $("bar-reconnect-btn")
    const barDisconnect = $("bar-disconnect-btn")

    const dataStatus = $("data-fs-status")
    const fsConnect = $("fs-connect-btn")
    const fsSaveNow = $("fs-save-now-btn")
    const fsReconnect = $("fs-reconnect-btn")
    const fsDisconnect = $("fs-disconnect-btn")

    bar.classList.remove("is-connected", "is-reconnect")

    if (state.fs.status === "connected") {
      bar.classList.add("is-connected")
      const timeSuffix = state.fs.lastSavedAt ? `（最終保存 ${state.fs.lastSavedAt}）` : ""
      const msg = `保存先: フォルダ自動保存中「${state.fs.folderName}/${FS_FILENAME}」${timeSuffix}`
      statusText.textContent = msg
      dataStatus.textContent = msg

      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.remove("hidden")

      fsConnect.classList.remove("hidden")
      fsConnect.textContent = "保存フォルダを変更"
      fsConnect.disabled = false
      fsSaveNow.classList.remove("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.remove("hidden")
    } else if (state.fs.status === "reconnect") {
      bar.classList.add("is-reconnect")
      const msg = `保存先: フォルダ「${state.fs.folderName}」は再接続待ち（現在はlocalStorageへ一時保存）`
      statusText.textContent = msg
      dataStatus.textContent = msg

      barConnect.classList.add("hidden")
      barReconnect.classList.remove("hidden")
      barDisconnect.classList.remove("hidden")

      fsConnect.classList.remove("hidden")
      fsConnect.textContent = "別のフォルダを選択"
      fsConnect.disabled = false
      fsSaveNow.classList.add("hidden")
      fsReconnect.classList.remove("hidden")
      fsDisconnect.classList.remove("hidden")
    } else if (state.fs.status === "unsupported") {
      const msg = "保存先: ブラウザ内（localStorage自動保存・このブラウザはフォルダ連携非対応）"
      statusText.textContent = msg
      dataStatus.textContent = msg

      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")

      fsConnect.classList.remove("hidden")
      fsConnect.textContent = "保存フォルダを選択（非対応ブラウザ）"
      fsConnect.disabled = true
      fsSaveNow.classList.add("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.add("hidden")
    } else {
      const msg = "保存先: ブラウザ内（localStorage自動保存）"
      statusText.textContent = msg
      dataStatus.textContent = msg

      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")

      fsConnect.classList.remove("hidden")
      fsConnect.textContent = "保存フォルダを選択"
      fsConnect.disabled = false
      fsSaveNow.classList.add("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.add("hidden")
    }
  }

  // Lookup helpers
  function findSequenceById(id) {
    return state.data.sequences.find((s) => s.id === id) || null
  }

  function findSeminarById(id) {
    return state.data.seminars.find((s) => s.id === id) || null
  }

  function getMailBadgeClass(status) {
    if (status === "配信中") return "badge-mail-active"
    if (status === "ステップ完了") return "badge-mail-done"
    return "badge-mail-unsub"
  }

  function getMailCardClass(status) {
    if (status === "配信中") return "status-active"
    if (status === "ステップ完了") return "status-done"
    return "status-unsub"
  }

  function getSeminarBadgeClass(status) {
    if (status === "参加済") return "badge-sem-joined"
    if (status === "申込済") return "badge-sem-applied"
    if (status === "キャンセル") return "badge-sem-cancel"
    return "badge-sem-none"
  }

  // Tabs
  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // KPI & Chips
  function renderKpis() {
    const list = state.data.customers
    const total = list.length
    const activeCount = list.filter((c) => c.mailStatus === "配信中").length
    const seminarCount = list.filter(
      (c) => c.seminarStatus === "申込済" || c.seminarStatus === "参加済",
    ).length
    const totalRevenue = list.reduce((sum, c) => sum + (Number(c.amount) || 0), 0)

    $("kpi-total").textContent = `${total}名`
    $("kpi-active").textContent = `${activeCount}名`
    $("kpi-seminar").textContent = `${seminarCount}名`
    $("kpi-revenue").textContent = formatYenPlain(totalRevenue)
  }

  function renderStatusChips() {
    const container = $("status-chips")
    const list = state.data.customers
    const counts = {
      "": list.length,
      配信中: list.filter((c) => c.mailStatus === "配信中").length,
      ステップ完了: list.filter((c) => c.mailStatus === "ステップ完了").length,
      解除済み: list.filter((c) => c.mailStatus === "解除済み").length,
    }

    const chips = [
      { value: "", label: "すべて", dot: "" },
      { value: "配信中", label: "配信中", dot: "is-active" },
      { value: "ステップ完了", label: "ステップ完了", dot: "is-done" },
      { value: "解除済み", label: "解除済み", dot: "is-unsub" },
    ]

    container.innerHTML = chips
      .map((chip) => {
        const active = state.filters.mailStatus === chip.value ? "active" : ""
        const dotHtml = chip.dot ? `<span class="chip-dot ${chip.dot}"></span>` : ""
        return `<button type="button" class="chip-btn ${active}" data-chip-status="${escapeHtml(
          chip.value,
        )}">${dotHtml}${escapeHtml(chip.label)}（${counts[chip.value]}）</button>`
      })
      .join("")
  }

  function getFilteredCustomers() {
    const kw = state.filters.keyword.trim().toLowerCase()
    return state.data.customers.filter((c) => {
      if (state.filters.mailStatus && c.mailStatus !== state.filters.mailStatus) return false
      if (state.filters.seminarStatus && c.seminarStatus !== state.filters.seminarStatus) {
        return false
      }
      if (kw) {
        const seq = findSequenceById(c.sequenceId)
        const sem = findSeminarById(c.seminarId)
        const hay = [
          c.id,
          c.company,
          c.name,
          c.email,
          c.mailStatus,
          c.seminarStatus,
          c.memo,
          seq ? seq.name : "",
          sem ? sem.name : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function renderCustomerList() {
    const container = $("record-list")
    const filtered = getFilteredCustomers()
    $("list-count-text").textContent =
      `${filtered.length}件表示 / 全${state.data.customers.length}件`

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>条件に一致する顧客データがありません。</p>
          <button type="button" class="btn btn-primary btn-sm" data-empty-new="1">＋ 新規顧客を登録する</button>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((c) => {
        const seq = findSequenceById(c.sequenceId)
        const sem = findSeminarById(c.seminarId)
        const seqLabel = seq ? `${seq.name}（${c.stepProgress}/${seq.totalSteps}通）` : "未設定"
        const semLabel = sem ? `${sem.name}${sem.date ? `（${sem.date}）` : ""}` : "未設定"

        const mailOptions = MAIL_STATUSES.map(
          (st) =>
            `<option value="${escapeHtml(st)}" ${c.mailStatus === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        const semOptions = SEMINAR_STATUSES.map(
          (st) =>
            `<option value="${escapeHtml(st)}" ${c.seminarStatus === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="record-card ${getMailCardClass(c.mailStatus)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(c.id)} ・ 更新 ${escapeHtml(c.updatedAt)}</div>
                <h3 class="record-title">${escapeHtml(c.company)} / ${escapeHtml(c.name)} 様</h3>
                <div class="record-subline">${escapeHtml(c.email)}</div>
              </div>
              <div class="record-badges">
                <span class="badge ${getMailBadgeClass(c.mailStatus)}">メルマガ: ${escapeHtml(c.mailStatus)}</span>
                <span class="badge ${getSeminarBadgeClass(c.seminarStatus)}">セミナー: ${escapeHtml(c.seminarStatus)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">購読メルマガ</span>
                <span class="meta-value">${escapeHtml(seqLabel)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">申込・参加セミナー</span>
                <span class="meta-value">${escapeHtml(semLabel)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">累計購入・決済額</span>
                <span class="meta-value">${escapeHtml(formatYen(c.amount))}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">配信進捗</span>
                <span class="meta-value">${c.stepProgress}通配信済み</span>
              </div>
            </div>

            ${c.memo ? `<div class="record-memo">${escapeHtml(c.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-controls">
                <label>
                  配信:
                  <select class="quick-select" data-quick-mail="${escapeHtml(c.id)}" aria-label="${escapeHtml(c.name)}の配信ステータス">
                    ${mailOptions}
                  </select>
                </label>
                <label>
                  セミナー:
                  <select class="quick-select" data-quick-seminar="${escapeHtml(c.id)}" aria-label="${escapeHtml(c.name)}のセミナー状況">
                    ${semOptions}
                  </select>
                </label>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-copy-mail="${escapeHtml(c.id)}">
                  フォロー文面コピー
                </button>
                <button type="button" class="btn btn-sm" data-edit-customer="${escapeHtml(c.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-customer="${escapeHtml(c.id)}">
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  function populateFormSelects() {
    const seqSelect = $("cust-sequence")
    const currentSeq = seqSelect.value
    seqSelect.innerHTML =
      `<option value="">（シナリオ未設定）</option>` +
      state.data.sequences
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（全${s.totalSteps}通）</option>`,
        )
        .join("")
    if (state.data.sequences.some((s) => s.id === currentSeq)) {
      seqSelect.value = currentSeq
    }

    const semSelect = $("cust-seminar")
    const currentSem = semSelect.value
    semSelect.innerHTML =
      `<option value="">（セミナー未選択）</option>` +
      state.data.seminars
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（${escapeHtml(formatYen(s.fee))}）</option>`,
        )
        .join("")
    if (state.data.seminars.some((s) => s.id === currentSem)) {
      semSelect.value = currentSem
    }
  }

  function resetCustomerForm() {
    state.editingCustomerId = null
    $("customer-form").reset()
    $("cust-step-progress").value = "1"
    $("cust-amount").value = "0"
    $("form-heading").textContent = "顧客・メルマガ読者の新規登録"
    $("form-submit-btn").textContent = "この内容で登録する"
    $("form-edit-banner").classList.add("hidden")
  }

  function startEditCustomer(id) {
    const cust = state.data.customers.find((c) => c.id === id)
    if (!cust) return
    state.editingCustomerId = cust.id
    populateFormSelects()
    $("cust-company").value = cust.company
    $("cust-name").value = cust.name
    $("cust-email").value = cust.email
    $("cust-mail-status").value = cust.mailStatus
    $("cust-sequence").value = cust.sequenceId || ""
    $("cust-step-progress").value = String(cust.stepProgress)
    $("cust-seminar").value = cust.seminarId || ""
    $("cust-seminar-status").value = cust.seminarStatus
    $("cust-amount").value = String(cust.amount)
    $("cust-memo").value = cust.memo

    $("form-heading").textContent = `顧客情報の編集（${cust.id}）`
    $("form-submit-btn").textContent = "変更を保存する"
    $("form-edit-banner-text").textContent = `編集中: ${cust.company} / ${cust.name} 様`
    $("form-edit-banner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Masters rendering
  function renderMasterLists() {
    const seqList = $("sequence-list")
    if (state.data.sequences.length === 0) {
      seqList.innerHTML = `<div class="empty-state empty-state-sm">メルマガシナリオがまだ登録されていません。</div>`
    } else {
      seqList.innerHTML = state.data.sequences
        .map(
          (s) => `
          <div class="master-item">
            <div class="master-info">
              <div class="master-head">
                <span class="master-name">${escapeHtml(s.name)}</span>
                <span class="badge badge-format">全${s.totalSteps}通</span>
              </div>
              <div class="master-desc">${escapeHtml(s.summary)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-seq="${escapeHtml(s.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-delete-seq="${escapeHtml(s.id)}">削除</button>
            </div>
          </div>
        `,
        )
        .join("")
    }

    const semList = $("seminar-list")
    if (state.data.seminars.length === 0) {
      semList.innerHTML = `<div class="empty-state empty-state-sm">セミナーがまだ登録されていません。</div>`
    } else {
      semList.innerHTML = state.data.seminars
        .map((s) => {
          const appliedCount = state.data.customers.filter(
            (c) =>
              c.seminarId === s.id &&
              (c.seminarStatus === "申込済" || c.seminarStatus === "参加済"),
          ).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-head">
                  <span class="master-name">${escapeHtml(s.name)}</span>
                  <span class="badge badge-format">${escapeHtml(s.format)}</span>
                </div>
                <div class="master-desc">
                  開催日: ${escapeHtml(s.date || "未定")} ／ 参加費: ${escapeHtml(formatYen(s.fee))} ／ 申込: ${appliedCount} / 定員${s.capacity}名
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit-sem="${escapeHtml(s.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-sem="${escapeHtml(s.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }
  }

  function resetSequenceForm() {
    state.editingSequenceId = null
    $("sequence-form").reset()
    $("seq-steps").value = "7"
    $("seq-submit-btn").textContent = "シナリオを追加"
    $("sequence-edit-banner").classList.add("hidden")
  }

  function resetSeminarForm() {
    state.editingSeminarId = null
    $("seminar-form").reset()
    $("sem-fee").value = "0"
    $("sem-capacity").value = "30"
    $("sem-submit-btn").textContent = "セミナーを追加"
    $("seminar-edit-banner").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetCustomerForm()
    resetSequenceForm()
    resetSeminarForm()
  }

  // Copy follow-up email template
  async function copyFollowMail(id) {
    const cust = state.data.customers.find((c) => c.id === id)
    if (!cust) return
    const seq = findSequenceById(cust.sequenceId)
    const sem = findSeminarById(cust.seminarId)
    const text = [
      `件名：【ご案内】${sem ? sem.name : "メルマガ購読ありがとうございます"}（${cust.company} ${cust.name}様）`,
      "",
      `${cust.company}`,
      `${cust.name} 様`,
      "",
      "いつもお世話になっております。",
      seq
        ? `現在「${seq.name}」（${cust.stepProgress}/${seq.totalSteps}通）をお届けしております。`
        : "メルマガをご購読いただきありがとうございます。",
      sem
        ? `お申し込みいただいている「${sem.name}」（開催日：${sem.date || "調整中"} / 形式：${sem.format}）の最新案内をお送りいたします。`
        : "今後のセミナー・勉強会のご案内も随時お送りいたします。",
      "",
      "ご不明点がございましたら、本メールへそのままご返信ください。",
    ].join("\n")

    try {
      await navigator.clipboard.writeText(text)
      showToast(`${cust.name}様宛のフォローメール文面をコピーしました`)
    } catch {
      window.prompt("以下の文面をコピーしてください：", text)
    }
  }

  // Export / Import
  function csvCell(val) {
    const str = String(val ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportCsv() {
    const headers = [
      "顧客ID",
      "会社名・屋号",
      "担当者名",
      "メールアドレス",
      "メルマガ配信状況",
      "購読シナリオ",
      "配信済み通数",
      "申込セミナー",
      "セミナー参加状況",
      "累計購入額(円)",
      "対応メモ",
      "最終更新日",
    ]
    const rows = state.data.customers.map((c) => {
      const seq = findSequenceById(c.sequenceId)
      const sem = findSeminarById(c.seminarId)
      return [
        c.id,
        c.company,
        c.name,
        c.email,
        c.mailStatus,
        seq ? seq.name : "",
        c.stepProgress,
        sem ? sem.name : "",
        c.seminarStatus,
        c.amount,
        c.memo,
        c.updatedAt,
      ]
        .map(csvCell)
        .join(",")
    })
    const bom = "\uFEFF"
    const csv = bom + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    triggerDownload(blob, `expa-daitai-customers-${getTodayString()}.csv`)
    showToast("顧客台帳をCSVダウンロードしました（UTF-8 BOM付き）")
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    triggerDownload(blob, `expa-daitai-backup-${getTodayString()}.json`)
    showToast("全データをJSONファイルへ書き出しました")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = normalizeData(JSON.parse(text))
      if (!parsed) {
        showToast("JSONの形式が正しくありません")
        return
      }
      if (
        !window.confirm(
          `読み込んだJSONデータ（顧客${parsed.customers.length}件・シナリオ${parsed.sequences.length}件・セミナー${parsed.seminars.length}件）で現在のデータを上書き復元しますか？`,
        )
      ) {
        return
      }
      state.data = parsed
      resetAllEditStates()
      await persistData()
      renderAll()
      showToast("JSONファイルからデータを復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    }
  }

  function renderAll() {
    renderKpis()
    renderStatusChips()
    renderCustomerList()
    populateFormSelects()
    renderMasterLists()
  }

  // Event bindings
  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    $("header-new-btn").addEventListener("click", () => {
      resetCustomerForm()
      populateFormSelects()
      switchTab("form")
      $("cust-company").focus()
    })

    // Filters
    $("filter-keyword").addEventListener("input", (e) => {
      state.filters.keyword = e.target.value
      renderCustomerList()
    })
    $("filter-mail-status").addEventListener("change", (e) => {
      state.filters.mailStatus = e.target.value
      renderStatusChips()
      renderCustomerList()
    })
    $("filter-seminar-status").addEventListener("change", (e) => {
      state.filters.seminarStatus = e.target.value
      renderCustomerList()
    })
    $("filter-clear-btn").addEventListener("click", () => {
      state.filters = { keyword: "", mailStatus: "", seminarStatus: "" }
      $("filter-keyword").value = ""
      $("filter-mail-status").value = ""
      $("filter-seminar-status").value = ""
      renderStatusChips()
      renderCustomerList()
    })

    $("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      state.filters.mailStatus = btn.dataset.chipStatus
      $("filter-mail-status").value = state.filters.mailStatus
      renderStatusChips()
      renderCustomerList()
    })

    // Record list delegation
    $("record-list").addEventListener("click", async (e) => {
      const newBtn = e.target.closest("[data-empty-new]")
      if (newBtn) {
        resetCustomerForm()
        populateFormSelects()
        switchTab("form")
        return
      }
      const copyBtn = e.target.closest("[data-copy-mail]")
      if (copyBtn) {
        await copyFollowMail(copyBtn.dataset.copyMail)
        return
      }
      const editBtn = e.target.closest("[data-edit-customer]")
      if (editBtn) {
        startEditCustomer(editBtn.dataset.editCustomer)
        return
      }
      const delBtn = e.target.closest("[data-delete-customer]")
      if (delBtn) {
        const id = delBtn.dataset.deleteCustomer
        const target = state.data.customers.find((c) => c.id === id)
        if (!target) return
        if (!window.confirm(`「${target.company} / ${target.name} 様」を削除しますか？`)) return
        state.data.customers = state.data.customers.filter((c) => c.id !== id)
        if (state.editingCustomerId === id) resetCustomerForm()
        await persistData()
        renderAll()
        showToast("顧客データを削除しました")
      }
    })

    $("record-list").addEventListener("change", async (e) => {
      const mailSel = e.target.closest("[data-quick-mail]")
      if (mailSel) {
        const cust = state.data.customers.find((c) => c.id === mailSel.dataset.quickMail)
        if (!cust) return
        cust.mailStatus = mailSel.value
        cust.updatedAt = getTodayString()
        await persistData()
        renderAll()
        showToast(`${cust.name}様の配信ステータスを「${cust.mailStatus}」へ変更しました`)
        return
      }
      const semSel = e.target.closest("[data-quick-seminar]")
      if (semSel) {
        const cust = state.data.customers.find((c) => c.id === semSel.dataset.quickSeminar)
        if (!cust) return
        cust.seminarStatus = semSel.value
        cust.updatedAt = getTodayString()
        await persistData()
        renderAll()
        showToast(`${cust.name}様のセミナー状況を「${cust.seminarStatus}」へ変更しました`)
      }
    })

    // Customer form
    $("sync-seminar-fee-btn").addEventListener("click", () => {
      const sem = findSeminarById($("cust-seminar").value)
      if (!sem) {
        showToast("先に申込・参加セミナーを選択してください")
        return
      }
      $("cust-amount").value = String(sem.fee)
      showToast(`セミナー参加費（${formatYen(sem.fee)}）を反映しました`)
    })

    $("form-cancel-edit-btn").addEventListener("click", resetCustomerForm)
    $("form-reset-btn").addEventListener("click", resetCustomerForm)

    $("customer-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const company = $("cust-company").value.trim()
      const name = $("cust-name").value.trim()
      const email = $("cust-email").value.trim()
      if (!company || !name || !email) {
        showToast("会社名・担当者名・メールアドレスは必須です")
        return
      }

      const payload = {
        company,
        name,
        email,
        mailStatus: $("cust-mail-status").value,
        sequenceId: $("cust-sequence").value,
        stepProgress: sanitizeNonNegativeInt($("cust-step-progress").value, 0),
        seminarId: $("cust-seminar").value,
        seminarStatus: $("cust-seminar-status").value,
        amount: sanitizeNonNegativeInt($("cust-amount").value, 0),
        memo: $("cust-memo").value.trim(),
        updatedAt: getTodayString(),
      }

      if (state.editingCustomerId) {
        const idx = state.data.customers.findIndex((c) => c.id === state.editingCustomerId)
        if (idx >= 0) {
          state.data.customers[idx] = { id: state.editingCustomerId, ...payload }
        }
        showToast("顧客情報を更新しました")
      } else {
        const newId = generateNextId("CUS", state.data.customers)
        state.data.customers.unshift({ id: newId, ...payload })
        showToast("新しい顧客を登録しました")
      }

      resetCustomerForm()
      await persistData()
      renderAll()
      switchTab("list")
    })

    // Sequence master
    $("sequence-cancel-btn").addEventListener("click", resetSequenceForm)
    $("sequence-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("seq-name").value.trim()
      const summary = $("seq-summary").value.trim()
      if (!name || !summary) {
        showToast("シナリオ名と配信構成は必須です")
        return
      }
      const payload = {
        name,
        totalSteps: Math.max(1, sanitizeNonNegativeInt($("seq-steps").value, 1)),
        summary,
      }
      if (state.editingSequenceId) {
        const idx = state.data.sequences.findIndex((s) => s.id === state.editingSequenceId)
        if (idx >= 0) state.data.sequences[idx] = { id: state.editingSequenceId, ...payload }
        showToast("メルマガシナリオを更新しました")
      } else {
        state.data.sequences.push({ id: generateNextId("SEQ", state.data.sequences), ...payload })
        showToast("メルマガシナリオを追加しました")
      }
      resetSequenceForm()
      await persistData()
      renderAll()
    })

    $("sequence-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-seq]")
      if (editBtn) {
        const seq = findSequenceById(editBtn.dataset.editSeq)
        if (!seq) return
        state.editingSequenceId = seq.id
        $("seq-name").value = seq.name
        $("seq-steps").value = String(seq.totalSteps)
        $("seq-summary").value = seq.summary
        $("seq-submit-btn").textContent = "シナリオを更新"
        $("sequence-edit-banner-text").textContent = `編集中: ${seq.name}`
        $("sequence-edit-banner").classList.remove("hidden")
        return
      }
      const delBtn = e.target.closest("[data-delete-seq]")
      if (delBtn) {
        const id = delBtn.dataset.deleteSeq
        const seq = findSequenceById(id)
        if (!seq) return
        if (!window.confirm(`シナリオ「${seq.name}」を削除しますか？`)) return
        state.data.sequences = state.data.sequences.filter((s) => s.id !== id)
        state.data.customers.forEach((c) => {
          if (c.sequenceId === id) c.sequenceId = ""
        })
        if (state.editingSequenceId === id) resetSequenceForm()
        await persistData()
        renderAll()
        showToast("メルマガシナリオを削除しました")
      }
    })

    // Seminar master
    $("seminar-cancel-btn").addEventListener("click", resetSeminarForm)
    $("seminar-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("sem-name").value.trim()
      if (!name) {
        showToast("セミナー名は必須です")
        return
      }
      const payload = {
        name,
        date: $("sem-date").value,
        format: $("sem-format").value,
        fee: sanitizeNonNegativeInt($("sem-fee").value, 0),
        capacity: Math.max(1, sanitizeNonNegativeInt($("sem-capacity").value, 30)),
      }
      if (state.editingSeminarId) {
        const idx = state.data.seminars.findIndex((s) => s.id === state.editingSeminarId)
        if (idx >= 0) state.data.seminars[idx] = { id: state.editingSeminarId, ...payload }
        showToast("セミナー情報を更新しました")
      } else {
        state.data.seminars.push({ id: generateNextId("SEM", state.data.seminars), ...payload })
        showToast("セミナーを追加しました")
      }
      resetSeminarForm()
      await persistData()
      renderAll()
    })

    $("seminar-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-sem]")
      if (editBtn) {
        const sem = findSeminarById(editBtn.dataset.editSem)
        if (!sem) return
        state.editingSeminarId = sem.id
        $("sem-name").value = sem.name
        $("sem-date").value = sem.date
        $("sem-format").value = sem.format
        $("sem-fee").value = String(sem.fee)
        $("sem-capacity").value = String(sem.capacity)
        $("sem-submit-btn").textContent = "セミナーを更新"
        $("seminar-edit-banner-text").textContent = `編集中: ${sem.name}`
        $("seminar-edit-banner").classList.remove("hidden")
        return
      }
      const delBtn = e.target.closest("[data-delete-sem]")
      if (delBtn) {
        const id = delBtn.dataset.deleteSem
        const sem = findSeminarById(id)
        if (!sem) return
        if (!window.confirm(`セミナー「${sem.name}」を削除しますか？`)) return
        state.data.seminars = state.data.seminars.filter((s) => s.id !== id)
        state.data.customers.forEach((c) => {
          if (c.seminarId === id) c.seminarId = ""
        })
        if (state.editingSeminarId === id) resetSeminarForm()
        await persistData()
        renderAll()
        showToast("セミナーを削除しました")
      }
    })

    // Folder & Data controls
    $("bar-connect-btn").addEventListener("click", connectFolder)
    $("bar-reconnect-btn").addEventListener("click", reconnectFolder)
    $("bar-disconnect-btn").addEventListener("click", disconnectFolder)
    $("fs-connect-btn").addEventListener("click", connectFolder)
    $("fs-reconnect-btn").addEventListener("click", reconnectFolder)
    $("fs-disconnect-btn").addEventListener("click", disconnectFolder)
    $("fs-save-now-btn").addEventListener("click", async () => {
      if (state.fs.status !== "connected" || !state.fs.dirHandle) return
      try {
        await writeDataToFolder(state.fs.dirHandle)
        renderStorageStatus()
        showToast("ローカルフォルダへ今すぐ保存しました")
      } catch {
        state.fs.status = "reconnect"
        renderStorageStatus()
        showToast("保存に失敗しました。再接続をお試しください")
      }
    })

    $("export-csv-btn").addEventListener("click", exportCsv)
    $("export-json-btn").addEventListener("click", exportJson)
    $("import-json-btn").addEventListener("click", () => $("import-json-input").click())
    $("import-json-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      await importJsonFile(file)
      e.target.value = ""
    })

    $("reseed-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "現在のデータを上書きして、サンプルデータ（日本企業6件・メルマガ3件・セミナー3件）を再投入しますか？",
        )
      ) {
        return
      }
      state.data = createSeedData()
      resetAllEditStates()
      await persistData()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    $("reset-all-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "本当にすべての顧客・メルマガ・セミナーデータを削除して0件に初期化しますか？\n（この操作は取り消せません）",
        )
      ) {
        return
      }
      state.data = createEmptyData()
      resetAllEditStates()
      await persistData()
      renderAll()
      showToast("全データを初期化しました（0件）")
    })
  }

  // Boot
  async function init() {
    const saved = loadFromLocalStorage()
    if (saved) {
      state.data = saved
    } else {
      state.data = createSeedData()
      saveToLocalStorage()
    }
    bindEvents()
    renderAll()
    await initFileSystemState()
  }

  init()
})()
