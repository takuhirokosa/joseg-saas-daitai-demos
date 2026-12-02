;(() => {
  "use strict"

  const STORAGE_KEY = "peraichi_daitai_lp_builder_v1"
  const FILE_NAME = "peraichi-daitai-data.json"
  const IDB_NAME = "peraichi_daitai_fs_handles_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directoryHandle"

  const STATUS_LIST = ["公開準備完了", "作成中", "下書き"]

  function getTodayString() {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }

  function createSampleData() {
    return {
      version: 1,
      templates: [
        {
          id: "TPL-001",
          name: "店舗・サロン集客LP",
          category: "店舗・サロン",
          defaultCatchcopy: "初回限定キャンペーン実施中！地域の皆さまに選ばれる専門店",
          defaultCta: "初回限定クーポンで予約する",
        },
        {
          id: "TPL-002",
          name: "士業・BtoB無料相談LP",
          category: "士業・BtoB",
          defaultCatchcopy: "経営者の本業に集中できるバックオフィス支援をワンストップで。",
          defaultCta: "30分無料オンライン相談を予約する",
        },
        {
          id: "TPL-003",
          name: "教室・体験レッスン募集LP",
          category: "教室・スクール",
          defaultCatchcopy: "はじめてでも安心！少人数制で「できた！」が増える体験レッスン",
          defaultCta: "無料体験レッスンに申し込む",
        },
      ],
      colorPresets: [
        {
          id: "CLR-001",
          name: "信頼ティール",
          mainHex: "#0f766e",
          accentHex: "#0369a1",
        },
        {
          id: "CLR-002",
          name: "温もりテラコッタ",
          mainHex: "#c2410c",
          accentHex: "#b45309",
        },
        {
          id: "CLR-003",
          name: "誠実ネイビー",
          mainHex: "#1d4ed8",
          accentHex: "#0f766e",
        },
      ],
      lps: [
        {
          id: "LP-001",
          title: "初回限定50%OFF｜肩こり・姿勢改善 さくら整体院",
          category: "店舗・サロン",
          status: "公開準備完了",
          catchcopy: "つらい肩こり・猫背を、国家資格者の60分施術で根本ケア。",
          subcopy:
            "駅徒歩3分・土日祝も20時まで営業。初回カウンセリングと姿勢写真分析付きで、初めての方も安心してご相談いただけます。",
          ctaText: "初回限定3,980円で予約する",
          ctaUrl: "https://example.com/sakura-seitai/reserve",
          features: [
            "国家資格者が一貫担当｜毎回担当が変わらず、体の変化に合わせて継続サポートします。",
            "写真で見える姿勢分析｜施術前後のビフォー・アフターをその場でわかりやすく解説します。",
            "完全予約制の個室空間｜待ち時間ゼロでお仕事帰りや週末にも通いやすい環境です。",
          ].join("\n"),
          pricing: [
            "初回限定 姿勢改善コース（60分）：3,980円（税込）※通常7,700円",
            "通常メンテナンス施術（60分）：7,700円（税込）",
            "お得な5回回数券：33,000円（税込／1回あたり6,600円）",
          ].join("\n"),
          faq: [
            "着替えを持っていく必要はありますか？｜無料のお着替えをご用意しておりますので、普段着のままお越しいただけます。",
            "バキバキ鳴らす痛い施術ですか？｜いいえ、筋肉と関節をやさしく整えるソフトな施術ですのでご安心ください。",
            "クレジットカードや電子マネーは使えますか？｜各種クレジットカード・PayPay・交通系ICに対応しております。",
          ].join("\n"),
          themeColor: "#0f766e",
          accentColor: "#0369a1",
          colorPresetId: "CLR-001",
          updatedAt: "2026-04-10",
        },
        {
          id: "LP-002",
          title: "創業融資・記帳代行お任せパック｜みなと会計事務所",
          category: "士業・BtoB",
          status: "公開準備完了",
          catchcopy: "創業期の資金調達と経理を丸ごとお任せ。本業に集中できる伴走支援。",
          subcopy:
            "日本政策金融公庫の創業融資サポート実績120件以上。クラウド会計の導入から月次試算表まで明朗会計で支援します。",
          ctaText: "30分無料オンライン相談を予約する",
          ctaUrl: "https://example.com/minato-tax/contact",
          features: [
            "事業計画書の作成を伴走支援｜融資審査で見られるポイントを整理し、通過率を高めます。",
            "freee・マネーフォワード完全対応｜領収書撮影だけで経理が終わる仕組みを構築します。",
            "チャットで即日相談｜ちょっとした税務の疑問も担当者へ気軽に確認できます。",
          ].join("\n"),
          pricing: [
            "創業支援スタータープラン：月額19,800円（税込）〜",
            "記帳代行＋税務顧問プラン：月額29,700円（税込）〜",
            "創業融資サポート：着手金0円＋成功報酬3%（税込）",
          ].join("\n"),
          faq: [
            "会社設立前でも相談できますか？｜はい、法人化すべきか個人事業主で始めるべきかの段階からご相談可能です。",
            "遠方でも対応してもらえますか？｜Zoomとクラウド会計を活用し、全国の中小企業様に対応しております。",
          ].join("\n"),
          themeColor: "#1d4ed8",
          accentColor: "#0f766e",
          colorPresetId: "CLR-003",
          updatedAt: "2026-04-12",
        },
        {
          id: "LP-003",
          title: "小学生からのプログラミング＆AI体験教室｜みらいラボ",
          category: "教室・スクール",
          status: "作成中",
          catchcopy: "「好き」を創る力に変える。少人数制プログラミング体験教室。",
          subcopy:
            "小学1年生〜中学生対象。パソコンが初めてでも、ゲームづくりを通して論理的思考力と発表力が自然に身につきます。",
          ctaText: "今週末の無料体験に申し込む",
          ctaUrl: "https://example.com/mirailab/trial",
          features: [
            "講師1名に生徒4名までの少人数制｜つまずいた瞬間を見逃さず、自分のペースで進められます。",
            "毎月のミニ発表会｜作った作品をみんなの前で説明することで伝える力も育みます。",
            "PCレンタル無料｜手ぶらで通えるため、ご家庭での初期費用を抑えられます。",
          ].join("\n"),
          pricing: [
            "無料体験レッスン（60分）：0円（保護者様見学OK）",
            "月2回ベーシックコース：月額8,800円（税込）",
            "月4回ステップアップコース：月額15,400円（税込）",
          ].join("\n"),
          faq: [
            "ローマ字入力ができなくても大丈夫ですか？｜はい、マウス操作中心のビジュアル教材からスタートするので安心です。",
            "急なお休みの振替はできますか？｜前日までのご連絡で翌月まで何度でも振替可能です。",
          ].join("\n"),
          themeColor: "#c2410c",
          accentColor: "#b45309",
          colorPresetId: "CLR-002",
          updatedAt: "2026-04-14",
        },
        {
          id: "LP-004",
          title: "エアコン＆水回り徹底洗浄｜地域密着クリーンサービス",
          category: "住宅・生活サービス",
          status: "下書き",
          catchcopy: "プロの分解洗浄で、カビ・ニオイを一掃。追加料金なしの明朗パック。",
          subcopy:
            "駐車料金・汚れによる追加請求は一切なし。小さなお子様やペットがいるご家庭にも安心の植物性洗剤を使用しています。",
          ctaText: "LINE・Webで無料見積もりを依頼する",
          ctaUrl: "https://example.com/clean-service/quote",
          features: [
            "追加料金なしの定額制｜事前の見積もり金額から当日増額することはありません。",
            "エコ洗剤で安心洗浄｜赤ちゃんやペットのいるご家庭にもやさしい洗剤を採用しています。",
            "損害賠償保険加入済み｜万が一の機器トラブルにも責任を持って対応いたします。",
          ].join("\n"),
          pricing: [
            "壁掛けエアコン分解洗浄（1台）：9,900円（税込）",
            "2台目以降まとめて割：1台あたり8,800円（税込）",
            "水回り3点セット（浴室・レンジフード・トイレ）：29,800円（税込）",
          ].join("\n"),
          faq: [
            "お掃除機能付きエアコンも対応できますか？｜はい、各メーカー対応可能です（＋5,500円税込）。",
          ].join("\n"),
          themeColor: "#0f766e",
          accentColor: "#0369a1",
          colorPresetId: "CLR-001",
          updatedAt: "2026-04-15",
        },
      ],
    }
  }

  // App state
  let state = loadFromLocalStorage()
  let activeTab = "list"
  let filters = {
    search: "",
    category: "",
    status: "",
  }
  let editingLpId = null
  let editingTemplateId = null
  let editingColorId = null
  let previewingLp = null
  let toastTimer = null

  // File System Access API state
  let dirHandle = null
  let pendingReconnectHandle = null
  const supportsFileSystem = typeof window.showDirectoryPicker === "function"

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

  function sanitizeHex(hex, fallback) {
    const val = String(hex || "").trim()
    return /^#[0-9a-fA-F]{6}$/.test(val) ? val.toLowerCase() : fallback
  }

  function sanitizeUrl(url) {
    const val = String(url || "").trim()
    if (!val) return "#cta"
    if (
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      val.startsWith("mailto:") ||
      val.startsWith("tel:") ||
      val.startsWith("#")
    ) {
      return val
    }
    return "#cta"
  }

  function generateNextId(prefix, items) {
    let max = 0
    for (const item of items) {
      const m = String(item.id || "").match(/(\d+)$/)
      if (m) {
        const n = parseInt(m[1], 10)
        if (n > max) max = n
      }
    }
    return `${prefix}-${String(max + 1).padStart(3, "0")}`
  }

  function countSections(lp) {
    let count = 1 // Hero
    if (String(lp.features || "").trim()) count += 1
    if (String(lp.pricing || "").trim()) count += 1
    if (String(lp.faq || "").trim()) count += 1
    if (String(lp.ctaText || "").trim()) count += 1
    return count
  }

  function showToast(message) {
    const el = $("toast")
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // Storage (localStorage + File System Access API + IndexedDB handle persistence)
  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSampleData()
    const lps = Array.isArray(raw.lps) ? raw.lps : []
    const templates = Array.isArray(raw.templates) ? raw.templates : []
    const colorPresets = Array.isArray(raw.colorPresets) ? raw.colorPresets : []
    return {
      version: 1,
      lps: lps.map((item, i) => ({
        id: String(item.id || `LP-${String(i + 1).padStart(3, "0")}`),
        title: String(item.title || ""),
        category: String(item.category || "その他"),
        status: STATUS_LIST.includes(item.status) ? item.status : "下書き",
        catchcopy: String(item.catchcopy || ""),
        subcopy: String(item.subcopy || ""),
        ctaText: String(item.ctaText || ""),
        ctaUrl: String(item.ctaUrl || ""),
        features: String(item.features || ""),
        pricing: String(item.pricing || ""),
        faq: String(item.faq || ""),
        themeColor: sanitizeHex(item.themeColor, "#0f766e"),
        accentColor: sanitizeHex(item.accentColor, "#0369a1"),
        colorPresetId: String(item.colorPresetId || ""),
        updatedAt: String(item.updatedAt || getTodayString()),
      })),
      templates: templates.map((t, i) => ({
        id: String(t.id || `TPL-${String(i + 1).padStart(3, "0")}`),
        name: String(t.name || ""),
        category: String(t.category || "その他"),
        defaultCatchcopy: String(t.defaultCatchcopy || ""),
        defaultCta: String(t.defaultCta || ""),
      })),
      colorPresets: colorPresets.map((c, i) => ({
        id: String(c.id || `CLR-${String(i + 1).padStart(3, "0")}`),
        name: String(c.name || ""),
        mainHex: sanitizeHex(c.mainHex, "#0f766e"),
        accentHex: sanitizeHex(c.accentHex, "#0369a1"),
      })),
    }
  }

  function loadFromLocalStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        const initial = createSampleData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
        return initial
      }
      return normalizeState(JSON.parse(saved))
    } catch {
      return createSampleData()
    }
  }

  async function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors in restricted modes
    }
    if (dirHandle) {
      try {
        const fileHandle = await dirHandle.getFileHandle(FILE_NAME, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(JSON.stringify(state, null, 2))
        await writable.close()
      } catch {
        showToast("フォルダへの自動保存に失敗しました（localStorageには保存済み）")
      }
    }
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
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

  async function saveDirHandleToDb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors
    }
  }

  async function loadDirHandleFromDb() {
    try {
      const db = await openHandleDb()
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

  async function clearDirHandleFromDb() {
    try {
      const db = await openHandleDb()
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

  async function readFromDirHandle(handle) {
    try {
      const fileHandle = await handle.getFileHandle(FILE_NAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      if (text.trim()) {
        state = normalizeState(JSON.parse(text))
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        return true
      }
    } catch {
      // File may not exist yet
    }
    return false
  }

  function updateStorageUI() {
    const bar = $("storage-bar")
    const statusText = $("storage-status-text")
    const btnBarConnect = $("btn-bar-connect")
    const btnBarReconnect = $("btn-bar-reconnect")
    const detail = $("data-storage-detail")
    const btnDataConnect = $("btn-data-connect")
    const btnDataDisconnect = $("btn-data-disconnect")

    bar.classList.remove("is-connected", "is-reconnect")
    btnBarReconnect.classList.add("hidden")

    if (!supportsFileSystem) {
      statusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中 ※このブラウザはフォルダ自動保存非対応"
      btnBarConnect.classList.add("hidden")
      btnDataConnect.disabled = true
      btnDataConnect.textContent = "このブラウザは非対応（localStorage保存中）"
      btnDataDisconnect.classList.add("hidden")
      detail.textContent =
        "現在の保存モード：localStorage（Chrome / Edge ではPCフォルダ自動保存も利用できます）"
      return
    }

    if (dirHandle) {
      bar.classList.add("is-connected")
      statusText.textContent = `フォルダ自動保存中：${dirHandle.name} / ${FILE_NAME}`
      btnBarConnect.textContent = "保存フォルダを変更"
      btnBarConnect.classList.remove("hidden")
      btnDataConnect.textContent = "保存フォルダを変更"
      btnDataDisconnect.classList.remove("hidden")
      detail.textContent = `接続中フォルダ：${dirHandle.name}（ファイル名：${FILE_NAME}）`
    } else if (pendingReconnectHandle) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `前回の保存フォルダ（${pendingReconnectHandle.name}）への再接続が可能です`
      btnBarConnect.textContent = "別フォルダを選択"
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnDataConnect.textContent = "保存フォルダを選択して接続"
      btnDataDisconnect.classList.add("hidden")
      detail.textContent = `現在：localStorage自動保存中（前回フォルダ「${pendingReconnectHandle.name}」へ再接続可能）`
    } else {
      statusText.textContent = "保存先：ブラウザ内（localStorage）に自動保存中"
      btnBarConnect.textContent = "フォルダ自動保存を接続"
      btnBarConnect.classList.remove("hidden")
      btnDataConnect.textContent = "保存フォルダを選択して接続"
      btnDataDisconnect.classList.add("hidden")
      detail.textContent =
        "現在の保存モード：ブラウザ内（localStorage） ※PCフォルダを接続するとJSON自動保存も有効になります"
    }
  }

  async function initFileSystem() {
    if (!supportsFileSystem) {
      updateStorageUI()
      return
    }
    const savedHandle = await loadDirHandleFromDb()
    if (savedHandle) {
      try {
        const perm = await savedHandle.queryPermission({ mode: "readwrite" })
        if (perm === "granted") {
          dirHandle = savedHandle
          const loaded = await readFromDirHandle(dirHandle)
          if (loaded) renderAll()
        } else {
          pendingReconnectHandle = savedHandle
        }
      } catch {
        pendingReconnectHandle = null
      }
    }
    updateStorageUI()
  }

  async function connectDirectory() {
    if (!supportsFileSystem) {
      showToast("このブラウザはフォルダ自動保存に対応していません")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      pendingReconnectHandle = null
      await saveDirHandleToDb(handle)
      const loaded = await readFromDirHandle(handle)
      if (loaded) {
        renderAll()
        showToast(`フォルダ「${handle.name}」から既存データを読み込みました`)
      } else {
        await saveState()
        showToast(`フォルダ「${handle.name}」へ自動保存を開始しました`)
      }
      updateStorageUI()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続がキャンセルまたは失敗しました")
      }
    }
  }

  async function reconnectDirectory() {
    if (!pendingReconnectHandle) return
    try {
      const perm = await pendingReconnectHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        dirHandle = pendingReconnectHandle
        pendingReconnectHandle = null
        const loaded = await readFromDirHandle(dirHandle)
        if (loaded) renderAll()
        updateStorageUI()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
      }
    } catch {
      showToast("再接続できませんでした。フォルダを選び直してください")
    }
  }

  async function disconnectDirectory() {
    dirHandle = null
    pendingReconnectHandle = null
    await clearDirHandleFromDb()
    updateStorageUI()
    showToast("フォルダ接続を解除しました（localStorage保存へ切替）")
  }

  // Standalone 1-page HTML LP generator
  function parseFeatures(rawText) {
    return String(rawText || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const parts = line.split(/[｜|]/)
        if (parts.length >= 2) {
          return {
            num: String(idx + 1).padStart(2, "0"),
            title: parts[0].trim(),
            desc: parts.slice(1).join("｜").trim(),
          }
        }
        return {
          num: String(idx + 1).padStart(2, "0"),
          title: line,
          desc: "",
        }
      })
  }

  function parseFaq(rawText) {
    const lines = String(rawText || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    const items = []
    let pendingQ = null

    for (const line of lines) {
      if (/[｜|]/.test(line)) {
        if (pendingQ) {
          items.push({ q: pendingQ, a: "" })
          pendingQ = null
        }
        const parts = line.split(/[｜|]/)
        items.push({
          q: parts[0].replace(/^[QqＱ][:：\s]*/, "").trim(),
          a: parts
            .slice(1)
            .join("｜")
            .replace(/^[AaＡ][:：\s]*/, "")
            .trim(),
        })
      } else if (/^[QqＱ][:：\s]/.test(line)) {
        if (pendingQ) items.push({ q: pendingQ, a: "" })
        pendingQ = line.replace(/^[QqＱ][:：\s]*/, "").trim()
      } else if (/^[AaＡ][:：\s]/.test(line) && pendingQ) {
        items.push({ q: pendingQ, a: line.replace(/^[AaＡ][:：\s]*/, "").trim() })
        pendingQ = null
      } else if (pendingQ) {
        items.push({ q: pendingQ, a: line })
        pendingQ = null
      } else {
        items.push({ q: line, a: "" })
      }
    }
    if (pendingQ) items.push({ q: pendingQ, a: "" })
    return items
  }

  function generateLpHtml(lp) {
    const mainColor = sanitizeHex(lp.themeColor, "#0f766e")
    const accentColor = sanitizeHex(lp.accentColor, "#0369a1")
    const title = escapeHtml(lp.title || "ランディングページ")
    const category = escapeHtml(lp.category || "")
    const catchcopy = escapeHtml(lp.catchcopy || lp.title || "サービスのご案内")
    const subcopy = escapeHtml(lp.subcopy || "").replace(/\r?\n/g, "<br />")
    const ctaText = escapeHtml(lp.ctaText || "お問い合わせ・お申し込み")
    const ctaUrl = escapeHtml(sanitizeUrl(lp.ctaUrl))
    const features = parseFeatures(lp.features)
    const pricingLines = String(lp.pricing || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    const faqs = parseFaq(lp.faq)
    const year = new Date().getFullYear()

    const featuresHtml = features.length
      ? `<section class="lp-section" id="features">
  <div class="lp-container">
    <h2 class="lp-sec-title">選ばれる理由・特徴</h2>
    <div class="lp-feature-grid">
      ${features
        .map(
          (f) => `<div class="lp-feature-card">
        <span class="lp-feature-num">POINT ${escapeHtml(f.num)}</span>
        <h3>${escapeHtml(f.title)}</h3>
        ${f.desc ? `<p>${escapeHtml(f.desc)}</p>` : ""}
      </div>`,
        )
        .join("\n      ")}
    </div>
  </div>
</section>`
      : ""

    const pricingHtml = pricingLines.length
      ? `<section class="lp-section lp-section-alt" id="pricing">
  <div class="lp-container">
    <h2 class="lp-sec-title">料金・プラン案内</h2>
    <div class="lp-pricing-box">
      <ul>
        ${pricingLines.map((line) => `<li>${escapeHtml(line)}</li>`).join("\n        ")}
      </ul>
    </div>
  </div>
</section>`
      : ""

    const faqHtml = faqs.length
      ? `<section class="lp-section" id="faq">
  <div class="lp-container">
    <h2 class="lp-sec-title">よくある質問</h2>
    <div class="lp-faq-list">
      ${faqs
        .map(
          (item) => `<details class="lp-faq-item" open>
        <summary>Q. ${escapeHtml(item.q)}</summary>
        ${item.a ? `<p>A. ${escapeHtml(item.a)}</p>` : ""}
      </details>`,
        )
        .join("\n      ")}
    </div>
  </div>
</section>`
      : ""

    const bottomCtaHtml = lp.ctaText
      ? `<section class="lp-cta-banner" id="cta">
  <div class="lp-container">
    <h2>まずはお気軽にご相談ください</h2>
    <p>${catchcopy}</p>
    <a class="lp-btn lp-btn-light" href="${ctaUrl}">${ctaText}</a>
  </div>
</section>`
      : ""

    return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    :root {
      --main: ${mainColor};
      --accent: ${accentColor};
      --text: #1e293b;
      --muted: #52606d;
      --bg: #ffffff;
      --alt: #f8fafc;
      --border: #e2e8f0;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Yu Gothic", Meiryo, sans-serif;
      color: var(--text);
      background: var(--bg);
      line-height: 1.7;
      overflow-x: hidden;
    }
    .lp-container { max-width: 960px; margin: 0 auto; padding: 0 20px; }
    .lp-hero {
      background: linear-gradient(135deg, var(--main), var(--accent));
      color: #ffffff;
      padding: 64px 0 72px;
      text-align: center;
    }
    .lp-badge {
      display: inline-block;
      background: rgba(255, 255, 255, 0.18);
      border: 1px solid rgba(255, 255, 255, 0.35);
      padding: 4px 14px;
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 700;
      margin-bottom: 16px;
    }
    .lp-hero h1 {
      margin: 0 0 18px;
      font-size: clamp(1.55rem, 3.6vw, 2.4rem);
      line-height: 1.35;
      word-break: break-word;
    }
    .lp-subcopy {
      max-width: 680px;
      margin: 0 auto 28px;
      font-size: 1rem;
      opacity: 0.95;
    }
    .lp-btn {
      display: inline-block;
      background: #ffffff;
      color: var(--main);
      font-weight: 800;
      font-size: 1rem;
      padding: 15px 30px;
      border-radius: 999px;
      text-decoration: none;
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.22);
      transition: transform 0.15s ease, opacity 0.15s ease;
    }
    .lp-btn:hover { transform: translateY(-1px); opacity: 0.95; }
    .lp-section { padding: 56px 0; }
    .lp-section-alt { background: var(--alt); }
    .lp-sec-title {
      text-align: center;
      font-size: 1.45rem;
      margin: 0 0 32px;
      color: var(--text);
    }
    .lp-sec-title::after {
      content: "";
      display: block;
      width: 48px;
      height: 4px;
      background: var(--main);
      margin: 10px auto 0;
      border-radius: 999px;
    }
    .lp-feature-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 18px;
    }
    .lp-feature-card {
      background: #ffffff;
      border: 1px solid var(--border);
      border-top: 4px solid var(--main);
      border-radius: 12px;
      padding: 20px;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
    }
    .lp-feature-num {
      display: inline-block;
      font-size: 0.78rem;
      font-weight: 800;
      color: var(--main);
      margin-bottom: 6px;
      letter-spacing: 0.05em;
    }
    .lp-feature-card h3 { margin: 0 0 8px; font-size: 1.05rem; }
    .lp-feature-card p { margin: 0; font-size: 0.92rem; color: var(--muted); }
    .lp-pricing-box {
      background: #ffffff;
      border: 2px solid var(--main);
      border-radius: 12px;
      padding: 24px;
      max-width: 720px;
      margin: 0 auto;
    }
    .lp-pricing-box ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .lp-pricing-box li {
      padding: 12px 0;
      border-bottom: 1px solid var(--border);
      font-weight: 700;
      font-size: 1rem;
    }
    .lp-pricing-box li:last-child { border-bottom: none; }
    .lp-faq-list {
      max-width: 760px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .lp-faq-item {
      background: var(--alt);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 14px 18px;
    }
    .lp-faq-item summary {
      font-weight: 700;
      cursor: pointer;
      color: var(--text);
    }
    .lp-faq-item p {
      margin: 10px 0 0;
      font-size: 0.94rem;
      color: var(--muted);
    }
    .lp-cta-banner {
      background: linear-gradient(135deg, var(--accent), var(--main));
      color: #ffffff;
      text-align: center;
      padding: 52px 0;
    }
    .lp-cta-banner h2 { margin: 0 0 10px; font-size: 1.4rem; }
    .lp-cta-banner p { margin: 0 0 24px; opacity: 0.92; }
    .lp-footer {
      text-align: center;
      padding: 24px 16px;
      font-size: 0.82rem;
      color: var(--muted);
      border-top: 1px solid var(--border);
    }
  </style>
</head>
<body>
  <header class="lp-hero">
    <div class="lp-container">
      ${category ? `<span class="lp-badge">${category}</span>` : ""}
      <h1>${catchcopy}</h1>
      ${subcopy ? `<p class="lp-subcopy">${subcopy}</p>` : ""}
      ${lp.ctaText ? `<a class="lp-btn" href="${ctaUrl}">${ctaText}</a>` : ""}
    </div>
  </header>
  ${featuresHtml}
  ${pricingHtml}
  ${faqHtml}
  ${bottomCtaHtml}
  <footer class="lp-footer">
    &copy; ${year} ${title}
  </footer>
</body>
</html>`
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportLpHtmlFile(lp) {
    const html = generateLpHtml(lp)
    const safeId = String(lp.id || "lp")
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
    const filename = `${safeId || "landing-page"}.html`
    downloadBlob(html, filename, "text/html;charset=utf-8")
    showToast(`「${filename}」を書き出しました`)
  }

  // Tab switching
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Rendering: KPI & Filters & LP List
  function getAllCategories() {
    const set = new Set()
    state.templates.forEach((t) => {
      if (t.category) set.add(t.category)
    })
    state.lps.forEach((lp) => {
      if (lp.category) set.add(lp.category)
    })
    return Array.from(set)
  }

  function renderKpis() {
    const total = state.lps.length
    const ready = state.lps.filter((lp) => lp.status === "公開準備完了").length
    const draft = state.lps.filter((lp) => lp.status === "下書き").length
    const sections = state.lps.reduce((sum, lp) => sum + countSections(lp), 0)

    $("kpi-total").textContent = `${total}件`
    $("kpi-ready").textContent = `${ready}件`
    $("kpi-draft").textContent = `${draft}件`
    $("kpi-sections").textContent = `${sections}`
  }

  function renderCategoryOptions() {
    const categories = getAllCategories()
    const filterSelect = $("filter-category")
    const prevVal = filters.category
    filterSelect.innerHTML = `<option value="">すべて</option>${categories
      .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
      .join("")}`
    if (categories.includes(prevVal)) {
      filterSelect.value = prevVal
    } else {
      filters.category = ""
      filterSelect.value = ""
    }

    const datalist = $("category-suggestions")
    const defaultCats = ["店舗・サロン", "士業・BtoB", "教室・スクール", "住宅・生活サービス"]
    const merged = Array.from(new Set([...categories, ...defaultCats]))
    datalist.innerHTML = merged
      .map((cat) => `<option value="${escapeHtml(cat)}"></option>`)
      .join("")
  }

  function renderStatusChips() {
    const container = $("status-chips")
    const counts = {
      "": state.lps.length,
      公開準備完了: state.lps.filter((lp) => lp.status === "公開準備完了").length,
      作成中: state.lps.filter((lp) => lp.status === "作成中").length,
      下書き: state.lps.filter((lp) => lp.status === "下書き").length,
    }
    const dotColors = {
      "": "#64748b",
      公開準備完了: "#15803d",
      作成中: "#0369a1",
      下書き: "#b45309",
    }

    const items = [
      { key: "", label: "すべて" },
      { key: "公開準備完了", label: "公開準備完了" },
      { key: "作成中", label: "作成中" },
      { key: "下書き", label: "下書き" },
    ]

    container.innerHTML = items
      .map((item) => {
        const isActive = filters.status === item.key
        return `<button type="button" class="chip-btn${isActive ? " active" : ""}" data-chip-status="${escapeHtml(item.key)}">
          <span class="chip-dot" style="background:${dotColors[item.key]}"></span>
          ${escapeHtml(item.label)} (${counts[item.key]})
        </button>`
      })
      .join("")
  }

  function getStatusBadgeClass(status) {
    if (status === "公開準備完了") return "badge-status-ready"
    if (status === "作成中") return "badge-status-wip"
    return "badge-status-draft"
  }

  function getFilteredLps() {
    const kw = filters.search.trim().toLowerCase()
    return state.lps.filter((lp) => {
      if (filters.category && lp.category !== filters.category) return false
      if (filters.status && lp.status !== filters.status) return false
      if (kw) {
        const hay = [
          lp.id,
          lp.title,
          lp.category,
          lp.catchcopy,
          lp.subcopy,
          lp.ctaText,
          lp.features,
          lp.pricing,
          lp.faq,
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function renderLpList() {
    const container = $("lp-list-container")
    if (state.lps.length === 0) {
      container.innerHTML = `<div class="empty-state">
        <p><strong>登録されているLPはまだ0件です。</strong></p>
        <p>「新規LPを作成」から1枚目のLPを作るか、サンプルデータを再投入してお試しいただけます。</p>
        <div class="btn-row" style="justify-content:center;">
          <button type="button" class="btn btn-primary btn-sm" id="btn-empty-create">＋ 新規LPを作成</button>
          <button type="button" class="btn btn-warning btn-sm" id="btn-empty-reseed">サンプルデータを再投入</button>
        </div>
      </div>`
      const btnCreate = $("btn-empty-create")
      const btnReseed = $("btn-empty-reseed")
      if (btnCreate) {
        btnCreate.addEventListener("click", () => {
          resetLpForm()
          switchTab("form")
        })
      }
      if (btnReseed) {
        btnReseed.addEventListener("click", handleReseedSample)
      }
      return
    }

    const filtered = getFilteredLps()
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">
        <p>検索・絞り込み条件に一致するLPが見つかりませんでした。</p>
        <button type="button" class="btn btn-sm" id="btn-empty-clear-filter">絞り込み条件をクリア</button>
      </div>`
      const btnClear = $("btn-empty-clear-filter")
      if (btnClear) {
        btnClear.addEventListener("click", resetFilters)
      }
      return
    }

    container.innerHTML = filtered
      .map((lp) => {
        const mainColor = sanitizeHex(lp.themeColor, "#0f766e")
        const accentColor = sanitizeHex(lp.accentColor, "#0369a1")
        const secCount = countSections(lp)
        const featureCount = parseFeatures(lp.features).length
        return `<article class="record-card" style="border-left-color:${mainColor}" data-lp-id="${escapeHtml(lp.id)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(lp.id)} ／ 更新日：${escapeHtml(lp.updatedAt)}</div>
              <h3 class="record-title">${escapeHtml(lp.title)}</h3>
            </div>
            <div class="record-badges">
              <span class="badge ${getStatusBadgeClass(lp.status)}">${escapeHtml(lp.status)}</span>
              <span class="badge badge-category">${escapeHtml(lp.category)}</span>
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">構成セクション数</span>
              <span class="meta-value">${secCount}セクション（特徴${featureCount}件）</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">CTAボタン文言</span>
              <span class="meta-value">${escapeHtml(lp.ctaText || "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">テーマ色</span>
              <span class="meta-value color-inline">
                <span class="master-swatch" style="background:${mainColor}"></span>
                <span class="master-swatch" style="background:${accentColor}"></span>
                ${escapeHtml(mainColor)}
              </span>
            </div>
            <div class="meta-item">
              <span class="meta-label">CTAリンク先</span>
              <span class="meta-value">${escapeHtml(lp.ctaUrl || "未設定")}</span>
            </div>
          </div>

          <div class="record-copy-preview">
            <p class="record-catchcopy">${escapeHtml(lp.catchcopy)}</p>
            ${lp.subcopy ? `<p class="record-subcopy">${escapeHtml(lp.subcopy)}</p>` : ""}
          </div>

          <div class="record-footer">
            <div class="quick-status-wrap">
              <label class="meta-label" for="qs-${escapeHtml(lp.id)}">ステータス変更</label>
              <select class="quick-status-select" id="qs-${escapeHtml(lp.id)}" data-action="quick-status" data-id="${escapeHtml(lp.id)}">
                ${STATUS_LIST.map(
                  (st) =>
                    `<option value="${escapeHtml(st)}"${lp.status === st ? " selected" : ""}>${escapeHtml(st)}</option>`,
                ).join("")}
              </select>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="preview" data-id="${escapeHtml(lp.id)}">
                👁 プレビュー
              </button>
              <button type="button" class="btn btn-primary btn-sm" data-action="export-html" data-id="${escapeHtml(lp.id)}">
                ⬇ HTML書き出し
              </button>
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(lp.id)}">
                ✏️ 編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(lp.id)}">
                削除
              </button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  // Rendering: Form selectors (templates & color presets)
  function renderFormSelectors() {
    const tplSelect = $("form-template-select")
    const prevTpl = tplSelect.value
    tplSelect.innerHTML = `<option value="">テンプレートを選択...</option>${state.templates
      .map(
        (t) =>
          `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（${escapeHtml(t.category)}）</option>`,
      )
      .join("")}`
    if (state.templates.some((t) => t.id === prevTpl)) {
      tplSelect.value = prevTpl
    }

    const colorSelect = $("lp-color-preset")
    const prevColor = colorSelect.value
    colorSelect.innerHTML = `<option value="">カスタム色を使用</option>${state.colorPresets
      .map(
        (c) =>
          `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（${escapeHtml(c.mainHex)} / ${escapeHtml(c.accentHex)}）</option>`,
      )
      .join("")}`
    if (state.colorPresets.some((c) => c.id === prevColor)) {
      colorSelect.value = prevColor
    }
  }

  // Rendering: Master lists
  function renderTemplateList() {
    const container = $("template-list")
    if (state.templates.length === 0) {
      container.innerHTML = `<div class="empty-inline">テンプレートはまだ登録されていません。下のフォームから追加できます。</div>`
      return
    }
    container.innerHTML = state.templates
      .map(
        (t) => `<div class="master-item">
        <div class="master-info">
          <div class="master-title-row">
            <span class="master-name">${escapeHtml(t.name)}</span>
            <span class="badge badge-category">${escapeHtml(t.category)}</span>
          </div>
          <div class="master-desc">コピー：${escapeHtml(t.defaultCatchcopy)}</div>
          <div class="master-desc">CTA：${escapeHtml(t.defaultCta)}</div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-tpl-action="edit" data-id="${escapeHtml(t.id)}">編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-tpl-action="delete" data-id="${escapeHtml(t.id)}">削除</button>
        </div>
      </div>`,
      )
      .join("")
  }

  function renderColorList() {
    const container = $("color-list")
    if (state.colorPresets.length === 0) {
      container.innerHTML = `<div class="empty-inline">カラープリセットはまだ登録されていません。下のフォームから追加できます。</div>`
      return
    }
    container.innerHTML = state.colorPresets
      .map(
        (c) => `<div class="master-item">
        <div class="master-info">
          <div class="master-title-row">
            <span class="master-swatch" style="background:${sanitizeHex(c.mainHex, "#0f766e")}"></span>
            <span class="master-swatch" style="background:${sanitizeHex(c.accentHex, "#0369a1")}"></span>
            <span class="master-name">${escapeHtml(c.name)}</span>
          </div>
          <div class="master-desc">メイン：${escapeHtml(c.mainHex)} ／ アクセント：${escapeHtml(c.accentHex)}</div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-clr-action="edit" data-id="${escapeHtml(c.id)}">編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-clr-action="delete" data-id="${escapeHtml(c.id)}">削除</button>
        </div>
      </div>`,
      )
      .join("")
  }

  function renderAll() {
    renderKpis()
    renderCategoryOptions()
    renderStatusChips()
    renderLpList()
    renderFormSelectors()
    renderTemplateList()
    renderColorList()
    updateStorageUI()
  }

  // LP Form helpers
  function setLpColorInputs(mainHex, accentHex) {
    const safeMain = sanitizeHex(mainHex, "#0f766e")
    const safeAccent = sanitizeHex(accentHex, "#0369a1")
    $("lp-theme-color").value = safeMain
    $("lp-theme-color-hex").value = safeMain
    $("lp-accent-color").value = safeAccent
    $("lp-accent-color-hex").value = safeAccent
  }

  function resetLpForm() {
    editingLpId = null
    $("lp-id").value = ""
    $("lp-form").reset()
    $("lp-status").value = "公開準備完了"
    $("lp-color-preset").value = ""
    setLpColorInputs("#0f766e", "#0369a1")
    $("form-heading").textContent = "新規LPを作成"
    $("btn-lp-submit").textContent = "LPを保存する"
    $("lp-edit-banner").classList.add("hidden")
  }

  function loadLpIntoForm(lp) {
    editingLpId = lp.id
    $("lp-id").value = lp.id
    $("lp-title").value = lp.title
    $("lp-category").value = lp.category
    $("lp-status").value = lp.status
    $("lp-catchcopy").value = lp.catchcopy
    $("lp-subcopy").value = lp.subcopy
    $("lp-cta-text").value = lp.ctaText
    $("lp-cta-url").value = lp.ctaUrl
    $("lp-features").value = lp.features
    $("lp-pricing").value = lp.pricing
    $("lp-faq").value = lp.faq
    $("lp-color-preset").value = state.colorPresets.some((c) => c.id === lp.colorPresetId)
      ? lp.colorPresetId
      : ""
    setLpColorInputs(lp.themeColor, lp.accentColor)

    $("form-heading").textContent = `LPを編集（${lp.id}）`
    $("btn-lp-submit").textContent = "変更を保存する"
    $("lp-edit-banner-text").textContent = `編集中：${lp.id}「${lp.title}」`
    $("lp-edit-banner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function readLpFormValues() {
    return {
      id: editingLpId || generateNextId("LP", state.lps),
      title: $("lp-title").value.trim(),
      category: $("lp-category").value.trim(),
      status: STATUS_LIST.includes($("lp-status").value) ? $("lp-status").value : "下書き",
      catchcopy: $("lp-catchcopy").value.trim(),
      subcopy: $("lp-subcopy").value.trim(),
      ctaText: $("lp-cta-text").value.trim(),
      ctaUrl: $("lp-cta-url").value.trim(),
      features: $("lp-features").value.trim(),
      pricing: $("lp-pricing").value.trim(),
      faq: $("lp-faq").value.trim(),
      themeColor: sanitizeHex($("lp-theme-color-hex").value, "#0f766e"),
      accentColor: sanitizeHex($("lp-accent-color-hex").value, "#0369a1"),
      colorPresetId: $("lp-color-preset").value || "",
      updatedAt: getTodayString(),
    }
  }

  async function handleLpFormSubmit(e) {
    e.preventDefault()
    const data = readLpFormValues()
    if (!data.title) {
      showToast("LPタイトルを入力してください")
      $("lp-title").focus()
      return
    }
    if (!data.category) {
      showToast("カテゴリを入力してください")
      $("lp-category").focus()
      return
    }
    if (!data.catchcopy) {
      showToast("キャッチコピーを入力してください")
      $("lp-catchcopy").focus()
      return
    }

    if (editingLpId) {
      const idx = state.lps.findIndex((item) => item.id === editingLpId)
      if (idx !== -1) {
        state.lps[idx] = data
      } else {
        state.lps.unshift(data)
      }
      showToast(`「${data.title}」を更新しました`)
    } else {
      state.lps.unshift(data)
      showToast(`「${data.title}」を新規登録しました`)
    }

    await saveState()
    resetLpForm()
    renderAll()
    switchTab("list")
  }

  async function handleDeleteLp(id) {
    const target = state.lps.find((item) => item.id === id)
    if (!target) return
    if (!window.confirm(`LP「${target.title}」（${target.id}）を削除しますか？`)) {
      return
    }
    state.lps = state.lps.filter((item) => item.id !== id)
    if (editingLpId === id) {
      resetLpForm()
    }
    if (previewingLp && previewingLp.id === id) {
      closePreviewModal()
    }
    await saveState()
    renderAll()
    showToast(`「${target.title}」を削除しました`)
  }

  async function handleQuickStatusChange(id, newStatus) {
    const target = state.lps.find((item) => item.id === id)
    if (!target || !STATUS_LIST.includes(newStatus)) return
    target.status = newStatus
    target.updatedAt = getTodayString()
    await saveState()
    renderAll()
    showToast(`「${target.title}」を「${newStatus}」へ変更しました`)
  }

  // Template CRUD
  function resetTemplateForm() {
    editingTemplateId = null
    $("template-id").value = ""
    $("template-form").reset()
    $("btn-template-submit").textContent = "テンプレートを追加"
    $("template-edit-banner").classList.add("hidden")
  }

  function loadTemplateIntoForm(tpl) {
    editingTemplateId = tpl.id
    $("template-id").value = tpl.id
    $("template-name").value = tpl.name
    $("template-category").value = tpl.category
    $("template-catchcopy").value = tpl.defaultCatchcopy
    $("template-cta").value = tpl.defaultCta
    $("btn-template-submit").textContent = "テンプレートを更新"
    $("template-edit-banner-text").textContent = `編集中：${tpl.name}`
    $("template-edit-banner").classList.remove("hidden")
    $("template-name").focus()
  }

  async function handleTemplateSubmit(e) {
    e.preventDefault()
    const name = $("template-name").value.trim()
    const category = $("template-category").value.trim()
    const defaultCatchcopy = $("template-catchcopy").value.trim()
    const defaultCta = $("template-cta").value.trim()

    if (!name || !category || !defaultCatchcopy || !defaultCta) {
      showToast("テンプレートの全必須項目を入力してください")
      return
    }

    if (editingTemplateId) {
      const idx = state.templates.findIndex((t) => t.id === editingTemplateId)
      if (idx !== -1) {
        state.templates[idx] = {
          id: editingTemplateId,
          name,
          category,
          defaultCatchcopy,
          defaultCta,
        }
      }
      showToast(`テンプレート「${name}」を更新しました`)
    } else {
      state.templates.push({
        id: generateNextId("TPL", state.templates),
        name,
        category,
        defaultCatchcopy,
        defaultCta,
      })
      showToast(`テンプレート「${name}」を追加しました`)
    }

    await saveState()
    resetTemplateForm()
    renderAll()
  }

  async function handleDeleteTemplate(id) {
    const target = state.templates.find((t) => t.id === id)
    if (!target) return
    if (!window.confirm(`テンプレート「${target.name}」を削除しますか？`)) {
      return
    }
    state.templates = state.templates.filter((t) => t.id !== id)
    if (editingTemplateId === id) {
      resetTemplateForm()
    }
    await saveState()
    renderAll()
    showToast(`テンプレート「${target.name}」を削除しました`)
  }

  // Brand Color Preset CRUD
  function resetColorForm() {
    editingColorId = null
    $("color-id").value = ""
    $("color-form").reset()
    $("color-main-picker").value = "#0f766e"
    $("color-main-hex").value = "#0f766e"
    $("color-accent-picker").value = "#0369a1"
    $("color-accent-hex").value = "#0369a1"
    $("btn-color-submit").textContent = "カラープリセットを追加"
    $("color-edit-banner").classList.add("hidden")
  }

  function loadColorIntoForm(clr) {
    editingColorId = clr.id
    $("color-id").value = clr.id
    $("color-name").value = clr.name
    $("color-main-picker").value = sanitizeHex(clr.mainHex, "#0f766e")
    $("color-main-hex").value = sanitizeHex(clr.mainHex, "#0f766e")
    $("color-accent-picker").value = sanitizeHex(clr.accentHex, "#0369a1")
    $("color-accent-hex").value = sanitizeHex(clr.accentHex, "#0369a1")
    $("btn-color-submit").textContent = "カラープリセットを更新"
    $("color-edit-banner-text").textContent = `編集中：${clr.name}`
    $("color-edit-banner").classList.remove("hidden")
    $("color-name").focus()
  }

  async function handleColorSubmit(e) {
    e.preventDefault()
    const name = $("color-name").value.trim()
    const mainRaw = $("color-main-hex").value.trim()
    const accentRaw = $("color-accent-hex").value.trim()

    if (!name) {
      showToast("プリセット名を入力してください")
      $("color-name").focus()
      return
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(mainRaw) || !/^#[0-9a-fA-F]{6}$/.test(accentRaw)) {
      showToast("カラーコードは #0f766e のような6桁HEX形式で入力してください")
      return
    }

    const mainHex = mainRaw.toLowerCase()
    const accentHex = accentRaw.toLowerCase()

    if (editingColorId) {
      const idx = state.colorPresets.findIndex((c) => c.id === editingColorId)
      if (idx !== -1) {
        state.colorPresets[idx] = { id: editingColorId, name, mainHex, accentHex }
      }
      showToast(`カラープリセット「${name}」を更新しました`)
    } else {
      state.colorPresets.push({
        id: generateNextId("CLR", state.colorPresets),
        name,
        mainHex,
        accentHex,
      })
      showToast(`カラープリセット「${name}」を追加しました`)
    }

    await saveState()
    resetColorForm()
    renderAll()
  }

  async function handleDeleteColor(id) {
    const target = state.colorPresets.find((c) => c.id === id)
    if (!target) return
    if (!window.confirm(`カラープリセット「${target.name}」を削除しますか？`)) {
      return
    }
    state.colorPresets = state.colorPresets.filter((c) => c.id !== id)
    state.lps.forEach((lp) => {
      if (lp.colorPresetId === id) lp.colorPresetId = ""
    })
    if (editingColorId === id) {
      resetColorForm()
    }
    await saveState()
    renderAll()
    showToast(`カラープリセット「${target.name}」を削除しました`)
  }

  // Preview Modal
  function openPreviewModal(lp) {
    previewingLp = lp
    $("preview-modal-title").textContent = lp.title || "LPプレビュー"
    $("preview-modal-subtitle").textContent =
      `カテゴリ：${lp.category || "未設定"} ／ セクション数：${countSections(lp)}`
    $("preview-iframe").srcdoc = generateLpHtml(lp)
    $("preview-stage").classList.remove("is-mobile")
    $("btn-preview-desktop").classList.add("active")
    $("btn-preview-mobile").classList.remove("active")
    $("preview-modal").classList.remove("hidden")
    document.body.style.overflow = "hidden"
  }

  function closePreviewModal() {
    previewingLp = null
    $("preview-modal").classList.add("hidden")
    $("preview-iframe").srcdoc = ""
    document.body.style.overflow = ""
  }

  // Data Export / Import / Reseed / Reset
  function csvCell(val) {
    const str = String(val ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function handleExportCsv() {
    const headers = [
      "ID",
      "LPタイトル",
      "カテゴリ",
      "ステータス",
      "キャッチコピー",
      "サブコピー",
      "CTAボタン文言",
      "CTAリンクURL",
      "特徴3つ",
      "料金・プラン案内",
      "よくある質問",
      "メイン色HEX",
      "アクセント色HEX",
      "セクション数",
      "更新日",
    ]
    const rows = state.lps.map((lp) =>
      [
        lp.id,
        lp.title,
        lp.category,
        lp.status,
        lp.catchcopy,
        lp.subcopy,
        lp.ctaText,
        lp.ctaUrl,
        lp.features,
        lp.pricing,
        lp.faq,
        lp.themeColor,
        lp.accentColor,
        countSections(lp),
        lp.updatedAt,
      ]
        .map(csvCell)
        .join(","),
    )
    const csv = `\uFEFF${[headers.map(csvCell).join(","), ...rows].join("\r\n")}`
    downloadBlob(csv, `peraichi-daitai-lps-${getTodayString()}.csv`, "text/csv;charset=utf-8")
    showToast("UTF-8（BOM付き）CSVを書き出しました")
  }

  function handleExportJson() {
    const json = JSON.stringify(state, null, 2)
    downloadBlob(
      json,
      `peraichi-daitai-backup-${getTodayString()}.json`,
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました")
  }

  async function handleImportJson(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = ""
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.lps)) {
        showToast("バックアップJSONの形式が正しくありません")
        return
      }
      if (
        !window.confirm(
          `選択したJSONファイル（LP ${parsed.lps.length}件）で現在のデータを上書き復元しますか？`,
        )
      ) {
        return
      }
      state = normalizeState(parsed)
      resetFilters()
      resetLpForm()
      resetTemplateForm()
      resetColorForm()
      closePreviewModal()
      await saveState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    }
  }

  async function handleReseedSample() {
    if (
      !window.confirm(
        "現在のデータを上書きして、サンプルデータ（LP4件・テンプレート3件・カラー3件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSampleData()
    resetFilters()
    resetLpForm()
    resetTemplateForm()
    resetColorForm()
    closePreviewModal()
    await saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  async function handleResetAll() {
    if (
      !window.confirm(
        "すべてのLP・テンプレート・カラープリセットを完全に削除して0件に初期化しますか？この操作は取り消せません。",
      )
    ) {
      return
    }
    state = { version: 1, lps: [], templates: [], colorPresets: [] }
    resetFilters()
    resetLpForm()
    resetTemplateForm()
    resetColorForm()
    closePreviewModal()
    await saveState()
    renderAll()
    showToast("すべてのデータを0件に初期化しました")
  }

  function resetFilters() {
    filters.search = ""
    filters.category = ""
    filters.status = ""
    $("filter-search").value = ""
    $("filter-category").value = ""
    $("filter-status").value = ""
    renderStatusChips()
    renderLpList()
  }

  // Sync color picker <-> hex input helper
  function bindColorSync(pickerId, hexId, onCustomChange) {
    const picker = $(pickerId)
    const hex = $(hexId)
    picker.addEventListener("input", () => {
      hex.value = picker.value.toLowerCase()
      if (onCustomChange) onCustomChange()
    })
    hex.addEventListener("input", () => {
      const val = hex.value.trim()
      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
        picker.value = val.toLowerCase()
        if (onCustomChange) onCustomChange()
      }
    })
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Header new button
    $("btn-header-new").addEventListener("click", () => {
      resetLpForm()
      switchTab("form")
    })

    // Storage bar & Data tab folder controls
    $("btn-bar-connect").addEventListener("click", connectDirectory)
    $("btn-bar-reconnect").addEventListener("click", reconnectDirectory)
    $("btn-data-connect").addEventListener("click", connectDirectory)
    $("btn-data-disconnect").addEventListener("click", disconnectDirectory)

    // Filters
    $("filter-search").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderLpList()
    })
    $("filter-category").addEventListener("change", (e) => {
      filters.category = e.target.value
      renderLpList()
    })
    $("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderStatusChips()
      renderLpList()
    })
    $("btn-filter-reset").addEventListener("click", resetFilters)

    $("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      $("filter-status").value = filters.status
      renderStatusChips()
      renderLpList()
    })

    // LP list actions (event delegation)
    $("lp-list-container").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const lp = state.lps.find((item) => item.id === id)
      if (!lp) return

      if (action === "preview") {
        openPreviewModal(lp)
      } else if (action === "export-html") {
        exportLpHtmlFile(lp)
      } else if (action === "edit") {
        loadLpIntoForm(lp)
      } else if (action === "delete") {
        handleDeleteLp(id)
      }
    })

    $("lp-list-container").addEventListener("change", (e) => {
      const sel = e.target.closest('[data-action="quick-status"]')
      if (!sel) return
      handleQuickStatusChange(sel.dataset.id, sel.value)
    })

    // LP Form
    $("lp-form").addEventListener("submit", handleLpFormSubmit)
    $("btn-lp-reset").addEventListener("click", () => {
      if (window.confirm("入力中の内容をクリアしますか？")) {
        resetLpForm()
      }
    })
    $("btn-lp-edit-cancel").addEventListener("click", () => {
      resetLpForm()
      showToast("編集をキャンセルしました")
    })
    $("btn-form-preview").addEventListener("click", () => {
      const draft = readLpFormValues()
      openPreviewModal(draft)
    })

    $("btn-apply-template").addEventListener("click", () => {
      const tplId = $("form-template-select").value
      if (!tplId) {
        showToast("反映するテンプレートを選択してください")
        return
      }
      const tpl = state.templates.find((t) => t.id === tplId)
      if (!tpl) return
      $("lp-category").value = tpl.category
      $("lp-catchcopy").value = tpl.defaultCatchcopy
      $("lp-cta-text").value = tpl.defaultCta
      if (!$("lp-title").value.trim()) {
        $("lp-title").value = `${tpl.name}（新規）`
      }
      showToast(`テンプレート「${tpl.name}」を反映しました`)
    })

    $("lp-color-preset").addEventListener("change", (e) => {
      const preset = state.colorPresets.find((c) => c.id === e.target.value)
      if (preset) {
        setLpColorInputs(preset.mainHex, preset.accentHex)
      }
    })

    bindColorSync("lp-theme-color", "lp-theme-color-hex", () => {
      $("lp-color-preset").value = ""
    })
    bindColorSync("lp-accent-color", "lp-accent-color-hex", () => {
      $("lp-color-preset").value = ""
    })

    // Master: Templates
    $("template-form").addEventListener("submit", handleTemplateSubmit)
    $("btn-template-cancel").addEventListener("click", resetTemplateForm)
    $("template-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tpl-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.tplAction
      if (action === "edit") {
        const tpl = state.templates.find((t) => t.id === id)
        if (tpl) loadTemplateIntoForm(tpl)
      } else if (action === "delete") {
        handleDeleteTemplate(id)
      }
    })

    // Master: Color Presets
    $("color-form").addEventListener("submit", handleColorSubmit)
    $("btn-color-cancel").addEventListener("click", resetColorForm)
    bindColorSync("color-main-picker", "color-main-hex")
    bindColorSync("color-accent-picker", "color-accent-hex")
    $("color-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-clr-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.clrAction
      if (action === "edit") {
        const clr = state.colorPresets.find((c) => c.id === id)
        if (clr) loadColorIntoForm(clr)
      } else if (action === "delete") {
        handleDeleteColor(id)
      }
    })

    // Preview Modal controls
    $("btn-preview-close").addEventListener("click", closePreviewModal)
    $("preview-modal").addEventListener("click", (e) => {
      if (e.target === $("preview-modal")) closePreviewModal()
    })
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("preview-modal").classList.contains("hidden")) {
        closePreviewModal()
      }
    })
    $("btn-preview-desktop").addEventListener("click", () => {
      $("preview-stage").classList.remove("is-mobile")
      $("btn-preview-desktop").classList.add("active")
      $("btn-preview-mobile").classList.remove("active")
    })
    $("btn-preview-mobile").addEventListener("click", () => {
      $("preview-stage").classList.add("is-mobile")
      $("btn-preview-mobile").classList.add("active")
      $("btn-preview-desktop").classList.remove("active")
    })
    $("btn-preview-download").addEventListener("click", () => {
      if (previewingLp) exportLpHtmlFile(previewingLp)
    })

    // Data tab
    $("btn-export-csv").addEventListener("click", handleExportCsv)
    $("btn-export-json").addEventListener("click", handleExportJson)
    $("input-import-json").addEventListener("change", handleImportJson)
    $("btn-reseed-sample").addEventListener("click", handleReseedSample)
    $("btn-reset-all").addEventListener("click", handleResetAll)
  }

  // Initialize
  bindEvents()
  renderAll()
  initFileSystem()
})()
