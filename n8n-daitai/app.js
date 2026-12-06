;(() => {
  "use strict"

  const STORAGE_KEY = "n8n-daitai-state-v1"
  const FS_DB_NAME = "n8n-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const FS_FILENAME = "n8n-daitai-data.json"

  const TRIGGERS = [
    "Webhook受信",
    "Cron定期実行",
    "フォーム送信",
    "メール受信",
    "スプレッドシート更新",
  ]

  const TRANSFORMS = [
    "JSONマッピング・整形",
    "条件分岐（IFフィルター）",
    "重複チェック・照合",
    "署名検証・エラーリトライ",
    "配列ループ一括処理",
  ]

  const ACTIONS = [
    "HTTP Request（REST API）",
    "Slack通知",
    "スプレッドシート記録",
    "Chatwork通知",
    "LINE通知",
    "メール送信",
  ]

  const STATUSES = ["移行済", "移行候補", "n8n継続"]

  const STATUS_META = {
    移行済: {
      cardClass: "status-migrated",
      badgeClass: "badge-status-migrated",
    },
    移行候補: {
      cardClass: "status-candidate",
      badgeClass: "badge-status-candidate",
    },
    n8n継続: {
      cardClass: "status-keep",
      badgeClass: "badge-status-keep",
    },
  }

  function createSeedState() {
    return {
      workflows: [
        {
          id: "WF-001",
          name: "株式会社ミライ物流：出荷完了Webhook受信 → 顧客向けLINE配送通知",
          trigger: "Webhook受信",
          transform: "JSONマッピング・整形",
          action: "LINE通知",
          status: "移行済",
          monthlyRuns: 1800,
          schedule: "リアルタイム（出荷完了ごと）",
          endpoint: "POST /webhook/shipment-done → LINE Messaging API /v2/bot/message/push",
          memo: "倉庫WMSからの出荷完了JSONから伝票番号・配送業者・お届け予定日を整形し、顧客LINEへ即時プッシュ通知。追跡URLも自動付与。",
          updatedAt: "2026-04-02",
        },
        {
          id: "WF-002",
          name: "株式会社サクラ製作所：毎朝8時30分の安全在庫割れアラート → Slack購買通知",
          trigger: "Cron定期実行",
          transform: "条件分岐（IFフィルター）",
          action: "Slack通知",
          status: "移行済",
          monthlyRuns: 660,
          schedule: "0 30 8 * * 1-5（毎営業日 8:30）",
          endpoint: "在庫管理シート読込 → Slack Incoming Webhook (#procurement-alert)",
          memo: "部品在庫シートから「現在庫 <= 安全在庫数」かつ「発注済フラグが空」の品番だけを抽出し、発注先ごとにまとめてSlack通知。",
          updatedAt: "2026-04-04",
        },
        {
          id: "WF-003",
          name: "あおぞら歯科クリニック：Web初診予約フォーム → 受付メール自動送信",
          trigger: "フォーム送信",
          transform: "重複チェック・照合",
          action: "メール送信",
          status: "移行済",
          monthlyRuns: 420,
          schedule: "リアルタイム（予約送信ごと）",
          endpoint: "Googleフォーム送信 → 予約台帳照合 → Gmail自動返信",
          memo: "同一メールアドレス＋同一希望日時の二重送信を除外し、予約番号・持ち物案内・キャンセルURLを記載した確認メールを即時返信。",
          updatedAt: "2026-04-06",
        },
        {
          id: "WF-004",
          name: "株式会社ネクスト不動産：ポータル反響メール受信 → Chatwork営業振り分け",
          trigger: "メール受信",
          transform: "条件分岐（IFフィルター）",
          action: "Chatwork通知",
          status: "移行候補",
          monthlyRuns: 1250,
          schedule: "10分ごと（未読メール検索）",
          endpoint:
            "Gmail検索（件名：物件お問い合わせ） → Chatwork API /v2/rooms/{room_id}/messages",
          memo: "物件エリア（名古屋市・三河エリア等）を本文から正規表現で抽出し、担当チームのChatworkルームへメンション付きで即時通知。",
          updatedAt: "2026-04-08",
        },
        {
          id: "WF-005",
          name: "株式会社ミナト商事：EC注文Webhook → freee会計APIへ取引データ連携",
          trigger: "Webhook受信",
          transform: "署名検証・エラーリトライ",
          action: "HTTP Request（REST API）",
          status: "移行候補",
          monthlyRuns: 2400,
          schedule: "リアルタイム（注文確定ごと）",
          endpoint: "POST /webhook/ec-order → POST https://api.freee.co.jp/api/1/deals",
          memo: "HMAC-SHA256署名ヘッダーを検証後、注文番号をキーに二重登録を防止。APIの429/5xx応答時は最大3回まで指数バックオフで再試行。",
          updatedAt: "2026-04-10",
        },
        {
          id: "WF-006",
          name: "株式会社クレストIT：基幹DB夜間バッチ → 複数BI・CRM同期（12ノード構成）",
          trigger: "Cron定期実行",
          transform: "配列ループ一括処理",
          action: "HTTP Request（REST API）",
          status: "n8n継続",
          monthlyRuns: 300,
          schedule: "0 2 * * *（毎日 2:00）",
          endpoint: "社内PostgreSQL → BigQuery / HubSpot / kintone 多段階同期",
          memo: "VPC内の基幹DBへの直接接続と12ノードにわたる複雑な並列分岐が必要なため、VPS上のセルフホストn8nを継続運用する方針。",
          updatedAt: "2026-04-11",
        },
      ],
      templates: [
        {
          id: "TPL-001",
          name: "Webhook署名検証 → 外部REST API転送（リトライ付き）",
          trigger: "Webhook受信",
          transform: "署名検証・エラーリトライ",
          action: "HTTP Request（REST API）",
          memo: "EC・決済サービスからのWebhookを受け、署名検証と指数バックオフ付きで基幹APIへ転送する定番構成。",
        },
        {
          id: "TPL-002",
          name: "毎朝の条件抽出バッチ → Slack担当者通知",
          trigger: "Cron定期実行",
          transform: "条件分岐（IFフィルター）",
          action: "Slack通知",
          memo: "在庫割れ・未対応案件・期限切れタスクを毎朝まとめて抽出し、Slackチャンネルへ一覧通知する構成。",
        },
        {
          id: "TPL-003",
          name: "問い合わせフォーム受信 → 重複排除してスプレッドシート記録",
          trigger: "フォーム送信",
          transform: "重複チェック・照合",
          action: "スプレッドシート記録",
          memo: "連打や再送信による重複登録を防ぎつつ、顧客台帳シートへ正規化したレコードを追記する構成。",
        },
      ],
      endpoints: [
        {
          id: "API-001",
          name: "freee会計 API",
          purpose: "EC注文・請求データの自動仕訳登録（/api/1/deals）",
          authType: "Bearerトークン（env: FREEE_ACCESS_TOKEN）",
        },
        {
          id: "API-002",
          name: "Slack Incoming Webhook",
          purpose: "購買・営業・障害アラートの即時チャンネル通知",
          authType: "Incoming Webhook（env: SLACK_WEBHOOK_URL）",
        },
        {
          id: "API-003",
          name: "LINE Messaging API",
          purpose: "配送完了・予約リマインドの顧客向けプッシュ通知",
          authType: "Channel Access Token（env: LINE_CHANNEL_TOKEN）",
        },
        {
          id: "API-004",
          name: "Chatwork REST API v2",
          purpose: "営業ルームへの反響通知・タスク自動作成",
          authType: "X-ChatWorkToken（env: CHATWORK_API_TOKEN）",
        },
      ],
    }
  }

  let state = loadInitialState()
  let activeTab = "list"
  let editingWorkflowId = null
  let editingTemplateId = null
  let editingEndpointId = null
  let liveCodeLang = "gas"

  // Track expanded code panels in list view: Map<workflowId, "gas" | "js">
  const expandedCodeMap = new Map()

  const filters = {
    query: "",
    trigger: "",
    status: "",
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

  function sanitizeComment(str) {
    return String(str ?? "")
      .replace(/\*\//g, "* /")
      .replace(/\r?\n/g, " ")
  }

  function escapeJsString(str) {
    return String(str ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\r?\n/g, "\\n")
  }

  function formatNumber(num) {
    const n = Number(num)
    return Number.isFinite(n) ? n.toLocaleString("ja-JP") : "0"
  }

  function todayStr() {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }

  function compactDateStr() {
    return todayStr().replace(/-/g, "")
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
      showToast("コピーに失敗しました。コードを手動で選択してコピーしてください。")
    }
    document.body.removeChild(ta)
  }

  // Persistence: localStorage
  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSeedState()
    const workflows = Array.isArray(raw.workflows)
      ? raw.workflows.map((w, idx) => ({
          id: String(w.id || `WF-${String(idx + 1).padStart(3, "0")}`),
          name: String(w.name || "名称未設定ワークフロー"),
          trigger: TRIGGERS.includes(w.trigger) ? w.trigger : TRIGGERS[0],
          transform: TRANSFORMS.includes(w.transform) ? w.transform : TRANSFORMS[0],
          action: ACTIONS.includes(w.action) ? w.action : ACTIONS[0],
          status: STATUSES.includes(w.status) ? w.status : "移行候補",
          monthlyRuns: Math.max(0, Number(w.monthlyRuns) || 0),
          schedule: String(w.schedule || "都度実行"),
          endpoint: String(w.endpoint || ""),
          memo: String(w.memo || ""),
          updatedAt: String(w.updatedAt || todayStr()),
        }))
      : []

    const templates = Array.isArray(raw.templates)
      ? raw.templates.map((t, idx) => ({
          id: String(t.id || `TPL-${String(idx + 1).padStart(3, "0")}`),
          name: String(t.name || "名称未設定テンプレート"),
          trigger: TRIGGERS.includes(t.trigger) ? t.trigger : TRIGGERS[0],
          transform: TRANSFORMS.includes(t.transform) ? t.transform : TRANSFORMS[0],
          action: ACTIONS.includes(t.action) ? t.action : ACTIONS[0],
          memo: String(t.memo || ""),
        }))
      : []

    const endpoints = Array.isArray(raw.endpoints)
      ? raw.endpoints.map((ep, idx) => ({
          id: String(ep.id || `API-${String(idx + 1).padStart(3, "0")}`),
          name: String(ep.name || "名称未設定API"),
          purpose: String(ep.purpose || ""),
          authType: String(ep.authType || ""),
        }))
      : []

    return { workflows, templates, endpoints }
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
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.workflows)) {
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
      "Chrome / Edge 等の対応ブラウザでは、PC内の任意フォルダを選ぶと <code>n8n-daitai-data.json</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）へフォールバックします。"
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

  // Code generators: GAS & Node.js
  function generateGasCode(wf) {
    const name = sanitizeComment(wf.name || "名称未設定ワークフロー")
    const schedule = sanitizeComment(wf.schedule || "都度実行")
    const endpoint = sanitizeComment(wf.endpoint || "（未設定）")
    const memo = sanitizeComment(wf.memo || "なし")
    const safeNameStr = escapeJsString(wf.name || "名称未設定ワークフロー")

    const header = [
      "/**",
      ` * ワークフロー名: ${name}`,
      ` * ノード構成: ${wf.trigger} -> ${wf.transform} -> ${wf.action}`,
      ` * 実行頻度: ${schedule}`,
      ` * 想定エンドポイント: ${endpoint}`,
      ` * 処理メモ: ${memo}`,
      " * ※シークレット値は「スクリプトプロパティ」へ登録してください。",
      " */",
      "",
    ]

    let transformSnippet = []
    if (wf.transform === "条件分岐（IFフィルター）") {
      transformSnippet = [
        "  // 中間処理：条件分岐（IFフィルター）",
        "  if (!payload || payload.skip === true) {",
        '    Logger.log("条件対象外のためスキップしました");',
        "    return;",
        "  }",
      ]
    } else if (wf.transform === "重複チェック・照合") {
      transformSnippet = [
        "  // 中間処理：重複チェック（CacheServiceで直近キーを照合）",
        "  const cache = CacheService.getScriptCache();",
        '  const dedupeKey = "wf_" + String(payload.id || payload.email || "default");',
        "  if (cache.get(dedupeKey)) {",
        '    Logger.log("重複イベントのためスキップ: " + dedupeKey);',
        "    return;",
        "  }",
        '  cache.put(dedupeKey, "1", 21600); // 6時間保持',
      ]
    } else if (wf.transform === "署名検証・エラーリトライ") {
      transformSnippet = [
        "  // 中間処理：共有シークレット検証（必要に応じてHMAC検証へ拡張）",
        '  const expectedSecret = props.getProperty("WEBHOOK_SECRET");',
        "  if (expectedSecret && payload.secret !== expectedSecret) {",
        '    throw new Error("Webhookシークレットが一致しません");',
        "  }",
      ]
    } else if (wf.transform === "配列ループ一括処理") {
      transformSnippet = [
        "  // 中間処理：配列データを1件ずつ整形",
        "  const items = Array.isArray(payload.items) ? payload.items : [payload];",
        '  payload.summary = items.map((item, i) => (i + 1) + ". " + JSON.stringify(item)).join("\\n");',
      ]
    } else {
      transformSnippet = [
        "  // 中間処理：JSONマッピング・整形",
        "  const normalized = {",
        `    workflow: "${safeNameStr}",`,
        "    eventId: payload.id || Utilities.getUuid(),",
        "    summary: payload.summary || payload.subject || JSON.stringify(payload).slice(0, 200),",
        "    receivedAt: new Date().toISOString(),",
        "  };",
      ]
    }

    let actionSnippet = []
    if (wf.action === "HTTP Request（REST API）") {
      actionSnippet = [
        "  // アクション：外部REST APIへPOST送信",
        '  const apiUrl = props.getProperty("TARGET_API_URL");',
        '  const apiToken = props.getProperty("TARGET_API_TOKEN");',
        "  const res = UrlFetchApp.fetch(apiUrl, {",
        '    method: "post",',
        '    contentType: "application/json",',
        '    headers: { Authorization: "Bearer " + apiToken },',
        "    payload: JSON.stringify(payload),",
        "    muteHttpExceptions: true,",
        "  });",
        '  Logger.log("API応答: " + res.getResponseCode() + " " + res.getContentText());',
      ]
    } else if (wf.action === "Slack通知") {
      actionSnippet = [
        "  // アクション：Slack Incoming Webhook通知",
        '  const webhookUrl = props.getProperty("SLACK_WEBHOOK_URL");',
        "  UrlFetchApp.fetch(webhookUrl, {",
        '    method: "post",',
        '    contentType: "application/json",',
        '    payload: JSON.stringify({ text: "【" + "' +
          safeNameStr +
          '" + "】\\n" + JSON.stringify(payload, null, 2) }),',
        "  });",
      ]
    } else if (wf.action === "スプレッドシート記録") {
      actionSnippet = [
        "  // アクション：スプレッドシートへ追記",
        '  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("連携ログ");',
        "  sheet.appendRow([new Date(), " + `"${safeNameStr}"` + ", JSON.stringify(payload)]);",
      ]
    } else if (wf.action === "Chatwork通知") {
      actionSnippet = [
        "  // アクション：Chatwork API通知",
        '  const cwToken = props.getProperty("CHATWORK_API_TOKEN");',
        '  const roomId = props.getProperty("CHATWORK_ROOM_ID");',
        '  UrlFetchApp.fetch("https://api.chatwork.com/v2/rooms/" + roomId + "/messages", {',
        '    method: "post",',
        '    headers: { "X-ChatWorkToken": cwToken },',
        '    payload: { body: "[info][title]" + "' +
          safeNameStr +
          '" + "[/title]" + JSON.stringify(payload) + "[/info]" },',
        "  });",
      ]
    } else if (wf.action === "LINE通知") {
      actionSnippet = [
        "  // アクション：LINE Messaging API プッシュ送信",
        '  const lineToken = props.getProperty("LINE_CHANNEL_TOKEN");',
        '  const toUserId = props.getProperty("LINE_TO_USER_ID");',
        '  UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {',
        '    method: "post",',
        '    contentType: "application/json",',
        '    headers: { Authorization: "Bearer " + lineToken },',
        "    payload: JSON.stringify({",
        "      to: toUserId,",
        '      messages: [{ type: "text", text: "【" + "' +
          safeNameStr +
          '" + "】\\n" + JSON.stringify(payload).slice(0, 300) }],',
        "    }),",
        "  });",
      ]
    } else {
      actionSnippet = [
        "  // アクション：メール自動送信",
        '  const to = payload.email || props.getProperty("NOTIFY_EMAIL");',
        "  MailApp.sendEmail({",
        "    to,",
        `    subject: "【自動通知】${safeNameStr}",`,
        "    body: JSON.stringify(payload, null, 2),",
        "  });",
      ]
    }

    let entryBlock = []
    if (wf.trigger === "Webhook受信") {
      entryBlock = [
        "function doPost(e) {",
        "  const props = PropertiesService.getScriptProperties();",
        '  const raw = (e && e.postData && e.postData.contents) || "{}";',
        "  const payload = JSON.parse(raw);",
        "",
        ...transformSnippet,
        "",
        ...actionSnippet,
        "",
        "  return ContentService",
        "    .createTextOutput(JSON.stringify({ ok: true }))",
        "    .setMimeType(ContentService.MimeType.JSON);",
        "}",
      ]
    } else if (wf.trigger === "フォーム送信") {
      entryBlock = [
        "function onFormSubmit(e) {",
        "  const props = PropertiesService.getScriptProperties();",
        "  const payload = (e && e.namedValues) ? e.namedValues : {};",
        "",
        ...transformSnippet,
        "",
        ...actionSnippet,
        "}",
      ]
    } else if (wf.trigger === "メール受信") {
      entryBlock = [
        "function checkUnreadEmails() {",
        "  const props = PropertiesService.getScriptProperties();",
        '  const threads = GmailApp.search("is:unread newer_than:1d", 0, 20);',
        "  threads.forEach((thread) => {",
        "    const msg = thread.getMessages().pop();",
        "    const payload = {",
        "      id: msg.getId(),",
        "      from: msg.getFrom(),",
        "      subject: msg.getSubject(),",
        "      body: msg.getPlainBody().slice(0, 500),",
        "    };",
        ...transformSnippet.map((l) => "  " + l),
        ...actionSnippet.map((l) => "  " + l),
        "    thread.markRead();",
        "  });",
        "}",
      ]
    } else if (wf.trigger === "スプレッドシート更新") {
      entryBlock = [
        "function onSheetEdit(e) {",
        "  const props = PropertiesService.getScriptProperties();",
        "  if (!e || !e.range) return;",
        "  const rowValues = e.range.getSheet().getRange(e.range.getRow(), 1, 1, 6).getValues()[0];",
        "  const payload = { row: e.range.getRow(), values: rowValues };",
        "",
        ...transformSnippet,
        "",
        ...actionSnippet,
        "}",
      ]
    } else {
      entryBlock = [
        "function runScheduledWorkflow() {",
        "  const props = PropertiesService.getScriptProperties();",
        '  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("管理台帳");',
        "  const rows = sheet ? sheet.getDataRange().getValues().slice(1) : [];",
        "  const payload = { count: rows.length, items: rows.slice(0, 20) };",
        "",
        ...transformSnippet,
        "",
        ...actionSnippet,
        "}",
      ]
    }

    return [...header, ...entryBlock].join("\n")
  }

  function generateNodeJsCode(wf) {
    const name = sanitizeComment(wf.name || "名称未設定ワークフロー")
    const schedule = sanitizeComment(wf.schedule || "都度実行")
    const endpoint = sanitizeComment(wf.endpoint || "（未設定）")
    const safeNameStr = escapeJsString(wf.name || "名称未設定ワークフロー")

    const lines = [
      "/**",
      ` * ワークフロー名: ${name}`,
      ` * ノード構成: ${wf.trigger} -> ${wf.transform} -> ${wf.action}`,
      ` * 実行頻度: ${schedule}`,
      ` * 想定エンドポイント: ${endpoint}`,
      " * 実行要件: Node.js 18+（標準fetch使用・追加パッケージ最小構成）",
      " */",
      "",
      "async function fetchWithRetry(url, options, maxRetries = 3) {",
      "  for (let attempt = 1; attempt <= maxRetries; attempt++) {",
      "    const res = await fetch(url, options);",
      "    if (res.ok || (res.status < 500 && res.status !== 429)) return res;",
      "    if (attempt === maxRetries) throw new Error(`HTTP ${res.status}`);",
      "    await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt - 1)));",
      "  }",
      "}",
      "",
      "export async function runWorkflow(inputPayload = {}) {",
      `  console.log("[START] ${safeNameStr}");`,
      "  const payload = { ...inputPayload, processedAt: new Date().toISOString() };",
      "",
    ]

    if (wf.transform === "条件分岐（IFフィルター）") {
      lines.push(
        "  // 中間処理：条件分岐フィルター",
        "  if (payload.skip === true) {",
        '    return { skipped: true, reason: "filter_not_matched" };',
        "  }",
        "",
      )
    } else if (wf.transform === "署名検証・エラーリトライ") {
      lines.push(
        "  // 中間処理：Webhookシークレット照合",
        "  if (process.env.WEBHOOK_SECRET && payload.secret !== process.env.WEBHOOK_SECRET) {",
        '    throw new Error("Invalid webhook secret");',
        "  }",
        "",
      )
    } else if (wf.transform === "配列ループ一括処理") {
      lines.push(
        "  // 中間処理：配列データ整形",
        "  const items = Array.isArray(payload.items) ? payload.items : [payload];",
        "  payload.itemCount = items.length;",
        "",
      )
    } else if (wf.transform === "重複チェック・照合") {
      lines.push(
        "  // 中間処理：重複キー生成（Redis / DB等で既処理チェック）",
        '  const dedupeKey = payload.id || payload.orderId || "unknown";',
        '  console.log("Dedupe key:", dedupeKey);',
        "",
      )
    } else {
      lines.push(
        "  // 中間処理：JSONマッピング",
        "  const mapped = {",
        `    workflow: "${safeNameStr}",`,
        "    data: payload,",
        "  };",
        "",
      )
    }

    if (wf.action === "Slack通知") {
      lines.push(
        "  // アクション：Slack Webhookへ通知",
        "  const res = await fetchWithRetry(process.env.SLACK_WEBHOOK_URL, {",
        '    method: "POST",',
        '    headers: { "Content-Type": "application/json" },',
        `    body: JSON.stringify({ text: "【${safeNameStr}】\\n" + JSON.stringify(payload, null, 2) }),`,
        "  });",
        "  return { ok: res.ok, status: res.status };",
      )
    } else if (wf.action === "LINE通知") {
      lines.push(
        "  // アクション：LINE Messaging API プッシュ送信",
        '  const res = await fetchWithRetry("https://api.line.me/v2/bot/message/push", {',
        '    method: "POST",',
        "    headers: {",
        '      "Content-Type": "application/json",',
        "      Authorization: `Bearer ${process.env.LINE_CHANNEL_TOKEN}`,",
        "    },",
        "    body: JSON.stringify({",
        "      to: process.env.LINE_TO_USER_ID,",
        `      messages: [{ type: "text", text: "【${safeNameStr}】\\n" + JSON.stringify(payload).slice(0, 300) }],`,
        "    }),",
        "  });",
        "  return { ok: res.ok, status: res.status };",
      )
    } else if (wf.action === "Chatwork通知") {
      lines.push(
        "  // アクション：Chatwork APIへ投稿",
        "  const params = new URLSearchParams({",
        `    body: "[info][title]${safeNameStr}[/title]" + JSON.stringify(payload) + "[/info]",`,
        "  });",
        "  const res = await fetchWithRetry(",
        "    `https://api.chatwork.com/v2/rooms/${process.env.CHATWORK_ROOM_ID}/messages`,",
        "    {",
        '      method: "POST",',
        '      headers: { "X-ChatWorkToken": process.env.CHATWORK_API_TOKEN },',
        "      body: params,",
        "    },",
        "  );",
        "  return { ok: res.ok, status: res.status };",
      )
    } else {
      lines.push(
        "  // アクション：外部REST API / WebhookエンドポイントへPOST送信",
        "  const res = await fetchWithRetry(process.env.TARGET_API_URL, {",
        '    method: "POST",',
        "    headers: {",
        '      "Content-Type": "application/json",',
        '      Authorization: `Bearer ${process.env.TARGET_API_TOKEN || ""}`,',
        "    },",
        "    body: JSON.stringify(payload),",
        "  });",
        "  const resultText = await res.text();",
        "  return { ok: res.ok, status: res.status, body: resultText };",
      )
    }

    lines.push(
      "}",
      "",
      "// ローカル単体テスト実行例（node workflow.mjs）",
      'if (process.argv[1] && process.argv[1].endsWith("workflow.mjs")) {',
      '  runWorkflow({ id: "TEST-001", sample: true })',
      '    .then((r) => console.log("DONE:", r))',
      '    .catch((err) => console.error("ERROR:", err));',
      "}",
    )

    return lines.join("\n")
  }

  function generateCode(wf, lang) {
    return lang === "js" ? generateNodeJsCode(wf) : generateGasCode(wf)
  }

  // Rendering
  function renderKpis() {
    const total = state.workflows.length
    const totalRuns = state.workflows.reduce((sum, w) => sum + (Number(w.monthlyRuns) || 0), 0)
    const migratedCount = state.workflows.filter((w) => w.status === "移行済").length
    const savedRuns = state.workflows
      .filter((w) => w.status === "移行済" || w.status === "移行候補")
      .reduce((sum, w) => sum + (Number(w.monthlyRuns) || 0), 0)

    $("kpiTotalWorkflows").textContent = `${formatNumber(total)} 件`
    $("kpiTotalRuns").textContent = `${formatNumber(totalRuns)} 回/月`
    $("kpiMigratedCount").textContent = `${formatNumber(migratedCount)} 件`
    $("kpiSavedRuns").textContent = `${formatNumber(savedRuns)} 回/月`
  }

  function renderStatusChips() {
    const counts = { "": state.workflows.length }
    for (const s of STATUSES) {
      counts[s] = state.workflows.filter((w) => w.status === s).length
    }
    const items = [
      { value: "", label: `すべて (${counts[""]})` },
      ...STATUSES.map((s) => ({ value: s, label: `${s} (${counts[s]})` })),
    ]
    $("statusChips").innerHTML = items
      .map(
        (item) =>
          `<button type="button" class="chip-btn ${filters.status === item.value ? "active" : ""}" data-chip-status="${escapeHtml(item.value)}">${escapeHtml(item.label)}</button>`,
      )
      .join("")
  }

  function getFilteredWorkflows() {
    const q = filters.query.trim().toLowerCase()
    return state.workflows.filter((w) => {
      if (filters.trigger && w.trigger !== filters.trigger) return false
      if (filters.status && w.status !== filters.status) return false
      if (q) {
        const hay = [w.id, w.name, w.trigger, w.transform, w.action, w.endpoint, w.memo]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  function renderWorkflowList() {
    const container = $("workflowList")
    const list = getFilteredWorkflows()

    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>条件に一致するワークフローがありません。</p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyCreateBtn">
            ＋ 新規ワークフローを設計する
          </button>
        </div>
      `
      const btn = $("emptyCreateBtn")
      if (btn) {
        btn.addEventListener("click", () => {
          resetWorkflowForm()
          switchTab("form")
        })
      }
      return
    }

    container.innerHTML = list
      .map((w) => {
        const meta = STATUS_META[w.status] || STATUS_META["移行候補"]
        const expandedLang = expandedCodeMap.get(w.id) || null
        const codeHtml = expandedLang
          ? `
            <div class="code-preview-wrap">
              <div class="code-preview-header">
                <span>${expandedLang === "js" ? "workflow.mjs（Node.js）" : "Code.gs（Google Apps Script）"}</span>
                <button type="button" class="btn btn-sm btn-secondary" data-action="copy-code" data-id="${escapeHtml(w.id)}" data-lang="${expandedLang}">
                  このコードをコピー
                </button>
              </div>
              <pre class="code-preview-pre"><code>${escapeHtml(generateCode(w, expandedLang))}</code></pre>
            </div>
          `
          : ""

        return `
          <article class="record-card ${meta.cardClass}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(w.id)} ｜ 更新: ${escapeHtml(w.updatedAt)}</div>
                <h3 class="record-title">${escapeHtml(w.name)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${meta.badgeClass}">${escapeHtml(w.status)}</span>
              </div>
            </div>

            <div class="node-flow" aria-label="ノード構成">
              <span class="node-pill is-trigger">Trigger: ${escapeHtml(w.trigger)}</span>
              <span class="node-arrow">→</span>
              <span class="node-pill is-transform">Code/IF: ${escapeHtml(w.transform)}</span>
              <span class="node-arrow">→</span>
              <span class="node-pill is-action">Action: ${escapeHtml(w.action)}</span>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">実行頻度・Cron</span>
                <span class="meta-value">${escapeHtml(w.schedule)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">月間想定実行数</span>
                <span class="meta-value">${formatNumber(w.monthlyRuns)} 回/月</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">中間処理ノード</span>
                <span class="meta-value">${escapeHtml(w.transform)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">送信・連携先</span>
                <span class="meta-value">${escapeHtml(w.action)}</span>
              </div>
            </div>

            ${w.endpoint ? `<div class="record-endpoint">${escapeHtml(w.endpoint)}</div>` : ""}
            ${w.memo ? `<div class="record-memo">${escapeHtml(w.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="field-label" for="qs-${escapeHtml(w.id)}">ステータス:</label>
                <select id="qs-${escapeHtml(w.id)}" class="quick-status-select" data-action="quick-status" data-id="${escapeHtml(w.id)}">
                  ${STATUSES.map(
                    (s) =>
                      `<option value="${escapeHtml(s)}" ${w.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm ${expandedLang === "gas" ? "btn-primary" : "btn-secondary"}" data-action="toggle-code" data-id="${escapeHtml(w.id)}" data-lang="gas">
                  ${expandedLang === "gas" ? "GASを閉じる" : "GASコード"}
                </button>
                <button type="button" class="btn btn-sm ${expandedLang === "js" ? "btn-primary" : "btn-secondary"}" data-action="toggle-code" data-id="${escapeHtml(w.id)}" data-lang="js">
                  ${expandedLang === "js" ? "JSを閉じる" : "Node.jsコード"}
                </button>
                <button type="button" class="btn btn-sm" data-action="edit-workflow" data-id="${escapeHtml(w.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete-workflow" data-id="${escapeHtml(w.id)}">
                  削除
                </button>
              </div>
            </div>

            ${codeHtml}
          </article>
        `
      })
      .join("")
  }

  function renderTemplateSelect() {
    const sel = $("applyTemplateSelect")
    const current = sel.value
    sel.innerHTML =
      '<option value="">（テンプレートを選択して反映）</option>' +
      state.templates
        .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`)
        .join("")
    if (state.templates.some((t) => t.id === current)) {
      sel.value = current
    }
  }

  function renderTemplates() {
    const container = $("templateList")
    if (state.templates.length === 0) {
      container.innerHTML =
        '<div class="empty-state"><p>テンプレートはまだ登録されていません。</p></div>'
      return
    }
    container.innerHTML = state.templates
      .map(
        (t) => `
          <div class="master-item">
            <div class="master-item-top">
              <div class="master-info">
                <span class="master-name">${escapeHtml(t.name)}</span>
                <span class="master-desc">${escapeHtml(t.trigger)} → ${escapeHtml(t.transform)} → ${escapeHtml(t.action)}</span>
                ${t.memo ? `<span class="master-desc">${escapeHtml(t.memo)}</span>` : ""}
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm btn-secondary" data-action="use-template" data-id="${escapeHtml(t.id)}">
                  設計へ反映
                </button>
                <button type="button" class="btn btn-sm" data-action="edit-template" data-id="${escapeHtml(t.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete-template" data-id="${escapeHtml(t.id)}">
                  削除
                </button>
              </div>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function renderEndpoints() {
    const container = $("endpointList")
    if (state.endpoints.length === 0) {
      container.innerHTML =
        '<div class="empty-state"><p>API接続先メモはまだ登録されていません。</p></div>'
      return
    }
    container.innerHTML = state.endpoints
      .map(
        (ep) => `
          <div class="master-item">
            <div class="master-item-top">
              <div class="master-info">
                <span class="master-name">${escapeHtml(ep.name)}</span>
                <span class="master-desc">用途：${escapeHtml(ep.purpose)}</span>
                <span class="master-desc">認証：${escapeHtml(ep.authType)}</span>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-action="edit-endpoint" data-id="${escapeHtml(ep.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete-endpoint" data-id="${escapeHtml(ep.id)}">
                  削除
                </button>
              </div>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function updateLiveCodePreview() {
    const draft = {
      name: $("workflowName").value.trim() || "新規ワークフロー",
      trigger: $("workflowTrigger").value,
      transform: $("workflowTransform").value,
      action: $("workflowAction").value,
      schedule: $("workflowSchedule").value.trim() || "リアルタイム",
      endpoint: $("workflowEndpoint").value.trim(),
      memo: $("workflowMemo").value.trim(),
    }

    $("liveCodeFilename").textContent =
      liveCodeLang === "js"
        ? "workflow.mjs（Node.js / ES Modules）"
        : "Code.gs（Google Apps Script）"
    $("liveCodeSummary").textContent = `${draft.trigger} → ${draft.transform} → ${draft.action}`
    $("liveGeneratedCode").textContent = generateCode(draft, liveCodeLang)

    $("liveLangGasBtn").classList.toggle("active", liveCodeLang === "gas")
    $("liveLangJsBtn").classList.toggle("active", liveCodeLang === "js")
  }

  function renderAll() {
    renderKpis()
    renderStatusChips()
    renderWorkflowList()
    renderTemplateSelect()
    renderTemplates()
    renderEndpoints()
    updateLiveCodePreview()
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
    if (tabName === "form") {
      updateLiveCodePreview()
    }
  }

  // Workflow Form
  function resetWorkflowForm() {
    editingWorkflowId = null
    $("workflowId").value = ""
    $("workflowForm").reset()
    $("workflowMonthlyRuns").value = "600"
    $("formTitle").textContent = "新規ワークフローの設計"
    $("workflowSubmitBtn").textContent = "ワークフローを登録する"
    $("workflowEditBanner").classList.add("hidden")
    updateLiveCodePreview()
  }

  function startEditWorkflow(id) {
    const wf = state.workflows.find((w) => w.id === id)
    if (!wf) return
    editingWorkflowId = wf.id
    $("workflowId").value = wf.id
    $("workflowName").value = wf.name
    $("workflowTrigger").value = wf.trigger
    $("workflowTransform").value = wf.transform
    $("workflowAction").value = wf.action
    $("workflowStatus").value = wf.status
    $("workflowMonthlyRuns").value = String(wf.monthlyRuns)
    $("workflowSchedule").value = wf.schedule
    $("workflowEndpoint").value = wf.endpoint || ""
    $("workflowMemo").value = wf.memo || ""
    $("formTitle").textContent = `ワークフローを編集（${wf.id}）`
    $("workflowSubmitBtn").textContent = "変更を保存する"
    $("workflowEditBannerText").textContent = `「${wf.name}」を編集中です`
    $("workflowEditBanner").classList.remove("hidden")
    switchTab("form")
    updateLiveCodePreview()
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function applyTemplateById(tplId) {
    const tpl = state.templates.find((t) => t.id === tplId)
    if (!tpl) {
      showToast("反映するテンプレートを選択してください")
      return
    }
    $("workflowTrigger").value = tpl.trigger
    $("workflowTransform").value = tpl.transform
    $("workflowAction").value = tpl.action
    if (!$("workflowName").value.trim()) {
      $("workflowName").value = tpl.name
    }
    if (!$("workflowMemo").value.trim() && tpl.memo) {
      $("workflowMemo").value = tpl.memo
    }
    updateLiveCodePreview()
    showToast(`テンプレート「${tpl.name}」を入力欄へ反映しました`)
  }

  // Template Form
  function resetTemplateForm() {
    editingTemplateId = null
    $("templateId").value = ""
    $("templateForm").reset()
    $("templateSubmitBtn").textContent = "テンプレートを追加"
    $("templateEditBanner").classList.add("hidden")
  }

  function startEditTemplate(id) {
    const tpl = state.templates.find((t) => t.id === id)
    if (!tpl) return
    editingTemplateId = tpl.id
    $("templateId").value = tpl.id
    $("templateName").value = tpl.name
    $("templateTrigger").value = tpl.trigger
    $("templateTransform").value = tpl.transform
    $("templateAction").value = tpl.action
    $("templateMemo").value = tpl.memo || ""
    $("templateSubmitBtn").textContent = "テンプレートを更新"
    $("templateEditBannerText").textContent = `「${tpl.name}」を編集中`
    $("templateEditBanner").classList.remove("hidden")
  }

  // Endpoint Form
  function resetEndpointForm() {
    editingEndpointId = null
    $("endpointId").value = ""
    $("endpointForm").reset()
    $("endpointSubmitBtn").textContent = "接続先を追加"
    $("endpointEditBanner").classList.add("hidden")
  }

  function startEditEndpoint(id) {
    const ep = state.endpoints.find((e) => e.id === id)
    if (!ep) return
    editingEndpointId = ep.id
    $("endpointId").value = ep.id
    $("endpointName").value = ep.name
    $("endpointPurpose").value = ep.purpose
    $("endpointAuthType").value = ep.authType
    $("endpointSubmitBtn").textContent = "接続先を更新"
    $("endpointEditBannerText").textContent = `「${ep.name}」を編集中`
    $("endpointEditBanner").classList.remove("hidden")
  }

  // CSV / JSON Export & Import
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
      "ワークフロー名",
      "トリガーノード",
      "中間処理ノード",
      "アクション先",
      "移行ステータス",
      "月間想定実行数",
      "実行頻度・Cron",
      "エンドポイントメモ",
      "処理条件・メモ",
      "更新日",
    ]
    const rows = state.workflows.map((w) => [
      w.id,
      w.name,
      w.trigger,
      w.transform,
      w.action,
      w.status,
      w.monthlyRuns,
      w.schedule,
      w.endpoint,
      w.memo,
      w.updatedAt,
    ])
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `n8n-daitai-workflows-${compactDateStr()}.csv`)
    showToast(`ワークフロー ${state.workflows.length} 件をCSVで書き出しました`)
  }

  function exportJson() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...state,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    downloadBlob(blob, `n8n-daitai-backup-${compactDateStr()}.json`)
    showToast("JSONバックアップを保存しました")
  }

  function importJsonFile(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.workflows)) {
          showToast("無効なJSON形式です（workflows配列が見つかりません）")
          return
        }
        if (
          !window.confirm(
            `JSONからデータ（ワークフロー ${parsed.workflows.length} 件）を復元します。現在のデータは上書きされます。よろしいですか？`,
          )
        ) {
          return
        }
        state = normalizeState(parsed)
        expandedCodeMap.clear()
        persistState()
        resetWorkflowForm()
        resetTemplateForm()
        resetEndpointForm()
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

    $("headerNewWorkflowBtn").addEventListener("click", () => {
      resetWorkflowForm()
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

    // Filters
    $("searchInput").addEventListener("input", (e) => {
      filters.query = e.target.value
      renderWorkflowList()
    })
    $("filterTrigger").addEventListener("change", (e) => {
      filters.trigger = e.target.value
      renderWorkflowList()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderStatusChips()
      renderWorkflowList()
    })
    $("resetFiltersBtn").addEventListener("click", () => {
      filters.query = ""
      filters.trigger = ""
      filters.status = ""
      $("searchInput").value = ""
      $("filterTrigger").value = ""
      $("filterStatus").value = ""
      renderStatusChips()
      renderWorkflowList()
    })
    $("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus || ""
      $("filterStatus").value = filters.status
      renderStatusChips()
      renderWorkflowList()
    })

    // Workflow list delegation
    $("workflowList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      const lang = btn.dataset.lang || "gas"

      if (action === "toggle-code") {
        if (expandedCodeMap.get(id) === lang) {
          expandedCodeMap.delete(id)
        } else {
          expandedCodeMap.set(id, lang)
        }
        renderWorkflowList()
      } else if (action === "copy-code") {
        const wf = state.workflows.find((w) => w.id === id)
        if (!wf) return
        copyText(
          generateCode(wf, lang),
          `${lang === "js" ? "Node.js" : "GAS"}コードをコピーしました`,
        )
      } else if (action === "edit-workflow") {
        startEditWorkflow(id)
      } else if (action === "delete-workflow") {
        const wf = state.workflows.find((w) => w.id === id)
        if (!wf) return
        if (!window.confirm(`ワークフロー「${wf.name}」を削除しますか？`)) return
        state.workflows = state.workflows.filter((w) => w.id !== id)
        expandedCodeMap.delete(id)
        if (editingWorkflowId === id) resetWorkflowForm()
        persistState()
        renderAll()
        showToast("ワークフローを削除しました")
      }
    })

    $("workflowList").addEventListener("change", (e) => {
      const sel = e.target.closest('[data-action="quick-status"]')
      if (!sel) return
      const wf = state.workflows.find((w) => w.id === sel.dataset.id)
      if (!wf || !STATUSES.includes(sel.value)) return
      wf.status = sel.value
      wf.updatedAt = todayStr()
      persistState()
      renderKpis()
      renderStatusChips()
      renderWorkflowList()
      showToast(`「${wf.id}」を「${wf.status}」へ更新しました`)
    })

    // Workflow form
    $("applyTemplateBtn").addEventListener("click", () => {
      applyTemplateById($("applyTemplateSelect").value)
    })
    $("cancelWorkflowEditBtn").addEventListener("click", resetWorkflowForm)
    $("workflowResetBtn").addEventListener("click", resetWorkflowForm)
    ;[
      "workflowName",
      "workflowTrigger",
      "workflowTransform",
      "workflowAction",
      "workflowSchedule",
      "workflowEndpoint",
      "workflowMemo",
    ].forEach((id) => {
      $(id).addEventListener("input", updateLiveCodePreview)
      $(id).addEventListener("change", updateLiveCodePreview)
    })

    $("liveLangGasBtn").addEventListener("click", () => {
      liveCodeLang = "gas"
      updateLiveCodePreview()
    })
    $("liveLangJsBtn").addEventListener("click", () => {
      liveCodeLang = "js"
      updateLiveCodePreview()
    })
    $("copyLiveCodeBtn").addEventListener("click", () => {
      copyText(
        $("liveGeneratedCode").textContent,
        `${liveCodeLang === "js" ? "Node.js" : "GAS"}コードをコピーしました`,
      )
    })

    $("workflowForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("workflowName").value.trim()
      const schedule = $("workflowSchedule").value.trim()
      const monthlyRuns = Number($("workflowMonthlyRuns").value)

      if (!name) {
        showToast("ワークフロー名を入力してください")
        $("workflowName").focus()
        return
      }
      if (!schedule) {
        showToast("実行頻度・Cron式を入力してください")
        $("workflowSchedule").focus()
        return
      }
      if (!Number.isFinite(monthlyRuns) || monthlyRuns < 0) {
        showToast("月間想定実行数は0以上の数値で入力してください")
        $("workflowMonthlyRuns").focus()
        return
      }

      const payload = {
        name,
        trigger: $("workflowTrigger").value,
        transform: $("workflowTransform").value,
        action: $("workflowAction").value,
        status: $("workflowStatus").value,
        monthlyRuns: Math.round(monthlyRuns),
        schedule,
        endpoint: $("workflowEndpoint").value.trim(),
        memo: $("workflowMemo").value.trim(),
        updatedAt: todayStr(),
      }

      if (editingWorkflowId) {
        const idx = state.workflows.findIndex((w) => w.id === editingWorkflowId)
        if (idx >= 0) {
          state.workflows[idx] = { ...state.workflows[idx], ...payload }
          showToast(`ワークフロー「${editingWorkflowId}」を更新しました`)
        }
      } else {
        const newId = nextId("WF", state.workflows)
        state.workflows.unshift({ id: newId, ...payload })
        showToast(`ワークフロー「${newId}」を登録しました`)
      }

      persistState()
      resetWorkflowForm()
      renderAll()
      switchTab("list")
    })

    // Master: Templates
    $("templateList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      if (action === "use-template") {
        resetWorkflowForm()
        applyTemplateById(id)
        switchTab("form")
      } else if (action === "edit-template") {
        startEditTemplate(id)
      } else if (action === "delete-template") {
        const tpl = state.templates.find((t) => t.id === id)
        if (!tpl) return
        if (!window.confirm(`テンプレート「${tpl.name}」を削除しますか？`)) return
        state.templates = state.templates.filter((t) => t.id !== id)
        if (editingTemplateId === id) resetTemplateForm()
        persistState()
        renderTemplates()
        renderTemplateSelect()
        showToast("テンプレートを削除しました")
      }
    })

    $("cancelTemplateEditBtn").addEventListener("click", resetTemplateForm)
    $("templateResetBtn").addEventListener("click", resetTemplateForm)

    $("templateForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("templateName").value.trim()
      if (!name) {
        showToast("テンプレート名を入力してください")
        $("templateName").focus()
        return
      }
      const data = {
        name,
        trigger: $("templateTrigger").value,
        transform: $("templateTransform").value,
        action: $("templateAction").value,
        memo: $("templateMemo").value.trim(),
      }
      if (editingTemplateId) {
        const idx = state.templates.findIndex((t) => t.id === editingTemplateId)
        if (idx >= 0) {
          state.templates[idx] = { ...state.templates[idx], ...data }
          showToast("テンプレートを更新しました")
        }
      } else {
        state.templates.push({ id: nextId("TPL", state.templates), ...data })
        showToast("テンプレートを追加しました")
      }
      persistState()
      resetTemplateForm()
      renderTemplates()
      renderTemplateSelect()
    })

    // Master: Endpoints
    $("endpointList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const { action, id } = btn.dataset
      if (action === "edit-endpoint") {
        startEditEndpoint(id)
      } else if (action === "delete-endpoint") {
        const ep = state.endpoints.find((item) => item.id === id)
        if (!ep) return
        if (!window.confirm(`API接続先「${ep.name}」を削除しますか？`)) return
        state.endpoints = state.endpoints.filter((item) => item.id !== id)
        if (editingEndpointId === id) resetEndpointForm()
        persistState()
        renderEndpoints()
        showToast("API接続先を削除しました")
      }
    })

    $("cancelEndpointEditBtn").addEventListener("click", resetEndpointForm)
    $("endpointResetBtn").addEventListener("click", resetEndpointForm)

    $("endpointForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("endpointName").value.trim()
      const purpose = $("endpointPurpose").value.trim()
      const authType = $("endpointAuthType").value.trim()
      if (!name || !purpose || !authType) {
        showToast("サービス名・用途・認証方式をすべて入力してください")
        return
      }
      const data = { name, purpose, authType }
      if (editingEndpointId) {
        const idx = state.endpoints.findIndex((item) => item.id === editingEndpointId)
        if (idx >= 0) {
          state.endpoints[idx] = { ...state.endpoints[idx], ...data }
          showToast("API接続先を更新しました")
        }
      } else {
        state.endpoints.push({ id: nextId("API", state.endpoints), ...data })
        showToast("API接続先を追加しました")
      }
      persistState()
      resetEndpointForm()
      renderEndpoints()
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
          "日本企業サンプルデータ（ワークフロー6件・テンプレート3件・API接続先4件）を復元します。現在のデータは上書きされます。よろしいですか？",
        )
      ) {
        return
      }
      state = createSeedState()
      expandedCodeMap.clear()
      persistState()
      resetWorkflowForm()
      resetTemplateForm()
      resetEndpointForm()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    $("resetAllDataBtn").addEventListener("click", () => {
      if (
        !window.confirm(
          "すべてのワークフロー・テンプレート・API接続先データを0件に初期化します。よろしいですか？",
        )
      ) {
        return
      }
      state = { workflows: [], templates: [], endpoints: [] }
      expandedCodeMap.clear()
      persistState()
      resetWorkflowForm()
      resetTemplateForm()
      resetEndpointForm()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  // Init
  bindEvents()
  renderAll()
  initFolderSync()
})()
