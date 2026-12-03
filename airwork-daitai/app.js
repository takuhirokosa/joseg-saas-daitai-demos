const STORAGE_KEY = "joseg_airwork_daitai_v1"

const DEFAULT_JOBS = [
  "ホール・接客スタッフ",
  "受付・一般事務",
  "店舗リーダー候補",
  "配送・軽作業スタッフ",
]

const DEFAULT_LOCATIONS = ["本店（駅前）", "西口2号店", "本社オフィス"]

const SAMPLE_APPLICANTS = [
  {
    id: "aw-1",
    name: "井上 遥",
    phone: "090-1122-3344",
    job: "ホール・接客スタッフ",
    location: "本店（駅前）",
    status: "応募受付（未連絡）",
    type: "パート・アルバイト",
    interviewDate: "",
    interviewTime: "",
    memo: "土日どちらか＋平日夕方希望。飲食店バイト経験2年あり。本日中に折り返し連絡する。",
  },
  {
    id: "aw-2",
    name: "斉藤 健一",
    phone: "080-5566-7788",
    job: "店舗リーダー候補",
    location: "西口2号店",
    status: "面接予定",
    type: "正社員",
    interviewDate: "2026-12-05",
    interviewTime: "15:00（対面・西口2号店）",
    memo: "小売店でのシフト管理経験3年。履歴書送付済み。面接当日は店舗見学も15分実施。",
  },
  {
    id: "aw-3",
    name: "木村 真由美",
    phone: "070-2233-9900",
    job: "受付・一般事務",
    location: "本社オフィス",
    status: "合否検討中",
    type: "パート・アルバイト",
    interviewDate: "2026-12-02",
    interviewTime: "10:30（オンライン）",
    memo: "週4日・9時〜15時希望。PC入力と電話応対が丁寧。今週金曜までに合否連絡する約束。",
  },
  {
    id: "aw-4",
    name: "林 大樹",
    phone: "090-8877-6655",
    job: "配送・軽作業スタッフ",
    location: "本店（駅前）",
    status: "採用決定",
    type: "契約社員",
    interviewDate: "2026-11-29",
    interviewTime: "13:00（対面）",
    memo: "普通免許あり・即勤務可能。12月10日から初出勤で確定。制服サイズLを手配済み。",
  },
  {
    id: "aw-5",
    name: "岡田 奈々",
    phone: "080-3344-1122",
    job: "ホール・接客スタッフ",
    location: "西口2号店",
    status: "日程調整中",
    type: "パート・アルバイト",
    interviewDate: "",
    interviewTime: "平日14時以降を希望",
    memo: "メールで面接候補日を3枠送付済み。返信待ち。",
  },
  {
    id: "aw-6",
    name: "吉田 慎吾",
    phone: "090-4455-2211",
    job: "店舗リーダー候補",
    location: "本店（駅前）",
    status: "不採用・辞退",
    type: "正社員",
    interviewDate: "2026-11-25",
    interviewTime: "16:00（オンライン）",
    memo: "希望勤務時間帯と店舗の募集シフトが合わず見送り。お見送りメール送信済み。",
  },
]

let state = loadState()

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const p = JSON.parse(raw)
      if (p && Array.isArray(p.applicants)) {
        return {
          jobs: Array.isArray(p.jobs) && p.jobs.length ? p.jobs : [...DEFAULT_JOBS],
          locations:
            Array.isArray(p.locations) && p.locations.length ? p.locations : [...DEFAULT_LOCATIONS],
          applicants: p.applicants,
        }
      }
    }
  } catch {
    // fallback
  }
  return {
    jobs: [...DEFAULT_JOBS],
    locations: [...DEFAULT_LOCATIONS],
    applicants: JSON.parse(JSON.stringify(SAMPLE_APPLICANTS)),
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
  const fLoc = document.getElementById("filterLocation")
  const aJob = document.getElementById("appJob")
  const aLoc = document.getElementById("appLocation")
  const prevF = fLoc.value
  const prevJ = aJob.value
  const prevL = aLoc.value

  fLoc.innerHTML =
    `<option value="">すべての拠点</option>` +
    state.locations.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join("")
  aJob.innerHTML = state.jobs.map((j) => `<option value="${esc(j)}">${esc(j)}</option>`).join("")
  aLoc.innerHTML = state.locations
    .map((l) => `<option value="${esc(l)}">${esc(l)}</option>`)
    .join("")

  if (state.locations.includes(prevF)) fLoc.value = prevF
  if (state.jobs.includes(prevJ)) aJob.value = prevJ
  if (state.locations.includes(prevL)) aLoc.value = prevL
}

