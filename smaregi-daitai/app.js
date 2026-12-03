;(() => {
  const STORAGE_KEY = "joseg_smaregi_daitai_v1"

  const DEFAULT_DATA = {
    products: [
      {
        id: "p1",
        name: "自家焙煎コーヒー豆 200g",
        category: "物販",
        price: 1480,
        stock: 2,
        alert: 3,
      },
      {
        id: "p2",
        name: "季節の焼菓子ギフトBOX",
        category: "物販",
        price: 2400,
        stock: 7,
        alert: 3,
      },
      {
        id: "p3",
        name: "ハンドドリップ珈琲（店内）",
        category: "ドリンク",
        price: 620,
        stock: 40,
        alert: 10,
      },
      {
        id: "p4",
        name: "オリジナルドリップバッグ5個入",
        category: "物販",
        price: 980,
        stock: 1,
        alert: 4,
      },
    ],
    sales: [
      {
        id: "sa1",
        date: "2026-12-04",
        productId: "p1",
        qty: 2,
        pay: "クレジット",
        memo: "中挽き希望。常連様。",
      },
      {
        id: "sa2",
        date: "2026-12-04",
        productId: "p2",
        qty: 1,
        pay: "QR決済",
        memo: "手土産用のし付き",
      },
      {
        id: "sa3",
        date: "2026-12-04",
        productId: "p3",
        qty: 4,
        pay: "現金",
        memo: "午後カフェタイム売上まとめ",
      },
      {
        id: "sa4",
        date: "2026-12-03",
        productId: "p4",
        qty: 3,
        pay: "電子マネー",
        memo: "在庫残1個、明日焙煎予定",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(DEFAULT_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.sales)) return structuredClone(DEFAULT_DATA)
      return parsed
    } catch {
      return structuredClone(DEFAULT_DATA)
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    const label = document.getElementById("last-saved-label")
    if (label) {
      const d = new Date()
      label.textContent = `最終保存 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.add("show")
    setTimeout(() => el.classList.remove("show"), 2200)
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function getProd(id) {
    return (
      state.products.find((p) => p.id === id) || {
        name: "未設定",
        category: "—",
        price: 0,
        stock: 0,
        alert: 0,
      }
    )
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.id !== `panel-${tabName}`)
    })
  }

  function populateSelects() {
    const fProd = document.getElementById("f-product")
    const filterCat = document.getElementById("filter-category")

    fProd.innerHTML = state.products
      .map(
        (p) =>
          `<option value="${esc(p.id)}">${esc(p.name)}（¥${p.price.toLocaleString()} / 在庫${p.stock}）</option>`,
      )
      .join("")

    const cats = [...new Set(state.products.map((p) => p.category))]
    filterCat.innerHTML =
      `<option value="">すべてのカテゴリ</option>` +
      cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")
  }

  function renderList() {
    const q = document.getElementById("filter-search").value.trim().toLowerCase()
    const pay = document.getElementById("filter-pay").value
    const cat = document.getElementById("filter-category").value

    const total = state.sales.reduce((acc, s) => acc + getProd(s.productId).price * s.qty, 0)
    const count = state.sales.length
    const avg = count > 0 ? Math.round(total / count) : 0
    const lowCount = state.products.filter((p) => p.stock <= p.alert).length

    document.getElementById("kpi-total").textContent = `¥${total.toLocaleString()}`
    document.getElementById("kpi-count").textContent = `${count}件`
    document.getElementById("kpi-avg").textContent = `¥${avg.toLocaleString()}`
    document.getElementById("kpi-low").textContent = `${lowCount}商品`

    const filtered = state.sales
      .filter((s) => {
        const p = getProd(s.productId)
        if (pay && s.pay !== pay) return false
        if (cat && p.category !== cat) return false
        if (q) {
          const hay = `${s.date} ${p.name} ${p.category} ${s.pay} ${s.memo}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => b.date.localeCompare(a.date))

    const tbody = document.getElementById("list-tbody")
    const mobile = document.getElementById("list-mobile")

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">該当する売上データがありません</td></tr>`
      mobile.innerHTML = `<div class="empty-state">該当する売上データがありません</div>`
      return
    }

    tbody.innerHTML = filtered
      .map((s) => {
        const p = getProd(s.productId)
        const amt = p.price * s.qty
        const low = p.stock <= p.alert
        return `<tr>
          <td><strong>${esc(s.date)}</strong></td>
          <td><strong>${esc(p.name)}</strong><br><span class="badge badge-accent">${esc(p.category)}</span></td>
          <td>${s.qty} × ¥${p.price.toLocaleString()}</td>
          <td><strong>¥${amt.toLocaleString()}</strong></td>
          <td><span class="badge badge-primary">${esc(s.pay)}</span></td>
          <td><span class="badge ${low ? "badge-danger" : "badge-success"}">残 ${p.stock}</span></td>
          <td>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit="${esc(s.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${esc(s.id)}">削除</button>
            </div>
          </td>
        </tr>`
      })
      .join("")

    mobile.innerHTML = filtered
      .map((s) => {
        const p = getProd(s.productId)
        const amt = p.price * s.qty
        const low = p.stock <= p.alert
        return `<div class="record-card">
          <div class="record-card-top">
            <span class="record-card-title">${esc(p.name)}</span>
            <span class="badge badge-primary">${esc(s.pay)}</span>
          </div>
          <div class="record-card-meta">
            📅 ${esc(s.date)} ／ ${s.qty}点 × ¥${p.price.toLocaleString()} ＝ <strong>¥${amt.toLocaleString()}</strong><br>
            📦 現在在庫：<span class="badge ${low ? "badge-danger" : "badge-success"}">残 ${p.stock}</span><br>
            📝 ${esc(s.memo || "メモなし")}
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-edit="${esc(s.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-del="${esc(s.id)}">削除</button>
          </div>
        </div>`
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("product-list").innerHTML = state.products
      .map((p) => {
        const low = p.stock <= p.alert
        return `<li class="master-item">
          <span>
            <strong>${esc(p.name)}</strong>（${esc(p.category)} / ¥${p.price.toLocaleString()}）
            <span class="badge ${low ? "badge-danger" : "badge-success"}">在庫 ${p.stock}（発注点${p.alert}）</span>
          </span>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-restock="${esc(p.id)}">+5入荷</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-prod="${esc(p.id)}">削除</button>
          </div>
        </li>`
      })
      .join("")
  }

  function resetForm() {
    document.getElementById("sale-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = "2026-12-04"
    document.getElementById("f-qty").value = "1"
    document.getElementById("form-title").textContent = "日次売上の記録"
    document.getElementById("form-submit-btn").textContent = "💾 売上を記録する"
    document.getElementById("form-cancel-edit").classList.add("hidden")
  }

  function startEdit(id) {
    const s = state.sales.find((x) => x.id === id)
    if (!s) return
    document.getElementById("f-id").value = s.id
    document.getElementById("f-date").value = s.date
    document.getElementById("f-product").value = s.productId
    document.getElementById("f-qty").value = s.qty
    document.getElementById("f-pay").value = s.pay
    document.getElementById("f-memo").value = s.memo || ""
    document.getElementById("form-title").textContent = "売上記録を編集"
    document.getElementById("form-submit-btn").textContent = "💾 変更を上書き保存"
    document.getElementById("form-cancel-edit").classList.remove("hidden")
    switchTab("form")
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  document.getElementById("form-cancel-edit").addEventListener("click", resetForm)
  document.getElementById("form-reset-btn").addEventListener("click", resetForm)
  document.getElementById("filter-search").addEventListener("input", renderList)
  document.getElementById("filter-pay").addEventListener("change", renderList)
  document.getElementById("filter-category").addEventListener("change", renderList)

  document.getElementById("panel-list").addEventListener("click", (e) => {
    const editId = e.target.dataset.edit
    const delId = e.target.dataset.del
    if (editId) startEdit(editId)
    if (delId) {
      if (!confirm("この売上記録を削除しますか？")) return
      state.sales = state.sales.filter((s) => s.id !== delId)
      saveState()
      renderList()
      showToast("売上記録を削除しました")
    }
  })

  document.getElementById("sale-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const productId = document.getElementById("f-product").value
    const qty = Number(document.getElementById("f-qty").value) || 1
    const rec = {
      id: id || `sa_${Date.now()}`,
      date: document.getElementById("f-date").value,
      productId,
      qty,
      pay: document.getElementById("f-pay").value,
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      state.sales = state.sales.map((s) => (s.id === id ? rec : s))
      showToast("売上記録を更新しました")
    } else {
      state.sales.unshift(rec)
      const prod = state.products.find((p) => p.id === productId)
      if (prod) prod.stock = Math.max(0, prod.stock - qty)
      showToast("売上を記録し、在庫を自動減算しました")
    }
    saveState()
    populateSelects()
    renderMasters()
    renderList()
    resetForm()
    switchTab("list")
  })

  document.getElementById("add-prod-btn").addEventListener("click", () => {
    const name = document.getElementById("new-prod-name").value.trim()
    const category = document.getElementById("new-prod-cat").value.trim() || "物販"
    const price = Number(document.getElementById("new-prod-price").value) || 0
    const stock = Number(document.getElementById("new-prod-stock").value) || 0
    const alertVal = Number(document.getElementById("new-prod-alert").value) || 3
    if (!name) return
    state.products.push({ id: `p_${Date.now()}`, name, category, price, stock, alert: alertVal })
    document.getElementById("new-prod-name").value = ""
    document.getElementById("new-prod-cat").value = ""
    saveState()
    populateSelects()
    renderMasters()
    renderList()
    showToast("商品を追加しました")
  })

  document.getElementById("panel-master").addEventListener("click", (e) => {
    const restockId = e.target.dataset.restock
    const delId = e.target.dataset.delProd
    if (restockId) {
      const p = state.products.find((x) => x.id === restockId)
      if (p) {
        p.stock += 5
        saveState()
        populateSelects()
        renderMasters()
        renderList()
        showToast(`${p.name} の在庫を+5しました`)
      }
    }
    if (delId) {
      if (state.products.length <= 1) return alert("商品は最低1件必要です")
      state.products = state.products.filter((p) => p.id !== delId)
      saveState()
      populateSelects()
      renderMasters()
      renderList()
    }
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = ["売上日", "商品名", "カテゴリ", "単価", "数量", "売上金額", "決済方法", "メモ"]
    const rows = state.sales.map((s) => {
      const p = getProd(s.productId)
      return [s.date, p.name, p.category, p.price, s.qty, p.price * s.qty, s.pay, s.memo]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "smaregi-daitai-sales.csv"
    a.click()
    showToast("売上CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "smaregi-daitai-backup.json"
    a.click()
    showToast("JSONバックアップを保存しました")
  })

  document.getElementById("import-json-file").addEventListener("change", (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        if (!Array.isArray(parsed.sales)) throw new Error("invalid")
        state = parsed
        saveState()
        populateSelects()
        renderMasters()
        renderList()
        showToast("JSONから復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません")
      }
    }
    reader.readAsText(file)
  })

  document.getElementById("reset-sample-btn").addEventListener("click", () => {
    if (!confirm("サンプルデータに初期化しますか？")) return
    state = structuredClone(DEFAULT_DATA)
    saveState()
    populateSelects()
    renderMasters()
    renderList()
    showToast("サンプルデータへ戻しました")
  })

  populateSelects()
  renderMasters()
  renderList()
  resetForm()
})()
