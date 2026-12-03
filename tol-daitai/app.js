;(() => {
  const STORAGE_KEY = "joseg_tol_daitai_v1"

  const DEFAULT_DATA = {
    menus: [
      { id: "m1", name: "カット＋ヘッドスパ", minutes: 60, price: 6600 },
      { id: "m2", name: "全身アロマトリートメント", minutes: 90, price: 9800 },
      { id: "m3", name: "フェイシャル保湿ケア", minutes: 50, price: 5500 },
      { id: "m4", name: "初回カウンセリング＋体験施術", minutes: 60, price: 4400 },
    ],
    staff: ["高橋 優子", "鈴木 健太", "中村 彩"],
    bookings: [
      {
        id: "b1",
        date: "2026-12-04",
        time: "10:00",
        customer: "佐藤 美穂",
        phone: "090-1122-3344",
        menuId: "m2",
        staff: "高橋 優子",
        visits: 5,
        status: "確定済",
        karte: "肩と首のハリが強め。ラベンダー精油が好み。強めの圧を希望。",
      },
      {
        id: "b2",
        date: "2026-12-04",
        time: "13:30",
        customer: "田中 健一",
        phone: "080-5566-7788",
        menuId: "m1",
        staff: "鈴木 健太",
        visits: 3,
        status: "確定済",
        karte: "サイドは6mm刈り上げ。炭酸シャンプーを毎回追加される傾向あり。",
      },
      {
        id: "b3",
        date: "2026-12-05",
        time: "11:00",
        customer: "小林 恵理",
        phone: "090-9988-7766",
        menuId: "m4",
        staff: "中村 彩",
        visits: 1,
        status: "仮予約",
        karte: "Instagram経由の初回。敏感肌のためパッチテスト案内予定。",
      },
      {
        id: "b4",
        date: "2026-12-03",
        time: "15:00",
        customer: "渡辺 直樹",
        phone: "070-2233-4455",
        menuId: "m3",
        staff: "高橋 優子",
        visits: 8,
        status: "来店済",
        karte: "乾燥対策パック実施。次回は年末年始前の予約を検討中。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.bookings)) return structuredClone(DEFAULT_DATA)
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

  function getMenu(menuId) {
    return state.menus.find((m) => m.id === menuId) || { name: "未設定", minutes: 0, price: 0 }
  }

  function statusBadgeClass(status) {
    if (status === "確定済") return "badge-primary"
    if (status === "来店済") return "badge-success"
    if (status === "仮予約") return "badge-warning"
    return "badge-muted"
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
    const fMenu = document.getElementById("f-menu")
    const fStaff = document.getElementById("f-staff")
    const filterStaff = document.getElementById("filter-staff")

    const prevMenu = fMenu.value
    const prevStaff = fStaff.value
    const prevFilterStaff = filterStaff.value

    fMenu.innerHTML = state.menus
      .map(
        (m) =>
          `<option value="${esc(m.id)}">${esc(m.name)}（${m.minutes}分 / ¥${m.price.toLocaleString()}）</option>`,
      )
      .join("")
    fStaff.innerHTML = state.staff
      .map((s) => `<option value="${esc(s)}">${esc(s)}</option>`)
      .join("")
    filterStaff.innerHTML =
      `<option value="">すべての担当者</option>` +
      state.staff.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("")

    if (prevMenu && state.menus.some((m) => m.id === prevMenu)) fMenu.value = prevMenu
    if (prevStaff && state.staff.includes(prevStaff)) fStaff.value = prevStaff
    if (prevFilterStaff && state.staff.includes(prevFilterStaff))
      filterStaff.value = prevFilterStaff
  }

  function renderList() {
    const q = document.getElementById("filter-search").value.trim().toLowerCase()
    const st = document.getElementById("filter-status").value
    const sf = document.getElementById("filter-staff").value

    const total = state.bookings.length
    const confirmed = state.bookings.filter((b) => b.status === "確定済").length
    const done = state.bookings.filter((b) => b.status === "来店済").length
    const sales = state.bookings
      .filter((b) => b.status !== "キャンセル")
      .reduce((acc, b) => acc + getMenu(b.menuId).price, 0)

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-confirmed").textContent = `${confirmed}件`
    document.getElementById("kpi-done").textContent = `${done}件`
    document.getElementById("kpi-sales").textContent = `¥${sales.toLocaleString()}`

    const filtered = state.bookings
      .filter((b) => {
        if (st && b.status !== st) return false
        if (sf && b.staff !== sf) return false
        if (q) {
          const hay = `${b.customer} ${b.phone} ${b.karte} ${getMenu(b.menuId).name}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))

    const tbody = document.getElementById("list-tbody")
    const mobile = document.getElementById("list-mobile")

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">該当する予約データがありません</td></tr>`
      mobile.innerHTML = `<div class="empty-state">該当する予約データがありません</div>`
      return
    }

    tbody.innerHTML = filtered
      .map((b) => {
        const m = getMenu(b.menuId)
        return `<tr>
          <td><strong>${esc(b.date)}</strong><br>${esc(b.time)}</td>
          <td><strong>${esc(b.customer)}</strong> <span class="badge badge-accent">${b.visits}回目</span><br><span style="color:var(--text-muted);font-size:0.78rem">${esc(b.phone)}</span></td>
          <td>${esc(m.name)}<br><span style="color:var(--text-muted);font-size:0.78rem">${m.minutes}分 / ¥${m.price.toLocaleString()}</span></td>
          <td>${esc(b.staff)}</td>
          <td style="max-width:240px">${esc(b.karte || "—")}</td>
          <td><span class="badge ${statusBadgeClass(b.status)}">${esc(b.status)}</span></td>
          <td>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit="${esc(b.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${esc(b.id)}">削除</button>
            </div>
          </td>
        </tr>`
      })
      .join("")

    mobile.innerHTML = filtered
      .map((b) => {
        const m = getMenu(b.menuId)
        return `<div class="record-card">
          <div class="record-card-top">
            <span class="record-card-title">${esc(b.customer)}（${b.visits}回目）</span>
            <span class="badge ${statusBadgeClass(b.status)}">${esc(b.status)}</span>
          </div>
          <div class="record-card-meta">
            📅 ${esc(b.date)} ${esc(b.time)} ／ 担当：${esc(b.staff)}<br>
            🏷️ ${esc(m.name)}（¥${m.price.toLocaleString()}）<br>
            📝 ${esc(b.karte || "カルテメモなし")}
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-edit="${esc(b.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-del="${esc(b.id)}">削除</button>
          </div>
        </div>`
      })
      .join("")
  }

  function renderMasters() {
    const menuList = document.getElementById("menu-list")
    menuList.innerHTML = state.menus
      .map(
        (m) => `<li class="master-item">
          <span><strong>${esc(m.name)}</strong>（${m.minutes}分 / ¥${m.price.toLocaleString()}）</span>
          <button type="button" class="btn btn-danger btn-sm" data-del-menu="${esc(m.id)}">削除</button>
        </li>`,
      )
      .join("")

    const staffList = document.getElementById("staff-list")
    staffList.innerHTML = state.staff
      .map(
        (s, idx) => `<li class="master-item">
          <span>${esc(s)}</span>
          <button type="button" class="btn btn-danger btn-sm" data-del-staff="${idx}">削除</button>
        </li>`,
      )
      .join("")
  }

  function resetForm() {
    document.getElementById("booking-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = "2026-12-06"
    document.getElementById("f-time").value = "10:00"
    document.getElementById("f-visits").value = "1"
    document.getElementById("form-title").textContent = "新規予約・顧客カルテ登録"
    document.getElementById("form-submit-btn").textContent = "💾 予約とカルテを保存"
    document.getElementById("form-cancel-edit").classList.add("hidden")
  }

  function startEdit(id) {
    const b = state.bookings.find((x) => x.id === id)
    if (!b) return
    document.getElementById("f-id").value = b.id
    document.getElementById("f-date").value = b.date
    document.getElementById("f-time").value = b.time
    document.getElementById("f-customer").value = b.customer
    document.getElementById("f-phone").value = b.phone || ""
    document.getElementById("f-menu").value = b.menuId
    document.getElementById("f-staff").value = b.staff
    document.getElementById("f-visits").value = b.visits
    document.getElementById("f-status").value = b.status
    document.getElementById("f-karte").value = b.karte || ""
    document.getElementById("form-title").textContent = "予約・顧客カルテを編集"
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
  document.getElementById("filter-status").addEventListener("change", renderList)
  document.getElementById("filter-staff").addEventListener("change", renderList)

  document.getElementById("panel-list").addEventListener("click", (e) => {
    const editId = e.target.dataset.edit
    const delId = e.target.dataset.del
    if (editId) startEdit(editId)
    if (delId) {
      if (!confirm("この予約データを削除しますか？")) return
      state.bookings = state.bookings.filter((b) => b.id !== delId)
      saveState()
      renderList()
      showToast("予約を削除しました")
    }
  })

  document.getElementById("booking-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const record = {
      id: id || `b_${Date.now()}`,
      date: document.getElementById("f-date").value,
      time: document.getElementById("f-time").value,
      customer: document.getElementById("f-customer").value.trim(),
      phone: document.getElementById("f-phone").value.trim(),
      menuId: document.getElementById("f-menu").value,
      staff: document.getElementById("f-staff").value,
      visits: Number(document.getElementById("f-visits").value) || 1,
      status: document.getElementById("f-status").value,
      karte: document.getElementById("f-karte").value.trim(),
    }
    if (id) {
      state.bookings = state.bookings.map((b) => (b.id === id ? record : b))
      showToast("予約とカルテを更新しました")
    } else {
      state.bookings.unshift(record)
      showToast("新規予約とカルテを登録しました")
    }
    saveState()
    renderList()
    resetForm()
    switchTab("list")
  })

  document.getElementById("add-menu-btn").addEventListener("click", () => {
    const name = document.getElementById("new-menu-name").value.trim()
    const minutes = Number(document.getElementById("new-menu-min").value) || 60
    const price = Number(document.getElementById("new-menu-price").value) || 0
    if (!name) return
    state.menus.push({ id: `m_${Date.now()}`, name, minutes, price })
    document.getElementById("new-menu-name").value = ""
    saveState()
    populateSelects()
    renderMasters()
    showToast("メニューを追加しました")
  })

  document.getElementById("add-staff-btn").addEventListener("click", () => {
    const name = document.getElementById("new-staff-name").value.trim()
    if (!name) return
    state.staff.push(name)
    document.getElementById("new-staff-name").value = ""
    saveState()
    populateSelects()
    renderMasters()
    showToast("スタッフを追加しました")
  })

  document.getElementById("panel-master").addEventListener("click", (e) => {
    const delMenu = e.target.dataset.delMenu
    const delStaff = e.target.dataset.delStaff
    if (delMenu) {
      if (state.menus.length <= 1) return alert("メニューは最低1件必要です")
      state.menus = state.menus.filter((m) => m.id !== delMenu)
      saveState()
      populateSelects()
      renderMasters()
      renderList()
    }
    if (delStaff !== undefined) {
      if (state.staff.length <= 1) return alert("スタッフは最低1名必要です")
      state.staff.splice(Number(delStaff), 1)
      saveState()
      populateSelects()
      renderMasters()
    }
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = [
      "来店日",
      "時刻",
      "お客様名",
      "電話番号",
      "メニュー",
      "金額",
      "担当",
      "来店回数",
      "状態",
      "カルテメモ",
    ]
    const rows = state.bookings.map((b) => {
      const m = getMenu(b.menuId)
      return [
        b.date,
        b.time,
        b.customer,
        b.phone,
        m.name,
        m.price,
        b.staff,
        b.visits,
        b.status,
        b.karte,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "tol-daitai-bookings.csv"
    a.click()
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "tol-daitai-backup.json"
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
        if (!Array.isArray(parsed.bookings)) throw new Error("invalid")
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
    if (!confirm("サンプルデータに初期化しますか？現在の変更は失われます。")) return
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
