;(() => {
  const STORAGE_KEY = "joseg_monday_daitai_v1"
  const STATUS_FLOW = ["未着手", "進行中", "確認待ち", "停滞中", "完了"]

  const DEFAULT_DATA = {
    groups: [
      { id: "g1", name: "Webサイトリニューアル案件", color: "#0f766e" },
      { id: "g2", name: "法人向けLP・広告運用", color: "#0369a1" },
      { id: "g3", name: "社内業務DX・マニュアル整備", color: "#b45309" },
    ],
    members: [
      { id: "m1", name: "佐藤 美咲", capacity: 30 },
      { id: "m2", name: "鈴木 健一", capacity: 25 },
      { id: "m3", name: "田中 陽子", capacity: 20 },
    ],
    tasks: [
      {
        id: "t1",
        groupId: "g1",
        title: "トップページ構成案のクライアント承認",
        owner: "佐藤 美咲",
        status: "確認待ち",
        priority: "高",
        planHours: 6,
        actualHours: 5.5,
        due: "2026-12-08",
        memo: "修正2点反映済み。先方担当の最終確認待ち。",
      },
      {
        id: "t2",
        groupId: "g1",
        title: "スマホ表示（375px）コーディング＆検証",
        owner: "鈴木 健一",
        status: "進行中",
        priority: "高",
        planHours: 10,
        actualHours: 6,
        due: "2026-12-11",
        memo: "ヘッダーメニューと料金表のレスポンシブ対応中。",
      },
      {
        id: "t3",
        groupId: "g2",
        title: "12月度リスティング広告レポート作成",
        owner: "田中 陽子",
        status: "完了",
        priority: "中",
        planHours: 4,
        actualHours: 3.5,
        due: "2026-12-04",
        memo: "CVR改善提案を含めPDF共有完了。",
      },
      {
        id: "t4",
        groupId: "g2",
        title: "新規キャンペーンLPの原稿・見出し作成",
        owner: "佐藤 美咲",
        status: "進行中",
        priority: "中",
        planHours: 8,
        actualHours: 9.5,
        due: "2026-12-10",
        memo: "事例ヒアリング追加により予定工数を超過中。",
      },
      {
        id: "t5",
        groupId: "g3",
        title: "請求書発行フローのチェックリスト化",
        owner: "田中 陽子",
        status: "停滞中",
        priority: "低",
        planHours: 5,
        actualHours: 2,
        due: "2026-12-15",
        memo: "経理担当の承認ルール確定待ち。",
      },
      {
        id: "t6",
        groupId: "g3",
        title: "新入社員オンボーディング手順書の更新",
        owner: "鈴木 健一",
        status: "未着手",
        priority: "低",
        planHours: 4,
        actualHours: 0,
        due: "2026-12-18",
        memo: "来月入社予定者向けにアカウント発行手順を追記。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.groups)) {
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

  function switchTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabId
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === tabId)
    })
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function renderSelectOptions() {
    const filterGroup = document.getElementById("filterGroup")
    const prevGroup = filterGroup.value
    filterGroup.innerHTML =
      `<option value="">すべてのグループ</option>` +
      state.groups
        .map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`)
        .join("")
    filterGroup.value = prevGroup

    const filterOwner = document.getElementById("filterOwner")
    const prevOwner = filterOwner.value
    filterOwner.innerHTML =
      `<option value="">すべての担当者</option>` +
      state.members
        .map((m) => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}</option>`)
        .join("")
    filterOwner.value = prevOwner

    const fGroup = document.getElementById("fGroup")
    const prevFGroup = fGroup.value
    fGroup.innerHTML = state.groups
      .map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`)
      .join("")
    if (prevFGroup) fGroup.value = prevFGroup

    const fOwner = document.getElementById("fOwner")
    const prevFOwner = fOwner.value
    fOwner.innerHTML = state.members
      .map((m) => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}</option>`)
      .join("")
    if (prevFOwner) fOwner.value = prevFOwner
  }

  function renderKpis() {
    const total = state.tasks.length
    const activeCount = state.tasks.filter(
      (t) => t.status === "進行中" || t.status === "確認待ち",
    ).length
    const doneCount = state.tasks.filter((t) => t.status === "完了").length
    const planSum = state.tasks.reduce((a, t) => a + Number(t.planHours || 0), 0)
    const actualSum = state.tasks.reduce((a, t) => a + Number(t.actualHours || 0), 0)
    const stuckCount = state.tasks.filter((t) => t.status === "停滞中").length

    document.getElementById("kpiGrid").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">全タスク数</div>
        <div class="kpi-value">${total}件</div>
        <div class="kpi-sub">完了 ${doneCount}件</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">進行・確認待ち</div>
        <div class="kpi-value">${activeCount}件</div>
        <div class="kpi-sub">停滞中 ${stuckCount}件</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">予定工数 合計</div>
        <div class="kpi-value">${planSum.toFixed(1)}h</div>
        <div class="kpi-sub">対象全タスク</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">実績工数 合計</div>
        <div class="kpi-value">${actualSum.toFixed(1)}h</div>
        <div class="kpi-sub">消化率 ${planSum > 0 ? Math.round((actualSum / planSum) * 100) : 0}%</div>
      </div>
    `
  }

  function renderBoard() {
    const gFilter = document.getElementById("filterGroup").value
    const sFilter = document.getElementById("filterStatus").value
    const oFilter = document.getElementById("filterOwner").value
    const q = document.getElementById("filterSearch").value.trim().toLowerCase()

    const filtered = state.tasks.filter((t) => {
      if (gFilter && t.groupId !== gFilter) return false
      if (sFilter && t.status !== sFilter) return false
      if (oFilter && t.owner !== oFilter) return false
      if (q && !`${t.title} ${t.memo} ${t.owner}`.toLowerCase().includes(q)) return false
      return true
    })

    const container = document.getElementById("boardContainer")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致するタスクがありません。</div>`
      return
    }

    const groupsToShow = state.groups.filter((g) => filtered.some((t) => t.groupId === g.id))
    container.innerHTML = groupsToShow
      .map((g) => {
        const items = filtered.filter((t) => t.groupId === g.id)
        const plan = items.reduce((s, x) => s + Number(x.planHours || 0), 0)
        const actual = items.reduce((s, x) => s + Number(x.actualHours || 0), 0)
        return `
          <div class="group-section">
            <div class="group-header">
              <div class="group-title-wrap">
                <span class="color-dot" style="background:${escapeHtml(g.color)}"></span>
                <span>${escapeHtml(g.name)}</span>
              </div>
              <span class="header-meta">${items.length}件 ／ 実績 ${actual.toFixed(1)}h / 予定 ${plan.toFixed(1)}h</span>
            </div>
            ${items
              .map((t) => {
                const ratio =
                  t.planHours > 0
                    ? Math.min(100, Math.round((t.actualHours / t.planHours) * 100))
                    : 0
                const isOver = t.planHours > 0 && t.actualHours > t.planHours
                return `
                  <div class="task-row">
                    <div class="task-main">
                      <div class="task-title">${escapeHtml(t.title)}</div>
                      <div class="task-memo">${escapeHtml(t.memo || "メモなし")}</div>
                    </div>
                    <div class="task-meta">
                      <button type="button" class="pill status-${escapeHtml(t.status)}" data-cycle-status="${escapeHtml(t.id)}" title="クリックでステータス変更">
                        ${escapeHtml(t.status)}
                      </button>
                      <span class="pill prio-${escapeHtml(t.priority)}">優先:${escapeHtml(t.priority)}</span>
                      <span>👤 ${escapeHtml(t.owner)}</span>
                    </div>
                    <div class="hours-box">
                      <div>期限: ${escapeHtml(t.due)} ／ ${t.actualHours}h / ${t.planHours}h</div>
                      <div class="progress-track">
                        <div class="progress-fill ${isOver ? "over" : ""}" style="width:${ratio}%"></div>
                      </div>
                    </div>
                    <div class="row-actions">
                      <button type="button" class="btn btn-ghost btn-sm" data-edit="${escapeHtml(t.id)}">編集</button>
                      <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(t.id)}">削除</button>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        `
      })
      .join("")
  }

  function renderManage() {
    document.getElementById("groupList").innerHTML = state.groups
      .map((g) => {
        const cnt = state.tasks.filter((t) => t.groupId === g.id).length
        return `
          <li class="manage-item">
            <div class="manage-info">
              <span class="color-dot" style="display:inline-block;background:${escapeHtml(g.color)};margin-right:6px;"></span>
              <strong>${escapeHtml(g.name)}</strong>
              <span class="header-meta">（${cnt}件）</span>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-del-group="${escapeHtml(g.id)}">削除</button>
          </li>
        `
      })
      .join("")

    document.getElementById("memberList").innerHTML = state.members
      .map((m) => {
        const assignedHours = state.tasks
          .filter((t) => t.owner === m.name && t.status !== "完了")
          .reduce((s, t) => s + Number(t.planHours || 0), 0)
        const pct =
          m.capacity > 0 ? Math.min(100, Math.round((assignedHours / m.capacity) * 100)) : 0
        return `
          <li class="manage-item">
            <div class="manage-info">
              <div><strong>${escapeHtml(m.name)}</strong> <span class="header-meta">未完了予定 ${assignedHours}h / 週上限 ${m.capacity}h</span></div>
              <div class="progress-track"><div class="progress-fill ${assignedHours > m.capacity ? "over" : ""}" style="width:${pct}%"></div></div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-del-member="${escapeHtml(m.id)}">削除</button>
          </li>
        `
      })
      .join("")
  }

  function renderAll() {
    renderSelectOptions()
    renderKpis()
    renderBoard()
    renderManage()
  }

  function resetFormMode() {
    document.getElementById("editTaskId").value = ""
    document.getElementById("formHeading").textContent = "新規タスクの登録"
    document.getElementById("btnSaveTask").textContent = "タスクを保存する"
    document.getElementById("btnCancelEdit").classList.add("hidden")
    document.getElementById("taskForm").reset()
    document.getElementById("fDue").value = new Date().toISOString().slice(0, 10)
  }

  // Events
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  ;["filterGroup", "filterStatus", "filterOwner", "filterSearch"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderBoard)
    document.getElementById(id).addEventListener("change", renderBoard)
  })

  document.getElementById("btnQuickAdd").addEventListener("click", () => {
    resetFormMode()
    switchTab("tab2")
  })

  document.getElementById("btnCancelEdit").addEventListener("click", () => {
    resetFormMode()
    switchTab("tab1")
  })

  document.getElementById("boardContainer").addEventListener("click", (e) => {
    const cycleBtn = e.target.closest("[data-cycle-status]")
    if (cycleBtn) {
      const task = state.tasks.find((t) => t.id === cycleBtn.dataset.cycleStatus)
      if (task) {
        const idx = STATUS_FLOW.indexOf(task.status)
        task.status = STATUS_FLOW[(idx + 1) % STATUS_FLOW.length]
        saveState()
        renderAll()
        showToast(`ステータスを「${task.status}」に更新しました`)
      }
      return
    }
    const editBtn = e.target.closest("[data-edit]")
    if (editBtn) {
      const task = state.tasks.find((t) => t.id === editBtn.dataset.edit)
      if (!task) return
      document.getElementById("editTaskId").value = task.id
      document.getElementById("fGroup").value = task.groupId
      document.getElementById("fOwner").value = task.owner
      document.getElementById("fTitle").value = task.title
      document.getElementById("fStatus").value = task.status
      document.getElementById("fPriority").value = task.priority
      document.getElementById("fDue").value = task.due
      document.getElementById("fPlanHours").value = task.planHours
      document.getElementById("fActualHours").value = task.actualHours
      document.getElementById("fMemo").value = task.memo || ""
      document.getElementById("formHeading").textContent = "タスクの編集"
      document.getElementById("btnSaveTask").textContent = "変更を保存する"
      document.getElementById("btnCancelEdit").classList.remove("hidden")
      switchTab("tab2")
      return
    }
    const delBtn = e.target.closest("[data-del]")
    if (delBtn) {
      if (!confirm("このタスクを削除してもよろしいですか？")) return
      state.tasks = state.tasks.filter((t) => t.id !== delBtn.dataset.del)
      saveState()
      renderAll()
      showToast("タスクを削除しました")
    }
  })

  document.getElementById("taskForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("editTaskId").value
    const payload = {
      id: editId || `t_${Date.now()}`,
      groupId: document.getElementById("fGroup").value,
      owner: document.getElementById("fOwner").value,
      title: document.getElementById("fTitle").value.trim(),
      status: document.getElementById("fStatus").value,
      priority: document.getElementById("fPriority").value,
      due: document.getElementById("fDue").value,
      planHours: Number(document.getElementById("fPlanHours").value || 0),
      actualHours: Number(document.getElementById("fActualHours").value || 0),
      memo: document.getElementById("fMemo").value.trim(),
    }
    if (editId) {
      state.tasks = state.tasks.map((t) => (t.id === editId ? payload : t))
      showToast("タスクを更新しました")
    } else {
      state.tasks.unshift(payload)
      showToast("新しいタスクを登録しました")
    }
    saveState()
    resetFormMode()
    renderAll()
    switchTab("tab1")
  })

  document.getElementById("groupForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("newGroupName").value.trim()
    const color = document.getElementById("newGroupColor").value
    if (!name) return
    state.groups.push({ id: `g_${Date.now()}`, name, color })
    document.getElementById("newGroupName").value = ""
    saveState()
    renderAll()
    showToast("案件グループを追加しました")
  })

  document.getElementById("memberForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("newMemberName").value.trim()
    const capacity = Number(document.getElementById("newMemberCap").value || 20)
    if (!name) return
    state.members.push({ id: `m_${Date.now()}`, name, capacity })
    document.getElementById("newMemberName").value = ""
    saveState()
    renderAll()
    showToast("担当者を追加しました")
  })

  document.getElementById("groupList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-group]")
    if (!btn) return
    if (state.groups.length <= 1) return alert("最低1つのグループが必要です。")
    if (!confirm("このグループを削除しますか？")) return
    state.groups = state.groups.filter((g) => g.id !== btn.dataset.delGroup)
    saveState()
    renderAll()
  })

  document.getElementById("memberList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-member]")
    if (!btn) return
    if (state.members.length <= 1) return alert("最低1名の担当者が必要です。")
    if (!confirm("この担当者を削除しますか？")) return
    state.members = state.members.filter((m) => m.id !== btn.dataset.delMember)
    saveState()
    renderAll()
  })

  document.getElementById("btnExportCsv").addEventListener("click", () => {
    const groupMap = Object.fromEntries(state.groups.map((g) => [g.id, g.name]))
    const header = [
      "グループ",
      "タスク名",
      "担当者",
      "ステータス",
      "優先度",
      "期限日",
      "予定工数",
      "実績工数",
      "メモ",
    ]
    const rows = state.tasks.map((t) => [
      groupMap[t.groupId] || "",
      t.title,
      t.owner,
      t.status,
      t.priority,
      t.due,
      t.planHours,
      t.actualHours,
      t.memo,
    ])
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "monday-daitai-tasks.csv"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVを出力しました")
  })

  document.getElementById("btnExportJson").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "monday-daitai-backup.json"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを出力しました")
  })

  document.getElementById("inputImportJson").addEventListener("change", (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.groups))
          throw new Error("invalid")
        state = parsed
        saveState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません。")
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  })

  document.getElementById("btnResetSample").addEventListener("click", () => {
    if (!confirm("サンプルデータに戻しますか？現在の変更は上書きされます。")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  })

  document.getElementById("btnClearAll").addEventListener("click", () => {
    if (!confirm("すべてのタスクを削除しますか？")) return
    state.tasks = []
    saveState()
    renderAll()
    showToast("全タスクを削除しました")
  })

  resetFormMode()
  renderAll()
})()
