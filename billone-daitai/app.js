const STORAGE_KEY = "joseg_billone_daitai_v1"

const SAMPLE_DATA = {
  approvers: [
    { id: "a1", name: "高田 誠一", role: "代表取締役" },
    { id: "a2", name: "高橋 由美", role: "経理・総務部長" },
    { id: "a3", name: "中村 健司", role: "開発リーダー" },
  ],
  departments: ["本社管理", "営業部", "開発・DX推進", "マーケティング"],
  bills: [
    {
      id: "b1",
      vendor: "株式会社クラウドデザイン",
      invoiceNo: "T1010401099881",
      subject: "コーポレートLP制作・レスポンシブ実装費",
      dept: "マーケティング",
      approver: "高田 誠一",
      receiveMethod: "メールPDF",
      receiveDate: "2026-11-28",
      payDate: "2026-12-31",
      amount: 242000,
      status: "承認待ち",
      memo: "Googleドライブ /2026-12_受領請求書/ 保管済。検収確認待ち",
    },
    {
      id: "b2",
      vendor: "さくら税理士法人",
      invoiceNo: "T2011005004412",
      subject: "税務顧問料（11月分）",
      dept: "本社管理",
      approver: "高橋 由美",
      receiveMethod: "メールPDF",
      receiveDate: "2026-11-25",
      payDate: "2026-12-25",
      amount: 55000,
      status: "承認済・支払待ち",
      memo: "毎月定額。12/25総合振込リストへ登録済",
    },
    {
      id: "b3",
      vendor: "デザイン工房 佐藤（個人）",
      invoiceNo: "",
      subject: "展示会チラシ・パンフレット印刷用データ作成",
      dept: "営業部",
      approver: "高田 誠一",
      receiveMethod: "メールPDF",
      receiveDate: "2026-12-01",
      payDate: "2026-12-31",
      amount: 66000,
      status: "承認待ち",
      memo: "免税事業者（インボイス番号なし）。80%経過措置区分で仕訳予定",
    },
    {
      id: "b4",
      vendor: "株式会社サーバーリンクス",
      invoiceNo: "T5010001122334",
      subject: "業務用クラウドサーバー利用料（11月分）",
      dept: "開発・DX推進",
      approver: "中村 健司",
      receiveMethod: "Webダウンロード",
      receiveDate: "2026-12-01",
      payDate: "2026-12-28",
      amount: 38500,
      status: "承認済・支払待ち",
      memo: "管理画面よりPDF取得・電帳法命名規則でリネーム済",
    },
    {
      id: "b5",
      vendor: "株式会社オフィスサプライ東京",
      invoiceNo: "T8010401055667",
      subject: "複合機保守・トナー代（10月分）",
      dept: "本社管理",
      approver: "高橋 由美",
      receiveMethod: "郵送（スキャン済）",
      receiveDate: "2026-11-05",
      payDate: "2026-11-30",
      amount: 19800,
      status: "支払完了",
      memo: "11/28 振込完了確認済",
    },
    {
      id: "b6",
      vendor: "合同会社ウェブ広告パートナーズ",
      invoiceNo: "T3011103077889",
      subject: "リスティング広告運用代行費（10月分）",
      dept: "マーケティング",
      approver: "高田 誠一",
      receiveMethod: "メールPDF",
      receiveDate: "2026-11-02",
      payDate: "2026-11-30",
      amount: 165000,
      status: "支払完了",
      memo: "11/28 振込完了。月次レポート受領済",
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

function yen(n) {
  return `¥${Number(n || 0).toLocaleString("ja-JP")}`
}

function isValidInvoice(no) {
  return /^T\d{13}$/.test((no || "").trim())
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

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function renderAll() {
  renderSelects()
  renderKpis()
  renderList()
  renderMasters()
}

function renderSelects() {
  const df = document.getElementById("deptFilter")
  const prevDf = df.value
  df.innerHTML =
    `<option value="ALL">すべて</option>` +
    state.departments
      .map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`)
      .join("")
  if (state.departments.includes(prevDf)) df.value = prevDf

  const ds = document.getElementById("deptSelect")
  ds.innerHTML = state.departments
    .map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`)
    .join("")

  const as = document.getElementById("approverSelect")
  as.innerHTML = state.approvers
    .map(
      (a) =>
        `<option value="${escapeHtml(a.name)}">${escapeHtml(a.name)}（${escapeHtml(a.role)}）</option>`,
    )
    .join("")
}

function renderKpis() {
  let penAmt = 0,
    penCnt = 0
  let appAmt = 0,
    appCnt = 0
  let paidAmt = 0,
    paidCnt = 0
  let noInvCnt = 0,
    noInvAmt = 0

  for (const b of state.bills) {
    const amt = Number(b.amount) || 0
    if (b.status === "承認待ち") {
      penAmt += amt
      penCnt++
    } else if (b.status === "承認済・支払待ち") {
      appAmt += amt
      appCnt++
    } else if (b.status === "支払完了") {
      paidAmt += amt
      paidCnt++
    }
    if (!isValidInvoice(b.invoiceNo)) {
      noInvCnt++
      noInvAmt += amt
    }
  }

  document.getElementById("kpiPending").textContent = yen(penAmt)
  document.getElementById("kpiPendingCount").textContent = `${penCnt}件`
  document.getElementById("kpiApproved").textContent = yen(appAmt)
  document.getElementById("kpiApprovedCount").textContent = `${appCnt}件`
  document.getElementById("kpiPaid").textContent = yen(paidAmt)
  document.getElementById("kpiPaidCount").textContent = `${paidCnt}件`
  document.getElementById("kpiNoInv").textContent = `${noInvCnt}件`
  document.getElementById("kpiNoInvAmount").textContent = yen(noInvAmt)
}

function renderList() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase()
  const st = document.getElementById("statusFilter").value
  const dp = document.getElementById("deptFilter").value

  const filtered = state.bills.filter((b) => {
    if (st !== "ALL" && b.status !== st) return false
    if (dp !== "ALL" && b.dept !== dp) return false
    if (q) {
      const hay =
        `${b.vendor} ${b.invoiceNo} ${b.subject} ${b.dept} ${b.approver} ${b.memo}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const container = document.getElementById("billList")
  if (filtered.length === 0) {
    container.innerHTML = `<p class="muted-text">条件に一致する受領請求書がありません。</p>`
    return
  }

  container.innerHTML = filtered
    .map((b) => {
      const okInv = isValidInvoice(b.invoiceNo)
      const actionBtn =
        b.status === "承認待ち"
          ? `<button type="button" class="btn btn-primary btn-sm" data-next="${b.id}" data-status="承認済・支払待ち">承認する</button>`
          : b.status === "承認済・支払待ち"
            ? `<button type="button" class="btn btn-primary btn-sm" data-next="${b.id}" data-status="支払完了">支払完了にする</button>`
            : ""
      return `
        <article class="doc-item">
          <div class="doc-top">
            <div class="doc-meta-left">
              <span class="status-badge status-${escapeHtml(b.status)}">${escapeHtml(b.status)}</span>
              <span class="inv-pill ${okInv ? "inv-ok" : "inv-warn"}">
                ${okInv ? `適格:${escapeHtml(b.invoiceNo)}` : "インボイス番号未登録"}
              </span>
            </div>
            <div class="doc-amount">${yen(b.amount)}</div>
          </div>
          <h3 class="doc-title">${escapeHtml(b.vendor)}｜${escapeHtml(b.subject)}</h3>
          <div class="doc-sub">
            <span>部門：${escapeHtml(b.dept)}</span>
            <span>承認者：${escapeHtml(b.approver)}</span>
            <span>支払予定日：${escapeHtml(b.payDate)}</span>
            <span>受領：${escapeHtml(b.receiveMethod)}</span>
          </div>
          ${b.memo ? `<div style="font-size:0.8rem;color:var(--text-muted);">メモ：${escapeHtml(b.memo)}</div>` : ""}
          <div class="doc-actions">
            ${actionBtn}
            <button type="button" class="btn btn-outline btn-sm" data-edit="${b.id}">編集</button>
            <button type="button" class="btn btn-ghost btn-sm" data-del="${b.id}">削除</button>
          </div>
        </article>
      `
    })
    .join("")
}

function renderMasters() {
  document.getElementById("approverList").innerHTML = state.approvers
    .map(
      (a) => `
      <div class="master-item">
        <div><strong>${escapeHtml(a.name)}</strong> <span style="color:var(--text-muted);font-size:0.78rem;">（${escapeHtml(a.role)}）</span></div>
        <button type="button" class="btn btn-ghost btn-sm" data-del-approver="${a.id}">削除</button>
      </div>
    `,
    )
    .join("")

  document.getElementById("deptList").innerHTML = state.departments
    .map(
      (d) => `
      <div class="master-item">
        <strong>${escapeHtml(d)}</strong>
        <button type="button" class="btn btn-ghost btn-sm" data-del-dept="${escapeHtml(d)}">削除</button>
      </div>
    `,
    )
    .join("")
}

function resetForm() {
  document.getElementById("billForm").reset()
  document.getElementById("editId").value = ""
  document.getElementById("formHeading").textContent = "受領請求書の新規登録"
  document.getElementById("cancelEditBtn").classList.add("hidden")
  const today = new Date().toISOString().slice(0, 10)
  document.getElementById("receiveDate").value = today
  document.getElementById("payDate").value = today
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab))
})

document.getElementById("quickNewBtn").addEventListener("click", () => {
  resetForm()
  switchTab("tab2")
})

document.getElementById("searchInput").addEventListener("input", renderList)
document.getElementById("statusFilter").addEventListener("change", renderList)
document.getElementById("deptFilter").addEventListener("change", renderList)

document.getElementById("billList").addEventListener("click", (e) => {
  const nxt = e.target.closest("[data-next]")
  if (nxt) {
    const item = state.bills.find((b) => b.id === nxt.dataset.next)
    if (item) {
      item.status = nxt.dataset.status
      saveState(`ステータスを「${item.status}」へ更新しました`)
      renderAll()
    }
    return
  }
  const ed = e.target.closest("[data-edit]")
  if (ed) {
    const item = state.bills.find((b) => b.id === ed.dataset.edit)
    if (item) {
      document.getElementById("editId").value = item.id
      document.getElementById("vendorName").value = item.vendor
      document.getElementById("invoiceNo").value = item.invoiceNo || ""
      document.getElementById("billSubject").value = item.subject
      document.getElementById("billStatus").value = item.status
      document.getElementById("deptSelect").value = item.dept
      document.getElementById("approverSelect").value = item.approver
      document.getElementById("receiveMethod").value = item.receiveMethod
      document.getElementById("receiveDate").value = item.receiveDate
      document.getElementById("payDate").value = item.payDate
      document.getElementById("amount").value = item.amount
      document.getElementById("billMemo").value = item.memo || ""
      document.getElementById("formHeading").textContent = `請求書を編集：${item.vendor}`
      document.getElementById("cancelEditBtn").classList.remove("hidden")
      switchTab("tab2")
    }
    return
  }
  const del = e.target.closest("[data-del]")
  if (del) {
    state.bills = state.bills.filter((b) => b.id !== del.dataset.del)
    saveState("受領請求書を削除しました")
    renderAll()
  }
})

document.getElementById("billForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = document.getElementById("editId").value || `b_${Date.now()}`
  const payload = {
    id,
    vendor: document.getElementById("vendorName").value.trim(),
    invoiceNo: document.getElementById("invoiceNo").value.trim(),
    subject: document.getElementById("billSubject").value.trim(),
    status: document.getElementById("billStatus").value,
    dept: document.getElementById("deptSelect").value,
    approver: document.getElementById("approverSelect").value,
    receiveMethod: document.getElementById("receiveMethod").value,
    receiveDate: document.getElementById("receiveDate").value,
    payDate: document.getElementById("payDate").value,
    amount: Number(document.getElementById("amount").value) || 0,
    memo: document.getElementById("billMemo").value.trim(),
  }
  const idx = state.bills.findIndex((b) => b.id === id)
  if (idx >= 0) {
    state.bills[idx] = payload
    saveState("受領請求書を更新しました")
  } else {
    state.bills.unshift(payload)
    saveState("受領請求書を登録しました")
  }
  resetForm()
  renderAll()
  switchTab("tab1")
})

document.getElementById("resetFormBtn").addEventListener("click", resetForm)
document.getElementById("cancelEditBtn").addEventListener("click", () => {
  resetForm()
  switchTab("tab1")
})

document.getElementById("approverForm").addEventListener("submit", (e) => {
  e.preventDefault()
  state.approvers.push({
    id: `a_${Date.now()}`,
    name: document.getElementById("newApproverName").value.trim(),
    role: document.getElementById("newApproverRole").value.trim(),
  })
  document.getElementById("approverForm").reset()
  saveState("承認者を追加しました")
  renderAll()
})

document.getElementById("approverList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-approver]")
  if (!btn) return
  state.approvers = state.approvers.filter((a) => a.id !== btn.dataset.delApprover)
  saveState("承認者を削除しました")
  renderAll()
})

document.getElementById("deptForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const name = document.getElementById("newDeptName").value.trim()
  if (name && !state.departments.includes(name)) {
    state.departments.push(name)
    document.getElementById("deptForm").reset()
    saveState("部門を追加しました")
    renderAll()
  }
})

document.getElementById("deptList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-dept]")
  if (!btn) return
  state.departments = state.departments.filter((d) => d !== btn.dataset.delDept)
  saveState("部門を削除しました")
  renderAll()
})

document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const header = [
    "ステータス",
    "請求元",
    "インボイス番号",
    "摘要",
    "負担部門",
    "承認者",
    "受領方法",
    "受領日",
    "支払予定日",
    "税込金額",
    "メモ",
  ]
  const rows = state.bills.map((b) => [
    b.status,
    b.vendor,
    b.invoiceNo || "未登録",
    b.subject,
    b.dept,
    b.approver,
    b.receiveMethod,
    b.receiveDate,
    b.payDate,
    b.amount,
    b.memo,
  ])
  const csv = [header, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n")
  downloadBlob(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    "billone-daitai-payables.csv",
  )
  showToast("CSVをダウンロードしました")
})

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  downloadBlob(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    "billone-daitai-backup.json",
  )
  showToast("JSONバックアップを書き出しました")
})

document.getElementById("importJsonInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const parsed = JSON.parse(await file.text())
    if (Array.isArray(parsed.bills)) {
      state = parsed
      saveState("JSONからデータを復元しました")
      renderAll()
    }
  } catch {
    showToast("JSONの読み込みに失敗しました")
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

resetForm()
renderAll()
