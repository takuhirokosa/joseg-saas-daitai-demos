;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_xpoint_cloud_daitai_v1"
  const FS_DB_NAME = "xpoint-cloud-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "xpoint-cloud-data.json"

  const FORM_TYPES = {
    purchase: {
      label: "購買稟議書",
      defaultRoute: ["課長（鈴木）", "部長（佐藤）", "経理（田中）"],
    },
    trip: { label: "出張申請書", defaultRoute: ["課長（鈴木）", "部長（佐藤）"] },
    contract: {
      label: "契約締結決裁書",
      defaultRoute: ["課長（鈴木）", "法務（高橋）", "役員（小林）"],
    },
  }

  const STATUS_META = {
    pending: { label: "承認待ち", badgeClass: "badge-pending" },
    approved: { label: "決裁完了", badgeClass: "badge-approved" },
    returned: { label: "差し戻し", badgeClass: "badge-returned" },
  }

  function createSampleApps() {
    return [
      {
        id: "xp-1",
        appNo: "RINGI-202604-041",
        formType: "purchase",
        title: "開発チーム用モニター8台・ドッキングステーション購入稟議",
        applicant: "開発部・山本 健太",
        department: "システム開発部",
        amount: 464000,
        targetDate: "2026-05-15",
        vendorOrDest: "株式会社ヨドバシ法人営業部",
        reason: "新規増員およびデュアルディスプレイ化による開発効率向上のため。3社相見積済。",
        status: "pending",
        route: ["課長（鈴木）", "部長（佐藤）", "経理（田中）"],
        currentStep: 1,
        history: [
          {
            date: "2026-04-28 10:15",
            actor: "山本 健太",
            action: "申請提出",
            comment: "相見積書3社分を添付済",
          },
          {
            date: "2026-04-28 14:40",
            actor: "課長（鈴木）",
            action: "承認",
            comment: "予算枠内のため承認します",
          },
        ],
      },
      {
        id: "xp-2",
        appNo: "TRIP-202605-012",
        formType: "trip",
        title: "大阪支社・展示会出展サポート出張（2泊3日）",
        applicant: "営業部・伊藤 美咲",
        department: "法人営業部",
        amount: 68500,
        targetDate: "2026-05-18",
        vendorOrDest: "インテックス大阪・大阪支社",
        reason: "関西DX展示会のブース対応および既存顧客3社への定期訪問のため。",
        status: "pending",
        route: ["課長（鈴木）", "部長（佐藤）"],
        currentStep: 0,
        history: [
          {
            date: "2026-05-01 09:30",
            actor: "伊藤 美咲",
            action: "申請提出",
            comment: "新幹線＋ビジネスホテル2泊概算",
          },
        ],
      },
      {
        id: "xp-3",
        appNo: "CONT-202604-008",
        formType: "contract",
        title: "株式会社東海精密工業 業務委託基本契約書（新規締結）",
        applicant: "営業部・加藤 誠",
        department: "法人営業部",
        amount: 2400000,
        targetDate: "2026-05-10",
        vendorOrDest: "株式会社東海精密工業",
        reason: "年間保守・システム改修案件の受注に伴う基本契約および秘密保持契約の締結。",
        status: "returned",
        route: ["課長（鈴木）", "法務（高橋）", "役員（小林）"],
        currentStep: 1,
        history: [
          {
            date: "2026-04-25 11:00",
            actor: "加藤 誠",
            action: "申請提出",
            comment: "先方ひな形ベースで確認依頼",
          },
          {
            date: "2026-04-25 16:20",
            actor: "課長（鈴木）",
            action: "承認",
            comment: "営業条件問題なし",
          },
          {
            date: "2026-04-26 13:10",
            actor: "法務（高橋）",
            action: "差し戻し",
            comment:
              "第14条の損害賠償上限が青天井のため「直近12ヶ月の委託料上限」へ修正交渉をお願いします。",
          },
        ],
      },
      {
        id: "xp-4",
        appNo: "RINGI-202604-035",
        formType: "purchase",
        title: "セキュリティ診断ツール年間ライセンス更新",
        applicant: "情シス・中村 亮",
        department: "情報システム課",
        amount: 330000,
        targetDate: "2026-05-01",
        vendorOrDest: "株式会社サイバーガードジャパン",
        reason: "Pマーク更新審査および脆弱性定期診断の継続実施のため（前年同額）。",
        status: "approved",
        route: ["課長（鈴木）", "部長（佐藤）", "経理（田中）"],
        currentStep: 3,
        history: [
          {
            date: "2026-04-18 10:00",
            actor: "中村 亮",
            action: "申請提出",
            comment: "更新見積書あり",
          },
          { date: "2026-04-18 15:00", actor: "課長（鈴木）", action: "承認", comment: "承認" },
          { date: "2026-04-19 11:30", actor: "部長（佐藤）", action: "承認", comment: "継続承認" },
          {
            date: "2026-04-20 09:45",
            actor: "経理（田中）",
            action: "最終決裁",
            comment: "支払予約済",
          },
        ],
      },
      {
        id: "xp-5",
        appNo: "TRIP-202604-009",
        formType: "trip",
        title: "東京本社 経営会議・パートナー定例出席（日帰り）",
        applicant: "企画部・渡辺 健一",
        department: "経営企画室",
        amount: 24200,
        targetDate: "2026-04-22",
        vendorOrDest: "東京本社・丸の内",
        reason: "上期KPIレビュー会議および販売代理店との四半期定例出席のため。",
        status: "approved",
        route: ["課長（鈴木）", "部長（佐藤）"],
        currentStep: 2,
        history: [
          {
            date: "2026-04-15 09:00",
            actor: "渡辺 健一",
            action: "申請提出",
            comment: "新幹線往復",
          },
          { date: "2026-04-15 11:20", actor: "課長（鈴木）", action: "承認", comment: "承認" },
          { date: "2026-04-16 10:05", actor: "部長（佐藤）", action: "最終決裁", comment: "承認" },
        ],
      },
      {
        id: "xp-6",
        appNo: "CONT-202604-011",
        formType: "contract",
        title: "クラウド会計・勤怠API連携パートナー契約更新",
        applicant: "総務部・佐々木 真由",
        department: "管理本部",
        amount: 600000,
        targetDate: "2026-05-31",
        vendorOrDest: "株式会社クラウドワークス連携窓口",
        reason: "現行契約の1年間自動更新に伴う条件確認および決裁。",
        status: "pending",
        route: ["課長（鈴木）", "法務（高橋）", "役員（小林）"],
        currentStep: 2,
        history: [
          {
            date: "2026-04-24 13:00",
            actor: "佐々木 真由",
            action: "申請提出",
            comment: "条件変更なし",
          },
          { date: "2026-04-24 17:10", actor: "課長（鈴木）", action: "承認", comment: "確認済" },
          {
            date: "2026-04-26 10:30",
            actor: "法務（高橋）",
            action: "承認",
            comment: "反社条項・個人情報条項問題なし",
          },
        ],
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "inbox",
      apps: createSampleApps(),
      filters: { formType: "all", status: "all", query: "" },
      draft: {
        formType: "purchase",
        title: "",
        applicant: "営業部・山田 太郎",
        department: "法人営業部",
        amount: 120000,
        targetDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        vendorOrDest: "",
        reason: "",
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
        draft: { ...base.draft, ...(parsed.draft || {}) },
        apps: Array.isArray(parsed.apps) ? parsed.apps : base.apps,
      }
    } catch {
      return createDefaultState()
    }
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"))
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
    const fh = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fh.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch {
      showToast("ブラウザ保存に失敗しました。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
      }
    }
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) return renderStorageBar()
    try {
      const saved = await loadHandleFromDb()
      if (!saved) return renderStorageBar()
      dirHandle = saved
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        try {
          const fh = await dirHandle.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.apps)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore
        }
      } else {
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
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

  function formatYen(n) {
    return `${Math.round(Number(n) || 0).toLocaleString("ja-JP")}円`
  }

  function nowTimestamp() {
    const d = new Date()
    const pad = (x) => String(x).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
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
    if (!fsSupported) return showToast("このブラウザはPCフォルダ自動保存に非対応です。")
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
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です`
    }
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`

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
              : `<span style="font-size:0.78rem;">※PCフォルダ自動保存はChrome/Edge対応</span>`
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

  function renderRouteStamps(app) {
    return app.route
      .map((step, i) => {
        let cls = ""
        let label = "未処理"
        if (app.status === "approved" || i < app.currentStep) {
          cls = "done"
          label = "済（印）"
        } else if (i === app.currentStep) {
          if (app.status === "returned") {
            cls = "returned"
            label = "差戻し"
          } else {
            cls = "current"
            label = "承認待ち"
          }
        }
        return `<div class="stamp-box ${cls}"><div>${escapeHtml(step)}</div><div>${label}</div></div>`
      })
      .join("")
  }

  // Tab 1: Inbox
  function renderInboxTab() {
    const panel = document.getElementById("tab-inbox")
    const pendingCount = state.apps.filter((a) => a.status === "pending").length
    const returnedCount = state.apps.filter((a) => a.status === "returned").length
    const approvedCount = state.apps.filter((a) => a.status === "approved").length
    const pendingAmount = state.apps
      .filter((a) => a.status === "pending")
      .reduce((s, a) => s + (Number(a.amount) || 0), 0)

    const f = state.filters
    const q = (f.query || "").trim().toLowerCase()
    const filtered = state.apps.filter((a) => {
      if (f.formType !== "all" && a.formType !== f.formType) return false
      if (f.status !== "all" && a.status !== f.status) return false
      if (q && !`${a.appNo} ${a.title} ${a.applicant} ${a.vendorOrDest}`.toLowerCase().includes(q))
        return false
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">承認待ち稟議</div>
          <div class="kpi-value warning">${pendingCount}件</div>
          <div class="kpi-sub">合計 ${formatYen(pendingAmount)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">差し戻し（要修正）</div>
          <div class="kpi-value danger">${returnedCount}件</div>
          <div class="kpi-sub">再申請が必要</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">決裁完了</div>
          <div class="kpi-value primary">${approvedCount}件</div>
          <div class="kpi-sub">全${state.apps.length}件中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">対応フォーム種別</div>
          <div class="kpi-value accent">3種類</div>
          <div class="kpi-sub">購買・出張・契約決裁</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">稟議・申請一覧（紙フォーム風カード）</h2>
            <p class="card-subtitle">紙の申請書の見た目そのままに、決裁状況と押印ルートを一目で把握できます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-go-create">＋ 新規申請書を作成</button>
        </div>

        <div class="filter-bar">
          <input type="search" class="form-input" id="xp-search" placeholder="申請番号・件名・申請者・取引先で検索..." value="${escapeHtml(f.query)}" />
          <select class="form-select" id="xp-type">
            <option value="all" ${f.formType === "all" ? "selected" : ""}>すべてのフォーム</option>
            <option value="purchase" ${f.formType === "purchase" ? "selected" : ""}>購買稟議書</option>
            <option value="trip" ${f.formType === "trip" ? "selected" : ""}>出張申請書</option>
            <option value="contract" ${f.formType === "contract" ? "selected" : ""}>契約締結決裁書</option>
          </select>
          <select class="form-select" id="xp-status">
            <option value="all" ${f.status === "all" ? "selected" : ""}>すべての状態</option>
            <option value="pending" ${f.status === "pending" ? "selected" : ""}>承認待ち</option>
            <option value="returned" ${f.status === "returned" ? "selected" : ""}>差し戻し</option>
            <option value="approved" ${f.status === "approved" ? "selected" : ""}>決裁完了</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">該当する稟議・申請がありません。</div>`
            : `<div class="paper-grid">
                ${filtered
                  .map((a) => {
                    const ft = FORM_TYPES[a.formType] || FORM_TYPES.purchase
                    const st = STATUS_META[a.status] || STATUS_META.pending
                    const cardCls =
                      a.status === "returned"
                        ? "is-returned"
                        : a.status === "approved"
                          ? "is-approved"
                          : ""
                    return `
                      <div class="paper-card ${cardCls}">
                        <div class="paper-header">
                          <div style="min-width:0;">
                            <div class="btn-row" style="gap:6px;">
                              <span class="badge badge-type">${ft.label}</span>
                              <span class="badge ${st.badgeClass}">${st.label}</span>
                              <span class="mono" style="color:var(--text-muted);">${escapeHtml(a.appNo)}</span>
                            </div>
                            <h3 class="paper-title">${escapeHtml(a.title)}</h3>
                          </div>
                        </div>

                        <table class="paper-table">
                          <tr><th>申請者 / 部署</th><td>${escapeHtml(a.applicant)}（${escapeHtml(a.department)}）</td></tr>
                          <tr><th>金額 / 予定日</th><td><strong>${formatYen(a.amount)}</strong> ／ ${escapeHtml(a.targetDate)}</td></tr>
                          <tr><th>${a.formType === "trip" ? "出張先" : "取引先・購入先"}</th><td>${escapeHtml(a.vendorOrDest)}</td></tr>
                        </table>

                        <div class="stamp-row">${renderRouteStamps(a)}</div>

                        <div class="btn-row" style="justify-content:flex-end;">
                          <button type="button" class="btn btn-sm" data-open-app="${escapeHtml(a.id)}">申請書詳細・履歴</button>
                          ${
                            a.status === "pending"
                              ? `<button type="button" class="btn btn-sm btn-primary" data-quick-approve="${escapeHtml(a.id)}">承認印を押す</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-sm btn-danger" data-del-app="${escapeHtml(a.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-go-create").addEventListener("click", () => switchTab("create"))
    document.getElementById("xp-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderInboxTab()
      const inp = document.getElementById("xp-search")
      if (inp) {
        inp.focus()
        inp.setSelectionRange(inp.value.length, inp.value.length)
      }
    })
    document.getElementById("xp-type").addEventListener("change", (e) => {
      state.filters.formType = e.target.value
      persistState()
      renderInboxTab()
    })
    document.getElementById("xp-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderInboxTab()
    })
    panel.querySelectorAll("[data-open-app]").forEach((btn) => {
      btn.addEventListener("click", () => openAppModal(btn.dataset.openApp))
    })
    panel.querySelectorAll("[data-quick-approve]").forEach((btn) => {
      btn.addEventListener("click", () =>
        approveStep(btn.dataset.quickApprove, "確認の上、承認します"),
      )
    })
    panel.querySelectorAll("[data-del-app]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const app = state.apps.find((x) => x.id === btn.dataset.delApp)
        if (!app) return
        if (!window.confirm(`申請「${app.appNo}：${app.title}」を削除しますか？`)) return
        state.apps = state.apps.filter((x) => x.id !== app.id)
        persistState()
        renderAll()
        showToast("申請書を削除しました")
      })
    })
  }

  function approveStep(id, comment) {
    const app = state.apps.find((a) => a.id === id)
    if (!app || app.status !== "pending") return
    const actor = app.route[app.currentStep] || "決裁者"
    const isFinal = app.currentStep >= app.route.length - 1
    app.history.push({
      date: nowTimestamp(),
      actor,
      action: isFinal ? "最終決裁" : "承認",
      comment: comment || "承認しました",
    })
    app.currentStep += 1
    if (app.currentStep >= app.route.length) {
      app.status = "approved"
    }
    persistState()
    renderAll()
    showToast(isFinal ? `${app.appNo}が最終決裁されました` : `${actor}の承認印を反映しました`)
  }

  function returnStep(id, reason) {
    const app = state.apps.find((a) => a.id === id)
    if (!app || app.status !== "pending") return
    if (!reason || !reason.trim()) {
      showToast("差し戻し理由を入力してください")
      return
    }
    const actor = app.route[app.currentStep] || "承認者"
    app.status = "returned"
    app.history.push({
      date: nowTimestamp(),
      actor,
      action: "差し戻し",
      comment: reason.trim(),
    })
    persistState()
    renderAll()
    showToast(`${app.appNo}を差し戻しました`)
  }

  function resubmitApp(id) {
    const app = state.apps.find((a) => a.id === id)
    if (!app || app.status !== "returned") return
    app.status = "pending"
    app.history.push({
      date: nowTimestamp(),
      actor: app.applicant,
      action: "修正・再申請",
      comment: "指摘事項を修正して再提出しました",
    })
    persistState()
    renderAll()
    showToast(`${app.appNo}を再申請しました`)
  }

  // Tab 2: Create Form
  function renderCreateTab() {
    const panel = document.getElementById("tab-create")
    const d = state.draft
    const ft = FORM_TYPES[d.formType] || FORM_TYPES.purchase

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">新規申請書作成（購買・出張・契約決裁）</h2>
            <p class="card-subtitle">フォーム種別を選ぶと、紙の様式と標準承認ルートが自動でセットされます。</p>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="cr-type">申請書フォームを選択</label>
          <select class="form-select" id="cr-type" style="max-width:340px;">
            <option value="purchase" ${d.formType === "purchase" ? "selected" : ""}>購買稟議書（備品・ソフトウェア購入）</option>
            <option value="trip" ${d.formType === "trip" ? "selected" : ""}>出張申請書（国内・展示会・訪問）</option>
            <option value="contract" ${d.formType === "contract" ? "selected" : ""}>契約締結決裁書（新規・更新契約）</option>
          </select>
        </div>

        <div class="paper-sheet-form">
          <h3 class="paper-sheet-title">${ft.label}</h3>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cr-applicant">申請者氏名 *</label>
              <input type="text" class="form-input" id="cr-applicant" value="${escapeHtml(d.applicant)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cr-dept">所属部署</label>
              <input type="text" class="form-input" id="cr-dept" value="${escapeHtml(d.department)}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cr-title">申請件名 *</label>
            <input type="text" class="form-input" id="cr-title" value="${escapeHtml(d.title)}" placeholder="例：営業部タブレット端末5台購入の件" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cr-vendor">${d.formType === "trip" ? "出張先・訪問先 *" : "購入先・契約相手先 *"}</label>
              <input type="text" class="form-input" id="cr-vendor" value="${escapeHtml(d.vendorOrDest)}" placeholder="例：株式会社〇〇" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cr-amount">${d.formType === "trip" ? "概算旅費（円）" : "決裁金額（税抜・円）"}</label>
              <input type="number" class="form-input" id="cr-amount" min="0" step="1000" value="${Number(d.amount) || 0}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cr-date">${d.formType === "trip" ? "出張開始日" : "希望納期・締結予定日"}</label>
            <input type="date" class="form-input" id="cr-date" value="${escapeHtml(d.targetDate)}" style="max-width:240px;" />
          </div>

          <div class="form-group">
            <label class="form-label" for="cr-reason">申請理由・導入効果・特記事項 *</label>
            <textarea class="form-textarea" id="cr-reason" placeholder="導入背景、相見積り結果、費用対効果などを記入してください">${escapeHtml(d.reason)}</textarea>
          </div>

          <div class="form-group">
            <span class="form-label">自動設定される承認ルート</span>
            <div class="stamp-row">
              ${ft.defaultRoute.map((r, i) => `<div class="stamp-box">${i + 1}. ${escapeHtml(r)}</div>`).join("")}
            </div>
          </div>

          <div class="btn-row" style="margin-top:16px;">
            <button type="button" class="btn btn-primary" id="btn-submit-app">この申請書を起案・提出する</button>
          </div>
        </div>
      </div>
    `

    const sync = (id, key, isNum) => {
      const el = document.getElementById(id)
      if (!el) return
      const fn = () => {
        state.draft[key] = isNum ? Number(el.value) || 0 : el.value
        persistState()
        if (key === "formType") renderCreateTab()
      }
      el.addEventListener("input", fn)
      el.addEventListener("change", fn)
    }
    sync("cr-type", "formType")
    sync("cr-applicant", "applicant")
    sync("cr-dept", "department")
    sync("cr-title", "title")
    sync("cr-vendor", "vendorOrDest")
    sync("cr-amount", "amount", true)
    sync("cr-date", "targetDate")
    sync("cr-reason", "reason")

    document.getElementById("btn-submit-app").addEventListener("click", () => {
      const dr = state.draft
      if (!dr.title.trim() || !dr.vendorOrDest.trim() || !dr.reason.trim()) {
        showToast("件名・相手先（出張先）・申請理由を入力してください")
        return
      }
      const prefix = dr.formType === "trip" ? "TRIP" : dr.formType === "contract" ? "CONT" : "RINGI"
      const ym = new Date().toISOString().slice(0, 7).replace("-", "")
      const route = [...(FORM_TYPES[dr.formType] || FORM_TYPES.purchase).defaultRoute]
      const newApp = {
        id: `xp-${Date.now()}`,
        appNo: `${prefix}-${ym}-${String(state.apps.length + 1).padStart(3, "0")}`,
        formType: dr.formType,
        title: dr.title.trim(),
        applicant: dr.applicant.trim() || "申請者",
        department: dr.department.trim() || "所属部署",
        amount: Math.max(0, Number(dr.amount) || 0),
        targetDate: dr.targetDate,
        vendorOrDest: dr.vendorOrDest.trim(),
        reason: dr.reason.trim(),
        status: "pending",
        route,
        currentStep: 0,
        history: [
          {
            date: nowTimestamp(),
            actor: dr.applicant.trim() || "申請者",
            action: "申請提出",
            comment: "新規起案",
          },
        ],
      }
      state.apps.unshift(newApp)
      state.draft.title = ""
      state.draft.vendorOrDest = ""
      state.draft.reason = ""
      persistState()
      switchTab("inbox")
      showToast(`申請書「${newApp.appNo}」を起案しました`)
    })
  }

  // Tab 3: Routes & Return History
  function renderRoutesTab() {
    const panel = document.getElementById("tab-routes")
    const actionable = state.apps.filter((a) => a.status !== "approved")

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">承認ルート操作・差し戻し管理（進行中 ${actionable.length}件）</h2>
            <p class="card-subtitle">現在の承認者として「承認」または理由付き「差し戻し」を実行し、履歴を記録します。</p>
          </div>
        </div>

        ${
          actionable.length === 0
            ? `<div class="empty-state">現在、承認待ち・差し戻し中の申請はありません。</div>`
            : `<div class="item-list" style="display:flex;flex-direction:column;gap:14px;">
                ${actionable
                  .map((a) => {
                    const st = STATUS_META[a.status] || STATUS_META.pending
                    const currentActor = a.route[a.currentStep] || "承認者"
                    return `
                      <div class="paper-card ${a.status === "returned" ? "is-returned" : ""}">
                        <div class="paper-header">
                          <div>
                            <div class="btn-row" style="gap:6px;">
                              <span class="badge badge-type">${(FORM_TYPES[a.formType] || FORM_TYPES.purchase).label}</span>
                              <span class="badge ${st.badgeClass}">${st.label}</span>
                              <span class="mono">${escapeHtml(a.appNo)}</span>
                            </div>
                            <h3 class="paper-title">${escapeHtml(a.title)}</h3>
                          </div>
                          <strong>${formatYen(a.amount)}</strong>
                        </div>

                        <div class="stamp-row">${renderRouteStamps(a)}</div>

                        ${
                          a.status === "pending"
                            ? `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                                <input type="text" class="form-input" style="flex:1 1 220px;" data-comment-for="${escapeHtml(a.id)}" placeholder="${escapeHtml(currentActor)}の承認コメント／差し戻し理由を入力..." />
                                <button type="button" class="btn btn-sm btn-primary" data-do-approve="${escapeHtml(a.id)}">${escapeHtml(currentActor)}として承認</button>
                                <button type="button" class="btn btn-sm btn-danger" data-do-return="${escapeHtml(a.id)}">差し戻し</button>
                              </div>`
                            : `<div class="btn-row">
                                <button type="button" class="btn btn-sm btn-warning" data-do-resubmit="${escapeHtml(a.id)}">修正完了として再申請する</button>
                              </div>`
                        }

                        <div class="history-list">
                          <strong>承認・差し戻し履歴：</strong>
                          ${a.history
                            .map(
                              (h) =>
                                `<div><span class="mono">${escapeHtml(h.date)}</span> ｜ <strong>${escapeHtml(h.actor)}</strong>【${escapeHtml(h.action)}】 ${escapeHtml(h.comment)}</div>`,
                            )
                            .join("")}
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    panel.querySelectorAll("[data-do-approve]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.doApprove
        const inp = panel.querySelector(`[data-comment-for="${id}"]`)
        approveStep(id, inp ? inp.value.trim() : "")
      })
    })
    panel.querySelectorAll("[data-do-return]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.doReturn
        const inp = panel.querySelector(`[data-comment-for="${id}"]`)
        returnStep(id, inp ? inp.value : "")
      })
    })
    panel.querySelectorAll("[data-do-resubmit]").forEach((btn) => {
      btn.addEventListener("click", () => resubmitApp(btn.dataset.doResubmit))
    })
  }

  // Tab 4: Data
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSVエクスポート（UTF-8 BOM付き）</h2>
              <p class="card-subtitle">稟議・申請台帳をExcel対応のCSVファイルで出力します。</p>
            </div>
          </div>
          <button type="button" class="btn btn-primary" id="btn-export-csv">稟議台帳CSVをダウンロード</button>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">JSONバックアップ＆復元</h2>
              <p class="card-subtitle">承認履歴を含むすべての申請データを保存・復元できます。</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-export-json">JSONバックアップ保存</button>
            <label class="btn" style="cursor:pointer;">
              JSONから復元
              <input type="file" id="input-import-json" accept="application/json,.json" style="display:none;" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">PCフォルダ自動保存・サンプル初期化</h2>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-data-folder">PCフォルダを連携する</button>
          <button type="button" class="btn btn-danger" id="btn-reset-sample">サンプルデータ（6件）へ初期化</button>
        </div>
      </div>
    `

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "申請番号",
        "フォーム種別",
        "件名",
        "申請者",
        "部署",
        "金額",
        "予定日",
        "相手先・出張先",
        "ステータス",
        "現在ステップ",
      ]
      const rows = state.apps.map((a) => [
        a.appNo,
        (FORM_TYPES[a.formType] || FORM_TYPES.purchase).label,
        a.title,
        a.applicant,
        a.department,
        a.amount,
        a.targetDate,
        a.vendorOrDest,
        (STATUS_META[a.status] || STATUS_META.pending).label,
        a.status === "approved" ? "決裁完了" : a.route[a.currentStep] || "-",
      ])
      const csv =
        "\uFEFF" +
        [headers, ...rows]
          .map((r) => r.map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile(
        `xpoint-ringi-${new Date().toISOString().slice(0, 10)}.csv`,
        csv,
        "text/csv;charset=utf-8",
      )
      showToast("稟議台帳CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(
        `xpoint-cloud-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!parsed || !Array.isArray(parsed.apps)) {
          showToast("有効なバックアップJSONではありません")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONから稟議データを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました")
      }
      e.target.value = ""
    })

    document.getElementById("btn-data-folder").addEventListener("click", connectFolder)
    document.getElementById("btn-reset-sample").addEventListener("click", () => {
      if (!window.confirm("現在の稟議データを初期化し、サンプルデータ（6件）へ戻しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータへ初期化しました")
    })
  }

  function openAppModal(id) {
    const a = state.apps.find((x) => x.id === id)
    if (!a) return
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(a.appNo)} — ${(FORM_TYPES[a.formType] || FORM_TYPES.purchase).label}</h3>
          <button type="button" class="modal-close" id="btn-close-modal" aria-label="閉じる">×</button>
        </div>
        <table class="paper-table" style="margin-bottom:12px;">
          <tr><th>件名</th><td><strong>${escapeHtml(a.title)}</strong></td></tr>
          <tr><th>申請者 / 部署</th><td>${escapeHtml(a.applicant)}（${escapeHtml(a.department)}）</td></tr>
          <tr><th>金額</th><td><strong>${formatYen(a.amount)}</strong></td></tr>
          <tr><th>予定日</th><td>${escapeHtml(a.targetDate)}</td></tr>
          <tr><th>相手先・出張先</th><td>${escapeHtml(a.vendorOrDest)}</td></tr>
          <tr><th>申請理由</th><td>${escapeHtml(a.reason)}</td></tr>
        </table>
        <div class="stamp-row" style="margin-bottom:12px;">${renderRouteStamps(a)}</div>
        <div class="history-list">
          <strong>承認・差し戻し履歴：</strong>
          ${a.history
            .map(
              (h) =>
                `<div><span class="mono">${escapeHtml(h.date)}</span> ｜ <strong>${escapeHtml(h.actor)}</strong>【${escapeHtml(h.action)}】 ${escapeHtml(h.comment)}</div>`,
            )
            .join("")}
        </div>
      </div>
    `
    const close = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("btn-close-modal").addEventListener("click", close)
    root.onclick = (e) => {
      if (e.target === root) close()
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    renderAll()
  }

  function renderAll() {
    renderStorageBar()
    renderInboxTab()
    renderCreateTab()
    renderRoutesTab()
    renderDataTab()
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  switchTab(state.activeTab || "inbox")
  initFolderHandle()
})()
