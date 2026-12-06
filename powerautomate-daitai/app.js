;(() => {
  "use strict"

  const STORAGE_KEY = "powerautomate-daitai-state-v1"
  const FS_DB_NAME = "powerautomate-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const FS_FILENAME = "powerautomate-daitai-data.json"

  const TRIGGERS = ["フォーム送信", "定期タイマー", "メール受信", "シート・Excel更新", "Webhook"]
  const ACTIONS = ["Teams通知", "メール送信", "シート記録", "Slack通知", "Chatwork通知"]
  const STATUSES = ["自作移行済", "移行候補", "PA継続"]

  const STATUS_META = {
    自作移行済: { cardClass: "status-migrated", badgeClass: "badge-migrated" },
    移行候補: { cardClass: "status-candidate", badgeClass: "badge-candidate" },
    PA継続: { cardClass: "status-keep", badgeClass: "badge-keep" },
  }

  const RECIPES = [
    {
      id: "RCP-01",
      name: "申請フォーム送信 → Teams承認チャンネル即時通知",
      trigger: "フォーム送信",
      action: "Teams通知",
      frequency: "リアルタイム（送信ごと）",
      monthlyRuns: 320,
      memo: "申請者・種別・金額を整形し、Microsoft Teams Workflows Webhookへ通知する標準テンプレート。",
    },
    {
      id: "RCP-02",
      name: "毎営業日8:30 勤怠・日報未提出チェック → リマインド通知",
      trigger: "定期タイマー",
      action: "Teams通知",
      frequency: "毎営業日 8:30",
      monthlyRuns: 22,
      memo: "管理表で前営業日の提出欄が空のメンバーを抽出し、対象者へリマインド送信。",
    },
    {
      id: "RCP-03",
      name: "請求書メール受信 → 添付PDF保存＆経理台帳シートへ記帳",
      trigger: "メール受信",
      action: "シート記録",
      frequency: "15分ごと",
      monthlyRuns: 180,
      memo: "件名に「請求書」を含む未読メールから差出人・件名・添付名を台帳シートへ転記。",
    },
  ]

  function createSeedState() {
    return {
      flows: [
        {
          id: "PAF-001",
          name: "社内稟議・経費申請フォーム受付 → Teams承認チャンネル即時通知",
          trigger: "フォーム送信",
          action: "Teams通知",
          status: "自作移行済",
          monthlyRuns: 340,
          frequency: "リアルタイム（送信ごと）",
          owner: "総務部・佐藤",
          memo: "フォーム送信トリガーからTeams Workflows WebhookへJSON通知。Power Automateプレミアム枠を不要化。",
          updatedAt: "2026-04-02",
        },
        {
          id: "PAF-002",
          name: "毎朝8:30 勤怠・日報未提出チェック → Teams＆担当者メール通知",
          trigger: "定期タイマー",
          action: "Teams通知",
          status: "自作移行済",
          monthlyRuns: 22,
          frequency: "毎営業日 8:30",
          owner: "人事総務・高橋",
          memo: "前営業日の日報シートが空欄の社員だけを抽出し、課長チャンネルと本人へ自動リマインド。",
          updatedAt: "2026-04-04",
        },
        {
          id: "PAF-003",
          name: "取引先からの請求書PDFメール受信 → 経理台帳シートへ自動記帳",
          trigger: "メール受信",
          action: "シート記録",
          status: "移行候補",
          monthlyRuns: 210,
          frequency: "15分ごと",
          owner: "経理部・田中",
          memo: "件名に「請求書」を含む未読メールを検出し、受信日・取引先・添付ファイル名を台帳へ転記。",
          updatedAt: "2026-04-06",
        },
        {
          id: "PAF-004",
          name: "発注台帳ステータス「承認済」更新 → 取引先へ発注確定メール送信",
          trigger: "シート・Excel更新",
          action: "メール送信",
          status: "自作移行済",
          monthlyRuns: 150,
          frequency: "シート編集時（即時）",
          owner: "購買部・鈴木",
          memo: "G列が「承認済」かつ送信済フラグが空の行のみ実行。二重送信防止チェックを実装済。",
          updatedAt: "2026-04-07",
        },
        {
          id: "PAF-005",
          name: "Web商談予約Webhook受信 → 営業Slack＆カレンダー台帳へ即時登録",
          trigger: "Webhook",
          action: "Slack通知",
          status: "移行候補",
          monthlyRuns: 480,
          frequency: "リアルタイム（予約ごと）",
          owner: "営業企画・伊藤",
          memo: "Power AutomateのHTTPプレミアムコネクタ課金を回避するため、GAS doPost(e)へ移行予定。",
          updatedAt: "2026-04-09",
        },
        {
          id: "PAF-006",
          name: "基幹ERP・SharePoint多段承認＆デスクトップRPA転記フロー",
          trigger: "Webhook",
          action: "シート記録",
          status: "PA継続",
          monthlyRuns: 95,
          frequency: "受注確定ごと",
          owner: "情シス・中村",
          memo: "オンプレミス基幹端末へのGUI操作（Power Automate for desktop）を含むため現行継続が最適。",
          updatedAt: "2026-04-10",
        },
      ],
      logs: [
        {
          id: "LOG-006",
          flowId: "PAF-001",
          flowName: "社内稟議・経費申請フォーム受付 → Teams承認チャンネル即時通知",
          result: "成功",
          durationMs: 380,
          timestamp: "2026-04-10 14:22",
          message: "経費申請（営業部・鈴木 / 24,800円）をTeams承認チャンネルへ通知完了。",
        },
        {
          id: "LOG-005",
          flowId: "PAF-003",
          flowName: "取引先からの請求書PDFメール受信 → 経理台帳シートへ自動記帳",
          result: "成功",
          durationMs: 1120,
          timestamp: "2026-04-10 11:15",
          message: "未読メール3件を処理し、経理台帳へ追記・処理済ラベルを付与。",
        },
        {
          id: "LOG-004",
          flowId: "PAF-002",
          flowName: "毎朝8:30 勤怠・日報未提出チェック → Teams＆担当者メール通知",
          result: "成功",
          durationMs: 540,
          timestamp: "2026-04-10 08:30",
          message: "未提出者2名を検出し、リマインド通知を送信。",
        },
        {
          id: "LOG-003",
          flowId: "PAF-005",
          flowName: "Web商談予約Webhook受信 → 営業Slack＆カレンダー台帳へ即時登録",
          result: "警告",
          durationMs: 1850,
          timestamp: "2026-04-09 17:48",
          message: "電話番号フィールドが空のためデフォルト値で補完し、Slack通知は完了。",
        },
        {
          id: "LOG-002",
          flowId: "PAF-004",
          flowName: "発注台帳ステータス「承認済」更新 → 取引先へ発注確定メール送信",
          result: "成功",
          durationMs: 410,
          timestamp: "2026-04-09 15:05",
          message: "発注番号 PO-2026-0412 の確定メールを送信し、送信済フラグを更新。",
        },
        {
          id: "LOG-001",
          flowId: "PAF-003",
          flowName: "取引先からの請求書PDFメール受信 → 経理台帳シートへ自動記帳",
          result: "エラー",
          durationMs: 2400,
          timestamp: "2026-04-08 16:30",
          message: "添付ファイルサイズが上限超過のためスキップ。手動確認キューへ記録。",
        },
      ],
      connectors: [
        {
          id: "CON-001",
          name: "Microsoft Teams",
          purpose: "承認依頼・勤怠リマインド・障害通知",
          authType: "Workflows Incoming Webhook URL",
        },
        {
          id: "CON-002",
          name: "Google Workspace（Sheets / Gmail / Forms）",
          purpose: "代替自動化基盤・台帳管理・メール送信",
          authType: "Google Apps Script 標準サービス",
        },
        {
          id: "CON-003",
          name: "Slack",
          purpose: "営業チームへのWeb予約・問い合わせ即時通知",
          authType: "Incoming Webhook（スクリプトプロパティ管理）",
        },
        {
          id: "CON-004",
          name: "Chatwork",
          purpose: "協力会社・社内グループへの定例通知",
          authType: "REST API（X-ChatWorkToken）",
        },
      ],
    }
  }

  let state = loadInitialState()
  let activeTab = "list"
  let editingFlowId = null
  let editingConnectorId = null
  const expandedCodeIds = new Set()

  const filters = { query: "", trigger: "", status: "" }
  let logFilterStatus = ""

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

  function escapeJsString(str) {
    return String(str ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\r?\n/g, "\\n")
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10)
  }

  function nowTimestampStr() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  function nextId(prefix, items) {
    let maxNum = 0
    for (const item of items) {
      const m = String(item.id || "").match(/(\d+)$/)
      if (m) maxNum = Math.max(maxNum, Number(m[1]))
    }
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  let toastTimer = null
  function showToast(msg) {
    const el = $("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(successMsg || "コピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(successMsg || "コピーしました")
      } catch {
        showToast("コピーに失敗しました。手動で選択してください。")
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

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSeedState()
    return {
      flows: Array.isArray(raw.flows) ? raw.flows : [],
      logs: Array.isArray(raw.logs) ? raw.logs : [],
      connectors: Array.isArray(raw.connectors) ? raw.connectors : [],
    }
  }

  function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        const seed = createSeedState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
        return seed
      }
      return normalizeState(JSON.parse(raw))
    } catch {
      return createSeedState()
    }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("localStorageの保存に失敗しました")
    }
    if (folderConnected && directoryHandle) {
      writeStateToFolder().catch(() => {
        folderConnected = false
        folderNeedsReconnect = true
        updateStorageUI()
      })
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
    if (!directoryHandle) return
    const fh = await directoryHandle.getFileHandle(FS_FILENAME, { create: true })
    const writable = await fh.createWritable()
    await writable.write(
      JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2),
    )
    await writable.close()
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

    bar.classList.remove("is-connected", "is-reconnect")

    if (!fsSupported) {
      text.textContent =
        "ブラウザ内保存（localStorage）で稼働中（※フォルダ自動保存はChrome/Edge対応）"
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      return
    }

    if (folderConnected && directoryHandle) {
      bar.classList.add("is-connected")
      text.textContent = `PCフォルダ「${directoryHandle.name}/${FS_FILENAME}」＋ブラウザ内へ自動保存中`
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (folderNeedsReconnect && directoryHandle) {
      bar.classList.add("is-reconnect")
      text.textContent = `PCフォルダ「${directoryHandle.name}」は再接続が必要です（現在はブラウザ内保存）`
      barConnect.classList.add("hidden")
      barReconnect.classList.remove("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.remove("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else {
      text.textContent = "ブラウザ内保存（localStorage）で稼働中"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.classList.remove("hidden")
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  async function connectFolder() {
    if (!fsSupported) return
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      directoryHandle = handle
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(handle).catch(() => {})
      await writeStateToFolder()
      updateStorageUI()
      showToast(`フォルダ「${handle.name}」へ自動保存を接続しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続に失敗しました")
      }
    }
  }

  async function reconnectFolder() {
    if (!directoryHandle) return connectFolder()
    try {
      const perm = await directoryHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        updateStorageUI()
        showToast(`フォルダ「${directoryHandle.name}」へ再接続しました`)
      } else {
        showToast("書き込み権限が許可されませんでした")
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    directoryHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await deleteHandleFromDb().catch(() => {})
    updateStorageUI()
    showToast("PCフォルダ連携を解除しました")
  }

  async function initFolderHandle() {
    if (!fsSupported) {
      updateStorageUI()
      return
    }
    try {
      const saved = await loadHandleFromDb()
      if (!saved) {
        updateStorageUI()
        return
      }
      directoryHandle = saved
      const perm = await saved.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        try {
          const fh = await saved.getFileHandle(FS_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.flows)) {
            state = normalizeState(parsed)
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore if file doesn't exist yet
        }
      } else {
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
    }
    updateStorageUI()
  }

  // Code Generator for Power Automate alternative
  function generateAltCode(flow) {
    const name = escapeJsString(flow.name || "新規業務フロー")
    const trigger = flow.trigger || "フォーム送信"
    const action = flow.action || "Teams通知"
    const memo = escapeJsString(flow.memo || "")

    const lines = [
      "/**",
      ` * フロー名: ${name}`,
      ` * トリガー: ${trigger} / アクション: ${action}`,
      ` * メモ: ${memo || "Power Automate代替テンプレート"}`,
      " * 生成元: 業務フロー自動化・トリガー＆実行ログ管理ボード（体験版）",
      " */",
      "",
    ]

    let actionCall = 'recordExecutionLog_("成功", summary);'
    if (action === "Teams通知") {
      actionCall = 'postToTeamsWorkflow_(summary);\n  recordExecutionLog_("成功", summary);'
    } else if (action === "Slack通知") {
      actionCall = 'postToSlack_(summary);\n  recordExecutionLog_("成功", summary);'
    } else if (action === "Chatwork通知") {
      actionCall = 'postToChatwork_(summary);\n  recordExecutionLog_("成功", summary);'
    } else if (action === "メール送信") {
      actionCall = 'sendNotifyEmail_(summary);\n  recordExecutionLog_("成功", summary);'
    } else {
      actionCall = 'appendRecordSheet_(summary);\n  recordExecutionLog_("成功", summary);'
    }

    if (trigger === "フォーム送信") {
      lines.push("function onFormSubmit(e) {")
      lines.push("  const values = (e && e.namedValues) ? e.namedValues : {};")
      lines.push('  const summary = "【フォーム申請】\\n" + JSON.stringify(values, null, 2);')
      lines.push(`  ${actionCall}`)
      lines.push("}")
    } else if (trigger === "定期タイマー") {
      lines.push("function runScheduledFlow() {")
      lines.push(
        '  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("管理台帳");',
      )
      lines.push("  if (!sheet) return;")
      lines.push("  const rows = sheet.getDataRange().getValues().slice(1);")
      lines.push(
        '  const targets = rows.filter(function (r) { return String(r[3] || "") !== "完了"; });',
      )
      lines.push("  if (targets.length === 0) return;")
      lines.push(
        '  const summary = "【定期チェック】未完了 " + targets.length + "件\\n" + targets.map(function (r) { return "・" + r[0]; }).join("\\n");',
      )
      lines.push(`  ${actionCall}`)
      lines.push("}")
    } else if (trigger === "メール受信") {
      lines.push("function checkIncomingMail() {")
      lines.push('  const threads = GmailApp.search("is:unread subject:請求書", 0, 15);')
      lines.push("  threads.forEach(function (th) {")
      lines.push("    const msg = th.getMessages()[0];")
      lines.push(
        '    const summary = "【メール受信】件名: " + msg.getSubject() + " / 差出人: " + msg.getFrom();',
      )
      lines.push(`    ${actionCall}`)
      lines.push("    th.markRead();")
      lines.push("  });")
      lines.push("}")
    } else if (trigger === "シート・Excel更新") {
      lines.push("function onStatusUpdated(e) {")
      lines.push('  if (!e || !e.range || String(e.value || "") !== "承認済") return;')
      lines.push(
        "  const row = e.range.getSheet().getRange(e.range.getRow(), 1, 1, 6).getValues()[0];",
      )
      lines.push('  const summary = "【ステータス承認済】" + row.join(" / ");')
      lines.push(`  ${actionCall}`)
      lines.push("}")
    } else {
      lines.push("function doPost(e) {")
      lines.push('  const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");')
      lines.push('  const summary = "【Webhook受信】\\n" + JSON.stringify(body, null, 2);')
      lines.push(`  ${actionCall}`)
      lines.push(
        "  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);",
      )
      lines.push("}")
    }

    lines.push("")
    if (action === "Teams通知") {
      lines.push("function postToTeamsWorkflow_(text) {")
      lines.push(
        '  const url = PropertiesService.getScriptProperties().getProperty("TEAMS_WEBHOOK_URL");',
      )
      lines.push("  if (!url) return;")
      lines.push("  UrlFetchApp.fetch(url, {")
      lines.push('    method: "post",')
      lines.push('    contentType: "application/json",')
      lines.push("    payload: JSON.stringify({ text: text }),")
      lines.push("  });")
      lines.push("}")
    } else if (action === "Slack通知") {
      lines.push("function postToSlack_(text) {")
      lines.push(
        '  const url = PropertiesService.getScriptProperties().getProperty("SLACK_WEBHOOK_URL");',
      )
      lines.push("  if (!url) return;")
      lines.push(
        '  UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", payload: JSON.stringify({ text: text }) });',
      )
      lines.push("}")
    } else if (action === "Chatwork通知") {
      lines.push("function postToChatwork_(text) {")
      lines.push("  const p = PropertiesService.getScriptProperties();")
      lines.push('  const token = p.getProperty("CHATWORK_API_TOKEN");')
      lines.push('  const roomId = p.getProperty("CHATWORK_ROOM_ID");')
      lines.push("  if (!token || !roomId) return;")
      lines.push(
        '  UrlFetchApp.fetch("https://api.chatwork.com/v2/rooms/" + roomId + "/messages", { method: "post", headers: { "X-ChatWorkToken": token }, payload: { body: text } });',
      )
      lines.push("}")
    } else if (action === "メール送信") {
      lines.push("function sendNotifyEmail_(text) {")
      lines.push(
        '  const to = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL");',
      )
      lines.push("  if (!to) return;")
      lines.push(`  MailApp.sendEmail({ to: to, subject: "【自動通知】${name}", body: text });`)
      lines.push("}")
    } else {
      lines.push("function appendRecordSheet_(text) {")
      lines.push("  const ss = SpreadsheetApp.getActiveSpreadsheet();")
      lines.push(
        '  const sh = ss.getSheetByName("自動記録台帳") || ss.insertSheet("自動記録台帳");',
      )
      lines.push(`  sh.appendRow([new Date(), "${name}", text]);`)
      lines.push("}")
    }

    lines.push("")
    lines.push("function recordExecutionLog_(result, detail) {")
    lines.push("  const ss = SpreadsheetApp.getActiveSpreadsheet();")
    lines.push('  const logSheet = ss.getSheetByName("実行ログ") || ss.insertSheet("実行ログ");')
    lines.push(`  logSheet.appendRow([new Date(), "${name}", result, detail]);`)
    lines.push("}")

    return lines.join("\n")
  }

  function renderKPIs() {
    const total = state.flows.length
    const totalRuns = state.flows.reduce((s, f) => s + (Number(f.monthlyRuns) || 0), 0)
    const migrated = state.flows.filter((f) => f.status === "自作移行済").length
    const logCount = state.logs.length
    const okLogs = state.logs.filter((l) => l.result === "成功").length
    const rate = logCount > 0 ? Math.round((okLogs / logCount) * 100) : 0

    $("kpiTotalFlows").textContent = `${total} 件`
    $("kpiTotalRuns").textContent = `${totalRuns.toLocaleString("ja-JP")} 回/月`
    $("kpiMigratedCount").textContent = `${migrated} 件`
    $("kpiLogSuccessRate").textContent = `${rate}%`
    $("kpiLogCountNote").textContent = `記録ログ ${logCount} 件（成功 ${okLogs} 件）`
  }

  function renderStatusChips() {
    const counts = { "": state.flows.length }
    for (const s of STATUSES) {
      counts[s] = state.flows.filter((f) => f.status === s).length
    }
    const items = [
      { value: "", label: `すべて (${counts[""]})` },
      ...STATUSES.map((s) => ({ value: s, label: `${s} (${counts[s]})` })),
    ]
    $("statusChips").innerHTML = items
      .map(
        (it) =>
          `<button type="button" class="status-chip ${filters.status === it.value ? "active" : ""}" data-chip-status="${escapeHtml(it.value)}">${escapeHtml(it.label)}</button>`,
      )
      .join("")
    $("statusChips")
      .querySelectorAll("[data-chip-status]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          filters.status = btn.getAttribute("data-chip-status")
          $("filterStatus").value = filters.status
          renderFlowList()
          renderStatusChips()
        })
      })
  }

  function renderFlowList() {
    const q = filters.query.trim().toLowerCase()
    const filtered = state.flows.filter((f) => {
      if (filters.trigger && f.trigger !== filters.trigger) return false
      if (filters.status && f.status !== filters.status) return false
      if (!q) return true
      return `${f.id} ${f.name} ${f.trigger} ${f.action} ${f.owner} ${f.memo}`
        .toLowerCase()
        .includes(q)
    })

    const container = $("flowList")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>条件に一致する業務フローがありません。</p><button type="button" class="btn btn-primary btn-sm" id="emptyNewFlowBtn">＋ 新規フローを登録</button></div>`
      const btn = $("emptyNewFlowBtn")
      if (btn) btn.addEventListener("click", () => switchTab("form"))
      return
    }

    container.innerHTML = filtered
      .map((f) => {
        const meta = STATUS_META[f.status] || STATUS_META["移行候補"]
        const expanded = expandedCodeIds.has(f.id)
        const code = expanded ? generateAltCode(f) : ""
        return `
          <article class="record-card ${meta.cardClass}">
            <div class="record-header">
              <div class="record-title-block">
                <span class="record-id">${escapeHtml(f.id)}</span>
                <h3 class="record-title">${escapeHtml(f.name)}</h3>
              </div>
              <span class="badge ${meta.badgeClass}">${escapeHtml(f.status)}</span>
            </div>
            <div class="record-meta">
              <div class="record-meta-item"><strong>トリガー</strong>${escapeHtml(f.trigger)}</div>
              <div class="record-meta-item"><strong>アクション先</strong>${escapeHtml(f.action)}</div>
              <div class="record-meta-item"><strong>月間想定実行</strong>${Number(f.monthlyRuns || 0).toLocaleString("ja-JP")} 回/月</div>
              <div class="record-meta-item"><strong>頻度／担当</strong>${escapeHtml(f.frequency)}（${escapeHtml(f.owner || "未設定")}）</div>
            </div>
            ${f.memo ? `<p class="record-memo">${escapeHtml(f.memo)}</p>` : ""}
            <div class="record-actions">
              <button type="button" class="btn btn-sm btn-secondary" data-toggle-code="${escapeHtml(f.id)}">${expanded ? "コードを閉じる" : "代替コードを表示"}</button>
              <button type="button" class="btn btn-sm" data-copy-code="${escapeHtml(f.id)}">コードコピー</button>
              <button type="button" class="btn btn-sm" data-sim-run="${escapeHtml(f.id)}">テスト実行ログを記録</button>
              <button type="button" class="btn btn-sm" data-edit-flow="${escapeHtml(f.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-del-flow="${escapeHtml(f.id)}">削除</button>
            </div>
            ${
              expanded
                ? `
              <div class="code-preview-wrap">
                <div class="code-preview-header">
                  <span>${escapeHtml(f.id)}.gs</span>
                  <span>${escapeHtml(f.trigger)} → ${escapeHtml(f.action)}</span>
                </div>
                <pre class="code-preview-pre"><code>${escapeHtml(code)}</code></pre>
              </div>
            `
                : ""
            }
          </article>
        `
      })
      .join("")

    container.querySelectorAll("[data-toggle-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-code")
        if (expandedCodeIds.has(id)) expandedCodeIds.delete(id)
        else expandedCodeIds.add(id)
        renderFlowList()
      })
    })

    container.querySelectorAll("[data-copy-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = state.flows.find((x) => x.id === btn.getAttribute("data-copy-code"))
        if (f) copyText(generateAltCode(f), `${f.id} の代替コードをコピーしました`)
      })
    })

    container.querySelectorAll("[data-sim-run]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = state.flows.find((x) => x.id === btn.getAttribute("data-sim-run"))
        if (!f) return
        const duration = 260 + Math.floor(Math.random() * 680)
        state.logs.unshift({
          id: nextId("LOG", state.logs),
          flowId: f.id,
          flowName: f.name,
          result: "成功",
          durationMs: duration,
          timestamp: nowTimestampStr(),
          message: `テスト実行シミュレーション完了（${f.trigger} → ${f.action}）。`,
        })
        persistState()
        renderKPIs()
        renderLogs()
        showToast(`${f.id} のテスト実行ログを記録しました`)
      })
    })

    container.querySelectorAll("[data-edit-flow]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = state.flows.find((x) => x.id === btn.getAttribute("data-edit-flow"))
        if (!f) return
        editingFlowId = f.id
        $("flowId").value = f.id
        $("flowName").value = f.name
        $("flowTrigger").value = f.trigger
        $("flowAction").value = f.action
        $("flowStatus").value = f.status
        $("flowMonthlyRuns").value = f.monthlyRuns
        $("flowFrequency").value = f.frequency
        $("flowOwner").value = f.owner || ""
        $("flowMemo").value = f.memo || ""
        $("formTitle").textContent = `業務フローの編集（${f.id}）`
        $("flowSubmitBtn").textContent = "変更を保存する"
        $("flowEditBanner").classList.remove("hidden")
        $("flowEditBannerText").textContent = `編集中：${f.id} ${f.name}`
        updateLiveCodePreview()
        switchTab("form")
      })
    })

    container.querySelectorAll("[data-del-flow]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-flow")
        const f = state.flows.find((x) => x.id === id)
        if (!f) return
        if (!window.confirm(`「${f.name}」を削除しますか？`)) return
        state.flows = state.flows.filter((x) => x.id !== id)
        persistState()
        renderAll()
        showToast("業務フローを削除しました")
      })
    })
  }

  function updateLiveCodePreview() {
    const draft = {
      name: $("flowName").value.trim() || "新規業務フロー",
      trigger: $("flowTrigger").value,
      action: $("flowAction").value,
      memo: $("flowMemo").value.trim(),
    }
    $("liveCodeSummary").textContent = `${draft.trigger} → ${draft.action}`
    $("liveGeneratedCode").textContent = generateAltCode(draft)
  }

  function resetFlowForm() {
    editingFlowId = null
    $("flowForm").reset()
    $("flowId").value = ""
    $("flowMonthlyRuns").value = "300"
    $("formTitle").textContent = "新規業務フローの登録"
    $("flowSubmitBtn").textContent = "フローを登録する"
    $("flowEditBanner").classList.add("hidden")
    updateLiveCodePreview()
  }

  function populateRecipeSelect() {
    $("applyRecipeSelect").innerHTML =
      `<option value="">（レシピを選択して反映）</option>` +
      RECIPES.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join("")
  }

  function renderLogs() {
    const sel = $("logFlowSelect")
    sel.innerHTML =
      state.flows.length > 0
        ? state.flows
            .map(
              (f) =>
                `<option value="${escapeHtml(f.id)}">${escapeHtml(f.id)}：${escapeHtml(f.name)}</option>`,
            )
            .join("")
        : `<option value="CUSTOM">（手動フロー）</option>`

    const filtered = state.logs.filter((l) => !logFilterStatus || l.result === logFilterStatus)
    const container = $("logList")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>表示する実行ログはありません。</p></div>`
      return
    }

    container.innerHTML = filtered
      .map((l) => {
        const badgeClass =
          l.result === "成功"
            ? "badge-log-ok"
            : l.result === "警告"
              ? "badge-log-warn"
              : "badge-log-err"
        return `
          <div class="master-item">
            <div class="master-info">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="badge ${badgeClass}">${escapeHtml(l.result)}</span>
                <span class="record-id">${escapeHtml(l.flowId)}</span>
                <span class="master-desc">${escapeHtml(l.timestamp)}（${Number(l.durationMs || 0)}ms）</span>
              </div>
              <div class="master-name">${escapeHtml(l.flowName)}</div>
              <div class="master-desc">${escapeHtml(l.message)}</div>
            </div>
            <button type="button" class="btn btn-sm btn-danger" data-del-log="${escapeHtml(l.id)}">削除</button>
          </div>
        `
      })
      .join("")

    container.querySelectorAll("[data-del-log]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-log")
        state.logs = state.logs.filter((l) => l.id !== id)
        persistState()
        renderKPIs()
        renderLogs()
        showToast("ログを削除しました")
      })
    })
  }

  function renderConnectors() {
    const container = $("connectorList")
    if (state.connectors.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>接続先メモはまだ登録されていません。</p></div>`
      return
    }
    container.innerHTML = state.connectors
      .map(
        (c) => `
      <div class="master-item">
        <div class="master-info">
          <div class="master-name">${escapeHtml(c.name)}</div>
          <div class="master-desc">用途：${escapeHtml(c.purpose)}</div>
          <div class="master-desc">方式：${escapeHtml(c.authType)}</div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-edit-con="${escapeHtml(c.id)}">編集</button>
          <button type="button" class="btn btn-sm btn-danger" data-del-con="${escapeHtml(c.id)}">削除</button>
        </div>
      </div>
    `,
      )
      .join("")

    container.querySelectorAll("[data-edit-con]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = state.connectors.find((x) => x.id === btn.getAttribute("data-edit-con"))
        if (!c) return
        editingConnectorId = c.id
        $("connectorId").value = c.id
        $("connectorName").value = c.name
        $("connectorPurpose").value = c.purpose
        $("connectorAuthType").value = c.authType
        $("connectorSubmitBtn").textContent = "接続先を更新"
        $("connectorEditBanner").classList.remove("hidden")
        $("connectorEditBannerText").textContent = `編集中：${c.name}`
      })
    })

    container.querySelectorAll("[data-del-con]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-con")
        if (!window.confirm("この接続先メモを削除しますか？")) return
        state.connectors = state.connectors.filter((x) => x.id !== id)
        persistState()
        renderConnectors()
        showToast("接続先メモを削除しました")
      })
    })
  }

  function resetConnectorForm() {
    editingConnectorId = null
    $("connectorForm").reset()
    $("connectorId").value = ""
    $("connectorSubmitBtn").textContent = "接続先を追加"
    $("connectorEditBanner").classList.add("hidden")
  }

  function switchTab(tab) {
    activeTab = tab
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const isActive = b.getAttribute("data-tab") === tab
      b.classList.toggle("active", isActive)
      b.setAttribute("aria-selected", isActive ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.getAttribute("data-panel") !== tab)
    })
  }

  function renderAll() {
    renderKPIs()
    renderStatusChips()
    renderFlowList()
    renderLogs()
    renderConnectors()
    updateLiveCodePreview()
    updateStorageUI()
  }

  // Event bindings
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")))
  })

  $("headerNewFlowBtn").addEventListener("click", () => {
    resetFlowForm()
    switchTab("form")
  })

  $("searchInput").addEventListener("input", (e) => {
    filters.query = e.target.value
    renderFlowList()
  })
  $("filterTrigger").addEventListener("change", (e) => {
    filters.trigger = e.target.value
    renderFlowList()
  })
  $("filterStatus").addEventListener("change", (e) => {
    filters.status = e.target.value
    renderFlowList()
    renderStatusChips()
  })
  $("resetFiltersBtn").addEventListener("click", () => {
    filters.query = ""
    filters.trigger = ""
    filters.status = ""
    $("searchInput").value = ""
    $("filterTrigger").value = ""
    $("filterStatus").value = ""
    renderFlowList()
    renderStatusChips()
  })
  ;["flowName", "flowTrigger", "flowAction", "flowMemo"].forEach((id) => {
    $(id).addEventListener("input", updateLiveCodePreview)
    $(id).addEventListener("change", updateLiveCodePreview)
  })

  $("applyRecipeBtn").addEventListener("click", () => {
    const id = $("applyRecipeSelect").value
    const r = RECIPES.find((x) => x.id === id)
    if (!r) return
    $("flowName").value = r.name
    $("flowTrigger").value = r.trigger
    $("flowAction").value = r.action
    $("flowFrequency").value = r.frequency
    $("flowMonthlyRuns").value = r.monthlyRuns
    $("flowMemo").value = r.memo
    updateLiveCodePreview()
    showToast("定番レシピを入力欄へ反映しました")
  })

  $("copyLiveCodeBtn").addEventListener("click", () => {
    copyText($("liveGeneratedCode").textContent, "生成コードをコピーしました")
  })

  $("cancelFlowEditBtn").addEventListener("click", resetFlowForm)
  $("flowResetBtn").addEventListener("click", resetFlowForm)

  $("flowForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = $("flowName").value.trim()
    const frequency = $("flowFrequency").value.trim() || "都度実行"
    if (!name) {
      showToast("業務フロー名を入力してください")
      return
    }
    const item = {
      id: editingFlowId || nextId("PAF", state.flows),
      name,
      trigger: $("flowTrigger").value,
      action: $("flowAction").value,
      status: $("flowStatus").value,
      monthlyRuns: Math.max(0, Number($("flowMonthlyRuns").value) || 0),
      frequency,
      owner: $("flowOwner").value.trim(),
      memo: $("flowMemo").value.trim(),
      updatedAt: todayStr(),
    }
    if (editingFlowId) {
      state.flows = state.flows.map((f) => (f.id === editingFlowId ? item : f))
      showToast("業務フローを更新しました")
    } else {
      state.flows.unshift(item)
      showToast("業務フローを登録しました")
    }
    persistState()
    resetFlowForm()
    renderAll()
    switchTab("list")
  })

  $("logFilterStatus").addEventListener("change", (e) => {
    logFilterStatus = e.target.value
    renderLogs()
  })

  $("clearLogsBtn").addEventListener("click", () => {
    if (!window.confirm("記録されている実行ログをすべて削除しますか？")) return
    state.logs = []
    persistState()
    renderKPIs()
    renderLogs()
    showToast("実行ログをすべて削除しました")
  })

  $("logForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const msg = $("logMessage").value.trim()
    if (!msg) {
      showToast("実行メモを入力してください")
      return
    }
    const flowId = $("logFlowSelect").value
    const found = state.flows.find((f) => f.id === flowId)
    state.logs.unshift({
      id: nextId("LOG", state.logs),
      flowId,
      flowName: found ? found.name : "手動登録フロー",
      result: $("logResult").value,
      durationMs: Math.max(10, Number($("logDurationMs").value) || 300),
      timestamp: nowTimestampStr(),
      message: msg,
    })
    persistState()
    $("logMessage").value = ""
    renderKPIs()
    renderLogs()
    showToast("実行ログを追加しました")
  })

  $("cancelConnectorEditBtn").addEventListener("click", resetConnectorForm)
  $("connectorResetBtn").addEventListener("click", resetConnectorForm)

  $("connectorForm").addEventListener("submit", (e) => {
    e.preventDefault()
    const name = $("connectorName").value.trim()
    const purpose = $("connectorPurpose").value.trim()
    const authType = $("connectorAuthType").value.trim()
    if (!name || !purpose || !authType) {
      showToast("サービス名・用途・接続方式をすべて入力してください")
      return
    }
    const item = {
      id: editingConnectorId || nextId("CON", state.connectors),
      name,
      purpose,
      authType,
    }
    if (editingConnectorId) {
      state.connectors = state.connectors.map((c) => (c.id === editingConnectorId ? item : c))
      showToast("接続先メモを更新しました")
    } else {
      state.connectors.push(item)
      showToast("接続先メモを追加しました")
    }
    persistState()
    resetConnectorForm()
    renderConnectors()
  })

  // Storage & Export/Import
  $("barConnectFolderBtn").addEventListener("click", connectFolder)
  $("barReconnectFolderBtn").addEventListener("click", reconnectFolder)
  $("barDisconnectFolderBtn").addEventListener("click", disconnectFolder)
  $("dataConnectFolderBtn").addEventListener("click", connectFolder)
  $("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
  $("dataDisconnectFolderBtn").addEventListener("click", disconnectFolder)
  $("dataSaveFolderNowBtn").addEventListener("click", async () => {
    await writeStateToFolder()
    showToast("PCフォルダへ最新データを保存しました")
  })

  $("exportFlowsCsvBtn").addEventListener("click", () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`
    const headers = [
      "ID",
      "フロー名",
      "トリガー",
      "アクション先",
      "ステータス",
      "月間想定実行回数",
      "実行頻度",
      "担当者",
      "メモ",
      "更新日",
    ]
    const rows = state.flows.map((f) => [
      f.id,
      f.name,
      f.trigger,
      f.action,
      f.status,
      f.monthlyRuns,
      f.frequency,
      f.owner,
      f.memo,
      f.updatedAt,
    ])
    const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
    downloadFile(
      `powerautomate-flows-${todayStr().replace(/-/g, "")}.csv`,
      csv,
      "text/csv;charset=utf-8",
    )
    showToast("フロー一覧CSVをダウンロードしました")
  })

  $("exportLogsCsvBtn").addEventListener("click", () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`
    const headers = ["ログID", "フローID", "フロー名", "結果", "処理時間ms", "実行日時", "詳細メモ"]
    const rows = state.logs.map((l) => [
      l.id,
      l.flowId,
      l.flowName,
      l.result,
      l.durationMs,
      l.timestamp,
      l.message,
    ])
    const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
    downloadFile(
      `powerautomate-logs-${todayStr().replace(/-/g, "")}.csv`,
      csv,
      "text/csv;charset=utf-8",
    )
    showToast("実行ログCSVをダウンロードしました")
  })

  $("exportJsonBtn").addEventListener("click", () => {
    downloadFile(
      `powerautomate-daitai-backup-${todayStr().replace(/-/g, "")}.json`,
      JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました")
  })

  $("importJsonInput").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!parsed || !Array.isArray(parsed.flows)) {
        showToast("有効なバックアップJSONではありません")
        return
      }
      state = normalizeState(parsed)
      persistState()
      renderAll()
      showToast("JSONからデータを復元しました")
    } catch {
      showToast("JSONの読み込みに失敗しました")
    }
    e.target.value = ""
  })

  $("reseedSampleBtn").addEventListener("click", () => {
    if (!window.confirm("サンプルデータ（フロー6件・ログ6件・コネクタ4件）で上書き復元しますか？"))
      return
    state = createSeedState()
    persistState()
    renderAll()
    showToast("サンプルデータを復元しました")
  })

  $("resetAllDataBtn").addEventListener("click", () => {
    if (
      !window.confirm(
        "全データ（フロー・ログ・コネクタ）を0件に初期化しますか？この操作は元に戻せません。",
      )
    )
      return
    state = { flows: [], logs: [], connectors: [] }
    persistState()
    renderAll()
    showToast("全データを0件に初期化しました")
  })

  populateRecipeSelect()
  renderAll()
  initFolderHandle()
})()
