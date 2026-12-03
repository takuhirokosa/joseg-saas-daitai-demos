;(() => {
  const STORAGE_KEY = "joseg_demo_satori_v1"

  const SAMPLE_DATA = {
    channels: [
      {
        id: "ch-1",
        name: "SEO記事・比較資料ダウンロード",
        type: "インバウンド（Web）",
        flow: "DL直後に資料送付→3日後に導入事例→7日後に個別ヒアリング案内",
      },
      {
        id: "ch-2",
        name: "共催ウェビナー・オンライン勉強会",
        type: "ウェビナー・イベント",
        flow: "アンケート高評価層へ翌営業日にアーカイブ＋個別相談リンク送付",
      },
      {
        id: "ch-3",
        name: "展示会・リアル名刺交換",
        type: "展示会・オフライン",
        flow: "名刺データ化→当日中にお礼メール→1週間後に課題別資料を案内",
      },
      {
        id: "ch-4",
        name: "既存顧客・パートナー紹介",
        type: "紹介・パートナー",
        flow: "紹介元へ御礼連絡のうえ、営業責任者が直接初回面談を調整",
      },
    ],
    leads: [
      {
        id: "sl-1",
        company: "株式会社クリエイト建設",
        person: "西村 健太郎",
        email: "nishimura@create-const.example",
        channelId: "ch-1",
        stage: "MQL（商談候補）",
        topic: "MA固定費削減・自社リード台帳化",
        touchCount: 5,
        lastDate: "2026-12-01",
        owner: "マーケ・原田",
        memo: "比較資料DL後、事例記事を3本閲覧。月額14.8万円のMA見直しに強い関心あり。",
      },
      {
        id: "sl-2",
        company: "東洋メディカル商事株式会社",
        person: "斉藤 恵美",
        email: "saito@toyo-med.example",
        channelId: "ch-2",
        stage: "営業引渡済",
        topic: "営業・マーケ連携の簡素化",
        touchCount: 6,
        lastDate: "2026-11-29",
        owner: "営業・高橋",
        memo: "ウェビナー後のアンケートで個別相談を希望。営業チームへ引渡し済み。",
      },
      {
        id: "sl-3",
        company: "株式会社リバーサイド流通",
        person: "長谷川 亮太",
        email: "hasegawa@riverside.example",
        channelId: "ch-3",
        stage: "育成中",
        topic: "展示会名刺のフォロー自動化",
        touchCount: 3,
        lastDate: "2026-11-26",
        owner: "マーケ・原田",
        memo: "秋の展示会で名刺交換。ニュースレターを毎回開封しており、次回ウェビナー招待予定。",
      },
      {
        id: "sl-4",
        company: "合同会社ライトハウス",
        person: "石井 智子",
        email: "ishii@lighthouse.example",
        channelId: "ch-4",
        stage: "MQL（商談候補）",
        topic: "少人数向けCRM・ナーチャリング",
        touchCount: 2,
        lastDate: "2026-12-02",
        owner: "営業・高橋",
        memo: "顧問税理士様からの紹介。来週火曜に初回ヒアリングを予定。",
      },
      {
        id: "sl-5",
        company: "北日本精密株式会社",
        person: "加藤 隆",
        email: "kato@kitanihon.example",
        channelId: "ch-1",
        stage: "初回獲得",
        topic: "業務アプリAI自作",
        touchCount: 1,
        lastDate: "2026-12-02",
        owner: "マーケ・原田",
        memo: "本日資料ダウンロード。3日後に導入事例メールを送付予定。",
      },
    ],
  }

  const STAGES = ["初回獲得", "育成中", "MQL（商談候補）", "営業引渡済", "保留・休眠"]

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(SAMPLE_DATA)
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.leads) && Array.isArray(parsed.channels)) return parsed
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

  function getChannel(id) {
    return state.channels.find((c) => c.id === id)
  }

  function stageBadgeClass(st) {
    if (st === "営業引渡済") return "badge-success"
    if (st === "MQL（商談候補）") return "badge-primary"
    if (st === "育成中") return "badge-accent"
    if (st === "保留・休眠") return "badge-muted"
    return "badge-warning"
  }

  function renderSelects() {
    const filterSel = document.getElementById("filter-channel")
    const formSel = document.getElementById("f-channel")
    const prevF = filterSel.value
    const prevM = formSel.value

    filterSel.innerHTML =
      `<option value="">すべての獲得チャネル</option>` +
      state.channels
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
        .join("")
    formSel.innerHTML = state.channels
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
      .join("")

    if (prevF) filterSel.value = prevF
    if (prevM) formSel.value = prevM
  }

  function renderKPIs() {
    const total = state.leads.length
    const nurture = state.leads.filter((l) => l.stage === "育成中").length
    const mql = state.leads.filter(
      (l) => l.stage === "MQL（商談候補）" || l.stage === "営業引渡済",
    ).length
    const avgTouch = total
      ? (state.leads.reduce((a, b) => a + (Number(b.touchCount) || 0), 0) / total).toFixed(1)
      : "0.0"

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-nurture").textContent = `${nurture}件`
    document.getElementById("kpi-mql").textContent = `${mql}件`
    document.getElementById("kpi-touch").textContent = `${avgTouch}回`
    document.getElementById("record-count-text").textContent =
      `リード ${total}件 ／ 獲得チャネル ${state.channels.length}件`
  }

  function renderLeads() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const ch = document.getElementById("filter-channel").value
    const st = document.getElementById("filter-stage").value

    const list = state.leads.filter((l) => {
      if (ch && l.channelId !== ch) return false
      if (st && l.stage !== st) return false
      if (kw) {
        const hay = `${l.company} ${l.person} ${l.topic} ${l.owner} ${l.memo}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    const container = document.getElementById("lead-list")
    if (list.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致するリードが見つかりません。</div>`
      return
    }

    container.innerHTML = list
      .map((l) => {
        const channel = getChannel(l.channelId)
        return `
        <article class="item-card">
          <div class="item-top">
            <div>
              <div class="item-title">${escapeHtml(l.company)} <span class="item-sub">／ ${escapeHtml(l.person)}</span></div>
              <div class="item-sub">${escapeHtml(l.email || "メール未記入")}</div>
            </div>
            <div class="badge-row">
              <span class="badge ${stageBadgeClass(l.stage)}">${escapeHtml(l.stage)}</span>
              <span class="badge badge-muted">タッチ ${escapeHtml(l.touchCount)}回</span>
            </div>
          </div>
          <div class="meta-grid">
            <span>📣 経路：${escapeHtml(channel ? channel.name : "未設定")}</span>
            <span>💡 関心：${escapeHtml(l.topic || "-")}</span>
            <span>📅 最終接触：${escapeHtml(l.lastDate || "-")}</span>
            <span>👤 担当：${escapeHtml(l.owner || "-")}</span>
          </div>
          ${l.memo ? `<div class="item-memo">${escapeHtml(l.memo)}</div>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm btn-primary" data-action="advance" data-id="${escapeHtml(l.id)}">▶ 次のステージへ</button>
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(l.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${escapeHtml(l.id)}">🗑️ 削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderChannels() {
    const container = document.getElementById("channel-list")
    if (state.channels.length === 0) {
      container.innerHTML = `<div class="empty-state">獲得チャネルがまだ登録されていません。</div>`
      return
    }
    container.innerHTML = state.channels
      .map((c) => {
        const count = state.leads.filter((l) => l.channelId === c.id).length
        return `
        <article class="item-card">
          <div class="item-top">
            <div>
              <div class="item-title">${escapeHtml(c.name)}</div>
              <div class="item-sub">種別：${escapeHtml(c.type)}</div>
            </div>
            <span class="badge badge-primary">獲得リード ${count}件</span>
          </div>
          ${c.flow ? `<div class="item-memo">育成フロー：${escapeHtml(c.flow)}</div>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm btn-danger" data-delete-ch="${escapeHtml(c.id)}">🗑️ 削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderAll() {
    renderSelects()
    renderKPIs()
    renderLeads()
    renderChannels()
  }

  function resetForm() {
    document.getElementById("lead-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-touch").value = "1"
    document.getElementById("f-last-date").value = new Date().toISOString().slice(0, 10)
    document.getElementById("form-title").textContent = "新規リードの登録"
    document.getElementById("form-submit-btn").textContent = "💾 リードを保存"
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  ;["filter-keyword", "filter-channel", "filter-stage"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderLeads)
    document.getElementById(id).addEventListener("change", renderLeads)
  })

  document.getElementById("lead-list").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]")
    if (!btn) return
    const idx = state.leads.findIndex((l) => l.id === btn.dataset.id)
    if (idx === -1) return
    const lead = state.leads[idx]

    if (btn.dataset.action === "advance") {
      const cur = STAGES.indexOf(lead.stage)
      lead.stage = STAGES[(cur + 1) % STAGES.length]
      lead.touchCount = (Number(lead.touchCount) || 0) + 1
      lead.lastDate = new Date().toISOString().slice(0, 10)
      saveState()
      renderAll()
      showToast(`${lead.company}を「${lead.stage}」へ更新しました`)
    } else if (btn.dataset.action === "edit") {
      document.getElementById("f-id").value = lead.id
      document.getElementById("f-company").value = lead.company
      document.getElementById("f-person").value = lead.person
      document.getElementById("f-email").value = lead.email || ""
      document.getElementById("f-channel").value = lead.channelId
      document.getElementById("f-stage").value = lead.stage
      document.getElementById("f-topic").value = lead.topic || ""
      document.getElementById("f-touch").value = lead.touchCount
      document.getElementById("f-last-date").value = lead.lastDate || ""
      document.getElementById("f-owner").value = lead.owner || ""
      document.getElementById("f-memo").value = lead.memo || ""
      document.getElementById("form-title").textContent = "リード情報の編集"
      document.getElementById("form-submit-btn").textContent = "💾 変更を保存"
      switchTab("form")
    } else if (btn.dataset.action === "delete") {
      if (!confirm(`「${lead.company}」を削除してよろしいですか？`)) return
      state.leads.splice(idx, 1)
      saveState()
      renderAll()
      showToast("リードを削除しました")
    }
  })

  document.getElementById("lead-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const payload = {
      id: id || `sl-${Date.now()}`,
      company: document.getElementById("f-company").value.trim(),
      person: document.getElementById("f-person").value.trim(),
      email: document.getElementById("f-email").value.trim(),
      channelId: document.getElementById("f-channel").value,
      stage: document.getElementById("f-stage").value,
      topic: document.getElementById("f-topic").value.trim(),
      touchCount: Math.max(0, Number(document.getElementById("f-touch").value) || 0),
      lastDate:
        document.getElementById("f-last-date").value || new Date().toISOString().slice(0, 10),
      owner: document.getElementById("f-owner").value.trim(),
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      const idx = state.leads.findIndex((l) => l.id === id)
      if (idx !== -1) state.leads[idx] = payload
      showToast("リード情報を更新しました")
    } else {
      state.leads.unshift(payload)
      showToast("新規リードを登録しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("form-reset-btn").addEventListener("click", resetForm)

  document.getElementById("channel-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("ch-name").value.trim()
    if (!name) return
    state.channels.push({
      id: `ch-${Date.now()}`,
      name,
      type: document.getElementById("ch-type").value,
      flow: document.getElementById("ch-flow").value.trim(),
    })
    saveState()
    e.target.reset()
    renderAll()
    showToast("獲得チャネルを追加しました")
  })

  document.getElementById("channel-list").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-delete-ch]")
    if (!btn) return
    if (!confirm("この獲得チャネルを削除しますか？")) return
    state.channels = state.channels.filter((c) => c.id !== btn.dataset.deleteCh)
    saveState()
    renderAll()
    showToast("獲得チャネルを削除しました")
  })

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const headers = [
      "企業名",
      "氏名",
      "メール",
      "獲得チャネル",
      "育成ステージ",
      "関心テーマ",
      "タッチ回数",
      "最終接触日",
      "担当者",
      "メモ",
    ]
    const rows = state.leads.map((l) => {
      const ch = getChannel(l.channelId)
      return [
        l.company,
        l.person,
        l.email,
        ch ? ch.name : "",
        l.stage,
        l.topic,
        l.touchCount,
        l.lastDate,
        l.owner,
        l.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `satori-leads-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `satori-backup-${new Date().toISOString().slice(0, 10)}.json`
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
        if (!Array.isArray(parsed.leads) || !Array.isArray(parsed.channels)) throw new Error()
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
    state = { channels: [], leads: [] }
    saveState()
    renderAll()
    showToast("全データを初期化しました")
  })

  resetForm()
  renderAll()
})()
