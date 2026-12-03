;(() => {
  const STORAGE_KEY = "joseg_freshdesk_daitai_v1"

  const DEFAULT_DATA = {
    tickets: [
      {
        id: "TK-2401",
        company: "株式会社さくら商事",
        requester: "渡辺 健太",
        category: "システム障害",
        priority: "緊急",
        status: "オープン",
        assignee: "木村",
        dueAt: "2026-12-03T12:00",
        subject: "受注画面から納品書PDFを出力するとエラー500が表示される",
        detail:
          "10時頃から特定案件（品番にハイフン2つ含むデータ）でPDF出力が失敗します。午後出荷分のため早急な対応をお願いします。",
        memo: "再現確認済み。文字エスケープ処理の不具合として原因特定中。",
      },
      {
        id: "TK-2402",
        company: "みどり介護サービス株式会社",
        requester: "小林 由美",
        category: "アカウント・権限",
        priority: "高",
        status: "対応中",
        assignee: "森田",
        dueAt: "2026-12-04T15:00",
        subject: "新入社員2名分のアカウント追加と閲覧権限設定",
        detail: "12月入社スタッフ2名について、請求画面を除いた一般閲覧権限でID発行をお願いします。",
        memo: "アカウント作成済み。初期パスワード通知書の送付準備中。",
      },
      {
        id: "TK-2403",
        company: "有限会社たかはし塗装",
        requester: "高橋 浩",
        category: "操作質問",
        priority: "中",
        status: "顧客確認待ち",
        assignee: "木村",
        dueAt: "2026-12-05T17:00",
        subject: "見積テンプレートの社印画像を差し替える手順",
        detail: "新しい角印データ（PNG）を登録したいのですが、設定メニューの場所がわかりません。",
        memo: "手順キャプチャ付きでメール案内済み。反映確認待ち。",
      },
      {
        id: "TK-2404",
        company: "株式会社わかば食品",
        requester: "斎藤 恵",
        category: "機能要望",
        priority: "低",
        status: "解決済",
        assignee: "森田",
        dueAt: "2026-12-01T18:00",
        subject: "月次売上CSVに得意先コード列を追加してほしい",
        detail: "会計ソフトへのインポート時に得意先コードがあると手作業が減るため要望します。",
        memo: "CSV出力項目へ得意先コードを追加しリリース完了。先方確認済み。",
      },
    ],
    slas: [
      {
        id: "SLA-01",
        priority: "緊急",
        firstResponse: "1時間以内",
        resolution: "4時間以内",
        owner: "CSリーダー・開発責任者",
        note: "起票と同時に即時チャット通知・30分ごとに状況共有",
      },
      {
        id: "SLA-02",
        priority: "高",
        firstResponse: "2時間以内",
        resolution: "1営業日以内",
        owner: "担当エンジニア",
        note: "当日中の一次切り分けと復旧見込みの連絡を徹底",
      },
      {
        id: "SLA-03",
        priority: "中",
        firstResponse: "4時間以内",
        resolution: "2営業日以内",
        owner: "サポート担当",
        note: "手順書またはFAQリンクを添えて回答",
      },
      {
        id: "SLA-04",
        priority: "低",
        firstResponse: "1営業日以内",
        resolution: "5営業日以内",
        owner: "サポート担当",
        note: "要望系は月次改善バックログへ登録",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.tickets) && Array.isArray(parsed.slas)) return parsed
    } catch {}
    return structuredClone(DEFAULT_DATA)
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    document.getElementById("storage-count").textContent =
      `チケット ${state.tickets.length}件 ／ SLAルール ${state.slas.length}件`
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

  function isSlaOverdue(ticket) {
    if (ticket.status === "解決済" || !ticket.dueAt) return false
    return new Date(ticket.dueAt).getTime() < Date.now()
  }

  function populateAssignees() {
    const names = [...new Set(state.tickets.map((t) => t.assignee).filter(Boolean))]
    const sel = document.getElementById("filter-assignee")
    const cur = sel.value
    sel.innerHTML =
      `<option value="">すべて</option>` +
      names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join("")
    sel.value = cur
    document.getElementById("assignee-datalist").innerHTML = names
      .map((n) => `<option value="${esc(n)}"></option>`)
      .join("")
  }

  function renderTickets() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const st = document.getElementById("filter-status").value
    const pr = document.getElementById("filter-priority").value
    const as = document.getElementById("filter-assignee").value

    document.getElementById("kpi-total").textContent = state.tickets.length
    document.getElementById("kpi-urgent").textContent = state.tickets.filter(
      (t) => t.status !== "解決済" && (t.priority === "緊急" || isSlaOverdue(t)),
    ).length
    document.getElementById("kpi-active").textContent = state.tickets.filter(
      (t) => t.status === "オープン" || t.status === "対応中" || t.status === "顧客確認待ち",
    ).length
    document.getElementById("kpi-closed").textContent = state.tickets.filter(
      (t) => t.status === "解決済",
    ).length

    const filtered = state.tickets.filter((t) => {
      if (st && t.status !== st) return false
      if (pr && t.priority !== pr) return false
      if (as && t.assignee !== as) return false
      if (kw) {
        const hay =
          `${t.id} ${t.company} ${t.requester} ${t.subject} ${t.detail} ${t.memo}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    document.getElementById("list-result-count").textContent =
      `${filtered.length}件表示（全${state.tickets.length}件）`

    const container = document.getElementById("ticket-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致するチケットがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((t) => {
        const overdue = isSlaOverdue(t)
        const stClass =
          t.status === "解決済"
            ? "badge-success"
            : t.status === "オープン"
              ? "badge-danger"
              : "badge-warning"
        const prClass = t.priority === "緊急" || t.priority === "高" ? "badge-danger" : "badge-info"
        return `
      <article class="record-card ${overdue ? "sla-overdue" : ""}">
        <div class="record-top">
          <div class="badge-row">
            <span class="badge ${stClass}">${esc(t.status)}</span>
            <span class="badge ${prClass}">優先度：${esc(t.priority)}</span>
            <span class="badge">${esc(t.category)}</span>
            ${overdue ? `<span class="badge badge-danger">⚠ SLA超過</span>` : ""}
          </div>
          <span class="record-sub">${esc(t.id)} ／ SLA期限：${esc((t.dueAt || "").replace("T", " "))}</span>
        </div>
        <h3 class="record-title">${esc(t.subject)}</h3>
        <div class="record-sub">
          <span>🏢 ${esc(t.company)}</span>
          <span>👤 ${esc(t.requester)}</span>
          <span>🧑‍💻 担当：${esc(t.assignee || "未割当")}</span>
        </div>
        <p class="record-body">${esc(t.detail)}</p>
        ${t.memo ? `<p class="record-memo"><strong>対応ログ：</strong>${esc(t.memo)}</p>` : ""}
        <div class="record-actions">
          <button type="button" class="btn btn-sm" data-action="edit" data-id="${esc(t.id)}">✏️ 編集</button>
          ${
            t.status !== "解決済"
              ? `<button type="button" class="btn btn-sm btn-primary" data-action="close" data-id="${esc(t.id)}">✅ 解決済にする</button>`
              : `<button type="button" class="btn btn-sm" data-action="reopen" data-id="${esc(t.id)}">↩️ 再オープン</button>`
          }
          <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${esc(t.id)}">🗑 削除</button>
        </div>
      </article>`
      })
      .join("")
  }

  function renderSlas() {
    const container = document.getElementById("sla-list")
    if (state.slas.length === 0) {
      container.innerHTML = `<div class="empty-state">SLAルールが登録されていません。</div>`
      return
    }
    container.innerHTML = state.slas
      .map(
        (s) => `
      <article class="record-card">
        <div class="record-top">
          <div class="badge-row">
            <span class="badge ${s.priority === "緊急" || s.priority === "高" ? "badge-danger" : "badge-info"}">優先度：${esc(s.priority)}</span>
            <span class="badge">初回応答：${esc(s.firstResponse)}</span>
            <span class="badge">解決目標：${esc(s.resolution)}</span>
          </div>
          <span class="record-sub">${esc(s.id)}</span>
        </div>
        <div class="record-sub">
          <span>📣 エスカレーション先：${esc(s.owner || "未設定")}</span>
        </div>
        ${s.note ? `<p class="record-body">${esc(s.note)}</p>` : ""}
        <div class="record-actions">
          <button type="button" class="btn btn-sm" data-sla-action="edit" data-id="${esc(s.id)}">✏️ 編集</button>
          <button type="button" class="btn btn-sm btn-danger" data-sla-action="delete" data-id="${esc(s.id)}">🗑 削除</button>
        </div>
      </article>`,
      )
      .join("")
  }

  function resetTicketForm() {
    document.getElementById("ticket-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("form-heading").textContent = "新規チケットの起票"
    document.getElementById("form-cancel-edit-btn").classList.add("hidden")
    const due = new Date(Date.now() + 24 * 60 * 60 * 1000)
    due.setMinutes(due.getMinutes() - due.getTimezoneOffset())
    document.getElementById("f-due").value = due.toISOString().slice(0, 16)
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetTicketForm()
    switchTab("form")
  })
  ;["filter-keyword", "filter-status", "filter-priority", "filter-assignee"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderTickets)
    document.getElementById(id).addEventListener("change", renderTickets)
  })
  document.getElementById("clear-filter-btn").addEventListener("click", () => {
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-priority").value = ""
    document.getElementById("filter-assignee").value = ""
    renderTickets()
  })

  document.getElementById("ticket-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]")
    if (!btn) return
    const { action, id } = btn.dataset
    const item = state.tickets.find((t) => t.id === id)
    if (!item) return
    if (action === "edit") {
      document.getElementById("f-id").value = item.id
      document.getElementById("f-company").value = item.company
      document.getElementById("f-requester").value = item.requester
      document.getElementById("f-category").value = item.category
      document.getElementById("f-priority").value = item.priority
      document.getElementById("f-status").value = item.status
      document.getElementById("f-assignee").value = item.assignee || ""
      document.getElementById("f-due").value = item.dueAt || ""
      document.getElementById("f-subject").value = item.subject
      document.getElementById("f-detail").value = item.detail
      document.getElementById("f-memo").value = item.memo || ""
      document.getElementById("form-heading").textContent = `チケットの編集（${item.id}）`
      document.getElementById("form-cancel-edit-btn").classList.remove("hidden")
      switchTab("form")
    } else if (action === "close") {
      item.status = "解決済"
      saveState()
      renderTickets()
      showToast(`${id} を解決済にしました`)
    } else if (action === "reopen") {
      item.status = "オープン"
      saveState()
      renderTickets()
      showToast(`${id} を再オープンしました`)
    } else if (action === "delete") {
      if (!confirm(`チケット ${id} を削除しますか？`)) return
      state.tickets = state.tickets.filter((t) => t.id !== id)
      saveState()
      populateAssignees()
      renderTickets()
      showToast(`${id} を削除しました`)
    }
  })

  document.getElementById("ticket-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const rec = {
      id: id || `TK-${Date.now().toString().slice(-4)}`,
      company: document.getElementById("f-company").value.trim(),
      requester: document.getElementById("f-requester").value.trim(),
      category: document.getElementById("f-category").value,
      priority: document.getElementById("f-priority").value,
      status: document.getElementById("f-status").value,
      assignee: document.getElementById("f-assignee").value.trim(),
      dueAt: document.getElementById("f-due").value,
      subject: document.getElementById("f-subject").value.trim(),
      detail: document.getElementById("f-detail").value.trim(),
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      const idx = state.tickets.findIndex((t) => t.id === id)
      if (idx >= 0) state.tickets[idx] = rec
      showToast(`${id} を更新しました`)
    } else {
      state.tickets.unshift(rec)
      showToast(`${rec.id} を起票しました`)
    }
    saveState()
    populateAssignees()
    renderTickets()
    resetTicketForm()
    switchTab("list")
  })

  document.getElementById("form-reset-btn").addEventListener("click", resetTicketForm)
  document.getElementById("form-cancel-edit-btn").addEventListener("click", () => {
    resetTicketForm()
    switchTab("list")
  })

  document.getElementById("sla-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("sla-id").value
    const rec = {
      id: id || `SLA-${String(state.slas.length + 1).padStart(2, "0")}`,
      priority: document.getElementById("sla-priority").value,
      firstResponse: document.getElementById("sla-first").value.trim(),
      resolution: document.getElementById("sla-resolve").value.trim(),
      owner: document.getElementById("sla-owner").value.trim(),
      note: document.getElementById("sla-note").value.trim(),
    }
    if (id) {
      const idx = state.slas.findIndex((s) => s.id === id)
      if (idx >= 0) state.slas[idx] = rec
      showToast("SLAルールを更新しました")
    } else {
      state.slas.push(rec)
      showToast("SLAルールを追加しました")
    }
    document.getElementById("sla-form").reset()
    document.getElementById("sla-id").value = ""
    document.getElementById("sla-form-heading").textContent =
      "SLA基準・エスカレーションルールを追加"
    document.getElementById("sla-cancel-btn").classList.add("hidden")
    saveState()
    renderSlas()
  })

  document.getElementById("sla-cancel-btn").addEventListener("click", () => {
    document.getElementById("sla-form").reset()
    document.getElementById("sla-id").value = ""
    document.getElementById("sla-form-heading").textContent =
      "SLA基準・エスカレーションルールを追加"
    document.getElementById("sla-cancel-btn").classList.add("hidden")
  })

  document.getElementById("sla-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sla-action]")
    if (!btn) return
    const { slaAction, id } = btn.dataset
    const item = state.slas.find((s) => s.id === id)
    if (!item) return
    if (slaAction === "edit") {
      document.getElementById("sla-id").value = item.id
      document.getElementById("sla-priority").value = item.priority
      document.getElementById("sla-first").value = item.firstResponse
      document.getElementById("sla-resolve").value = item.resolution
      document.getElementById("sla-owner").value = item.owner || ""
      document.getElementById("sla-note").value = item.note || ""
      document.getElementById("sla-form-heading").textContent = `SLAルールの編集（${item.id}）`
      document.getElementById("sla-cancel-btn").classList.remove("hidden")
      window.scrollTo({ top: 0, behavior: "smooth" })
    } else if (slaAction === "delete") {
      if (!confirm(`SLAルール ${id} を削除しますか？`)) return
      state.slas = state.slas.filter((s) => s.id !== id)
      saveState()
      renderSlas()
      showToast("SLAルールを削除しました")
    }
  })

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const header = [
      "チケットID",
      "取引先",
      "依頼者",
      "種別",
      "優先度",
      "ステータス",
      "担当者",
      "SLA期限",
      "件名",
      "詳細",
      "対応ログ",
    ]
    const rows = state.tickets.map((t) => [
      t.id,
      t.company,
      t.requester,
      t.category,
      t.priority,
      t.status,
      t.assignee,
      t.dueAt,
      t.subject,
      t.detail,
      t.memo,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      "freshdesk-daitai.csv",
    )
    showToast("CSVを出力しました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadBlob(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
      "freshdesk-daitai-backup.json",
    )
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("input-import-json").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed.tickets) || !Array.isArray(parsed.slas))
          throw new Error("invalid")
        state = parsed
        saveState()
        populateAssignees()
        renderTickets()
        renderSlas()
        showToast("バックアップから復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません。")
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  })

  document.getElementById("btn-reset-sample").addEventListener("click", () => {
    if (!confirm("初期サンプルデータに戻しますか？現在の変更は上書きされます。")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    populateAssignees()
    renderTickets()
    renderSlas()
    showToast("サンプルデータへ初期化しました")
  })

  resetTicketForm()
  populateAssignees()
  saveState()
  renderTickets()
  renderSlas()
})()
