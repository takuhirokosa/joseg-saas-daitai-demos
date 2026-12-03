const STORAGE_KEY = "joseg_touchontime_daitai_v1"

const DEFAULT_STAFF = ["佐藤 健太", "高橋 美咲", "鈴木 大輔", "伊藤 陽子", "渡辺 翔"]

const SAMPLE_LOGS = [
  {
    id: "tot-1",
    staff: "佐藤 健太",
    date: "2026-12-02",
    start: "08:55",
    end: "19:25",
    breakMin: 60,
    type: "通常出勤",
    memo: "見積書提出・夕方の顧客商談対応で残業1.5h",
  },
  {
    id: "tot-2",
    staff: "高橋 美咲",
    date: "2026-12-02",
    start: "09:00",
    end: "18:00",
    breakMin: 60,
    type: "リモート勤務",
    memo: "LPデザイン構成レビュー・定時退勤",
  },
  {
    id: "tot-3",
    staff: "鈴木 大輔",
    date: "2026-12-02",
    start: "09:00",
    end: "18:45",
    breakMin: 60,
    type: "通常出勤",
    memo: "問い合わせ対応の引き継ぎ作成",
  },
  {
    id: "tot-4",
    staff: "伊藤 陽子",
    date: "2026-12-02",
    start: "08:45",
    end: "17:45",
    breakMin: 60,
    type: "通常出勤",
    memo: "月次請求・振込データ確認完了",
  },
  {
    id: "tot-5",
    staff: "渡辺 翔",
    date: "2026-12-01",
    start: "09:00",
    end: "19:00",
    breakMin: 60,
    type: "通常出勤",
    memo: "架電リスト整備・ロープレ実施",
  },
  {
    id: "tot-6",
    staff: "高橋 美咲",
    date: "2026-12-01",
    start: "09:00",
    end: "18:00",
    breakMin: 60,
    type: "有給休暇",
    memo: "全休取得（承認済み）",
  },
]

let state = loadState()

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const p = JSON.parse(raw)
      if (p && Array.isArray(p.logs)) {
        return {
          staff: Array.isArray(p.staff) && p.staff.length ? p.staff : [...DEFAULT_STAFF],
          stdHours: Number(p.stdHours) || 8,
          defaultBreak: Number(p.defaultBreak) || 60,
          logs: p.logs,
        }
      }
    }
  } catch {
    // fallback
  }
  return {
    staff: [...DEFAULT_STAFF],
    stdHours: 8,
    defaultBreak: 60,
    logs: JSON.parse(JSON.stringify(SAMPLE_LOGS)),
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function showToast(msg) {
  const el = document.getElementById("toast")
  el.textContent = msg
  el.classList.add("show")
  clearTimeout(showToast._t)
  showToast._t = setTimeout(() => el.classList.remove("show"), 2200)
}

function toMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(":")) return null
  const [h, m] = hhmm.split(":").map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  return h * 60 + m
}

function calcWork(log) {
  if (log.type === "有給休暇") return { workMin: 0, otMin: 0 }
  const s = toMinutes(log.start)
  const e = toMinutes(log.end)
  if (s === null || e === null || e <= s) return { workMin: 0, otMin: 0 }
  const workMin = Math.max(0, e - s - (Number(log.breakMin) || 0))
  const stdMin = state.stdHours * 60
  const otMin = Math.max(0, workMin - stdMin)
  return { workMin, otMin }
}

function fmtHours(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${h}h${String(m).padStart(2, "0")}m`
}

function switchTab(id) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const on = b.dataset.tab === id
    b.classList.toggle("active", on)
    b.setAttribute("aria-selected", on ? "true" : "false")
  })
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${id}`)
  })
}

