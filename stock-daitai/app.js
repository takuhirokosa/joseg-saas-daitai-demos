;(() => {
  const STORAGE_KEY = "joseg_stock_daitai_v1"

  const DEFAULT_DATA = {
    folders: ["A社 LP刷新案件", "B社 業務アプリ導入", "社内バックオフィス"],
    members: ["山田", "佐藤", "鈴木", "高橋"],
    notes: [
      {
        id: "n-1",
        title: "A社 キックオフ議事録＆初回ワイヤー確認",
        folder: "A社 LP刷新案件",
        owner: "山田",
        priority: "重要",
        updatedAt: "2026-12-01",
        body: "・公開目標は12月20日。\n・スマホファーストで問い合わせフォームまでの導線を短縮する方針で合意。\n・社長インタビュー写真は来週月曜までにA社から受領予定。",
        tasks: [
          {
            title: "構成ワイヤーフレーム初稿を共有",
            assignee: "山田",
            due: "2026-12-05",
            done: true,
          },
          {
            title: "写真素材の受領リマインド連絡",
            assignee: "佐藤",
            due: "2026-12-07",
            done: false,
          },
        ],
      },
      {
        id: "n-2",
        title: "B社 既存Excel台帳のヒアリング項目まとめ",
        folder: "B社 業務アプリ導入",
        owner: "鈴木",
        priority: "通常",
        updatedAt: "2026-12-02",
        body: "・現場スタッフ6名がタブレットから入力する前提。\n・CSV出力は毎月の会計ソフト取り込みフォーマットに合わせる必要あり。",
        tasks: [
          { title: "現行Excelサンプルの受領", assignee: "鈴木", due: "2026-12-06", done: false },
          {
            title: "体験版プロトタイプURLの作成",
            assignee: "高橋",
            due: "2026-12-10",
            done: false,
          },
        ],
      },
      {
        id: "n-3",
        title: "年末の固定費・サブスク棚卸しメモ",
        folder: "社内バックオフィス",
        owner: "佐藤",
        priority: "通常",
        updatedAt: "2026-11-30",
        body: "・使われていないID課金ツールを年内に解約し、月3万円の削減を目指す。",
        tasks: [
          {
            title: "法人カード明細からSaaS一覧を抽出",
            assignee: "佐藤",
            due: "2026-12-04",
            done: true,
          },
        ],
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.notes)) return structuredClone(DEFAULT_DATA)
      return parsed
    } catch {
      return structuredClone(DEFAULT_DATA)
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    const now = new Date()
    document.getElementById("last-saved-text").textContent =
      `最終保存：${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}（ブラウザ内）`
  }

  function showToast(msg) {
    const t = document.getElementById("toast")
    t.textContent = msg
    t.classList.remove("hidden")
    clearTimeout(showToast._timer)
    showToast._timer = setTimeout(() => t.classList.add("hidden"), 2400)
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function switchTab(name) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const active = b.dataset.tab === name
      b.classList.toggle("active", active)
      b.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.dataset.panel !== name)
    })
  }

  function renderOptions() {
    const ff = document.getElementById("filter-folder")
    const curF = ff.value
    ff.innerHTML =
      '<option value="">すべての案件フォルダ</option>' +
      state.folders.map((f) => `<option value="${esc(f)}">${esc(f)}</option>`).join("")
    ff.value = curF

    const formF = document.getElementById("f-folder")
    const prevF = formF.value
    formF.innerHTML = state.folders
      .map((f) => `<option value="${esc(f)}">${esc(f)}</option>`)
      .join("")
    if (prevF && state.folders.includes(prevF)) formF.value = prevF

    const formO = document.getElementById("f-owner")
    const prevO = formO.value
    formO.innerHTML = state.members
      .map((m) => `<option value="${esc(m)}">${esc(m)}</option>`)
      .join("")
    if (prevO && state.members.includes(prevO)) formO.value = prevO
  }

  function renderKPI() {
    document.getElementById("kpi-folders").textContent = `${state.folders.length}件`
    document.getElementById("kpi-notes").textContent = `${state.notes.length}件`
    const allTasks = state.notes.flatMap((n) => n.tasks || [])
    const open = allTasks.filter((t) => !t.done).length
    const done = allTasks.filter((t) => t.done).length
    document.getElementById("kpi-open-tasks").textContent = `${open}件`
    document.getElementById("kpi-done-tasks").textContent = `${done}件`
  }

  function renderList() {
    const q = document.getElementById("filter-query").value.trim().toLowerCase()
    const folder = document.getElementById("filter-folder").value
    const tState = document.getElementById("filter-task-state").value

    const filtered = state.notes.filter((n) => {
      if (folder && n.folder !== folder) return false
      const openCount = (n.tasks || []).filter((t) => !t.done).length
      if (tState === "open" && openCount === 0) return false
      if (tState === "done" && openCount > 0) return false
      if (q) {
        const hay = [
          n.title,
          n.folder,
          n.owner,
          n.body,
          ...(n.tasks || []).flatMap((t) => [t.title, t.assignee]),
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const el = document.getElementById("note-list")
    if (filtered.length === 0) {
      el.innerHTML = '<div class="empty-state">条件に一致するノートがありません。</div>'
      return
    }

    el.innerHTML = filtered
      .map((n) => {
        const priCls = n.priority === "重要" ? "badge-high" : "badge-normal"
        const tasksHtml = (n.tasks || [])
          .map(
            (t, idx) => `
          <div class="task-row">
            <label class="task-left" style="font-weight:500;cursor:pointer;">
              <input type="checkbox" data-toggle-note="${esc(n.id)}" data-toggle-idx="${idx}" ${t.done ? "checked" : ""} />
              <span class="${t.done ? "task-done" : ""}">${esc(t.title)}</span>
            </label>
            <span style="font-size:0.76rem;color:#64748b;">担当：${esc(t.assignee || "-")} ／ 期限：${esc(t.due || "未定")}</span>
          </div>
        `,
          )
          .join("")

        return `
          <article class="note-item">
            <div class="note-top">
              <div>
                <h3 class="note-title">${esc(n.title)}</h3>
                <div class="badge-row">
                  <span class="badge badge-folder">${esc(n.folder)}</span>
                  <span class="badge ${priCls}">${esc(n.priority)}</span>
                  <span class="badge" style="background:#e2e8f0;color:#334155;">担当：${esc(n.owner)} / ${esc(n.updatedAt)}</span>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit="${esc(n.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(n.id)}">削除</button>
              </div>
            </div>
            ${n.body ? `<div class="note-body">${esc(n.body)}</div>` : ""}
            <div class="task-checklist">${tasksHtml}</div>
          </article>
        `
      })
      .join("")

    el.querySelectorAll("[data-toggle-note]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const n = state.notes.find((x) => x.id === cb.dataset.toggleNote)
        if (!n) return
        const idx = Number(cb.dataset.toggleIdx)
        if (n.tasks?.[idx]) {
          n.tasks[idx].done = cb.checked
          saveState()
          renderAll()
        }
      })
    })
    el.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEdit(btn.dataset.edit))
    })
    el.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("このノートを削除しますか？")) return
        state.notes = state.notes.filter((x) => x.id !== btn.dataset.delete)
        saveState()
        renderAll()
        showToast("ノートを削除しました")
      })
    })
  }

  let draftTasks = [{ title: "", assignee: "山田", due: "", done: false }]

  function renderTaskEditor() {
    const el = document.getElementById("task-editor-list")
    const memberOpts = state.members
      .map((m) => `<option value="${esc(m)}">${esc(m)}</option>`)
      .join("")
    el.innerHTML = draftTasks
      .map(
        (t, idx) => `
      <div class="task-editor-item">
        <input type="text" data-tf="title" data-idx="${idx}" value="${esc(t.title)}" placeholder="タスク内容（例：見積書を送付）" />
        <select data-tf="assignee" data-idx="${idx}">${memberOpts}</select>
        <input type="date" data-tf="due" data-idx="${idx}" value="${esc(t.due)}" />
        <button type="button" class="btn btn-danger btn-sm" data-del-task="${idx}">削除</button>
      </div>
    `,
      )
      .join("")

    el.querySelectorAll('select[data-tf="assignee"]').forEach((sel) => {
      const idx = Number(sel.dataset.idx)
      if (draftTasks[idx].assignee && state.members.includes(draftTasks[idx].assignee)) {
        sel.value = draftTasks[idx].assignee
      }
    })
    el.querySelectorAll("[data-tf]").forEach((inp) => {
      inp.addEventListener("input", () => {
        draftTasks[Number(inp.dataset.idx)][inp.dataset.tf] = inp.value
      })
      inp.addEventListener("change", () => {
        draftTasks[Number(inp.dataset.idx)][inp.dataset.tf] = inp.value
      })
    })
    el.querySelectorAll("[data-del-task]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftTasks.splice(Number(btn.dataset.delTask), 1)
        renderTaskEditor()
      })
    })
  }

  function renderMasters() {
    const fl = document.getElementById("folder-chip-list")
    fl.innerHTML = state.folders
      .map(
        (f, i) =>
          `<span class="chip">${esc(f)} <button type="button" data-del-f="${i}">×</button></span>`,
      )
      .join("")
    fl.querySelectorAll("[data-del-f]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.folders.length <= 1) return showToast("フォルダは最低1件必要です")
        state.folders.splice(Number(btn.dataset.delF), 1)
        saveState()
        renderAll()
        showToast("フォルダを削除しました")
      })
    })

    const ml = document.getElementById("member-chip-list")
    ml.innerHTML = state.members
      .map(
        (m, i) =>
          `<span class="chip">${esc(m)} <button type="button" data-del-m="${i}">×</button></span>`,
      )
      .join("")
    ml.querySelectorAll("[data-del-m]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.members.length <= 1) return showToast("メンバーは最低1名必要です")
        state.members.splice(Number(btn.dataset.delM), 1)
        saveState()
        renderAll()
        showToast("メンバーを削除しました")
      })
    })
  }

  function resetForm() {
    document.getElementById("edit-id").value = ""
    document.getElementById("form-heading").textContent = "新規ノート＆タスクを登録"
    document.getElementById("form-cancel-edit").classList.add("hidden")
    document.getElementById("note-form").reset()
    draftTasks = [{ title: "", assignee: state.members[0] || "", due: "", done: false }]
    renderTaskEditor()
  }

  function startEdit(id) {
    const n = state.notes.find((x) => x.id === id)
    if (!n) return
    document.getElementById("edit-id").value = n.id
    document.getElementById("form-heading").textContent = "ノート＆タスクを編集"
    document.getElementById("form-cancel-edit").classList.remove("hidden")
    document.getElementById("f-title").value = n.title
    document.getElementById("f-folder").value = n.folder
    document.getElementById("f-owner").value = n.owner
    document.getElementById("f-priority").value = n.priority
    document.getElementById("f-body").value = n.body || ""
    draftTasks = (n.tasks || []).map((t) => ({ ...t }))
    renderTaskEditor()
    switchTab("form")
  }

  function renderAll() {
    renderOptions()
    renderKPI()
    renderList()
    renderMasters()
  }

  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  document.getElementById("filter-query").addEventListener("input", renderList)
  document.getElementById("filter-folder").addEventListener("change", renderList)
  document.getElementById("filter-task-state").addEventListener("change", renderList)

  document.getElementById("add-task-btn").addEventListener("click", () => {
    draftTasks.push({ title: "", assignee: state.members[0] || "", due: "", done: false })
    renderTaskEditor()
  })
  document.getElementById("form-reset-btn").addEventListener("click", resetForm)
  document.getElementById("form-cancel-edit").addEventListener("click", () => {
    resetForm()
    switchTab("list")
  })

  document.getElementById("note-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const item = {
      id: editId || "n-" + Date.now(),
      title: document.getElementById("f-title").value.trim(),
      folder: document.getElementById("f-folder").value,
      owner: document.getElementById("f-owner").value,
      priority: document.getElementById("f-priority").value,
      body: document.getElementById("f-body").value.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
      tasks: draftTasks.filter((t) => t.title.trim()),
    }
    if (editId) {
      const idx = state.notes.findIndex((x) => x.id === editId)
      if (idx >= 0) state.notes[idx] = item
      showToast("ノートを更新しました")
    } else {
      state.notes.unshift(item)
      showToast("ノートを保存しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("add-folder-btn").addEventListener("click", () => {
    const inp = document.getElementById("new-folder-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.folders.includes(val)) {
      state.folders.push(val)
      saveState()
      renderAll()
      showToast("案件フォルダを追加しました")
    }
    inp.value = ""
  })

  document.getElementById("add-member-btn").addEventListener("click", () => {
    const inp = document.getElementById("new-member-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.members.includes(val)) {
      state.members.push(val)
      saveState()
      renderAll()
      showToast("メンバーを追加しました")
    }
    inp.value = ""
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = [
      "ID",
      "案件フォルダ",
      "ノートタイトル",
      "主担当",
      "重要度",
      "未完了タスク数",
      "更新日",
    ]
    const rows = state.notes.map((n) => [
      n.id,
      n.folder,
      n.title,
      n.owner,
      n.priority,
      (n.tasks || []).filter((t) => !t.done).length,
      n.updatedAt,
    ])
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }))
    a.download = "stock-daitai-notes.csv"
    a.click()
    showToast("CSVを書き出しました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    )
    a.download = "stock-daitai-backup.json"
    a.click()
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("import-json-btn").addEventListener("click", () => {
    document.getElementById("import-json-input").click()
  })

  document.getElementById("import-json-input").addEventListener("change", async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const parsed = JSON.parse(await f.text())
      if (!Array.isArray(parsed.notes)) throw new Error("invalid")
      state = parsed
      saveState()
      renderAll()
      showToast("JSONから復元しました")
    } catch {
      showToast("JSON形式が正しくありません")
    }
    e.target.value = ""
  })

  document.getElementById("reset-sample-btn").addEventListener("click", () => {
    if (!confirm("サンプルデータへ初期化しますか？")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    renderAll()
    showToast("サンプルデータへ戻しました")
  })

  renderAll()
  renderTaskEditor()
})()
