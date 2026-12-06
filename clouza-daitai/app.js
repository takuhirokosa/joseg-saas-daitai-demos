;(() => {
  "use strict"

  // CLOUZA代替：打刻・シフト・従量課金コスト試算ボード（ブラウザ内完結の体験版）
  const SHIFT_CODES = {
    none: { label: "－", hint: "未設定", hours: 0, off: true, cls: "" },
    off: { label: "休", hint: "休み", hours: 0, off: true, cls: "badge-muted" },
    early: { label: "早番", hint: "7:00-16:00", hours: 8, off: false, cls: "badge-info" },
    day: { label: "日勤", hint: "9:00-18:00", hours: 8, off: false, cls: "badge-success" },
    late: { label: "遅番", hint: "12:00-21:00", hours: 8, off: false, cls: "badge-warning" },
    night: { label: "夜勤", hint: "22:00-翌7:00", hours: 8, off: false, cls: "badge-danger" },
  }
  const SHIFT_ORDER = ["none", "day", "early", "late", "night", "off"]
  const PLACES = {
    office: "事務所・店舗",
    site: "現場・訪問先",
    remote: "在宅",
    direct: "直行直帰",
  }

  const CONFIG = {
    storageKey: "joseg_clouza_daitai_v1",
    fsDbName: "clouza-daitai-fs-db",
    saveFilename: "clouza-daitai-data.json",
    filePrefix: "clouza-daitai",
    csvDescription:
      "出勤簿・1週間のシフト表・コスト試算の結果を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。",
    jsonDescription:
      "従業員・打刻・シフト・コスト試算の入力値をまとめてJSON形式で保存・復元できます。",
    sampleDescription:
      "従業員6名・約10日分の打刻・3週間分のシフト・コスト試算の初期値のサンプルを復元するか、全データを0件へ初期化します",
    validate: (p) =>
      p &&
      Array.isArray(p.employees) &&
      Array.isArray(p.punches) &&
      p.shifts &&
      typeof p.shifts === "object",
    csvList: [
      {
        id: "timecard",
        label: "出勤簿CSV",
        build: () => ({
          headers: ["日付", "曜日", "従業員", "出勤", "退勤", "打刻場所", "実働時間", "備考"],
          rows: state.punches
            .slice()
            .sort((a, b) => (a.date < b.date ? -1 : 1))
            .map((p) => [
              p.date,
              WEEKDAYS[weekdayOf(p.date)],
              empName(p.empId),
              p.inTime,
              p.outTime,
              PLACES[p.place] || p.place,
              fmtHours(punchMinutes(p)),
              p.note,
            ]),
        }),
      },
      {
        id: "shift",
        label: "週間シフトCSV",
        build: () => {
          const days = weekDays(state.weekStart)
          return {
            headers: [
              "従業員",
              ...days.map((d) => `${d.slice(5)}(${WEEKDAYS[weekdayOf(d)]})`),
              "出勤日数",
              "休日数",
            ],
            rows: state.employees.map((e) => {
              const codes = days.map((d) => shiftOf(e.id, d))
              return [
                e.name,
                ...codes.map((c) => SHIFT_CODES[c].label),
                codes.filter((c) => !SHIFT_CODES[c].off).length,
                codes.filter((c) => c === "off").length,
              ]
            }),
          }
        },
      },
      {
        id: "cost",
        label: "コスト試算CSV",
        build: () => {
          const r = calcCost(state.cost)
          return {
            headers: [
              "シナリオ",
              "月額(円)",
              "初期費用(円)",
              `${state.cost.years}年総額(円)`,
              "メモ",
            ],
            rows: r.scenarios.map((s) => [s.name, s.monthly, s.initial, s.total, s.memo]),
          }
        },
      },
    ],
    tabs: [
      { id: "punch", render: renderPunchTab },
      { id: "shift", render: renderShiftTab },
      { id: "cost", render: renderCostTab },
      { id: "data", render: renderDataTab },
    ],
  }

  function empName(id) {
    const e = state.employees.find((x) => x.id === id)
    return e ? e.name : "（削除済み）"
  }

  function mondayOf(iso) {
    const wd = weekdayOf(iso)
    return addDaysIso(iso, -((wd + 6) % 7))
  }

  function weekDays(start) {
    return [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysIso(start, i))
  }

  function shiftOf(empId, date) {
    return state.shifts[`${empId}|${date}`] || "none"
  }

  function punchMinutes(p) {
    const s = timeToMin(p.inTime)
    const e = timeToMin(p.outTime)
    if (s == null || e == null) return 0
    const end = e < s ? e + 1440 : e
    return Math.max(0, end - s - (end - s > 360 ? 60 : 0))
  }

  // コスト試算：従量課金・現行SaaS・AI自作・制作依頼を同じ年数で並べる
  function calcCost(c) {
    const years = Math.max(1, Number(c.years) || 1)
    const months = years * 12
    const heads = Math.max(0, Number(c.headcount) || 0)
    const per = Math.max(0, Number(c.unitYen) || 0) + Math.max(0, Number(c.optionYen) || 0)
    const usage = {
      name: "従量課金SaaS（CLOUZA型）",
      monthly: per * heads,
      initial: Math.max(0, Number(c.initialYen) || 0),
      memo: `${heads}名 × 月${per}円`,
    }
    const current = {
      name: "いま契約中の勤怠SaaS",
      monthly: Math.max(0, Number(c.currentYen) || 0),
      initial: 0,
      memo: "現行の月額（入力値）",
    }
    const diy = {
      name: "AI自作（自分で保守）",
      monthly: Math.round((Number(c.diyHours) || 0) * (Number(c.hourlyYen) || 0)),
      initial: 0,
      memo: `保守${Number(c.diyHours) || 0}時間/月 × 時給換算${Number(c.hourlyYen) || 0}円`,
    }
    const order = {
      name: "ジョセGに制作依頼（本番化）",
      monthly: Math.max(0, Number(c.maintYen) || 0),
      initial: Math.max(0, Number(c.buildYen) || 0),
      memo: "制作費＋月額保守（目安）",
    }
    const scenarios = [usage, current, diy, order].map((s) => ({
      ...s,
      total: s.initial + s.monthly * months,
    }))
    const diffMonthly = usage.monthly - order.monthly
    const paybackMonths =
      diffMonthly > 0 ? Math.ceil((order.initial - usage.initial) / diffMonthly) : null
    const cheapest = scenarios.reduce((a, b) => (b.total < a.total ? b : a))
    return { scenarios, paybackMonths, cheapest, years, months, heads, per }
  }

  // ---------- サンプル ----------
  function createSampleEmployees() {
    return [
      {
        id: "em-1",
        name: "山本 店長",
        role: "店長",
        pattern: ["day", "day", "day", "day", "day", "off", "off"],
      },
      {
        id: "em-2",
        name: "佐々木 優",
        role: "社員",
        pattern: ["early", "early", "off", "early", "early", "day", "off"],
      },
      {
        id: "em-3",
        name: "小林 愛",
        role: "社員",
        pattern: ["late", "late", "late", "off", "late", "late", "off"],
      },
      {
        id: "em-4",
        name: "加藤 翔",
        role: "パート",
        pattern: ["off", "day", "day", "day", "off", "day", "day"],
      },
      {
        id: "em-5",
        name: "吉田 彩",
        role: "パート",
        pattern: ["day", "off", "late", "late", "day", "off", "late"],
      },
      {
        id: "em-6",
        name: "松本 隆",
        role: "夜勤",
        pattern: ["night", "night", "off", "off", "night", "night", "off"],
      },
    ]
  }

  function patternCode(emp, iso) {
    return emp.pattern[(weekdayOf(iso) + 6) % 7]
  }

  function createSampleShifts(employees) {
    const out = {}
    const start = addDaysIso(mondayOf(getTodayIso()), -7)
    for (let i = 0; i < 21; i += 1) {
      const d = addDaysIso(start, i)
      employees.forEach((e) => {
        out[`${e.id}|${d}`] = patternCode(e, d)
      })
    }
    // 今週の水曜は人手が薄くなる日をあえて作る（アラートの見本）
    const thisMon = mondayOf(getTodayIso())
    const wed = addDaysIso(thisMon, 2)
    out[`em-4|${wed}`] = "off"
    out[`em-5|${wed}`] = "off"
    return out
  }

  function createSamplePunches(employees) {
    const out = []
    const today = getTodayIso()
    let n = 0
    for (let k = 10; k >= 0; k -= 1) {
      const d = addDaysIso(today, -k)
      employees.forEach((e, i) => {
        const code = patternCode(e, d)
        const sc = SHIFT_CODES[code]
        if (!sc || sc.off) return
        n += 1
        const base = { early: 420, day: 540, late: 720, night: 1320 }[code]
        const jitter = ((n * 7 + i * 3) % 11) - 3
        const fmt = (v) =>
          `${String(Math.floor((v % 1440) / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`
        const rec = {
          id: `pn-${n}`,
          empId: e.id,
          date: d,
          inTime: fmt(base + jitter),
          outTime: fmt(base + 540 + ((n * 5) % 25)),
          place: i === 3 && k % 3 === 0 ? "site" : i === 4 && k % 4 === 0 ? "remote" : "office",
          note: "",
        }
        if (k === 0) rec.outTime = i < 3 ? "" : rec.outTime
        if (k === 0 && i >= 3) return
        out.push(rec)
      })
    }
    return out
  }

  function createDefaultState() {
    const employees = createSampleEmployees()
    return {
      activeTab: "punch",
      weekStart: mondayOf(getTodayIso()),
      minStaff: 3,
      employees,
      punches: createSamplePunches(employees),
      shifts: createSampleShifts(employees),
      cost: {
        headcount: 30,
        unitYen: 200,
        optionYen: 0,
        initialYen: 0,
        currentYen: 12000,
        years: 3,
        diyHours: 2,
        hourlyYen: 3000,
        buildYen: 297000,
        maintYen: 11000,
      },
    }
  }

  function emptyState() {
    return {
      activeTab: "punch",
      weekStart: mondayOf(getTodayIso()),
      minStaff: 3,
      employees: [],
      punches: [],
      shifts: {},
      cost: createDefaultState().cost,
    }
  }

  // ---------- タブ1：打刻・出勤簿 ----------
  function todayPunchOf(empId) {
    const today = getTodayIso()
    return state.punches.find((p) => p.empId === empId && p.date === today)
  }

  function renderPunchTab() {
    const panel = document.getElementById("tab-punch")
    const today = getTodayIso()
    const working = state.employees.filter((e) => {
      const p = todayPunchOf(e.id)
      return p && p.inTime && !p.outTime
    }).length
    const done = state.employees.filter((e) => {
      const p = todayPunchOf(e.id)
      return p && p.inTime && p.outTime
    }).length
    const scheduled = state.employees.filter((e) => !SHIFT_CODES[shiftOf(e.id, today)].off).length
    const notYet = state.employees.filter(
      (e) => !SHIFT_CODES[shiftOf(e.id, today)].off && !todayPunchOf(e.id),
    ).length
    const history = state.punches
      .slice()
      .sort((a, b) =>
        a.date === b.date ? (a.inTime < b.inTime ? 1 : -1) : a.date < b.date ? 1 : -1,
      )
      .slice(0, 30)
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">いま出勤中</div><div class="kpi-value primary">${working}名</div><div class="kpi-sub">本日 ${today.slice(5)}（${WEEKDAYS[weekdayOf(today)]}）</div></div>
        <div class="kpi-card"><div class="kpi-label">退勤済み</div><div class="kpi-value success">${done}名</div><div class="kpi-sub">本日の打刻完了</div></div>
        <div class="kpi-card"><div class="kpi-label">シフト出勤予定</div><div class="kpi-value">${scheduled}名</div><div class="kpi-sub">シフト表から集計</div></div>
        <div class="kpi-card"><div class="kpi-label">未打刻（出勤予定）</div><div class="kpi-value ${notYet > 0 ? "warning" : "success"}">${notYet}名</div><div class="kpi-sub">シフトありで打刻なし</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">本日の打刻</h2>
            <p class="card-subtitle">PC・スマホをタイムレコーダー代わりにするイメージの体験用です。ボタンを押した時刻がそのまま記録されます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-punch">＋ 打刻を手入力で追加</button>
        </div>
        ${
          state.employees.length === 0
            ? `<div class="empty-state"><h3>従業員が登録されていません</h3><p>「シフト表」タブから従業員を追加してください。</p></div>`
            : `<div class="record-list">${state.employees
                .map((e) => {
                  const p = todayPunchOf(e.id)
                  const code = shiftOf(e.id, today)
                  const stBadge = !p
                    ? `<span class="badge badge-muted">未出勤</span>`
                    : p.outTime
                      ? `<span class="badge badge-success">退勤済 ${escapeHtml(p.outTime)}</span>`
                      : `<span class="badge badge-info">出勤中 ${escapeHtml(p.inTime)}〜</span>`
                  return `<article class="record-item">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-muted">${escapeHtml(e.role || "-")}</span>
                        <h3 class="record-name">${escapeHtml(e.name)}</h3>
                        ${stBadge}
                        <span class="badge ${SHIFT_CODES[code].cls || "badge-muted"}">本日：${SHIFT_CODES[code].label}</span>
                      </div>
                      <div class="record-actions">
                        <select class="form-select" data-place-for="${escapeHtml(e.id)}" style="padding:5px 8px;font-size:0.8rem;max-width:140px;">${optionsHtml(PLACES, (p && p.place) || "office")}</select>
                        <button type="button" class="btn btn-sm btn-success" data-punch-in="${escapeHtml(e.id)}" ${p ? "disabled" : ""}>出勤</button>
                        <button type="button" class="btn btn-sm btn-accent" data-punch-out="${escapeHtml(e.id)}" ${!p || p.outTime ? "disabled" : ""}>退勤</button>
                      </div>
                    </div>
                  </article>`
                })
                .join("")}</div>`
        }
      </div>
      <div class="card">
        <h2 class="card-title">出勤簿（新しい順・30件）</h2>
        ${
          history.length === 0
            ? `<p class="card-subtitle">まだ打刻がありません。</p>`
            : `<div class="table-scroll"><table class="data-table"><thead><tr><th>日付</th><th>従業員</th><th>出勤</th><th>退勤</th><th>場所</th><th class="text-right">実働</th><th></th></tr></thead><tbody>${history
                .map(
                  (p) => `<tr>
                    <td>${escapeHtml(p.date.slice(5))}（${WEEKDAYS[weekdayOf(p.date)]}）</td>
                    <td><strong>${escapeHtml(empName(p.empId))}</strong></td>
                    <td>${escapeHtml(p.inTime || "--:--")}</td>
                    <td>${p.outTime ? escapeHtml(p.outTime) : '<span class="badge badge-info">勤務中</span>'}</td>
                    <td>${escapeHtml(PLACES[p.place] || p.place)}</td>
                    <td class="text-right">${fmtHours(punchMinutes(p))}</td>
                    <td class="text-right"><button type="button" class="btn btn-sm" data-edit-punch="${escapeHtml(p.id)}">修正</button> <button type="button" class="btn btn-sm btn-danger" data-del-punch="${escapeHtml(p.id)}">削除</button></td>
                  </tr>`,
                )
                .join("")}</tbody></table></div>`
        }
      </div>`

    const nowHm = () => {
      const d = new Date()
      return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
    }
    const placeOf = (id) => {
      const el = panel.querySelector(`[data-place-for="${id}"]`)
      return el ? el.value : "office"
    }
    panel.querySelectorAll("[data-punch-in]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-punch-in")
        state.punches.push({
          id: `pn-${Date.now()}`,
          empId: id,
          date: getTodayIso(),
          inTime: nowHm(),
          outTime: "",
          place: placeOf(id),
          note: "",
        })
        commit(`${empName(id)} さんの出勤を記録しました`)
      }),
    )
    panel.querySelectorAll("[data-punch-out]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-punch-out")
        const p = todayPunchOf(id)
        if (!p) return
        p.outTime = nowHm()
        commit(`${empName(id)} さんの退勤を記録しました`)
      }),
    )
    document.getElementById("btn-add-punch").addEventListener("click", () => openPunchModal(null))
    panel
      .querySelectorAll("[data-edit-punch]")
      .forEach((b) =>
        b.addEventListener("click", () => openPunchModal(b.getAttribute("data-edit-punch"))),
      )
    panel.querySelectorAll("[data-del-punch]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.confirm("この打刻を削除しますか？")) return
        state.punches = state.punches.filter((x) => x.id !== b.getAttribute("data-del-punch"))
        commit("打刻を削除しました")
      }),
    )
  }

  function openPunchModal(id) {
    if (state.employees.length === 0) {
      showToast("先に従業員を登録してください（シフト表タブ）")
      return
    }
    const editing = id ? state.punches.find((x) => x.id === id) : null
    const p = editing || {
      empId: state.employees[0].id,
      date: getTodayIso(),
      inTime: "09:00",
      outTime: "18:00",
      place: "office",
      note: "",
    }
    openModal(
      editing ? "打刻を修正する" : "打刻を手入力で追加",
      `<form id="pn-form">
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="pn-emp">従業員</label><select id="pn-emp" class="form-select">${state.employees
            .map(
              (e) =>
                `<option value="${escapeHtml(e.id)}" ${e.id === p.empId ? "selected" : ""}>${escapeHtml(e.name)}</option>`,
            )
            .join("")}</select></div>
          <div class="form-group"><label class="form-label" for="pn-date">日付</label><input id="pn-date" type="date" class="form-input" required value="${escapeHtml(p.date)}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="pn-in">出勤</label><input id="pn-in" type="time" class="form-input" value="${escapeHtml(p.inTime)}" /></div>
          <div class="form-group"><label class="form-label" for="pn-out">退勤</label><input id="pn-out" type="time" class="form-input" value="${escapeHtml(p.outTime)}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="pn-place">打刻場所</label><select id="pn-place" class="form-select">${optionsHtml(PLACES, p.place)}</select></div>
        <div class="form-group"><label class="form-label" for="pn-note">備考</label><input id="pn-note" class="form-input" value="${escapeHtml(p.note)}" placeholder="例：打刻忘れのため修正" /></div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "追加する"}</button>
        </div>
      </form>`,
    )
    document.getElementById("pn-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `pn-${Date.now()}`,
        empId: document.getElementById("pn-emp").value,
        date: document.getElementById("pn-date").value,
        inTime: document.getElementById("pn-in").value,
        outTime: document.getElementById("pn-out").value,
        place: document.getElementById("pn-place").value,
        note: document.getElementById("pn-note").value.trim(),
      }
      if (!payload.date) return
      if (editing) state.punches = state.punches.map((x) => (x.id === editing.id ? payload : x))
      else state.punches.push(payload)
      closeModal()
      commit(editing ? "打刻を更新しました" : "打刻を追加しました")
    })
  }

  // ---------- タブ2：シフト表 ----------
  function renderShiftTab() {
    const panel = document.getElementById("tab-shift")
    const days = weekDays(state.weekStart)
    const counts = days.map(
      (d) => state.employees.filter((e) => !SHIFT_CODES[shiftOf(e.id, d)].off).length,
    )
    const thin = days.filter((d, i) => counts[i] < state.minStaff)
    const noRest = state.employees.filter((e) => !days.some((d) => shiftOf(e.id, d) === "off"))
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">表示中の週</div><div class="kpi-value primary" style="font-size:1.05rem;">${days[0].slice(5)}〜${days[6].slice(5)}</div><div class="kpi-sub">月曜はじまり</div></div>
        <div class="kpi-card"><div class="kpi-label">必要人数に足りない日</div><div class="kpi-value ${thin.length ? "danger" : "success"}">${thin.length}日</div><div class="kpi-sub">最低 ${state.minStaff}名が目安</div></div>
        <div class="kpi-card"><div class="kpi-label">休みが1日もない人</div><div class="kpi-value ${noRest.length ? "warning" : "success"}">${noRest.length}名</div><div class="kpi-sub">週1日の休日を確認</div></div>
        <div class="kpi-card"><div class="kpi-label">従業員数</div><div class="kpi-value">${state.employees.length}名</div><div class="kpi-sub">登録済み</div></div>
      </div>
      ${thin.length ? `<div class="alert-box danger"><strong>人員不足：</strong>${thin.map((d) => `${d.slice(5)}（${WEEKDAYS[weekdayOf(d)]}）`).join("、")} は出勤が${state.minStaff}名に届いていません。シフトの組み直しを検討してください。</div>` : ""}
      ${noRest.length ? `<div class="alert-box warning"><strong>休日の確認：</strong>${noRest.map((e) => escapeHtml(e.name)).join("、")} さんはこの週に「休」がありません。</div>` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">1週間のシフト表</h2>
            <p class="card-subtitle">セルをタップすると 未設定 → 日勤 → 早番 → 遅番 → 夜勤 → 休 の順に切り替わります。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" id="shift-prev">← 前の週</button>
            <button type="button" class="btn btn-sm" id="shift-this">今週</button>
            <button type="button" class="btn btn-sm" id="shift-next">次の週 →</button>
            <button type="button" class="btn btn-sm btn-primary" id="btn-add-emp">＋ 従業員を追加</button>
          </div>
        </div>
        <div class="filter-bar">
          <label class="form-label" for="min-staff" style="margin:0;">必要な最低人数</label>
          <input id="min-staff" type="number" min="0" max="50" class="form-input" style="max-width:90px;flex:0 0 90px;" value="${state.minStaff}" />
        </div>
        ${
          state.employees.length === 0
            ? `<div class="empty-state"><h3>従業員が登録されていません</h3><p>「従業員を追加」から登録してください。</p></div>`
            : `<div class="table-scroll"><table class="data-table" style="min-width:600px;">
          <thead><tr><th>従業員</th>${days.map((d) => `<th style="text-align:center;${weekdayOf(d) === 0 ? "color:var(--danger);" : weekdayOf(d) === 6 ? "color:var(--primary);" : ""}">${d.slice(8)}<br />${WEEKDAYS[weekdayOf(d)]}</th>`).join("")}<th class="text-right">出勤</th><th></th></tr></thead>
          <tbody>
            ${state.employees
              .map((e) => {
                const codes = days.map((d) => shiftOf(e.id, d))
                return `<tr>
                  <td><strong>${escapeHtml(e.name)}</strong><br /><span class="form-hint">${escapeHtml(e.role || "")}</span></td>
                  ${days
                    .map(
                      (d, i) =>
                        `<td style="text-align:center;padding:4px;"><button type="button" class="btn btn-sm ${SHIFT_CODES[codes[i]].cls === "badge-warning" ? "btn-warning" : SHIFT_CODES[codes[i]].cls === "badge-success" ? "btn-success" : SHIFT_CODES[codes[i]].cls === "badge-danger" ? "btn-danger" : ""}" style="min-width:46px;padding:5px 4px;" title="${SHIFT_CODES[codes[i]].hint}" data-shift-cell="${escapeHtml(e.id)}|${d}">${SHIFT_CODES[codes[i]].label}</button></td>`,
                    )
                    .join("")}
                  <td class="text-right">${codes.filter((c) => !SHIFT_CODES[c].off).length}日</td>
                  <td class="text-right"><button type="button" class="btn btn-sm btn-danger" data-del-emp="${escapeHtml(e.id)}">削除</button></td>
                </tr>`
              })
              .join("")}
            <tr style="background:var(--surface-muted);"><td><strong>出勤人数</strong></td>${counts.map((c) => `<td style="text-align:center;font-weight:700;color:${c < state.minStaff ? "var(--danger)" : "var(--success)"};">${c}名</td>`).join("")}<td></td><td></td></tr>
          </tbody></table></div>
          <p class="form-hint" style="margin-top:10px;">凡例：日勤 9:00-18:00／早番 7:00-16:00／遅番 12:00-21:00／夜勤 22:00-翌7:00。時間帯は体験用の固定値です（自社仕様へ改造できます）。</p>`
        }
      </div>`

    document.getElementById("shift-prev").addEventListener("click", () => {
      state.weekStart = addDaysIso(state.weekStart, -7)
      commit()
    })
    document.getElementById("shift-next").addEventListener("click", () => {
      state.weekStart = addDaysIso(state.weekStart, 7)
      commit()
    })
    document.getElementById("shift-this").addEventListener("click", () => {
      state.weekStart = mondayOf(getTodayIso())
      commit()
    })
    document.getElementById("min-staff").addEventListener("change", (e) => {
      state.minStaff = Math.max(0, Number(e.target.value) || 0)
      commit()
    })
    document.getElementById("btn-add-emp").addEventListener("click", openEmployeeModal)
    panel.querySelectorAll("[data-shift-cell]").forEach((b) =>
      b.addEventListener("click", () => {
        const key = b.getAttribute("data-shift-cell")
        const cur = state.shifts[key] || "none"
        const next = SHIFT_ORDER[(SHIFT_ORDER.indexOf(cur) + 1) % SHIFT_ORDER.length]
        state.shifts[key] = next
        commit()
      }),
    )
    panel.querySelectorAll("[data-del-emp]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-emp")
        if (!window.confirm(`${empName(id)} さんと、その打刻・シフトを削除しますか？`)) return
        state.employees = state.employees.filter((x) => x.id !== id)
        state.punches = state.punches.filter((x) => x.empId !== id)
        Object.keys(state.shifts).forEach((k) => {
          if (k.startsWith(`${id}|`)) delete state.shifts[k]
        })
        commit("従業員を削除しました")
      }),
    )
  }

  function openEmployeeModal() {
    openModal(
      "従業員を追加",
      `<form id="emp-form">
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="emp-name">氏名 *</label><input id="emp-name" class="form-input" required /></div>
          <div class="form-group"><label class="form-label" for="emp-role">区分</label><input id="emp-role" class="form-input" placeholder="例：パート" /></div>
        </div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          <button type="submit" class="btn btn-primary">追加する</button>
        </div>
      </form>`,
    )
    document.getElementById("emp-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("emp-name").value.trim()
      if (!name) return
      state.employees.push({
        id: `em-${Date.now()}`,
        name,
        role: document.getElementById("emp-role").value.trim(),
        pattern: ["day", "day", "day", "day", "day", "off", "off"],
      })
      closeModal()
      commit("従業員を追加しました")
    })
  }

  // ---------- タブ3：従量課金コスト試算 ----------
  function renderCostTab() {
    const panel = document.getElementById("tab-cost")
    const c = state.cost
    const r = calcCost(c)
    const usage = r.scenarios[0]
    const order = r.scenarios[3]
    const maxTotal = Math.max(...r.scenarios.map((s) => s.total), 1)
    let verdict
    if (r.paybackMonths == null) {
      verdict = `<div class="alert-box warning"><strong>試算の結論：</strong>この人数・単価では、従量課金（月${formatYen(usage.monthly)}）のほうが制作依頼後の月額保守（${formatYen(order.monthly)}）より安く、<strong>コストだけを理由に置き換える意味は薄い</strong>という結果です。置き換えるなら「独自のシフトルール」「他システムとの連携」など、費用以外の理由があるかを先に確認してください。</div>`
    } else {
      verdict = `<div class="alert-box info"><strong>試算の結論：</strong>従量課金との月額差は ${formatYen(usage.monthly - order.monthly)}。制作費の差額を回収するまで<strong>約${r.paybackMonths}か月</strong>（${r.paybackMonths <= r.months ? "検討期間内に回収できる見込み" : "検討期間内には回収できない見込み"}）です。</div>`
    }
    const field = (id, label, val, step, hint) =>
      `<div class="form-group"><label class="form-label" for="${id}">${label}</label><input id="${id}" type="number" min="0" step="${step}" class="form-input" value="${Number(val) || 0}" />${hint ? `<span class="form-hint">${hint}</span>` : ""}</div>`
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">従量課金の月額</div><div class="kpi-value primary">${formatYen(usage.monthly)}</div><div class="kpi-sub">${r.heads}名 × 月${r.per}円</div></div>
        <div class="kpi-card"><div class="kpi-label">${r.years}年総額が最も安い</div><div class="kpi-value success" style="font-size:1rem;">${escapeHtml(r.cheapest.name)}</div><div class="kpi-sub">${formatYen(r.cheapest.total)}</div></div>
        <div class="kpi-card"><div class="kpi-label">従量課金の${r.years}年総額</div><div class="kpi-value">${formatYen(usage.total)}</div><div class="kpi-sub">初期費用 ${formatYen(usage.initial)}</div></div>
        <div class="kpi-card"><div class="kpi-label">制作依頼の回収目安</div><div class="kpi-value ${r.paybackMonths == null ? "warning" : "primary"}">${r.paybackMonths == null ? "回収なし" : `${r.paybackMonths}か月`}</div><div class="kpi-sub">従量課金との差額ベース</div></div>
      </div>
      ${verdict}
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">試算の条件</h2>
          <p class="card-subtitle">単価や条件は自由に書き換えられます。CLOUZAの公開情報にある「1ユーザー月額200円〜」は目安で、実際の料金は必ず公式で確認してください。</p>
          ${field("cs-heads", "利用人数（名）", c.headcount, 1, "")}
          ${field("cs-unit", "1人あたり月額（円）", c.unitYen, 10, "公開情報の目安は200円〜（税抜）")}
          ${field("cs-option", "オプション追加（1人あたり月額・円）", c.optionYen, 10, "有給管理・ワークフロー等を足す場合の入力欄")}
          ${field("cs-initial", "初期費用（円）", c.initialYen, 1000, "")}
          ${field("cs-current", "いま契約中の勤怠SaaS（月額・円）", c.currentYen, 500, "比較用の現行コスト")}
          ${field("cs-years", "比較する年数", c.years, 1, "1〜10年")}
          ${field("cs-diy-hours", "AI自作の保守時間（時間/月）", c.diyHours, 0.5, "")}
          ${field("cs-hourly", "自分の時間の時給換算（円）", c.hourlyYen, 100, "")}
          ${field("cs-build", "制作依頼の制作費（円）", c.buildYen, 10000, "記事内の目安：29.7万円")}
          ${field("cs-maint", "制作依頼の月額保守（円）", c.maintYen, 1000, "記事内の目安：月1.1万円")}
        </div>
        <div class="card">
          <h2 class="card-title">${r.years}年間の総額比較</h2>
          <div class="record-list">
            ${r.scenarios
              .map((s) => {
                const pct = Math.max(2, Math.round((s.total / maxTotal) * 100))
                return `<article class="record-item ${s === r.cheapest ? "" : ""}">
                  <div class="record-top"><div class="record-title-wrap"><h3 class="record-name">${escapeHtml(s.name)}</h3>${s === r.cheapest ? '<span class="badge badge-success">最安</span>' : ""}</div></div>
                  <div class="record-meta"><span>月額：<strong>${formatYen(s.monthly)}</strong></span><span>初期：<strong>${formatYen(s.initial)}</strong></span><span>${r.years}年：<strong>${formatYen(s.total)}</strong></span></div>
                  <div class="bar-track"><div class="bar-fill ${s === r.cheapest ? "success" : ""}" style="width:${pct}%"></div></div>
                  <p class="record-notes">${escapeHtml(s.memo)}</p>
                </article>`
              })
              .join("")}
          </div>
          <p class="form-hint" style="margin-top:10px;">※消費税・最低利用人数・最低契約期間・値上げは含めていません。見積書の条件と必ず照合してください。</p>
        </div>
      </div>`
    const bind = (id, key, min, max) => {
      document.getElementById(id).addEventListener("change", (e) => {
        let v = Number(e.target.value)
        if (!Number.isFinite(v)) v = 0
        state.cost[key] = Math.min(max, Math.max(min, v))
        commit()
      })
    }
    bind("cs-heads", "headcount", 0, 100000)
    bind("cs-unit", "unitYen", 0, 100000)
    bind("cs-option", "optionYen", 0, 100000)
    bind("cs-initial", "initialYen", 0, 100000000)
    bind("cs-current", "currentYen", 0, 100000000)
    bind("cs-years", "years", 1, 10)
    bind("cs-diy-hours", "diyHours", 0, 500)
    bind("cs-hourly", "hourlyYen", 0, 100000)
    bind("cs-build", "buildYen", 0, 100000000)
    bind("cs-maint", "maintYen", 0, 100000000)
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
