;(() => {
  "use strict"

  const STORAGE_KEY = "metricool_daitai_app_v1"
  const FS_DB_NAME = "metricool_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "metricool-daitai-data.json"

  const CHANNELS = ["X", "Instagram", "LinkedIn", "YouTube", "TikTok"]
  const STATUSES = ["予約中", "公開済", "分析完了"]

  let state = {
    posts: [],
  }

  const ui = {
    activeTab: "dashboard",
    dashMonth: "all",
    dashChannel: "all",
    search: "",
    filterChannel: "all",
    filterStatus: "all",
    sort: "date_desc",
    editingId: null,
  }

  const fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    connected: false,
    needsReconnect: false,
    folderName: "",
  }

  let toastTimer = null

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDateOffset(dayOffset) {
    const d = new Date()
    d.setDate(d.getDate() + dayOffset)
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function nowIso() {
    return new Date().toISOString()
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function toInt(v) {
    const n = Number.parseInt(v, 10)
    return Number.isFinite(n) && n >= 0 ? n : 0
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString("ja-JP")
  }

  function calcEr(post) {
    const reach = toInt(post.reach)
    if (reach <= 0) return 0
    const engagements = toInt(post.likes) + toInt(post.saves) + toInt(post.clicks)
    return (engagements / reach) * 100
  }

  function calcCtr(post) {
    const reach = toInt(post.reach)
    if (reach <= 0) return 0
    return (toInt(post.clicks) / reach) * 100
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 2800)
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        // fallback below
      }
    }
    const ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try {
      ok = document.execCommand("copy")
    } catch {
      ok = false
    }
    document.body.removeChild(ta)
    return ok
  }

  function createSeedData() {
    const now = nowIso()
    return {
      posts: [
        {
          id: "mt_001",
          title: "インボイス制度・電帳法チェックリスト無料配布（Xスレッド）",
          channel: "X",
          publishedDate: formatDateOffset(-12),
          publishedTime: "08:30",
          status: "分析完了",
          campaign: "資料請求リード獲得",
          url: "https://cloud-keiri.example.jp/dl/denchoho-check?utm_source=x",
          body: "【経理担当者向け】月次決算が3日縮まる「電子帳簿保存法・請求書チェックリスト20項目」をPDFにまとめました。株式会社クラウド経理サポートの実務支援現場で使っている原本です。",
          reach: 18400,
          impressions: 24900,
          likes: 412,
          saves: 328,
          clicks: 546,
          updatedAt: now,
        },
        {
          id: "mt_002",
          title: "カルーセル図解：中小企業のクラウド会計移行で失敗する3パターン",
          channel: "Instagram",
          publishedDate: formatDateOffset(-9),
          publishedTime: "19:30",
          status: "分析完了",
          campaign: "Instagram保存強化",
          url: "https://cloud-keiri.example.jp/column/migration-3mistakes?utm_source=ig",
          body: "クラウド会計を入れたのに逆に手間が増えた…という相談が毎月届きます。よくある失敗3パターンと、導入前に決めるべき証憑ルールを図解5枚で解説しました。",
          reach: 12650,
          impressions: 15800,
          likes: 385,
          saves: 492,
          clicks: 214,
          updatedAt: now,
        },
        {
          id: "mt_003",
          title: "導入事例：従業員45名の製造業が月次締めを12営業日→4営業日へ短縮",
          channel: "LinkedIn",
          publishedDate: formatDateOffset(-6),
          publishedTime: "09:00",
          status: "分析完了",
          campaign: "BtoB導入事例",
          url: "https://cloud-keiri.example.jp/cases/manufacturing-45?utm_source=li",
          body: "紙の領収書・Excel経費精算から脱却し、月次決算の早期化を実現した愛知県内メーカー様のプロジェクト記録を公開。経営層が月初第4営業日に粗利を確認できる体制までの全工程です。",
          reach: 7420,
          impressions: 9100,
          likes: 168,
          saves: 112,
          clicks: 318,
          updatedAt: now,
        },
        {
          id: "mt_004",
          title: "YouTubeショート：領収書スマホ撮影→自動仕訳の60秒デモ",
          channel: "YouTube",
          publishedDate: formatDateOffset(-4),
          publishedTime: "18:00",
          status: "公開済",
          campaign: "製品デモ動画",
          url: "https://cloud-keiri.example.jp/demo/ocr-60sec?utm_source=yt",
          body: "出張帰りの新幹線のなかで、溜まった領収書10枚を60秒で仕訳登録する実演動画です。概要欄のリンクから無料トライアル環境をお試しいただけます。",
          reach: 22800,
          impressions: 29400,
          likes: 640,
          saves: 275,
          clicks: 390,
          updatedAt: now,
        },
        {
          id: "mt_005",
          title: "TikTok解説：個人事業主が法人化を検討すべき利益ライン",
          channel: "TikTok",
          publishedDate: formatDateOffset(-2),
          publishedTime: "20:00",
          status: "公開済",
          campaign: "認知拡大ショート",
          url: "https://cloud-keiri.example.jp/column/incorporation-line?utm_source=tt",
          body: "「利益800万円で法人化」は本当か？社会保険料と役員報酬のバランスまで含めて45秒で整理しました。",
          reach: 15900,
          impressions: 19200,
          likes: 510,
          saves: 340,
          clicks: 165,
          updatedAt: now,
        },
        {
          id: "mt_006",
          title: "月末オンライン無料相談会（経理DX個別診断）参加者募集",
          channel: "X",
          publishedDate: formatDateOffset(2),
          publishedTime: "12:00",
          status: "予約中",
          campaign: "ウェビナー集客",
          url: "https://cloud-keiri.example.jp/events/monthly-dx-clinic?utm_source=x",
          body: "今月末に「経理DX・請求書自動化 30分個別診断会（無料・限定10社）」を開催します。現状の業務フロー図をお持ちいただければ、削減できる工数とツール費をその場で試算します。",
          reach: 0,
          impressions: 0,
          likes: 0,
          saves: 0,
          clicks: 0,
          updatedAt: now,
        },
      ],
    }
  }

  /* ---------- IndexedDB & File System Access API ---------- */

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = window.indexedDB.open(FS_DB_NAME, 1)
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

  async function saveDirHandle(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  async function loadDirHandle() {
    try {
      const db = await openHandleDb()
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearDirHandle() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  async function writeStateToFolder() {
    if (!fsState.connected || !fsState.dirHandle) return
    try {
      const fileHandle = await fsState.dirHandle.getFileHandle(FS_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify({ version: 1, savedAt: nowIso(), ...state }, null, 2))
      await writable.close()
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
      renderStorageBar()
      showToast("フォルダへの書き込み権限が切れたため、ブラウザ内保存に切り替えました")
    }
  }

  async function initFolderHandle() {
    if (!fsState.supported) {
      renderStorageBar()
      return
    }
    const handle = await loadDirHandle()
    if (!handle) {
      renderStorageBar()
      return
    }
    fsState.dirHandle = handle
    fsState.folderName = handle.name || "選択済みフォルダ"
    try {
      const perm = await handle.queryPermission({ mode: "readwrite" })
      fsState.connected = perm === "granted"
      fsState.needsReconnect = perm !== "granted"
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
    }
    renderStorageBar()
  }

  async function connectFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に非対応のため、ブラウザ内保存を使用します")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsState.dirHandle = handle
      fsState.folderName = handle.name || "選択済みフォルダ"
      fsState.connected = true
      fsState.needsReconnect = false
      await saveDirHandle(handle)
      await writeStateToFolder()
      renderStorageBar()
      if (ui.activeTab === "data") renderDataTab()
      showToast(`フォルダ「${fsState.folderName}」へ自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!fsState.dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsState.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsState.connected = true
        fsState.needsReconnect = false
        await writeStateToFolder()
        renderStorageBar()
        if (ui.activeTab === "data") renderDataTab()
        showToast(`フォルダ「${fsState.folderName}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください")
    }
  }

  async function disconnectFolder() {
    fsState.dirHandle = null
    fsState.connected = false
    fsState.needsReconnect = false
    fsState.folderName = ""
    await clearDirHandle()
    renderStorageBar()
    if (ui.activeTab === "data") renderDataTab()
    showToast("フォルダ連携を解除し、ブラウザ内保存へ戻しました")
  }

  /* ---------- Persistence ---------- */

  function sanitizeState(raw) {
    const posts = Array.isArray(raw?.posts)
      ? raw.posts
          .filter((p) => p && typeof p === "object")
          .map((p) => ({
            id: String(p.id || generateId("mt")),
            title: String(p.title || "無題の投稿").trim(),
            channel: CHANNELS.includes(p.channel) ? p.channel : "X",
            publishedDate: String(p.publishedDate || formatDateOffset(0)),
            publishedTime: String(p.publishedTime || "12:00"),
            status: STATUSES.includes(p.status) ? p.status : "公開済",
            campaign: String(p.campaign || "").trim(),
            url: String(p.url || "").trim(),
            body: String(p.body || ""),
            reach: toInt(p.reach),
            impressions: toInt(p.impressions),
            likes: toInt(p.likes),
            saves: toInt(p.saves),
            clicks: toInt(p.clicks),
            updatedAt: String(p.updatedAt || nowIso()),
          }))
      : []
    return { posts }
  }

  function loadState() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        state = createSeedData()
        saveState({ skipFolder: true })
        return
      }
      state = sanitizeState(JSON.parse(saved))
    } catch {
      state = createSeedData()
    }
  }

  function saveState(options = {}) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ内ストレージへの保存に失敗しました")
    }
    if (!options.skipFolder && fsState.connected) {
      void writeStateToFolder()
    }
  }

  /* ---------- Rendering ---------- */

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")

    let text = "保存先：ブラウザ内（localStorage）に自動保存中"
    let buttons = ""

    if (fsState.supported) {
      if (fsState.connected) {
        bar.classList.add("is-connected")
        text = `保存先：PCフォルダ「${fsState.folderName} / ${FS_FILENAME}」に自動保存中`
      } else if (fsState.needsReconnect) {
        bar.classList.add("is-reconnect")
        text = `保存先：ブラウザ内保存中（前回フォルダ「${fsState.folderName}」は再接続で再開）`
        buttons = `<button type="button" class="btn btn-warning btn-sm" data-fs="reconnect">フォルダへ再接続</button>`
      } else {
        buttons = `<button type="button" class="btn btn-sm" data-fs="connect">PCフォルダ自動保存を設定</button>`
      }
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <span class="storage-status-text">${escapeHtml(text)}</span>
        <div class="btn-row">${buttons}</div>
      </div>
    `
  }

  function renderTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === ui.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== ui.activeTab)
    })
  }

  function getAvailableMonths() {
    const set = new Set()
    state.posts.forEach((p) => {
      if (p.publishedDate && p.publishedDate.length >= 7) {
        set.add(p.publishedDate.slice(0, 7))
      }
    })
    return Array.from(set).sort().reverse()
  }

  function renderDashboardTab() {
    const el = document.getElementById("tab-dashboard")
    const months = getAvailableMonths()

    const filtered = state.posts.filter((p) => {
      if (ui.dashMonth !== "all" && !p.publishedDate.startsWith(ui.dashMonth)) return false
      if (ui.dashChannel !== "all" && p.channel !== ui.dashChannel) return false
      return true
    })

    const totalReach = filtered.reduce((s, p) => s + toInt(p.reach), 0)
    const totalClicks = filtered.reduce((s, p) => s + toInt(p.clicks), 0)
    const totalSaves = filtered.reduce((s, p) => s + toInt(p.saves), 0)
    const measuredPosts = filtered.filter((p) => toInt(p.reach) > 0)
    const avgEr =
      measuredPosts.length > 0
        ? measuredPosts.reduce((s, p) => s + calcEr(p), 0) / measuredPosts.length
        : 0
    const avgCtr = totalReach > 0 ? (totalClicks / totalReach) * 100 : 0

    // Channel breakdown
    const channelStats = CHANNELS.map((ch) => {
      const items = filtered.filter((p) => p.channel === ch)
      const reach = items.reduce((s, p) => s + toInt(p.reach), 0)
      const clicks = items.reduce((s, p) => s + toInt(p.clicks), 0)
      const measured = items.filter((p) => toInt(p.reach) > 0)
      const er =
        measured.length > 0 ? measured.reduce((s, p) => s + calcEr(p), 0) / measured.length : 0
      return { ch, count: items.length, reach, clicks, er }
    }).filter((c) => c.count > 0)

    const maxReach = Math.max(1, ...channelStats.map((c) => c.reach))
    const maxClicks = Math.max(1, ...channelStats.map((c) => c.clicks))

    // Top posts by ER
    const topPosts = [...measuredPosts].sort((a, b) => calcEr(b) - calcEr(a)).slice(0, 4)

    // Time slot summary
    const slotMap = { "朝 (06-11時)": [], "昼 (12-17時)": [], "夜 (18-23時)": [] }
    measuredPosts.forEach((p) => {
      const hour = Number.parseInt(String(p.publishedTime || "12:00").split(":")[0], 10)
      if (hour < 12) slotMap["朝 (06-11時)"].push(p)
      else if (hour < 18) slotMap["昼 (12-17時)"].push(p)
      else slotMap["夜 (18-23時)"].push(p)
    })

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">月次集計フィルター</h2>
            <p class="card-subtitle">対象月・チャネルを切り替えると、リーチ・クリック・ERがリアルタイムで再集計されます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-nav="new-post">＋ 投稿・実績を追加</button>
          </div>
        </div>
        <div class="form-grid">
          <div class="field-group">
            <label class="field-label" for="dash-month">対象月</label>
            <select id="dash-month">
              <option value="all" ${ui.dashMonth === "all" ? "selected" : ""}>全期間</option>
              ${months
                .map(
                  (m) =>
                    `<option value="${escapeHtml(m)}" ${ui.dashMonth === m ? "selected" : ""}>${escapeHtml(m)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="dash-channel">チャネル</label>
            <select id="dash-channel">
              <option value="all" ${ui.dashChannel === "all" ? "selected" : ""}>すべてのSNS</option>
              ${CHANNELS.map(
                (ch) =>
                  `<option value="${escapeHtml(ch)}" ${ui.dashChannel === ch ? "selected" : ""}>${escapeHtml(ch)}</option>`,
              ).join("")}
            </select>
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">月間総リーチ</div>
          <div class="kpi-value is-primary">${fmtNum(totalReach)}</div>
          <div class="kpi-sub">計測対象 ${measuredPosts.length} 件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">総リンククリック数</div>
          <div class="kpi-value is-accent">${fmtNum(totalClicks)}</div>
          <div class="kpi-sub">平均CTR ${avgCtr.toFixed(2)}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均エンゲージメント率</div>
          <div class="kpi-value is-success">${avgEr.toFixed(2)}%</div>
          <div class="kpi-sub">保存・シェア合計 ${fmtNum(totalSaves)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">管理投稿数</div>
          <div class="kpi-value">${filtered.length} 件</div>
          <div class="kpi-sub">予約中 ${filtered.filter((p) => p.status === "予約中").length} 件</div>
        </div>
      </div>

      <div class="dash-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">チャネル別リーチ＆クリック比較</h3>
              <p class="card-subtitle">媒体ごとのリーチ規模と遷移クリック数を横バーで比較します。</p>
            </div>
          </div>
          ${
            channelStats.length === 0
              ? `<div class="empty-state">集計対象の投稿データがありません。</div>`
              : `<div class="bar-list">
                  ${channelStats
                    .map((c) => {
                      const reachPct = Math.round((c.reach / maxReach) * 100)
                      const clickPct = Math.round((c.clicks / maxClicks) * 100)
                      return `
                        <div class="bar-row">
                          <div class="bar-row-head">
                            <span class="bar-row-label">${escapeHtml(c.ch)}（${c.count}件）</span>
                            <span class="bar-row-metrics">リーチ ${fmtNum(c.reach)} ／ クリック ${fmtNum(c.clicks)} ／ 平均ER ${c.er.toFixed(2)}%</span>
                          </div>
                          <div class="bar-track" title="リーチ比 ${reachPct}%">
                            <div class="bar-fill" style="width: ${reachPct}%"></div>
                          </div>
                          <div class="bar-track" title="クリック比 ${clickPct}%">
                            <div class="bar-fill is-accent" style="width: ${clickPct}%"></div>
                          </div>
                        </div>
                      `
                    })
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">エンゲージメント率トップ投稿</h3>
              <p class="card-subtitle">反応率（(いいね＋保存＋クリック)÷リーチ）が高い勝ち投稿です。</p>
            </div>
          </div>
          ${
            topPosts.length === 0
              ? `<div class="empty-state">実績数値が入力された投稿がまだありません。</div>`
              : `<div class="rank-list">
                  ${topPosts
                    .map(
                      (p, idx) => `
                    <div class="rank-item">
                      <div class="rank-top">
                        <span class="badge badge-ch">#${idx + 1} ${escapeHtml(p.channel)}</span>
                        <span class="field-hint">${escapeHtml(p.publishedDate)} ${escapeHtml(p.publishedTime)}</span>
                      </div>
                      <div class="rank-title">${escapeHtml(p.title)}</div>
                      <div class="metric-pills">
                        <span class="metric-pill is-highlight">ER ${calcEr(p).toFixed(2)}%</span>
                        <span class="metric-pill">リーチ ${fmtNum(p.reach)}</span>
                        <span class="metric-pill">クリック ${fmtNum(p.clicks)}</span>
                        <span class="metric-pill">保存 ${fmtNum(p.saves)}</span>
                      </div>
                    </div>
                  `,
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">時間帯別パフォーマンス目安</h3>
            <p class="card-subtitle">投稿時間帯ごとの平均リーチと平均ERを比較し、次回の予約時間帯の参考にできます。</p>
          </div>
        </div>
        <div class="kpi-grid" style="grid-template-columns: repeat(3, minmax(0, 1fr)); margin-bottom: 0;">
          ${Object.entries(slotMap)
            .map(([label, items]) => {
              const avgR =
                items.length > 0
                  ? Math.round(items.reduce((s, p) => s + toInt(p.reach), 0) / items.length)
                  : 0
              const slotEr =
                items.length > 0 ? items.reduce((s, p) => s + calcEr(p), 0) / items.length : 0
              return `
                <div class="mini-stat">
                  <div class="mini-stat-label">${escapeHtml(label)}（${items.length}件）</div>
                  <div class="mini-stat-val is-primary">平均ER ${slotEr.toFixed(2)}%</div>
                  <div class="field-hint">平均リーチ ${fmtNum(avgR)}</div>
                </div>
              `
            })
            .join("")}
        </div>
      </div>
    `
  }

  function renderPostsTab() {
    const el = document.getElementById("tab-posts")
    const q = ui.search.trim().toLowerCase()

    const filtered = state.posts.filter((p) => {
      if (ui.filterChannel !== "all" && p.channel !== ui.filterChannel) return false
      if (ui.filterStatus !== "all" && p.status !== ui.filterStatus) return false
      if (q) {
        const hay = `${p.title} ${p.body} ${p.campaign} ${p.url}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    filtered.sort((a, b) => {
      if (ui.sort === "reach_desc") return toInt(b.reach) - toInt(a.reach)
      if (ui.sort === "clicks_desc") return toInt(b.clicks) - toInt(a.clicks)
      if (ui.sort === "er_desc") return calcEr(b) - calcEr(a)
      return `${b.publishedDate} ${b.publishedTime}`.localeCompare(
        `${a.publishedDate} ${a.publishedTime}`,
      )
    })

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">投稿・実績データ一覧（${filtered.length} 件）</h2>
            <p class="card-subtitle">キーワード・チャネル・ステータスで絞り込み、実績の編集や本文コピーができます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-nav="new-post">＋ 新規登録</button>
            <button type="button" class="btn btn-sm" id="posts-reset-filter">絞り込み解除</button>
          </div>
        </div>
        <div class="filter-grid">
          <div class="field-group">
            <label class="field-label" for="posts-search">キーワード</label>
            <input type="search" id="posts-search" value="${escapeHtml(ui.search)}" placeholder="タイトル・本文・キャンペーン..." />
          </div>
          <div class="field-group">
            <label class="field-label" for="posts-channel">チャネル</label>
            <select id="posts-channel">
              <option value="all" ${ui.filterChannel === "all" ? "selected" : ""}>すべて</option>
              ${CHANNELS.map(
                (ch) =>
                  `<option value="${escapeHtml(ch)}" ${ui.filterChannel === ch ? "selected" : ""}>${escapeHtml(ch)}</option>`,
              ).join("")}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="posts-status">ステータス</label>
            <select id="posts-status">
              <option value="all" ${ui.filterStatus === "all" ? "selected" : ""}>すべて</option>
              ${STATUSES.map(
                (st) =>
                  `<option value="${escapeHtml(st)}" ${ui.filterStatus === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
              ).join("")}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="posts-sort">並び順</label>
            <select id="posts-sort">
              <option value="date_desc" ${ui.sort === "date_desc" ? "selected" : ""}>公開日（新しい順）</option>
              <option value="reach_desc" ${ui.sort === "reach_desc" ? "selected" : ""}>リーチ数（多い順）</option>
              <option value="clicks_desc" ${ui.sort === "clicks_desc" ? "selected" : ""}>クリック数（多い順）</option>
              <option value="er_desc" ${ui.sort === "er_desc" ? "selected" : ""}>ER（高い順）</option>
            </select>
          </div>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">該当する投稿データがありません。</div>`
          : `<div class="record-list">
              ${filtered
                .map(
                  (p) => `
                <article class="record-card">
                  <div class="record-top">
                    <div style="min-width:0; flex: 1 1 220px;">
                      <div class="btn-row" style="margin-bottom:4px;">
                        <span class="badge badge-ch">${escapeHtml(p.channel)}</span>
                        <span class="badge badge-status-${escapeHtml(p.status)}">${escapeHtml(p.status)}</span>
                        ${p.campaign ? `<span class="field-hint">施策：${escapeHtml(p.campaign)}</span>` : ""}
                      </div>
                      <h3 class="record-title">${escapeHtml(p.title)}</h3>
                    </div>
                    <span class="record-date">${escapeHtml(p.publishedDate)} ${escapeHtml(p.publishedTime)}</span>
                  </div>
                  <p class="record-body">${escapeHtml(p.body)}</p>
                  ${p.url ? `<div class="field-hint">遷移先URL：${escapeHtml(p.url)}</div>` : ""}
                  <div class="record-metrics-grid">
                    <div class="mini-stat"><div class="mini-stat-label">リーチ</div><div class="mini-stat-val">${fmtNum(p.reach)}</div></div>
                    <div class="mini-stat"><div class="mini-stat-label">インプ</div><div class="mini-stat-val">${fmtNum(p.impressions)}</div></div>
                    <div class="mini-stat"><div class="mini-stat-label">いいね</div><div class="mini-stat-val">${fmtNum(p.likes)}</div></div>
                    <div class="mini-stat"><div class="mini-stat-label">保存・シェア</div><div class="mini-stat-val">${fmtNum(p.saves)}</div></div>
                    <div class="mini-stat"><div class="mini-stat-label">クリック</div><div class="mini-stat-val">${fmtNum(p.clicks)}</div></div>
                    <div class="mini-stat"><div class="mini-stat-label">ER / CTR</div><div class="mini-stat-val is-primary">${calcEr(p).toFixed(2)}% / ${calcCtr(p).toFixed(2)}%</div></div>
                  </div>
                  <div class="btn-row">
                    <button type="button" class="btn btn-secondary btn-sm" data-post-action="copy" data-id="${escapeHtml(p.id)}">本文コピー</button>
                    <button type="button" class="btn btn-sm" data-post-action="edit" data-id="${escapeHtml(p.id)}">編集・数値更新</button>
                    <button type="button" class="btn btn-danger btn-sm" data-post-action="delete" data-id="${escapeHtml(p.id)}">削除</button>
                  </div>
                </article>
              `,
                )
                .join("")}
            </div>`
      }
    `
  }

  function renderFormTab() {
    const el = document.getElementById("tab-form")
    const target = ui.editingId ? state.posts.find((p) => p.id === ui.editingId) : null
    const data = target || {
      title: "",
      channel: "X",
      publishedDate: formatDateOffset(0),
      publishedTime: "12:00",
      status: "公開済",
      campaign: "",
      url: "",
      body: "",
      reach: 0,
      impressions: 0,
      likes: 0,
      saves: 0,
      clicks: 0,
    }

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${target ? "投稿＆実績データを編集" : "新規投稿＆月次実績を登録"}</h2>
            <p class="card-subtitle">リーチ・クリック・反応数を入力すると、ER（エンゲージメント率）とCTRを自動計算します。</p>
          </div>
        </div>

        ${
          target
            ? `<div class="edit-banner">
                <span>「${escapeHtml(target.title)}」を編集中です</span>
                <button type="button" class="btn btn-sm" id="cancel-edit-btn">編集をキャンセル</button>
              </div>`
            : ""
        }

        <form id="metricool-form" novalidate>
          <div class="form-grid">
            <div class="field-group form-full">
              <label class="field-label" for="f-title"><span>投稿タイトル / 施策メモ<span class="req">*</span></span></label>
              <input type="text" id="f-title" value="${escapeHtml(data.title)}" placeholder="例：月次決算チェックリスト配布（Xスレッド）" required />
            </div>

            <div class="field-group">
              <label class="field-label" for="f-channel"><span>チャネル<span class="req">*</span></span></label>
              <select id="f-channel">
                ${CHANNELS.map(
                  (ch) =>
                    `<option value="${escapeHtml(ch)}" ${data.channel === ch ? "selected" : ""}>${escapeHtml(ch)}</option>`,
                ).join("")}
              </select>
            </div>

            <div class="field-group">
              <label class="field-label" for="f-status"><span>ステータス<span class="req">*</span></span></label>
              <select id="f-status">
                ${STATUSES.map(
                  (st) =>
                    `<option value="${escapeHtml(st)}" ${data.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
                ).join("")}
              </select>
            </div>

            <div class="field-group">
              <label class="field-label" for="f-date"><span>公開（予定）日<span class="req">*</span></span></label>
              <input type="date" id="f-date" value="${escapeHtml(data.publishedDate)}" required />
            </div>

            <div class="field-group">
              <label class="field-label" for="f-time"><span>公開時刻<span class="req">*</span></span></label>
              <input type="time" id="f-time" value="${escapeHtml(data.publishedTime)}" required />
            </div>

            <div class="field-group">
              <label class="field-label" for="f-campaign"><span>キャンペーン / カテゴリ</span></label>
              <input type="text" id="f-campaign" value="${escapeHtml(data.campaign)}" placeholder="例：資料請求リード獲得" />
            </div>

            <div class="field-group">
              <label class="field-label" for="f-url"><span>遷移先URL（UTM付き等）</span></label>
              <input type="url" id="f-url" value="${escapeHtml(data.url)}" placeholder="https://example.jp/..." />
            </div>

            <div class="field-group form-full">
              <label class="field-label" for="f-body"><span>投稿本文<span class="req">*</span></span></label>
              <textarea id="f-body" rows="4" placeholder="投稿本文を入力してください..." required>${escapeHtml(data.body)}</textarea>
            </div>

            <div class="field-group form-full">
              <div class="field-label"><span>実績数値（予約中の場合は0のままで保存できます）</span></div>
              <div class="metrics-form-grid">
                <div class="field-group">
                  <label class="field-hint" for="f-reach">リーチ数</label>
                  <input type="number" id="f-reach" min="0" value="${toInt(data.reach)}" />
                </div>
                <div class="field-group">
                  <label class="field-hint" for="f-impressions">インプレッション</label>
                  <input type="number" id="f-impressions" min="0" value="${toInt(data.impressions)}" />
                </div>
                <div class="field-group">
                  <label class="field-hint" for="f-likes">いいね・反応</label>
                  <input type="number" id="f-likes" min="0" value="${toInt(data.likes)}" />
                </div>
                <div class="field-group">
                  <label class="field-hint" for="f-saves">保存・シェア</label>
                  <input type="number" id="f-saves" min="0" value="${toInt(data.saves)}" />
                </div>
                <div class="field-group">
                  <label class="field-hint" for="f-clicks">リンククリック</label>
                  <input type="number" id="f-clicks" min="0" value="${toInt(data.clicks)}" />
                </div>
              </div>
            </div>

            <div class="field-group form-full">
              <div class="calc-preview" id="live-calc-preview"></div>
            </div>
          </div>

          <div class="btn-row" style="margin-top: 16px">
            <button type="submit" class="btn btn-primary">${target ? "変更を保存" : "投稿＆実績を保存"}</button>
            <button type="button" class="btn" id="reset-form-btn">入力をクリア</button>
          </div>
        </form>
      </div>
    `
    updateLiveCalc()
  }

  function updateLiveCalc() {
    const box = document.getElementById("live-calc-preview")
    if (!box) return
    const temp = {
      reach: document.getElementById("f-reach")?.value,
      likes: document.getElementById("f-likes")?.value,
      saves: document.getElementById("f-saves")?.value,
      clicks: document.getElementById("f-clicks")?.value,
    }
    const er = calcEr(temp)
    const ctr = calcCtr(temp)
    box.textContent = `自動計算プレビュー：エンゲージメント率（ER） ${er.toFixed(2)}% ／ クリック率（CTR） ${ctr.toFixed(2)}%`
  }

  function renderDataTab() {
    const el = document.getElementById("tab-data")
    let fsDesc = `PC版Chrome / Edge等では、手元のフォルダを選択すると変更のたびに <code>${FS_FILENAME}</code> へ自動保存されます。非対応ブラウザではブラウザ内（localStorage）に自動保存されます。`
    let fsButtons = `<button type="button" class="btn btn-primary btn-sm" data-fs="connect">保存先フォルダを選択</button>`

    if (!fsState.supported) {
      fsDesc =
        "お使いのブラウザはFile System Access API非対応のため、ブラウザ内（localStorage）に自動保存しています。"
      fsButtons = ""
    } else if (fsState.connected) {
      fsDesc = `現在、PCフォルダ「${escapeHtml(fsState.folderName)}」内の <code>${FS_FILENAME}</code> へ自動保存中です。`
      fsButtons = `
        <button type="button" class="btn btn-primary btn-sm" data-fs="connect">保存先フォルダを変更</button>
        <button type="button" class="btn btn-sm" data-fs="disconnect">フォルダ連携を解除</button>
      `
    } else if (fsState.needsReconnect) {
      fsDesc = `前回フォルダ「${escapeHtml(fsState.folderName)}」への再接続が必要です。`
      fsButtons = `
        <button type="button" class="btn btn-warning btn-sm" data-fs="reconnect">フォルダへ再接続</button>
        <button type="button" class="btn btn-sm" data-fs="connect">別のフォルダを選択</button>
        <button type="button" class="btn btn-sm" data-fs="disconnect">連携を解除</button>
      `
    }

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">データ保存・レポート出力・初期化</h2>
            <p class="card-subtitle">月次レポート用のCSV書き出しやJSONバックアップ・復元をすべてブラウザ内で実行します。</p>
          </div>
        </div>
        <div class="data-grid">
          <div class="data-box">
            <h3>PCフォルダ自動保存（File System Access API）</h3>
            <p>${fsDesc}</p>
            <div class="btn-row">${fsButtons}</div>
          </div>

          <div class="data-box">
            <h3>月次レポートCSV出力（UTF-8 BOM付き）</h3>
            <p>全投稿の実績数値（リーチ・インプ・反応・保存・クリック・ER・CTR）をExcel対応CSVで書き出します。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-data-action="csv">CSVをダウンロード</button>
            </div>
          </div>

          <div class="data-box">
            <h3>JSONバックアップ / 復元</h3>
            <p>現在の全データをJSON形式で保存・復元できます。別PCへの移行や月次アーカイブに便利です。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-data-action="json-export">JSONをバックアップ</button>
              <label class="btn btn-sm" for="metricool-json-import">JSONから復元</label>
              <input type="file" id="metricool-json-import" class="file-input-hidden" accept="application/json,.json" />
            </div>
          </div>

          <div class="data-box danger-zone">
            <h3>サンプル再投入・全データ初期化</h3>
            <p>日本企業のサンプルデータ（6件）を戻すか、全データを0件に初期化できます（実行前に確認ダイアログが表示されます）。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-warning btn-sm" data-data-action="reseed">サンプルデータを再投入</button>
              <button type="button" class="btn btn-danger btn-sm" data-data-action="reset">全データを0件に初期化</button>
            </div>
          </div>
        </div>
      </div>
    `
  }

  function renderAll() {
    renderStorageBar()
    renderTabs()
    renderDashboardTab()
    renderPostsTab()
    renderFormTab()
    renderDataTab()
  }

  /* ---------- CSV / JSON ---------- */

  function csvEscape(v) {
    const s = String(v ?? "")
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  function exportCsv() {
    const headers = [
      "ID",
      "公開日",
      "時刻",
      "チャネル",
      "ステータス",
      "キャンペーン",
      "タイトル",
      "リーチ",
      "インプレッション",
      "いいね",
      "保存・シェア",
      "クリック",
      "ER(%)",
      "CTR(%)",
      "遷移先URL",
      "本文",
    ]
    const rows = state.posts.map((p) =>
      [
        p.id,
        p.publishedDate,
        p.publishedTime,
        p.channel,
        p.status,
        p.campaign,
        p.title,
        p.reach,
        p.impressions,
        p.likes,
        p.saves,
        p.clicks,
        calcEr(p).toFixed(2),
        calcCtr(p).toFixed(2),
        p.url,
        p.body,
      ]
        .map(csvEscape)
        .join(","),
    )
    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `metricool-daitai-report-${formatDateOffset(0)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast("UTF-8 BOM付き月次レポートCSVをダウンロードしました")
  }

  function exportJson() {
    const blob = new Blob(
      [JSON.stringify({ version: 1, exportedAt: nowIso(), ...state }, null, 2)],
      {
        type: "application/json;charset=utf-8;",
      },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `metricool-daitai-backup-${formatDateOffset(0)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast("JSONバックアップをダウンロードしました")
  }

  function importJson(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || !Array.isArray(parsed.posts)) {
          showToast("JSON形式が正しくありません")
          return
        }
        if (
          !window.confirm(
            `読み込んだバックアップ（${parsed.posts.length} 件）で現在のデータを上書き復元しますか？`,
          )
        ) {
          return
        }
        state = sanitizeState(parsed)
        ui.editingId = null
        saveState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      }
    }
    reader.readAsText(file, "utf-8")
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    document.getElementById("main-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn")
      if (!btn) return
      ui.activeTab = btn.dataset.tab
      renderTabs()
    })

    document.body.addEventListener("click", async (e) => {
      const fsBtn = e.target.closest("[data-fs]")
      if (fsBtn) {
        if (fsBtn.dataset.fs === "connect") await connectFolder()
        if (fsBtn.dataset.fs === "reconnect") await reconnectFolder()
        if (fsBtn.dataset.fs === "disconnect") await disconnectFolder()
        return
      }

      const navBtn = e.target.closest('[data-nav="new-post"]')
      if (navBtn) {
        ui.editingId = null
        ui.activeTab = "form"
        renderTabs()
        renderFormTab()
        window.scrollTo({ top: 0, behavior: "smooth" })
        return
      }

      if (e.target.id === "posts-reset-filter") {
        ui.search = ""
        ui.filterChannel = "all"
        ui.filterStatus = "all"
        ui.sort = "date_desc"
        renderPostsTab()
        showToast("絞り込み条件を解除しました")
        return
      }

      if (e.target.id === "cancel-edit-btn" || e.target.id === "reset-form-btn") {
        ui.editingId = null
        renderFormTab()
        showToast("フォームを初期化しました")
        return
      }

      const postBtn = e.target.closest("[data-post-action]")
      if (postBtn) {
        const action = postBtn.dataset.postAction
        const id = postBtn.dataset.id
        const post = state.posts.find((p) => p.id === id)
        if (!post) return
        if (action === "copy") {
          const ok = await copyToClipboard(post.body)
          showToast(ok ? "投稿本文をコピーしました" : "コピーに失敗しました")
        } else if (action === "edit") {
          ui.editingId = post.id
          ui.activeTab = "form"
          renderTabs()
          renderFormTab()
          window.scrollTo({ top: 0, behavior: "smooth" })
        } else if (action === "delete") {
          if (!window.confirm(`「${post.title}」を削除しますか？`)) return
          state.posts = state.posts.filter((p) => p.id !== id)
          if (ui.editingId === id) ui.editingId = null
          saveState()
          renderAll()
          showToast("投稿データを削除しました")
        }
        return
      }

      const dataBtn = e.target.closest("[data-data-action]")
      if (dataBtn) {
        const act = dataBtn.dataset.dataAction
        if (act === "csv") exportCsv()
        else if (act === "json-export") exportJson()
        else if (act === "reseed") {
          if (
            !window.confirm("現在のデータを上書きして、サンプルデータ（6件）を再投入しますか？")
          ) {
            return
          }
          state = createSeedData()
          ui.editingId = null
          saveState()
          renderAll()
          showToast("サンプルデータを再投入しました")
        } else if (act === "reset") {
          if (!window.confirm("すべての投稿・実績データを0件に初期化します。よろしいですか？")) {
            return
          }
          state = { posts: [] }
          ui.editingId = null
          saveState()
          renderAll()
          showToast("全データを0件に初期化しました")
        }
      }
    })

    document.body.addEventListener("change", (e) => {
      const id = e.target.id
      if (id === "dash-month") {
        ui.dashMonth = e.target.value
        renderDashboardTab()
      } else if (id === "dash-channel") {
        ui.dashChannel = e.target.value
        renderDashboardTab()
      } else if (id === "posts-channel") {
        ui.filterChannel = e.target.value
        renderPostsTab()
      } else if (id === "posts-status") {
        ui.filterStatus = e.target.value
        renderPostsTab()
      } else if (id === "posts-sort") {
        ui.sort = e.target.value
        renderPostsTab()
      } else if (id === "metricool-json-import") {
        importJson(e.target.files?.[0])
        e.target.value = ""
      }
    })

    document.body.addEventListener("input", (e) => {
      const id = e.target.id
      if (id === "posts-search") {
        ui.search = e.target.value
        renderPostsTab()
        const input = document.getElementById("posts-search")
        if (input) {
          input.focus()
          input.setSelectionRange(input.value.length, input.value.length)
        }
      } else if (["f-reach", "f-likes", "f-saves", "f-clicks"].includes(id)) {
        updateLiveCalc()
      }
    })

    document.body.addEventListener("submit", (e) => {
      if (e.target.id !== "metricool-form") return
      e.preventDefault()

      const title = document.getElementById("f-title").value.trim()
      const channel = document.getElementById("f-channel").value
      const status = document.getElementById("f-status").value
      const publishedDate = document.getElementById("f-date").value
      const publishedTime = document.getElementById("f-time").value
      const campaign = document.getElementById("f-campaign").value.trim()
      const url = document.getElementById("f-url").value.trim()
      const body = document.getElementById("f-body").value.trim()
      const reach = toInt(document.getElementById("f-reach").value)
      const impressions = toInt(document.getElementById("f-impressions").value)
      const likes = toInt(document.getElementById("f-likes").value)
      const saves = toInt(document.getElementById("f-saves").value)
      const clicks = toInt(document.getElementById("f-clicks").value)

      if (!title || !publishedDate || !publishedTime || !body) {
        showToast("必須項目（タイトル・公開日時・投稿本文）を入力してください")
        return
      }

      if (ui.editingId) {
        const target = state.posts.find((p) => p.id === ui.editingId)
        if (target) {
          Object.assign(target, {
            title,
            channel,
            status,
            publishedDate,
            publishedTime,
            campaign,
            url,
            body,
            reach,
            impressions,
            likes,
            saves,
            clicks,
            updatedAt: nowIso(),
          })
        }
        showToast("投稿・実績データを更新しました")
      } else {
        state.posts.unshift({
          id: generateId("mt"),
          title,
          channel,
          status,
          publishedDate,
          publishedTime,
          campaign,
          url,
          body,
          reach,
          impressions,
          likes,
          saves,
          clicks,
          updatedAt: nowIso(),
        })
        showToast("新規投稿・実績データを保存しました")
      }

      ui.editingId = null
      saveState()
      ui.activeTab = "dashboard"
      renderAll()
    })
  }

  function init() {
    loadState()
    bindEvents()
    renderAll()
    void initFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
