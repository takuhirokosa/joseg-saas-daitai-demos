const STORAGE_KEY = "joseg_kaonavi_daitai_v1"

const DEFAULT_DEPTS = ["営業部", "制作・開発部", "カスタマーサポート", "バックオフィス"]
const DEFAULT_SKILLS = [
  "法人営業",
  "見積・提案書作成",
  "Excel・集計",
  "Web制作",
  "AI業務活用",
  "顧客対応",
  "労務・経理",
  "OJT指導",
]

const SAMPLE_EMPLOYEES = [
  {
    id: "emp-1",
    code: "EMP-001",
    name: "佐藤 健太",
    dept: "営業部",
    role: "営業リーダー",
    joinDate: "2022-04-01",
    grade: "S",
    last1on1: "2026-11-26",
    condition: "好調",
    skills: ["法人営業", "見積・提案書作成", "OJT指導"],
    goal: "下半期の新規粗利120%達成と新人2名の独り立ち支援",
    memo: "大型案件の提案構成をレビュー。商談録画の振り返りが効果的だった。次回は新人同行のフィードバック方法をすり合わせ。",
  },
  {
    id: "emp-2",
    code: "EMP-002",
    name: "高橋 美咲",
    dept: "制作・開発部",
    role: "Webディレクター",
    joinDate: "2023-07-01",
    grade: "A",
    last1on1: "2026-11-28",
    condition: "安定",
    skills: ["Web制作", "AI業務活用", "顧客対応"],
    goal: "LP制作のリードタイムを平均10日から6日へ短縮",
    memo: "AI活用で構成案作成が半減。クライアント確認の差し戻しを減らすため初回ヒアリングシートを改訂中。",
  },
  {
    id: "emp-3",
    code: "EMP-003",
    name: "鈴木 大輔",
    dept: "カスタマーサポート",
    role: "CS担当",
    joinDate: "2024-02-01",
    grade: "B",
    last1on1: "2026-11-18",
    condition: "やや疲れ",
    skills: ["顧客対応", "Excel・集計"],
    goal: "よくある問い合わせFAQを30件整備し一次解決率を80%へ",
    memo: "月末の問い合わせ集中で残業が増え気味。定型返信テンプレをAIで下書き化する仕組みを来週一緒にテスト予定。",
  },
  {
    id: "emp-4",
    code: "EMP-004",
    name: "伊藤 陽子",
    dept: "バックオフィス",
    role: "総務・経理主任",
    joinDate: "2021-10-01",
    grade: "A",
    last1on1: "2026-11-25",
    condition: "安定",
    skills: ["労務・経理", "Excel・集計", "AI業務活用"],
    goal: "月次締め作業を営業日5日以内から3日以内へ短縮",
    memo: "請求書照合のチェックリスト化が完了。年末調整の社内案内テンプレも整備済みで順調。",
  },
  {
    id: "emp-5",
    code: "EMP-005",
    name: "渡辺 翔",
    dept: "営業部",
    role: "インサイドセールス",
    joinDate: "2025-04-01",
    grade: "B",
    last1on1: "2026-11-10",
    condition: "要面談",
    skills: ["法人営業", "顧客対応"],
    goal: "月間有効商談数15件の安定化",
    memo: "架電トークの冒頭で詰まる悩みあり。来週月曜にロールプレイとトークスクリプト見直しを実施予定。",
  },
  {
    id: "emp-6",
    code: "EMP-006",
    name: "中村 彩香",
    dept: "制作・開発部",
    role: "フロントエンド担当",
    joinDate: "2024-09-01",
    grade: "A",
    last1on1: "2026-11-29",
    condition: "好調",
    skills: ["Web制作", "AI業務活用", "OJT指導"],
    goal: "社内業務ツールのプロトタイプを月2本ペースで構築",
    memo: "バイブコーディングで社内日報ツールを2日で試作。他部署からの要望整理ルールを一緒に決める。",
  },
]

