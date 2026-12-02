;(() => {
  "use strict"

  const STORAGE_KEY = "cybozuoffice_daitai_portal_v1"
  const IDB_NAME = "cybozuoffice_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "cybozuoffice-portal-data.json"

  const TYPE_LABELS = {
    bulletin: "社内掲示板",
    schedule: "スケジュール予定",
    approval: "簡易稟議",
  }

  const STATUS_LABELS = {
    published: "公開中",
    pending: "承認待ち",
    approved: "承認済",
    done: "完了",
  }

  const VALID_TYPES = new Set(Object.keys(TYPE_LABELS))
  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))

  let state = {
    version: 1,
    items: [],
    members: [],
    facilities: [],
  }

  let activeTab = "list"
  let editingItemId = null
  let editingMemberId = null
  let editingFacilityId = null

  let filters = {
    keyword: "",
    type: "all",
    status: "all",
  }

  let fsDirHandle = null
  let fsPendingHandle = null
  let lastSavedAt = ""
  let toastTimer = null

  // --- Date helpers ---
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

  function getThisWeekBounds() {
    const now = new Date()
    const day = now.getDay() // 0=Sun, 1=Mon...
    const diffToMon = day === 0 ? -6 : 1 - day
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon)
    const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6)
    return {
      start: formatDate(mon),
      end: formatDate(sun),
    }
  }

  function isInThisWeek(dateStr) {
    if (!dateStr) return false
    const { start, end } = getThisWeekBounds()
    return dateStr >= start && dateStr <= end
  }

  function getSameWeekOtherDate() {
    const now = new Date()
    return now.getDay() === 0 ? offsetDays(-1) : offsetDays(1)
  }

  // --- Seed data ---
  function createSeedState() {
    const nowStamp = formatDateTime(new Date())
    const today = offsetDays(0)
    const sameWeekOther = getSameWeekOtherDate()

    return {
      version: 1,
      members: [
        { id: "MEM-001", name: "佐藤 健一", dept: "総務部・部長" },
        { id: "MEM-002", name: "鈴木 美咲", dept: "営業部・リーダー" },
        { id: "MEM-003", name: "高橋 翔太", dept: "業務推進課・担当" },
        { id: "MEM-004", name: "田中 優子", dept: "経理課・主任" },
      ],
      facilities: [
        { id: "FAC-001", name: "第1会議室（8名）", note: "来客商談・プロジェクター常設" },
        { id: "FAC-002", name: "社用車 プリウス（品川500）", note: "営業訪問・ETCカード搭載" },
        { id: "FAC-003", name: "貸出用モバイルWi-Fi #1", note: "出張・リモート商談向け" },
      ],
      items: [
        {
          id: "PTL-001",
          type: "bulletin",
          title: "【全社連絡】来週月曜のファイルサーバー保守と朝礼時間変更のお知らせ",
          author: "佐藤 健一",
          date: today,
          status: "published",
          facility: "",
          body: "来週月曜 8:30〜9:00 に社内NASの定期バックアップ点検を実施します。これに伴い、全体朝礼は 9:15 開始に変更します。共有フォルダの一時切断が発生するためご注意ください。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "PTL-002",
          type: "approval",
          title: "営業部向け ノートPC 2台更新およびUSB-Cドック購入稟議（計286,000円）",
          author: "鈴木 美咲",
          date: offsetDays(2),
          status: "pending",
          facility: "",
          body: "2021年導入の営業用端末2台でバッテリー劣化およびWeb会議時の動作遅延が顕著なため、入替購入を申請します。見積書は総務部共有フォルダに格納済みです。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "PTL-003",
          type: "schedule",
          title: "株式会社ミライ商事 定例商談・秋期提案ヒアリング（14:00〜15:30）",
          author: "鈴木 美咲",
          date: sameWeekOther,
          status: "published",
          facility: "第1会議室（8名）",
          body: "先方より営業部長・購買担当の計2名が来社予定。プロジェクター接続確認を13:45までに完了しておくこと。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "PTL-004",
          type: "schedule",
          title: "横浜倉庫 現地棚卸し・納品チェック（10:00〜12:30）",
          author: "高橋 翔太",
          date: today,
          status: "done",
          facility: "社用車 プリウス（品川500）",
          body: "期末在庫の現物照合と破損ケースの交換対応。帰社後に経理課へ検収伝票を提出済み。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "PTL-005",
          type: "approval",
          title: "来期クラウド会計・勤怠連携オプション契約更新の件（年額144,000円）",
          author: "田中 優子",
          date: offsetDays(-1),
          status: "approved",
          facility: "",
          body: "現行プランのまま自動更新予定。月額換算12,000円（税別）で従来と金額変更なし。部長承認済み、月末に請求書受領予定。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "PTL-006",
          type: "bulletin",
          title: "夏季休業期間の緊急連絡体制・代表電話の留守番設定について",
          author: "田中 優子",
          date: offsetDays(4),
          status: "published",
          facility: "貸出用モバイルWi-Fi #1",
          body: "休業期間中の緊急連絡当番表を更新しました。保守対応で外出する担当者は「貸出用モバイルWi-Fi #1」を事前に総務カウンターで受け取ってください。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
      ],
    }
  }

  // --- Utilities ---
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
    }, 3200)
  }

  function normalizeState(raw) {
    const nowStamp = formatDateTime(new Date())
    const members = Array.isArray(raw?.members)
      ? raw.members
          .filter((m) => m && typeof m.name === "string" && m.name.trim())
          .map((m, idx) => ({
            id:
              typeof m.id === "string" && m.id.trim()
                ? m.id.trim()
                : `MEM-${String(idx + 1).padStart(3, "0")}`,
            name: m.name.trim(),
            dept: typeof m.dept === "string" ? m.dept.trim() : "",
          }))
      : []

    const facilities = Array.isArray(raw?.facilities)
      ? raw.facilities
          .filter((f) => f && typeof f.name === "string" && f.name.trim())
          .map((f, idx) => ({
            id:
              typeof f.id === "string" && f.id.trim()
                ? f.id.trim()
                : `FAC-${String(idx + 1).padStart(3, "0")}`,
            name: f.name.trim(),
            note: typeof f.note === "string" ? f.note.trim() : "",
          }))
      : []

    const items = Array.isArray(raw?.items)
      ? raw.items
          .filter((it) => it && typeof it.title === "string" && it.title.trim())
          .map((it, idx) => ({
            id:
              typeof it.id === "string" && it.id.trim()
                ? it.id.trim()
                : `PTL-${String(idx + 1).padStart(3, "0")}`,
            type: VALID_TYPES.has(it.type) ? it.type : "bulletin",
            title: it.title.trim(),
            author: typeof it.author === "string" ? it.author.trim() : "",
            date: typeof it.date === "string" ? it.date.trim() : offsetDays(0),
            status: VALID_STATUSES.has(it.status) ? it.status : "published",
            facility: typeof it.facility === "string" ? it.facility.trim() : "",
            body: typeof it.body === "string" ? it.body : "",
            createdAt: typeof it.createdAt === "string" && it.createdAt ? it.createdAt : nowStamp,
            updatedAt: typeof it.updatedAt === "string" && it.updatedAt ? it.updatedAt : nowStamp,
          }))
      : []

    return {
      version: 1,
      items,
      members,
      facilities,
    }
  }

  // --- IndexedDB for File System Access API directory handle ---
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

  // --- Persistence ---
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

  function saveLocalOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatDateTime(new Date())
    } catch {
      // Ignore quota errors gracefully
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

  // --- Tab navigation ---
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
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // --- Rendering ---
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
      const msg = `保存先: ブラウザ内保存（localStorage）※このブラウザはフォルダ自動保存非対応 ${timeSuffix}`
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
      const msg = `保存先: フォルダ自動保存中「${fsDirHandle.name}/${DATA_FILENAME}」${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.textContent = "保存フォルダを変更"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを変更"
      btnFsConnect.classList.remove("hidden")
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else if (fsPendingHandle) {
      bar.classList.add("is-reconnect")
      const msg = `保存先: フォルダ「${fsPendingHandle.name}」は再接続待ち（現在はlocalStorageへ保存中）`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.textContent = "別フォルダを選択"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnFsConnect.textContent = "別フォルダを選択"
      btnFsConnect.classList.remove("hidden")
      btnFsReconnect.classList.remove("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else {
      const msg = `保存先: ブラウザ内保存（localStorage）${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.textContent = "フォルダ自動保存を設定"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを選択"
      btnFsConnect.classList.remove("hidden")
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
    }
  }

  function renderKpis() {
    const total = state.items.length
    const bulletins = state.items.filter((it) => it.type === "bulletin").length
    const pendingApprovals = state.items.filter(
      (it) => it.type === "approval" && it.status === "pending",
    ).length
    const weekSchedules = state.items.filter(
      (it) => it.type === "schedule" && isInThisWeek(it.date),
    ).length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-bulletin").textContent = `${bulletins}件`
    document.getElementById("kpi-pending").textContent = `${pendingApprovals}件`
    document.getElementById("kpi-week-schedule").textContent = `${weekSchedules}件`
  }

  function getFilteredItems() {
    const kw = filters.keyword.trim().toLowerCase()
    return state.items
      .filter((it) => {
        if (filters.type !== "all" && it.type !== filters.type) return false
        if (filters.status !== "all" && it.status !== filters.status) return false
        if (kw) {
          const hay = [
            it.id,
            it.title,
            it.author,
            it.facility,
            it.body,
            TYPE_LABELS[it.type],
            STATUS_LABELS[it.status],
          ]
            .join(" ")
            .toLowerCase()
          if (!hay.includes(kw)) return false
        }
        return true
      })
      .sort((a, b) => {
        // Pending approvals first, then newest date
        const aUrgent = a.type === "approval" && a.status === "pending" ? 0 : 1
        const bUrgent = b.type === "approval" && b.status === "pending" ? 0 : 1
        if (aUrgent !== bUrgent) return aUrgent - bUrgent
        return String(b.date || "").localeCompare(String(a.date || ""))
      })
  }

  function getQuickToggleMeta(item) {
    if (item.type === "approval") {
      if (item.status === "pending" || item.status === "published") {
        return { nextStatus: "approved", label: "承認済にする", btnClass: "btn-success" }
      }
      if (item.status === "approved") {
        return { nextStatus: "done", label: "完了にする", btnClass: "btn-secondary" }
      }
      return { nextStatus: "pending", label: "承認待ちに戻す", btnClass: "btn-warning" }
    }
    if (item.status === "done") {
      return { nextStatus: "published", label: "公開中に戻す", btnClass: "btn-secondary" }
    }
    return { nextStatus: "done", label: "完了にする", btnClass: "btn-success" }
  }

  function findMemberDept(authorName) {
    const found = state.members.find((m) => m.name === authorName)
    return found && found.dept ? `（${found.dept}）` : ""
  }

  function renderList() {
    renderKpis()

    const listEl = document.getElementById("record-list")
    const countEl = document.getElementById("list-count-text")
    const filtered = getFilteredItems()

    countEl.textContent = `${filtered.length}件を表示中（全${state.items.length}件）`

    if (state.items.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p><strong>投稿・予定・稟議はまだ登録されていません（0件）</strong></p>
          <p>新規登録タブから作成するか、サンプルデータを再投入して動作を体験できます。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-action="empty-new">＋ 新規登録へ</button>
            <button type="button" class="btn btn-warning btn-sm" data-action="empty-reseed">サンプルデータを投入</button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p><strong>条件に一致する項目がありません</strong></p>
          <p>検索キーワードや種別・ステータス絞り込みを変更してください。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-sm" data-action="empty-clear-filters">絞り込みを解除</button>
          </div>
        </div>
      `
      return
    }

    const today = offsetDays(0)

    listEl.innerHTML = filtered
      .map((item) => {
        const typeLabel = TYPE_LABELS[item.type] || item.type
        const statusLabel = STATUS_LABELS[item.status] || item.status
        const toggle = getQuickToggleMeta(item)
        const isOverdue =
          item.date &&
          item.date < today &&
          (item.status === "pending" || (item.type === "schedule" && item.status === "published"))
        const deptSuffix = findMemberDept(item.author)

        return `
          <article class="record-card type-${escapeHtml(item.type)}" data-item-id="${escapeHtml(item.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(item.id)}</div>
                <h3 class="record-title">${escapeHtml(item.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-type-${escapeHtml(item.type)}">${escapeHtml(typeLabel)}</span>
                <span class="badge badge-status-${escapeHtml(item.status)}">${escapeHtml(statusLabel)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">作成・担当者</span>
                <span class="meta-value">${escapeHtml(item.author || "未設定")}${escapeHtml(deptSuffix)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">対象日 / 期限</span>
                <span class="meta-value ${isOverdue ? "is-overdue" : ""}">
                  ${escapeHtml(item.date || "未設定")}${isOverdue ? "（期限超過）" : ""}
                </span>
              </div>
              <div class="meta-item">
                <span class="meta-label">関連施設・備品</span>
                <span class="meta-value">${escapeHtml(item.facility || "指定なし")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">最終更新</span>
                <span class="meta-value">${escapeHtml(item.updatedAt || "-")}</span>
              </div>
            </div>

            ${item.body ? `<div class="record-memo">${escapeHtml(item.body)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <button
                  type="button"
                  class="btn btn-sm ${escapeHtml(toggle.btnClass)}"
                  data-action="quick-toggle"
                  data-id="${escapeHtml(item.id)}"
                  data-next-status="${escapeHtml(toggle.nextStatus)}"
                >
                  ${escapeHtml(toggle.label)}
                </button>
                <select
                  class="quick-status-select"
                  aria-label="${escapeHtml(item.title)}のステータス変更"
                  data-action="quick-status"
                  data-id="${escapeHtml(item.id)}"
                >
                  <option value="published" ${item.status === "published" ? "selected" : ""}>公開中</option>
                  <option value="pending" ${item.status === "pending" ? "selected" : ""}>承認待ち</option>
                  <option value="approved" ${item.status === "approved" ? "selected" : ""}>承認済</option>
                  <option value="done" ${item.status === "done" ? "selected" : ""}>完了</option>
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-sm"
                  data-action="edit-item"
                  data-id="${escapeHtml(item.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-item"
                  data-id="${escapeHtml(item.id)}"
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

  function renderFormSelects(preserveAuthor = "", preserveFacility = "") {
    const authorSelect = document.getElementById("item-author")
    const facilitySelect = document.getElementById("item-facility")

    const currentAuthor = preserveAuthor || authorSelect.value
    const currentFacility = preserveFacility !== "" ? preserveFacility : facilitySelect.value

    // Author select
    const authorOptions = []
    if (state.members.length === 0) {
      authorOptions.push('<option value="">メンバー未登録（マスタ管理で追加してください）</option>')
    } else {
      for (const m of state.members) {
        const label = m.dept ? `${m.name}（${m.dept}）` : m.name
        authorOptions.push(`<option value="${escapeHtml(m.name)}">${escapeHtml(label)}</option>`)
      }
    }
    if (currentAuthor && !state.members.some((m) => m.name === currentAuthor)) {
      authorOptions.push(
        `<option value="${escapeHtml(currentAuthor)}">${escapeHtml(currentAuthor)}（マスタ削除済）</option>`,
      )
    }
    authorSelect.innerHTML = authorOptions.join("")
    if (currentAuthor) {
      authorSelect.value = currentAuthor
    } else if (state.members.length > 0) {
      authorSelect.value = state.members[0].name
    }

    // Facility select
    const facilityOptions = ['<option value="">指定なし</option>']
    for (const f of state.facilities) {
      const label = f.note ? `${f.name}（${f.note}）` : f.name
      facilityOptions.push(`<option value="${escapeHtml(f.name)}">${escapeHtml(label)}</option>`)
    }
    if (currentFacility && !state.facilities.some((f) => f.name === currentFacility)) {
      facilityOptions.push(
        `<option value="${escapeHtml(currentFacility)}">${escapeHtml(currentFacility)}（マスタ削除済）</option>`,
      )
    }
    facilitySelect.innerHTML = facilityOptions.join("")
    facilitySelect.value = currentFacility || ""
  }

  function renderMasterLists() {
    // Members
    const memberListEl = document.getElementById("member-list")
    document.getElementById("member-count-badge").textContent = `${state.members.length}名`

    if (state.members.length === 0) {
      memberListEl.innerHTML =
        '<div class="empty-state compact">メンバーはまだ登録されていません。下のフォームから追加してください。</div>'
    } else {
      memberListEl.innerHTML = state.members
        .map(
          (m) => `
        <div class="master-item">
          <div class="master-info">
            <span class="master-name">${escapeHtml(m.name)}</span>
            <span class="master-desc">${escapeHtml(m.dept || "部署・役職未設定")}</span>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="edit-member" data-id="${escapeHtml(m.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-member" data-id="${escapeHtml(m.id)}">削除</button>
          </div>
        </div>
      `,
        )
        .join("")
    }

    // Facilities
    const facilityListEl = document.getElementById("facility-list")
    document.getElementById("facility-count-badge").textContent = `${state.facilities.length}件`

    if (state.facilities.length === 0) {
      facilityListEl.innerHTML =
        '<div class="empty-state compact">施設・備品はまだ登録されていません。下のフォームから追加してください。</div>'
    } else {
      facilityListEl.innerHTML = state.facilities
        .map(
          (f) => `
        <div class="master-item">
          <div class="master-info">
            <span class="master-name">${escapeHtml(f.name)}</span>
            <span class="master-desc">${escapeHtml(f.note || "用途・備考なし")}</span>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="edit-facility" data-id="${escapeHtml(f.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-facility" data-id="${escapeHtml(f.id)}">削除</button>
          </div>
        </div>
      `,
        )
        .join("")
    }
  }

  function syncTypeChips() {
    document.querySelectorAll("#type-chips .chip-btn").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.chipType === filters.type)
    })
  }

  function renderAll() {
    renderStorageStatus()
    renderList()
    renderMasterLists()
    renderFormSelects()
    syncTypeChips()
  }

  // --- Portal item form logic ---
  function resetItemForm() {
    editingItemId = null
    document.getElementById("item-id").value = ""
    document.getElementById("item-type").value = "bulletin"
    document.getElementById("item-status").value = "published"
    document.getElementById("item-title").value = ""
    document.getElementById("item-date").value = offsetDays(0)
    document.getElementById("item-body").value = ""

    renderFormSelects(state.members[0]?.name || "", "")

    document.getElementById("form-heading").textContent = "新規投稿・予定・稟議の登録"
    document.getElementById("btn-submit-item").textContent = "この内容で登録する"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function startEditItem(id) {
    const item = state.items.find((it) => it.id === id)
    if (!item) return

    editingItemId = item.id
    document.getElementById("item-id").value = item.id
    document.getElementById("item-type").value = item.type
    document.getElementById("item-status").value = item.status
    document.getElementById("item-title").value = item.title
    document.getElementById("item-date").value = item.date || offsetDays(0)
    document.getElementById("item-body").value = item.body || ""

    renderFormSelects(item.author, item.facility)

    document.getElementById("form-heading").textContent = `項目を編集（${item.id}）`
    document.getElementById("btn-submit-item").textContent = "変更を保存する"
    document.getElementById("form-edit-banner-text").textContent =
      `編集中：${item.id}「${item.title}」`
    document.getElementById("form-edit-banner").classList.remove("hidden")

    switchTab("form")
  }

  async function handleItemFormSubmit(e) {
    e.preventDefault()

    const type = document.getElementById("item-type").value
    const status = document.getElementById("item-status").value
    const title = document.getElementById("item-title").value.trim()
    const author = document.getElementById("item-author").value.trim()
    const date = document.getElementById("item-date").value.trim()
    const facility = document.getElementById("item-facility").value.trim()
    const body = document.getElementById("item-body").value.trim()

    if (!title) {
      showToast("タイトルを入力してください")
      document.getElementById("item-title").focus()
      return
    }
    if (!author) {
      showToast(
        "作成・担当者を選択してください（0名の場合はマスタ管理でメンバーを追加してください）",
      )
      document.getElementById("item-author").focus()
      return
    }
    if (!date) {
      showToast("対象日 / 期限を入力してください")
      document.getElementById("item-date").focus()
      return
    }

    const nowStamp = formatDateTime(new Date())

    if (editingItemId) {
      const target = state.items.find((it) => it.id === editingItemId)
      if (target) {
        target.type = type
        target.status = status
        target.title = title
        target.author = author
        target.date = date
        target.facility = facility
        target.body = body
        target.updatedAt = nowStamp
      }
      await saveState()
      resetItemForm()
      renderAll()
      switchTab("list")
      showToast("変更を保存しました")
    } else {
      const newItem = {
        id: generateId("PTL", state.items),
        type,
        title,
        author,
        date,
        status,
        facility,
        body,
        createdAt: nowStamp,
        updatedAt: nowStamp,
      }
      state.items.unshift(newItem)
      await saveState()
      resetItemForm()
      renderAll()
      switchTab("list")
      showToast(`${TYPE_LABELS[type]}を登録しました（${newItem.id}）`)
    }
  }

  async function deleteItem(id) {
    const target = state.items.find((it) => it.id === id)
    if (!target) return
    if (
      !window.confirm(
        `「${target.title}」（${target.id}）を削除しますか？\nこの操作は取り消せません。`,
      )
    ) {
      return
    }
    state.items = state.items.filter((it) => it.id !== id)
    if (editingItemId === id) {
      resetItemForm()
    }
    await saveState()
    renderAll()
    showToast(`「${target.title}」を削除しました`)
  }

  async function updateItemStatus(id, nextStatus) {
    if (!VALID_STATUSES.has(nextStatus)) return
    const target = state.items.find((it) => it.id === id)
    if (!target) return
    target.status = nextStatus
    target.updatedAt = formatDateTime(new Date())
    await saveState()
    renderList()
    showToast(`ステータスを「${STATUS_LABELS[nextStatus]}」に更新しました`)
  }

  // --- Member Master CRUD ---
  function resetMemberForm() {
    editingMemberId = null
    document.getElementById("member-edit-id").value = ""
    document.getElementById("member-name").value = ""
    document.getElementById("member-dept").value = ""
    document.getElementById("member-edit-banner").classList.add("hidden")
    document.getElementById("btn-member-submit").textContent = "メンバーを追加"
  }

  function startEditMember(id) {
    const member = state.members.find((m) => m.id === id)
    if (!member) return
    editingMemberId = member.id
    document.getElementById("member-edit-id").value = member.id
    document.getElementById("member-name").value = member.name
    document.getElementById("member-dept").value = member.dept
    document.getElementById("member-edit-banner-text").textContent =
      `メンバー編集中：${member.name}`
    document.getElementById("member-edit-banner").classList.remove("hidden")
    document.getElementById("btn-member-submit").textContent = "メンバーを更新"
    document.getElementById("member-name").focus()
  }

  async function handleMemberFormSubmit(e) {
    e.preventDefault()
    const name = document.getElementById("member-name").value.trim()
    const dept = document.getElementById("member-dept").value.trim()

    if (!name) {
      showToast("氏名を入力してください")
      document.getElementById("member-name").focus()
      return
    }
    if (!dept) {
      showToast("部署・役職を入力してください")
      document.getElementById("member-dept").focus()
      return
    }

    if (editingMemberId) {
      const target = state.members.find((m) => m.id === editingMemberId)
      if (target) {
        const prevName = target.name
        target.name = name
        target.dept = dept
        // Reflect renamed member in existing items cleanly
        if (prevName !== name) {
          state.items.forEach((it) => {
            if (it.author === prevName) it.author = name
          })
        }
      }
      await saveState()
      resetMemberForm()
      renderAll()
      showToast(`メンバー「${name}」を更新しました`)
    } else {
      state.members.push({
        id: generateId("MEM", state.members),
        name,
        dept,
      })
      await saveState()
      resetMemberForm()
      renderAll()
      showToast(`メンバー「${name}」を追加しました`)
    }
  }

  async function deleteMember(id) {
    const target = state.members.find((m) => m.id === id)
    if (!target) return
    if (!window.confirm(`メンバー「${target.name}（${target.dept}）」を削除しますか？`)) {
      return
    }
    state.members = state.members.filter((m) => m.id !== id)
    if (editingMemberId === id) {
      resetMemberForm()
    }
    await saveState()
    renderAll()
    showToast(`メンバー「${target.name}」を削除しました`)
  }

  // --- Facility Master CRUD ---
  function resetFacilityForm() {
    editingFacilityId = null
    document.getElementById("facility-edit-id").value = ""
    document.getElementById("facility-name").value = ""
    document.getElementById("facility-note").value = ""
    document.getElementById("facility-edit-banner").classList.add("hidden")
    document.getElementById("btn-facility-submit").textContent = "施設・備品を追加"
  }

  function startEditFacility(id) {
    const facility = state.facilities.find((f) => f.id === id)
    if (!facility) return
    editingFacilityId = facility.id
    document.getElementById("facility-edit-id").value = facility.id
    document.getElementById("facility-name").value = facility.name
    document.getElementById("facility-note").value = facility.note
    document.getElementById("facility-edit-banner-text").textContent =
      `施設・備品編集中：${facility.name}`
    document.getElementById("facility-edit-banner").classList.remove("hidden")
    document.getElementById("btn-facility-submit").textContent = "施設・備品を更新"
    document.getElementById("facility-name").focus()
  }

  async function handleFacilityFormSubmit(e) {
    e.preventDefault()
    const name = document.getElementById("facility-name").value.trim()
    const note = document.getElementById("facility-note").value.trim()

    if (!name) {
      showToast("施設・備品の名称を入力してください")
      document.getElementById("facility-name").focus()
      return
    }

    if (editingFacilityId) {
      const target = state.facilities.find((f) => f.id === editingFacilityId)
      if (target) {
        const prevName = target.name
        target.name = name
        target.note = note
        if (prevName !== name) {
          state.items.forEach((it) => {
            if (it.facility === prevName) it.facility = name
          })
        }
      }
      await saveState()
      resetFacilityForm()
      renderAll()
      showToast(`施設・備品「${name}」を更新しました`)
    } else {
      state.facilities.push({
        id: generateId("FAC", state.facilities),
        name,
        note,
      })
      await saveState()
      resetFacilityForm()
      renderAll()
      showToast(`施設・備品「${name}」を追加しました`)
    }
  }

  async function deleteFacility(id) {
    const target = state.facilities.find((f) => f.id === id)
    if (!target) return
    if (!window.confirm(`施設・備品「${target.name}」を削除しますか？`)) {
      return
    }
    state.facilities = state.facilities.filter((f) => f.id !== id)
    if (editingFacilityId === id) {
      resetFacilityForm()
    }
    await saveState()
    renderAll()
    showToast(`施設・備品「${target.name}」を削除しました`)
  }

  // --- Data Export / Import / Reset ---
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

  function csvCell(val) {
    const s = String(val ?? "")
    return `"${s.replace(/"/g, '""')}"`
  }

  function exportCsv() {
    const headers = [
      "ID",
      "種別",
      "タイトル",
      "作成・担当者",
      "対象日/期限",
      "ステータス",
      "関連施設・備品",
      "本文・詳細",
      "作成日時",
      "更新日時",
    ]
    const rows = state.items.map((it) => [
      it.id,
      TYPE_LABELS[it.type] || it.type,
      it.title,
      it.author,
      it.date,
      STATUS_LABELS[it.status] || it.status,
      it.facility,
      it.body,
      it.createdAt,
      it.updatedAt,
    ])
    const csv = [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `cybozuoffice-portal-${offsetDays(0)}.csv`)
    showToast(`CSVを出力しました（${state.items.length}件・UTF-8 BOM付）`)
  }

  function exportJson() {
    const payload = {
      ...state,
      exportedAt: formatDateTime(new Date()),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    downloadBlob(blob, `cybozuoffice-portal-backup-${offsetDays(0)}.json`)
    showToast("JSONバックアップを保存しました")
  }

  async function handleImportJson(e) {
    const input = e.target
    const file = input.files && input.files[0]
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items)) {
        showToast("JSONファイルの形式が正しくありません（items配列が見つかりません）")
        input.value = ""
        return
      }

      const normalized = normalizeState(parsed)
      const ok = window.confirm(
        `バックアップファイル「${file.name}」から復元しますか？\n\n読み込み件数：投稿・予定・稟議 ${normalized.items.length}件 / メンバー ${normalized.members.length}名 / 施設・備品 ${normalized.facilities.length}件\n※現在のデータは上書きされます。`,
      )
      if (!ok) {
        input.value = ""
        return
      }

      state = normalized
      resetAllEditStates()
      resetFilters()
      await saveState()
      renderAll()
      showToast("JSONバックアップから復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    } finally {
      input.value = ""
    }
  }

  async function reseedSampleData() {
    const ok = window.confirm(
      "初期サンプルデータ（投稿・予定・稟議6件、メンバー4名、施設・備品3件）を再投入しますか？\n※現在のデータは上書きされます。",
    )
    if (!ok) return

    state = createSeedState()
    resetAllEditStates()
    resetFilters()
    await saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  async function resetAllData() {
    const ok = window.confirm(
      "すべての投稿・予定・稟議、メンバーマスタ、施設・備品マスタを完全に削除して0件にしますか？\n※この操作は取り消せません。",
    )
    if (!ok) return

    state = {
      version: 1,
      items: [],
      members: [],
      facilities: [],
    }
    resetAllEditStates()
    resetFilters()
    await saveState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  function resetAllEditStates() {
    resetItemForm()
    resetMemberForm()
    resetFacilityForm()
  }

  function resetFilters() {
    filters = { keyword: "", type: "all", status: "all" }
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-type").value = "all"
    document.getElementById("filter-status").value = "all"
    syncTypeChips()
  }

  // --- Event binding ---
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Header & quick nav buttons
    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetItemForm()
      switchTab("form")
    })
    document.getElementById("btn-list-new").addEventListener("click", () => {
      resetItemForm()
      switchTab("form")
    })
    document.getElementById("btn-bar-data").addEventListener("click", () => switchTab("data"))
    document.getElementById("btn-bar-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-bar-reconnect").addEventListener("click", reconnectFolder)

    // Filters
    document.getElementById("filter-keyword").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderList()
    })
    document.getElementById("filter-type").addEventListener("change", (e) => {
      filters.type = e.target.value
      syncTypeChips()
      renderList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      resetFilters()
      renderList()
    })

    document.getElementById("type-chips").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip-btn")
      if (!chip) return
      filters.type = chip.dataset.chipType || "all"
      document.getElementById("filter-type").value = filters.type
      syncTypeChips()
      renderList()
    })

    // Record list delegation
    const recordList = document.getElementById("record-list")
    recordList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "quick-toggle") {
        updateItemStatus(id, btn.dataset.nextStatus)
      } else if (action === "edit-item") {
        startEditItem(id)
      } else if (action === "delete-item") {
        deleteItem(id)
      } else if (action === "empty-new") {
        resetItemForm()
        switchTab("form")
      } else if (action === "empty-reseed") {
        reseedSampleData()
      } else if (action === "empty-clear-filters") {
        resetFilters()
        renderList()
      }
    })

    recordList.addEventListener("change", (e) => {
      const sel = e.target.closest('[data-action="quick-status"]')
      if (!sel) return
      updateItemStatus(sel.dataset.id, sel.value)
    })

    // Portal form
    document.getElementById("item-type").addEventListener("change", (e) => {
      if (editingItemId) return
      const statusEl = document.getElementById("item-status")
      if (e.target.value === "approval") {
        statusEl.value = "pending"
      } else {
        statusEl.value = "published"
      }
    })
    document.getElementById("portal-form").addEventListener("submit", handleItemFormSubmit)
    document.getElementById("btn-cancel-edit").addEventListener("click", () => {
      resetItemForm()
      showToast("編集をキャンセルしました")
    })
    document.getElementById("btn-reset-form").addEventListener("click", () => {
      resetItemForm()
      showToast("入力をリセットしました")
    })

    // Member master
    document.getElementById("member-form").addEventListener("submit", handleMemberFormSubmit)
    document.getElementById("btn-member-cancel").addEventListener("click", resetMemberForm)
    document.getElementById("member-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      if (btn.dataset.action === "edit-member") {
        startEditMember(btn.dataset.id)
      } else if (btn.dataset.action === "delete-member") {
        deleteMember(btn.dataset.id)
      }
    })

    // Facility master
    document.getElementById("facility-form").addEventListener("submit", handleFacilityFormSubmit)
    document.getElementById("btn-facility-cancel").addEventListener("click", resetFacilityForm)
    document.getElementById("facility-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      if (btn.dataset.action === "edit-facility") {
        startEditFacility(btn.dataset.id)
      } else if (btn.dataset.action === "delete-facility") {
        deleteFacility(btn.dataset.id)
      }
    })

    // Data management
    document.getElementById("btn-fs-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-fs-reconnect").addEventListener("click", reconnectFolder)
    document.getElementById("btn-fs-disconnect").addEventListener("click", disconnectFolder)
    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJson)
    document.getElementById("input-import-json").addEventListener("change", handleImportJson)
    document.getElementById("btn-reseed-sample").addEventListener("click", reseedSampleData)
    document.getElementById("btn-reset-all").addEventListener("click", resetAllData)
  }

  // --- Init ---
  function init() {
    loadLocalState()
    bindEvents()
    resetItemForm()
    renderAll()
    restoreSavedFolderHandle()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
