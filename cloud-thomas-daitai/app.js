;(() => {
  "use strict"

  // ===== クラウドトーマス代替：倉庫ロケーション在庫・入出庫・ピッキング・期限管理 =====
  const MOVE_TYPES = {
    receive: { label: "入荷", cls: "badge-ok" },
    issue: { label: "出庫", cls: "badge-warn" },
    move: { label: "棚移動", cls: "badge-info" },
  }
  const EXPIRY_OPTIONS = [
    { value: "30", label: "30日以内" },
    { value: "60", label: "60日以内" },
    { value: "90", label: "90日以内" },
    { value: "180", label: "180日以内" },
  ]

  const APP = {
    key: "cloud-thomas-daitai",
    collectionKeys: ["stocks", "movements", "pickings"],
    csv: [
      {
        key: "stocks",
        label: "ロケーション在庫",
        file: "stocks",
        headers: [
          "ID",
          "ロケーション",
          "SKU",
          "商品名",
          "ロット",
          "数量",
          "単位",
          "賞味・使用期限",
          "メモ",
        ],
        row: (s) => [s.id, s.location, s.sku, s.name, s.lot, s.qty, s.unit, s.expiry, s.note],
      },
      {
        key: "movements",
        label: "入出庫履歴",
        file: "movements",
        headers: [
          "ID",
          "日時",
          "区分",
          "SKU",
          "商品名",
          "ロット",
          "数量",
          "元ロケーション",
          "先ロケーション",
          "メモ",
        ],
        row: (m) => [
          m.id,
          m.at,
          (MOVE_TYPES[m.type] || {}).label || m.type,
          m.sku,
          m.name,
          m.lot,
          m.qty,
          m.from,
          m.to,
          m.memo,
        ],
      },
      {
        key: "pickings",
        label: "出庫指示",
        file: "pickings",
        headers: ["ID", "出庫指示番号", "出荷先", "SKU", "数量", "出荷期限", "状態"],
        row: (p) => [
          p.id,
          p.orderNo,
          p.customer,
          p.sku,
          p.qty,
          p.dueDate,
          p.status === "done" ? "ピッキング済" : "未処理",
        ],
      },
    ],
    createDefault() {
      return {
        activeTab: "loc",
        stocks: [
          {
            id: "ct-s1",
            location: "A-01-01",
            sku: "DR-CFE-24",
            name: "ドリップコーヒー 24袋入",
            lot: "L2606A",
            qty: 240,
            unit: "個",
            expiry: addDays(210),
            note: "",
          },
          {
            id: "ct-s2",
            location: "A-01-02",
            sku: "DR-CFE-24",
            name: "ドリップコーヒー 24袋入",
            lot: "L2605B",
            qty: 96,
            unit: "個",
            expiry: addDays(25),
            note: "先出し優先（期限間近）",
          },
          {
            id: "ct-s3",
            location: "A-02-03",
            sku: "FD-RTC-06",
            name: "レトルトカレー 中辛 6食",
            lot: "R2610",
            qty: 180,
            unit: "箱",
            expiry: addDays(95),
            note: "",
          },
          {
            id: "ct-s4",
            location: "B-01-01",
            sku: "CS-SHP-02",
            name: "ノンシリコンシャンプー 400ml",
            lot: "S2604",
            qty: 64,
            unit: "本",
            expiry: addDays(380),
            note: "",
          },
          {
            id: "ct-s5",
            location: "B-02-04",
            sku: "SN-NUT-03",
            name: "素焼きミックスナッツ 500g",
            lot: "N2611",
            qty: 52,
            unit: "袋",
            expiry: addDays(-3),
            note: "期限切れ。廃棄または返品処理を判断する",
          },
          {
            id: "ct-s6",
            location: "C-01-02",
            sku: "HG-DSF-04",
            name: "除菌ウェットティッシュ 80枚",
            lot: "W2609",
            qty: 320,
            unit: "個",
            expiry: addDays(520),
            note: "",
          },
        ],
        movements: [
          {
            id: "ct-m1",
            at: `${addDays(-5)} 09:12`,
            type: "receive",
            sku: "DR-CFE-24",
            name: "ドリップコーヒー 24袋入",
            lot: "L2606A",
            qty: 240,
            from: "",
            to: "A-01-01",
            memo: "メーカー直送・パレット入荷",
          },
          {
            id: "ct-m2",
            at: `${addDays(-4)} 14:40`,
            type: "receive",
            sku: "FD-RTC-06",
            name: "レトルトカレー 中辛 6食",
            lot: "R2610",
            qty: 180,
            from: "",
            to: "A-02-03",
            memo: "検品済・数量差異なし",
          },
          {
            id: "ct-m3",
            at: `${addDays(-3)} 10:05`,
            type: "issue",
            sku: "HG-DSF-04",
            name: "除菌ウェットティッシュ 80枚",
            lot: "W2609",
            qty: 200,
            from: "C-01-02",
            to: "",
            memo: "PK-1206-014 オフィスサプライ東京",
          },
          {
            id: "ct-m4",
            at: `${addDays(-2)} 16:22`,
            type: "move",
            sku: "CS-SHP-02",
            name: "ノンシリコンシャンプー 400ml",
            lot: "S2604",
            qty: 24,
            from: "B-03-01",
            to: "B-01-01",
            memo: "ピッキング頻度が高いため前面棚へ補充",
          },
          {
            id: "ct-m5",
            at: `${addDays(-1)} 11:30`,
            type: "receive",
            sku: "CS-SHP-02",
            name: "ノンシリコンシャンプー 400ml",
            lot: "S2604",
            qty: 40,
            from: "",
            to: "B-01-01",
            memo: "追加発注分",
          },
          {
            id: "ct-m6",
            at: `${addDays(-1)} 17:05`,
            type: "issue",
            sku: "SN-NUT-03",
            name: "素焼きミックスナッツ 500g",
            lot: "N2611",
            qty: 8,
            from: "B-02-04",
            to: "",
            memo: "サンプル出荷（営業用）",
          },
        ],
        pickings: [
          {
            id: "ct-p1",
            orderNo: "PK-1207-001",
            customer: "株式会社グリーンマート 横浜DC",
            sku: "DR-CFE-24",
            qty: 120,
            dueDate: addDays(0),
            status: "waiting",
          },
          {
            id: "ct-p2",
            orderNo: "PK-1207-002",
            customer: "ドラッグストアこすぎ 本部",
            sku: "CS-SHP-02",
            qty: 48,
            dueDate: addDays(1),
            status: "waiting",
          },
          {
            id: "ct-p3",
            orderNo: "PK-1207-003",
            customer: "カレー専門店 麦穂",
            sku: "FD-RTC-06",
            qty: 60,
            dueDate: addDays(2),
            status: "waiting",
          },
          {
            id: "ct-p4",
            orderNo: "PK-1207-004",
            customer: "生協ふれあい 西宮センター",
            sku: "DR-CFE-24",
            qty: 100,
            dueDate: addDays(1),
            status: "waiting",
          },
          {
            id: "ct-p5",
            orderNo: "PK-1205-009",
            customer: "道の駅さくら 物産館",
            sku: "SN-NUT-03",
            qty: 20,
            dueDate: addDays(0),
            status: "waiting",
          },
          {
            id: "ct-p6",
            orderNo: "PK-1206-014",
            customer: "オフィスサプライ東京",
            sku: "HG-DSF-04",
            qty: 200,
            dueDate: addDays(-1),
            status: "done",
          },
        ],
        filters: { zone: "all", query: "" },
        ui: { regType: "receive", expiryDays: "60" },
      }
    },
    tabs: [],
  }

  function zoneOf(loc) {
    return String(loc || "").split("-")[0] || "-"
  }

  function expiryInfo(s) {
    if (!s.expiry) return { key: "none", label: "期限なし", cls: "badge-muted", diff: null }
    const diff = daysFromToday(s.expiry)
    if (diff < 0) return { key: "expired", label: `期限切れ ${-diff}日`, cls: "badge-danger", diff }
    if (diff <= 30) return { key: "near", label: `残り${diff}日`, cls: "badge-danger", diff }
    if (diff <= (Number(state.ui.expiryDays) || 60)) {
      return { key: "watch", label: `残り${diff}日`, cls: "badge-warn", diff }
    }
    return { key: "ok", label: `残り${diff}日`, cls: "badge-ok", diff }
  }

  function nowStamp() {
    const d = new Date()
    return `${todayStr()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }

  function addMovement(m) {
    state.movements.unshift({ id: uid("ct-m"), at: nowStamp(), ...m })
  }

  function stockLabel(s) {
    return `${s.location}｜${s.name}｜Lot ${s.lot}｜${fmtNum(s.qty)}${s.unit || ""}`
  }

  function mergeIntoStock(loc, src, qty, expiry) {
    let dest = state.stocks.find(
      (x) => x.location === loc && x.sku === src.sku && x.lot === src.lot,
    )
    if (dest) {
      dest.qty = (Number(dest.qty) || 0) + qty
    } else {
      dest = {
        id: uid("ct-s"),
        location: loc,
        sku: src.sku,
        name: src.name,
        lot: src.lot,
        qty,
        unit: src.unit || "個",
        expiry: expiry !== undefined ? expiry : src.expiry,
        note: "",
      }
      state.stocks.push(dest)
    }
    return dest
  }

  function refreshAll() {
    persistState()
    ;["loc", "move", "pick"].forEach((id) => renderTab(id))
  }

  function openStockModal(s) {
    openFormModal({
      title: s ? "在庫を編集" : "在庫を追加",
      submitLabel: s ? "更新する" : "追加する",
      fields: [
        {
          key: "location",
          label: "ロケーション",
          type: "text",
          required: true,
          placeholder: "A-01-01",
        },
        { key: "sku", label: "SKU", type: "text", required: true },
        { key: "name", label: "商品名", type: "text", required: true, full: true },
        { key: "lot", label: "ロット番号", type: "text", required: true },
        { key: "qty", label: "数量", type: "number", min: 0 },
        { key: "unit", label: "単位", type: "text", placeholder: "個・箱・本" },
        { key: "expiry", label: "賞味・使用期限", type: "date" },
        { key: "note", label: "メモ", type: "text", full: true },
      ],
      values: s || { unit: "個", qty: 0 },
      onSubmit(v) {
        v.location = v.location.toUpperCase()
        if (s) {
          Object.assign(s, v)
          showToast("在庫を更新しました")
        } else {
          state.stocks.push({ id: uid("ct-s"), ...v })
          showToast("在庫を追加しました")
        }
        refreshAll()
      },
    })
  }

  const LOC_TAB = {
    id: "loc",
    html() {
      const f = state.filters
      const q = (f.query || "").trim().toLowerCase()
      const days = Number(state.ui.expiryDays) || 60
      const zones = Array.from(new Set(state.stocks.map((s) => zoneOf(s.location)))).sort()
      const rows = state.stocks
        .filter((s) => {
          if (f.zone !== "all" && zoneOf(s.location) !== f.zone) return false
          if (!q) return true
          return `${s.location} ${s.sku} ${s.name} ${s.lot}`.toLowerCase().includes(q)
        })
        .sort((a, b) => a.location.localeCompare(b.location))
      const totalQty = state.stocks.reduce((a, s) => a + (Number(s.qty) || 0), 0)
      const warn = state.stocks.filter((s) => {
        const e = expiryInfo(s)
        return e.key === "expired" || (e.diff !== null && e.diff <= days)
      })
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">使用中ロケーション</div><div class="kpi-value">${fmtNum(new Set(state.stocks.map((s) => s.location)).size)}</div><div class="kpi-sub">${zones.length}ゾーン</div></div>
        <div class="kpi-card"><div class="kpi-label">総在庫数</div><div class="kpi-value primary">${fmtNum(totalQty)}</div><div class="kpi-sub">${fmtNum(new Set(state.stocks.map((s) => s.sku)).size)}SKU・${fmtNum(state.stocks.length)}ロット行</div></div>
        <div class="kpi-card"><div class="kpi-label">期限警告（${days}日以内）</div><div class="kpi-value" style="color:var(--danger);">${fmtNum(warn.length)} 件</div><div class="kpi-sub">期限切れを含む</div></div>
        <div class="kpi-card"><div class="kpi-label">出庫待ちの指示</div><div class="kpi-value accent">${fmtNum(state.pickings.filter((p) => p.status === "waiting").length)} 件</div><div class="kpi-sub">ピッキングタブで処理</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">倉庫ロケーション別在庫一覧</h2>
            <p class="card-subtitle">ロケーション（ゾーン-棚-段）順に、SKU・ロット・数量・期限を一覧します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-click="addStock">＋ 在庫を追加</button>
        </div>
        <div class="chip-row">
          <button type="button" class="chip ${f.zone === "all" ? "active" : ""}" data-click="zone" data-z="all">全ゾーン</button>
          ${zones.map((z) => `<button type="button" class="chip ${f.zone === z ? "active" : ""}" data-click="zone" data-z="${esc(z)}">${esc(z)}ゾーン ${state.stocks.filter((s) => zoneOf(s.location) === z).length}</button>`).join("")}
        </div>
        <div class="filter-bar">
          <input type="text" id="loc-search" class="form-input" data-input="search" placeholder="ロケーション・SKU・商品名・ロットで検索" value="${esc(f.query)}" />
        </div>
        ${
          rows.length
            ? `<div class="item-list">${rows
                .map((s) => {
                  const e = expiryInfo(s)
                  return `
              <article class="item ${e.key === "expired" || e.key === "near" ? "is-alert" : ""}">
                <div class="item-top">
                  <h3 class="item-title"><span class="loc-tag">${esc(s.location)}</span> ${esc(s.name)}</h3>
                  <div class="item-badges">${badge(e.label, e.cls)}</div>
                </div>
                <div class="item-meta">
                  <span><strong>SKU：</strong>${esc(s.sku)}</span>
                  <span><strong>ロット：</strong>${esc(s.lot)}</span>
                  <span><strong>数量：</strong>${fmtNum(s.qty)}${esc(s.unit || "")}</span>
                  <span><strong>期限：</strong>${esc(s.expiry || "-")}</span>
                </div>
                ${s.note ? `<p class="item-note">${esc(s.note)}</p>` : ""}
                <div class="item-actions">
                  <button type="button" class="btn btn-sm btn-accent" data-click="quickMove" data-id="${esc(s.id)}">棚移動</button>
                  <button type="button" class="btn btn-sm" data-click="editStock" data-id="${esc(s.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-click="delStock" data-id="${esc(s.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state"><h3>該当する在庫がありません</h3><p>条件を変更するか、入荷登録または在庫追加を行ってください。</p></div>`
        }
      </div>`
    },
    handlers: {
      click: {
        addStock: () => openStockModal(null),
        editStock: (el) => {
          const s = state.stocks.find((x) => x.id === el.getAttribute("data-id"))
          if (s) openStockModal(s)
        },
        delStock: (el) => {
          const s = state.stocks.find((x) => x.id === el.getAttribute("data-id"))
          if (!s || !window.confirm(`「${stockLabel(s)}」の在庫行を削除しますか？`)) return
          state.stocks = state.stocks.filter((x) => x.id !== s.id)
          refreshAll()
          showToast("在庫行を削除しました")
        },
        zone: (el) => {
          state.filters.zone = el.getAttribute("data-z")
          commit("loc")
        },
        quickMove: (el) => {
          state.ui.regType = "move"
          state.ui.regPreset = el.getAttribute("data-id")
          persistState()
          switchTab("move")
        },
      },
      input: {
        search: (el) => {
          state.filters.query = el.value
          commit("loc")
        },
      },
    },
  }

  function regFormHtml() {
    const t = state.ui.regType
    const preset = state.ui.regPreset
    const stockOptions = state.stocks
      .map(
        (s) =>
          `<option value="${esc(s.id)}" ${s.id === preset ? "selected" : ""}>${esc(stockLabel(s))}</option>`,
      )
      .join("")
    const skuList = Array.from(new Set(state.stocks.map((s) => s.sku)))
    const locList = Array.from(new Set(state.stocks.map((s) => s.location))).sort()
    const datalists = `
    <datalist id="dl-sku">${skuList.map((s) => `<option value="${esc(s)}"></option>`).join("")}</datalist>
    <datalist id="dl-loc">${locList.map((s) => `<option value="${esc(s)}"></option>`).join("")}</datalist>`
    if (t === "receive") {
      return `${datalists}
      <div class="form-grid">
        <div class="form-group"><label class="form-label" for="r-loc">入荷ロケーション *</label><input type="text" id="r-loc" class="form-input" list="dl-loc" placeholder="A-01-01" /></div>
        <div class="form-group"><label class="form-label" for="r-sku">SKU *</label><input type="text" id="r-sku" class="form-input" list="dl-sku" placeholder="既存SKUまたは新規SKU" /></div>
        <div class="form-group full"><label class="form-label" for="r-name">商品名（新規SKUのみ必須）</label><input type="text" id="r-name" class="form-input" /></div>
        <div class="form-group"><label class="form-label" for="r-lot">ロット番号 *</label><input type="text" id="r-lot" class="form-input" placeholder="L2612A" /></div>
        <div class="form-group"><label class="form-label" for="r-qty">入荷数 *</label><input type="number" id="r-qty" class="form-input" min="1" value="1" /></div>
        <div class="form-group"><label class="form-label" for="r-expiry">賞味・使用期限</label><input type="date" id="r-expiry" class="form-input" /></div>
        <div class="form-group"><label class="form-label" for="r-memo">メモ</label><input type="text" id="r-memo" class="form-input" placeholder="仕入先・納品書番号など" /></div>
      </div>`
    }
    if (t === "issue") {
      return `<div class="form-grid">
        <div class="form-group full"><label class="form-label" for="i-stock">出庫する在庫 *</label><select id="i-stock" class="form-select">${stockOptions || '<option value="">（在庫がありません）</option>'}</select></div>
        <div class="form-group"><label class="form-label" for="i-qty">出庫数 *</label><input type="number" id="i-qty" class="form-input" min="1" value="1" /></div>
        <div class="form-group"><label class="form-label" for="i-memo">出庫理由・メモ</label><input type="text" id="i-memo" class="form-input" placeholder="出荷先・廃棄・サンプル等" /></div>
      </div>`
    }
    return `${datalists}
    <div class="form-grid">
      <div class="form-group full"><label class="form-label" for="m-stock">移動元の在庫 *</label><select id="m-stock" class="form-select">${stockOptions || '<option value="">（在庫がありません）</option>'}</select></div>
      <div class="form-group"><label class="form-label" for="m-to">移動先ロケーション *</label><input type="text" id="m-to" class="form-input" list="dl-loc" placeholder="B-01-01" /></div>
      <div class="form-group"><label class="form-label" for="m-qty">移動数 *</label><input type="number" id="m-qty" class="form-input" min="1" value="1" /></div>
      <div class="form-group full"><label class="form-label" for="m-memo">メモ</label><input type="text" id="m-memo" class="form-input" placeholder="補充・棚替え等" /></div>
    </div>`
  }

  function submitRegistration() {
    const t = state.ui.regType
    const val = (id) => ($(id) ? $(id).value.trim() : "")
    if (t === "receive") {
      const loc = val("r-loc").toUpperCase()
      const sku = val("r-sku")
      const lot = val("r-lot")
      const qty = Number(val("r-qty")) || 0
      if (!loc || !sku || !lot || qty < 1) {
        showToast("ロケーション・SKU・ロット・入荷数を入力してください。")
        return
      }
      const known = state.stocks.find((s) => s.sku === sku)
      const name = val("r-name") || (known ? known.name : "")
      if (!name) {
        showToast("新規SKUは商品名を入力してください。")
        return
      }
      const expiry = val("r-expiry")
      mergeIntoStock(loc, { sku, name, lot, unit: known ? known.unit : "個", expiry }, qty, expiry)
      addMovement({ type: "receive", sku, name, lot, qty, from: "", to: loc, memo: val("r-memo") })
      showToast(`${name} を ${loc} へ ${fmtNum(qty)} 入荷登録しました`)
    } else if (t === "issue") {
      const s = state.stocks.find((x) => x.id === val("i-stock"))
      const qty = Number(val("i-qty")) || 0
      if (!s || qty < 1) {
        showToast("出庫する在庫と数量を入力してください。")
        return
      }
      if (qty > (Number(s.qty) || 0)) {
        showToast(`在庫数（${fmtNum(s.qty)}）を超えて出庫できません。`)
        return
      }
      s.qty = (Number(s.qty) || 0) - qty
      addMovement({
        type: "issue",
        sku: s.sku,
        name: s.name,
        lot: s.lot,
        qty,
        from: s.location,
        to: "",
        memo: val("i-memo"),
      })
      if (s.qty <= 0) state.stocks = state.stocks.filter((x) => x.id !== s.id)
      showToast(`${s.name} を ${fmtNum(qty)} 出庫登録しました`)
    } else {
      const s = state.stocks.find((x) => x.id === val("m-stock"))
      const to = val("m-to").toUpperCase()
      const qty = Number(val("m-qty")) || 0
      if (!s || !to || qty < 1) {
        showToast("移動元・移動先・数量を入力してください。")
        return
      }
      if (to === s.location) {
        showToast("移動先が移動元と同じロケーションです。")
        return
      }
      if (qty > (Number(s.qty) || 0)) {
        showToast(`在庫数（${fmtNum(s.qty)}）を超えて移動できません。`)
        return
      }
      s.qty = (Number(s.qty) || 0) - qty
      mergeIntoStock(to, s, qty)
      addMovement({
        type: "move",
        sku: s.sku,
        name: s.name,
        lot: s.lot,
        qty,
        from: s.location,
        to,
        memo: val("m-memo"),
      })
      if (s.qty <= 0) state.stocks = state.stocks.filter((x) => x.id !== s.id)
      showToast(`${s.name} を ${to} へ ${fmtNum(qty)} 移動しました`)
    }
    state.ui.regPreset = ""
    refreshAll()
  }

  const MOVE_TAB = {
    id: "move",
    html() {
      const t = state.ui.regType
      const counts = (k) => state.movements.filter((m) => m.type === k).length
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">入荷登録</div><div class="kpi-value success">${fmtNum(counts("receive"))} 件</div><div class="kpi-sub">履歴の累計</div></div>
        <div class="kpi-card"><div class="kpi-label">出庫登録</div><div class="kpi-value" style="color:var(--warning);">${fmtNum(counts("issue"))} 件</div><div class="kpi-sub">履歴の累計</div></div>
        <div class="kpi-card"><div class="kpi-label">棚移動</div><div class="kpi-value accent">${fmtNum(counts("move"))} 件</div><div class="kpi-sub">履歴の累計</div></div>
        <div class="kpi-card"><div class="kpi-label">履歴件数</div><div class="kpi-value">${fmtNum(state.movements.length)} 件</div><div class="kpi-sub">データ管理でCSV出力</div></div>
      </div>
      <div class="card">
        <h2 class="card-title">入荷・出庫・棚移動の登録</h2>
        <p class="card-subtitle">登録すると、ロケーション在庫と履歴へ同時に反映されます。</p>
        <div class="chip-row section-gap">
          ${Object.keys(MOVE_TYPES)
            .map(
              (k) =>
                `<button type="button" class="chip ${t === k ? "active" : ""}" data-click="regType" data-t="${k}">${MOVE_TYPES[k].label}</button>`,
            )
            .join("")}
        </div>
        ${regFormHtml()}
        <div class="btn-row card-actions">
          <button type="button" class="btn btn-primary" data-click="submitReg">${MOVE_TYPES[t].label}を登録する</button>
        </div>
      </div>
      <div class="card">
        <h2 class="card-title">入出庫・棚移動の履歴</h2>
        <p class="card-subtitle">新しい順に最大30件を表示します。</p>
        ${
          state.movements.length
            ? `<div class="item-list section-gap">${state.movements
                .slice(0, 30)
                .map((m) => {
                  const mt = MOVE_TYPES[m.type] || MOVE_TYPES.move
                  const path =
                    m.type === "receive"
                      ? `→ ${m.to}`
                      : m.type === "issue"
                        ? `${m.from} →`
                        : `${m.from} → ${m.to}`
                  return `
              <article class="item">
                <div class="item-top"><h3 class="item-title">${esc(m.name)}</h3><div class="item-badges">${badge(mt.label, mt.cls)}</div></div>
                <div class="item-meta">
                  <span><strong>日時：</strong>${esc(m.at)}</span>
                  <span><strong>数量：</strong>${fmtNum(m.qty)}</span>
                  <span><strong>ロット：</strong>${esc(m.lot)}</span>
                  <span><strong>ロケーション：</strong>${esc(path)}</span>
                </div>
                ${m.memo ? `<p class="item-note">${esc(m.memo)}</p>` : ""}
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state section-gap"><p>履歴はまだありません。</p></div>`
        }
      </div>`
    },
    handlers: {
      click: {
        regType: (el) => {
          state.ui.regType = el.getAttribute("data-t")
          state.ui.regPreset = ""
          commit("move")
        },
        submitReg: submitRegistration,
      },
    },
  }

  // ---- ピッキング（FEFO：期限の近いロットから引当） ----
  function buildPickPlan() {
    const left = {}
    state.stocks.forEach((s) => {
      left[s.id] = Number(s.qty) || 0
    })
    const plans = {}
    state.pickings
      .filter((p) => p.status === "waiting")
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
      .forEach((p) => {
        let need = Number(p.qty) || 0
        const lines = []
        state.stocks
          .filter((s) => s.sku === p.sku && (!s.expiry || daysFromToday(s.expiry) >= 0))
          .sort(
            (a, b) =>
              String(a.expiry || "9999-12-31").localeCompare(String(b.expiry || "9999-12-31")) ||
              a.location.localeCompare(b.location),
          )
          .forEach((s) => {
            if (need <= 0) return
            const take = Math.min(left[s.id], need)
            if (take > 0) {
              lines.push({
                stockId: s.id,
                location: s.location,
                lot: s.lot,
                expiry: s.expiry,
                qty: take,
                unit: s.unit,
              })
              left[s.id] -= take
              need -= take
            }
          })
        plans[p.id] = { lines, short: need }
      })
    return plans
  }

  function openPickingModal(p) {
    const skus = []
    state.stocks.forEach((s) => {
      if (!skus.some((x) => x.value === s.sku))
        skus.push({ value: s.sku, label: `${s.sku}｜${s.name}` })
    })
    openFormModal({
      title: p ? "出庫指示を編集" : "出庫指示を追加",
      submitLabel: p ? "更新する" : "追加する",
      fields: [
        { key: "orderNo", label: "出庫指示番号", type: "text", required: true },
        { key: "dueDate", label: "出荷期限", type: "date", required: true },
        { key: "customer", label: "出荷先", type: "text", required: true, full: true },
        {
          key: "sku",
          label: "SKU",
          type: "select",
          options: skus.length ? skus : [{ value: "", label: "（在庫未登録）" }],
          full: true,
        },
        { key: "qty", label: "数量", type: "number", min: 1 },
      ],
      values: p || { dueDate: todayStr(), qty: 1, sku: skus[0] ? skus[0].value : "" },
      onSubmit(v) {
        if (p) {
          Object.assign(p, v, { qty: Math.max(1, v.qty) })
          showToast("出庫指示を更新しました")
        } else {
          state.pickings.unshift({
            id: uid("ct-p"),
            ...v,
            qty: Math.max(1, v.qty),
            status: "waiting",
          })
          showToast("出庫指示を追加しました")
        }
        refreshAll()
      },
    })
  }

  const PICK_TAB = {
    id: "pick",
    html() {
      const plans = buildPickPlan()
      const waiting = state.pickings.filter((p) => p.status === "waiting")
      const days = Number(state.ui.expiryDays) || 60
      const alerts = state.stocks
        .map((s) => ({ s, e: expiryInfo(s) }))
        .filter((x) => x.e.diff !== null && x.e.diff <= days)
        .sort((a, b) => a.e.diff - b.e.diff)
      const shortCount = waiting.filter((p) => plans[p.id] && plans[p.id].short > 0).length
      const flat = []
      waiting.forEach((p) => {
        ;((plans[p.id] || {}).lines || []).forEach((l) => flat.push({ p, l }))
      })
      flat.sort((a, b) => a.l.location.localeCompare(b.l.location))
      return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">出庫待ち</div><div class="kpi-value accent">${fmtNum(waiting.length)} 件</div><div class="kpi-sub">ピッキング未完了</div></div>
        <div class="kpi-card"><div class="kpi-label">在庫不足の指示</div><div class="kpi-value" style="color:var(--danger);">${fmtNum(shortCount)} 件</div><div class="kpi-sub">期限切れ在庫は除外して判定</div></div>
        <div class="kpi-card"><div class="kpi-label">期限切れ</div><div class="kpi-value" style="color:var(--danger);">${fmtNum(alerts.filter((x) => x.e.key === "expired").length)} 件</div><div class="kpi-sub">出荷不可・廃棄判断</div></div>
        <div class="kpi-card"><div class="kpi-label">期限間近（${days}日以内）</div><div class="kpi-value" style="color:var(--warning);">${fmtNum(alerts.filter((x) => x.e.key !== "expired").length)} 件</div><div class="kpi-sub">先出し（FEFO）を優先</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">賞味・使用期限アラート</h2>
            <p class="card-subtitle">期限の近い順に表示します。期限切れは出庫の対象から自動で外れます。</p>
          </div>
          <select id="exp-days" class="form-select" style="width:auto;" data-change="expDays" aria-label="警告日数">${optionsHtml(EXPIRY_OPTIONS, state.ui.expiryDays)}</select>
        </div>
        ${
          alerts.length
            ? `<div class="item-list">${alerts
                .map(
                  ({ s, e }) => `
              <article class="item ${e.key === "expired" || e.key === "near" ? "is-alert" : ""}">
                <div class="item-top"><h3 class="item-title"><span class="loc-tag">${esc(s.location)}</span> ${esc(s.name)}</h3>${badge(e.label, e.cls)}</div>
                <div class="item-meta"><span><strong>ロット：</strong>${esc(s.lot)}</span><span><strong>数量：</strong>${fmtNum(s.qty)}${esc(s.unit || "")}</span><span><strong>期限：</strong>${esc(s.expiry)}</span></div>
                <div class="item-actions">
                  ${e.key === "expired" ? `<button type="button" class="btn btn-sm btn-danger" data-click="dispose" data-id="${esc(s.id)}">廃棄として出庫登録</button>` : `<span class="form-hint">先出しで優先的に出荷してください</span>`}
                </div>
              </article>`,
                )
                .join("")}</div>`
            : `<div class="alert-box ok">${days}日以内に期限を迎える在庫はありません。</div>`
        }
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ピッキングリスト</h2>
            <p class="card-subtitle">出荷期限の早い順に、期限の近いロットから自動で引当（FEFO）します。完了すると在庫を出庫登録します。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-accent btn-sm" data-click="exportPick">ロケーション順CSV</button>
            <button type="button" class="btn btn-sm" data-click="addPick">＋ 出庫指示を追加</button>
          </div>
        </div>
        ${
          state.pickings.length
            ? `<div class="item-list">${state.pickings
                .slice()
                .sort((a, b) =>
                  a.status === b.status
                    ? String(a.dueDate).localeCompare(String(b.dueDate))
                    : a.status === "waiting"
                      ? -1
                      : 1,
                )
                .map((p) => {
                  const plan = plans[p.id]
                  const due = daysFromToday(p.dueDate)
                  const dueBadge =
                    p.status === "done"
                      ? badge("ピッキング済", "badge-ok")
                      : due < 0
                        ? badge(`期限超過 ${-due}日`, "badge-danger")
                        : due === 0
                          ? badge("本日出荷", "badge-warn")
                          : badge(`あと${due}日`, "badge-info")
                  return `
              <article class="item ${plan && plan.short > 0 ? "is-alert" : ""}">
                <div class="item-top"><h3 class="item-title">${esc(p.orderNo)}　${esc(p.customer)}</h3><div class="item-badges">${dueBadge}</div></div>
                <div class="item-meta"><span><strong>SKU：</strong>${esc(p.sku)}</span><span><strong>数量：</strong>${fmtNum(p.qty)}</span><span><strong>出荷期限：</strong>${esc(p.dueDate)}</span></div>
                ${
                  plan
                    ? `${plan.lines
                        .map(
                          (l) =>
                            `<p class="item-note"><span class="loc-tag">${esc(l.location)}</span> Lot ${esc(l.lot)}（期限 ${esc(l.expiry || "-")}）から <strong>${fmtNum(l.qty)}${esc(l.unit || "")}</strong> ピック</p>`,
                        )
                        .join("")}
                       ${plan.short > 0 ? `<p class="item-note" style="background:var(--danger-soft);color:var(--danger);">在庫不足：${fmtNum(plan.short)} 不足（期限切れ在庫は引当対象外）。入荷登録または出荷先との調整が必要です。</p>` : ""}`
                    : ""
                }
                <div class="item-actions">
                  ${p.status === "waiting" ? `<button type="button" class="btn btn-sm btn-primary" data-click="completePick" data-id="${esc(p.id)}" ${plan && plan.short > 0 ? "disabled" : ""}>ピッキング完了（出庫登録）</button>` : ""}
                  <button type="button" class="btn btn-sm" data-click="editPick" data-id="${esc(p.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-click="delPick" data-id="${esc(p.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
            : `<div class="empty-state"><h3>出庫指示がありません</h3><p>出庫指示を追加すると、ピッキングリストが自動生成されます。</p></div>`
        }
      </div>`
    },
    handlers: {
      click: {
        addPick: () => openPickingModal(null),
        editPick: (el) => {
          const p = state.pickings.find((x) => x.id === el.getAttribute("data-id"))
          if (p) openPickingModal(p)
        },
        delPick: (el) => {
          const p = state.pickings.find((x) => x.id === el.getAttribute("data-id"))
          if (!p || !window.confirm(`出庫指示「${p.orderNo}」を削除しますか？`)) return
          state.pickings = state.pickings.filter((x) => x.id !== p.id)
          refreshAll()
          showToast("出庫指示を削除しました")
        },
        completePick: (el) => {
          const p = state.pickings.find((x) => x.id === el.getAttribute("data-id"))
          const plan = p && buildPickPlan()[p.id]
          if (!p || !plan) return
          if (plan.short > 0) {
            showToast("在庫不足のため完了できません。")
            return
          }
          plan.lines.forEach((l) => {
            const s = state.stocks.find((x) => x.id === l.stockId)
            if (!s) return
            s.qty = (Number(s.qty) || 0) - l.qty
            addMovement({
              type: "issue",
              sku: s.sku,
              name: s.name,
              lot: s.lot,
              qty: l.qty,
              from: s.location,
              to: "",
              memo: `${p.orderNo} ${p.customer}`,
            })
          })
          state.stocks = state.stocks.filter((s) => (Number(s.qty) || 0) > 0)
          p.status = "done"
          refreshAll()
          showToast(`${p.orderNo} のピッキングを完了し、在庫を出庫登録しました`)
        },
        exportPick: () => {
          const plans = buildPickPlan()
          const rows = []
          state.pickings
            .filter((p) => p.status === "waiting")
            .forEach((p) => {
              ;((plans[p.id] || {}).lines || []).forEach((l) => {
                const s = state.stocks.find((x) => x.id === l.stockId)
                rows.push([
                  l.location,
                  p.sku,
                  s ? s.name : "",
                  l.lot,
                  l.expiry,
                  l.qty,
                  p.orderNo,
                  p.customer,
                  p.dueDate,
                ])
              })
            })
          if (!rows.length) {
            showToast("出力できるピッキング行がありません。")
            return
          }
          rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])))
          downloadCsv(
            "picking-list",
            [
              "ロケーション",
              "SKU",
              "商品名",
              "ロット",
              "期限",
              "ピック数",
              "出庫指示番号",
              "出荷先",
              "出荷期限",
            ],
            rows,
          )
          showToast("ロケーション順のピッキングリストCSVを出力しました")
        },
        dispose: (el) => {
          const s = state.stocks.find((x) => x.id === el.getAttribute("data-id"))
          if (!s) return
          if (!window.confirm(`「${stockLabel(s)}」を廃棄として全数出庫登録しますか？`)) return
          addMovement({
            type: "issue",
            sku: s.sku,
            name: s.name,
            lot: s.lot,
            qty: s.qty,
            from: s.location,
            to: "",
            memo: "期限切れのため廃棄",
          })
          state.stocks = state.stocks.filter((x) => x.id !== s.id)
          refreshAll()
          showToast("廃棄として出庫登録しました")
        },
      },
      change: {
        expDays: (el) => {
          state.ui.expiryDays = el.value
          refreshAll()
        },
      },
    },
  }

  APP.tabs = [LOC_TAB, MOVE_TAB, PICK_TAB]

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