let state = loadState()

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.employees)) {
        return {
          depts:
            Array.isArray(parsed.depts) && parsed.depts.length ? parsed.depts : [...DEFAULT_DEPTS],
          skills:
            Array.isArray(parsed.skills) && parsed.skills.length
              ? parsed.skills
              : [...DEFAULT_SKILLS],
          employees: parsed.employees,
        }
      }
    }
  } catch {
    // fallback
  }
  return {
    depts: [...DEFAULT_DEPTS],
    skills: [...DEFAULT_SKILLS],
    employees: JSON.parse(JSON.stringify(SAMPLE_EMPLOYEES)),
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function showToast(msg) {
  const el = document.getElementById("toast")
  el.textContent = msg
  el.classList.add("show")
  clearTimeout(showToast._timer)
  showToast._timer = setTimeout(() => el.classList.remove("show"), 2200)
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const active = b.dataset.tab === tabId
    b.classList.toggle("active", active)
    b.setAttribute("aria-selected", active ? "true" : "false")
  })
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabId}`)
  })
}

function renderDeptOptions() {
  const filterDept = document.getElementById("filterDept")
  const empDept = document.getElementById("empDept")
  const prevFilter = filterDept.value
  const prevEmp = empDept.value

  filterDept.innerHTML =
    `<option value="">すべての部署</option>` +
    state.depts.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("")
  empDept.innerHTML = state.depts
    .map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`)
    .join("")

  if (state.depts.includes(prevFilter)) filterDept.value = prevFilter
  if (state.depts.includes(prevEmp)) empDept.value = prevEmp
}

function renderKpis() {
  const total = state.employees.length
  const highGrade = state.employees.filter((e) => e.grade === "S" || e.grade === "A").length
  const needCare = state.employees.filter(
    (e) => e.condition === "要面談" || e.condition === "やや疲れ",
  ).length
  const skillSet = new Set(state.employees.flatMap((e) => e.skills || []))

  document.getElementById("kpiGrid").innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">登録社員数</div>
      <div class="kpi-value">${total}名</div>
      <div class="kpi-sub">${state.depts.length}部署で運用中</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">S / A 評価メンバー</div>
      <div class="kpi-value">${highGrade}名</div>
      <div class="kpi-sub">全体の${total ? Math.round((highGrade / total) * 100) : 0}%</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">フォロー優先（疲れ/要面談）</div>
      <div class="kpi-value">${needCare}名</div>
      <div class="kpi-sub">早めの1on1推奨</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">把握済みスキル種類</div>
      <div class="kpi-value">${skillSet.size}種</div>
      <div class="kpi-sub">配置・育成の判断材料</div>
    </div>
  `
}

function renderList() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase()
  const dept = document.getElementById("filterDept").value
  const grade = document.getElementById("filterGrade").value

  const filtered = state.employees.filter((e) => {
    if (dept && e.dept !== dept) return false
    if (grade && e.grade !== grade) return false
    if (q) {
      const hay = [e.name, e.code, e.dept, e.role, ...(e.skills || []), e.goal, e.memo]
        .join(" ")
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const container = document.getElementById("recordList")
  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state">条件に一致する社員カルテがありません。検索条件を変えるか、新規登録してください。</div>`
    return
  }

  container.innerHTML = filtered
    .map((e) => {
      const initial = (e.name || "社").trim().charAt(0)
      const skillsHtml = (e.skills || [])
        .map((s) => `<span class="skill-tag">${escapeHtml(s)}</span>`)
        .join("")
      return `
        <article class="emp-card">
          <div class="emp-head">
            <div class="emp-title-wrap">
              <div class="avatar">${escapeHtml(initial)}</div>
              <div>
                <h3 class="emp-name">${escapeHtml(e.name)}</h3>
                <div class="emp-meta">${escapeHtml(e.code || "-")} ／ ${escapeHtml(e.dept)} ／ ${escapeHtml(e.role || "担当")}</div>
              </div>
            </div>
            <div class="badges-right">
              <span class="grade-badge grade-${escapeHtml(e.grade)}">評価 ${escapeHtml(e.grade)}</span>
              <span class="cond-badge cond-${escapeHtml(e.condition)}">${escapeHtml(e.condition)}</span>
            </div>
          </div>
          <div class="skill-tags">${skillsHtml || '<span class="emp-meta">スキル未登録</span>'}</div>
          <div class="emp-box">
            <div><strong>今期目標：</strong>${escapeHtml(e.goal || "未設定")}</div>
            <div style="margin-top:4px;"><strong>直近1on1（${escapeHtml(e.last1on1 || "未実施")}）：</strong>${escapeHtml(e.memo || "記録なし")}</div>
          </div>
          <div class="card-actions">
            <button type="button" class="btn-sub" data-edit="${escapeHtml(e.id)}">✏️ 編集・1on1追記</button>
            <button type="button" class="btn-danger" data-del="${escapeHtml(e.id)}">削除</button>
          </div>
        </article>
      `
    })
    .join("")
}

