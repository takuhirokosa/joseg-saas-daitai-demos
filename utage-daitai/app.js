;(() => {
  "use strict"

  const STORAGE_KEY = "utage_daitai_demo_v1"
  const IDB_NAME = "utage_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "utage-daitai-data.json"

  const ITEM_TYPES = ["LP・登録ページ", "ステップメール", "会員講座", "商品販売"]
  const ITEM_STATUSES = ["公開中", "作成中", "停止中"]
  const COURSE_FORMATS = ["動画", "テキスト", "個別相談"]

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
      courses: [
        {
          id: "CRS-001",
          name: "AI業務アプリ自作マスター講座",
          price: 49800,
          format: "動画",
        },
        {
          id: "CRS-002",
          name: "ひとり起業家のためのファネル設計実践テキスト",
          price: 9800,
          format: "テキスト",
        },
        {
          id: "CRS-003",
          name: "個別ファネル設計・導線診断セッション（60分）",
          price: 29800,
          format: "個別相談",
        },
      ],
      templates: [
        {
          id: "TPL-001",
          name: "無料登録後7日間オンボーディング",
          days: 7,
          summary:
            "Day0: 特典PDF配布と全体像 / Day2: よくある失敗例 / Day4: 導入事例 / Day6: 講座案内 / Day7: 締切リマインド",
        },
        {
          id: "TPL-002",
          name: "ウェビナー参加後3日間フォロー",
          days: 3,
          summary:
            "当日: アーカイブURL送付 / 翌日: Q&A補足と特典紹介 / 3日目: 個別相談枠の最終案内",
        },
        {
          id: "TPL-003",
          name: "購入者向け14日間定着サポート",
          days: 14,
          summary:
            "Day1: 視聴ガイド / Day5: 最初の課題チェック / Day10: つまずき解消Tips / Day14: 次ステップ案内",
        },
      ],
      items: [
        {
          id: "FNL-001",
          name: "無料診断ガイド登録LP（メイン集客）",
          type: "LP・登録ページ",
          status: "公開中",
          courseId: "CRS-001",
          stepCount: 0,
          price: 0,
          url: "https://example.com/lp/ai-app-guide",
          memo: "SNS・ブログ記事からのメイン集客LP。登録完了サンクスページで入門テキストのワンタイム案内を表示。",
          updatedAt: "2026-11-28",
        },
        {
          id: "FNL-002",
          name: "登録直後7日間ステップメール",
          type: "ステップメール",
          status: "公開中",
          courseId: "CRS-001",
          stepCount: 7,
          price: 49800,
          url: "https://example.com/mail/onboarding-7d",
          memo: "無料診断ガイド登録者向けに7日間自動配信。Day6〜7でマスター講座の募集ページへ誘導。",
          updatedAt: "2026-11-29",
        },
        {
          id: "FNL-003",
          name: "AI業務アプリ自作マスター講座（会員サイト）",
          type: "会員講座",
          status: "公開中",
          courseId: "CRS-001",
          stepCount: 14,
          price: 49800,
          url: "https://example.com/members/ai-app-master",
          memo: "購入者専用の動画ポータル＋14日間の定着フォロー配信。各章の配布テンプレートを同梱。",
          updatedAt: "2026-11-30",
        },
        {
          id: "FNL-004",
          name: "入門テキスト購入用セールスページ",
          type: "商品販売",
          status: "公開中",
          courseId: "CRS-002",
          stepCount: 1,
          price: 9800,
          url: "https://example.com/sales/funnel-textbook",
          memo: "フロントエンド商品（9,800円）の決済導線。購入完了メール1通でPDFダウンロードリンクを案内。",
          updatedAt: "2026-11-25",
        },
        {
          id: "FNL-005",
          name: "個別導線診断セッション申込ファネル",
          type: "商品販売",
          status: "作成中",
          courseId: "CRS-003",
          stepCount: 3,
          price: 29800,
          url: "https://example.com/sales/consult-60m",
          memo: "日程調整前アンケート＋事前リマインド3通を準備中。来月から募集開始予定。",
          updatedAt: "2026-12-01",
        },
        {
          id: "FNL-006",
          name: "旧ウェビナーフォロー配信（秋キャンペーン）",
          type: "ステップメール",
          status: "停止中",
          courseId: "CRS-003",
          stepCount: 3,
          price: 29800,
          url: "https://example.com/mail/webinar-autumn",
          memo: "秋季ライブウェビナー参加者向けの3日間フォロー配信。キャンペーン終了につき一時停止中。",
          updatedAt: "2026-10-31",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      courses: [],
      templates: [],
      items: [],
    }
  }

  const state = {
    data: createSeedData(),
    activeTab: "list",
    filters: {
      keyword: "",
      type: "",
      status: "",
    },
    editingItemId: null,
    editingCourseId: null,
    editingTemplateId: null,
    fs: {
      supported: typeof window.showDirectoryPicker === "function",
      dirHandle: null,
      status: "local", // 'local' | 'connected' | 'reconnect' | 'unsupported'
      folderName: "",
      lastSavedAt: "",
    },
    toastTimer: null,
  }

  // DOM helpers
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

  function sanitizeNonNegativeInt(value, fallback = 0) {
    const n = Math.floor(Number(value))
    if (!Number.isFinite(n) || n < 0) return fallback
    return n
  }

  function isSafeHttpUrl(url) {
    if (!url) return false
    try {
      const parsed = new URL(url)
      return parsed.protocol === "https:" || parsed.protocol === "http:"
    } catch {
      return false
    }
  }

  function normalizeData(raw) {
    if (!raw || typeof raw !== "object") {
      return null
    }
    const rawCourses = Array.isArray(raw.courses) ? raw.courses : []
    const rawTemplates = Array.isArray(raw.templates) ? raw.templates : []
    const rawItems = Array.isArray(raw.items) ? raw.items : []

    const courses = rawCourses
      .filter((c) => c && typeof c === "object" && String(c.name || "").trim())
      .map((c, idx) => ({
        id: String(c.id || `CRS-${String(idx + 1).padStart(3, "0")}`),
        name: String(c.name).trim(),
        price: sanitizeNonNegativeInt(c.price, 0),
        format: COURSE_FORMATS.includes(c.format) ? c.format : COURSE_FORMATS[0],
      }))

    const templates = rawTemplates
      .filter((t) => t && typeof t === "object" && String(t.name || "").trim())
      .map((t, idx) => ({
        id: String(t.id || `TPL-${String(idx + 1).padStart(3, "0")}`),
        name: String(t.name).trim(),
        days: Math.max(1, sanitizeNonNegativeInt(t.days, 1)),
        summary: String(t.summary || "").trim(),
      }))

    const items = rawItems
      .filter((item) => item && typeof item === "object" && String(item.name || "").trim())
      .map((item, idx) => ({
        id: String(item.id || `FNL-${String(idx + 1).padStart(3, "0")}`),
        name: String(item.name).trim(),
        type: ITEM_TYPES.includes(item.type) ? item.type : ITEM_TYPES[0],
        status: ITEM_STATUSES.includes(item.status) ? item.status : "作成中",
        courseId: String(item.courseId || ""),
        stepCount: sanitizeNonNegativeInt(item.stepCount, 0),
        price: sanitizeNonNegativeInt(item.price, 0),
        url: String(item.url || "").trim(),
        memo: String(item.memo || "").trim(),
        updatedAt: String(item.updatedAt || getTodayString()),
      }))

    return {
      version: 1,
      updatedAt: String(raw.updatedAt || new Date().toISOString()),
      courses,
      templates,
      items,
    }
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (state.toastTimer) {
      clearTimeout(state.toastTimer)
    }
    state.toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // LocalStorage persistence
  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      return normalizeData(parsed)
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

  // IndexedDB helpers for File System Access API directory handle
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
      // Ignore IDB errors in restricted contexts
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
        showToast(
          "フォルダへの自動保存に失敗しました。再接続してください（localStorageには保存済み）",
        )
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
          `選択したフォルダに既存の「${FS_FILENAME}」が見つかりました。\nフォルダ内のデータを読み込みますか？\n（「キャンセル」を選ぶと、現在の画面データでフォルダへ上書き保存します）`,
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

  // Rendering: Storage bar & Data tab FS controls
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

  // Tab switching
  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Lookup helpers
  function getCourseById(courseId) {
    if (!courseId) return null
    return state.data.courses.find((c) => c.id === courseId) || null
  }

  function getStatusClass(status) {
    if (status === "公開中") return "published"
    if (status === "作成中") return "draft"
    return "paused"
  }

  // Render Tab 1: List & KPIs
  function renderKpis() {
    const items = state.data.items
    const total = items.length
    const published = items.filter((item) => item.status === "公開中").length
    const totalSteps = items.reduce(
      (sum, item) => sum + sanitizeNonNegativeInt(item.stepCount, 0),
      0,
    )
    const courseCount = state.data.courses.length

    $("kpi-total").textContent = `${total}件`
    $("kpi-published").textContent = `${published}件`
    $("kpi-steps").textContent = `${totalSteps}通`
    $("kpi-courses").textContent = `${courseCount}件`
  }

  function renderStatusChips() {
    const container = $("status-chips")
    const counts = {
      "": state.data.items.length,
      公開中: 0,
      作成中: 0,
      停止中: 0,
    }
    for (const item of state.data.items) {
      if (Object.prototype.hasOwnProperty.call(counts, item.status)) {
        counts[item.status] += 1
      }
    }

    const chips = [
      { value: "", label: "すべて", dot: "" },
      { value: "公開中", label: "公開中", dot: "is-published" },
      { value: "作成中", label: "作成中", dot: "is-draft" },
      { value: "停止中", label: "停止中", dot: "is-paused" },
    ]

    container.innerHTML = chips
      .map((chip) => {
        const active = state.filters.status === chip.value ? "active" : ""
        const dotHtml = chip.dot ? `<span class="chip-dot ${chip.dot}"></span>` : ""
        return `<button type="button" class="chip-btn ${active}" data-chip-status="${escapeHtml(
          chip.value,
        )}">${dotHtml}${escapeHtml(chip.label)}（${counts[chip.value]}）</button>`
      })
      .join("")
  }

  function getFilteredItems() {
    const kw = state.filters.keyword.trim().toLowerCase()
    const typeFilter = state.filters.type
    const statusFilter = state.filters.status

    return state.data.items.filter((item) => {
      if (typeFilter && item.type !== typeFilter) return false
      if (statusFilter && item.status !== statusFilter) return false
      if (kw) {
        const course = getCourseById(item.courseId)
        const haystack = [
          item.id,
          item.name,
          item.type,
          item.status,
          course ? course.name : "",
          item.url,
          item.memo,
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(kw)) return false
      }
      return true
    })
  }

  function renderRecordList() {
    const container = $("record-list")
    const totalCount = state.data.items.length
    const filtered = getFilteredItems()

    $("list-count-text").textContent = `${filtered.length}件表示（全${totalCount}件）`

    if (totalCount === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>ファネル・配信施策がまだ登録されていません（0件）。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">
              ＋ 新規施策を登録する
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-empty-action="reseed">
              サンプルデータを投入する
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>検索・絞り込み条件に一致する施策はありません。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-sm" data-empty-action="clear-filter">
              条件をクリアする
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((item) => {
        const statusClass = getStatusClass(item.status)
        const course = getCourseById(item.courseId)
        const courseLabel = course ? course.name : "未設定（共通）"
        const statusOptions = ITEM_STATUSES.map(
          (st) =>
            `<option value="${escapeHtml(st)}"${
              item.status === st ? " selected" : ""
            }>${escapeHtml(st)}</option>`,
        ).join("")

        let urlHtml = ""
        if (item.url) {
          if (isSafeHttpUrl(item.url)) {
            urlHtml = `<div class="record-url">URL: <a href="${escapeHtml(
              item.url,
            )}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.url)}</a></div>`
          } else {
            urlHtml = `<div class="record-url">URL: ${escapeHtml(item.url)}</div>`
          }
        }

        const memoHtml = item.memo ? `<div class="record-memo">${escapeHtml(item.memo)}</div>` : ""

        return `
          <article class="record-card status-${statusClass}" data-item-id="${escapeHtml(item.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(item.id)}</div>
                <h3 class="record-title">${escapeHtml(item.name)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-type">${escapeHtml(item.type)}</span>
                <span class="badge badge-status-${statusClass}">${escapeHtml(item.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">対象商品・講座</span>
                <span class="meta-value">${escapeHtml(courseLabel)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">配信ステップ数</span>
                <span class="meta-value">${escapeHtml(item.stepCount)}通</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">想定単価</span>
                <span class="meta-value">${escapeHtml(formatYen(item.price))}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">更新日</span>
                <span class="meta-value">${escapeHtml(item.updatedAt || "-")}</span>
              </div>
            </div>

            ${urlHtml}
            ${memoHtml}

            <div class="record-footer">
              <label class="quick-status-wrap">
                <span>ステータス変更:</span>
                <select class="quick-status-select" data-quick-status="${escapeHtml(item.id)}">
                  ${statusOptions}
                </select>
              </label>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-item="${escapeHtml(
                  item.id,
                )}">
                  編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-item="${escapeHtml(
                  item.id,
                )}">
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  // Render Tab 2: Form dropdowns & edit banner
  function renderFormOptions() {
    const courseSelect = $("item-course")
    const prevCourse = courseSelect.value
    const courseOptions = ['<option value="">未設定（共通）</option>'].concat(
      state.data.courses.map(
        (c) =>
          `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（${escapeHtml(
            formatYenPlain(c.price),
          )} / ${escapeHtml(c.format)}）</option>`,
      ),
    )
    courseSelect.innerHTML = courseOptions.join("")
    if (prevCourse && state.data.courses.some((c) => c.id === prevCourse)) {
      courseSelect.value = prevCourse
    }

    const templateSelect = $("item-template-helper")
    const prevTpl = templateSelect.value
    if (state.data.templates.length === 0) {
      templateSelect.innerHTML = '<option value="">ひな形が未登録です</option>'
    } else {
      templateSelect.innerHTML = ['<option value="">ひな形を選択...</option>']
        .concat(
          state.data.templates.map(
            (t) =>
              `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（${escapeHtml(
                t.days,
              )}日間）</option>`,
          ),
        )
        .join("")
      if (prevTpl && state.data.templates.some((t) => t.id === prevTpl)) {
        templateSelect.value = prevTpl
      }
    }
  }

  function resetItemForm() {
    state.editingItemId = null
    $("funnel-form").reset()
    $("item-type").value = ITEM_TYPES[0]
    $("item-status").value = "作成中"
    $("item-course").value = ""
    $("item-step-count").value = "0"
    $("item-price").value = "0"
    $("form-heading").textContent = "ファネル・配信施策の新規登録"
    $("form-submit-btn").textContent = "この内容で登録する"
    $("form-edit-banner").classList.add("hidden")
  }

  function startEditItem(itemId) {
    const item = state.data.items.find((row) => row.id === itemId)
    if (!item) return

    state.editingItemId = item.id
    renderFormOptions()
    $("item-name").value = item.name
    $("item-type").value = ITEM_TYPES.includes(item.type) ? item.type : ITEM_TYPES[0]
    $("item-status").value = ITEM_STATUSES.includes(item.status) ? item.status : "作成中"
    $("item-course").value = state.data.courses.some((c) => c.id === item.courseId)
      ? item.courseId
      : ""
    $("item-step-count").value = String(sanitizeNonNegativeInt(item.stepCount, 0))
    $("item-price").value = String(sanitizeNonNegativeInt(item.price, 0))
    $("item-url").value = item.url || ""
    $("item-memo").value = item.memo || ""

    $("form-heading").textContent = `施策の編集（${item.id}）`
    $("form-submit-btn").textContent = "変更を保存する"
    $("form-edit-banner-text").textContent = `編集中：${item.id}「${item.name}」`
    $("form-edit-banner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Render Tab 3: Master lists & forms
  function renderCoursesMaster() {
    const container = $("course-list")
    if (state.data.courses.length === 0) {
      container.innerHTML =
        '<div class="empty-state empty-state-sm">登録済みの商品・会員講座はありません（0件）。下のフォームから追加できます。</div>'
      return
    }

    container.innerHTML = state.data.courses
      .map(
        (course) => `
          <div class="master-item">
            <div class="master-info">
              <div class="master-head">
                <span class="master-name">${escapeHtml(course.name)}</span>
                <span class="badge badge-format">${escapeHtml(course.format)}</span>
              </div>
              <div class="master-desc">価格: ${escapeHtml(formatYenPlain(course.price))} / ID: ${escapeHtml(
                course.id,
              )}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-course="${escapeHtml(
                course.id,
              )}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-delete-course="${escapeHtml(
                course.id,
              )}">
                削除
              </button>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function resetCourseForm() {
    state.editingCourseId = null
    $("course-form").reset()
    $("course-price").value = "0"
    $("course-format").value = COURSE_FORMATS[0]
    $("course-submit-btn").textContent = "商品・講座を追加"
    $("course-edit-banner").classList.add("hidden")
  }

  function startEditCourse(courseId) {
    const course = state.data.courses.find((c) => c.id === courseId)
    if (!course) return
    state.editingCourseId = course.id
    $("course-name").value = course.name
    $("course-price").value = String(sanitizeNonNegativeInt(course.price, 0))
    $("course-format").value = COURSE_FORMATS.includes(course.format)
      ? course.format
      : COURSE_FORMATS[0]
    $("course-submit-btn").textContent = "商品・講座を更新"
    $("course-edit-banner-text").textContent = `編集中：${course.name}`
    $("course-edit-banner").classList.remove("hidden")
  }

  function renderTemplatesMaster() {
    const container = $("template-list")
    if (state.data.templates.length === 0) {
      container.innerHTML =
        '<div class="empty-state empty-state-sm">登録済みのステップ配信ひな形はありません（0件）。下のフォームから追加できます。</div>'
      return
    }

    container.innerHTML = state.data.templates
      .map(
        (tpl) => `
          <div class="master-item">
            <div class="master-info">
              <div class="master-head">
                <span class="master-name">${escapeHtml(tpl.name)}</span>
                <span class="badge badge-type">${escapeHtml(tpl.days)}日間</span>
              </div>
              <div class="master-desc">${escapeHtml(tpl.summary)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-template="${escapeHtml(
                tpl.id,
              )}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-delete-template="${escapeHtml(
                tpl.id,
              )}">
                削除
              </button>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function resetTemplateForm() {
    state.editingTemplateId = null
    $("template-form").reset()
    $("template-days").value = "7"
    $("template-submit-btn").textContent = "配信ひな形を追加"
    $("template-edit-banner").classList.add("hidden")
  }

  function startEditTemplate(templateId) {
    const tpl = state.data.templates.find((t) => t.id === templateId)
    if (!tpl) return
    state.editingTemplateId = tpl.id
    $("template-name").value = tpl.name
    $("template-days").value = String(Math.max(1, sanitizeNonNegativeInt(tpl.days, 1)))
    $("template-summary").value = tpl.summary || ""
    $("template-submit-btn").textContent = "配信ひな形を更新"
    $("template-edit-banner-text").textContent = `編集中：${tpl.name}`
    $("template-edit-banner").classList.remove("hidden")
  }

  function resetAllEditStates() {
    resetItemForm()
    resetCourseForm()
    resetTemplateForm()
  }

  function renderAll() {
    renderKpis()
    renderStatusChips()
    renderRecordList()
    renderFormOptions()
    renderCoursesMaster()
    renderTemplatesMaster()
    renderStorageStatus()
  }

  // Export helpers
  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function csvEscape(value) {
    const str = String(value ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function exportCsv() {
    const headers = [
      "ID",
      "施策名",
      "種別",
      "ステータス",
      "対象商品・講座",
      "配信ステップ数",
      "想定単価(円)",
      "公開URL",
      "メモ",
      "更新日",
    ]
    const rows = state.data.items.map((item) => {
      const course = getCourseById(item.courseId)
      return [
        item.id,
        item.name,
        item.type,
        item.status,
        course ? course.name : "未設定",
        item.stepCount,
        item.price,
        item.url,
        item.memo,
        item.updatedAt,
      ]
        .map(csvEscape)
        .join(",")
    })

    const csvContent = `\uFEFF${[headers.map(csvEscape).join(","), ...rows].join("\r\n")}\r\n`
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    triggerDownload(blob, `utage-daitai-funnels-${getTodayString()}.csv`)
    showToast("UTF-8 BOM付きCSVをダウンロードしました")
  }

  function exportJson() {
    const jsonText = JSON.stringify(state.data, null, 2)
    const blob = new Blob([jsonText], { type: "application/json;charset=utf-8;" })
    triggerDownload(blob, `utage-daitai-backup-${getTodayString()}.json`)
    showToast("JSONバックアップをダウンロードしました")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const normalized = normalizeData(parsed)
      if (!normalized) {
        showToast("JSONの形式が正しくありません。復元を中止しました。")
        return
      }
      const ok = window.confirm(
        `選択したJSON（施策${normalized.items.length}件・講座${normalized.courses.length}件・ひな形${normalized.templates.length}件）で現在のデータを上書き復元しますか？`,
      )
      if (!ok) return

      state.data = normalized
      state.filters = { keyword: "", type: "", status: "" }
      $("filter-keyword").value = ""
      $("filter-type").value = ""
      $("filter-status").value = ""
      resetAllEditStates()
      await persistData()
      renderAll()
      showToast("JSONバックアップからデータを復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    }
  }

  async function reseedSampleData() {
    const ok = window.confirm(
      "現在のデータをサンプルデータ（6施策・3講座・3配信ひな形）で上書き再投入しますか？",
    )
    if (!ok) return

    state.data = createSeedData()
    state.filters = { keyword: "", type: "", status: "" }
    $("filter-keyword").value = ""
    $("filter-type").value = ""
    $("filter-status").value = ""
    resetAllEditStates()
    await persistData()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  async function resetAllData() {
    const ok = window.confirm(
      "すべてのファネル施策・商品講座マスタ・ステップ配信ひな形を削除し、0件へ初期化しますか？この操作は取り消せません。",
    )
    if (!ok) return

    state.data = createEmptyData()
    state.filters = { keyword: "", type: "", status: "" }
    $("filter-keyword").value = ""
    $("filter-type").value = ""
    $("filter-status").value = ""
    resetAllEditStates()
    await persistData()
    renderAll()
    showToast("全データを0件へ初期化しました")
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header new button
    $("header-new-btn").addEventListener("click", () => {
      resetItemForm()
      switchTab("form")
      $("item-name").focus()
    })

    // Storage bar & Data tab FS buttons
    $("bar-connect-btn").addEventListener("click", connectFolder)
    $("fs-connect-btn").addEventListener("click", connectFolder)
    $("bar-reconnect-btn").addEventListener("click", reconnectFolder)
    $("fs-reconnect-btn").addEventListener("click", reconnectFolder)
    $("bar-disconnect-btn").addEventListener("click", disconnectFolder)
    $("fs-disconnect-btn").addEventListener("click", disconnectFolder)
    $("fs-save-now-btn").addEventListener("click", async () => {
      if (state.fs.status !== "connected" || !state.fs.dirHandle) return
      try {
        await writeDataToFolder(state.fs.dirHandle)
        renderStorageStatus()
        showToast("フォルダへ今すぐ保存しました")
      } catch {
        state.fs.status = "reconnect"
        renderStorageStatus()
        showToast("フォルダへの保存に失敗しました。再接続してください。")
      }
    })

    // Filters
    $("filter-keyword").addEventListener("input", (e) => {
      state.filters.keyword = e.target.value
      renderRecordList()
    })

    $("filter-type").addEventListener("change", (e) => {
      state.filters.type = e.target.value
      renderRecordList()
    })

    $("filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderStatusChips()
      renderRecordList()
    })

    $("filter-clear-btn").addEventListener("click", () => {
      state.filters = { keyword: "", type: "", status: "" }
      $("filter-keyword").value = ""
      $("filter-type").value = ""
      $("filter-status").value = ""
      renderStatusChips()
      renderRecordList()
    })

    $("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      const val = btn.dataset.chipStatus
      state.filters.status = val
      $("filter-status").value = val
      renderStatusChips()
      renderRecordList()
    })

    // Record list delegated actions
    $("record-list").addEventListener("change", async (e) => {
      const select = e.target.closest("[data-quick-status]")
      if (!select) return
      const itemId = select.dataset.quickStatus
      const item = state.data.items.find((row) => row.id === itemId)
      if (!item) return
      const nextStatus = select.value
      if (!ITEM_STATUSES.includes(nextStatus)) return
      item.status = nextStatus
      item.updatedAt = getTodayString()
      await persistData()
      renderKpis()
      renderStatusChips()
      renderRecordList()
      showToast(`「${item.name}」を「${nextStatus}」に変更しました`)
    })

    $("record-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-item]")
      if (editBtn) {
        startEditItem(editBtn.dataset.editItem)
        return
      }

      const deleteBtn = e.target.closest("[data-delete-item]")
      if (deleteBtn) {
        const itemId = deleteBtn.dataset.deleteItem
        const item = state.data.items.find((row) => row.id === itemId)
        if (!item) return
        if (!window.confirm(`施策「${item.name}（${item.id}）」を削除しますか？`)) {
          return
        }
        state.data.items = state.data.items.filter((row) => row.id !== itemId)
        if (state.editingItemId === itemId) {
          resetItemForm()
        }
        await persistData()
        renderAll()
        showToast(`施策「${item.name}」を削除しました`)
        return
      }

      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const action = emptyBtn.dataset.emptyAction
        if (action === "new") {
          resetItemForm()
          switchTab("form")
          $("item-name").focus()
        } else if (action === "reseed") {
          await reseedSampleData()
        } else if (action === "clear-filter") {
          state.filters = { keyword: "", type: "", status: "" }
          $("filter-keyword").value = ""
          $("filter-type").value = ""
          $("filter-status").value = ""
          renderStatusChips()
          renderRecordList()
        }
      }
    })

    // Item form actions
    $("form-cancel-edit-btn").addEventListener("click", () => {
      resetItemForm()
      showToast("編集をキャンセルしました")
    })

    $("form-reset-btn").addEventListener("click", () => {
      resetItemForm()
    })

    $("sync-course-price-btn").addEventListener("click", () => {
      const courseId = $("item-course").value
      const course = getCourseById(courseId)
      if (!course) {
        showToast("先に対象商品・講座を選択してください")
        return
      }
      $("item-price").value = String(sanitizeNonNegativeInt(course.price, 0))
      showToast(`「${course.name}」の価格（${formatYenPlain(course.price)}）を反映しました`)
    })

    $("apply-template-btn").addEventListener("click", () => {
      const tplId = $("item-template-helper").value
      const tpl = state.data.templates.find((t) => t.id === tplId)
      if (!tpl) {
        showToast("反映するステップ配信ひな形を選択してください")
        return
      }
      $("item-step-count").value = String(Math.max(1, sanitizeNonNegativeInt(tpl.days, 1)))
      const currentMemo = $("item-memo").value.trim()
      const tplText = `【ひな形：${tpl.name}（${tpl.days}日間）】\n${tpl.summary}`
      $("item-memo").value = currentMemo ? `${currentMemo}\n\n${tplText}` : tplText
      showToast(`ひな形「${tpl.name}」を反映しました`)
    })

    $("funnel-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("item-name").value.trim()
      if (!name) {
        showToast("施策名を入力してください")
        $("item-name").focus()
        return
      }

      const payload = {
        name,
        type: ITEM_TYPES.includes($("item-type").value) ? $("item-type").value : ITEM_TYPES[0],
        status: ITEM_STATUSES.includes($("item-status").value) ? $("item-status").value : "作成中",
        courseId: $("item-course").value || "",
        stepCount: sanitizeNonNegativeInt($("item-step-count").value, 0),
        price: sanitizeNonNegativeInt($("item-price").value, 0),
        url: $("item-url").value.trim(),
        memo: $("item-memo").value.trim(),
        updatedAt: getTodayString(),
      }

      if (state.editingItemId) {
        const target = state.data.items.find((row) => row.id === state.editingItemId)
        if (target) {
          Object.assign(target, payload)
          showToast(`施策「${payload.name}」を更新しました`)
        }
      } else {
        const newItem = {
          id: generateNextId("FNL", state.data.items),
          ...payload,
        }
        state.data.items.unshift(newItem)
        showToast(`施策「${payload.name}」を登録しました`)
      }

      resetItemForm()
      await persistData()
      renderAll()
      switchTab("list")
    })

    // Master: Course CRUD
    $("course-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-course]")
      if (editBtn) {
        startEditCourse(editBtn.dataset.editCourse)
        return
      }

      const deleteBtn = e.target.closest("[data-delete-course]")
      if (deleteBtn) {
        const courseId = deleteBtn.dataset.deleteCourse
        const course = state.data.courses.find((c) => c.id === courseId)
        if (!course) return
        const linkedCount = state.data.items.filter((i) => i.courseId === courseId).length
        const extra =
          linkedCount > 0
            ? `\n※紐づく施策が${linkedCount}件あります（施策側は「未設定（共通）」表示になります）。`
            : ""
        if (!window.confirm(`商品・講座「${course.name}」を削除しますか？${extra}`)) {
          return
        }
        state.data.courses = state.data.courses.filter((c) => c.id !== courseId)
        for (const item of state.data.items) {
          if (item.courseId === courseId) {
            item.courseId = ""
          }
        }
        if (state.editingCourseId === courseId) {
          resetCourseForm()
        }
        await persistData()
        renderAll()
        showToast(`商品・講座「${course.name}」を削除しました`)
      }
    })

    $("course-cancel-btn").addEventListener("click", () => {
      resetCourseForm()
    })

    $("course-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("course-name").value.trim()
      if (!name) {
        showToast("講座・商品名を入力してください")
        $("course-name").focus()
        return
      }

      const price = sanitizeNonNegativeInt($("course-price").value, 0)
      const format = COURSE_FORMATS.includes($("course-format").value)
        ? $("course-format").value
        : COURSE_FORMATS[0]

      if (state.editingCourseId) {
        const target = state.data.courses.find((c) => c.id === state.editingCourseId)
        if (target) {
          target.name = name
          target.price = price
          target.format = format
          showToast(`商品・講座「${name}」を更新しました`)
        }
      } else {
        state.data.courses.push({
          id: generateNextId("CRS", state.data.courses),
          name,
          price,
          format,
        })
        showToast(`商品・講座「${name}」を追加しました`)
      }

      resetCourseForm()
      await persistData()
      renderAll()
    })

    // Master: Template CRUD
    $("template-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-template]")
      if (editBtn) {
        startEditTemplate(editBtn.dataset.editTemplate)
        return
      }

      const deleteBtn = e.target.closest("[data-delete-template]")
      if (deleteBtn) {
        const tplId = deleteBtn.dataset.deleteTemplate
        const tpl = state.data.templates.find((t) => t.id === tplId)
        if (!tpl) return
        if (!window.confirm(`ステップ配信ひな形「${tpl.name}」を削除しますか？`)) {
          return
        }
        state.data.templates = state.data.templates.filter((t) => t.id !== tplId)
        if (state.editingTemplateId === tplId) {
          resetTemplateForm()
        }
        await persistData()
        renderAll()
        showToast(`ステップ配信ひな形「${tpl.name}」を削除しました`)
      }
    })

    $("template-cancel-btn").addEventListener("click", () => {
      resetTemplateForm()
    })

    $("template-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("template-name").value.trim()
      const summary = $("template-summary").value.trim()
      if (!name) {
        showToast("テンプレ名を入力してください")
        $("template-name").focus()
        return
      }
      if (!summary) {
        showToast("件名・要点を入力してください")
        $("template-summary").focus()
        return
      }

      const days = Math.max(1, sanitizeNonNegativeInt($("template-days").value, 1))

      if (state.editingTemplateId) {
        const target = state.data.templates.find((t) => t.id === state.editingTemplateId)
        if (target) {
          target.name = name
          target.days = days
          target.summary = summary
          showToast(`ステップ配信ひな形「${name}」を更新しました`)
        }
      } else {
        state.data.templates.push({
          id: generateNextId("TPL", state.data.templates),
          name,
          days,
          summary,
        })
        showToast(`ステップ配信ひな形「${name}」を追加しました`)
      }

      resetTemplateForm()
      await persistData()
      renderAll()
    })

    // Data tab actions
    $("export-csv-btn").addEventListener("click", exportCsv)
    $("export-json-btn").addEventListener("click", exportJson)
    $("import-json-btn").addEventListener("click", () => {
      $("import-json-input").value = ""
      $("import-json-input").click()
    })
    $("import-json-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (file) {
        await importJsonFile(file)
      }
      e.target.value = ""
    })

    $("reseed-btn").addEventListener("click", reseedSampleData)
    $("reset-all-btn").addEventListener("click", resetAllData)
  }

  // Bootstrap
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

  document.addEventListener("DOMContentLoaded", init)
})()
