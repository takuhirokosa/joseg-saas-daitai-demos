;(() => {
  const STORAGE_KEY = "joseg_peatix_daitai_v1"

  const DEFAULT_STATE = {
    events: [
      "12/10 業務サブスク見直し＆AI自作勉強会",
      "12/17 社長のためのバイブコーディング体験会",
      "12/24 小さな会社の集客自動化ワークショップ",
    ],
    tickets: [
      "一般参加（5,500円）",
      "早割チケット（3,300円）",
      "アーカイブ動画付き（8,800円）",
      "招待・無料枠（0円）",
    ],
    records: [
      {
        id: "pt-101",
        date: "2026-11-28",
        event: "12/10 業務サブスク見直し＆AI自作勉強会",
        ticket: "アーカイブ動画付き（8,800円）",
        name: "中村 健太",
        company: "株式会社フロンティア建設",
        amount: 8800,
        payment: "入金済",
        attendance: "出席済",
        memo: "領収書は法人名義で発行済。kintone代替に関心あり。",
      },
      {
        id: "pt-102",
        date: "2026-11-28",
        event: "12/10 業務サブスク見直し＆AI自作勉強会",
        ticket: "一般参加（5,500円）",
        name: "小林 美咲",
        company: "さくら鍼灸整骨院",
        amount: 5500,
        payment: "入金済",
        attendance: "出席済",
        memo: "予約システムの固定費相談を希望。",
      },
      {
        id: "pt-103",
        date: "2026-11-27",
        event: "12/10 業務サブスク見直し＆AI自作勉強会",
        ticket: "早割チケット（3,300円）",
        name: "渡辺 誠",
        company: "渡辺税務会計事務所",
        amount: 3300,
        payment: "未入金",
        attendance: "未受付",
        memo: "銀行振込予定（12/5まで）。リマインド要。",
      },
      {
        id: "pt-104",
        date: "2026-11-26",
        event: "12/17 社長のためのバイブコーディング体験会",
        ticket: "一般参加（5,500円）",
        name: "加藤 裕子",
        company: "合同会社リーフデザイン",
        amount: 5500,
        payment: "入金済",
        attendance: "未受付",
        memo: "ノートPC持参でハンズオン参加予定。",
      },
      {
        id: "pt-105",
        date: "2026-11-25",
        event: "12/17 社長のためのバイブコーディング体験会",
        ticket: "招待・無料枠（0円）",
        name: "吉田 隆",
        company: "吉田商事株式会社",
        amount: 0,
        payment: "無料枠",
        attendance: "出席済",
        memo: "既存クライアント紹介枠。",
      },
      {
        id: "pt-106",
        date: "2026-11-24",
        event: "12/24 小さな会社の集客自動化ワークショップ",
        ticket: "早割チケット（3,300円）",
        name: "松本 翔太",
        company: "松本リフォーム工房",
        amount: 3300,
        payment: "入金済",
        attendance: "欠席・キャンセル",
        memo: "当日急用のためアーカイブ送付対応済。",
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
    const filterEv = document.getElementById("filter-event")
    const cur = filterEv.value
    filterEv.innerHTML =
      `<option value="">すべてのセミナー</option>` +
      state.events.map((ev) => `<option value="${esc(ev)}">${esc(ev)}</option>`).join("")
    filterEv.value = state.events.includes(cur) ? cur : ""

    document.getElementById("f-event").innerHTML = state.events
      .map((ev) => `<option value="${esc(ev)}">${esc(ev)}</option>`)
      .join("")
    document.getElementById("f-ticket").innerHTML = state.tickets
      .map((tk) => `<option value="${esc(tk)}">${esc(tk)}</option>`)
      .join("")
  }

  function getFiltered() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const ev = document.getElementById("filter-event").value
    const att = document.getElementById("filter-attendance").value
    return state.records.filter((r) => {
      if (ev && r.event !== ev) return false
      if (att && r.attendance !== att) return false
      if (kw) {
        const hay = `${r.name} ${r.company} ${r.event} ${r.ticket} ${r.memo}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function paymentBadge(p) {
    const cls =
      p === "入金済"
        ? "badge-success"
        : p === "未入金"
          ? "badge-warning"
          : p === "無料枠"
            ? "badge-accent"
            : "badge-muted"
    return `<span class="badge ${cls}">${esc(p)}</span>`
  }

  function attendanceBadge(a) {
    const cls = a === "出席済" ? "badge-primary" : a === "未受付" ? "badge-warning" : "badge-danger"
    return `<span class="badge ${cls}">${esc(a)}</span>`
  }

  function renderDashboard() {
    const list = getFiltered()
    const total = list.length
    const paid = list.filter((r) => r.payment === "入金済").length
    const attended = list.filter((r) => r.attendance === "出席済").length
    const revenue = list
      .filter((r) => r.payment === "入金済")
      .reduce((sum, r) => sum + Number(r.amount || 0), 0)

    document.getElementById("kpi-total").textContent = `${total}名`
    document.getElementById("kpi-paid").textContent = `${paid}名`
    document.getElementById("kpi-attended").textContent = `${attended}名`
    document.getElementById("kpi-revenue").textContent = `¥${revenue.toLocaleString()}`

    const evFilter = document.getElementById("filter-event").value
    document.getElementById("chart-event-badge").textContent = evFilter || "全セミナー対象"

    const maxCount = Math.max(
      1,
      ...state.events.map((ev) => list.filter((r) => r.event === ev).length),
    )
    document.getElementById("event-chart").innerHTML = state.events
      .map((ev) => {
        const cnt = list.filter((r) => r.event === ev).length
        const att = list.filter((r) => r.event === ev && r.attendance === "出席済").length
        const pct = Math.round((cnt / maxCount) * 100)
        return `
          <div class="chart-row">
            <div class="chart-label" title="${esc(ev)}">${esc(ev)}</div>
            <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${pct}%"></div></div>
            <div class="chart-num">申込${cnt} / 出席${att}</div>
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
        <td><strong>${esc(r.event)}</strong><br><span style="font-size:0.78rem;color:var(--text-muted)">${esc(r.ticket)}</span></td>
        <td><strong>${esc(r.name)}</strong><br><span style="font-size:0.78rem;color:var(--text-muted)">${esc(r.company || "個人参加")}</span></td>
        <td style="white-space:nowrap">¥${Number(r.amount || 0).toLocaleString()}<br>${paymentBadge(r.payment)}</td>
        <td>${attendanceBadge(r.attendance)}</td>
        <td style="white-space:nowrap">
          <button type="button" class="btn btn-sm btn-primary" data-checkin="${esc(r.id)}">${r.attendance === "出席済" ? "受付済" : "出席にする"}</button>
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
          <span class="m-card-title">${esc(r.name)}（${esc(r.company || "個人")}）</span>
          <div>${paymentBadge(r.payment)} ${attendanceBadge(r.attendance)}</div>
        </div>
        <div class="m-card-meta">${esc(r.date)} ｜ ${esc(r.event)}</div>
        <div class="m-card-meta">${esc(r.ticket)} ／ ¥${Number(r.amount || 0).toLocaleString()}</div>
        ${r.memo ? `<div>${esc(r.memo)}</div>` : ""}
        <div class="btn-row">
          <button type="button" class="btn btn-sm btn-primary" data-checkin="${esc(r.id)}">${r.attendance === "出席済" ? "受付済" : "出席にする"}</button>
          <button type="button" class="btn btn-sm" data-edit="${esc(r.id)}">編集</button>
          <button type="button" class="btn btn-sm btn-danger" data-del="${esc(r.id)}">削除</button>
        </div>
      </div>`,
      )
      .join("")
  }

  function renderMasters() {
    document.getElementById("master-events").innerHTML = state.events
      .map(
        (ev, idx) => `
      <li class="master-item">
        <span>${esc(ev)}</span>
        <button type="button" class="btn btn-sm btn-danger" data-del-event="${idx}">削除</button>
      </li>`,
      )
      .join("")

    document.getElementById("master-tickets").innerHTML = state.tickets
      .map(
        (tk, idx) => `
      <li class="master-item">
        <span>${esc(tk)}</span>
        <button type="button" class="btn btn-sm btn-danger" data-del-ticket="${idx}">削除</button>
      </li>`,
      )
      .join("")
  }

  function resetForm() {
    document.getElementById("record-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = new Date().toISOString().slice(0, 10)
    document.getElementById("f-amount").value = "5500"
    document.getElementById("form-heading").textContent = "新規セミナー申込の登録"
  }

  function openEdit(id) {
    const rec = state.records.find((r) => r.id === id)
    if (!rec) return
    document.getElementById("f-id").value = rec.id
    document.getElementById("f-event").value = rec.event
    document.getElementById("f-ticket").value = rec.ticket
    document.getElementById("f-name").value = rec.name
    document.getElementById("f-company").value = rec.company
    document.getElementById("f-date").value = rec.date
    document.getElementById("f-amount").value = String(rec.amount)
    document.getElementById("f-payment").value = rec.payment
    document.getElementById("f-attendance").value = rec.attendance
    document.getElementById("f-memo").value = rec.memo
    document.getElementById("form-heading").textContent = "申込データの編集"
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
    ;["filter-keyword", "filter-event", "filter-attendance"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderDashboard)
      document.getElementById(id).addEventListener("change", renderDashboard)
    })
    document.getElementById("filter-clear-btn").addEventListener("click", () => {
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-event").value = ""
      document.getElementById("filter-attendance").value = ""
      renderDashboard()
    })

    document.getElementById("panel-list").addEventListener("click", (e) => {
      const checkinId = e.target.dataset.checkin
      const editId = e.target.dataset.edit
      const delId = e.target.dataset.del
      if (checkinId) {
        state.records = state.records.map((r) =>
          r.id === checkinId
            ? { ...r, attendance: r.attendance === "出席済" ? "未受付" : "出席済" }
            : r,
        )
        saveState()
        renderDashboard()
        showToast("出席ステータスを切り替えました")
      }
      if (editId) openEdit(editId)
      if (delId) {
        state.records = state.records.filter((r) => r.id !== delId)
        saveState()
        renderDashboard()
        showToast("申込データを削除しました")
      }
    })

    document.getElementById("record-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const id = document.getElementById("f-id").value
      const item = {
        id: id || `pt-${Date.now()}`,
        event: document.getElementById("f-event").value,
        ticket: document.getElementById("f-ticket").value,
        name: document.getElementById("f-name").value.trim(),
        company: document.getElementById("f-company").value.trim(),
        date: document.getElementById("f-date").value,
        amount: Number(document.getElementById("f-amount").value || 0),
        payment: document.getElementById("f-payment").value,
        attendance: document.getElementById("f-attendance").value,
        memo: document.getElementById("f-memo").value.trim(),
      }
      if (id) {
        state.records = state.records.map((r) => (r.id === id ? item : r))
        showToast("申込データを更新しました")
      } else {
        state.records.unshift(item)
        showToast("新しい申込者を登録しました")
      }
      saveState()
      resetForm()
      renderDashboard()
      switchTab("list")
    })

    document.getElementById("form-reset-btn").addEventListener("click", resetForm)

    document.getElementById("add-event-btn").addEventListener("click", () => {
      const input = document.getElementById("new-event-input")
      const val = input.value.trim()
      if (!val) return
      if (!state.events.includes(val)) {
        state.events.push(val)
        saveState()
        populateSelects()
        renderMasters()
        showToast("開催セミナーを追加しました")
      }
      input.value = ""
    })

    document.getElementById("add-ticket-btn").addEventListener("click", () => {
      const input = document.getElementById("new-ticket-input")
      const val = input.value.trim()
      if (!val) return
      if (!state.tickets.includes(val)) {
        state.tickets.push(val)
        saveState()
        populateSelects()
        renderMasters()
        showToast("チケット券種を追加しました")
      }
      input.value = ""
    })

    document.getElementById("panel-master").addEventListener("click", (e) => {
      if (e.target.dataset.delEvent !== undefined) {
        if (state.events.length <= 1) return showToast("最低1件のセミナーが必要です")
        state.events.splice(Number(e.target.dataset.delEvent), 1)
        saveState()
        populateSelects()
        renderMasters()
        showToast("削除しました")
      }
      if (e.target.dataset.delTicket !== undefined) {
        if (state.tickets.length <= 1) return showToast("最低1件の券種が必要です")
        state.tickets.splice(Number(e.target.dataset.delTicket), 1)
        saveState()
        populateSelects()
        renderMasters()
        showToast("削除しました")
      }
    })

    document.getElementById("export-csv-btn").addEventListener("click", () => {
      const headers = [
        "ID",
        "申込日",
        "セミナー名",
        "券種",
        "氏名",
        "会社名",
        "金額",
        "入金",
        "出席",
        "メモ",
      ]
      const rows = state.records.map((r) => [
        r.id,
        r.date,
        r.event,
        r.ticket,
        r.name,
        r.company,
        r.amount,
        r.payment,
        r.attendance,
        r.memo,
      ])
      const csv =
        "\uFEFF" +
        [headers, ...rows]
          .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `peatix-daitai-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      showToast("CSVをダウンロードしました")
    })

    document.getElementById("export-json-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `peatix-daitai-backup-${new Date().toISOString().slice(0, 10)}.json`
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
