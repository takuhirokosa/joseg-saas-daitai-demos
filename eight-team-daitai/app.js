;(() => {
  "use strict"

  const STORAGE_KEY = "eight_team_daitai_state_v1"
  const FS_DB_NAME = "eight_team_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILE_NAME = "eight-team-daitai-data.json"

  const FOLLOW_STATUSES = ["未連絡", "お礼済", "商談化", "定期連絡"]

  const state = {
    contacts: [],
    tags: [],
    holders: [],
    activeTab: "list",
    filters: {
      search: "",
      tag: "",
      holder: "",
      follow: "",
    },
    editingId: null,
    fs: {
      supported: typeof window !== "undefined" && typeof window.showDirectoryPicker === "function",
      handle: null,
      connected: false,
      needsReconnect: false,
      folderName: "",
      lastSavedAt: "",
    },
  }

  let toastTimer = null

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatDateYmd(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, "0")
    const d = String(date.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function getDayOffsetDate(offset) {
    const d = new Date()
    d.setDate(d.getDate() + offset)
    return formatDateYmd(d)
  }

  function getNowIso() {
    return new Date().toISOString()
  }

  function formatShortTime(iso) {
    if (!iso) return ""
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ""
    return d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  function createSeedData() {
    const nowIso = getNowIso()
    return {
      tags: ["決裁者・役員", "展示会リード", "既存取引先", "紹介・士業", "協業パートナー"],
      holders: [
        { id: "H-001", name: "高田 誠一", dept: "法人営業部 部長" },
        { id: "H-002", name: "佐藤 翔太", dept: "フィールド営業" },
        { id: "H-003", name: "鈴木 彩香", dept: "インサイドセールス" },
      ],
      contacts: [
        {
          id: "ET-001",
          company: "株式会社東海精密パーツ",
          name: "高橋 健一",
          department: "代表取締役",
          tag: "決裁者・役員",
          email: "k.takahashi@tokai-seimitsu.example.jp",
          phone: "052-555-1201",
          holder: "高田 誠一",
          channel: "展示会・イベント",
          exchangeDate: getDayOffsetDate(-3),
          followStatus: "未連絡",
          optin: "可",
          address: "愛知県名古屋市熱田区",
          memo: "名古屋製造DX展ブースで名刺交換。協力会社との図面・検査表の共有をExcelから移行したいとのこと。今週中にお礼メール＋事例送付予定。",
          updatedAt: nowIso,
        },
        {
          id: "ET-002",
          company: "有限会社さくら物流サービス",
          name: "中村 浩司",
          department: "専務取締役",
          tag: "既存取引先",
          email: "nakamura@sakura-butsuryu.example.jp",
          phone: "045-312-8840",
          holder: "高田 誠一",
          channel: "訪問商談",
          exchangeDate: getDayOffsetDate(-28),
          followStatus: "商談化",
          optin: "可",
          address: "神奈川県横浜市鶴見区",
          memo: "配車日報のデジタル化を継続支援中。来期に倉庫在庫の簡易台帳も相談したいと打診あり。",
          updatedAt: nowIso,
        },
        {
          id: "ET-003",
          company: "医療法人みらい歯科クリニック",
          name: "小林 恵理",
          department: "理事長・院長",
          tag: "決裁者・役員",
          email: "e.kobayashi@mirai-dental.example.jp",
          phone: "06-6123-4590",
          holder: "鈴木 彩香",
          channel: "オンライン商談・ウェビナー",
          exchangeDate: getDayOffsetDate(-11),
          followStatus: "お礼済",
          optin: "可",
          address: "大阪府大阪市中央区",
          memo: "歯科経営ウェビナー後の個別相談で接点。スタッフシフト表と技工物管理を一本化したい意向。",
          updatedAt: nowIso,
        },
        {
          id: "ET-004",
          company: "株式会社北斗リフォーム工芸",
          name: "渡辺 隆史",
          department: "営業部 課長",
          tag: "展示会リード",
          email: "watanabe@hokuto-reform.example.jp",
          phone: "011-222-7765",
          holder: "佐藤 翔太",
          channel: "展示会・イベント",
          exchangeDate: getDayOffsetDate(-2),
          followStatus: "未連絡",
          optin: "不可",
          address: "北海道札幌市白石区",
          memo: "現場写真と見積書の紐づけに課題あり。営業6名分の名刺共有ツールも月額見直し中。メルマガは不要。",
          updatedAt: nowIso,
        },
        {
          id: "ET-005",
          company: "みなと社会保険労務士法人",
          name: "木村 智子",
          department: "代表社員・特定社労士",
          tag: "紹介・士業",
          email: "kimura@minato-sr.example.jp",
          phone: "03-6789-3321",
          holder: "高田 誠一",
          channel: "紹介・代理店",
          exchangeDate: getDayOffsetDate(-19),
          followStatus: "定期連絡",
          optin: "可",
          address: "東京都港区芝大門",
          memo: "顧問先の中小企業からバックオフィスDX相談が多い。四半期ごとに情報交換を実施中。",
          updatedAt: nowIso,
        },
        {
          id: "ET-006",
          company: "株式会社あさひ食品パッケージ",
          name: "森田 達也",
          department: "業務管理部 係長",
          tag: "協業パートナー",
          email: "morita@asahi-pack.example.jp",
          phone: "092-711-5432",
          holder: "佐藤 翔太",
          channel: "問い合わせ",
          exchangeDate: getDayOffsetDate(-6),
          followStatus: "商談化",
          optin: "可",
          address: "福岡県福岡市博多区",
          memo: "受注CSV整形と顧客別納品履歴の共有についてデモ希望。次回オンライン打合せに部長も同席予定。",
          updatedAt: nowIso,
        },
      ],
    }
  }

  function normalizeDataset(raw) {
    const seed = createSeedData()
    const nowIso = getNowIso()
    const tags =
      Array.isArray(raw?.tags) && raw.tags.length > 0
        ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
        : seed.tags
    const holders =
      Array.isArray(raw?.holders) && raw.holders.length > 0
        ? raw.holders
            .map((h, i) =>
              typeof h === "string"
                ? { id: `H-${String(i + 1).padStart(3, "0")}`, name: h.trim(), dept: "" }
                : {
                    id: String(h?.id || `H-${String(i + 1).padStart(3, "0")}`),
                    name: String(h?.name || "").trim(),
                    dept: String(h?.dept || "").trim(),
                  },
            )
            .filter((h) => h.name)
        : seed.holders
    const rawContacts = Array.isArray(raw?.contacts) ? raw.contacts : []
    const contacts = rawContacts.map((c, idx) => ({
      id: String(c?.id || `ET-${String(idx + 1).padStart(3, "0")}`),
      company: String(c?.company || "").trim(),
      name: String(c?.name || "").trim(),
      department: String(c?.department || "").trim(),
      tag: String(c?.tag || tags[0] || "未分類").trim(),
      email: String(c?.email || "").trim(),
      phone: String(c?.phone || "").trim(),
      holder: String(c?.holder || holders[0]?.name || "").trim(),
      channel: String(c?.channel || "展示会・イベント").trim(),
      exchangeDate: String(c?.exchangeDate || formatDateYmd(new Date())),
      followStatus: FOLLOW_STATUSES.includes(c?.followStatus) ? c.followStatus : "未連絡",
      optin: c?.optin === "不可" ? "不可" : "可",
      address: String(c?.address || "").trim(),
      memo: String(c?.memo || "").trim(),
      updatedAt: String(c?.updatedAt || nowIso),
    }))
    return { contacts, tags, holders }
  }

  /* ---------- IndexedDB for File System Access API ---------- */

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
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
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore
    }
  }

  async function loadHandleFromDb() {
    try {
      const db = await openHandleDb()
      const handle = await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
      db.close()
      return handle
    } catch {
      return null
    }
  }

  async function clearHandleFromDb() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore
    }
  }

  /* ---------- Persistence ---------- */

  function getSerializablePayload() {
    return {
      version: 1,
      updatedAt: getNowIso(),
      contacts: state.contacts,
      tags: state.tags,
      holders: state.holders,
    }
  }

  function saveToLocalStorage(payload) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore
    }
  }

  async function writeToConnectedFolder(payload) {
    if (!state.fs.connected || !state.fs.handle) return false
    try {
      const fileHandle = await state.fs.handle.getFileHandle(FS_FILE_NAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(payload, null, 2))
      await writable.close()
      return true
    } catch {
      state.fs.connected = false
      state.fs.needsReconnect = true
      updateStorageUI()
      showToast("フォルダへの自動保存に失敗したため、ブラウザ内保存へ切り替えました。")
      return false
    }
  }

  async function readFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(FS_FILE_NAME)
      const file = await fileHandle.getFile()
      return JSON.parse(await file.text())
    } catch {
      return null
    }
  }

  async function persistState() {
    const payload = getSerializablePayload()
    saveToLocalStorage(payload)
    if (state.fs.connected && state.fs.handle) {
      await writeToConnectedFolder(payload)
    }
    state.fs.lastSavedAt = payload.updatedAt
    updateStorageUI()
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        const normalized = normalizeDataset(parsed)
        state.contacts = normalized.contacts
        state.tags = normalized.tags
        state.holders = normalized.holders
        state.fs.lastSavedAt = parsed.updatedAt || ""
        return
      }
    } catch {
      // Fallback
    }
    const seed = createSeedData()
    state.contacts = seed.contacts
    state.tags = seed.tags
    state.holders = seed.holders
    saveToLocalStorage(getSerializablePayload())
  }

  async function initFolderHandle() {
    if (!state.fs.supported) {
      updateStorageUI()
      return
    }
    const handle = await loadHandleFromDb()
    if (!handle) {
      updateStorageUI()
      return
    }
    state.fs.handle = handle
    state.fs.folderName = handle.name || "選択済みフォルダ"
    try {
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.connected = true
        state.fs.needsReconnect = false
        const folderData = await readFromFolder(handle)
        if (folderData && Array.isArray(folderData.contacts)) {
          const normalized = normalizeDataset(folderData)
          state.contacts = normalized.contacts
          state.tags = normalized.tags
          state.holders = normalized.holders
          saveToLocalStorage(getSerializablePayload())
          renderAll()
        }
      } else {
        state.fs.connected = false
        state.fs.needsReconnect = true
      }
    } catch {
      state.fs.connected = false
      state.fs.needsReconnect = true
    }
    updateStorageUI()
  }

  async function connectFolder() {
    if (!state.fs.supported) {
      showToast("お使いのブラウザはフォルダ自動保存に非対応です（ブラウザ内へ自動保存されます）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      state.fs.handle = handle
      state.fs.folderName = handle.name || "指定フォルダ"
      state.fs.connected = true
      state.fs.needsReconnect = false
      await saveHandleToDb(handle)

      const existing = await readFromFolder(handle)
      if (existing && Array.isArray(existing.contacts)) {
        const useFolder = window.confirm(
          `選択したフォルダに既存の ${FS_FILE_NAME} が見つかりました。\n「OK」でフォルダ内のデータを読み込み、「キャンセル」で現在の画面データで上書き保存します。`,
        )
        if (useFolder) {
          const normalized = normalizeDataset(existing)
          state.contacts = normalized.contacts
          state.tags = normalized.tags
          state.holders = normalized.holders
          saveToLocalStorage(getSerializablePayload())
          renderAll()
          updateStorageUI()
          showToast(`フォルダ「${state.fs.folderName}」のデータを読み込みました。`)
          return
        }
      }
      await persistState()
      showToast(`フォルダ「${state.fs.folderName}」への自動保存を開始しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携を完了できませんでした。")
    }
  }

  async function reconnectFolder() {
    if (!state.fs.handle) {
      await connectFolder()
      return
    }
    try {
      const perm = await state.fs.handle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.connected = true
        state.fs.needsReconnect = false
        await persistState()
        showToast(`フォルダ「${state.fs.folderName}」へ再接続しました。`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    state.fs.handle = null
    state.fs.connected = false
    state.fs.needsReconnect = false
    state.fs.folderName = ""
    await clearHandleFromDb()
    updateStorageUI()
    showToast("フォルダ連携を解除しました（以降はブラウザ内へ自動保存）。")
  }

  function updateStorageUI() {
    const bar = document.getElementById("storage-bar")
    const text = document.getElementById("storage-status-text")
    const topReconnect = document.getElementById("storage-reconnect-btn")
    const fsReconnect = document.getElementById("fs-reconnect-btn")
    const fsDisconnect = document.getElementById("fs-disconnect-btn")
    const fsConnect = document.getElementById("fs-connect-btn")
    const fsSupport = document.getElementById("fs-support-text")

    const timeStr = state.fs.lastSavedAt
      ? `（最終保存 ${formatShortTime(state.fs.lastSavedAt)}）`
      : ""

    bar.classList.remove("is-connected", "is-reconnect")
    if (state.fs.connected) {
      bar.classList.add("is-connected")
      text.textContent = `保存先：PCフォルダ「${state.fs.folderName}」へ自動保存中${timeStr}`
      topReconnect.classList.add("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.remove("hidden")
    } else if (state.fs.needsReconnect) {
      bar.classList.add("is-reconnect")
      text.textContent = `保存先：フォルダ「${state.fs.folderName}」の再接続待ち（現在はブラウザ内保存）`
      topReconnect.classList.remove("hidden")
      fsReconnect.classList.remove("hidden")
      fsDisconnect.classList.remove("hidden")
    } else {
      text.textContent = `保存先：ブラウザ内（localStorage）自動保存${timeStr}`
      topReconnect.classList.add("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.add("hidden")
    }

    if (!state.fs.supported) {
      fsConnect.disabled = true
      fsConnect.textContent = "このブラウザはフォルダ連携非対応"
      fsSupport.textContent =
        "現在お使いのブラウザはフォルダ自動保存APIに非対応です。データはブラウザ内（localStorage）へ自動保存されるため、共有やバックアップはJSON／CSV出力をご利用ください。"
    }
  }

  /* ---------- UI Rendering ---------- */

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", active ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function renderSelects() {
    const tagFilter = document.getElementById("filter-tag")
    const prevTag = state.filters.tag
    tagFilter.innerHTML =
      `<option value="">すべてのタグ</option>` +
      state.tags.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("")
    tagFilter.value = state.tags.includes(prevTag) ? prevTag : ""

    const holderFilter = document.getElementById("filter-holder")
    const prevHolder = state.filters.holder
    holderFilter.innerHTML =
      `<option value="">すべての社内メンバー</option>` +
      state.holders
        .map((h) => `<option value="${escapeHtml(h.name)}">${escapeHtml(h.name)}</option>`)
        .join("")
    holderFilter.value = state.holders.some((h) => h.name === prevHolder) ? prevHolder : ""

    const fTag = document.getElementById("f-tag")
    const curFTag = fTag.value
    fTag.innerHTML = state.tags
      .map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
      .join("")
    if (state.tags.includes(curFTag)) fTag.value = curFTag

    const fHolder = document.getElementById("f-holder")
    const curFHolder = fHolder.value
    fHolder.innerHTML = state.holders
      .map((h) => `<option value="${escapeHtml(h.name)}">${escapeHtml(h.name)}</option>`)
      .join("")
    if (state.holders.some((h) => h.name === curFHolder)) fHolder.value = curFHolder
  }

  function renderKpis() {
    const total = state.contacts.length
    const companies = new Set(state.contacts.map((c) => c.company).filter(Boolean)).size
    const decision = state.contacts.filter(
      (c) => c.tag.includes("決裁") || /代表|社長|取締役|理事長|院長|部長/.test(c.department || ""),
    ).length
    const unfollowed = state.contacts.filter((c) => c.followStatus === "未連絡").length
    const optin = state.contacts.filter((c) => c.optin === "可").length
    const dealCount = state.contacts.filter((c) => c.followStatus === "商談化").length

    document.getElementById("kpi-total-cards").textContent = `${total}枚`
    document.getElementById("kpi-total-companies").textContent = `取引先 ${companies}社`
    document.getElementById("kpi-decision-count").textContent = `${decision}名`
    document.getElementById("kpi-unfollowed-count").textContent = `${unfollowed}名`
    document.getElementById("kpi-optin-count").textContent = `${optin}名`
    document.getElementById("kpi-month-sub").textContent = `商談化 ${dealCount}件`
  }

  function renderTagChips() {
    const wrap = document.getElementById("tag-chips")
    const counts = new Map()
    state.contacts.forEach((c) => {
      counts.set(c.tag, (counts.get(c.tag) || 0) + 1)
    })
    const allChip = `<button type="button" class="chip-btn ${state.filters.tag === "" ? "active" : ""}" data-chip-tag="">すべて (${state.contacts.length})</button>`
    const tagChips = state.tags
      .map(
        (t) =>
          `<button type="button" class="chip-btn ${state.filters.tag === t ? "active" : ""}" data-chip-tag="${escapeHtml(t)}">${escapeHtml(t)} (${counts.get(t) || 0})</button>`,
      )
      .join("")
    wrap.innerHTML = allChip + tagChips
  }

  function getFilteredContacts() {
    const q = state.filters.search.trim().toLowerCase()
    return state.contacts
      .filter((c) => {
        if (state.filters.tag && c.tag !== state.filters.tag) return false
        if (state.filters.holder && c.holder !== state.filters.holder) return false
        if (state.filters.follow && c.followStatus !== state.filters.follow) return false
        if (q) {
          const hay =
            `${c.company} ${c.name} ${c.department} ${c.email} ${c.phone} ${c.address} ${c.memo} ${c.holder}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => (b.exchangeDate || "").localeCompare(a.exchangeDate || ""))
  }

  function renderList() {
    const filtered = getFilteredContacts()
    document.getElementById("list-count-text").textContent =
      `全${state.contacts.length}件中 ${filtered.length}件を表示`

    const container = document.getElementById("contact-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する名刺データがありません。絞り込みを解除するか新規登録してください。</div>`
      return
    }

    container.innerHTML = filtered
      .map(
        (c) => `
      <article class="record-card">
        <div class="record-top">
          <div class="record-badges">
            <span class="badge badge-tag">${escapeHtml(c.tag)}</span>
            <span class="badge badge-follow-${escapeHtml(c.followStatus)}">${escapeHtml(c.followStatus)}</span>
            <span class="badge badge-neutral">案内：${escapeHtml(c.optin)}</span>
            <span class="badge badge-neutral">${escapeHtml(c.channel)}</span>
          </div>
          <span class="meta-label">交換日：${escapeHtml(c.exchangeDate)}</span>
        </div>

        <h3 class="record-title">
          ${escapeHtml(c.company)} ／ ${escapeHtml(c.name)}
          ${c.department ? `<span class="record-dept">（${escapeHtml(c.department)}）</span>` : ""}
        </h3>

        <div class="record-meta">
          <div class="meta-item">
            <span class="meta-label">メール</span>
            <span class="meta-value">${escapeHtml(c.email || "未登録")}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">電話</span>
            <span class="meta-value">${escapeHtml(c.phone || "未登録")}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">名刺所有者（自社）</span>
            <span class="meta-value">${escapeHtml(c.holder || "未設定")}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">所在地・エリア</span>
            <span class="meta-value">${escapeHtml(c.address || "未登録")}</span>
          </div>
        </div>

        ${c.memo ? `<div class="record-memo">${escapeHtml(c.memo)}</div>` : ""}

        <div class="record-footer">
          <div class="quick-status-wrap">
            <span class="quick-status-label">フォロー更新：</span>
            <select class="quick-status-select" data-quick-follow="${escapeHtml(c.id)}" aria-label="フォロー状況を変更">
              ${FOLLOW_STATUSES.map(
                (st) =>
                  `<option value="${st}" ${c.followStatus === st ? "selected" : ""}>${st}</option>`,
              ).join("")}
            </select>
          </div>
          <div class="btn-row">
            ${
              c.followStatus === "未連絡"
                ? `<button type="button" class="btn btn-primary btn-sm" data-mark-thanked="${escapeHtml(c.id)}">お礼済にする</button>`
                : ""
            }
            <button type="button" class="btn btn-sm" data-edit="${escapeHtml(c.id)}">編集</button>
            <button type="button" class="btn btn-sm" data-del="${escapeHtml(c.id)}">削除</button>
          </div>
        </div>
      </article>
    `,
      )
      .join("")
  }

  function renderMasters() {
    document.getElementById("tag-master-list").innerHTML =
      state.tags.length === 0
        ? `<div class="empty-state">タグが未登録です。</div>`
        : state.tags
            .map(
              (t) => `
          <div class="master-item">
            <div class="master-item-info"><strong>${escapeHtml(t)}</strong></div>
            <button type="button" class="btn btn-sm" data-del-tag="${escapeHtml(t)}">削除</button>
          </div>
        `,
            )
            .join("")

    document.getElementById("holder-master-list").innerHTML =
      state.holders.length === 0
        ? `<div class="empty-state">社内メンバーが未登録です。</div>`
        : state.holders
            .map(
              (h) => `
          <div class="master-item">
            <div class="master-item-info">
              <strong>${escapeHtml(h.name)}</strong>
              ${h.dept ? `<span class="master-item-sub">${escapeHtml(h.dept)}</span>` : ""}
            </div>
            <button type="button" class="btn btn-sm" data-del-holder="${escapeHtml(h.id)}">削除</button>
          </div>
        `,
            )
            .join("")
  }

  function renderAll() {
    renderSelects()
    renderKpis()
    renderTagChips()
    renderList()
    renderMasters()
  }

  function resetForm() {
    state.editingId = null
    document.getElementById("contact-form").reset()
    document.getElementById("f-exchange-date").value = formatDateYmd(new Date())
    document.getElementById("form-title").textContent = "名刺・社内共有メモの新規登録"
    document.getElementById("form-submit-btn").textContent = "この内容で保存する"
    document.getElementById("edit-banner").classList.add("hidden")
  }

  function startEdit(id) {
    const item = state.contacts.find((c) => c.id === id)
    if (!item) return
    state.editingId = item.id
    document.getElementById("f-company").value = item.company
    document.getElementById("f-name").value = item.name
    document.getElementById("f-department").value = item.department
    document.getElementById("f-tag").value = item.tag
    document.getElementById("f-email").value = item.email
    document.getElementById("f-phone").value = item.phone
    document.getElementById("f-holder").value = item.holder
    document.getElementById("f-channel").value = item.channel
    document.getElementById("f-exchange-date").value = item.exchangeDate
    document.getElementById("f-follow-status").value = item.followStatus
    document.getElementById("f-optin").value = item.optin
    document.getElementById("f-address").value = item.address
    document.getElementById("f-memo").value = item.memo
    document.getElementById("form-title").textContent =
      `名刺情報を編集：${item.company} ${item.name}`
    document.getElementById("form-submit-btn").textContent = "変更を保存する"
    document.getElementById("edit-banner-text").textContent =
      `編集中：${item.company} ／ ${item.name}`
    document.getElementById("edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  /* ---------- Export / Import / Reset ---------- */

  function downloadBlob(blob, filename) {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  function exportCsv() {
    const header = [
      "ID",
      "会社名",
      "氏名",
      "部署・役職",
      "関係性タグ",
      "メールアドレス",
      "電話番号",
      "名刺所有者",
      "交換ルート",
      "名刺交換日",
      "フォロー状況",
      "案内配信",
      "所在地",
      "社内共有営業メモ",
    ]
    const rows = state.contacts.map((c) => [
      c.id,
      c.company,
      c.name,
      c.department,
      c.tag,
      c.email,
      c.phone,
      c.holder,
      c.channel,
      c.exchangeDate,
      c.followStatus,
      c.optin,
      c.address,
      c.memo,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      "eight-team-daitai-contacts.csv",
    )
    showToast("名刺一覧CSVをダウンロードしました。")
  }

  function exportJson() {
    downloadBlob(
      new Blob([JSON.stringify(getSerializablePayload(), null, 2)], {
        type: "application/json",
      }),
      FS_FILE_NAME,
    )
    showToast("JSONバックアップを保存しました。")
  }

  async function importJson(file) {
    try {
      const parsed = JSON.parse(await file.text())
      if (!Array.isArray(parsed.contacts)) {
        showToast("有効な名刺バックアップJSONではありません。")
        return
      }
      const normalized = normalizeDataset(parsed)
      state.contacts = normalized.contacts
      state.tags = normalized.tags
      state.holders = normalized.holders
      await persistState()
      renderAll()
      showToast(`JSONから${state.contacts.length}件の名刺データを復元しました。`)
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    }
  }

  /* ---------- Event Binding ---------- */

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("header-new-btn").addEventListener("click", () => {
      resetForm()
      switchTab("form")
    })
    document.getElementById("list-new-btn").addEventListener("click", () => {
      resetForm()
      switchTab("form")
    })
    document.getElementById("storage-open-data-btn").addEventListener("click", () => {
      switchTab("data")
    })
    document.getElementById("storage-reconnect-btn").addEventListener("click", reconnectFolder)

    document.getElementById("filter-search").addEventListener("input", (e) => {
      state.filters.search = e.target.value
      renderList()
    })
    document.getElementById("filter-tag").addEventListener("change", (e) => {
      state.filters.tag = e.target.value
      renderTagChips()
      renderList()
    })
    document.getElementById("filter-holder").addEventListener("change", (e) => {
      state.filters.holder = e.target.value
      renderList()
    })
    document.getElementById("filter-follow").addEventListener("change", (e) => {
      state.filters.follow = e.target.value
      renderList()
    })
    document.getElementById("filter-reset-btn").addEventListener("click", () => {
      state.filters = { search: "", tag: "", holder: "", follow: "" }
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-tag").value = ""
      document.getElementById("filter-holder").value = ""
      document.getElementById("filter-follow").value = ""
      renderTagChips()
      renderList()
    })

    document.getElementById("tag-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-tag]")
      if (!btn) return
      state.filters.tag = btn.dataset.chipTag
      document.getElementById("filter-tag").value = state.filters.tag
      renderTagChips()
      renderList()
    })

    document.getElementById("contact-list").addEventListener("click", async (e) => {
      const thankBtn = e.target.closest("[data-mark-thanked]")
      if (thankBtn) {
        const item = state.contacts.find((c) => c.id === thankBtn.dataset.markThanked)
        if (item) {
          item.followStatus = "お礼済"
          item.updatedAt = getNowIso()
          await persistState()
          renderAll()
          showToast(`${item.name}様のフォロー状況を「お礼済」に更新しました。`)
        }
        return
      }
      const editBtn = e.target.closest("[data-edit]")
      if (editBtn) {
        startEdit(editBtn.dataset.edit)
        return
      }
      const delBtn = e.target.closest("[data-del]")
      if (delBtn) {
        const item = state.contacts.find((c) => c.id === delBtn.dataset.del)
        if (!item) return
        if (!window.confirm(`「${item.company}／${item.name}」の名刺を削除しますか？`)) return
        state.contacts = state.contacts.filter((c) => c.id !== item.id)
        await persistState()
        renderAll()
        showToast("名刺データを削除しました。")
      }
    })

    document.getElementById("contact-list").addEventListener("change", async (e) => {
      const sel = e.target.closest("[data-quick-follow]")
      if (!sel) return
      const item = state.contacts.find((c) => c.id === sel.dataset.quickFollow)
      if (!item) return
      item.followStatus = sel.value
      item.updatedAt = getNowIso()
      await persistState()
      renderAll()
      showToast(`フォロー状況を「${item.followStatus}」へ変更しました。`)
    })

    document.getElementById("contact-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const payload = {
        id: state.editingId || `ET-${String(Date.now()).slice(-6)}`,
        company: document.getElementById("f-company").value.trim(),
        name: document.getElementById("f-name").value.trim(),
        department: document.getElementById("f-department").value.trim(),
        tag: document.getElementById("f-tag").value,
        email: document.getElementById("f-email").value.trim(),
        phone: document.getElementById("f-phone").value.trim(),
        holder: document.getElementById("f-holder").value,
        channel: document.getElementById("f-channel").value,
        exchangeDate: document.getElementById("f-exchange-date").value,
        followStatus: document.getElementById("f-follow-status").value,
        optin: document.getElementById("f-optin").value,
        address: document.getElementById("f-address").value.trim(),
        memo: document.getElementById("f-memo").value.trim(),
        updatedAt: getNowIso(),
      }
      const idx = state.contacts.findIndex((c) => c.id === payload.id)
      if (idx >= 0) {
        state.contacts[idx] = payload
        showToast("名刺情報を更新しました。")
      } else {
        state.contacts.unshift(payload)
        showToast("新しい名刺を社内共有台帳へ登録しました。")
      }
      await persistState()
      resetForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("form-reset-btn").addEventListener("click", resetForm)
    document.getElementById("cancel-edit-btn").addEventListener("click", () => {
      resetForm()
      switchTab("list")
    })

    document.getElementById("tag-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("new-tag-name").value.trim()
      if (!name) return
      if (state.tags.includes(name)) {
        showToast("同名のタグがすでに登録されています。")
        return
      }
      state.tags.push(name)
      e.target.reset()
      await persistState()
      renderAll()
      showToast(`タグ「${name}」を追加しました。`)
    })

    document.getElementById("tag-master-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-tag]")
      if (!btn) return
      if (state.tags.length <= 1) {
        showToast("タグは最低1件残す必要があります。")
        return
      }
      const tag = btn.dataset.delTag
      if (!window.confirm(`タグ「${tag}」を削除しますか？`)) return
      state.tags = state.tags.filter((t) => t !== tag)
      await persistState()
      renderAll()
      showToast(`タグ「${tag}」を削除しました。`)
    })

    document.getElementById("holder-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("new-holder-name").value.trim()
      const dept = document.getElementById("new-holder-dept").value.trim()
      if (!name) return
      if (state.holders.some((h) => h.name === name)) {
        showToast("同名の社内メンバーがすでに登録されています。")
        return
      }
      state.holders.push({ id: `H-${String(Date.now()).slice(-5)}`, name, dept })
      e.target.reset()
      await persistState()
      renderAll()
      showToast(`社内メンバー「${name}」を追加しました。`)
    })

    document.getElementById("holder-master-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-holder]")
      if (!btn) return
      if (state.holders.length <= 1) {
        showToast("社内メンバーは最低1名残す必要があります。")
        return
      }
      const id = btn.dataset.delHolder
      const target = state.holders.find((h) => h.id === id)
      if (!target) return
      if (!window.confirm(`社内メンバー「${target.name}」を削除しますか？`)) return
      state.holders = state.holders.filter((h) => h.id !== id)
      await persistState()
      renderAll()
      showToast(`社内メンバー「${target.name}」を削除しました。`)
    })

    document.getElementById("fs-connect-btn").addEventListener("click", connectFolder)
    document.getElementById("fs-reconnect-btn").addEventListener("click", reconnectFolder)
    document.getElementById("fs-disconnect-btn").addEventListener("click", disconnectFolder)
    document.getElementById("export-csv-btn").addEventListener("click", exportCsv)
    document.getElementById("export-json-btn").addEventListener("click", exportJson)
    document.getElementById("import-json-input").addEventListener("change", async (e) => {
      const file = e.target.files?.[0]
      if (file) await importJson(file)
      e.target.value = ""
    })

    document.getElementById("reseed-sample-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "現在の名刺・タグ・メンバーデータを初期サンプル（6社）で上書き再投入します。よろしいですか？",
        )
      ) {
        return
      }
      const seed = createSeedData()
      state.contacts = seed.contacts
      state.tags = seed.tags
      state.holders = seed.holders
      await persistState()
      resetForm()
      renderAll()
      showToast("初期サンプルデータ（6件）を再投入しました。")
    })

    document.getElementById("reset-all-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "登録済みの名刺データをすべて削除し、0件へ初期化します。この操作は元に戻せません。実行しますか？",
        )
      ) {
        return
      }
      state.contacts = []
      await persistState()
      resetForm()
      renderAll()
      showToast("全名刺データを0件に初期化しました。")
    })
  }

  /* ---------- Boot ---------- */

  loadInitialState()
  bindEvents()
  resetForm()
  renderAll()
  updateStorageUI()
  initFolderHandle()
})()
