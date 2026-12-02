;(() => {
  "use strict"

  const STORAGE_KEY = "buffer_daitai_app_v1"
  const FS_DB_NAME = "buffer_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "buffer-daitai-data.json"

  const VALID_STATUSES = ["下書き", "予約待ち", "投稿済"]
  const PLATFORM_DEFAULT_LIMITS = {
    X: 140,
    Instagram: 2200,
    Threads: 500,
    LinkedIn: 3000,
    Facebook: 63206,
  }

  let state = {
    posts: [],
    channels: [],
    hashtagSets: [],
  }

  const ui = {
    activeTab: "list",
    search: "",
    channelId: "all",
    status: "all",
    sort: "schedule_asc",
    editingPostId: null,
    editingChannelId: null,
    editingHashtagId: null,
  }

  const fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    connected: false,
    needsReconnect: false,
    folderName: "",
  }

  let toastTimer = null

  /* ---------- Utilities ---------- */

  function pad2(num) {
    return String(num).padStart(2, "0")
  }

  function formatDateOffset(dayOffset) {
    const d = new Date()
    d.setDate(d.getDate() + dayOffset)
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function nowIso() {
    return new Date().toISOString()
  }

  function formatUpdatedAt(isoStr) {
    if (!isoStr) return "-"
    const d = new Date(isoStr)
    if (Number.isNaN(d.getTime())) return "-"
    return `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())} ${pad2(
      d.getHours(),
    )}:${pad2(d.getMinutes())}`
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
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
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 2800)
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        // Fallback below
      }
    }
    const ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try {
      ok = document.execCommand("copy")
    } catch {
      ok = false
    }
    document.body.removeChild(ta)
    return ok
  }

  function createSeedData() {
    const now = nowIso()
    const channels = [
      {
        id: "ch_x",
        name: "X",
        accountId: "@ai_work_lab",
        charLimit: 140,
      },
      {
        id: "ch_ig",
        name: "Instagram",
        accountId: "@ai_work_lab.official",
        charLimit: 2200,
      },
      {
        id: "ch_threads",
        name: "Threads",
        accountId: "@ai_work_lab",
        charLimit: 500,
      },
      {
        id: "ch_linkedin",
        name: "LinkedIn",
        accountId: "AI Work Lab Japan",
        charLimit: 3000,
      },
    ]

    const hashtagSets = [
      {
        id: "hs_1",
        name: "AI活用・業務効率化",
        tags: "#AI活用 #業務効率化 #個人開発 #DX推進 #時短術",
      },
      {
        id: "hs_2",
        name: "新機能・リリース告知",
        tags: "#新機能 #リリース情報 #Webアプリ #無料ツール #アップデート",
      },
      {
        id: "hs_3",
        name: "SNS運用・ノウハウ共有",
        tags: "#SNS運用 #コンテンツ企画 #マーケティング #広報担当 #情報発信",
      },
    ]

    const posts = [
      {
        id: "post_001",
        title: "朝の業務効率化Tips（SNS下書きの一元化）",
        channelId: "ch_x",
        scheduledDate: formatDateOffset(0),
        scheduledTime: "08:30",
        status: "予約待ち",
        body: "SNS運用の最大のボトルネックは「投稿直前にネタを考えること」。\n週1回30分だけまとめて下書きをストックしておくと、毎日の発信が驚くほどラクになります。",
        hashtags: "#SNS運用 #業務効率化 #時短術",
        updatedAt: now,
      },
      {
        id: "post_002",
        title: "カルーセル投稿：Buffer代替ツールの選び方5選",
        channelId: "ch_ig",
        scheduledDate: formatDateOffset(1),
        scheduledTime: "19:00",
        status: "予約待ち",
        body: "【保存版】月額コストを抑えてマルチチャネル発信を続けるコツ\n\n1. まずは下書きとカレンダー管理を一本化する\n2. 媒体ごとの文字数上限を自動チェックする\n3. 定番ハッシュタグはセット登録してコピペ時間を削る\n4. 定期バックアップ（CSV/JSON）で資産を守る\n5. 自動投稿が必要になったら公式APIやGASを後から足す\n\nまずは小さく始めて継続できる仕組みを作りましょう！",
        hashtags: "#SNS運用 #コンテンツ企画 #マーケティング #業務効率化",
        updatedAt: now,
      },
      {
        id: "post_003",
        title: "個人開発の裏話・フォロワーへの問いかけ",
        channelId: "ch_threads",
        scheduledDate: formatDateOffset(2),
        scheduledTime: "12:15",
        status: "下書き",
        body: "複数SNSを運用していると「Xは140字に収めたけどThreadsやInstagramには少し詳しく書きたい」ってよくありますよね。\nみなさんは投稿案の管理、メモ帳派ですか？スプレッドシート派ですか？",
        hashtags: "#SNS運用 #個人開発 #情報発信",
        updatedAt: now,
      },
      {
        id: "post_004",
        title: "BtoB向け：社内SaaS見直し＆自作ツール導入レポート",
        channelId: "ch_linkedin",
        scheduledDate: formatDateOffset(3),
        scheduledTime: "09:00",
        status: "予約待ち",
        body: "小規模チームの広報・マーケティング運用では、高機能なSNS管理SaaSの機能を2割しか使えていないケースが少なくありません。\n\n今回、下書き管理・予約スケジュール整理・チャネル別文字数チェックに特化したブラウザ完結ボードを内製したところ、毎月の固定費を削減しつつチーム内のレビュー速度が向上しました。\n\n自動配信が必要なチャネルだけ公式APIやGASで段階的に連携する設計が、現場では最も運用しやすいと感じています。",
        hashtags: "#AI活用 #DX推進 #業務効率化 #広報担当",
        updatedAt: now,
      },
      {
        id: "post_005",
        title: "無料体験版リリース告知（X固定ポスト用）",
        channelId: "ch_x",
        scheduledDate: formatDateOffset(-1),
        scheduledTime: "18:00",
        status: "投稿済",
        body: "ブラウザ内完結で使える「SNS予約投稿カレンダー＆下書きボード」の無料体験版を公開しました！\nアカウント登録不要・CSV/JSON出力対応で、複数SNSの投稿ストックをすぐ整理できます。",
        hashtags: "#新機能 #無料ツール #Webアプリ",
        updatedAt: now,
      },
      {
        id: "post_006",
        title: "週末の振り返り＆来週の配信テーマ予告",
        channelId: "ch_ig",
        scheduledDate: formatDateOffset(5),
        scheduledTime: "20:00",
        status: "下書き",
        body: "今週もお疲れさまでした！\n来週は「AIで1週間分のSNS下書きを15分で作るプロンプト設計」と「GASを使った自動投稿連携の始め方」を順番にシェア予定です。\n気になるテーマがあればコメントで教えてください。",
        hashtags: "#AI活用 #SNS運用 #コンテンツ企画",
        updatedAt: now,
      },
    ]

    return { posts, channels, hashtagSets }
  }

  /* ---------- IndexedDB for File System Access API ---------- */

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = window.indexedDB.open(FS_DB_NAME, 1)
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

  async function saveDirHandle(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IndexedDB persistence errors
    }
  }

  async function loadDirHandle() {
    try {
      const db = await openHandleDb()
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearDirHandle() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore
    }
  }

  async function writeStateToFolder() {
    if (!fsState.connected || !fsState.dirHandle) return
    try {
      const fileHandle = await fsState.dirHandle.getFileHandle(FS_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      const payload = JSON.stringify(
        {
          version: 1,
          savedAt: nowIso(),
          ...state,
        },
        null,
        2,
      )
      await writable.write(payload)
      await writable.close()
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
      renderStorageBar()
      showToast("フォルダへの書き込み権限が切れたため、ブラウザ内保存に切り替えました")
    }
  }

  async function initFolderHandle() {
    if (!fsState.supported) {
      renderStorageBar()
      return
    }
    const handle = await loadDirHandle()
    if (!handle) {
      renderStorageBar()
      return
    }
    fsState.dirHandle = handle
    fsState.folderName = handle.name || "選択済みフォルダ"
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

  async function connectFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはフォルダ自動保存に非対応のため、ブラウザ内保存を使用します")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsState.dirHandle = handle
      fsState.folderName = handle.name || "選択済みフォルダ"
      fsState.connected = true
      fsState.needsReconnect = false
      await saveDirHandle(handle)
      await writeStateToFolder()
      renderStorageBar()
      showToast(`フォルダ「${fsState.folderName}」へ自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました")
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
        await writeStateToFolder()
        renderStorageBar()
        showToast(`フォルダ「${fsState.folderName}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください")
    }
  }

  async function disconnectFolder() {
    fsState.dirHandle = null
    fsState.connected = false
    fsState.needsReconnect = false
    fsState.folderName = ""
    await clearDirHandle()
    renderStorageBar()
    showToast("フォルダ連携を解除し、ブラウザ内保存へ戻しました")
  }

  /* ---------- Storage ---------- */

  function sanitizeState(raw) {
    const channels = Array.isArray(raw?.channels)
      ? raw.channels
          .filter((c) => c && typeof c === "object")
          .map((c) => ({
            id: String(c.id || generateId("ch")),
            name: String(c.name || "未設定チャネル").trim(),
            accountId: String(c.accountId || "").trim(),
            charLimit: Math.max(1, Number.parseInt(c.charLimit, 10) || 140),
          }))
      : []

    const hashtagSets = Array.isArray(raw?.hashtagSets)
      ? raw.hashtagSets
          .filter((h) => h && typeof h === "object")
          .map((h) => ({
            id: String(h.id || generateId("hs")),
            name: String(h.name || "無題セット").trim(),
            tags: String(h.tags || "").trim(),
          }))
      : []

    const posts = Array.isArray(raw?.posts)
      ? raw.posts
          .filter((p) => p && typeof p === "object")
          .map((p) => ({
            id: String(p.id || generateId("post")),
            title: String(p.title || "無題の投稿").trim(),
            channelId: String(p.channelId || ""),
            scheduledDate: String(p.scheduledDate || formatDateOffset(0)),
            scheduledTime: String(p.scheduledTime || "09:00"),
            status: VALID_STATUSES.includes(p.status) ? p.status : "下書き",
            body: String(p.body || ""),
            hashtags: String(p.hashtags || "").trim(),
            updatedAt: String(p.updatedAt || nowIso()),
          }))
      : []

    return { posts, channels, hashtagSets }
  }

  function loadState() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved !== null) {
        const parsed = JSON.parse(saved)
        state = sanitizeState(parsed)
        return
      }
    } catch {
      // Fall back to seed data
    }
    state = createSeedData()
    saveStateLocalOnly()
  }

  function saveStateLocalOnly() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザの保存領域がいっぱいです。JSONバックアップをご利用ください")
    }
  }

  function persistState() {
    saveStateLocalOnly()
    if (fsState.connected && fsState.dirHandle) {
      writeStateToFolder()
    }
  }

  /* ---------- Lookup Helpers ---------- */

  function getChannelById(channelId) {
    return state.channels.find((c) => c.id === channelId) || null
  }

  function isOverduePost(post) {
    if (post.status !== "予約待ち" || !post.scheduledDate) return false
    const dt = new Date(`${post.scheduledDate}T${post.scheduledTime || "23:59"}`)
    if (Number.isNaN(dt.getTime())) return false
    return dt.getTime() < Date.now()
  }

  function getPostScheduleKey(post) {
    return `${post.scheduledDate || "9999-99-99"} ${post.scheduledTime || "99:99"}`
  }

  function getStatusClass(status) {
    if (status === "予約待ち") return "scheduled"
    if (status === "投稿済") return "published"
    return "draft"
  }

  /* ---------- Rendering ---------- */

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const barConnectBtn = document.getElementById("bar-connect-folder-btn")
    const barReconnectBtn = document.getElementById("bar-reconnect-folder-btn")

    const dataConnectBtn = document.getElementById("data-connect-folder-btn")
    const dataReconnectBtn = document.getElementById("data-reconnect-folder-btn")
    const dataDisconnectBtn = document.getElementById("data-disconnect-folder-btn")
    const fsDetailText = document.getElementById("fs-detail-text")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!fsState.supported) {
      statusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（このブラウザはフォルダ直接保存に非対応）"
      barConnectBtn.classList.add("hidden")
      barReconnectBtn.classList.add("hidden")
      dataConnectBtn.disabled = true
      dataReconnectBtn.classList.add("hidden")
      dataDisconnectBtn.classList.add("hidden")
      fsDetailText.textContent =
        "現在ご利用のブラウザは File System Access API に対応していないため、自動的にブラウザ内（localStorage）へ保存されます。長期保管には下のJSONバックアップ／CSVエクスポートをご利用ください。"
      return
    }

    dataConnectBtn.disabled = false

    if (fsState.connected) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：フォルダ「${fsState.folderName}」(${FS_FILENAME}) に自動保存中`
      barConnectBtn.textContent = "保存先フォルダを変更"
      barConnectBtn.classList.remove("hidden")
      barReconnectBtn.classList.add("hidden")

      dataConnectBtn.textContent = "保存先フォルダを変更"
      dataReconnectBtn.classList.add("hidden")
      dataDisconnectBtn.classList.remove("hidden")
      fsDetailText.textContent = `フォルダ「${fsState.folderName}」内の ${FS_FILENAME} へ変更のたびに自動保存されます（ブラウザ内localStorageにも同時保存）。`
    } else if (fsState.needsReconnect) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `保存先：フォルダ「${fsState.folderName}」への再接続が必要です（現在はブラウザ内保存中）`
      barConnectBtn.classList.add("hidden")
      barReconnectBtn.classList.remove("hidden")

      dataConnectBtn.textContent = "別のフォルダを選択"
      dataReconnectBtn.classList.remove("hidden")
      dataDisconnectBtn.classList.remove("hidden")
      fsDetailText.textContent = `前回連携したフォルダ「${fsState.folderName}」への書き込み権限を再許可すると、フォルダ自動保存が再開されます。`
    } else {
      statusText.textContent = "保存先：ブラウザ内（localStorage）に自動保存中"
      barConnectBtn.textContent = "フォルダ自動保存を設定"
      barConnectBtn.classList.remove("hidden")
      barReconnectBtn.classList.add("hidden")

      dataConnectBtn.textContent = "保存先フォルダを選択"
      dataReconnectBtn.classList.add("hidden")
      dataDisconnectBtn.classList.add("hidden")
      fsDetailText.textContent = `PC版Chrome / Edge等では、手元のフォルダを選択すると変更のたびに ${FS_FILENAME} へ自動保存されます。未設定時はブラウザ内（localStorage）に自動保存されます。`
    }
  }

  function renderTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === ui.activeTab
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== ui.activeTab)
    })
  }

  function switchTab(tabName) {
    ui.activeTab = tabName
    renderTabs()
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function renderKpis() {
    const total = state.posts.length
    const scheduled = state.posts.filter((p) => p.status === "予約待ち").length
    const published = state.posts.filter((p) => p.status === "投稿済").length
    const channelCount = state.channels.length

    document.getElementById("kpi-total").textContent = `${total} 件`
    document.getElementById("kpi-scheduled").textContent = `${scheduled} 件`
    document.getElementById("kpi-published").textContent = `${published} 件`
    document.getElementById("kpi-channels").textContent = `${channelCount} チャネル`
  }

  function renderFilterOptions() {
    const channelSelect = document.getElementById("filter-channel")
    if (ui.channelId !== "all" && !getChannelById(ui.channelId)) {
      ui.channelId = "all"
    }
    channelSelect.innerHTML = [
      `<option value="all">すべてのチャネル</option>`,
      ...state.channels.map(
        (c) =>
          `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(
            c.accountId,
          )})</option>`,
      ),
    ].join("")
    channelSelect.value = ui.channelId

    document.getElementById("filter-status").value = ui.status
    document.getElementById("filter-sort").value = ui.sort
    document.getElementById("filter-search").value = ui.search

    const counts = {
      all: state.posts.length,
      下書き: state.posts.filter((p) => p.status === "下書き").length,
      予約待ち: state.posts.filter((p) => p.status === "予約待ち").length,
      投稿済: state.posts.filter((p) => p.status === "投稿済").length,
    }

    const chips = [
      { value: "all", label: "すべて", color: "#0f766e" },
      { value: "下書き", label: "下書き", color: "#64748b" },
      { value: "予約待ち", label: "予約待ち", color: "#0f766e" },
      { value: "投稿済", label: "投稿済", color: "#15803d" },
    ]

    const chipsEl = document.getElementById("status-chips")
    chipsEl.innerHTML = chips
      .map(
        (chip) => `
          <button
            type="button"
            class="chip-btn ${ui.status === chip.value ? "active" : ""}"
            data-chip-status="${escapeHtml(chip.value)}"
          >
            <span class="chip-dot" style="background:${chip.color}"></span>
            <span>${escapeHtml(chip.label)} (${counts[chip.value]})</span>
          </button>
        `,
      )
      .join("")
  }

  function getFilteredPosts() {
    const keyword = ui.search.trim().toLowerCase()
    const filtered = state.posts.filter((post) => {
      if (ui.channelId !== "all" && post.channelId !== ui.channelId) return false
      if (ui.status !== "all" && post.status !== ui.status) return false
      if (keyword) {
        const ch = getChannelById(post.channelId)
        const haystack = [
          post.title,
          post.body,
          post.hashtags,
          post.status,
          ch ? ch.name : "",
          ch ? ch.accountId : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(keyword)) return false
      }
      return true
    })

    filtered.sort((a, b) => {
      if (ui.sort === "schedule_asc") {
        return getPostScheduleKey(a).localeCompare(getPostScheduleKey(b))
      }
      if (ui.sort === "schedule_desc") {
        return getPostScheduleKey(b).localeCompare(getPostScheduleKey(a))
      }
      return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
    })

    return filtered
  }

  function renderPostList() {
    const container = document.getElementById("post-list")
    const posts = getFilteredPosts()

    if (state.posts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>投稿ストックが0件です。新規投稿を作成するか、データ管理タブからサンプルデータを投入できます。</p>
          <div class="btn-row" style="justify-content:center">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new-post">
              ＋ 新規投稿を作成
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-empty-action="open-data">
              データ管理タブを開く
            </button>
          </div>
        </div>
      `
      return
    }

    if (posts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>現在の絞り込み条件に一致する投稿がありません。</p>
          <button type="button" class="btn btn-sm" data-empty-action="reset-filter">
            絞り込み条件を解除
          </button>
        </div>
      `
      return
    }

    container.innerHTML = posts
      .map((post) => {
        const ch = getChannelById(post.channelId)
        const channelLabel = ch ? `${ch.name} (${ch.accountId})` : "未設定チャネル"
        const bodyLen = post.body.length
        const limit = ch ? ch.charLimit : null
        const isOver = limit !== null && bodyLen > limit
        const statusCls = getStatusClass(post.status)
        const overdue = isOverduePost(post)

        const limitBadgeText =
          limit !== null ? `${bodyLen} / ${limit}字${isOver ? "（上限超過）" : ""}` : `${bodyLen}字`

        return `
          <article class="record-card status-${statusCls}" data-post-card="${escapeHtml(post.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(post.id)}</div>
                <h3 class="record-title">${escapeHtml(post.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-channel">${escapeHtml(channelLabel)}</span>
                <span class="badge badge-status-${statusCls}">${escapeHtml(post.status)}</span>
                <span class="badge ${isOver ? "badge-limit-over" : "badge-limit-ok"}">
                  ${escapeHtml(limitBadgeText)}
                </span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">投稿予定日時</span>
                <span class="meta-value ${overdue ? "is-overdue" : ""}">
                  ${escapeHtml(post.scheduledDate || "-")} ${escapeHtml(post.scheduledTime || "")}
                  ${overdue ? "（予定超過）" : ""}
                </span>
              </div>
              <div class="meta-item">
                <span class="meta-label">対象チャネル</span>
                <span class="meta-value">${escapeHtml(ch ? ch.name : "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">最終更新</span>
                <span class="meta-value">${escapeHtml(formatUpdatedAt(post.updatedAt))}</span>
              </div>
            </div>

            <div class="record-body">${escapeHtml(post.body)}</div>
            ${
              post.hashtags ? `<div class="record-hashtags">${escapeHtml(post.hashtags)}</div>` : ""
            }

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="field-hint" for="quick-status-${escapeHtml(post.id)}">ステータス変更:</label>
                <select
                  class="quick-status-select"
                  id="quick-status-${escapeHtml(post.id)}"
                  data-quick-status="${escapeHtml(post.id)}"
                  aria-label="ステータスをすぐ変更"
                >
                  ${VALID_STATUSES.map(
                    (st) =>
                      `<option value="${st}" ${post.status === st ? "selected" : ""}>${st}</option>`,
                  ).join("")}
                </select>
              </div>

              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-post-copy="${escapeHtml(post.id)}"
                >
                  本文コピー
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  data-post-edit="${escapeHtml(post.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-post-delete="${escapeHtml(post.id)}"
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

  function renderPostFormSelectors() {
    const channelSelect = document.getElementById("post-channel")
    const prevValue = channelSelect.value

    if (state.channels.length === 0) {
      channelSelect.innerHTML = `<option value="">チャネル未登録（設定タブで追加してください）</option>`
      channelSelect.value = ""
    } else {
      channelSelect.innerHTML = state.channels
        .map(
          (c) =>
            `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(
              c.accountId,
            )} / 上限${c.charLimit}字)</option>`,
        )
        .join("")

      if (prevValue && getChannelById(prevValue)) {
        channelSelect.value = prevValue
      } else {
        channelSelect.value = state.channels[0].id
      }
    }

    const presetSelect = document.getElementById("post-hashtag-preset")
    const prevPreset = presetSelect.value
    presetSelect.innerHTML = [
      `<option value="">定番ハッシュタグセットから挿入...</option>`,
      ...state.hashtagSets.map(
        (h) => `<option value="${escapeHtml(h.id)}">${escapeHtml(h.name)}</option>`,
      ),
    ].join("")
    if (prevPreset && state.hashtagSets.some((h) => h.id === prevPreset)) {
      presetSelect.value = prevPreset
    }

    updatePostCharCounter()
  }

  function updatePostCharCounter() {
    const channelId = document.getElementById("post-channel").value
    const ch = getChannelById(channelId)
    const body = document.getElementById("post-body").value
    const hashtags = document.getElementById("post-hashtags").value.trim()

    const bodyLen = body.length
    const combinedLen = hashtags ? bodyLen + 2 + hashtags.length : bodyLen

    const counterEl = document.getElementById("post-char-counter")
    const totalEl = document.getElementById("post-total-counter")
    const hintEl = document.getElementById("post-channel-hint")

    counterEl.classList.remove("is-warning", "is-over")

    if (ch) {
      const limit = ch.charLimit
      const remaining = limit - bodyLen
      counterEl.textContent = `${bodyLen} / ${limit} 文字（残り ${remaining}）`
      if (bodyLen > limit) {
        counterEl.classList.add("is-over")
      } else if (bodyLen >= Math.floor(limit * 0.85)) {
        counterEl.classList.add("is-warning")
      }
      hintEl.textContent = `選択中：${ch.name} (${ch.accountId})｜目安上限 ${limit} 文字`
    } else {
      counterEl.textContent = `${bodyLen} 文字`
      hintEl.textContent =
        "チャネル設定タブで運用チャネルを追加すると文字数上限をチェックできます。"
    }

    totalEl.textContent = `本文＋ハッシュタグ合計：${combinedLen} 文字`
  }

  function resetPostForm() {
    ui.editingPostId = null
    document.getElementById("post-id").value = ""
    document.getElementById("post-title").value = ""
    if (state.channels.length > 0) {
      document.getElementById("post-channel").value = state.channels[0].id
    } else {
      document.getElementById("post-channel").value = ""
    }
    document.getElementById("post-status").value = "予約待ち"
    document.getElementById("post-date").value = formatDateOffset(0)
    document.getElementById("post-time").value = "09:00"
    document.getElementById("post-body").value = ""
    document.getElementById("post-hashtags").value = ""
    document.getElementById("post-hashtag-preset").value = ""

    document.getElementById("post-form-heading").textContent = "新規SNS投稿を作成"
    document.getElementById("post-submit-btn").textContent = "投稿を保存"
    document.getElementById("post-edit-banner").classList.add("hidden")

    updatePostCharCounter()
  }

  function startEditPost(postId) {
    const post = state.posts.find((p) => p.id === postId)
    if (!post) return

    ui.editingPostId = post.id
    renderPostFormSelectors()

    document.getElementById("post-id").value = post.id
    document.getElementById("post-title").value = post.title
    if (getChannelById(post.channelId)) {
      document.getElementById("post-channel").value = post.channelId
    } else if (state.channels.length > 0) {
      document.getElementById("post-channel").value = state.channels[0].id
    }
    document.getElementById("post-status").value = post.status
    document.getElementById("post-date").value = post.scheduledDate || formatDateOffset(0)
    document.getElementById("post-time").value = post.scheduledTime || "09:00"
    document.getElementById("post-body").value = post.body
    document.getElementById("post-hashtags").value = post.hashtags || ""

    document.getElementById("post-form-heading").textContent = "SNS投稿を編集"
    document.getElementById("post-submit-btn").textContent = "変更を更新"
    document.getElementById("post-edit-banner-text").textContent =
      `編集中：${post.title} (${post.id})`
    document.getElementById("post-edit-banner").classList.remove("hidden")

    updatePostCharCounter()
    switchTab("form")
  }

  function renderMasterLists() {
    const chContainer = document.getElementById("channel-master-list")
    if (state.channels.length === 0) {
      chContainer.innerHTML = `
        <div class="empty-state" style="padding:20px 12px">
          <p style="margin:0">運用チャネルが0件です。下のフォームから追加してください。</p>
        </div>
      `
    } else {
      chContainer.innerHTML = state.channels
        .map(
          (c) => `
            <div class="master-item">
              <div class="master-info">
                <span class="master-name">${escapeHtml(c.name)}</span>
                <span class="master-desc">
                  ID: ${escapeHtml(c.accountId)} ｜ 文字数上限: ${escapeHtml(c.charLimit)}文字
                </span>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-channel-edit="${escapeHtml(c.id)}">
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-channel-delete="${escapeHtml(c.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          `,
        )
        .join("")
    }

    const hsContainer = document.getElementById("hashtag-master-list")
    if (state.hashtagSets.length === 0) {
      hsContainer.innerHTML = `
        <div class="empty-state" style="padding:20px 12px">
          <p style="margin:0">定番ハッシュタグセットが0件です。下のフォームから追加してください。</p>
        </div>
      `
    } else {
      hsContainer.innerHTML = state.hashtagSets
        .map(
          (h) => `
            <div class="master-item">
              <div class="master-info">
                <span class="master-name">${escapeHtml(h.name)}</span>
                <span class="master-desc">${escapeHtml(h.tags)}</span>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-hashtag-copy="${escapeHtml(h.id)}"
                >
                  コピー
                </button>
                <button type="button" class="btn btn-sm" data-hashtag-edit="${escapeHtml(h.id)}">
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-hashtag-delete="${escapeHtml(h.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          `,
        )
        .join("")
    }
  }

  function resetChannelForm() {
    ui.editingChannelId = null
    document.getElementById("channel-id").value = ""
    document.getElementById("channel-name").value = ""
    document.getElementById("channel-account-id").value = ""
    document.getElementById("channel-limit").value = ""
    document.getElementById("channel-submit-btn").textContent = "チャネルを追加"
    document.getElementById("channel-edit-banner").classList.add("hidden")
  }

  function startEditChannel(channelId) {
    const ch = getChannelById(channelId)
    if (!ch) return
    ui.editingChannelId = ch.id
    document.getElementById("channel-id").value = ch.id
    document.getElementById("channel-name").value = ch.name
    document.getElementById("channel-account-id").value = ch.accountId
    document.getElementById("channel-limit").value = String(ch.charLimit)
    document.getElementById("channel-submit-btn").textContent = "チャネルを更新"
    document.getElementById("channel-edit-banner-text").textContent = `編集中：${ch.name}`
    document.getElementById("channel-edit-banner").classList.remove("hidden")
  }

  function resetHashtagForm() {
    ui.editingHashtagId = null
    document.getElementById("hashtag-id").value = ""
    document.getElementById("hashtag-name").value = ""
    document.getElementById("hashtag-tags").value = ""
    document.getElementById("hashtag-submit-btn").textContent = "ハッシュタグセットを追加"
    document.getElementById("hashtag-edit-banner").classList.add("hidden")
  }

  function startEditHashtag(hashtagId) {
    const hs = state.hashtagSets.find((h) => h.id === hashtagId)
    if (!hs) return
    ui.editingHashtagId = hs.id
    document.getElementById("hashtag-id").value = hs.id
    document.getElementById("hashtag-name").value = hs.name
    document.getElementById("hashtag-tags").value = hs.tags
    document.getElementById("hashtag-submit-btn").textContent = "ハッシュタグセットを更新"
    document.getElementById("hashtag-edit-banner-text").textContent = `編集中：${hs.name}`
    document.getElementById("hashtag-edit-banner").classList.remove("hidden")
  }

  function renderAll() {
    renderTabs()
    renderKpis()
    renderFilterOptions()
    renderPostList()
    renderPostFormSelectors()
    renderMasterLists()
    renderStorageBar()
  }

  /* ---------- Actions ---------- */

  function handlePostSubmit(event) {
    event.preventDefault()

    const title = document.getElementById("post-title").value.trim()
    const channelId = document.getElementById("post-channel").value
    const status = document.getElementById("post-status").value
    const scheduledDate = document.getElementById("post-date").value
    const scheduledTime = document.getElementById("post-time").value
    const body = document.getElementById("post-body").value.trim()
    const hashtags = document.getElementById("post-hashtags").value.trim()

    if (!title) {
      showToast("タイトル / 管理メモを入力してください")
      document.getElementById("post-title").focus()
      return
    }
    if (!channelId || !getChannelById(channelId)) {
      showToast("対象チャネルを選択してください（未登録の場合は設定タブで追加）")
      document.getElementById("post-channel").focus()
      return
    }
    if (!scheduledDate || !scheduledTime) {
      showToast("投稿予定日と投稿時刻を入力してください")
      return
    }
    if (!body) {
      showToast("投稿本文を入力してください")
      document.getElementById("post-body").focus()
      return
    }

    const now = nowIso()
    if (ui.editingPostId) {
      const idx = state.posts.findIndex((p) => p.id === ui.editingPostId)
      if (idx >= 0) {
        state.posts[idx] = {
          ...state.posts[idx],
          title,
          channelId,
          status: VALID_STATUSES.includes(status) ? status : "下書き",
          scheduledDate,
          scheduledTime,
          body,
          hashtags,
          updatedAt: now,
        }
        persistState()
        resetPostForm()
        renderAll()
        switchTab("list")
        showToast("投稿を更新しました")
        return
      }
    }

    state.posts.unshift({
      id: generateId("post"),
      title,
      channelId,
      status: VALID_STATUSES.includes(status) ? status : "下書き",
      scheduledDate,
      scheduledTime,
      body,
      hashtags,
      updatedAt: now,
    })
    persistState()
    resetPostForm()
    renderAll()
    switchTab("list")
    showToast("新しい投稿を保存しました")
  }

  function handleChannelSubmit(event) {
    event.preventDefault()

    const name = document.getElementById("channel-name").value.trim()
    const accountId = document.getElementById("channel-account-id").value.trim()
    const charLimit = Number.parseInt(document.getElementById("channel-limit").value, 10)

    if (!name) {
      showToast("チャネル名を入力してください")
      document.getElementById("channel-name").focus()
      return
    }
    if (!accountId) {
      showToast("アカウントID / ページ名を入力してください")
      document.getElementById("channel-account-id").focus()
      return
    }
    if (!Number.isFinite(charLimit) || charLimit < 1) {
      showToast("文字数上限は1以上の数値で入力してください")
      document.getElementById("channel-limit").focus()
      return
    }

    if (ui.editingChannelId) {
      const idx = state.channels.findIndex((c) => c.id === ui.editingChannelId)
      if (idx >= 0) {
        state.channels[idx] = {
          ...state.channels[idx],
          name,
          accountId,
          charLimit,
        }
        persistState()
        resetChannelForm()
        renderAll()
        showToast(`チャネル「${name}」を更新しました`)
        return
      }
    }

    state.channels.push({
      id: generateId("ch"),
      name,
      accountId,
      charLimit,
    })
    persistState()
    resetChannelForm()
    renderAll()
    showToast(`チャネル「${name}」を追加しました`)
  }

  function handleHashtagSubmit(event) {
    event.preventDefault()

    const name = document.getElementById("hashtag-name").value.trim()
    const tags = document.getElementById("hashtag-tags").value.trim()

    if (!name) {
      showToast("セット名を入力してください")
      document.getElementById("hashtag-name").focus()
      return
    }
    if (!tags) {
      showToast("タグ一覧を入力してください")
      document.getElementById("hashtag-tags").focus()
      return
    }

    if (ui.editingHashtagId) {
      const idx = state.hashtagSets.findIndex((h) => h.id === ui.editingHashtagId)
      if (idx >= 0) {
        state.hashtagSets[idx] = {
          ...state.hashtagSets[idx],
          name,
          tags,
        }
        persistState()
        resetHashtagForm()
        renderAll()
        showToast(`ハッシュタグセット「${name}」を更新しました`)
        return
      }
    }

    state.hashtagSets.push({
      id: generateId("hs"),
      name,
      tags,
    })
    persistState()
    resetHashtagForm()
    renderAll()
    showToast(`ハッシュタグセット「${name}」を追加しました`)
  }

  /* ---------- Export / Import / Reset ---------- */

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

  function csvCell(val) {
    const s = String(val ?? "")
    return `"${s.replace(/"/g, '""')}"`
  }

  function exportCsv() {
    const header = [
      "ID",
      "タイトル・メモ",
      "対象チャネル",
      "アカウントID",
      "投稿予定日",
      "投稿時刻",
      "ステータス",
      "本文",
      "ハッシュタグ",
      "本文文字数",
      "更新日時",
    ]
    const rows = state.posts.map((post) => {
      const ch = getChannelById(post.channelId)
      return [
        post.id,
        post.title,
        ch ? ch.name : "未設定",
        ch ? ch.accountId : "",
        post.scheduledDate,
        post.scheduledTime,
        post.status,
        post.body,
        post.hashtags,
        post.body.length,
        formatUpdatedAt(post.updatedAt),
      ]
        .map(csvCell)
        .join(",")
    })

    const csv = `\uFEFF${[header.map(csvCell).join(","), ...rows].join("\r\n")}`
    const stamp = formatDateOffset(0).replace(/-/g, "")
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `sns-posts-${stamp}.csv`)
    showToast(`CSVを書き出しました（${state.posts.length}件）`)
  }

  function exportJson() {
    const payload = JSON.stringify(
      {
        version: 1,
        exportedAt: nowIso(),
        ...state,
      },
      null,
      2,
    )
    const stamp = formatDateOffset(0).replace(/-/g, "")
    downloadBlob(
      new Blob([payload], { type: "application/json;charset=utf-8;" }),
      `buffer-daitai-backup-${stamp}.json`,
    )
    showToast("JSONバックアップをダウンロードしました")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !Array.isArray(parsed.posts) ||
        !Array.isArray(parsed.channels) ||
        !Array.isArray(parsed.hashtagSets)
      ) {
        showToast("JSONの形式が正しくありません（posts / channels / hashtagSets が必要です）")
        return
      }

      const ok = window.confirm(
        `JSONバックアップから復元します（投稿 ${parsed.posts.length}件・チャネル ${parsed.channels.length}件・タグセット ${parsed.hashtagSets.length}件）。現在のデータは上書きされます。よろしいですか？`,
      )
      if (!ok) return

      state = sanitizeState(parsed)
      ui.search = ""
      ui.channelId = "all"
      ui.status = "all"
      resetPostForm()
      resetChannelForm()
      resetHashtagForm()
      persistState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    }
  }

  function reseedSampleData() {
    const ok = window.confirm(
      "サンプルデータ（6投稿・4チャネル・3ハッシュタグセット）を再投入します。現在のデータは上書きされます。よろしいですか？",
    )
    if (!ok) return

    state = createSeedData()
    ui.search = ""
    ui.channelId = "all"
    ui.status = "all"
    resetPostForm()
    resetChannelForm()
    resetHashtagForm()
    persistState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  function resetAllData() {
    const ok = window.confirm(
      "すべての投稿ストック・運用チャネル・ハッシュタグセットを0件に初期化します。元に戻せません。よろしいですか？",
    )
    if (!ok) return

    state = { posts: [], channels: [], hashtagSets: [] }
    ui.search = ""
    ui.channelId = "all"
    ui.status = "all"
    resetPostForm()
    resetChannelForm()
    resetHashtagForm()
    persistState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  /* ---------- Event Binding ---------- */

  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header new post
    document.getElementById("header-new-post-btn").addEventListener("click", () => {
      resetPostForm()
      switchTab("form")
      document.getElementById("post-title").focus()
    })

    // Storage bar & Data tab folder controls
    document.getElementById("bar-connect-folder-btn").addEventListener("click", connectFolder)
    document.getElementById("bar-reconnect-folder-btn").addEventListener("click", reconnectFolder)
    document.getElementById("data-connect-folder-btn").addEventListener("click", connectFolder)
    document.getElementById("data-reconnect-folder-btn").addEventListener("click", reconnectFolder)
    document
      .getElementById("data-disconnect-folder-btn")
      .addEventListener("click", disconnectFolder)

    // Filters
    document.getElementById("filter-search").addEventListener("input", (e) => {
      ui.search = e.target.value
      renderPostList()
    })
    document.getElementById("filter-channel").addEventListener("change", (e) => {
      ui.channelId = e.target.value
      renderPostList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      ui.status = e.target.value
      renderFilterOptions()
      renderPostList()
    })
    document.getElementById("filter-sort").addEventListener("change", (e) => {
      ui.sort = e.target.value
      renderPostList()
    })
    document.getElementById("filter-reset-btn").addEventListener("click", () => {
      ui.search = ""
      ui.channelId = "all"
      ui.status = "all"
      ui.sort = "schedule_asc"
      renderFilterOptions()
      renderPostList()
    })

    // Status chips
    document.getElementById("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      ui.status = btn.dataset.chipStatus
      renderFilterOptions()
      renderPostList()
    })

    // Post list actions (delegated)
    const postListEl = document.getElementById("post-list")
    postListEl.addEventListener("change", (e) => {
      const select = e.target.closest("[data-quick-status]")
      if (!select) return
      const postId = select.dataset.quickStatus
      const nextStatus = select.value
      if (!VALID_STATUSES.includes(nextStatus)) return
      const post = state.posts.find((p) => p.id === postId)
      if (!post) return
      post.status = nextStatus
      post.updatedAt = nowIso()
      persistState()
      renderKpis()
      renderFilterOptions()
      renderPostList()
      showToast(`ステータスを「${nextStatus}」に変更しました`)
    })

    postListEl.addEventListener("click", async (e) => {
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const action = emptyBtn.dataset.emptyAction
        if (action === "new-post") {
          resetPostForm()
          switchTab("form")
        } else if (action === "open-data") {
          switchTab("data")
        } else if (action === "reset-filter") {
          ui.search = ""
          ui.channelId = "all"
          ui.status = "all"
          renderFilterOptions()
          renderPostList()
        }
        return
      }

      const copyBtn = e.target.closest("[data-post-copy]")
      if (copyBtn) {
        const post = state.posts.find((p) => p.id === copyBtn.dataset.postCopy)
        if (!post) return
        const text = post.hashtags ? `${post.body}\n\n${post.hashtags}` : post.body
        const ok = await copyToClipboard(text)
        showToast(ok ? "投稿本文（タグ込み）をコピーしました" : "コピーに失敗しました")
        return
      }

      const editBtn = e.target.closest("[data-post-edit]")
      if (editBtn) {
        startEditPost(editBtn.dataset.postEdit)
        return
      }

      const deleteBtn = e.target.closest("[data-post-delete]")
      if (deleteBtn) {
        const postId = deleteBtn.dataset.postDelete
        const post = state.posts.find((p) => p.id === postId)
        if (!post) return
        const ok = window.confirm(`投稿「${post.title}」を削除してもよろしいですか？`)
        if (!ok) return
        state.posts = state.posts.filter((p) => p.id !== postId)
        if (ui.editingPostId === postId) {
          resetPostForm()
        }
        persistState()
        renderAll()
        showToast("投稿を削除しました")
      }
    })

    // Post form
    document.getElementById("post-form").addEventListener("submit", handlePostSubmit)
    document.getElementById("post-body").addEventListener("input", updatePostCharCounter)
    document.getElementById("post-hashtags").addEventListener("input", updatePostCharCounter)
    document.getElementById("post-channel").addEventListener("change", updatePostCharCounter)
    document.getElementById("post-cancel-edit-btn").addEventListener("click", () => {
      resetPostForm()
      showToast("編集をキャンセルしました")
    })
    document.getElementById("post-reset-btn").addEventListener("click", () => {
      resetPostForm()
      showToast("フォーム入力をクリアしました")
    })
    document.getElementById("insert-hashtag-set-btn").addEventListener("click", () => {
      const presetId = document.getElementById("post-hashtag-preset").value
      if (!presetId) {
        showToast("挿入するハッシュタグセットを選択してください")
        return
      }
      const hs = state.hashtagSets.find((h) => h.id === presetId)
      if (!hs) return
      const input = document.getElementById("post-hashtags")
      const current = input.value.trim()
      input.value = current ? `${current} ${hs.tags}` : hs.tags
      updatePostCharCounter()
      showToast(`「${hs.name}」のタグを挿入しました`)
    })

    // Master: Channels
    document.getElementById("channel-form").addEventListener("submit", handleChannelSubmit)
    document.getElementById("channel-cancel-edit-btn").addEventListener("click", resetChannelForm)
    document.getElementById("channel-name").addEventListener("input", (e) => {
      const limitInput = document.getElementById("channel-limit")
      if (limitInput.value.trim() !== "") return
      const preset = PLATFORM_DEFAULT_LIMITS[e.target.value.trim()]
      if (preset) {
        limitInput.value = String(preset)
      }
    })
    document.getElementById("channel-master-list").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-channel-edit]")
      if (editBtn) {
        startEditChannel(editBtn.dataset.channelEdit)
        return
      }
      const delBtn = e.target.closest("[data-channel-delete]")
      if (delBtn) {
        const channelId = delBtn.dataset.channelDelete
        const ch = getChannelById(channelId)
        if (!ch) return
        const ok = window.confirm(
          `運用チャネル「${ch.name} (${ch.accountId})」を削除してもよろしいですか？`,
        )
        if (!ok) return
        state.channels = state.channels.filter((c) => c.id !== channelId)
        if (ui.editingChannelId === channelId) {
          resetChannelForm()
        }
        if (ui.channelId === channelId) {
          ui.channelId = "all"
        }
        persistState()
        renderAll()
        showToast(`チャネル「${ch.name}」を削除しました`)
      }
    })

    // Master: Hashtag sets
    document.getElementById("hashtag-form").addEventListener("submit", handleHashtagSubmit)
    document.getElementById("hashtag-cancel-edit-btn").addEventListener("click", resetHashtagForm)
    document.getElementById("hashtag-master-list").addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-hashtag-copy]")
      if (copyBtn) {
        const hs = state.hashtagSets.find((h) => h.id === copyBtn.dataset.hashtagCopy)
        if (!hs) return
        const ok = await copyToClipboard(hs.tags)
        showToast(ok ? `「${hs.name}」をコピーしました` : "コピーに失敗しました")
        return
      }
      const editBtn = e.target.closest("[data-hashtag-edit]")
      if (editBtn) {
        startEditHashtag(editBtn.dataset.hashtagEdit)
        return
      }
      const delBtn = e.target.closest("[data-hashtag-delete]")
      if (delBtn) {
        const hsId = delBtn.dataset.hashtagDelete
        const hs = state.hashtagSets.find((h) => h.id === hsId)
        if (!hs) return
        const ok = window.confirm(`ハッシュタグセット「${hs.name}」を削除してもよろしいですか？`)
        if (!ok) return
        state.hashtagSets = state.hashtagSets.filter((h) => h.id !== hsId)
        if (ui.editingHashtagId === hsId) {
          resetHashtagForm()
        }
        persistState()
        renderAll()
        showToast(`ハッシュタグセット「${hs.name}」を削除しました`)
      }
    })

    // Data tab
    document.getElementById("export-csv-btn").addEventListener("click", exportCsv)
    document.getElementById("export-json-btn").addEventListener("click", exportJson)
    document.getElementById("import-json-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      await importJsonFile(file)
      e.target.value = ""
    })
    document.getElementById("reseed-sample-btn").addEventListener("click", reseedSampleData)
    document.getElementById("reset-all-btn").addEventListener("click", resetAllData)
  }

  /* ---------- Init ---------- */

  function init() {
    loadState()
    bindEvents()
    resetPostForm()
    renderAll()
    initFolderHandle()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
