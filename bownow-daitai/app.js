;(() => {
  const STORAGE_KEY = "joseg_demo_bownow_v1"

  const SAMPLE_DATA = {
    rules: [
      {
        id: "rl-1",
        name: "見積・個別相談フォーム送信",
        points: 40,
        category: "資料・フォーム",
        note: "当日中に営業担当から電話・メールで初回アプローチ",
      },
      {
        id: "rl-2",
        name: "料金表・導入事例ページ閲覧",
        points: 20,
        category: "Web行動",
        note: "比較検討フェーズの強いシグナル",
      },
      {
        id: "rl-3",
        name: "ホワイトペーパー・資料ダウンロード",
        points: 15,
        category: "資料・フォーム",
        note: "ダウンロード翌営業日にフォローメール送付",
      },
      {
        id: "rl-4",
        name: "メルマガ内URLクリック",
        points: 10,
        category: "メール反応",
        note: "2回以上連続クリックでWARM昇格",
      },
    ],
    leads: [
      {
        id: "ld-1",
        company: "株式会社アーク物流",
        person: "木村 俊介",
        email: "kimura@ark-logi.example",
        score: 85,
        phase: "商談化",
        owner: "営業・佐々木",
        lastAction: "料金表閲覧＋個別相談フォーム送信",
        nextDate: "2026-12-04",
        memo: "配車表のExcel管理から脱却したいニーズ。今週木曜14時にオンラインデモ確定。",
      },
      {
        id: "ld-2",
        company: "大成テック株式会社",
        person: "松本 彩",
        email: "matsumoto@taisei-tech.example",
        score: 75,
        phase: "架電・メール中",
        owner: "営業・佐々木",
        lastAction: "事例PDFダウンロード＋メルマガ2回クリック",
        nextDate: "2026-12-03",
        memo: "情報システム部ご担当。来期予算でMA見直し検討中。導入比較表を送付済み。",
      },
      {
        id: "ld-3",
        company: "合同会社グリーンワークス",
        person: "岡田 大輔",
        email: "okada@greenworks.example",
        score: 60,
        phase: "架電・メール中",
        owner: "営業・井上",
        lastAction: "オンライン勉強会参加＋アンケート回答",
        nextDate: "2026-12-06",
        memo: "「月額2万円のMAを使いこなせていない」と記載あり。軽量代替案を提案予定。",
      },
      {
        id: "ld-4",
        company: "桜井精密工業株式会社",
        person: "桜井 誠治",
        email: "sakurai@sakurai-seimitsu.example",
        score: 90,
        phase: "受注",
        owner: "営業・佐々木",
        lastAction: "見積承認・発注書受領",
        nextDate: "2026-12-10",
        memo: "自社専用リード管理ボードの本番化を受注。キックオフ日程を調整中。",
      },
      {
        id: "ld-5",
        company: "株式会社ネクストフード",
        person: "藤田 美咲",
        email: "fujita@nextfood.example",
        score: 30,
        phase: "未接触",
        owner: "営業・井上",
        lastAction: "展示会名刺交換＋初回お礼メール開封",
        nextDate: "2026-12-09",
        memo: "まずは事例メルマガで温度感を計測中。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(SAMPLE_DATA)
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.leads) && Array.isArray(parsed.rules)) return parsed
    } catch {
      // fallback
    }
    return structuredClone(SAMPLE_DATA)
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(showToast._t)
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2400)
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function getTemp(score) {
    if (score >= 70) return "HOT"
    if (score >= 40) return "WARM"
    return "COLD"
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const active = b.dataset.tab === tabName
      b.classList.toggle("active", active)
      b.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.dataset.panel !== tabName)
    })
  }

  function renderKPIs() {
    const total = state.leads.length
    const hot = state.leads.filter((l) => l.score >= 70).length
    const deal = state.leads.filter((l) => l.phase === "商談化" || l.phase === "受注").length
    const avg = total ? Math.round(state.leads.reduce((a, b) => a + b.score, 0) / total) : 0

    document.getElementById("kpi-total").textContent = `${total}社`
    document.getElementById("kpi-hot").textContent = `${hot}社`
    document.getElementById("kpi-deal").textContent = `${deal}社`
    document.getElementById("kpi-avg").textContent = `${avg}点`
    document.getElementById("record-count-text").textContent =
      `見込み客 ${total}社 ／ 加点ルール ${state.rules.length}件`
  }

  function renderLeads() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const temp = document.getElementById("filter-temp").value
    const phase = document.getElementById("filter-phase").value

    const list = [...state.leads]
      .sort((a, b) => b.score - a.score)
      .filter((l) => {
        if (temp && getTemp(l.score) !== temp) return false
        if (phase && l.phase !== phase) return false
        if (kw) {
          const hay = `${l.company} ${l.person} ${l.lastAction} ${l.owner} ${l.memo}`.toLowerCase()
          if (!hay.includes(kw)) return false
        }
        return true
      })

    const container = document.getElementById("lead-list")
    if (list.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する見込み客がありません。</div>`
      return
    }

    container.innerHTML = list
      .map((l) => {
        const t = getTemp(l.score)
        const tempBadge =
          t === "HOT" ? "badge-danger" : t === "WARM" ? "badge-warning" : "badge-muted"
        const fillClass = t === "HOT" ? "is-hot" : t === "WARM" ? "is-warm" : ""
        const phaseBadge =
          l.phase === "受注" || l.phase === "商談化" ? "badge-primary" : "badge-accent"

        return `
        <article class="item-card">
          <div class="item-top">
            <div>
              <div class="item-title">${escapeHtml(l.company)} <span class="item-sub">／ ${escapeHtml(l.person)}</span></div>
              <div class="item-sub">${escapeHtml(l.email || "メール未記入")}</div>
            </div>
            <div class="badge-row">
              <span class="badge ${tempBadge}">${t}</span>
              <span class="badge ${phaseBadge}">${escapeHtml(l.phase)}</span>
            </div>
          </div>
          <div class="score-bar-wrap">
            <div class="score-track"><div class="score-fill ${fillClass}" style="width:${Math.min(100, Math.max(0, l.score))}%"></div></div>
            <span class="score-num">${l.score} / 100点</span>
          </div>
          <div class="meta-grid">
            <span>⚡ 直近行動：${escapeHtml(l.lastAction || "-")}</span>
            <span>👤 担当：${escapeHtml(l.owner || "未定")}</span>
            <span>📅 次回フォロー：${escapeHtml(l.nextDate || "-")}</span>
          </div>
          ${l.memo ? `<div class="item-memo">${escapeHtml(l.memo)}</div>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm btn-primary" data-action="plus10" data-id="${escapeHtml(l.id)}">＋10pt 加点</button>
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(l.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${escapeHtml(l.id)}">🗑️ 削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderRules() {
    const container = document.getElementById("rule-list")
    if (state.rules.length === 0) {
      container.innerHTML = `<div class="empty-state">加点ルールがまだ登録されていません。</div>`
      return
    }
    container.innerHTML = state.rules
      .map(
        (r) => `
      <article class="item-card">
        <div class="item-top">
          <div>
            <div class="item-title">${escapeHtml(r.name)}</div>
            <div class="item-sub">${escapeHtml(r.note || "メモなし")}</div>
          </div>
          <div class="badge-row">
            <span class="badge badge-accent">${escapeHtml(r.category)}</span>
            <span class="badge badge-primary">＋${escapeHtml(r.points)}pt</span>
          </div>
        </div>
        <div class="item-actions">
          <button type="button" class="btn btn-sm btn-danger" data-delete-rule="${escapeHtml(r.id)}">🗑️ 削除</button>
        </div>
      </article>`,
      )
      .join("")
  }

  function renderAll() {
    renderKPIs()
    renderLeads()
    renderRules()
  }

  function resetForm() {
    document.getElementById("lead-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-score").value = "50"
    document.getElementById("form-title").textContent = "新規見込み客の登録"
    document.getElementById("form-submit-btn").textContent = "💾 見込み客を保存"
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  ;["filter-keyword", "filter-temp", "filter-phase"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderLeads)
    document.getElementById(id).addEventListener("change", renderLeads)
  })

  document.getElementById("lead-list").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]")
    if (!btn) return
    const idx = state.leads.findIndex((l) => l.id === btn.dataset.id)
    if (idx === -1) return
    const lead = state.leads[idx]

    if (btn.dataset.action === "plus10") {
      lead.score = Math.min(100, lead.score + 10)
      saveState()
      renderAll()
      showToast(`${lead.company}のスコアを${lead.score}点に更新しました`)
    } else if (btn.dataset.action === "edit") {
      document.getElementById("f-id").value = lead.id
      document.getElementById("f-company").value = lead.company
      document.getElementById("f-person").value = lead.person
      document.getElementById("f-email").value = lead.email || ""
      document.getElementById("f-score").value = lead.score
      document.getElementById("f-phase").value = lead.phase
      document.getElementById("f-owner").value = lead.owner || ""
      document.getElementById("f-action").value = lead.lastAction || ""
      document.getElementById("f-next-date").value = lead.nextDate || ""
      document.getElementById("f-memo").value = lead.memo || ""
      document.getElementById("form-title").textContent = "見込み客情報の編集"
      document.getElementById("form-submit-btn").textContent = "💾 変更を保存"
      switchTab("form")
    } else if (btn.dataset.action === "delete") {
      if (!confirm(`「${lead.company}」を削除してよろしいですか？`)) return
      state.leads.splice(idx, 1)
      saveState()
      renderAll()
      showToast("見込み客を削除しました")
    }
  })

  document.getElementById("lead-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const payload = {
      id: id || `ld-${Date.now()}`,
      company: document.getElementById("f-company").value.trim(),
      person: document.getElementById("f-person").value.trim(),
      email: document.getElementById("f-email").value.trim(),
      score: Math.min(100, Math.max(0, Number(document.getElementById("f-score").value) || 0)),
      phase: document.getElementById("f-phase").value,
      owner: document.getElementById("f-owner").value.trim(),
      lastAction: document.getElementById("f-action").value.trim(),
      nextDate: document.getElementById("f-next-date").value,
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      const idx = state.leads.findIndex((l) => l.id === id)
      if (idx !== -1) state.leads[idx] = payload
      showToast("見込み客情報を更新しました")
    } else {
      state.leads.unshift(payload)
      showToast("新規見込み客を登録しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("form-reset-btn").addEventListener("click", resetForm)

  document.getElementById("rule-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("r-name").value.trim()
    if (!name) return
    state.rules.push({
      id: `rl-${Date.now()}`,
      name,
      points: Math.max(1, Number(document.getElementById("r-points").value) || 10),
      category: document.getElementById("r-category").value,
      note: document.getElementById("r-note").value.trim(),
    })
    saveState()
    e.target.reset()
    renderAll()
    showToast("加点ルールを追加しました")
  })

  document.getElementById("rule-list").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-delete-rule]")
    if (!btn) return
    if (!confirm("この加点ルールを削除してよろしいですか？")) return
    state.rules = state.rules.filter((r) => r.id !== btn.dataset.deleteRule)
    saveState()
    renderAll()
    showToast("加点ルールを削除しました")
  })

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const headers = [
      "企業名",
      "担当者名",
      "メール",
      "スコア",
      "温度感",
      "フェーズ",
      "営業担当",
      "直近アクション",
      "次回フォロー日",
      "メモ",
    ]
    const rows = state.leads.map((l) =>
      [
        l.company,
        l.person,
        l.email,
        l.score,
        getTemp(l.score),
        l.phase,
        l.owner,
        l.lastAction,
        l.nextDate,
        l.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `bownow-leads-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `bownow-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを保存しました")
  })

  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed.leads) || !Array.isArray(parsed.rules)) throw new Error()
        state = parsed
        saveState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSON形式が正しくありません")
      }
      e.target.value = ""
    }
    reader.readAsText(file)
  })

  document.getElementById("btn-reload-sample").addEventListener("click", () => {
    if (!confirm("サンプルデータで上書きしてよろしいですか？")) return
    state = structuredClone(SAMPLE_DATA)
    saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  })

  document.getElementById("btn-clear-all").addEventListener("click", () => {
    if (!confirm("全データを削除してよろしいですか？")) return
    state = { rules: [], leads: [] }
    saveState()
    renderAll()
    showToast("全データを初期化しました")
  })

  renderAll()
})()
