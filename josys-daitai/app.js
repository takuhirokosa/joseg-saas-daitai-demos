;(() => {
  const STORAGE_KEY = "joseg_josys_daitai_v1"

  const SAMPLE = {
    devices: [
      {
        id: "dv-1",
        asset: "PC-2025-001",
        model: "MacBook Pro 14 (M3 / 16GB)",
        category: "ノートPC",
        status: "貸与中",
        user: "佐藤 健一（代表）",
        serial: "C02MP14A001",
        purchase: "2025-04-10",
        warranty: "2028-04-09",
        checkedAt: "2026-11-20",
      },
      {
        id: "dv-2",
        asset: "PC-2025-004",
        model: "ThinkPad X1 Carbon Gen12",
        category: "ノートPC",
        status: "貸与中",
        user: "鈴木 美咲（営業）",
        serial: "PF4X1C004",
        purchase: "2025-06-01",
        warranty: "2028-05-31",
        checkedAt: "2026-11-20",
      },
      {
        id: "dv-3",
        asset: "PC-2024-011",
        model: "MacBook Air 13 (M2 / 16GB)",
        category: "ノートPC",
        status: "返却待ち",
        user: "中村 拓也（11月末退職）",
        serial: "C02MA13B011",
        purchase: "2024-03-15",
        warranty: "2027-03-14",
        checkedAt: "2026-09-01",
      },
      {
        id: "dv-4",
        asset: "SP-2025-002",
        model: "iPhone 15 128GB（社用）",
        category: "社用スマホ",
        status: "貸与中",
        user: "鈴木 美咲（営業）",
        serial: "F2LIPH15002",
        purchase: "2025-07-12",
        warranty: "2027-07-11",
        checkedAt: "2026-11-20",
      },
      {
        id: "dv-5",
        asset: "PC-2025-008",
        model: "Surface Laptop 5（予備機）",
        category: "ノートPC",
        status: "在庫・予備",
        user: "総務キャビネット保管",
        serial: "SRF5008JP",
        purchase: "2025-09-01",
        warranty: "2028-08-31",
        checkedAt: "2026-11-28",
      },
    ],
    saas: [
      {
        id: "sa-1",
        service: "Google Workspace Business Standard",
        user: "佐藤 健一",
        email: "sato@example.co.jp",
        cost: 1600,
        state: "稼働中",
      },
      {
        id: "sa-2",
        service: "Google Workspace Business Standard",
        user: "鈴木 美咲",
        email: "suzuki@example.co.jp",
        cost: 1600,
        state: "稼働中",
      },
      {
        id: "sa-3",
        service: "Slack Pro",
        user: "中村 拓也（退職）",
        email: "nakamura@example.co.jp",
        cost: 1050,
        state: "退職・停止待ち",
      },
      {
        id: "sa-4",
        service: "Salesforce Starter",
        user: "中村 拓也（退職）",
        email: "nakamura@example.co.jp",
        cost: 3300,
        state: "退職・停止待ち",
      },
      {
        id: "sa-5",
        service: "ChatGPT Team",
        user: "佐藤 健一",
        email: "sato@example.co.jp",
        cost: 4500,
        state: "稼働中",
      },
      {
        id: "sa-6",
        service: "Adobe Creative Cloud",
        user: "高橋 健太",
        email: "takahashi@example.co.jp",
        cost: 7780,
        state: "稼働中",
      },
    ],
  }

  let state = { devices: [], saas: [] }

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

  const renderKPIs = () => {
    const totalDev = state.devices.length
    const assigned = state.devices.filter((d) => d.status === "貸与中").length
    const pendingDevices = state.devices.filter((d) => d.status === "返却待ち").length
    const pendingSaas = state.saas.filter((s) => s.state === "退職・停止待ち").length
    const monthlyCost = state.saas
      .filter((s) => s.state !== "停止済")
      .reduce((sum, s) => sum + Number(s.cost || 0), 0)

    document.getElementById("kpi-devices").textContent = `${totalDev}台`
    document.getElementById("kpi-assigned").textContent = `${assigned}台`
    document.getElementById("kpi-alert").textContent = `${pendingDevices + pendingSaas}件`
    document.getElementById("kpi-saas-cost").textContent =
      `${monthlyCost.toLocaleString("ja-JP")}円`
    document.getElementById("saas-monthly-bar").textContent =
      `SaaS月額合計：${monthlyCost.toLocaleString("ja-JP")}円（年額 ${(monthlyCost * 12).toLocaleString("ja-JP")}円）`
  }

  const devBadge = (st) => {
    const map = {
      貸与中: "badge-primary",
      "在庫・予備": "badge-accent",
      返却待ち: "badge-danger",
      "故障・廃棄済": "badge-muted",
    }
    return `<span class="badge ${map[st] || "badge-muted"}">${esc(st)}</span>`
  }

  const renderDevices = () => {
    const q = document.getElementById("device-search").value.trim().toLowerCase()
    const st = document.getElementById("device-status-filter").value
    const cat = document.getElementById("device-cat-filter").value

    const filtered = state.devices.filter((d) => {
      if (st !== "all" && d.status !== st) return false
      if (cat !== "all" && d.category !== cat) return false
      if (q) {
        const hay = `${d.asset} ${d.model} ${d.user} ${d.serial}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const el = document.getElementById("device-list")
    if (filtered.length === 0) {
      el.innerHTML = `<div class="empty-state">条件に一致するIT機器がありません。</div>`
      return
    }

    el.innerHTML = filtered
      .map(
        (d) => `
      <article class="item-card">
        <div class="item-top">
          <div>
            <span class="badge badge-accent">${esc(d.asset)}</span>
            ${devBadge(d.status)}
            <span class="badge badge-muted">${esc(d.category)}</span>
            <div class="item-title" style="margin-top:6px;">${esc(d.model)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm btn-primary" data-check-dev="${esc(d.id)}">棚卸し確認</button>
            <button type="button" class="btn btn-sm" data-edit-dev="${esc(d.id)}">編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-del-dev="${esc(d.id)}">削除</button>
          </div>
        </div>
        <div class="item-meta">
          <span>👤 利用者：${esc(d.user || "未割当")}</span>
          <span>🔖 S/N：${esc(d.serial || "-")}</span>
          <span>📅 購入：${esc(d.purchase || "-")} ／ 保証：${esc(d.warranty || "-")}</span>
          <span>✅ 最終棚卸し：${esc(d.checkedAt || "未実施")}</span>
        </div>
      </article>`,
      )
      .join("")
  }

  const renderSaas = () => {
    const sorted = [...state.saas].sort((a, b) => {
      const order = { "退職・停止待ち": 0, 稼働中: 1, 停止済: 2 }
      return (order[a.state] ?? 9) - (order[b.state] ?? 9)
    })
    const el = document.getElementById("saas-list")
    if (sorted.length === 0) {
      el.innerHTML = `<div class="empty-state">登録されているSaaSアカウントはありません。</div>`
      return
    }

    el.innerHTML = sorted
      .map((s) => {
        const badgeCls =
          s.state === "退職・停止待ち"
            ? "badge-danger"
            : s.state === "稼働中"
              ? "badge-success"
              : "badge-muted"
        return `
        <article class="item-card">
          <div class="item-top">
            <div>
              <span class="badge ${badgeCls}">${esc(s.state)}</span>
              <div class="item-title" style="margin-top:5px;">${esc(s.service)} — ${esc(s.user)}</div>
            </div>
            <div class="btn-row">
              ${
                s.state !== "停止済"
                  ? `<button type="button" class="btn btn-sm btn-primary" data-stop-saas="${esc(s.id)}">アカウント停止済にする</button>`
                  : ""
              }
              <button type="button" class="btn btn-sm btn-danger" data-del-saas="${esc(s.id)}">削除</button>
            </div>
          </div>
          <div class="item-meta">
            <span>📧 ID：${esc(s.email)}</span>
            <span>💴 月額：${Number(s.cost || 0).toLocaleString("ja-JP")}円（年額 ${(Number(s.cost || 0) * 12).toLocaleString("ja-JP")}円）</span>
          </div>
        </article>`
      })
      .join("")
  }

  const renderAll = () => {
    renderKPIs()
    renderDevices()
    renderSaas()
  }

  const resetDeviceForm = () => {
    document.getElementById("device-form").reset()
    document.getElementById("d-id").value = ""
    document.getElementById("device-form-title").textContent = "💻 IT機器の登録・編集"
    document.getElementById("cancel-device-edit").classList.add("hidden")
  }

  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetDeviceForm()
    switchTab("form")
  })
  document.getElementById("cancel-device-edit").addEventListener("click", () => {
    resetDeviceForm()
    switchTab("devices")
  })
  document.getElementById("reset-device-form").addEventListener("click", resetDeviceForm)
  ;["device-search", "device-status-filter", "device-cat-filter"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderDevices)
    document.getElementById(id).addEventListener("change", renderDevices)
  })

  document.getElementById("device-list").addEventListener("click", (e) => {
    const chk = e.target.closest("[data-check-dev]")
    if (chk) {
      const today = new Date().toISOString().slice(0, 10)
      state.devices = state.devices.map((d) =>
        d.id === chk.dataset.checkDev ? { ...d, checkedAt: today } : d,
      )
      save()
      showToast("棚卸し確認日を本日で記録しました")
      return
    }
    const ed = e.target.closest("[data-edit-dev]")
    if (ed) {
      const d = state.devices.find((x) => x.id === ed.dataset.editDev)
      if (!d) return
      document.getElementById("d-id").value = d.id
      document.getElementById("d-asset").value = d.asset
      document.getElementById("d-model").value = d.model
      document.getElementById("d-cat").value = d.category
      document.getElementById("d-status").value = d.status
      document.getElementById("d-user").value = d.user || ""
      document.getElementById("d-serial").value = d.serial || ""
      document.getElementById("d-purchase").value = d.purchase || ""
      document.getElementById("d-warranty").value = d.warranty || ""
      document.getElementById("device-form-title").textContent = `💻 IT機器の編集（${d.asset}）`
      document.getElementById("cancel-device-edit").classList.remove("hidden")
      switchTab("form")
      return
    }
    const del = e.target.closest("[data-del-dev]")
    if (del) {
      if (!confirm("このIT機器を削除しますか？")) return
      state.devices = state.devices.filter((x) => x.id !== del.dataset.delDev)
      save()
      showToast("IT機器を削除しました")
    }
  })

  document.getElementById("saas-list").addEventListener("click", (e) => {
    const stop = e.target.closest("[data-stop-saas]")
    if (stop) {
      state.saas = state.saas.map((s) =>
        s.id === stop.dataset.stopSaas ? { ...s, state: "停止済" } : s,
      )
      save()
      showToast("アカウントを停止済として記録しました")
      return
    }
    const del = e.target.closest("[data-del-saas]")
    if (del) {
      if (!confirm("このSaaSアカウントを削除しますか？")) return
      state.saas = state.saas.filter((s) => s.id !== del.dataset.delSaas)
      save()
      showToast("SaaSアカウントを削除しました")
    }
  })

  document.getElementById("device-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("d-id").value || `dv-${Date.now()}`
    const existing = state.devices.find((x) => x.id === id)
    const rec = {
      id,
      asset: document.getElementById("d-asset").value.trim(),
      model: document.getElementById("d-model").value.trim(),
      category: document.getElementById("d-cat").value,
      status: document.getElementById("d-status").value,
      user: document.getElementById("d-user").value.trim(),
      serial: document.getElementById("d-serial").value.trim(),
      purchase: document.getElementById("d-purchase").value,
      warranty: document.getElementById("d-warranty").value,
      checkedAt: existing ? existing.checkedAt : new Date().toISOString().slice(0, 10),
    }
    if (existing) {
      state.devices = state.devices.map((x) => (x.id === id ? rec : x))
      showToast("IT機器を更新しました")
    } else {
      state.devices.unshift(rec)
      showToast("IT機器を登録しました")
    }
    save()
    resetDeviceForm()
    switchTab("devices")
  })

  document.getElementById("saas-form").addEventListener("submit", (e) => {
    e.preventDefault()
    state.saas.unshift({
      id: `sa-${Date.now()}`,
      service: document.getElementById("s-service").value.trim(),
      user: document.getElementById("s-user").value.trim(),
      email: document.getElementById("s-email").value.trim(),
      cost: Number(document.getElementById("s-cost").value || 0),
      state: document.getElementById("s-state").value,
    })
    e.target.reset()
    document.getElementById("s-cost").value = 1500
    save()
    showToast("SaaSアカウントを追加しました")
    switchTab("saas")
  })

  const downloadFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    URL.revokeObjectURL(a.href)
  }

  document.getElementById("export-devices-csv").addEventListener("click", () => {
    const h = [
      "資産番号",
      "機種",
      "カテゴリ",
      "ステータス",
      "利用者",
      "シリアル",
      "購入日",
      "保証期限",
      "最終棚卸し",
    ]
    const rows = state.devices.map((d) =>
      [
        d.asset,
        d.model,
        d.category,
        d.status,
        d.user,
        d.serial,
        d.purchase,
        d.warranty,
        d.checkedAt,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    downloadFile(
      "\uFEFF" + [h.join(","), ...rows].join("\n"),
      "josys-daitai-devices.csv",
      "text/csv;charset=utf-8;",
    )
    showToast("IT機器CSVをダウンロードしました")
  })

  document.getElementById("export-saas-csv").addEventListener("click", () => {
    const h = ["サービス名", "利用者", "ログインID", "月額(円)", "状態"]
    const rows = state.saas.map((s) =>
      [s.service, s.user, s.email, s.cost, s.state]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    downloadFile(
      "\uFEFF" + [h.join(","), ...rows].join("\n"),
      "josys-daitai-saas.csv",
      "text/csv;charset=utf-8;",
    )
    showToast("SaaS CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    downloadFile(JSON.stringify(state, null, 2), "josys-daitai-backup.json", "application/json")
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed.devices) || !Array.isArray(parsed.saas))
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
    state = { devices: [], saas: [] }
    save()
    showToast("全データを初期化しました")
  })

  load()
  renderAll()
})()
