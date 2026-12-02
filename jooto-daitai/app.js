;(() => {
  "use strict"

  const STORAGE_KEY = "jooto_daitai_board_v1"
  const DATA_FILENAME = "jooto-daitai-data.json"
  const IDB_NAME = "jooto-daitai-fs-db"
  const IDB_STORE = "handles"
  const IDB_HANDLE_KEY = "dirHandle"

  const STATUS_LIST = ["未着手", "作業中", "確認待ち", "完了"]
  const STATUS_CLASS_MAP = {
    未着手: "todo",
    作業中: "doing",
    確認待ち: "review",
    完了: "done",
  }

  function formatDateOffset(offsetDays) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() + offsetDays)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    return `${yyyy}-${mm}-${dd}`
  }

  function getTodayString() {
    return formatDateOffset(0)
  }

  function createSeedData() {
    const now = new Date().toISOString()
    return {
      version: 1,
      boards: [
        {
          id: "brd-mkt",
          name: "マーケティング・広報",
          description: "Web集客・LP制作・SNS運用・ホワイトペーパー進行管理",
        },
        {
          id: "brd-sales",
          name: "営業・カスタマーサクセス",
          description: "商談フォロー・導入オンボーディング・活用ウェビナー管理",
        },
        {
          id: "brd-back",
          name: "総務・バックオフィス",
          description: "月次請求処理・契約書確認・入社手続き・社内規程整備",
        },
      ],
      templates: [
        {
          id: "tpl-lp",
          name: "LP公開前チェック",
          items: [
            "ターゲット訴求・見出し文言の最終確認",
            "スマホ幅（375px）での表示崩れ確認",
            "問い合わせフォームの送信・通知テスト",
            "OGP画像・メタディスクリプション設定",
            "アクセス解析タグの発火確認",
          ],
        },
        {
          id: "tpl-onboard",
          name: "新規顧客オンボーディング",
          items: [
            "契約書締結・請求先情報の登録",
            "キックオフMTGの日程調整",
            "初期アカウント発行・権限設定",
            "操作マニュアル・動画リンク送付",
            "導入1週間後の定着フォロー連絡",
          ],
        },
        {
          id: "tpl-billing",
          name: "月次請求・締め処理",
          items: [
            "取引先別の稼働・納品実績を集計",
            "請求書PDF作成・金額ダブルチェック",
            "上長承認の取得",
            "取引先への請求書送付",
            "入金予定表への金額反映",
          ],
        },
      ],
      tasks: [
        {
          id: "TSK-001",
          title: "秋の導入事例LPリニューアル公開",
          boardId: "brd-mkt",
          status: "作業中",
          assignee: "佐藤 美咲",
          startDate: formatDateOffset(-5),
          dueDate: formatDateOffset(3),
          checklist: [
            { id: "c-101", text: "ターゲット訴求・見出し文言の最終確認", done: true },
            { id: "c-102", text: "導入企業3社の掲載許諾を取得", done: true },
            { id: "c-103", text: "スマホ幅（375px）での表示崩れ確認", done: true },
            { id: "c-104", text: "問い合わせフォームの送信・通知テスト", done: false },
            { id: "c-105", text: "アクセス解析タグの発火確認", done: false },
          ],
          memo: "デザイン反映済み。フォーム通知先をマーケ共通アドレスへ切り替えて最終確認予定。",
          updatedAt: now,
        },
        {
          id: "TSK-002",
          title: "株式会社青空商事 導入オンボーディング",
          boardId: "brd-sales",
          status: "確認待ち",
          assignee: "高橋 健太",
          startDate: formatDateOffset(-7),
          dueDate: formatDateOffset(1),
          checklist: [
            { id: "c-201", text: "契約書締結・請求先情報の登録", done: true },
            { id: "c-202", text: "キックオフMTGの日程調整", done: true },
            { id: "c-203", text: "初期アカウント発行・権限設定", done: true },
            { id: "c-204", text: "操作マニュアル・動画リンク送付", done: true },
            { id: "c-205", text: "導入1週間後の定着フォロー連絡", done: false },
          ],
          memo: "先方担当者さまの初回ログイン完了。来週月曜に運用質問会を30分実施する。",
          updatedAt: now,
        },
        {
          id: "TSK-003",
          title: "今月分の法人請求書発行・送付",
          boardId: "brd-back",
          status: "作業中",
          assignee: "鈴木 彩香",
          startDate: formatDateOffset(-6),
          dueDate: formatDateOffset(-2),
          checklist: [
            { id: "c-301", text: "取引先別の稼働・納品実績を集計", done: true },
            { id: "c-302", text: "請求書PDF作成・金額ダブルチェック", done: true },
            { id: "c-303", text: "上長承認の取得", done: false },
            { id: "c-304", text: "取引先への請求書送付", done: false },
            { id: "c-305", text: "入金予定表への金額反映", done: false },
          ],
          memo: "2社分のオプション明細確認待ちで遅れ発生。本日15時までに承認取得予定。",
          updatedAt: now,
        },
        {
          id: "TSK-004",
          title: "法人向けホワイトペーパー第2弾の構成作成",
          boardId: "brd-mkt",
          status: "未着手",
          assignee: "田中 翔太",
          startDate: formatDateOffset(1),
          dueDate: formatDateOffset(10),
          checklist: [
            { id: "c-401", text: "営業チームからよくある質問をヒアリング", done: false },
            { id: "c-402", text: "目次・ページ構成案（全12P）の作成", done: false },
            { id: "c-403", text: "図解・比較表のラフ作成", done: false },
            { id: "c-404", text: "社内レビュー・校正反映", done: false },
          ],
          memo: "テーマは「脱エクセル・進捗管理の標準化」。事例数値を2件盛り込む。",
          updatedAt: now,
        },
        {
          id: "TSK-005",
          title: "既存顧客向け活用ウェビナー開催準備",
          boardId: "brd-sales",
          status: "完了",
          assignee: "高橋 健太",
          startDate: formatDateOffset(-14),
          dueDate: formatDateOffset(-3),
          checklist: [
            { id: "c-501", text: "登壇スライド・デモ環境の最終チェック", done: true },
            { id: "c-502", text: "申込者へのリマインドメール配信", done: true },
            { id: "c-503", text: "当日配信・質疑応答メモの記録", done: true },
            { id: "c-504", text: "アーカイブ動画・アンケート集計の共有", done: true },
          ],
          memo: "参加42社・満足度4.8/5.0。アンケート要望の多かったチェックリスト運用を次回特集予定。",
          updatedAt: now,
        },
        {
          id: "TSK-006",
          title: "新入社員2名のPC手配・アカウント発行",
          boardId: "brd-back",
          status: "未着手",
          assignee: "伊藤 真由",
          startDate: formatDateOffset(0),
          dueDate: formatDateOffset(5),
          checklist: [
            { id: "c-601", text: "ノートPC・モニターのキッティング依頼", done: true },
            { id: "c-602", text: "Google Workspace・チャットアカウント作成", done: false },
            { id: "c-603", text: "セキュリティ規程・入社案内資料の送付", done: false },
            { id: "c-604", text: "初日オリエンテーション日程の確定", done: false },
          ],
          memo: "来月1日入社予定（営業部1名・マーケ部1名）。PCは金曜午前に到着予定。",
          updatedAt: now,
        },
      ],
    }
  }

  let state = {
    version: 1,
    boards: [],
    templates: [],
    tasks: [],
  }

  let filters = {
    search: "",
    boardId: "",
    status: "",
    sort: "dueAsc",
  }

  let activeTab = "list"
  let editingTaskId = null
  let editingBoardId = null
  let editingTemplateId = null

  // File System Access API state
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let savedDirHandle = null
  let activeDirHandle = null
  let lastFolderSaveTime = ""
  let toastTimer = null

  // DOM helpers
  const $ = (id) => document.getElementById(id)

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

  function generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function generateTaskCode() {
    let maxNum = 0
    for (const task of state.tasks) {
      const m = /^TSK-(\d+)$/.exec(task.id || "")
      if (m) {
        const n = parseInt(m[1], 10)
        if (n > maxNum) maxNum = n
      }
    }
    return `TSK-${String(maxNum + 1).padStart(3, "0")}`
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return null
    const boards = Array.isArray(raw.boards)
      ? raw.boards
          .filter((b) => b && typeof b.name === "string" && b.name.trim())
          .map((b) => ({
            id: String(b.id || generateId("brd")),
            name: b.name.trim(),
            description: String(b.description || "").trim(),
          }))
      : []

    const templates = Array.isArray(raw.templates)
      ? raw.templates
          .filter((t) => t && typeof t.name === "string" && t.name.trim())
          .map((t) => ({
            id: String(t.id || generateId("tpl")),
            name: t.name.trim(),
            items: Array.isArray(t.items)
              ? t.items.map((x) => String(x || "").trim()).filter(Boolean)
              : [],
          }))
      : []

    const tasks = Array.isArray(raw.tasks)
      ? raw.tasks
          .filter((t) => t && typeof t.title === "string" && t.title.trim())
          .map((t, idx) => ({
            id: String(t.id || `TSK-${String(idx + 1).padStart(3, "0")}`),
            title: t.title.trim(),
            boardId: String(t.boardId || ""),
            status: STATUS_LIST.includes(t.status) ? t.status : "未着手",
            assignee: String(t.assignee || "").trim(),
            startDate: String(t.startDate || "").trim(),
            dueDate: String(t.dueDate || "").trim(),
            checklist: Array.isArray(t.checklist)
              ? t.checklist
                  .filter((c) => c && typeof c.text === "string" && c.text.trim())
                  .map((c) => ({
                    id: String(c.id || generateId("chk")),
                    text: c.text.trim(),
                    done: Boolean(c.done),
                  }))
              : [],
            memo: String(t.memo || "").trim(),
            updatedAt: String(t.updatedAt || new Date().toISOString()),
          }))
      : []

    return {
      version: 1,
      boards,
      templates,
      tasks,
    }
  }

  // IndexedDB helpers for FileSystemDirectoryHandle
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

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors silently
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_HANDLE_KEY)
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
        tx.objectStore(IDB_STORE).delete(IDB_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore
    }
  }

  async function writeStateToFolder(handle) {
    if (!handle) return false
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      const now = new Date()
      lastFolderSaveTime = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes(),
      ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
      updateStorageUi()
      return true
    } catch {
      activeDirHandle = null
      updateStorageUi()
      showToast("フォルダへの自動保存に失敗しました。再接続をお試しください。")
      return false
    }
  }

  async function readStateFromFolder(handle) {
    const fileHandle = await handle.getFileHandle(DATA_FILENAME)
    const file = await fileHandle.getFile()
    const text = await file.text()
    const parsed = JSON.parse(text)
    const normalized = normalizeState(parsed)
    if (!normalized) throw new Error("Invalid format")
    return normalized
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ内保存の容量上限に達しました。JSONバックアップをお勧めします。")
    }
    if (activeDirHandle) {
      void writeStateToFolder(activeDirHandle)
    }
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = normalizeState(JSON.parse(saved))
        if (parsed) {
          state = parsed
          return
        }
      }
    } catch {
      // Fallback to seed data
    }
    state = createSeedData()
    persistState()
  }

  function updateStorageUi() {
    const bar = $("storage-bar")
    const statusText = $("storage-status-text")
    const barConnect = $("bar-connect-folder-btn")
    const barReconnect = $("bar-reconnect-folder-btn")
    const barDisconnect = $("bar-disconnect-folder-btn")

    const fsSupportNote = $("fs-support-note")
    const fsStatusDetail = $("fs-status-detail")
    const dataConnect = $("data-connect-folder-btn")
    const dataReconnect = $("data-reconnect-folder-btn")
    const dataLoad = $("data-load-folder-btn")
    const dataDisconnect = $("data-disconnect-folder-btn")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!fsSupported) {
      statusText.textContent =
        "保存先：ブラウザ内保存（localStorage）※フォルダ自動保存はPC版Chrome/Edge対応"
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      fsSupportNote.textContent =
        "お使いのブラウザは File System Access API（フォルダ自動保存）に非対応のため、ブラウザ内保存（localStorage）で自動保存しています。"
      fsStatusDetail.textContent = "現在の状態：ブラウザ内保存（localStorage）で動作中"
      dataConnect.disabled = true
      dataReconnect.classList.add("hidden")
      dataLoad.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      return
    }

    if (activeDirHandle) {
      bar.classList.add("is-connected")
      const timeLabel = lastFolderSaveTime ? `（最終保存 ${lastFolderSaveTime}）` : ""
      statusText.textContent = `保存先：ローカルフォルダ「${activeDirHandle.name}」へ自動保存中${timeLabel}`
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.remove("hidden")

      fsStatusDetail.textContent = `現在の状態：フォルダ「${activeDirHandle.name}」と連携中${timeLabel}`
      dataConnect.textContent = "保存フォルダを変更"
      dataReconnect.classList.add("hidden")
      dataLoad.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (savedDirHandle) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `前回連携フォルダ「${savedDirHandle.name}」あり（権限を再許可すると自動保存を再開します）`
      barConnect.classList.add("hidden")
      barReconnect.classList.remove("hidden")
      barDisconnect.classList.remove("hidden")

      fsStatusDetail.textContent = `現在の状態：前回フォルダ「${savedDirHandle.name}」は再接続待ち（現在はlocalStorageへ保存中）`
      dataConnect.textContent = "別のフォルダを選択"
      dataReconnect.classList.remove("hidden")
      dataLoad.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else {
      statusText.textContent = "保存先：ブラウザ内保存（localStorage）で自動保存中"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")

      fsStatusDetail.textContent = "現在の状態：未連携（ブラウザ内保存 localStorage のみ）"
      dataConnect.textContent = "保存フォルダを選択"
      dataReconnect.classList.add("hidden")
      dataLoad.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  async function initFolderHandleStatus() {
    if (!fsSupported) {
      updateStorageUi()
      return
    }
    const handle = await loadHandleFromIdb()
    if (handle) {
      savedDirHandle = handle
      try {
        const perm = await handle.queryPermission({ mode: "readwrite" })
        if (perm === "granted") {
          activeDirHandle = handle
        }
      } catch {
        // Need user gesture to requestPermission
      }
    }
    updateStorageUi()
  }

  async function connectNewFolder() {
    if (!fsSupported) return
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      savedDirHandle = handle
      activeDirHandle = handle
      await saveHandleToIdb(handle)

      // Check if existing file exists in folder
      let hasExisting = false
      try {
        await handle.getFileHandle(DATA_FILENAME)
        hasExisting = true
      } catch {
        hasExisting = false
      }

      if (hasExisting) {
        const shouldLoad = window.confirm(
          `選択したフォルダ内に既存の ${DATA_FILENAME} が見つかりました。\nフォルダ内のデータを読み込みますか？（「キャンセル」を選ぶと現在の画面データで上書き保存します）`,
        )
        if (shouldLoad) {
          try {
            const loaded = await readStateFromFolder(handle)
            state = loaded
            resetSelectionsAfterBulkChange()
            persistState()
            renderAll()
            showToast(`フォルダ「${handle.name}」からデータを読み込みました。`)
            return
          } catch {
            showToast("既存ファイルの読み込みに失敗したため、現在のデータを保存します。")
          }
        }
      }

      await writeStateToFolder(handle)
      showToast(`フォルダ「${handle.name}」へ自動保存を連携しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携をキャンセルまたは失敗しました。")
    }
  }

  async function reconnectSavedFolder() {
    if (!fsSupported || !savedDirHandle) return
    try {
      const perm = await savedDirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        activeDirHandle = savedDirHandle
        await writeStateToFolder(activeDirHandle)
        showToast(`フォルダ「${activeDirHandle.name}」へ再接続しました。`)
      } else {
        showToast("フォルダへのアクセス権限が許可されませんでした。")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました。もう一度フォルダを選択してください。")
    }
    updateStorageUi()
  }

  async function loadFromConnectedFolder() {
    if (!activeDirHandle) return
    if (
      !window.confirm(
        `フォルダ内の ${DATA_FILENAME} を読み込み、現在の画面データを上書きしますか？`,
      )
    ) {
      return
    }
    try {
      const loaded = await readStateFromFolder(activeDirHandle)
      state = loaded
      resetSelectionsAfterBulkChange()
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch {
        // Ignore
      }
      renderAll()
      showToast("フォルダ内の最新データを読み込みました。")
    } catch {
      showToast(`フォルダ内に有効な ${DATA_FILENAME} が見つかりませんでした。`)
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "ローカルフォルダとの自動保存連携を解除しますか？（保存済みファイルは削除されません）",
      )
    ) {
      return
    }
    activeDirHandle = null
    savedDirHandle = null
    lastFolderSaveTime = ""
    await clearHandleFromIdb()
    updateStorageUi()
    showToast("フォルダ連携を解除しました。今後はブラウザ内保存のみで動作します。")
  }

  // Helpers
  function getBoardName(boardId) {
    if (!boardId) return "未分類"
    const found = state.boards.find((b) => b.id === boardId)
    return found ? found.name : "未分類（削除済ボード）"
  }

  function isTaskOverdue(task) {
    if (!task.dueDate || task.status === "完了") return false
    return task.dueDate < getTodayString()
  }

  function getChecklistStats(task) {
    const total = task.checklist.length
    const done = task.checklist.filter((c) => c.done).length
    const rate = total > 0 ? Math.round((done / total) * 100) : 0
    return { done, total, rate }
  }

  function resetSelectionsAfterBulkChange() {
    editingTaskId = null
    editingBoardId = null
    editingTemplateId = null
    filters = { search: "", boardId: "", status: "", sort: "dueAsc" }
    resetTaskForm()
    resetBoardForm()
    resetTemplateForm()
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", isActive ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Render: KPIs
  function renderKpis() {
    const totalTasks = state.tasks.length
    const inProgress = state.tasks.filter(
      (t) => t.status === "作業中" || t.status === "確認待ち",
    ).length

    let totalChecks = 0
    let doneChecks = 0
    let overdueCount = 0

    for (const task of state.tasks) {
      totalChecks += task.checklist.length
      doneChecks += task.checklist.filter((c) => c.done).length
      if (isTaskOverdue(task)) overdueCount += 1
    }

    const checkRate = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0

    $("kpi-total").textContent = `${totalTasks}件`
    $("kpi-in-progress").textContent = `${inProgress}件`
    $("kpi-check-rate").textContent = `${checkRate}%`
    $("kpi-check-detail").textContent = `${doneChecks} / ${totalChecks} 項目完了`

    const overdueEl = $("kpi-overdue")
    overdueEl.textContent = `${overdueCount}件`
    overdueEl.classList.toggle("is-danger", overdueCount > 0)
  }

  // Render: Filter dropdowns & status chips
  function renderFilterOptions() {
    const boardSelect = $("filter-board")
    const validBoardIds = new Set(state.boards.map((b) => b.id))
    if (filters.boardId && !validBoardIds.has(filters.boardId)) {
      filters.boardId = ""
    }

    boardSelect.innerHTML =
      '<option value="">すべてのボード</option>' +
      state.boards
        .map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`)
        .join("")
    boardSelect.value = filters.boardId

    $("filter-search").value = filters.search
    $("filter-status").value = filters.status
    $("filter-sort").value = filters.sort

    // Chip counts
    const counts = { "": state.tasks.length, 未着手: 0, 作業中: 0, 確認待ち: 0, 完了: 0 }
    for (const t of state.tasks) {
      if (counts[t.status] !== undefined) counts[t.status] += 1
    }

    document.querySelectorAll("#status-chips [data-count-status]").forEach((span) => {
      const key = span.dataset.countStatus
      span.textContent = String(counts[key] ?? 0)
    })

    document.querySelectorAll("#status-chips .chip-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.statusChip === filters.status)
    })
  }

  function getFilteredTasks() {
    const q = filters.search.trim().toLowerCase()
    const list = state.tasks.filter((task) => {
      if (filters.boardId && task.boardId !== filters.boardId) return false
      if (filters.status && task.status !== filters.status) return false
      if (q) {
        const haystack = [
          task.id,
          task.title,
          task.assignee,
          task.memo,
          getBoardName(task.boardId),
          ...task.checklist.map((c) => c.text),
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    list.sort((a, b) => {
      if (filters.sort === "updatedDesc") {
        return (b.updatedAt || "").localeCompare(a.updatedAt || "")
      }
      if (filters.sort === "statusOrder") {
        const diff = STATUS_LIST.indexOf(a.status) - STATUS_LIST.indexOf(b.status)
        if (diff !== 0) return diff
      }
      // Default dueAsc
      const da = a.dueDate || "9999-12-31"
      const db = b.dueDate || "9999-12-31"
      if (da !== db) return da.localeCompare(db)
      return (a.id || "").localeCompare(b.id || "")
    })

    return list
  }

  // Render: Task list
  function renderTaskList() {
    const container = $("task-list")
    const filtered = getFilteredTasks()
    $("list-result-count").textContent = `表示中：${filtered.length}件（全${state.tasks.length}件）`

    if (state.tasks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>登録されているタスクはまだありません（0件）</strong></p>
          <p>新規タスクを登録するか、サンプルデータを再投入して動作を体験できます。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">
              ＋ 新規タスクを登録する
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">
              サンプルデータを再投入する
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>条件に一致するタスクが見つかりませんでした。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-sm" data-empty-action="clear-filter">
              絞り込み条件を解除する
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((task) => {
        const statusSlug = STATUS_CLASS_MAP[task.status] || "todo"
        const overdue = isTaskOverdue(task)
        const stats = getChecklistStats(task)
        const boardLabel = getBoardName(task.boardId)

        const checklistHtml =
          task.checklist.length > 0
            ? `
              <div class="checklist-box">
                <div class="checklist-header">
                  <span>進捗チェックリスト</span>
                  <span class="checklist-progress-text">${stats.done} / ${stats.total} 完了 (${stats.rate}%)</span>
                </div>
                <div class="progress-bar-track" aria-hidden="true">
                  <div class="progress-bar-fill ${stats.rate === 100 ? "is-complete" : ""}" style="width: ${stats.rate}%"></div>
                </div>
                <div class="checklist-items">
                  ${task.checklist
                    .map(
                      (item) => `
                        <label class="checklist-item ${item.done ? "is-done" : ""}">
                          <input
                            type="checkbox"
                            data-action="toggle-check"
                            data-task-id="${escapeHtml(task.id)}"
                            data-check-id="${escapeHtml(item.id)}"
                            ${item.done ? "checked" : ""}
                          />
                          <span class="checklist-item-text">${escapeHtml(item.text)}</span>
                        </label>
                      `,
                    )
                    .join("")}
                </div>
              </div>
            `
            : `
              <div class="checklist-box">
                <div class="checklist-header">
                  <span>進捗チェックリスト</span>
                  <span class="checklist-progress-text">項目なし</span>
                </div>
              </div>
            `

        const statusOptions = STATUS_LIST.map(
          (st) =>
            `<option value="${escapeHtml(st)}" ${task.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="record-card status-${statusSlug}" data-task-card="${escapeHtml(task.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(task.id)}</div>
                <h3 class="record-title">${escapeHtml(task.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-board">${escapeHtml(boardLabel)}</span>
                <span class="badge badge-status-${statusSlug}">${escapeHtml(task.status)}</span>
                ${overdue ? '<span class="badge badge-overdue">期限超過</span>' : ""}
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">担当者</span>
                <span class="meta-value">${escapeHtml(task.assignee || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">開始日</span>
                <span class="meta-value">${escapeHtml(task.startDate || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">締切日</span>
                <span class="meta-value ${overdue ? "is-overdue" : ""}">${escapeHtml(task.dueDate || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">チェック達成率</span>
                <span class="meta-value">${task.checklist.length > 0 ? `${stats.rate}% (${stats.done}/${stats.total})` : "—"}</span>
              </div>
            </div>

            ${checklistHtml}

            ${task.memo ? `<div class="record-memo">${escapeHtml(task.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label for="quick-status-${escapeHtml(task.id)}">ステータス変更：</label>
                <select
                  id="quick-status-${escapeHtml(task.id)}"
                  class="quick-status-select"
                  data-action="quick-status"
                  data-task-id="${escapeHtml(task.id)}"
                >
                  ${statusOptions}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-task"
                  data-task-id="${escapeHtml(task.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-task"
                  data-task-id="${escapeHtml(task.id)}"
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

  // Render: Task Form selects
  function renderFormSelects() {
    const boardSelect = $("task-board")
    const currentBoardVal = boardSelect.value

    if (state.boards.length === 0) {
      boardSelect.innerHTML = '<option value="">（ボード未登録）</option>'
    } else {
      boardSelect.innerHTML =
        '<option value="">未分類</option>' +
        state.boards
          .map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`)
          .join("")
      if (state.boards.some((b) => b.id === currentBoardVal)) {
        boardSelect.value = currentBoardVal
      } else if (!editingTaskId) {
        boardSelect.value = state.boards[0].id
      }
    }

    const tplSelect = $("task-template-select")
    const currentTplVal = tplSelect.value
    tplSelect.innerHTML =
      '<option value="">ひな形から挿入...</option>' +
      state.templates
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（${t.items.length}項目）</option>`,
        )
        .join("")
    if (state.templates.some((t) => t.id === currentTplVal)) {
      tplSelect.value = currentTplVal
    }
  }

  function resetTaskForm() {
    editingTaskId = null
    $("task-id").value = ""
    $("task-title").value = ""
    $("task-status").value = "未着手"
    $("task-assignee").value = ""
    $("task-start-date").value = getTodayString()
    $("task-due-date").value = formatDateOffset(7)
    $("task-checklist").value = ""
    $("task-memo").value = ""
    $("task-template-select").value = ""

    $("form-heading").textContent = "新規タスク登録"
    $("task-submit-btn").textContent = "タスクを登録する"
    $("edit-banner").classList.add("hidden")

    renderFormSelects()
    if (state.boards.length > 0) {
      $("task-board").value = state.boards[0].id
    }
  }

  function startEditTask(taskId) {
    const task = state.tasks.find((t) => t.id === taskId)
    if (!task) return

    editingTaskId = task.id
    renderFormSelects()

    $("task-id").value = task.id
    $("task-title").value = task.title
    $("task-board").value = state.boards.some((b) => b.id === task.boardId) ? task.boardId : ""
    $("task-status").value = task.status
    $("task-assignee").value = task.assignee
    $("task-start-date").value = task.startDate
    $("task-due-date").value = task.dueDate
    $("task-checklist").value = task.checklist.map((c) => c.text).join("\n")
    $("task-memo").value = task.memo

    $("form-heading").textContent = `タスク編集（${task.id}）`
    $("task-submit-btn").textContent = "変更を保存する"
    $("edit-banner-text").textContent = `「${task.title}」（${task.id}）を編集中です`
    $("edit-banner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Render: Master lists
  function renderMasterLists() {
    // Boards
    const boardList = $("board-master-list")
    if (state.boards.length === 0) {
      boardList.innerHTML =
        '<div class="empty-state"><p>ボードがまだ登録されていません。下のフォームから追加してください。</p></div>'
    } else {
      boardList.innerHTML = state.boards
        .map((board) => {
          const count = state.tasks.filter((t) => t.boardId === board.id).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-title-row">
                  <span class="master-name">${escapeHtml(board.name)}</span>
                  <span class="master-count">${count}件</span>
                </div>
                ${board.description ? `<div class="master-desc">${escapeHtml(board.description)}</div>` : ""}
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-master-action="edit-board"
                  data-id="${escapeHtml(board.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-master-action="delete-board"
                  data-id="${escapeHtml(board.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          `
        })
        .join("")
    }

    // Templates
    const tplList = $("template-master-list")
    if (state.templates.length === 0) {
      tplList.innerHTML =
        '<div class="empty-state"><p>定型チェックリストひな形がまだ登録されていません。</p></div>'
    } else {
      tplList.innerHTML = state.templates
        .map((tpl) => {
          const previewHtml =
            tpl.items.length > 0
              ? `<ul class="template-preview">${tpl.items
                  .map((item) => `<li>${escapeHtml(item)}</li>`)
                  .join("")}</ul>`
              : ""
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-title-row">
                  <span class="master-name">${escapeHtml(tpl.name)}</span>
                  <span class="master-count">${tpl.items.length}項目</span>
                </div>
                ${previewHtml}
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-master-action="edit-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-master-action="delete-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          `
        })
        .join("")
    }
  }

  function resetBoardForm() {
    editingBoardId = null
    $("board-edit-id").value = ""
    $("board-name").value = ""
    $("board-desc").value = ""
    $("board-submit-btn").textContent = "ボードを追加"
    $("board-edit-banner").classList.add("hidden")
  }

  function startEditBoard(boardId) {
    const board = state.boards.find((b) => b.id === boardId)
    if (!board) return
    editingBoardId = board.id
    $("board-edit-id").value = board.id
    $("board-name").value = board.name
    $("board-desc").value = board.description
    $("board-submit-btn").textContent = "ボードを更新"
    $("board-edit-banner-text").textContent = `「${board.name}」を編集中`
    $("board-edit-banner").classList.remove("hidden")
    $("board-name").focus()
  }

  function resetTemplateForm() {
    editingTemplateId = null
    $("template-edit-id").value = ""
    $("template-name").value = ""
    $("template-items").value = ""
    $("template-submit-btn").textContent = "ひな形を追加"
    $("template-edit-banner").classList.add("hidden")
  }

  function startEditTemplate(templateId) {
    const tpl = state.templates.find((t) => t.id === templateId)
    if (!tpl) return
    editingTemplateId = tpl.id
    $("template-edit-id").value = tpl.id
    $("template-name").value = tpl.name
    $("template-items").value = tpl.items.join("\n")
    $("template-submit-btn").textContent = "ひな形を更新"
    $("template-edit-banner-text").textContent = `「${tpl.name}」を編集中`
    $("template-edit-banner").classList.remove("hidden")
    $("template-name").focus()
  }

  // CSV & JSON export/import
  function csvCell(value) {
    const str = String(value ?? "")
    return `"${str.replace(/"/g, '""')}"`
  }

  function exportCsv() {
    const headers = [
      "ID",
      "タスク名",
      "ボード/部署",
      "ステータス",
      "担当者",
      "開始日",
      "締切日",
      "チェック完了数",
      "チェック総数",
      "達成率(%)",
      "チェックリスト内容",
      "メモ",
      "更新日時",
    ]
    const rows = state.tasks.map((task) => {
      const stats = getChecklistStats(task)
      const checklistStr = task.checklist
        .map((c) => `${c.done ? "[済]" : "[未]"} ${c.text}`)
        .join(" / ")
      return [
        task.id,
        task.title,
        getBoardName(task.boardId),
        task.status,
        task.assignee,
        task.startDate,
        task.dueDate,
        stats.done,
        stats.total,
        stats.rate,
        checklistStr,
        task.memo,
        task.updatedAt,
      ]
        .map(csvCell)
        .join(",")
    })

    const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `jooto-daitai-tasks-${getTodayString()}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    showToast(`UTF-8 BOM付きCSV（${state.tasks.length}件）をダウンロードしました。`)
  }

  function exportJson() {
    const payload = {
      ...state,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `jooto-daitai-backup-${getTodayString()}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    showToast("JSONバックアップをダウンロードしました。")
  }

  function handleImportJson(event) {
    const input = event.target
    const file = input.files && input.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        const normalized = normalizeState(parsed)
        if (!normalized) {
          showToast("JSONファイルの形式が正しくありません。")
          return
        }
        const ok = window.confirm(
          `JSONファイルからデータを復元しますか？\n現在のデータは上書きされます（復元件数：タスク${normalized.tasks.length}件・ボード${normalized.boards.length}件・ひな形${normalized.templates.length}件）。`,
        )
        if (!ok) return

        state = normalized
        resetSelectionsAfterBulkChange()
        persistState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました。")
      } catch {
        showToast("JSONの読み込みに失敗しました。ファイル内容をご確認ください。")
      } finally {
        input.value = ""
      }
    }
    reader.readAsText(file, "UTF-8")
  }

  function reseedSampleData() {
    if (
      !window.confirm(
        "サンプルデータ（6タスク・3ボード・3ひな形）を再投入しますか？\n現在のデータはサンプルで上書きされます。",
      )
    ) {
      return
    }
    state = createSeedData()
    resetSelectionsAfterBulkChange()
    persistState()
    renderAll()
    switchTab("list")
    showToast("サンプルデータを再投入しました。")
  }

  function resetAllData() {
    if (
      !window.confirm(
        "すべてのタスク・ボード・ひな形データを完全に削除し、0件に初期化しますか？\n（この操作は元に戻せません）",
      )
    ) {
      return
    }
    state = { version: 1, boards: [], templates: [], tasks: [] }
    resetSelectionsAfterBulkChange()
    persistState()
    renderAll()
    switchTab("list")
    showToast("全データを0件に初期化しました。")
  }

  function renderAll() {
    renderKpis()
    renderFilterOptions()
    renderTaskList()
    renderFormSelects()
    renderMasterLists()
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header new task button
    $("header-new-task-btn").addEventListener("click", () => {
      resetTaskForm()
      switchTab("form")
      $("task-title").focus()
    })

    // Storage bar & Data tab folder actions
    $("bar-connect-folder-btn").addEventListener("click", connectNewFolder)
    $("data-connect-folder-btn").addEventListener("click", connectNewFolder)
    $("bar-reconnect-folder-btn").addEventListener("click", reconnectSavedFolder)
    $("data-reconnect-folder-btn").addEventListener("click", reconnectSavedFolder)
    $("bar-disconnect-folder-btn").addEventListener("click", disconnectFolder)
    $("data-disconnect-folder-btn").addEventListener("click", disconnectFolder)
    $("data-load-folder-btn").addEventListener("click", loadFromConnectedFolder)

    // Filters
    $("filter-search").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderTaskList()
    })
    $("filter-board").addEventListener("change", (e) => {
      filters.boardId = e.target.value
      renderTaskList()
    })
    $("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderFilterOptions()
      renderTaskList()
    })
    $("filter-sort").addEventListener("change", (e) => {
      filters.sort = e.target.value
      renderTaskList()
    })
    $("filter-clear-btn").addEventListener("click", () => {
      filters = { search: "", boardId: "", status: "", sort: "dueAsc" }
      renderFilterOptions()
      renderTaskList()
    })

    $("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn")
      if (!btn) return
      filters.status = btn.dataset.statusChip || ""
      renderFilterOptions()
      renderTaskList()
    })

    // Task list delegated interactions
    const taskList = $("task-list")
    taskList.addEventListener("change", (e) => {
      const target = e.target
      if (target.dataset.action === "toggle-check") {
        const task = state.tasks.find((t) => t.id === target.dataset.taskId)
        if (!task) return
        const item = task.checklist.find((c) => c.id === target.dataset.checkId)
        if (!item) return
        item.done = Boolean(target.checked)
        task.updatedAt = new Date().toISOString()
        persistState()
        renderKpis()
        renderTaskList()
      } else if (target.dataset.action === "quick-status") {
        const task = state.tasks.find((t) => t.id === target.dataset.taskId)
        if (!task) return
        task.status = target.value
        task.updatedAt = new Date().toISOString()
        persistState()
        renderKpis()
        renderFilterOptions()
        renderTaskList()
        showToast(`「${task.title}」のステータスを「${task.status}」へ変更しました。`)
      }
    })

    taskList.addEventListener("click", (e) => {
      const btn = e.target.closest("button")
      if (!btn) return

      if (btn.dataset.emptyAction === "new") {
        resetTaskForm()
        switchTab("form")
        $("task-title").focus()
        return
      }
      if (btn.dataset.emptyAction === "reseed") {
        reseedSampleData()
        return
      }
      if (btn.dataset.emptyAction === "clear-filter") {
        filters = { search: "", boardId: "", status: "", sort: "dueAsc" }
        renderFilterOptions()
        renderTaskList()
        return
      }

      const taskId = btn.dataset.taskId
      if (btn.dataset.action === "edit-task") {
        startEditTask(taskId)
      } else if (btn.dataset.action === "delete-task") {
        const task = state.tasks.find((t) => t.id === taskId)
        if (!task) return
        if (!window.confirm(`タスク「${task.title}」（${task.id}）を削除しますか？`)) return
        state.tasks = state.tasks.filter((t) => t.id !== taskId)
        if (editingTaskId === taskId) {
          resetTaskForm()
        }
        persistState()
        renderAll()
        showToast(`タスク「${task.title}」を削除しました。`)
      }
    })

    // Task form
    $("apply-template-btn").addEventListener("click", () => {
      const tplId = $("task-template-select").value
      if (!tplId) {
        showToast("挿入するひな形を選択してください。")
        return
      }
      const tpl = state.templates.find((t) => t.id === tplId)
      if (!tpl || tpl.items.length === 0) return

      const textarea = $("task-checklist")
      const existing = textarea.value.trim()
      const addition = tpl.items.join("\n")
      textarea.value = existing ? `${existing}\n${addition}` : addition
      showToast(`ひな形「${tpl.name}」（${tpl.items.length}項目）を追加しました。`)
    })

    $("cancel-edit-btn").addEventListener("click", () => {
      resetTaskForm()
      showToast("編集をキャンセルしました。")
    })

    $("task-reset-btn").addEventListener("click", () => {
      if (!window.confirm("入力中のフォーム内容をクリアしますか？")) return
      resetTaskForm()
    })

    $("task-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = $("task-title").value.trim()
      if (!title) {
        showToast("タスク名を入力してください。")
        $("task-title").focus()
        return
      }

      const boardId = $("task-board").value
      const status = STATUS_LIST.includes($("task-status").value)
        ? $("task-status").value
        : "未着手"
      const assignee = $("task-assignee").value.trim()
      const startDate = $("task-start-date").value
      const dueDate = $("task-due-date").value
      const memo = $("task-memo").value.trim()
      const rawLines = $("task-checklist")
        .value.split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)

      if (editingTaskId) {
        const existing = state.tasks.find((t) => t.id === editingTaskId)
        if (!existing) {
          resetTaskForm()
          return
        }
        // Preserve existing done states for matching checklist item texts
        const donePool = new Map()
        for (const item of existing.checklist) {
          const arr = donePool.get(item.text) || []
          arr.push(item)
          donePool.set(item.text, arr)
        }
        const updatedChecklist = rawLines.map((text) => {
          const arr = donePool.get(text)
          if (arr && arr.length > 0) {
            const matched = arr.shift()
            return { id: matched.id, text, done: matched.done }
          }
          return { id: generateId("chk"), text, done: false }
        })

        existing.title = title
        existing.boardId = boardId
        existing.status = status
        existing.assignee = assignee
        existing.startDate = startDate
        existing.dueDate = dueDate
        existing.checklist = updatedChecklist
        existing.memo = memo
        existing.updatedAt = new Date().toISOString()

        persistState()
        resetTaskForm()
        renderAll()
        switchTab("list")
        showToast(`タスク「${existing.title}」を更新しました。`)
      } else {
        const newTask = {
          id: generateTaskCode(),
          title,
          boardId,
          status,
          assignee,
          startDate,
          dueDate,
          checklist: rawLines.map((text) => ({
            id: generateId("chk"),
            text,
            done: false,
          })),
          memo,
          updatedAt: new Date().toISOString(),
        }
        state.tasks.unshift(newTask)
        persistState()
        resetTaskForm()
        renderAll()
        switchTab("list")
        showToast(`タスク「${newTask.title}」（${newTask.id}）を登録しました。`)
      }
    })

    // Master: Boards
    $("board-cancel-edit-btn").addEventListener("click", () => {
      resetBoardForm()
    })

    $("board-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("board-name").value.trim()
      const description = $("board-desc").value.trim()
      if (!name) {
        showToast("ボード名を入力してください。")
        $("board-name").focus()
        return
      }

      if (editingBoardId) {
        const board = state.boards.find((b) => b.id === editingBoardId)
        if (board) {
          board.name = name
          board.description = description
          persistState()
          resetBoardForm()
          renderAll()
          showToast(`ボード「${name}」を更新しました。`)
        }
      } else {
        state.boards.push({
          id: generateId("brd"),
          name,
          description,
        })
        persistState()
        resetBoardForm()
        renderAll()
        showToast(`ボード「${name}」を追加しました。`)
      }
    })

    $("board-master-list").addEventListener("click", (e) => {
      const btn = e.target.closest("button")
      if (!btn) return
      const id = btn.dataset.id
      if (btn.dataset.masterAction === "edit-board") {
        startEditBoard(id)
      } else if (btn.dataset.masterAction === "delete-board") {
        const board = state.boards.find((b) => b.id === id)
        if (!board) return
        const usedCount = state.tasks.filter((t) => t.boardId === id).length
        const msg =
          usedCount > 0
            ? `ボード「${board.name}」を削除しますか？\n（現在${usedCount}件のタスクが紐づいています。削除すると該当タスクは「未分類（削除済ボード）」表示になります）`
            : `ボード「${board.name}」を削除しますか？`
        if (!window.confirm(msg)) return

        state.boards = state.boards.filter((b) => b.id !== id)
        if (editingBoardId === id) resetBoardForm()
        if (filters.boardId === id) filters.boardId = ""
        persistState()
        renderAll()
        showToast(`ボード「${board.name}」を削除しました。`)
      }
    })

    // Master: Templates
    $("template-cancel-edit-btn").addEventListener("click", () => {
      resetTemplateForm()
    })

    $("template-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("template-name").value.trim()
      const items = $("template-items")
        .value.split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)

      if (!name) {
        showToast("テンプレ名を入力してください。")
        $("template-name").focus()
        return
      }
      if (items.length === 0) {
        showToast("チェック項目を1行以上入力してください。")
        $("template-items").focus()
        return
      }

      if (editingTemplateId) {
        const tpl = state.templates.find((t) => t.id === editingTemplateId)
        if (tpl) {
          tpl.name = name
          tpl.items = items
          persistState()
          resetTemplateForm()
          renderAll()
          showToast(`ひな形「${name}」を更新しました。`)
        }
      } else {
        state.templates.push({
          id: generateId("tpl"),
          name,
          items,
        })
        persistState()
        resetTemplateForm()
        renderAll()
        showToast(`ひな形「${name}」を追加しました。`)
      }
    })

    $("template-master-list").addEventListener("click", (e) => {
      const btn = e.target.closest("button")
      if (!btn) return
      const id = btn.dataset.id
      if (btn.dataset.masterAction === "edit-template") {
        startEditTemplate(id)
      } else if (btn.dataset.masterAction === "delete-template") {
        const tpl = state.templates.find((t) => t.id === id)
        if (!tpl) return
        if (!window.confirm(`定型チェックリストひな形「${tpl.name}」を削除しますか？`)) return

        state.templates = state.templates.filter((t) => t.id !== id)
        if (editingTemplateId === id) resetTemplateForm()
        persistState()
        renderAll()
        showToast(`ひな形「${tpl.name}」を削除しました。`)
      }
    })

    // Data tab actions
    $("export-csv-btn").addEventListener("click", exportCsv)
    $("export-json-btn").addEventListener("click", exportJson)
    $("import-json-input").addEventListener("change", handleImportJson)
    $("reseed-sample-btn").addEventListener("click", reseedSampleData)
    $("reset-all-btn").addEventListener("click", resetAllData)
  }

  // Boot
  loadInitialState()
  bindEvents()
  resetTaskForm()
  renderAll()
  void initFolderHandleStatus()
})()
