;(() => {
  const STORAGE_KEY = "joseg_surveymonkey_daitai_v1"

  const DEFAULT_STATE = {
    campaigns: [
      "2026年Q4 既存顧客NPS定期調査",
      "オンボーディング完了時 CSAT調査",
      "サポート問い合わせ解決後アンケート",
    ],
    plans: [
      "スタンダード（月額契約）",
      "ビジネス（年額契約）",
      "スポット開発・伴走支援",
      "無料トライアル中",
    ],
    records: [
      {
        id: "sm-101",
        date: "2026-11-29",
        campaign: "2026年Q4 既存顧客NPS定期調査",
        customer: "株式会社わかば不動産",
        plan: "ビジネス（年額契約）",
        nps: 10,
        follow: "事例打診済",
        comment:
          "同業の社長にも2社紹介しました。毎月の固定費削減と入力時間の短縮が実感できています。",
      },
      {
        id: "sm-102",
        date: "2026-11-28",
        campaign: "2026年Q4 既存顧客NPS定期調査",
        customer: "青空整骨院グループ",
        plan: "スタンダード（月額契約）",
        nps: 9,
        follow: "連絡済",
        comment: "スタッフ全員がスマホから迷わず使えており、引き継ぎの負担が減りました。",
      },
      {
        id: "sm-103",
        date: "2026-11-27",
        campaign: "オンボーディング完了時 CSAT調査",
        customer: "有限会社まるやま食品",
        plan: "スポット開発・伴走支援",
        nps: 8,
        follow: "連絡済",
        comment:
          "初動の立ち上げは順調です。今後の項目追加のやり方を動画マニュアルで見られると安心です。",
      },
      {
        id: "sm-104",
        date: "2026-11-26",
        campaign: "2026年Q4 既存顧客NPS定期調査",
        customer: "合同会社クロスワークス",
        plan: "スタンダード（月額契約）",
        nps: 5,
        follow: "未対応",
        comment: "月次の権限変更手順が分かりづらく、担当者が退職した際に設定変更で手間取りました。",
      },
      {
        id: "sm-105",
        date: "2026-11-25",
        campaign: "サポート問い合わせ解決後アンケート",
        customer: "株式会社サンライズ塗装",
        plan: "ビジネス（年額契約）",
        nps: 9,
        follow: "解決済",
        comment: "問い合わせ当日に修正案をもらえて助かりました。対応スピードに満足しています。",
      },
      {
        id: "sm-106",
        date: "2026-11-23",
        campaign: "オンボーディング完了時 CSAT調査",
        customer: "木村税理士事務所",
        plan: "無料トライアル中",
        nps: 7,
        follow: "未対応",
        comment: "機能自体は十分ですが、所内でのデータ保管ルールとの整合を確認中です。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_STATE)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.records)) return structuredClone(DEFAULT_STATE)
      return parsed
    } catch {
      return structuredClone(DEFAULT_STATE)
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.add("show")
    clearTimeout(showToast._t)
    showToast._t = setTimeout(() => el.classList.remove("show"), 2400)
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function getTier(nps) {
    const n = Number(nps)
    if (n >= 9) return "推奨者"
    if (n >= 7) return "中立者"
    return "批判者"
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

  function populateSelects() {
    const filterCamp = document.getElementById("filter-campaign")
    const cur = filterCamp.value
    filterCamp.innerHTML =
      `<option value="">すべての調査キャンペーン</option>` +
      state.campaigns.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")
    filterCamp.value = state.campaigns.includes(cur) ? cur : ""

    document.getElementById("f-campaign").innerHTML = state.campaigns
      .map((c) => `<option value="${esc(c)}">${esc(c)}</option>`)
      .join("")
    document.getElementById("f-plan").innerHTML = state.plans
      .map((p) => `<option value="${esc(p)}">${esc(p)}</option>`)
      .join("")
  }

  function getFiltered() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const camp = document.getElementById("filter-campaign").value
    const tier = document.getElementById("filter-tier").value
    return state.records.filter((r) => {
      if (camp && r.campaign !== camp) return false
      if (tier && getTier(r.nps) !== tier) return false
      if (kw) {
        const hay = `${r.customer} ${r.campaign} ${r.plan} ${r.comment}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function tierBadge(nps) {
    const tier = getTier(nps)
    const cls =
      tier === "推奨者" ? "badge-success" : tier === "中立者" ? "badge-warning" : "badge-danger"
    return `<span class="badge ${cls}">${nps}点・${tier}</span>`
  }

  function followBadge(follow) {
    const cls =
      follow === "解決済" || follow === "事例打診済"
        ? "badge-success"
        : follow === "連絡済"
          ? "badge-primary"
          : "badge-warning"
    return `<span class="badge ${cls}">${esc(follow)}</span>`
  }

  function renderDashboard() {
    const list = getFiltered()
    const total = list.length
    const promoters = list.filter((r) => Number(r.nps) >= 9).length
    const passives = list.filter((r) => Number(r.nps) >= 7 && Number(r.nps) <= 8).length
    const detractors = list.filter((r) => Number(r.nps) <= 6).length

    const pPct = total ? Math.round((promoters / total) * 100) : 0
    const mPct = total ? Math.round((passives / total) * 100) : 0
    const dPct = total ? Math.round((detractors / total) * 100) : 0
    const npsScore = total ? Math.round(((promoters - detractors) / total) * 100) : 0

    const npsEl = document.getElementById("kpi-nps")
    npsEl.textContent = npsScore > 0 ? `+${npsScore}` : String(npsScore)
    npsEl.className = `kpi-value ${npsScore >= 30 ? "is-success" : npsScore >= 0 ? "is-primary" : "is-danger"}`
    document.getElementById("kpi-promoters").textContent = `${pPct}%`
    document.getElementById("kpi-passives").textContent = `${mPct}%`
    document.getElementById("kpi-detractors").textContent = `${dPct}%`

    const campVal = document.getElementById("filter-campaign").value
    document.getElementById("chart-campaign-badge").textContent = campVal || "全キャンペーン対象"

    document.getElementById("nps-chart").innerHTML = [
      { label: "推奨者（9〜10点）", count: promoters, pct: pPct, cls: "is-success" },
      { label: "中立者（7〜8点）", count: passives, pct: mPct, cls: "is-warning" },
      { label: "批判者（0〜6点）", count: detractors, pct: dPct, cls: "is-danger" },
    ]
      .map(
        (row) => `
      <div class="chart-row">
        <div class="chart-label">${row.label}</div>
        <div class="chart-bar-track"><div class="chart-bar-fill ${row.cls}" style="width:${row.pct}%"></div></div>
        <div class="chart-num">${row.count}件 (${row.pct}%)</div>
      </div>`,
      )
      .join("")

    const tbody = document.getElementById("list-tbody")
    const mobile = document.getElementById("list-mobile")
    const empty = document.getElementById("list-empty")

    if (!list.length) {
      tbody.innerHTML = ""
      mobile.innerHTML = ""
      empty.classList.remove("hidden")
      return
    }
    empty.classList.add("hidden")

    tbody.innerHTML = list
      .map(
        (r) => `
      <tr>
        <td style="white-space:nowrap">${esc(r.date)}</td>
        <td>${esc(r.campaign)}</td>
        <td><strong>${esc(r.customer)}</strong><br><span style="font-size:0.78rem;color:var(--text-muted)">${esc(r.plan)}</span></td>
        <td>${tierBadge(r.nps)}</td>
        <td>${esc(r.comment)}</td>
        <td>${followBadge(r.follow)}</td>
        <td style="white-space:nowrap">
          <button type="button" class="btn btn-sm" data-edit="${esc(r.id)}">編集</button>
          <button type="button" class="btn btn-sm btn-danger" data-del="${esc(r.id)}">削除</button>
        </td>
      </tr>`,
      )
      .join("")

    mobile.innerHTML = list
      .map(
        (r) => `
      <div class="m-card">
        <div class="m-card-head">
          <span class="m-card-title">${esc(r.customer)}</span>
          <div>${tierBadge(r.nps)} ${followBadge(r.follow)}</div>
        </div>
        <div class="m-card-meta">${esc(r.date)} ｜ ${esc(r.campaign)}</div>
        <div class="m-card-meta">${esc(r.plan)}</div>
        <div>${esc(r.comment)}</div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-edit="${esc(r.id)}">編集</button>
          <button type="button" class="btn btn-sm btn-danger" data-del="${esc(r.id)}">削除</button>
        </div>
      </div>`,
      )
      .join("")
  }

  function renderMasters() {
    document.getElementById("master-campaigns").innerHTML = state.campaigns
      .map(
        (c, idx) => `
      <li class="master-item">
        <span>${esc(c)}</span>
        <button type="button" class="btn btn-sm btn-danger" data-del-campaign="${idx}">削除</button>
      </li>`,
      )
      .join("")

    document.getElementById("master-plans").innerHTML = state.plans
      .map(
        (p, idx) => `
      <li class="master-item">
        <span>${esc(p)}</span>
        <button type="button" class="btn btn-sm btn-danger" data-del-plan="${idx}">削除</button>
      </li>`,
      )
      .join("")
  }

  function resetForm() {
    document.getElementById("record-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = new Date().toISOString().slice(0, 10)
    document.getElementById("form-heading").textContent = "新規NPS回答の登録"
  }

  function openEdit(id) {
    const rec = state.records.find((r) => r.id === id)
    if (!rec) return
    document.getElementById("f-id").value = rec.id
    document.getElementById("f-campaign").value = rec.campaign
    document.getElementById("f-date").value = rec.date
    document.getElementById("f-customer").value = rec.customer
    document.getElementById("f-plan").value = rec.plan
    document.getElementById("f-nps").value = String(rec.nps)
    document.getElementById("f-follow").value = rec.follow
    document.getElementById("f-comment").value = rec.comment
    document.getElementById("form-heading").textContent = "NPS回答の編集"
    switchTab("form")
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })
    document.getElementById("header-new-btn").addEventListener("click", () => {
      resetForm()
      switchTab("form")
    })
    ;["filter-keyword", "filter-campaign", "filter-tier"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderDashboard)
      document.getElementById(id).addEventListener("change", renderDashboard)
    })
    document.getElementById("filter-clear-btn").addEventListener("click", () => {
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-campaign").value = ""
      document.getElementById("filter-tier").value = ""
      renderDashboard()
    })

    document.getElementById("panel-list").addEventListener("click", (e) => {
      const editId = e.target.dataset.edit
      const delId = e.target.dataset.del
      if (editId) openEdit(editId)
      if (delId) {
        state.records = state.records.filter((r) => r.id !== delId)
        saveState()
        renderDashboard()
        showToast("NPS回答を削除しました")
      }
    })

    document.getElementById("record-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const id = document.getElementById("f-id").value
      const item = {
        id: id || `sm-${Date.now()}`,
        campaign: document.getElementById("f-campaign").value,
        date: document.getElementById("f-date").value,
        customer: document.getElementById("f-customer").value.trim(),
        plan: document.getElementById("f-plan").value,
        nps: Number(document.getElementById("f-nps").value),
        follow: document.getElementById("f-follow").value,
        comment: document.getElementById("f-comment").value.trim(),
      }
      if (id) {
        state.records = state.records.map((r) => (r.id === id ? item : r))
        showToast("NPS回答を更新しました")
      } else {
        state.records.unshift(item)
        showToast("新しいNPS回答を登録しました")
      }
      saveState()
      resetForm()
      renderDashboard()
      switchTab("list")
    })

    document.getElementById("form-reset-btn").addEventListener("click", resetForm)

    document.getElementById("add-campaign-btn").addEventListener("click", () => {
      const input = document.getElementById("new-campaign-input")
      const val = input.value.trim()
      if (!val) return
      if (!state.campaigns.includes(val)) {
        state.campaigns.push(val)
        saveState()
        populateSelects()
        renderMasters()
        showToast("調査キャンペーンを追加しました")
      }
      input.value = ""
    })

    document.getElementById("add-plan-btn").addEventListener("click", () => {
      const input = document.getElementById("new-plan-input")
      const val = input.value.trim()
      if (!val) return
      if (!state.plans.includes(val)) {
        state.plans.push(val)
        saveState()
        populateSelects()
        renderMasters()
        showToast("契約プランを追加しました")
      }
      input.value = ""
    })

    document.getElementById("panel-master").addEventListener("click", (e) => {
      if (e.target.dataset.delCampaign !== undefined) {
        if (state.campaigns.length <= 1) return showToast("最低1件のキャンペーンが必要です")
        state.campaigns.splice(Number(e.target.dataset.delCampaign), 1)
        saveState()
        populateSelects()
        renderMasters()
        showToast("削除しました")
      }
      if (e.target.dataset.delPlan !== undefined) {
        if (state.plans.length <= 1) return showToast("最低1件のプランが必要です")
        state.plans.splice(Number(e.target.dataset.delPlan), 1)
        saveState()
        populateSelects()
        renderMasters()
        showToast("削除しました")
      }
    })

    document.getElementById("export-csv-btn").addEventListener("click", () => {
      const headers = [
        "ID",
        "回答日",
        "調査キャンペーン",
        "顧客名",
        "契約プラン",
        "NPSスコア",
        "分類",
        "フォロー状況",
        "コメント",
      ]
      const rows = state.records.map((r) => [
        r.id,
        r.date,
        r.campaign,
        r.customer,
        r.plan,
        r.nps,
        getTier(r.nps),
        r.follow,
        r.comment,
      ])
      const csv =
        "\uFEFF" +
        [headers, ...rows]
          .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `surveymonkey-daitai-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      showToast("CSVをダウンロードしました")
    })

    document.getElementById("export-json-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `surveymonkey-daitai-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      showToast("JSONバックアップを保存しました")
    })

    const fileInput = document.getElementById("import-json-input")
    document.getElementById("import-json-btn").addEventListener("click", () => fileInput.click())
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result)
          if (!Array.isArray(parsed.records)) throw new Error("invalid")
          state = parsed
          saveState()
          populateSelects()
          renderMasters()
          renderDashboard()
          showToast("JSONデータを復元しました")
        } catch {
          showToast("JSON形式が正しくありません")
        }
      }
      reader.readAsText(file)
      fileInput.value = ""
    })

    document.getElementById("reset-sample-btn").addEventListener("click", () => {
      state = structuredClone(DEFAULT_STATE)
      saveState()
      populateSelects()
      renderMasters()
      renderDashboard()
      showToast("サンプルデータに初期化しました")
    })
  }

  populateSelects()
  resetForm()
  renderMasters()
  renderDashboard()
  bindEvents()
})()
