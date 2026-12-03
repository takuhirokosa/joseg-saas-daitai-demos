;(() => {
  const STORAGE_KEY = "joseg_questant_daitai_v1"

  const DEFAULT_STATE = {
    surveys: [
      "導入後30日 顧客満足度アンケート",
      "業務改善セミナー 参加後アンケート",
      "新サービス価格・機能ニーズ調査",
    ],
    segments: [
      "既存顧客（法人・10名未満）",
      "既存顧客（法人・10〜50名）",
      "見込み客（セミナー参加）",
      "個人事業主・フリーランス",
    ],
    records: [
      {
        id: "q-101",
        date: "2026-11-28",
        survey: "導入後30日 顧客満足度アンケート",
        respondent: "株式会社あおば工務店 田中様",
        segment: "既存顧客（法人・10名未満）",
        score: 5,
        status: "確認済",
        comment: "初期設定の伴走がとても分かりやすく、現場スタッフ3名が初日から使えました。",
      },
      {
        id: "q-102",
        date: "2026-11-27",
        survey: "導入後30日 顧客満足度アンケート",
        respondent: "みどり歯科クリニック 鈴木様",
        segment: "既存顧客（法人・10名未満）",
        score: 4,
        status: "確認済",
        comment: "スマホからの入力が軽快です。月次レポートの印刷レイアウトも選べると最高です。",
      },
      {
        id: "q-103",
        date: "2026-11-26",
        survey: "業務改善セミナー 参加後アンケート",
        respondent: "有限会社サクラ物流 佐藤様",
        segment: "見込み客（セミナー参加）",
        score: 5,
        status: "フォロー済",
        comment: "月額サブスクの棚卸し事例が具体的でした。自社の台帳置き換えも相談したいです。",
      },
      {
        id: "q-104",
        date: "2026-11-25",
        survey: "導入後30日 顧客満足度アンケート",
        respondent: "合同会社ネクスト設計 高橋様",
        segment: "既存顧客（法人・10〜50名）",
        score: 2,
        status: "未確認",
        comment:
          "CSV出力時の項目並び順を自社経理フォーマットに合わせる手順が分かりにくかったです。",
      },
      {
        id: "q-105",
        date: "2026-11-24",
        survey: "新サービス価格・機能ニーズ調査",
        respondent: "伊藤デザイン事務所 伊藤様",
        segment: "個人事業主・フリーランス",
        score: 4,
        status: "未確認",
        comment: "買い切りまたは低額メンテナンスプランがあると導入ハードルが下がります。",
      },
      {
        id: "q-106",
        date: "2026-11-22",
        survey: "業務改善セミナー 参加後アンケート",
        respondent: "株式会社ヒカリ設備 山本様",
        segment: "見込み客（セミナー参加）",
        score: 3,
        status: "確認済",
        comment: "デモ画面が見やすかったですが、後半の料金比較をもう少しじっくり聞きたかったです。",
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
    const filterSurvey = document.getElementById("filter-survey")
    const curFilter = filterSurvey.value
    filterSurvey.innerHTML =
      `<option value="">すべてのアンケート</option>` +
      state.surveys.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("")
    filterSurvey.value = state.surveys.includes(curFilter) ? curFilter : ""

    const fSurvey = document.getElementById("f-survey")
    fSurvey.innerHTML = state.surveys
      .map((s) => `<option value="${esc(s)}">${esc(s)}</option>`)
      .join("")

    const fSegment = document.getElementById("f-segment")
    fSegment.innerHTML = state.segments
      .map((s) => `<option value="${esc(s)}">${esc(s)}</option>`)
      .join("")
  }

  function getFiltered() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const sv = document.getElementById("filter-survey").value
    const st = document.getElementById("filter-status").value
    return state.records.filter((r) => {
      if (sv && r.survey !== sv) return false
      if (st && r.status !== st) return false
      if (kw) {
        const hay = `${r.respondent} ${r.survey} ${r.segment} ${r.comment}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function scoreBadge(score) {
    const n = Number(score)
    const cls = n >= 4 ? "badge-success" : n === 3 ? "badge-warning" : "badge-danger"
    return `<span class="badge ${cls}">★${n}</span>`
  }

  function statusBadge(status) {
    const cls =
      status === "フォロー済"
        ? "badge-success"
        : status === "確認済"
          ? "badge-primary"
          : "badge-warning"
    return `<span class="badge ${cls}">${esc(status)}</span>`
  }

  function renderDashboard() {
    const list = getFiltered()
    const total = list.length
    const avg = total ? (list.reduce((a, b) => a + Number(b.score), 0) / total).toFixed(1) : "0.0"
    const highCount = list.filter((r) => Number(r.score) >= 4).length
    const highRate = total ? Math.round((highCount / total) * 100) : 0
    const lowCount = list.filter((r) => Number(r.score) <= 2).length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-avg").textContent = avg
    document.getElementById("kpi-high").textContent = `${highRate}%`
    document.getElementById("kpi-low").textContent = `${lowCount}件`

    const svFilter = document.getElementById("filter-survey").value
    document.getElementById("chart-survey-badge").textContent = svFilter || "全アンケート対象"

    const counts = [5, 4, 3, 2, 1].map((s) => ({
      score: s,
      count: list.filter((r) => Number(r.score) === s).length,
    }))
    document.getElementById("score-chart").innerHTML = counts
      .map((c) => {
        const pct = total ? Math.round((c.count / total) * 100) : 0
        const barCls = c.score >= 4 ? "is-success" : c.score === 3 ? "is-warning" : "is-danger"
        return `
          <div class="chart-row">
            <div class="chart-label">★${c.score}（${c.score === 5 ? "大変満足" : c.score === 4 ? "満足" : c.score === 3 ? "ふつう" : c.score === 2 ? "やや不満" : "不満"}）</div>
            <div class="chart-bar-track"><div class="chart-bar-fill ${barCls}" style="width:${pct}%"></div></div>
            <div class="chart-num">${c.count}件 (${pct}%)</div>
          </div>`
      })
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
        <td>${esc(r.survey)}</td>
        <td><strong>${esc(r.respondent)}</strong><br><span style="font-size:0.78rem;color:var(--text-muted)">${esc(r.segment)}</span></td>
        <td>${scoreBadge(r.score)}</td>
        <td>${esc(r.comment)}</td>
        <td>${statusBadge(r.status)}</td>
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
          <span class="m-card-title">${esc(r.respondent)}</span>
          <div>${scoreBadge(r.score)} ${statusBadge(r.status)}</div>
        </div>
        <div class="m-card-meta">${esc(r.date)} ｜ ${esc(r.survey)}</div>
        <div class="m-card-meta">${esc(r.segment)}</div>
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
    document.getElementById("master-surveys").innerHTML = state.surveys
      .map(
        (s, idx) => `
      <li class="master-item">
        <span>${esc(s)}</span>
        <button type="button" class="btn btn-sm btn-danger" data-del-survey="${idx}">削除</button>
      </li>`,
      )
      .join("")

    document.getElementById("master-segments").innerHTML = state.segments
      .map(
        (s, idx) => `
      <li class="master-item">
        <span>${esc(s)}</span>
        <button type="button" class="btn btn-sm btn-danger" data-del-segment="${idx}">削除</button>
      </li>`,
      )
      .join("")
  }

  function resetForm() {
    document.getElementById("record-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = new Date().toISOString().slice(0, 10)
    document.getElementById("form-heading").textContent = "新規アンケート回答の登録"
  }

  function openEdit(id) {
    const rec = state.records.find((r) => r.id === id)
    if (!rec) return
    document.getElementById("f-id").value = rec.id
    document.getElementById("f-survey").value = rec.survey
    document.getElementById("f-date").value = rec.date
    document.getElementById("f-respondent").value = rec.respondent
    document.getElementById("f-segment").value = rec.segment
    document.getElementById("f-score").value = String(rec.score)
    document.getElementById("f-status").value = rec.status
    document.getElementById("f-comment").value = rec.comment
    document.getElementById("form-heading").textContent = "アンケート回答の編集"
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
    ;["filter-keyword", "filter-survey", "filter-status"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderDashboard)
      document.getElementById(id).addEventListener("change", renderDashboard)
    })
    document.getElementById("filter-clear-btn").addEventListener("click", () => {
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-survey").value = ""
      document.getElementById("filter-status").value = ""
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
        showToast("回答データを削除しました")
      }
    })

    document.getElementById("record-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const id = document.getElementById("f-id").value
      const item = {
        id: id || `q-${Date.now()}`,
        survey: document.getElementById("f-survey").value,
        date: document.getElementById("f-date").value,
        respondent: document.getElementById("f-respondent").value.trim(),
        segment: document.getElementById("f-segment").value,
        score: Number(document.getElementById("f-score").value),
        status: document.getElementById("f-status").value,
        comment: document.getElementById("f-comment").value.trim(),
      }
      if (id) {
        state.records = state.records.map((r) => (r.id === id ? item : r))
        showToast("回答を更新しました")
      } else {
        state.records.unshift(item)
        showToast("新しい回答を登録しました")
      }
      saveState()
      resetForm()
      renderDashboard()
      switchTab("list")
    })

    document.getElementById("form-reset-btn").addEventListener("click", resetForm)

    document.getElementById("add-survey-btn").addEventListener("click", () => {
      const input = document.getElementById("new-survey-input")
      const val = input.value.trim()
      if (!val) return
      if (!state.surveys.includes(val)) {
        state.surveys.push(val)
        saveState()
        populateSelects()
        renderMasters()
        showToast("アンケート企画を追加しました")
      }
      input.value = ""
    })

    document.getElementById("add-segment-btn").addEventListener("click", () => {
      const input = document.getElementById("new-segment-input")
      const val = input.value.trim()
      if (!val) return
      if (!state.segments.includes(val)) {
        state.segments.push(val)
        saveState()
        populateSelects()
        renderMasters()
        showToast("属性・セグメントを追加しました")
      }
      input.value = ""
    })

    document.getElementById("panel-master").addEventListener("click", (e) => {
      if (e.target.dataset.delSurvey !== undefined) {
        if (state.surveys.length <= 1) return showToast("最低1件のアンケートが必要です")
        state.surveys.splice(Number(e.target.dataset.delSurvey), 1)
        saveState()
        populateSelects()
        renderMasters()
        showToast("削除しました")
      }
      if (e.target.dataset.delSegment !== undefined) {
        if (state.segments.length <= 1) return showToast("最低1件の属性が必要です")
        state.segments.splice(Number(e.target.dataset.delSegment), 1)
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
        "アンケート名",
        "回答者",
        "属性",
        "満足度",
        "対応状況",
        "コメント",
      ]
      const rows = state.records.map((r) => [
        r.id,
        r.date,
        r.survey,
        r.respondent,
        r.segment,
        r.score,
        r.status,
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
      a.download = `questant-daitai-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      showToast("CSVをダウンロードしました")
    })

    document.getElementById("export-json-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `questant-daitai-backup-${new Date().toISOString().slice(0, 10)}.json`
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
