;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_motionboard_daitai_v1"
  const FS_DB_NAME = "motionboard-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "motionboard-daitai-data.json"

  function createSampleRecords() {
    return [
      {
        id: "mb-1",
        month: "2026-07",
        branch: "名古屋本社",
        category: "特注加工品",
        budgetMan: 620,
        actualMan: 648,
        costMan: 410,
        defectPct: 1.2,
        memo: "大型ライン案件が前倒し検収",
      },
      {
        id: "mb-2",
        month: "2026-07",
        branch: "名古屋本社",
        category: "保守・メンテ",
        budgetMan: 260,
        actualMan: 274,
        costMan: 132,
        defectPct: 0.4,
        memo: "定期点検契約の更新率98%",
      },
      {
        id: "mb-3",
        month: "2026-07",
        branch: "東京営業所",
        category: "標準ユニット",
        budgetMan: 540,
        actualMan: 492,
        costMan: 342,
        defectPct: 2.6,
        memo: "部材納期遅延で2件が翌月計上へ",
      },
      {
        id: "mb-4",
        month: "2026-07",
        branch: "大阪営業所",
        category: "特注加工品",
        budgetMan: 410,
        actualMan: 430,
        costMan: 286,
        defectPct: 1.5,
        memo: "食品工場向けリピート増",
      },
      {
        id: "mb-5",
        month: "2026-08",
        branch: "名古屋本社",
        category: "特注加工品",
        budgetMan: 600,
        actualMan: 582,
        costMan: 382,
        defectPct: 1.8,
        memo: "お盆稼働日減の影響",
      },
      {
        id: "mb-6",
        month: "2026-08",
        branch: "名古屋本社",
        category: "標準ユニット",
        budgetMan: 320,
        actualMan: 336,
        costMan: 218,
        defectPct: 0.9,
        memo: "代理店向け出荷が堅調",
      },
      {
        id: "mb-7",
        month: "2026-08",
        branch: "東京営業所",
        category: "特注加工品",
        budgetMan: 480,
        actualMan: 412,
        costMan: 298,
        defectPct: 3.4,
        memo: "仕様変更による再加工が発生・要改善",
      },
      {
        id: "mb-8",
        month: "2026-08",
        branch: "大阪営業所",
        category: "保守・メンテ",
        budgetMan: 230,
        actualMan: 245,
        costMan: 118,
        defectPct: 0.5,
        memo: "スポット修理対応が好調",
      },
      {
        id: "mb-9",
        month: "2026-09",
        branch: "名古屋本社",
        category: "特注加工品",
        budgetMan: 680,
        actualMan: 725,
        costMan: 454,
        defectPct: 1.1,
        memo: "半期締めで大型納品完了",
      },
      {
        id: "mb-10",
        month: "2026-09",
        branch: "東京営業所",
        category: "標準ユニット",
        budgetMan: 560,
        actualMan: 598,
        costMan: 385,
        defectPct: 1.4,
        memo: "7月遅延分を取り戻し達成",
      },
      {
        id: "mb-11",
        month: "2026-09",
        branch: "大阪営業所",
        category: "標準ユニット",
        budgetMan: 390,
        actualMan: 340,
        costMan: 248,
        defectPct: 2.9,
        memo: "競合値下げで粗利低下・見積見直し中",
      },
      {
        id: "mb-12",
        month: "2026-09",
        branch: "福岡拠点",
        category: "保守・メンテ",
        budgetMan: 190,
        actualMan: 204,
        costMan: 98,
        defectPct: 0.6,
        memo: "九州エリアの新規保守3社獲得",
      },
      {
        id: "mb-13",
        month: "2026-10",
        branch: "名古屋本社",
        category: "標準ユニット",
        budgetMan: 350,
        actualMan: 368,
        costMan: 232,
        defectPct: 0.8,
        memo: "在庫回転が改善",
      },
      {
        id: "mb-14",
        month: "2026-10",
        branch: "東京営業所",
        category: "保守・メンテ",
        budgetMan: 280,
        actualMan: 296,
        costMan: 142,
        defectPct: 0.5,
        memo: "年間保守パック切替が進展",
      },
      {
        id: "mb-15",
        month: "2026-10",
        branch: "大阪営業所",
        category: "特注加工品",
        budgetMan: 450,
        actualMan: 462,
        costMan: 296,
        defectPct: 1.3,
        memo: "新規医療系工場の初受注",
      },
      {
        id: "mb-16",
        month: "2026-10",
        branch: "福岡拠点",
        category: "特注加工品",
        budgetMan: 260,
        actualMan: 218,
        costMan: 164,
        defectPct: 3.1,
        memo: "外注加工費高騰・歩留まり対策中",
      },
      {
        id: "mb-17",
        month: "2026-11",
        branch: "名古屋本社",
        category: "特注加工品",
        budgetMan: 700,
        actualMan: 742,
        costMan: 460,
        defectPct: 1.0,
        memo: "自動化治具導入で粗利率改善",
      },
      {
        id: "mb-18",
        month: "2026-11",
        branch: "東京営業所",
        category: "特注加工品",
        budgetMan: 520,
        actualMan: 538,
        costMan: 352,
        defectPct: 1.5,
        memo: "設計チェックリスト運用で手戻り減",
      },
      {
        id: "mb-19",
        month: "2026-11",
        branch: "大阪営業所",
        category: "保守・メンテ",
        budgetMan: 240,
        actualMan: 252,
        costMan: 120,
        defectPct: 0.4,
        memo: "予防保全メニューが定着",
      },
      {
        id: "mb-20",
        month: "2026-11",
        branch: "福岡拠点",
        category: "標準ユニット",
        budgetMan: 250,
        actualMan: 266,
        costMan: 170,
        defectPct: 1.1,
        memo: "年末前の駆け込み需要を取込",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "board",
      boardBranch: "all",
      boardCategory: "all",
      chartAxis: "month",
      crossRowKey: "branch",
      crossColKey: "category",
      crossMetric: "actual",
      thresholdAchPct: 90,
      thresholdDefectPct: 2.5,
      drillFilter: null,
      editingId: null,
      records: createSampleRecords(),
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

  function formatMan(n) {
    return `${Math.round(Number(n) || 0).toLocaleString("ja-JP")}万円`
  }

  function calcRow(r) {
    const budget = Number(r.budgetMan) || 0
    const actual = Number(r.actualMan) || 0
    const cost = Number(r.costMan) || 0
    const gp = actual - cost
    const ach = budget > 0 ? Math.round((actual / budget) * 1000) / 10 : 0
    const margin = actual > 0 ? Math.round((gp / actual) * 1000) / 10 : 0
    const defect = Number(r.defectPct) || 0
    const isAlert =
      ach < Number(state.thresholdAchPct || 90) || defect >= Number(state.thresholdDefectPct || 2.5)
    return { budget, actual, cost, gp, ach, margin, defect, isAlert }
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
        records: Array.isArray(parsed.records) ? parsed.records : def.records,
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
      showToast("ブラウザ保存容量の上限に達しました。JSONバックアップをご利用ください。")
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
        const db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) db.createObjectStore(FS_STORE_NAME)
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
    const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function restoreFolderHandle() {
    if (!fsSupported) return
    try {
      const stored = await loadHandleFromDb()
      if (!stored) return
      dirHandle = stored
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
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
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存は継続します）")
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

  function uniqueVals(key) {
    return Array.from(new Set(state.records.map((r) => r[key]).filter(Boolean))).sort()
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

  // Tab 1: Executive & Field Board
  function renderBoardTab() {
    const panel = document.getElementById("tab-board")
    const branches = uniqueVals("branch")
    const categories = uniqueVals("category")

    const filtered = state.records.filter((r) => {
      if (state.boardBranch !== "all" && r.branch !== state.boardBranch) return false
      if (state.boardCategory !== "all" && r.category !== state.boardCategory) return false
      return true
    })

    const totalBudget = filtered.reduce((s, r) => s + (Number(r.budgetMan) || 0), 0)
    const totalActual = filtered.reduce((s, r) => s + (Number(r.actualMan) || 0), 0)
    const totalCost = filtered.reduce((s, r) => s + (Number(r.costMan) || 0), 0)
    const totalGp = totalActual - totalCost
    const totalAch = totalBudget > 0 ? Math.round((totalActual / totalBudget) * 1000) / 10 : 0
    const avgMargin = totalActual > 0 ? Math.round((totalGp / totalActual) * 1000) / 10 : 0
    const alerts = filtered.filter((r) => calcRow(r).isAlert)

    // Group for chart
    const axisKey = state.chartAxis === "branch" ? "branch" : "month"
    const groupMap = new Map()
    for (const r of filtered) {
      const k = r[axisKey] || "未設定"
      const cur = groupMap.get(k) || {
        label: k,
        budget: 0,
        actual: 0,
        gp: 0,
        count: 0,
        defectSum: 0,
      }
      cur.budget += Number(r.budgetMan) || 0
      cur.actual += Number(r.actualMan) || 0
      cur.gp += (Number(r.actualMan) || 0) - (Number(r.costMan) || 0)
      cur.defectSum += Number(r.defectPct) || 0
      cur.count += 1
      groupMap.set(k, cur)
    }
    const groups = Array.from(groupMap.values())
    if (axisKey === "month") groups.sort((a, b) => a.label.localeCompare(b.label))
    else groups.sort((a, b) => b.actual - a.actual)
    const maxBar = Math.max(1, ...groups.map((g) => Math.max(g.budget, g.actual)))

    // Branch summary for horizontal bars
    const branchMap = new Map()
    for (const r of filtered) {
      const cur = branchMap.get(r.branch) || { label: r.branch, budget: 0, actual: 0, gp: 0 }
      cur.budget += Number(r.budgetMan) || 0
      cur.actual += Number(r.actualMan) || 0
      cur.gp += (Number(r.actualMan) || 0) - (Number(r.costMan) || 0)
      branchMap.set(r.branch, cur)
    }
    const branchList = Array.from(branchMap.values()).sort((a, b) => b.actual - a.actual)

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">累計売上実績</div>
          <div class="kpi-value primary">${formatMan(totalActual)}</div>
          <div class="kpi-sub">予算合計 ${formatMan(totalBudget)}（${filtered.length}件）</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">予実達成率</div>
          <div class="kpi-value ${totalAch >= 100 ? "success" : totalAch < state.thresholdAchPct ? "danger" : "warning"}">${totalAch}%</div>
          <div class="kpi-sub">基準ライン ${state.thresholdAchPct}% 以上</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計粗利額 / 粗利率</div>
          <div class="kpi-value success">${formatMan(totalGp)}</div>
          <div class="kpi-sub">平均粗利率 ${avgMargin}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">現場アラート検知</div>
          <div class="kpi-value ${alerts.length > 0 ? "danger" : "success"}">${alerts.length}件</div>
          <div class="kpi-sub">達成${state.thresholdAchPct}%未満 or 不良率${state.thresholdDefectPct}%以上</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ボードフィルタ＆アラート基準</h2>
            <p class="card-subtitle">拠点・商品区分を切り替えるとボード全体と予実グラフがリアルタイム再集計されます</p>
          </div>
          <div class="seg-group" role="group" aria-label="グラフ軸切替">
            <button type="button" class="seg-btn ${state.chartAxis === "month" ? "active" : ""}" data-axis="month">月次推移</button>
            <button type="button" class="seg-btn ${state.chartAxis === "branch" ? "active" : ""}" data-axis="branch">拠点比較</button>
          </div>
        </div>
        <div class="filter-bar">
          <select class="form-select" id="f-board-branch" aria-label="拠点絞り込み">
            <option value="all">すべての拠点</option>
            ${branches.map((b) => `<option value="${escapeHtml(b)}" ${state.boardBranch === b ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}
          </select>
          <select class="form-select" id="f-board-cat" aria-label="区分絞り込み">
            <option value="all">すべての商品区分</option>
            ${categories.map((c) => `<option value="${escapeHtml(c)}" ${state.boardCategory === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
          </select>
          <label style="font-size:0.8rem;font-weight:700;display:inline-flex;align-items:center;gap:6px;">
            達成率アラート(%未満)
            <input type="number" id="f-th-ach" class="form-input" style="width:74px;padding:6px 8px;" value="${state.thresholdAchPct}" min="50" max="120" />
          </label>
          <label style="font-size:0.8rem;font-weight:700;display:inline-flex;align-items:center;gap:6px;">
            不良/手戻り率(%以上)
            <input type="number" id="f-th-def" class="form-input" style="width:74px;padding:6px 8px;" value="${state.thresholdDefectPct}" min="0.1" max="20" step="0.1" />
          </label>
        </div>
      </div>

      <div class="grid-asymmetric">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">予実比較グラフ（${state.chartAxis === "month" ? "月別推移" : "拠点別比較"}）</h2>
              <p class="card-subtitle">予算（灰）と実績（青／緑／赤）を並べて比較</p>
            </div>
          </div>
          <div class="vbar-wrap">
            <div class="vbar-chart">
              ${groups
                .map((g) => {
                  const ach = g.budget > 0 ? Math.round((g.actual / g.budget) * 1000) / 10 : 0
                  const bH = Math.max(6, Math.round((g.budget / maxBar) * 100))
                  const aH = Math.max(6, Math.round((g.actual / maxBar) * 100))
                  const cls = ach < state.thresholdAchPct ? "is-alert" : ach >= 100 ? "is-good" : ""
                  return `
                    <div class="vbar-col">
                      <div class="vbar-val">${g.actual.toLocaleString("ja-JP")}万</div>
                      <div class="vbar-stage">
                        <div class="vbar-budget" style="height:${bH}%" title="予算 ${formatMan(g.budget)}"></div>
                        <div class="vbar-actual ${cls}" style="height:${aH}%" title="実績 ${formatMan(g.actual)}"></div>
                      </div>
                      <div class="vbar-label">${escapeHtml(g.label)}<br />(${ach}%)</div>
                    </div>
                  `
                })
                .join("")}
            </div>
          </div>
          <div class="legend-row">
            <span class="legend-item"><span class="legend-swatch" style="background:#cbd5e1;"></span>予算</span>
            <span class="legend-item"><span class="legend-swatch" style="background:#15803d;"></span>達成（100%以上）</span>
            <span class="legend-item"><span class="legend-swatch" style="background:#1d4ed8;"></span>進行中（基準以上）</span>
            <span class="legend-item"><span class="legend-swatch" style="background:#b91c1c;"></span>基準割れアラート</span>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">拠点別 達成率＆粗利進捗</h2>
              <p class="card-subtitle">各拠点の目標達成度と粗利額を横バーで一望</p>
            </div>
          </div>
          <div class="hbar-list">
            ${branchList
              .map((b) => {
                const ach = b.budget > 0 ? Math.round((b.actual / b.budget) * 1000) / 10 : 0
                const w = Math.min(100, Math.max(4, Math.round(ach)))
                const cls = ach < state.thresholdAchPct ? "is-alert" : ach >= 100 ? "is-good" : ""
                return `
                  <div class="hbar-row">
                    <div class="hbar-head">
                      <span>${escapeHtml(b.label)}</span>
                      <span>実績 ${formatMan(b.actual)} / 予算 ${formatMan(b.budget)}（<strong>${ach}%</strong>・粗利 ${formatMan(b.gp)}）</span>
                    </div>
                    <div class="hbar-track">
                      <div class="hbar-fill ${cls}" style="width:${w}%"></div>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">現場アラート監視リスト（要確認案件）</h2>
            <p class="card-subtitle">予実達成率 ${state.thresholdAchPct}% 未満、または不良・手戻り率 ${state.thresholdDefectPct}% 以上のレコードを自動抽出</p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-goto-crosstab">クロス集計で詳細分析 →</button>
        </div>
        <div class="alert-list">
          ${
            alerts.length === 0
              ? `<div class="alert-card is-ok"><strong>異常なし：</strong>現在のフィルタ条件で基準割れの現場データはありません。</div>`
              : alerts
                  .map((r) => {
                    const m = calcRow(r)
                    return `
                      <div class="alert-card">
                        <strong>[${escapeHtml(r.month)}] ${escapeHtml(r.branch)} / ${escapeHtml(r.category)}</strong>
                        ：達成率 <strong>${m.ach}%</strong>（実績 ${formatMan(m.actual)} / 予算 ${formatMan(m.budget)}）、不良・手戻り率 <strong>${m.defect}%</strong>
                        <div style="margin-top:4px;color:var(--text-muted);">現場メモ：${escapeHtml(r.memo || "記載なし")}</div>
                      </div>
                    `
                  })
                  .join("")
          }
        </div>
      </div>
    `

    panel.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.chartAxis = btn.dataset.axis
        saveState()
        renderBoardTab()
      })
    })
    document.getElementById("f-board-branch").addEventListener("change", (e) => {
      state.boardBranch = e.target.value
      saveState()
      renderBoardTab()
    })
    document.getElementById("f-board-cat").addEventListener("change", (e) => {
      state.boardCategory = e.target.value
      saveState()
      renderBoardTab()
    })
    document.getElementById("f-th-ach").addEventListener("change", (e) => {
      state.thresholdAchPct = Number(e.target.value) || 90
      saveState()
      renderBoardTab()
    })
    document.getElementById("f-th-def").addEventListener("change", (e) => {
      state.thresholdDefectPct = Number(e.target.value) || 2.5
      saveState()
      renderBoardTab()
    })
    document
      .getElementById("btn-goto-crosstab")
      .addEventListener("click", () => switchTab("crosstab"))
  }

  // Tab 2: Crosstab & Drilldown
  function renderCrosstabTab() {
    const panel = document.getElementById("tab-crosstab")
    const rowVals = uniqueVals(state.crossRowKey)
    const colVals = uniqueVals(state.crossColKey)

    const matrix = new Map()
    for (const r of state.records) {
      const rk = r[state.crossRowKey] || "未設定"
      const ck = r[state.crossColKey] || "未設定"
      const key = `${rk}|||${ck}`
      const cur = matrix.get(key) || { budget: 0, actual: 0, gp: 0, count: 0 }
      cur.budget += Number(r.budgetMan) || 0
      cur.actual += Number(r.actualMan) || 0
      cur.gp += (Number(r.actualMan) || 0) - (Number(r.costMan) || 0)
      cur.count += 1
      matrix.set(key, cur)
    }

    function cellDisplay(cell) {
      if (!cell || cell.count === 0) return "-"
      if (state.crossMetric === "gp") return `${cell.gp.toLocaleString("ja-JP")}万`
      if (state.crossMetric === "ach") {
        const ach = cell.budget > 0 ? Math.round((cell.actual / cell.budget) * 1000) / 10 : 0
        return `${ach}%`
      }
      return `${cell.actual.toLocaleString("ja-JP")}万`
    }

    const colTotals = colVals.map((ck) => {
      const sum = { budget: 0, actual: 0, gp: 0, count: 0 }
      for (const rk of rowVals) {
        const c = matrix.get(`${rk}|||${ck}`)
        if (c) {
          sum.budget += c.budget
          sum.actual += c.actual
          sum.gp += c.gp
          sum.count += c.count
        }
      }
      return sum
    })
    const grandTotal = colTotals.reduce(
      (acc, c) => ({
        budget: acc.budget + c.budget,
        actual: acc.actual + c.actual,
        gp: acc.gp + c.gp,
        count: acc.count + c.count,
      }),
      { budget: 0, actual: 0, gp: 0, count: 0 },
    )

    const drillRecords = state.drillFilter
      ? state.records.filter((r) => r[state.crossRowKey] === state.drillFilter)
      : state.records

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">クロス集計表（Excelライク集計＆行クリックでドリルダウン）</h2>
            <p class="card-subtitle">行・列の軸と集計指標を自在に切り替え、行をクリックすると下の明細表を即絞り込みできます</p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-export-cross-csv">集計表をCSV出力</button>
        </div>
        <div class="filter-bar">
          <label style="font-size:0.8rem;font-weight:700;">行軸：</label>
          <select class="form-select" id="sel-cross-row">
            <option value="branch" ${state.crossRowKey === "branch" ? "selected" : ""}>拠点</option>
            <option value="category" ${state.crossRowKey === "category" ? "selected" : ""}>商品区分</option>
            <option value="month" ${state.crossRowKey === "month" ? "selected" : ""}>対象月</option>
          </select>
          <label style="font-size:0.8rem;font-weight:700;">列軸：</label>
          <select class="form-select" id="sel-cross-col">
            <option value="category" ${state.crossColKey === "category" ? "selected" : ""}>商品区分</option>
            <option value="month" ${state.crossColKey === "month" ? "selected" : ""}>対象月</option>
            <option value="branch" ${state.crossColKey === "branch" ? "selected" : ""}>拠点</option>
          </select>
          <label style="font-size:0.8rem;font-weight:700;">表示指標：</label>
          <select class="form-select" id="sel-cross-metric">
            <option value="actual" ${state.crossMetric === "actual" ? "selected" : ""}>売上実績（万円）</option>
            <option value="gp" ${state.crossMetric === "gp" ? "selected" : ""}>粗利額（万円）</option>
            <option value="ach" ${state.crossMetric === "ach" ? "selected" : ""}>予実達成率（%）</option>
          </select>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>${state.crossRowKey === "branch" ? "拠点" : state.crossRowKey === "category" ? "商品区分" : "対象月"}</th>
                ${colVals.map((ck) => `<th class="num">${escapeHtml(ck)}</th>`).join("")}
                <th class="num">合計</th>
              </tr>
            </thead>
            <tbody>
              ${rowVals
                .map((rk) => {
                  const rowSum = { budget: 0, actual: 0, gp: 0, count: 0 }
                  const tds = colVals
                    .map((ck) => {
                      const c = matrix.get(`${rk}|||${ck}`)
                      if (c) {
                        rowSum.budget += c.budget
                        rowSum.actual += c.actual
                        rowSum.gp += c.gp
                        rowSum.count += c.count
                      }
                      return `<td class="num">${cellDisplay(c)}</td>`
                    })
                    .join("")
                  const isSel = state.drillFilter === rk
                  return `
                    <tr class="clickable-row" data-drill="${escapeHtml(rk)}" style="${isSel ? "outline:2px solid var(--primary);" : ""}">
                      <td><strong>${escapeHtml(rk)}</strong> ${isSel ? `<span class="badge badge-info">絞り込み中</span>` : ""}</td>
                      ${tds}
                      <td class="num"><strong>${cellDisplay(rowSum)}</strong></td>
                    </tr>
                  `
                })
                .join("")}
              <tr class="total-row">
                <td>総合計</td>
                ${colTotals.map((ct) => `<td class="num">${cellDisplay(ct)}</td>`).join("")}
                <td class="num">${cellDisplay(grandTotal)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">明細ドリルダウン（${state.drillFilter ? `${escapeHtml(state.drillFilter)} の明細：${drillRecords.length}件` : `全明細：${drillRecords.length}件`}）</h2>
            <p class="card-subtitle">上の集計表の行をクリックすると該当データのみ抽出されます</p>
          </div>
          ${state.drillFilter ? `<button type="button" class="btn btn-sm" id="btn-clear-drill">絞り込み解除</button>` : ""}
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>月</th>
                <th>拠点</th>
                <th>商品区分</th>
                <th class="num">予算</th>
                <th class="num">実績</th>
                <th class="num">達成率</th>
                <th class="num">粗利</th>
                <th class="num">不良率</th>
                <th>状態</th>
                <th>現場メモ</th>
              </tr>
            </thead>
            <tbody>
              ${drillRecords
                .map((r) => {
                  const m = calcRow(r)
                  return `
                    <tr class="${m.isAlert ? "row-alert" : ""}">
                      <td>${escapeHtml(r.month)}</td>
                      <td>${escapeHtml(r.branch)}</td>
                      <td>${escapeHtml(r.category)}</td>
                      <td class="num">${formatMan(m.budget)}</td>
                      <td class="num"><strong>${formatMan(m.actual)}</strong></td>
                      <td class="num">${m.ach}%</td>
                      <td class="num">${formatMan(m.gp)} (${m.margin}%)</td>
                      <td class="num">${m.defect}%</td>
                      <td>${m.isAlert ? `<span class="badge badge-alert">要確認</span>` : `<span class="badge badge-ok">順調</span>`}</td>
                      <td>${escapeHtml(r.memo)}</td>
                    </tr>
                  `
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `

    document.getElementById("sel-cross-row").addEventListener("change", (e) => {
      state.crossRowKey = e.target.value
      state.drillFilter = null
      saveState()
      renderCrosstabTab()
    })
    document.getElementById("sel-cross-col").addEventListener("change", (e) => {
      state.crossColKey = e.target.value
      saveState()
      renderCrosstabTab()
    })
    document.getElementById("sel-cross-metric").addEventListener("change", (e) => {
      state.crossMetric = e.target.value
      saveState()
      renderCrosstabTab()
    })
    panel.querySelectorAll("tr[data-drill]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const val = tr.dataset.drill
        state.drillFilter = state.drillFilter === val ? null : val
        saveState()
        renderCrosstabTab()
      })
    })
    const clr = document.getElementById("btn-clear-drill")
    if (clr) {
      clr.addEventListener("click", () => {
        state.drillFilter = null
        saveState()
        renderCrosstabTab()
      })
    }
    document.getElementById("btn-export-cross-csv").addEventListener("click", () => {
      const header = ["行ラベル", ...colVals, "合計"]
      const rows = rowVals.map((rk) => {
        const rowSum = { budget: 0, actual: 0, gp: 0, count: 0 }
        const vals = colVals.map((ck) => {
          const c = matrix.get(`${rk}|||${ck}`)
          if (c) {
            rowSum.budget += c.budget
            rowSum.actual += c.actual
            rowSum.gp += c.gp
            rowSum.count += c.count
          }
          return cellDisplay(c)
        })
        return [rk, ...vals, cellDisplay(rowSum)]
      })
      const csv =
        "\uFEFF" +
        [header, ...rows]
          .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile("motionboard-crosstab.csv", csv, "text/csv;charset=utf-8")
      showToast("クロス集計表をExcel対応CSVで書き出しました")
    })
  }

  // Tab 3: Record Input & CSV Import
  function renderInputTab() {
    const panel = document.getElementById("tab-input")
    const editing = state.editingId ? state.records.find((r) => r.id === state.editingId) : null

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${editing ? "実績データの編集" : "現場実績データの追加"}</h2>
              <p class="card-subtitle">登録すると即座に経営・現場ボードとクロス集計表へ反映されます</p>
            </div>
            ${editing ? `<button type="button" class="btn btn-sm" id="btn-cancel-edit">編集キャンセル</button>` : ""}
          </div>
          <form id="record-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="inp-month">対象月（YYYY-MM）</label>
                <input type="month" id="inp-month" class="form-input" value="${escapeHtml(editing ? editing.month : "2026-12")}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="inp-branch">拠点・部門名</label>
                <input type="text" id="inp-branch" class="form-input" value="${escapeHtml(editing ? editing.branch : "名古屋本社")}" placeholder="例：名古屋本社" required />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="inp-category">商品・案件区分</label>
                <input type="text" id="inp-category" class="form-input" value="${escapeHtml(editing ? editing.category : "特注加工品")}" placeholder="例：特注加工品" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="inp-defect">不良・手戻り率（%）</label>
                <input type="number" id="inp-defect" class="form-input" value="${editing ? editing.defectPct : 1.0}" min="0" max="100" step="0.1" required />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="inp-budget">売上予算（万円）</label>
                <input type="number" id="inp-budget" class="form-input" value="${editing ? editing.budgetMan : 500}" min="0" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="inp-actual">売上実績（万円）</label>
                <input type="number" id="inp-actual" class="form-input" value="${editing ? editing.actualMan : 520}" min="0" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="inp-cost">原価合計（万円）</label>
              <input type="number" id="inp-cost" class="form-input" value="${editing ? editing.costMan : 330}" min="0" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="inp-memo">現場メモ・原因コメント</label>
              <input type="text" id="inp-memo" class="form-input" value="${escapeHtml(editing ? editing.memo : "")}" placeholder="例：新規ライン立上げ完了・納期順調" />
            </div>
            <div class="btn-row">
              <button type="submit" class="btn btn-primary">${editing ? "更新を保存" : "実績を追加"}</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSV／Excelコピーの一括取込</h2>
              <p class="card-subtitle">既存Excelや基幹システム出力CSVをそのまま貼るか、ファイル選択で一括追加できます</p>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="csv-paste">CSVテキスト貼り付け（月,拠点,区分,予算,実績,原価,不良率,メモ）</label>
            <textarea id="csv-paste" class="form-textarea" placeholder="2026-12,名古屋本社,特注加工品,680,710,440,0.9,年末特需で達成&#10;2026-12,仙台拠点,保守・メンテ,210,185,112,2.8,雪害対応で外注増"></textarea>
            <div class="form-hint">※1行目がヘッダー（「対象月」や「month」を含む行）の場合は自動でスキップします</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-accent" id="btn-import-paste">貼り付けCSVを一括追加</button>
            <label class="btn" style="cursor:pointer;">
              CSVファイルを選択して取込
              <input type="file" id="inp-csv-file" accept=".csv,text/csv" style="display:none;" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">登録済みデータ一覧（${state.records.length}件）</h2>
            <p class="card-subtitle">各行の編集・削除がすぐに行えます</p>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>対象月</th>
                <th>拠点</th>
                <th>商品区分</th>
                <th class="num">予算</th>
                <th class="num">実績</th>
                <th class="num">原価</th>
                <th class="num">不良率</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${state.records
                .map(
                  (r) => `
                  <tr>
                    <td>${escapeHtml(r.month)}</td>
                    <td>${escapeHtml(r.branch)}</td>
                    <td>${escapeHtml(r.category)}</td>
                    <td class="num">${formatMan(r.budgetMan)}</td>
                    <td class="num">${formatMan(r.actualMan)}</td>
                    <td class="num">${formatMan(r.costMan)}</td>
                    <td class="num">${Number(r.defectPct) || 0}%</td>
                    <td>
                      <div class="btn-row">
                        <button type="button" class="btn btn-sm" data-edit="${escapeHtml(r.id)}">編集</button>
                        <button type="button" class="btn btn-sm btn-danger" data-del="${escapeHtml(r.id)}">削除</button>
                      </div>
                    </td>
                  </tr>
                `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `

    const cancelBtn = document.getElementById("btn-cancel-edit")
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        state.editingId = null
        renderInputTab()
      })
    }

    document.getElementById("record-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `mb-${Date.now()}`,
        month: document.getElementById("inp-month").value.trim(),
        branch: document.getElementById("inp-branch").value.trim(),
        category: document.getElementById("inp-category").value.trim(),
        budgetMan: Number(document.getElementById("inp-budget").value) || 0,
        actualMan: Number(document.getElementById("inp-actual").value) || 0,
        costMan: Number(document.getElementById("inp-cost").value) || 0,
        defectPct: Number(document.getElementById("inp-defect").value) || 0,
        memo: document.getElementById("inp-memo").value.trim(),
      }
      if (editing) {
        const idx = state.records.findIndex((r) => r.id === editing.id)
        if (idx >= 0) state.records[idx] = payload
        state.editingId = null
        showToast("実績データを更新しました")
      } else {
        state.records.unshift(payload)
        showToast("新しい実績データを追加しました")
      }
      saveState()
      renderInputTab()
    })

    function parseAndImportCsv(raw) {
      const lines = raw
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
      let added = 0
      for (const line of lines) {
        const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""))
        if (cols.length < 5) continue
        if (/month|対象月|月/i.test(cols[0]) && isNaN(Number(cols[3]))) continue
        state.records.push({
          id: `mb-csv-${Date.now()}-${added}`,
          month: cols[0] || "2026-12",
          branch: cols[1] || "本社",
          category: cols[2] || "一般",
          budgetMan: Number(cols[3]) || 0,
          actualMan: Number(cols[4]) || 0,
          costMan: Number(cols[5]) || Math.round((Number(cols[4]) || 0) * 0.65),
          defectPct: Number(cols[6]) || 0,
          memo: cols[7] || "CSV取込データ",
        })
        added++
      }
      if (added > 0) {
        saveState()
        renderInputTab()
        showToast(`${added}件のCSVデータを取り込みました`)
      } else {
        showToast("取り込める行が見つかりませんでした（カンマ区切り5列以上が必要です）")
      }
    }

    document.getElementById("btn-import-paste").addEventListener("click", () => {
      parseAndImportCsv(document.getElementById("csv-paste").value)
    })

    document.getElementById("inp-csv-file").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => parseAndImportCsv(String(reader.result || ""))
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    panel.querySelectorAll("button[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.editingId = btn.dataset.edit
        renderInputTab()
        window.scrollTo({ top: 0, behavior: "smooth" })
      })
    })
    panel.querySelectorAll("button[data-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("この実績データを削除しますか？")) return
        state.records = state.records.filter((r) => r.id !== btn.dataset.del)
        if (state.editingId === btn.dataset.del) state.editingId = null
        saveState()
        renderInputTab()
        showToast("実績データを削除しました")
      })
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
              <p class="card-subtitle">ブラウザ履歴を消してもデータが消えないよう、指定PCフォルダへ毎回自動保存できます</p>
            </div>
          </div>
          <p style="font-size:0.84rem;color:var(--text-muted);margin-top:0;">
            現在の状態：<strong>${folderConnected && dirHandle ? `接続中（${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}）` : "ブラウザ内保存（localStorage）のみ"}</strong>
          </p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-data-connect">PCフォルダを選んで自動保存ON</button>
            ${folderConnected ? `<button type="button" class="btn" id="btn-data-disconnect">フォルダ連携を解除</button>` : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSV出力・JSONバックアップ＆復元</h2>
              <p class="card-subtitle">Excelでの二次加工や別PCへのデータ引継ぎに使えます</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-export-csv">全実績をExcel対応CSV出力</button>
            <button type="button" class="btn btn-accent" id="btn-export-json">JSONバックアップ保存</button>
          </div>
          <div class="btn-row">
            <label class="btn" style="cursor:pointer;">
              JSONファイルから復元
              <input type="file" id="inp-json-restore" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">サンプル再投入・データ初期化</h2>
            <p class="card-subtitle">現在の登録件数：${state.records.length}件</p>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-warning" id="btn-reload-sample">サンプルデータを初期状態へ戻す</button>
          <button type="button" class="btn btn-danger" id="btn-clear-all">全データを空にする（確認あり）</button>
        </div>
      </div>
    `

    document.getElementById("btn-data-connect").addEventListener("click", connectFolder)
    const disc = document.getElementById("btn-data-disconnect")
    if (disc) disc.addEventListener("click", disconnectFolder)

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const header = [
        "対象月",
        "拠点",
        "商品区分",
        "予算(万円)",
        "実績(万円)",
        "原価(万円)",
        "粗利(万円)",
        "達成率(%)",
        "不良率(%)",
        "メモ",
      ]
      const rows = state.records.map((r) => {
        const m = calcRow(r)
        return [
          r.month,
          r.branch,
          r.category,
          m.budget,
          m.actual,
          m.cost,
          m.gp,
          m.ach,
          m.defect,
          r.memo,
        ]
      })
      const csv =
        "\uFEFF" +
        [header, ...rows]
          .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile("motionboard-daitai-records.csv", csv, "text/csv;charset=utf-8")
      showToast("Excel対応CSVを書き出しました")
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
      if (!window.confirm("サンプルデータ（20件）を初期状態へ戻しますか？")) return
      state = createDefaultState()
      state.activeTab = "data"
      saveState()
      renderActiveTab()
      showToast("サンプルデータを初期状態へ戻しました")
    })

    document.getElementById("btn-clear-all").addEventListener("click", () => {
      if (!window.confirm("すべての実績データを削除して空にします。よろしいですか？")) return
      state.records = []
      state.drillFilter = null
      state.editingId = null
      saveState()
      renderActiveTab()
      showToast("すべてのデータを初期化しました")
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
    if (state.activeTab === "board") renderBoardTab()
    else if (state.activeTab === "crosstab") renderCrosstabTab()
    else if (state.activeTab === "input") renderInputTab()
    else if (state.activeTab === "data") renderDataTab()
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.dataset.tab)
  })

  renderStorageBar()
  switchTab(state.activeTab || "board")
  restoreFolderHandle()
})()
