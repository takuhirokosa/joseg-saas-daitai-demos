;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_istep_daitai_v1"
  const FS_DB_NAME = "istep-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "istep-daitai-data.json"

  const TRIGGER_TYPES = [
    "リールコメント",
    "フィード投稿コメント",
    "ストーリーズ返信",
    "インスタライブコメント",
  ]

  function createSampleCampaigns() {
    return [
      {
        id: "is-1",
        title: "冬新作アウター「コート」コメント→DMカタログ＆抽選",
        account: "株式会社ルミナアパレル",
        triggerType: "リールコメント",
        keyword: "コート",
        status: "稼働中",
        lotteryEnabled: true,
        winRate: 15,
        dmSent: 420,
        clicks: 286,
        lotteryEntries: 380,
        lotteryWins: 57,
        dmBody:
          "コメントありがとうございます！冬新作アウターのデジタルカタログをお届けします。\nそのまま抽選ボタンをタップすると10%OFFクーポンが当たります！",
        quickReplies: ["カタログを見る", "10%OFF抽選に参加", "店舗在庫を確認"],
        updatedAt: "2026-12-06",
      },
      {
        id: "is-2",
        title: "プロテイン無料試飲「ほしい」コメント→LP誘導DM",
        account: "ウェルネスフーズ合同会社",
        triggerType: "フィード投稿コメント",
        keyword: "ほしい",
        status: "稼働中",
        lotteryEnabled: true,
        winRate: 20,
        dmSent: 315,
        clicks: 198,
        lotteryEntries: 290,
        lotteryWins: 58,
        dmBody:
          "ご応募ありがとうございます！\nホエイプロテイン3種お試しセットの専用ページはこちらです。当選結果はDM内ですぐご確認いただけます。",
        quickReplies: ["お試しセット詳細", "抽選結果を見る"],
        updatedAt: "2026-12-05",
      },
      {
        id: "is-3",
        title: "ストーリーズ「診断」返信→パーソナル肌質診断フロー",
        account: "ボタニカルコスメ花鳥",
        triggerType: "ストーリーズ返信",
        keyword: "診断",
        status: "稼働中",
        lotteryEnabled: false,
        winRate: 0,
        dmSent: 260,
        clicks: 184,
        lotteryEntries: 0,
        lotteryWins: 0,
        dmBody:
          "ストーリーズへのリアクションありがとうございます！\n30秒で終わる肌質診断をスタートします。今一番気になるお悩みをタップしてください。",
        quickReplies: ["乾燥・つっぱり", "毛穴・テカリ", "敏感・ゆらぎ"],
        updatedAt: "2026-12-06",
      },
      {
        id: "is-4",
        title: "インスタライブ「資料」コメント→オンライン講座PDF送付",
        account: "キャリアスクールみらい",
        triggerType: "インスタライブコメント",
        keyword: "資料",
        status: "稼働中",
        lotteryEnabled: false,
        winRate: 0,
        dmSent: 195,
        clicks: 152,
        lotteryEntries: 0,
        lotteryWins: 0,
        dmBody:
          "ライブご視聴ありがとうございます！\n本日解説した「未経験からのWebデザインロードマップPDF」をお送りします。",
        quickReplies: ["PDFを受け取る", "無料相談を予約"],
        updatedAt: "2026-12-04",
      },
      {
        id: "is-5",
        title: "新店舗オープン「名古屋」コメント→ドリンク1杯無料抽選",
        account: "ロースタリーカフェ青葉",
        triggerType: "リールコメント",
        keyword: "名古屋",
        status: "稼働中",
        lotteryEnabled: true,
        winRate: 30,
        dmSent: 510,
        clicks: 342,
        lotteryEntries: 465,
        lotteryWins: 140,
        dmBody:
          "オープン記念リールへのコメントありがとうございます！\n栄店限定のスペシャルティコーヒー1杯無料抽選にチャレンジできます。",
        quickReplies: ["今すぐ抽選する", "店舗アクセスを見る"],
        updatedAt: "2026-12-06",
      },
      {
        id: "is-6",
        title: "決算セール「クーポン」コメント→ECシークレット会場案内",
        account: "北欧キッチン雑貨ノルド",
        triggerType: "フィード投稿コメント",
        keyword: "クーポン",
        status: "停止中",
        lotteryEnabled: false,
        winRate: 0,
        dmSent: 180,
        clicks: 112,
        lotteryEntries: 0,
        lotteryWins: 0,
        dmBody:
          "セール案内をご希望いただきありがとうございます。\n会員限定のシークレット会場URLと割引コードをお送りします。",
        quickReplies: ["セール会場へ", "人気ランキング"],
        updatedAt: "2026-11-28",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "campaigns",
      campaigns: createSampleCampaigns(),
      filters: {
        query: "",
        triggerType: "all",
        status: "all",
      },
      builder: {
        title: "年末感謝「ギフト」コメント→DM案内＆抽選シナリオ",
        account: "株式会社ルミナアパレル",
        triggerType: "リールコメント",
        keyword: "ギフト",
        dmBody:
          "コメントありがとうございます！\n年末限定ギフト特集ページと、最大20%OFFクーポンが当たる抽選をお届けします。",
        quickReplies: "ギフト特集を見る, 抽選に参加する, 配送スケジュール",
        lotteryEnabled: true,
        winRate: 25,
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingCampaignId = null
  let lastLotteryOutcome = ""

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
        builder: { ...base.builder, ...(parsed.builder || {}) },
        campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : base.campaigns,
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
          if (parsed && Array.isArray(parsed.campaigns)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore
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

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です。")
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
    showToast("PCフォルダ連携を解除しました")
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
              : `<span style="font-size:0.78rem;">※フォルダ自動保存はChrome/Edge対応</span>`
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

  // Tab 1: Campaigns & Triggers
  function renderCampaignsTab() {
    const panel = document.getElementById("tab-campaigns")
    const totalDm = state.campaigns.reduce((s, c) => s + (Number(c.dmSent) || 0), 0)
    const totalClicks = state.campaigns.reduce((s, c) => s + (Number(c.clicks) || 0), 0)
    const avgCtr = totalDm > 0 ? Math.round((totalClicks / totalDm) * 100) : 0
    const activeCount = state.campaigns.filter((c) => c.status === "稼働中").length
    const totalWins = state.campaigns.reduce((s, c) => s + (Number(c.lotteryWins) || 0), 0)

    const q = state.filters.query.trim().toLowerCase()
    const filtered = state.campaigns.filter((c) => {
      if (state.filters.triggerType !== "all" && c.triggerType !== state.filters.triggerType)
        return false
      if (state.filters.status !== "all" && c.status !== state.filters.status) return false
      if (q) {
        const hay =
          `${c.title} ${c.account} ${c.keyword} ${c.triggerType} ${c.dmBody}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働中のInstagram施策</div>
          <div class="kpi-value primary">${activeCount}件</div>
          <div class="kpi-sub">全登録 ${state.campaigns.length}件中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">自動DM送信累計</div>
          <div class="kpi-value">${totalDm.toLocaleString("ja-JP")}通</div>
          <div class="kpi-sub">コメント・ストーリー起点</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均URLクリック率</div>
          <div class="kpi-value accent">${avgCtr}%</div>
          <div class="kpi-sub">累計クリック ${totalClicks.toLocaleString("ja-JP")}回</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">抽選当選件数</div>
          <div class="kpi-value success">${totalWins.toLocaleString("ja-JP")}名</div>
          <div class="kpi-sub">抽選機能ON施策の合計</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Instagram施策・トリガー一覧</h2>
            <p class="card-subtitle">リール・投稿・ストーリー・ライブごとの反応キーワードと成果を一覧管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-campaign">＋ 新規施策を登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="camp-query" class="form-input" placeholder="施策名・企業名・キーワードで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="camp-trigger" class="form-select">
            <option value="all">すべてのトリガー</option>
            ${TRIGGER_TYPES.map((t) => `<option value="${t}" ${state.filters.triggerType === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>
          <select id="camp-status" class="form-select">
            <option value="all">すべての状態</option>
            <option value="稼働中" ${state.filters.status === "稼働中" ? "selected" : ""}>稼働中</option>
            <option value="停止中" ${state.filters.status === "停止中" ? "selected" : ""}>停止中</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する施策がありません</h3><p>検索条件を変更するか、新規施策を登録してください。</p></div>`
            : `<div class="item-list">
                ${filtered
                  .map((c) => {
                    const ctr = c.dmSent > 0 ? Math.round((c.clicks / c.dmSent) * 100) : 0
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h3 class="item-name">${escapeHtml(c.title)}</h3>
                            <span class="badge ${c.status === "稼働中" ? "badge-active" : "badge-paused"}">${escapeHtml(c.status)}</span>
                            <span class="badge badge-trigger">${escapeHtml(c.triggerType)}</span>
                            ${c.lotteryEnabled ? `<span class="badge badge-lottery">抽選あり（${c.winRate}%）</span>` : ""}
                          </div>
                          <div class="item-actions">
                            <button type="button" class="btn btn-sm" data-load-camp="${escapeHtml(c.id)}">設計画面で開く</button>
                            <button type="button" class="btn btn-sm" data-edit-camp="${escapeHtml(c.id)}">編集</button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-camp="${escapeHtml(c.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>運用アカウント：<strong>${escapeHtml(c.account)}</strong></span>
                          <span>トリガー語：<strong>「${escapeHtml(c.keyword)}」</strong></span>
                          <span>DM送信：<strong>${Number(c.dmSent).toLocaleString("ja-JP")}通</strong></span>
                          <span>クリック：<strong>${Number(c.clicks).toLocaleString("ja-JP")}回（${ctr}%）</strong></span>
                        </div>
                        <p class="item-notes">${escapeHtml(c.dmBody)}</p>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document
      .getElementById("btn-add-campaign")
      .addEventListener("click", () => openCampaignModal(null))
    document.getElementById("camp-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderCampaignsTab()
    })
    document.getElementById("camp-trigger").addEventListener("change", (e) => {
      state.filters.triggerType = e.target.value
      renderCampaignsTab()
    })
    document.getElementById("camp-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderCampaignsTab()
    })

    panel.querySelectorAll("[data-load-camp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = state.campaigns.find((x) => x.id === btn.getAttribute("data-load-camp"))
        if (!c) return
        state.builder = {
          title: c.title,
          account: c.account,
          triggerType: c.triggerType,
          keyword: c.keyword,
          dmBody: c.dmBody,
          quickReplies: (c.quickReplies || []).join(", "),
          lotteryEnabled: Boolean(c.lotteryEnabled),
          winRate: Number(c.winRate) || 0,
        }
        lastLotteryOutcome = ""
        switchTab("scenario")
        showToast("施策を設計画面へ読み込みました")
      })
    })
    panel.querySelectorAll("[data-edit-camp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = state.campaigns.find((x) => x.id === btn.getAttribute("data-edit-camp"))
        if (c) openCampaignModal(c)
      })
    })
    panel.querySelectorAll("[data-del-camp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-camp")
        if (!window.confirm("このInstagram施策を削除しますか？")) return
        state.campaigns = state.campaigns.filter((x) => x.id !== id)
        persistState()
        renderCampaignsTab()
        showToast("施策を削除しました")
      })
    })
  }

  function openCampaignModal(camp) {
    editingCampaignId = camp ? camp.id : null
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${camp ? "Instagram施策を編集" : "新規Instagram施策を登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="camp-modal-form">
          <div class="form-group">
            <label class="form-label" for="mc-title">施策タイトル *</label>
            <input type="text" id="mc-title" class="form-input" required value="${escapeHtml(camp ? camp.title : "")}" placeholder="例：冬新作「コート」コメント抽選" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-account">運用企業・アカウント名</label>
              <input type="text" id="mc-account" class="form-input" value="${escapeHtml(camp ? camp.account : "")}" placeholder="例：株式会社ルミナアパレル" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-status">ステータス</label>
              <select id="mc-status" class="form-select">
                <option value="稼働中" ${(camp ? camp.status : "稼働中") === "稼働中" ? "selected" : ""}>稼働中</option>
                <option value="停止中" ${camp && camp.status === "停止中" ? "selected" : ""}>停止中</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-trigger">トリガー種別</label>
              <select id="mc-trigger" class="form-select">
                ${TRIGGER_TYPES.map((t) => `<option value="${t}" ${(camp ? camp.triggerType : TRIGGER_TYPES[0]) === t ? "selected" : ""}>${t}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-keyword">反応キーワード *</label>
              <input type="text" id="mc-keyword" class="form-input" required value="${escapeHtml(camp ? camp.keyword : "")}" placeholder="例：コート" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-dm">自動DM送信数</label>
              <input type="number" id="mc-dm" class="form-input" min="0" value="${camp ? Number(camp.dmSent) : 100}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-clicks">URLクリック数</label>
              <input type="number" id="mc-clicks" class="form-input" min="0" value="${camp ? Number(camp.clicks) : 65}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-lottery">抽選機能</label>
              <select id="mc-lottery" class="form-select">
                <option value="true" ${camp && camp.lotteryEnabled ? "selected" : ""}>ON（抽選あり）</option>
                <option value="false" ${!camp || !camp.lotteryEnabled ? "selected" : ""}>OFF（通常DMのみ）</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-winrate">当選確率（%）</label>
              <input type="number" id="mc-winrate" class="form-input" min="0" max="100" value="${camp ? Number(camp.winRate) : 20}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mc-body">自動返信DM本文</label>
            <textarea id="mc-body" class="form-textarea">${escapeHtml(camp ? camp.dmBody : "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${camp ? "更新する" : "登録する"}</button>
          </div>
        </form>
      </div>
    `
    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
      editingCampaignId = null
    }
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("camp-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = document.getElementById("mc-title").value.trim()
      const keyword = document.getElementById("mc-keyword").value.trim()
      if (!title || !keyword) return
      const dmSent = Math.max(0, Number(document.getElementById("mc-dm").value) || 0)
      const clicks = Math.max(0, Number(document.getElementById("mc-clicks").value) || 0)
      const lotteryEnabled = document.getElementById("mc-lottery").value === "true"
      const winRate = lotteryEnabled
        ? Math.min(100, Math.max(0, Number(document.getElementById("mc-winrate").value) || 0))
        : 0
      const existing = editingCampaignId
        ? state.campaigns.find((x) => x.id === editingCampaignId)
        : null
      const payload = {
        id: editingCampaignId || `is-${Date.now()}`,
        title,
        account: document.getElementById("mc-account").value.trim() || "自社Instagram公式",
        triggerType: document.getElementById("mc-trigger").value,
        keyword,
        status: document.getElementById("mc-status").value,
        lotteryEnabled,
        winRate,
        dmSent,
        clicks,
        lotteryEntries: lotteryEnabled
          ? existing
            ? existing.lotteryEntries
            : Math.round(dmSent * 0.9)
          : 0,
        lotteryWins: lotteryEnabled
          ? existing
            ? existing.lotteryWins
            : Math.round(dmSent * 0.9 * (winRate / 100))
          : 0,
        dmBody: document.getElementById("mc-body").value.trim(),
        quickReplies: existing ? existing.quickReplies : ["詳細を見る", "クーポンを確認"],
        updatedAt: new Date().toISOString().slice(0, 10),
      }
      if (editingCampaignId) {
        state.campaigns = state.campaigns.map((x) => (x.id === editingCampaignId ? payload : x))
        showToast("施策を更新しました")
      } else {
        state.campaigns.unshift(payload)
        showToast("新しい施策を登録しました")
      }
      persistState()
      closeModal()
      renderCampaignsTab()
    })
  }

  // Tab 2: Comment -> DM Scenario Builder
  function renderScenarioTab() {
    const panel = document.getElementById("tab-scenario")
    const b = state.builder
    const pills = (b.quickReplies || "")
      .split(/[,、]/)
      .map((s) => s.trim())
      .filter(Boolean)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">コメント→DM自動返信シナリオ設計</h2>
          <p class="card-subtitle">トリガー条件・初回DM・クイックリプライボタン・抽選確率をまとめて設計します。</p>

          <div class="form-group" style="margin-top:12px;">
            <label class="form-label" for="sb-title">施策タイトル</label>
            <input type="text" id="sb-title" class="form-input" value="${escapeHtml(b.title)}" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sb-trigger">トリガー種別</label>
              <select id="sb-trigger" class="form-select">
                ${TRIGGER_TYPES.map((t) => `<option value="${t}" ${b.triggerType === t ? "selected" : ""}>${t}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="sb-keyword">反応キーワード</label>
              <input type="text" id="sb-keyword" class="form-input" value="${escapeHtml(b.keyword)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="sb-body">初回自動DM本文</label>
            <textarea id="sb-body" class="form-textarea" rows="4">${escapeHtml(b.dmBody)}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="sb-replies">クイックリプライ選択肢（カンマ区切り）</label>
            <input type="text" id="sb-replies" class="form-input" value="${escapeHtml(b.quickReplies)}" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sb-lottery">抽選ステップ</label>
              <select id="sb-lottery" class="form-select">
                <option value="true" ${b.lotteryEnabled ? "selected" : ""}>有効にする</option>
                <option value="false" ${!b.lotteryEnabled ? "selected" : ""}>無効（通常DMのみ）</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="sb-winrate">当選確率（%）</label>
              <input type="number" id="sb-winrate" class="form-input" min="1" max="100" value="${Number(b.winRate) || 20}" />
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-save-builder">施策一覧へ保存</button>
            ${
              b.lotteryEnabled
                ? `<button type="button" class="btn btn-accent" id="btn-test-lottery">🎲 抽選を1回テスト実行</button>`
                : ""
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">自動返信フロープレビュー</h2>
          <p class="card-subtitle">フォロワーのアクションからDM到達・ボタンタップまでの流れを確認できます。</p>
          <div class="ig-flow-box" style="margin-top:12px;">
            <div class="flow-step">
              <div class="flow-step-label">STEP 1：フォロワー反応（${escapeHtml(b.triggerType)}）</div>
              コメント／返信キーワード：<strong>「${escapeHtml(b.keyword || "未設定")}」</strong>
            </div>
            <div class="flow-step">
              <div class="flow-step-label">STEP 2：即時DM自動送信</div>
              <div style="white-space:pre-wrap;">${escapeHtml(b.dmBody)}</div>
              ${
                pills.length > 0
                  ? `<div class="quick-replies">${pills.map((p) => `<span class="quick-pill">${escapeHtml(p)}</span>`).join("")}</div>`
                  : ""
              }
            </div>
            ${
              b.lotteryEnabled
                ? `<div class="flow-step">
                    <div class="flow-step-label">STEP 3：インスタント抽選（当選確率 ${Number(b.winRate) || 0}%）</div>
                    ボタンタップで即時抽選を実行し、当選者へクーポンコードDMを自動送付します。
                  </div>`
                : ""
            }
            ${lastLotteryOutcome ? `<div class="lottery-result">${escapeHtml(lastLotteryOutcome)}</div>` : ""}
          </div>
        </div>
      </div>
    `

    const syncBuilder = (rerender) => {
      state.builder.title = document.getElementById("sb-title").value
      state.builder.triggerType = document.getElementById("sb-trigger").value
      state.builder.keyword = document.getElementById("sb-keyword").value
      state.builder.dmBody = document.getElementById("sb-body").value
      state.builder.quickReplies = document.getElementById("sb-replies").value
      state.builder.lotteryEnabled = document.getElementById("sb-lottery").value === "true"
      state.builder.winRate = Math.min(
        100,
        Math.max(0, Number(document.getElementById("sb-winrate").value) || 0),
      )
      persistState()
      if (rerender) renderScenarioTab()
    }

    ;["sb-trigger", "sb-lottery", "sb-winrate", "sb-keyword", "sb-replies"].forEach((id) => {
      document.getElementById(id).addEventListener("change", () => syncBuilder(true))
    })
    document.getElementById("sb-title").addEventListener("change", () => syncBuilder(false))
    document.getElementById("sb-body").addEventListener("change", () => syncBuilder(true))

    document.getElementById("btn-save-builder").addEventListener("click", () => {
      syncBuilder(false)
      const title = state.builder.title.trim()
      if (!title) {
        showToast("施策タイトルを入力してください")
        return
      }
      state.campaigns.unshift({
        id: `is-${Date.now()}`,
        title,
        account: state.builder.account || "自社Instagram公式",
        triggerType: state.builder.triggerType,
        keyword: state.builder.keyword.trim() || "詳細",
        status: "稼働中",
        lotteryEnabled: state.builder.lotteryEnabled,
        winRate: state.builder.lotteryEnabled ? state.builder.winRate : 0,
        dmSent: 0,
        clicks: 0,
        lotteryEntries: 0,
        lotteryWins: 0,
        dmBody: state.builder.dmBody.trim(),
        quickReplies: pills,
        updatedAt: new Date().toISOString().slice(0, 10),
      })
      persistState()
      showToast("新しい施策を一覧へ保存しました")
      switchTab("campaigns")
    })

    const lotteryBtn = document.getElementById("btn-test-lottery")
    if (lotteryBtn) {
      lotteryBtn.addEventListener("click", () => {
        syncBuilder(false)
        const rate = Number(state.builder.winRate) || 0
        const roll = Math.floor(Math.random() * 100) + 1
        const won = roll <= rate
        lastLotteryOutcome = won
          ? `🎉 当選！（乱数 ${roll} <= 当選確率 ${rate}%）→ 特典クーポンDMを送信するフローへ進みます。`
          : `残念…ハズレ（乱数 ${roll} > 当選確率 ${rate}%）→ 参加御礼メッセージと通常ショップURLを案内します。`
        renderScenarioTab()
      })
    }
  }

  // Tab 3: Lottery & Click Analytics
  function renderAnalyticsTab() {
    const panel = document.getElementById("tab-analytics")
    const totalDm = state.campaigns.reduce((s, c) => s + (Number(c.dmSent) || 0), 0)
    const totalClicks = state.campaigns.reduce((s, c) => s + (Number(c.clicks) || 0), 0)
    const totalEntries = state.campaigns.reduce((s, c) => s + (Number(c.lotteryEntries) || 0), 0)
    const totalWins = state.campaigns.reduce((s, c) => s + (Number(c.lotteryWins) || 0), 0)
    const maxDm = Math.max(1, ...state.campaigns.map((c) => Number(c.dmSent) || 0))

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">累計自動DM送信</div>
          <div class="kpi-value primary">${totalDm.toLocaleString("ja-JP")}通</div>
          <div class="kpi-sub">全${state.campaigns.length}施策合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計URLクリック</div>
          <div class="kpi-value accent">${totalClicks.toLocaleString("ja-JP")}回</div>
          <div class="kpi-sub">全体CTR ${totalDm > 0 ? Math.round((totalClicks / totalDm) * 100) : 0}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">抽選応募総数</div>
          <div class="kpi-value">${totalEntries.toLocaleString("ja-JP")}件</div>
          <div class="kpi-sub">抽選参加実績</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">当選発行数</div>
          <div class="kpi-value success">${totalWins.toLocaleString("ja-JP")}名</div>
          <div class="kpi-sub">実測当選率 ${totalEntries > 0 ? Math.round((totalWins / totalEntries) * 100) : 0}%</div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">施策別 DM送信・クリック比較</h2>
        <p class="card-subtitle">反応が多いトリガーとクリック率の高い施策を比較できます。</p>
        <div class="bar-chart" style="margin-top:14px;">
          ${state.campaigns
            .map((c) => {
              const dmPct = Math.round(((Number(c.dmSent) || 0) / maxDm) * 100)
              const ctr = c.dmSent > 0 ? Math.round((c.clicks / c.dmSent) * 100) : 0
              return `
                <div class="bar-row">
                  <div class="bar-row-label">
                    <span>${escapeHtml(c.title)}</span>
                    <span>DM ${Number(c.dmSent).toLocaleString("ja-JP")}通 ／ クリック ${Number(c.clicks).toLocaleString("ja-JP")}回（${ctr}%）</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${dmPct}%"></div>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">抽選・クリック成果一覧表</h2>
        <div class="table-scroll" style="margin-top:12px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>施策タイトル</th>
                <th>トリガー</th>
                <th>キーワード</th>
                <th>DM送信</th>
                <th>クリック数</th>
                <th>CTR</th>
                <th>抽選応募</th>
                <th>当選数</th>
              </tr>
            </thead>
            <tbody>
              ${state.campaigns
                .map((c) => {
                  const ctr = c.dmSent > 0 ? Math.round((c.clicks / c.dmSent) * 100) : 0
                  return `
                    <tr>
                      <td>${escapeHtml(c.title)}</td>
                      <td>${escapeHtml(c.triggerType)}</td>
                      <td>「${escapeHtml(c.keyword)}」</td>
                      <td>${Number(c.dmSent).toLocaleString("ja-JP")}</td>
                      <td>${Number(c.clicks).toLocaleString("ja-JP")}</td>
                      <td>${ctr}%</td>
                      <td>${c.lotteryEnabled ? Number(c.lotteryEntries).toLocaleString("ja-JP") : "-"}</td>
                      <td>${c.lotteryEnabled ? Number(c.lotteryWins).toLocaleString("ja-JP") : "-"}</td>
                    </tr>
                  `
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `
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
            Instagram施策・抽選・クリック実績の全件をUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">施策CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            施策一覧とコメント→DMシナリオ設定をまとめてJSON形式で保存・復元できます。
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
            日本企業向けのInstagram施策サンプル6件を復元するか、全データを0件へ初期化します。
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
        "施策タイトル",
        "運用アカウント",
        "トリガー種別",
        "キーワード",
        "状態",
        "DM送信数",
        "クリック数",
        "抽選有無",
        "抽選応募",
        "当選数",
        "更新日",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.campaigns.map((c) => [
        c.id,
        c.title,
        c.account,
        c.triggerType,
        c.keyword,
        c.status,
        c.dmSent,
        c.clicks,
        c.lotteryEnabled ? "あり" : "なし",
        c.lotteryEntries,
        c.lotteryWins,
        c.updatedAt,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`istep-daitai-campaigns-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `istep-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.campaigns)) {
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
      if (!window.confirm("現在の施策一覧をサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録されている全施策を0件に初期化しますか？この操作は元に戻せません。"))
        return
      state.campaigns = []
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
    if (tabName === "campaigns") renderCampaignsTab()
    if (tabName === "scenario") renderScenarioTab()
    if (tabName === "analytics") renderAnalyticsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderCampaignsTab()
    renderScenarioTab()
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
