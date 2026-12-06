;(() => {
  "use strict"

  const STORAGE_KEY = "chatplus_daitai_desk_v1"
  const IDB_NAME = "chatplus_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "chatplus-desk-data.json"

  const STATUS_LABELS = {
    open: "未対応",
    escalated: "有人対応中",
    bot_solved: "ボット自動解決",
    closed: "対応完了",
  }

  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))

  let state = {
    version: 1,
    faqs: [],
    staff: [],
    inquiries: [],
  }

  let editingInquiryId = null
  let editingFaqId = null
  let editingStaffId = null
  let lastBotMatch = null

  const filters = {
    keyword: "",
    category: "all",
    status: "all",
    channel: "all",
  }

  let fsDirHandle = null
  let fsPendingHandle = null
  let lastSavedAt = ""
  let toastTimer = null

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
  }

  function formatDateTime(date) {
    return `${formatDate(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  }

  function offsetDays(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return formatDate(d)
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function generateId(prefix, list) {
    const maxNum = list.reduce((max, item) => {
      const m = String(item.id || "").match(/(\d+)$/)
      return m ? Math.max(max, Number(m[1])) : max
    }, 0)
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function createSeedState() {
    return {
      version: 1,
      faqs: [
        {
          id: "FQ-001",
          title: "法人請求書払い・インボイス対応について",
          category: "請求書・インボイス",
          keywords: "請求書,インボイス,領収書,振込,適格請求書",
          answer:
            "法人様は月末締め翌月末払いの請求書払いに対応しております。適格請求書発行事業者登録番号を記載したPDF請求書を毎月第1営業日にメール送付いたします。",
        },
        {
          id: "FQ-002",
          title: "法人プランの料金見積・トライアル案内",
          category: "料金・見積",
          keywords: "料金,見積,費用,プラン,トライアル,無料",
          answer:
            "基本プランは月額19,800円〜、法人30名プランは月額49,800円です。14日間の無料トライアルと正式見積書の発行が可能ですので、ご利用予定人数をお知らせください。",
        },
        {
          id: "FQ-003",
          title: "商品の発送目安・納期確認",
          category: "配送・納期",
          keywords: "配送,納期,発送,届く,いつ,出荷",
          answer:
            "営業日14時までのご注文確定分は当日出荷、最短翌日お届けとなります。出荷完了時に追跡番号を記載したメールをお送りしております。",
        },
        {
          id: "FQ-004",
          title: "ログインできない・パスワード再設定手順",
          category: "ログイン・アカウント",
          keywords: "ログイン,パスワード,入れない,ロック,認証,アカウント",
          answer:
            "ログイン画面の「パスワードをお忘れの方」より再設定メールを送信してください。5回連続で入力を誤ると15分間ロックされますので、解除後に再度お試しください。",
        },
        {
          id: "FQ-005",
          title: "解約・プラン変更の締切日",
          category: "解約・プラン変更",
          keywords: "解約,退会,プラン変更,停止,キャンセル",
          answer:
            "プラン変更およびご解約は、毎月20日までに管理画面の「契約設定」よりお手続きいただくと当月末で反映されます。最低利用期間の縛りはございません。",
        },
      ],
      staff: [
        {
          id: "ST-001",
          name: "川村 亮",
          dept: "カスタマーサポート",
          note: "平日9:00〜18:00・アカウント／操作系担当",
        },
        {
          id: "ST-002",
          name: "長谷川 恵",
          dept: "インサイドセールス",
          note: "法人見積・デモ予約・導入相談担当",
        },
        {
          id: "ST-003",
          name: "藤本 健司",
          dept: "経理・契約管理",
          note: "請求書・インボイス・解約手続き担当",
        },
      ],
      inquiries: [
        {
          id: "INQ-001",
          date: offsetDays(0),
          customer: "松本 裕太",
          company: "株式会社名駅テックソリューションズ",
          channel: "Webチャット",
          category: "料金・見積",
          staffId: "ST-002",
          priority: "高",
          status: "escalated",
          question:
            "法人30名プランの導入を検討中です。正式な見積書とセキュリティチェックシートを本日中にいただけますか？",
          reply:
            "ボットで月額49,800円の概算案内済。営業担当の長谷川へエスカレーション済、本日16時までにPDF送付予定。",
        },
        {
          id: "INQ-002",
          date: offsetDays(0),
          customer: "井上 真由美",
          company: "株式会社セントラルEC",
          channel: "Webチャット",
          category: "配送・納期",
          staffId: "ST-001",
          priority: "低",
          status: "bot_solved",
          question: "本日午前中に発注した場合、最短でいつ出荷されますか？",
          reply:
            "FAQシナリオ（FQ-003）にて「14時までの確定で当日出荷・追跡番号メール送付」を自動回答し解決済。",
        },
        {
          id: "INQ-003",
          date: offsetDays(0),
          customer: "岡田 隆",
          company: "中部メディカルサポート株式会社",
          channel: "LINE公式",
          category: "ログイン・アカウント",
          staffId: "ST-001",
          priority: "高",
          status: "open",
          question:
            "管理者アカウントの2段階認証アプリを機種変更で消してしまいログインできません。リセット手順を教えてください。",
          reply: "未返信。本人確認のうえ管理者MFAリセット手順を案内する必要あり。",
        },
        {
          id: "INQ-004",
          date: offsetDays(-1),
          customer: "森田 彩",
          company: "株式会社サクラ不動産",
          channel: "Webチャット",
          category: "資料請求・デモ予約",
          staffId: "ST-002",
          priority: "中",
          status: "closed",
          question: "不動産業界でのWeb接客導入事例とオンラインデモの日程調整をお願いしたいです。",
          reply: "導入事例PDFを送付し、来週火曜14:00のZoomデモ予約を確定済。",
        },
        {
          id: "INQ-005",
          date: offsetDays(-1),
          customer: "橋本 誠一",
          company: "東海パーツ製造株式会社",
          channel: "Webチャット",
          category: "請求書・インボイス",
          staffId: "ST-003",
          priority: "低",
          status: "bot_solved",
          question: "適格請求書（インボイス）に対応した請求書払いは可能ですか？",
          reply:
            "FAQシナリオ（FQ-001）にて「月末締め翌月末払い・登録番号付きPDF送付」を自動回答し解決済。",
        },
        {
          id: "INQ-006",
          date: offsetDays(-2),
          customer: "石川 優子",
          company: "合同会社ハルカデザイン",
          channel: "メール",
          category: "解約・プラン変更",
          staffId: "ST-003",
          priority: "中",
          status: "escalated",
          question:
            "来月からスタンダードプランからライトプランへダウングレードしたいのですが、過去チャット履歴は残りますか？",
          reply:
            "ボットで締切日（毎月20日）を案内済。履歴保持期間（直近90日）の詳細を経理・契約担当より返信準備中。",
        },
      ],
    }
  }

  function normalizeState(raw) {
    const seed = createSeedState()
    const faqs =
      Array.isArray(raw?.faqs) && raw.faqs.length > 0
        ? raw.faqs
            .filter((f) => f && typeof f.title === "string" && f.title.trim())
            .map((f, idx) => ({
              id:
                typeof f.id === "string" && f.id.trim()
                  ? f.id.trim()
                  : `FQ-${String(idx + 1).padStart(3, "0")}`,
              title: f.title.trim(),
              category: typeof f.category === "string" ? f.category.trim() : "料金・見積",
              keywords: typeof f.keywords === "string" ? f.keywords.trim() : "",
              answer: typeof f.answer === "string" ? f.answer.trim() : "",
            }))
        : seed.faqs

    const staff =
      Array.isArray(raw?.staff) && raw.staff.length > 0
        ? raw.staff
            .filter((s) => s && typeof s.name === "string" && s.name.trim())
            .map((s, idx) => ({
              id:
                typeof s.id === "string" && s.id.trim()
                  ? s.id.trim()
                  : `ST-${String(idx + 1).padStart(3, "0")}`,
              name: s.name.trim(),
              dept: typeof s.dept === "string" ? s.dept.trim() : "",
              note: typeof s.note === "string" ? s.note.trim() : "",
            }))
        : seed.staff

    const inquiries = Array.isArray(raw?.inquiries)
      ? raw.inquiries
          .filter((q) => q && typeof q.customer === "string" && q.customer.trim())
          .map((q, idx) => ({
            id:
              typeof q.id === "string" && q.id.trim()
                ? q.id.trim()
                : `INQ-${String(idx + 1).padStart(3, "0")}`,
            date: typeof q.date === "string" && q.date ? q.date : offsetDays(0),
            customer: q.customer.trim(),
            company: typeof q.company === "string" ? q.company.trim() : "",
            channel: typeof q.channel === "string" ? q.channel.trim() : "Webチャット",
            category: typeof q.category === "string" ? q.category.trim() : "料金・見積",
            staffId: typeof q.staffId === "string" ? q.staffId.trim() : staff[0].id,
            priority: typeof q.priority === "string" ? q.priority : "中",
            status: VALID_STATUSES.has(q.status) ? q.status : "open",
            question: typeof q.question === "string" ? q.question.trim() : "",
            reply: typeof q.reply === "string" ? q.reply.trim() : "",
          }))
      : []

    return { version: 1, faqs, staff, inquiries }
  }

  // --- IndexedDB for File System Access API ---
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function idbSetHandle(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  }

  async function idbGetHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly")
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => {
        db.close()
        resolve(req.result || null)
      }
      req.onerror = () => {
        db.close()
        reject(req.error)
      }
    })
  }

  async function idbClearHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  }

  function isFsSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function writeStateToFolder(handle) {
    const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function readStateFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: false })
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  function saveLocalOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatDateTime(new Date())
    } catch {
      // Ignore quota errors
    }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        state = createSeedState()
        saveLocalOnly()
        return
      }
      state = normalizeState(JSON.parse(raw))
    } catch {
      state = createSeedState()
      saveLocalOnly()
    }
  }

  async function saveState() {
    saveLocalOnly()
    if (fsDirHandle) {
      try {
        await writeStateToFolder(fsDirHandle)
        lastSavedAt = formatDateTime(new Date())
      } catch {
        fsPendingHandle = fsDirHandle
        fsDirHandle = null
        showToast(
          "フォルダへの自動保存に失敗しました。再接続してください（localStorageには保存済み）",
        )
      }
    }
    renderStorageStatus()
  }

  async function restoreSavedFolderHandle() {
    if (!isFsSupported()) {
      renderStorageStatus()
      return
    }
    try {
      const handle = await idbGetHandle()
      if (!handle) {
        renderStorageStatus()
        return
      }
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsDirHandle = handle
        fsPendingHandle = null
        const folderState = await readStateFromFolder(handle)
        if (folderState) {
          state = folderState
          saveLocalOnly()
          renderAll()
        }
      } else {
        fsPendingHandle = handle
        fsDirHandle = null
      }
    } catch {
      fsDirHandle = null
      fsPendingHandle = null
    }
    renderStorageStatus()
  }

  async function connectFolder() {
    if (!isFsSupported()) {
      showToast("お使いのブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で動作します）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const existing = await readStateFromFolder(handle)
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダ「${handle.name}」に既存データ（${DATA_FILENAME}）が見つかりました。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データで上書き保存する`,
        )
        if (shouldLoad) {
          state = existing
          resetAllEditStates()
        }
      }
      fsDirHandle = handle
      fsPendingHandle = null
      await idbSetHandle(handle)
      await saveState()
      renderAll()
      showToast(`フォルダ「${handle.name}」への自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!fsPendingHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsPendingHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsDirHandle = fsPendingHandle
        fsPendingHandle = null
        const folderState = await readStateFromFolder(fsDirHandle)
        if (folderState) {
          const shouldLoad = window.confirm(
            `フォルダ「${fsDirHandle.name}」のデータ（${DATA_FILENAME}）を読み込みますか？\n\nOK：フォルダのデータを読み込む\nキャンセル：現在の画面データで上書き保存する`,
          )
          if (shouldLoad) {
            state = folderState
            resetAllEditStates()
          }
        }
        await saveState()
        renderAll()
        showToast(`フォルダ「${fsDirHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました")
    }
  }

  async function disconnectFolder() {
    if (!window.confirm("PCフォルダ自動保存の連携を解除しますか？（ブラウザ内保存は継続されます）"))
      return
    fsDirHandle = null
    fsPendingHandle = null
    try {
      await idbClearHandle()
    } catch {
      // ignore
    }
    renderStorageStatus()
    showToast("PCフォルダ連携を解除しました")
  }

  function renderStorageStatus() {
    const bar = document.getElementById("storage-bar")
    const barText = document.getElementById("storage-status-text")
    const btnBarConnect = document.getElementById("btn-bar-connect")
    const btnBarReconnect = document.getElementById("btn-bar-reconnect")

    const dataText = document.getElementById("data-fs-status")
    const btnFsConnect = document.getElementById("btn-fs-connect")
    const btnFsReconnect = document.getElementById("btn-fs-reconnect")
    const btnFsDisconnect = document.getElementById("btn-fs-disconnect")

    bar.classList.remove("is-connected", "is-reconnect")
    const savedSuffix = lastSavedAt ? `（最終保存: ${lastSavedAt}）` : ""

    if (fsDirHandle) {
      const msg = `保存先: PCフォルダ「${fsDirHandle.name}/${DATA_FILENAME}」へ自動保存中${savedSuffix}`
      bar.classList.add("is-connected")
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを変更"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else if (fsPendingHandle) {
      const msg = `前回のフォルダ「${fsPendingHandle.name}」が未再接続です（現在はブラウザ内保存中）${savedSuffix}`
      bar.classList.add("is-reconnect")
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnFsConnect.textContent = "別のフォルダを選択"
      btnFsReconnect.classList.remove("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else {
      const msg = isFsSupported()
        ? `保存先: ブラウザ内保存（localStorage）${savedSuffix}`
        : `保存先: ブラウザ内保存（localStorage／フォルダ自動保存非対応ブラウザ）${savedSuffix}`
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.toggle("hidden", !isFsSupported())
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを選択"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600)
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function getStaffById(id) {
    return state.staff.find((s) => s.id === id) || null
  }

  function getFaqById(id) {
    return state.faqs.find((f) => f.id === id) || null
  }

  function runBotTest(rawQuery) {
    const query = String(rawQuery || "").trim()
    const box = document.getElementById("bot-result-box")
    if (!query) {
      showToast("テストする質問文またはキーワードを入力してください")
      return
    }
    const lower = query.toLowerCase()
    let best = null
    let bestScore = 0

    state.faqs.forEach((f) => {
      let score = 0
      const kws = String(f.keywords || "")
        .split(/[,、\s]+/)
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean)
      kws.forEach((k) => {
        if (lower.includes(k)) score += 3
      })
      if (f.title.toLowerCase().includes(lower) || lower.includes(f.category.toLowerCase())) {
        score += 2
      }
      if (score > bestScore) {
        bestScore = score
        best = f
      }
    })

    if (best && bestScore > 0) {
      lastBotMatch = {
        query,
        title: `自動応答ヒット：${best.title}（${best.id}）`,
        category: best.category,
        reply: best.answer,
        solved: true,
      }
    } else {
      lastBotMatch = {
        query,
        title: "該当FAQなし（有人オペレーターへエスカレーション推奨）",
        category: "料金・見積",
        reply:
          "お問い合わせありがとうございます。担当オペレーターへ引き継ぎいたしますので、お名前とご連絡先をお知らせください。",
        solved: false,
      }
    }

    document.getElementById("bot-result-title").textContent = lastBotMatch.title
    document.getElementById("bot-result-cat").textContent = lastBotMatch.category
    document.getElementById("bot-result-reply").textContent = lastBotMatch.reply
    box.classList.remove("hidden")
  }

  function renderSelectOptions() {
    const categories = [
      ...new Set([
        "料金・見積",
        "配送・納期",
        "ログイン・アカウント",
        "請求書・インボイス",
        "資料請求・デモ予約",
        "解約・プラン変更",
        ...state.faqs.map((f) => f.category),
        ...state.inquiries.map((q) => q.category),
      ]),
    ]

    const filterCat = document.getElementById("filter-category")
    filterCat.innerHTML =
      '<option value="all">すべてのカテゴリ</option>' +
      categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")
    filterCat.value =
      filters.category !== "all" && categories.includes(filters.category) ? filters.category : "all"

    const fStaff = document.getElementById("f-staff")
    const prevStaff = fStaff.value
    fStaff.innerHTML = state.staff
      .map(
        (s) => `<option value="${esc(s.id)}">${esc(s.name)}（${esc(s.dept || "担当")}）</option>`,
      )
      .join("")
    if (prevStaff && getStaffById(prevStaff)) fStaff.value = prevStaff
  }

  function renderBotQuickChips() {
    const container = document.getElementById("bot-quick-chips")
    const examples = [
      "インボイス対応の請求書は発行できますか？",
      "法人プランの料金と見積について",
      "今日発注するといつ届きますか？",
      "ログインできない時の対処法",
      "解約の締切日はいつですか？",
    ]
    container.innerHTML = examples
      .map(
        (ex) => `
      <button type="button" class="chip-btn" data-bot-sample="${esc(ex)}">試す：${esc(ex)}</button>
    `,
      )
      .join("")
  }

  function renderChannelChips() {
    const channels = ["all", "Webチャット", "LINE公式", "メール", "電話"]
    const container = document.getElementById("channel-chips")
    container.innerHTML = channels
      .map(
        (ch) => `
      <button type="button" class="chip-btn ${filters.channel === ch ? "active" : ""}" data-chip-channel="${esc(ch)}">
        ${ch === "all" ? "すべてのチャネル" : esc(ch)}
      </button>
    `,
      )
      .join("")
  }

  function renderKpis() {
    const total = state.inquiries.length
    const open = state.inquiries.filter(
      (q) => q.status === "open" || q.status === "escalated",
    ).length
    const bot = state.inquiries.filter((q) => q.status === "bot_solved").length
    const closed = state.inquiries.filter((q) => q.status === "closed").length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-open").textContent = `${open}件`
    document.getElementById("kpi-bot").textContent = `${bot}件`
    document.getElementById("kpi-closed").textContent = `${closed}件`
  }

  function getFilteredInquiries() {
    const kw = filters.keyword.trim().toLowerCase()
    return state.inquiries.filter((q) => {
      if (filters.category !== "all" && q.category !== filters.category) return false
      if (filters.status !== "all" && q.status !== filters.status) return false
      if (filters.channel !== "all" && q.channel !== filters.channel) return false
      if (kw) {
        const staff = getStaffById(q.staffId)
        const hay = [
          q.id,
          q.customer,
          q.company,
          q.channel,
          q.category,
          q.question,
          q.reply,
          staff?.name,
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function renderInquiryList() {
    const list = getFilteredInquiries()
    document.getElementById("list-count-text").textContent =
      `${list.length}件を表示中（全${state.inquiries.length}件）`

    const container = document.getElementById("inquiry-list")
    if (list.length === 0) {
      container.innerHTML =
        '<div class="empty-state">条件に一致する問い合わせがありません。検索条件を緩めるか新規起票してください。</div>'
      return
    }

    container.innerHTML = list
      .map((q) => {
        const staff = getStaffById(q.staffId)
        const statusLabel = STATUS_LABELS[q.status] || q.status
        const priorityBadge =
          q.priority === "高"
            ? '<span class="badge badge-danger">優先度：高</span>'
            : `<span class="badge badge-neutral">優先度：${esc(q.priority || "中")}</span>`

        return `
        <article class="record-card">
          <div class="record-top">
            <div>
              <h3 class="record-title">${esc(q.customer)} ${q.company ? `<span style="font-weight:500;font-size:0.86rem;color:var(--text-muted)">（${esc(q.company)}）</span>` : ""}</h3>
              <p class="record-sub">${esc(q.id)} ／ 受付日：${esc(q.date)} ／ チャネル：${esc(q.channel)}</p>
            </div>
            <div class="badge-row">
              <span class="badge badge-status-${esc(q.status)}">${esc(statusLabel)}</span>
              <span class="badge badge-accent">${esc(q.category)}</span>
              ${priorityBadge}
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">担当スタッフ</span>
              <span class="meta-value">${esc(staff ? `${staff.name}（${staff.dept}）` : "未割当")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">カテゴリ</span>
              <span class="meta-value">${esc(q.category)}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">受付チャネル</span>
              <span class="meta-value">${esc(q.channel)}</span>
            </div>
          </div>

          <div class="record-memo"><strong>質問：</strong>${esc(q.question)}</div>
          ${q.reply ? `<div class="record-reply"><strong>回答・対応ログ：</strong>${esc(q.reply)}</div>` : ""}

          <div class="record-footer">
            <div class="btn-row">
              ${
                q.status !== "bot_solved" && q.status !== "closed"
                  ? `<button type="button" class="btn btn-primary btn-sm" data-action="bot-solve" data-id="${esc(q.id)}">ボット解決にする</button>`
                  : ""
              }
              ${
                q.status !== "closed"
                  ? `<button type="button" class="btn btn-success btn-sm" data-action="close" data-id="${esc(q.id)}">対応完了にする</button>`
                  : ""
              }
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${esc(q.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${esc(q.id)}">削除</button>
            </div>
          </div>
        </article>
      `
      })
      .join("")
  }

  function renderMasterLists() {
    const faqList = document.getElementById("faq-master-list")
    faqList.innerHTML = state.faqs
      .map(
        (f) => `
      <div class="master-item">
        <div class="master-info">
          <span class="master-name">${esc(f.title)} <span class="badge badge-accent">${esc(f.category)}</span></span>
          <span class="master-desc">キーワード：${esc(f.keywords || "未設定")}</span>
          <span class="master-desc">${esc(f.answer)}</span>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-faq-edit="${esc(f.id)}">編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-faq-del="${esc(f.id)}">削除</button>
        </div>
      </div>
    `,
      )
      .join("")

    const staffList = document.getElementById("staff-master-list")
    staffList.innerHTML = state.staff
      .map(
        (s) => `
      <div class="master-item">
        <div class="master-info">
          <span class="master-name">${esc(s.name)}（${esc(s.dept || "担当")}）</span>
          <span class="master-desc">${esc(s.note || "メモなし")}</span>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-staff-edit="${esc(s.id)}">編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-staff-del="${esc(s.id)}">削除</button>
        </div>
      </div>
    `,
      )
      .join("")
  }

  function renderAll() {
    renderSelectOptions()
    renderBotQuickChips()
    renderChannelChips()
    renderKpis()
    renderInquiryList()
    renderMasterLists()
    renderStorageStatus()
  }

  function resetInquiryForm() {
    editingInquiryId = null
    document.getElementById("inquiry-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = offsetDays(0)
    document.getElementById("f-priority").value = "中"
    document.getElementById("form-heading").textContent = "問い合わせの新規起票・対応記録"
    document.getElementById("btn-form-submit").textContent = "問い合わせを保存"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function startEditInquiry(id) {
    const item = state.inquiries.find((q) => q.id === id)
    if (!item) return
    editingInquiryId = item.id
    document.getElementById("f-id").value = item.id
    document.getElementById("f-customer").value = item.customer
    document.getElementById("f-company").value = item.company || ""
    document.getElementById("f-date").value = item.date || offsetDays(0)
    document.getElementById("f-channel").value = item.channel
    document.getElementById("f-category").value = item.category
    document.getElementById("f-staff").value = item.staffId
    document.getElementById("f-priority").value = item.priority || "中"
    document.getElementById("f-status").value = item.status
    document.getElementById("f-question").value = item.question || ""
    document.getElementById("f-reply").value = item.reply || ""
    document.getElementById("form-heading").textContent = "問い合わせ記録を編集"
    document.getElementById("btn-form-submit").textContent = "変更を保存"
    document.getElementById("form-edit-banner-text").textContent =
      `編集中：${item.customer}様（${item.id}）`
    document.getElementById("form-edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  function resetFaqForm() {
    editingFaqId = null
    document.getElementById("faq-form").reset()
    document.getElementById("mf-id").value = ""
    document.getElementById("btn-mf-submit").textContent = "FAQシナリオを追加"
    document.getElementById("btn-mf-cancel").classList.add("hidden")
  }

  function resetStaffForm() {
    editingStaffId = null
    document.getElementById("staff-form").reset()
    document.getElementById("ms-id").value = ""
    document.getElementById("btn-ms-submit").textContent = "担当者を追加"
    document.getElementById("btn-ms-cancel").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetInquiryForm()
    resetFaqForm()
    resetStaffForm()
  }

  function exportCsv() {
    const header = [
      "ID",
      "受付日",
      "お客様氏名",
      "企業・店舗名",
      "チャネル",
      "カテゴリ",
      "担当スタッフ",
      "優先度",
      "ステータス",
      "問い合わせ内容",
      "回答・対応ログ",
    ]
    const rows = state.inquiries.map((q) => {
      const s = getStaffById(q.staffId)
      return [
        q.id,
        q.date,
        q.customer,
        q.company,
        q.channel,
        q.category,
        s?.name || "",
        q.priority,
        STATUS_LABELS[q.status] || q.status,
        q.question,
        q.reply,
      ]
    })
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `chatplus-desk-${formatDate(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `chatplus-desk-backup-${formatDate(new Date())}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを保存しました")
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetInquiryForm()
      switchTab("form")
    })
    document.getElementById("btn-list-new").addEventListener("click", () => {
      resetInquiryForm()
      switchTab("form")
    })
    document.getElementById("btn-bar-data").addEventListener("click", () => switchTab("data"))
    document.getElementById("btn-bar-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-bar-reconnect").addEventListener("click", reconnectFolder)
    document.getElementById("btn-fs-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-fs-reconnect").addEventListener("click", reconnectFolder)
    document.getElementById("btn-fs-disconnect").addEventListener("click", disconnectFolder)

    document.getElementById("btn-bot-test").addEventListener("click", () => {
      runBotTest(document.getElementById("bot-query-input").value)
    })
    document.getElementById("bot-query-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault()
        runBotTest(e.target.value)
      }
    })
    document.getElementById("bot-quick-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-bot-sample]")
      if (!btn) return
      const q = btn.dataset.botSample
      document.getElementById("bot-query-input").value = q
      runBotTest(q)
    })
    document.getElementById("btn-bot-copy").addEventListener("click", async () => {
      if (!lastBotMatch) return
      try {
        await navigator.clipboard.writeText(lastBotMatch.reply)
        showToast("ボット回答文をクリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました（ブラウザ権限をご確認ください）")
      }
    })
    document.getElementById("btn-bot-to-ticket").addEventListener("click", () => {
      if (!lastBotMatch) return
      resetInquiryForm()
      document.getElementById("f-channel").value = "Webチャット"
      document.getElementById("f-category").value = lastBotMatch.category
      document.getElementById("f-status").value = lastBotMatch.solved ? "bot_solved" : "escalated"
      document.getElementById("f-question").value = lastBotMatch.query
      document.getElementById("f-reply").value = lastBotMatch.reply
      switchTab("form")
      showToast("ボット応答内容を起票フォームへ反映しました")
    })

    document.getElementById("filter-keyword").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderInquiryList()
    })
    document.getElementById("filter-category").addEventListener("change", (e) => {
      filters.category = e.target.value
      renderInquiryList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderInquiryList()
    })
    document.getElementById("channel-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-channel]")
      if (!btn) return
      filters.channel = btn.dataset.chipChannel
      renderChannelChips()
      renderInquiryList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.keyword = ""
      filters.category = "all"
      filters.status = "all"
      filters.channel = "all"
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-category").value = "all"
      document.getElementById("filter-status").value = "all"
      renderChannelChips()
      renderInquiryList()
    })

    document.getElementById("inquiry-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const target = state.inquiries.find((q) => q.id === id)
      if (!target) return

      if (action === "bot-solve") {
        target.status = "bot_solved"
        await saveState()
        renderKpis()
        renderInquiryList()
        showToast(`${target.customer}様の案件を「ボット自動解決」へ更新しました`)
      } else if (action === "close") {
        target.status = "closed"
        await saveState()
        renderKpis()
        renderInquiryList()
        showToast(`${target.customer}様の案件を「対応完了」へ更新しました`)
      } else if (action === "edit") {
        startEditInquiry(id)
      } else if (action === "delete") {
        if (!window.confirm(`${target.customer}様の問い合わせ（${target.id}）を削除しますか？`))
          return
        state.inquiries = state.inquiries.filter((q) => q.id !== id)
        await saveState()
        renderKpis()
        renderInquiryList()
        showToast("問い合わせを削除しました")
      }
    })

    document.getElementById("btn-cancel-edit").addEventListener("click", resetInquiryForm)
    document.getElementById("btn-form-clear").addEventListener("click", resetInquiryForm)

    document.getElementById("inquiry-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const customer = document.getElementById("f-customer").value.trim()
      const date = document.getElementById("f-date").value
      const question = document.getElementById("f-question").value.trim()
      if (!customer || !date || !question) {
        showToast("必須項目（お客様氏名・受付日・問い合わせ内容）を入力してください")
        return
      }

      const record = {
        id: editingInquiryId || generateId("INQ", state.inquiries),
        date,
        customer,
        company: document.getElementById("f-company").value.trim(),
        channel: document.getElementById("f-channel").value,
        category: document.getElementById("f-category").value,
        staffId: document.getElementById("f-staff").value,
        priority: document.getElementById("f-priority").value,
        status: document.getElementById("f-status").value,
        question,
        reply: document.getElementById("f-reply").value.trim(),
      }

      if (editingInquiryId) {
        state.inquiries = state.inquiries.map((q) => (q.id === editingInquiryId ? record : q))
        showToast("問い合わせ記録を更新しました")
      } else {
        state.inquiries.unshift(record)
        showToast("問い合わせを起票しました")
      }

      await saveState()
      resetInquiryForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("faq-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const title = document.getElementById("mf-title").value.trim()
      const answer = document.getElementById("mf-answer").value.trim()
      if (!title || !answer) {
        showToast("FAQ質問タイトルとボット自動回答文を入力してください")
        return
      }
      const item = {
        id: editingFaqId || generateId("FQ", state.faqs),
        title,
        category: document.getElementById("mf-category").value,
        keywords: document.getElementById("mf-keywords").value.trim(),
        answer,
      }
      if (editingFaqId) {
        state.faqs = state.faqs.map((f) => (f.id === editingFaqId ? item : f))
        showToast("FAQシナリオを更新しました")
      } else {
        state.faqs.push(item)
        showToast("FAQシナリオを追加しました")
      }
      await saveState()
      resetFaqForm()
      renderAll()
    })

    document.getElementById("btn-mf-cancel").addEventListener("click", resetFaqForm)

    document.getElementById("faq-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-faq-edit]")
      const delBtn = e.target.closest("[data-faq-del]")
      if (editBtn) {
        const f = getFaqById(editBtn.dataset.faqEdit)
        if (!f) return
        editingFaqId = f.id
        document.getElementById("mf-id").value = f.id
        document.getElementById("mf-title").value = f.title
        document.getElementById("mf-category").value = f.category
        document.getElementById("mf-keywords").value = f.keywords || ""
        document.getElementById("mf-answer").value = f.answer || ""
        document.getElementById("btn-mf-submit").textContent = "FAQシナリオを更新"
        document.getElementById("btn-mf-cancel").classList.remove("hidden")
      } else if (delBtn) {
        if (state.faqs.length <= 1) {
          showToast("FAQシナリオは最低1件残してください")
          return
        }
        if (!window.confirm("このFAQシナリオを削除しますか？")) return
        state.faqs = state.faqs.filter((f) => f.id !== delBtn.dataset.faqDel)
        await saveState()
        resetFaqForm()
        renderAll()
        showToast("FAQシナリオを削除しました")
      }
    })

    document.getElementById("staff-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("ms-name").value.trim()
      if (!name) {
        showToast("担当者名を入力してください")
        return
      }
      const item = {
        id: editingStaffId || generateId("ST", state.staff),
        name,
        dept: document.getElementById("ms-dept").value.trim(),
        note: document.getElementById("ms-note").value.trim(),
      }
      if (editingStaffId) {
        state.staff = state.staff.map((s) => (s.id === editingStaffId ? item : s))
        showToast("担当者を更新しました")
      } else {
        state.staff.push(item)
        showToast("担当者を追加しました")
      }
      await saveState()
      resetStaffForm()
      renderAll()
    })

    document.getElementById("btn-ms-cancel").addEventListener("click", resetStaffForm)

    document.getElementById("staff-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-staff-edit]")
      const delBtn = e.target.closest("[data-staff-del]")
      if (editBtn) {
        const s = getStaffById(editBtn.dataset.staffEdit)
        if (!s) return
        editingStaffId = s.id
        document.getElementById("ms-id").value = s.id
        document.getElementById("ms-name").value = s.name
        document.getElementById("ms-dept").value = s.dept || ""
        document.getElementById("ms-note").value = s.note || ""
        document.getElementById("btn-ms-submit").textContent = "担当者を更新"
        document.getElementById("btn-ms-cancel").classList.remove("hidden")
      } else if (delBtn) {
        if (state.staff.length <= 1) {
          showToast("担当者は最低1名残してください")
          return
        }
        if (!window.confirm("この担当者を削除しますか？")) return
        state.staff = state.staff.filter((s) => s.id !== delBtn.dataset.staffDel)
        await saveState()
        resetStaffForm()
        renderAll()
        showToast("担当者を削除しました")
      }
    })

    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJson)

    document.getElementById("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || ""))
          if (!Array.isArray(parsed.inquiries)) throw new Error("Invalid")
          state = normalizeState(parsed)
          resetAllEditStates()
          await saveState()
          renderAll()
          showToast("JSONファイルからデータを復元しました")
        } catch {
          showToast("JSONファイルの形式が正しくありません")
        } finally {
          e.target.value = ""
        }
      }
      reader.readAsText(file)
    })

    document.getElementById("btn-reseed-sample").addEventListener("click", async () => {
      if (!window.confirm("現在のデータを初期サンプルデータ（6件）へ戻しますか？")) return
      state = createSeedState()
      resetAllEditStates()
      await saveState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", async () => {
      if (
        !window.confirm(
          "すべての問い合わせ台帳データを0件に初期化しますか？（FAQシナリオ・担当者設定は残ります）",
        )
      )
        return
      state.inquiries = []
      resetInquiryForm()
      await saveState()
      renderAll()
      showToast("問い合わせ台帳データを0件に初期化しました")
    })
  }

  function init() {
    loadLocalState()
    bindEvents()
    resetInquiryForm()
    renderAll()
    restoreSavedFolderHandle()
  }

  init()
})()