function renderMasters() {
  document.getElementById("deptList").innerHTML = state.depts
    .map(
      (d) => `
    <li>
      <span>${escapeHtml(d)}</span>
      <button type="button" class="btn-danger" data-del-dept="${escapeHtml(d)}">削除</button>
    </li>`,
    )
    .join("")

  document.getElementById("skillList").innerHTML = state.skills
    .map(
      (s) => `
    <li>
      <span>${escapeHtml(s)}</span>
      <button type="button" class="btn-danger" data-del-skill="${escapeHtml(s)}">削除</button>
    </li>`,
    )
    .join("")
}

function renderAll() {
  renderDeptOptions()
  renderKpis()
  renderList()
  renderMasters()
}

function startEdit(id) {
  const emp = state.employees.find((e) => e.id === id)
  if (!emp) return
  document.getElementById("empId").value = emp.id
  document.getElementById("empName").value = emp.name
  document.getElementById("empCode").value = emp.code || ""
  document.getElementById("empDept").value = emp.dept
  document.getElementById("empRole").value = emp.role || ""
  document.getElementById("empJoinDate").value = emp.joinDate || ""
  document.getElementById("empGrade").value = emp.grade || "B"
  document.getElementById("empLast1on1").value = emp.last1on1 || ""
  document.getElementById("empCondition").value = emp.condition || "安定"
  document.getElementById("empSkills").value = (emp.skills || []).join(", ")
  document.getElementById("empGoal").value = emp.goal || ""
  document.getElementById("emp1on1Memo").value = emp.memo || ""
  document.getElementById("formHeading").textContent = `社員カルテを編集（${emp.name}）`
  document.getElementById("btnSubmitForm").textContent = "変更を保存する"
  document.getElementById("btnCancelEdit").style.display = "inline-flex"
  switchTab("form")
}

function resetFormMode() {
  document.getElementById("employeeForm").reset()
  document.getElementById("empId").value = ""
  document.getElementById("formHeading").textContent = "社員カルテを新規登録"
  document.getElementById("btnSubmitForm").textContent = "カルテを保存する"
  document.getElementById("btnCancelEdit").style.display = "none"
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab))
})

document.getElementById("btnQuickAdd").addEventListener("click", () => {
  resetFormMode()
  switchTab("form")
})

document.getElementById("btnCancelEdit").addEventListener("click", resetFormMode)
document.getElementById("searchInput").addEventListener("input", renderList)
document.getElementById("filterDept").addEventListener("change", renderList)
document.getElementById("filterGrade").addEventListener("change", renderList)

document.getElementById("recordList").addEventListener("click", (e) => {
  const editId = e.target.dataset.edit
  const delId = e.target.dataset.del
  if (editId) startEdit(editId)
  if (delId) {
    const target = state.employees.find((x) => x.id === delId)
    if (target && confirm(`「${target.name}」のカルテを削除しますか？`)) {
      state.employees = state.employees.filter((x) => x.id !== delId)
      saveState()
      renderAll()
      showToast("社員カルテを削除しました")
    }
  }
})

document.getElementById("employeeForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = document.getElementById("empId").value
  const skills = document
    .getElementById("empSkills")
    .value.split(/[,、]/)
    .map((s) => s.trim())
    .filter(Boolean)

  const record = {
    id: id || `emp-${Date.now()}`,
    code: document.getElementById("empCode").value.trim(),
    name: document.getElementById("empName").value.trim(),
    dept: document.getElementById("empDept").value,
    role: document.getElementById("empRole").value.trim(),
    joinDate: document.getElementById("empJoinDate").value,
    grade: document.getElementById("empGrade").value,
    last1on1: document.getElementById("empLast1on1").value,
    condition: document.getElementById("empCondition").value,
    skills,
    goal: document.getElementById("empGoal").value.trim(),
    memo: document.getElementById("emp1on1Memo").value.trim(),
  }

  if (id) {
    state.employees = state.employees.map((x) => (x.id === id ? record : x))
    showToast("社員カルテを更新しました")
  } else {
    state.employees.unshift(record)
    showToast("新しい社員カルテを登録しました")
  }
  saveState()
  resetFormMode()
  renderAll()
  switchTab("list")
})

