;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_tableau_daitai_v1"
  const FS_DB_NAME = "tableau-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "tableau-daitai-data.json"

  function createSampleRecords() {
    return [
      {
        id: "tb-1",
        month: "2026-07",
        department: "東日本営業部",
        region: "東京本社",
        sales: 1840,
        budget: 1700,
        grossProfit: 736,
        deals: 24,
        note: "製造業向け大型保守契約が2件前倒し受注。",
      },
      {
        id: "tb-2",
        month: "2026-08",
        department: "西日本営業部",
        region: "大阪支社",
        sales: 1120,
        budget: 1450,
        grossProfit: 370,
        deals: 15,
        note: "夏季休業と主要顧客の稟議遅延により予算未達（異常値検知対象）。",
      },
      {
        id: "tb-3",
        month: "2026-09",
        department: "法人ソリューション部",
        region: "東京本社",
        sales: 2150,
        budget: 1950,
        grossProfit: 968,
        deals: 19,
        note: "上期末のDX導入パッケージ案件が堅調に推移。",
      },
      {
        id: "tb-4",
        month: "2026-10",
        department: "EC・デジタル事業部",
        region: "名古屋拠点",
        sales: 1490,
        budget: 1400,
        grossProfit: 641,
        deals: 42,
        note: "定期購入プランの継続率改善により粗利率43%を維持。",
      },
      {
        id: "tb-5",
        month: "2026-11",
        department: "新規事業開発室",
        region: "福岡拠点",
        sales: 680,
        budget: 950,
        grossProfit: 170,
        deals: 8,
        note: "初期導入キャンペーンの値引き影響で粗利率25%へ低下（異常値検知対象）。",
      },
      {
        id: "tb-6",
        month: "2026-12",
        department: "カスタマーサクセス部",
        region: "東京本社",
        sales: 1620,
        budget: 1500,
        grossProfit: 842,
        deals: 31,
        note: "既存顧客の追加ライセンスアップセルが好調。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "dashboard",
      viewMode: "department", // department | month
      dashboardDept: "all",
      records: createSampleRecords(),
      sourceFilter: {
        query: "",
        department: "all",
      },
      analytics: {
        minAchievementPct: 85,
        minMarginPct: 30,
        region: "all",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingId = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        records: Array.isArray(parsed.records) ? parsed.records : base.records,
        sourceFilter: { ...base.sourceFilter, ...(parsed.sourceFilter || {}) },
        analytics: { ...base.analytics, ...(parsed.analytics || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB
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
          if (parsed && Array.isArray(parsed.records)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // File not yet created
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
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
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

  function calcMetrics(rec) {
    const sales = Number(rec.sales) || 0
    const budget = Number(rec.budget) || 0
    const gp = Number(rec.grossProfit) || 0
    const achievement = budget > 0 ? Math.round((sales / budget) * 1000) / 10 : 0
    const margin = sales > 0 ? Math.round((gp / sales) * 1000) / 10 : 0
    const isAnomaly =
      achievement < Number(state.analytics.minAchievementPct || 85) ||
      margin < Number(state.analytics.minMarginPct || 30)
    return { achievement, margin, isAnomaly }
  }

  function formatMan(val) {
    return `${Math.round(Number(val) || 0).toLocaleString("ja-JP")}万円`
  }

  function uniqueValues(key) {
    return Array.from(new Set(state.records.map((r) => r[key]).filter(Boolean))).sort()
  }

  // Folder connection
  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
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
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")

    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"

    let statusText = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) {
      statusText += `（最終保存 ${lastSavedAt}）`
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${statusText}</span>
        </div>
        <div class="btn-row">
          ${
            fsSupported
              ? folderConnected
                ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
                : folderNeedsReconnect
                  ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>
                     <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
              : `<span style="font-size:0.78rem;">※フォルダ自動保存はChrome/Edge対応</span>`
          }
        </div>
      </div>
    `

    const connectBtn = document.getElementById("btn-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const reconnectBtn = document.getElementById("btn-reconnect-folder")
    if (reconnectBtn) reconnectBtn.addEventListener("click", reconnectFolder)
    const disconnectBtn = document.getElementById("btn-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)
  }

  // Tab 1: Executive KPI Dashboard
  function renderDashboardTab() {
    const panel = document.getElementById("tab-dashboard")
    const depts = uniqueValues("department")
    const filtered =
      state.dashboardDept === "all"
        ? state.records
        : state.records.filter((r) => r.department === state.dashboardDept)

    const totalSales = filtered.reduce((s, r) => s + (Number(r.sales) || 0), 0)
    const totalBudget = filtered.reduce((s, r) => s + (Number(r.budget) || 0), 0)
    const totalGP = filtered.reduce((s, r) => s + (Number(r.grossProfit) || 0), 0)
    const avgAch = totalBudget > 0 ? Math.round((totalSales / totalBudget) * 1000) / 10 : 0
    const avgMargin = totalSales > 0 ? Math.round((totalGP / totalSales) * 1000) / 10 : 0
    const anomalyCount = filtered.filter((r) => calcMetrics(r).isAnomaly).length

    // Group for charts
    const groupKey = state.viewMode === "month" ? "month" : "department"
    const groupedMap = new Map()
    for (const r of filtered) {
      const k = r[groupKey] || "未設定"
      const prev = groupedMap.get(k) || { label: k, sales: 0, budget: 0, gp: 0 }
      prev.sales += Number(r.sales) || 0
      prev.budget += Number(r.budget) || 0
      prev.gp += Number(r.grossProfit) || 0
      groupedMap.set(k, prev)
    }
    const grouped = Array.from(groupedMap.values())
    if (state.viewMode === "month") {
      grouped.sort((a, b) => a.label.localeCompare(b.label))
    } else {
      grouped.sort((a, b) => b.sales - a.sales)
    }
    const maxSales = Math.max(1, ...grouped.map((g) => g.sales))

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">累計売上高</div>
          <div class="kpi-value primary">${formatMan(totalSales)}</div>
          <div class="kpi-sub">予算合計 ${formatMan(totalBudget)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">予算達成率</div>
          <div class="kpi-value ${avgAch >= 100 ? "success" : avgAch < state.analytics.minAchievementPct ? "danger" : "accent"}">${avgAch}%</div>
          <div class="kpi-sub">しきい値 ${state.analytics.minAchievementPct}% 以上</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計粗利額 / 粗利率</div>
          <div class="kpi-value accent">${formatMan(totalGP)}</div>
          <div class="kpi-sub">平均粗利率 ${avgMargin}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">異常値アラート</div>
          <div class="kpi-value ${anomalyCount > 0 ? "danger" : "success"}">${anomalyCount}件</div>
          <div class="kpi-sub">予算未達または粗利率低下</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">売上高 推移・比較チャート（CSS縦棒グラフ）</h2>
            <p class="card-subtitle">部門別・月別の集計軸をワンクリックで切り替えられます（赤系バーは予算達成率しきい値未満）。</p>
          </div>
          <div class="btn-row" style="align-items:center;">
            <div class="seg-group" role="group" aria-label="集計軸切替">
              <button type="button" class="seg-btn ${state.viewMode === "department" ? "active" : ""}" data-view="department">部門別</button>
              <button type="button" class="seg-btn ${state.viewMode === "month" ? "active" : ""}" data-view="month">月別推移</button>
            </div>
            <select id="dash-dept-filter" class="form-select" style="width:auto;padding:6px 10px;font-size:0.82rem;">
              <option value="all">全部門を表示</option>
              ${depts
                .map(
                  (d) =>
                    `<option value="${escapeHtml(d)}" ${state.dashboardDept === d ? "selected" : ""}>${escapeHtml(d)}</option>`,
                )
                .join("")}
            </select>
          </div>
        </div>

        ${
          grouped.length === 0
            ? `<div class="empty-state"><h3>表示できるデータがありません</h3><p>「データソース＆登録」タブからデータを追加してください。</p></div>`
            : `<div class="vbar-wrap">
                <div class="vbar-chart">
                  ${grouped
                    .map((g) => {
                      const heightPct = Math.max(8, Math.round((g.sales / maxSales) * 100))
                      const ach = g.budget > 0 ? Math.round((g.sales / g.budget) * 100) : 0
                      const isAlert = ach < Number(state.analytics.minAchievementPct || 85)
                      return `
                        <div class="vbar-col">
                          <div class="vbar-value">${g.sales.toLocaleString("ja-JP")}万</div>
                          <div class="vbar-stage">
                            <div class="vbar-fill ${isAlert ? "is-alert" : ""}" style="height:${heightPct}%"></div>
                          </div>
                          <div class="vbar-label">${escapeHtml(g.label)}<br />(${ach}%)</div>
                        </div>
                      `
                    })
                    .join("")}
                </div>
              </div>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${state.viewMode === "month" ? "月別" : "部門別"} 予算達成率＆粗利率（CSS横棒グラフ）</h2>
            <p class="card-subtitle">達成率100%以上は緑、しきい値未満の異常値は赤で自動ハイライトします。</p>
          </div>
        </div>

        ${
          grouped.length === 0
            ? `<div class="empty-state"><h3>集計データがありません</h3></div>`
            : `<div class="hbar-chart">
                ${grouped
                  .map((g) => {
                    const ach = g.budget > 0 ? Math.round((g.sales / g.budget) * 1000) / 10 : 0
                    const margin = g.sales > 0 ? Math.round((g.gp / g.sales) * 1000) / 10 : 0
                    const widthPct = Math.min(100, Math.max(4, Math.round(ach)))
                    const fillClass =
                      ach < Number(state.analytics.minAchievementPct || 85)
                        ? "is-alert"
                        : ach >= 100
                          ? "is-good"
                          : ""
                    return `
                      <div class="hbar-row">
                        <div class="hbar-head">
                          <span>${escapeHtml(g.label)}</span>
                          <span>売上 ${formatMan(g.sales)} / 達成率 ${ach}% / 粗利率 ${margin}%</span>
                        </div>
                        <div class="hbar-track">
                          <div class="hbar-fill ${fillClass}" style="width:${widthPct}%"></div>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    panel.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.viewMode = btn.getAttribute("data-view")
        persistState()
        renderDashboardTab()
      })
    })

    document.getElementById("dash-dept-filter").addEventListener("change", (e) => {
      state.dashboardDept = e.target.value
      persistState()
      renderDashboardTab()
    })
  }

  // Tab 2: Data Sources & New Record
  function renderSourcesTab() {
    const panel = document.getElementById("tab-sources")
    const depts = uniqueValues("department")
    const { query, department } = state.sourceFilter
    const q = (query || "").toLowerCase()

    const filtered = state.records.filter((r) => {
      if (department !== "all" && r.department !== department) return false
      if (q) {
        const hay = `${r.month} ${r.department} ${r.region} ${r.note}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">データソース一覧（${filtered.length} / ${state.records.length}件）</h2>
            <p class="card-subtitle">新規レコードの追加・編集を行うと、ダッシュボードと異常値検知へ即座に反映されます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-record">＋ 新規データ登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="src-search" class="form-input" placeholder="月・部門・拠点・メモで検索..." value="${escapeHtml(query)}" />
          <select id="src-dept-filter" class="form-select">
            <option value="all">すべての部門</option>
            ${depts
              .map(
                (d) =>
                  `<option value="${escapeHtml(d)}" ${department === d ? "selected" : ""}>${escapeHtml(d)}</option>`,
              )
              .join("")}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当するレコードがありません</h3><p>「新規データ登録」から売上・予算データを追加してください。</p></div>`
            : `<div class="table-scroll">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>対象月</th>
                      <th>部門</th>
                      <th>拠点</th>
                      <th class="num">売上(万)</th>
                      <th class="num">予算(万)</th>
                      <th class="num">達成率</th>
                      <th class="num">粗利率</th>
                      <th>判定</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered
                      .map((r) => {
                        const m = calcMetrics(r)
                        return `
                          <tr class="${m.isAnomaly ? "row-alert" : ""}">
                            <td>${escapeHtml(r.month)}</td>
                            <td><strong>${escapeHtml(r.department)}</strong></td>
                            <td>${escapeHtml(r.region)}</td>
                            <td class="num">${Number(r.sales).toLocaleString("ja-JP")}</td>
                            <td class="num">${Number(r.budget).toLocaleString("ja-JP")}</td>
                            <td class="num">${m.achievement}%</td>
                            <td class="num">${m.margin}%</td>
                            <td><span class="badge ${m.isAnomaly ? "badge-alert" : "badge-ok"}">${m.isAnomaly ? "異常値" : "正常"}</span></td>
                            <td>
                              <button type="button" class="btn btn-sm" data-rec-edit="${escapeHtml(r.id)}">編集</button>
                              <button type="button" class="btn btn-sm btn-danger" data-rec-del="${escapeHtml(r.id)}">削除</button>
                            </td>
                          </tr>
                        `
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-record").addEventListener("click", () => openRecordModal(null))
    document.getElementById("src-search").addEventListener("input", (e) => {
      state.sourceFilter.query = e.target.value
      renderSourcesTab()
    })
    document.getElementById("src-dept-filter").addEventListener("change", (e) => {
      state.sourceFilter.department = e.target.value
      persistState()
      renderSourcesTab()
    })

    panel.querySelectorAll("[data-rec-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-rec-edit")
        const target = state.records.find((r) => r.id === id)
        if (target) openRecordModal(target)
      })
    })

    panel.querySelectorAll("[data-rec-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-rec-del")
        if (!window.confirm("このレコードを削除しますか？")) return
        state.records = state.records.filter((r) => r.id !== id)
        persistState()
        renderSourcesTab()
        showToast("レコードを削除しました")
      })
    })
  }

  function openRecordModal(rec) {
    editingId = rec ? rec.id : null
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${rec ? "データレコード編集" : "新規データ登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="record-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-month">対象月 (YYYY-MM) *</label>
              <input type="month" id="rm-month" class="form-input" required value="${escapeHtml(rec ? rec.month : "2026-12")}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-region">拠点 *</label>
              <input type="text" id="rm-region" class="form-input" required value="${escapeHtml(rec ? rec.region : "東京本社")}" placeholder="例：東京本社" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="rm-dept">部門名 *</label>
            <input type="text" id="rm-dept" class="form-input" required value="${escapeHtml(rec ? rec.department : "")}" placeholder="例：東日本営業部" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-sales">売上高（万円） *</label>
              <input type="number" id="rm-sales" class="form-input" min="0" required value="${rec ? Number(rec.sales) : 1500}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-budget">予算（万円） *</label>
              <input type="number" id="rm-budget" class="form-input" min="1" required value="${rec ? Number(rec.budget) : 1500}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rm-gp">粗利額（万円） *</label>
              <input type="number" id="rm-gp" class="form-input" min="0" required value="${rec ? Number(rec.grossProfit) : 600}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rm-deals">成約件数</label>
              <input type="number" id="rm-deals" class="form-input" min="0" value="${rec ? Number(rec.deals || 0) : 15}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="rm-note">要因メモ・コメント</label>
            <textarea id="rm-note" class="form-textarea">${escapeHtml(rec ? rec.note : "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${rec ? "更新する" : "登録する"}</button>
          </div>
        </form>
      </div>
    `
    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
      editingId = null
    }
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("record-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editingId || `tb-${Date.now()}`,
        month: document.getElementById("rm-month").value || "2026-12",
        department: document.getElementById("rm-dept").value.trim(),
        region: document.getElementById("rm-region").value.trim() || "本社",
        sales: Math.max(0, Number(document.getElementById("rm-sales").value) || 0),
        budget: Math.max(1, Number(document.getElementById("rm-budget").value) || 1),
        grossProfit: Math.max(0, Number(document.getElementById("rm-gp").value) || 0),
        deals: Math.max(0, Number(document.getElementById("rm-deals").value) || 0),
        note: document.getElementById("rm-note").value.trim(),
      }
      if (!payload.department) return
      if (editingId) {
        state.records = state.records.map((item) => (item.id === editingId ? payload : item))
        showToast("レコードを更新しました")
      } else {
        state.records.unshift(payload)
        showToast("新しいデータを登録しました")
      }
      persistState()
      closeModal()
      renderSourcesTab()
    })
  }

  // Tab 3: Filtered Aggregation & Anomaly Highlight
  function renderAnalyticsTab() {
    const panel = document.getElementById("tab-analytics")
    const regions = uniqueValues("region")
    const targetRecords =
      state.analytics.region === "all"
        ? state.records
        : state.records.filter((r) => r.region === state.analytics.region)

    const enriched = targetRecords.map((r) => ({ ...r, ...calcMetrics(r) }))
    const anomalies = enriched.filter((r) => r.isAnomaly)

    // Region summary
    const regionMap = new Map()
    for (const r of enriched) {
      const prev = regionMap.get(r.region) || {
        region: r.region,
        count: 0,
        sales: 0,
        budget: 0,
        gp: 0,
        deals: 0,
      }
      prev.count += 1
      prev.sales += Number(r.sales) || 0
      prev.budget += Number(r.budget) || 0
      prev.gp += Number(r.grossProfit) || 0
      prev.deals += Number(r.deals) || 0
      regionMap.set(r.region, prev)
    }
    const regionRows = Array.from(regionMap.values()).sort((a, b) => b.sales - a.sales)

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">異常値検知しきい値＆拠点フィルタ</h2>
            <p class="card-subtitle">達成率・粗利率の下限しきい値を調整すると、要注意レコードがリアルタイムで抽出されます。</p>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="an-min-ach">予算達成率 アラート下限（%）</label>
            <input type="number" id="an-min-ach" class="form-input" min="0" max="200" value="${Number(state.analytics.minAchievementPct)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="an-min-margin">粗利率 アラート下限（%）</label>
            <input type="number" id="an-min-margin" class="form-input" min="0" max="100" value="${Number(state.analytics.minMarginPct)}" />
          </div>
        </div>
        <div class="form-group" style="max-width:280px;margin-bottom:0;">
          <label class="form-label" for="an-region">拠点フィルタ</label>
          <select id="an-region" class="form-select">
            <option value="all">すべての拠点</option>
            ${regions
              .map(
                (reg) =>
                  `<option value="${escapeHtml(reg)}" ${state.analytics.region === reg ? "selected" : ""}>${escapeHtml(reg)}</option>`,
              )
              .join("")}
          </select>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">異常値ハイライト（検知 ${anomalies.length}件）</h2>
            <p class="card-subtitle">達成率 ${state.analytics.minAchievementPct}%未満 または 粗利率 ${state.analytics.minMarginPct}%未満のレコードを自動抽出しています。</p>
          </div>
        </div>
        ${
          anomalies.length === 0
            ? `<div class="empty-state"><h3>異常値は検知されませんでした</h3><p>現在のしきい値基準では全レコードが正常範囲内です。</p></div>`
            : `<div class="alert-list">
                ${anomalies
                  .map(
                    (a) => `
                  <div class="alert-card">
                    <div><strong>【要確認】${escapeHtml(a.month)} / ${escapeHtml(a.department)}（${escapeHtml(a.region)}）</strong></div>
                    <div style="margin-top:4px;">
                      売上 ${formatMan(a.sales)}（予算 ${formatMan(a.budget)} / <strong>達成率 ${a.achievement}%</strong>）
                      ・ 粗利 ${formatMan(a.grossProfit)}（<strong>粗利率 ${a.margin}%</strong>）
                    </div>
                    ${a.note ? `<div class="form-hint">要因メモ：${escapeHtml(a.note)}</div>` : ""}
                  </div>
                `,
                  )
                  .join("")}
              </div>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">拠点別 クロス集計テーブル</h2>
            <p class="card-subtitle">拠点ごとの売上・予算・粗利率・成約件数を自動集計しています。</p>
          </div>
        </div>
        ${
          regionRows.length === 0
            ? `<div class="empty-state"><h3>集計対象データがありません</h3></div>`
            : `<div class="table-scroll">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>拠点</th>
                      <th class="num">件数</th>
                      <th class="num">売上合計(万)</th>
                      <th class="num">予算合計(万)</th>
                      <th class="num">達成率</th>
                      <th class="num">粗利率</th>
                      <th class="num">成約件数</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${regionRows
                      .map((row) => {
                        const ach =
                          row.budget > 0 ? Math.round((row.sales / row.budget) * 1000) / 10 : 0
                        const margin =
                          row.sales > 0 ? Math.round((row.gp / row.sales) * 1000) / 10 : 0
                        const isBad =
                          ach < Number(state.analytics.minAchievementPct) ||
                          margin < Number(state.analytics.minMarginPct)
                        return `
                          <tr class="${isBad ? "row-alert" : ""}">
                            <td><strong>${escapeHtml(row.region)}</strong></td>
                            <td class="num">${row.count}</td>
                            <td class="num">${row.sales.toLocaleString("ja-JP")}</td>
                            <td class="num">${row.budget.toLocaleString("ja-JP")}</td>
                            <td class="num">${ach}%</td>
                            <td class="num">${margin}%</td>
                            <td class="num">${row.deals}件</td>
                          </tr>
                        `
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `

    document.getElementById("an-min-ach").addEventListener("change", (e) => {
      state.analytics.minAchievementPct = Math.max(0, Number(e.target.value) || 0)
      persistState()
      renderAnalyticsTab()
    })
    document.getElementById("an-min-margin").addEventListener("change", (e) => {
      state.analytics.minMarginPct = Math.max(0, Number(e.target.value) || 0)
      persistState()
      renderAnalyticsTab()
    })
    document.getElementById("an-region").addEventListener("change", (e) => {
      state.analytics.region = e.target.value
      persistState()
      renderAnalyticsTab()
    })
  }

  // Tab 4: Data Management
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" id="data-save-now">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" id="data-disconnect-folder">連携を解除</button>` : ""}
            `
                : `<span class="form-hint">現在のブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">
            経営KPIデータソース全件（達成率・粗利率・異常値判定付き）をUTF-8（BOM付き）CSVで書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">KPIデータCSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            登録レコードとしきい値設定をまとめてJSONファイルへ保存・復元できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            日本企業向けの部門別・月別サンプルデータ6件を復元するか、全レコードを0件へ初期化します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件を復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>
    `

    const dConnect = document.getElementById("data-connect-folder")
    if (dConnect) dConnect.addEventListener("click", connectFolder)
    const dReconnect = document.getElementById("data-reconnect-folder")
    if (dReconnect) dReconnect.addEventListener("click", reconnectFolder)
    const dDisconnect = document.getElementById("data-disconnect-folder")
    if (dDisconnect) dDisconnect.addEventListener("click", disconnectFolder)
    const dSaveNow = document.getElementById("data-save-now")
    if (dSaveNow) {
      dSaveNow.addEventListener("click", async () => {
        await persistState()
        showToast("PCフォルダへ最新データを保存しました")
      })
    }

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "ID",
        "対象月",
        "部門",
        "拠点",
        "売上高(万円)",
        "予算(万円)",
        "予算達成率(%)",
        "粗利額(万円)",
        "粗利率(%)",
        "成約件数",
        "異常値判定",
        "メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.records.map((r) => {
        const m = calcMetrics(r)
        return [
          r.id,
          r.month,
          r.department,
          r.region,
          r.sales,
          r.budget,
          m.achievement,
          r.grossProfit,
          m.margin,
          r.deals || 0,
          m.isAnomaly ? "異常値" : "正常",
          r.note,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`tableau-daitai-kpi-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `tableau-daitai-backup-${stamp}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!parsed || !Array.isArray(parsed.records)) {
          showToast("有効なバックアップJSONではありません。")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在のデータをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全KPIデータを0件に初期化しますか？この操作は元に戻せません。",
        )
      )
        return
      state.records = []
      persistState()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    if (tabName === "dashboard") renderDashboardTab()
    if (tabName === "sources") renderSourcesTab()
    if (tabName === "analytics") renderAnalyticsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderDashboardTab()
    renderSourcesTab()
    renderAnalyticsTab()
    renderDataTab()
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  renderAll()
  initFolderHandle()
})()
