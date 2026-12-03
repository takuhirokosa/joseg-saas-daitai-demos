const STORAGE_KEY = "joseg_makeleaps_daitai_v1"

const SAMPLE_DATA = {
  company: {
    name: "合同会社オートDXラボ",
    invoiceRegNo: "T1234567890123",
    bankInfo: "三菱UFJ銀行 渋谷支店 普通 1234567 合同会社オートDXラボ",
  },
  clients: [
    { id: "c1", name: "株式会社あおぞら工務店", term: "月末締め・翌月末払い" },
    { id: "c2", name: "みどり歯科クリニック", term: "20日締め・翌月15日払い" },
    { id: "c3", name: "合同会社ネクスト物流", term: "月末締め・翌々月10日払い" },
    { id: "c4", name: "株式会社サンライズ食品", term: "月末締め・翌月末払い" },
    { id: "c5", name: "さくら税理士法人", term: "月末締め・翌月末払い" },
  ],
  docs: [
    {
      id: "d1",
      docNo: "INV-2026-101",
      client: "株式会社あおぞら工務店",
      subject: "現場工程管理アプリ初期構築費",
      owner: "田中 健太",
      issueDate: "2026-10-25",
      dueDate: "2026-11-30",
      sendMethod: "メールPDF",
      subtotal: 420000,
      taxRate: 10,
      status: "請求送付済",
      memo: "先方経理へPDF送付済。入金確認待ち（期限超過アラート対象）",
    },
    {
      id: "d2",
      docNo: "INV-2026-102",
      client: "みどり歯科クリニック",
      subject: "予約リマインド自動化 月次保守（11月分）",
      owner: "佐藤 美咲",
      issueDate: "2026-11-20",
      dueDate: "2026-12-15",
      sendMethod: "Web共有URL",
      subtotal: 55000,
      taxRate: 10,
      status: "請求送付済",
      memo: "毎月定額保守分。12/15振込予定",
    },
    {
      id: "d3",
      docNo: "INV-2026-103",
      client: "合同会社ネクスト物流",
      subject: "配車・点呼台帳アプリ改修（第2フェーズ）",
      owner: "田中 健太",
      issueDate: "2026-11-28",
      dueDate: "2026-12-31",
      sendMethod: "メールPDF",
      subtotal: 280000,
      taxRate: 10,
      status: "請求送付済",
      memo: "検収書受領済。インボイス番号記載確認済",
    },
    {
      id: "d4",
      docNo: "INV-2026-098",
      client: "株式会社サンライズ食品",
      subject: "受発注CSV変換ツール構築",
      owner: "鈴木 一郎",
      issueDate: "2026-10-31",
      dueDate: "2026-11-30",
      sendMethod: "メールPDF",
      subtotal: 320000,
      taxRate: 10,
      status: "入金済",
      memo: "11/28 満額入金確認済（三菱UFJ普通）",
    },
    {
      id: "d5",
      docNo: "INV-2026-099",
      client: "さくら税理士法人",
      subject: "顧問先ヒアリングフォーム導入支援",
      owner: "佐藤 美咲",
      issueDate: "2026-10-28",
      dueDate: "2026-11-30",
      sendMethod: "郵送",
      subtotal: 180000,
      taxRate: 10,
      status: "入金済",
      memo: "11/25 入金確認済",
    },
    {
      id: "d6",
      docNo: "EST-2026-204",
      client: "株式会社あおぞら工務店",
      subject: "協力業者ポータル追加開発（見積）",
      owner: "田中 健太",
      issueDate: "2026-12-01",
      dueDate: "2026-12-20",
      sendMethod: "メールPDF",
      subtotal: 360000,
      taxRate: 10,
      status: "見積送付済",
      memo: "12/10の定例会議で稟議回答予定",
    },
    {
      id: "d7",
      docNo: "EST-2026-205",
      client: "株式会社サンライズ食品",
      subject: "在庫棚卸スマホアプリ作成（見積）",
      owner: "鈴木 一郎",
      issueDate: "2026-12-02",
      dueDate: "2026-12-25",
      sendMethod: "Web共有URL",
      subtotal: 240000,
      taxRate: 10,
      status: "見積作成",
      memo: "要件最終確認中。今週中に送付予定",
    },
  ],
}

let state = loadState()

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return structuredClone(SAMPLE_DATA)
}

