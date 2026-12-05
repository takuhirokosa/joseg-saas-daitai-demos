const STORAGE_KEY = "joseg_seikyusho_kojin_v1"

const $ = (id) => document.getElementById(id)
const yen = (n) => "¥" + Math.round(n).toLocaleString("ja-JP")
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  )
const pad = (n) => String(n).padStart(2, "0")
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const todayStr = () => ymd(new Date())
const addDays = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return ymd(d)
}
const uid = () => "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

const STATUS = {
  estimate: ["作成中", "送付済", "受注", "失注"],
  invoice: ["作成中", "送付済", "入金済"],
}

function sampleData() {
  return {
    me: {
      name: "山田 花子（山田デザイン）",
      addr: "東京都世田谷区サンプル1-2-3",
      reg: "",
      bank: "サンプル銀行 世田谷支店 普通 1234567 ヤマダ ハナコ",
      round: "floor",
    },
    clients: [
      {
        id: "c1",
        name: "株式会社みなと食堂",
        honor: "御中",
        addr: "横浜市中区サンプル町1-1",
        term: "月末締め翌月末払い",
      },
      { id: "c2", name: "あおぞら整体院", honor: "御中", addr: "", term: "納品後14日以内" },
      { id: "c3", name: "佐藤 健太", honor: "様", addr: "", term: "前払い" },
    ],
    docs: [
      {
        id: "d1",
        type: "invoice",
        no: "INV-2026-001",
        clientId: "c1",
        subject: "ロゴ・名刺デザイン制作",
        issue: addDays(-45),
        due: addDays(-15),
        status: "送付済",
        memo: "",
        items: [
          { name: "ロゴデザイン", qty: 1, price: 80000, rate: 10 },
          { name: "名刺デザイン", qty: 1, price: 20000, rate: 10 },
        ],
      },
      {
        id: "d2",
        type: "invoice",
        no: "INV-2026-002",
        clientId: "c2",
        subject: "Webサイト保守（月額）",
        issue: addDays(-20),
        due: addDays(10),
        status: "送付済",
        memo: "",
        items: [{ name: "保守作業", qty: 1, price: 30000, rate: 10 }],
      },
      {
        id: "d3",
        type: "invoice",
        no: "INV-2026-003",
        clientId: "c3",
        subject: "撮影データ納品",
        issue: addDays(-35),
        due: addDays(-20),
        status: "入金済",
        memo: "",
        items: [
          { name: "撮影・レタッチ", qty: 3, price: 12000, rate: 10 },
          { name: "お弁当代（立替）", qty: 1, price: 1500, rate: 8 },
        ],
      },
      {
        id: "d4",
        type: "estimate",
        no: "EST-2026-004",
        clientId: "c1",
        subject: "メニューブック制作",
        issue: addDays(-3),
        due: addDays(25),
        status: "送付済",
        memo: "ご発注後に請求書へ変換します",
        items: [
          { name: "レイアウト・デザイン", qty: 8, price: 6000, rate: 10 },
          { name: "撮影ディレクション", qty: 1, price: 15000, rate: 10 },
        ],
      },
      {
        id: "d5",
        type: "estimate",
        no: "EST-2026-005",
        clientId: "c2",
        subject: "院内ポスター制作",
        issue: addDays(-1),
        due: addDays(29),
        status: "作成中",
        memo: "",
        items: [{ name: "ポスターデザイン", qty: 2, price: 18000, rate: 10 }],
      },
    ],
  }
}

let state = load()
let previewId = null

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const s = JSON.parse(raw)
      if (s && Array.isArray(s.docs) && Array.isArray(s.clients) && s.me) return s
    }
  } catch (e) {}
  return sampleData()
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (e) {}
}

