;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_photoruction_daitai_v1"
  const FS_DB_NAME = "photoruction-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "photoruction-daitai-data.json"

  const TRADES = [
    "仮設・土工",
    "基礎・配筋",
    "コンクリート",
    "鉄骨・躯体",
    "防水・外装",
    "設備・内装",
  ]

  const STATUS_META = {
    approved: { label: "承認済", badgeClass: "badge-approved" },
    review: { label: "確認待ち", badgeClass: "badge-review" },
    draft: { label: "下書き", badgeClass: "badge-draft" },
  }

  function createSamplePhotos() {
    return [
      {
        id: "PR-001",
        projectName: "名古屋市東区 新築RCマンション新築工事",
        trade: "基礎・配筋",
        shootDate: "2026-11-12",
        location: "1階 基礎梁 B1-B2通り",
        subject: "基礎配筋 主筋・あばら筋ピッチ確認",
        boardMemo: "設計: 主筋D19-6本 / あばら筋D10@150\n実測: ピッチ150mm・かぶり厚62mm 良好",
        photographer: "現場監督・佐藤健一",
        weather: "晴れ",
        status: "approved",
        includeInPrint: true,
        imageDataUrl: "",
        fileName: "IMG_20261112_0915.jpg",
      },
      {
        id: "PR-002",
        projectName: "名古屋市東区 新築RCマンション新築工事",
        trade: "コンクリート",
        shootDate: "2026-11-15",
        location: "1階 スラブ打設エリア 東側",
        subject: "生コンクリート受入検査（スランプ・空気量）",
        boardMemo: "呼び強度27-18-20N\nスランプ実測17.5cm / 空気量4.3% / 温度18.2℃",
        photographer: "品質管理・高橋美咲",
        weather: "曇り",
        status: "approved",
        includeInPrint: true,
        imageDataUrl: "",
        fileName: "IMG_20261115_1040.jpg",
      },
      {
        id: "PR-003",
        projectName: "豊田市 物流倉庫増築プロジェクト",
        trade: "鉄骨・躯体",
        shootDate: "2026-11-18",
        location: "X3-Y2通り 2階大梁接合部",
        subject: "高力ボルト本締め・マーキング完了確認",
        boardMemo: "トルシア形高力ボルト M22×70 12本\nピンテール破断・共回りなし全数確認済",
        photographer: "鉄骨担当・鈴木大輔",
        weather: "晴れ",
        status: "approved",
        includeInPrint: true,
        imageDataUrl: "",
        fileName: "IMG_20261118_1420.jpg",
      },
      {
        id: "PR-004",
        projectName: "名古屋市東区 新築RCマンション新築工事",
        trade: "防水・外装",
        shootDate: "2026-11-22",
        location: "屋上パラペット立上り 北面",
        subject: "ウレタン塗膜防水 1層目塗布完了",
        boardMemo: "プライマー乾燥後 ウレタン1層目塗布\n膜厚確認用ピン設置・ピンホール異常なし",
        photographer: "現場監督・佐藤健一",
        weather: "晴れ",
        status: "review",
        includeInPrint: true,
        imageDataUrl: "",
        fileName: "IMG_20261122_1105.jpg",
      },
      {
        id: "PR-005",
        projectName: "岡崎市 商業施設テナント改修工事",
        trade: "設備・内装",
        shootDate: "2026-11-25",
        location: "2階 飲食区画 天井懐",
        subject: "給排水管勾配・保温材施工状況（隠蔽前）",
        boardMemo: "排水管VP75 勾配1/50 レーザー確認\n満水テスト30分間 漏水なし確認済",
        photographer: "設備担当・伊藤誠",
        weather: "雨",
        status: "review",
        includeInPrint: true,
        imageDataUrl: "",
        fileName: "IMG_20261125_1530.jpg",
      },
      {
        id: "PR-006",
        projectName: "豊田市 物流倉庫増築プロジェクト",
        trade: "仮設・土工",
        shootDate: "2026-11-28",
        location: "敷地南側 搬入路・山留め壁",
        subject: "安全通路区画・仮囲い設置完了状況",
        boardMemo: "歩行者通路幅1.2m確保・夜間照明灯4基設置\n第三者災害防止標識・消火器配置完了",
        photographer: "安全衛生・中村裕子",
        weather: "晴れ",
        status: "draft",
        includeInPrint: false,
        imageDataUrl: "",
        fileName: "IMG_20261128_0850.jpg",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "ledger",
      photos: createSamplePhotos(),
      filters: {
        query: "",
        trade: "all",
        dateFrom: "",
        dateTo: "",
        status: "all",
      },
      formDraft: {
        id: "",
        projectName: "名古屋市東区 新築RCマンション新築工事",
        trade: "基礎・配筋",
        shootDate: new Date().toISOString().slice(0, 10),
        location: "2階 柱 C3通り",
        subject: "柱配筋・帯筋間隔確認",
        boardMemo: "帯筋D10@100 実測100mm\nかぶり厚45mm・スペーサー設置良好",
        photographer: "現場監督・佐藤健一",
        weather: "晴れ",
        status: "review",
        includeInPrint: true,
        imageDataUrl: "",
        fileName: "IMG_NEW_001.jpg",
      },
      printSettings: {
        title: "工事写真台帳（提出用）",
        contractor: "株式会社中部建設ワークス",
        onlyApprovedOrSelected: "selected",
        tradeFilter: "all",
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
        formDraft: { ...base.formDraft, ...(parsed.formDraft || {}) },
        printSettings: { ...base.printSettings, ...(parsed.printSettings || {}) },
        photos: Array.isArray(parsed.photos) ? parsed.photos : base.photos,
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
      showToast("ブラウザ保存に失敗しました。画像サイズまたは容量をご確認ください。")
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
          if (parsed && Array.isArray(parsed.photos)) {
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

  function renderBlackboardHtml(item) {
    return `
      <div class="blackboard">
        <div class="blackboard-row">
          <span class="blackboard-key">工事名</span>
          <span class="blackboard-val">${escapeHtml(item.projectName)}</span>
        </div>
        <div class="blackboard-row">
          <span class="blackboard-key">工種</span>
          <span class="blackboard-val">${escapeHtml(item.trade)}</span>
        </div>
        <div class="blackboard-row">
          <span class="blackboard-key">測点・場所</span>
          <span class="blackboard-val">${escapeHtml(item.location)}</span>
        </div>
        <div class="blackboard-row">
          <span class="blackboard-key">撮影日</span>
          <span class="blackboard-val">${escapeHtml(item.shootDate)}（${escapeHtml(item.weather || "晴れ")}）</span>
        </div>
        <div class="blackboard-row">
          <span class="blackboard-key">黒板メモ</span>
          <span class="blackboard-val">${escapeHtml(item.boardMemo).replace(/\n/g, "<br>")}</span>
        </div>
      </div>
    `
  }

  function getFilteredPhotos() {
    const f = state.filters
    const q = (f.query || "").trim().toLowerCase()
    return state.photos.filter((p) => {
      if (f.trade !== "all" && p.trade !== f.trade) return false
      if (f.status !== "all" && p.status !== f.status) return false
      if (f.dateFrom && p.shootDate < f.dateFrom) return false
      if (f.dateTo && p.shootDate > f.dateTo) return false
      if (q) {
        const hay =
          `${p.id} ${p.projectName} ${p.trade} ${p.location} ${p.subject} ${p.boardMemo} ${p.photographer}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  // Tab 1: Photo Ledger
  function renderLedgerTab() {
    const panel = document.getElementById("tab-ledger")
    const list = getFilteredPhotos()
    const total = state.photos.length
    const approved = state.photos.filter((p) => p.status === "approved").length
    const review = state.photos.filter((p) => p.status === "review").length
    const printCount = state.photos.filter((p) => p.includeInPrint).length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録写真枚数</div>
          <div class="kpi-value primary">${total}件</div>
          <div class="kpi-sub">表示中 ${list.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">承認済写真</div>
          <div class="kpi-value success">${approved}件</div>
          <div class="kpi-sub">台帳提出OK</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">確認待ち</div>
          <div class="kpi-value">${review}件</div>
          <div class="kpi-sub">所長・品質確認対象</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">A4台帳出力対象</div>
          <div class="kpi-value accent">${printCount}件</div>
          <div class="kpi-sub">印刷タブへ自動反映</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">工事写真台帳一覧</h2>
            <p class="card-subtitle">工種・撮影日・キーワードで絞り込み、承認ステータスやA4台帳への掲載可否を管理できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-go-register">＋ 新規写真を登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="f-query" class="form-input" placeholder="工事名・測点・黒板メモで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="f-trade" class="form-select">
            <option value="all">工種：すべて</option>
            ${TRADES.map((t) => `<option value="${escapeHtml(t)}" ${state.filters.trade === t ? "selected" : ""}>${escapeHtml(t)}</option>`).join("")}
          </select>
          <select id="f-status" class="form-select">
            <option value="all">状態：すべて</option>
            <option value="approved" ${state.filters.status === "approved" ? "selected" : ""}>承認済</option>
            <option value="review" ${state.filters.status === "review" ? "selected" : ""}>確認待ち</option>
            <option value="draft" ${state.filters.status === "draft" ? "selected" : ""}>下書き</option>
          </select>
          <input type="date" id="f-date-from" class="form-input" title="撮影日（開始）" value="${escapeHtml(state.filters.dateFrom)}" />
          <input type="date" id="f-date-to" class="form-input" title="撮影日（終了）" value="${escapeHtml(state.filters.dateTo)}" />
          <button type="button" class="btn btn-sm" id="btn-clear-filter">条件クリア</button>
        </div>

        ${
          list.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する工事写真がありません</h3>
            <p>検索条件を変更するか、「電子小黒板登録」タブから新しい写真を登録してください。</p>
            <button type="button" class="btn btn-primary btn-sm" id="btn-empty-new">＋ 写真を登録する</button>
          </div>
        `
            : `
          <div class="photo-grid">
            ${list
              .map((p) => {
                const st = STATUS_META[p.status] || STATUS_META.draft
                return `
                  <article class="photo-card">
                    <div class="photo-card-head">
                      <div class="btn-row" style="align-items:center;">
                        <span class="photo-code">${escapeHtml(p.id)}</span>
                        <span class="badge badge-trade">${escapeHtml(p.trade)}</span>
                        <span class="badge ${st.badgeClass}">${st.label}</span>
                      </div>
                      <label style="font-size:0.78rem;display:flex;align-items:center;gap:4px;cursor:pointer;">
                        <input type="checkbox" class="toggle-print" data-id="${escapeHtml(p.id)}" ${p.includeInPrint ? "checked" : ""} />
                        A4台帳掲載
                      </label>
                    </div>
                    <h3 class="photo-title">${escapeHtml(p.subject)}</h3>
                    <div class="photo-preview-box">
                      ${
                        p.imageDataUrl
                          ? `<img class="photo-thumb" src="${p.imageDataUrl}" alt="${escapeHtml(p.subject)}" />`
                          : `<div class="photo-placeholder">
                              <span>📷 ${escapeHtml(p.fileName || "現場写真データ")}</span>
                              <span>${escapeHtml(p.shootDate)}</span>
                            </div>`
                      }
                      ${renderBlackboardHtml(p)}
                    </div>
                    <div class="photo-meta">
                      <span>撮影者：<strong>${escapeHtml(p.photographer)}</strong></span>
                      <span>天候：<strong>${escapeHtml(p.weather)}</strong></span>
                    </div>
                    <div class="photo-actions">
                      <button type="button" class="btn btn-sm" data-action="cycle-status" data-id="${escapeHtml(p.id)}">状態切替</button>
                      <button type="button" class="btn btn-sm btn-accent" data-action="edit" data-id="${escapeHtml(p.id)}">編集</button>
                      <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${escapeHtml(p.id)}">削除</button>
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

    document.getElementById("btn-go-register").addEventListener("click", () => {
      resetDraftForNew()
      switchTab("register")
    })
    const emptyNew = document.getElementById("btn-empty-new")
    if (emptyNew) {
      emptyNew.addEventListener("click", () => {
        resetDraftForNew()
        switchTab("register")
      })
    }

    document.getElementById("f-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      persistState()
      renderLedgerTab()
    })
    document.getElementById("f-trade").addEventListener("change", (e) => {
      state.filters.trade = e.target.value
      persistState()
      renderLedgerTab()
    })
    document.getElementById("f-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderLedgerTab()
    })
    document.getElementById("f-date-from").addEventListener("change", (e) => {
      state.filters.dateFrom = e.target.value
      persistState()
      renderLedgerTab()
    })
    document.getElementById("f-date-to").addEventListener("change", (e) => {
      state.filters.dateTo = e.target.value
      persistState()
      renderLedgerTab()
    })
    document.getElementById("btn-clear-filter").addEventListener("click", () => {
      state.filters = { query: "", trade: "all", dateFrom: "", dateTo: "", status: "all" }
      persistState()
      renderLedgerTab()
    })

    panel.querySelectorAll(".toggle-print").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-id")
        state.photos = state.photos.map((p) =>
          p.id === id ? { ...p, includeInPrint: e.target.checked } : p,
        )
        persistState()
        renderLedgerTab()
      })
    })

    panel.querySelectorAll("button[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-action")
        const id = btn.getAttribute("data-id")
        const target = state.photos.find((p) => p.id === id)
        if (!target) return

        if (action === "cycle-status") {
          const order = ["draft", "review", "approved"]
          const next = order[(order.indexOf(target.status) + 1) % order.length]
          state.photos = state.photos.map((p) => (p.id === id ? { ...p, status: next } : p))
          persistState()
          renderLedgerTab()
          showToast(`「${target.id}」を${STATUS_META[next].label}へ変更しました`)
        } else if (action === "edit") {
          state.formDraft = { ...target }
          persistState()
          switchTab("register")
        } else if (action === "delete") {
          if (!window.confirm(`写真「${target.id}：${target.subject}」を削除しますか？`)) return
          state.photos = state.photos.filter((p) => p.id !== id)
          persistState()
          renderLedgerTab()
          showToast("写真データを削除しました")
        }
      })
    })
  }

  function resetDraftForNew() {
    state.formDraft = {
      id: "",
      projectName: state.photos[0] ? state.photos[0].projectName : "新規建設工事",
      trade: "基礎・配筋",
      shootDate: new Date().toISOString().slice(0, 10),
      location: "",
      subject: "",
      boardMemo: "",
      photographer: "現場監督・佐藤健一",
      weather: "晴れ",
      status: "review",
      includeInPrint: true,
      imageDataUrl: "",
      fileName: "",
    }
  }

  // Tab 2: Blackboard & Photo Registration
  function renderRegisterTab() {
    const panel = document.getElementById("tab-register")
    const d = state.formDraft
    const isEditing = Boolean(d.id)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${isEditing ? `写真情報を編集（${escapeHtml(d.id)}）` : "電子小黒板メモ＆写真情報を新規登録"}</h2>
              <p class="card-subtitle">入力内容は右側の電子小黒板プレビューへリアルタイムに反映されます。</p>
            </div>
            ${isEditing ? `<button type="button" class="btn btn-sm" id="btn-cancel-edit">新規モードへ戻す</button>` : ""}
          </div>

          <form id="photo-form">
            <div class="form-group">
              <label class="form-label" for="r-project">工事名 *</label>
              <input type="text" id="r-project" class="form-input" required value="${escapeHtml(d.projectName)}" />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="r-trade">工種 *</label>
                <select id="r-trade" class="form-select">
                  ${TRADES.map((t) => `<option value="${escapeHtml(t)}" ${d.trade === t ? "selected" : ""}>${escapeHtml(t)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="r-date">撮影日 *</label>
                <input type="date" id="r-date" class="form-input" required value="${escapeHtml(d.shootDate)}" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="r-location">測点・撮影場所 *</label>
                <input type="text" id="r-location" class="form-input" required placeholder="例：2階 柱 C3通り" value="${escapeHtml(d.location)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="r-weather">天候</label>
                <select id="r-weather" class="form-select">
                  ${["晴れ", "曇り", "雨", "屋内"].map((w) => `<option value="${w}" ${d.weather === w ? "selected" : ""}>${w}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="r-subject">写真タイトル（撮影内容） *</label>
              <input type="text" id="r-subject" class="form-input" required placeholder="例：基礎配筋 主筋・あばら筋ピッチ確認" value="${escapeHtml(d.subject)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="r-memo">電子小黒板メモ（設計値・実測値・施工状況）</label>
              <textarea id="r-memo" class="form-textarea" placeholder="例：設計D10@150 / 実測150mm・かぶり厚60mm確認">${escapeHtml(d.boardMemo)}</textarea>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="r-photographer">撮影者</label>
                <input type="text" id="r-photographer" class="form-input" value="${escapeHtml(d.photographer)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="r-status">確認ステータス</label>
                <select id="r-status" class="form-select">
                  <option value="draft" ${d.status === "draft" ? "selected" : ""}>下書き</option>
                  <option value="review" ${d.status === "review" ? "selected" : ""}>確認待ち</option>
                  <option value="approved" ${d.status === "approved" ? "selected" : ""}>承認済</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="r-file">現場写真ファイル（任意・ブラウザ内プレビューのみ）</label>
              <input type="file" id="r-file" class="form-input" accept="image/*" />
              <div class="form-hint">画像を選ばなくても電子小黒板カードのみで台帳登録できます。選択画像は外部送信されません。</div>
            </div>

            <div class="form-group">
              <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem;cursor:pointer;">
                <input type="checkbox" id="r-print" ${d.includeInPrint ? "checked" : ""} />
                A4印刷台帳の出力対象に含める
              </label>
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">${isEditing ? "変更を保存する" : "台帳へ登録する"}</button>
              <button type="button" class="btn" id="btn-clear-draft">入力クリア</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">電子小黒板リアルタイムプレビュー</h2>
              <p class="card-subtitle">現場写真に重ねる黒板表記と台帳上の表示を確認できます。</p>
            </div>
          </div>
          <div id="live-preview-wrap" class="photo-preview-box">
            ${
              d.imageDataUrl
                ? `<img class="photo-thumb" src="${d.imageDataUrl}" alt="プレビュー画像" />`
                : `<div class="photo-placeholder">
                    <span>📷 ${escapeHtml(d.fileName || "写真未選択（テキスト台帳モード）")}</span>
                    <span>${escapeHtml(d.shootDate || "未設定")}</span>
                  </div>`
            }
            ${renderBlackboardHtml(d)}
          </div>
          <div class="form-hint" style="margin-top:10px;">
            登録後は「写真台帳一覧」と「A4印刷・PDF」タブへ即時に反映されます。
          </div>
        </div>
      </div>
    `

    const syncDraft = () => {
      state.formDraft.projectName = document.getElementById("r-project").value
      state.formDraft.trade = document.getElementById("r-trade").value
      state.formDraft.shootDate = document.getElementById("r-date").value
      state.formDraft.location = document.getElementById("r-location").value
      state.formDraft.weather = document.getElementById("r-weather").value
      state.formDraft.subject = document.getElementById("r-subject").value
      state.formDraft.boardMemo = document.getElementById("r-memo").value
      state.formDraft.photographer = document.getElementById("r-photographer").value
      state.formDraft.status = document.getElementById("r-status").value
      state.formDraft.includeInPrint = document.getElementById("r-print").checked
      const wrap = document.getElementById("live-preview-wrap")
      if (wrap) {
        wrap.innerHTML = `
          ${
            state.formDraft.imageDataUrl
              ? `<img class="photo-thumb" src="${state.formDraft.imageDataUrl}" alt="プレビュー画像" />`
              : `<div class="photo-placeholder">
                  <span>📷 ${escapeHtml(state.formDraft.fileName || "写真未選択（テキスト台帳モード）")}</span>
                  <span>${escapeHtml(state.formDraft.shootDate || "未設定")}</span>
                </div>`
          }
          ${renderBlackboardHtml(state.formDraft)}
        `
      }
    }

    ;[
      "r-project",
      "r-trade",
      "r-date",
      "r-location",
      "r-weather",
      "r-subject",
      "r-memo",
      "r-photographer",
      "r-status",
      "r-print",
    ].forEach((id) => {
      const el = document.getElementById(id)
      el.addEventListener("input", syncDraft)
      el.addEventListener("change", syncDraft)
    })

    document.getElementById("r-file").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      if (file.size > 1500000) {
        showToast("1.5MB以下の画像を選択してください（localStorage容量保護のため）。")
        e.target.value = ""
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        state.formDraft.imageDataUrl = String(reader.result || "")
        state.formDraft.fileName = file.name
        syncDraft()
        showToast(`写真「${file.name}」をプレビューに読み込みました`)
      }
      reader.readAsDataURL(file)
    })

    const cancelEditBtn = document.getElementById("btn-cancel-edit")
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", () => {
        resetDraftForNew()
        renderRegisterTab()
      })
    }

    document.getElementById("btn-clear-draft").addEventListener("click", () => {
      resetDraftForNew()
      renderRegisterTab()
    })

    document.getElementById("photo-form").addEventListener("submit", (e) => {
      e.preventDefault()
      syncDraft()
      const payload = {
        ...state.formDraft,
        projectName: state.formDraft.projectName.trim(),
        location: state.formDraft.location.trim(),
        subject: state.formDraft.subject.trim(),
        boardMemo: state.formDraft.boardMemo.trim(),
        photographer: state.formDraft.photographer.trim() || "現場担当",
        fileName:
          state.formDraft.fileName ||
          `IMG_${(state.formDraft.shootDate || "").replace(/-/g, "")}.jpg`,
      }
      if (!payload.projectName || !payload.location || !payload.subject) {
        showToast("必須項目を入力してください。")
        return
      }
      if (payload.id) {
        state.photos = state.photos.map((p) => (p.id === payload.id ? payload : p))
        showToast(`写真「${payload.id}」を更新しました`)
      } else {
        const nextNum = state.photos.length + 1
        payload.id = `PR-${String(nextNum).padStart(3, "0")}-${Date.now().toString().slice(-3)}`
        state.photos.unshift(payload)
        showToast(`写真「${payload.subject}」を台帳へ登録しました`)
      }
      resetDraftForNew()
      persistState()
      switchTab("ledger")
    })
  }

  // Tab 3: A4 Print Preview & PDF
  function renderPrintTab() {
    const panel = document.getElementById("tab-print")
    const ps = state.printSettings
    const targetPhotos = state.photos.filter((p) => {
      if (ps.onlyApprovedOrSelected === "selected" && !p.includeInPrint) return false
      if (ps.onlyApprovedOrSelected === "approved" && p.status !== "approved") return false
      if (ps.tradeFilter !== "all" && p.trade !== ps.tradeFilter) return false
      return true
    })

    panel.innerHTML = `
      <div class="card no-print">
        <div class="card-header">
          <div>
            <h2 class="card-title">台帳A4印刷プレビュー＆PDF出力準備</h2>
            <p class="card-subtitle">ブラウザの印刷ダイアログで「送信先：PDFに保存」を選ぶと、A4工事写真台帳PDFをそのまま作成できます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-print-a4">🖨️ A4印刷 / PDF保存を開く</button>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="p-title">台帳タイトル</label>
            <input type="text" id="p-title" class="form-input" value="${escapeHtml(ps.title)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="p-contractor">施工会社名</label>
            <input type="text" id="p-contractor" class="form-input" value="${escapeHtml(ps.contractor)}" />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="p-scope">出力対象</label>
            <select id="p-scope" class="form-select">
              <option value="selected" ${ps.onlyApprovedOrSelected === "selected" ? "selected" : ""}>A4台帳掲載ONのみ（${state.photos.filter((p) => p.includeInPrint).length}件）</option>
              <option value="approved" ${ps.onlyApprovedOrSelected === "approved" ? "selected" : ""}>承認済のみ（${state.photos.filter((p) => p.status === "approved").length}件）</option>
              <option value="all" ${ps.onlyApprovedOrSelected === "all" ? "selected" : ""}>登録写真すべて（${state.photos.length}件）</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="p-trade">工種フィルタ</label>
            <select id="p-trade" class="form-select">
              <option value="all">すべての工種</option>
              ${TRADES.map((t) => `<option value="${escapeHtml(t)}" ${ps.tradeFilter === t ? "selected" : ""}>${escapeHtml(t)}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>

      <div class="print-sheet">
        <div class="print-header">
          <div>
            <h2 class="print-title">${escapeHtml(ps.title)}</h2>
            <div class="print-meta">施工者：${escapeHtml(ps.contractor)}</div>
          </div>
          <div class="print-meta">
            作成日：${new Date().toISOString().slice(0, 10)} ／ 掲載件数：${targetPhotos.length}件
          </div>
        </div>

        ${
          targetPhotos.length === 0
            ? `<div class="empty-state"><h3>印刷対象の写真がありません</h3><p>出力対象または工種フィルタを切り替えてください。</p></div>`
            : targetPhotos
                .map(
                  (p, idx) => `
              <div class="print-entry">
                <div>
                  ${
                    p.imageDataUrl
                      ? `<img class="photo-thumb" src="${p.imageDataUrl}" alt="${escapeHtml(p.subject)}" style="margin-bottom:8px;" />`
                      : `<div class="photo-placeholder" style="margin-bottom:8px;">
                          <span>No.${idx + 1} 📷 ${escapeHtml(p.fileName)}</span>
                          <span>${escapeHtml(p.shootDate)}</span>
                        </div>`
                  }
                  ${renderBlackboardHtml(p)}
                </div>
                <div>
                  <table class="print-table">
                    <tbody>
                      <tr><th>写真番号</th><td>${escapeHtml(p.id)}（No.${idx + 1}）</td></tr>
                      <tr><th>工事名</th><td>${escapeHtml(p.projectName)}</td></tr>
                      <tr><th>工種</th><td>${escapeHtml(p.trade)}</td></tr>
                      <tr><th>撮影日・天候</th><td>${escapeHtml(p.shootDate)}（${escapeHtml(p.weather)}）</td></tr>
                      <tr><th>測点・場所</th><td>${escapeHtml(p.location)}</td></tr>
                      <tr><th>撮影内容</th><td><strong>${escapeHtml(p.subject)}</strong></td></tr>
                      <tr><th>電子黒板メモ</th><td>${escapeHtml(p.boardMemo).replace(/\n/g, "<br>")}</td></tr>
                      <tr><th>撮影者 / 状態</th><td>${escapeHtml(p.photographer)} / ${(STATUS_META[p.status] && STATUS_META[p.status].label) || p.status}</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            `,
                )
                .join("")
        }
      </div>
    `

    document.getElementById("btn-print-a4").addEventListener("click", () => {
      window.print()
    })
    document.getElementById("p-title").addEventListener("input", (e) => {
      state.printSettings.title = e.target.value
      persistState()
      renderPrintTab()
    })
    document.getElementById("p-contractor").addEventListener("input", (e) => {
      state.printSettings.contractor = e.target.value
      persistState()
      renderPrintTab()
    })
    document.getElementById("p-scope").addEventListener("change", (e) => {
      state.printSettings.onlyApprovedOrSelected = e.target.value
      persistState()
      renderPrintTab()
    })
    document.getElementById("p-trade").addEventListener("change", (e) => {
      state.printSettings.tradeFilter = e.target.value
      persistState()
      renderPrintTab()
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
            工事写真台帳の全件を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            写真台帳・印刷設定をまとめてJSON形式で保存・復元できます。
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
            日本の建設現場サンプル写真6件を復元するか、台帳を0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "写真ID",
        "工事名",
        "工種",
        "撮影日",
        "天候",
        "測点・場所",
        "撮影内容",
        "電子小黒板メモ",
        "撮影者",
        "ステータス",
        "A4台帳掲載",
        "ファイル名",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.photos.map((p) => [
        p.id,
        p.projectName,
        p.trade,
        p.shootDate,
        p.weather,
        p.location,
        p.subject,
        p.boardMemo,
        p.photographer,
        (STATUS_META[p.status] && STATUS_META[p.status].label) || p.status,
        p.includeInPrint ? "掲載" : "除外",
        p.fileName,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`photoruction-daitai-ledger-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `photoruction-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.photos)) {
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
      if (!window.confirm("現在の写真台帳をサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全写真データを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.photos = []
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
    if (tabName === "ledger") renderLedgerTab()
    if (tabName === "register") renderRegisterTab()
    if (tabName === "print") renderPrintTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderLedgerTab()
    renderRegisterTab()
    renderPrintTab()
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
