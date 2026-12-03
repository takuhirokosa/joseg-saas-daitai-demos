;(() => {
  const STORAGE_KEY = "joseg_esa_daitai_v1"

  const DEFAULT_DATA = {
    categories: [
      "議事録/2026/12",
      "社内ルール/オンボーディング",
      "営業ナレッジ/提案書",
      "開発/運用メモ",
    ],
    templates: [
      {
        name: "週次定例議事録",
        body: "## 参加者\n- 田中、佐藤、鈴木\n\n## 決定事項\n- 来週までにLP文言を確定する\n\n## ネクストアクション\n- [ ] 田中：見積書テンプレート更新",
      },
      {
        name: "日報（WIP共有）",
        body: "## 今日やったこと\n- 顧客A社への提案書作成\n\n## 困っていること・相談\n- 料金表の表現について意見募集",
      },
    ],
    posts: [
      {
        id: "p-1",
        title: "2026年12月 第1週 営業＆制作 週次定例議事録",
        category: "議事録/2026/12",
        author: "田中",
        status: "Ship",
        tags: ["定例", "議事録", "営業"],
        updatedAt: "2026-12-01",
        body: "## 今週の決定事項\n- 新規問い合わせの初回返信は2時間以内を徹底する\n- 業務サブスク見直し提案書の雛形を今週中に統一\n\n## 次回までの宿題\n- 佐藤：事例スライド2枚を追加\n- 鈴木：FAQの最新料金を反映",
      },
      {
        id: "p-2",
        title: "【WIP】新メンバー向け 社内ツール初期設定ガイド",
        category: "社内ルール/オンボーディング",
        author: "佐藤",
        status: "WIP",
        tags: ["オンボーディング", "書きかけ"],
        updatedAt: "2026-12-02",
        body: "## まず最初にやること\n- Googleアカウントの2段階認証をONにする\n- 社内チャットで自己紹介を投稿する\n\n## 追記予定\n- 経費精算の締め日ルール（経理に確認中）",
      },
      {
        id: "p-3",
        title: "よく聞かれる質問への回答集（料金・導入期間）",
        category: "営業ナレッジ/提案書",
        author: "鈴木",
        status: "Ship",
        tags: ["FAQ", "営業ナレッジ"],
        updatedAt: "2026-11-29",
        body: "## 導入期間について\n- 標準プランはヒアリングから最短2週間で稼働開始\n\n## 料金体系のポイント\n- 初期設定費＋月額保守の2層構造で説明する",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.posts)) return structuredClone(DEFAULT_DATA)
      return parsed
    } catch {
      return structuredClone(DEFAULT_DATA)
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    const now = new Date()
    const hh = String(now.getHours()).padStart(2, "0")
    const mm = String(now.getMinutes()).padStart(2, "0")
    document.getElementById("last-saved-text").textContent = `最終保存：${hh}:${mm}（ブラウザ内）`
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

  function renderSimpleMd(md) {
    const lines = String(md || "").split(/\r?\n/)
    let html = ""
    let inUl = false
    for (const raw of lines) {
      const line = raw.trim()
      if (line.startsWith("## ")) {
        if (inUl) {
          html += "</ul>"
          inUl = false
        }
        html += `<h3>${esc(line.slice(3))}</h3>`
      } else if (line.startsWith("- ")) {
        if (!inUl) {
          html += "<ul>"
          inUl = true
        }
        html += `<li>${esc(line.slice(2))}</li>`
      } else if (line) {
        if (inUl) {
          html += "</ul>"
          inUl = false
        }
        html += `<p>${esc(line)}</p>`
      }
    }
    if (inUl) html += "</ul>"
    return html || '<p style="color:#94a3b8;">プレビューがここに表示されます</p>'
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
    const allCats = Array.from(
      new Set([...state.categories, ...state.posts.map((p) => p.category).filter(Boolean)]),
    )
    const fCat = document.getElementById("filter-category")
    const cur = fCat.value
    fCat.innerHTML =
      '<option value="">すべてのカテゴリ階層</option>' +
      allCats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")
    fCat.value = cur

    document.getElementById("category-datalist").innerHTML = allCats
      .map((c) => `<option value="${esc(c)}"></option>`)
      .join("")

    const tpl = document.getElementById("template-picker")
    tpl.innerHTML =
      '<option value="">テンプレートを挿入...</option>' +
      state.templates.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join("")
  }

  function renderKPI() {
    const total = state.posts.length
    const ship = state.posts.filter((p) => p.status === "Ship").length
    const wip = state.posts.filter((p) => p.status === "WIP").length
    const cats = new Set(state.posts.map((p) => p.category).filter(Boolean)).size
    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-ship").textContent = `${ship}件`
    document.getElementById("kpi-wip").textContent = `${wip}件`
    document.getElementById("kpi-cats").textContent = `${cats}階層`
  }

  function renderList() {
    const q = document.getElementById("filter-query").value.trim().toLowerCase()
    const cat = document.getElementById("filter-category").value
    const st = document.getElementById("filter-status").value

    const filtered = state.posts.filter((p) => {
      if (cat && p.category !== cat) return false
      if (st && p.status !== st) return false
      if (q) {
        const hay = [p.title, p.category, p.author, p.body, ...(p.tags || [])]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const el = document.getElementById("post-list")
    if (filtered.length === 0) {
      el.innerHTML = '<div class="empty-state">条件に一致する記事がありません。</div>'
      return
    }

    el.innerHTML = filtered
      .map((p) => {
        const stBadge =
          p.status === "Ship"
            ? '<span class="badge badge-ship">Ship It!</span>'
            : '<span class="badge badge-wip">WIP</span>'
        const tagsHtml = (p.tags || [])
          .map((t) => `<span class="badge badge-tag">#${esc(t)}</span>`)
          .join("")
        return `
          <article class="post-item">
            <div class="post-top">
              <div>
                <div class="post-cat">${esc(p.category || "未分類")}</div>
                <h3 class="post-title">${esc(p.title)}</h3>
                <div class="badge-row">
                  ${stBadge}
                  ${tagsHtml}
                  <span class="badge" style="background:#e2e8f0;color:#334155;">執筆：${esc(p.author)} / ${esc(p.updatedAt)}</span>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-toggle="${esc(p.id)}">${p.status === "WIP" ? "Shipにする" : "WIPに戻す"}</button>
                <button type="button" class="btn btn-sm" data-edit="${esc(p.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(p.id)}">削除</button>
              </div>
            </div>
            <div class="md-preview">${renderSimpleMd(p.body)}</div>
          </article>
        `
      })
      .join("")

    el.querySelectorAll("[data-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = state.posts.find((x) => x.id === btn.dataset.toggle)
        if (!p) return
        p.status = p.status === "WIP" ? "Ship" : "WIP"
        saveState()
        renderAll()
        showToast(p.status === "Ship" ? "Ship It! で公開しました" : "WIPへ戻しました")
      })
    })
    el.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEdit(btn.dataset.edit))
    })
    el.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("この記事を削除しますか？")) return
        state.posts = state.posts.filter((x) => x.id !== btn.dataset.delete)
        saveState()
        renderAll()
        showToast("記事を削除しました")
      })
    })
  }

  function renderMasters() {
    const cList = document.getElementById("cat-chip-list")
    cList.innerHTML = state.categories
      .map(
        (c, i) =>
          `<span class="chip">${esc(c)} <button type="button" data-del-cat="${i}">×</button></span>`,
      )
      .join("")
    cList.querySelectorAll("[data-del-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.categories.splice(Number(btn.dataset.delCat), 1)
        saveState()
        renderAll()
        showToast("カテゴリ階層を削除しました")
      })
    })

    const tList = document.getElementById("tpl-chip-list")
    tList.innerHTML = state.templates
      .map(
        (t, i) =>
          `<span class="chip">${esc(t.name)} <button type="button" data-del-tpl="${i}">×</button></span>`,
      )
      .join("")
    tList.querySelectorAll("[data-del-tpl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.templates.splice(Number(btn.dataset.delTpl), 1)
        saveState()
        renderAll()
        showToast("テンプレートを削除しました")
      })
    })
  }

  function resetForm() {
    document.getElementById("edit-id").value = ""
    document.getElementById("form-heading").textContent = "新規Markdown記事を作成"
    document.getElementById("form-cancel-edit").classList.add("hidden")
    document.getElementById("post-form").reset()
    document.getElementById("live-preview").innerHTML = renderSimpleMd("")
  }

  function startEdit(id) {
    const p = state.posts.find((x) => x.id === id)
    if (!p) return
    document.getElementById("edit-id").value = p.id
    document.getElementById("form-heading").textContent = "Markdown記事を編集"
    document.getElementById("form-cancel-edit").classList.remove("hidden")
    document.getElementById("f-title").value = p.title
    document.getElementById("f-category").value = p.category || ""
    document.getElementById("f-author").value = p.author || ""
    document.getElementById("f-status").value = p.status
    document.getElementById("f-tags").value = (p.tags || []).join(", ")
    document.getElementById("f-body").value = p.body || ""
    document.getElementById("live-preview").innerHTML = renderSimpleMd(p.body)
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
  document.getElementById("filter-category").addEventListener("change", renderList)
  document.getElementById("filter-status").addEventListener("change", renderList)

  document.getElementById("f-body").addEventListener("input", (e) => {
    document.getElementById("live-preview").innerHTML = renderSimpleMd(e.target.value)
  })
  document.getElementById("template-picker").addEventListener("change", (e) => {
    const idx = e.target.value
    if (idx === "") return
    const tpl = state.templates[Number(idx)]
    if (tpl) {
      document.getElementById("f-body").value = tpl.body
      document.getElementById("live-preview").innerHTML = renderSimpleMd(tpl.body)
      showToast(`テンプレート「${tpl.name}」を挿入しました`)
    }
    e.target.value = ""
  })

  document.getElementById("form-reset-btn").addEventListener("click", resetForm)
  document.getElementById("form-cancel-edit").addEventListener("click", () => {
    resetForm()
    switchTab("list")
  })

  document.getElementById("post-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const tags = document
      .getElementById("f-tags")
      .value.split(/[,、]/)
      .map((s) => s.trim())
      .filter(Boolean)
    const item = {
      id: editId || "p-" + Date.now(),
      title: document.getElementById("f-title").value.trim(),
      category: document.getElementById("f-category").value.trim() || "未分類",
      author: document.getElementById("f-author").value.trim() || "担当者",
      status: document.getElementById("f-status").value,
      tags,
      body: document.getElementById("f-body").value,
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    if (editId) {
      const i = state.posts.findIndex((x) => x.id === editId)
      if (i >= 0) state.posts[i] = item
      showToast("記事を更新しました")
    } else {
      state.posts.unshift(item)
      showToast("記事を保存しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("add-cat-btn").addEventListener("click", () => {
    const inp = document.getElementById("new-cat-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.categories.includes(val)) {
      state.categories.push(val)
      saveState()
      renderAll()
      showToast("カテゴリ階層を追加しました")
    }
    inp.value = ""
  })

  document.getElementById("add-tpl-btn").addEventListener("click", () => {
    const name = document.getElementById("new-tpl-name").value.trim()
    const body = document.getElementById("new-tpl-body").value.trim()
    if (!name || !body) return showToast("テンプレート名と本文を入力してください")
    state.templates.push({ name, body })
    saveState()
    renderAll()
    document.getElementById("new-tpl-name").value = ""
    document.getElementById("new-tpl-body").value = ""
    showToast("テンプレートを追加しました")
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = ["ID", "カテゴリ階層", "タイトル", "ステータス", "執筆者", "タグ", "更新日"]
    const rows = state.posts.map((p) => [
      p.id,
      p.category,
      p.title,
      p.status,
      p.author,
      (p.tags || []).join(" "),
      p.updatedAt,
    ])
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }))
    a.download = "esa-daitai-wiki.csv"
    a.click()
    showToast("CSVを書き出しました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    )
    a.download = "esa-daitai-backup.json"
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
      if (!Array.isArray(parsed.posts)) throw new Error("invalid")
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

  document.getElementById("live-preview").innerHTML = renderSimpleMd("")
  renderAll()
})()
