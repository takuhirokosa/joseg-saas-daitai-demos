;(() => {
  "use strict"

  const STORAGE_KEY = "backlog_daitai_demo_v1"
  const DB_NAME = "backlog_daitai_fs_db"
  const STORE_NAME = "handles"
  const HANDLE_KEY = "data_dir"
  const DATA_FILENAME = "backlog-daitai-data.json"

  const ISSUE_TYPES = ["タスク", "バグ", "要望", "その他"]
  const ISSUE_STATUSES = ["未対応", "処理中", "処理済", "完了"]
  const ISSUE_PRIORITIES = ["高", "中", "低"]

  const STATUS_META = {
    未対応: { cardClass: "status-open", badgeClass: "badge-status-open", dotColor: "#d97706" },
    処理中: {
      cardClass: "status-in-progress",
      badgeClass: "badge-status-in-progress",
      dotColor: "#0369a1",
    },
    処理済: {
      cardClass: "status-resolved",
      badgeClass: "badge-status-resolved",
      dotColor: "#0f766e",
    },
    完了: { cardClass: "status-closed", badgeClass: "badge-status-closed", dotColor: "#64748b" },
  }

  const TYPE_BADGE_CLASS = {
    タスク: "badge-type-task",
    バグ: "badge-type-bug",
    要望: "badge-type-request",
    その他: "badge-type-other",
  }

  const PRIORITY_BADGE_CLASS = {
    高: "badge-priority-high",
    中: "badge-priority-mid",
    低: "badge-priority-low",
  }

  let state = {
    projects: [],
    members: [],
    issues: [],
  }

  let activeTab = "list"
  let editingIssueId = null
  let editingProjectId = null
  let editingMemberId = null

  let filters = {
    search: "",
    projectId: "",
    type: "",
    status: "",
  }

  let dirHandle = null
  let fsConnected = false
  let fsNeedsReconnect = false
  let toastTimer = null

  const $ = (id) => document.getElementById(id)

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDateYmd(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
  }

  function todayYmd() {
    return formatDateYmd(new Date())
  }

  function offsetDateYmd(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return formatDateYmd(d)
  }

  function dateStampCompact() {
    const d = new Date()
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`
  }

  function createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  function createSeedData() {
    const nowIso = new Date().toISOString()
    const projects = [
      {
        id: "prj_web",
        key: "WEB",
        name: "コーポレートサイト刷新",
        description: "BtoB向けコーポレートサイトのリニューアルおよびLP制作",
      },
      {
        id: "prj_app",
        key: "APP",
        name: "顧客ポータルWebアプリ開発",
        description: "会員向けマイページ・請求書確認・問い合わせ機能の改修",
      },
      {
        id: "prj_ops",
        key: "OPS",
        name: "社内業務ツール保守・運用",
        description: "定期メンテナンス・SSL更新・月次改善チケット管理",
      },
    ]

    const members = [
      { id: "mem_sato", name: "佐藤 健太", role: "ディレクター" },
      { id: "mem_suzuki", name: "鈴木 美咲", role: "エンジニア" },
      { id: "mem_takahashi", name: "高橋 翔太", role: "デザイナー" },
    ]

    const issues = [
      {
        id: "iss_1",
        key: "WEB-1",
        projectId: "prj_web",
        title: "スマホ幅（375px）で料金比較表が横にはみ出す不具合修正",
        type: "バグ",
        status: "未対応",
        priority: "高",
        assigneeId: "mem_suzuki",
        dueDate: offsetDateYmd(-2),
        estimateHours: 3,
        description:
          "iPhone SE幅で料金比較テーブルが画面外へはみ出している。カード縦積みまたは横スクロールラッパーへ修正し、375pxで横スクロールが発生しないことを確認する。",
        updatedAt: nowIso,
      },
      {
        id: "iss_2",
        key: "WEB-2",
        projectId: "prj_web",
        title: "トップページFVと導入事例セクションのデザインカンプ作成",
        type: "タスク",
        status: "処理中",
        priority: "高",
        assigneeId: "mem_takahashi",
        dueDate: offsetDateYmd(2),
        estimateHours: 6,
        description:
          "PC版・SP版の2パターンをFigmaで作成。水曜日の定例MTGまでに共有URLを添付してレビュー依頼を出す。",
        updatedAt: nowIso,
      },
      {
        id: "iss_3",
        key: "APP-1",
        projectId: "prj_app",
        title: "CSVエクスポート時にExcel環境で文字化けする問題の対応",
        type: "バグ",
        status: "処理中",
        priority: "高",
        assigneeId: "mem_suzuki",
        dueDate: offsetDateYmd(-1),
        estimateHours: 4,
        description:
          "Windows版Excelで開いた際に日本語ヘッダーが文字化けする報告あり。UTF-8 BOM付与とカンマ・改行エスケープを追加する。",
        updatedAt: nowIso,
      },
      {
        id: "iss_4",
        key: "APP-2",
        projectId: "prj_app",
        title: "請求書一覧画面に「支払ステータス」絞り込みフィルターを追加",
        type: "要望",
        status: "未対応",
        priority: "中",
        assigneeId: "mem_sato",
        dueDate: offsetDateYmd(6),
        estimateHours: 5,
        description:
          "経理担当者からの要望。「未入金」「入金済」「確認中」で絞り込めるドロップダウンを追加する仕様案をまとめる。",
        updatedAt: nowIso,
      },
      {
        id: "iss_5",
        key: "OPS-1",
        projectId: "prj_ops",
        title: "月次SSL証明書・ドメイン更新チェックリストの確認と手順書更新",
        type: "その他",
        status: "処理済",
        priority: "中",
        assigneeId: "mem_sato",
        dueDate: offsetDateYmd(4),
        estimateHours: 2,
        description:
          "主要ドメイン3件の自動更新設定と有効期限を確認済み。手順書の担当者欄を最新化したため、最終確認後に完了へ移動する。",
        updatedAt: nowIso,
      },
      {
        id: "iss_6",
        key: "WEB-3",
        projectId: "prj_web",
        title: "お問い合わせフォームのサンクスページ文言とGA4計測タグ設定",
        type: "タスク",
        status: "完了",
        priority: "低",
        assigneeId: "mem_takahashi",
        dueDate: offsetDateYmd(-4),
        estimateHours: 3.5,
        description:
          "送信完了画面の案内文言を修正し、本番環境でGA4のCVイベント発火をデバッグビューで確認完了。",
        updatedAt: nowIso,
      },
    ]

    return { projects, members, issues }
  }

  function normalizeState(raw) {
    const projects = Array.isArray(raw?.projects)
      ? raw.projects
          .filter((p) => p && typeof p.id === "string" && typeof p.name === "string")
          .map((p) => ({
            id: p.id,
            key: String(p.key || "PRJ")
              .trim()
              .toUpperCase(),
            name: String(p.name).trim(),
            description: String(p.description || "").trim(),
          }))
      : []

    const members = Array.isArray(raw?.members)
      ? raw.members
          .filter((m) => m && typeof m.id === "string" && typeof m.name === "string")
          .map((m) => ({
            id: m.id,
            name: String(m.name).trim(),
            role: String(m.role || "担当").trim(),
          }))
      : []

    const issues = Array.isArray(raw?.issues)
      ? raw.issues
          .filter((i) => i && typeof i.id === "string" && typeof i.title === "string")
          .map((i) => ({
            id: i.id,
            key: String(i.key || "ISSUE-1").trim(),
            projectId: typeof i.projectId === "string" ? i.projectId : "",
            title: String(i.title).trim(),
            type: ISSUE_TYPES.includes(i.type) ? i.type : "タスク",
            status: ISSUE_STATUSES.includes(i.status) ? i.status : "未対応",
            priority: ISSUE_PRIORITIES.includes(i.priority) ? i.priority : "中",
            assigneeId: typeof i.assigneeId === "string" ? i.assigneeId : "",
            dueDate: typeof i.dueDate === "string" ? i.dueDate : "",
            estimateHours:
              i.estimateHours === "" || i.estimateHours === null || i.estimateHours === undefined
                ? ""
                : Number.isFinite(Number(i.estimateHours))
                  ? Number(i.estimateHours)
                  : "",
            description: String(i.description || ""),
            updatedAt: typeof i.updatedAt === "string" ? i.updatedAt : new Date().toISOString(),
          }))
      : []

    return { projects, members, issues }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      return normalizeState(parsed)
    } catch {
      return null
    }
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ保存（localStorage）への書き込みに失敗しました。")
    }
  }

  /* IndexedDB helpers for File System Access API directory handle */
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveDirectoryHandle(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite")
        tx.objectStore(STORE_NAME).put(handle, HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore handle persistence failure
    }
  }

  async function loadDirectoryHandle() {
    try {
      const db = await openHandleDb()
      const handle = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly")
        const req = tx.objectStore(STORE_NAME).get(HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
      db.close()
      return handle
    } catch {
      return null
    }
  }

  async function clearDirectoryHandle() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite")
        tx.objectStore(STORE_NAME).delete(HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore
    }
  }

  async function writeStateToFolder(handle) {
    const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...state,
    }
    await writable.write(JSON.stringify(payload, null, 2))
    await writable.close()
  }

  async function readStateFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: false })
      const file = await fileHandle.getFile()
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (parsed && (Array.isArray(parsed.issues) || Array.isArray(parsed.projects))) {
        return normalizeState(parsed)
      }
      return null
    } catch {
      return null
    }
  }

  async function persistState() {
    saveToLocalStorage()
    if (dirHandle && fsConnected) {
      try {
        await writeStateToFolder(dirHandle)
      } catch {
        fsConnected = false
        fsNeedsReconnect = true
        updateStorageUi()
        showToast(
          "フォルダへの自動保存に失敗しました。再接続してください（localStorageには保存済み）。",
        )
      }
    }
  }

  function isFileSystemApiSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  function updateStorageUi() {
    const bar = $("storageBar")
    const statusText = $("storageStatusText")
    const btnBarReconnect = $("btnBarReconnect")
    const btnBarConnect = $("btnBarConnectFolder")
    const btnConnect = $("btnConnectFolder")
    const btnReconnect = $("btnReconnectFolder")
    const btnDisconnect = $("btnDisconnectFolder")
    const note = $("folderSupportNote")

    const supported = isFileSystemApiSupported()
    bar.classList.remove("is-connected", "is-reconnect")

    if (!supported) {
      statusText.textContent =
        "保存先：ブラウザ内保存（localStorage）｜このブラウザはフォルダ自動保存に非対応です"
      btnBarReconnect.classList.add("hidden")
      btnBarConnect.classList.add("hidden")
      btnConnect.disabled = true
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
      note.textContent =
        "お使いのブラウザはFile System Access APIに非対応のため、localStorage自動保存とJSONバックアップをご利用ください。"
      return
    }

    btnConnect.disabled = false

    if (dirHandle && fsConnected) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：ローカルフォルダ「${dirHandle.name}」自動保存中（＋localStorage併用）`
      btnBarReconnect.classList.add("hidden")
      btnBarConnect.textContent = "保存先フォルダを変更"
      btnConnect.textContent = "保存先フォルダを変更"
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (dirHandle && fsNeedsReconnect) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `保存先：前回フォルダ「${dirHandle.name}」の再接続待ち（現在はlocalStorage保存）`
      btnBarReconnect.classList.remove("hidden")
      btnBarConnect.textContent = "別のフォルダを選択"
      btnConnect.textContent = "別のフォルダを選択"
      btnReconnect.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else {
      statusText.textContent =
        "保存先：ブラウザ内保存（localStorage）｜外部サーバーへの送信はありません"
      btnBarReconnect.classList.add("hidden")
      btnBarConnect.textContent = "保存先フォルダを選択"
      btnConnect.textContent = "保存先フォルダを選択"
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
    }
  }

  async function initFolderHandleOnBoot() {
    if (!isFileSystemApiSupported()) {
      updateStorageUi()
      return
    }
    const saved = await loadDirectoryHandle()
    if (!saved) {
      updateStorageUi()
      return
    }
    dirHandle = saved
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        fsNeedsReconnect = false
      } else {
        fsConnected = false
        fsNeedsReconnect = true
      }
    } catch {
      fsConnected = false
      fsNeedsReconnect = true
    }
    updateStorageUi()
  }

  async function connectFolder() {
    if (!isFileSystemApiSupported()) {
      showToast("このブラウザはローカルフォルダ自動保存に対応していません。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      const existing = await readStateFromFolder(picked)
      dirHandle = picked
      fsConnected = true
      fsNeedsReconnect = false
      await saveDirectoryHandle(picked)

      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダ「${picked.name}」に既存の ${DATA_FILENAME} が見つかりました。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データでフォルダ内ファイルを上書き保存する`,
        )
        if (shouldLoad) {
          state = existing
          resetAllTransientStates()
          saveToLocalStorage()
          renderAll()
          updateStorageUi()
          showToast(`フォルダ「${picked.name}」からデータを読み込みました。`)
          return
        }
      }

      await writeStateToFolder(picked)
      updateStorageUi()
      showToast(`フォルダ「${picked.name}」への自動保存を開始しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        fsNeedsReconnect = false
        await writeStateToFolder(dirHandle)
        updateStorageUi()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました。`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした。")
      }
    } catch {
      showToast("フォルダの再接続に失敗しました。")
    }
  }

  async function disconnectFolder() {
    if (!dirHandle) return
    const ok = window.confirm(
      `ローカルフォルダ「${dirHandle.name}」との自動保存連携を解除しますか？\n（フォルダ内のファイル自体は削除されません）`,
    )
    if (!ok) return
    dirHandle = null
    fsConnected = false
    fsNeedsReconnect = false
    await clearDirectoryHandle()
    updateStorageUi()
    showToast("フォルダ連携を解除しました。以降はlocalStorageに保存されます。")
  }

  /* Helpers for domain lookup */
  function getProjectById(id) {
    return state.projects.find((p) => p.id === id) || null
  }

  function getMemberById(id) {
    return state.members.find((m) => m.id === id) || null
  }

  function isIssueOverdue(issue) {
    if (!issue.dueDate || issue.status === "完了") return false
    return issue.dueDate < todayYmd()
  }

  function generateNextIssueKey(projectId) {
    const project = getProjectById(projectId)
    const prefix = project ? project.key : "ISSUE"
    const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const regex = new RegExp(`^${escapedPrefix}-(\\d+)$`)
    let maxNum = 0
    for (const issue of state.issues) {
      const match = regex.exec(issue.key)
      if (match) {
        const n = Number(match[1])
        if (n > maxNum) maxNum = n
      }
    }
    return `${prefix}-${maxNum + 1}`
  }

  function resetAllTransientStates() {
    editingIssueId = null
    editingProjectId = null
    editingMemberId = null
    filters = { search: "", projectId: "", type: "", status: "" }
    if ($("filterSearch")) $("filterSearch").value = ""
    if ($("filterProject")) $("filterProject").value = ""
    if ($("filterType")) $("filterType").value = ""
    if ($("filterStatus")) $("filterStatus").value = ""
  }

  /* Tab switching */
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
    if (tabName === "form") {
      syncIssueFormUi()
    }
  }

  /* Render KPIs */
  function renderKpis() {
    const total = state.issues.length
    const openCount = state.issues.filter((i) => i.status === "未対応").length
    const activeCount = state.issues.filter(
      (i) => i.status === "処理中" || i.status === "処理済",
    ).length
    const overdueCount = state.issues.filter((i) => isIssueOverdue(i)).length

    $("kpiTotal").textContent = `${total}件`
    $("kpiOpen").textContent = `${openCount}件`
    $("kpiInProgress").textContent = `${activeCount}件`
    const overdueEl = $("kpiOverdue")
    overdueEl.textContent = `${overdueCount}件`
    overdueEl.classList.toggle("is-danger", overdueCount > 0)
  }

  /* Render Filter Dropdowns & Chips */
  function renderFilterControls() {
    const projectSelect = $("filterProject")
    const currentProject = filters.projectId
    const projectOptions = ['<option value="">すべてのプロジェクト</option>']
      .concat(
        state.projects.map(
          (p) =>
            `<option value="${escapeHtml(p.id)}">[${escapeHtml(p.key)}] ${escapeHtml(p.name)}</option>`,
        ),
      )
      .join("")
    projectSelect.innerHTML = projectOptions
    if (currentProject && state.projects.some((p) => p.id === currentProject)) {
      projectSelect.value = currentProject
    } else {
      filters.projectId = ""
      projectSelect.value = ""
    }

    $("filterType").value = filters.type
    $("filterStatus").value = filters.status
    $("filterSearch").value = filters.search

    const chipsContainer = $("statusChips")
    const counts = {
      "": state.issues.length,
      未対応: 0,
      処理中: 0,
      処理済: 0,
      完了: 0,
    }
    for (const issue of state.issues) {
      if (counts[issue.status] !== undefined) counts[issue.status] += 1
    }

    const chipDefs = [
      { value: "", label: "すべて", dot: null },
      ...ISSUE_STATUSES.map((st) => ({ value: st, label: st, dot: STATUS_META[st].dotColor })),
    ]

    chipsContainer.innerHTML = chipDefs
      .map((chip) => {
        const activeClass = filters.status === chip.value ? " active" : ""
        const dotHtml = chip.dot
          ? `<span class="chip-dot" style="background:${chip.dot}"></span>`
          : ""
        return `<button type="button" class="chip-btn${activeClass}" data-status-chip="${escapeHtml(chip.value)}">${dotHtml}${escapeHtml(chip.label)} (${counts[chip.value]})</button>`
      })
      .join("")
  }

  function getFilteredIssues() {
    const q = filters.search.trim().toLowerCase()
    return state.issues.filter((issue) => {
      if (filters.projectId && issue.projectId !== filters.projectId) return false
      if (filters.type && issue.type !== filters.type) return false
      if (filters.status && issue.status !== filters.status) return false
      if (q) {
        const project = getProjectById(issue.projectId)
        const member = getMemberById(issue.assigneeId)
        const haystack = [
          issue.key,
          issue.title,
          issue.description,
          issue.type,
          issue.status,
          issue.priority,
          project ? `${project.key} ${project.name}` : "",
          member ? `${member.name} ${member.role}` : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }

  /* Render Issue List */
  function renderIssueList() {
    const listEl = $("issueList")
    const filtered = getFilteredIssues()
    $("listCountText").textContent = `表示中：${filtered.length}件 / 全${state.issues.length}件`

    if (state.issues.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>登録されている課題はまだありません（0件）。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">＋ 新規課題を登録する</button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">サンプルデータを再投入</button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>現在の絞り込み条件に一致する課題はありません。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-empty-action="reset-filters">絞り込み条件をリセット</button>
          </div>
        </div>
      `
      return
    }

    listEl.innerHTML = filtered
      .map((issue) => {
        const project = getProjectById(issue.projectId)
        const member = getMemberById(issue.assigneeId)
        const statusMeta = STATUS_META[issue.status] || STATUS_META["未対応"]
        const typeClass = TYPE_BADGE_CLASS[issue.type] || "badge-type-other"
        const priorityClass = PRIORITY_BADGE_CLASS[issue.priority] || "badge-priority-mid"
        const overdue = isIssueOverdue(issue)

        const projectLabel = project ? `${project.name}` : "未設定プロジェクト"
        const assigneeLabel = member ? `${member.name}（${member.role}）` : "未設定"
        const dueLabel = issue.dueDate
          ? `${issue.dueDate}${overdue ? "（期限超過）" : ""}`
          : "未設定"
        const estimateLabel =
          issue.estimateHours !== "" &&
          issue.estimateHours !== null &&
          issue.estimateHours !== undefined
            ? `${issue.estimateHours}h`
            : "未設定"

        const statusOptionsHtml = ISSUE_STATUSES.map(
          (st) =>
            `<option value="${escapeHtml(st)}"${st === issue.status ? " selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        const memoHtml = issue.description.trim()
          ? `<div class="record-memo">${escapeHtml(issue.description)}</div>`
          : ""

        return `
          <article class="record-card ${statusMeta.cardClass}" data-issue-id="${escapeHtml(issue.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-key-row">
                  <span class="record-id">${escapeHtml(issue.key)}</span>
                  <span class="record-project-label">${escapeHtml(projectLabel)}</span>
                </div>
                <h3 class="record-title">${escapeHtml(issue.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${typeClass}">${escapeHtml(issue.type)}</span>
                <span class="badge ${priorityClass}">優先度：${escapeHtml(issue.priority)}</span>
                <span class="badge ${statusMeta.badgeClass}">${escapeHtml(issue.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">プロジェクト</span>
                <span class="meta-value">${escapeHtml(project ? `[${project.key}] ${project.name}` : "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">担当者</span>
                <span class="meta-value">${escapeHtml(assigneeLabel)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">期限日</span>
                <span class="meta-value${overdue ? " is-overdue" : ""}">${escapeHtml(dueLabel)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">予定工数</span>
                <span class="meta-value">${escapeHtml(estimateLabel)}</span>
              </div>
            </div>

            ${memoHtml}

            <div class="record-footer">
              <label class="quick-status-wrap">
                <span>ステータス変更：</span>
                <select class="quick-status-select" data-quick-status="${escapeHtml(issue.id)}" aria-label="${escapeHtml(issue.key)}のステータスを変更">
                  ${statusOptionsHtml}
                </select>
              </label>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-issue="${escapeHtml(issue.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-issue="${escapeHtml(issue.id)}">削除</button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  /* Issue Form */
  function populateIssueFormSelects(selectedProjectId, selectedAssigneeId) {
    const projectSelect = $("issueProject")
    if (state.projects.length === 0) {
      projectSelect.innerHTML = '<option value="">プロジェクト未登録</option>'
      projectSelect.value = ""
    } else {
      projectSelect.innerHTML = state.projects
        .map(
          (p) =>
            `<option value="${escapeHtml(p.id)}">[${escapeHtml(p.key)}] ${escapeHtml(p.name)}</option>`,
        )
        .join("")
      if (selectedProjectId && state.projects.some((p) => p.id === selectedProjectId)) {
        projectSelect.value = selectedProjectId
      } else {
        projectSelect.value = state.projects[0].id
      }
    }

    const assigneeSelect = $("issueAssignee")
    assigneeSelect.innerHTML = ['<option value="">未設定</option>']
      .concat(
        state.members.map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}（${escapeHtml(m.role)}）</option>`,
        ),
      )
      .join("")
    if (selectedAssigneeId && state.members.some((m) => m.id === selectedAssigneeId)) {
      assigneeSelect.value = selectedAssigneeId
    } else {
      assigneeSelect.value = ""
    }
  }

  function syncIssueFormUi() {
    const hasProjects = state.projects.length > 0
    $("noProjectNotice").classList.toggle("hidden", hasProjects)
    $("btnSubmitIssue").disabled = !hasProjects

    if (editingIssueId) {
      const target = state.issues.find((i) => i.id === editingIssueId)
      if (!target) {
        editingIssueId = null
      } else {
        $("issueFormHeading").textContent = `課題の編集（${target.key}）`
        $("issueEditBanner").classList.remove("hidden")
        $("issueEditBannerText").textContent = `編集中：${target.key}「${target.title}」`
        $("btnSubmitIssue").textContent = "変更を保存する"
        populateIssueFormSelects(target.projectId, target.assigneeId)
        $("issueKey").value = target.key
        return
      }
    }

    $("issueFormHeading").textContent = "新規課題の登録"
    $("issueEditBanner").classList.add("hidden")
    $("btnSubmitIssue").textContent = "課題を登録する"
    const currentProjectVal = $("issueProject").value
    const currentAssigneeVal = $("issueAssignee").value
    populateIssueFormSelects(currentProjectVal, currentAssigneeVal)
    $("issueKey").value = hasProjects ? generateNextIssueKey($("issueProject").value) : "PRJ-1"
  }

  function startNewIssueForm() {
    editingIssueId = null
    $("issueForm").reset()
    $("issueType").value = "タスク"
    $("issueStatus").value = "未対応"
    $("issuePriority").value = "中"
    populateIssueFormSelects("", "")
    syncIssueFormUi()
    switchTab("form")
    $("issueTitle").focus()
  }

  function startEditIssue(issueId) {
    const target = state.issues.find((i) => i.id === issueId)
    if (!target) return
    editingIssueId = target.id
    populateIssueFormSelects(target.projectId, target.assigneeId)
    $("issueKey").value = target.key
    $("issueTitle").value = target.title
    $("issueType").value = target.type
    $("issueStatus").value = target.status
    $("issuePriority").value = target.priority
    $("issueDueDate").value = target.dueDate || ""
    $("issueEstimateHours").value =
      target.estimateHours !== "" &&
      target.estimateHours !== null &&
      target.estimateHours !== undefined
        ? String(target.estimateHours)
        : ""
    $("issueDescription").value = target.description || ""
    syncIssueFormUi()
    switchTab("form")
    $("issueTitle").focus()
  }

  async function handleIssueSubmit(event) {
    event.preventDefault()
    if (state.projects.length === 0) {
      showToast("先にプロジェクトマスタを1件以上登録してください。")
      return
    }

    const projectId = $("issueProject").value
    const title = $("issueTitle").value.trim()
    const type = $("issueType").value
    const status = $("issueStatus").value
    const priority = $("issuePriority").value
    const assigneeId = $("issueAssignee").value
    const dueDate = $("issueDueDate").value
    const estimateRaw = $("issueEstimateHours").value.trim()
    const description = $("issueDescription").value.trim()

    if (!projectId) {
      showToast("プロジェクトを選択してください。")
      $("issueProject").focus()
      return
    }
    if (!title) {
      showToast("件名を入力してください。")
      $("issueTitle").focus()
      return
    }

    let estimateHours = ""
    if (estimateRaw !== "") {
      const parsed = Number(estimateRaw)
      if (!Number.isFinite(parsed) || parsed < 0) {
        showToast("予定工数（h）は0以上の数値で入力してください。")
        $("issueEstimateHours").focus()
        return
      }
      estimateHours = parsed
    }

    const nowIso = new Date().toISOString()

    if (editingIssueId) {
      const idx = state.issues.findIndex((i) => i.id === editingIssueId)
      if (idx === -1) {
        editingIssueId = null
        showToast("編集対象の課題が見つかりませんでした。")
        renderAll()
        return
      }
      state.issues[idx] = {
        ...state.issues[idx],
        projectId,
        title,
        type,
        status,
        priority,
        assigneeId,
        dueDate,
        estimateHours,
        description,
        updatedAt: nowIso,
      }
      const updatedKey = state.issues[idx].key
      editingIssueId = null
      await persistState()
      $("issueForm").reset()
      renderAll()
      switchTab("list")
      showToast(`課題「${updatedKey}」を更新しました。`)
    } else {
      const newKey = generateNextIssueKey(projectId)
      const newIssue = {
        id: createId("iss"),
        key: newKey,
        projectId,
        title,
        type,
        status,
        priority,
        assigneeId,
        dueDate,
        estimateHours,
        description,
        updatedAt: nowIso,
      }
      state.issues.unshift(newIssue)
      await persistState()
      $("issueForm").reset()
      renderAll()
      switchTab("list")
      showToast(`課題「${newKey}」を登録しました。`)
    }
  }

  async function handleQuickStatusChange(issueId, newStatus) {
    if (!ISSUE_STATUSES.includes(newStatus)) return
    const issue = state.issues.find((i) => i.id === issueId)
    if (!issue) return
    issue.status = newStatus
    issue.updatedAt = new Date().toISOString()
    await persistState()
    renderAll()
    showToast(`${issue.key} のステータスを「${newStatus}」に変更しました。`)
  }

  async function handleDeleteIssue(issueId) {
    const issue = state.issues.find((i) => i.id === issueId)
    if (!issue) return
    const ok = window.confirm(
      `課題「${issue.key}：${issue.title}」を削除しますか？\nこの操作は元に戻せません。`,
    )
    if (!ok) return

    state.issues = state.issues.filter((i) => i.id !== issueId)
    if (editingIssueId === issueId) {
      editingIssueId = null
      $("issueForm").reset()
    }
    await persistState()
    renderAll()
    showToast(`課題「${issue.key}」を削除しました。`)
  }

  /* Master Management: Projects */
  function renderProjectMaster() {
    const container = $("projectMasterList")
    if (state.projects.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>プロジェクトが登録されていません（0件）。下のフォームから追加してください。</p>
        </div>
      `
    } else {
      container.innerHTML = state.projects
        .map((project) => {
          const linkedCount = state.issues.filter((i) => i.projectId === project.id).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-head">
                  <span class="master-key-tag">${escapeHtml(project.key)}</span>
                  <span class="master-name">${escapeHtml(project.name)}</span>
                  <span class="master-desc">（課題 ${linkedCount}件）</span>
                </div>
                ${project.description ? `<div class="master-desc">${escapeHtml(project.description)}</div>` : ""}
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-project="${escapeHtml(project.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-project="${escapeHtml(project.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }

    if (editingProjectId && !state.projects.some((p) => p.id === editingProjectId)) {
      resetProjectForm()
    }
  }

  function startEditProject(projectId) {
    const project = getProjectById(projectId)
    if (!project) return
    editingProjectId = project.id
    $("projectKeyInput").value = project.key
    $("projectNameInput").value = project.name
    $("projectDescInput").value = project.description || ""
    $("projectEditBanner").classList.remove("hidden")
    $("projectEditBannerText").textContent = `編集中：[${project.key}] ${project.name}`
    $("btnSubmitProject").textContent = "プロジェクトを更新"
    $("projectKeyInput").focus()
  }

  function resetProjectForm() {
    editingProjectId = null
    $("projectForm").reset()
    $("projectEditBanner").classList.add("hidden")
    $("btnSubmitProject").textContent = "プロジェクトを追加"
  }

  async function handleProjectSubmit(event) {
    event.preventDefault()
    const key = $("projectKeyInput").value.trim().toUpperCase()
    const name = $("projectNameInput").value.trim()
    const description = $("projectDescInput").value.trim()

    if (!key) {
      showToast("プロジェクトキーを入力してください（例：WEB）。")
      $("projectKeyInput").focus()
      return
    }
    if (!/^[A-Z0-9_-]{1,12}$/.test(key)) {
      showToast(
        "プロジェクトキーは半角英数字・ハイフン・アンダースコア（1〜12文字）で入力してください。",
      )
      $("projectKeyInput").focus()
      return
    }
    if (!name) {
      showToast("プロジェクト名を入力してください。")
      $("projectNameInput").focus()
      return
    }

    const duplicate = state.projects.find((p) => p.key === key && p.id !== editingProjectId)
    if (duplicate) {
      showToast(`プロジェクトキー「${key}」はすでに使用されています。`)
      $("projectKeyInput").focus()
      return
    }

    if (editingProjectId) {
      const idx = state.projects.findIndex((p) => p.id === editingProjectId)
      if (idx !== -1) {
        state.projects[idx] = { ...state.projects[idx], key, name, description }
        showToast(`プロジェクト「[${key}] ${name}」を更新しました。`)
      }
      resetProjectForm()
    } else {
      state.projects.push({
        id: createId("prj"),
        key,
        name,
        description,
      })
      resetProjectForm()
      showToast(`プロジェクト「[${key}] ${name}」を追加しました。`)
    }

    await persistState()
    renderAll()
  }

  async function handleDeleteProject(projectId) {
    const project = getProjectById(projectId)
    if (!project) return
    const linkedCount = state.issues.filter((i) => i.projectId === projectId).length
    const extraMsg =
      linkedCount > 0
        ? `\n※このプロジェクトに紐づく課題が ${linkedCount}件 あります（課題自体は残ります）。`
        : ""
    const ok = window.confirm(
      `プロジェクト「[${project.key}] ${project.name}」を削除しますか？${extraMsg}`,
    )
    if (!ok) return

    state.projects = state.projects.filter((p) => p.id !== projectId)
    state.issues = state.issues.map((i) =>
      i.projectId === projectId ? { ...i, projectId: "" } : i,
    )
    if (filters.projectId === projectId) {
      filters.projectId = ""
    }
    if (editingProjectId === projectId) {
      resetProjectForm()
    }
    await persistState()
    renderAll()
    showToast(`プロジェクト「[${project.key}] ${project.name}」を削除しました。`)
  }

  /* Master Management: Members */
  function renderMemberMaster() {
    const container = $("memberMasterList")
    if (state.members.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>担当者が登録されていません（0件）。下のフォームから追加してください。</p>
        </div>
      `
    } else {
      container.innerHTML = state.members
        .map((member) => {
          const assignedCount = state.issues.filter((i) => i.assigneeId === member.id).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-head">
                  <span class="master-name">${escapeHtml(member.name)}</span>
                  <span class="master-role-tag">${escapeHtml(member.role)}</span>
                  <span class="master-desc">（担当 ${assignedCount}件）</span>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-member="${escapeHtml(member.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-member="${escapeHtml(member.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }

    if (editingMemberId && !state.members.some((m) => m.id === editingMemberId)) {
      resetMemberForm()
    }
  }

  function startEditMember(memberId) {
    const member = getMemberById(memberId)
    if (!member) return
    editingMemberId = member.id
    $("memberNameInput").value = member.name
    $("memberRoleInput").value = member.role
    $("memberEditBanner").classList.remove("hidden")
    $("memberEditBannerText").textContent = `編集中：${member.name}（${member.role}）`
    $("btnSubmitMember").textContent = "担当者を更新"
    $("memberNameInput").focus()
  }

  function resetMemberForm() {
    editingMemberId = null
    $("memberForm").reset()
    $("memberEditBanner").classList.add("hidden")
    $("btnSubmitMember").textContent = "担当者を追加"
  }

  async function handleMemberSubmit(event) {
    event.preventDefault()
    const name = $("memberNameInput").value.trim()
    const role = $("memberRoleInput").value.trim()

    if (!name) {
      showToast("氏名を入力してください。")
      $("memberNameInput").focus()
      return
    }
    if (!role) {
      showToast("担当種別を入力してください。")
      $("memberRoleInput").focus()
      return
    }

    if (editingMemberId) {
      const idx = state.members.findIndex((m) => m.id === editingMemberId)
      if (idx !== -1) {
        state.members[idx] = { ...state.members[idx], name, role }
        showToast(`担当者「${name}（${role}）」を更新しました。`)
      }
      resetMemberForm()
    } else {
      state.members.push({
        id: createId("mem"),
        name,
        role,
      })
      resetMemberForm()
      showToast(`担当者「${name}（${role}）」を追加しました。`)
    }

    await persistState()
    renderAll()
  }

  async function handleDeleteMember(memberId) {
    const member = getMemberById(memberId)
    if (!member) return
    const assignedCount = state.issues.filter((i) => i.assigneeId === memberId).length
    const extraMsg =
      assignedCount > 0 ? `\n※担当中の課題 ${assignedCount}件 は「未設定」になります。` : ""
    const ok = window.confirm(
      `担当者「${member.name}（${member.role}）」を削除しますか？${extraMsg}`,
    )
    if (!ok) return

    state.members = state.members.filter((m) => m.id !== memberId)
    state.issues = state.issues.map((i) =>
      i.assigneeId === memberId ? { ...i, assigneeId: "" } : i,
    )
    if (editingMemberId === memberId) {
      resetMemberForm()
    }
    await persistState()
    renderAll()
    showToast(`担当者「${member.name}」を削除しました。`)
  }

  /* Data export / import / reset */
  function csvCell(value) {
    const str = String(value ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function downloadBlob(blob, filename) {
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
    if (state.issues.length === 0) {
      showToast("エクスポート対象の課題がありません（0件）。")
      return
    }
    const headers = [
      "課題キー",
      "プロジェクトキー",
      "プロジェクト名",
      "件名",
      "種別",
      "ステータス",
      "優先度",
      "担当者",
      "担当種別",
      "期限日",
      "予定工数(h)",
      "詳細・コメントメモ",
    ]
    const rows = state.issues.map((issue) => {
      const project = getProjectById(issue.projectId)
      const member = getMemberById(issue.assigneeId)
      return [
        issue.key,
        project ? project.key : "",
        project ? project.name : "",
        issue.title,
        issue.type,
        issue.status,
        issue.priority,
        member ? member.name : "",
        member ? member.role : "",
        issue.dueDate || "",
        issue.estimateHours !== "" &&
        issue.estimateHours !== null &&
        issue.estimateHours !== undefined
          ? issue.estimateHours
          : "",
        issue.description || "",
      ]
        .map(csvCell)
        .join(",")
    })

    const csvContent = `\uFEFF${[headers.map(csvCell).join(","), ...rows].join("\r\n")}`
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `backlog-issues-${dateStampCompact()}.csv`)
    showToast(`全${state.issues.length}件の課題をCSV出力しました。`)
  }

  function exportJson() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      projects: state.projects,
      members: state.members,
      issues: state.issues,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    downloadBlob(blob, `backlog-daitai-backup-${dateStampCompact()}.json`)
    showToast("JSONバックアップを保存しました。")
  }

  function handleJsonFileSelected(event) {
    const input = event.target
    const file = input.files && input.files[0]
    input.value = ""
    if (!file) return

    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || !Array.isArray(parsed.issues) || !Array.isArray(parsed.projects)) {
          showToast(
            "無効なJSON形式です。本ツールで書き出したバックアップファイルを選択してください。",
          )
          return
        }
        const normalized = normalizeState(parsed)
        const ok = window.confirm(
          `JSONファイルからデータを復元しますか？\n現在のデータは上書きされます。\n\n復元内容：プロジェクト ${normalized.projects.length}件 / 担当者 ${normalized.members.length}件 / 課題 ${normalized.issues.length}件`,
        )
        if (!ok) return

        state = normalized
        resetAllTransientStates()
        resetProjectForm()
        resetMemberForm()
        await persistState()
        renderAll()
        switchTab("list")
        showToast("JSONバックアップからデータを復元しました。")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました。")
      }
    }
    reader.readAsText(file, "utf-8")
  }

  async function reseedSampleData() {
    const ok = window.confirm(
      "現在のデータを上書きして、初期サンプルデータ（3プロジェクト・3担当者・6課題）を再投入しますか？",
    )
    if (!ok) return

    state = createSeedData()
    resetAllTransientStates()
    resetProjectForm()
    resetMemberForm()
    await persistState()
    renderAll()
    switchTab("list")
    showToast("サンプルデータを再投入しました。")
  }

  async function resetAllData() {
    const ok = window.confirm(
      "すべての課題・プロジェクト・担当者データを完全に初期化（0件）しますか？\nこの操作は元に戻せません。",
    )
    if (!ok) return

    state = { projects: [], members: [], issues: [] }
    resetAllTransientStates()
    resetProjectForm()
    resetMemberForm()
    await persistState()
    renderAll()
    switchTab("list")
    showToast("すべてのデータを0件に初期化しました。")
  }

  function renderAll() {
    renderKpis()
    renderFilterControls()
    renderIssueList()
    renderProjectMaster()
    renderMemberMaster()
    syncIssueFormUi()
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Header & storage bar shortcuts
    $("btnHeaderNewIssue").addEventListener("click", startNewIssueForm)
    $("btnListAddIssue").addEventListener("click", startNewIssueForm)
    $("btnBarConnectFolder").addEventListener("click", connectFolder)
    $("btnBarReconnect").addEventListener("click", reconnectFolder)
    $("btnBarOpenData").addEventListener("click", () => switchTab("data"))
    $("btnJumpToMaster").addEventListener("click", () => switchTab("master"))

    // Filters
    $("filterSearch").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderIssueList()
    })
    $("filterProject").addEventListener("change", (e) => {
      filters.projectId = e.target.value
      renderIssueList()
    })
    $("filterType").addEventListener("change", (e) => {
      filters.type = e.target.value
      renderIssueList()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderFilterControls()
      renderIssueList()
    })
    $("btnResetFilters").addEventListener("click", () => {
      filters = { search: "", projectId: "", type: "", status: "" }
      renderFilterControls()
      renderIssueList()
    })

    $("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status-chip]")
      if (!btn) return
      filters.status = btn.dataset.statusChip || ""
      renderFilterControls()
      renderIssueList()
    })

    // Issue list delegated events
    $("issueList").addEventListener("change", (e) => {
      const sel = e.target.closest("[data-quick-status]")
      if (!sel) return
      handleQuickStatusChange(sel.dataset.quickStatus, sel.value)
    })

    $("issueList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-issue]")
      if (editBtn) {
        startEditIssue(editBtn.dataset.editIssue)
        return
      }
      const delBtn = e.target.closest("[data-delete-issue]")
      if (delBtn) {
        handleDeleteIssue(delBtn.dataset.deleteIssue)
        return
      }
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const action = emptyBtn.dataset.emptyAction
        if (action === "new") startNewIssueForm()
        else if (action === "reseed") reseedSampleData()
        else if (action === "reset-filters") {
          filters = { search: "", projectId: "", type: "", status: "" }
          renderFilterControls()
          renderIssueList()
        }
      }
    })

    // Issue form
    $("issueProject").addEventListener("change", () => {
      if (!editingIssueId) {
        $("issueKey").value = generateNextIssueKey($("issueProject").value)
      }
    })
    $("issueForm").addEventListener("submit", handleIssueSubmit)
    $("btnCancelIssueEdit").addEventListener("click", startNewIssueForm)
    $("btnResetIssueForm").addEventListener("click", () => {
      if (editingIssueId) {
        startNewIssueForm()
      } else {
        $("issueForm").reset()
        $("issueType").value = "タスク"
        $("issueStatus").value = "未対応"
        $("issuePriority").value = "中"
        syncIssueFormUi()
      }
    })

    // Project master
    $("projectForm").addEventListener("submit", handleProjectSubmit)
    $("btnCancelProjectEdit").addEventListener("click", resetProjectForm)
    $("projectMasterList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-project]")
      if (editBtn) {
        startEditProject(editBtn.dataset.editProject)
        return
      }
      const delBtn = e.target.closest("[data-delete-project]")
      if (delBtn) {
        handleDeleteProject(delBtn.dataset.deleteProject)
      }
    })

    // Member master
    $("memberForm").addEventListener("submit", handleMemberSubmit)
    $("btnCancelMemberEdit").addEventListener("click", resetMemberForm)
    $("memberMasterList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-member]")
      if (editBtn) {
        startEditMember(editBtn.dataset.editMember)
        return
      }
      const delBtn = e.target.closest("[data-delete-member]")
      if (delBtn) {
        handleDeleteMember(delBtn.dataset.deleteMember)
      }
    })

    // Data tab
    $("btnConnectFolder").addEventListener("click", connectFolder)
    $("btnReconnectFolder").addEventListener("click", reconnectFolder)
    $("btnDisconnectFolder").addEventListener("click", disconnectFolder)
    $("btnExportCsv").addEventListener("click", exportCsv)
    $("btnExportJson").addEventListener("click", exportJson)
    $("btnImportJsonTrigger").addEventListener("click", () => $("jsonFileInput").click())
    $("jsonFileInput").addEventListener("change", handleJsonFileSelected)
    $("btnReseedSample").addEventListener("click", reseedSampleData)
    $("btnResetAll").addEventListener("click", resetAllData)
  }

  function init() {
    const saved = loadFromLocalStorage()
    if (saved) {
      state = saved
    } else {
      state = createSeedData()
      saveToLocalStorage()
    }
    bindEvents()
    renderAll()
    initFolderHandleOnBoot()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
