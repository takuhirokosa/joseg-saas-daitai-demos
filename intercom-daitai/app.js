;(() => {
  const STORAGE_KEY = "joseg_intercom_daitai_v1"

  const DEFAULT_DATA = {
    inquiries: [
      {
        id: "INQ-1001",
        company: "株式会社あおぞら工務店",
        customer: "高橋 美咲",
        email: "takahashi@aozora-koumuten.example",
        channel: "Webチャット",
        category: "操作・設定",
        priority: "高",
        status: "未対応",
        assignee: "佐藤",
        receivedAt: "2026-12-03T09:15",
        subject: "ログイン時の2段階認証メールが届きません",
        body: "今朝から管理画面へログインしようとしていますが、認証コードのメールが迷惑メールフォルダにも届いていません。至急確認をお願いしたいです。",
        reply:
          "FAQ『2段階認証メールが届かない場合』を確認し、送信元ドメイン許可と再送手順を案内予定。",
      },
      {
        id: "INQ-1002",
        company: "みなと歯科クリニック",
        customer: "鈴木 健一",
        email: "suzuki@minato-dental.example",
        channel: "メール",
        category: "請求・プラン",
        priority: "中",
        status: "対応中",
        assignee: "田中",
        receivedAt: "2026-12-02T16:40",
        subject: "今月分からインボイス番号付きの請求書宛名を変更したい",
        body: "医療法人化に伴い、次回発行分から請求書の宛名を『医療法人社団みなと会』へ変更希望です。",
        reply: "変更手続きフォームURLを送付済み。先方の記入完了待ち。",
      },
      {
        id: "INQ-1003",
        company: "有限会社やまびこ物流",
        customer: "伊藤 誠",
        email: "ito@yamabiko-logi.example",
        channel: "問い合わせフォーム",
        category: "導入相談",
        priority: "中",
        status: "顧客返信待ち",
        assignee: "佐藤",
        receivedAt: "2026-12-01T14:20",
        subject: "スタッフ5名での利用時の月額と初期設定サポートについて",
        body: "現在メール対応が属人化しており、5名で使える最小構成とデータ移行の目安を知りたいです。",
        reply: "概算見積と30分オンライン相談の候補日を3枠提示済み。",
      },
      {
        id: "INQ-1004",
        company: "合同会社ひだまり製作所",
        customer: "中村 彩",
        email: "nakamura@hidamari-craft.example",
        channel: "電話メモ",
        category: "不具合・障害",
        priority: "低",
        status: "解決済",
        assignee: "山本",
        receivedAt: "2026-11-30T11:05",
        subject: "CSV出力したファイルがExcelで文字化けする",
        body: "先ほど出力した顧客一覧CSVをExcelで開くと日本語が文字化けしてしまいました。",
        reply: "UTF-8 BOM付き出力へ切り替え済み。正常表示を確認いただきクローズ。",
      },
    ],
    faqs: [
      {
        id: "FAQ-01",
        category: "操作・設定",
        tags: "ログイン, 認証, メール",
        question: "2段階認証メールが届かない場合の対処法",
        answer:
          "迷惑メールフォルダをご確認のうえ、送信元ドメイン（@support.example.com）を受信許可リストへ追加し、5分後に再送ボタンをお試しください。改善しない場合はご登録アドレスをお知らせください。",
      },
      {
        id: "FAQ-02",
        category: "請求・プラン",
        tags: "請求書, 宛名, インボイス",
        question: "請求書の宛名変更・インボイス登録番号の確認方法",
        answer:
          "管理画面の『契約・請求情報』より毎月25日までに宛名を変更いただくと、翌月発行分から反映されます。適格請求書発行事業者番号は請求書右上へ自動記載されます。",
      },
      {
        id: "FAQ-03",
        category: "不具合・障害",
        tags: "CSV, Excel, 文字化け",
        question: "CSVファイルをExcelで開くと文字化けする場合",
        answer:
          "本アプリのCSVはExcel対応（UTF-8 BOM付き）で出力されます。古いExcel等で文字化けする場合は、Excelの『データ』タブ→『テキストまたはCSVから』を選択して文字コードUTF-8を指定してください。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.inquiries) && Array.isArray(parsed.faqs)) return parsed
    } catch {}
    return structuredClone(DEFAULT_DATA)
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    updateStorageCount()
  }

  function updateStorageCount() {
    const el = document.getElementById("storage-count")
    if (el) el.textContent = `問い合わせ ${state.inquiries.length}件 ／ FAQ ${state.faqs.length}件`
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

  function populateAssignees() {
    const names = [...new Set(state.inquiries.map((i) => i.assignee).filter(Boolean))]
    const sel = document.getElementById("filter-assignee")
    const cur = sel.value
    sel.innerHTML =
      `<option value="">すべて</option>` +
      names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join("")
    sel.value = cur
    const dl = document.getElementById("assignee-datalist")
    dl.innerHTML = names.map((n) => `<option value="${esc(n)}"></option>`).join("")
  }

  function statusBadgeClass(status) {
    if (status === "未対応") return "badge-open"
    if (status === "解決済") return "badge-closed"
    return "badge-progress"
  }

  function renderInbox() {
    const kw = document.getElementById("filter-keyword").value.trim().toLowerCase()
    const st = document.getElementById("filter-status").value
    const ch = document.getElementById("filter-channel").value
    const as = document.getElementById("filter-assignee").value

    document.getElementById("kpi-total").textContent = state.inquiries.length
    document.getElementById("kpi-open").textContent = state.inquiries.filter(
      (i) => i.status === "未対応",
    ).length
    document.getElementById("kpi-progress").textContent = state.inquiries.filter(
      (i) => i.status === "対応中" || i.status === "顧客返信待ち",
    ).length
    document.getElementById("kpi-closed").textContent = state.inquiries.filter(
      (i) => i.status === "解決済",
    ).length

    const filtered = state.inquiries.filter((i) => {
      if (st && i.status !== st) return false
      if (ch && i.channel !== ch) return false
      if (as && i.assignee !== as) return false
      if (kw) {
        const hay = `${i.company} ${i.customer} ${i.subject} ${i.body} ${i.reply}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    document.getElementById("list-result-count").textContent =
      `${filtered.length}件表示（全${state.inquiries.length}件）`

    const container = document.getElementById("inbox-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する問い合わせがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map(
        (i) => `
      <article class="record-card">
        <div class="record-top">
          <div class="badge-row">
            <span class="badge ${statusBadgeClass(i.status)}">${esc(i.status)}</span>
            <span class="badge badge-channel">${esc(i.channel)}</span>
            <span class="badge">${esc(i.category)}</span>
            ${i.priority === "高" ? `<span class="badge badge-high">優先度：高</span>` : `<span class="badge">優先度：${esc(i.priority)}</span>`}
          </div>
          <span class="record-sub">${esc(i.id)} ／ ${esc((i.receivedAt || "").replace("T", " "))}</span>
        </div>
        <h3 class="record-title">${esc(i.subject)}</h3>
        <div class="record-sub">
          <span>🏢 ${esc(i.company)}</span>
          <span>👤 ${esc(i.customer)}</span>
          <span>🧑‍💻 担当：${esc(i.assignee || "未割当")}</span>
        </div>
        <p class="record-body">${esc(i.body)}</p>
        ${i.reply ? `<p class="record-reply"><strong>対応メモ：</strong>${esc(i.reply)}</p>` : ""}
        <div class="record-actions">
          <button type="button" class="btn btn-sm" data-action="edit" data-id="${esc(i.id)}">✏️ 編集</button>
          ${
            i.status !== "解決済"
              ? `<button type="button" class="btn btn-sm btn-primary" data-action="close" data-id="${esc(i.id)}">✅ 解決済にする</button>`
              : `<button type="button" class="btn btn-sm" data-action="reopen" data-id="${esc(i.id)}">↩️ 未対応に戻す</button>`
          }
          <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${esc(i.id)}">🗑 削除</button>
        </div>
      </article>`,
      )
      .join("")
  }

  function renderFaqs() {
    const kw = document.getElementById("faq-search").value.trim().toLowerCase()
    const list = state.faqs.filter((f) => {
      if (!kw) return true
      return `${f.category} ${f.tags} ${f.question} ${f.answer}`.toLowerCase().includes(kw)
    })
    const container = document.getElementById("faq-list")
    if (list.length === 0) {
      container.innerHTML = `<div class="empty-state">該当するFAQがありません。</div>`
      return
    }
    container.innerHTML = list
      .map(
        (f) => `
      <article class="record-card">
        <div class="record-top">
          <div class="badge-row">
            <span class="badge badge-channel">${esc(f.category)}</span>
            ${f.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
              .map((t) => `<span class="badge">#${esc(t)}</span>`)
              .join("")}
          </div>
          <span class="record-sub">${esc(f.id)}</span>
        </div>
        <h3 class="record-title">Q. ${esc(f.question)}</h3>
        <p class="record-body">${esc(f.answer)}</p>
        <div class="record-actions">
          <button type="button" class="btn btn-sm btn-primary" data-faq-action="copy" data-id="${esc(f.id)}">📋 回答をコピー</button>
          <button type="button" class="btn btn-sm" data-faq-action="edit" data-id="${esc(f.id)}">✏️ 編集</button>
          <button type="button" class="btn btn-sm btn-danger" data-faq-action="delete" data-id="${esc(f.id)}">🗑 削除</button>
        </div>
      </article>`,
      )
      .join("")
  }

  function resetInquiryForm() {
    document.getElementById("inquiry-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("form-heading").textContent = "新規問い合わせの登録"
    document.getElementById("form-cancel-edit-btn").classList.add("hidden")
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    document.getElementById("f-received").value = now.toISOString().slice(0, 16)
  }

  function startEditInquiry(id) {
    const item = state.inquiries.find((i) => i.id === id)
    if (!item) return
    document.getElementById("f-id").value = item.id
    document.getElementById("f-company").value = item.company
    document.getElementById("f-customer").value = item.customer
    document.getElementById("f-email").value = item.email || ""
    document.getElementById("f-channel").value = item.channel
    document.getElementById("f-category").value = item.category
    document.getElementById("f-priority").value = item.priority
    document.getElementById("f-status").value = item.status
    document.getElementById("f-assignee").value = item.assignee || ""
    document.getElementById("f-received").value = item.receivedAt || ""
    document.getElementById("f-subject").value = item.subject
    document.getElementById("f-body").value = item.body
    document.getElementById("f-reply").value = item.reply || ""
    document.getElementById("form-heading").textContent = `問い合わせの編集（${item.id}）`
    document.getElementById("form-cancel-edit-btn").classList.remove("hidden")
    switchTab("form")
  }

  function exportCsv() {
    const header = [
      "ID",
      "会社名",
      "顧客名",
      "メール",
      "チャネル",
      "カテゴリ",
      "優先度",
      "ステータス",
      "担当者",
      "受付日時",
      "件名",
      "内容",
      "対応メモ",
    ]
    const rows = state.inquiries.map((i) => [
      i.id,
      i.company,
      i.customer,
      i.email,
      i.channel,
      i.category,
      i.priority,
      i.status,
      i.assignee,
      i.receivedAt,
      i.subject,
      i.body,
      i.reply,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n")
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
      "intercom-daitai.csv",
    )
    showToast("CSVを出力しました")
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  // Event bindings
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetInquiryForm()
    switchTab("form")
  })
  ;["filter-keyword", "filter-status", "filter-channel", "filter-assignee"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderInbox)
    document.getElementById(id).addEventListener("change", renderInbox)
  })
  document.getElementById("clear-filter-btn").addEventListener("click", () => {
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-channel").value = ""
    document.getElementById("filter-assignee").value = ""
    renderInbox()
  })

  document.getElementById("inbox-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]")
    if (!btn) return
    const { action, id } = btn.dataset
    if (action === "edit") return startEditInquiry(id)
    const item = state.inquiries.find((i) => i.id === id)
    if (!item) return
    if (action === "close") {
      item.status = "解決済"
      saveState()
      renderInbox()
      showToast(`${id} を解決済にしました`)
    } else if (action === "reopen") {
      item.status = "未対応"
      saveState()
      renderInbox()
      showToast(`${id} を未対応に戻しました`)
    } else if (action === "delete") {
      if (!confirm(`問い合わせ ${id} を削除しますか？`)) return
      state.inquiries = state.inquiries.filter((i) => i.id !== id)
      saveState()
      populateAssignees()
      renderInbox()
      showToast(`${id} を削除しました`)
    }
  })

  document.getElementById("inquiry-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const record = {
      id: id || `INQ-${Date.now().toString().slice(-4)}`,
      company: document.getElementById("f-company").value.trim(),
      customer: document.getElementById("f-customer").value.trim(),
      email: document.getElementById("f-email").value.trim(),
      channel: document.getElementById("f-channel").value,
      category: document.getElementById("f-category").value,
      priority: document.getElementById("f-priority").value,
      status: document.getElementById("f-status").value,
      assignee: document.getElementById("f-assignee").value.trim(),
      receivedAt: document.getElementById("f-received").value,
      subject: document.getElementById("f-subject").value.trim(),
      body: document.getElementById("f-body").value.trim(),
      reply: document.getElementById("f-reply").value.trim(),
    }
    if (id) {
      const idx = state.inquiries.findIndex((i) => i.id === id)
      if (idx >= 0) state.inquiries[idx] = record
      showToast(`${id} を更新しました`)
    } else {
      state.inquiries.unshift(record)
      showToast(`${record.id} を登録しました`)
    }
    saveState()
    populateAssignees()
    renderInbox()
    resetInquiryForm()
    switchTab("list")
  })

  document.getElementById("form-reset-btn").addEventListener("click", resetInquiryForm)
  document.getElementById("form-cancel-edit-btn").addEventListener("click", () => {
    resetInquiryForm()
    switchTab("list")
  })

  document.getElementById("faq-search").addEventListener("input", renderFaqs)
  document.getElementById("faq-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("faq-id").value
    const faq = {
      id: id || `FAQ-${String(state.faqs.length + 1).padStart(2, "0")}`,
      category: document.getElementById("faq-category").value,
      tags: document.getElementById("faq-tags").value.trim(),
      question: document.getElementById("faq-question").value.trim(),
      answer: document.getElementById("faq-answer").value.trim(),
    }
    if (id) {
      const idx = state.faqs.findIndex((f) => f.id === id)
      if (idx >= 0) state.faqs[idx] = faq
      showToast("FAQを更新しました")
    } else {
      state.faqs.unshift(faq)
      showToast("FAQを追加しました")
    }
    document.getElementById("faq-form").reset()
    document.getElementById("faq-id").value = ""
    document.getElementById("faq-form-heading").textContent = "FAQ・返信定型文を追加"
    document.getElementById("faq-cancel-btn").classList.add("hidden")
    saveState()
    renderFaqs()
  })

  document.getElementById("faq-cancel-btn").addEventListener("click", () => {
    document.getElementById("faq-form").reset()
    document.getElementById("faq-id").value = ""
    document.getElementById("faq-form-heading").textContent = "FAQ・返信定型文を追加"
    document.getElementById("faq-cancel-btn").classList.add("hidden")
  })

  document.getElementById("faq-list").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-faq-action]")
    if (!btn) return
    const { faqAction, id } = btn.dataset
    const faq = state.faqs.find((f) => f.id === id)
    if (!faq) return
    if (faqAction === "copy") {
      try {
        await navigator.clipboard.writeText(faq.answer)
      } catch {}
      showToast("回答テンプレートをコピーしました")
    } else if (faqAction === "edit") {
      document.getElementById("faq-id").value = faq.id
      document.getElementById("faq-category").value = faq.category
      document.getElementById("faq-tags").value = faq.tags
      document.getElementById("faq-question").value = faq.question
      document.getElementById("faq-answer").value = faq.answer
      document.getElementById("faq-form-heading").textContent = `FAQの編集（${faq.id}）`
      document.getElementById("faq-cancel-btn").classList.remove("hidden")
      window.scrollTo({ top: 0, behavior: "smooth" })
    } else if (faqAction === "delete") {
      if (!confirm(`FAQ「${faq.question}」を削除しますか？`)) return
      state.faqs = state.faqs.filter((f) => f.id !== id)
      saveState()
      renderFaqs()
      showToast("FAQを削除しました")
    }
  })

  document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadBlob(
      new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
      "intercom-daitai-backup.json",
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
        if (!Array.isArray(parsed.inquiries) || !Array.isArray(parsed.faqs)) {
          throw new Error("invalid")
        }
        state = parsed
        saveState()
        populateAssignees()
        renderInbox()
        renderFaqs()
        showToast("バックアップから復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません。")
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  })
  document.getElementById("btn-reset-sample").addEventListener("click", () => {
    if (!confirm("初期サンプルデータに戻しますか？現在の変更は上書きされます。")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    populateAssignees()
    renderInbox()
    renderFaqs()
    showToast("サンプルデータへ初期化しました")
  })

  // Init
  resetInquiryForm()
  populateAssignees()
  updateStorageCount()
  renderInbox()
  renderFaqs()
})()
