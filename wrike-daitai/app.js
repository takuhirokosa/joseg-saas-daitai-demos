;(() => {
  const STORAGE_KEY = "joseg_wrike_daitai_v1"

  const DEFAULT_DATA = {
    phases: ["要件定義", "設計・準備", "制作・実装", "検収・納品"],
    owners: ["小林 誠", "渡辺 彩", "加藤 亮"],
    milestones: [
      {
        id: "w1",
        client: "株式会社ミナト商事｜受発注システム刷新",
        phase: "要件定義",
        title: "業務フロー図・画面一覧の合意取得",
        owner: "小林 誠",
        start: "2026-11-25",
        end: "2026-12-05",
        progress: 100,
        health: "完了",
        memo: "役員承認済み。次工程の設計フェーズへ引き継ぎ完了。",
      },
      {
        id: "w2",
        client: "株式会社ミナト商事｜受発注システム刷新",
        phase: "設計・準備",
        title: "DBテーブル設計＆CSV移行ルール確定",
        owner: "渡辺 彩",
        start: "2026-12-03",
        end: "2026-12-14",
        progress: 65,
        health: "順調",
        memo: "旧Excel台帳の項目マッピング確認中。",
      },
      {
        id: "w3",
        client: "さくら歯科クリニック｜予約・問診Web化",
        phase: "制作・実装",
        title: "スマホ問診フォーム＆管理一覧の実装",
        owner: "加藤 亮",
        start: "2026-11-28",
        end: "2026-12-10",
        progress: 45,
        health: "注意",
        memo: "院長から問診項目の追加要望あり。工数影響を調整中。",
      },
      {
        id: "w4",
        client: "合同会社ネクスト｜採用サイトリニューアル",
        phase: "検収・納品",
        title: "本番公開前チェック＆応募フォーム疎通テスト",
        owner: "渡辺 彩",
        start: "2026-12-01",
        end: "2026-12-06",
        progress: 30,
        health: "遅延",
        memo: "社員インタビュー写真の差し替え素材が未着のため待機中。",
      },
      {
        id: "w5",
        client: "自社プロジェクト｜年末顧客満足度アンケート",
        phase: "設計・準備",
        title: "設問設計と配信対象リストの抽出",
        owner: "小林 誠",
        start: "2026-12-04",
        end: "2026-12-12",
        progress: 50,
        health: "順調",
        memo: "過去1年以内に取引のあった82社を対象に送付予定。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.milestones) || !Array.isArray(parsed.phases)) {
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
    const fp = document.getElementById("filterPhase")
    const prevP = fp.value
    fp.innerHTML =
      `<option value="">すべてのフェーズ</option>` +
      state.phases.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join("")
    fp.value = prevP

    const fo = document.getElementById("filterOwner")
    const prevO = fo.value
    fo.innerHTML =
      `<option value="">すべての担当者</option>` +
      state.owners.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")
    fo.value = prevO

    const fPhase = document.getElementById("fPhase")
    const prevFP = fPhase.value
    fPhase.innerHTML = state.phases
      .map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`)
      .join("")
    if (prevFP) fPhase.value = prevFP

    const fOwner = document.getElementById("fOwner")
    const prevFO = fOwner.value
    fOwner.innerHTML = state.owners
      .map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`)
      .join("")
    if (prevFO) fOwner.value = prevFO
  }

  function renderKpis() {
    const total = state.milestones.length
    const done = state.milestones.filter((m) => m.health === "完了" || m.progress >= 100).length
    const risk = state.milestones.filter((m) => m.health === "注意" || m.health === "遅延").length
    const avg =
      total > 0
        ? Math.round(state.milestones.reduce((s, m) => s + Number(m.progress || 0), 0) / total)
        : 0

    document.getElementById("kpiGrid").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">登録マイルストーン</div>
        <div class="kpi-value">${total}件</div>
        <div class="kpi-sub">稼働中 ${total - done}件</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">達成済み</div>
        <div class="kpi-value">${done}件</div>
        <div class="kpi-sub">進捗100%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">注意・遅延リスク</div>
        <div class="kpi-value">${risk}件</div>
        <div class="kpi-sub">優先フォロー対象</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">全体平均進捗率</div>
        <div class="kpi-value">${avg}%</div>
        <div class="kpi-sub">全案件ベース</div>
      </div>
    `
  }

  function renderTimeline() {
    const pFilter = document.getElementById("filterPhase").value
    const hFilter = document.getElementById("filterHealth").value
    const oFilter = document.getElementById("filterOwner").value
    const q = document.getElementById("filterSearch").value.trim().toLowerCase()

    const filtered = state.milestones.filter((m) => {
      if (pFilter && m.phase !== pFilter) return false
      if (hFilter && m.health !== hFilter) return false
      if (oFilter && m.owner !== oFilter) return false
      if (q && !`${m.client} ${m.title} ${m.memo} ${m.owner}`.toLowerCase().includes(q))
        return false
      return true
    })

    const container = document.getElementById("timelineList")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致するマイルストーンがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((m) => {
        const barCls =
          m.health === "完了"
            ? "done"
            : m.health === "遅延"
              ? "delay"
              : m.health === "注意"
                ? "warn"
                : ""
        return `
          <div class="ms-card">
            <div class="ms-top">
              <div>
                <div class="ms-client">${escapeHtml(m.client)}</div>
                <div class="ms-title">${escapeHtml(m.title)}</div>
              </div>
              <div class="ms-badges">
                <span class="pill phase-pill">${escapeHtml(m.phase)}</span>
                <span class="pill health-${escapeHtml(m.health)}">${escapeHtml(m.health)}</span>
              </div>
            </div>
            <div class="gantt-row">
              <div class="gantt-meta">
                <span>📅 ${escapeHtml(m.start)} 〜 ${escapeHtml(m.end)}</span>
                <span>👤 ${escapeHtml(m.owner)} ／ 進捗 <strong>${m.progress}%</strong></span>
              </div>
              <div class="bar-track">
                <div class="bar-fill ${barCls}" style="width:${Math.min(100, Math.max(0, m.progress))}%"></div>
              </div>
            </div>
            ${m.memo ? `<div class="ms-memo">${escapeHtml(m.memo)}</div>` : ""}
            <div class="ms-actions">
              <div class="row-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-step="${escapeHtml(m.id)}">＋20%進める</button>
              </div>
              <div class="row-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-edit="${escapeHtml(m.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(m.id)}">削除</button>
              </div>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderManage() {
    document.getElementById("phaseList").innerHTML = state.phases
      .map((p) => {
        const cnt = state.milestones.filter((m) => m.phase === p).length
        return `
          <li class="manage-item">
            <span><strong>${escapeHtml(p)}</strong>（${cnt}件）</span>
            <button type="button" class="btn btn-danger btn-sm" data-del-phase="${escapeHtml(p)}">削除</button>
          </li>
        `
      })
      .join("")

    document.getElementById("ownerList").innerHTML = state.owners
      .map((o) => {
        const cnt = state.milestones.filter((m) => m.owner === o).length
        return `
          <li class="manage-item">
            <span><strong>${escapeHtml(o)}</strong>（担当 ${cnt}件）</span>
            <button type="button" class="btn btn-danger btn-sm" data-del-owner="${escapeHtml(o)}">削除</button>
          </li>
        `
      })
      .join("")
  }

  function renderAll() {
    renderOptions()
    renderKpis()
    renderTimeline()
    renderManage()
  }

  function resetForm() {
    document.getElementById("editId").value = ""
    document.getElementById("formHeading").textContent = "新規案件・マイルストーンの登録"
    document.getElementById("btnSave").textContent = "保存する"
    document.getElementById("btnCancelEdit").classList.add("hidden")
    document.getElementById("milestoneForm").reset()
    const today = new Date().toISOString().slice(0, 10)
    document.getElementById("fStart").value = today
    document.getElementById("fEnd").value = today
  }

  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.dataset.tab))
  })
  ;["filterPhase", "filterHealth", "filterOwner", "filterSearch"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderTimeline)
    document.getElementById(id).addEventListener("change", renderTimeline)
  })

  document.getElementById("btnQuickAdd").addEventListener("click", () => {
    resetForm()
    switchTab("tab2")
  })

  document.getElementById("btnCancelEdit").addEventListener("click", () => {
    resetForm()
    switchTab("tab1")
  })

  document.getElementById("timelineList").addEventListener("click", (e) => {
    const stepBtn = e.target.closest("[data-step]")
    if (stepBtn) {
      const m = state.milestones.find((x) => x.id === stepBtn.dataset.step)
      if (m) {
        m.progress = Math.min(100, Number(m.progress || 0) + 20)
        if (m.progress >= 100) m.health = "完了"
        saveState()
        renderAll()
        showToast(`進捗を ${m.progress}% に更新しました`)
      }
      return
    }
    const ed = e.target.closest("[data-edit]")
    if (ed) {
      const m = state.milestones.find((x) => x.id === ed.dataset.edit)
      if (!m) return
      document.getElementById("editId").value = m.id
      document.getElementById("fClient").value = m.client
      document.getElementById("fPhase").value = m.phase
      document.getElementById("fTitle").value = m.title
      document.getElementById("fOwner").value = m.owner
      document.getElementById("fStart").value = m.start
      document.getElementById("fEnd").value = m.end
      document.getElementById("fProgress").value = m.progress
      document.getElementById("fHealth").value = m.health
      document.getElementById("fMemo").value = m.memo || ""
      document.getElementById("formHeading").textContent = "マイルストーンの編集"
      document.getElementById("btnSave").textContent = "変更を保存する"
      document.getElementById("btnCancelEdit").classList.remove("hidden")
      switchTab("tab2")
      return
    }
    const del = e.target.closest("[data-del]")
    if (del) {
      if (!confirm("このマイルストーンを削除しますか？")) return
      state.milestones = state.milestones.filter((x) => x.id !== del.dataset.del)
      saveState()
      renderAll()
      showToast("削除しました")
    }
  })

  document.getElementById("milestoneForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("editId").value
    const progress = Number(document.getElementById("fProgress").value || 0)
    let health = document.getElementById("fHealth").value
    if (progress >= 100) health = "完了"
    const payload = {
      id: editId || `w_${Date.now()}`,
      client: document.getElementById("fClient").value.trim(),
      phase: document.getElementById("fPhase").value,
      title: document.getElementById("fTitle").value.trim(),
      owner: document.getElementById("fOwner").value,
      start: document.getElementById("fStart").value,
      end: document.getElementById("fEnd").value,
      progress,
      health,
      memo: document.getElementById("fMemo").value.trim(),
    }
    if (editId) {
      state.milestones = state.milestones.map((x) => (x.id === editId ? payload : x))
      showToast("マイルストーンを更新しました")
    } else {
      state.milestones.unshift(payload)
      showToast("マイルストーンを登録しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("tab1")
  })

  document.getElementById("phaseForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("newPhaseName").value.trim()
    if (!name || state.phases.includes(name)) return
    state.phases.push(name)
    document.getElementById("newPhaseName").value = ""
    saveState()
    renderAll()
    showToast("フェーズを追加しました")
  })

  document.getElementById("ownerForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("newOwnerName").value.trim()
    if (!name || state.owners.includes(name)) return
    state.owners.push(name)
    document.getElementById("newOwnerName").value = ""
    saveState()
    renderAll()
    showToast("担当者を追加しました")
  })

  document.getElementById("phaseList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-phase]")
    if (!btn) return
    if (state.phases.length <= 1) return alert("最低1つのフェーズが必要です。")
    state.phases = state.phases.filter((p) => p !== btn.dataset.delPhase)
    saveState()
    renderAll()
  })

  document.getElementById("ownerList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-owner]")
    if (!btn) return
    if (state.owners.length <= 1) return alert("最低1名の担当者が必要です。")
    state.owners = state.owners.filter((o) => o !== btn.dataset.delOwner)
    saveState()
    renderAll()
  })

  document.getElementById("btnExportCsv").addEventListener("click", () => {
    const header = [
      "顧客・案件名",
      "フェーズ",
      "マイルストーン",
      "担当者",
      "開始日",
      "完了予定日",
      "進捗率",
      "状態",
      "メモ",
    ]
    const rows = state.milestones.map((m) => [
      m.client,
      m.phase,
      m.title,
      m.owner,
      m.start,
      m.end,
      `${m.progress}%`,
      m.health,
      m.memo,
    ])
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "wrike-daitai-schedule.csv"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVを出力しました")
  })

  document.getElementById("btnExportJson").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "wrike-daitai-backup.json"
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
        if (!Array.isArray(parsed.milestones)) throw new Error("invalid")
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
    if (!confirm("全マイルストーンを削除しますか？")) return
    state.milestones = []
    saveState()
    renderAll()
    showToast("全データを削除しました")
  })

  resetForm()
  renderAll()
})()
