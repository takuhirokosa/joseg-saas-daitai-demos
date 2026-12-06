;(() => {
  "use strict"

  const STORAGE_KEY = "orangemail_daitai_board_v1"
  const IDB_NAME = "orangemail_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "orangemail-board-data.json"

  const STATUS_LABELS = {
    active: "配信中",
    completed: "配信完了",
    converted: "商談・成約",
    stopped: "配信停止",
  }

  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))

  let state = {
    version: 1,
    scenarios: [],
    tags: [],
    readers: [],
  }

  let editingReaderId = null
  let editingScenarioId = null
  let editingTagId = null

  const filters = {
    keyword: "",
    scenarioId: "all",
    status: "all",
    tag: "all",
  }

  let fsDirHandle = null
  let fsPendingHandle = null
  let lastSavedAt = ""
  let toastTimer = null

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
  }

  function formatDateTime(date) {
    return `${formatDate(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  }

  function offsetDays(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return formatDate(d)
  }

  function createSeedState() {
    return {
      version: 1,
      scenarios: [
        {
          id: "SC-001",
          name: "無料PDF資料請求後 7日間ステップ",
          steps: 7,
          interval: "登録直後〜毎日 18:00",
          goal: "無料オンライン相談の予約獲得",
          outline:
            "1通目:資料URL案内 / 2通目:導入失敗3選 / 3通目:中小企業の削減事例 / 5通目:よくある質問 / 7通目:個別相談案内",
        },
        {
          id: "SC-002",
          name: "展示会・名刺交換フォロー 5通ステップ",
          steps: 5,
          interval: "翌日・3日後・7日後・14日後・21日後",
          goal: "デモ画面案内＆ヒアリング設定",
          outline:
            "1通目:名刺交換お礼 / 2通目:当日人気だった事例 / 3通目:費用シミュレーション / 4通目:導入スケジュール / 5通目:相談窓口",
        },
        {
          id: "SC-003",
          name: "既存クライアント向け 定着サポート（6通）",
          steps: 6,
          interval: "契約初月〜毎月第2火曜 10:00",
          goal: "定着率向上＆追加オプション提案",
          outline:
            "1通目:初期設定ガイド / 2通目:現場でよくあるつまずき / 3通目:活用テンプレート / 6通目:半年振り返り案内",
        },
      ],
      tags: [
        { id: "TAG-001", name: "法人経営者", desc: "代表取締役・役員クラスの決裁者" },
        { id: "TAG-002", name: "資料請求", desc: "無料PDF・比較表をダウンロード済" },
        { id: "TAG-003", name: "クリック高", desc: "事例リンクを2回以上クリックした高関心層" },
        { id: "TAG-004", name: "展示会名刺", desc: "リアル展示会・商談会で名刺交換" },
        { id: "TAG-005", name: "既存顧客", desc: "保守・サポート契約中の取引先" },
      ],
      readers: [
        {
          id: "RD-001",
          name: "松本 健太郎",
          company: "株式会社あさひ建装",
          email: "matsumoto@asahi-kenso.example",
          scenarioId: "SC-001",
          status: "active",
          step: 4,
          source: "無料PDF資料請求",
          tags: "法人経営者, 資料請求, クリック高",
          registeredAt: offsetDays(-5),
          memo: "3通目の削減事例URLを2回クリック。5通目配信後に個別連絡を入れる予定。",
        },
        {
          id: "RD-002",
          name: "藤本 理恵",
          company: "さくら会計事務所",
          email: "fujimoto@sakura-tax.example",
          scenarioId: "SC-001",
          status: "converted",
          step: 7,
          source: "ブログ記事内フォーム",
          tags: "法人経営者, 資料請求",
          registeredAt: offsetDays(-14),
          memo: "7通目から無料オンライン相談を予約。顧問先向け台帳の自社化を検討中。",
        },
        {
          id: "RD-003",
          name: "岡田 俊介",
          company: "名駅フードサービス株式会社",
          email: "okada@meieki-food.example",
          scenarioId: "SC-002",
          status: "active",
          step: 2,
          source: "名古屋DX展示会",
          tags: "展示会名刺, クリック高",
          registeredAt: offsetDays(-3),
          memo: "展示会ブースで店舗シフト・メルマガ運用費の相談あり。デモ画面URLに関心。",
        },
        {
          id: "RD-004",
          name: "井上 美紀",
          company: "合同会社みどり商事",
          email: "inoue@midori-shoji.example",
          scenarioId: "SC-003",
          status: "completed",
          step: 6,
          source: "既存クライアント",
          tags: "既存顧客",
          registeredAt: offsetDays(-45),
          memo: "定着サポート全6通完了。社内定着が進んでおり来月の別部署展開をヒアリング予定。",
        },
        {
          id: "RD-005",
          name: "吉田 裕也",
          company: "東海精密加工株式会社",
          email: "yoshida@tokai-seimitsu.example",
          scenarioId: "SC-002",
          status: "active",
          step: 1,
          source: "商工会議所セミナー",
          tags: "展示会名刺, 法人経営者",
          registeredAt: offsetDays(-1),
          memo: "セミナー後のアンケートでステップメール設計に興味ありと回答。",
        },
        {
          id: "RD-006",
          name: "加藤 智子",
          company: "アトリエ陽だまり",
          email: "kato@hidamari-design.example",
          scenarioId: "SC-001",
          status: "stopped",
          step: 3,
          source: "SNS告知",
          tags: "資料請求",
          registeredAt: offsetDays(-18),
          memo: "本人より配信停止リクエスト受領。配信対象外として記録済み。",
        },
      ],
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function generateId(prefix, list) {
    let maxNum = 0
    const regex = new RegExp(`^${prefix}-(\\d+)$`)
    for (const row of list) {
      const m = String(row.id || "").match(regex)
      if (m) {
        const num = Number(m[1])
        if (num > maxNum) maxNum = num
      }
    }
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3000)
  }

  function splitTags(str) {
    return String(str || "")
      .split(/[,、]/)
      .map((t) => t.trim())
      .filter(Boolean)
  }

  function normalizeState(raw) {
    const scenarios = Array.isArray(raw?.scenarios)
      ? raw.scenarios
          .filter((s) => s && typeof s.name === "string" && s.name.trim())
          .map((s, idx) => ({
            id:
              typeof s.id === "string" && s.id.trim()
                ? s.id.trim()
                : `SC-${String(idx + 1).padStart(3, "0")}`,
            name: s.name.trim(),
            steps: Math.max(1, Number(s.steps) || 5),
            interval: typeof s.interval === "string" ? s.interval.trim() : "",
            goal: typeof s.goal === "string" ? s.goal.trim() : "",
            outline: typeof s.outline === "string" ? s.outline.trim() : "",
          }))
      : []

    const tags = Array.isArray(raw?.tags)
      ? raw.tags
          .filter((t) => t && typeof t.name === "string" && t.name.trim())
          .map((t, idx) => ({
            id:
              typeof t.id === "string" && t.id.trim()
                ? t.id.trim()
                : `TAG-${String(idx + 1).padStart(3, "0")}`,
            name: t.name.trim(),
            desc: typeof t.desc === "string" ? t.desc.trim() : "",
          }))
      : []

    const readers = Array.isArray(raw?.readers)
      ? raw.readers
          .filter((r) => r && typeof r.name === "string" && r.name.trim())
          .map((r, idx) => ({
            id:
              typeof r.id === "string" && r.id.trim()
                ? r.id.trim()
                : `RD-${String(idx + 1).padStart(3, "0")}`,
            name: r.name.trim(),
            company: typeof r.company === "string" ? r.company.trim() : "",
            email: typeof r.email === "string" ? r.email.trim() : "",
            scenarioId: typeof r.scenarioId === "string" ? r.scenarioId.trim() : "",
            status: VALID_STATUSES.has(r.status) ? r.status : "active",
            step: Math.max(1, Number(r.step) || 1),
            source: typeof r.source === "string" ? r.source.trim() : "",
            tags: typeof r.tags === "string" ? r.tags.trim() : "",
            registeredAt:
              typeof r.registeredAt === "string" && r.registeredAt ? r.registeredAt : offsetDays(0),
            memo: typeof r.memo === "string" ? r.memo : "",
          }))
      : []

    return { version: 1, scenarios, tags, readers }
  }

  // --- IndexedDB for File System Access API ---
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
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

  async function idbSetHandle(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  }

  async function idbGetHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly")
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => {
        db.close()
        resolve(req.result || null)
      }
      req.onerror = () => {
        db.close()
        reject(req.error)
      }
    })
  }

  async function idbClearHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  }

  function isFsSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function writeStateToFolder(handle) {
    const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function readStateFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: false })
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  function saveLocalOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatDateTime(new Date())
    } catch {
      // Ignore quota errors
    }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        state = createSeedState()
        saveLocalOnly()
        return
      }
      state = normalizeState(JSON.parse(raw))
    } catch {
      state = createSeedState()
      saveLocalOnly()
    }
  }

  async function saveState() {
    saveLocalOnly()
    if (fsDirHandle) {
      try {
        await writeStateToFolder(fsDirHandle)
        lastSavedAt = formatDateTime(new Date())
      } catch {
        fsPendingHandle = fsDirHandle
        fsDirHandle = null
        showToast(
          "フォルダへの自動保存に失敗しました。再接続してください（localStorageには保存済み）",
        )
      }
    }
    renderStorageStatus()
  }

  async function restoreSavedFolderHandle() {
    if (!isFsSupported()) {
      renderStorageStatus()
      return
    }
    try {
      const handle = await idbGetHandle()
      if (!handle) {
        renderStorageStatus()
        return
      }
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsDirHandle = handle
        fsPendingHandle = null
        const folderState = await readStateFromFolder(handle)
        if (folderState) {
          state = folderState
          saveLocalOnly()
          renderAll()
        }
      } else {
        fsPendingHandle = handle
        fsDirHandle = null
      }
    } catch {
      fsDirHandle = null
      fsPendingHandle = null
    }
    renderStorageStatus()
  }

  async function connectFolder() {
    if (!isFsSupported()) {
      showToast("お使いのブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で動作します）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const existing = await readStateFromFolder(handle)
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダ「${handle.name}」に既存データ（${DATA_FILENAME}）が見つかりました。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データで上書き保存する`,
        )
        if (shouldLoad) {
          state = existing
          resetAllEditStates()
        }
      }
      fsDirHandle = handle
      fsPendingHandle = null
      await idbSetHandle(handle)
      await saveState()
      renderAll()
      showToast(`フォルダ「${handle.name}」への自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!fsPendingHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsPendingHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsDirHandle = fsPendingHandle
        fsPendingHandle = null
        const folderState = await readStateFromFolder(fsDirHandle)
        if (folderState) {
          const shouldLoad = window.confirm(
            `フォルダ「${fsDirHandle.name}」のデータ（${DATA_FILENAME}）を読み込みますか？\n\nOK：フォルダのデータを読み込む\nキャンセル：現在の画面データで上書き保存する`,
          )
          if (shouldLoad) {
            state = folderState
            resetAllEditStates()
          }
        }
        await saveState()
        renderAll()
        showToast(`フォルダ「${fsDirHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "フォルダ自動保存の連携を解除して、ブラウザ内保存（localStorage）のみに戻しますか？",
      )
    ) {
      return
    }
    fsDirHandle = null
    fsPendingHandle = null
    try {
      await idbClearHandle()
    } catch {
      // Ignore
    }
    renderStorageStatus()
    showToast("フォルダ連携を解除しました（localStorageへ保存継続）")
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

  function getScenarioById(id) {
    return state.scenarios.find((s) => s.id === id)
  }

  function renderStorageStatus() {
    const bar = document.getElementById("storage-bar")
    const barText = document.getElementById("storage-status-text")
    const btnBarConnect = document.getElementById("btn-bar-connect")
    const btnBarReconnect = document.getElementById("btn-bar-reconnect")

    const dataStatus = document.getElementById("data-fs-status")
    const btnFsConnect = document.getElementById("btn-fs-connect")
    const btnFsReconnect = document.getElementById("btn-fs-reconnect")
    const btnFsDisconnect = document.getElementById("btn-fs-disconnect")

    bar.classList.remove("is-connected", "is-reconnect")
    const timeSuffix = lastSavedAt ? `（最終保存: ${lastSavedAt}）` : ""

    if (!isFsSupported()) {
      const msg = `保存先: ブラウザ内保存（localStorage）※フォルダ自動保存非対応ブラウザ ${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.classList.add("hidden")
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
      return
    }

    if (fsDirHandle) {
      bar.classList.add("is-connected")
      const msg = `保存先: PCフォルダ自動保存中「${fsDirHandle.name}/${DATA_FILENAME}」${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.classList.remove("hidden")
      btnFsConnect.textContent = "保存フォルダを変更"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else if (fsPendingHandle) {
      bar.classList.add("is-reconnect")
      const msg = `保存先: ブラウザ内保存（前回フォルダ「${fsPendingHandle.name}」への再接続待ち）${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnFsConnect.classList.remove("hidden")
      btnFsConnect.textContent = "別のフォルダを選択"
      btnFsReconnect.classList.remove("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else {
      const msg = `保存先: ブラウザ内保存（localStorage）${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.classList.remove("hidden")
      btnFsConnect.textContent = "保存フォルダを選択"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
    }
  }

  function renderSelects() {
    const filterSel = document.getElementById("filter-scenario")
    const formSel = document.getElementById("r-scenario")
    const prevFilter = filterSel.value
    const prevForm = formSel.value

    filterSel.innerHTML =
      `<option value="all">すべてのシナリオ</option>` +
      state.scenarios
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")

    if (state.scenarios.length === 0) {
      formSel.innerHTML = `<option value="">（シナリオ未登録）</option>`
    } else {
      formSel.innerHTML = state.scenarios
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
    }

    if (prevFilter && [...filterSel.options].some((o) => o.value === prevFilter)) {
      filterSel.value = prevFilter
    }
    if (prevForm && [...formSel.options].some((o) => o.value === prevForm)) {
      formSel.value = prevForm
    }
  }

  function renderTagChips() {
    const container = document.getElementById("tag-chips")
    const tagNames = new Set(state.tags.map((t) => t.name))
    state.readers.forEach((r) => splitTags(r.tags).forEach((t) => tagNames.add(t)))

    const chips = [
      `<button type="button" class="chip-btn ${filters.tag === "all" ? "active" : ""}" data-chip-tag="all">すべてのタグ</button>`,
    ]
    for (const name of tagNames) {
      const active = filters.tag === name ? "active" : ""
      chips.push(
        `<button type="button" class="chip-btn ${active}" data-chip-tag="${escapeHtml(name)}">#${escapeHtml(name)}</button>`,
      )
    }
    container.innerHTML = chips.join("")
  }

  function renderKpis() {
    const total = state.readers.length
    const active = state.readers.filter((r) => r.status === "active").length
    const done = state.readers.filter(
      (r) => r.status === "completed" || r.status === "converted",
    ).length
    const stopped = state.readers.filter((r) => r.status === "stopped").length

    document.getElementById("kpi-total").textContent = `${total}名`
    document.getElementById("kpi-active").textContent = `${active}名`
    document.getElementById("kpi-done").textContent = `${done}名`
    document.getElementById("kpi-stopped").textContent = `${stopped}名`
  }

  function renderReaderList() {
    const kw = filters.keyword.trim().toLowerCase()
    const filtered = state.readers.filter((r) => {
      if (filters.scenarioId !== "all" && r.scenarioId !== filters.scenarioId) return false
      if (filters.status !== "all" && r.status !== filters.status) return false
      if (filters.tag !== "all") {
        const readerTags = splitTags(r.tags)
        if (!readerTags.includes(filters.tag)) return false
      }
      if (kw) {
        const hay =
          `${r.id} ${r.name} ${r.company} ${r.email} ${r.tags} ${r.source} ${r.memo}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    document.getElementById("list-count-text").textContent =
      `${filtered.length}名を表示中（全${state.readers.length}名）`

    const container = document.getElementById("reader-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する読者が見つかりません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((r) => {
        const sc = getScenarioById(r.scenarioId)
        const totalSteps = sc ? sc.steps : 7
        const tagsHtml = splitTags(r.tags)
          .map((t) => `<span class="badge badge-tag">#${escapeHtml(t)}</span>`)
          .join("")

        return `
        <article class="record-card status-${escapeHtml(r.status)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(r.id)}</div>
              <h3 class="record-title">${escapeHtml(r.name)}${r.company ? `（${escapeHtml(r.company)}）` : ""}</h3>
              <div class="record-sub">${escapeHtml(r.email)}</div>
            </div>
            <div class="record-badges">
              <span class="badge badge-status-${escapeHtml(r.status)}">${escapeHtml(STATUS_LABELS[r.status] || r.status)}</span>
              <span class="badge badge-accent">${escapeHtml(r.step)} / ${totalSteps}通目</span>
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">割当シナリオ</span>
              <span class="meta-value">${escapeHtml(sc ? sc.name : "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">登録経路</span>
              <span class="meta-value">${escapeHtml(r.source || "未記入")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">登録日</span>
              <span class="meta-value">${escapeHtml(r.registeredAt || "-")}</span>
            </div>
          </div>

          ${tagsHtml ? `<div class="tag-row">${tagsHtml}</div>` : ""}
          ${r.memo ? `<div class="record-memo">${escapeHtml(r.memo)}</div>` : ""}

          <div class="record-footer">
            <button type="button" class="btn btn-sm btn-primary" data-advance-reader="${escapeHtml(r.id)}">
              次のステップへ進める
            </button>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-reader="${escapeHtml(r.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-reader="${escapeHtml(r.id)}">削除</button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("scenario-count-badge").textContent = `${state.scenarios.length}本`
    document.getElementById("tag-count-badge").textContent = `${state.tags.length}件`

    const scList = document.getElementById("scenario-list")
    if (state.scenarios.length === 0) {
      scList.innerHTML = `<div class="empty-state compact">ステップシナリオがまだ登録されていません。</div>`
    } else {
      scList.innerHTML = state.scenarios
        .map((s) => {
          const assigned = state.readers.filter((r) => r.scenarioId === s.id).length
          return `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(s.name)}（全${escapeHtml(s.steps)}通／割当${assigned}名）</span>
              <span class="master-desc">間隔: ${escapeHtml(s.interval || "未設定")} ／ ゴール: ${escapeHtml(s.goal || "未設定")}</span>
              ${s.outline ? `<span class="master-desc">骨子: ${escapeHtml(s.outline)}</span>` : ""}
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-scenario="${escapeHtml(s.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-scenario="${escapeHtml(s.id)}">削除</button>
            </div>
          </div>`
        })
        .join("")
    }

    const tagList = document.getElementById("tag-list")
    if (state.tags.length === 0) {
      tagList.innerHTML = `<div class="empty-state compact">読者タグがまだ登録されていません。</div>`
    } else {
      tagList.innerHTML = state.tags
        .map((t) => {
          const used = state.readers.filter((r) => splitTags(r.tags).includes(t.name)).length
          return `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">#${escapeHtml(t.name)}（付与 ${used}名）</span>
              <span class="master-desc">${escapeHtml(t.desc || "説明なし")}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-tag="${escapeHtml(t.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-tag="${escapeHtml(t.id)}">削除</button>
            </div>
          </div>`
        })
        .join("")
    }
  }

  function renderAll() {
    renderSelects()
    renderTagChips()
    renderKpis()
    renderReaderList()
    renderMasters()
    renderStorageStatus()
  }

  function resetReaderForm() {
    editingReaderId = null
    document.getElementById("reader-form").reset()
    document.getElementById("r-id").value = ""
    document.getElementById("r-step").value = "1"
    document.getElementById("form-heading").textContent = "新規読者の登録"
    document.getElementById("btn-submit-reader").textContent = "この内容で保存する"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function resetScenarioForm() {
    editingScenarioId = null
    document.getElementById("scenario-form").reset()
    document.getElementById("sc-edit-id").value = ""
    document.getElementById("sc-steps").value = "7"
    document.getElementById("scenario-edit-banner").classList.add("hidden")
    document.getElementById("btn-scenario-submit").textContent = "シナリオを追加"
  }

  function resetTagForm() {
    editingTagId = null
    document.getElementById("tag-form").reset()
    document.getElementById("tag-edit-id").value = ""
    document.getElementById("tag-edit-banner").classList.add("hidden")
    document.getElementById("btn-tag-submit").textContent = "タグを追加"
  }

  function resetAllEditStates() {
    resetReaderForm()
    resetScenarioForm()
    resetTagForm()
  }

  // --- Event bindings ---
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("btn-header-new").addEventListener("click", () => {
    resetReaderForm()
    switchTab("form")
  })

  document.getElementById("btn-list-new").addEventListener("click", () => {
    resetReaderForm()
    switchTab("form")
  })

  document.getElementById("btn-bar-data").addEventListener("click", () => switchTab("data"))
  document.getElementById("btn-bar-connect").addEventListener("click", connectFolder)
  document.getElementById("btn-bar-reconnect").addEventListener("click", reconnectFolder)
  document.getElementById("btn-fs-connect").addEventListener("click", connectFolder)
  document.getElementById("btn-fs-reconnect").addEventListener("click", reconnectFolder)
  document.getElementById("btn-fs-disconnect").addEventListener("click", disconnectFolder)

  document.getElementById("filter-keyword").addEventListener("input", (e) => {
    filters.keyword = e.target.value
    renderReaderList()
  })

  document.getElementById("filter-scenario").addEventListener("change", (e) => {
    filters.scenarioId = e.target.value
    renderReaderList()
  })

  document.getElementById("filter-status").addEventListener("change", (e) => {
    filters.status = e.target.value
    renderReaderList()
  })

  document.getElementById("tag-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("button[data-chip-tag]")
    if (!chip) return
    filters.tag = chip.dataset.chipTag
    renderTagChips()
    renderReaderList()
  })

  document.getElementById("btn-reset-filters").addEventListener("click", () => {
    filters.keyword = ""
    filters.scenarioId = "all"
    filters.status = "all"
    filters.tag = "all"
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-scenario").value = "all"
    document.getElementById("filter-status").value = "all"
    renderTagChips()
    renderReaderList()
  })

  document.getElementById("reader-list").addEventListener("click", async (e) => {
    const advBtn = e.target.closest("button[data-advance-reader]")
    if (advBtn) {
      const reader = state.readers.find((r) => r.id === advBtn.dataset.advanceReader)
      if (!reader) return
      const sc = getScenarioById(reader.scenarioId)
      const maxSteps = sc ? sc.steps : 7
      if (reader.step < maxSteps) {
        reader.step += 1
        if (reader.step >= maxSteps && reader.status === "active") {
          reader.status = "completed"
        }
        await saveState()
        renderAll()
        showToast(`${reader.name}さんのステップを${reader.step}通目へ進めました`)
      } else {
        showToast("すでに最終ステップに到達しています")
      }
      return
    }

    const editBtn = e.target.closest("button[data-edit-reader]")
    if (editBtn) {
      const r = state.readers.find((row) => row.id === editBtn.dataset.editReader)
      if (!r) return
      editingReaderId = r.id
      renderSelects()
      document.getElementById("r-id").value = r.id
      document.getElementById("r-name").value = r.name
      document.getElementById("r-company").value = r.company || ""
      document.getElementById("r-email").value = r.email
      document.getElementById("r-scenario").value = r.scenarioId
      document.getElementById("r-status").value = r.status
      document.getElementById("r-step").value = r.step
      document.getElementById("r-source").value = r.source || ""
      document.getElementById("r-tags").value = r.tags || ""
      document.getElementById("r-memo").value = r.memo || ""
      document.getElementById("form-heading").textContent = "読者情報の編集"
      document.getElementById("btn-submit-reader").textContent = "変更を保存する"
      document.getElementById("form-edit-banner-text").textContent = `編集中: ${r.id} ${r.name}`
      document.getElementById("form-edit-banner").classList.remove("hidden")
      switchTab("form")
      return
    }

    const delBtn = e.target.closest("button[data-delete-reader]")
    if (delBtn) {
      const idx = state.readers.findIndex((row) => row.id === delBtn.dataset.deleteReader)
      if (idx === -1) return
      const target = state.readers[idx]
      if (!window.confirm(`読者「${target.name}」さんを削除してよろしいですか？`)) return
      state.readers.splice(idx, 1)
      if (editingReaderId === target.id) resetReaderForm()
      await saveState()
      renderAll()
      showToast("読者を削除しました")
    }
  })

  document.getElementById("reader-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const name = document.getElementById("r-name").value.trim()
    const email = document.getElementById("r-email").value.trim()
    if (!name || !email) {
      showToast("読者氏名とメールアドレスは必須入力です")
      return
    }
    const payload = {
      id: editingReaderId || generateId("RD", state.readers),
      name,
      company: document.getElementById("r-company").value.trim(),
      email,
      scenarioId: document.getElementById("r-scenario").value,
      status: document.getElementById("r-status").value,
      step: Math.max(1, Number(document.getElementById("r-step").value) || 1),
      source: document.getElementById("r-source").value.trim(),
      tags: document.getElementById("r-tags").value.trim(),
      memo: document.getElementById("r-memo").value.trim(),
      registeredAt: offsetDays(0),
    }

    if (editingReaderId) {
      const idx = state.readers.findIndex((r) => r.id === editingReaderId)
      if (idx !== -1) {
        payload.registeredAt = state.readers[idx].registeredAt
        state.readers[idx] = payload
      }
      showToast("読者情報を更新しました")
    } else {
      state.readers.unshift(payload)
      showToast("新規読者を登録しました")
    }
    await saveState()
    resetReaderForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("btn-reset-form").addEventListener("click", resetReaderForm)
  document.getElementById("btn-cancel-edit").addEventListener("click", resetReaderForm)

  // Scenario master events
  document.getElementById("scenario-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const name = document.getElementById("sc-name").value.trim()
    if (!name) {
      showToast("シナリオ名を入力してください")
      return
    }
    const payload = {
      id: editingScenarioId || generateId("SC", state.scenarios),
      name,
      steps: Math.max(1, Number(document.getElementById("sc-steps").value) || 5),
      interval: document.getElementById("sc-interval").value.trim(),
      goal: document.getElementById("sc-goal").value.trim(),
      outline: document.getElementById("sc-outline").value.trim(),
    }
    if (editingScenarioId) {
      const idx = state.scenarios.findIndex((s) => s.id === editingScenarioId)
      if (idx !== -1) state.scenarios[idx] = payload
      showToast("シナリオを更新しました")
    } else {
      state.scenarios.push(payload)
      showToast("ステップシナリオを追加しました")
    }
    await saveState()
    resetScenarioForm()
    renderAll()
  })

  document.getElementById("btn-scenario-cancel").addEventListener("click", resetScenarioForm)

  document.getElementById("scenario-list").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("button[data-edit-scenario]")
    if (editBtn) {
      const s = state.scenarios.find((row) => row.id === editBtn.dataset.editScenario)
      if (!s) return
      editingScenarioId = s.id
      document.getElementById("sc-edit-id").value = s.id
      document.getElementById("sc-name").value = s.name
      document.getElementById("sc-steps").value = s.steps
      document.getElementById("sc-interval").value = s.interval || ""
      document.getElementById("sc-goal").value = s.goal || ""
      document.getElementById("sc-outline").value = s.outline || ""
      document.getElementById("scenario-edit-banner-text").textContent = `編集中: ${s.name}`
      document.getElementById("scenario-edit-banner").classList.remove("hidden")
      document.getElementById("btn-scenario-submit").textContent = "シナリオを更新"
      return
    }

    const delBtn = e.target.closest("button[data-delete-scenario]")
    if (delBtn) {
      const idx = state.scenarios.findIndex((row) => row.id === delBtn.dataset.deleteScenario)
      if (idx === -1) return
      const target = state.scenarios[idx]
      if (!window.confirm(`シナリオ「${target.name}」を削除しますか？`)) return
      state.scenarios.splice(idx, 1)
      if (editingScenarioId === target.id) resetScenarioForm()
      await saveState()
      renderAll()
      showToast("シナリオを削除しました")
    }
  })

  // Tag master events
  document.getElementById("tag-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const name = document.getElementById("tag-name").value.trim()
    const desc = document.getElementById("tag-desc").value.trim()
    if (!name) {
      showToast("タグ名を入力してください")
      return
    }
    if (editingTagId) {
      const t = state.tags.find((row) => row.id === editingTagId)
      if (t) {
        t.name = name
        t.desc = desc
      }
      showToast("タグを更新しました")
    } else {
      state.tags.push({ id: generateId("TAG", state.tags), name, desc })
      showToast("タグを追加しました")
    }
    await saveState()
    resetTagForm()
    renderAll()
  })

  document.getElementById("btn-tag-cancel").addEventListener("click", resetTagForm)

  document.getElementById("tag-list").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("button[data-edit-tag]")
    if (editBtn) {
      const t = state.tags.find((row) => row.id === editBtn.dataset.editTag)
      if (!t) return
      editingTagId = t.id
      document.getElementById("tag-edit-id").value = t.id
      document.getElementById("tag-name").value = t.name
      document.getElementById("tag-desc").value = t.desc || ""
      document.getElementById("tag-edit-banner-text").textContent = `編集中: #${t.name}`
      document.getElementById("tag-edit-banner").classList.remove("hidden")
      document.getElementById("btn-tag-submit").textContent = "タグを更新"
      return
    }

    const delBtn = e.target.closest("button[data-delete-tag]")
    if (delBtn) {
      const idx = state.tags.findIndex((row) => row.id === delBtn.dataset.deleteTag)
      if (idx === -1) return
      const target = state.tags[idx]
      if (!window.confirm(`タグ「#${target.name}」をマスタから削除しますか？`)) return
      state.tags.splice(idx, 1)
      if (editingTagId === target.id) resetTagForm()
      if (filters.tag === target.name) filters.tag = "all"
      await saveState()
      renderAll()
      showToast("タグを削除しました")
    }
  })

  // Export / Import / Reset
  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const headers = [
      "ID",
      "氏名",
      "会社名",
      "メールアドレス",
      "割当シナリオ",
      "ステータス",
      "現在通目",
      "登録経路",
      "付与タグ",
      "登録日",
      "メモ",
    ]
    const rows = state.readers.map((r) => {
      const sc = getScenarioById(r.scenarioId)
      return [
        r.id,
        r.name,
        r.company,
        r.email,
        sc ? sc.name : "",
        STATUS_LABELS[r.status] || r.status,
        r.step,
        r.source,
        r.tags,
        r.registeredAt,
        r.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `orangemail-board-${formatDate(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `orangemail-board-backup-${formatDate(new Date())}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを保存しました")
  })

  document.getElementById("input-import-json").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!parsed || !Array.isArray(parsed.readers)) throw new Error("invalid")
        if (!window.confirm("選択したJSONファイルのデータで現在の内容を上書き復元しますか？")) {
          e.target.value = ""
          return
        }
        state = normalizeState(parsed)
        resetAllEditStates()
        await saveState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONファイルの形式が正しくありません")
      }
      e.target.value = ""
    }
    reader.readAsText(file)
  })

  document.getElementById("btn-reseed-sample").addEventListener("click", async () => {
    if (!window.confirm("現在のデータを初期サンプルデータ（6件）で上書きしてよろしいですか？")) {
      return
    }
    state = createSeedState()
    resetAllEditStates()
    await saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  })

  document.getElementById("btn-reset-all").addEventListener("click", async () => {
    if (
      !window.confirm(
        "登録済みの読者データ・ステップシナリオ・タグマスタをすべて削除して0件に初期化しますか？",
      )
    ) {
      return
    }
    state = { version: 1, scenarios: [], tags: [], readers: [] }
    resetAllEditStates()
    await saveState()
    renderAll()
    showToast("全データを初期化しました")
  })

  loadLocalState()
  resetReaderForm()
  renderAll()
  restoreSavedFolderHandle()
})()
