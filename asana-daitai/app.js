;(() => {
  "use strict"

  const STORAGE_KEY = "asana_daitai_board_v1"
  const DATA_FILE_NAME = "asana-daitai-data.json"
  const IDB_NAME = "asana_daitai_fs_handles"
  const IDB_STORE = "handles"
  const IDB_KEY = "syncDirHandle"

  const STATUS_OPTIONS = ["未着手", "進行中", "レビュー中", "完了"]
  const PRIORITY_OPTIONS = ["高", "中", "低"]

  let state = {
    projects: [],
    members: [],
    tasks: [],
  }

  let uiState = {
    activeTab: "list",
    search: "",
    projectId: "",
    status: "",
    ownerId: "",
    quickFilter: "all",
    editingTaskId: null,
    editingProjectId: null,
    editingMemberId: null,
  }

  let fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    connected: false,
    needsReconnect: false,
  }

  let toastTimer = null

  // ---------- Utility helpers ----------
  function formatDateISO(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, "0")
    const d = String(date.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function todayISO() {
    return formatDateISO(new Date())
  }

  function offsetDateISO(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return formatDateISO(d)
  }

  function nowLabel() {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    const h = String(d.getHours()).padStart(2, "0")
    const min = String(d.getMinutes()).padStart(2, "0")
    return `${y}-${m}-${day} ${h}:${min}`
  }

  function generateId(prefix) {
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
    return `${prefix}-${Date.now().toString(36).slice(-4).toUpperCase()}${rand}`
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function isTaskOverdue(task) {
    if (!task.dueDate || task.status === "完了") return false
    return task.dueDate < todayISO()
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // ---------- Sample Data ----------
  function createSampleData() {
    const projects = [
      {
        id: "P-01",
        name: "コーポレートサイト刷新",
        manager: "佐藤 健一",
        deadline: offsetDateISO(20),
      },
      {
        id: "P-02",
        name: "業務DX・顧客台帳移行",
        manager: "鈴木 美咲",
        deadline: offsetDateISO(30),
      },
      {
        id: "P-03",
        name: "新規LP公開＆広告テスト",
        manager: "高橋 翔太",
        deadline: offsetDateISO(25),
      },
    ]

    const members = [
      {
        id: "M-01",
        name: "佐藤 健一",
        role: "PM / 進行管理",
      },
      {
        id: "M-02",
        name: "鈴木 美咲",
        role: "UIデザイン / フロントエンド",
      },
      {
        id: "M-03",
        name: "高橋 翔太",
        role: "システム設計 / 検証",
      },
    ]

    const updatedAt = nowLabel()
    const tasks = [
      {
        id: "T-001",
        title: "トップページデザイン最終承認",
        projectId: "P-01",
        section: "デザイン・設計",
        ownerId: "M-02",
        startDate: offsetDateISO(-10),
        dueDate: offsetDateISO(-2),
        priority: "高",
        status: "レビュー中",
        isMilestone: true,
        memo: "役員レビューの修正反映済み。最終OKが出次第、実装工程へ引き継ぎます。",
        updatedAt,
      },
      {
        id: "T-002",
        title: "レスポンシブ実装＆表示崩れ検証",
        projectId: "P-01",
        section: "実装・構築",
        ownerId: "M-03",
        startDate: offsetDateISO(-3),
        dueDate: offsetDateISO(5),
        priority: "高",
        status: "進行中",
        isMilestone: false,
        memo: "PC幅・スマホ375px幅の双方でヘッダーと料金表の折り返しを確認する。",
        updatedAt,
      },
      {
        id: "T-003",
        title: "旧CSVデータのクレンジング・重複統合",
        projectId: "P-02",
        section: "データ移行",
        ownerId: "M-01",
        startDate: offsetDateISO(-5),
        dueDate: offsetDateISO(3),
        priority: "高",
        status: "進行中",
        isMilestone: false,
        memo: "電話番号のハイフン表記ゆれと法人名の旧社名を統合中。",
        updatedAt,
      },
      {
        id: "T-004",
        title: "本番データ移行＆切り戻し訓練完了",
        projectId: "P-02",
        section: "テスト・検収",
        ownerId: "M-03",
        startDate: offsetDateISO(6),
        dueDate: offsetDateISO(14),
        priority: "中",
        status: "未着手",
        isMilestone: true,
        memo: "金曜夜間にリハーサルを実施し、手順書と所要時間を確定する。",
        updatedAt,
      },
      {
        id: "T-005",
        title: "訴求コピー3案作成と構成ワイヤー確定",
        projectId: "P-03",
        section: "要件定義・企画",
        ownerId: "M-01",
        startDate: offsetDateISO(-12),
        dueDate: offsetDateISO(-4),
        priority: "中",
        status: "完了",
        isMilestone: false,
        memo: "A/Bテスト用の見出し案2パターンを採用決定。Figmaへ反映済み。",
        updatedAt,
      },
      {
        id: "T-006",
        title: "LP公開＆計測タグ発火テスト完了",
        projectId: "P-03",
        section: "リリース・運用",
        ownerId: "M-02",
        startDate: offsetDateISO(12),
        dueDate: offsetDateISO(21),
        priority: "低",
        status: "未着手",
        isMilestone: true,
        memo: "CV計測タグと問い合わせ完了サンクスページの遷移を本番直前に確認。",
        updatedAt,
      },
    ]

    return { projects, members, tasks }
  }

  function normalizeLoadedData(raw) {
    if (!raw || typeof raw !== "object") return null
    const projects = Array.isArray(raw.projects)
      ? raw.projects
          .filter((p) => p && typeof p.name === "string" && p.name.trim())
          .map((p) => ({
            id: String(p.id || generateId("P")),
            name: p.name.trim(),
            manager: String(p.manager || "").trim(),
            deadline: String(p.deadline || "").trim(),
          }))
      : []

    const members = Array.isArray(raw.members)
      ? raw.members
          .filter((m) => m && typeof m.name === "string" && m.name.trim())
          .map((m) => ({
            id: String(m.id || generateId("M")),
            name: m.name.trim(),
            role: String(m.role || "").trim(),
          }))
      : []

    const tasks = Array.isArray(raw.tasks)
      ? raw.tasks
          .filter((t) => t && typeof t.title === "string" && t.title.trim())
          .map((t) => ({
            id: String(t.id || generateId("T")),
            title: t.title.trim(),
            projectId: String(t.projectId || ""),
            section: String(t.section || "").trim(),
            ownerId: String(t.ownerId || ""),
            startDate: String(t.startDate || "").trim(),
            dueDate: String(t.dueDate || "").trim(),
            priority: PRIORITY_OPTIONS.includes(t.priority) ? t.priority : "中",
            status: STATUS_OPTIONS.includes(t.status) ? t.status : "未着手",
            isMilestone: Boolean(t.isMilestone),
            memo: String(t.memo || "").trim(),
            updatedAt: String(t.updatedAt || nowLabel()),
          }))
      : []

    return { projects, members, tasks }
  }

  // ---------- IndexedDB for File System Access Handle ----------
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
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
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IndexedDB errors in restricted contexts
    }
  }

  async function loadStoredDirHandle() {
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

  async function clearStoredDirHandle() {
    try {
      const db = await openHandleDb()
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

  // ---------- Persistence ----------
  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザの保存領域への書き込みに失敗しました")
    }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      return normalizeLoadedData(parsed)
    } catch {
      return null
    }
  }

  async function writeStateToFolder() {
    if (!fsState.connected || !fsState.dirHandle) return
    try {
      const fileHandle = await fsState.dirHandle.getFileHandle(DATA_FILE_NAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
      updateStorageUI()
      showToast("フォルダへの自動保存に失敗したため、ブラウザ内保存へ切り替えました")
    }
  }

  async function readStateFromFolder(dirHandle) {
    try {
      const fileHandle = await dirHandle.getFileHandle(DATA_FILE_NAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeLoadedData(JSON.parse(text))
    } catch {
      return null
    }
  }

  function persistState() {
    saveToLocalStorage()
    if (fsState.connected && fsState.dirHandle) {
      void writeStateToFolder()
    }
  }

  function updateStorageUI() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const barConnect = document.getElementById("bar-connect-folder-btn")
    const barReconnect = document.getElementById("bar-reconnect-folder-btn")
    const dataConnect = document.getElementById("data-connect-folder-btn")
    const dataReconnect = document.getElementById("data-reconnect-folder-btn")
    const dataDisconnect = document.getElementById("data-disconnect-folder-btn")
    const desc = document.getElementById("folder-sync-description")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!fsState.supported) {
      statusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中 ※このブラウザはフォルダ自動保存非対応"
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      dataConnect.disabled = true
      dataConnect.textContent = "このブラウザは非対応（localStorage動作中）"
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      if (desc) {
        desc.textContent =
          "現在のブラウザは File System Access API に非対応のため、ブラウザ内保存（localStorage）へ自動フォールバックしています。バックアップはJSON保存をご利用ください。"
      }
      return
    }

    if (fsState.connected && fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：ローカルフォルダ「${fsState.dirHandle.name} / ${DATA_FILE_NAME}」へ自動保存中（localStorageにも同時保存）`
      barConnect.textContent = "保存先フォルダを変更"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      dataConnect.textContent = "保存先フォルダを変更"
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (fsState.needsReconnect && fsState.dirHandle) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `保存先：ブラウザ内（localStorage）※前回フォルダ「${fsState.dirHandle.name}」への再接続が可能です`
      barConnect.textContent = "別のフォルダを選択"
      barConnect.classList.remove("hidden")
      barReconnect.classList.remove("hidden")
      dataConnect.textContent = "別のフォルダを選択"
      dataReconnect.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
    } else {
      statusText.textContent = "保存先：ブラウザ内（localStorage）に自動保存中"
      barConnect.textContent = "フォルダ自動保存を設定"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      dataConnect.textContent = "保存先フォルダを選択"
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  async function connectFolder() {
    if (!fsState.supported) return
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const perm = await handle.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("フォルダへの書き込み権限が許可されませんでした")
        return
      }
      fsState.dirHandle = handle
      fsState.connected = true
      fsState.needsReconnect = false
      await saveStoredDirHandle(handle)

      const existing = await readStateFromFolder(handle)
      if (
        existing &&
        (existing.tasks.length > 0 || existing.projects.length > 0 || existing.members.length > 0)
      ) {
        const shouldLoad = window.confirm(
          `選択したフォルダに保存済みの「${DATA_FILE_NAME}」が見つかりました。\nフォルダ内のデータを読み込みますか？\n（キャンセルを選ぶと現在の画面データで上書き保存します）`,
        )
        if (shouldLoad) {
          state = existing
          saveToLocalStorage()
          resetAllEditStates()
          renderAll()
          updateStorageUI()
          showToast(`フォルダ「${handle.name}」からデータを読み込みました`)
          return
        }
      }

      await writeStateToFolder()
      updateStorageUI()
      showToast(`フォルダ「${handle.name}」への自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ接続を完了できませんでした")
    }
  }

  async function reconnectFolder() {
    if (!fsState.dirHandle) return
    try {
      const perm = await fsState.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("再接続の権限が許可されませんでした")
        return
      }
      fsState.connected = true
      fsState.needsReconnect = false

      const existing = await readStateFromFolder(fsState.dirHandle)
      if (existing) {
        state = existing
        saveToLocalStorage()
        resetAllEditStates()
        renderAll()
      } else {
        await writeStateToFolder()
      }
      updateStorageUI()
      showToast(`フォルダ「${fsState.dirHandle.name}」へ再接続しました`)
    } catch {
      showToast("前回フォルダへの再接続に失敗しました。再度フォルダを選択してください")
    }
  }

  async function disconnectFolder() {
    fsState.dirHandle = null
    fsState.connected = false
    fsState.needsReconnect = false
    await clearStoredDirHandle()
    updateStorageUI()
    showToast("フォルダ自動保存を解除し、ブラウザ内保存へ戻しました")
  }

  async function initStoredFolderHandle() {
    if (!fsState.supported) {
      updateStorageUI()
      return
    }
    const handle = await loadStoredDirHandle()
    if (!handle) {
      updateStorageUI()
      return
    }
    fsState.dirHandle = handle
    try {
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsState.connected = true
        fsState.needsReconnect = false
        const existing = await readStateFromFolder(handle)
        if (existing) {
          state = existing
          saveToLocalStorage()
          renderAll()
        }
      } else {
        fsState.connected = false
        fsState.needsReconnect = true
      }
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
    }
    updateStorageUI()
  }

  // ---------- Lookup Helpers ----------
  function getProjectName(projectId) {
    if (!projectId) return "未設定"
    const found = state.projects.find((p) => p.id === projectId)
    return found ? found.name : "未設定"
  }

  function getMemberName(ownerId) {
    if (!ownerId) return "未割当"
    const found = state.members.find((m) => m.id === ownerId)
    return found ? found.name : "未割当"
  }

  // ---------- Tab Navigation ----------
  function switchTab(tabName) {
    uiState.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // ---------- Render Select Options ----------
  function renderSelectOptions() {
    // Filter selects
    const filterProject = document.getElementById("filter-project")
    const prevFilterProject = uiState.projectId
    filterProject.innerHTML = `<option value="">すべてのプロジェクト</option>`
    state.projects.forEach((p) => {
      const opt = document.createElement("option")
      opt.value = p.id
      opt.textContent = p.name
      filterProject.appendChild(opt)
    })
    if (state.projects.some((p) => p.id === prevFilterProject)) {
      filterProject.value = prevFilterProject
    } else {
      uiState.projectId = ""
      filterProject.value = ""
    }

    const filterOwner = document.getElementById("filter-owner")
    const prevFilterOwner = uiState.ownerId
    filterOwner.innerHTML = `<option value="">すべての担当者</option>`
    state.members.forEach((m) => {
      const opt = document.createElement("option")
      opt.value = m.id
      opt.textContent = m.name
      filterOwner.appendChild(opt)
    })
    if (state.members.some((m) => m.id === prevFilterOwner)) {
      filterOwner.value = prevFilterOwner
    } else {
      uiState.ownerId = ""
      filterOwner.value = ""
    }

    // Form selects
    const taskProject = document.getElementById("task-project")
    const currentTaskProject = taskProject.value
    taskProject.innerHTML = `<option value="">（プロジェクト未設定）</option>`
    state.projects.forEach((p) => {
      const opt = document.createElement("option")
      opt.value = p.id
      opt.textContent = p.name
      taskProject.appendChild(opt)
    })
    if (state.projects.some((p) => p.id === currentTaskProject)) {
      taskProject.value = currentTaskProject
    } else {
      taskProject.value = ""
    }

    const taskOwner = document.getElementById("task-owner")
    const currentTaskOwner = taskOwner.value
    taskOwner.innerHTML = `<option value="">（担当者未割当）</option>`
    state.members.forEach((m) => {
      const opt = document.createElement("option")
      opt.value = m.id
      opt.textContent = m.role ? `${m.name}（${m.role}）` : m.name
      taskOwner.appendChild(opt)
    })
    if (state.members.some((m) => m.id === currentTaskOwner)) {
      taskOwner.value = currentTaskOwner
    } else {
      taskOwner.value = ""
    }
  }

  // ---------- Render KPI & Task List ----------
  function renderKpis() {
    const total = state.tasks.length
    const inProgress = state.tasks.filter((t) => t.status === "進行中").length
    const milestones = state.tasks.filter((t) => t.isMilestone).length
    const overdue = state.tasks.filter((t) => isTaskOverdue(t)).length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-in-progress").textContent = `${inProgress}件`
    document.getElementById("kpi-milestone").textContent = `${milestones}件`
    document.getElementById("kpi-overdue").textContent = `${overdue}件`
  }

  function getFilteredTasks() {
    const q = uiState.search.trim().toLowerCase()
    return state.tasks.filter((t) => {
      if (uiState.projectId && t.projectId !== uiState.projectId) return false
      if (uiState.status && t.status !== uiState.status) return false
      if (uiState.ownerId && t.ownerId !== uiState.ownerId) return false
      if (uiState.quickFilter === "milestone" && !t.isMilestone) return false
      if (uiState.quickFilter === "overdue" && !isTaskOverdue(t)) return false

      if (q) {
        const haystack = [
          t.id,
          t.title,
          t.section,
          t.memo,
          getProjectName(t.projectId),
          getMemberName(t.ownerId),
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }

  function statusBadgeClass(status) {
    if (status === "進行中") return "badge-status-progress"
    if (status === "レビュー中") return "badge-status-review"
    if (status === "完了") return "badge-status-done"
    return "badge-status-todo"
  }

  function priorityBadgeClass(priority) {
    if (priority === "高") return "badge-priority-high"
    if (priority === "中") return "badge-priority-mid"
    return "badge-priority-low"
  }

  function renderTaskList() {
    renderKpis()
    const listEl = document.getElementById("task-list")
    const countEl = document.getElementById("list-count-text")
    const filtered = getFilteredTasks()

    countEl.textContent = `全${state.tasks.length}件中 ${filtered.length}件表示`

    if (state.tasks.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>登録されているタスクはまだありません。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new-task">
              ＋ 最初のタスクを登録
            </button>
            <button type="button" class="btn btn-sm" data-empty-action="go-data">
              サンプルデータを再投入する
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>条件に一致するタスクがありません。</p>
          <button type="button" class="btn btn-sm" data-empty-action="clear-filters">
            絞り込み条件をクリア
          </button>
        </div>
      `
      return
    }

    listEl.innerHTML = filtered
      .map((t) => {
        const overdue = isTaskOverdue(t)
        const cardClasses = ["record-card"]
        if (t.isMilestone) cardClasses.push("is-milestone")
        if (t.status === "完了") cardClasses.push("is-done")
        if (overdue) cardClasses.push("is-overdue")

        const dateRange =
          t.startDate || t.dueDate
            ? `${t.startDate || "未定"} 〜 ${t.dueDate || "未定"}`
            : "日程未設定"

        const statusOptionsHtml = STATUS_OPTIONS.map(
          (st) =>
            `<option value="${escapeHtml(st)}" ${t.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="${cardClasses.join(" ")}" data-task-id="${escapeHtml(t.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(t.id)}</div>
                <h3 class="record-title">${escapeHtml(t.title)}</h3>
              </div>
              <div class="record-badges">
                ${
                  t.isMilestone ? `<span class="badge badge-milestone">◆ マイルストーン</span>` : ""
                }
                <span class="badge ${priorityBadgeClass(t.priority)}">優先度：${escapeHtml(t.priority)}</span>
                <span class="badge ${statusBadgeClass(t.status)}">${escapeHtml(t.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">プロジェクト</span>
                <span class="meta-value">${escapeHtml(getProjectName(t.projectId))}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">セクション / 工程</span>
                <span class="meta-value">${escapeHtml(t.section || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">担当者</span>
                <span class="meta-value">${escapeHtml(getMemberName(t.ownerId))}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">開始日 〜 期日</span>
                <span class="meta-value ${overdue ? "is-overdue" : ""}">
                  ${escapeHtml(dateRange)}${overdue ? "（期限超過）" : ""}
                </span>
              </div>
            </div>

            ${t.memo ? `<div class="record-memo">${escapeHtml(t.memo)}</div>` : ""}

            <div class="record-footer">
              <label class="quick-status-wrap">
                <span>ステータス変更：</span>
                <select
                  class="quick-status-select"
                  data-action="quick-status"
                  data-id="${escapeHtml(t.id)}"
                  aria-label="${escapeHtml(t.title)}のステータスを変更"
                >
                  ${statusOptionsHtml}
                </select>
              </label>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-task"
                  data-id="${escapeHtml(t.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-task"
                  data-id="${escapeHtml(t.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  // ---------- Task Form CRUD ----------
  function resetTaskForm() {
    uiState.editingTaskId = null
    document.getElementById("task-form").reset()
    document.getElementById("task-id").value = ""
    document.getElementById("task-priority").value = "中"
    document.getElementById("task-status").value = "未着手"
    document.getElementById("task-milestone").checked = false
    document.getElementById("form-heading").textContent = "新規タスクを登録"
    document.getElementById("task-submit-btn").textContent = "タスクを登録する"
    document.getElementById("task-edit-banner").classList.add("hidden")
  }

  function startEditTask(taskId) {
    const task = state.tasks.find((t) => t.id === taskId)
    if (!task) return
    uiState.editingTaskId = task.id
    renderSelectOptions()

    document.getElementById("task-id").value = task.id
    document.getElementById("task-title").value = task.title
    document.getElementById("task-project").value = state.projects.some(
      (p) => p.id === task.projectId,
    )
      ? task.projectId
      : ""
    document.getElementById("task-section").value = task.section || ""
    document.getElementById("task-owner").value = state.members.some((m) => m.id === task.ownerId)
      ? task.ownerId
      : ""
    document.getElementById("task-start-date").value = task.startDate || ""
    document.getElementById("task-due-date").value = task.dueDate || ""
    document.getElementById("task-priority").value = task.priority
    document.getElementById("task-status").value = task.status
    document.getElementById("task-milestone").checked = Boolean(task.isMilestone)
    document.getElementById("task-memo").value = task.memo || ""

    document.getElementById("form-heading").textContent = `タスクを編集（${task.id}）`
    document.getElementById("task-submit-btn").textContent = "変更を保存する"
    document.getElementById("task-edit-banner-text").textContent =
      `編集中：${task.id}「${task.title}」`
    document.getElementById("task-edit-banner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function handleTaskSubmit(event) {
    event.preventDefault()
    const title = document.getElementById("task-title").value.trim()
    if (!title) {
      showToast("タスク名を入力してください")
      document.getElementById("task-title").focus()
      return
    }

    const startDate = document.getElementById("task-start-date").value.trim()
    const dueDate = document.getElementById("task-due-date").value.trim()
    if (startDate && dueDate && startDate > dueDate) {
      showToast("期日は開始日以降の日付を指定してください")
      document.getElementById("task-due-date").focus()
      return
    }

    const payload = {
      title,
      projectId: document.getElementById("task-project").value,
      section: document.getElementById("task-section").value.trim(),
      ownerId: document.getElementById("task-owner").value,
      startDate,
      dueDate,
      priority: document.getElementById("task-priority").value,
      status: document.getElementById("task-status").value,
      isMilestone: document.getElementById("task-milestone").checked,
      memo: document.getElementById("task-memo").value.trim(),
      updatedAt: nowLabel(),
    }

    if (uiState.editingTaskId) {
      const idx = state.tasks.findIndex((t) => t.id === uiState.editingTaskId)
      if (idx !== -1) {
        state.tasks[idx] = { ...state.tasks[idx], ...payload }
        persistState()
        resetTaskForm()
        renderAll()
        switchTab("list")
        showToast(`タスク「${payload.title}」を更新しました`)
        return
      }
    }

    const newTask = {
      id: generateId("T"),
      ...payload,
    }
    state.tasks.unshift(newTask)
    persistState()
    resetTaskForm()
    renderAll()
    switchTab("list")
    showToast(`タスク「${newTask.title}」を登録しました`)
  }

  function deleteTask(taskId) {
    const task = state.tasks.find((t) => t.id === taskId)
    if (!task) return
    if (!window.confirm(`タスク「${task.title}」を削除しますか？\nこの操作は取り消せません。`)) {
      return
    }
    state.tasks = state.tasks.filter((t) => t.id !== taskId)
    if (uiState.editingTaskId === taskId) {
      resetTaskForm()
    }
    persistState()
    renderAll()
    showToast(`タスク「${task.title}」を削除しました`)
  }

  function quickChangeStatus(taskId, nextStatus) {
    const task = state.tasks.find((t) => t.id === taskId)
    if (!task || !STATUS_OPTIONS.includes(nextStatus)) return
    task.status = nextStatus
    task.updatedAt = nowLabel()
    persistState()
    renderTaskList()
    showToast(`「${task.title}」を「${nextStatus}」に変更しました`)
  }

  // ---------- Master CRUD: Projects ----------
  function renderProjectMasterList() {
    const container = document.getElementById("project-master-list")
    if (state.projects.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>プロジェクトはまだ登録されていません。</p></div>`
      return
    }
    container.innerHTML = state.projects
      .map((p) => {
        const count = state.tasks.filter((t) => t.projectId === p.id).length
        const metaParts = []
        if (p.manager) metaParts.push(`責任者：${p.manager}`)
        if (p.deadline) metaParts.push(`納期：${p.deadline}`)
        metaParts.push(`紐づくタスク：${count}件`)

        return `
          <div class="master-item" data-project-id="${escapeHtml(p.id)}">
            <div class="master-info">
              <span class="master-name">${escapeHtml(p.name)}</span>
              <span class="master-desc">${escapeHtml(metaParts.join(" ／ "))}</span>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="edit-project"
                data-id="${escapeHtml(p.id)}"
              >
                編集
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-action="delete-project"
                data-id="${escapeHtml(p.id)}"
              >
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function resetProjectForm() {
    uiState.editingProjectId = null
    document.getElementById("project-master-form").reset()
    document.getElementById("project-edit-id").value = ""
    document.getElementById("project-submit-btn").textContent = "プロジェクトを追加"
    document.getElementById("project-edit-banner").classList.add("hidden")
  }

  function startEditProject(projectId) {
    const project = state.projects.find((p) => p.id === projectId)
    if (!project) return
    uiState.editingProjectId = project.id
    document.getElementById("project-edit-id").value = project.id
    document.getElementById("project-name").value = project.name
    document.getElementById("project-manager").value = project.manager || ""
    document.getElementById("project-deadline").value = project.deadline || ""
    document.getElementById("project-submit-btn").textContent = "変更を保存"
    document.getElementById("project-edit-banner-text").textContent = `編集中：「${project.name}」`
    document.getElementById("project-edit-banner").classList.remove("hidden")
    document.getElementById("project-name").focus()
  }

  function handleProjectSubmit(event) {
    event.preventDefault()
    const name = document.getElementById("project-name").value.trim()
    if (!name) {
      showToast("プロジェクト名を入力してください")
      document.getElementById("project-name").focus()
      return
    }
    const manager = document.getElementById("project-manager").value.trim()
    const deadline = document.getElementById("project-deadline").value.trim()

    if (uiState.editingProjectId) {
      const idx = state.projects.findIndex((p) => p.id === uiState.editingProjectId)
      if (idx !== -1) {
        state.projects[idx] = { ...state.projects[idx], name, manager, deadline }
        persistState()
        resetProjectForm()
        renderAll()
        showToast(`プロジェクト「${name}」を更新しました`)
        return
      }
    }

    state.projects.push({
      id: generateId("P"),
      name,
      manager,
      deadline,
    })
    persistState()
    resetProjectForm()
    renderAll()
    showToast(`プロジェクト「${name}」を追加しました`)
  }

  function deleteProject(projectId) {
    const project = state.projects.find((p) => p.id === projectId)
    if (!project) return
    const linkedCount = state.tasks.filter((t) => t.projectId === projectId).length
    const msg =
      linkedCount > 0
        ? `プロジェクト「${project.name}」を削除しますか？\n紐づく${linkedCount}件のタスクは「プロジェクト未設定」になります。`
        : `プロジェクト「${project.name}」を削除しますか？`
    if (!window.confirm(msg)) return

    state.projects = state.projects.filter((p) => p.id !== projectId)
    state.tasks.forEach((t) => {
      if (t.projectId === projectId) t.projectId = ""
    })
    if (uiState.editingProjectId === projectId) {
      resetProjectForm()
    }
    if (uiState.projectId === projectId) {
      uiState.projectId = ""
    }
    persistState()
    renderAll()
    showToast(`プロジェクト「${project.name}」を削除しました`)
  }

  // ---------- Master CRUD: Members ----------
  function renderMemberMasterList() {
    const container = document.getElementById("member-master-list")
    if (state.members.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>担当者はまだ登録されていません。</p></div>`
      return
    }
    container.innerHTML = state.members
      .map((m) => {
        const count = state.tasks.filter((t) => t.ownerId === m.id).length
        const desc = `${m.role || "役割未設定"} ／ 担当タスク：${count}件`
        return `
          <div class="master-item" data-member-id="${escapeHtml(m.id)}">
            <div class="master-info">
              <span class="master-name">${escapeHtml(m.name)}</span>
              <span class="master-desc">${escapeHtml(desc)}</span>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="edit-member"
                data-id="${escapeHtml(m.id)}"
              >
                編集
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-action="delete-member"
                data-id="${escapeHtml(m.id)}"
              >
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function resetMemberForm() {
    uiState.editingMemberId = null
    document.getElementById("member-master-form").reset()
    document.getElementById("member-edit-id").value = ""
    document.getElementById("member-submit-btn").textContent = "担当者を追加"
    document.getElementById("member-edit-banner").classList.add("hidden")
  }

  function startEditMember(memberId) {
    const member = state.members.find((m) => m.id === memberId)
    if (!member) return
    uiState.editingMemberId = member.id
    document.getElementById("member-edit-id").value = member.id
    document.getElementById("member-name").value = member.name
    document.getElementById("member-role").value = member.role || ""
    document.getElementById("member-submit-btn").textContent = "変更を保存"
    document.getElementById("member-edit-banner-text").textContent = `編集中：「${member.name}」`
    document.getElementById("member-edit-banner").classList.remove("hidden")
    document.getElementById("member-name").focus()
  }

  function handleMemberSubmit(event) {
    event.preventDefault()
    const name = document.getElementById("member-name").value.trim()
    if (!name) {
      showToast("担当者氏名を入力してください")
      document.getElementById("member-name").focus()
      return
    }
    const role = document.getElementById("member-role").value.trim()

    if (uiState.editingMemberId) {
      const idx = state.members.findIndex((m) => m.id === uiState.editingMemberId)
      if (idx !== -1) {
        state.members[idx] = { ...state.members[idx], name, role }
        persistState()
        resetMemberForm()
        renderAll()
        showToast(`担当者「${name}」を更新しました`)
        return
      }
    }

    state.members.push({
      id: generateId("M"),
      name,
      role,
    })
    persistState()
    resetMemberForm()
    renderAll()
    showToast(`担当者「${name}」を追加しました`)
  }

  function deleteMember(memberId) {
    const member = state.members.find((m) => m.id === memberId)
    if (!member) return
    const linkedCount = state.tasks.filter((t) => t.ownerId === memberId).length
    const msg =
      linkedCount > 0
        ? `担当者「${member.name}」を削除しますか？\n担当中の${linkedCount}件のタスクは「未割当」になります。`
        : `担当者「${member.name}」を削除しますか？`
    if (!window.confirm(msg)) return

    state.members = state.members.filter((m) => m.id !== memberId)
    state.tasks.forEach((t) => {
      if (t.ownerId === memberId) t.ownerId = ""
    })
    if (uiState.editingMemberId === memberId) {
      resetMemberForm()
    }
    if (uiState.ownerId === memberId) {
      uiState.ownerId = ""
    }
    persistState()
    renderAll()
    showToast(`担当者「${member.name}」を削除しました`)
  }

  // ---------- Data Export / Import / Reset ----------
  function downloadBlob(content, mimeType, filename) {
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

  function csvEscape(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  function exportCsv() {
    const headers = [
      "タスクID",
      "タスク名",
      "プロジェクト",
      "セクション/工程",
      "担当者",
      "開始日",
      "期日",
      "優先度",
      "ステータス",
      "マイルストーン",
      "メモ",
      "更新日時",
    ]
    const rows = state.tasks.map((t) => [
      t.id,
      t.title,
      getProjectName(t.projectId),
      t.section || "",
      getMemberName(t.ownerId),
      t.startDate || "",
      t.dueDate || "",
      t.priority,
      t.status,
      t.isMilestone ? "はい" : "いいえ",
      t.memo || "",
      t.updatedAt || "",
    ])

    const csvLines = [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n")
    downloadBlob(
      `\uFEFF${csvLines}`,
      "text/csv;charset=utf-8;",
      `asana-daitai-tasks-${todayISO()}.csv`,
    )
    showToast(`CSV（${state.tasks.length}件）をダウンロードしました`)
  }

  function exportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "asana-daitai",
      version: 1,
      ...state,
    }
    downloadBlob(
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8;",
      `asana-daitai-backup-${todayISO()}.json`,
    )
    showToast("JSONバックアップを保存しました")
  }

  function handleImportJson(event) {
    const input = event.target
    const file = input.files && input.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        const normalized = normalizeLoadedData(parsed)
        if (!normalized) {
          showToast("JSONの形式が正しくありません")
          return
        }
        const ok = window.confirm(
          `JSONファイル「${file.name}」から復元しますか？\n現在のデータは上書きされます（タスク${normalized.tasks.length}件・プロジェクト${normalized.projects.length}件・担当者${normalized.members.length}件）。`,
        )
        if (!ok) return

        state = normalized
        resetAllEditStates()
        resetFilters()
        persistState()
        renderAll()
        switchTab("list")
        showToast("JSONバックアップから復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      } finally {
        input.value = ""
      }
    }
    reader.readAsText(file, "utf-8")
  }

  function seedSampleData() {
    if (
      !window.confirm(
        "サンプルデータ（6タスク・3プロジェクト・3担当者）を再投入しますか？\n現在のデータは上書きされます。",
      )
    ) {
      return
    }
    state = createSampleData()
    resetAllEditStates()
    resetFilters()
    persistState()
    renderAll()
    switchTab("list")
    showToast("サンプルデータを再投入しました")
  }

  function resetAllData() {
    if (
      !window.confirm(
        "すべてのタスク・プロジェクト・担当者データを0件に初期化しますか？\nこの操作は取り消せません。",
      )
    ) {
      return
    }
    state = { projects: [], members: [], tasks: [] }
    resetAllEditStates()
    resetFilters()
    persistState()
    renderAll()
    switchTab("list")
    showToast("全データを0件に初期化しました")
  }

  // ---------- Filter & State Helpers ----------
  function resetAllEditStates() {
    resetTaskForm()
    resetProjectForm()
    resetMemberForm()
  }

  function resetFilters() {
    uiState.search = ""
    uiState.projectId = ""
    uiState.status = ""
    uiState.ownerId = ""
    uiState.quickFilter = "all"

    document.getElementById("filter-search").value = ""
    document.getElementById("filter-project").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-owner").value = ""
    document.querySelectorAll("#quick-filter-chips .chip-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.quickFilter === "all")
    })
  }

  function renderAll() {
    renderSelectOptions()
    renderTaskList()
    renderProjectMasterList()
    renderMemberMasterList()
  }

  // ---------- Event Binding ----------
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header & List new task buttons
    document.getElementById("header-new-task-btn").addEventListener("click", () => {
      resetTaskForm()
      renderSelectOptions()
      switchTab("form")
      document.getElementById("task-title").focus()
    })

    document.getElementById("list-add-task-btn").addEventListener("click", () => {
      resetTaskForm()
      renderSelectOptions()
      switchTab("form")
      document.getElementById("task-title").focus()
    })

    // Filters
    document.getElementById("filter-search").addEventListener("input", (e) => {
      uiState.search = e.target.value
      renderTaskList()
    })
    document.getElementById("filter-project").addEventListener("change", (e) => {
      uiState.projectId = e.target.value
      renderTaskList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      uiState.status = e.target.value
      renderTaskList()
    })
    document.getElementById("filter-owner").addEventListener("change", (e) => {
      uiState.ownerId = e.target.value
      renderTaskList()
    })
    document.getElementById("reset-filters-btn").addEventListener("click", () => {
      resetFilters()
      renderTaskList()
    })

    document.getElementById("quick-filter-chips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn")
      if (!btn) return
      uiState.quickFilter = btn.dataset.quickFilter || "all"
      document.querySelectorAll("#quick-filter-chips .chip-btn").forEach((c) => {
        c.classList.toggle("active", c === btn)
      })
      renderTaskList()
    })

    // Task list delegated actions
    const taskListEl = document.getElementById("task-list")
    taskListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button")
      if (!btn) return
      if (btn.dataset.emptyAction === "new-task") {
        resetTaskForm()
        renderSelectOptions()
        switchTab("form")
        document.getElementById("task-title").focus()
        return
      }
      if (btn.dataset.emptyAction === "go-data") {
        switchTab("data")
        return
      }
      if (btn.dataset.emptyAction === "clear-filters") {
        resetFilters()
        renderTaskList()
        return
      }
      if (btn.dataset.action === "edit-task") {
        startEditTask(btn.dataset.id)
      } else if (btn.dataset.action === "delete-task") {
        deleteTask(btn.dataset.id)
      }
    })

    taskListEl.addEventListener("change", (e) => {
      const select = e.target.closest("select[data-action='quick-status']")
      if (!select) return
      quickChangeStatus(select.dataset.id, select.value)
    })

    // Task form
    document.getElementById("task-form").addEventListener("submit", handleTaskSubmit)
    document.getElementById("task-reset-btn").addEventListener("click", () => {
      resetTaskForm()
      showToast("入力フォームをクリアしました")
    })
    document.getElementById("cancel-task-edit-btn").addEventListener("click", () => {
      resetTaskForm()
      showToast("タスク編集をキャンセルしました")
    })

    // Project master
    document.getElementById("project-master-form").addEventListener("submit", handleProjectSubmit)
    document.getElementById("project-reset-btn").addEventListener("click", resetProjectForm)
    document.getElementById("cancel-project-edit-btn").addEventListener("click", resetProjectForm)
    document.getElementById("project-master-list").addEventListener("click", (e) => {
      const btn = e.target.closest("button")
      if (!btn) return
      if (btn.dataset.action === "edit-project") {
        startEditProject(btn.dataset.id)
      } else if (btn.dataset.action === "delete-project") {
        deleteProject(btn.dataset.id)
      }
    })

    // Member master
    document.getElementById("member-master-form").addEventListener("submit", handleMemberSubmit)
    document.getElementById("member-reset-btn").addEventListener("click", resetMemberForm)
    document.getElementById("cancel-member-edit-btn").addEventListener("click", resetMemberForm)
    document.getElementById("member-master-list").addEventListener("click", (e) => {
      const btn = e.target.closest("button")
      if (!btn) return
      if (btn.dataset.action === "edit-member") {
        startEditMember(btn.dataset.id)
      } else if (btn.dataset.action === "delete-member") {
        deleteMember(btn.dataset.id)
      }
    })

    // Storage & Data actions
    document.getElementById("bar-connect-folder-btn").addEventListener("click", connectFolder)
    document.getElementById("bar-reconnect-folder-btn").addEventListener("click", reconnectFolder)
    document.getElementById("data-connect-folder-btn").addEventListener("click", connectFolder)
    document.getElementById("data-reconnect-folder-btn").addEventListener("click", reconnectFolder)
    document
      .getElementById("data-disconnect-folder-btn")
      .addEventListener("click", disconnectFolder)

    document.getElementById("export-csv-btn").addEventListener("click", exportCsv)
    document.getElementById("export-json-btn").addEventListener("click", exportJson)
    document.getElementById("import-json-input").addEventListener("change", handleImportJson)
    document.getElementById("seed-sample-btn").addEventListener("click", seedSampleData)
    document.getElementById("reset-all-btn").addEventListener("click", resetAllData)
  }

  // ---------- Init ----------
  function init() {
    const loaded = loadFromLocalStorage()
    if (loaded) {
      state = loaded
    } else {
      state = createSampleData()
      saveToLocalStorage()
    }
    bindEvents()
    renderAll()
    updateStorageUI()
    void initStoredFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
