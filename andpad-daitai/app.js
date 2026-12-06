;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_andpad_daitai_v1"
  const FS_DB_NAME = "andpad-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "andpad-daitai-data.json"

  const STATUS_META = {
    active: { label: "施工中", badgeClass: "badge-active" },
    plan: { label: "着工準備", badgeClass: "badge-plan" },
    delay: { label: "遅延・要注意", badgeClass: "badge-delay" },
    done: { label: "完工・引渡済", badgeClass: "badge-done" },
  }

  const INSPECTION_ITEMS = [
    { key: "scaffold", label: "足場・安全帯点検" },
    { key: "rebar", label: "配筋・構造金物確認" },
    { key: "waterproof", label: "防水・雨仕舞い確認" },
    { key: "protection", label: "養生・資材整頓" },
    { key: "neighbor", label: "近隣配慮・車両マナー" },
    { key: "quality", label: "図面寸法・仕上確認" },
  ]

  function createSampleProjects() {
    return [
      {
        id: "ap-1",
        code: "KJ-2026-014",
        name: "名古屋市千種区 佐藤様邸 新築木造2階建工事",
        client: "佐藤 健一 様",
        address: "愛知県名古屋市千種区覚王山通3-12",
        category: "新築戸建",
        manager: "山田 誠（現場監督）",
        startDate: "2026-09-01",
        endDate: "2027-01-25",
        progress: 68,
        status: "active",
        contractManYen: 3480,
        notes: "上棟・断熱検査完了。来週より外壁サイディング施工と内部ボード貼りへ移行。",
      },
      {
        id: "ap-2",
        code: "KJ-2026-019",
        name: "岡崎市明大寺町 医療クリニック内装改修工事",
        client: "医療法人明和会",
        address: "愛知県岡崎市明大寺町字川端18",
        category: "店舗・施設改修",
        manager: "高橋 健太（現場監督）",
        startDate: "2026-10-15",
        endDate: "2026-12-20",
        progress: 82,
        status: "active",
        contractManYen: 1950,
        notes: "待合室造作カウンター設置済。医療機器搬入前の消防検査を12/14に予定。",
      },
      {
        id: "ap-3",
        code: "KJ-2026-022",
        name: "一宮市大和町 グランドハイツ大規模外壁修繕",
        client: "グランドハイツ管理組合",
        address: "愛知県一宮市大和町宮地花池45",
        category: "外壁・防水修繕",
        manager: "鈴木 達也（現場監督）",
        startDate: "2026-10-01",
        endDate: "2027-02-10",
        progress: 45,
        status: "delay",
        contractManYen: 4200,
        notes: "雨天順延でシーリング打替えが3日遅れ。今週末に職長増員でリカバリ予定。",
      },
      {
        id: "ap-4",
        code: "KJ-2026-025",
        name: "春日井市勝川町 物流倉庫スレート屋根カバー工事",
        client: "東海ロジスティクス株式会社",
        address: "愛知県春日井市勝川町2-88",
        category: "工場・倉庫改修",
        manager: "伊藤 剛（現場監督）",
        startDate: "2026-11-10",
        endDate: "2026-12-28",
        progress: 55,
        status: "active",
        contractManYen: 2680,
        notes: "稼働中倉庫のため搬入トラック動線と安全誘導員2名を常駐配置。",
      },
      {
        id: "ap-5",
        code: "KJ-2026-028",
        name: "豊田市挙母町 中村様邸 耐震補強・LDKリノベーション",
        client: "中村 雅子 様",
        address: "愛知県豊田市挙母町4-5",
        category: "住宅リフォーム",
        manager: "山田 誠（現場監督）",
        startDate: "2026-12-15",
        endDate: "2027-03-05",
        progress: 15,
        status: "plan",
        contractManYen: 1320,
        notes: "近隣挨拶と仮設トイレ手配完了。12/15解体着工、補助金申請書類確認中。",
      },
      {
        id: "ap-6",
        code: "KJ-2026-009",
        name: "名古屋市名東区 ベーカリーカフェ新装工事",
        client: "株式会社コナヤフード",
        address: "愛知県名古屋市名東区藤が丘112",
        category: "店舗・施設改修",
        manager: "高橋 健太（現場監督）",
        startDate: "2026-08-20",
        endDate: "2026-11-25",
        progress: 100,
        status: "done",
        contractManYen: 1640,
        notes: "施主検査・是正3項目完了。11/25鍵引渡し完了、1ヶ月点検を12/25に設定。",
      },
    ]
  }

  function createSampleMilestones() {
    return [
      {
        id: "ms-1",
        projectId: "ap-1",
        title: "基礎配筋・コンクリート打設",
        trade: "基礎工事（丸山基礎）",
        startOffset: 0,
        span: 22,
        startDate: "2026-09-01",
        endDate: "2026-09-28",
        status: "done",
      },
      {
        id: "ms-2",
        projectId: "ap-1",
        title: "上棟・構造金物・中間検査",
        trade: "大工工事（加藤建工）",
        startOffset: 24,
        span: 24,
        startDate: "2026-10-02",
        endDate: "2026-10-30",
        status: "done",
      },
      {
        id: "ms-3",
        projectId: "ap-1",
        title: "外壁サイディング・防水仕上",
        trade: "外装工事（中部外装）",
        startOffset: 48,
        span: 26,
        startDate: "2026-11-05",
        endDate: "2026-12-18",
        status: "active",
      },
      {
        id: "ms-4",
        projectId: "ap-1",
        title: "内装クロス・設備機器取付・完了検査",
        trade: "内装・設備（東海内装）",
        startOffset: 74,
        span: 26,
        startDate: "2026-12-20",
        endDate: "2027-01-25",
        status: "plan",
      },
      {
        id: "ms-5",
        projectId: "ap-2",
        title: "LGS間仕切り・電気空調先行配線",
        trade: "電気空調（三河電設）",
        startOffset: 0,
        span: 42,
        startDate: "2026-10-15",
        endDate: "2026-11-12",
        status: "done",
      },
      {
        id: "ms-6",
        projectId: "ap-2",
        title: "造作家具・床シート・消防完了検査",
        trade: "内装仕上（東海内装）",
        startOffset: 44,
        span: 56,
        startDate: "2026-11-14",
        endDate: "2026-12-20",
        status: "active",
      },
      {
        id: "ms-7",
        projectId: "ap-3",
        title: "仮設足場組立・高圧洗浄",
        trade: "足場工事（尾張仮設）",
        startOffset: 0,
        span: 25,
        startDate: "2026-10-01",
        endDate: "2026-10-25",
        status: "done",
      },
      {
        id: "ms-8",
        projectId: "ap-3",
        title: "下地補修・シーリング打替え（3日遅延）",
        trade: "防水シール（愛知シール）",
        startOffset: 26,
        span: 34,
        startDate: "2026-10-28",
        endDate: "2026-12-14",
        status: "delay",
      },
    ]
  }

  function createSampleReports() {
    return [
      {
        id: "rp-1",
        projectId: "ap-1",
        date: "2026-12-06",
        weather: "晴れ",
        workers: 5,
        author: "山田 誠",
        summary: "北面・東面サイディング張り完了。窓廻り防水テープの納まりを全箇所写真記録。",
        checks: {
          scaffold: true,
          rebar: true,
          waterproof: true,
          protection: true,
          neighbor: true,
          quality: true,
        },
        issueCount: 0,
      },
      {
        id: "rp-2",
        projectId: "ap-3",
        date: "2026-12-05",
        weather: "曇り",
        workers: 7,
        author: "鈴木 達也",
        summary: "南面3〜4階バルコニーのシーリング撤去完了。旧塗膜浮き2箇所の追加補修を指示。",
        checks: {
          scaffold: true,
          rebar: false,
          waterproof: true,
          protection: true,
          neighbor: true,
          quality: false,
        },
        issueCount: 2,
      },
      {
        id: "rp-3",
        projectId: "ap-2",
        date: "2026-12-04",
        weather: "晴れ",
        workers: 6,
        author: "高橋 健太",
        summary: "診察室3室のクロス貼り完了。受付照明の調光テスト実施し施主確認OK。",
        checks: {
          scaffold: true,
          rebar: true,
          waterproof: true,
          protection: true,
          neighbor: true,
          quality: true,
        },
        issueCount: 0,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "projects",
      projects: createSampleProjects(),
      milestones: createSampleMilestones(),
      reports: createSampleReports(),
      filters: {
        query: "",
        status: "all",
        scheduleProjectId: "ap-1",
        reportProjectId: "all",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingProjectId = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        projects: Array.isArray(parsed.projects) ? parsed.projects : base.projects,
        milestones: Array.isArray(parsed.milestones) ? parsed.milestones : base.milestones,
        reports: Array.isArray(parsed.reports) ? parsed.reports : base.reports,
        filters: { ...base.filters, ...(parsed.filters || {}) },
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
          // Not created yet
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

  function getProjectName(projectId) {
    const found = state.projects.find((p) => p.id === projectId)
    return found ? found.name : "未割当案件"
  }

  // Tab 1: Projects
  function renderProjectsTab() {
    const panel = document.getElementById("tab-projects")
    const total = state.projects.length
    const activeCount = state.projects.filter(
      (p) => p.status === "active" || p.status === "delay",
    ).length
    const delayCount = state.projects.filter((p) => p.status === "delay").length
    const avgProgress = total
      ? Math.round(state.projects.reduce((s, p) => s + (Number(p.progress) || 0), 0) / total)
      : 0
    const totalIssues = state.reports.reduce((s, r) => s + (Number(r.issueCount) || 0), 0)

    const q = (state.filters.query || "").trim().toLowerCase()
    const st = state.filters.status || "all"

    const filtered = state.projects.filter((p) => {
      if (st !== "all" && p.status !== st) return false
      if (!q) return true
      return [p.code, p.name, p.client, p.address, p.manager, p.category, p.notes]
        .join(" ")
        .toLowerCase()
        .includes(q)
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働中の工事案件</div>
          <div class="kpi-value primary">${activeCount}件</div>
          <div class="kpi-sub">登録全 ${total}件中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">全案件 平均進捗率</div>
          <div class="kpi-value">${avgProgress}%</div>
          <div class="kpi-sub">工程実績ベース</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">遅延・要注意現場</div>
          <div class="kpi-value warning">${delayCount}件</div>
          <div class="kpi-sub">リカバリ確認対象</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">検査指摘・是正件数</div>
          <div class="kpi-value ${totalIssues === 0 ? "success" : "warning"}">${totalIssues}件</div>
          <div class="kpi-sub">日報記録 ${state.reports.length}件</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">工事案件・進捗一覧</h2>
            <p class="card-subtitle">現場ごとの工期・進捗率・担当監督を一元管理できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-project">＋ 工事案件を登録</button>
        </div>

        <div class="filter-bar">
          <input type="search" id="proj-search" class="form-input" placeholder="案件名・施主・住所・監督名で検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="proj-status-filter" class="form-select">
            <option value="all" ${st === "all" ? "selected" : ""}>全ステータス</option>
            <option value="active" ${st === "active" ? "selected" : ""}>施工中</option>
            <option value="delay" ${st === "delay" ? "selected" : ""}>遅延・要注意</option>
            <option value="plan" ${st === "plan" ? "selected" : ""}>着工準備</option>
            <option value="done" ${st === "done" ? "selected" : ""}>完工・引渡済</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する工事案件がありません</h3>
                <p>検索条件を変更するか、右上の「工事案件を登録」から追加してください。</p>
              </div>`
            : `<div class="item-list">
                ${filtered
                  .map((p) => {
                    const meta = STATUS_META[p.status] || STATUS_META.active
                    const fillClass =
                      p.status === "done" ? "done" : p.status === "delay" ? "delay" : ""
                    return `
                      <article class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="badge badge-neutral">${escapeHtml(p.code)}</span>
                            <h3 class="item-name">${escapeHtml(p.name)}</h3>
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                          </div>
                          <span class="badge badge-neutral">${escapeHtml(p.category)}</span>
                        </div>
                        <div class="item-meta">
                          <span>施主：<strong>${escapeHtml(p.client)}</strong></span>
                          <span>担当：<strong>${escapeHtml(p.manager)}</strong></span>
                          <span>工期：<strong>${escapeHtml(p.startDate)} 〜 ${escapeHtml(p.endDate)}</strong></span>
                          <span>請負額：<strong>${Number(p.contractManYen || 0).toLocaleString("ja-JP")}万円</strong></span>
                        </div>
                        <div class="progress-wrap">
                          <div class="progress-track">
                            <div class="progress-fill ${fillClass}" style="width:${Math.min(100, Math.max(0, Number(p.progress) || 0))}%"></div>
                          </div>
                          <span class="progress-pct">${Number(p.progress) || 0}%</span>
                        </div>
                        ${p.notes ? `<p class="item-notes">${escapeHtml(p.notes)}</p>` : ""}
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm" data-open-schedule="${p.id}">工程表を見る</button>
                          <button type="button" class="btn btn-sm" data-step-progress="${p.id}">進捗+10%</button>
                          <button type="button" class="btn btn-sm" data-edit-project="${p.id}">編集</button>
                          <button type="button" class="btn btn-sm btn-danger" data-delete-project="${p.id}">削除</button>
                        </div>
                      </article>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document
      .getElementById("btn-add-project")
      .addEventListener("click", () => openProjectModal(null))
    document.getElementById("proj-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      persistState()
      renderProjectsTab()
    })
    document.getElementById("proj-status-filter").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderProjectsTab()
    })

    panel.querySelectorAll("[data-open-schedule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.scheduleProjectId = btn.getAttribute("data-open-schedule")
        switchTab("schedule")
      })
    })

    panel.querySelectorAll("[data-step-progress]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-step-progress")
        const proj = state.projects.find((p) => p.id === id)
        if (!proj) return
        proj.progress = Math.min(100, (Number(proj.progress) || 0) + 10)
        if (proj.progress === 100) proj.status = "done"
        persistState()
        renderProjectsTab()
        showToast(`進捗を ${proj.progress}% に更新しました`)
      })
    })

    panel.querySelectorAll("[data-edit-project]").forEach((btn) => {
      btn.addEventListener("click", () => openProjectModal(btn.getAttribute("data-edit-project")))
    })

    panel.querySelectorAll("[data-delete-project]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-project")
        const proj = state.projects.find((p) => p.id === id)
        if (!proj) return
        if (!window.confirm(`「${proj.name}」を削除しますか？`)) return
        state.projects = state.projects.filter((p) => p.id !== id)
        state.milestones = state.milestones.filter((m) => m.projectId !== id)
        persistState()
        renderAll()
        showToast("工事案件を削除しました")
      })
    })
  }

  function openProjectModal(projectId) {
    editingProjectId = projectId
    const p = projectId
      ? state.projects.find((x) => x.id === projectId)
      : {
          code: `KJ-2026-0${state.projects.length + 30}`,
          name: "",
          client: "",
          address: "",
          category: "新築戸建",
          manager: "山田 誠（現場監督）",
          startDate: "2026-12-10",
          endDate: "2027-03-20",
          progress: 0,
          status: "plan",
          contractManYen: 1500,
          notes: "",
        }
    if (!p) return

    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${projectId ? "工事案件を編集" : "工事案件を新規登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="project-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-code">工事番号</label>
              <input id="m-code" class="form-input" required value="${escapeHtml(p.code)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-category">工事区分</label>
              <select id="m-category" class="form-select">
                ${[
                  "新築戸建",
                  "住宅リフォーム",
                  "店舗・施設改修",
                  "外壁・防水修繕",
                  "工場・倉庫改修",
                ]
                  .map(
                    (c) =>
                      `<option value="${c}" ${p.category === c ? "selected" : ""}>${c}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-name">工事案件名</label>
            <input id="m-name" class="form-input" required placeholder="例：名古屋市緑区 田中様邸 新築工事" value="${escapeHtml(p.name)}" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-client">施主・発注者</label>
              <input id="m-client" class="form-input" required value="${escapeHtml(p.client)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-manager">担当監督</label>
              <input id="m-manager" class="form-input" required value="${escapeHtml(p.manager)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-address">現場住所</label>
            <input id="m-address" class="form-input" value="${escapeHtml(p.address)}" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-start">着工日</label>
              <input id="m-start" type="date" class="form-input" value="${escapeHtml(p.startDate)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-end">完工予定日</label>
              <input id="m-end" type="date" class="form-input" value="${escapeHtml(p.endDate)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-status">ステータス</label>
              <select id="m-status" class="form-select">
                <option value="plan" ${p.status === "plan" ? "selected" : ""}>着工準備</option>
                <option value="active" ${p.status === "active" ? "selected" : ""}>施工中</option>
                <option value="delay" ${p.status === "delay" ? "selected" : ""}>遅延・要注意</option>
                <option value="done" ${p.status === "done" ? "selected" : ""}>完工・引渡済</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-progress">進捗率（%）</label>
              <input id="m-progress" type="number" min="0" max="100" class="form-input" value="${Number(p.progress) || 0}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-amount">請負金額（万円）</label>
            <input id="m-amount" type="number" min="0" class="form-input" value="${Number(p.contractManYen) || 0}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-notes">現場申し送り・メモ</label>
            <textarea id="m-notes" class="form-textarea">${escapeHtml(p.notes)}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存する</button>
          </div>
        </form>
      </div>
    `

    const close = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
      editingProjectId = null
    }
    document.getElementById("modal-close-btn").addEventListener("click", close)
    document.getElementById("modal-cancel-btn").addEventListener("click", close)
    root.onclick = (e) => {
      if (e.target === root) close()
    }

    document.getElementById("project-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editingProjectId || `ap-${Date.now()}`,
        code: document.getElementById("m-code").value.trim(),
        category: document.getElementById("m-category").value,
        name: document.getElementById("m-name").value.trim(),
        client: document.getElementById("m-client").value.trim(),
        manager: document.getElementById("m-manager").value.trim(),
        address: document.getElementById("m-address").value.trim(),
        startDate: document.getElementById("m-start").value,
        endDate: document.getElementById("m-end").value,
        status: document.getElementById("m-status").value,
        progress: Math.min(
          100,
          Math.max(0, Number(document.getElementById("m-progress").value) || 0),
        ),
        contractManYen: Math.max(0, Number(document.getElementById("m-amount").value) || 0),
        notes: document.getElementById("m-notes").value.trim(),
      }
      if (editingProjectId) {
        state.projects = state.projects.map((item) =>
          item.id === editingProjectId ? payload : item,
        )
        showToast("工事案件を更新しました")
      } else {
        state.projects.unshift(payload)
        showToast("工事案件を登録しました")
      }
      close()
      persistState()
      renderAll()
    })
  }

  // Tab 2: Schedule & Milestones (CSS Gantt-style)
  function renderScheduleTab() {
    const panel = document.getElementById("tab-schedule")
    const selectedPid = state.filters.scheduleProjectId || "all"
    const visibleMilestones =
      selectedPid === "all"
        ? state.milestones
        : state.milestones.filter((m) => m.projectId === selectedPid)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">マイルストーンを追加</h2>
              <p class="card-subtitle">工種ごとの開始位置・期間を登録すると右側の工程バーへ反映されます。</p>
            </div>
          </div>
          <form id="milestone-form">
            <div class="form-group">
              <label class="form-label" for="ms-project">対象工事案件</label>
              <select id="ms-project" class="form-select" required>
                ${state.projects
                  .map(
                    (p) =>
                      `<option value="${p.id}" ${p.id === selectedPid ? "selected" : ""}>${escapeHtml(p.code)} ${escapeHtml(p.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ms-title">工程・マイルストーン名</label>
              <input id="ms-title" class="form-input" required placeholder="例：木工事・造作建具取付" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ms-trade">担当工種・協力業者</label>
              <input id="ms-trade" class="form-input" required placeholder="例：大工工事（加藤建工）" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ms-start">開始日</label>
                <input id="ms-start" type="date" class="form-input" value="2026-12-10" />
              </div>
              <div class="form-group">
                <label class="form-label" for="ms-end">終了日</label>
                <input id="ms-end" type="date" class="form-input" value="2026-12-25" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ms-offset">工程バー開始位置（0〜80%）</label>
                <input id="ms-offset" type="number" min="0" max="80" class="form-input" value="30" />
              </div>
              <div class="form-group">
                <label class="form-label" for="ms-span">工程バー長さ（10〜100%）</label>
                <input id="ms-span" type="number" min="10" max="100" class="form-input" value="30" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="ms-status">ステータス</label>
              <select id="ms-status" class="form-select">
                <option value="plan">予定</option>
                <option value="active">施工中</option>
                <option value="delay">遅延・要注意</option>
                <option value="done">完了</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary">工程を追加する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">工程表ガントビュー</h2>
              <p class="card-subtitle">工程のステータスをクリックで切り替え、工期全体の遅れを可視化します。</p>
            </div>
            <select id="schedule-filter-project" class="form-select" style="max-width:260px;">
              <option value="all" ${selectedPid === "all" ? "selected" : ""}>全案件の工程を表示</option>
              ${state.projects
                .map(
                  (p) =>
                    `<option value="${p.id}" ${selectedPid === p.id ? "selected" : ""}>${escapeHtml(p.code)} ${escapeHtml(p.name)}</option>`,
                )
                .join("")}
            </select>
          </div>

          <div class="gantt-axis">
            <span>着工（0%）</span>
            <span>中間検査（50%）</span>
            <span>完工・引渡（100%）</span>
          </div>

          ${
            visibleMilestones.length === 0
              ? `<div class="empty-state" style="margin-top:12px;">
                  <h3>登録された工程がありません</h3>
                  <p>左側のフォームから工程・マイルストーンを追加してください。</p>
                </div>`
              : `<div class="gantt-list" style="margin-top:10px;">
                  ${visibleMilestones
                    .map((m) => {
                      const meta = STATUS_META[m.status] || STATUS_META.plan
                      const left = Math.min(85, Math.max(0, Number(m.startOffset) || 0))
                      const width = Math.min(100 - left, Math.max(12, Number(m.span) || 20))
                      return `
                        <div class="gantt-row">
                          <div class="gantt-row-head">
                            <div class="item-title-wrap">
                              <strong>${escapeHtml(m.title)}</strong>
                              <span class="badge ${meta.badgeClass}">${meta.label}</span>
                            </div>
                            <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(m.startDate)} 〜 ${escapeHtml(m.endDate)}</span>
                          </div>
                          <div style="font-size:0.78rem;color:var(--text-muted);">
                            案件：${escapeHtml(getProjectName(m.projectId))} ／ 担当：${escapeHtml(m.trade)}
                          </div>
                          <div class="gantt-timeline">
                            <div class="gantt-bar ${m.status}" style="left:${left}%;width:${width}%;">
                              ${escapeHtml(m.title)}
                            </div>
                          </div>
                          <div class="item-actions">
                            <button type="button" class="btn btn-sm" data-cycle-ms="${m.id}">ステータス切替</button>
                            <button type="button" class="btn btn-sm btn-danger" data-delete-ms="${m.id}">削除</button>
                          </div>
                        </div>
                      `
                    })
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `

    document.getElementById("schedule-filter-project").addEventListener("change", (e) => {
      state.filters.scheduleProjectId = e.target.value
      persistState()
      renderScheduleTab()
    })

    const form = document.getElementById("milestone-form")
    form.addEventListener("submit", (e) => {
      e.preventDefault()
      const projectId = document.getElementById("ms-project").value
      if (!projectId) {
        showToast("先に対象の工事案件を登録してください")
        return
      }
      state.milestones.push({
        id: `ms-${Date.now()}`,
        projectId,
        title: document.getElementById("ms-title").value.trim(),
        trade: document.getElementById("ms-trade").value.trim(),
        startDate: document.getElementById("ms-start").value,
        endDate: document.getElementById("ms-end").value,
        startOffset: Number(document.getElementById("ms-offset").value) || 0,
        span: Number(document.getElementById("ms-span").value) || 20,
        status: document.getElementById("ms-status").value,
      })
      state.filters.scheduleProjectId = projectId
      persistState()
      renderScheduleTab()
      showToast("工程・マイルストーンを追加しました")
    })

    panel.querySelectorAll("[data-cycle-ms]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = ["plan", "active", "delay", "done"]
        const m = state.milestones.find((x) => x.id === btn.getAttribute("data-cycle-ms"))
        if (!m) return
        const idx = order.indexOf(m.status)
        m.status = order[(idx + 1) % order.length]
        persistState()
        renderScheduleTab()
        showToast(`工程ステータスを「${STATUS_META[m.status].label}」に変更しました`)
      })
    })

    panel.querySelectorAll("[data-delete-ms]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-ms")
        state.milestones = state.milestones.filter((x) => x.id !== id)
        persistState()
        renderScheduleTab()
        showToast("工程を削除しました")
      })
    })
  }

  // Tab 3: Daily Site Reports & Inspection Checks
  function renderReportsTab() {
    const panel = document.getElementById("tab-reports")
    const filterPid = state.filters.reportProjectId || "all"
    const visibleReports =
      filterPid === "all" ? state.reports : state.reports.filter((r) => r.projectId === filterPid)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">現場日報・検査チェック登録</h2>
              <p class="card-subtitle">当日の入場人数・施工実績と安全・品質検査チェックを記録します。</p>
            </div>
          </div>
          <form id="report-form">
            <div class="form-group">
              <label class="form-label" for="rp-project">対象現場</label>
              <select id="rp-project" class="form-select" required>
                ${state.projects
                  .map(
                    (p) =>
                      `<option value="${p.id}">${escapeHtml(p.code)} ${escapeHtml(p.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="rp-date">作業日</label>
                <input id="rp-date" type="date" class="form-input" value="${new Date().toISOString().slice(0, 10)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="rp-weather">天候</label>
                <select id="rp-weather" class="form-select">
                  <option value="晴れ">晴れ</option>
                  <option value="曇り">曇り</option>
                  <option value="雨">雨</option>
                  <option value="強風">強風</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="rp-workers">入場職人人数</label>
                <input id="rp-workers" type="number" min="1" max="100" class="form-input" value="4" />
              </div>
              <div class="form-group">
                <label class="form-label" for="rp-issues">指摘・是正件数</label>
                <input id="rp-issues" type="number" min="0" max="50" class="form-input" value="0" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="rp-author">報告者</label>
              <input id="rp-author" class="form-input" required value="山田 誠" />
            </div>
            <div class="form-group">
              <label class="form-label">安全・品質検査チェック（合格項目にチェック）</label>
              <div class="check-grid">
                ${INSPECTION_ITEMS.map(
                  (item) => `
                  <label class="check-card checked">
                    <input type="checkbox" name="rp-check" value="${item.key}" checked />
                    <span>${escapeHtml(item.label)}</span>
                  </label>
                `,
                ).join("")}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="rp-summary">作業内容・検査所見</label>
              <textarea id="rp-summary" class="form-textarea" required placeholder="本日の施工内容、明日の搬入予定、是正指示などを記入..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">日報・検査を登録する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">登録済み 現場日報・検査履歴</h2>
              <p class="card-subtitle">全 ${visibleReports.length}件の日報・検査記録を表示中</p>
            </div>
            <select id="report-filter-project" class="form-select" style="max-width:240px;">
              <option value="all" ${filterPid === "all" ? "selected" : ""}>全現場の日報</option>
              ${state.projects
                .map(
                  (p) =>
                    `<option value="${p.id}" ${filterPid === p.id ? "selected" : ""}>${escapeHtml(p.code)} ${escapeHtml(p.name)}</option>`,
                )
                .join("")}
            </select>
          </div>

          ${
            visibleReports.length === 0
              ? `<div class="empty-state"><h3>日報がまだありません</h3><p>左のフォームから最初の日報・検査結果を登録してください。</p></div>`
              : `<div class="item-list">
                  ${visibleReports
                    .map((r) => {
                      const passedCount = INSPECTION_ITEMS.filter(
                        (it) => r.checks && r.checks[it.key],
                      ).length
                      return `
                        <article class="item-card">
                          <div class="item-top">
                            <div class="item-title-wrap">
                              <span class="badge badge-neutral">${escapeHtml(r.date)}</span>
                              <h3 class="item-name">${escapeHtml(getProjectName(r.projectId))}</h3>
                            </div>
                            <span class="badge ${Number(r.issueCount) > 0 ? "badge-delay" : "badge-done"}">
                              ${Number(r.issueCount) > 0 ? `指摘 ${r.issueCount}件` : "指摘なし"}
                            </span>
                          </div>
                          <div class="item-meta">
                            <span>報告者：<strong>${escapeHtml(r.author)}</strong></span>
                            <span>天候：<strong>${escapeHtml(r.weather)}</strong></span>
                            <span>入場：<strong>${Number(r.workers) || 0}名</strong></span>
                            <span>検査合格：<strong>${passedCount}/${INSPECTION_ITEMS.length}項目</strong></span>
                          </div>
                          <p class="item-notes">${escapeHtml(r.summary)}</p>
                          <div class="check-tags">
                            ${INSPECTION_ITEMS.map((it) => {
                              const ok = r.checks && r.checks[it.key]
                              return `<span class="check-tag ${ok ? "" : "ng"}">${ok ? "✓" : "!"} ${escapeHtml(it.label)}</span>`
                            }).join("")}
                          </div>
                          <div class="item-actions">
                            <button type="button" class="btn btn-sm btn-danger" data-delete-report="${r.id}">削除</button>
                          </div>
                        </article>
                      `
                    })
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `

    panel.querySelectorAll('input[name="rp-check"]').forEach((cb) => {
      cb.addEventListener("change", () => {
        cb.closest(".check-card").classList.toggle("checked", cb.checked)
      })
    })

    document.getElementById("report-filter-project").addEventListener("change", (e) => {
      state.filters.reportProjectId = e.target.value
      persistState()
      renderReportsTab()
    })

    document.getElementById("report-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const projectId = document.getElementById("rp-project").value
      if (!projectId) {
        showToast("先に対象現場を登録してください")
        return
      }
      const checks = {}
      panel.querySelectorAll('input[name="rp-check"]').forEach((cb) => {
        checks[cb.value] = cb.checked
      })
      state.reports.unshift({
        id: `rp-${Date.now()}`,
        projectId,
        date: document.getElementById("rp-date").value,
        weather: document.getElementById("rp-weather").value,
        workers: Number(document.getElementById("rp-workers").value) || 1,
        issueCount: Number(document.getElementById("rp-issues").value) || 0,
        author: document.getElementById("rp-author").value.trim(),
        summary: document.getElementById("rp-summary").value.trim(),
        checks,
      })
      persistState()
      renderAll()
      showToast("現場日報・検査チェックを登録しました")
    })

    panel.querySelectorAll("[data-delete-report]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-report")
        state.reports = state.reports.filter((r) => r.id !== id)
        persistState()
        renderAll()
        showToast("日報を削除しました")
      })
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
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）が使われます。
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
            工事案件一覧をExcelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">工事案件CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            工事案件・工程マイルストーン・現場日報の全データをJSON形式で保存・復元できます。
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
            日本の建設・工務店向けサンプル案件6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "工事番号",
        "案件名",
        "工事区分",
        "施主",
        "現場住所",
        "担当監督",
        "着工日",
        "完工予定日",
        "進捗率(%)",
        "ステータス",
        "請負額(万円)",
        "メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.projects.map((p) => [
        p.code,
        p.name,
        p.category,
        p.client,
        p.address,
        p.manager,
        p.startDate,
        p.endDate,
        p.progress,
        (STATUS_META[p.status] && STATUS_META[p.status].label) || p.status,
        p.contractManYen,
        p.notes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`andpad-daitai-projects-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("工事案件CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `andpad-daitai-backup-${stamp}.json`,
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
      if (!window.confirm("現在のデータをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている工事案件・工程・日報をすべて0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.projects = []
      state.milestones = []
      state.reports = []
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
    if (tabName === "projects") renderProjectsTab()
    if (tabName === "schedule") renderScheduleTab()
    if (tabName === "reports") renderReportsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderProjectsTab()
    renderScheduleTab()
    renderReportsTab()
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
