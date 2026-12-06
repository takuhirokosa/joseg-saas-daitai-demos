;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_jira_daitai_v1"
  const FS_DB_NAME = "jira-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "jira-daitai-data.json"

  const STATUS_LIST = [
    { key: "todo", label: "未着手", headerClass: "col-todo" },
    { key: "in_progress", label: "進行中", headerClass: "col-progress" },
    { key: "review", label: "レビュー", headerClass: "col-review" },
    { key: "done", label: "完了", headerClass: "col-done" },
  ]

  const PRIORITY_META = {
    high: { label: "高", badgeClass: "badge-high" },
    medium: { label: "中", badgeClass: "badge-medium" },
    low: { label: "低", badgeClass: "badge-low" },
  }

  const TYPE_META = {
    feature: { label: "機能開発", badgeClass: "badge-feature" },
    bug: { label: "不具合修正", badgeClass: "badge-bug" },
    task: { label: "運用タスク", badgeClass: "badge-task" },
  }

  const SPRINTS = ["Sprint 24（現行）", "Sprint 25（次期）", "バックログ"]

  function createSampleIssues() {
    return [
      {
        id: "jr-1",
        key: "DX-101",
        title: "受発注ポータルのCSV一括インポート検証エラー表示を改善",
        type: "feature",
        priority: "high",
        status: "in_progress",
        assignee: "佐藤 健太（FE）",
        points: 5,
        sprint: "Sprint 24（現行）",
        dueDate: "2026-12-12",
        description:
          "東海物流株式会社様からの要望。取り込み失敗行の行番号と項目名を一覧表示して再修正しやすくする。",
      },
      {
        id: "jr-2",
        key: "DX-102",
        title: "請求書PDF出力時に消費税10%端数丸めが1円ずれる不具合修正",
        type: "bug",
        priority: "high",
        status: "review",
        assignee: "鈴木 美穂（BE）",
        points: 3,
        sprint: "Sprint 24（現行）",
        dueDate: "2026-12-10",
        description:
          "インボイス制度対応の切捨てルールへ統一。単体テストと過去請求データの回帰チェック済。",
      },
      {
        id: "jr-3",
        key: "DX-103",
        title: "SSOログイン後のセッション延長ロジック（30日保持）の実装",
        type: "feature",
        priority: "medium",
        status: "done",
        assignee: "高橋 翔（BE）",
        points: 5,
        sprint: "Sprint 24（現行）",
        dueDate: "2026-12-08",
        description:
          "営業担当のモバイル利用時に毎回再ログインが発生する課題を解消。リフレッシュトークンローテーション導入。",
      },
      {
        id: "jr-4",
        key: "DX-104",
        title: "在庫アラート通知のSlackチャンネル別振り分け設定画面",
        type: "feature",
        priority: "medium",
        status: "todo",
        assignee: "田中 彩（FE）",
        points: 3,
        sprint: "Sprint 24（現行）",
        dueDate: "2026-12-15",
        description:
          "倉庫拠点（名古屋・大阪・福岡）ごとに通知先Webhook URLを設定できるようにする。",
      },
      {
        id: "jr-5",
        key: "DX-105",
        title: "月次アクセスログのS3アーカイブ自動化スクリプト見直し",
        type: "task",
        priority: "low",
        status: "done",
        assignee: "中村 達也（SRE）",
        points: 2,
        sprint: "Sprint 24（現行）",
        dueDate: "2026-12-07",
        description:
          "ライフサイクルポリシーで90日後にGlacierへ自動移行し、保管コストを月約4割削減。",
      },
      {
        id: "jr-6",
        key: "DX-106",
        title: "スマホ幅375pxでの承認履歴テーブルのカード表示対応",
        type: "task",
        priority: "medium",
        status: "todo",
        assignee: "伊藤 結衣（UI）",
        points: 3,
        sprint: "Sprint 25（次期）",
        dueDate: "2026-12-22",
        description: "外出先の決裁者がiPhoneで承認履歴を横スクロールせず閲覧できるように改善。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "board",
      selectedSprint: "Sprint 24（現行）",
      boardFilter: {
        query: "",
        assignee: "all",
        priority: "all",
      },
      pastVelocity: [
        { sprint: "Sprint 21", planned: 18, completed: 15 },
        { sprint: "Sprint 22", planned: 20, completed: 18 },
        { sprint: "Sprint 23", planned: 19, completed: 17 },
      ],
      issues: createSampleIssues(),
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
        boardFilter: { ...base.boardFilter, ...(parsed.boardFilter || {}) },
        pastVelocity: Array.isArray(parsed.pastVelocity) ? parsed.pastVelocity : base.pastVelocity,
        issues: Array.isArray(parsed.issues) ? parsed.issues : base.issues,
      }
    } catch {
      return createDefaultState()
    }
  }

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
          if (parsed && Array.isArray(parsed.issues)) {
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

  function nextTicketKey() {
    let maxNum = 100
    for (const item of state.issues) {
      const m = String(item.key || "").match(/(\d+)$/)
      if (m) maxNum = Math.max(maxNum, Number(m[1]))
    }
    return `DX-${maxNum + 1}`
  }

  function statusLabel(key) {
    const found = STATUS_LIST.find((s) => s.key === key)
    return found ? found.label : key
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
      if (state.activeTab === "data") renderDataTab()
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
        if (state.activeTab === "data") renderDataTab()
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
    if (state.activeTab === "data") renderDataTab()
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

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openEditModal(issueId) {
    const item = state.issues.find((x) => x.id === issueId)
    if (!item) return
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(item.key)} の編集</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="edit-issue-form">
          <div class="form-group">
            <label class="form-label" for="m-title">課題タイトル</label>
            <input type="text" id="m-title" class="form-input" value="${escapeHtml(item.title)}" required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-type">種別</label>
              <select id="m-type" class="form-select">
                ${Object.entries(TYPE_META)
                  .map(
                    ([k, v]) =>
                      `<option value="${k}" ${item.type === k ? "selected" : ""}>${v.label}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-priority">優先度</label>
              <select id="m-priority" class="form-select">
                ${Object.entries(PRIORITY_META)
                  .map(
                    ([k, v]) =>
                      `<option value="${k}" ${item.priority === k ? "selected" : ""}>${v.label}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-status">ステータス</label>
              <select id="m-status" class="form-select">
                ${STATUS_LIST.map((s) => `<option value="${s.key}" ${item.status === s.key ? "selected" : ""}>${s.label}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-sprint">スプリント</label>
              <select id="m-sprint" class="form-select">
                ${SPRINTS.map((sp) => `<option value="${escapeHtml(sp)}" ${item.sprint === sp ? "selected" : ""}>${escapeHtml(sp)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-assignee">担当者</label>
              <input type="text" id="m-assignee" class="form-input" value="${escapeHtml(item.assignee)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-points">ストーリーポイント（SP）</label>
              <input type="number" id="m-points" class="form-input" min="1" max="21" value="${Number(item.points) || 1}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-due">期限日</label>
            <input type="date" id="m-due" class="form-input" value="${escapeHtml(item.dueDate || "")}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-desc">詳細・受け入れ条件</label>
            <textarea id="m-desc" class="form-textarea">${escapeHtml(item.description || "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:space-between;">
            <button type="button" class="btn btn-danger btn-sm" id="modal-del-btn">この課題を削除</button>
            <div class="btn-row">
              <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
              <button type="submit" class="btn btn-primary">変更を保存</button>
            </div>
          </div>
        </form>
      </div>
    `

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.addEventListener("click", (e) => {
      if (e.target === root) closeModal()
    })

    document.getElementById("modal-del-btn").addEventListener("click", () => {
      if (!window.confirm(`${item.key} を削除しますか？`)) return
      state.issues = state.issues.filter((x) => x.id !== issueId)
      persistState()
      closeModal()
      renderAll()
      showToast(`${item.key} を削除しました`)
    })

    document.getElementById("edit-issue-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const updated = {
        ...item,
        title: document.getElementById("m-title").value.trim(),
        type: document.getElementById("m-type").value,
        priority: document.getElementById("m-priority").value,
        status: document.getElementById("m-status").value,
        sprint: document.getElementById("m-sprint").value,
        assignee: document.getElementById("m-assignee").value.trim() || "未割当",
        points: Math.max(1, Number(document.getElementById("m-points").value) || 1),
        dueDate: document.getElementById("m-due").value,
        description: document.getElementById("m-desc").value.trim(),
      }
      state.issues = state.issues.map((x) => (x.id === issueId ? updated : x))
      persistState()
      closeModal()
      renderAll()
      showToast(`${item.key} を更新しました`)
    })
  }

  // Tab 1: Sprint Kanban Board
  function renderBoardTab() {
    const panel = document.getElementById("tab-board")
    const flt = state.boardFilter
    const q = flt.query.trim().toLowerCase()

    const sprintIssues = state.issues.filter((i) =>
      state.selectedSprint === "all" ? true : i.sprint === state.selectedSprint,
    )
    const assignees = Array.from(new Set(state.issues.map((i) => i.assignee).filter(Boolean)))

    const visible = sprintIssues.filter((i) => {
      if (flt.assignee !== "all" && i.assignee !== flt.assignee) return false
      if (flt.priority !== "all" && i.priority !== flt.priority) return false
      if (q) {
        const hay = `${i.key} ${i.title} ${i.assignee} ${i.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const totalSp = sprintIssues.reduce((s, i) => s + (Number(i.points) || 0), 0)
    const doneSp = sprintIssues
      .filter((i) => i.status === "done")
      .reduce((s, i) => s + (Number(i.points) || 0), 0)
    const highCount = sprintIssues.filter(
      (i) => i.priority === "high" && i.status !== "done",
    ).length
    const pct = totalSp ? Math.round((doneSp / totalSp) * 100) : 0

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">表示スプリント課題数</div>
          <div class="kpi-value primary">${sprintIssues.length}件</div>
          <div class="kpi-sub">${escapeHtml(state.selectedSprint === "all" ? "全スプリント合計" : state.selectedSprint)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">消化ストーリーポイント</div>
          <div class="kpi-value success">${doneSp} / ${totalSp} SP</div>
          <div class="kpi-sub">進捗率 ${pct}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未完了の高優先度</div>
          <div class="kpi-value" style="color:${highCount > 0 ? "var(--danger)" : "var(--success)"};">${highCount}件</div>
          <div class="kpi-sub">最優先フォロー対象</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">レビュー待ち</div>
          <div class="kpi-value accent">${sprintIssues.filter((i) => i.status === "review").length}件</div>
          <div class="kpi-sub">PR・確認待ちチケット</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">スプリントカンバンボード</h2>
            <p class="card-subtitle">「← 戻す」「次へ →」でカードを未着手→進行中→レビュー→完了へ移動できます。</p>
          </div>
          <div class="btn-row">
            <select id="sprint-select" class="form-select" style="width:auto;">
              <option value="all" ${state.selectedSprint === "all" ? "selected" : ""}>全スプリント表示</option>
              ${SPRINTS.map((sp) => `<option value="${escapeHtml(sp)}" ${state.selectedSprint === sp ? "selected" : ""}>${escapeHtml(sp)}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-primary btn-sm" id="btn-go-create">＋ 課題を起票</button>
          </div>
        </div>

        <div class="filter-bar">
          <input type="search" id="board-search" class="form-input" placeholder="チケット番号・タイトル・説明で検索..." value="${escapeHtml(flt.query)}" />
          <select id="board-assignee" class="form-select">
            <option value="all" ${flt.assignee === "all" ? "selected" : ""}>すべての担当者</option>
            ${assignees.map((a) => `<option value="${escapeHtml(a)}" ${flt.assignee === a ? "selected" : ""}>${escapeHtml(a)}</option>`).join("")}
          </select>
          <select id="board-priority" class="form-select">
            <option value="all" ${flt.priority === "all" ? "selected" : ""}>すべての優先度</option>
            ${Object.entries(PRIORITY_META)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${flt.priority === k ? "selected" : ""}>優先度：${v.label}</option>`,
              )
              .join("")}
          </select>
        </div>

        <div class="kanban-grid">
          ${STATUS_LIST.map((col, colIdx) => {
            const colItems = visible.filter((i) => i.status === col.key)
            const colSp = colItems.reduce((s, i) => s + (Number(i.points) || 0), 0)
            return `
              <div class="kanban-col">
                <div class="kanban-col-header ${col.headerClass}">
                  <span class="kanban-col-title">${col.label}</span>
                  <span class="kanban-col-count">${colItems.length}件 / ${colSp}SP</span>
                </div>
                <div class="kanban-cards">
                  ${
                    colItems.length === 0
                      ? `<div class="empty-state">該当チケットなし</div>`
                      : colItems
                          .map((i) => {
                            const pm = PRIORITY_META[i.priority] || PRIORITY_META.medium
                            const tm = TYPE_META[i.type] || TYPE_META.task
                            const prevStatus = colIdx > 0 ? STATUS_LIST[colIdx - 1].key : null
                            const nextStatus =
                              colIdx < STATUS_LIST.length - 1 ? STATUS_LIST[colIdx + 1].key : null
                            return `
                              <article class="ticket-card">
                                <div class="ticket-top">
                                  <span class="ticket-key">${escapeHtml(i.key)}</span>
                                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                                    <span class="badge ${tm.badgeClass}">${tm.label}</span>
                                    <span class="badge ${pm.badgeClass}">優先度:${pm.label}</span>
                                    <span class="badge badge-sp">${i.points}SP</span>
                                  </div>
                                </div>
                                <h3 class="ticket-title">${escapeHtml(i.title)}</h3>
                                <div class="ticket-meta">
                                  <span>担当：${escapeHtml(i.assignee)}</span>
                                  ${i.dueDate ? `<span>期限：${escapeHtml(i.dueDate)}</span>` : ""}
                                </div>
                                <div class="ticket-actions">
                                  ${prevStatus ? `<button type="button" class="btn btn-xs" data-move-id="${i.id}" data-move-to="${prevStatus}">← 戻す</button>` : ""}
                                  ${nextStatus ? `<button type="button" class="btn btn-primary btn-xs" data-move-id="${i.id}" data-move-to="${nextStatus}">次へ →</button>` : ""}
                                  <button type="button" class="btn btn-xs" data-edit-id="${i.id}">詳細</button>
                                </div>
                              </article>
                            `
                          })
                          .join("")
                  }
                </div>
              </div>
            `
          }).join("")}
        </div>
      </div>
    `

    document.getElementById("sprint-select").addEventListener("change", (e) => {
      state.selectedSprint = e.target.value
      persistState()
      renderBoardTab()
    })
    document.getElementById("btn-go-create").addEventListener("click", () => switchTab("create"))
    document.getElementById("board-search").addEventListener("input", (e) => {
      state.boardFilter.query = e.target.value
      persistState()
      renderBoardTab()
    })
    document.getElementById("board-assignee").addEventListener("change", (e) => {
      state.boardFilter.assignee = e.target.value
      persistState()
      renderBoardTab()
    })
    document.getElementById("board-priority").addEventListener("change", (e) => {
      state.boardFilter.priority = e.target.value
      persistState()
      renderBoardTab()
    })

    panel.querySelectorAll("[data-move-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-move-id")
        const to = btn.getAttribute("data-move-to")
        state.issues = state.issues.map((x) => (x.id === id ? { ...x, status: to } : x))
        persistState()
        renderBoardTab()
        showToast(`ステータスを「${statusLabel(to)}」へ移動しました`)
      })
    })
    panel.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => openEditModal(btn.getAttribute("data-edit-id")))
    })
  }

  // Tab 2: Issue Creation Form
  function renderCreateTab() {
    const panel = document.getElementById("tab-create")
    const nextKey = nextTicketKey()

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">新規課題チケット起票（${nextKey}）</h2>
              <p class="card-subtitle">優先度・担当者・ストーリーポイントを設定してスプリントまたはバックログへ追加します。</p>
            </div>
          </div>

          <form id="create-issue-form">
            <div class="form-group">
              <label class="form-label" for="c-title">課題タイトル</label>
              <input type="text" id="c-title" class="form-input" placeholder="例：請求明細CSV出力のタイムアウト対策" required />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="c-type">課題種別</label>
                <select id="c-type" class="form-select">
                  <option value="feature">機能開発</option>
                  <option value="bug">不具合修正</option>
                  <option value="task">運用タスク</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="c-priority">優先度</label>
                <select id="c-priority" class="form-select">
                  <option value="high">高（即時対応）</option>
                  <option value="medium" selected>中（通常）</option>
                  <option value="low">低（余裕時）</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="c-assignee">担当者</label>
                <input type="text" id="c-assignee" class="form-input" placeholder="例：佐藤 健太（FE）" value="佐藤 健太（FE）" />
              </div>
              <div class="form-group">
                <label class="form-label" for="c-points">ストーリーポイント（SP）</label>
                <select id="c-points" class="form-select">
                  <option value="1">1 SP（極小：〜2時間）</option>
                  <option value="2">2 SP（小：半日）</option>
                  <option value="3" selected>3 SP（中：1日）</option>
                  <option value="5">5 SP（大：2〜3日）</option>
                  <option value="8">8 SP（特大：要分割検討）</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="c-sprint">配置先スプリント</label>
                <select id="c-sprint" class="form-select">
                  ${SPRINTS.map((sp) => `<option value="${escapeHtml(sp)}">${escapeHtml(sp)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="c-due">期限日</label>
                <input type="date" id="c-due" class="form-input" value="2026-12-18" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="c-desc">背景・受け入れ条件（DoD）</label>
              <textarea id="c-desc" class="form-textarea" placeholder="再現手順や完了条件（テスト通過・レビュー完了など）を記入"></textarea>
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">チケットを起票する</button>
              <button type="reset" class="btn">クリア</button>
            </div>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title">起票ガイド（ストーリーポイント目安）</h2>
          <p class="card-subtitle">開発チーム内で見積もり基準を揃えるための簡易リファレンスです。</p>
          <div class="table-scroll" style="margin-top:12px;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>SP</th>
                  <th>規模イメージ</th>
                  <th>代表的な作業例</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>1 SP</strong></td>
                  <td>極小（〜2時間）</td>
                  <td>文言修正・軽微なCSS調整・設定値変更</td>
                </tr>
                <tr>
                  <td><strong>2 SP</strong></td>
                  <td>小（半日）</td>
                  <td>既存APIの項目追加・小規模バリデーション追加</td>
                </tr>
                <tr>
                  <td><strong>3 SP</strong></td>
                  <td>中（1日）</td>
                  <td>単体画面の新規実装・原因明確なバグ修正＋テスト</td>
                </tr>
                <tr>
                  <td><strong>5 SP</strong></td>
                  <td>大（2〜3日）</td>
                  <td>外部連携を伴う機能開発・複数画面にまたがる改修</td>
                </tr>
                <tr>
                  <td><strong>8 SP</strong></td>
                  <td>特大（分割推奨）</td>
                  <td>設計調査を含む大型機能（2〜3チケットへ分割推奨）</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `

    document.getElementById("create-issue-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const sprintVal = document.getElementById("c-sprint").value
      const newIssue = {
        id: `jr-${Date.now()}`,
        key: nextTicketKey(),
        title: document.getElementById("c-title").value.trim(),
        type: document.getElementById("c-type").value,
        priority: document.getElementById("c-priority").value,
        status: "todo",
        assignee: document.getElementById("c-assignee").value.trim() || "未割当",
        points: Math.max(1, Number(document.getElementById("c-points").value) || 3),
        sprint: sprintVal,
        dueDate: document.getElementById("c-due").value,
        description: document.getElementById("c-desc").value.trim(),
      }
      state.issues.unshift(newIssue)
      state.selectedSprint = sprintVal
      persistState()
      showToast(`${newIssue.key} を起票しました`)
      switchTab("board")
    })
  }

  // Tab 3: Backlog & Velocity Summary
  function renderBacklogTab() {
    const panel = document.getElementById("tab-backlog")
    const currentSprintName = "Sprint 24（現行）"
    const currentPlanned = state.issues
      .filter((i) => i.sprint === currentSprintName)
      .reduce((s, i) => s + (Number(i.points) || 0), 0)
    const currentDone = state.issues
      .filter((i) => i.sprint === currentSprintName && i.status === "done")
      .reduce((s, i) => s + (Number(i.points) || 0), 0)

    const velocityRows = [
      ...state.pastVelocity,
      { sprint: "Sprint 24（進行中）", planned: currentPlanned, completed: currentDone },
    ]
    const maxSp = Math.max(20, ...velocityRows.map((v) => Math.max(v.planned, v.completed)))
    const avgVelocity = Math.round(
      state.pastVelocity.reduce((s, v) => s + v.completed, 0) /
        Math.max(1, state.pastVelocity.length),
    )

    // Assignee workload
    const workloadMap = {}
    for (const i of state.issues) {
      const name = i.assignee || "未割当"
      if (!workloadMap[name]) workloadMap[name] = { count: 0, totalSp: 0, doneSp: 0 }
      workloadMap[name].count += 1
      workloadMap[name].totalSp += Number(i.points) || 0
      if (i.status === "done") workloadMap[name].doneSp += Number(i.points) || 0
    }
    const workloadRows = Object.entries(workloadMap).sort((a, b) => b[1].totalSp - a[1].totalSp)

    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">スプリント別ベロシティ推移</h2>
          <p class="card-subtitle">直近3スプリントの平均ベロシティ：<strong>${avgVelocity} SP / スプリント</strong></p>
          <div class="bar-chart">
            ${velocityRows
              .map(
                (v) => `
              <div class="bar-row">
                <div class="bar-row-label">
                  <span>${escapeHtml(v.sprint)}</span>
                  <span>完了 ${v.completed} SP / 計画 ${v.planned} SP</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill done" style="width:${Math.min(100, Math.round((v.completed / maxSp) * 100))}%"></div>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">担当者別アサイン負荷（全チケット）</h2>
          <p class="card-subtitle">メンバーごとの割当SPと消化状況を確認できます。</p>
          <div class="table-scroll" style="margin-top:12px;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>担当者</th>
                  <th>件数</th>
                  <th>割当SP</th>
                  <th>完了SP</th>
                </tr>
              </thead>
              <tbody>
                ${workloadRows
                  .map(
                    ([name, info]) => `
                  <tr>
                    <td><strong>${escapeHtml(name)}</strong></td>
                    <td>${info.count}件</td>
                    <td>${info.totalSp} SP</td>
                    <td>${info.doneSp} SP</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">全課題・バックログ一覧（${state.issues.length}件）</h2>
            <p class="card-subtitle">次期スプリントへの移動や詳細編集を一覧から行えます。</p>
          </div>
        </div>
        ${
          state.issues.length === 0
            ? `<div class="empty-state">登録されている課題がありません。</div>`
            : `
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>キー</th>
                  <th>タイトル</th>
                  <th>スプリント</th>
                  <th>優先度</th>
                  <th>SP</th>
                  <th>ステータス</th>
                  <th>担当者</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${state.issues
                  .map((i) => {
                    const pm = PRIORITY_META[i.priority] || PRIORITY_META.medium
                    return `
                      <tr>
                        <td style="white-space:nowrap;"><span class="ticket-key">${escapeHtml(i.key)}</span></td>
                        <td><strong>${escapeHtml(i.title)}</strong></td>
                        <td style="white-space:nowrap;">${escapeHtml(i.sprint)}</td>
                        <td><span class="badge ${pm.badgeClass}">${pm.label}</span></td>
                        <td style="white-space:nowrap;">${i.points}SP</td>
                        <td style="white-space:nowrap;">${statusLabel(i.status)}</td>
                        <td style="white-space:nowrap;">${escapeHtml(i.assignee)}</td>
                        <td style="white-space:nowrap;">
                          <button type="button" class="btn btn-xs" data-bl-edit="${i.id}">編集</button>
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

    panel.querySelectorAll("[data-bl-edit]").forEach((btn) => {
      btn.addEventListener("click", () => openEditModal(btn.getAttribute("data-bl-edit")))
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
            全課題チケットを、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            全チケット・ベロシティ履歴・表示設定をまとめてJSON形式で保存・復元できます。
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
            日本開発チーム向けのサンプル課題6件を復元するか、チケットを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "チケット番号",
        "タイトル",
        "種別",
        "優先度",
        "ステータス",
        "担当者",
        "SP",
        "スプリント",
        "期限日",
        "説明",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.issues.map((i) => [
        i.key,
        i.title,
        (TYPE_META[i.type] && TYPE_META[i.type].label) || i.type,
        (PRIORITY_META[i.priority] && PRIORITY_META[i.priority].label) || i.priority,
        statusLabel(i.status),
        i.assignee,
        i.points,
        i.sprint,
        i.dueDate,
        i.description,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`jira-daitai-issues-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `jira-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.issues)) {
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
      if (!window.confirm("現在の課題一覧をサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全課題チケットを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.issues = []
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
    if (tabName === "board") renderBoardTab()
    if (tabName === "create") renderCreateTab()
    if (tabName === "backlog") renderBacklogTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderBoardTab()
    renderCreateTab()
    renderBacklogTab()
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
