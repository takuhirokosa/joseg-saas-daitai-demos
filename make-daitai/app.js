;(() => {
  "use strict"

  const STORAGE_KEY = "make-daitai-state-v1"
  const FS_DB_NAME = "make-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const FS_FILENAME = "make-daitai-data.json"

  const TRIGGERS = ["フォーム送信", "定期タイマー", "メール受信", "スプレッドシート更新", "Webhook"]

  const ACTIONS = ["Slack通知", "メール送信", "シート記録", "LINE通知", "Chatwork通知"]

  const STATUSES = ["GAS移行済", "移行候補", "Make継続"]

  const STATUS_META = {
    GAS移行済: {
      cardClass: "status-migrated",
      badgeClass: "badge-status-migrated",
      dotColor: "#15803d",
    },
    移行候補: {
      cardClass: "status-candidate",
      badgeClass: "badge-status-candidate",
      dotColor: "#b45309",
    },
    Make継続: {
      cardClass: "status-keep",
      badgeClass: "badge-status-keep",
      dotColor: "#0369a1",
    },
  }

  function createSeedState() {
    return {
      scenarios: [
        {
          id: "SCN-001",
          name: "問い合わせフォーム受信 → Slack営業チャンネル即時通知",
          trigger: "フォーム送信",
          action: "Slack通知",
          status: "GAS移行済",
          monthlyOps: 600,
          frequency: "リアルタイム（送信ごと）",
          memo: "Googleフォーム送信時に会社名・担当者・相談種別を整形してSlack #sales-inbox へ通知。スパム除外のためメールアドレス形式をチェック。",
          updatedAt: "2026-04-01",
        },
        {
          id: "SCN-002",
          name: "毎朝9時の未対応案件リマインド → Chatwork自動投稿",
          trigger: "定期タイマー",
          action: "Chatwork通知",
          status: "GAS移行済",
          monthlyOps: 900,
          frequency: "毎営業日 9:00",
          memo: "管理シートの「ステータス＝対応中」かつ「期限が当日以前」の行を抽出し、担当者名と件名をまとめてChatworkルームへ投稿。",
          updatedAt: "2026-04-03",
        },
        {
          id: "SCN-003",
          name: "請求書PDF添付メール受信 → 経理スプレッドシート台帳記録",
          trigger: "メール受信",
          action: "シート記録",
          status: "移行候補",
          monthlyOps: 1200,
          frequency: "15分ごと",
          memo: "件名に「請求書」を含む未読Gmailを検索し、差出人・受信日時・件名を「請求書受領台帳」シートへ追記後、処理済みラベルを付与。",
          updatedAt: "2026-04-05",
        },
        {
          id: "SCN-004",
          name: "見積ステータス「受注」更新 → 顧客へお礼＆キックオフ案内メール送信",
          trigger: "スプレッドシート更新",
          action: "メール送信",
          status: "GAS移行済",
          monthlyOps: 450,
          frequency: "シート編集時（即時）",
          memo: "案件管理シートのG列が「受注」に変更された場合のみ実行。送信済みフラグ列が空の行に限定して二重送信を防止。",
          updatedAt: "2026-04-07",
        },
        {
          id: "SCN-005",
          name: "決済Webhook受信 → LINE公式アカウントへ売上速報通知",
          trigger: "Webhook",
          action: "LINE通知",
          status: "移行候補",
          monthlyOps: 1500,
          frequency: "リアルタイム（決済発生ごと）",
          memo: "決済完了WebhookをGASのdoPost(e)で受信し、共有シークレット検証のうえ金額・プラン名をLINEへプッシュ通知。",
          updatedAt: "2026-04-09",
        },
        {
          id: "SCN-006",
          name: "多段階CRM同期＆請求書PDF自動発行フロー（外部SaaS 5連携）",
          trigger: "Webhook",
          action: "シート記録",
          status: "Make継続",
          monthlyOps: 200,
          frequency: "受注確定ごと",
          memo: "HubSpot・freee・Slack・Drive・メールの5サービスをまたぐ複雑な分岐処理。月間オペ数が少なく保守コスト面でMake枠を継続利用。",
          updatedAt: "2026-04-10",
        },
      ],
      recipes: [
        {
          id: "RCP-001",
          name: "Googleフォーム → Slack即時通知テンプレート",
          trigger: "フォーム送信",
          action: "Slack通知",
          sampleCode: [
            "function onFormSubmit(e) {",
            "  const props = PropertiesService.getScriptProperties();",
            '  const webhookUrl = props.getProperty("SLACK_WEBHOOK_URL");',
            "  const values = e && e.namedValues ? e.namedValues : {};",
            '  const text = "【新規フォーム受信】\\n" + JSON.stringify(values, null, 2);',
            "  UrlFetchApp.fetch(webhookUrl, {",
            '    method: "post",',
            '    contentType: "application/json",',
            "    payload: JSON.stringify({ text }),",
            "  });",
            "}",
          ].join("\n"),
        },
        {
          id: "RCP-002",
          name: "定期タイマー → スプレッドシート集計＆メール配信",
          trigger: "定期タイマー",
          action: "メール送信",
          sampleCode: [
            "function sendDailySummary() {",
            '  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("案件管理");',
            "  const rows = sheet.getDataRange().getValues().slice(1);",
            '  const openRows = rows.filter((r) => r[4] === "対応中");',
            "  if (openRows.length === 0) return;",
            '  const to = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL");',
            "  MailApp.sendEmail({",
            "    to,",
            '    subject: "【日次リマインド】未対応案件 " + openRows.length + "件",',
            '    body: openRows.map((r) => "・" + r[0] + "（担当: " + r[2] + "）").join("\\n"),',
            "  });",
            "}",
          ].join("\n"),
        },
        {
          id: "RCP-003",
          name: "外部Webhook受信（doPost） → シート記録＋LINE通知",
          trigger: "Webhook",
          action: "LINE通知",
          sampleCode: [
            "function doPost(e) {",
            '  const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");',
            '  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Webhookログ");',
            '  sheet.appendRow([new Date(), body.event || "unknown", JSON.stringify(body)]);',
            "  return ContentService",
            "    .createTextOutput(JSON.stringify({ ok: true }))",
            "    .setMimeType(ContentService.MimeType.JSON);",
            "}",
          ].join("\n"),
        },
      ],
      services: [
        {
          id: "SRV-001",
          name: "Slack",
          purpose: "営業・障害・問い合わせの即時通知先",
          authType: "Incoming Webhook",
        },
        {
          id: "SRV-002",
          name: "Google Workspace（Sheets / Gmail / Forms）",
          purpose: "データ台帳・フォーム受付・メール送受信の基盤",
          authType: "Google Apps Script 標準サービス",
        },
        {
          id: "SRV-003",
          name: "Chatwork",
          purpose: "社内定例リマインド・タスク期限通知",
          authType: "REST API（X-ChatWorkToken）",
        },
        {
          id: "SRV-004",
          name: "LINE Messaging API",
          purpose: "売上速報・担当者スマホへの即時アラート",
          authType: "REST API（Channel Access Token）",
        },
      ],
    }
  }

  // Application runtime state
  let state = loadInitialState()
  let activeTab = "list"
  let editingScenarioId = null
  let editingRecipeId = null
  let editingServiceId = null
  const expandedCodeIds = new Set()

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

  // DOM helpers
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
    const scenarios = Array.isArray(raw.scenarios)
      ? raw.scenarios.map((s, idx) => ({
          id: String(s.id || `SCN-${String(idx + 1).padStart(3, "0")}`),
          name: String(s.name || "名称未設定シナリオ"),
          trigger: TRIGGERS.includes(s.trigger) ? s.trigger : TRIGGERS[0],
          action: ACTIONS.includes(s.action) ? s.action : ACTIONS[0],
          status: STATUSES.includes(s.status) ? s.status : "移行候補",
          monthlyOps: Math.max(0, Number(s.monthlyOps) || 0),
          frequency: String(s.frequency || "都度実行"),
          memo: String(s.memo || ""),
          updatedAt: String(s.updatedAt || todayStr()),
        }))
      : []
    const recipes = Array.isArray(raw.recipes)
      ? raw.recipes.map((r, idx) => ({
          id: String(r.id || `RCP-${String(idx + 1).padStart(3, "0")}`),
          name: String(r.name || "名称未設定レシピ"),
          trigger: TRIGGERS.includes(r.trigger) ? r.trigger : TRIGGERS[0],
          action: ACTIONS.includes(r.action) ? r.action : ACTIONS[0],
          sampleCode: String(r.sampleCode || ""),
        }))
      : []
    const services = Array.isArray(raw.services)
      ? raw.services.map((srv, idx) => ({
          id: String(srv.id || `SRV-${String(idx + 1).padStart(3, "0")}`),
          name: String(srv.name || "名称未設定サービス"),
          purpose: String(srv.purpose || ""),
          authType: String(srv.authType || ""),
        }))
      : []
    return { scenarios, recipes, services }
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
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.scenarios)) {
        state = normalizeState(parsed)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        return true
      }
    } catch (_) {
      // File may not exist yet in the selected folder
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
        "ブラウザ内保存（localStorage）で稼働中（このブラウザはフォルダ直接保存に非対応）"
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      dataDetail.textContent =
        "ご利用中のブラウザは File System Access API に非対応のため、自動的にブラウザ内保存（localStorage）で稼働しています。別端末への持ち出しはJSONバックアップ機能をご利用ください。"
      return
    }

    if (folderConnected && directoryHandle) {
      bar.classList.add("is-connected")
      text.textContent = `フォルダ自動保存中：${directoryHandle.name} / ${FS_FILENAME}（ブラウザ内保存も併用）`
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.classList.remove("hidden")
      dataConnect.textContent = "保存フォルダを変更"
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (folderNeedsReconnect && directoryHandle) {
      bar.classList.add("is-reconnect")
      text.textContent = `フォルダ再接続待ち：${directoryHandle.name}（現在はブラウザ内保存で稼働中）`
      barConnect.classList.add("hidden")
      barReconnect.classList.remove("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.classList.remove("hidden")
      dataConnect.textContent = "別のフォルダを選ぶ"
      dataReconnect.classList.remove("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else {
      text.textContent =
        "ブラウザ内保存（localStorage）で稼働中（PC内フォルダへの自動保存も選択できます）"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.classList.remove("hidden")
      dataConnect.textContent = "保存フォルダを選ぶ"
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  async function initFolderHandle() {
    if (!fsSupported) {
      updateStorageUI()
      return
    }
    try {
      const savedHandle = await loadHandleFromDb()
      if (savedHandle) {
        directoryHandle = savedHandle
        const perm = await directoryHandle.queryPermission({ mode: "readwrite" })
        if (perm === "granted") {
          folderConnected = true
          folderNeedsReconnect = false
          const loaded = await tryReadStateFromFolder()
          if (loaded) renderAll()
        } else {
          folderConnected = false
          folderNeedsReconnect = true
        }
      }
    } catch (_) {
      directoryHandle = null
      folderConnected = false
      folderNeedsReconnect = false
    }
    updateStorageUI()
  }

  async function connectFolder() {
    if (!fsSupported) return
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      directoryHandle = handle
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(handle).catch(() => {})
      const loaded = await tryReadStateFromFolder()
      if (!loaded) {
        await writeStateToFolder()
      } else {
        renderAll()
      }
      updateStorageUI()
      showToast(`フォルダ「${handle.name}」と自動保存連携しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダの選択に失敗しました")
      }
    }
  }

  async function reconnectFolder() {
    if (!directoryHandle) return
    try {
      const perm = await directoryHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        updateStorageUI()
        showToast(`フォルダ「${directoryHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch (_) {
      showToast("フォルダの再接続に失敗しました")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "フォルダ自動保存の連携を解除して、ブラウザ内保存（localStorage）のみに戻しますか？\n※フォルダ内のファイル自体は削除されません。",
      )
    ) {
      return
    }
    directoryHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await deleteHandleFromDb().catch(() => {})
    updateStorageUI()
    showToast("フォルダ連携を解除しました")
  }

  // GAS / Webhook Code Generator
  function generateGasCode(scenario) {
    const name = sanitizeComment(scenario.name || "新規自動化シナリオ")
    const trigger = scenario.trigger || "フォーム送信"
    const action = scenario.action || "Slack通知"
    const frequency = sanitizeComment(scenario.frequency || "都度実行")
    const monthlyOps = formatNumber(scenario.monthlyOps || 0)
    const memo = sanitizeComment(scenario.memo || "条件メモ未入力")
    const nameLiteral = escapeJsString(scenario.name || "新規自動化シナリオ")

    const headerLines = [
      "/**",
      ` * シナリオ名: ${name}`,
      ` * フロー: ${trigger} → ${action}`,
      ` * 実行頻度: ${frequency}（月間想定: ${monthlyOps} ops）`,
      ` * 処理条件・メモ: ${memo}`,
      " * ※スクリプトプロパティにWebhook URLやAPIトークンを設定してテスト実行してください。",
      " */",
      "",
    ]

    let triggerCode = ""
    switch (trigger) {
      case "フォーム送信":
        triggerCode = [
          "// トリガー設定: スプレッドシート「フォーム送信時」に onFormSubmit を紐付け",
          "function onFormSubmit(e) {",
          "  const namedValues = (e && e.namedValues) || {};",
          "  const payload = {",
          `    scenario: "${nameLiteral}",`,
          '    trigger: "フォーム送信",',
          "    timestamp: new Date().toISOString(),",
          "    detail: JSON.stringify(namedValues),",
          "  };",
          "  dispatchAction(payload);",
          "}",
        ].join("\n")
        break
      case "定期タイマー":
        triggerCode = [
          "// トリガー設定: 時間主導型タイマー（日次・時間単位等）に runScheduledScenario を紐付け",
          "function runScheduledScenario() {",
          "  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();",
          "  const rows = sheet.getDataRange().getValues().slice(1);",
          "  // TODO: 業務条件に合わせて対象行を絞り込み",
          '  const targets = rows.filter((row) => row[0] !== "");',
          "  if (targets.length === 0) return;",
          "  const payload = {",
          `    scenario: "${nameLiteral}",`,
          '    trigger: "定期タイマー",',
          "    timestamp: new Date().toISOString(),",
          '    detail: "対象件数: " + targets.length + "件",',
          "  };",
          "  dispatchAction(payload);",
          "}",
        ].join("\n")
        break
      case "メール受信":
        triggerCode = [
          "// トリガー設定: 時間主導型（15分ごと等）に checkIncomingMails を紐付け",
          "function checkIncomingMails() {",
          '  const threads = GmailApp.search("is:unread newer_than:1d", 0, 20);',
          "  for (const thread of threads) {",
          "    const msg = thread.getMessages().pop();",
          "    const payload = {",
          `      scenario: "${nameLiteral}",`,
          '      trigger: "メール受信",',
          "      timestamp: msg.getDate().toISOString(),",
          '      detail: "件名: " + msg.getSubject() + " / 差出人: " + msg.getFrom(),',
          "    };",
          "    dispatchAction(payload);",
          "    msg.markRead();",
          "  }",
          "}",
        ].join("\n")
        break
      case "スプレッドシート更新":
        triggerCode = [
          "// トリガー設定: スプレッドシート「編集時」インストール型トリガーに onSheetEdit を紐付け",
          "function onSheetEdit(e) {",
          "  if (!e || !e.range) return;",
          "  const sheet = e.range.getSheet();",
          "  const editedValue = e.value || e.range.getValue();",
          "  // TODO: 対象シート名・対象列・特定ステータス値で条件分岐してください",
          "  const payload = {",
          `    scenario: "${nameLiteral}",`,
          '    trigger: "スプレッドシート更新",',
          "    timestamp: new Date().toISOString(),",
          '    detail: sheet.getName() + "!" + e.range.getA1Notation() + " = " + editedValue,',
          "  };",
          "  dispatchAction(payload);",
          "}",
        ].join("\n")
        break
      case "Webhook":
      default:
        triggerCode = [
          "// デプロイ設定: ウェブアプリとしてデプロイし、発行URLを外部サービスのWebhook送信先へ登録",
          "function doPost(e) {",
          "  const props = PropertiesService.getScriptProperties();",
          '  const expectedSecret = props.getProperty("WEBHOOK_SECRET");',
          '  const raw = (e && e.postData && e.postData.contents) || "{}";',
          "  const body = JSON.parse(raw);",
          "  if (expectedSecret && body.secret !== expectedSecret) {",
          '    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "unauthorized" }))',
          "      .setMimeType(ContentService.MimeType.JSON);",
          "  }",
          "  const payload = {",
          `    scenario: "${nameLiteral}",`,
          '    trigger: "Webhook",',
          "    timestamp: new Date().toISOString(),",
          "    detail: JSON.stringify(body),",
          "  };",
          "  dispatchAction(payload);",
          "  return ContentService.createTextOutput(JSON.stringify({ ok: true }))",
          "    .setMimeType(ContentService.MimeType.JSON);",
          "}",
        ].join("\n")
        break
    }

    let actionCode = ""
    switch (action) {
      case "Slack通知":
        actionCode = [
          "function dispatchAction(payload) {",
          '  const webhookUrl = PropertiesService.getScriptProperties().getProperty("SLACK_WEBHOOK_URL");',
          '  if (!webhookUrl) throw new Error("SLACK_WEBHOOK_URL が未設定です");',
          '  const text = "[" + payload.scenario + "]\\nトリガー: " + payload.trigger + "\\n内容: " + payload.detail;',
          "  UrlFetchApp.fetch(webhookUrl, {",
          '    method: "post",',
          '    contentType: "application/json",',
          "    payload: JSON.stringify({ text }),",
          "  });",
          "}",
        ].join("\n")
        break
      case "メール送信":
        actionCode = [
          "function dispatchAction(payload) {",
          '  const to = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL");',
          '  if (!to) throw new Error("NOTIFY_EMAIL が未設定です");',
          "  MailApp.sendEmail({",
          "    to,",
          '    subject: "【自動通知】" + payload.scenario,',
          '    body: "トリガー: " + payload.trigger + "\\n時刻: " + payload.timestamp + "\\n内容: " + payload.detail,',
          "  });",
          "}",
        ].join("\n")
        break
      case "シート記録":
        actionCode = [
          "function dispatchAction(payload) {",
          "  const ss = SpreadsheetApp.getActiveSpreadsheet();",
          '  const sheet = ss.getSheetByName("連携ログ") || ss.insertSheet("連携ログ");',
          "  sheet.appendRow([payload.timestamp, payload.scenario, payload.trigger, payload.detail]);",
          "}",
        ].join("\n")
        break
      case "LINE通知":
        actionCode = [
          "function dispatchAction(payload) {",
          "  const props = PropertiesService.getScriptProperties();",
          '  const token = props.getProperty("LINE_CHANNEL_ACCESS_TOKEN");',
          '  const to = props.getProperty("LINE_TO_ID");',
          '  if (!token || !to) throw new Error("LINE_CHANNEL_ACCESS_TOKEN / LINE_TO_ID が未設定です");',
          '  const text = "[" + payload.scenario + "]\\n" + payload.detail;',
          '  UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {',
          '    method: "post",',
          '    contentType: "application/json",',
          '    headers: { Authorization: "Bearer " + token },',
          '    payload: JSON.stringify({ to, messages: [{ type: "text", text }] }),',
          "  });",
          "}",
        ].join("\n")
        break
      case "Chatwork通知":
      default:
        actionCode = [
          "function dispatchAction(payload) {",
          "  const props = PropertiesService.getScriptProperties();",
          '  const token = props.getProperty("CHATWORK_API_TOKEN");',
          '  const roomId = props.getProperty("CHATWORK_ROOM_ID");',
          '  if (!token || !roomId) throw new Error("CHATWORK_API_TOKEN / CHATWORK_ROOM_ID が未設定です");',
          '  const body = "[info][title]" + payload.scenario + "[/title]" + payload.detail + "[/info]";',
          '  UrlFetchApp.fetch("https://api.chatwork.com/v2/rooms/" + roomId + "/messages", {',
          '    method: "post",',
          '    headers: { "X-ChatWorkToken": token },',
          "    payload: { body },",
          "  });",
          "}",
        ].join("\n")
        break
    }

    return [...headerLines, triggerCode, "", actionCode].join("\n")
  }

  // Tab navigation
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

  // Render Tab 1: KPIs, Chips, Scenario List
  function renderKpis() {
    const total = state.scenarios.length
    const totalOps = state.scenarios.reduce((acc, s) => acc + (Number(s.monthlyOps) || 0), 0)
    const migrated = state.scenarios.filter((s) => s.status === "GAS移行済").length
    const savedOps = state.scenarios
      .filter((s) => s.status === "GAS移行済" || s.status === "移行候補")
      .reduce((acc, s) => acc + (Number(s.monthlyOps) || 0), 0)

    $("kpiTotalScenarios").textContent = `${formatNumber(total)} 件`
    $("kpiTotalOps").textContent = `${formatNumber(totalOps)} ops/月`
    $("kpiMigratedCount").textContent = `${formatNumber(migrated)} 件`
    $("kpiSavedOps").textContent = `${formatNumber(savedOps)} ops/月`
  }

  function renderStatusChips() {
    const counts = { "": state.scenarios.length }
    for (const st of STATUSES) {
      counts[st] = state.scenarios.filter((s) => s.status === st).length
    }
    const items = [
      { value: "", label: `すべて (${counts[""]})`, dot: "" },
      ...STATUSES.map((st) => ({
        value: st,
        label: `${st} (${counts[st]})`,
        dot: STATUS_META[st].dotColor,
      })),
    ]

    $("statusChips").innerHTML = items
      .map((item) => {
        const activeClass = filters.status === item.value ? " active" : ""
        const dotHtml = item.dot
          ? `<span class="chip-dot" style="background:${item.dot}"></span>`
          : ""
        return `<button type="button" class="chip-btn${activeClass}" data-chip-status="${escapeHtml(item.value)}">${dotHtml}${escapeHtml(item.label)}</button>`
      })
      .join("")
  }

  function getFilteredScenarios() {
    const q = filters.query.trim().toLowerCase()
    return state.scenarios.filter((s) => {
      if (filters.trigger && s.trigger !== filters.trigger) return false
      if (filters.status && s.status !== filters.status) return false
      if (q) {
        const hay = [s.id, s.name, s.trigger, s.action, s.status, s.frequency, s.memo]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  function renderScenarioList() {
    const container = $("scenarioList")
    const filtered = getFilteredScenarios()

    if (state.scenarios.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されている自動化シナリオはまだ0件です。</p>
          <div class="btn-row" style="justify-content:center">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">
              ＋ シナリオを新規登録する
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="seed">
              サンプルデータを復元する
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>現在の検索・絞り込み条件に一致するシナリオがありません。</p>
          <button type="button" class="btn btn-sm" data-empty-action="reset-filters">
            絞り込み条件をリセット
          </button>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((s) => {
        const meta = STATUS_META[s.status] || STATUS_META["移行候補"]
        const isExpanded = expandedCodeIds.has(s.id)
        const generatedCode = generateGasCode(s)
        const statusOptions = STATUSES.map(
          (st) =>
            `<option value="${escapeHtml(st)}"${s.status === st ? " selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="record-card ${meta.cardClass}" data-scenario-id="${escapeHtml(s.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(s.id)} ・ 更新: ${escapeHtml(s.updatedAt)}</div>
                <h3 class="record-title">${escapeHtml(s.name)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${meta.badgeClass}">${escapeHtml(s.status)}</span>
                <span class="badge badge-flow">${escapeHtml(s.trigger)} → ${escapeHtml(s.action)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">トリガー</span>
                <span class="meta-value">${escapeHtml(s.trigger)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">アクション先</span>
                <span class="meta-value">${escapeHtml(s.action)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">月間想定オペ数</span>
                <span class="meta-value">${formatNumber(s.monthlyOps)} ops/月</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">実行頻度</span>
                <span class="meta-value">${escapeHtml(s.frequency)}</span>
              </div>
            </div>

            ${s.memo ? `<div class="record-memo">${escapeHtml(s.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="meta-label" for="qs-${escapeHtml(s.id)}">ステータス変更</label>
                <select
                  id="qs-${escapeHtml(s.id)}"
                  class="quick-status-select"
                  data-action="quick-status"
                  data-id="${escapeHtml(s.id)}"
                >
                  ${statusOptions}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="copy-code"
                  data-id="${escapeHtml(s.id)}"
                >
                  GASコードをコピー
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  data-action="toggle-code"
                  data-id="${escapeHtml(s.id)}"
                >
                  ${isExpanded ? "コードを閉じる" : "コードプレビュー"}
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  data-action="edit"
                  data-id="${escapeHtml(s.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete"
                  data-id="${escapeHtml(s.id)}"
                >
                  削除
                </button>
              </div>
            </div>

            ${
              isExpanded
                ? `
              <div class="code-preview-wrap">
                <div class="code-preview-header">
                  <span>${escapeHtml(s.id)}_Code.gs</span>
                  <span>${escapeHtml(s.trigger)} → ${escapeHtml(s.action)}</span>
                </div>
                <pre class="code-preview-pre"><code>${escapeHtml(generatedCode)}</code></pre>
              </div>
            `
                : ""
            }
          </article>
        `
      })
      .join("")
  }

  // Render Tab 2: Form & Live Code Preview
  function renderRecipeDropdown() {
    const select = $("applyRecipeSelect")
    const current = select.value
    const options = [
      `<option value="">（定番レシピから選択：${state.recipes.length}件）</option>`,
      ...state.recipes.map(
        (r) =>
          `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}（${escapeHtml(r.trigger)} → ${escapeHtml(r.action)}）</option>`,
      ),
    ]
    select.innerHTML = options.join("")
    if (state.recipes.some((r) => r.id === current)) {
      select.value = current
    }
  }

  function getFormDraftScenario() {
    return {
      name: $("scenarioName").value.trim(),
      trigger: $("scenarioTrigger").value,
      action: $("scenarioAction").value,
      status: $("scenarioStatus").value,
      monthlyOps: Math.max(0, Number($("scenarioMonthlyOps").value) || 0),
      frequency: $("scenarioFrequency").value.trim(),
      memo: $("scenarioMemo").value.trim(),
    }
  }

  function updateLiveCodePreview() {
    const draft = getFormDraftScenario()
    const code = generateGasCode(draft)
    $("liveGeneratedCode").textContent = code
    $("liveCodeSummary").textContent = `${draft.trigger} → ${draft.action}`
    $("liveCodeFilename").textContent =
      draft.trigger === "Webhook"
        ? "Webhook_doPost.gs（Google Apps Script）"
        : "Code.gs（Google Apps Script）"
  }

  function resetScenarioForm() {
    editingScenarioId = null
    $("scenarioId").value = ""
    $("scenarioForm").reset()
    $("scenarioTrigger").value = "フォーム送信"
    $("scenarioAction").value = "Slack通知"
    $("scenarioStatus").value = "移行候補"
    $("scenarioMonthlyOps").value = "500"
    $("formTitle").textContent = "新規自動化シナリオの登録"
    $("scenarioSubmitBtn").textContent = "シナリオを登録する"
    $("scenarioEditBanner").classList.add("hidden")
    updateLiveCodePreview()
  }

  function startEditScenario(id) {
    const target = state.scenarios.find((s) => s.id === id)
    if (!target) return
    editingScenarioId = target.id
    $("scenarioId").value = target.id
    $("scenarioName").value = target.name
    $("scenarioTrigger").value = target.trigger
    $("scenarioAction").value = target.action
    $("scenarioStatus").value = target.status
    $("scenarioMonthlyOps").value = String(target.monthlyOps)
    $("scenarioFrequency").value = target.frequency
    $("scenarioMemo").value = target.memo

    $("formTitle").textContent = `シナリオの編集（${target.id}）`
    $("scenarioSubmitBtn").textContent = "変更を保存する"
    $("scenarioEditBannerText").textContent = `編集中: ${target.id}「${target.name}」`
    $("scenarioEditBanner").classList.remove("hidden")

    switchTab("form")
    updateLiveCodePreview()
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Render Tab 3: Master (Recipes & Services)
  function renderRecipeList() {
    const container = $("recipeList")
    if (state.recipes.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>定番連携レシピは0件です。下のフォームから追加できます。</p></div>`
      return
    }

    container.innerHTML = state.recipes
      .map(
        (r) => `
      <div class="master-item">
        <div class="master-item-top">
          <div class="master-info">
            <span class="master-name">${escapeHtml(r.name)}</span>
            <span class="badge badge-flow" style="align-self:flex-start">${escapeHtml(r.trigger)} → ${escapeHtml(r.action)}</span>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary btn-sm" data-recipe-action="apply" data-id="${escapeHtml(r.id)}">
              フォームへ適用
            </button>
            <button type="button" class="btn btn-sm" data-recipe-action="copy" data-id="${escapeHtml(r.id)}">
              コピー
            </button>
            <button type="button" class="btn btn-sm" data-recipe-action="edit" data-id="${escapeHtml(r.id)}">
              編集
            </button>
            <button type="button" class="btn btn-danger btn-sm" data-recipe-action="delete" data-id="${escapeHtml(r.id)}">
              削除
            </button>
          </div>
        </div>
        <div class="code-preview-wrap" style="margin-top:4px">
          <pre class="code-preview-pre" style="max-height:160px"><code>${escapeHtml(r.sampleCode)}</code></pre>
        </div>
      </div>
    `,
      )
      .join("")
  }

  function resetRecipeForm() {
    editingRecipeId = null
    $("recipeId").value = ""
    $("recipeForm").reset()
    $("recipeTrigger").value = "フォーム送信"
    $("recipeAction").value = "Slack通知"
    $("recipeSubmitBtn").textContent = "レシピを追加"
    $("recipeEditBanner").classList.add("hidden")
  }

  function startEditRecipe(id) {
    const target = state.recipes.find((r) => r.id === id)
    if (!target) return
    editingRecipeId = target.id
    $("recipeId").value = target.id
    $("recipeName").value = target.name
    $("recipeTrigger").value = target.trigger
    $("recipeAction").value = target.action
    $("recipeCode").value = target.sampleCode
    $("recipeSubmitBtn").textContent = "レシピを更新"
    $("recipeEditBannerText").textContent = `レシピ編集中: ${target.name}`
    $("recipeEditBanner").classList.remove("hidden")
  }

  function renderServiceList() {
    const container = $("serviceList")
    if (state.services.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>接続先サービスメモは0件です。下のフォームから追加できます。</p></div>`
      return
    }

    container.innerHTML = state.services
      .map(
        (srv) => `
      <div class="master-item">
        <div class="master-item-top">
          <div class="master-info">
            <span class="master-name">${escapeHtml(srv.name)}</span>
            <span class="badge badge-flow" style="align-self:flex-start">${escapeHtml(srv.authType)}</span>
            <span class="master-desc">${escapeHtml(srv.purpose)}</span>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-service-action="edit" data-id="${escapeHtml(srv.id)}">
              編集
            </button>
            <button type="button" class="btn btn-danger btn-sm" data-service-action="delete" data-id="${escapeHtml(srv.id)}">
              削除
            </button>
          </div>
        </div>
      </div>
    `,
      )
      .join("")
  }

  function resetServiceForm() {
    editingServiceId = null
    $("serviceId").value = ""
    $("serviceForm").reset()
    $("serviceSubmitBtn").textContent = "サービスを追加"
    $("serviceEditBanner").classList.add("hidden")
  }

  function startEditService(id) {
    const target = state.services.find((srv) => srv.id === id)
    if (!target) return
    editingServiceId = target.id
    $("serviceId").value = target.id
    $("serviceName").value = target.name
    $("servicePurpose").value = target.purpose
    $("serviceAuthType").value = target.authType
    $("serviceSubmitBtn").textContent = "サービスを更新"
    $("serviceEditBannerText").textContent = `サービス編集中: ${target.name}`
    $("serviceEditBanner").classList.remove("hidden")
  }

  function applyRecipeToForm(recipeId) {
    const recipe = state.recipes.find((r) => r.id === recipeId)
    if (!recipe) {
      showToast("適用するレシピを選択してください")
      return
    }
    $("scenarioTrigger").value = recipe.trigger
    $("scenarioAction").value = recipe.action
    if (!$("scenarioName").value.trim()) {
      $("scenarioName").value = recipe.name
    }
    if (!$("scenarioFrequency").value.trim()) {
      $("scenarioFrequency").value =
        recipe.trigger === "定期タイマー" ? "毎日 9:00" : "リアルタイム（発生ごと）"
    }
    switchTab("form")
    updateLiveCodePreview()
    showToast(`レシピ「${recipe.name}」の条件をフォームに反映しました`)
  }

  // Data Export / Import / Reset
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

  function csvCell(value) {
    const str = String(value ?? "")
    return `"${str.replace(/"/g, '""')}"`
  }

  function exportCsv() {
    const headers = [
      "ID",
      "シナリオ名",
      "トリガー",
      "アクション先",
      "ステータス",
      "月間想定オペレーション数",
      "実行頻度",
      "処理条件・メモ",
      "更新日",
    ]
    const rows = state.scenarios.map((s) =>
      [s.id, s.name, s.trigger, s.action, s.status, s.monthlyOps, s.frequency, s.memo, s.updatedAt]
        .map(csvCell)
        .join(","),
    )
    const csv = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    downloadFile(`make-daitai-scenarios-${compactDateStr()}.csv`, csv, "text/csv;charset=utf-8")
    showToast(`シナリオ ${state.scenarios.length}件をUTF-8 BOM付CSVで出力しました`)
  }

  function exportJson() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...state,
    }
    downloadFile(
      `make-daitai-backup-${compactDateStr()}.json`,
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました")
  }

  function handleImportJson(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.scenarios)) {
          showToast("有効なバックアップJSON形式ではありません")
          return
        }
        if (
          !window.confirm(
            `JSONファイル「${file.name}」の内容で現在の全データを上書き復元しますか？`,
          )
        ) {
          return
        }
        state = normalizeState(parsed)
        expandedCodeIds.clear()
        resetFilters()
        resetScenarioForm()
        resetRecipeForm()
        resetServiceForm()
        persistState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました")
      } catch (_) {
        showToast("JSONの読み込みに失敗しました。ファイル形式を確認してください。")
      }
    }
    reader.readAsText(file, "UTF-8")
  }

  function reseedSampleData() {
    if (
      !window.confirm(
        "現在のデータをサンプルデータ（シナリオ6件・レシピ3件・サービス4件）で上書き復元しますか？",
      )
    ) {
      return
    }
    state = createSeedState()
    expandedCodeIds.clear()
    resetFilters()
    resetScenarioForm()
    resetRecipeForm()
    resetServiceForm()
    persistState()
    renderAll()
    showToast("サンプルデータを復元しました")
  }

  function resetAllData() {
    if (
      !window.confirm(
        "登録中のシナリオ・定番レシピ・接続先サービスメモをすべて0件に初期化します。\nこの操作は元に戻せません。実行しますか？",
      )
    ) {
      return
    }
    state = { scenarios: [], recipes: [], services: [] }
    expandedCodeIds.clear()
    resetFilters()
    resetScenarioForm()
    resetRecipeForm()
    resetServiceForm()
    persistState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  function resetFilters() {
    filters.query = ""
    filters.trigger = ""
    filters.status = ""
    $("searchInput").value = ""
    $("filterTrigger").value = ""
    $("filterStatus").value = ""
  }

  function renderAll() {
    renderKpis()
    renderStatusChips()
    renderScenarioList()
    renderRecipeDropdown()
    renderRecipeList()
    renderServiceList()
    updateLiveCodePreview()
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header CTA
    $("headerNewScenarioBtn").addEventListener("click", () => {
      resetScenarioForm()
      switchTab("form")
      $("scenarioName").focus()
    })

    // Storage bar & Data folder buttons
    $("barConnectFolderBtn").addEventListener("click", connectFolder)
    $("barReconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("barDisconnectFolderBtn").addEventListener("click", disconnectFolder)
    $("dataConnectFolderBtn").addEventListener("click", connectFolder)
    $("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("dataDisconnectFolderBtn").addEventListener("click", disconnectFolder)
    $("dataSaveFolderNowBtn").addEventListener("click", async () => {
      try {
        await writeStateToFolder()
        showToast(`フォルダへ ${FS_FILENAME} を保存しました`)
      } catch (_) {
        showToast("フォルダへの保存に失敗しました")
      }
    })

    // Filters
    $("searchInput").addEventListener("input", (e) => {
      filters.query = e.target.value
      renderScenarioList()
    })
    $("filterTrigger").addEventListener("change", (e) => {
      filters.trigger = e.target.value
      renderScenarioList()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderStatusChips()
      renderScenarioList()
    })
    $("resetFiltersBtn").addEventListener("click", () => {
      resetFilters()
      renderStatusChips()
      renderScenarioList()
    })

    $("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      $("filterStatus").value = filters.status
      renderStatusChips()
      renderScenarioList()
    })

    // Scenario List actions
    $("scenarioList").addEventListener("click", (e) => {
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const act = emptyBtn.dataset.emptyAction
        if (act === "new") {
          resetScenarioForm()
          switchTab("form")
        } else if (act === "seed") {
          reseedSampleData()
        } else if (act === "reset-filters") {
          resetFilters()
          renderStatusChips()
          renderScenarioList()
        }
        return
      }

      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const target = state.scenarios.find((s) => s.id === id)
      if (!target) return

      if (action === "copy-code") {
        copyText(generateGasCode(target), `「${target.name}」のGASコードをコピーしました`)
      } else if (action === "toggle-code") {
        if (expandedCodeIds.has(id)) {
          expandedCodeIds.delete(id)
        } else {
          expandedCodeIds.add(id)
        }
        renderScenarioList()
      } else if (action === "edit") {
        startEditScenario(id)
      } else if (action === "delete") {
        if (!window.confirm(`シナリオ「${target.name}」を削除しますか？`)) return
        state.scenarios = state.scenarios.filter((s) => s.id !== id)
        expandedCodeIds.delete(id)
        if (editingScenarioId === id) {
          resetScenarioForm()
        }
        persistState()
        renderAll()
        showToast(`シナリオ「${target.name}」を削除しました`)
      }
    })

    $("scenarioList").addEventListener("change", (e) => {
      const sel = e.target.closest('[data-action="quick-status"]')
      if (!sel) return
      const id = sel.dataset.id
      const target = state.scenarios.find((s) => s.id === id)
      if (!target) return
      target.status = sel.value
      target.updatedAt = todayStr()
      persistState()
      renderKpis()
      renderStatusChips()
      renderScenarioList()
      showToast(`「${target.name}」を「${target.status}」へ更新しました`)
    })

    // Scenario Form
    ;[
      "scenarioName",
      "scenarioTrigger",
      "scenarioAction",
      "scenarioStatus",
      "scenarioMonthlyOps",
      "scenarioFrequency",
      "scenarioMemo",
    ].forEach((fieldId) => {
      $(fieldId).addEventListener("input", updateLiveCodePreview)
      $(fieldId).addEventListener("change", updateLiveCodePreview)
    })

    $("applyRecipeBtn").addEventListener("click", () => {
      applyRecipeToForm($("applyRecipeSelect").value)
    })

    $("cancelScenarioEditBtn").addEventListener("click", () => {
      resetScenarioForm()
      showToast("編集をキャンセルしました")
    })

    $("scenarioResetBtn").addEventListener("click", () => {
      resetScenarioForm()
    })

    $("copyLiveCodeBtn").addEventListener("click", () => {
      copyText($("liveGeneratedCode").textContent, "生成されたGASコードをコピーしました")
    })

    $("scenarioForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const draft = getFormDraftScenario()
      if (!draft.name) {
        showToast("シナリオ名を入力してください")
        $("scenarioName").focus()
        return
      }
      if (!draft.frequency) {
        showToast("実行頻度を入力してください")
        $("scenarioFrequency").focus()
        return
      }

      if (editingScenarioId) {
        const target = state.scenarios.find((s) => s.id === editingScenarioId)
        if (target) {
          Object.assign(target, draft, { updatedAt: todayStr() })
          persistState()
          resetScenarioForm()
          renderAll()
          switchTab("list")
          showToast(`シナリオ「${target.name}」を更新しました`)
          return
        }
      }

      const created = {
        id: nextId("SCN", state.scenarios),
        ...draft,
        updatedAt: todayStr(),
      }
      state.scenarios.unshift(created)
      persistState()
      resetScenarioForm()
      renderAll()
      switchTab("list")
      showToast(`シナリオ「${created.name}」を登録しました`)
    })

    // Master: Recipes CRUD
    $("recipeList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-recipe-action]")
      if (!btn) return
      const id = btn.dataset.id
      const act = btn.dataset.recipeAction
      const target = state.recipes.find((r) => r.id === id)
      if (!target) return

      if (act === "apply") {
        applyRecipeToForm(id)
      } else if (act === "copy") {
        copyText(target.sampleCode, `レシピ「${target.name}」のコードをコピーしました`)
      } else if (act === "edit") {
        startEditRecipe(id)
      } else if (act === "delete") {
        if (!window.confirm(`定番連携レシピ「${target.name}」を削除しますか？`)) return
        state.recipes = state.recipes.filter((r) => r.id !== id)
        if (editingRecipeId === id) resetRecipeForm()
        persistState()
        renderRecipeList()
        renderRecipeDropdown()
        showToast(`レシピ「${target.name}」を削除しました`)
      }
    })

    $("cancelRecipeEditBtn").addEventListener("click", resetRecipeForm)
    $("recipeResetBtn").addEventListener("click", resetRecipeForm)

    $("recipeForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("recipeName").value.trim()
      const trigger = $("recipeTrigger").value
      const action = $("recipeAction").value
      const sampleCode = $("recipeCode").value.trim()

      if (!name || !sampleCode) {
        showToast("レシピ名とサンプルGASコードを入力してください")
        return
      }

      if (editingRecipeId) {
        const target = state.recipes.find((r) => r.id === editingRecipeId)
        if (target) {
          target.name = name
          target.trigger = trigger
          target.action = action
          target.sampleCode = sampleCode
          persistState()
          resetRecipeForm()
          renderRecipeList()
          renderRecipeDropdown()
          showToast(`レシピ「${name}」を更新しました`)
          return
        }
      }

      state.recipes.push({
        id: nextId("RCP", state.recipes),
        name,
        trigger,
        action,
        sampleCode,
      })
      persistState()
      resetRecipeForm()
      renderRecipeList()
      renderRecipeDropdown()
      showToast(`レシピ「${name}」を追加しました`)
    })

    // Master: Services CRUD
    $("serviceList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-service-action]")
      if (!btn) return
      const id = btn.dataset.id
      const act = btn.dataset.serviceAction
      const target = state.services.find((srv) => srv.id === id)
      if (!target) return

      if (act === "edit") {
        startEditService(id)
      } else if (act === "delete") {
        if (!window.confirm(`接続先サービスメモ「${target.name}」を削除しますか？`)) return
        state.services = state.services.filter((srv) => srv.id !== id)
        if (editingServiceId === id) resetServiceForm()
        persistState()
        renderServiceList()
        showToast(`サービス「${target.name}」を削除しました`)
      }
    })

    $("cancelServiceEditBtn").addEventListener("click", resetServiceForm)
    $("serviceResetBtn").addEventListener("click", resetServiceForm)

    $("serviceForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("serviceName").value.trim()
      const purpose = $("servicePurpose").value.trim()
      const authType = $("serviceAuthType").value.trim()

      if (!name || !purpose || !authType) {
        showToast("サービス名・用途・API/Webhook種別をすべて入力してください")
        return
      }

      if (editingServiceId) {
        const target = state.services.find((srv) => srv.id === editingServiceId)
        if (target) {
          target.name = name
          target.purpose = purpose
          target.authType = authType
          persistState()
          resetServiceForm()
          renderServiceList()
          showToast(`サービス「${name}」を更新しました`)
          return
        }
      }

      state.services.push({
        id: nextId("SRV", state.services),
        name,
        purpose,
        authType,
      })
      persistState()
      resetServiceForm()
      renderServiceList()
      showToast(`サービス「${name}」を追加しました`)
    })

    // Data tab actions
    $("exportCsvBtn").addEventListener("click", exportCsv)
    $("exportJsonBtn").addEventListener("click", exportJson)
    $("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      handleImportJson(file)
      e.target.value = ""
    })
    $("reseedSampleBtn").addEventListener("click", reseedSampleData)
    $("resetAllDataBtn").addEventListener("click", resetAllData)
  }

  // Boot
  bindEvents()
  renderAll()
  initFolderHandle()
})()
