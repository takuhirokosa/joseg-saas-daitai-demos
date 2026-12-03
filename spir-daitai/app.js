;(() => {
  const STORAGE_KEY = "joseg_spir_daitai_v1"

  const INITIAL_DATA = {
    updatedAt: "2026-12-03 10:30",
    members: [
      { id: "m1", name: "田中 陽介", rule: "月〜金 10:00〜17:00（水曜午前除く）" },
      { id: "m2", name: "鈴木 絵里", rule: "火〜金 11:00〜18:00" },
      { id: "m3", name: "加藤 蓮", rule: "月・水・木 13:00〜17:30" },
    ],
    menus: [
      { id: "mn1", name: "初回オンライン相談", mins: 30 },
      { id: "mn2", name: "導入ヒアリング・デモ", mins: 60 },
      { id: "mn3", name: "採用カジュアル面談", mins: 45 },
    ],
    meetings: [
      {
        id: "mt1",
        company: "株式会社さくら物流 佐藤部長",
        menuId: "mn2",
        memberId: "m1",
        mode: "チーム全員同席",
        date: "2026-12-08",
        time: "14:00",
        status: "確定済",
        place: "Google Meet（URL発行済）",
        memo: "田中＋加藤の2名同席で業務ヒアリング＆試算シート共有。",
      },
      {
        id: "mt2",
        company: "医療法人わかば会 事務長様",
        menuId: "mn1",
        memberId: "m2",
        mode: "1対1商談",
        date: "2026-12-10",
        time: "11:00",
        status: "候補提示中",
        place: "Zoom予定",
        memo: "候補① 12/10 11:00 ② 12/11 15:00 ③ 12/14 13:30 をメール提示済。",
      },
      {
        id: "mt3",
        company: "デザイン職応募者 高橋様",
        menuId: "mn3",
        memberId: "m3",
        mode: "いずれか1名対応",
        date: "2026-12-09",
        time: "16:00",
        status: "確定済",
        place: "Zoom（人事アカウント）",
        memo: "ポートフォリオ事前確認済。カジュアル面談後に現場面接へ案内予定。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(INITIAL_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.meetings) || !Array.isArray(parsed.members)) {
        return structuredClone(INITIAL_DATA)
      }
      return parsed
    } catch {
      return structuredClone(INITIAL_DATA)
    }
  }

  function saveState() {
    const now = new Date()
    state.updatedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    document.getElementById("storage-meta").textContent = `最終更新：${state.updatedAt}`
  }

  function showToast(msg) {
    const toast = document.getElementById("toast")
    toast.textContent = msg
    toast.classList.remove("hidden")
    clearTimeout(showToast._t)
    showToast._t = setTimeout(() => toast.classList.add("hidden"), 2600)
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

  function populateSelects() {
    const fMem = document.getElementById("filter-member")
    const fMenu = document.getElementById("filter-menu")
    const prevMem = fMem.value
    const prevMenu = fMenu.value

    fMem.innerHTML =
      `<option value="">すべてのメンバー</option>` +
      state.members.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")
    fMem.value = prevMem

    fMenu.innerHTML =
      `<option value="">すべてのメニュー</option>` +
      state.menus.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")
    fMenu.value = prevMenu

    document.getElementById("f-member").innerHTML = state.members
      .map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`)
      .join("")
    document.getElementById("f-menu").innerHTML = state.menus
      .map((m) => `<option value="${esc(m.id)}">${esc(m.name)}（${m.mins}分）</option>`)
      .join("")
  }

  function renderKPIs() {
    document.getElementById("kpi-total").textContent = `${state.meetings.length}件`
    document.getElementById("kpi-confirmed").textContent =
      `${state.meetings.filter((m) => m.status === "確定済").length}件`
    document.getElementById("kpi-proposing").textContent =
      `${state.meetings.filter((m) => m.status === "候補提示中").length}件`
    document.getElementById("kpi-members").textContent = `${state.members.length}名`
    document.getElementById("storage-meta").textContent = `最終更新：${state.updatedAt}`
  }

  function renderAvailability() {
    const grid = document.getElementById("member-availability-grid")
    grid.innerHTML = state.members
      .map((m) => {
        const count = state.meetings.filter(
          (mt) => mt.memberId === m.id && (mt.status === "確定済" || mt.status === "候補提示中"),
        ).length
        return `
          <div class="availability-card">
            <div class="availability-top">
              <span class="availability-name">${esc(m.name)}</span>
              <span class="availability-count">進行中 ${count}件</span>
            </div>
            <div class="availability-rule">受付枠：${esc(m.rule)}</div>
          </div>
        `
      })
      .join("")
  }

  function renderMeetings() {
    const q = document.getElementById("filter-q").value.trim().toLowerCase()
    const memId = document.getElementById("filter-member").value
    const menuId = document.getElementById("filter-menu").value
    const status = document.getElementById("filter-status").value

    const filtered = state.meetings.filter((mt) => {
      if (memId && mt.memberId !== memId) return false
      if (menuId && mt.menuId !== menuId) return false
      if (status && mt.status !== status) return false
      if (q) {
        const mem = state.members.find((x) => x.id === mt.memberId)
        const hay = `${mt.company} ${mt.place} ${mt.memo} ${mem ? mem.name : ""}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    document.getElementById("list-count").textContent =
      `表示中：${filtered.length}件 ／ 全${state.meetings.length}件`

    const list = document.getElementById("meeting-list")
    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state"><p>条件に一致する商談調整がありません。</p></div>`
      return
    }

    list.innerHTML = filtered
      .map((mt) => {
        const mem = state.members.find((x) => x.id === mt.memberId)
        const menu = state.menus.find((x) => x.id === mt.menuId)
        return `
          <article class="record-card">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-badges">
                  <span class="badge badge-menu">${esc(menu ? `${menu.name}（${menu.mins}分）` : "メニュー未設定")}</span>
                  <span class="badge badge-mode">${esc(mt.mode)}</span>
                </div>
                <h3 class="record-title">${esc(mt.company)}</h3>
              </div>
              <select class="quick-status-select" data-quick-status="${esc(mt.id)}" aria-label="ステータス変更">
                ${["候補提示中", "確定済", "実施済", "再調整"]
                  .map(
                    (st) =>
                      `<option value="${st}" ${mt.status === st ? "selected" : ""}>${st}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="record-meta">
              <div><span class="meta-label">日時</span><span class="meta-val">${esc(mt.date || "調整中")} ${esc(mt.time || "")}</span></div>
              <div><span class="meta-label">主担当</span><span class="meta-val">${esc(mem ? mem.name : "未設定")}</span></div>
              <div><span class="meta-label">開催方法</span><span class="meta-val">${esc(mt.place || "未定")}</span></div>
              <div><span class="meta-label">調整方式</span><span class="meta-val">${esc(mt.mode)}</span></div>
            </div>
            ${mt.memo ? `<p class="record-memo">📝 ${esc(mt.memo)}</p>` : ""}
            <div class="record-actions">
              <span class="meta-label">調整ID: ${esc(mt.id)}</span>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit="${esc(mt.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(mt.id)}">削除</button>
              </div>
            </div>
          </article>
        `
      })
      .join("")

    list.querySelectorAll("[data-quick-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const rec = state.meetings.find((x) => x.id === sel.dataset.quickStatus)
        if (rec) {
          rec.status = sel.value
          saveState()
          renderAll()
          showToast(`ステータスを「${rec.status}」に更新しました`)
        }
      })
    })

    list.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEdit(btn.dataset.edit))
    })

    list.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("この商談調整を削除しますか？")) return
        state.meetings = state.meetings.filter((x) => x.id !== btn.dataset.delete)
        saveState()
        renderAll()
        showToast("商談調整を削除しました")
      })
    })
  }

  function renderMasters() {
    const memList = document.getElementById("member-master-list")
    memList.innerHTML = state.members
      .map(
        (m) => `
      <div class="master-item">
        <div>
          <div class="master-name">${esc(m.name)}</div>
          <div class="master-desc">${esc(m.rule)}</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-member="${esc(m.id)}">削除</button>
      </div>
    `,
      )
      .join("")

    memList.querySelectorAll("[data-del-member]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.members.length <= 1) {
          showToast("メンバーは最低1名残してください")
          return
        }
        state.members = state.members.filter((m) => m.id !== btn.dataset.delMember)
        saveState()
        renderAll()
        showToast("メンバーを削除しました")
      })
    })

    const menuList = document.getElementById("menu-master-list")
    menuList.innerHTML = state.menus
      .map(
        (m) => `
      <div class="master-item">
        <div>
          <div class="master-name">${esc(m.name)}</div>
          <div class="master-desc">所要時間：${m.mins}分</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-menu="${esc(m.id)}">削除</button>
      </div>
    `,
      )
      .join("")

    menuList.querySelectorAll("[data-del-menu]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.menus.length <= 1) {
          showToast("メニューは最低1件残してください")
          return
        }
        state.menus = state.menus.filter((m) => m.id !== btn.dataset.delMenu)
        saveState()
        renderAll()
        showToast("商談メニューを削除しました")
      })
    })
  }

  function startEdit(id) {
    const mt = state.meetings.find((x) => x.id === id)
    if (!mt) return
    document.getElementById("edit-id").value = mt.id
    document.getElementById("f-company").value = mt.company
    document.getElementById("f-menu").value = mt.menuId
    document.getElementById("f-member").value = mt.memberId
    document.getElementById("f-mode").value = mt.mode
    document.getElementById("f-date").value = mt.date
    document.getElementById("f-time").value = mt.time
    document.getElementById("f-status").value = mt.status
    document.getElementById("f-place").value = mt.place
    document.getElementById("f-memo").value = mt.memo
    document.getElementById("form-heading").textContent = "商談調整の編集"
    switchTab("form")
  }

  function resetForm() {
    document.getElementById("meeting-form").reset()
    document.getElementById("edit-id").value = ""
    document.getElementById("f-time").value = "14:00"
    document.getElementById("form-heading").textContent = "新規商談調整の登録"
  }

  function renderAll() {
    populateSelects()
    renderKPIs()
    renderAvailability()
    renderMeetings()
    renderMasters()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })

  document.getElementById("copy-slots-btn").addEventListener("click", async () => {
    const lines = [
      "お打ち合わせ候補枠のご案内です。ご都合のよい日時をお知らせください。",
      ...state.members.map((m) => `・${m.name}：${m.rule}`),
    ]
    const text = lines.join("\n")
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand("copy")
      document.body.removeChild(ta)
    }
    showToast("チーム空き枠テキストをクリップボードにコピーしました")
  })
  ;["filter-q", "filter-member", "filter-menu", "filter-status"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderAll)
    document.getElementById(id).addEventListener("change", renderAll)
  })

  document.getElementById("reset-filter-btn").addEventListener("click", () => {
    document.getElementById("filter-q").value = ""
    document.getElementById("filter-member").value = ""
    document.getElementById("filter-menu").value = ""
    document.getElementById("filter-status").value = ""
    renderAll()
  })

  document.getElementById("meeting-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const payload = {
      id: editId || `mt${Date.now().toString(36)}`,
      company: document.getElementById("f-company").value.trim(),
      menuId: document.getElementById("f-menu").value,
      memberId: document.getElementById("f-member").value,
      mode: document.getElementById("f-mode").value,
      date: document.getElementById("f-date").value,
      time: document.getElementById("f-time").value,
      status: document.getElementById("f-status").value,
      place: document.getElementById("f-place").value.trim(),
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (editId) {
      state.meetings = state.meetings.map((m) => (m.id === editId ? payload : m))
      showToast("商談調整を更新しました")
    } else {
      state.meetings.unshift(payload)
      showToast("新規商談調整を登録しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("schedule")
  })

  document.getElementById("form-cancel-btn").addEventListener("click", resetForm)

  document.getElementById("member-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("m-member-name").value.trim()
    const rule = document.getElementById("m-member-rule").value.trim()
    if (!name) return
    state.members.push({ id: `m${Date.now().toString(36)}`, name, rule })
    e.target.reset()
    saveState()
    renderAll()
    showToast(`メンバー「${name}」を追加しました`)
  })

  document.getElementById("menu-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("m-menu-name").value.trim()
    const mins = Number(document.getElementById("m-menu-mins").value || 30)
    if (!name) return
    state.menus.push({ id: `mn${Date.now().toString(36)}`, name, mins })
    e.target.reset()
    saveState()
    renderAll()
    showToast(`メニュー「${name}」を追加しました`)
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const headers = [
      "ID",
      "相手企業・氏名",
      "商談メニュー",
      "主担当",
      "調整方式",
      "日付",
      "時刻",
      "ステータス",
      "開催方法",
      "メモ",
    ]
    const rows = state.meetings.map((mt) => {
      const mem = state.members.find((x) => x.id === mt.memberId)
      const menu = state.menus.find((x) => x.id === mt.menuId)
      return [
        mt.id,
        mt.company,
        menu ? menu.name : "",
        mem ? mem.name : "",
        mt.mode,
        mt.date,
        mt.time,
        mt.status,
        mt.place,
        mt.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "spir-daitai-meetings.csv"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "spir-daitai-backup.json"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("import-json-btn").addEventListener("click", () => {
    document.getElementById("import-json-file").click()
  })

  document.getElementById("import-json-file").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!Array.isArray(parsed.meetings) || !Array.isArray(parsed.members)) {
          throw new Error("invalid")
        }
        state = parsed
        saveState()
        renderAll()
        showToast("JSONバックアップから復元しました")
      } catch {
        showToast("JSONファイルの形式が正しくありません")
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  })

  document.getElementById("reset-data-btn").addEventListener("click", () => {
    if (!confirm("入力データを初期化してサンプルデータに戻しますか？")) return
    state = structuredClone(INITIAL_DATA)
    saveState()
    renderAll()
    showToast("サンプルデータへ初期化しました")
  })

  renderAll()
})()
