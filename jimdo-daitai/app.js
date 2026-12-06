;(() => {
  "use strict"

  const STORAGE_KEY = "jimdo_daitai_site_builder_v1"
  const FILE_NAME = "jimdo-daitai-data.json"
  const IDB_NAME = "jimdo_daitai_fs_handles_v1"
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
          name: "飲食店・カフェ基本構成",
          category: "飲食・カフェ",
          defaultCatchcopy: "毎朝手づくりで届ける、地域の皆さまに愛される焼きたての味。",
          defaultCta: "お席のご予約・お取り置きはこちら",
        },
        {
          id: "TPL-002",
          name: "クリニック・医院ホームページ",
          category: "医療・クリニック",
          defaultCatchcopy: "ご家族みんなが安心して通える、丁寧な説明と痛みに配慮した診療。",
          defaultCta: "Web初診予約・お問い合わせ",
        },
        {
          id: "TPL-003",
          name: "地域工務店・リフォーム会社",
          category: "建設・リフォーム",
          defaultCatchcopy: "住まいの小さな修繕から全面リフォームまで、地元職人が誠実に対応。",
          defaultCta: "無料現地調査・お見積りを申し込む",
        },
        {
          id: "TPL-004",
          name: "サロン・教室向けサイト",
          category: "美容・サロン",
          defaultCatchcopy: "忙しい日常を忘れる落ち着いた空間で、あなたらしい魅力を引き出します。",
          defaultCta: "Web予約・体験お申し込み",
        },
      ],
      colorPresets: [
        {
          id: "CLR-001",
          name: "温もりベーカリーブラウン",
          mainHex: "#9a3412",
          accentHex: "#b45309",
        },
        {
          id: "CLR-002",
          name: "清潔メディカルティール",
          mainHex: "#0f766e",
          accentHex: "#0369a1",
        },
        {
          id: "CLR-003",
          name: "誠実コーポレートネイビー",
          mainHex: "#1e3a8a",
          accentHex: "#0f766e",
        },
        {
          id: "CLR-004",
          name: "上品ボタニカルグリーン",
          mainHex: "#166534",
          accentHex: "#65a30d",
        },
      ],
      sites: [
        {
          id: "SITE-001",
          name: "ベーカリー＆カフェ 麦の穂",
          category: "飲食・カフェ",
          status: "公開準備完了",
          catchcopy: "毎朝6時に焼き上げる、国産小麦と天然酵母のやさしいパン。",
          about:
            "東京都世田谷区の住宅街で12年愛される町のベーカリーです。北海道産小麦と自家製天然酵母を使い、小さなお子様からご年配の方まで毎日食べたくなるパンとハンドドリップ珈琲をご用意しています。",
          strengths: [
            "北海道産小麦100%使用｜香り高い「春よ恋」を独自ブレンドし、もっちりとした食感に仕上げています。",
            "自家製レーズン酵母｜じっくり18時間低温熟成させることで、小麦本来の甘みを引き出します。",
            "併設イートイン12席｜焼きたてパンと一緒に自家焙煎ブレンド珈琲をお楽しみいただけます。",
          ].join("\n"),
          menus: [
            "天然酵母の角食パン（1斤）｜420円（税込）※毎朝8時焼き上がり",
            "発酵バターのクロワッサン｜290円（税込）",
            "季節野菜とチキンのフォカッチャ｜360円（税込）",
            "モーニングセット（トースト＋珈琲）｜680円（税込）※7:00〜10:30",
          ].join("\n"),
          hours: "7:00〜18:00（定休日：水曜・第2木曜）",
          phone: "03-5432-1098",
          address: "東京都世田谷区桜新町2-14-8（東急田園都市線 桜新町駅 徒歩4分）",
          ctaText: "お取り置き・ご予約フォームへ",
          ctaUrl: "https://example.com/muginoho/reserve",
          themeColor: "#9a3412",
          accentColor: "#b45309",
          colorPresetId: "CLR-001",
          updatedAt: "2026-04-12",
        },
        {
          id: "SITE-002",
          name: "あおばデンタルクリニック",
          category: "医療・クリニック",
          status: "公開準備完了",
          catchcopy: "ご家族みんなが安心して通える、わかりやすい説明と痛みに配慮した歯科診療。",
          about:
            "横浜市青葉区のかかりつけ歯科医院として、予防歯科・小児歯科・一般歯科を幅広く診療しています。口腔内写真を用いた丁寧なカウンセリングと、バリアフリー設計の院内でどなたでも通いやすい環境を整えています。",
          strengths: [
            "わかりやすい視覚的説明｜モニターで現在の状態を共有し、納得いただいてから治療を開始します。",
            "痛みに配慮した麻酔技術｜表面麻酔と極細針を採用し、歯科が苦手な方の負担を軽減します。",
            "キッズスペース・駐車場6台完備｜ベビーカーのまま診療室へ入れるバリアフリー設計です。",
          ].join("\n"),
          menus: [
            "一般歯科・虫歯治療｜各種健康保険適用",
            "定期検診・クリーニング（PMTC）｜保険適用（約3,000円前後）",
            "小児歯科・フッ素塗布｜乳幼児医療証対応",
            "ホームホワイトニング（上下）｜27,500円（税込・自費）",
          ].join("\n"),
          hours: "9:30〜13:00 / 14:30〜18:30（休診：木曜・日曜・祝日）",
          phone: "045-901-2345",
          address: "神奈川県横浜市青葉区あざみ野1-8-12（あざみ野駅 西口徒歩5分）",
          ctaText: "24時間Web診療予約はこちら",
          ctaUrl: "https://example.com/aoba-dental/booking",
          themeColor: "#0f766e",
          accentColor: "#0369a1",
          colorPresetId: "CLR-002",
          updatedAt: "2026-04-14",
        },
        {
          id: "SITE-003",
          name: "株式会社丸山工務店",
          category: "建設・リフォーム",
          status: "公開準備完了",
          catchcopy: "住まいの小さな修繕から全面リフォームまで、地元さいたまの職人が誠実に対応。",
          about:
            "昭和58年創業。埼玉県さいたま市を中心に2,400件以上の住宅施工・リフォームを手がけてきました。中間マージンのない自社職人施工と、引き渡し後10年間の定期点検で長く安心できる住まいづくりを支えます。",
          strengths: [
            "自社大工による一貫施工｜ご相談から現場管理・アフター点検まで同じ担当者が責任を持って対応します。",
            "明朗な項目別お見積り｜工事内容を1項目ずつ丁寧にご説明し、契約後の不当な追加請求は一切行いません。",
            "補助金申請もフルサポート｜断熱窓・省エネ給湯器など国や自治体のリフォーム補助金活用をお手伝いします。",
          ].join("\n"),
          menus: [
            "キッチン・浴室・トイレ水回り4点パック｜148万円〜（税込・工事費込）",
            "外壁・屋根塗装プラン（30坪目安）｜88万円〜（税込）",
            "内窓（二重窓）断熱リフォーム｜1箇所 6.5万円〜（補助金対象）",
            "手すり設置・段差解消バリアフリー工事｜現地調査・見積無料",
          ].join("\n"),
          hours: "8:30〜17:30（定休日：日曜・祝日 ※事前予約で日曜相談可）",
          phone: "048-654-3210",
          address: "埼玉県さいたま市浦和区高砂3-10-4（JR浦和駅 徒歩8分）",
          ctaText: "無料現地調査・お見積りを依頼する",
          ctaUrl: "https://example.com/maruyama-koumuten/contact",
          themeColor: "#1e3a8a",
          accentColor: "#0f766e",
          colorPresetId: "CLR-003",
          updatedAt: "2026-04-11",
        },
        {
          id: "SITE-004",
          name: "ヘアサロン Lino（リノ）",
          category: "美容・サロン",
          status: "作成中",
          catchcopy:
            "髪質改善と再現性の高いカットで、毎朝のスタイリングが楽になるプライベートサロン。",
          about:
            "大阪・堀江の落ち着いた3席のみのプライベートヘアサロンです。一人ひとりの骨格と髪質に合わせたカウンセリングを大切にし、自宅でもサロン帰りのツヤとまとまりが続くスタイルをご提案します。",
          strengths: [
            "マンツーマン施術｜カウンセリングから仕上げまで専属スタイリストが丁寧に向き合います。",
            "低ダメージ薬剤を厳選｜頭皮と髪にやさしいオーガニックカラー・弱酸性ストレートを採用。",
            "完全予約制の半個室空間｜周囲を気にせずリラックスして過ごせる空間づくりを心がけています。",
          ].join("\n"),
          menus: [
            "似合わせカット＋炭酸泉シャンプー｜6,600円（税込）",
            "髪質改善トリートメント＋カラー｜14,300円（税込）",
            "ヘッドスパ（40分・アロマ選択可）｜5,500円（税込）",
          ].join("\n"),
          hours: "10:00〜20:00（定休日：月曜・第3火曜）",
          phone: "06-6531-7890",
          address: "大阪府大阪市西区南堀江1-18-5 リノビル2F（四ツ橋駅 徒歩4分）",
          ctaText: "空き状況の確認・Web予約",
          ctaUrl: "https://example.com/salon-lino/reserve",
          themeColor: "#166534",
          accentColor: "#65a30d",
          colorPresetId: "CLR-004",
          updatedAt: "2026-04-15",
        },
        {
          id: "SITE-005",
          name: "税理士法人ひかりパートナーズ",
          category: "士業・法人サービス",
          status: "公開準備完了",
          catchcopy: "東海エリアの中小企業・個人事業主の成長を、クラウド会計と節税提案で伴走支援。",
          about:
            "名古屋市を拠点に、創業融資・法人成り・クラウド会計導入・相続対策までワンストップで支援する税理士法人です。難しい税務用語を使わず、経営の数字をわかりやすく可視化します。",
          strengths: [
            "freee・マネーフォワード認定アドバイザー｜領収書や通帳の自動連携で経理作業を大幅に省力化します。",
            "毎月数字が見える月次レポート｜決算直前に慌てないよう、3ヶ月前から納税予測と節税対策をご提案。",
            "初回60分無料相談｜オンライン（Zoom）でもご来所でも、税理士本人が直接ご相談を承ります。",
          ].join("\n"),
          menus: [
            "個人事業主 確定申告・顧問プラン｜月額 16,500円〜（税込）",
            "法人 税務顧問スタンダードプラン｜月額 27,500円〜（税込）",
            "創業融資・事業計画書作成サポート｜着手金0円＋成功報酬3%",
          ].join("\n"),
          hours: "9:00〜18:00（定休日：土曜・日曜・祝日）",
          phone: "052-201-4567",
          address: "愛知県名古屋市中区栄2-4-12 ひかりビル5F（地下鉄伏見駅 徒歩3分）",
          ctaText: "無料オンライン相談を予約する",
          ctaUrl: "https://example.com/hikari-tax/contact",
          themeColor: "#1e3a8a",
          accentColor: "#0f766e",
          colorPresetId: "CLR-003",
          updatedAt: "2026-04-13",
        },
        {
          id: "SITE-006",
          name: "こども音楽教室 どれみ",
          category: "教室・スクール",
          status: "下書き",
          catchcopy: "「弾けた！」の笑顔を育む、3歳から小学生のための個人ピアノ＆リトミック教室。",
          about:
            "福岡市早良区で開講10年目の音楽教室です。音大出身の講師が、お子様一人ひとりのペースと性格に合わせて「音楽って楽しい！」と感じられるレッスンを行っています。",
          strengths: [
            "グランドピアノ2台完備の防音室｜本物の響きに触れながら耳と表現力を育てます。",
            "年1回のホール発表会｜目標に向かって練習する経験が、お子様の大きな自信につながります。",
            "振替レッスン対応｜急な体調不良や学校行事の際も、月1回まで無料で振替可能です。",
          ].join("\n"),
          menus: [
            "リトミックコース（3歳〜年少・月3回）｜月額 6,600円（税込）",
            "こどもピアノ個人レッスン（30分・年間40回）｜月額 8,800円（税込）",
            "体験レッスン（30分・カウンセリング込）｜1,000円（税込・ご入会時返金）",
          ].join("\n"),
          hours: "13:00〜19:30（レッスン曜日：火〜土曜）",
          phone: "092-841-6789",
          address: "福岡県福岡市早良区西新4-9-21（地下鉄西新駅 徒歩6分）",
          ctaText: "体験レッスンに申し込む",
          ctaUrl: "https://example.com/doremi-music/trial",
          themeColor: "#9a3412",
          accentColor: "#b45309",
          colorPresetId: "CLR-001",
          updatedAt: "2026-04-16",
        },
      ],
    }
  }

  let state = createSampleData()
  let activeTab = "list"
  let filters = { search: "", category: "", status: "" }
  let directoryHandle = null
  let hasStoredHandleNeedsReconnect = false
  let lastSavedAt = ""
  let currentPreviewSite = null
  let toastTimer = null

  /* ---------- IndexedDB for FileSystemDirectoryHandle ---------- */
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
      // ignore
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
      // ignore
    }
  }

  /* ---------- Utilities ---------- */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function sanitizeColor(hex, fallback) {
    const str = String(hex || "").trim()
    return /^#[0-9a-fA-F]{6}$/.test(str) ? str.toLowerCase() : fallback
  }

  function sanitizeUrl(url) {
    const str = String(url || "").trim()
    if (!str) return "#contact"
    if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(str)) return str
    return "#contact"
  }

  function splitLines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
  }

  function parsePairLines(text) {
    return splitLines(text).map((line) => {
      const sep = line.includes("｜") ? "｜" : line.includes("|") ? "|" : null
      if (sep) {
        const idx = line.indexOf(sep)
        return {
          title: line.slice(0, idx).trim(),
          body: line.slice(idx + 1).trim(),
        }
      }
      return { title: line, body: "" }
    })
  }

  function nextId(prefix, list) {
    let max = 0
    list.forEach((item) => {
      const m = String(item.id || "").match(/(\d+)$/)
      if (m) max = Math.max(max, Number(m[1]))
    })
    return `${prefix}-${String(max + 1).padStart(3, "0")}`
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  function formatTimeNow() {
    const d = new Date()
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`
  }

  /* ---------- Persistence ---------- */
  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatTimeNow()
    } catch {
      showToast("ブラウザ保存領域がいっぱいです。JSONバックアップをご検討ください。")
    }
  }

  async function writeStateToFolder() {
    if (!directoryHandle) return false
    try {
      const fileHandle = await directoryHandle.getFileHandle(FILE_NAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      lastSavedAt = formatTimeNow()
      return true
    } catch {
      hasStoredHandleNeedsReconnect = true
      directoryHandle = null
      updateStorageUI()
      return false
    }
  }

  async function persistState() {
    saveToLocalStorage()
    if (directoryHandle) {
      await writeStateToFolder()
    }
    updateStorageUI()
  }

  function updateStorageUI() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const btnBarConnect = document.getElementById("btn-bar-connect")
    const btnBarReconnect = document.getElementById("btn-bar-reconnect")
    const detail = document.getElementById("data-storage-detail")
    const btnDataDisconnect = document.getElementById("btn-data-disconnect")

    const supported = typeof window.showDirectoryPicker === "function"
    bar.classList.remove("is-connected", "is-warning")

    if (directoryHandle) {
      bar.classList.add("is-connected")
      const msg = `保存先：PCフォルダ「${directoryHandle.name}」/${FILE_NAME} に自動保存中${lastSavedAt ? `（最終保存 ${lastSavedAt}）` : ""}`
      statusText.textContent = msg
      detail.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnDataDisconnect.classList.remove("hidden")
    } else if (hasStoredHandleNeedsReconnect && supported) {
      bar.classList.add("is-warning")
      const msg = "保存先：ブラウザ内（localStorage）／前回フォルダへの再接続が可能です"
      statusText.textContent = msg
      detail.textContent = msg
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnDataDisconnect.classList.add("hidden")
    } else {
      const msg = supported
        ? `保存先：ブラウザ内（localStorage）に自動保存中${lastSavedAt ? `（${lastSavedAt}）` : ""}`
        : "保存先：ブラウザ内（localStorage）に自動保存中（フォルダAPI非対応ブラウザ）"
      statusText.textContent = msg
      detail.textContent = msg
      btnBarConnect.classList.toggle("hidden", !supported)
      btnBarReconnect.classList.add("hidden")
      btnDataDisconnect.classList.add("hidden")
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("お使いのブラウザはフォルダ自動保存に非対応のためlocalStorageを使用します。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const perm = await handle.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
        return
      }
      directoryHandle = handle
      hasStoredHandleNeedsReconnect = false
      await saveHandleToIdb(handle)

      // Check existing file
      try {
        const fh = await handle.getFileHandle(FILE_NAME)
        const file = await fh.getFile()
        const text = await file.text()
        const parsed = JSON.parse(text)
        if (parsed && Array.isArray(parsed.sites)) {
          if (
            confirm(
              `フォルダ内に既存の ${FILE_NAME}（${parsed.sites.length}件）が見つかりました。読み込みますか？（キャンセルすると現在のデータで上書き保存します）`,
            )
          ) {
            state = normalizeState(parsed)
            saveToLocalStorage()
            renderAll()
            updateStorageUI()
            showToast(`フォルダ「${handle.name}」からデータを読み込みました。`)
            return
          }
        }
      } catch {
        // file does not exist yet
      }

      await writeStateToFolder()
      updateStorageUI()
      showToast(`PCフォルダ「${handle.name}」へ自動保存を接続しました。`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続を完了できませんでした。")
      }
    }
  }

  async function reconnectStoredFolder() {
    const saved = await loadHandleFromIdb()
    if (!saved) {
      await connectFolder()
      return
    }
    try {
      const perm = await saved.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        directoryHandle = saved
        hasStoredHandleNeedsReconnect = false
        await writeStateToFolder()
        updateStorageUI()
        showToast(`フォルダ「${saved.name}」へ再接続しました。`)
      } else {
        showToast("再接続の権限が許可されませんでした。")
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    directoryHandle = null
    hasStoredHandleNeedsReconnect = false
    await clearHandleFromIdb()
    updateStorageUI()
    showToast("フォルダ接続を解除し、localStorage保存へ切り替えました。")
  }

  function normalizeState(raw) {
    const fallback = createSampleData()
    return {
      version: 1,
      templates: Array.isArray(raw?.templates) ? raw.templates : fallback.templates,
      colorPresets: Array.isArray(raw?.colorPresets) ? raw.colorPresets : fallback.colorPresets,
      sites: Array.isArray(raw?.sites) ? raw.sites : [],
    }
  }

  async function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        state = normalizeState(JSON.parse(raw))
      } else {
        state = createSampleData()
        saveToLocalStorage()
      }
    } catch {
      state = createSampleData()
      saveToLocalStorage()
    }

    if (typeof window.showDirectoryPicker === "function") {
      const saved = await loadHandleFromIdb()
      if (saved) {
        try {
          const perm = await saved.queryPermission({ mode: "readwrite" })
          if (perm === "granted") {
            directoryHandle = saved
          } else {
            hasStoredHandleNeedsReconnect = true
          }
        } catch {
          hasStoredHandleNeedsReconnect = true
        }
      }
    }
    updateStorageUI()
  }

  /* ---------- Standalone 1-File HTML Generator ---------- */
  function buildStandaloneHtml(site) {
    const mainColor = sanitizeColor(site.themeColor, "#0f766e")
    const accentColor = sanitizeColor(site.accentColor, "#0369a1")
    const strengths = parsePairLines(site.strengths)
    const menus = parsePairLines(site.menus)
    const ctaHref = sanitizeUrl(site.ctaUrl)
    const ctaLabel = site.ctaText || "お問い合わせ・ご予約"

    const strengthsHtml = strengths
      .map(
        (item, idx) => `
          <article class="card">
            <div class="num">0${idx + 1}</div>
            <h3>${escapeHtml(item.title)}</h3>
            ${item.body ? `<p>${escapeHtml(item.body)}</p>` : ""}
          </article>`,
      )
      .join("")

    const menusHtml = menus
      .map(
        (item) => `
          <div class="menu-row">
            <div class="menu-name">${escapeHtml(item.title)}</div>
            <div class="menu-detail">${escapeHtml(item.body || "詳細はお問い合わせください")}</div>
          </div>`,
      )
      .join("")

    return `<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(site.name)}｜${escapeHtml(site.category)}</title>
<meta name="description" content="${escapeHtml(site.catchcopy)}" />
<style>
  :root { --main: ${mainColor}; --accent: ${accentColor}; --text: #1e293b; --muted: #526071; --bg: #f8fafc; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Yu Gothic", sans-serif; color: var(--text); background: #fff; line-height: 1.7; overflow-x: hidden; }
  header { position: sticky; top: 0; background: rgba(255,255,255,0.96); border-bottom: 1px solid #e2e8f0; z-index: 10; }
  .nav-inner { max-width: 980px; margin: 0 auto; padding: 14px 16px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
  .logo { font-weight: 800; font-size: 18px; color: var(--main); text-decoration: none; }
  nav { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; font-weight: 600; }
  nav a { color: var(--text); text-decoration: none; }
  nav a:hover { color: var(--main); }
  .hero { background: linear-gradient(135deg, var(--main), var(--accent)); color: #fff; padding: 56px 16px; text-align: center; }
  .hero-inner { max-width: 780px; margin: 0 auto; }
  .cat { display: inline-block; background: rgba(255,255,255,0.18); padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; margin-bottom: 14px; }
  h1 { margin: 0 0 16px; font-size: clamp(24px, 4.5vw, 38px); line-height: 1.35; }
  .lead { margin: 0 auto 28px; max-width: 660px; font-size: 15px; opacity: 0.95; }
  .cta-btn { display: inline-block; background: #fff; color: var(--main); font-weight: 800; padding: 14px 28px; border-radius: 999px; text-decoration: none; box-shadow: 0 8px 20px rgba(0,0,0,0.15); }
  section { padding: 52px 16px; }
  section.alt { background: var(--bg); }
  .wrap { max-width: 980px; margin: 0 auto; }
  h2 { margin: 0 0 24px; font-size: 22px; text-align: center; color: var(--main); }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
  .num { font-size: 12px; font-weight: 800; color: var(--accent); margin-bottom: 6px; }
  .card h3 { margin: 0 0 8px; font-size: 16px; }
  .card p { margin: 0; font-size: 14px; color: var(--muted); }
  .menu-list { border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #fff; }
  .menu-row { padding: 16px 18px; border-bottom: 1px solid #e2e8f0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; }
  .menu-row:last-child { border-bottom: 0; }
  .menu-name { font-weight: 700; }
  .menu-detail { color: var(--muted); font-size: 14px; }
  .info-box { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; display: grid; gap: 12px; }
  .info-row { display: grid; grid-template-columns: 140px 1fr; gap: 8px; border-bottom: 1px dashed #e2e8f0; padding-bottom: 10px; font-size: 14px; }
  .info-row:last-child { border-bottom: 0; padding-bottom: 0; }
  .info-label { font-weight: 700; color: var(--main); }
  .cta-band { text-align: center; margin-top: 28px; }
  .cta-solid { display: inline-block; background: var(--main); color: #fff; font-weight: 700; padding: 14px 32px; border-radius: 999px; text-decoration: none; }
  footer { background: #0f172a; color: #cbd5e1; text-align: center; padding: 24px 16px; font-size: 12px; }
  @media (max-width: 560px) { .info-row { grid-template-columns: 1fr; } }
</style>
</head>
<body>
  <header>
    <div class="nav-inner">
      <a class="logo" href="#top">${escapeHtml(site.name)}</a>
      <nav>
        ${strengths.length ? '<a href="#strengths">こだわり</a>' : ""}
        ${menus.length ? '<a href="#menus">メニュー・料金</a>' : ""}
        <a href="#access">アクセス・営業時間</a>
        <a href="${escapeHtml(ctaHref)}">お問い合わせ</a>
      </nav>
    </div>
  </header>
  <main id="top">
    <div class="hero">
      <div class="hero-inner">
        <div class="cat">${escapeHtml(site.category)}</div>
        <h1>${escapeHtml(site.catchcopy)}</h1>
        ${site.about ? `<p class="lead">${escapeHtml(site.about)}</p>` : ""}
        <a class="cta-btn" href="${escapeHtml(ctaHref)}">${escapeHtml(ctaLabel)}</a>
      </div>
    </div>
    ${
      strengths.length
        ? `<section id="strengths" class="alt"><div class="wrap"><h2>選ばれる理由・こだわり</h2><div class="grid">${strengthsHtml}</div></div></section>`
        : ""
    }
    ${
      menus.length
        ? `<section id="menus"><div class="wrap"><h2>メニュー・サービス料金</h2><div class="menu-list">${menusHtml}</div></div></section>`
        : ""
    }
    <section id="access" class="alt">
      <div class="wrap">
        <h2>店舗・会社情報＆アクセス</h2>
        <div class="info-box">
          <div class="info-row"><div class="info-label">店舗・会社名</div><div>${escapeHtml(site.name)}</div></div>
          ${site.hours ? `<div class="info-row"><div class="info-label">営業時間・定休日</div><div>${escapeHtml(site.hours)}</div></div>` : ""}
          ${site.phone ? `<div class="info-row"><div class="info-label">電話番号</div><div>${escapeHtml(site.phone)}</div></div>` : ""}
          ${site.address ? `<div class="info-row"><div class="info-label">所在地・アクセス</div><div>${escapeHtml(site.address)}</div></div>` : ""}
        </div>
        <div class="cta-band" id="contact">
          <a class="cta-solid" href="${escapeHtml(ctaHref)}">${escapeHtml(ctaLabel)}</a>
        </div>
      </div>
    </section>
  </main>
  <footer>&copy; ${new Date().getFullYear()} ${escapeHtml(site.name)}</footer>
</body>
</html>`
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

  function downloadSiteHtml(site) {
    const slug = (site.id || "site").toLowerCase().replace(/[^a-z0-9_-]/g, "")
    downloadFile(`${slug}-homepage.html`, buildStandaloneHtml(site), "text/html;charset=utf-8")
    showToast(`「${site.name}」の1ファイルHTMLを書き出しました。`)
  }

  async function copySiteHtml(site) {
    try {
      await navigator.clipboard.writeText(buildStandaloneHtml(site))
      showToast(`「${site.name}」のHTMLコードをコピーしました。`)
    } catch {
      showToast("クリップボードへのコピーに失敗しました。")
    }
  }

  /* ---------- Rendering ---------- */
  function renderKpis() {
    const total = state.sites.length
    const ready = state.sites.filter((s) => s.status === "公開準備完了").length
    const draft = total - ready
    const items = state.sites.reduce(
      (sum, s) => sum + splitLines(s.strengths).length + splitLines(s.menus).length,
      0,
    )
    document.getElementById("kpi-total").textContent = String(total)
    document.getElementById("kpi-ready").textContent = String(ready)
    document.getElementById("kpi-draft").textContent = String(draft)
    document.getElementById("kpi-items").textContent = String(items)
  }

  function renderFilterOptions() {
    const catSet = new Set()
    state.templates.forEach((t) => t.category && catSet.add(t.category))
    state.sites.forEach((s) => s.category && catSet.add(s.category))
    const categories = Array.from(catSet)

    const filterCat = document.getElementById("filter-category")
    const prevVal = filterCat.value
    filterCat.innerHTML =
      '<option value="">すべて</option>' +
      categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")
    filterCat.value = categories.includes(prevVal) ? prevVal : ""

    const datalist = document.getElementById("category-suggestions")
    datalist.innerHTML = categories
      .map((c) => `<option value="${escapeHtml(c)}"></option>`)
      .join("")

    const chips = document.getElementById("status-chips")
    const counts = {
      "": state.sites.length,
      公開準備完了: state.sites.filter((s) => s.status === "公開準備完了").length,
      作成中: state.sites.filter((s) => s.status === "作成中").length,
      下書き: state.sites.filter((s) => s.status === "下書き").length,
    }
    chips.innerHTML = ["", ...STATUS_LIST]
      .map((st) => {
        const label = st || "すべて"
        const activeClass = filters.status === st ? "active" : ""
        return `<button type="button" class="chip ${activeClass}" data-chip-status="${escapeHtml(st)}">${escapeHtml(label)}（${counts[st]}）</button>`
      })
      .join("")
  }

  function getFilteredSites() {
    const q = filters.search.trim().toLowerCase()
    return state.sites.filter((s) => {
      if (filters.category && s.category !== filters.category) return false
      if (filters.status && s.status !== filters.status) return false
      if (q) {
        const haystack = [
          s.name,
          s.category,
          s.catchcopy,
          s.about,
          s.strengths,
          s.menus,
          s.address,
          s.hours,
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }

  function statusBadgeClass(status) {
    if (status === "公開準備完了") return "badge-ready"
    if (status === "作成中") return "badge-progress"
    return "badge-draft"
  }

  function renderSiteList() {
    const container = document.getElementById("site-list-container")
    const items = getFilteredSites()

    if (!items.length) {
      container.innerHTML = `
        <div class="empty-state">
          <p>該当するホームページがありません。条件を変更するか「新規サイトを作成」から追加してください。</p>
        </div>`
      return
    }

    container.innerHTML = items
      .map((site) => {
        const strengthCount = splitLines(site.strengths).length
        const menuCount = splitLines(site.menus).length
        return `
        <article class="record-card" data-site-id="${escapeHtml(site.id)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-badges">
                <span class="badge ${statusBadgeClass(site.status)}">${escapeHtml(site.status)}</span>
                <span class="badge badge-category">${escapeHtml(site.category)}</span>
                <span class="badge badge-category">
                  <span class="swatch-dot" style="background:${escapeHtml(sanitizeColor(site.themeColor, "#0f766e"))}"></span>
                  <span class="swatch-dot" style="background:${escapeHtml(sanitizeColor(site.accentColor, "#0369a1"))}"></span>
                  更新 ${escapeHtml(site.updatedAt || "-")}
                </span>
              </div>
              <h3 class="record-title">${escapeHtml(site.name)}</h3>
              <p class="record-catchcopy">${escapeHtml(site.catchcopy)}</p>
            </div>
          </div>

          <div class="record-meta-grid">
            <div class="record-meta-item">
              <span class="record-meta-label">構成ボリューム</span>
              こだわり ${strengthCount}件 ／ メニュー ${menuCount}件
            </div>
            <div class="record-meta-item">
              <span class="record-meta-label">営業時間・定休日</span>
              ${escapeHtml(site.hours || "未設定")}
            </div>
            <div class="record-meta-item">
              <span class="record-meta-label">所在地・アクセス</span>
              ${escapeHtml(site.address || "未設定")}
            </div>
          </div>

          <div class="record-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="preview" data-id="${escapeHtml(site.id)}">👁 プレビュー</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="download" data-id="${escapeHtml(site.id)}">⬇ 1ファイルHTML出力</button>
            <button type="button" class="btn btn-sm" data-action="copy" data-id="${escapeHtml(site.id)}">📋 HTMLコピー</button>
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(site.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm" data-action="duplicate" data-id="${escapeHtml(site.id)}">📑 複製</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(site.id)}">🗑 削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderFormHelpers() {
    const tplSelect = document.getElementById("form-template-select")
    tplSelect.innerHTML =
      '<option value="">業種テンプレートを選択...</option>' +
      state.templates
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（${escapeHtml(t.category)}）</option>`,
        )
        .join("")

    const clrSelect = document.getElementById("site-color-preset")
    const prev = clrSelect.value
    clrSelect.innerHTML =
      '<option value="">カスタム色を使用</option>' +
      state.colorPresets
        .map(
          (c) =>
            `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（${escapeHtml(c.mainHex)}）</option>`,
        )
        .join("")
    clrSelect.value = prev
  }

  function renderMasters() {
    const tplList = document.getElementById("template-list")
    if (!state.templates.length) {
      tplList.innerHTML = '<div class="empty-state">テンプレートがありません。</div>'
    } else {
      tplList.innerHTML = state.templates
        .map(
          (t) => `
          <div class="master-item">
            <div class="master-item-info">
              <div class="master-item-title">${escapeHtml(t.name)}（${escapeHtml(t.category)}）</div>
              <div class="master-item-sub">${escapeHtml(t.defaultCatchcopy)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-tpl-action="edit" data-id="${escapeHtml(t.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-tpl-action="delete" data-id="${escapeHtml(t.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }

    const clrList = document.getElementById("color-list")
    if (!state.colorPresets.length) {
      clrList.innerHTML = '<div class="empty-state">配色プリセットがありません。</div>'
    } else {
      clrList.innerHTML = state.colorPresets
        .map(
          (c) => `
          <div class="master-item">
            <div class="master-item-info">
              <div class="master-item-title">
                <span class="swatch-dot" style="background:${escapeHtml(c.mainHex)}"></span>
                <span class="swatch-dot" style="background:${escapeHtml(c.accentHex)}"></span>
                ${escapeHtml(c.name)}
              </div>
              <div class="master-item-sub">メイン ${escapeHtml(c.mainHex)} ／ アクセント ${escapeHtml(c.accentHex)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-clr-action="edit" data-id="${escapeHtml(c.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-clr-action="delete" data-id="${escapeHtml(c.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }
  }

  function renderAll() {
    renderKpis()
    renderFilterOptions()
    renderSiteList()
    renderFormHelpers()
    renderMasters()
  }

  /* ---------- Tabs & Form ---------- */
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function resetSiteForm() {
    document.getElementById("site-form").reset()
    document.getElementById("site-id").value = ""
    document.getElementById("site-theme-color").value = "#0f766e"
    document.getElementById("site-theme-color-hex").value = "#0f766e"
    document.getElementById("site-accent-color").value = "#0369a1"
    document.getElementById("site-accent-color-hex").value = "#0369a1"
    document.getElementById("site-color-preset").value = ""
    document.getElementById("form-heading").textContent = "新規ホームページを作成"
    document.getElementById("btn-site-submit").textContent = "ホームページを保存する"
    document.getElementById("site-edit-banner").classList.add("hidden")
  }

  function loadSiteIntoForm(site) {
    document.getElementById("site-id").value = site.id
    document.getElementById("site-name").value = site.name || ""
    document.getElementById("site-category").value = site.category || ""
    document.getElementById("site-status").value = site.status || "作成中"
    document.getElementById("site-catchcopy").value = site.catchcopy || ""
    document.getElementById("site-about").value = site.about || ""
    document.getElementById("site-strengths").value = site.strengths || ""
    document.getElementById("site-menus").value = site.menus || ""
    document.getElementById("site-hours").value = site.hours || ""
    document.getElementById("site-phone").value = site.phone || ""
    document.getElementById("site-address").value = site.address || ""
    document.getElementById("site-cta-text").value = site.ctaText || ""
    document.getElementById("site-cta-url").value = site.ctaUrl || ""
    const main = sanitizeColor(site.themeColor, "#0f766e")
    const accent = sanitizeColor(site.accentColor, "#0369a1")
    document.getElementById("site-theme-color").value = main
    document.getElementById("site-theme-color-hex").value = main
    document.getElementById("site-accent-color").value = accent
    document.getElementById("site-accent-color-hex").value = accent
    document.getElementById("site-color-preset").value = site.colorPresetId || ""
    document.getElementById("form-heading").textContent = "ホームページを編集"
    document.getElementById("btn-site-submit").textContent = "変更を保存する"
    document.getElementById("site-edit-banner-text").textContent = `編集中：${site.name}`
    document.getElementById("site-edit-banner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function readSiteFromForm() {
    return {
      id: document.getElementById("site-id").value.trim() || "PREVIEW",
      name: document.getElementById("site-name").value.trim() || "無題のホームページ",
      category: document.getElementById("site-category").value.trim() || "店舗・会社",
      status: document.getElementById("site-status").value,
      catchcopy: document.getElementById("site-catchcopy").value.trim() || "キャッチコピー未入力",
      about: document.getElementById("site-about").value.trim(),
      strengths: document.getElementById("site-strengths").value.trim(),
      menus: document.getElementById("site-menus").value.trim(),
      hours: document.getElementById("site-hours").value.trim(),
      phone: document.getElementById("site-phone").value.trim(),
      address: document.getElementById("site-address").value.trim(),
      ctaText: document.getElementById("site-cta-text").value.trim(),
      ctaUrl: document.getElementById("site-cta-url").value.trim(),
      themeColor: sanitizeColor(document.getElementById("site-theme-color-hex").value, "#0f766e"),
      accentColor: sanitizeColor(document.getElementById("site-accent-color-hex").value, "#0369a1"),
      colorPresetId: document.getElementById("site-color-preset").value,
      updatedAt: getTodayString(),
    }
  }

  /* ---------- Preview Modal ---------- */
  function openPreview(site) {
    currentPreviewSite = site
    document.getElementById("preview-modal-title").textContent = `プレビュー：${site.name}`
    document.getElementById("preview-iframe").srcdoc = buildStandaloneHtml(site)
    document.getElementById("preview-modal").classList.remove("hidden")
  }

  function closePreview() {
    document.getElementById("preview-modal").classList.add("hidden")
    document.getElementById("preview-iframe").srcdoc = ""
    currentPreviewSite = null
  }

  /* ---------- CSV / JSON ---------- */
  function escapeCsvCell(val) {
    const str = String(val ?? "").replace(/\r?\n/g, " / ")
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
    return str
  }

  function exportCsv() {
    const headers = [
      "ID",
      "店舗名・会社名",
      "業種カテゴリ",
      "ステータス",
      "キャッチコピー",
      "営業時間・定休日",
      "電話番号",
      "所在地・アクセス",
      "ボタン文言",
      "リンクURL",
      "メイン色",
      "更新日",
    ]
    const rows = state.sites.map((s) => [
      s.id,
      s.name,
      s.category,
      s.status,
      s.catchcopy,
      s.hours,
      s.phone,
      s.address,
      s.ctaText,
      s.ctaUrl,
      s.themeColor,
      s.updatedAt,
    ])
    const csv =
      "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")
    downloadFile(`jimdo-daitai-sites-${getTodayString()}.csv`, csv, "text/csv;charset=utf-8")
    showToast("UTF-8 BOM付きCSVをダウンロードしました。")
  }

  function exportJson() {
    downloadFile(
      `jimdo-daitai-backup-${getTodayString()}.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました。")
  }

  async function importJson(file) {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || !Array.isArray(parsed.sites)) {
        showToast("有効なバックアップJSONではありません。")
        return
      }
      if (
        !confirm(
          `JSONファイル（サイト ${parsed.sites.length}件）を読み込み、現在のデータを上書きしますか？`,
        )
      ) {
        return
      }
      state = normalizeState(parsed)
      await persistState()
      renderAll()
      resetSiteForm()
      showToast("JSONバックアップから復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    }
  }

  /* ---------- Event Binding ---------- */
  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetSiteForm()
      switchTab("form")
    })

    document.getElementById("btn-bar-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-data-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-bar-reconnect").addEventListener("click", reconnectStoredFolder)
    document.getElementById("btn-data-disconnect").addEventListener("click", disconnectFolder)

    // Filters
    document.getElementById("filter-search").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderSiteList()
    })
    document.getElementById("filter-category").addEventListener("change", (e) => {
      filters.category = e.target.value
      renderSiteList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderFilterOptions()
      renderSiteList()
    })
    document.getElementById("btn-filter-reset").addEventListener("click", () => {
      filters = { search: "", category: "", status: "" }
      document.getElementById("filter-search").value = ""
      document.getElementById("filter-category").value = ""
      document.getElementById("filter-status").value = ""
      renderFilterOptions()
      renderSiteList()
    })
    document.getElementById("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      document.getElementById("filter-status").value = filters.status
      renderFilterOptions()
      renderSiteList()
    })

    // Record list actions
    document.getElementById("site-list-container").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const site = state.sites.find((s) => s.id === btn.dataset.id)
      if (!site) return
      const action = btn.dataset.action
      if (action === "preview") {
        openPreview(site)
      } else if (action === "download") {
        downloadSiteHtml(site)
      } else if (action === "copy") {
        await copySiteHtml(site)
      } else if (action === "edit") {
        loadSiteIntoForm(site)
      } else if (action === "duplicate") {
        const copy = {
          ...site,
          id: nextId("SITE", state.sites),
          name: `${site.name}（コピー）`,
          status: "下書き",
          updatedAt: getTodayString(),
        }
        state.sites.unshift(copy)
        await persistState()
        renderAll()
        showToast("ホームページを複製しました。")
      } else if (action === "delete") {
        if (!confirm(`「${site.name}」を削除してもよろしいですか？`)) return
        state.sites = state.sites.filter((s) => s.id !== site.id)
        await persistState()
        renderAll()
        showToast("ホームページを削除しました。")
      }
    })

    // Form color sync
    const syncColor = (pickerId, hexId) => {
      const picker = document.getElementById(pickerId)
      const hex = document.getElementById(hexId)
      picker.addEventListener("input", () => {
        hex.value = picker.value
      })
      hex.addEventListener("input", () => {
        if (/^#[0-9a-fA-F]{6}$/.test(hex.value.trim())) {
          picker.value = hex.value.trim()
        }
      })
    }
    syncColor("site-theme-color", "site-theme-color-hex")
    syncColor("site-accent-color", "site-accent-color-hex")
    syncColor("color-main-picker", "color-main-hex")
    syncColor("color-accent-picker", "color-accent-hex")

    document.getElementById("site-color-preset").addEventListener("change", (e) => {
      const preset = state.colorPresets.find((c) => c.id === e.target.value)
      if (!preset) return
      document.getElementById("site-theme-color").value = preset.mainHex
      document.getElementById("site-theme-color-hex").value = preset.mainHex
      document.getElementById("site-accent-color").value = preset.accentHex
      document.getElementById("site-accent-color-hex").value = preset.accentHex
    })

    document.getElementById("btn-apply-template").addEventListener("click", () => {
      const id = document.getElementById("form-template-select").value
      const tpl = state.templates.find((t) => t.id === id)
      if (!tpl) {
        showToast("反映する業種テンプレートを選択してください。")
        return
      }
      document.getElementById("site-category").value = tpl.category
      document.getElementById("site-catchcopy").value = tpl.defaultCatchcopy
      document.getElementById("site-cta-text").value = tpl.defaultCta
      showToast(`テンプレート「${tpl.name}」を反映しました。`)
    })

    document.getElementById("btn-form-preview").addEventListener("click", () => {
      openPreview(readSiteFromForm())
    })

    document.getElementById("btn-site-edit-cancel").addEventListener("click", resetSiteForm)
    document.getElementById("btn-site-reset").addEventListener("click", resetSiteForm)

    document.getElementById("site-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("site-name").value.trim()
      const category = document.getElementById("site-category").value.trim()
      const catchcopy = document.getElementById("site-catchcopy").value.trim()
      if (!name || !category || !catchcopy) {
        showToast("必須項目（店舗名・業種・キャッチコピー）を入力してください。")
        return
      }
      const existingId = document.getElementById("site-id").value.trim()
      const payload = readSiteFromForm()
      if (existingId) {
        payload.id = existingId
        const idx = state.sites.findIndex((s) => s.id === existingId)
        if (idx >= 0) state.sites[idx] = payload
        showToast(`「${payload.name}」を更新しました。`)
      } else {
        payload.id = nextId("SITE", state.sites)
        state.sites.unshift(payload)
        showToast(`「${payload.name}」を新規登録しました。`)
      }
      await persistState()
      renderAll()
      resetSiteForm()
      switchTab("list")
    })

    // Template master
    const resetTemplateForm = () => {
      document.getElementById("template-form").reset()
      document.getElementById("template-id").value = ""
      document.getElementById("template-edit-banner").classList.add("hidden")
      document.getElementById("btn-template-submit").textContent = "テンプレートを追加"
    }
    document.getElementById("btn-template-cancel").addEventListener("click", resetTemplateForm)
    document.getElementById("template-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-tpl-action]")
      if (!btn) return
      const tpl = state.templates.find((t) => t.id === btn.dataset.id)
      if (!tpl) return
      if (btn.dataset.tplAction === "edit") {
        document.getElementById("template-id").value = tpl.id
        document.getElementById("template-name").value = tpl.name
        document.getElementById("template-category").value = tpl.category
        document.getElementById("template-catchcopy").value = tpl.defaultCatchcopy
        document.getElementById("template-cta").value = tpl.defaultCta
        document.getElementById("template-edit-banner-text").textContent = `編集中：${tpl.name}`
        document.getElementById("template-edit-banner").classList.remove("hidden")
        document.getElementById("btn-template-submit").textContent = "変更を保存"
      } else if (btn.dataset.tplAction === "delete") {
        if (!confirm(`テンプレート「${tpl.name}」を削除しますか？`)) return
        state.templates = state.templates.filter((t) => t.id !== tpl.id)
        await persistState()
        renderAll()
        showToast("テンプレートを削除しました。")
      }
    })
    document.getElementById("template-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("template-name").value.trim()
      const category = document.getElementById("template-category").value.trim()
      const defaultCatchcopy = document.getElementById("template-catchcopy").value.trim()
      const defaultCta = document.getElementById("template-cta").value.trim()
      if (!name || !category || !defaultCatchcopy || !defaultCta) {
        showToast("テンプレートの必須項目をすべて入力してください。")
        return
      }
      const id = document.getElementById("template-id").value.trim()
      if (id) {
        const idx = state.templates.findIndex((t) => t.id === id)
        if (idx >= 0) state.templates[idx] = { id, name, category, defaultCatchcopy, defaultCta }
        showToast("テンプレートを更新しました。")
      } else {
        state.templates.push({
          id: nextId("TPL", state.templates),
          name,
          category,
          defaultCatchcopy,
          defaultCta,
        })
        showToast("テンプレートを追加しました。")
      }
      await persistState()
      renderAll()
      resetTemplateForm()
    })

    // Color master
    const resetColorForm = () => {
      document.getElementById("color-form").reset()
      document.getElementById("color-id").value = ""
      document.getElementById("color-main-picker").value = "#0f766e"
      document.getElementById("color-main-hex").value = "#0f766e"
      document.getElementById("color-accent-picker").value = "#0369a1"
      document.getElementById("color-accent-hex").value = "#0369a1"
      document.getElementById("color-edit-banner").classList.add("hidden")
      document.getElementById("btn-color-submit").textContent = "配色プリセットを追加"
    }
    document.getElementById("btn-color-cancel").addEventListener("click", resetColorForm)
    document.getElementById("color-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-clr-action]")
      if (!btn) return
      const clr = state.colorPresets.find((c) => c.id === btn.dataset.id)
      if (!clr) return
      if (btn.dataset.clrAction === "edit") {
        document.getElementById("color-id").value = clr.id
        document.getElementById("color-name").value = clr.name
        document.getElementById("color-main-picker").value = clr.mainHex
        document.getElementById("color-main-hex").value = clr.mainHex
        document.getElementById("color-accent-picker").value = clr.accentHex
        document.getElementById("color-accent-hex").value = clr.accentHex
        document.getElementById("color-edit-banner-text").textContent = `編集中：${clr.name}`
        document.getElementById("color-edit-banner").classList.remove("hidden")
        document.getElementById("btn-color-submit").textContent = "変更を保存"
      } else if (btn.dataset.clrAction === "delete") {
        if (!confirm(`配色プリセット「${clr.name}」を削除しますか？`)) return
        state.colorPresets = state.colorPresets.filter((c) => c.id !== clr.id)
        await persistState()
        renderAll()
        showToast("配色プリセットを削除しました。")
      }
    })
    document.getElementById("color-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("color-name").value.trim()
      const mainHex = sanitizeColor(document.getElementById("color-main-hex").value, "")
      const accentHex = sanitizeColor(document.getElementById("color-accent-hex").value, "")
      if (!name || !mainHex || !accentHex) {
        showToast("プリセット名と有効な6桁HEXカラーを入力してください。")
        return
      }
      const id = document.getElementById("color-id").value.trim()
      if (id) {
        const idx = state.colorPresets.findIndex((c) => c.id === id)
        if (idx >= 0) state.colorPresets[idx] = { id, name, mainHex, accentHex }
        showToast("配色プリセットを更新しました。")
      } else {
        state.colorPresets.push({
          id: nextId("CLR", state.colorPresets),
          name,
          mainHex,
          accentHex,
        })
        showToast("配色プリセットを追加しました。")
      }
      await persistState()
      renderAll()
      resetColorForm()
    })

    // Preview Modal controls
    document.getElementById("btn-preview-close").addEventListener("click", closePreview)
    document.getElementById("preview-modal").addEventListener("click", (e) => {
      if (e.target.id === "preview-modal") closePreview()
    })
    document.getElementById("btn-preview-desktop").addEventListener("click", () => {
      document.getElementById("preview-stage").classList.remove("is-mobile")
      document.getElementById("btn-preview-desktop").classList.add("active")
      document.getElementById("btn-preview-mobile").classList.remove("active")
    })
    document.getElementById("btn-preview-mobile").addEventListener("click", () => {
      document.getElementById("preview-stage").classList.add("is-mobile")
      document.getElementById("btn-preview-mobile").classList.add("active")
      document.getElementById("btn-preview-desktop").classList.remove("active")
    })
    document.getElementById("btn-preview-download").addEventListener("click", () => {
      if (currentPreviewSite) downloadSiteHtml(currentPreviewSite)
    })
    document.getElementById("btn-preview-copy").addEventListener("click", () => {
      if (currentPreviewSite) copySiteHtml(currentPreviewSite)
    })

    // Data tab
    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJson)
    document.getElementById("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (file) importJson(file)
      e.target.value = ""
    })
    document.getElementById("btn-reseed-sample").addEventListener("click", async () => {
      if (
        !confirm(
          "現在のデータを上書きし、サンプルデータ（6件の店舗・会社サイト）を再投入しますか？",
        )
      ) {
        return
      }
      state = createSampleData()
      await persistState()
      renderAll()
      resetSiteForm()
      showToast("サンプルデータ（6件）を再投入しました。")
    })
    document.getElementById("btn-reset-all").addEventListener("click", async () => {
      if (
        !confirm(
          "すべてのホームページ・テンプレート・配色プリセットを0件に初期化します。よろしいですか？",
        )
      ) {
        return
      }
      state = { version: 1, templates: [], colorPresets: [], sites: [] }
      await persistState()
      renderAll()
      resetSiteForm()
      showToast("全データを0件に初期化しました。")
    })
  }

  async function init() {
    await loadInitialState()
    bindEvents()
    renderAll()
    switchTab(activeTab)
  }

  document.addEventListener("DOMContentLoaded", init)
})()
