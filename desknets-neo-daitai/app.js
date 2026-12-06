;(() => {
  "use strict"

  const STORAGE_KEY = "desknets_neo_daitai_board_v1"
  const IDB_NAME = "desknets_neo_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "desknets-neo-board-data.json"

  const TYPE_LABELS = {
    schedule: "社内スケジュール",
    circular: "回覧板・社内通達",
    facility: "設備予約",
  }

  const STATUS_LABELS = {
    scheduled: "予定・予約確定",
    circulating: "回覧中（要確認）",
    confirmed: "確認済",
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

  let editingItemId = null
  let editingMemberId = null
  let editingFacilityId = null

  const filters = {
    keyword: "",
    type: "all",
    status: "all",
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

  function getThisWeekBounds() {
    const now = new Date()
    const day = now.getDay()
    const diffToMon = day === 0 ? -6 : 1 - day
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon)
    const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6)
    return { start: formatDate(mon), end: formatDate(sun) }
  }

  function isInThisWeek(dateStr) {
    if (!dateStr) return false
    const { start, end } = getThisWeekBounds()
    return dateStr >= start && dateStr <= end
  }

  function createSeedState() {
    const nowStamp = formatDateTime(new Date())
    return {
      version: 1,
      members: [
        { id: "EMP-001", name: "伊藤 誠一", dept: "総務部・課長" },
        { id: "EMP-002", name: "中村 彩香", dept: "営業一課・リーダー" },
        { id: "EMP-003", name: "渡辺 拓海", dept: "製造管理課・主任" },
        { id: "EMP-004", name: "小林 真由美", dept: "経理総務課・担当" },
      ],
      facilities: [
        { id: "EQP-001", name: "大会議室A（12名）", note: "大型ディスプレイ・Web会議マイク常設" },
        { id: "EQP-002", name: "応接室B（4名）", note: "来客商談・採用面接用" },
        { id: "EQP-003", name: "社用車 カローラ（名古屋500）", note: "法人訪問・ETCカード搭載" },
        { id: "EQP-004", name: "社用プロジェクター #2", note: "展示会・社外プレゼン貸出用" },
      ],
      items: [
        {
          id: "DN-001",
          type: "schedule",
          title: "株式会社青葉製作所 月次定例・来期生産計画打ち合わせ",
          owner: "中村 彩香",
          date: offsetDays(0),
          time: "14:00〜15:30",
          status: "scheduled",
          facility: "大会議室A（12名）",
          target: "中村 彩香、渡辺 拓海、先方2名",
          body: "青葉製作所より購買課長・生産管理担当が来社。来期ロット単価と納期短縮案を提示予定。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "DN-002",
          type: "circular",
          title: "【全社回覧】年末調整書類の提出期限および扶養控除等申告書の記入例",
          owner: "小林 真由美",
          date: offsetDays(2),
          time: "期限 17:00",
          status: "circulating",
          facility: "",
          target: "全社員（正社員・パート含む）",
          body: "生命保険料控除証明書・住宅ローン残高証明書を添えて、今週末までに経理総務課へ提出してください。確認後ステータスを更新願います。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "DN-003",
          type: "facility",
          title: "東海精機株式会社 納品立会い・品質チェック訪問（社用車予約）",
          owner: "渡辺 拓海",
          date: offsetDays(1),
          time: "09:30〜13:00",
          status: "scheduled",
          facility: "社用車 カローラ（名古屋500）",
          target: "渡辺 拓海",
          body: "岡崎工場へ試作部品12点を搬入。帰社時にガソリン残量を確認し、鍵は総務カウンターへ返却予定。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "DN-004",
          type: "circular",
          title: "【防災回覧】消防避難訓練の実施手順と非常持出袋の点検結果共有",
          owner: "伊藤 誠一",
          date: offsetDays(-1),
          time: "終日",
          status: "confirmed",
          facility: "",
          target: "各部署リーダー・防火管理者",
          body: "来月第2木曜の午前10時より避難訓練を実施します。各フロアの避難誘導係と点呼表を確認済みです。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "DN-005",
          type: "facility",
          title: "新卒・中途採用 一次面接（応接室B 予約）",
          owner: "伊藤 誠一",
          date: offsetDays(3),
          time: "16:00〜17:00",
          status: "scheduled",
          facility: "応接室B（4名）",
          target: "伊藤 誠一、中村 彩香",
          body: "営業職候補者1名の来社面接。15:45に空調・お茶準備を完了しておくこと。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
        },
        {
          id: "DN-006",
          type: "schedule",
          title: "中部ロジスティクス株式会社 倉庫システム切替ヒアリング",
          owner: "中村 彩香",
          date: offsetDays(-2),
          time: "10:30〜12:00",
          status: "done",
          facility: "社用プロジェクター #2",
          target: "中村 彩香、渡辺 拓海",
          body: "現行の入出庫CSVフォーマットを受領済み。来週中に初回見積案を作成して送付予定。",
          createdAt: nowStamp,
          updatedAt: nowStamp,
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

  function normalizeState(raw) {
    const nowStamp = formatDateTime(new Date())
    const members = Array.isArray(raw?.members)
      ? raw.members
          .filter((m) => m && typeof m.name === "string" && m.name.trim())
          .map((m, idx) => ({
            id:
              typeof m.id === "string" && m.id.trim()
                ? m.id.trim()
                : `EMP-${String(idx + 1).padStart(3, "0")}`,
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
                : `EQP-${String(idx + 1).padStart(3, "0")}`,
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
                : `DN-${String(idx + 1).padStart(3, "0")}`,
            type: VALID_TYPES.has(it.type) ? it.type : "schedule",
            title: it.title.trim(),
            owner: typeof it.owner === "string" ? it.owner.trim() : "",
            date: typeof it.date === "string" ? it.date.trim() : offsetDays(0),
            time: typeof it.time === "string" ? it.time.trim() : "",
            status: VALID_STATUSES.has(it.status) ? it.status : "scheduled",
            facility: typeof it.facility === "string" ? it.facility.trim() : "",
            target: typeof it.target === "string" ? it.target.trim() : "",
            body: typeof it.body === "string" ? it.body : "",
            createdAt: typeof it.createdAt === "string" && it.createdAt ? it.createdAt : nowStamp,
            updatedAt: typeof it.updatedAt === "string" && it.updatedAt ? it.updatedAt : nowStamp,
          }))
      : []

    return { version: 1, items, members, facilities }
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
      // Ignore storage quota errors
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

  function renderKpis() {
    const total = state.items.length
    const weekSchedules = state.items.filter(
      (it) => it.type === "schedule" && isInThisWeek(it.date),
    ).length
    const unreadCirculars = state.items.filter(
      (it) => it.type === "circular" && it.status === "circulating",
    ).length
    const activeBookings = state.items.filter(
      (it) => (it.type === "facility" || it.facility) && it.status === "scheduled",
    ).length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-week-schedule").textContent = `${weekSchedules}件`
    document.getElementById("kpi-unread-circular").textContent = `${unreadCirculars}件`
    document.getElementById("kpi-active-booking").textContent = `${activeBookings}件`
  }

  function renderSelectOptions() {
    const ownerSel = document.getElementById("item-owner")
    const facSel = document.getElementById("item-facility")
    const prevOwner = ownerSel.value
    const prevFac = facSel.value

    if (state.members.length === 0) {
      ownerSel.innerHTML = `<option value="">（マスタに社員を追加してください）</option>`
    } else {
      ownerSel.innerHTML = state.members
        .map(
          (m) =>
            `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}${m.dept ? `（${escapeHtml(m.dept)}）` : ""}</option>`,
        )
        .join("")
    }

    facSel.innerHTML =
      `<option value="">指定なし</option>` +
      state.facilities
        .map((f) => `<option value="${escapeHtml(f.name)}">${escapeHtml(f.name)}</option>`)
        .join("")

    if (prevOwner && [...ownerSel.options].some((o) => o.value === prevOwner)) {
      ownerSel.value = prevOwner
    }
    if (prevFac && [...facSel.options].some((o) => o.value === prevFac)) {
      facSel.value = prevFac
    }
  }

  function renderRecordList() {
    const kw = filters.keyword.trim().toLowerCase()
    const filtered = state.items.filter((it) => {
      if (filters.type !== "all" && it.type !== filters.type) return false
      if (filters.status !== "all" && it.status !== filters.status) return false
      if (kw) {
        const hay =
          `${it.id} ${it.title} ${it.owner} ${it.facility} ${it.target} ${it.body}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    document.getElementById("list-count-text").textContent =
      `${filtered.length}件を表示中（全${state.items.length}件）`

    const container = document.getElementById("record-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致するスケジュール・回覧板・設備予約がありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((it) => {
        const statusOptions = Object.entries(STATUS_LABELS)
          .map(
            ([k, label]) =>
              `<option value="${k}" ${it.status === k ? "selected" : ""}>${escapeHtml(label)}</option>`,
          )
          .join("")

        return `
        <article class="record-card type-${escapeHtml(it.type)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(it.id)}</div>
              <h3 class="record-title">${escapeHtml(it.title)}</h3>
            </div>
            <div class="record-badges">
              <span class="badge badge-type-${escapeHtml(it.type)}">${escapeHtml(TYPE_LABELS[it.type] || it.type)}</span>
              <span class="badge badge-status-${escapeHtml(it.status)}">${escapeHtml(STATUS_LABELS[it.status] || it.status)}</span>
            </div>
          </div>
          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">対象日 / 期限</span>
              <span class="meta-value">${escapeHtml(it.date || "-")}${it.time ? ` ${escapeHtml(it.time)}` : ""}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">起票・担当者</span>
              <span class="meta-value">${escapeHtml(it.owner || "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">利用設備</span>
              <span class="meta-value">${escapeHtml(it.facility || "なし")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">回覧先・参加者</span>
              <span class="meta-value">${escapeHtml(it.target || "指定なし")}</span>
            </div>
          </div>
          ${it.body ? `<div class="record-memo">${escapeHtml(it.body)}</div>` : ""}
          <div class="record-footer">
            <div class="quick-status-wrap">
              <select class="quick-status-select" data-quick-status="${escapeHtml(it.id)}" aria-label="ステータス変更">
                ${statusOptions}
              </select>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-item="${escapeHtml(it.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-item="${escapeHtml(it.id)}">削除</button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("member-count-badge").textContent = `${state.members.length}名`
    document.getElementById("facility-count-badge").textContent = `${state.facilities.length}件`

    const memList = document.getElementById("member-list")
    if (state.members.length === 0) {
      memList.innerHTML = `<div class="empty-state compact">社員マスタが登録されていません。</div>`
    } else {
      memList.innerHTML = state.members
        .map(
          (m) => `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(m.name)}</span>
              <span class="master-desc">${escapeHtml(m.dept || "部署未設定")}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-member="${escapeHtml(m.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-member="${escapeHtml(m.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }

    const facList = document.getElementById("facility-list")
    if (state.facilities.length === 0) {
      facList.innerHTML = `<div class="empty-state compact">設備マスタが登録されていません。</div>`
    } else {
      facList.innerHTML = state.facilities
        .map(
          (f) => `
          <div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(f.name)}</span>
              <span class="master-desc">${escapeHtml(f.note || "備考なし")}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-facility="${escapeHtml(f.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-facility="${escapeHtml(f.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }
  }

  function renderAll() {
    renderSelectOptions()
    renderKpis()
    renderRecordList()
    renderMasters()
    renderStorageStatus()
  }

  function resetItemForm() {
    editingItemId = null
    document.getElementById("board-form").reset()
    document.getElementById("item-id").value = ""
    document.getElementById("item-date").value = offsetDays(0)
    document.getElementById("form-heading").textContent = "新規スケジュール・回覧板・設備予約の登録"
    document.getElementById("btn-submit-item").textContent = "この内容で登録する"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function resetMemberForm() {
    editingMemberId = null
    document.getElementById("member-form").reset()
    document.getElementById("member-edit-id").value = ""
    document.getElementById("member-edit-banner").classList.add("hidden")
    document.getElementById("btn-member-submit").textContent = "社員を追加"
  }

  function resetFacilityForm() {
    editingFacilityId = null
    document.getElementById("facility-form").reset()
    document.getElementById("facility-edit-id").value = ""
    document.getElementById("facility-edit-banner").classList.add("hidden")
    document.getElementById("btn-facility-submit").textContent = "設備を追加"
  }

  function resetAllEditStates() {
    resetItemForm()
    resetMemberForm()
    resetFacilityForm()
  }

  function syncTypeChips() {
    document.querySelectorAll("#type-chips .chip-btn").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.chipType === filters.type)
    })
  }

  // --- Event bindings ---
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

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
  document.getElementById("btn-fs-connect").addEventListener("click", connectFolder)
  document.getElementById("btn-fs-reconnect").addEventListener("click", reconnectFolder)
  document.getElementById("btn-fs-disconnect").addEventListener("click", disconnectFolder)

  document.getElementById("filter-keyword").addEventListener("input", (e) => {
    filters.keyword = e.target.value
    renderRecordList()
  })

  document.getElementById("filter-type").addEventListener("change", (e) => {
    filters.type = e.target.value
    syncTypeChips()
    renderRecordList()
  })

  document.getElementById("filter-status").addEventListener("change", (e) => {
    filters.status = e.target.value
    renderRecordList()
  })

  document.getElementById("type-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("button[data-chip-type]")
    if (!chip) return
    filters.type = chip.dataset.chipType
    document.getElementById("filter-type").value = filters.type
    syncTypeChips()
    renderRecordList()
  })

  document.getElementById("btn-reset-filters").addEventListener("click", () => {
    filters.keyword = ""
    filters.type = "all"
    filters.status = "all"
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-type").value = "all"
    document.getElementById("filter-status").value = "all"
    syncTypeChips()
    renderRecordList()
  })

  document.getElementById("record-list").addEventListener("change", async (e) => {
    const sel = e.target.closest("select[data-quick-status]")
    if (!sel) return
    const item = state.items.find((it) => it.id === sel.dataset.quickStatus)
    if (!item || !VALID_STATUSES.has(sel.value)) return
    item.status = sel.value
    item.updatedAt = formatDateTime(new Date())
    await saveState()
    renderAll()
    showToast(`ステータスを「${STATUS_LABELS[item.status]}」に更新しました`)
  })

  document.getElementById("record-list").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("button[data-edit-item]")
    if (editBtn) {
      const item = state.items.find((it) => it.id === editBtn.dataset.editItem)
      if (!item) return
      editingItemId = item.id
      renderSelectOptions()
      document.getElementById("item-id").value = item.id
      document.getElementById("item-type").value = item.type
      document.getElementById("item-status").value = item.status
      document.getElementById("item-title").value = item.title
      const ownerSel = document.getElementById("item-owner")
      if (item.owner && ![...ownerSel.options].some((o) => o.value === item.owner)) {
        ownerSel.insertAdjacentHTML(
          "beforeend",
          `<option value="${escapeHtml(item.owner)}">${escapeHtml(item.owner)}</option>`,
        )
      }
      ownerSel.value = item.owner
      document.getElementById("item-date").value = item.date
      document.getElementById("item-time").value = item.time || ""
      const facSel = document.getElementById("item-facility")
      if (item.facility && ![...facSel.options].some((o) => o.value === item.facility)) {
        facSel.insertAdjacentHTML(
          "beforeend",
          `<option value="${escapeHtml(item.facility)}">${escapeHtml(item.facility)}</option>`,
        )
      }
      facSel.value = item.facility || ""
      document.getElementById("item-target").value = item.target || ""
      document.getElementById("item-body").value = item.body || ""
      document.getElementById("form-heading").textContent = "スケジュール・回覧板・設備予約の編集"
      document.getElementById("btn-submit-item").textContent = "変更を保存する"
      document.getElementById("form-edit-banner-text").textContent =
        `編集中: ${item.id} ${item.title}`
      document.getElementById("form-edit-banner").classList.remove("hidden")
      switchTab("form")
      return
    }

    const delBtn = e.target.closest("button[data-delete-item]")
    if (delBtn) {
      const idx = state.items.findIndex((it) => it.id === delBtn.dataset.deleteItem)
      if (idx === -1) return
      const target = state.items[idx]
      if (!window.confirm(`「${target.title}」を削除してよろしいですか？`)) return
      state.items.splice(idx, 1)
      if (editingItemId === target.id) resetItemForm()
      await saveState()
      renderAll()
      showToast("アイテムを削除しました")
    }
  })

  document.getElementById("board-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const title = document.getElementById("item-title").value.trim()
    const owner = document.getElementById("item-owner").value.trim()
    const date = document.getElementById("item-date").value
    if (!title || !owner || !date) {
      showToast("件名・担当者・対象日は必須入力です")
      return
    }
    const nowStamp = formatDateTime(new Date())
    const payload = {
      id: editingItemId || generateId("DN", state.items),
      type: document.getElementById("item-type").value,
      status: document.getElementById("item-status").value,
      title,
      owner,
      date,
      time: document.getElementById("item-time").value.trim(),
      facility: document.getElementById("item-facility").value.trim(),
      target: document.getElementById("item-target").value.trim(),
      body: document.getElementById("item-body").value.trim(),
      createdAt: nowStamp,
      updatedAt: nowStamp,
    }

    if (editingItemId) {
      const idx = state.items.findIndex((it) => it.id === editingItemId)
      if (idx !== -1) {
        payload.createdAt = state.items[idx].createdAt
        state.items[idx] = payload
      }
      showToast("内容を更新しました")
    } else {
      state.items.unshift(payload)
      showToast("新規登録しました")
    }
    await saveState()
    resetItemForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("btn-reset-form").addEventListener("click", resetItemForm)
  document.getElementById("btn-cancel-edit").addEventListener("click", resetItemForm)

  // Member master events
  document.getElementById("member-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const name = document.getElementById("member-name").value.trim()
    const dept = document.getElementById("member-dept").value.trim()
    if (!name || !dept) {
      showToast("氏名と部署・役職を入力してください")
      return
    }
    if (editingMemberId) {
      const m = state.members.find((row) => row.id === editingMemberId)
      if (m) {
        m.name = name
        m.dept = dept
      }
      showToast("社員情報を更新しました")
    } else {
      state.members.push({ id: generateId("EMP", state.members), name, dept })
      showToast("社員を追加しました")
    }
    await saveState()
    resetMemberForm()
    renderAll()
  })

  document.getElementById("btn-member-cancel").addEventListener("click", resetMemberForm)

  document.getElementById("member-list").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("button[data-edit-member]")
    if (editBtn) {
      const m = state.members.find((row) => row.id === editBtn.dataset.editMember)
      if (!m) return
      editingMemberId = m.id
      document.getElementById("member-edit-id").value = m.id
      document.getElementById("member-name").value = m.name
      document.getElementById("member-dept").value = m.dept
      document.getElementById("member-edit-banner-text").textContent = `編集中: ${m.name}`
      document.getElementById("member-edit-banner").classList.remove("hidden")
      document.getElementById("btn-member-submit").textContent = "社員を更新"
      return
    }
    const delBtn = e.target.closest("button[data-delete-member]")
    if (delBtn) {
      const idx = state.members.findIndex((row) => row.id === delBtn.dataset.deleteMember)
      if (idx === -1) return
      const target = state.members[idx]
      if (!window.confirm(`社員「${target.name}」をマスタから削除しますか？`)) return
      state.members.splice(idx, 1)
      if (editingMemberId === target.id) resetMemberForm()
      await saveState()
      renderAll()
      showToast("社員を削除しました")
    }
  })

  // Facility master events
  document.getElementById("facility-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const name = document.getElementById("facility-name").value.trim()
    const note = document.getElementById("facility-note").value.trim()
    if (!name) {
      showToast("設備名称を入力してください")
      return
    }
    if (editingFacilityId) {
      const f = state.facilities.find((row) => row.id === editingFacilityId)
      if (f) {
        f.name = name
        f.note = note
      }
      showToast("設備情報を更新しました")
    } else {
      state.facilities.push({ id: generateId("EQP", state.facilities), name, note })
      showToast("設備を追加しました")
    }
    await saveState()
    resetFacilityForm()
    renderAll()
  })

  document.getElementById("btn-facility-cancel").addEventListener("click", resetFacilityForm)

  document.getElementById("facility-list").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("button[data-edit-facility]")
    if (editBtn) {
      const f = state.facilities.find((row) => row.id === editBtn.dataset.editFacility)
      if (!f) return
      editingFacilityId = f.id
      document.getElementById("facility-edit-id").value = f.id
      document.getElementById("facility-name").value = f.name
      document.getElementById("facility-note").value = f.note || ""
      document.getElementById("facility-edit-banner-text").textContent = `編集中: ${f.name}`
      document.getElementById("facility-edit-banner").classList.remove("hidden")
      document.getElementById("btn-facility-submit").textContent = "設備を更新"
      return
    }
    const delBtn = e.target.closest("button[data-delete-facility]")
    if (delBtn) {
      const idx = state.facilities.findIndex((row) => row.id === delBtn.dataset.deleteFacility)
      if (idx === -1) return
      const target = state.facilities[idx]
      if (!window.confirm(`設備「${target.name}」をマスタから削除しますか？`)) return
      state.facilities.splice(idx, 1)
      if (editingFacilityId === target.id) resetFacilityForm()
      await saveState()
      renderAll()
      showToast("設備を削除しました")
    }
  })

  // Export / Import / Reset
  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const headers = [
      "ID",
      "種別",
      "ステータス",
      "件名",
      "対象日",
      "時間帯",
      "起票・担当者",
      "利用設備",
      "回覧先・参加者",
      "詳細メモ",
      "更新日時",
    ]
    const rows = state.items.map((it) =>
      [
        it.id,
        TYPE_LABELS[it.type] || it.type,
        STATUS_LABELS[it.status] || it.status,
        it.title,
        it.date,
        it.time,
        it.owner,
        it.facility,
        it.target,
        it.body,
        it.updatedAt,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `desknets-neo-board-${formatDate(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `desknets-neo-board-backup-${formatDate(new Date())}.json`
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
        if (!parsed || !Array.isArray(parsed.items)) throw new Error("invalid")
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
        "登録済みの予定・回覧板・設備予約およびマスタをすべて削除して0件に初期化しますか？",
      )
    ) {
      return
    }
    state = { version: 1, items: [], members: [], facilities: [] }
    resetAllEditStates()
    await saveState()
    renderAll()
    showToast("全データを初期化しました")
  })

  loadLocalState()
  resetItemForm()
  renderAll()
  restoreSavedFolderHandle()
})()
