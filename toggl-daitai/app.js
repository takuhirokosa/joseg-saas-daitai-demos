;(() => {
  const STORAGE_KEY = "joseg_toggl_daitai_v1"

  const DEFAULT_DATA = {
    projects: [
      { id: "p1", name: "A社 業務アプリ開発", hourlyRate: 8000, budgetHours: 30 },
      { id: "p2", name: "B社 LP改善・月次保守", hourlyRate: 6000, budgetHours: 15 },
      { id: "p3", name: "C社 コンサル・定例支援", hourlyRate: 10000, budgetHours: 10 },
      { id: "p4", name: "社内管理・営業準備", hourlyRate: 0, budgetHours: 12 },
    ],
    entries: [
      {
        id: "e1",
        date: "2026-12-03",
        projectId: "p1",
        task: "顧客台帳画面のCSV出力機能と検索フィルタ実装",
        member: "佐々木 悠",
        minutes: 150,
        billable: true,
        memo: "Excel文字化け対策（BOM付与）まで確認済み",
      },
      {
        id: "e2",
        date: "2026-12-03",
        projectId: "p2",
        task: "スマホ表示のCTAボタン改修とアクセス確認",
        member: "森田 恵",
        minutes: 90,
        billable: true,
        memo: "12月保守枠内で対応",
      },
      {
        id: "e3",
        date: "2026-12-02",
        projectId: "p3",
        task: "月次定例ミーティング＆次月施策メモ作成",
        member: "佐々木 悠",
        minutes: 120,
        billable: true,
        memo: "議事録を先方チャットへ共有完了",
      },
      {
        id: "e4",
        date: "2026-12-02",
        projectId: "p4",
        task: "11月分の請求書発行と入金消込チェック",
        member: "森田 恵",
        minutes: 75,
        billable: false,
        memo: "社内経理ルーチン",
      },
      {
        id: "e5",
        date: "2026-12-01",
        projectId: "p1",
        task: "要件ヒアリングと画面モックアップ修正",
        member: "佐々木 悠",
        minutes: 180,
        billable: true,
        memo: "先方承認取得済み",
      },
    ],
  }

  let state = loadState()
  let timerStart = null
  let timerInterval = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.entries) || !Array.isArray(parsed.projects)) {
        return structuredClone(DEFAULT_DATA)
      }
      return parsed
    } catch {
      return structuredClone(DEFAULT_DATA)
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(showToast._t)
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2200)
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
      b.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === tabId)
    })
  }

  function fmtMin(mins) {
    const h = Math.floor(mins / 60)
    const m = Math.round(mins % 60)
    return `${h}時間${String(m).padStart(2, "0")}分`
  }

  function fmtYen(v) {
    return `¥${Math.round(v).toLocaleString("ja-JP")}`
  }

  function renderOptions() {
    const opts = state.projects
      .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`)
      .join("")
    ;["timerProject", "fProject"].forEach((id) => {
      const el = document.getElementById(id)
      const prev = el.value
      el.innerHTML = opts
      if (prev) el.value = prev
    })
    const fp = document.getElementById("filterProject")
    const prevFp = fp.value
    fp.innerHTML = `<option value="">すべての案件</option>${opts}`
    fp.value = prevFp
  }

  function renderKpis() {
    const projMap = Object.fromEntries(state.projects.map((p) => [p.id, p]))
    const totalMin = state.entries.reduce((s, e) => s + Number(e.minutes || 0), 0)
    const billMin = state.entries
      .filter((e) => e.billable)
      .reduce((s, e) => s + Number(e.minutes || 0), 0)
    const billYen = state.entries.reduce((s, e) => {
      if (!e.billable) return s
      const rate = projMap[e.projectId]?.hourlyRate || 0
      return s + (Number(e.minutes || 0) / 60) * rate
    }, 0)
    const effRate = totalMin > 0 ? billYen / (totalMin / 60) : 0
    const billRatio = totalMin > 0 ? Math.round((billMin / totalMin) * 100) : 0

    document.getElementById("kpiGrid").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">合計稼働時間</div>
        <div class="kpi-value">${(totalMin / 60).toFixed(1)}h</div>
        <div class="kpi-sub">請求対象比率 ${billRatio}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">請求換算金額</div>
        <div class="kpi-value">${fmtYen(billYen)}</div>
        <div class="kpi-sub">請求対象ログ合計</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">平均実効時給</div>
        <div class="kpi-value">${fmtYen(effRate)}/h</div>
        <div class="kpi-sub">社内業務込みの実効値</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">記録件数</div>
        <div class="kpi-value">${state.entries.length}件</div>
        <div class="kpi-sub">対象案件 ${state.projects.length}件</div>
      </div>
    `
  }

  function renderLogs() {
    const pFilter = document.getElementById("filterProject").value
    const bFilter = document.getElementById("filterBillable").value
    const q = document.getElementById("filterSearch").value.trim().toLowerCase()
    const projMap = Object.fromEntries(state.projects.map((p) => [p.id, p]))

    const filtered = state.entries.filter((e) => {
      if (pFilter && e.projectId !== pFilter) return false
      if (bFilter && String(e.billable) !== bFilter) return false
      if (q && !`${e.task} ${e.member} ${e.memo}`.toLowerCase().includes(q)) return false
      return true
    })

    const container = document.getElementById("logContainer")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する稼働ログがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((e) => {
        const proj = projMap[e.projectId] || { name: "未分類", hourlyRate: 0 }
        const yen = e.billable ? (Number(e.minutes || 0) / 60) * proj.hourlyRate : 0
        return `
          <div class="log-card">
            <div class="log-main">
              <div class="log-top">
                <span class="pill pill-proj">${escapeHtml(proj.name)}</span>
                <span class="pill ${e.billable ? "pill-bill" : "pill-nonbill"}">${e.billable ? "請求対象" : "社内・非請求"}</span>
                <span class="header-meta">📅 ${escapeHtml(e.date)} ／ 👤 ${escapeHtml(e.member)}</span>
              </div>
              <div class="log-title">${escapeHtml(e.task)}</div>
              ${e.memo ? `<div class="log-meta">${escapeHtml(e.memo)}</div>` : ""}
            </div>
            <div class="log-right">
              <div class="amount-box">
                <div class="dur-val">${fmtMin(e.minutes)}</div>
                <div class="yen-val">${e.billable ? fmtYen(yen) : "非請求"}</div>
              </div>
              <div class="row-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-edit="${escapeHtml(e.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(e.id)}">削除</button>
              </div>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderProjects() {
    document.getElementById("projectSummary").innerHTML = state.projects
      .map((p) => {
        const mins = state.entries
          .filter((e) => e.projectId === p.id)
          .reduce((s, e) => s + Number(e.minutes || 0), 0)
        const hours = mins / 60
        const yen = state.entries
          .filter((e) => e.projectId === p.id && e.billable)
          .reduce((s, e) => s + (Number(e.minutes || 0) / 60) * p.hourlyRate, 0)
        const pct = p.budgetHours > 0 ? Math.min(100, Math.round((hours / p.budgetHours) * 100)) : 0
        const over = p.budgetHours > 0 && hours > p.budgetHours
        return `
          <div class="proj-card">
            <div class="log-main">
              <div class="log-title">${escapeHtml(p.name)}</div>
              <div class="log-meta">
                設定単価: ${fmtYen(p.hourlyRate)}/h ／ 稼働: <strong>${hours.toFixed(1)}h</strong> / 予算 ${p.budgetHours}h ／ 請求換算: <strong>${fmtYen(yen)}</strong>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${over ? "over" : ""}" style="width:${pct}%"></div>
              </div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-del-proj="${escapeHtml(p.id)}">削除</button>
          </div>
        `
      })
      .join("")
  }

  function renderAll() {
    renderOptions()
    renderKpis()
    renderLogs()
    renderProjects()
  }

  function resetForm() {
    document.getElementById("editId").value = ""
    document.getElementById("formHeading").textContent = "稼働時間の手動記録"
    document.getElementById("btnSave").textContent = "稼働ログを保存する"
    document.getElementById("btnCancelEdit").classList.add("hidden")
    document.getElementById("entryForm").reset()
    document.getElementById("fDate").value = new Date().toISOString().slice(0, 10)
    document.getElementById("fMember").value = "佐々木 悠"
  }

  function updateClock() {
    if (!timerStart) return
    const sec = Math.floor((Date.now() - timerStart) / 1000)
    const hh = String(Math.floor(sec / 3600)).padStart(2, "0")
    const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, "0")
    const ss = String(sec % 60).padStart(2, "0")
    document.getElementById("timerDisplay").textContent = `${hh}:${mm}:${ss}`
  }

  document.getElementById("btnToggleTimer").addEventListener("click", () => {
    const btn = document.getElementById("btnToggleTimer")
    if (!timerStart) {
      timerStart = Date.now()
      btn.textContent = "■ 停止して記録"
      btn.classList.remove("btn-primary")
      btn.classList.add("btn-running")
      timerInterval = setInterval(updateClock, 500)
      showToast("タイマー計測を開始しました")
    } else {
      clearInterval(timerInterval)
      const elapsedSec = Math.max(60, Math.round((Date.now() - timerStart) / 1000))
      const mins = Math.max(1, Math.round(elapsedSec / 60))
      const task = document.getElementById("timerTask").value.trim() || "タイマー計測作業"
      state.entries.unshift({
        id: `e_${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        projectId: document.getElementById("timerProject").value,
        task,
        member: "佐々木 悠",
        minutes: mins,
        billable: document.getElementById("timerBillable").value === "true",
        memo: "タイマーから自動記録",
      })
      timerStart = null
      document.getElementById("timerDisplay").textContent = "00:00:00"
      document.getElementById("timerTask").value = ""
      btn.textContent = "▶ 計測開始"
      btn.classList.remove("btn-running")
      btn.classList.add("btn-primary")
      saveState()
      renderAll()
      showToast(`${mins}分の稼働ログを記録しました`)
    }
  })

  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.dataset.tab))
  })
  ;["filterProject", "filterBillable", "filterSearch"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderLogs)
    document.getElementById(id).addEventListener("change", renderLogs)
  })

  document.getElementById("btnQuickManual").addEventListener("click", () => {
    resetForm()
    switchTab("tab2")
  })

  document.getElementById("btnCancelEdit").addEventListener("click", () => {
    resetForm()
    switchTab("tab1")
  })

  document.getElementById("logContainer").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-edit]")
    if (ed) {
      const entry = state.entries.find((x) => x.id === ed.dataset.edit)
      if (!entry) return
      document.getElementById("editId").value = entry.id
      document.getElementById("fDate").value = entry.date
      document.getElementById("fProject").value = entry.projectId
      document.getElementById("fTask").value = entry.task
      document.getElementById("fMember").value = entry.member
      document.getElementById("fMinutes").value = entry.minutes
      document.getElementById("fBillable").value = String(entry.billable)
      document.getElementById("fMemo").value = entry.memo || ""
      document.getElementById("formHeading").textContent = "稼働ログの編集"
      document.getElementById("btnSave").textContent = "変更を保存する"
      document.getElementById("btnCancelEdit").classList.remove("hidden")
      switchTab("tab2")
      return
    }
    const del = e.target.closest("[data-del]")
    if (del) {
      if (!confirm("この稼働ログを削除しますか？")) return
      state.entries = state.entries.filter((x) => x.id !== del.dataset.del)
      saveState()
      renderAll()
      showToast("稼働ログを削除しました")
    }
  })

  document.getElementById("entryForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("editId").value
    const payload = {
      id: editId || `e_${Date.now()}`,
      date: document.getElementById("fDate").value,
      projectId: document.getElementById("fProject").value,
      task: document.getElementById("fTask").value.trim(),
      member: document.getElementById("fMember").value.trim(),
      minutes: Number(document.getElementById("fMinutes").value || 0),
      billable: document.getElementById("fBillable").value === "true",
      memo: document.getElementById("fMemo").value.trim(),
    }
    if (editId) {
      state.entries = state.entries.map((x) => (x.id === editId ? payload : x))
      showToast("稼働ログを更新しました")
    } else {
      state.entries.unshift(payload)
      showToast("稼働ログを保存しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("tab1")
  })

  document.getElementById("projectForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("newProjName").value.trim()
    const hourlyRate = Number(document.getElementById("newProjRate").value || 0)
    const budgetHours = Number(document.getElementById("newProjBudget").value || 10)
    if (!name) return
    state.projects.push({ id: `p_${Date.now()}`, name, hourlyRate, budgetHours })
    document.getElementById("newProjName").value = ""
    saveState()
    renderAll()
    showToast("案件を追加しました")
  })

  document.getElementById("projectSummary").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-proj]")
    if (!btn) return
    if (state.projects.length <= 1) return alert("最低1つの案件が必要です。")
    if (!confirm("この案件を削除しますか？")) return
    state.projects = state.projects.filter((p) => p.id !== btn.dataset.delProj)
    saveState()
    renderAll()
  })

  document.getElementById("btnExportCsv").addEventListener("click", () => {
    const projMap = Object.fromEntries(state.projects.map((p) => [p.id, p]))
    const header = [
      "作業日",
      "案件名",
      "作業内容",
      "担当者",
      "作業時間(分)",
      "請求区分",
      "換算金額(円)",
      "メモ",
    ]
    const rows = state.entries.map((e) => {
      const p = projMap[e.projectId] || { name: "", hourlyRate: 0 }
      const yen = e.billable ? Math.round((Number(e.minutes || 0) / 60) * p.hourlyRate) : 0
      return [
        e.date,
        p.name,
        e.task,
        e.member,
        e.minutes,
        e.billable ? "請求対象" : "社内",
        yen,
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
    a.download = "toggl-daitai-timelog.csv"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVを出力しました")
  })

  document.getElementById("btnExportJson").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "toggl-daitai-backup.json"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONを出力しました")
  })

  document.getElementById("inputImportJson").addEventListener("change", (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        if (!Array.isArray(parsed.entries) || !Array.isArray(parsed.projects))
          throw new Error("invalid")
        state = parsed
        saveState()
        renderAll()
        showToast("JSONから復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません。")
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  })

  document.getElementById("btnResetSample").addEventListener("click", () => {
    if (!confirm("サンプルデータに戻しますか？")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    renderAll()
    showToast("サンプルに戻しました")
  })

  document.getElementById("btnClearAll").addEventListener("click", () => {
    if (!confirm("全稼働ログを削除しますか？")) return
    state.entries = []
    saveState()
    renderAll()
    showToast("全ログを削除しました")
  })

  resetForm()
  renderAll()
})()
