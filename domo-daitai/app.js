;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_domo_daitai_v1"
  const FS_DB_NAME = "domo-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "domo-daitai-data.json"

  function createSampleBlendedSources() {
    return [
      {
        id: "src-1",
        month: "2026-07",
        channel: "法人営業（CRM）",
        adSpendMan: 45,
        leads: 68,
        dealsWon: 14,
        salesMan: 980,
        cancelledMan: 40,
        owner: "営業部",
      },
      {
        id: "src-2",
        month: "2026-07",
        channel: "検索・SNS広告",
        adSpendMan: 135,
        leads: 240,
        dealsWon: 38,
        salesMan: 620,
        cancelledMan: 25,
        owner: "マーケ部",
      },
      {
        id: "src-3",
        month: "2026-07",
        channel: "既存顧客アップセル",
        adSpendMan: 10,
        leads: 32,
        dealsWon: 19,
        salesMan: 540,
        cancelledMan: 0,
        owner: "CS部",
      },
      {
        id: "src-4",
        month: "2026-08",
        channel: "法人営業（CRM）",
        adSpendMan: 48,
        leads: 62,
        dealsWon: 12,
        salesMan: 870,
        cancelledMan: 65,
        owner: "営業部",
      },
      {
        id: "src-5",
        month: "2026-08",
        channel: "検索・SNS広告",
        adSpendMan: 162,
        leads: 215,
        dealsWon: 31,
        salesMan: 510,
        cancelledMan: 30,
        owner: "マーケ部",
      },
      {
        id: "src-6",
        month: "2026-08",
        channel: "既存顧客アップセル",
        adSpendMan: 12,
        leads: 36,
        dealsWon: 22,
        salesMan: 610,
        cancelledMan: 15,
        owner: "CS部",
      },
      {
        id: "src-7",
        month: "2026-09",
        channel: "法人営業（CRM）",
        adSpendMan: 52,
        leads: 84,
        dealsWon: 18,
        salesMan: 1240,
        cancelledMan: 30,
        owner: "営業部",
      },
      {
        id: "src-8",
        month: "2026-09",
        channel: "検索・SNS広告",
        adSpendMan: 148,
        leads: 292,
        dealsWon: 47,
        salesMan: 790,
        cancelledMan: 20,
        owner: "マーケ部",
      },
      {
        id: "src-9",
        month: "2026-09",
        channel: "既存顧客アップセル",
        adSpendMan: 15,
        leads: 40,
        dealsWon: 25,
        salesMan: 710,
        cancelledMan: 10,
        owner: "CS部",
      },
      {
        id: "src-10",
        month: "2026-10",
        channel: "法人営業（CRM）",
        adSpendMan: 50,
        leads: 79,
        dealsWon: 16,
        salesMan: 1120,
        cancelledMan: 45,
        owner: "営業部",
      },
      {
        id: "src-11",
        month: "2026-10",
        channel: "検索・SNS広告",
        adSpendMan: 175,
        leads: 265,
        dealsWon: 36,
        salesMan: 580,
        cancelledMan: 35,
        owner: "マーケ部",
      },
      {
        id: "src-12",
        month: "2026-10",
        channel: "既存顧客アップセル",
        adSpendMan: 14,
        leads: 38,
        dealsWon: 23,
        salesMan: 660,
        cancelledMan: 0,
        owner: "CS部",
      },
      {
        id: "src-13",
        month: "2026-11",
        channel: "法人営業（CRM）",
        adSpendMan: 55,
        leads: 91,
        dealsWon: 20,
        salesMan: 1380,
        cancelledMan: 20,
        owner: "営業部",
      },
      {
        id: "src-14",
        month: "2026-11",
        channel: "検索・SNS広告",
        adSpendMan: 158,
        leads: 318,
        dealsWon: 52,
        salesMan: 890,
        cancelledMan: 25,
        owner: "マーケ部",
      },
      {
        id: "src-15",
        month: "2026-11",
        channel: "既存顧客アップセル",
        adSpendMan: 15,
        leads: 44,
        dealsWon: 27,
        salesMan: 780,
        cancelledMan: 10,
        owner: "CS部",
      },
    ]
  }

  function createSampleKpiCards() {
    return [
      {
        id: "card-1",
        title: "月間純売上（最新月）",
        dept: "経営",
        source: "CRM＋請求CSV結合",
        metricType: "latest_sales",
        unit: "万円",
        target: 2800,
        direction: "higher",
        note: "キャンセル控除後の確定純売上",
      },
      {
        id: "card-2",
        title: "広告ROAS（全期間平均）",
        dept: "マーケ部",
        source: "広告＋請求CSV結合",
        metricType: "roas",
        unit: "%",
        target: 450,
        direction: "higher",
        note: "純売上 ÷ 広告・販促費合計",
      },
      {
        id: "card-3",
        title: "商談成約率（リード→受注）",
        dept: "営業部",
        source: "CRMコネクター",
        metricType: "win_rate",
        unit: "%",
        target: 18,
        direction: "higher",
        note: "受注件数 ÷ 有効リード総数",
      },
      {
        id: "card-4",
        title: "顧客獲得単価（CPA）",
        dept: "マーケ部",
        source: "広告＋CRM結合",
        metricType: "cpa",
        unit: "万円",
        target: 2.8,
        direction: "lower",
        note: "広告・販促費 ÷ 受注件数（低いほど良）",
      },
      {
        id: "card-5",
        title: "既存アップセル売上比率",
        dept: "CS部",
        source: "請求＋CS台帳",
        metricType: "upsell_share",
        unit: "%",
        target: 28,
        direction: "higher",
        note: "既存顧客アップセルが占める割合",
      },
      {
        id: "card-6",
        title: "キャンセル・解約控除率",
        dept: "経営",
        source: "請求CSV",
        metricType: "cancel_rate",
        unit: "%",
        target: 3.5,
        direction: "lower",
        note: "総売上に対するキャンセル控除率（低いほど良）",
      },
    ]
  }

  function createSampleAlertRules() {
    return [
      {
        id: "al-1",
        name: "広告ROAS下限アラート",
        metricType: "roas",
        operator: "lt",
        threshold: 450,
        enabled: true,
        channel: "マーケ責任者",
      },
      {
        id: "al-2",
        name: "CPA上限超過アラート",
        metricType: "cpa",
        operator: "gt",
        threshold: 2.8,
        enabled: true,
        channel: "広告運用担当",
      },
      {
        id: "al-3",
        name: "最新月売上目標チェック",
        metricType: "latest_sales",
        operator: "lt",
        threshold: 2800,
        enabled: true,
        channel: "経営定例",
      },
      {
        id: "al-4",
        name: "キャンセル控除率警戒",
        metricType: "cancel_rate",
        operator: "gt",
        threshold: 3.5,
        enabled: true,
        channel: "CS・経理",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "cards",
      filterDept: "all",
      filterMonth: "all",
      etlRules: {
        deductCancelled: true,
        includeTax: false,
        excludeLowLeadRows: false,
        minLeadsFilter: 40,
      },
      etlLastRunAt: "初期データ結合済み",
      records: createSampleBlendedSources(),
      cards: createSampleKpiCards(),
      alerts: createSampleAlertRules(),
    }
  }

  let state = loadLocalState()
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = ""
  let toastTimer = null
  const fsSupported =
    typeof window !== "undefined" && typeof window.showDirectoryPicker === "function"

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const def = createDefaultState()
      return {
        ...def,
        ...parsed,
        etlRules: { ...def.etlRules, ...(parsed.etlRules || {}) },
        records: Array.isArray(parsed.records) ? parsed.records : def.records,
        cards: Array.isArray(parsed.cards) ? parsed.cards : def.cards,
        alerts: Array.isArray(parsed.alerts) ? parsed.alerts : def.alerts,
      }
    } catch {
      return createDefaultState()
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      const now = new Date()
      lastSavedAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
    } catch {
      showToast("保存容量上限に達しました。JSONバックアップをお使いください。")
    }
    if (folderConnected && dirHandle) {
      writeStateToFolder().catch(() => {})
    }
    renderStorageBar()
  }

  function openFsDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return reject(new Error("no idb"))
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(FS_STORE_NAME)) {
          req.result.createObjectStore(FS_STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToDb(handle) {
    const db = await openFsDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadHandleFromDb() {
    const db = await openFsDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function deleteHandleFromDb() {
    const db = await openFsDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fh = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const w = await fh.createWritable()
    await w.write(JSON.stringify(state, null, 2))
    await w.close()
  }

  async function restoreFolderHandle() {
    if (!fsSupported) return
    try {
      const stored = await loadHandleFromDb()
      if (!stored) return
      dirHandle = stored
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      folderConnected = perm === "granted"
      folderNeedsReconnect = !folderConnected
      renderStorageBar()
    } catch {
      // ignore
    }
  }

  async function connectFolder() {
    if (!fsSupported) {
      showToast("PCフォルダ自動保存はPC版Chrome／Edgeに対応しています。")
      return
    }
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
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
    showToast("PCフォルダ連携を解除しました")
    renderStorageBar()
  }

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

  function getProcessedRecords() {
    const taxMul = state.etlRules.includeTax ? 1.1 : 1
    return state.records
      .filter((r) => {
        if (state.filterMonth !== "all" && r.month !== state.filterMonth) return false
        if (
          state.etlRules.excludeLowLeadRows &&
          (Number(r.leads) || 0) < Number(state.etlRules.minLeadsFilter || 0)
        ) {
          return false
        }
        return true
      })
      .map((r) => {
        const gross = (Number(r.salesMan) || 0) * taxMul
        const cancel = (Number(r.cancelledMan) || 0) * taxMul
        const netSales = state.etlRules.deductCancelled ? Math.max(0, gross - cancel) : gross
        const spend = Number(r.adSpendMan) || 0
        const roas = spend > 0 ? Math.round((netSales / spend) * 1000) / 10 : 0
        const winRate =
          (Number(r.leads) || 0) > 0
            ? Math.round(((Number(r.dealsWon) || 0) / Number(r.leads)) * 1000) / 10
            : 0
        return {
          ...r,
          grossSales: Math.round(gross),
          netSales: Math.round(netSales),
          roas,
          winRate,
        }
      })
  }

  function computeMetrics() {
    const rows = getProcessedRecords()
    const months = Array.from(new Set(rows.map((r) => r.month))).sort()
    const latestMonth = months[months.length - 1] || "-"
    const latestRows = rows.filter((r) => r.month === latestMonth)

    const totalNetSales = rows.reduce((s, r) => s + r.netSales, 0)
    const totalGrossSales = rows.reduce((s, r) => s + r.grossSales, 0)
    const totalCancel = rows.reduce((s, r) => s + (Number(r.cancelledMan) || 0), 0)
    const totalSpend = rows.reduce((s, r) => s + (Number(r.adSpendMan) || 0), 0)
    const totalLeads = rows.reduce((s, r) => s + (Number(r.leads) || 0), 0)
    const totalDeals = rows.reduce((s, r) => s + (Number(r.dealsWon) || 0), 0)
    const upsellSales = rows
      .filter((r) => String(r.channel).includes("アップセル") || r.owner === "CS部")
      .reduce((s, r) => s + r.netSales, 0)

    const latestSales = latestRows.reduce((s, r) => s + r.netSales, 0)
    const roas = totalSpend > 0 ? Math.round((totalNetSales / totalSpend) * 1000) / 10 : 0
    const winRate = totalLeads > 0 ? Math.round((totalDeals / totalLeads) * 1000) / 10 : 0
    const cpa = totalDeals > 0 ? Math.round((totalSpend / totalDeals) * 100) / 100 : 0
    const upsellShare =
      totalNetSales > 0 ? Math.round((upsellSales / totalNetSales) * 1000) / 10 : 0
    const cancelRate =
      totalGrossSales > 0 ? Math.round((totalCancel / totalGrossSales) * 1000) / 10 : 0

    return {
      rows,
      months,
      latestMonth,
      totalNetSales,
      totalSpend,
      totalLeads,
      totalDeals,
      values: {
        latest_sales: latestSales,
        roas,
        win_rate: winRate,
        cpa,
        upsell_share: upsellShare,
        cancel_rate: cancelRate,
      },
    }
  }

  function evaluateCard(card, metrics) {
    const val = Number(metrics.values[card.metricType] ?? 0)
    const target = Number(card.target) || 1
    let isGood = false
    let progress = 0
    if (card.direction === "lower") {
      isGood = val <= target
      progress = val > 0 ? Math.min(100, Math.round((target / val) * 100)) : 100
    } else {
      isGood = val >= target
      progress = Math.min(100, Math.round((val / target) * 100))
    }
    return { val, isGood, progress }
  }

  function evaluateAlert(rule, metrics) {
    const val = Number(metrics.values[rule.metricType] ?? 0)
    const triggered =
      rule.enabled && (rule.operator === "lt" ? val < rule.threshold : val > rule.threshold)
    return { val, triggered }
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
    let text = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      text = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      text = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) text += `（最終保存 ${lastSavedAt}）`

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${text}</span>
        </div>
        <div class="btn-row">
          ${
            fsSupported
              ? folderConnected
                ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
                : folderNeedsReconnect
                  ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">再接続</button>
                     <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
              : `<span style="font-size:0.77rem;">※PCフォルダ自動保存はChrome／Edge対応</span>`
          }
        </div>
      </div>
    `
    const c = document.getElementById("btn-connect-folder")
    if (c) c.addEventListener("click", connectFolder)
    const r = document.getElementById("btn-reconnect-folder")
    if (r) r.addEventListener("click", reconnectFolder)
    const d = document.getElementById("btn-disconnect-folder")
    if (d) d.addEventListener("click", disconnectFolder)
  }

  // Tab 1: KPI Cards
  function renderCardsTab() {
    const panel = document.getElementById("tab-cards")
    const metrics = computeMetrics()
    const allMonths = Array.from(new Set(state.records.map((r) => r.month))).sort()
    const depts = Array.from(new Set(state.cards.map((c) => c.dept)))
    const visibleCards =
      state.filterDept === "all"
        ? state.cards
        : state.cards.filter((c) => c.dept === state.filterDept)

    const triggeredCount = state.alerts.filter((a) => evaluateAlert(a, metrics).triggered).length

    panel.innerHTML = `
      <div class="kpi-strip">
        <div class="strip-box">
          <div class="strip-label">結合済み累計純売上</div>
          <div class="strip-val primary">${metrics.totalNetSales.toLocaleString("ja-JP")}万円</div>
          <div class="strip-sub">対象レコード ${metrics.rows.length}件（最新 ${escapeHtml(metrics.latestMonth)}）</div>
        </div>
        <div class="strip-box">
          <div class="strip-label">広告・販促費合計</div>
          <div class="strip-val">${metrics.totalSpend.toLocaleString("ja-JP")}万円</div>
          <div class="strip-sub">全体ROAS ${metrics.values.roas}%</div>
        </div>
        <div class="strip-box">
          <div class="strip-label">累計受注件数</div>
          <div class="strip-val success">${metrics.totalDeals.toLocaleString("ja-JP")}件</div>
          <div class="strip-sub">総リード ${metrics.totalLeads}件（成約率 ${metrics.values.win_rate}%）</div>
        </div>
        <div class="strip-box">
          <div class="strip-label">発火中アラート</div>
          <div class="strip-val ${triggeredCount > 0 ? "danger" : "success"}">${triggeredCount}件</div>
          <div class="strip-sub">監視ルール ${state.alerts.filter((a) => a.enabled).length}件稼働</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">KPIカードボード（複数データソース統合ビュー）</h2>
            <p class="card-subtitle">CRM・広告・請求CSVを結合した指標をカード単位で一望。目標値の変更もすぐ反映されます</p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-goto-etl">簡易ETLルールを変更 →</button>
        </div>
        <div class="filter-bar">
          <select class="form-select" id="sel-card-dept" aria-label="部門フィルタ">
            <option value="all">すべての部門カード</option>
            ${depts.map((d) => `<option value="${escapeHtml(d)}" ${state.filterDept === d ? "selected" : ""}>${escapeHtml(d)}</option>`).join("")}
          </select>
          <select class="form-select" id="sel-card-month" aria-label="期間フィルタ">
            <option value="all">全期間（結合データ）</option>
            ${allMonths.map((m) => `<option value="${escapeHtml(m)}" ${state.filterMonth === m ? "selected" : ""}>${escapeHtml(m)} のみ</option>`).join("")}
          </select>
          <span class="badge badge-info">ETL設定：${state.etlRules.deductCancelled ? "キャンセル控除ON" : "グロス売上"} / ${state.etlRules.includeTax ? "税込" : "税抜"}</span>
        </div>

        <div class="domo-card-grid">
          ${visibleCards
            .map((card) => {
              const ev = evaluateCard(card, metrics)
              return `
                <div class="domo-card ${ev.isGood ? "is-good" : "is-alert"}">
                  <div class="domo-card-top">
                    <div>
                      <span class="badge badge-info">${escapeHtml(card.dept)}</span>
                      <h3 class="domo-card-title" style="margin-top:6px;">${escapeHtml(card.title)}</h3>
                    </div>
                    <span class="badge ${ev.isGood ? "badge-ok" : "badge-alert"}">${ev.isGood ? "目標達成" : "要対策"}</span>
                  </div>
                  <div class="domo-card-metric">${ev.val.toLocaleString("ja-JP")}<span style="font-size:0.86rem;font-weight:700;margin-left:3px;">${escapeHtml(card.unit)}</span></div>
                  <div class="prog-track">
                    <div class="prog-fill ${ev.isGood ? "is-good" : "is-alert"}" style="width:${ev.progress}%"></div>
                  </div>
                  <div class="domo-card-meta">
                    <span>目標：${card.target}${escapeHtml(card.unit)}${card.direction === "lower" ? "以下" : "以上"}</span>
                    <span>ソース：${escapeHtml(card.source)}</span>
                  </div>
                  <div style="font-size:0.77rem;color:var(--text-muted);">${escapeHtml(card.note)}</div>
                  <div class="btn-row">
                    <button type="button" class="btn btn-sm" data-edit-target="${escapeHtml(card.id)}">目標値を変更</button>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
      </div>
    `

    document.getElementById("sel-card-dept").addEventListener("change", (e) => {
      state.filterDept = e.target.value
      saveState()
      renderCardsTab()
    })
    document.getElementById("sel-card-month").addEventListener("change", (e) => {
      state.filterMonth = e.target.value
      saveState()
      renderCardsTab()
    })
    document.getElementById("btn-goto-etl").addEventListener("click", () => switchTab("etl"))

    panel.querySelectorAll("button[data-edit-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = state.cards.find((c) => c.id === btn.dataset.editTarget)
        if (!card) return
        const next = window.prompt(
          `「${card.title}」の新しい目標値（単位：${card.unit}）を入力してください`,
          String(card.target),
        )
        if (next === null) return
        const num = Number(next)
        if (isNaN(num) || num <= 0) {
          showToast("0より大きい数値を入力してください")
          return
        }
        card.target = num
        saveState()
        renderCardsTab()
        showToast(`「${card.title}」の目標値を ${num}${card.unit} に更新しました`)
      })
    })
  }

  // Tab 2: Simple ETL & Data Blending
  function renderEtlTab() {
    const panel = document.getElementById("tab-etl")
    const metrics = computeMetrics()

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">簡易ETLパイプライン（複数ソース結合＆変換ルール）</h2>
            <p class="card-subtitle">CRM・広告・請求CSVを「月×チャネル」で結合し、計算ルールを切り替えると全KPIカードへ即反映されます</p>
          </div>
          <span class="badge badge-ok">最終結合：${escapeHtml(state.etlLastRunAt)}</span>
        </div>

        <div class="etl-flow">
          <div class="etl-step">
            <div class="etl-step-num">STEP 1｜入力データソース</div>
            <div class="etl-step-title">3ソース統合テーブル</div>
            <div style="font-size:0.8rem;color:var(--text-muted);">
              ・営業CRM案件（リード／受注数）<br />
              ・Web広告レポート（広告費）<br />
              ・請求・解約CSV（売上／キャンセル額）<br />
              <strong>現在 ${state.records.length} 行</strong>
            </div>
          </div>
          <div class="etl-step">
            <div class="etl-step-num">STEP 2｜変換・クレンジング</div>
            <div class="etl-step-title">加工ルール設定</div>
            <label class="check-row">
              <input type="checkbox" id="etl-deduct" ${state.etlRules.deductCancelled ? "checked" : ""} />
              キャンセル・解約額を売上から控除する
            </label>
            <label class="check-row">
              <input type="checkbox" id="etl-tax" ${state.etlRules.includeTax ? "checked" : ""} />
              売上を税込換算（×1.1）で集計する
            </label>
            <label class="check-row">
              <input type="checkbox" id="etl-minleads" ${state.etlRules.excludeLowLeadRows ? "checked" : ""} />
              リード40件未満のテスト行を除外する
            </label>
          </div>
          <div class="etl-step">
            <div class="etl-step-num">STEP 3｜出力データセット</div>
            <div class="etl-step-title">KPIカードへ反映</div>
            <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px;">
              出力行数：<strong>${metrics.rows.length} 行</strong><br />
              純売上合計：<strong>${metrics.totalNetSales.toLocaleString("ja-JP")}万円</strong><br />
              全体ROAS：<strong>${metrics.values.roas}%</strong>
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="btn-run-etl">ETL再実行＆保存</button>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">結合ソース行の手動追加</h2>
              <p class="card-subtitle">新しい月のCRM・広告・請求実績を追加して結合結果を確認できます</p>
            </div>
          </div>
          <form id="etl-add-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="e-month">対象月</label>
                <input type="month" id="e-month" class="form-input" value="2026-12" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="e-channel">チャネル／ソース名</label>
                <input type="text" id="e-channel" class="form-input" value="検索・SNS広告" required />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="e-owner">担当部門</label>
                <select id="e-owner" class="form-select">
                  <option value="営業部">営業部</option>
                  <option value="マーケ部" selected>マーケ部</option>
                  <option value="CS部">CS部</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="e-spend">広告・販促費（万円）</label>
                <input type="number" id="e-spend" class="form-input" value="150" min="0" required />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="e-leads">獲得リード数</label>
                <input type="number" id="e-leads" class="form-input" value="310" min="0" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="e-deals">受注件数</label>
                <input type="number" id="e-deals" class="form-input" value="54" min="0" required />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="e-sales">グロス売上（万円）</label>
                <input type="number" id="e-sales" class="form-input" value="920" min="0" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="e-cancel">キャンセル額（万円）</label>
                <input type="number" id="e-cancel" class="form-input" value="20" min="0" required />
              </div>
            </div>
            <button type="submit" class="btn btn-primary">ソース行を追加して結合</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSVファイル取込（一括マージ）</h2>
              <p class="card-subtitle">列順：月,チャネル,部門,広告費,リード,受注,売上,キャンセル</p>
            </div>
          </div>
          <p style="font-size:0.82rem;color:var(--text-muted);margin-top:0;">
            複数システムから書き出したCSVをブラウザ内で結合できます。クレジット課金を気にせず何度でも試算可能です。
          </p>
          <div class="btn-row">
            <label class="btn btn-primary" style="cursor:pointer;">
              CSVファイルを取り込む
              <input type="file" id="inp-etl-csv" accept=".csv,text/csv" style="display:none;" />
            </label>
            <button type="button" class="btn" id="btn-dl-etl-csv">結合済みテーブルをCSV出力</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">結合済み出力プレビュー（${metrics.rows.length}件）</h2>
            <p class="card-subtitle">変換ルール適用後の純売上・ROAS・成約率をリアルタイム表示</p>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>月</th>
                <th>チャネル</th>
                <th>部門</th>
                <th class="num">広告費</th>
                <th class="num">リード</th>
                <th class="num">受注</th>
                <th class="num">成約率</th>
                <th class="num">純売上</th>
                <th class="num">ROAS</th>
                <th>削除</th>
              </tr>
            </thead>
            <tbody>
              ${metrics.rows
                .map(
                  (r) => `
                  <tr class="${r.roas > 0 && r.roas < 400 ? "row-alert" : ""}">
                    <td>${escapeHtml(r.month)}</td>
                    <td>${escapeHtml(r.channel)}</td>
                    <td>${escapeHtml(r.owner)}</td>
                    <td class="num">${Number(r.adSpendMan)}万</td>
                    <td class="num">${Number(r.leads)}</td>
                    <td class="num">${Number(r.dealsWon)}</td>
                    <td class="num">${r.winRate}%</td>
                    <td class="num"><strong>${r.netSales.toLocaleString("ja-JP")}万</strong></td>
                    <td class="num">${r.roas}%</td>
                    <td><button type="button" class="btn btn-sm btn-danger" data-del-src="${escapeHtml(r.id)}">削除</button></td>
                  </tr>
                `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `

    function updateEtlRules(showMsg) {
      state.etlRules.deductCancelled = document.getElementById("etl-deduct").checked
      state.etlRules.includeTax = document.getElementById("etl-tax").checked
      state.etlRules.excludeLowLeadRows = document.getElementById("etl-minleads").checked
      const now = new Date()
      state.etlLastRunAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
      saveState()
      renderEtlTab()
      if (showMsg) showToast("ETLパイプラインを再実行し、全KPIカードを更新しました")
    }

    document.getElementById("etl-deduct").addEventListener("change", () => updateEtlRules(false))
    document.getElementById("etl-tax").addEventListener("change", () => updateEtlRules(false))
    document.getElementById("etl-minleads").addEventListener("change", () => updateEtlRules(false))
    document.getElementById("btn-run-etl").addEventListener("click", () => updateEtlRules(true))

    document.getElementById("etl-add-form").addEventListener("submit", (e) => {
      e.preventDefault()
      state.records.push({
        id: `src-${Date.now()}`,
        month: document.getElementById("e-month").value.trim(),
        channel: document.getElementById("e-channel").value.trim(),
        owner: document.getElementById("e-owner").value,
        adSpendMan: Number(document.getElementById("e-spend").value) || 0,
        leads: Number(document.getElementById("e-leads").value) || 0,
        dealsWon: Number(document.getElementById("e-deals").value) || 0,
        salesMan: Number(document.getElementById("e-sales").value) || 0,
        cancelledMan: Number(document.getElementById("e-cancel").value) || 0,
      })
      updateEtlRules(true)
    })

    document.getElementById("inp-etl-csv").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const lines = String(reader.result || "")
          .replace(/^\uFEFF/, "")
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
        let added = 0
        for (const line of lines) {
          const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""))
          if (cols.length < 7) continue
          if (/month|月/i.test(cols[0]) && isNaN(Number(cols[3]))) continue
          state.records.push({
            id: `src-csv-${Date.now()}-${added}`,
            month: cols[0],
            channel: cols[1] || "外部CSV",
            owner: cols[2] || "営業部",
            adSpendMan: Number(cols[3]) || 0,
            leads: Number(cols[4]) || 0,
            dealsWon: Number(cols[5]) || 0,
            salesMan: Number(cols[6]) || 0,
            cancelledMan: Number(cols[7]) || 0,
          })
          added++
        }
        if (added > 0) {
          saveState()
          renderEtlTab()
          showToast(`${added}件のCSVレコードを結合テーブルへ追加しました`)
        } else {
          showToast("取り込める行がありませんでした（7列以上必要です）")
        }
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    document.getElementById("btn-dl-etl-csv").addEventListener("click", () => {
      const header = [
        "月",
        "チャネル",
        "部門",
        "広告費(万円)",
        "リード",
        "受注",
        "成約率(%)",
        "純売上(万円)",
        "ROAS(%)",
      ]
      const rows = metrics.rows.map((r) => [
        r.month,
        r.channel,
        r.owner,
        r.adSpendMan,
        r.leads,
        r.dealsWon,
        r.winRate,
        r.netSales,
        r.roas,
      ])
      const csv =
        "\uFEFF" +
        [header, ...rows]
          .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile("domo-blended-dataset.csv", csv, "text/csv;charset=utf-8")
      showToast("結合済みデータセットをExcel対応CSVで書き出しました")
    })

    panel.querySelectorAll("button[data-del-src]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.records = state.records.filter((r) => r.id !== btn.dataset.delSrc)
        saveState()
        renderEtlTab()
        showToast("データ行を削除しました")
      })
    })
  }

  // Tab 3: Alerts & Scheduled Summary Generator
  function renderAlertsTab() {
    const panel = document.getElementById("tab-alerts")
    const metrics = computeMetrics()

    const triggeredList = state.alerts
      .map((rule) => ({ rule, ...evaluateAlert(rule, metrics) }))
      .filter((x) => x.triggered)

    const summaryLines = [
      `【定例KPIサマリー（最新月：${metrics.latestMonth}）】`,
      `■ 累計純売上：${metrics.totalNetSales.toLocaleString("ja-JP")}万円（最新月：${metrics.values.latest_sales.toLocaleString("ja-JP")}万円）`,
      `■ 広告・販促費合計：${metrics.totalSpend.toLocaleString("ja-JP")}万円／全体ROAS：${metrics.values.roas}%`,
      `■ リード→受注：${metrics.totalLeads}件 → ${metrics.totalDeals}件（成約率 ${metrics.values.win_rate}%／CPA ${metrics.values.cpa}万円）`,
      `■ 既存アップセル比率：${metrics.values.upsell_share}%／キャンセル控除率：${metrics.values.cancel_rate}%`,
      "",
      triggeredList.length > 0
        ? `【要確認アラート（${triggeredList.length}件）】\n` +
          triggeredList
            .map(
              (t) =>
                `・${t.rule.name}：現在値 ${t.val}（基準 ${t.rule.operator === "lt" ? "未満" : "超過"} ${t.rule.threshold}）／担当：${t.rule.channel}`,
            )
            .join("\n")
        : "【アラート】現在、しきい値割れのアラートはありません。",
    ].join("\n")

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">しきい値アラートルール管理</h2>
              <p class="card-subtitle">各KPIの警告ラインを設定し、ON／OFFを切り替えられます</p>
            </div>
          </div>
          ${state.alerts
            .map((rule) => {
              const ev = evaluateAlert(rule, metrics)
              return `
                <div class="alert-item ${ev.triggered ? "is-triggered" : rule.enabled ? "is-ok" : ""}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong>${escapeHtml(rule.name)}</strong>
                    <span class="badge ${!rule.enabled ? "badge-muted" : ev.triggered ? "badge-alert" : "badge-ok"}">
                      ${!rule.enabled ? "停止中" : ev.triggered ? "アラート発火中" : "正常範囲"}
                    </span>
                  </div>
                  <div style="font-size:0.81rem;color:var(--text-muted);margin:6px 0;">
                    現在値：<strong>${ev.val}</strong> ／ 条件：${rule.operator === "lt" ? "しきい値未満で警告" : "しきい値超過で警告"}（基準：<strong>${rule.threshold}</strong>）／ 通知先：${escapeHtml(rule.channel)}
                  </div>
                  <div class="btn-row">
                    <button type="button" class="btn btn-sm" data-toggle-al="${escapeHtml(rule.id)}">${rule.enabled ? "一時停止" : "有効化"}</button>
                    <button type="button" class="btn btn-sm" data-edit-al="${escapeHtml(rule.id)}">しきい値変更</button>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Slack／Chatwork・朝礼用 定例レポート生成</h2>
              <p class="card-subtitle">最新の結合KPIとアラート状況を1クリックでコピーして社内共有できます</p>
            </div>
          </div>
          <div class="form-group">
            <textarea id="summary-text" class="form-textarea" readonly>${escapeHtml(summaryLines)}</textarea>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-copy-summary">定例レポート文をコピー</button>
            <button type="button" class="btn" id="btn-dl-summary">テキストファイル保存</button>
          </div>
        </div>
      </div>
    `

    panel.querySelectorAll("button[data-toggle-al]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rule = state.alerts.find((a) => a.id === btn.dataset.toggleAl)
        if (!rule) return
        rule.enabled = !rule.enabled
        saveState()
        renderAlertsTab()
        showToast(`「${rule.name}」を${rule.enabled ? "有効" : "停止"}にしました`)
      })
    })
    panel.querySelectorAll("button[data-edit-al]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rule = state.alerts.find((a) => a.id === btn.dataset.editAl)
        if (!rule) return
        const next = window.prompt(
          `「${rule.name}」の新しいしきい値を入力してください`,
          String(rule.threshold),
        )
        if (next === null) return
        const num = Number(next)
        if (isNaN(num)) return
        rule.threshold = num
        saveState()
        renderAlertsTab()
        showToast(`しきい値を ${num} に更新しました`)
      })
    })
    document.getElementById("btn-copy-summary").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summaryLines)
        showToast("定例レポート文をクリップボードへコピーしました")
      } catch {
        const ta = document.getElementById("summary-text")
        ta.select()
        document.execCommand("copy")
        showToast("定例レポート文をコピーしました")
      }
    })
    document.getElementById("btn-dl-summary").addEventListener("click", () => {
      downloadFile("domo-kpi-summary.txt", summaryLines, "text/plain;charset=utf-8")
      showToast("定例レポートをテキスト保存しました")
    })
  }

  // Tab 4: Data Management
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">PCフォルダ自動保存（Chrome／Edge対応）</h2>
              <p class="card-subtitle">ブラウザ履歴削除による消失を防ぎ、毎回ローカルフォルダへ自動バックアップ</p>
            </div>
          </div>
          <p style="font-size:0.83rem;color:var(--text-muted);margin-top:0;">
            現在の状態：<strong>${folderConnected && dirHandle ? `接続中（${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}）` : "ブラウザ内保存（localStorage）のみ"}</strong>
          </p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-data-connect">PCフォルダ自動保存を設定</button>
            ${folderConnected ? `<button type="button" class="btn" id="btn-data-disconnect">連携解除</button>` : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSV出力・JSONバックアップ＆復元</h2>
              <p class="card-subtitle">KPIカード定義・ETLルール・ソース行を丸ごと保存／復元できます</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:10px;">
            <button type="button" class="btn btn-primary" id="btn-export-csv">全データをExcel対応CSV出力</button>
            <button type="button" class="btn" id="btn-export-json">JSONバックアップ保存</button>
          </div>
          <div class="btn-row">
            <label class="btn" style="cursor:pointer;">
              JSONバックアップから復元
              <input type="file" id="inp-json-restore" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">サンプル再投入・全データ初期化</h2>
            <p class="card-subtitle">現在のソース行数：${state.records.length}件 ／ KPIカード：${state.cards.length}枚</p>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-warning" id="btn-reload-sample">サンプルデータを初期状態へ戻す</button>
          <button type="button" class="btn btn-danger" id="btn-clear-all">ソース行を全消去（確認あり）</button>
        </div>
      </div>
    `

    document.getElementById("btn-data-connect").addEventListener("click", connectFolder)
    const disc = document.getElementById("btn-data-disconnect")
    if (disc) disc.addEventListener("click", disconnectFolder)

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const m = computeMetrics()
      const header = [
        "月",
        "チャネル",
        "部門",
        "広告費(万円)",
        "リード",
        "受注",
        "成約率(%)",
        "グロス売上(万円)",
        "キャンセル(万円)",
        "純売上(万円)",
        "ROAS(%)",
      ]
      const rows = m.rows.map((r) => [
        r.month,
        r.channel,
        r.owner,
        r.adSpendMan,
        r.leads,
        r.dealsWon,
        r.winRate,
        r.grossSales,
        r.cancelledMan,
        r.netSales,
        r.roas,
      ])
      const csv =
        "\uFEFF" +
        [header, ...rows]
          .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile("domo-daitai-export.csv", csv, "text/csv;charset=utf-8")
      showToast("Excel対応CSVを出力しました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(SAVE_FILENAME, JSON.stringify(state, null, 2), "application/json")
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("inp-json-restore").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"))
          if (!Array.isArray(parsed.records)) throw new Error("invalid")
          state = { ...createDefaultState(), ...parsed }
          saveState()
          renderActiveTab()
          showToast(`JSONから${state.records.length}件のデータを復元しました`)
        } catch {
          showToast("JSON形式が正しくありません。")
        }
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    document.getElementById("btn-reload-sample").addEventListener("click", () => {
      if (!window.confirm("サンプルデータと初期KPIカードへ戻しますか？")) return
      state = createDefaultState()
      state.activeTab = "data"
      saveState()
      renderActiveTab()
      showToast("サンプルデータを初期状態へ戻しました")
    })

    document.getElementById("btn-clear-all").addEventListener("click", () => {
      if (!window.confirm("結合ソース行をすべて消去します。よろしいですか？")) return
      state.records = []
      saveState()
      renderActiveTab()
      showToast("ソース行をすべて消去しました")
    })
  }

  function switchTab(tab) {
    state.activeTab = tab
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab)
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.id !== `tab-${tab}`)
    })
    renderActiveTab()
  }

  function renderActiveTab() {
    if (state.activeTab === "cards") renderCardsTab()
    else if (state.activeTab === "etl") renderEtlTab()
    else if (state.activeTab === "alerts") renderAlertsTab()
    else if (state.activeTab === "data") renderDataTab()
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.dataset.tab)
  })

  renderStorageBar()
  switchTab(state.activeTab || "cards")
  restoreFolderHandle()
})()
