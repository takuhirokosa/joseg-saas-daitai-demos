;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_engage_daitai_v1"
  const FS_DB_NAME = "engage-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "engage-daitai-data.json"

  const JOB_STATUS_META = {
    open: { label: "公開中", badgeClass: "badge-open" },
    draft: { label: "下書き", badgeClass: "badge-draft" },
    closed: { label: "募集終了", badgeClass: "badge-closed" },
  }

  const APPLICANT_STAGES = [
    { key: "document", label: "書類選考", badgeClass: "badge-primary" },
    { key: "interview1", label: "一次面接", badgeClass: "badge-accent" },
    { key: "final", label: "最終面接", badgeClass: "badge-draft" },
    { key: "offer", label: "内定", badgeClass: "badge-open" },
    { key: "rejected", label: "見送り・辞退", badgeClass: "badge-danger" },
  ]

  function createSampleJobs() {
    return [
      {
        id: "job-1",
        company: "株式会社ミライ製作所",
        title: "法人営業（製造業向けDX提案）",
        employmentType: "正社員",
        salary: "月給 28万円〜38万円（年収420万〜560万円）",
        location: "愛知県名古屋市中区（ハイブリッド勤務）",
        remote: "週2日リモート可",
        status: "open",
        summary:
          "東海エリアの中小製造業向けに生産管理クラウドの導入提案を担当。既存顧客のフォローと新規問い合わせ対応が中心です。",
        requirements: "法人営業経験2年以上／普通自動車運転免許（AT限定可）",
        benefits: "社会保険完備、賞与年2回、リモートワーク手当、資格取得支援制度",
        updatedAt: "2026-12-01",
      },
      {
        id: "job-2",
        company: "株式会社ミライ製作所",
        title: "Webマーケター（自社採用・BtoB集客）",
        employmentType: "正社員",
        salary: "月給 30万円〜42万円（年収450万〜600万円）",
        location: "東京都渋谷区（フルリモート相談可）",
        remote: "週3日リモート可",
        status: "open",
        summary:
          "自社オウンドメディア・ウェビナー集客・広告運用の改善を主導。マーケティング責任者と連携しリード獲得単価の最適化を行います。",
        requirements: "BtoBマーケティングまたはWeb広告運用経験2年以上",
        benefits: "フレックスタイム制、PC支給、書籍購入補助、健康診断オプション補助",
        updatedAt: "2026-12-02",
      },
      {
        id: "job-3",
        company: "株式会社ミライ製作所",
        title: "総務・労務事務スタッフ（未経験歓迎）",
        employmentType: "契約社員",
        salary: "月給 23万円〜26万円（正社員登用あり）",
        location: "愛知県名古屋市中区（駅徒歩5分）",
        remote: "出社中心（月数回リモート可）",
        status: "open",
        summary:
          "勤怠集計、入退社手続き、備品管理、採用面接の日程調整などバックオフィス全般をサポートするポジションです。",
        requirements: "基本的なPC操作（Excel・スプレッドシート）／丁寧な事務処理ができる方",
        benefits: "残業月10時間以内、交通費全額支給、正社員登用実績あり",
        updatedAt: "2026-11-28",
      },
      {
        id: "job-4",
        company: "株式会社ミライ製作所",
        title: "フロントエンドエンジニア（React / TypeScript）",
        employmentType: "正社員",
        salary: "月給 38万円〜52万円（年収550万〜750万円）",
        location: "フルリモート（全国可）",
        remote: "フルリモート",
        status: "open",
        summary:
          "顧客向け管理画面のUI刷新・デザインシステム整備を担当。プロダクトマネージャーと近い距離で改善を回せます。",
        requirements: "TypeScript / React での実務開発経験3年以上",
        benefits: "フルフレックス、最新Mac支給、在宅環境整備一時金5万円",
        updatedAt: "2026-12-03",
      },
      {
        id: "job-5",
        company: "株式会社ミライ製作所",
        title: "カスタマーサクセス（導入オンボーディング）",
        employmentType: "正社員",
        salary: "月給 27万円〜35万円（年収400万〜500万円）",
        location: "大阪府大阪市北区（ハイブリッド勤務）",
        remote: "週2日リモート可",
        status: "draft",
        summary:
          "契約後の初期設定支援・操作説明会の実施・定着率改善を担当。顧客の声を開発チームへフィードバックします。",
        requirements: "無形商材の営業またはカスタマーサポート経験1年以上",
        benefits: "土日祝休み、年間休日125日、産休育休取得実績100%",
        updatedAt: "2026-12-04",
      },
      {
        id: "job-6",
        company: "株式会社ミライ製作所",
        title: "物流センター商品管理・出荷サポート",
        employmentType: "アルバイト・パート",
        salary: "時給 1,250円〜1,450円",
        location: "愛知県小牧市（車通勤OK）",
        remote: "出社のみ",
        status: "closed",
        summary:
          "ハンディ端末を使った検品・ピッキング・出荷ラベル作成を担当。週3日・1日5時間からシフト相談可能です。",
        requirements: "未経験歓迎／倉庫作業経験者は時給優遇",
        benefits: "駐車場完備、社会保険（法定基準）、作業服貸与",
        updatedAt: "2026-11-20",
      },
    ]
  }

  function createSampleApplicants() {
    return [
      {
        id: "app-1",
        name: "高橋 健太",
        jobId: "job-1",
        source: "自社採用ページ",
        stage: "final",
        appliedAt: "2026-11-24",
        rating: "A",
        note: "機械商社での法人営業5年。課題ヒアリング力が高く、一次面接評価は満点。12/10最終面接予定。",
      },
      {
        id: "app-2",
        name: "佐々木 美咲",
        jobId: "job-2",
        source: "engage無料枠",
        stage: "offer",
        appliedAt: "2026-11-18",
        rating: "A",
        note: "SaaS企業でウェビナー集客とSEOを3年経験。12/04に内定通知済、条件面談待ち。",
      },
      {
        id: "app-3",
        name: "中村 優子",
        jobId: "job-3",
        source: "Indeed連携",
        stage: "interview1",
        appliedAt: "2026-12-01",
        rating: "B",
        note: "労務事務2年経験。書類通過、12/09オンライン一次面接を確定。",
      },
      {
        id: "app-4",
        name: "小林 翔太",
        jobId: "job-4",
        source: "自社採用ページ",
        stage: "document",
        appliedAt: "2026-12-05",
        rating: "A",
        note: "GitHubポートフォリオ充実。React/Next.js実務4年。現場リーダーへ書類確認依頼中。",
      },
      {
        id: "app-5",
        name: "渡辺 大輔",
        jobId: "job-1",
        source: "ハローワーク併用",
        stage: "interview1",
        appliedAt: "2026-11-29",
        rating: "B",
        note: "ルート営業経験3年。DX提案への意欲が高く、一次面接で提案ロープレ実施予定。",
      },
      {
        id: "app-6",
        name: "伊藤 真由美",
        jobId: "job-3",
        source: "engage無料枠",
        stage: "rejected",
        appliedAt: "2026-11-22",
        rating: "C",
        note: "希望勤務時間と募集シフトが合わず、双方合意のうえ見送り。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "board",
      jobs: createSampleJobs(),
      applicants: createSampleApplicants(),
      jobFilter: {
        query: "",
        status: "all",
      },
      applicantFilter: {
        query: "",
        stage: "all",
        jobId: "all",
      },
      draftJob: {
        company: "株式会社ミライ製作所",
        title: "インサイドセールス（反響営業・未経験歓迎）",
        employmentType: "正社員",
        salary: "月給 26万円〜34万円（年収380万〜500万円）",
        location: "愛知県名古屋市中区（栄駅徒歩4分）",
        remote: "週2日リモート可",
        status: "open",
        summary:
          "資料請求やウェビナー参加企業へオンライン商談を設定する反響型のインサイドセールスです。飛び込み営業はありません。",
        requirements: "顧客折衝経験1年以上（販売・接客・営業など職種不問）",
        benefits: "完全週休2日制（土日祝）、賞与年2回、リモート手当、PC支給",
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
        jobs: Array.isArray(parsed.jobs) ? parsed.jobs : base.jobs,
        applicants: Array.isArray(parsed.applicants) ? parsed.applicants : base.applicants,
        jobFilter: { ...base.jobFilter, ...(parsed.jobFilter || {}) },
        applicantFilter: { ...base.applicantFilter, ...(parsed.applicantFilter || {}) },
        draftJob: { ...base.draftJob, ...(parsed.draftJob || {}) },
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
          if (parsed && Array.isArray(parsed.jobs)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // Not yet saved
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

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。")
      }
      document.body.removeChild(ta)
    }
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

  function getStageMeta(stageKey) {
    return APPLICANT_STAGES.find((s) => s.key === stageKey) || APPLICANT_STAGES[0]
  }

  function getJobTitle(jobId) {
    const job = state.jobs.find((j) => j.id === jobId)
    return job ? job.title : "（削除された求人）"
  }

  function getNextStageKey(current) {
    const order = ["document", "interview1", "final", "offer"]
    const idx = order.indexOf(current)
    if (idx === -1 || idx >= order.length - 1) return null
    return order[idx + 1]
  }

  // Tab 1: Job Board & Progress
  function renderBoardTab() {
    const panel = document.getElementById("tab-board")
    const openCount = state.jobs.filter((j) => j.status === "open").length
    const totalApplicants = state.applicants.length
    const inInterview = state.applicants.filter(
      (a) => a.stage === "interview1" || a.stage === "final",
    ).length
    const offerCount = state.applicants.filter((a) => a.stage === "offer").length

    const q = state.jobFilter.query.trim().toLowerCase()
    const filtered = state.jobs.filter((job) => {
      if (state.jobFilter.status !== "all" && job.status !== state.jobFilter.status) return false
      if (!q) return true
      return `${job.title} ${job.location} ${job.employmentType} ${job.salary}`
        .toLowerCase()
        .includes(q)
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">公開中の求人</div>
          <div class="kpi-value primary">${openCount}件</div>
          <div class="kpi-sub">全${state.jobs.length}件中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">総応募者数</div>
          <div class="kpi-value">${totalApplicants}名</div>
          <div class="kpi-sub">全求人合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">面接進行中</div>
          <div class="kpi-value accent">${inInterview}名</div>
          <div class="kpi-sub">一次・最終面接</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">内定獲得</div>
          <div class="kpi-value success">${offerCount}名</div>
          <div class="kpi-sub">内定承諾待ち含む</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">求人一覧＆応募進捗ボード</h2>
            <p class="card-subtitle">求人ごとの公開状態と応募フェーズ（書類→一次→最終→内定）を一覧管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-go-create">＋ 新規求人票を作成</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="job-search" class="form-input" value="${escapeHtml(state.jobFilter.query)}" placeholder="職種・勤務地・雇用形態で検索..." />
          <select id="job-status-filter" class="form-select">
            <option value="all" ${state.jobFilter.status === "all" ? "selected" : ""}>すべてのステータス</option>
            <option value="open" ${state.jobFilter.status === "open" ? "selected" : ""}>公開中</option>
            <option value="draft" ${state.jobFilter.status === "draft" ? "selected" : ""}>下書き</option>
            <option value="closed" ${state.jobFilter.status === "closed" ? "selected" : ""}>募集終了</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する求人がありません</h3>
                <p>検索条件を変更するか、新しい求人票を作成してください。</p>
                <button type="button" class="btn btn-primary btn-sm" id="btn-empty-create">新規求人票を作成</button>
              </div>`
            : `<div class="job-list">
                ${filtered
                  .map((job) => {
                    const meta = JOB_STATUS_META[job.status] || JOB_STATUS_META.draft
                    const apps = state.applicants.filter((a) => a.jobId === job.id)
                    const cDoc = apps.filter((a) => a.stage === "document").length
                    const cInt1 = apps.filter((a) => a.stage === "interview1").length
                    const cFinal = apps.filter((a) => a.stage === "final").length
                    const cOffer = apps.filter((a) => a.stage === "offer").length

                    return `
                      <article class="job-card">
                        <div class="job-top">
                          <div class="job-title-wrap">
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                            <span class="badge badge-primary">${escapeHtml(job.employmentType)}</span>
                            <h3 class="job-title">${escapeHtml(job.title)}</h3>
                          </div>
                          <span style="font-size:0.78rem;color:var(--text-muted);">更新: ${escapeHtml(job.updatedAt)}</span>
                        </div>

                        <div class="job-meta">
                          <span><strong>給与:</strong> ${escapeHtml(job.salary)}</span>
                          <span><strong>勤務地:</strong> ${escapeHtml(job.location)}</span>
                          <span><strong>働き方:</strong> ${escapeHtml(job.remote)}</span>
                        </div>

                        <div class="stage-strip">
                          <div class="stage-cell">
                            <div class="stage-cell-label">書類選考</div>
                            <div class="stage-cell-num">${cDoc}名</div>
                          </div>
                          <div class="stage-cell">
                            <div class="stage-cell-label">一次面接</div>
                            <div class="stage-cell-num">${cInt1}名</div>
                          </div>
                          <div class="stage-cell">
                            <div class="stage-cell-label">最終面接</div>
                            <div class="stage-cell-num">${cFinal}名</div>
                          </div>
                          <div class="stage-cell">
                            <div class="stage-cell-label">内定</div>
                            <div class="stage-cell-num highlight">${cOffer}名</div>
                          </div>
                        </div>

                        <div class="job-actions">
                          <button type="button" class="btn btn-sm" data-action="view-applicants" data-id="${job.id}">応募者を見る (${apps.length})</button>
                          <button type="button" class="btn btn-sm" data-action="toggle-status" data-id="${job.id}">
                            ${job.status === "open" ? "募集終了にする" : "公開中にする"}
                          </button>
                          <button type="button" class="btn btn-sm" data-action="copy-job" data-id="${job.id}">求人テキストをコピー</button>
                          <button type="button" class="btn btn-sm btn-danger" data-action="delete-job" data-id="${job.id}">削除</button>
                        </div>
                      </article>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-go-create").addEventListener("click", () => switchTab("create"))
    const emptyCreate = document.getElementById("btn-empty-create")
    if (emptyCreate) emptyCreate.addEventListener("click", () => switchTab("create"))

    document.getElementById("job-search").addEventListener("input", (e) => {
      state.jobFilter.query = e.target.value
      renderBoardTab()
    })
    document.getElementById("job-status-filter").addEventListener("change", (e) => {
      state.jobFilter.status = e.target.value
      renderBoardTab()
    })

    panel.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        const action = btn.getAttribute("data-action")
        const job = state.jobs.find((j) => j.id === id)
        if (!job) return

        if (action === "view-applicants") {
          state.applicantFilter.jobId = id
          state.applicantFilter.stage = "all"
          switchTab("applicants")
        } else if (action === "toggle-status") {
          job.status = job.status === "open" ? "closed" : "open"
          job.updatedAt = new Date().toISOString().slice(0, 10)
          persistState()
          renderBoardTab()
          showToast(`「${job.title}」を${JOB_STATUS_META[job.status].label}に変更しました`)
        } else if (action === "copy-job") {
          copyToClipboard(formatJobText(job), "求人票テキストをコピーしました")
        } else if (action === "delete-job") {
          if (!window.confirm(`求人「${job.title}」を削除しますか？`)) return
          state.jobs = state.jobs.filter((j) => j.id !== id)
          persistState()
          renderBoardTab()
          showToast("求人を削除しました")
        }
      })
    })
  }

  function formatJobText(job) {
    return [
      `【${job.employmentType}】${job.title}`,
      `会社名：${job.company}`,
      `給与：${job.salary}`,
      `勤務地：${job.location}（${job.remote}）`,
      "",
      "■ 仕事内容",
      job.summary,
      "",
      "■ 応募要件",
      job.requirements,
      "",
      "■ 待遇・福利厚生",
      job.benefits,
    ].join("\n")
  }

  // Tab 2: Create Job Post with Live Preview
  function renderCreateTab() {
    const panel = document.getElementById("tab-create")
    const d = state.draftJob

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">新規求人票を作成</h2>
              <p class="card-subtitle">左で入力すると右側の採用ページプレビューがリアルタイム更新されます。</p>
            </div>
          </div>

          <form id="create-job-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="j-company">企業名</label>
                <input type="text" id="j-company" class="form-input" value="${escapeHtml(d.company)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="j-emp">雇用形態</label>
                <select id="j-emp" class="form-select">
                  ${["正社員", "契約社員", "アルバイト・パート", "業務委託"]
                    .map(
                      (t) =>
                        `<option value="${t}" ${d.employmentType === t ? "selected" : ""}>${t}</option>`,
                    )
                    .join("")}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="j-title">募集職種タイトル</label>
              <input type="text" id="j-title" class="form-input" value="${escapeHtml(d.title)}" placeholder="例：法人営業（ルート中心・土日祝休み）" required />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="j-salary">給与条件</label>
                <input type="text" id="j-salary" class="form-input" value="${escapeHtml(d.salary)}" placeholder="例：月給 26万円〜35万円" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="j-remote">リモート・働き方</label>
                <input type="text" id="j-remote" class="form-input" value="${escapeHtml(d.remote)}" placeholder="例：週2日リモート可" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="j-location">勤務地</label>
                <input type="text" id="j-location" class="form-input" value="${escapeHtml(d.location)}" placeholder="例：愛知県名古屋市中区" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="j-status">登録時ステータス</label>
                <select id="j-status" class="form-select">
                  <option value="open" ${d.status === "open" ? "selected" : ""}>公開中</option>
                  <option value="draft" ${d.status === "draft" ? "selected" : ""}>下書き</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="j-summary">仕事内容</label>
              <textarea id="j-summary" class="form-textarea">${escapeHtml(d.summary)}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="j-req">応募要件</label>
              <textarea id="j-req" class="form-textarea">${escapeHtml(d.requirements)}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="j-benefits">待遇・福利厚生</label>
              <textarea id="j-benefits" class="form-textarea">${escapeHtml(d.benefits)}</textarea>
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">求人一覧へ登録する</button>
              <button type="button" class="btn btn-accent" id="btn-copy-draft">プレビュー本文をコピー</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">採用ページ リアルタイムプレビュー</h2>
              <p class="card-subtitle">求職者から見た求人票のイメージです。</p>
            </div>
            <span class="badge ${JOB_STATUS_META[d.status]?.badgeClass || "badge-open"}">${JOB_STATUS_META[d.status]?.label || "公開中"}</span>
          </div>
          <div id="job-preview-container"></div>
        </div>
      </div>
    `

    function updatePreview() {
      const box = document.getElementById("job-preview-container")
      const cur = state.draftJob
      box.innerHTML = `
        <div class="preview-box">
          <div class="preview-header">
            <div class="preview-company">${escapeHtml(cur.company || "企業名未入力")}</div>
            <h3 class="preview-title">${escapeHtml(cur.title || "募集職種タイトル")}</h3>
            <div class="preview-tags">
              <span class="badge badge-primary">${escapeHtml(cur.employmentType)}</span>
              ${cur.remote ? `<span class="badge badge-accent">${escapeHtml(cur.remote)}</span>` : ""}
            </div>
          </div>

          <div class="preview-spec">
            <div><strong>給与：</strong>${escapeHtml(cur.salary || "未設定")}</div>
            <div><strong>勤務地：</strong>${escapeHtml(cur.location || "未設定")}</div>
          </div>

          <div class="preview-section">
            <h4>仕事内容</h4>
            <p>${escapeHtml(cur.summary || "仕事内容を入力してください。")}</p>
          </div>
          <div class="preview-section">
            <h4>応募要件</h4>
            <p>${escapeHtml(cur.requirements || "応募要件を入力してください。")}</p>
          </div>
          <div class="preview-section">
            <h4>待遇・福利厚生</h4>
            <p>${escapeHtml(cur.benefits || "福利厚生を入力してください。")}</p>
          </div>
        </div>
      `
    }

    updatePreview()

    const bindField = (id, key) => {
      const el = document.getElementById(id)
      el.addEventListener("input", () => {
        state.draftJob[key] = el.value
        updatePreview()
        persistState()
      })
    }

    bindField("j-company", "company")
    bindField("j-emp", "employmentType")
    bindField("j-title", "title")
    bindField("j-salary", "salary")
    bindField("j-remote", "remote")
    bindField("j-location", "location")
    bindField("j-status", "status")
    bindField("j-summary", "summary")
    bindField("j-req", "requirements")
    bindField("j-benefits", "benefits")

    document.getElementById("btn-copy-draft").addEventListener("click", () => {
      copyToClipboard(formatJobText(state.draftJob), "求人票テキストをコピーしました")
    })

    document.getElementById("create-job-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = state.draftJob.title.trim()
      if (!title) return
      const newJob = {
        id: `job-${Date.now()}`,
        company: state.draftJob.company.trim() || "自社",
        title,
        employmentType: state.draftJob.employmentType,
        salary: state.draftJob.salary.trim(),
        location: state.draftJob.location.trim(),
        remote: state.draftJob.remote.trim() || "出社中心",
        status: state.draftJob.status,
        summary: state.draftJob.summary.trim(),
        requirements: state.draftJob.requirements.trim(),
        benefits: state.draftJob.benefits.trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
      }
      state.jobs.unshift(newJob)
      persistState()
      showToast(`求人「${newJob.title}」を登録しました`)
      switchTab("board")
    })
  }

  // Tab 3: Applicants Status Management
  function renderApplicantsTab() {
    const panel = document.getElementById("tab-applicants")
    const q = state.applicantFilter.query.trim().toLowerCase()
    const filtered = state.applicants.filter((a) => {
      if (state.applicantFilter.stage !== "all" && a.stage !== state.applicantFilter.stage)
        return false
      if (state.applicantFilter.jobId !== "all" && a.jobId !== state.applicantFilter.jobId)
        return false
      if (!q) return true
      return `${a.name} ${a.source} ${a.note} ${getJobTitle(a.jobId)}`.toLowerCase().includes(q)
    })

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">応募者選考ステータス管理</h2>
            <p class="card-subtitle">書類選考 → 一次面接 → 最終面接 → 内定 の進行状況を一元管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-applicant">＋ 応募者を追加</button>
        </div>

        <div class="stage-tabs">
          <button type="button" class="stage-pill ${state.applicantFilter.stage === "all" ? "active" : ""}" data-stage="all">
            すべて (${state.applicants.length})
          </button>
          ${APPLICANT_STAGES.map((st) => {
            const cnt = state.applicants.filter((a) => a.stage === st.key).length
            return `<button type="button" class="stage-pill ${state.applicantFilter.stage === st.key ? "active" : ""}" data-stage="${st.key}">${st.label} (${cnt})</button>`
          }).join("")}
        </div>

        <div class="filter-bar">
          <input type="text" id="app-search" class="form-input" value="${escapeHtml(state.applicantFilter.query)}" placeholder="氏名・流入経路・メモで検索..." />
          <select id="app-job-filter" class="form-select">
            <option value="all">すべての求人</option>
            ${state.jobs
              .map(
                (j) =>
                  `<option value="${j.id}" ${state.applicantFilter.jobId === j.id ? "selected" : ""}>${escapeHtml(j.title)}</option>`,
              )
              .join("")}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する応募者がいません</h3>
                <p>フィルタを解除するか、新しい応募者を登録してください。</p>
              </div>`
            : `<div class="applicant-list">
                ${filtered
                  .map((a) => {
                    const st = getStageMeta(a.stage)
                    const nextKey = getNextStageKey(a.stage)
                    const nextLabel = nextKey ? getStageMeta(nextKey).label : null
                    return `
                      <article class="applicant-card">
                        <div class="job-top">
                          <div class="job-title-wrap">
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                            <span class="badge badge-primary">評価 ${escapeHtml(a.rating)}</span>
                            <h3 class="job-title">${escapeHtml(a.name)}</h3>
                          </div>
                          <span style="font-size:0.78rem;color:var(--text-muted);">応募日: ${escapeHtml(a.appliedAt)}</span>
                        </div>
                        <div class="job-meta">
                          <span><strong>応募求人:</strong> ${escapeHtml(getJobTitle(a.jobId))}</span>
                          <span><strong>流入経路:</strong> ${escapeHtml(a.source)}</span>
                        </div>
                        <p class="applicant-note">${escapeHtml(a.note || "メモなし")}</p>
                        <div class="job-actions">
                          ${
                            nextLabel
                              ? `<button type="button" class="btn btn-primary btn-sm" data-app-action="advance" data-id="${a.id}">「${nextLabel}」へ進める</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-sm" data-app-action="edit" data-id="${a.id}">編集</button>
                          <button type="button" class="btn btn-sm btn-danger" data-app-action="delete" data-id="${a.id}">削除</button>
                        </div>
                      </article>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-applicant").addEventListener("click", () => {
      openApplicantModal(null)
    })

    panel.querySelectorAll(".stage-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.applicantFilter.stage = pill.getAttribute("data-stage")
        renderApplicantsTab()
      })
    })

    document.getElementById("app-search").addEventListener("input", (e) => {
      state.applicantFilter.query = e.target.value
      renderApplicantsTab()
    })

    document.getElementById("app-job-filter").addEventListener("change", (e) => {
      state.applicantFilter.jobId = e.target.value
      renderApplicantsTab()
    })

    panel.querySelectorAll("[data-app-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        const action = btn.getAttribute("data-app-action")
        const target = state.applicants.find((a) => a.id === id)
        if (!target) return

        if (action === "advance") {
          const nextKey = getNextStageKey(target.stage)
          if (!nextKey) return
          target.stage = nextKey
          persistState()
          renderApplicantsTab()
          showToast(`${target.name}さんを「${getStageMeta(nextKey).label}」へ進めました`)
        } else if (action === "edit") {
          openApplicantModal(target)
        } else if (action === "delete") {
          if (!window.confirm(`${target.name}さんの応募データを削除しますか？`)) return
          state.applicants = state.applicants.filter((a) => a.id !== id)
          persistState()
          renderApplicantsTab()
          showToast("応募者データを削除しました")
        }
      })
    })
  }

  function openApplicantModal(applicant) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${applicant ? "応募者情報を編集" : "新しい応募者を登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="applicant-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="a-name">氏名</label>
              <input type="text" id="a-name" class="form-input" value="${escapeHtml(applicant ? applicant.name : "")}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="a-source">流入経路</label>
              <input type="text" id="a-source" class="form-input" value="${escapeHtml(applicant ? applicant.source : "自社採用ページ")}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="a-job">応募求人</label>
            <select id="a-job" class="form-select">
              ${state.jobs
                .map(
                  (j) =>
                    `<option value="${j.id}" ${applicant && applicant.jobId === j.id ? "selected" : ""}>${escapeHtml(j.title)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="a-stage">選考ステータス</label>
              <select id="a-stage" class="form-select">
                ${APPLICANT_STAGES.map(
                  (s) =>
                    `<option value="${s.key}" ${(applicant ? applicant.stage : "document") === s.key ? "selected" : ""}>${s.label}</option>`,
                ).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="a-rating">評価ランク</label>
              <select id="a-rating" class="form-select">
                ${["A", "B", "C"]
                  .map(
                    (r) =>
                      `<option value="${r}" ${(applicant ? applicant.rating : "B") === r ? "selected" : ""}>${r}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="a-note">選考メモ・次回予定</label>
            <textarea id="a-note" class="form-textarea">${escapeHtml(applicant ? applicant.note : "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${applicant ? "更新する" : "登録する"}</button>
          </div>
        </form>
      </div>
    `

    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("applicant-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("a-name").value.trim()
      if (!name) return
      const payload = {
        id: applicant ? applicant.id : `app-${Date.now()}`,
        name,
        jobId: document.getElementById("a-job").value || (state.jobs[0] && state.jobs[0].id) || "",
        source: document.getElementById("a-source").value.trim() || "自社採用ページ",
        stage: document.getElementById("a-stage").value,
        appliedAt: applicant ? applicant.appliedAt : new Date().toISOString().slice(0, 10),
        rating: document.getElementById("a-rating").value,
        note: document.getElementById("a-note").value.trim(),
      }

      if (applicant) {
        state.applicants = state.applicants.map((item) =>
          item.id === applicant.id ? payload : item,
        )
        showToast("応募者情報を更新しました")
      } else {
        state.applicants.unshift(payload)
        showToast("新しい応募者を登録しました")
      }
      persistState()
      closeModal()
      renderApplicantsTab()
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
            求人一覧・応募者一覧をExcelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-jobs-csv">求人一覧CSVを出力</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-apps-csv">応募者一覧CSVを出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            求人一覧・応募者データ・作成中の下書きをまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプル求人6件・応募者6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-jobs-csv").addEventListener("click", () => {
      const headers = [
        "求人ID",
        "企業名",
        "職種",
        "雇用形態",
        "給与",
        "勤務地",
        "働き方",
        "ステータス",
        "更新日",
      ]
      const rows = state.jobs.map((j) => [
        j.id,
        j.company,
        j.title,
        j.employmentType,
        j.salary,
        j.location,
        j.remote,
        (JOB_STATUS_META[j.status] && JOB_STATUS_META[j.status].label) || j.status,
        j.updatedAt,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`engage-daitai-jobs-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("求人一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-apps-csv").addEventListener("click", () => {
      const headers = [
        "応募者ID",
        "氏名",
        "応募求人",
        "流入経路",
        "選考ステータス",
        "評価",
        "応募日",
        "メモ",
      ]
      const rows = state.applicants.map((a) => [
        a.id,
        a.name,
        getJobTitle(a.jobId),
        a.source,
        getStageMeta(a.stage).label,
        a.rating,
        a.appliedAt,
        a.note,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`engage-daitai-applicants-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("応募者一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `engage-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.jobs)) {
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
      if (!window.confirm("現在のデータをサンプル求人6件・応募者6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全求人・応募者データを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.jobs = []
      state.applicants = []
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
    if (tabName === "board") renderBoardTab()
    if (tabName === "create") renderCreateTab()
    if (tabName === "applicants") renderApplicantsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderBoardTab()
    renderCreateTab()
    renderApplicantsTab()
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
