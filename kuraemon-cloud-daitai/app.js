;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_kuraemon_cloud_daitai_v1"
  const FS_DB_NAME = "kuraemon-cloud-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "kuraemon-cloud-daitai-data.json"

  const WORK_TYPES = [
    "土工・舗装",
    "基礎・配筋",
    "外壁・塗装",
    "屋上防水",
    "給排水・電気",
    "内装仕上げ",
  ]

  const PHASE_META = {
    before: { label: "施工前", badgeClass: "badge-before" },
    during: { label: "施工中", badgeClass: "badge-during" },
    after: { label: "施工後", badgeClass: "badge-after" },
  }

  const QUALITY_META = {
    pass: { label: "合格", badgeClass: "badge-pass" },
    pending: { label: "確認中", badgeClass: "badge-pending" },
    fail: { label: "是正要", badgeClass: "badge-fail" },
  }

  function createSampleAlbums() {
    return [
      {
        id: "KR-101",
        projectName: "一宮市 県道舗装補修工事（第2工区）",
        workType: "土工・舗装",
        phase: "after",
        shootDate: "2026-11-10",
        location: "No.4+10.0m 車道外側線付近",
        title: "表層アスファルト舗設・転圧完了",
        beforeComment: "既設舗装のひび割れ・わだち掘れ最大24mmを確認。切削範囲を白線マーキング済。",
        afterComment: "密粒度アスファルト(13) t=50mm 敷均し・転圧完了。平坦性・端部すりつけ良好。",
        photographer: "土木部・山本浩二",
        qualityItem: "表層厚・舗設温度検査",
        designSpec: "厚さ50mm以上 / 温度140℃以上",
        actualValue: "実測52mm / 温度154℃",
        qualityStatus: "pass",
        qualityMemo: "コア抜き位置マーキング済。規格値内。",
      },
      {
        id: "KR-102",
        projectName: "一宮市 県道舗装補修工事（第2工区）",
        workType: "土工・舗装",
        phase: "during",
        shootDate: "2026-11-11",
        location: "No.5+00.0m 路盤工エリア",
        title: "再生砕石RC-40 敷均し・締固め状況",
        beforeComment: "路床不陸整正およびプルーフローリング完了、異常なたわみなし。",
        afterComment: "RC-40 t=150mm転圧中。砂置換法による現場密度試験を実施予定。",
        photographer: "土木部・山本浩二",
        qualityItem: "路盤締固め度・厚さ確認",
        designSpec: "厚さ150mm / 締固め度93%以上",
        actualValue: "実測152mm / 試験待ち",
        qualityStatus: "pending",
        qualityMemo: "試験結果票の添付待ち。",
      },
      {
        id: "KR-103",
        projectName: "名古屋市千種区 集合住宅大規模修繕工事",
        workType: "外壁・塗装",
        phase: "after",
        shootDate: "2026-11-14",
        location: "南面 3階〜4階 バルコニー外壁",
        title: "下地補修・微弾性フィラー＋シリコン2回塗り",
        beforeComment:
          "クラック幅0.4mmが3箇所、チョーキング現象あり。高圧洗浄後にUカットシーリング施工。",
        afterComment: "上塗り2回完了。塗り継ぎムラ・ダレなし、サッシ廻り養生撤去・清掃完了。",
        photographer: "修繕課・小林真由美",
        qualityItem: "塗膜外観・ピンホール・塗布量確認",
        designSpec: "規定塗布量 0.14kg/㎡×2回",
        actualValue: "出荷缶数照合済・外観良好",
        qualityStatus: "pass",
        qualityMemo: "管理組合立会い検査にて承認取得。",
      },
      {
        id: "KR-104",
        projectName: "名古屋市千種区 集合住宅大規模修繕工事",
        workType: "屋上防水",
        phase: "during",
        shootDate: "2026-11-17",
        location: "屋上 塔屋北側 ドレン廻り",
        title: "改修用ドレン設置・シート防水立上り端部押え",
        beforeComment: "既設ドレン廻りのシーリング劣化および軽微な水溜まりを確認。",
        afterComment: "改修用鉛ドレン取付完了。端末アルミ押え金物部のシーリング増し打ちを実施要。",
        photographer: "修繕課・小林真由美",
        qualityItem: "立上り端末防水・水張り確認",
        designSpec: "立上り高さ150mm以上・漏水なし",
        actualValue: "立上り160mm / 端末シール不足箇所あり",
        qualityStatus: "fail",
        qualityMemo: "北東角30cmのシーリング再施工後に再撮影予定。",
      },
      {
        id: "KR-105",
        projectName: "春日井市 食品工場クリーンルーム増設工事",
        workType: "給排水・電気",
        phase: "after",
        shootDate: "2026-11-21",
        location: "1階 充填室 天井内ダクト",
        title: "HEPAフィルタ給気ダクト気密・保温施工",
        beforeComment: "既設鉄骨梁との干渉を3D図面で調整、吊りボルトピッチ1,500mmで先行設置。",
        afterComment: "亜鉛鉄板ダクト接合部シールおよびグラスウール25mm巻付け完了。",
        photographer: "設備課・渡邊直樹",
        qualityItem: "風量バランス・漏気チェック",
        designSpec: "室圧+15Pa以上 / 漏気ゼロ",
        actualValue: "実測+18Pa / 漏気なし",
        qualityStatus: "pass",
        qualityMemo: "工場品質保証部の立会い確認済。",
      },
      {
        id: "KR-106",
        projectName: "春日井市 食品工場クリーンルーム増設工事",
        workType: "内装仕上げ",
        phase: "before",
        shootDate: "2026-11-24",
        location: "1階 包装エリア 塗床施工前",
        title: "コンクリート床下地ケレン・含水率測定",
        beforeComment: "既設床面の油分除去・ダイヤモンド研削完了。含水率測定を実施。",
        afterComment: "エポキシ樹脂塗床 t=3mm 施工予定（含水率基準クリア後にプライマー塗布）。",
        photographer: "建築課・加藤翔太",
        qualityItem: "下地含水率・不陸測定",
        designSpec: "含水率8%以下 / 不陸3mm以内",
        actualValue: "実測6.4% / 不陸2mm",
        qualityStatus: "pass",
        qualityMemo: "翌朝プライマー塗布工程へ進行OK。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "albums",
      entries: createSampleAlbums(),
      filters: {
        project: "all",
        workType: "all",
        phase: "all",
        query: "",
      },
      qualityFilter: "all",
      formDraft: {
        id: "",
        projectName: "一宮市 県道舗装補修工事（第2工区）",
        workType: "土工・舗装",
        phase: "after",
        shootDate: new Date().toISOString().slice(0, 10),
        location: "",
        title: "",
        beforeComment: "",
        afterComment: "",
        photographer: "土木部・山本浩二",
        qualityItem: "",
        designSpec: "",
        actualValue: "",
        qualityStatus: "pending",
        qualityMemo: "",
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
        entries: Array.isArray(parsed.entries) ? parsed.entries : base.entries,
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
          if (parsed && Array.isArray(parsed.entries)) {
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

  function getUniqueProjects() {
    const map = new Map()
    for (const e of state.entries) {
      if (!map.has(e.projectName)) {
        map.set(e.projectName, { total: 0, after: 0, fail: 0 })
      }
      const stat = map.get(e.projectName)
      stat.total += 1
      if (e.phase === "after") stat.after += 1
      if (e.qualityStatus === "fail") stat.fail += 1
    }
    return Array.from(map.entries()).map(([name, stat]) => ({ name, ...stat }))
  }

  function resetDraftForNew() {
    state.formDraft = {
      id: "",
      projectName: state.entries[0] ? state.entries[0].projectName : "新規工事アルバム",
      workType: "土工・舗装",
      phase: "after",
      shootDate: new Date().toISOString().slice(0, 10),
      location: "",
      title: "",
      beforeComment: "",
      afterComment: "",
      photographer: "現場担当",
      qualityItem: "",
      designSpec: "",
      actualValue: "",
      qualityStatus: "pending",
      qualityMemo: "",
    }
  }

  // Tab 1: Project Photo Albums
  function renderAlbumsTab() {
    const panel = document.getElementById("tab-albums")
    const projects = getUniqueProjects()
    const f = state.filters
    const q = (f.query || "").trim().toLowerCase()

    const filtered = state.entries.filter((e) => {
      if (f.project !== "all" && e.projectName !== f.project) return false
      if (f.workType !== "all" && e.workType !== f.workType) return false
      if (f.phase !== "all" && e.phase !== f.phase) return false
      if (q) {
        const hay =
          `${e.id} ${e.projectName} ${e.workType} ${e.location} ${e.title} ${e.beforeComment} ${e.afterComment} ${e.photographer}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const afterCount = state.entries.filter((e) => e.phase === "after").length
    const failCount = state.entries.filter((e) => e.qualityStatus === "fail").length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">工事アルバム数</div>
          <div class="kpi-value primary">${projects.length}現場</div>
          <div class="kpi-sub">登録写真記録 ${state.entries.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">施工後（完了）記録</div>
          <div class="kpi-value primary">${afterCount}件</div>
          <div class="kpi-sub">施工前後比較可能</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">出来形・品質 合格</div>
          <div class="kpi-value accent">${state.entries.filter((e) => e.qualityStatus === "pass").length}件</div>
          <div class="kpi-sub">基準値クリア</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">是正対応待ち</div>
          <div class="kpi-value ${failCount > 0 ? "danger" : ""}">${failCount}件</div>
          <div class="kpi-sub">再施工・再撮影対象</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">工事別写真アルバム一覧</h2>
            <p class="card-subtitle">工事フォルダをクリックすると、該当現場の工種仕分け・施工前後コメント一覧へ絞り込めます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-entry">＋ 写真記録を追加</button>
        </div>

        <div class="album-summary-grid">
          <div class="album-folder ${f.project === "all" ? "active" : ""}" data-project="all">
            <div class="album-folder-name">📁 すべての工事アルバム</div>
            <div class="album-folder-meta">
              <span>全 ${state.entries.length}件</span>
              <span>施工後 ${afterCount}件</span>
            </div>
          </div>
          ${projects
            .map(
              (pr) => `
            <div class="album-folder ${f.project === pr.name ? "active" : ""}" data-project="${escapeHtml(pr.name)}">
              <div class="album-folder-name">📂 ${escapeHtml(pr.name)}</div>
              <div class="album-folder-meta">
                <span>登録 ${pr.total}件（完了 ${pr.after}）</span>
                <span>${pr.fail > 0 ? `⚠️ 是正要 ${pr.fail}件` : "品質良好"}</span>
              </div>
            </div>
          `,
            )
            .join("")}
        </div>

        <div class="filter-bar">
          <input type="text" id="a-query" class="form-input" placeholder="工種・測点・施工前後コメントで検索..." value="${escapeHtml(f.query)}" />
          <select id="a-worktype" class="form-select">
            <option value="all">工種：すべて</option>
            ${WORK_TYPES.map((w) => `<option value="${escapeHtml(w)}" ${f.workType === w ? "selected" : ""}>${escapeHtml(w)}</option>`).join("")}
          </select>
          <select id="a-phase" class="form-select">
            <option value="all">施工段階：すべて</option>
            <option value="before" ${f.phase === "before" ? "selected" : ""}>施工前</option>
            <option value="during" ${f.phase === "during" ? "selected" : ""}>施工中</option>
            <option value="after" ${f.phase === "after" ? "selected" : ""}>施工後</option>
          </select>
          <button type="button" class="btn btn-sm" id="btn-clear-album-filter">条件クリア</button>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する写真アルバム記録がありません</h3><p>条件をクリアするか、新しい写真記録を追加してください。</p></div>`
            : `
          <div class="item-list">
            ${filtered
              .map((item) => {
                const ph = PHASE_META[item.phase] || PHASE_META.during
                const qm = QUALITY_META[item.qualityStatus] || QUALITY_META.pending
                return `
                  <article class="item-card">
                    <div class="item-top">
                      <div>
                        <div class="btn-row" style="margin-bottom:6px;align-items:center;">
                          <span class="badge ${ph.badgeClass}">${ph.label}</span>
                          <span class="badge badge-before">${escapeHtml(item.workType)}</span>
                          <span class="badge ${qm.badgeClass}">品質：${qm.label}</span>
                          <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(item.id)}</span>
                        </div>
                        <h3 class="item-title">${escapeHtml(item.title)}</h3>
                      </div>
                      <span style="font-size:0.8rem;color:var(--text-muted);white-space:nowrap;">📅 ${escapeHtml(item.shootDate)}</span>
                    </div>

                    <div class="item-meta">
                      <span>工事：<strong>${escapeHtml(item.projectName)}</strong></span>
                      <span>場所・測点：<strong>${escapeHtml(item.location)}</strong></span>
                      <span>担当：<strong>${escapeHtml(item.photographer)}</strong></span>
                    </div>

                    <div class="compare-comment-box">
                      <div class="comment-pane">
                        <div class="comment-pane-label">施工前コメント</div>
                        <div>${escapeHtml(item.beforeComment || "未記入")}</div>
                      </div>
                      <div class="comment-pane">
                        <div class="comment-pane-label">施工中・施工後コメント</div>
                        <div>${escapeHtml(item.afterComment || "未記入")}</div>
                      </div>
                    </div>

                    <div class="item-actions">
                      <button type="button" class="btn btn-sm" data-action="cycle-phase" data-id="${escapeHtml(item.id)}">段階切替</button>
                      <button type="button" class="btn btn-sm btn-accent" data-action="edit" data-id="${escapeHtml(item.id)}">仕分け・編集</button>
                      <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${escapeHtml(item.id)}">削除</button>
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

    document.getElementById("btn-new-entry").addEventListener("click", () => {
      resetDraftForNew()
      switchTab("sort")
    })

    panel.querySelectorAll(".album-folder").forEach((el) => {
      el.addEventListener("click", () => {
        state.filters.project = el.getAttribute("data-project")
        persistState()
        renderAlbumsTab()
      })
    })

    document.getElementById("a-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      persistState()
      renderAlbumsTab()
    })
    document.getElementById("a-worktype").addEventListener("change", (e) => {
      state.filters.workType = e.target.value
      persistState()
      renderAlbumsTab()
    })
    document.getElementById("a-phase").addEventListener("change", (e) => {
      state.filters.phase = e.target.value
      persistState()
      renderAlbumsTab()
    })
    document.getElementById("btn-clear-album-filter").addEventListener("click", () => {
      state.filters = { project: "all", workType: "all", phase: "all", query: "" }
      persistState()
      renderAlbumsTab()
    })

    panel.querySelectorAll("button[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-action")
        const id = btn.getAttribute("data-id")
        const target = state.entries.find((e) => e.id === id)
        if (!target) return

        if (action === "cycle-phase") {
          const order = ["before", "during", "after"]
          const next = order[(order.indexOf(target.phase) + 1) % order.length]
          state.entries = state.entries.map((e) => (e.id === id ? { ...e, phase: next } : e))
          persistState()
          renderAlbumsTab()
          showToast(`「${target.title}」を${PHASE_META[next].label}へ更新しました`)
        } else if (action === "edit") {
          state.formDraft = { ...target }
          persistState()
          switchTab("sort")
        } else if (action === "delete") {
          if (!window.confirm(`記録「${target.id}：${target.title}」を削除しますか？`)) return
          state.entries = state.entries.filter((e) => e.id !== id)
          persistState()
          renderAlbumsTab()
          showToast("アルバム記録を削除しました")
        }
      })
    })
  }

  // Tab 2: Work Type Sorting & Before/After Comments
  function renderSortTab() {
    const panel = document.getElementById("tab-sort")
    const d = state.formDraft
    const isEditing = Boolean(d.id)

    const tradeCounts = WORK_TYPES.map((w) => ({
      name: w,
      count: state.entries.filter((e) => e.workType === w).length,
    }))

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${isEditing ? `工種仕分け・施工前後コメント編集（${escapeHtml(d.id)}）` : "工種仕分け＆施工前後コメント登録"}</h2>
              <p class="card-subtitle">工事名・工種・施工段階を仕分けし、施工前後の比較コメントと出来形測定値を一括登録できます。</p>
            </div>
            ${isEditing ? `<button type="button" class="btn btn-sm" id="btn-cancel-sort-edit">新規登録へ戻す</button>` : ""}
          </div>

          <form id="album-form">
            <div class="form-group">
              <label class="form-label" for="s-project">工事名 *</label>
              <input type="text" id="s-project" class="form-input" required value="${escapeHtml(d.projectName)}" />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-worktype">工種分類 *</label>
                <select id="s-worktype" class="form-select">
                  ${WORK_TYPES.map((w) => `<option value="${escapeHtml(w)}" ${d.workType === w ? "selected" : ""}>${escapeHtml(w)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="s-phase">施工段階 *</label>
                <select id="s-phase" class="form-select">
                  <option value="before" ${d.phase === "before" ? "selected" : ""}>施工前</option>
                  <option value="during" ${d.phase === "during" ? "selected" : ""}>施工中</option>
                  <option value="after" ${d.phase === "after" ? "selected" : ""}>施工後</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-date">撮影日 *</label>
                <input type="date" id="s-date" class="form-input" required value="${escapeHtml(d.shootDate)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="s-location">場所・測点 *</label>
                <input type="text" id="s-location" class="form-input" required placeholder="例：No.4+10.0m / 南面3階" value="${escapeHtml(d.location)}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="s-title">写真タイトル（工種内容） *</label>
              <input type="text" id="s-title" class="form-input" required placeholder="例：外壁シリコン塗装 2回塗り完了" value="${escapeHtml(d.title)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="s-before">施工前コメント</label>
              <textarea id="s-before" class="form-textarea" placeholder="例：既設部の劣化状況・下地処理前の状態">${escapeHtml(d.beforeComment)}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="s-after">施工中・施工後コメント</label>
              <textarea id="s-after" class="form-textarea" placeholder="例：仕上がり状況・立会い確認・残課題">${escapeHtml(d.afterComment)}</textarea>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-qitem">出来形・品質チェック項目</label>
                <input type="text" id="s-qitem" class="form-input" placeholder="例：表層厚・塗膜外観・含水率" value="${escapeHtml(d.qualityItem)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="s-qstatus">品質判定</label>
                <select id="s-qstatus" class="form-select">
                  <option value="pass" ${d.qualityStatus === "pass" ? "selected" : ""}>合格</option>
                  <option value="pending" ${d.qualityStatus === "pending" ? "selected" : ""}>確認中</option>
                  <option value="fail" ${d.qualityStatus === "fail" ? "selected" : ""}>是正要</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-design">設計値・基準値</label>
                <input type="text" id="s-design" class="form-input" placeholder="例：厚さ50mm以上" value="${escapeHtml(d.designSpec)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="s-actual">実測値・結果</label>
                <input type="text" id="s-actual" class="form-input" placeholder="例：実測52mm" value="${escapeHtml(d.actualValue)}" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-photographer">担当者</label>
                <input type="text" id="s-photographer" class="form-input" value="${escapeHtml(d.photographer)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="s-qmemo">品質・是正メモ</label>
                <input type="text" id="s-qmemo" class="form-input" value="${escapeHtml(d.qualityMemo)}" />
              </div>
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">${isEditing ? "変更を保存する" : "アルバムへ登録する"}</button>
              <button type="button" class="btn" id="btn-reset-sort-form">入力クリア</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">工種別 仕分け件数サマリー</h2>
              <p class="card-subtitle">工種ごとの写真登録バランスを確認し、撮り漏れを防ぎます。</p>
            </div>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>工種分類</th>
                  <th>登録件数</th>
                  <th>施工後（完了）</th>
                </tr>
              </thead>
              <tbody>
                ${tradeCounts
                  .map(
                    (tc) => `
                  <tr>
                    <td><strong>${escapeHtml(tc.name)}</strong></td>
                    <td>${tc.count}件</td>
                    <td>${state.entries.filter((e) => e.workType === tc.name && e.phase === "after").length}件</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `

    const cancelBtn = document.getElementById("btn-cancel-sort-edit")
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        resetDraftForNew()
        renderSortTab()
      })
    }

    document.getElementById("btn-reset-sort-form").addEventListener("click", () => {
      resetDraftForNew()
      renderSortTab()
    })

    document.getElementById("album-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id:
          state.formDraft.id ||
          `KR-${String(state.entries.length + 101)}-${Date.now().toString().slice(-2)}`,
        projectName: document.getElementById("s-project").value.trim(),
        workType: document.getElementById("s-worktype").value,
        phase: document.getElementById("s-phase").value,
        shootDate: document.getElementById("s-date").value,
        location: document.getElementById("s-location").value.trim(),
        title: document.getElementById("s-title").value.trim(),
        beforeComment: document.getElementById("s-before").value.trim(),
        afterComment: document.getElementById("s-after").value.trim(),
        qualityItem: document.getElementById("s-qitem").value.trim() || "一般外観確認",
        qualityStatus: document.getElementById("s-qstatus").value,
        designSpec: document.getElementById("s-design").value.trim() || "-",
        actualValue: document.getElementById("s-actual").value.trim() || "-",
        photographer: document.getElementById("s-photographer").value.trim() || "現場担当",
        qualityMemo: document.getElementById("s-qmemo").value.trim(),
      }
      if (!payload.projectName || !payload.location || !payload.title) {
        showToast("必須項目を入力してください。")
        return
      }
      if (state.formDraft.id) {
        state.entries = state.entries.map((item) =>
          item.id === state.formDraft.id ? payload : item,
        )
        showToast(`記録「${payload.id}」を更新しました`)
      } else {
        state.entries.unshift(payload)
        showToast(`記録「${payload.title}」を追加しました`)
      }
      resetDraftForNew()
      persistState()
      switchTab("albums")
    })
  }

  // Tab 3: Quality & As-built Check List
  function renderQualityTab() {
    const panel = document.getElementById("tab-quality")
    const qf = state.qualityFilter
    const list = state.entries.filter((e) => (qf === "all" ? true : e.qualityStatus === qf))

    const passCount = state.entries.filter((e) => e.qualityStatus === "pass").length
    const pendingCount = state.entries.filter((e) => e.qualityStatus === "pending").length
    const failCount = state.entries.filter((e) => e.qualityStatus === "fail").length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">チェック総数</div>
          <div class="kpi-value">${state.entries.length}件</div>
          <div class="kpi-sub">出来形・品質項目</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">合格</div>
          <div class="kpi-value primary">${passCount}件</div>
          <div class="kpi-sub">合格率 ${state.entries.length ? Math.round((passCount / state.entries.length) * 100) : 0}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">確認中</div>
          <div class="kpi-value">${pendingCount}件</div>
          <div class="kpi-sub">試験結果・立会い待ち</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">是正要</div>
          <div class="kpi-value ${failCount > 0 ? "danger" : ""}">${failCount}件</div>
          <div class="kpi-sub">優先対応項目</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">出来形・品質チェック一覧</h2>
            <p class="card-subtitle">設計値と実測値を並べて合否管理できます。行内のボタンから判定を即時更新できます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm ${qf === "all" ? "btn-primary" : ""}" data-qf="all">すべて</button>
            <button type="button" class="btn btn-sm ${qf === "fail" ? "btn-danger" : ""}" data-qf="fail">是正要 (${failCount})</button>
            <button type="button" class="btn btn-sm ${qf === "pending" ? "btn-warning" : ""}" data-qf="pending">確認中 (${pendingCount})</button>
            <button type="button" class="btn btn-sm ${qf === "pass" ? "btn-primary" : ""}" data-qf="pass">合格 (${passCount})</button>
          </div>
        </div>

        ${
          list.length === 0
            ? `<div class="empty-state"><h3>該当する出来形・品質チェック項目がありません</h3><p>フィルタを切り替えるか、工種仕分けタブから項目を追加してください。</p></div>`
            : `
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID / 工種</th>
                  <th>工事・チェック項目</th>
                  <th>設計値・基準</th>
                  <th>実測値・結果</th>
                  <th>判定</th>
                  <th>メモ・操作</th>
                </tr>
              </thead>
              <tbody>
                ${list
                  .map((item) => {
                    const qm = QUALITY_META[item.qualityStatus] || QUALITY_META.pending
                    return `
                      <tr>
                        <td>
                          <strong>${escapeHtml(item.id)}</strong><br />
                          <span class="badge badge-before">${escapeHtml(item.workType)}</span>
                        </td>
                        <td>
                          <strong>${escapeHtml(item.qualityItem)}</strong><br />
                          <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(item.projectName)} / ${escapeHtml(item.location)}</span>
                        </td>
                        <td>${escapeHtml(item.designSpec)}</td>
                        <td><strong>${escapeHtml(item.actualValue)}</strong></td>
                        <td><span class="badge ${qm.badgeClass}">${qm.label}</span></td>
                        <td>
                          <div style="font-size:0.79rem;margin-bottom:6px;">${escapeHtml(item.qualityMemo || "-")}</div>
                          <div class="btn-row">
                            <button type="button" class="btn btn-sm" data-q-action="cycle" data-id="${escapeHtml(item.id)}">判定切替</button>
                            <button type="button" class="btn btn-sm btn-accent" data-q-action="edit" data-id="${escapeHtml(item.id)}">編集</button>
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

    panel.querySelectorAll("button[data-qf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.qualityFilter = btn.getAttribute("data-qf")
        persistState()
        renderQualityTab()
      })
    })

    panel.querySelectorAll("button[data-q-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-q-action")
        const id = btn.getAttribute("data-id")
        const target = state.entries.find((e) => e.id === id)
        if (!target) return
        if (action === "cycle") {
          const order = ["pending", "pass", "fail"]
          const next = order[(order.indexOf(target.qualityStatus) + 1) % order.length]
          state.entries = state.entries.map((e) =>
            e.id === id ? { ...e, qualityStatus: next } : e,
          )
          persistState()
          renderQualityTab()
          showToast(`「${target.qualityItem}」の判定を${QUALITY_META[next].label}へ変更しました`)
        } else if (action === "edit") {
          state.formDraft = { ...target }
          persistState()
          switchTab("sort")
        }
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
            工事写真アルバムと出来形品質チェックの全件をUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            全工事アルバム・出来形チェックデータをJSON形式で保存・復元できます。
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
            日本の建設現場サンプルデータ6件を復元するか、全記録を0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "工事名",
        "工種",
        "施工段階",
        "撮影日",
        "場所・測点",
        "タイトル",
        "施工前コメント",
        "施工中・施工後コメント",
        "担当者",
        "品質チェック項目",
        "設計値",
        "実測値",
        "品質判定",
        "品質メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.entries.map((e) => [
        e.id,
        e.projectName,
        e.workType,
        (PHASE_META[e.phase] && PHASE_META[e.phase].label) || e.phase,
        e.shootDate,
        e.location,
        e.title,
        e.beforeComment,
        e.afterComment,
        e.photographer,
        e.qualityItem,
        e.designSpec,
        e.actualValue,
        (QUALITY_META[e.qualityStatus] && QUALITY_META[e.qualityStatus].label) || e.qualityStatus,
        e.qualityMemo,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`kuraemon-cloud-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `kuraemon-cloud-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.entries)) {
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
      if (!window.confirm("現在のアルバム記録をサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全アルバム・品質チェック記録を0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.entries = []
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
    if (tabName === "albums") renderAlbumsTab()
    if (tabName === "sort") renderSortTab()
    if (tabName === "quality") renderQualityTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderAlbumsTab()
    renderSortTab()
    renderQualityTab()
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
