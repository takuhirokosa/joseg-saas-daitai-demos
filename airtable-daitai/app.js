;(() => {
  const STORAGE_KEY = "joseg_airtable_daitai_v1"

  const INITIAL_DATA = {
    updatedAt: "2026-12-03 10:00",
    clients: [
      { id: "c1", name: "株式会社あおば製作所", industry: "製造業", contact: "高橋部長" },
      { id: "c2", name: "みらい歯科クリニック", industry: "医療・歯科", contact: "鈴木院長" },
      { id: "c3", name: "合同会社ヤマト流通", industry: "物流・倉庫", contact: "伊藤様" },
    ],
    tags: [
      { id: "t1", name: "Web制作", color: "#0f766e" },
      { id: "t2", name: "業務自動化", color: "#0369a1" },
      { id: "t3", name: "保守・改善", color: "#7c3aed" },
    ],
    records: [
      {
        id: "r1",
        title: "受発注台帳のクラウド移行＆CSV出力対応",
        clientId: "c1",
        status: "進行中",
        priority: "高",
        owner: "佐藤 健太",
        amount: 680000,
        due: "2026-12-18",
        tagId: "t2",
        memo: "Excelマクロの置き換え要件を確定済。来週テスト環境を共有予定。",
      },
      {
        id: "r2",
        title: "初診Web問診フォーム＆リマインド改善",
        clientId: "c2",
        status: "納品待ち",
        priority: "中",
        owner: "中村 美咲",
        amount: 320000,
        due: "2026-12-12",
        tagId: "t1",
        memo: "スマホ375px表示の最終確認待ち。検収後に本番切替。",
      },
      {
        id: "r3",
        title: "配送ドライバー日報のスマホ入力ボード構築",
        clientId: "c3",
        status: "商談中",
        priority: "高",
        owner: "佐藤 健太",
        amount: 550000,
        due: "2027-01-15",
        tagId: "t2",
        memo: "デモ画面を提示済。役員決裁後に正式発注見込み。",
      },
      {
        id: "r4",
        title: "月次メンテナンス＆問い合わせ窓口運用",
        clientId: "c1",
        status: "完了",
        priority: "低",
        owner: "山本 拓海",
        amount: 120000,
        due: "2026-11-30",
        tagId: "t3",
        memo: "11月分の定期点検・バックアップ確認完了。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(INITIAL_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.records) || !Array.isArray(parsed.clients)) {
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

  function formatYen(num) {
    return `¥${Number(num || 0).toLocaleString("ja-JP")}`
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
    const filterClient = document.getElementById("filter-client")
    const formClient = document.getElementById("f-client")
    const formTag = document.getElementById("f-tag")
    const prevFilter = filterClient.value

    filterClient.innerHTML =
      `<option value="">すべての取引先</option>` +
      state.clients.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")
    filterClient.value = prevFilter

    formClient.innerHTML = state.clients
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}（${esc(c.industry)}）</option>`)
      .join("")

    formTag.innerHTML = state.tags
      .map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`)
      .join("")
  }

  function renderKPIs() {
    const total = state.records.length
    const active = state.records.filter(
      (r) => r.status === "進行中" || r.status === "納品待ち",
    ).length
    const amount = state.records.reduce((s, r) => s + Number(r.amount || 0), 0)
    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-active").textContent = `${active}件`
    document.getElementById("kpi-amount").textContent = formatYen(amount)
    document.getElementById("kpi-clients").textContent = `${state.clients.length}社`
    document.getElementById("storage-meta").textContent = `最終更新：${state.updatedAt}`
  }

  function renderRelationStrip() {
    const strip = document.getElementById("relation-strip")
    const activeClient = document.getElementById("filter-client").value
    strip.innerHTML = state.clients
      .map((c) => {
        const linked = state.records.filter((r) => r.clientId === c.id)
        const sum = linked.reduce((s, r) => s + Number(r.amount || 0), 0)
        return `
          <button type="button" class="relation-card ${activeClient === c.id ? "active" : ""}" data-client-filter="${esc(c.id)}">
            <div class="relation-top">
              <span class="relation-name">${esc(c.name)}</span>
              <span class="relation-badge">${linked.length}件</span>
            </div>
            <div class="relation-meta">${esc(c.industry)} ／ 窓口：${esc(c.contact || "未設定")} ／ 合計 ${formatYen(sum)}</div>
          </button>
        `
      })
      .join("")

    strip.querySelectorAll("[data-client-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const select = document.getElementById("filter-client")
        select.value = select.value === btn.dataset.clientFilter ? "" : btn.dataset.clientFilter
        renderAll()
      })
    })
  }

  function renderRecords() {
    const q = document.getElementById("filter-q").value.trim().toLowerCase()
    const clientFilter = document.getElementById("filter-client").value
    const statusFilter = document.getElementById("filter-status").value
    const priorityFilter = document.getElementById("filter-priority").value

    const filtered = state.records.filter((r) => {
      if (clientFilter && r.clientId !== clientFilter) return false
      if (statusFilter && r.status !== statusFilter) return false
      if (priorityFilter && r.priority !== priorityFilter) return false
      if (q) {
        const client = state.clients.find((c) => c.id === r.clientId)
        const hay = `${r.title} ${r.owner} ${r.memo} ${client ? client.name : ""}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    document.getElementById("list-count").textContent =
      `表示中：${filtered.length}件 ／ 全${state.records.length}件`

    const container = document.getElementById("record-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>条件に一致するレコードがありません。</p></div>`
      return
    }

    container.innerHTML = filtered
      .map((r) => {
        const client = state.clients.find((c) => c.id === r.clientId)
        const tag = state.tags.find((t) => t.id === r.tagId)
        return `
          <article class="record-card">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-badges">
                  <span class="badge badge-relation">🏢 ${esc(client ? client.name : "未紐付け")}</span>
                  <span class="badge badge-priority-${esc(r.priority)}">優先度：${esc(r.priority)}</span>
                  ${tag ? `<span class="badge badge-tag" style="background:${esc(tag.color)}">${esc(tag.name)}</span>` : ""}
                </div>
                <h3 class="record-title">${esc(r.title)}</h3>
              </div>
              <select class="quick-status-select" data-quick-status="${esc(r.id)}" aria-label="ステータス変更">
                ${["商談中", "進行中", "納品待ち", "完了"]
                  .map(
                    (st) =>
                      `<option value="${st}" ${r.status === st ? "selected" : ""}>${st}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="record-meta">
              <div class="meta-item"><span class="meta-label">主担当</span><span class="meta-val">${esc(r.owner || "未設定")}</span></div>
              <div class="meta-item"><span class="meta-label">案件金額</span><span class="meta-val">${formatYen(r.amount)}</span></div>
              <div class="meta-item"><span class="meta-label">納期・期限</span><span class="meta-val">${esc(r.due || "未設定")}</span></div>
              <div class="meta-item"><span class="meta-label">先方窓口</span><span class="meta-val">${esc(client ? client.contact : "-")}</span></div>
            </div>
            ${r.memo ? `<p class="record-memo">${esc(r.memo)}</p>` : ""}
            <div class="record-actions">
              <span class="meta-label">ID: ${esc(r.id)}</span>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit="${esc(r.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(r.id)}">削除</button>
              </div>
            </div>
          </article>
        `
      })
      .join("")

    container.querySelectorAll("[data-quick-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const rec = state.records.find((x) => x.id === sel.dataset.quickStatus)
        if (rec) {
          rec.status = sel.value
          saveState()
          renderAll()
          showToast(`「${rec.title}」を「${rec.status}」に更新しました`)
        }
      })
    })

    container.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEdit(btn.dataset.edit))
    })

    container.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = state.records.find((x) => x.id === btn.dataset.delete)
        if (!rec || !confirm(`「${rec.title}」を削除しますか？`)) return
        state.records = state.records.filter((x) => x.id !== rec.id)
        saveState()
        renderAll()
        showToast("レコードを削除しました")
      })
    })
  }

  function renderMasters() {
    const clientList = document.getElementById("client-master-list")
    clientList.innerHTML = state.clients
      .map(
        (c) => `
      <div class="master-item">
        <div class="master-info">
          <div>
            <div class="master-name">${esc(c.name)}</div>
            <div class="master-desc">${esc(c.industry || "業種未設定")} ／ 窓口：${esc(c.contact || "未設定")}</div>
          </div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-client="${esc(c.id)}">削除</button>
      </div>
    `,
      )
      .join("")

    clientList.querySelectorAll("[data-del-client]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.clients.length <= 1) {
          showToast("取引先は最低1件残してください")
          return
        }
        state.clients = state.clients.filter((c) => c.id !== btn.dataset.delClient)
        saveState()
        renderAll()
        showToast("取引先マスタを削除しました")
      })
    })

    const tagList = document.getElementById("tag-master-list")
    tagList.innerHTML = state.tags
      .map(
        (t) => `
      <div class="master-item">
        <div class="master-info">
          <span class="master-swatch" style="background:${esc(t.color)}"></span>
          <span class="master-name">${esc(t.name)}</span>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-tag="${esc(t.id)}">削除</button>
      </div>
    `,
      )
      .join("")

    tagList.querySelectorAll("[data-del-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.tags.length <= 1) {
          showToast("タグは最低1件残してください")
          return
        }
        state.tags = state.tags.filter((t) => t.id !== btn.dataset.delTag)
        saveState()
        renderAll()
        showToast("タグを削除しました")
      })
    })
  }

  function startEdit(id) {
    const rec = state.records.find((r) => r.id === id)
    if (!rec) return
    document.getElementById("edit-id").value = rec.id
    document.getElementById("f-title").value = rec.title
    document.getElementById("f-client").value = rec.clientId
    document.getElementById("f-status").value = rec.status
    document.getElementById("f-priority").value = rec.priority
    document.getElementById("f-owner").value = rec.owner
    document.getElementById("f-amount").value = rec.amount
    document.getElementById("f-due").value = rec.due
    document.getElementById("f-tag").value = rec.tagId
    document.getElementById("f-memo").value = rec.memo
    document.getElementById("form-heading").textContent = "レコードの編集"
    switchTab("form")
  }

  function resetForm() {
    document.getElementById("record-form").reset()
    document.getElementById("edit-id").value = ""
    document.getElementById("form-heading").textContent = "新規レコードの登録"
  }

  function renderAll() {
    populateSelects()
    renderKPIs()
    renderRelationStrip()
    renderRecords()
    renderMasters()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  ;["filter-q", "filter-client", "filter-status", "filter-priority"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderAll)
    document.getElementById(id).addEventListener("change", renderAll)
  })

  document.getElementById("reset-filter-btn").addEventListener("click", () => {
    document.getElementById("filter-q").value = ""
    document.getElementById("filter-client").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-priority").value = ""
    renderAll()
  })

  document.getElementById("record-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const payload = {
      id: editId || `r${Date.now().toString(36)}`,
      title: document.getElementById("f-title").value.trim(),
      clientId: document.getElementById("f-client").value,
      status: document.getElementById("f-status").value,
      priority: document.getElementById("f-priority").value,
      owner: document.getElementById("f-owner").value.trim(),
      amount: Number(document.getElementById("f-amount").value || 0),
      due: document.getElementById("f-due").value,
      tagId: document.getElementById("f-tag").value,
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (editId) {
      state.records = state.records.map((r) => (r.id === editId ? payload : r))
      showToast("レコードを更新しました")
    } else {
      state.records.unshift(payload)
      showToast("新規レコードを登録しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("table")
  })

  document.getElementById("form-cancel-btn").addEventListener("click", resetForm)

  document.getElementById("client-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("m-client-name").value.trim()
    if (!name) return
    state.clients.push({
      id: `c${Date.now().toString(36)}`,
      name,
      industry: document.getElementById("m-client-industry").value.trim(),
      contact: document.getElementById("m-client-contact").value.trim(),
    })
    e.target.reset()
    saveState()
    renderAll()
    showToast(`取引先「${name}」を追加しました`)
  })

  document.getElementById("tag-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("m-tag-name").value.trim()
    if (!name) return
    state.tags.push({
      id: `t${Date.now().toString(36)}`,
      name,
      color: document.getElementById("m-tag-color").value,
    })
    e.target.reset()
    saveState()
    renderAll()
    showToast(`タグ「${name}」を追加しました`)
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const headers = [
      "ID",
      "案件名",
      "取引先",
      "ステータス",
      "優先度",
      "主担当",
      "金額",
      "納期",
      "タグ",
      "メモ",
    ]
    const rows = state.records.map((r) => {
      const c = state.clients.find((x) => x.id === r.clientId)
      const t = state.tags.find((x) => x.id === r.tagId)
      return [
        r.id,
        r.title,
        c ? c.name : "",
        r.status,
        r.priority,
        r.owner,
        r.amount,
        r.due,
        t ? t.name : "",
        r.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "airtable-daitai-records.csv"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "airtable-daitai-backup.json"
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
        if (!Array.isArray(parsed.records) || !Array.isArray(parsed.clients)) {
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
