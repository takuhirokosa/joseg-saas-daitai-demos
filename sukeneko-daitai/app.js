;(() => {
  "use strict"

  // ===== 助ネコ代替：複数モール受注・在庫・送り状 =====
  const MALLS = [
    "楽天市場",
    "Amazon",
    "Yahoo!ショッピング",
    "au PAY マーケット",
    "Qoo10",
    "自社EC（Shopify）",
  ]
  const PAYMENTS = ["クレジットカード", "代金引換", "コンビニ前払い", "銀行振込", "Amazon Pay"]
  const ORDER_STATUS = {
    new: { label: "新規受付", cls: "badge-info" },
    confirmed: { label: "受注確認済", cls: "badge-purple" },
    packing: { label: "出荷準備中", cls: "badge-warn" },
    shipped: { label: "発送済", cls: "badge-ok" },
    cancelled: { label: "キャンセル", cls: "badge-muted" },
  }
  const OPEN_STATUSES = ["new", "confirmed", "packing"]
  const CARRIERS = {
    yamato: {
      label: "ヤマト運輸（B2クラウド形式）",
      name: "ヤマト運輸",
      track: "https://toi.kuronekoyamato.co.jp/cgi-bin/tneko",
    },
    sagawa: {
      label: "佐川急便（e飛伝Ⅲ形式）",
      name: "佐川急便",
      track: "https://k2k.sagawa-exp.co.jp/p/sagawa/web/okurijoinput.jsp",
    },
    yupack: {
      label: "日本郵便（ゆうパックプリントR形式）",
      name: "日本郵便",
      track: "https://trackings.post.japanpost.jp/services/srv/search/",
    },
  }
  const MAIL_TEMPLATES = [
    { value: "shipped", label: "発送完了のお知らせ" },
    { value: "backorder", label: "欠品・入荷待ちのお詫び" },
    { value: "delay", label: "出荷遅延のお詫び" },
    { value: "cancel", label: "キャンセル受付のご連絡" },
  ]
  const MALL_NOTES = {
    楽天市場: "※ご注文履歴（楽天市場）からも配送状況をご確認いただけます。",
    Amazon: "※Amazonの「注文履歴」からも配送状況をご確認いただけます。",
    "Yahoo!ショッピング": "※Yahoo!ショッピングの「注文履歴」からも配送状況をご確認いただけます。",
    "au PAY マーケット": "※au PAY マーケットの「購入履歴」からも配送状況をご確認いただけます。",
    Qoo10: "※Qoo10の「注文履歴」からも配送状況をご確認いただけます。",
    "自社EC（Shopify）":
      "※ご注文時にお送りした確認メールのリンクからも配送状況をご確認いただけます。",
  }

  const APP = {
    key: "sukeneko-daitai",
    collectionKeys: ["orders", "products"],
    csv: [
      {
        key: "orders",
        label: "受注一覧",
        file: "orders",
        headers: [
          "ID",
          "注文番号",
          "モール",
          "受注日",
          "注文者",
          "郵便番号",
          "住所",
          "電話番号",
          "SKU",
          "数量",
          "金額",
          "支払方法",
          "ステータス",
          "配送会社",
          "追跡番号",
          "メモ",
        ],
        row: (o) => [
          o.id,
          o.orderNo,
          o.mall,
          o.orderedAt,
          o.customer,
          o.zip,
          o.address,
          o.tel,
          o.sku,
          o.qty,
          o.amount,
          o.payment,
          (ORDER_STATUS[o.status] || {}).label || o.status,
          o.carrier,
          o.trackingNo,
          o.memo,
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
          "在庫数",
          "安全在庫",
          "販売価格",
          "出品モール",
          "保管場所",
          "仕入先",
        ],
        row: (p) => [
          p.id,
          p.sku,
          p.name,
          p.stock,
          p.safety,
          p.price,
          (p.malls || []).join(" / "),
          p.location,
          p.supplier,
        ],
      },
    ],
    createDefault() {
      return {
        activeTab: "orders",
        orders: [
          {
            id: "sk-o1",
            orderNo: "R-20261206-0113",
            mall: "楽天市場",
            orderedAt: addDays(-1),
            customer: "山田 花子",
            zip: "150-0001",
            address: "東京都渋谷区神宮前3-1-2 グリーンハイツ402",
            tel: "090-1234-5678",
            sku: "TS-ON-NV-M",
            qty: 2,
            amount: 7960,
            payment: "クレジットカード",
            status: "new",
            carrier: "",
            trackingNo: "",
            memo: "ギフト包装希望",
            stockDeducted: false,
          },
          {
            id: "sk-o2",
            orderNo: "249-5528103-7710245",
            mall: "Amazon",
            orderedAt: addDays(-1),
            customer: "吉田 健一",
            zip: "530-0001",
            address: "大阪府大阪市北区梅田1-2-3 梅田スカイハイツ1205",
            tel: "080-5550-1122",
            sku: "BG-CV-BK-01",
            qty: 1,
            amount: 5480,
            payment: "Amazon Pay",
            status: "confirmed",
            carrier: "",
            trackingNo: "",
            memo: "",
            stockDeducted: false,
          },
          {
            id: "sk-o3",
            orderNo: "ys-20261205-0872",
            mall: "Yahoo!ショッピング",
            orderedAt: addDays(-2),
            customer: "佐藤 美咲",
            zip: "460-0008",
            address: "愛知県名古屋市中区栄4-5-6 栄センタービル8F",
            tel: "052-251-0044",
            sku: "MG-HS-WH-02",
            qty: 2,
            amount: 5280,
            payment: "クレジットカード",
            status: "confirmed",
            carrier: "",
            trackingNo: "",
            memo: "在庫切れ中。入荷待ちの旨を連絡する",
            stockDeducted: false,
          },
          {
            id: "sk-o4",
            orderNo: "SHOP-10482",
            mall: "自社EC（Shopify）",
            orderedAt: addDays(-2),
            customer: "田中 優",
            zip: "060-0042",
            address: "北海道札幌市中央区大通西5-1 大通ビル3F",
            tel: "011-222-3355",
            sku: "TW-IM-GY-03",
            qty: 1,
            amount: 4180,
            payment: "代金引換",
            status: "packing",
            carrier: "ヤマト運輸",
            trackingNo: "",
            memo: "平日午前着希望",
            stockDeducted: false,
          },
          {
            id: "sk-o5",
            orderNo: "au-6620118834",
            mall: "au PAY マーケット",
            orderedAt: addDays(-4),
            customer: "鈴木 一郎",
            zip: "812-0011",
            address: "福岡県福岡市博多区博多駅前2-3-4 博多駅前マンション906",
            tel: "092-411-7788",
            sku: "CD-SY-LV-04",
            qty: 3,
            amount: 8940,
            payment: "コンビニ前払い",
            status: "shipped",
            carrier: "ヤマト運輸",
            trackingNo: "4412-8890-3321",
            memo: "",
            stockDeducted: true,
          },
          {
            id: "sk-o6",
            orderNo: "Q10-88120451",
            mall: "Qoo10",
            orderedAt: addDays(-5),
            customer: "高橋 恵",
            zip: "980-0021",
            address: "宮城県仙台市青葉区中央1-6-7 仙台中央レジデンス701",
            tel: "070-3344-9012",
            sku: "PH-AL-SV-05",
            qty: 2,
            amount: 3960,
            payment: "クレジットカード",
            status: "cancelled",
            carrier: "",
            trackingNo: "",
            memo: "お客様都合でキャンセル",
            stockDeducted: false,
          },
        ],
        products: [
          {
            id: "sk-p1",
            sku: "TS-ON-NV-M",
            name: "オーガニックコットンTシャツ ネイビー M",
            stock: 42,
            safety: 10,
            price: 3980,
            malls: ["楽天市場", "Amazon", "自社EC（Shopify）"],
            location: "A-01-02",
            supplier: "ナチュラルテキスタイル",
          },
          {
            id: "sk-p2",
            sku: "BG-CV-BK-01",
            name: "倉敷帆布トートバッグ ブラック",
            stock: 6,
            safety: 8,
            price: 5480,
            malls: ["楽天市場", "Amazon", "Yahoo!ショッピング"],
            location: "A-02-01",
            supplier: "倉敷帆布工房",
          },
          {
            id: "sk-p3",
            sku: "MG-HS-WH-02",
            name: "波佐見焼マグカップ ホワイト",
            stock: 0,
            safety: 5,
            price: 2640,
            malls: ["Yahoo!ショッピング", "au PAY マーケット", "自社EC（Shopify）"],
            location: "B-01-04",
            supplier: "長崎陶器卸",
          },
          {
            id: "sk-p4",
            sku: "TW-IM-GY-03",
            name: "今治タオル バスタオル グレー",
            stock: 25,
            safety: 10,
            price: 4180,
            malls: ["楽天市場", "自社EC（Shopify）"],
            location: "B-03-02",
            supplier: "今治タオル工業組合",
          },
          {
            id: "sk-p5",
            sku: "CD-SY-LV-04",
            name: "大豆キャンドル ラベンダー",
            stock: 3,
            safety: 6,
            price: 2980,
            malls: ["au PAY マーケット", "Qoo10"],
            location: "C-01-01",
            supplier: "アロマクラフト北海道",
          },
          {
            id: "sk-p6",
            sku: "PH-AL-SV-05",
            name: "アルミスマホスタンド シルバー",
            stock: 58,
            safety: 15,
            price: 1980,
            malls: ["Amazon", "Qoo10", "楽天市場"],
            location: "C-02-03",
            supplier: "燕三条メタルワークス",
          },
        ],
        filters: { ordQuery: "", ordMall: "all", ordStatus: "all", stkQuery: "", stkLevel: "all" },
        settings: {
          shopName: "ミナト雑貨店",
          shopZip: "104-0061",
          shopAddress: "東京都中央区銀座7-8-9 港ビル2F",
          shopTel: "03-6000-1234",
          shopMail: "support@minato-zakka.example.jp",
        },
        ui: { carrier: "yamato", selected: [], mailOrderId: "", mailTemplate: "shipped" },
      }
    },
    tabs: [],
  }

  function findProduct(sku) {
    return state.products.find((p) => p.sku === sku)
  }

  function pendingQty(sku) {
    return state.orders
      .filter((o) => o.sku === sku && OPEN_STATUSES.includes(o.status))
      .reduce((sum, o) => sum + (Number(o.qty) || 0), 0)
  }

  function stockLevel(p) {
    const stock = Number(p.stock) || 0
    const avail = stock - pendingQty(p.sku)
    if (stock <= 0) return { key: "alert", label: "欠品", cls: "badge-danger", avail }
    if (avail < 0) return { key: "alert", label: "引当不足", cls: "badge-danger", avail }
    if (stock <= (Number(p.safety) || 0)) {
      return { key: "low", label: "要補充", cls: "badge-warn", avail }
    }
    return { key: "ok", label: "在庫あり", cls: "badge-ok", avail }
  }

  function setOrderStatus(order, next) {
    const prev = order.status
    if (prev === next) return
    const p = findProduct(order.sku)
    const qty = Number(order.qty) || 0
    if (next === "shipped" && !order.stockDeducted) {
      if (p) p.stock = Math.max(0, (Number(p.stock) || 0) - qty)
      order.stockDeducted = true
    }
    if (prev === "shipped" && next !== "shipped" && order.stockDeducted) {
      if (p) p.stock = (Number(p.stock) || 0) + qty
      order.stockDeducted = false
    }
    order.status = next
  }

  function orderStockNote(o) {
    if (!OPEN_STATUSES.includes(o.status)) return ""
    const p = findProduct(o.sku)
    if (!p) return ""
    if ((Number(p.stock) || 0) < (Number(o.qty) || 0)) {
      return `<p class="item-note" style="background:var(--danger-soft);color:var(--danger);">在庫不足：現在庫 ${fmtNum(p.stock)} ／ 必要数 ${fmtNum(o.qty)}。入荷待ちの連絡または他モールの販売停止をご検討ください。</p>`
    }
    return ""
  }

  function orderFormFields() {
    const skuOptions = state.products.length
      ? state.products.map((p) => ({ value: p.sku, label: `${p.sku}｜${p.name}` }))
      : [{ value: "", label: "（先に商品を登録してください）" }]
    return [
      {
        key: "orderNo",
        label: "注文番号",
        type: "text",
        required: true,
        placeholder: "例：R-20261207-0001",
      },
      { key: "mall", label: "モール", type: "select", options: MALLS },
      { key: "orderedAt", label: "受注日", type: "date", required: true },
      { key: "customer", label: "注文者名", type: "text", required: true },
      { key: "zip", label: "郵便番号", type: "text", placeholder: "150-0001" },
      { key: "tel", label: "電話番号", type: "text", placeholder: "090-1234-5678" },
      { key: "address", label: "お届け先住所", type: "text", full: true },
      { key: "sku", label: "商品（SKU）", type: "select", options: skuOptions, full: true },
      { key: "qty", label: "数量", type: "number", min: 1 },
      { key: "amount", label: "金額（0なら販売価格×数量）", type: "number", min: 0 },
      { key: "payment", label: "支払方法", type: "select", options: PAYMENTS },
      {
        key: "status",
        label: "ステータス",
        type: "select",
        options: Object.keys(ORDER_STATUS).map((k) => ({ value: k, label: ORDER_STATUS[k].label })),
      },
      { key: "memo", label: "メモ", type: "textarea", full: true },
    ]
  }

  function openOrderModal(order) {
    openFormModal({
      title: order ? "受注を編集" : "受注を手動追加",
      submitLabel: order ? "更新する" : "追加する",
      fields: orderFormFields(),
      values: order || {
        mall: MALLS[0],
        orderedAt: todayStr(),
        qty: 1,
        amount: 0,
        payment: PAYMENTS[0],
        status: "new",
        sku: state.products[0] ? state.products[0].sku : "",
      },
      onSubmit(v) {
        const p = findProduct(v.sku)
        const amount = v.amount > 0 ? v.amount : p ? p.price * Math.max(1, v.qty) : 0
        if (order) {
          const wasStatus = order.status
          Object.assign(order, v, { amount, qty: Math.max(1, v.qty), status: wasStatus })
          setOrderStatus(order, v.status)
          showToast("受注を更新しました")
        } else {
          const created = {
            id: uid("sk-o"),
            ...v,
            amount,
            qty: Math.max(1, v.qty),
            carrier: "",
            trackingNo: "",
            stockDeducted: false,
            status: "new",
          }
          state.orders.unshift(created)
          setOrderStatus(created, v.status)
          showToast("受注を追加しました")
        }
        commit("orders")
        renderTab("stock")
        renderTab("shipping")
      },
    })
  }

  function renderOrderItem(o) {
    const st = ORDER_STATUS[o.status] || ORDER_STATUS.new
    const p = findProduct(o.sku)
    const cod = o.payment === "代金引換"
    return `
    <article class="item ${o.status === "cancelled" ? "" : orderStockNote(o) ? "is-alert" : ""}">
      <div class="item-top">
        <h3 class="item-title">${esc(o.orderNo)}</h3>
        <div class="item-badges">
          ${badge(o.mall, "badge-main")}
          ${badge(st.label, st.cls)}
          ${cod ? badge("代引", "badge-warn") : ""}
        </div>
      </div>
      <div class="item-meta">
        <span><strong>受注日：</strong>${esc(o.orderedAt)}</span>
        <span><strong>注文者：</strong>${esc(o.customer)}</span>
        <span><strong>商品：</strong>${esc(p ? p.name : o.sku)} × ${fmtNum(o.qty)}</span>
        <span><strong>金額：</strong>${fmtYen(o.amount)}（${esc(o.payment)}）</span>
        ${o.trackingNo ? `<span><strong>配送：</strong>${esc(o.carrier)} ${esc(o.trackingNo)}</span>` : o.carrier ? `<span><strong>配送会社：</strong>${esc(o.carrier)}</span>` : ""}
      </div>
      ${o.memo ? `<p class="item-note">メモ：${esc(o.memo)}</p>` : ""}
      ${orderStockNote(o)}
      <div class="item-actions">
        <label class="inline-field">ステータス
          <select class="form-select" data-change="setStatus" data-id="${esc(o.id)}" aria-label="ステータス変更">
            ${Object.keys(ORDER_STATUS)
              .map(
                (k) =>
                  `<option value="${k}" ${o.status === k ? "selected" : ""}>${ORDER_STATUS[k].label}</option>`,
              )
              .join("")}
          </select>
        </label>
        <button type="button" class="btn btn-sm" data-click="editOrder" data-id="${esc(o.id)}">編集</button>
        <button type="button" class="btn btn-sm btn-danger" data-click="delOrder" data-id="${esc(o.id)}">削除</button>
      </div>
    </article>`
  }

  const ORDERS_TAB = {
    id: "orders",
    html() {
      const f = state.filters
      const q = (f.ordQuery || "").trim().toLowerCase()
      const open = state.orders.filter((o) => OPEN_STATUSES.includes(o.status))
      const sales = state.orders
        .filter((o) => o.status !== "cancelled")
        .reduce((s, o) => s + (Number(o.amount) || 0), 0)
      const filtered = state.orders.filter((o) => {
        if (f.ordMall !== "all" && o.mall !== f.ordMall) return false
        if (f.ordStatus !== "all" && o.status !== f.ordStatus) return false
        if (!q) return true
        return `${o.orderNo} ${o.customer} ${o.sku} ${o.address} ${o.memo}`
          .toLowerCase()
          .includes(q)
      })
      const mallCount = (m) => state.orders.filter((o) => o.mall === m).length
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">全モール受注</div><div class="kpi-value">${fmtNum(state.orders.length)} 件</div><div class="kpi-sub">${MALLS.length}モールを一元管理</div></div>
        <div class="kpi-card"><div class="kpi-label">要対応（未発送）</div><div class="kpi-value accent">${fmtNum(open.length)} 件</div><div class="kpi-sub">新規・確認済・出荷準備中</div></div>
        <div class="kpi-card"><div class="kpi-label">発送済</div><div class="kpi-value success">${fmtNum(state.orders.filter((o) => o.status === "shipped").length)} 件</div><div class="kpi-sub">追跡番号登録済</div></div>
        <div class="kpi-card"><div class="kpi-label">売上合計</div><div class="kpi-value primary">${fmtYen(sales)}</div><div class="kpi-sub">キャンセルを除く</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">複数モール受注一覧</h2>
            <p class="card-subtitle">楽天・Amazon・Yahoo!・au PAY・Qoo10・自社ECの受注を1画面で確認し、ステータスを更新します。</p>
          </div>
          <button type="button" class="btn btn-primary" data-click="addOrder">＋ 受注を追加</button>
        </div>
        <div class="chip-row">
          <button type="button" class="chip ${f.ordMall === "all" ? "active" : ""}" data-click="mallChip" data-mall="all">すべて ${state.orders.length}</button>
          ${MALLS.map((m) => `<button type="button" class="chip ${f.ordMall === m ? "active" : ""}" data-click="mallChip" data-mall="${esc(m)}">${esc(m)} ${mallCount(m)}</button>`).join("")}
        </div>
        <div class="filter-bar">
          <input type="text" id="ord-search" class="form-input" data-input="ordSearch" placeholder="注文番号・注文者・SKU・住所で検索" value="${esc(f.ordQuery)}" />
          <select id="ord-status" class="form-select" data-change="ordStatus">
            ${optionsHtml(
              Object.keys(ORDER_STATUS).map((k) => ({ value: k, label: ORDER_STATUS[k].label })),
              f.ordStatus,
              "ステータス：すべて",
            )}
          </select>
        </div>
        ${
          filtered.length
            ? `<div class="item-list">${filtered.map(renderOrderItem).join("")}</div>`
            : `<div class="empty-state"><h3>該当する受注がありません</h3><p>条件を変更するか、受注を追加してください。</p><button type="button" class="btn btn-primary btn-sm" data-click="addOrder">＋ 受注を追加</button></div>`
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
          if (!o) return
          if (!window.confirm(`受注「${o.orderNo}」を削除しますか？`)) return
          if (o.status === "shipped") setOrderStatus(o, "new")
          state.orders = state.orders.filter((x) => x.id !== o.id)
          commit("orders")
          renderTab("stock")
          renderTab("shipping")
          showToast("受注を削除しました")
        },
        mallChip: (el) => {
          state.filters.ordMall = el.getAttribute("data-mall")
          commit("orders")
        },
      },
      change: {
        setStatus: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (!o) return
          setOrderStatus(o, el.value)
          commit("orders")
          renderTab("stock")
          renderTab("shipping")
          showToast(`ステータスを「${ORDER_STATUS[o.status].label}」に更新しました`)
        },
        ordStatus: (el) => {
          state.filters.ordStatus = el.value
          commit("orders")
        },
      },
      input: {
        ordSearch: (el) => {
          state.filters.ordQuery = el.value
          commit("orders")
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
        { key: "name", label: "商品名", type: "text", required: true, full: true },
        { key: "stock", label: "在庫数", type: "number", min: 0 },
        { key: "safety", label: "安全在庫", type: "number", min: 0 },
        { key: "price", label: "販売価格（円）", type: "number", min: 0 },
        { key: "location", label: "保管場所", type: "text", placeholder: "A-01-02" },
        { key: "supplier", label: "仕入先", type: "text", full: true },
        {
          key: "mallsText",
          label: "出品モール（読点区切り）",
          type: "text",
          full: true,
          hint: "例：楽天市場、Amazon、自社EC（Shopify）",
        },
      ],
      values: p
        ? { ...p, mallsText: (p.malls || []).join("、") }
        : { stock: 0, safety: 5, price: 0, mallsText: "" },
      onSubmit(v) {
        const malls = v.mallsText
          .split(/[、,，/／]/)
          .map((s) => s.trim())
          .filter(Boolean)
        const data = {
          sku: v.sku,
          name: v.name,
          stock: v.stock,
          safety: v.safety,
          price: v.price,
          location: v.location,
          supplier: v.supplier,
          malls,
        }
        if (p) {
          Object.assign(p, data)
          showToast("商品を更新しました")
        } else {
          state.products.unshift({ id: uid("sk-p"), ...data })
          showToast("商品を追加しました")
        }
        commit("stock")
        renderTab("orders")
      },
    })
  }

  const STOCK_TAB = {
    id: "stock",
    html() {
      const f = state.filters
      const q = (f.stkQuery || "").trim().toLowerCase()
      const rows = state.products.map((p) => ({ p, lv: stockLevel(p) }))
      const alerts = rows.filter((r) => r.lv.key === "alert")
      const lows = rows.filter((r) => r.lv.key === "low")
      const value = state.products.reduce(
        (s, p) => s + (Number(p.stock) || 0) * (Number(p.price) || 0),
        0,
      )
      const filtered = rows.filter((r) => {
        if (f.stkLevel !== "all" && r.lv.key !== f.stkLevel) return false
        if (!q) return true
        return `${r.p.sku} ${r.p.name} ${r.p.supplier} ${(r.p.malls || []).join(" ")}`
          .toLowerCase()
          .includes(q)
      })
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">登録SKU数</div><div class="kpi-value">${fmtNum(state.products.length)}</div><div class="kpi-sub">全モール共通の在庫マスタ</div></div>
        <div class="kpi-card"><div class="kpi-label">欠品・引当不足</div><div class="kpi-value" style="color:var(--danger);">${fmtNum(alerts.length)} 件</div><div class="kpi-sub">即時対応が必要</div></div>
        <div class="kpi-card"><div class="kpi-label">要補充（安全在庫以下）</div><div class="kpi-value" style="color:var(--warning);">${fmtNum(lows.length)} 件</div><div class="kpi-sub">発注を検討</div></div>
        <div class="kpi-card"><div class="kpi-label">在庫評価額（販売価格）</div><div class="kpi-value primary">${fmtYen(value)}</div><div class="kpi-sub">在庫数×販売価格</div></div>
      </div>
      ${
        alerts.length
          ? `<div class="alert-box danger"><strong>⚠ 欠品アラート：${alerts.length}件</strong>
            <ul>${alerts
              .map(
                (r) =>
                  `<li>${esc(r.p.name)}（${esc(r.p.sku)}）：在庫 ${fmtNum(r.p.stock)} ／ 未出荷受注 ${fmtNum(pendingQty(r.p.sku))} ／ 出品先 ${esc((r.p.malls || []).join("・") || "-")}</li>`,
              )
              .join("")}</ul>
            <div>各モールの在庫数を0へ更新するか、販売を一時停止して売り越しを防いでください。</div></div>`
          : `<div class="alert-box ok">欠品・引当不足の商品はありません。</div>`
      }
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">商品在庫・欠品アラート管理</h2>
            <p class="card-subtitle">未出荷受注を差し引いた有効在庫で欠品を判定し、発注推奨数（安全在庫の2倍まで）を表示します。</p>
          </div>
          <button type="button" class="btn btn-primary" data-click="addProduct">＋ 商品を追加</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="stk-search" class="form-input" data-input="stkSearch" placeholder="SKU・商品名・仕入先で検索" value="${esc(f.stkQuery)}" />
          <select id="stk-level" class="form-select" data-change="stkLevel">
            ${optionsHtml(
              [
                { value: "alert", label: "欠品・引当不足" },
                { value: "low", label: "要補充" },
                { value: "ok", label: "在庫あり" },
              ],
              f.stkLevel,
              "在庫状態：すべて",
            )}
          </select>
        </div>
        ${
          filtered.length
            ? `<div class="item-list">${filtered
                .map(({ p, lv }) => {
                  const pending = pendingQty(p.sku)
                  const order = Math.max(0, (Number(p.safety) || 0) * 2 - (Number(p.stock) || 0))
                  const pct = Math.min(
                    100,
                    Math.round(
                      ((Number(p.stock) || 0) / Math.max(1, (Number(p.safety) || 1) * 3)) * 100,
                    ),
                  )
                  return `
              <article class="item ${lv.key === "alert" ? "is-alert" : ""}">
                <div class="item-top">
                  <h3 class="item-title">${esc(p.name)}</h3>
                  <div class="item-badges">${badge(lv.label, lv.cls)}</div>
                </div>
                <div class="item-meta">
                  <span><strong>SKU：</strong>${esc(p.sku)}</span>
                  <span><strong>在庫：</strong>${fmtNum(p.stock)}</span>
                  <span><strong>未出荷受注：</strong>${fmtNum(pending)}</span>
                  <span><strong>有効在庫：</strong>${fmtNum(lv.avail)}</span>
                  <span><strong>安全在庫：</strong>${fmtNum(p.safety)}</span>
                  <span><strong>発注推奨：</strong>${fmtNum(order)}個</span>
                  <span><strong>価格：</strong>${fmtYen(p.price)}</span>
                  <span><strong>保管：</strong>${esc(p.location || "-")}</span>
                  <span><strong>出品先：</strong>${esc((p.malls || []).join("・") || "-")}</span>
                </div>
                <div class="bar-track"><div class="bar-fill ${lv.key === "ok" ? "main" : ""}" style="width:${pct}%;${lv.key === "alert" ? "background:var(--danger);" : lv.key === "low" ? "background:#f59e0b;" : ""}"></div></div>
                <div class="item-actions">
                  <button type="button" class="btn btn-sm" data-click="adjust" data-id="${esc(p.id)}" data-delta="-1">−1</button>
                  <button type="button" class="btn btn-sm" data-click="adjust" data-id="${esc(p.id)}" data-delta="1">＋1</button>
                  <button type="button" class="btn btn-sm" data-click="adjust" data-id="${esc(p.id)}" data-delta="10">＋10</button>
                  <button type="button" class="btn btn-sm btn-accent" data-click="receive" data-id="${esc(p.id)}">入荷登録</button>
                  <button type="button" class="btn btn-sm" data-click="editProduct" data-id="${esc(p.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-click="delProduct" data-id="${esc(p.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state"><h3>該当する商品がありません</h3><p>条件を変更するか、商品を追加してください。</p></div>`
        }
      </div>`
    },
    handlers: {
      click: {
        addProduct: () => openProductModal(null),
        editProduct: (el) => {
          const p = state.products.find((x) => x.id === el.getAttribute("data-id"))
          if (p) openProductModal(p)
        },
        delProduct: (el) => {
          const p = state.products.find((x) => x.id === el.getAttribute("data-id"))
          if (!p) return
          if (!window.confirm(`商品「${p.name}」を削除しますか？`)) return
          state.products = state.products.filter((x) => x.id !== p.id)
          commit("stock")
          renderTab("orders")
          showToast("商品を削除しました")
        },
        adjust: (el) => {
          const p = state.products.find((x) => x.id === el.getAttribute("data-id"))
          if (!p) return
          p.stock = Math.max(0, (Number(p.stock) || 0) + Number(el.getAttribute("data-delta")))
          commit("stock")
          renderTab("orders")
        },
        receive: (el) => {
          const p = state.products.find((x) => x.id === el.getAttribute("data-id"))
          if (!p) return
          openFormModal({
            title: `入荷登録：${p.name}`,
            submitLabel: "在庫へ加算",
            fields: [{ key: "qty", label: "入荷数", type: "number", min: 1, required: true }],
            values: { qty: Math.max(1, (Number(p.safety) || 0) * 2 - (Number(p.stock) || 0)) },
            onSubmit(v) {
              p.stock = (Number(p.stock) || 0) + v.qty
              commit("stock")
              renderTab("orders")
              showToast(`${p.name} に ${fmtNum(v.qty)} 個を入荷登録しました`)
            },
          })
        },
      },
      change: {
        stkLevel: (el) => {
          state.filters.stkLevel = el.value
          commit("stock")
        },
      },
      input: {
        stkSearch: (el) => {
          state.filters.stkQuery = el.value
          commit("stock")
        },
      },
    },
  }

  // ---- 送り状CSV ----
  function shippingEligible() {
    return state.orders.filter((o) => o.status === "confirmed" || o.status === "packing")
  }

  function buildCarrierCsv(carrierKey, orders) {
    const s = state.settings
    const shipDate = todayStr().replace(/-/g, "/")
    const productName = (o) => {
      const p = findProduct(o.sku)
      return p ? p.name : o.sku
    }
    if (carrierKey === "sagawa") {
      return {
        headers: [
          "お客様管理番号",
          "お届け先電話番号",
          "お届け先郵便番号",
          "お届け先住所１",
          "お届け先名称１",
          "品名１",
          "個数",
          "代引金額",
          "出荷日",
          "ご依頼主名称",
        ],
        rows: orders.map((o) => [
          o.orderNo,
          o.tel,
          o.zip,
          o.address,
          o.customer,
          productName(o),
          o.qty,
          o.payment === "代金引換" ? o.amount : "",
          shipDate,
          s.shopName,
        ]),
      }
    }
    if (carrierKey === "yupack") {
      return {
        headers: [
          "お届け先郵便番号",
          "お届け先住所",
          "お届け先氏名",
          "お届け先電話番号",
          "内容品",
          "個数",
          "ゆうパック種別",
          "代金引換金額",
          "差出人名",
          "差出人郵便番号",
          "差出人住所",
          "差出人電話番号",
        ],
        rows: orders.map((o) => [
          o.zip,
          o.address,
          o.customer,
          o.tel,
          productName(o),
          o.qty,
          o.payment === "代金引換" ? "代金引換" : "通常",
          o.payment === "代金引換" ? o.amount : "",
          s.shopName,
          s.shopZip,
          s.shopAddress,
          s.shopTel,
        ]),
      }
    }
    return {
      headers: [
        "お客様管理番号",
        "送り状種類",
        "クール区分",
        "出荷予定日",
        "お届け先電話番号",
        "お届け先郵便番号",
        "お届け先住所",
        "お届け先名",
        "ご依頼主名",
        "ご依頼主郵便番号",
        "ご依頼主住所",
        "ご依頼主電話番号",
        "品名１",
        "代引金額",
      ],
      rows: orders.map((o) => [
        o.orderNo,
        o.payment === "代金引換" ? "2" : "0",
        "0",
        shipDate,
        o.tel,
        o.zip,
        o.address,
        o.customer,
        s.shopName,
        s.shopZip,
        s.shopAddress,
        s.shopTel,
        productName(o),
        o.payment === "代金引換" ? o.amount : "",
      ]),
    }
  }

  function buildMailText(order, tplKey) {
    if (!order) return "（受注を選択すると、ここに文面が生成されます）"
    const s = state.settings
    const p = findProduct(order.sku)
    const pname = p ? p.name : order.sku
    const carrierDef = Object.values(CARRIERS).find((c) => c.name === order.carrier)
    const sign = `━━━━━━━━━━━━━━━━━━━━\n${s.shopName}\nTEL：${s.shopTel}\nMAIL：${s.shopMail}\n━━━━━━━━━━━━━━━━━━━━`
    const info = `■ご注文内容\nご注文番号：${order.orderNo}（${order.mall}）\n商品：${pname} × ${order.qty}\nご請求金額：${fmtYen(order.amount)}`
    const note = MALL_NOTES[order.mall] || ""
    const head = `${order.customer} 様\n\nこの度は${s.shopName}をご利用いただき、誠にありがとうございます。\n`
    if (tplKey === "backorder") {
      return `${head}ご注文いただいた商品につきまして、ご案内とお詫びがございます。\n\n${info}\n\n誠に申し訳ございませんが、上記商品が現在欠品しております。\n入荷次第、改めて発送日をご連絡いたします。\nお急ぎの場合やご都合が合わない場合は、キャンセル・ご返金も承ります。\n\nご迷惑をおかけし、重ねてお詫び申し上げます。\n${note}\n\n${sign}`
    }
    if (tplKey === "delay") {
      return `${head}ご注文の出荷につきまして、お詫びのご連絡です。\n\n${info}\n\n荷物の集中により、出荷が通常より2〜3営業日遅れております。\n発送の準備が整い次第、追跡番号とともにご連絡いたします。\n\nお待たせしてしまい、誠に申し訳ございません。\n${note}\n\n${sign}`
    }
    if (tplKey === "cancel") {
      return `${head}ご注文のキャンセルを承りましたので、ご連絡いたします。\n\n${info}\n\nお支払い済みの場合は、ご利用の決済方法に応じて返金手続きを進めます（反映まで数日かかる場合があります）。\nまたのご利用を心よりお待ちしております。\n${note}\n\n${sign}`
    }
    const trackUrl = carrierDef ? carrierDef.track : ""
    return `${head}ご注文いただいた商品を本日発送いたしましたので、ご連絡いたします。\n\n${info}\n\n■配送情報\n配送会社：${order.carrier || "（未設定）"}\nお問い合わせ番号：${order.trackingNo || "（登録後に記載）"}\n${trackUrl ? `追跡ページ：${trackUrl}\n` : ""}\nお届けまで今しばらくお待ちくださいませ。\n${note}\n\n${sign}`
  }

  const SHIPPING_TAB = {
    id: "shipping",
    html() {
      const ui = state.ui
      const s = state.settings
      const eligible = shippingEligible()
      const selected = (ui.selected || []).filter((id) => eligible.some((o) => o.id === id))
      const packing = state.orders.filter((o) => o.status === "packing")
      const mailTargets = state.orders.filter(
        (o) => o.status !== "cancelled" || ui.mailTemplate === "cancel",
      )
      const mailOrder =
        state.orders.find((o) => o.id === ui.mailOrderId) || mailTargets[0] || state.orders[0]
      const text = buildMailText(mailOrder, ui.mailTemplate)
      return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">送り状CSV出力</h2>
            <p class="card-subtitle">受注確認済・出荷準備中の受注を選び、配送会社の取込形式でCSVを出力します。出力後は「出荷準備中」へ更新されます。</p>
          </div>
        </div>
        <div class="filter-bar">
          <select id="ship-carrier" class="form-select" data-change="carrier" style="flex:1 1 260px;">
            ${optionsHtml(
              Object.keys(CARRIERS).map((k) => ({ value: k, label: CARRIERS[k].label })),
              ui.carrier,
            )}
          </select>
          <button type="button" class="btn btn-sm" data-click="selectAll">全選択／解除</button>
          <button type="button" class="btn btn-primary" data-click="exportShip">選択した${selected.length}件の送り状CSVを出力</button>
        </div>
        ${
          eligible.length
            ? `<div class="item-list">${eligible
                .map(
                  (o) => `
            <label class="item" style="cursor:pointer;flex-direction:row;align-items:flex-start;gap:10px;">
              <input type="checkbox" data-change="toggleSel" data-id="${esc(o.id)}" ${selected.includes(o.id) ? "checked" : ""} style="margin-top:4px;accent-color:var(--primary);" />
              <span style="min-width:0;">
                <strong>${esc(o.orderNo)}</strong> ${badge(o.mall, "badge-main")} ${badge(ORDER_STATUS[o.status].label, ORDER_STATUS[o.status].cls)} ${o.payment === "代金引換" ? badge("代引 " + fmtYen(o.amount), "badge-warn") : ""}
                <span class="item-meta" style="display:block;margin-top:4px;">${esc(o.customer)} 様 ／ 〒${esc(o.zip)} ${esc(o.address)} ／ ${esc((findProduct(o.sku) || { name: o.sku }).name)} × ${fmtNum(o.qty)}</span>
              </span>
            </label>`,
                )
                .join("")}</div>`
            : `<div class="empty-state"><h3>出力できる受注がありません</h3><p>受注一覧でステータスを「受注確認済」にすると、ここに表示されます。</p></div>`
        }
      </div>

      <div class="card">
        <h2 class="card-title">追跡番号の登録と発送完了</h2>
        <p class="card-subtitle">出荷準備中の受注に追跡番号を入力し、「発送完了」で在庫を減算します。</p>
        ${
          packing.length
            ? `<div class="item-list section-gap">${packing
                .map(
                  (o) => `
            <div class="item">
              <div class="item-top"><h3 class="item-title">${esc(o.orderNo)}（${esc(o.customer)} 様）</h3>${badge(o.carrier || "配送会社未設定", "badge-muted")}</div>
              <div class="item-actions">
                <select class="form-select" data-change="setCarrier" data-id="${esc(o.id)}" aria-label="配送会社">
                  ${optionsHtml(
                    Object.values(CARRIERS).map((c) => c.name),
                    o.carrier,
                  )}
                </select>
                <input type="text" class="form-input" data-change="setTracking" data-id="${esc(o.id)}" value="${esc(o.trackingNo)}" placeholder="追跡番号（12桁など）" aria-label="追跡番号" />
                <button type="button" class="btn btn-sm btn-accent" data-click="markShipped" data-id="${esc(o.id)}">発送完了にする</button>
              </div>
            </div>`,
                )
                .join("")}</div>`
            : `<div class="empty-state section-gap"><p>出荷準備中の受注はありません。</p></div>`
        }
      </div>

      <div class="card">
        <h2 class="card-title">発送メール定型文ジェネレーター</h2>
        <p class="card-subtitle">受注を選ぶと、モール名・追跡番号入りの連絡文を自動生成します（コピーしてモールのメッセージ機能やメールソフトへ貼り付けてください）。</p>
        <div class="form-grid section-gap">
          <div class="form-group">
            <label class="form-label" for="mail-order">対象の受注</label>
            <select id="mail-order" class="form-select" data-change="mailOrder">
              ${state.orders.map((o) => `<option value="${esc(o.id)}" ${mailOrder && mailOrder.id === o.id ? "selected" : ""}>${esc(o.orderNo)}｜${esc(o.customer)} 様</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="mail-tpl">文面の種類</label>
            <select id="mail-tpl" class="form-select" data-change="mailTpl">${optionsHtml(MAIL_TEMPLATES, ui.mailTemplate)}</select>
          </div>
        </div>
        <textarea id="mail-preview" class="form-textarea preview-box" readonly>${esc(text)}</textarea>
        <div class="btn-row card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-click="copyMail">文面をコピー</button>
          <button type="button" class="btn btn-sm" data-click="downloadMail">テキスト保存</button>
        </div>
        <h3 class="section-title section-gap">店舗情報（差出人・署名に反映）</h3>
        <div class="form-grid">
          <div class="form-group"><label class="form-label" for="set-shopName">店舗名</label><input type="text" id="set-shopName" class="form-input" data-input="setting" data-key="shopName" value="${esc(s.shopName)}" /></div>
          <div class="form-group"><label class="form-label" for="set-shopTel">電話番号</label><input type="text" id="set-shopTel" class="form-input" data-input="setting" data-key="shopTel" value="${esc(s.shopTel)}" /></div>
          <div class="form-group"><label class="form-label" for="set-shopZip">郵便番号</label><input type="text" id="set-shopZip" class="form-input" data-input="setting" data-key="shopZip" value="${esc(s.shopZip)}" /></div>
          <div class="form-group"><label class="form-label" for="set-shopMail">連絡先メール</label><input type="text" id="set-shopMail" class="form-input" data-input="setting" data-key="shopMail" value="${esc(s.shopMail)}" /></div>
          <div class="form-group full"><label class="form-label" for="set-shopAddress">住所</label><input type="text" id="set-shopAddress" class="form-input" data-input="setting" data-key="shopAddress" value="${esc(s.shopAddress)}" /></div>
        </div>
      </div>`
    },
    handlers: {
      click: {
        selectAll: () => {
          const ids = shippingEligible().map((o) => o.id)
          const cur = (state.ui.selected || []).filter((id) => ids.includes(id))
          state.ui.selected = cur.length === ids.length ? [] : ids
          commit("shipping")
        },
        exportShip: () => {
          const ids = (state.ui.selected || []).filter((id) =>
            shippingEligible().some((o) => o.id === id),
          )
          if (!ids.length) {
            showToast("出力する受注にチェックを入れてください。")
            return
          }
          const orders = ids.map((id) => state.orders.find((o) => o.id === id))
          const key = state.ui.carrier
          const { headers, rows } = buildCarrierCsv(key, orders)
          downloadCsv(`okurijo-${key}`, headers, rows)
          orders.forEach((o) => {
            o.carrier = CARRIERS[key].name
            if (o.status === "confirmed") setOrderStatus(o, "packing")
          })
          state.ui.selected = []
          commit("shipping")
          renderTab("orders")
          showToast(`${orders.length}件の送り状CSVを出力し、出荷準備中へ更新しました`)
        },
        markShipped: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (!o) return
          const card = el.closest(".item")
          const input = card && card.querySelector('input[type="text"]')
          if (input) o.trackingNo = input.value.trim()
          if (!o.trackingNo) {
            showToast("追跡番号を入力してください。")
            return
          }
          setOrderStatus(o, "shipped")
          commit("shipping")
          renderTab("orders")
          renderTab("stock")
          showToast(`${o.orderNo} を発送済にしました（在庫を ${fmtNum(o.qty)} 個減算）`)
        },
        copyMail: () => {
          const o = state.orders.find((x) => x.id === state.ui.mailOrderId) || state.orders[0]
          copyToClipboard(buildMailText(o, state.ui.mailTemplate), "メール文面をコピーしました")
        },
        downloadMail: () => {
          const o = state.orders.find((x) => x.id === state.ui.mailOrderId) || state.orders[0]
          downloadFile(
            `${APP.key}-mail-${stampStr()}.txt`,
            "﻿" + buildMailText(o, state.ui.mailTemplate),
            "text/plain;charset=utf-8",
          )
          showToast("文面をテキストで保存しました")
        },
      },
      change: {
        carrier: (el) => {
          state.ui.carrier = el.value
          commit("shipping")
        },
        toggleSel: (el) => {
          const id = el.getAttribute("data-id")
          const set = new Set(state.ui.selected || [])
          if (el.checked) set.add(id)
          else set.delete(id)
          state.ui.selected = Array.from(set)
          commit("shipping")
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
        mailOrder: (el) => {
          state.ui.mailOrderId = el.value
          commit("shipping")
        },
        mailTpl: (el) => {
          state.ui.mailTemplate = el.value
          commit("shipping")
        },
      },
      input: {
        setting: (el) => {
          state.settings[el.getAttribute("data-key")] = el.value
          commit("shipping")
        },
      },
    },
  }

  APP.tabs = [ORDERS_TAB, STOCK_TAB, SHIPPING_TAB]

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
