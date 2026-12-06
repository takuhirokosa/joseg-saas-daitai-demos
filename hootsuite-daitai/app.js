;(() => {
  "use strict"

  const STORAGE_KEY = "hootsuite-daitai-state-v1"
  const FS_DB_NAME = "hootsuite-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const FS_FILENAME = "hootsuite-daitai-data.json"

  const STATUSES = ["下書き", "承認待ち", "予約済", "投稿済"]

  const STATUS_META = {
    下書き: {
      cardClass: "status-draft",
      badgeClass: "badge-status-draft",
      calClass: "status-draft",
    },
    承認待ち: {
      cardClass: "status-pending",
      badgeClass: "badge-status-pending",
      calClass: "status-pending",
    },
    予約済: {
      cardClass: "status-scheduled",
      badgeClass: "badge-status-scheduled",
      calClass: "status-scheduled",
    },
    投稿済: {
      cardClass: "status-published",
      badgeClass: "badge-status-published",
      calClass: "status-published",
    },
  }

  const PLATFORM_DEFAULTS = {
    X: { charLimit: 140, maxTags: 3 },
    Instagram: { charLimit: 2200, maxTags: 10 },
    Threads: { charLimit: 500, maxTags: 3 },
    LinkedIn: { charLimit: 3000, maxTags: 5 },
    Facebook: { charLimit: 63206, maxTags: 5 },
  }

  const DOW_LABELS = ["日", "月", "火", "水", "木", "金", "土"]

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDateOffset(dayOffset) {
    const d = new Date()
    d.setDate(d.getDate() + dayOffset)
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function todayStr() {
    return formatDateOffset(0)
  }

  function compactDateStr() {
    return todayStr().replace(/-/g, "")
  }

  function createSeedState() {
    const accounts = [
      {
        id: "ACC-001",
        platform: "X",
        handle: "@sakura_roastery",
        charLimit: 140,
        maxTags: 3,
      },
      {
        id: "ACC-002",
        platform: "Instagram",
        handle: "@sakura_coffee_nagoya",
        charLimit: 2200,
        maxTags: 10,
      },
      {
        id: "ACC-003",
        platform: "Threads",
        handle: "@sakura_roastery",
        charLimit: 500,
        maxTags: 3,
      },
      {
        id: "ACC-004",
        platform: "LinkedIn",
        handle: "さくら珈琲ロースタリー株式会社",
        charLimit: 3000,
        maxTags: 5,
      },
      {
        id: "ACC-005",
        platform: "Facebook",
        handle: "さくら珈琲ロースタリー 公式ページ",
        charLimit: 63206,
        maxTags: 5,
      },
    ]

    const hashtagGroups = [
      {
        id: "HTG-001",
        name: "季節限定・新商品プロモーション",
        category: "X / Instagram 共通",
        tags: "#さくら珈琲 #季節限定ブレンド #自家焙煎コーヒー #スペシャルティコーヒー #春のコーヒー",
      },
      {
        id: "HTG-002",
        name: "店舗イベント・名古屋エリア集客",
        category: "Instagram / Threads",
        tags: "#名古屋カフェ #栄カフェ #コーヒーテイスティング #名古屋グルメ #週末イベント",
      },
      {
        id: "HTG-003",
        name: "法人向けオフィスコーヒー・BtoB",
        category: "LinkedIn / Facebook",
        tags: "#オフィスコーヒー #福利厚生 #社内コミュニケーション #法人導入事例 #働き方改革",
      },
      {
        id: "HTG-004",
        name: "ECキャンペーン・送料無料告知",
        category: "X 固定・販促用",
        tags: "#お取り寄せコーヒー #コーヒー豆通販 #送料無料キャンペーン",
      },
    ]

    const posts = [
      {
        id: "POST-001",
        title: "【春限定】桜焙煎ブレンド発売のお知らせ（X公式）",
        accountId: "ACC-001",
        scheduledDate: formatDateOffset(0),
        scheduledTime: "08:30",
        status: "予約済",
        owner: "広報・佐藤（確認済）",
        body: "本日より「桜焙煎ブレンド 2026」を名古屋・栄本店とオンラインストアで発売します。\nエチオピア産浅煎りをベースにした華やかな香りと軽やかな後味が特長です。朝の1杯にぜひお試しください。",
        hashtags: "#さくら珈琲 #季節限定ブレンド #自家焙煎コーヒー",
        updatedAt: todayStr(),
      },
      {
        id: "POST-002",
        title: "バリスタ直伝・ハンドドリップ抽出3ステップ（Instagramカルーセル）",
        accountId: "ACC-002",
        scheduledDate: formatDateOffset(1),
        scheduledTime: "19:00",
        status: "予約済",
        owner: "SNS担当・高橋（確認済）",
        body: "ご自宅でもカフェの味に近づく「ハンドドリップ抽出3ステップ」を保存版にまとめました。\n\n1. お湯の温度は90℃前後（沸騰後1分待つ）\n2. 最初の30秒は粉全体が湿る程度で蒸らす\n3. 中心から小さく「の」の字を描くように3回に分けて注ぐ\n\n豆の挽き目は中細挽きがおすすめです。質問はコメント欄でお待ちしています。",
        hashtags:
          "#さくら珈琲 #自家焙煎コーヒー #スペシャルティコーヒー #ハンドドリップ #名古屋カフェ #おうちカフェ",
        updatedAt: todayStr(),
      },
      {
        id: "POST-003",
        title: "名古屋・栄本店の週末テイスティング会のご案内（Threads）",
        accountId: "ACC-003",
        scheduledDate: formatDateOffset(2),
        scheduledTime: "12:00",
        status: "承認待ち",
        owner: "店舗担当・鈴木 → 部長確認待ち",
        body: "今週末の土曜14時から、栄本店カウンターにて「3産地の飲み比べテイスティング会」を開催します。\n参加費無料・予約不要で、コロンビア・エチオピア・グアテマラの風味の違いをバリスタが解説します。お買い物の合間にぜひお立ち寄りください。",
        hashtags: "#名古屋カフェ #栄カフェ #コーヒーテイスティング",
        updatedAt: todayStr(),
      },
      {
        id: "POST-004",
        title: "法人向けオフィスコーヒー導入事例：IT企業50名規模での満足度調査（LinkedIn）",
        accountId: "ACC-004",
        scheduledDate: formatDateOffset(4),
        scheduledTime: "09:00",
        status: "予約済",
        owner: "法人営業・伊藤（確認済）",
        body: "名古屋市内のIT企業様（従業員50名）へ当社の法人向け焙煎豆サブスクリプションを導入いただいてから半年が経過しました。\n\n導入後アンケートでは「部署を超えた雑談が増えた」と回答した社員が78%、「出社日の楽しみになった」が84%という結果に。\n\n無料試飲セットの送付も承っておりますので、総務・人事ご担当者様はお気軽にお問い合わせください。",
        hashtags: "#オフィスコーヒー #福利厚生 #社内コミュニケーション #法人導入事例",
        updatedAt: todayStr(),
      },
      {
        id: "POST-005",
        title: "新工場の省エネ焙煎機導入レポートとSDGsの取り組み（Facebook）",
        accountId: "ACC-005",
        scheduledDate: formatDateOffset(6),
        scheduledTime: "17:30",
        status: "下書き",
        owner: "広報・佐藤（写真差し替え予定）",
        body: "今月より愛知県春日井市の自社焙煎工場にて、排熱回収機能を備えた新型ロースターが稼働しました。\n従来機と比べてガス使用量を約28%削減しつつ、焙煎温度のブレを抑えることで豆の甘みをより均一に引き出せるようになりました。\n地域の皆さまに安心して楽しんでいただける一杯をこれからも届けてまいります。",
        hashtags: "#さくら珈琲 #自家焙煎コーヒー #SDGs #働き方改革",
        updatedAt: todayStr(),
      },
      {
        id: "POST-006",
        title: "オンラインストア送料無料キャンペーン開始のお知らせ（X固定用）",
        accountId: "ACC-001",
        scheduledDate: formatDateOffset(-1),
        scheduledTime: "18:00",
        status: "投稿済",
        owner: "EC担当・渡辺（公開済）",
        body: "【3日間限定】オンラインストアで2,500円以上ご注文の方は送料無料キャンペーンを開催中！\n人気の「名古屋モーニングブレンド」やドリップバッグ詰合せも対象です。週末のおうち時間にどうぞ。",
        hashtags: "#お取り寄せコーヒー #コーヒー豆通販 #送料無料キャンペーン",
        updatedAt: todayStr(),
      },
    ]

    return { posts, accounts, hashtagGroups }
  }

  let state = loadInitialState()
  let activeTab = "list"
  let viewMode = "calendar" // "calendar" | "list"
  let editingPostId = null
  let editingAccountId = null
  let editingHashtagId = null

  const nowDate = new Date()
  let calYear = nowDate.getFullYear()
  let calMonth = nowDate.getMonth() // 0-11

  const filters = {
    search: "",
    accountId: "all",
    status: "all",
    sort: "schedule_asc",
  }

  // File System Access API runtime state
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let directoryHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false

  const $ = (id) => document.getElementById(id)

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function nextId(prefix, items) {
    let maxNum = 0
    for (const item of items) {
      const match = String(item.id || "").match(/(\d+)$/)
      if (match) {
        maxNum = Math.max(maxNum, Number(match[1]))
      }
    }
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function parseHashtags(tagText) {
    const raw = String(tagText || "")
      .trim()
      .split(/[\s,、]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`))
    return Array.from(new Set(raw))
  }

  function getAccountById(accountId) {
    return state.accounts.find((a) => a.id === accountId) || null
  }

  let toastTimer = null
  function showToast(message) {
    const el = $("toast")
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text)
        showToast(successMsg || "クリップボードへコピーしました")
        return
      }
    } catch (_) {
      // Fallback below
    }
    const ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.left = "-9999px"
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand("copy")
      showToast(successMsg || "クリップボードへコピーしました")
    } catch (_) {
      showToast("コピーに失敗しました。手動で選択してコピーしてください。")
    }
    document.body.removeChild(ta)
  }

  // Persistence: localStorage
  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSeedState()

    const accounts = Array.isArray(raw.accounts)
      ? raw.accounts.map((a, idx) => ({
          id: String(a.id || `ACC-${String(idx + 1).padStart(3, "0")}`),
          platform: String(a.platform || "X").trim(),
          handle: String(a.handle || "@account").trim(),
          charLimit: Math.max(1, Number.parseInt(a.charLimit, 10) || 140),
          maxTags: Math.max(0, Number.parseInt(a.maxTags, 10) || 3),
        }))
      : []

    const hashtagGroups = Array.isArray(raw.hashtagGroups)
      ? raw.hashtagGroups.map((g, idx) => ({
          id: String(g.id || `HTG-${String(idx + 1).padStart(3, "0")}`),
          name: String(g.name || "名称未設定グループ").trim(),
          category: String(g.category || "共通").trim(),
          tags: String(g.tags || "").trim(),
        }))
      : []

    const posts = Array.isArray(raw.posts)
      ? raw.posts.map((p, idx) => ({
          id: String(p.id || `POST-${String(idx + 1).padStart(3, "0")}`),
          title: String(p.title || "無題の投稿").trim(),
          accountId: String(p.accountId || (accounts[0] ? accounts[0].id : "")),
          scheduledDate: String(p.scheduledDate || todayStr()),
          scheduledTime: String(p.scheduledTime || "09:00"),
          status: STATUSES.includes(p.status) ? p.status : "下書き",
          owner: String(p.owner || "").trim(),
          body: String(p.body || ""),
          hashtags: String(p.hashtags || "").trim(),
          updatedAt: String(p.updatedAt || todayStr()),
        }))
      : []

    return { posts, accounts, hashtagGroups }
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        const seed = createSeedState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
        return seed
      }
      return normalizeState(JSON.parse(saved))
    } catch (_) {
      return createSeedState()
    }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (_) {
      showToast("ブラウザ保存（localStorage）の書き込みに失敗しました")
    }
    if (folderConnected && directoryHandle) {
      writeStateToFolder().catch(() => {
        folderConnected = false
        folderNeedsReconnect = true
        updateStorageUI()
      })
    }
  }

  // Persistence: IndexedDB for FileSystemDirectoryHandle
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
    if (!directoryHandle) return
    const fileHandle = await directoryHandle.getFileHandle(FS_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...state,
    }
    await writable.write(JSON.stringify(payload, null, 2))
    await writable.close()
  }

  async function tryReadStateFromFolder() {
    if (!directoryHandle) return false
    try {
      const fileHandle = await directoryHandle.getFileHandle(FS_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.posts)) {
        state = normalizeState(parsed)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        return true
      }
    } catch (_) {
      // File may not exist yet
    }
    return false
  }

  function updateStorageUI() {
    const bar = $("storageBar")
    const text = $("storageStatusText")
    const barConnect = $("barConnectFolderBtn")
    const barReconnect = $("barReconnectFolderBtn")
    const barDisconnect = $("barDisconnectFolderBtn")
    const dataConnect = $("dataConnectFolderBtn")
    const dataReconnect = $("dataReconnectFolderBtn")
    const dataSaveNow = $("dataSaveFolderNowBtn")
    const dataDisconnect = $("dataDisconnectFolderBtn")
    const dataDetail = $("dataFolderDetail")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!fsSupported) {
      text.textContent =
        "ブラウザ内保存（localStorage）で稼働中（フォルダ自動保存はPC版Chrome/Edge対応）"
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      dataDetail.textContent =
        "現在お使いのブラウザは File System Access API に非対応のため、ブラウザ内保存（localStorage）で自動保存しています。JSONバックアップも併用できます。"
      return
    }

    if (folderConnected && directoryHandle) {
      bar.classList.add("is-connected")
      text.textContent = `PCフォルダ自動保存中：「${directoryHandle.name} / ${FS_FILENAME}」（localStorage併用）`
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
      dataDetail.textContent = `現在「${directoryHandle.name}」フォルダ内の ${FS_FILENAME} へ変更のたびに自動保存しています。`
      return
    }

    if (folderNeedsReconnect && directoryHandle) {
      bar.classList.add("is-reconnect")
      text.textContent = `前回の保存フォルダ「${directoryHandle.name}」への再接続待ち（現在はブラウザ内保存）`
      barConnect.classList.add("hidden")
      barReconnect.classList.remove("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.remove("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
      dataDetail.textContent = `ブラウザ再起動により「${directoryHandle.name}」への書き込み権限が一時保留されています。「フォルダを再接続」を押すと自動保存が再開します。`
      return
    }

    text.textContent = "ブラウザ内保存（localStorage）で稼働中｜PCフォルダ自動保存も設定可能"
    barConnect.classList.remove("hidden")
    barReconnect.classList.add("hidden")
    barDisconnect.classList.add("hidden")
    dataConnect.classList.remove("hidden")
    dataReconnect.classList.add("hidden")
    dataSaveNow.classList.add("hidden")
    dataDisconnect.classList.add("hidden")
    dataDetail.innerHTML =
      "Chrome / Edge 等の対応ブラウザでは、PC内の任意フォルダを選ぶと <code>hootsuite-daitai-data.json</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）へフォールバックします。"
  }

  async function initFolderSync() {
    if (!fsSupported) {
      updateStorageUI()
      return
    }
    try {
      const savedHandle = await loadHandleFromDb()
      if (!savedHandle) {
        updateStorageUI()
        return
      }
      directoryHandle = savedHandle
      const perm = await savedHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        const loaded = await tryReadStateFromFolder()
        if (loaded) renderAll()
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
    } catch (_) {
      directoryHandle = null
      folderConnected = false
      folderNeedsReconnect = false
    }
    updateStorageUI()
  }

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存を使用中）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      directoryHandle = handle
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(handle)
      const loaded = await tryReadStateFromFolder()
      if (loaded) {
        renderAll()
        showToast(`フォルダ「${handle.name}」から既存データを読み込み、自動保存を開始しました`)
      } else {
        await writeStateToFolder()
        showToast(`フォルダ「${handle.name}」へ ${FS_FILENAME} の自動保存を開始しました`)
      }
      updateStorageUI()
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!directoryHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await directoryHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        updateStorageUI()
        showToast(`フォルダ「${directoryHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダの書き込み権限が許可されませんでした")
      }
    } catch (_) {
      showToast("再接続に失敗しました。保存フォルダを選び直してください")
    }
  }

  async function disconnectFolder() {
    directoryHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    try {
      await deleteHandleFromDb()
    } catch (_) {
      // Ignore
    }
    updateStorageUI()
    showToast("フォルダ連携を解除し、ブラウザ内保存へ戻しました")
  }

  // Filtering & Sorting
  function getFilteredPosts() {
    const q = filters.search.trim().toLowerCase()
    const list = state.posts.filter((p) => {
      if (filters.accountId !== "all" && p.accountId !== filters.accountId) return false
      if (filters.status !== "all" && p.status !== filters.status) return false
      if (q) {
        const acc = getAccountById(p.accountId)
        const hay = [
          p.id,
          p.title,
          p.body,
          p.hashtags,
          p.owner,
          acc ? `${acc.platform} ${acc.handle}` : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    list.sort((a, b) => {
      const aKey = `${a.scheduledDate} ${a.scheduledTime}`
      const bKey = `${b.scheduledDate} ${b.scheduledTime}`
      if (filters.sort === "schedule_desc") return bKey.localeCompare(aKey)
      if (filters.sort === "updated_desc") return b.updatedAt.localeCompare(a.updatedAt)
      return aKey.localeCompare(bKey)
    })

    return list
  }

  // Rendering
  function renderKpis() {
    const total = state.posts.length
    const scheduled = state.posts.filter((p) => p.status === "予約済").length
    const pending = state.posts.filter((p) => p.status === "承認待ち").length
    const published = state.posts.filter((p) => p.status === "投稿済").length

    $("kpiTotalPosts").textContent = `${total} 件`
    $("kpiScheduledPosts").textContent = `${scheduled} 件`
    $("kpiPendingPosts").textContent = `${pending} 件`
    $("kpiAccountCount").textContent = `${state.accounts.length} 件`
    $("kpiPublishedNote").textContent = `投稿済 ${published} 件`
  }

  function renderAccountSelects() {
    const filterSel = $("filterAccount")
    const prevFilter = filters.accountId
    filterSel.innerHTML =
      '<option value="all">すべてのアカウント</option>' +
      state.accounts
        .map(
          (a) =>
            `<option value="${escapeHtml(a.id)}">${escapeHtml(a.platform)} / ${escapeHtml(a.handle)}</option>`,
        )
        .join("")
    filterSel.value =
      prevFilter === "all" || state.accounts.some((a) => a.id === prevFilter) ? prevFilter : "all"
    filters.accountId = filterSel.value

    const formSel = $("postAccount")
    const prevForm = formSel.value
    if (state.accounts.length === 0) {
      formSel.innerHTML = '<option value="">（先にアカウントを登録してください）</option>'
    } else {
      formSel.innerHTML = state.accounts
        .map(
          (a) =>
            `<option value="${escapeHtml(a.id)}">${escapeHtml(a.platform)} / ${escapeHtml(a.handle)}（上限 ${a.charLimit}文字）</option>`,
        )
        .join("")
      formSel.value = state.accounts.some((a) => a.id === prevForm)
        ? prevForm
        : state.accounts[0].id
    }
  }

  function renderHashtagPresetSelect() {
    const sel = $("postHashtagPreset")
    const prev = sel.value
    sel.innerHTML =
      '<option value="">ハッシュタググループから挿入...</option>' +
      state.hashtagGroups
        .map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`)
        .join("")
    if (state.hashtagGroups.some((g) => g.id === prev)) {
      sel.value = prev
    }
  }

  function renderStatusChips() {
    const counts = { all: state.posts.length }
    for (const s of STATUSES) {
      counts[s] = state.posts.filter((p) => p.status === s).length
    }
    const items = [
      { value: "all", label: `すべて (${counts.all})` },
      ...STATUSES.map((s) => ({ value: s, label: `${s} (${counts[s]})` })),
    ]
    $("statusChips").innerHTML = items
      .map(
        (item) =>
          `<button type="button" class="chip-btn ${filters.status === item.value ? "active" : ""}" data-chip-status="${escapeHtml(item.value)}">${escapeHtml(item.label)}</button>`,
      )
      .join("")
  }

  function renderCalendar(posts) {
    $("calendarMonthTitle").textContent = `${calYear}年${calMonth + 1}月`
    const byDate = new Map()
    for (const p of posts) {
      if (!byDate.has(p.scheduledDate)) byDate.set(p.scheduledDate, [])
      byDate.get(p.scheduledDate).push(p)
    }

    const firstDay = new Date(calYear, calMonth, 1)
    const startDow = firstDay.getDay()
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate()
    const prevMonthLastDay = new Date(calYear, calMonth, 0).getDate()
    const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7
    const today = todayStr()

    // Desktop 7-column grid
    let desktopHtml = DOW_LABELS.map((d, idx) => {
      const cls = idx === 0 ? "is-sun" : idx === 6 ? "is-sat" : ""
      return `<div class="cal-dow ${cls}">${d}</div>`
    }).join("")

    for (let i = 0; i < totalCells; i++) {
      let y = calYear
      let m = calMonth
      let day = i - startDow + 1
      let isOther = false

      if (day <= 0) {
        isOther = true
        day = prevMonthLastDay + day
        m -= 1
        if (m < 0) {
          m = 11
          y -= 1
        }
      } else if (day > daysInMonth) {
        isOther = true
        day = day - daysInMonth
        m += 1
        if (m > 11) {
          m = 0
          y += 1
        }
      }

      const dateKey = `${y}-${pad2(m + 1)}-${pad2(day)}`
      const dayPosts = byDate.get(dateKey) || []
      const cellClasses = ["cal-cell"]
      if (isOther) cellClasses.push("is-other-month")
      if (dateKey === today) cellClasses.push("is-today")

      const eventsHtml = dayPosts
        .map((p) => {
          const acc = getAccountById(p.accountId)
          const meta = STATUS_META[p.status] || STATUS_META["下書き"]
          const plat = acc ? acc.platform : "SNS"
          return `
            <button type="button" class="cal-event-btn ${meta.calClass}" data-action="edit-post" data-id="${escapeHtml(p.id)}">
              <strong>${escapeHtml(p.scheduledTime)} ${escapeHtml(plat)}</strong><br />
              ${escapeHtml(p.title)}
            </button>
          `
        })
        .join("")

      desktopHtml += `
        <div class="${cellClasses.join(" ")}">
          <div class="cal-day-num">${day}</div>
          ${eventsHtml}
        </div>
      `
    }
    $("calendarDesktopGrid").innerHTML = desktopHtml

    // Mobile agenda view (shows scheduled dates in the active month)
    const monthPrefix = `${calYear}-${pad2(calMonth + 1)}-`
    const monthDates = Array.from(byDate.keys())
      .filter((d) => d.startsWith(monthPrefix))
      .sort()

    if (monthDates.length === 0) {
      $("calendarMobileAgenda").innerHTML =
        '<div class="empty-state"><p>この月に該当する予約投稿はありません。</p></div>'
    } else {
      $("calendarMobileAgenda").innerHTML = monthDates
        .map((dateKey) => {
          const dObj = new Date(dateKey + "T00:00:00")
          const dow = DOW_LABELS[dObj.getDay()] || ""
          const items = byDate.get(dateKey) || []
          return `
            <div class="agenda-day-box">
              <div class="agenda-day-title">${escapeHtml(dateKey)}（${dow}）</div>
              <div class="agenda-items">
                ${items
                  .map((p) => {
                    const acc = getAccountById(p.accountId)
                    const meta = STATUS_META[p.status] || STATUS_META["下書き"]
                    const plat = acc ? `${acc.platform} / ${acc.handle}` : "未設定"
                    return `
                      <button type="button" class="cal-event-btn ${meta.calClass}" data-action="edit-post" data-id="${escapeHtml(p.id)}">
                        <strong>${escapeHtml(p.scheduledTime)}｜${escapeHtml(plat)}｜${escapeHtml(p.status)}</strong><br />
                        ${escapeHtml(p.title)}
                      </button>
                    `
                  })
                  .join("")}
              </div>
            </div>
          `
        })
        .join("")
    }
  }

  function renderPostList(posts) {
    const container = $("postList")
    if (posts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>条件に一致する投稿がありません。</p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyCreatePostBtn">
            ＋ 新規投稿を作成する
          </button>
        </div>
      `
      const btn = $("emptyCreatePostBtn")
      if (btn) {
        btn.addEventListener("click", () => {
          resetPostForm()
          switchTab("form")
        })
      }
      return
    }

    container.innerHTML = posts
      .map((p) => {
        const acc = getAccountById(p.accountId)
        const meta = STATUS_META[p.status] || STATUS_META["下書き"]
        const limit = acc ? acc.charLimit : 140
        const combinedLen = p.body.length + (p.hashtags ? p.hashtags.length + 1 : 0)
        const isOver = combinedLen > limit
        const tagsArr = parseHashtags(p.hashtags)

        return `
          <article class="record-card ${meta.cardClass}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(p.id)} ｜ 更新: ${escapeHtml(p.updatedAt)}</div>
                <h3 class="record-title">${escapeHtml(p.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-platform">${escapeHtml(acc ? `${acc.platform} / ${acc.handle}` : "未設定アカウント")}</span>
                <span class="badge ${meta.badgeClass}">${escapeHtml(p.status)}</span>
                ${isOver ? `<span class="badge badge-over">文字数超過 (${combinedLen}/${limit})</span>` : ""}
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">投稿予定日時</span>
                <span class="meta-value">${escapeHtml(p.scheduledDate)} ${escapeHtml(p.scheduledTime)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">文字数（タグ込）</span>
                <span class="meta-value">${combinedLen} / ${limit} 文字</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">ハッシュタグ数</span>
                <span class="meta-value">${tagsArr.length} 個</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">担当者・承認メモ</span>
                <span class="meta-value">${escapeHtml(p.owner || "未記入")}</span>
              </div>
            </div>

            <div class="record-body">${escapeHtml(p.body)}</div>
            ${p.hashtags ? `<div class="record-tags">${escapeHtml(p.hashtags)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="field-label" for="qs-${escapeHtml(p.id)}">ステータス:</label>
                <select id="qs-${escapeHtml(p.id)}" class="quick-status-select" data-action="quick-status" data-id="${escapeHtml(p.id)}">
                  ${STATUSES.map(
                    (s) =>
                      `<option value="${escapeHtml(s)}" ${p.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm btn-secondary" data-action="copy-post" data-id="${escapeHtml(p.id)}">
                  本文＋タグをコピー
                </button>
                <button type="button" class="btn btn-sm" data-action="duplicate-post" data-id="${escapeHtml(p.id)}">
                  複製
                </button>
                <button type="button" class="btn btn-sm" data-action="edit-post" data-id="${escapeHtml(p.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete-post" data-id="${escapeHtml(p.id)}">
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  function renderScheduleViews() {
    const filtered = getFilteredPosts()
    const calWrap = $("calendarViewWrap")
    const listWrap = $("postList")
    $("viewModeCalendarBtn").classList.toggle("active", viewMode === "calendar")
    $("viewModeListBtn").classList.toggle("active", viewMode === "list")

    if (viewMode === "calendar") {
      calWrap.classList.remove("hidden")
      listWrap.classList.add("hidden")
      renderCalendar(filtered)
    } else {
      calWrap.classList.add("hidden")
      listWrap.classList.remove("hidden")
      renderPostList(filtered)
    }
  }

  function renderAccounts() {
    const container = $("accountList")
    if (state.accounts.length === 0) {
      container.innerHTML =
        '<div class="empty-state"><p>SNSアカウントが登録されていません。</p></div>'
      return
    }
    container.innerHTML = state.accounts
      .map(
        (a) => `
          <div class="master-item">
            <div class="master-item-top">
              <div class="master-info">
                <span class="master-name">${escapeHtml(a.platform)} ｜ ${escapeHtml(a.handle)}</span>
                <span class="master-desc">文字数上限：${a.charLimit} 文字 ／ 推奨タグ数：${a.maxTags} 個まで</span>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-action="edit-account" data-id="${escapeHtml(a.id)}">編集</button>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete-account" data-id="${escapeHtml(a.id)}">削除</button>
              </div>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function renderHashtagGroups() {
    const container = $("hashtagList")
    if (state.hashtagGroups.length === 0) {
      container.innerHTML =
        '<div class="empty-state"><p>ハッシュタググループが登録されていません。</p></div>'
      return
    }
    container.innerHTML = state.hashtagGroups
      .map((g) => {
        const count = parseHashtags(g.tags).length
        return `
          <div class="master-item">
            <div class="master-item-top">
              <div class="master-info">
                <span class="master-name">${escapeHtml(g.name)}（${count}個）</span>
                <span class="master-desc">用途：${escapeHtml(g.category || "共通")}</span>
                <span class="master-tags">${escapeHtml(g.tags)}</span>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm btn-secondary" data-action="copy-tags" data-id="${escapeHtml(g.id)}">コピー</button>
                <button type="button" class="btn btn-sm" data-action="edit-hashtag" data-id="${escapeHtml(g.id)}">編集</button>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete-hashtag" data-id="${escapeHtml(g.id)}">削除</button>
              </div>
            </div>
          </div>
        `
      })
      .join("")
  }

  function updateFormCounters() {
    const acc = getAccountById($("postAccount").value)
    const limit = acc ? acc.charLimit : 140
    const maxTags = acc ? acc.maxTags : 5
    const body = $("postBody").value
    const tagsStr = $("postHashtags").value.trim()
    const tagList = parseHashtags(tagsStr)
    const totalLen = body.length + (tagsStr ? tagsStr.length + 1 : 0)

    const counter = $("postCharCounter")
    counter.textContent = `本文 ${body.length} 文字 ／ 上限 ${limit} 文字`
    counter.classList.toggle("is-over", totalLen > limit)

    $("postAccountHint").textContent = acc
      ? `${acc.platform}（${acc.handle}）：上限 ${limit} 文字・推奨ハッシュタグ ${maxTags} 個まで`
      : "アカウントを選択してください"

    const tagWarn = tagList.length > maxTags ? `（推奨 ${maxTags} 個超過）` : ""
    $("postTotalCounter").textContent =
      `タグ数：${tagList.length}個${tagWarn} ／ 総文字数：${totalLen} 文字`
  }

  function renderAll() {
    renderKpis()
    renderAccountSelects()
    renderHashtagPresetSelect()
    renderStatusChips()
    renderScheduleViews()
    renderAccounts()
    renderHashtagGroups()
    updateFormCounters()
  }

  // Tabs
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
    if (tabName === "form") updateFormCounters()
  }

  // Post Form
  function resetPostForm() {
    editingPostId = null
    $("postId").value = ""
    $("postForm").reset()
    $("postDate").value = todayStr()
    $("postTime").value = "09:00"
    if (state.accounts[0]) $("postAccount").value = state.accounts[0].id
    $("postFormHeading").textContent = "新規SNS投稿を予約作成"
    $("postSubmitBtn").textContent = "投稿を保存する"
    $("postEditBanner").classList.add("hidden")
    updateFormCounters()
  }

  function startEditPost(id) {
    const p = state.posts.find((item) => item.id === id)
    if (!p) return
    editingPostId = p.id
    $("postId").value = p.id
    $("postTitle").value = p.title
    if (state.accounts.some((a) => a.id === p.accountId)) {
      $("postAccount").value = p.accountId
    }
    $("postStatus").value = p.status
    $("postDate").value = p.scheduledDate
    $("postTime").value = p.scheduledTime
    $("postOwner").value = p.owner || ""
    $("postBody").value = p.body
    $("postHashtags").value = p.hashtags || ""
    $("postFormHeading").textContent = `投稿を編集（${p.id}）`
    $("postSubmitBtn").textContent = "変更を保存する"
    $("postEditBannerText").textContent = `「${p.title}」を編集中です`
    $("postEditBanner").classList.remove("hidden")
    switchTab("form")
    updateFormCounters()
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Account Form
  function resetAccountForm() {
    editingAccountId = null
    $("accountId").value = ""
    $("accountForm").reset()
    $("accountCharLimit").value = "140"
    $("accountMaxTags").value = "3"
    $("accountSubmitBtn").textContent = "アカウントを追加"
    $("accountEditBanner").classList.add("hidden")
  }

  function startEditAccount(id) {
    const a = state.accounts.find((item) => item.id === id)
    if (!a) return
    editingAccountId = a.id
    $("accountId").value = a.id
    $("accountPlatform").value = a.platform
    $("accountHandle").value = a.handle
    $("accountCharLimit").value = String(a.charLimit)
    $("accountMaxTags").value = String(a.maxTags)
    $("accountSubmitBtn").textContent = "アカウントを更新"
    $("accountEditBannerText").textContent = `「${a.platform} / ${a.handle}」を編集中`
    $("accountEditBanner").classList.remove("hidden")
  }

  // Hashtag Group Form
  function resetHashtagForm() {
    editingHashtagId = null
    $("hashtagId").value = ""
    $("hashtagForm").reset()
    $("hashtagSubmitBtn").textContent = "グループを追加"
    $("hashtagEditBanner").classList.add("hidden")
  }

  function startEditHashtag(id) {
    const g = state.hashtagGroups.find((item) => item.id === id)
    if (!g) return
    editingHashtagId = g.id
    $("hashtagId").value = g.id
    $("hashtagName").value = g.name
    $("hashtagCategory").value = g.category || ""
    $("hashtagTags").value = g.tags
    $("hashtagSubmitBtn").textContent = "グループを更新"
    $("hashtagEditBannerText").textContent = `「${g.name}」を編集中`
    $("hashtagEditBanner").classList.remove("hidden")
  }

  // CSV / JSON
  function csvCell(val) {
    const str = String(val ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportCsv() {
    const headers = [
      "ID",
      "タイトル",
      "SNS媒体",
      "アカウントID",
      "投稿予定日",
      "投稿時刻",
      "ステータス",
      "担当者・承認メモ",
      "本文",
      "ハッシュタグ",
      "更新日",
    ]
    const rows = state.posts.map((p) => {
      const acc = getAccountById(p.accountId)
      return [
        p.id,
        p.title,
        acc ? acc.platform : "",
        acc ? acc.handle : "",
        p.scheduledDate,
        p.scheduledTime,
        p.status,
        p.owner,
        p.body,
        p.hashtags,
        p.updatedAt,
      ]
    })
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `hootsuite-daitai-posts-${compactDateStr()}.csv`)
    showToast(`投稿 ${state.posts.length} 件をCSVで書き出しました`)
  }

  function exportJson() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...state,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    downloadBlob(blob, `hootsuite-daitai-backup-${compactDateStr()}.json`)
    showToast("JSONバックアップを保存しました")
  }

  function importJsonFile(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.posts)) {
          showToast("無効なJSON形式です（posts配列が見つかりません）")
          return
        }
        if (
          !window.confirm(
            `JSONからデータ（投稿 ${parsed.posts.length} 件）を復元します。現在のデータは上書きされます。よろしいですか？`,
          )
        ) {
          return
        }
        state = normalizeState(parsed)
        persistState()
        resetPostForm()
        resetAccountForm()
        resetHashtagForm()
        renderAll()
        showToast("JSONバックアップからデータを復元しました")
      } catch (_) {
        showToast("JSONファイルの読み込みに失敗しました")
      }
    }
    reader.readAsText(file, "utf-8")
  }

  // Event bindings
  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    $("headerNewPostBtn").addEventListener("click", () => {
      resetPostForm()
      switchTab("form")
    })

    // Folder buttons
    $("barConnectFolderBtn").addEventListener("click", connectFolder)
    $("dataConnectFolderBtn").addEventListener("click", connectFolder)
    $("barReconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("barDisconnectFolderBtn").addEventListener("click", disconnectFolder)
    $("dataDisconnectFolderBtn").addEventListener("click", disconnectFolder)
    $("dataSaveFolderNowBtn").addEventListener("click", async () => {
      if (!folderConnected || !directoryHandle) {
        showToast("先に保存フォルダを接続してください")
        return
      }
      try {
        await writeStateToFolder()
        showToast(`「${directoryHandle.name} / ${FS_FILENAME}」へ保存しました`)
      } catch (_) {
        showToast("フォルダへの保存に失敗しました")
      }
    })

    // View mode
    $("viewModeCalendarBtn").addEventListener("click", () => {
      viewMode = "calendar"
      renderScheduleViews()
    })
    $("viewModeListBtn").addEventListener("click", () => {
      viewMode = "list"
      renderScheduleViews()
    })

    // Calendar navigation
    $("calPrevMonthBtn").addEventListener("click", () => {
      calMonth -= 1
      if (calMonth < 0) {
        calMonth = 11
        calYear -= 1
      }
      renderScheduleViews()
    })
    $("calNextMonthBtn").addEventListener("click", () => {
      calMonth += 1
      if (calMonth > 11) {
        calMonth = 0
        calYear += 1
      }
      renderScheduleViews()
    })
    $("calTodayBtn").addEventListener("click", () => {
      const d = new Date()
      calYear = d.getFullYear()
      calMonth = d.getMonth()
      renderScheduleViews()
    })

    // Calendar event click delegation
    $("calendarViewWrap").addEventListener("click", (e) => {
      const btn = e.target.closest('[data-action="edit-post"]')
      if (btn) startEditPost(btn.dataset.id)
    })

    // Filters
    $("filterSearch").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderScheduleViews()
    })
    $("filterAccount").addEventListener("change", (e) => {
      filters.accountId = e.target.value
      renderScheduleViews()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderStatusChips()
      renderScheduleViews()
    })
    $("filterSort").addEventListener("change", (e) => {
      filters.sort = e.target.value
      renderScheduleViews()
    })
    $("resetFiltersBtn").addEventListener("click", () => {
      filters.search = ""
      filters.accountId = "all"
      filters.status = "all"
      filters.sort = "schedule_asc"
      $("filterSearch").value = ""
      $("filterAccount").value = "all"
      $("filterStatus").value = "all"
      $("filterSort").value = "schedule_asc"
      renderStatusChips()
      renderScheduleViews()
    })
    $("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus || "all"
      $("filterStatus").value = filters.status
      renderStatusChips()
      renderScheduleViews()
    })

    // Post list delegation
    $("postList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      const post = state.posts.find((p) => p.id === id)
      if (!post) return

      if (action === "copy-post") {
        const text = post.hashtags ? `${post.body}\n\n${post.hashtags}` : post.body
        copyText(text, "本文とハッシュタグをコピーしました")
      } else if (action === "duplicate-post") {
        const newId = nextId("POST", state.posts)
        state.posts.unshift({
          ...post,
          id: newId,
          title: `${post.title}（複製）`,
          status: "下書き",
          updatedAt: todayStr(),
        })
        persistState()
        renderAll()
        showToast(`投稿を複製しました（${newId}）`)
      } else if (action === "edit-post") {
        startEditPost(id)
      } else if (action === "delete-post") {
        if (!window.confirm(`投稿「${post.title}」を削除しますか？`)) return
        state.posts = state.posts.filter((p) => p.id !== id)
        if (editingPostId === id) resetPostForm()
        persistState()
        renderAll()
        showToast("投稿を削除しました")
      }
    })

    $("postList").addEventListener("change", (e) => {
      const sel = e.target.closest('[data-action="quick-status"]')
      if (!sel) return
      const post = state.posts.find((p) => p.id === sel.dataset.id)
      if (!post || !STATUSES.includes(sel.value)) return
      post.status = sel.value
      post.updatedAt = todayStr()
      persistState()
      renderKpis()
      renderStatusChips()
      renderScheduleViews()
      showToast(`「${post.id}」を「${post.status}」へ変更しました`)
    })

    // Post form
    $("cancelPostEditBtn").addEventListener("click", resetPostForm)
    $("postResetBtn").addEventListener("click", resetPostForm)
    ;["postAccount", "postBody", "postHashtags"].forEach((id) => {
      $(id).addEventListener("input", updateFormCounters)
      $(id).addEventListener("change", updateFormCounters)
    })

    $("insertHashtagGroupBtn").addEventListener("click", () => {
      const groupId = $("postHashtagPreset").value
      const group = state.hashtagGroups.find((g) => g.id === groupId)
      if (!group) {
        showToast("挿入するハッシュタググループを選択してください")
        return
      }
      const merged = parseHashtags(`${$("postHashtags").value} ${group.tags}`)
      $("postHashtags").value = merged.join(" ")
      updateFormCounters()
      showToast(`「${group.name}」のタグを追加挿入しました`)
    })

    $("dedupeHashtagsBtn").addEventListener("click", () => {
      const cleaned = parseHashtags($("postHashtags").value)
      $("postHashtags").value = cleaned.join(" ")
      updateFormCounters()
      showToast(`ハッシュタグを ${cleaned.length} 個に整理しました`)
    })

    $("postForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = $("postTitle").value.trim()
      const accountId = $("postAccount").value
      const scheduledDate = $("postDate").value
      const scheduledTime = $("postTime").value
      const body = $("postBody").value.trim()

      if (!title) {
        showToast("タイトルを入力してください")
        $("postTitle").focus()
        return
      }
      if (!accountId) {
        showToast("対象SNSアカウントを選択してください")
        return
      }
      if (!scheduledDate || !scheduledTime) {
        showToast("投稿予定日と投稿時刻を入力してください")
        return
      }
      if (!body) {
        showToast("本文を入力してください")
        $("postBody").focus()
        return
      }

      const payload = {
        title,
        accountId,
        scheduledDate,
        scheduledTime,
        status: $("postStatus").value,
        owner: $("postOwner").value.trim(),
        body,
        hashtags: parseHashtags($("postHashtags").value).join(" "),
        updatedAt: todayStr(),
      }

      if (editingPostId) {
        const idx = state.posts.findIndex((p) => p.id === editingPostId)
        if (idx >= 0) {
          state.posts[idx] = { ...state.posts[idx], ...payload }
          showToast(`投稿「${editingPostId}」を更新しました`)
        }
      } else {
        const newId = nextId("POST", state.posts)
        state.posts.unshift({ id: newId, ...payload })
        showToast(`投稿「${newId}」を保存しました`)
      }

      // Sync calendar view to the scheduled date's month
      const parts = scheduledDate.split("-").map(Number)
      if (parts.length === 3 && parts[0] && parts[1]) {
        calYear = parts[0]
        calMonth = parts[1] - 1
      }

      persistState()
      resetPostForm()
      renderAll()
      switchTab("list")
    })

    // Master: Accounts
    $("accountPlatform").addEventListener("change", (e) => {
      const preset = PLATFORM_DEFAULTS[e.target.value.trim()]
      if (preset && !editingAccountId) {
        $("accountCharLimit").value = String(preset.charLimit)
        $("accountMaxTags").value = String(preset.maxTags)
      }
    })

    $("accountList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      if (action === "edit-account") {
        startEditAccount(id)
      } else if (action === "delete-account") {
        const acc = state.accounts.find((a) => a.id === id)
        if (!acc) return
        if (!window.confirm(`アカウント「${acc.platform} / ${acc.handle}」を削除しますか？`)) return
        state.accounts = state.accounts.filter((a) => a.id !== id)
        if (editingAccountId === id) resetAccountForm()
        persistState()
        renderAll()
        showToast("SNSアカウントを削除しました")
      }
    })

    $("cancelAccountEditBtn").addEventListener("click", resetAccountForm)
    $("accountResetBtn").addEventListener("click", resetAccountForm)

    $("accountForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const platform = $("accountPlatform").value.trim()
      const handle = $("accountHandle").value.trim()
      const charLimit = Number.parseInt($("accountCharLimit").value, 10)
      const maxTags = Number.parseInt($("accountMaxTags").value, 10)

      if (!platform || !handle) {
        showToast("SNS媒体名とアカウントIDを入力してください")
        return
      }
      if (!Number.isFinite(charLimit) || charLimit < 1) {
        showToast("文字数上限は1以上の数値で入力してください")
        return
      }

      const data = {
        platform,
        handle,
        charLimit,
        maxTags: Number.isFinite(maxTags) && maxTags >= 0 ? maxTags : 3,
      }

      if (editingAccountId) {
        const idx = state.accounts.findIndex((a) => a.id === editingAccountId)
        if (idx >= 0) {
          state.accounts[idx] = { ...state.accounts[idx], ...data }
          showToast("SNSアカウントを更新しました")
        }
      } else {
        state.accounts.push({ id: nextId("ACC", state.accounts), ...data })
        showToast("SNSアカウントを追加しました")
      }
      persistState()
      resetAccountForm()
      renderAll()
    })

    // Master: Hashtag Groups
    $("hashtagList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      const group = state.hashtagGroups.find((g) => g.id === id)
      if (!group) return

      if (action === "copy-tags") {
        copyText(group.tags, `「${group.name}」のハッシュタグをコピーしました`)
      } else if (action === "edit-hashtag") {
        startEditHashtag(id)
      } else if (action === "delete-hashtag") {
        if (!window.confirm(`ハッシュタググループ「${group.name}」を削除しますか？`)) return
        state.hashtagGroups = state.hashtagGroups.filter((g) => g.id !== id)
        if (editingHashtagId === id) resetHashtagForm()
        persistState()
        renderAll()
        showToast("ハッシュタググループを削除しました")
      }
    })

    $("cancelHashtagEditBtn").addEventListener("click", resetHashtagForm)
    $("hashtagResetBtn").addEventListener("click", resetHashtagForm)

    $("hashtagForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("hashtagName").value.trim()
      const category = $("hashtagCategory").value.trim() || "共通"
      const tags = parseHashtags($("hashtagTags").value).join(" ")

      if (!name || !tags) {
        showToast("グループ名とハッシュタグ一覧を入力してください")
        return
      }

      const data = { name, category, tags }
      if (editingHashtagId) {
        const idx = state.hashtagGroups.findIndex((g) => g.id === editingHashtagId)
        if (idx >= 0) {
          state.hashtagGroups[idx] = { ...state.hashtagGroups[idx], ...data }
          showToast("ハッシュタググループを更新しました")
        }
      } else {
        state.hashtagGroups.push({ id: nextId("HTG", state.hashtagGroups), ...data })
        showToast("ハッシュタググループを追加しました")
      }
      persistState()
      resetHashtagForm()
      renderAll()
    })

    // Data tab
    $("exportCsvBtn").addEventListener("click", exportCsv)
    $("exportJsonBtn").addEventListener("click", exportJson)
    $("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (file) importJsonFile(file)
      e.target.value = ""
    })

    $("reseedSampleBtn").addEventListener("click", () => {
      if (
        !window.confirm(
          "日本企業サンプルデータ（投稿6件・SNSアカウント5件・ハッシュタググループ4件）を復元します。現在のデータは上書きされます。よろしいですか？",
        )
      ) {
        return
      }
      state = createSeedState()
      persistState()
      resetPostForm()
      resetAccountForm()
      resetHashtagForm()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    $("resetAllDataBtn").addEventListener("click", () => {
      if (
        !window.confirm(
          "すべての投稿・SNSアカウント・ハッシュタググループを0件に初期化します。よろしいですか？",
        )
      ) {
        return
      }
      state = { posts: [], accounts: [], hashtagGroups: [] }
      persistState()
      resetPostForm()
      resetAccountForm()
      resetHashtagForm()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  // Init
  bindEvents()
  resetPostForm()
  renderAll()
  initFolderSync()
})()
