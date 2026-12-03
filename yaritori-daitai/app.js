;(() => {
  const STORAGE_KEY = "joseg_yaritori_daitai_v1"

  const DEFAULT_DATA = {
    mailboxes: [
      { address: "info@sample-corp.jp", label: "総合窓口" },
      { address: "support@sample-corp.jp", label: "サポート窓口" },
      { address: "sales@sample-corp.jp", label: "営業・見積窓口" },
    ],
    mails: [
      {
        id: "ML-501",
        mailbox: "sales@sample-corp.jp",
        receivedAt: "2026-12-03T10:05",
        company: "株式会社つばさ企画",
        sender: "松田 優子",
        status: "返信作成中",
        assignee: "鈴木",
        lockedBy: "鈴木",
        subject: "【お見積り依頼】年末キャンペーン用パンフレット3,000部について",
        body: "12月18日納品でA4三つ折り3,000部のお見積りと入稿締切日をご教示いただけますでしょうか。",
        memo: "鈴木が印刷工場へ納期確認中。二重返信防止のためロック済み。13時までに回答予定。",
      },
      {
        id: "ML-502",
        mailbox: "info@sample-corp.jp",
        receivedAt: "2026-12-03T08:50",
        company: "合同会社かもめ設計",
        sender: "井上 拓也",
        status: "未対応",
        assignee: "",
        lockedBy: "",
        subject: "来週火曜のオンライン打ち合わせ日程変更のお願い",
        body: "急な現場立会いが入ったため、12月8日14時を12月9日11時または15時へ変更可能でしょうか。",
        memo: "",
      },
      {
        id: "ML-503",
        mailbox: "support@sample-corp.jp",
        receivedAt: "2026-12-02T17:20",
        company: "株式会社ふたば製作所",
        sender: "加藤 智子",
        status: "上長承認待ち",
        assignee: "吉田",
        lockedBy: "吉田",
        subject: "契約プラン変更（ライト→スタンダード）の切替タイミングについて",
        body: "来月1日から上位プランへ切り替えたい場合、いつまでに申請すればよろしいでしょうか。",
        memo: "日割り差額の案内文を作成済み。部長承認後に送信予定。",
      },
      {
        id: "ML-504",
        mailbox: "info@sample-corp.jp",
        receivedAt: "2026-12-01T15:10",
        company: "有限会社やまもと商店",
        sender: "山本 隆",
        status: "返信済",
        assignee: "鈴木",
        lockedBy: "",
        subject: "11月分請求書PDFの再送依頼",
        body: "経理担当者へ転送するため、11月分の請求書PDFを再送していただけますか。",
        memo: "12月1日15:40に再送完了。受領確認メールも受領済み。",
      },
    ],
    templates: [
      {
        id: "TPL-01",
        title: "一次受付・確認中のご案内",
        body: "お問い合わせありがとうございます。担当部署にて内容を確認のうえ、本日17時までに改めてご連絡いたします。",
      },
      {
        id: "TPL-02",
        title: "見積書送付の定型文",
        body: "ご依頼いただきましたお見積書をPDFにて添付いたします。ご不明点や仕様調整のご希望がございましたらお気軽にお申し付けください。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.mails) && Array.isArray(parsed.mailboxes)) return parsed
    } catch {}
    return structuredClone(DEFAULT_DATA)
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    document.getElementById("storage-count").textContent =
      `メール ${state.mails.length}件 ／ 共有アドレス ${state.mailboxes.length}件`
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

  function populateSelects() {
    const mbFilter = document.getElementById("filter-mailbox")
    const curMb = mbFilter.value
    mbFilter.innerHTML =
      `<option value="">すべて</option>` +
      state.mailboxes
        .map(
          (m) => `<option value="${esc(m.address)}">${esc(m.address)}（${esc(m.label)}）</option>`,
        )
        .join("")
    mbFilter.value = curMb

    const mbForm = document.getElementById("f-mailbox")
    const curFormMb = mbForm.value
    mbForm.innerHTML = state.mailboxes
      .map((m) => `<option value="${esc(m.address)}">${esc(m.address)}（${esc(m.label)}）</option>`)
      .join("")
    if (curFormMb) mbForm.value = curFormMb

    const names = [...new Set(state.mails.map((m) => m.assignee).filter(Boolean))]
    const asFilter = document.getElementById("filter-assignee")
    const curAs = asFilter.value
    asFilter.innerHTML =
      `<option value="">すべて</option>` +
      names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join("")
    asFilter.value = curAs
    document.getElementById("assignee-datalist").innerHTML = names
      .map((n) => `<option value="${esc(n)}"></option>`)
      .join("")
  }

  function renderMails() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const mb = document.getElementById("filter-mailbox").value
    const st = document.getElementById("filter-status").value
    const as = document.getElementById("filter-assignee").value

    document.getElementById("kpi-total").textContent = state.mails.length
    document.getElementById("kpi-open").textContent = state.mails.filter(
      (m) => m.status === "未対応",
    ).length
    document.getElementById("kpi-locked").textContent = state.mails.filter((m) =>
      Boolean(m.lockedBy),
    ).length
    document.getElementById("kpi-done").textContent = state.mails.filter(
      (m) => m.status === "返信済",
    ).length

    const filtered = state.mails.filter((m) => {
      if (mb && m.mailbox !== mb) return false
      if (st && m.status !== st) return false
      if (as && m.assignee !== as) return false
      if (kw) {
        const hay =
          `${m.id} ${m.company} ${m.sender} ${m.subject} ${m.body} ${m.memo}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    document.getElementById("list-result-count").textContent =
      `${filtered.length}件表示（全${state.mails.length}件）`

    const container = document.getElementById("mail-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致するメールがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((m) => {
        const stClass =
          m.status === "返信済"
            ? "badge-success"
            : m.status === "未対応"
              ? "badge-danger"
              : "badge-warning"
        return `
      <article class="record-card ${m.lockedBy ? "is-locked" : ""}">
        <div class="record-top">
          <div class="badge-row">
            <span class="badge ${stClass}">${esc(m.status)}</span>
            <span class="badge badge-info">${esc(m.mailbox)}</span>
            ${m.lockedBy ? `<span class="badge badge-warning">🔒 ${esc(m.lockedBy)} が返信作成中（二重返信防止）</span>` : ""}
          </div>
          <span class="record-sub">${esc(m.id)} ／ ${esc((m.receivedAt || "").replace("T", " "))}</span>
        </div>
        <h3 class="record-title">${esc(m.subject)}</h3>
        <div class="record-sub">
          <span>🏢 ${esc(m.company)}</span>
          <span>👤 ${esc(m.sender)}</span>
          <span>🧑‍💻 担当：${esc(m.assignee || "未割当")}</span>
        </div>
        <p class="record-body">${esc(m.body)}</p>
        ${m.memo ? `<p class="record-memo"><strong>社内メモ・返信下書き：</strong>${esc(m.memo)}</p>` : ""}
        <div class="record-actions">
          ${
            m.lockedBy
              ? `<button type="button" class="btn btn-sm btn-warning" data-action="unlock" data-id="${esc(m.id)}">🔓 ロック解除</button>`
              : `<button type="button" class="btn btn-sm btn-warning" data-action="lock" data-id="${esc(m.id)}">🔒 返信ロック開始</button>`
          }
          <button type="button" class="btn btn-sm" data-action="edit" data-id="${esc(m.id)}">✏️ 編集</button>
          ${
            m.status !== "返信済"
              ? `<button type="button" class="btn btn-sm btn-primary" data-action="done" data-id="${esc(m.id)}">✅ 返信済にする</button>`
              : `<button type="button" class="btn btn-sm" data-action="reopen" data-id="${esc(m.id)}">↩️ 未対応に戻す</button>`
          }
          <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${esc(m.id)}">🗑 削除</button>
        </div>
      </article>`
      })
      .join("")
  }

  function renderMaster() {
    document.getElementById("mailbox-list").innerHTML = state.mailboxes
      .map(
        (m, idx) => `
      <span class="badge badge-info">
        ${esc(m.address)}（${esc(m.label)}）
        <button type="button" style="border:none;background:none;cursor:pointer;font-weight:700;color:inherit;padding:0;" data-del-mb="${idx}" aria-label="削除">×</button>
      </span>`,
      )
      .join("")

    document.getElementById("tpl-list").innerHTML = (state.templates || [])
      .map(
        (t) => `
      <article class="record-card">
        <h3 class="record-title">${esc(t.title)}</h3>
        <p class="record-body">${esc(t.body)}</p>
        <div class="record-actions">
          <button type="button" class="btn btn-sm btn-primary" data-tpl-copy="${esc(t.id)}">📋 定型文をコピー</button>
          <button type="button" class="btn btn-sm btn-danger" data-tpl-del="${esc(t.id)}">🗑 削除</button>
        </div>
      </article>`,
      )
      .join("")
  }

  function resetMailForm() {
    document.getElementById("mail-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("form-heading").textContent = "受信メールの登録"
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
    resetMailForm()
    switchTab("form")
  })
  ;["filter-keyword", "filter-mailbox", "filter-status", "filter-assignee"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderMails)
    document.getElementById(id).addEventListener("change", renderMails)
  })
  document.getElementById("clear-filter-btn").addEventListener("click", () => {
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-mailbox").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-assignee").value = ""
    renderMails()
  })

  document.getElementById("mail-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]")
    if (!btn) return
    const { action, id } = btn.dataset
    const item = state.mails.find((m) => m.id === id)
    if (!item) return
    if (action === "lock") {
      const who = item.assignee || "担当者"
      item.lockedBy = who
      if (item.status === "未対応") item.status = "返信作成中"
      saveState()
      renderMails()
      showToast(`${id} を ${who} でロックしました`)
    } else if (action === "unlock") {
      item.lockedBy = ""
      saveState()
      renderMails()
      showToast(`${id} のロックを解除しました`)
    } else if (action === "edit") {
      document.getElementById("f-id").value = item.id
      document.getElementById("f-mailbox").value = item.mailbox
      document.getElementById("f-received").value = item.receivedAt || ""
      document.getElementById("f-company").value = item.company
      document.getElementById("f-sender").value = item.sender
      document.getElementById("f-status").value = item.status
      document.getElementById("f-assignee").value = item.assignee || ""
      document.getElementById("f-locked-by").value = item.lockedBy || ""
      document.getElementById("f-subject").value = item.subject
      document.getElementById("f-body").value = item.body
      document.getElementById("f-memo").value = item.memo || ""
      document.getElementById("form-heading").textContent = `メールの編集（${item.id}）`
      document.getElementById("form-cancel-edit-btn").classList.remove("hidden")
      switchTab("form")
    } else if (action === "done") {
      item.status = "返信済"
      item.lockedBy = ""
      saveState()
      renderMails()
      showToast(`${id} を返信済にしました`)
    } else if (action === "reopen") {
      item.status = "未対応"
      saveState()
      renderMails()
      showToast(`${id} を未対応に戻しました`)
    } else if (action === "delete") {
      if (!confirm(`メール ${id} を削除しますか？`)) return
      state.mails = state.mails.filter((m) => m.id !== id)
      saveState()
      populateSelects()
      renderMails()
      showToast(`${id} を削除しました`)
    }
  })

  document.getElementById("mail-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const rec = {
      id: id || `ML-${Date.now().toString().slice(-3)}`,
      mailbox: document.getElementById("f-mailbox").value,
      receivedAt: document.getElementById("f-received").value,
      company: document.getElementById("f-company").value.trim(),
      sender: document.getElementById("f-sender").value.trim(),
      status: document.getElementById("f-status").value,
      assignee: document.getElementById("f-assignee").value.trim(),
      lockedBy: document.getElementById("f-locked-by").value.trim(),
      subject: document.getElementById("f-subject").value.trim(),
      body: document.getElementById("f-body").value.trim(),
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      const idx = state.mails.findIndex((m) => m.id === id)
      if (idx >= 0) state.mails[idx] = rec
      showToast(`${id} を更新しました`)
    } else {
      state.mails.unshift(rec)
      showToast(`${rec.id} を登録しました`)
    }
    saveState()
    populateSelects()
    renderMails()
    resetMailForm()
    switchTab("list")
  })

  document.getElementById("form-reset-btn").addEventListener("click", resetMailForm)
  document.getElementById("form-cancel-edit-btn").addEventListener("click", () => {
    resetMailForm()
    switchTab("list")
  })

  document.getElementById("mailbox-form").addEventListener("submit", (e) => {
    e.preventDefault()
    state.mailboxes.push({
      address: document.getElementById("mb-address").value.trim(),
      label: document.getElementById("mb-label").value.trim(),
    })
    e.target.reset()
    saveState()
    populateSelects()
    renderMaster()
    showToast("共有アドレスを追加しました")
  })

  document.getElementById("mailbox-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-mb]")
    if (!btn) return
    if (state.mailboxes.length <= 1) return alert("共有アドレスは最低1件必要です。")
    state.mailboxes.splice(Number(btn.dataset.delMb), 1)
    saveState()
    populateSelects()
    renderMaster()
    showToast("共有アドレスを削除しました")
  })

  document.getElementById("tpl-form").addEventListener("submit", (e) => {
    e.preventDefault()
    state.templates = state.templates || []
    state.templates.unshift({
      id: `TPL-${Date.now().toString().slice(-3)}`,
      title: document.getElementById("tpl-title").value.trim(),
      body: document.getElementById("tpl-body").value.trim(),
    })
    e.target.reset()
    saveState()
    renderMaster()
    showToast("定型文を追加しました")
  })

  document.getElementById("tpl-list").addEventListener("click", async (e) => {
    const copyBtn = e.target.closest("[data-tpl-copy]")
    if (copyBtn) {
      const tpl = state.templates.find((t) => t.id === copyBtn.dataset.tplCopy)
      if (tpl) {
        try {
          await navigator.clipboard.writeText(tpl.body)
        } catch {}
        showToast("定型文をコピーしました")
      }
      return
    }
    const delBtn = e.target.closest("[data-tpl-del]")
    if (delBtn) {
      state.templates = state.templates.filter((t) => t.id !== delBtn.dataset.tplDel)
      saveState()
      renderMaster()
      showToast("定型文を削除しました")
    }
  })

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const header = [
      "ID",
      "共有アドレス",
      "受信日時",
      "会社名",
      "差出人",
      "ステータス",
      "担当者",
      "ロック中",
      "件名",
      "本文",
      "社内メモ",
    ]
    const rows = state.mails.map((m) => [
      m.id,
      m.mailbox,
      m.receivedAt,
      m.company,
      m.sender,
      m.status,
      m.assignee,
      m.lockedBy,
      m.subject,
      m.body,
      m.memo,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      "yaritori-daitai.csv",
    )
    showToast("CSVを出力しました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadBlob(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
      "yaritori-daitai-backup.json",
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
        if (!Array.isArray(parsed.mails) || !Array.isArray(parsed.mailboxes)) throw new Error()
        state = parsed
        saveState()
        populateSelects()
        renderMails()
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
    populateSelects()
    renderMails()
    renderMaster()
    showToast("サンプルデータへ初期化しました")
  })

  populateSelects()
  resetMailForm()
  saveState()
  renderMails()
  renderMaster()
})()