// ---- 計算 ----
function roundTax(v) {
  const m = state.me.round
  if (m === "ceil") return Math.ceil(v)
  if (m === "round") return Math.round(v)
  return Math.floor(v)
}
function calc(doc) {
  const by = { 10: 0, 8: 0 }
  for (const it of doc.items) {
    const amt = Math.round((Number(it.qty) || 0) * (Number(it.price) || 0))
    by[it.rate] = (by[it.rate] || 0) + amt
  }
  const r10 = { sub: by[10] || 0, tax: roundTax((by[10] || 0) * 0.1) }
  const r8 = { sub: by[8] || 0, tax: roundTax((by[8] || 0) * 0.08) }
  const sub = r10.sub + r8.sub
  const tax = r10.tax + r8.tax
  return { r10, r8, sub, tax, total: sub + tax }
}
function isOverdue(d) {
  return d.type === "invoice" && d.status === "送付済" && d.due && d.due < todayStr()
}
const clientOf = (id) => state.clients.find((c) => c.id === id)
const clientName = (id) => (clientOf(id) ? clientOf(id).name : "（削除された取引先）")

function nextNo(type) {
  const prefix = type === "invoice" ? "INV" : "EST"
  const y = new Date().getFullYear()
  const nums = state.docs
    .filter((d) => d.no.startsWith(`${prefix}-${y}-`))
    .map((d) => parseInt(d.no.split("-")[2], 10) || 0)
  return `${prefix}-${y}-${pad(Math.max(0, ...nums) + 1).padStart(3, "0")}`
}

// ---- タブ ----
function showTab(id) {
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === id))
  document
    .querySelectorAll(".tab-btn")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === id))
  window.scrollTo(0, 0)
}
document.querySelectorAll(".tab-btn").forEach((b) =>
  b.addEventListener("click", () => {
    showTab(b.dataset.tab)
    if (b.dataset.tab === "tabEdit" && !$("editId").value) resetDocForm()
  }),
)

// ---- 一覧 ----
function renderList() {
  const docs = state.docs
  const month = todayStr().slice(0, 7)
  const est = docs.filter((d) => d.type === "estimate" && ["作成中", "送付済"].includes(d.status))
  const bill = docs.filter((d) => d.type === "invoice" && d.status === "送付済")
  const paid = docs.filter(
    (d) => d.type === "invoice" && d.status === "入金済" && d.issue.startsWith(month),
  )
  const over = docs.filter(isOverdue)
  const sum = (a) => a.reduce((s, d) => s + calc(d).total, 0)
  $("kpiEst").textContent = yen(sum(est))
  $("kpiEstN").textContent = est.length + "件"
  $("kpiBill").textContent = yen(sum(bill))
  $("kpiBillN").textContent = bill.length + "件"
  $("kpiPaid").textContent = yen(sum(paid))
  $("kpiPaidN").textContent = paid.length + "件"
  $("kpiOver").textContent = yen(sum(over))
  $("kpiOverN").textContent = over.length + "件"

  const q = $("q").value.trim().toLowerCase()
  const ft = $("fType").value
  const fs = $("fStatus").value
  const rows = docs
    .filter((d) => {
      if (ft !== "ALL" && d.type !== ft) return false
      if (fs === "OVERDUE" && !isOverdue(d)) return false
      if (fs !== "ALL" && fs !== "OVERDUE" && d.status !== fs) return false
      if (q && !(d.no + clientName(d.clientId) + d.subject).toLowerCase().includes(q)) return false
      return true
    })
    .sort((a, b) => (a.issue < b.issue ? 1 : -1))

  const box = $("docList")
  if (state.docs.length === 0) {
    box.innerHTML = `<p class="empty">書類がまだありません。「＋ 新規書類」から作成するか、「自分情報・データ」タブで「サンプルに戻す」を押してください。</p>`
    return
  }
  if (rows.length === 0) {
    box.innerHTML = `<p class="empty">条件に合う書類がありません。検索条件を変えてください。</p>`
    return
  }
  box.innerHTML = rows
    .map((d) => {
      const c = calc(d)
      const od = isOverdue(d)
      const tag = d.type === "invoice" ? "請求書" : "見積書"
      const actions = []
      if (d.type === "estimate" && d.status !== "失注")
        actions.push(
          `<button class="btn sm primary" data-act="convert" data-id="${d.id}">請求書に変換</button>`,
        )
      if (d.type === "invoice" && d.status === "送付済")
        actions.push(
          `<button class="btn sm ok" data-act="paid" data-id="${d.id}">入金済にする</button>`,
        )
      actions.push(`<button class="btn sm" data-act="preview" data-id="${d.id}">印刷表示</button>`)
      actions.push(`<button class="btn sm" data-act="edit" data-id="${d.id}">編集</button>`)
      actions.push(`<button class="btn sm danger" data-act="del" data-id="${d.id}">削除</button>`)
      return `<div class="doc ${od ? "overdue" : ""}">
        <div class="doc-top">
          <span class="tag ${d.type}">${tag}</span>
          <strong>${esc(d.no)}</strong>
          <span class="st">${esc(d.status)}</span>
          ${od ? `<span class="od">期限超過</span>` : ""}
        </div>
        <div class="doc-main">
          <div><div class="doc-sub">${esc(d.subject)}</div><div class="doc-cl">${esc(clientName(d.clientId))}</div></div>
          <div class="doc-amt">${yen(c.total)}<small>税込</small></div>
        </div>
        <div class="doc-dates">発行 ${esc(d.issue)} ／ ${d.type === "invoice" ? "支払期限" : "有効期限"} ${esc(d.due || "未設定")}</div>
        <div class="btn-row wrap">${actions.join("")}</div>
      </div>`
    })
    .join("")
}
;["q", "fType", "fStatus"].forEach((id) => $(id).addEventListener("input", renderList))

