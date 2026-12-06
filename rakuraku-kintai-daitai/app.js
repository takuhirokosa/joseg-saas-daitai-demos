;(() => {
  "use strict"

  // 楽楽勤怠代替：申請・承認・36協定アラートボード（ブラウザ内完結の体験版）
  const REQ_TYPES = {
    overtime: "残業申請",
    holiday: "休日出勤申請",
    leave: "休暇申請",
    punchfix: "打刻修正申請",
    direct: "直行直帰申請",
  }
  const STATUS = {
    pending: { label: "承認待ち", cls: "badge-warning" },
    approved: { label: "承認済み", cls: "badge-success" },
    rejected: { label: "差戻し", cls: "badge-danger" },
  }
  const LIMIT_MONTH = 45
  const LIMIT_YEAR = 360
  const LIMIT_COUNT = 6

  const CONFIG = {
    storageKey: "joseg_rakuraku_kintai_daitai_v1",
    fsDbName: "rakuraku-kintai-daitai-fs-db",
    saveFilename: "rakuraku-kintai-daitai-data.json",
    filePrefix: "rakuraku-kintai-daitai",
    csvDescription:
      "申請一覧・36協定アラートの集計・承認履歴を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。",
    jsonDescription: "従業員・申請・承認結果・残業実績の全データをJSON形式で保存・復元できます。",
    sampleDescription:
      "従業員7名・申請14件・残業実績のサンプルを復元するか、全データを0件へ初期化します",
    validate: (p) => p && Array.isArray(p.employees) && Array.isArray(p.requests),
    csvList: [
      {
        id: "requests",
        label: "申請一覧CSV",
        build: () => ({
          headers: [
            "申請日",
            "対象日",
            "申請者",
            "区分",
            "時間(h)",
            "理由",
            "状態",
            "承認者コメント",
          ],
          rows: state.requests.map((r) => [
            r.createdAt,
            r.date,
            empName(r.empId),
            REQ_TYPES[r.type] || r.type,
            r.hours,
            r.reason,
            STATUS[r.status].label,
            r.comment,
          ]),
        }),
      },
      {
        id: "alerts",
        label: "36協定アラートCSV",
        build: () => ({
          headers: [
            "従業員",
            "部署",
            "今月の確定残業(h)",
            "今月の承認済み(h)",
            "今月の申請中(h)",
            "今月の見込み(h)",
            "年度累計(h)",
            "月45時間超の回数",
            "判定",
          ],
          rows: alertRows().map((a) => [
            a.emp.name,
            a.emp.dept,
            a.base,
            a.approved,
            a.pending,
            a.monthTotal,
            a.yearTotal,
            a.countTotal,
            a.level.label,
          ]),
        }),
      },
      {
        id: "history",
        label: "承認履歴CSV",
        build: () => ({
          headers: ["対象日", "申請者", "区分", "時間(h)", "結果", "承認者", "コメント"],
          rows: state.requests
            .filter((r) => r.status !== "pending")
            .map((r) => [
              r.date,
              empName(r.empId),
              REQ_TYPES[r.type],
              r.hours,
              STATUS[r.status].label,
              approverOf(r.empId),
              r.comment,
            ]),
        }),
      },
    ],
    tabs: [
      { id: "requests", render: renderRequestsTab },
      { id: "approvals", render: renderApprovalsTab },
      { id: "alerts", render: renderAlertsTab },
      { id: "data", render: renderDataTab },
    ],
  }

  function empName(id) {
    const e = state.employees.find((x) => x.id === id)
    return e ? e.name : "（削除済み）"
  }
  function approverOf(id) {
    const e = state.employees.find((x) => x.id === id)
    return e ? e.approver || "-" : "-"
  }

  const isOver = (t) => t === "overtime" || t === "holiday"
  const round1 = (v) => Math.round(v * 10) / 10

  function alertLevel(monthTotal, yearTotal, countTotal) {
    if (monthTotal > 80) return { key: "danger", label: "月80時間超（要面談）", bar: "danger" }
    if (monthTotal > LIMIT_MONTH)
      return { key: "danger", label: "月45時間超（特別条項の範囲か確認）", bar: "danger" }
    if (yearTotal > LIMIT_YEAR) return { key: "danger", label: "年360時間超", bar: "danger" }
    if (countTotal > LIMIT_COUNT)
      return { key: "danger", label: "45時間超が年7回目以降", bar: "danger" }
    if (monthTotal >= 40 || yearTotal >= 300 || countTotal === LIMIT_COUNT)
      return { key: "warn", label: "上限に接近中", bar: "warning" }
    return { key: "ok", label: "問題なし", bar: "success" }
  }

  function currentMonthOvertime(empId) {
    const month = getMonthKey(0)
    const sum = (status) =>
      state.requests
        .filter(
          (r) =>
            r.empId === empId && isOver(r.type) && r.status === status && r.date.startsWith(month),
        )
        .reduce((s, r) => s + (Number(r.hours) || 0), 0)
    return { approved: round1(sum("approved")), pending: round1(sum("pending")) }
  }

  function alertRows() {
    return state.employees.map((emp) => {
      const { approved, pending } = currentMonthOvertime(emp.id)
      const base = Number(emp.baseMonthHours) || 0
      const monthTotal = round1(base + approved + pending)
      const yearTotal = round1((Number(emp.ytdHours) || 0) + monthTotal)
      const countTotal = (Number(emp.over45Count) || 0) + (monthTotal > LIMIT_MONTH ? 1 : 0)
      return {
        emp,
        base,
        approved,
        pending,
        monthTotal,
        yearTotal,
        countTotal,
        level: alertLevel(monthTotal, yearTotal, countTotal),
      }
    })
  }

  // ---------- サンプル ----------
  function createSampleEmployees() {
    return [
      {
        id: "em-1",
        name: "山田 太郎",
        dept: "営業部",
        approver: "営業部長・佐藤",
        baseMonthHours: 18,
        ytdHours: 150,
        over45Count: 1,
      },
      {
        id: "em-2",
        name: "鈴木 一郎",
        dept: "開発部",
        approver: "開発部長・高橋",
        baseMonthHours: 36,
        ytdHours: 290,
        over45Count: 5,
      },
      {
        id: "em-3",
        name: "高橋 美咲",
        dept: "開発部",
        approver: "開発部長・高橋",
        baseMonthHours: 28,
        ytdHours: 210,
        over45Count: 2,
      },
      {
        id: "em-4",
        name: "田中 健",
        dept: "管理部",
        approver: "管理部長・中村",
        baseMonthHours: 6,
        ytdHours: 60,
        over45Count: 0,
      },
      {
        id: "em-5",
        name: "伊藤 さくら",
        dept: "営業部",
        approver: "営業部長・佐藤",
        baseMonthHours: 22,
        ytdHours: 170,
        over45Count: 1,
      },
      {
        id: "em-6",
        name: "渡辺 大輔",
        dept: "製造部",
        approver: "製造部長・小林",
        baseMonthHours: 32,
        ytdHours: 240,
        over45Count: 3,
      },
      {
        id: "em-7",
        name: "中村 結衣",
        dept: "管理部",
        approver: "管理部長・中村",
        baseMonthHours: 3,
        ytdHours: 35,
        over45Count: 0,
      },
    ]
  }

  function createSampleRequests() {
    const m = getMonthKey(0)
    const today = getTodayIso()
    const d = (n) => `${m}-${String(n).padStart(2, "0")}`
    const mk = (i, empId, type, day, hours, reason, status, comment) => ({
      id: `rq-${i}`,
      empId,
      type,
      date: d(day),
      hours,
      reason,
      status,
      comment: comment || "",
      createdAt: today,
    })
    return [
      mk(
        1,
        "em-2",
        "overtime",
        3,
        3,
        "リリース前の結合テスト対応",
        "approved",
        "了解。無理のない範囲で。",
      ),
      mk(2, "em-2", "overtime", 10, 4, "障害調査の継続対応", "pending", ""),
      mk(3, "em-2", "holiday", 13, 6, "本番切替作業のため休日出勤", "pending", ""),
      mk(4, "em-3", "overtime", 4, 2.5, "仕様変更の反映", "approved", ""),
      mk(5, "em-3", "leave", 8, 0, "私用のため全休", "approved", ""),
      mk(6, "em-1", "overtime", 5, 2, "見積書の最終確認", "approved", ""),
      mk(7, "em-1", "direct", 9, 0, "取引先訪問のため直行", "pending", ""),
      mk(8, "em-5", "overtime", 6, 1.5, "展示会の準備", "approved", ""),
      mk(9, "em-6", "overtime", 11, 5, "納期前の追い込み", "pending", ""),
      mk(
        10,
        "em-6",
        "overtime",
        12,
        4,
        "設備トラブルの復旧",
        "rejected",
        "先に原因を共有してください。再申請をお願いします。",
      ),
      mk(11, "em-4", "punchfix", 2, 0, "退勤打刻の押し忘れ（18:00退勤）", "approved", ""),
      mk(12, "em-4", "overtime", 7, 1, "月次締めの補助", "pending", ""),
      mk(13, "em-7", "leave", 14, 0, "通院のため午前半休", "pending", ""),
      mk(14, "em-5", "holiday", 20, 5, "展示会当日の出展対応", "pending", ""),
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "requests",
      filters: { type: "all", status: "all" },
      employees: createSampleEmployees(),
      requests: createSampleRequests(),
    }
  }

  function emptyState() {
    return {
      activeTab: "requests",
      filters: { type: "all", status: "all" },
      employees: [],
      requests: [],
    }
  }

  // ---------- モーダル ----------
  function openRequestModal(id) {
    if (state.employees.length === 0) {
      showToast("先に従業員を登録してください（36協定アラートタブ）")
      return
    }
    const editing = id ? state.requests.find((x) => x.id === id) : null
    const r = editing || {
      empId: state.employees[0].id,
      type: "overtime",
      date: getTodayIso(),
      hours: 2,
      reason: "",
    }
    openModal(
      editing ? "申請を修正する" : "申請を登録する",
      `<form id="rq-form">
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="rq-emp">申請者</label><select id="rq-emp" class="form-select">${state.employees
            .map(
              (e) =>
                `<option value="${escapeHtml(e.id)}" ${e.id === r.empId ? "selected" : ""}>${escapeHtml(e.name)}</option>`,
            )
            .join("")}</select></div>
          <div class="form-group"><label class="form-label" for="rq-type">申請区分</label><select id="rq-type" class="form-select">${optionsHtml(REQ_TYPES, r.type)}</select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="rq-date">対象日</label><input id="rq-date" type="date" class="form-input" required value="${escapeHtml(r.date)}" /></div>
          <div class="form-group"><label class="form-label" for="rq-hours">時間（残業・休日出勤のみ）</label><input id="rq-hours" type="number" min="0" max="24" step="0.5" class="form-input" value="${Number(r.hours) || 0}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="rq-reason">理由 *</label><input id="rq-reason" class="form-input" required value="${escapeHtml(r.reason)}" placeholder="例：納期前の追い込み" /></div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "申請する"}</button>
        </div>
      </form>`,
    )
    document.getElementById("rq-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const type = document.getElementById("rq-type").value
      const payload = {
        id: editing ? editing.id : `rq-${Date.now()}`,
        empId: document.getElementById("rq-emp").value,
        type,
        date: document.getElementById("rq-date").value,
        hours: isOver(type)
          ? Math.max(0, Number(document.getElementById("rq-hours").value) || 0)
          : 0,
        reason: document.getElementById("rq-reason").value.trim(),
        status: "pending",
        comment: "",
        createdAt: getTodayIso(),
      }
      if (!payload.date || !payload.reason) return
      if (editing) state.requests = state.requests.map((x) => (x.id === editing.id ? payload : x))
      else state.requests.unshift(payload)
      closeModal()
      commit(editing ? "申請を修正しました（再度の承認待ちになります）" : "申請を登録しました")
    })
  }

  function openEmployeeModal(id) {
    const editing = id ? state.employees.find((x) => x.id === id) : null
    const e0 = editing || {
      name: "",
      dept: "",
      approver: "",
      baseMonthHours: 0,
      ytdHours: 0,
      over45Count: 0,
    }
    openModal(
      editing ? "従業員・残業実績を編集" : "従業員を追加",
      `<form id="emp-form">
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="emp-name">氏名 *</label><input id="emp-name" class="form-input" required value="${escapeHtml(e0.name)}" /></div>
          <div class="form-group"><label class="form-label" for="emp-dept">部署</label><input id="emp-dept" class="form-input" value="${escapeHtml(e0.dept)}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="emp-approver">承認者</label><input id="emp-approver" class="form-input" value="${escapeHtml(e0.approver)}" placeholder="例：営業部長・佐藤" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="emp-base">今月の確定済み残業（h）</label><input id="emp-base" type="number" min="0" step="0.5" class="form-input" value="${Number(e0.baseMonthHours) || 0}" /></div>
          <div class="form-group"><label class="form-label" for="emp-ytd">年度累計（今月を除く・h）</label><input id="emp-ytd" type="number" min="0" step="0.5" class="form-input" value="${Number(e0.ytdHours) || 0}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="emp-count">年度内に月45時間を超えた回数（今月を除く）</label><input id="emp-count" type="number" min="0" max="12" step="1" class="form-input" value="${Number(e0.over45Count) || 0}" /></div>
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
        approver: document.getElementById("emp-approver").value.trim(),
        baseMonthHours: Math.max(0, Number(document.getElementById("emp-base").value) || 0),
        ytdHours: Math.max(0, Number(document.getElementById("emp-ytd").value) || 0),
        over45Count: Math.max(
          0,
          Math.round(Number(document.getElementById("emp-count").value) || 0),
        ),
      }
      if (!payload.name) return
      if (editing) state.employees = state.employees.map((x) => (x.id === editing.id ? payload : x))
      else state.employees.push(payload)
      closeModal()
      commit(editing ? "従業員を更新しました" : "従業員を追加しました")
    })
  }

  // ---------- タブ1：申請一覧 ----------
  function renderRequestsTab() {
    const panel = document.getElementById("tab-requests")
    const f = state.filters
    const pending = state.requests.filter((r) => r.status === "pending").length
    const rejected = state.requests.filter((r) => r.status === "rejected").length
    const overApproved = round1(
      state.requests
        .filter(
          (r) => isOver(r.type) && r.status === "approved" && r.date.startsWith(getMonthKey(0)),
        )
        .reduce((s, r) => s + (Number(r.hours) || 0), 0),
    )
    const list = state.requests.filter(
      (r) =>
        (f.type === "all" || r.type === f.type) && (f.status === "all" || r.status === f.status),
    )
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">承認待ち</div><div class="kpi-value ${pending ? "warning" : "success"}">${pending}件</div><div class="kpi-sub">承認キューで処理</div></div>
        <div class="kpi-card"><div class="kpi-label">差戻し</div><div class="kpi-value ${rejected ? "danger" : "success"}">${rejected}件</div><div class="kpi-sub">再申請が必要</div></div>
        <div class="kpi-card"><div class="kpi-label">今月の承認済み残業</div><div class="kpi-value primary">${overApproved}h</div><div class="kpi-sub">残業＋休日出勤</div></div>
        <div class="kpi-card"><div class="kpi-label">申請の総数</div><div class="kpi-value">${state.requests.length}件</div><div class="kpi-sub">全期間</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">申請一覧</h2>
            <p class="card-subtitle">残業・休日出勤・休暇・打刻修正・直行直帰の申請を登録し、状態を一覧で追えます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-req">＋ 申請を登録</button>
        </div>
        <div class="filter-bar">
          <select id="rq-filter-type" class="form-select"><option value="all">すべての区分</option>${optionsHtml(REQ_TYPES, f.type)}</select>
          <select id="rq-filter-status" class="form-select"><option value="all">すべての状態</option>${Object.keys(
            STATUS,
          )
            .map(
              (k) =>
                `<option value="${k}" ${f.status === k ? "selected" : ""}>${STATUS[k].label}</option>`,
            )
            .join("")}</select>
        </div>
        ${
          list.length === 0
            ? `<div class="empty-state"><h3>該当する申請がありません</h3><p>条件を変えるか、「申請を登録」から追加してください。</p></div>`
            : `<div class="record-list">${list
                .map(
                  (
                    r,
                  ) => `<article class="record-item ${r.status === "rejected" ? "alert-danger" : r.status === "pending" ? "alert-warning" : ""}">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-muted">${escapeHtml(r.date.slice(5))}（${WEEKDAYS[weekdayOf(r.date)]}）</span>
                        <h3 class="record-name">${escapeHtml(empName(r.empId))}</h3>
                        <span class="badge badge-info">${REQ_TYPES[r.type] || r.type}</span>
                        <span class="badge ${STATUS[r.status].cls}">${STATUS[r.status].label}</span>
                        ${isOver(r.type) ? `<span class="badge badge-muted">${Number(r.hours)}時間</span>` : ""}
                      </div>
                      <div class="record-actions">
                        ${r.status !== "approved" ? `<button type="button" class="btn btn-sm" data-edit-req="${escapeHtml(r.id)}">${r.status === "rejected" ? "再申請" : "修正"}</button>` : ""}
                        <button type="button" class="btn btn-sm btn-danger" data-del-req="${escapeHtml(r.id)}">取下げ</button>
                      </div>
                    </div>
                    <p class="record-notes">理由：${escapeHtml(r.reason)}${r.comment ? `／承認者コメント：${escapeHtml(r.comment)}` : ""}</p>
                  </article>`,
                )
                .join("")}</div>`
        }
      </div>`
    document.getElementById("btn-add-req").addEventListener("click", () => openRequestModal(null))
    document.getElementById("rq-filter-type").addEventListener("change", (e) => {
      state.filters.type = e.target.value
      persistState()
      renderRequestsTab()
    })
    document.getElementById("rq-filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderRequestsTab()
    })
    panel
      .querySelectorAll("[data-edit-req]")
      .forEach((b) =>
        b.addEventListener("click", () => openRequestModal(b.getAttribute("data-edit-req"))),
      )
    panel.querySelectorAll("[data-del-req]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.confirm("この申請を取り下げて削除しますか？")) return
        state.requests = state.requests.filter((x) => x.id !== b.getAttribute("data-del-req"))
        commit("申請を取り下げました")
      }),
    )
  }

  // ---------- タブ2：承認キュー ----------
  function projectedAfterApproval(r) {
    const emp = state.employees.find((e) => e.id === r.empId)
    if (!emp || !isOver(r.type) || !r.date.startsWith(getMonthKey(0))) return null
    const { approved } = currentMonthOvertime(emp.id)
    const projected = round1((Number(emp.baseMonthHours) || 0) + approved + (Number(r.hours) || 0))
    const yearProjected = round1((Number(emp.ytdHours) || 0) + projected)
    const countProjected = (Number(emp.over45Count) || 0) + (projected > LIMIT_MONTH ? 1 : 0)
    return {
      projected,
      yearProjected,
      countProjected,
      level: alertLevel(projected, yearProjected, countProjected),
    }
  }

  function renderApprovalsTab() {
    const panel = document.getElementById("tab-approvals")
    const queue = state.requests
      .filter((r) => r.status === "pending")
      .sort((a, b) => (a.date < b.date ? -1 : 1))
    const decided = state.requests.filter((r) => r.status !== "pending").slice(0, 6)
    const safeCount = queue.filter((r) => {
      const p = projectedAfterApproval(r)
      return !p || p.level.key === "ok"
    }).length
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">承認待ち</div><div class="kpi-value ${queue.length ? "warning" : "success"}">${queue.length}件</div><div class="kpi-sub">いま処理できる申請</div></div>
        <div class="kpi-card"><div class="kpi-label">そのまま承認OK</div><div class="kpi-value success">${safeCount}件</div><div class="kpi-sub">上限に触れない申請</div></div>
        <div class="kpi-card"><div class="kpi-label">要確認（上限接近・超過）</div><div class="kpi-value ${queue.length - safeCount ? "danger" : "success"}">${queue.length - safeCount}件</div><div class="kpi-sub">承認前に理由を確認</div></div>
        <div class="kpi-card"><div class="kpi-label">処理済み</div><div class="kpi-value">${state.requests.length - queue.length}件</div><div class="kpi-sub">承認・差戻しの合計</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">承認キュー</h2>
            <p class="card-subtitle">残業・休日出勤は、承認した場合の「今月の見込み残業時間」と36協定の判定を見ながら処理できます。</p>
          </div>
          <button type="button" class="btn btn-success" id="btn-bulk" ${safeCount ? "" : "disabled"}>上限に触れない${safeCount}件をまとめて承認</button>
        </div>
        ${
          queue.length === 0
            ? `<div class="empty-state"><h3>承認待ちの申請はありません</h3><p>「申請一覧」から新しい申請を登録すると、ここに並びます。</p></div>`
            : `<div class="record-list">${queue
                .map((r) => {
                  const p = projectedAfterApproval(r)
                  return `<article class="record-item ${p && p.level.key !== "ok" ? "alert-danger" : "alert-warning"}">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-muted">${escapeHtml(r.date.slice(5))}（${WEEKDAYS[weekdayOf(r.date)]}）</span>
                        <h3 class="record-name">${escapeHtml(empName(r.empId))}</h3>
                        <span class="badge badge-info">${REQ_TYPES[r.type] || r.type}</span>
                        ${isOver(r.type) ? `<span class="badge badge-muted">${Number(r.hours)}時間</span>` : ""}
                      </div>
                    </div>
                    <div class="record-meta"><span>承認者：<strong>${escapeHtml(approverOf(r.empId))}</strong></span><span>理由：<strong>${escapeHtml(r.reason)}</strong></span></div>
                    ${
                      p
                        ? `<p class="record-notes">承認した場合の今月見込み：<strong>${p.projected}時間</strong>／年度累計 <strong>${p.yearProjected}時間</strong>／月45時間超 <strong>${p.countProjected}回目</strong> → <span class="badge ${p.level.key === "danger" ? "badge-danger" : p.level.key === "warn" ? "badge-warning" : "badge-success"}">${escapeHtml(p.level.label)}</span></p>`
                        : ""
                    }
                    <div class="filter-bar" style="margin:10px 0 0;">
                      <input type="text" class="form-input" placeholder="コメント（差戻し時は理由を書く）" data-comment-for="${escapeHtml(r.id)}" />
                      <button type="button" class="btn btn-sm btn-success" data-approve="${escapeHtml(r.id)}">承認</button>
                      <button type="button" class="btn btn-sm btn-danger" data-reject="${escapeHtml(r.id)}">差戻し</button>
                    </div>
                  </article>`
                })
                .join("")}</div>`
        }
      </div>
      <div class="card">
        <h2 class="card-title">最近の処理結果</h2>
        ${
          decided.length === 0
            ? `<p class="card-subtitle">まだ処理済みの申請はありません。</p>`
            : `<div class="record-list">${decided
                .map(
                  (
                    r,
                  ) => `<article class="record-item"><div class="record-top"><div class="record-title-wrap">
                    <span class="badge badge-muted">${escapeHtml(r.date.slice(5))}</span>
                    <h3 class="record-name">${escapeHtml(empName(r.empId))}</h3>
                    <span class="badge badge-info">${REQ_TYPES[r.type]}</span>
                    <span class="badge ${STATUS[r.status].cls}">${STATUS[r.status].label}</span>
                  </div></div>${r.comment ? `<p class="record-notes">${escapeHtml(r.comment)}</p>` : ""}</article>`,
                )
                .join("")}</div>`
        }
      </div>`
    const comment = (id) => {
      const el = panel.querySelector(`[data-comment-for="${id}"]`)
      return el ? el.value.trim() : ""
    }
    panel.querySelectorAll("[data-approve]").forEach((b) =>
      b.addEventListener("click", () => {
        const r = state.requests.find((x) => x.id === b.getAttribute("data-approve"))
        if (!r) return
        r.status = "approved"
        r.comment = comment(r.id)
        commit("承認しました")
      }),
    )
    panel.querySelectorAll("[data-reject]").forEach((b) =>
      b.addEventListener("click", () => {
        const r = state.requests.find((x) => x.id === b.getAttribute("data-reject"))
        if (!r) return
        const c = comment(r.id)
        if (!c) {
          showToast("差戻しの理由をコメント欄に入力してください")
          return
        }
        r.status = "rejected"
        r.comment = c
        commit("差戻しました")
      }),
    )
    const bulk = document.getElementById("btn-bulk")
    if (bulk)
      bulk.addEventListener("click", () => {
        let n = 0
        state.requests.forEach((r) => {
          if (r.status !== "pending") return
          const p = projectedAfterApproval(r)
          if (!p || p.level.key === "ok") {
            r.status = "approved"
            n += 1
          }
        })
        commit(`${n}件をまとめて承認しました`)
      })
  }

  // ---------- タブ3：36協定アラート ----------
  function renderAlertsTab() {
    const panel = document.getElementById("tab-alerts")
    const rows = alertRows()
    const danger = rows.filter((a) => a.level.key === "danger")
    const warn = rows.filter((a) => a.level.key === "warn")
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">対象月</div><div class="kpi-value primary" style="font-size:1.1rem;">${getMonthKey(0).replace("-", "年")}月</div><div class="kpi-sub">従業員 ${rows.length}名</div></div>
        <div class="kpi-card"><div class="kpi-label">上限超過・要対応</div><div class="kpi-value ${danger.length ? "danger" : "success"}">${danger.length}名</div><div class="kpi-sub">申請中を含む見込みで判定</div></div>
        <div class="kpi-card"><div class="kpi-label">上限に接近中</div><div class="kpi-value ${warn.length ? "warning" : "success"}">${warn.length}名</div><div class="kpi-sub">月40h・年300h・年6回</div></div>
        <div class="kpi-card"><div class="kpi-label">残業見込みの合計</div><div class="kpi-value">${round1(rows.reduce((s, a) => s + a.monthTotal, 0))}h</div><div class="kpi-sub">全員の今月分</div></div>
      </div>
      ${danger.length ? `<div class="alert-box danger"><strong>36協定アラート：</strong>${danger.map((a) => `${escapeHtml(a.emp.name)}さん（${escapeHtml(a.level.label)}）`).join("、")}。承認前に業務の分担や期日の見直しを検討してください。</div>` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">従業員別の残業状況</h2>
            <p class="card-subtitle">今月の確定残業＋承認済み＋申請中の合計を「見込み」とし、月45時間・年360時間・月45時間超は年6回までの目安で判定します。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-emp">＋ 従業員を追加</button>
        </div>
        ${
          rows.length === 0
            ? `<div class="empty-state"><h3>従業員が登録されていません</h3><p>「従業員を追加」から登録してください。</p></div>`
            : `<div class="record-list">${rows
                .map((a) => {
                  const mPct = Math.min(100, Math.round((a.monthTotal / 80) * 100))
                  const yPct = Math.min(100, Math.round((a.yearTotal / LIMIT_YEAR) * 100))
                  return `<article class="record-item ${a.level.key === "danger" ? "alert-danger" : a.level.key === "warn" ? "alert-warning" : ""}">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-muted">${escapeHtml(a.emp.dept || "-")}</span>
                        <h3 class="record-name">${escapeHtml(a.emp.name)}</h3>
                        <span class="badge ${a.level.key === "danger" ? "badge-danger" : a.level.key === "warn" ? "badge-warning" : "badge-success"}">${escapeHtml(a.level.label)}</span>
                      </div>
                      <div class="record-actions">
                        <button type="button" class="btn btn-sm" data-edit-emp="${escapeHtml(a.emp.id)}">編集</button>
                        <button type="button" class="btn btn-sm btn-danger" data-del-emp="${escapeHtml(a.emp.id)}">削除</button>
                      </div>
                    </div>
                    <div class="record-meta">
                      <span>確定：<strong>${a.base}h</strong></span>
                      <span>承認済み：<strong>${a.approved}h</strong></span>
                      <span>申請中：<strong>${a.pending}h</strong></span>
                      <span>今月の見込み：<strong>${a.monthTotal}h</strong></span>
                      <span>年度累計：<strong>${a.yearTotal}h</strong></span>
                      <span>45h超：<strong>${a.countTotal}回</strong></span>
                    </div>
                    <div class="bar-track" title="今月 ${a.monthTotal}h（80h＝100%）"><div class="bar-fill ${a.monthTotal > LIMIT_MONTH ? "danger" : a.monthTotal >= 40 ? "warning" : "success"}" style="width:${mPct}%"></div></div>
                    <div class="bar-track" style="margin-top:6px;" title="年度 ${a.yearTotal}h（360h＝100%）"><div class="bar-fill ${a.yearTotal > LIMIT_YEAR ? "danger" : a.yearTotal >= 300 ? "warning" : "success"}" style="width:${yPct}%"></div></div>
                  </article>`
                })
                .join("")}</div>
              <p class="form-hint" style="margin-top:10px;">※上のバー＝今月（80時間を100%）、下のバー＝年度累計（360時間を100%）。特別条項付き36協定の上限（単月100時間未満、複数月平均80時間以内、年720時間以内）は自社の協定内容にあわせて確認してください。</p>`
        }
      </div>`
    document.getElementById("btn-add-emp").addEventListener("click", () => openEmployeeModal(null))
    panel
      .querySelectorAll("[data-edit-emp]")
      .forEach((b) =>
        b.addEventListener("click", () => openEmployeeModal(b.getAttribute("data-edit-emp"))),
      )
    panel.querySelectorAll("[data-del-emp]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-del-emp")
        if (!window.confirm(`${empName(id)} さんと、その申請を削除しますか？`)) return
        state.employees = state.employees.filter((x) => x.id !== id)
        state.requests = state.requests.filter((x) => x.empId !== id)
        commit("従業員を削除しました")
      }),
    )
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
