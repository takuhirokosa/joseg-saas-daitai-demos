;(() => {
  const STORAGE_KEY = "joseg_airshift_daitai_v1"

  const DEFAULT_DATA = {
    staff: [
      { id: "s1", name: "木村 陽菜", role: "ホール", wage: 1250 },
      { id: "s2", name: "斉藤 翔太", role: "キッチン", wage: 1350 },
      { id: "s3", name: "林 美月", role: "レジ・受付", wage: 1200 },
      { id: "s4", name: "清水 誠（店長）", role: "店長・管理", wage: 1600 },
    ],
    patterns: [
      "早番：09:30〜15:00（休憩30分）",
      "中番：11:00〜17:00（休憩45分）",
      "遅番：17:00〜22:00（休憩なし）",
    ],
    shifts: [
      {
        id: "sh1",
        date: "2026-12-04",
        staffId: "s1",
        start: "10:00",
        end: "15:00",
        breakMin: 0,
        position: "ホール",
        status: "確定済",
        memo: "ランチピーク担当",
      },
      {
        id: "sh2",
        date: "2026-12-04",
        staffId: "s2",
        start: "10:00",
        end: "18:00",
        breakMin: 60,
        position: "キッチン",
        status: "確定済",
        memo: "仕込み〜ディナー準備まで",
      },
      {
        id: "sh3",
        date: "2026-12-05",
        staffId: "s3",
        start: "17:00",
        end: "21:30",
        breakMin: 0,
        position: "レジ・受付",
        status: "希望提出",
        memo: "授業終わりなので17:00ぴったりに入れます",
      },
      {
        id: "sh4",
        date: "2026-12-05",
        staffId: "s1",
        start: "11:00",
        end: "17:00",
        breakMin: 45,
        position: "ホール",
        status: "調整依頼",
        memo: "16:30上がりへの変更が可能か確認中",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.shifts)) return structuredClone(DEFAULT_DATA)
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

  function getStaff(id) {
    return state.staff.find((s) => s.id === id) || { name: "未設定", role: "—", wage: 1200 }
  }

  function calcHours(start, end, breakMin) {
    const [sh, sm] = String(start || "00:00")
      .split(":")
      .map(Number)
    const [eh, em] = String(end || "00:00")
      .split(":")
      .map(Number)
    let diff = eh * 60 + em - (sh * 60 + sm) - (Number(breakMin) || 0)
    if (diff < 0) diff = 0
    return Math.round((diff / 60) * 100) / 100
  }

  function statusBadge(s) {
    if (s === "確定済") return "badge-success"
    if (s === "希望提出") return "badge-warning"
    return "badge-danger"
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
    const fStaff = document.getElementById("f-staff")
    fStaff.innerHTML = state.staff
      .map(
        (s) =>
          `<option value="${esc(s.id)}">${esc(s.name)}（${esc(s.role)} / ¥${s.wage}/h）</option>`,
      )
      .join("")
  }

  function renderList() {
    const q = document.getElementById("filter-search").value.trim().toLowerCase()
    const pos = document.getElementById("filter-position").value
    const st = document.getElementById("filter-status").value

    let totalHours = 0
    let totalCost = 0
    for (const sh of state.shifts) {
      const h = calcHours(sh.start, sh.end, sh.breakMin)
      totalHours += h
      totalCost += Math.round(h * getStaff(sh.staffId).wage)
    }

    document.getElementById("kpi-confirmed").textContent =
      `${state.shifts.filter((s) => s.status === "確定済").length}件`
    document.getElementById("kpi-pending").textContent =
      `${state.shifts.filter((s) => s.status !== "確定済").length}件`
    document.getElementById("kpi-hours").textContent = `${totalHours.toFixed(1)}h`
    document.getElementById("kpi-cost").textContent = `¥${totalCost.toLocaleString()}`

    const filtered = state.shifts
      .filter((sh) => {
        if (pos && sh.position !== pos) return false
        if (st && sh.status !== st) return false
        if (q) {
          const s = getStaff(sh.staffId)
          const hay = `${sh.date} ${s.name} ${sh.position} ${sh.memo}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`))

    const tbody = document.getElementById("list-tbody")
    const mobile = document.getElementById("list-mobile")

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">該当するシフトデータがありません</td></tr>`
      mobile.innerHTML = `<div class="empty-state">該当するシフトデータがありません</div>`
      return
    }

    tbody.innerHTML = filtered
      .map((sh) => {
        const s = getStaff(sh.staffId)
        const h = calcHours(sh.start, sh.end, sh.breakMin)
        const cost = Math.round(h * s.wage)
        return `<tr>
          <td><strong>${esc(sh.date)}</strong></td>
          <td>${esc(sh.start)}〜${esc(sh.end)}<br><span style="color:var(--text-muted);font-size:0.78rem">実働 ${h}h（休憩${sh.breakMin}分）</span></td>
          <td><strong>${esc(s.name)}</strong><br><span class="badge badge-accent">${esc(sh.position)}</span></td>
          <td>¥${cost.toLocaleString()}<br><span style="color:var(--text-muted);font-size:0.76rem">時給¥${s.wage}</span></td>
          <td><span class="badge ${statusBadge(sh.status)}">${esc(sh.status)}</span></td>
          <td style="max-width:210px">${esc(sh.memo || "—")}</td>
          <td>
            <div class="btn-row">
              ${sh.status !== "確定済" ? `<button type="button" class="btn btn-primary btn-sm" data-confirm="${esc(sh.id)}">確定する</button>` : ""}
              <button type="button" class="btn btn-sm" data-edit="${esc(sh.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${esc(sh.id)}">削除</button>
            </div>
          </td>
        </tr>`
      })
      .join("")

    mobile.innerHTML = filtered
      .map((sh) => {
        const s = getStaff(sh.staffId)
        const h = calcHours(sh.start, sh.end, sh.breakMin)
        const cost = Math.round(h * s.wage)
        return `<div class="record-card">
          <div class="record-card-top">
            <span class="record-card-title">${esc(s.name)}（${esc(sh.position)}）</span>
            <span class="badge ${statusBadge(sh.status)}">${esc(sh.status)}</span>
          </div>
          <div class="record-card-meta">
            🗓️ ${esc(sh.date)} ${esc(sh.start)}〜${esc(sh.end)}（実働${h}h）<br>
            💴 概算人件費：¥${cost.toLocaleString()}<br>
            📝 ${esc(sh.memo || "メモなし")}
          </div>
          <div class="btn-row">
            ${sh.status !== "確定済" ? `<button type="button" class="btn btn-primary btn-sm" data-confirm="${esc(sh.id)}">確定する</button>` : ""}
            <button type="button" class="btn btn-sm" data-edit="${esc(sh.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-del="${esc(sh.id)}">削除</button>
          </div>
        </div>`
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("staff-list").innerHTML = state.staff
      .map(
        (s) => `<li class="master-item">
          <span><strong>${esc(s.name)}</strong>（${esc(s.role)} / 時給 ¥${s.wage.toLocaleString()}）</span>
          <button type="button" class="btn btn-danger btn-sm" data-del-staff="${esc(s.id)}">削除</button>
        </li>`,
      )
      .join("")

    document.getElementById("pattern-list").innerHTML = state.patterns
      .map(
        (p, i) => `<li class="master-item">
          <span>${esc(p)}</span>
          <button type="button" class="btn btn-danger btn-sm" data-del-pattern="${i}">削除</button>
        </li>`,
      )
      .join("")
  }

  function resetForm() {
    document.getElementById("shift-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = "2026-12-06"
    document.getElementById("f-start").value = "10:00"
    document.getElementById("f-end").value = "15:00"
    document.getElementById("f-break").value = "0"
    document.getElementById("form-title").textContent = "シフト希望・割当の登録"
    document.getElementById("form-submit-btn").textContent = "💾 シフトを保存"
    document.getElementById("form-cancel-edit").classList.add("hidden")
  }

  function startEdit(id) {
    const sh = state.shifts.find((x) => x.id === id)
    if (!sh) return
    document.getElementById("f-id").value = sh.id
    document.getElementById("f-date").value = sh.date
    document.getElementById("f-staff").value = sh.staffId
    document.getElementById("f-start").value = sh.start
    document.getElementById("f-end").value = sh.end
    document.getElementById("f-break").value = sh.breakMin
    document.getElementById("f-position").value = sh.position
    document.getElementById("f-status").value = sh.status
    document.getElementById("f-memo").value = sh.memo || ""
    document.getElementById("form-title").textContent = "シフト割当を編集"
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
  document.getElementById("filter-position").addEventListener("change", renderList)
  document.getElementById("filter-status").addEventListener("change", renderList)

  document.getElementById("panel-list").addEventListener("click", (e) => {
    const confirmId = e.target.dataset.confirm
    const editId = e.target.dataset.edit
    const delId = e.target.dataset.del
    if (confirmId) {
      const target = state.shifts.find((s) => s.id === confirmId)
      if (target) {
        target.status = "確定済"
        saveState()
        renderList()
        showToast("シフトを確定しました")
      }
    }
    if (editId) startEdit(editId)
    if (delId) {
      if (!confirm("このシフトを削除しますか？")) return
      state.shifts = state.shifts.filter((s) => s.id !== delId)
      saveState()
      renderList()
      showToast("シフトを削除しました")
    }
  })

  document.getElementById("shift-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const rec = {
      id: id || `sh_${Date.now()}`,
      date: document.getElementById("f-date").value,
      staffId: document.getElementById("f-staff").value,
      start: document.getElementById("f-start").value,
      end: document.getElementById("f-end").value,
      breakMin: Number(document.getElementById("f-break").value) || 0,
      position: document.getElementById("f-position").value,
      status: document.getElementById("f-status").value,
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      state.shifts = state.shifts.map((s) => (s.id === id ? rec : s))
      showToast("シフトを更新しました")
    } else {
      state.shifts.unshift(rec)
      showToast("シフトを登録しました")
    }
    saveState()
    renderList()
    resetForm()
    switchTab("list")
  })

  document.getElementById("add-staff-btn").addEventListener("click", () => {
    const name = document.getElementById("new-staff-name").value.trim()
    const role = document.getElementById("new-staff-role").value.trim() || "ホール"
    const wage = Number(document.getElementById("new-staff-wage").value) || 1200
    if (!name) return
    state.staff.push({ id: `s_${Date.now()}`, name, role, wage })
    document.getElementById("new-staff-name").value = ""
    document.getElementById("new-staff-role").value = ""
    saveState()
    populateSelects()
    renderMasters()
    showToast("スタッフを追加しました")
  })

  document.getElementById("add-pattern-btn").addEventListener("click", () => {
    const val = document.getElementById("new-pattern-name").value.trim()
    if (!val) return
    state.patterns.push(val)
    document.getElementById("new-pattern-name").value = ""
    saveState()
    renderMasters()
    showToast("シフトパターンを追加しました")
  })

  document.getElementById("panel-master").addEventListener("click", (e) => {
    const delS = e.target.dataset.delStaff
    const delP = e.target.dataset.delPattern
    if (delS) {
      if (state.staff.length <= 1) return alert("スタッフは最低1名必要です")
      state.staff = state.staff.filter((s) => s.id !== delS)
      saveState()
      populateSelects()
      renderMasters()
      renderList()
    }
    if (delP !== undefined) {
      state.patterns.splice(Number(delP), 1)
      saveState()
      renderMasters()
    }
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = [
      "勤務日",
      "開始",
      "終了",
      "休憩分",
      "実働時間",
      "スタッフ",
      "ポジション",
      "時給",
      "概算人件費",
      "状態",
      "メモ",
    ]
    const rows = state.shifts.map((sh) => {
      const s = getStaff(sh.staffId)
      const h = calcHours(sh.start, sh.end, sh.breakMin)
      const cost = Math.round(h * s.wage)
      return [
        sh.date,
        sh.start,
        sh.end,
        sh.breakMin,
        h,
        s.name,
        sh.position,
        s.wage,
        cost,
        sh.status,
        sh.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "airshift-daitai-shifts.csv"
    a.click()
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "airshift-daitai-backup.json"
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
        if (!Array.isArray(parsed.shifts)) throw new Error("invalid")
        state = parsed
        saveState()
        populateSelects()
        renderMasters()
        renderList()
        showToast("JSONから復元しました")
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
