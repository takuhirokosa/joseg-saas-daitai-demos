;(() => {
  const STORAGE_KEY = "joseg_coubic_daitai_v1"

  const DEFAULT_DATA = {
    classes: [
      { id: "c1", name: "朝ピラティス基礎（少人数）", instructor: "山本 涼子", capacity: 6 },
      { id: "c2", name: "ビジネス英会話グループレッスン", instructor: "ケビン講師", capacity: 4 },
      { id: "c3", name: "姿勢改善パーソナル60分", instructor: "山本 涼子", capacity: 1 },
    ],
    tickets: [
      { id: "t1", name: "4回回数券（2ヶ月有効）", count: 4, price: 12000 },
      { id: "t2", name: "8回回数券（4ヶ月有効）", count: 8, price: 22000 },
      { id: "t3", name: "体験1回チケット", count: 1, price: 2200 },
    ],
    lessons: [
      {
        id: "l1",
        date: "2026-12-04",
        time: "09:30",
        classId: "c1",
        member: "加藤 真由美",
        ticketId: "t2",
        remaining: 5,
        expire: "2027-02-28",
        status: "予約中",
        memo: "体幹強化を希望。マット持参。",
      },
      {
        id: "l2",
        date: "2026-12-04",
        time: "11:00",
        classId: "c3",
        member: "吉田 拓也",
        ticketId: "t1",
        remaining: 1,
        expire: "2026-12-25",
        status: "予約中",
        memo: "残回数あと1回！レッスン後に8回券更新をご案内予定。",
      },
      {
        id: "l3",
        date: "2026-12-05",
        time: "19:00",
        classId: "c2",
        member: "松本 奈々",
        ticketId: "t3",
        remaining: 1,
        expire: "2026-12-15",
        status: "予約中",
        memo: "初回体験。TOEIC対策コースにも興味あり。",
      },
      {
        id: "l4",
        date: "2026-12-03",
        time: "09:30",
        classId: "c1",
        member: "井上 裕子",
        ticketId: "t1",
        remaining: 2,
        expire: "2027-01-20",
        status: "受講済",
        memo: "消化済。来週水曜も参加予定。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.lessons)) return structuredClone(DEFAULT_DATA)
      return parsed
    } catch {
      return structuredClone(DEFAULT_DATA)
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    const label = document.getElementById("last-saved-label")
    if (label) {
      const d = new Date()
      label.textContent = `最終保存 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.add("show")
    setTimeout(() => el.classList.remove("show"), 2200)
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function getClass(id) {
    return (
      state.classes.find((c) => c.id === id) || { name: "未設定", instructor: "—", capacity: 1 }
    )
  }

  function getTicket(id) {
    return state.tickets.find((t) => t.id === id) || { name: "未設定", count: 0, price: 0 }
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.id !== `panel-${tabName}`)
    })
  }

  function populateSelects() {
    const fClass = document.getElementById("f-class")
    const fTicket = document.getElementById("f-ticket")
    const filterClass = document.getElementById("filter-class")

    fClass.innerHTML = state.classes
      .map(
        (c) =>
          `<option value="${esc(c.id)}">${esc(c.name)}（${esc(c.instructor)} / 定員${c.capacity}名）</option>`,
      )
      .join("")
    fTicket.innerHTML = state.tickets
      .map(
        (t) =>
          `<option value="${esc(t.id)}">${esc(t.name)}（¥${t.price.toLocaleString()}）</option>`,
      )
      .join("")
    filterClass.innerHTML =
      `<option value="">すべてのクラス</option>` +
      state.classes.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")
  }

  function statusBadge(s) {
    if (s === "予約中") return "badge-primary"
    if (s === "受講済") return "badge-success"
    return "badge-muted"
  }

  function renderList() {
    const q = document.getElementById("filter-search").value.trim().toLowerCase()
    const cls = document.getElementById("filter-class").value
    const st = document.getElementById("filter-status").value

    document.getElementById("kpi-total").textContent = `${state.lessons.length}件`
    document.getElementById("kpi-booked").textContent =
      `${state.lessons.filter((l) => l.status === "予約中").length}件`
    document.getElementById("kpi-low").textContent =
      `${state.lessons.filter((l) => l.remaining <= 1 && l.status !== "キャンセル").length}名`
    document.getElementById("kpi-done").textContent =
      `${state.lessons.filter((l) => l.status === "受講済").length}件`

    const filtered = state.lessons
      .filter((l) => {
        if (cls && l.classId !== cls) return false
        if (st && l.status !== st) return false
        if (q) {
          const c = getClass(l.classId)
          const hay = `${l.member} ${c.name} ${c.instructor} ${l.memo}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))

    const tbody = document.getElementById("list-tbody")
    const mobile = document.getElementById("list-mobile")

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">該当するレッスン予約がありません</td></tr>`
      mobile.innerHTML = `<div class="empty-state">該当するレッスン予約がありません</div>`
      return
    }

    tbody.innerHTML = filtered
      .map((l) => {
        const c = getClass(l.classId)
        const t = getTicket(l.ticketId)
        const remClass = l.remaining <= 1 ? "badge-danger" : "badge-accent"
        return `<tr>
          <td><strong>${esc(l.date)}</strong><br>${esc(l.time)}</td>
          <td><strong>${esc(c.name)}</strong><br><span style="color:var(--text-muted);font-size:0.78rem">講師：${esc(c.instructor)}</span></td>
          <td><strong>${esc(l.member)}</strong></td>
          <td>${esc(t.name)}<br><span class="badge ${remClass}">残 ${l.remaining} 回</span> ${l.expire ? `<span style="color:var(--text-muted);font-size:0.76rem">期限:${esc(l.expire)}</span>` : ""}</td>
          <td><span class="badge ${statusBadge(l.status)}">${esc(l.status)}</span></td>
          <td style="max-width:210px">${esc(l.memo || "—")}</td>
          <td>
            <div class="btn-row">
              ${l.status === "予約中" ? `<button type="button" class="btn btn-primary btn-sm" data-attend="${esc(l.id)}">受講済(-1)</button>` : ""}
              <button type="button" class="btn btn-sm" data-edit="${esc(l.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${esc(l.id)}">削除</button>
            </div>
          </td>
        </tr>`
      })
      .join("")

    mobile.innerHTML = filtered
      .map((l) => {
        const c = getClass(l.classId)
        const t = getTicket(l.ticketId)
        const remClass = l.remaining <= 1 ? "badge-danger" : "badge-accent"
        return `<div class="record-card">
          <div class="record-card-top">
            <span class="record-card-title">${esc(l.member)}</span>
            <span class="badge ${statusBadge(l.status)}">${esc(l.status)}</span>
          </div>
          <div class="record-card-meta">
            📅 ${esc(l.date)} ${esc(l.time)} ／ ${esc(c.name)}<br>
            🎟️ ${esc(t.name)} <span class="badge ${remClass}">残 ${l.remaining} 回</span><br>
            📝 ${esc(l.memo || "メモなし")}
          </div>
          <div class="btn-row">
            ${l.status === "予約中" ? `<button type="button" class="btn btn-primary btn-sm" data-attend="${esc(l.id)}">受講済(-1)</button>` : ""}
            <button type="button" class="btn btn-sm" data-edit="${esc(l.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-del="${esc(l.id)}">削除</button>
          </div>
        </div>`
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("class-list").innerHTML = state.classes
      .map(
        (c) => `<li class="master-item">
          <span><strong>${esc(c.name)}</strong>（${esc(c.instructor)} / 定員${c.capacity}名）</span>
          <button type="button" class="btn btn-danger btn-sm" data-del-class="${esc(c.id)}">削除</button>
        </li>`,
      )
      .join("")

    document.getElementById("ticket-list").innerHTML = state.tickets
      .map(
        (t) => `<li class="master-item">
          <span><strong>${esc(t.name)}</strong>（${t.count}回 / ¥${t.price.toLocaleString()}）</span>
          <button type="button" class="btn btn-danger btn-sm" data-del-ticket="${esc(t.id)}">削除</button>
        </li>`,
      )
      .join("")
  }

  function resetForm() {
    document.getElementById("lesson-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = "2026-12-06"
    document.getElementById("f-time").value = "10:00"
    document.getElementById("f-remaining").value = "4"
    document.getElementById("f-expire").value = "2027-02-28"
    document.getElementById("form-title").textContent = "レッスン予約・回数券の登録"
    document.getElementById("form-submit-btn").textContent = "💾 予約と回数券を保存"
    document.getElementById("form-cancel-edit").classList.add("hidden")
  }

  function startEdit(id) {
    const l = state.lessons.find((x) => x.id === id)
    if (!l) return
    document.getElementById("f-id").value = l.id
    document.getElementById("f-date").value = l.date
    document.getElementById("f-time").value = l.time
    document.getElementById("f-class").value = l.classId
    document.getElementById("f-member").value = l.member
    document.getElementById("f-ticket").value = l.ticketId
    document.getElementById("f-remaining").value = l.remaining
    document.getElementById("f-status").value = l.status
    document.getElementById("f-expire").value = l.expire || ""
    document.getElementById("f-memo").value = l.memo || ""
    document.getElementById("form-title").textContent = "レッスン予約・回数券を編集"
    document.getElementById("form-submit-btn").textContent = "💾 変更を上書き保存"
    document.getElementById("form-cancel-edit").classList.remove("hidden")
    switchTab("form")
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  document.getElementById("form-cancel-edit").addEventListener("click", resetForm)
  document.getElementById("form-reset-btn").addEventListener("click", resetForm)
  document.getElementById("filter-search").addEventListener("input", renderList)
  document.getElementById("filter-class").addEventListener("change", renderList)
  document.getElementById("filter-status").addEventListener("change", renderList)

  document.getElementById("panel-list").addEventListener("click", (e) => {
    const attendId = e.target.dataset.attend
    const editId = e.target.dataset.edit
    const delId = e.target.dataset.del
    if (attendId) {
      const target = state.lessons.find((l) => l.id === attendId)
      if (target) {
        target.status = "受講済"
        target.remaining = Math.max(0, Number(target.remaining) - 1)
        saveState()
        renderList()
        showToast("受講済にして回数券を1回消化しました")
      }
    }
    if (editId) startEdit(editId)
    if (delId) {
      if (!confirm("この予約を削除しますか？")) return
      state.lessons = state.lessons.filter((l) => l.id !== delId)
      saveState()
      renderList()
      showToast("予約を削除しました")
    }
  })

  document.getElementById("lesson-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const rec = {
      id: id || `l_${Date.now()}`,
      date: document.getElementById("f-date").value,
      time: document.getElementById("f-time").value,
      classId: document.getElementById("f-class").value,
      member: document.getElementById("f-member").value.trim(),
      ticketId: document.getElementById("f-ticket").value,
      remaining: Number(document.getElementById("f-remaining").value) || 0,
      status: document.getElementById("f-status").value,
      expire: document.getElementById("f-expire").value,
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      state.lessons = state.lessons.map((l) => (l.id === id ? rec : l))
      showToast("予約を更新しました")
    } else {
      state.lessons.unshift(rec)
      showToast("レッスン予約を登録しました")
    }
    saveState()
    renderList()
    resetForm()
    switchTab("list")
  })

  document.getElementById("add-class-btn").addEventListener("click", () => {
    const name = document.getElementById("new-class-name").value.trim()
    const instructor = document.getElementById("new-class-inst").value.trim() || "担当講師"
    const capacity = Number(document.getElementById("new-class-cap").value) || 6
    if (!name) return
    state.classes.push({ id: `c_${Date.now()}`, name, instructor, capacity })
    document.getElementById("new-class-name").value = ""
    document.getElementById("new-class-inst").value = ""
    saveState()
    populateSelects()
    renderMasters()
    showToast("クラスを追加しました")
  })

  document.getElementById("add-ticket-btn").addEventListener("click", () => {
    const name = document.getElementById("new-ticket-name").value.trim()
    const count = Number(document.getElementById("new-ticket-count").value) || 4
    const price = Number(document.getElementById("new-ticket-price").value) || 0
    if (!name) return
    state.tickets.push({ id: `t_${Date.now()}`, name, count, price })
    document.getElementById("new-ticket-name").value = ""
    saveState()
    populateSelects()
    renderMasters()
    showToast("回数券プランを追加しました")
  })

  document.getElementById("panel-master").addEventListener("click", (e) => {
    const delC = e.target.dataset.delClass
    const delT = e.target.dataset.delTicket
    if (delC) {
      if (state.classes.length <= 1) return alert("クラスは最低1件必要です")
      state.classes = state.classes.filter((c) => c.id !== delC)
      saveState()
      populateSelects()
      renderMasters()
    }
    if (delT) {
      if (state.tickets.length <= 1) return alert("券種は最低1件必要です")
      state.tickets = state.tickets.filter((t) => t.id !== delT)
      saveState()
      populateSelects()
      renderMasters()
    }
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = [
      "レッスン日",
      "開始時刻",
      "クラス",
      "講師",
      "会員名",
      "回数券",
      "残回数",
      "有効期限",
      "状態",
      "メモ",
    ]
    const rows = state.lessons.map((l) => {
      const c = getClass(l.classId)
      const t = getTicket(l.ticketId)
      return [
        l.date,
        l.time,
        c.name,
        c.instructor,
        l.member,
        t.name,
        l.remaining,
        l.expire,
        l.status,
        l.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "coubic-daitai-lessons.csv"
    a.click()
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "coubic-daitai-backup.json"
    a.click()
    showToast("JSONバックアップを保存しました")
  })

  document.getElementById("import-json-file").addEventListener("change", (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        if (!Array.isArray(parsed.lessons)) throw new Error("invalid")
        state = parsed
        saveState()
        populateSelects()
        renderMasters()
        renderList()
        showToast("JSONからデータを復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません")
      }
    }
    reader.readAsText(file)
  })

  document.getElementById("reset-sample-btn").addEventListener("click", () => {
    if (!confirm("サンプルデータに初期化しますか？")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    populateSelects()
    renderMasters()
    renderList()
    showToast("サンプルデータへ戻しました")
  })

  populateSelects()
  renderMasters()
  renderList()
  resetForm()
})()
