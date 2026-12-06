;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_loom_daitai_v1"
  const FS_DB_NAME = "loom-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "loom-daitai-data.json"

  const CATEGORIES = [
    "営業・提案解説",
    "新人オンボーディング",
    "業務マニュアル",
    "開発・不具合共有",
    "顧客サポート",
  ]

  function createSampleVideos() {
    return [
      {
        id: "lm-1",
        title: "【営業共有】株式会社東海精密様向け 見積書・導入スケジュール説明",
        category: "営業・提案解説",
        creator: "営業部・佐藤 健一",
        duration: "04:32",
        createdAt: "2026-12-06",
        videoUrl: "https://drive.google.com/file/d/sample-tokai-estimate",
        summary:
          "30分の商談代わりに送付した5分解説動画。初期費用と3ヶ月導入ロードマップを画面録画で説明。",
        chapters: [
          { time: "00:00", label: "本日のご提案サマリーと前提条件" },
          { time: "01:15", label: "見積内訳（初期構築・月額運用）の説明" },
          { time: "03:05", label: "1月稼働に向けた導入スケジュールと次アクション" },
        ],
        viewers: [
          { name: "営業部長・高橋", watched: true },
          { name: "導入支援・鈴木", watched: true },
          { name: "開発PM・田中", watched: false },
          { name: "CS・伊藤", watched: true },
        ],
        comments: [
          {
            id: "cm-1",
            author: "営業部長・高橋",
            time: "01:15",
            text: "見積のオプション項目の説明が明快でした。このまま先方送付でOKです。",
            createdAt: "2026-12-06 10:20",
          },
        ],
      },
      {
        id: "lm-2",
        title: "【オンボ】入社初日に設定するGoogle Workspace・Slack・VPN手順",
        category: "新人オンボーディング",
        creator: "情シス・中村 達也",
        duration: "06:18",
        createdAt: "2026-12-05",
        videoUrl: "https://drive.google.com/file/d/sample-onboarding-it",
        summary:
          "新入社員向けの初期セットアップ録画。二段階認証と社内VPN接続のつまずきやすい箇所を実演。",
        chapters: [
          { time: "00:00", label: "Googleアカウント初回ログインと2FA設定" },
          { time: "02:20", label: "Slackプロフィール・通知ルールの初期設定" },
          { time: "04:10", label: "社内VPNクライアント導入と接続テスト" },
        ],
        viewers: [
          { name: "人事・渡辺", watched: true },
          { name: "新卒・加藤", watched: true },
          { name: "中途・小林", watched: false },
        ],
        comments: [
          {
            id: "cm-2",
            author: "新卒・加藤",
            time: "04:10",
            text: "VPNの証明書インポート手順がとても分かりやすく、5分で完了しました！",
            createdAt: "2026-12-05 14:05",
          },
        ],
      },
      {
        id: "lm-3",
        title: "【経理マニュアル】月末の請求書受領〜freee仕訳チェックの流れ",
        category: "業務マニュアル",
        creator: "経理部・田中 美穂",
        duration: "05:45",
        createdAt: "2026-12-04",
        videoUrl: "https://drive.google.com/file/d/sample-accounting-freee",
        summary: "インボイス登録番号の照合から振込データ作成までを実際の画面操作で解説。",
        chapters: [
          { time: "00:00", label: "受領PDFの命名規則とフォルダ格納" },
          { time: "02:00", label: "適格請求書番号と税率区分（8%/10%）の確認" },
          { time: "04:05", label: "総合振込ファイル出力とダブルチェック" },
        ],
        viewers: [
          { name: "経理・山田", watched: true },
          { name: "総務・吉田", watched: true },
          { name: "代表・小宇佐", watched: true },
        ],
        comments: [],
      },
      {
        id: "lm-4",
        title: "【不具合再現】在庫検索画面で全角スペース入力時に0件になる事象",
        category: "開発・不具合共有",
        creator: "QA・伊藤 結衣",
        duration: "02:14",
        createdAt: "2026-12-05",
        videoUrl: "https://drive.google.com/file/d/sample-bug-repro",
        summary: "再現手順とDevToolsのネットワークレスポンスを2分で録画共有。",
        chapters: [
          { time: "00:00", label: "正常系（半角スペース）での検索結果" },
          { time: "00:50", label: "全角スペース混入時の0件エラー再現" },
          { time: "01:35", label: "APIリクエストパラメータの差異確認" },
        ],
        viewers: [
          { name: "FE担当・佐藤", watched: true },
          { name: "BE担当・鈴木", watched: true },
        ],
        comments: [
          {
            id: "cm-3",
            author: "BE担当・鈴木",
            time: "01:35",
            text: "クエリ側の全角トリム漏れを確認しました。本日中に修正PRを出します。",
            createdAt: "2026-12-05 16:40",
          },
        ],
      },
      {
        id: "lm-5",
        title: "【CS回答】名古屋クリニック様向け 予約枠の一括コピー操作ガイド",
        category: "顧客サポート",
        creator: "CS・鈴木 麻衣",
        duration: "03:20",
        createdAt: "2026-12-03",
        videoUrl: "https://drive.google.com/file/d/sample-cs-clinic",
        summary: "テキストメールでは伝わりにくい管理画面のドラッグ操作を3分動画で案内。",
        chapters: [
          { time: "00:00", label: "テンプレート週の選択方法" },
          { time: "01:10", label: "翌月分への一括複製と祝日除外" },
          { time: "02:30", label: "公開前プレビューでの最終確認" },
        ],
        viewers: [
          { name: "CSリーダー・森", watched: true },
          { name: "営業・佐藤", watched: false },
        ],
        comments: [],
      },
      {
        id: "lm-6",
        title: "【週次定例代替】12月第1週 マーケ施策・LP改善ABテスト結果報告",
        category: "営業・提案解説",
        creator: "マーケ・山田 浩司",
        duration: "04:50",
        createdAt: "2026-12-06",
        videoUrl: "https://drive.google.com/file/d/sample-weekly-mkt",
        summary: "月曜朝の30分定例を非同期動画へ置き換え。CVR推移と次週テスト案を共有。",
        chapters: [
          { time: "00:00", label: "先週のCVR・CPA実績ハイライト" },
          { time: "01:55", label: "ファーストビュー改修（B案）の勝ちパターン分析" },
          { time: "03:40", label: "来週のLP改善アクションと確認依頼" },
        ],
        viewers: [
          { name: "営業部長・高橋", watched: true },
          { name: "デザイン・伊藤", watched: false },
          { name: "マーケ・吉田", watched: true },
        ],
        comments: [],
      },
    ]
  }

  function createDefaultState() {
    const vids = createSampleVideos()
    return {
      activeTab: "library",
      selectedVideoId: vids[0].id,
      activeChapterIdx: 0,
      filter: {
        query: "",
        category: "all",
      },
      videos: vids,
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
        filter: { ...base.filter, ...(parsed.filter || {}) },
        videos: Array.isArray(parsed.videos) ? parsed.videos : base.videos,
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
          if (parsed && Array.isArray(parsed.videos)) {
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
      if (state.activeTab === "data") renderDataTab()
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
        if (state.activeTab === "data") renderDataTab()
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
    if (state.activeTab === "data") renderDataTab()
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

  function getSelectedVideo() {
    if (!state.videos.length) return null
    const found = state.videos.find((v) => v.id === state.selectedVideoId)
    if (found) return found
    state.selectedVideoId = state.videos[0].id
    return state.videos[0]
  }

  function watchRatio(video) {
    const list = Array.isArray(video.viewers) ? video.viewers : []
    if (!list.length) return { watched: 0, total: 0, pct: 0 }
    const watched = list.filter((x) => x.watched).length
    return { watched, total: list.length, pct: Math.round((watched / list.length) * 100) }
  }

  // Tab 1: Video Library
  function renderLibraryTab() {
    const panel = document.getElementById("tab-library")
    const flt = state.filter
    const q = flt.query.trim().toLowerCase()

    const filtered = state.videos.filter((v) => {
      if (flt.category !== "all" && v.category !== flt.category) return false
      if (q) {
        const chapText = (v.chapters || []).map((c) => c.label).join(" ")
        const hay = `${v.title} ${v.creator} ${v.summary} ${chapText}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const selected = getSelectedVideo()
    const totalChapters = state.videos.reduce((s, v) => s + (v.chapters ? v.chapters.length : 0), 0)
    const totalComments = state.videos.reduce((s, v) => s + (v.comments ? v.comments.length : 0), 0)
    const allViewers = state.videos.flatMap((v) => v.viewers || [])
    const overallPct = allViewers.length
      ? Math.round((allViewers.filter((x) => x.watched).length / allViewers.length) * 100)
      : 0

    const activeChapter =
      selected && selected.chapters && selected.chapters[state.activeChapterIdx]
        ? selected.chapters[state.activeChapterIdx]
        : selected && selected.chapters && selected.chapters[0]
          ? selected.chapters[0]
          : null

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録動画メモ数</div>
          <div class="kpi-value primary">${state.videos.length}本</div>
          <div class="kpi-sub">非同期共有ライブラリ</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">チャプター総数</div>
          <div class="kpi-value accent">${totalChapters}件</div>
          <div class="kpi-sub">タイムスタンプ索引</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">全体視聴完了率</div>
          <div class="kpi-value success">${overallPct}%</div>
          <div class="kpi-sub">${allViewers.filter((x) => x.watched).length}/${allViewers.length}名確認済</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">タイムスタンプコメント</div>
          <div class="kpi-value">${totalComments}件</div>
          <div class="kpi-sub">動画への質問・承認</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">画面録画・動画ライブラリ（${filtered.length}本）</h2>
              <p class="card-subtitle">動画を選ぶと右側のチャプタープレビューに切り替わります。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-go-register">＋ 新規登録</button>
          </div>

          <div class="filter-bar">
            <input type="search" id="lib-search" class="form-input" placeholder="タイトル・作成者・チャプターで検索..." value="${escapeHtml(flt.query)}" />
            <select id="lib-category" class="form-select">
              <option value="all" ${flt.category === "all" ? "selected" : ""}>すべてのカテゴリ</option>
              ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${flt.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
            </select>
          </div>

          ${
            filtered.length === 0
              ? `<div class="empty-state">該当する動画メモがありません。</div>`
              : `
            <div class="video-grid">
              ${filtered
                .map((v) => {
                  const wr = watchRatio(v)
                  const isSel = selected && selected.id === v.id
                  return `
                    <article class="video-card ${isSel ? "selected" : ""}">
                      <div class="video-thumb">
                        <div class="video-thumb-top">
                          <span>${escapeHtml(v.category)}</span>
                          <span class="duration-pill">${escapeHtml(v.duration)}</span>
                        </div>
                        <h3 class="video-thumb-title">${escapeHtml(v.title)}</h3>
                      </div>
                      <div style="font-size:0.8rem;color:var(--text-muted);">
                        作成：<strong>${escapeHtml(v.creator)}</strong> / ${escapeHtml(v.createdAt)}
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <span class="badge badge-cat">チャプター ${(v.chapters || []).length}件</span>
                        <span class="badge ${wr.pct === 100 ? "badge-watched" : "badge-unwatched"}">視聴 ${wr.watched}/${wr.total}名</span>
                      </div>
                      <div class="btn-row">
                        <button type="button" class="btn btn-primary btn-sm" data-select-vid="${v.id}">チャプターを見る</button>
                        <button type="button" class="btn btn-sm" data-review-vid="${v.id}">視聴・コメント</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-vid="${v.id}">削除</button>
                      </div>
                    </article>
                  `
                })
                .join("")}
            </div>
          `
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">チャプタープレビュー＆共有</h2>
              <p class="card-subtitle">タイムスタンプを押すと該当チャプターの要約へ切り替わります。</p>
            </div>
          </div>

          ${
            !selected
              ? `<div class="empty-state">動画を選択してください。</div>`
              : `
            <div class="player-stage">
              <div class="player-time-badge">▶ ${escapeHtml(activeChapter ? activeChapter.time : "00:00")} / ${escapeHtml(selected.duration)}</div>
              <h3 class="player-chapter-title">${escapeHtml(activeChapter ? activeChapter.label : selected.title)}</h3>
              <p class="player-chapter-desc">${escapeHtml(selected.summary || "要約未入力")}</p>
            </div>

            <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:10px;word-break:break-all;">
              動画保存先URL：<strong>${escapeHtml(selected.videoUrl || "未設定")}</strong>
            </div>

            <div class="chapter-list">
              ${(selected.chapters || [])
                .map(
                  (c, idx) => `
                <button type="button" class="chapter-btn ${idx === state.activeChapterIdx ? "active" : ""}" data-chap-idx="${idx}">
                  <span class="chapter-ts">${escapeHtml(c.time)}</span>
                  <span>${escapeHtml(c.label)}</span>
                </button>
              `,
                )
                .join("")}
            </div>

            <div class="btn-row" style="margin-top:14px;">
              <button type="button" class="btn btn-accent btn-sm" id="btn-copy-share">共有用サマリーをコピー</button>
              <button type="button" class="btn btn-sm" id="btn-open-reviews">視聴確認・コメントへ</button>
            </div>
          `
          }
        </div>
      </div>
    `

    document
      .getElementById("btn-go-register")
      .addEventListener("click", () => switchTab("register"))
    document.getElementById("lib-search").addEventListener("input", (e) => {
      state.filter.query = e.target.value
      persistState()
      renderLibraryTab()
    })
    document.getElementById("lib-category").addEventListener("change", (e) => {
      state.filter.category = e.target.value
      persistState()
      renderLibraryTab()
    })

    panel.querySelectorAll("[data-select-vid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedVideoId = btn.getAttribute("data-select-vid")
        state.activeChapterIdx = 0
        persistState()
        renderLibraryTab()
      })
    })
    panel.querySelectorAll("[data-review-vid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedVideoId = btn.getAttribute("data-review-vid")
        switchTab("reviews")
      })
    })
    panel.querySelectorAll("[data-del-vid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-vid")
        if (!window.confirm("この動画メモを削除しますか？")) return
        state.videos = state.videos.filter((v) => v.id !== id)
        if (state.selectedVideoId === id) {
          state.selectedVideoId = state.videos[0] ? state.videos[0].id : null
        }
        persistState()
        renderAll()
        showToast("動画メモを削除しました")
      })
    })
    panel.querySelectorAll("[data-chap-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeChapterIdx = Number(btn.getAttribute("data-chap-idx")) || 0
        renderLibraryTab()
      })
    })

    const copyBtn = document.getElementById("btn-copy-share")
    if (copyBtn && selected) {
      copyBtn.addEventListener("click", () => {
        const chapLines = (selected.chapters || []).map((c) => `- ${c.time} ${c.label}`).join("\n")
        const text = `【動画共有】${selected.title}（${selected.duration}）\n担当：${selected.creator}\nURL：${selected.videoUrl || "（URL未設定）"}\n\n■ 要約\n${selected.summary}\n\n■ チャプター\n${chapLines}`
        copyToClipboard(text, "Slack・チャット貼付用の動画サマリーをコピーしました")
      })
    }
    const revBtn = document.getElementById("btn-open-reviews")
    if (revBtn) revBtn.addEventListener("click", () => switchTab("reviews"))
  }

  // Tab 2: Register New Video Memo & Chapters
  let draftChapters = [
    { time: "00:00", label: "背景と結論のサマリー" },
    { time: "01:30", label: "画面操作のデモンストレーション" },
    { time: "03:00", label: "確認してほしい点と次のアクション" },
  ]

  function renderRegisterTab() {
    const panel = document.getElementById("tab-register")
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">新規動画メモ＆チャプター登録</h2>
              <p class="card-subtitle">Googleドライブ・YouTube限定公開などの録画URLにチャプターを付けて社内共有できます。</p>
            </div>
          </div>

          <form id="register-video-form">
            <div class="form-group">
              <label class="form-label" for="v-title">動画タイトル</label>
              <input type="text" id="v-title" class="form-input" placeholder="例：【マニュアル】月次請求データ出力手順" required />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-cat">カテゴリ</label>
                <select id="v-cat" class="form-select">
                  ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="v-duration">録画時間（mm:ss）</label>
                <input type="text" id="v-duration" class="form-input" value="04:00" placeholder="04:30" required />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-creator">作成者</label>
                <input type="text" id="v-creator" class="form-input" value="営業企画・佐藤" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="v-viewers">視聴確認メンバー（カンマ区切り）</label>
                <input type="text" id="v-viewers" class="form-input" value="営業部長・高橋, 導入支援・鈴木, CS・伊藤" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="v-url">動画URL（Googleドライブ / YouTube限定公開など）</label>
              <input type="url" id="v-url" class="form-input" placeholder="https://drive.google.com/file/d/..." />
            </div>

            <div class="form-group">
              <label class="form-label" for="v-summary">動画の要約（3行目安）</label>
              <textarea id="v-summary" class="form-textarea" placeholder="この動画で伝えたい要点と確認事項を記入"></textarea>
            </div>

            <div class="form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <label class="form-label" style="margin:0;">チャプタータイムスタンプ</label>
                <button type="button" class="btn btn-sm" id="btn-add-chapter">＋ チャプター追加</button>
              </div>
              <div id="chapter-rows">
                ${draftChapters
                  .map(
                    (c, idx) => `
                  <div class="chapter-edit-row">
                    <input type="text" class="form-input chap-time" data-idx="${idx}" value="${escapeHtml(c.time)}" placeholder="00:00" />
                    <input type="text" class="form-input chap-label" data-idx="${idx}" value="${escapeHtml(c.label)}" placeholder="見出しを入力" />
                    <button type="button" class="btn btn-danger btn-sm chap-del" data-idx="${idx}">削除</button>
                  </div>
                `,
                  )
                  .join("")}
              </div>
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">ライブラリへ登録する</button>
            </div>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title">Loom代替・月額0円運用のコツ</h2>
          <p class="card-subtitle">OS標準の画面録画＋Googleドライブ／YouTube限定公開と組み合わせるだけでLoomの主要用途を代替できます。</p>
          <ul style="padding-left:20px;font-size:0.86rem;color:var(--text-muted);line-height:1.7;">
            <li><strong>録画ツール：</strong>Macは <code>Shift + Command + 5</code>、Windowsは Snipping Tool で無料・時間制限なし。</li>
            <li><strong>保存先：</strong>社内のGoogleドライブ共有フォルダへ保存し、閲覧リンクを本ツールへ貼るだけ。</li>
            <li><strong>5分ルール：</strong>1本3〜5分に収め、チャプターを3つ以上付けると視聴完了率が大きく上がります。</li>
            <li><strong>会議削減：</strong>定例報告や手順説明を動画化することで、参加者全員の拘束時間を削減できます。</li>
          </ul>
        </div>
      </div>
    `

    const syncDraftFromDom = () => {
      const times = panel.querySelectorAll(".chap-time")
      const labels = panel.querySelectorAll(".chap-label")
      draftChapters = Array.from(times).map((el, i) => ({
        time: el.value.trim() || "00:00",
        label: (labels[i] && labels[i].value.trim()) || "",
      }))
    }

    document.getElementById("btn-add-chapter").addEventListener("click", () => {
      syncDraftFromDom()
      draftChapters.push({ time: "04:00", label: "" })
      renderRegisterTab()
    })

    panel.querySelectorAll(".chap-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncDraftFromDom()
        const idx = Number(btn.getAttribute("data-idx"))
        draftChapters.splice(idx, 1)
        if (!draftChapters.length) draftChapters.push({ time: "00:00", label: "" })
        renderRegisterTab()
      })
    })

    document.getElementById("register-video-form").addEventListener("submit", (e) => {
      e.preventDefault()
      syncDraftFromDom()
      const cleanChapters = draftChapters.filter((c) => c.label)
      const viewerNames = document
        .getElementById("v-viewers")
        .value.split(/[,、]/)
        .map((s) => s.trim())
        .filter(Boolean)

      const newVid = {
        id: `lm-${Date.now()}`,
        title: document.getElementById("v-title").value.trim(),
        category: document.getElementById("v-cat").value,
        creator: document.getElementById("v-creator").value.trim(),
        duration: document.getElementById("v-duration").value.trim() || "03:00",
        createdAt: new Date().toISOString().slice(0, 10),
        videoUrl: document.getElementById("v-url").value.trim(),
        summary: document.getElementById("v-summary").value.trim(),
        chapters: cleanChapters.length ? cleanChapters : [{ time: "00:00", label: "本編" }],
        viewers: viewerNames.map((name) => ({ name, watched: false })),
        comments: [],
      }

      state.videos.unshift(newVid)
      state.selectedVideoId = newVid.id
      state.activeChapterIdx = 0
      draftChapters = [
        { time: "00:00", label: "背景と結論のサマリー" },
        { time: "01:30", label: "画面操作のデモンストレーション" },
        { time: "03:00", label: "確認してほしい点と次のアクション" },
      ]
      persistState()
      showToast("新しい動画メモをライブラリへ登録しました")
      switchTab("library")
    })
  }

  // Tab 3: Watch Confirmation & Comments
  function renderReviewsTab() {
    const panel = document.getElementById("tab-reviews")
    const selected = getSelectedVideo()

    if (!selected) {
      panel.innerHTML = `<div class="card"><div class="empty-state">動画が登録されていません。先に動画を登録してください。</div></div>`
      return
    }

    const wr = watchRatio(selected)
    const unwatchedNames = (selected.viewers || []).filter((v) => !v.watched).map((v) => v.name)

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">対象動画の切り替え</h2>
            <p class="card-subtitle">視聴確認とタイムスタンプコメントを管理する動画を選択してください。</p>
          </div>
          <select id="rev-video-select" class="form-select" style="max-width:420px;">
            ${state.videos.map((v) => `<option value="${v.id}" ${v.id === selected.id ? "selected" : ""}>${escapeHtml(v.title)}（${escapeHtml(v.duration)}）</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">視聴確認ステータス（${wr.watched}/${wr.total}名・${wr.pct}%）</h2>
              <p class="card-subtitle">メンバーごとの「視聴済／未視聴」をクリックで切り替えられます。</p>
            </div>
            <button type="button" class="btn btn-accent btn-sm" id="btn-copy-remind">未視聴リマインド文をコピー</button>
          </div>

          <div class="viewer-grid">
            ${(selected.viewers || [])
              .map(
                (vw, idx) => `
              <div class="viewer-pill">
                <span><strong>${escapeHtml(vw.name)}</strong></span>
                <button type="button" class="btn btn-sm ${vw.watched ? "btn-accent" : "btn-warning"}" data-toggle-viewer="${idx}">
                  ${vw.watched ? "✓ 視聴済" : "未視聴"}
                </button>
              </div>
            `,
              )
              .join("")}
          </div>

          <form id="add-viewer-form" style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" id="new-viewer-name" class="form-input" style="flex:1 1 180px;" placeholder="確認対象メンバーを追加（例：経理・山田）" required />
            <button type="submit" class="btn btn-sm">追加</button>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title">タイムスタンプ付きコメント（${(selected.comments || []).length}件）</h2>
          <p class="card-subtitle">動画内の該当時刻を指定して質問やフィードバックを残せます。</p>

          <form id="add-comment-form" style="margin-top:12px;">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="cm-author">投稿者</label>
                <input type="text" id="cm-author" class="form-input" value="営業部長・高橋" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cm-time">該当時刻</label>
                <input type="text" id="cm-time" class="form-input" value="${escapeHtml(selected.chapters && selected.chapters[0] ? selected.chapters[0].time : "00:00")}" placeholder="01:15" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="cm-text">コメント内容</label>
              <textarea id="cm-text" class="form-textarea" placeholder="例：01:15の見積条件について確認しました。承認します。" required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">コメントを投稿</button>
          </form>

          <div class="comment-list">
            ${
              !(selected.comments && selected.comments.length)
                ? `<div class="empty-state">まだコメントはありません。</div>`
                : selected.comments
                    .map(
                      (cm) => `
                  <div class="comment-item">
                    <div class="comment-head">
                      <span><span class="chapter-ts">${escapeHtml(cm.time)}</span> <strong>${escapeHtml(cm.author)}</strong></span>
                      <span>${escapeHtml(cm.createdAt)}</span>
                    </div>
                    <div style="font-size:0.86rem;word-break:break-word;">${escapeHtml(cm.text)}</div>
                  </div>
                `,
                    )
                    .join("")
            }
          </div>
        </div>
      </div>
    `

    document.getElementById("rev-video-select").addEventListener("change", (e) => {
      state.selectedVideoId = e.target.value
      state.activeChapterIdx = 0
      persistState()
      renderReviewsTab()
    })

    panel.querySelectorAll("[data-toggle-viewer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-toggle-viewer"))
        selected.viewers[idx].watched = !selected.viewers[idx].watched
        persistState()
        renderReviewsTab()
      })
    })

    document.getElementById("add-viewer-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("new-viewer-name").value.trim()
      if (!name) return
      selected.viewers = selected.viewers || []
      selected.viewers.push({ name, watched: false })
      persistState()
      renderReviewsTab()
      showToast(`${name} さんを視聴確認リストへ追加しました`)
    })

    document.getElementById("add-comment-form").addEventListener("submit", (e) => {
      e.preventDefault()
      selected.comments = selected.comments || []
      selected.comments.unshift({
        id: `cm-${Date.now()}`,
        author: document.getElementById("cm-author").value.trim(),
        time: document.getElementById("cm-time").value.trim() || "00:00",
        text: document.getElementById("cm-text").value.trim(),
        createdAt: new Date().toLocaleString("ja-JP", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
      })
      persistState()
      renderReviewsTab()
      showToast("タイムスタンプ付きコメントを投稿しました")
    })

    document.getElementById("btn-copy-remind").addEventListener("click", () => {
      const targetText = unwatchedNames.length
        ? unwatchedNames.map((n) => `@${n}`).join(" ")
        : "（全員視聴済）"
      const msg = `${targetText}\nお疲れ様です！以下の共有動画（${selected.duration}）をご確認のうえ、確認スタンプまたはコメントをお願いします。\n\n動画：${selected.title}\nURL：${selected.videoUrl || "（URL未設定）"}`
      copyToClipboard(msg, "未視聴メンバー向けのリマインド文をコピーしました")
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
            動画ライブラリ・チャプター・視聴確認率の全件をUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            動画メモ・チャプター・視聴ステータス・コメントをまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプル動画メモ6件を復元するか、ライブラリを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "タイトル",
        "カテゴリ",
        "作成者",
        "時間",
        "作成日",
        "URL",
        "チャプター一覧",
        "視聴済/対象人数",
        "コメント数",
        "要約",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.videos.map((v) => {
        const wr = watchRatio(v)
        const chap = (v.chapters || []).map((c) => `${c.time} ${c.label}`).join(" / ")
        return [
          v.id,
          v.title,
          v.category,
          v.creator,
          v.duration,
          v.createdAt,
          v.videoUrl,
          chap,
          `${wr.watched}/${wr.total}`,
          (v.comments || []).length,
          v.summary,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`loom-daitai-videos-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `loom-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.videos)) {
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
      if (!window.confirm("現在の動画ライブラリをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm("登録されている全動画メモを0件に初期化しますか？この操作は元に戻せません。")
      ) {
        return
      }
      state.videos = []
      state.selectedVideoId = null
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
    if (tabName === "library") renderLibraryTab()
    if (tabName === "register") renderRegisterTab()
    if (tabName === "reviews") renderReviewsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderLibraryTab()
    renderRegisterTab()
    renderReviewsTab()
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
