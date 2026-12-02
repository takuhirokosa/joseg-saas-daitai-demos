;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_zapier_daitai_v1"
  const SAVE_FILENAME = "zapier-daitai-data.json"

  // Verified Zapier pricing tiers (monthly USD, annual billing base)
  // Professional: starts at $19.99/mo (750 tasks)
  // Team: starts at $69/mo (2,000 tasks)
  const ZAPIER_TIERS = {
    professional: [
      { maxTasks: 100, priceUsd: 0, label: "Free（100タスク / 単発のみ）" },
      { maxTasks: 750, priceUsd: 19.99, label: "Professional（750タスク）" },
      { maxTasks: 2000, priceUsd: 49, label: "Professional（2,000タスク）" },
      { maxTasks: 5000, priceUsd: 89, label: "Professional（5,000タスク）" },
      { maxTasks: 10000, priceUsd: 129, label: "Professional（10,000タスク）" },
      { maxTasks: 20000, priceUsd: 189, label: "Professional（20,000タスク）" },
      { maxTasks: 50000, priceUsd: 289, label: "Professional（50,000タスク）" },
    ],
    team: [
      { maxTasks: 2000, priceUsd: 69, label: "Team（2,000タスク）" },
      { maxTasks: 5000, priceUsd: 129, label: "Team（5,000タスク）" },
      { maxTasks: 10000, priceUsd: 199, label: "Team（10,000タスク）" },
      { maxTasks: 20000, priceUsd: 299, label: "Team（20,000タスク）" },
      { maxTasks: 50000, priceUsd: 399, label: "Team（50,000タスク）" },
    ],
  }

  const STATUS_META = {
    gas_done: { label: "GAS移行済", badgeClass: "badge-done" },
    gas_candidate: { label: "GAS移行候補", badgeClass: "badge-candidate" },
    keep_zapier: { label: "Zapier維持", badgeClass: "badge-keep" },
  }

  const TRIGGER_OPTIONS = [
    { value: "form_submit", label: "Googleフォーム送信時（onFormSubmit）" },
    { value: "daily_schedule", label: "毎日・定期リマインド（時間主導トリガー）" },
    { value: "webhook_post", label: "外部Webhook受信時（Webアプリ doPost）" },
    { value: "sheet_edit", label: "スプレッドシートのステータス変更時（onEdit）" },
  ]

  function createSampleWorkflows() {
    const now = new Date().toISOString().slice(0, 10)
    return [
      {
        id: "wf-1",
        name: "問い合わせフォーム受付 → 台帳記録＆Slack・Gmail通知",
        trigger: "Googleフォーム送信",
        actions: "スプレッドシート記録 → Gmail自動返信 → Slack通知",
        monthlyRuns: 240,
        stepsPerRun: 3,
        status: "gas_done",
        owner: "総務・佐藤",
        notes: "Googleフォーム＋スプレッドシート完結。GASのonFormSubmitで月額0円へ完全移行済。",
        updatedAt: now,
      },
      {
        id: "wf-2",
        name: "未入金請求書の期日3日前リマインド",
        trigger: "毎朝9時タイマー",
        actions: "スプレッドシート抽出 → 担当者へGmail＆Slack通知",
        monthlyRuns: 180,
        stepsPerRun: 2,
        status: "gas_done",
        owner: "経理・田中",
        notes: "時間主導トリガーで毎朝実行。ステータス列が『未入金』かつ期日3日以内の行だけ通知。",
        updatedAt: now,
      },
      {
        id: "wf-3",
        name: "ホームページWebhook → LINE＆社内メール通知",
        trigger: "Webhook受信（POST）",
        actions: "スプレッドシート記録 → LINE Messaging API通知 → Gmail通知",
        monthlyRuns: 450,
        stepsPerRun: 3,
        status: "gas_candidate",
        owner: "営業・鈴木",
        notes: "現在Zapierで月1,350タスク消費。GASのdoPost(e)でそのまま代替可能。",
        updatedAt: now,
      },
      {
        id: "wf-4",
        name: "案件ステータス『成約』変更 → 制作チャットへ通知",
        trigger: "スプレッドシート編集",
        actions: "Slack通知 → 確認メール送信",
        monthlyRuns: 120,
        stepsPerRun: 2,
        status: "gas_candidate",
        owner: "営業・鈴木",
        notes: "単純な条件分岐とWebhook通知のみなのでGASへ移行予定。",
        updatedAt: now,
      },
      {
        id: "wf-5",
        name: "海外CRM（HubSpot）⇄ 会計・MA多段同期",
        trigger: "HubSpotステータス更新",
        actions: "複数マイナーSaaS間の双方向同期・OAuth自動更新",
        monthlyRuns: 90,
        stepsPerRun: 3,
        status: "keep_zapier",
        owner: "マーケ・高橋",
        notes: "OAuthトークン更新とAPI仕様変更の追従コストが高いため、Zapier維持が妥当。",
        updatedAt: now,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "generator",
      generator: {
        workflowName: "問い合わせ受付 → 台帳記録＆Slack・Gmail通知",
        trigger: "form_submit",
        actions: {
          sheet_log: true,
          gmail_notify: true,
          slack_webhook: true,
          line_notify: false,
        },
        sheetName: "問い合わせ台帳",
        notifyEmail: "info@example.com",
        subjectTitle: "【新規受付】フォームから問い合わせがありました",
        remindDays: 3,
        watchColumn: "D",
        watchValue: "成約",
      },
      workflows: createSampleWorkflows(),
      filters: {
        query: "",
        status: "all",
      },
      simulator: {
        monthlyTasks: 2500,
        plan: "professional",
        usdJpy: 150,
      },
    }
  }

  let state = loadState()
  let dirHandle = null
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

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch {
      showToast("ブラウザ保存に失敗しました。容量をご確認ください。")
    }
    if (dirHandle) {
      try {
        const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(JSON.stringify(state, null, 2))
        await writable.close()
      } catch {
        showToast("PCフォルダへの自動書き込みに失敗しました。再接続してください。")
      }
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

  function estimateZapierCost(monthlyTasks, plan) {
    const tasks = Math.max(0, Number(monthlyTasks) || 0)
    const tiers = ZAPIER_TIERS[plan] || ZAPIER_TIERS.professional
    if (tasks === 0) {
      return { priceUsd: 0, label: "タスクなし（0円）", overLimit: false }
    }
    for (const tier of tiers) {
      if (tasks <= tier.maxTasks) {
        return { priceUsd: tier.priceUsd, label: tier.label, overLimit: false }
      }
    }
    const last = tiers[tiers.length - 1]
    return {
      priceUsd: last.priceUsd,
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

    const rate = Number(state.simulator.usdJpy) || 150
    const plan = state.simulator.plan || "professional"
    const totalEstimate = estimateZapierCost(totalTasks, plan)
    const remainingTasks = Math.max(0, totalTasks - replaceableTasks)
    const afterEstimate = estimateZapierCost(remainingTasks, plan)
    const monthlySavedUsd = Math.max(0, totalEstimate.priceUsd - afterEstimate.priceUsd)

    return {
      totalCount: state.workflows.length,
      doneCount,
      candidateCount,
      keepCount,
      totalTasks,
      replaceableTasks,
      remainingTasks,
      monthlyBeforeYen: totalEstimate.priceUsd * rate,
      monthlyAfterYen: afterEstimate.priceUsd * rate,
      annualSavedYen: monthlySavedUsd * rate * 12,
      totalTierLabel: totalEstimate.label,
    }
  }

  function generateGasCode() {
    const g = state.generator
    const sheetName = escapeJsString(g.sheetName.trim() || "自動化台帳")
    const notifyEmail = escapeJsString(g.notifyEmail.trim() || "info@example.com")
    const subjectTitle = escapeJsString(
      g.subjectTitle.trim() || "【自動通知】新しいイベントが発生しました",
    )
    const workflowName = g.workflowName.trim() || "業務自動化フロー"
    const remindDays = Math.max(0, Number(g.remindDays) || 3)
    const watchCol = (g.watchColumn || "D").toUpperCase().replace(/[^A-Z]/g, "") || "D"
    const watchVal = escapeJsString(g.watchValue.trim() || "成約")

    const acts = g.actions
    const lines = []

    lines.push("/**")
    lines.push(` * 業務名: ${workflowName}`)
    lines.push(" * 生成元: GAS自動化ワークベンチ（Zapier代替・無料体験版）")
    lines.push(" *")
    lines.push(" * 【事前準備（スクリプトプロパティ推奨）】")
    if (acts.slack_webhook) {
      lines.push(" * - SLACK_WEBHOOK_URL : SlackのIncoming Webhook URL")
    }
    if (acts.line_notify) {
      lines.push(" * - LINE_CHANNEL_ACCESS_TOKEN : LINE Messaging API チャネルアクセストークン")
      lines.push(" * - LINE_TO_ID : 送信先のユーザーIDまたはグループID")
    }
    lines.push(
      " * ※トークン類はコードへ直書きせず、Apps Scriptの『プロジェクトの設定 ＞ スクリプトプロパティ』へ登録してください。",
    )
    lines.push(" */")
    lines.push("")
    lines.push("const CONFIG = {")
    lines.push(`  SHEET_NAME: "${sheetName}",`)
    lines.push(`  NOTIFY_EMAIL: "${notifyEmail}",`)
    lines.push(`  SUBJECT_TITLE: "${subjectTitle}",`)
    if (g.trigger === "daily_schedule") {
      lines.push(`  REMIND_DAYS_BEFORE: ${remindDays},`)
    }
    if (g.trigger === "sheet_edit") {
      lines.push(`  WATCH_COLUMN_LETTER: "${watchCol}",`)
      lines.push(`  WATCH_VALUE: "${watchVal}",`)
    }
    lines.push("};")
    lines.push("")

    // Main trigger function
    if (g.trigger === "form_submit") {
      lines.push("// トリガー設定: スプレッドシートの『フォーム送信時』に onFormSubmit を割り当て")
      lines.push("function onFormSubmit(e) {")
      lines.push("  try {")
      lines.push(
        "    const namedValues = (e && e.namedValues) ? e.namedValues : { テスト項目: ['動作確認データ'] };",
      )
      lines.push(
        "    const timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');",
      )
      lines.push("    const summaryLines = Object.keys(namedValues).map(function (key) {")
      lines.push("      return key + ': ' + (namedValues[key] || []).join(', ');")
      lines.push("    });")
      lines.push(
        "    const messageBody = '受付日時: ' + timestamp + '\\n' + summaryLines.join('\\n');",
      )
      lines.push("")
      if (acts.sheet_log) {
        lines.push(
          "    appendLogRow_([timestamp, 'フォーム送信', summaryLines.join(' / '), '未対応']);",
        )
      }
      if (acts.gmail_notify) {
        lines.push(
          "    sendEmailNotification_(CONFIG.NOTIFY_EMAIL, CONFIG.SUBJECT_TITLE, messageBody);",
        )
      }
      if (acts.slack_webhook) {
        lines.push("    sendSlackNotification_(CONFIG.SUBJECT_TITLE + '\\n' + messageBody);")
      }
      if (acts.line_notify) {
        lines.push("    sendLinePush_(CONFIG.SUBJECT_TITLE + '\\n' + messageBody);")
      }
      lines.push("  } catch (err) {")
      lines.push("    console.error('onFormSubmit error:', err);")
      lines.push("    throw err;")
      lines.push("  }")
      lines.push("}")
    } else if (g.trigger === "daily_schedule") {
      lines.push(
        "// トリガー設定: 時間主導型（毎日・午前9時〜10時など）に sendDailyReminders を割り当て",
      )
      lines.push(
        "// シート想定列: A=案件名, B=担当者, C=期日(yyyy-MM-dd), D=ステータス（'完了'以外を対象）",
      )
      lines.push("function sendDailyReminders() {")
      lines.push("  try {")
      lines.push("    const ss = SpreadsheetApp.getActiveSpreadsheet();")
      lines.push("    const sheet = ss.getSheetByName(CONFIG.SHEET_NAME);")
      lines.push("    if (!sheet) throw new Error('シートが見つかりません: ' + CONFIG.SHEET_NAME);")
      lines.push("")
      lines.push("    const rows = sheet.getDataRange().getValues();")
      lines.push("    const today = new Date();")
      lines.push("    today.setHours(0, 0, 0, 0);")
      lines.push("    const targets = [];")
      lines.push("")
      lines.push("    for (let i = 1; i < rows.length; i++) {")
      lines.push("      const title = rows[i][0];")
      lines.push("      const owner = rows[i][1];")
      lines.push("      const dueRaw = rows[i][2];")
      lines.push("      const status = String(rows[i][3] || '');")
      lines.push("      if (!title || !dueRaw || status === '完了') continue;")
      lines.push("")
      lines.push("      const dueDate = new Date(dueRaw);")
      lines.push("      dueDate.setHours(0, 0, 0, 0);")
      lines.push(
        "      const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));",
      )
      lines.push("      if (diffDays <= CONFIG.REMIND_DAYS_BEFORE) {")
      lines.push(
        "        targets.push('・' + title + '（担当: ' + owner + ' / 期日: ' + Utilities.formatDate(dueDate, 'Asia/Tokyo', 'yyyy-MM-dd') + ' / 残' + diffDays + '日）');",
      )
      lines.push("      }")
      lines.push("    }")
      lines.push("")
      lines.push("    if (targets.length === 0) {")
      lines.push("      console.log('本日のリマインド対象はありません。');")
      lines.push("      return;")
      lines.push("    }")
      lines.push("")
      lines.push(
        "    const messageBody = '期日が近い案件が ' + targets.length + ' 件あります。\\n\\n' + targets.join('\\n');",
      )
      if (acts.sheet_log) {
        lines.push(
          "    appendLogRow_([Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'), '定期リマインド', targets.length + '件通知', '送信済']);",
        )
      }
      if (acts.gmail_notify) {
        lines.push(
          "    sendEmailNotification_(CONFIG.NOTIFY_EMAIL, CONFIG.SUBJECT_TITLE, messageBody);",
        )
      }
      if (acts.slack_webhook) {
        lines.push("    sendSlackNotification_(CONFIG.SUBJECT_TITLE + '\\n' + messageBody);")
      }
      if (acts.line_notify) {
        lines.push("    sendLinePush_(CONFIG.SUBJECT_TITLE + '\\n' + messageBody);")
      }
      lines.push("  } catch (err) {")
      lines.push("    console.error('sendDailyReminders error:', err);")
      lines.push("    throw err;")
      lines.push("  }")
      lines.push("}")
    } else if (g.trigger === "webhook_post") {
      lines.push(
        "// デプロイ設定: 『デプロイ ＞ 新しいデプロイ ＞ ウェブアプリ』でURLを発行し、外部サービスのWebhook先へ設定",
      )
      lines.push("function doPost(e) {")
      lines.push("  try {")
      lines.push(
        "    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';",
      )
      lines.push("    const payload = JSON.parse(rawBody);")
      lines.push(
        "    const timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');",
      )
      lines.push("    const summary = Object.keys(payload).map(function (k) {")
      lines.push("      return k + ': ' + String(payload[k]);")
      lines.push("    }).join('\\n') || '(空のWebhookデータ)';")
      lines.push("    const messageBody = '受信日時: ' + timestamp + '\\n' + summary;")
      lines.push("")
      if (acts.sheet_log) {
        lines.push(
          "    appendLogRow_([timestamp, 'Webhook受信', rawBody.slice(0, 500), '受付済']);",
        )
      }
      if (acts.gmail_notify) {
        lines.push(
          "    sendEmailNotification_(CONFIG.NOTIFY_EMAIL, CONFIG.SUBJECT_TITLE, messageBody);",
        )
      }
      if (acts.slack_webhook) {
        lines.push("    sendSlackNotification_(CONFIG.SUBJECT_TITLE + '\\n' + messageBody);")
      }
      if (acts.line_notify) {
        lines.push("    sendLinePush_(CONFIG.SUBJECT_TITLE + '\\n' + messageBody);")
      }
      lines.push("")
      lines.push("    return ContentService.createTextOutput(JSON.stringify({ ok: true }))")
      lines.push("      .setMimeType(ContentService.MimeType.JSON);")
      lines.push("  } catch (err) {")
      lines.push("    console.error('doPost error:', err);")
      lines.push(
        "    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.message }))",
      )
      lines.push("      .setMimeType(ContentService.MimeType.JSON);")
      lines.push("  }")
      lines.push("}")
    } else {
      lines.push(
        "// トリガー設定: インストール型トリガー『スプレッドシート編集時』に onStatusChange を割り当て",
      )
      lines.push(
        "// ※単純な onEdit では外部通信（Slack/LINE/Gmail）が権限エラーになるため、必ずインストール型トリガーにしてください",
      )
      lines.push("function onStatusChange(e) {")
      lines.push("  try {")
      lines.push("    if (!e || !e.range) return;")
      lines.push("    const sheet = e.range.getSheet();")
      lines.push("    if (sheet.getName() !== CONFIG.SHEET_NAME) return;")
      lines.push("")
      lines.push("    const colIndex = columnLetterToIndex_(CONFIG.WATCH_COLUMN_LETTER);")
      lines.push("    if (e.range.getColumn() !== colIndex) return;")
      lines.push("    if (String(e.value || '') !== CONFIG.WATCH_VALUE) return;")
      lines.push("")
      lines.push("    const rowNum = e.range.getRow();")
      lines.push(
        "    const rowValues = sheet.getRange(rowNum, 1, 1, sheet.getLastColumn()).getValues()[0];",
      )
      lines.push(
        "    const timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');",
      )
      lines.push(
        "    const messageBody = '更新日時: ' + timestamp + '\\n対象行: ' + rowNum + '行目\\n値: ' + rowValues.join(' / ');",
      )
      lines.push("")
      if (acts.sheet_log) {
        lines.push(
          "    appendLogRow_([timestamp, 'ステータス変更(' + CONFIG.WATCH_VALUE + ')', rowValues.join(' / '), '通知済']);",
        )
      }
      if (acts.gmail_notify) {
        lines.push(
          "    sendEmailNotification_(CONFIG.NOTIFY_EMAIL, CONFIG.SUBJECT_TITLE, messageBody);",
        )
      }
      if (acts.slack_webhook) {
        lines.push("    sendSlackNotification_(CONFIG.SUBJECT_TITLE + '\\n' + messageBody);")
      }
      if (acts.line_notify) {
        lines.push("    sendLinePush_(CONFIG.SUBJECT_TITLE + '\\n' + messageBody);")
      }
      lines.push("  } catch (err) {")
      lines.push("    console.error('onStatusChange error:', err);")
      lines.push("    throw err;")
      lines.push("  }")
      lines.push("}")
      lines.push("")
      lines.push("function columnLetterToIndex_(letter) {")
      lines.push("  let col = 0;")
      lines.push("  for (let i = 0; i < letter.length; i++) {")
      lines.push("    col = col * 26 + (letter.charCodeAt(i) - 64);")
      lines.push("  }")
      lines.push("  return col;")
      lines.push("}")
    }

    // Helper functions based on selected actions
    if (acts.sheet_log) {
      lines.push("")
      lines.push("function appendLogRow_(rowArray) {")
      lines.push("  const ss = SpreadsheetApp.getActiveSpreadsheet();")
      lines.push("  const logSheetName = CONFIG.SHEET_NAME + '_実行ログ';")
      lines.push("  let sheet = ss.getSheetByName(logSheetName);")
      lines.push("  if (!sheet) {")
      lines.push("    sheet = ss.insertSheet(logSheetName);")
      lines.push("    sheet.appendRow(['日時', '種別', '内容', '状態']);")
      lines.push("  }")
      lines.push("  sheet.appendRow(rowArray);")
      lines.push("}")
    }

    if (acts.gmail_notify) {
      lines.push("")
      lines.push("function sendEmailNotification_(to, subject, body) {")
      lines.push("  GmailApp.sendEmail(to, subject, body);")
      lines.push("}")
    }

    if (acts.slack_webhook) {
      lines.push("")
      lines.push("function sendSlackNotification_(text) {")
      lines.push(
        "  const webhookUrl = PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_URL');",
      )
      lines.push("  if (!webhookUrl) {")
      lines.push("    throw new Error('スクリプトプロパティ SLACK_WEBHOOK_URL が未設定です。');")
      lines.push("  }")
      lines.push("  UrlFetchApp.fetch(webhookUrl, {")
      lines.push("    method: 'post',")
      lines.push("    contentType: 'application/json',")
      lines.push("    payload: JSON.stringify({ text: text }),")
      lines.push("    muteHttpExceptions: true,")
      lines.push("  });")
      lines.push("}")
    }

    if (acts.line_notify) {
      lines.push("")
      lines.push("function sendLinePush_(text) {")
      lines.push("  const props = PropertiesService.getScriptProperties();")
      lines.push("  const token = props.getProperty('LINE_CHANNEL_ACCESS_TOKEN');")
      lines.push("  const toId = props.getProperty('LINE_TO_ID');")
      lines.push("  if (!token || !toId) {")
      lines.push(
        "    throw new Error('スクリプトプロパティ LINE_CHANNEL_ACCESS_TOKEN / LINE_TO_ID が未設定です。');",
      )
      lines.push("  }")
      lines.push("  UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {")
      lines.push("    method: 'post',")
      lines.push("    headers: { Authorization: 'Bearer ' + token },")
      lines.push("    contentType: 'application/json',")
      lines.push("    payload: JSON.stringify({")
      lines.push("      to: toId,")
      lines.push("      messages: [{ type: 'text', text: text.slice(0, 4000) }],")
      lines.push("    }),")
      lines.push("    muteHttpExceptions: true,")
      lines.push("  });")
      lines.push("}")
    }

    return lines.join("\n")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 2800)
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    const isConnected = Boolean(dirHandle)
    const supportsPicker = typeof window.showDirectoryPicker === "function"
    const savedNote = lastSavedAt ? `（最終保存 ${lastSavedAt}）` : ""

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="storage-dot ${isConnected ? "connected" : ""}"></span>
          <span>
            保存先: <strong>${isConnected ? `PCフォルダ自動保存中（${escapeHtml(dirHandle.name)} / ${SAVE_FILENAME}）` : "ブラウザ内保存（localStorage）"}</strong>
            ${savedNote}
          </span>
        </div>
        <div class="btn-row">
          ${
            supportsPicker
              ? `<button type="button" class="btn btn-sm" id="btn-bar-pick-dir">${
                  isConnected ? "📁 保存先フォルダを変更" : "📁 PCの指定フォルダへ自動保存"
                }</button>`
              : `<span style="font-size:0.76rem;color:var(--text-muted);">※PC版Chrome/Edgeでフォルダ自動保存に対応</span>`
          }
        </div>
      </div>
    `

    const pickBtn = document.getElementById("btn-bar-pick-dir")
    if (pickBtn) {
      pickBtn.addEventListener("click", connectDirectory)
    }
  }

  async function connectDirectory() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast(
        "お使いのブラウザはPCフォルダ自動保存に対応していません。JSONバックアップをご利用ください。",
      )
      return
    }
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      await persistState()
      showToast(`フォルダ「${dirHandle.name}」へ自動保存を接続しました。`)
      if (state.activeTab === "data") renderDataTab()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続がキャンセルまたは拒否されました。")
      }
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    renderActiveTab()
    persistState()
  }

  function renderActiveTab() {
    if (state.activeTab === "generator") renderGeneratorTab()
    else if (state.activeTab === "workflows") renderWorkflowsTab()
    else if (state.activeTab === "simulator") renderSimulatorTab()
    else if (state.activeTab === "data") renderDataTab()
  }

  function renderGeneratorTab() {
    const container = document.getElementById("tab-generator")
    if (!container) return
    const g = state.generator
    const code = generateGasCode()

    const triggerOptionsHtml = TRIGGER_OPTIONS.map(
      (opt) =>
        `<option value="${opt.value}" ${g.trigger === opt.value ? "selected" : ""}>${escapeHtml(opt.label)}</option>`,
    ).join("")

    const actionMeta = [
      { key: "sheet_log", title: "スプレッドシートへ自動記録", desc: "実行ログシートへ履歴を追記" },
      { key: "gmail_notify", title: "Gmailでメール通知", desc: "GmailApp.sendEmailで自動送信" },
      { key: "slack_webhook", title: "SlackへWebhook通知", desc: "Incoming WebhookへJSON送信" },
      { key: "line_notify", title: "LINEへプッシュ通知", desc: "Messaging APIでテキスト通知" },
    ]

    const actionsHtml = actionMeta
      .map(
        (item) => `
      <label class="check-card ${g.actions[item.key] ? "checked" : ""}">
        <input type="checkbox" data-action-key="${item.key}" ${g.actions[item.key] ? "checked" : ""} />
        <span>
          <span class="check-card-title">${escapeHtml(item.title)}</span>
          <span class="check-card-desc">${escapeHtml(item.desc)}</span>
        </span>
      </label>
    `,
      )
      .join("")

    const extraTriggerFields =
      g.trigger === "daily_schedule"
        ? `
      <div class="form-group">
        <label class="form-label" for="gen-remind-days">何日前の案件からリマインドするか（日）</label>
        <input type="number" min="0" max="60" id="gen-remind-days" class="form-input" value="${escapeHtml(g.remindDays)}" />
        <div class="form-hint">期日まで指定日数以内で、ステータスが「完了」以外の行を通知します。</div>
      </div>`
        : g.trigger === "sheet_edit"
          ? `
      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="gen-watch-col">監視する列（アルファベット）</label>
          <input type="text" maxlength="3" id="gen-watch-col" class="form-input" value="${escapeHtml(g.watchColumn)}" placeholder="例: D" />
        </div>
        <div class="form-group">
          <label class="form-label" for="gen-watch-val">反応させる値</label>
          <input type="text" id="gen-watch-val" class="form-input" value="${escapeHtml(g.watchValue)}" placeholder="例: 成約" />
        </div>
      </div>`
          : ""

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. トリガーと連携先を選ぶ</h2>
              <p class="card-subtitle">条件を選ぶだけで、そのままGoogle Apps Scriptへ貼れるコードを自動生成します。</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="gen-workflow-name">自動化したい業務名</label>
            <input type="text" id="gen-workflow-name" class="form-input" value="${escapeHtml(g.workflowName)}" placeholder="例: 問い合わせ受付 → Slack＆メール通知" />
          </div>

          <div class="form-group">
            <label class="form-label" for="gen-trigger">トリガー（きっかけ）</label>
            <select id="gen-trigger" class="form-select">${triggerOptionsHtml}</select>
          </div>

          <div class="form-group">
            <span class="form-label">連携先・アクション（複数選択可）</span>
            <div class="check-grid">${actionsHtml}</div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gen-sheet-name">対象シート名</label>
              <input type="text" id="gen-sheet-name" class="form-input" value="${escapeHtml(g.sheetName)}" placeholder="例: 問い合わせ台帳" />
            </div>
            <div class="form-group">
              <label class="form-label" for="gen-notify-email">通知先メールアドレス</label>
              <input type="email" id="gen-notify-email" class="form-input" value="${escapeHtml(g.notifyEmail)}" placeholder="info@example.com" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="gen-subject">通知タイトル / メール件名</label>
            <input type="text" id="gen-subject" class="form-input" value="${escapeHtml(g.subjectTitle)}" />
          </div>

          ${extraTriggerFields}

          <div class="btn-row" style="margin-top: 12px;">
            <button type="button" class="btn btn-accent" id="btn-register-from-gen">
              🗂️ この設定を自動化フロー台帳へ登録
            </button>
          </div>
        </div>

        <div class="card">
          <div class="code-toolbar">
            <span class="code-filename">Code.gs（Google Apps Script）</span>
            <div class="btn-row">
              <button type="button" class="btn btn-primary btn-sm" id="btn-copy-gas">📋 1クリックコピー</button>
              <button type="button" class="btn btn-sm" id="btn-download-gas">⬇️ Code.gs保存</button>
            </div>
          </div>

          <pre class="code-box"><code id="gas-code-output">${escapeHtml(code)}</code></pre>

          <div class="setup-steps">
            <strong>📌 Google側への貼り付け3ステップ（月額0円）</strong>
            <ol>
              <li>対象のスプレッドシートを開き、上部メニューの<strong>「拡張機能 ＞ Apps Script」</strong>を開く</li>
              <li>左の <code>コード.gs</code> の中身を消し、上のコードを貼り付けて保存（Ctrl+S / Cmd+S）する</li>
              <li>SlackやLINEを使う場合は<strong>「プロジェクトの設定 ＞ スクリプトプロパティ」</strong>にURL/トークンを登録し、左メニューの<strong>「トリガー」</strong>（または「デプロイ ＞ ウェブアプリ」）を設定する</li>
            </ol>
          </div>
        </div>
      </div>
    `

    // Bind generator inputs without losing focus unnecessarily
    const updateCodeOnly = () => {
      const out = document.getElementById("gas-code-output")
      if (out) out.textContent = generateGasCode()
      persistState()
    }

    document.getElementById("gen-workflow-name").addEventListener("input", (e) => {
      state.generator.workflowName = e.target.value
      updateCodeOnly()
    })

    document.getElementById("gen-trigger").addEventListener("change", (e) => {
      state.generator.trigger = e.target.value
      persistState()
      renderGeneratorTab()
    })

    container.querySelectorAll('input[type="checkbox"][data-action-key]').forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const key = e.target.dataset.actionKey
        const checkedCount = Object.values(state.generator.actions).filter(Boolean).length
        if (!e.target.checked && checkedCount <= 1) {
          e.target.checked = true
          showToast("連携先は最低1つ以上選択してください。")
          return
        }
        state.generator.actions[key] = e.target.checked
        e.target.closest(".check-card").classList.toggle("checked", e.target.checked)
        updateCodeOnly()
      })
    })

    document.getElementById("gen-sheet-name").addEventListener("input", (e) => {
      state.generator.sheetName = e.target.value
      updateCodeOnly()
    })

    document.getElementById("gen-notify-email").addEventListener("input", (e) => {
      state.generator.notifyEmail = e.target.value
      updateCodeOnly()
    })

    document.getElementById("gen-subject").addEventListener("input", (e) => {
      state.generator.subjectTitle = e.target.value
      updateCodeOnly()
    })

    const remindEl = document.getElementById("gen-remind-days")
    if (remindEl) {
      remindEl.addEventListener("input", (e) => {
        state.generator.remindDays = Number(e.target.value) || 0
        updateCodeOnly()
      })
    }

    const colEl = document.getElementById("gen-watch-col")
    if (colEl) {
      colEl.addEventListener("input", (e) => {
        state.generator.watchColumn = e.target.value
        updateCodeOnly()
      })
    }

    const valEl = document.getElementById("gen-watch-val")
    if (valEl) {
      valEl.addEventListener("input", (e) => {
        state.generator.watchValue = e.target.value
        updateCodeOnly()
      })
    }

    document.getElementById("btn-copy-gas").addEventListener("click", async () => {
      const text = generateGasCode()
      try {
        await navigator.clipboard.writeText(text)
        showToast("GASコードをクリップボードへコピーしました！")
      } catch {
        const ta = document.createElement("textarea")
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand("copy")
        document.body.removeChild(ta)
        showToast("GASコードをコピーしました！")
      }
    })

    document.getElementById("btn-download-gas").addEventListener("click", () => {
      downloadFile("Code.gs", generateGasCode(), "text/plain;charset=utf-8")
      showToast("Code.gs をダウンロードしました。")
    })

    document.getElementById("btn-register-from-gen").addEventListener("click", () => {
      const triggerObj = TRIGGER_OPTIONS.find((t) => t.value === state.generator.trigger)
      const selectedActions = []
      if (state.generator.actions.sheet_log) selectedActions.push("スプレッドシート記録")
      if (state.generator.actions.gmail_notify) selectedActions.push("Gmail通知")
      if (state.generator.actions.slack_webhook) selectedActions.push("Slack通知")
      if (state.generator.actions.line_notify) selectedActions.push("LINE通知")

      const newWf = {
        id: "wf-" + Date.now(),
        name: state.generator.workflowName.trim() || "新規GAS自動化フロー",
        trigger: triggerObj ? triggerObj.label.split("（")[0] : "トリガー設定",
        actions: selectedActions.join(" → ") || "GAS処理",
        monthlyRuns: 150,
        stepsPerRun: Math.max(1, selectedActions.length),
        status: "gas_candidate",
        owner: "未設定",
        notes: "GASコード自動生成タブから登録。",
        updatedAt: new Date().toISOString().slice(0, 10),
      }

      state.workflows.unshift(newWf)
      persistState()
      showToast("業務自動化フロー台帳へ登録しました！")
      switchTab("workflows")
    })
  }

  function renderWorkflowsTab() {
    const container = document.getElementById("tab-workflows")
    if (!container) return

    const stats = computeWorkflowStats()
    const query = (state.filters.query || "").trim().toLowerCase()
    const statusFilter = state.filters.status || "all"

    const filtered = state.workflows.filter((wf) => {
      if (statusFilter !== "all" && wf.status !== statusFilter) return false
      if (!query) return true
      const hay = `${wf.name} ${wf.trigger} ${wf.actions} ${wf.owner} ${wf.notes}`.toLowerCase()
      return hay.includes(query)
    })

    let listHtml = ""
    if (state.workflows.length === 0) {
      listHtml = `
        <div class="empty-state">
          <h3>登録されている自動化フローはまだありません</h3>
          <p>社内で動かしているZapやGASを登録すると、月間タスク数と年間削減額を自動で集計します。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-primary" id="btn-empty-add">＋ 新規フローを追加</button>
            <button type="button" class="btn" id="btn-empty-sample">🔄 サンプル5件を投入</button>
          </div>
        </div>
      `
    } else if (filtered.length === 0) {
      listHtml = `
        <div class="empty-state">
          <h3>条件に一致するフローが見つかりませんでした</h3>
          <p>検索キーワードやステータス絞り込みを変更してください。</p>
        </div>
      `
    } else {
      listHtml = `<div class="workflow-list">${filtered
        .map((wf) => {
          const meta = STATUS_META[wf.status] || STATUS_META.gas_candidate
          const monthlyTasks = (Number(wf.monthlyRuns) || 0) * (Number(wf.stepsPerRun) || 1)
          return `
            <article class="workflow-item">
              <div class="workflow-top">
                <div class="workflow-title-wrap">
                  <span class="badge ${meta.badgeClass}">${escapeHtml(meta.label)}</span>
                  <h3 class="workflow-name">${escapeHtml(wf.name)}</h3>
                </div>
                <div class="workflow-actions">
                  <button type="button" class="btn btn-sm" data-wf-to-gen="${escapeHtml(wf.id)}">⚡ GAS生成へ</button>
                  <button type="button" class="btn btn-sm" data-wf-edit="${escapeHtml(wf.id)}">✏️ 編集</button>
                  <button type="button" class="btn btn-danger btn-sm" data-wf-delete="${escapeHtml(wf.id)}">🗑️ 削除</button>
                </div>
              </div>
              <div class="workflow-meta">
                <span>トリガー: <strong>${escapeHtml(wf.trigger)}</strong></span>
                <span>連携先: <strong>${escapeHtml(wf.actions)}</strong></span>
                <span>月間タスク: <strong>${monthlyTasks.toLocaleString("ja-JP")}回</strong>（${Number(wf.monthlyRuns).toLocaleString("ja-JP")}回 × ${Number(wf.stepsPerRun)}ステップ）</span>
                <span>担当: <strong>${escapeHtml(wf.owner || "未設定")}</strong></span>
                <span>更新: ${escapeHtml(wf.updatedAt || "-")}</span>
              </div>
              ${wf.notes ? `<p class="workflow-notes">${escapeHtml(wf.notes)}</p>` : ""}
            </article>
          `
        })
        .join("")}</div>`
    }

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録フロー数</div>
          <div class="kpi-value">${stats.totalCount}件</div>
          <div class="kpi-sub">移行済 ${stats.doneCount} / 候補 ${stats.candidateCount} / 維持 ${stats.keepCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">月間合計タスク数</div>
          <div class="kpi-value primary">${stats.totalTasks.toLocaleString("ja-JP")}回</div>
          <div class="kpi-sub">うちGAS置換対象 ${stats.replaceableTasks.toLocaleString("ja-JP")}回</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Zapier想定月額（置換前）</div>
          <div class="kpi-value">${formatYen(stats.monthlyBeforeYen)}</div>
          <div class="kpi-sub">${escapeHtml(stats.totalTierLabel)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">GAS移行での年間削減見込み</div>
          <div class="kpi-value success">${formatYen(stats.annualSavedYen)}</div>
          <div class="kpi-sub">維持分のみ残した場合の差額試算</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">業務自動化フロー台帳（Zapier ⇄ GAS 仕分け）</h2>
            <p class="card-subtitle">全項目の追加・編集・削除に対応。どのZapをGASへ移し、どれを残すかを一元管理できます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-workflow">＋ 新規フローを追加</button>
        </div>

        <div class="filter-bar">
          <input
            type="search"
            id="wf-search-input"
            class="form-input"
            value="${escapeHtml(state.filters.query)}"
            placeholder="フロー名・トリガー・連携先・担当者で検索..."
          />
          <select id="wf-status-filter" class="form-select">
            <option value="all" ${statusFilter === "all" ? "selected" : ""}>すべてのステータス</option>
            <option value="gas_done" ${statusFilter === "gas_done" ? "selected" : ""}>GAS移行済のみ</option>
            <option value="gas_candidate" ${statusFilter === "gas_candidate" ? "selected" : ""}>GAS移行候補のみ</option>
            <option value="keep_zapier" ${statusFilter === "keep_zapier" ? "selected" : ""}>Zapier維持のみ</option>
          </select>
        </div>

        ${listHtml}
      </div>
    `

    document
      .getElementById("btn-add-workflow")
      .addEventListener("click", () => openWorkflowModal(null))

    const emptyAdd = document.getElementById("btn-empty-add")
    if (emptyAdd) emptyAdd.addEventListener("click", () => openWorkflowModal(null))

    const emptySample = document.getElementById("btn-empty-sample")
    if (emptySample) {
      emptySample.addEventListener("click", () => {
        if (!window.confirm("サンプルの業務自動化フロー5件を投入しますか？")) return
        state.workflows = createSampleWorkflows()
        editingWorkflowId = null
        persistState()
        renderWorkflowsTab()
        showToast("サンプルデータ5件を投入しました。")
      })
    }

    document.getElementById("wf-search-input").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderWorkflowsTab()
      const input = document.getElementById("wf-search-input")
      if (input) {
        input.focus()
        input.setSelectionRange(input.value.length, input.value.length)
      }
    })

    document.getElementById("wf-status-filter").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderWorkflowsTab()
    })

    container.querySelectorAll("[data-wf-edit]").forEach((btn) => {
      btn.addEventListener("click", () => openWorkflowModal(btn.dataset.wfEdit))
    })

    container.querySelectorAll("[data-wf-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.wfDelete
        const target = state.workflows.find((w) => w.id === id)
        if (!target) return
        if (
          !window.confirm(`「${target.name}」を台帳から削除しますか？\nこの操作は取り消せません。`)
        ) {
          return
        }
        state.workflows = state.workflows.filter((w) => w.id !== id)
        if (editingWorkflowId === id) editingWorkflowId = null
        persistState()
        renderWorkflowsTab()
        showToast("フローを削除しました。")
      })
    })

    container.querySelectorAll("[data-wf-to-gen]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = state.workflows.find((w) => w.id === btn.dataset.wfToGen)
        if (!target) return
        state.generator.workflowName = target.name
        const trigLower = `${target.trigger} ${target.name}`.toLowerCase()
        if (
          trigLower.includes("タイマー") ||
          trigLower.includes("毎朝") ||
          trigLower.includes("リマインド")
        ) {
          state.generator.trigger = "daily_schedule"
        } else if (trigLower.includes("webhook")) {
          state.generator.trigger = "webhook_post"
        } else if (trigLower.includes("編集") || trigLower.includes("ステータス")) {
          state.generator.trigger = "sheet_edit"
        } else {
          state.generator.trigger = "form_submit"
        }
        const actLower = target.actions.toLowerCase()
        state.generator.actions.sheet_log =
          actLower.includes("シート") || actLower.includes("台帳") || true
        state.generator.actions.gmail_notify =
          actLower.includes("メール") || actLower.includes("gmail")
        state.generator.actions.slack_webhook = actLower.includes("slack")
        state.generator.actions.line_notify = actLower.includes("line")
        persistState()
        showToast("台帳の内容をGASコード生成へ反映しました。")
        switchTab("generator")
      })
    })
  }

  function openWorkflowModal(workflowId) {
    editingWorkflowId = workflowId
    const existing = workflowId ? state.workflows.find((w) => w.id === workflowId) : null
    const wf = existing || {
      name: "",
      trigger: "Googleフォーム送信",
      actions: "スプレッドシート記録 → Gmail通知",
      monthlyRuns: 100,
      stepsPerRun: 2,
      status: "gas_candidate",
      owner: "",
      notes: "",
    }

    const modalRoot = document.getElementById("modal-root")
    if (!modalRoot) return

    modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${existing ? "自動化フローを編集（全項目）" : "新規自動化フローを追加"}</h3>
          <button type="button" class="modal-close" id="btn-modal-close" aria-label="閉じる">×</button>
        </div>
        <form id="workflow-form">
          <div class="form-group">
            <label class="form-label" for="wf-f-name">フロー名（必須）</label>
            <input type="text" id="wf-f-name" class="form-input" required value="${escapeHtml(wf.name)}" placeholder="例: 問い合わせフォーム → Slack通知" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="wf-f-trigger">トリガー（きっかけ）</label>
              <input type="text" id="wf-f-trigger" class="form-input" required value="${escapeHtml(wf.trigger)}" placeholder="例: Googleフォーム送信 / 毎朝9時タイマー" />
            </div>
            <div class="form-group">
              <label class="form-label" for="wf-f-status">移行ステータス</label>
              <select id="wf-f-status" class="form-select">
                <option value="gas_done" ${wf.status === "gas_done" ? "selected" : ""}>GAS移行済</option>
                <option value="gas_candidate" ${wf.status === "gas_candidate" ? "selected" : ""}>GAS移行候補</option>
                <option value="keep_zapier" ${wf.status === "keep_zapier" ? "selected" : ""}>Zapier維持</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="wf-f-actions">連携先・処理内容</label>
            <input type="text" id="wf-f-actions" class="form-input" required value="${escapeHtml(wf.actions)}" placeholder="例: スプレッドシート記録 → Gmail返信 → Slack通知" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="wf-f-runs">月間実行回数（回/月）</label>
              <input type="number" min="0" max="100000" id="wf-f-runs" class="form-input" required value="${escapeHtml(wf.monthlyRuns)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="wf-f-steps">1回あたりのタスク数（ステップ数）</label>
              <input type="number" min="1" max="50" id="wf-f-steps" class="form-input" required value="${escapeHtml(wf.stepsPerRun)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="wf-f-owner">担当者</label>
            <input type="text" id="wf-f-owner" class="form-input" value="${escapeHtml(wf.owner)}" placeholder="例: 総務・佐藤" />
          </div>
          <div class="form-group">
            <label class="form-label" for="wf-f-notes">メモ・移行判断理由</label>
            <textarea id="wf-f-notes" class="form-textarea" placeholder="例: Google完結なのでGASで十分 / OAuth維持が重いのでZapierに残す">${escapeHtml(wf.notes)}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;margin-top:12px;">
            <button type="button" class="btn" id="btn-modal-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">${existing ? "変更を保存" : "台帳に追加"}</button>
          </div>
        </form>
      </div>
    `

    modalRoot.classList.remove("hidden")

    const closeModal = () => {
      modalRoot.classList.add("hidden")
      modalRoot.innerHTML = ""
      editingWorkflowId = null
    }

    document.getElementById("btn-modal-close").addEventListener("click", closeModal)
    document.getElementById("btn-modal-cancel").addEventListener("click", closeModal)
    modalRoot.addEventListener("click", (e) => {
      if (e.target === modalRoot) closeModal()
    })

    document.getElementById("workflow-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("wf-f-name").value.trim()
      if (!name) {
        showToast("フロー名を入力してください。")
        return
      }
      const record = {
        id: existing ? existing.id : "wf-" + Date.now(),
        name,
        trigger: document.getElementById("wf-f-trigger").value.trim() || "未設定",
        actions: document.getElementById("wf-f-actions").value.trim() || "未設定",
        monthlyRuns: Math.max(0, Number(document.getElementById("wf-f-runs").value) || 0),
        stepsPerRun: Math.max(1, Number(document.getElementById("wf-f-steps").value) || 1),
        status: document.getElementById("wf-f-status").value,
        owner: document.getElementById("wf-f-owner").value.trim() || "未設定",
        notes: document.getElementById("wf-f-notes").value.trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
      }

      if (existing) {
        state.workflows = state.workflows.map((item) => (item.id === existing.id ? record : item))
        showToast("フローを更新しました。")
      } else {
        state.workflows.unshift(record)
        showToast("新規フローを台帳へ追加しました。")
      }
      persistState()
      closeModal()
      renderWorkflowsTab()
    })
  }

  function renderSimulatorTab() {
    const container = document.getElementById("tab-simulator")
    if (!container) return

    const sim = state.simulator
    const stats = computeWorkflowStats()
    const est = estimateZapierCost(sim.monthlyTasks, sim.plan)
    const rate = Math.max(50, Number(sim.usdJpy) || 150)
    const monthlyYen = est.priceUsd * rate
    const annualYen = monthlyYen * 12
    const threeYearYen = annualYen * 3
    const dailyExecApprox = Math.ceil((Number(sim.monthlyTasks) || 0) / 30)

    // Honest ROI note vs outsourcing (29.7万円 + 保守月1.1万円)
    let roiNote = ""
    if (monthlyYen <= 11000) {
      roiNote =
        "月額1.1万円以下の規模では、保守付き外注（制作29.7万円＋保守月1.1万円）は割に合いません。ご自身でAIを使ってGASを自作し、月額0円で回すのがもっとも合理的です。"
    } else {
      const netMonthly = monthlyYen - 11000
      const paybackMonths = Math.ceil(297000 / netMonthly)
      roiNote = `保守費（月1.1万円）を差し引いても月${formatYen(netMonthly)}の差額が出るため、仮に外注（29.7万円）した場合は約${paybackMonths}か月で回収計算になります。もちろん自社でAI自作すれば初月から丸ごと浮きます。`
    }

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Zapierタスク従量課金 vs GAS（月額0円）シミュレーター</h2>
            <p class="card-subtitle">月間タスク数とプランを選ぶと、Zapierの年間コストとGAS自作時の差額を即時試算します。</p>
          </div>
          <button type="button" class="btn btn-sm" id="btn-sync-from-wf">
            🗂️ 台帳のGAS対象タスク（${stats.replaceableTasks.toLocaleString("ja-JP")}回）を反映
          </button>
        </div>

        <div class="form-group">
          <label class="form-label" for="sim-tasks-range">月間タスク数（回 / 月）</label>
          <div class="range-wrap">
            <input type="range" id="sim-tasks-range" min="0" max="50000" step="100" value="${escapeHtml(sim.monthlyTasks)}" />
            <input type="number" id="sim-tasks-num" class="form-input" min="0" max="100000" step="50" value="${escapeHtml(sim.monthlyTasks)}" />
          </div>
          <div class="form-hint">※Zapierでは「1トリガー → 3アクション」のフローが1回動くと約3タスク消費されます。</div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="sim-plan">Zapier 契約プラン想定（年払い月額換算）</label>
            <select id="sim-plan" class="form-select">
              <option value="professional" ${sim.plan === "professional" ? "selected" : ""}>Professional（$19.99/月〜・個人〜少人数）</option>
              <option value="team" ${sim.plan === "team" ? "selected" : ""}>Team（$69/月〜・チーム共有・SSO等）</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="sim-rate">為替レート（円 / USD）</label>
            <input type="number" id="sim-rate" class="form-input" min="80" max="300" value="${escapeHtml(rate)}" />
          </div>
        </div>

        <div class="compare-grid">
          <div class="compare-card">
            <div class="compare-label">Zapier 想定コスト</div>
            <div class="compare-price">${formatYen(monthlyYen)}<span style="font-size:0.85rem;font-weight:600;"> / 月</span></div>
            <p class="compare-detail">$${est.priceUsd.toFixed(2)}/月（${escapeHtml(est.label)}）<br />年額換算: <strong>${formatYen(annualYen)}</strong></p>
          </div>
          <div class="compare-card">
            <div class="compare-label">GAS 自作運用コスト</div>
            <div class="compare-price" style="color:var(--success);">0円<span style="font-size:0.85rem;font-weight:600;"> / 月</span></div>
            <p class="compare-detail">Googleアカウント／既存Workspace内で追加課金なし<br />1日あたり目安: 約${dailyExecApprox.toLocaleString("ja-JP")}回処理</p>
          </div>
          <div class="compare-card highlight">
            <div class="compare-label">GAS置換による年間削減差額</div>
            <div class="compare-price">${formatYen(annualYen)}<span style="font-size:0.85rem;font-weight:600;"> / 年</span></div>
            <p class="compare-detail">3年累計差額: <strong>${formatYen(threeYearYen)}</strong></p>
          </div>
        </div>

        <div class="bar-chart" aria-label="年間コスト比較バー">
          <div class="bar-row">
            <div class="bar-row-label">
              <span>Zapier 年間コスト</span>
              <span>${formatYen(annualYen)}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill zapier" style="width:${annualYen > 0 ? 100 : 0}%;"></div>
            </div>
          </div>
          <div class="bar-row">
            <div class="bar-row-label">
              <span>GAS 自作 年間コスト</span>
              <span>0円</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill gas" style="width:${annualYen > 0 ? 2 : 0}%;"></div>
            </div>
          </div>
        </div>

        <div class="info-box">
          <strong>損得ラインの目安：</strong>${escapeHtml(roiNote)}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">GAS無料枠の上限目安（つまずき防止チェック）</h2>
            <p class="card-subtitle">中小企業の定型業務ならほぼ収まりますが、大量配信や重い処理の前には上限を確認してください。</p>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table class="quota-table">
            <thead>
              <tr>
                <th>項目</th>
                <th>無料Googleアカウント</th>
                <th>Google Workspace（有料版）</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1回あたりの最大実行時間</td>
                <td>6分 / 回</td>
                <td>6分 / 回</td>
              </tr>
              <tr>
                <td>トリガー合計実行時間</td>
                <td>90分 / 日</td>
                <td>6時間 / 日</td>
              </tr>
              <tr>
                <td>Gmail送信上限</td>
                <td>100通 / 日</td>
                <td>1,500通 / 日</td>
              </tr>
              <tr>
                <td>外部URL通信（Slack/LINE等）</td>
                <td>20,000回 / 日</td>
                <td>100,000回 / 日</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `

    document.getElementById("btn-sync-from-wf").addEventListener("click", () => {
      state.simulator.monthlyTasks = stats.replaceableTasks
      persistState()
      renderSimulatorTab()
      showToast(
        `台帳のGAS対象タスク（${stats.replaceableTasks.toLocaleString("ja-JP")}回/月）を反映しました。`,
      )
    })

    document.getElementById("sim-tasks-range").addEventListener("input", (e) => {
      state.simulator.monthlyTasks = Number(e.target.value) || 0
      persistState()
      renderSimulatorTab()
    })

    document.getElementById("sim-tasks-num").addEventListener("change", (e) => {
      state.simulator.monthlyTasks = Math.max(0, Number(e.target.value) || 0)
      persistState()
      renderSimulatorTab()
    })

    document.getElementById("sim-plan").addEventListener("change", (e) => {
      state.simulator.plan = e.target.value
      persistState()
      renderSimulatorTab()
    })

    document.getElementById("sim-rate").addEventListener("change", (e) => {
      state.simulator.usdJpy = Math.max(50, Number(e.target.value) || 150)
      persistState()
      renderSimulatorTab()
    })
  }

  function renderDataTab() {
    const container = document.getElementById("tab-data")
    if (!container) return

    const isConnected = Boolean(dirHandle)
    const supportsPicker = typeof window.showDirectoryPicker === "function"

    container.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📁 PCフォルダ自動保存（Chrome / Edge）</h2>
              <p class="card-subtitle">選んだパソコン内のフォルダへ <code>${SAVE_FILENAME}</code> を毎回自動保存します。</p>
            </div>
          </div>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-top:0;">
            現在の状態: <strong>${isConnected ? `接続中（${escapeHtml(dirHandle.name)}）` : "未接続（ブラウザ内localStorageのみ）"}</strong>
          </p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-data-pick-dir" ${supportsPicker ? "" : "disabled"}>
              ${isConnected ? "📁 保存先フォルダを変更" : "📁 PCの指定フォルダへ自動保存"}
            </button>
          </div>
          ${
            supportsPicker
              ? ""
              : `<p class="form-hint">※お使いのブラウザはフォルダ自動保存に未対応です。下のJSONバックアップをご利用ください。</p>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">💾 バックアップ・書き出し（JSON / CSV）</h2>
              <p class="card-subtitle">台帳データをExcel用CSVや、別端末へ移せるJSON形式で書き出せます。</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-export-json">⬇️ JSONバックアップ保存</button>
            <button type="button" class="btn" id="btn-import-json">⬆️ JSONから復元</button>
            <button type="button" class="btn" id="btn-export-csv">📊 台帳をCSV出力（Excel用）</button>
          </div>
          <input type="file" id="json-file-input" accept="application/json,.json" class="hidden" />
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">⚠️ サンプル再投入・データ初期化</h2>
            <p class="card-subtitle">誤操作を防ぐため、いずれも確認ダイアログを表示してから実行します。</p>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn" id="btn-reload-sample">🔄 サンプルデータ5件を再投入（上書き）</button>
          <button type="button" class="btn btn-danger" id="btn-reset-all">🗑️ 全データを初期化（0件にする）</button>
        </div>
      </div>
    `

    const pickBtn = document.getElementById("btn-data-pick-dir")
    if (pickBtn) pickBtn.addEventListener("click", connectDirectory)

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const dateStr = new Date().toISOString().slice(0, 10)
      downloadFile(
        `zapier-daitai-backup-${dateStr}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました。")
    })

    const fileInput = document.getElementById("json-file-input")
    document.getElementById("btn-import-json").addEventListener("click", () => {
      fileInput.value = ""
      fileInput.click()
    })

    fileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ""))
          if (!parsed || !Array.isArray(parsed.workflows)) {
            showToast("JSONの形式が正しくありません。")
            return
          }
          if (!window.confirm("現在のデータを読み込んだJSONで上書き復元しますか？")) {
            return
          }
          const base = createDefaultState()
          state = {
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
            simulator: {
              ...base.simulator,
              ...(parsed.simulator || {}),
            },
            workflows: parsed.workflows,
            activeTab: "data",
          }
          editingWorkflowId = null
          persistState()
          renderDataTab()
          showToast(`JSONから復元しました（フロー${state.workflows.length}件）。`)
        } catch {
          showToast("JSONファイルの読み込みに失敗しました。")
        }
      }
      reader.readAsText(file)
    })

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const header = [
        "フロー名",
        "ステータス",
        "トリガー",
        "連携先",
        "月間実行回数",
        "ステップ数",
        "月間タスク数",
        "担当者",
        "メモ",
        "更新日",
      ]
      const rows = state.workflows.map((wf) => {
        const meta = STATUS_META[wf.status] || STATUS_META.gas_candidate
        const tasks = (Number(wf.monthlyRuns) || 0) * (Number(wf.stepsPerRun) || 1)
        return [
          wf.name,
          meta.label,
          wf.trigger,
          wf.actions,
          wf.monthlyRuns,
          wf.stepsPerRun,
          tasks,
          wf.owner,
          wf.notes,
          wf.updatedAt,
        ]
      })
      const csvEscape = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\r\n")
      const dateStr = new Date().toISOString().slice(0, 10)
      downloadFile(`zapier-gas-workflows-${dateStr}.csv`, csv, "text/csv;charset=utf-8")
      showToast("業務自動化フロー台帳をCSV出力しました。")
    })

    document.getElementById("btn-reload-sample").addEventListener("click", () => {
      if (!window.confirm("現在の台帳・設定をサンプルデータ（5件）で上書きしますか？")) {
        return
      }
      state = createDefaultState()
      state.activeTab = "data"
      editingWorkflowId = null
      persistState()
      renderDataTab()
      showToast("サンプルデータを再投入しました。")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている自動化フローをすべて削除し、0件に初期化しますか？\nこの操作は取り消せません。",
        )
      ) {
        return
      }
      state.workflows = []
      state.filters = { query: "", status: "all" }
      state.simulator.monthlyTasks = 0
      editingWorkflowId = null
      persistState()
      renderDataTab()
      showToast("全データを0件に初期化しました。")
    })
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

  function init() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })
    renderStorageBar()
    switchTab(state.activeTab || "generator")
  }

  document.addEventListener("DOMContentLoaded", init)
})()
