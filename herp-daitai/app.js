const STORAGE_KEY = "joseg_herp_daitai_v1"

const DEFAULT_JOBS = [
  "Webエンジニア（自社開発）",
  "法人営業（アカウント担当）",
  "カスタマーサクセス",
  "バックオフィス・総務",
]

const DEFAULT_SOURCES = [
  "自社採用ページ",
  "Wantedly",
  "Green",
  "リファラル（社員紹介）",
  "人材紹介エージェント",
]

const SAMPLE_CANDIDATES = [
  {
    id: "cand-1",
    name: "山田 涼太",
    job: "Webエンジニア（自社開発）",
    stage: "最終面接",
    source: "Green",
    owner: "代表・開発リーダー",
    nextDate: "2026-12-05",
    rating: "◎ 強く推薦",
    email: "r.yamada@example.jp",
    memo: "TypeScript実務4年。業務改善ツール自作の経験が豊富で自社カルチャーにマッチ。最終面接で入社時期と年収レンジを確認。",
  },
  {
    id: "cand-2",
    name: "小林 絵里",
    job: "法人営業（アカウント担当）",
    stage: "一次面接",
    source: "Wantedly",
    owner: "営業部長（佐藤）",
    nextDate: "2026-12-04",
    rating: "○ 通過推奨",
    email: "e.kobayashi@example.jp",
    memo: "中小企業向けSaaS営業3年。ヒアリング力が丁寧。次回はロールプレイと残業・働き方の希望をすり合わせ。",
  },
  {
    id: "cand-3",
    name: "松本 拓海",
    job: "カスタマーサクセス",
    stage: "内定承諾待ち",
    source: "リファラル（社員紹介）",
    owner: "代表",
    nextDate: "2026-12-06",
    rating: "◎ 強く推薦",
    email: "t.matsumoto@example.jp",
    memo: "オファー面談完了。条件提示書を送付済み。現職の引き継ぎスケジュール確認後に承諾返答予定。",
  },
  {
    id: "cand-4",
    name: "森本 沙織",
    job: "バックオフィス・総務",
    stage: "書類選考",
    source: "自社採用ページ",
    owner: "総務主任（伊藤）",
    nextDate: "2026-12-04",
    rating: "○ 通過推奨",
    email: "s.morimoto@example.jp",
    memo: "労務・経理の補助経験5年。簿記2級保有。まずは30分のオンラインカジュアル面談を打診予定。",
  },
  {
    id: "cand-5",
    name: "加藤 健二",
    job: "Webエンジニア（自社開発）",
    stage: "カジュアル面談",
    source: "Wantedly",
    owner: "開発リーダー",
    nextDate: "2026-12-08",
    rating: "△ 要追加確認",
    email: "k.kato@example.jp",
    memo: "副業からの転職検討中。フルリモート希望とのことで、週1出社ルールとの折り合いを確認する必要あり。",
  },
  {
    id: "cand-6",
    name: "清水 優花",
    job: "法人営業（アカウント担当）",
    stage: "内定承諾",
    source: "人材紹介エージェント",
    owner: "代表",
    nextDate: "2027-01-05",
    rating: "◎ 強く推薦",
    email: "y.shimizu@example.jp",
    memo: "1月入社で承諾済み。PC手配・入社手続きをバックオフィスへ連携済み。",
  },
]

