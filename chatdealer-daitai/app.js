;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_chatdealer_daitai_v1"
  const FS_DB_NAME = "chatdealer-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "chatdealer-daitai-data.json"

  const DEPTS = ["総務", "人事労務", "経理", "情報システム"]

  const TICKET_STATUS_META = {
    open: { label: "未対応", badgeClass: "badge-danger" },
    in_progress: { label: "対応中", badgeClass: "badge-warning" },
    resolved: { label: "解決済", badgeClass: "badge-success" },
    promoted: { label: "FAQ化済", badgeClass: "badge-info" },
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function createSampleFaqs() {
    return [
      {
        id: "faq-1",
        dept: "人事労務",
        title: "有給休暇の申請期限と手順",
        keywords: "有給,休暇,半休,申請,勤怠",
        answer:
          "有給休暇・半休は原則として取得日の3営業日前までに勤怠フォームから申請し、上長承認を得てください。当日の体調不良による振替は始業30分前までに所属長へ連絡のうえ後日申請します。",
        docRef: "就業規則 第24条／社内ポータル「勤怠申請ガイド」",
        hits: 42,
      },
      {
        id: "faq-2",
        dept: "経理",
        title: "交通費・出張経費の精算締切と領収書ルール",
        keywords: "経費,交通費,領収書,インボイス,出張,精算",
        answer:
          "当月分の交通費・立替経費は毎月末営業日の17時までに経費精算シートへ登録してください。3万円以上の領収書およびインボイス登録番号（T＋13桁）が記載されたレシートはPDF添付が必須です。",
        docRef: "経理マニュアル「経費精算フロー2026」",
        hits: 37,
      },
      {
        id: "faq-3",
        dept: "情報システム",
        title: "社内Wi-Fi接続・VPNパスワードの再発行",
        keywords: "Wi-Fi,VPN,パスワード,ログイン,リセット,アカウント",
        answer:
          "パスワード失念時はログイン画面の「パスワード再設定」からセルフ復旧できます。アカウントロック解除やVPN証明書の新規発行は、社員番号と利用PC管理番号を添えて有人チケットから申請してください（原則当日中に対応）。",
        docRef: "情シス手順書「ネットワーク接続・端末管理」",
        hits: 29,
      },
      {
        id: "faq-4",
        dept: "総務",
        title: "名刺の追加発注・デザイン変更依頼",
        keywords: "名刺,発注,印刷,部署変更,肩書",
        answer:
          "名刺の追加発注は毎月第2・第4火曜日にまとめて手配しています。必要枚数（100枚単位）・氏名・役職・携帯番号を総務フォームへ送信してください。通常5営業日で総務デスクに届きます。",
        docRef: "総務ガイド「備品・名刺手配一覧」",
        hits: 21,
      },
      {
        id: "faq-5",
        dept: "人事労務",
        title: "年末調整・扶養控除申告書の提出方法",
        keywords: "年末調整,扶養,保険料控除,マイナンバー,住所変更",
        answer:
          "年末調整の入力は毎年11月中旬までに労務アンケート画面から完了してください。生命保険料控除証明書・地震保険料控除証明書の原本は、氏名記入済の提出封筒に入れて総務BOXへ投函します。",
        docRef: "労務案内「年末調整チェックリスト」",
        hits: 31,
      },
      {
        id: "faq-6",
        dept: "総務",
        title: "慶弔休暇・結婚・出産時の届出書類",
        keywords: "結婚,出産,慶弔,忌引,住所変更,扶養追加",
        answer:
          "結婚・出産・転居・忌引が発生した場合は、事由発生後2週間以内に「身上異動届」を提出してください。健康保険の扶養追加や慶弔見舞金の支給手続きも一括で総務が案内します。",
        docRef: "慶弔見舞金規程／身上異動届テンプレート",
        hits: 14,
      },
      {
        id: "faq-7",
        dept: "情報システム",
        title: "業務用スマホ・貸与PCの故障・紛失時の初動",
        keywords: "PC,パソコン,故障,紛失,スマホ,修理",
        answer:
          "貸与PC・スマホを紛失した疑いがある場合は、直ちに情報システム緊急連絡先と上長へ電話報告してください（遠隔ロックを実施します）。自然故障・バッテリー劣化の交換申請は有人チケットから受付しています。",
        docRef: "セキュリティ事故初動対応マニュアル",
        hits: 16,
      },
      {
        id: "faq-8",
        dept: "経理",
        title: "取引先への新規振込口座登録・請求書払いの承認",
        keywords: "請求書,振込,支払,口座登録,外注,取引先",
        answer:
          "新規取引先への請求書払いは、支払予定日の10営業日前までに「新規取引先登録シート」と請求書PDFを経理へ提出してください。月末締め翌月末払いを標準サイクルとしています。",
        docRef: "経理規程「買掛・支払承認フロー」",
        hits: 19,
      },
    ]
  }

  function createSampleTickets() {
    const today = todayIso()
    return [
      {
        id: "tk-1",
        date: today,
        requester: "営業部・高橋",
        dept: "経理",
        question:
          "海外出張の現地タクシー代（紙レシートのみ・外貨決済）はどのレートで精算すればよいですか？",
        status: "open",
        assignee: "経理・佐藤",
        resolution: "カード明細の確定円換算レート、現金払いは出張最終日のTTSレート基準で案内予定。",
        autoMatched: false,
      },
      {
        id: "tk-2",
        date: today,
        requester: "制作部・中村",
        dept: "情報システム",
        question:
          "新入社員用のGoogle WorkspaceアカウントとSlack招待を来週月曜までに発行してほしいです。",
        status: "in_progress",
        assignee: "情シス・鈴木",
        resolution: "アカウント作成済。2段階認証手順書を添付して上長へ送付準備中。",
        autoMatched: false,
      },
      {
        id: "tk-3",
        date: today,
        requester: "カスタマー・伊藤",
        dept: "人事労務",
        question: "育児短時間勤務（時短）の申請書フォーマットが見つかりません。",
        status: "resolved",
        assignee: "労務・山本",
        resolution: "最新版申請書URLを共有済。次回FAQにもキーワード追加候補。",
        autoMatched: false,
      },
      {
        id: "tk-4",
        date: today,
        requester: "営業部・渡辺",
        dept: "総務",
        question: "来客用の会議室プロジェクターの変換アダプタ（USB-C）はどこに保管されていますか？",
        status: "promoted",
        assignee: "総務・木村",
        resolution: "受付カウンター右引き出しに常備と回答。FAQシナリオへ登録完了。",
        autoMatched: false,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "simulator",
      faqs: createSampleFaqs(),
      tickets: createSampleTickets(),
      stats: {
        autoResolvedCount: 189,
        escalatedCount: 24,
      },
      chatMessages: [
        {
          sender: "bot",
          time: "案内ボット",
          text: "こんにちは！社内問い合わせAIボット（体験版）です。下のよくある質問チップを押すか、気になるキーワード（例：「有給」「交通費」「VPN」「名刺」）を入力して自動応答を試してください。",
        },
      ],
      filters: {
        ticketQuery: "",
        ticketDept: "all",
        ticketStatus: "all",
        faqQuery: "",
        faqDept: "all",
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
        stats: { ...base.stats, ...(parsed.stats || {}) },
        filters: { ...base.filters, ...(parsed.filters || {}) },
        faqs: Array.isArray(parsed.faqs) ? parsed.faqs : base.faqs,
        tickets: Array.isArray(parsed.tickets) ? parsed.tickets : base.tickets,
        chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : base.chatMessages,
      }
    } catch {
      return createDefaultState()
    }
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"))
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(FS_STORE_NAME)) {
          req.result.createObjectStore(FS_STORE_NAME)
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

  async function writeToFolder(payloadStr) {
    if (!dirHandle || !folderConnected) return false
    try {
      const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(payloadStr)
      await writable.close()
      return true
    } catch {
      folderConnected = false
      folderNeedsReconnect = true
      renderStorageBar()
      return false
    }
  }

  function persistState() {
    const serialized = JSON.stringify(state, null, 2)
    try {
      localStorage.setItem(STORAGE_KEY, serialized)
    } catch {
      showToast("ブラウザ保存容量が上限に近づいています。JSONバックアップを推奨します。")
    }
    lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    if (folderConnected && dirHandle) {
      writeToFolder(serialized)
    }
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) return
    try {
      const stored = await loadHandleFromDb()
      if (!stored) return
      dirHandle = stored
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
      renderStorageBar()
    } catch {
      // ignore
    }
  }

  async function connectFolder() {
    if (!fsSupported) {
      showToast("お使いのブラウザはフォルダ直接保存に非対応です。JSON出力をご利用ください。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(handle)
      await writeToFolder(JSON.stringify(state, null, 2))
      renderStorageBar()
      renderDataTab()
      showToast(`PCフォルダ「${handle.name}」への自動保存を開始しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダの接続に失敗しました")
      }
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeToFolder(JSON.stringify(state, null, 2))
        renderStorageBar()
        renderDataTab()
        showToast("PCフォルダへの自動保存を再開しました")
      }
    } catch {
      showToast("再接続できませんでした。もう一度フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    try {
      await deleteHandleFromDb()
    } catch {
      // ignore
    }
    renderStorageBar()
    renderDataTab()
    showToast("PCフォルダ連携を解除しました（ブラウザ保存は継続）")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")
    let dotClass = ""
    let statusText = "ブラウザ内（localStorage）に自動保存中"
    let actionHtml = ""

    if (folderConnected && dirHandle) {
      bar.classList.add("is-connected")
      dotClass = "connected"
      statusText = `PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」へ自動保存中`
      actionHtml = `<button type="button" class="btn btn-sm" id="btn-bar-disconnect">連携解除</button>`
    } else if (folderNeedsReconnect && dirHandle) {
      bar.classList.add("is-reconnect")
      dotClass = "reconnect"
      statusText = `PCフォルダ「${esc(dirHandle.name)}」の再許可が必要です`
      actionHtml = `<button type="button" class="btn btn-sm btn-warning" id="btn-bar-reconnect">フォルダ自動保存を再開</button>`
    } else if (fsSupported) {
      actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="btn-bar-connect">📁 PCフォルダへ自動保存を接続</button>`
    }

    const savedNote = lastSavedAt ? `（最終保存 ${esc(lastSavedAt)}）` : ""
    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="storage-dot ${dotClass}"></span>
          <span>${statusText}${savedNote}</span>
        </div>
        <div class="btn-row">${actionHtml}</div>
      </div>
    `
    bar.querySelector("#btn-bar-connect")?.addEventListener("click", connectFolder)
    bar.querySelector("#btn-bar-reconnect")?.addEventListener("click", reconnectFolder)
    bar.querySelector("#btn-bar-disconnect")?.addEventListener("click", disconnectFolder)
  }

  function matchFaq(query) {
    const q = query.trim().toLowerCase()
    if (!q) return null
    let best = null
    let bestScore = 0
    for (const faq of state.faqs) {
      let score = 0
      const kws = String(faq.keywords || "")
        .split(/[,、\s]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
      for (const kw of kws) {
        if (q.includes(kw) || kw.includes(q)) score += 3
      }
      if (faq.title.toLowerCase().includes(q)) score += 4
      if (faq.dept.toLowerCase().includes(q)) score += 1
      if (score > bestScore) {
        bestScore = score
        best = faq
      }
    }
    return bestScore > 0 ? best : null
  }

  function handleAskQuestion(rawQuery) {
    const query = rawQuery.trim()
    if (!query) return
    state.chatMessages.push({ sender: "user", time: "社員からの質問", text: query })
    const matched = matchFaq(query)
    if (matched) {
      matched.hits = (Number(matched.hits) || 0) + 1
      state.stats.autoResolvedCount = (Number(state.stats.autoResolvedCount) || 0) + 1
      state.chatMessages.push({
        sender: "bot",
        time: `自動回答｜${matched.dept}FAQヒット`,
        text: `【${matched.title}】\n${matched.answer}\n参照：${matched.docRef || "社内マニュアル"}`,
        matchedFaqId: matched.id,
      })
      showToast(`FAQ「${matched.title}」で自動回答しました`)
    } else {
      state.stats.escalatedCount = (Number(state.stats.escalatedCount) || 0) + 1
      state.chatMessages.push({
        sender: "bot",
        time: "FAQ未ヒット｜有人チケット起票候補",
        text: "該当する社内FAQが見つかりませんでした。下のボタンから「有人チケット」としてバックオフィス担当者へそのまま引き継げます。",
        unmatchedQuery: query,
      })
      showToast("FAQ未ヒット：有人チケットとして起票できます")
    }
    persistState()
    renderSimulatorTab()
    const win = document.getElementById("chat-window")
    if (win) win.scrollTop = win.scrollHeight
  }

  function escalateToTicket(queryText) {
    const newTicket = {
      id: "tk-" + Date.now(),
      date: todayIso(),
      requester: "チャット経由（社員）",
      dept: "総務",
      question: queryText,
      status: "open",
      assignee: "未割当",
      resolution: "チャットボット未ヒットから自動起票。回答後にFAQ化を検討。",
      autoMatched: false,
    }
    state.tickets.unshift(newTicket)
    persistState()
    showToast("有人チケットへ起票しました！「有人チケット・対応ログ」タブで確認できます")
    switchTab("tickets")
  }

  function renderSimulatorTab() {
    const root = document.getElementById("tab-simulator")
    if (!root) return

    const totalAuto = Number(state.stats.autoResolvedCount) || 0
    const totalEsc = Number(state.stats.escalatedCount) || 0
    const totalInteractions = totalAuto + totalEsc
    const autoRate = totalInteractions > 0 ? Math.round((totalAuto / totalInteractions) * 100) : 0
    const openTickets = state.tickets.filter(
      (t) => t.status === "open" || t.status === "in_progress",
    ).length
    const savedHours = Math.round(((totalAuto * 6) / 60) * 10) / 10

    const chips = [
      "有給休暇の申請期限は？",
      "交通費の領収書ルール",
      "VPNパスワード再発行",
      "名刺の追加発注",
      "海外出張の精算レート",
    ]

    const messagesHtml = state.chatMessages
      .map(
        (m, idx) => `
        <div class="chat-bubble ${m.sender === "user" ? "user" : "bot"}">
          <div class="chat-bubble-meta">${esc(m.time)}</div>
          <div>${esc(m.text).replace(/\n/g, "<br>")}</div>
          ${
            m.unmatchedQuery
              ? `<div style="margin-top:8px;">
                  <button type="button" class="btn btn-sm btn-accent" data-escalate-idx="${idx}">
                    🎫 この質問を有人チケットへ起票する
                  </button>
                </div>`
              : ""
          }
        </div>
      `,
      )
      .join("")

    const topFaqs = [...state.faqs].sort((a, b) => (b.hits || 0) - (a.hits || 0)).slice(0, 5)

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">FAQ自動解決率</div>
          <div class="kpi-value primary">${autoRate}%</div>
          <div class="kpi-sub">自動解決 ${totalAuto}件 / 有人 ${totalEsc}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">削減できた対応時間（試算）</div>
          <div class="kpi-value success">${savedHours}時間</div>
          <div class="kpi-sub">1件あたり6分削減換算</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">有人対応待ちチケット</div>
          <div class="kpi-value ${openTickets > 0 ? "warning" : "success"}">${openTickets}件</div>
          <div class="kpi-sub">全${state.tickets.length}件中（未対応・対応中）</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">登録FAQシナリオ数</div>
          <div class="kpi-value">${state.faqs.length}件</div>
          <div class="kpi-sub">総務・労務・経理・情シス</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">💬 社内チャットボット自動応答テスト</h2>
              <p class="card-subtitle">社員が普段聞く質問を入力し、登録FAQで自動解決できるかをその場で検証できます。</p>
            </div>
            <button type="button" class="btn btn-sm" id="btn-clear-chat">会話ログをクリア</button>
          </div>
          <div class="quick-chips">
            ${chips.map((c) => `<button type="button" class="chip-btn" data-chip="${esc(c)}">${esc(c)}</button>`).join("")}
          </div>
          <div class="chat-window" id="chat-window">${messagesHtml}</div>
          <form id="sim-form" class="filter-bar" style="margin-bottom:0;">
            <input type="text" id="sim-input" class="form-input" placeholder="例：有給の申請はいつまで？／交通費の精算締切は？" autocomplete="off" />
            <button type="submit" class="btn btn-primary">送信してテスト</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔥 よく聞かれる社内FAQランキング</h2>
              <p class="card-subtitle">ヒット回数が多い質問を上位表示。クリックすると即座にボット応答を試せます。</p>
            </div>
          </div>
          <div class="record-list">
            ${topFaqs
              .map(
                (f, i) => `
              <div class="record-item">
                <div class="record-top">
                  <div class="record-title-wrap">
                    <span class="badge badge-info">${esc(f.dept)}</span>
                    <h3 class="record-name">${i + 1}. ${esc(f.title)}</h3>
                  </div>
                  <span class="badge badge-success">自動解決 ${Number(f.hits) || 0}回</span>
                </div>
                <p class="record-notes">${esc(f.answer)}</p>
                <div class="record-actions">
                  <button type="button" class="btn btn-sm" data-try-faq="${esc(f.title)}">ボットで試す</button>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#sim-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      const input = root.querySelector("#sim-input")
      if (!input) return
      handleAskQuestion(input.value)
      input.value = ""
    })

    root.querySelectorAll("[data-chip]").forEach((btn) => {
      btn.addEventListener("click", () => handleAskQuestion(btn.getAttribute("data-chip") || ""))
    })

    root.querySelectorAll("[data-try-faq]").forEach((btn) => {
      btn.addEventListener("click", () => handleAskQuestion(btn.getAttribute("data-try-faq") || ""))
    })

    root.querySelectorAll("[data-escalate-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-escalate-idx"))
        const msg = state.chatMessages[idx]
        if (msg && msg.unmatchedQuery) escalateToTicket(msg.unmatchedQuery)
      })
    })

    root.querySelector("#btn-clear-chat")?.addEventListener("click", () => {
      state.chatMessages = createDefaultState().chatMessages
      persistState()
      renderSimulatorTab()
      showToast("テスト会話ログをリセットしました")
    })
  }

  function renderTicketsTab() {
    const root = document.getElementById("tab-tickets")
    if (!root) return
    const q = state.filters.ticketQuery.trim().toLowerCase()
    const dept = state.filters.ticketDept
    const st = state.filters.ticketStatus

    const filtered = state.tickets.filter((t) => {
      if (dept !== "all" && t.dept !== dept) return false
      if (st !== "all" && t.status !== st) return false
      if (q) {
        const hay =
          `${t.requester} ${t.dept} ${t.question} ${t.assignee} ${t.resolution}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    root.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ 有人エスカレーション・チケット登録</h2>
              <p class="card-subtitle">ボットで解決できなかった質問や口頭・メールで届いた社内問い合わせを記録します。</p>
            </div>
          </div>
          <form id="ticket-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="tk-requester">質問者（部署・氏名）</label>
                <input id="tk-requester" class="form-input" required placeholder="例：営業部・田中" />
              </div>
              <div class="form-group">
                <label class="form-label" for="tk-dept">担当部門</label>
                <select id="tk-dept" class="form-select">
                  ${DEPTS.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="tk-question">問い合わせ内容</label>
              <textarea id="tk-question" class="form-textarea" required placeholder="例：健康診断の再検査費用は会社補助の対象になりますか？"></textarea>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="tk-assignee">担当者</label>
                <input id="tk-assignee" class="form-input" placeholder="例：労務・山本" />
              </div>
              <div class="form-group">
                <label class="form-label" for="tk-status">ステータス</label>
                <select id="tk-status" class="form-select">
                  <option value="open">未対応</option>
                  <option value="in_progress">対応中</option>
                  <option value="resolved">解決済</option>
                  <option value="promoted">FAQ化済</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="tk-resolution">回答内容・対応メモ</label>
              <textarea id="tk-resolution" class="form-textarea" placeholder="回答済みの内容や次回FAQ化する際の要点を記入"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">チケットを登録する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🎫 有人チケット・対応ログ一覧（${filtered.length}件）</h2>
              <p class="card-subtitle">解決済みの質問は1クリックで「FAQシナリオ」へ昇格させ、次回から自動回答できます。</p>
            </div>
          </div>
          <div class="filter-bar">
            <input type="text" id="filter-tk-q" class="form-input" value="${esc(state.filters.ticketQuery)}" placeholder="質問内容・担当者で検索..." />
            <select id="filter-tk-dept" class="form-select">
              <option value="all" ${dept === "all" ? "selected" : ""}>全部門</option>
              ${DEPTS.map((d) => `<option value="${esc(d)}" ${dept === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
            </select>
            <select id="filter-tk-status" class="form-select">
              <option value="all" ${st === "all" ? "selected" : ""}>全ステータス</option>
              ${Object.entries(TICKET_STATUS_META)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${st === k ? "selected" : ""}>${esc(v.label)}</option>`,
                )
                .join("")}
            </select>
          </div>
          ${
            filtered.length === 0
              ? `<div class="empty-state"><p>条件に一致するチケットはありません。</p></div>`
              : `<div class="record-list">
                ${filtered
                  .map((t) => {
                    const meta = TICKET_STATUS_META[t.status] || TICKET_STATUS_META.open
                    return `
                      <div class="record-item ${t.status === "open" ? "alert-warning" : ""}">
                        <div class="record-top">
                          <div class="record-title-wrap">
                            <span class="badge ${meta.badgeClass}">${esc(meta.label)}</span>
                            <span class="badge badge-info">${esc(t.dept)}</span>
                            <span class="record-meta">${esc(t.date)} / ${esc(t.requester)}</span>
                          </div>
                          <span class="record-meta">担当：<strong>${esc(t.assignee || "未割当")}</strong></span>
                        </div>
                        <h3 class="record-name">${esc(t.question)}</h3>
                        ${t.resolution ? `<p class="record-notes">${esc(t.resolution)}</p>` : ""}
                        <div class="record-actions">
                          ${
                            t.status !== "resolved" && t.status !== "promoted"
                              ? `<button type="button" class="btn btn-sm btn-success" data-tk-resolve="${esc(t.id)}">解決済にする</button>`
                              : ""
                          }
                          ${
                            t.status !== "promoted"
                              ? `<button type="button" class="btn btn-sm btn-accent" data-tk-promote="${esc(t.id)}">📚 FAQへ昇格</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-sm btn-danger" data-tk-del="${esc(t.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
          }
        </div>
      </div>
    `

    root.querySelector("#ticket-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      const requester = root.querySelector("#tk-requester").value.trim()
      const deptVal = root.querySelector("#tk-dept").value
      const question = root.querySelector("#tk-question").value.trim()
      const assignee = root.querySelector("#tk-assignee").value.trim() || "未割当"
      const status = root.querySelector("#tk-status").value
      const resolution = root.querySelector("#tk-resolution").value.trim()
      if (!requester || !question) return
      state.tickets.unshift({
        id: "tk-" + Date.now(),
        date: todayIso(),
        requester,
        dept: deptVal,
        question,
        status,
        assignee,
        resolution,
        autoMatched: false,
      })
      persistState()
      renderTicketsTab()
      showToast("有人チケットを登録しました")
    })

    root.querySelector("#filter-tk-q")?.addEventListener("input", (e) => {
      state.filters.ticketQuery = e.target.value
      renderTicketsTab()
    })
    root.querySelector("#filter-tk-dept")?.addEventListener("change", (e) => {
      state.filters.ticketDept = e.target.value
      renderTicketsTab()
    })
    root.querySelector("#filter-tk-status")?.addEventListener("change", (e) => {
      state.filters.ticketStatus = e.target.value
      renderTicketsTab()
    })

    root.querySelectorAll("[data-tk-resolve]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tk-resolve")
        const target = state.tickets.find((t) => t.id === id)
        if (target) {
          target.status = "resolved"
          persistState()
          renderTicketsTab()
          showToast("チケットを解決済にしました")
        }
      })
    })

    root.querySelectorAll("[data-tk-promote]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tk-promote")
        const target = state.tickets.find((t) => t.id === id)
        if (!target) return
        state.faqs.unshift({
          id: "faq-" + Date.now(),
          dept: target.dept,
          title: target.question.slice(0, 40),
          keywords: target.question.replace(/[？?。、]/g, " ").slice(0, 30),
          answer: target.resolution || "担当者へ確認のうえ、社内マニュアルを更新してください。",
          docRef: "有人チケットよりFAQ化",
          hits: 1,
        })
        target.status = "promoted"
        persistState()
        renderTicketsTab()
        showToast("チケットをFAQシナリオへ昇格しました！")
      })
    })

    root.querySelectorAll("[data-tk-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tk-del")
        state.tickets = state.tickets.filter((t) => t.id !== id)
        persistState()
        renderTicketsTab()
        showToast("チケットを削除しました")
      })
    })
  }

  function renderScenariosTab() {
    const root = document.getElementById("tab-scenarios")
    if (!root) return

    const q = state.filters.faqQuery.trim().toLowerCase()
    const dept = state.filters.faqDept
    const filtered = state.faqs.filter((f) => {
      if (dept !== "all" && f.dept !== dept) return false
      if (q) {
        const hay = `${f.dept} ${f.title} ${f.keywords} ${f.answer}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const deptSummaryHtml = DEPTS.map((d) => {
      const items = state.faqs.filter((f) => f.dept === d)
      const hits = items.reduce((sum, x) => sum + (Number(x.hits) || 0), 0)
      return `
        <div class="dept-card">
          <div class="dept-name">${esc(d)}</div>
          <div class="dept-stat"><span>登録FAQ</span><strong>${items.length}件</strong></div>
          <div class="dept-stat"><span>累計自動解決</span><strong>${hits}回</strong></div>
        </div>
      `
    }).join("")

    root.innerHTML = `
      <div class="dept-grid">${deptSummaryHtml}</div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ FAQシナリオの追加</h2>
              <p class="card-subtitle">総務・労務・経理・情シスのよくある質問と回答を登録すると即座にボットへ反映されます。</p>
            </div>
          </div>
          <form id="faq-form">
            <div class="form-group">
              <label class="form-label" for="faq-dept">部門カテゴリ</label>
              <select id="faq-dept" class="form-select">
                ${DEPTS.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="faq-title">質問タイトル</label>
              <input id="faq-title" class="form-input" required placeholder="例：健康診断の予約方法と補助上限" />
            </div>
            <div class="form-group">
              <label class="form-label" for="faq-keywords">ヒット用キーワード（カンマ区切り）</label>
              <input id="faq-keywords" class="form-input" required placeholder="例：健康診断,人間ドック,健診,補助" />
            </div>
            <div class="form-group">
              <label class="form-label" for="faq-answer">自動回答メッセージ</label>
              <textarea id="faq-answer" class="form-textarea" required placeholder="社員へ返す正確な手順・期限・窓口を記入"></textarea>
            </div>
            <div class="form-group">
              <label class="form-label" for="faq-doc">参照規程・リンクメモ（任意）</label>
              <input id="faq-doc" class="form-input" placeholder="例：福利厚生ガイド p.12" />
            </div>
            <button type="submit" class="btn btn-primary">FAQシナリオを登録</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📚 登録済みFAQシナリオ一覧（${filtered.length}件）</h2>
              <p class="card-subtitle">コードを触らずに現場のバックオフィス担当者が文面を編集・削除できます。</p>
            </div>
          </div>
          <div class="filter-bar">
            <input type="text" id="filter-faq-q" class="form-input" value="${esc(state.filters.faqQuery)}" placeholder="キーワード・本文で検索..." />
            <select id="filter-faq-dept" class="form-select">
              <option value="all" ${dept === "all" ? "selected" : ""}>全部門</option>
              ${DEPTS.map((d) => `<option value="${esc(d)}" ${dept === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
            </select>
          </div>
          <div class="record-list">
            ${filtered
              .map(
                (f) => `
              <div class="record-item">
                <div class="record-top">
                  <div class="record-title-wrap">
                    <span class="badge badge-info">${esc(f.dept)}</span>
                    <h3 class="record-name">${esc(f.title)}</h3>
                  </div>
                  <span class="badge badge-muted">ヒット ${Number(f.hits) || 0}回</span>
                </div>
                <div class="record-meta"><span>キーワード：<strong>${esc(f.keywords)}</strong></span></div>
                <p class="record-notes">${esc(f.answer)}</p>
                ${f.docRef ? `<div class="record-meta">参照：${esc(f.docRef)}</div>` : ""}
                <div class="record-actions">
                  <button type="button" class="btn btn-sm" data-faq-edit="${esc(f.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-faq-del="${esc(f.id)}">削除</button>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#faq-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      const faq = {
        id: "faq-" + Date.now(),
        dept: root.querySelector("#faq-dept").value,
        title: root.querySelector("#faq-title").value.trim(),
        keywords: root.querySelector("#faq-keywords").value.trim(),
        answer: root.querySelector("#faq-answer").value.trim(),
        docRef: root.querySelector("#faq-doc").value.trim(),
        hits: 0,
      }
      if (!faq.title || !faq.answer) return
      state.faqs.unshift(faq)
      persistState()
      renderScenariosTab()
      showToast("新しいFAQシナリオを追加しました")
    })

    root.querySelector("#filter-faq-q")?.addEventListener("input", (e) => {
      state.filters.faqQuery = e.target.value
      renderScenariosTab()
    })
    root.querySelector("#filter-faq-dept")?.addEventListener("change", (e) => {
      state.filters.faqDept = e.target.value
      renderScenariosTab()
    })
    root.querySelectorAll("[data-faq-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-faq-del")
        state.faqs = state.faqs.filter((f) => f.id !== id)
        persistState()
        renderScenariosTab()
        showToast("FAQシナリオを削除しました")
      })
    })
    root.querySelectorAll("[data-faq-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-faq-edit")
        const target = state.faqs.find((f) => f.id === id)
        if (target) openFaqEditModal(target)
      })
    })
  }

  function openFaqEditModal(faq) {
    const modal = document.getElementById("modal-root")
    if (!modal) return
    modal.classList.remove("hidden")
    modal.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">FAQシナリオを編集</h3>
          <button type="button" class="modal-close" id="modal-close-btn">×</button>
        </div>
        <form id="edit-faq-form">
          <div class="form-group">
            <label class="form-label">部門</label>
            <select id="ef-dept" class="form-select">
              ${DEPTS.map((d) => `<option value="${esc(d)}" ${faq.dept === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">タイトル</label>
            <input id="ef-title" class="form-input" required value="${esc(faq.title)}" />
          </div>
          <div class="form-group">
            <label class="form-label">キーワード</label>
            <input id="ef-keywords" class="form-input" required value="${esc(faq.keywords)}" />
          </div>
          <div class="form-group">
            <label class="form-label">回答文</label>
            <textarea id="ef-answer" class="form-textarea" required>${esc(faq.answer)}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">参照規程</label>
            <input id="ef-doc" class="form-input" value="${esc(faq.docRef || "")}" />
          </div>
          <div class="btn-row">
            <button type="submit" class="btn btn-primary">変更を保存</button>
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          </div>
        </form>
      </div>
    `
    const close = () => modal.classList.add("hidden")
    modal.querySelector("#modal-close-btn")?.addEventListener("click", close)
    modal.querySelector("#modal-cancel-btn")?.addEventListener("click", close)
    modal.querySelector("#edit-faq-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      faq.dept = modal.querySelector("#ef-dept").value
      faq.title = modal.querySelector("#ef-title").value.trim()
      faq.keywords = modal.querySelector("#ef-keywords").value.trim()
      faq.answer = modal.querySelector("#ef-answer").value.trim()
      faq.docRef = modal.querySelector("#ef-doc").value.trim()
      persistState()
      close()
      renderScenariosTab()
      showToast("FAQシナリオを更新しました")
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
    a.remove()
    URL.revokeObjectURL(url)
  }

  function csvEscape(v) {
    const s = String(v ?? "")
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }

  function exportFaqsCsv() {
    const header = ["ID", "部門", "タイトル", "キーワード", "回答文", "参照規程", "自動解決回数"]
    const rows = state.faqs.map((f) =>
      [f.id, f.dept, f.title, f.keywords, f.answer, f.docRef, f.hits].map(csvEscape).join(","),
    )
    downloadFile(
      `chatdealer-daitai-faqs-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\r\n"),
      "text/csv;charset=utf-8",
    )
    showToast("FAQ一覧CSVを出力しました")
  }

  function exportTicketsCsv() {
    const header = [
      "ID",
      "日付",
      "質問者",
      "部門",
      "問い合わせ内容",
      "ステータス",
      "担当者",
      "回答メモ",
    ]
    const rows = state.tickets.map((t) =>
      [t.id, t.date, t.requester, t.dept, t.question, t.status, t.assignee, t.resolution]
        .map(csvEscape)
        .join(","),
    )
    downloadFile(
      `chatdealer-daitai-tickets-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\r\n"),
      "text/csv;charset=utf-8",
    )
    showToast("有人チケットCSVを出力しました")
  }

  function parseCsvLine(line) {
    const result = []
    let cur = ""
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"'
          i++
        } else if (ch === '"') {
          inQuotes = false
        } else {
          cur += ch
        }
      } else {
        if (ch === '"') inQuotes = true
        else if (ch === ",") {
          result.push(cur)
          cur = ""
        } else cur += ch
      }
    }
    result.push(cur)
    return result
  }

  function importFaqsCsv(text) {
    const lines = text
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter((l) => l.trim())
    if (lines.length < 2) {
      showToast("CSVにデータ行が見つかりません")
      return
    }
    let added = 0
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i])
      if (cols.length < 5) continue
      const title = (cols[2] || "").trim()
      const answer = (cols[4] || "").trim()
      if (!title || !answer) continue
      state.faqs.unshift({
        id: "faq-csv-" + Date.now() + "-" + i,
        dept: DEPTS.includes(cols[1]?.trim()) ? cols[1].trim() : "総務",
        title,
        keywords: (cols[3] || title).trim(),
        answer,
        docRef: (cols[5] || "CSV取込").trim(),
        hits: Number(cols[6]) || 0,
      })
      added++
    }
    persistState()
    renderDataTab()
    showToast(`CSVから${added}件のFAQを取り込みました`)
  }

  function renderDataTab() {
    const root = document.getElementById("tab-data")
    if (!root) return

    root.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📁 PCフォルダ自動保存（Chrome／Edge対応）</h2>
              <p class="card-subtitle">ブラウザ履歴消去によるデータ消失を防ぎ、選んだPCフォルダへ毎回JSONを自動保存します。</p>
            </div>
          </div>
          <div class="alert-box info">
            現在の保存先：<strong>${
              folderConnected && dirHandle
                ? `PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」`
                : "ブラウザ内（localStorage）"
            }</strong>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-data-connect">PCフォルダを選んで接続</button>
            ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning" id="btn-data-reconnect">再接続</button>` : ""}
            ${folderConnected ? `<button type="button" class="btn" id="btn-data-disconnect">連携を解除</button>` : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📊 Excel対応CSV出力・CSV取込</h2>
              <p class="card-subtitle">UTF-8 BOM付きCSVで出力するためExcelで文字化けしません。既存FAQの一括取込にも対応。</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-csv-faqs">FAQ一覧をCSV出力</button>
            <button type="button" class="btn btn-accent" id="btn-csv-tickets">有人チケットをCSV出力</button>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="input-csv-faqs">FAQ用CSVを取り込む（出力形式と同じ列構成）</label>
            <input type="file" id="input-csv-faqs" accept=".csv,text/csv" class="form-input" />
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">💾 JSONバックアップ出力・復元</h2>
              <p class="card-subtitle">全FAQ・有人チケット・集計値を丸ごと1ファイルで保存し、別PCへ移行できます。</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-json-export">JSONバックアップを保存</button>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="input-json-import">JSONバックアップから復元する</label>
            <input type="file" id="input-json-import" accept=".json,application/json" class="form-input" />
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔄 サンプル再投入・データ初期化</h2>
              <p class="card-subtitle">体験用データをやり直したい時や、自社データ入力のために空にしたい時に使います。</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-warning" id="btn-reset-sample">サンプルデータを再投入</button>
            <button type="button" class="btn btn-danger" id="btn-clear-all">全データを空にする</button>
          </div>
        </div>
      </div>
    `

    root.querySelector("#btn-data-connect")?.addEventListener("click", connectFolder)
    root.querySelector("#btn-data-reconnect")?.addEventListener("click", reconnectFolder)
    root.querySelector("#btn-data-disconnect")?.addEventListener("click", disconnectFolder)
    root.querySelector("#btn-csv-faqs")?.addEventListener("click", exportFaqsCsv)
    root.querySelector("#btn-csv-tickets")?.addEventListener("click", exportTicketsCsv)

    root.querySelector("#input-csv-faqs")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => importFaqsCsv(String(reader.result || ""))
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    root.querySelector("#btn-json-export")?.addEventListener("click", () => {
      downloadFile(
        `chatdealer-daitai-backup-${todayIso()}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを出力しました")
    })

    root.querySelector("#input-json-import")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"))
          if (!Array.isArray(parsed.faqs) || !Array.isArray(parsed.tickets)) {
            throw new Error("invalid")
          }
          state = { ...createDefaultState(), ...parsed }
          persistState()
          renderAll()
          showToast("JSONバックアップからデータを復元しました")
        } catch {
          showToast("JSON形式が正しくありません")
        }
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    root.querySelector("#btn-reset-sample")?.addEventListener("click", () => {
      if (!window.confirm("サンプルデータを再投入しますか？（現在の入力は上書きされます）")) return
      state = createDefaultState()
      state.activeTab = "data"
      persistState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    root.querySelector("#btn-clear-all")?.addEventListener("click", () => {
      if (!window.confirm("登録中のFAQとチケットをすべて空にしますか？")) return
      state.faqs = []
      state.tickets = []
      state.stats = { autoResolvedCount: 0, escalatedCount: 0 }
      state.chatMessages = createDefaultState().chatMessages
      persistState()
      renderAll()
      showToast("全データを初期化しました")
    })
  }

  function switchTab(tabId) {
    state.activeTab = tabId
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabId}`)
    })
    renderActiveTab()
  }

  function renderActiveTab() {
    if (state.activeTab === "simulator") renderSimulatorTab()
    else if (state.activeTab === "tickets") renderTicketsTab()
    else if (state.activeTab === "scenarios") renderScenariosTab()
    else if (state.activeTab === "data") renderDataTab()
  }

  function renderAll() {
    renderStorageBar()
    switchTab(state.activeTab || "simulator")
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab") || "simulator"))
  })

  renderAll()
  initFolderHandle()
})()