$("docList").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]")
  if (!b) return
  const d = state.docs.find((x) => x.id === b.dataset.id)
  if (!d) return
  const act = b.dataset.act
  if (act === "edit") startEdit(d.id)
  if (act === "preview") openPreview(d.id)
  if (act === "paid") {
    d.status = "入金済"
    save()
    renderAll()
  }
  if (act === "convert") {
    const inv = JSON.parse(JSON.stringify(d))
    inv.id = uid()
    inv.type = "invoice"
    inv.no = nextNo("invoice")
    inv.issue = todayStr()
    inv.due = addDays(30)
    inv.status = "作成中"
    inv.memo = `${d.no} から変換`
    state.docs.push(inv)
    d.status = "受注"
    save()
    renderAll()
    startEdit(inv.id)
  }
  if (act === "del") {
    if (!confirm(`「${d.no}（${d.subject}）」を削除します。元に戻せません。よろしいですか？`))
      return
    state.docs = state.docs.filter((x) => x.id !== d.id)
    save()
    renderAll()
  }
})
$("newDocBtn").addEventListener("click", () => {
  resetDocForm()
  showTab("tabEdit")
})

// ---- 書類フォーム ----
function fillClientSelect(sel) {
  $("fdClient").innerHTML = state.clients.length
    ? state.clients.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")
    : `<option value="">（先に取引先を登録してください）</option>`
  if (sel) $("fdClient").value = sel
}
function fillStatusSelect(sel) {
  const t = $("fdType").value
  $("fdStatus").innerHTML = STATUS[t].map((s) => `<option>${s}</option>`).join("")
  if (sel && STATUS[t].includes(sel)) $("fdStatus").value = sel
}
function itemRow(it = { name: "", qty: 1, price: 0, rate: 10 }) {
  const div = document.createElement("div")
  div.className = "item-row"
  div.innerHTML = `
    <input type="text" class="i-name" placeholder="品名" aria-label="品名" value="${esc(it.name)}" />
    <input type="number" class="i-qty" min="0" step="any" aria-label="数量" value="${esc(it.qty)}" />
    <input type="number" class="i-price" min="0" step="1" aria-label="単価" value="${esc(it.price)}" />
    <select class="i-rate" aria-label="税率"><option value="10">10%</option><option value="8">8%（軽減）</option></select>
    <span class="i-amt">¥0</span>
    <button type="button" class="btn sm danger i-del" aria-label="この明細を削除">削除</button>`
  div.querySelector(".i-rate").value = String(it.rate)
  return div
}
function readItems() {
  return [...document.querySelectorAll("#items .item-row")].map((r) => ({
    name: r.querySelector(".i-name").value.trim(),
    qty: Number(r.querySelector(".i-qty").value) || 0,
    price: Number(r.querySelector(".i-price").value) || 0,
    rate: Number(r.querySelector(".i-rate").value),
  }))
}
function renderSum() {
  const items = readItems()
  document.querySelectorAll("#items .item-row").forEach((r, i) => {
    r.querySelector(".i-amt").textContent = yen(Math.round(items[i].qty * items[i].price))
  })
  const c = calc({ items })
  $("sumBox").innerHTML = `
    <div><span>10%対象（税抜）</span><b>${yen(c.r10.sub)}</b><span>消費税</span><b>${yen(c.r10.tax)}</b></div>
    <div><span>8%対象（税抜）</span><b>${yen(c.r8.sub)}</b><span>消費税</span><b>${yen(c.r8.tax)}</b></div>
    <div class="total"><span>合計（税込）</span><b>${yen(c.total)}</b></div>`
}
$("items").addEventListener("input", renderSum)
$("items").addEventListener("change", renderSum)
$("items").addEventListener("click", (e) => {
  if (e.target.classList.contains("i-del")) {
    if (document.querySelectorAll("#items .item-row").length <= 1) {
      $("formErr").textContent = "明細は最低1行必要です。"
      return
    }
    e.target.closest(".item-row").remove()
    renderSum()
  }
})
$("addItem").addEventListener("click", () => {
  $("items").appendChild(itemRow())
  renderSum()
})
$("fdType").addEventListener("change", () => {
  fillStatusSelect()
  if (!$("editId").value) $("fdNo").value = nextNo($("fdType").value)
})

