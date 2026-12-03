;(() => {
  const STORAGE_KEY = "joseg_conpass_daitai_v1"

  const addDaysStr = (days) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }

  const SAMPLE_DATA = [
    {
      id: "cp-1",
      code: "CNT-2025-014",
      title: "本社オフィス普通建物賃貸借契約書",
      partner: "丸の内アセット管理株式会社",
      format: "紙原本",
      dept: "総務部・山田",
      annualCost: 3600000,
      endDate: addDaysStr(110),
      autoRenew: "あり",
      noticeDays: 90,
      location: "本社耐火金庫 ファイルA-1（PDFスキャン済）",
      memo: "解約予告は3ヶ月前までに書面通知。更新料は新賃料の1ヶ月分。",
      checkStatus: "未確認",
    },
    {
      id: "cp-2",
      code: "CNT-2025-028",
      title: "営業支援CRMクラウド 年間ライセンス契約",
      partner: "株式会社セールスクラウド",
      format: "電子契約",
      dept: "営業部・木村",
      annualCost: 720000,
      endDate: addDaysStr(42),
      autoRenew: "あり",
      noticeDays: 30,
      location: "GMOサイン保管庫 / Google Drive 2025契約",
      memo: "10ID契約だが実稼働は4ID。次回更新前にプラン見直しまたは解約を検討。",
      checkStatus: "解約検討中",
    },
    {
      id: "cp-3",
      code: "CNT-2026-003",
      title: "Web広告運用代行 業務委託契約書",
      partner: "株式会社グロースエージェンシー",
      format: "電子契約",
      dept: "マーケ部・田中",
      annualCost: 1800000,
      endDate: addDaysStr(75),
      autoRenew: "あり",
      noticeDays: 30,
      location: "クラウドサイン / Drive マーケフォルダ",
      memo: "運用手数料20%。ROAS実績を見て継続判断予定。",
      checkStatus: "更新継続確認済",
    },
    {
      id: "cp-4",
      code: "CNT-2026-009",
      title: "税務顧問契約書（法人税・決算申告）",
      partner: "青葉税理士法人",
      format: "紙原本",
      dept: "経理・社長直轄",
      annualCost: 840000,
      endDate: addDaysStr(210),
      autoRenew: "あり",
      noticeDays: 60,
      location: "本社キャビネットB-2",
      memo: "月額顧問5万円＋決算料24万円。自動更新1年。",
      checkStatus: "更新継続確認済",
    },
    {
      id: "cp-5",
      code: "CNT-2026-011",
      title: "展示会出展・装飾施工 単発業務委託契約書",
      partner: "有限会社クラフト空間",
      format: "電子契約",
      dept: "営業部・木村",
      annualCost: 450000,
      endDate: addDaysStr(35),
      autoRenew: "なし",
      noticeDays: 0,
      location: "Google Drive / 2026展示会",
      memo: "単発契約のため自動更新なし。検収完了後に保管フォルダへ移動。",
      checkStatus: "対象外",
    },
  ]

  let records = []

  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      records = raw ? JSON.parse(raw) : structuredClone(SAMPLE_DATA)
    } catch {
      records = structuredClone(SAMPLE_DATA)
    }
  }

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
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

  const calcNoticeDeadline = (endDate, noticeDays) => {
    if (!endDate) return null
    const d = new Date(endDate + "T00:00:00")
    d.setDate(d.getDate() - Number(noticeDays || 0))
    return d.toISOString().slice(0, 10)
  }

  const daysUntil = (dateStr) => {
    if (!dateStr) return null
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const t = new Date(dateStr + "T00:00:00")
    return Math.ceil((t - now) / 86400000)
  }

  const deadlineBadge = (r) => {
    if (r.autoRenew !== "あり") return `<span class="badge badge-muted">自動更新なし</span>`
    const dl = calcNoticeDeadline(r.endDate, r.noticeDays)
    const diff = daysUntil(dl)
    if (diff === null) return `<span class="badge badge-muted">未設定</span>`
    if (diff < 0) return `<span class="badge badge-danger">通知期限超過（${dl}）</span>`
    if (diff <= 30) return `<span class="badge badge-danger">通知締切まで${diff}日（${dl}）</span>`
    if (diff <= 60) return `<span class="badge badge-warning">通知締切まで${diff}日（${dl}）</span>`
    return `<span class="badge badge-primary">通知締切：${dl}</span>`
  }

  const statusBadge = (st) => {
    const map = {
      未確認: "badge-warning",
      解約検討中: "badge-danger",
      更新継続確認済: "badge-success",
      対象外: "badge-muted",
    }
    return `<span class="badge ${map[st] || "badge-muted"}">${esc(st)}</span>`
  }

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
    const total = records.length
    const autoCount = records.filter((r) => r.autoRenew === "あり").length
    const urgentCount = records.filter((r) => {
      if (r.autoRenew !== "あり") return false
      const d = daysUntil(calcNoticeDeadline(r.endDate, r.noticeDays))
      return d !== null && d <= 45
    }).length
    const paper = records.filter((r) => r.format === "紙原本").length
    const elec = records.filter((r) => r.format === "電子契約").length
    const sumCost = records.reduce((s, r) => s + Number(r.annualCost || 0), 0)

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-auto").textContent = `${autoCount}件`
    document.getElementById("kpi-urgent").textContent = `${urgentCount}件`
    document.getElementById("kpi-format").textContent = `${paper} / ${elec}`
    document.getElementById("summary-amount-label").textContent =
      `年間契約総額：${sumCost.toLocaleString("ja-JP")}円`
  }

  const renderList = () => {
    const q = document.getElementById("search-input").value.trim().toLowerCase()
    const fm = document.getElementById("filter-format").value
    const au = document.getElementById("filter-auto").value

    const filtered = records.filter((r) => {
      if (fm !== "all" && r.format !== fm) return false
      if (au !== "all" && r.autoRenew !== au) return false
      if (q) {
        const hay =
          `${r.code} ${r.title} ${r.partner} ${r.location} ${r.dept} ${r.memo}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const el = document.getElementById("vault-list")
    if (filtered.length === 0) {
      el.innerHTML = `<div class="empty-state">条件に一致する契約書がありません。</div>`
      return
    }

    el.innerHTML = filtered
      .map(
        (r) => `
      <article class="item-card">
        <div class="item-top">
          <div>
            <span class="badge badge-accent">${esc(r.code)}</span>
            <span class="badge ${r.format === "紙原本" ? "badge-warning" : "badge-primary"}">${esc(r.format)}</span>
            ${deadlineBadge(r)}
            <div class="item-title" style="margin-top:6px;">${esc(r.title)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-edit="${esc(r.id)}">編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-del="${esc(r.id)}">削除</button>
          </div>
        </div>
        <div class="item-meta">
          <span>🏢 相手先：${esc(r.partner)}</span>
          <span>👤 担当：${esc(r.dept)}</span>
          <span>💴 年間金額：${Number(r.annualCost || 0).toLocaleString("ja-JP")}円</span>
          <span>📅 満了日：${esc(r.endDate)}</span>
          <span>📁 保管場所：${esc(r.location)}</span>
        </div>
        ${r.memo ? `<div class="item-memo">${esc(r.memo)}</div>` : ""}
      </article>`,
      )
      .join("")
  }

  const renderRenewal = () => {
    const autoItems = records
      .filter((r) => r.autoRenew === "あり")
      .sort((a, b) => {
        const da = daysUntil(calcNoticeDeadline(a.endDate, a.noticeDays)) ?? 9999
        const db = daysUntil(calcNoticeDeadline(b.endDate, b.noticeDays)) ?? 9999
        return da - db
      })

    const el = document.getElementById("renewal-list")
    if (autoItems.length === 0) {
      el.innerHTML = `<div class="empty-state">自動更新が設定されている契約はありません。</div>`
      return
    }

    el.innerHTML = autoItems
      .map((r) => {
        const dl = calcNoticeDeadline(r.endDate, r.noticeDays)
        return `
        <article class="item-card">
          <div class="item-top">
            <div>
              ${deadlineBadge(r)}
              ${statusBadge(r.checkStatus || "未確認")}
              <div class="item-title" style="margin-top:6px;">${esc(r.title)}（${esc(r.partner)}）</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm btn-primary" data-status="${esc(r.id)}" data-next="更新継続確認済">継続確認済</button>
              <button type="button" class="btn btn-sm btn-danger" data-status="${esc(r.id)}" data-next="解約検討中">解約検討中</button>
            </div>
          </div>
          <div class="item-meta">
            <span>📅 満了日：${esc(r.endDate)}</span>
            <span>⏰ 解約通知締切：${esc(dl)}（${r.noticeDays}日前）</span>
            <span>💴 年間コスト：${Number(r.annualCost || 0).toLocaleString("ja-JP")}円</span>
            <span>👤 担当：${esc(r.dept)}</span>
          </div>
        </article>`
      })
      .join("")
  }

  const renderAll = () => {
    renderKPIs()
    renderList()
    renderRenewal()
  }

  const resetForm = () => {
    document.getElementById("vault-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-notice-days").value = 30
    document.getElementById("form-heading").textContent = "契約書メタデータの新規登録"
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
    switchTab("list")
  })
  document.getElementById("reset-form-btn").addEventListener("click", resetForm)
  ;["search-input", "filter-format", "filter-auto"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderList)
    document.getElementById(id).addEventListener("change", renderList)
  })

  document.getElementById("vault-list").addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit]")
    if (editBtn) {
      const r = records.find((x) => x.id === editBtn.dataset.edit)
      if (!r) return
      document.getElementById("f-id").value = r.id
      document.getElementById("f-code").value = r.code
      document.getElementById("f-title").value = r.title
      document.getElementById("f-partner").value = r.partner
      document.getElementById("f-format").value = r.format
      document.getElementById("f-dept").value = r.dept
      document.getElementById("f-annual-cost").value = r.annualCost || 0
      document.getElementById("f-end-date").value = r.endDate
      document.getElementById("f-auto").value = r.autoRenew
      document.getElementById("f-notice-days").value = r.noticeDays ?? 30
      document.getElementById("f-location").value = r.location
      document.getElementById("f-memo").value = r.memo || ""
      document.getElementById("form-heading").textContent = `契約書の編集（${r.code}）`
      document.getElementById("cancel-edit-btn").classList.remove("hidden")
      switchTab("form")
      return
    }
    const delBtn = e.target.closest("[data-del]")
    if (delBtn) {
      if (!confirm("この契約書を削除しますか？")) return
      records = records.filter((x) => x.id !== delBtn.dataset.del)
      save()
      showToast("契約書を削除しました")
    }
  })

  document.getElementById("renewal-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-status]")
    if (!btn) return
    const id = btn.dataset.status
    const next = btn.dataset.next
    records = records.map((r) => (r.id === id ? { ...r, checkStatus: next } : r))
    save()
    showToast(`ステータスを「${next}」に更新しました`)
  })

  document.getElementById("vault-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value || `cp-${Date.now()}`
    const existing = records.find((x) => x.id === id)
    const autoRenew = document.getElementById("f-auto").value
    const rec = {
      id,
      code: document.getElementById("f-code").value.trim(),
      title: document.getElementById("f-title").value.trim(),
      partner: document.getElementById("f-partner").value.trim(),
      format: document.getElementById("f-format").value,
      dept: document.getElementById("f-dept").value.trim(),
      annualCost: Number(document.getElementById("f-annual-cost").value || 0),
      endDate: document.getElementById("f-end-date").value,
      autoRenew,
      noticeDays: Number(document.getElementById("f-notice-days").value || 0),
      location: document.getElementById("f-location").value.trim(),
      memo: document.getElementById("f-memo").value.trim(),
      checkStatus: existing ? existing.checkStatus : autoRenew === "あり" ? "未確認" : "対象外",
    }
    if (existing) {
      records = records.map((x) => (x.id === id ? rec : x))
      showToast("契約書メタデータを更新しました")
    } else {
      records.unshift(rec)
      showToast("契約書を台帳登録しました")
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
      "管理番号",
      "契約書名",
      "相手先",
      "媒体",
      "担当",
      "年間金額",
      "満了日",
      "自動更新",
      "解約通知締切",
      "確認状況",
      "保管場所",
      "メモ",
    ]
    const rows = records.map((r) =>
      [
        r.code,
        r.title,
        r.partner,
        r.format,
        r.dept,
        r.annualCost,
        r.endDate,
        r.autoRenew,
        r.autoRenew === "あり" ? calcNoticeDeadline(r.endDate, r.noticeDays) : "-",
        r.checkStatus,
        r.location,
        r.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    downloadFile(
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "conpass-daitai-vault.csv",
      "text/csv;charset=utf-8;",
    )
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    downloadFile(JSON.stringify(records, null, 2), "conpass-daitai-backup.json", "application/json")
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
        records = parsed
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
    records = structuredClone(SAMPLE_DATA)
    save()
    showToast("サンプルデータを復元しました")
  })

  document.getElementById("clear-all-btn").addEventListener("click", () => {
    if (!confirm("全データを削除して初期化しますか？")) return
    records = []
    save()
    showToast("全データを初期化しました")
  })

  load()
  renderAll()
})()
