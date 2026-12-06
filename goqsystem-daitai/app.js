;(() => {
  "use strict"

  // ===== GoQSystem代替：通販の受注・売上KPI／リピート注文／送り状出荷 =====
  const CHANNELS = ["自社サイト", "電話注文", "FAX注文", "LP（広告）", "定期購入"]
  const PAYMENTS = ["クレジットカード", "代金引換", "後払い", "銀行振込"]
  const ORDER_STATUS = {
    received: { label: "受付", cls: "badge-info" },
    packing: { label: "出荷準備", cls: "badge-warn" },
    shipped: { label: "出荷済", cls: "badge-ok" },
    cancelled: { label: "キャンセル", cls: "badge-muted" },
  }
  const OPEN_STATUSES = ["received", "packing"]
  const CARRIER_NAMES = ["ヤマト運輸", "佐川急便", "日本郵便"]
  const PERIODS = [
    { value: "7", label: "直近7日" },
    { value: "30", label: "直近30日" },
    { value: "90", label: "直近90日" },
    { value: "0", label: "全期間" },
  ]
  const HORIZONS = [
    { value: "3", label: "3日以内" },
    { value: "7", label: "7日以内" },
    { value: "14", label: "14日以内" },
    { value: "30", label: "30日以内" },
  ]
  const SUB_STATUS = {
    active: { label: "継続中", cls: "badge-ok" },
    paused: { label: "一時停止", cls: "badge-muted" },
  }

  const APP = {
    key: "goqsystem-daitai",
    collectionKeys: ["orders", "products", "subscribers"],
    csv: [
      {
        key: "orders",
        label: "受注",
        file: "orders",
        headers: [
          "ID",
          "受注番号",
          "受注日",
          "注文者",
          "経路",
          "郵便番号",
          "住所",
          "電話番号",
          "SKU",
          "数量",
          "金額",
          "支払方法",
          "定期",
          "ステータス",
          "配送会社",
          "追跡番号",
          "出荷日",
          "メモ",
        ],
        row: (o) => [
          o.id,
          o.orderNo,
          o.orderedAt,
          o.customer,
          o.channel,
          o.zip,
          o.address,
          o.tel,
          o.sku,
          o.qty,
          o.amount,
          o.payment,
          o.channel === "定期購入" ? "定期" : "通常",
          (ORDER_STATUS[o.status] || {}).label || o.status,
          o.carrier,
          o.trackingNo,
          o.shipDate,
          o.note,
        ],
      },
      {
        key: "products",
        label: "商品在庫",
        file: "products",
        headers: [
          "ID",
          "SKU",
          "商品名",
          "通常価格",
          "定期価格",
          "在庫数",
          "安全在庫",
          "定期サイクル(日)",
        ],
        row: (p) => [p.id, p.sku, p.name, p.price, p.subPrice, p.stock, p.safety, p.cycleDays],
      },
      {
        key: "subscribers",
        label: "定期顧客",
        file: "subscribers",
        headers: [
          "ID",
          "顧客名",
          "郵便番号",
          "住所",
          "電話番号",
          "SKU",
          "数量",
          "サイクル(日)",
          "前回受注日",
          "次回予定日",
          "状態",
          "メモ",
        ],
        row: (s) => [
          s.id,
          s.customer,
          s.zip,
          s.address,
          s.tel,
          s.sku,
          s.qty,
          s.cycleDays,
          s.lastOrderDate,
          nextDueDate(s),
          (SUB_STATUS[s.status] || {}).label || s.status,
          s.note,
        ],
      },
    ],
    createDefault() {
      return {
        activeTab: "dash",
        orders: [
          {
            id: "gq-o1",
            orderNo: "GQ-20261207-0001",
            orderedAt: addDays(0),
            customer: "中村 恭子",
            channel: "自社サイト",
            zip: "166-0003",
            address: "東京都杉並区高円寺南2-4-6 ハイム高円寺305",
            tel: "090-4412-3380",
            sku: "ORG-ALC-30",
            qty: 2,
            amount: 7960,
            payment: "クレジットカード",
            status: "received",
            carrier: "",
            trackingNo: "",
            shipDate: "",
            note: "初回購入。お試しパンフレット同梱",
            stockDeducted: false,
          },
          {
            id: "gq-o2",
            orderNo: "GQ-20261206-0014",
            orderedAt: addDays(-1),
            customer: "藤田 正樹",
            channel: "電話注文",
            zip: "540-0012",
            address: "大阪府大阪市中央区谷町1-5-7 谷町ビル6F",
            tel: "06-6941-2208",
            sku: "SPL-GLC-60",
            qty: 1,
            amount: 4780,
            payment: "代金引換",
            status: "packing",
            carrier: "ヤマト運輸",
            trackingNo: "",
            shipDate: "",
            note: "午前中配達希望",
            stockDeducted: false,
          },
          {
            id: "gq-o3",
            orderNo: "GQ-20261205-0007",
            orderedAt: addDays(-2),
            customer: "岡田 千春",
            channel: "定期購入",
            zip: "330-0846",
            address: "埼玉県さいたま市大宮区大門町3-8 大宮パークハイツ1002",
            tel: "048-641-7753",
            sku: "ORG-ALC-30",
            qty: 1,
            amount: 3580,
            payment: "クレジットカード",
            status: "shipped",
            carrier: "佐川急便",
            trackingNo: "5190-3348-2201",
            shipDate: addDays(-1),
            note: "定期3回目",
            stockDeducted: true,
          },
          {
            id: "gq-o4",
            orderNo: "GQ-20261204-0022",
            orderedAt: addDays(-3),
            customer: "長谷川 健",
            channel: "LP（広告）",
            zip: "460-0003",
            address: "愛知県名古屋市中区錦2-9-1 錦プラザ904",
            tel: "052-203-9916",
            sku: "CSM-LOT-120",
            qty: 3,
            amount: 9900,
            payment: "後払い",
            status: "shipped",
            carrier: "ヤマト運輸",
            trackingNo: "4412-7766-0183",
            shipDate: addDays(-2),
            note: "Instagram広告経由・まとめ買い",
            stockDeducted: true,
          },
          {
            id: "gq-o5",
            orderNo: "GQ-20261203-0009",
            orderedAt: addDays(-4),
            customer: "村上 直美",
            channel: "FAX注文",
            zip: "730-0011",
            address: "広島県広島市中区基町4-3 基町クレド団地12-801",
            tel: "082-228-4417",
            sku: "TEA-BLK-20",
            qty: 5,
            amount: 7400,
            payment: "銀行振込",
            status: "received",
            carrier: "",
            trackingNo: "",
            shipDate: "",
            note: "入金確認後に出荷",
            stockDeducted: false,
          },
          {
            id: "gq-o6",
            orderNo: "GQ-20261202-0003",
            orderedAt: addDays(-5),
            customer: "近藤 隆",
            channel: "自社サイト",
            zip: "980-0014",
            address: "宮城県仙台市青葉区本町2-6-1 本町第一ビル7F",
            tel: "022-266-0951",
            sku: "SPL-COL-90",
            qty: 1,
            amount: 6980,
            payment: "クレジットカード",
            status: "cancelled",
            carrier: "",
            trackingNo: "",
            shipDate: "",
            note: "お客様都合によりキャンセル",
            stockDeducted: false,
          },
        ],
        products: [
          {
            id: "gq-p1",
            sku: "ORG-ALC-30",
            name: "国産大麦若葉 オーガニック青汁 30包",
            price: 3980,
            subPrice: 3580,
            stock: 142,
            safety: 40,
            cycleDays: 30,
          },
          {
            id: "gq-p2",
            sku: "SPL-GLC-60",
            name: "グルコサミン＆コンドロイチン 60粒",
            price: 4780,
            subPrice: 4300,
            stock: 58,
            safety: 30,
            cycleDays: 45,
          },
          {
            id: "gq-p3",
            sku: "CSM-LOT-120",
            name: "高保湿ローション 120ml",
            price: 3300,
            subPrice: 2970,
            stock: 22,
            safety: 30,
            cycleDays: 60,
          },
          {
            id: "gq-p4",
            sku: "TEA-BLK-20",
            name: "北海道産黒豆茶 ティーバッグ20包",
            price: 1480,
            subPrice: 1330,
            stock: 4,
            safety: 10,
            cycleDays: 30,
          },
          {
            id: "gq-p5",
            sku: "SPL-COL-90",
            name: "低分子コラーゲンペプチド 90日分",
            price: 6980,
            subPrice: 6280,
            stock: 36,
            safety: 15,
            cycleDays: 90,
          },
          {
            id: "gq-p6",
            sku: "FD-HTS-10",
            name: "ほたて入り海鮮スープ 10食セット",
            price: 2980,
            subPrice: 2680,
            stock: 64,
            safety: 20,
            cycleDays: 30,
          },
        ],
        subscribers: [
          {
            id: "gq-s1",
            zip: "330-0846",
            address: "埼玉県さいたま市大宮区大門町3-8 大宮パークハイツ1002",
            tel: "048-641-7753",
            customer: "岡田 千春",
            sku: "ORG-ALC-30",
            qty: 1,
            cycleDays: 30,
            lastOrderDate: addDays(-2),
            status: "active",
            note: "定期3回目。次回は約1か月後",
          },
          {
            id: "gq-s2",
            zip: "604-8005",
            address: "京都府京都市中京区河原町通四条上る 河原町マンション501",
            tel: "075-221-6630",
            customer: "小野 美和",
            sku: "SPL-GLC-60",
            qty: 1,
            cycleDays: 45,
            lastOrderDate: addDays(-42),
            status: "active",
            note: "",
          },
          {
            id: "gq-s3",
            zip: "231-0023",
            address: "神奈川県横浜市中区山下町25 山下町ハイツ208",
            tel: "045-651-2284",
            customer: "菊池 勇",
            sku: "ORG-ALC-30",
            qty: 3,
            cycleDays: 30,
            lastOrderDate: addDays(-35),
            status: "active",
            note: "カード更新確認中。連絡がつけば受注化",
          },
          {
            id: "gq-s4",
            zip: "420-0034",
            address: "静岡県静岡市葵区常磐町2-4-1 常磐ビル4F",
            tel: "054-252-7719",
            customer: "西村 さくら",
            sku: "CSM-LOT-120",
            qty: 2,
            cycleDays: 60,
            lastOrderDate: addDays(-58),
            status: "active",
            note: "",
          },
          {
            id: "gq-s5",
            zip: "390-0815",
            address: "長野県松本市深志1-3-5 深志コーポ103",
            tel: "0263-33-8845",
            customer: "内田 雅人",
            sku: "TEA-BLK-20",
            qty: 2,
            cycleDays: 30,
            lastOrderDate: addDays(-29),
            status: "active",
            note: "在庫が少ないため入荷待ちの可能性あり",
          },
          {
            id: "gq-s6",
            zip: "700-0901",
            address: "岡山県岡山市北区本町6-30 本町レジデンス1203",
            tel: "086-224-5502",
            customer: "平野 久美子",
            sku: "SPL-COL-90",
            qty: 1,
            cycleDays: 90,
            lastOrderDate: addDays(-30),
            status: "paused",
            note: "入院のため3か月お休み",
          },
        ],
        filters: { query: "", status: "all" },
        ui: { period: "30", horizon: "7", shipFilter: "open", carrier: "ヤマト運輸", selected: [] },
      }
    },
    tabs: [],
  }

  function findProduct(sku) {
    return state.products.find((p) => p.sku === sku)
  }

  function nextDueDate(s) {
    const d = parseDate(s.lastOrderDate)
    if (!d) return ""
    d.setDate(d.getDate() + (Number(s.cycleDays) || 30))
    return fmtDate(d)
  }

  function setOrderStatus(order, next) {
    const prev = order.status
    if (prev === next) return
    const p = findProduct(order.sku)
    const qty = Number(order.qty) || 0
    if (next === "shipped") {
      if (!order.stockDeducted && p) p.stock = Math.max(0, (Number(p.stock) || 0) - qty)
      order.stockDeducted = true
      if (!order.shipDate) order.shipDate = todayStr()
    }
    if (prev === "shipped" && next !== "shipped" && order.stockDeducted) {
      if (p) p.stock = (Number(p.stock) || 0) + qty
      order.stockDeducted = false
      order.shipDate = ""
    }
    order.status = next
  }

  function refreshAll() {
    persistState()
    ;["dash", "repeat", "ship"].forEach((id) => renderTab(id))
  }

  function inPeriod(o) {
    const days = Number(state.ui.period) || 0
    if (!days) return true
    const diff = daysFromToday(o.orderedAt)
    return diff !== null && diff > -days && diff <= 0
  }

  function openOrderModal(o) {
    const skuOptions = state.products.length
      ? state.products.map((p) => ({ value: p.sku, label: `${p.sku}｜${p.name}` }))
      : [{ value: "", label: "（先に商品を登録してください）" }]
    openFormModal({
      title: o ? "受注を編集" : "受注を登録",
      submitLabel: o ? "更新する" : "登録する",
      fields: [
        { key: "orderNo", label: "受注番号", type: "text", required: true },
        { key: "orderedAt", label: "受注日", type: "date", required: true },
        { key: "customer", label: "注文者", type: "text", required: true },
        { key: "channel", label: "受注経路", type: "select", options: CHANNELS },
        { key: "zip", label: "郵便番号", type: "text" },
        { key: "tel", label: "電話番号", type: "text" },
        { key: "address", label: "お届け先住所", type: "text", full: true },
        { key: "sku", label: "商品", type: "select", options: skuOptions, full: true },
        { key: "qty", label: "数量", type: "number", min: 1 },
        { key: "amount", label: "金額（0なら価格×数量）", type: "number", min: 0 },
        { key: "payment", label: "支払方法", type: "select", options: PAYMENTS },
        { key: "note", label: "メモ", type: "text" },
      ],
      values: o || {
        orderedAt: todayStr(),
        channel: CHANNELS[0],
        payment: PAYMENTS[0],
        qty: 1,
        amount: 0,
        sku: state.products[0] ? state.products[0].sku : "",
      },
      onSubmit(v) {
        const p = findProduct(v.sku)
        const unit = p ? (v.channel === "定期購入" ? p.subPrice : p.price) : 0
        const qty = Math.max(1, v.qty)
        const amount = v.amount > 0 ? v.amount : unit * qty
        if (o) {
          const wasShipped = o.status === "shipped"
          if (wasShipped) setOrderStatus(o, "packing")
          Object.assign(o, v, { qty, amount })
          if (wasShipped) setOrderStatus(o, "shipped")
          showToast("受注を更新しました")
        } else {
          state.orders.unshift({
            id: uid("gq-o"),
            ...v,
            qty,
            amount,
            status: "received",
            carrier: "",
            trackingNo: "",
            shipDate: "",
            stockDeducted: false,
          })
          showToast("受注を登録しました")
        }
        refreshAll()
      },
    })
  }

  function barRows(map, unitFmt) {
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1])
    const max = Math.max(1, ...entries.map((e) => e[1]))
    if (!entries.length) return `<div class="empty-state"><p>該当する受注がありません。</p></div>`
    return `<div class="mini-bars">${entries
      .map(
        ([label, val]) => `
      <div class="mini-bar-row">
        <span class="mini-bar-label" title="${esc(label)}">${esc(label)}</span>
        <div class="bar-track"><div class="bar-fill main" style="width:${Math.max(2, Math.round((val / max) * 100))}%"></div></div>
        <span class="mini-bar-value">${unitFmt(val)}</span>
      </div>`,
      )
      .join("")}</div>`
  }

  const DASH_TAB = {
    id: "dash",
    html() {
      const f = state.filters
      const q = (f.query || "").trim().toLowerCase()
      const valid = state.orders.filter((o) => o.status !== "cancelled" && inPeriod(o))
      const sales = valid.reduce((s, o) => s + (Number(o.amount) || 0), 0)
      const subCount = valid.filter((o) => o.channel === "定期購入").length
      const cancelled = state.orders.filter((o) => o.status === "cancelled" && inPeriod(o)).length
      const all = state.orders.filter(inPeriod).length
      const byChannel = {}
      const byProduct = {}
      valid.forEach((o) => {
        byChannel[o.channel] = (byChannel[o.channel] || 0) + (Number(o.amount) || 0)
        const p = findProduct(o.sku)
        const name = p ? p.name : o.sku
        byProduct[name] = (byProduct[name] || 0) + (Number(o.amount) || 0)
      })
      const days = []
      for (let i = 6; i >= 0; i -= 1) {
        const key = addDays(-i)
        const total = state.orders
          .filter((o) => o.status !== "cancelled" && o.orderedAt === key)
          .reduce((s, o) => s + (Number(o.amount) || 0), 0)
        days.push({ key, total })
      }
      const maxDay = Math.max(1, ...days.map((d) => d.total))
      const list = state.orders.filter((o) => {
        if (f.status !== "all" && o.status !== f.status) return false
        if (!q) return true
        return `${o.orderNo} ${o.customer} ${o.sku} ${o.channel}`.toLowerCase().includes(q)
      })
      return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">受注・売上KPIダッシュボード</h2>
            <p class="card-subtitle">集計期間を切り替えて、売上・受注件数・客単価・定期比率を確認します。</p>
          </div>
          <select id="dash-period" class="form-select" style="width:auto;" data-change="period" aria-label="集計期間">${optionsHtml(PERIODS, state.ui.period)}</select>
        </div>
        <div class="kpi-grid" style="margin-bottom:0;">
          <div class="kpi-card"><div class="kpi-label">売上合計</div><div class="kpi-value primary">${fmtYen(sales)}</div><div class="kpi-sub">キャンセルを除く</div></div>
          <div class="kpi-card"><div class="kpi-label">受注件数</div><div class="kpi-value">${fmtNum(valid.length)} 件</div><div class="kpi-sub">未出荷 ${fmtNum(valid.filter((o) => OPEN_STATUSES.includes(o.status)).length)} 件</div></div>
          <div class="kpi-card"><div class="kpi-label">客単価</div><div class="kpi-value accent">${fmtYen(valid.length ? sales / valid.length : 0)}</div><div class="kpi-sub">売上÷受注件数</div></div>
          <div class="kpi-card"><div class="kpi-label">定期購入比率</div><div class="kpi-value success">${valid.length ? Math.round((subCount / valid.length) * 100) : 0}%</div><div class="kpi-sub">キャンセル率 ${all ? Math.round((cancelled / all) * 100) : 0}%</div></div>
        </div>
      </div>
      <div class="grid-2-equal">
        <div class="card">
          <h3 class="section-title">直近7日間の日別売上</h3>
          <div class="day-chart" role="img" aria-label="直近7日間の日別売上">
            ${days
              .map(
                (d) => `
              <div class="day-col">
                <span class="day-val">${d.total ? Math.round(d.total / 1000) + "k" : "-"}</span>
                <div class="day-bar-wrap"><div class="day-bar" style="height:${Math.round((d.total / maxDay) * 100)}%"></div></div>
                <span class="day-label">${esc(d.key.slice(5).replace("-", "/"))}</span>
              </div>`,
              )
              .join("")}
          </div>
        </div>
        <div class="card">
          <h3 class="section-title">受注経路別の売上</h3>
          ${barRows(byChannel, fmtYen)}
        </div>
      </div>
      <div class="card">
        <h3 class="section-title">商品別の売上</h3>
        ${barRows(byProduct, fmtYen)}
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">受注一覧</h2>
            <p class="card-subtitle">ステータスを変更すると、出荷済にした時点で在庫が自動で減算されます。</p>
          </div>
          <button type="button" class="btn btn-primary" data-click="addOrder">＋ 受注を登録</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="dash-search" class="form-input" data-input="search" placeholder="受注番号・注文者・SKUで検索" value="${esc(f.query)}" />
          <select id="dash-status" class="form-select" data-change="statusFilter">
            ${optionsHtml(
              Object.keys(ORDER_STATUS).map((k) => ({ value: k, label: ORDER_STATUS[k].label })),
              f.status,
              "ステータス：すべて",
            )}
          </select>
        </div>
        ${
          list.length
            ? `<div class="item-list">${list
                .map((o) => {
                  const st = ORDER_STATUS[o.status] || ORDER_STATUS.received
                  const p = findProduct(o.sku)
                  return `
              <article class="item">
                <div class="item-top">
                  <h3 class="item-title">${esc(o.orderNo)}</h3>
                  <div class="item-badges">${badge(o.channel, o.channel === "定期購入" ? "badge-purple" : "badge-main")}${badge(st.label, st.cls)}</div>
                </div>
                <div class="item-meta">
                  <span><strong>受注日：</strong>${esc(o.orderedAt)}</span>
                  <span><strong>注文者：</strong>${esc(o.customer)}</span>
                  <span><strong>商品：</strong>${esc(p ? p.name : o.sku)} × ${fmtNum(o.qty)}</span>
                  <span><strong>金額：</strong>${fmtYen(o.amount)}（${esc(o.payment)}）</span>
                </div>
                ${o.note ? `<p class="item-note">${esc(o.note)}</p>` : ""}
                <div class="item-actions">
                  <select class="form-select" data-change="setStatus" data-id="${esc(o.id)}" aria-label="ステータス変更">
                    ${optionsHtml(
                      Object.keys(ORDER_STATUS).map((k) => ({
                        value: k,
                        label: ORDER_STATUS[k].label,
                      })),
                      o.status,
                    )}
                  </select>
                  <button type="button" class="btn btn-sm" data-click="editOrder" data-id="${esc(o.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-click="delOrder" data-id="${esc(o.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state"><h3>該当する受注がありません</h3><p>条件を変更するか、受注を登録してください。</p></div>`
        }
      </div>`
    },
    handlers: {
      click: {
        addOrder: () => openOrderModal(null),
        editOrder: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (o) openOrderModal(o)
        },
        delOrder: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (!o || !window.confirm(`受注「${o.orderNo}」を削除しますか？`)) return
          if (o.status === "shipped") setOrderStatus(o, "received")
          state.orders = state.orders.filter((x) => x.id !== o.id)
          refreshAll()
          showToast("受注を削除しました")
        },
      },
      change: {
        period: (el) => {
          state.ui.period = el.value
          commit("dash")
        },
        statusFilter: (el) => {
          state.filters.status = el.value
          commit("dash")
        },
        setStatus: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (!o) return
          setOrderStatus(o, el.value)
          refreshAll()
          showToast(`ステータスを「${ORDER_STATUS[o.status].label}」に更新しました`)
        },
      },
      input: {
        search: (el) => {
          state.filters.query = el.value
          commit("dash")
        },
      },
    },
  }

  function openProductModal(p) {
    openFormModal({
      title: p ? "商品を編集" : "商品を追加",
      submitLabel: p ? "更新する" : "追加する",
      fields: [
        { key: "sku", label: "SKU", type: "text", required: true },
        { key: "cycleDays", label: "定期サイクル（日）", type: "number", min: 1 },
        { key: "name", label: "商品名", type: "text", required: true, full: true },
        { key: "price", label: "通常価格（円）", type: "number", min: 0 },
        { key: "subPrice", label: "定期価格（円）", type: "number", min: 0 },
        { key: "stock", label: "在庫数", type: "number", min: 0 },
        { key: "safety", label: "安全在庫", type: "number", min: 0 },
      ],
      values: p || { price: 0, subPrice: 0, stock: 0, safety: 10, cycleDays: 30 },
      onSubmit(v) {
        if (p) {
          Object.assign(p, v)
          showToast("商品を更新しました")
        } else {
          state.products.unshift({ id: uid("gq-p"), ...v })
          showToast("商品を追加しました")
        }
        refreshAll()
      },
    })
  }

  function openSubscriberModal(s) {
    openFormModal({
      title: s ? "定期顧客を編集" : "定期顧客を追加",
      submitLabel: s ? "更新する" : "追加する",
      fields: [
        { key: "customer", label: "顧客名", type: "text", required: true },
        {
          key: "sku",
          label: "定期商品",
          type: "select",
          options: state.products.length
            ? state.products.map((p) => ({ value: p.sku, label: `${p.sku}｜${p.name}` }))
            : [{ value: "", label: "（商品未登録）" }],
        },
        { key: "qty", label: "数量", type: "number", min: 1 },
        { key: "cycleDays", label: "サイクル（日）", type: "number", min: 1 },
        { key: "zip", label: "郵便番号", type: "text" },
        { key: "tel", label: "電話番号", type: "text" },
        { key: "address", label: "お届け先住所", type: "text", full: true },
        { key: "lastOrderDate", label: "前回受注日", type: "date", required: true },
        {
          key: "status",
          label: "状態",
          type: "select",
          options: Object.keys(SUB_STATUS).map((k) => ({ value: k, label: SUB_STATUS[k].label })),
        },
        { key: "note", label: "メモ", type: "text", full: true },
      ],
      values: s || {
        qty: 1,
        cycleDays: 30,
        lastOrderDate: todayStr(),
        status: "active",
        sku: state.products[0] ? state.products[0].sku : "",
      },
      onSubmit(v) {
        if (s) {
          Object.assign(s, v)
          showToast("定期顧客を更新しました")
        } else {
          state.subscribers.unshift({ id: uid("gq-s"), ...v })
          showToast("定期顧客を追加しました")
        }
        refreshAll()
      },
    })
  }

  function repeatDue(horizon) {
    return state.subscribers
      .filter((s) => s.status === "active")
      .map((s) => ({ s, due: nextDueDate(s), diff: daysFromToday(nextDueDate(s)) }))
      .filter((x) => x.diff !== null && x.diff <= horizon)
      .sort((a, b) => a.diff - b.diff)
  }

  const REPEAT_TAB = {
    id: "repeat",
    html() {
      const horizon = Number(state.ui.horizon) || 7
      const due = repeatDue(horizon)
      const demand = {}
      due.forEach(({ s }) => {
        demand[s.sku] = (demand[s.sku] || 0) + (Number(s.qty) || 0)
      })
      const open = {}
      state.orders
        .filter((o) => OPEN_STATUSES.includes(o.status))
        .forEach((o) => {
          open[o.sku] = (open[o.sku] || 0) + (Number(o.qty) || 0)
        })
      const rows = state.products.map((p) => {
        const need = (open[p.sku] || 0) + (demand[p.sku] || 0)
        const remain = (Number(p.stock) || 0) - need
        let lv = { label: "充足", cls: "badge-ok", key: "ok" }
        if (remain < 0) lv = { label: "不足", cls: "badge-danger", key: "short" }
        else if (remain < (Number(p.safety) || 0))
          lv = { label: "要補充", cls: "badge-warn", key: "low" }
        return { p, need, remain, lv, rep: demand[p.sku] || 0, op: open[p.sku] || 0 }
      })
      const shortages = rows.filter((r) => r.lv.key === "short")
      const forecast = due.reduce((sum, { s }) => {
        const p = findProduct(s.sku)
        return sum + (p ? (Number(p.subPrice) || 0) * (Number(s.qty) || 0) : 0)
      }, 0)
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">継続中の定期顧客</div><div class="kpi-value">${fmtNum(state.subscribers.filter((s) => s.status === "active").length)} 名</div><div class="kpi-sub">一時停止 ${fmtNum(state.subscribers.filter((s) => s.status === "paused").length)} 名</div></div>
        <div class="kpi-card"><div class="kpi-label">リピート予定（${horizon}日以内）</div><div class="kpi-value accent">${fmtNum(due.length)} 件</div><div class="kpi-sub">期日超過 ${fmtNum(due.filter((x) => x.diff < 0).length)} 件を含む</div></div>
        <div class="kpi-card"><div class="kpi-label">予定売上</div><div class="kpi-value primary">${fmtYen(forecast)}</div><div class="kpi-sub">定期価格×数量</div></div>
        <div class="kpi-card"><div class="kpi-label">在庫不足の商品</div><div class="kpi-value" style="color:var(--danger);">${fmtNum(shortages.length)} 件</div><div class="kpi-sub">未出荷＋リピート需要で判定</div></div>
      </div>
      ${
        shortages.length
          ? `<div class="alert-box danger"><strong>⚠ リピート注文を出荷すると在庫が不足します</strong><ul>${shortages
              .map(
                (r) =>
                  `<li>${esc(r.p.name)}：在庫 ${fmtNum(r.p.stock)} ／ 需要 ${fmtNum(r.need)}（未出荷 ${fmtNum(r.op)}＋リピート ${fmtNum(r.rep)}） → ${fmtNum(-r.remain)}個不足</li>`,
              )
              .join("")}</ul></div>`
          : `<div class="alert-box ok">${horizon}日以内のリピート注文は、現在の在庫で出荷できます。</div>`
      }
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">リピート注文チェック</h2>
            <p class="card-subtitle">前回受注日＋サイクルで次回予定日を計算し、期日が近い定期顧客を一覧にします。</p>
          </div>
          <div class="btn-row">
            <select id="rep-horizon" class="form-select" style="width:auto;" data-change="horizon" aria-label="確認期間">${optionsHtml(HORIZONS, state.ui.horizon)}</select>
            <button type="button" class="btn btn-primary btn-sm" data-click="addSub">＋ 定期顧客を追加</button>
          </div>
        </div>
        ${
          due.length
            ? `<div class="item-list">${due
                .map(({ s, due: dueDate, diff }) => {
                  const p = findProduct(s.sku)
                  const tag =
                    diff < 0
                      ? badge(`期日超過 ${-diff}日`, "badge-danger")
                      : diff === 0
                        ? badge("本日", "badge-warn")
                        : badge(`あと${diff}日`, "badge-info")
                  return `
              <article class="item ${diff < 0 ? "is-alert" : ""}">
                <div class="item-top"><h3 class="item-title">${esc(s.customer)} 様</h3><div class="item-badges">${tag}</div></div>
                <div class="item-meta">
                  <span><strong>商品：</strong>${esc(p ? p.name : s.sku)} × ${fmtNum(s.qty)}</span>
                  <span><strong>サイクル：</strong>${fmtNum(s.cycleDays)}日</span>
                  <span><strong>前回：</strong>${esc(s.lastOrderDate)}</span>
                  <span><strong>次回予定：</strong>${esc(dueDate)}</span>
                  <span><strong>予定金額：</strong>${fmtYen(p ? p.subPrice * s.qty : 0)}</span>
                </div>
                ${s.note ? `<p class="item-note">${esc(s.note)}</p>` : ""}
                <div class="item-actions">
                  <button type="button" class="btn btn-sm btn-primary" data-click="makeOrder" data-id="${esc(s.id)}">受注化する</button>
                  <button type="button" class="btn btn-sm" data-click="toggleSub" data-id="${esc(s.id)}">一時停止</button>
                  <button type="button" class="btn btn-sm" data-click="editSub" data-id="${esc(s.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-click="delSub" data-id="${esc(s.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state"><h3>${horizon}日以内にリピート予定の顧客はいません</h3><p>確認期間を広げるか、定期顧客を追加してください。</p></div>`
        }
        ${(() => {
          const others = state.subscribers.filter((s) => !due.some((x) => x.s.id === s.id))
          if (!others.length) return ""
          return `<h3 class="section-title section-gap">対象外の定期顧客（期間外・一時停止）</h3>
          <div class="item-list">${others
            .map(
              (s) => `
            <article class="item">
              <div class="item-top"><h3 class="item-title">${esc(s.customer)} 様</h3>${badge(SUB_STATUS[s.status].label, SUB_STATUS[s.status].cls)}</div>
              <div class="item-meta"><span>次回予定：${esc(nextDueDate(s))}</span><span>${esc((findProduct(s.sku) || { name: s.sku }).name)} × ${fmtNum(s.qty)}</span></div>
              ${s.note ? `<p class="item-note">${esc(s.note)}</p>` : ""}
              <div class="item-actions">
                <button type="button" class="btn btn-sm" data-click="toggleSub" data-id="${esc(s.id)}">${s.status === "paused" ? "再開する" : "一時停止"}</button>
                <button type="button" class="btn btn-sm" data-click="editSub" data-id="${esc(s.id)}">編集</button>
                <button type="button" class="btn btn-sm btn-danger" data-click="delSub" data-id="${esc(s.id)}">削除</button>
              </div>
            </article>`,
            )
            .join("")}</div>`
        })()}
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">商品在庫（リピート需要を反映）</h2>
            <p class="card-subtitle">「在庫−未出荷受注−${horizon}日以内のリピート需要」が安全在庫を下回ると要補充、マイナスなら不足です。</p>
          </div>
          <button type="button" class="btn btn-sm" data-click="addProduct">＋ 商品を追加</button>
        </div>
        <div class="item-list">${rows
          .map(({ p, need, remain, lv, rep, op }) => {
            const pct = Math.min(
              100,
              Math.round(((Number(p.stock) || 0) / Math.max(1, (Number(p.safety) || 1) * 4)) * 100),
            )
            return `
          <article class="item ${lv.key === "short" ? "is-alert" : ""}">
            <div class="item-top"><h3 class="item-title">${esc(p.name)}</h3><div class="item-badges">${badge(lv.label, lv.cls)}</div></div>
            <div class="item-meta">
              <span><strong>SKU：</strong>${esc(p.sku)}</span>
              <span><strong>在庫：</strong>${fmtNum(p.stock)}</span>
              <span><strong>未出荷：</strong>${fmtNum(op)}</span>
              <span><strong>リピート需要：</strong>${fmtNum(rep)}</span>
              <span><strong>出荷後在庫：</strong>${fmtNum(remain)}</span>
              <span><strong>安全在庫：</strong>${fmtNum(p.safety)}</span>
              <span><strong>通常/定期：</strong>${fmtYen(p.price)} / ${fmtYen(p.subPrice)}</span>
            </div>
            <div class="bar-track"><div class="bar-fill ${lv.key === "ok" ? "main" : ""}" style="width:${pct}%;${lv.key === "short" ? "background:var(--danger);" : lv.key === "low" ? "background:#f59e0b;" : ""}"></div></div>
            <div class="item-actions">
              <button type="button" class="btn btn-sm btn-accent" data-click="receive" data-id="${esc(p.id)}">入荷登録</button>
              <button type="button" class="btn btn-sm" data-click="editProduct" data-id="${esc(p.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-click="delProduct" data-id="${esc(p.id)}">削除</button>
            </div>
          </article>`
          })
          .join("")}</div>
      </div>`
    },
    handlers: {
      click: {
        addSub: () => openSubscriberModal(null),
        editSub: (el) => {
          const s = state.subscribers.find((x) => x.id === el.getAttribute("data-id"))
          if (s) openSubscriberModal(s)
        },
        delSub: (el) => {
          const s = state.subscribers.find((x) => x.id === el.getAttribute("data-id"))
          if (!s || !window.confirm(`定期顧客「${s.customer}」を削除しますか？`)) return
          state.subscribers = state.subscribers.filter((x) => x.id !== s.id)
          refreshAll()
          showToast("定期顧客を削除しました")
        },
        toggleSub: (el) => {
          const s = state.subscribers.find((x) => x.id === el.getAttribute("data-id"))
          if (!s) return
          s.status = s.status === "paused" ? "active" : "paused"
          refreshAll()
          showToast(s.status === "paused" ? "定期を一時停止しました" : "定期を再開しました")
        },
        makeOrder: (el) => {
          const s = state.subscribers.find((x) => x.id === el.getAttribute("data-id"))
          if (!s) return
          const p = findProduct(s.sku)
          const seq = String(state.orders.length + 1).padStart(4, "0")
          state.orders.unshift({
            id: uid("gq-o"),
            orderNo: `GQ-${todayStr().replace(/-/g, "")}-R${seq}`,
            orderedAt: todayStr(),
            customer: s.customer,
            channel: "定期購入",
            zip: s.zip || "",
            address: s.address || "",
            tel: s.tel || "",
            sku: s.sku,
            qty: s.qty,
            amount: p ? p.subPrice * s.qty : 0,
            payment: "クレジットカード",
            status: "received",
            carrier: "",
            trackingNo: "",
            shipDate: "",
            note: "定期リピート注文（自動作成）",
            stockDeducted: false,
          })
          s.lastOrderDate = todayStr()
          refreshAll()
          showToast(`${s.customer} 様のリピート注文を受注化しました`)
        },
        addProduct: () => openProductModal(null),
        editProduct: (el) => {
          const p = state.products.find((x) => x.id === el.getAttribute("data-id"))
          if (p) openProductModal(p)
        },
        delProduct: (el) => {
          const p = state.products.find((x) => x.id === el.getAttribute("data-id"))
          if (!p || !window.confirm(`商品「${p.name}」を削除しますか？`)) return
          state.products = state.products.filter((x) => x.id !== p.id)
          refreshAll()
          showToast("商品を削除しました")
        },
        receive: (el) => {
          const p = state.products.find((x) => x.id === el.getAttribute("data-id"))
          if (!p) return
          openFormModal({
            title: `入荷登録：${p.name}`,
            submitLabel: "在庫へ加算",
            fields: [{ key: "qty", label: "入荷数", type: "number", min: 1, required: true }],
            values: { qty: Math.max(1, (Number(p.safety) || 0) * 2) },
            onSubmit(v) {
              p.stock = (Number(p.stock) || 0) + v.qty
              refreshAll()
              showToast(`${fmtNum(v.qty)}個を入荷登録しました`)
            },
          })
        },
      },
      change: {
        horizon: (el) => {
          state.ui.horizon = el.value
          commit("repeat")
        },
      },
    },
  }

  // ---- 送り状・出荷 ----
  function shipTargets() {
    const f = state.ui.shipFilter
    return state.orders.filter((o) => {
      if (o.status === "cancelled") return false
      if (f === "open") return OPEN_STATUSES.includes(o.status)
      if (f === "shipped") return o.status === "shipped"
      return true
    })
  }

  const SHIP_TAB = {
    id: "ship",
    html() {
      const ui = state.ui
      const list = shipTargets()
      const exportable = list.filter((o) => OPEN_STATUSES.includes(o.status))
      const selected = (ui.selected || []).filter((id) => exportable.some((o) => o.id === id))
      const open = state.orders.filter((o) => OPEN_STATUSES.includes(o.status)).length
      const done = state.orders.filter((o) => o.status === "shipped").length
      const noTrack = state.orders.filter((o) => o.status === "shipped" && !o.trackingNo).length
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">出荷待ち</div><div class="kpi-value accent">${fmtNum(open)} 件</div><div class="kpi-sub">受付・出荷準備</div></div>
        <div class="kpi-card"><div class="kpi-label">出荷済</div><div class="kpi-value success">${fmtNum(done)} 件</div><div class="kpi-sub">追跡番号登録済を含む</div></div>
        <div class="kpi-card"><div class="kpi-label">追跡番号の未登録</div><div class="kpi-value" style="color:var(--danger);">${fmtNum(noTrack)} 件</div><div class="kpi-sub">出荷済で番号が空</div></div>
        <div class="kpi-card"><div class="kpi-label">代引の出荷待ち</div><div class="kpi-value primary">${fmtNum(state.orders.filter((o) => OPEN_STATUSES.includes(o.status) && o.payment === "代金引換").length)} 件</div><div class="kpi-sub">代引金額の入力に注意</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">送り状・出荷一覧管理</h2>
            <p class="card-subtitle">出荷待ちの受注を選んで送り状CSVを出力し、追跡番号を登録して出荷済にします。</p>
          </div>
        </div>
        <div class="chip-row">
          ${[
            ["open", "出荷待ち"],
            ["shipped", "出荷済"],
            ["all", "すべて"],
          ]
            .map(
              ([k, l]) =>
                `<button type="button" class="chip ${ui.shipFilter === k ? "active" : ""}" data-click="shipFilter" data-k="${k}">${l}</button>`,
            )
            .join("")}
        </div>
        <div class="filter-bar">
          <select id="ship-carrier" class="form-select" data-change="carrier" aria-label="配送会社">${optionsHtml(CARRIER_NAMES, ui.carrier)}</select>
          <button type="button" class="btn btn-sm" data-click="selectAll">全選択／解除</button>
          <button type="button" class="btn btn-primary" data-click="exportCsv">選択した${selected.length}件の送り状CSVを出力</button>
        </div>
        ${
          list.length
            ? `<div class="item-list">${list
                .map((o) => {
                  const st = ORDER_STATUS[o.status]
                  const p = findProduct(o.sku)
                  const canSel = OPEN_STATUSES.includes(o.status)
                  return `
              <article class="item">
                <div class="item-top">
                  <h3 class="item-title">${canSel ? `<label class="check-inline"><input type="checkbox" data-change="toggleSel" data-id="${esc(o.id)}" ${selected.includes(o.id) ? "checked" : ""} /> ${esc(o.orderNo)}</label>` : esc(o.orderNo)}</h3>
                  <div class="item-badges">${badge(st.label, st.cls)}${o.payment === "代金引換" ? badge("代引 " + fmtYen(o.amount), "badge-warn") : ""}</div>
                </div>
                <div class="item-meta">
                  <span><strong>届け先：</strong>${esc(o.customer)} 様（〒${esc(o.zip || "-")}）</span>
                  <span><strong>住所：</strong>${esc(o.address)}</span>
                  <span><strong>商品：</strong>${esc(p ? p.name : o.sku)} × ${fmtNum(o.qty)}</span>
                  ${o.shipDate ? `<span><strong>出荷日：</strong>${esc(o.shipDate)}</span>` : ""}
                </div>
                <div class="item-actions">
                  <select class="form-select" data-change="setCarrier" data-id="${esc(o.id)}" aria-label="配送会社">${optionsHtml(
                    ["", ...CARRIER_NAMES].map((v) => ({ value: v, label: v || "配送会社を選択" })),
                    o.carrier,
                  )}</select>
                  <input type="text" class="form-input" data-change="setTracking" data-id="${esc(o.id)}" value="${esc(o.trackingNo)}" placeholder="追跡番号" aria-label="追跡番号" />
                  ${o.status === "received" ? `<button type="button" class="btn btn-sm" data-click="toPacking" data-id="${esc(o.id)}">出荷準備へ</button>` : ""}
                  ${OPEN_STATUSES.includes(o.status) ? `<button type="button" class="btn btn-sm btn-accent" data-click="toShipped" data-id="${esc(o.id)}">出荷済にする</button>` : ""}
                </div>
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state"><h3>該当する出荷データがありません</h3><p>受注一覧から受注を登録してください。</p></div>`
        }
      </div>`
    },
    handlers: {
      click: {
        shipFilter: (el) => {
          state.ui.shipFilter = el.getAttribute("data-k")
          commit("ship")
        },
        selectAll: () => {
          const ids = shipTargets()
            .filter((o) => OPEN_STATUSES.includes(o.status))
            .map((o) => o.id)
          const cur = (state.ui.selected || []).filter((id) => ids.includes(id))
          state.ui.selected = cur.length === ids.length ? [] : ids
          commit("ship")
        },
        exportCsv: () => {
          const ids = state.ui.selected || []
          const orders = ids
            .map((id) => state.orders.find((o) => o.id === id))
            .filter((o) => o && OPEN_STATUSES.includes(o.status))
          if (!orders.length) {
            showToast("出力する受注にチェックを入れてください。")
            return
          }
          const carrier = state.ui.carrier
          const headers = [
            "お客様管理番号",
            "お届け先郵便番号",
            "お届け先住所",
            "お届け先名",
            "お届け先電話番号",
            "品名",
            "個数",
            "代引金額",
            "配送会社",
            "出荷予定日",
            "備考",
          ]
          const rows = orders.map((o) => [
            o.orderNo,
            o.zip,
            o.address,
            o.customer,
            o.tel,
            (findProduct(o.sku) || { name: o.sku }).name,
            o.qty,
            o.payment === "代金引換" ? o.amount : "",
            carrier,
            todayStr().replace(/-/g, "/"),
            o.note,
          ])
          downloadCsv("okurijo", headers, rows)
          orders.forEach((o) => {
            o.carrier = carrier
            if (o.status === "received") o.status = "packing"
          })
          state.ui.selected = []
          refreshAll()
          showToast(`${orders.length}件の送り状CSVを出力し、出荷準備へ更新しました`)
        },
        toPacking: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (!o) return
          setOrderStatus(o, "packing")
          refreshAll()
        },
        toShipped: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (!o) return
          const card = el.closest(".item")
          const input = card && card.querySelector('input[type="text"]')
          if (input) o.trackingNo = input.value.trim()
          const sel = card && card.querySelector("select")
          if (sel && sel.value) o.carrier = sel.value
          if (!o.trackingNo || !o.carrier) {
            showToast("配送会社と追跡番号を入力してください。")
            return
          }
          setOrderStatus(o, "shipped")
          refreshAll()
          showToast(`${o.orderNo} を出荷済にしました（在庫を減算）`)
        },
      },
      change: {
        carrier: (el) => {
          state.ui.carrier = el.value
          commit("ship")
        },
        toggleSel: (el) => {
          const id = el.getAttribute("data-id")
          const set = new Set(state.ui.selected || [])
          if (el.checked) set.add(id)
          else set.delete(id)
          state.ui.selected = Array.from(set)
          commit("ship")
        },
        setCarrier: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (o) {
            o.carrier = el.value
            persistState()
          }
        },
        setTracking: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (o) {
            o.trackingNo = el.value.trim()
            persistState()
          }
        },
      },
    },
  }

  APP.tabs = [DASH_TAB, REPEAT_TAB, SHIP_TAB]

  // ===== 共通コア（保存・PCフォルダ・CSV・JSON・モーダル・タブ） =====
  const KEY_SLUG = APP.key.replace(/-/g, "_")
  const STORAGE_KEY = `joseg_${KEY_SLUG}_v1`
  const FS_DB_NAME = `${APP.key}-fs-db`
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = `${APP.key}-data.json`

  function $(id) {
    return document.getElementById(id)
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function fmtDate(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function addDays(n) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() + n)
    return fmtDate(d)
  }

  function todayStr() {
    return addDays(0)
  }

  function parseDate(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(str || ""))
    if (!m) return null
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  }

  // 今日からの日数差（未来が正）
  function daysFromToday(str) {
    const d = parseDate(str)
    if (!d) return null
    const t = new Date()
    t.setHours(0, 0, 0, 0)
    return Math.round((d.getTime() - t.getTime()) / 86400000)
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function fmtNum(n) {
    return (Number(n) || 0).toLocaleString("ja-JP")
  }

  function fmtYen(n) {
    return `${Math.round(Number(n) || 0).toLocaleString("ja-JP")}円`
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
  }

  function stampStr() {
    return todayStr().replace(/-/g, "")
  }

  function badge(label, cls) {
    return `<span class="badge ${cls || "badge-muted"}">${esc(label)}</span>`
  }

  function optionsHtml(list, selected, allLabel) {
    const head = allLabel ? `<option value="all">${esc(allLabel)}</option>` : ""
    return (
      head +
      list
        .map((item) => {
          const v = typeof item === "string" ? item : item.value
          const l = typeof item === "string" ? item : item.label
          return `<option value="${esc(v)}" ${String(v) === String(selected) ? "selected" : ""}>${esc(l)}</option>`
        })
        .join("")
    )
  }

  // ---------- 状態の読み込み・検証 ----------
  function isValidBackup(parsed) {
    return (
      !!parsed &&
      typeof parsed === "object" &&
      APP.collectionKeys.every((k) => Array.isArray(parsed[k]))
    )
  }

  function normalizeState(parsed) {
    const base = APP.createDefault()
    const out = { ...base, ...parsed }
    APP.collectionKeys.forEach((k) => {
      if (!Array.isArray(out[k])) out[k] = base[k]
    })
    ;["settings", "filters", "ui"].forEach((k) => {
      if (base[k]) out[k] = { ...base[k], ...((parsed && parsed[k]) || {}) }
    })
    if (!APP.tabs.some((t) => t.id === out.activeTab) && out.activeTab !== "data") {
      out.activeTab = base.activeTab
    }
    return out
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return APP.createDefault()
      const parsed = JSON.parse(raw)
      if (!isValidBackup(parsed)) return APP.createDefault()
      return normalizeState(parsed)
    } catch {
      return APP.createDefault()
    }
  }

  function createEmptyState() {
    const base = APP.createDefault()
    APP.collectionKeys.forEach((k) => {
      base[k] = []
    })
    return base
  }

  // ---------- IndexedDB（フォルダハンドルの保持） ----------
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) {
          db.createObjectStore(FS_STORE_NAME)
        }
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

  // ---------- ユーティリティ ----------
  let toastTimer = null
  function showToast(msg) {
    const el = $("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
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

  function csvCell(v) {
    let s = String(v == null ? "" : v)
    if (typeof v === "string" && /^[=+\-@]/.test(s) && !/^[-+]?\d/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }

  // UTF-8 BOM付きCSV（Excelで文字化けしにくい）
  function buildCsv(headers, rows) {
    return "﻿" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")
  }

  function downloadCsv(name, headers, rows) {
    downloadFile(
      `${APP.key}-${name}-${stampStr()}.csv`,
      buildCsv(headers, rows),
      "text/csv;charset=utf-8",
    )
  }

  // ---------- 状態と保存 ----------
  let state = null
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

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
          if (isValidBackup(parsed)) {
            state = normalizeState(parsed)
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
    if (state.activeTab === "data") renderTab("data")
  }

  async function connectFolder() {
    if (!fsSupported) {
      downloadFile(
        `${APP.key}-backup-${stampStr()}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast(
        "このブラウザはフォルダ自動保存に非対応のため、JSONファイルとしてPCへ保存しました。",
      )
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
      if (state.activeTab === "data") renderTab("data")
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ連携に失敗しました。")
      }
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
        if (state.activeTab === "data") renderTab("data")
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
    if (state.activeTab === "data") renderTab("data")
  }

  function renderStorageBar() {
    const bar = $("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")
    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"

    let statusText = "保存先：ブラウザ内（localStorage）に自動保存中"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${esc(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`

    let buttons = ""
    if (!fsSupported) {
      buttons = `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCへJSON保存</button>`
    } else if (folderConnected) {
      buttons = `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
    } else if (folderNeedsReconnect) {
      buttons = `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>
      <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
    } else {
      buttons = `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
    }

    bar.innerHTML = `
    <div class="storage-bar-inner">
      <div class="storage-status"><span class="${dotClass}"></span><span>${statusText}</span></div>
      <div class="btn-row">${buttons}</div>
    </div>`

    const c = $("btn-connect-folder")
    if (c) c.addEventListener("click", connectFolder)
    const r = $("btn-reconnect-folder")
    if (r) r.addEventListener("click", reconnectFolder)
    const d = $("btn-disconnect-folder")
    if (d) d.addEventListener("click", disconnectFolder)
  }

  // ---------- フォームモーダル ----------
  function closeModal() {
    const root = $("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function fieldHtml(f, values) {
    const v = values && values[f.key] != null ? values[f.key] : f.value != null ? f.value : ""
    const id = `mf-${f.key}`
    const req = f.required ? "required" : ""
    let control = ""
    if (f.type === "select") {
      control = `<select id="${id}" class="form-select" ${req}>${optionsHtml(f.options || [], v)}</select>`
    } else if (f.type === "textarea") {
      control = `<textarea id="${id}" class="form-textarea" ${req} placeholder="${esc(f.placeholder || "")}">${esc(v)}</textarea>`
    } else if (f.type === "number") {
      control = `<input type="number" id="${id}" class="form-input" ${req} min="${f.min != null ? f.min : 0}" ${f.max != null ? `max="${f.max}"` : ""} step="${f.step || 1}" value="${esc(v)}" />`
    } else {
      control = `<input type="${f.type === "date" ? "date" : "text"}" id="${id}" class="form-input" ${req} value="${esc(v)}" placeholder="${esc(f.placeholder || "")}" />`
    }
    return `<div class="form-group ${f.full ? "full" : ""}">
    <label class="form-label" for="${id}">${esc(f.label)}${f.required ? " *" : ""}</label>
    ${control}
    ${f.hint ? `<div class="form-hint">${esc(f.hint)}</div>` : ""}
  </div>`
  }

  function openFormModal(opts) {
    const root = $("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h3 class="modal-title">${esc(opts.title)}</h3>
        <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
      </div>
      <form id="modal-form">
        <div class="form-grid">${opts.fields.map((f) => fieldHtml(f, opts.values)).join("")}</div>
        <div class="btn-row modal-footer">
          <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          <button type="submit" class="btn btn-primary">${esc(opts.submitLabel || "保存する")}</button>
        </div>
      </form>
    </div>`
    $("modal-close-btn").addEventListener("click", closeModal)
    $("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    $("modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const vals = {}
      opts.fields.forEach((f) => {
        const el = $(`mf-${f.key}`)
        const raw = el ? el.value : ""
        vals[f.key] =
          f.type === "number" ? Math.max(f.min != null ? f.min : 0, Number(raw) || 0) : raw.trim()
      })
      opts.onSubmit(vals)
      closeModal()
    })
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("modal-root").classList.contains("hidden")) closeModal()
  })

  // ---------- タブ描画（イベント委譲・フォーカス維持） ----------
  function bindDelegates(panel, handlers) {
    ;["click", "change", "input"].forEach((type) => {
      panel["on" + type] = (e) => {
        const t = e.target.closest(`[data-${type}]`)
        if (!t || !panel.contains(t)) return
        const fn = handlers && handlers[type] && handlers[type][t.getAttribute(`data-${type}`)]
        if (fn) fn(t, e)
      }
    })
  }

  function renderTab(id) {
    const panel = $(`tab-${id}`)
    if (!panel) return
    const def = id === "data" ? DATA_TAB : APP.tabs.find((t) => t.id === id)
    if (!def) return
    const ae = document.activeElement
    const keep =
      ae && ae.id && panel.contains(ae)
        ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd }
        : null
    const scrollY = window.scrollY
    panel.innerHTML = def.html()
    bindDelegates(panel, def.handlers)
    if (def.after) def.after(panel)
    if (keep) {
      const el = $(keep.id)
      if (el) {
        el.focus({ preventScroll: true })
        try {
          if (keep.s != null) el.setSelectionRange(keep.s, keep.e)
        } catch {
          // number/select 等は選択範囲を持たない
        }
      }
    }
    if (window.scrollY !== scrollY) window.scrollTo(0, scrollY)
  }

  function commit(tabId) {
    persistState()
    renderTab(tabId || state.activeTab)
  }

  function applyTabVisibility() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const on = btn.getAttribute("data-tab") === state.activeTab
      btn.classList.toggle("active", on)
      btn.setAttribute("aria-selected", on ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    applyTabVisibility()
    renderTab(tabName)
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    APP.tabs.forEach((t) => renderTab(t.id))
    renderTab("data")
    applyTabVisibility()
  }

  // ---------- データ管理タブ（共通） ----------
  function resetToSample() {
    if (!window.confirm("現在のデータをサンプルデータ（6件）で上書き復元しますか？")) return
    const tab = state.activeTab
    state = APP.createDefault()
    state.activeTab = tab
    persistState()
    renderAll()
    showToast("サンプルデータを復元しました")
  }

  function resetToEmpty() {
    if (
      !window.confirm("登録されている全データを0件に初期化しますか？この操作は元に戻せません。")
    ) {
      return
    }
    const tab = state.activeTab
    state = createEmptyState()
    state.activeTab = tab
    persistState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  const DATA_TAB = {
    id: "data",
    html() {
      const counts = APP.csv
        .map((c) => `${esc(c.label)} ${fmtNum((state[c.key] || []).length)}件`)
        .join(" ／ ")
      return `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存</h2>
          <p class="card-subtitle">
            Chrome / Edge ではPC内のフォルダを選ぶと、変更のたびに <code>${SAVE_FILENAME}</code> へ自動保存します。非対応ブラウザではボタンを押すとJSONファイルとしてPCへ保存し、通常はブラウザ内保存（localStorage）で動作します。
          </p>
          <div class="btn-row card-actions">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" data-click="connectFolder">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" data-click="reconnectFolder">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" data-click="saveNow">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" data-click="disconnectFolder">連携を解除</button>` : ""}`
                : `<button type="button" class="btn btn-primary btn-sm" data-click="connectFolder">PCへJSON保存</button>`
            }
          </div>
          <p class="form-hint">現在のデータ：${counts}</p>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">
            Excelで文字化けしにくいUTF-8（BOM付き）のCSVとして書き出します。
          </p>
          <div class="btn-row card-actions">
            ${APP.csv.map((c) => `<button type="button" class="btn btn-accent btn-sm" data-click="exportCsv" data-key="${c.key}">${esc(c.label)}CSV</button>`).join("")}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            すべてのデータと設定をまとめてJSONで保存・復元できます。機種変更やブラウザ初期化の前にご利用ください。
          </p>
          <div class="btn-row card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-click="exportJson">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" data-change="importJson" />
          </div>
        </div>

        <div class="card card-danger">
          <h2 class="card-title">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            日本のEC・倉庫を想定したサンプルデータ6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row card-actions">
            <button type="button" class="btn btn-warning btn-sm" data-click="restoreSample">サンプル6件を復元</button>
            <button type="button" class="btn btn-danger btn-sm" data-click="resetAll">全データを0件に初期化</button>
          </div>
        </div>
      </div>`
    },
    handlers: {
      click: {
        connectFolder: () => connectFolder(),
        reconnectFolder: () => reconnectFolder(),
        disconnectFolder: () => disconnectFolder(),
        saveNow: async () => {
          await persistState()
          showToast("PCフォルダへ最新データを保存しました")
        },
        exportCsv: (el) => {
          const c = APP.csv.find((x) => x.key === el.getAttribute("data-key"))
          if (!c) return
          downloadCsv(
            c.file,
            c.headers,
            (state[c.key] || []).map((item) => c.row(item)),
          )
          showToast(`${c.label}のCSVをダウンロードしました`)
        },
        exportJson: () => {
          downloadFile(
            `${APP.key}-backup-${stampStr()}.json`,
            JSON.stringify(state, null, 2),
            "application/json;charset=utf-8",
          )
          showToast("JSONバックアップを保存しました")
        },
        restoreSample: resetToSample,
        resetAll: resetToEmpty,
      },
      change: {
        importJson: async (el) => {
          const file = el.files && el.files[0]
          if (!file) return
          try {
            const parsed = JSON.parse(await file.text())
            if (!isValidBackup(parsed)) {
              showToast("有効なバックアップJSONではありません。")
              el.value = ""
              return
            }
            if (!window.confirm("現在のデータをバックアップの内容で上書きしますか？")) {
              el.value = ""
              return
            }
            state = normalizeState(parsed)
            await persistState()
            renderAll()
            showToast("JSONからデータを復元しました")
          } catch {
            showToast("JSONの読み込みに失敗しました。")
            el.value = ""
          }
        },
      },
    },
  }

  // ---------- 起動 ----------
  state = loadState()

  $("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  renderAll()
  initFolderHandle()
})()