function resetDocForm() {
  $("editId").value = ""
  $("formTitle").textContent = "書類の新規作成"
  $("cancelEdit").classList.add("hidden")
  $("fdType").value = "estimate"
  fillStatusSelect()
  fillClientSelect()
  $("fdNo").value = nextNo("estimate")
  $("fdSubject").value = ""
  $("fdIssue").value = todayStr()
  $("fdDue").value = addDays(30)
  $("fdMemo").value = ""
  $("items").innerHTML = ""
  $("items").appendChild(itemRow())
  $("formErr").textContent = ""
  renderSum()
}
function startEdit(id) {
  const d = state.docs.find((x) => x.id === id)
  if (!d) return
  showTab("tabEdit")
  $("editId").value = d.id
  $("formTitle").textContent = `書類の編集（${d.no}）`
  $("cancelEdit").classList.remove("hidden")
  $("fdType").value = d.type
  fillStatusSelect(d.status)
  fillClientSelect(d.clientId)
  $("fdNo").value = d.no
  $("fdSubject").value = d.subject
  $("fdIssue").value = d.issue
  $("fdDue").value = d.due || ""
  $("fdMemo").value = d.memo || ""
  $("items").innerHTML = ""
  d.items.forEach((it) => $("items").appendChild(itemRow(it)))
  $("formErr").textContent = ""
  renderSum()
}
$("cancelEdit").addEventListener("click", () => {
  resetDocForm()
  showTab("tabList")
})
$("docForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const items = readItems()
  const err = []
  if (!$("fdNo").value.trim()) err.push("書類番号を入力してください。")
  if (!$("fdClient").value) err.push("取引先を選んでください（先に取引先タブで登録）。")
  if (!$("fdSubject").value.trim()) err.push("件名を入力してください。")
  if (!$("fdIssue").value) err.push("発行日を入力してください。")
  if (items.some((i) => !i.name)) err.push("品名が空の明細があります。")
  if (items.some((i) => i.qty <= 0)) err.push("数量は0より大きい数にしてください。")
  if (items.some((i) => i.price < 0)) err.push("単価にマイナスは使えません。")
  const id = $("editId").value
  if (state.docs.some((d) => d.no === $("fdNo").value.trim() && d.id !== id))
    err.push("同じ書類番号がすでにあります。")
  if (err.length) {
    $("formErr").textContent = err.join(" ")
    return
  }
  const doc = {
    id: id || uid(),
    type: $("fdType").value,
    no: $("fdNo").value.trim(),
    clientId: $("fdClient").value,
    subject: $("fdSubject").value.trim(),
    issue: $("fdIssue").value,
    due: $("fdDue").value,
    status: $("fdStatus").value,
    memo: $("fdMemo").value.trim(),
    items,
  }
  if (id) state.docs = state.docs.map((d) => (d.id === id ? doc : d))
  else state.docs.push(doc)
  save()
  resetDocForm()
  renderAll()
  showTab("tabList")
})

