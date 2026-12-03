;(() => {
  const STORAGE_KEY = "joseg_garoon_daitai_v1"

  const INITIAL_DATA = {
    updatedAt: "2026-12-03 10:45",
    depts: ["総務・経理部", "営業部", "制作・開発部", "全社共通"],
    facilities: [
      { id: "f1", name: "第1会議室（8名・大型モニター）", note: "本社2F南側" },
      { id: "f2", name: "オンライン商談ブースA", note: "本社2F防音個室" },
      { id: "f3", name: "社用車①（プリウス・品川300）", note: "立体駐車場B1" },
    ],
    items: [
      {
        id: "g1",
        kind: "回覧板",
        dept: "総務・経理部",
        title: "【確認必須】年末年始休業および12月経費精算の締切日について",
        author: "総務 井上",
        priority: "重要",
        facilityId: "",
        dateText: "締切：2026-12-22 17:00",
        body: "12月分の領収書・交通費精算は通常より早い12/22（火）17時締切です。確認後「確認済」を押してください。",
        acknowledged: false,
      },
      {
        id: "g2",
        kind: "設備予約",
        dept: "営業部",
        title: "株式会社みらい商事様 来社プレゼン・役員同席",
        author: "営業 佐藤",
        priority: "通常",
        facilityId: "f1",
        dateText: "2026-12-08 14:00〜15:30",
        body: "プロジェクター・HDMIケーブル使用予定。お茶出し手配済。",
        acknowledged: true,
      },
      {
        id: "g3",
        kind: "掲示板",
        dept: "全社共通",
        title: "社内Wi-Fiルーター交換に伴う夜間メンテナンスのお知らせ",
        author: "情シス 高橋",
        priority: "通常",
        facilityId: "",
        dateText: "2026-12-11 21:00〜22:00",
        body: "上記時間帯は本社オフィスのWi-Fiが10分ほど切断されます。リモートワークへの影響はありません。",
        acknowledged: true,
      },
      {
        id: "g4",
        kind: "設備予約",
        dept: "営業部",
        title: "横浜・川崎エリア 取引先定期訪問（2社）",
        author: "営業 田中",
        priority: "通常",
        facilityId: "f3",
        dateText: "2026-12-09 09:30〜17:00",
        body: "ETCカード①も併せて持ち出し。帰社前に給油予定。",
        acknowledged: false,
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(INITIAL_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.items) || !Array.isArray(parsed.facilities)) {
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
    const fDept = document.getElementById("filter-dept")
    const prevDept = fDept.value
    fDept.innerHTML =
      `<option value="">すべての部署</option>` +
      state.depts.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join("")
    fDept.value = prevDept

    document.getElementById("f-dept").innerHTML = state.depts
      .map((d) => `<option value="${esc(d)}">${esc(d)}</option>`)
      .join("")

    document.getElementById("f-facility").innerHTML =
      `<option value="">指定なし</option>` +
      state.facilities.map((f) => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join("")
  }

  function renderKPIs() {
    document.getElementById("kpi-total").textContent = `${state.items.length}件`
    document.getElementById("kpi-unread").textContent =
      `${state.items.filter((i) => !i.acknowledged).length}件`
    document.getElementById("kpi-facility").textContent =
      `${state.items.filter((i) => i.kind === "設備予約").length}件`
    document.getElementById("kpi-assets").textContent = `${state.facilities.length}件`
    document.getElementById("storage-meta").textContent = `最終更新：${state.updatedAt}`
  }

  function renderItems() {
    const q = document.getElementById("filter-q").value.trim().toLowerCase()
    const kind = document.getElementById("filter-kind").value
    const dept = document.getElementById("filter-dept").value
    const ack = document.getElementById("filter-ack").value

    const filtered = state.items.filter((item) => {
      if (kind && item.kind !== kind) return false
      if (dept && item.dept !== dept) return false
      if (ack === "未確認" && item.acknowledged) return false
      if (ack === "確認済" && !item.acknowledged) return false
      if (q) {
        const fac = state.facilities.find((f) => f.id === item.facilityId)
        const hay =
          `${item.title} ${item.author} ${item.body} ${item.dept} ${fac ? fac.name : ""}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    document.getElementById("list-count").textContent =
      `表示中：${filtered.length}件 ／ 全${state.items.length}件`

    const list = document.getElementById("portal-list")
    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state"><p>条件に一致するポータル投稿がありません。</p></div>`
      return
    }

    list.innerHTML = filtered
      .map((item) => {
        const fac = state.facilities.find((f) => f.id === item.facilityId)
        return `
          <article class="record-card">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-badges">
                  <span class="badge badge-kind-${esc(item.kind)}">${esc(item.kind)}</span>
                  ${item.priority === "重要" ? `<span class="badge badge-important">重要</span>` : ""}
                </div>
                <h3 class="record-title">${esc(item.title)}</h3>
              </div>
              <button type="button" class="ack-btn ${item.acknowledged ? "is-done" : ""}" data-toggle-ack="${esc(item.id)}">
                ${item.acknowledged ? "✓ 確認済" : "○ 未確認（タップで確認）"}
              </button>
            </div>
            <div class="record-meta">
              <div><span class="meta-label">発信部署</span><span class="meta-val">${esc(item.dept)}</span></div>
              <div><span class="meta-label">発信・予約者</span><span class="meta-val">${esc(item.author)}</span></div>
              <div><span class="meta-label">日時・期限</span><span class="meta-val">${esc(item.dateText || "-")}</span></div>
              <div><span class="meta-label">対象設備</span><span class="meta-val">${esc(fac ? fac.name : "-")}</span></div>
            </div>
            ${item.body ? `<p class="record-memo">${esc(item.body)}</p>` : ""}
            <div class="record-actions">
              <span class="meta-label">ID: ${esc(item.id)}</span>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit="${esc(item.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(item.id)}">削除</button>
              </div>
            </div>
          </article>
        `
      })
      .join("")

    list.querySelectorAll("[data-toggle-ack]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = state.items.find((x) => x.id === btn.dataset.toggleAck)
        if (target) {
          target.acknowledged = !target.acknowledged
          saveState()
          renderAll()
          showToast(target.acknowledged ? "確認済に切り替えました" : "未確認に戻しました")
        }
      })
    })

    list.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEdit(btn.dataset.edit))
    })

    list.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("この投稿・予約を削除しますか？")) return
        state.items = state.items.filter((x) => x.id !== btn.dataset.delete)
        saveState()
        renderAll()
        showToast("削除しました")
      })
    })
  }

  function renderMasters() {
    const facList = document.getElementById("facility-master-list")
    facList.innerHTML = state.facilities
      .map(
        (f) => `
      <div class="master-item">
        <div>
          <div class="master-name">${esc(f.name)}</div>
          <div class="master-desc">${esc(f.note || "備考なし")}</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-fac="${esc(f.id)}">削除</button>
      </div>
    `,
      )
      .join("")

    facList.querySelectorAll("[data-del-fac]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.facilities.length <= 1) {
          showToast("設備は最低1件残してください")
          return
        }
        state.facilities = state.facilities.filter((f) => f.id !== btn.dataset.delFac)
        saveState()
        renderAll()
        showToast("設備マスタを削除しました")
      })
    })

    const deptList = document.getElementById("dept-master-list")
    deptList.innerHTML = state.depts
      .map(
        (d, idx) => `
      <div class="master-item">
        <div class="master-name">${esc(d)}</div>
        <button type="button" class="btn btn-danger btn-sm" data-del-dept="${idx}">削除</button>
      </div>
    `,
      )
      .join("")

    deptList.querySelectorAll("[data-del-dept]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.depts.length <= 1) {
          showToast("部署は最低1件残してください")
          return
        }
        const idx = Number(btn.dataset.delDept)
        state.depts.splice(idx, 1)
        saveState()
        renderAll()
        showToast("部署を削除しました")
      })
    })
  }

  function startEdit(id) {
    const item = state.items.find((x) => x.id === id)
    if (!item) return
    document.getElementById("edit-id").value = item.id
    document.getElementById("f-kind").value = item.kind
    document.getElementById("f-dept").value = item.dept
    document.getElementById("f-title").value = item.title
    document.getElementById("f-author").value = item.author
    document.getElementById("f-priority").value = item.priority
    document.getElementById("f-facility").value = item.facilityId
    document.getElementById("f-date").value = item.dateText
    document.getElementById("f-body").value = item.body
    document.getElementById("form-heading").textContent = "投稿・予約の編集"
    switchTab("form")
  }

  function resetForm() {
    document.getElementById("portal-form").reset()
    document.getElementById("edit-id").value = ""
    document.getElementById("form-heading").textContent = "新規の掲示・回覧・設備予約を登録"
  }

  function renderAll() {
    populateSelects()
    renderKPIs()
    renderItems()
    renderMasters()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  ;["filter-q", "filter-kind", "filter-dept", "filter-ack"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderAll)
    document.getElementById(id).addEventListener("change", renderAll)
  })

  document.getElementById("reset-filter-btn").addEventListener("click", () => {
    document.getElementById("filter-q").value = ""
    document.getElementById("filter-kind").value = ""
    document.getElementById("filter-dept").value = ""
    document.getElementById("filter-ack").value = ""
    renderAll()
  })

  document.getElementById("portal-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const existing = state.items.find((x) => x.id === editId)
    const payload = {
      id: editId || `g${Date.now().toString(36)}`,
      kind: document.getElementById("f-kind").value,
      dept: document.getElementById("f-dept").value,
      title: document.getElementById("f-title").value.trim(),
      author: document.getElementById("f-author").value.trim(),
      priority: document.getElementById("f-priority").value,
      facilityId: document.getElementById("f-facility").value,
      dateText: document.getElementById("f-date").value.trim(),
      body: document.getElementById("f-body").value.trim(),
      acknowledged: existing ? existing.acknowledged : false,
    }
    if (editId) {
      state.items = state.items.map((x) => (x.id === editId ? payload : x))
      showToast("ポータル項目を更新しました")
    } else {
      state.items.unshift(payload)
      showToast("ポータルへ登録しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("portal")
  })

  document.getElementById("form-cancel-btn").addEventListener("click", resetForm)

  document.getElementById("facility-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("m-fac-name").value.trim()
    if (!name) return
    state.facilities.push({
      id: `f${Date.now().toString(36)}`,
      name,
      note: document.getElementById("m-fac-note").value.trim(),
    })
    e.target.reset()
    saveState()
    renderAll()
    showToast(`設備「${name}」を追加しました`)
  })

  document.getElementById("dept-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("m-dept-name").value.trim()
    if (!name) return
    if (!state.depts.includes(name)) state.depts.push(name)
    e.target.reset()
    saveState()
    renderAll()
    showToast(`部署「${name}」を追加しました`)
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const headers = [
      "ID",
      "種別",
      "部署",
      "件名",
      "発信・予約者",
      "重要度",
      "対象設備",
      "日時・期限",
      "確認状態",
      "本文",
    ]
    const rows = state.items.map((item) => {
      const fac = state.facilities.find((f) => f.id === item.facilityId)
      return [
        item.id,
        item.kind,
        item.dept,
        item.title,
        item.author,
        item.priority,
        fac ? fac.name : "",
        item.dateText,
        item.acknowledged ? "確認済" : "未確認",
        item.body,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "garoon-daitai-portal.csv"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "garoon-daitai-backup.json"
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
        if (!Array.isArray(parsed.items) || !Array.isArray(parsed.facilities)) {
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
