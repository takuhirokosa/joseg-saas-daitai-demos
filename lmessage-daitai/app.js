;(() => {
  "use strict"

  const STORAGE_KEY = "lmessage_daitai_state_v1"
  const DATA_FILENAME = "lmessage-daitai-data.json"
  const IDB_NAME = "lmessage_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_HANDLE_KEY = "workspace_dir"

  const STATUS_LIST = ["新規", "ステップ配信中", "個別相談", "成約", "停止"]

  const STATUS_META = {
    新規: { badgeClass: "badge-status-new", borderColor: "#0369a1" },
    ステップ配信中: { badgeClass: "badge-status-step", borderColor: "#0f766e" },
    個別相談: { badgeClass: "badge-status-consult", borderColor: "#b45309" },
    成約: { badgeClass: "badge-status-won", borderColor: "#15803d" },
    停止: { badgeClass: "badge-status-stop", borderColor: "#94a3b8" },
  }

  function createSeedState() {
    return {
      tags: [
        {
          id: "tag-1",
          name: "無料動画視聴済",
          color: "#0f766e",
          description: "特典の解説動画を最後まで視聴した見込み客",
        },
        {
          id: "tag-2",
          name: "個別相談希望",
          color: "#0369a1",
          description: "リッチメニューやフォームから個別相談を希望",
        },
        {
          id: "tag-3",
          name: "法人・経営者",
          color: "#7c3aed",
          description: "法人代表・店舗オーナー・事業責任者",
        },
        {
          id: "tag-4",
          name: "既存顧客・リピート",
          color: "#b45309",
          description: "過去に商品購入・契約実績のある顧客",
        },
      ],
      scenarios: [
        {
          id: "scn-1",
          name: "友だち登録後・5日間教育ステップ",
          stepCount: 5,
          targetTagId: "tag-1",
          summary:
            "1通目：特典PDF配布 → 2通目：導入事例紹介 → 4通目：よくある質問 → 5通目：個別相談のご案内",
        },
        {
          id: "scn-2",
          name: "個別相談前日・当日リマインド配信",
          stepCount: 3,
          targetTagId: "tag-2",
          summary:
            "予約確定直後の確認 → 前日18時の事前アンケート案内 → 当日1時間前のZoom参加リンク送付",
        },
        {
          id: "scn-3",
          name: "既存顧客向け・月次フォロー＆新プラン案内",
          stepCount: 4,
          targetTagId: "tag-4",
          summary:
            "活用チェックリスト → 最新機能アップデート紹介 → 既存会員限定特典 → 満足度アンケート",
        },
      ],
      friends: [
        {
          id: "FR-001",
          displayName: "たかはし｜整体院オーナー",
          realName: "高橋 誠（たかはし整体院）",
          source: "Instagram広告",
          tagIds: ["tag-1", "tag-3"],
          scenarioId: "scn-1",
          status: "ステップ配信中",
          memo: "3日目の導入事例配信まで開封済。次回配信で個別相談へ誘導予定。",
          updatedAt: "2026-04-12 10:20",
        },
        {
          id: "FR-002",
          displayName: "Miki / ネイルサロン経営",
          realName: "鈴木 美紀（Salon Miki）",
          source: "ブログ記事",
          tagIds: ["tag-1", "tag-2", "tag-3"],
          scenarioId: "scn-2",
          status: "個別相談",
          memo: "今週金曜14:00にZoom相談予約済。予約リマインド自動化に関心あり。",
          updatedAt: "2026-04-12 09:45",
        },
        {
          id: "FR-003",
          displayName: "けんじ@Web制作",
          realName: "佐藤 健二（合同会社クリエイト）",
          source: "X（旧Twitter）",
          tagIds: ["tag-1", "tag-4"],
          scenarioId: "scn-3",
          status: "成約",
          memo: "先月スタンダードプランご契約。クライアント案件への横展開も検討中。",
          updatedAt: "2026-04-11 18:10",
        },
        {
          id: "FR-004",
          displayName: "ゆりか｜料理教室",
          realName: "中村 由里香（キッチンゆりか）",
          source: "セミナーLP",
          tagIds: ["tag-1"],
          scenarioId: "scn-1",
          status: "ステップ配信中",
          memo: "無料動画視聴済。月額コストを抑えたLINE配信運用に関心が高い。",
          updatedAt: "2026-04-11 14:35",
        },
        {
          id: "FR-005",
          displayName: "山本＠不動産営業",
          realName: "山本 大輔（株式会社あおぞらエステート）",
          source: "紹介",
          tagIds: ["tag-3"],
          scenarioId: "scn-1",
          status: "新規",
          memo: "既存顧客からの紹介で本日友だち登録。まず初回ヒアリング待ち。",
          updatedAt: "2026-04-12 11:05",
        },
        {
          id: "FR-006",
          displayName: "かずき（ジムトレーナー）",
          realName: "伊藤 和樹（パーソナルジムK）",
          source: "YouTube",
          tagIds: ["tag-2"],
          scenarioId: "",
          status: "停止",
          memo: "繁忙期のため一時配信停止希望。来月以降に再アプローチ予定。",
          updatedAt: "2026-04-10 16:40",
        },
      ],
    }
  }

  let state = createSeedState()
  let activeTab = "list"
  let editingFriendId = null
  let editingScenarioId = null
  let editingTagId = null

  const filters = {
    query: "",
    tagId: "",
    scenarioId: "",
    status: "",
  }

  let dirHandle = null
  let storedDirHandle = null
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

  function formatNow() {
    const d = new Date()
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const mi = String(d.getMinutes()).padStart(2, "0")
    return `${yyyy}-${mm}-${dd} ${hh}:${mi}`
  }

  function formatDateStamp() {
    const d = new Date()
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    return `${yyyy}${mm}${dd}`
  }

  function sanitizeColor(hex) {
    return /^#[0-9a-fA-F]{6}$/.test(String(hex || "")) ? hex : "#0f766e"
  }

  function normalizeState(raw) {
    const safe = raw && typeof raw === "object" ? raw : {}
    const rawTags = Array.isArray(safe.tags) ? safe.tags : []
    const tags = rawTags
      .filter((t) => t && typeof t === "object" && String(t.name || "").trim())
      .map((t, idx) => ({
        id: String(t.id || `tag-${idx + 1}`),
        name: String(t.name).trim(),
        color: sanitizeColor(t.color),
        description: String(t.description || "").trim(),
      }))

    const tagIdSet = new Set(tags.map((t) => t.id))

    const rawScenarios = Array.isArray(safe.scenarios) ? safe.scenarios : []
    const scenarios = rawScenarios
      .filter((s) => s && typeof s === "object" && String(s.name || "").trim())
      .map((s, idx) => {
        const parsedSteps = Number.parseInt(s.stepCount, 10)
        const stepCount =
          Number.isFinite(parsedSteps) && parsedSteps >= 1 ? Math.min(parsedSteps, 99) : 1
        const targetTagId = tagIdSet.has(s.targetTagId) ? String(s.targetTagId) : ""
        return {
          id: String(s.id || `scn-${idx + 1}`),
          name: String(s.name).trim(),
          stepCount,
          targetTagId,
          summary: String(s.summary || "").trim(),
        }
      })

    const scenarioIdSet = new Set(scenarios.map((s) => s.id))

    const rawFriends = Array.isArray(safe.friends) ? safe.friends : []
    const friends = rawFriends
      .filter((f) => f && typeof f === "object" && String(f.displayName || "").trim())
      .map((f, idx) => {
        const status = STATUS_LIST.includes(f.status) ? f.status : "新規"
        const tagIds = Array.isArray(f.tagIds)
          ? [...new Set(f.tagIds.filter((id) => tagIdSet.has(id)))]
          : []
        const scenarioId = scenarioIdSet.has(f.scenarioId) ? String(f.scenarioId) : ""
        return {
          id: String(f.id || `FR-${String(idx + 1).padStart(3, "0")}`),
          displayName: String(f.displayName).trim(),
          realName: String(f.realName || "").trim(),
          source: String(f.source || "").trim(),
          tagIds,
          scenarioId,
          status,
          memo: String(f.memo || "").trim(),
          updatedAt: String(f.updatedAt || formatNow()),
        }
      })

    return { tags, scenarios, friends }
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

  function nextFriendId() {
    let maxNum = 0
    for (const f of state.friends) {
      const m = /^FR-(\d+)$/.exec(f.id)
      if (m) {
        maxNum = Math.max(maxNum, Number.parseInt(m[1], 10))
      }
    }
    return `FR-${String(maxNum + 1).padStart(3, "0")}`
  }

  function nextUniqueId(prefix, list) {
    const existing = new Set(list.map((item) => item.id))
    let n = list.length + 1
    while (existing.has(`${prefix}-${n}`)) {
      n += 1
    }
    return `${prefix}-${n}`
  }

  // IndexedDB helpers for File System Access API directory handle
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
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

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors in private browsing or restricted contexts
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return null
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
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors
    }
  }

  function supportsFsApi() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function writeStateToFolder(handle, data) {
    if (!handle) return false
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      const payload = JSON.stringify(
        {
          app: "lmessage-daitai",
          version: 1,
          savedAt: new Date().toISOString(),
          ...data,
        },
        null,
        2,
      )
      await writable.write(payload)
      await writable.close()
      return true
    } catch {
      return false
    }
  }

  async function readStateFromFolder(handle) {
    if (!handle) return null
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      return JSON.parse(text)
    } catch {
      return null
    }
  }

  function persistLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors
    }
  }

  async function persistState() {
    persistLocalStorage()
    if (dirHandle) {
      const ok = await writeStateToFolder(dirHandle, state)
      if (!ok) {
        storedDirHandle = dirHandle
        dirHandle = null
        updateStorageUI()
        showToast("フォルダ書き込み権限が切れたため、ブラウザ内保存へ切り替えました。")
      }
    }
  }

  function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw !== null) {
        state = normalizeState(JSON.parse(raw))
        return
      }
    } catch {
      // Fallback to seed state if corrupted
    }
    state = createSeedState()
    persistLocalStorage()
  }

  function updateStorageUI() {
    const bar = $("storageBar")
    const statusText = $("storageStatusText")
    const reconnectBtn = $("reconnectFolderBtn")
    const dataReconnectBtn = $("dataReconnectFolderBtn")
    const disconnectBtn = $("disconnectFolderBtn")
    const connectBtn = $("connectFolderBtn")
    const quickFolderBtn = $("quickFolderBtn")
    const supportNote = $("folderSupportNote")

    bar.classList.remove("is-connected", "is-reconnect")
    reconnectBtn.classList.add("hidden")
    dataReconnectBtn.classList.add("hidden")
    disconnectBtn.classList.add("hidden")

    if (!supportsFsApi()) {
      statusText.textContent =
        "保存先：ブラウザ内保存（localStorage）／このブラウザはフォルダ自動保存未対応のためJSONバックアップをご利用ください"
      connectBtn.disabled = true
      quickFolderBtn.textContent = "データ管理・バックアップを開く"
      supportNote.textContent =
        "お使いのブラウザは File System Access API（ローカルフォルダ自動保存）に未対応のため、自動的にブラウザ内保存（localStorage）を使用しています。定期的なJSONバックアップをおすすめします。"
      return
    }

    connectBtn.disabled = false

    if (dirHandle) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：ローカルフォルダ「${dirHandle.name}」内 ${DATA_FILENAME} へ自動保存中（＋ブラウザ内バックアップ）`
      disconnectBtn.classList.remove("hidden")
      quickFolderBtn.textContent = "フォルダ設定を確認"
    } else if (storedDirHandle) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `前回接続フォルダ「${storedDirHandle.name}」への再接続が必要です（現在はブラウザ内保存のみ有効）`
      reconnectBtn.classList.remove("hidden")
      dataReconnectBtn.classList.remove("hidden")
      quickFolderBtn.textContent = "別フォルダを選択"
    } else {
      statusText.textContent = "保存先：ブラウザ内保存（localStorage）／外部サーバー送信なし"
      quickFolderBtn.textContent = "ローカルフォルダ自動保存を設定"
    }
  }

  async function initFolderHandle() {
    if (!supportsFsApi()) {
      updateStorageUI()
      return
    }
    const saved = await loadHandleFromIdb()
    if (saved) {
      try {
        const perm = await saved.queryPermission({ mode: "readwrite" })
        if (perm === "granted") {
          dirHandle = saved
          storedDirHandle = null
        } else {
          storedDirHandle = saved
        }
      } catch {
        storedDirHandle = null
      }
    }
    updateStorageUI()
  }

  async function connectFolder() {
    if (!supportsFsApi()) {
      showToast("お使いのブラウザはローカルフォルダ自動保存に未対応です。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      const perm = await picked.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
        return
      }
      const existingData = await readStateFromFolder(picked)
      dirHandle = picked
      storedDirHandle = null
      await saveHandleToIdb(picked)

      if (
        existingData &&
        (Array.isArray(existingData.friends) || Array.isArray(existingData.scenarios))
      ) {
        const shouldLoad = window.confirm(
          `選択したフォルダ内に既存の ${DATA_FILENAME} が見つかりました。\n「OK」でフォルダ内のデータを読み込み、「キャンセル」で現在の画面データで上書き保存します。`,
        )
        if (shouldLoad) {
          state = normalizeState(existingData)
          clearAllEditModes()
          resetFilters()
          persistLocalStorage()
          renderAll()
          updateStorageUI()
          showToast(`フォルダ「${picked.name}」のデータを読み込みました。`)
          return
        }
      }

      await writeStateToFolder(dirHandle, state)
      updateStorageUI()
      showToast(`フォルダ「${picked.name}」へ自動保存を開始しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ接続に失敗しました。ブラウザ内保存を継続します。")
    }
  }

  async function reconnectFolder() {
    if (!storedDirHandle) return
    try {
      const perm = await storedDirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        dirHandle = storedDirHandle
        storedDirHandle = null
        await writeStateToFolder(dirHandle, state)
        updateStorageUI()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました。`)
      } else {
        showToast("再接続の権限が許可されませんでした。")
      }
    } catch {
      showToast("再接続できませんでした。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "ローカルフォルダとの自動保存連携を解除しますか？（ブラウザ内のデータは保持されます）",
      )
    ) {
      return
    }
    dirHandle = null
    storedDirHandle = null
    await clearHandleFromIdb()
    updateStorageUI()
    showToast("ローカルフォルダ連携を解除しました。")
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Lookups
  function getTagById(id) {
    return state.tags.find((t) => t.id === id) || null
  }

  function getScenarioById(id) {
    return state.scenarios.find((s) => s.id === id) || null
  }

  // Rendering: KPIs
  function renderKpis() {
    const total = state.friends.length
    const activeStep = state.friends.filter((f) => f.status === "ステップ配信中").length
    const consulted = state.friends.filter(
      (f) => f.status === "個別相談" || f.status === "成約",
    ).length

    let estimatedMessages = 0
    for (const f of state.friends) {
      if (f.status === "停止") continue
      const scn = getScenarioById(f.scenarioId)
      if (scn) {
        estimatedMessages += scn.stepCount
      }
    }

    $("kpiTotalFriends").textContent = `${total}名`
    $("kpiActiveStep").textContent = `${activeStep}名`
    $("kpiConsulted").textContent = `${consulted}名`
    $("kpiEstimatedMessages").textContent = `${estimatedMessages}通`
  }

  // Rendering: Filter dropdowns & status chips
  function renderFilterControls() {
    const tagSelect = $("filterTag")
    const scenarioSelect = $("filterScenario")
    const statusSelect = $("filterStatus")

    const tagOptions = [
      `<option value="">すべてのタグ</option>`,
      ...state.tags.map(
        (t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`,
      ),
    ]
    tagSelect.innerHTML = tagOptions.join("")
    if (filters.tagId && !getTagById(filters.tagId)) {
      filters.tagId = ""
    }
    tagSelect.value = filters.tagId

    const scenarioOptions = [
      `<option value="">すべてのシナリオ</option>`,
      `<option value="__none__">（シナリオ未適用）</option>`,
      ...state.scenarios.map(
        (s) =>
          `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（${s.stepCount}通）</option>`,
      ),
    ]
    scenarioSelect.innerHTML = scenarioOptions.join("")
    if (
      filters.scenarioId &&
      filters.scenarioId !== "__none__" &&
      !getScenarioById(filters.scenarioId)
    ) {
      filters.scenarioId = ""
    }
    scenarioSelect.value = filters.scenarioId

    statusSelect.value = filters.status
    $("searchInput").value = filters.query

    // Status quick chips
    const chipsContainer = $("statusChips")
    const counts = { "": state.friends.length }
    for (const st of STATUS_LIST) {
      counts[st] = state.friends.filter((f) => f.status === st).length
    }

    const chipItems = [
      { value: "", label: "すべて", color: "#0f766e" },
      ...STATUS_LIST.map((st) => ({
        value: st,
        label: st,
        color: STATUS_META[st].borderColor,
      })),
    ]

    chipsContainer.innerHTML = chipItems
      .map((item) => {
        const isActive = filters.status === item.value
        return `
          <button
            type="button"
            class="chip-btn ${isActive ? "active" : ""}"
            data-status-chip="${escapeHtml(item.value)}"
          >
            <span class="chip-dot" style="background:${isActive ? "#ffffff" : item.color}"></span>
            <span>${escapeHtml(item.label)} (${counts[item.value] || 0})</span>
          </button>
        `
      })
      .join("")
  }

  function getFilteredFriends() {
    const q = filters.query.trim().toLowerCase()
    return state.friends.filter((f) => {
      if (filters.status && f.status !== filters.status) return false
      if (filters.tagId && !f.tagIds.includes(filters.tagId)) return false
      if (filters.scenarioId === "__none__" && f.scenarioId) return false
      if (
        filters.scenarioId &&
        filters.scenarioId !== "__none__" &&
        f.scenarioId !== filters.scenarioId
      ) {
        return false
      }
      if (q) {
        const haystack = [f.id, f.displayName, f.realName, f.source, f.memo].join(" ").toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }

  // Rendering: Friend list
  function renderFriendList() {
    const listEl = $("friendList")
    const countEl = $("listCountText")
    const total = state.friends.length
    const filtered = getFilteredFriends()

    countEl.textContent = `表示中：${filtered.length}件 / 全${total}件`

    if (total === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>登録されている友だちデータがありません（0件）。</p>
          <div class="btn-row" style="justify-content:center">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="add">
              ＋ 友だちを新規登録する
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="seed">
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
          <p>現在の検索・絞り込み条件に一致する友だちが見つかりません。</p>
          <div class="btn-row" style="justify-content:center">
            <button type="button" class="btn btn-sm" data-empty-action="reset-filter">
              検索条件をリセット
            </button>
          </div>
        </div>
      `
      return
    }

    listEl.innerHTML = filtered
      .map((f) => {
        const meta = STATUS_META[f.status] || STATUS_META["新規"]
        const scenario = getScenarioById(f.scenarioId)
        const scenarioLabel = scenario ? `${scenario.name}（${scenario.stepCount}通）` : "未適用"

        const tagsHtml =
          f.tagIds.length > 0
            ? f.tagIds
                .map((tid) => getTagById(tid))
                .filter(Boolean)
                .map(
                  (t) => `
                    <span class="tag-pill">
                      <span class="chip-dot" style="background:${escapeHtml(t.color)}"></span>
                      ${escapeHtml(t.name)}
                    </span>
                  `,
                )
                .join("")
            : `<span class="tag-pill" style="color:var(--text-muted)">タグ未設定</span>`

        const statusOptionsHtml = STATUS_LIST.map(
          (st) =>
            `<option value="${escapeHtml(st)}" ${f.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="record-card" style="border-left-color:${meta.borderColor}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(f.id)}</div>
                <h3 class="record-title">${escapeHtml(f.displayName)}</h3>
                ${f.realName ? `<div class="record-subname">${escapeHtml(f.realName)}</div>` : ""}
              </div>
              <div class="record-badges">
                <span class="badge ${meta.badgeClass}">${escapeHtml(f.status)}</span>
              </div>
            </div>

            <div class="tag-list-inline">${tagsHtml}</div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">流入経路</span>
                <span class="meta-value">${escapeHtml(f.source || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">適用シナリオ</span>
                <span class="meta-value">${escapeHtml(scenarioLabel)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">最終更新</span>
                <span class="meta-value">${escapeHtml(f.updatedAt || "-")}</span>
              </div>
            </div>

            ${f.memo ? `<div class="record-memo">${escapeHtml(f.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="quick-status-label" for="qs-${escapeHtml(f.id)}">クイック状態変更</label>
                <select
                  id="qs-${escapeHtml(f.id)}"
                  class="quick-status-select"
                  data-quick-status="${escapeHtml(f.id)}"
                >
                  ${statusOptionsHtml}
                </select>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-friend="${escapeHtml(f.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-friend="${escapeHtml(f.id)}">
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  // Rendering: Friend form options (tags & scenarios)
  function renderFriendFormOptions(selectedTagIds = null, selectedScenarioId = null) {
    const scenarioSelect = $("fScenario")
    const prevScenario = selectedScenarioId !== null ? selectedScenarioId : scenarioSelect.value

    scenarioSelect.innerHTML = [
      `<option value="">（シナリオ未適用）</option>`,
      ...state.scenarios.map(
        (s) =>
          `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（${s.stepCount}通）</option>`,
      ),
    ].join("")
    scenarioSelect.value = getScenarioById(prevScenario) ? prevScenario : ""

    const tagBox = $("fTagCheckboxes")
    const checkedSet = new Set(
      selectedTagIds !== null
        ? selectedTagIds
        : Array.from(tagBox.querySelectorAll('input[type="checkbox"]:checked')).map(
            (cb) => cb.value,
          ),
    )

    if (state.tags.length === 0) {
      tagBox.innerHTML = `<span class="field-hint">タグが登録されていません。「3. シナリオ・タグ管理」からタグを追加してください。</span>`
      return
    }

    tagBox.innerHTML = state.tags
      .map(
        (t) => `
          <label class="tag-check-item">
            <input
              type="checkbox"
              name="fTagIds"
              value="${escapeHtml(t.id)}"
              ${checkedSet.has(t.id) ? "checked" : ""}
            />
            <span class="chip-dot" style="background:${escapeHtml(t.color)}"></span>
            <span>${escapeHtml(t.name)}</span>
          </label>
        `,
      )
      .join("")
  }

  function resetFriendForm() {
    editingFriendId = null
    $("friendForm").reset()
    $("fStatus").value = "新規"
    $("friendFormTitle").textContent = "友だちの新規登録"
    $("friendSubmitBtn").textContent = "友だちを登録する"
    $("friendEditBanner").classList.add("hidden")
    renderFriendFormOptions([], "")
  }

  function startEditFriend(friendId) {
    const friend = state.friends.find((f) => f.id === friendId)
    if (!friend) return
    editingFriendId = friend.id
    $("fDisplayName").value = friend.displayName
    $("fRealName").value = friend.realName
    $("fSource").value = friend.source
    $("fStatus").value = friend.status
    $("fMemo").value = friend.memo
    renderFriendFormOptions(friend.tagIds, friend.scenarioId)

    $("friendFormTitle").textContent = `友だち情報の編集（${friend.id}）`
    $("friendSubmitBtn").textContent = "変更を保存する"
    $("friendEditBannerText").textContent = `編集中：${friend.displayName}（${friend.id}）`
    $("friendEditBanner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Rendering: Master tab (Scenarios & Tags)
  function renderMasterLists() {
    // Scenarios
    const scenarioListEl = $("scenarioList")
    if (state.scenarios.length === 0) {
      scenarioListEl.innerHTML = `<div class="empty-state" style="padding:18px"><p style="margin:0">登録されているシナリオはありません（0件）。下のフォームから追加できます。</p></div>`
    } else {
      scenarioListEl.innerHTML = state.scenarios
        .map((s) => {
          const targetTag = getTagById(s.targetTagId)
          const usageCount = state.friends.filter((f) => f.scenarioId === s.id).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-head-row">
                  <span class="master-name">${escapeHtml(s.name)}</span>
                  <span class="master-meta">${s.stepCount}通 / 適用中 ${usageCount}名</span>
                </div>
                ${
                  targetTag
                    ? `<div><span class="tag-pill"><span class="chip-dot" style="background:${escapeHtml(targetTag.color)}"></span>対象：${escapeHtml(targetTag.name)}</span></div>`
                    : `<div class="master-desc">対象タグ：指定なし</div>`
                }
                ${s.summary ? `<div class="master-desc">${escapeHtml(s.summary)}</div>` : ""}
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-scenario="${escapeHtml(s.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-scenario="${escapeHtml(s.id)}">
                  削除
                </button>
              </div>
            </div>
          `
        })
        .join("")
    }

    // Target tag select in scenario form
    const sTargetTagSelect = $("sTargetTag")
    const prevTargetTag = sTargetTagSelect.value
    sTargetTagSelect.innerHTML = [
      `<option value="">（指定なし）</option>`,
      ...state.tags.map(
        (t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`,
      ),
    ].join("")
    sTargetTagSelect.value = getTagById(prevTargetTag) ? prevTargetTag : ""

    // Tags
    const tagListEl = $("tagList")
    if (state.tags.length === 0) {
      tagListEl.innerHTML = `<div class="empty-state" style="padding:18px"><p style="margin:0">登録されているタグはありません（0件）。下のフォームから追加できます。</p></div>`
    } else {
      tagListEl.innerHTML = state.tags
        .map((t) => {
          const usageCount = state.friends.filter((f) => f.tagIds.includes(t.id)).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-head-row">
                  <span class="master-swatch" style="background:${escapeHtml(t.color)}"></span>
                  <span class="master-name">${escapeHtml(t.name)}</span>
                  <span class="master-meta">付与中 ${usageCount}名</span>
                </div>
                ${t.description ? `<div class="master-desc">${escapeHtml(t.description)}</div>` : ""}
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-tag="${escapeHtml(t.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-tag="${escapeHtml(t.id)}">
                  削除
                </button>
              </div>
            </div>
          `
        })
        .join("")
    }
  }

  function resetScenarioForm() {
    editingScenarioId = null
    $("scenarioForm").reset()
    $("sStepCount").value = "5"
    $("scenarioFormTitle").textContent = "新しいシナリオを追加"
    $("scenarioSubmitBtn").textContent = "シナリオを追加"
    $("scenarioEditBanner").classList.add("hidden")
  }

  function startEditScenario(scenarioId) {
    const scn = getScenarioById(scenarioId)
    if (!scn) return
    editingScenarioId = scn.id
    $("sName").value = scn.name
    $("sStepCount").value = String(scn.stepCount)
    $("sTargetTag").value = scn.targetTagId || ""
    $("sSummary").value = scn.summary || ""
    $("scenarioFormTitle").textContent = "シナリオを編集"
    $("scenarioSubmitBtn").textContent = "シナリオを更新"
    $("scenarioEditBannerText").textContent = `編集中：${scn.name}`
    $("scenarioEditBanner").classList.remove("hidden")
  }

  function resetTagForm() {
    editingTagId = null
    $("tagForm").reset()
    $("tColor").value = "#0f766e"
    $("tagFormTitle").textContent = "新しいタグを追加"
    $("tagSubmitBtn").textContent = "タグを追加"
    $("tagEditBanner").classList.add("hidden")
  }

  function startEditTag(tagId) {
    const tag = getTagById(tagId)
    if (!tag) return
    editingTagId = tag.id
    $("tName").value = tag.name
    $("tColor").value = sanitizeColor(tag.color)
    $("tDescription").value = tag.description || ""
    $("tagFormTitle").textContent = "タグを編集"
    $("tagSubmitBtn").textContent = "タグを更新"
    $("tagEditBannerText").textContent = `編集中：${tag.name}`
    $("tagEditBanner").classList.remove("hidden")
  }

  function clearAllEditModes() {
    resetFriendForm()
    resetScenarioForm()
    resetTagForm()
  }

  function resetFilters() {
    filters.query = ""
    filters.tagId = ""
    filters.scenarioId = ""
    filters.status = ""
  }

  function renderAll() {
    renderKpis()
    renderFilterControls()
    renderFriendList()
    renderMasterLists()
    renderFriendFormOptions()
  }

  // Export & Backup
  function csvCell(val) {
    const str = String(val ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function exportCsv() {
    const headers = [
      "ID",
      "表示名",
      "本名・会社名",
      "流入経路",
      "付与タグ",
      "適用シナリオ",
      "配信ステップ数",
      "ステータス",
      "メモ",
      "更新日時",
    ]
    const rows = state.friends.map((f) => {
      const tagNames = f.tagIds
        .map((id) => getTagById(id))
        .filter(Boolean)
        .map((t) => t.name)
        .join(" / ")
      const scn = getScenarioById(f.scenarioId)
      return [
        f.id,
        f.displayName,
        f.realName,
        f.source,
        tagNames,
        scn ? scn.name : "",
        scn ? scn.stepCount : 0,
        f.status,
        f.memo,
        f.updatedAt,
      ]
        .map(csvCell)
        .join(",")
    })

    const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `lmessage-friends-${formatDateStamp()}.csv`)
    showToast(`友だちデータ ${state.friends.length}件をCSV出力しました。`)
  }

  function exportJson() {
    const payload = JSON.stringify(
      {
        app: "lmessage-daitai",
        version: 1,
        exportedAt: new Date().toISOString(),
        ...state,
      },
      null,
      2,
    )
    const blob = new Blob([payload], { type: "application/json;charset=utf-8;" })
    downloadBlob(blob, `lmessage-daitai-backup-${formatDateStamp()}.json`)
    showToast("JSONバックアップを保存しました。")
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function handleImportJson(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (
        !parsed ||
        typeof parsed !== "object" ||
        (!Array.isArray(parsed.friends) &&
          !Array.isArray(parsed.scenarios) &&
          !Array.isArray(parsed.tags))
      ) {
        showToast(
          "JSONの形式が正しくありません。本アプリのバックアップファイルを選択してください。",
        )
        return
      }
      const normalized = normalizeState(parsed)
      const ok = window.confirm(
        `選択したJSONデータ（友だち ${normalized.friends.length}件・シナリオ ${normalized.scenarios.length}件・タグ ${normalized.tags.length}件）で現在のデータを上書き復元しますか？`,
      )
      if (!ok) return

      state = normalized
      clearAllEditModes()
      resetFilters()
      await persistState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    } finally {
      $("importJsonInput").value = ""
    }
  }

  async function handleReseedSample() {
    if (
      !window.confirm(
        "現在のデータをサンプルデータ（友だち6件・シナリオ3件・タグ4件）で上書き再投入しますか？",
      )
    ) {
      return
    }
    state = createSeedState()
    clearAllEditModes()
    resetFilters()
    await persistState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  async function handleResetAll() {
    if (
      !window.confirm(
        "すべての友だち・シナリオ・タグを削除し、完全に0件へ初期化しますか？この操作は元に戻せません。",
      )
    ) {
      return
    }
    state = { friends: [], scenarios: [], tags: [] }
    clearAllEditModes()
    resetFilters()
    await persistState()
    renderAll()
    showToast("全データを0件に初期化しました。")
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Quick add friend buttons
    $("headerNewFriendBtn").addEventListener("click", () => {
      resetFriendForm()
      switchTab("form")
      $("fDisplayName").focus()
    })
    $("listAddFriendBtn").addEventListener("click", () => {
      resetFriendForm()
      switchTab("form")
      $("fDisplayName").focus()
    })

    // Storage bar actions
    $("quickFolderBtn").addEventListener("click", () => switchTab("data"))
    $("reconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("connectFolderBtn").addEventListener("click", connectFolder)
    $("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("disconnectFolderBtn").addEventListener("click", disconnectFolder)

    // Filter controls
    $("searchInput").addEventListener("input", (e) => {
      filters.query = e.target.value
      renderFriendList()
    })
    $("filterTag").addEventListener("change", (e) => {
      filters.tagId = e.target.value
      renderFriendList()
    })
    $("filterScenario").addEventListener("change", (e) => {
      filters.scenarioId = e.target.value
      renderFriendList()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderFilterControls()
      renderFriendList()
    })
    $("resetFilterBtn").addEventListener("click", () => {
      resetFilters()
      renderFilterControls()
      renderFriendList()
    })

    // Status quick chips
    $("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status-chip]")
      if (!btn) return
      filters.status = btn.dataset.statusChip
      renderFilterControls()
      renderFriendList()
    })

    // Friend list delegated actions
    $("friendList").addEventListener("change", async (e) => {
      const sel = e.target.closest("[data-quick-status]")
      if (!sel) return
      const friendId = sel.dataset.quickStatus
      const friend = state.friends.find((f) => f.id === friendId)
      if (!friend) return
      friend.status = STATUS_LIST.includes(sel.value) ? sel.value : "新規"
      friend.updatedAt = formatNow()
      await persistState()
      renderKpis()
      renderFilterControls()
      renderFriendList()
      showToast(`「${friend.displayName}」のステータスを「${friend.status}」に変更しました。`)
    })

    $("friendList").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-friend]")
      if (editBtn) {
        startEditFriend(editBtn.dataset.editFriend)
        return
      }

      const deleteBtn = e.target.closest("[data-delete-friend]")
      if (deleteBtn) {
        const friendId = deleteBtn.dataset.deleteFriend
        const friend = state.friends.find((f) => f.id === friendId)
        if (!friend) return
        if (!window.confirm(`友だち「${friend.displayName}（${friend.id}）」を削除しますか？`)) {
          return
        }
        state.friends = state.friends.filter((f) => f.id !== friendId)
        if (editingFriendId === friendId) {
          resetFriendForm()
        }
        await persistState()
        renderAll()
        showToast(`「${friend.displayName}」を削除しました。`)
        return
      }

      const emptyAction = e.target.closest("[data-empty-action]")
      if (emptyAction) {
        const act = emptyAction.dataset.emptyAction
        if (act === "add") {
          resetFriendForm()
          switchTab("form")
          $("fDisplayName").focus()
        } else if (act === "seed") {
          await handleReseedSample()
        } else if (act === "reset-filter") {
          resetFilters()
          renderFilterControls()
          renderFriendList()
        }
      }
    })

    // Friend form submit & reset
    $("friendForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const displayName = $("fDisplayName").value.trim()
      if (!displayName) {
        showToast("表示名を入力してください。")
        return
      }
      const realName = $("fRealName").value.trim()
      const source = $("fSource").value.trim()
      const status = STATUS_LIST.includes($("fStatus").value) ? $("fStatus").value : "新規"
      const scenarioId = $("fScenario").value
      const tagIds = Array.from(
        $("fTagCheckboxes").querySelectorAll('input[type="checkbox"]:checked'),
      ).map((cb) => cb.value)
      const memo = $("fMemo").value.trim()

      if (editingFriendId) {
        const target = state.friends.find((f) => f.id === editingFriendId)
        if (target) {
          target.displayName = displayName
          target.realName = realName
          target.source = source
          target.status = status
          target.scenarioId = scenarioId
          target.tagIds = tagIds
          target.memo = memo
          target.updatedAt = formatNow()
        }
        await persistState()
        resetFriendForm()
        renderAll()
        switchTab("list")
        showToast(`友だち「${displayName}」を更新しました。`)
      } else {
        const newFriend = {
          id: nextFriendId(),
          displayName,
          realName,
          source,
          status,
          scenarioId,
          tagIds,
          memo,
          updatedAt: formatNow(),
        }
        state.friends.unshift(newFriend)
        await persistState()
        resetFriendForm()
        renderAll()
        switchTab("list")
        showToast(`友だち「${displayName}」を登録しました。`)
      }
    })

    $("cancelFriendEditBtn").addEventListener("click", () => {
      resetFriendForm()
      showToast("友だちの編集をキャンセルしました。")
    })

    $("friendFormResetBtn").addEventListener("click", () => {
      resetFriendForm()
    })

    // Scenario master list actions
    $("scenarioList").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-scenario]")
      if (editBtn) {
        startEditScenario(editBtn.dataset.editScenario)
        return
      }
      const delBtn = e.target.closest("[data-delete-scenario]")
      if (delBtn) {
        const sid = delBtn.dataset.deleteScenario
        const scn = getScenarioById(sid)
        if (!scn) return
        const usedCount = state.friends.filter((f) => f.scenarioId === sid).length
        const msg =
          usedCount > 0
            ? `シナリオ「${scn.name}」を削除しますか？\n現在 ${usedCount}名 の友だちに適用されており、削除すると該当友だちの適用シナリオは「未適用」になります。`
            : `シナリオ「${scn.name}」を削除しますか？`
        if (!window.confirm(msg)) return

        state.scenarios = state.scenarios.filter((s) => s.id !== sid)
        state.friends.forEach((f) => {
          if (f.scenarioId === sid) f.scenarioId = ""
        })
        if (editingScenarioId === sid) resetScenarioForm()
        if (filters.scenarioId === sid) filters.scenarioId = ""
        await persistState()
        renderAll()
        showToast(`シナリオ「${scn.name}」を削除しました。`)
      }
    })

    $("scenarioForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("sName").value.trim()
      const stepCount = Math.max(1, Math.min(99, Number.parseInt($("sStepCount").value, 10) || 1))
      const targetTagId = $("sTargetTag").value
      const summary = $("sSummary").value.trim()
      if (!name) {
        showToast("シナリオ名を入力してください。")
        return
      }

      if (editingScenarioId) {
        const target = getScenarioById(editingScenarioId)
        if (target) {
          target.name = name
          target.stepCount = stepCount
          target.targetTagId = targetTagId
          target.summary = summary
        }
        await persistState()
        resetScenarioForm()
        renderAll()
        showToast(`シナリオ「${name}」を更新しました。`)
      } else {
        state.scenarios.push({
          id: nextUniqueId("scn", state.scenarios),
          name,
          stepCount,
          targetTagId,
          summary,
        })
        await persistState()
        resetScenarioForm()
        renderAll()
        showToast(`シナリオ「${name}」を追加しました。`)
      }
    })

    $("cancelScenarioEditBtn").addEventListener("click", () => {
      resetScenarioForm()
      showToast("シナリオ編集をキャンセルしました。")
    })
    $("scenarioResetBtn").addEventListener("click", resetScenarioForm)

    // Tag master list actions
    $("tagList").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-tag]")
      if (editBtn) {
        startEditTag(editBtn.dataset.editTag)
        return
      }
      const delBtn = e.target.closest("[data-delete-tag]")
      if (delBtn) {
        const tid = delBtn.dataset.deleteTag
        const tag = getTagById(tid)
        if (!tag) return
        const usedFriends = state.friends.filter((f) => f.tagIds.includes(tid)).length
        const msg =
          usedFriends > 0
            ? `タグ「${tag.name}」を削除しますか？\n現在 ${usedFriends}名 の友だちに付与されており、削除すると該当友だちおよびシナリオの対象タグからも外れます。`
            : `タグ「${tag.name}」を削除しますか？`
        if (!window.confirm(msg)) return

        state.tags = state.tags.filter((t) => t.id !== tid)
        state.friends.forEach((f) => {
          f.tagIds = f.tagIds.filter((id) => id !== tid)
        })
        state.scenarios.forEach((s) => {
          if (s.targetTagId === tid) s.targetTagId = ""
        })
        if (editingTagId === tid) resetTagForm()
        if (filters.tagId === tid) filters.tagId = ""
        await persistState()
        renderAll()
        showToast(`タグ「${tag.name}」を削除しました。`)
      }
    })

    $("tagForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("tName").value.trim()
      const color = sanitizeColor($("tColor").value)
      const description = $("tDescription").value.trim()
      if (!name) {
        showToast("タグ名を入力してください。")
        return
      }

      if (editingTagId) {
        const target = getTagById(editingTagId)
        if (target) {
          target.name = name
          target.color = color
          target.description = description
        }
        await persistState()
        resetTagForm()
        renderAll()
        showToast(`タグ「${name}」を更新しました。`)
      } else {
        state.tags.push({
          id: nextUniqueId("tag", state.tags),
          name,
          color,
          description,
        })
        await persistState()
        resetTagForm()
        renderAll()
        showToast(`タグ「${name}」を追加しました。`)
      }
    })

    $("cancelTagEditBtn").addEventListener("click", () => {
      resetTagForm()
      showToast("タグ編集をキャンセルしました。")
    })
    $("tagResetBtn").addEventListener("click", resetTagForm)

    // Data tab actions
    $("exportCsvBtn").addEventListener("click", exportCsv)
    $("exportJsonBtn").addEventListener("click", exportJson)
    $("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (file) handleImportJson(file)
    })
    $("reseedSampleBtn").addEventListener("click", handleReseedSample)
    $("resetAllBtn").addEventListener("click", handleResetAll)
  }

  // Boot
  loadInitialState()
  bindEvents()
  renderAll()
  initFolderHandle()
})()
