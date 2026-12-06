;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_freee_seikyusho_daitai_v1"
  const FS_DB_NAME = "freee-seikyusho-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "freee-seikyusho-daitai-data.json"
  const FILE_PREFIX = "freee-seikyusho"

  // ---------- 共通ヘルパー ----------
  const byId = (id) => document.getElementById(id)

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function yen(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
  }

  function isoOf(d) {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }

  function todayIso() {
    return isoOf(new Date())
  }

  function addDays(iso, days) {
    const [y, m, d] = String(iso).split("-").map(Number)
    const dt = new Date(y, (m || 1) - 1, d || 1)
    dt.setDate(dt.getDate() + days)
    return isoOf(dt)
  }

  function monthKeyOf(iso) {
    return String(iso || "").slice(0, 7)
  }

  function addMonthsKey(offset) {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() + offset)
    return isoOf(d).slice(0, 7)
  }

  function diffDays(fromIso, toIso) {
    const a = new Date(`${fromIso}T00:00:00`)
    const b = new Date(`${toIso}T00:00:00`)
    return Math.round((b - a) / 86400000)
  }

  function uid(prefix) {
    return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`
  }

  let toastTimer = null
  function showToast(msg) {
    const el = byId("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。手動で選択してください。")
      }
      document.body.removeChild(ta)
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function downloadCsv(name, headers, rows) {
    const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
    const csv = "﻿" + [headers, ...rows].map((r) => r.map(q).join(",")).join("\r\n")
    const stamp = todayIso().replace(/-/g, "")
    downloadFile(`${FILE_PREFIX}-${name}-${stamp}.csv`, csv, "text/csv;charset=utf-8")
  }

  function badge(text, cls) {
    return `<span class="badge ${cls || "badge-muted"}">${esc(text)}</span>`
  }

  function table(headers, rows, emptyText) {
    if (!rows.length) {
      return `<div class="empty-state"><h3>データがありません</h3><p>${esc(emptyText || "条件に合うデータがありません。")}</p></div>`
    }
    return `<div class="table-scroll"><table class="data-table"><thead><tr>${headers
      .map((h) => `<th${h.right ? ' class="text-right"' : ""}>${esc(h.label)}</th>`)
      .join("")}</tr></thead><tbody>${rows
      .map(
        (r) =>
          `<tr>${r
            .map(
              (c, i) =>
                `<td${headers[i] && headers[i].right ? ' class="text-right"' : ""}>${c}</td>`,
            )
            .join("")}</tr>`,
      )
      .join("")}</tbody></table></div>`
  }

  function actionBtn(act, id, label, cls) {
    return `<button type="button" class="btn btn-sm ${cls || ""}" data-act="${act}" data-id="${esc(id)}">${esc(label)}</button>`
  }

  // ---------- モーダルフォーム ----------
  function closeModal() {
    const root = byId("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function fieldHtml(f, v) {
    const id = `f-${f.key}`
    const val = v == null ? "" : v
    let control = ""
    if (f.type === "select") {
      control = `<select id="${id}" class="form-select">${f.options
        .map(
          (o) =>
            `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? "selected" : ""}>${esc(o.label)}</option>`,
        )
        .join("")}</select>`
    } else if (f.type === "textarea") {
      control = `<textarea id="${id}" class="form-textarea" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || "")}">${esc(val)}</textarea>`
    } else if (f.type === "checkbox") {
      return `<div class="form-group"><label class="form-label" style="display:flex;gap:8px;align-items:flex-start;"><input type="checkbox" id="${id}" ${v ? "checked" : ""} style="margin-top:3px;" /><span>${esc(f.label)}</span></label>${f.hint ? `<div class="form-hint">${esc(f.hint)}</div>` : ""}</div>`
    } else {
      const t = f.type || "text"
      control = `<input id="${id}" class="form-input" type="${t}" ${t === "number" ? 'inputmode="numeric" min="0" step="any"' : ""} value="${esc(val)}" placeholder="${esc(f.placeholder || "")}" ${f.required ? "required" : ""} />`
    }
    return `<div class="form-group"><label class="form-label" for="${id}">${esc(f.label)}${f.required ? " *" : ""}</label>${control}${f.hint ? `<div class="form-hint">${esc(f.hint)}</div>` : ""}</div>`
  }

  function openForm(opts) {
    const root = byId("modal-root")
    root.classList.remove("hidden")
    const parts = []
    for (let i = 0; i < opts.fields.length; i++) {
      const f = opts.fields[i]
      const n = opts.fields[i + 1]
      if (f.half && n && n.half) {
        parts.push(
          `<div class="form-row">${fieldHtml(f, opts.values[f.key])}${fieldHtml(n, opts.values[n.key])}</div>`,
        )
        i++
      } else {
        parts.push(fieldHtml(f, opts.values[f.key]))
      }
    }
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${esc(opts.title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="modal-form">
          ${parts.join("")}
          <div id="modal-error" class="form-hint" style="color:var(--danger);"></div>
          <div class="btn-row" style="margin-top:14px;">
            <button type="submit" class="btn btn-primary">${esc(opts.submitLabel || "保存する")}</button>
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          </div>
        </form>
      </div>`
    byId("modal-close-btn").addEventListener("click", closeModal)
    byId("modal-cancel-btn").addEventListener("click", closeModal)
    byId("modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const out = {}
      opts.fields.forEach((f) => {
        const el = byId(`f-${f.key}`)
        if (!el) return
        if (f.type === "checkbox") out[f.key] = el.checked
        else if (f.type === "number") out[f.key] = Number(el.value) || 0
        else out[f.key] = el.value.trim()
      })
      const err = opts.validate ? opts.validate(out) : ""
      if (err) {
        byId("modal-error").textContent = err
        return
      }
      opts.onSubmit(out)
      closeModal()
    })
  }

  function openTextModal(title, text, note) {
    const root = byId("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${esc(title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <textarea id="modal-text" class="form-textarea" rows="12" readonly>${esc(text)}</textarea>
        ${note ? `<div class="form-hint" style="margin-top:6px;">${esc(note)}</div>` : ""}
        <div class="btn-row" style="margin-top:14px;">
          <button type="button" class="btn btn-primary" id="modal-copy-btn">文面をコピー</button>
          <button type="button" class="btn" id="modal-cancel-btn">閉じる</button>
        </div>
      </div>`
    byId("modal-close-btn").addEventListener("click", closeModal)
    byId("modal-cancel-btn").addEventListener("click", closeModal)
    byId("modal-copy-btn").addEventListener("click", () =>
      copyToClipboard(text, "文面をコピーしました"),
    )
  }

  const ACTIONS = {}

  // ======== ドメイン：請求書発行・入金消込ボード（freee請求書代替） ========
  const STATUS = {
    draft: { label: "下書き", cls: "badge-muted" },
    sent: { label: "送付済（入金待ち）", cls: "badge-info" },
    paid: { label: "入金済", cls: "badge-success" },
    void: { label: "取消", cls: "badge-danger" },
  }
  const TAX_LABEL = { 10: "10%", 8: "8%（軽減）", 0: "非課税・不課税" }
  const ROUNDING_LABEL = { floor: "切り捨て", round: "四捨五入", ceil: "切り上げ" }

  const DATA_TEXT = {
    csv: "請求書一覧・入金明細を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。会計ソフトへの取り込み前の確認用にご利用ください。",
    json: "請求書・取引先・入金明細・発行者情報をまとめてJSON形式で保存・復元できます。",
    sample:
      "サンプルの取引先6社・請求書10件・入金明細4件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。",
    sampleConfirm: "現在の請求書・取引先データをサンプルで上書き復元しますか？",
    resetConfirm:
      "登録されている全請求書・取引先・入金明細を0件に初期化しますか？この操作は元に戻せません。",
  }

  function sampleCustomers() {
    const mk = (id, name, addr, mail, days, note) => ({
      id,
      name,
      address: addr,
      email: mail,
      payDays: days,
      note,
    })
    return [
      mk(
        "c1",
        "サンプル商事株式会社",
        "東京都千代田区サンプル1-2-3",
        "keiri@sample-shoji.example",
        30,
        "月末締め翌月末払い",
      ),
      mk("c2", "デモ工業株式会社", "大阪府大阪市デモ区4-5-6", "ap@demo-kogyo.example", 30, ""),
      mk(
        "c3",
        "テスト設計事務所",
        "愛知県名古屋市テスト区7-8-9",
        "info@test-sekkei.example",
        14,
        "少額・短サイト",
      ),
      mk(
        "c4",
        "モデル食品株式会社",
        "福岡県福岡市モデル区1-1-1",
        "pay@model-food.example",
        45,
        "軽減税率の品目あり",
      ),
      mk(
        "c5",
        "ダミー不動産管理",
        "北海道札幌市ダミー区2-2-2",
        "account@dummy-fudosan.example",
        30,
        "",
      ),
      mk(
        "c6",
        "仮名クリニック",
        "宮城県仙台市カメイ区3-3-3",
        "jimu@kamei-clinic.example",
        14,
        "入金が遅れがち",
      ),
    ]
  }

  function sampleInvoices() {
    const t = todayIso()
    const it = (name, qty, unit, price, rate) => ({ name, qty, unit, price, taxRate: rate })
    const mk = (n, cid, title, issueOff, dueOff, items, status, paidOff, memo) => ({
      id: `i${n}`,
      no: `INV-${t.slice(0, 4)}${t.slice(5, 7)}-${String(n).padStart(3, "0")}`,
      customerId: cid,
      title,
      issueDate: addDays(t, issueOff),
      dueDate: addDays(t, dueOff),
      items,
      status,
      paidAt: status === "paid" ? addDays(t, paidOff) : "",
      memo,
    })
    return [
      mk(
        1,
        "c1",
        "11月分 業務委託費",
        -38,
        -8,
        [it("業務委託費（11月分）", 1, "式", 350000, 10), it("交通費実費", 1, "式", 12400, 10)],
        "sent",
        0,
        "期日超過・督促対象",
      ),
      mk(
        2,
        "c2",
        "システム保守（12月分）",
        -9,
        21,
        [it("システム保守", 1, "月", 88000, 10)],
        "sent",
        0,
        "",
      ),
      mk(
        3,
        "c3",
        "設計図面作成",
        -20,
        -6,
        [it("図面作成", 12, "枚", 9800, 10), it("修正対応", 3, "時間", 6000, 10)],
        "sent",
        0,
        "期日超過",
      ),
      mk(
        4,
        "c4",
        "お歳暮ギフトセット",
        -5,
        40,
        [it("ギフトセット（食品・8%）", 30, "個", 3240, 8), it("包装・熨斗代", 30, "個", 220, 10)],
        "sent",
        0,
        "軽減税率あり",
      ),
      mk(
        5,
        "c5",
        "管理業務委託料 11月分",
        -41,
        -11,
        [it("管理業務委託料", 1, "月", 120000, 10)],
        "paid",
        -9,
        "",
      ),
      mk(
        6,
        "c1",
        "10月分 業務委託費",
        -68,
        -38,
        [it("業務委託費（10月分）", 1, "式", 350000, 10)],
        "paid",
        -36,
        "",
      ),
      mk(
        7,
        "c6",
        "健康診断システム導入支援",
        -16,
        -2,
        [it("導入支援", 8, "時間", 12000, 10), it("設定費", 1, "式", 30000, 10)],
        "sent",
        0,
        "期日超過",
      ),
      mk(
        8,
        "c2",
        "システム保守（11月分）",
        -39,
        -9,
        [it("システム保守", 1, "月", 88000, 10)],
        "paid",
        -7,
        "",
      ),
      mk(
        9,
        "c3",
        "見積確認用 追加図面",
        -1,
        13,
        [it("追加図面", 4, "枚", 9800, 10)],
        "draft",
        0,
        "送付前の下書き",
      ),
      mk(
        10,
        "c4",
        "サンプル品の配送",
        -22,
        23,
        [it("サンプル食品（8%）", 10, "箱", 2400, 8), it("送料", 1, "式", 1800, 10)],
        "void",
        0,
        "条件変更のため取消",
      ),
    ]
  }

  function sampleSettings() {
    return {
      issuerName: "サンプル合同会社",
      issuerInvoiceNo: "T1234567890123",
      issuerAddress: "東京都港区サンプル1-1-1",
      bankInfo: "サンプル銀行 本店 普通 1234567 サンプル（ゴウ）",
      rounding: "floor",
      dunningTemplate:
        "{customer} 御中\n\nいつもお世話になっております。\n請求書 {no}（{amount}／支払期限 {due}）につきまして、本日時点でご入金の確認がとれておりません。\n行き違いでご入金済みの場合は、何卒ご容赦ください。\n\nお手数ですが、ご確認のうえ{pay_hint}のご対応をお願い申し上げます。\n\n{issuer}",
    }
  }

  function createDefaultState() {
    return {
      activeTab: "invoices",
      customers: sampleCustomers(),
      invoices: sampleInvoices(),
      payments: samplePayments(),
      editor: null,
      settings: sampleSettings(),
      filters: { invQuery: "", invStatus: "all" },
    }
  }

  function samplePayments() {
    const t = todayIso()
    return [
      {
        id: "p1",
        date: addDays(t, -9),
        payer: "ダミーフドウサンカンリ",
        amountYen: 132000,
        invoiceId: "i5",
        memo: "11月分 管理委託料",
      },
      {
        id: "p2",
        date: addDays(t, -36),
        payer: "サンプルショウジ（カ",
        amountYen: 385000,
        invoiceId: "i6",
        memo: "",
      },
      {
        id: "p3",
        date: addDays(t, -7),
        payer: "デモコウギョウ（カ",
        amountYen: 96800,
        invoiceId: "i8",
        memo: "",
      },
      {
        id: "p4",
        date: addDays(t, -1),
        payer: "サンプルショウジ（カ",
        amountYen: 96800,
        invoiceId: "",
        memo: "金額が一致する請求書を探す",
      },
    ]
  }

  function isValidState(p) {
    return !!p && Array.isArray(p.invoices) && Array.isArray(p.customers)
  }

  function resetAllData() {
    state.customers = []
    state.invoices = []
    state.payments = []
    state.editor = null
  }

  function customerOf(id) {
    return state.customers.find((c) => c.id === id)
  }

  function roundBy(v, mode) {
    if (mode === "ceil") return Math.ceil(v)
    if (mode === "round") return Math.round(v)
    return Math.floor(v)
  }

  // 税率ごとに1回だけ端数処理（適格請求書の考え方）
  function calcInvoice(inv) {
    const by = { 10: 0, 8: 0, 0: 0 }
    ;(inv.items || []).forEach((it) => {
      by[it.taxRate] =
        (by[it.taxRate] || 0) + Math.round((Number(it.qty) || 0) * (Number(it.price) || 0))
    })
    const mode = state.settings.rounding
    const tax10 = roundBy(by[10] * 0.1, mode)
    const tax8 = roundBy(by[8] * 0.08, mode)
    const subtotal = by[10] + by[8] + by[0]
    return { by, tax10, tax8, subtotal, tax: tax10 + tax8, total: subtotal + tax10 + tax8 }
  }

  function isOverdue(inv) {
    return inv.status === "sent" && inv.dueDate < todayIso()
  }

  function invTotal(inv) {
    return calcInvoice(inv).total
  }

  function sumOf(arr) {
    return arr.reduce((s, i) => s + invTotal(i), 0)
  }

  // ---- タブ1：請求書一覧 ----
  function renderInvoicesTab() {
    const panel = byId("tab-invoices")
    const t = todayIso()
    const thisMonth = monthKeyOf(t)
    const issuedMonth = state.invoices.filter(
      (i) => i.status !== "draft" && i.status !== "void" && monthKeyOf(i.issueDate) === thisMonth,
    )
    const unpaid = state.invoices.filter((i) => i.status === "sent")
    const overdue = state.invoices.filter(isOverdue)
    const paidMonth = state.invoices.filter(
      (i) => i.status === "paid" && monthKeyOf(i.paidAt) === thisMonth,
    )
    const q = (state.filters.invQuery || "").trim().toLowerCase()
    const st = state.filters.invStatus || "all"
    const visible = state.invoices
      .filter((i) => {
        if (st === "overdue") return isOverdue(i)
        if (st !== "all" && i.status !== st) return false
        if (!q) return true
        const c = customerOf(i.customerId)
        return `${i.no} ${i.title} ${c ? c.name : ""}`.toLowerCase().includes(q)
      })
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate))

    const rows = visible.map((i) => {
      const c = customerOf(i.customerId)
      const meta = STATUS[i.status] || STATUS.draft
      const acts = [actionBtn("inv-preview", i.id, "表示・印刷", "btn-primary")]
      if (i.status === "draft") acts.push(actionBtn("inv-send", i.id, "送付済にする", "btn-accent"))
      if (i.status === "sent")
        acts.push(actionBtn("inv-markpaid", i.id, "入金済にする", "btn-success"))
      acts.push(actionBtn("inv-edit", i.id, "編集"))
      acts.push(actionBtn("inv-copy", i.id, "複製"))
      acts.push(actionBtn("inv-delete", i.id, "削除"))
      return [
        `<strong>${esc(i.no)}</strong><br><span class="form-hint">${esc(i.issueDate)} 発行</span>`,
        `${esc(c ? c.name : "（未設定）")}<br><span class="form-hint">${esc(i.title)}</span>`,
        yen(invTotal(i)),
        `${esc(i.dueDate)}${isOverdue(i) ? `<br>${badge(`${diffDays(i.dueDate, t)}日超過`, "badge-danger")}` : ""}`,
        badge(meta.label, meta.cls),
        `<div class="btn-row">${acts.join("")}</div>`,
      ]
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">今月の請求額（税込）</div><div class="kpi-value primary">${yen(sumOf(issuedMonth))}</div><div class="kpi-sub">${issuedMonth.length}件発行</div></div>
        <div class="kpi-card"><div class="kpi-label">未入金の残高</div><div class="kpi-value">${yen(sumOf(unpaid))}</div><div class="kpi-sub">${unpaid.length}件</div></div>
        <div class="kpi-card"><div class="kpi-label">支払期限超過</div><div class="kpi-value ${overdue.length ? "danger" : "success"}">${yen(sumOf(overdue))}</div><div class="kpi-sub">${overdue.length}件</div></div>
        <div class="kpi-card"><div class="kpi-label">今月の入金済</div><div class="kpi-value success">${yen(sumOf(paidMonth))}</div><div class="kpi-sub">${paidMonth.length}件</div></div>
      </div>
      ${overdue.length ? `<div class="alert-box danger"><strong>入金遅れアラート：</strong>支払期限を過ぎても入金が確認できていない請求書が <strong>${overdue.length}件</strong> あります。「入金消込・督促」タブで督促文を作れます。</div>` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">請求書一覧</h2>
            <p class="card-subtitle">発行した請求書の状態（下書き・送付済・入金済）と入金期限を一覧で管理します。</p>
          </div>
          <button type="button" class="btn btn-primary" data-act="inv-new">＋ 請求書を作成</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="inv-search" class="form-input" data-filter="invQuery" placeholder="請求番号・取引先・件名で検索..." value="${esc(state.filters.invQuery)}" />
          <select id="inv-status" class="form-select" data-filter="invStatus">
            <option value="all" ${st === "all" ? "selected" : ""}>すべての状態</option>
            <option value="overdue" ${st === "overdue" ? "selected" : ""}>期限超過のみ</option>
            ${Object.keys(STATUS)
              .map(
                (k) =>
                  `<option value="${k}" ${st === k ? "selected" : ""}>${STATUS[k].label}</option>`,
              )
              .join("")}
          </select>
        </div>
        ${table([{ label: "請求番号" }, { label: "取引先・件名" }, { label: "請求額（税込）", right: true }, { label: "支払期限" }, { label: "状態" }, { label: "操作" }], rows, "「＋ 請求書を作成」から登録してください。")}
      </div>`
  }

  function setInvoiceStatus(id, status, msg) {
    const i = state.invoices.find((x) => x.id === id)
    if (!i) return
    i.status = status
    i.paidAt = status === "paid" ? todayIso() : ""
    persistState()
    rerenderActive()
    showToast(msg)
  }

  ACTIONS["inv-send"] = (id) => setInvoiceStatus(id, "sent", "送付済にしました（入金待ち）")
  ACTIONS["inv-markpaid"] = (id) => setInvoiceStatus(id, "paid", "入金済にしました")
  ACTIONS["inv-delete"] = (id) => {
    if (!window.confirm("この請求書を削除しますか？")) return
    state.invoices = state.invoices.filter((i) => i.id !== id)
    state.payments.forEach((p) => {
      if (p.invoiceId === id) p.invoiceId = ""
    })
    persistState()
    rerenderActive()
    showToast("請求書を削除しました")
  }
  ACTIONS["inv-new"] = () => {
    startEditor(null)
  }
  ACTIONS["inv-edit"] = (id) => startEditor(id)
  ACTIONS["inv-copy"] = (id) => {
    const src = state.invoices.find((i) => i.id === id)
    if (!src) return
    const copy = JSON.parse(JSON.stringify(src))
    copy.id = ""
    copy.no = nextInvoiceNo()
    copy.status = "draft"
    copy.paidAt = ""
    copy.issueDate = todayIso()
    const c = customerOf(copy.customerId)
    copy.dueDate = addDays(copy.issueDate, c ? c.payDays : 30)
    state.editor = copy
    switchTab("editor")
    showToast("複製しました。内容を確認して保存してください")
  }
  ACTIONS["inv-preview"] = (id) => {
    const i = state.invoices.find((x) => x.id === id)
    if (i) printInvoice(i)
  }

  function nextInvoiceNo() {
    const t = todayIso()
    const prefix = `INV-${t.slice(0, 4)}${t.slice(5, 7)}-`
    const used = state.invoices.filter((i) => i.no.startsWith(prefix)).length
    return `${prefix}${String(used + 1).padStart(3, "0")}`
  }

  // ---- タブ2：請求書作成 ----
  function buildNewEditor() {
    const c = state.customers[0]
    const t = todayIso()
    return {
      id: "",
      no: nextInvoiceNo(),
      customerId: c.id,
      title: "12月分 システム保守（記入例）",
      issueDate: t,
      dueDate: addDays(t, c.payDays),
      items: [
        { name: "システム保守（月額）", qty: 1, unit: "月", price: 88000, taxRate: 10 },
        { name: "資料用 書籍（軽減税率の例）", qty: 2, unit: "冊", price: 1500, taxRate: 8 },
      ],
      status: "draft",
      paidAt: "",
      memo: "",
    }
  }

  function startEditor(id) {
    if (!state.customers.length) {
      showToast("先に取引先を1件登録してください（請求書作成タブの「取引先を追加」）。")
      switchTab("editor")
      return
    }
    state.editor = id
      ? JSON.parse(JSON.stringify(state.invoices.find((i) => i.id === id)))
      : buildNewEditor()
    switchTab("editor")
  }

  function invoiceSheetHtml(inv) {
    const c = customerOf(inv.customerId)
    const calc = calcInvoice(inv)
    const s = state.settings
    const lines = (inv.items || [])
      .map(
        (it) =>
          `<tr><td>${esc(it.name)}</td><td class="text-right">${esc(it.qty)}${esc(it.unit)}</td><td class="text-right">${yen(it.price)}</td><td>${esc(TAX_LABEL[it.taxRate] || "")}</td><td class="text-right">${yen(Math.round((Number(it.qty) || 0) * (Number(it.price) || 0)))}</td></tr>`,
      )
      .join("")
    return `
      <div class="invoice-sheet">
        <div class="invoice-head">
          <h3>請求書</h3>
          <div class="invoice-meta">請求番号：${esc(inv.no)}<br>発行日：${esc(inv.issueDate)}<br>支払期限：${esc(inv.dueDate)}</div>
        </div>
        <div class="invoice-parties">
          <div><strong>${esc(c ? c.name : "（取引先未設定）")} 御中</strong><br><span class="form-hint">${esc(c ? c.address : "")}</span></div>
          <div class="invoice-issuer"><strong>${esc(s.issuerName)}</strong><br>登録番号：${esc(s.issuerInvoiceNo || "（未設定）")}<br>${esc(s.issuerAddress)}</div>
        </div>
        <p class="invoice-title">件名：${esc(inv.title || "（件名未入力）")}</p>
        <p class="invoice-total">ご請求金額（税込）　<strong>${yen(calc.total)}</strong></p>
        <div class="table-scroll"><table class="data-table"><thead><tr><th>品名</th><th class="text-right">数量</th><th class="text-right">単価</th><th>税率</th><th class="text-right">金額（税抜）</th></tr></thead><tbody>${lines}</tbody></table></div>
        <div class="invoice-tax">
          <div>10%対象 ${yen(calc.by[10])}／消費税 ${yen(calc.tax10)}</div>
          <div>8%（軽減）対象 ${yen(calc.by[8])}／消費税 ${yen(calc.tax8)}</div>
          <div>非課税・不課税 ${yen(calc.by[0])}</div>
          <div>小計 ${yen(calc.subtotal)}　消費税合計 ${yen(calc.tax)}　<strong>合計 ${yen(calc.total)}</strong></div>
          <div class="form-hint">消費税の端数処理：税率ごとに1回・${esc(ROUNDING_LABEL[s.rounding] || "")}</div>
        </div>
        <p class="invoice-bank">お振込先：${esc(s.bankInfo)}</p>
        ${inv.memo ? `<p class="invoice-bank">備考：${esc(inv.memo)}</p>` : ""}
      </div>`
  }

  function printInvoice(inv) {
    let root = byId("print-root")
    if (!root) {
      root = document.createElement("div")
      root.id = "print-root"
      document.body.appendChild(root)
    }
    root.innerHTML = invoiceSheetHtml(inv)
    document.body.classList.add("printing-invoice")
    const done = () => {
      document.body.classList.remove("printing-invoice")
      window.removeEventListener("afterprint", done)
    }
    window.addEventListener("afterprint", done)
    window.print()
  }

  function renderEditorTab() {
    const panel = byId("tab-editor")
    const ed = state.editor
    const s = state.settings
    const custRows = state.customers.map((c) => [
      `<strong>${esc(c.name)}</strong><br><span class="form-hint">${esc(c.address)}</span>`,
      `${esc(c.email)}`,
      `${esc(c.payDays)}日`,
      `<div class="btn-row">${actionBtn("cus-edit", c.id, "編集")}${actionBtn("cus-delete", c.id, "削除")}</div>`,
    ])
    const issuerCard = `
      <div class="card">
        <h2 class="card-title">発行者情報（自社）</h2>
        <p class="card-subtitle">請求書の右上に表示される自社情報です。適格請求書の登録番号は「T＋13桁」で入力します。</p>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="iss-name">会社名・屋号</label><input id="iss-name" class="form-input" data-issuer="issuerName" value="${esc(s.issuerName)}" /></div>
          <div class="form-group"><label class="form-label" for="iss-no">登録番号</label><input id="iss-no" class="form-input" data-issuer="issuerInvoiceNo" value="${esc(s.issuerInvoiceNo)}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="iss-addr">住所</label><input id="iss-addr" class="form-input" data-issuer="issuerAddress" value="${esc(s.issuerAddress)}" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="iss-bank">振込先</label><input id="iss-bank" class="form-input" data-issuer="bankInfo" value="${esc(s.bankInfo)}" /></div>
          <div class="form-group"><label class="form-label" for="iss-round">消費税の端数処理</label><select id="iss-round" class="form-select" data-issuer="rounding">${Object.keys(
            ROUNDING_LABEL,
          )
            .map(
              (k) =>
                `<option value="${k}" ${s.rounding === k ? "selected" : ""}>${ROUNDING_LABEL[k]}</option>`,
            )
            .join("")}</select></div>
        </div>
      </div>`
    const custCard = `
      <div class="card">
        <div class="card-header"><div><h2 class="card-title">取引先</h2><p class="card-subtitle">請求先ごとに住所・メール・支払サイト（日数）を登録します。</p></div><button type="button" class="btn btn-primary btn-sm" data-act="cus-add">＋ 取引先を追加</button></div>
        ${table([{ label: "取引先" }, { label: "メール" }, { label: "支払サイト" }, { label: "操作" }], custRows, "取引先を追加してください。")}
      </div>`
    if (!ed) {
      panel.innerHTML = `
        <div class="card">
          <h2 class="card-title">請求書を作成する</h2>
          <p class="card-subtitle">下のボタンから新しい請求書を作成します。既存の請求書は一覧の「編集」「複製」から開けます。</p>
          <div class="btn-row" style="margin-top:12px;"><button type="button" class="btn btn-primary" data-act="inv-new">＋ 新しい請求書を作成</button></div>
        </div>
        ${custCard}${issuerCard}`
      return
    }
    const itemRows = ed.items
      .map(
        (it, idx) => `
        <div class="record-item">
          <div class="form-group"><label class="form-label" for="ed-name-${idx}">品名</label><input id="ed-name-${idx}" class="form-input" data-ed="item-name" data-idx="${idx}" value="${esc(it.name)}" placeholder="例：システム保守" /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="ed-qty-${idx}">数量</label><input id="ed-qty-${idx}" class="form-input" type="number" inputmode="decimal" min="0" step="any" data-ed="item-qty" data-idx="${idx}" value="${esc(it.qty)}" /></div>
            <div class="form-group"><label class="form-label" for="ed-unit-${idx}">単位</label><input id="ed-unit-${idx}" class="form-input" data-ed="item-unit" data-idx="${idx}" value="${esc(it.unit)}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="ed-price-${idx}">単価（税抜・円）</label><input id="ed-price-${idx}" class="form-input" type="number" inputmode="numeric" min="0" step="any" data-ed="item-price" data-idx="${idx}" value="${esc(it.price)}" /></div>
            <div class="form-group"><label class="form-label" for="ed-rate-${idx}">税率</label><select id="ed-rate-${idx}" class="form-select" data-ed="item-rate" data-idx="${idx}">${[10, 8, 0].map((k) => `<option value="${k}" ${Number(it.taxRate) === k ? "selected" : ""}>${TAX_LABEL[k]}</option>`).join("")}</select></div>
          </div>
          <div class="btn-row"><button type="button" class="btn btn-sm btn-danger" data-act="ed-remove-line" data-id="${idx}">この明細を削除</button></div>
        </div>`,
      )
      .join("")
    panel.innerHTML = `
      <div class="card">
        <div class="card-header"><div><h2 class="card-title">${ed.id ? "請求書を編集" : "新しい請求書を作成"}</h2><p class="card-subtitle">入力内容は下のプレビューにその場で反映されます。税率ごとの消費税は自動計算されます。</p></div></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="ed-no">請求番号</label><input id="ed-no" class="form-input" data-ed="no" value="${esc(ed.no)}" /></div>
          <div class="form-group"><label class="form-label" for="ed-customer">取引先</label><select id="ed-customer" class="form-select" data-ed="customer">${state.customers.map((c) => `<option value="${c.id}" ${c.id === ed.customerId ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
        </div>
        <div class="form-group"><label class="form-label" for="ed-title">件名</label><input id="ed-title" class="form-input" data-ed="title" value="${esc(ed.title)}" placeholder="例：12月分 システム保守" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="ed-issue">発行日</label><input id="ed-issue" class="form-input" type="date" data-ed="issue" value="${esc(ed.issueDate)}" /></div>
          <div class="form-group"><label class="form-label" for="ed-due">支払期限</label><input id="ed-due" class="form-input" type="date" data-ed="due" value="${esc(ed.dueDate)}" /></div>
        </div>
        <h3 class="card-title" style="margin-top:12px;">明細</h3>
        <div class="record-list">${itemRows}</div>
        <div class="btn-row" style="margin:10px 0;"><button type="button" class="btn btn-sm" data-act="ed-add-line">＋ 明細を追加</button></div>
        <div class="form-group"><label class="form-label" for="ed-memo">備考</label><textarea id="ed-memo" class="form-textarea" rows="2" data-ed="memo">${esc(ed.memo)}</textarea></div>
        <div class="btn-row" style="margin-top:12px;">
          <button type="button" class="btn btn-primary" data-act="ed-save">保存して一覧へ</button>
          <button type="button" class="btn btn-accent" data-act="ed-print">印刷／PDF保存</button>
          <button type="button" class="btn" data-act="ed-cancel">破棄して戻る</button>
        </div>
      </div>
      <div id="ed-preview">${invoiceSheetHtml(ed)}</div>
      ${custCard}${issuerCard}`
  }

  function refreshPreview() {
    const box = byId("ed-preview")
    if (box && state.editor) box.innerHTML = invoiceSheetHtml(state.editor)
  }

  function onFieldInput(el) {
    const issuer = el.getAttribute && el.getAttribute("data-issuer")
    if (issuer) {
      state.settings[issuer] = el.value
      persistState()
      refreshPreview()
      return
    }
    const ed = el.getAttribute && el.getAttribute("data-ed")
    if (!ed || !state.editor) return
    const idx = Number(el.getAttribute("data-idx"))
    const e = state.editor
    if (ed === "no") e.no = el.value
    else if (ed === "title") e.title = el.value
    else if (ed === "memo") e.memo = el.value
    else if (ed === "issue") e.issueDate = el.value
    else if (ed === "due") e.dueDate = el.value
    else if (ed === "item-name") e.items[idx].name = el.value
    else if (ed === "item-unit") e.items[idx].unit = el.value
    else if (ed === "item-qty") e.items[idx].qty = Number(el.value) || 0
    else if (ed === "item-price") e.items[idx].price = Number(el.value) || 0
    else return
    refreshPreview()
  }

  function onFieldChange(el) {
    const issuer = el.getAttribute && el.getAttribute("data-issuer")
    if (issuer === "rounding") {
      state.settings.rounding = el.value
      persistState()
      refreshPreview()
      return
    }
    const ed = el.getAttribute && el.getAttribute("data-ed")
    if (!ed || !state.editor) return
    const idx = Number(el.getAttribute("data-idx"))
    if (ed === "item-rate") {
      state.editor.items[idx].taxRate = Number(el.value)
      refreshPreview()
    } else if (ed === "customer") {
      state.editor.customerId = el.value
      const c = customerOf(el.value)
      if (c) state.editor.dueDate = addDays(state.editor.issueDate || todayIso(), c.payDays)
      renderEditorTab()
    } else if (ed === "issue") {
      const c = customerOf(state.editor.customerId)
      if (c) state.editor.dueDate = addDays(el.value || todayIso(), c.payDays)
      renderEditorTab()
    }
  }

  ACTIONS["ed-add-line"] = () => {
    if (!state.editor) return
    state.editor.items.push({ name: "", qty: 1, unit: "式", price: 0, taxRate: 10 })
    renderEditorTab()
  }
  ACTIONS["ed-remove-line"] = (idx) => {
    if (!state.editor) return
    if (state.editor.items.length <= 1) {
      showToast("明細は最低1行必要です。")
      return
    }
    state.editor.items.splice(Number(idx), 1)
    renderEditorTab()
  }
  ACTIONS["ed-cancel"] = () => {
    state.editor = null
    switchTab("invoices")
  }
  ACTIONS["ed-print"] = () => {
    if (state.editor) printInvoice(state.editor)
  }
  ACTIONS["ed-save"] = () => {
    const e = state.editor
    if (!e) return
    if (!e.title.trim()) {
      showToast("件名を入力してください。")
      return
    }
    if (calcInvoice(e).total <= 0) {
      showToast("金額が0円です。明細の数量・単価を入力してください。")
      return
    }
    if (e.id) {
      const idx = state.invoices.findIndex((i) => i.id === e.id)
      if (idx >= 0) state.invoices[idx] = e
    } else {
      e.id = uid("i")
      state.invoices.push(e)
    }
    state.editor = null
    showToast("請求書を保存しました")
    switchTab("invoices")
  }

  function openCustomerForm(id) {
    const editing = id ? state.customers.find((c) => c.id === id) : null
    const base = editing || { id: "", name: "", address: "", email: "", payDays: 30, note: "" }
    openForm({
      title: editing ? "取引先を編集" : "取引先を追加",
      fields: [
        { key: "name", label: "取引先名", required: true },
        { key: "address", label: "住所" },
        { key: "email", label: "請求書送付先メール", type: "email" },
        {
          key: "payDays",
          label: "支払サイト（発行日から何日後）",
          type: "number",
          hint: "30と入力すると、発行日の30日後を支払期限の初期値にします。",
        },
        { key: "note", label: "メモ", type: "textarea", rows: 2 },
      ],
      values: base,
      onSubmit: (v) => {
        if (editing) Object.assign(editing, v)
        else state.customers.push({ ...base, ...v, id: uid("c") })
        persistState()
        rerenderActive()
        showToast(editing ? "取引先を更新しました" : "取引先を追加しました")
      },
    })
  }
  ACTIONS["cus-add"] = () => openCustomerForm("")
  ACTIONS["cus-edit"] = (id) => openCustomerForm(id)
  ACTIONS["cus-delete"] = (id) => {
    if (state.invoices.some((i) => i.customerId === id)) {
      showToast("この取引先には請求書が紐づいているため削除できません。")
      return
    }
    if (!window.confirm("この取引先を削除しますか？")) return
    state.customers = state.customers.filter((c) => c.id !== id)
    persistState()
    rerenderActive()
    showToast("取引先を削除しました")
  }

  // ---- タブ3：入金消込・督促 ----
  function openInvoices() {
    return state.invoices.filter((i) => i.status === "sent")
  }

  function renderReconcileTab() {
    const panel = byId("tab-reconcile")
    const t = todayIso()
    const open = openInvoices()
    const unmatched = state.payments.filter((p) => !p.invoiceId)
    const overdue = state.invoices
      .filter(isOverdue)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

    const payRows = state.payments
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((p) => {
        const inv = state.invoices.find((i) => i.id === p.invoiceId)
        let cell
        if (inv) {
          cell = `${badge("消込済", "badge-success")}<br><span class="form-hint">${esc(inv.no)}</span>`
        } else {
          const hit = open.find((i) => invTotal(i) === p.amountYen)
          cell = `<select id="sel-${p.id}" class="form-select"><option value="">請求書を選ぶ</option>${open.map((i) => `<option value="${i.id}" ${hit && hit.id === i.id ? "selected" : ""}>${esc(i.no)}（${yen(invTotal(i))}）</option>`).join("")}</select>${hit ? `<div class="form-hint">金額が一致する請求書を選択済みです</div>` : ""}`
        }
        return [
          esc(p.date),
          `${esc(p.payer)}<br><span class="form-hint">${esc(p.memo)}</span>`,
          yen(p.amountYen),
          cell,
          `<div class="btn-row">${inv ? actionBtn("pay-unmatch", p.id, "消込を取消") : actionBtn("pay-match", p.id, "消込する", "btn-success")}${actionBtn("pay-delete", p.id, "削除")}</div>`,
        ]
      })

    const overdueRows = overdue.map((i) => {
      const c = customerOf(i.customerId)
      return [
        `<strong>${esc(i.no)}</strong>`,
        esc(c ? c.name : ""),
        yen(invTotal(i)),
        `${esc(i.dueDate)}<br>${badge(`${diffDays(i.dueDate, t)}日超過`, "badge-danger")}`,
        `<div class="btn-row">${actionBtn("dun-make", i.id, "督促文を作る", "btn-accent")}</div>`,
      ]
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">入金待ちの請求書</div><div class="kpi-value primary">${open.length}件</div><div class="kpi-sub">${yen(sumOf(open))}</div></div>
        <div class="kpi-card"><div class="kpi-label">未消込の入金明細</div><div class="kpi-value ${unmatched.length ? "warning" : "success"}">${unmatched.length}件</div><div class="kpi-sub">${yen(unmatched.reduce((s, p) => s + p.amountYen, 0))}</div></div>
        <div class="kpi-card"><div class="kpi-label">期限超過の請求書</div><div class="kpi-value ${overdue.length ? "danger" : "success"}">${overdue.length}件</div><div class="kpi-sub">${yen(sumOf(overdue))}</div></div>
        <div class="kpi-card"><div class="kpi-label">入金明細 登録数</div><div class="kpi-value">${state.payments.length}件</div><div class="kpi-sub">CSV出力で確認可</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">入金明細と消込</h2><p class="card-subtitle">銀行の入金明細を手入力し、請求書と1件ずつ消し込みます。金額が一致する請求書は自動で候補になります。</p></div>
          <div class="btn-row"><button type="button" class="btn btn-sm btn-accent" data-act="pay-auto">金額一致を一括消込</button><button type="button" class="btn btn-sm btn-primary" data-act="pay-add">＋ 入金を追加</button></div>
        </div>
        ${table([{ label: "入金日" }, { label: "振込人名義" }, { label: "入金額", right: true }, { label: "消込先" }, { label: "操作" }], payRows, "入金明細を追加してください。")}
      </div>
      <div class="card">
        <h2 class="card-title">期限超過の請求書と督促文</h2>
        <p class="card-subtitle">支払期限を過ぎた請求書の督促文面を、取引先名・金額・期限を差し込んで作成します（メールの自動送信は行いません）。</p>
        ${table([{ label: "請求番号" }, { label: "取引先" }, { label: "請求額", right: true }, { label: "支払期限" }, { label: "操作" }], overdueRows, "期限超過の請求書はありません。")}
      </div>
      <div class="card">
        <h2 class="card-title">督促文のテンプレート</h2>
        <p class="card-subtitle">差し込み項目：{customer} {no} {amount} {due} {pay_hint} {issuer}</p>
        <div class="form-group"><textarea id="dun-template" class="form-textarea" rows="9" data-template="1">${esc(state.settings.dunningTemplate)}</textarea></div>
      </div>`
  }

  ACTIONS["pay-add"] = () => {
    openForm({
      title: "入金明細を追加",
      fields: [
        { key: "date", label: "入金日", type: "date", half: true },
        { key: "amountYen", label: "入金額（円）", type: "number", required: true, half: true },
        { key: "payer", label: "振込人名義", required: true },
        { key: "memo", label: "メモ" },
      ],
      values: { date: todayIso(), amountYen: 0, payer: "", memo: "" },
      validate: (v) => (v.amountYen <= 0 ? "入金額は1円以上で入力してください。" : ""),
      onSubmit: (v) => {
        state.payments.push({ id: uid("p"), invoiceId: "", ...v })
        persistState()
        rerenderActive()
        showToast("入金明細を追加しました")
      },
    })
  }
  ACTIONS["pay-delete"] = (id) => {
    if (!window.confirm("この入金明細を削除しますか？")) return
    state.payments = state.payments.filter((p) => p.id !== id)
    persistState()
    rerenderActive()
    showToast("入金明細を削除しました")
  }
  function matchPayment(p, inv) {
    p.invoiceId = inv.id
    inv.status = "paid"
    inv.paidAt = p.date
  }
  ACTIONS["pay-match"] = (id) => {
    const p = state.payments.find((x) => x.id === id)
    const sel = byId(`sel-${id}`)
    if (!p || !sel || !sel.value) {
      showToast("消込する請求書を選んでください。")
      return
    }
    const inv = state.invoices.find((i) => i.id === sel.value)
    if (!inv) return
    const diff = p.amountYen - invTotal(inv)
    matchPayment(p, inv)
    persistState()
    rerenderActive()
    showToast(
      diff === 0
        ? "消込しました（入金済）"
        : `消込しました。差額 ${yen(Math.abs(diff))} は手数料等か確認してください`,
    )
  }
  ACTIONS["pay-unmatch"] = (id) => {
    const p = state.payments.find((x) => x.id === id)
    if (!p) return
    const inv = state.invoices.find((i) => i.id === p.invoiceId)
    if (inv) {
      inv.status = "sent"
      inv.paidAt = ""
    }
    p.invoiceId = ""
    persistState()
    rerenderActive()
    showToast("消込を取り消しました")
  }
  ACTIONS["pay-auto"] = () => {
    let n = 0
    state.payments
      .filter((p) => !p.invoiceId)
      .forEach((p) => {
        const hit = openInvoices().find((i) => invTotal(i) === p.amountYen)
        if (hit) {
          matchPayment(p, hit)
          n++
        }
      })
    persistState()
    rerenderActive()
    showToast(n ? `${n}件を金額一致で消し込みました` : "金額が一致する請求書は見つかりませんでした")
  }
  ACTIONS["dun-make"] = (id) => {
    const i = state.invoices.find((x) => x.id === id)
    if (!i) return
    const c = customerOf(i.customerId)
    const text = state.settings.dunningTemplate
      .replace(/\{customer\}/g, c ? c.name : "")
      .replace(/\{no\}/g, i.no)
      .replace(/\{amount\}/g, yen(invTotal(i)))
      .replace(/\{due\}/g, i.dueDate)
      .replace(/\{pay_hint\}/g, "お振込み")
      .replace(/\{issuer\}/g, state.settings.issuerName)
    openTextModal(
      "督促文（コピーして使えます）",
      text,
      "メール送信はこの画面からは行われません。内容を確認のうえ、ご自身のメールソフトで送ってください。",
    )
  }

  // ---- 共通：タブ・CSV ----
  const TABS = [
    { id: "invoices", render: renderInvoicesTab },
    {
      id: "editor",
      render: () => {
        if (!state.editor && state.activeTab === "editor" && state.customers.length) {
          state.editor = buildNewEditor()
        }
        renderEditorTab()
      },
    },
    { id: "reconcile", render: renderReconcileTab },
    { id: "data", render: () => renderDataTab() },
  ]

  document.addEventListener("input", (e) => {
    if (e.target && e.target.getAttribute && e.target.getAttribute("data-template")) {
      state.settings.dunningTemplate = e.target.value
      persistState()
    }
  })

  const CSV_EXPORTS = [
    {
      id: "invoices",
      label: "請求書一覧CSV",
      file: "invoices",
      build: () => ({
        headers: [
          "請求番号",
          "取引先",
          "件名",
          "発行日",
          "支払期限",
          "税抜小計",
          "10%対象",
          "10%消費税",
          "8%対象",
          "8%消費税",
          "税込合計",
          "状態",
          "入金日",
          "備考",
        ],
        rows: state.invoices.map((i) => {
          const c = customerOf(i.customerId)
          const k = calcInvoice(i)
          return [
            i.no,
            c ? c.name : "",
            i.title,
            i.issueDate,
            i.dueDate,
            k.subtotal,
            k.by[10],
            k.tax10,
            k.by[8],
            k.tax8,
            k.total,
            (STATUS[i.status] || {}).label || i.status,
            i.paidAt,
            i.memo,
          ]
        }),
      }),
    },
    {
      id: "payments",
      label: "入金明細CSV",
      file: "payments",
      build: () => ({
        headers: ["入金日", "振込人名義", "入金額", "消込先請求番号", "メモ"],
        rows: state.payments.map((p) => {
          const inv = state.invoices.find((i) => i.id === p.invoiceId)
          return [p.date, p.payer, p.amountYen, inv ? inv.no : "未消込", p.memo]
        }),
      }),
    },
  ]

  // ---------- 状態の読込・保存 ----------
  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  function mergeState(parsed) {
    const base = createDefaultState()
    return {
      ...base,
      ...parsed,
      filters: { ...base.filters, ...(parsed.filters || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      if (!isValidState(parsed)) return createDefaultState()
      return mergeState(parsed)
    } catch {
      return createDefaultState()
    }
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) db.createObjectStore(FS_STORE_NAME)
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToDb(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function deleteHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch {
      showToast("ブラウザ保存に失敗しました。容量をご確認ください。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
        showToast("PCフォルダへの自動書き込みに失敗しました。再接続してください。")
      }
    }
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) {
      renderStorageBar()
      return
    }
    try {
      const saved = await loadHandleFromDb()
      if (!saved) {
        renderStorageBar()
        return
      }
      dirHandle = saved
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        try {
          const fh = await dirHandle.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (isValidState(parsed)) {
            state = mergeState(parsed)
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // まだ保存ファイルが無い場合は何もしない
        }
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
      folderNeedsReconnect = false
    }
    renderStorageBar()
  }

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
      renderDataTab()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
        renderDataTab()
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await deleteHandleFromDb().catch(() => {})
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存は継続します）")
    renderStorageBar()
    renderDataTab()
  }

  function renderStorageBar() {
    const bar = byId("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")
    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"
    let statusText = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${esc(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`
    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status"><span class="${dotClass}"></span><span>${statusText}</span></div>
        <div class="btn-row">${
          fsSupported
            ? folderConnected
              ? `<button type="button" class="btn btn-sm" data-act="folder-disconnect">フォルダ連携を解除</button>`
              : folderNeedsReconnect
                ? `<button type="button" class="btn btn-sm btn-warning" data-act="folder-reconnect">フォルダを再接続</button><button type="button" class="btn btn-sm" data-act="folder-disconnect">解除</button>`
                : `<button type="button" class="btn btn-sm btn-primary" data-act="folder-connect">PCフォルダ自動保存を設定</button>`
            : `<span style="font-size:0.78rem;">※フォルダ自動保存はChrome/Edge対応</span>`
        }</div>
      </div>`
  }

  ACTIONS["folder-connect"] = connectFolder
  ACTIONS["folder-reconnect"] = reconnectFolder
  ACTIONS["folder-disconnect"] = disconnectFolder
  ACTIONS["folder-save-now"] = async () => {
    await persistState()
    showToast("PCフォルダへ最新データを保存しました")
  }

  // ---------- データ管理タブ（共通） ----------
  function renderDataTab() {
    const panel = byId("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存（File System Access API）</h2>
          <p class="card-subtitle">Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）が使われます。</p>
          <div class="btn-row" style="margin-top:12px;">${
            fsSupported
              ? `<button type="button" class="btn btn-primary btn-sm" data-act="folder-connect">保存フォルダを選ぶ</button>
                 ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" data-act="folder-reconnect">フォルダを再接続</button>` : ""}
                 ${folderConnected ? `<button type="button" class="btn btn-sm" data-act="folder-save-now">今すぐ保存</button>` : ""}
                 ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" data-act="folder-disconnect">連携を解除</button>` : ""}`
              : `<span class="form-hint">現在のブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</span>`
          }</div>
        </div>
        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">${esc(DATA_TEXT.csv)}</p>
          <div class="btn-row" style="margin-top:12px;">${CSV_EXPORTS.map(
            (c, i) =>
              `<button type="button" class="btn ${i === 0 ? "btn-accent" : ""} btn-sm" data-act="csv-export" data-id="${c.id}">${esc(c.label)}</button>`,
          ).join("")}</div>
        </div>
        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">${esc(DATA_TEXT.json)}</p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" data-act="json-export">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>
        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">${esc(DATA_TEXT.sample)}</p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" data-act="sample-restore">サンプルを復元</button>
            <button type="button" class="btn btn-danger btn-sm" data-act="reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>`
    byId("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!isValidState(parsed)) {
          showToast("有効なバックアップJSONではありません。")
        } else {
          state = mergeState(parsed)
          await persistState()
          renderAll()
          showToast("JSONからデータを復元しました")
        }
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })
  }

  ACTIONS["csv-export"] = (id) => {
    const c = CSV_EXPORTS.find((x) => x.id === id)
    if (!c) return
    const out = c.build()
    downloadCsv(c.file, out.headers, out.rows)
    showToast(`${c.label}をダウンロードしました`)
  }
  ACTIONS["json-export"] = () => {
    downloadFile(
      `${FILE_PREFIX}-backup-${todayIso().replace(/-/g, "")}.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました")
  }
  ACTIONS["sample-restore"] = () => {
    if (!window.confirm(DATA_TEXT.sampleConfirm)) return
    state = createDefaultState()
    persistState()
    renderAll()
    showToast("サンプルデータを復元しました")
  }
  ACTIONS["reset-all"] = () => {
    if (!window.confirm(DATA_TEXT.resetConfirm)) return
    resetAllData()
    persistState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  // ---------- タブ制御・共通イベント ----------
  function renderTab(name) {
    const t = TABS.find((x) => x.id === name)
    if (t) t.render()
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    renderTab(tabName)
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    TABS.forEach((t) => t.render())
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  function rerenderActive(keepFocus) {
    const id = keepFocus && keepFocus.id
    const pos = keepFocus && keepFocus.pos
    renderTab(state.activeTab)
    if (id) {
      const el = byId(id)
      if (el) {
        el.focus()
        if (typeof pos === "number" && el.setSelectionRange) {
          try {
            el.setSelectionRange(pos, pos)
          } catch {
            // number/date 入力は選択範囲を持たない
          }
        }
      }
    }
  }

  byId("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]")
    if (!b) return
    const fn = ACTIONS[b.getAttribute("data-act")]
    if (fn) fn(b.getAttribute("data-id"), b, e)
  })

  document.addEventListener("input", (e) => {
    const el = e.target
    if (typeof onFieldInput === "function") onFieldInput(el)
    const key = el.getAttribute && el.getAttribute("data-filter")
    if (!key) return
    state.filters[key] = el.value
    rerenderActive({ id: el.id, pos: el.selectionStart })
    persistState()
  })

  document.addEventListener("change", (e) => {
    const el = e.target
    const key = el.getAttribute && el.getAttribute("data-filter")
    if (key && el.tagName === "SELECT") {
      state.filters[key] = el.value
      rerenderActive()
      persistState()
    }
    if (typeof onFieldChange === "function") onFieldChange(el)
  })

  renderAll()
  initFolderHandle()
})()
