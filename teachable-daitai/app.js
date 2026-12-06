;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_teachable_daitai_v1"
  const DATA_FILENAME = "teachable-daitai-data.json"
  const IDB_NAME = "teachable-daitai-fs-db"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"

  const VALID_STATUSES = ["未着手", "受講中", "課題レビュー待ち", "修了済"]
  const VALID_FORMATS = ["動画講義", "テキスト教材", "ワーク課題", "確認テスト"]

  function createSampleData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      categories: [
        "業務自動化・AI活用",
        "営業・マーケティング",
        "経理・バックオフィス",
        "現場改善・新人研修",
      ],
      instructors: ["小川 誠司", "田村 優子", "林 俊介", "森本 佳奈"],
      courses: [
        {
          id: "cr-001",
          title: "生成AI×Excel業務自動化 実践マスター講座",
          company: "株式会社東海ロジスティクス",
          student: "営業企画部・木村 隆史 ほか4名",
          category: "業務自動化・AI活用",
          instructor: "小川 誠司",
          price: 98000,
          status: "受講中",
          startDate: "2026-11-15",
          deadline: "2027-01-15",
          memo: "第3章まで完了。配送日報の自動集計ワークを今週末までに提出予定。",
          lessons: [
            {
              title: "第1章：定型業務の棚卸しと自動化設計",
              format: "動画講義",
              minutes: 25,
              done: true,
            },
            {
              title: "第2章：プロンプト設計と関数自動生成",
              format: "動画講義",
              minutes: 35,
              done: true,
            },
            {
              title: "第3章：CSV整形＆集計テンプレート実践",
              format: "ワーク課題",
              minutes: 40,
              done: true,
            },
            {
              title: "第4章：社内運用ルール策定と最終テスト",
              format: "確認テスト",
              minutes: 30,
              done: false,
            },
          ],
        },
        {
          id: "cr-002",
          title: "BtoB商談設計＆成約率アップ動画カリキュラム",
          company: "株式会社みなと不動産販売",
          student: "法人営業課・小林 恵里",
          category: "営業・マーケティング",
          instructor: "田村 優子",
          price: 66000,
          status: "修了済",
          startDate: "2026-10-20",
          deadline: "2026-12-01",
          memo: "全4レッスン完了・修了証PDF発行済み。来期は新人営業3名分の追加受講を検討中。",
          lessons: [
            {
              title: "初回ヒアリングシートの設計と質問術",
              format: "動画講義",
              minutes: 20,
              done: true,
            },
            {
              title: "決裁者向け提案資料のストーリー構成",
              format: "テキスト教材",
              minutes: 25,
              done: true,
            },
            {
              title: "想定反論ロープレ動画の提出課題",
              format: "ワーク課題",
              minutes: 45,
              done: true,
            },
            {
              title: "商談チェックリスト確認テスト",
              format: "確認テスト",
              minutes: 15,
              done: true,
            },
          ],
        },
        {
          id: "cr-003",
          title: "中小企業向けクラウド勤怠・給与計算導入コース",
          company: "社会保険労務士法人わかば労務",
          student: "労務相談チーム・吉田 智也",
          category: "経理・バックオフィス",
          instructor: "林 俊介",
          price: 54000,
          status: "課題レビュー待ち",
          startDate: "2026-11-22",
          deadline: "2026-12-28",
          memo: "第2章の就業規則マッピング課題が提出済み。講師レビュー後に第3章へ進みます。",
          lessons: [
            {
              title: "勤怠ルール棚卸しと打刻運用設計",
              format: "動画講義",
              minutes: 30,
              done: true,
            },
            {
              title: "変形労働時間制の初期設定ワーク",
              format: "ワーク課題",
              minutes: 45,
              done: true,
            },
            {
              title: "給与計算CSV連携とエラー検証手順",
              format: "動画講義",
              minutes: 35,
              done: false,
            },
            { title: "顧問先導入チェックテスト", format: "確認テスト", minutes: 20, done: false },
          ],
        },
        {
          id: "cr-004",
          title: "新人リーダーのための現場改善＆品質管理基礎講座",
          company: "株式会社北陸精密製作所",
          student: "製造管理部・松本 大輔 ほか6名",
          category: "現場改善・新人研修",
          instructor: "小川 誠司",
          price: 120000,
          status: "受講中",
          startDate: "2026-12-01",
          deadline: "2027-02-28",
          memo: "毎週水曜の朝礼後に工場会議室で15分ずつ集合視聴して進行中。",
          lessons: [
            {
              title: "5S徹底とヒヤリハット記録の仕組み化",
              format: "動画講義",
              minutes: 25,
              done: true,
            },
            {
              title: "不良率を下げるチェックシート設計",
              format: "テキスト教材",
              minutes: 30,
              done: false,
            },
            {
              title: "自職場ボトルネック改善レポート提出",
              format: "ワーク課題",
              minutes: 50,
              done: false,
            },
            { title: "現場リーダー理解度テスト", format: "確認テスト", minutes: 20, done: false },
          ],
        },
        {
          id: "cr-005",
          title: "LP構成設計＆アクセス解析実践ブートキャンプ",
          company: "株式会社さくらデジタル",
          student: "Web制作ディレクター・斉藤 麻衣",
          category: "営業・マーケティング",
          instructor: "森本 佳奈",
          price: 78000,
          status: "修了済",
          startDate: "2026-10-10",
          deadline: "2026-11-30",
          memo: "自社クライアント案件のLPワイヤーフレーム添削まで完了。高評価アンケート受領。",
          lessons: [
            {
              title: "ファーストビューと訴求軸の設計原則",
              format: "動画講義",
              minutes: 30,
              done: true,
            },
            {
              title: "GA4イベント計測と離脱箇所の特定",
              format: "動画講義",
              minutes: 35,
              done: true,
            },
            {
              title: "実案件LPワイヤーフレーム改善課題",
              format: "ワーク課題",
              minutes: 60,
              done: true,
            },
          ],
        },
        {
          id: "cr-006",
          title: "月次決算スピードアップ＆電子帳簿保存法対応講座",
          company: "医療法人健誠会 事務本部",
          student: "経理課・山口 結衣",
          category: "経理・バックオフィス",
          instructor: "林 俊介",
          price: 45000,
          status: "未着手",
          startDate: "2026-12-10",
          deadline: "2027-01-31",
          memo: "受講アカウント案内送付済み。12/10のキックオフ後から視聴開始予定。",
          lessons: [
            {
              title: "電子取引データの保存要件とファイル命名",
              format: "動画講義",
              minutes: 25,
              done: false,
            },
            {
              title: "証憑回収スケジュールとチェック表作成",
              format: "ワーク課題",
              minutes: 35,
              done: false,
            },
            {
              title: "月次試算表5営業日締めの実践フロー",
              format: "動画講義",
              minutes: 30,
              done: false,
            },
            { title: "法対応・実務確認テスト", format: "確認テスト", minutes: 20, done: false },
          ],
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      categories: ["業務自動化・AI活用", "営業・マーケティング"],
      instructors: ["担当講師"],
      courses: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.courses)) {
      return createSampleData()
    }
    const categories =
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories.filter((c) => typeof c === "string" && c.trim()).map((c) => c.trim())
        : createEmptyData().categories
    const instructors =
      Array.isArray(raw.instructors) && raw.instructors.length > 0
        ? raw.instructors.filter((i) => typeof i === "string" && i.trim()).map((i) => i.trim())
        : createEmptyData().instructors

    const courses = raw.courses
      .filter((c) => c && typeof c === "object")
      .map((c, idx) => ({
        id: typeof c.id === "string" && c.id ? c.id : `cr-${String(idx + 1).padStart(3, "0")}`,
        title: typeof c.title === "string" ? c.title.trim() : "無題の講座",
        company: typeof c.company === "string" ? c.company.trim() : "",
        student: typeof c.student === "string" ? c.student.trim() : "",
        category: typeof c.category === "string" && c.category ? c.category : categories[0],
        instructor:
          typeof c.instructor === "string" && c.instructor ? c.instructor : instructors[0],
        price: Math.max(0, Number(c.price) || 0),
        status: VALID_STATUSES.includes(c.status) ? c.status : "未着手",
        startDate: typeof c.startDate === "string" ? c.startDate : "",
        deadline: typeof c.deadline === "string" ? c.deadline : "",
        memo: typeof c.memo === "string" ? c.memo.trim() : "",
        lessons: Array.isArray(c.lessons)
          ? c.lessons
              .filter((l) => l && typeof l === "object")
              .map((l) => ({
                title: typeof l.title === "string" ? l.title.trim() : "",
                format: VALID_FORMATS.includes(l.format) ? l.format : "動画講義",
                minutes: Math.max(1, Number(l.minutes) || 15),
                done: Boolean(l.done),
              }))
          : [],
      }))

    return {
      version: 1,
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
      categories,
      instructors,
      courses,
    }
  }

  let state = loadFromLocalStorage()
  let dirHandle = null
  let folderConnected = false
  let toastTimer = null
  let draftLessons = [
    { title: "", format: "動画講義", minutes: 20, done: false },
    { title: "", format: "ワーク課題", minutes: 30, done: false },
  ]

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.add("show")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600)
  }

  /* IndexedDB helpers for File System Access API */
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
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors gracefully
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return null
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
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
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore
    }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        const sample = createSampleData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sample))
        return sample
      }
      return normalizeState(JSON.parse(raw))
    } catch {
      return createSampleData()
    }
  }

  function saveToLocalStorage() {
    state.updatedAt = new Date().toISOString()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("localStorageへの保存に失敗しました")
    }
  }

  async function saveToFolderIfConnected(silent = true) {
    if (!dirHandle || !folderConnected) return false
    try {
      const fileHandle = await dirHandle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      if (!silent) {
        showToast(`フォルダ「${dirHandle.name}」へ保存しました`)
      }
      return true
    } catch {
      folderConnected = false
      updateStorageBar()
      if (!silent) {
        showToast("フォルダ書き込みに失敗しました。再接続してください")
      }
      return false
    }
  }

  async function persistState() {
    saveToLocalStorage()
    await saveToFolderIfConnected(true)
    updateStorageBar()
  }

  function updateStorageBar() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const btnReconnect = document.getElementById("btn-reconnect-folder")
    const btnSaveNow = document.getElementById("btn-save-folder-now")
    const btnDisconnect = document.getElementById("btn-disconnect-folder")
    const fsSupported = typeof window.showDirectoryPicker === "function"

    bar.classList.remove("is-connected", "is-reconnect")
    btnReconnect.classList.add("hidden")
    btnSaveNow.classList.add("hidden")
    btnDisconnect.classList.add("hidden")

    const now = new Date()
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

    if (folderConnected && dirHandle) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：フォルダ「${dirHandle.name} / ${DATA_FILENAME}」＋ブラウザ内へ自動保存中（${timeStr}）`
      btnSaveNow.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (dirHandle && !folderConnected) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `前回の保存フォルダ「${dirHandle.name}」への再接続が必要です（現在はブラウザ内へ保存中）`
      btnReconnect.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (fsSupported) {
      statusText.textContent = `保存先：ブラウザ内（localStorage）に自動保存中（${timeStr}・PCフォルダ自動保存も利用可能）`
    } else {
      statusText.textContent = `保存先：ブラウザ内（localStorage）に自動保存中（${timeStr}・フォルダ連携はChrome/Edge対応）`
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("お使いのブラウザはフォルダ自動保存に未対応です。JSONバックアップをご利用ください")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      await saveHandleToIdb(picked)

      let loadedFromFile = false
      try {
        const existingHandle = await dirHandle.getFileHandle(DATA_FILENAME)
        const file = await existingHandle.getFile()
        const text = await file.text()
        if (text.trim()) {
          const parsed = JSON.parse(text)
          const shouldLoad = window.confirm(
            `選択したフォルダ内に既存の「${DATA_FILENAME}」が見つかりました。\nファイル内のデータを読み込みますか？（キャンセルで現在の画面データを上書き保存します）`,
          )
          if (shouldLoad) {
            state = normalizeState(parsed)
            saveToLocalStorage()
            renderAll()
            loadedFromFile = true
            showToast(`フォルダ「${dirHandle.name}」からデータを読み込みました`)
          }
        }
      } catch {
        // File does not exist yet
      }

      if (!loadedFromFile) {
        await saveToFolderIfConnected(false)
      }
      updateStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続に失敗しました")
      }
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        await saveToFolderIfConnected(false)
        updateStorageBar()
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした")
      }
    } catch {
      showToast("フォルダ再接続に失敗しました。もう一度フォルダを選択してください")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm("PCフォルダとの自動保存連携を解除しますか？（ブラウザ内データは残ります）")
    ) {
      return
    }
    dirHandle = null
    folderConnected = false
    await clearHandleFromIdb()
    updateStorageBar()
    showToast("PCフォルダ連携を解除しました")
  }

  async function initFolderHandle() {
    const saved = await loadHandleFromIdb()
    if (!saved) {
      updateStorageBar()
      return
    }
    dirHandle = saved
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      folderConnected = perm === "granted"
    } catch {
      folderConnected = false
    }
    updateStorageBar()
  }

  function calcProgress(course) {
    const lessons = course.lessons || []
    if (lessons.length === 0) return 0
    const done = lessons.filter((l) => l.done).length
    return Math.round((done / lessons.length) * 100)
  }

  function statusBadgeClass(st) {
    if (st === "修了済") return "badge-completed"
    if (st === "受講中") return "badge-progress"
    if (st === "課題レビュー待ち") return "badge-review"
    return "badge-not-started"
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

  function renderSelectOptions() {
    const fCat = document.getElementById("filter-category")
    const prevFilterCat = fCat.value
    fCat.innerHTML =
      '<option value="">すべてのカテゴリ</option>' +
      state.categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")
    fCat.value = prevFilterCat

    const formCat = document.getElementById("f-category")
    const prevFormCat = formCat.value
    formCat.innerHTML = state.categories
      .map((c) => `<option value="${esc(c)}">${esc(c)}</option>`)
      .join("")
    if (prevFormCat && state.categories.includes(prevFormCat)) formCat.value = prevFormCat

    const formInst = document.getElementById("f-instructor")
    const prevInst = formInst.value
    formInst.innerHTML = state.instructors
      .map((i) => `<option value="${esc(i)}">${esc(i)}</option>`)
      .join("")
    if (prevInst && state.instructors.includes(prevInst)) formInst.value = prevInst
  }

  function renderKPI() {
    const total = state.courses.length
    const avg =
      total > 0 ? Math.round(state.courses.reduce((sum, c) => sum + calcProgress(c), 0) / total) : 0
    const review = state.courses.filter((c) => c.status === "課題レビュー待ち").length
    const completed = state.courses.filter((c) => c.status === "修了済").length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-avg-progress").textContent = `${avg}%`
    document.getElementById("kpi-review").textContent = `${review}件`
    document.getElementById("kpi-completed").textContent = `${completed}件`
  }

  function renderList() {
    const q = document.getElementById("filter-query").value.trim().toLowerCase()
    const cat = document.getElementById("filter-category").value
    const st = document.getElementById("filter-status").value

    const filtered = state.courses.filter((c) => {
      if (cat && c.category !== cat) return false
      if (st && c.status !== st) return false
      if (q) {
        const hay = [
          c.title,
          c.company,
          c.student,
          c.category,
          c.instructor,
          c.memo,
          ...(c.lessons || []).map((l) => `${l.title} ${l.format}`),
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const container = document.getElementById("course-list")
    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="empty-state">条件に一致する講座・受講データがありません。</div>'
      return
    }

    container.innerHTML = filtered
      .map((c) => {
        const lessons = c.lessons || []
        const doneCount = lessons.filter((l) => l.done).length
        const pct = calcProgress(c)
        const totalMin = lessons.reduce((sum, l) => sum + (Number(l.minutes) || 0), 0)

        const lessonsHtml = lessons
          .map(
            (l, idx) => `
          <label class="lesson-check-item ${l.done ? "is-done" : ""}">
            <input
              type="checkbox"
              data-toggle-course="${esc(c.id)}"
              data-toggle-idx="${idx}"
              ${l.done ? "checked" : ""}
            />
            <div class="lesson-check-body">
              <div class="lesson-check-title">${idx + 1}. ${esc(l.title)}</div>
              <div class="lesson-check-meta">${esc(l.format)} ／ 約${esc(l.minutes)}分 ／ ${l.done ? "完了済" : "未完了"}</div>
            </div>
          </label>
        `,
          )
          .join("")

        return `
          <article class="course-item">
            <div class="course-top">
              <div class="course-head-main">
                <h3 class="course-title">${esc(c.title)}</h3>
                <div class="course-student-line">${esc(c.company)} ／ ${esc(c.student)}</div>
                <div class="badge-row">
                  <span class="badge ${statusBadgeClass(c.status)}">${esc(c.status)}</span>
                  <span class="badge badge-cat">${esc(c.category)}</span>
                  <span class="badge badge-meta">講師：${esc(c.instructor)}</span>
                  <span class="badge badge-meta">¥${Number(c.price).toLocaleString()}</span>
                  <span class="badge badge-meta">全${lessons.length}レッスン（計${totalMin}分）</span>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit="${esc(c.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(c.id)}">削除</button>
              </div>
            </div>

            <div class="progress-block">
              <div class="progress-head">
                <span>受講進捗：${doneCount} / ${lessons.length} レッスン完了（${pct}%）</span>
                <span>期間：${esc(c.startDate || "—")} 〜 ${esc(c.deadline || "—")}</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${pct === 100 ? "is-done" : ""}" style="width: ${pct}%"></div>
              </div>
            </div>

            ${c.memo ? `<p class="course-memo">メモ：${esc(c.memo)}</p>` : ""}

            <div class="lesson-checklist">${lessonsHtml}</div>
          </article>
        `
      })
      .join("")
  }

  function renderLessonEditor() {
    const list = document.getElementById("lesson-editor-list")
    list.innerHTML = draftLessons
      .map(
        (l, idx) => `
      <div class="lesson-editor-row">
        <div class="lesson-editor-head">
          <strong>レッスン ${idx + 1}</strong>
          <div class="btn-row">
            <label class="checkbox-inline">
              <input type="checkbox" data-lesson-done="${idx}" ${l.done ? "checked" : ""} />
              完了済
            </label>
            ${draftLessons.length > 1 ? `<button type="button" class="btn btn-danger btn-sm" data-remove-lesson="${idx}">削除</button>` : ""}
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group full">
            <label>レッスンタイトル</label>
            <input
              type="text"
              data-lesson-field="title"
              data-idx="${idx}"
              value="${esc(l.title)}"
              placeholder="例：第1章：全体設計と初期設定"
              required
            />
          </div>
          <div class="form-group">
            <label>教材形式</label>
            <select data-lesson-field="format" data-idx="${idx}">
              ${VALID_FORMATS.map((f) => `<option value="${esc(f)}" ${l.format === f ? "selected" : ""}>${esc(f)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>目安時間（分）</label>
            <input
              type="number"
              min="1"
              max="300"
              data-lesson-field="minutes"
              data-idx="${idx}"
              value="${esc(l.minutes)}"
            />
          </div>
        </div>
      </div>
    `,
      )
      .join("")

    list.querySelectorAll("[data-lesson-field]").forEach((el) => {
      const ev = el.tagName === "SELECT" ? "change" : "input"
      el.addEventListener(ev, () => {
        const idx = Number(el.dataset.idx)
        const field = el.dataset.lessonField
        draftLessons[idx][field] =
          field === "minutes" ? Math.max(1, Number(el.value) || 15) : el.value
      })
    })
    list.querySelectorAll("[data-lesson-done]").forEach((el) => {
      el.addEventListener("change", () => {
        draftLessons[Number(el.dataset.lessonDone)].done = el.checked
      })
    })
    list.querySelectorAll("[data-remove-lesson]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftLessons.splice(Number(btn.dataset.removeLesson), 1)
        renderLessonEditor()
      })
    })
  }

  function resetForm() {
    document.getElementById("edit-id").value = ""
    document.getElementById("form-heading").textContent = "新規オンライン講座・受講生を登録"
    document.getElementById("form-submit-btn").textContent = "講座・進捗を保存"
    document.getElementById("form-cancel-edit").classList.add("hidden")
    document.getElementById("course-form").reset()
    document.getElementById("f-price").value = "55000"
    document.getElementById("f-start").value = "2026-12-10"
    document.getElementById("f-deadline").value = "2027-02-10"
    draftLessons = [
      { title: "", format: "動画講義", minutes: 20, done: false },
      { title: "", format: "ワーク課題", minutes: 30, done: false },
    ]
    renderLessonEditor()
  }

  function startEdit(id) {
    const c = state.courses.find((x) => x.id === id)
    if (!c) return
    document.getElementById("edit-id").value = c.id
    document.getElementById("form-heading").textContent = "オンライン講座・受講生を編集"
    document.getElementById("form-submit-btn").textContent = "変更を上書き保存"
    document.getElementById("form-cancel-edit").classList.remove("hidden")
    document.getElementById("f-title").value = c.title
    document.getElementById("f-company").value = c.company
    document.getElementById("f-student").value = c.student
    document.getElementById("f-category").value = c.category
    document.getElementById("f-instructor").value = c.instructor
    document.getElementById("f-price").value = c.price
    document.getElementById("f-status").value = c.status
    document.getElementById("f-start").value = c.startDate || ""
    document.getElementById("f-deadline").value = c.deadline || ""
    document.getElementById("f-memo").value = c.memo || ""
    draftLessons = (c.lessons || []).map((l) => ({ ...l }))
    if (draftLessons.length === 0) {
      draftLessons = [{ title: "", format: "動画講義", minutes: 20, done: false }]
    }
    renderLessonEditor()
    switchTab("form")
  }

  function renderMasters() {
    const catList = document.getElementById("category-chip-list")
    catList.innerHTML = state.categories
      .map(
        (c, i) => `
      <span class="chip">${esc(c)} <button type="button" data-del-cat="${i}" aria-label="削除">×</button></span>
    `,
      )
      .join("")

    const instList = document.getElementById("instructor-chip-list")
    instList.innerHTML = state.instructors
      .map(
        (name, i) => `
      <span class="chip">${esc(name)} <button type="button" data-del-inst="${i}" aria-label="削除">×</button></span>
    `,
      )
      .join("")
  }

  function renderAll() {
    renderSelectOptions()
    renderKPI()
    renderList()
    renderMasters()
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // Event bindings
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  document.getElementById("filter-query").addEventListener("input", renderList)
  document.getElementById("filter-category").addEventListener("change", renderList)
  document.getElementById("filter-status").addEventListener("change", renderList)

  document.getElementById("course-list").addEventListener("change", async (e) => {
    const courseId = e.target.dataset.toggleCourse
    const idx = e.target.dataset.toggleIdx
    if (!courseId || idx === undefined) return
    const course = state.courses.find((c) => c.id === courseId)
    if (!course || !course.lessons[Number(idx)]) return
    course.lessons[Number(idx)].done = e.target.checked
    const pct = calcProgress(course)
    if (pct === 100) {
      course.status = "修了済"
    } else if (pct === 0) {
      course.status = "未着手"
    } else if (course.status === "修了済" || course.status === "未着手") {
      course.status = "受講中"
    }
    await persistState()
    renderKPI()
    renderList()
    showToast(`進捗率を ${pct}% に更新しました`)
  })

  document.getElementById("course-list").addEventListener("click", async (e) => {
    const editId = e.target.dataset.edit
    const delId = e.target.dataset.delete
    if (editId) startEdit(editId)
    if (delId) {
      if (!window.confirm("この講座・受講データを削除しますか？")) return
      state.courses = state.courses.filter((c) => c.id !== delId)
      await persistState()
      renderAll()
      showToast("講座データを削除しました")
    }
  })

  document.getElementById("add-lesson-btn").addEventListener("click", () => {
    draftLessons.push({ title: "", format: "動画講義", minutes: 20, done: false })
    renderLessonEditor()
  })
  document.getElementById("form-reset-btn").addEventListener("click", resetForm)
  document.getElementById("form-cancel-edit").addEventListener("click", () => {
    resetForm()
    switchTab("list")
  })

  document.getElementById("course-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const lessons = draftLessons
      .filter((l) => l.title.trim())
      .map((l) => ({
        title: l.title.trim(),
        format: l.format,
        minutes: Math.max(1, Number(l.minutes) || 15),
        done: Boolean(l.done),
      }))
    const item = {
      id: editId || `cr-${Date.now()}`,
      title: document.getElementById("f-title").value.trim(),
      company: document.getElementById("f-company").value.trim(),
      student: document.getElementById("f-student").value.trim(),
      category: document.getElementById("f-category").value,
      instructor: document.getElementById("f-instructor").value,
      price: Math.max(0, Number(document.getElementById("f-price").value) || 0),
      status: document.getElementById("f-status").value,
      startDate: document.getElementById("f-start").value,
      deadline: document.getElementById("f-deadline").value,
      memo: document.getElementById("f-memo").value.trim(),
      lessons,
    }
    if (editId) {
      state.courses = state.courses.map((c) => (c.id === editId ? item : c))
      showToast("講座・受講情報を更新しました")
    } else {
      state.courses.unshift(item)
      showToast("新規講座を登録しました")
    }
    await persistState()
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("add-category-btn").addEventListener("click", async () => {
    const inp = document.getElementById("new-category-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.categories.includes(val)) {
      state.categories.push(val)
      await persistState()
      renderAll()
      showToast("カテゴリを追加しました")
    }
    inp.value = ""
  })

  document.getElementById("add-instructor-btn").addEventListener("click", async () => {
    const inp = document.getElementById("new-instructor-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.instructors.includes(val)) {
      state.instructors.push(val)
      await persistState()
      renderAll()
      showToast("講師を追加しました")
    }
    inp.value = ""
  })

  document.getElementById("panel-master").addEventListener("click", async (e) => {
    const delCat = e.target.dataset.delCat
    const delInst = e.target.dataset.delInst
    if (delCat !== undefined) {
      if (state.categories.length <= 1) return window.alert("カテゴリは最低1件必要です")
      state.categories.splice(Number(delCat), 1)
      await persistState()
      renderAll()
      showToast("カテゴリを削除しました")
    }
    if (delInst !== undefined) {
      if (state.instructors.length <= 1) return window.alert("講師は最低1件必要です")
      state.instructors.splice(Number(delInst), 1)
      await persistState()
      renderAll()
      showToast("講師を削除しました")
    }
  })

  // Storage & backup actions
  document.getElementById("btn-connect-folder-bar").addEventListener("click", connectFolder)
  document.getElementById("btn-connect-folder").addEventListener("click", connectFolder)
  document.getElementById("btn-reconnect-folder").addEventListener("click", reconnectFolder)
  document.getElementById("btn-save-folder-now").addEventListener("click", () => {
    saveToFolderIfConnected(false)
  })
  document.getElementById("btn-disconnect-folder").addEventListener("click", disconnectFolder)

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = [
      "ID",
      "講座タイトル",
      "受講企業・法人名",
      "受講生・担当者",
      "カテゴリ",
      "担当講師",
      "受講料(円)",
      "ステータス",
      "進捗率(%)",
      "完了レッスン数",
      "総レッスン数",
      "開始日",
      "受講期限",
      "メモ",
    ]
    const rows = state.courses.map((c) => {
      const lessons = c.lessons || []
      const done = lessons.filter((l) => l.done).length
      return [
        c.id,
        c.title,
        c.company,
        c.student,
        c.category,
        c.instructor,
        c.price,
        c.status,
        calcProgress(c),
        done,
        lessons.length,
        c.startDate,
        c.deadline,
        c.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n")
    downloadFile("teachable-daitai-courses.csv", csv, "text/csv;charset=utf-8;")
    showToast("受講進捗CSVをダウンロードしました")
  })

  document.getElementById("export-lessons-csv-btn").addEventListener("click", () => {
    const header = [
      "講座ID",
      "講座タイトル",
      "受講企業",
      "レッスン番号",
      "レッスン名",
      "教材形式",
      "目安時間(分)",
      "完了状態",
    ]
    const rows = []
    state.courses.forEach((c) => {
      ;(c.lessons || []).forEach((l, idx) => {
        rows.push(
          [
            c.id,
            c.title,
            c.company,
            idx + 1,
            l.title,
            l.format,
            l.minutes,
            l.done ? "完了" : "未完了",
          ]
            .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
            .join(","),
        )
      })
    })
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n")
    downloadFile("teachable-daitai-lessons.csv", csv, "text/csv;charset=utf-8;")
    showToast("カリキュラム明細CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    downloadFile(
      "teachable-daitai-backup.json",
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8;",
    )
    showToast("JSONバックアップを保存しました")
  })

  document.getElementById("import-json-input").addEventListener("change", async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!Array.isArray(parsed.courses)) throw new Error("invalid")
      state = normalizeState(parsed)
      await persistState()
      renderAll()
      showToast("JSONからデータを復元しました")
    } catch {
      window.alert("JSONファイルの形式が正しくありません")
    }
    e.target.value = ""
  })

  document.getElementById("reset-sample-btn").addEventListener("click", async () => {
    if (!window.confirm("現在のデータを上書きして、サンプルデータ6件を再投入しますか？")) return
    state = createSampleData()
    await persistState()
    renderAll()
    resetForm()
    showToast("サンプルデータ6件を再投入しました")
  })

  document.getElementById("reset-empty-btn").addEventListener("click", async () => {
    if (
      !window.confirm("すべての講座・受講データを0件に初期化しますか？（この操作は取り消せません）")
    ) {
      return
    }
    state = createEmptyData()
    await persistState()
    renderAll()
    resetForm()
    showToast("全データを0件に初期化しました")
  })

  renderAll()
  resetForm()
  initFolderHandle()
})()