function renderKpis() {
  const total = state.applicants.length
  const uncontacted = state.applicants.filter((a) => a.status === "応募受付（未連絡）").length
  const scheduled = state.applicants.filter((a) => a.status === "面接予定").length
  const hired = state.applicants.filter((a) => a.status === "採用決定").length

  document.getElementById("kpiGrid").innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">応募者総数</div>
      <div class="kpi-value">${total}名</div>
      <div class="kpi-sub">${state.locations.length}拠点の合算</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">未連絡（要即レス）</div>
      <div class="kpi-value">${uncontacted}名</div>
      <div class="kpi-sub">当日中の返信推奨</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">面接予定</div>
      <div class="kpi-value">${scheduled}名</div>
      <div class="kpi-sub">リマインド確認</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">採用決定</div>
      <div class="kpi-value">${hired}名</div>
      <div class="kpi-sub">初出勤準備へ</div>
    </div>
  `
}

function renderList() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase()
  const st = document.getElementById("filterStatus").value
  const loc = document.getElementById("filterLocation").value

  const rows = state.applicants.filter((a) => {
    if (st && a.status !== st) return false
    if (loc && a.location !== loc) return false
    if (q) {
      const hay = [a.name, a.job, a.location, a.status, a.type, a.memo].join(" ").toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const box = document.getElementById("applicantList")
  if (!rows.length) {
    box.innerHTML = `<div class="empty-state">条件に一致する応募者がいません。条件を変えるか新規登録してください。</div>`
    return
  }

  box.innerHTML = rows
    .map(
      (a) => `
    <article class="app-card">
      <div class="card-head">
        <div>
          <h3 class="card-title">${esc(a.name)}</h3>
          <div class="card-sub">${esc(a.job)} ／ ${esc(a.location)}</div>
        </div>
        <span class="status-pill st-${esc(a.status)}">${esc(a.status)}</span>
      </div>
      <div class="meta-chips">
        <span class="chip">${esc(a.type)}</span>
        <span class="chip">TEL: ${esc(a.phone || "未記入")}</span>
        <span class="chip">面接: ${esc(a.interviewDate || "未定")} ${esc(a.interviewTime || "")}</span>
      </div>
      <div class="memo-box">${esc(a.memo || "メモなし")}</div>
      <div class="card-actions">
        <button type="button" class="btn-sub" data-edit="${esc(a.id)}">✏️ 日程・合否を更新</button>
        <button type="button" class="btn-danger" data-del="${esc(a.id)}">削除</button>
      </div>
    </article>
  `,
    )
    .join("")
}

function renderMasters() {
  document.getElementById("jobList").innerHTML = state.jobs
    .map(
      (j) =>
        `<li><span>${esc(j)}</span><button type="button" class="btn-danger" data-del-job="${esc(j)}">削除</button></li>`,
    )
    .join("")
  document.getElementById("locList").innerHTML = state.locations
    .map(
      (l) =>
        `<li><span>${esc(l)}</span><button type="button" class="btn-danger" data-del-loc="${esc(l)}">削除</button></li>`,
    )
    .join("")
}

function renderAll() {
  renderOptions()
  renderKpis()
  renderList()
  renderMasters()
}

function resetForm() {
  document.getElementById("applicantForm").reset()
  document.getElementById("appId").value = ""
  document.getElementById("formHeading").textContent = "求人応募者を新規登録"
  document.getElementById("btnSubmitForm").textContent = "応募者を保存する"
  document.getElementById("btnCancelEdit").style.display = "none"
}

function startEdit(id) {
  const a = state.applicants.find((x) => x.id === id)
  if (!a) return
  document.getElementById("appId").value = a.id
  document.getElementById("appName").value = a.name
  document.getElementById("appPhone").value = a.phone || ""
  document.getElementById("appJob").value = a.job
  document.getElementById("appLocation").value = a.location
  document.getElementById("appStatus").value = a.status
  document.getElementById("appType").value = a.type
  document.getElementById("appInterviewDate").value = a.interviewDate || ""
  document.getElementById("appInterviewTime").value = a.interviewTime || ""
  document.getElementById("appMemo").value = a.memo || ""
  document.getElementById("formHeading").textContent = `応募者情報を編集（${a.name}）`
  document.getElementById("btnSubmitForm").textContent = "変更を保存する"
  document.getElementById("btnCancelEdit").style.display = "inline-flex"
  switchTab("form")
}

document.querySelectorAll(".tab-btn").forEach((b) => {
  b.addEventListener("click", () => switchTab(b.dataset.tab))
})
document.getElementById("btnQuickAdd").addEventListener("click", () => {
  resetForm()
  switchTab("form")
})
document.getElementById("btnCancelEdit").addEventListener("click", resetForm)
document.getElementById("searchInput").addEventListener("input", renderList)
document.getElementById("filterStatus").addEventListener("change", renderList)
document.getElementById("filterLocation").addEventListener("change", renderList)

document.getElementById("applicantList").addEventListener("click", (e) => {
  const editId = e.target.dataset.edit
  const delId = e.target.dataset.del
  if (editId) startEdit(editId)
  if (delId) {
    const t = state.applicants.find((x) => x.id === delId)
    if (t && confirm(`応募者「${t.name}」を削除しますか？`)) {
      state.applicants = state.applicants.filter((x) => x.id !== delId)
      saveState()
      renderAll()
      showToast("応募者を削除しました")
    }
  }
})

document.getElementById("applicantForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = document.getElementById("appId").value
  const rec = {
    id: id || `aw-${Date.now()}`,
    name: document.getElementById("appName").value.trim(),
    phone: document.getElementById("appPhone").value.trim(),
    job: document.getElementById("appJob").value,
    location: document.getElementById("appLocation").value,
    status: document.getElementById("appStatus").value,
    type: document.getElementById("appType").value,
    interviewDate: document.getElementById("appInterviewDate").value,
    interviewTime: document.getElementById("appInterviewTime").value.trim(),
    memo: document.getElementById("appMemo").value.trim(),
  }
  if (id) {
    state.applicants = state.applicants.map((x) => (x.id === id ? rec : x))
    showToast("応募者情報を更新しました")
  } else {
    state.applicants.unshift(rec)
    showToast("応募者を登録しました")
  }
  saveState()
  resetForm()
  renderAll()
  switchTab("list")
})

document.getElementById("jobForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const v = document.getElementById("newJobName").value.trim()
  if (!v || state.jobs.includes(v)) return
  state.jobs.push(v)
  saveState()
  document.getElementById("newJobName").value = ""
  renderAll()
})

document.getElementById("locForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const v = document.getElementById("newLocName").value.trim()
  if (!v || state.locations.includes(v)) return
  state.locations.push(v)
  saveState()
  document.getElementById("newLocName").value = ""
  renderAll()
})

document.getElementById("jobList").addEventListener("click", (e) => {
  const v = e.target.dataset.delJob
  if (!v) return
  if (state.jobs.length <= 1) return alert("求人枠は最低1つ必要です。")
  state.jobs = state.jobs.filter((x) => x !== v)
  saveState()
  renderAll()
})

document.getElementById("locList").addEventListener("click", (e) => {
  const v = e.target.dataset.delLoc
  if (!v) return
  if (state.locations.length <= 1) return alert("拠点は最低1つ必要です。")
  state.locations = state.locations.filter((x) => x !== v)
  saveState()
  renderAll()
})

document.getElementById("btnExportCsv").addEventListener("click", () => {
  const head = [
    "氏名",
    "電話番号",
    "応募求人枠",
    "勤務拠点",
    "雇用形態",
    "ステータス",
    "面接日",
    "面接時刻・形式",
    "メモ",
  ]
  const rows = state.applicants.map((a) => [
    a.name,
    a.phone,
    a.job,
    a.location,
    a.type,
    a.status,
    a.interviewDate,
    a.interviewTime,
    a.memo,
  ])
  const csv =
    "\uFEFF" +
    [head, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  a.download = "airwork_daitai_applicants.csv"
  a.click()
  showToast("CSVをダウンロードしました")
})

document.getElementById("btnExportJson").addEventListener("click", () => {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
  )
  a.download = "airwork_daitai_backup.json"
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
      if (!p || !Array.isArray(p.applicants)) throw new Error("invalid")
      state = {
        jobs: Array.isArray(p.jobs) && p.jobs.length ? p.jobs : [...DEFAULT_JOBS],
        locations:
          Array.isArray(p.locations) && p.locations.length ? p.locations : [...DEFAULT_LOCATIONS],
        applicants: p.applicants,
      }
      saveState()
      renderAll()
      const n = document.getElementById("dataNotice")
      n.style.display = "block"
      n.textContent = `JSONから${state.applicants.length}件の応募者データを復元しました。`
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
    jobs: [...DEFAULT_JOBS],
    locations: [...DEFAULT_LOCATIONS],
    applicants: JSON.parse(JSON.stringify(SAMPLE_APPLICANTS)),
  }
  saveState()
  renderAll()
  showToast("サンプルデータを再投入しました")
})

document.getElementById("btnClearAll").addEventListener("click", () => {
  if (!confirm("全応募者データを削除しますか？")) return
  state.applicants = []
  saveState()
  renderAll()
  showToast("全データを初期化しました")
})

renderAll()
