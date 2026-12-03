;(() => {
  const STORAGE_KEY = "joseg_clickup_daitai_v1"
  const STATUS_FLOW = ["未着手", "対応中", "レビュー待ち", "完了"]
  const PRIO_ORDER = { 緊急: 0, 高: 1, 中: 2, 低: 3 }

  const DEFAULT_DATA = {
    lists: [
      { id: "l1", name: "営業・案件対応", color: "#0f766e" },
      { id: "l2", name: "制作・開発", color: "#4f46e5" },
      { id: "l3", name: "社内総務・経理", color: "#b45309" },
      { id: "l4", name: "集客・マーケティング", color: "#0369a1" },
    ],
    tags: ["顧客対応", "月次定例", "至急確認", "改善タスク"],
    tasks: [
      {
        id: "c1",
        listId: "l1",
        title: "株式会社A社向け 年間保守プランの見積書送付",
        owner: "山田 太郎",
        priority: "緊急",
        status: "対応中",
        due: "2026-12-04",
        tag: "顧客対応",
        estHours: 1.5,
        subtasks: "・オプション価格の最終確認\n・PDF出力してメール送付",
      },
      {
        id: "c2",
        listId: "l2",
        title: "問い合わせフォームの自動返信文言アップデート",
        owner: "伊藤 沙織",
        priority: "高",
        status: "レビュー待ち",
        due: "2026-12-06",
        tag: "改善タスク",
        estHours: 3,
        subtasks: "・テスト送信3パターン完了\n・代表チェック待ち",
      },
      {
        id: "c3",
        listId: "l3",
        title: "11月分 経費精算・領収書データの税理士共有",
        owner: "高橋 真由",
        priority: "高",
        status: "未着手",
        due: "2026-12-07",
        tag: "月次定例",
        estHours: 2.5,
        subtasks: "・クレカ明細の突合\n・CSV一括出力",
      },
      {
        id: "c4",
        listId: "l4",
        title: "年末年始キャンペーンLPの告知バナー3種作成",
        owner: "伊藤 沙織",
        priority: "中",
        status: "対応中",
        due: "2026-12-12",
        tag: "改善タスク",
        estHours: 4,
        subtasks: "・SNS用正方形と横長サイズを用意",
      },
      {
        id: "c5",
        listId: "l1",
        title: "既存顧客15社への年末挨拶メール下書き作成",
        owner: "山田 太郎",
        priority: "低",
        status: "完了",
        due: "2026-12-02",
        tag: "顧客対応",
        estHours: 1,
        subtasks: "・配信リスト確認済み",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.lists)) {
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

  function renderOptions() {
    const filterList = document.getElementById("filterList")
    const prevL = filterList.value
    filterList.innerHTML =
      `<option value="">すべてのリスト</option>` +
      state.lists
        .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
        .join("")
    filterList.value = prevL

    const fList = document.getElementById("fList")
    const prevFL = fList.value
    fList.innerHTML = state.lists
      .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
      .join("")
    if (prevFL) fList.value = prevFL

    const fTag = document.getElementById("fTag")
    const prevT = fTag.value
    fTag.innerHTML =
      `<option value="">タグなし</option>` +
      state.tags.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("")
    if (prevT) fTag.value = prevT
  }

  function renderKpis() {
    const total = state.tasks.length
    const urgent = state.tasks.filter(
      (t) => t.status !== "完了" && (t.priority === "緊急" || t.priority === "高"),
    ).length
    const done = state.tasks.filter((t) => t.status === "完了").length
    const estSum = state.tasks
      .filter((t) => t.status !== "完了")
      .reduce((s, t) => s + Number(t.estHours || 0), 0)
    const rate = total > 0 ? Math.round((done / total) * 100) : 0

    document.getElementById("kpiGrid").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">全タスク</div>
        <div class="kpi-value">${total}件</div>
        <div class="kpi-sub">未完了 ${total - done}件</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">緊急・高優先（未完了）</div>
        <div class="kpi-value">${urgent}件</div>
        <div class="kpi-sub">優先対応対象</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">残見積工数</div>
        <div class="kpi-value">${estSum.toFixed(1)}h</div>
        <div class="kpi-sub">未完了タスク合計</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">完了率</div>
        <div class="kpi-value">${rate}%</div>
        <div class="kpi-sub">完了 ${done}件</div>
      </div>
    `
  }

  function renderTasks() {
    const lFilter = document.getElementById("filterList").value
    const pFilter = document.getElementById("filterPriority").value
    const sFilter = document.getElementById("filterStatus").value
    const q = document.getElementById("filterSearch").value.trim().toLowerCase()

    const listMap = Object.fromEntries(state.lists.map((l) => [l.id, l]))
    const today = "2026-12-03"

    const filtered = state.tasks
      .filter((t) => {
        if (lFilter && t.listId !== lFilter) return false
        if (pFilter && t.priority !== pFilter) return false
        if (sFilter && t.status !== sFilter) return false
        if (q && !`${t.title} ${t.owner} ${t.tag} ${t.subtasks}`.toLowerCase().includes(q)) {
          return false
        }
        return true
      })
      .sort((a, b) => {
        if (a.status === "完了" && b.status !== "完了") return 1
        if (a.status !== "完了" && b.status === "完了") return -1
        return (PRIO_ORDER[a.priority] ?? 9) - (PRIO_ORDER[b.priority] ?? 9)
      })

    const container = document.getElementById("taskContainer")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致するタスクがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((t) => {
        const list = listMap[t.listId] || { name: "未分類", color: "#64748b" }
        const overdue = t.status !== "完了" && t.due && t.due < today
        return `
          <div class="task-card ${t.status === "完了" ? "done" : ""}" style="border-left-color:${escapeHtml(list.color)}">
            <div>
              <div class="task-top">
                <span class="badge prio-${escapeHtml(t.priority)}">${escapeHtml(t.priority)}</span>
                <button type="button" class="badge badge-btn status-${escapeHtml(t.status)}" data-cycle="${escapeHtml(t.id)}" title="クリックでステータス切替">
                  ${escapeHtml(t.status)}
                </button>
                <span class="badge tag-chip">${escapeHtml(list.name)}</span>
                ${t.tag ? `<span class="badge tag-chip">#${escapeHtml(t.tag)}</span>` : ""}
              </div>
              <div class="task-title">${escapeHtml(t.title)}</div>
              ${t.subtasks ? `<div class="task-sub">${escapeHtml(t.subtasks)}</div>` : ""}
              <div class="task-foot">
                <span>👤 ${escapeHtml(t.owner)}</span>
                <span class="${overdue ? "due-overdue" : ""}">📅 期限: ${escapeHtml(t.due)}${overdue ? "（超過）" : ""}</span>
                <span>⏱️ 見積 ${t.estHours}h</span>
              </div>
            </div>
            <div class="row-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-edit="${escapeHtml(t.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(t.id)}">削除</button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderManage() {
    document.getElementById("listManage").innerHTML = state.lists
      .map((l) => {
        const cnt = state.tasks.filter((t) => t.listId === l.id).length
        return `
          <li class="manage-item">
            <span><span class="color-dot" style="background:${escapeHtml(l.color)}"></span><strong>${escapeHtml(l.name)}</strong>（${cnt}件）</span>
            <button type="button" class="btn btn-danger btn-sm" data-del-list="${escapeHtml(l.id)}">削除</button>
          </li>
        `
      })
      .join("")

    document.getElementById("tagManage").innerHTML = state.tags
      .map(
        (tag) => `
          <li class="manage-item">
            <span>#${escapeHtml(tag)}</span>
            <button type="button" class="btn btn-danger btn-sm" data-del-tag="${escapeHtml(tag)}">削除</button>
          </li>
        `,
      )
      .join("")
  }

  function renderAll() {
    renderOptions()
    renderKpis()
    renderTasks()
    renderManage()
  }

  function resetForm() {
    document.getElementById("editTaskId").value = ""
    document.getElementById("formHeading").textContent = "新規タスクの追加"
    document.getElementById("btnSaveTask").textContent = "タスクを保存する"
    document.getElementById("btnCancelEdit").classList.add("hidden")
    document.getElementById("taskForm").reset()
    document.getElementById("fDue").value = new Date().toISOString().slice(0, 10)
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  ;["filterList", "filterPriority", "filterStatus", "filterSearch"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderTasks)
    document.getElementById(id).addEventListener("change", renderTasks)
  })

  document.getElementById("btnQuickAdd").addEventListener("click", () => {
    resetForm()
    switchTab("tab2")
  })

  document.getElementById("btnCancelEdit").addEventListener("click", () => {
    resetForm()
    switchTab("tab1")
  })

  document.getElementById("taskContainer").addEventListener("click", (e) => {
    const cyc = e.target.closest("[data-cycle]")
    if (cyc) {
      const task = state.tasks.find((t) => t.id === cyc.dataset.cycle)
      if (task) {
        task.status = STATUS_FLOW[(STATUS_FLOW.indexOf(task.status) + 1) % STATUS_FLOW.length]
        saveState()
        renderAll()
        showToast(`ステータスを「${task.status}」に更新しました`)
      }
      return
    }
    const ed = e.target.closest("[data-edit]")
    if (ed) {
      const task = state.tasks.find((t) => t.id === ed.dataset.edit)
      if (!task) return
      document.getElementById("editTaskId").value = task.id
      document.getElementById("fList").value = task.listId
      document.getElementById("fOwner").value = task.owner
      document.getElementById("fTitle").value = task.title
      document.getElementById("fPriority").value = task.priority
      document.getElementById("fStatus").value = task.status
      document.getElementById("fDue").value = task.due
      document.getElementById("fTag").value = task.tag || ""
      document.getElementById("fEst").value = task.estHours
      document.getElementById("fSubtasks").value = task.subtasks || ""
      document.getElementById("formHeading").textContent = "タスクの編集"
      document.getElementById("btnSaveTask").textContent = "変更を保存する"
      document.getElementById("btnCancelEdit").classList.remove("hidden")
      switchTab("tab2")
      return
    }
    const del = e.target.closest("[data-del]")
    if (del) {
      if (!confirm("このタスクを削除してもよろしいですか？")) return
      state.tasks = state.tasks.filter((t) => t.id !== del.dataset.del)
      saveState()
      renderAll()
      showToast("タスクを削除しました")
    }
  })

  document.getElementById("taskForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("editTaskId").value
    const payload = {
      id: editId || `c_${Date.now()}`,
      listId: document.getElementById("fList").value,
      owner: document.getElementById("fOwner").value.trim(),
      title: document.getElementById("fTitle").value.trim(),
      priority: document.getElementById("fPriority").value,
      status: document.getElementById("fStatus").value,
      due: document.getElementById("fDue").value,
      tag: document.getElementById("fTag").value,
      estHours: Number(document.getElementById("fEst").value || 0),
      subtasks: document.getElementById("fSubtasks").value.trim(),
    }
    if (editId) {
      state.tasks = state.tasks.map((t) => (t.id === editId ? payload : t))
      showToast("タスクを更新しました")
    } else {
      state.tasks.unshift(payload)
      showToast("タスクを追加しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("tab1")
  })

  document.getElementById("listForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("newListName").value.trim()
    const color = document.getElementById("newListColor").value
    if (!name) return
    state.lists.push({ id: `l_${Date.now()}`, name, color })
    document.getElementById("newListName").value = ""
    saveState()
    renderAll()
    showToast("リストを追加しました")
  })

  document.getElementById("tagForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("newTagName").value.trim()
    if (!name || state.tags.includes(name)) return
    state.tags.push(name)
    document.getElementById("newTagName").value = ""
    saveState()
    renderAll()
    showToast("タグを追加しました")
  })

  document.getElementById("listManage").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-list]")
    if (!btn) return
    if (state.lists.length <= 1) return alert("最低1つのリストが必要です。")
    if (!confirm("このリストを削除しますか？")) return
    state.lists = state.lists.filter((l) => l.id !== btn.dataset.delList)
    saveState()
    renderAll()
  })

  document.getElementById("tagManage").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-tag]")
    if (!btn) return
    state.tags = state.tags.filter((t) => t !== btn.dataset.delTag)
    saveState()
    renderAll()
  })

  document.getElementById("btnExportCsv").addEventListener("click", () => {
    const listMap = Object.fromEntries(state.lists.map((l) => [l.id, l.name]))
    const header = [
      "リスト",
      "タスク名",
      "担当者",
      "優先度",
      "ステータス",
      "期限日",
      "タグ",
      "見積時間",
      "サブタスク",
    ]
    const rows = state.tasks.map((t) => [
      listMap[t.listId] || "",
      t.title,
      t.owner,
      t.priority,
      t.status,
      t.due,
      t.tag,
      t.estHours,
      t.subtasks,
    ])
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "clickup-daitai-tasks.csv"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVを出力しました")
  })

  document.getElementById("btnExportJson").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "clickup-daitai-backup.json"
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
        if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.lists)) throw new Error("invalid")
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
    if (!confirm("全タスクを削除しますか？")) return
    state.tasks = []
    saveState()
    renderAll()
    showToast("全タスクを削除しました")
  })

  resetForm()
  renderAll()
})()
