;(() => {
  const STORAGE_KEY = "joseg_demo_myasp_v1"

  const SAMPLE_DATA = {
    scenarios: [
      {
        id: "sc-1",
        name: "無料資料請求後 7日間ステップ",
        steps: 7,
        interval: "登録直後〜毎日18時",
        goal: "個別相談の予約獲得",
        outline:
          "1通目:資料URL案内 / 2通目:よくある失敗3選 / 3通目:中小企業の削減事例 / 5通目:Q&A / 7通目:個別相談案内",
      },
      {
        id: "sc-2",
        name: "セミナー申込者フォロー（5通）",
        steps: 5,
        interval: "申込直後・前日・当日・翌日・3日後",
        goal: "セミナー出席率向上＆アンケート回収",
        outline:
          "1通目:視聴URL / 2通目:事前ワーク / 3通目:開始1時間前リマインド / 4通目:アーカイブ案内 / 5通目:個別質問受付",
      },
      {
        id: "sc-3",
        name: "既存顧客向け 月次ニュースレター",
        steps: 12,
        interval: "毎月第1火曜 10時",
        goal: "継続利用・追加相談の創出",
        outline: "毎月の改善事例・業務自動化の最新ノウハウ・アップデート案内を定期配信",
      },
    ],
    readers: [
      {
        id: "r-1",
        name: "高橋 誠",
        company: "株式会社ミライ設備",
        email: "takahashi@mirai-setsubi.example",
        scenarioId: "sc-1",
        status: "配信中",
        step: 4,
        source: "無料PDF資料請求",
        tags: "法人, 経営者, クリックあり",
        registeredAt: "2026-11-26",
        memo: "3通目の削減事例リンクを2回クリック。5通目後に個別連絡予定。",
      },
      {
        id: "r-2",
        name: "中村 由美",
        company: "なかむら税理士事務所",
        email: "nakamura@tax-naka.example",
        scenarioId: "sc-1",
        status: "商談化",
        step: 7,
        source: "ブログ記事内フォーム",
        tags: "士業, 個別相談済",
        registeredAt: "2026-11-18",
        memo: "7通目から個別相談を予約。社内台帳の自作相談を進行中。",
      },
      {
        id: "r-3",
        name: "鈴木 健太",
        company: "合同会社クロスイースト",
        email: "suzuki@crosseast.example",
        scenarioId: "sc-2",
        status: "配信中",
        step: 2,
        source: "12月オンライン勉強会",
        tags: "セミナー申込, IT担当",
        registeredAt: "2026-11-30",
        memo: "事前アンケートで「メルマガ配信費を見直したい」と回答。",
      },
      {
        id: "r-4",
        name: "伊藤 真理子",
        company: "アトリエ花音",
        email: "ito@atelier-kanon.example",
        scenarioId: "sc-3",
        status: "完了",
        step: 12,
        source: "既存クライアント",
        tags: "既存顧客, リピート",
        registeredAt: "2026-01-10",
        memo: "毎月開封率高め。来期の新規LP相談見込みあり。",
      },
      {
        id: "r-5",
        name: "渡辺 浩二",
        company: "渡辺金属加工株式会社",
        email: "watanabe@wk-metal.example",
        scenarioId: "sc-1",
        status: "配信中",
        step: 1,
        source: "展示会名刺交換",
        tags: "製造業, 新規",
        registeredAt: "2026-12-01",
        memo: "展示会後に資料請求。1通目開封確認済み。",
      },
      {
        id: "r-6",
        name: "小林 亮",
        company: "個人事業（Web制作）",
        email: "kobayashi@web-koba.example",
        scenarioId: "sc-2",
        status: "停止",
        step: 3,
        source: "SNS告知",
        tags: "配信停止希望",
        registeredAt: "2026-11-12",
        memo: "本人希望により配信停止。再登録まで対象外。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(SAMPLE_DATA)
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.readers) && Array.isArray(parsed.scenarios)) return parsed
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

  function getScenario(id) {
    return state.scenarios.find((s) => s.id === id)
  }

  function statusBadgeClass(status) {
    if (status === "配信中") return "badge-primary"
    if (status === "商談化") return "badge-success"
    if (status === "完了") return "badge-accent"
    return "badge-warning"
  }

  function renderScenarioSelects() {
    const filterSel = document.getElementById("filter-scenario")
    const formSel = document.getElementById("f-scenario")
    const prevFilter = filterSel.value
    const prevForm = formSel.value

    filterSel.innerHTML =
      `<option value="">すべてのシナリオ</option>` +
      state.scenarios
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
    formSel.innerHTML = state.scenarios
      .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
      .join("")

    if (prevFilter) filterSel.value = prevFilter
    if (prevForm) formSel.value = prevForm
  }

  function renderKPIs() {
    const total = state.readers.length
    const active = state.readers.filter((r) => r.status === "配信中").length
    const done = state.readers.filter((r) => r.status === "完了" || r.status === "商談化").length
    const stopped = state.readers.filter((r) => r.status === "停止").length

    document.getElementById("kpi-total").textContent = `${total}名`
    document.getElementById("kpi-active").textContent = `${active}名`
    document.getElementById("kpi-done").textContent = `${done}名`
    document.getElementById("kpi-stopped").textContent = `${stopped}名`
    document.getElementById("record-count-text").textContent =
      `読者 ${total}件 ／ シナリオ ${state.scenarios.length}本`
  }

  function renderReaders() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const sc = document.getElementById("filter-scenario").value
    const st = document.getElementById("filter-status").value

    const list = state.readers.filter((r) => {
      if (sc && r.scenarioId !== sc) return false
      if (st && r.status !== st) return false
      if (kw) {
        const hay = `${r.name} ${r.company} ${r.email} ${r.tags} ${r.memo}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    const container = document.getElementById("reader-list")
    if (list.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する読者が見つかりません。</div>`
      return
    }

    container.innerHTML = list
      .map((r) => {
        const scenario = getScenario(r.scenarioId)
        const totalSteps = scenario ? scenario.steps : 7
        const tagsHtml = (r.tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => `<span class="badge badge-muted">#${escapeHtml(t)}</span>`)
          .join("")

        return `
        <article class="item-card">
          <div class="item-top">
            <div>
              <div class="item-title">${escapeHtml(r.name)} <span class="item-sub">（${escapeHtml(r.company || "個人")}）</span></div>
              <div class="item-sub">${escapeHtml(r.email)}</div>
            </div>
            <div class="badge-row">
              <span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
              <span class="badge badge-accent">${escapeHtml(r.step)} / ${totalSteps}通目</span>
            </div>
          </div>
          <div class="meta-grid">
            <span>✉️ シナリオ：${escapeHtml(scenario ? scenario.name : "未設定")}</span>
            <span>📍 経路：${escapeHtml(r.source || "未記入")}</span>
            <span>📅 登録日：${escapeHtml(r.registeredAt || "-")}</span>
          </div>
          ${tagsHtml ? `<div class="badge-row">${tagsHtml}</div>` : ""}
          ${r.memo ? `<div class="item-memo">${escapeHtml(r.memo)}</div>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm btn-primary" data-action="advance" data-id="${escapeHtml(r.id)}">▶ 次のステップへ</button>
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(r.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${escapeHtml(r.id)}">🗑️ 削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderScenarios() {
    const container = document.getElementById("scenario-list")
    if (state.scenarios.length === 0) {
      container.innerHTML = `<div class="empty-state">シナリオがまだ登録されていません。</div>`
      return
    }
    container.innerHTML = state.scenarios
      .map((s) => {
        const count = state.readers.filter((r) => r.scenarioId === s.id).length
        return `
        <article class="item-card">
          <div class="item-top">
            <div>
              <div class="item-title">${escapeHtml(s.name)}</div>
              <div class="item-sub">配信間隔：${escapeHtml(s.interval || "未設定")} ／ ゴール：${escapeHtml(s.goal || "未設定")}</div>
            </div>
            <div class="badge-row">
              <span class="badge badge-primary">全${escapeHtml(s.steps)}通</span>
              <span class="badge badge-accent">割当 ${count}名</span>
            </div>
          </div>
          ${s.outline ? `<div class="item-memo">${escapeHtml(s.outline)}</div>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm btn-danger" data-delete-scenario="${escapeHtml(s.id)}">🗑️ このシナリオを削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderAll() {
    renderScenarioSelects()
    renderKPIs()
    renderReaders()
    renderScenarios()
  }

  function resetReaderForm() {
    document.getElementById("reader-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("form-title").textContent = "新規読者の登録"
    document.getElementById("form-submit-btn").textContent = "💾 読者を保存する"
  }

  // Events
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetReaderForm()
    switchTab("form")
  })
  ;["filter-keyword", "filter-scenario", "filter-status"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderReaders)
    document.getElementById(id).addEventListener("change", renderReaders)
  })

  document.getElementById("reader-list").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]")
    if (!btn) return
    const id = btn.dataset.id
    const idx = state.readers.findIndex((r) => r.id === id)
    if (idx === -1) return
    const reader = state.readers[idx]

    if (btn.dataset.action === "advance") {
      const sc = getScenario(reader.scenarioId)
      const maxSteps = sc ? sc.steps : 7
      if (reader.step < maxSteps) {
        reader.step += 1
        if (reader.step >= maxSteps && reader.status === "配信中") reader.status = "完了"
        saveState()
        renderAll()
        showToast(`${reader.name}さんのステップを${reader.step}通目へ更新しました`)
      } else {
        showToast("すでに最終ステップに到達しています")
      }
    } else if (btn.dataset.action === "edit") {
      document.getElementById("f-id").value = reader.id
      document.getElementById("f-name").value = reader.name
      document.getElementById("f-company").value = reader.company || ""
      document.getElementById("f-email").value = reader.email
      document.getElementById("f-scenario").value = reader.scenarioId
      document.getElementById("f-status").value = reader.status
      document.getElementById("f-step").value = reader.step
      document.getElementById("f-source").value = reader.source || ""
      document.getElementById("f-tags").value = reader.tags || ""
      document.getElementById("f-memo").value = reader.memo || ""
      document.getElementById("form-title").textContent = "読者情報の編集"
      document.getElementById("form-submit-btn").textContent = "💾 変更を保存する"
      switchTab("form")
    } else if (btn.dataset.action === "delete") {
      if (!confirm(`「${reader.name}」さんを削除してよろしいですか？`)) return
      state.readers.splice(idx, 1)
      saveState()
      renderAll()
      showToast("読者を削除しました")
    }
  })

  document.getElementById("reader-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const payload = {
      id: id || `r-${Date.now()}`,
      name: document.getElementById("f-name").value.trim(),
      company: document.getElementById("f-company").value.trim(),
      email: document.getElementById("f-email").value.trim(),
      scenarioId: document.getElementById("f-scenario").value,
      status: document.getElementById("f-status").value,
      step: Math.max(1, Number(document.getElementById("f-step").value) || 1),
      source: document.getElementById("f-source").value.trim(),
      tags: document.getElementById("f-tags").value.trim(),
      memo: document.getElementById("f-memo").value.trim(),
      registeredAt: new Date().toISOString().slice(0, 10),
    }

    if (id) {
      const idx = state.readers.findIndex((r) => r.id === id)
      if (idx !== -1) {
        payload.registeredAt = state.readers[idx].registeredAt
        state.readers[idx] = payload
      }
      showToast("読者情報を更新しました")
    } else {
      state.readers.unshift(payload)
      showToast("新規読者を登録しました")
    }
    saveState()
    resetReaderForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("form-reset-btn").addEventListener("click", resetReaderForm)

  document.getElementById("scenario-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("s-name").value.trim()
    if (!name) return
    state.scenarios.push({
      id: `sc-${Date.now()}`,
      name,
      steps: Math.max(1, Number(document.getElementById("s-steps").value) || 5),
      interval: document.getElementById("s-interval").value.trim(),
      goal: document.getElementById("s-goal").value.trim(),
      outline: document.getElementById("s-outline").value.trim(),
    })
    saveState()
    e.target.reset()
    renderAll()
    showToast("ステップシナリオを追加しました")
  })

  document.getElementById("scenario-list").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-delete-scenario]")
    if (!btn) return
    const id = btn.dataset.deleteScenario
    const sc = getScenario(id)
    if (!confirm(`シナリオ「${sc ? sc.name : ""}」を削除しますか？`)) return
    state.scenarios = state.scenarios.filter((s) => s.id !== id)
    saveState()
    renderAll()
    showToast("シナリオを削除しました")
  })

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const headers = [
      "氏名",
      "会社名",
      "メール",
      "シナリオ",
      "ステータス",
      "現在通目",
      "登録経路",
      "タグ",
      "登録日",
      "メモ",
    ]
    const rows = state.readers.map((r) => {
      const sc = getScenario(r.scenarioId)
      return [
        r.name,
        r.company,
        r.email,
        sc ? sc.name : "",
        r.status,
        r.step,
        r.source,
        r.tags,
        r.registeredAt,
        r.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `myasp-readers-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `myasp-backup-${new Date().toISOString().slice(0, 10)}.json`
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
        if (!Array.isArray(parsed.readers) || !Array.isArray(parsed.scenarios)) {
          throw new Error("invalid")
        }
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
    if (!confirm("現在のデータをサンプルデータで上書きしてよろしいですか？")) return
    state = structuredClone(SAMPLE_DATA)
    saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  })

  document.getElementById("btn-clear-all").addEventListener("click", () => {
    if (!confirm("読者データとシナリオをすべて削除してよろしいですか？")) return
    state = { scenarios: [], readers: [] }
    saveState()
    renderAll()
    showToast("全データを初期化しました")
  })

  renderAll()
})()