// ---- 取引先 ----
function renderClients() {
  const box = $("clientList")
  if (!state.clients.length) {
    box.innerHTML = `<p class="empty">取引先がありません。上のフォームから登録してください。</p>`
    return
  }
  box.innerHTML = state.clients
    .map((c) => {
      const ds = state.docs.filter((d) => d.clientId === c.id && d.type === "invoice")
      const total = ds.reduce((s, d) => s + calc(d).total, 0)
      const unpaid = ds.filter((d) => d.status !== "入金済").reduce((s, d) => s + calc(d).total, 0)
      return `<div class="doc">
        <div class="doc-top"><strong>${esc(c.name)}</strong><span class="st">${esc(c.honor)}</span></div>
        <div class="doc-dates">${esc(c.addr || "住所なし")} ／ ${esc(c.term || "支払サイト未設定")}</div>
        <div class="doc-dates">請求累計 ${yen(total)}（うち未入金 ${yen(unpaid)}）</div>
        <div class="btn-row wrap">
          <button class="btn sm" data-cact="edit" data-id="${c.id}">編集</button>
          <button class="btn sm danger" data-cact="del" data-id="${c.id}">削除</button>
        </div></div>`
    })
    .join("")
}
function resetClientForm() {
  $("cEditId").value = ""
  $("cName").value = ""
  $("cAddr").value = ""
  $("cTerm").value = ""
  $("cHonor").value = "御中"
  $("clientErr").textContent = ""
  $("clientFormTitle").textContent = "取引先の登録"
  $("clientSave").textContent = "登録する"
  $("clientCancel").classList.add("hidden")
}
$("clientCancel").addEventListener("click", resetClientForm)
$("clientForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const name = $("cName").value.trim()
  if (!name) {
    $("clientErr").textContent = "取引先名を入力してください。"
    return
  }
  const id = $("cEditId").value
  const c = {
    id: id || uid(),
    name,
    honor: $("cHonor").value,
    addr: $("cAddr").value.trim(),
    term: $("cTerm").value.trim(),
  }
  if (id) state.clients = state.clients.map((x) => (x.id === id ? c : x))
  else state.clients.push(c)
  save()
  resetClientForm()
  renderAll()
})
$("clientList").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-cact]")
  if (!b) return
  const c = state.clients.find((x) => x.id === b.dataset.id)
  if (!c) return
  if (b.dataset.cact === "edit") {
    $("cEditId").value = c.id
    $("cName").value = c.name
    $("cAddr").value = c.addr
    $("cTerm").value = c.term
    $("cHonor").value = c.honor
    $("clientFormTitle").textContent = "取引先の編集"
    $("clientSave").textContent = "更新する"
    $("clientCancel").classList.remove("hidden")
    window.scrollTo(0, 0)
  } else {
    const n = state.docs.filter((d) => d.clientId === c.id).length
    const msg = n
      ? `「${c.name}」を削除します。この取引先の書類${n}件は残りますが、取引先名が「（削除された取引先）」表示になります。よろしいですか？`
      : `「${c.name}」を削除します。よろしいですか？`
    if (!confirm(msg)) return
    state.clients = state.clients.filter((x) => x.id !== c.id)
    save()
    resetClientForm()
    renderAll()
  }
})

