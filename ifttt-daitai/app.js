;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_ifttt_daitai_v1"
  const FS_DB_NAME = "ifttt-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "ifttt-daitai-data.json"

  const STATUS_META = {
    gas_done: { label: "GAS移行済", badgeClass: "badge-done" },
    gas_candidate: { label: "移行候補", badgeClass: "badge-candidate" },
    keep_ifttt: { label: "IFTTT継続", badgeClass: "badge-keep" },
  }

  const TRIGGER_OPTIONS = [
    { value: "rss_feed", label: "RSS / ブログ新着更新を検知（UrlFetchApp定期監視）" },
    { value: "daily_schedule", label: "指定時刻のリマインド（時間主導トリガー）" },
    { value: "webhook_post", label: "外部Webhook受信時（Webアプリ doPost）" },
    { value: "form_submit", label: "Googleフォーム送信時（onFormSubmit）" },
    { value: "gmail_match", label: "特定条件のGmail受信時（GmailApp検索）" },
  ]

  function createSampleRules() {
    const now = new Date().toISOString().slice(0, 10)
    return [
      {
        id: "if-1",
        name: "業界ニュースRSS新着検知 → 毎朝8時にSlack情報共有チャンネルへ投稿",
        trigger: "RSS新着監視（1時間ごと）",
        action: "Slack通知 ＋ 既読URL記録",
        monthlyFires: 180,
        enabled: true,
        status: "gas_done",
        owner: "広報・佐藤",
        notes: "既読URLをスクリプトプロパティへ保存して重複通知を防止。IFTTT Proから完全移行済。",
        updatedAt: now,
      },
      {
        id: "if-2",
        name: "問い合わせフォーム送信 → LINE公式＆担当者Gmailへ即時アラート",
        trigger: "Googleフォーム送信",
        action: "LINE通知 ＋ Gmail通知 ＋ シート記録",
        monthlyFires: 240,
        enabled: true,
        status: "gas_done",
        owner: "営業部・鈴木",
        notes: "外出中の営業担当へスマホ即時通知。レスポンス時間を平均15分以内へ短縮。",
        updatedAt: now,
      },
      {
        id: "if-3",
        name: "重要取引先からのGmail受信 → Chatwork緊急対応ルームへ転送",
        trigger: "Gmail受信（指定ドメイン）",
        action: "Chatwork通知",
        monthlyFires: 95,
        enabled: true,
        status: "gas_done",
        owner: "サポート・高橋",
        notes: "5分おきに未読メールを検索し、対象ドメインのみChatworkへ即時転送。",
        updatedAt: now,
      },
      {
        id: "if-4",
        name: "毎営業日17:30 日報提出リマインド → Slack全体チャンネル自動投稿",
        trigger: "定期タイマー（平日17:30）",
        action: "Slack通知",
        monthlyFires: 22,
        enabled: true,
        status: "gas_candidate",
        owner: "総務部・田中",
        notes: "日本の祝日カレンダー判定をGASで追加予定。休日の誤通知をゼロにする。",
        updatedAt: now,
      },
      {
        id: "if-5",
        name: "ECショップ注文Webhook受信 → 売上管理スプレッドシート記録＆LINE速報",
        trigger: "Webhook受信（POST）",
        action: "スプレッドシート記録 ＋ LINE通知",
        monthlyFires: 410,
        enabled: true,
        status: "gas_candidate",
        owner: "EC運営・伊藤",
        notes: "IFTTTのWebhook有料化をきっかけにGAS doPost(e)へ移行検証中。",
        updatedAt: now,
      },
      {
        id: "if-6",
        name: "オフィス入退室・SwitchBotスマートプラグ電源ON/OFF連携",
        trigger: "位置情報 / IoTセンサー",
        action: "スマートプラグ電源切替",
        monthlyFires: 60,
        enabled: false,
        status: "keep_ifttt",
        owner: "総務部・中村",
        notes: "市販IoT機器の公式コネクタ連携のため、無料枠〜最小枠でIFTTT継続が合理的。",
        updatedAt: now,
      },
    ]
  }

  function createSampleHistory() {
    return [
      {
        id: "HIS-006",
        ruleId: "if-1",
        ruleName: "業界ニュースRSS新着検知 → 毎朝8時にSlack情報共有チャンネルへ投稿",
        result: "成功",
        timestamp: "2026-04-10 08:00",
        detail: "新着記事2件を検知し、Slack #industry-news へ投稿完了。",
      },
      {
        id: "HIS-005",
        ruleId: "if-2",
        ruleName: "問い合わせフォーム送信 → LINE公式＆担当者Gmailへ即時アラート",
        result: "成功",
        timestamp: "2026-04-10 10:14",
        detail: "株式会社サンプル商事様からの導入相談をLINE・Gmailへ即時通知。",
      },
      {
        id: "HIS-004",
        ruleId: "if-3",
        ruleName: "重要取引先からのGmail受信 → Chatwork緊急対応ルームへ転送",
        result: "成功",
        timestamp: "2026-04-09 16:40",
        detail: "件名「納期変更のご相談」をChatwork緊急ルームへ転送し既読化。",
      },
      {
        id: "HIS-003",
        ruleId: "if-4",
        ruleName: "毎営業日17:30 日報提出リマインド → Slack全体チャンネル自動投稿",
        result: "スキップ",
        timestamp: "2026-04-09 17:30",
        detail: "テストモードのため実送信をスキップ（対象メッセージ整形OK）。",
      },
      {
        id: "HIS-002",
        ruleId: "if-5",
        ruleName: "ECショップ注文Webhook受信 → 売上管理スプレッドシート記録＆LINE速報",
        result: "成功",
        timestamp: "2026-04-09 13:22",
        detail: "注文番号 EC-2026-0891（14,800円）をシート追記・LINE通知完了。",
      },
      {
        id: "HIS-001",
        ruleId: "if-1",
        ruleName: "業界ニュースRSS新着検知 → 毎朝8時にSlack情報共有チャンネルへ投稿",
        result: "エラー",
        timestamp: "2026-04-08 08:00",
        detail: "RSS配信元が一時的に503応答。次回実行時に自動リトライ成功。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "generator",
      generator: {
        ruleName: "業界ニュースRSS新着検知 → Slack・LINE自動通知",
        trigger: "rss_feed",
        actions: {
          slack_webhook: true,
          line_notify: false,
          chatwork_notify: false,
          gmail_notify: false,
          sheet_log: true,
        },
        rssUrl: "https://example.com/feed.xml",
        sheetName: "通知ログ",
        notifyEmail: "alert@example.co.jp",
        gmailQuery: "is:unread from:@important-client.co.jp",
        scheduleMessage: "【日報リマインド】17:30になりました。本日の業務日報を提出してください。",
      },
      rules: createSampleRules(),
      history: createSampleHistory(),
      filters: {
        query: "",
        status: "all",
        historyResult: "all",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingRuleId = null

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
        rules: Array.isArray(parsed.rules) ? parsed.rules : base.rules,
        history: Array.isArray(parsed.history) ? parsed.history : base.history,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB handle store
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
      showToast("ブラウザ保存に失敗しました")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
        showToast("PCフォルダ書き込みに失敗しました。再接続してください。")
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
      const perm = await saved.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        try {
          const fh = await saved.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.rules)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore
        }
      } else {
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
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

  function nowTimestampStr() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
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
      showToast(message || "コピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "コピーしました")
      } catch {
        showToast("コピーに失敗しました")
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

  async function connectFolder() {
    if (!fsSupported) return
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(picked).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${picked.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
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

  function generateIftttGasCode(cfg) {
    const ruleName = escapeJsString(cfg.ruleName || "通知ルール")
    const rssUrl = escapeJsString(cfg.rssUrl || "https://example.com/feed.xml")
    const sheetName = escapeJsString(cfg.sheetName || "通知ログ")
    const notifyEmail = escapeJsString(cfg.notifyEmail || "alert@example.co.jp")
    const gmailQuery = escapeJsString(cfg.gmailQuery || "is:unread")
    const scheduleMessage = escapeJsString(cfg.scheduleMessage || "定期通知テスト")
    const act = cfg.actions || {}

    const lines = [
      "/**",
      ` * ルール名：${ruleName}`,
      " * 生成元：トリガー通知ルールボード（IFTTT代替・無料体験版）",
      " * ※Webhook URL / APIトークンは「スクリプトプロパティ」へ安全に保存してください。",
      " */",
      "",
    ]

    const emitDispatch = (indent, msgVar) => {
      if (act.slack_webhook) lines.push(`${indent}postToSlack_(${msgVar});`)
      if (act.line_notify) lines.push(`${indent}pushToLine_(${msgVar});`)
      if (act.chatwork_notify) lines.push(`${indent}postToChatwork_(${msgVar});`)
      if (act.gmail_notify)
        lines.push(
          `${indent}MailApp.sendEmail("${notifyEmail}", "【自動通知】${ruleName}", ${msgVar});`,
        )
      if (act.sheet_log)
        lines.push(`${indent}appendHistoryLog_("${sheetName}", "${ruleName}", ${msgVar});`)
      if (
        !act.slack_webhook &&
        !act.line_notify &&
        !act.chatwork_notify &&
        !act.gmail_notify &&
        !act.sheet_log
      ) {
        lines.push(`${indent}Logger.log(${msgVar});`)
      }
    }

    if (cfg.trigger === "rss_feed") {
      lines.push("function checkRssAndNotify() {")
      lines.push(`  const feedUrl = "${rssUrl}";`)
      lines.push("  const props = PropertiesService.getScriptProperties();")
      lines.push('  const lastLink = props.getProperty("LAST_RSS_LINK") || "";')
      lines.push("  const xml = UrlFetchApp.fetch(feedUrl).getContentText();")
      lines.push("  const doc = XmlService.parse(xml);")
      lines.push("  const root = doc.getRootElement();")
      lines.push('  const channel = root.getChild("channel");')
      lines.push('  const items = channel ? channel.getChildren("item") : [];')
      lines.push("  if (items.length === 0) return;")
      lines.push('  const title = items[0].getChildText("title") || "新着記事";')
      lines.push('  const link = items[0].getChildText("link") || "";')
      lines.push("  if (!link || link === lastLink) return;")
      lines.push('  const msg = "【RSS新着】" + title + "\\n" + link;')
      emitDispatch("  ", "msg")
      lines.push('  props.setProperty("LAST_RSS_LINK", link);')
      lines.push("}")
    } else if (cfg.trigger === "daily_schedule") {
      lines.push("function runScheduledNotice() {")
      lines.push("  const day = new Date().getDay();")
      lines.push("  if (day === 0 || day === 6) return; // 土日はスキップ")
      lines.push(`  const msg = "${scheduleMessage}";`)
      emitDispatch("  ", "msg")
      lines.push("}")
    } else if (cfg.trigger === "webhook_post") {
      lines.push("function doPost(e) {")
      lines.push(
        '  const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";',
      )
      lines.push("  const body = JSON.parse(raw);")
      lines.push('  const msg = "【Webhook発火】\\n" + JSON.stringify(body, null, 2);')
      emitDispatch("  ", "msg")
      lines.push(
        "  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);",
      )
      lines.push("}")
    } else if (cfg.trigger === "form_submit") {
      lines.push("function onFormSubmit(e) {")
      lines.push("  const named = (e && e.namedValues) ? e.namedValues : {};")
      lines.push('  const msg = "【フォーム受信】\\n" + JSON.stringify(named, null, 2);')
      emitDispatch("  ", "msg")
      lines.push("}")
    } else {
      lines.push("function checkImportantGmail() {")
      lines.push(`  const threads = GmailApp.search("${gmailQuery}", 0, 10);`)
      lines.push("  threads.forEach(function (thread) {")
      lines.push("    const m = thread.getMessages()[0];")
      lines.push(
        '    const msg = "【重要メール受信】\\n件名: " + m.getSubject() + "\\n差出人: " + m.getFrom();',
      )
      emitDispatch("    ", "msg")
      lines.push("    thread.markRead();")
      lines.push("  });")
      lines.push("}")
    }

    if (act.slack_webhook) {
      lines.push("")
      lines.push("function postToSlack_(text) {")
      lines.push(
        '  const url = PropertiesService.getScriptProperties().getProperty("SLACK_WEBHOOK_URL");',
      )
      lines.push("  if (!url) return;")
      lines.push(
        '  UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", payload: JSON.stringify({ text: text }) });',
      )
      lines.push("}")
    }
    if (act.line_notify) {
      lines.push("")
      lines.push("function pushToLine_(text) {")
      lines.push("  const p = PropertiesService.getScriptProperties();")
      lines.push('  const token = p.getProperty("LINE_CHANNEL_TOKEN");')
      lines.push('  const to = p.getProperty("LINE_TO_ID");')
      lines.push("  if (!token || !to) return;")
      lines.push('  UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {')
      lines.push('    method: "post",')
      lines.push('    contentType: "application/json",')
      lines.push('    headers: { Authorization: "Bearer " + token },')
      lines.push(
        '    payload: JSON.stringify({ to: to, messages: [{ type: "text", text: text.slice(0, 4900) }] }),',
      )
      lines.push("  });")
      lines.push("}")
    }
    if (act.chatwork_notify) {
      lines.push("")
      lines.push("function postToChatwork_(text) {")
      lines.push("  const p = PropertiesService.getScriptProperties();")
      lines.push('  const token = p.getProperty("CHATWORK_API_TOKEN");')
      lines.push('  const roomId = p.getProperty("CHATWORK_ROOM_ID");')
      lines.push("  if (!token || !roomId) return;")
      lines.push(
        '  UrlFetchApp.fetch("https://api.chatwork.com/v2/rooms/" + roomId + "/messages", { method: "post", headers: { "X-ChatWorkToken": token }, payload: { body: text } });',
      )
      lines.push("}")
    }
    if (act.sheet_log) {
      lines.push("")
      lines.push("function appendHistoryLog_(sheetName, ruleName, detail) {")
      lines.push("  const ss = SpreadsheetApp.getActiveSpreadsheet();")
      lines.push("  const sh = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);")
      lines.push("  sh.appendRow([new Date(), ruleName, detail]);")
      lines.push("}")
    }

    return lines.join("\n")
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

    let text = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      text = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      text = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) text += `（最終保存 ${lastSavedAt}）`

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${text}</span>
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

  // Tab 1: Generator
  function renderGeneratorTab() {
    const panel = document.getElementById("tab-generator")
    const cfg = state.generator
    const code = generateIftttGasCode(cfg)
    const trigLabel = (
      TRIGGER_OPTIONS.find((t) => t.value === cfg.trigger) || TRIGGER_OPTIONS[0]
    ).label.split("（")[0]

    const actionItems = [
      { key: "slack_webhook", title: "Slack通知", desc: "指定チャンネルへWebhook投稿" },
      { key: "line_notify", title: "LINE通知", desc: "LINE Messaging APIプッシュ送信" },
      { key: "chatwork_notify", title: "Chatwork通知", desc: "対象ルームへメッセージ投稿" },
      { key: "gmail_notify", title: "Gmail転送", desc: "担当者アドレスへ即時メール通知" },
      { key: "sheet_log", title: "スプレッドシート記録", desc: "発火履歴をシートへ自動追記" },
    ]

    const activeActionNames = actionItems.filter((a) => cfg.actions[a.key]).map((a) => a.title)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. 「もし〇〇したら → △△する」ルール設計</h2>
              <p class="card-subtitle">IFTTTのアプレットを、月額0円のGoogle Apps Script（GAS）へ置き換えるコードを生成します。</p>
            </div>
          </div>

          <div class="ifttt-flow-strip">
            <span>IF THIS</span>
            <span class="ifttt-pill">${escapeHtml(trigLabel)}</span>
            <span>→ THEN THAT</span>
            <span class="ifttt-pill">${escapeHtml(activeActionNames.join(" ＋ ") || "ログ出力")}</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="gen-rule-name">通知ルール名</label>
            <input type="text" id="gen-rule-name" class="form-input" value="${escapeHtml(cfg.ruleName)}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="gen-trigger">トリガー（IF THIS）</label>
            <select id="gen-trigger" class="form-select">
              ${TRIGGER_OPTIONS.map(
                (opt) =>
                  `<option value="${opt.value}" ${cfg.trigger === opt.value ? "selected" : ""}>${escapeHtml(opt.label)}</option>`,
              ).join("")}
            </select>
          </div>

          <div class="form-group">
            <span class="form-label">通知・実行アクション（THEN THAT・複数選択可）</span>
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

          ${
            cfg.trigger === "rss_feed"
              ? `
            <div class="form-group">
              <label class="form-label" for="gen-rss-url">監視するRSSフィードURL</label>
              <input type="text" id="gen-rss-url" class="form-input" value="${escapeHtml(cfg.rssUrl)}" />
            </div>
          `
              : ""
          }

          ${
            cfg.trigger === "daily_schedule"
              ? `
            <div class="form-group">
              <label class="form-label" for="gen-sched-msg">定期通知メッセージ</label>
              <input type="text" id="gen-sched-msg" class="form-input" value="${escapeHtml(cfg.scheduleMessage)}" />
            </div>
          `
              : ""
          }

          ${
            cfg.trigger === "gmail_match"
              ? `
            <div class="form-group">
              <label class="form-label" for="gen-gmail-q">Gmail検索条件</label>
              <input type="text" id="gen-gmail-q" class="form-input" value="${escapeHtml(cfg.gmailQuery)}" />
            </div>
          `
              : ""
          }

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gen-sheet">記録先シート名</label>
              <input type="text" id="gen-sheet" class="form-input" value="${escapeHtml(cfg.sheetName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="gen-email">通知先メールアドレス</label>
              <input type="email" id="gen-email" class="form-input" value="${escapeHtml(cfg.notifyEmail)}" />
            </div>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-register-rule">
              ＋ このルールを連携ルール一覧へ登録
            </button>
          </div>
        </div>

        <div class="card">
          <div class="code-toolbar">
            <span class="code-filename">IftttAlt.gs（Google Apps Script）</span>
            <div class="btn-row">
              <button type="button" class="btn btn-primary btn-sm" id="btn-copy-code">コードをコピー</button>
              <button type="button" class="btn btn-sm" id="btn-download-gs">.gs保存</button>
            </div>
          </div>

          <pre class="code-box"><code id="gas-code-output">${escapeHtml(code)}</code></pre>

          <div class="setup-steps">
            <strong>導入手順（3ステップ）</strong>
            <ol>
              <li>Googleスプレッドシートから「拡張機能」→「Apps Script」を開き、上のコードを貼り付けます。</li>
              <li>「プロジェクトの設定」→「スクリプトプロパティ」に、Slack・LINE・Chatwork等のWebhook URLやトークンを登録します。</li>
              <li>「トリガー」から定期実行（1時間おき・毎日8時など）またはフォーム送信時を設定して動作テストします。</li>
            </ol>
          </div>
        </div>
      </div>
    `

    const bind = (id, key) => {
      const el = document.getElementById(id)
      if (!el) return
      el.addEventListener("input", () => {
        state.generator[key] = el.value
        document.getElementById("gas-code-output").textContent = generateIftttGasCode(
          state.generator,
        )
        persistState()
      })
    }

    bind("gen-rule-name", "ruleName")
    bind("gen-rss-url", "rssUrl")
    bind("gen-sched-msg", "scheduleMessage")
    bind("gen-gmail-q", "gmailQuery")
    bind("gen-sheet", "sheetName")
    bind("gen-email", "notifyEmail")

    document.getElementById("gen-trigger").addEventListener("change", (e) => {
      state.generator.trigger = e.target.value
      persistState()
      renderGeneratorTab()
    })

    panel.querySelectorAll("input[data-action-key]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const key = cb.getAttribute("data-action-key")
        state.generator.actions[key] = cb.checked
        persistState()
        renderGeneratorTab()
      })
    })

    document.getElementById("btn-copy-code").addEventListener("click", () => {
      copyToClipboard(generateIftttGasCode(state.generator), "GASコードをコピーしました")
    })

    document.getElementById("btn-download-gs").addEventListener("click", () => {
      downloadFile(
        "ifttt-daitai-Code.gs",
        generateIftttGasCode(state.generator),
        "text/plain;charset=utf-8",
      )
      showToast("ifttt-daitai-Code.gs をダウンロードしました")
    })

    document.getElementById("btn-register-rule").addEventListener("click", () => {
      const newRule = {
        id: `if-${Date.now()}`,
        name: state.generator.ruleName.trim() || "新規トリガー通知ルール",
        trigger: trigLabel,
        action: activeActionNames.join(" ＋ ") || "ログ出力",
        monthlyFires: 120,
        enabled: true,
        status: "gas_candidate",
        owner: "担当者未設定",
        notes:
          "ルール＆GAS生成画面から登録。GAS上でテスト発火を確認後「GAS移行済」へ変更してください。",
        updatedAt: new Date().toISOString().slice(0, 10),
      }
      state.rules.unshift(newRule)
      persistState()
      showToast("連携ルール一覧へ登録しました")
      switchTab("rules")
    })
  }

  // Tab 2: Rules List
  function renderRulesTab() {
    const panel = document.getElementById("tab-rules")
    const total = state.rules.length
    const enabledCount = state.rules.filter((r) => r.enabled).length
    const totalFires = state.rules.reduce((s, r) => s + (Number(r.monthlyFires) || 0), 0)
    const doneCount = state.rules.filter((r) => r.status === "gas_done").length

    const q = (state.filters.query || "").trim().toLowerCase()
    const st = state.filters.status || "all"

    const filtered = state.rules.filter((r) => {
      if (st !== "all" && r.status !== st) return false
      if (!q) return true
      return `${r.name} ${r.trigger} ${r.action} ${r.owner} ${r.notes}`.toLowerCase().includes(q)
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録ルール数</div>
          <div class="kpi-value">${total} 件</div>
          <div class="kpi-sub">ON ${enabledCount} 件 / 停止 ${total - enabledCount} 件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">月間推定発火回数</div>
          <div class="kpi-value primary">${totalFires.toLocaleString("ja-JP")} 回</div>
          <div class="kpi-sub">登録ルール全体の月間合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">GAS移行済</div>
          <div class="kpi-value success">${doneCount} 件</div>
          <div class="kpi-sub">自社GASで月額0円稼働中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">実行履歴ログ件数</div>
          <div class="kpi-value accent">${state.history.length} 件</div>
          <div class="kpi-sub">発火・エラーの追跡記録</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">トリガー連携・通知ルール一覧</h2>
            <p class="card-subtitle">各ルールのON/OFF切替・テスト発火（履歴へ記録）・GAS移行仕分けを行えます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-rule">＋ ルールを追加</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="rule-search" class="form-input" placeholder="ルール名・トリガー・通知先・メモで検索" value="${escapeHtml(state.filters.query)}" />
          <select id="rule-status-filter" class="form-select">
            <option value="all" ${st === "all" ? "selected" : ""}>ステータス：すべて</option>
            <option value="gas_done" ${st === "gas_done" ? "selected" : ""}>GAS移行済</option>
            <option value="gas_candidate" ${st === "gas_candidate" ? "selected" : ""}>移行候補</option>
            <option value="keep_ifttt" ${st === "keep_ifttt" ? "selected" : ""}>IFTTT継続</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><p>該当するルールがありません。</p><button type="button" class="btn btn-primary btn-sm" id="btn-empty-rule">＋ ルールを追加</button></div>`
            : `
          <div class="item-list">
            ${filtered
              .map((r) => {
                const meta = STATUS_META[r.status] || STATUS_META.gas_candidate
                return `
                  <article class="rule-card ${r.enabled ? "" : "is-paused"}">
                    <div class="rule-top">
                      <div class="rule-title-wrap">
                        <h3 class="rule-name">${escapeHtml(r.name)}</h3>
                        <span class="badge ${meta.badgeClass}">${meta.label}</span>
                        <span class="badge ${r.enabled ? "badge-on" : "badge-off"}">${r.enabled ? "稼働ON" : "一時停止"}</span>
                      </div>
                      <span class="badge" style="background:var(--surface-muted);border:1px solid var(--border);">月 ${Number(r.monthlyFires || 0).toLocaleString("ja-JP")} 回</span>
                    </div>
                    <div class="rule-meta">
                      <span><strong>IF（トリガー）：</strong>${escapeHtml(r.trigger)}</span>
                      <span><strong>THEN（通知・処理）：</strong>${escapeHtml(r.action)}</span>
                      <span><strong>担当：</strong>${escapeHtml(r.owner || "未設定")}</span>
                    </div>
                    ${r.notes ? `<p class="rule-notes">${escapeHtml(r.notes)}</p>` : ""}
                    <div class="rule-actions">
                      <button type="button" class="btn btn-sm" data-toggle-rule="${escapeHtml(r.id)}">${r.enabled ? "一時停止にする" : "稼働ONにする"}</button>
                      <button type="button" class="btn btn-sm btn-accent" data-fire-rule="${escapeHtml(r.id)}">テスト発火を記録</button>
                      <button type="button" class="btn btn-sm" data-edit-rule="${escapeHtml(r.id)}">編集</button>
                      <button type="button" class="btn btn-sm btn-danger" data-del-rule="${escapeHtml(r.id)}">削除</button>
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

    document.getElementById("btn-add-rule").addEventListener("click", () => openRuleModal(null))
    const emp = document.getElementById("btn-empty-rule")
    if (emp) emp.addEventListener("click", () => openRuleModal(null))

    document.getElementById("rule-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      persistState()
      renderRulesTab()
    })
    document.getElementById("rule-status-filter").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderRulesTab()
    })

    panel.querySelectorAll("[data-toggle-rule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-rule")
        state.rules = state.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
        persistState()
        renderRulesTab()
        showToast("ルールの稼働状態を変更しました")
      })
    })

    panel.querySelectorAll("[data-fire-rule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = state.rules.find((x) => x.id === btn.getAttribute("data-fire-rule"))
        if (!r) return
        state.history.unshift({
          id: `HIS-${String(state.history.length + 1).padStart(3, "0")}`,
          ruleId: r.id,
          ruleName: r.name,
          result: r.enabled ? "成功" : "スキップ",
          timestamp: nowTimestampStr(),
          detail: r.enabled
            ? `テスト発火シミュレーション完了（${r.trigger} → ${r.action}）。`
            : "ルールが一時停止中のため実行をスキップしました。",
        })
        persistState()
        renderRulesTab()
        showToast("テスト発火を実行履歴へ記録しました")
      })
    })

    panel.querySelectorAll("[data-edit-rule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = state.rules.find((x) => x.id === btn.getAttribute("data-edit-rule"))
        if (r) openRuleModal(r)
      })
    })

    panel.querySelectorAll("[data-del-rule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-rule")
        const r = state.rules.find((x) => x.id === id)
        if (!r) return
        if (!window.confirm(`「${r.name}」を削除しますか？`)) return
        state.rules = state.rules.filter((x) => x.id !== id)
        persistState()
        renderRulesTab()
        showToast("ルールを削除しました")
      })
    })
  }

  function openRuleModal(rule) {
    editingRuleId = rule ? rule.id : null
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${rule ? "連携ルールを編集" : "新規連携ルールを追加"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="rule-modal-form">
          <div class="form-group">
            <label class="form-label" for="m-name">ルール名 *</label>
            <input type="text" id="m-name" class="form-input" required value="${escapeHtml(rule ? rule.name : "")}" placeholder="例：RSS新着 → Slack通知" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-trigger">トリガー（IF）*</label>
              <input type="text" id="m-trigger" class="form-input" required value="${escapeHtml(rule ? rule.trigger : "RSS新着監視")}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-action">アクション（THEN）*</label>
              <input type="text" id="m-action" class="form-input" required value="${escapeHtml(rule ? rule.action : "Slack通知")}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-fires">月間推定発火回数</label>
              <input type="number" id="m-fires" class="form-input" min="0" value="${rule ? Number(rule.monthlyFires) : 100}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-status">移行ステータス</label>
              <select id="m-status" class="form-select">
                <option value="gas_candidate" ${!rule || rule.status === "gas_candidate" ? "selected" : ""}>移行候補</option>
                <option value="gas_done" ${rule && rule.status === "gas_done" ? "selected" : ""}>GAS移行済</option>
                <option value="keep_ifttt" ${rule && rule.status === "keep_ifttt" ? "selected" : ""}>IFTTT継続</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-owner">担当者</label>
            <input type="text" id="m-owner" class="form-input" value="${escapeHtml(rule ? rule.owner : "")}" placeholder="例：広報・佐藤" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-notes">メモ</label>
            <textarea id="m-notes" class="form-textarea">${escapeHtml(rule ? rule.notes : "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${rule ? "更新する" : "追加する"}</button>
          </div>
        </form>
      </div>
    `

    const close = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
      editingRuleId = null
    }
    document.getElementById("modal-close-btn").addEventListener("click", close)
    document.getElementById("modal-cancel-btn").addEventListener("click", close)
    root.onclick = (e) => {
      if (e.target === root) close()
    }

    document.getElementById("rule-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("m-name").value.trim()
      if (!name) return
      const payload = {
        id: editingRuleId || `if-${Date.now()}`,
        name,
        trigger: document.getElementById("m-trigger").value.trim() || "Webhook受信",
        action: document.getElementById("m-action").value.trim() || "Slack通知",
        monthlyFires: Math.max(0, Number(document.getElementById("m-fires").value) || 0),
        enabled: rule ? rule.enabled : true,
        status: document.getElementById("m-status").value,
        owner: document.getElementById("m-owner").value.trim(),
        notes: document.getElementById("m-notes").value.trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
      }
      if (editingRuleId) {
        state.rules = state.rules.map((r) => (r.id === editingRuleId ? payload : r))
        showToast("ルールを更新しました")
      } else {
        state.rules.unshift(payload)
        showToast("ルールを追加しました")
      }
      persistState()
      close()
      renderRulesTab()
    })
  }

  // Tab 3: Execution History
  function renderHistoryTab() {
    const panel = document.getElementById("tab-history")
    const filterRes = state.filters.historyResult || "all"
    const filtered = state.history.filter((h) => filterRes === "all" || h.result === filterRes)
    const okCount = state.history.filter((h) => h.result === "成功").length
    const rate = state.history.length > 0 ? Math.round((okCount / state.history.length) * 100) : 0

    panel.innerHTML = `
      <div class="compare-grid">
        <div class="compare-card">
          <div class="compare-label">IFTTT Pro+ 参考年額</div>
          <div class="compare-price">約22,500円 / 年</div>
          <p class="compare-detail">$12.50/月（150円換算・複数アクション＆Webhook利用時）</p>
        </div>
        <div class="compare-card">
          <div class="compare-label">GAS自作（Web通知系）</div>
          <div class="compare-price">0円 / 年</div>
          <p class="compare-detail">RSS・Webhook・フォーム・定期通知は無料枠で運用可能</p>
        </div>
        <div class="compare-card highlight">
          <div class="compare-label">直近の発火成功率</div>
          <div class="compare-price">${rate}%（${okCount}/${state.history.length}件）</div>
          <p class="compare-detail">エラーやスキップも時系列で追跡可能</p>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">実行履歴・トリガー発火ログ</h2>
            <p class="card-subtitle">通知ルールのテスト発火や障害時の切り分け履歴を時系列で管理できます。</p>
          </div>
          <div class="btn-row">
            <select id="history-filter" class="form-select" style="width:auto;">
              <option value="all" ${filterRes === "all" ? "selected" : ""}>結果：すべて</option>
              <option value="成功" ${filterRes === "成功" ? "selected" : ""}>成功</option>
              <option value="スキップ" ${filterRes === "スキップ" ? "selected" : ""}>スキップ</option>
              <option value="エラー" ${filterRes === "エラー" ? "selected" : ""}>エラー</option>
            </select>
            <button type="button" class="btn btn-danger btn-sm" id="btn-clear-history">履歴を全消去</button>
          </div>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><p>表示する実行履歴がありません。</p></div>`
            : `
          <div class="item-list">
            ${filtered
              .map((h) => {
                const badgeClass =
                  h.result === "成功"
                    ? "badge-done"
                    : h.result === "スキップ"
                      ? "badge-keep"
                      : "badge-err"
                return `
                  <article class="rule-card">
                    <div class="rule-top">
                      <div class="rule-title-wrap">
                        <span class="badge ${badgeClass}">${escapeHtml(h.result)}</span>
                        <h3 class="rule-name">${escapeHtml(h.ruleName)}</h3>
                      </div>
                      <span style="font-size:0.8rem;color:var(--text-muted);">${escapeHtml(h.timestamp)}</span>
                    </div>
                    <p class="rule-notes">${escapeHtml(h.detail)}</p>
                    <div class="rule-actions">
                      <button type="button" class="btn btn-sm btn-danger" data-del-his="${escapeHtml(h.id)}">削除</button>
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

    document.getElementById("history-filter").addEventListener("change", (e) => {
      state.filters.historyResult = e.target.value
      persistState()
      renderHistoryTab()
    })

    document.getElementById("btn-clear-history").addEventListener("click", () => {
      if (!window.confirm("実行履歴をすべて消去しますか？")) return
      state.history = []
      persistState()
      renderHistoryTab()
      showToast("実行履歴をすべて消去しました")
    })

    panel.querySelectorAll("[data-del-his]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-his")
        state.history = state.history.filter((h) => h.id !== id)
        persistState()
        renderHistoryTab()
        showToast("履歴を1件削除しました")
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
            連携ルール一覧・実行履歴ログを、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-rules-csv">ルール一覧CSV</button>
            <button type="button" class="btn btn-sm" id="btn-export-history-csv">実行履歴CSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            連携ルール・実行履歴・GAS生成設定をまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプルルール6件・履歴6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件を復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>
    `

    const dc = document.getElementById("data-connect-folder")
    if (dc) dc.addEventListener("click", connectFolder)
    const dr = document.getElementById("data-reconnect-folder")
    if (dr) dr.addEventListener("click", reconnectFolder)
    const dd = document.getElementById("data-disconnect-folder")
    if (dd) dd.addEventListener("click", disconnectFolder)
    const ds = document.getElementById("data-save-now")
    if (ds) {
      ds.addEventListener("click", async () => {
        await persistState()
        showToast("PCフォルダへ最新データを保存しました")
      })
    }

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-rules-csv").addEventListener("click", () => {
      const headers = [
        "ID",
        "ルール名",
        "トリガー",
        "アクション",
        "月間推定発火回数",
        "稼働状態",
        "ステータス",
        "担当者",
        "メモ",
        "更新日",
      ]
      const rows = state.rules.map((r) => [
        r.id,
        r.name,
        r.trigger,
        r.action,
        r.monthlyFires,
        r.enabled ? "ON" : "一時停止",
        (STATUS_META[r.status] && STATUS_META[r.status].label) || r.status,
        r.owner,
        r.notes,
        r.updatedAt,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`ifttt-daitai-rules-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("ルール一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-history-csv").addEventListener("click", () => {
      const headers = ["履歴ID", "ルールID", "ルール名", "結果", "実行日時", "詳細"]
      const rows = state.history.map((h) => [
        h.id,
        h.ruleId,
        h.ruleName,
        h.result,
        h.timestamp,
        h.detail,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`ifttt-daitai-history-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("実行履歴CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `ifttt-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.rules)) {
          showToast("有効なバックアップJSONではありません")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("サンプルデータ（ルール6件・履歴6件）で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されているルール・実行履歴をすべて0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.rules = []
      state.history = []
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
    if (tabName === "rules") renderRulesTab()
    if (tabName === "history") renderHistoryTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderGeneratorTab()
    renderRulesTab()
    renderHistoryTab()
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
