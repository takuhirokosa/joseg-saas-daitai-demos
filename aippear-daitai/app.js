;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_aippear_daitai_v1"
  const FS_DB_NAME = "aippear-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "aippear-daitai-data.json"

  const PROJECT_STATUS = {
    estimate: { label: "見積提出中", badgeClass: "badge-estimate" },
    active: { label: "着工中", badgeClass: "badge-active" },
    done: { label: "引渡完了", badgeClass: "badge-done" },
  }

  const PAY_STATUS = {
    ordered: { label: "発注済", badgeClass: "badge-estimate" },
    inspected: { label: "検収済（支払待）", badgeClass: "badge-active" },
    paid: { label: "支払済", badgeClass: "badge-done" },
  }

  function createSampleProjects() {
    return [
      {
        id: "AP-201",
        name: "名古屋市名東区 佐藤様邸 新築木造2階建工事",
        customer: "佐藤 隆司 様",
        category: "新築注文住宅",
        manager: "工務担当・森田",
        status: "active",
        contractAmount: 28500000,
        materialCost: 9200000,
        subcontractCost: 11800000,
        otherCost: 850000,
        handoverDate: "2027-02-20",
        notes: "長期優良住宅仕様。断熱材グレードアップ追加工事分を反映済。",
      },
      {
        id: "AP-202",
        name: "日進市 高橋様邸 LDK全面リノベーション",
        customer: "高橋 恵子 様",
        category: "大型リフォーム",
        manager: "営業・松下",
        status: "active",
        contractAmount: 6800000,
        materialCost: 2350000,
        subcontractCost: 2450000,
        otherCost: 220000,
        handoverDate: "2026-12-25",
        notes: "システムキッチン・床暖房新設。解体後の下地補修費を予算内調整済。",
      },
      {
        id: "AP-203",
        name: "長久手市 鈴木様邸 外壁塗装・屋根カバー工法",
        customer: "鈴木 健太 様",
        category: "外装改修",
        manager: "工務担当・森田",
        status: "done",
        contractAmount: 2450000,
        materialCost: 620000,
        subcontractCost: 1080000,
        otherCost: 90000,
        handoverDate: "2026-11-18",
        notes: "足場解体・完了検査済。最終精算請求書発行完了。",
      },
      {
        id: "AP-204",
        name: "豊明市 カフェ店舗内装・厨房設備新装工事",
        customer: "株式会社ボタニカルフーズ",
        category: "店舗内装",
        manager: "設計・山口",
        status: "active",
        contractAmount: 11200000,
        materialCost: 3900000,
        subcontractCost: 5150000,
        otherCost: 480000,
        handoverDate: "2027-01-15",
        notes: "排気ダクト延長に伴う追加原価発生により粗利率14.9%へ低下。追加見積協議中。",
      },
      {
        id: "AP-205",
        name: "瀬戸市 伊藤様邸 ユニットバス・洗面室改修",
        customer: "伊藤 正雄 様",
        category: "水回り改修",
        manager: "営業・松下",
        status: "estimate",
        contractAmount: 1980000,
        materialCost: 780000,
        subcontractCost: 640000,
        otherCost: 60000,
        handoverDate: "2027-01-30",
        notes: "補助金（省エネ改修）申請サポート付きで商談中。",
      },
      {
        id: "AP-206",
        name: "尾張旭市 中村様邸 太陽光・蓄電池＆カーポート設置",
        customer: "中村 智子 様",
        category: "外構・設備",
        manager: "工務担当・森田",
        status: "done",
        contractAmount: 3650000,
        materialCost: 1750000,
        subcontractCost: 920000,
        otherCost: 110000,
        handoverDate: "2026-11-28",
        notes: "連系運転確認完了。粗利率23.8%で着地。",
      },
    ]
  }

  function createSamplePayments() {
    return [
      {
        id: "PAY-01",
        projectId: "AP-201",
        projectName: "名古屋市名東区 佐藤様邸 新築木造2階建工事",
        vendor: "東海プレカット木材株式会社",
        trade: "構造材・プレカット",
        amount: 4850000,
        dueDate: "2026-12-25",
        status: "inspected",
      },
      {
        id: "PAY-02",
        projectId: "AP-201",
        projectName: "名古屋市名東区 佐藤様邸 新築木造2階建工事",
        vendor: "有限会社加藤大工工務",
        trade: "木工事（上棟〜造作）",
        amount: 3400000,
        dueDate: "2027-01-31",
        status: "ordered",
      },
      {
        id: "PAY-03",
        projectId: "AP-202",
        projectName: "日進市 高橋様邸 LDK全面リノベーション",
        vendor: "中部住設商事株式会社",
        trade: "キッチン・建材納品",
        amount: 1620000,
        dueDate: "2026-12-20",
        status: "inspected",
      },
      {
        id: "PAY-04",
        projectId: "AP-203",
        projectName: "長久手市 鈴木様邸 外壁塗装・屋根カバー工法",
        vendor: "株式会社愛知ペイントサービス",
        trade: "足場・外壁塗装工事",
        amount: 1080000,
        dueDate: "2026-11-30",
        status: "paid",
      },
      {
        id: "PAY-05",
        projectId: "AP-204",
        projectName: "豊明市 カフェ店舗内装・厨房設備新装工事",
        vendor: "三河空調ダクト工業株式会社",
        trade: "給排気ダクト・空調",
        amount: 2180000,
        dueDate: "2026-12-28",
        status: "ordered",
      },
      {
        id: "PAY-06",
        projectId: "AP-206",
        projectName: "尾張旭市 中村様邸 太陽光・蓄電池＆カーポート設置",
        vendor: "名北電気設備有限会社",
        trade: "電気配線・蓄電池据付",
        amount: 920000,
        dueDate: "2026-11-30",
        status: "paid",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "dashboard",
      projects: createSampleProjects(),
      payments: createSamplePayments(),
      filters: {
        query: "",
        status: "all",
      },
      payFilter: "all",
      estimateDraft: {
        id: "",
        name: "",
        customer: "",
        category: "大型リフォーム",
        manager: "工務担当・森田",
        status: "estimate",
        contractAmount: 4500000,
        materialCost: 1450000,
        subcontractCost: 1750000,
        otherCost: 150000,
        handoverDate: "2027-02-28",
        notes: "",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        filters: { ...base.filters, ...(parsed.filters || {}) },
        estimateDraft: { ...base.estimateDraft, ...(parsed.estimateDraft || {}) },
        projects: Array.isArray(parsed.projects) ? parsed.projects : base.projects,
        payments: Array.isArray(parsed.payments) ? parsed.payments : base.payments,
      }
    } catch {
      return createDefaultState()
    }
  }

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
          if (parsed && Array.isArray(parsed.projects)) {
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

  function formatYen(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
  }

  function calcProjectProfit(p) {
    const contract = Math.max(0, Number(p.contractAmount) || 0)
    const budget =
      Math.max(0, Number(p.materialCost) || 0) +
      Math.max(0, Number(p.subcontractCost) || 0) +
      Math.max(0, Number(p.otherCost) || 0)
    const grossProfit = contract - budget
    const costRate = contract > 0 ? (budget / contract) * 100 : 0
    const profitRate = contract > 0 ? (grossProfit / contract) * 100 : 0
    return { contract, budget, grossProfit, costRate, profitRate }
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

  function resetEstimateDraft() {
    state.estimateDraft = {
      id: "",
      name: "",
      customer: "",
      category: "大型リフォーム",
      manager: "工務担当・森田",
      status: "estimate",
      contractAmount: 4500000,
      materialCost: 1450000,
      subcontractCost: 1750000,
      otherCost: 150000,
      handoverDate: "2027-02-28",
      notes: "",
    }
  }

  // Tab 1: Dashboard
  function renderDashboardTab() {
    const panel = document.getElementById("tab-dashboard")
    const f = state.filters
    const q = (f.query || "").trim().toLowerCase()

    let totalContract = 0
    let totalBudget = 0
    let lowMarginCount = 0
    for (const p of state.projects) {
      const m = calcProjectProfit(p)
      totalContract += m.contract
      totalBudget += m.budget
      if (m.profitRate < 20) lowMarginCount += 1
    }
    const totalProfit = totalContract - totalBudget
    const avgProfitRate = totalContract > 0 ? (totalProfit / totalContract) * 100 : 0

    const filtered = state.projects.filter((p) => {
      if (f.status !== "all" && p.status !== f.status) return false
      if (q) {
        const hay =
          `${p.id} ${p.name} ${p.customer} ${p.category} ${p.manager} ${p.notes}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">請負・見積総額</div>
          <div class="kpi-value primary">${formatYen(totalContract)}</div>
          <div class="kpi-sub">登録案件 ${state.projects.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">実行予算（原価計）</div>
          <div class="kpi-value">${formatYen(totalBudget)}</div>
          <div class="kpi-sub">平均原価率 ${totalContract > 0 ? ((totalBudget / totalContract) * 100).toFixed(1) : "0.0"}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">見込粗利額</div>
          <div class="kpi-value success">${formatYen(totalProfit)}</div>
          <div class="kpi-sub">全案件合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均粗利率</div>
          <div class="kpi-value ${avgProfitRate < 20 ? "danger" : "accent"}">${avgProfitRate.toFixed(1)}%</div>
          <div class="kpi-sub">${lowMarginCount > 0 ? `粗利20%未満：${lowMarginCount}件` : "全件20%以上"}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">工務店案件・粗利一覧ダッシュボード</h2>
            <p class="card-subtitle">請負金額と実行予算から粗利額・粗利率を自動可視化し、20%未満の赤字予備軍を即時警告します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-project">＋ 新規見積・案件登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="p-query" class="form-input" placeholder="案件名・施主名・担当者で検索..." value="${escapeHtml(f.query)}" />
          <select id="p-status" class="form-select">
            <option value="all">ステータス：すべて</option>
            <option value="estimate" ${f.status === "estimate" ? "selected" : ""}>見積提出中</option>
            <option value="active" ${f.status === "active" ? "selected" : ""}>着工中</option>
            <option value="done" ${f.status === "done" ? "selected" : ""}>引渡完了</option>
          </select>
          <button type="button" class="btn btn-sm" id="btn-clear-pfilter">条件クリア</button>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する工務店案件がありません</h3><p>検索条件を変更するか、新規見積・案件を登録してください。</p></div>`
            : `
          <div class="project-list">
            ${filtered
              .map((p) => {
                const m = calcProjectProfit(p)
                const st = PROJECT_STATUS[p.status] || PROJECT_STATUS.estimate
                const isLow = m.profitRate < 20
                return `
                  <article class="project-card">
                    <div class="project-top">
                      <div>
                        <div class="btn-row" style="margin-bottom:6px;align-items:center;">
                          <span class="badge ${st.badgeClass}">${st.label}</span>
                          <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(p.id)} / ${escapeHtml(p.category)}</span>
                          ${isLow ? `<span class="badge badge-alert">⚠️ 粗利20%未満</span>` : ""}
                        </div>
                        <h3 class="project-name">${escapeHtml(p.name)}</h3>
                      </div>
                      <span style="font-size:0.8rem;color:var(--text-muted);white-space:nowrap;">引渡予定：${escapeHtml(p.handoverDate)}</span>
                    </div>

                    <div class="money-grid">
                      <div>
                        <div class="money-cell-label">請負・見積金額</div>
                        <div class="money-cell-val">${formatYen(m.contract)}</div>
                      </div>
                      <div>
                        <div class="money-cell-label">実行予算（原価計）</div>
                        <div class="money-cell-val">${formatYen(m.budget)}</div>
                      </div>
                      <div>
                        <div class="money-cell-label">見込粗利額</div>
                        <div class="money-cell-val" style="color:${isLow ? "var(--danger)" : "var(--success)"};">${formatYen(m.grossProfit)}</div>
                      </div>
                      <div>
                        <div class="money-cell-label">原価率 / 粗利率</div>
                        <div class="money-cell-val" style="color:${isLow ? "var(--danger)" : "var(--primary)"};">${m.costRate.toFixed(1)}% / ${m.profitRate.toFixed(1)}%</div>
                      </div>
                    </div>

                    <div class="bar-track" title="粗利率 ${m.profitRate.toFixed(1)}%">
                      <div class="bar-fill ${isLow ? "low" : "good"}" style="width:${Math.max(4, Math.min(100, Math.round(m.profitRate * 2.5)))}%"></div>
                    </div>

                    <div class="project-meta">
                      <span>施主：<strong>${escapeHtml(p.customer)}</strong></span>
                      <span>担当：<strong>${escapeHtml(p.manager)}</strong></span>
                      <span>備考：${escapeHtml(p.notes || "-")}</span>
                    </div>

                    <div class="project-actions">
                      <button type="button" class="btn btn-sm" data-p-action="cycle" data-id="${escapeHtml(p.id)}">進捗切替</button>
                      <button type="button" class="btn btn-sm btn-accent" data-p-action="edit" data-id="${escapeHtml(p.id)}">実行予算を編集</button>
                      <button type="button" class="btn btn-sm btn-danger" data-p-action="delete" data-id="${escapeHtml(p.id)}">削除</button>
                    </div>
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document.getElementById("btn-new-project").addEventListener("click", () => {
      resetEstimateDraft()
      switchTab("estimate")
    })
    document.getElementById("p-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      persistState()
      renderDashboardTab()
    })
    document.getElementById("p-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderDashboardTab()
    })
    document.getElementById("btn-clear-pfilter").addEventListener("click", () => {
      state.filters = { query: "", status: "all" }
      persistState()
      renderDashboardTab()
    })

    panel.querySelectorAll("button[data-p-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-p-action")
        const id = btn.getAttribute("data-id")
        const target = state.projects.find((p) => p.id === id)
        if (!target) return
        if (action === "cycle") {
          const order = ["estimate", "active", "done"]
          const next = order[(order.indexOf(target.status) + 1) % order.length]
          state.projects = state.projects.map((p) => (p.id === id ? { ...p, status: next } : p))
          persistState()
          renderDashboardTab()
          showToast(`「${target.name}」を${PROJECT_STATUS[next].label}へ変更しました`)
        } else if (action === "edit") {
          state.estimateDraft = { ...target }
          persistState()
          switchTab("estimate")
        } else if (action === "delete") {
          if (!window.confirm(`案件「${target.name}」を削除しますか？`)) return
          state.projects = state.projects.filter((p) => p.id !== id)
          persistState()
          renderDashboardTab()
          showToast("案件を削除しました")
        }
      })
    })
  }

  // Tab 2: Estimate & Budget Calculator
  function renderEstimateTab() {
    const panel = document.getElementById("tab-estimate")
    const d = state.estimateDraft
    const isEditing = Boolean(d.id)
    const calc = calcProjectProfit(d)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${isEditing ? `見積・実行予算を編集（${escapeHtml(d.id)}）` : "見積書＆実行予算を新規登録"}</h2>
              <p class="card-subtitle">請負金額と材料費・外注費・経費を入力すると、右側の原価率・粗利率が自動計算されます。</p>
            </div>
            ${isEditing ? `<button type="button" class="btn btn-sm" id="btn-cancel-est">新規モードへ戻す</button>` : ""}
          </div>

          <form id="estimate-form">
            <div class="form-group">
              <label class="form-label" for="e-name">案件名 *</label>
              <input type="text" id="e-name" class="form-input" required placeholder="例：春日井市 田中様邸 キッチン・内装改修工事" value="${escapeHtml(d.name)}" />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="e-customer">施主・発注者名 *</label>
                <input type="text" id="e-customer" class="form-input" required placeholder="例：田中 一郎 様" value="${escapeHtml(d.customer)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="e-category">工事区分</label>
                <select id="e-category" class="form-select">
                  ${[
                    "新築注文住宅",
                    "大型リフォーム",
                    "水回り改修",
                    "外装改修",
                    "店舗内装",
                    "外構・設備",
                  ]
                    .map(
                      (c) =>
                        `<option value="${c}" ${d.category === c ? "selected" : ""}>${c}</option>`,
                    )
                    .join("")}
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="e-manager">担当者</label>
                <input type="text" id="e-manager" class="form-input" value="${escapeHtml(d.manager)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="e-status">進捗ステータス</label>
                <select id="e-status" class="form-select">
                  <option value="estimate" ${d.status === "estimate" ? "selected" : ""}>見積提出中</option>
                  <option value="active" ${d.status === "active" ? "selected" : ""}>着工中</option>
                  <option value="done" ${d.status === "done" ? "selected" : ""}>引渡完了</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="e-contract">見積・請負金額（税抜・円） *</label>
                <input type="number" id="e-contract" class="form-input" min="0" step="10000" required value="${d.contractAmount}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="e-handover">引渡予定日</label>
                <input type="date" id="e-handover" class="form-input" value="${escapeHtml(d.handoverDate)}" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="e-material">実行予算：材料・建材費（円）</label>
                <input type="number" id="e-material" class="form-input" min="0" step="10000" value="${d.materialCost}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="e-subcontract">実行予算：協力業者外注費（円）</label>
                <input type="number" id="e-subcontract" class="form-input" min="0" step="10000" value="${d.subcontractCost}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="e-other">実行予算：現場諸経費・産廃費等（円）</label>
              <input type="number" id="e-other" class="form-input" min="0" step="10000" value="${d.otherCost}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="e-notes">見積条件・原価メモ</label>
              <textarea id="e-notes" class="form-textarea" placeholder="追加工事の注意点や価格交渉のメモ">${escapeHtml(d.notes)}</textarea>
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">${isEditing ? "実行予算を更新する" : "案件・実行予算を登録する"}</button>
              <button type="button" class="btn" id="btn-clear-est">入力クリア</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">原価率・粗利率 リアルタイム試算</h2>
              <p class="card-subtitle">工務店の利益目安（粗利率25%前後）と照合して、着工前に赤字リスクを防ぎます。</p>
            </div>
          </div>

          <div id="live-calc-box" class="calc-summary">
            ${renderCalcSummaryInner(calc)}
          </div>
        </div>
      </div>
    `

    const syncEstimate = () => {
      state.estimateDraft.name = document.getElementById("e-name").value
      state.estimateDraft.customer = document.getElementById("e-customer").value
      state.estimateDraft.category = document.getElementById("e-category").value
      state.estimateDraft.manager = document.getElementById("e-manager").value
      state.estimateDraft.status = document.getElementById("e-status").value
      state.estimateDraft.contractAmount = Number(document.getElementById("e-contract").value) || 0
      state.estimateDraft.materialCost = Number(document.getElementById("e-material").value) || 0
      state.estimateDraft.subcontractCost =
        Number(document.getElementById("e-subcontract").value) || 0
      state.estimateDraft.otherCost = Number(document.getElementById("e-other").value) || 0
      state.estimateDraft.handoverDate = document.getElementById("e-handover").value
      state.estimateDraft.notes = document.getElementById("e-notes").value
      const box = document.getElementById("live-calc-box")
      if (box) box.innerHTML = renderCalcSummaryInner(calcProjectProfit(state.estimateDraft))
    }

    ;[
      "e-name",
      "e-customer",
      "e-category",
      "e-manager",
      "e-status",
      "e-contract",
      "e-material",
      "e-subcontract",
      "e-other",
      "e-handover",
      "e-notes",
    ].forEach((id) => {
      const el = document.getElementById(id)
      el.addEventListener("input", syncEstimate)
      el.addEventListener("change", syncEstimate)
    })

    const cancelBtn = document.getElementById("btn-cancel-est")
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        resetEstimateDraft()
        renderEstimateTab()
      })
    }

    document.getElementById("btn-clear-est").addEventListener("click", () => {
      resetEstimateDraft()
      renderEstimateTab()
    })

    document.getElementById("estimate-form").addEventListener("submit", (e) => {
      e.preventDefault()
      syncEstimate()
      const payload = {
        ...state.estimateDraft,
        name: state.estimateDraft.name.trim(),
        customer: state.estimateDraft.customer.trim(),
        manager: state.estimateDraft.manager.trim() || "工務担当",
        notes: state.estimateDraft.notes.trim(),
      }
      if (!payload.name || !payload.customer) {
        showToast("案件名と施主名を入力してください。")
        return
      }
      if (payload.id) {
        state.projects = state.projects.map((p) => (p.id === payload.id ? payload : p))
        showToast(`案件「${payload.name}」の実行予算を更新しました`)
      } else {
        payload.id = `AP-${state.projects.length + 201}-${Date.now().toString().slice(-2)}`
        state.projects.unshift(payload)
        showToast(`案件「${payload.name}」を登録しました`)
      }
      resetEstimateDraft()
      persistState()
      switchTab("dashboard")
    })
  }

  function renderCalcSummaryInner(calc) {
    const taxIncluded = Math.round(calc.contract * 1.1)
    const statusMsg =
      calc.profitRate >= 25
        ? "✅ 目標粗利率（25%以上）をクリアしています"
        : calc.profitRate >= 20
          ? "🟡 標準水準（20〜24%）。追加工事の原価管理にご注意ください"
          : "⚠️ 粗利率20%未満です。見積単価または外注条件の再確認を推奨します"

    return `
      <div class="calc-row">
        <span>見積・請負金額（税抜）</span>
        <strong>${formatYen(calc.contract)}</strong>
      </div>
      <div class="calc-row">
        <span>参考：税込請負金額（10%）</span>
        <span>${formatYen(taxIncluded)}</span>
      </div>
      <div class="calc-row">
        <span>実行予算合計（材料＋外注＋経費）</span>
        <strong>${formatYen(calc.budget)}</strong>
      </div>
      <div class="calc-row">
        <span>見込粗利額</span>
        <span class="calc-big" style="color:${calc.grossProfit < 0 ? "var(--danger)" : "var(--success)"};">${formatYen(calc.grossProfit)}</span>
      </div>
      <div class="calc-row">
        <span>原価率</span>
        <strong>${calc.costRate.toFixed(1)}%</strong>
      </div>
      <div class="calc-row">
        <span>粗利率</span>
        <span class="calc-big" style="color:${calc.profitRate < 20 ? "var(--danger)" : "var(--primary)"};">${calc.profitRate.toFixed(1)}%</span>
      </div>
      <div style="font-size:0.81rem;font-weight:700;margin-top:4px;">${statusMsg}</div>
    `
  }

  // Tab 3: Subcontractor Orders & Payment Schedule
  function renderPaymentsTab() {
    const panel = document.getElementById("tab-payments")
    const pf = state.payFilter
    const list = state.payments.filter((p) => (pf === "all" ? true : p.status === pf))

    const totalOrdered = state.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
    const unpaid = state.payments
      .filter((p) => p.status !== "paid")
      .reduce((s, p) => s + (Number(p.amount) || 0), 0)
    const paid = state.payments
      .filter((p) => p.status === "paid")
      .reduce((s, p) => s + (Number(p.amount) || 0), 0)

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">発注総額</div>
          <div class="kpi-value primary">${formatYen(totalOrdered)}</div>
          <div class="kpi-sub">${state.payments.length}件の発注</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">今後の支払予定額</div>
          <div class="kpi-value danger">${formatYen(unpaid)}</div>
          <div class="kpi-sub">発注済＋検収済</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">支払済合計</div>
          <div class="kpi-value success">${formatYen(paid)}</div>
          <div class="kpi-sub">精算完了分</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">検収済（支払待ち）</div>
          <div class="kpi-value accent">${state.payments.filter((p) => p.status === "inspected").length}件</div>
          <div class="kpi-sub">振込準備対象</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">発注先・支払予定一覧</h2>
            <p class="card-subtitle">協力業者ごとの発注金額・支払期日・検収ステータスを管理できます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm ${pf === "all" ? "btn-primary" : ""}" data-pf="all">すべて</button>
            <button type="button" class="btn btn-sm ${pf === "ordered" ? "btn-primary" : ""}" data-pf="ordered">発注済</button>
            <button type="button" class="btn btn-sm ${pf === "inspected" ? "btn-primary" : ""}" data-pf="inspected">検収済</button>
            <button type="button" class="btn btn-sm ${pf === "paid" ? "btn-primary" : ""}" data-pf="paid">支払済</button>
            <button type="button" class="btn btn-accent btn-sm" id="btn-add-payment">＋ 発注予定を追加</button>
          </div>
        </div>

        ${
          list.length === 0
            ? `<div class="empty-state"><h3>該当する発注・支払予定がありません</h3><p>条件を切り替えるか、「発注予定を追加」から登録してください。</p></div>`
            : `
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>支払予定日</th>
                  <th>協力業者名 / 工種</th>
                  <th>対象案件</th>
                  <th class="num-col">発注金額</th>
                  <th>ステータス</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${list
                  .map((pay) => {
                    const st = PAY_STATUS[pay.status] || PAY_STATUS.ordered
                    return `
                      <tr>
                        <td style="white-space:nowrap;"><strong>${escapeHtml(pay.dueDate)}</strong></td>
                        <td>
                          <strong>${escapeHtml(pay.vendor)}</strong><br />
                          <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(pay.trade)}</span>
                        </td>
                        <td>${escapeHtml(pay.projectName)}</td>
                        <td class="num-col"><strong>${formatYen(pay.amount)}</strong></td>
                        <td><span class="badge ${st.badgeClass}">${st.label}</span></td>
                        <td>
                          <div class="btn-row">
                            <button type="button" class="btn btn-sm" data-pay-action="cycle" data-id="${escapeHtml(pay.id)}">状態更新</button>
                            <button type="button" class="btn btn-sm btn-danger" data-pay-action="delete" data-id="${escapeHtml(pay.id)}">削除</button>
                          </div>
                        </td>
                      </tr>
                    `
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        }
      </div>
    `

    panel.querySelectorAll("button[data-pf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.payFilter = btn.getAttribute("data-pf")
        persistState()
        renderPaymentsTab()
      })
    })

    document.getElementById("btn-add-payment").addEventListener("click", openPaymentModal)

    panel.querySelectorAll("button[data-pay-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-pay-action")
        const id = btn.getAttribute("data-id")
        const target = state.payments.find((p) => p.id === id)
        if (!target) return
        if (action === "cycle") {
          const order = ["ordered", "inspected", "paid"]
          const next = order[(order.indexOf(target.status) + 1) % order.length]
          state.payments = state.payments.map((p) => (p.id === id ? { ...p, status: next } : p))
          persistState()
          renderPaymentsTab()
          showToast(`「${target.vendor}」を${PAY_STATUS[next].label}へ更新しました`)
        } else if (action === "delete") {
          if (
            !window.confirm(
              `発注「${target.vendor}（${formatYen(target.amount)}）」を削除しますか？`,
            )
          )
            return
          state.payments = state.payments.filter((p) => p.id !== id)
          persistState()
          renderPaymentsTab()
          showToast("発注予定を削除しました")
        }
      })
    })
  }

  function openPaymentModal() {
    const root = document.getElementById("modal-root")
    const projOptions = state.projects
      .map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`)
      .join("")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">発注先・支払予定を追加</h3>
          <button type="button" class="modal-close" id="m-close" aria-label="閉じる">×</button>
        </div>
        <form id="m-pay-form">
          <div class="form-group">
            <label class="form-label" for="mp-project">対象案件 *</label>
            <select id="mp-project" class="form-select">${projOptions || `<option value="共通現場">共通現場</option>`}</select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mp-vendor">協力業者・仕入先名 *</label>
              <input type="text" id="mp-vendor" class="form-input" required placeholder="例：株式会社〇〇設備" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mp-trade">工種・発注内容 *</label>
              <input type="text" id="mp-trade" class="form-input" required placeholder="例：給排水設備工事" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mp-amount">発注金額（円） *</label>
              <input type="number" id="mp-amount" class="form-input" min="0" step="1000" required value="500000" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mp-due">支払予定日 *</label>
              <input type="date" id="mp-due" class="form-input" required value="${new Date().toISOString().slice(0, 10)}" />
            </div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="m-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">追加する</button>
          </div>
        </form>
      </div>
    `
    root.classList.remove("hidden")
    const close = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("m-close").addEventListener("click", close)
    document.getElementById("m-cancel").addEventListener("click", close)
    document.getElementById("m-pay-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const projectName = document.getElementById("mp-project").value
      const vendor = document.getElementById("mp-vendor").value.trim()
      const trade = document.getElementById("mp-trade").value.trim()
      const amount = Math.max(0, Number(document.getElementById("mp-amount").value) || 0)
      const dueDate = document.getElementById("mp-due").value
      if (!vendor || !trade) return
      state.payments.unshift({
        id: `PAY-${Date.now().toString().slice(-4)}`,
        projectId: "",
        projectName,
        vendor,
        trade,
        amount,
        dueDate,
        status: "ordered",
      })
      persistState()
      close()
      renderPaymentsTab()
      showToast(`「${vendor}」への支払予定を追加しました`)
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
            案件・粗利一覧、または発注先・支払予定一覧をUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">案件・粗利CSVを出力</button>
            <button type="button" class="btn btn-sm" id="btn-export-pay-csv">支払予定CSVを出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            全案件・実行予算・発注支払予定をまとめてJSON形式で保存・復元できます。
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
            日本の工務店サンプルデータ6件を復元するか、全案件・支払データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "案件ID",
        "案件名",
        "施主名",
        "工事区分",
        "担当者",
        "ステータス",
        "請負金額",
        "材料費",
        "外注費",
        "諸経費",
        "実行予算計",
        "見込粗利額",
        "原価率(%)",
        "粗利率(%)",
        "引渡予定日",
        "備考",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.projects.map((p) => {
        const m = calcProjectProfit(p)
        return [
          p.id,
          p.name,
          p.customer,
          p.category,
          p.manager,
          (PROJECT_STATUS[p.status] && PROJECT_STATUS[p.status].label) || p.status,
          m.contract,
          p.materialCost,
          p.subcontractCost,
          p.otherCost,
          m.budget,
          m.grossProfit,
          m.costRate.toFixed(1),
          m.profitRate.toFixed(1),
          p.handoverDate,
          p.notes,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`aippear-daitai-projects-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("案件・粗利CSVをダウンロードしました")
    })

    document.getElementById("btn-export-pay-csv").addEventListener("click", () => {
      const headers = [
        "発注ID",
        "支払予定日",
        "協力業者名",
        "工種",
        "対象案件",
        "発注金額",
        "ステータス",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.payments.map((pay) => [
        pay.id,
        pay.dueDate,
        pay.vendor,
        pay.trade,
        pay.projectName,
        pay.amount,
        (PAY_STATUS[pay.status] && PAY_STATUS[pay.status].label) || pay.status,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`aippear-daitai-payments-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("支払予定CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `aippear-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.projects)) {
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
      if (!window.confirm("現在の案件・支払データをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全案件・支払データを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.projects = []
      state.payments = []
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
    if (tabName === "estimate") renderEstimateTab()
    if (tabName === "payments") renderPaymentsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderDashboardTab()
    renderEstimateTab()
    renderPaymentsTab()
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