function saveState(msg) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  const pill = document.getElementById("saveStatus")
  if (pill)
    pill.textContent = `保存済 (${new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })})`
  if (msg) showToast(msg)
}

function showToast(msg) {
  const el = document.getElementById("toast")
  el.textContent = msg
  el.classList.add("show")
  setTimeout(() => el.classList.remove("show"), 2400)
}

function calcTotal(subtotal, taxRate) {
  const s = Number(subtotal) || 0
  const r = Number(taxRate) || 0
  return Math.round(s * (1 + r / 100))
}

function yen(n) {
  return `¥${Number(n || 0).toLocaleString("ja-JP")}`
}

function isOverdue(doc) {
  if (doc.status !== "請求送付済") return false
  const today = new Date().toISOString().slice(0, 10)
  return doc.dueDate && doc.dueDate < today
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const active = b.dataset.tab === tabId
    b.classList.toggle("active", active)
    b.setAttribute("aria-selected", active ? "true" : "false")
  })
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === tabId)
  })
}

function renderAll() {
  renderMonthOptions()
  renderClientSelect()
  renderKpis()
  renderList()
  renderCompanyAndClients()
}

function renderMonthOptions() {
  const sel = document.getElementById("monthFilter")
  const prev = sel.value
  const months = [
    ...new Set(state.docs.map((d) => (d.issueDate || "").slice(0, 7)).filter(Boolean)),
  ]
    .sort()
    .reverse()
  sel.innerHTML =
    `<option value="ALL">すべて</option>` +
    months.map((m) => `<option value="${m}">${m}</option>`).join("")
  if (months.includes(prev)) sel.value = prev
}

function renderClientSelect() {
  const sel = document.getElementById("clientSelect")
  const prev = sel.value
  sel.innerHTML = state.clients
    .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`)
    .join("")
  if (prev && state.clients.some((c) => c.name === prev)) sel.value = prev
}

function renderKpis() {
  let estAmt = 0,
    estCnt = 0
  let billAmt = 0,
    billCnt = 0
  let paidAmt = 0,
    paidCnt = 0
  let overCnt = 0,
    overAmt = 0

  for (const d of state.docs) {
    const t = calcTotal(d.subtotal, d.taxRate)
    if (d.status === "見積作成" || d.status === "見積送付済") {
      estAmt += t
      estCnt++
    } else if (d.status === "請求送付済") {
      billAmt += t
      billCnt++
      if (isOverdue(d)) {
        overCnt++
        overAmt += t
      }
    } else if (d.status === "入金済") {
      paidAmt += t
      paidCnt++
    }
  }

  document.getElementById("kpiEstimate").textContent = yen(estAmt)
  document.getElementById("kpiEstimateCount").textContent = `${estCnt}件`
  document.getElementById("kpiBilled").textContent = yen(billAmt)
  document.getElementById("kpiBilledCount").textContent = `${billCnt}件`
  document.getElementById("kpiPaid").textContent = yen(paidAmt)
  document.getElementById("kpiPaidCount").textContent = `${paidCnt}件`
  document.getElementById("kpiOverdue").textContent = `${overCnt}件`
  document.getElementById("kpiOverdueAmount").textContent = yen(overAmt)
}

function renderList() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase()
  const st = document.getElementById("statusFilter").value
  const mo = document.getElementById("monthFilter").value

  const filtered = state.docs.filter((d) => {
    if (st !== "ALL" && d.status !== st) return false
    if (mo !== "ALL" && !(d.issueDate || "").startsWith(mo)) return false
    if (q) {
      const hay = `${d.docNo} ${d.client} ${d.subject} ${d.owner} ${d.memo}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const container = document.getElementById("docList")
  if (filtered.length === 0) {
    container.innerHTML = `<p class="muted-text">条件に一致する書類がありません。</p>`
    return
  }

  container.innerHTML = filtered
    .map((d) => {
      const total = calcTotal(d.subtotal, d.taxRate)
      const over = isOverdue(d)
      const nextBtn =
        d.status === "見積送付済"
          ? `<button type="button" class="btn btn-primary btn-sm" data-advance="${d.id}" data-next="請求送付済">請求へ変換</button>`
          : d.status === "請求送付済"
            ? `<button type="button" class="btn btn-primary btn-sm" data-advance="${d.id}" data-next="入金済">入金済にする</button>`
            : ""
      return `
        <article class="doc-item ${over ? "overdue" : ""}">
          <div class="doc-top">
            <div class="doc-meta-left">
              <span class="doc-no">${escapeHtml(d.docNo)}</span>
              <span class="status-badge status-${escapeHtml(d.status)}">${escapeHtml(d.status)}</span>
              ${over ? `<span class="overdue-badge">期限超過</span>` : ""}
            </div>
            <div class="doc-amount">${yen(total)} <span style="font-size:0.75rem;font-weight:500;color:var(--text-muted);">(税込)</span></div>
          </div>
          <h3 class="doc-title">${escapeHtml(d.client)}｜${escapeHtml(d.subject)}</h3>
          <div class="doc-sub">
            <span>担当：${escapeHtml(d.owner)}</span>
            <span>発行日：${escapeHtml(d.issueDate)}</span>
            <span>支払期限：${escapeHtml(d.dueDate)}</span>
            <span>送付：${escapeHtml(d.sendMethod)}</span>
          </div>
          ${d.memo ? `<div style="font-size:0.8rem;color:var(--text-muted);">メモ：${escapeHtml(d.memo)}</div>` : ""}
          <div class="doc-actions">
            ${nextBtn}
            <button type="button" class="btn btn-outline btn-sm" data-edit="${d.id}">編集</button>
            <button type="button" class="btn btn-ghost btn-sm" data-del="${d.id}">削除</button>
          </div>
        </article>
      `
    })
    .join("")
}

