;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_zohodesk_daitai_v1"
  const FS_DB_NAME = "zohodesk-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "zohodesk-daitai-data.json"

  const STATUS_META = {
    open: { label: "未対応", badgeClass: "badge-danger" },
    in_progress: { label: "対応中", badgeClass: "badge-warning" },
    waiting: { label: "顧客返信待ち", badgeClass: "badge-info" },
    resolved: { label: "解決済", badgeClass: "badge-success" },
  }

  const PRIORITY_META = {
    urgent: { label: "緊急", badgeClass: "badge-danger" },
    high: { label: "高", badgeClass: "badge-warning" },
    medium: { label: "中", badgeClass: "badge-primary" },
    low: { label: "低", badgeClass: "badge-muted" },
  }

  const CHANNEL_LABELS = {
    email: "メール",
    form: "Webフォーム",
    phone: "電話メモ",
    line: "LINE公式",
  }

  function getTodayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function addDaysIso(offsetDays) {
    const d = new Date()
    d.setDate(d.getDate() + offsetDays)
    return d.toISOString().slice(0, 10)
  }

  function formatNowShort() {
    const d = new Date()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const mi = String(d.getMinutes()).padStart(2, "0")
    return `${mm}/${dd} ${hh}:${mi}`
  }

  function createSampleTickets() {
    const today = getTodayIso()
    return [
      {
        id: "tk-1",
        code: "ZD-1041",
        subject: "請求書の宛名変更とインボイス番号記載の再発行依頼",
        customerName: "株式会社名城ワークス 経理部 佐藤様",
        customerEmail: "keiri@meijo-works.example.jp",
        channel: "email",
        category: "請求・契約",
        priority: "urgent",
        status: "open",
        assignee: "高橋（サポート）",
        slaDueDate: addDaysIso(-1),
        inquiry:
          "今月分の請求書について、宛名を『株式会社名城ワークス』から『名城ワークスホールディングス株式会社』へ変更し、インボイス登録番号を明記したPDFを再送いただけますでしょうか。経理締めの関係で本日中に確認したいです。",
        replies: [
          {
            id: "rp-1",
            author: "顧客からの初回問い合わせ",
            role: "customer",
            createdAt: "昨日 16:40",
            body: "請求書の宛名変更とPDF再送をお願いします。",
          },
        ],
        createdAt: addDaysIso(-1),
      },
      {
        id: "tk-2",
        code: "ZD-1042",
        subject: "管理画面に新入社員2名のログイン権限を追加したい",
        customerName: "東海ホーム設備株式会社 鈴木様",
        customerEmail: "suzuki@tokai-home.example.jp",
        channel: "form",
        category: "操作・設定",
        priority: "high",
        status: "in_progress",
        assignee: "中村（CS）",
        slaDueDate: today,
        inquiry:
          "4月から配属されたスタッフ2名のアカウントを追加しようとしたところ、上限メッセージが出て登録できませんでした。現在の契約枠と追加手順を教えてください。",
        replies: [
          {
            id: "rp-2",
            author: "中村（CS）",
            role: "agent",
            createdAt: "本日 09:30",
            body: "お問い合わせありがとうございます。現在のご契約プラン（5名枠）を確認いたしました。2名追加の手順をご案内いたします。",
          },
        ],
        createdAt: today,
      },
      {
        id: "tk-3",
        code: "ZD-1043",
        subject: "CSVデータの一括取り込みで文字化けが発生する",
        customerName: "三河食品販売有限会社 伊藤様",
        customerEmail: "ito@mikawa-food.example.jp",
        channel: "email",
        category: "不具合・エラー",
        priority: "high",
        status: "open",
        assignee: "未割当",
        slaDueDate: today,
        inquiry:
          "Excelで編集した顧客CSVをアップロードすると、日本語の会社名が文字化けしてしまいます。保存形式の指定があれば教えてください。",
        replies: [],
        createdAt: today,
      },
      {
        id: "tk-4",
        code: "ZD-1044",
        subject: "年払いプランへの切り替え時期と割引率について",
        customerName: "尾張デザインスタジオ 田中様",
        customerEmail: "tanaka@owari-design.example.jp",
        channel: "line",
        category: "請求・契約",
        priority: "medium",
        status: "waiting",
        assignee: "高橋（サポート）",
        slaDueDate: addDaysIso(2),
        inquiry:
          "現在月払いですが、来月から年払いに切り替えた場合の金額差と手続き期限を教えてください。",
        replies: [
          {
            id: "rp-3",
            author: "高橋（サポート）",
            role: "agent",
            createdAt: "昨日 14:15",
            body: "年払い切替のお見積りと申込手順をお送りしました。ご検討のほどよろしくお願いいたします。",
          },
        ],
        createdAt: addDaysIso(-2),
      },
      {
        id: "tk-5",
        code: "ZD-1045",
        subject: "スマホからログインした際の二段階認証メールが届かない",
        customerName: "春日井クリニック 事務長 山本様",
        customerEmail: "yamamoto@kasugai-clinic.example.jp",
        channel: "phone",
        category: "不具合・エラー",
        priority: "medium",
        status: "in_progress",
        assignee: "中村（CS）",
        slaDueDate: addDaysIso(1),
        inquiry:
          "お電話にて受電。迷惑メールフォルダも確認したが認証コードメールが届かないとのこと。送信元ドメインの許可設定をご案内予定。",
        replies: [],
        createdAt: today,
      },
      {
        id: "tk-6",
        code: "ZD-1046",
        subject: "解約ではなく一時休止オプションの有無を確認したい",
        customerName: "中部ロジスティクス(株) 小林様",
        customerEmail: "kobayashi@chubu-logi.example.jp",
        channel: "form",
        category: "請求・契約",
        priority: "low",
        status: "resolved",
        assignee: "高橋（サポート）",
        slaDueDate: addDaysIso(-2),
        inquiry: "繁忙期以外の2か月間だけアカウントを休止する仕組みはありますか？",
        replies: [
          {
            id: "rp-4",
            author: "高橋（サポート）",
            role: "agent",
            createdAt: "2日前 11:20",
            body: "フリープランへのダウングレード手順とデータ保持期間をご案内し、ご確認いただきました。",
          },
        ],
        createdAt: addDaysIso(-3),
      },
    ]
  }

  function createSampleFaqs() {
    return [
      {
        id: "fq-1",
        category: "請求・契約",
        title: "請求書の宛名変更・再発行の定型返信",
        summary: "宛名変更とインボイス番号記載PDFの再発行案内",
        body: "{{顧客名}}\n\nいつもお世話になっております。サポート担当でございます。\nお問い合わせ番号【{{チケット番号}}】の件でご連絡いたします。\n\nご依頼いただきました請求書の宛名変更および適格請求書発行事業者登録番号を記載した再発行PDFを準備いたしました。\n内容をご確認のうえ、ご不明点がございましたら本メールへそのままご返信ください。\n\n引き続きよろしくお願いいたします。",
        usedCount: 14,
      },
      {
        id: "fq-2",
        category: "不具合・エラー",
        title: "CSV文字化け（UTF-8 BOM付保存）の解決手順",
        summary: "ExcelでCSV保存する際の文字コード設定ガイド",
        body: "{{顧客名}}\n\nお問い合わせありがとうございます（受付番号：{{チケット番号}}）。\nCSV取り込み時の文字化けは、保存形式が「UTF-8（BOM付き）」になっていない場合に発生いたします。\n\n【解決手順】\n1. Excelでファイルを開き「名前を付けて保存」を選択\n2. ファイルの種類から「CSV UTF-8（コンマ区切り）」を選んで保存\n3. 保存したCSVを再度アップロードしてください\n\n上記でも解消しない場合は、先頭2行のサンプル（個人情報を伏せたもの）をお送りいただければ確認いたします。",
        usedCount: 21,
      },
      {
        id: "fq-3",
        category: "操作・設定",
        title: "ユーザー枠追加・権限付与のご案内",
        summary: "メンバー追加手順と上限到達時のプラン変更案内",
        body: "{{顧客名}}\n\nお世話になっております（受付番号：{{チケット番号}}）。\n新メンバーのアカウント追加についてご案内いたします。\n\n管理画面「設定 ＞ メンバー管理 ＞ ユーザー招待」より追加いただけます。\n契約枠の上限に達している場合は、不要な休眠アカウントの無効化、または追加ユーザー枠のお申し込みで即時反映が可能です。ご希望の人数をお知らせください。",
        usedCount: 9,
      },
      {
        id: "fq-4",
        category: "不具合・エラー",
        title: "認証メールが届かない場合のチェックリスト",
        summary: "ドメイン許可・迷惑メール・キャリアフィルタ確認",
        body: "{{顧客名}}\n\nご連絡ありがとうございます（受付番号：{{チケット番号}}）。\n認証メールが届かない場合、以下の3点をご確認いただけますでしょうか。\n\n1. 迷惑メール・プロモーションフォルダへの自動振り分け\n2. 社内メールサーバーでの受信許可ドメイン設定\n3. 登録メールアドレスのタイプミス有無\n\n改善しない場合は別メールアドレスへの一時切替も承りますのでお知らせください。",
        usedCount: 11,
      },
      {
        id: "fq-5",
        category: "請求・契約",
        title: "一次受付・調査中の折り返し連絡テンプレート",
        summary: "SLA超過を防ぐための迅速な一次回答テンプレ",
        body: "{{顧客名}}\n\nお問い合わせいただきありがとうございます。受付番号【{{チケット番号}}】にて承りました。\n現在、担当部署にて詳細な状況を確認しております。\n本日17時までに進捗および回答をご連絡いたしますので、今しばらくお待ちくださいませ。",
        usedCount: 32,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "tickets",
      tickets: createSampleTickets(),
      faqs: createSampleFaqs(),
      selectedTicketId: "tk-1",
      draftText: "",
      filters: {
        ticketQuery: "",
        ticketStatus: "all",
        ticketPriority: "all",
        faqQuery: "",
        faqCategory: "all",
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
        tickets: Array.isArray(parsed.tickets) ? parsed.tickets : base.tickets,
        faqs: Array.isArray(parsed.faqs) ? parsed.faqs : base.faqs,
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
          if (parsed && Array.isArray(parsed.tickets)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore if not yet created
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

  function getSlaState(ticket) {
    if (ticket.status === "resolved") return { key: "done", label: "解決済", cls: "badge-success" }
    const today = getTodayIso()
    if (!ticket.slaDueDate) return { key: "normal", label: "期限なし", cls: "badge-muted" }
    if (ticket.slaDueDate < today)
      return { key: "overdue", label: `SLA超過 (${ticket.slaDueDate})`, cls: "badge-danger" }
    if (ticket.slaDueDate === today)
      return { key: "today", label: `本日SLA期限 (${ticket.slaDueDate})`, cls: "badge-warning" }
    return { key: "ok", label: `期限 ${ticket.slaDueDate}`, cls: "badge-info" }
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
        showToast("コピーに失敗しました。")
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
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です。")
      return
    }
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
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
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です`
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

    const cBtn = document.getElementById("btn-connect-folder")
    if (cBtn) cBtn.addEventListener("click", connectFolder)
    const rBtn = document.getElementById("btn-reconnect-folder")
    if (rBtn) rBtn.addEventListener("click", reconnectFolder)
    const dBtn = document.getElementById("btn-disconnect-folder")
    if (dBtn) dBtn.addEventListener("click", disconnectFolder)
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openTicketModal(ticketId) {
    const editing = ticketId ? state.tickets.find((t) => t.id === ticketId) : null
    const t = editing || {
      id: "",
      code: `ZD-${1041 + state.tickets.length}`,
      subject: "",
      customerName: "",
      customerEmail: "",
      channel: "email",
      category: "操作・設定",
      priority: "medium",
      status: "open",
      assignee: "高橋（サポート）",
      slaDueDate: addDaysIso(1),
      inquiry: "",
      replies: [],
      createdAt: getTodayIso(),
    }

    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${editing ? "チケットを編集" : "新しい問い合わせチケットを登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="ticket-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="tk-code">チケット番号</label>
              <input id="tk-code" class="form-input" value="${escapeHtml(t.code)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="tk-channel">受付チャネル</label>
              <select id="tk-channel" class="form-select">
                <option value="email" ${t.channel === "email" ? "selected" : ""}>メール</option>
                <option value="form" ${t.channel === "form" ? "selected" : ""}>Webフォーム</option>
                <option value="phone" ${t.channel === "phone" ? "selected" : ""}>電話メモ</option>
                <option value="line" ${t.channel === "line" ? "selected" : ""}>LINE公式</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-subject">問い合わせ件名 *</label>
            <input id="tk-subject" class="form-input" required value="${escapeHtml(t.subject)}" placeholder="例：請求書の宛名変更について" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="tk-customer">顧客名・会社名 *</label>
              <input id="tk-customer" class="form-input" required value="${escapeHtml(t.customerName)}" placeholder="例：株式会社〇〇 田中様" />
            </div>
            <div class="form-group">
              <label class="form-label" for="tk-email">連絡先メール（メモ）</label>
              <input id="tk-email" class="form-input" value="${escapeHtml(t.customerEmail)}" placeholder="info@example.jp" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="tk-category">カテゴリ</label>
              <select id="tk-category" class="form-select">
                <option value="請求・契約" ${t.category === "請求・契約" ? "selected" : ""}>請求・契約</option>
                <option value="操作・設定" ${t.category === "操作・設定" ? "selected" : ""}>操作・設定</option>
                <option value="不具合・エラー" ${t.category === "不具合・エラー" ? "selected" : ""}>不具合・エラー</option>
                <option value="その他" ${t.category === "その他" ? "selected" : ""}>その他</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="tk-priority">優先度</label>
              <select id="tk-priority" class="form-select">
                <option value="urgent" ${t.priority === "urgent" ? "selected" : ""}>緊急</option>
                <option value="high" ${t.priority === "high" ? "selected" : ""}>高</option>
                <option value="medium" ${t.priority === "medium" ? "selected" : ""}>中</option>
                <option value="low" ${t.priority === "low" ? "selected" : ""}>低</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="tk-status">ステータス</label>
              <select id="tk-status" class="form-select">
                <option value="open" ${t.status === "open" ? "selected" : ""}>未対応</option>
                <option value="in_progress" ${t.status === "in_progress" ? "selected" : ""}>対応中</option>
                <option value="waiting" ${t.status === "waiting" ? "selected" : ""}>顧客返信待ち</option>
                <option value="resolved" ${t.status === "resolved" ? "selected" : ""}>解決済</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="tk-sla">SLA回答期限日</label>
              <input id="tk-sla" type="date" class="form-input" value="${escapeHtml(t.slaDueDate)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-assignee">担当者</label>
            <input id="tk-assignee" class="form-input" value="${escapeHtml(t.assignee)}" placeholder="例：高橋（サポート） / 未割当" />
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-inquiry">問い合わせ内容 *</label>
            <textarea id="tk-inquiry" class="form-textarea" required placeholder="お客様からの相談内容や背景メモ">${escapeHtml(t.inquiry)}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "チケットを登録"}</button>
          </div>
        </form>
      </div>
    `

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("ticket-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `tk-${Date.now()}`,
        code:
          document.getElementById("tk-code").value.trim() ||
          `ZD-${Date.now().toString().slice(-4)}`,
        subject: document.getElementById("tk-subject").value.trim(),
        customerName: document.getElementById("tk-customer").value.trim(),
        customerEmail: document.getElementById("tk-email").value.trim(),
        channel: document.getElementById("tk-channel").value,
        category: document.getElementById("tk-category").value,
        priority: document.getElementById("tk-priority").value,
        status: document.getElementById("tk-status").value,
        assignee: document.getElementById("tk-assignee").value.trim() || "未割当",
        slaDueDate: document.getElementById("tk-sla").value,
        inquiry: document.getElementById("tk-inquiry").value.trim(),
        replies: editing ? editing.replies || [] : [],
        createdAt: editing ? editing.createdAt : getTodayIso(),
      }
      if (!payload.subject || !payload.customerName) return
      if (editing) {
        state.tickets = state.tickets.map((x) => (x.id === editing.id ? payload : x))
        showToast("チケットを更新しました")
      } else {
        state.tickets.unshift(payload)
        state.selectedTicketId = payload.id
        showToast("新しい問い合わせチケットを登録しました")
      }
      closeModal()
      persistState()
      renderAll()
    })
  }

  function openFaqModal(faqId) {
    const editing = faqId ? state.faqs.find((f) => f.id === faqId) : null
    const f = editing || {
      id: "",
      category: "操作・設定",
      title: "",
      summary: "",
      body: "{{顧客名}}\n\nお問い合わせありがとうございます（受付番号：{{チケット番号}}）。\n",
      usedCount: 0,
    }
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${editing ? "FAQ・返信マクロを編集" : "新しいFAQ・返信マクロを作成"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="faq-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="fq-cat">カテゴリ</label>
              <select id="fq-cat" class="form-select">
                <option value="請求・契約" ${f.category === "請求・契約" ? "selected" : ""}>請求・契約</option>
                <option value="操作・設定" ${f.category === "操作・設定" ? "selected" : ""}>操作・設定</option>
                <option value="不具合・エラー" ${f.category === "不具合・エラー" ? "selected" : ""}>不具合・エラー</option>
                <option value="その他" ${f.category === "その他" ? "selected" : ""}>その他</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="fq-summary">ひと言メモ</label>
              <input id="fq-summary" class="form-input" value="${escapeHtml(f.summary)}" placeholder="例：文字コード設定の案内" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="fq-title">タイトル *</label>
            <input id="fq-title" class="form-input" required value="${escapeHtml(f.title)}" placeholder="例：請求書再発行のご案内" />
          </div>
          <div class="form-group">
            <label class="form-label" for="fq-body">返信テンプレート本文 *</label>
            <textarea id="fq-body" class="form-textarea" style="min-height:150px;" required>${escapeHtml(f.body)}</textarea>
            <div class="form-hint">※ <code>{{顧客名}}</code> <code>{{チケット番号}}</code> を入れると返信画面で自動差し込みされます。</div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "マクロを登録"}</button>
          </div>
        </form>
      </div>
    `

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("faq-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `fq-${Date.now()}`,
        category: document.getElementById("fq-cat").value,
        title: document.getElementById("fq-title").value.trim(),
        summary: document.getElementById("fq-summary").value.trim(),
        body: document.getElementById("fq-body").value.trim(),
        usedCount: editing ? editing.usedCount || 0 : 0,
      }
      if (!payload.title || !payload.body) return
      if (editing) {
        state.faqs = state.faqs.map((x) => (x.id === editing.id ? payload : x))
        showToast("FAQ・マクロを更新しました")
      } else {
        state.faqs.unshift(payload)
        showToast("新しいFAQ・マクロを登録しました")
      }
      closeModal()
      persistState()
      renderAll()
    })
  }

  // Tab 1: Tickets & SLA
  function renderTicketsTab() {
    const panel = document.getElementById("tab-tickets")
    const openCount = state.tickets.filter(
      (t) => t.status === "open" || t.status === "in_progress",
    ).length
    const slaAlertCount = state.tickets.filter((t) => {
      const s = getSlaState(t)
      return s.key === "overdue" || s.key === "today"
    }).length
    const waitingCount = state.tickets.filter((t) => t.status === "waiting").length
    const resolvedCount = state.tickets.filter((t) => t.status === "resolved").length
    const resolveRate =
      state.tickets.length > 0 ? Math.round((resolvedCount / state.tickets.length) * 100) : 0

    const q = (state.filters.ticketQuery || "").trim().toLowerCase()
    const filtered = state.tickets.filter((t) => {
      if (state.filters.ticketStatus !== "all" && t.status !== state.filters.ticketStatus)
        return false
      if (state.filters.ticketPriority !== "all" && t.priority !== state.filters.ticketPriority)
        return false
      if (q) {
        const hay =
          `${t.code} ${t.subject} ${t.customerName} ${t.assignee} ${t.category} ${t.inquiry}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">未対応・対応中</div>
          <div class="kpi-value ${openCount > 0 ? "warning" : "success"}">${openCount}件</div>
          <div class="kpi-sub">全 ${state.tickets.length}件中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">SLA超過・本日期限</div>
          <div class="kpi-value ${slaAlertCount > 0 ? "danger" : "success"}">${slaAlertCount}件</div>
          <div class="kpi-sub">最優先で確認すべき案件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">顧客返信待ち</div>
          <div class="kpi-value primary">${waitingCount}件</div>
          <div class="kpi-sub">ボール先方持ち</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">解決済（解決率）</div>
          <div class="kpi-value success">${resolvedCount}件（${resolveRate}%）</div>
          <div class="kpi-sub">FAQマクロ ${state.faqs.length}件稼働中</div>
        </div>
      </div>

      ${
        slaAlertCount > 0
          ? `<div class="alert-box danger"><strong>SLAアラート：</strong> 回答期限を過ぎた、または本日締切のチケットが <strong>${slaAlertCount}件</strong> あります。赤枠・黄枠のカードから優先的に返信ドラフトを作成してください。</div>`
          : ""
      }

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">問い合わせチケット一覧＆SLA管理</h2>
            <p class="card-subtitle">メール・フォーム・電話・LINEの問い合わせを1画面で担当割り振り＆期限管理</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-add-ticket">＋ 新規チケット登録</button>
          </div>
        </div>

        <div class="filter-bar">
          <input id="ticket-search" class="form-input" placeholder="番号・件名・顧客名・担当者で検索..." value="${escapeHtml(state.filters.ticketQuery)}" />
          <select id="ticket-status-filter" class="form-select" aria-label="ステータス絞込">
            <option value="all" ${state.filters.ticketStatus === "all" ? "selected" : ""}>全ステータス</option>
            <option value="open" ${state.filters.ticketStatus === "open" ? "selected" : ""}>未対応</option>
            <option value="in_progress" ${state.filters.ticketStatus === "in_progress" ? "selected" : ""}>対応中</option>
            <option value="waiting" ${state.filters.ticketStatus === "waiting" ? "selected" : ""}>顧客返信待ち</option>
            <option value="resolved" ${state.filters.ticketStatus === "resolved" ? "selected" : ""}>解決済</option>
          </select>
          <select id="ticket-priority-filter" class="form-select" aria-label="優先度絞込">
            <option value="all" ${state.filters.ticketPriority === "all" ? "selected" : ""}>全優先度</option>
            <option value="urgent" ${state.filters.ticketPriority === "urgent" ? "selected" : ""}>緊急</option>
            <option value="high" ${state.filters.ticketPriority === "high" ? "selected" : ""}>高</option>
            <option value="medium" ${state.filters.ticketPriority === "medium" ? "selected" : ""}>中</option>
            <option value="low" ${state.filters.ticketPriority === "low" ? "selected" : ""}>低</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当するチケットがありません</h3><p>検索条件を変えるか、右上のボタンから新規チケットを登録してください。</p></div>`
            : `<div class="record-list">
                ${filtered
                  .map((t) => {
                    const st = STATUS_META[t.status] || STATUS_META.open
                    const pr = PRIORITY_META[t.priority] || PRIORITY_META.medium
                    const sla = getSlaState(t)
                    const alertCls =
                      sla.key === "overdue"
                        ? "alert-danger"
                        : sla.key === "today"
                          ? "alert-warning"
                          : ""
                    return `
                      <div class="record-item ${alertCls}">
                        <div class="record-top">
                          <div class="record-title-wrap">
                            <span class="badge badge-muted">${escapeHtml(t.code)}</span>
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                            <span class="badge ${pr.badgeClass}">優先度:${pr.label}</span>
                            <span class="badge ${sla.cls}">${escapeHtml(sla.label)}</span>
                            <h3 class="record-name">${escapeHtml(t.subject)}</h3>
                          </div>
                        </div>
                        <div class="record-meta">
                          <span>顧客：<strong>${escapeHtml(t.customerName)}</strong></span>
                          <span>チャネル：<strong>${CHANNEL_LABELS[t.channel] || t.channel}</strong></span>
                          <span>カテゴリ：<strong>${escapeHtml(t.category)}</strong></span>
                          <span>担当：<strong>${escapeHtml(t.assignee)}</strong></span>
                          <span>履歴：<strong>${(t.replies || []).length}件</strong></span>
                        </div>
                        <p class="record-notes">${escapeHtml(t.inquiry)}</p>
                        <div class="record-actions">
                          <select class="form-select" style="width:auto;padding:5px 8px;font-size:0.79rem;" data-quick-status="${escapeHtml(t.id)}" aria-label="ステータス変更">
                            <option value="open" ${t.status === "open" ? "selected" : ""}>未対応</option>
                            <option value="in_progress" ${t.status === "in_progress" ? "selected" : ""}>対応中</option>
                            <option value="waiting" ${t.status === "waiting" ? "selected" : ""}>顧客返信待ち</option>
                            <option value="resolved" ${t.status === "resolved" ? "selected" : ""}>解決済</option>
                          </select>
                          <button type="button" class="btn btn-primary btn-sm" data-open-reply="${escapeHtml(t.id)}">💬 返信ドラフト</button>
                          <button type="button" class="btn btn-sm" data-edit-ticket="${escapeHtml(t.id)}">編集</button>
                          <button type="button" class="btn btn-danger btn-sm" data-delete-ticket="${escapeHtml(t.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-ticket").addEventListener("click", () => openTicketModal(null))
    document.getElementById("ticket-search").addEventListener("input", (e) => {
      state.filters.ticketQuery = e.target.value
      renderTicketsTab()
    })
    document.getElementById("ticket-status-filter").addEventListener("change", (e) => {
      state.filters.ticketStatus = e.target.value
      renderTicketsTab()
    })
    document.getElementById("ticket-priority-filter").addEventListener("change", (e) => {
      state.filters.ticketPriority = e.target.value
      renderTicketsTab()
    })

    panel.querySelectorAll("[data-quick-status]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = sel.getAttribute("data-quick-status")
        const target = state.tickets.find((x) => x.id === id)
        if (!target) return
        target.status = e.target.value
        persistState()
        renderTicketsTab()
        showToast("ステータスを更新しました")
      })
    })
    panel.querySelectorAll("[data-open-reply]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedTicketId = btn.getAttribute("data-open-reply")
        switchTab("reply")
      })
    })
    panel.querySelectorAll("[data-edit-ticket]").forEach((btn) => {
      btn.addEventListener("click", () => openTicketModal(btn.getAttribute("data-edit-ticket")))
    })
    panel.querySelectorAll("[data-delete-ticket]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-ticket")
        if (!window.confirm("このチケットを削除しますか？")) return
        state.tickets = state.tickets.filter((x) => x.id !== id)
        if (state.selectedTicketId === id) {
          state.selectedTicketId = state.tickets[0] ? state.tickets[0].id : ""
        }
        persistState()
        renderAll()
        showToast("チケットを削除しました")
      })
    })
  }

  // Tab 2: Reply Draft & Thread History
  function renderReplyTab() {
    const panel = document.getElementById("tab-reply")
    if (state.tickets.length === 0) {
      panel.innerHTML = `<div class="card"><div class="empty-state"><h3>チケットがまだありません</h3><p>まず「チケット＆SLA」タブから問い合わせを登録してください。</p></div></div>`
      return
    }
    let current = state.tickets.find((t) => t.id === state.selectedTicketId) || state.tickets[0]
    state.selectedTicketId = current.id
    const st = STATUS_META[current.status] || STATUS_META.open
    const sla = getSlaState(current)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">対象チケットと対応履歴</h2>
              <p class="card-subtitle">チケットを切り替えて過去のやり取りを確認できます</p>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="reply-ticket-select">対応するチケットを選択</label>
            <select id="reply-ticket-select" class="form-select">
              ${state.tickets
                .map(
                  (t) =>
                    `<option value="${escapeHtml(t.id)}" ${t.id === current.id ? "selected" : ""}>[${escapeHtml(t.code)}] ${escapeHtml(t.subject)}（${escapeHtml(t.customerName)}）</option>`,
                )
                .join("")}
            </select>
          </div>

          <div class="record-item" style="background:var(--surface-muted);">
            <div class="record-title-wrap">
              <span class="badge ${st.badgeClass}">${st.label}</span>
              <span class="badge ${sla.cls}">${escapeHtml(sla.label)}</span>
              <span class="badge badge-muted">${CHANNEL_LABELS[current.channel] || current.channel}</span>
            </div>
            <div class="record-meta">
              <span>顧客：<strong>${escapeHtml(current.customerName)}</strong></span>
              <span>担当：<strong>${escapeHtml(current.assignee)}</strong></span>
              ${current.customerEmail ? `<span>メール：<strong>${escapeHtml(current.customerEmail)}</strong></span>` : ""}
            </div>
            <p class="record-notes" style="background:var(--surface);">${escapeHtml(current.inquiry)}</p>
          </div>

          <div class="thread-box">
            <div class="form-label" style="margin-top:8px;">対応履歴ログ（${(current.replies || []).length}件）</div>
            ${
              (current.replies || []).length === 0
                ? `<div class="form-hint">まだ返信ログはありません。右側からテンプレートを挿入して記録できます。</div>`
                : (current.replies || [])
                    .map(
                      (r) => `
                    <div class="thread-msg ${r.role === "agent" ? "is-agent" : ""}">
                      <div class="thread-msg-head">
                        <strong>${escapeHtml(r.author)}</strong>
                        <span>${escapeHtml(r.createdAt)}</span>
                      </div>
                      <div style="white-space:pre-wrap;word-break:break-word;">${escapeHtml(r.body)}</div>
                    </div>
                  `,
                    )
                    .join("")
            }
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">ワンクリック返信マクロ＆ドラフト作成</h2>
              <p class="card-subtitle">FAQマクロを押すと顧客名・チケット番号を自動差し込みします</p>
            </div>
          </div>

          <div class="form-label">よく使う返信マクロをワンクリック挿入</div>
          <div class="macro-chip-list">
            ${state.faqs
              .map(
                (f) =>
                  `<button type="button" class="macro-chip" data-insert-macro="${escapeHtml(f.id)}">＋ ${escapeHtml(f.title)}</button>`,
              )
              .join("")}
          </div>

          <div class="form-group">
            <label class="form-label" for="reply-draft-textarea">返信文ドラフト</label>
            <textarea id="reply-draft-textarea" class="form-textarea" style="min-height:190px;" placeholder="上のマクロボタンを押すか、返信文を直接入力してください">${escapeHtml(state.draftText)}</textarea>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="reply-agent-name">対応担当者名</label>
              <input id="reply-agent-name" class="form-input" value="${escapeHtml(current.assignee === "未割当" ? "高橋（サポート）" : current.assignee)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="reply-next-status">記録後のステータス</label>
              <select id="reply-next-status" class="form-select">
                <option value="waiting" selected>顧客返信待ちにする</option>
                <option value="in_progress">対応中のまま残す</option>
                <option value="resolved">解決済みにする</option>
              </select>
            </div>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-save-reply-log">📝 返信文をコピー＆履歴へ記録</button>
            <button type="button" class="btn btn-accent" id="btn-copy-draft-only">📋 返信文だけコピー</button>
            <button type="button" class="btn" id="btn-clear-draft">クリア</button>
          </div>
        </div>
      </div>
    `

    document.getElementById("reply-ticket-select").addEventListener("change", (e) => {
      state.selectedTicketId = e.target.value
      persistState()
      renderReplyTab()
    })

    const ta = document.getElementById("reply-draft-textarea")
    ta.addEventListener("input", (e) => {
      state.draftText = e.target.value
    })

    panel.querySelectorAll("[data-insert-macro]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fid = btn.getAttribute("data-insert-macro")
        const faq = state.faqs.find((x) => x.id === fid)
        if (!faq) return
        const filled = faq.body
          .replace(/\{\{顧客名\}\}/g, current.customerName)
          .replace(/\{\{チケット番号\}\}/g, current.code)
        state.draftText = filled
        ta.value = filled
        faq.usedCount = (faq.usedCount || 0) + 1
        persistState()
        showToast(`マクロ「${faq.title}」を差し込みました`)
      })
    })

    document.getElementById("btn-copy-draft-only").addEventListener("click", () => {
      const txt = ta.value.trim()
      if (!txt) {
        showToast("返信文が空です")
        return
      }
      copyToClipboard(txt, "返信文をコピーしました（メールソフト等へ貼り付けて送信してください）")
    })

    document.getElementById("btn-save-reply-log").addEventListener("click", () => {
      const txt = ta.value.trim()
      if (!txt) {
        showToast("返信文を入力してから記録してください")
        return
      }
      const author = document.getElementById("reply-agent-name").value.trim() || "サポート担当"
      const nextStatus = document.getElementById("reply-next-status").value
      current.replies = current.replies || []
      current.replies.push({
        id: `rp-${Date.now()}`,
        author,
        role: "agent",
        createdAt: formatNowShort(),
        body: txt,
      })
      current.assignee = author
      current.status = nextStatus
      state.draftText = ""
      copyToClipboard(txt, "返信文をコピーし、対応履歴へ記録しました")
      persistState()
      renderAll()
    })

    document.getElementById("btn-clear-draft").addEventListener("click", () => {
      state.draftText = ""
      ta.value = ""
    })
  }

  // Tab 3: FAQ & Macros
  function renderFaqTab() {
    const panel = document.getElementById("tab-faq")
    const q = (state.filters.faqQuery || "").trim().toLowerCase()
    const filtered = state.faqs.filter((f) => {
      if (state.filters.faqCategory !== "all" && f.category !== state.filters.faqCategory)
        return false
      if (q) {
        const hay = `${f.title} ${f.summary} ${f.body} ${f.category}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">社内FAQ・定型返信マクロ集（${state.faqs.length}件）</h2>
            <p class="card-subtitle">よくある質問の回答を標準化し、誰でも同じ品質で素早く一次回答できる資産を管理します</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-add-faq">＋ 新規FAQ・マクロを追加</button>
          </div>
        </div>

        <div class="filter-bar">
          <input id="faq-search" class="form-input" placeholder="タイトル・本文キーワードで検索..." value="${escapeHtml(state.filters.faqQuery)}" />
          <select id="faq-cat-filter" class="form-select" aria-label="カテゴリ絞込">
            <option value="all" ${state.filters.faqCategory === "all" ? "selected" : ""}>全カテゴリ</option>
            <option value="請求・契約" ${state.filters.faqCategory === "請求・契約" ? "selected" : ""}>請求・契約</option>
            <option value="操作・設定" ${state.filters.faqCategory === "操作・設定" ? "selected" : ""}>操作・設定</option>
            <option value="不具合・エラー" ${state.filters.faqCategory === "不具合・エラー" ? "selected" : ""}>不具合・エラー</option>
            <option value="その他" ${state.filters.faqCategory === "その他" ? "selected" : ""}>その他</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当するFAQ・マクロがありません</h3><p>新しいテンプレートを追加してみてください。</p></div>`
            : `<div class="record-list">
                ${filtered
                  .map(
                    (f) => `
                  <div class="record-item">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-primary">${escapeHtml(f.category)}</span>
                        <h3 class="record-name">${escapeHtml(f.title)}</h3>
                      </div>
                      <span class="badge badge-muted">利用回数：${Number(f.usedCount) || 0}回</span>
                    </div>
                    ${f.summary ? `<div class="record-meta"><span>概要：<strong>${escapeHtml(f.summary)}</strong></span></div>` : ""}
                    <p class="record-notes">${escapeHtml(f.body)}</p>
                    <div class="record-actions">
                      <button type="button" class="btn btn-primary btn-sm" data-use-faq="${escapeHtml(f.id)}">💬 返信ドラフトで使う</button>
                      <button type="button" class="btn btn-sm" data-copy-faq="${escapeHtml(f.id)}">コピー</button>
                      <button type="button" class="btn btn-sm" data-edit-faq="${escapeHtml(f.id)}">編集</button>
                      <button type="button" class="btn btn-danger btn-sm" data-delete-faq="${escapeHtml(f.id)}">削除</button>
                    </div>
                  </div>
                `,
                  )
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-faq").addEventListener("click", () => openFaqModal(null))
    document.getElementById("faq-search").addEventListener("input", (e) => {
      state.filters.faqQuery = e.target.value
      renderFaqTab()
    })
    document.getElementById("faq-cat-filter").addEventListener("change", (e) => {
      state.filters.faqCategory = e.target.value
      renderFaqTab()
    })

    panel.querySelectorAll("[data-use-faq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fid = btn.getAttribute("data-use-faq")
        const faq = state.faqs.find((x) => x.id === fid)
        const current =
          state.tickets.find((t) => t.id === state.selectedTicketId) || state.tickets[0]
        if (!faq) return
        state.draftText = current
          ? faq.body
              .replace(/\{\{顧客名\}\}/g, current.customerName)
              .replace(/\{\{チケット番号\}\}/g, current.code)
          : faq.body
        faq.usedCount = (faq.usedCount || 0) + 1
        switchTab("reply")
        showToast(`「${faq.title}」を返信ドラフトへ読み込みました`)
      })
    })
    panel.querySelectorAll("[data-copy-faq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const faq = state.faqs.find((x) => x.id === btn.getAttribute("data-copy-faq"))
        if (faq) copyToClipboard(faq.body, "テンプレート本文をコピーしました")
      })
    })
    panel.querySelectorAll("[data-edit-faq]").forEach((btn) => {
      btn.addEventListener("click", () => openFaqModal(btn.getAttribute("data-edit-faq")))
    })
    panel.querySelectorAll("[data-delete-faq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("このFAQ・マクロを削除しますか？")) return
        const fid = btn.getAttribute("data-delete-faq")
        state.faqs = state.faqs.filter((x) => x.id !== fid)
        persistState()
        renderFaqTab()
        showToast("FAQ・マクロを削除しました")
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
            問い合わせチケット一覧やFAQ・返信マクロ集を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-tickets-csv">チケット一覧CSV</button>
            <button type="button" class="btn btn-sm" id="btn-export-faqs-csv">FAQ・マクロCSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            全チケット・対応履歴・FAQマクロをまとめてJSON形式で保存・復元できます。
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
            小規模サポートチーム向けサンプル（チケット6件・FAQマクロ5件）を復元するか、全データを0件へ初期化します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプルを復元</button>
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

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-tickets-csv").addEventListener("click", () => {
      const headers = [
        "チケット番号",
        "件名",
        "顧客名",
        "連絡先メール",
        "チャネル",
        "カテゴリ",
        "優先度",
        "ステータス",
        "担当者",
        "SLA期限",
        "登録日",
        "問い合わせ内容",
      ]
      const rows = state.tickets.map((t) => [
        t.code,
        t.subject,
        t.customerName,
        t.customerEmail,
        CHANNEL_LABELS[t.channel] || t.channel,
        t.category,
        (PRIORITY_META[t.priority] && PRIORITY_META[t.priority].label) || t.priority,
        (STATUS_META[t.status] && STATUS_META[t.status].label) || t.status,
        t.assignee,
        t.slaDueDate,
        t.createdAt,
        t.inquiry,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`zohodesk-tickets-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("チケット一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-faqs-csv").addEventListener("click", () => {
      const headers = ["カテゴリ", "タイトル", "概要", "利用回数", "テンプレート本文"]
      const rows = state.faqs.map((f) => [f.category, f.title, f.summary, f.usedCount, f.body])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`zohodesk-faqs-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("FAQ・マクロCSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(
        `zohodesk-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.tickets)) {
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
      if (!window.confirm("現在のデータをサンプルで上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("全チケットとFAQマクロを0件に初期化しますか？この操作は元に戻せません。"))
        return
      state.tickets = []
      state.faqs = []
      state.selectedTicketId = ""
      state.draftText = ""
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
    if (tabName === "tickets") renderTicketsTab()
    if (tabName === "reply") renderReplyTab()
    if (tabName === "faq") renderFaqTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderTicketsTab()
    renderReplyTab()
    renderFaqTab()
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
