;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_liny_daitai_v1"
  const FS_DB_NAME = "liny-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "liny-daitai-data.json"

  const STATUS_META = {
    active: { label: "有効友だち", badgeClass: "badge-active" },
    vip: { label: "VIP・成約済", badgeClass: "badge-vip" },
    blocked: { label: "ブロック中", badgeClass: "badge-blocked" },
  }

  const SOURCE_OPTIONS = [
    "LP広告（Meta）",
    "店頭QRコード",
    "Web検索・SEO記事",
    "紹介キャンペーン",
    "ウェビナー登録",
  ]

  function createSampleFriends() {
    return [
      {
        id: "ln-1",
        name: "佐藤 健太",
        company: "株式会社アーク建設",
        source: "ウェビナー登録",
        tags: ["BtoB見込", "資料請求済", "名古屋"],
        status: "vip",
        score: 92,
        converted: true,
        lastActive: "2026-12-05",
        notes: "住宅リフォーム業務効率化ウェビナー経由。個別相談完了、来月導入予定。",
      },
      {
        id: "ln-2",
        name: "鈴木 美咲",
        company: "美容室ルミエール",
        source: "店頭QRコード",
        tags: ["来店客", "リピーター", "クーポン利用"],
        status: "active",
        score: 84,
        converted: true,
        lastActive: "2026-12-06",
        notes: "カラー会員。2ヶ月ごとのリマインド配信から毎回予約あり。",
      },
      {
        id: "ln-3",
        name: "高橋 誠",
        company: "医療法人さくら歯科",
        source: "Web検索・SEO記事",
        tags: ["BtoB見込", "資料請求済"],
        status: "active",
        score: 76,
        converted: false,
        lastActive: "2026-12-04",
        notes: "問診・予約リマインドの事例集をダウンロード済。次回シナリオ3通目待機。",
      },
      {
        id: "ln-4",
        name: "田中 優子",
        company: "オンライン英語塾ネクスト",
        source: "LP広告（Meta）",
        tags: ["体験申込", "教育業界", "東京"],
        status: "active",
        score: 68,
        converted: false,
        lastActive: "2026-12-03",
        notes: "無料カウンセリング予約済み。前日リマインド対象。",
      },
      {
        id: "ln-5",
        name: "伊藤 大輔",
        company: "株式会社丸の内不動産",
        source: "紹介キャンペーン",
        tags: ["VIP紹介", "BtoB見込", "東京"],
        status: "vip",
        score: 95,
        converted: true,
        lastActive: "2026-12-06",
        notes: "既存顧客からの紹介。内見予約自動化シナリオを契約済。",
      },
      {
        id: "ln-6",
        name: "渡辺 彩",
        company: "ナチュラルカフェ花音",
        source: "LP広告（Meta）",
        tags: ["飲食店", "クーポン利用"],
        status: "blocked",
        score: 22,
        converted: false,
        lastActive: "2026-11-18",
        notes: "初回クーポン取得後にブロック。配信頻度の見直し対象。",
      },
    ]
  }

  function createSampleScenarios() {
    return [
      {
        id: "sc-1",
        title: "資料請求後・3日間フォローシナリオ",
        targetTag: "資料請求済",
        targetSource: "all",
        timing: "登録1日後 18:00",
        body: "{{name}}様\n先日は資料をダウンロードいただきありがとうございます！\n導入企業様の成功事例3選をまとめましたのでご覧ください。",
        sentCount: 2,
        status: "稼働中",
        updatedAt: "2026-12-05",
      },
      {
        id: "sc-2",
        title: "来店60日後・次回予約リマインド配信",
        targetTag: "来店客",
        targetSource: "店頭QRコード",
        timing: "来店60日後 10:00",
        body: "{{name}}様、いつもご利用ありがとうございます。\nそろそろメンテナンスの時期ですね。LINE限定500円OFF枠をご用意しております。",
        sentCount: 1,
        status: "稼働中",
        updatedAt: "2026-12-04",
      },
      {
        id: "sc-3",
        title: "VIP顧客向け・年末感謝キャンペーン案内",
        targetTag: "VIP紹介",
        targetSource: "all",
        timing: "即時セグメント配信",
        body: "{{name}}様\n日頃のご愛顧に感謝を込めて、優先相談枠のご案内です。",
        sentCount: 1,
        status: "下書き",
        updatedAt: "2026-12-06",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "friends",
      friends: createSampleFriends(),
      scenarios: createSampleScenarios(),
      filters: {
        query: "",
        source: "all",
        status: "all",
        tag: "all",
      },
      draftBroadcast: {
        title: "BtoB見込向け・事例ウェビナー案内",
        targetTag: "BtoB見込",
        targetSource: "all",
        timing: "明日 10:00 予約配信",
        body: "{{name}}様\nいつもご覧いただきありがとうございます。\n今週開催の「LINE配信コスト半減ウェビナー」の残席がわずかとなりました。ぜひご参加ください！",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingFriendId = null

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
        draftBroadcast: { ...base.draftBroadcast, ...(parsed.draftBroadcast || {}) },
        friends: Array.isArray(parsed.friends) ? parsed.friends : base.friends,
        scenarios: Array.isArray(parsed.scenarios) ? parsed.scenarios : base.scenarios,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for FileSystemDirectoryHandle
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
          if (parsed && Array.isArray(parsed.friends)) {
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

  function getAllTags() {
    const set = new Set()
    state.friends.forEach((f) => {
      ;(f.tags || []).forEach((t) => {
        if (t) set.add(t)
      })
    })
    return Array.from(set)
  }

  function getMatchingRecipients(targetTag, targetSource) {
    return state.friends.filter((f) => {
      if (f.status === "blocked") return false
      if (targetTag && targetTag !== "all" && !(f.tags || []).includes(targetTag)) return false
      if (targetSource && targetSource !== "all" && f.source !== targetSource) return false
      return true
    })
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

  // Tab 1: Friends & Tag Search
  function renderFriendsTab() {
    const panel = document.getElementById("tab-friends")
    const allTags = getAllTags()
    const total = state.friends.length
    const activeCount = state.friends.filter((f) => f.status !== "blocked").length
    const vipCount = state.friends.filter((f) => f.status === "vip").length
    const cvCount = state.friends.filter((f) => f.converted).length

    const q = state.filters.query.trim().toLowerCase()
    const filtered = state.friends.filter((f) => {
      if (state.filters.source !== "all" && f.source !== state.filters.source) return false
      if (state.filters.status !== "all" && f.status !== state.filters.status) return false
      if (state.filters.tag !== "all" && !(f.tags || []).includes(state.filters.tag)) return false
      if (q) {
        const hay =
          `${f.name} ${f.company} ${f.source} ${(f.tags || []).join(" ")} ${f.notes}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録友だち総数</div>
          <div class="kpi-value primary">${total}名</div>
          <div class="kpi-sub">有効 ${activeCount}名 / ブロック ${total - activeCount}名</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">VIP・成約友だち</div>
          <div class="kpi-value accent">${vipCount}名</div>
          <div class="kpi-sub">成約・来店実績 ${cvCount}名</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">登録タグ種類</div>
          <div class="kpi-value">${allTags.length}種</div>
          <div class="kpi-sub">セグメント配信に連動</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">稼働シナリオ数</div>
          <div class="kpi-value">${state.scenarios.length}本</div>
          <div class="kpi-sub">ステップ・セグメント合計</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">友だち一覧＆タグ検索</h2>
            <p class="card-subtitle">タグ・流入経路・フリーワードで絞り込み、顧客属性と反応スコアを管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-friend">＋ 新規友だち登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="filter-query" class="form-input" placeholder="氏名・会社名・タグ・メモで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="filter-source" class="form-select">
            <option value="all">すべての流入経路</option>
            ${SOURCE_OPTIONS.map((s) => `<option value="${escapeHtml(s)}" ${state.filters.source === s ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}
          </select>
          <select id="filter-status" class="form-select">
            <option value="all">すべてのステータス</option>
            <option value="active" ${state.filters.status === "active" ? "selected" : ""}>有効友だち</option>
            <option value="vip" ${state.filters.status === "vip" ? "selected" : ""}>VIP・成約済</option>
            <option value="blocked" ${state.filters.status === "blocked" ? "selected" : ""}>ブロック中</option>
          </select>
        </div>

        <div class="tag-cloud" id="tag-cloud">
          <button type="button" class="tag-chip ${state.filters.tag === "all" ? "active" : ""}" data-tag="all">すべて</button>
          ${allTags
            .map(
              (t) =>
                `<button type="button" class="tag-chip ${state.filters.tag === t ? "active" : ""}" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`,
            )
            .join("")}
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する友だちがいません</h3><p>検索条件を変更するか、新規友だち登録から追加してください。</p></div>`
            : `<div class="item-list">
                ${filtered
                  .map((f) => {
                    const meta = STATUS_META[f.status] || STATUS_META.active
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h3 class="item-name">${escapeHtml(f.name)}</h3>
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                            ${f.converted ? `<span class="badge badge-vip">CV達成</span>` : ""}
                          </div>
                          <div class="item-actions">
                            <button type="button" class="btn btn-sm" data-edit-friend="${escapeHtml(f.id)}">編集</button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-friend="${escapeHtml(f.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>所属：<strong>${escapeHtml(f.company || "個人")}</strong></span>
                          <span>流入経路：<strong>${escapeHtml(f.source)}</strong></span>
                          <span>反応スコア：<strong>${Number(f.score) || 0}点</strong></span>
                          <span>最終反応：${escapeHtml(f.lastActive || "-")}</span>
                        </div>
                        <div class="btn-row">
                          ${(f.tags || []).map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`).join("")}
                        </div>
                        ${f.notes ? `<p class="item-notes">${escapeHtml(f.notes)}</p>` : ""}
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-friend").addEventListener("click", () => openFriendModal(null))
    document.getElementById("filter-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderFriendsTab()
    })
    document.getElementById("filter-source").addEventListener("change", (e) => {
      state.filters.source = e.target.value
      renderFriendsTab()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderFriendsTab()
    })
    document.getElementById("tag-cloud").addEventListener("click", (e) => {
      const btn = e.target.closest(".tag-chip")
      if (!btn) return
      state.filters.tag = btn.getAttribute("data-tag")
      renderFriendsTab()
    })
    panel.querySelectorAll("[data-edit-friend]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = state.friends.find((x) => x.id === btn.getAttribute("data-edit-friend"))
        if (target) openFriendModal(target)
      })
    })
    panel.querySelectorAll("[data-del-friend]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-friend")
        const target = state.friends.find((x) => x.id === id)
        if (!target) return
        if (!window.confirm(`「${target.name}」さんを友だち一覧から削除しますか？`)) return
        state.friends = state.friends.filter((x) => x.id !== id)
        persistState()
        renderFriendsTab()
        showToast("友だちを削除しました")
      })
    })
  }

  function openFriendModal(friend) {
    editingFriendId = friend ? friend.id : null
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${friend ? "友だち情報を編集" : "新規友だちを登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="friend-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-name">お名前 *</label>
              <input type="text" id="m-name" class="form-input" required value="${escapeHtml(friend ? friend.name : "")}" placeholder="例：山田 太郎" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-company">会社名・店舗名</label>
              <input type="text" id="m-company" class="form-input" value="${escapeHtml(friend ? friend.company : "")}" placeholder="例：株式会社サンプル" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-source">流入経路</label>
              <select id="m-source" class="form-select">
                ${SOURCE_OPTIONS.map((s) => `<option value="${escapeHtml(s)}" ${(friend ? friend.source : SOURCE_OPTIONS[0]) === s ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-status">ステータス</label>
              <select id="m-status" class="form-select">
                <option value="active" ${(friend ? friend.status : "active") === "active" ? "selected" : ""}>有効友だち</option>
                <option value="vip" ${friend && friend.status === "vip" ? "selected" : ""}>VIP・成約済</option>
                <option value="blocked" ${friend && friend.status === "blocked" ? "selected" : ""}>ブロック中</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-score">反応スコア（0〜100）</label>
              <input type="number" id="m-score" class="form-input" min="0" max="100" value="${friend ? Number(friend.score) : 70}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-converted">CV・成約実績</label>
              <select id="m-converted" class="form-select">
                <option value="false" ${!friend || !friend.converted ? "selected" : ""}>未成約</option>
                <option value="true" ${friend && friend.converted ? "selected" : ""}>CV達成済</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-tags">タグ（カンマ区切り）</label>
            <input type="text" id="m-tags" class="form-input" value="${escapeHtml(friend ? (friend.tags || []).join(", ") : "")}" placeholder="例：BtoB見込, 資料請求済, 名古屋" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-notes">対応メモ</label>
            <textarea id="m-notes" class="form-textarea">${escapeHtml(friend ? friend.notes : "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${friend ? "更新する" : "登録する"}</button>
          </div>
        </form>
      </div>
    `

    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
      editingFriendId = null
    }
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("friend-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("m-name").value.trim()
      if (!name) return
      const tags = document
        .getElementById("m-tags")
        .value.split(/[,、]/)
        .map((s) => s.trim())
        .filter(Boolean)
      const payload = {
        id: editingFriendId || `ln-${Date.now()}`,
        name,
        company: document.getElementById("m-company").value.trim(),
        source: document.getElementById("m-source").value,
        status: document.getElementById("m-status").value,
        score: Math.min(100, Math.max(0, Number(document.getElementById("m-score").value) || 0)),
        converted: document.getElementById("m-converted").value === "true",
        tags,
        lastActive: new Date().toISOString().slice(0, 10),
        notes: document.getElementById("m-notes").value.trim(),
      }
      if (editingFriendId) {
        state.friends = state.friends.map((x) => (x.id === editingFriendId ? payload : x))
        showToast("友だち情報を更新しました")
      } else {
        state.friends.unshift(payload)
        showToast("新しい友だちを登録しました")
      }
      persistState()
      closeModal()
      renderFriendsTab()
    })
  }

  // Tab 2: Segment Broadcast & Scenarios
  function renderBroadcastTab() {
    const panel = document.getElementById("tab-broadcast")
    const draft = state.draftBroadcast
    const allTags = getAllTags()
    const recipients = getMatchingRecipients(draft.targetTag, draft.targetSource)
    const sampleName = recipients.length > 0 ? recipients[0].name : "佐藤 健太"
    const previewBody = (draft.body || "").replace(/\{\{name\}\}/g, sampleName)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">セグメント配信・シナリオ作成</h2>
              <p class="card-subtitle">タグと流入経路で配信対象を絞り込み、シナリオとして保存できます。</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="b-title">配信・シナリオ名</label>
            <input type="text" id="b-title" class="form-input" value="${escapeHtml(draft.title)}" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="b-tag">対象タグ</label>
              <select id="b-tag" class="form-select">
                <option value="all" ${draft.targetTag === "all" ? "selected" : ""}>すべての有効友だち</option>
                ${allTags.map((t) => `<option value="${escapeHtml(t)}" ${draft.targetTag === t ? "selected" : ""}>#${escapeHtml(t)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="b-source">対象流入経路</label>
              <select id="b-source" class="form-select">
                <option value="all" ${draft.targetSource === "all" ? "selected" : ""}>指定なし</option>
                ${SOURCE_OPTIONS.map((s) => `<option value="${escapeHtml(s)}" ${draft.targetSource === s ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="b-timing">配信タイミング</label>
            <input type="text" id="b-timing" class="form-input" value="${escapeHtml(draft.timing)}" placeholder="例：登録1日後 18:00 / 即時配信" />
          </div>

          <div class="form-group">
            <label class="form-label" for="b-body">メッセージ本文（<code>{{name}}</code>で氏名差込）</label>
            <textarea id="b-body" class="form-textarea" rows="5">${escapeHtml(draft.body)}</textarea>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-save-scenario">シナリオ一覧へ保存</button>
            <button type="button" class="btn btn-accent" id="btn-sim-send">配信シミュレーション実行（${recipients.length}名）</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">配信対象プレビュー（ブロック除外）</h2>
              <p class="card-subtitle">現在の条件に一致する有効友だち：<strong>${recipients.length}名</strong></p>
            </div>
          </div>

          <div class="line-preview">
            <div class="line-bubble">${escapeHtml(previewBody)}</div>
            <div class="line-bubble-meta">差込プレビュー対象：${escapeHtml(sampleName)} 様 ／ タイミング：${escapeHtml(draft.timing || "即時")}</div>
          </div>

          <div style="margin-top:14px;">
            <div class="form-label">抽出された配信対象者</div>
            ${
              recipients.length === 0
                ? `<p class="form-hint">条件に一致する有効友だちがいません。タグまたは流入経路を緩めてください。</p>`
                : `<div class="btn-row">
                    ${recipients.map((r) => `<span class="tag-pill">${escapeHtml(r.name)}（${escapeHtml(r.source)}）</span>`).join("")}
                  </div>`
            }
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">登録済み配信・ステップシナリオ（${state.scenarios.length}本）</h2>
            <p class="card-subtitle">保存したシナリオはいつでも編集欄へ読み込み・稼働切替ができます。</p>
          </div>
        </div>

        ${
          state.scenarios.length === 0
            ? `<div class="empty-state"><h3>登録済みのシナリオがありません</h3><p>上のフォームからセグメント配信・シナリオを保存してください。</p></div>`
            : `<div class="item-list">
                ${state.scenarios
                  .map(
                    (sc) => `
                  <div class="item-card">
                    <div class="item-top">
                      <div class="item-title-wrap">
                        <h3 class="item-name">${escapeHtml(sc.title)}</h3>
                        <span class="badge ${sc.status === "稼働中" ? "badge-active" : "badge-draft"}">${escapeHtml(sc.status)}</span>
                      </div>
                      <div class="item-actions">
                        <button type="button" class="btn btn-sm" data-load-sc="${escapeHtml(sc.id)}">編集欄へ読込</button>
                        <button type="button" class="btn btn-sm" data-toggle-sc="${escapeHtml(sc.id)}">${sc.status === "稼働中" ? "下書きへ" : "稼働中にする"}</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-sc="${escapeHtml(sc.id)}">削除</button>
                      </div>
                    </div>
                    <div class="item-meta">
                      <span>対象タグ：<strong>${escapeHtml(sc.targetTag === "all" ? "全員" : `#${sc.targetTag}`)}</strong></span>
                      <span>流入経路：<strong>${escapeHtml(sc.targetSource === "all" ? "指定なし" : sc.targetSource)}</strong></span>
                      <span>タイミング：<strong>${escapeHtml(sc.timing)}</strong></span>
                      <span>テスト配信累計：<strong>${Number(sc.sentCount) || 0}通</strong></span>
                    </div>
                    <p class="item-notes">${escapeHtml(sc.body)}</p>
                  </div>
                `,
                  )
                  .join("")}
              </div>`
        }
      </div>
    `

    const syncDraft = (rerender) => {
      state.draftBroadcast.title = document.getElementById("b-title").value
      state.draftBroadcast.targetTag = document.getElementById("b-tag").value
      state.draftBroadcast.targetSource = document.getElementById("b-source").value
      state.draftBroadcast.timing = document.getElementById("b-timing").value
      state.draftBroadcast.body = document.getElementById("b-body").value
      persistState()
      if (rerender) renderBroadcastTab()
    }

    document.getElementById("b-tag").addEventListener("change", () => syncDraft(true))
    document.getElementById("b-source").addEventListener("change", () => syncDraft(true))
    document.getElementById("b-title").addEventListener("change", () => syncDraft(false))
    document.getElementById("b-timing").addEventListener("change", () => syncDraft(true))
    document.getElementById("b-body").addEventListener("input", () => {
      state.draftBroadcast.body = document.getElementById("b-body").value
      const bubble = panel.querySelector(".line-bubble")
      if (bubble)
        bubble.textContent = state.draftBroadcast.body.replace(/\{\{name\}\}/g, sampleName)
      persistState()
    })

    document.getElementById("btn-save-scenario").addEventListener("click", () => {
      syncDraft(false)
      const title = state.draftBroadcast.title.trim()
      if (!title) {
        showToast("シナリオ名を入力してください")
        return
      }
      state.scenarios.unshift({
        id: `sc-${Date.now()}`,
        title,
        targetTag: state.draftBroadcast.targetTag,
        targetSource: state.draftBroadcast.targetSource,
        timing: state.draftBroadcast.timing.trim() || "即時配信",
        body: state.draftBroadcast.body.trim(),
        sentCount: 0,
        status: "稼働中",
        updatedAt: new Date().toISOString().slice(0, 10),
      })
      persistState()
      renderBroadcastTab()
      showToast("シナリオを保存しました")
    })

    document.getElementById("btn-sim-send").addEventListener("click", () => {
      syncDraft(false)
      if (recipients.length === 0) {
        showToast("対象となる有効友だちが0名です")
        return
      }
      state.scenarios.unshift({
        id: `sc-${Date.now()}`,
        title: `${state.draftBroadcast.title.trim() || "セグメント配信"}（テスト記録）`,
        targetTag: state.draftBroadcast.targetTag,
        targetSource: state.draftBroadcast.targetSource,
        timing: state.draftBroadcast.timing.trim() || "即時テスト",
        body: state.draftBroadcast.body.trim(),
        sentCount: recipients.length,
        status: "稼働中",
        updatedAt: new Date().toISOString().slice(0, 10),
      })
      persistState()
      renderBroadcastTab()
      showToast(`ローカル上で${recipients.length}名への配信シミュレーションを記録しました`)
    })

    panel.querySelectorAll("[data-load-sc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sc = state.scenarios.find((x) => x.id === btn.getAttribute("data-load-sc"))
        if (!sc) return
        state.draftBroadcast = {
          title: sc.title,
          targetTag: sc.targetTag,
          targetSource: sc.targetSource,
          timing: sc.timing,
          body: sc.body,
        }
        persistState()
        renderBroadcastTab()
        showToast("シナリオを編集欄へ読み込みました")
      })
    })

    panel.querySelectorAll("[data-toggle-sc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-sc")
        state.scenarios = state.scenarios.map((x) =>
          x.id === id ? { ...x, status: x.status === "稼働中" ? "下書き" : "稼働中" } : x,
        )
        persistState()
        renderBroadcastTab()
      })
    })

    panel.querySelectorAll("[data-del-sc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-sc")
        if (!window.confirm("このシナリオを削除しますか？")) return
        state.scenarios = state.scenarios.filter((x) => x.id !== id)
        persistState()
        renderBroadcastTab()
        showToast("シナリオを削除しました")
      })
    })
  }

  // Tab 3: Source & Engagement Analytics
  function renderAnalyticsTab() {
    const panel = document.getElementById("tab-analytics")
    const total = state.friends.length
    const avgScore =
      total > 0
        ? Math.round(state.friends.reduce((sum, f) => sum + (Number(f.score) || 0), 0) / total)
        : 0
    const blockedCount = state.friends.filter((f) => f.status === "blocked").length
    const blockRate = total > 0 ? Math.round((blockedCount / total) * 100) : 0
    const cvCount = state.friends.filter((f) => f.converted).length
    const cvRate = total > 0 ? Math.round((cvCount / total) * 100) : 0

    const sourceMap = {}
    SOURCE_OPTIONS.forEach((s) => {
      sourceMap[s] = { source: s, count: 0, cv: 0, blocked: 0, scoreSum: 0 }
    })
    state.friends.forEach((f) => {
      const key = f.source || "その他"
      if (!sourceMap[key]) {
        sourceMap[key] = { source: key, count: 0, cv: 0, blocked: 0, scoreSum: 0 }
      }
      sourceMap[key].count += 1
      if (f.converted) sourceMap[key].cv += 1
      if (f.status === "blocked") sourceMap[key].blocked += 1
      sourceMap[key].scoreSum += Number(f.score) || 0
    })
    const sourceStats = Object.values(sourceMap).sort((a, b) => b.count - a.count)
    const maxCount = Math.max(1, ...sourceStats.map((s) => s.count))

    const tagCounts = {}
    state.friends.forEach((f) => {
      ;(f.tags || []).forEach((t) => {
        tagCounts[t] = (tagCounts[t] || 0) + 1
      })
    })
    const tagList = Object.entries(tagCounts).sort((a, b) => b[1] - a[1])
    const maxTag = Math.max(1, ...tagList.map((t) => t[1]))

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">平均反応スコア</div>
          <div class="kpi-value primary">${avgScore}点</div>
          <div class="kpi-sub">全友だち${total}名の平均</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">CV達成率</div>
          <div class="kpi-value accent">${cvRate}%</div>
          <div class="kpi-sub">${cvCount}名 / ${total}名</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">ブロック率</div>
          <div class="kpi-value warning">${blockRate}%</div>
          <div class="kpi-sub">ブロック ${blockedCount}名</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">配信テスト累計</div>
          <div class="kpi-value">${state.scenarios.reduce((s, x) => s + (Number(x.sentCount) || 0), 0)}通</div>
          <div class="kpi-sub">シナリオ${state.scenarios.length}本</div>
        </div>
      </div>

      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">流入経路別 友だち獲得・CV状況</h2>
          <p class="card-subtitle">どの経路からの友だちが成約・反応につながっているかを可視化します。</p>
          <div class="bar-chart" style="margin-top:14px;">
            ${sourceStats
              .map((s) => {
                const pct = Math.round((s.count / maxCount) * 100)
                return `
                  <div class="bar-row">
                    <div class="bar-row-label">
                      <span>${escapeHtml(s.source)}</span>
                      <span>${s.count}名（CV ${s.cv}件）</span>
                    </div>
                    <div class="bar-track">
                      <div class="bar-fill" style="width:${pct}%"></div>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">タグ別 友だち分布</h2>
          <p class="card-subtitle">セグメント配信に使える属性タグの付与状況です。</p>
          <div class="bar-chart" style="margin-top:14px;">
            ${
              tagList.length === 0
                ? `<p class="form-hint">タグが登録されていません。</p>`
                : tagList
                    .map(([tag, cnt]) => {
                      const pct = Math.round((cnt / maxTag) * 100)
                      return `
                        <div class="bar-row">
                          <div class="bar-row-label">
                            <span>#${escapeHtml(tag)}</span>
                            <span>${cnt}名</span>
                          </div>
                          <div class="bar-track">
                            <div class="bar-fill accent" style="width:${pct}%"></div>
                          </div>
                        </div>
                      `
                    })
                    .join("")
            }
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">流入経路別 詳細サマリー表</h2>
        <div class="table-scroll" style="margin-top:12px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>流入経路</th>
                <th>友だち数</th>
                <th>CV件数</th>
                <th>CV率</th>
                <th>ブロック数</th>
                <th>平均反応スコア</th>
              </tr>
            </thead>
            <tbody>
              ${sourceStats
                .map((s) => {
                  const rate = s.count > 0 ? Math.round((s.cv / s.count) * 100) : 0
                  const avg = s.count > 0 ? Math.round(s.scoreSum / s.count) : 0
                  return `
                    <tr>
                      <td>${escapeHtml(s.source)}</td>
                      <td>${s.count}名</td>
                      <td>${s.cv}件</td>
                      <td>${rate}%</td>
                      <td>${s.blocked}名</td>
                      <td>${avg}点</td>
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
            友だち一覧の全件をExcelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">友だちCSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            友だち一覧・タグ・配信シナリオをまとめてJSON形式で保存・復元できます。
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
            日本企業・店舗向けのサンプル友だち6件を復元するか、全データを0件へ初期化します。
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
        "氏名",
        "会社・店舗名",
        "流入経路",
        "タグ",
        "ステータス",
        "反応スコア",
        "CV実績",
        "最終反応日",
        "メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.friends.map((f) => [
        f.id,
        f.name,
        f.company,
        f.source,
        (f.tags || []).join(" / "),
        (STATUS_META[f.status] && STATUS_META[f.status].label) || f.status,
        f.score,
        f.converted ? "CV済" : "未成約",
        f.lastActive,
        f.notes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`liny-daitai-friends-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `liny-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.friends)) {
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
        !window.confirm("友だち・シナリオをすべて0件に初期化しますか？この操作は元に戻せません。")
      ) {
        return
      }
      state.friends = []
      state.scenarios = []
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
    if (tabName === "friends") renderFriendsTab()
    if (tabName === "broadcast") renderBroadcastTab()
    if (tabName === "analytics") renderAnalyticsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderFriendsTab()
    renderBroadcastTab()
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