function renderCompanyAndClients() {
  document.getElementById("companyName").value = state.company.name || ""
  document.getElementById("invoiceRegNo").value = state.company.invoiceRegNo || ""
  document.getElementById("bankInfo").value = state.company.bankInfo || ""

  const list = document.getElementById("clientList")
  list.innerHTML = state.clients
    .map(
      (c) => `
      <div class="master-item">
        <div>
          <strong>${escapeHtml(c.name)}</strong>
          <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(c.term)}</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-del-client="${c.id}">削除</button>
      </div>
    `,
    )
    .join("")
}

function updateComputedTotal() {
  const sub = document.getElementById("subtotal").value
  const tax = document.getElementById("taxRate").value
  document.getElementById("computedTotal").textContent = yen(calcTotal(sub, tax))
}

function resetDocForm() {
  document.getElementById("docForm").reset()
  document.getElementById("editId").value = ""
  document.getElementById("formHeading").textContent = "見積・請求書の新規登録"
  document.getElementById("cancelEditBtn").classList.add("hidden")
  document.getElementById("docNo").value = `INV-2026-${String(state.docs.length + 105)}`
  const today = new Date().toISOString().slice(0, 10)
  document.getElementById("issueDate").value = today
  document.getElementById("dueDate").value = today
  updateComputedTotal()
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

// Event Listeners
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab))
})

document.getElementById("quickNewBtn").addEventListener("click", () => {
  resetDocForm()
  switchTab("tab2")
})

document.getElementById("searchInput").addEventListener("input", renderList)
document.getElementById("statusFilter").addEventListener("change", renderList)
document.getElementById("monthFilter").addEventListener("change", renderList)

document.getElementById("subtotal").addEventListener("input", updateComputedTotal)
document.getElementById("taxRate").addEventListener("change", updateComputedTotal)

document.getElementById("docList").addEventListener("click", (e) => {
  const adv = e.target.closest("[data-advance]")
  if (adv) {
    const doc = state.docs.find((d) => d.id === adv.dataset.advance)
    if (doc) {
      doc.status = adv.dataset.next
      if (doc.status === "請求送付済" && doc.docNo.startsWith("EST-")) {
        doc.docNo = doc.docNo.replace(/^EST-/, "INV-")
      }
      saveState(`ステータスを「${doc.status}」へ更新しました`)
      renderAll()
    }
    return
  }
  const ed = e.target.closest("[data-edit]")
  if (ed) {
    const doc = state.docs.find((d) => d.id === ed.dataset.edit)
    if (doc) {
      document.getElementById("editId").value = doc.id
      document.getElementById("docNo").value = doc.docNo
      document.getElementById("docStatus").value = doc.status
      document.getElementById("clientSelect").value = doc.client
      document.getElementById("docOwner").value = doc.owner
      document.getElementById("docSubject").value = doc.subject
      document.getElementById("issueDate").value = doc.issueDate
      document.getElementById("dueDate").value = doc.dueDate
      document.getElementById("sendMethod").value = doc.sendMethod
      document.getElementById("subtotal").value = doc.subtotal
      document.getElementById("taxRate").value = String(doc.taxRate)
      document.getElementById("docMemo").value = doc.memo || ""
      document.getElementById("formHeading").textContent = `書類を編集：${doc.docNo}`
      document.getElementById("cancelEditBtn").classList.remove("hidden")
      updateComputedTotal()
      switchTab("tab2")
    }
    return
  }
  const del = e.target.closest("[data-del]")
  if (del) {
    state.docs = state.docs.filter((d) => d.id !== del.dataset.del)
    saveState("書類を削除しました")
    renderAll()
  }
})