let state = loadState()

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.candidates)) {
        return {
          jobs: Array.isArray(parsed.jobs) && parsed.jobs.length ? parsed.jobs : [...DEFAULT_JOBS],
          sources:
            Array.isArray(parsed.sources) && parsed.sources.length
              ? parsed.sources
              : [...DEFAULT_SOURCES],
          candidates: parsed.candidates,
        }
      }
    }
  } catch {
    // fallback
  }
  return {
    jobs: [...DEFAULT_JOBS],
    sources: [...DEFAULT_SOURCES],
    candidates: JSON.parse(JSON.stringify(SAMPLE_CANDIDATES)),
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function escapeHtml(s) {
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
  const fJob = document.getElementById("filterJob")
  const cJob = document.getElementById("candJob")
  const cSrc = document.getElementById("candSource")
  const prevF = fJob.value
  const prevC = cJob.value
  const prevS = cSrc.value

  fJob.innerHTML =
    `<option value="">すべてのポジション</option>` +
    state.jobs.map((j) => `<option value="${escapeHtml(j)}">${escapeHtml(j)}</option>`).join("")
  cJob.innerHTML = state.jobs
    .map((j) => `<option value="${escapeHtml(j)}">${escapeHtml(j)}</option>`)
    .join("")
  cSrc.innerHTML = state.sources
    .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
    .join("")

  if (state.jobs.includes(prevF)) fJob.value = prevF
  if (state.jobs.includes(prevC)) cJob.value = prevC
  if (state.sources.includes(prevS)) cSrc.value = prevS
}

function renderKpis() {
  const total = state.candidates.length
  const active = state.candidates.filter(
    (c) => c.stage !== "見送り・辞退" && c.stage !== "内定承諾",
  ).length
  const finalOrOffer = state.candidates.filter(
    (c) => c.stage === "最終面接" || c.stage === "内定承諾待ち",
  ).length
  const accepted = state.candidates.filter((c) => c.stage === "内定承諾").length

  document.getElementById("kpiGrid").innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">全候補者数</div>
      <div class="kpi-value">${total}名</div>
      <div class="kpi-sub">${state.jobs.length}ポジション募集中</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">選考進行中</div>
      <div class="kpi-value">${active}名</div>
      <div class="kpi-sub">書類〜内定承諾待ち</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">最終・内定フェーズ</div>
      <div class="kpi-value">${finalOrOffer}名</div>
      <div class="kpi-sub">クロージング優先</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">内定承諾済み</div>
      <div class="kpi-value">${accepted}名</div>
      <div class="kpi-sub">入社準備へ連携</div>
    </div>
  `
}

function renderList() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase()
  const stage = document.getElementById("filterStage").value
  const job = document.getElementById("filterJob").value

  const rows = state.candidates.filter((c) => {
    if (stage && c.stage !== stage) return false
    if (job && c.job !== job) return false
    if (q) {
      const hay = [c.name, c.job, c.stage, c.source, c.owner, c.rating, c.memo]
        .join(" ")
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const box = document.getElementById("candidateList")
  if (!rows.length) {
    box.innerHTML = `<div class="empty-state">条件に一致する候補者がいません。検索条件を変更するか新規登録してください。</div>`
    return
  }

  box.innerHTML = rows
    .map(
      (c) => `
    <article class="cand-card">
      <div class="cand-head">
        <div>
          <h3 class="cand-name">${escapeHtml(c.name)}</h3>
          <div class="cand-meta">${escapeHtml(c.job)}</div>
        </div>
        <span class="stage-pill stage-${escapeHtml(c.stage)}">${escapeHtml(c.stage)}</span>
      </div>
      <div class="meta-chips">
        <span class="chip">経路: ${escapeHtml(c.source)}</span>
        <span class="chip">担当: ${escapeHtml(c.owner || "未割当")}</span>
        <span class="chip">評価: ${escapeHtml(c.rating)}</span>
        <span class="chip">次回予定: ${escapeHtml(c.nextDate || "未定")}</span>
      </div>
      <div class="memo-box">${escapeHtml(c.memo || "評価コメント未記入")}</div>
      <div class="card-actions">
        <button type="button" class="btn-sub" data-edit="${escapeHtml(c.id)}">✏️ 進捗・評価を更新</button>
        <button type="button" class="btn-danger" data-del="${escapeHtml(c.id)}">削除</button>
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
        `<li><span>${escapeHtml(j)}</span><button type="button" class="btn-danger" data-del-job="${escapeHtml(j)}">削除</button></li>`,
    )
    .join("")
  document.getElementById("sourceList").innerHTML = state.sources
    .map(
      (s) =>
        `<li><span>${escapeHtml(s)}</span><button type="button" class="btn-danger" data-del-src="${escapeHtml(s)}">削除</button></li>`,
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
  document.getElementById("candidateForm").reset()
  document.getElementById("candId").value = ""
  document.getElementById("formHeading").textContent = "採用候補者を新規登録"
  document.getElementById("btnSubmitForm").textContent = "候補者を保存する"
  document.getElementById("btnCancelEdit").style.display = "none"
}

function startEdit(id) {
  const c = state.candidates.find((x) => x.id === id)
  if (!c) return
  document.getElementById("candId").value = c.id
  document.getElementById("candName").value = c.name
  document.getElementById("candJob").value = c.job
  document.getElementById("candStage").value = c.stage
  document.getElementById("candSource").value = c.source
  document.getElementById("candOwner").value = c.owner || ""
  document.getElementById("candNextDate").value = c.nextDate || ""
  document.getElementById("candRating").value = c.rating || "○ 通過推奨"
  document.getElementById("candEmail").value = c.email || ""
  document.getElementById("candMemo").value = c.memo || ""
  document.getElementById("formHeading").textContent = `候補者情報を編集（${c.name}）`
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
document.getElementById("filterStage").addEventListener("change", renderList)
document.getElementById("filterJob").addEventListener("change", renderList)

document.getElementById("candidateList").addEventListener("click", (e) => {
  const editId = e.target.dataset.edit
  const delId = e.target.dataset.del
  if (editId) startEdit(editId)
  if (delId) {
    const t = state.candidates.find((x) => x.id === delId)
    if (t && confirm(`候補者「${t.name}」を削除しますか？`)) {
      state.candidates = state.candidates.filter((x) => x.id !== delId)
      saveState()
      renderAll()
      showToast("候補者を削除しました")
    }
  }
})

document.getElementById("candidateForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = document.getElementById("candId").value
  const rec = {
    id: id || `cand-${Date.now()}`,
    name: document.getElementById("candName").value.trim(),
    job: document.getElementById("candJob").value,
    stage: document.getElementById("candStage").value,
    source: document.getElementById("candSource").value,
    owner: document.getElementById("candOwner").value.trim(),
    nextDate: document.getElementById("candNextDate").value,
    rating: document.getElementById("candRating").value,
    email: document.getElementById("candEmail").value.trim(),
    memo: document.getElementById("candMemo").value.trim(),
  }
  if (id) {
    state.candidates = state.candidates.map((x) => (x.id === id ? rec : x))
    showToast("候補者情報を更新しました")
  } else {
    state.candidates.unshift(rec)
    showToast("新しい候補者を登録しました")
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
  showToast(`ポジション「${v}」を追加しました`)
})

document.getElementById("sourceForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const v = document.getElementById("newSourceName").value.trim()
  if (!v || state.sources.includes(v)) return
  state.sources.push(v)
  saveState()
  document.getElementById("newSourceName").value = ""
  renderAll()
  showToast(`媒体「${v}」を追加しました`)
})

document.getElementById("jobList").addEventListener("click", (e) => {
  const v = e.target.dataset.delJob
  if (!v) return
  if (state.jobs.length <= 1) return alert("募集ポジションは最低1つ必要です。")
  state.jobs = state.jobs.filter((x) => x !== v)
  saveState()
  renderAll()
})

document.getElementById("sourceList").addEventListener("click", (e) => {
  const v = e.target.dataset.delSrc
  if (!v) return
  if (state.sources.length <= 1) return alert("応募経路は最低1つ必要です。")
  state.sources = state.sources.filter((x) => x !== v)
  saveState()
  renderAll()
})

document.getElementById("btnExportCsv").addEventListener("click", () => {
  const head = [
    "氏名",
    "応募ポジション",
    "選考ステージ",
    "応募経路",
    "担当面接官",
    "次回予定日",
    "現場評価",
    "メール",
    "評価コメント",
  ]
  const rows = state.candidates.map((c) => [
    c.name,
    c.job,
    c.stage,
    c.source,
    c.owner,
    c.nextDate,
    c.rating,
    c.email,
    c.memo,
  ])
  const csv =
    "\uFEFF" +
    [head, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  a.download = "herp_daitai_candidates.csv"
  a.click()
  showToast("CSVをダウンロードしました")
})

document.getElementById("btnExportJson").addEventListener("click", () => {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
  )
  a.download = "herp_daitai_backup.json"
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
      if (!p || !Array.isArray(p.candidates)) throw new Error("invalid")
      state = {
        jobs: Array.isArray(p.jobs) && p.jobs.length ? p.jobs : [...DEFAULT_JOBS],
        sources: Array.isArray(p.sources) && p.sources.length ? p.sources : [...DEFAULT_SOURCES],
        candidates: p.candidates,
      }
      saveState()
      renderAll()
      const n = document.getElementById("dataNotice")
      n.style.display = "block"
      n.textContent = `JSONから${state.candidates.length}件の候補者データを復元しました。`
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
    sources: [...DEFAULT_SOURCES],
    candidates: JSON.parse(JSON.stringify(SAMPLE_CANDIDATES)),
  }
  saveState()
  renderAll()
  showToast("サンプルデータを再投入しました")
})

document.getElementById("btnClearAll").addEventListener("click", () => {
  if (!confirm("全候補者データを削除しますか？")) return
  state.candidates = []
  saveState()
  renderAll()
  showToast("全データを初期化しました")
})

renderAll()
