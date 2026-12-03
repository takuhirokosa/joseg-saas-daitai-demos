;(() => {
  const STORAGE_KEY = "joseg_hubble_daitai_v1"

  const addDaysStr = (days) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }

  const SAMPLE_DATA = [
    {
      id: "hb-101",
      title: "システム開発および保守運用 業務委託基本契約書",
      partner: "株式会社ミライテック",
      type: "業務委託契約",
      status: "相手方確認中",
      version: "v2.1",
      owner: "佐藤（代表）",
      signedDate: "",
      renewalDate: addDaysStr(24),
      autoRenew: "あり（1ヶ月前通知）",
      storageUrl: "Google Drive / 法務 / 2026_ミライテック",
      changeNote: "第12条の損害賠償上限を「直近6ヶ月分の委託料」に修正。先方法務の赤入れ待ち。",
      history: [
        {
          version: "v1.0",
          date: addDaysStr(-18),
          author: "佐藤（代表）",
          note: "自社ひな形ベースで初版作成",
        },
        {
          version: "v2.0",
          date: addDaysStr(-9),
          author: "顧問弁護士",
          note: "知的財産権の帰属条項を明確化",
        },
        {
          version: "v2.1",
          date: addDaysStr(-2),
          author: "佐藤（代表）",
          note: "第12条の損害賠償上限を直近6ヶ月分に調整",
        },
      ],
    },
    {
      id: "hb-102",
      title: "秘密保持契約書（NDA・双務型）",
      partner: "合同会社ネクストマーケティング",
      type: "秘密保持契約（NDA）",
      status: "締結済",
      version: "v1.2",
      owner: "鈴木（営業）",
      signedDate: addDaysStr(-310),
      renewalDate: addDaysStr(55),
      autoRenew: "あり（1ヶ月前通知）",
      storageUrl: "Google Drive / 法務 / NDA_2025",
      changeNote: "存続期間を契約終了後2年間に短縮して合意。GMOサインで締結済。",
      history: [
        {
          version: "v1.0",
          date: addDaysStr(-325),
          author: "鈴木（営業）",
          note: "先方ひな形を受領",
        },
        {
          version: "v1.2",
          date: addDaysStr(-312),
          author: "佐藤（代表）",
          note: "存続期間を5年→2年に修正し合意",
        },
      ],
    },
    {
      id: "hb-103",
      title: "クラウド会計・請求管理SaaS 年間利用契約",
      partner: "株式会社クラウドワークス基盤",
      type: "SaaS利用契約",
      status: "締結済",
      version: "v1.0",
      owner: "高橋（総務）",
      signedDate: addDaysStr(-350),
      renewalDate: addDaysStr(15),
      autoRenew: "あり（1ヶ月前通知）",
      storageUrl: "Google Drive / 総務 / SaaS契約",
      changeNote: "年間契約30IDプラン。次回更新時に不要IDの削減要検討。",
      history: [
        {
          version: "v1.0",
          date: addDaysStr(-350),
          author: "高橋（総務）",
          note: "申込書兼約款にて締結完了",
        },
      ],
    },
    {
      id: "hb-104",
      title: "販売代理店・紹介パートナー契約書",
      partner: "株式会社関西ビジネスパートナーズ",
      type: "代理店・紹介契約",
      status: "社内レビュー中",
      version: "v1.1",
      owner: "鈴木（営業）",
      signedDate: "",
      renewalDate: addDaysStr(180),
      autoRenew: "なし（都度更新）",
      storageUrl: "Google Drive / 営業 / 代理店契約ドラフト",
      changeNote: "紹介手数料率を初年度15%に変更。支払いサイト（翌月末）を経理確認中。",
      history: [
        {
          version: "v1.0",
          date: addDaysStr(-10),
          author: "鈴木（営業）",
          note: "初版ドラフト作成",
        },
        {
          version: "v1.1",
          date: addDaysStr(-1),
          author: "高橋（総務）",
          note: "手数料率と振込手数料負担を追記",
        },
      ],
    },
    {
      id: "hb-105",
      title: "オフィス複合機リース・保守契約書",
      partner: "東京オフィス機器株式会社",
      type: "売買・取引基本契約",
      status: "締結済",
      version: "v1.0",
      owner: "高橋（総務）",
      signedDate: addDaysStr(-720),
      renewalDate: addDaysStr(-5),
      autoRenew: "あり（2ヶ月前通知）",
      storageUrl: "紙原本（総務キャビネットA-2）＋PDF保存済",
      changeNote: "満了日超過（自動更新済）。次期更新前にカウンター料金の見直し交渉予定。",
      history: [
        {
          version: "v1.0",
          date: addDaysStr(-720),
          author: "高橋（総務）",
          note: "原本スキャン登録",
        },
      ],
    },
  ]

  let contracts = []

  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      contracts = raw ? JSON.parse(raw) : structuredClone(SAMPLE_DATA)
    } catch {
      contracts = structuredClone(SAMPLE_DATA)
    }
  }

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contracts))
    renderAll()
  }

  const showToast = (msg) => {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(showToast._t)
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2400)
  }

  const daysUntil = (dateStr) => {
    if (!dateStr) return null
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const target = new Date(dateStr + "T00:00:00")
    return Math.ceil((target - now) / 86400000)
  }

  const statusBadge = (status) => {
    const map = {
      締結済: "badge-success",
      相手方確認中: "badge-warning",
      社内レビュー中: "badge-accent",
      ドラフト作成中: "badge-muted",
      "解約・満了": "badge-danger",
    }
    return `<span class="badge ${map[status] || "badge-muted"}">${esc(status)}</span>`
  }

  const expiryBadge = (dateStr) => {
    const diff = daysUntil(dateStr)
    if (diff === null) return `<span class="badge badge-muted">期限未設定</span>`
    if (diff < 0) return `<span class="badge badge-danger">期限超過（${Math.abs(diff)}日前）</span>`
    if (diff <= 30) return `<span class="badge badge-danger">残り${diff}日</span>`
    if (diff <= 90) return `<span class="badge badge-warning">残り${diff}日</span>`
    return `<span class="badge badge-primary">残り${diff}日</span>`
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

  const bumpVersion = (ver) => {
    const m = String(ver || "v1.0").match(/^v?(\d+)\.(\d+)$/)
    if (!m) return ver + ".1"
    return `v${m[1]}.${Number(m[2]) + 1}`
  }

  const renderKPIs = () => {
    document.getElementById("kpi-total").textContent = `${contracts.length}件`
    document.getElementById("record-count-label").textContent = `登録契約：${contracts.length}件`
    const reviewCount = contracts.filter((c) =>
      ["社内レビュー中", "相手方確認中", "ドラフト作成中"].includes(c.status),
    ).length
    const expiringCount = contracts.filter((c) => {
      const d = daysUntil(c.renewalDate)
      return d !== null && d <= 90 && c.status !== "解約・満了"
    }).length
    const signedCount = contracts.filter((c) => c.status === "締結済").length
    document.getElementById("kpi-review").textContent = `${reviewCount}件`
    document.getElementById("kpi-expiring").textContent = `${expiringCount}件`
    document.getElementById("kpi-signed").textContent = `${signedCount}件`
  }

  const renderList = () => {
    const q = document.getElementById("search-input").value.trim().toLowerCase()
    const st = document.getElementById("filter-status").value
    const tp = document.getElementById("filter-type").value

    const filtered = contracts.filter((c) => {
      if (st !== "all" && c.status !== st) return false
      if (tp !== "all" && c.type !== tp) return false
      if (q) {
        const hay = `${c.title} ${c.partner} ${c.owner} ${c.changeNote} ${c.version}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const container = document.getElementById("contract-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する契約書がありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map(
        (c) => `
      <article class="item-card">
        <div class="item-top">
          <div>
            <span class="badge badge-primary">${esc(c.version)}</span>
            ${statusBadge(c.status)}
            ${expiryBadge(c.renewalDate)}
            <div class="item-title" style="margin-top:6px;">${esc(c.title)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm btn-accent" data-bump="${esc(c.id)}">版数アップ</button>
            <button type="button" class="btn btn-sm" data-edit="${esc(c.id)}">編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-del="${esc(c.id)}">削除</button>
          </div>
        </div>
        <div class="item-meta">
          <span>🏢 取引先：${esc(c.partner)}</span>
          <span>📂 種別：${esc(c.type)}</span>
          <span>👤 担当：${esc(c.owner)}</span>
          <span>📅 更新期限：${esc(c.renewalDate || "未設定")}（自動更新：${esc(c.autoRenew)}）</span>
        </div>
        <div class="item-memo"><strong>最新版の要約：</strong>${esc(c.changeNote)}</div>
      </article>`,
      )
      .join("")
  }

  const renderAlerts = () => {
    const alertItems = contracts
      .filter((c) => {
        const d = daysUntil(c.renewalDate)
        return d !== null && d <= 90 && c.status !== "解約・満了"
      })
      .sort((a, b) => (daysUntil(a.renewalDate) ?? 9999) - (daysUntil(b.renewalDate) ?? 9999))

    const alertEl = document.getElementById("alert-list")
    if (alertItems.length === 0) {
      alertEl.innerHTML = `<div class="empty-state">90日以内に更新期限を迎える契約はありません。</div>`
    } else {
      alertEl.innerHTML = alertItems
        .map(
          (c) => `
        <div class="item-card">
          <div class="item-top">
            <div class="item-title">${esc(c.title)}（${esc(c.partner)}）</div>
            ${expiryBadge(c.renewalDate)}
          </div>
          <div class="item-meta">
            <span>📅 更新期限：${esc(c.renewalDate)}</span>
            <span>🔄 自動更新：${esc(c.autoRenew)}</span>
            <span>👤 担当：${esc(c.owner)}</span>
            <span>📁 保管先：${esc(c.storageUrl || "未記入")}</span>
          </div>
        </div>`,
        )
        .join("")
    }

    const histEntries = []
    contracts.forEach((c) => {
      ;(c.history || []).forEach((h) => {
        histEntries.push({ ...h, title: c.title, partner: c.partner })
      })
    })
    histEntries.sort((a, b) => String(b.date).localeCompare(String(a.date)))

    const histEl = document.getElementById("history-list")
    if (histEntries.length === 0) {
      histEl.innerHTML = `<div class="empty-state">改訂履歴はまだありません。</div>`
    } else {
      histEl.innerHTML = histEntries
        .slice(0, 15)
        .map(
          (h) => `
        <div class="timeline-item">
          <div><span class="badge badge-primary">${esc(h.version)}</span> <strong>${esc(h.title)}</strong>（${esc(h.partner)}）</div>
          <div style="color:var(--text-muted);font-size:0.78rem;margin:2px 0;">${esc(h.date)} ／ 更新者：${esc(h.author)}</div>
          <div>${esc(h.note)}</div>
        </div>`,
        )
        .join("")
    }
  }

  const renderAll = () => {
    renderKPIs()
    renderList()
    renderAlerts()
  }

  const fillForm = (c, isBump = false) => {
    document.getElementById("f-id").value = c.id
    document.getElementById("f-title").value = c.title
    document.getElementById("f-partner").value = c.partner
    document.getElementById("f-type").value = c.type
    document.getElementById("f-status").value = c.status
    document.getElementById("f-version").value = isBump ? bumpVersion(c.version) : c.version
    document.getElementById("f-owner").value = c.owner
    document.getElementById("f-signed-date").value = c.signedDate || ""
    document.getElementById("f-renewal-date").value = c.renewalDate || ""
    document.getElementById("f-auto-renew").value = c.autoRenew || "あり（1ヶ月前通知）"
    document.getElementById("f-storage-url").value = c.storageUrl || ""
    document.getElementById("f-change-note").value = isBump ? "" : c.changeNote || ""
    document.getElementById("form-heading").textContent = isBump
      ? `バージョン改訂（${c.version} → ${bumpVersion(c.version)}）`
      : `契約書の編集（${c.version}）`
    document.getElementById("cancel-edit-btn").classList.remove("hidden")
    switchTab("form")
  }

  const resetForm = () => {
    document.getElementById("contract-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-version").value = "v1.0"
    document.getElementById("form-heading").textContent = "新規契約書の登録"
    document.getElementById("cancel-edit-btn").classList.add("hidden")
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })

  document.getElementById("cancel-edit-btn").addEventListener("click", () => {
    resetForm()
    switchTab("list")
  })

  document.getElementById("reset-form-btn").addEventListener("click", resetForm)
  ;["search-input", "filter-status", "filter-type"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderList)
    document.getElementById(id).addEventListener("change", renderList)
  })

  document.getElementById("contract-list").addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit]")
    if (editBtn) {
      const target = contracts.find((c) => c.id === editBtn.dataset.edit)
      if (target) fillForm(target, false)
      return
    }
    const bumpBtn = e.target.closest("[data-bump]")
    if (bumpBtn) {
      const target = contracts.find((c) => c.id === bumpBtn.dataset.bump)
      if (target) fillForm(target, true)
      return
    }
    const delBtn = e.target.closest("[data-del]")
    if (delBtn) {
      if (!confirm("この契約書データを削除しますか？")) return
      contracts = contracts.filter((c) => c.id !== delBtn.dataset.del)
      save()
      showToast("契約書を削除しました")
    }
  })

  document.getElementById("contract-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value || `hb-${Date.now()}`
    const existing = contracts.find((c) => c.id === id)
    const ver = document.getElementById("f-version").value.trim()
    const owner = document.getElementById("f-owner").value.trim()
    const note = document.getElementById("f-change-note").value.trim()
    const today = new Date().toISOString().slice(0, 10)

    const history = existing ? [...(existing.history || [])] : []
    if (!existing || existing.version !== ver || existing.changeNote !== note) {
      history.push({ version: ver, date: today, author: owner, note })
    }

    const record = {
      id,
      title: document.getElementById("f-title").value.trim(),
      partner: document.getElementById("f-partner").value.trim(),
      type: document.getElementById("f-type").value,
      status: document.getElementById("f-status").value,
      version: ver,
      owner,
      signedDate: document.getElementById("f-signed-date").value,
      renewalDate: document.getElementById("f-renewal-date").value,
      autoRenew: document.getElementById("f-auto-renew").value,
      storageUrl: document.getElementById("f-storage-url").value.trim(),
      changeNote: note,
      history,
    }

    if (existing) {
      contracts = contracts.map((c) => (c.id === id ? record : c))
      showToast(`契約書（${ver}）を更新しました`)
    } else {
      contracts.unshift(record)
      showToast("新規契約書を登録しました")
    }
    save()
    resetForm()
    switchTab("list")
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
    const header = [
      "契約書タイトル",
      "取引先",
      "種別",
      "ステータス",
      "版数",
      "担当",
      "締結日",
      "更新期限",
      "自動更新",
      "保管先",
      "変更要約",
    ]
    const rows = contracts.map((c) =>
      [
        c.title,
        c.partner,
        c.type,
        c.status,
        c.version,
        c.owner,
        c.signedDate,
        c.renewalDate,
        c.autoRenew,
        c.storageUrl,
        c.changeNote,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    downloadFile(
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "hubble-daitai-contracts.csv",
      "text/csv;charset=utf-8;",
    )
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    downloadFile(
      JSON.stringify(contracts, null, 2),
      "hubble-daitai-backup.json",
      "application/json",
    )
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed)) throw new Error("invalid")
        contracts = parsed
        save()
        showToast("JSONからデータを復元しました")
      } catch {
        alert("JSONファイルの形式が正しくありません。")
      }
      e.target.value = ""
    }
    reader.readAsText(file)
  })

  document.getElementById("restore-sample-btn").addEventListener("click", () => {
    if (!confirm("サンプルデータへ戻しますか？（現在の変更は上書きされます）")) return
    contracts = structuredClone(SAMPLE_DATA)
    save()
    showToast("サンプルデータを復元しました")
  })

  document.getElementById("clear-all-btn").addEventListener("click", () => {
    if (!confirm("すべての契約データを削除して初期化しますか？")) return
    contracts = []
    save()
    showToast("全データを初期化しました")
  })

  load()
  renderAll()
})()