document.getElementById("docForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = document.getElementById("editId").value || `d_${Date.now()}`
  const payload = {
    id,
    docNo: document.getElementById("docNo").value.trim(),
    status: document.getElementById("docStatus").value,
    client: document.getElementById("clientSelect").value,
    owner: document.getElementById("docOwner").value.trim(),
    subject: document.getElementById("docSubject").value.trim(),
    issueDate: document.getElementById("issueDate").value,
    dueDate: document.getElementById("dueDate").value,
    sendMethod: document.getElementById("sendMethod").value,
    subtotal: Number(document.getElementById("subtotal").value) || 0,
    taxRate: Number(document.getElementById("taxRate").value) || 0,
    memo: document.getElementById("docMemo").value.trim(),
  }
  const idx = state.docs.findIndex((d) => d.id === id)
  if (idx >= 0) {
    state.docs[idx] = payload
    saveState("書類を更新しました")
  } else {
    state.docs.unshift(payload)
    saveState("新しい書類を登録しました")
  }
  resetDocForm()
  renderAll()
  switchTab("tab1")
})

document.getElementById("resetFormBtn").addEventListener("click", resetDocForm)
document.getElementById("cancelEditBtn").addEventListener("click", () => {
  resetDocForm()
  switchTab("tab1")
})

document.getElementById("companyForm").addEventListener("submit", (e) => {
  e.preventDefault()
  state.company = {
    name: document.getElementById("companyName").value.trim(),
    invoiceRegNo: document.getElementById("invoiceRegNo").value.trim(),
    bankInfo: document.getElementById("bankInfo").value.trim(),
  }
  saveState("自社インボイス設定を保存しました")
})

document.getElementById("clientForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const name = document.getElementById("newClientName").value.trim()
  const term = document.getElementById("newClientTerm").value.trim()
  if (!name) return
  state.clients.push({ id: `c_${Date.now()}`, name, term })
  document.getElementById("clientForm").reset()
  saveState("取引先を追加しました")
  renderAll()
})

document.getElementById("clientList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-client]")
  if (!btn) return
  state.clients = state.clients.filter((c) => c.id !== btn.dataset.delClient)
  saveState("取引先を削除しました")
  renderAll()
})

document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const header = [
    "書類番号",
    "ステータス",
    "取引先",
    "件名",
    "担当",
    "発行日",
    "支払期限",
    "税抜金額",
    "税率",
    "税込合計",
    "送付方法",
    "メモ",
  ]
  const rows = state.docs.map((d) => [
    d.docNo,
    d.status,
    d.client,
    d.subject,
    d.owner,
    d.issueDate,
    d.dueDate,
    d.subtotal,
    `${d.taxRate}%`,
    calcTotal(d.subtotal, d.taxRate),
    d.sendMethod,
    d.memo,
  ])
  const csv = [header, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n")
  downloadBlob(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    "makeleaps-daitai-ledger.csv",
  )
  showToast("CSVをダウンロードしました")
})

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  downloadBlob(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    "makeleaps-daitai-backup.json",
  )
  showToast("JSONバックアップを書き出しました")
})

document.getElementById("importJsonInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const parsed = JSON.parse(await file.text())
    if (Array.isArray(parsed.docs)) {
      state = parsed
      saveState("JSONからデータを復元しました")
      renderAll()
    }
  } catch {
    showToast("JSONファイルの読み込みに失敗しました")
  }
  e.target.value = ""
})

document.getElementById("resetSampleBtn").addEventListener("click", () => {
  state = structuredClone(SAMPLE_DATA)
  saveState("初期サンプルデータへリセットしました")
  renderAll()
})

function downloadBlob(blob, filename) {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

resetDocForm()
renderAll()