function renderOptions() {
  const punchStaff = document.getElementById("punchStaff")
  const filterStaff = document.getElementById("filterStaff")
  const logStaff = document.getElementById("logStaff")
  const prevP = punchStaff.value
  const prevF = filterStaff.value
  const prevL = logStaff.value

  const opts = state.staff.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("")
  punchStaff.innerHTML = opts
  logStaff.innerHTML = opts
  filterStaff.innerHTML = `<option value="">すべてのスタッフ</option>` + opts

  if (state.staff.includes(prevP)) punchStaff.value = prevP
  if (state.staff.includes(prevF)) filterStaff.value = prevF
  if (state.staff.includes(prevL)) logStaff.value = prevL

  document.getElementById("stdHours").value = state.stdHours
  document.getElementById("defaultBreak").value = state.defaultBreak
}

function renderKpis() {
  const totalLogs = state.logs.length
  let totalWork = 0
  let totalOt = 0
  let paidLeave = 0
  for (const l of state.logs) {
    if (l.type === "有給休暇") paidLeave++
    const { workMin, otMin } = calcWork(l)
    totalWork += workMin
    totalOt += otMin
  }

  document.getElementById("kpiGrid").innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">打刻レコード数</div>
      <div class="kpi-value">${totalLogs}件</div>
      <div class="kpi-sub">${state.staff.length}名登録中</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">累計実働時間</div>
      <div class="kpi-value">${fmtHours(totalWork)}</div>
      <div class="kpi-sub">所定基準 ${state.stdHours}h/日</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">累計残業時間</div>
      <div class="kpi-value">${fmtHours(totalOt)}</div>
      <div class="kpi-sub">所定超過分を自動集計</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">有給取得件数</div>
      <div class="kpi-value">${paidLeave}件</div>
      <div class="kpi-sub">休暇区分で管理</div>
    </div>
  `
}

function renderList() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase()
  const stf = document.getElementById("filterStaff").value
  const typ = document.getElementById("filterType").value

  const rows = state.logs.filter((l) => {
    if (stf && l.staff !== stf) return false
    if (typ && l.type !== typ) return false
    if (q) {
      const hay = [l.staff, l.date, l.type, l.memo].join(" ").toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const box = document.getElementById("logList")
  if (!rows.length) {
    box.innerHTML = `<div class="empty-state">条件に一致する勤怠記録がありません。打刻または手動登録してください。</div>`
    return
  }

  box.innerHTML = rows
    .map((l) => {
      const { workMin, otMin } = calcWork(l)
      return `
      <article class="log-card">
        <div class="card-head">
          <div>
            <h3 class="card-title">${esc(l.staff)}</h3>
            <div class="card-sub">${esc(l.date)} ／ 休憩 ${esc(l.breakMin)}分</div>
          </div>
          <span class="type-pill type-${esc(l.type)}">${esc(l.type)}</span>
        </div>
        <div class="time-row">
          <div class="time-box"><span>出勤〜退勤</span><strong>${esc(l.start || "--:--")}〜${esc(l.end || "--:--")}</strong></div>
          <div class="time-box"><span>実働時間</span><strong>${fmtHours(workMin)}</strong></div>
          <div class="time-box ot"><span>残業時間</span><strong>${fmtHours(otMin)}</strong></div>
        </div>
        <div class="memo-box">${esc(l.memo || "備考なし")}</div>
        <div class="card-actions">
          <button type="button" class="btn-sub" data-edit="${esc(l.id)}">✏️ 時刻・備考を修正</button>
          <button type="button" class="btn-danger" data-del="${esc(l.id)}">削除</button>
        </div>
      </article>
    `
    })
    .join("")
}

function renderMasters() {
  document.getElementById("staffList").innerHTML = state.staff
    .map(
      (s) =>
        `<li><span>${esc(s)}</span><button type="button" class="btn-danger" data-del-staff="${esc(s)}">削除</button></li>`,
    )
    .join("")
}

function renderAll() {
  renderOptions()
  renderKpis()
  renderList()
  renderMasters()
}

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function nowTimeStr() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

function resetForm() {
  document.getElementById("logForm").reset()
  document.getElementById("logId").value = ""
  document.getElementById("logDate").value = todayStr()
  document.getElementById("logBreak").value = state.defaultBreak
  document.getElementById("formHeading").textContent = "勤怠レコードを新規登録"
  document.getElementById("btnSubmitForm").textContent = "勤怠を保存する"
  document.getElementById("btnCancelEdit").style.display = "none"
}

function startEdit(id) {
  const l = state.logs.find((x) => x.id === id)
  if (!l) return
  document.getElementById("logId").value = l.id
  document.getElementById("logStaff").value = l.staff
  document.getElementById("logDate").value = l.date
  document.getElementById("logStart").value = l.start || ""
  document.getElementById("logEnd").value = l.end || ""
  document.getElementById("logBreak").value = l.breakMin ?? state.defaultBreak
  document.getElementById("logType").value = l.type
  document.getElementById("logMemo").value = l.memo || ""
  document.getElementById("formHeading").textContent =
    `勤怠レコードを修正（${l.staff} / ${l.date}）`
  document.getElementById("btnSubmitForm").textContent = "修正を保存する"
  document.getElementById("btnCancelEdit").style.display = "inline-flex"
  switchTab("form")
}

document.querySelectorAll(".tab-btn").forEach((b) => {
  b.addEventListener("click", () => switchTab(b.dataset.tab))
})

document.getElementById("btnPunchIn").addEventListener("click", () => {
  const staff = document.getElementById("punchStaff").value
  const date = todayStr()
  const time = nowTimeStr()
  state.logs.unshift({
    id: `tot-${Date.now()}`,
    staff,
    date,
    start: time,
    end: "",
    breakMin: state.defaultBreak,
    type: "通常出勤",
    memo: "ワンクリック出勤打刻",
  })
  saveState()
  renderAll()
  showToast(`${staff}の出勤（${time}）を打刻しました`)
})

document.getElementById("btnPunchOut").addEventListener("click", () => {
  const staff = document.getElementById("punchStaff").value
  const date = todayStr()
  const time = nowTimeStr()
  const existing = state.logs.find((l) => l.staff === staff && l.date === date && !l.end)
  if (existing) {
    existing.end = time
    saveState()
    renderAll()
    showToast(`${staff}の退勤（${time}）を打刻しました`)
  } else {
    state.logs.unshift({
      id: `tot-${Date.now()}`,
      staff,
      date,
      start: "09:00",
      end: time,
      breakMin: state.defaultBreak,
      type: "通常出勤",
      memo: "ワンクリック退勤打刻",
    })
    saveState()
    renderAll()
    showToast(`${staff}の退勤（${time}）を記録しました`)
  }
})

document.getElementById("btnQuickAdd").addEventListener("click", () => {
  resetForm()
  switchTab("form")
})
document.getElementById("btnCancelEdit").addEventListener("click", resetForm)
document.getElementById("searchInput").addEventListener("input", renderList)
document.getElementById("filterStaff").addEventListener("change", renderList)
document.getElementById("filterType").addEventListener("change", renderList)

document.getElementById("logList").addEventListener("click", (e) => {
  const editId = e.target.dataset.edit
  const delId = e.target.dataset.del
  if (editId) startEdit(editId)
  if (delId) {
    const t = state.logs.find((x) => x.id === delId)
    if (t && confirm(`${t.staff}（${t.date}）の勤怠記録を削除しますか？`)) {
      state.logs = state.logs.filter((x) => x.id !== delId)
      saveState()
      renderAll()
      showToast("勤怠記録を削除しました")
    }
  }
})

document.getElementById("logForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = document.getElementById("logId").value
  const rec = {
    id: id || `tot-${Date.now()}`,
    staff: document.getElementById("logStaff").value,
    date: document.getElementById("logDate").value,
    start: document.getElementById("logStart").value,
    end: document.getElementById("logEnd").value,
    breakMin: Number(document.getElementById("logBreak").value) || 0,
    type: document.getElementById("logType").value,
    memo: document.getElementById("logMemo").value.trim(),
  }
  if (id) {
    state.logs = state.logs.map((x) => (x.id === id ? rec : x))
    showToast("勤怠記録を修正しました")
  } else {
    state.logs.unshift(rec)
    showToast("勤怠記録を登録しました")
  }
  saveState()
  resetForm()
  renderAll()
  switchTab("list")
})

document.getElementById("staffForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const v = document.getElementById("newStaffName").value.trim()
  if (!v || state.staff.includes(v)) return
  state.staff.push(v)
  saveState()
  document.getElementById("newStaffName").value = ""
  renderAll()
  showToast(`スタッフ「${v}」を追加しました`)
})

document.getElementById("staffList").addEventListener("click", (e) => {
  const v = e.target.dataset.delStaff
  if (!v) return
  if (state.staff.length <= 1) return alert("スタッフは最低1名必要です。")
  state.staff = state.staff.filter((x) => x !== v)
  saveState()
  renderAll()
})

document.getElementById("ruleForm").addEventListener("submit", (e) => {
  e.preventDefault()
  state.stdHours = Number(document.getElementById("stdHours").value) || 8
  state.defaultBreak = Number(document.getElementById("defaultBreak").value) || 60
  saveState()
  renderAll()
  showToast("勤務規定を保存しました")
})

document.getElementById("btnExportCsv").addEventListener("click", () => {
  const head = [
    "日付",
    "スタッフ名",
    "勤務区分",
    "出勤",
    "退勤",
    "休憩(分)",
    "実働(分)",
    "残業(分)",
    "備考",
  ]
  const rows = state.logs.map((l) => {
    const { workMin, otMin } = calcWork(l)
    return [l.date, l.staff, l.type, l.start, l.end, l.breakMin, workMin, otMin, l.memo]
  })
  const csv =
    "\uFEFF" +
    [head, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  a.download = "touchontime_daitai_kintai.csv"
  a.click()
  showToast("給与計算用CSVをダウンロードしました")
})

document.getElementById("btnExportJson").addEventListener("click", () => {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
  )
  a.download = "touchontime_daitai_backup.json"
  a.click()
  showToast("JSONバックアップを保存しました")
})

document.getElementById("inputImportJson").addEventListener("change", (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const p = JSON.parse(String(reader.result))
      if (!p || !Array.isArray(p.logs)) throw new Error("invalid")
      state = {
        staff: Array.isArray(p.staff) && p.staff.length ? p.staff : [...DEFAULT_STAFF],
        stdHours: Number(p.stdHours) || 8,
        defaultBreak: Number(p.defaultBreak) || 60,
        logs: p.logs,
      }
      saveState()
      renderAll()
      const n = document.getElementById("dataNotice")
      n.style.display = "block"
      n.textContent = `JSONから${state.logs.length}件の勤怠データを復元しました。`
      showToast("バックアップを復元しました")
    } catch {
      alert("JSONファイルの形式が正しくありません。")
    }
  }
  reader.readAsText(file)
  e.target.value = ""
})

document.getElementById("btnResetSample").addEventListener("click", () => {
  if (!confirm("サンプルデータを再投入しますか？")) return
  state = {
    staff: [...DEFAULT_STAFF],
    stdHours: 8,
    defaultBreak: 60,
    logs: JSON.parse(JSON.stringify(SAMPLE_LOGS)),
  }
  saveState()
  renderAll()
  showToast("サンプルデータを再投入しました")
})

document.getElementById("btnClearAll").addEventListener("click", () => {
  if (!confirm("全勤怠データを削除しますか？")) return
  state.logs = []
  saveState()
  renderAll()
  showToast("全データを初期化しました")
})

resetForm()
renderAll()
