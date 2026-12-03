;(() => {
  const STORAGE_KEY = "joseg_logiless_daitai_v1"

  const SAMPLE = {
    orders: [
      {
        id: "lg-1",
        orderNo: "SHP-20261203-101",
        channel: "Shopify",
        customer: "高橋 陽子",
        pref: "東京都世田谷区",
        sku: "SKU-DRP-02",
        qty: 2,
        amount: 6400,
        carrier: "ヤマト運輸",
        tracking: "",
        status: "出荷待ち",
        note: "お歳暮のし希望・午前中指定",
      },
      {
        id: "lg-2",
        orderNo: "RKT-20261203-204",
        channel: "楽天市場",
        customer: "伊藤 誠",
        pref: "大阪府吹田市",
        sku: "SKU-COF-01",
        qty: 3,
        amount: 5940,
        carrier: "ヤマト運輸",
        tracking: "",
        status: "ピッキング中",
        note: "中挽きでグラインド指定",
      },
      {
        id: "lg-3",
        orderNo: "BAS-20261202-089",
        channel: "BASE",
        customer: "渡辺 彩香",
        pref: "福岡県福岡市",
        sku: "SKU-SET-04",
        qty: 1,
        amount: 4200,
        carrier: "日本郵便（クリックポスト）",
        tracking: "1842-9910-3321",
        status: "出荷完了",
        note: "ポスト投函OK",
      },
      {
        id: "lg-4",
        orderNo: "AMZ-20261203-512",
        channel: "Amazon",
        customer: "小林 健",
        pref: "北海道札幌市",
        sku: "SKU-MUG-03",
        qty: 2,
        amount: 5600,
        carrier: "佐川急便",
        tracking: "",
        status: "保留・要確認",
        note: "番地抜けのためメール確認中（要連絡）",
      },
      {
        id: "lg-5",
        orderNo: "SHP-20261202-095",
        channel: "Shopify",
        customer: "加藤 裕太",
        pref: "愛知県名古屋市",
        sku: "SKU-COF-01",
        qty: 1,
        amount: 1980,
        carrier: "日本郵便（クリックポスト）",
        tracking: "1842-9910-3108",
        status: "出荷完了",
        note: "リピート3回目・サンクスカード同梱",
      },
    ],
    stock: [
      { sku: "SKU-COF-01", name: "自家焙煎ブレンド豆 200g", onHand: 18, reorderPoint: 10 },
      { sku: "SKU-DRP-02", name: "ドリップバッグ 15袋ギフト", onHand: 8, reorderPoint: 10 },
      { sku: "SKU-MUG-03", name: "オリジナル耐熱マグカップ", onHand: 14, reorderPoint: 5 },
      { sku: "SKU-SET-04", name: "お試し飲み比べ3種セット", onHand: 22, reorderPoint: 8 },
    ],
  }

  let state = { orders: [], stock: [] }

  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      state = raw ? JSON.parse(raw) : structuredClone(SAMPLE)
    } catch {
      state = structuredClone(SAMPLE)
    }
  }

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    renderAll()
  }

  const showToast = (msg) => {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(showToast._t)
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2400)
  }

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")

  const switchTab = (tabName) => {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const active = b.dataset.tab === tabName
      b.classList.toggle("active", active)
      b.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.dataset.panel !== tabName)
    })
  }

  const statusBadge = (st) => {
    const map = {
      出荷待ち: "badge-warning",
      ピッキング中: "badge-accent",
      出荷完了: "badge-success",
      入金確認待ち: "badge-muted",
      "保留・要確認": "badge-danger",
    }
    return `<span class="badge ${map[st] || "badge-muted"}">${esc(st)}</span>`
  }

  const skuName = (sku) => state.stock.find((s) => s.sku === sku)?.name || sku

  const renderKPIs = () => {
    const total = state.orders.length
    const pending = state.orders.filter((o) =>
      ["出荷待ち", "ピッキング中"].includes(o.status),
    ).length
    const shipped = state.orders.filter((o) => o.status === "出荷完了").length
    const hold = state.orders.filter((o) => o.status === "保留・要確認").length
    const sum = state.orders.reduce((acc, o) => acc + Number(o.amount || 0), 0)

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-pending").textContent = `${pending}件`
    document.getElementById("kpi-shipped").textContent = `${shipped}件`
    document.getElementById("kpi-hold").textContent = `${hold}件`
    document.getElementById("sales-summary-bar").textContent =
      `表示受注合計：${sum.toLocaleString("ja-JP")}円（${total}件）`
  }

  const renderOrders = () => {
    const q = document.getElementById("order-search").value.trim().toLowerCase()
    const ch = document.getElementById("filter-channel").value
    const st = document.getElementById("filter-status").value

    const filtered = state.orders.filter((o) => {
      if (ch !== "all" && o.channel !== ch) return false
      if (st !== "all" && o.status !== st) return false
      if (q) {
        const hay =
          `${o.orderNo} ${o.customer} ${o.sku} ${o.tracking} ${o.note} ${o.pref}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const el = document.getElementById("order-list")
    if (filtered.length === 0) {
      el.innerHTML = `<div class="empty-state">条件に一致する受注がありません。</div>`
      return
    }

    el.innerHTML = filtered
      .map(
        (o) => `
      <article class="item-card">
        <div class="item-top">
          <div>
            <span class="badge badge-primary">${esc(o.channel)}</span>
            ${statusBadge(o.status)}
            <span class="badge badge-muted">${esc(o.orderNo)}</span>
            <div class="item-title" style="margin-top:6px;">${esc(o.customer)} 様 ／ ${esc(skuName(o.sku))} × ${o.qty}</div>
          </div>
          <div class="btn-row">
            ${
              o.status !== "出荷完了"
                ? `<button type="button" class="btn btn-sm btn-primary" data-ship="${esc(o.id)}">出荷完了にする</button>`
                : ""
            }
            <button type="button" class="btn btn-sm" data-edit="${esc(o.id)}">編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-del="${esc(o.id)}">削除</button>
          </div>
        </div>
        <div class="item-meta">
          <span>📍 ${esc(o.pref)}</span>
          <span>🚚 ${esc(o.carrier)}（伝票：${esc(o.tracking || "未発行")}）</span>
          <span>💴 ${Number(o.amount || 0).toLocaleString("ja-JP")}円</span>
          ${o.note ? `<span>📝 ${esc(o.note)}</span>` : ""}
        </div>
      </article>`,
      )
      .join("")
  }

  const renderStock = () => {
    const el = document.getElementById("stock-list")
    el.innerHTML = state.stock
      .map((s) => {
        const allocated = state.orders
          .filter((o) => o.sku === s.sku && ["出荷待ち", "ピッキング中"].includes(o.status))
          .reduce((sum, o) => sum + Number(o.qty || 0), 0)
        const free = s.onHand - allocated
        const low = free <= s.reorderPoint
        return `
        <article class="item-card">
          <div class="item-top">
            <div>
              <span class="badge badge-accent">${esc(s.sku)}</span>
              <span class="badge ${low ? "badge-danger" : "badge-success"}">${low ? "発注点以下（要補充）" : "在庫適正"}</span>
              <div class="item-title" style="margin-top:5px;">${esc(s.name)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-adj-sku="${esc(s.sku)}" data-delta="-1">−1</button>
              <button type="button" class="btn btn-sm btn-primary" data-adj-sku="${esc(s.sku)}" data-delta="5">＋5 入荷</button>
            </div>
          </div>
          <div class="item-meta">
            <span>📦 実在庫：<strong>${s.onHand}</strong></span>
            <span>🔒 出荷引当：<strong>${allocated}</strong></span>
            <span>✅ フリー在庫：<strong>${free}</strong>（発注点：${s.reorderPoint}）</span>
          </div>
        </article>`
      })
      .join("")
  }

  const renderAll = () => {
    renderKPIs()
    renderOrders()
    renderStock()
  }

  const resetForm = () => {
    document.getElementById("order-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-qty").value = 1
    document.getElementById("f-amount").value = 3980
    document.getElementById("form-heading").textContent = "新規受注データの登録"
    document.getElementById("cancel-edit-btn").classList.add("hidden")
  }

  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  document.getElementById("cancel-edit-btn").addEventListener("click", () => {
    resetForm()
    switchTab("orders")
  })
  document.getElementById("reset-form-btn").addEventListener("click", resetForm)
  ;["order-search", "filter-channel", "filter-status"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderOrders)
    document.getElementById(id).addEventListener("change", renderOrders)
  })

  document.getElementById("order-list").addEventListener("click", (e) => {
    const ship = e.target.closest("[data-ship]")
    if (ship) {
      const target = state.orders.find((o) => o.id === ship.dataset.ship)
      if (!target) return
      target.status = "出荷完了"
      if (!target.tracking)
        target.tracking = `4900-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`
      const stItem = state.stock.find((s) => s.sku === target.sku)
      if (stItem) stItem.onHand = Math.max(0, stItem.onHand - Number(target.qty || 1))
      save()
      showToast(`${target.orderNo} を出荷完了にしました`)
      return
    }
    const ed = e.target.closest("[data-edit]")
    if (ed) {
      const o = state.orders.find((x) => x.id === ed.dataset.edit)
      if (!o) return
      document.getElementById("f-id").value = o.id
      document.getElementById("f-order-no").value = o.orderNo
      document.getElementById("f-channel").value = o.channel
      document.getElementById("f-customer").value = o.customer
      document.getElementById("f-pref").value = o.pref
      document.getElementById("f-sku").value = o.sku
      document.getElementById("f-qty").value = o.qty
      document.getElementById("f-amount").value = o.amount
      document.getElementById("f-carrier").value = o.carrier
      document.getElementById("f-tracking").value = o.tracking || ""
      document.getElementById("f-status").value = o.status
      document.getElementById("f-note").value = o.note || ""
      document.getElementById("form-heading").textContent = `受注の編集（${o.orderNo}）`
      document.getElementById("cancel-edit-btn").classList.remove("hidden")
      switchTab("form")
      return
    }
    const del = e.target.closest("[data-del]")
    if (del) {
      if (!confirm("この受注データを削除しますか？")) return
      state.orders = state.orders.filter((x) => x.id !== del.dataset.del)
      save()
      showToast("受注を削除しました")
    }
  })

  document.getElementById("stock-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-adj-sku]")
    if (!btn) return
    const sku = btn.dataset.adjSku
    const delta = Number(btn.dataset.delta || 0)
    state.stock = state.stock.map((s) =>
      s.sku === sku ? { ...s, onHand: Math.max(0, s.onHand + delta) } : s,
    )
    save()
    showToast(`${sku} の在庫数を更新しました`)
  })

  document.getElementById("order-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value || `lg-${Date.now()}`
    const existing = state.orders.find((x) => x.id === id)
    const rec = {
      id,
      orderNo: document.getElementById("f-order-no").value.trim(),
      channel: document.getElementById("f-channel").value,
      customer: document.getElementById("f-customer").value.trim(),
      pref: document.getElementById("f-pref").value.trim(),
      sku: document.getElementById("f-sku").value,
      qty: Number(document.getElementById("f-qty").value || 1),
      amount: Number(document.getElementById("f-amount").value || 0),
      carrier: document.getElementById("f-carrier").value,
      tracking: document.getElementById("f-tracking").value.trim(),
      status: document.getElementById("f-status").value,
      note: document.getElementById("f-note").value.trim(),
    }
    if (existing) {
      state.orders = state.orders.map((x) => (x.id === id ? rec : x))
      showToast("受注データを更新しました")
    } else {
      state.orders.unshift(rec)
      showToast("新規受注を登録しました")
    }
    save()
    resetForm()
    switchTab("orders")
  })

  const downloadFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    URL.revokeObjectURL(a.href)
  }

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const h = [
      "受注番号",
      "チャネル",
      "購入者",
      "配送先",
      "SKU",
      "商品名",
      "数量",
      "金額",
      "配送会社",
      "伝票番号",
      "ステータス",
      "備考",
    ]
    const rows = state.orders.map((o) =>
      [
        o.orderNo,
        o.channel,
        o.customer,
        o.pref,
        o.sku,
        skuName(o.sku),
        o.qty,
        o.amount,
        o.carrier,
        o.tracking,
        o.status,
        o.note,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    downloadFile(
      "\uFEFF" + [h.join(","), ...rows].join("\n"),
      "logiless-daitai-orders.csv",
      "text/csv;charset=utf-8;",
    )
    showToast("受注・送り状CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    downloadFile(JSON.stringify(state, null, 2), "logiless-daitai-backup.json", "application/json")
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed.orders) || !Array.isArray(parsed.stock))
          throw new Error("invalid")
        state = parsed
        save()
        showToast("JSONから復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません。")
      }
      e.target.value = ""
    }
    reader.readAsText(file)
  })

  document.getElementById("restore-sample-btn").addEventListener("click", () => {
    if (!confirm("サンプルデータに戻しますか？")) return
    state = structuredClone(SAMPLE)
    save()
    showToast("サンプルデータを復元しました")
  })

  document.getElementById("clear-all-btn").addEventListener("click", () => {
    if (!confirm("全データを初期化しますか？")) return
    state = { orders: [], stock: SAMPLE.stock.map((s) => ({ ...s, onHand: 0 })) }
    save()
    showToast("全データを初期化しました")
  })

  load()
  renderAll()
})()
