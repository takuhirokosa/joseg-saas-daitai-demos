;(() => {
  "use strict"

  const STORAGE_KEY = "tayori_daitai_state_v1"
  const DATA_FILENAME = "tayori-daitai-data.json"
  const IDB_NAME = "tayori-daitai-fs-db"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"

  const VALID_INQUIRY_STATUSES = ["未対応", "対応中", "完了"]
  const VALID_FAQ_STATUSES = ["公開", "非公開"]
  const VALID_MASTER_TYPES = ["カテゴリ", "担当者"]

  let state = null
  let activeTab = "list"
  let filters = {
    keyword: "",
    category: "",
    status: "",
    assignee: "",
  }
  let editingInquiryId = null
  let editingFaqId = null
  let editingEntityId = null

  let dirHandle = null
  let folderConnected = false
  let toastTimer = null

  function formatDateTime(date = new Date()) {
    const pad = (n) => String(n).padStart(2, "0")
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
      date.getHours(),
    )}:${pad(date.getMinutes())}`
  }

  function formatDateStamp(date = new Date()) {
    const pad = (n) => String(n).padStart(2, "0")
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
  }

  function createSampleData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      masters: [
        { id: "MST-001", name: "アカウント・ログイン", type: "カテゴリ" },
        { id: "MST-002", name: "料金・請求", type: "カテゴリ" },
        { id: "MST-003", name: "機能・使い方", type: "カテゴリ" },
        { id: "MST-004", name: "不具合・障害", type: "カテゴリ" },
        { id: "MST-005", name: "佐藤 美咲", type: "担当者" },
        { id: "MST-006", name: "鈴木 健太", type: "担当者" },
        { id: "MST-007", name: "高橋 陽子", type: "担当者" },
        { id: "MST-008", name: "中村 誠", type: "担当者" },
      ],
      faqs: [
        {
          id: "FAQ-001",
          question: "領収書や適格請求書（インボイス）はどこから発行できますか？",
          answer:
            "管理画面の「お支払い・請求履歴」からPDF形式でいつでもダウンロード可能です。宛名変更が必要な場合は、初回発行前に請求先情報を更新してください。",
          category: "料金・請求",
          status: "公開",
          updatedAt: "2026-11-25 10:00",
        },
        {
          id: "FAQ-002",
          question: "パスワードを忘れた場合・ログインできない場合の対処法は？",
          answer:
            "ログイン画面の「パスワードをお忘れの方」より登録メールアドレスを入力し、再設定リンクから新しいパスワードを設定してください。メールが届かない場合は迷惑メールフォルダもご確認ください。",
          category: "アカウント・ログイン",
          status: "公開",
          updatedAt: "2026-11-26 14:20",
        },
        {
          id: "FAQ-003",
          question: "月の途中でプラン変更・解約をした場合、料金は日割りになりますか？",
          answer:
            "上位プランへの変更は即時反映され差額精算となります。解約および下位プランへの変更は次回更新日からの適用となり、当月分の日割り返金は行っておりません。",
          category: "料金・請求",
          status: "公開",
          updatedAt: "2026-11-27 11:30",
        },
        {
          id: "FAQ-004",
          question: "問い合わせデータをCSVで一括エクスポートできますか？",
          answer:
            "はい。「データ保存・バックアップ」タブからExcel対応のUTF-8（BOM付き）CSVファイルをワンクリックで出力できます。",
          category: "機能・使い方",
          status: "公開",
          updatedAt: "2026-11-28 16:45",
        },
        {
          id: "FAQ-005",
          question: "【社内下書き】夜間メンテナンス時のエラー表示について",
          answer:
            "毎月第3日曜日の午前2時〜4時は定期メンテナンスのため一時的に接続できない場合があります。（公開前に日程を確定予定）",
          category: "不具合・障害",
          status: "非公開",
          updatedAt: "2026-11-29 09:10",
        },
      ],
      inquiries: [
        {
          id: "INQ-001",
          subject: "インボイス対応の領収書宛名を法人名へ変更したい",
          customerName: "山田 太郎（株式会社青葉商事）",
          email: "t.yamada@aoba-shoji.example.jp",
          category: "料金・請求",
          status: "未対応",
          assignee: "佐藤 美咲",
          content:
            "11月分のクレジットカード決済分について、個人名義のまま領収書が発行されてしまいました。法人名「株式会社青葉商事」で再発行いただくことは可能でしょうか。",
          replyMemo: "",
          createdAt: "2026-12-01 09:40",
          updatedAt: "2026-12-01 09:40",
        },
        {
          id: "INQ-002",
          subject: "二段階認証の認証コードメールが届かない",
          customerName: "伊藤 恵美（合同会社ネクスト）",
          email: "emi.ito@next-llc.example.jp",
          category: "アカウント・ログイン",
          status: "未対応",
          assignee: "鈴木 健太",
          content:
            "今朝からログインしようとしていますが、認証コード記載のメールが10分経っても届きません。迷惑メールフォルダにも入っていない状態です。",
          replyMemo: "配信ログを確認予定。ドメイン受信許可設定も併せて案内する。",
          createdAt: "2026-12-01 11:15",
          updatedAt: "2026-12-01 11:20",
        },
        {
          id: "INQ-003",
          subject: "CSVインポート時に文字化けが発生する",
          customerName: "渡辺 健司（有限会社みなと製作所）",
          email: "watanabe@minato-mfg.example.jp",
          category: "不具合・障害",
          status: "対応中",
          assignee: "高橋 陽子",
          content:
            "Excelで作成した顧客リストをCSV形式で取り込んだところ、日本語の会社名が文字化けしてしまいます。対応している文字コードを教えてください。",
          replyMemo: "一次返信済（UTF-8形式での保存手順を案内）。再現サンプルの送付待ち。",
          createdAt: "2026-11-30 15:05",
          updatedAt: "2026-12-01 10:10",
        },
        {
          id: "INQ-004",
          subject: "チームメンバーを3名追加した際の料金見積り",
          customerName: "小林 直樹（株式会社ミライラボ）",
          email: "n.kobayashi@mirailab.example.jp",
          category: "料金・請求",
          status: "対応中",
          assignee: "佐藤 美咲",
          content:
            "現在2名で利用中ですが、来月からサポート窓口を5名体制にする予定です。年間契約に切り替えた場合の見積書PDFをいただけますでしょうか。",
          replyMemo: "見積書ドラフト作成中。本日17時までに送付予定。",
          createdAt: "2026-11-29 16:30",
          updatedAt: "2026-12-01 08:50",
        },
        {
          id: "INQ-005",
          subject: "公開FAQページを自社WordPressサイトに埋め込む方法",
          customerName: "加藤 彩花（スタジオ花音）",
          email: "kato@studio-kanon.example.jp",
          category: "機能・使い方",
          status: "完了",
          assignee: "中村 誠",
          content:
            "作成したFAQをWordPressの固定ページへそのまま貼り付けたいのですが、カスタムHTMLブロックに貼り付けて問題ないでしょうか？",
          replyMemo:
            "FAQ HTML書き出し機能の手順とカスタムHTMLブロックへの貼り付け例を案内し解決確認済。",
          createdAt: "2026-11-27 13:20",
          updatedAt: "2026-11-28 10:05",
        },
        {
          id: "INQ-006",
          subject: "退職した前任者の管理者アカウントを引き継ぎたい",
          customerName: "松本 隆（株式会社サンライズ物流）",
          email: "matsumoto@sunrise-logi.example.jp",
          category: "アカウント・ログイン",
          status: "完了",
          assignee: "鈴木 健太",
          content:
            "前任の担当者が退職したため、管理者メールアドレスを私宛に変更したいです。本人確認に必要な書類があれば教えてください。",
          replyMemo: "ドメイン確認および新管理者権限の付与を完了。ログイン確認OK。",
          createdAt: "2026-11-25 14:45",
          updatedAt: "2026-11-26 16:30",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      masters: [],
      faqs: [],
      inquiries: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return createSampleData()
    }
    const masters = Array.isArray(raw.masters)
      ? raw.masters
          .filter((m) => m && typeof m.name === "string" && m.name.trim())
          .map((m, idx) => ({
            id: typeof m.id === "string" && m.id ? m.id : `MST-${String(idx + 1).padStart(3, "0")}`,
            name: m.name.trim(),
            type: VALID_MASTER_TYPES.includes(m.type) ? m.type : "カテゴリ",
          }))
      : []

    const faqs = Array.isArray(raw.faqs)
      ? raw.faqs
          .filter((f) => f && typeof f.question === "string" && f.question.trim())
          .map((f, idx) => ({
            id: typeof f.id === "string" && f.id ? f.id : `FAQ-${String(idx + 1).padStart(3, "0")}`,
            question: f.question.trim(),
            answer: typeof f.answer === "string" ? f.answer.trim() : "",
            category: typeof f.category === "string" ? f.category.trim() : "",
            status: VALID_FAQ_STATUSES.includes(f.status) ? f.status : "公開",
            updatedAt:
              typeof f.updatedAt === "string" && f.updatedAt ? f.updatedAt : formatDateTime(),
          }))
      : []

    const inquiries = Array.isArray(raw.inquiries)
      ? raw.inquiries
          .filter((item) => item && typeof item.subject === "string" && item.subject.trim())
          .map((item, idx) => ({
            id:
              typeof item.id === "string" && item.id
                ? item.id
                : `INQ-${String(idx + 1).padStart(3, "0")}`,
            subject: item.subject.trim(),
            customerName: typeof item.customerName === "string" ? item.customerName.trim() : "",
            email: typeof item.email === "string" ? item.email.trim() : "",
            category: typeof item.category === "string" ? item.category.trim() : "",
            status: VALID_INQUIRY_STATUSES.includes(item.status) ? item.status : "未対応",
            assignee: typeof item.assignee === "string" ? item.assignee.trim() : "",
            content: typeof item.content === "string" ? item.content.trim() : "",
            replyMemo: typeof item.replyMemo === "string" ? item.replyMemo.trim() : "",
            createdAt:
              typeof item.createdAt === "string" && item.createdAt
                ? item.createdAt
                : formatDateTime(),
            updatedAt:
              typeof item.updatedAt === "string" && item.updatedAt
                ? item.updatedAt
                : formatDateTime(),
          }))
      : []

    return {
      version: 1,
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
      masters,
      faqs,
      inquiries,
    }
  }

  function generateNextId(prefix, items) {
    let maxNum = 0
    const regex = new RegExp(`^${prefix}-(\\d+)$`)
    for (const item of items) {
      const match = regex.exec(item.id || "")
      if (match) {
        const n = Number.parseInt(match[1], 10)
        if (n > maxNum) maxNum = n
      }
    }
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  /* IndexedDB helpers for File System Access API directory handle */
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        resolve(null)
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

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors gracefully
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return null
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore
    }
  }

  /* Persistence */
  function saveToLocalStorage() {
    state.updatedAt = new Date().toISOString()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("localStorageへの保存に失敗しました（容量上限等をご確認ください）。")
    }
  }

  async function saveToFolderIfConnected(silent = true) {
    if (!dirHandle || !folderConnected) return false
    try {
      const fileHandle = await dirHandle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      if (!silent) {
        showToast(`フォルダ「${dirHandle.name}」へ保存しました。`)
      }
      return true
    } catch {
      folderConnected = false
      updateStorageBar()
      if (!silent) {
        showToast("フォルダへの書き込みに失敗しました。再接続をお試しください。")
      }
      return false
    }
  }

  async function persistState() {
    saveToLocalStorage()
    await saveToFolderIfConnected(true)
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        const sample = createSampleData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sample))
        return sample
      }
      return normalizeState(JSON.parse(raw))
    } catch {
      return createSampleData()
    }
  }

  function updateStorageBar() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const btnReconnect = document.getElementById("btn-reconnect-folder")
    const btnSaveNow = document.getElementById("btn-save-folder-now")
    const btnDisconnect = document.getElementById("btn-disconnect-folder")
    const fsSupported = typeof window.showDirectoryPicker === "function"

    bar.classList.remove("is-connected", "is-reconnect")
    btnReconnect.classList.add("hidden")
    btnSaveNow.classList.add("hidden")
    btnDisconnect.classList.add("hidden")

    if (folderConnected && dirHandle) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：フォルダ「${dirHandle.name} / ${DATA_FILENAME}」＋ブラウザ内へ自動保存中`
      btnSaveNow.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (dirHandle && !folderConnected) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `前回の保存フォルダ「${dirHandle.name}」への再接続が必要です（現在はブラウザ内へ保存中）`
      btnReconnect.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (fsSupported) {
      statusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（PCフォルダ自動保存も利用可能）"
    } else {
      statusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（フォルダ自動保存はChrome/Edge対応）"
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast(
        "お使いのブラウザはフォルダ自動保存に未対応です。localStorageとJSONバックアップをご利用ください。",
      )
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      await saveHandleToIdb(picked)

      // Check if existing file exists in folder
      let loadedFromFile = false
      try {
        const existingHandle = await dirHandle.getFileHandle(DATA_FILENAME)
        const file = await existingHandle.getFile()
        const text = await file.text()
        if (text.trim()) {
          const parsed = JSON.parse(text)
          const shouldLoad = window.confirm(
            `選択したフォルダ内に既存の「${DATA_FILENAME}」が見つかりました。\nファイル内のデータを読み込みますか？（キャンセルすると現在の画面データで上書き保存します）`,
          )
          if (shouldLoad) {
            state = normalizeState(parsed)
            saveToLocalStorage()
            resetEditStates()
            renderAll()
            loadedFromFile = true
          }
        }
      } catch {
        // File does not exist yet
      }

      if (!loadedFromFile) {
        await saveToFolderIfConnected(true)
      }
      updateStorageBar()
      showToast(
        loadedFromFile
          ? `フォルダ「${dirHandle.name}」のデータを読み込みました。`
          : `フォルダ「${dirHandle.name}」を自動保存先に設定しました。`,
      )
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択をキャンセルまたは失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        await saveToFolderIfConnected(true)
        updateStorageBar()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました。`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした。")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました。もう一度フォルダを選択してください。")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "フォルダ自動保存の連携を解除しますか？（保存済みファイル自体は削除されません）",
      )
    ) {
      return
    }
    dirHandle = null
    folderConnected = false
    await clearHandleFromIdb()
    updateStorageBar()
    showToast("フォルダ連携を解除しました。ブラウザ内（localStorage）への保存は継続されます。")
  }

  async function initFolderHandle() {
    if (typeof window.showDirectoryPicker !== "function") {
      updateStorageBar()
      return
    }
    const stored = await loadHandleFromIdb()
    if (stored) {
      dirHandle = stored
      try {
        const perm = await dirHandle.queryPermission({ mode: "readwrite" })
        folderConnected = perm === "granted"
      } catch {
        folderConnected = false
      }
    }
    updateStorageBar()
  }

  /* Helpers for masters */
  function getCategories() {
    return state.masters.filter((m) => m.type === "カテゴリ").map((m) => m.name)
  }

  function getAgents() {
    return state.masters.filter((m) => m.type === "担当者").map((m) => m.name)
  }

  function populateSelect(selectEl, options, { emptyLabel = null, currentValue = "" } = {}) {
    const prev = currentValue !== undefined ? currentValue : selectEl.value
    selectEl.innerHTML = ""
    if (emptyLabel !== null) {
      const opt = document.createElement("option")
      opt.value = ""
      opt.textContent = emptyLabel
      selectEl.appendChild(opt)
    }
    const seen = new Set()
    for (const val of options) {
      if (!val || seen.has(val)) continue
      seen.add(val)
      const opt = document.createElement("option")
      opt.value = val
      opt.textContent = val
      selectEl.appendChild(opt)
    }
    if (prev && !seen.has(prev)) {
      const fallback = document.createElement("option")
      fallback.value = prev
      fallback.textContent = `${prev}（マスタ外）`
      selectEl.appendChild(fallback)
    }
    if (prev && Array.from(selectEl.options).some((o) => o.value === prev)) {
      selectEl.value = prev
    } else if (selectEl.options.length > 0) {
      selectEl.selectedIndex = 0
    }
  }

  function syncAllSelects() {
    const categories = getCategories()
    const agents = getAgents()

    populateSelect(document.getElementById("filter-category"), categories, {
      emptyLabel: "すべてのカテゴリ",
      currentValue: filters.category,
    })
    populateSelect(document.getElementById("filter-assignee"), agents, {
      emptyLabel: "すべての担当者",
      currentValue: filters.assignee,
    })

    const inquiryCatEl = document.getElementById("inquiry-category")
    populateSelect(inquiryCatEl, categories, {
      emptyLabel: categories.length === 0 ? "（カテゴリ未登録）" : "未選択",
      currentValue: inquiryCatEl.value,
    })

    const inquiryAgentEl = document.getElementById("inquiry-assignee")
    populateSelect(inquiryAgentEl, agents, {
      emptyLabel: "未割当",
      currentValue: inquiryAgentEl.value,
    })

    const faqCatEl = document.getElementById("faq-category")
    populateSelect(faqCatEl, categories, {
      emptyLabel: categories.length === 0 ? "（カテゴリ未登録）" : "未分類",
      currentValue: faqCatEl.value,
    })
  }

  /* Tab switching */
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  /* FAQ HTML generator */
  function generatePublicFaqHtml() {
    const publicFaqs = state.faqs.filter((f) => f.status === "公開")
    if (publicFaqs.length === 0) {
      return `<!-- 公開中のFAQ項目がありません -->\n<section class="faq-section">\n  <h2>よくある質問（FAQ）</h2>\n  <p>現在公開中のFAQはありません。</p>\n</section>`
    }

    const itemsHtml = publicFaqs
      .map((faq) => {
        const cat = faq.category ? `[${escapeHtml(faq.category)}] ` : ""
        const q = escapeHtml(faq.question)
        const a = escapeHtml(faq.answer).replace(/\n/g, "<br />")
        return [
          `  <details class="faq-item">`,
          `    <summary class="faq-question">${cat}Q. ${q}</summary>`,
          `    <div class="faq-answer">A. ${a}</div>`,
          `  </details>`,
        ].join("\n")
      })
      .join("\n")

    return [
      `<section class="faq-section">`,
      `  <h2>よくある質問（FAQ）</h2>`,
      itemsHtml,
      `</section>`,
    ].join("\n")
  }

  async function copyFaqHtml() {
    const html = generatePublicFaqHtml()
    const previewTextarea = document.getElementById("faq-html-output")
    if (previewTextarea) previewTextarea.value = html

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(html)
      } else {
        const temp = document.createElement("textarea")
        temp.value = html
        temp.style.position = "fixed"
        temp.style.opacity = "0"
        document.body.appendChild(temp)
        temp.select()
        document.execCommand("copy")
        document.body.removeChild(temp)
      }
      const pubCount = state.faqs.filter((f) => f.status === "公開").length
      showToast(`公開FAQ（${pubCount}件）のHTMLをクリップボードにコピーしました。`)
    } catch {
      document.getElementById("faq-preview-box").classList.remove("hidden")
      showToast("自動コピーできませんでした。下のプレビュー欄からコピーしてください。")
    }
  }

  function downloadFile(content, filename, mimeType) {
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

  function downloadFaqHtml() {
    const bodyHtml = generatePublicFaqHtml()
    const fullDoc = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>よくある質問（FAQ）</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Yu Gothic", sans-serif; max-width: 820px; margin: 32px auto; padding: 0 16px; color: #1e293b; line-height: 1.6; }
    .faq-item { border: 1px solid #d8e1e6; border-radius: 8px; padding: 12px 14px; margin-bottom: 10px; background: #fff; }
    .faq-question { font-weight: 700; cursor: pointer; }
    .faq-answer { margin-top: 8px; padding-top: 8px; border-top: 1px solid #eef2f5; color: #334155; }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`
    downloadFile(fullDoc, `faq-export-${formatDateStamp()}.html`, "text/html;charset=utf-8")
    showToast("公開FAQのHTMLファイルをダウンロードしました。")
  }

  /* Rendering */
  function renderKpis() {
    const pubFaqCount = state.faqs.filter((f) => f.status === "公開").length
    const totalFaqCount = state.faqs.length
    const openCount = state.inquiries.filter((i) => i.status === "未対応").length
    const progressCount = state.inquiries.filter((i) => i.status === "対応中").length
    const doneCount = state.inquiries.filter((i) => i.status === "完了").length

    document.getElementById("kpi-faq-count").textContent = `${pubFaqCount}件`
    document.getElementById("kpi-open-count").textContent = `${openCount}件`
    document.getElementById("kpi-progress-count").textContent = `${progressCount}件`
    document.getElementById("kpi-done-count").textContent = `${doneCount}件`

    document.getElementById("faq-export-summary").textContent =
      `公開中 ${pubFaqCount}件（全${totalFaqCount}件）のFAQをアコーディオン付きHTMLとしてコピー・ダウンロードできます。`
    document.getElementById("faq-html-output").value = generatePublicFaqHtml()
  }

  function getFilteredInquiries() {
    const kw = filters.keyword.trim().toLowerCase()
    return state.inquiries.filter((item) => {
      if (filters.category && item.category !== filters.category) return false
      if (filters.status && item.status !== filters.status) return false
      if (filters.assignee && item.assignee !== filters.assignee) return false
      if (kw) {
        const hay = [
          item.id,
          item.subject,
          item.customerName,
          item.email,
          item.category,
          item.assignee,
          item.content,
          item.replyMemo,
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function statusClass(status) {
    if (status === "未対応") return { card: "status-open", badge: "badge-open" }
    if (status === "対応中") return { card: "status-progress", badge: "badge-progress" }
    return { card: "status-done", badge: "badge-done" }
  }

  function renderInquiryList() {
    const container = document.getElementById("inquiry-list")
    const countText = document.getElementById("list-count-text")
    const list = getFilteredInquiries()
    const total = state.inquiries.length

    countText.textContent = `${list.length}件表示中（全${total}件）`

    // Sync status chips
    document.querySelectorAll("#status-chips .chip-btn").forEach((chip) => {
      chip.classList.toggle("active", (chip.dataset.statusChip || "") === filters.status)
    })

    if (total === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>問い合わせデータはまだ登録されていません（0件）。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-empty-new-inquiry">
              ＋ 新規問い合わせを登録する
            </button>
            <button type="button" class="btn btn-sm" id="btn-empty-go-data">
              サンプルデータを再投入する
            </button>
          </div>
        </div>
      `
      document.getElementById("btn-empty-new-inquiry")?.addEventListener("click", () => {
        resetInquiryForm()
        switchTab("form")
      })
      document.getElementById("btn-empty-go-data")?.addEventListener("click", () => {
        switchTab("data")
      })
      return
    }

    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>条件に一致する問い合わせが見つかりませんでした。</p>
          <button type="button" class="btn btn-sm" id="btn-empty-clear-filter">
            絞り込み条件をクリア
          </button>
        </div>
      `
      document.getElementById("btn-empty-clear-filter")?.addEventListener("click", resetFilters)
      return
    }

    container.innerHTML = list
      .map((item) => {
        const cls = statusClass(item.status)
        const catBadge = item.category
          ? `<span class="badge badge-category">${escapeHtml(item.category)}</span>`
          : ""
        const replyBlock = item.replyMemo
          ? `
            <div class="record-body-block">
              <div class="record-body-label">返信メモ・対応履歴</div>
              <p class="record-memo is-reply">${escapeHtml(item.replyMemo)}</p>
            </div>
          `
          : ""

        return `
          <article class="record-card ${cls.card}" data-inquiry-id="${escapeHtml(item.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <span class="record-id">${escapeHtml(item.id)}</span>
                <h3 class="record-title">${escapeHtml(item.subject)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${cls.badge}">${escapeHtml(item.status)}</span>
                ${catBadge}
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">顧客名</span>
                <span class="meta-value">${escapeHtml(item.customerName || "未記入")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">メール</span>
                <span class="meta-value">${escapeHtml(item.email || "未記入")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">担当者</span>
                <span class="meta-value">${escapeHtml(item.assignee || "未割当")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">更新日時</span>
                <span class="meta-value">${escapeHtml(item.updatedAt || item.createdAt)}</span>
              </div>
            </div>

            <div class="record-body-block">
              <div class="record-body-label">問い合わせ内容</div>
              <p class="record-memo">${escapeHtml(item.content)}</p>
            </div>
            ${replyBlock}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="quick-status-label" for="qs-${escapeHtml(item.id)}">
                  ステータス変更:
                </label>
                <select
                  class="quick-status-select"
                  id="qs-${escapeHtml(item.id)}"
                  data-quick-status="${escapeHtml(item.id)}"
                >
                  ${VALID_INQUIRY_STATUSES.map(
                    (st) =>
                      `<option value="${st}" ${item.status === st ? "selected" : ""}>${st}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-edit-inquiry="${escapeHtml(item.id)}"
                >
                  全項目を編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-delete-inquiry="${escapeHtml(item.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  function renderFaqMasterList() {
    const container = document.getElementById("faq-master-list")
    if (state.faqs.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録済みのFAQ項目はありません（0件）。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    container.innerHTML = state.faqs
      .map((faq) => {
        const statusBadge =
          faq.status === "公開"
            ? `<span class="badge badge-done">公開</span>`
            : `<span class="badge badge-private">非公開</span>`
        const catBadge = faq.category
          ? `<span class="badge badge-category">${escapeHtml(faq.category)}</span>`
          : ""
        return `
          <div class="master-item" data-faq-id="${escapeHtml(faq.id)}">
            <div class="master-info">
              <div class="master-info-top">
                <span class="record-id">${escapeHtml(faq.id)}</span>
                ${statusBadge}
                ${catBadge}
              </div>
              <div class="master-name">Q. ${escapeHtml(faq.question)}</div>
              <div class="master-desc">A. ${escapeHtml(faq.answer)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-faq="${escapeHtml(faq.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-delete-faq="${escapeHtml(faq.id)}">
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderEntityMasterList() {
    const container = document.getElementById("entity-master-list")
    if (state.masters.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録済みのカテゴリ・担当者はありません（0件）。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    container.innerHTML = state.masters
      .map((m) => {
        const typeBadge =
          m.type === "カテゴリ"
            ? `<span class="badge badge-category">カテゴリ</span>`
            : `<span class="badge badge-agent">担当者</span>`
        return `
          <div class="master-item" data-entity-id="${escapeHtml(m.id)}">
            <div class="master-info">
              <div class="master-info-top">
                <span class="record-id">${escapeHtml(m.id)}</span>
                ${typeBadge}
                <span class="master-name">${escapeHtml(m.name)}</span>
              </div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-entity="${escapeHtml(m.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-delete-entity="${escapeHtml(m.id)}">
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function renderAll() {
    syncAllSelects()
    renderKpis()
    renderInquiryList()
    renderFaqMasterList()
    renderEntityMasterList()
  }

  /* Form resets */
  function resetInquiryForm() {
    editingInquiryId = null
    document.getElementById("inquiry-form").reset()
    document.getElementById("inquiry-id").value = ""
    document.getElementById("inquiry-status").value = "未対応"
    document.getElementById("inquiry-form-heading").textContent = "新規問い合わせ登録"
    document.getElementById("btn-submit-inquiry").textContent = "問い合わせを登録する"
    document.getElementById("inquiry-edit-banner").classList.add("hidden")
    syncAllSelects()
  }

  function resetFaqForm() {
    editingFaqId = null
    document.getElementById("faq-master-form").reset()
    document.getElementById("faq-id").value = ""
    document.getElementById("faq-status").value = "公開"
    document.getElementById("faq-form-heading").textContent = "新規FAQを追加"
    document.getElementById("btn-submit-faq").textContent = "FAQを追加"
    document.getElementById("faq-edit-banner").classList.add("hidden")
    syncAllSelects()
  }

  function resetEntityForm() {
    editingEntityId = null
    document.getElementById("entity-master-form").reset()
    document.getElementById("entity-id").value = ""
    document.getElementById("entity-type").value = "カテゴリ"
    document.getElementById("entity-form-heading").textContent = "新規カテゴリ・担当者を追加"
    document.getElementById("btn-submit-entity").textContent = "マスタを追加"
    document.getElementById("entity-edit-banner").classList.add("hidden")
  }

  function resetEditStates() {
    resetInquiryForm()
    resetFaqForm()
    resetEntityForm()
  }

  function resetFilters() {
    filters = { keyword: "", category: "", status: "", assignee: "" }
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-category").value = ""
    document.getElementById("filter-status").value = ""
    document.getElementById("filter-assignee").value = ""
    renderInquiryList()
  }

  /* Inquiry CRUD */
  function startEditInquiry(id) {
    const item = state.inquiries.find((i) => i.id === id)
    if (!item) return
    editingInquiryId = item.id
    syncAllSelects()

    document.getElementById("inquiry-id").value = item.id
    document.getElementById("inquiry-subject").value = item.subject
    document.getElementById("inquiry-customer").value = item.customerName
    document.getElementById("inquiry-email").value = item.email

    populateSelect(document.getElementById("inquiry-category"), getCategories(), {
      emptyLabel: getCategories().length === 0 ? "（カテゴリ未登録）" : "未選択",
      currentValue: item.category,
    })
    document.getElementById("inquiry-status").value = item.status
    populateSelect(document.getElementById("inquiry-assignee"), getAgents(), {
      emptyLabel: "未割当",
      currentValue: item.assignee,
    })
    document.getElementById("inquiry-content").value = item.content
    document.getElementById("inquiry-reply-memo").value = item.replyMemo

    document.getElementById("inquiry-form-heading").textContent = `問い合わせを編集（${item.id}）`
    document.getElementById("btn-submit-inquiry").textContent = "変更を保存する"
    document.getElementById("inquiry-edit-banner-text").textContent =
      `編集中：${item.id}「${item.subject}」`
    document.getElementById("inquiry-edit-banner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleInquirySubmit(e) {
    e.preventDefault()
    const subject = document.getElementById("inquiry-subject").value.trim()
    const customerName = document.getElementById("inquiry-customer").value.trim()
    const email = document.getElementById("inquiry-email").value.trim()
    const category = document.getElementById("inquiry-category").value
    const status = document.getElementById("inquiry-status").value
    const assignee = document.getElementById("inquiry-assignee").value
    const content = document.getElementById("inquiry-content").value.trim()
    const replyMemo = document.getElementById("inquiry-reply-memo").value.trim()

    if (!subject || !customerName || !content) {
      showToast("件名・顧客名・問い合わせ内容は必須です。")
      return
    }

    const now = formatDateTime()
    if (editingInquiryId) {
      const target = state.inquiries.find((i) => i.id === editingInquiryId)
      if (target) {
        target.subject = subject
        target.customerName = customerName
        target.email = email
        target.category = category
        target.status = VALID_INQUIRY_STATUSES.includes(status) ? status : "未対応"
        target.assignee = assignee
        target.content = content
        target.replyMemo = replyMemo
        target.updatedAt = now
        await persistState()
        showToast(`問い合わせ ${target.id} を更新しました。`)
      }
    } else {
      const newItem = {
        id: generateNextId("INQ", state.inquiries),
        subject,
        customerName,
        email,
        category,
        status: VALID_INQUIRY_STATUSES.includes(status) ? status : "未対応",
        assignee,
        content,
        replyMemo,
        createdAt: now,
        updatedAt: now,
      }
      state.inquiries.unshift(newItem)
      await persistState()
      showToast(`問い合わせ ${newItem.id} を登録しました。`)
    }

    resetInquiryForm()
    renderAll()
    switchTab("list")
  }

  async function handleQuickStatusChange(id, newStatus) {
    const target = state.inquiries.find((i) => i.id === id)
    if (!target || !VALID_INQUIRY_STATUSES.includes(newStatus)) return
    target.status = newStatus
    target.updatedAt = formatDateTime()
    await persistState()
    renderKpis()
    renderInquiryList()
    showToast(`${target.id} のステータスを「${newStatus}」に変更しました。`)
  }

  async function deleteInquiry(id) {
    const target = state.inquiries.find((i) => i.id === id)
    if (!target) return
    if (!window.confirm(`問い合わせ「${target.subject}」（${target.id}）を削除しますか？`)) {
      return
    }
    state.inquiries = state.inquiries.filter((i) => i.id !== id)
    if (editingInquiryId === id) {
      resetInquiryForm()
    }
    await persistState()
    renderAll()
    showToast(`問い合わせ ${id} を削除しました。`)
  }

  /* FAQ CRUD */
  function startEditFaq(id) {
    const faq = state.faqs.find((f) => f.id === id)
    if (!faq) return
    editingFaqId = faq.id

    document.getElementById("faq-id").value = faq.id
    document.getElementById("faq-question").value = faq.question
    document.getElementById("faq-answer").value = faq.answer
    populateSelect(document.getElementById("faq-category"), getCategories(), {
      emptyLabel: getCategories().length === 0 ? "（カテゴリ未登録）" : "未分類",
      currentValue: faq.category,
    })
    document.getElementById("faq-status").value = faq.status

    document.getElementById("faq-form-heading").textContent = `FAQを編集（${faq.id}）`
    document.getElementById("btn-submit-faq").textContent = "FAQを更新"
    document.getElementById("faq-edit-banner-text").textContent = `編集中：${faq.id}`
    document.getElementById("faq-edit-banner").classList.remove("hidden")
    document.getElementById("faq-question").focus()
  }

  async function handleFaqSubmit(e) {
    e.preventDefault()
    const question = document.getElementById("faq-question").value.trim()
    const answer = document.getElementById("faq-answer").value.trim()
    const category = document.getElementById("faq-category").value
    const status = document.getElementById("faq-status").value

    if (!question || !answer) {
      showToast("質問（Q）と回答（A）は必須です。")
      return
    }

    const now = formatDateTime()
    if (editingFaqId) {
      const target = state.faqs.find((f) => f.id === editingFaqId)
      if (target) {
        target.question = question
        target.answer = answer
        target.category = category
        target.status = VALID_FAQ_STATUSES.includes(status) ? status : "公開"
        target.updatedAt = now
        await persistState()
        showToast(`FAQ ${target.id} を更新しました。`)
      }
    } else {
      const newFaq = {
        id: generateNextId("FAQ", state.faqs),
        question,
        answer,
        category,
        status: VALID_FAQ_STATUSES.includes(status) ? status : "公開",
        updatedAt: now,
      }
      state.faqs.push(newFaq)
      await persistState()
      showToast(`FAQ ${newFaq.id} を追加しました。`)
    }

    resetFaqForm()
    renderAll()
  }

  async function deleteFaq(id) {
    const target = state.faqs.find((f) => f.id === id)
    if (!target) return
    if (!window.confirm(`FAQ「${target.question}」（${target.id}）を削除しますか？`)) {
      return
    }
    state.faqs = state.faqs.filter((f) => f.id !== id)
    if (editingFaqId === id) {
      resetFaqForm()
    }
    await persistState()
    renderAll()
    showToast(`FAQ ${id} を削除しました。`)
  }

  /* Category / Agent Master CRUD */
  function startEditEntity(id) {
    const entity = state.masters.find((m) => m.id === id)
    if (!entity) return
    editingEntityId = entity.id

    document.getElementById("entity-id").value = entity.id
    document.getElementById("entity-name").value = entity.name
    document.getElementById("entity-type").value = entity.type

    document.getElementById("entity-form-heading").textContent = `マスタを編集（${entity.id}）`
    document.getElementById("btn-submit-entity").textContent = "マスタを更新"
    document.getElementById("entity-edit-banner-text").textContent =
      `編集中：${entity.id}（${entity.type}：${entity.name}）`
    document.getElementById("entity-edit-banner").classList.remove("hidden")
    document.getElementById("entity-name").focus()
  }

  async function handleEntitySubmit(e) {
    e.preventDefault()
    const name = document.getElementById("entity-name").value.trim()
    const type = document.getElementById("entity-type").value

    if (!name) {
      showToast("名称を入力してください。")
      return
    }

    const validType = VALID_MASTER_TYPES.includes(type) ? type : "カテゴリ"
    const duplicate = state.masters.find(
      (m) => m.name === name && m.type === validType && m.id !== editingEntityId,
    )
    if (duplicate) {
      showToast(`同じ${validType}「${name}」が既に登録されています。`)
      return
    }

    if (editingEntityId) {
      const target = state.masters.find((m) => m.id === editingEntityId)
      if (target) {
        const oldName = target.name
        const oldType = target.type
        target.name = name
        target.type = validType

        // Propagate rename to inquiries/faqs when type unchanged
        if (oldType === validType && oldName !== name) {
          if (validType === "カテゴリ") {
            state.inquiries.forEach((inq) => {
              if (inq.category === oldName) inq.category = name
            })
            state.faqs.forEach((faq) => {
              if (faq.category === oldName) faq.category = name
            })
            if (filters.category === oldName) filters.category = name
          } else if (validType === "担当者") {
            state.inquiries.forEach((inq) => {
              if (inq.assignee === oldName) inq.assignee = name
            })
            if (filters.assignee === oldName) filters.assignee = name
          }
        }
        await persistState()
        showToast(`${validType}「${name}」を更新しました。`)
      }
    } else {
      const newEntity = {
        id: generateNextId("MST", state.masters),
        name,
        type: validType,
      }
      state.masters.push(newEntity)
      await persistState()
      showToast(`${validType}「${name}」を追加しました。`)
    }

    resetEntityForm()
    renderAll()
  }

  async function deleteEntity(id) {
    const target = state.masters.find((m) => m.id === id)
    if (!target) return
    if (!window.confirm(`${target.type}「${target.name}」（${target.id}）を削除しますか？`)) {
      return
    }
    state.masters = state.masters.filter((m) => m.id !== id)
    if (editingEntityId === id) {
      resetEntityForm()
    }
    if (target.type === "カテゴリ" && filters.category === target.name) {
      filters.category = ""
    }
    if (target.type === "担当者" && filters.assignee === target.name) {
      filters.assignee = ""
    }
    await persistState()
    renderAll()
    showToast(`${target.type}「${target.name}」を削除しました。`)
  }

  /* CSV / JSON Export & Import */
  function csvCell(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  function exportInquiriesCsv() {
    const headers = [
      "ID",
      "件名",
      "顧客名",
      "メールアドレス",
      "カテゴリ",
      "ステータス",
      "担当者",
      "問い合わせ内容",
      "返信メモ",
      "作成日時",
      "更新日時",
    ]
    const rows = state.inquiries.map((i) =>
      [
        i.id,
        i.subject,
        i.customerName,
        i.email,
        i.category,
        i.status,
        i.assignee,
        i.content,
        i.replyMemo,
        i.createdAt,
        i.updatedAt,
      ]
        .map(csvCell)
        .join(","),
    )
    const csv = `\uFEFF${headers.join(",")}\r\n${rows.join("\r\n")}`
    downloadFile(csv, `tayori-inquiries-${formatDateStamp()}.csv`, "text/csv;charset=utf-8")
    showToast(`問い合わせCSV（${state.inquiries.length}件）をダウンロードしました。`)
  }

  function exportFaqsCsv() {
    const headers = ["ID", "カテゴリ", "公開状態", "質問Q", "回答A", "更新日時"]
    const rows = state.faqs.map((f) =>
      [f.id, f.category, f.status, f.question, f.answer, f.updatedAt].map(csvCell).join(","),
    )
    const csv = `\uFEFF${headers.join(",")}\r\n${rows.join("\r\n")}`
    downloadFile(csv, `tayori-faqs-${formatDateStamp()}.csv`, "text/csv;charset=utf-8")
    showToast(`FAQ CSV（${state.faqs.length}件）をダウンロードしました。`)
  }

  function exportJsonBackup() {
    const json = JSON.stringify(state, null, 2)
    downloadFile(
      json,
      `tayori-daitai-backup-${formatDateStamp()}.json`,
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップファイルをダウンロードしました。")
  }

  async function handleJsonImport(e) {
    const input = e.target
    const file = input.files && input.files[0]
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (
        !parsed ||
        typeof parsed !== "object" ||
        (!Array.isArray(parsed.inquiries) &&
          !Array.isArray(parsed.faqs) &&
          !Array.isArray(parsed.masters))
      ) {
        showToast("JSONの形式が正しくありません。バックアップファイルを選択してください。")
        input.value = ""
        return
      }

      const nextState = normalizeState(parsed)
      const ok = window.confirm(
        `バックアップファイル「${file.name}」から復元しますか？\n現在のデータは上書きされます。\n（問い合わせ: ${nextState.inquiries.length}件 / FAQ: ${nextState.faqs.length}件 / マスタ: ${nextState.masters.length}件）`,
      )
      if (!ok) {
        input.value = ""
        return
      }

      state = nextState
      resetEditStates()
      resetFilters()
      await persistState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    } finally {
      input.value = ""
    }
  }

  async function reseedSampleData() {
    if (
      !window.confirm(
        "現在のデータを上書きして、サンプルデータ（問い合わせ6件・FAQ5件・カテゴリ/担当者8件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSampleData()
    resetEditStates()
    resetFilters()
    await persistState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  async function resetAllData() {
    if (
      !window.confirm(
        "問い合わせ・FAQ・カテゴリ・担当者の全データを0件に初期化します。よろしいですか？",
      )
    ) {
      return
    }
    state = createEmptyData()
    resetEditStates()
    resetFilters()
    await persistState()
    renderAll()
    showToast("全データを0件に初期化しました。")
  }

  /* Event bindings */
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Header shortcuts
    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetInquiryForm()
      switchTab("form")
    })
    document.getElementById("btn-header-export-faq").addEventListener("click", copyFaqHtml)

    // Storage bar & folder sync
    document.getElementById("btn-connect-folder-bar").addEventListener("click", connectFolder)
    document.getElementById("btn-connect-folder").addEventListener("click", connectFolder)
    document.getElementById("btn-reconnect-folder").addEventListener("click", reconnectFolder)
    document.getElementById("btn-disconnect-folder").addEventListener("click", disconnectFolder)
    document
      .getElementById("btn-save-folder-now")
      .addEventListener("click", () => saveToFolderIfConnected(false))

    // FAQ export bar
    document.getElementById("btn-copy-faq-html").addEventListener("click", copyFaqHtml)
    document.getElementById("btn-download-faq-html").addEventListener("click", downloadFaqHtml)
    document.getElementById("btn-toggle-faq-preview").addEventListener("click", () => {
      const box = document.getElementById("faq-preview-box")
      const btn = document.getElementById("btn-toggle-faq-preview")
      const isHidden = box.classList.toggle("hidden")
      btn.textContent = isHidden ? "HTMLプレビュー表示" : "HTMLプレビューを閉じる"
    })

    // Filters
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
    document.getElementById("filter-assignee").addEventListener("change", (e) => {
      filters.assignee = e.target.value
      renderInquiryList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", resetFilters)

    document.getElementById("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status-chip]")
      if (!btn) return
      filters.status = btn.dataset.statusChip || ""
      document.getElementById("filter-status").value = filters.status
      renderInquiryList()
    })

    // Inquiry list delegation
    const inquiryListEl = document.getElementById("inquiry-list")
    inquiryListEl.addEventListener("change", (e) => {
      const select = e.target.closest("[data-quick-status]")
      if (!select) return
      handleQuickStatusChange(select.dataset.quickStatus, select.value)
    })
    inquiryListEl.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-inquiry]")
      if (editBtn) {
        startEditInquiry(editBtn.dataset.editInquiry)
        return
      }
      const delBtn = e.target.closest("[data-delete-inquiry]")
      if (delBtn) {
        deleteInquiry(delBtn.dataset.deleteInquiry)
      }
    })

    // Inquiry form
    document.getElementById("inquiry-form").addEventListener("submit", handleInquirySubmit)
    document.getElementById("btn-clear-inquiry-form").addEventListener("click", resetInquiryForm)
    document.getElementById("btn-cancel-inquiry-edit").addEventListener("click", resetInquiryForm)

    // FAQ master list & form
    document.getElementById("faq-master-list").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-faq]")
      if (editBtn) {
        startEditFaq(editBtn.dataset.editFaq)
        return
      }
      const delBtn = e.target.closest("[data-delete-faq]")
      if (delBtn) {
        deleteFaq(delBtn.dataset.deleteFaq)
      }
    })
    document.getElementById("faq-master-form").addEventListener("submit", handleFaqSubmit)
    document.getElementById("btn-clear-faq-form").addEventListener("click", resetFaqForm)
    document.getElementById("btn-cancel-faq-edit").addEventListener("click", resetFaqForm)

    // Entity master list & form
    document.getElementById("entity-master-list").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-entity]")
      if (editBtn) {
        startEditEntity(editBtn.dataset.editEntity)
        return
      }
      const delBtn = e.target.closest("[data-delete-entity]")
      if (delBtn) {
        deleteEntity(delBtn.dataset.deleteEntity)
      }
    })
    document.getElementById("entity-master-form").addEventListener("submit", handleEntitySubmit)
    document.getElementById("btn-clear-entity-form").addEventListener("click", resetEntityForm)
    document.getElementById("btn-cancel-entity-edit").addEventListener("click", resetEntityForm)

    // Data management
    document
      .getElementById("btn-export-inquiries-csv")
      .addEventListener("click", exportInquiriesCsv)
    document.getElementById("btn-export-faqs-csv").addEventListener("click", exportFaqsCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJsonBackup)
    document.getElementById("input-import-json").addEventListener("change", handleJsonImport)
    document.getElementById("btn-reseed-sample").addEventListener("click", reseedSampleData)
    document.getElementById("btn-reset-all").addEventListener("click", resetAllData)
  }

  /* Init */
  function init() {
    state = loadFromLocalStorage()
    bindEvents()
    renderAll()
    initFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