// ---- 月別売上 ----
function renderSales() {
  const invs = state.docs.filter((d) => d.type === "invoice")
  const years = [
    ...new Set([new Date().getFullYear(), ...invs.map((d) => +d.issue.slice(0, 4))]),
  ].sort((a, b) => b - a)
  const cur = $("salesYear").value || String(years[0])
  $("salesYear").innerHTML = years.map((y) => `<option value="${y}">${y}年</option>`).join("")
  $("salesYear").value = years.map(String).includes(cur) ? cur : String(years[0])
  const y = $("salesYear").value
  const months = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, total: 0, paid: 0, n: 0 }))
  invs
    .filter((d) => d.issue.startsWith(y + "-"))
    .forEach((d) => {
      const m = months[+d.issue.slice(5, 7) - 1]
      const t = calc(d).total
      m.total += t
      m.n++
      if (d.status === "入金済") m.paid += t
    })
  const max = Math.max(1, ...months.map((m) => m.total))
  $("salesChart").innerHTML = months
    .map(
      (m) =>
        `<div class="bar-col"><div class="bar-wrap"><div class="bar" style="height:${(m.total / max) * 100}%"><div class="bar-paid" style="height:${m.total ? (m.paid / m.total) * 100 : 0}%"></div></div></div><span>${m.m}月</span></div>`,
    )
    .join("")
  const sumT = months.reduce((s, m) => s + m.total, 0)
  const sumP = months.reduce((s, m) => s + m.paid, 0)
  if (sumT === 0) {
    $("salesTable").innerHTML =
      `<tbody><tr><td class="empty">${y}年の請求書がありません。</td></tr></tbody>`
    return
  }
  $("salesTable").innerHTML =
    `<thead><tr><th>月</th><th>件数</th><th>請求額（税込）</th><th>うち入金済</th></tr></thead><tbody>${months
      .filter((m) => m.n)
      .map(
        (m) =>
          `<tr><td>${m.m}月</td><td>${m.n}</td><td>${yen(m.total)}</td><td>${yen(m.paid)}</td></tr>`,
      )
      .join(
        "",
      )}</tbody><tfoot><tr><td>合計</td><td></td><td>${yen(sumT)}</td><td>${yen(sumP)}</td></tr></tfoot>`
}
$("salesYear").addEventListener("change", renderSales)

// ---- 印刷 ----
function openPreview(id) {
  const d = state.docs.find((x) => x.id === id)
  if (!d) return
  previewId = id
  const c = calc(d)
  const cl = clientOf(d.clientId)
  const isInv = d.type === "invoice"
  const me = state.me
  $("paper").innerHTML = `
    <h1>${isInv ? "請求書" : "見積書"}</h1>
    <div class="p-head">
      <div>
        <p class="p-to">${esc(cl ? cl.name + " " + cl.honor : "")}</p>
        <p>件名：${esc(d.subject)}</p>
        <p class="p-total">${isInv ? "ご請求金額" : "御見積金額"}　<b>${yen(c.total)}</b>（税込）</p>
      </div>
      <div class="p-from">
        <p>書類番号：${esc(d.no)}</p>
        <p>発行日：${esc(d.issue)}</p>
        <p><b>${esc(me.name)}</b></p>
        <p>${esc(me.addr)}</p>
        <p>${me.reg ? "登録番号：" + esc(me.reg) : "登録番号：（未入力）"}</p>
      </div>
    </div>
    <table class="p-tbl">
      <thead><tr><th>品名</th><th>数量</th><th>単価</th><th>税率</th><th>金額（税抜）</th></tr></thead>
      <tbody>${d.items
        .map(
          (it) =>
            `<tr><td>${esc(it.name)}${it.rate === 8 ? " ※" : ""}</td><td>${esc(it.qty)}</td><td>${yen(it.price)}</td><td>${it.rate}%</td><td>${yen(Math.round(it.qty * it.price))}</td></tr>`,
        )
        .join("")}</tbody>
    </table>
    <table class="p-sum">
      <tr><td>10%対象 小計</td><td>${yen(c.r10.sub)}</td><td>消費税</td><td>${yen(c.r10.tax)}</td></tr>
      <tr><td>8%対象 小計（※軽減税率）</td><td>${yen(c.r8.sub)}</td><td>消費税</td><td>${yen(c.r8.tax)}</td></tr>
      <tr class="p-grand"><td colspan="2">合計（税込）</td><td colspan="2">${yen(c.total)}</td></tr>
    </table>
    ${isInv ? `<p>お支払期限：${esc(d.due || "")}</p><p>振込先：${esc(me.bank)}</p>` : `<p>有効期限：${esc(d.due || "")}</p>`}
    ${d.memo ? `<p>備考：${esc(d.memo)}</p>` : ""}
    <p class="p-note no-print">※体験版の表示です。適格請求書の要件を満たす保証はありません。最終確認は自己責任で行い、不安な場合は税理士へ相談してください。</p>`
  $("previewWrap").classList.remove("hidden")
  document.body.classList.add("previewing")
  window.scrollTo(0, 0)
}
$("closePreview").addEventListener("click", () => {
  $("previewWrap").classList.add("hidden")
  document.body.classList.remove("previewing")
})
$("printBtn").addEventListener("click", () => window.print())

