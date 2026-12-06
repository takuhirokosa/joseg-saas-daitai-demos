;(() => {
  "use strict"

  const STORAGE_KEY = "hacomono_daitai_board_v1"
  const IDB_NAME = "hacomono_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "hacomono-board-data.json"

  const STATUS_LABELS = {
    booked: "予約中",
    checkedin: "チェックイン済",
    waitlist: "キャンセル待ち",
    cancelled: "キャンセル",
  }

  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))

  let state = {
    version: 1,
    programs: [],
    plans: [],
    lessons: [],
  }

  let editingLessonId = null
  let editingProgramId = null
  let editingPlanId = null

  const filters = {
    keyword: "",
    programId: "all",
    status: "all",
    planId: "all",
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
      programs: [
        {
          id: "PR-001",
          name: "マシンピラティス基礎（50分）",
          instructor: "山本 涼子",
          capacity: 8,
          studio: "栄スタジオA",
        },
        {
          id: "PR-002",
          name: "パーソナルトレーニング（60分）",
          instructor: "大塚 翔太",
          capacity: 1,
          studio: "名駅パーソナル個室2",
        },
        {
          id: "PR-003",
          name: "暗闇インドアバイク（45分）",
          instructor: "RINA",
          capacity: 16,
          studio: "スタジオB（暗闇）",
        },
        {
          id: "PR-004",
          name: "骨盤調整ホットヨガ（60分）",
          instructor: "松田 佳奈",
          capacity: 12,
          studio: "ホットスタジオC",
        },
      ],
      plans: [
        { id: "PL-001", name: "月4回ライト会員", count: 4, price: 11000 },
        { id: "PL-002", name: "月8回レギュラー会員", count: 8, price: 18700 },
        { id: "PL-003", name: "パーソナル8回券（3ヶ月有効）", count: 8, price: 61600 },
        { id: "PL-004", name: "初回体験1回チケット", count: 1, price: 2200 },
      ],
      lessons: [
        {
          id: "LS-001",
          date: offsetDays(0),
          time: "10:00",
          programId: "PR-001",
          planId: "PL-002",
          member: "佐々木 陽菜",
          memberNo: "M-1042",
          remaining: 5,
          expire: offsetDays(24),
          status: "booked",
          seat: "リフォーマー #3",
          memo: "肩甲骨まわりのほぐし重点希望。靴下レンタル不要（持参）。",
        },
        {
          id: "LS-002",
          date: offsetDays(0),
          time: "13:00",
          programId: "PR-002",
          planId: "PL-003",
          member: "木村 俊介",
          memberNo: "M-0891",
          remaining: 1,
          expire: offsetDays(18),
          status: "booked",
          seat: "個室ラック #2",
          memo: "残回数あと1回。セッション終了後に次期8回券または月4回継続をご案内予定。",
        },
        {
          id: "LS-003",
          date: offsetDays(0),
          time: "18:30",
          programId: "PR-003",
          planId: "PL-001",
          member: "渡辺 彩香",
          memberNo: "M-1120",
          remaining: 2,
          expire: offsetDays(24),
          status: "booked",
          seat: "バイク B-07",
          memo: "仕事帰り参加。シューズ24.0cm事前セット済。",
        },
        {
          id: "LS-004",
          date: offsetDays(1),
          time: "11:00",
          programId: "PR-004",
          planId: "PL-004",
          member: "藤井 美咲",
          memberNo: "TR-205",
          remaining: 1,
          expire: offsetDays(7),
          status: "booked",
          seat: "マット席 #10",
          memo: "初回体験。入会キャンペーン（当日入会で入会金0円）の案内対象。",
        },
        {
          id: "LS-005",
          date: offsetDays(-1),
          time: "09:30",
          programId: "PR-001",
          planId: "PL-002",
          member: "小林 慶太",
          memberNo: "M-0965",
          remaining: 3,
          expire: offsetDays(24),
          status: "checkedin",
          seat: "リフォーマー #1",
          memo: "チェックイン＆1回消化完了。腰の張り軽減を確認、来週も同枠予約希望。",
        },
        {
          id: "LS-006",
          date: offsetDays(1),
          time: "19:30",
          programId: "PR-003",
          planId: "PL-001",
          member: "中島 健太",
          memberNo: "M-1088",
          remaining: 1,
          expire: offsetDays(14),
          status: "waitlist",
          seat: "キャンセル待ち1番",
          memo: "空きが出次第LINEまたは電話で繰り上げ連絡予定。",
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
    const programs = Array.isArray(raw?.programs)
      ? raw.programs
          .filter((p) => p && typeof p.name === "string" && p.name.trim())
          .map((p, idx) => ({
            id:
              typeof p.id === "string" && p.id.trim()
                ? p.id.trim()
                : `PR-${String(idx + 1).padStart(3, "0")}`,
            name: p.name.trim(),
            instructor: typeof p.instructor === "string" ? p.instructor.trim() : "",
            capacity: Math.max(1, Number(p.capacity) || 8),
            studio: typeof p.studio === "string" ? p.studio.trim() : "",
          }))
      : []

    const plans = Array.isArray(raw?.plans)
      ? raw.plans
          .filter((t) => t && typeof t.name === "string" && t.name.trim())
          .map((t, idx) => ({
            id:
              typeof t.id === "string" && t.id.trim()
                ? t.id.trim()
                : `PL-${String(idx + 1).padStart(3, "0")}`,
            name: t.name.trim(),
            count: Math.max(1, Number(t.count) || 4),
            price: Math.max(0, Number(t.price) || 0),
          }))
      : []

    const lessons = Array.isArray(raw?.lessons)
      ? raw.lessons
          .filter((l) => l && typeof l.member === "string" && l.member.trim())
          .map((l, idx) => ({
            id:
              typeof l.id === "string" && l.id.trim()
                ? l.id.trim()
                : `LS-${String(idx + 1).padStart(3, "0")}`,
            date: typeof l.date === "string" && l.date ? l.date : offsetDays(0),
            time: typeof l.time === "string" && l.time ? l.time : "10:00",
            programId: typeof l.programId === "string" ? l.programId.trim() : "",
            planId: typeof l.planId === "string" ? l.planId.trim() : "",
            member: l.member.trim(),
            memberNo: typeof l.memberNo === "string" ? l.memberNo.trim() : "",
            remaining: Math.max(0, Number(l.remaining) || 0),
            expire: typeof l.expire === "string" ? l.expire : "",
            status: VALID_STATUSES.has(l.status) ? l.status : "booked",
            seat: typeof l.seat === "string" ? l.seat.trim() : "",
            memo: typeof l.memo === "string" ? l.memo : "",
          }))
      : []

    return { version: 1, programs, plans, lessons }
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

  function getProgramById(id) {
    return state.programs.find((p) => p.id === id)
  }

  function getPlanById(id) {
    return state.plans.find((p) => p.id === id)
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
      const msg = `保存先: PCフォルダ「${fsDirHandle.name}/${DATA_FILENAME}」へ自動保存中 ${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.textContent = "保存フォルダを変更"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを変更"
      btnFsConnect.classList.remove("hidden")
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.remove("hidden")
      return
    }

    if (fsPendingHandle) {
      bar.classList.add("is-reconnect")
      const msg = `保存先: ブラウザ内保存中（前回フォルダ「${fsPendingHandle.name}」への再接続が必要） ${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.textContent = "別フォルダを選択"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnFsConnect.textContent = "別フォルダを選択"
      btnFsConnect.classList.remove("hidden")
      btnFsReconnect.classList.remove("hidden")
      btnFsDisconnect.classList.remove("hidden")
      return
    }

    const msg = `保存先: ブラウザ内保存（localStorage） ${timeSuffix}`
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

  function renderSelectOptions() {
    const filterProgram = document.getElementById("filter-program")
    const fProgram = document.getElementById("f-program")
    const fPlan = document.getElementById("f-plan")

    const prevProg = fProgram.value
    const prevPlan = fPlan.value

    filterProgram.innerHTML =
      `<option value="all">すべてのプログラム</option>` +
      state.programs
        .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`)
        .join("")
    filterProgram.value = state.programs.some((p) => p.id === filters.programId)
      ? filters.programId
      : "all"

    if (state.programs.length === 0) {
      fProgram.innerHTML = `<option value="">（先にタブ3でプログラムを登録してください）</option>`
    } else {
      fProgram.innerHTML = state.programs
        .map(
          (p) =>
            `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}（${escapeHtml(p.instructor || "担当未定")} / 定員${p.capacity}名）</option>`,
        )
        .join("")
      if (prevProg && state.programs.some((p) => p.id === prevProg)) {
        fProgram.value = prevProg
      }
    }

    if (state.plans.length === 0) {
      fPlan.innerHTML = `<option value="">（先にタブ3でプランを登録してください）</option>`
    } else {
      fPlan.innerHTML = state.plans
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（${t.count}回 / ¥${t.price.toLocaleString()}）</option>`,
        )
        .join("")
      if (prevPlan && state.plans.some((t) => t.id === prevPlan)) {
        fPlan.value = prevPlan
      }
    }
  }

  function renderPlanChips() {
    const container = document.getElementById("plan-chips")
    const chips = [
      `<button type="button" class="chip-btn ${filters.planId === "all" ? "active" : ""}" data-plan="all">すべてのプラン</button>`,
      ...state.plans.map(
        (t) =>
          `<button type="button" class="chip-btn ${filters.planId === t.id ? "active" : ""}" data-plan="${escapeHtml(t.id)}">${escapeHtml(t.name)}</button>`,
      ),
    ]
    container.innerHTML = chips.join("")
  }

  function renderKpis() {
    const total = state.lessons.length
    const booked = state.lessons.filter((l) => l.status === "booked").length
    const low = state.lessons.filter((l) => l.remaining <= 1 && l.status !== "cancelled").length
    const checkedin = state.lessons.filter((l) => l.status === "checkedin").length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-booked").textContent = `${booked}件`
    document.getElementById("kpi-low").textContent = `${low}名`
    document.getElementById("kpi-checkedin").textContent = `${checkedin}件`
  }

  function renderLessonList() {
    const kw = filters.keyword.trim().toLowerCase()
    const filtered = state.lessons
      .filter((l) => {
        if (filters.programId !== "all" && l.programId !== filters.programId) return false
        if (filters.status !== "all" && l.status !== filters.status) return false
        if (filters.planId !== "all" && l.planId !== filters.planId) return false
        if (kw) {
          const prog = getProgramById(l.programId)
          const plan = getPlanById(l.planId)
          const hay = [
            l.id,
            l.member,
            l.memberNo,
            l.seat,
            l.memo,
            prog ? prog.name : "",
            prog ? prog.instructor : "",
            prog ? prog.studio : "",
            plan ? plan.name : "",
          ]
            .join(" ")
            .toLowerCase()
          if (!hay.includes(kw)) return false
        }
        return true
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))

    document.getElementById("list-count-text").textContent =
      `${filtered.length}件を表示中（全${state.lessons.length}件）`

    const listEl = document.getElementById("lesson-list")
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state">条件に一致するレッスン予約がありません。条件をクリアするか「＋ レッスン予約を登録」から追加してください。</div>`
      return
    }

    listEl.innerHTML = filtered
      .map((l) => {
        const prog = getProgramById(l.programId)
        const plan = getPlanById(l.planId)
        const statusLabel = STATUS_LABELS[l.status] || l.status
        const remBadgeClass = l.remaining <= 1 ? "badge-danger" : "badge-accent"

        return `<article class="record-card status-${escapeHtml(l.status)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(l.id)} ｜ ${escapeHtml(l.date)} ${escapeHtml(l.time)}${l.memberNo ? ` ｜ 会員番号:${escapeHtml(l.memberNo)}` : ""}</div>
              <h3 class="record-title">${escapeHtml(l.member)}</h3>
              <div class="record-sub">${escapeHtml(prog ? prog.name : "未設定プログラム")}（講師：${escapeHtml(prog ? prog.instructor || "—" : "—")}）</div>
            </div>
            <div class="record-badges">
              <span class="badge badge-status-${escapeHtml(l.status)}">${escapeHtml(statusLabel)}</span>
              <span class="badge ${remBadgeClass}">残 ${l.remaining} 回</span>
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">会員プラン・回数券</span>
              <span class="meta-value">${escapeHtml(plan ? plan.name : "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">スタジオ・枠</span>
              <span class="meta-value">${escapeHtml(prog ? prog.studio || "—" : "—")}${l.seat ? ` / ${escapeHtml(l.seat)}` : ""}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">有効期限</span>
              <span class="meta-value">${escapeHtml(l.expire || "設定なし")}</span>
            </div>
          </div>

          ${l.memo ? `<div class="record-memo">${escapeHtml(l.memo)}</div>` : ""}

          <div class="record-footer">
            <div class="btn-row">
              ${l.status === "booked" ? `<button type="button" class="btn btn-primary btn-sm" data-action="checkin" data-id="${escapeHtml(l.id)}">チェックイン（残-1）</button>` : ""}
              ${l.status === "waitlist" ? `<button type="button" class="btn btn-primary btn-sm" data-action="promote" data-id="${escapeHtml(l.id)}">予約中へ繰り上げ</button>` : ""}
              <button type="button" class="btn btn-secondary btn-sm" data-action="add-ticket" data-id="${escapeHtml(l.id)}">残回数 +1</button>
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(l.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(l.id)}">削除</button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasterLists() {
    const progList = document.getElementById("program-master-list")
    if (state.programs.length === 0) {
      progList.innerHTML = `<div class="empty-state compact">プログラムがまだ登録されていません。</div>`
    } else {
      progList.innerHTML = state.programs
        .map(
          (p) => `<div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(p.name)}</span>
              <span class="master-desc">講師：${escapeHtml(p.instructor || "未設定")} ／ 定員${p.capacity}名 ／ ${escapeHtml(p.studio || "スタジオ未設定")}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-prog-edit="${escapeHtml(p.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-prog-del="${escapeHtml(p.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }

    const planList = document.getElementById("plan-master-list")
    if (state.plans.length === 0) {
      planList.innerHTML = `<div class="empty-state compact">プラン・回数券がまだ登録されていません。</div>`
    } else {
      planList.innerHTML = state.plans
        .map(
          (t) => `<div class="master-item">
            <div class="master-info">
              <span class="master-name">${escapeHtml(t.name)}</span>
              <span class="master-desc">付与回数：${t.count}回 ／ ¥${t.price.toLocaleString()}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-plan-edit="${escapeHtml(t.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-plan-del="${escapeHtml(t.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }
  }

  function resetLessonForm() {
    editingLessonId = null
    document.getElementById("lesson-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = offsetDays(0)
    document.getElementById("f-time").value = "10:00"
    document.getElementById("f-remaining").value = "4"
    document.getElementById("f-expire").value = offsetDays(30)
    document.getElementById("f-status").value = "booked"
    document.getElementById("form-heading").textContent = "レッスン予約・会員回数券の登録"
    document.getElementById("btn-form-submit").textContent = "予約と回数券を保存"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function startEditLesson(id) {
    const l = state.lessons.find((item) => item.id === id)
    if (!l) return
    editingLessonId = l.id
    document.getElementById("f-id").value = l.id
    document.getElementById("f-date").value = l.date
    document.getElementById("f-time").value = l.time
    document.getElementById("f-program").value = l.programId
    document.getElementById("f-plan").value = l.planId
    document.getElementById("f-member").value = l.member
    document.getElementById("f-member-no").value = l.memberNo || ""
    document.getElementById("f-remaining").value = String(l.remaining)
    document.getElementById("f-expire").value = l.expire || ""
    document.getElementById("f-status").value = l.status
    document.getElementById("f-seat").value = l.seat || ""
    document.getElementById("f-memo").value = l.memo || ""
    document.getElementById("form-heading").textContent = `レッスン予約を編集（${l.id}）`
    document.getElementById("btn-form-submit").textContent = "変更を上書き保存"
    document.getElementById("form-edit-banner-text").textContent =
      `編集中: ${l.member}（${l.date} ${l.time}）`
    document.getElementById("form-edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  function resetProgramForm() {
    editingProgramId = null
    document.getElementById("program-form").reset()
    document.getElementById("mp-id").value = ""
    document.getElementById("mp-capacity").value = "8"
    document.getElementById("btn-mp-submit").textContent = "プログラムを追加"
    document.getElementById("btn-mp-cancel").classList.add("hidden")
  }

  function resetPlanForm() {
    editingPlanId = null
    document.getElementById("plan-form").reset()
    document.getElementById("mt-id").value = ""
    document.getElementById("mt-count").value = "8"
    document.getElementById("mt-price").value = "16500"
    document.getElementById("btn-mt-submit").textContent = "プラン・回数券を追加"
    document.getElementById("btn-mt-cancel").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetLessonForm()
    resetProgramForm()
    resetPlanForm()
  }

  function renderAll() {
    renderSelectOptions()
    renderPlanChips()
    renderKpis()
    renderLessonList()
    renderMasterLists()
    renderStorageStatus()
  }

  function csvCell(v) {
    return `"${String(v ?? "").replace(/"/g, '""')}"`
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportCsv() {
    const header = [
      "予約ID",
      "レッスン日",
      "開始時刻",
      "プログラム",
      "講師",
      "スタジオ",
      "会員番号",
      "会員名",
      "プラン・回数券",
      "残り回数",
      "有効期限",
      "利用枠",
      "ステータス",
      "指導メモ",
    ]
    const rows = state.lessons.map((l) => {
      const prog = getProgramById(l.programId)
      const plan = getPlanById(l.planId)
      return [
        l.id,
        l.date,
        l.time,
        prog ? prog.name : "",
        prog ? prog.instructor : "",
        prog ? prog.studio : "",
        l.memberNo,
        l.member,
        plan ? plan.name : "",
        l.remaining,
        l.expire,
        l.seat,
        STATUS_LABELS[l.status] || l.status,
        l.memo,
      ]
        .map(csvCell)
        .join(",")
    })
    const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n")
    downloadFile(`hacomono-lessons-${formatDate(new Date())}.csv`, csv, "text/csv;charset=utf-8")
    showToast("CSVファイルをダウンロードしました")
  }

  function exportJson() {
    downloadFile(
      `hacomono-backup-${formatDate(new Date())}.json`,
      JSON.stringify(state, null, 2),
      "application/json",
    )
    showToast("JSONバックアップを保存しました")
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetLessonForm()
      switchTab("form")
    })
    document.getElementById("btn-list-new").addEventListener("click", () => {
      resetLessonForm()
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
      renderLessonList()
    })
    document.getElementById("filter-program").addEventListener("change", (e) => {
      filters.programId = e.target.value
      renderLessonList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderLessonList()
    })
    document.getElementById("plan-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-plan]")
      if (!btn) return
      filters.planId = btn.dataset.plan
      renderPlanChips()
      renderLessonList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.keyword = ""
      filters.programId = "all"
      filters.status = "all"
      filters.planId = "all"
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-program").value = "all"
      document.getElementById("filter-status").value = "all"
      renderPlanChips()
      renderLessonList()
    })

    document.getElementById("lesson-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const target = state.lessons.find((l) => l.id === id)
      if (!target) return

      if (action === "checkin") {
        target.status = "checkedin"
        target.remaining = Math.max(0, Number(target.remaining) - 1)
        await saveState()
        renderKpis()
        renderLessonList()
        showToast(`${target.member}様をチェックイン済にし、回数券を1回消化しました`)
      } else if (action === "promote") {
        target.status = "booked"
        await saveState()
        renderKpis()
        renderLessonList()
        showToast(`${target.member}様をキャンセル待ちから予約中へ繰り上げました`)
      } else if (action === "add-ticket") {
        target.remaining = Number(target.remaining) + 1
        await saveState()
        renderKpis()
        renderLessonList()
        showToast(`${target.member}様の残回数を+1しました（残${target.remaining}回）`)
      } else if (action === "edit") {
        startEditLesson(id)
      } else if (action === "delete") {
        if (!window.confirm(`${target.member}様の予約（${target.id}）を削除しますか？`)) return
        state.lessons = state.lessons.filter((l) => l.id !== id)
        await saveState()
        renderKpis()
        renderLessonList()
        showToast("レッスン予約を削除しました")
      }
    })

    document.getElementById("btn-cancel-edit").addEventListener("click", resetLessonForm)
    document.getElementById("btn-form-clear").addEventListener("click", resetLessonForm)

    document.getElementById("lesson-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const member = document.getElementById("f-member").value.trim()
      const date = document.getElementById("f-date").value
      const time = document.getElementById("f-time").value
      const programId = document.getElementById("f-program").value
      const planId = document.getElementById("f-plan").value

      if (!member || !date || !time || !programId || !planId) {
        showToast("必須項目（日付・時刻・プログラム・プラン・会員名）を入力してください")
        return
      }

      const record = {
        id: editingLessonId || generateId("LS", state.lessons),
        date,
        time,
        programId,
        planId,
        member,
        memberNo: document.getElementById("f-member-no").value.trim(),
        remaining: Math.max(0, Number(document.getElementById("f-remaining").value) || 0),
        expire: document.getElementById("f-expire").value,
        status: document.getElementById("f-status").value,
        seat: document.getElementById("f-seat").value.trim(),
        memo: document.getElementById("f-memo").value.trim(),
      }

      if (editingLessonId) {
        state.lessons = state.lessons.map((l) => (l.id === editingLessonId ? record : l))
        showToast("レッスン予約と回数券を更新しました")
      } else {
        state.lessons.unshift(record)
        showToast("レッスン予約を登録しました")
      }

      await saveState()
      resetLessonForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("program-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("mp-name").value.trim()
      if (!name) {
        showToast("プログラム名を入力してください")
        return
      }
      const item = {
        id: editingProgramId || generateId("PR", state.programs),
        name,
        instructor: document.getElementById("mp-instructor").value.trim(),
        capacity: Math.max(1, Number(document.getElementById("mp-capacity").value) || 8),
        studio: document.getElementById("mp-studio").value.trim(),
      }
      if (editingProgramId) {
        state.programs = state.programs.map((p) => (p.id === editingProgramId ? item : p))
        showToast("プログラムを更新しました")
      } else {
        state.programs.push(item)
        showToast("プログラムを追加しました")
      }
      await saveState()
      resetProgramForm()
      renderAll()
    })

    document.getElementById("btn-mp-cancel").addEventListener("click", resetProgramForm)

    document.getElementById("program-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-prog-edit]")
      const delBtn = e.target.closest("[data-prog-del]")
      if (editBtn) {
        const p = getProgramById(editBtn.dataset.progEdit)
        if (!p) return
        editingProgramId = p.id
        document.getElementById("mp-id").value = p.id
        document.getElementById("mp-name").value = p.name
        document.getElementById("mp-instructor").value = p.instructor || ""
        document.getElementById("mp-capacity").value = String(p.capacity)
        document.getElementById("mp-studio").value = p.studio || ""
        document.getElementById("btn-mp-submit").textContent = "プログラムを更新"
        document.getElementById("btn-mp-cancel").classList.remove("hidden")
      } else if (delBtn) {
        const id = delBtn.dataset.progDel
        if (state.programs.length <= 1) {
          showToast("プログラムは最低1件残してください")
          return
        }
        if (!window.confirm("このプログラムを削除しますか？")) return
        state.programs = state.programs.filter((p) => p.id !== id)
        await saveState()
        resetProgramForm()
        renderAll()
        showToast("プログラムを削除しました")
      }
    })

    document.getElementById("plan-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("mt-name").value.trim()
      if (!name) {
        showToast("プラン・回数券名を入力してください")
        return
      }
      const item = {
        id: editingPlanId || generateId("PL", state.plans),
        name,
        count: Math.max(1, Number(document.getElementById("mt-count").value) || 4),
        price: Math.max(0, Number(document.getElementById("mt-price").value) || 0),
      }
      if (editingPlanId) {
        state.plans = state.plans.map((t) => (t.id === editingPlanId ? item : t))
        showToast("プラン・回数券を更新しました")
      } else {
        state.plans.push(item)
        showToast("プラン・回数券を追加しました")
      }
      await saveState()
      resetPlanForm()
      renderAll()
    })

    document.getElementById("btn-mt-cancel").addEventListener("click", resetPlanForm)

    document.getElementById("plan-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-plan-edit]")
      const delBtn = e.target.closest("[data-plan-del]")
      if (editBtn) {
        const t = getPlanById(editBtn.dataset.planEdit)
        if (!t) return
        editingPlanId = t.id
        document.getElementById("mt-id").value = t.id
        document.getElementById("mt-name").value = t.name
        document.getElementById("mt-count").value = String(t.count)
        document.getElementById("mt-price").value = String(t.price)
        document.getElementById("btn-mt-submit").textContent = "プランを更新"
        document.getElementById("btn-mt-cancel").classList.remove("hidden")
      } else if (delBtn) {
        const id = delBtn.dataset.planDel
        if (state.plans.length <= 1) {
          showToast("プラン・回数券は最低1件残してください")
          return
        }
        if (!window.confirm("このプラン・回数券を削除しますか？")) return
        state.plans = state.plans.filter((t) => t.id !== id)
        await saveState()
        resetPlanForm()
        renderAll()
        showToast("プラン・回数券を削除しました")
      }
    })

    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJson)

    document.getElementById("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || ""))
          if (!Array.isArray(parsed.lessons)) {
            throw new Error("Invalid format")
          }
          state = normalizeState(parsed)
          resetAllEditStates()
          await saveState()
          renderAll()
          showToast("JSONファイルからデータを復元しました")
        } catch {
          showToast("JSONファイルの形式が正しくありません")
        } finally {
          e.target.value = ""
        }
      }
      reader.readAsText(file)
    })

    document.getElementById("btn-reseed-sample").addEventListener("click", async () => {
      if (!window.confirm("現在のデータを初期サンプルデータ（6件）へ戻しますか？")) return
      state = createSeedState()
      resetAllEditStates()
      await saveState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", async () => {
      if (
        !window.confirm(
          "すべてのレッスン予約データを0件に初期化しますか？（プログラム・プラン設定は残ります）",
        )
      ) {
        return
      }
      state.lessons = []
      resetLessonForm()
      await saveState()
      renderAll()
      showToast("レッスン予約データを0件に初期化しました")
    })
  }

  function init() {
    loadLocalState()
    bindEvents()
    resetLessonForm()
    renderAll()
    restoreSavedFolderHandle()
  }

  init()
})()
