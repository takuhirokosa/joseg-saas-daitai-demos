;(() => {
  "use strict"

  const STORAGE_KEY = "thinkific_daitai_board_v1"
  const IDB_NAME = "thinkific_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "thinkific-school-data.json"

  const STATUS_LABELS = {
    active: "受講中",
    completed: "修了済",
    not_started: "未着手",
    paused: "休学・保留",
  }

  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))

  let state = {
    version: 1,
    courses: [],
    plans: [],
    enrollments: [],
  }

  let editingEnrollmentId = null
  let editingCourseId = null
  let editingPlanId = null

  const filters = {
    keyword: "",
    courseId: "all",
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

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function formatYen(n) {
    return `${Number(n || 0).toLocaleString("ja-JP")}円`
  }

  function generateId(prefix, list) {
    const maxNum = list.reduce((max, item) => {
      const m = String(item.id || "").match(/(\d+)$/)
      return m ? Math.max(max, Number(m[1])) : max
    }, 0)
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function createSeedState() {
    return {
      version: 1,
      courses: [
        {
          id: "CR-001",
          name: "生成AI業務活用マスター講座",
          instructor: "森本 拓也",
          totalLessons: 12,
          price: 59800,
          category: "DX・AI活用",
        },
        {
          id: "CR-002",
          name: "BtoBセールスライティング実践コース",
          instructor: "青木 梨沙",
          totalLessons: 10,
          price: 49800,
          category: "営業・マーケ",
        },
        {
          id: "CR-003",
          name: "Excel・GAS業務自動化ブートキャンプ",
          instructor: "田村 誠一",
          totalLessons: 14,
          price: 68000,
          category: "業務効率化",
        },
        {
          id: "CR-004",
          name: "ノーコードWeb制作フリーランス養成講座",
          instructor: "西田 絵美",
          totalLessons: 8,
          price: 44000,
          category: "Web制作",
        },
      ],
      plans: [
        {
          id: "PL-001",
          name: "買い切りスタンダード",
          support: "動画視聴＋課題添削2回",
          period: "無期限視聴",
        },
        {
          id: "PL-002",
          name: "法人リスキリング研修プラン",
          support: "週次進捗レポート＋質問チャット",
          period: "6ヶ月サポート",
        },
        {
          id: "PL-003",
          name: "個別伴走プレミアム",
          support: "月2回Zoom面談＋無制限添削",
          period: "12ヶ月サポート",
        },
      ],
      enrollments: [
        {
          id: "EN-001",
          student: "桜井 健太",
          company: "株式会社東海デジタルワークス",
          email: "sakurai@tokai-dw.co.jp",
          courseId: "CR-001",
          planId: "PL-002",
          startDate: offsetDays(-21),
          completedLessons: 8,
          status: "active",
          assignment: "採点待ち",
          certificate: "未発行",
          memo: "第8講の社内プロンプト設計ワークを提出済。金曜の質問会でフィードバック予定。",
        },
        {
          id: "EN-002",
          student: "高橋 美穂",
          company: "株式会社名古屋クリエイト",
          email: "m.takahashi@nagoya-create.jp",
          courseId: "CR-002",
          planId: "PL-001",
          startDate: offsetDays(-45),
          completedLessons: 10,
          status: "completed",
          assignment: "合格",
          certificate: "発行済",
          memo: "全10講完了・最終LP課題も高評価で合格。修了証PDFをメール送付済。",
        },
        {
          id: "EN-003",
          student: "鈴木 大輔",
          company: "中部ロジスティクス株式会社",
          email: "d-suzuki@chubu-logi.co.jp",
          courseId: "CR-003",
          planId: "PL-002",
          startDate: offsetDays(-14),
          completedLessons: 5,
          status: "active",
          assignment: "未提出",
          certificate: "未発行",
          memo: "配送日報の自動集計シート作成に挑戦中。第6講のトリガー設定でつまずきあり要フォロー。",
        },
        {
          id: "EN-004",
          student: "伊藤 彩乃",
          company: "合同会社サニーデザイン",
          email: "ito@sunny-design.jp",
          courseId: "CR-004",
          planId: "PL-001",
          startDate: offsetDays(-2),
          completedLessons: 0,
          status: "not_started",
          assignment: "未提出",
          certificate: "未発行",
          memo: "オリエンテーション動画の案内送付済。今週末から第1講を開始予定。",
        },
        {
          id: "EN-005",
          student: "渡辺 誠",
          company: "三河精密工業株式会社",
          email: "watanabe@mikawa-seimitsu.co.jp",
          courseId: "CR-001",
          planId: "PL-003",
          startDate: offsetDays(-32),
          completedLessons: 11,
          status: "active",
          assignment: "合格",
          certificate: "未発行",
          memo: "残り1講で修了。次回の月次Zoom面談で社内展開ロードマップをレビュー予定。",
        },
        {
          id: "EN-006",
          student: "小林 沙織",
          company: "株式会社あおばマーケティング",
          email: "kobayashi@aoba-mkt.co.jp",
          courseId: "CR-002",
          planId: "PL-003",
          startDate: offsetDays(-38),
          completedLessons: 3,
          status: "paused",
          assignment: "再提出依頼",
          certificate: "未発行",
          memo: "繁忙期のため今月末まで一時休学申請あり。来月1日に再開リマインド送信予定。",
        },
      ],
    }
  }

  function normalizeState(raw) {
    const seed = createSeedState()
    const courses =
      Array.isArray(raw?.courses) && raw.courses.length > 0
        ? raw.courses
            .filter((c) => c && typeof c.name === "string" && c.name.trim())
            .map((c, idx) => ({
              id:
                typeof c.id === "string" && c.id.trim()
                  ? c.id.trim()
                  : `CR-${String(idx + 1).padStart(3, "0")}`,
              name: c.name.trim(),
              instructor: typeof c.instructor === "string" ? c.instructor.trim() : "",
              totalLessons: Math.max(1, Number(c.totalLessons) || 10),
              price: Math.max(0, Number(c.price) || 0),
              category: typeof c.category === "string" ? c.category.trim() : "",
            }))
        : seed.courses

    const plans =
      Array.isArray(raw?.plans) && raw.plans.length > 0
        ? raw.plans
            .filter((p) => p && typeof p.name === "string" && p.name.trim())
            .map((p, idx) => ({
              id:
                typeof p.id === "string" && p.id.trim()
                  ? p.id.trim()
                  : `PL-${String(idx + 1).padStart(3, "0")}`,
              name: p.name.trim(),
              support: typeof p.support === "string" ? p.support.trim() : "",
              period: typeof p.period === "string" ? p.period.trim() : "",
            }))
        : seed.plans

    const enrollments = Array.isArray(raw?.enrollments)
      ? raw.enrollments
          .filter((e) => e && typeof e.student === "string" && e.student.trim())
          .map((e, idx) => ({
            id:
              typeof e.id === "string" && e.id.trim()
                ? e.id.trim()
                : `EN-${String(idx + 1).padStart(3, "0")}`,
            student: e.student.trim(),
            company: typeof e.company === "string" ? e.company.trim() : "",
            email: typeof e.email === "string" ? e.email.trim() : "",
            courseId: typeof e.courseId === "string" ? e.courseId.trim() : courses[0].id,
            planId: typeof e.planId === "string" ? e.planId.trim() : plans[0].id,
            startDate: typeof e.startDate === "string" && e.startDate ? e.startDate : offsetDays(0),
            completedLessons: Math.max(0, Number(e.completedLessons) || 0),
            status: VALID_STATUSES.has(e.status) ? e.status : "active",
            assignment: typeof e.assignment === "string" ? e.assignment : "未提出",
            certificate: e.certificate === "発行済" ? "発行済" : "未発行",
            memo: typeof e.memo === "string" ? e.memo : "",
          }))
      : []

    return { version: 1, courses, plans, enrollments }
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
    if (!window.confirm("PCフォルダ自動保存の連携を解除しますか？（ブラウザ内保存は継続されます）"))
      return
    fsDirHandle = null
    fsPendingHandle = null
    try {
      await idbClearHandle()
    } catch {
      // ignore
    }
    renderStorageStatus()
    showToast("PCフォルダ連携を解除しました")
  }

  function renderStorageStatus() {
    const bar = document.getElementById("storage-bar")
    const barText = document.getElementById("storage-status-text")
    const btnBarConnect = document.getElementById("btn-bar-connect")
    const btnBarReconnect = document.getElementById("btn-bar-reconnect")

    const dataText = document.getElementById("data-fs-status")
    const btnFsConnect = document.getElementById("btn-fs-connect")
    const btnFsReconnect = document.getElementById("btn-fs-reconnect")
    const btnFsDisconnect = document.getElementById("btn-fs-disconnect")

    bar.classList.remove("is-connected", "is-reconnect")
    const savedSuffix = lastSavedAt ? `（最終保存: ${lastSavedAt}）` : ""

    if (fsDirHandle) {
      const msg = `保存先: PCフォルダ「${fsDirHandle.name}/${DATA_FILENAME}」へ自動保存中${savedSuffix}`
      bar.classList.add("is-connected")
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを変更"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else if (fsPendingHandle) {
      const msg = `前回のフォルダ「${fsPendingHandle.name}」が未再接続です（現在はブラウザ内保存中）${savedSuffix}`
      bar.classList.add("is-reconnect")
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnFsConnect.textContent = "別のフォルダを選択"
      btnFsReconnect.classList.remove("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else {
      const msg = isFsSupported()
        ? `保存先: ブラウザ内保存（localStorage）${savedSuffix}`
        : `保存先: ブラウザ内保存（localStorage／フォルダ自動保存非対応ブラウザ）${savedSuffix}`
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.toggle("hidden", !isFsSupported())
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを選択"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600)
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function getCourseById(id) {
    return state.courses.find((c) => c.id === id) || null
  }

  function getPlanById(id) {
    return state.plans.find((p) => p.id === id) || null
  }

  function calcProgress(enrollment) {
    const course = getCourseById(enrollment.courseId)
    const total = course ? Math.max(1, course.totalLessons) : 10
    const done = Math.min(total, Math.max(0, Number(enrollment.completedLessons) || 0))
    const pct = Math.round((done / total) * 100)
    return { done, total, pct }
  }

  function renderSelectOptions() {
    const filterCourse = document.getElementById("filter-course")
    filterCourse.innerHTML =
      '<option value="all">すべてのコース</option>' +
      state.courses.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")
    filterCourse.value =
      filters.courseId !== "all" && getCourseById(filters.courseId) ? filters.courseId : "all"

    const fCourse = document.getElementById("f-course")
    const prevCourse = fCourse.value
    fCourse.innerHTML = state.courses
      .map(
        (c) =>
          `<option value="${esc(c.id)}">${esc(c.name)}（全${c.totalLessons}講・${formatYen(c.price)}）</option>`,
      )
      .join("")
    if (prevCourse && getCourseById(prevCourse)) fCourse.value = prevCourse

    const fPlan = document.getElementById("f-plan")
    const prevPlan = fPlan.value
    fPlan.innerHTML = state.plans
      .map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`)
      .join("")
    if (prevPlan && getPlanById(prevPlan)) fPlan.value = prevPlan
  }

  function renderPlanChips() {
    const container = document.getElementById("plan-chips")
    const chips = [{ id: "all", name: "すべて" }, ...state.plans]
    container.innerHTML = chips
      .map(
        (p) => `
      <button type="button" class="chip-btn ${filters.planId === p.id ? "active" : ""}" data-chip-plan="${esc(p.id)}">
        ${esc(p.name)}
      </button>
    `,
      )
      .join("")
  }

  function renderKpis() {
    const total = state.enrollments.length
    const active = state.enrollments.filter((e) => e.status === "active").length
    const completed = state.enrollments.filter(
      (e) => e.status === "completed" || e.certificate === "発行済",
    ).length
    const avgPct =
      total === 0
        ? 0
        : Math.round(state.enrollments.reduce((sum, e) => sum + calcProgress(e).pct, 0) / total)

    document.getElementById("kpi-total").textContent = `${total}名`
    document.getElementById("kpi-active").textContent = `${active}名`
    document.getElementById("kpi-completed").textContent = `${completed}名`
    document.getElementById("kpi-avg-progress").textContent = `${avgPct}%`
  }

  function getFilteredEnrollments() {
    const kw = filters.keyword.trim().toLowerCase()
    return state.enrollments.filter((e) => {
      if (filters.courseId !== "all" && e.courseId !== filters.courseId) return false
      if (filters.status !== "all" && e.status !== filters.status) return false
      if (filters.planId !== "all" && e.planId !== filters.planId) return false
      if (kw) {
        const course = getCourseById(e.courseId)
        const plan = getPlanById(e.planId)
        const hay = [
          e.id,
          e.student,
          e.company,
          e.email,
          e.memo,
          e.assignment,
          course?.name,
          course?.instructor,
          plan?.name,
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function renderEnrollmentList() {
    const list = getFilteredEnrollments()
    document.getElementById("list-count-text").textContent =
      `${list.length}名を表示中（全${state.enrollments.length}名）`

    const container = document.getElementById("enrollment-list")
    if (list.length === 0) {
      container.innerHTML =
        '<div class="empty-state">条件に一致する受講生データがありません。検索条件を緩めるか新規登録してください。</div>'
      return
    }

    container.innerHTML = list
      .map((e) => {
        const course = getCourseById(e.courseId)
        const plan = getPlanById(e.planId)
        const prog = calcProgress(e)
        const statusLabel = STATUS_LABELS[e.status] || e.status
        const isDone = prog.pct >= 100 || e.status === "completed"

        return `
        <article class="record-card">
          <div class="record-top">
            <div>
              <h3 class="record-title">${esc(e.student)} ${e.company ? `<span style="font-weight:500;font-size:0.86rem;color:var(--text-muted)">（${esc(e.company)}）</span>` : ""}</h3>
              <p class="record-sub">${esc(course ? course.name : "未設定コース")} ／ 担当講師：${esc(course?.instructor || "未設定")}</p>
            </div>
            <div class="badge-row">
              <span class="badge badge-status-${esc(e.status)}">${esc(statusLabel)}</span>
              <span class="badge badge-accent">${esc(plan ? plan.name : "プラン未設定")}</span>
              <span class="badge badge-neutral">修了証：${esc(e.certificate)}</span>
            </div>
          </div>

          <div class="progress-block">
            <div class="progress-head">
              <span>レッスン消化進捗：${prog.done} / ${prog.total} 講</span>
              <span>${prog.pct}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${isDone ? "is-done" : ""}" style="width: ${prog.pct}%"></div>
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">受講開始日</span>
              <span class="meta-value">${esc(e.startDate || "-")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">課題・テスト</span>
              <span class="meta-value">${esc(e.assignment || "未提出")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">連絡先メール</span>
              <span class="meta-value">${esc(e.email || "未登録")}</span>
            </div>
          </div>

          ${e.memo ? `<div class="record-memo">${esc(e.memo)}</div>` : ""}

          <div class="record-footer">
            <div class="btn-row">
              ${
                prog.done < prog.total
                  ? `<button type="button" class="btn btn-primary btn-sm" data-action="step-up" data-id="${esc(e.id)}">レッスン +1 進める</button>`
                  : ""
              }
              ${
                e.certificate !== "発行済"
                  ? `<button type="button" class="btn btn-success btn-sm" data-action="issue-cert" data-id="${esc(e.id)}">修了＆証明書発行</button>`
                  : ""
              }
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${esc(e.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${esc(e.id)}">削除</button>
            </div>
          </div>
        </article>
      `
      })
      .join("")
  }

  function renderMasterLists() {
    const courseList = document.getElementById("course-master-list")
    courseList.innerHTML = state.courses
      .map(
        (c) => `
      <div class="master-item">
        <div class="master-info">
          <span class="master-name">${esc(c.name)}</span>
          <span class="master-desc">講師：${esc(c.instructor || "未設定")} ／ 全${c.totalLessons}講 ／ ${formatYen(c.price)} ${c.category ? `／ ${esc(c.category)}` : ""}</span>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-course-edit="${esc(c.id)}">編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-course-del="${esc(c.id)}">削除</button>
        </div>
      </div>
    `,
      )
      .join("")

    const planList = document.getElementById("plan-master-list")
    planList.innerHTML = state.plans
      .map(
        (p) => `
      <div class="master-item">
        <div class="master-info">
          <span class="master-name">${esc(p.name)}</span>
          <span class="master-desc">${esc(p.support || "サポート内容未設定")} ／ ${esc(p.period || "期間未設定")}</span>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-plan-edit="${esc(p.id)}">編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-plan-del="${esc(p.id)}">削除</button>
        </div>
      </div>
    `,
      )
      .join("")
  }

  function renderAll() {
    renderSelectOptions()
    renderPlanChips()
    renderKpis()
    renderEnrollmentList()
    renderMasterLists()
    renderStorageStatus()
  }

  function resetEnrollmentForm() {
    editingEnrollmentId = null
    document.getElementById("enrollment-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-start-date").value = offsetDays(0)
    document.getElementById("f-completed-lessons").value = "0"
    document.getElementById("form-heading").textContent = "受講生・コース進捗の登録"
    document.getElementById("btn-form-submit").textContent = "受講生を保存"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function startEditEnrollment(id) {
    const item = state.enrollments.find((e) => e.id === id)
    if (!item) return
    editingEnrollmentId = item.id
    document.getElementById("f-id").value = item.id
    document.getElementById("f-student").value = item.student
    document.getElementById("f-company").value = item.company || ""
    document.getElementById("f-email").value = item.email || ""
    document.getElementById("f-start-date").value = item.startDate || offsetDays(0)
    document.getElementById("f-course").value = item.courseId
    document.getElementById("f-plan").value = item.planId
    document.getElementById("f-completed-lessons").value = String(item.completedLessons || 0)
    document.getElementById("f-status").value = item.status
    document.getElementById("f-assignment").value = item.assignment || "未提出"
    document.getElementById("f-certificate").value = item.certificate || "未発行"
    document.getElementById("f-memo").value = item.memo || ""
    document.getElementById("form-heading").textContent = "受講生・コース進捗を編集"
    document.getElementById("btn-form-submit").textContent = "変更を保存"
    document.getElementById("form-edit-banner-text").textContent =
      `編集中：${item.student}様（${item.id}）`
    document.getElementById("form-edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  function resetCourseForm() {
    editingCourseId = null
    document.getElementById("course-form").reset()
    document.getElementById("mc-id").value = ""
    document.getElementById("mc-lessons").value = "10"
    document.getElementById("mc-price").value = "49800"
    document.getElementById("btn-mc-submit").textContent = "コースを追加"
    document.getElementById("btn-mc-cancel").classList.add("hidden")
  }

  function resetPlanForm() {
    editingPlanId = null
    document.getElementById("plan-form").reset()
    document.getElementById("mp-id").value = ""
    document.getElementById("btn-mp-submit").textContent = "プランを追加"
    document.getElementById("btn-mp-cancel").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetEnrollmentForm()
    resetCourseForm()
    resetPlanForm()
  }

  function exportCsv() {
    const header = [
      "ID",
      "受講生氏名",
      "所属企業",
      "メールアドレス",
      "コース名",
      "担当講師",
      "プラン",
      "受講開始日",
      "完了レッスン",
      "全レッスン",
      "進捗率(%)",
      "ステータス",
      "課題提出",
      "修了証",
      "講師メモ",
    ]
    const rows = state.enrollments.map((e) => {
      const c = getCourseById(e.courseId)
      const p = getPlanById(e.planId)
      const prog = calcProgress(e)
      return [
        e.id,
        e.student,
        e.company,
        e.email,
        c?.name || "",
        c?.instructor || "",
        p?.name || "",
        e.startDate,
        prog.done,
        prog.total,
        prog.pct,
        STATUS_LABELS[e.status] || e.status,
        e.assignment,
        e.certificate,
        e.memo,
      ]
    })
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `thinkific-school-${formatDate(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `thinkific-school-backup-${formatDate(new Date())}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを保存しました")
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetEnrollmentForm()
      switchTab("form")
    })
    document.getElementById("btn-list-new").addEventListener("click", () => {
      resetEnrollmentForm()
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
      renderEnrollmentList()
    })
    document.getElementById("filter-course").addEventListener("change", (e) => {
      filters.courseId = e.target.value
      renderEnrollmentList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderEnrollmentList()
    })
    document.getElementById("plan-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-plan]")
      if (!btn) return
      filters.planId = btn.dataset.chipPlan
      renderPlanChips()
      renderEnrollmentList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.keyword = ""
      filters.courseId = "all"
      filters.status = "all"
      filters.planId = "all"
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-course").value = "all"
      document.getElementById("filter-status").value = "all"
      renderPlanChips()
      renderEnrollmentList()
    })

    document.getElementById("enrollment-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const target = state.enrollments.find((item) => item.id === id)
      if (!target) return

      if (action === "step-up") {
        const course = getCourseById(target.courseId)
        const total = course ? course.totalLessons : 10
        target.completedLessons = Math.min(total, Number(target.completedLessons || 0) + 1)
        if (target.completedLessons >= total) {
          target.status = "completed"
        } else if (target.status === "not_started") {
          target.status = "active"
        }
        await saveState()
        renderKpis()
        renderEnrollmentList()
        showToast(
          `${target.student}様の進捗を ${target.completedLessons}/${total} 講へ更新しました`,
        )
      } else if (action === "issue-cert") {
        const course = getCourseById(target.courseId)
        if (course) target.completedLessons = course.totalLessons
        target.status = "completed"
        target.certificate = "発行済"
        if (target.assignment === "未提出") target.assignment = "合格"
        await saveState()
        renderKpis()
        renderEnrollmentList()
        showToast(`${target.student}様を修了済にし、修了証を発行済にしました`)
      } else if (action === "edit") {
        startEditEnrollment(id)
      } else if (action === "delete") {
        if (!window.confirm(`${target.student}様の受講データ（${target.id}）を削除しますか？`))
          return
        state.enrollments = state.enrollments.filter((item) => item.id !== id)
        await saveState()
        renderKpis()
        renderEnrollmentList()
        showToast("受講生データを削除しました")
      }
    })

    document.getElementById("btn-cancel-edit").addEventListener("click", resetEnrollmentForm)
    document.getElementById("btn-form-clear").addEventListener("click", resetEnrollmentForm)

    document.getElementById("enrollment-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const student = document.getElementById("f-student").value.trim()
      const startDate = document.getElementById("f-start-date").value
      const courseId = document.getElementById("f-course").value
      const planId = document.getElementById("f-plan").value
      if (!student || !startDate || !courseId || !planId) {
        showToast("必須項目（受講生氏名・開始日・コース・プラン）を入力してください")
        return
      }

      const record = {
        id: editingEnrollmentId || generateId("EN", state.enrollments),
        student,
        company: document.getElementById("f-company").value.trim(),
        email: document.getElementById("f-email").value.trim(),
        courseId,
        planId,
        startDate,
        completedLessons: Math.max(
          0,
          Number(document.getElementById("f-completed-lessons").value) || 0,
        ),
        status: document.getElementById("f-status").value,
        assignment: document.getElementById("f-assignment").value,
        certificate: document.getElementById("f-certificate").value,
        memo: document.getElementById("f-memo").value.trim(),
      }

      if (editingEnrollmentId) {
        state.enrollments = state.enrollments.map((item) =>
          item.id === editingEnrollmentId ? record : item,
        )
        showToast("受講生データを更新しました")
      } else {
        state.enrollments.unshift(record)
        showToast("受講生データを登録しました")
      }

      await saveState()
      resetEnrollmentForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("course-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("mc-name").value.trim()
      if (!name) {
        showToast("コース名を入力してください")
        return
      }
      const item = {
        id: editingCourseId || generateId("CR", state.courses),
        name,
        instructor: document.getElementById("mc-instructor").value.trim(),
        totalLessons: Math.max(1, Number(document.getElementById("mc-lessons").value) || 10),
        price: Math.max(0, Number(document.getElementById("mc-price").value) || 0),
        category: document.getElementById("mc-category").value.trim(),
      }
      if (editingCourseId) {
        state.courses = state.courses.map((c) => (c.id === editingCourseId ? item : c))
        showToast("コースを更新しました")
      } else {
        state.courses.push(item)
        showToast("コースを追加しました")
      }
      await saveState()
      resetCourseForm()
      renderAll()
    })

    document.getElementById("btn-mc-cancel").addEventListener("click", resetCourseForm)

    document.getElementById("course-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-course-edit]")
      const delBtn = e.target.closest("[data-course-del]")
      if (editBtn) {
        const c = getCourseById(editBtn.dataset.courseEdit)
        if (!c) return
        editingCourseId = c.id
        document.getElementById("mc-id").value = c.id
        document.getElementById("mc-name").value = c.name
        document.getElementById("mc-instructor").value = c.instructor || ""
        document.getElementById("mc-lessons").value = String(c.totalLessons)
        document.getElementById("mc-price").value = String(c.price)
        document.getElementById("mc-category").value = c.category || ""
        document.getElementById("btn-mc-submit").textContent = "コースを更新"
        document.getElementById("btn-mc-cancel").classList.remove("hidden")
      } else if (delBtn) {
        if (state.courses.length <= 1) {
          showToast("コースは最低1件残してください")
          return
        }
        if (!window.confirm("このコースを削除しますか？")) return
        state.courses = state.courses.filter((c) => c.id !== delBtn.dataset.courseDel)
        await saveState()
        resetCourseForm()
        renderAll()
        showToast("コースを削除しました")
      }
    })

    document.getElementById("plan-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("mp-name").value.trim()
      if (!name) {
        showToast("プラン名を入力してください")
        return
      }
      const item = {
        id: editingPlanId || generateId("PL", state.plans),
        name,
        support: document.getElementById("mp-support").value.trim(),
        period: document.getElementById("mp-period").value.trim(),
      }
      if (editingPlanId) {
        state.plans = state.plans.map((p) => (p.id === editingPlanId ? item : p))
        showToast("プランを更新しました")
      } else {
        state.plans.push(item)
        showToast("プランを追加しました")
      }
      await saveState()
      resetPlanForm()
      renderAll()
    })

    document.getElementById("btn-mp-cancel").addEventListener("click", resetPlanForm)

    document.getElementById("plan-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-plan-edit]")
      const delBtn = e.target.closest("[data-plan-del]")
      if (editBtn) {
        const p = getPlanById(editBtn.dataset.planEdit)
        if (!p) return
        editingPlanId = p.id
        document.getElementById("mp-id").value = p.id
        document.getElementById("mp-name").value = p.name
        document.getElementById("mp-support").value = p.support || ""
        document.getElementById("mp-period").value = p.period || ""
        document.getElementById("btn-mp-submit").textContent = "プランを更新"
        document.getElementById("btn-mp-cancel").classList.remove("hidden")
      } else if (delBtn) {
        if (state.plans.length <= 1) {
          showToast("プランは最低1件残してください")
          return
        }
        if (!window.confirm("このプランを削除しますか？")) return
        state.plans = state.plans.filter((p) => p.id !== delBtn.dataset.planDel)
        await saveState()
        resetPlanForm()
        renderAll()
        showToast("プランを削除しました")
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
          if (!Array.isArray(parsed.enrollments)) throw new Error("Invalid")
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
      if (!window.confirm("現在のデータを初期サンプルデータ（6名）へ戻しますか？")) return
      state = createSeedState()
      resetAllEditStates()
      await saveState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", async () => {
      if (
        !window.confirm(
          "すべての受講生データを0件に初期化しますか？（コース・プラン設定は残ります）",
        )
      )
        return
      state.enrollments = []
      resetEnrollmentForm()
      await saveState()
      renderAll()
      showToast("受講生データを0件に初期化しました")
    })
  }

  function init() {
    loadLocalState()
    bindEvents()
    resetEnrollmentForm()
    renderAll()
    restoreSavedFolderHandle()
  }

  init()
})()
