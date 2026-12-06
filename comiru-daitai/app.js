;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_comiru_daitai_v1"
  const FS_DB_NAME = "comiru-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "comiru-daitai-data.json"
  const FILE_PREFIX = "comiru-daitai"
  const JSON_DESCRIPTION =
    "生徒名簿・入退室状況・指導報告書・月謝請求をまとめてJSON形式で保存・復元できます。"
  const TAB_IDS = ["students", "reports", "billing"]
  const JUKU_NAME = "あおぞら進学塾"

  const GRADES = ["小4", "小5", "小6", "中1", "中2", "中3", "高1", "高2", "高3"]
  const SUBJECTS = [
    "算数",
    "数学",
    "国語",
    "英語",
    "理科",
    "社会",
    "物理",
    "化学",
    "現代文",
    "古文",
  ]
  const ROOM_STATUS = ["未入室", "入室中", "退室済"]
  const BILL_STATUS = ["未請求", "請求済", "入金済", "滞納"]
  const PAY_METHODS = ["口座振替", "銀行振込", "現金", "クレジットカード"]
  const TEACHERS = ["森田先生", "藤井先生", "橋本先生", "三浦先生"]

  function createSampleStudents() {
    const today = todayISO()
    return [
      {
        id: "s-1",
        name: "青木 悠真",
        kana: "あおき ゆうま",
        grade: "小6",
        school: "さくら市立第一小学校",
        guardian: "青木 美奈子",
        tel: "090-1010-2001",
        course: "中学受験コース 週3回",
        monthlyFee: 28000,
        roomStatus: "入室中",
        roomDate: today,
        checkIn: "17:02",
        checkOut: "",
        notes: "算数の図形問題が苦手。国語は読解が得意。",
      },
      {
        id: "s-2",
        name: "石井 彩花",
        kana: "いしい あやか",
        grade: "中2",
        school: "みなみ中学校",
        guardian: "石井 浩二",
        tel: "080-2020-3002",
        course: "個別指導 週2回（数学・英語）",
        monthlyFee: 22000,
        roomStatus: "退室済",
        roomDate: today,
        checkIn: "16:00",
        checkOut: "17:30",
        notes: "部活が忙しい時期は振替授業で対応。",
      },
      {
        id: "s-3",
        name: "上田 蓮",
        kana: "うえだ れん",
        grade: "高1",
        school: "県立東高等学校",
        guardian: "上田 久美",
        tel: "090-3030-4003",
        course: "英語特訓コース 週1回",
        monthlyFee: 18000,
        roomStatus: "未入室",
        roomDate: "",
        checkIn: "",
        checkOut: "",
        notes: "英検準2級を目標。リスニング強化中。",
      },
      {
        id: "s-4",
        name: "遠藤 美優",
        kana: "えんどう みゆ",
        grade: "中3",
        school: "きた中学校",
        guardian: "遠藤 健太",
        tel: "070-4040-5004",
        course: "高校受験コース 週4回（数学・英語・理科）",
        monthlyFee: 32000,
        roomStatus: "入室中",
        roomDate: today,
        checkIn: "18:10",
        checkOut: "",
        notes: "第一志望は県立西高校。過去問演習を開始。",
      },
      {
        id: "s-5",
        name: "小川 陽太",
        kana: "おがわ ようた",
        grade: "小4",
        school: "ひがし小学校",
        guardian: "小川 真理",
        tel: "080-5050-6005",
        course: "算数コース 週1回",
        monthlyFee: 9800,
        roomStatus: "退室済",
        roomDate: today,
        checkIn: "15:30",
        checkOut: "16:25",
        notes: "計算ミスが多いため、見直しの習慣づけを重点指導。",
      },
      {
        id: "s-6",
        name: "岡田 紗良",
        kana: "おかだ さら",
        grade: "高3",
        school: "私立青葉学園高等学校",
        guardian: "岡田 隆",
        tel: "090-6060-7006",
        course: "大学受験・共通テスト対策 週3回",
        monthlyFee: 36000,
        roomStatus: "未入室",
        roomDate: "",
        checkIn: "",
        checkOut: "",
        notes: "志望校は国立文系。数学ⅡBの得点安定が課題。",
      },
    ]
  }

  function createSampleReports() {
    const today = todayISO()
    return [
      {
        id: "p-1",
        date: today,
        studentId: "s-2",
        subject: "数学",
        teacher: "森田先生",
        unit: "一次関数の利用",
        content: "グラフから式を求める問題を中心に演習。傾きと切片の読み取りは安定してきました。",
        understanding: 4,
        homework: "ワークp.48〜50の応用問題",
        nextPlan: "連立方程式との融合問題に進みます。",
        comment: "文章題を図にして整理できるようになり、成長を感じます。",
      },
      {
        id: "p-2",
        date: today,
        studentId: "s-5",
        subject: "算数",
        teacher: "藤井先生",
        unit: "わり算の筆算（2桁）",
        content: "商の見当をつける練習を実施。検算の習慣づけに取り組みました。",
        understanding: 3,
        homework: "計算プリント1枚（検算つき）",
        nextPlan: "3桁÷2桁のわり算へ。",
        comment: "検算を自分から行う場面が増えました。引き続き見守りをお願いします。",
      },
      {
        id: "p-3",
        date: addDays(today, -1),
        studentId: "s-1",
        subject: "算数",
        teacher: "橋本先生",
        unit: "速さと比",
        content: "旅人算の線分図を丁寧に書く練習。ダイヤグラムの読み取りにも挑戦しました。",
        understanding: 4,
        homework: "予習シリーズ演習問題 4題",
        nextPlan: "通過算・流水算の基本パターン。",
        comment: "図を書く習慣が身につき、正答率が上がっています。",
      },
      {
        id: "p-4",
        date: addDays(today, -2),
        studentId: "s-4",
        subject: "英語",
        teacher: "三浦先生",
        unit: "長文読解（過去問）",
        content: "県立入試の過去問（大問4）を時間内で演習。設問の根拠探しを重点的に確認しました。",
        understanding: 3,
        homework: "単語帳 Unit12〜14／長文1題",
        nextPlan: "英作文の添削と減点ポイントの確認。",
        comment: "時間配分に課題があります。次回は目標時間を決めて取り組みます。",
      },
      {
        id: "p-5",
        date: addDays(today, -3),
        studentId: "s-3",
        subject: "英語",
        teacher: "三浦先生",
        unit: "関係代名詞（主格・目的格）",
        content:
          "文の組み立てを口頭で確認。リスニングでは聞き取りの弱点（語尾の連結）を共有しました。",
        understanding: 5,
        homework: "リスニング教材 Day8〜9",
        nextPlan: "英検準2級の二次対策（音読）。",
        comment: "文法の理解が早く、リスニングも着実に伸びています。",
      },
      {
        id: "p-6",
        date: addDays(today, -4),
        studentId: "s-6",
        subject: "数学",
        teacher: "森田先生",
        unit: "数学ⅡB 微分・積分",
        content: "共通テスト形式の演習。微分の応用（増減表）で符号ミスが目立ちました。",
        understanding: 2,
        homework: "共通テスト演習 第3問・第4問",
        nextPlan: "積分の面積問題を中心に復習します。",
        comment: "基本問題の取りこぼしを減らすことが得点アップの近道です。",
      },
    ]
  }

  function createSampleInvoices() {
    const today = todayISO()
    const month = currentMonth()
    const inv = (n, studentId, tuition, extraLabel, extraFee, due, status, paid, method) => ({
      id: `b-${n}`,
      studentId,
      month,
      tuition,
      extraLabel,
      extraFee,
      dueDate: due,
      status,
      paidDate: paid,
      method,
    })
    return [
      inv(
        1,
        "s-1",
        28000,
        "模試代",
        4500,
        addDays(today, -3),
        "入金済",
        addDays(today, -4),
        "口座振替",
      ),
      inv(
        2,
        "s-2",
        22000,
        "教材費",
        3300,
        addDays(today, -3),
        "入金済",
        addDays(today, -3),
        "口座振替",
      ),
      inv(3, "s-3", 18000, "", 0, addDays(today, 12), "請求済", "", "銀行振込"),
      inv(4, "s-4", 32000, "冬期講習前払い", 24000, addDays(today, -6), "滞納", "", "銀行振込"),
      inv(5, "s-5", 9800, "", 0, addDays(today, 15), "未請求", "", "現金"),
      inv(
        6,
        "s-6",
        36000,
        "共通テスト模試",
        6600,
        addDays(today, 10),
        "請求済",
        "",
        "クレジットカード",
      ),
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "students",
      students: createSampleStudents(),
      reports: createSampleReports(),
      invoices: createSampleInvoices(),
      filters: { query: "", status: "all" },
      reportFilter: "all",
      billMonth: currentMonth(),
      billFilter: "all",
    }
  }

  function normalizeState(parsed) {
    const base = createDefaultState()
    return {
      ...base,
      ...parsed,
      students: Array.isArray(parsed.students) ? parsed.students : base.students,
      reports: Array.isArray(parsed.reports) ? parsed.reports : base.reports,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : base.invoices,
      filters: { ...base.filters, ...(parsed.filters || {}) },
    }
  }

  function isValidBackup(parsed) {
    return !!parsed && Array.isArray(parsed.students)
  }

  function clearAllData(s) {
    s.students = []
    s.reports = []
    s.invoices = []
    s.reportFilter = "all"
    s.billFilter = "all"
  }

  function studentOf(id) {
    return state.students.find((s) => s.id === id)
  }

  function studentName(id) {
    const s = studentOf(id)
    return s ? s.name : "（削除済みの生徒）"
  }

  function roomStatusOf(s) {
    return s.roomDate === todayISO() ? s.roomStatus : "未入室"
  }

  function invoiceTotal(inv) {
    return (Number(inv.tuition) || 0) + (Number(inv.extraFee) || 0)
  }

  function stars(n) {
    const v = Math.min(5, Math.max(1, Number(n) || 1))
    return "★".repeat(v) + "☆".repeat(5 - v)
  }

  // ===== 画面1：生徒一覧＆入退室ステータス =====
  function renderStudentsTab() {
    const panel = document.getElementById("tab-students")
    panel.innerHTML = `
      <div class="kpi-grid" id="stu-kpi"></div>
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">生徒一覧</h2>
            <p class="card-subtitle">入室・退室ボタンで時刻を記録し、保護者向けの通知文をコピーできます。</p></div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-student">＋ 生徒を追加</button>
        </div>
        <div class="filter-bar">
          <input type="search" id="stu-q" class="form-input" placeholder="例：青木／中3／受験" value="${escapeHtml(state.filters.query)}" />
          <select id="stu-status" class="form-select">
            <option value="all">すべての状況</option>
            ${optionsHtml(ROOM_STATUS, state.filters.status)}
          </select>
        </div>
        <div id="stu-list" class="item-list"></div>
      </div>
    `
    document.getElementById("stu-status").value = state.filters.status
    document.getElementById("stu-q").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderStudentList()
    })
    document.getElementById("stu-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderStudentList()
    })
    document
      .getElementById("btn-add-student")
      .addEventListener("click", () => openStudentModal(null))
    renderStudentList()
  }

  function renderStudentList() {
    const box = document.getElementById("stu-list")
    if (!box) return
    const counts = { 入室中: 0, 退室済: 0, 未入室: 0 }
    state.students.forEach((s) => {
      counts[roomStatusOf(s)] += 1
    })
    document.getElementById("stu-kpi").innerHTML = `
      <div class="kpi-card"><div class="kpi-label">在籍生徒</div><div class="kpi-value primary">${state.students.length}名</div></div>
      <div class="kpi-card"><div class="kpi-label">入室中</div><div class="kpi-value success">${counts["入室中"]}名</div></div>
      <div class="kpi-card"><div class="kpi-label">退室済</div><div class="kpi-value accent">${counts["退室済"]}名</div></div>
      <div class="kpi-card"><div class="kpi-label">本日未入室</div><div class="kpi-value">${counts["未入室"]}名</div></div>
    `
    const q = state.filters.query.trim().toLowerCase()
    const list = state.students.filter((s) => {
      if (state.filters.status !== "all" && roomStatusOf(s) !== state.filters.status) return false
      if (!q) return true
      return [s.name, s.kana, s.grade, s.school, s.course, s.guardian, s.notes]
        .join(" ")
        .toLowerCase()
        .includes(q)
    })
    if (!list.length) {
      box.innerHTML = `<div class="empty-state"><h3>該当する生徒がいません</h3><p>条件を変えるか、「＋ 生徒を追加」から登録してください。</p></div>`
      return
    }
    box.innerHTML = list
      .map((s) => {
        const st = roomStatusOf(s)
        const cls =
          st === "入室中" ? "badge-done" : st === "退室済" ? "badge-candidate" : "badge-neutral"
        const inTime = s.roomDate === todayISO() ? s.checkIn : ""
        const outTime = s.roomDate === todayISO() ? s.checkOut : ""
        return `
        <article class="item-card">
          <div class="item-top">
            <div class="item-title-wrap">
              <h3 class="item-title">${escapeHtml(s.name)}</h3>
              <span class="item-sub">${escapeHtml(s.grade)}・${escapeHtml(s.school)}</span>
              <span class="badge ${cls}">${escapeHtml(st)}</span>
            </div>
          </div>
          <div class="item-meta">
            <span>コース：<strong>${escapeHtml(s.course)}</strong></span>
            <span>入室：<strong>${inTime ? escapeHtml(inTime) : "-"}</strong></span>
            <span>退室：<strong>${outTime ? escapeHtml(outTime) : "-"}</strong></span>
            <span>保護者：<strong>${escapeHtml(s.guardian)}</strong></span>
          </div>
          ${s.notes ? `<p class="item-note">${escapeHtml(s.notes)}</p>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm btn-primary" data-act="in" data-id="${escapeHtml(s.id)}">入室</button>
            <button type="button" class="btn btn-sm" data-act="out" data-id="${escapeHtml(s.id)}">退室</button>
            <button type="button" class="btn btn-sm" data-act="copy" data-id="${escapeHtml(s.id)}">通知文コピー</button>
            <button type="button" class="btn btn-sm" data-act="edit" data-id="${escapeHtml(s.id)}">編集</button>
          </div>
        </article>`
      })
      .join("")
    box.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = studentOf(btn.getAttribute("data-id"))
        if (!s) return
        const act = btn.getAttribute("data-act")
        const today = todayISO()
        if (act === "in") {
          s.roomStatus = "入室中"
          s.roomDate = today
          s.checkIn = nowHHMM()
          s.checkOut = ""
          commit(`${s.name}さんを入室にしました（${s.checkIn}）`)
        } else if (act === "out") {
          if (roomStatusOf(s) !== "入室中") {
            showToast("入室中の生徒のみ退室を記録できます。")
            return
          }
          s.roomStatus = "退室済"
          s.checkOut = nowHHMM()
          commit(`${s.name}さんを退室にしました（${s.checkOut}）`)
        } else if (act === "copy") {
          const st = roomStatusOf(s)
          if (st === "未入室") {
            showToast("入室または退室を記録してから通知文をコピーしてください。")
            return
          }
          const text =
            st === "入室中"
              ? `${s.guardian}様\n${JUKU_NAME}です。\n${s.name}さんが${s.checkIn}に入室しました。本日も元気に学習に取り組んでいます。`
              : `${s.guardian}様\n${JUKU_NAME}です。\n${s.name}さんが${s.checkOut}に退室しました（入室${s.checkIn}）。お気をつけてお迎え・お帰りください。`
          copyToClipboard(text, "保護者向け通知文をコピーしました")
        } else if (act === "edit") {
          openStudentModal(s)
        }
      })
    })
  }

  function openStudentModal(s) {
    openModal({
      title: s ? "生徒情報を編集" : "生徒を追加",
      submitLabel: s ? "更新する" : "追加する",
      bodyHtml: `
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-name">お名前 *</label>
            <input id="m-name" class="form-input" required value="${escapeHtml(s ? s.name : "")}" placeholder="例：山田 太郎" /></div>
          <div class="form-group"><label class="form-label" for="m-kana">ふりがな</label>
            <input id="m-kana" class="form-input" value="${escapeHtml(s ? s.kana : "")}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-grade">学年</label>
            <select id="m-grade" class="form-select">${optionsHtml(GRADES, s ? s.grade : "中1")}</select></div>
          <div class="form-group"><label class="form-label" for="m-school">学校名</label>
            <input id="m-school" class="form-input" value="${escapeHtml(s ? s.school : "")}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-guardian">保護者名</label>
            <input id="m-guardian" class="form-input" value="${escapeHtml(s ? s.guardian : "")}" /></div>
          <div class="form-group"><label class="form-label" for="m-tel">連絡先</label>
            <input id="m-tel" class="form-input" value="${escapeHtml(s ? s.tel : "")}" placeholder="090-0000-0000" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="m-course">コース</label>
          <input id="m-course" class="form-input" value="${escapeHtml(s ? s.course : "")}" placeholder="例：個別指導 週2回（数学・英語）" /></div>
        <div class="form-group"><label class="form-label" for="m-fee">月謝（円）</label>
          <input id="m-fee" type="number" min="0" step="100" class="form-input" value="${s ? Number(s.monthlyFee) : 20000}" /></div>
        <div class="form-group"><label class="form-label" for="m-notes">メモ</label>
          <textarea id="m-notes" class="form-textarea">${escapeHtml(s ? s.notes : "")}</textarea></div>
        ${s ? `<div class="btn-row"><button type="button" class="btn btn-sm btn-danger" id="btn-del-student">この生徒を削除</button></div>` : ""}
      `,
      onSubmit: (v) => {
        const name = v("m-name")
        if (!name) return false
        const payload = {
          id: s ? s.id : uid("s"),
          name,
          kana: v("m-kana"),
          grade: v("m-grade"),
          school: v("m-school"),
          guardian: v("m-guardian"),
          tel: v("m-tel"),
          course: v("m-course"),
          monthlyFee: Math.max(0, Number(v("m-fee")) || 0),
          roomStatus: s ? s.roomStatus : "未入室",
          roomDate: s ? s.roomDate : "",
          checkIn: s ? s.checkIn : "",
          checkOut: s ? s.checkOut : "",
          notes: v("m-notes"),
        }
        if (s) {
          state.students = state.students.map((x) => (x.id === s.id ? payload : x))
          commit("生徒情報を更新しました")
        } else {
          state.students.push(payload)
          commit("生徒を追加しました")
        }
      },
    })
    const del = document.getElementById("btn-del-student")
    if (del && s) {
      del.addEventListener("click", () => {
        if (!window.confirm(`「${s.name}」さんを削除しますか？（報告書・請求の記録は残ります）`))
          return
        state.students = state.students.filter((x) => x.id !== s.id)
        closeModal()
        commit("生徒を削除しました")
      })
    }
  }

  // ===== 画面2：指導報告書作成＆保護者共有テキスト =====
  function reportShareText(r) {
    const s = studentOf(r.studentId)
    const gradeText = s ? `（${s.grade}）` : ""
    return [
      `【${JUKU_NAME} 指導報告】`,
      `${studentName(r.studentId)}さん${gradeText}／${formatDateJa(r.date)}`,
      `科目：${r.subject}　担当：${r.teacher}`,
      `今日の単元：${r.unit || "-"}`,
      `理解度：${stars(r.understanding)}（${Number(r.understanding)}/5）`,
      `指導内容：${r.content || "-"}`,
      `宿題：${r.homework || "なし"}`,
      `次回の予定：${r.nextPlan || "-"}`,
      `講師より：${r.comment || "-"}`,
    ].join("\n")
  }

  function renderReportsTab() {
    const panel = document.getElementById("tab-reports")
    const stuOptions = state.students.length
      ? state.students
          .map(
            (s) =>
              `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（${escapeHtml(s.grade)}）</option>`,
          )
          .join("")
      : `<option value="">先に生徒を登録してください</option>`
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">指導報告書を作成</h2>
          <p class="card-subtitle">入力内容から保護者向けの共有テキストをその場で確認・コピーできます。</p>
          <form id="report-form" class="form-spacer">
            <div class="form-group"><label class="form-label" for="rf-stu">生徒 *</label>
              <select id="rf-stu" class="form-select" required>${stuOptions}</select></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="rf-date">指導日</label>
                <input id="rf-date" type="date" class="form-input" value="${todayISO()}" /></div>
              <div class="form-group"><label class="form-label" for="rf-subject">科目</label>
                <select id="rf-subject" class="form-select">${optionsHtml(SUBJECTS, "数学")}</select></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="rf-teacher">担当講師</label>
                <select id="rf-teacher" class="form-select">${optionsHtml(TEACHERS, TEACHERS[0])}</select></div>
              <div class="form-group"><label class="form-label" for="rf-under">理解度</label>
                <select id="rf-under" class="form-select">${optionsHtml(
                  [
                    { value: "5", label: "5 とてもよく理解" },
                    { value: "4", label: "4 おおむね理解" },
                    { value: "3", label: "3 ふつう" },
                    { value: "2", label: "2 やや不安" },
                    { value: "1", label: "1 要フォロー" },
                  ],
                  "4",
                )}</select></div>
            </div>
            <div class="form-group"><label class="form-label" for="rf-unit">今日の単元</label>
              <input id="rf-unit" class="form-input" placeholder="例：二次関数のグラフ" /></div>
            <div class="form-group"><label class="form-label" for="rf-content">指導内容</label>
              <textarea id="rf-content" class="form-textarea"></textarea></div>
            <div class="form-group"><label class="form-label" for="rf-homework">宿題</label>
              <input id="rf-homework" class="form-input" placeholder="例：ワークp.30〜32" /></div>
            <div class="form-group"><label class="form-label" for="rf-next">次回の予定</label>
              <input id="rf-next" class="form-input" /></div>
            <div class="form-group"><label class="form-label" for="rf-comment">保護者への一言</label>
              <textarea id="rf-comment" class="form-textarea"></textarea></div>
            <div class="form-group"><label class="form-label" for="rf-preview">共有テキストのプレビュー</label>
              <textarea id="rf-preview" class="form-textarea tall" readonly></textarea></div>
            <div class="btn-row">
              <button type="button" class="btn" id="btn-copy-preview">共有テキストをコピー</button>
              <button type="submit" class="btn btn-primary">報告書として登録する</button>
            </div>
          </form>
        </div>
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">指導報告書の履歴</h2>
            <select id="report-filter" class="form-select filter-select">
              <option value="all">全生徒</option>
              ${state.students.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join("")}
            </select>
          </div>
          <div id="report-list" class="item-list"></div>
        </div>
      </div>
    `
    const formData = () => ({
      id: "preview",
      date: document.getElementById("rf-date").value || todayISO(),
      studentId: document.getElementById("rf-stu").value,
      subject: document.getElementById("rf-subject").value,
      teacher: document.getElementById("rf-teacher").value,
      unit: document.getElementById("rf-unit").value.trim(),
      content: document.getElementById("rf-content").value.trim(),
      understanding: Number(document.getElementById("rf-under").value) || 3,
      homework: document.getElementById("rf-homework").value.trim(),
      nextPlan: document.getElementById("rf-next").value.trim(),
      comment: document.getElementById("rf-comment").value.trim(),
    })
    const updatePreview = () => {
      document.getElementById("rf-preview").value = reportShareText(formData())
    }
    document
      .getElementById("report-form")
      .querySelectorAll("input,select,textarea")
      .forEach((el) => {
        el.addEventListener("input", updatePreview)
        el.addEventListener("change", updatePreview)
      })
    updatePreview()
    document.getElementById("btn-copy-preview").addEventListener("click", () => {
      copyToClipboard(document.getElementById("rf-preview").value, "共有テキストをコピーしました")
    })
    document.getElementById("report-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const d = formData()
      if (!d.studentId) {
        showToast("先に生徒を登録してください。")
        return
      }
      d.id = uid("p")
      state.reports.unshift(d)
      state.reportFilter = d.studentId
      commit("指導報告書を登録しました")
    })
    const rf = document.getElementById("report-filter")
    rf.value = state.reportFilter
    if (rf.value !== state.reportFilter) {
      state.reportFilter = "all"
      rf.value = "all"
    }
    rf.addEventListener("change", (e) => {
      state.reportFilter = e.target.value
      persistState()
      renderReportList()
    })
    renderReportList()
  }

  function renderReportList() {
    const box = document.getElementById("report-list")
    if (!box) return
    const list = state.reports
      .filter((r) => state.reportFilter === "all" || r.studentId === state.reportFilter)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
    if (!list.length) {
      box.innerHTML = `<div class="empty-state"><h3>報告書がありません</h3><p>左のフォームから作成してください。</p></div>`
      return
    }
    box.innerHTML = list
      .map(
        (r) => `
      <article class="item-card">
        <div class="item-top">
          <div class="item-title-wrap">
            <h3 class="item-title">${escapeHtml(studentName(r.studentId))}</h3>
            <span class="badge badge-candidate">${escapeHtml(r.subject)}</span>
            <span class="stars" aria-label="理解度${Number(r.understanding)}">${stars(r.understanding)}</span>
          </div>
          <span class="item-sub">${escapeHtml(r.date)}</span>
        </div>
        <div class="item-meta">
          <span>担当：<strong>${escapeHtml(r.teacher)}</strong></span>
          <span>単元：<strong>${escapeHtml(r.unit || "-")}</strong></span>
        </div>
        ${r.content ? `<p class="item-note">${escapeHtml(r.content)}</p>` : ""}
        ${r.comment ? `<p class="item-note note-formula">講師より：${escapeHtml(r.comment)}</p>` : ""}
        <div class="item-actions">
          <button type="button" class="btn btn-sm" data-act="copy" data-id="${escapeHtml(r.id)}">共有テキストをコピー</button>
          <button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="${escapeHtml(r.id)}">削除</button>
        </div>
      </article>`,
      )
      .join("")
    box.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = state.reports.find((x) => x.id === btn.getAttribute("data-id"))
        if (!r) return
        if (btn.getAttribute("data-act") === "copy") {
          copyToClipboard(reportShareText(r), "保護者向けテキストをコピーしました")
        } else if (window.confirm("この指導報告書を削除しますか？")) {
          state.reports = state.reports.filter((x) => x.id !== r.id)
          commit("指導報告書を削除しました")
        }
      })
    })
  }

  // ===== 画面3：月謝・請求ステータス一覧 =====
  function renderBillingTab() {
    const panel = document.getElementById("tab-billing")
    panel.innerHTML = `
      <div class="kpi-grid" id="bill-kpi"></div>
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">月謝・請求ステータス</h2>
            <p class="card-subtitle">月ごとの請求額・入金状況を一覧で管理します。</p></div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" id="btn-bulk-create">この月の請求を一括作成</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-invoice">＋ 請求を追加</button>
          </div>
        </div>
        <div class="filter-bar">
          <input type="month" id="bill-month" class="form-input" value="${escapeHtml(state.billMonth)}" />
          <select id="bill-filter" class="form-select">
            <option value="all">すべての状態</option>
            ${optionsHtml(BILL_STATUS, state.billFilter)}
          </select>
        </div>
        <div id="bill-list" class="item-list"></div>
      </div>
    `
    document.getElementById("bill-filter").value = state.billFilter
    document.getElementById("bill-month").addEventListener("change", (e) => {
      state.billMonth = e.target.value || currentMonth()
      persistState()
      renderBillingList()
    })
    document.getElementById("bill-filter").addEventListener("change", (e) => {
      state.billFilter = e.target.value
      persistState()
      renderBillingList()
    })
    document
      .getElementById("btn-add-invoice")
      .addEventListener("click", () => openInvoiceModal(null))
    document.getElementById("btn-bulk-create").addEventListener("click", () => {
      const month = state.billMonth
      const targets = state.students.filter(
        (s) => !state.invoices.some((i) => i.studentId === s.id && i.month === month),
      )
      if (!targets.length) {
        showToast("この月は全生徒分の請求が作成済みです。")
        return
      }
      if (!window.confirm(`${month}分の請求を${targets.length}名分、未請求として作成しますか？`))
        return
      targets.forEach((s) => {
        state.invoices.push({
          id: uid("b"),
          studentId: s.id,
          month,
          tuition: Number(s.monthlyFee) || 0,
          extraLabel: "",
          extraFee: 0,
          dueDate: `${month}-27`,
          status: "未請求",
          paidDate: "",
          method: "口座振替",
        })
      })
      commit(`${targets.length}名分の請求を作成しました`)
    })
    renderBillingList()
  }

  function renderBillingList() {
    const box = document.getElementById("bill-list")
    if (!box) return
    const today = todayISO()
    const monthList = state.invoices.filter((i) => i.month === state.billMonth)
    const sum = (arr) => arr.reduce((t, i) => t + invoiceTotal(i), 0)
    const paid = monthList.filter((i) => i.status === "入金済")
    const unpaid = monthList.filter((i) => i.status === "請求済" || i.status === "滞納")
    const late = monthList.filter((i) => i.status === "滞納")
    document.getElementById("bill-kpi").innerHTML = `
      <div class="kpi-card"><div class="kpi-label">請求総額</div><div class="kpi-value primary">${formatYen(sum(monthList))}</div><div class="kpi-sub">${monthList.length}件</div></div>
      <div class="kpi-card"><div class="kpi-label">入金済</div><div class="kpi-value success">${formatYen(sum(paid))}</div><div class="kpi-sub">${paid.length}件</div></div>
      <div class="kpi-card"><div class="kpi-label">未入金</div><div class="kpi-value accent">${formatYen(sum(unpaid))}</div><div class="kpi-sub">${unpaid.length}件</div></div>
      <div class="kpi-card"><div class="kpi-label">滞納</div><div class="kpi-value danger">${formatYen(sum(late))}</div><div class="kpi-sub">${late.length}件</div></div>
    `
    const list = monthList
      .filter((i) => state.billFilter === "all" || i.status === state.billFilter)
      .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))
    if (!list.length) {
      box.innerHTML = `<div class="empty-state"><h3>この条件の請求はありません</h3><p>「この月の請求を一括作成」または「＋ 請求を追加」で作成できます。</p></div>`
      return
    }
    box.innerHTML = list
      .map((i) => {
        const cls =
          i.status === "入金済"
            ? "badge-done"
            : i.status === "滞納"
              ? "badge-danger"
              : i.status === "請求済"
                ? "badge-candidate"
                : "badge-neutral"
        const overdue = i.status === "請求済" && i.dueDate && i.dueDate < today
        return `
        <article class="item-card">
          <div class="item-top">
            <div class="item-title-wrap">
              <h3 class="item-title">${escapeHtml(studentName(i.studentId))}</h3>
              <span class="badge ${cls}">${escapeHtml(i.status)}</span>
              ${overdue ? `<span class="badge badge-keep">期限超過</span>` : ""}
            </div>
            <span class="item-price">${formatYen(invoiceTotal(i))}</span>
          </div>
          <div class="item-meta">
            <span>月謝：<strong>${formatYen(i.tuition)}</strong></span>
            ${Number(i.extraFee) > 0 ? `<span>${escapeHtml(i.extraLabel || "その他")}：<strong>${formatYen(i.extraFee)}</strong></span>` : ""}
            <span>支払期限：<strong>${escapeHtml(i.dueDate || "-")}</strong></span>
            <span>支払方法：<strong>${escapeHtml(i.method)}</strong></span>
            ${i.paidDate ? `<span>入金日：<strong>${escapeHtml(i.paidDate)}</strong></span>` : ""}
          </div>
          <div class="item-actions">
            <select class="form-select status-select" data-act="status" data-id="${escapeHtml(i.id)}" aria-label="請求ステータス">
              ${optionsHtml(BILL_STATUS, i.status)}
            </select>
            <button type="button" class="btn btn-sm" data-act="copy" data-id="${escapeHtml(i.id)}">案内文コピー</button>
            <button type="button" class="btn btn-sm" data-act="edit" data-id="${escapeHtml(i.id)}">編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="${escapeHtml(i.id)}">削除</button>
          </div>
        </article>`
      })
      .join("")
    box.querySelectorAll("[data-act]").forEach((el) => {
      const handler = () => {
        const inv = state.invoices.find((x) => x.id === el.getAttribute("data-id"))
        if (!inv) return
        const act = el.getAttribute("data-act")
        if (act === "status") {
          inv.status = el.value
          if (inv.status === "入金済" && !inv.paidDate) inv.paidDate = todayISO()
          if (inv.status !== "入金済") inv.paidDate = ""
          commit("請求ステータスを更新しました")
        } else if (act === "copy") {
          copyToClipboard(invoiceMessage(inv), "保護者向け案内文をコピーしました")
        } else if (act === "edit") {
          openInvoiceModal(inv)
        } else if (act === "del" && window.confirm("この請求を削除しますか？")) {
          state.invoices = state.invoices.filter((x) => x.id !== inv.id)
          commit("請求を削除しました")
        }
      }
      el.addEventListener(el.tagName === "SELECT" ? "change" : "click", handler)
    })
  }

  function invoiceMessage(inv) {
    const s = studentOf(inv.studentId)
    const guardian = s ? s.guardian : "保護者"
    const [y, m] = (inv.month || "").split("-")
    const title = `${y}年${Number(m)}月分`
    const detail = `${title} 月謝${formatYen(inv.tuition)}${Number(inv.extraFee) > 0 ? `＋${inv.extraLabel || "その他"}${formatYen(inv.extraFee)}` : ""}（合計${formatYen(invoiceTotal(inv))}）`
    if (inv.status === "滞納") {
      return `${guardian}様\n${JUKU_NAME}です。\n${detail}のお支払いを確認できておりません。行き違いでしたら失礼いたします。お手数ですが、${inv.method}にてご確認・お手続きをお願いいたします。`
    }
    if (inv.status === "入金済") {
      return `${guardian}様\n${JUKU_NAME}です。\n${detail}のご入金を確認いたしました。ありがとうございます。`
    }
    return `${guardian}様\n${JUKU_NAME}です。\n${detail}をご案内いたします。お支払い期限は${inv.dueDate || "-"}です（${inv.method}）。よろしくお願いいたします。`
  }

  function openInvoiceModal(inv) {
    if (!state.students.length) {
      showToast("先に生徒を登録してください。")
      return
    }
    openModal({
      title: inv ? "請求を編集" : "請求を追加",
      submitLabel: inv ? "更新する" : "追加する",
      bodyHtml: `
        <div class="form-group"><label class="form-label" for="m-stu">生徒 *</label>
          <select id="m-stu" class="form-select">${state.students
            .map(
              (s) =>
                `<option value="${escapeHtml(s.id)}" ${inv && inv.studentId === s.id ? "selected" : ""}>${escapeHtml(s.name)}（${escapeHtml(s.grade)}）</option>`,
            )
            .join("")}</select></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-month">請求月</label>
            <input id="m-month" type="month" class="form-input" value="${escapeHtml(inv ? inv.month : state.billMonth)}" /></div>
          <div class="form-group"><label class="form-label" for="m-due">支払期限</label>
            <input id="m-due" type="date" class="form-input" value="${escapeHtml(inv ? inv.dueDate : `${state.billMonth}-27`)}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-tuition">月謝（円）</label>
            <input id="m-tuition" type="number" min="0" class="form-input" value="${inv ? Number(inv.tuition) : 20000}" /></div>
          <div class="form-group"><label class="form-label" for="m-extra">追加費用（円）</label>
            <input id="m-extra" type="number" min="0" class="form-input" value="${inv ? Number(inv.extraFee) : 0}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="m-extra-label">追加費用の内訳</label>
          <input id="m-extra-label" class="form-input" value="${escapeHtml(inv ? inv.extraLabel : "")}" placeholder="例：教材費・講習費・模試代" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-status">ステータス</label>
            <select id="m-status" class="form-select">${optionsHtml(BILL_STATUS, inv ? inv.status : "未請求")}</select></div>
          <div class="form-group"><label class="form-label" for="m-method">支払方法</label>
            <select id="m-method" class="form-select">${optionsHtml(PAY_METHODS, inv ? inv.method : PAY_METHODS[0])}</select></div>
        </div>
      `,
      onSubmit: (v) => {
        const status = v("m-status")
        const payload = {
          id: inv ? inv.id : uid("b"),
          studentId: v("m-stu"),
          month: v("m-month") || currentMonth(),
          tuition: Math.max(0, Number(v("m-tuition")) || 0),
          extraLabel: v("m-extra-label"),
          extraFee: Math.max(0, Number(v("m-extra")) || 0),
          dueDate: v("m-due"),
          status,
          paidDate: status === "入金済" ? (inv && inv.paidDate) || todayISO() : "",
          method: v("m-method"),
        }
        if (inv) {
          state.invoices = state.invoices.map((x) => (x.id === inv.id ? payload : x))
          commit("請求を更新しました")
        } else {
          state.invoices.push(payload)
          state.billMonth = payload.month
          commit("請求を追加しました")
        }
      },
    })
  }

  const TAB_FUNCS = [renderStudentsTab, renderReportsTab, renderBillingTab]

  const CSV_SETS = [
    {
      key: "students",
      label: "生徒名簿CSV",
      headers: [
        "ID",
        "お名前",
        "ふりがな",
        "学年",
        "学校",
        "保護者",
        "連絡先",
        "コース",
        "月謝",
        "本日の状況",
        "入室",
        "退室",
        "メモ",
      ],
      rows: () =>
        state.students.map((s) => [
          s.id,
          s.name,
          s.kana,
          s.grade,
          s.school,
          s.guardian,
          s.tel,
          s.course,
          s.monthlyFee,
          roomStatusOf(s),
          s.roomDate === todayISO() ? s.checkIn : "",
          s.roomDate === todayISO() ? s.checkOut : "",
          s.notes,
        ]),
    },
    {
      key: "reports",
      label: "指導報告書CSV",
      headers: [
        "ID",
        "指導日",
        "生徒名",
        "科目",
        "担当",
        "単元",
        "理解度",
        "指導内容",
        "宿題",
        "次回予定",
        "講師コメント",
      ],
      rows: () =>
        state.reports.map((r) => [
          r.id,
          r.date,
          studentName(r.studentId),
          r.subject,
          r.teacher,
          r.unit,
          r.understanding,
          r.content,
          r.homework,
          r.nextPlan,
          r.comment,
        ]),
    },
    {
      key: "invoices",
      label: "月謝・請求CSV",
      headers: [
        "ID",
        "請求月",
        "生徒名",
        "月謝",
        "追加費用",
        "追加内訳",
        "合計",
        "支払期限",
        "ステータス",
        "入金日",
        "支払方法",
      ],
      rows: () =>
        state.invoices.map((i) => [
          i.id,
          i.month,
          studentName(i.studentId),
          i.tuition,
          i.extraFee,
          i.extraLabel,
          invoiceTotal(i),
          i.dueDate,
          i.status,
          i.paidDate,
          i.method,
        ]),
    },
  ]

  // ===== 共通基盤（保存・フォルダ連携・CSV・JSON・データ管理） =====
  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      return normalizeState(JSON.parse(raw))
    } catch {
      return createDefaultState()
    }
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function toISO(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function todayISO() {
    return toISO(new Date())
  }

  function addDays(iso, n) {
    const d = new Date(`${iso}T00:00:00`)
    d.setDate(d.getDate() + n)
    return toISO(d)
  }

  function diffDays(fromIso, toIso) {
    const a = new Date(`${fromIso}T00:00:00`)
    const b = new Date(`${toIso}T00:00:00`)
    return Math.round((b - a) / 86400000)
  }

  function nowHHMM() {
    const d = new Date()
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }

  function currentMonth() {
    return todayISO().slice(0, 7)
  }

  function weekdayJa(iso) {
    return ["日", "月", "火", "水", "木", "金", "土"][new Date(`${iso}T00:00:00`).getDay()]
  }

  function formatDateJa(iso) {
    if (!iso) return "-"
    const [y, m, d] = iso.split("-")
    return `${y}年${Number(m)}月${Number(d)}日（${weekdayJa(iso)}）`
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
  }

  function optionsHtml(items, selected) {
    return items
      .map((it) => {
        const value = typeof it === "string" ? it : it.value
        const label = typeof it === "string" ? it : it.label
        return `<option value="${escapeHtml(value)}" ${String(value) === String(selected) ? "selected" : ""}>${escapeHtml(label)}</option>`
      })
      .join("")
  }

  // ---- IndexedDB（フォルダハンドル保持） ----
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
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
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function deleteHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch {
      showToast("ブラウザ保存に失敗しました。容量をご確認ください。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
        showToast("PCフォルダへの自動書き込みに失敗しました。再接続してください。")
      }
    }
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) {
      renderStorageBar()
      return
    }
    try {
      const saved = await loadHandleFromDb()
      if (!saved) {
        renderStorageBar()
        return
      }
      dirHandle = saved
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        try {
          const fh = await dirHandle.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (isValidBackup(parsed)) {
            state = normalizeState(parsed)
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            } catch {
              // 保存容量超過は無視
            }
            renderAll()
          }
        } catch {
          // まだ保存ファイルが無い場合
        }
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
      folderNeedsReconnect = false
    }
    renderStorageBar()
  }

  // ---- トースト・コピー・ダウンロード ----
  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。手動で選択してください。")
      }
      document.body.removeChild(ta)
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function buildCsv(headers, rows) {
    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
    return "﻿" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
  }

  function stampNow() {
    return todayISO().replace(/-/g, "")
  }

  // ---- 確認付きモーダル ----
  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
    root.onclick = null
  }

  function openModal(opts) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(opts.title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="modal-form">
          ${opts.bodyHtml}
          <div class="btn-row btn-row-end">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${escapeHtml(opts.submitLabel || "保存する")}</button>
          </div>
        </form>
      </div>
    `
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const v = (id) => {
        const el = document.getElementById(id)
        return el ? el.value.trim() : ""
      }
      const ok = opts.onSubmit(v)
      if (ok !== false) closeModal()
    })
  }

  function commit(message) {
    persistState()
    renderTab(state.activeTab)
    if (message) showToast(message)
  }

  // ---- フォルダ連携 ----
  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
      if (state.activeTab === "data") renderDataTab()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ連携に失敗しました。")
      }
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
        if (state.activeTab === "data") renderDataTab()
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await deleteHandleFromDb().catch(() => {})
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存は継続します）")
    renderStorageBar()
    if (state.activeTab === "data") renderDataTab()
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")

    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"

    let statusText = "保存先：ブラウザ内（localStorage・自動保存）"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) {
      statusText += `（最終保存 ${lastSavedAt}）`
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${statusText}</span>
        </div>
        <div class="btn-row">
          ${
            fsSupported
              ? folderConnected
                ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
                : folderNeedsReconnect
                  ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>
                     <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ保存を設定</button>`
              : `<span class="form-hint">※フォルダ保存はChrome/Edge対応</span>`
          }
        </div>
      </div>
    `

    const connectBtn = document.getElementById("btn-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const reconnectBtn = document.getElementById("btn-reconnect-folder")
    if (reconnectBtn) reconnectBtn.addEventListener("click", reconnectFolder)
    const disconnectBtn = document.getElementById("btn-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)
  }

  // ---- データ管理タブ（共通） ----
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    const csvButtons = CSV_SETS.map(
      (set, i) =>
        `<button type="button" class="btn btn-accent btn-sm" data-csv-index="${i}">${escapeHtml(set.label)}（${set.rows().length}件）</button>`,
    ).join("")

    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）が使われます。
          </p>
          <div class="btn-row card-actions">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" id="data-save-now">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" id="data-disconnect-folder">連携を解除</button>` : ""}
            `
                : `<span class="form-hint">現在のブラウザはフォルダ保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">
            Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row card-actions">${csvButtons}</div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">${escapeHtml(JSON_DESCRIPTION)}</p>
          <div class="btn-row card-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card card-danger">
          <h2 class="card-title danger-title">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            サンプルデータ（各6件）を復元するか、全データを0件に初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row card-actions">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプルを復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>
    `

    const dConnect = document.getElementById("data-connect-folder")
    if (dConnect) dConnect.addEventListener("click", connectFolder)
    const dReconnect = document.getElementById("data-reconnect-folder")
    if (dReconnect) dReconnect.addEventListener("click", reconnectFolder)
    const dDisconnect = document.getElementById("data-disconnect-folder")
    if (dDisconnect) dDisconnect.addEventListener("click", disconnectFolder)
    const dSaveNow = document.getElementById("data-save-now")
    if (dSaveNow) {
      dSaveNow.addEventListener("click", async () => {
        await persistState()
        showToast("PCフォルダへ最新データを保存しました")
      })
    }

    panel.querySelectorAll("[data-csv-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const set = CSV_SETS[Number(btn.getAttribute("data-csv-index"))]
        downloadFile(
          `${FILE_PREFIX}-${set.key}-${stampNow()}.csv`,
          buildCsv(set.headers, set.rows()),
          "text/csv;charset=utf-8",
        )
        showToast(`${set.label}のCSVをダウンロードしました`)
      })
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(
        `${FILE_PREFIX}-backup-${stampNow()}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!isValidBackup(parsed)) {
          showToast("有効なバックアップJSONではありません。")
          e.target.value = ""
          return
        }
        if (!window.confirm("現在のデータをバックアップの内容で置き換えて復元しますか？")) {
          e.target.value = ""
          return
        }
        state = normalizeState(parsed)
        state.activeTab = "data"
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在のデータをサンプルデータ（各6件）で上書き復元しますか？")) return
      state = createDefaultState()
      state.activeTab = "data"
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録済みの全データを0件に初期化しますか？この操作は元に戻せません。")) {
        return
      }
      state = createDefaultState()
      clearAllData(state)
      state.activeTab = "data"
      persistState()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  // ---- タブ制御 ----
  const TAB_RENDERERS = {
    [TAB_IDS[0]]: () => TAB_FUNCS[0](),
    [TAB_IDS[1]]: () => TAB_FUNCS[1](),
    [TAB_IDS[2]]: () => TAB_FUNCS[2](),
    data: () => renderDataTab(),
  }

  function renderTab(tabName) {
    const fn = TAB_RENDERERS[tabName]
    if (fn) fn()
  }

  function applyTabVisibility() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  function switchTab(tabName) {
    if (!TAB_RENDERERS[tabName]) return
    state.activeTab = tabName
    applyTabVisibility()
    renderTab(tabName)
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    Object.keys(TAB_RENDERERS).forEach(renderTab)
    if (!TAB_RENDERERS[state.activeTab]) state.activeTab = TAB_IDS[0]
    applyTabVisibility()
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  renderAll()
  initFolderHandle()
})()
