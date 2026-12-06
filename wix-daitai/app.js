;(function () {
  "use strict"

  var STORAGE_KEY = "wix_daitai_builder_v1"
  var DATA_FILE_NAME = "wix-daitai-data.json"
  var FS_DB_NAME = "wix_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var STATUS_LIST = ["公開準備完了", "作成中", "下書き"]
  var CATEGORY_LIST = [
    "工務店・建設",
    "治療院・クリニック",
    "士業・コンサル",
    "食品・小売",
    "物流・BtoB",
    "店舗・サービス",
  ]

  var SECTION_META = {
    hero: {
      label: "1. ヒーロー（ファーストビュー）",
      placeholder: "キャッチコピーと導入文・CTAボタンを表示します",
    },
    strengths: {
      label: "2. 選ばれる理由・強み",
      placeholder: "1行に1項目（タイトル｜説明文）で入力",
    },
    services: {
      label: "3. サービス・料金メニュー",
      placeholder: "1行に1メニュー（メニュー名｜料金｜説明）で入力",
    },
    cases: {
      label: "4. 導入事例・お客様の声",
      placeholder: "1行に1件（見出し｜コメント・実績）で入力",
    },
    faq: { label: "5. よくある質問（FAQ）", placeholder: "1行に1問（質問｜回答）で入力" },
    company: {
      label: "6. 会社概要・アクセス＆CTA",
      placeholder: "住所・営業時間・電話番号・メール等を入力",
    },
  }

  var currentTab = "list"
  var editingSiteId = null
  var draftSite = null
  var editingTplId = null
  var editingColorId = null
  var currentPreviewSite = null

  var filters = {
    query: "",
    category: "all",
    status: "all",
  }

  var fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    savedHandle: null,
    folderName: "",
    lastSavedAt: "",
    error: "",
  }
  var fsWriteChain = Promise.resolve()
  var toastTimer = null

  function todayIso(offsetDays) {
    var d = new Date()
    d.setDate(d.getDate() + (offsetDays || 0))
    var y = d.getFullYear()
    var m = String(d.getMonth() + 1).padStart(2, "0")
    var day = String(d.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + day
  }

  function formatTimeHMS(date) {
    var pad = function (n) {
      return String(n).padStart(2, "0")
    }
    return pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds())
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function sanitizeHex(hex, fallback) {
    var val = String(hex || "").trim()
    return /^#[0-9a-fA-F]{6}$/.test(val) ? val.toLowerCase() : fallback
  }

  function sanitizeUrl(url) {
    var val = String(url || "").trim()
    if (!val) return "#contact"
    if (
      val.indexOf("https://") === 0 ||
      val.indexOf("http://") === 0 ||
      val.indexOf("mailto:") === 0 ||
      val.indexOf("tel:") === 0 ||
      val.indexOf("#") === 0
    ) {
      return val
    }
    return "#contact"
  }

  function makeId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  function showToast(msg) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(function () {
      el.classList.add("hidden")
    }, 3200)
  }

  function defaultSections() {
    return [
      {
        type: "hero",
        enabled: true,
        heading: "キャッチコピーを入力",
        body: "サブコピーや提供価値をわかりやすく記載します。",
      },
      {
        type: "strengths",
        enabled: true,
        heading: "選ばれる3つの理由",
        body: "地域密着のスピード対応｜最短当日にお返事します\n明確な料金体系｜追加費用は事前に必ずご提示\n豊富な実績｜累計300件以上の対応実績",
      },
      {
        type: "services",
        enabled: true,
        heading: "サービス・料金案内",
        body: "初回相談プラン｜無料｜現状ヒアリングと改善提案\nスタンダードプラン｜月額33,000円〜｜継続的な運用支援",
      },
      {
        type: "cases",
        enabled: true,
        heading: "導入事例・お客様の声",
        body: "名古屋市 A社様｜問い合わせ数が半年で2倍になりました。\n豊田市 B様｜丁寧な説明で初めてでも安心できました。",
      },
      {
        type: "faq",
        enabled: true,
        heading: "よくある質問",
        body: "相談だけでも大丈夫ですか？｜はい、初回相談は無料です。\nオンライン対応は可能ですか？｜全国オンライン対応しています。",
      },
      {
        type: "company",
        enabled: true,
        heading: "会社概要・お問い合わせ",
        body: "所在地：愛知県名古屋市中区栄1-1-1\n営業時間：平日 9:00〜18:00\n電話：052-000-0000\nメール：info@example.com",
      },
    ]
  }

  function cloneSite(site) {
    return JSON.parse(JSON.stringify(site))
  }

  function createSampleData() {
    return {
      version: 1,
      templates: [
        {
          id: "TPL-001",
          name: "地域工務店・建設コーポレート型",
          category: "工務店・建設",
          themeColor: "#0f766e",
          accentColor: "#b45309",
          ctaText: "モデルハウス来場・無料相談を予約する",
        },
        {
          id: "TPL-002",
          name: "治療院・店舗予約LP型",
          category: "治療院・クリニック",
          themeColor: "#15803d",
          accentColor: "#0369a1",
          ctaText: "LINE・Webで初回体験を予約する",
        },
        {
          id: "TPL-003",
          name: "BtoB法人サービス紹介型",
          category: "物流・BtoB",
          themeColor: "#1d4ed8",
          accentColor: "#0f766e",
          ctaText: "料金表ダウンロード・無料見積を依頼する",
        },
      ],
      colorPresets: [
        {
          id: "CLR-001",
          name: "インディゴ＆ティール（標準）",
          mainHex: "#4f46e5",
          accentHex: "#0f766e",
        },
        {
          id: "CLR-002",
          name: "フォレストグリーン（安心感）",
          mainHex: "#0f766e",
          accentHex: "#b45309",
        },
        {
          id: "CLR-003",
          name: "ネイビービジネス（士業・法人）",
          mainHex: "#1e3a8a",
          accentHex: "#0369a1",
        },
        {
          id: "CLR-004",
          name: "ウォームテラコッタ（店舗・飲食）",
          mainHex: "#b45309",
          accentHex: "#15803d",
        },
      ],
      sites: [
        {
          id: "SITE-001",
          title: "株式会社あおぞら工務店｜名古屋の断熱等級6・注文住宅",
          company: "株式会社あおぞら工務店",
          category: "工務店・建設",
          status: "公開準備完了",
          ctaText: "無料家づくり相談・見学会を予約する",
          ctaUrl: "mailto:info@aozora-koumuten.example",
          themeColor: "#0f766e",
          accentColor: "#b45309",
          updatedAt: todayIso(0),
          sections: [
            {
              type: "hero",
              enabled: true,
              heading: "冬もエアコン1台で暖かい、名古屋の注文住宅",
              body: "全棟で気密測定（C値0.5以下）と断熱等級6を標準採用。光熱費を抑えながら30年先も心地よい住まいを自社大工と一緒につくります。",
            },
            {
              type: "strengths",
              enabled: true,
              heading: "あおぞら工務店が選ばれる3つの理由",
              body: "断熱等級6＆全棟気密測定｜数値で裏付けた高気密・高断熱性能\n設計士と直接つくる自由設計｜営業マンを挟まない明朗な家づくり\n地域密着の自社施工・30年点検｜お引き渡し後も最短当日かけつけ",
            },
            {
              type: "services",
              enabled: true,
              heading: "参考プラン・建物本体価格",
              body: "平屋コンパクトプラン（26坪）｜2,480万円〜｜ご夫婦2人〜3人暮らしに最適\n子育てファミリープラン（32坪）｜2,880万円〜｜家事動線と大容量収納を両立\nZEH・補助金フル活用仕様｜＋120万円〜｜国の補助金申請まで一貫サポート",
            },
            {
              type: "cases",
              enabled: true,
              heading: "オーナー様の施工事例・声",
              body: "名古屋市緑区 T様邸｜真冬の朝でもリビングが18℃以上あり、電気代が前の賃貸より下がりました。\n日進市 K様邸｜予算内で無垢床と造作洗面台が叶い大満足です。",
            },
            {
              type: "faq",
              enabled: true,
              heading: "よくある質問",
              body: "土地探しから相談できますか？｜はい、不動産提携ネットワークから建築目線で土地診断を行います。\n住宅ローンや補助金の相談も可能ですか？｜FP同席の資金計画・補助金申請を無料でサポートします。",
            },
            {
              type: "company",
              enabled: true,
              heading: "会社概要・アクセス",
              body: "社名：株式会社あおぞら工務店\n所在地：愛知県名古屋市緑区鳴海町1-2-3\n営業時間：9:00〜18:00（水曜定休）\n電話：052-111-2222",
            },
          ],
        },
        {
          id: "SITE-002",
          title: "さくら整体院｜名古屋・栄の慢性腰痛・姿勢改善専門",
          company: "さくら整体院",
          category: "治療院・クリニック",
          status: "公開準備完了",
          ctaText: "初回限定 2,980円 体験コースを予約する",
          ctaUrl: "tel:052-222-3333",
          themeColor: "#15803d",
          accentColor: "#0369a1",
          updatedAt: todayIso(-1),
          sections: [
            {
              type: "hero",
              enabled: true,
              heading: "デスクワークの慢性腰痛を根本から整える整体院",
              body: "栄駅徒歩4分・国家資格保有者が担当。一時的なマッサージではなく、骨盤と姿勢の評価から再発しない体づくりをサポートします。",
            },
            {
              type: "strengths",
              enabled: true,
              heading: "当院の3つの特徴",
              body: "国家資格者による丁寧な検査｜初回30分のカウンセリングで原因を特定\nボキボキしない安心施術｜女性・ご年配の方でもリラックス可能\n完全予約制・夜20時まで受付｜仕事帰りでも待ち時間ゼロ",
            },
            {
              type: "services",
              enabled: true,
              heading: "施術メニュー・料金",
              body: "初回限定 姿勢評価＋根本整体（60分）｜2,980円｜通常7,700円の体験コース\n通常メンテナンス整体（45分）｜6,600円｜骨盤・肩甲骨・深層筋アプローチ\n集中改善5回回数券｜29,800円｜1回あたり5,960円のお得プラン",
            },
            {
              type: "cases",
              enabled: true,
              heading: "ご利用者様の声",
              body: "30代男性・IT勤務｜夕方の腰の重だるさが消え、仕事に集中できるようになりました。\n40代女性・事務職｜自宅での3分ストレッチも教えてもらえて助かっています。",
            },
            {
              type: "faq",
              enabled: true,
              heading: "よくある質問",
              body: "着替えは必要ですか？｜無料のお着替えをご用意していますのでスーツのままお越しいただけます。\nクレジットカードは使えますか？｜VISA・Mastercard・PayPayに対応しています。",
            },
            {
              type: "company",
              enabled: true,
              heading: "店舗案内・アクセス",
              body: "院名：さくら整体院\n所在地：愛知県名古屋市中区栄3-4-5 栄ビル4F\n受付時間：10:00〜20:00（木曜定休）\n電話：052-222-3333",
            },
          ],
        },
        {
          id: "SITE-003",
          title: "株式会社カエデ税理士法人｜創業融資・法人設立サポート",
          company: "株式会社カエデ税理士法人",
          category: "士業・コンサル",
          status: "公開準備完了",
          ctaText: "創業融資の無料診断を申し込む",
          ctaUrl: "mailto:support@kaede-tax.example",
          themeColor: "#1e3a8a",
          accentColor: "#0369a1",
          updatedAt: todayIso(-2),
          sections: [
            {
              type: "hero",
              enabled: true,
              heading: "創業融資の採択率94%。起業1年目の資金調達を伴走支援",
              body: "日本政策金融公庫・制度融資の事業計画書作成から面談対策まで丸ごとサポート。着手金0円・完全成功報酬プランをご用意しています。",
            },
            {
              type: "strengths",
              enabled: true,
              heading: "カエデ税理士法人の強み",
              body: "認定経営革新等支援機関｜低金利・無担保枠の適用をサポート\nクラウド会計導入に強い｜freee・マネーフォワード連携で経理を自動化\nオンライン全国対応｜最短2週間で事業計画書を仕上げます",
            },
            {
              type: "services",
              enabled: true,
              heading: "サポート料金",
              body: "創業融資フルサポート｜着手金0円＋成功報酬3%｜計画書作成・面談同行\nスタートアップ顧問プラン｜月額19,800円〜｜記帳チェック・月次面談\n法人設立ワンストップ｜手数料0円（顧問契約時）｜定款作成・届出まで完結",
            },
            {
              type: "cases",
              enabled: true,
              heading: "支援実績",
              body: "飲食業・名古屋市｜自己資金150万円から公庫融資700万円を満額調達。\nIT受託業・東京都｜創業1か月で制度融資500万円の採択を実現。",
            },
            {
              type: "faq",
              enabled: true,
              heading: "よくある質問",
              body: "まだ会社設立前ですが相談できますか？｜はい、設立前の準備段階からご相談いただく方が有利です。",
            },
            {
              type: "company",
              enabled: true,
              heading: "事務所概要",
              body: "法人名：株式会社カエデ税理士法人\n所在地：愛知県名古屋市中村区名駅4-5-6\n営業時間：平日 9:00〜18:00",
            },
          ],
        },
        {
          id: "SITE-004",
          title: "有限会社みどり食品｜小ロット対応・業務用冷凍惣菜の法人仕入れ",
          company: "有限会社みどり食品",
          category: "食品・小売",
          status: "作成中",
          ctaText: "法人向け無料試食サンプルを請求する",
          ctaUrl: "mailto:b2b@midori-foods.example",
          themeColor: "#0f766e",
          accentColor: "#15803d",
          updatedAt: todayIso(-3),
          sections: [
            {
              type: "hero",
              enabled: true,
              heading: "湯煎5分で手作り品質。小ロット10パックから仕入れできる業務用惣菜",
              body: "介護施設・居酒屋・社員食堂の調理人手不足を解消。国産野菜と無添加だしにこだわった80種類の冷凍惣菜を全国へお届けします。",
            },
            {
              type: "strengths",
              enabled: true,
              heading: "導入施設に選ばれる理由",
              body: "10パックからの小ロット発注｜冷凍庫スペースが限られる店舗でも安心\nHACCP準拠の自社工場製造｜アレルギー表示・栄養成分表も完備\n専任担当のメニュー提案｜原価率30%以下に抑える献立をご提案",
            },
            {
              type: "services",
              enabled: true,
              heading: "人気メニュー・卸価格目安",
              body: "肉じゃが・筑前煮（500g）｜420円〜｜湯煎5分で提供可能\n鯖の味噌煮（骨取り・10切）｜980円〜｜介護施設人気No.1\n初回お試し6品サンプルセット｜無料（送料のみ）｜法人・施設限定",
            },
            {
              type: "cases",
              enabled: true,
              heading: "導入事例",
              body: "デイサービス施設（愛知県）｜調理パート2名分の人件費を削減しつつ満足度が向上。",
            },
            {
              type: "faq",
              enabled: false,
              heading: "よくある質問",
              body: "賞味期限はどれくらいですか？｜冷凍保存で製造日から180日間です。",
            },
            {
              type: "company",
              enabled: true,
              heading: "会社概要",
              body: "社名：有限会社みどり食品\n所在地：岐阜県各務原市那加1-2-3\n電話：058-333-4444",
            },
          ],
        },
        {
          id: "SITE-005",
          title: "株式会社わかば物流｜東海エリアのEC発送代行・倉庫保管",
          company: "株式会社わかば物流",
          category: "物流・BtoB",
          status: "公開準備完了",
          ctaText: "発送代行の料金シミュレーションを依頼する",
          ctaUrl: "mailto:sales@wakaba-logi.example",
          themeColor: "#4f46e5",
          accentColor: "#0f766e",
          updatedAt: todayIso(-4),
          sections: [
            {
              type: "hero",
              enabled: true,
              heading: "月100件から使えるEC発送代行。当日出荷＆誤出荷率0.01%未満",
              body: "Shopify・楽天・Amazonの受注データと自動連携。自社発送の梱包作業から解放され、売上づくりに集中できる物流体制を提供します。",
            },
            {
              type: "strengths",
              enabled: true,
              heading: "わかば物流の3つの強み",
              body: "14時までの受注は当日出荷｜東海拠点から関東・関西へ翌日お届け\nバーコードWMS検品｜リアルタイム在庫確認と誤出荷ゼロ体制\nギフト包装・チラシ同梱対応｜D2Cブランドの顧客体験を維持",
            },
            {
              type: "services",
              enabled: true,
              heading: "料金体系（税別）",
              body: "入庫・検品料｜15円／点｜バーコード貼付オプションあり\n保管料（1パレット）｜月額4,500円｜1棚単位の小口保管も可能\n発送代行（ピッキング＋梱包＋配送料）｜580円〜／件｜サイズ別ボリューム割引あり",
            },
            {
              type: "cases",
              enabled: true,
              heading: "導入実績",
              body: "アパレルD2C（月間1,200件）｜発送作業が週20時間→0時間になり、新商品開発へシフト。",
            },
            {
              type: "faq",
              enabled: true,
              heading: "よくある質問",
              body: "倉庫見学はできますか？｜はい、愛知県小牧市の物流センターを随時ご案内しています。",
            },
            {
              type: "company",
              enabled: true,
              heading: "会社概要・拠点",
              body: "社名：株式会社わかば物流\n所在地：愛知県小牧市大字北外山1-2-3\n電話：0568-555-6666",
            },
          ],
        },
        {
          id: "SITE-006",
          title: "ひまわりベーカリー｜国産小麦と天然酵母の焼きたてパン専門店",
          company: "ひまわりベーカリー",
          category: "店舗・サービス",
          status: "下書き",
          ctaText: "お取り置き・食パン予約フォームへ",
          ctaUrl: "tel:052-777-8888",
          themeColor: "#b45309",
          accentColor: "#15803d",
          updatedAt: todayIso(-5),
          sections: [
            {
              type: "hero",
              enabled: true,
              heading: "毎朝7時、国産小麦100%の焼きたてパンが並ぶ街のパン屋さん",
              body: "北海道産小麦『春よ恋』と自家製天然酵母を使用。耳までやわらかい角食パンと季節の総菜パンを毎日50種類焼き上げています。",
            },
            {
              type: "strengths",
              enabled: true,
              heading: "ひまわりベーカリーのこだわり",
              body: "国産小麦100%・マーガリン不使用｜お子様にも安心の素材選び\n焼き上がり時間を毎日お知らせ｜1番美味しいタイミングでご購入可能\nお電話・Webで1本から取り置き｜夕方でも人気食パンを確実に確保",
            },
            {
              type: "services",
              enabled: true,
              heading: "定番メニュー",
              body: "ひまわり角食パン（1斤）｜380円｜毎朝7:30・11:30焼き上がり\n自家製カスタードクリームパン｜240円｜とろける特製クリーム\n季節野菜のフォカッチャ｜320円｜地元農家の朝採れ野菜使用",
            },
            {
              type: "cases",
              enabled: false,
              heading: "お客様の声",
              body: "近隣ファミリー様｜休日の朝に焼き立て食パンを買いに行くのが家族の楽しみです。",
            },
            {
              type: "faq",
              enabled: true,
              heading: "よくある質問",
              body: "駐車場はありますか？｜店舗横に6台分の専用駐車場をご用意しています。",
            },
            {
              type: "company",
              enabled: true,
              heading: "店舗情報・アクセス",
              body: "店名：ひまわりベーカリー\n所在地：愛知県名古屋市千種区覚王山通1-2-3\n営業時間：7:00〜17:00（月・火定休）",
            },
          ],
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      templates: createSampleData().templates,
      colorPresets: createSampleData().colorPresets,
      sites: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSampleData()
    var templates = Array.isArray(raw.templates) ? raw.templates : createSampleData().templates
    var colorPresets = Array.isArray(raw.colorPresets)
      ? raw.colorPresets
      : createSampleData().colorPresets
    var sites = Array.isArray(raw.sites) ? raw.sites : []
    return {
      version: 1,
      templates: templates,
      colorPresets: colorPresets,
      sites: sites.map(function (s, idx) {
        return {
          id: String(s.id || "SITE-" + String(idx + 1).padStart(3, "0")),
          title: String(s.title || ""),
          company: String(s.company || ""),
          category: String(s.category || CATEGORY_LIST[0]),
          status: STATUS_LIST.indexOf(s.status) !== -1 ? s.status : "下書き",
          ctaText: String(s.ctaText || "お問い合わせはこちら"),
          ctaUrl: String(s.ctaUrl || "#contact"),
          themeColor: sanitizeHex(s.themeColor, "#4f46e5"),
          accentColor: sanitizeHex(s.accentColor, "#0f766e"),
          updatedAt: String(s.updatedAt || todayIso(0)),
          sections:
            Array.isArray(s.sections) && s.sections.length > 0
              ? s.sections.map(function (sec) {
                  return {
                    type: SECTION_META[sec.type] ? sec.type : "strengths",
                    enabled: sec.enabled !== false,
                    heading: String(sec.heading || ""),
                    body: String(sec.body || ""),
                  }
                })
              : defaultSections(),
        }
      }),
    }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        var initial = createSampleData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
        return initial
      }
      return normalizeState(JSON.parse(raw))
    } catch (e) {
      return createSampleData()
    }
  }

  var state = loadState()

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      // ignore
    }
  }

  // IndexedDB handle persistence
  function openHandleDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      var req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = function () {
        var db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) {
          db.createObjectStore(FS_STORE_NAME)
        }
      }
      req.onsuccess = function () {
        resolve(req.result)
      }
      req.onerror = function () {
        reject(req.error)
      }
    })
  }

  function saveDirHandleToDb(handle) {
    return openHandleDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_KEY)
        tx.oncomplete = function () {
          resolve()
        }
        tx.onerror = function () {
          reject(tx.error)
        }
      })
    })
  }

  function loadDirHandleFromDb() {
    return openHandleDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(FS_STORE_NAME, "readonly")
        var req = tx.objectStore(FS_STORE_NAME).get(FS_KEY)
        req.onsuccess = function () {
          resolve(req.result || null)
        }
        req.onerror = function () {
          reject(req.error)
        }
      })
    })
  }

  function clearDirHandleFromDb() {
    return openHandleDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_KEY)
        tx.oncomplete = function () {
          resolve()
        }
        tx.onerror = function () {
          reject(tx.error)
        }
      })
    })
  }

  function writeStateToFolder() {
    if (!fsState.dirHandle) return Promise.resolve()
    var snapshot = JSON.stringify(state, null, 2)
    fsWriteChain = fsWriteChain
      .then(function () {
        return fsState.dirHandle.getFileHandle(DATA_FILE_NAME, { create: true })
      })
      .then(function (fileHandle) {
        return fileHandle.createWritable()
      })
      .then(function (writable) {
        return writable.write(snapshot).then(function () {
          return writable.close()
        })
      })
      .then(function () {
        fsState.lastSavedAt = formatTimeHMS(new Date())
        fsState.error = ""
        renderStorageBar()
      })
      .catch(function (err) {
        fsState.error = "フォルダ保存失敗：" + (err && err.message ? err.message : "権限エラー")
        renderStorageBar()
      })
    return fsWriteChain
  }

  function persistState() {
    saveToLocalStorage()
    if (fsState.dirHandle) {
      writeStateToFolder()
    }
  }

  function connectFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に対応していません（PC版Chrome／Edge推奨）")
      return
    }
    window
      .showDirectoryPicker({ mode: "readwrite" })
      .then(function (handle) {
        fsState.dirHandle = handle
        fsState.savedHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        fsState.error = ""
        return saveDirHandleToDb(handle)
          .catch(function () {})
          .then(function () {
            return handle.getFileHandle(DATA_FILE_NAME).then(
              function (existingFile) {
                return existingFile.getFile().then(function (f) {
                  return f.text().then(function (txt) {
                    if (
                      txt &&
                      window.confirm(
                        "フォルダ内に既存の " +
                          DATA_FILE_NAME +
                          " が見つかりました。フォルダのデータを読み込みますか？（キャンセルで現在のデータを上書き保存します）",
                      )
                    ) {
                      state = normalizeState(JSON.parse(txt))
                      saveToLocalStorage()
                      showToast("PCフォルダからデータを読み込みました")
                    } else {
                      return writeStateToFolder()
                    }
                  })
                })
              },
              function () {
                return writeStateToFolder()
              },
            )
          })
      })
      .then(function () {
        renderAll()
        showToast("PCフォルダ「" + fsState.folderName + "」へ自動保存を接続しました")
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダ接続をキャンセルまたは失敗しました")
      })
  }

  function reconnectFolder() {
    if (!fsState.savedHandle) return
    fsState.savedHandle
      .requestPermission({ mode: "readwrite" })
      .then(function (perm) {
        if (perm === "granted") {
          fsState.dirHandle = fsState.savedHandle
          fsState.folderName = fsState.savedHandle.name || "選択フォルダ"
          fsState.error = ""
          return writeStateToFolder().then(function () {
            renderAll()
            showToast("PCフォルダ「" + fsState.folderName + "」に再接続しました")
          })
        } else {
          showToast("フォルダへの書き込み権限が許可されませんでした")
        }
      })
      .catch(function () {
        showToast("再接続に失敗しました。もう一度フォルダを選択してください")
      })
  }

  function disconnectFolder() {
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    clearDirHandleFromDb()
      .catch(function () {})
      .then(function () {
        renderAll()
        showToast("PCフォルダ自動保存を解除しました")
      })
  }

  function initFolderHandle() {
    if (!fsState.supported) {
      renderStorageBar()
      return
    }
    loadDirHandleFromDb()
      .then(function (handle) {
        if (!handle) {
          renderStorageBar()
          return
        }
        fsState.savedHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        if (typeof handle.queryPermission === "function") {
          return handle.queryPermission({ mode: "readwrite" }).then(function (perm) {
            if (perm === "granted") {
              fsState.dirHandle = handle
              return writeStateToFolder()
            }
            renderStorageBar()
          })
        }
        renderStorageBar()
      })
      .catch(function () {
        renderStorageBar()
      })
  }

  // Standalone HTML generator
  function parseLines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map(function (l) {
        return l.trim()
      })
      .filter(Boolean)
  }

  function generateStandaloneHtml(site) {
    var main = sanitizeHex(site.themeColor, "#4f46e5")
    var accent = sanitizeHex(site.accentColor, "#0f766e")
    var ctaUrl = sanitizeUrl(site.ctaUrl)
    var ctaText = escapeHtml(site.ctaText || "お問い合わせ")

    var sectionsHtml = site.sections
      .filter(function (sec) {
        return sec.enabled
      })
      .map(function (sec) {
        var lines = parseLines(sec.body)
        if (sec.type === "hero") {
          return (
            '<section class="hero">' +
            '<div class="wrap">' +
            '<div class="eyebrow">' +
            escapeHtml(site.company) +
            "</div>" +
            "<h1>" +
            escapeHtml(sec.heading) +
            "</h1>" +
            '<p class="lead">' +
            escapeHtml(sec.body) +
            "</p>" +
            '<a class="cta-btn" href="' +
            escapeHtml(ctaUrl) +
            '">' +
            ctaText +
            "</a>" +
            "</div></section>"
          )
        }
        if (sec.type === "strengths") {
          var cards = lines
            .map(function (line, i) {
              var parts = line.split("｜")
              return (
                '<div class="card">' +
                '<div class="num">0' +
                (i + 1) +
                "</div>" +
                "<h3>" +
                escapeHtml(parts[0] || "") +
                "</h3>" +
                (parts[1] ? "<p>" + escapeHtml(parts[1]) + "</p>" : "") +
                "</div>"
              )
            })
            .join("")
          return (
            '<section class="sec"><div class="wrap"><h2>' +
            escapeHtml(sec.heading) +
            '</h2><div class="grid">' +
            cards +
            "</div></div></section>"
          )
        }
        if (sec.type === "services") {
          var items = lines
            .map(function (line) {
              var parts = line.split("｜")
              return (
                '<div class="price-row">' +
                '<div class="price-head"><strong>' +
                escapeHtml(parts[0] || "") +
                '</strong><span class="price-val">' +
                escapeHtml(parts[1] || "") +
                "</span></div>" +
                (parts[2] ? '<p class="price-desc">' + escapeHtml(parts[2]) + "</p>" : "") +
                "</div>"
              )
            })
            .join("")
          return (
            '<section class="sec alt"><div class="wrap"><h2>' +
            escapeHtml(sec.heading) +
            '</h2><div class="stack">' +
            items +
            "</div></div></section>"
          )
        }
        if (sec.type === "cases") {
          var cases = lines
            .map(function (line) {
              var parts = line.split("｜")
              return (
                '<div class="case-card"><strong>' +
                escapeHtml(parts[0] || "") +
                "</strong><p>" +
                escapeHtml(parts[1] || "") +
                "</p></div>"
              )
            })
            .join("")
          return (
            '<section class="sec"><div class="wrap"><h2>' +
            escapeHtml(sec.heading) +
            '</h2><div class="stack">' +
            cases +
            "</div></div></section>"
          )
        }
        if (sec.type === "faq") {
          var faqs = lines
            .map(function (line) {
              var parts = line.split("｜")
              return (
                '<div class="faq-item"><div class="faq-q">Q. ' +
                escapeHtml(parts[0] || "") +
                '</div><div class="faq-a">A. ' +
                escapeHtml(parts[1] || "") +
                "</div></div>"
              )
            })
            .join("")
          return (
            '<section class="sec alt"><div class="wrap"><h2>' +
            escapeHtml(sec.heading) +
            '</h2><div class="stack">' +
            faqs +
            "</div></div></section>"
          )
        }
        return (
          '<section class="sec" id="contact"><div class="wrap"><h2>' +
          escapeHtml(sec.heading) +
          '</h2><div class="company-box">' +
          lines
            .map(function (l) {
              return "<div>" + escapeHtml(l) + "</div>"
            })
            .join("") +
          '</div><div style="text-align:center;margin-top:24px;"><a class="cta-btn" href="' +
          escapeHtml(ctaUrl) +
          '">' +
          ctaText +
          "</a></div></div></section>"
        )
      })
      .join("")

    return (
      "<!doctype html>\n" +
      '<html lang="ja">\n<head>\n<meta charset="UTF-8" />\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n' +
      "<title>" +
      escapeHtml(site.title) +
      "</title>\n<style>\n" +
      "*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Sans','Yu Gothic',sans-serif;color:#1e293b;line-height:1.65;background:#fff}" +
      ".wrap{max-width:960px;margin:0 auto;padding:0 18px}" +
      "header.site-nav{background:#fff;border-bottom:1px solid #e2e8f0;padding:14px 0;position:sticky;top:0}" +
      ".nav-inner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}" +
      ".brand{font-weight:800;font-size:1rem;color:" +
      main +
      "}" +
      ".nav-cta{background:" +
      main +
      ";color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:700;font-size:.85rem}" +
      ".hero{background:linear-gradient(135deg," +
      main +
      "," +
      accent +
      ");color:#fff;padding:56px 0;text-align:center}" +
      ".eyebrow{display:inline-block;background:rgba(255,255,255,.18);padding:4px 12px;border-radius:999px;font-size:.82rem;font-weight:700;margin-bottom:14px}" +
      ".hero h1{margin:0 0 14px;font-size:clamp(1.5rem,4vw,2.3rem);line-height:1.3}" +
      ".lead{max-width:680px;margin:0 auto 24px;font-size:1rem;opacity:.95}" +
      ".cta-btn{display:inline-block;background:#fff;color:" +
      main +
      ";text-decoration:none;padding:13px 26px;border-radius:999px;font-weight:800;box-shadow:0 6px 18px rgba(0,0,0,.15)}" +
      ".sec{padding:48px 0}.sec.alt{background:#f8fafc}" +
      "h2{margin:0 0 24px;text-align:center;font-size:1.4rem;color:" +
      main +
      "}" +
      ".grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}" +
      ".card,.price-row,.case-card,.faq-item,.company-box{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:18px}" +
      ".num{font-weight:800;color:" +
      accent +
      ";font-size:.9rem;margin-bottom:6px}" +
      ".card h3{margin:0 0 8px;font-size:1.02rem}.card p,.price-desc,.case-card p{margin:0;font-size:.92rem;color:#475569}" +
      ".stack{display:flex;flex-direction:column;gap:12px}" +
      ".price-head{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:6px}" +
      ".price-val{font-weight:800;color:" +
      main +
      "}" +
      ".faq-q{font-weight:800;margin-bottom:6px;color:" +
      main +
      "}.faq-a{font-size:.92rem;color:#334155}" +
      ".company-box{display:flex;flex-direction:column;gap:6px;font-size:.94rem}" +
      "footer{background:#0f172a;color:#cbd5e1;text-align:center;padding:24px 16px;font-size:.82rem}" +
      "</style>\n</head>\n<body>\n" +
      '<header class="site-nav"><div class="wrap nav-inner"><div class="brand">' +
      escapeHtml(site.company) +
      '</div><a class="nav-cta" href="' +
      escapeHtml(ctaUrl) +
      '">' +
      ctaText +
      "</a></div></header>\n" +
      "<main>" +
      sectionsHtml +
      "</main>\n" +
      "<footer>&copy; " +
      new Date().getFullYear() +
      " " +
      escapeHtml(site.company) +
      "</footer>\n</body>\n</html>"
    )
  }

  function downloadBlob(content, filename, mimeType) {
    var blob = new Blob([content], { type: mimeType })
    var url = URL.createObjectURL(blob)
    var a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(function () {
      URL.revokeObjectURL(url)
    }, 1000)
  }

  function downloadSiteHtml(site) {
    var html = generateStandaloneHtml(site)
    var safeId = String(site.id || "site")
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "")
    downloadBlob(html, safeId + "-" + todayIso(0) + ".html", "text/html;charset=utf-8")
    showToast("1枚完結HTMLファイルを書き出しました")
  }

  function openPreview(site) {
    currentPreviewSite = site
    var modal = document.getElementById("preview-modal")
    var titleEl = document.getElementById("preview-modal-title")
    var iframe = document.getElementById("preview-iframe")
    var stage = document.getElementById("preview-stage")
    titleEl.textContent = "プレビュー：" + (site.title || site.company || "無題サイト")
    iframe.srcdoc = generateStandaloneHtml(site)
    stage.classList.remove("is-mobile")
    document.getElementById("btn-prev-pc").classList.add("active-toggle")
    document.getElementById("btn-prev-sp").classList.remove("active-toggle")
    modal.classList.remove("hidden")
  }

  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")

    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusHtml =
        "📁 <strong>PCフォルダ自動保存中：</strong>「" +
        escapeHtml(fsState.folderName) +
        "」/" +
        escapeHtml(DATA_FILE_NAME) +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" id="btn-bar-disconnect">フォルダ連携を解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "⚠️ 前回のPCフォルダ「" +
        escapeHtml(fsState.folderName) +
        "」への再接続が必要です（現在はブラウザ内localStorageに保存中）"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-warning" id="btn-bar-reconnect">フォルダへ再接続</button>' +
        '<button type="button" class="btn btn-sm" id="btn-bar-connect">別のフォルダを選択</button>'
    } else if (fsState.supported) {
      statusHtml = "💾 保存先：ブラウザ内（localStorage）に自動保存中"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-secondary" id="btn-bar-connect">📁 PCフォルダ自動保存を接続</button>'
    } else {
      statusHtml =
        "💾 保存先：ブラウザ内（localStorage）に自動保存中（PCフォルダ自動保存はPC版Chrome／Edge対応）"
    }

    if (fsState.error) {
      statusHtml += " (" + escapeHtml(fsState.error) + ")"
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status-text">' +
      statusHtml +
      "</div>" +
      (actionsHtml ? '<div class="storage-actions">' + actionsHtml + "</div>" : "") +
      "</div>"

    var btnConnect = document.getElementById("btn-bar-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectFolder)
    var btnReconnect = document.getElementById("btn-bar-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectFolder)
    var btnDisconnect = document.getElementById("btn-bar-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectFolder)
  }

  function getFilteredSites() {
    var q = filters.query.trim().toLowerCase()
    return state.sites.filter(function (s) {
      if (filters.category !== "all" && s.category !== filters.category) return false
      if (filters.status !== "all" && s.status !== filters.status) return false
      if (q) {
        var secText = s.sections
          .map(function (sec) {
            return sec.heading + " " + sec.body
          })
          .join(" ")
        var hay = (s.title + " " + s.company + " " + s.category + " " + secText).toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })
  }

  function renderListTab() {
    var total = state.sites.length
    var readyCount = state.sites.filter(function (s) {
      return s.status === "公開準備完了"
    }).length
    var wipCount = total - readyCount
    var totalEnabledSections = state.sites.reduce(function (sum, s) {
      return (
        sum +
        s.sections.filter(function (sec) {
          return sec.enabled
        }).length
      )
    }, 0)

    var filtered = getFilteredSites()
    var catOpts =
      '<option value="all">すべて</option>' +
      CATEGORY_LIST.map(function (c) {
        return (
          '<option value="' +
          escapeHtml(c) +
          '"' +
          (filters.category === c ? " selected" : "") +
          ">" +
          escapeHtml(c) +
          "</option>"
        )
      }).join("")

    var chipsHtml =
      '<button type="button" class="chip-btn' +
      (filters.status === "all" ? " active" : "") +
      '" data-chip-status="all">すべて (' +
      total +
      ")</button>" +
      STATUS_LIST.map(function (st) {
        var cnt = state.sites.filter(function (s) {
          return s.status === st
        }).length
        return (
          '<button type="button" class="chip-btn' +
          (filters.status === st ? " active" : "") +
          '" data-chip-status="' +
          escapeHtml(st) +
          '">' +
          escapeHtml(st) +
          " (" +
          cnt +
          ")</button>"
        )
      }).join("")

    var cardsHtml = ""
    if (filtered.length === 0) {
      cardsHtml =
        '<div class="empty-state">' +
        "<p>条件に一致するサイトがありません。</p>" +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-empty-add">＋ 新規サイトを作成</button>' +
        "</div>"
    } else {
      cardsHtml = filtered
        .map(function (s) {
          var badgeClass =
            s.status === "公開準備完了"
              ? "badge-ready"
              : s.status === "作成中"
                ? "badge-working"
                : "badge-draft"
          var heroSec = s.sections.find(function (sec) {
            return sec.type === "hero"
          })
          var pillsHtml = s.sections
            .map(function (sec) {
              var shortLabel = (
                SECTION_META[sec.type] ? SECTION_META[sec.type].label : sec.type
              ).replace(/^\d+\.\s*/, "")
              return (
                '<span class="section-pill' +
                (sec.enabled ? "" : " is-off") +
                '">' +
                (sec.enabled ? "✅ " : "⏸ ") +
                escapeHtml(shortLabel) +
                "</span>"
              )
            })
            .join("")

          return (
            '<article class="record-card" style="border-left-color:' +
            escapeHtml(s.themeColor) +
            '">' +
            '<div class="record-top">' +
            '<div class="record-title-wrap">' +
            '<div class="record-badges">' +
            '<span class="badge ' +
            badgeClass +
            '">' +
            escapeHtml(s.status) +
            "</span>" +
            '<span class="badge">' +
            escapeHtml(s.category) +
            "</span>" +
            '<span class="swatch-pair" title="テーマカラー">' +
            '<span class="swatch-dot" style="background:' +
            escapeHtml(s.themeColor) +
            '"></span>' +
            '<span class="swatch-dot" style="background:' +
            escapeHtml(s.accentColor) +
            '"></span>' +
            "</span>" +
            "</div>" +
            '<h3 class="record-title">' +
            escapeHtml(s.title) +
            "</h3>" +
            '<div class="record-sub">' +
            escapeHtml(s.company) +
            (heroSec && heroSec.heading ? " ／ " + escapeHtml(heroSec.heading) : "") +
            "</div>" +
            "</div>" +
            "</div>" +
            '<div class="section-pill-list">' +
            pillsHtml +
            "</div>" +
            '<div class="record-footer">' +
            '<div class="record-info-line">更新日：' +
            escapeHtml(s.updatedAt) +
            "</div>" +
            '<div class="btn-row">' +
            '<button type="button" class="btn btn-sm btn-secondary" data-preview-id="' +
            escapeHtml(s.id) +
            '">👁 プレビュー</button>' +
            '<button type="button" class="btn btn-sm btn-success" data-html-id="' +
            escapeHtml(s.id) +
            '">⬇ HTML書き出し</button>' +
            '<button type="button" class="btn btn-sm" data-edit-id="' +
            escapeHtml(s.id) +
            '">✏️ セクション編集</button>' +
            '<button type="button" class="btn btn-sm" data-dup-id="' +
            escapeHtml(s.id) +
            '">📋 複製</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-del-id="' +
            escapeHtml(s.id) +
            '">🗑 削除</button>' +
            "</div>" +
            "</div>" +
            "</article>"
          )
        })
        .join("")
    }

    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">管理サイト数</div><div class="kpi-value is-primary">' +
      total +
      "サイト</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">公開準備完了</div><div class="kpi-value is-success">' +
      readyCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">作成中・下書き</div><div class="kpi-value is-warning">' +
      wipCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">有効セクション合計</div><div class="kpi-value">' +
      totalEnabledSections +
      "個</div></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">サイト検索・絞り込み</h2><p class="card-subtitle">企業名・タイトル・セクション本文から横断検索できます</p></div>' +
      '<button type="button" class="btn btn-sm" id="btn-filter-clear">条件をクリア</button>' +
      "</div>" +
      '<div class="filter-grid">' +
      '<div class="field-group"><label class="field-label" for="f-query">キーワード検索</label><input type="text" id="f-query" value="' +
      escapeHtml(filters.query) +
      '" placeholder="例：工務店、整体、創業融資、物流..." /></div>' +
      '<div class="field-group"><label class="field-label" for="f-cat">業種カテゴリ</label><select id="f-cat">' +
      catOpts +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="f-status">ステータス</label><select id="f-status">' +
      '<option value="all"' +
      (filters.status === "all" ? " selected" : "") +
      ">すべて</option>" +
      STATUS_LIST.map(function (st) {
        return (
          '<option value="' +
          escapeHtml(st) +
          '"' +
          (filters.status === st ? " selected" : "") +
          ">" +
          escapeHtml(st) +
          "</option>"
        )
      }).join("") +
      "</select></div>" +
      "</div>" +
      '<div class="status-chips">' +
      chipsHtml +
      "</div>" +
      "</div>" +
      '<div class="record-list">' +
      cardsHtml +
      "</div>"

    document.getElementById("f-query").addEventListener("input", function (e) {
      filters.query = e.target.value
      renderListTab()
    })
    document.getElementById("f-cat").addEventListener("change", function (e) {
      filters.category = e.target.value
      renderListTab()
    })
    document.getElementById("f-status").addEventListener("change", function (e) {
      filters.status = e.target.value
      renderListTab()
    })
    document.getElementById("btn-filter-clear").addEventListener("click", function () {
      filters = { query: "", category: "all", status: "all" }
      renderListTab()
    })

    var btnEmptyAdd = document.getElementById("btn-empty-add")
    if (btnEmptyAdd) {
      btnEmptyAdd.addEventListener("click", function () {
        startNewSite()
      })
    }

    container.querySelectorAll("[data-chip-status]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filters.status = btn.getAttribute("data-chip-status")
        renderListTab()
      })
    })
    container.querySelectorAll("[data-preview-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-preview-id")
        var site = state.sites.find(function (s) {
          return s.id === id
        })
        if (site) openPreview(site)
      })
    })
    container.querySelectorAll("[data-html-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-html-id")
        var site = state.sites.find(function (s) {
          return s.id === id
        })
        if (site) downloadSiteHtml(site)
      })
    })
    container.querySelectorAll("[data-edit-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-edit-id")
        var site = state.sites.find(function (s) {
          return s.id === id
        })
        if (!site) return
        editingSiteId = site.id
        draftSite = cloneSite(site)
        switchTab("form")
      })
    })
    container.querySelectorAll("[data-dup-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-dup-id")
        var orig = state.sites.find(function (s) {
          return s.id === id
        })
        if (!orig) return
        var copy = cloneSite(orig)
        copy.id = makeId("SITE")
        copy.title = orig.title + "（複製）"
        copy.updatedAt = todayIso(0)
        state.sites.unshift(copy)
        persistState()
        renderListTab()
        showToast("サイトを複製しました")
      })
    })
    container.querySelectorAll("[data-del-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-del-id")
        var site = state.sites.find(function (s) {
          return s.id === id
        })
        if (!site) return
        if (!window.confirm("「" + site.title + "」を削除しますか？")) return
        state.sites = state.sites.filter(function (s) {
          return s.id !== id
        })
        persistState()
        renderListTab()
        showToast("サイトを削除しました")
      })
    })
  }

  function startNewSite() {
    editingSiteId = null
    draftSite = {
      id: "",
      title: "",
      company: "",
      category: CATEGORY_LIST[0],
      status: "作成中",
      ctaText: "無料相談・お問い合わせはこちら",
      ctaUrl: "#contact",
      themeColor: "#4f46e5",
      accentColor: "#0f766e",
      updatedAt: todayIso(0),
      sections: defaultSections(),
    }
    switchTab("form")
  }

  function syncDraftFromForm() {
    if (!draftSite) return
    var titleEl = document.getElementById("in-title")
    if (!titleEl) return
    draftSite.title = titleEl.value.trim()
    draftSite.company = document.getElementById("in-company").value.trim()
    draftSite.category = document.getElementById("in-cat").value
    draftSite.status = document.getElementById("in-status").value
    draftSite.ctaText = document.getElementById("in-cta-text").value.trim()
    draftSite.ctaUrl = document.getElementById("in-cta-url").value.trim()
    draftSite.themeColor = sanitizeHex(document.getElementById("in-theme").value, "#4f46e5")
    draftSite.accentColor = sanitizeHex(document.getElementById("in-accent").value, "#0f766e")

    draftSite.sections.forEach(function (sec, idx) {
      var chk = document.getElementById("sec-en-" + idx)
      var hd = document.getElementById("sec-hd-" + idx)
      var bd = document.getElementById("sec-bd-" + idx)
      if (chk) sec.enabled = chk.checked
      if (hd) sec.heading = hd.value
      if (bd) sec.body = bd.value
    })
  }

  function renderFormTab() {
    if (!draftSite) {
      startNewSite()
      return
    }

    var tplOpts =
      '<option value="">テンプレートを選択...</option>' +
      state.templates
        .map(function (t) {
          return '<option value="' + escapeHtml(t.id) + '">' + escapeHtml(t.name) + "</option>"
        })
        .join("")

    var colorOpts =
      '<option value="">カラープリセットから選択...</option>' +
      state.colorPresets
        .map(function (c) {
          return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + "</option>"
        })
        .join("")

    var catOpts = CATEGORY_LIST.map(function (c) {
      return (
        '<option value="' +
        escapeHtml(c) +
        '"' +
        (draftSite.category === c ? " selected" : "") +
        ">" +
        escapeHtml(c) +
        "</option>"
      )
    }).join("")

    var statusOpts = STATUS_LIST.map(function (st) {
      return (
        '<option value="' +
        escapeHtml(st) +
        '"' +
        (draftSite.status === st ? " selected" : "") +
        ">" +
        escapeHtml(st) +
        "</option>"
      )
    }).join("")

    var sectionsHtml = draftSite.sections
      .map(function (sec, idx) {
        var meta = SECTION_META[sec.type] || { label: sec.type, placeholder: "" }
        return (
          '<div class="section-block' +
          (sec.enabled ? "" : " is-disabled") +
          '">' +
          '<div class="section-block-header">' +
          '<div class="section-block-title">' +
          '<label class="section-toggle-label">' +
          '<input type="checkbox" id="sec-en-' +
          idx +
          '" data-sec-toggle="' +
          idx +
          '"' +
          (sec.enabled ? " checked" : "") +
          " /> " +
          escapeHtml(meta.label) +
          "</label>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm" data-sec-up="' +
          idx +
          '"' +
          (idx === 0 ? " disabled" : "") +
          ">▲ 上へ</button>" +
          '<button type="button" class="btn btn-sm" data-sec-down="' +
          idx +
          '"' +
          (idx === draftSite.sections.length - 1 ? " disabled" : "") +
          ">▼ 下へ</button>" +
          "</div>" +
          "</div>" +
          '<div class="form-grid">' +
          '<div class="field-group full-span"><label class="field-label" for="sec-hd-' +
          idx +
          '">セクション見出し</label><input type="text" id="sec-hd-' +
          idx +
          '" value="' +
          escapeHtml(sec.heading) +
          '" /></div>' +
          '<div class="field-group full-span"><label class="field-label" for="sec-bd-' +
          idx +
          '">内容（' +
          escapeHtml(meta.placeholder) +
          '）</label><textarea id="sec-bd-' +
          idx +
          '" rows="3">' +
          escapeHtml(sec.body) +
          "</textarea></div>" +
          "</div>" +
          "</div>"
        )
      })
      .join("")

    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">' +
      (editingSiteId ? "サイト・セクションを編集" : "新規サイトを作成") +
      '</h2><p class="card-subtitle">セクション単位で表示ON/OFF・並び替えを行い、そのまま1枚HTMLを書き出せます</p></div>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-live-preview">👁 入力内容でプレビュー</button>' +
      '<button type="button" class="btn btn-success btn-sm" id="btn-live-html">⬇ 1枚HTML書き出し</button>' +
      "</div>" +
      "</div>" +
      (editingSiteId
        ? '<div class="edit-banner"><span>編集中：<strong>' +
          escapeHtml(draftSite.title) +
          '</strong></span><button type="button" class="btn btn-sm" id="btn-cancel-edit">新規作成へ切替</button></div>'
        : "") +
      '<div class="template-helper">' +
      '<div class="form-grid">' +
      '<div class="field-group"><label class="field-label" for="sel-tpl">業種テンプレート適用</label><div class="template-helper-row"><select id="sel-tpl">' +
      tplOpts +
      '</select><button type="button" class="btn btn-sm btn-secondary" id="btn-apply-tpl">適用</button></div></div>' +
      '<div class="field-group"><label class="field-label" for="sel-clr">カラープリセット適用</label><div class="template-helper-row"><select id="sel-clr">' +
      colorOpts +
      '</select><button type="button" class="btn btn-sm btn-secondary" id="btn-apply-clr">適用</button></div></div>' +
      "</div>" +
      "</div>" +
      '<form id="site-form">' +
      '<div class="form-grid">' +
      '<div class="field-group full-span"><label class="field-label" for="in-title">サイトタイトル（ブラウザタブ・SEO用）*</label><input type="text" id="in-title" required value="' +
      escapeHtml(draftSite.title) +
      '" placeholder="例：株式会社あおぞら工務店｜名古屋の注文住宅" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-company">企業・店舗名 *</label><input type="text" id="in-company" required value="' +
      escapeHtml(draftSite.company) +
      '" placeholder="例：株式会社あおぞら工務店" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-cat">業種カテゴリ</label><select id="in-cat">' +
      catOpts +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="in-status">公開ステータス</label><select id="in-status">' +
      statusOpts +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="in-cta-text">CTAボタン文言</label><input type="text" id="in-cta-text" value="' +
      escapeHtml(draftSite.ctaText) +
      '" placeholder="例：無料相談・お見積りを申し込む" /></div>' +
      '<div class="field-group full-span"><label class="field-label" for="in-cta-url">CTAリンク先（https:// / mailto: / tel: / #contact）</label><input type="text" id="in-cta-url" value="' +
      escapeHtml(draftSite.ctaUrl) +
      '" placeholder="mailto:info@example.com" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-theme">メインカラー</label><input type="color" id="in-theme" value="' +
      escapeHtml(draftSite.themeColor) +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-accent">アクセントカラー</label><input type="color" id="in-accent" value="' +
      escapeHtml(draftSite.accentColor) +
      '" /></div>' +
      "</div>" +
      '<div class="section-builder-list">' +
      sectionsHtml +
      "</div>" +
      '<div class="btn-row" style="margin-top:16px;">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingSiteId ? "💾 サイト更新を保存する" : "💾 サイトを保存する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-back-list">一覧へ戻る</button>' +
      "</div>" +
      "</form>" +
      "</div>"

    document.getElementById("btn-live-preview").addEventListener("click", function () {
      syncDraftFromForm()
      openPreview(draftSite)
    })
    document.getElementById("btn-live-html").addEventListener("click", function () {
      syncDraftFromForm()
      downloadSiteHtml(draftSite)
    })

    document.getElementById("btn-apply-tpl").addEventListener("click", function () {
      syncDraftFromForm()
      var id = document.getElementById("sel-tpl").value
      var tpl = state.templates.find(function (t) {
        return t.id === id
      })
      if (!tpl) {
        showToast("テンプレートを選択してください")
        return
      }
      draftSite.category = tpl.category
      draftSite.themeColor = tpl.themeColor
      draftSite.accentColor = tpl.accentColor
      draftSite.ctaText = tpl.ctaText
      renderFormTab()
      showToast("テンプレート「" + tpl.name + "」を適用しました")
    })

    document.getElementById("btn-apply-clr").addEventListener("click", function () {
      syncDraftFromForm()
      var id = document.getElementById("sel-clr").value
      var clr = state.colorPresets.find(function (c) {
        return c.id === id
      })
      if (!clr) {
        showToast("カラープリセットを選択してください")
        return
      }
      draftSite.themeColor = clr.mainHex
      draftSite.accentColor = clr.accentHex
      renderFormTab()
      showToast("カラー「" + clr.name + "」を適用しました")
    })

    container.querySelectorAll("[data-sec-toggle]").forEach(function (chk) {
      chk.addEventListener("change", function () {
        syncDraftFromForm()
        renderFormTab()
      })
    })
    container.querySelectorAll("[data-sec-up]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        syncDraftFromForm()
        var idx = Number(btn.getAttribute("data-sec-up"))
        if (idx > 0) {
          var tmp = draftSite.sections[idx - 1]
          draftSite.sections[idx - 1] = draftSite.sections[idx]
          draftSite.sections[idx] = tmp
          renderFormTab()
        }
      })
    })
    container.querySelectorAll("[data-sec-down]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        syncDraftFromForm()
        var idx = Number(btn.getAttribute("data-sec-down"))
        if (idx < draftSite.sections.length - 1) {
          var tmp = draftSite.sections[idx + 1]
          draftSite.sections[idx + 1] = draftSite.sections[idx]
          draftSite.sections[idx] = tmp
          renderFormTab()
        }
      })
    })

    var btnCancel = document.getElementById("btn-cancel-edit")
    if (btnCancel) {
      btnCancel.addEventListener("click", function () {
        startNewSite()
      })
    }
    document.getElementById("btn-back-list").addEventListener("click", function () {
      editingSiteId = null
      draftSite = null
      switchTab("list")
    })

    document.getElementById("site-form").addEventListener("submit", function (e) {
      e.preventDefault()
      syncDraftFromForm()
      if (!draftSite.title || !draftSite.company) {
        showToast("サイトタイトルと企業・店舗名は必須です")
        return
      }
      draftSite.updatedAt = todayIso(0)
      if (editingSiteId) {
        var idx = state.sites.findIndex(function (s) {
          return s.id === editingSiteId
        })
        if (idx !== -1) state.sites[idx] = cloneSite(draftSite)
        showToast("サイトを更新しました")
      } else {
        var created = cloneSite(draftSite)
        created.id = makeId("SITE")
        state.sites.unshift(created)
        showToast("新規サイトを保存しました")
      }
      editingSiteId = null
      draftSite = null
      persistState()
      switchTab("list")
    })
  }

  function renderMasterTab() {
    var editTpl = editingTplId
      ? state.templates.find(function (t) {
          return t.id === editingTplId
        })
      : null
    var editClr = editingColorId
      ? state.colorPresets.find(function (c) {
          return c.id === editingColorId
        })
      : null

    var tplListHtml = state.templates
      .map(function (t) {
        return (
          '<div class="master-item">' +
          '<div class="master-item-main">' +
          '<span class="swatch-dot" style="background:' +
          escapeHtml(t.themeColor) +
          '"></span>' +
          '<div><div class="master-name">' +
          escapeHtml(t.name) +
          '</div><div class="master-desc">' +
          escapeHtml(t.category) +
          " ／ CTA：" +
          escapeHtml(t.ctaText) +
          "</div></div>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm" data-tpl-edit="' +
          escapeHtml(t.id) +
          '">編集</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-tpl-del="' +
          escapeHtml(t.id) +
          '">削除</button>' +
          "</div>" +
          "</div>"
        )
      })
      .join("")

    var clrListHtml = state.colorPresets
      .map(function (c) {
        return (
          '<div class="master-item">' +
          '<div class="master-item-main">' +
          '<span class="swatch-pair"><span class="swatch-dot" style="background:' +
          escapeHtml(c.mainHex) +
          '"></span><span class="swatch-dot" style="background:' +
          escapeHtml(c.accentHex) +
          '"></span></span>' +
          '<div><div class="master-name">' +
          escapeHtml(c.name) +
          '</div><div class="master-desc">' +
          escapeHtml(c.mainHex) +
          " / " +
          escapeHtml(c.accentHex) +
          "</div></div>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm" data-clr-edit="' +
          escapeHtml(c.id) +
          '">編集</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-clr-del="' +
          escapeHtml(c.id) +
          '">削除</button>' +
          "</div>" +
          "</div>"
        )
      })
      .join("")

    var catOpts = CATEGORY_LIST.map(function (c) {
      return (
        '<option value="' +
        escapeHtml(c) +
        '"' +
        (editTpl && editTpl.category === c ? " selected" : "") +
        ">" +
        escapeHtml(c) +
        "</option>"
      )
    }).join("")

    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">業種テンプレート管理</h2><p class="card-subtitle">よく使う配色・CTA文言の組み合わせを保存できます</p></div></div>' +
      '<div class="master-list">' +
      tplListHtml +
      "</div>" +
      '<form id="tpl-form" class="master-form">' +
      '<div class="field-group"><label class="field-label" for="tpl-name">テンプレート名</label><input type="text" id="tpl-name" required value="' +
      escapeHtml(editTpl ? editTpl.name : "") +
      '" placeholder="例：採用サイト・求人LP型" /></div>' +
      '<div class="field-group"><label class="field-label" for="tpl-cat">業種カテゴリ</label><select id="tpl-cat">' +
      catOpts +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="tpl-cta">標準CTA文言</label><input type="text" id="tpl-cta" value="' +
      escapeHtml(editTpl ? editTpl.ctaText : "") +
      '" placeholder="例：カジュアル面談に応募する" /></div>' +
      '<div class="form-grid">' +
      '<div class="field-group"><label class="field-label" for="tpl-main">メイン色</label><input type="color" id="tpl-main" value="' +
      escapeHtml(editTpl ? editTpl.themeColor : "#4f46e5") +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="tpl-acc">アクセント色</label><input type="color" id="tpl-acc" value="' +
      escapeHtml(editTpl ? editTpl.accentColor : "#0f766e") +
      '" /></div>' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editTpl ? "テンプレートを更新" : "＋ テンプレートを追加") +
      "</button>" +
      (editTpl
        ? '<button type="button" class="btn btn-sm" id="btn-tpl-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">カラープリセット管理</h2><p class="card-subtitle">自社ブランドカラーを登録してワンクリック反映できます</p></div></div>' +
      '<div class="master-list">' +
      clrListHtml +
      "</div>" +
      '<form id="clr-form" class="master-form">' +
      '<div class="field-group"><label class="field-label" for="clr-name">プリセット名</label><input type="text" id="clr-name" required value="' +
      escapeHtml(editClr ? editClr.name : "") +
      '" placeholder="例：コーポレートブルー" /></div>' +
      '<div class="form-grid">' +
      '<div class="field-group"><label class="field-label" for="clr-main">メイン色</label><input type="color" id="clr-main" value="' +
      escapeHtml(editClr ? editClr.mainHex : "#1d4ed8") +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="clr-acc">アクセント色</label><input type="color" id="clr-acc" value="' +
      escapeHtml(editClr ? editClr.accentHex : "#0f766e") +
      '" /></div>' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editClr ? "カラーを更新" : "＋ カラーを追加") +
      "</button>" +
      (editClr
        ? '<button type="button" class="btn btn-sm" id="btn-clr-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"

    container.querySelectorAll("[data-tpl-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingTplId = btn.getAttribute("data-tpl-edit")
        renderMasterTab()
      })
    })
    container.querySelectorAll("[data-tpl-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-tpl-del")
        if (!window.confirm("このテンプレートを削除しますか？")) return
        state.templates = state.templates.filter(function (t) {
          return t.id !== id
        })
        if (editingTplId === id) editingTplId = null
        persistState()
        renderMasterTab()
        showToast("テンプレートを削除しました")
      })
    })
    var tplCancel = document.getElementById("btn-tpl-cancel")
    if (tplCancel) {
      tplCancel.addEventListener("click", function () {
        editingTplId = null
        renderMasterTab()
      })
    }
    document.getElementById("tpl-form").addEventListener("submit", function (e) {
      e.preventDefault()
      var name = document.getElementById("tpl-name").value.trim()
      if (!name) return
      var payload = {
        name: name,
        category: document.getElementById("tpl-cat").value,
        ctaText: document.getElementById("tpl-cta").value.trim() || "お問い合わせはこちら",
        themeColor: sanitizeHex(document.getElementById("tpl-main").value, "#4f46e5"),
        accentColor: sanitizeHex(document.getElementById("tpl-acc").value, "#0f766e"),
      }
      if (editTpl) {
        Object.assign(editTpl, payload)
        editingTplId = null
        showToast("テンプレートを更新しました")
      } else {
        state.templates.push(Object.assign({ id: makeId("TPL") }, payload))
        showToast("テンプレートを追加しました")
      }
      persistState()
      renderMasterTab()
    })

    container.querySelectorAll("[data-clr-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingColorId = btn.getAttribute("data-clr-edit")
        renderMasterTab()
      })
    })
    container.querySelectorAll("[data-clr-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-clr-del")
        if (!window.confirm("このカラープリセットを削除しますか？")) return
        state.colorPresets = state.colorPresets.filter(function (c) {
          return c.id !== id
        })
        if (editingColorId === id) editingColorId = null
        persistState()
        renderMasterTab()
        showToast("カラープリセットを削除しました")
      })
    })
    var clrCancel = document.getElementById("btn-clr-cancel")
    if (clrCancel) {
      clrCancel.addEventListener("click", function () {
        editingColorId = null
        renderMasterTab()
      })
    }
    document.getElementById("clr-form").addEventListener("submit", function (e) {
      e.preventDefault()
      var name = document.getElementById("clr-name").value.trim()
      if (!name) return
      var payload = {
        name: name,
        mainHex: sanitizeHex(document.getElementById("clr-main").value, "#4f46e5"),
        accentHex: sanitizeHex(document.getElementById("clr-acc").value, "#0f766e"),
      }
      if (editClr) {
        Object.assign(editClr, payload)
        editingColorId = null
        showToast("カラープリセットを更新しました")
      } else {
        state.colorPresets.push(Object.assign({ id: makeId("CLR") }, payload))
        showToast("カラープリセットを追加しました")
      }
      persistState()
      renderMasterTab()
    })
  }

  function csvEscape(val) {
    var s = String(val == null ? "" : val)
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"'
    }
    return s
  }

  function exportJson() {
    downloadBlob(
      JSON.stringify(state, null, 2),
      "wix-daitai-" + todayIso(0) + ".json",
      "application/json",
    )
    showToast("JSONファイルを書き出しました")
  }

  function exportCsv() {
    var headers = [
      "ID",
      "サイトタイトル",
      "企業・店舗名",
      "業種カテゴリ",
      "ステータス",
      "有効セクション数",
      "CTA文言",
      "CTAリンク先",
      "メインカラー",
      "更新日",
    ]
    var rows = [headers.map(csvEscape).join(",")]
    state.sites.forEach(function (s) {
      var enabledCount = s.sections.filter(function (sec) {
        return sec.enabled
      }).length
      rows.push(
        [
          s.id,
          s.title,
          s.company,
          s.category,
          s.status,
          enabledCount,
          s.ctaText,
          s.ctaUrl,
          s.themeColor,
          s.updatedAt,
        ]
          .map(csvEscape)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + rows.join("\r\n"),
      "wix-daitai-" + todayIso(0) + ".csv",
      "text/csv;charset=utf-8",
    )
    showToast("CSVファイル（Excel対応）を書き出しました")
  }

  function renderDataTab() {
    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="data-grid">' +
      '<div class="data-box">' +
      "<h3>📁 PCフォルダ自動保存（Chrome／Edge）</h3>" +
      "<p>パソコン内のフォルダを接続すると、変更のたびに <code>" +
      escapeHtml(DATA_FILE_NAME) +
      "</code> へ自動上書き保存します。</p>" +
      '<div class="btn-row">' +
      (fsState.supported
        ? '<button type="button" class="btn btn-primary btn-sm" id="btn-data-connect">📁 フォルダを選択・接続</button>' +
          (fsState.dirHandle
            ? '<button type="button" class="btn btn-sm" id="btn-data-disconnect">連携を解除</button>'
            : "")
        : '<span class="field-hint">※現在のブラウザはPCフォルダ自動保存に非対応です。JSON書き出しをご利用ください。</span>') +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📤 バックアップ書き出し（JSON／CSV）</h3>" +
      "<p>JSONは全サイト・セクション構成込みで復元可能、CSVは管理サイト一覧をExcel等で集計できます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-json">⬇ JSON書き出し</button>' +
      '<button type="button" class="btn btn-sm" id="btn-export-csv">⬇ CSV書き出し（Excel用）</button>' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📥 JSONファイルから復元・読み込み</h3>" +
      "<p>保存済みのJSONファイルを読み込んで復元します（現在のデータは上書きされます）。</p>" +
      '<input type="file" id="input-import-json" accept="application/json,.json" />' +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>🧹 データの初期化（確認あり）</h3>" +
      "<p>日本企業サンプル6件の初期状態に戻すか、全サイトを消去して白紙から始められます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning btn-sm" id="btn-reset-sample">🔄 サンプル6件に戻す</button>' +
      '<button type="button" class="btn btn-danger btn-sm" id="btn-reset-empty">🗑 全データを空にする</button>' +
      "</div>" +
      "</div>" +
      "</div>"

    var btnConnect = document.getElementById("btn-data-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectFolder)
    var btnDisconnect = document.getElementById("btn-data-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectFolder)

    document.getElementById("btn-export-json").addEventListener("click", exportJson)
    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)

    document.getElementById("input-import-json").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0]
      if (!file) return
      var reader = new FileReader()
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result || ""))
          if (
            !window.confirm("選択したJSONファイルで現在のデータを上書きします。よろしいですか？")
          ) {
            e.target.value = ""
            return
          }
          state = normalizeState(parsed)
          persistState()
          renderAll()
          showToast("JSONデータを読み込みました")
        } catch (err) {
          showToast("JSONの形式が正しくありません")
        }
        e.target.value = ""
      }
      reader.readAsText(file, "UTF-8")
    })

    document.getElementById("btn-reset-sample").addEventListener("click", function () {
      if (
        !window.confirm("現在のデータを上書きして、日本企業サンプル6件の初期状態に戻しますか？")
      ) {
        return
      }
      state = createSampleData()
      editingSiteId = null
      draftSite = null
      persistState()
      renderAll()
      showToast("サンプル6件の初期状態に戻しました")
    })

    document.getElementById("btn-reset-empty").addEventListener("click", function () {
      if (!window.confirm("登録済みのサイトをすべて削除して空にしますか？")) {
        return
      }
      state = createEmptyData()
      editingSiteId = null
      draftSite = null
      persistState()
      renderAll()
      showToast("全データを空に初期化しました")
    })
  }

  function switchTab(tabName) {
    currentTab = tabName
    document.querySelectorAll("#tab-nav .tab-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    if (tabName === "list") renderListTab()
    else if (tabName === "form") renderFormTab()
    else if (tabName === "master") renderMasterTab()
    else if (tabName === "data") renderDataTab()
  }

  function renderAll() {
    renderStorageBar()
    switchTab(currentTab)
  }

  // Modal events
  document.getElementById("btn-prev-close").addEventListener("click", function () {
    document.getElementById("preview-modal").classList.add("hidden")
  })
  document.getElementById("preview-modal").addEventListener("click", function (e) {
    if (e.target === e.currentTarget) {
      document.getElementById("preview-modal").classList.add("hidden")
    }
  })
  document.getElementById("btn-prev-pc").addEventListener("click", function () {
    document.getElementById("preview-stage").classList.remove("is-mobile")
    document.getElementById("btn-prev-pc").classList.add("active-toggle")
    document.getElementById("btn-prev-sp").classList.remove("active-toggle")
  })
  document.getElementById("btn-prev-sp").addEventListener("click", function () {
    document.getElementById("preview-stage").classList.add("is-mobile")
    document.getElementById("btn-prev-sp").classList.add("active-toggle")
    document.getElementById("btn-prev-pc").classList.remove("active-toggle")
  })
  document.getElementById("btn-prev-download").addEventListener("click", function () {
    if (currentPreviewSite) downloadSiteHtml(currentPreviewSite)
  })

  document.querySelectorAll("#tab-nav .tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-tab")
      if (tab === "form" && !draftSite) {
        startNewSite()
        return
      }
      switchTab(tab)
    })
  })

  document.getElementById("btn-header-new").addEventListener("click", function () {
    startNewSite()
  })

  initFolderHandle()
  renderAll()
})()
