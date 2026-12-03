;(() => {
  const STORAGE_KEY = "joseg_connpass_daitai_v1"

  const DEFAULT_STATE = {
    events: [
      "第10回 バイブコーディング業務アプリLT会",
      "第11回 社内SaaS置き換えもくもく会",
      "中小企業DX 事例共有ミートアップ",
    ],
    slots: ["現地参加枠", "オンライン視聴枠", "LT登壇枠", "運営・スタッフ枠"],
    records: [
      {
        id: "cp-101",
        event: "第10回 バイブコーディング業務アプリLT会",
        slot: "LT登壇枠",
        name: "森田 健（@morita_dx）",
        org: "株式会社テックブリッジ",
        status: "チェックイン済",
        rating: 5,
        note: "LTタイトル「Excel台帳を2時間でWebアプリ化した話」。懇親会も参加。",
      },
      {
        id: "cp-102",
        event: "第10回 バイブコーディング業務アプリLT会",
        slot: "現地参加枠",
        name: "藤田 彩（@aya_ops）",
        org: "合同会社クリア事務",
        status: "チェックイン済",
        rating: 5,
        note: "実デモのコード配布が最高でした。次回は自社の経費精算フローを試したいです。",
      },
      {
        id: "cp-103",
        event: "第10回 バイブコーディング業務アプリLT会",
        slot: "オンライン視聴枠",
        name: "岡田 翼（@okada_biz）",
        org: "岡田経営コンサルティング",
        status: "チェックイン済",
        rating: 4,
        note: "音声クリアで聞きやすかったです。質疑応答の時間がもう少しあると嬉しいです。",
      },
      {
        id: "cp-104",
        event: "第11回 社内SaaS置き換えもくもく会",
        slot: "現地参加枠",
        name: "石井 大輔（@ishii_mfg）",
        org: "石井精密工業株式会社",
        status: "参加確定",
        rating: 0,
        note: "在庫管理の簡易アプリを当日もくもく枠で作成したい。",
      },
      {
        id: "cp-105",
        event: "第11回 社内SaaS置き換えもくもく会",
        slot: "現地参加枠",
        name: "原田 真由（@mayu_clinic）",
        org: "はらだ歯科医院",
        status: "補欠待ち",
        rating: 0,
        note: "空きが出たら現地参加希望。難しければオンライン枠へ振替希望。",
      },
      {
        id: "cp-106",
        event: "中小企業DX 事例共有ミートアップ",
        slot: "運営・スタッフ枠",
        name: "近藤 亮（@kondo_lab）",
        org: "オートDXラボ",
        status: "チェックイン済",
        rating: 5,
        note: "受付・配信担当。参加者アンケート回収率85%達成。",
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
      `<option value="">すべてのイベント</option>` +
      state.events.map((ev) => `<option value="${esc(ev)}">${esc(ev)}</option>`).join("")
    filterEv.value = state.events.includes(cur) ? cur : ""

    document.getElementById("f-event").innerHTML = state.events
      .map((ev) => `<option value="${esc(ev)}">${esc(ev)}</option>`)
      .join("")
    document.getElementById("f-slot").innerHTML = state.slots
      .map((sl) => `<option value="${esc(sl)}">${esc(sl)}</option>`)
      .join("")
  }

  function getFiltered() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const ev = document.getElementById("filter-event").value
    const st = document.getElementById("filter-status").value
    return state.records.filter((r) => {
      if (ev && r.event !== ev) return false
      if (st && r.status !== st) return false
      if (kw) {
        const hay = `${r.name} ${r.org} ${r.event} ${r.slot} ${r.note}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function statusBadge(s) {
    const cls =
      s === "チェックイン済"
        ? "badge-success"
        : s === "参加確定"
          ? "badge-primary"
          : s === "補欠待ち"
            ? "badge-warning"
            : "badge-danger"
    return `<span class="badge ${cls}">${esc(s)}</span>`
  }

  function ratingBadge(r) {
    const n = Number(r)
    if (!n) return `<span class="badge badge-muted">未回答</span>`
    const cls = n >= 4 ? "badge-success" : n === 3 ? "badge-warning" : "badge-danger"
    return `<span class="badge ${cls}">★${n}</span>`
  }

  function renderDashboard() {
    const list = getFiltered()
    const total = list.length
    const checked = list.filter((r) => r.status === "チェックイン済").length
    const waitlist = list.filter((r) => r.status === "補欠待ち").length
    const rated = list.filter((r) => Number(r.rating) > 0)
    const avg = rated.length
      ? (rated.reduce((s, r) => s + Number(r.rating), 0) / rated.length).toFixed(1)
      : "-"

    document.getElementById("kpi-total").textContent = `${total}名`
    document.getElementById("kpi-checked").textContent = `${checked}名`
    document.getElementById("kpi-waitlist").textContent = `${waitlist}名`
    document.getElementById("kpi-rating").textContent = avg === "-" ? "-" : `★${avg}`

    const evFilter = document.getElementById("filter-event").value
    document.getElementById("chart-event-badge").textContent = evFilter || "全イベント対象"

    const maxCount = Math.max(
      1,
      ...state.slots.map((sl) => list.filter((r) => r.slot === sl).length),
    )
    document.getElementById("slot-chart").innerHTML = state.slots
      .map((sl) => {
        const cnt = list.filter((r) => r.slot === sl).length
        const chk = list.filter((r) => r.slot === sl && r.status === "チェックイン済").length
        const pct = Math.round((cnt / maxCount) * 100)
        return `
          <div class="chart-row">
            <div class="chart-label">${esc(sl)}</div>
            <div class="chart-bar-track"><div class="chart-bar-fill is-accent" style="width:${pct}%"></div></div>
            <div class="chart-num">登録${cnt} / 受付${chk}</div>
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
        <td><strong>${esc(r.event)}</strong><br><span style="font-size:0.78rem;color:var(--text-muted)">${esc(r.slot)}</span></td>
        <td><strong>${esc(r.name)}</strong><br><span style="font-size:0.78rem;color:var(--text-muted)">${esc(r.org || "個人")}</span></td>
        <td>${statusBadge(r.status)}</td>
        <td>${ratingBadge(r.rating)}</td>
        <td>${esc(r.note)}</td>
        <td style="white-space:nowrap">
          <button type="button" class="btn btn-sm btn-primary" data-checkin="${esc(r.id)}">${r.status === "チェックイン済" ? "受付済" : "受付する"}</button>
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
          <span class="m-card-title">${esc(r.name)}</span>
          <div>${statusBadge(r.status)} ${ratingBadge(r.rating)}</div>
        </div>
        <div class="m-card-meta">${esc(r.event)} ｜ ${esc(r.slot)}</div>
        <div class="m-card-meta">${esc(r.org || "個人")}</div>
        ${r.note ? `<div>${esc(r.note)}</div>` : ""}
        <div class="btn-row">
          <button type="button" class="btn btn-sm btn-primary" data-checkin="${esc(r.id)}">${r.status === "チェックイン済" ? "受付済" : "受付する"}</button>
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

    document.getElementById("master-slots").innerHTML = state.slots
      .map(
        (sl, idx) => `
      <li class="master-item">
        <span>${esc(sl)}</span>
        <button type="button" class="btn btn-sm btn-danger" data-del-slot="${idx}">削除</button>
      </li>`,
      )
      .join("")
  }

  function resetForm() {
    document.getElementById("record-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("form-heading").textContent = "新規イベント参加者の登録"
  }

  function openEdit(id) {
    const rec = state.records.find((r) => r.id === id)
    if (!rec) return
    document.getElementById("f-id").value = rec.id
    document.getElementById("f-event").value = rec.event
    document.getElementById("f-slot").value = rec.slot
    document.getElementById("f-name").value = rec.name
    document.getElementById("f-org").value = rec.org
    document.getElementById("f-status").value = rec.status
    document.getElementById("f-rating").value = String(rec.rating || 0)
    document.getElementById("f-note").value = rec.note
    document.getElementById("form-heading").textContent = "参加者データの編集"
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
    ;["filter-keyword", "filter-event", "filter-status"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderDashboard)
      document.getElementById(id).addEventListener("change", renderDashboard)
    })
    document.getElementById("filter-clear-btn").addEventListener("click", () => {
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-event").value = ""
      document.getElementById("filter-status").value = ""
      renderDashboard()
    })

    document.getElementById("panel-list").addEventListener("click", (e) => {
      const checkinId = e.target.dataset.checkin
      const editId = e.target.dataset.edit
      const delId = e.target.dataset.del
      if (checkinId) {
        state.records = state.records.map((r) =>
          r.id === checkinId
            ? { ...r, status: r.status === "チェックイン済" ? "参加確定" : "チェックイン済" }
            : r,
        )
        saveState()
        renderDashboard()
        showToast("受付ステータスを切り替えました")
      }
      if (editId) openEdit(editId)
      if (delId) {
        state.records = state.records.filter((r) => r.id !== delId)
        saveState()
        renderDashboard()
        showToast("参加者データを削除しました")
      }
    })

    document.getElementById("record-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const id = document.getElementById("f-id").value
      const item = {
        id: id || `cp-${Date.now()}`,
        event: document.getElementById("f-event").value,
        slot: document.getElementById("f-slot").value,
        name: document.getElementById("f-name").value.trim(),
        org: document.getElementById("f-org").value.trim(),
        status: document.getElementById("f-status").value,
        rating: Number(document.getElementById("f-rating").value || 0),
        note: document.getElementById("f-note").value.trim(),
      }
      if (id) {
        state.records = state.records.map((r) => (r.id === id ? item : r))
        showToast("参加者データを更新しました")
      } else {
        state.records.unshift(item)
        showToast("新しい参加者を登録しました")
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
        showToast("開催イベントを追加しました")
      }
      input.value = ""
    })

    document.getElementById("add-slot-btn").addEventListener("click", () => {
      const input = document.getElementById("new-slot-input")
      const val = input.value.trim()
      if (!val) return
      if (!state.slots.includes(val)) {
        state.slots.push(val)
        saveState()
        populateSelects()
        renderMasters()
        showToast("参加枠を追加しました")
      }
      input.value = ""
    })

    document.getElementById("panel-master").addEventListener("click", (e) => {
      if (e.target.dataset.delEvent !== undefined) {
        if (state.events.length <= 1) return showToast("最低1件のイベントが必要です")
        state.events.splice(Number(e.target.dataset.delEvent), 1)
        saveState()
        populateSelects()
        renderMasters()
        showToast("削除しました")
      }
      if (e.target.dataset.delSlot !== undefined) {
        if (state.slots.length <= 1) return showToast("最低1件の参加枠が必要です")
        state.slots.splice(Number(e.target.dataset.delSlot), 1)
        saveState()
        populateSelects()
        renderMasters()
        showToast("削除しました")
      }
    })

    document.getElementById("export-csv-btn").addEventListener("click", () => {
      const headers = [
        "ID",
        "イベント名",
        "参加枠",
        "氏名・ハンドル名",
        "所属",
        "受付状態",
        "事後評価",
        "メモ・感想",
      ]
      const rows = state.records.map((r) => [
        r.id,
        r.event,
        r.slot,
        r.name,
        r.org,
        r.status,
        r.rating || "未回答",
        r.note,
      ])
      const csv =
        "\uFEFF" +
        [headers, ...rows]
          .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `connpass-daitai-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      showToast("CSVをダウンロードしました")
    })

    document.getElementById("export-json-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `connpass-daitai-backup-${new Date().toISOString().slice(0, 10)}.json`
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
