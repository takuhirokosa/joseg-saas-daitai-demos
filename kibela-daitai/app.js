;(() => {
  const STORAGE_KEY = "joseg_kibela_daitai_v1"

  const DEFAULT_DATA = {
    groups: ["全社共有", "営業・CS", "制作・開発", "バックオフィス"],
    folders: ["業務マニュアル", "営業トーク・事例", "社内規定・申請", "会議議事録"],
    docs: [
      {
        id: "k-1",
        title: "初回商談ヒアリングで必ず確認する5項目チェックリスト",
        group: "営業・CS",
        folder: "営業トーク・事例",
        kind: "ノウハウ",
        author: "高橋",
        likes: 6,
        updatedAt: "2026-12-01",
        body: "1. 現在の月額サブスク合計と一番困っている業務\n2. 実際に使う人数（正社員・アルバイト別）\n3. 既存ExcelやCSVの移行が必要か\n4. 決裁者と導入希望時期\n5. スマホ利用の割合（現場・外出先があるか）",
      },
      {
        id: "k-2",
        title: "経費精算・立替申請の締め日と領収書ルール（2026年版）",
        group: "全社共有",
        folder: "社内規定・申請",
        kind: "社内規定",
        author: "中村（経理）",
        likes: 11,
        updatedAt: "2026-11-27",
        body: "・毎月末締め、翌月5営業日までに申請フォームへ登録\n・インボイス登録番号（T＋13桁）が写るよう撮影すること\n・1万円以上の備品購入は事前に上長承認をチャットで取得する",
      },
      {
        id: "k-3",
        title: "問い合わせ対応でクレーム化を防ぐ初動返信テンプレート",
        group: "営業・CS",
        folder: "業務マニュアル",
        kind: "ノウハウ",
        author: "伊藤",
        likes: 4,
        updatedAt: "2026-12-02",
        body: "不具合連絡を受けたら、原因調査が終わる前でも15分以内に「受領＋一次確認中＋次回連絡予定時刻」を必ず返信する。これだけで顧客の不安の大半は解消する。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.docs)) return structuredClone(DEFAULT_DATA)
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
    const fg = document.getElementById("filter-group")
    const curG = fg.value
    fg.innerHTML =
      '<option value="">すべてのグループ</option>' +
      state.groups.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("")
    fg.value = curG

    const ff = document.getElementById("filter-folder")
    const curF = ff.value
    ff.innerHTML =
      '<option value="">すべてのフォルダ</option>' +
      state.folders.map((f) => `<option value="${esc(f)}">${esc(f)}</option>`).join("")
    ff.value = curF

    const formG = document.getElementById("f-group")
    const prevG = formG.value
    formG.innerHTML = state.groups
      .map((g) => `<option value="${esc(g)}">${esc(g)}</option>`)
      .join("")
    if (prevG && state.groups.includes(prevG)) formG.value = prevG

    const formF = document.getElementById("f-folder")
    const prevF = formF.value
    formF.innerHTML = state.folders
      .map((f) => `<option value="${esc(f)}">${esc(f)}</option>`)
      .join("")
    if (prevF && state.folders.includes(prevF)) formF.value = prevF
  }

  function renderKPI() {
    document.getElementById("kpi-total").textContent = `${state.docs.length}件`
    document.getElementById("kpi-pub").textContent = `${state.docs.length}件`
    document.getElementById("kpi-groups").textContent = `${state.groups.length}組`
    const likes = state.docs.reduce((s, d) => s + (d.likes || 0), 0)
    document.getElementById("kpi-likes").textContent = `${likes}件`
  }

  function renderList() {
    const q = document.getElementById("filter-query").value.trim().toLowerCase()
    const g = document.getElementById("filter-group").value
    const f = document.getElementById("filter-folder").value

    const filtered = state.docs.filter((d) => {
      if (g && d.group !== g) return false
      if (f && d.folder !== f) return false
      if (q) {
        const hay = [d.title, d.group, d.folder, d.kind, d.author, d.body].join(" ").toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const el = document.getElementById("doc-list")
    if (filtered.length === 0) {
      el.innerHTML = '<div class="empty-state">条件に一致するドキュメントがありません。</div>'
      return
    }

    el.innerHTML = filtered
      .map(
        (d) => `
      <article class="doc-item">
        <div class="doc-top">
          <div>
            <h3 class="doc-title">${esc(d.title)}</h3>
            <div class="badge-row">
              <span class="badge badge-group">${esc(d.group)}</span>
              <span class="badge badge-folder">${esc(d.folder)}</span>
              <span class="badge badge-kind">${esc(d.kind)}</span>
              <span class="badge" style="background:#e2e8f0;color:#334155;">${esc(d.author)} / ${esc(d.updatedAt)}</span>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-like="${esc(d.id)}">👍 ${d.likes || 0}</button>
            <button type="button" class="btn btn-sm" data-edit="${esc(d.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(d.id)}">削除</button>
          </div>
        </div>
        <div class="doc-body">${esc(d.body)}</div>
      </article>
    `,
      )
      .join("")

    el.querySelectorAll("[data-like]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = state.docs.find((x) => x.id === btn.dataset.like)
        if (!d) return
        d.likes = (d.likes || 0) + 1
        saveState()
        renderAll()
      })
    })
    el.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEdit(btn.dataset.edit))
    })
    el.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("この記事を削除しますか？")) return
        state.docs = state.docs.filter((x) => x.id !== btn.dataset.delete)
        saveState()
        renderAll()
        showToast("記事を削除しました")
      })
    })
  }

  function renderMasters() {
    const gl = document.getElementById("group-chip-list")
    gl.innerHTML = state.groups
      .map(
        (g, i) =>
          `<span class="chip">${esc(g)} <button type="button" data-del-g="${i}">×</button></span>`,
      )
      .join("")
    gl.querySelectorAll("[data-del-g]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.groups.length <= 1) return showToast("グループは最低1件必要です")
        state.groups.splice(Number(btn.dataset.delG), 1)
        saveState()
        renderAll()
        showToast("グループを削除しました")
      })
    })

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
  }

  function resetForm() {
    document.getElementById("edit-id").value = ""
    document.getElementById("form-heading").textContent = "新規ドキュメントを投稿"
    document.getElementById("form-cancel-edit").classList.add("hidden")
    document.getElementById("doc-form").reset()
  }

  function startEdit(id) {
    const d = state.docs.find((x) => x.id === id)
    if (!d) return
    document.getElementById("edit-id").value = d.id
    document.getElementById("form-heading").textContent = "ドキュメントを編集"
    document.getElementById("form-cancel-edit").classList.remove("hidden")
    document.getElementById("f-title").value = d.title
    document.getElementById("f-group").value = d.group
    document.getElementById("f-folder").value = d.folder
    document.getElementById("f-kind").value = d.kind
    document.getElementById("f-author").value = d.author
    document.getElementById("f-body").value = d.body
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
  document.getElementById("filter-group").addEventListener("change", renderList)
  document.getElementById("filter-folder").addEventListener("change", renderList)
  document.getElementById("form-reset-btn").addEventListener("click", resetForm)
  document.getElementById("form-cancel-edit").addEventListener("click", () => {
    resetForm()
    switchTab("list")
  })

  document.getElementById("doc-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const existing = state.docs.find((x) => x.id === editId)
    const item = {
      id: editId || "k-" + Date.now(),
      title: document.getElementById("f-title").value.trim(),
      group: document.getElementById("f-group").value,
      folder: document.getElementById("f-folder").value,
      kind: document.getElementById("f-kind").value,
      author: document.getElementById("f-author").value.trim() || "担当者",
      likes: existing ? existing.likes : 0,
      body: document.getElementById("f-body").value.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    if (editId) {
      const idx = state.docs.findIndex((x) => x.id === editId)
      if (idx >= 0) state.docs[idx] = item
      showToast("記事を更新しました")
    } else {
      state.docs.unshift(item)
      showToast("記事を投稿しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("add-group-btn").addEventListener("click", () => {
    const inp = document.getElementById("new-group-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.groups.includes(val)) {
      state.groups.push(val)
      saveState()
      renderAll()
      showToast("グループを追加しました")
    }
    inp.value = ""
  })

  document.getElementById("add-folder-btn").addEventListener("click", () => {
    const inp = document.getElementById("new-folder-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.folders.includes(val)) {
      state.folders.push(val)
      saveState()
      renderAll()
      showToast("フォルダを追加しました")
    }
    inp.value = ""
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = ["ID", "タイトル", "グループ", "フォルダ", "種別", "執筆者", "いいね", "更新日"]
    const rows = state.docs.map((d) => [
      d.id,
      d.title,
      d.group,
      d.folder,
      d.kind,
      d.author,
      d.likes,
      d.updatedAt,
    ])
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }))
    a.download = "kibela-daitai-docs.csv"
    a.click()
    showToast("CSVを書き出しました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    )
    a.download = "kibela-daitai-backup.json"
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
      if (!Array.isArray(parsed.docs)) throw new Error("invalid")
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
})()
