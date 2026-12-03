;(() => {
  const STORAGE_KEY = "joseg_maildealer_daitai_v1"

  const DEFAULT_DATA = {
    staff: [
      { name: "佐々木", role: "受注・配送対応" },
      { name: "田村", role: "返品・クレーム対応" },
      { name: "原田", role: "経理・領収書対応" },
    ],
    rules: [
      { id: "RL-01", keyword: "住所変更・納期・発送", label: "受注・納期", assignee: "佐々木" },
      { id: "RL-02", keyword: "破損・返品・交換", label: "返品・交換", assignee: "田村" },
      { id: "RL-03", keyword: "領収書・インボイス・請求", label: "請求・領収書", assignee: "原田" },
    ],
    items: [
      {
        id: "MD-801",
        orderNo: "ORD-2026-8841",
        receivedAt: "2026-12-03T09:40",
        company: "個人購入（EC本店）",
        customer: "岡田 健司",
        label: "受注・納期",
        assignee: "",
        status: "新着",
        subject: "注文番号ORD-2026-8841の配送先住所変更のお願い",
        body: "本日朝に注文しましたが、届け先を勤務先住所へ変更していただくことは可能でしょうか。出荷前であればお願いしたいです。",
        memo: "未割当。出荷締め切り（13:00）前に倉庫確認が必要。",
      },
      {
        id: "MD-802",
        orderNo: "ORD-2026-8790",
        receivedAt: "2026-12-03T08:15",
        company: "株式会社あさひ商店",
        customer: "森本 由紀",
        label: "返品・交換",
        assignee: "田村",
        status: "返信処理中",
        subject: "届いた商品1箱に外箱破損がありました",
        body: "昨日到着した3箱のうち1箱の角が大きく潰れていました。交換品の発送手順を教えてください。",
        memo: "代替品の在庫確保済み。返送用着払い伝票の手配案内を作成中。",
      },
      {
        id: "MD-803",
        orderNo: "ORD-2026-8712",
        receivedAt: "2026-12-02T16:30",
        company: "合同会社みのり堂",
        customer: "大西 誠",
        label: "請求・領収書",
        assignee: "原田",
        status: "上長確認待ち",
        subject: "法人名義での適格領収書（PDF）発行依頼",
        body: "決済完了分の領収書を『合同会社みのり堂』宛てでPDF発行していただけますか。",
        memo: "PDF作成完了。金額確認のダブルチェック待ち。",
      },
      {
        id: "MD-804",
        orderNo: "ORD-2026-8655",
        receivedAt: "2026-12-01T13:10",
        company: "個人購入（EC本店）",
        customer: "藤井 美穂",
        label: "一般問い合わせ",
        assignee: "佐々木",
        status: "対応完了",
        subject: "ギフトラッピングと熨斗（のし）の対応可否について",
        body: "お歳暮用の熨斗対応は可能でしょうか？追加料金があれば教えてください。",
        memo: "無料対応の旨と注文備考欄への記入方法を返信済み。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.items) && Array.isArray(parsed.staff)) return parsed
    } catch {}
    return structuredClone(DEFAULT_DATA)
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    document.getElementById("storage-count").textContent =
      `問い合わせ ${state.items.length}件 ／ 担当者 ${state.staff.length}名`
  }

  function showToast(msg) {
    const t = document.getElementById("toast")
    t.textContent = msg
    t.classList.remove("hidden")
    clearTimeout(showToast._timer)
    showToast._timer = setTimeout(() => t.classList.add("hidden"), 2400)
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

  function populateStaffSelects() {
    const opts =
      `<option value="">未割当</option>` +
      state.staff.map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join("")
    const filterSel = document.getElementById("filter-assignee")
    const curF = filterSel.value
    filterSel.innerHTML =
      `<option value="">すべて</option><option value="__UNASSIGNED__">未割当のみ</option>` +
      state.staff.map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join("")
    filterSel.value = curF

    const formSel = document.getElementById("f-assignee")
    const curForm = formSel.value
    formSel.innerHTML = opts
    formSel.value = curForm

    const rlSel = document.getElementById("rl-assignee")
    rlSel.innerHTML = state.staff
      .map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`)
      .join("")
  }

  function renderDeals() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const st = document.getElementById("filter-status").value
    const lb = document.getElementById("filter-label").value
    const as = document.getElementById("filter-assignee").value

    document.getElementById("kpi-total").textContent = state.items.length
    document.getElementById("kpi-new").textContent = state.items.filter(
      (i) => i.status === "新着" || !i.assignee,
    ).length
    document.getElementById("kpi-working").textContent = state.items.filter(
      (i) => i.status === "返信処理中" || i.status === "上長確認待ち",
    ).length
    document.getElementById("kpi-done").textContent = state.items.filter(
      (i) => i.status === "対応完了",
    ).length

    // Workload bar
    const unassignedCount = state.items.filter((i) => !i.assignee && i.status !== "対応完了").length
    const chips = [
      `<span class="badge ${unassignedCount > 0 ? "badge-danger" : ""}">未割当：${unassignedCount}件</span>`,
      ...state.staff.map((s) => {
        const cnt = state.items.filter(
          (i) => i.assignee === s.name && i.status !== "対応完了",
        ).length
        return `<span class="badge badge-info">${esc(s.name)}：${cnt}件</span>`
      }),
    ]
    document.getElementById("workload-bar").innerHTML = chips.join("")

    const filtered = state.items.filter((i) => {
      if (st && i.status !== st) return false
      if (lb && i.label !== lb) return false
      if (as === "__UNASSIGNED__" && i.assignee) return false
      if (as && as !== "__UNASSIGNED__" && i.assignee !== as) return false
      if (kw) {
        const hay =
          `${i.id} ${i.orderNo} ${i.company} ${i.customer} ${i.subject} ${i.body} ${i.memo}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    document.getElementById("list-result-count").textContent =
      `${filtered.length}件表示（全${state.items.length}件）`

    const container = document.getElementById("deal-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する問い合わせがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((i) => {
        const stClass =
          i.status === "対応完了"
            ? "badge-success"
            : i.status === "新着"
              ? "badge-danger"
              : "badge-warning"
        const staffOpts =
          `<option value="">未割当</option>` +
          state.staff
            .map(
              (s) =>
                `<option value="${esc(s.name)}" ${i.assignee === s.name ? "selected" : ""}>${esc(s.name)}</option>`,
            )
            .join("")
        return `
      <article class="record-card">
        <div class="record-top">
          <div class="badge-row">
            <span class="badge ${stClass}">${esc(i.status)}</span>
            <span class="badge badge-info">${esc(i.label)}</span>
            ${i.orderNo ? `<span class="badge">${esc(i.orderNo)}</span>` : ""}
            ${!i.assignee ? `<span class="badge badge-danger">⚠ 担当者未割当</span>` : ""}
          </div>
          <span class="record-sub">${esc(i.id)} ／ ${esc((i.receivedAt || "").replace("T", " "))}</span>
        </div>
        <h3 class="record-title">${esc(i.subject)}</h3>
        <div class="record-sub">
          <span>🏢 ${esc(i.company)}</span>
          <span>👤 ${esc(i.customer)}</span>
        </div>
        <p class="record-body">${esc(i.body)}</p>
        ${i.memo ? `<p class="record-memo"><strong>対応メモ：</strong>${esc(i.memo)}</p>` : ""}
        <div class="record-actions">
          <select class="inline-select" data-assign-id="${esc(i.id)}" aria-label="担当者割当">
            ${staffOpts}
          </select>
          <button type="button" class="btn btn-sm" data-action="edit" data-id="${esc(i.id)}">✏️ 編集</button>
          ${
            i.status !== "対応完了"
              ? `<button type="button" class="btn btn-sm btn-primary" data-action="done" data-id="${esc(i.id)}">✅ 対応完了</button>`
              : `<button type="button" class="btn btn-sm" data-action="reopen" data-id="${esc(i.id)}">↩️ 新着に戻す</button>`
          }
          <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${esc(i.id)}">🗑 削除</button>
        </div>
      </article>`
      })
      .join("")
  }

  function renderMaster() {
    document.getElementById("staff-list").innerHTML = state.staff
      .map(
        (s, idx) => `
      <span class="badge badge-info">
        ${esc(s.name)}${s.role ? `（${esc(s.role)}）` : ""}
        <button type="button" style="border:none;background:none;cursor:pointer;font-weight:700;color:inherit;padding:0;" data-del-staff="${idx}" aria-label="削除">×</button>
      </span>`,
      )
      .join("")

    document.getElementById("rule-list").innerHTML = (state.rules || [])
      .map(
        (r) => `
      <article class="record-card">
        <div class="record-top">
          <div class="badge-row">
            <span class="badge badge-info">ラベル：${esc(r.label)}</span>
            <span class="badge">推奨担当：${esc(r.assignee)}</span>
          </div>
          <span class="record-sub">${esc(r.id)}</span>
        </div>
        <p class="record-body">対象キーワード：${esc(r.keyword)}</p>
        <div class="record-actions">
          <button type="button" class="btn btn-sm btn-danger" data-del-rule="${esc(r.id)}">🗑 ルール削除</button>
        </div>
      </article>`,
      )
      .join("")
  }

  function resetDealForm() {
    document.getElementById("deal-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("form-heading").textContent = "新規問い合わせメールの登録"
    document.getElementById("form-cancel-edit-btn").classList.add("hidden")
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    document.getElementById("f-received").value = now.toISOString().slice(0, 16)
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetDealForm()
    switchTab("form")
  })
  ;["filter-keyword", "filter-status", "filter-label", "filter-assignee"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderDeals)
    document.getElementById(id).addEventListener("change", renderDeals)
  })
  document.getElementById("clear-filter-btn").addEventListener("click", () => {
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-label").value = ""
    document.getElementById("filter-assignee").value = ""
    renderDeals()
  })

  document.getElementById("deal-list").addEventListener("change", (e) => {
    const sel = e.target.closest("[data-assign-id]")
    if (!sel) return
    const item = state.items.find((i) => i.id === sel.dataset.assignId)
    if (!item) return
    item.assignee = sel.value
    if (item.assignee && item.status === "新着") item.status = "返信処理中"
    saveState()
    renderDeals()
    showToast(`${item.id} の担当を「${item.assignee || "未割当"}」に変更しました`)
  })

  document.getElementById("deal-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]")
    if (!btn) return
    const { action, id } = btn.dataset
    const item = state.items.find((i) => i.id === id)
    if (!item) return
    if (action === "edit") {
      document.getElementById("f-id").value = item.id
      document.getElementById("f-company").value = item.company
      document.getElementById("f-customer").value = item.customer
      document.getElementById("f-label").value = item.label
      document.getElementById("f-assignee").value = item.assignee || ""
      document.getElementById("f-status").value = item.status
      document.getElementById("f-order-no").value = item.orderNo || ""
      document.getElementById("f-received").value = item.receivedAt || ""
      document.getElementById("f-subject").value = item.subject
      document.getElementById("f-body").value = item.body
      document.getElementById("f-memo").value = item.memo || ""
      document.getElementById("form-heading").textContent = `問い合わせの編集（${item.id}）`
      document.getElementById("form-cancel-edit-btn").classList.remove("hidden")
      switchTab("form")
    } else if (action === "done") {
      item.status = "対応完了"
      saveState()
      renderDeals()
      showToast(`${id} を対応完了にしました`)
    } else if (action === "reopen") {
      item.status = "新着"
      saveState()
      renderDeals()
      showToast(`${id} を新着に戻しました`)
    } else if (action === "delete") {
      if (!confirm(`問い合わせ ${id} を削除しますか？`)) return
      state.items = state.items.filter((i) => i.id !== id)
      saveState()
      renderDeals()
      showToast(`${id} を削除しました`)
    }
  })

  document.getElementById("deal-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const rec = {
      id: id || `MD-${Date.now().toString().slice(-3)}`,
      company: document.getElementById("f-company").value.trim(),
      customer: document.getElementById("f-customer").value.trim(),
      label: document.getElementById("f-label").value,
      assignee: document.getElementById("f-assignee").value,
      status: document.getElementById("f-status").value,
      orderNo: document.getElementById("f-order-no").value.trim(),
      receivedAt: document.getElementById("f-received").value,
      subject: document.getElementById("f-subject").value.trim(),
      body: document.getElementById("f-body").value.trim(),
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      const idx = state.items.findIndex((i) => i.id === id)
      if (idx >= 0) state.items[idx] = rec
      showToast(`${id} を更新しました`)
    } else {
      state.items.unshift(rec)
      showToast(`${rec.id} を登録しました`)
    }
    saveState()
    renderDeals()
    resetDealForm()
    switchTab("list")
  })

  document.getElementById("form-reset-btn").addEventListener("click", resetDealForm)
  document.getElementById("form-cancel-edit-btn").addEventListener("click", () => {
    resetDealForm()
    switchTab("list")
  })

  document.getElementById("staff-form").addEventListener("submit", (e) => {
    e.preventDefault()
    state.staff.push({
      name: document.getElementById("st-name").value.trim(),
      role: document.getElementById("st-role").value.trim(),
    })
    e.target.reset()
    saveState()
    populateStaffSelects()
    renderDeals()
    renderMaster()
    showToast("担当者を追加しました")
  })

  document.getElementById("staff-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-staff]")
    if (!btn) return
    if (state.staff.length <= 1) return alert("担当者は最低1名必要です。")
    state.staff.splice(Number(btn.dataset.delStaff), 1)
    saveState()
    populateStaffSelects()
    renderDeals()
    renderMaster()
    showToast("担当者を削除しました")
  })

  document.getElementById("rule-form").addEventListener("submit", (e) => {
    e.preventDefault()
    state.rules = state.rules || []
    state.rules.push({
      id: `RL-${String(state.rules.length + 1).padStart(2, "0")}`,
      keyword: document.getElementById("rl-keyword").value.trim(),
      label: document.getElementById("rl-label").value,
      assignee: document.getElementById("rl-assignee").value,
    })
    e.target.reset()
    saveState()
    renderMaster()
    showToast("振分ルールを追加しました")
  })

  document.getElementById("rule-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-rule]")
    if (!btn) return
    state.rules = state.rules.filter((r) => r.id !== btn.dataset.delRule)
    saveState()
    renderMaster()
    showToast("振分ルールを削除しました")
  })

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const header = [
      "ID",
      "注文番号",
      "受信日時",
      "取引先",
      "顧客名",
      "ラベル",
      "担当者",
      "ステータス",
      "件名",
      "本文",
      "対応メモ",
    ]
    const rows = state.items.map((i) => [
      i.id,
      i.orderNo,
      i.receivedAt,
      i.company,
      i.customer,
      i.label,
      i.assignee,
      i.status,
      i.subject,
      i.body,
      i.memo,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      "maildealer-daitai.csv",
    )
    showToast("CSVを出力しました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadBlob(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
      "maildealer-daitai-backup.json",
    )
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("input-import-json").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed.items) || !Array.isArray(parsed.staff)) throw new Error()
        state = parsed
        saveState()
        populateStaffSelects()
        renderDeals()
        renderMaster()
        showToast("バックアップから復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません。")
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  })

  document.getElementById("btn-reset-sample").addEventListener("click", () => {
    if (!confirm("初期サンプルデータに戻しますか？")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    populateStaffSelects()
    renderDeals()
    renderMaster()
    showToast("サンプルデータへ初期化しました")
  })

  populateStaffSelects()
  resetDealForm()
  saveState()
  renderDeals()
  renderMaster()
})()
