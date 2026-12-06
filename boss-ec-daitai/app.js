;(() => {
  "use strict"

  // ===== BOSS代替：受注ボード・倉庫別在庫引当・出荷追跡 =====
  const WAREHOUSES = ["東京DC", "大阪DC", "福岡DC"]
  const CHANNELS = ["自社EC", "楽天市場", "Amazon", "Yahoo!ショッピング", "BtoB受注（FAX・EDI）"]
  const PAYMENTS = ["クレジットカード", "代金引換", "後払い", "請求書払い"]
  const STAGES = {
    new: { label: "新規受注", cls: "badge-info" },
    hold: { label: "保留・確認中", cls: "badge-warn" },
    allocated: { label: "引当済", cls: "badge-purple" },
    instructed: { label: "出荷指示済", cls: "badge-main" },
    shipped: { label: "出荷完了", cls: "badge-ok" },
  }
  const STAGE_KEYS = Object.keys(STAGES)
  const ALLOC_STAGES = ["allocated", "instructed", "shipped"]
  const TRACK_STATUS = {
    waiting: { label: "集荷待ち", cls: "badge-muted" },
    transit: { label: "輸送中", cls: "badge-info" },
    delivered: { label: "配達完了", cls: "badge-ok" },
    returned: { label: "不在持戻り", cls: "badge-danger" },
  }
  const CARRIER_NAMES = ["ヤマト運輸", "佐川急便", "日本郵便"]
  const CARRIER_TRACK = {
    ヤマト運輸: "https://toi.kuronekoyamato.co.jp/cgi-bin/tneko",
    佐川急便: "https://k2k.sagawa-exp.co.jp/p/sagawa/web/okurijoinput.jsp",
    日本郵便: "https://trackings.post.japanpost.jp/services/srv/search/",
  }
  const RULE_FIELDS = [
    { value: "payment", label: "支払方法が" },
    { value: "mall", label: "受注チャネルが" },
    { value: "prefecture", label: "お届け先の都道府県が" },
    { value: "amountOver", label: "注文金額（円）が次以上" },
  ]
  const RULE_ACTIONS = [
    { value: "hold", label: "保留にして確認待ちへ" },
    { value: "warehouse", label: "出荷倉庫を指定する" },
    { value: "tag", label: "タグを付与する" },
  ]

  const APP = {
    key: "boss-ec-daitai",
    collectionKeys: ["orders", "rules", "stocks", "shipments"],
    csv: [
      {
        key: "orders",
        label: "受注",
        file: "orders",
        headers: [
          "ID",
          "注文番号",
          "チャネル",
          "受注日",
          "注文者",
          "都道府県",
          "支払方法",
          "金額",
          "SKU",
          "数量",
          "出荷倉庫",
          "タグ",
          "進捗",
          "メモ",
        ],
        row: (o) => [
          o.id,
          o.orderNo,
          o.mall,
          o.orderedAt,
          o.customer,
          o.prefecture,
          o.payment,
          o.amount,
          o.sku,
          o.qty,
          o.warehouse,
          (o.tags || []).join(" / "),
          (STAGES[o.status] || {}).label || o.status,
          o.note,
        ],
      },
      {
        key: "rules",
        label: "自動処理ルール",
        file: "rules",
        headers: ["ID", "ルール名", "有効", "条件項目", "条件値", "アクション", "アクション値"],
        row: (r) => [
          r.id,
          r.name,
          r.enabled ? "有効" : "無効",
          (RULE_FIELDS.find((f) => f.value === r.field) || {}).label || r.field,
          r.value,
          (RULE_ACTIONS.find((a) => a.value === r.action) || {}).label || r.action,
          r.actionValue,
        ],
      },
      {
        key: "stocks",
        label: "倉庫別在庫",
        file: "stocks",
        headers: ["ID", "SKU", "商品名", "倉庫", "実在庫", "引当済", "引当可能", "発注点"],
        row: (s) => [
          s.id,
          s.sku,
          s.name,
          s.warehouse,
          s.onHand,
          s.allocated,
          (Number(s.onHand) || 0) - (Number(s.allocated) || 0),
          s.reorderPoint,
        ],
      },
      {
        key: "shipments",
        label: "出荷・配送",
        file: "shipments",
        headers: [
          "ID",
          "注文番号",
          "届け先",
          "出荷倉庫",
          "配送会社",
          "追跡番号",
          "出荷日",
          "配送状況",
          "備考",
        ],
        row: (s) => [
          s.id,
          s.orderNo,
          s.customer,
          s.warehouse,
          s.carrier,
          s.trackingNo,
          s.shipDate,
          (TRACK_STATUS[s.status] || {}).label || s.status,
          s.note,
        ],
      },
    ],
    createDefault() {
      return {
        activeTab: "board",
        orders: [
          {
            id: "bo-o1",
            orderNo: "BE-20261207-001",
            mall: "楽天市場",
            orderedAt: addDays(0),
            customer: "渡辺 彩",
            prefecture: "東京都",
            payment: "クレジットカード",
            amount: 5960,
            sku: "FD-RC-5KG",
            qty: 2,
            warehouse: "",
            tags: [],
            status: "new",
            note: "",
            alloc: false,
            shipFlag: false,
          },
          {
            id: "bo-o2",
            orderNo: "BE-20261207-002",
            mall: "BtoB受注（FAX・EDI）",
            orderedAt: addDays(0),
            customer: "株式会社みらい食堂",
            prefecture: "大阪府",
            payment: "請求書払い",
            amount: 19200,
            sku: "FD-OL-02",
            qty: 6,
            warehouse: "",
            tags: [],
            status: "new",
            note: "月末締め翌月末払い。納品書同梱",
            alloc: false,
            shipFlag: false,
          },
          {
            id: "bo-o3",
            orderNo: "BE-20261206-014",
            mall: "自社EC",
            orderedAt: addDays(-1),
            customer: "小林 隆",
            prefecture: "北海道",
            payment: "代金引換",
            amount: 4200,
            sku: "HG-DF-04",
            qty: 1,
            warehouse: "",
            tags: ["代引確認中"],
            status: "hold",
            note: "電話確認後に引当へ進める",
            alloc: false,
            shipFlag: false,
          },
          {
            id: "bo-o4",
            orderNo: "BE-20261206-009",
            mall: "Amazon",
            orderedAt: addDays(-1),
            customer: "加藤 由美",
            prefecture: "福岡県",
            payment: "クレジットカード",
            amount: 7440,
            sku: "CS-SP-03",
            qty: 3,
            warehouse: "福岡DC",
            tags: ["Amazon FBA外"],
            status: "allocated",
            note: "",
            alloc: true,
            shipFlag: false,
          },
          {
            id: "bo-o5",
            orderNo: "BE-20261205-021",
            mall: "Yahoo!ショッピング",
            orderedAt: addDays(-2),
            customer: "松本 大輔",
            prefecture: "愛知県",
            payment: "後払い",
            amount: 5920,
            sku: "FD-TK-01",
            qty: 4,
            warehouse: "東京DC",
            tags: [],
            status: "instructed",
            note: "",
            alloc: true,
            shipFlag: false,
          },
          {
            id: "bo-o6",
            orderNo: "BE-20261204-030",
            mall: "自社EC",
            orderedAt: addDays(-3),
            customer: "井上 真理",
            prefecture: "神奈川県",
            payment: "クレジットカード",
            amount: 7200,
            sku: "HG-DF-04",
            qty: 2,
            warehouse: "東京DC",
            tags: ["ギフト"],
            status: "shipped",
            note: "のし対応済",
            alloc: true,
            shipFlag: true,
          },
        ],
        rules: [
          {
            id: "bo-r1",
            name: "代金引換は電話確認のため保留",
            enabled: true,
            field: "payment",
            value: "代金引換",
            action: "hold",
            actionValue: "",
          },
          {
            id: "bo-r2",
            name: "5万円以上は与信確認タグを付与",
            enabled: true,
            field: "amountOver",
            value: "50000",
            action: "tag",
            actionValue: "要与信確認",
          },
          {
            id: "bo-r3",
            name: "福岡県は福岡DCから出荷",
            enabled: true,
            field: "prefecture",
            value: "福岡県",
            action: "warehouse",
            actionValue: "福岡DC",
          },
          {
            id: "bo-r4",
            name: "大阪府は大阪DCから出荷",
            enabled: true,
            field: "prefecture",
            value: "大阪府",
            action: "warehouse",
            actionValue: "大阪DC",
          },
          {
            id: "bo-r5",
            name: "楽天市場は翌日配送タグを付与",
            enabled: true,
            field: "mall",
            value: "楽天市場",
            action: "tag",
            actionValue: "楽天あす楽",
          },
          {
            id: "bo-r6",
            name: "後払いは与信OK待ち（停止中）",
            enabled: false,
            field: "payment",
            value: "後払い",
            action: "hold",
            actionValue: "",
          },
        ],
        stocks: [
          {
            id: "bo-s1",
            sku: "FD-RC-5KG",
            name: "北海道産ななつぼし 5kg",
            warehouse: "東京DC",
            onHand: 120,
            allocated: 36,
            reorderPoint: 40,
          },
          {
            id: "bo-s2",
            sku: "FD-RC-5KG",
            name: "北海道産ななつぼし 5kg",
            warehouse: "大阪DC",
            onHand: 64,
            allocated: 20,
            reorderPoint: 30,
          },
          {
            id: "bo-s3",
            sku: "FD-TK-01",
            name: "国産ほうじ茶ティーバッグ 50包",
            warehouse: "東京DC",
            onHand: 300,
            allocated: 49,
            reorderPoint: 80,
          },
          {
            id: "bo-s4",
            sku: "FD-OL-02",
            name: "有機EXVオリーブオイル 500ml",
            warehouse: "大阪DC",
            onHand: 18,
            allocated: 14,
            reorderPoint: 12,
          },
          {
            id: "bo-s5",
            sku: "CS-SP-03",
            name: "ヒアルロン酸配合 化粧水 200ml",
            warehouse: "福岡DC",
            onHand: 9,
            allocated: 9,
            reorderPoint: 10,
          },
          {
            id: "bo-s6",
            sku: "HG-DF-04",
            name: "真空断熱ステンレスタンブラー 480ml",
            warehouse: "東京DC",
            onHand: 76,
            allocated: 12,
            reorderPoint: 20,
          },
        ],
        shipments: [
          {
            id: "bo-h1",
            orderNo: "BE-20261203-008",
            customer: "吉村 啓介",
            warehouse: "東京DC",
            carrier: "ヤマト運輸",
            trackingNo: "4412-7781-0024",
            shipDate: addDays(-4),
            status: "delivered",
            note: "",
            orderId: "",
          },
          {
            id: "bo-h2",
            orderNo: "BE-20261204-015",
            customer: "有限会社ひだまり商店",
            warehouse: "大阪DC",
            carrier: "佐川急便",
            trackingNo: "5190-2231-8870",
            shipDate: addDays(-3),
            status: "transit",
            note: "法人宛て・午前指定",
            orderId: "",
          },
          {
            id: "bo-h3",
            orderNo: "BE-20261205-003",
            customer: "森田 結衣",
            warehouse: "東京DC",
            carrier: "日本郵便",
            trackingNo: "1043-5567-2290",
            shipDate: addDays(-2),
            status: "transit",
            note: "",
            orderId: "",
          },
          {
            id: "bo-h4",
            orderNo: "BE-20261205-011",
            customer: "石川 拓也",
            warehouse: "福岡DC",
            carrier: "ヤマト運輸",
            trackingNo: "4412-7790-6615",
            shipDate: addDays(-2),
            status: "returned",
            note: "不在持戻り。再配達を依頼する",
            orderId: "",
          },
          {
            id: "bo-h5",
            orderNo: "BE-20261205-021",
            customer: "松本 大輔",
            warehouse: "東京DC",
            carrier: "佐川急便",
            trackingNo: "",
            shipDate: addDays(0),
            status: "waiting",
            note: "後払い・集荷待ち",
            orderId: "bo-o5",
          },
          {
            id: "bo-h6",
            orderNo: "BE-20261204-030",
            customer: "井上 真理",
            warehouse: "東京DC",
            carrier: "ヤマト運輸",
            trackingNo: "4412-7802-1198",
            shipDate: addDays(-1),
            status: "transit",
            note: "ギフト・のし付き",
            orderId: "bo-o6",
          },
        ],
        filters: { stockWh: "all", shipStatus: "all", shipQuery: "" },
      }
    },
    tabs: [],
  }

  function availOf(s) {
    return (Number(s.onHand) || 0) - (Number(s.allocated) || 0)
  }

  function pickStockRow(o) {
    const cands = state.stocks.filter(
      (s) => s.sku === o.sku && (!o.warehouse || s.warehouse === o.warehouse),
    )
    if (!cands.length) return null
    return cands.sort((a, b) => availOf(b) - availOf(a))[0]
  }

  function rowOf(o) {
    return state.stocks.find((s) => s.sku === o.sku && s.warehouse === o.warehouse)
  }

  // 進捗を変更し、在庫の引当・出荷減算を連動させる。失敗時は理由を返す
  function setOrderStage(o, next) {
    const qty = Number(o.qty) || 0
    const wantAlloc = ALLOC_STAGES.includes(next)
    const wantShip = next === "shipped"
    if (wantAlloc && !o.alloc) {
      const target = pickStockRow(o)
      if (!target) return `SKU「${o.sku}」の在庫行が見つかりません`
      if (availOf(target) < qty) {
        return `引当可能在庫が不足しています（${target.warehouse}：引当可能 ${fmtNum(availOf(target))} ／ 必要 ${fmtNum(qty)}）`
      }
    }
    if (o.shipFlag && !wantShip) {
      const r = rowOf(o)
      if (r) {
        r.onHand = (Number(r.onHand) || 0) + qty
        r.allocated = (Number(r.allocated) || 0) + qty
      }
      o.shipFlag = false
    }
    if (o.alloc && !wantAlloc) {
      const r = rowOf(o)
      if (r) r.allocated = Math.max(0, (Number(r.allocated) || 0) - qty)
      o.alloc = false
    }
    if (wantAlloc && !o.alloc) {
      const target = pickStockRow(o)
      target.allocated = (Number(target.allocated) || 0) + qty
      o.warehouse = target.warehouse
      o.alloc = true
    }
    if (wantShip && !o.shipFlag) {
      const r = rowOf(o)
      if (r) {
        r.onHand = Math.max(0, (Number(r.onHand) || 0) - qty)
        r.allocated = Math.max(0, (Number(r.allocated) || 0) - qty)
      }
      o.shipFlag = true
    }
    o.status = next
    return ""
  }

  function ruleMatches(rule, o) {
    const v = String(rule.value || "").trim()
    if (!v) return false
    if (rule.field === "payment") return o.payment === v
    if (rule.field === "mall") return o.mall === v
    if (rule.field === "prefecture") return o.prefecture === v
    if (rule.field === "amountOver") return (Number(o.amount) || 0) >= (Number(v) || Infinity)
    return false
  }

  function describeRule(r) {
    const f = RULE_FIELDS.find((x) => x.value === r.field)
    const a = RULE_ACTIONS.find((x) => x.value === r.action)
    const cond = `${f ? f.label : r.field}「${r.value}」`
    const act =
      r.action === "hold" ? a.label : `${a ? a.label : r.action}（${r.actionValue || "未設定"}）`
    return `${cond} → ${act}`
  }

  function applyRulesToNewOrders() {
    const rules = state.rules.filter((r) => r.enabled)
    let touched = 0
    state.orders
      .filter((o) => o.status === "new")
      .forEach((o) => {
        let changed = false
        rules.forEach((r) => {
          if (!ruleMatches(r, o)) return
          if (r.action === "hold" && o.status === "new") {
            o.status = "hold"
            changed = true
          } else if (r.action === "warehouse" && !o.alloc && o.warehouse !== r.actionValue) {
            o.warehouse = r.actionValue
            changed = true
          } else if (
            r.action === "tag" &&
            r.actionValue &&
            !(o.tags || []).includes(r.actionValue)
          ) {
            o.tags = [...(o.tags || []), r.actionValue]
            changed = true
          }
        })
        if (changed) touched += 1
      })
    return touched
  }

  function autoAllocate() {
    let ok = 0
    const failed = []
    state.orders
      .filter((o) => o.status === "new")
      .forEach((o) => {
        const err = setOrderStage(o, "allocated")
        if (err) failed.push(o.orderNo)
        else ok += 1
      })
    return { ok, failed }
  }

  function refreshAll() {
    persistState()
    ;["board", "stock", "ship"].forEach((id) => renderTab(id))
  }

  function orderFormFields() {
    const skus = []
    state.stocks.forEach((s) => {
      if (!skus.some((x) => x.value === s.sku))
        skus.push({ value: s.sku, label: `${s.sku}｜${s.name}` })
    })
    return [
      { key: "orderNo", label: "注文番号", type: "text", required: true },
      { key: "mall", label: "受注チャネル", type: "select", options: CHANNELS },
      { key: "orderedAt", label: "受注日", type: "date", required: true },
      { key: "customer", label: "注文者", type: "text", required: true },
      { key: "prefecture", label: "都道府県", type: "text", placeholder: "東京都" },
      { key: "payment", label: "支払方法", type: "select", options: PAYMENTS },
      {
        key: "sku",
        label: "商品（SKU）",
        type: "select",
        options: skus.length ? skus : [{ value: "", label: "（在庫マスタ未登録）" }],
        full: true,
      },
      { key: "qty", label: "数量", type: "number", min: 1 },
      { key: "amount", label: "注文金額（円）", type: "number", min: 0 },
      {
        key: "warehouse",
        label: "出荷倉庫（未指定なら自動）",
        type: "select",
        options: [{ value: "", label: "自動選択" }, ...WAREHOUSES],
      },
      { key: "tagsText", label: "タグ（読点区切り）", type: "text" },
      { key: "note", label: "メモ", type: "textarea", full: true },
    ]
  }

  function openOrderModal(o) {
    openFormModal({
      title: o ? "受注を編集" : "受注を追加",
      submitLabel: o ? "更新する" : "追加する",
      fields: orderFormFields(),
      values: o
        ? { ...o, tagsText: (o.tags || []).join("、") }
        : {
            mall: CHANNELS[0],
            orderedAt: todayStr(),
            payment: PAYMENTS[0],
            qty: 1,
            amount: 0,
            warehouse: "",
            tagsText: "",
            sku: state.stocks[0] ? state.stocks[0].sku : "",
            prefecture: "東京都",
          },
      onSubmit(v) {
        const tags = v.tagsText
          .split(/[、,，]/)
          .map((s) => s.trim())
          .filter(Boolean)
        const data = {
          orderNo: v.orderNo,
          mall: v.mall,
          orderedAt: v.orderedAt,
          customer: v.customer,
          prefecture: v.prefecture,
          payment: v.payment,
          sku: v.sku,
          qty: Math.max(1, v.qty),
          amount: v.amount,
          tags,
          note: v.note,
        }
        if (o) {
          const needRelease =
            o.alloc &&
            (o.sku !== v.sku || o.qty !== data.qty || (v.warehouse && v.warehouse !== o.warehouse))
          if (needRelease) {
            const prevStatus = o.status
            setOrderStage(o, "new")
            Object.assign(o, data, { warehouse: v.warehouse })
            const err = ALLOC_STAGES.includes(prevStatus) ? setOrderStage(o, prevStatus) : ""
            if (err) showToast(`内容変更により引当を解除しました：${err}`)
          } else {
            Object.assign(o, data, { warehouse: o.alloc ? o.warehouse : v.warehouse })
          }
          showToast("受注を更新しました")
        } else {
          state.orders.unshift({
            id: uid("bo-o"),
            ...data,
            warehouse: v.warehouse,
            status: "new",
            alloc: false,
            shipFlag: false,
          })
          showToast("受注を追加しました（新規受注）")
        }
        refreshAll()
      },
    })
  }

  function renderCard(o) {
    const idx = STAGE_KEYS.indexOf(o.status)
    const stock = state.stocks.find((s) => s.sku === o.sku)
    return `
    <div class="kanban-card">
      <strong>${esc(o.orderNo)}</strong>
      <span>${esc(o.customer)}（${esc(o.prefecture)}）</span>
      <span>${esc(stock ? stock.name : o.sku)} × ${fmtNum(o.qty)}</span>
      <span>${fmtYen(o.amount)} ／ ${esc(o.payment)}</span>
      <div class="item-badges">
        ${badge(o.mall, "badge-main")}
        ${o.warehouse ? badge(o.warehouse, "badge-muted") : ""}
        ${(o.tags || []).map((t) => badge(t, "badge-warn")).join("")}
      </div>
      ${o.note ? `<span style="color:var(--text-muted);">${esc(o.note)}</span>` : ""}
      <div class="step-btns">
        <button type="button" class="btn btn-sm" data-click="moveStage" data-id="${esc(o.id)}" data-dir="-1" ${idx <= 0 ? "disabled" : ""} aria-label="前の進捗へ">◀ 戻す</button>
        <button type="button" class="btn btn-sm btn-primary" data-click="moveStage" data-id="${esc(o.id)}" data-dir="1" ${idx >= STAGE_KEYS.length - 1 ? "disabled" : ""} aria-label="次の進捗へ">進める ▶</button>
      </div>
      <div class="step-btns">
        <button type="button" class="btn btn-sm" data-click="editOrder" data-id="${esc(o.id)}">編集</button>
        <button type="button" class="btn btn-sm btn-danger" data-click="delOrder" data-id="${esc(o.id)}">削除</button>
      </div>
    </div>`
  }

  function openRuleModal(r) {
    openFormModal({
      title: r ? "自動処理ルールを編集" : "自動処理ルールを追加",
      submitLabel: r ? "更新する" : "追加する",
      fields: [
        { key: "name", label: "ルール名", type: "text", required: true, full: true },
        { key: "field", label: "条件項目", type: "select", options: RULE_FIELDS },
        {
          key: "value",
          label: "条件値",
          type: "text",
          required: true,
          hint: "例：代金引換／福岡県／50000",
        },
        { key: "action", label: "アクション", type: "select", options: RULE_ACTIONS },
        {
          key: "actionValue",
          label: "アクション値",
          type: "text",
          hint: "倉庫名（東京DC等）またはタグ文言。保留の場合は空欄",
        },
      ],
      values: r || { field: "payment", action: "hold", value: "", actionValue: "" },
      onSubmit(v) {
        if (r) {
          Object.assign(r, v)
          showToast("ルールを更新しました")
        } else {
          state.rules.push({ id: uid("bo-r"), enabled: true, ...v })
          showToast("ルールを追加しました")
        }
        commit("board")
      },
    })
  }

  const BOARD_TAB = {
    id: "board",
    html() {
      const countOf = (k) => state.orders.filter((o) => o.status === k).length
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">受注総数</div><div class="kpi-value">${fmtNum(state.orders.length)} 件</div><div class="kpi-sub">全チャネル合計</div></div>
        <div class="kpi-card"><div class="kpi-label">新規受注</div><div class="kpi-value accent">${fmtNum(countOf("new"))} 件</div><div class="kpi-sub">ルール適用・引当待ち</div></div>
        <div class="kpi-card"><div class="kpi-label">保留・確認中</div><div class="kpi-value" style="color:var(--warning);">${fmtNum(countOf("hold"))} 件</div><div class="kpi-sub">与信・代引確認</div></div>
        <div class="kpi-card"><div class="kpi-label">出荷完了</div><div class="kpi-value success">${fmtNum(countOf("shipped"))} 件</div><div class="kpi-sub">在庫減算済</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">受注ボード</h2>
            <p class="card-subtitle">「進める」で進捗が変わり、引当済へ進めると倉庫在庫が自動で引当されます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-accent btn-sm" data-click="applyRules">ルールを新規受注へ適用</button>
            <button type="button" class="btn btn-primary btn-sm" data-click="autoAlloc">新規受注を自動引当</button>
            <button type="button" class="btn btn-sm" data-click="addOrder">＋ 受注を追加</button>
          </div>
        </div>
        <div class="kanban">
          ${STAGE_KEYS.map((k) => {
            const list = state.orders.filter((o) => o.status === k)
            return `<div class="kanban-col">
              <div class="kanban-head"><span>${esc(STAGES[k].label)}</span><span class="kanban-count">${list.length}</span></div>
              ${list.length ? list.map(renderCard).join("") : `<div class="kanban-empty">該当なし</div>`}
            </div>`
          }).join("")}
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">自動処理ルール</h2>
            <p class="card-subtitle">新規受注に対し、条件に合う有効ルールを上から順に適用します（保留・倉庫指定・タグ付与）。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-click="addRule">＋ ルールを追加</button>
        </div>
        ${
          state.rules.length
            ? `<div class="item-list">${state.rules
                .map(
                  (r, i) => `
            <article class="item ${r.enabled ? "" : ""}">
              <div class="item-top">
                <h3 class="item-title">${i + 1}. ${esc(r.name)}</h3>
                ${badge(r.enabled ? "有効" : "停止中", r.enabled ? "badge-ok" : "badge-muted")}
              </div>
              <p class="item-note">${esc(describeRule(r))}</p>
              <div class="item-actions">
                <label class="check-inline"><input type="checkbox" data-change="toggleRule" data-id="${esc(r.id)}" ${r.enabled ? "checked" : ""} />有効にする</label>
                <button type="button" class="btn btn-sm" data-click="editRule" data-id="${esc(r.id)}">編集</button>
                <button type="button" class="btn btn-sm btn-danger" data-click="delRule" data-id="${esc(r.id)}">削除</button>
              </div>
            </article>`,
                )
                .join("")}</div>`
            : `<div class="empty-state"><h3>ルールがありません</h3><p>代引は保留、地域別に倉庫を指定するなど、受注処理を自動化できます。</p></div>`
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
          if (!window.confirm(`受注「${o.orderNo}」を削除しますか？（引当済の在庫は解放されます）`))
            return
          setOrderStage(o, "new")
          state.orders = state.orders.filter((x) => x.id !== o.id)
          refreshAll()
          showToast("受注を削除しました")
        },
        moveStage: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (!o) return
          const next =
            STAGE_KEYS[STAGE_KEYS.indexOf(o.status) + Number(el.getAttribute("data-dir"))]
          if (!next) return
          const err = setOrderStage(o, next)
          if (err) {
            showToast(err)
            return
          }
          refreshAll()
          showToast(`${o.orderNo} を「${STAGES[next].label}」へ更新しました`)
        },
        applyRules: () => {
          const n = applyRulesToNewOrders()
          refreshAll()
          showToast(n ? `${n}件の新規受注にルールを適用しました` : "適用対象の新規受注はありません")
        },
        autoAlloc: () => {
          const { ok, failed } = autoAllocate()
          refreshAll()
          showToast(
            failed.length
              ? `${ok}件を引当、${failed.length}件は在庫不足（${failed.join("、")}）`
              : ok
                ? `${ok}件を自動引当しました`
                : "引当対象の新規受注はありません",
          )
        },
        addRule: () => openRuleModal(null),
        editRule: (el) => {
          const r = state.rules.find((x) => x.id === el.getAttribute("data-id"))
          if (r) openRuleModal(r)
        },
        delRule: (el) => {
          const r = state.rules.find((x) => x.id === el.getAttribute("data-id"))
          if (!r || !window.confirm(`ルール「${r.name}」を削除しますか？`)) return
          state.rules = state.rules.filter((x) => x.id !== r.id)
          commit("board")
          showToast("ルールを削除しました")
        },
      },
      change: {
        toggleRule: (el) => {
          const r = state.rules.find((x) => x.id === el.getAttribute("data-id"))
          if (!r) return
          r.enabled = el.checked
          commit("board")
        },
      },
    },
  }

  function openStockModal(s) {
    openFormModal({
      title: s ? "在庫行を編集" : "在庫行を追加",
      submitLabel: s ? "更新する" : "追加する",
      fields: [
        { key: "sku", label: "SKU", type: "text", required: true },
        { key: "warehouse", label: "倉庫", type: "select", options: WAREHOUSES },
        { key: "name", label: "商品名", type: "text", required: true, full: true },
        { key: "onHand", label: "実在庫", type: "number", min: 0 },
        { key: "allocated", label: "引当済", type: "number", min: 0 },
        { key: "reorderPoint", label: "発注点", type: "number", min: 0 },
      ],
      values: s || { warehouse: WAREHOUSES[0], onHand: 0, allocated: 0, reorderPoint: 10 },
      onSubmit(v) {
        if (s) {
          Object.assign(s, v)
          showToast("在庫行を更新しました")
        } else {
          state.stocks.push({ id: uid("bo-s"), ...v })
          showToast("在庫行を追加しました")
        }
        refreshAll()
      },
    })
  }

  const STOCK_TAB = {
    id: "stock",
    html() {
      const wh = state.filters.stockWh
      const rows = state.stocks.filter((s) => wh === "all" || s.warehouse === wh)
      const totalOn = state.stocks.reduce((a, s) => a + (Number(s.onHand) || 0), 0)
      const totalAl = state.stocks.reduce((a, s) => a + (Number(s.allocated) || 0), 0)
      const low = state.stocks.filter((s) => availOf(s) <= (Number(s.reorderPoint) || 0))
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">実在庫合計</div><div class="kpi-value">${fmtNum(totalOn)}</div><div class="kpi-sub">${WAREHOUSES.length}拠点の合計</div></div>
        <div class="kpi-card"><div class="kpi-label">引当済</div><div class="kpi-value accent">${fmtNum(totalAl)}</div><div class="kpi-sub">受注に確保済み</div></div>
        <div class="kpi-card"><div class="kpi-label">引当可能</div><div class="kpi-value success">${fmtNum(totalOn - totalAl)}</div><div class="kpi-sub">新規受注に割当可能</div></div>
        <div class="kpi-card"><div class="kpi-label">発注点以下</div><div class="kpi-value" style="color:var(--danger);">${fmtNum(low.length)} 行</div><div class="kpi-sub">補充・倉庫間移動を検討</div></div>
      </div>
      <div class="card">
        <h2 class="card-title">倉庫別サマリー</h2>
        <div class="table-scroll section-gap">
          <table class="data-table">
            <thead><tr><th>倉庫</th><th class="num">SKU行数</th><th class="num">実在庫</th><th class="num">引当済</th><th class="num">引当可能</th></tr></thead>
            <tbody>
              ${WAREHOUSES.map((w) => {
                const list = state.stocks.filter((s) => s.warehouse === w)
                const on = list.reduce((a, s) => a + (Number(s.onHand) || 0), 0)
                const al = list.reduce((a, s) => a + (Number(s.allocated) || 0), 0)
                return `<tr><td><strong>${esc(w)}</strong></td><td class="num">${list.length}</td><td class="num">${fmtNum(on)}</td><td class="num">${fmtNum(al)}</td><td class="num">${fmtNum(on - al)}</td></tr>`
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">倉庫別在庫・引当管理</h2>
            <p class="card-subtitle">引当可能数（実在庫−引当済）が発注点以下の行を赤で表示します。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-click="autoAlloc">新規受注を自動引当</button>
            <button type="button" class="btn btn-sm" data-click="addStock">＋ 在庫行を追加</button>
          </div>
        </div>
        <div class="chip-row">
          <button type="button" class="chip ${wh === "all" ? "active" : ""}" data-click="whChip" data-wh="all">すべて</button>
          ${WAREHOUSES.map((w) => `<button type="button" class="chip ${wh === w ? "active" : ""}" data-click="whChip" data-wh="${esc(w)}">${esc(w)}</button>`).join("")}
        </div>
        ${
          rows.length
            ? `<div class="item-list">${rows
                .map((s) => {
                  const av = availOf(s)
                  const isLow = av <= (Number(s.reorderPoint) || 0)
                  const pct = Math.min(
                    100,
                    Math.round(
                      ((Number(s.onHand) || 0) / Math.max(1, (Number(s.reorderPoint) || 1) * 4)) *
                        100,
                    ),
                  )
                  return `
              <article class="item ${isLow ? "is-alert" : ""}">
                <div class="item-top">
                  <h3 class="item-title">${esc(s.name)}</h3>
                  <div class="item-badges">${badge(s.warehouse, "badge-main")}${isLow ? badge(av <= 0 ? "引当不可" : "発注点以下", "badge-danger") : badge("充足", "badge-ok")}</div>
                </div>
                <div class="item-meta">
                  <span><strong>SKU：</strong>${esc(s.sku)}</span>
                  <span><strong>実在庫：</strong>${fmtNum(s.onHand)}</span>
                  <span><strong>引当済：</strong>${fmtNum(s.allocated)}</span>
                  <span><strong>引当可能：</strong>${fmtNum(av)}</span>
                  <span><strong>発注点：</strong>${fmtNum(s.reorderPoint)}</span>
                </div>
                <div class="bar-track"><div class="bar-fill ${isLow ? "" : "main"}" style="width:${pct}%;${isLow ? "background:var(--danger);" : ""}"></div></div>
                <div class="item-actions">
                  <button type="button" class="btn btn-sm btn-accent" data-click="receive" data-id="${esc(s.id)}">入荷登録</button>
                  <button type="button" class="btn btn-sm" data-click="transfer" data-id="${esc(s.id)}">倉庫間移動</button>
                  <button type="button" class="btn btn-sm" data-click="editStock" data-id="${esc(s.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-click="delStock" data-id="${esc(s.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state"><h3>在庫行がありません</h3><p>在庫行を追加してください。</p></div>`
        }
      </div>`
    },
    handlers: {
      click: {
        autoAlloc: BOARD_TAB.handlers.click.autoAlloc,
        addStock: () => openStockModal(null),
        editStock: (el) => {
          const s = state.stocks.find((x) => x.id === el.getAttribute("data-id"))
          if (s) openStockModal(s)
        },
        delStock: (el) => {
          const s = state.stocks.find((x) => x.id === el.getAttribute("data-id"))
          if (!s || !window.confirm(`「${s.name}（${s.warehouse}）」の在庫行を削除しますか？`))
            return
          state.stocks = state.stocks.filter((x) => x.id !== s.id)
          refreshAll()
          showToast("在庫行を削除しました")
        },
        whChip: (el) => {
          state.filters.stockWh = el.getAttribute("data-wh")
          commit("stock")
        },
        receive: (el) => {
          const s = state.stocks.find((x) => x.id === el.getAttribute("data-id"))
          if (!s) return
          openFormModal({
            title: `入荷登録：${s.name}（${s.warehouse}）`,
            submitLabel: "実在庫へ加算",
            fields: [{ key: "qty", label: "入荷数", type: "number", min: 1, required: true }],
            values: { qty: Math.max(1, (Number(s.reorderPoint) || 0) * 2) },
            onSubmit(v) {
              s.onHand = (Number(s.onHand) || 0) + v.qty
              refreshAll()
              showToast(`${fmtNum(v.qty)}個を入荷登録しました`)
            },
          })
        },
        transfer: (el) => {
          const s = state.stocks.find((x) => x.id === el.getAttribute("data-id"))
          if (!s) return
          openFormModal({
            title: `倉庫間移動：${s.name}`,
            submitLabel: "移動する",
            fields: [
              {
                key: "to",
                label: "移動先倉庫",
                type: "select",
                options: WAREHOUSES.filter((w) => w !== s.warehouse),
              },
              {
                key: "qty",
                label: `移動数（引当可能 ${availOf(s)} まで）`,
                type: "number",
                min: 1,
                required: true,
              },
            ],
            values: { to: WAREHOUSES.find((w) => w !== s.warehouse), qty: 1 },
            onSubmit(v) {
              if (v.qty > availOf(s)) {
                showToast("引当可能数を超えているため移動できません。")
                return
              }
              s.onHand = (Number(s.onHand) || 0) - v.qty
              let dest = state.stocks.find((x) => x.sku === s.sku && x.warehouse === v.to)
              if (!dest) {
                dest = {
                  id: uid("bo-s"),
                  sku: s.sku,
                  name: s.name,
                  warehouse: v.to,
                  onHand: 0,
                  allocated: 0,
                  reorderPoint: s.reorderPoint,
                }
                state.stocks.push(dest)
              }
              dest.onHand = (Number(dest.onHand) || 0) + v.qty
              refreshAll()
              showToast(`${s.warehouse} → ${v.to} へ ${fmtNum(v.qty)}個を移動しました`)
            },
          })
        },
      },
    },
  }

  function defaultCarrier(o) {
    if (o.payment === "代金引換") return "ヤマト運輸"
    if (o.mall === "BtoB受注（FAX・EDI）") return "佐川急便"
    return "ヤマト運輸"
  }

  function openShipmentModal(sh) {
    openFormModal({
      title: sh ? "出荷情報を編集" : "出荷情報を追加",
      submitLabel: sh ? "更新する" : "追加する",
      fields: [
        { key: "orderNo", label: "注文番号", type: "text", required: true },
        { key: "customer", label: "届け先", type: "text", required: true },
        { key: "warehouse", label: "出荷倉庫", type: "select", options: WAREHOUSES },
        { key: "carrier", label: "配送会社", type: "select", options: CARRIER_NAMES },
        { key: "trackingNo", label: "追跡番号", type: "text" },
        { key: "shipDate", label: "出荷日", type: "date" },
        {
          key: "status",
          label: "配送状況",
          type: "select",
          options: Object.keys(TRACK_STATUS).map((k) => ({
            value: k,
            label: TRACK_STATUS[k].label,
          })),
        },
        { key: "note", label: "備考", type: "text", full: true },
      ],
      values: sh || {
        warehouse: WAREHOUSES[0],
        carrier: CARRIER_NAMES[0],
        shipDate: todayStr(),
        status: "waiting",
      },
      onSubmit(v) {
        if (sh) {
          Object.assign(sh, v)
          showToast("出荷情報を更新しました")
        } else {
          state.shipments.unshift({ id: uid("bo-h"), orderId: "", ...v })
          showToast("出荷情報を追加しました")
        }
        refreshAll()
      },
    })
  }

  const SHIP_TAB = {
    id: "ship",
    html() {
      const f = state.filters
      const q = (f.shipQuery || "").trim().toLowerCase()
      const pending = state.orders.filter((o) => o.status === "allocated")
      const cnt = (k) => state.shipments.filter((s) => s.status === k).length
      const list = state.shipments.filter((s) => {
        if (f.shipStatus !== "all" && s.status !== f.shipStatus) return false
        if (!q) return true
        return `${s.orderNo} ${s.customer} ${s.trackingNo} ${s.carrier}`.toLowerCase().includes(q)
      })
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">出荷指示待ち</div><div class="kpi-value accent">${fmtNum(pending.length)} 件</div><div class="kpi-sub">引当済の受注</div></div>
        <div class="kpi-card"><div class="kpi-label">集荷待ち・輸送中</div><div class="kpi-value primary">${fmtNum(cnt("waiting") + cnt("transit"))} 件</div><div class="kpi-sub">配送中の荷物</div></div>
        <div class="kpi-card"><div class="kpi-label">配達完了</div><div class="kpi-value success">${fmtNum(cnt("delivered"))} 件</div><div class="kpi-sub">お届け済み</div></div>
        <div class="kpi-card"><div class="kpi-label">不在持戻り</div><div class="kpi-value" style="color:var(--danger);">${fmtNum(cnt("returned"))} 件</div><div class="kpi-sub">再配達の手配が必要</div></div>
      </div>
      <div class="card">
        <h2 class="card-title">出荷指示の発行</h2>
        <p class="card-subtitle">引当済の受注を選び、配送会社を決めて出荷指示を出すと、配送一覧へ登録され受注は「出荷指示済」になります。</p>
        ${
          pending.length
            ? `<div class="item-list section-gap">${pending
                .map(
                  (o) => `
            <div class="item">
              <div class="item-top"><h3 class="item-title">${esc(o.orderNo)}（${esc(o.customer)} 様）</h3>${badge(o.warehouse || "倉庫未定", "badge-muted")}</div>
              <div class="item-meta"><span>${esc(o.prefecture)}</span><span>${fmtNum(o.qty)}点 ／ ${fmtYen(o.amount)}</span><span>${esc(o.payment)}</span></div>
              <div class="item-actions">
                <select class="form-select" id="carrier-${esc(o.id)}" aria-label="配送会社">${optionsHtml(CARRIER_NAMES, defaultCarrier(o))}</select>
                <button type="button" class="btn btn-sm btn-primary" data-click="instruct" data-id="${esc(o.id)}">出荷指示を発行</button>
              </div>
            </div>`,
                )
                .join("")}</div>`
            : `<div class="empty-state section-gap"><p>引当済で出荷指示待ちの受注はありません。受注ボードで「引当済」まで進めてください。</p></div>`
        }
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">配送追跡一覧</h2>
            <p class="card-subtitle">配送状況を更新し、輸送中・配達完了にすると紐づく受注が「出荷完了」になり在庫が減算されます。</p>
          </div>
          <button type="button" class="btn btn-sm" data-click="addShipment">＋ 出荷情報を追加</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="ship-search" class="form-input" data-input="shipSearch" placeholder="注文番号・届け先・追跡番号で検索" value="${esc(f.shipQuery)}" />
          <select id="ship-status" class="form-select" data-change="shipStatus">
            ${optionsHtml(
              Object.keys(TRACK_STATUS).map((k) => ({ value: k, label: TRACK_STATUS[k].label })),
              f.shipStatus,
              "配送状況：すべて",
            )}
          </select>
        </div>
        ${
          list.length
            ? `<div class="item-list">${list
                .map((s) => {
                  const st = TRACK_STATUS[s.status] || TRACK_STATUS.waiting
                  return `
              <article class="item ${s.status === "returned" ? "is-alert" : ""}">
                <div class="item-top"><h3 class="item-title">${esc(s.orderNo)}（${esc(s.customer)}）</h3>${badge(st.label, st.cls)}</div>
                <div class="item-meta">
                  <span><strong>配送会社：</strong>${esc(s.carrier)}</span>
                  <span><strong>追跡番号：</strong>${esc(s.trackingNo || "未登録")}</span>
                  <span><strong>出荷日：</strong>${esc(s.shipDate || "-")}</span>
                  <span><strong>倉庫：</strong>${esc(s.warehouse)}</span>
                </div>
                ${s.note ? `<p class="item-note">${esc(s.note)}</p>` : ""}
                <div class="item-actions">
                  <select class="form-select" data-change="trackStatus" data-id="${esc(s.id)}" aria-label="配送状況">
                    ${optionsHtml(
                      Object.keys(TRACK_STATUS).map((k) => ({
                        value: k,
                        label: TRACK_STATUS[k].label,
                      })),
                      s.status,
                    )}
                  </select>
                  <input type="text" class="form-input" data-change="trackNo" data-id="${esc(s.id)}" value="${esc(s.trackingNo)}" placeholder="追跡番号" aria-label="追跡番号" />
                  ${CARRIER_TRACK[s.carrier] ? `<a class="btn btn-sm" href="${esc(CARRIER_TRACK[s.carrier])}" target="_blank" rel="noopener noreferrer">追跡ページ</a>` : ""}
                  <button type="button" class="btn btn-sm" data-click="editShipment" data-id="${esc(s.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-click="delShipment" data-id="${esc(s.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state"><h3>該当する出荷情報がありません</h3><p>条件を変更するか、出荷情報を追加してください。</p></div>`
        }
      </div>`
    },
    handlers: {
      click: {
        instruct: (el) => {
          const o = state.orders.find((x) => x.id === el.getAttribute("data-id"))
          if (!o) return
          const sel = $(`carrier-${o.id}`)
          const err = setOrderStage(o, "instructed")
          if (err) {
            showToast(err)
            return
          }
          state.shipments.unshift({
            id: uid("bo-h"),
            orderId: o.id,
            orderNo: o.orderNo,
            customer: o.customer,
            warehouse: o.warehouse,
            carrier: sel ? sel.value : defaultCarrier(o),
            trackingNo: "",
            shipDate: todayStr(),
            status: "waiting",
            note: o.payment === "代金引換" ? `代引 ${fmtYen(o.amount)}` : "",
          })
          refreshAll()
          showToast(`${o.orderNo} の出荷指示を発行しました（集荷待ち）`)
        },
        addShipment: () => openShipmentModal(null),
        editShipment: (el) => {
          const s = state.shipments.find((x) => x.id === el.getAttribute("data-id"))
          if (s) openShipmentModal(s)
        },
        delShipment: (el) => {
          const s = state.shipments.find((x) => x.id === el.getAttribute("data-id"))
          if (!s || !window.confirm(`出荷情報「${s.orderNo}」を削除しますか？`)) return
          state.shipments = state.shipments.filter((x) => x.id !== s.id)
          commit("ship")
          showToast("出荷情報を削除しました")
        },
      },
      change: {
        shipStatus: (el) => {
          state.filters.shipStatus = el.value
          commit("ship")
        },
        trackStatus: (el) => {
          const s = state.shipments.find((x) => x.id === el.getAttribute("data-id"))
          if (!s) return
          s.status = el.value
          const o = state.orders.find((x) => x.id === s.orderId)
          if (o && s.status !== "waiting" && o.status !== "shipped") {
            const err = setOrderStage(o, "shipped")
            if (err) showToast(err)
            else showToast(`${o.orderNo} を出荷完了にし、在庫を減算しました`)
          } else if (o && s.status === "waiting" && o.status === "shipped") {
            setOrderStage(o, "instructed")
          }
          refreshAll()
        },
        trackNo: (el) => {
          const s = state.shipments.find((x) => x.id === el.getAttribute("data-id"))
          if (s) {
            s.trackingNo = el.value.trim()
            persistState()
          }
        },
      },
      input: {
        shipSearch: (el) => {
          state.filters.shipQuery = el.value
          commit("ship")
        },
      },
    },
  }

  APP.tabs = [BOARD_TAB, STOCK_TAB, SHIP_TAB]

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
