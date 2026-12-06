;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_mf_saimu_daitai_v1"
  const FS_DB_NAME = "mf-saimu-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "mf-saimu-daitai-data.json"
  const FILE_PREFIX = "mf-saimu"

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

  // ======== ドメイン：支払依頼・承認＆支払予定ボード（MF債務支払代替） ========
  const STATUS = {
    draft: { label: "下書き", cls: "badge-muted" },
    pending: { label: "承認待ち", cls: "badge-warning" },
    approved: { label: "承認済（支払待ち）", cls: "badge-info" },
    rejected: { label: "差戻し", cls: "badge-danger" },
    paid: { label: "支払済", cls: "badge-success" },
  }
  const ACC_LABEL = { ordinary: "普通", current: "当座" }
  const TAX_LABEL = { 10: "10%", 8: "8%（軽減）", 0: "非課税・不課税" }

  const DATA_TEXT = {
    csv: "支払依頼一覧・支払先マスタ・振込データ（簡易形式）を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。",
    json: "支払依頼・支払先マスタ・承認ルール設定をまとめてJSON形式で保存・復元できます。",
    sample:
      "サンプルの支払先8社・支払依頼14件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。",
    sampleConfirm: "現在の支払依頼・支払先データをサンプルで上書き復元しますか？",
    resetConfirm:
      "登録されている全支払先・全支払依頼を0件に初期化しますか？この操作は元に戻せません。",
  }

  function sampleVendors() {
    const mk = (id, name, inv, bank, branch, acc, no, kana, site, fee, note) => ({
      id,
      name,
      invoiceNo: inv,
      bank,
      branch,
      accType: acc,
      accNo: no,
      accName: kana,
      paySite: site,
      feeBearer: fee,
      note,
    })
    return [
      mk(
        "v1",
        "サンプル文具株式会社",
        "T1234567890123",
        "サンプル銀行",
        "本店",
        "ordinary",
        "1234567",
        "サンプルブングカブシキガイシャ",
        "月末締め翌月末払い",
        "them",
        "事務用品。毎月まとめて請求",
      ),
      mk(
        "v2",
        "デモ印刷工房",
        "T2345678901234",
        "デモ信用金庫",
        "中央支店",
        "ordinary",
        "2345678",
        "デモインサツコウボウ",
        "月末締め翌月末払い",
        "them",
        "名刺・パンフレット",
      ),
      mk(
        "v3",
        "テスト運送株式会社",
        "T3456789012345",
        "サンプル銀行",
        "駅前支店",
        "current",
        "0345678",
        "テストウンソウカブシキガイシャ",
        "20日締め翌月10日払い",
        "us",
        "配送費。件数が多い",
      ),
      mk(
        "v4",
        "モデル清掃サービス有限会社",
        "T4567890123456",
        "テスト信用組合",
        "東支店",
        "ordinary",
        "3456789",
        "モデルセイソウサービスユウゲンガイシャ",
        "月末締め翌月末払い",
        "them",
        "オフィス清掃（月額固定）",
      ),
      mk(
        "v5",
        "クラウドデモ株式会社",
        "T5678901234567",
        "ネット銀行サンプル",
        "ひまわり支店",
        "ordinary",
        "4567890",
        "クラウドデモカブシキガイシャ",
        "月末締め翌月25日払い",
        "us",
        "業務SaaS月額",
      ),
      mk(
        "v6",
        "ダミー広告企画",
        "T6789012345678",
        "サンプル銀行",
        "本店",
        "ordinary",
        "5678901",
        "ダミーコウコクキカク",
        "月末締め翌々月10日払い",
        "them",
        "広告運用代行",
      ),
      mk(
        "v7",
        "仮名リース株式会社",
        "T7890123456789",
        "デモ信用金庫",
        "南支店",
        "current",
        "0678901",
        "カメイリースカブシキガイシャ",
        "毎月27日払い（口座振替）",
        "us",
        "複合機リース",
      ),
      mk(
        "v8",
        "フリーランス山田（サンプル）",
        "",
        "テスト信用組合",
        "西支店",
        "ordinary",
        "6789012",
        "ヤマダタロウ",
        "月末締め翌月末払い",
        "them",
        "インボイス未登録の個人事業主",
      ),
    ]
  }

  function sampleRequests() {
    const t = todayIso()
    const mk = (
      n,
      vid,
      title,
      amount,
      rate,
      reqOff,
      dueOff,
      dept,
      req,
      appr,
      status,
      chk,
      stored,
      note,
    ) => ({
      id: `r${n}`,
      no: `PAY-${t.slice(0, 4)}-${String(n).padStart(3, "0")}`,
      vendorId: vid,
      title,
      amountYen: amount,
      taxRate: rate,
      requestDate: addDays(t, reqOff),
      dueDate: addDays(t, dueOff),
      dept,
      requester: req,
      approver: appr,
      status,
      invoiceChecked: chk,
      receiptStored: stored,
      note,
      approvedAt: status === "approved" || status === "paid" ? addDays(t, reqOff + 1) : "",
      paidAt: status === "paid" ? addDays(t, dueOff) : "",
    })
    return [
      mk(
        1,
        "v1",
        "事務用品（コピー用紙・トナー）",
        48400,
        10,
        -9,
        6,
        "総務",
        "佐藤",
        "社長",
        "approved",
        true,
        true,
        "",
      ),
      mk(
        2,
        "v2",
        "名刺・会社案内パンフレット印刷",
        187000,
        10,
        -4,
        14,
        "営業",
        "鈴木",
        "社長",
        "pending",
        true,
        false,
        "追加部数あり",
      ),
      mk(
        3,
        "v3",
        "11月分 配送費",
        96800,
        10,
        -12,
        -2,
        "営業",
        "高橋",
        "社長",
        "approved",
        true,
        true,
        "支払期日を過ぎています",
      ),
      mk(
        4,
        "v4",
        "12月分 オフィス清掃",
        33000,
        10,
        -6,
        18,
        "総務",
        "佐藤",
        "社長",
        "approved",
        true,
        true,
        "",
      ),
      mk(
        5,
        "v5",
        "業務SaaS 12月分利用料",
        19800,
        10,
        -3,
        20,
        "経理",
        "田中",
        "社長",
        "pending",
        false,
        false,
        "請求書が未到着",
      ),
      mk(
        6,
        "v6",
        "広告運用代行 11月分",
        660000,
        10,
        -5,
        25,
        "営業",
        "鈴木",
        "社長",
        "pending",
        true,
        true,
        "50万円以上のため役員承認が必要",
      ),
      mk(
        7,
        "v7",
        "複合機リース料 12月分",
        28600,
        10,
        -1,
        12,
        "総務",
        "佐藤",
        "社長",
        "approved",
        true,
        true,
        "",
      ),
      mk(
        8,
        "v8",
        "Webサイト画像制作",
        55000,
        0,
        -8,
        9,
        "営業",
        "鈴木",
        "社長",
        "pending",
        true,
        false,
        "インボイス未登録のため要確認",
      ),
      mk(
        9,
        "v1",
        "お歳暮用ギフト",
        132000,
        8,
        -2,
        28,
        "総務",
        "佐藤",
        "社長",
        "draft",
        false,
        false,
        "取引先向け",
      ),
      mk(
        10,
        "v2",
        "展示会ポスター印刷",
        242000,
        10,
        -30,
        -20,
        "営業",
        "鈴木",
        "社長",
        "paid",
        true,
        true,
        "",
      ),
      mk(
        11,
        "v3",
        "10月分 配送費",
        88000,
        10,
        -42,
        -32,
        "営業",
        "高橋",
        "社長",
        "paid",
        true,
        true,
        "",
      ),
      mk(
        12,
        "v4",
        "11月分 オフィス清掃",
        33000,
        10,
        -36,
        -25,
        "総務",
        "佐藤",
        "社長",
        "paid",
        true,
        true,
        "",
      ),
      mk(
        13,
        "v5",
        "業務SaaS 11月分利用料",
        19800,
        10,
        -34,
        -22,
        "経理",
        "田中",
        "社長",
        "paid",
        true,
        true,
        "",
      ),
      mk(
        14,
        "v6",
        "広告運用代行 10月分",
        572000,
        10,
        -40,
        -28,
        "営業",
        "鈴木",
        "社長",
        "rejected",
        false,
        false,
        "金額相違のため差戻し",
      ),
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "requests",
      vendors: sampleVendors(),
      requests: sampleRequests(),
      settings: { executiveThreshold: 500000, transferFee: 440 },
      filters: { reqQuery: "", reqStatus: "all", vendorQuery: "", schMonth: "" },
    }
  }

  function isValidState(p) {
    return !!p && Array.isArray(p.requests) && Array.isArray(p.vendors)
  }

  function resetAllData() {
    state.vendors = []
    state.requests = []
  }

  function vendorOf(id) {
    return state.vendors.find((v) => v.id === id)
  }

  function invoiceCheck(no) {
    if (!no) return { label: "未登録", cls: "badge-warning" }
    if (/^T\d{13}$/.test(no)) return { label: "形式OK", cls: "badge-success" }
    return { label: "形式エラー", cls: "badge-danger" }
  }

  function isOpenRequest(r) {
    return r.status === "pending" || r.status === "approved"
  }

  function r_group(r) {
    return r.status === "paid" || r.status === "rejected" ? 1 : 0
  }

  function isOverdue(r) {
    return isOpenRequest(r) && r.dueDate < todayIso()
  }

  function feeFor(r) {
    const v = vendorOf(r.vendorId)
    return v && v.feeBearer === "them" ? Number(state.settings.transferFee) || 0 : 0
  }

  // ---- タブ1：支払依頼・承認 ----
  function renderRequestsTab() {
    const panel = byId("tab-requests")
    const t = todayIso()
    const thisMonth = monthKeyOf(t)
    const pending = state.requests.filter((r) => r.status === "pending")
    const approved = state.requests.filter((r) => r.status === "approved")
    const overdue = state.requests.filter(isOverdue)
    const monthDue = state.requests.filter(
      (r) => isOpenRequest(r) && monthKeyOf(r.dueDate) === thisMonth,
    )
    const sum = (arr) => arr.reduce((s, r) => s + (Number(r.amountYen) || 0), 0)
    const unchecked = state.requests.filter((r) => isOpenRequest(r) && !r.invoiceChecked).length

    const q = (state.filters.reqQuery || "").trim().toLowerCase()
    const st = state.filters.reqStatus || "all"
    const visible = state.requests
      .filter((r) => {
        if (st !== "all" && r.status !== st) return false
        if (!q) return true
        const v = vendorOf(r.vendorId)
        return `${r.no} ${r.title} ${v ? v.name : ""} ${r.dept} ${r.requester}`
          .toLowerCase()
          .includes(q)
      })
      .sort((a, b) => {
        const ga = r_group(a)
        const gb = r_group(b)
        return ga !== gb ? ga - gb : a.dueDate.localeCompare(b.dueDate)
      })

    const rows = visible.map((r) => {
      const v = vendorOf(r.vendorId)
      const meta = STATUS[r.status] || STATUS.draft
      const over = isOverdue(r)
      const exec = r.amountYen >= state.settings.executiveThreshold
      const acts = []
      if (r.status === "draft") acts.push(actionBtn("req-submit", r.id, "承認申請", "btn-primary"))
      if (r.status === "pending") {
        acts.push(actionBtn("req-approve", r.id, exec ? "役員承認" : "承認", "btn-success"))
        acts.push(actionBtn("req-reject", r.id, "差戻し", "btn-danger"))
      }
      if (r.status === "approved")
        acts.push(actionBtn("req-pay", r.id, "支払済にする", "btn-accent"))
      acts.push(actionBtn("req-edit", r.id, "編集"))
      acts.push(actionBtn("req-delete", r.id, "削除"))
      return [
        `<strong>${esc(r.no)}</strong><br><span class="form-hint">${esc(r.requestDate)} 申請</span>`,
        `${esc(v ? v.name : "（未設定）")}<br><span class="form-hint">${esc(r.title)}</span>`,
        `${yen(r.amountYen)}<br><span class="form-hint">${esc(TAX_LABEL[r.taxRate] || "")}</span>`,
        `${esc(r.dueDate)}${over ? `<br>${badge("期日超過", "badge-danger")}` : ""}`,
        `${badge(meta.label, meta.cls)}${exec && isOpenRequest(r) ? `<br>${badge("要役員承認", "badge-info")}` : ""}`,
        `${r.invoiceChecked ? badge("照合済", "badge-success") : badge("未照合", "badge-warning")} ${r.receiptStored ? badge("電子保存済", "badge-success") : badge("保存未", "badge-muted")}`,
        `<div class="btn-row">${acts.join("")}</div>`,
      ]
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">承認待ち</div><div class="kpi-value warning">${pending.length}件</div><div class="kpi-sub">${yen(sum(pending))}</div></div>
        <div class="kpi-card"><div class="kpi-label">支払待ち（承認済）</div><div class="kpi-value primary">${yen(sum(approved))}</div><div class="kpi-sub">${approved.length}件</div></div>
        <div class="kpi-card"><div class="kpi-label">今月が支払期日の未払</div><div class="kpi-value">${yen(sum(monthDue))}</div><div class="kpi-sub">${monthDue.length}件</div></div>
        <div class="kpi-card"><div class="kpi-label">期日超過</div><div class="kpi-value ${overdue.length ? "danger" : "success"}">${overdue.length}件</div><div class="kpi-sub">${yen(sum(overdue))}</div></div>
      </div>
      ${overdue.length ? `<div class="alert-box danger"><strong>支払期日超過アラート：</strong>期日を過ぎた未払の支払依頼が <strong>${overdue.length}件</strong> あります。支払先へ状況を確認し、振込手続きを進めてください。</div>` : ""}
      ${unchecked ? `<div class="alert-box warning"><strong>請求書の照合漏れ：</strong>発注・検収と請求書を照合していない未払依頼が <strong>${unchecked}件</strong> あります。承認前に金額・数量・インボイス番号を確認しましょう。</div>` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">支払依頼・承認ボード</h2>
            <p class="card-subtitle">請求書を受け取ってから「承認申請 → 承認 → 支払済」までの流れを1画面で追えます。</p>
          </div>
          <button type="button" class="btn btn-primary" data-act="req-add">＋ 支払依頼を追加</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="req-search" class="form-input" data-filter="reqQuery" placeholder="依頼番号・支払先・摘要・部門で検索..." value="${esc(state.filters.reqQuery)}" />
          <select id="req-status" class="form-select" data-filter="reqStatus">
            <option value="all" ${st === "all" ? "selected" : ""}>すべての状態</option>
            ${Object.keys(STATUS)
              .map(
                (k) =>
                  `<option value="${k}" ${st === k ? "selected" : ""}>${STATUS[k].label}</option>`,
              )
              .join("")}
          </select>
        </div>
        ${table(
          [
            { label: "依頼番号" },
            { label: "支払先・摘要" },
            { label: "金額（税込）", right: true },
            { label: "支払期日" },
            { label: "状態" },
            { label: "チェック" },
            { label: "操作" },
          ],
          rows,
          "条件を変えるか、「＋ 支払依頼を追加」から登録してください。",
        )}
      </div>
      <div class="card">
        <h2 class="card-title">承認ルール設定</h2>
        <p class="card-subtitle">この金額以上の支払依頼には「要役員承認」の目印を付けます（体験版の簡易ルールです）。</p>
        <div class="form-row" style="margin-top:10px;">
          <div class="form-group"><label class="form-label" for="set-exec">役員承認の基準金額（円）</label><input id="set-exec" class="form-input" type="number" inputmode="numeric" min="0" value="${esc(state.settings.executiveThreshold)}" data-setting="executiveThreshold" /></div>
          <div class="form-group"><label class="form-label" for="set-fee">振込手数料（1件あたり・円）</label><input id="set-fee" class="form-input" type="number" inputmode="numeric" min="0" value="${esc(state.settings.transferFee)}" data-setting="transferFee" /><div class="form-hint">支払先負担の取引は、振込額からこの金額を差し引いて試算します。</div></div>
        </div>
      </div>`
  }

  function requestFields() {
    return [
      { key: "no", label: "依頼番号", half: true },
      {
        key: "status",
        label: "状態",
        type: "select",
        half: true,
        options: Object.keys(STATUS).map((k) => ({ value: k, label: STATUS[k].label })),
      },
      {
        key: "vendorId",
        label: "支払先",
        type: "select",
        required: true,
        options: state.vendors.map((v) => ({ value: v.id, label: v.name })),
      },
      { key: "title", label: "摘要（請求内容）", required: true, placeholder: "例：11月分 配送費" },
      {
        key: "amountYen",
        label: "請求金額（税込・円）",
        type: "number",
        required: true,
        half: true,
      },
      {
        key: "taxRate",
        label: "税区分",
        type: "select",
        half: true,
        options: [10, 8, 0].map((k) => ({ value: k, label: TAX_LABEL[k] })),
      },
      { key: "requestDate", label: "申請日", type: "date", half: true },
      { key: "dueDate", label: "支払期日", type: "date", required: true, half: true },
      { key: "dept", label: "部門", half: true },
      { key: "requester", label: "申請者", half: true },
      { key: "approver", label: "承認者" },
      { key: "invoiceChecked", label: "発注・検収と請求書の金額を照合済み", type: "checkbox" },
      {
        key: "receiptStored",
        label: "請求書（PDF等）を電子保存済み（電子帳簿保存法の対応は自社で確認）",
        type: "checkbox",
      },
      { key: "note", label: "メモ", type: "textarea", rows: 2 },
    ]
  }

  function openRequestForm(id) {
    if (!state.vendors.length) {
      showToast("先に「支払先マスタ」で支払先を登録してください。")
      return
    }
    const editing = id ? state.requests.find((r) => r.id === id) : null
    const t = todayIso()
    const base = editing || {
      id: "",
      no: `PAY-${t.slice(0, 4)}-${String(state.requests.length + 1).padStart(3, "0")}`,
      vendorId: state.vendors[0].id,
      title: "",
      amountYen: 0,
      taxRate: 10,
      requestDate: t,
      dueDate: addDays(t, 30),
      dept: "",
      requester: "",
      approver: "社長",
      status: "draft",
      invoiceChecked: false,
      receiptStored: false,
      note: "",
      approvedAt: "",
      paidAt: "",
    }
    openForm({
      title: editing ? "支払依頼を編集" : "支払依頼を追加",
      fields: requestFields(),
      values: base,
      validate: (v) => (v.amountYen <= 0 ? "請求金額は1円以上で入力してください。" : ""),
      onSubmit: (v) => {
        const rec = { ...base, ...v, taxRate: Number(v.taxRate) }
        if (rec.status === "approved" && !rec.approvedAt) rec.approvedAt = todayIso()
        if (rec.status === "paid" && !rec.paidAt) rec.paidAt = todayIso()
        if (editing) Object.assign(editing, rec)
        else state.requests.push({ ...rec, id: uid("r") })
        persistState()
        rerenderActive()
        showToast(editing ? "支払依頼を更新しました" : "支払依頼を追加しました")
      },
    })
  }

  function setRequestStatus(id, status, msg) {
    const r = state.requests.find((x) => x.id === id)
    if (!r) return
    r.status = status
    if (status === "approved") r.approvedAt = todayIso()
    if (status === "paid") r.paidAt = todayIso()
    persistState()
    rerenderActive()
    showToast(msg)
  }

  ACTIONS["req-add"] = () => openRequestForm("")
  ACTIONS["req-edit"] = (id) => openRequestForm(id)
  ACTIONS["req-submit"] = (id) =>
    setRequestStatus(id, "pending", "承認申請しました（承認待ちへ移動）")
  ACTIONS["req-approve"] = (id) =>
    setRequestStatus(id, "approved", "承認しました（支払待ちへ移動）")
  ACTIONS["req-reject"] = (id) => setRequestStatus(id, "rejected", "差戻しにしました")
  ACTIONS["req-pay"] = (id) => setRequestStatus(id, "paid", "支払済にしました")
  ACTIONS["req-delete"] = (id) => {
    if (!window.confirm("この支払依頼を削除しますか？")) return
    state.requests = state.requests.filter((r) => r.id !== id)
    persistState()
    rerenderActive()
    showToast("支払依頼を削除しました")
  }

  // ---- タブ2：支払先マスタ ----
  function renderVendorsTab() {
    const panel = byId("tab-vendors")
    const q = (state.filters.vendorQuery || "").trim().toLowerCase()
    const list = state.vendors.filter(
      (v) => !q || `${v.name} ${v.invoiceNo} ${v.bank} ${v.note}`.toLowerCase().includes(q),
    )
    const noInv = state.vendors.filter((v) => !v.invoiceNo).length
    const rows = list.map((v) => {
      const reqs = state.requests.filter((r) => r.vendorId === v.id)
      const open = reqs.filter(isOpenRequest).reduce((s, r) => s + r.amountYen, 0)
      const chk = invoiceCheck(v.invoiceNo)
      return [
        `<strong>${esc(v.name)}</strong><br><span class="form-hint">${esc(v.note)}</span>`,
        `${esc(v.invoiceNo || "—")}<br>${badge(chk.label, chk.cls)}`,
        `${esc(v.bank)} ${esc(v.branch)}<br><span class="form-hint">${esc(ACC_LABEL[v.accType] || "")} ${esc(v.accNo)}</span>`,
        `${esc(v.paySite)}<br><span class="form-hint">振込手数料：${v.feeBearer === "us" ? "自社負担" : "支払先負担"}</span>`,
        `${yen(open)}<br><span class="form-hint">依頼 ${reqs.length}件</span>`,
        `<div class="btn-row">${actionBtn("ven-edit", v.id, "編集")}${actionBtn("ven-delete", v.id, "削除")}</div>`,
      ]
    })
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">登録支払先</div><div class="kpi-value primary">${state.vendors.length}社</div><div class="kpi-sub">口座・支払条件を一元管理</div></div>
        <div class="kpi-card"><div class="kpi-label">インボイス番号 未登録</div><div class="kpi-value ${noInv ? "warning" : "success"}">${noInv}社</div><div class="kpi-sub">仕入税額控除は経理で確認</div></div>
        <div class="kpi-card"><div class="kpi-label">未払残高（全支払先）</div><div class="kpi-value">${yen(state.requests.filter(isOpenRequest).reduce((s, r) => s + r.amountYen, 0))}</div><div class="kpi-sub">承認待ち＋支払待ち</div></div>
        <div class="kpi-card"><div class="kpi-label">支払依頼 総件数</div><div class="kpi-value">${state.requests.length}件</div><div class="kpi-sub">下書き〜支払済の合計</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">支払先マスタ・振込口座</h2>
            <p class="card-subtitle">支払先ごとの振込口座・支払条件・インボイス登録番号を登録します。番号は「T＋13桁」の形式チェックのみで、実在確認は国税庁の公表サイトで行ってください。</p>
          </div>
          <button type="button" class="btn btn-primary" data-act="ven-add">＋ 支払先を追加</button>
        </div>
        <div class="filter-bar"><input type="text" id="ven-search" class="form-input" data-filter="vendorQuery" placeholder="支払先名・登録番号・銀行名で検索..." value="${esc(state.filters.vendorQuery)}" /></div>
        ${table([{ label: "支払先" }, { label: "インボイス登録番号" }, { label: "振込口座" }, { label: "支払条件" }, { label: "未払残高", right: true }, { label: "操作" }], rows, "「＋ 支払先を追加」から登録してください。")}
      </div>`
  }

  function openVendorForm(id) {
    const editing = id ? state.vendors.find((v) => v.id === id) : null
    const base = editing || {
      id: "",
      name: "",
      invoiceNo: "",
      bank: "",
      branch: "",
      accType: "ordinary",
      accNo: "",
      accName: "",
      paySite: "月末締め翌月末払い",
      feeBearer: "them",
      note: "",
    }
    openForm({
      title: editing ? "支払先を編集" : "支払先を追加",
      fields: [
        { key: "name", label: "支払先名", required: true },
        {
          key: "invoiceNo",
          label: "インボイス登録番号（T＋13桁）",
          placeholder: "T1234567890123",
          hint: "未登録の場合は空欄のまま保存できます。",
        },
        { key: "bank", label: "銀行名", half: true },
        { key: "branch", label: "支店名", half: true },
        {
          key: "accType",
          label: "預金種目",
          type: "select",
          half: true,
          options: [
            { value: "ordinary", label: "普通" },
            { value: "current", label: "当座" },
          ],
        },
        { key: "accNo", label: "口座番号", half: true },
        { key: "accName", label: "口座名義（カナ）" },
        { key: "paySite", label: "支払条件" },
        {
          key: "feeBearer",
          label: "振込手数料の負担",
          type: "select",
          options: [
            { value: "them", label: "支払先負担（振込額から差引）" },
            { value: "us", label: "自社負担" },
          ],
        },
        { key: "note", label: "メモ", type: "textarea", rows: 2 },
      ],
      values: base,
      onSubmit: (v) => {
        if (editing) Object.assign(editing, v)
        else state.vendors.push({ ...base, ...v, id: uid("v") })
        persistState()
        rerenderActive()
        showToast(editing ? "支払先を更新しました" : "支払先を追加しました")
      },
    })
  }

  ACTIONS["ven-add"] = () => openVendorForm("")
  ACTIONS["ven-edit"] = (id) => openVendorForm(id)
  ACTIONS["ven-delete"] = (id) => {
    if (state.requests.some((r) => r.vendorId === id)) {
      showToast("この支払先には支払依頼が紐づいているため削除できません。")
      return
    }
    if (!window.confirm("この支払先を削除しますか？")) return
    state.vendors = state.vendors.filter((v) => v.id !== id)
    persistState()
    rerenderActive()
    showToast("支払先を削除しました")
  }

  // ---- タブ3：支払予定・振込データ ----
  function currentSchMonth() {
    return state.filters.schMonth || monthKeyOf(todayIso())
  }

  function scheduleItems(month) {
    return state.requests
      .filter(
        (r) =>
          monthKeyOf(r.dueDate) === month &&
          (r.status === "approved" || r.status === "pending" || r.status === "paid"),
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  }

  function planEstimate(count) {
    const biz = 6480 + Math.max(0, count - 10) * 300
    return { small: count <= 3 ? 4480 : null, biz }
  }

  function renderScheduleTab() {
    const panel = byId("tab-schedule")
    const month = currentSchMonth()
    const items = scheduleItems(month)
    const transferable = items.filter((r) => r.status === "approved")
    const totalAll = items.reduce((s, r) => s + r.amountYen, 0)
    const totalTransfer = transferable.reduce((s, r) => s + r.amountYen, 0)
    const feeTotal = transferable.reduce((s, r) => s + feeFor(r), 0)
    const requestCount = state.requests.filter((r) => monthKeyOf(r.requestDate) === month).length
    const est = planEstimate(requestCount)
    const months = []
    for (let i = -2; i <= 3; i++) months.push(addMonthsKey(i))
    if (!months.includes(month)) months.push(month)
    months.sort()

    const rows = items.map((r) => {
      const v = vendorOf(r.vendorId)
      const meta = STATUS[r.status]
      const fee = r.status === "approved" ? feeFor(r) : 0
      return [
        esc(r.dueDate),
        esc(v ? v.name : "（未設定）"),
        esc(r.title),
        yen(r.amountYen),
        fee ? `−${yen(fee)}` : "—",
        yen(r.amountYen - fee),
        badge(meta.label, meta.cls),
      ]
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">${esc(month)} の支払予定（合計）</div><div class="kpi-value primary">${yen(totalAll)}</div><div class="kpi-sub">${items.length}件</div></div>
        <div class="kpi-card"><div class="kpi-label">振込データ化できる額</div><div class="kpi-value success">${yen(totalTransfer)}</div><div class="kpi-sub">承認済 ${transferable.length}件</div></div>
        <div class="kpi-card"><div class="kpi-label">手数料差引の合計</div><div class="kpi-value">${yen(feeTotal)}</div><div class="kpi-sub">支払先負担分</div></div>
        <div class="kpi-card"><div class="kpi-label">この月の申請件数</div><div class="kpi-value">${requestCount}件</div><div class="kpi-sub">料金試算に使用</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">月別 支払予定・振込データ</h2>
            <p class="card-subtitle">承認済の支払依頼だけを「振込データCSV（簡易形式）」として書き出せます。</p>
          </div>
          <button type="button" class="btn btn-accent" data-act="sch-csv">振込データCSVを出力</button>
        </div>
        <div class="filter-bar">
          <select id="sch-month" class="form-select" data-filter="schMonth">
            ${months.map((m) => `<option value="${m}" ${m === month ? "selected" : ""}>${m} の支払予定</option>`).join("")}
          </select>
        </div>
        ${table([{ label: "支払期日" }, { label: "支払先" }, { label: "摘要" }, { label: "請求額", right: true }, { label: "手数料差引", right: true }, { label: "振込額", right: true }, { label: "状態" }], rows, "この月に支払期日が来る依頼はありません。")}
        <div class="alert-box info" style="margin-top:12px;"><strong>ご注意：</strong>出力するのは体験版用の簡易CSVです。銀行のインターネットバンキングへ取り込む全銀フォーマット等の形式とは異なるため、実際の振込前には必ず口座情報と金額を銀行の画面で確認してください。</div>
      </div>
      <div class="card">
        <h2 class="card-title">月額料金のめやす試算（参考）</h2>
        <p class="card-subtitle">この月の申請件数（${requestCount}件）で、マネーフォワード クラウド債務支払の公式料金表（年払い・税抜）に当てはめた場合のめやすです。</p>
        ${table(
          [
            { label: "プラン" },
            { label: "基本料金（月）", right: true },
            { label: "含まれる件数" },
            { label: "超過単価" },
            { label: "この月の試算", right: true },
          ],
          [
            [
              "スモールビジネス（利用者3名以下）",
              "4,480円",
              "3件／月（上限）",
              "—",
              est.small == null ? "3件超のため対象外" : yen(est.small),
            ],
            [
              "ビジネス（利用者4名以上）",
              "6,480円",
              "10件／月",
              "11件目から300円／件",
              yen(est.biz),
            ],
          ],
        )}
        <p class="form-hint" style="margin-top:8px;">※2026年12月時点の公式料金表をもとにした参考値です。2027年6月に料金体系の一部改定が予定されているため、最新の金額は必ず公式サイトで確認してください。</p>
      </div>`
  }

  ACTIONS["sch-csv"] = () => {
    const month = currentSchMonth()
    const list = scheduleItems(month).filter((r) => r.status === "approved")
    if (!list.length) {
      showToast("この月に承認済の支払依頼がありません。")
      return
    }
    const headers = [
      "支払期日",
      "支払先",
      "銀行名",
      "支店名",
      "預金種目",
      "口座番号",
      "口座名義",
      "振込額",
      "請求額",
      "手数料差引",
      "摘要",
      "依頼番号",
    ]
    const rows = list.map((r) => {
      const v = vendorOf(r.vendorId) || {}
      const fee = feeFor(r)
      return [
        r.dueDate,
        v.name || "",
        v.bank || "",
        v.branch || "",
        ACC_LABEL[v.accType] || "",
        v.accNo || "",
        v.accName || "",
        r.amountYen - fee,
        r.amountYen,
        fee,
        r.title,
        r.no,
      ]
    })
    downloadCsv(`transfer-${month}`, headers, rows)
    showToast("振込データCSV（簡易形式）をダウンロードしました")
  }

  // ---- 設定入力・タブ・CSV定義 ----
  function onFieldChange(el) {
    const key = el.getAttribute && el.getAttribute("data-setting")
    if (!key) return
    state.settings[key] = Number(el.value) || 0
    persistState()
    rerenderActive({ id: el.id })
  }

  const TABS = [
    { id: "requests", render: renderRequestsTab },
    { id: "vendors", render: renderVendorsTab },
    { id: "schedule", render: renderScheduleTab },
    { id: "data", render: () => renderDataTab() },
  ]

  const CSV_EXPORTS = [
    {
      id: "requests",
      label: "支払依頼一覧CSV",
      file: "requests",
      build: () => ({
        headers: [
          "依頼番号",
          "支払先",
          "摘要",
          "請求金額(税込)",
          "税区分",
          "申請日",
          "支払期日",
          "部門",
          "申請者",
          "承認者",
          "状態",
          "請求書照合",
          "電子保存",
          "メモ",
        ],
        rows: state.requests.map((r) => {
          const v = vendorOf(r.vendorId)
          return [
            r.no,
            v ? v.name : "",
            r.title,
            r.amountYen,
            TAX_LABEL[r.taxRate] || "",
            r.requestDate,
            r.dueDate,
            r.dept,
            r.requester,
            r.approver,
            (STATUS[r.status] || {}).label || r.status,
            r.invoiceChecked ? "照合済" : "未照合",
            r.receiptStored ? "保存済" : "未保存",
            r.note,
          ]
        }),
      }),
    },
    {
      id: "vendors",
      label: "支払先マスタCSV",
      file: "vendors",
      build: () => ({
        headers: [
          "支払先名",
          "インボイス登録番号",
          "銀行名",
          "支店名",
          "預金種目",
          "口座番号",
          "口座名義",
          "支払条件",
          "手数料負担",
          "メモ",
        ],
        rows: state.vendors.map((v) => [
          v.name,
          v.invoiceNo,
          v.bank,
          v.branch,
          ACC_LABEL[v.accType] || "",
          v.accNo,
          v.accName,
          v.paySite,
          v.feeBearer === "us" ? "自社負担" : "支払先負担",
          v.note,
        ]),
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
