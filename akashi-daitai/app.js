;(() => {
  "use strict"

  // AKASHI代替：勤怠・有給休暇管理ボード（ブラウザ内完結の体験版）
  const STD_DAY_MIN = 480 // 法定労働時間 1日8時間

  const CONFIG = {
    storageKey: "joseg_akashi_daitai_v1",
    fsDbName: "akashi-daitai-fs-db",
    saveFilename: "akashi-daitai-data.json",
    filePrefix: "akashi-daitai",
    csvDescription:
      "日次勤怠・有給休暇残・月次集計をExcelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。給与計算ソフトへ渡す前の突き合わせにお使いください。",
    jsonDescription: "従業員・勤怠・有給休暇の全データをJSON形式で保存・復元できます。",
    sampleDescription:
      "従業員8名・約2か月分の勤怠・有給休暇のサンプルデータを復元するか、全データを0件へ初期化します",
    validate: (p) =>
      p && Array.isArray(p.employees) && Array.isArray(p.attendance) && Array.isArray(p.leaves),
    csvList: [
      {
        id: "attendance",
        label: "日次勤怠CSV",
        build: () => ({
          headers: [
            "日付",
            "曜日",
            "従業員",
            "出勤",
            "退勤",
            "休憩(分)",
            "労働時間",
            "残業時間",
            "状態",
            "備考",
          ],
          rows: state.attendance
            .slice()
            .sort((a, b) => (a.date < b.date ? -1 : 1))
            .map((r) => {
              const c = calcDay(r)
              return [
                r.date,
                WEEKDAYS[weekdayOf(r.date)],
                empName(r.empId),
                r.start,
                r.end,
                r.breakMin,
                fmtHours(c.workMin),
                fmtHours(c.overMin),
                c.statusLabel,
                r.note,
              ]
            }),
        }),
      },
      {
        id: "leave-balance",
        label: "有給休暇残CSV",
        build: () => ({
          headers: [
            "従業員",
            "部署",
            "付与日",
            "付与日数",
            "繰越日数",
            "取得日数",
            "残日数",
            "年5日義務の状況",
          ],
          rows: state.employees.map((e) => {
            const b = calcLeave(e)
            return [
              e.name,
              e.dept,
              e.grantDate,
              e.grantDays,
              e.carryDays,
              b.taken,
              b.remain,
              b.dutyLabel,
            ]
          }),
        }),
      },
      {
        id: "monthly",
        label: "月次集計CSV",
        build: () => ({
          headers: [
            "対象月",
            "従業員",
            "出勤日数",
            "総労働時間",
            "残業時間",
            "打刻漏れ",
            "有給取得日数",
            "判定",
          ],
          rows: monthlySummary(state.month).map((m) => [
            state.month,
            m.emp.name,
            m.days,
            fmtHours(m.workMin),
            fmtHours(m.overMin),
            m.missing,
            m.leaveDays,
            m.level.label,
          ]),
        }),
      },
    ],
    tabs: [
      { id: "daily", render: renderDailyTab },
      { id: "leave", render: renderLeaveTab },
      { id: "monthly", render: renderMonthlyTab },
      { id: "data", render: renderDataTab },
    ],
  }

  const LEAVE_KIND = { full: "全休（1日）", half: "半休（0.5日）" }

  function empName(id) {
    const e = state.employees.find((x) => x.id === id)
    return e ? e.name : "（削除済み）"
  }

  // 日次勤怠の計算：退勤が空で過去日なら打刻漏れ、当日なら勤務中
  function calcDay(r) {
    const s = timeToMin(r.start)
    const e = timeToMin(r.end)
    const brk = Math.max(0, Number(r.breakMin) || 0)
    if (s == null || e == null) {
      const isToday = r.date === getTodayIso()
      const isFuture = r.date > getTodayIso()
      return {
        workMin: 0,
        overMin: 0,
        status: isToday || isFuture ? "working" : "missing",
        statusLabel: isToday || isFuture ? "勤務中" : "打刻漏れ",
      }
    }
    const end = e < s ? e + 1440 : e
    const workMin = Math.max(0, end - s - brk)
    return {
      workMin,
      overMin: Math.max(0, workMin - STD_DAY_MIN),
      status: "ok",
      statusLabel: "確定",
    }
  }

  function calcLeave(emp) {
    const start = emp.grantDate
    const end = addDaysIso(start, 365)
    const taken = state.leaves
      .filter((l) => l.empId === emp.id && l.date >= start && l.date < end)
      .reduce((s, l) => s + (l.kind === "half" ? 0.5 : 1), 0)
    const total = (Number(emp.grantDays) || 0) + (Number(emp.carryDays) || 0)
    const remain = Math.max(0, Math.round((total - taken) * 10) / 10)
    const daysLeft = Math.round((new Date(end) - new Date(getTodayIso())) / 86400000)
    const dutyApplies = (Number(emp.grantDays) || 0) >= 10
    let dutyLevel = "ok"
    let dutyLabel = "対象外（付与10日未満）"
    if (dutyApplies) {
      if (taken >= 5) {
        dutyLabel = "年5日取得済み"
      } else if (5 - taken >= 4) {
        dutyLevel = "danger"
        dutyLabel = `あと${Math.round((5 - taken) * 10) / 10}日取得が必要（期限まで${Math.max(0, daysLeft)}日）`
      } else {
        dutyLevel = "warn"
        dutyLabel = `あと${Math.round((5 - taken) * 10) / 10}日で年5日（期限まで${daysLeft}日）`
      }
    }
    return { taken, total, remain, daysLeft, dutyApplies, dutyLevel, dutyLabel }
  }

  function overtimeLevel(overMin) {
    const h = overMin / 60
    if (h > 80) return { key: "danger", label: "80時間超（要面談・是正）", bar: "danger" }
    if (h > 45) return { key: "danger", label: "45時間超（36協定要確認）", bar: "danger" }
    if (h >= 35)
      return {
        key: "warn",
        label: "注意（45時間まであと" + Math.max(0, Math.round((45 - h) * 10) / 10) + "h）",
        bar: "warning",
      }
    return { key: "ok", label: "通常範囲", bar: "success" }
  }

  function monthlySummary(month) {
    return state.employees.map((emp) => {
      const rows = state.attendance.filter((r) => r.empId === emp.id && r.date.startsWith(month))
      let workMin = 0
      let overMin = 0
      let missing = 0
      let days = 0
      rows.forEach((r) => {
        const c = calcDay(r)
        workMin += c.workMin
        overMin += c.overMin
        if (c.status === "missing") missing += 1
        if (c.status === "ok") days += 1
      })
      const leaveDays = state.leaves
        .filter((l) => l.empId === emp.id && l.date.startsWith(month))
        .reduce((s, l) => s + (l.kind === "half" ? 0.5 : 1), 0)
      return { emp, days, workMin, overMin, missing, leaveDays, level: overtimeLevel(overMin) }
    })
  }

  // ---------- サンプルデータ ----------
  function pseudo(seed) {
    const x = Math.sin(seed * 9301 + 49297) * 233280
    return x - Math.floor(x)
  }

  function createSampleEmployees() {
    const today = getTodayIso()
    const y = Number(today.slice(0, 4))
    const m = Number(today.slice(5, 7))
    const apr = m >= 4 ? `${y}-04-01` : `${y - 1}-04-01`
    const oct = m >= 10 ? `${y}-10-01` : `${y - 1}-10-01`
    const jan = m >= 1 ? `${y}-01-01` : `${y - 1}-01-01`
    return [
      {
        id: "em-1",
        name: "山田 太郎",
        dept: "営業部",
        grantDate: apr,
        grantDays: 14,
        carryDays: 6,
        avgOver: 40,
      },
      {
        id: "em-2",
        name: "佐藤 花子",
        dept: "営業部",
        grantDate: apr,
        grantDays: 12,
        carryDays: 4,
        avgOver: 15,
      },
      {
        id: "em-3",
        name: "鈴木 一郎",
        dept: "開発部",
        grantDate: apr,
        grantDays: 16,
        carryDays: 8,
        avgOver: 150,
      },
      {
        id: "em-4",
        name: "高橋 美咲",
        dept: "開発部",
        grantDate: apr,
        grantDays: 11,
        carryDays: 0,
        avgOver: 105,
      },
      {
        id: "em-5",
        name: "田中 健",
        dept: "管理部",
        grantDate: oct,
        grantDays: 10,
        carryDays: 0,
        avgOver: 5,
      },
      {
        id: "em-6",
        name: "伊藤 さくら",
        dept: "管理部",
        grantDate: apr,
        grantDays: 13,
        carryDays: 3,
        avgOver: 0,
      },
      {
        id: "em-7",
        name: "渡辺 大輔",
        dept: "製造部",
        grantDate: jan,
        grantDays: 12,
        carryDays: 5,
        avgOver: 70,
      },
      {
        id: "em-8",
        name: "中村 結衣",
        dept: "製造部",
        grantDate: apr,
        grantDays: 10,
        carryDays: 0,
        avgOver: 30,
      },
    ]
  }

  function createSampleAttendance(employees) {
    const rows = []
    const today = getTodayIso()
    const first = `${getMonthKey(-1)}-01`
    let cursor = first
    let n = 0
    let dayIdx = 0
    while (cursor <= today) {
      const wd = weekdayOf(cursor)
      if (wd !== 0 && wd !== 6) {
        dayIdx += 1
        employees.forEach((emp, i) => {
          n += 1
          const r1 = pseudo(n + i * 7)
          const r2 = pseudo(n * 3 + i)
          const startMin = 540 + (r1 > 0.85 ? Math.round(r1 * 20) : Math.round(r1 * 8) - 5)
          const over = emp.avgOver > 0 ? Math.round((emp.avgOver * (0.6 + r2 * 0.9)) / 5) * 5 : 0
          const endMin = startMin + 540 + over
          const fmt = (v) =>
            `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`
          const rec = {
            id: `at-${n}`,
            empId: emp.id,
            date: cursor,
            start: fmt(Math.max(0, startMin)),
            end: fmt(Math.min(1439, endMin)),
            breakMin: 60,
            note: "",
          }
          if (cursor === today) rec.end = ""
          if (((i === 3 && dayIdx === 7) || (i === 6 && dayIdx === 14)) && cursor < today) {
            rec.end = ""
            rec.note = "退勤の打刻忘れ（本人に確認中）"
          }
          rows.push(rec)
        })
      }
      cursor = addDaysIso(cursor, 1)
    }
    return rows
  }

  function createSampleLeaves(employees) {
    const today = getTodayIso()
    const plan = [
      ["em-1", [20, 21, 60, 110, 111, 150, 151], "full"],
      ["em-2", [35, 90, 95, 120, 121], "full"],
      ["em-3", [33], "half"],
      ["em-5", [12, 26], "full"],
      ["em-6", [14, 15, 16, 70, 71, 140], "full"],
      ["em-7", [18, 40, 41, 80, 81, 82], "full"],
      ["em-8", [8, 52], "half"],
    ]
    const out = []
    plan.forEach(([empId, offs, kind]) => {
      const emp = employees.find((e) => e.id === empId)
      offs.forEach((k, i) => {
        let d = addDaysIso(emp.grantDate, k)
        while (weekdayOf(d) === 0 || weekdayOf(d) === 6) d = addDaysIso(d, 1)
        if (d <= today) {
          out.push({
            id: `lv-${empId}-${i}`,
            empId,
            date: d,
            kind: i % 3 === 2 && kind === "full" ? "half" : kind,
            reason: i % 2 === 0 ? "私用" : "家族の用事",
          })
        }
      })
    })
    return out
  }

  function createDefaultState() {
    const employees = createSampleEmployees()
    return {
      activeTab: "daily",
      month: getMonthKey(-1),
      empFilter: "all",
      employees,
      attendance: createSampleAttendance(employees),
      leaves: createSampleLeaves(employees),
    }
  }

  function emptyState() {
    return {
      activeTab: "daily",
      month: getMonthKey(0),
      empFilter: "all",
      employees: [],
      attendance: [],
      leaves: [],
    }
  }

  // ---------- モーダル ----------
  function empSelectHtml(id, current) {
    return `<select id="${id}" class="form-select">${state.employees
      .map(
        (e) =>
          `<option value="${escapeHtml(e.id)}" ${e.id === current ? "selected" : ""}>${escapeHtml(e.name)}</option>`,
      )
      .join("")}</select>`
  }

  function openAttendanceModal(id) {
    if (state.employees.length === 0) {
      showToast("先に従業員を登録してください（有給休暇タブ）")
      return
    }
    const editing = id ? state.attendance.find((r) => r.id === id) : null
    const r = editing || {
      empId: state.employees[0].id,
      date: getTodayIso(),
      start: "09:00",
      end: "18:00",
      breakMin: 60,
      note: "",
    }
    openModal(
      editing ? "勤怠を修正する" : "勤怠を追加する",
      `<form id="att-form">
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="att-emp">従業員</label>${empSelectHtml("att-emp", r.empId)}</div>
          <div class="form-group"><label class="form-label" for="att-date">日付</label><input id="att-date" type="date" class="form-input" required value="${escapeHtml(r.date)}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="att-start">出勤</label><input id="att-start" type="time" class="form-input" value="${escapeHtml(r.start)}" /></div>
          <div class="form-group"><label class="form-label" for="att-end">退勤</label><input id="att-end" type="time" class="form-input" value="${escapeHtml(r.end)}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="att-break">休憩（分）</label><input id="att-break" type="number" min="0" step="5" class="form-input" value="${Number(r.breakMin) || 0}" /></div>
        <div class="form-group"><label class="form-label" for="att-note">備考（修正理由など）</label><input id="att-note" class="form-input" value="${escapeHtml(r.note)}" placeholder="例：電車遅延のため打刻修正" /></div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "追加する"}</button>
        </div>
      </form>`,
    )
    document.getElementById("att-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `at-${Date.now()}`,
        empId: document.getElementById("att-emp").value,
        date: document.getElementById("att-date").value,
        start: document.getElementById("att-start").value,
        end: document.getElementById("att-end").value,
        breakMin: Math.max(0, Number(document.getElementById("att-break").value) || 0),
        note: document.getElementById("att-note").value.trim(),
      }
      if (!payload.date) return
      if (editing)
        state.attendance = state.attendance.map((x) => (x.id === editing.id ? payload : x))
      else state.attendance.push(payload)
      state.month = payload.date.slice(0, 7)
      closeModal()
      commit(editing ? "勤怠を更新しました" : "勤怠を追加しました")
    })
  }

  function openLeaveModal() {
    if (state.employees.length === 0) {
      showToast("先に従業員を登録してください")
      return
    }
    openModal(
      "有給休暇の取得を登録",
      `<form id="lv-form">
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="lv-emp">従業員</label>${empSelectHtml("lv-emp", state.employees[0].id)}</div>
          <div class="form-group"><label class="form-label" for="lv-date">取得日</label><input id="lv-date" type="date" class="form-input" required value="${getTodayIso()}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="lv-kind">区分</label><select id="lv-kind" class="form-select">${optionsHtml(LEAVE_KIND, "full")}</select></div>
        <div class="form-group"><label class="form-label" for="lv-reason">理由（任意）</label><input id="lv-reason" class="form-input" placeholder="例：私用" /></div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          <button type="submit" class="btn btn-primary">登録する</button>
        </div>
      </form>`,
    )
    document.getElementById("lv-form").addEventListener("submit", (e) => {
      e.preventDefault()
      state.leaves.push({
        id: `lv-${Date.now()}`,
        empId: document.getElementById("lv-emp").value,
        date: document.getElementById("lv-date").value,
        kind: document.getElementById("lv-kind").value,
        reason: document.getElementById("lv-reason").value.trim(),
      })
      closeModal()
      commit("有給休暇の取得を登録しました")
    })
  }

  function openEmployeeModal(id) {
    const editing = id ? state.employees.find((x) => x.id === id) : null
    const e0 = editing || {
      name: "",
      dept: "",
      grantDate: `${getMonthKey(0).slice(0, 4)}-04-01`,
      grantDays: 10,
      carryDays: 0,
    }
    openModal(
      editing ? "従業員を編集" : "従業員を追加",
      `<form id="emp-form">
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="emp-name">氏名 *</label><input id="emp-name" class="form-input" required value="${escapeHtml(e0.name)}" /></div>
          <div class="form-group"><label class="form-label" for="emp-dept">部署</label><input id="emp-dept" class="form-input" value="${escapeHtml(e0.dept)}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="emp-grant-date">有給の付与日（基準日）</label><input id="emp-grant-date" type="date" class="form-input" value="${escapeHtml(e0.grantDate)}" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="emp-grant">付与日数</label><input id="emp-grant" type="number" min="0" max="40" step="1" class="form-input" value="${Number(e0.grantDays) || 0}" /></div>
          <div class="form-group"><label class="form-label" for="emp-carry">繰越日数</label><input id="emp-carry" type="number" min="0" max="40" step="0.5" class="form-input" value="${Number(e0.carryDays) || 0}" /></div>
        </div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "追加する"}</button>
        </div>
      </form>`,
    )
    document.getElementById("emp-form").addEventListener("submit", (ev) => {
      ev.preventDefault()
      const payload = {
        id: editing ? editing.id : `em-${Date.now()}`,
        name: document.getElementById("emp-name").value.trim(),
        dept: document.getElementById("emp-dept").value.trim(),
        grantDate: document.getElementById("emp-grant-date").value || e0.grantDate,
        grantDays: Math.max(0, Number(document.getElementById("emp-grant").value) || 0),
        carryDays: Math.max(0, Number(document.getElementById("emp-carry").value) || 0),
        avgOver: editing ? editing.avgOver : 0,
      }
      if (!payload.name) return
      if (editing) state.employees = state.employees.map((x) => (x.id === editing.id ? payload : x))
      else state.employees.push(payload)
      closeModal()
      commit(editing ? "従業員を更新しました" : "従業員を追加しました")
    })
  }

  // ---------- タブ1：日次勤怠 ----------
  function renderDailyTab() {
    const panel = document.getElementById("tab-daily")
    const month = state.month
    const filter = state.empFilter
    const rows = state.attendance
      .filter((r) => r.date.startsWith(month) && (filter === "all" || r.empId === filter))
      .sort((a, b) => (a.date === b.date ? (a.empId < b.empId ? -1 : 1) : a.date < b.date ? 1 : -1))
    let work = 0
    let over = 0
    let missing = 0
    let working = 0
    rows.forEach((r) => {
      const c = calcDay(r)
      work += c.workMin
      over += c.overMin
      if (c.status === "missing") missing += 1
      if (c.status === "working") working += 1
    })
    const shown = rows.slice(0, 40)
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">総労働時間</div><div class="kpi-value primary">${fmtHours(work)}</div><div class="kpi-sub">表示中 ${rows.length}件</div></div>
        <div class="kpi-card"><div class="kpi-label">総残業時間</div><div class="kpi-value ${over > 60 * 60 ? "danger" : "warning"}">${fmtHours(over)}</div><div class="kpi-sub">1日8時間超の合計</div></div>
        <div class="kpi-card"><div class="kpi-label">打刻漏れ</div><div class="kpi-value ${missing > 0 ? "danger" : "success"}">${missing}件</div><div class="kpi-sub">退勤が未入力の過去日</div></div>
        <div class="kpi-card"><div class="kpi-label">勤務中</div><div class="kpi-value">${working}件</div><div class="kpi-sub">本日の未退勤など</div></div>
      </div>
      ${missing > 0 ? `<div class="alert-box danger"><strong>打刻漏れ：</strong>${missing}件あります。本人に確認し、「修正」から出退勤を補正してください（修正理由は備考に残すと後で追えます）。</div>` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">日次勤怠一覧</h2>
            <p class="card-subtitle">出勤・退勤・休憩から労働時間と残業（8時間超）を自動計算します。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-att">＋ 勤怠を追加</button>
        </div>
        <div class="filter-bar">
          <select id="att-month" class="form-select">${monthOptionsHtml(month, 5)}</select>
          <select id="att-filter" class="form-select"><option value="all">全従業員</option>${state.employees
            .map(
              (e) =>
                `<option value="${escapeHtml(e.id)}" ${filter === e.id ? "selected" : ""}>${escapeHtml(e.name)}</option>`,
            )
            .join("")}</select>
        </div>
        ${
          shown.length === 0
            ? `<div class="empty-state"><h3>この条件の勤怠はありません</h3><p>月や従業員を変えるか、「勤怠を追加」から登録してください。</p></div>`
            : `<div class="record-list">${shown
                .map((r) => {
                  const c = calcDay(r)
                  const badge =
                    c.status === "missing"
                      ? "badge-danger"
                      : c.status === "working"
                        ? "badge-info"
                        : "badge-success"
                  return `<article class="record-item ${c.status === "missing" ? "alert-danger" : ""}">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-muted">${escapeHtml(r.date.slice(5))}（${WEEKDAYS[weekdayOf(r.date)]}）</span>
                        <h3 class="record-name">${escapeHtml(empName(r.empId))}</h3>
                        <span class="badge ${badge}">${c.statusLabel}</span>
                        ${c.overMin > 0 ? `<span class="badge badge-warning">残業 ${fmtHours(c.overMin)}</span>` : ""}
                      </div>
                      <div class="record-actions">
                        <button type="button" class="btn btn-sm" data-edit-att="${escapeHtml(r.id)}">修正</button>
                        <button type="button" class="btn btn-sm btn-danger" data-del-att="${escapeHtml(r.id)}">削除</button>
                      </div>
                    </div>
                    <div class="record-meta">
                      <span>出勤：<strong>${escapeHtml(r.start || "--:--")}</strong></span>
                      <span>退勤：<strong>${escapeHtml(r.end || "--:--")}</strong></span>
                      <span>休憩：<strong>${Number(r.breakMin) || 0}分</strong></span>
                      <span>労働：<strong>${fmtHours(c.workMin)}</strong></span>
                    </div>
                    ${r.note ? `<p class="record-notes">${escapeHtml(r.note)}</p>` : ""}
                  </article>`
                })
                .join(
                  "",
                )}</div>${rows.length > shown.length ? `<p class="form-hint" style="margin-top:10px;">新しい順に40件まで表示しています（残り${rows.length - shown.length}件は従業員・月で絞り込むと確認できます）。</p>` : ""}`
        }
      </div>`
    document
      .getElementById("btn-add-att")
      .addEventListener("click", () => openAttendanceModal(null))
    document.getElementById("att-month").addEventListener("change", (e) => {
      state.month = e.target.value
      persistState()
      renderDailyTab()
      renderMonthlyTab()
    })
    document.getElementById("att-filter").addEventListener("change", (e) => {
      state.empFilter = e.target.value
      persistState()
      renderDailyTab()
    })
    panel
      .querySelectorAll("[data-edit-att]")
      .forEach((b) =>
        b.addEventListener("click", () => openAttendanceModal(b.getAttribute("data-edit-att"))),
      )
    panel.querySelectorAll("[data-del-att]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.confirm("この勤怠を削除しますか？")) return
        state.attendance = state.attendance.filter((x) => x.id !== b.getAttribute("data-del-att"))
        commit("勤怠を削除しました")
      }),
    )
  }

  // ---------- タブ2：有給休暇 ----------
  function renderLeaveTab() {
    const panel = document.getElementById("tab-leave")
    const balances = state.employees.map((e) => ({ e, b: calcLeave(e) }))
    const alerts = balances.filter(
      (x) => x.b.dutyApplies && x.b.dutyLevel !== "ok" && x.b.taken < 5,
    )
    const totalTaken = balances.reduce((s, x) => s + x.b.taken, 0)
    const recent = state.leaves
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 8)
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">従業員数</div><div class="kpi-value primary">${state.employees.length}名</div><div class="kpi-sub">登録済み</div></div>
        <div class="kpi-card"><div class="kpi-label">今期の取得日数合計</div><div class="kpi-value">${totalTaken}日</div><div class="kpi-sub">付与日から1年間</div></div>
        <div class="kpi-card"><div class="kpi-label">年5日 未達の人</div><div class="kpi-value ${alerts.length ? "danger" : "success"}">${alerts.length}名</div><div class="kpi-sub">付与10日以上が対象</div></div>
        <div class="kpi-card"><div class="kpi-label">取得登録の件数</div><div class="kpi-value">${state.leaves.length}件</div><div class="kpi-sub">全期間</div></div>
      </div>
      ${alerts.length ? `<div class="alert-box warning"><strong>年5日の取得義務：</strong>${alerts.map((x) => escapeHtml(x.e.name)).join("、")} さんがまだ5日に届いていません。取得時季の指定など、期限前に対応してください。</div>` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">有給休暇の残日数</h2>
            <p class="card-subtitle">付与日数＋繰越日数から取得日数を引いて残日数を出し、年5日の取得義務の進み具合を表示します。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-add-leave">＋ 取得を登録</button>
            <button type="button" class="btn" id="btn-add-emp">＋ 従業員を追加</button>
          </div>
        </div>
        ${
          balances.length === 0
            ? `<div class="empty-state"><h3>従業員が登録されていません</h3><p>「従業員を追加」から登録してください。</p></div>`
            : `<div class="record-list">${balances
                .map(({ e, b }) => {
                  const pct = b.total > 0 ? Math.min(100, Math.round((b.taken / b.total) * 100)) : 0
                  const barClass =
                    b.dutyLevel === "danger"
                      ? "danger"
                      : b.dutyLevel === "warn"
                        ? "warning"
                        : "success"
                  return `<article class="record-item ${b.dutyLevel === "danger" ? "alert-danger" : b.dutyLevel === "warn" ? "alert-warning" : ""}">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-muted">${escapeHtml(e.dept || "-")}</span>
                        <h3 class="record-name">${escapeHtml(e.name)}</h3>
                        <span class="badge ${b.dutyLevel === "danger" ? "badge-danger" : b.dutyLevel === "warn" ? "badge-warning" : "badge-success"}">${escapeHtml(b.dutyLabel)}</span>
                      </div>
                      <div class="record-actions">
                        <button type="button" class="btn btn-sm" data-edit-emp="${escapeHtml(e.id)}">編集</button>
                        <button type="button" class="btn btn-sm btn-danger" data-del-emp="${escapeHtml(e.id)}">削除</button>
                      </div>
                    </div>
                    <div class="record-meta">
                      <span>付与日：<strong>${escapeHtml(e.grantDate)}</strong></span>
                      <span>付与：<strong>${Number(e.grantDays)}日</strong></span>
                      <span>繰越：<strong>${Number(e.carryDays)}日</strong></span>
                      <span>取得：<strong>${b.taken}日</strong></span>
                      <span>残り：<strong style="color:var(--primary)">${b.remain}日</strong></span>
                    </div>
                    <div class="bar-track" title="取得率 ${pct}%"><div class="bar-fill ${barClass}" style="width:${pct}%"></div></div>
                  </article>`
                })
                .join("")}</div>`
        }
      </div>
      <div class="card">
        <h2 class="card-title">最近の有給取得（新しい順）</h2>
        ${
          recent.length === 0
            ? `<p class="card-subtitle">まだ登録がありません。</p>`
            : `<div class="record-list">${recent
                .map(
                  (
                    l,
                  ) => `<article class="record-item"><div class="record-top"><div class="record-title-wrap">
                    <span class="badge badge-muted">${escapeHtml(l.date)}（${WEEKDAYS[weekdayOf(l.date)]}）</span>
                    <h3 class="record-name">${escapeHtml(empName(l.empId))}</h3>
                    <span class="badge ${l.kind === "half" ? "badge-info" : "badge-success"}">${LEAVE_KIND[l.kind] || l.kind}</span>
                    ${l.reason ? `<span class="record-notes" style="margin:0;">${escapeHtml(l.reason)}</span>` : ""}
                  </div><div class="record-actions"><button type="button" class="btn btn-sm btn-danger" data-del-leave="${escapeHtml(l.id)}">取消</button></div></div></article>`,
                )
                .join("")}</div>`
        }
      </div>`
    document.getElementById("btn-add-leave").addEventListener("click", openLeaveModal)
    document.getElementById("btn-add-emp").addEventListener("click", () => openEmployeeModal(null))
    panel
      .querySelectorAll("[data-edit-emp]")
      .forEach((b) =>
        b.addEventListener("click", () => openEmployeeModal(b.getAttribute("data-edit-emp"))),
      )
    panel.querySelectorAll("[data-del-emp]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-emp")
        if (!window.confirm(`${empName(id)} さんと、その勤怠・有給の記録を削除しますか？`)) return
        state.employees = state.employees.filter((x) => x.id !== id)
        state.attendance = state.attendance.filter((x) => x.empId !== id)
        state.leaves = state.leaves.filter((x) => x.empId !== id)
        if (state.empFilter === id) state.empFilter = "all"
        commit("従業員を削除しました")
      }),
    )
    panel.querySelectorAll("[data-del-leave]").forEach((b) =>
      b.addEventListener("click", () => {
        state.leaves = state.leaves.filter((x) => x.id !== b.getAttribute("data-del-leave"))
        commit("取得登録を取り消しました")
      }),
    )
  }

  // ---------- タブ3：月次集計・残業アラート ----------
  function renderMonthlyTab() {
    const panel = document.getElementById("tab-monthly")
    const rows = monthlySummary(state.month)
    const danger = rows.filter((r) => r.level.key === "danger")
    const warn = rows.filter((r) => r.level.key === "warn")
    const totalOver = rows.reduce((s, r) => s + r.overMin, 0)
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">対象月</div><div class="kpi-value primary" style="font-size:1.1rem;">${state.month.replace("-", "年")}月</div><div class="kpi-sub">従業員 ${rows.length}名</div></div>
        <div class="kpi-card"><div class="kpi-label">残業合計</div><div class="kpi-value">${fmtHours(totalOver)}</div><div class="kpi-sub">全員の合計</div></div>
        <div class="kpi-card"><div class="kpi-label">45時間超</div><div class="kpi-value ${danger.length ? "danger" : "success"}">${danger.length}名</div><div class="kpi-sub">36協定の原則上限</div></div>
        <div class="kpi-card"><div class="kpi-label">注意（35時間〜）</div><div class="kpi-value ${warn.length ? "warning" : "success"}">${warn.length}名</div><div class="kpi-sub">予兆の段階</div></div>
      </div>
      ${danger.length ? `<div class="alert-box danger"><strong>残業アラート：</strong>${danger.map((r) => escapeHtml(r.emp.name)).join("、")} さんが月45時間を超えています。特別条項の範囲内か、本人の健康状態も含めて早めに確認してください。</div>` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">従業員別の月次集計</h2>
            <p class="card-subtitle">日次勤怠から出勤日数・総労働・残業・打刻漏れ・有給取得を自動で集計します。</p>
          </div>
          <select id="mon-month" class="form-select" style="max-width:190px;">${monthOptionsHtml(state.month, 5)}</select>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>従業員</th><th class="text-right">出勤日数</th><th class="text-right">総労働</th><th class="text-right">残業</th><th class="text-right">打刻漏れ</th><th class="text-right">有給</th><th>判定</th></tr></thead>
            <tbody>
              ${rows
                .map(
                  (r) => `<tr>
                    <td><strong>${escapeHtml(r.emp.name)}</strong><br /><span class="form-hint">${escapeHtml(r.emp.dept || "")}</span></td>
                    <td class="text-right">${r.days}日</td>
                    <td class="text-right">${fmtHours(r.workMin)}</td>
                    <td class="text-right"><strong>${fmtHours(r.overMin)}</strong>
                      <div class="bar-track" style="margin-top:4px;min-width:70px;"><div class="bar-fill ${r.level.bar}" style="width:${Math.min(100, Math.round((r.overMin / 60 / 80) * 100))}%"></div></div></td>
                    <td class="text-right">${r.missing}件</td>
                    <td class="text-right">${r.leaveDays}日</td>
                    <td><span class="badge ${r.level.key === "danger" ? "badge-danger" : r.level.key === "warn" ? "badge-warning" : "badge-success"}">${escapeHtml(r.level.label)}</span></td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>
        <p class="form-hint" style="margin-top:10px;">※バーは80時間を100%とした目安です。時間外労働の上限（原則月45時間・年360時間、特別条項でも単月100時間未満など）は、自社の36協定の内容と社労士の確認を前提にしてください。</p>
      </div>`
    document.getElementById("mon-month").addEventListener("change", (e) => {
      state.month = e.target.value
      persistState()
      renderMonthlyTab()
      renderDailyTab()
    })
  }

  // ============================================================
  // 共通エンジン：ブラウザ内保存／PCフォルダ自動保存／CSV・JSON入出力／モーダル／タブ切替
  // ============================================================
  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  function loadState() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKey)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      if (!CONFIG.validate(parsed)) return createDefaultState()
      return mergeState(parsed)
    } catch {
      return createDefaultState()
    }
  }

  function mergeState(parsed) {
    const base = createDefaultState()
    return { ...base, ...parsed }
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(CONFIG.fsDbName, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains("handles")) db.createObjectStore("handles")
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function dbRun(mode, fn) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", mode)
      const req = fn(tx.objectStore("handles"))
      tx.oncomplete = () => resolve(req && req.result !== undefined ? req.result : undefined)
      tx.onerror = () => reject(tx.error)
    })
  }
  const saveHandleToDb = (h) => dbRun("readwrite", (s) => s.put(h, "directoryHandle"))
  const loadHandleFromDb = () => dbRun("readonly", (s) => s.get("directoryHandle"))
  const deleteHandleFromDb = () => dbRun("readwrite", (s) => s.delete("directoryHandle"))

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fileHandle = await dirHandle.getFileHandle(CONFIG.saveFilename, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(state))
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
          const fh = await dirHandle.getFileHandle(CONFIG.saveFilename)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (CONFIG.validate(parsed)) {
            state = mergeState(parsed)
            localStorage.setItem(CONFIG.storageKey, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // まだファイルが無い場合は何もしない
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

  function getTodayIso() {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  }

  function getMonthKey(offset) {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() + (offset || 0))
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
  }

  function addDaysIso(iso, n) {
    const [y, m, d] = iso.split("-").map(Number)
    const dt = new Date(y, m - 1, d + n)
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`
  }

  const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"]
  function weekdayOf(iso) {
    const [y, m, d] = iso.split("-").map(Number)
    return new Date(y, m - 1, d).getDay()
  }

  function timeToMin(t) {
    if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return null
    const [h, m] = t.split(":").map(Number)
    return h * 60 + m
  }

  function fmtHours(min) {
    const m = Math.max(0, Math.round(Number(min) || 0))
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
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

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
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
    let statusText = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${CONFIG.saveFilename}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`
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
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
              : `<span style="font-size:0.78rem;">※フォルダ自動保存はChrome/Edge対応</span>`
          }
        </div>
      </div>`
    const c = document.getElementById("btn-connect-folder")
    if (c) c.addEventListener("click", connectFolder)
    const r = document.getElementById("btn-reconnect-folder")
    if (r) r.addEventListener("click", reconnectFolder)
    const d = document.getElementById("btn-disconnect-folder")
    if (d) d.addEventListener("click", disconnectFolder)
  }

  // ---- モーダル ----
  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openModal(title, bodyHtml) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        ${bodyHtml}
      </div>`
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    const cancel = document.getElementById("modal-cancel-btn")
    if (cancel) cancel.addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    return root
  }

  function commit(message) {
    persistState()
    renderAll()
    if (message) showToast(message)
  }

  function optionsHtml(map, current) {
    return Object.keys(map)
      .map(
        (k) =>
          `<option value="${escapeHtml(k)}" ${k === current ? "selected" : ""}>${escapeHtml(map[k])}</option>`,
      )
      .join("")
  }

  function monthOptionsHtml(current, span) {
    const out = []
    for (let i = -(span || 5); i <= 2; i += 1) {
      const k = getMonthKey(i)
      out.push(
        `<option value="${k}" ${k === current ? "selected" : ""}>${k.replace("-", "年")}月</option>`,
      )
    }
    return out.join("")
  }

  const csvEsc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

  // ---- データ管理タブ ----
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${CONFIG.saveFilename}</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）が使われます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" id="data-save-now">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" id="data-disconnect-folder">連携を解除</button>` : ""}
            `
                : `<span class="form-hint">現在のブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">${CONFIG.csvDescription}</p>
          <div class="btn-row" style="margin-top:12px;">
            ${CONFIG.csvList
              .map(
                (c, i) =>
                  `<button type="button" class="btn ${i === 0 ? "btn-accent" : ""} btn-sm" data-csv="${c.id}">${escapeHtml(c.label)}</button>`,
              )
              .join("")}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">${CONFIG.jsonDescription}</p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">${CONFIG.sampleDescription}（実行前に確認ダイアログが表示されます）</p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプルデータを復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを初期化</button>
          </div>
        </div>
      </div>`

    const on = (id, fn) => {
      const el = document.getElementById(id)
      if (el) el.addEventListener("click", fn)
    }
    on("data-connect-folder", connectFolder)
    on("data-reconnect-folder", reconnectFolder)
    on("data-disconnect-folder", disconnectFolder)
    on("data-save-now", async () => {
      await persistState()
      showToast("PCフォルダへ最新データを保存しました")
    })

    const stamp = getTodayIso().replace(/-/g, "")
    panel.querySelectorAll("[data-csv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const def = CONFIG.csvList.find((c) => c.id === btn.getAttribute("data-csv"))
        if (!def) return
        const { headers, rows } = def.build()
        const csv = "﻿" + [headers, ...rows].map((r) => r.map(csvEsc).join(",")).join("\r\n")
        downloadFile(`${CONFIG.filePrefix}-${def.id}-${stamp}.csv`, csv, "text/csv;charset=utf-8")
        showToast(`${def.label}をダウンロードしました`)
      })
    })

    on("btn-export-json", () => {
      downloadFile(
        `${CONFIG.filePrefix}-backup-${stamp}.json`,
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
        if (!CONFIG.validate(parsed)) {
          showToast("有効なバックアップJSONではありません。")
        } else {
          state = mergeState(parsed)
          await persistState()
          renderAll()
          showToast("JSONからデータを復元しました")
        }
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    on("btn-restore-sample", () => {
      if (!window.confirm("現在のデータをサンプルデータで上書き復元しますか？")) return
      state = createDefaultState()
      commit("サンプルデータを復元しました")
    })

    on("btn-reset-all", () => {
      if (!window.confirm("登録済みの全データを初期化しますか？この操作は元に戻せません。")) return
      state = emptyState()
      commit("全データを初期化しました")
    })
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    syncTabs()
    const tab = CONFIG.tabs.find((t) => t.id === tabName)
    if (tab) tab.render()
    persistState()
  }

  function syncTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  function renderAll() {
    renderStorageBar()
    CONFIG.tabs.forEach((t) => t.render())
    syncTabs()
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  renderAll()
  initFolderHandle()
})()
