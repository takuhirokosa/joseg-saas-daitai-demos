;(() => {
  "use strict"

  const STORAGE_KEY = "later_daitai_app_v1"
  const FS_DB_NAME = "later_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "later-daitai-data.json"

  const VALID_STATUSES = ["素材待ち", "下書き", "予約確定", "投稿済"]
  const VALID_FORMATS = ["フィード", "カルーセル", "リール", "ストーリーズ"]
  const VALID_THEMES = ["warm", "botanical", "rose", "ocean", "mono", "amber"]
  const PLATFORM_DEFAULT_LIMITS = {
    Instagram: 2200,
    TikTok: 2200,
    Threads: 500,
    Pinterest: 500,
    X: 140,
  }

  let state = {
    posts: [],
    channels: [],
    hashtagSets: [],
  }

  const ui = {
    activeTab: "calendar",
    viewMode: "grid",
    search: "",
    channelId: "all",
    format: "all",
    status: "all",
    sort: "schedule_asc",
    editingPostId: null,
    editingChannelId: null,
    editingHashtagId: null,
  }

  const fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    connected: false,
    needsReconnect: false,
    folderName: "",
  }

  let toastTimer = null

  function pad2(num) {
    return String(num).padStart(2, "0")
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

  function countHashtags(text) {
    const matches = String(text || "").match(/#[^\s#]+/g)
    return matches ? matches.length : 0
  }

  function createSeedData() {
    const now = nowIso()
    const channels = [
      {
        id: "ch_ig_main",
        name: "Instagram",
        accountId: "@hanabira_roastery（はなびら珈琲焙煎所）",
        charLimit: 2200,
      },
      {
        id: "ch_tiktok",
        name: "TikTok",
        accountId: "@hanabira_coffee_jp",
        charLimit: 2200,
      },
      {
        id: "ch_threads",
        name: "Threads",
        accountId: "@hanabira_roastery",
        charLimit: 500,
      },
      {
        id: "ch_pinterest",
        name: "Pinterest",
        accountId: "はなびら珈琲焙煎所 公式ボード",
        charLimit: 500,
      },
    ]

    const hashtagSets = [
      {
        id: "hs_1",
        name: "定番・自家焙煎ブランド",
        tags: "#はなびら珈琲焙煎所 #自家焙煎コーヒー #スペシャルティコーヒー #おうちカフェ #名古屋カフェ",
      },
      {
        id: "hs_2",
        name: "ギフト・EC通販訴求",
        tags: "#コーヒーギフト #手土産スイーツ #ドリップバッグ #オンラインストア #丁寧な暮らし",
      },
      {
        id: "hs_3",
        name: "淹れ方・リール保存向け",
        tags: "#ハンドドリップ #コーヒーのある暮らし #コーヒー好きな人と繋がりたい #バリスタ直伝 #朝の一杯",
      },
    ]

    const posts = [
      {
        id: "post_001",
        title: "初夏限定「水出しエチオピア」オンライン予約スタート",
        channelId: "ch_ig_main",
        format: "カルーセル",
        status: "予約確定",
        scheduledDate: formatDateOffset(0),
        scheduledTime: "19:00",
        gridOrder: 1,
        theme: "ocean",
        visualMemo:
          "1枚目：ガラスサーバーと氷のアップ＋白文字帯／2〜4枚目：抽出手順と味わいチャート",
        caption:
          "寝る前に水に浸すだけ。翌朝、白桃のような香りで目覚める水出しブレンドが今年も届きました。\n\nはなびら珈琲焙煎所の初夏限定「エチオピア・グジ コールドブリューパック（6袋入）」のオンライン先行予約を開始します。\n\n・雑味の少ないすっきりした甘み\n・マイボトル1本分（500ml）がパック1つで完成\n・初回限定で抽出レシピカードを同梱\n\nご予約はプロフィール欄のLink in Bioからどうぞ。",
        hashtags: "#はなびら珈琲焙煎所 #水出しコーヒー #スペシャルティコーヒー #おうちカフェ",
        linkUrl: "https://hanabira-coffee.example.jp/items/coldbrew-ethiopia",
        updatedAt: now,
      },
      {
        id: "post_002",
        title: "【保存版】酸味が苦手な人でも失敗しないドリップ3ステップ",
        channelId: "ch_ig_main",
        format: "カルーセル",
        status: "予約確定",
        scheduledDate: formatDateOffset(1),
        scheduledTime: "20:00",
        gridOrder: 2,
        theme: "warm",
        visualMemo:
          "1枚目：手元ドリップ俯瞰ショット／2〜5枚目：湯温90℃・蒸らし30秒・3投目の図解カード",
        caption:
          "「家で淹れると酸っぱくなる…」その原因、豆ではなくお湯の温度かもしれません。\n\n店頭でお客様から一番多くいただく質問を、3ステップの図解にまとめました。保存して明日の朝に見返してみてください。\n\n1. お湯は沸騰後40秒おいて約90℃にする\n2. 最初の蒸らしは30秒じっくり待つ\n3. 後半の雑味が出る前にドリッパーを外す\n\n使っている中深煎りブレンドの詳細はプロフィールリンクへ。",
        hashtags: "#ハンドドリップ #コーヒーのある暮らし #おうちカフェ #バリスタ直伝",
        linkUrl: "https://hanabira-coffee.example.jp/guide/drip-3steps",
        updatedAt: now,
      },
      {
        id: "post_003",
        title: "朝の焙煎所ルーティン（15kg釜のハゼ音ASMR）",
        channelId: "ch_tiktok",
        format: "リール",
        status: "下書き",
        scheduledDate: formatDateOffset(2),
        scheduledTime: "12:15",
        gridOrder: 3,
        theme: "amber",
        visualMemo: "縦動画28秒：生豆投入→1ハゼ音→冷却トレイの湯気カット。字幕は大きめゴシック",
        caption:
          "朝6時の名古屋・覚王山。一番静かな時間に響く、焙煎釜のパチパチという音。\n\n今日焼き上げたグアテマラは、夕方発送の定期便でお届けします。香りまで届けたい30秒です。",
        hashtags: "#自家焙煎コーヒー #名古屋カフェ #焙煎所 #朝の一杯 #ASMR",
        linkUrl: "",
        updatedAt: now,
      },
      {
        id: "post_004",
        title: "父の日ギフトBOX：熨斗・メッセージカード対応のご案内",
        channelId: "ch_ig_main",
        format: "フィード",
        status: "予約確定",
        scheduledDate: formatDateOffset(3),
        scheduledTime: "18:30",
        gridOrder: 4,
        theme: "rose",
        visualMemo: "ギフト箱を開けた斜め45度カット＋麻紐リボンと手書きカード添え",
        caption:
          "甘いものが得意ではないお父さんへ、「ほっと一息つく時間」を贈りませんか？\n\n器具がなくてもマグカップだけで楽しめるドリップバッグ12種飲み比べBOXをご用意しました。\n\n・名入れ熨斗・メッセージカード無料\n・6月12日までのご注文で当日着指定OK\n\n詳細と中身ラインナップはプロフィールのLink in Bioをご覧ください。",
        hashtags: "#コーヒーギフト #父の日ギフト #ドリップバッグ #丁寧な暮らし",
        linkUrl: "https://hanabira-coffee.example.jp/collections/gift-box",
        updatedAt: now,
      },
      {
        id: "post_005",
        title: "週末POPUP出店告知（星が丘テラス・試飲会）",
        channelId: "ch_ig_main",
        format: "ストーリーズ",
        status: "素材待ち",
        scheduledDate: formatDateOffset(4),
        scheduledTime: "10:00",
        gridOrder: 5,
        theme: "botanical",
        visualMemo:
          "出店ブースの会場マップ写真＋カウントダウンスタンプ配置スペースを上部1/3に空ける",
        caption:
          "今週末の土日、星が丘テラスのマルシェに出店します！\n初夏限定の水出しエチオピアと、店頭限定のカフェオレベースを試飲いただけます。お近くの方はぜひ遊びに来てください。",
        hashtags: "#名古屋カフェ #名古屋イベント #はなびら珈琲焙煎所",
        linkUrl: "https://hanabira-coffee.example.jp/news/popup-hoshigaoka",
        updatedAt: now,
      },
      {
        id: "post_006",
        title: "店舗限定オリジナルマグカップ再入荷のお知らせ",
        channelId: "ch_pinterest",
        format: "フィード",
        status: "投稿済",
        scheduledDate: formatDateOffset(-2),
        scheduledTime: "19:30",
        gridOrder: 6,
        theme: "mono",
        visualMemo: "美濃焼マグカップ2色並べたスタジオ撮影（白背景・自然光影あり）",
        caption:
          "完売していた岐阜・美濃焼窯元とのコラボマグカップが再入荷しました。\n\n口当たりを薄く仕上げたことで、浅煎りコーヒーの華やかな香りがストレートに広がります。オンラインストアでも本日より30個限定で販売中です。",
        hashtags: "#美濃焼 #コーヒーカップ #丁寧な暮らし #オンラインストア",
        linkUrl: "https://hanabira-coffee.example.jp/items/mino-mug",
        updatedAt: now,
      },
    ]

    return { posts, channels, hashtagSets }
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
      const payload = JSON.stringify({ version: 1, savedAt: nowIso(), ...state }, null, 2)
      await writable.write(payload)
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
    showToast("フォルダ連携を解除し、ブラウザ内保存へ戻しました")
  }

  /* ---------- State Persistence ---------- */

  function sanitizeState(raw) {
    const channels = Array.isArray(raw?.channels)
      ? raw.channels
          .filter((c) => c && typeof c === "object")
          .map((c) => ({
            id: String(c.id || generateId("ch")),
            name: String(c.name || "Instagram").trim(),
            accountId: String(c.accountId || "").trim(),
            charLimit: Math.max(1, Number.parseInt(c.charLimit, 10) || 2200),
          }))
      : []

    const hashtagSets = Array.isArray(raw?.hashtagSets)
      ? raw.hashtagSets
          .filter((h) => h && typeof h === "object")
          .map((h) => ({
            id: String(h.id || generateId("hs")),
            name: String(h.name || "定番セット").trim(),
            tags: String(h.tags || "").trim(),
          }))
      : []

    const posts = Array.isArray(raw?.posts)
      ? raw.posts
          .filter((p) => p && typeof p === "object")
          .map((p, idx) => ({
            id: String(p.id || generateId("post")),
            title: String(p.title || "無題の投稿").trim(),
            channelId: String(p.channelId || channels[0]?.id || ""),
            format: VALID_FORMATS.includes(p.format) ? p.format : "フィード",
            status: VALID_STATUSES.includes(p.status) ? p.status : "下書き",
            scheduledDate: String(p.scheduledDate || formatDateOffset(0)),
            scheduledTime: String(p.scheduledTime || "19:00"),
            gridOrder: Number.isFinite(Number(p.gridOrder)) ? Number(p.gridOrder) : idx + 1,
            theme: VALID_THEMES.includes(p.theme) ? p.theme : "warm",
            visualMemo: String(p.visualMemo || "").trim(),
            caption: String(p.caption || ""),
            hashtags: String(p.hashtags || "").trim(),
            linkUrl: String(p.linkUrl || "").trim(),
            updatedAt: String(p.updatedAt || nowIso()),
          }))
      : []

    return { posts, channels, hashtagSets }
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

  function getChannelById(id) {
    return state.channels.find((c) => c.id === id) || null
  }

  /* ---------- Rendering ---------- */

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const barConnect = document.getElementById("bar-connect-folder-btn")
    const barReconnect = document.getElementById("bar-reconnect-folder-btn")
    const dataConnect = document.getElementById("data-connect-folder-btn")
    const dataReconnect = document.getElementById("data-reconnect-folder-btn")
    const dataDisconnect = document.getElementById("data-disconnect-folder-btn")
    const fsDetail = document.getElementById("fs-detail-text")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!fsState.supported) {
      statusText.textContent = "保存先：ブラウザ内（localStorage）に自動保存中"
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      fsDetail.textContent =
        "お使いのブラウザはFile System Access APIに非対応のため、ブラウザ内（localStorage）へ自動保存しています。重要なデータはJSON/CSVでバックアップしてください。"
      return
    }

    if (fsState.connected) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：PCフォルダ「${fsState.folderName} / ${FS_FILENAME}」に自動保存中`
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      dataConnect.textContent = "保存先フォルダを変更"
      dataConnect.classList.remove("hidden")
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
      fsDetail.textContent = `現在「${fsState.folderName}」フォルダ内の ${FS_FILENAME} に変更のたび自動保存しています。`
    } else if (fsState.needsReconnect) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `保存先：ブラウザ内保存中（前回フォルダ「${fsState.folderName}」は再接続で再開）`
      barConnect.classList.add("hidden")
      barReconnect.classList.remove("hidden")
      dataConnect.textContent = "別のフォルダを選択"
      dataConnect.classList.remove("hidden")
      dataReconnect.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
      fsDetail.textContent = `前回設定したフォルダ「${fsState.folderName}」の権限確認が必要です。「フォルダへ再接続」を押すと自動保存を再開します。`
    } else {
      statusText.textContent = "保存先：ブラウザ内（localStorage）に自動保存中"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      dataConnect.textContent = "保存先フォルダを選択"
      dataConnect.classList.remove("hidden")
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      fsDetail.innerHTML = `PC版Chrome / Edge等では、手元のフォルダを選ぶと編集のたびに <code>${FS_FILENAME}</code> へ自動保存されます。非対応ブラウザではブラウザ内（localStorage）に自動保存されます。`
    }
  }

  function renderTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === ui.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== ui.activeTab)
    })
  }

  function renderSelectOptions() {
    const filterChannel = document.getElementById("filter-channel")
    const postChannel = document.getElementById("post-channel")
    const presetSelect = document.getElementById("post-hashtag-preset")

    const prevFilter = ui.channelId
    filterChannel.innerHTML = '<option value="all">すべてのアカウント</option>'
    state.channels.forEach((ch) => {
      const opt = document.createElement("option")
      opt.value = ch.id
      opt.textContent = `${ch.name}（${ch.accountId}）`
      filterChannel.appendChild(opt)
    })
    filterChannel.value = state.channels.some((c) => c.id === prevFilter) ? prevFilter : "all"
    ui.channelId = filterChannel.value

    const prevPostChannel = postChannel.value
    postChannel.innerHTML = ""
    if (state.channels.length === 0) {
      const opt = document.createElement("option")
      opt.value = ""
      opt.textContent = "先にアカウント設定タブで登録してください"
      postChannel.appendChild(opt)
    } else {
      state.channels.forEach((ch) => {
        const opt = document.createElement("option")
        opt.value = ch.id
        opt.textContent = `${ch.name}｜${ch.accountId}（上限 ${ch.charLimit}字）`
        postChannel.appendChild(opt)
      })
      if (state.channels.some((c) => c.id === prevPostChannel)) {
        postChannel.value = prevPostChannel
      }
    }

    presetSelect.innerHTML = '<option value="">定番ハッシュタグセットから挿入...</option>'
    state.hashtagSets.forEach((hs) => {
      const opt = document.createElement("option")
      opt.value = hs.id
      opt.textContent = `${hs.name}（${countHashtags(hs.tags)}個）`
      presetSelect.appendChild(opt)
    })

    updateCharCounter()
  }

  function renderKpis() {
    const total = state.posts.length
    const scheduled = state.posts.filter((p) => p.status === "予約確定").length
    const draft = state.posts.filter((p) => p.status === "下書き" || p.status === "素材待ち").length
    const linkBio = state.posts.filter((p) => Boolean(p.linkUrl && p.linkUrl.trim())).length

    document.getElementById("kpi-total").textContent = `${total} 件`
    document.getElementById("kpi-scheduled").textContent = `${scheduled} 件`
    document.getElementById("kpi-draft").textContent = `${draft} 件`
    document.getElementById("kpi-linkbio").textContent = `${linkBio} 件`
  }

  function renderStatusChips() {
    const container = document.getElementById("status-chips")
    const statuses = ["all", ...VALID_STATUSES]
    container.innerHTML = statuses
      .map((st) => {
        const count =
          st === "all" ? state.posts.length : state.posts.filter((p) => p.status === st).length
        const label = st === "all" ? "すべて" : st
        const active = ui.status === st ? "active" : ""
        return `<button type="button" class="status-chip ${active}" data-chip-status="${escapeHtml(st)}">${escapeHtml(label)} (${count})</button>`
      })
      .join("")
  }

  function getFilteredPosts() {
    const q = ui.search.trim().toLowerCase()
    const filtered = state.posts.filter((p) => {
      if (ui.channelId !== "all" && p.channelId !== ui.channelId) return false
      if (ui.format !== "all" && p.format !== ui.format) return false
      if (ui.status !== "all" && p.status !== ui.status) return false
      if (q) {
        const hay =
          `${p.title} ${p.caption} ${p.hashtags} ${p.visualMemo} ${p.linkUrl}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    filtered.sort((a, b) => {
      if (ui.sort === "grid_order") {
        return (a.gridOrder || 999) - (b.gridOrder || 999)
      }
      const keyA = `${a.scheduledDate} ${a.scheduledTime}`
      const keyB = `${b.scheduledDate} ${b.scheduledTime}`
      if (ui.sort === "schedule_desc") return keyB.localeCompare(keyA)
      return keyA.localeCompare(keyB)
    })
    return filtered
  }

  function renderPosts() {
    const container = document.getElementById("post-view-container")
    const posts = getFilteredPosts()

    document.getElementById("view-grid-btn").classList.toggle("active", ui.viewMode === "grid")
    document.getElementById("view-list-btn").classList.toggle("active", ui.viewMode === "list")

    if (posts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          該当する投稿ストックがありません。絞り込み条件を解除するか、「＋ 新規投稿を作成」から登録してください。
        </div>
      `
      return
    }

    if (ui.viewMode === "grid") {
      container.innerHTML = `
        <div class="visual-grid">
          ${posts
            .map((post, idx) => {
              const ch = getChannelById(post.channelId)
              const chLabel = ch ? ch.name : "未設定"
              const statusOptions = VALID_STATUSES.map(
                (st) =>
                  `<option value="${escapeHtml(st)}" ${post.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
              ).join("")
              return `
                <article class="visual-card">
                  <div class="visual-thumb theme-${escapeHtml(post.theme)}">
                    <div class="visual-thumb-top">
                      <span class="visual-order-tag">#${idx + 1} ${escapeHtml(post.format)}</span>
                      <span class="visual-schedule-pill">${escapeHtml(post.scheduledDate)} ${escapeHtml(post.scheduledTime)}</span>
                    </div>
                    <div>
                      <h3 class="visual-thumb-title">${escapeHtml(post.title)}</h3>
                      <p class="visual-thumb-memo">素材：${escapeHtml(post.visualMemo || "未記入")}</p>
                    </div>
                  </div>
                  <div class="visual-body">
                    <div class="visual-meta-row">
                      <span class="badge badge-channel">${escapeHtml(chLabel)}</span>
                      <span class="badge badge-status-${escapeHtml(post.status)}">${escapeHtml(post.status)}</span>
                      <span class="field-hint">${post.caption.length}字 / タグ${countHashtags(post.hashtags)}個</span>
                    </div>
                    <p class="visual-caption-preview">${escapeHtml(post.caption)}</p>
                    ${post.hashtags ? `<div class="visual-tags">${escapeHtml(post.hashtags)}</div>` : ""}
                    ${post.linkUrl ? `<div class="visual-link">Link in Bio: ${escapeHtml(post.linkUrl)}</div>` : ""}
                  </div>
                  <div class="visual-footer">
                    <div class="btn-row">
                      <select class="inline-status-select" data-action="change-status" data-id="${escapeHtml(post.id)}" aria-label="ステータス変更">
                        ${statusOptions}
                      </select>
                      <button type="button" class="btn btn-xs" data-action="move-up" data-id="${escapeHtml(post.id)}" title="グリッド順を前へ">←</button>
                      <button type="button" class="btn btn-xs" data-action="move-down" data-id="${escapeHtml(post.id)}" title="グリッド順を後ろへ">→</button>
                    </div>
                    <div class="btn-row">
                      <button type="button" class="btn btn-secondary btn-xs" data-action="copy" data-id="${escapeHtml(post.id)}">本文コピー</button>
                      <button type="button" class="btn btn-xs" data-action="edit" data-id="${escapeHtml(post.id)}">編集</button>
                      <button type="button" class="btn btn-xs" data-action="duplicate" data-id="${escapeHtml(post.id)}">複製</button>
                      <button type="button" class="btn btn-danger btn-xs" data-action="delete" data-id="${escapeHtml(post.id)}">削除</button>
                    </div>
                  </div>
                </article>
              `
            })
            .join("")}
        </div>
      `
      return
    }

    container.innerHTML = `
      <div class="record-list">
        ${posts
          .map((post) => {
            const ch = getChannelById(post.channelId)
            const chLabel = ch ? `${ch.name}｜${ch.accountId}` : "未設定アカウント"
            const statusOptions = VALID_STATUSES.map(
              (st) =>
                `<option value="${escapeHtml(st)}" ${post.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
            ).join("")
            return `
              <article class="record-card">
                <div class="record-top">
                  <div style="min-width: 0; flex: 1 1 220px;">
                    <div class="visual-meta-row">
                      <span class="badge badge-channel">${escapeHtml(chLabel)}</span>
                      <span class="badge badge-format">${escapeHtml(post.format)}</span>
                      <span class="badge badge-status-${escapeHtml(post.status)}">${escapeHtml(post.status)}</span>
                    </div>
                    <h3 class="record-title">${escapeHtml(post.title)}</h3>
                  </div>
                  <div class="record-schedule">${escapeHtml(post.scheduledDate)} ${escapeHtml(post.scheduledTime)}</div>
                </div>
                <div class="field-hint">素材メモ：${escapeHtml(post.visualMemo || "未記入")}</div>
                <p class="record-body-text">${escapeHtml(post.caption)}</p>
                ${post.hashtags ? `<div class="visual-tags">${escapeHtml(post.hashtags)}</div>` : ""}
                ${post.linkUrl ? `<div class="visual-link">Link in Bio: ${escapeHtml(post.linkUrl)}</div>` : ""}
                <div class="record-actions">
                  <div class="btn-row">
                    <select class="inline-status-select" data-action="change-status" data-id="${escapeHtml(post.id)}" aria-label="ステータス変更">
                      ${statusOptions}
                    </select>
                    <span class="field-hint">本文 ${post.caption.length}字 ／ タグ ${countHashtags(post.hashtags)}個</span>
                  </div>
                  <div class="btn-row">
                    <button type="button" class="btn btn-secondary btn-sm" data-action="copy" data-id="${escapeHtml(post.id)}">本文＋タグをコピー</button>
                    <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(post.id)}">編集</button>
                    <button type="button" class="btn btn-sm" data-action="duplicate" data-id="${escapeHtml(post.id)}">複製</button>
                    <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(post.id)}">削除</button>
                  </div>
                </div>
              </article>
            `
          })
          .join("")}
      </div>
    `
  }

  function renderMasters() {
    const chList = document.getElementById("channel-master-list")
    if (state.channels.length === 0) {
      chList.innerHTML = `<div class="empty-state">アカウントが未登録です。下のフォームから追加してください。</div>`
    } else {
      chList.innerHTML = state.channels
        .map((ch) => {
          const used = state.posts.filter((p) => p.channelId === ch.id).length
          return `
            <div class="master-item">
              <div class="master-item-main">
                <div class="master-item-title">${escapeHtml(ch.name)}｜${escapeHtml(ch.accountId)}</div>
                <div class="master-item-sub">文字数上限：${ch.charLimit} 文字 ／ 紐づく投稿：${used} 件</div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-xs" data-master="channel-edit" data-id="${escapeHtml(ch.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-xs" data-master="channel-delete" data-id="${escapeHtml(ch.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }

    const hsList = document.getElementById("hashtag-master-list")
    if (state.hashtagSets.length === 0) {
      hsList.innerHTML = `<div class="empty-state">定番ハッシュタグセットが未登録です。</div>`
    } else {
      hsList.innerHTML = state.hashtagSets
        .map(
          (hs) => `
          <div class="master-item">
            <div class="master-item-main">
              <div class="master-item-title">${escapeHtml(hs.name)}（${countHashtags(hs.tags)}個）</div>
              <div class="master-item-sub">${escapeHtml(hs.tags)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-xs" data-master="hashtag-edit" data-id="${escapeHtml(hs.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-xs" data-master="hashtag-delete" data-id="${escapeHtml(hs.id)}">削除</button>
            </div>
          </div>
        `,
        )
        .join("")
    }
  }

  function updateCharCounter() {
    const channelId = document.getElementById("post-channel").value
    const ch = getChannelById(channelId)
    const limit = ch ? ch.charLimit : 2200
    const caption = document.getElementById("post-caption").value
    const hashtags = document.getElementById("post-hashtags").value.trim()
    const totalLen = hashtags ? caption.length + 2 + hashtags.length : caption.length
    const tagCount = countHashtags(hashtags)

    const counter = document.getElementById("post-char-counter")
    counter.textContent = `${caption.length} / ${limit} 文字`
    counter.classList.toggle("is-over", totalLen > limit)

    const hint = document.getElementById("post-channel-hint")
    hint.textContent = ch ? `上限 ${ch.charLimit} 文字（${ch.accountId}）` : ""

    const captionHint = document.getElementById("post-caption-hint")
    if (caption.length === 0) {
      captionHint.textContent =
        "冒頭125文字に結論やフックを入れると、フィード上で読まれやすくなります。"
    } else if (caption.length <= 125) {
      captionHint.textContent = `冒頭125文字以内に収まっています（現在 ${caption.length} 文字）。`
    } else {
      captionHint.textContent = `冒頭125文字を超えています（125文字以降が「続きを読む」で折り畳まれます）。`
    }

    document.getElementById("post-tag-counter").textContent =
      `タグ：${tagCount} 個（推奨3〜10個） ／ 合計：${totalLen} 文字`
  }

  function resetPostForm() {
    ui.editingPostId = null
    document.getElementById("post-id").value = ""
    document.getElementById("post-title").value = ""
    if (state.channels.length > 0) {
      document.getElementById("post-channel").value = state.channels[0].id
    }
    document.getElementById("post-format").value = "カルーセル"
    document.getElementById("post-status").value = "下書き"
    document.getElementById("post-theme").value = "warm"
    document.getElementById("post-date").value = formatDateOffset(1)
    document.getElementById("post-time").value = "19:00"
    document.getElementById("post-visual-memo").value = ""
    document.getElementById("post-caption").value = ""
    document.getElementById("post-hashtags").value = ""
    document.getElementById("post-link-url").value = ""
    document.getElementById("post-hashtag-preset").value = ""
    document.getElementById("post-form-heading").textContent = "新規ビジュアル投稿を作成"
    document.getElementById("post-submit-btn").textContent = "投稿を保存"
    document.getElementById("post-edit-banner").classList.add("hidden")
    updateCharCounter()
  }

  function loadPostIntoForm(postId) {
    const post = state.posts.find((p) => p.id === postId)
    if (!post) return
    ui.editingPostId = post.id
    document.getElementById("post-id").value = post.id
    document.getElementById("post-title").value = post.title
    document.getElementById("post-channel").value = post.channelId
    document.getElementById("post-format").value = post.format
    document.getElementById("post-status").value = post.status
    document.getElementById("post-theme").value = post.theme
    document.getElementById("post-date").value = post.scheduledDate
    document.getElementById("post-time").value = post.scheduledTime
    document.getElementById("post-visual-memo").value = post.visualMemo
    document.getElementById("post-caption").value = post.caption
    document.getElementById("post-hashtags").value = post.hashtags
    document.getElementById("post-link-url").value = post.linkUrl
    document.getElementById("post-form-heading").textContent = "ビジュアル投稿を編集"
    document.getElementById("post-submit-btn").textContent = "変更を保存"
    document.getElementById("post-edit-banner-text").textContent = `「${post.title}」を編集中です`
    document.getElementById("post-edit-banner").classList.remove("hidden")
    ui.activeTab = "form"
    renderTabs()
    updateCharCounter()
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function renderAll() {
    renderStorageBar()
    renderTabs()
    renderSelectOptions()
    renderKpis()
    renderStatusChips()
    renderPosts()
    renderMasters()
  }

  /* ---------- Export / Import / Reset ---------- */

  function csvEscape(val) {
    const str = String(val ?? "")
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function exportCsv() {
    const headers = [
      "ID",
      "企画タイトル",
      "アカウント",
      "投稿形式",
      "ステータス",
      "投稿予定日",
      "投稿時刻",
      "ビジュアル素材メモ",
      "キャプション本文",
      "ハッシュタグ",
      "Link in Bio URL",
      "更新日時",
    ]
    const rows = state.posts.map((p) => {
      const ch = getChannelById(p.channelId)
      return [
        p.id,
        p.title,
        ch ? `${ch.name} (${ch.accountId})` : "",
        p.format,
        p.status,
        p.scheduledDate,
        p.scheduledTime,
        p.visualMemo,
        p.caption,
        p.hashtags,
        p.linkUrl,
        p.updatedAt,
      ]
        .map(csvEscape)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `later-daitai-posts-${formatDateOffset(0)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast("UTF-8 BOM付きCSVをダウンロードしました")
  }

  function exportJson() {
    const payload = JSON.stringify({ version: 1, exportedAt: nowIso(), ...state }, null, 2)
    const blob = new Blob([payload], { type: "application/json;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `later-daitai-backup-${formatDateOffset(0)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast("JSONバックアップをダウンロードしました")
  }

  function importJsonFile(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.posts)) {
          showToast("JSON形式が正しくありません")
          return
        }
        if (
          !window.confirm(
            `読み込んだバックアップ（投稿 ${parsed.posts.length} 件）で現在のデータを上書き復元しますか？`,
          )
        ) {
          return
        }
        state = sanitizeState(parsed)
        saveState()
        resetPostForm()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      }
    }
    reader.readAsText(file, "utf-8")
  }

  /* ---------- Event Binding ---------- */

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.activeTab = btn.dataset.tab
        renderTabs()
      })
    })

    document.getElementById("header-new-post-btn").addEventListener("click", () => {
      resetPostForm()
      ui.activeTab = "form"
      renderTabs()
      document.getElementById("post-title").focus()
    })

    document.getElementById("view-grid-btn").addEventListener("click", () => {
      ui.viewMode = "grid"
      renderPosts()
    })

    document.getElementById("view-list-btn").addEventListener("click", () => {
      ui.viewMode = "list"
      renderPosts()
    })

    document.getElementById("filter-search").addEventListener("input", (e) => {
      ui.search = e.target.value
      renderPosts()
    })

    document.getElementById("filter-channel").addEventListener("change", (e) => {
      ui.channelId = e.target.value
      renderPosts()
    })

    document.getElementById("filter-format").addEventListener("change", (e) => {
      ui.format = e.target.value
      renderPosts()
    })

    document.getElementById("filter-sort").addEventListener("change", (e) => {
      ui.sort = e.target.value
      renderPosts()
    })

    document.getElementById("filter-reset-btn").addEventListener("click", () => {
      ui.search = ""
      ui.channelId = "all"
      ui.format = "all"
      ui.status = "all"
      ui.sort = "schedule_asc"
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-channel").value = "all"
      document.getElementById("filter-format").value = "all"
      document.getElementById("filter-sort").value = "schedule_asc"
      renderStatusChips()
      renderPosts()
      showToast("絞り込み条件をリセットしました")
    })

    document.getElementById("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      ui.status = btn.dataset.chipStatus
      renderStatusChips()
      renderPosts()
    })

    const postContainer = document.getElementById("post-view-container")
    postContainer.addEventListener("change", (e) => {
      const select = e.target.closest('[data-action="change-status"]')
      if (!select) return
      const post = state.posts.find((p) => p.id === select.dataset.id)
      if (!post) return
      post.status = select.value
      post.updatedAt = nowIso()
      saveState()
      renderKpis()
      renderStatusChips()
      renderPosts()
      showToast(`ステータスを「${post.status}」に変更しました`)
    })

    postContainer.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      const post = state.posts.find((p) => p.id === id)
      if (!post) return

      if (action === "copy") {
        const text = post.hashtags ? `${post.caption}\n\n${post.hashtags}` : post.caption
        const ok = await copyToClipboard(text)
        showToast(ok ? "キャプションとハッシュタグをコピーしました" : "コピーに失敗しました")
      } else if (action === "edit") {
        loadPostIntoForm(id)
      } else if (action === "duplicate") {
        const maxOrder = state.posts.reduce((m, p) => Math.max(m, p.gridOrder || 0), 0)
        const clone = {
          ...post,
          id: generateId("post"),
          title: `${post.title}（複製）`,
          status: "下書き",
          gridOrder: maxOrder + 1,
          updatedAt: nowIso(),
        }
        state.posts.unshift(clone)
        saveState()
        renderKpis()
        renderStatusChips()
        renderPosts()
        showToast("投稿を複製しました")
      } else if (action === "delete") {
        if (!window.confirm(`「${post.title}」を削除しますか？`)) return
        state.posts = state.posts.filter((p) => p.id !== id)
        if (ui.editingPostId === id) resetPostForm()
        saveState()
        renderAll()
        showToast("投稿を削除しました")
      } else if (action === "move-up" || action === "move-down") {
        const ordered = [...state.posts].sort((a, b) => (a.gridOrder || 999) - (b.gridOrder || 999))
        const idx = ordered.findIndex((p) => p.id === id)
        const swapIdx = action === "move-up" ? idx - 1 : idx + 1
        if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return
        const temp = ordered[idx]
        ordered[idx] = ordered[swapIdx]
        ordered[swapIdx] = temp
        ordered.forEach((p, i) => {
          p.gridOrder = i + 1
        })
        ui.sort = "grid_order"
        document.getElementById("filter-sort").value = "grid_order"
        saveState()
        renderPosts()
        showToast("グリッド並び順を更新しました")
      }
    })

    /* Post form */
    document.getElementById("post-channel").addEventListener("change", updateCharCounter)
    document.getElementById("post-caption").addEventListener("input", updateCharCounter)
    document.getElementById("post-hashtags").addEventListener("input", updateCharCounter)

    document.getElementById("insert-hashtag-set-btn").addEventListener("click", () => {
      const presetId = document.getElementById("post-hashtag-preset").value
      if (!presetId) {
        showToast("挿入するハッシュタグセットを選択してください")
        return
      }
      const hs = state.hashtagSets.find((h) => h.id === presetId)
      if (!hs) return
      const input = document.getElementById("post-hashtags")
      const current = input.value.trim()
      input.value = current ? `${current} ${hs.tags}` : hs.tags
      updateCharCounter()
      showToast(`「${hs.name}」のタグを追加しました`)
    })

    document.getElementById("post-cancel-edit-btn").addEventListener("click", () => {
      resetPostForm()
      showToast("編集をキャンセルしました")
    })

    document.getElementById("post-reset-btn").addEventListener("click", () => {
      resetPostForm()
      showToast("入力内容をクリアしました")
    })

    document.getElementById("post-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = document.getElementById("post-title").value.trim()
      const channelId = document.getElementById("post-channel").value
      const format = document.getElementById("post-format").value
      const status = document.getElementById("post-status").value
      const theme = document.getElementById("post-theme").value
      const scheduledDate = document.getElementById("post-date").value
      const scheduledTime = document.getElementById("post-time").value
      const visualMemo = document.getElementById("post-visual-memo").value.trim()
      const caption = document.getElementById("post-caption").value.trim()
      const hashtags = document.getElementById("post-hashtags").value.trim()
      const linkUrl = document.getElementById("post-link-url").value.trim()

      if (!title || !channelId || !scheduledDate || !scheduledTime || !visualMemo || !caption) {
        showToast(
          "必須項目（タイトル・アカウント・日時・素材メモ・キャプション）を入力してください",
        )
        return
      }

      if (ui.editingPostId) {
        const target = state.posts.find((p) => p.id === ui.editingPostId)
        if (target) {
          target.title = title
          target.channelId = channelId
          target.format = format
          target.status = status
          target.theme = theme
          target.scheduledDate = scheduledDate
          target.scheduledTime = scheduledTime
          target.visualMemo = visualMemo
          target.caption = caption
          target.hashtags = hashtags
          target.linkUrl = linkUrl
          target.updatedAt = nowIso()
        }
        showToast("投稿を更新しました")
      } else {
        const maxOrder = state.posts.reduce((m, p) => Math.max(m, p.gridOrder || 0), 0)
        state.posts.unshift({
          id: generateId("post"),
          title,
          channelId,
          format,
          status,
          theme,
          scheduledDate,
          scheduledTime,
          gridOrder: maxOrder + 1,
          visualMemo,
          caption,
          hashtags,
          linkUrl,
          updatedAt: nowIso(),
        })
        showToast("新規ビジュアル投稿を保存しました")
      }

      saveState()
      resetPostForm()
      ui.activeTab = "calendar"
      renderAll()
    })

    /* Master forms */
    document.getElementById("channel-name").addEventListener("change", (e) => {
      const limitInput = document.getElementById("channel-limit")
      const preset = PLATFORM_DEFAULT_LIMITS[e.target.value.trim()]
      if (preset && !limitInput.value) {
        limitInput.value = String(preset)
      }
    })

    document.getElementById("channel-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("channel-name").value.trim()
      const accountId = document.getElementById("channel-account-id").value.trim()
      const charLimit = Number.parseInt(document.getElementById("channel-limit").value, 10)
      if (!name || !accountId || !Number.isFinite(charLimit) || charLimit < 1) {
        showToast("媒体名・アカウントID・文字数上限を正しく入力してください")
        return
      }
      if (ui.editingChannelId) {
        const target = state.channels.find((c) => c.id === ui.editingChannelId)
        if (target) {
          target.name = name
          target.accountId = accountId
          target.charLimit = charLimit
        }
        showToast("アカウント設定を更新しました")
      } else {
        state.channels.push({ id: generateId("ch"), name, accountId, charLimit })
        showToast("運用アカウントを追加しました")
      }
      ui.editingChannelId = null
      document.getElementById("channel-form").reset()
      document.getElementById("channel-edit-banner").classList.add("hidden")
      document.getElementById("channel-submit-btn").textContent = "アカウントを追加"
      saveState()
      renderAll()
    })

    document.getElementById("channel-cancel-edit-btn").addEventListener("click", () => {
      ui.editingChannelId = null
      document.getElementById("channel-form").reset()
      document.getElementById("channel-edit-banner").classList.add("hidden")
      document.getElementById("channel-submit-btn").textContent = "アカウントを追加"
    })

    document.getElementById("hashtag-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("hashtag-name").value.trim()
      const tags = document.getElementById("hashtag-tags").value.trim()
      if (!name || !tags) {
        showToast("セット名とタグ一覧を入力してください")
        return
      }
      if (ui.editingHashtagId) {
        const target = state.hashtagSets.find((h) => h.id === ui.editingHashtagId)
        if (target) {
          target.name = name
          target.tags = tags
        }
        showToast("ハッシュタグセットを更新しました")
      } else {
        state.hashtagSets.push({ id: generateId("hs"), name, tags })
        showToast("ハッシュタグセットを追加しました")
      }
      ui.editingHashtagId = null
      document.getElementById("hashtag-form").reset()
      document.getElementById("hashtag-edit-banner").classList.add("hidden")
      document.getElementById("hashtag-submit-btn").textContent = "ハッシュタグセットを追加"
      saveState()
      renderAll()
    })

    document.getElementById("hashtag-cancel-edit-btn").addEventListener("click", () => {
      ui.editingHashtagId = null
      document.getElementById("hashtag-form").reset()
      document.getElementById("hashtag-edit-banner").classList.add("hidden")
      document.getElementById("hashtag-submit-btn").textContent = "ハッシュタグセットを追加"
    })

    document.getElementById("panel-master").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-master]")
      if (!btn) return
      const type = btn.dataset.master
      const id = btn.dataset.id

      if (type === "channel-edit") {
        const ch = state.channels.find((c) => c.id === id)
        if (!ch) return
        ui.editingChannelId = ch.id
        document.getElementById("channel-name").value = ch.name
        document.getElementById("channel-account-id").value = ch.accountId
        document.getElementById("channel-limit").value = String(ch.charLimit)
        document.getElementById("channel-edit-banner-text").textContent =
          `「${ch.name}｜${ch.accountId}」を編集中`
        document.getElementById("channel-edit-banner").classList.remove("hidden")
        document.getElementById("channel-submit-btn").textContent = "変更を保存"
      } else if (type === "channel-delete") {
        const ch = state.channels.find((c) => c.id === id)
        if (!ch) return
        if (!window.confirm(`アカウント「${ch.name}｜${ch.accountId}」を削除しますか？`)) return
        state.channels = state.channels.filter((c) => c.id !== id)
        saveState()
        renderAll()
        showToast("アカウントを削除しました")
      } else if (type === "hashtag-edit") {
        const hs = state.hashtagSets.find((h) => h.id === id)
        if (!hs) return
        ui.editingHashtagId = hs.id
        document.getElementById("hashtag-name").value = hs.name
        document.getElementById("hashtag-tags").value = hs.tags
        document.getElementById("hashtag-edit-banner-text").textContent = `「${hs.name}」を編集中`
        document.getElementById("hashtag-edit-banner").classList.remove("hidden")
        document.getElementById("hashtag-submit-btn").textContent = "変更を保存"
      } else if (type === "hashtag-delete") {
        const hs = state.hashtagSets.find((h) => h.id === id)
        if (!hs) return
        if (!window.confirm(`ハッシュタグセット「${hs.name}」を削除しますか？`)) return
        state.hashtagSets = state.hashtagSets.filter((h) => h.id !== id)
        saveState()
        renderAll()
        showToast("ハッシュタグセットを削除しました")
      }
    })

    /* Folder & Data buttons */
    document.getElementById("bar-connect-folder-btn").addEventListener("click", connectFolder)
    document.getElementById("bar-reconnect-folder-btn").addEventListener("click", reconnectFolder)
    document.getElementById("data-connect-folder-btn").addEventListener("click", connectFolder)
    document.getElementById("data-reconnect-folder-btn").addEventListener("click", reconnectFolder)
    document
      .getElementById("data-disconnect-folder-btn")
      .addEventListener("click", disconnectFolder)

    document.getElementById("export-csv-btn").addEventListener("click", exportCsv)
    document.getElementById("export-json-btn").addEventListener("click", exportJson)
    document.getElementById("import-json-input").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      importJsonFile(file)
      e.target.value = ""
    })

    document.getElementById("reseed-sample-btn").addEventListener("click", () => {
      if (
        !window.confirm(
          "現在のデータを上書きして、サンプルデータ（6投稿・4アカウント・3タグセット）を再投入しますか？",
        )
      ) {
        return
      }
      state = createSeedData()
      saveState()
      resetPostForm()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    document.getElementById("reset-all-btn").addEventListener("click", () => {
      if (
        !window.confirm(
          "すべての投稿ストック・アカウント・ハッシュタグ設定を0件に初期化します。よろしいですか？",
        )
      ) {
        return
      }
      state = { posts: [], channels: [], hashtagSets: [] }
      saveState()
      resetPostForm()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  function init() {
    loadState()
    bindEvents()
    resetPostForm()
    renderAll()
    void initFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
