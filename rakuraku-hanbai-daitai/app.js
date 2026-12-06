;(() => {
  "use strict"

  const DEMO_CONFIG = {
    id: "rakuraku-hanbai-daitai",
    storageKey: "joseg_rakuraku_hanbai_daitai_v1",
    fsDbName: "rakuraku-hanbai-daitai-fs-db",
    saveFile: "rakuraku-hanbai-daitai-data.json",
    tabs: [
      {
        id: "orders",
        icon: "🗂️",
        label: "受注・案件DB",
        title: "受注・案件データベース",
        subtitle:
          "見積から納品・請求までの案件を1か所で管理し、納期超過と粗利をひと目で確認します。",
        addLabel: "案件を追加",
        recordLabel: "受注・案件",
        searchPlaceholder: "案件番号・顧客名・品目で検索",
        statusLabel: "進捗",
        statusField: "status",
        statuses: {
          quote: { label: "見積中" },
          ordered: { label: "受注済" },
          shipping: { label: "出荷準備" },
          delivered: { label: "納品済" },
          invoiced: { label: "請求済" },
        },
        searchKeys: ["orderNo", "customer", "item", "owner"],
        fields: [
          { key: "orderNo", label: "案件番号", type: "text", required: true, half: true },
          {
            key: "status",
            label: "進捗",
            type: "select",
            half: true,
            options: [
              ["quote", "見積中"],
              ["ordered", "受注済"],
              ["shipping", "出荷準備"],
              ["delivered", "納品済"],
              ["invoiced", "請求済"],
            ],
          },
          { key: "customer", label: "顧客名", type: "text", required: true },
          { key: "item", label: "品目・案件内容", type: "text", required: true },
          {
            key: "amount",
            label: "受注額（税抜・円）",
            type: "number",
            required: true,
            half: true,
          },
          { key: "cost", label: "原価（円）", type: "number", half: true },
          { key: "owner", label: "担当者", type: "text", half: true },
          { key: "dueDate", label: "納期", type: "date", half: true },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          orderNo: "",
          status: "quote",
          customer: "",
          item: "",
          amount: "",
          cost: "",
          owner: "",
          dueDate: dateOff(14),
          notes: "",
        }),
        preview: (v) => {
          const gp = num(v.amount) - num(v.cost)
          const rate = num(v.amount) > 0 ? (gp / num(v.amount)) * 100 : 0
          return `<div class="margin-preview-row"><span>粗利額</span><strong>${yen(gp)}</strong></div><div class="margin-preview-row"><span>粗利率</span><strong>${pct(rate)}</strong></div>`
        },
        sample: () => [
          {
            id: "o-1",
            orderNo: "S26-0412",
            status: "ordered",
            customer: "株式会社青葉工業",
            item: "産業用ラベルプリンタ 5台＋保守1年",
            amount: 1850000,
            cost: 1290000,
            owner: "田村",
            dueDate: dateOff(6),
            notes: "設置日は先方の工場休業日に合わせて調整中。",
          },
          {
            id: "o-2",
            orderNo: "S26-0415",
            status: "shipping",
            customer: "有限会社みなと食品",
            item: "冷凍庫用温度ロガー 12台",
            amount: 640000,
            cost: 428000,
            owner: "佐々木",
            dueDate: dateOff(2),
            notes: "検定書の同梱を忘れず確認。",
          },
          {
            id: "o-3",
            orderNo: "S26-0398",
            status: "ordered",
            customer: "北斗電機株式会社",
            item: "制御盤用リレー一式（第2便）",
            amount: 2380000,
            cost: 1980000,
            owner: "田村",
            dueDate: dateOff(-3),
            notes: "メーカー欠品で入荷が遅れている。顧客へ再連絡が必要。",
          },
          {
            id: "o-4",
            orderNo: "S26-0421",
            status: "quote",
            customer: "つばめ物流株式会社",
            item: "構内搬送用カート 8台",
            amount: 960000,
            cost: 700000,
            owner: "高橋",
            dueDate: dateOff(21),
            notes: "他社相見積りあり。来週回答予定。",
          },
          {
            id: "o-5",
            orderNo: "S26-0385",
            status: "delivered",
            customer: "株式会社青葉工業",
            item: "予備ヘッド・消耗品セット",
            amount: 320000,
            cost: 214000,
            owner: "佐々木",
            dueDate: dateOff(-9),
            notes: "検収書の回収待ち。",
          },
          {
            id: "o-6",
            orderNo: "S26-0377",
            status: "invoiced",
            customer: "有限会社みなと食品",
            item: "保冷バッグ 300枚",
            amount: 270000,
            cost: 189000,
            owner: "高橋",
            dueDate: dateOff(-20),
            notes: "",
          },
        ],
        rowClass: (r) => (isOverdueOrder(r) ? "alert-danger" : ""),
        badges: (r) => {
          const m = {
            quote: ["見積中", "badge-muted"],
            ordered: ["受注済", "badge-info"],
            shipping: ["出荷準備", "badge-warning"],
            delivered: ["納品済", "badge-success"],
            invoiced: ["請求済", "badge-success"],
          }[r.status] || ["", "badge-muted"]
          const list = [badge(m[0], m[1])]
          if (isOverdueOrder(r)) list.push(badge("納期超過", "badge-danger"))
          return list
        },
        cardTitle: (r) => `${r.orderNo}｜${r.item}`,
        meta: (r) => [
          ["顧客", esc(r.customer)],
          ["受注額", yen(r.amount)],
          ["粗利", `${yen(num(r.amount) - num(r.cost))}（${pct(marginRate(r))}）`],
          ["担当", esc(r.owner || "-")],
          ["納期", esc(r.dueDate || "-")],
        ],
        bar: (r) => {
          const m = marginRate(r)
          return {
            label: "粗利率",
            valueText: pct(m),
            pct: (m / 40) * 100,
            cls: m >= 25 ? "success" : m >= 15 ? "warning" : "danger",
          }
        },
        kpis: (st) => {
          const list = st.collections.orders
          const open = list.filter((r) => r.status === "ordered" || r.status === "shipping")
          const quote = list.filter((r) => r.status === "quote")
          const withAmt = list.filter((r) => r.status !== "quote" && num(r.amount) > 0)
          const amt = withAmt.reduce((s, r) => s + num(r.amount), 0)
          const gp = withAmt.reduce((s, r) => s + num(r.amount) - num(r.cost), 0)
          const overdue = list.filter(isOverdueOrder).length
          return [
            {
              label: "受注残（納品前）",
              value: yen(open.reduce((s, r) => s + num(r.amount), 0)),
              cls: "primary",
              sub: `${open.length}件`,
            },
            {
              label: "見積中の金額",
              value: yen(quote.reduce((s, r) => s + num(r.amount), 0)),
              sub: `${quote.length}件`,
            },
            {
              label: "納期超過",
              value: `${overdue}件`,
              cls: overdue ? "danger" : "success",
              sub: "納品前で納期を過ぎた案件",
            },
            {
              label: "平均粗利率（受注以降）",
              value: amt > 0 ? pct((gp / amt) * 100) : "-",
              cls: "success",
              sub: "見積中は除く",
            },
          ]
        },
        alerts: (st) => {
          const od = st.collections.orders.filter(isOverdueOrder)
          return od.length
            ? [
                {
                  cls: "danger",
                  text: `納期を過ぎた案件が${od.length}件あります：${od.map((r) => r.orderNo).join("、")}。顧客への連絡と納期の再設定を確認してください。`,
                },
              ]
            : []
        },
      },
      {
        id: "invoices",
        icon: "🧾",
        label: "請求・入金予定",
        title: "請求・入金予定ボード",
        subtitle: "請求の出し忘れと入金遅延を防ぎ、今月いくら入ってくる予定かを確認します。",
        addLabel: "請求を追加",
        recordLabel: "請求・入金",
        searchPlaceholder: "請求番号・案件番号で検索",
        statusLabel: "状況",
        statusField: "status",
        statuses: {
          unbilled: { label: "請求前" },
          billed: { label: "請求済（入金待ち）" },
          paid: { label: "入金済" },
        },
        searchKeys: ["invoiceNo", "orderNo"],
        sort: (a, b) => String(a.dueDate).localeCompare(String(b.dueDate)),
        fields: [
          { key: "invoiceNo", label: "請求番号", type: "text", required: true, half: true },
          {
            key: "status",
            label: "状況",
            type: "select",
            half: true,
            options: [
              ["unbilled", "請求前"],
              ["billed", "請求済（入金待ち）"],
              ["paid", "入金済"],
            ],
          },
          {
            key: "orderNo",
            label: "対象の案件",
            type: "select",
            options: (st) =>
              [["", "（未選択）"]].concat(
                st.collections.orders.map((o) => [o.orderNo, `${o.orderNo}｜${o.customer}`]),
              ),
          },
          { key: "amount", label: "請求額（税抜・円）", type: "number", required: true },
          { key: "issueDate", label: "請求日", type: "date", half: true },
          { key: "dueDate", label: "入金期日", type: "date", half: true },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          invoiceNo: "",
          status: "unbilled",
          orderNo: "",
          amount: "",
          issueDate: todayIso(),
          dueDate: dateOff(30),
          notes: "",
        }),
        preview: (v) => {
          const tax = Math.floor(num(v.amount) * 0.1)
          return `<div class="margin-preview-row"><span>消費税（10%・切り捨て）</span><strong>${yen(tax)}</strong></div><div class="margin-preview-row"><span>請求合計（税込）</span><strong>${yen(num(v.amount) + tax)}</strong></div>`
        },
        sample: () => [
          {
            id: "i-1",
            invoiceNo: "INV-2611-031",
            status: "billed",
            orderNo: "S26-0385",
            amount: 320000,
            issueDate: dateOff(-12),
            dueDate: dateOff(18),
            notes: "月末締め翌月末払い。",
          },
          {
            id: "i-2",
            invoiceNo: "INV-2610-044",
            status: "billed",
            orderNo: "S26-0377",
            amount: 270000,
            issueDate: dateOff(-38),
            dueDate: dateOff(-4),
            notes: "入金予定日を過ぎている。先方経理へ確認。",
          },
          {
            id: "i-3",
            invoiceNo: "INV-2611-036",
            status: "unbilled",
            orderNo: "S26-0412",
            amount: 1850000,
            issueDate: dateOff(0),
            dueDate: dateOff(40),
            notes: "納品後に請求。検収書待ち。",
          },
          {
            id: "i-4",
            invoiceNo: "INV-2609-018",
            status: "paid",
            orderNo: "",
            amount: 540000,
            issueDate: dateOff(-70),
            dueDate: dateOff(-40),
            notes: "入金確認済み。",
          },
        ],
        rowClass: (r) => (isOverdueInvoice(r) ? "alert-danger" : ""),
        badges: (r) => {
          const m = {
            unbilled: ["請求前", "badge-muted"],
            billed: ["請求済", "badge-warning"],
            paid: ["入金済", "badge-success"],
          }[r.status] || ["", "badge-muted"]
          const list = [badge(m[0], m[1])]
          if (isOverdueInvoice(r)) list.push(badge("入金遅延", "badge-danger"))
          return list
        },
        cardTitle: (r) => `${r.invoiceNo}${r.orderNo ? `（案件 ${r.orderNo}）` : ""}`,
        meta: (r) => [
          ["請求額（税抜）", yen(r.amount)],
          ["税込", yen(num(r.amount) + Math.floor(num(r.amount) * 0.1))],
          ["請求日", esc(r.issueDate || "-")],
          ["入金期日", esc(r.dueDate || "-")],
        ],
        kpis: (st) => {
          const list = st.collections.invoices
          const billed = list.filter((r) => r.status === "billed")
          const thisMonth = todayIso().slice(0, 7)
          const od = list.filter(isOverdueInvoice)
          return [
            {
              label: "入金待ち合計（税抜）",
              value: yen(billed.reduce((s, r) => s + num(r.amount), 0)),
              cls: "primary",
              sub: `${billed.length}件`,
            },
            {
              label: "今月の入金予定",
              value: yen(
                billed
                  .filter((r) => String(r.dueDate).startsWith(thisMonth))
                  .reduce((s, r) => s + num(r.amount), 0),
              ),
              sub: "入金期日が今月のもの",
            },
            {
              label: "入金遅延",
              value: yen(od.reduce((s, r) => s + num(r.amount), 0)),
              cls: od.length ? "danger" : "success",
              sub: `${od.length}件`,
            },
            {
              label: "請求前の残り",
              value: yen(
                list.filter((r) => r.status === "unbilled").reduce((s, r) => s + num(r.amount), 0),
              ),
              cls: "warning",
              sub: "請求書の出し忘れ防止",
            },
          ]
        },
        alerts: (st) => {
          const od = st.collections.invoices.filter(isOverdueInvoice)
          return od.length
            ? [
                {
                  cls: "danger",
                  text: `入金期日を過ぎた請求が${od.length}件あります。先方への確認と、必要に応じた督促連絡をご検討ください（督促メールの自動送信はこの体験版にはありません）。`,
                },
              ]
            : []
        },
      },
      {
        id: "customers",
        icon: "👥",
        label: "顧客・与信",
        title: "顧客マスタと与信チェック",
        subtitle:
          "締め日・支払条件・与信枠を顧客ごとに持ち、受注残が枠を超えていないか確認します。",
        addLabel: "顧客を追加",
        recordLabel: "顧客",
        searchPlaceholder: "顧客名・担当者名で検索",
        statusLabel: "締め日",
        statusField: "closing",
        statuses: {
          eom: { label: "月末締め" },
          d20: { label: "20日締め" },
          d15: { label: "15日締め" },
        },
        searchKeys: ["name", "contact"],
        fields: [
          { key: "name", label: "顧客名（案件の顧客名と同じ表記）", type: "text", required: true },
          { key: "contact", label: "先方担当者", type: "text", half: true },
          {
            key: "closing",
            label: "締め日",
            type: "select",
            half: true,
            options: [
              ["eom", "月末締め"],
              ["d20", "20日締め"],
              ["d15", "15日締め"],
            ],
          },
          {
            key: "terms",
            label: "支払条件",
            type: "select",
            half: true,
            options: ["当月末払い", "翌月末払い", "翌々月末払い"],
          },
          { key: "creditLimit", label: "与信枠（円）", type: "number", half: true },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          name: "",
          contact: "",
          closing: "eom",
          terms: "翌月末払い",
          creditLimit: 2000000,
          notes: "",
        }),
        sample: () => [
          {
            id: "c-1",
            name: "株式会社青葉工業",
            contact: "総務課 長谷川様",
            closing: "eom",
            terms: "翌月末払い",
            creditLimit: 3000000,
            notes: "年間契約あり。請求書は電子データで送付。",
          },
          {
            id: "c-2",
            name: "有限会社みなと食品",
            contact: "経理 小野様",
            closing: "d20",
            terms: "翌月末払い",
            creditLimit: 800000,
            notes: "与信枠が小さめ。大型案件は事前に相談。",
          },
          {
            id: "c-3",
            name: "北斗電機株式会社",
            contact: "購買部 森様",
            closing: "eom",
            terms: "翌々月末払い",
            creditLimit: 2500000,
            notes: "支払サイトが長い。受注残に注意。",
          },
          {
            id: "c-4",
            name: "つばめ物流株式会社",
            contact: "管理部 西村様",
            closing: "d15",
            terms: "当月末払い",
            creditLimit: 1500000,
            notes: "新規取引。初回は前受け金の相談余地あり。",
          },
        ],
        badges: (r) => [
          badge(
            { eom: "月末締め", d20: "20日締め", d15: "15日締め" }[r.closing] || "",
            "badge-info",
          ),
          badge(r.terms || "", "badge-muted"),
        ],
        cardTitle: (r) => r.name,
        meta: (r, st) => {
          const bal = customerBalance(st, r.name)
          return [
            ["先方担当", esc(r.contact || "-")],
            ["与信枠", yen(r.creditLimit)],
            ["未回収の受注残", yen(bal)],
          ]
        },
        bar: (r, st) => {
          const lim = num(r.creditLimit)
          const bal = customerBalance(st, r.name)
          const p = lim > 0 ? (bal / lim) * 100 : 0
          return {
            label: "与信枠の使用率",
            valueText: pct(p, 0),
            pct: p,
            cls: p > 100 ? "danger" : p >= 80 ? "warning" : "success",
          }
        },
        rowClass: (r, st) =>
          customerBalance(st, r.name) > num(r.creditLimit) ? "alert-danger" : "",
        kpis: (st) => {
          const list = st.collections.customers
          const over = list.filter((r) => customerBalance(st, r.name) > num(r.creditLimit))
          return [
            { label: "登録顧客数", value: `${list.length}社`, cls: "primary", sub: "" },
            {
              label: "与信枠の合計",
              value: yen(list.reduce((s, r) => s + num(r.creditLimit), 0)),
              sub: "",
            },
            {
              label: "未回収の受注残合計",
              value: yen(list.reduce((s, r) => s + customerBalance(st, r.name), 0)),
              cls: "warning",
              sub: "納品前＋請求済の入金待ち",
            },
            {
              label: "与信枠超過",
              value: `${over.length}社`,
              cls: over.length ? "danger" : "success",
              sub: "要確認",
            },
          ]
        },
        alerts: (st) => {
          const over = st.collections.customers.filter(
            (r) => customerBalance(st, r.name) > num(r.creditLimit),
          )
          return over.length
            ? [
                {
                  cls: "warning",
                  text: `与信枠を超えている顧客：${over.map((r) => r.name).join("、")}。追加受注の前に条件の見直しを検討してください。`,
                },
              ]
            : []
        },
      },
    ],
  }

  function marginRate(r) {
    return num(r.amount) > 0 ? ((num(r.amount) - num(r.cost)) / num(r.amount)) * 100 : 0
  }

  function isOverdueOrder(r) {
    return (
      (r.status === "ordered" || r.status === "shipping") && r.dueDate && r.dueDate < todayIso()
    )
  }

  function isOverdueInvoice(r) {
    return r.status === "billed" && r.dueDate && r.dueDate < todayIso()
  }

  function customerBalance(st, name) {
    const mine = st.collections.orders.filter((o) => o.customer === name)
    const billedNos = st.collections.invoices
      .filter((i) => i.status === "billed")
      .map((i) => i.orderNo)
    const open = mine
      .filter(
        (o) =>
          ["ordered", "shipping", "delivered"].includes(o.status) && !billedNos.includes(o.orderNo),
      )
      .reduce((s, o) => s + num(o.amount), 0)
    const nos = mine.map((o) => o.orderNo)
    const billed = st.collections.invoices
      .filter((i) => i.status === "billed" && nos.includes(i.orderNo))
      .reduce((s, i) => s + num(i.amount), 0)
    return open + billed
  }

  // ===== 共通エンジン（設定 DEMO_CONFIG に従い4タブ構成の体験版を動かす） =====
  const CFG = DEMO_CONFIG
  const TABS = CFG.tabs

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function isoOf(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function dateOff(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return isoOf(d)
  }

  function todayIso() {
    return isoOf(new Date())
  }

  function daysBetween(fromIso, toIso) {
    const a = new Date(`${fromIso}T00:00:00`)
    const b = new Date(`${toIso}T00:00:00`)
    return Math.round((b - a) / 86400000)
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function num(v) {
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
  }

  function yen(amount) {
    return `${Math.round(num(amount)).toLocaleString("ja-JP")}円`
  }

  function pct(value, digits) {
    return `${num(value).toFixed(digits == null ? 1 : digits)}%`
  }

  function badge(text, cls) {
    return { text, cls: cls || "badge-muted" }
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  }

  function createDefaultState() {
    const collections = {}
    TABS.forEach((t) => {
      collections[t.id] = t.sample()
    })
    const settings = {}
    TABS.forEach((t) => {
      ;(t.settings || []).forEach((s) => {
        settings[s.key] = s.default
      })
    })
    return { version: 1, collections, settings }
  }

  function normalizeState(parsed) {
    const base = createDefaultState()
    if (!parsed || typeof parsed !== "object" || !parsed.collections) return null
    TABS.forEach((t) => {
      if (Array.isArray(parsed.collections[t.id])) base.collections[t.id] = parsed.collections[t.id]
    })
    base.settings = { ...base.settings, ...(parsed.settings || {}) }
    return base
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(CFG.storageKey)
      if (!raw) return createDefaultState()
      return normalizeState(JSON.parse(raw)) || createDefaultState()
    } catch {
      return createDefaultState()
    }
  }

  let state = loadState()
  const ui = { activeTab: TABS[0].id, query: {}, status: {} }
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let toastTimer = null

  // ----- IndexedDB（フォルダハンドル保存） -----
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(CFG.fsDbName, 1)
      req.onupgradeneeded = () => req.result.createObjectStore("handles")
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToDb(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite")
      tx.objectStore("handles").put(handle, "directoryHandle")
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const req = db
        .transaction("handles", "readonly")
        .objectStore("handles")
        .get("directoryHandle")
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function deleteHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite")
      tx.objectStore("handles").delete("directoryHandle")
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fh = await dirHandle.getFileHandle(CFG.saveFile, { create: true })
    const w = await fh.createWritable()
    await w.write(JSON.stringify(state, null, 2))
    await w.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(CFG.storageKey, JSON.stringify(state))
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
        try {
          const fh = await dirHandle.getFileHandle(CFG.saveFile)
          const parsed = normalizeState(JSON.parse(await (await fh.getFile()).text()))
          if (parsed) {
            state = parsed
            localStorage.setItem(CFG.storageKey, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // まだ保存ファイルが無い場合は何もしない
        }
      } else {
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
    }
    renderStorageBar()
  }

  // ----- 共通UI部品 -----
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 500)
  }

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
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
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")
    const dot = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"
    let text = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      text = `保存先：PCフォルダ「${esc(dirHandle.name)}/${CFG.saveFile}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      text = `保存先：PCフォルダ「${esc(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) text += `（最終保存 ${lastSavedAt}）`
    let actions = `<span class="storage-note">※フォルダ自動保存はPC版Chrome／Edge対応</span>`
    if (fsSupported) {
      if (folderConnected) {
        actions = `<button type="button" class="btn btn-sm" data-action="folder-disconnect">フォルダ連携を解除</button>`
      } else if (folderNeedsReconnect) {
        actions = `<button type="button" class="btn btn-sm btn-warning" data-action="folder-reconnect">フォルダを再接続</button>
          <button type="button" class="btn btn-sm" data-action="folder-disconnect">解除</button>`
      } else {
        actions = `<button type="button" class="btn btn-sm btn-primary" data-action="folder-connect">PCフォルダ自動保存を設定</button>`
      }
    }
    bar.innerHTML = `<div class="storage-bar-inner"><div class="storage-status"><span class="${dot}"></span><span>${text}</span></div><div class="btn-row">${actions}</div></div>`
  }

  // ----- フォーム生成 -----
  function optionList(field, rec) {
    const raw =
      typeof field.options === "function" ? field.options(state, rec) : field.options || []
    return raw.map((o) => (Array.isArray(o) ? o : [o, o]))
  }

  function fieldHtml(field, rec) {
    const val = rec[field.key] == null ? "" : rec[field.key]
    const id = `f-${field.key}`
    const label = `<label class="form-label" for="${id}">${esc(field.label)}${field.required ? " *" : ""}</label>`
    const hint = field.hint ? `<div class="form-hint">${esc(field.hint)}</div>` : ""
    let control = ""
    if (field.type === "select") {
      control = `<select class="form-select" id="${id}" data-field="${field.key}">${optionList(
        field,
        rec,
      )
        .map(
          ([v, l]) =>
            `<option value="${esc(v)}"${String(v) === String(val) ? " selected" : ""}>${esc(l)}</option>`,
        )
        .join("")}</select>`
    } else if (field.type === "textarea") {
      control = `<textarea class="form-textarea" id="${id}" data-field="${field.key}">${esc(val)}</textarea>`
    } else {
      const type = field.type === "number" ? "number" : field.type === "date" ? "date" : "text"
      const extra = field.type === "number" ? ` inputmode="decimal" step="${field.step || 1}"` : ""
      control = `<input class="form-input" id="${id}" data-field="${field.key}" type="${type}" value="${esc(val)}"${extra} />`
    }
    return `<div class="form-group">${label}${control}${hint}</div>`
  }

  function formFieldsHtml(fields, rec) {
    let html = ""
    let i = 0
    while (i < fields.length) {
      const f = fields[i]
      const next = fields[i + 1]
      if (f.half && next && next.half) {
        html += `<div class="form-row">${fieldHtml(f, rec)}${fieldHtml(next, rec)}</div>`
        i += 2
      } else {
        html += fieldHtml(f, rec)
        i += 1
      }
    }
    return html
  }

  function readForm(tab, root, base) {
    const rec = { ...base }
    tab.fields.forEach((f) => {
      const el = root.querySelector(`[data-field="${f.key}"]`)
      if (!el) return
      rec[f.key] = f.type === "number" ? (el.value === "" ? "" : num(el.value)) : el.value.trim()
    })
    return rec
  }

  function getTab(id) {
    return TABS.find((t) => t.id === id)
  }

  // ----- モーダル -----
  let modalCtx = null

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
    modalCtx = null
  }

  function openModal(tabId, recordId) {
    const tab = getTab(tabId)
    const list = state.collections[tabId]
    const existing = recordId ? list.find((r) => r.id === recordId) : null
    const rec = existing ? { ...existing } : { id: uid(tabId), ...tab.newRecord() }
    modalCtx = { tab, rec, isNew: !existing }
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${existing ? "編集" : "新規登録"}｜${esc(tab.recordLabel)}</h3>
          <button type="button" class="modal-close" data-action="modal-close" aria-label="閉じる">×</button>
        </div>
        <div id="modal-form">${formFieldsHtml(tab.fields, rec)}</div>
        ${tab.preview ? `<div id="modal-preview" class="margin-preview"></div>` : ""}
        <div class="btn-row" style="justify-content:flex-end;margin-top:6px;">
          <button type="button" class="btn" data-action="modal-close">キャンセル</button>
          <button type="button" class="btn btn-primary" data-action="modal-save">保存する</button>
        </div>
      </div>`
    updatePreview()
  }

  function updatePreview() {
    if (!modalCtx || !modalCtx.tab.preview) return
    const box = document.getElementById("modal-preview")
    if (!box) return
    const vals = readForm(modalCtx.tab, document.getElementById("modal-form"), modalCtx.rec)
    box.innerHTML = modalCtx.tab.preview(vals, state)
  }

  function saveModal() {
    const { tab, rec, isNew } = modalCtx
    const vals = readForm(tab, document.getElementById("modal-form"), rec)
    for (const f of tab.fields) {
      if (f.required && (vals[f.key] === "" || vals[f.key] == null)) {
        showToast(`「${f.label}」を入力してください`)
        return
      }
    }
    const list = state.collections[tab.id]
    if (isNew) list.unshift(vals)
    else {
      const idx = list.findIndex((r) => r.id === vals.id)
      if (idx >= 0) list[idx] = vals
    }
    closeModal()
    persistState()
    renderAll()
    showToast("保存しました")
  }

  // ----- タブ描画 -----
  function filterRecords(tab) {
    const q = (ui.query[tab.id] || "").trim().toLowerCase()
    const st = ui.status[tab.id] || "all"
    return state.collections[tab.id].filter((r) => {
      if (st !== "all" && String(r[tab.statusField]) !== st) return false
      if (!q) return true
      return tab.searchKeys.some((k) =>
        String(r[k] == null ? "" : r[k])
          .toLowerCase()
          .includes(q),
      )
    })
  }

  function renderRecord(tab, r) {
    const badges = (tab.badges ? tab.badges(r, state) : [])
      .map((b) => `<span class="badge ${b.cls}">${esc(b.text)}</span>`)
      .join("")
    const meta = (tab.meta ? tab.meta(r, state) : [])
      .map(([l, v]) => `<span>${esc(l)}：<strong>${v}</strong></span>`)
      .join("")
    const bar = tab.bar ? tab.bar(r, state) : null
    const barHtml = bar
      ? `<div><div class="bar-label"><span>${esc(bar.label)}</span><span>${esc(bar.valueText)}</span></div><div class="bar-track"><div class="bar-fill ${bar.cls || ""}" style="width:${Math.max(0, Math.min(100, bar.pct))}%"></div></div></div>`
      : ""
    const notes = r[tab.notesKey || "notes"]
    const rowCls = tab.rowClass ? tab.rowClass(r, state) : ""
    return `<div class="record-item ${rowCls}">
      <div class="record-top">
        <div class="record-title-wrap"><h3 class="record-name">${esc(tab.cardTitle(r, state))}</h3>${badges}</div>
        <div class="record-actions">
          <button type="button" class="btn btn-sm" data-action="edit" data-tab="${tab.id}" data-id="${esc(r.id)}">編集</button>
          <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-tab="${tab.id}" data-id="${esc(r.id)}">削除</button>
        </div>
      </div>
      <div class="record-meta">${meta}</div>
      ${barHtml}
      ${notes ? `<p class="record-notes">${esc(notes)}</p>` : ""}
    </div>`
  }

  function renderDynamic(tab) {
    const box = document.getElementById(`dyn-${tab.id}`)
    if (!box) return
    const kpis = tab
      .kpis(state)
      .map(
        (k) =>
          `<div class="kpi-card"><div class="kpi-label">${esc(k.label)}</div><div class="kpi-value ${k.cls || ""}">${esc(k.value)}</div><div class="kpi-sub">${esc(k.sub || "")}</div></div>`,
      )
      .join("")
    const alerts = (tab.alerts ? tab.alerts(state) : [])
      .map((a) => `<div class="alert-box ${a.cls}">${esc(a.text)}</div>`)
      .join("")
    const extra = tab.extra ? tab.extra(state) : ""
    const records = filterRecords(tab)
    if (tab.sort) records.sort(tab.sort)
    const listHtml = records.length
      ? `<div class="record-list">${records.map((r) => renderRecord(tab, r)).join("")}</div>`
      : `<div class="empty-state"><h3>該当するデータがありません</h3><p>検索条件を変えるか、「＋ ${esc(tab.addLabel)}」から登録してください。</p></div>`
    box.innerHTML = `<div class="kpi-grid">${kpis}</div>${alerts}${extra}${listHtml}`
  }

  function renderTab(tab) {
    const section = document.getElementById(`tab-${tab.id}`)
    const statusOptions = [`<option value="all">すべての${esc(tab.statusLabel)}</option>`]
      .concat(
        Object.entries(tab.statuses).map(
          ([k, m]) =>
            `<option value="${esc(k)}"${(ui.status[tab.id] || "all") === k ? " selected" : ""}>${esc(m.label)}</option>`,
        ),
      )
      .join("")
    const settings = (tab.settings || []).length
      ? `<div class="card"><div class="card-header"><div><h2 class="card-title">${esc(tab.settingsTitle || "前提条件")}</h2><p class="card-subtitle">${esc(tab.settingsNote || "数値を変えると下の計算結果へすぐ反映されます。")}</p></div></div><div class="settings-grid">${tab.settings
          .map(
            (s) =>
              `<div class="form-group"><label class="form-label" for="s-${s.key}">${esc(s.label)}</label><input class="form-input" id="s-${s.key}" data-setting="${s.key}" type="number" inputmode="decimal" step="${s.step || 1}" value="${esc(state.settings[s.key])}" /></div>`,
          )
          .join("")}</div></div>`
      : ""
    section.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">${esc(tab.title)}</h2><p class="card-subtitle">${esc(tab.subtitle)}</p></div>
          <button type="button" class="btn btn-primary" data-action="add" data-tab="${tab.id}">＋ ${esc(tab.addLabel)}</button>
        </div>
        <div class="filter-bar">
          <input class="form-input" type="search" placeholder="${esc(tab.searchPlaceholder)}" value="${esc(ui.query[tab.id] || "")}" data-search="${tab.id}" aria-label="検索" />
          <select class="form-select" data-statusfilter="${tab.id}" aria-label="絞り込み">${statusOptions}</select>
        </div>
      </div>
      ${settings}
      <div id="dyn-${tab.id}"></div>`
    renderDynamic(tab)
  }

  // ----- データ管理タブ -----
  function renderDataTab() {
    const section = document.getElementById("tab-data")
    const rows = TABS.map((t) => {
      const n = state.collections[t.id].length
      return `<div class="data-row"><div><strong>${esc(t.icon)} ${esc(t.label)}</strong><div class="form-hint">${n}件</div></div><div class="btn-row"><button type="button" class="btn btn-sm" data-action="csv-export" data-tab="${t.id}">CSV出力</button><button type="button" class="btn btn-sm" data-action="csv-import" data-tab="${t.id}">CSV取込</button></div></div>`
    }).join("")
    section.innerHTML = `
      <div class="card">
        <div class="card-header"><div><h2 class="card-title">保存先とバックアップ</h2><p class="card-subtitle">入力データはこのブラウザ内（またはPC版Chrome／Edgeで選んだフォルダ）だけに保存され、外部へ送信されません。</p></div></div>
        <div class="alert-box info">ブラウザの履歴やサイトデータを消すと、ブラウザ内の保存データも消えます。大切な場合は、下の「PCフォルダ自動保存」か「JSONバックアップ」を使ってください。</div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" data-action="json-export">JSONバックアップを出力</button>
          <button type="button" class="btn" data-action="json-import">JSONバックアップから復元</button>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><div><h2 class="card-title">Excel対応CSV（UTF-8・BOM付き）</h2><p class="card-subtitle">見出し行付きで出力します。取込時は同じ見出しのCSVを選んでください（取込は現在のデータを置き換えます）。</p></div></div>
        <div class="data-rows">${rows}</div>
      </div>
      <div class="card">
        <div class="card-header"><div><h2 class="card-title">サンプルデータと初期化</h2><p class="card-subtitle">どちらも実行前に確認が出ます。</p></div></div>
        <div class="btn-row">
          <button type="button" class="btn btn-warning" data-action="reset-sample">サンプルデータを再投入</button>
          <button type="button" class="btn btn-danger" data-action="reset-all">すべて空にして初期化</button>
        </div>
      </div>
      <input type="file" id="file-json" accept="application/json,.json" class="hidden" />
      <input type="file" id="file-csv" accept=".csv,text/csv" class="hidden" />`
  }

  // ----- CSV -----
  function csvCell(v) {
    const s = String(v == null ? "" : v)
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  function exportCsv(tab) {
    const header = tab.fields.map((f) => csvCell(f.label)).join(",")
    const lines = state.collections[tab.id].map((r) =>
      tab.fields
        .map((f) => {
          if (f.type === "select" && Array.isArray(f.options)) {
            const hit = optionList(f, r).find(([v]) => String(v) === String(r[f.key]))
            return csvCell(hit ? hit[1] : r[f.key])
          }
          return csvCell(r[f.key])
        })
        .join(","),
    )
    downloadFile(
      `${CFG.id}-${tab.id}-${todayIso()}.csv`,
      `﻿${[header, ...lines].join("\r\n")}`,
      "text/csv;charset=utf-8",
    )
    showToast(`${tab.label}をCSV出力しました`)
  }

  function parseCsv(text) {
    const rows = []
    let row = []
    let cell = ""
    let inQ = false
    const src = text.replace(/^﻿/, "")
    for (let i = 0; i < src.length; i++) {
      const c = src[i]
      if (inQ) {
        if (c === '"' && src[i + 1] === '"') {
          cell += '"'
          i++
        } else if (c === '"') inQ = false
        else cell += c
      } else if (c === '"') inQ = true
      else if (c === ",") {
        row.push(cell)
        cell = ""
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && src[i + 1] === "\n") i++
        row.push(cell)
        rows.push(row)
        row = []
        cell = ""
      } else cell += c
    }
    if (cell !== "" || row.length) {
      row.push(cell)
      rows.push(row)
    }
    return rows.filter((r) => r.some((x) => x !== ""))
  }

  function importCsv(tab, text) {
    const rows = parseCsv(text)
    if (rows.length < 2) {
      showToast("CSVにデータ行がありません")
      return
    }
    const head = rows[0].map((h) => h.trim())
    const idx = tab.fields.map((f) => head.indexOf(f.label))
    if (idx.every((i) => i < 0)) {
      showToast("見出し行がこのタブのCSVと一致しません")
      return
    }
    const out = rows.slice(1).map((cells) => {
      const rec = { id: uid(tab.id), ...tab.newRecord() }
      tab.fields.forEach((f, k) => {
        if (idx[k] < 0) return
        let v = (cells[idx[k]] || "").trim()
        if (f.type === "number") v = v === "" ? "" : num(v)
        else if (f.type === "select" && Array.isArray(f.options)) {
          const hit = optionList(f, rec).find(([val, lab]) => lab === v || String(val) === v)
          v = hit ? hit[0] : rec[f.key]
        }
        rec[f.key] = v
      })
      return rec
    })
    if (!window.confirm(`${tab.label}を CSVの${out.length}件で置き換えます。よろしいですか？`))
      return
    state.collections[tab.id] = out
    persistState()
    renderAll()
    showToast(`${out.length}件を取り込みました`)
  }

  let csvTarget = null

  // ----- 画面全体 -----
  function switchTab(id) {
    ui.activeTab = id
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.toggle("active", b.dataset.tab === id))
    document
      .querySelectorAll(".tab-panel")
      .forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${id}`))
  }

  function renderAll() {
    TABS.forEach(renderTab)
    renderDataTab()
    switchTab(ui.activeTab)
  }

  // ----- イベント -----
  document.addEventListener("click", async (e) => {
    const tabBtn = e.target.closest(".tab-btn")
    if (tabBtn) {
      switchTab(tabBtn.dataset.tab)
      return
    }
    const el = e.target.closest("[data-action]")
    if (!el) {
      if (e.target.id === "modal-root") closeModal()
      return
    }
    const action = el.dataset.action
    const tabId = el.dataset.tab
    if (action === "add") openModal(tabId, null)
    else if (action === "edit") openModal(tabId, el.dataset.id)
    else if (action === "delete") {
      if (!window.confirm("このデータを削除します。よろしいですか？")) return
      state.collections[tabId] = state.collections[tabId].filter((r) => r.id !== el.dataset.id)
      persistState()
      renderAll()
      showToast("削除しました")
    } else if (action === "modal-close") closeModal()
    else if (action === "modal-save") saveModal()
    else if (action === "folder-connect") connectFolder()
    else if (action === "folder-reconnect") reconnectFolder()
    else if (action === "folder-disconnect") disconnectFolder()
    else if (action === "json-export") {
      downloadFile(
        `${CFG.id}-backup-${todayIso()}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを出力しました")
    } else if (action === "json-import") document.getElementById("file-json").click()
    else if (action === "csv-export") exportCsv(getTab(tabId))
    else if (action === "csv-import") {
      csvTarget = tabId
      document.getElementById("file-csv").click()
    } else if (action === "reset-sample") {
      if (!window.confirm("現在のデータをサンプルデータで置き換えます。よろしいですか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    } else if (action === "reset-all") {
      if (!window.confirm("すべてのデータを削除して空にします。元に戻せません。よろしいですか？"))
        return
      TABS.forEach((t) => {
        state.collections[t.id] = []
      })
      persistState()
      renderAll()
      showToast("すべて初期化しました")
    }
  })

  document.addEventListener("input", (e) => {
    const t = e.target
    if (t.dataset.search) {
      ui.query[t.dataset.search] = t.value
      renderDynamic(getTab(t.dataset.search))
    } else if (t.dataset.setting) {
      state.settings[t.dataset.setting] = t.value === "" ? 0 : num(t.value)
      persistState()
      TABS.forEach(renderDynamic)
    } else if (modalCtx && t.closest("#modal-form")) {
      updatePreview()
    }
  })

  document.addEventListener("change", async (e) => {
    const t = e.target
    if (t.dataset.statusfilter) {
      ui.status[t.dataset.statusfilter] = t.value
      renderDynamic(getTab(t.dataset.statusfilter))
    } else if (t.id === "file-json" && t.files[0]) {
      try {
        const parsed = normalizeState(JSON.parse(await t.files[0].text()))
        if (!parsed) throw new Error("bad")
        if (!window.confirm("現在のデータをバックアップの内容で置き換えます。よろしいですか？"))
          return
        state = parsed
        persistState()
        renderAll()
        showToast("バックアップから復元しました")
      } catch {
        showToast("JSONの形式が正しくありません")
      }
      t.value = ""
    } else if (t.id === "file-csv" && t.files[0]) {
      const tab = getTab(csvTarget)
      if (tab) importCsv(tab, await t.files[0].text())
      t.value = ""
    }
  })

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalCtx) closeModal()
  })

  // ----- 起動 -----
  const hashTab = (location.hash.match(/tab=([a-z0-9]+)/) || [])[1]
  if (hashTab === "data" || TABS.some((t) => t.id === hashTab)) ui.activeTab = hashTab
  renderAll()
  renderStorageBar()
  initFolderHandle()
})()
