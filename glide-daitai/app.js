;(() => {
  const STORAGE_KEY = "joseg_glide_daitai_v1"

  const INITIAL_DATA = {
    updatedAt: "2026-12-03 10:15",
    sites: [
      { id: "s1", name: "横浜みなと商業ビル3F改装", area: "神奈川県横浜市" },
      { id: "s2", name: "品川ロジスティクス倉庫空調工事", area: "東京都品川区" },
      { id: "s3", name: "世田谷クリニック定期保守点検", area: "東京都世田谷区" },
    ],
    staffs: [
      { id: "st1", name: "渡辺 剛", role: "現場責任者" },
      { id: "st2", name: "木村 彩香", role: "施工スタッフ" },
      { id: "st3", name: "林 大輔", role: "保守担当" },
    ],
    reports: [
      {
        id: "rp1",
        date: "2026-12-03",
        siteId: "s1",
        staffId: "st1",
        hours: 8,
        condition: "順調",
        status: "承認済",
        summary: "天井LED照明24台の取付および点灯テスト完了",
        handover: "残材は搬出済。明日は9時から内装クロス班と合流予定。",
      },
      {
        id: "rp2",
        date: "2026-12-03",
        siteId: "s2",
        staffId: "st2",
        hours: 7.5,
        condition: "部材不足",
        status: "要対応",
        summary: "室外機架台の固定作業完了。ドレン管継手が3個不足",
        handover: "本社倉庫から明日朝便で継手（VP25）3個の手配をお願いします。",
      },
      {
        id: "rp3",
        date: "2026-12-02",
        siteId: "s3",
        staffId: "st3",
        hours: 4.5,
        condition: "顧客要望あり",
        status: "未確認",
        summary: "空調フィルター洗浄・冷媒圧チェック完了（異常なし）",
        handover: "院長先生より待合室の換気扇異音の追加見積依頼あり。",
      },
    ],
  }

  let state = loadState()

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return structuredClone(INITIAL_DATA)
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.reports) || !Array.isArray(parsed.sites)) {
        return structuredClone(INITIAL_DATA)
      }
      return parsed
    } catch {
      return structuredClone(INITIAL_DATA)
    }
  }

  function saveState() {
    const now = new Date()
    state.updatedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    document.getElementById("storage-meta").textContent = `最終更新：${state.updatedAt}`
  }

  function showToast(msg) {
    const toast = document.getElementById("toast")
    toast.textContent = msg
    toast.classList.remove("hidden")
    clearTimeout(showToast._t)
    showToast._t = setTimeout(() => toast.classList.add("hidden"), 2600)
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function populateSelects() {
    const fSite = document.getElementById("filter-site")
    const fStaff = document.getElementById("filter-staff")
    const prevSite = fSite.value
    const prevStaff = fStaff.value

    fSite.innerHTML =
      `<option value="">すべての現場</option>` +
      state.sites.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("")
    fSite.value = prevSite

    fStaff.innerHTML =
      `<option value="">すべてのスタッフ</option>` +
      state.staffs.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("")
    fStaff.value = prevStaff

    document.getElementById("f-site").innerHTML = state.sites
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`)
      .join("")
    document.getElementById("f-staff").innerHTML = state.staffs
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}（${esc(s.role)}）</option>`)
      .join("")
  }

  function renderKPIs() {
    const total = state.reports.length
    const approved = state.reports.filter((r) => r.status === "承認済").length
    const alertCnt = state.reports.filter((r) => r.status === "要対応").length
    const hours = state.reports.reduce((s, r) => s + Number(r.hours || 0), 0)
    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-approved").textContent = `${approved}件`
    document.getElementById("kpi-alert").textContent = `${alertCnt}件`
    document.getElementById("kpi-hours").textContent = `${hours.toFixed(1)}h`
    document.getElementById("storage-meta").textContent = `最終更新：${state.updatedAt}`
  }

  function renderReports() {
    const q = document.getElementById("filter-q").value.trim().toLowerCase()
    const siteId = document.getElementById("filter-site").value
    const staffId = document.getElementById("filter-staff").value
    const status = document.getElementById("filter-status").value

    const filtered = state.reports.filter((r) => {
      if (siteId && r.siteId !== siteId) return false
      if (staffId && r.staffId !== staffId) return false
      if (status && r.status !== status) return false
      if (q) {
        const s = state.sites.find((x) => x.id === r.siteId)
        const st = state.staffs.find((x) => x.id === r.staffId)
        const hay =
          `${r.summary} ${r.handover} ${s ? s.name : ""} ${st ? st.name : ""}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    document.getElementById("list-count").textContent =
      `表示中：${filtered.length}件 ／ 全${state.reports.length}件`

    const list = document.getElementById("report-list")
    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state"><p>条件に一致する現場報告がありません。</p></div>`
      return
    }

    list.innerHTML = filtered
      .map((r) => {
        const site = state.sites.find((x) => x.id === r.siteId)
        const staff = state.staffs.find((x) => x.id === r.staffId)
        return `
          <article class="record-card">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-badges">
                  <span class="badge badge-site">🏗️ ${esc(site ? site.name : "未設定")}</span>
                  <span class="badge badge-cond-${esc(r.condition)}">${esc(r.condition)}</span>
                </div>
                <h3 class="record-title">${esc(r.summary)}</h3>
              </div>
              <select class="quick-status-select" data-quick-status="${esc(r.id)}" aria-label="確認ステータス">
                ${["未確認", "要対応", "承認済"]
                  .map(
                    (st) =>
                      `<option value="${st}" ${r.status === st ? "selected" : ""}>${st}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="record-meta">
              <div><span class="meta-label">報告日</span><span class="meta-val">${esc(r.date)}</span></div>
              <div><span class="meta-label">スタッフ</span><span class="meta-val">${esc(staff ? staff.name : "未設定")}</span></div>
              <div><span class="meta-label">稼働時間</span><span class="meta-val">${Number(r.hours || 0).toFixed(1)}時間</span></div>
              <div><span class="meta-label">エリア</span><span class="meta-val">${esc(site ? site.area : "-")}</span></div>
            </div>
            ${r.handover ? `<p class="record-memo">📝 引き継ぎ：${esc(r.handover)}</p>` : ""}
            <div class="record-actions">
              <span class="meta-label">報告ID: ${esc(r.id)}</span>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit="${esc(r.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${esc(r.id)}">削除</button>
              </div>
            </div>
          </article>
        `
      })
      .join("")

    list.querySelectorAll("[data-quick-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const rec = state.reports.find((x) => x.id === sel.dataset.quickStatus)
        if (rec) {
          rec.status = sel.value
          saveState()
          renderAll()
          showToast(`ステータスを「${rec.status}」に更新しました`)
        }
      })
    })

    list.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEdit(btn.dataset.edit))
    })

    list.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("この現場報告を削除しますか？")) return
        state.reports = state.reports.filter((x) => x.id !== btn.dataset.delete)
        saveState()
        renderAll()
        showToast("現場報告を削除しました")
      })
    })
  }

  function renderMasters() {
    const siteList = document.getElementById("site-master-list")
    siteList.innerHTML = state.sites
      .map(
        (s) => `
      <div class="master-item">
        <div>
          <div class="master-name">${esc(s.name)}</div>
          <div class="master-desc">${esc(s.area || "エリア未設定")}</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-site="${esc(s.id)}">削除</button>
      </div>
    `,
      )
      .join("")

    siteList.querySelectorAll("[data-del-site]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.sites.length <= 1) {
          showToast("現場は最低1件残してください")
          return
        }
        state.sites = state.sites.filter((s) => s.id !== btn.dataset.delSite)
        saveState()
        renderAll()
        showToast("現場マスタを削除しました")
      })
    })

    const staffList = document.getElementById("staff-master-list")
    staffList.innerHTML = state.staffs
      .map(
        (s) => `
      <div class="master-item">
        <div>
          <div class="master-name">${esc(s.name)}</div>
          <div class="master-desc">${esc(s.role || "担当未設定")}</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-staff="${esc(s.id)}">削除</button>
      </div>
    `,
      )
      .join("")

    staffList.querySelectorAll("[data-del-staff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.staffs.length <= 1) {
          showToast("スタッフは最低1名残してください")
          return
        }
        state.staffs = state.staffs.filter((s) => s.id !== btn.dataset.delStaff)
        saveState()
        renderAll()
        showToast("スタッフを削除しました")
      })
    })
  }

  function startEdit(id) {
    const rec = state.reports.find((r) => r.id === id)
    if (!rec) return
    document.getElementById("edit-id").value = rec.id
    document.getElementById("f-date").value = rec.date
    document.getElementById("f-site").value = rec.siteId
    document.getElementById("f-staff").value = rec.staffId
    document.getElementById("f-hours").value = rec.hours
    document.getElementById("f-weather").value = rec.condition
    document.getElementById("f-status").value = rec.status
    document.getElementById("f-summary").value = rec.summary
    document.getElementById("f-handover").value = rec.handover
    document.getElementById("form-heading").textContent = "現場報告・日報の編集"
    switchTab("form")
  }

  function resetForm() {
    document.getElementById("report-form").reset()
    document.getElementById("edit-id").value = ""
    document.getElementById("f-date").value = new Date().toISOString().slice(0, 10)
    document.getElementById("form-heading").textContent = "新規の現場報告・日報を投稿"
  }

  function renderAll() {
    populateSelects()
    renderKPIs()
    renderReports()
    renderMasters()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  ;["filter-q", "filter-site", "filter-staff", "filter-status"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderAll)
    document.getElementById(id).addEventListener("change", renderAll)
  })

  document.getElementById("reset-filter-btn").addEventListener("click", () => {
    document.getElementById("filter-q").value = ""
    document.getElementById("filter-site").value = ""
    document.getElementById("filter-staff").value = ""
    document.getElementById("filter-status").value = ""
    renderAll()
  })

  document.getElementById("report-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const editId = document.getElementById("edit-id").value
    const payload = {
      id: editId || `rp${Date.now().toString(36)}`,
      date: document.getElementById("f-date").value,
      siteId: document.getElementById("f-site").value,
      staffId: document.getElementById("f-staff").value,
      hours: Number(document.getElementById("f-hours").value || 0),
      condition: document.getElementById("f-weather").value,
      status: document.getElementById("f-status").value,
      summary: document.getElementById("f-summary").value.trim(),
      handover: document.getElementById("f-handover").value.trim(),
    }
    if (editId) {
      state.reports = state.reports.map((r) => (r.id === editId ? payload : r))
      showToast("現場報告を更新しました")
    } else {
      state.reports.unshift(payload)
      showToast("現場報告を投稿しました")
    }
    saveState()
    resetForm()
    renderAll()
    switchTab("reports")
  })

  document.getElementById("form-cancel-btn").addEventListener("click", resetForm)

  document.getElementById("site-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("m-site-name").value.trim()
    if (!name) return
    state.sites.push({
      id: `s${Date.now().toString(36)}`,
      name,
      area: document.getElementById("m-site-area").value.trim(),
    })
    e.target.reset()
    saveState()
    renderAll()
    showToast(`現場「${name}」を追加しました`)
  })

  document.getElementById("staff-master-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = document.getElementById("m-staff-name").value.trim()
    if (!name) return
    state.staffs.push({
      id: `st${Date.now().toString(36)}`,
      name,
      role: document.getElementById("m-staff-role").value.trim(),
    })
    e.target.reset()
    saveState()
    renderAll()
    showToast(`スタッフ「${name}」を追加しました`)
  })

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const headers = [
      "ID",
      "報告日",
      "現場名",
      "スタッフ",
      "稼働時間",
      "状況区分",
      "確認ステータス",
      "作業内容",
      "引き継ぎメモ",
    ]
    const rows = state.reports.map((r) => {
      const s = state.sites.find((x) => x.id === r.siteId)
      const st = state.staffs.find((x) => x.id === r.staffId)
      return [
        r.id,
        r.date,
        s ? s.name : "",
        st ? st.name : "",
        r.hours,
        r.condition,
        r.status,
        r.summary,
        r.handover,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "glide-daitai-reports.csv"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "glide-daitai-backup.json"
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを書き出しました")
  })

  document.getElementById("import-json-btn").addEventListener("click", () => {
    document.getElementById("import-json-file").click()
  })

  document.getElementById("import-json-file").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!Array.isArray(parsed.reports) || !Array.isArray(parsed.sites)) {
          throw new Error("invalid")
        }
        state = parsed
        saveState()
        renderAll()
        showToast("JSONバックアップから復元しました")
      } catch {
        showToast("JSONファイルの形式が正しくありません")
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  })

  document.getElementById("reset-data-btn").addEventListener("click", () => {
    if (!confirm("入力データを初期化してサンプルデータに戻しますか？")) return
    state = structuredClone(INITIAL_DATA)
    saveState()
    renderAll()
    showToast("サンプルデータへ初期化しました")
  })

  document.getElementById("f-date").value = new Date().toISOString().slice(0, 10)
  renderAll()
})()
