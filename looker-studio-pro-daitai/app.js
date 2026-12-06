;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_looker_studio_pro_daitai_v1"
  const FS_DB_NAME = "looker-studio-pro-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "looker-studio-pro-daitai-data.json"

  function createSampleMetrics() {
    return [
      {
        id: "lk-1",
        client: "自社（メイン事業）",
        month: "2026-08",
        channel: "Google検索広告",
        sessions: 4200,
        conversions: 96,
        adSpendYen: 480000,
        revenueYen: 2880000,
      },
      {
        id: "lk-2",
        client: "自社（メイン事業）",
        month: "2026-08",
        channel: "SNS広告（Meta等）",
        sessions: 5600,
        conversions: 112,
        adSpendYen: 420000,
        revenueYen: 2350000,
      },
      {
        id: "lk-3",
        client: "自社（メイン事業）",
        month: "2026-08",
        channel: "自然検索（SEO）",
        sessions: 6800,
        conversions: 145,
        adSpendYen: 0,
        revenueYen: 3420000,
      },
      {
        id: "lk-4",
        client: "自社（メイン事業）",
        month: "2026-08",
        channel: "UTAGEメルマガ・LINE",
        sessions: 2100,
        conversions: 128,
        adSpendYen: 0,
        revenueYen: 3840000,
      },
      {
        id: "lk-5",
        client: "自社（メイン事業）",
        month: "2026-09",
        channel: "Google検索広告",
        sessions: 4650,
        conversions: 114,
        adSpendYen: 510000,
        revenueYen: 3420000,
      },
      {
        id: "lk-6",
        client: "自社（メイン事業）",
        month: "2026-09",
        channel: "SNS広告（Meta等）",
        sessions: 6100,
        conversions: 126,
        adSpendYen: 450000,
        revenueYen: 2770000,
      },
      {
        id: "lk-7",
        client: "自社（メイン事業）",
        month: "2026-09",
        channel: "自然検索（SEO）",
        sessions: 7400,
        conversions: 162,
        adSpendYen: 0,
        revenueYen: 3890000,
      },
      {
        id: "lk-8",
        client: "自社（メイン事業）",
        month: "2026-09",
        channel: "UTAGEメルマガ・LINE",
        sessions: 2350,
        conversions: 144,
        adSpendYen: 0,
        revenueYen: 4320000,
      },
      {
        id: "lk-9",
        client: "自社（メイン事業）",
        month: "2026-10",
        channel: "Google検索広告",
        sessions: 4920,
        conversions: 124,
        adSpendYen: 530000,
        revenueYen: 3720000,
      },
      {
        id: "lk-10",
        client: "自社（メイン事業）",
        month: "2026-10",
        channel: "SNS広告（Meta等）",
        sessions: 6450,
        conversions: 138,
        adSpendYen: 470000,
        revenueYen: 3040000,
      },
      {
        id: "lk-11",
        client: "自社（メイン事業）",
        month: "2026-10",
        channel: "自然検索（SEO）",
        sessions: 8100,
        conversions: 178,
        adSpendYen: 0,
        revenueYen: 4270000,
      },
      {
        id: "lk-12",
        client: "自社（メイン事業）",
        month: "2026-10",
        channel: "UTAGEメルマガ・LINE",
        sessions: 2620,
        conversions: 158,
        adSpendYen: 0,
        revenueYen: 4740000,
      },
      {
        id: "lk-13",
        client: "クライアントA（歯科医院）",
        month: "2026-09",
        channel: "Google検索広告",
        sessions: 1950,
        conversions: 48,
        adSpendYen: 240000,
        revenueYen: 1440000,
      },
      {
        id: "lk-14",
        client: "クライアントA（歯科医院）",
        month: "2026-09",
        channel: "自然検索（SEO）",
        sessions: 3100,
        conversions: 64,
        adSpendYen: 0,
        revenueYen: 1600000,
      },
      {
        id: "lk-15",
        client: "クライアントA（歯科医院）",
        month: "2026-10",
        channel: "Google検索広告",
        sessions: 2240,
        conversions: 58,
        adSpendYen: 260000,
        revenueYen: 1740000,
      },
      {
        id: "lk-16",
        client: "クライアントA（歯科医院）",
        month: "2026-10",
        channel: "自然検索（SEO）",
        sessions: 3520,
        conversions: 72,
        adSpendYen: 0,
        revenueYen: 1870000,
      },
    ]
  }

  function createSampleWorkspaces() {
    return [
      {
        id: "ws-1",
        title: "自社マーケティング月次統合レポート",
        workspace: "経営・マーケ共有",
        client: "自社（メイン事業）",
        owner: "組織共有（担当：佐藤）",
        role: "編集可：マーケ部 / 閲覧：全社",
        status: "公開中",
        updatedAt: "2026-12-05",
        memo: "毎月の経営会議とUTAGE導線検証で使用。個人アカウント依存を廃止済。",
      },
      {
        id: "ws-2",
        title: "Google広告・Meta広告 週次ROAS速報",
        workspace: "広告運用チーム",
        client: "自社（メイン事業）",
        owner: "組織共有（担当：鈴木）",
        role: "編集可：広告チーム",
        status: "公開中",
        updatedAt: "2026-12-06",
        memo: "CPA高騰アラート確認用。PDF印刷して定例MTGで共有。",
      },
      {
        id: "ws-3",
        title: "クライアントA様 集患＆予約レポート",
        workspace: "クライアント納品用",
        client: "クライアントA（歯科医院）",
        owner: "組織共有（担当：高橋）",
        role: "閲覧専用：先方院長・事務長",
        status: "クライアント共有済",
        updatedAt: "2026-12-01",
        memo: "毎月第2営業日にPDF出力＋要点メールを送付。",
      },
      {
        id: "ws-4",
        title: "SEO記事・メルマガ成約ファネル検証",
        workspace: "コンテンツ企画",
        client: "自社（メイン事業）",
        owner: "組織共有（担当：佐藤）",
        role: "編集可：編集部",
        status: "レビュー中",
        updatedAt: "2026-12-04",
        memo: "自然検索からUTAGE登録へのCVR改善を追跡中。",
      },
    ]
  }

  function createSampleSchedules() {
    return [
      {
        id: "sc-1",
        reportTitle: "自社マーケティング月次統合レポート",
        client: "自社（メイン事業）",
        cadence: "毎月 1日 09:00",
        recipients: "経営陣・マーケ部（5名）",
        format: "PDF＋Slack要約",
        active: true,
      },
      {
        id: "sc-2",
        reportTitle: "Google広告・Meta広告 週次ROAS速報",
        client: "自社（メイン事業）",
        cadence: "毎週月曜 08:30",
        recipients: "広告運用チーム（3名）",
        format: "チャット要約",
        active: true,
      },
      {
        id: "sc-3",
        reportTitle: "クライアントA様 集患＆予約レポート",
        client: "クライアントA（歯科医院）",
        cadence: "毎月第2営業日 10:00",
        recipients: "クライアントA 院長・事務長",
        format: "PDF添付メール",
        active: true,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "report",
      selectedClient: "自社（メイン事業）",
      selectedMonth: "all",
      wsFilter: "all",
      metrics: createSampleMetrics(),
      workspaces: createSampleWorkspaces(),
      schedules: createSampleSchedules(),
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

  function formatYen(n) {
    return `${Math.round(Number(n) || 0).toLocaleString("ja-JP")}円`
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
        metrics: Array.isArray(parsed.metrics) ? parsed.metrics : def.metrics,
        workspaces: Array.isArray(parsed.workspaces) ? parsed.workspaces : def.workspaces,
        schedules: Array.isArray(parsed.schedules) ? parsed.schedules : def.schedules,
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
      showToast("ブラウザ保存容量上限です。JSONバックアップをお使いください。")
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

  // Tab 1: Report Viewer
  function renderReportTab() {
    const panel = document.getElementById("tab-report")
    const clients = Array.from(new Set(state.metrics.map((m) => m.client))).sort()
    const months = Array.from(new Set(state.metrics.map((m) => m.month))).sort()

    const filtered = state.metrics.filter((m) => {
      if (state.selectedClient !== "all" && m.client !== state.selectedClient) return false
      if (state.selectedMonth !== "all" && m.month !== state.selectedMonth) return false
      return true
    })

    const totalSessions = filtered.reduce((s, m) => s + (Number(m.sessions) || 0), 0)
    const totalCv = filtered.reduce((s, m) => s + (Number(m.conversions) || 0), 0)
    const totalAd = filtered.reduce((s, m) => s + (Number(m.adSpendYen) || 0), 0)
    const totalRev = filtered.reduce((s, m) => s + (Number(m.revenueYen) || 0), 0)
    const avgCvr = totalSessions > 0 ? Math.round((totalCv / totalSessions) * 10000) / 100 : 0
    const avgCpa = totalCv > 0 ? Math.round(totalAd / totalCv) : 0
    const totalRoas = totalAd > 0 ? Math.round((totalRev / totalAd) * 1000) / 10 : 0

    // Monthly trend
    const mMap = new Map()
    for (const m of filtered) {
      const cur = mMap.get(m.month) || { month: m.month, rev: 0, cv: 0 }
      cur.rev += Number(m.revenueYen) || 0
      cur.cv += Number(m.conversions) || 0
      mMap.set(m.month, cur)
    }
    const monthly = Array.from(mMap.values()).sort((a, b) => a.month.localeCompare(b.month))
    const maxRev = Math.max(1, ...monthly.map((x) => x.rev))

    // Channel breakdown
    const chMap = new Map()
    for (const m of filtered) {
      const cur = chMap.get(m.channel) || { channel: m.channel, sessions: 0, cv: 0, ad: 0, rev: 0 }
      cur.sessions += Number(m.sessions) || 0
      cur.cv += Number(m.conversions) || 0
      cur.ad += Number(m.adSpendYen) || 0
      cur.rev += Number(m.revenueYen) || 0
      chMap.set(m.channel, cur)
    }
    const channels = Array.from(chMap.values()).sort((a, b) => b.rev - a.rev)
    const maxChRev = Math.max(1, ...channels.map((c) => c.rev))

    panel.innerHTML = `
      <div class="card no-print">
        <div class="card-header">
          <div>
            <h2 class="card-title">レポート表示条件＆PDF印刷</h2>
            <p class="card-subtitle">クライアント・期間を切り替えるとそのまま会議用／納品用レポートとして印刷・PDF保存できます</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm btn-primary" id="btn-print-pdf">印刷／PDFとして保存</button>
            <button type="button" class="btn btn-sm" id="btn-copy-brief">報告サマリーをコピー</button>
          </div>
        </div>
        <div class="filter-bar" style="margin-bottom:0;">
          <select class="form-select" id="sel-rep-client" aria-label="対象クライアント">
            <option value="all">すべてのクライアント合算</option>
            ${clients.map((c) => `<option value="${escapeHtml(c)}" ${state.selectedClient === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
          </select>
          <select class="form-select" id="sel-rep-month" aria-label="対象期間">
            <option value="all">全期間（累計）</option>
            ${months.map((m) => `<option value="${escapeHtml(m)}" ${state.selectedMonth === m ? "selected" : ""}>${escapeHtml(m)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">経由売上合計</div>
          <div class="kpi-value primary">${formatYen(totalRev)}</div>
          <div class="kpi-sub">対象：${escapeHtml(state.selectedClient === "all" ? "全クライアント" : state.selectedClient)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">コンバージョン（CV）数</div>
          <div class="kpi-value accent">${totalCv.toLocaleString("ja-JP")}件</div>
          <div class="kpi-sub">セッション ${totalSessions.toLocaleString("ja-JP")}（CVR ${avgCvr}%）</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">広告費合計 / 全体CPA</div>
          <div class="kpi-value">${formatYen(totalAd)}</div>
          <div class="kpi-sub">全体平均CPA ${formatYen(avgCpa)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">総合ROAS</div>
          <div class="kpi-value ${totalRoas >= 400 ? "success" : "primary"}">${totalAd > 0 ? `${totalRoas}%` : "広告費なし"}</div>
          <div class="kpi-sub">自然流入・UTAGE導線含む</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">月別 経由売上トレンド</h2>
              <p class="card-subtitle">月ごとの売上推移と獲得CV数</p>
            </div>
          </div>
          <div class="vbar-wrap">
            <div class="vbar-chart">
              ${monthly
                .map((m) => {
                  const h = Math.max(8, Math.round((m.rev / maxRev) * 100))
                  return `
                    <div class="vbar-col">
                      <div class="vbar-val">${Math.round(m.rev / 10000).toLocaleString("ja-JP")}万</div>
                      <div class="vbar-stage">
                        <div class="vbar-fill" style="height:${h}%"></div>
                      </div>
                      <div class="vbar-label">${escapeHtml(m.month)}<br />(${m.cv} CV)</div>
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
              <h2 class="card-title">チャネル別 売上・CVR貢献度</h2>
              <p class="card-subtitle">どの集客チャネルが売上の柱になっているかを一覧化</p>
            </div>
          </div>
          <div class="hbar-list">
            ${channels
              .map((ch, idx) => {
                const w = Math.max(6, Math.round((ch.rev / maxChRev) * 100))
                const cvr = ch.sessions > 0 ? Math.round((ch.cv / ch.sessions) * 10000) / 100 : 0
                return `
                  <div class="hbar-row">
                    <div class="hbar-head">
                      <span>${escapeHtml(ch.channel)}</span>
                      <span>${Math.round(ch.rev / 10000).toLocaleString("ja-JP")}万円（${ch.cv}CV / CVR ${cvr}%）</span>
                    </div>
                    <div class="hbar-track">
                      <div class="hbar-fill ${idx === 0 ? "is-primary" : ""}" style="width:${w}%"></div>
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
            <h2 class="card-title">チャネル別パフォーマンス詳細表</h2>
            <p class="card-subtitle">Looker Studioの標準表と同じ粒度でCVR・CPA・ROASを自動算出</p>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>チャネル</th>
                <th class="num">セッション</th>
                <th class="num">CV数</th>
                <th class="num">CVR</th>
                <th class="num">広告費</th>
                <th class="num">CPA</th>
                <th class="num">経由売上</th>
                <th class="num">ROAS</th>
              </tr>
            </thead>
            <tbody>
              ${channels
                .map((ch) => {
                  const cvr = ch.sessions > 0 ? Math.round((ch.cv / ch.sessions) * 10000) / 100 : 0
                  const cpa =
                    ch.ad > 0 && ch.cv > 0
                      ? `${Math.round(ch.ad / ch.cv).toLocaleString("ja-JP")}円`
                      : "-"
                  const roas = ch.ad > 0 ? `${Math.round((ch.rev / ch.ad) * 1000) / 10}%` : "-"
                  return `
                    <tr>
                      <td><strong>${escapeHtml(ch.channel)}</strong></td>
                      <td class="num">${ch.sessions.toLocaleString("ja-JP")}</td>
                      <td class="num">${ch.cv.toLocaleString("ja-JP")}</td>
                      <td class="num">${cvr}%</td>
                      <td class="num">${formatYen(ch.ad)}</td>
                      <td class="num">${cpa}</td>
                      <td class="num"><strong>${formatYen(ch.rev)}</strong></td>
                      <td class="num">${roas}</td>
                    </tr>
                  `
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `

    document.getElementById("sel-rep-client").addEventListener("change", (e) => {
      state.selectedClient = e.target.value
      saveState()
      renderReportTab()
    })
    document.getElementById("sel-rep-month").addEventListener("change", (e) => {
      state.selectedMonth = e.target.value
      saveState()
      renderReportTab()
    })
    document.getElementById("btn-print-pdf").addEventListener("click", () => {
      window.print()
    })
    document.getElementById("btn-copy-brief").addEventListener("click", async () => {
      const brief = [
        `【レポート報告】${state.selectedClient === "all" ? "全クライアント" : state.selectedClient}（期間：${state.selectedMonth === "all" ? "全期間" : state.selectedMonth}）`,
        `・経由売上：${formatYen(totalRev)}`,
        `・CV数：${totalCv}件（セッション ${totalSessions.toLocaleString("ja-JP")} / CVR ${avgCvr}%）`,
        `・広告費：${formatYen(totalAd)}（平均CPA ${formatYen(avgCpa)} / ROAS ${totalAd > 0 ? `${totalRoas}%` : "-"}）`,
      ].join("\n")
      try {
        await navigator.clipboard.writeText(brief)
        showToast("報告サマリーをコピーしました")
      } catch {
        showToast("コピーに失敗しました")
      }
    })
  }

  // Tab 2: Team Workspace Asset Management
  function renderWorkspaceTab() {
    const panel = document.getElementById("tab-workspace")
    const wsNames = Array.from(new Set(state.workspaces.map((w) => w.workspace)))
    const list =
      state.wsFilter === "all"
        ? state.workspaces
        : state.workspaces.filter((w) => w.workspace === state.wsFilter)

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">チームワークスペース＆レポート資産台帳</h2>
            <p class="card-subtitle">退職・異動でレポートが消える事故を防ぐ「組織所有＆担当引継ぎ」管理ボード</p>
          </div>
        </div>
        <div class="filter-bar">
          <select class="form-select" id="sel-ws-filter">
            <option value="all">すべてのワークスペース（${state.workspaces.length}件）</option>
            ${wsNames.map((n) => `<option value="${escapeHtml(n)}" ${state.wsFilter === n ? "selected" : ""}>${escapeHtml(n)}</option>`).join("")}
          </select>
        </div>

        <div class="ws-grid">
          ${list
            .map(
              (w) => `
              <div class="ws-card ${w.status === "クライアント共有済" ? "is-shared" : ""}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                  <div>
                    <span class="badge badge-primary">${escapeHtml(w.workspace)}</span>
                    <span class="badge ${w.status === "レビュー中" ? "badge-warn" : "badge-ok"}">${escapeHtml(w.status)}</span>
                  </div>
                  <span style="font-size:0.75rem;color:var(--text-muted);">更新 ${escapeHtml(w.updatedAt)}</span>
                </div>
                <strong style="font-size:0.95rem;">${escapeHtml(w.title)}</strong>
                <div style="font-size:0.8rem;color:var(--text-muted);">
                  対象：${escapeHtml(w.client)}<br />
                  所有／担当：<strong>${escapeHtml(w.owner)}</strong><br />
                  権限メモ：${escapeHtml(w.role)}
                </div>
                <div style="font-size:0.79rem;color:var(--text-muted);">${escapeHtml(w.memo)}</div>
                <div class="btn-row">
                  <button type="button" class="btn btn-sm btn-primary" data-open-client="${escapeHtml(w.client)}">レポートを開く</button>
                  <button type="button" class="btn btn-sm" data-change-owner="${escapeHtml(w.id)}">担当を引継ぎ</button>
                  <button type="button" class="btn btn-sm btn-danger" data-del-ws="${escapeHtml(w.id)}">削除</button>
                </div>
              </div>
            `,
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">新しい共有レポートをワークスペースへ登録</h2>
            <p class="card-subtitle">クライアント単位・部門単位で組織所有のレポート台帳へ追加できます</p>
          </div>
        </div>
        <form id="ws-add-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="w-title">レポート名</label>
              <input type="text" id="w-title" class="form-input" placeholder="例：クライアントB様 広告・予約レポート" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="w-space">ワークスペース区分</label>
              <input type="text" id="w-space" class="form-input" value="クライアント納品用" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="w-client">対象クライアント／事業</label>
              <input type="text" id="w-client" class="form-input" value="自社（メイン事業）" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="w-owner">所有者・担当者</label>
              <input type="text" id="w-owner" class="form-input" value="組織共有（担当：田中）" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="w-role">共有・権限メモ</label>
              <input type="text" id="w-role" class="form-input" value="編集可：社内チーム / 閲覧：クライアント" />
            </div>
            <div class="form-group">
              <label class="form-label" for="w-memo">運用メモ</label>
              <input type="text" id="w-memo" class="form-input" placeholder="例：毎月第1営業日にPDF送付" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary">ワークスペースへ登録</button>
        </form>
      </div>
    `

    document.getElementById("sel-ws-filter").addEventListener("change", (e) => {
      state.wsFilter = e.target.value
      saveState()
      renderWorkspaceTab()
    })
    panel.querySelectorAll("button[data-open-client]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedClient = btn.dataset.openClient
        state.selectedMonth = "all"
        saveState()
        switchTab("report")
        showToast(`「${state.selectedClient}」のレポートを表示しました`)
      })
    })
    panel.querySelectorAll("button[data-change-owner]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const w = state.workspaces.find((x) => x.id === btn.dataset.changeOwner)
        if (!w) return
        const next = window.prompt("引き継ぎ後の所有者・担当者を入力してください", w.owner)
        if (!next) return
        w.owner = next.trim()
        w.updatedAt = new Date().toISOString().slice(0, 10)
        saveState()
        renderWorkspaceTab()
        showToast("レポートの担当者を安全に引き継ぎました")
      })
    })
    panel.querySelectorAll("button[data-del-ws]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("このレポート資産を一覧から削除しますか？")) return
        state.workspaces = state.workspaces.filter((x) => x.id !== btn.dataset.delWs)
        saveState()
        renderWorkspaceTab()
        showToast("ワークスペース項目を削除しました")
      })
    })
    document.getElementById("ws-add-form").addEventListener("submit", (e) => {
      e.preventDefault()
      state.workspaces.unshift({
        id: `ws-${Date.now()}`,
        title: document.getElementById("w-title").value.trim(),
        workspace: document.getElementById("w-space").value.trim(),
        client: document.getElementById("w-client").value.trim(),
        owner: document.getElementById("w-owner").value.trim(),
        role: document.getElementById("w-role").value.trim(),
        status: "公開中",
        updatedAt: new Date().toISOString().slice(0, 10),
        memo: document.getElementById("w-memo").value.trim(),
      })
      saveState()
      renderWorkspaceTab()
      showToast("新しい共有レポートを登録しました")
    })
  }

  // Tab 3: Delivery Schedule & Metrics Input
  function renderScheduleTab() {
    const panel = document.getElementById("tab-schedule")
    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">定例レポート配信スケジュール管理</h2>
            <p class="card-subtitle">週次・月次の配信予定と宛先を一元管理し、配信文面も1クリックで作成できます</p>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>対象レポート</th>
                <th>クライアント</th>
                <th>配信サイクル</th>
                <th>宛先</th>
                <th>形式</th>
                <th>状態</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${state.schedules
                .map(
                  (s) => `
                  <tr>
                    <td><strong>${escapeHtml(s.reportTitle)}</strong></td>
                    <td>${escapeHtml(s.client)}</td>
                    <td>${escapeHtml(s.cadence)}</td>
                    <td>${escapeHtml(s.recipients)}</td>
                    <td>${escapeHtml(s.format)}</td>
                    <td><span class="badge ${s.active ? "badge-ok" : "badge-warn"}">${s.active ? "稼働中" : "一時停止"}</span></td>
                    <td>
                      <button type="button" class="btn btn-sm" data-toggle-sc="${escapeHtml(s.id)}">${s.active ? "停止" : "再開"}</button>
                    </td>
                  </tr>
                `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">チャネル指標データの追加</h2>
              <p class="card-subtitle">新しい月のGA4／広告／UTAGE集計値を追加すると即レポートへ反映されます</p>
            </div>
          </div>
          <form id="metric-add-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="m-client">クライアント／事業</label>
                <input type="text" id="m-client" class="form-input" value="自社（メイン事業）" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="m-month">対象月</label>
                <input type="month" id="m-month" class="form-input" value="2026-11" required />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="m-channel">チャネル名</label>
                <input type="text" id="m-channel" class="form-input" value="Google検索広告" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="m-sess">セッション数</label>
                <input type="number" id="m-sess" class="form-input" value="5200" min="0" required />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="m-cv">CV数</label>
                <input type="number" id="m-cv" class="form-input" value="136" min="0" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="m-ad">広告費（円）</label>
                <input type="number" id="m-ad" class="form-input" value="540000" min="0" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-rev">経由売上（円）</label>
              <input type="number" id="m-rev" class="form-input" value="4080000" min="0" required />
            </div>
            <button type="submit" class="btn btn-primary">指標を追加してレポート更新</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSV一括インポート＆配信予定追加</h2>
              <p class="card-subtitle">GA4や広告管理画面から出力したCSVを取り込めます</p>
            </div>
          </div>
          <p style="font-size:0.81rem;color:var(--text-muted);margin-top:0;">
            CSV列順：<code>クライアント,月,チャネル,セッション,CV数,広告費(円),経由売上(円)</code>
          </p>
          <div class="btn-row" style="margin-bottom:14px;">
            <label class="btn btn-accent" style="cursor:pointer;">
              CSVファイルを取り込む
              <input type="file" id="inp-lk-csv" accept=".csv,text/csv" style="display:none;" />
            </label>
          </div>
          <form id="sc-add-form">
            <div class="form-group">
              <label class="form-label" for="s-title">新しい配信予定：レポート名</label>
              <input type="text" id="s-title" class="form-input" placeholder="例：週次SNS広告レポート" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-cadence">配信サイクル</label>
                <input type="text" id="s-cadence" class="form-input" value="毎週金曜 17:00" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="s-rec">宛先</label>
                <input type="text" id="s-rec" class="form-input" value="担当者グループ" required />
              </div>
            </div>
            <button type="submit" class="btn btn-sm btn-primary">配信スケジュールを追加</button>
          </form>
        </div>
      </div>
    `

    panel.querySelectorAll("button[data-toggle-sc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = state.schedules.find((x) => x.id === btn.dataset.toggleSc)
        if (!s) return
        s.active = !s.active
        saveState()
        renderScheduleTab()
        showToast(`配信スケジュールを${s.active ? "稼働中" : "一時停止"}にしました`)
      })
    })

    document.getElementById("metric-add-form").addEventListener("submit", (e) => {
      e.preventDefault()
      state.metrics.push({
        id: `lk-${Date.now()}`,
        client: document.getElementById("m-client").value.trim(),
        month: document.getElementById("m-month").value.trim(),
        channel: document.getElementById("m-channel").value.trim(),
        sessions: Number(document.getElementById("m-sess").value) || 0,
        conversions: Number(document.getElementById("m-cv").value) || 0,
        adSpendYen: Number(document.getElementById("m-ad").value) || 0,
        revenueYen: Number(document.getElementById("m-rev").value) || 0,
      })
      saveState()
      showToast("新しいチャネル指標を追加しました")
      switchTab("report")
    })

    document.getElementById("sc-add-form").addEventListener("submit", (e) => {
      e.preventDefault()
      state.schedules.push({
        id: `sc-${Date.now()}`,
        reportTitle: document.getElementById("s-title").value.trim(),
        client: state.selectedClient === "all" ? "自社（メイン事業）" : state.selectedClient,
        cadence: document.getElementById("s-cadence").value.trim(),
        recipients: document.getElementById("s-rec").value.trim(),
        format: "PDF＋要約メール",
        active: true,
      })
      saveState()
      renderScheduleTab()
      showToast("配信スケジュールを追加しました")
    })

    document.getElementById("inp-lk-csv").addEventListener("change", (e) => {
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
          if (/client|クライアント/i.test(cols[0]) && isNaN(Number(cols[3]))) continue
          state.metrics.push({
            id: `lk-csv-${Date.now()}-${added}`,
            client: cols[0],
            month: cols[1],
            channel: cols[2],
            sessions: Number(cols[3]) || 0,
            conversions: Number(cols[4]) || 0,
            adSpendYen: Number(cols[5]) || 0,
            revenueYen: Number(cols[6]) || 0,
          })
          added++
        }
        if (added > 0) {
          saveState()
          showToast(`${added}件のCSV指標を取り込みました`)
          switchTab("report")
        } else {
          showToast("取り込める行が見つかりませんでした（7列以上必要です）")
        }
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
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
              <p class="card-subtitle">レポート資産と指標データを自分のPCフォルダへ毎回自動保存できます</p>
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
              <p class="card-subtitle">全クライアント指標のExcel対応CSV書き出しと、ワークスペース全体のJSON復元に対応</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:10px;">
            <button type="button" class="btn btn-primary" id="btn-export-csv">全指標をExcel対応CSV出力</button>
            <button type="button" class="btn btn-accent" id="btn-export-json">JSONバックアップ保存</button>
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
            <p class="card-subtitle">指標データ：${state.metrics.length}件 ／ ワークスペース資産：${state.workspaces.length}件 ／ 配信予定：${state.schedules.length}件</p>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-warning" id="btn-reload-sample">サンプルデータを初期状態へ戻す</button>
          <button type="button" class="btn btn-danger" id="btn-clear-all">指標データを全消去（確認あり）</button>
        </div>
      </div>
    `

    document.getElementById("btn-data-connect").addEventListener("click", connectFolder)
    const disc = document.getElementById("btn-data-disconnect")
    if (disc) disc.addEventListener("click", disconnectFolder)

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const header = [
        "クライアント",
        "月",
        "チャネル",
        "セッション",
        "CV数",
        "広告費(円)",
        "経由売上(円)",
      ]
      const rows = state.metrics.map((m) => [
        m.client,
        m.month,
        m.channel,
        m.sessions,
        m.conversions,
        m.adSpendYen,
        m.revenueYen,
      ])
      const csv =
        "\uFEFF" +
        [header, ...rows]
          .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
          .join("\r\n")
      downloadFile("looker-studio-pro-daitai-metrics.csv", csv, "text/csv;charset=utf-8")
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
          if (!Array.isArray(parsed.metrics)) throw new Error("invalid")
          state = { ...createDefaultState(), ...parsed }
          saveState()
          renderActiveTab()
          showToast(`JSONから${state.metrics.length}件の指標データを復元しました`)
        } catch {
          showToast("JSON形式が正しくありません。")
        }
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    document.getElementById("btn-reload-sample").addEventListener("click", () => {
      if (!window.confirm("サンプルデータと初期ワークスペースへ戻しますか？")) return
      state = createDefaultState()
      state.activeTab = "data"
      saveState()
      renderActiveTab()
      showToast("サンプルデータを初期状態へ戻しました")
    })

    document.getElementById("btn-clear-all").addEventListener("click", () => {
      if (!window.confirm("指標データをすべて消去します。よろしいですか？")) return
      state.metrics = []
      saveState()
      renderActiveTab()
      showToast("指標データをすべて消去しました")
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
    if (state.activeTab === "report") renderReportTab()
    else if (state.activeTab === "workspace") renderWorkspaceTab()
    else if (state.activeTab === "schedule") renderScheduleTab()
    else if (state.activeTab === "data") renderDataTab()
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.dataset.tab)
  })

  renderStorageBar()
  switchTab(state.activeTab || "report")
  restoreFolderHandle()
})()
