;(() => {
  const STORAGE_KEY = "joseg_teachme_biz_daitai_v1"

  const DEFAULT_DATA = {
    categories: ["開店・閉店業務", "接客・電話対応", "事務・請求処理", "新人オンボーディング"],
    departments: ["店舗スタッフ", "バックオフィス", "営業チーム", "全社共通"],
    manuals: [
      {
        id: "m-1",
        title: "開店前レジ立ち上げ＆釣銭準備手順",
        category: "開店・閉店業務",
        department: "店舗スタッフ",
        status: "公開中",
        minutes: 10,
        desc: "毎朝9:30までに誰がシフトに入っても同じ手順でレジを開局するための標準マニュアルです。",
        updatedAt: "2026-12-01",
        steps: [
          {
            title: "金庫から釣銭トレイを取り出す",
            body: "レジ用固定釣銭（50,000円）を金庫から取り出し、各金種の枚数表と照合する。",
            tip: "1,000円札が20枚未満の日は店長へ両替依頼を連絡する。",
          },
          {
            title: "POSタブレットとレシートプリンタの電源ON",
            body: "主電源を入れ、Wi-Fi接続とロール紙残量を確認してから開局ボタンを押す。",
            tip: "ロール紙に赤いラインが見えたら開店前に必ず交換する。",
          },
          {
            title: "点検レシートを1枚出力してファイルに綴じる",
            body: "開局時刻と初期釣銭額が印字されたレシートをレジ横バインダーに保管する。",
            tip: "",
          },
        ],
      },
      {
        id: "m-2",
        title: "月末の請求書発行〜送付チェック手順",
        category: "事務・請求処理",
        department: "バックオフィス",
        status: "公開中",
        minutes: 20,
        desc: "毎月末営業日に漏れ・金額ミスゼロで取引先へ請求書を送付するための手順書です。",
        updatedAt: "2026-11-28",
        steps: [
          {
            title: "納品完了リストと受注金額を突合する",
            body: "今月納品済みの案件を抽出し、見積書と請求額・消費税区分にズレがないか確認する。",
            tip: "源泉徴収対象の個人事業主案件は備考欄の計算式を二重チェック。",
          },
          {
            title: "PDF生成とファイル名統一",
            body: "「202612_請求書_株式会社〇〇様.pdf」の形式で保存フォルダへ格納する。",
            tip: "",
          },
          {
            title: "メール送信と送付ステータス更新",
            body: "定型文で送付し、管理台帳のステータスを「送付済」へ変更する。",
            tip: "添付ファイル取り違え防止のため送信前に必ずPDFを1回開く。",
          },
        ],
      },
      {
        id: "m-3",
        title: "新入社員 初日アカウント発行＆PCセットアップ",
        category: "新人オンボーディング",
        department: "全社共通",
        status: "下書き",
        minutes: 30,
        desc: "入社初日の午前中にメール・チャット・社内フォルダの初期設定を完了させるチェック手順。",
        updatedAt: "2026-12-02",
        steps: [
          {
            title: "社用メールアドレスと2段階認証の設定",
            body: "Google Workspace管理画面でアカウントを作成し、初回ログイン後に2段階認証を有効化する。",
            tip: "初期パスワードは口頭または別経路で共有する。",
          },
          {
            title: "業務用チャット・カレンダー権限の付与",
            body: "所属部署のチャンネルと共有カレンダーへ招待し、通知設定を確認する。",
            tip: "",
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
      if (!Array.isArray(parsed.manuals)) return structuredClone(DEFAULT_DATA)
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
    const el = document.getElementById("last-saved-text")
    if (el) el.textContent = `最終保存：${hh}:${mm}（ブラウザ内）`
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

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function renderSelectOptions() {
    const fCat = document.getElementById("filter-category")
    const curFilterCat = fCat.value
    fCat.innerHTML =
      '<option value="">すべてのカテゴリ</option>' +
      state.categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")
    fCat.value = curFilterCat

    const formCat = document.getElementById("f-category")
    const curFormCat = formCat.value
    formCat.innerHTML = state.categories
      .map((c) => `<option value="${esc(c)}">${esc(c)}</option>`)
      .join("")
    if (curFormCat && state.categories.includes(curFormCat)) formCat.value = curFormCat

    const formDept = document.getElementById("f-dept")
    const curDept = formDept.value
    formDept.innerHTML = state.departments
      .map((d) => `<option value="${esc(d)}">${esc(d)}</option>`)
      .join("")
    if (curDept && state.departments.includes(curDept)) formDept.value = curDept
  }

  function renderKPI() {
    const total = state.manuals.length
    const pub = state.manuals.filter((m) => m.status === "公開中").length
    const draft = state.manuals.filter((m) => m.status === "下書き").length
    const steps = state.manuals.reduce((sum, m) => sum + (m.steps?.length || 0), 0)
    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-published").textContent = `${pub}件`
    document.getElementById("kpi-draft").textContent = `${draft}件`
    document.getElementById("kpi-steps").textContent = `${steps}手順`
  }

  function renderList() {
    const q = document.getElementById("filter-query").value.trim().toLowerCase()
    const cat = document.getElementById("filter-category").value
    const st = document.getElementById("filter-status").value

    const filtered = state.manuals.filter((m) => {
      if (cat && m.category !== cat) return false
      if (st && m.status !== st) return false
      if (q) {
        const hay = [
          m.title,
          m.desc,
          m.category,
          m.department,
          ...(m.steps || []).flatMap((s) => [s.title, s.body, s.tip]),
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const container = document.getElementById("manual-list")
    if (filtered.length === 0) {
      container.innerHTML = '<div class="empty-state">条件に一致するマニュアルがありません。</div>'
      return
    }

    container.innerHTML = filtered
      .map((m) => {
        const statusCls = m.status === "公開中" ? "badge-published" : "badge-draft"
        const stepsHtml = (m.steps || [])
          .map(
            (s, i) => `
          <div class="step-preview-card">
            <div class="step-num">STEP ${i + 1}</div>
            <div class="step-heading">${esc(s.title)}</div>
            <p class="step-body">${esc(s.body)}</p>
            ${s.tip ? `<div class="step-tip">注意点：${esc(s.tip)}</div>` : ""}
          </div>
        `,
          )
          .join("")

        return `
          <article class="manual-item">
            <div class="manual-top">
              <div>
                <h3 class="manual-title">${esc(m.title)}</h3>
                <div class="badge-row">
                  <span class="badge ${statusCls}">${esc(m.status)}</span>
                  <span class="badge badge-cat">${esc(m.category)}</span>
                  <span class="badge badge-dept">${esc(m.department)}</span>
                  <span class="badge" style="background:#e2e8f0;color:#334155;">目安 ${esc(m.minutes)}分・全${(m.steps || []).length}ステップ</span>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit="${esc(m.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(m.id)}">削除</button>
              </div>
            </div>
            ${m.desc ? `<p class="manual-desc">${esc(m.desc)}</p>` : ""}
            <div class="step-preview-list">${stepsHtml}</div>
          </article>
        `
      })
      .join("")

    container.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEdit(btn.dataset.edit))
    })
    container.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("このマニュアルを削除しますか？")) return
        state.manuals = state.manuals.filter((m) => m.id !== btn.dataset.delete)
        saveState()
        renderAll()
        showToast("マニュアルを削除しました")
      })
    })
  }

  let draftSteps = [
    { title: "", body: "", tip: "" },
    { title: "", body: "", tip: "" },
  ]

  function renderStepEditor() {
    const list = document.getElementById("step-editor-list")
    list.innerHTML = draftSteps
      .map(
        (s, idx) => `
      <div class="step-editor-row" data-step-idx="${idx}">
        <div class="step-editor-head">
          <strong>STEP ${idx + 1}</strong>
          <div class="btn-row">
            ${draftSteps.length > 1 ? `<button type="button" class="btn btn-danger btn-sm" data-remove-step="${idx}">この手順を削除</button>` : ""}
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group full">
            <label>手順タイトル</label>
            <input type="text" data-step-field="title" data-idx="${idx}" value="${esc(s.title)}" placeholder="例：〇〇の電源を入れる" required />
          </div>
          <div class="form-group full">
            <label>具体的な作業内容</label>
            <textarea data-step-field="body" data-idx="${idx}" placeholder="誰が読んでも迷わない具体的な操作手順">${esc(s.body)}</textarea>
          </div>
          <div class="form-group full">
            <label>注意点・よくあるミス（任意）</label>
            <input type="text" data-step-field="tip" data-idx="${idx}" value="${esc(s.tip)}" placeholder="例：〇〇を忘れるとエラーになります" />
          </div>
        </div>
      </div>
    `,
      )
      .join("")

    list.querySelectorAll("[data-step-field]").forEach((el) => {
      el.addEventListener("input", () => {
        const idx = Number(el.dataset.idx)
        draftSteps[idx][el.dataset.stepField] = el.value
      })
    })
    list.querySelectorAll("[data-remove-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftSteps.splice(Number(btn.dataset.removeStep), 1)
        renderStepEditor()
      })
    })
  }

  function resetForm() {
    document.getElementById("edit-id").value = ""
    document.getElementById("form-heading").textContent = "新規マニュアルを登録"
    document.getElementById("form-cancel-edit").classList.add("hidden")
    document.getElementById("manual-form").reset()
    draftSteps = [
      { title: "", body: "", tip: "" },
      { title: "", body: "", tip: "" },
    ]
    renderStepEditor()
  }

  function startEdit(id) {
    const m = state.manuals.find((x) => x.id === id)
    if (!m) return
    document.getElementById("edit-id").value = m.id
    document.getElementById("form-heading").textContent = "マニュアルを編集"
    document.getElementById("form-cancel-edit").classList.remove("hidden")
    document.getElementById("f-title").value = m.title
    document.getElementById("f-category").value = m.category
    document.getElementById("f-dept").value = m.department
    document.getElementById("f-status").value = m.status
    document.getElementById("f-minutes").value = m.minutes
    document.getElementById("f-desc").value = m.desc || ""
    draftSteps = (m.steps || []).map((s) => ({ ...s }))
    if (draftSteps.length === 0) draftSteps = [{ title: "", body: "", tip: "" }]
    renderStepEditor()
    switchTab("form")
  }

  function renderMasters() {
    const catList = document.getElementById("category-chip-list")
    catList.innerHTML = state.categories
      .map(
        (c, i) => `
      <span class="chip">${esc(c)} <button type="button" data-del-cat="${i}" aria-label="削除">×</button></span>
    `,
      )
      .join("")
    catList.querySelectorAll("[data-del-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.categories.length <= 1) return showToast("カテゴリは最低1件必要です")
        state.categories.splice(Number(btn.dataset.delCat), 1)
        saveState()
        renderAll()
        showToast("カテゴリを削除しました")
      })
    })

    const deptList = document.getElementById("dept-chip-list")
    deptList.innerHTML = state.departments
      .map(
        (d, i) => `
      <span class="chip">${esc(d)} <button type="button" data-del-dept="${i}" aria-label="削除">×</button></span>
    `,
      )
      .join("")
    deptList.querySelectorAll("[data-del-dept]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.departments.length <= 1) return showToast("部署は最低1件必要です")
        state.departments.splice(Number(btn.dataset.delDept), 1)
        saveState()
        renderAll()
        showToast("部署を削除しました")
      })
    })
  }

  function renderAll() {
    renderSelectOptions()
    renderKPI()
    renderList()
    renderMasters()
  }

  // Event bindings
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  document.getElementById("filter-query").addEventListener("input", renderList)
  document.getElementById("filter-category").addEventListener("change", renderList)
  document.getElementById("filter-status").addEventListener("change", renderList)

  document.getElementById("add-step-btn").addEventListener("click", () => {
    draftSteps.push({ title: "", body: "", tip: "" })
    renderStepEditor()
  })
  document.getElementById("form-reset-btn").addEventListener("click", resetForm)
  document.getElementById("form-cancel-edit").addEventListener("click", () => {
    resetForm()
    switchTab("list")
  })

  document.getElementById("manual-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const item = {
      id: editId || "m-" + Date.now(),
      title: document.getElementById("f-title").value.trim(),
      category: document.getElementById("f-category").value,
      department: document.getElementById("f-dept").value,
      status: document.getElementById("f-status").value,
      minutes: Number(document.getElementById("f-minutes").value) || 10,
      desc: document.getElementById("f-desc").value.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
      steps: draftSteps.filter((s) => s.title.trim() || s.body.trim()),
    }
    if (editId) {
      const idx = state.manuals.findIndex((m) => m.id === editId)
      if (idx >= 0) state.manuals[idx] = item
      showToast("マニュアルを更新しました")
    } else {
      state.manuals.unshift(item)
      showToast("新規マニュアルを保存しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("add-category-btn").addEventListener("click", () => {
    const inp = document.getElementById("new-category-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.categories.includes(val)) {
      state.categories.push(val)
      saveState()
      renderAll()
      showToast("カテゴリを追加しました")
    }
    inp.value = ""
  })

  document.getElementById("add-dept-btn").addEventListener("click", () => {
    const inp = document.getElementById("new-dept-input")
    const val = inp.value.trim()
    if (!val) return
    if (!state.departments.includes(val)) {
      state.departments.push(val)
      saveState()
      renderAll()
      showToast("部署を追加しました")
    }
    inp.value = ""
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = [
      "ID",
      "タイトル",
      "カテゴリ",
      "対象部署",
      "状態",
      "所要時間(分)",
      "ステップ数",
      "手順概要",
    ]
    const rows = state.manuals.map((m) => [
      m.id,
      m.title,
      m.category,
      m.department,
      m.status,
      m.minutes,
      (m.steps || []).length,
      (m.steps || []).map((s, i) => `STEP${i + 1}:${s.title}`).join(" / "),
    ])
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "teachme-biz-daitai-manuals.csv"
    a.click()
    showToast("CSVを書き出しました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "teachme-biz-daitai-backup.json"
    a.click()
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("import-json-btn").addEventListener("click", () => {
    document.getElementById("import-json-input").click()
  })

  document.getElementById("import-json-input").addEventListener("change", async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!Array.isArray(parsed.manuals)) throw new Error("invalid")
      state = parsed
      saveState()
      renderAll()
      showToast("JSONからデータを復元しました")
    } catch {
      showToast("JSON形式が正しくありません")
    }
    e.target.value = ""
  })

  document.getElementById("reset-sample-btn").addEventListener("click", () => {
    if (!confirm("入力データを初期化し、サンプルデータに戻しますか？")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    renderAll()
    showToast("サンプルデータへ初期化しました")
  })

  renderStepEditor()
  renderAll()
})()