document.getElementById("deptForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const val = document.getElementById("newDeptName").value.trim()
  if (!val || state.depts.includes(val)) return
  state.depts.push(val)
  saveState()
  document.getElementById("newDeptName").value = ""
  renderAll()
  showToast(`部署「${val}」を追加しました`)
})

document.getElementById("skillForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const val = document.getElementById("newSkillName").value.trim()
  if (!val || state.skills.includes(val)) return
  state.skills.push(val)
  saveState()
  document.getElementById("newSkillName").value = ""
  renderAll()
  showToast(`スキル「${val}」を追加しました`)
})

document.getElementById("deptList").addEventListener("click", (e) => {
  const val = e.target.dataset.delDept
  if (!val) return
  if (state.depts.length <= 1) {
    alert("部署は最低1つ必要です。")
    return
  }
  state.depts = state.depts.filter((d) => d !== val)
  saveState()
  renderAll()
  showToast(`部署「${val}」を削除しました`)
})

document.getElementById("skillList").addEventListener("click", (e) => {
  const val = e.target.dataset.delSkill
  if (!val) return
  state.skills = state.skills.filter((s) => s !== val)
  saveState()
  renderAll()
  showToast(`スキル「${val}」を削除しました`)
})

document.getElementById("btnExportCsv").addEventListener("click", () => {
  const headers = [
    "社員番号",
    "氏名",
    "部署",
    "役職・職種",
    "入社日",
    "評価ランク",
    "コンディション",
    "直近1on1日",
    "保有スキル",
    "今期目標",
    "1on1メモ",
  ]
  const rows = state.employees.map((e) => [
    e.code,
    e.name,
    e.dept,
    e.role,
    e.joinDate,
    e.grade,
    e.condition,
    e.last1on1,
    (e.skills || []).join(" / "),
    e.goal,
    e.memo,
  ])
  const csv =
    "\uFEFF" +
    [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = "kaonavi_daitai_employees.csv"
  a.click()
  showToast("CSVファイルをダウンロードしました")
})

document.getElementById("btnExportJson").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = "kaonavi_daitai_backup.json"
  a.click()
  showToast("JSONバックアップを保存しました")
})

document.getElementById("inputImportJson").addEventListener("change", (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result))
      if (!parsed || !Array.isArray(parsed.employees)) throw new Error("invalid")
      state = {
        depts:
          Array.isArray(parsed.depts) && parsed.depts.length ? parsed.depts : [...DEFAULT_DEPTS],
        skills:
          Array.isArray(parsed.skills) && parsed.skills.length
            ? parsed.skills
            : [...DEFAULT_SKILLS],
        employees: parsed.employees,
      }
      saveState()
      renderAll()
      const notice = document.getElementById("dataNotice")
      notice.style.display = "block"
      notice.textContent = `JSONから${state.employees.length}件の社員カルテを復元しました。`
      showToast("バックアップを復元しました")
    } catch {
      alert("JSONファイルの形式が正しくありません。")
    }
  }
  reader.readAsText(file)
  e.target.value = ""
})

document.getElementById("btnResetSample").addEventListener("click", () => {
  if (!confirm("サンプルデータ（6名分）を再投入しますか？現在のデータは上書きされます。")) return
  state = {
    depts: [...DEFAULT_DEPTS],
    skills: [...DEFAULT_SKILLS],
    employees: JSON.parse(JSON.stringify(SAMPLE_EMPLOYEES)),
  }
  saveState()
  renderAll()
  showToast("サンプルデータを再投入しました")
})

document.getElementById("btnClearAll").addEventListener("click", () => {
  if (!confirm("すべての社員カルテデータを削除しますか？この操作は取り消せません。")) return
  state.employees = []
  saveState()
  renderAll()
  showToast("全データを初期化しました")
})

renderAll()