// ---- 自分情報・データ ----
function renderMe() {
  $("meName").value = state.me.name
  $("meAddr").value = state.me.addr
  $("meReg").value = state.me.reg
  $("meBank").value = state.me.bank
  $("meRound").value = state.me.round
}
$("meForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const reg = $("meReg").value.trim()
  if (reg && !/^T\d{13}$/.test(reg)) {
    $("meErr").textContent =
      "登録番号は「T」＋数字13桁の形式で入力してください（未登録なら空欄）。形式チェックのみで、番号が実在するかは確認していません。"
    return
  }
  $("meErr").textContent = ""
  state.me = {
    name: $("meName").value.trim(),
    addr: $("meAddr").value.trim(),
    reg,
    bank: $("meBank").value.trim(),
    round: $("meRound").value,
  }
  save()
  renderAll()
  $("dataMsg").textContent = "自分の情報を保存しました。"
})
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
$("csvBtn").addEventListener("click", () => {
  const head = [
    "種類",
    "書類番号",
    "取引先",
    "件名",
    "発行日",
    "期限",
    "状態",
    "税抜合計",
    "消費税",
    "税込合計",
  ]
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`
  const rows = state.docs.map((d) => {
    const c = calc(d)
    return [
      d.type === "invoice" ? "請求書" : "見積書",
      d.no,
      clientName(d.clientId),
      d.subject,
      d.issue,
      d.due,
      d.status,
      c.sub,
      c.tax,
      c.total,
    ]
      .map(q)
      .join(",")
  })
  download("seikyusho.csv", "﻿" + [head.map(q).join(","), ...rows].join("\r\n"), "text/csv")
  $("dataMsg").textContent = "CSVを書き出しました。"
})
$("jsonBtn").addEventListener("click", () => {
  download("seikyusho-backup.json", JSON.stringify(state, null, 2), "application/json")
  $("dataMsg").textContent = "バックアップを書き出しました。"
})
$("jsonFile").addEventListener("change", (e) => {
  const f = e.target.files[0]
  if (!f) return
  const r = new FileReader()
  r.onload = () => {
    try {
      const s = JSON.parse(r.result)
      if (!s || !Array.isArray(s.docs) || !Array.isArray(s.clients) || !s.me) throw new Error("bad")
      if (!confirm("現在のデータをバックアップの内容で置き換えます。よろしいですか？")) return
      state = s
      save()
      renderAll()
      $("dataMsg").textContent = "バックアップから復元しました。"
    } catch (err) {
      $("dataMsg").textContent =
        "復元できませんでした。このアプリで書き出したJSONを選んでください。"
    }
    e.target.value = ""
  }
  r.readAsText(f)
})
$("sampleBtn").addEventListener("click", () => {
  if (!confirm("現在のデータを消して、サンプルデータに置き換えます。よろしいですか？")) return
  state = sampleData()
  save()
  resetDocForm()
  resetClientForm()
  renderAll()
  $("dataMsg").textContent = "サンプルデータに戻しました。"
})
$("resetBtn").addEventListener("click", () => {
  if (!confirm("書類・取引先・自分の情報をすべて削除します。元に戻せません。よろしいですか？"))
    return
  state = { me: { name: "", addr: "", reg: "", bank: "", round: "floor" }, clients: [], docs: [] }
  save()
  resetDocForm()
  resetClientForm()
  renderAll()
  $("dataMsg").textContent = "すべて初期化しました。0件の状態から使えます。"
})

function renderAll() {
  renderList()
  renderClients()
  renderSales()
  renderMe()
  fillClientSelect($("fdClient").value)
}
resetDocForm()
renderAll()
