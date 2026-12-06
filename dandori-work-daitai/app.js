;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_dandori_work_daitai_v1"
  const FS_DB_NAME = "dandori-work-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "dandori-work-daitai-data.json"

  const PHASES = ["着工前段取り", "構造・設備中間", "内装仕上", "施主検査・引渡し"]

  function createSampleSites() {
    return [
      {
        id: "dw-1",
        code: "HM-2601",
        name: "名古屋市緑区 佐々木様邸 注文住宅新築（長期優良）",
        type: "注文住宅新築",
        owner: "佐々木 拓也 様",
        manager: "青木 祐介（工務）",
        handoverDate: "2027-02-15",
        status: "施工中",
        notes: "断熱材吹付完了。キッチン造作カウンター高さ変更（v2.0図面）を大工・電気へ周知済。",
      },
      {
        id: "dw-2",
        code: "RF-2608",
        name: "長久手市片平 井上様邸 LDK・浴室フルリフォーム",
        type: "全面リフォーム",
        owner: "井上 美紀 様",
        manager: "田村 亮（リフォーム担当）",
        handoverDate: "2026-12-24",
        status: "仕上げ中",
        notes: "システムキッチン設置完了。12/19社内検査、12/22施主立会い検査予定。",
      },
      {
        id: "dw-3",
        code: "RF-2611",
        name: "日進市竹の山 マンション・スケルトンリノベーション",
        type: "マンション改修",
        owner: "松本 浩司 様",
        manager: "田村 亮（リフォーム担当）",
        handoverDate: "2027-01-30",
        status: "施工中",
        notes: "管理組合申請承認済。作業時間9:00〜17:00厳守、エレベーター養生確認。",
      },
      {
        id: "dw-4",
        code: "HM-2604",
        name: "尾張旭市南原山町 平屋注文住宅新築工事",
        type: "注文住宅新築",
        owner: "岡本 俊介 様",
        manager: "青木 祐介（工務）",
        handoverDate: "2027-04-10",
        status: "着工準備",
        notes: "地盤改良工事12/14開始。仮設電気・水道の引き込み手配完了。",
      },
      {
        id: "dw-5",
        code: "RF-2614",
        name: "犬山市羽黒 古民家耐震・断熱リノベーション",
        type: "耐震リノベ",
        owner: "長谷川 健 様",
        manager: "青木 祐介（工務）",
        handoverDate: "2027-03-18",
        status: "施工中",
        notes: "既存梁の現況実測に合わせて補強金物図面をv1.2へ更新済。",
      },
      {
        id: "dw-6",
        code: "RF-2599",
        name: "名古屋市天白区 高橋様邸 外壁・玄関ドア断熱改修",
        type: "部分リフォーム",
        owner: "高橋 恵子 様",
        manager: "田村 亮（リフォーム担当）",
        handoverDate: "2026-11-30",
        status: "引渡済",
        notes: "先進的窓リノベ補助金の実績報告提出完了。保証書一式を11/30お渡し済。",
      },
    ]
  }

  function createSampleDrawings() {
    return [
      {
        id: "dr-1",
        siteId: "dw-1",
        title: "平面詳細図・展開図（1F・2F）",
        docType: "実施図面",
        version: "v2.0",
        updatedAt: "2026-12-05",
        author: "設計・河合",
        changeLog: "キッチンカウンター高さを850mm→900mmへ変更。背面コンセント位置+50mm移動。",
      },
      {
        id: "dr-2",
        siteId: "dw-1",
        title: "電気配線・照明スイッチ図",
        docType: "設備図面",
        version: "v1.3",
        updatedAt: "2026-12-04",
        author: "設計・河合",
        changeLog: "リビング調光ダウンライト回路を2系統へ分割。書斎LAN配管追加。",
      },
      {
        id: "dr-3",
        siteId: "dw-2",
        title: "仕上表・クロス建具品番一覧",
        docType: "仕様書",
        version: "v1.2",
        updatedAt: "2026-12-02",
        author: "IC・小川",
        changeLog: "洗面所アクセントクロス品番をサンゲツFE76124へ確定。",
      },
      {
        id: "dr-4",
        siteId: "dw-5",
        title: "耐震補強金物・筋交い配置図",
        docType: "構造図",
        version: "v1.2",
        updatedAt: "2026-12-01",
        author: "設計・河合",
        changeLog: "解体後の柱腐朽部差し替えに伴いホールダウン金物位置を微修正。",
      },
    ]
  }

  function createSampleMemos() {
    return [
      {
        id: "mm-1",
        siteId: "dw-1",
        targetTrade: "大工・電気共通",
        author: "青木 祐介",
        date: "2026-12-05",
        pinned: true,
        body: "【重要】1Fキッチン背面コンセントは最新図面v2.0（H=1,050）で施工してください。旧図面v1.0は破棄願います。",
      },
      {
        id: "mm-2",
        siteId: "dw-2",
        targetTrade: "内装クロス・設備",
        author: "田村 亮",
        date: "2026-12-04",
        pinned: true,
        body: "12/18午前中に美装業者入ります。12/17夕方までに残材と脚立の搬出をお願いします。",
      },
      {
        id: "mm-3",
        siteId: "dw-3",
        targetTrade: "全職人共通",
        author: "田村 亮",
        date: "2026-12-03",
        pinned: false,
        body: "来客用駐車場は1台のみ（No.12）。2台目以降は徒歩3分のコインパーキングを利用してください。",
      },
    ]
  }

  function createSampleChecklist() {
    return [
      {
        id: "ck-1",
        siteId: "dw-1",
        phase: "着工前段取り",
        title: "近隣挨拶・工事案内書ポスティング完了",
        owner: "青木 祐介",
        done: true,
      },
      {
        id: "ck-2",
        siteId: "dw-1",
        phase: "構造・設備中間",
        title: "第三者機関 躯体・金物・防水中間検査 合格",
        owner: "青木 祐介",
        done: true,
      },
      {
        id: "ck-3",
        siteId: "dw-1",
        phase: "内装仕上",
        title: "石膏ボードビスピッチ・下地補強位置確認",
        owner: "加藤 棟梁",
        done: false,
      },
      {
        id: "ck-4",
        siteId: "dw-1",
        phase: "施主検査・引渡し",
        title: "施主立会い竣工検査・鍵＆保証書引渡し",
        owner: "青木 祐介",
        done: false,
      },
      {
        id: "ck-5",
        siteId: "dw-2",
        phase: "着工前段取り",
        title: "解体前養生・給排水止水確認",
        owner: "田村 亮",
        done: true,
      },
      {
        id: "ck-6",
        siteId: "dw-2",
        phase: "内装仕上",
        title: "キッチン・UB水漏れ試運転＆換気風量チェック",
        owner: "三河水設",
        done: true,
      },
      {
        id: "ck-7",
        siteId: "dw-2",
        phase: "施主検査・引渡し",
        title: "社内完了検査（クロス・建具建付け・傷チェック）",
        owner: "田村 亮",
        done: false,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "sites",
      sites: createSampleSites(),
      drawings: createSampleDrawings(),
      memos: createSampleMemos(),
      checklist: createSampleChecklist(),
      filters: {
        siteQuery: "",
        siteStatus: "all",
        drawingSiteId: "dw-1",
        checklistSiteId: "dw-1",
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
        sites: Array.isArray(parsed.sites) ? parsed.sites : base.sites,
        drawings: Array.isArray(parsed.drawings) ? parsed.drawings : base.drawings,
        memos: Array.isArray(parsed.memos) ? parsed.memos : base.memos,
        checklist: Array.isArray(parsed.checklist) ? parsed.checklist : base.checklist,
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
          if (parsed && Array.isArray(parsed.sites)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // Not yet written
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
    const c = document.getElementById("btn-connect-folder")
    if (c) c.addEventListener("click", connectFolder)
    const r = document.getElementById("btn-reconnect-folder")
    if (r) r.addEventListener("click", reconnectFolder)
    const d = document.getElementById("btn-disconnect-folder")
    if (d) d.addEventListener("click", disconnectFolder)
  }

  function getSiteName(siteId) {
    const s = state.sites.find((x) => x.id === siteId)
    return s ? s.name : "未割当現場"
  }

  function bumpVersion(ver) {
    const m = String(ver || "v1.0").match(/^v?(\d+)\.(\d+)$/)
    if (!m) return "v1.1"
    return `v${m[1]}.${Number(m[2]) + 1}`
  }

  // Tab 1: Sites
  function renderSitesTab() {
    const panel = document.getElementById("tab-sites")
    const activeCount = state.sites.filter((s) => s.status !== "引渡済").length
    const totalChecks = state.checklist.length
    const doneChecks = state.checklist.filter((c) => c.done).length
    const checkPct = totalChecks ? Math.round((doneChecks / totalChecks) * 100) : 0

    const q = (state.filters.siteQuery || "").trim().toLowerCase()
    const st = state.filters.siteStatus || "all"

    const filtered = state.sites.filter((s) => {
      if (st !== "all" && s.status !== st) return false
      if (!q) return true
      return [s.code, s.name, s.type, s.owner, s.manager, s.notes]
        .join(" ")
        .toLowerCase()
        .includes(q)
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働中の住宅・改修現場</div>
          <div class="kpi-value primary">${activeCount}件</div>
          <div class="kpi-sub">登録全 ${state.sites.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">管理中の図面・資料</div>
          <div class="kpi-value">${state.drawings.length}点</div>
          <div class="kpi-sub">版数履歴トラッキング</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">引渡チェック達成率</div>
          <div class="kpi-value success">${checkPct}%</div>
          <div class="kpi-sub">${doneChecks} / ${totalChecks}項目完了</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">職人共有メモ</div>
          <div class="kpi-value">${state.memos.length}件</div>
          <div class="kpi-sub">ピン留め ${state.memos.filter((m) => m.pinned).length}件</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">住宅・リフォーム現場一覧</h2>
            <p class="card-subtitle">現場ごとの図面版数・職人共有メモ・引渡チェックへすぐ移動できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-dw-site">＋ 現場を登録</button>
        </div>

        <div class="filter-bar">
          <input type="search" id="dw-site-search" class="form-input" placeholder="現場名・施主・担当者で検索..." value="${escapeHtml(state.filters.siteQuery)}" />
          <select id="dw-site-status" class="form-select">
            <option value="all" ${st === "all" ? "selected" : ""}>全ステータス</option>
            <option value="着工準備" ${st === "着工準備" ? "selected" : ""}>着工準備</option>
            <option value="施工中" ${st === "施工中" ? "selected" : ""}>施工中</option>
            <option value="仕上げ中" ${st === "仕上げ中" ? "selected" : ""}>仕上げ中</option>
            <option value="引渡済" ${st === "引渡済" ? "selected" : ""}>引渡済</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する現場がありません</h3><p>検索条件を変えるか新規現場を登録してください。</p></div>`
            : `<div class="item-list">
                ${filtered
                  .map((s) => {
                    const siteChecks = state.checklist.filter((c) => c.siteId === s.id)
                    const siteDone = siteChecks.filter((c) => c.done).length
                    const sitePct = siteChecks.length
                      ? Math.round((siteDone / siteChecks.length) * 100)
                      : s.status === "引渡済"
                        ? 100
                        : 0
                    const drCount = state.drawings.filter((d) => d.siteId === s.id).length
                    const badgeCls =
                      s.status === "引渡済"
                        ? "badge-done"
                        : s.status === "着工準備"
                          ? "badge-warning"
                          : "badge-primary"
                    return `
                      <article class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="badge badge-neutral">${escapeHtml(s.code)}</span>
                            <h3 class="item-name">${escapeHtml(s.name)}</h3>
                            <span class="badge ${badgeCls}">${escapeHtml(s.status)}</span>
                          </div>
                          <span class="badge badge-neutral">${escapeHtml(s.type)}</span>
                        </div>
                        <div class="item-meta">
                          <span>施主：<strong>${escapeHtml(s.owner)}</strong></span>
                          <span>担当：<strong>${escapeHtml(s.manager)}</strong></span>
                          <span>引渡予定：<strong>${escapeHtml(s.handoverDate)}</strong></span>
                          <span>図面：<strong>${drCount}点</strong></span>
                        </div>
                        <div class="progress-wrap">
                          <div class="progress-track">
                            <div class="progress-fill ${sitePct === 100 ? "done" : ""}" style="width:${sitePct}%"></div>
                          </div>
                          <span class="progress-pct">${sitePct}%</span>
                        </div>
                        ${s.notes ? `<p class="item-notes">${escapeHtml(s.notes)}</p>` : ""}
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm" data-go-drawings="${s.id}">図面・メモ</button>
                          <button type="button" class="btn btn-sm" data-go-checklist="${s.id}">引渡チェック</button>
                          <button type="button" class="btn btn-sm btn-danger" data-del-dw-site="${s.id}">削除</button>
                        </div>
                      </article>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-dw-site").addEventListener("click", openSiteModal)
    document.getElementById("dw-site-search").addEventListener("input", (e) => {
      state.filters.siteQuery = e.target.value
      persistState()
      renderSitesTab()
    })
    document.getElementById("dw-site-status").addEventListener("change", (e) => {
      state.filters.siteStatus = e.target.value
      persistState()
      renderSitesTab()
    })
    panel.querySelectorAll("[data-go-drawings]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.drawingSiteId = btn.getAttribute("data-go-drawings")
        switchTab("drawings")
      })
    })
    panel.querySelectorAll("[data-go-checklist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.checklistSiteId = btn.getAttribute("data-go-checklist")
        switchTab("checklist")
      })
    })
    panel.querySelectorAll("[data-del-dw-site]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-dw-site")
        if (!window.confirm("この現場を削除しますか？")) return
        state.sites = state.sites.filter((s) => s.id !== id)
        persistState()
        renderAll()
        showToast("現場を削除しました")
      })
    })
  }

  function openSiteModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">住宅・リフォーム現場を新規登録</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="dw-site-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ds-code">管理コード</label>
              <input id="ds-code" class="form-input" required value="RF-26${state.sites.length + 20}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ds-type">工事種別</label>
              <select id="ds-type" class="form-select">
                <option value="注文住宅新築">注文住宅新築</option>
                <option value="全面リフォーム">全面リフォーム</option>
                <option value="マンション改修">マンション改修</option>
                <option value="耐震リノベ">耐震リノベ</option>
                <option value="部分リフォーム">部分リフォーム</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ds-name">現場名</label>
            <input id="ds-name" class="form-input" required placeholder="例：名古屋市守山区 清水様邸 キッチン改修" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ds-owner">施主名</label>
              <input id="ds-owner" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="ds-manager">担当工務</label>
              <input id="ds-manager" class="form-input" required value="青木 祐介（工務）" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ds-handover">引渡予定日</label>
              <input id="ds-handover" type="date" class="form-input" value="2027-02-28" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ds-status">ステータス</label>
              <select id="ds-status" class="form-select">
                <option value="着工準備">着工準備</option>
                <option value="施工中">施工中</option>
                <option value="仕上げ中">仕上げ中</option>
                <option value="引渡済">引渡済</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ds-notes">現場段取りメモ</label>
            <textarea id="ds-notes" class="form-textarea"></textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">登録する</button>
          </div>
        </form>
      </div>
    `
    const close = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("modal-close-btn").addEventListener("click", close)
    document.getElementById("modal-cancel-btn").addEventListener("click", close)
    root.onclick = (e) => {
      if (e.target === root) close()
    }
    document.getElementById("dw-site-form").addEventListener("submit", (e) => {
      e.preventDefault()
      state.sites.unshift({
        id: `dw-${Date.now()}`,
        code: document.getElementById("ds-code").value.trim(),
        type: document.getElementById("ds-type").value,
        name: document.getElementById("ds-name").value.trim(),
        owner: document.getElementById("ds-owner").value.trim(),
        manager: document.getElementById("ds-manager").value.trim(),
        handoverDate: document.getElementById("ds-handover").value,
        status: document.getElementById("ds-status").value,
        notes: document.getElementById("ds-notes").value.trim(),
      })
      close()
      persistState()
      renderAll()
      showToast("現場を登録しました")
    })
  }

  // Tab 2: Drawings Version Control & Craft Memos
  function renderDrawingsTab() {
    const panel = document.getElementById("tab-drawings")
    const selectedSite = state.filters.drawingSiteId || "all"

    const visibleDrawings =
      selectedSite === "all"
        ? state.drawings
        : state.drawings.filter((d) => d.siteId === selectedSite)
    const visibleMemos = (
      selectedSite === "all" ? state.memos : state.memos.filter((m) => m.siteId === selectedSite)
    ).sort((a, b) => Number(b.pinned) - Number(a.pinned))

    panel.innerHTML = `
      <div class="card">
        <div class="card-header" style="margin-bottom:0;">
          <div>
            <h2 class="card-title">対象現場の切り替え</h2>
            <p class="card-subtitle">現場ごとの最新版図面と職人への注意事項をまとめて確認できます。</p>
          </div>
          <select id="dr-site-filter" class="form-select" style="max-width:320px;">
            <option value="all" ${selectedSite === "all" ? "selected" : ""}>全現場を表示</option>
            ${state.sites
              .map(
                (s) =>
                  `<option value="${s.id}" ${selectedSite === s.id ? "selected" : ""}>${escapeHtml(s.code)} ${escapeHtml(s.name)}</option>`,
              )
              .join("")}
          </select>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">図面・資料バージョン管理（${visibleDrawings.length}点）</h2>
              <p class="card-subtitle">旧図面での施工ミスを防ぐため、最新版番号と改定履歴を記録します。</p>
            </div>
          </div>

          <form id="drawing-form" style="margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--border);">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="dr-site">対象現場</label>
                <select id="dr-site" class="form-select" required>
                  ${state.sites
                    .map(
                      (s) =>
                        `<option value="${s.id}" ${s.id === selectedSite ? "selected" : ""}>${escapeHtml(s.code)} ${escapeHtml(s.name)}</option>`,
                    )
                    .join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="dr-type">資料区分</label>
                <select id="dr-type" class="form-select">
                  <option value="実施図面">実施図面</option>
                  <option value="設備図面">設備図面</option>
                  <option value="構造図">構造図</option>
                  <option value="仕様書">仕様書</option>
                  <option value="工程表">工程表</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="dr-title">図面・資料名</label>
                <input id="dr-title" class="form-input" required placeholder="例：造作洗面台 詳細図" />
              </div>
              <div class="form-group">
                <label class="form-label" for="dr-ver">初期版数</label>
                <input id="dr-ver" class="form-input" value="v1.0" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="dr-log">改定内容・申し送り</label>
              <input id="dr-log" class="form-input" required placeholder="例：ミラー収納の壁下地範囲を追記" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">図面・資料を登録</button>
          </form>

          ${
            visibleDrawings.length === 0
              ? `<div class="empty-state"><h3>図面がまだ登録されていません</h3></div>`
              : `<div class="item-list">
                  ${visibleDrawings
                    .map(
                      (d) => `
                      <article class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="badge badge-primary">${escapeHtml(d.version)} 最新</span>
                            <span class="badge badge-neutral">${escapeHtml(d.docType)}</span>
                            <h3 class="item-name">${escapeHtml(d.title)}</h3>
                          </div>
                          <span style="font-size:0.77rem;color:var(--text-muted);">${escapeHtml(d.updatedAt)}</span>
                        </div>
                        <div class="item-meta">
                          <span>現場：<strong>${escapeHtml(getSiteName(d.siteId))}</strong></span>
                          <span>更新者：<strong>${escapeHtml(d.author)}</strong></span>
                        </div>
                        <p class="item-notes">改定メモ：${escapeHtml(d.changeLog)}</p>
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm btn-accent" data-bump-drawing="${d.id}">改定アップ</button>
                          <button type="button" class="btn btn-sm btn-danger" data-del-drawing="${d.id}">削除</button>
                        </div>
                      </article>
                    `,
                    )
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">職人共有メモ（${visibleMemos.length}件）</h2>
              <p class="card-subtitle">駐車ルール・最新図面切替・搬入注意をピン留め共有します。</p>
            </div>
          </div>

          <form id="memo-form" style="margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--border);">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="mm-site">対象現場</label>
                <select id="mm-site" class="form-select" required>
                  ${state.sites
                    .map(
                      (s) =>
                        `<option value="${s.id}" ${s.id === selectedSite ? "selected" : ""}>${escapeHtml(s.code)} ${escapeHtml(s.name)}</option>`,
                    )
                    .join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="mm-trade">対象職種</label>
                <input id="mm-trade" class="form-input" required value="全職人共通" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="mm-body">共有内容</label>
              <textarea id="mm-body" class="form-textarea" required placeholder="職人へ必ず伝えたい図面変更点・駐車位置・鍵ルール等..."></textarea>
            </div>
            <div class="btn-row" style="align-items:center;justify-content:space-between;">
              <label style="font-size:0.83rem;display:flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="checkbox" id="mm-pin" checked />
                <span>重要メモとして上部にピン留め</span>
              </label>
              <button type="submit" class="btn btn-primary btn-sm">共有メモを投稿</button>
            </div>
          </form>

          ${
            visibleMemos.length === 0
              ? `<div class="empty-state"><h3>共有メモがありません</h3></div>`
              : `<div class="item-list">
                  ${visibleMemos
                    .map(
                      (m) => `
                      <article class="item-card ${m.pinned ? "pinned" : ""}">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            ${m.pinned ? `<span class="badge badge-warning">📌 重要ピン留め</span>` : ""}
                            <span class="badge badge-neutral">${escapeHtml(m.targetTrade)}</span>
                          </div>
                          <span style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(m.date)} ／ ${escapeHtml(m.author)}</span>
                        </div>
                        <div style="font-size:0.78rem;color:var(--text-muted);">現場：${escapeHtml(getSiteName(m.siteId))}</div>
                        <p class="item-notes">${escapeHtml(m.body)}</p>
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm" data-toggle-pin="${m.id}">${m.pinned ? "ピン解除" : "ピン留め"}</button>
                          <button type="button" class="btn btn-sm btn-danger" data-del-memo="${m.id}">削除</button>
                        </div>
                      </article>
                    `,
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `

    document.getElementById("dr-site-filter").addEventListener("change", (e) => {
      state.filters.drawingSiteId = e.target.value
      persistState()
      renderDrawingsTab()
    })

    document.getElementById("drawing-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const siteId = document.getElementById("dr-site").value
      if (!siteId) return
      state.drawings.unshift({
        id: `dr-${Date.now()}`,
        siteId,
        docType: document.getElementById("dr-type").value,
        title: document.getElementById("dr-title").value.trim(),
        version: document.getElementById("dr-ver").value.trim() || "v1.0",
        updatedAt: new Date().toISOString().slice(0, 10),
        author: "工務担当",
        changeLog: document.getElementById("dr-log").value.trim(),
      })
      persistState()
      renderAll()
      showToast("図面・資料を登録しました")
    })

    document.getElementById("memo-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const siteId = document.getElementById("mm-site").value
      if (!siteId) return
      state.memos.unshift({
        id: `mm-${Date.now()}`,
        siteId,
        targetTrade: document.getElementById("mm-trade").value.trim(),
        author: "工務担当",
        date: new Date().toISOString().slice(0, 10),
        pinned: document.getElementById("mm-pin").checked,
        body: document.getElementById("mm-body").value.trim(),
      })
      persistState()
      renderAll()
      showToast("職人共有メモを投稿しました")
    })

    panel.querySelectorAll("[data-bump-drawing]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = state.drawings.find((x) => x.id === btn.getAttribute("data-bump-drawing"))
        if (!d) return
        const nextVer = bumpVersion(d.version)
        const note = window.prompt(
          `「${d.title}」を ${nextVer} へ改定します。変更内容を入力してください：`,
          d.changeLog,
        )
        if (note === null) return
        d.version = nextVer
        d.changeLog = note.trim() || d.changeLog
        d.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderAll()
        showToast(`${d.title} を ${nextVer} へ更新しました`)
      })
    })

    panel.querySelectorAll("[data-del-drawing]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-drawing")
        state.drawings = state.drawings.filter((d) => d.id !== id)
        persistState()
        renderAll()
        showToast("図面を削除しました")
      })
    })

    panel.querySelectorAll("[data-toggle-pin]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const m = state.memos.find((x) => x.id === btn.getAttribute("data-toggle-pin"))
        if (!m) return
        m.pinned = !m.pinned
        persistState()
        renderDrawingsTab()
      })
    })

    panel.querySelectorAll("[data-del-memo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-memo")
        state.memos = state.memos.filter((m) => m.id !== id)
        persistState()
        renderAll()
        showToast("共有メモを削除しました")
      })
    })
  }

  // Tab 3: Process & Handover Checklist
  function renderChecklistTab() {
    const panel = document.getElementById("tab-checklist")
    const selectedSite =
      state.filters.checklistSiteId || (state.sites[0] && state.sites[0].id) || ""
    const items = state.checklist.filter((c) => c.siteId === selectedSite)
    const doneCount = items.filter((c) => c.done).length
    const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">工程・引渡チェックリスト</h2>
              <p class="card-subtitle">チェックを入れると引渡達成率が即時更新されます。</p>
            </div>
            <select id="ck-site-select" class="form-select" style="max-width:280px;">
              ${state.sites
                .map(
                  (s) =>
                    `<option value="${s.id}" ${s.id === selectedSite ? "selected" : ""}>${escapeHtml(s.code)} ${escapeHtml(s.name)}</option>`,
                )
                .join("")}
            </select>
          </div>

          <div class="progress-wrap" style="margin-bottom:16px;">
            <div class="progress-track">
              <div class="progress-fill ${pct === 100 ? "done" : ""}" style="width:${pct}%"></div>
            </div>
            <span class="progress-pct">${doneCount}/${items.length} (${pct}%)</span>
          </div>

          ${
            items.length === 0
              ? `<div class="empty-state"><h3>この現場のチェック項目がありません</h3><p>右側のフォームから工程・引渡確認項目を追加してください。</p></div>`
              : `<div class="item-list">
                  ${items
                    .map(
                      (c) => `
                      <div class="check-row ${c.done ? "done" : ""}">
                        <label class="check-label-wrap">
                          <input type="checkbox" data-toggle-check="${c.id}" ${c.done ? "checked" : ""} />
                          <span>
                            <span class="check-title">${escapeHtml(c.title)}</span>
                            <span class="check-sub">${escapeHtml(c.phase)} ／ 確認者：${escapeHtml(c.owner)}</span>
                          </span>
                        </label>
                        <button type="button" class="btn btn-sm btn-danger" data-del-check="${c.id}">削除</button>
                      </div>
                    `,
                    )
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">チェック項目を追加</h2>
              <p class="card-subtitle">着工前・中間・仕上・引渡しの各フェーズ別に確認項目を追加できます。</p>
            </div>
          </div>
          <form id="check-add-form">
            <div class="form-group">
              <label class="form-label" for="ck-phase">工程フェーズ</label>
              <select id="ck-phase" class="form-select">
                ${PHASES.map((ph) => `<option value="${ph}">${ph}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ck-title">確認項目</label>
              <input id="ck-title" class="form-input" required placeholder="例：建具の開閉・ソフトクローズ動作確認" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ck-owner">確認担当者</label>
              <input id="ck-owner" class="form-input" required value="青木 祐介" />
            </div>
            <button type="submit" class="btn btn-primary">チェック項目を追加</button>
          </form>
        </div>
      </div>
    `

    const sel = document.getElementById("ck-site-select")
    if (sel) {
      sel.addEventListener("change", (e) => {
        state.filters.checklistSiteId = e.target.value
        persistState()
        renderChecklistTab()
      })
    }

    document.getElementById("check-add-form").addEventListener("submit", (e) => {
      e.preventDefault()
      if (!selectedSite) {
        showToast("先に現場を登録してください")
        return
      }
      state.checklist.push({
        id: `ck-${Date.now()}`,
        siteId: selectedSite,
        phase: document.getElementById("ck-phase").value,
        title: document.getElementById("ck-title").value.trim(),
        owner: document.getElementById("ck-owner").value.trim(),
        done: false,
      })
      persistState()
      renderAll()
      showToast("チェック項目を追加しました")
    })

    panel.querySelectorAll("[data-toggle-check]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const c = state.checklist.find((x) => x.id === cb.getAttribute("data-toggle-check"))
        if (!c) return
        c.done = cb.checked
        persistState()
        renderAll()
      })
    })

    panel.querySelectorAll("[data-del-check]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-check")
        state.checklist = state.checklist.filter((c) => c.id !== id)
        persistState()
        renderAll()
        showToast("チェック項目を削除しました")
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
            住宅・リフォーム現場一覧や図面台帳をExcel対応のUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">現場一覧CSVをダウンロード</button>
            <button type="button" class="btn btn-sm" id="btn-export-drawings-csv">図面版数CSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            現場一覧・図面版数・職人共有メモ・引渡チェックリストを一括でJSON保存・復元できます。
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
            住宅・リフォーム工務店向けのサンプル現場6件を復元するか、全データを0件へ初期化します（確認ダイアログあり）。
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

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = ["コード", "現場名", "種別", "施主", "担当", "引渡予定", "ステータス", "メモ"]
      const rows = state.sites.map((s) => [
        s.code,
        s.name,
        s.type,
        s.owner,
        s.manager,
        s.handoverDate,
        s.status,
        s.notes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`dandori-work-sites-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("現場一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-drawings-csv").addEventListener("click", () => {
      const headers = [
        "現場名",
        "資料区分",
        "図面・資料名",
        "最新版数",
        "更新日",
        "更新者",
        "改定内容",
      ]
      const rows = state.drawings.map((d) => [
        getSiteName(d.siteId),
        d.docType,
        d.title,
        d.version,
        d.updatedAt,
        d.author,
        d.changeLog,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`dandori-work-drawings-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("図面版数CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `dandori-work-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.sites)) {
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
      if (!window.confirm("登録されている現場・図面・共有メモ・チェックをすべて0件にしますか？")) {
        return
      }
      state.sites = []
      state.drawings = []
      state.memos = []
      state.checklist = []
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
    if (tabName === "sites") renderSitesTab()
    if (tabName === "drawings") renderDrawingsTab()
    if (tabName === "checklist") renderChecklistTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderSitesTab()
    renderDrawingsTab()
    renderChecklistTab()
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
