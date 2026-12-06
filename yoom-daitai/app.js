;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_yoom_daitai_v1"
  const FS_DB_NAME = "yoom-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "yoom-daitai-data.json"

  // Yoom 参考月額プラン（年額換算・税抜目安）
  const YOOM_TIERS = {
    mini: [
      { maxTasks: 300, priceYen: 0, label: "フリー（月300タスク目安）" },
      { maxTasks: 1500, priceYen: 3190, label: "ミニ（月1,500タスク目安）" },
      { maxTasks: 5000, priceYen: 9900, label: "チーム（月5,000タスク目安）" },
      { maxTasks: 15000, priceYen: 22000, label: "サクセス（月15,000タスク目安）" },
      { maxTasks: 50000, priceYen: 44000, label: "エンタープライズ相当（月50,000タスク）" },
    ],
    team: [
      { maxTasks: 5000, priceYen: 9900, label: "チーム（月5,000タスク目安）" },
      { maxTasks: 15000, priceYen: 22000, label: "サクセス（月15,000タスク目安）" },
      { maxTasks: 30000, priceYen: 33000, label: "サクセス拡張（月30,000タスク目安）" },
      { maxTasks: 50000, priceYen: 44000, label: "エンタープライズ相当（月50,000タスク）" },
    ],
  }

  const STATUS_META = {
    gas_done: { label: "GAS移行済", badgeClass: "badge-done" },
    gas_candidate: { label: "移行候補", badgeClass: "badge-candidate" },
    keep_yoom: { label: "Yoom継続", badgeClass: "badge-keep" },
  }

  const TRIGGER_OPTIONS = [
    { value: "form_submit", label: "Googleフォーム送信時（onFormSubmit）" },
    { value: "gmail_invoice", label: "請求書メール受信時（Gmail定期検索）" },
    { value: "daily_schedule", label: "毎営業日・定期リマインド（時間主導トリガー）" },
    { value: "webhook_post", label: "kintone・外部Webhook受信時（Webアプリ doPost）" },
    { value: "sheet_edit", label: "スプレッドシートのステータス更新時（onEdit）" },
  ]

  function createSampleWorkflows() {
    const now = new Date().toISOString().slice(0, 10)
    return [
      {
        id: "ym-1",
        name: "問い合わせフォーム受付 → 顧客台帳記帳＆Chatwork営業ルーム通知",
        trigger: "Googleフォーム送信",
        actions: "スプレッドシート記帳 → Chatwork通知 → 顧客へ自動返信メール",
        monthlyRuns: 280,
        stepsPerRun: 3,
        status: "gas_done",
        owner: "営業企画・佐藤",
        notes: "Googleフォーム＋スプレッドシート＋Chatwork APIで完結。GASへ完全移行済。",
        updatedAt: now,
      },
      {
        id: "ym-2",
        name: "請求書PDFメール受信 → Googleドライブ保存＆経理台帳へ自動登録",
        trigger: "Gmail受信（件名「請求書」）",
        actions: "添付PDFを月別フォルダへ保存 → 経理スプレッドシート記帳 → 処理済ラベル付与",
        monthlyRuns: 210,
        stepsPerRun: 3,
        status: "gas_done",
        owner: "経理部・田中",
        notes: "15分おきのGAS時間主導トリガーで安定稼働。月630オペレーション分を削減。",
        updatedAt: now,
      },
      {
        id: "ym-3",
        name: "毎朝9時 納期3日前の未完了案件リマインド → Slack通知",
        trigger: "毎営業日 9:00 タイマー",
        actions: "案件管理シート抽出 → 担当者名付きでSlackチャンネルへ一括通知",
        monthlyRuns: 160,
        stepsPerRun: 2,
        status: "gas_done",
        owner: "制作進行・高橋",
        notes: "ステータス「進行中」かつ納期3日以内の行だけを抽出し、重複通知を防止。",
        updatedAt: now,
      },
      {
        id: "ym-4",
        name: "見積ステータス「受注」更新 → キックオフ案内メール＆案件フォルダ作成",
        trigger: "スプレッドシート更新",
        actions: "顧客別Googleドライブフォルダ作成 → Gmail送信 → Slack受注速報",
        monthlyRuns: 140,
        stepsPerRun: 3,
        status: "gas_candidate",
        owner: "営業部・鈴木",
        notes: "現在はYoomで月420タスク消費。GASのonEdit＋送信済フラグ管理でそのまま代替可能。",
        updatedAt: now,
      },
      {
        id: "ym-5",
        name: "Web決済Webhook受信 → LINE公式＆社内メール売上速報",
        trigger: "Webhook受信（POST）",
        actions: "売上シート追記 → LINE Messaging APIプッシュ通知 → 経理メール通知",
        monthlyRuns: 520,
        stepsPerRun: 3,
        status: "gas_candidate",
        owner: "EC運営・伊藤",
        notes: "繁忙期に月1,500タスク超えで上位プラン課金が発生。GASのdoPost(e)へ移行予定。",
        updatedAt: now,
      },
      {
        id: "ym-6",
        name: "kintone受注登録 → freee見積・請求書発行＋稟議承認フロー",
        trigger: "kintoneレコード更新",
        actions: "freee会計API連携 → 承認者フォーム回覧 → 押印PDF発行",
        monthlyRuns: 65,
        stepsPerRun: 4,
        status: "keep_yoom",
        owner: "バックオフィス・中村",
        notes: "freeeのOAuth更新と画面付き承認フォームが業務に定着しているためYoom継続が妥当。",
        updatedAt: now,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "generator",
      generator: {
        workflowName: "問い合わせ受付 → 顧客台帳記帳＆Chatwork・Gmail通知",
        trigger: "form_submit",
        actions: {
          sheet_log: true,
          chatwork_notify: true,
          slack_webhook: false,
          gmail_notify: true,
          line_notify: false,
        },
        sheetName: "問い合わせ台帳",
        notifyEmail: "sales@example.co.jp",
        subjectTitle: "【新規受付】お問い合わせフォームから連絡がありました",
        gmailQuery: "is:unread has:attachment subject:請求書",
        remindDays: 3,
        watchColumn: "F",
        watchValue: "受注",
      },
      workflows: createSampleWorkflows(),
      filters: {
        query: "",
        status: "all",
      },
      simulator: {
        monthlyTasks: 2500,
        plan: "mini",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingWorkflowId = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        generator: {
          ...base.generator,
          ...(parsed.generator || {}),
          actions: {
            ...base.generator.actions,
            ...((parsed.generator && parsed.generator.actions) || {}),
          },
        },
        filters: {
          ...base.filters,
          ...(parsed.filters || {}),
        },
        simulator: {
          ...base.simulator,
          ...(parsed.simulator || {}),
        },
        workflows: Array.isArray(parsed.workflows) ? parsed.workflows : base.workflows,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for FileSystemDirectoryHandle persistence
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
          if (parsed && Array.isArray(parsed.workflows)) {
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

  function escapeJsString(str) {
    return String(str == null ? "" : str)
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\r?\n/g, "\\n")
  }

  function formatYen(amount) {
    return `${Math.round(amount).toLocaleString("ja-JP")}円`
  }

  function estimateYoomCost(monthlyTasks, plan) {
    const tasks = Math.max(0, Number(monthlyTasks) || 0)
    const tiers = YOOM_TIERS[plan] || YOOM_TIERS.mini
    if (tasks === 0) {
      return { priceYen: 0, label: "タスクなし（0円）", overLimit: false }
    }
    for (const tier of tiers) {
      if (tasks <= tier.maxTasks) {
        return { priceYen: tier.priceYen, label: tier.label, overLimit: false }
      }
    }
    const last = tiers[tiers.length - 1]
    return {
      priceYen: last.priceYen,
      label: `${last.label}以上（要上位枠）`,
      overLimit: true,
    }
  }

  function computeWorkflowStats() {
    let totalTasks = 0
    let replaceableTasks = 0
    let doneCount = 0
    let candidateCount = 0
    let keepCount = 0

    for (const wf of state.workflows) {
      const tasks = (Number(wf.monthlyRuns) || 0) * (Number(wf.stepsPerRun) || 1)
      totalTasks += tasks
      if (wf.status === "gas_done") {
        doneCount += 1
        replaceableTasks += tasks
      } else if (wf.status === "gas_candidate") {
        candidateCount += 1
        replaceableTasks += tasks
      } else {
        keepCount += 1
      }
    }
    return {
      count: state.workflows.length,
      totalTasks,
      replaceableTasks,
      doneCount,
      candidateCount,
      keepCount,
    }
  }

  function generateGasCode(cfg) {
    const wfName = escapeJsString(cfg.workflowName || "業務自動化フロー")
    const sheetName = escapeJsString(cfg.sheetName || "データ台帳")
    const notifyEmail = escapeJsString(cfg.notifyEmail || "info@example.co.jp")
    const subjectTitle = escapeJsString(cfg.subjectTitle || "【自動通知】新規イベント")
    const gmailQuery = escapeJsString(cfg.gmailQuery || "is:unread has:attachment subject:請求書")
    const remindDays = Math.max(1, Number(cfg.remindDays) || 3)
    const watchCol = (cfg.watchColumn || "F").toUpperCase().replace(/[^A-Z]/g, "") || "F"
    const watchValue = escapeJsString(cfg.watchValue || "受注")
    const act = cfg.actions || {}

    const lines = []
    lines.push("/**")
    lines.push(` * ${wfName}`)
    lines.push(" * 生成元：国産業務自動化ワークベンチ（Yoom代替・無料体験版）")
    lines.push(" *")
    lines.push(" * 【事前準備】")
    lines.push(" * スクリプトプロパティ（プロジェクトの設定 → スクリプトプロパティ）に")
    lines.push(" * 必要なトークン・Webhook URL を登録してください。")
    if (act.chatwork_notify) {
      lines.push(" * - CHATWORK_API_TOKEN : ChatworkのAPIトークン")
      lines.push(" * - CHATWORK_ROOM_ID   : 投稿先ルームID（数字）")
    }
    if (act.slack_webhook) {
      lines.push(" * - SLACK_WEBHOOK_URL  : Slack Incoming Webhook URL")
    }
    if (act.line_notify) {
      lines.push(" * - LINE_CHANNEL_TOKEN : LINE Messaging API チャネルアクセストークン")
      lines.push(" * - LINE_TO_ID         : 送信先のユーザーIDまたはグループID")
    }
    lines.push(" */")
    lines.push("")

    const emitDispatchCalls = (indent, payloadVar) => {
      if (act.sheet_log) {
        lines.push(`${indent}appendToSheet_("${sheetName}", ${payloadVar});`)
      }
      if (act.chatwork_notify) {
        lines.push(`${indent}postToChatwork_(${payloadVar}.summary);`)
      }
      if (act.slack_webhook) {
        lines.push(`${indent}postToSlack_(${payloadVar}.summary);`)
      }
      if (act.gmail_notify) {
        lines.push(
          `${indent}sendGmailNotify_("${notifyEmail}", "${subjectTitle}", ${payloadVar}.summary);`,
        )
      }
      if (act.line_notify) {
        lines.push(`${indent}pushToLine_(${payloadVar}.summary);`)
      }
      if (
        !act.sheet_log &&
        !act.chatwork_notify &&
        !act.slack_webhook &&
        !act.gmail_notify &&
        !act.line_notify
      ) {
        lines.push(`${indent}Logger.log(${payloadVar}.summary);`)
      }
    }

    if (cfg.trigger === "form_submit") {
      lines.push("function onFormSubmit(e) {")
      lines.push("  const named = (e && e.namedValues) ? e.namedValues : {};")
      lines.push("  const pairs = Object.keys(named).map(function (key) {")
      lines.push('    return key + ": " + (named[key] || []).join(", ");')
      lines.push("  });")
      lines.push("  const payload = {")
      lines.push("    timestamp: new Date(),")
      lines.push('    source: "Googleフォーム",')
      lines.push('    summary: "【フォーム受付】\\n" + (pairs.join("\\n") || "テストデータ"),')
      lines.push("  };")
      emitDispatchCalls("  ", "payload")
      lines.push("}")
    } else if (cfg.trigger === "gmail_invoice") {
      lines.push("function processInvoiceEmails() {")
      lines.push(`  const threads = GmailApp.search("${gmailQuery}", 0, 20);`)
      lines.push(
        '  const doneLabel = GmailApp.getUserLabelByName("自動処理済") || GmailApp.createLabel("自動処理済");',
      )
      lines.push("  threads.forEach(function (thread) {")
      lines.push("    const msgs = thread.getMessages();")
      lines.push("    const latest = msgs[msgs.length - 1];")
      lines.push("    const subject = latest.getSubject();")
      lines.push("    const from = latest.getFrom();")
      lines.push("    const attachments = latest.getAttachments();")
      lines.push(
        "    const fileNames = attachments.map(function (a) { return a.getName(); }).join(', ');",
      )
      lines.push("    const payload = {")
      lines.push("      timestamp: latest.getDate(),")
      lines.push('      source: "Gmail請求書受信",')
      lines.push(
        '      summary: "【請求書メール受信】\\n件名: " + subject + "\\n差出人: " + from + "\\n添付: " + (fileNames || "なし"),',
      )
      lines.push("    };")
      emitDispatchCalls("    ", "payload")
      lines.push("    thread.addLabel(doneLabel);")
      lines.push("    thread.markRead();")
      lines.push("  });")
      lines.push("}")
    } else if (cfg.trigger === "daily_schedule") {
      lines.push("function runDailyReminder() {")
      lines.push(
        `  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("${sheetName}");`,
      )
      lines.push("  if (!sheet) return;")
      lines.push("  const rows = sheet.getDataRange().getValues().slice(1);")
      lines.push("  const today = new Date();")
      lines.push(`  const limitMs = ${remindDays} * 24 * 60 * 60 * 1000;`)
      lines.push("  const targets = rows.filter(function (row) {")
      lines.push("    const due = row[2] instanceof Date ? row[2] : new Date(row[2]);")
      lines.push('    const status = String(row[3] || "");')
      lines.push(
        '    return status !== "完了" && !isNaN(due.getTime()) && (due.getTime() - today.getTime()) <= limitMs;',
      )
      lines.push("  });")
      lines.push("  if (targets.length === 0) return;")
      lines.push("  const listText = targets.map(function (r) {")
      lines.push(
        '    return "・" + r[0] + "（担当: " + r[1] + " / 期限: " + Utilities.formatDate(new Date(r[2]), "Asia/Tokyo", "yyyy-MM-dd") + "）";',
      )
      lines.push('  }).join("\\n");')
      lines.push("  const payload = {")
      lines.push("    timestamp: today,")
      lines.push('    source: "定期リマインド",')
      lines.push(
        `    summary: "【期限${remindDays}日以内の未完了案件】(" + targets.length + "件)\\n" + listText,`,
      )
      lines.push("  };")
      emitDispatchCalls("  ", "payload")
      lines.push("}")
    } else if (cfg.trigger === "webhook_post") {
      lines.push("function doPost(e) {")
      lines.push("  try {")
      lines.push(
        '    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";',
      )
      lines.push("    const body = JSON.parse(raw);")
      lines.push("    const payload = {")
      lines.push("      timestamp: new Date(),")
      lines.push('      source: body.source || "外部Webhook",')
      lines.push('      summary: "【Webhook受信】\\n" + JSON.stringify(body, null, 2),')
      lines.push("    };")
      emitDispatchCalls("    ", "payload")
      lines.push(
        "    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);",
      )
      lines.push("  } catch (err) {")
      lines.push(
        "    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);",
      )
      lines.push("  }")
      lines.push("}")
    } else {
      lines.push("function onSheetStatusChanged(e) {")
      lines.push("  if (!e || !e.range) return;")
      lines.push(`  const watchColIndex = columnLetterToIndex_("${watchCol}");`)
      lines.push("  if (e.range.getColumn() !== watchColIndex) return;")
      lines.push(`  if (String(e.value || "") !== "${watchValue}") return;`)
      lines.push("  const sheet = e.range.getSheet();")
      lines.push(
        "  const rowValues = sheet.getRange(e.range.getRow(), 1, 1, sheet.getLastColumn()).getValues()[0];",
      )
      lines.push("  const payload = {")
      lines.push("    timestamp: new Date(),")
      lines.push('    source: "スプレッドシート更新",')
      lines.push(
        `    summary: "【ステータス更新：${watchValue}】\\n行" + e.range.getRow() + ": " + rowValues.join(" / "),`,
      )
      lines.push("  };")
      emitDispatchCalls("  ", "payload")
      lines.push("}")
      lines.push("")
      lines.push("function columnLetterToIndex_(letter) {")
      lines.push("  let num = 0;")
      lines.push("  for (let i = 0; i < letter.length; i += 1) {")
      lines.push("    num = num * 26 + (letter.charCodeAt(i) - 64);")
      lines.push("  }")
      lines.push("  return num;")
      lines.push("}")
    }

    if (act.sheet_log) {
      lines.push("")
      lines.push("function appendToSheet_(sheetName, payload) {")
      lines.push("  const ss = SpreadsheetApp.getActiveSpreadsheet();")
      lines.push("  const sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);")
      lines.push("  sheet.appendRow([payload.timestamp, payload.source, payload.summary]);")
      lines.push("}")
    }

    if (act.chatwork_notify) {
      lines.push("")
      lines.push("function postToChatwork_(message) {")
      lines.push("  const props = PropertiesService.getScriptProperties();")
      lines.push('  const token = props.getProperty("CHATWORK_API_TOKEN");')
      lines.push('  const roomId = props.getProperty("CHATWORK_ROOM_ID");')
      lines.push("  if (!token || !roomId) return;")
      lines.push(
        '  UrlFetchApp.fetch("https://api.chatwork.com/v2/rooms/" + roomId + "/messages", {',
      )
      lines.push('    method: "post",')
      lines.push('    headers: { "X-ChatWorkToken": token },')
      lines.push("    payload: { body: message },")
      lines.push("  });")
      lines.push("}")
    }

    if (act.slack_webhook) {
      lines.push("")
      lines.push("function postToSlack_(message) {")
      lines.push(
        '  const url = PropertiesService.getScriptProperties().getProperty("SLACK_WEBHOOK_URL");',
      )
      lines.push("  if (!url) return;")
      lines.push("  UrlFetchApp.fetch(url, {")
      lines.push('    method: "post",')
      lines.push('    contentType: "application/json",')
      lines.push("    payload: JSON.stringify({ text: message }),")
      lines.push("  });")
      lines.push("}")
    }

    if (act.gmail_notify) {
      lines.push("")
      lines.push("function sendGmailNotify_(to, subject, body) {")
      lines.push("  if (!to) return;")
      lines.push("  MailApp.sendEmail({ to: to, subject: subject, body: body });")
      lines.push("}")
    }

    if (act.line_notify) {
      lines.push("")
      lines.push("function pushToLine_(message) {")
      lines.push("  const props = PropertiesService.getScriptProperties();")
      lines.push('  const token = props.getProperty("LINE_CHANNEL_TOKEN");')
      lines.push('  const toId = props.getProperty("LINE_TO_ID");')
      lines.push("  if (!token || !toId) return;")
      lines.push('  UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {')
      lines.push('    method: "post",')
      lines.push('    contentType: "application/json",')
      lines.push('    headers: { Authorization: "Bearer " + token },')
      lines.push(
        '    payload: JSON.stringify({ to: toId, messages: [{ type: "text", text: message.slice(0, 4900) }] }),',
      )
      lines.push("  });")
      lines.push("}")
    }

    return lines.join("\n")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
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

  // Folder connection handlers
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

  // Render: Storage Bar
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

  // Render: Tab 1 (Generator)
  function renderGeneratorTab() {
    const panel = document.getElementById("tab-generator")
    const cfg = state.generator
    const code = generateGasCode(cfg)

    const actionItems = [
      { key: "sheet_log", title: "スプレッドシート記帳", desc: "台帳シートへ日時・内容を自動追記" },
      { key: "chatwork_notify", title: "Chatwork通知", desc: "社内ルームへAPI経由で即時投稿" },
      { key: "slack_webhook", title: "Slack通知", desc: "Incoming Webhookでチャンネル通知" },
      { key: "gmail_notify", title: "Gmail自動通知", desc: "担当者・顧客へメール自動送信" },
      { key: "line_notify", title: "LINE通知", desc: "LINE Messaging APIでプッシュ通知" },
    ]

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. 国産SaaS連携フローを設計</h2>
              <p class="card-subtitle">トリガーと実行アクションを選ぶだけで、Yoom代替のGASコードを即時生成します。</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="gen-name">フロー名</label>
            <input type="text" id="gen-name" class="form-input" value="${escapeHtml(cfg.workflowName)}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="gen-trigger">トリガー（起動条件）</label>
            <select id="gen-trigger" class="form-select">
              ${TRIGGER_OPTIONS.map(
                (opt) =>
                  `<option value="${opt.value}" ${cfg.trigger === opt.value ? "selected" : ""}>${escapeHtml(opt.label)}</option>`,
              ).join("")}
            </select>
          </div>

          <div class="form-group">
            <span class="form-label">実行アクション（複数選択可）</span>
            <div class="check-grid">
              ${actionItems
                .map(
                  (item) => `
                <label class="check-card ${cfg.actions[item.key] ? "checked" : ""}">
                  <input type="checkbox" data-action-key="${item.key}" ${cfg.actions[item.key] ? "checked" : ""} />
                  <span>
                    <span class="check-card-title">${escapeHtml(item.title)}</span>
                    <span class="check-card-desc">${escapeHtml(item.desc)}</span>
                  </span>
                </label>
              `,
                )
                .join("")}
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gen-sheet">対象シート名</label>
              <input type="text" id="gen-sheet" class="form-input" value="${escapeHtml(cfg.sheetName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="gen-email">通知先メールアドレス</label>
              <input type="email" id="gen-email" class="form-input" value="${escapeHtml(cfg.notifyEmail)}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="gen-subject">通知メール件名</label>
            <input type="text" id="gen-subject" class="form-input" value="${escapeHtml(cfg.subjectTitle)}" />
          </div>

          ${
            cfg.trigger === "gmail_invoice"
              ? `
            <div class="form-group">
              <label class="form-label" for="gen-gmail-query">Gmail検索条件</label>
              <input type="text" id="gen-gmail-query" class="form-input" value="${escapeHtml(cfg.gmailQuery)}" />
              <div class="form-hint">例：is:unread has:attachment subject:請求書</div>
            </div>
          `
              : ""
          }

          ${
            cfg.trigger === "daily_schedule"
              ? `
            <div class="form-group">
              <label class="form-label" for="gen-remind-days">期限リマインド基準（何日以内）</label>
              <input type="number" id="gen-remind-days" class="form-input" min="1" max="30" value="${Number(cfg.remindDays) || 3}" />
            </div>
          `
              : ""
          }

          ${
            cfg.trigger === "sheet_edit"
              ? `
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="gen-watch-col">監視する列（例：F）</label>
                <input type="text" id="gen-watch-col" class="form-input" maxlength="2" value="${escapeHtml(cfg.watchColumn)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="gen-watch-val">発火するステータス値</label>
                <input type="text" id="gen-watch-val" class="form-input" value="${escapeHtml(cfg.watchValue)}" />
              </div>
            </div>
          `
              : ""
          }

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-save-to-ledger">
              ＋ この設計を業務フロー台帳へ登録
            </button>
          </div>
        </div>

        <div class="card">
          <div class="code-toolbar">
            <span class="code-filename">Code.gs（Google Apps Script）</span>
            <div class="btn-row">
              <button type="button" class="btn btn-primary btn-sm" id="btn-copy-code">
                コードをコピー
              </button>
              <button type="button" class="btn btn-sm" id="btn-download-gs">
                .gs保存
              </button>
            </div>
          </div>

          <pre class="code-box"><code id="gas-code-output">${escapeHtml(code)}</code></pre>

          <div class="setup-steps">
            <strong>導入手順（3ステップ）</strong>
            <ol>
              <li>Googleスプレッドシートの上部メニュー「拡張機能」→「Apps Script」を開き、上のコードを貼り付けて保存します。</li>
              <li>左メニュー「プロジェクトの設定」→「スクリプトプロパティ」に、利用するChatwork／Slack／LINEのトークンを登録します。</li>
              <li>左メニュー「トリガー」から起動条件（フォーム送信時・時間主導・編集時など）を追加してテスト実行します。</li>
            </ol>
          </div>
        </div>
      </div>
    `

    const bindInput = (id, key, transform) => {
      const el = document.getElementById(id)
      if (!el) return
      el.addEventListener("input", () => {
        state.generator[key] = transform ? transform(el.value) : el.value
        document.getElementById("gas-code-output").textContent = generateGasCode(state.generator)
        persistState()
      })
    }

    bindInput("gen-name", "workflowName")
    bindInput("gen-sheet", "sheetName")
    bindInput("gen-email", "notifyEmail")
    bindInput("gen-subject", "subjectTitle")
    bindInput("gen-gmail-query", "gmailQuery")
    bindInput("gen-remind-days", "remindDays", (v) => Math.max(1, Number(v) || 1))
    bindInput("gen-watch-col", "watchColumn", (v) => v.toUpperCase())
    bindInput("gen-watch-val", "watchValue")

    document.getElementById("gen-trigger").addEventListener("change", (e) => {
      state.generator.trigger = e.target.value
      persistState()
      renderGeneratorTab()
    })

    panel.querySelectorAll("input[data-action-key]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const key = cb.getAttribute("data-action-key")
        state.generator.actions[key] = cb.checked
        cb.closest(".check-card").classList.toggle("checked", cb.checked)
        document.getElementById("gas-code-output").textContent = generateGasCode(state.generator)
        persistState()
      })
    })

    document.getElementById("btn-copy-code").addEventListener("click", () => {
      copyToClipboard(generateGasCode(state.generator), "GASコードをコピーしました")
    })

    document.getElementById("btn-download-gs").addEventListener("click", () => {
      downloadFile(
        "yoom-daitai-Code.gs",
        generateGasCode(state.generator),
        "text/plain;charset=utf-8",
      )
      showToast("yoom-daitai-Code.gs をダウンロードしました")
    })

    document.getElementById("btn-save-to-ledger").addEventListener("click", () => {
      const trigObj = TRIGGER_OPTIONS.find((t) => t.value === state.generator.trigger)
      const selectedActions = actionItems
        .filter((a) => state.generator.actions[a.key])
        .map((a) => a.title)
      const newItem = {
        id: `ym-${Date.now()}`,
        name: state.generator.workflowName.trim() || "新規業務自動化フロー",
        trigger: trigObj ? trigObj.label.split("（")[0] : "フォーム送信",
        actions: selectedActions.join(" → ") || "ログ記録",
        monthlyRuns: 200,
        stepsPerRun: Math.max(1, selectedActions.length),
        status: "gas_candidate",
        owner: "担当者未設定",
        notes:
          "GASコード生成画面から登録。テスト実行後にステータスを「GAS移行済」へ更新してください。",
        updatedAt: new Date().toISOString().slice(0, 10),
      }
      state.workflows.unshift(newItem)
      persistState()
      showToast("業務フロー台帳へ登録しました")
      switchTab("workflows")
    })
  }

  // Render: Tab 2 (Workflows)
  function renderWorkflowsTab() {
    const panel = document.getElementById("tab-workflows")
    const stats = computeWorkflowStats()
    const query = (state.filters.query || "").trim().toLowerCase()
    const statusFilter = state.filters.status || "all"

    const filtered = state.workflows.filter((wf) => {
      if (statusFilter !== "all" && wf.status !== statusFilter) return false
      if (!query) return true
      const hay = `${wf.name} ${wf.trigger} ${wf.actions} ${wf.owner} ${wf.notes}`.toLowerCase()
      return hay.includes(query)
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録フロー数</div>
          <div class="kpi-value">${stats.count} 件</div>
          <div class="kpi-sub">移行済 ${stats.doneCount} / 候補 ${stats.candidateCount} / 継続 ${stats.keepCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">月間総タスク数</div>
          <div class="kpi-value accent">${stats.totalTasks.toLocaleString("ja-JP")}</div>
          <div class="kpi-sub">実行回数 × ステップ数の合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">GAS移行済</div>
          <div class="kpi-value success">${stats.doneCount} 件</div>
          <div class="kpi-sub">自社GASで月額0円運用中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">削減見込タスク</div>
          <div class="kpi-value primary">${stats.replaceableTasks.toLocaleString("ja-JP")}</div>
          <div class="kpi-sub">GAS移行済＋移行候補の合計</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">業務自動化フロー台帳</h2>
            <p class="card-subtitle">Yoomで動かしている業務フローを棚卸しし、GAS移行とYoom継続を仕分けできます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-workflow">＋ フローを追加</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="wf-search" class="form-input" placeholder="フロー名・トリガー・担当者・メモで検索" value="${escapeHtml(state.filters.query)}" />
          <select id="wf-status-filter" class="form-select">
            <option value="all" ${statusFilter === "all" ? "selected" : ""}>ステータス：すべて</option>
            <option value="gas_done" ${statusFilter === "gas_done" ? "selected" : ""}>GAS移行済</option>
            <option value="gas_candidate" ${statusFilter === "gas_candidate" ? "selected" : ""}>移行候補</option>
            <option value="keep_yoom" ${statusFilter === "keep_yoom" ? "selected" : ""}>Yoom継続</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="empty-state">
            <h3>該当するフローがありません</h3>
            <p>検索条件を変更するか、新しい業務フローを登録してください。</p>
            <button type="button" class="btn btn-primary btn-sm" id="btn-empty-add">＋ フローを追加</button>
          </div>
        `
            : `
          <div class="workflow-list">
            ${filtered
              .map((wf) => {
                const meta = STATUS_META[wf.status] || STATUS_META.gas_candidate
                const tasks = (Number(wf.monthlyRuns) || 0) * (Number(wf.stepsPerRun) || 1)
                return `
                  <article class="workflow-item">
                    <div class="workflow-top">
                      <div class="workflow-title-wrap">
                        <h3 class="workflow-name">${escapeHtml(wf.name)}</h3>
                        <span class="badge ${meta.badgeClass}">${meta.label}</span>
                      </div>
                      <span class="badge" style="background:var(--surface-muted);border:1px solid var(--border);">月 ${tasks.toLocaleString("ja-JP")} タスク</span>
                    </div>
                    <div class="workflow-meta">
                      <span><strong>トリガー：</strong>${escapeHtml(wf.trigger)}</span>
                      <span><strong>アクション：</strong>${escapeHtml(wf.actions)}</span>
                      <span><strong>担当：</strong>${escapeHtml(wf.owner || "未設定")}</span>
                      <span><strong>更新日：</strong>${escapeHtml(wf.updatedAt || "-")}</span>
                    </div>
                    ${wf.notes ? `<p class="workflow-notes">${escapeHtml(wf.notes)}</p>` : ""}
                    <div class="workflow-actions">
                      <button type="button" class="btn btn-sm" data-gen-id="${escapeHtml(wf.id)}">⚡ GAS生成へ反映</button>
                      <button type="button" class="btn btn-sm" data-edit-id="${escapeHtml(wf.id)}">編集</button>
                      <button type="button" class="btn btn-sm btn-danger" data-del-id="${escapeHtml(wf.id)}">削除</button>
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

    document
      .getElementById("btn-add-workflow")
      .addEventListener("click", () => openWorkflowModal(null))
    const emptyAdd = document.getElementById("btn-empty-add")
    if (emptyAdd) emptyAdd.addEventListener("click", () => openWorkflowModal(null))

    document.getElementById("wf-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      persistState()
      renderWorkflowsTab()
    })

    document.getElementById("wf-status-filter").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderWorkflowsTab()
    })

    panel.querySelectorAll("[data-gen-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const wf = state.workflows.find((item) => item.id === btn.getAttribute("data-gen-id"))
        if (!wf) return
        state.generator.workflowName = wf.name
        if (wf.trigger.includes("Gmail") || wf.trigger.includes("メール")) {
          state.generator.trigger = "gmail_invoice"
        } else if (wf.trigger.includes("タイマー") || wf.trigger.includes("毎")) {
          state.generator.trigger = "daily_schedule"
        } else if (wf.trigger.includes("Webhook") || wf.trigger.includes("kintone")) {
          state.generator.trigger = "webhook_post"
        } else if (wf.trigger.includes("スプレッドシート")) {
          state.generator.trigger = "sheet_edit"
        } else {
          state.generator.trigger = "form_submit"
        }
        state.generator.actions.chatwork_notify = wf.actions.includes("Chatwork")
        state.generator.actions.slack_webhook = wf.actions.includes("Slack")
        state.generator.actions.line_notify = wf.actions.includes("LINE")
        state.generator.actions.gmail_notify =
          wf.actions.includes("メール") || wf.actions.includes("Gmail")
        state.generator.actions.sheet_log =
          wf.actions.includes("シート") || wf.actions.includes("記帳")
        persistState()
        switchTab("generator")
        showToast("選択したフローの条件をGAS生成画面へ反映しました")
      })
    })

    panel.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const wf = state.workflows.find((item) => item.id === btn.getAttribute("data-edit-id"))
        if (wf) openWorkflowModal(wf)
      })
    })

    panel.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-id")
        const wf = state.workflows.find((item) => item.id === id)
        if (!wf) return
        if (!window.confirm(`「${wf.name}」を台帳から削除しますか？`)) return
        state.workflows = state.workflows.filter((item) => item.id !== id)
        persistState()
        renderWorkflowsTab()
        showToast("フローを削除しました")
      })
    })
  }

  function openWorkflowModal(wf) {
    editingWorkflowId = wf ? wf.id : null
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${wf ? "業務フローを編集" : "新規業務フローを追加"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="workflow-modal-form">
          <div class="form-group">
            <label class="form-label" for="m-name">フロー名 *</label>
            <input type="text" id="m-name" class="form-input" required value="${escapeHtml(wf ? wf.name : "")}" placeholder="例：問い合わせフォーム受付 → Chatwork通知" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-trigger">トリガー *</label>
              <input type="text" id="m-trigger" class="form-input" required value="${escapeHtml(wf ? wf.trigger : "Googleフォーム送信")}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-status">移行ステータス</label>
              <select id="m-status" class="form-select">
                <option value="gas_candidate" ${!wf || wf.status === "gas_candidate" ? "selected" : ""}>移行候補</option>
                <option value="gas_done" ${wf && wf.status === "gas_done" ? "selected" : ""}>GAS移行済</option>
                <option value="keep_yoom" ${wf && wf.status === "keep_yoom" ? "selected" : ""}>Yoom継続</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-actions">実行アクション *</label>
            <input type="text" id="m-actions" class="form-input" required value="${escapeHtml(wf ? wf.actions : "スプレッドシート記帳 → Chatwork通知")}" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-runs">月間実行回数</label>
              <input type="number" id="m-runs" class="form-input" min="0" value="${wf ? Number(wf.monthlyRuns) : 200}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-steps">1回あたりステップ数</label>
              <input type="number" id="m-steps" class="form-input" min="1" value="${wf ? Number(wf.stepsPerRun) : 3}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-owner">担当部署・担当者</label>
            <input type="text" id="m-owner" class="form-input" value="${escapeHtml(wf ? wf.owner : "")}" placeholder="例：営業部・佐藤" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-notes">メモ・移行判断理由</label>
            <textarea id="m-notes" class="form-textarea">${escapeHtml(wf ? wf.notes : "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${wf ? "更新する" : "追加する"}</button>
          </div>
        </form>
      </div>
    `

    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
      editingWorkflowId = null
    }

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("workflow-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("m-name").value.trim()
      if (!name) return
      const payload = {
        id: editingWorkflowId || `ym-${Date.now()}`,
        name,
        trigger: document.getElementById("m-trigger").value.trim() || "フォーム送信",
        actions: document.getElementById("m-actions").value.trim() || "シート記帳",
        monthlyRuns: Math.max(0, Number(document.getElementById("m-runs").value) || 0),
        stepsPerRun: Math.max(1, Number(document.getElementById("m-steps").value) || 1),
        status: document.getElementById("m-status").value,
        owner: document.getElementById("m-owner").value.trim(),
        notes: document.getElementById("m-notes").value.trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
      }

      if (editingWorkflowId) {
        state.workflows = state.workflows.map((item) =>
          item.id === editingWorkflowId ? payload : item,
        )
        showToast("フローを更新しました")
      } else {
        state.workflows.unshift(payload)
        showToast("新しいフローを追加しました")
      }
      persistState()
      closeModal()
      renderWorkflowsTab()
    })
  }

  // Render: Tab 3 (Simulator)
  function renderSimulatorTab() {
    const panel = document.getElementById("tab-simulator")
    const sim = state.simulator
    const stats = computeWorkflowStats()
    const est = estimateYoomCost(sim.monthlyTasks, sim.plan)
    const annualYoom = est.priceYen * 12
    const annualGas = 0
    const annualSavings = annualYoom - annualGas
    const maxAnnual = Math.max(annualYoom, 10000)

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Yoom オペレーション課金 vs GAS（月額0円）試算</h2>
            <p class="card-subtitle">月間タスク数に応じて、Yoom継続時とGoogle Apps Script自作時の年間コスト差を試算します。</p>
          </div>
          <button type="button" class="btn btn-accent btn-sm" id="btn-sync-ledger-tasks">
            台帳の削減見込（${stats.replaceableTasks.toLocaleString("ja-JP")}タスク）を反映
          </button>
        </div>

        <div class="form-group">
          <label class="form-label" for="sim-tasks-range">月間タスク数（オペレーション数）</label>
          <div class="range-wrap">
            <input type="range" id="sim-tasks-range" min="0" max="50000" step="100" value="${sim.monthlyTasks}" />
            <input type="number" id="sim-tasks-num" class="form-input" min="0" max="100000" step="100" value="${sim.monthlyTasks}" />
            <span>タスク / 月</span>
          </div>
        </div>

        <div class="form-group" style="max-width:320px;">
          <label class="form-label" for="sim-plan">比較基準プラン</label>
          <select id="sim-plan" class="form-select">
            <option value="mini" ${sim.plan === "mini" ? "selected" : ""}>ミニ〜標準段階プラン</option>
            <option value="team" ${sim.plan === "team" ? "selected" : ""}>チーム以上（複数名運用）</option>
          </select>
        </div>

        <div class="compare-grid">
          <div class="compare-card">
            <div class="compare-label">Yoom 参考月額（年額換算目安）</div>
            <div class="compare-price">${formatYen(est.priceYen)}<span style="font-size:0.85rem;"> / 月</span></div>
            <p class="compare-detail">${escapeHtml(est.label)}（年間 ${formatYen(annualYoom)}）</p>
          </div>
          <div class="compare-card">
            <div class="compare-label">Google Apps Script（GAS自作）</div>
            <div class="compare-price">0円<span style="font-size:0.85rem;"> / 月</span></div>
            <p class="compare-detail">Google Workspace / 無料Googleアカウントの標準枠内</p>
          </div>
          <div class="compare-card highlight">
            <div class="compare-label">年間コスト削減見込み</div>
            <div class="compare-price">${formatYen(annualSavings)}<span style="font-size:0.85rem;"> / 年</span></div>
            <p class="compare-detail">3年換算で ${formatYen(annualSavings * 3)} の固定費圧縮</p>
          </div>
        </div>

        <div class="bar-chart">
          <div class="bar-row">
            <div class="bar-row-label">
              <span>Yoom 年間コスト目安</span>
              <span>${formatYen(annualYoom)}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill saas" style="width:${Math.min(100, Math.round((annualYoom / maxAnnual) * 100))}%"></div>
            </div>
          </div>
          <div class="bar-row">
            <div class="bar-row-label">
              <span>GAS自作 年間コスト</span>
              <span>0円</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill gas" style="width:2%"></div>
            </div>
          </div>
        </div>

        <div class="info-box">
          <strong>ハイブリッド運用のポイント：</strong>
          Googleフォーム・Gmail・スプレッドシート・Chatwork・Slack・LINEの定型通知はGASへ寄せてタスク消費を抑え、freeeやkintoneの複雑なOAuth承認フローだけYoomの低位プランに残すのが最も安全で高コスパです。
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Google Apps Script（GAS）主な無料クォータ目安</h3>
        <div class="table-scroll">
          <table class="quota-table">
            <thead>
              <tr>
                <th>項目</th>
                <th>無料Googleアカウント</th>
                <th>Google Workspace</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>メール送信（MailApp / GmailApp）</td>
                <td>100通 / 日</td>
                <td>1,500通 / 日</td>
              </tr>
              <tr>
                <td>外部API・Webhook呼び出し（UrlFetch）</td>
                <td>20,000回 / 日</td>
                <td>100,000回 / 日</td>
              </tr>
              <tr>
                <td>トリガー合計実行時間</td>
                <td>90分 / 日</td>
                <td>6時間 / 日</td>
              </tr>
              <tr>
                <td>1回あたりの最大実行時間</td>
                <td>6分 / 回</td>
                <td>6分 / 回</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `

    const updateTasks = (val) => {
      state.simulator.monthlyTasks = Math.max(0, Number(val) || 0)
      persistState()
      renderSimulatorTab()
    }

    document.getElementById("sim-tasks-range").addEventListener("input", (e) => {
      updateTasks(e.target.value)
    })
    document.getElementById("sim-tasks-num").addEventListener("change", (e) => {
      updateTasks(e.target.value)
    })
    document.getElementById("sim-plan").addEventListener("change", (e) => {
      state.simulator.plan = e.target.value
      persistState()
      renderSimulatorTab()
    })
    document.getElementById("btn-sync-ledger-tasks").addEventListener("click", () => {
      state.simulator.monthlyTasks = stats.replaceableTasks
      persistState()
      renderSimulatorTab()
      showToast("台帳の削減見込タスク数を試算へ反映しました")
    })
  }

  // Render: Tab 4 (Data Management)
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
            業務フロー台帳の全件を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            フロー台帳・GAS生成設定・試算設定をまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプルフロー6件を復元するか、台帳を0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "フロー名",
        "トリガー",
        "実行アクション",
        "月間実行回数",
        "ステップ数",
        "月間タスク数",
        "ステータス",
        "担当者",
        "メモ",
        "更新日",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.workflows.map((wf) => [
        wf.id,
        wf.name,
        wf.trigger,
        wf.actions,
        wf.monthlyRuns,
        wf.stepsPerRun,
        (Number(wf.monthlyRuns) || 0) * (Number(wf.stepsPerRun) || 1),
        (STATUS_META[wf.status] && STATUS_META[wf.status].label) || wf.status,
        wf.owner,
        wf.notes,
        wf.updatedAt,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`yoom-daitai-workflows-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `yoom-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.workflows)) {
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
      if (!window.confirm("現在の台帳をサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全業務フローを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.workflows = []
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
    if (tabName === "generator") renderGeneratorTab()
    if (tabName === "workflows") renderWorkflowsTab()
    if (tabName === "simulator") renderSimulatorTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderGeneratorTab()
    renderWorkflowsTab()
    renderSimulatorTab()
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
