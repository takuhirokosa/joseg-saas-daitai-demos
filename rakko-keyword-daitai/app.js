;(function () {
  "use strict"

  var STORAGE_KEY = "rakko_keyword_daitai_board_v1"
  var DATA_FILE_NAME = "rakko-keyword-daitai-data.json"
  var FS_DB_NAME = "rakko_keyword_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var INTENT_META = {
    know: { label: "Know（情報収集）", short: "Know", badgeClass: "badge-intent-know" },
    do: { label: "Do（行動・実践）", short: "Do", badgeClass: "badge-intent-do" },
    buy: { label: "Buy（比較・導入）", short: "Buy", badgeClass: "badge-intent-buy" },
    go: { label: "Go（指名・案内）", short: "Go", badgeClass: "badge-intent-go" },
  }

  var STATUS_META = {
    todo: { label: "未着手", badgeClass: "badge-status-todo", cardClass: "is-status-todo" },
    outline: {
      label: "構成作成中",
      badgeClass: "badge-status-outline",
      cardClass: "is-status-outline",
    },
    writing: {
      label: "執筆中",
      badgeClass: "badge-status-writing",
      cardClass: "is-status-writing",
    },
    published: {
      label: "公開済",
      badgeClass: "badge-status-published",
      cardClass: "is-status-published",
    },
  }

  var PRIORITY_META = {
    high: { label: "優先度：高", badgeClass: "badge-priority-high", weight: 3 },
    mid: { label: "優先度：中", badgeClass: "badge-priority-mid", weight: 2 },
    low: { label: "優先度：低", badgeClass: "badge-priority-low", weight: 1 },
  }

  var DIFFICULTY_META = {
    low: "低（狙い目）",
    mid: "中（標準）",
    high: "高（強豪あり）",
  }

  var currentTab = "list"
  var editingKeywordId = null
  var editingClusterId = null
  var editingTemplateId = null

  var filters = {
    query: "",
    intent: "all",
    status: "all",
    clusterId: "all",
    sortBy: "updated_desc",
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
    var d = date || new Date()
    var pad = function (n) {
      return String(n).padStart(2, "0")
    }
    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds())
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function isSafeHttpUrl(url) {
    if (!url || typeof url !== "string") return false
    return /^https?:\/\/[^\s]+$/i.test(url.trim())
  }

  function splitWords(text) {
    return String(text || "")
      .split(/[,、\n]+/)
      .map(function (s) {
        return s.trim()
      })
      .filter(Boolean)
  }

  function makeId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  function createSampleData() {
    return {
      version: 1,
      clusters: [
        {
          id: "cls-dx",
          name: "業務DX・ツール選定",
          icon: "💼",
          description: "中小企業のクラウド導入・ツール比較・補助金活用テーマ",
        },
        {
          id: "cls-backoffice",
          name: "経理・バックオフィス",
          icon: "🧾",
          description: "請求書電子化・インボイス・勤怠・経費精算の運用ノウハウ",
        },
        {
          id: "cls-factory",
          name: "現場改善・製造業DX",
          icon: "🏭",
          description: "紙の日報廃止・タブレット入力・生産管理の現場事例",
        },
        {
          id: "cls-web",
          name: "Web集客・CVR改善",
          icon: "📈",
          description: "BtoBサイトの問い合わせ導線・オウンドメディア運用",
        },
      ],
      templates: [
        {
          id: "tpl-compare",
          name: "比較・ツール選定記事（Buy向け）",
          defaultClusterId: "cls-dx",
          body: "## 導入結論：自社規模に合う選び方の基準\n- 従業員数・月額上限・初期費用の3軸で整理\n## よくある失敗パターンと注意点\n- 機能が多すぎて現場に定着しないケース\n## おすすめツール比較表（料金・機能・無料枠）\n- [ ] 最新料金表を公式サイトで確認\n- [ ] 初期設定の所要時間を追記\n## 導入ステップと社内定着のコツ\n- [ ] 無料トライアルで確認すべき項目リストを入れる",
        },
        {
          id: "tpl-howto",
          name: "手順解説・ハウツー記事（Do向け）",
          defaultClusterId: "cls-backoffice",
          body: "## 結論：最短で始めるための全体像\n- 事前準備から運用開始までの3ステップ\n## 事前準備チェックリスト\n- [ ] 必要な帳票・権限・アカウントの確認\n## 具体的な手順（画面・入力例つき）\n- ステップ1：現状の運用フローを棚卸しする\n- ステップ2：最小範囲でテスト運用する\n- ステップ3：ルールを1枚にまとめて展開する\n## よくある質問（FAQ）\n- [ ] 法令・セキュリティ面の注意点を明記",
        },
        {
          id: "tpl-case",
          name: "課題解決・事例紹介記事（Know/Buy向け）",
          defaultClusterId: "cls-factory",
          body: "## 導入前の課題（紙・Excel運用の限界）\n- 転記ミス・集計の手間・情報共有の遅れ\n## 改善アプローチと選定理由\n- 現場担当者がスマホ・タブレットで迷わず使える設計\n## 導入後の効果（削減時間・コスト試算）\n- [ ] 月間削減時間のモデル試算を記載\n## まとめ・自社で試す最初の一歩\n- [ ] 問い合わせ・無料相談への導線を配置",
        },
      ],
      keywords: [
        {
          id: "KW-001",
          keyword: "クラウド勤怠管理 中小企業 比較",
          clusterId: "cls-dx",
          intent: "buy",
          priority: "high",
          status: "published",
          volume: 2900,
          difficulty: "high",
          assignee: "マーケ部 佐藤",
          suggests: [
            "クラウド勤怠管理 中小企業 安い",
            "勤怠管理システム 30人 おすすめ",
            "勤怠管理 無料 クラウド",
            "建設業 勤怠管理 スマホ",
          ],
          cooccurs: ["打刻", "給与連携", "有給管理", "月額料金", "無料トライアル", "法改正対応"],
          persona:
            "従業員20〜50名規模の総務・社長。タイムカードの集計作業と月末の残業計算をなくしたい。",
          targetUrl: "https://example.com/blog/kintai-cloud-smb-compare",
          updatedAt: todayIso(-2),
          outline:
            "## 結論：従業員30名以下の中小企業が失敗しない選び方\n- 月額300円/人以下・スマホ打刻・給与ソフト連携の3条件で絞る\n## 中小企業向けクラウド勤怠管理5社比較表\n- [x] 各社の2026年最新料金と最低利用人数を確認\n- [x] 直行直帰・シフト制への対応可否を整理\n## 導入前に現場で確認すべきチェック項目\n- [x] 既存の給与計算ソフト（freee/マネフォ/弥生）とのCSV連携\n- [ ] 導入事例（株式会社アオバ工務店のタイムカード廃止例）を追記",
        },
        {
          id: "KW-002",
          keyword: "請求書 電子化 やり方 無料",
          clusterId: "cls-backoffice",
          intent: "do",
          priority: "high",
          status: "writing",
          volume: 4400,
          difficulty: "mid",
          assignee: "編集 鈴木",
          suggests: [
            "請求書 電子化 やり方 エクセル",
            "請求書 PDF 送り方 マナー",
            "電子帳簿保存法 請求書 保存方法",
            "インボイス 請求書 無料 テンプレート",
          ],
          cooccurs: [
            "PDF",
            "電子帳簿保存法",
            "タイムスタンプ",
            "ファイル名ルール",
            "郵送廃止",
            "インボイス",
          ],
          persona:
            "月30〜80件の請求書を紙で印刷・封入している中小企業の経理担当。コストをかけずに電子化したい。",
          targetUrl: "",
          updatedAt: todayIso(-1),
          outline:
            "## 請求書を無料で電子化する3つの手順\n- ステップ1：PDF出力とファイル名ルール（日付_取引先_金額）を決める\n- ステップ2：メール送付時の件名・本文テンプレートを用意する\n- ステップ3：電子帳簿保存法の検索要件を満たすフォルダ保管を整える\n## 取引先へ電子化を案内する際の文面例\n- [x] 郵送廃止の事前案内メール文例を作成\n- [ ] 紙での郵送を希望された場合の例外運用ルールを追加\n## 無料ツールと有料クラウドの境界線\n- [ ] 月50件を超えた時の工数比較表を作成",
        },
        {
          id: "KW-003",
          keyword: "製造業 日報 アプリ タブレット",
          clusterId: "cls-factory",
          intent: "buy",
          priority: "high",
          status: "outline",
          volume: 1600,
          difficulty: "mid",
          assignee: "マーケ部 佐藤",
          suggests: [
            "工場 作業日報 デジタル化",
            "製造業 日報 エクセル 限界",
            "生産管理 日報 アプリ 無料",
            "現場 タブレット 入力 簡単",
          ],
          cooccurs: ["作業時間", "不良数", "ロット番号", "Excel転記", "オフライン対応", "原価集計"],
          persona:
            "町工場・部品加工業の生産管理課長。現場の紙日報を事務員が毎日Excelへ転記する工数を減らしたい。",
          targetUrl: "",
          updatedAt: todayIso(0),
          outline:
            "## 紙の作業日報が工場の利益を圧迫する理由\n- 月40時間の転記作業・記入漏れ・原価把握の遅れ\n## 製造現場で定着するタブレット日報アプリの条件\n- 手袋や油汚れでも押しやすい大きいボタン・選択式入力\n- [ ] 現場写真添付と不良原因プルダウンの画面例を用意\n## 既存Excel・kintone・自作ツールの費用比較\n- [ ] 10名〜30名規模での年間コスト比較表を入れる\n- [ ] 導入初月の現場説明会チェックリストを追加",
        },
        {
          id: "KW-004",
          keyword: "社内マニュアル 作り方 テンプレート",
          clusterId: "cls-dx",
          intent: "know",
          priority: "mid",
          status: "published",
          volume: 6600,
          difficulty: "high",
          assignee: "広報 高橋",
          suggests: [
            "業務マニュアル 作り方 コツ",
            "社内マニュアル 無料 ツール",
            "引き継ぎ マニュアル テンプレート Word",
            "マニュアル 読まれない 原因",
          ],
          cooccurs: [
            "属人化解消",
            "業務標準化",
            "チェックリスト",
            "更新ルール",
            "目次構成",
            "オンボーディング",
          ],
          persona:
            "新入社員の教育やベテラン退職の引き継ぎに悩む総務・チームリーダー。すぐ使える型が欲しい。",
          targetUrl: "https://example.com/blog/internal-manual-template",
          updatedAt: todayIso(-5),
          outline:
            "## 読まれない社内マニュアルに共通する3つの落とし穴\n- 文字が多すぎる・最新化されない・探せない\n## すぐ使える業務マニュアル標準構成テンプレート\n- 1. 目的と対象者 / 2. 事前準備 / 3. 番号付き手順 / 4. よくある失敗\n- [x] コピペ用Markdownテンプレートを掲載\n## マニュアルを陳腐化させない運用ルール\n- [x] 四半期ごとの「要見直し」棚卸し手順を追記",
        },
        {
          id: "KW-005",
          keyword: "BtoB 問い合わせフォーム 項目 最適化",
          clusterId: "cls-web",
          intent: "do",
          priority: "mid",
          status: "outline",
          volume: 880,
          difficulty: "low",
          assignee: "Web担当 田中",
          suggests: [
            "問い合わせフォーム 項目数 目安",
            "BtoB フォーム 離脱率 改善",
            "EFO 対策 自分で",
            "資料請求 フォーム 必須項目",
          ],
          cooccurs: ["CVR", "EFO", "入力補助", "離脱防止", "条件分岐", "スマホ最適化"],
          persona:
            "自社サイトのアクセスはあるのに問い合わせが増えないBtoB企業のWeb担当。フォーム改修の根拠を知りたい。",
          targetUrl: "",
          updatedAt: todayIso(-3),
          outline:
            "## BtoB問い合わせフォームの理想的な項目数は5〜7項目\n- 住所・FAX・フリガナを必須から外すだけで離脱が減る\n## 商談化率を落とさずに項目を減らす工夫\n- 問い合わせ種別に応じた条件分岐フォームの活用\n- [ ] 改善前後の項目比較ビフォー・アフター表を作成\n## スマホ閲覧時に必ず確認すべきEFOチェックリスト\n- [ ] 電話番号のテンキー表示・エラーメッセージ位置を確認",
        },
        {
          id: "KW-006",
          keyword: "自治体 補助金 IT導入 2026 スケジュール",
          clusterId: "cls-dx",
          intent: "know",
          priority: "low",
          status: "todo",
          volume: 3200,
          difficulty: "mid",
          assignee: "編集 鈴木",
          suggests: [
            "IT導入補助金 2026 いつから",
            "中小企業 DX 補助金 一覧",
            "愛知県 名古屋市 IT補助金",
            "IT導入補助金 対象ツール 条件",
          ],
          cooccurs: ["公募要領", "交付申請", "補助率", "GビズID", "インボイス枠", "実績報告"],
          persona:
            "業務システムやクラウド導入を検討中の中小企業経営者。使える補助金と締切スケジュールを把握したい。",
          targetUrl: "",
          updatedAt: todayIso(-7),
          outline:
            "## 2026年度の主なIT・DX関連補助金スケジュール一覧\n- [ ] 公式公募要領の公開日・締切日を確認して表にまとめる\n## 申請前に必ず済ませておく事前準備\n- [ ] GビズIDプライム取得・SECURITY ACTION宣言の手順を記載\n## 補助金に頼らず低コストで始める選択肢との比較\n- [ ] 申請コストと導入スピードの観点で整理",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      clusters: [
        {
          id: "cls-general",
          name: "一般SEOテーマ",
          icon: "📁",
          description: "標準トピッククラスタ",
        },
      ],
      templates: [],
      keywords: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSampleData()
    var clusters = Array.isArray(raw.clusters) ? raw.clusters : []
    var templates = Array.isArray(raw.templates) ? raw.templates : []
    var keywords = Array.isArray(raw.keywords) ? raw.keywords : []

    return {
      version: 1,
      clusters: clusters
        .filter(function (c) {
          return c && typeof c === "object" && typeof c.name === "string" && c.name.trim()
        })
        .map(function (c, idx) {
          return {
            id: typeof c.id === "string" && c.id.trim() ? c.id.trim() : "cls-" + (idx + 1),
            name: c.name.trim(),
            icon: typeof c.icon === "string" && c.icon.trim() ? c.icon.trim() : "📁",
            description: typeof c.description === "string" ? c.description.trim() : "",
          }
        }),
      templates: templates
        .filter(function (t) {
          return t && typeof t === "object" && typeof t.name === "string" && t.name.trim()
        })
        .map(function (t, idx) {
          return {
            id: typeof t.id === "string" && t.id.trim() ? t.id.trim() : "tpl-" + (idx + 1),
            name: t.name.trim(),
            defaultClusterId:
              typeof t.defaultClusterId === "string" ? t.defaultClusterId.trim() : "",
            body: typeof t.body === "string" ? t.body : "",
          }
        }),
      keywords: keywords
        .filter(function (k) {
          return k && typeof k === "object" && typeof k.keyword === "string" && k.keyword.trim()
        })
        .map(function (k, idx) {
          return {
            id:
              typeof k.id === "string" && k.id.trim()
                ? k.id.trim()
                : "KW-" + String(idx + 1).padStart(3, "0"),
            keyword: k.keyword.trim(),
            clusterId: typeof k.clusterId === "string" ? k.clusterId.trim() : "",
            intent: INTENT_META[k.intent] ? k.intent : "know",
            priority: PRIORITY_META[k.priority] ? k.priority : "mid",
            status: STATUS_META[k.status] ? k.status : "todo",
            volume: Math.max(0, Number(k.volume) || 0),
            difficulty: DIFFICULTY_META[k.difficulty] ? k.difficulty : "mid",
            assignee: typeof k.assignee === "string" ? k.assignee.trim() : "",
            suggests: Array.isArray(k.suggests)
              ? k.suggests
                  .map(function (x) {
                    return String(x).trim()
                  })
                  .filter(Boolean)
              : splitWords(k.suggests),
            cooccurs: Array.isArray(k.cooccurs)
              ? k.cooccurs
                  .map(function (x) {
                    return String(x).trim()
                  })
                  .filter(Boolean)
              : splitWords(k.cooccurs),
            persona: typeof k.persona === "string" ? k.persona.trim() : "",
            targetUrl: typeof k.targetUrl === "string" ? k.targetUrl.trim() : "",
            updatedAt:
              typeof k.updatedAt === "string" && k.updatedAt.trim()
                ? k.updatedAt.trim()
                : todayIso(0),
            outline: typeof k.outline === "string" ? k.outline : "",
          }
        }),
    }
  }

  function loadStateFromLocal() {
    try {
      var text = window.localStorage.getItem(STORAGE_KEY)
      if (!text) return createSampleData()
      return normalizeState(JSON.parse(text))
    } catch (e) {
      return createSampleData()
    }
  }

  var state = loadStateFromLocal()

  function showToast(msg) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(function () {
      el.classList.add("hidden")
    }, 3400)
  }

  /* File System Access API (PC Folder Auto-Save) */
  function openHandleDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      var req = window.indexedDB.open(FS_DB_NAME, 1)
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

  function persistDirHandle(handle) {
    return openHandleDb()
      .then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(FS_STORE_NAME, "readwrite")
          var store = tx.objectStore(FS_STORE_NAME)
          if (handle) {
            store.put(handle, FS_KEY)
          } else {
            store.delete(FS_KEY)
          }
          tx.oncomplete = function () {
            db.close()
            resolve()
          }
          tx.onerror = function () {
            db.close()
            reject(tx.error)
          }
        })
      })
      .catch(function () {})
  }

  function loadPersistedDirHandle() {
    if (!fsState.supported) return Promise.resolve(null)
    return openHandleDb()
      .then(function (db) {
        return new Promise(function (resolve) {
          var tx = db.transaction(FS_STORE_NAME, "readonly")
          var req = tx.objectStore(FS_STORE_NAME).get(FS_KEY)
          req.onsuccess = function () {
            db.close()
            resolve(req.result || null)
          }
          req.onerror = function () {
            db.close()
            resolve(null)
          }
        })
      })
      .catch(function () {
        return null
      })
  }

  function writeStateToPcFolder() {
    if (!fsState.dirHandle) return Promise.resolve()
    var snapshot = JSON.stringify(state, null, 2)
    fsWriteChain = fsWriteChain
      .then(function () {
        if (!fsState.dirHandle) return
        return fsState.dirHandle
          .getFileHandle(DATA_FILE_NAME, { create: true })
          .then(function (fh) {
            return fh.createWritable().then(function (writable) {
              return writable.write(snapshot).then(function () {
                return writable.close()
              })
            })
          })
      })
      .then(function () {
        if (fsState.dirHandle) {
          fsState.lastSavedAt = formatTimeHMS(new Date())
          fsState.error = ""
          renderStorageBar()
        }
      })
      .catch(function () {
        fsState.error = "PCフォルダへの書き込みに失敗しました。再接続してください。"
        renderStorageBar()
      })
    return fsWriteChain
  }

  function activateDirHandle(handle, isReconnect) {
    fsState.dirHandle = handle
    fsState.savedHandle = handle
    fsState.folderName = handle.name || "選択フォルダ"
    fsState.error = ""
    return persistDirHandle(handle).then(function () {
      return handle
        .getFileHandle(DATA_FILE_NAME, { create: false })
        .then(function (fh) {
          return fh.getFile().then(function (file) {
            return file.text()
          })
        })
        .then(function (text) {
          var parsed = JSON.parse(text)
          if (
            !isReconnect &&
            window.confirm(
              "選択フォルダ内に既存の「" +
                DATA_FILE_NAME +
                "」が見つかりました。\nフォルダ内のデータを読み込みますか？（キャンセルすると現在の画面データでフォルダへ上書き保存します）",
            )
          ) {
            state = normalizeState(parsed)
            saveState(false)
            showToast("PCフォルダ「" + fsState.folderName + "」からデータを読み込みました。")
            renderAll()
            return
          }
          return writeStateToPcFolder().then(function () {
            showToast("PCフォルダ「" + fsState.folderName + "」への自動保存を開始しました。")
            renderAll()
          })
        })
        .catch(function () {
          return writeStateToPcFolder().then(function () {
            showToast("PCフォルダ「" + fsState.folderName + "」への自動保存を開始しました。")
            renderAll()
          })
        })
    })
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast(
        "このブラウザはPCフォルダ自動保存に非対応です。PC版Chrome/EdgeまたはJSON出力をご利用ください。",
      )
      return
    }
    window
      .showDirectoryPicker({ mode: "readwrite" })
      .then(function (handle) {
        return activateDirHandle(handle, false)
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダを選択できませんでした。もう一度お試しください。")
      })
  }

  function reconnectPcFolder() {
    if (!fsState.savedHandle) {
      connectPcFolder()
      return
    }
    var handle = fsState.savedHandle
    handle
      .requestPermission({ mode: "readwrite" })
      .then(function (perm) {
        if (perm !== "granted") {
          showToast("フォルダへの書き込み許可が取り消されました。")
          return
        }
        return activateDirHandle(handle, true)
      })
      .catch(function () {
        connectPcFolder()
      })
  }

  function disconnectPcFolder() {
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    persistDirHandle(null).then(function () {
      showToast("PCフォルダ自動保存を解除しました（以降はブラウザ内に保存されます）。")
      renderAll()
    })
  }

  function saveState(alsoWritePc) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      showToast("ブラウザの保存容量上限に達しました。JSONバックアップを実行してください。")
    }
    if (alsoWritePc !== false && fsState.dirHandle) {
      writeStateToPcFolder()
    }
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
        "<strong>📁 PCフォルダ自動保存中：</strong>" +
        escapeHtml(fsState.folderName) +
        " / " +
        escapeHtml(DATA_FILE_NAME) +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "") +
        (fsState.error ? " — ⚠️ " + escapeHtml(fsState.error) : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" id="btn-bar-disconnect">接続解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "<strong>⚠️ 前回のPCフォルダ「" +
        escapeHtml(fsState.folderName) +
        "」が未接続です。</strong>現在はブラウザ内（localStorage）に保存しています。"
      actionsHtml =
        '<button type="button" class="btn btn-warning btn-sm" id="btn-bar-reconnect">フォルダへ再接続</button>' +
        '<button type="button" class="btn btn-sm" id="btn-bar-connect">別フォルダを選ぶ</button>'
    } else if (fsState.supported) {
      statusHtml =
        "<strong>💾 保存先：</strong>ブラウザ内（localStorage）に自動保存中。PC版Chrome／EdgeではPCフォルダ自動保存も接続できます。"
      actionsHtml =
        '<button type="button" class="btn btn-sm" id="btn-bar-connect">📁 PCフォルダ自動保存を接続</button>'
    } else {
      statusHtml =
        "<strong>💾 保存先：</strong>ブラウザ内（localStorage）に自動保存中（このブラウザはPCフォルダ自動保存非対応のため、定期的なJSON出力をおすすめします）。"
      actionsHtml = ""
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status-text">' +
      statusHtml +
      "</div>" +
      (actionsHtml ? '<div class="storage-actions">' + actionsHtml + "</div>" : "") +
      "</div>"

    var btnConnect = document.getElementById("btn-bar-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectPcFolder)
    var btnReconnect = document.getElementById("btn-bar-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectPcFolder)
    var btnDisconnect = document.getElementById("btn-bar-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectPcFolder)
  }

  function getClusterById(id) {
    for (var i = 0; i < state.clusters.length; i++) {
      if (state.clusters[i].id === id) return state.clusters[i]
    }
    return null
  }

  function renderOutlineHtml(kwId, outlineText) {
    var lines = String(outlineText || "").split("\n")
    var out = []
    var checkIndex = 0
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim()
      if (!line) continue
      if (line.indexOf("## ") === 0) {
        out.push('<div class="outline-heading">H2：' + escapeHtml(line.slice(3)) + "</div>")
      } else if (line.indexOf("### ") === 0) {
        out.push('<div class="outline-sub">H3：' + escapeHtml(line.slice(4)) + "</div>")
      } else if (line.indexOf("- [x] ") === 0 || line.indexOf("- [X] ") === 0) {
        var doneIdx = checkIndex++
        out.push(
          '<label class="outline-check is-done">' +
            '<input type="checkbox" checked data-kw-check="' +
            escapeHtml(kwId) +
            '" data-line-index="' +
            i +
            '" data-check-idx="' +
            doneIdx +
            '" />' +
            "<span>" +
            escapeHtml(line.slice(6)) +
            "</span></label>",
        )
      } else if (line.indexOf("- [ ] ") === 0) {
        var todoIdx = checkIndex++
        out.push(
          '<label class="outline-check">' +
            '<input type="checkbox" data-kw-check="' +
            escapeHtml(kwId) +
            '" data-line-index="' +
            i +
            '" data-check-idx="' +
            todoIdx +
            '" />' +
            "<span>" +
            escapeHtml(line.slice(6)) +
            "</span></label>",
        )
      } else if (line.indexOf("- ") === 0) {
        out.push('<div class="outline-sub">' + escapeHtml(line.slice(2)) + "</div>")
      } else {
        out.push('<div class="outline-sub">' + escapeHtml(line) + "</div>")
      }
    }
    if (!out.length) {
      return '<div class="outline-sub">記事構成メモはまだ登録されていません。</div>'
    }
    return out.join("")
  }

  function toggleOutlineCheckbox(kwId, lineIndex) {
    for (var i = 0; i < state.keywords.length; i++) {
      var item = state.keywords[i]
      if (item.id !== kwId) continue
      var lines = String(item.outline || "").split("\n")
      if (lineIndex < 0 || lineIndex >= lines.length) return
      var trimmed = lines[lineIndex].trim()
      if (trimmed.indexOf("- [ ] ") === 0) {
        lines[lineIndex] = "- [x] " + trimmed.slice(6)
      } else if (trimmed.indexOf("- [x] ") === 0 || trimmed.indexOf("- [X] ") === 0) {
        lines[lineIndex] = "- [ ] " + trimmed.slice(6)
      }
      item.outline = lines.join("\n")
      item.updatedAt = todayIso(0)
      saveState()
      renderListTab()
      return
    }
  }

  function buildCopyBriefText(item) {
    var cluster = getClusterById(item.clusterId)
    var intentInfo = INTENT_META[item.intent] || INTENT_META.know
    var lines = [
      "【対象キーワード】" + item.keyword,
      "【クラスタ】" + (cluster ? cluster.name : "未分類"),
      "【検索意図】" +
        intentInfo.label +
        " / 月間検索ボリューム目安：" +
        item.volume.toLocaleString("ja-JP"),
      "【想定ペルソナ・悩み】" + (item.persona || "未設定"),
      "【サジェスト・関連候補】" + (item.suggests.length ? item.suggests.join(" / ") : "なし"),
      "【共起語・含める語句】" + (item.cooccurs.length ? item.cooccurs.join(" / ") : "なし"),
      "",
      "【記事構成メモ】",
      item.outline || "（未記入）",
    ]
    return lines.join("\n")
  }

  function copyBriefToClipboard(item) {
    var text = buildCopyBriefText(item)
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast("「" + item.keyword + "」の構成メモをクリップボードへコピーしました。")
        })
        .catch(function () {
          fallbackCopyText(text, item.keyword)
        })
    } else {
      fallbackCopyText(text, item.keyword)
    }
  }

  function fallbackCopyText(text, label) {
    var ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.left = "-9999px"
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand("copy")
      showToast("「" + label + "」の構成メモをコピーしました。")
    } catch (e) {
      showToast("コピーに失敗しました。編集画面から手動でコピーしてください。")
    }
    document.body.removeChild(ta)
  }

  function getFilteredKeywords() {
    var q = filters.query.trim().toLowerCase()
    var list = state.keywords.filter(function (k) {
      if (filters.intent !== "all" && k.intent !== filters.intent) return false
      if (filters.status !== "all" && k.status !== filters.status) return false
      if (filters.clusterId !== "all" && k.clusterId !== filters.clusterId) return false
      if (q) {
        var hay = [
          k.id,
          k.keyword,
          k.assignee,
          k.persona,
          k.outline,
          k.suggests.join(" "),
          k.cooccurs.join(" "),
        ]
          .join(" ")
          .toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })

    list.sort(function (a, b) {
      if (filters.sortBy === "volume_desc") {
        return b.volume - a.volume
      }
      if (filters.sortBy === "priority_desc") {
        var pa = (PRIORITY_META[a.priority] || PRIORITY_META.mid).weight
        var pb = (PRIORITY_META[b.priority] || PRIORITY_META.mid).weight
        if (pb !== pa) return pb - pa
        return b.volume - a.volume
      }
      if (filters.sortBy === "keyword_asc") {
        return a.keyword.localeCompare(b.keyword, "ja")
      }
      return String(b.updatedAt).localeCompare(String(a.updatedAt))
    })
    return list
  }

  function renderListTab() {
    var panel = document.getElementById("panel-list")
    if (!panel) return

    var totalKw = state.keywords.length
    var totalVol = state.keywords.reduce(function (sum, k) {
      return sum + (Number(k.volume) || 0)
    }, 0)
    var readyCount = state.keywords.filter(function (k) {
      return k.status === "published" || k.status === "writing" || k.status === "outline"
    }).length
    var highPriorityCount = state.keywords.filter(function (k) {
      return k.priority === "high"
    }).length

    var clusterOptions = ['<option value="all">すべてのクラスタ</option>']
      .concat(
        state.clusters.map(function (c) {
          return (
            '<option value="' +
            escapeHtml(c.id) +
            '"' +
            (filters.clusterId === c.id ? " selected" : "") +
            ">" +
            escapeHtml(c.icon + " " + c.name) +
            "</option>"
          )
        }),
      )
      .join("")

    var filtered = getFilteredKeywords()

    var cardsHtml = ""
    if (!filtered.length) {
      cardsHtml =
        '<div class="empty-state">' +
        "<p>条件に一致するキーワードがありません。</p>" +
        '<div class="btn-row" style="justify-content:center;">' +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-empty-new">＋ 新規キーワードを登録</button>' +
        (state.keywords.length
          ? '<button type="button" class="btn btn-sm" id="btn-empty-clear">検索条件をリセット</button>'
          : "") +
        "</div></div>"
    } else {
      cardsHtml =
        '<div class="kw-list">' +
        filtered
          .map(function (k) {
            var intentInfo = INTENT_META[k.intent] || INTENT_META.know
            var statusInfo = STATUS_META[k.status] || STATUS_META.todo
            var prioInfo = PRIORITY_META[k.priority] || PRIORITY_META.mid
            var cluster = getClusterById(k.clusterId)
            var statusSelectOptions = Object.keys(STATUS_META)
              .map(function (stKey) {
                return (
                  '<option value="' +
                  stKey +
                  '"' +
                  (k.status === stKey ? " selected" : "") +
                  ">" +
                  escapeHtml(STATUS_META[stKey].label) +
                  "</option>"
                )
              })
              .join("")

            var suggestChips = k.suggests.length
              ? k.suggests
                  .map(function (w) {
                    return '<span class="chip">' + escapeHtml(w) + "</span>"
                  })
                  .join("")
              : '<span class="field-help">未登録</span>'

            var cooccurChips = k.cooccurs.length
              ? k.cooccurs
                  .map(function (w) {
                    return '<span class="chip is-cooccur">' + escapeHtml(w) + "</span>"
                  })
                  .join("")
              : '<span class="field-help">未登録</span>'

            var linkHtml = isSafeHttpUrl(k.targetUrl)
              ? '<a class="kw-link" href="' +
                escapeHtml(k.targetUrl) +
                '" target="_blank" rel="noopener noreferrer">🔗 公開ページ：' +
                escapeHtml(k.targetUrl) +
                "</a>"
              : '<span class="field-help">公開URL：未設定</span>'

            return (
              '<article class="kw-card ' +
              statusInfo.cardClass +
              '">' +
              '<div class="kw-card-top">' +
              '<div class="kw-card-title-wrap">' +
              '<div class="kw-badges">' +
              '<span class="badge ' +
              intentInfo.badgeClass +
              '">' +
              escapeHtml(intentInfo.label) +
              "</span>" +
              '<span class="badge ' +
              prioInfo.badgeClass +
              '">' +
              escapeHtml(prioInfo.label) +
              "</span>" +
              '<span class="badge ' +
              statusInfo.badgeClass +
              '">' +
              escapeHtml(statusInfo.label) +
              "</span>" +
              (cluster
                ? '<span class="badge badge-cluster">' +
                  escapeHtml(cluster.icon + " " + cluster.name) +
                  "</span>"
                : "") +
              "</div>" +
              '<h3 class="kw-title">' +
              escapeHtml(k.keyword) +
              "</h3>" +
              (k.persona
                ? '<p class="kw-persona">🎯 想定読者・悩み：' + escapeHtml(k.persona) + "</p>"
                : "") +
              "</div>" +
              '<div class="kw-quick-controls">' +
              '<select class="quick-status-select" aria-label="ステータス変更" data-quick-status="' +
              escapeHtml(k.id) +
              '">' +
              statusSelectOptions +
              "</select>" +
              "</div>" +
              "</div>" +
              '<div class="kw-meta-grid">' +
              '<div class="kw-meta-item"><div class="kw-meta-label">月間検索ボリューム目安</div><div class="kw-meta-val">' +
              k.volume.toLocaleString("ja-JP") +
              "</div></div>" +
              '<div class="kw-meta-item"><div class="kw-meta-label">競合難易度</div><div class="kw-meta-val">' +
              escapeHtml(DIFFICULTY_META[k.difficulty] || "中") +
              "</div></div>" +
              '<div class="kw-meta-item"><div class="kw-meta-label">担当者</div><div class="kw-meta-val">' +
              escapeHtml(k.assignee || "未設定") +
              "</div></div>" +
              '<div class="kw-meta-item"><div class="kw-meta-label">更新日</div><div class="kw-meta-val">' +
              escapeHtml(k.updatedAt) +
              "</div></div>" +
              "</div>" +
              '<div class="kw-section">' +
              '<div class="kw-section-label">💡 サジェスト・関連キーワード候補（' +
              k.suggests.length +
              "語）</div>" +
              '<div class="chip-list">' +
              suggestChips +
              "</div>" +
              "</div>" +
              '<div class="kw-section">' +
              '<div class="kw-section-label">🧩 共起語・本文に含める語句（' +
              k.cooccurs.length +
              "語）</div>" +
              '<div class="chip-list">' +
              cooccurChips +
              "</div>" +
              "</div>" +
              '<div class="kw-section">' +
              '<div class="kw-section-label">📝 記事構成メモ（H2/H3・チェックリストはそのまま切替可能）</div>' +
              '<div class="outline-box">' +
              renderOutlineHtml(k.id, k.outline) +
              "</div>" +
              "</div>" +
              '<div class="kw-card-footer">' +
              "<div>" +
              linkHtml +
              "</div>" +
              '<div class="btn-row">' +
              '<button type="button" class="btn btn-secondary btn-sm" data-copy-kw="' +
              escapeHtml(k.id) +
              '">📋 構成メモをコピー</button>' +
              '<button type="button" class="btn btn-sm" data-edit-kw="' +
              escapeHtml(k.id) +
              '">✏️ 編集</button>' +
              '<button type="button" class="btn btn-sm" data-dup-kw="' +
              escapeHtml(k.id) +
              '">📄 複製</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-kw="' +
              escapeHtml(k.id) +
              '">🗑️ 削除</button>' +
              "</div>" +
              "</div>" +
              "</article>"
            )
          })
          .join("") +
        "</div>"
    }

    panel.innerHTML =
      '<div class="kpi-grid" aria-label="キーワード集計サマリー">' +
      '<div class="kpi-card"><div class="kpi-label">管理キーワード数</div><div class="kpi-value is-primary">' +
      totalKw +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">合計月間検索ボリューム</div><div class="kpi-value is-accent">' +
      totalVol.toLocaleString("ja-JP") +
      "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">構成着手・公開済</div><div class="kpi-value">' +
      readyCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">優先度「高」キーワード</div><div class="kpi-value is-warning">' +
      highPriorityCount +
      "件</div></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-query">フリーワード検索</label>' +
      '<input type="text" id="filter-query" placeholder="キーワード・サジェスト・共起語・構成メモ..." value="' +
      escapeHtml(filters.query) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-intent">検索意図</label>' +
      '<select id="filter-intent">' +
      '<option value="all"' +
      (filters.intent === "all" ? " selected" : "") +
      ">すべて</option>" +
      Object.keys(INTENT_META)
        .map(function (key) {
          return (
            '<option value="' +
            key +
            '"' +
            (filters.intent === key ? " selected" : "") +
            ">" +
            escapeHtml(INTENT_META[key].label) +
            "</option>"
          )
        })
        .join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-status">記事ステータス</label>' +
      '<select id="filter-status">' +
      '<option value="all"' +
      (filters.status === "all" ? " selected" : "") +
      ">すべて</option>" +
      Object.keys(STATUS_META)
        .map(function (key) {
          return (
            '<option value="' +
            key +
            '"' +
            (filters.status === key ? " selected" : "") +
            ">" +
            escapeHtml(STATUS_META[key].label) +
            "</option>"
          )
        })
        .join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-cluster">トピッククラスタ</label>' +
      '<select id="filter-cluster">' +
      clusterOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-sort">並び順</label>' +
      '<select id="filter-sort">' +
      '<option value="updated_desc"' +
      (filters.sortBy === "updated_desc" ? " selected" : "") +
      ">更新日（新しい順）</option>" +
      '<option value="volume_desc"' +
      (filters.sortBy === "volume_desc" ? " selected" : "") +
      ">検索ボリューム（多い順）</option>" +
      '<option value="priority_desc"' +
      (filters.sortBy === "priority_desc" ? " selected" : "") +
      ">優先度（高い順）</option>" +
      '<option value="keyword_asc"' +
      (filters.sortBy === "keyword_asc" ? " selected" : "") +
      ">キーワード名（昇順）</option>" +
      "</select>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="list-toolbar">' +
      "<span>表示件数：<strong>" +
      filtered.length +
      "件</strong>（全 " +
      totalKw +
      "件中）</span>" +
      '<button type="button" class="btn btn-sm" id="btn-reset-filters">絞り込み解除</button>' +
      "</div>" +
      cardsHtml

    var fq = document.getElementById("filter-query")
    if (fq) {
      fq.addEventListener("input", function (e) {
        filters.query = e.target.value
        renderListTab()
      })
    }
    var fi = document.getElementById("filter-intent")
    if (fi) {
      fi.addEventListener("change", function (e) {
        filters.intent = e.target.value
        renderListTab()
      })
    }
    var fs = document.getElementById("filter-status")
    if (fs) {
      fs.addEventListener("change", function (e) {
        filters.status = e.target.value
        renderListTab()
      })
    }
    var fc = document.getElementById("filter-cluster")
    if (fc) {
      fc.addEventListener("change", function (e) {
        filters.clusterId = e.target.value
        renderListTab()
      })
    }
    var fsort = document.getElementById("filter-sort")
    if (fsort) {
      fsort.addEventListener("change", function (e) {
        filters.sortBy = e.target.value
        renderListTab()
      })
    }

    var btnResetFilters = document.getElementById("btn-reset-filters")
    if (btnResetFilters) {
      btnResetFilters.addEventListener("click", function () {
        filters.query = ""
        filters.intent = "all"
        filters.status = "all"
        filters.clusterId = "all"
        filters.sortBy = "updated_desc"
        renderListTab()
      })
    }

    var btnEmptyNew = document.getElementById("btn-empty-new")
    if (btnEmptyNew) {
      btnEmptyNew.addEventListener("click", function () {
        editingKeywordId = null
        switchTab("form")
      })
    }
    var btnEmptyClear = document.getElementById("btn-empty-clear")
    if (btnEmptyClear) {
      btnEmptyClear.addEventListener("click", function () {
        filters.query = ""
        filters.intent = "all"
        filters.status = "all"
        filters.clusterId = "all"
        renderListTab()
      })
    }

    panel.querySelectorAll("[data-quick-status]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var kwId = sel.getAttribute("data-quick-status")
        var nextSt = sel.value
        for (var i = 0; i < state.keywords.length; i++) {
          if (state.keywords[i].id === kwId) {
            state.keywords[i].status = nextSt
            state.keywords[i].updatedAt = todayIso(0)
            saveState()
            showToast(
              "「" +
                state.keywords[i].keyword +
                "」を「" +
                STATUS_META[nextSt].label +
                "」に変更しました。",
            )
            renderListTab()
            break
          }
        }
      })
    })

    panel.querySelectorAll("[data-kw-check]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        toggleOutlineCheckbox(
          cb.getAttribute("data-kw-check"),
          Number(cb.getAttribute("data-line-index")),
        )
      })
    })

    panel.querySelectorAll("[data-copy-kw]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kwId = btn.getAttribute("data-copy-kw")
        for (var i = 0; i < state.keywords.length; i++) {
          if (state.keywords[i].id === kwId) {
            copyBriefToClipboard(state.keywords[i])
            break
          }
        }
      })
    })

    panel.querySelectorAll("[data-edit-kw]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingKeywordId = btn.getAttribute("data-edit-kw")
        switchTab("form")
      })
    })

    panel.querySelectorAll("[data-dup-kw]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kwId = btn.getAttribute("data-dup-kw")
        for (var i = 0; i < state.keywords.length; i++) {
          if (state.keywords[i].id === kwId) {
            var src = state.keywords[i]
            var copy = {
              id: makeId("KW"),
              keyword: src.keyword + "（コピー）",
              clusterId: src.clusterId,
              intent: src.intent,
              priority: src.priority,
              status: "todo",
              volume: src.volume,
              difficulty: src.difficulty,
              assignee: src.assignee,
              suggests: src.suggests.slice(),
              cooccurs: src.cooccurs.slice(),
              persona: src.persona,
              targetUrl: "",
              updatedAt: todayIso(0),
              outline: src.outline,
            }
            state.keywords.unshift(copy)
            saveState()
            showToast("キーワードを複製しました。")
            renderListTab()
            break
          }
        }
      })
    })

    panel.querySelectorAll("[data-del-kw]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kwId = btn.getAttribute("data-del-kw")
        var target = null
        for (var i = 0; i < state.keywords.length; i++) {
          if (state.keywords[i].id === kwId) {
            target = state.keywords[i]
            break
          }
        }
        if (!target) return
        if (!window.confirm("キーワード「" + target.keyword + "」を削除してもよろしいですか？")) {
          return
        }
        state.keywords = state.keywords.filter(function (k) {
          return k.id !== kwId
        })
        if (editingKeywordId === kwId) editingKeywordId = null
        saveState()
        showToast("「" + target.keyword + "」を削除しました。")
        renderListTab()
      })
    })
  }

  function renderFormTab() {
    var panel = document.getElementById("panel-form")
    if (!panel) return

    var target = null
    if (editingKeywordId) {
      for (var i = 0; i < state.keywords.length; i++) {
        if (state.keywords[i].id === editingKeywordId) {
          target = state.keywords[i]
          break
        }
      }
    }
    var isEdit = Boolean(target)
    var val = target || {
      keyword: "",
      clusterId: state.clusters[0] ? state.clusters[0].id : "",
      intent: "know",
      priority: "mid",
      status: "outline",
      volume: 1000,
      difficulty: "mid",
      assignee: "",
      suggests: [],
      cooccurs: [],
      persona: "",
      targetUrl: "",
      outline: "",
    }

    var clusterOptions = ['<option value="">（未分類）</option>']
      .concat(
        state.clusters.map(function (c) {
          return (
            '<option value="' +
            escapeHtml(c.id) +
            '"' +
            (val.clusterId === c.id ? " selected" : "") +
            ">" +
            escapeHtml(c.icon + " " + c.name) +
            "</option>"
          )
        }),
      )
      .join("")

    var templateOptions = ['<option value="">テンプレートを選択して構成メモへ差し込む...</option>']
      .concat(
        state.templates.map(function (t) {
          return '<option value="' + escapeHtml(t.id) + '">' + escapeHtml(t.name) + "</option>"
        }),
      )
      .join("")

    panel.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (isEdit ? "✏️ キーワード・構成メモを編集" : "➕ 新規キーワード・構成メモを登録") +
      "</h2>" +
      '<p class="card-subtitle">検索意図・サジェスト候補・共起語・H2/H3見出し構成をまとめて整理できます。</p>' +
      "</div>" +
      (isEdit
        ? '<button type="button" class="btn btn-sm" id="btn-cancel-edit">新規登録へ切替</button>'
        : "") +
      "</div>" +
      (state.templates.length
        ? '<div class="template-bar">' +
          '<select id="select-apply-template" aria-label="構成テンプレート選択">' +
          templateOptions +
          "</select>" +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-apply-template">構成メモへ差し込む</button>' +
          "</div>"
        : "") +
      '<form id="kw-form">' +
      '<div class="form-grid">' +
      '<div class="field-group span-2">' +
      '<label class="field-label" for="f-keyword">対象キーワード<span class="req">*</span></label>' +
      '<input type="text" id="f-keyword" required placeholder="例：クラウド勤怠管理 中小企業 比較" value="' +
      escapeHtml(val.keyword) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-cluster">トピッククラスタ</label>' +
      '<select id="f-cluster">' +
      clusterOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-intent">検索意図</label>' +
      '<select id="f-intent">' +
      Object.keys(INTENT_META)
        .map(function (k) {
          return (
            '<option value="' +
            k +
            '"' +
            (val.intent === k ? " selected" : "") +
            ">" +
            escapeHtml(INTENT_META[k].label) +
            "</option>"
          )
        })
        .join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-priority">優先度</label>' +
      '<select id="f-priority">' +
      Object.keys(PRIORITY_META)
        .map(function (k) {
          return (
            '<option value="' +
            k +
            '"' +
            (val.priority === k ? " selected" : "") +
            ">" +
            escapeHtml(PRIORITY_META[k].label) +
            "</option>"
          )
        })
        .join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-status">記事ステータス</label>' +
      '<select id="f-status">' +
      Object.keys(STATUS_META)
        .map(function (k) {
          return (
            '<option value="' +
            k +
            '"' +
            (val.status === k ? " selected" : "") +
            ">" +
            escapeHtml(STATUS_META[k].label) +
            "</option>"
          )
        })
        .join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-volume">月間検索ボリューム目安</label>' +
      '<input type="number" id="f-volume" min="0" step="10" value="' +
      escapeHtml(val.volume) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-difficulty">競合難易度</label>' +
      '<select id="f-difficulty">' +
      Object.keys(DIFFICULTY_META)
        .map(function (k) {
          return (
            '<option value="' +
            k +
            '"' +
            (val.difficulty === k ? " selected" : "") +
            ">" +
            escapeHtml(DIFFICULTY_META[k]) +
            "</option>"
          )
        })
        .join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-assignee">担当者</label>' +
      '<input type="text" id="f-assignee" placeholder="例：マーケ部 佐藤" value="' +
      escapeHtml(val.assignee) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-url">公開記事URL（任意）</label>' +
      '<input type="url" id="f-url" placeholder="https://example.com/blog/..." value="' +
      escapeHtml(val.targetUrl) +
      '" />' +
      "</div>" +
      '<div class="field-group span-2">' +
      '<label class="field-label" for="f-persona">想定ペルソナ・検索者の悩み</label>' +
      '<input type="text" id="f-persona" placeholder="例：従業員30名規模の総務担当。紙のタイムカード集計をなくしたい。" value="' +
      escapeHtml(val.persona) +
      '" />' +
      "</div>" +
      '<div class="field-group span-2">' +
      '<label class="field-label" for="f-suggests">サジェスト・関連キーワード候補（カンマ・読点・改行区切り）</label>' +
      '<textarea id="f-suggests" rows="3" placeholder="例：クラウド勤怠管理 安い, 勤怠管理 30人 おすすめ">' +
      escapeHtml(val.suggests.join("\n")) +
      "</textarea>" +
      "</div>" +
      '<div class="field-group span-2">' +
      '<label class="field-label" for="f-cooccurs">共起語・本文に含める語句（カンマ・読点・改行区切り）</label>' +
      '<input type="text" id="f-cooccurs" placeholder="例：打刻, 給与連携, 月額料金, 無料トライアル" value="' +
      escapeHtml(val.cooccurs.join(", ")) +
      '" />' +
      "</div>" +
      '<div class="field-group span-2">' +
      '<label class="field-label" for="f-outline">記事構成メモ（## H2見出し / ### H3見出し / - [ ] チェックリスト対応）</label>' +
      '<textarea id="f-outline" rows="8" placeholder="## 結論：〜&#10;- 要点1&#10;## 比較表&#10;- [ ] 最新価格を確認">' +
      escapeHtml(val.outline) +
      "</textarea>" +
      "</div>" +
      "</div>" +
      '<div class="btn-row" style="margin-top:16px;">' +
      '<button type="submit" class="btn btn-primary">' +
      (isEdit ? "💾 変更を保存する" : "➕ キーワードを登録する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-back-list">一覧に戻る</button>' +
      "</div>" +
      "</form>" +
      "</div>"

    var btnCancel = document.getElementById("btn-cancel-edit")
    if (btnCancel) {
      btnCancel.addEventListener("click", function () {
        editingKeywordId = null
        renderFormTab()
      })
    }

    var btnApplyTpl = document.getElementById("btn-apply-template")
    if (btnApplyTpl) {
      btnApplyTpl.addEventListener("click", function () {
        var sel = document.getElementById("select-apply-template")
        var tplId = sel ? sel.value : ""
        if (!tplId) {
          showToast("差し込む構成テンプレートを選択してください。")
          return
        }
        var tpl = null
        for (var j = 0; j < state.templates.length; j++) {
          if (state.templates[j].id === tplId) {
            tpl = state.templates[j]
            break
          }
        }
        if (!tpl) return
        var outlineEl = document.getElementById("f-outline")
        if (outlineEl) {
          if (
            outlineEl.value.trim() &&
            !window.confirm("現在の記事構成メモを上書きしてテンプレートを差し込みますか？")
          ) {
            return
          }
          outlineEl.value = tpl.body
        }
        var clusterEl = document.getElementById("f-cluster")
        if (clusterEl && tpl.defaultClusterId && !clusterEl.value) {
          clusterEl.value = tpl.defaultClusterId
        }
        showToast("テンプレート「" + tpl.name + "」を差し込みました。")
      })
    }

    var btnBack = document.getElementById("btn-back-list")
    if (btnBack) {
      btnBack.addEventListener("click", function () {
        editingKeywordId = null
        switchTab("list")
      })
    }

    var form = document.getElementById("kw-form")
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault()
        var kwText = document.getElementById("f-keyword").value.trim()
        if (!kwText) {
          showToast("対象キーワードを入力してください。")
          return
        }
        var urlVal = document.getElementById("f-url").value.trim()
        if (urlVal && !isSafeHttpUrl(urlVal)) {
          showToast("公開記事URLは https:// または http:// から始まる形式で入力してください。")
          return
        }

        var payload = {
          id: isEdit ? target.id : makeId("KW"),
          keyword: kwText,
          clusterId: document.getElementById("f-cluster").value,
          intent: document.getElementById("f-intent").value,
          priority: document.getElementById("f-priority").value,
          status: document.getElementById("f-status").value,
          volume: Math.max(0, Number(document.getElementById("f-volume").value) || 0),
          difficulty: document.getElementById("f-difficulty").value,
          assignee: document.getElementById("f-assignee").value.trim(),
          suggests: splitWords(document.getElementById("f-suggests").value),
          cooccurs: splitWords(document.getElementById("f-cooccurs").value),
          persona: document.getElementById("f-persona").value.trim(),
          targetUrl: urlVal,
          updatedAt: todayIso(0),
          outline: document.getElementById("f-outline").value,
        }

        if (isEdit) {
          for (var k = 0; k < state.keywords.length; k++) {
            if (state.keywords[k].id === target.id) {
              state.keywords[k] = payload
              break
            }
          }
          showToast("「" + payload.keyword + "」を更新しました。")
        } else {
          state.keywords.unshift(payload)
          showToast("「" + payload.keyword + "」を登録しました。")
        }

        editingKeywordId = null
        saveState()
        switchTab("list")
      })
    }
  }

  function renderMasterTab() {
    var panel = document.getElementById("panel-master")
    if (!panel) return

    var editCls = null
    if (editingClusterId) {
      for (var i = 0; i < state.clusters.length; i++) {
        if (state.clusters[i].id === editingClusterId) {
          editCls = state.clusters[i]
          break
        }
      }
    }

    var editTpl = null
    if (editingTemplateId) {
      for (var j = 0; j < state.templates.length; j++) {
        if (state.templates[j].id === editingTemplateId) {
          editTpl = state.templates[j]
          break
        }
      }
    }

    var clusterListHtml = state.clusters.length
      ? state.clusters
          .map(function (c) {
            var count = state.keywords.filter(function (k) {
              return k.clusterId === c.id
            }).length
            return (
              '<div class="master-item">' +
              '<div class="master-info">' +
              '<div class="master-name">' +
              escapeHtml(c.icon + " " + c.name) +
              "（" +
              count +
              "件）</div>" +
              (c.description
                ? '<div class="master-desc">' + escapeHtml(c.description) + "</div>"
                : "") +
              "</div>" +
              '<div class="btn-row">' +
              '<button type="button" class="btn btn-sm" data-edit-cls="' +
              escapeHtml(c.id) +
              '">編集</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-cls="' +
              escapeHtml(c.id) +
              '">削除</button>' +
              "</div>" +
              "</div>"
            )
          })
          .join("")
      : '<p class="field-help">クラスタはまだ登録されていません。</p>'

    var tplListHtml = state.templates.length
      ? state.templates
          .map(function (t) {
            var cls = getClusterById(t.defaultClusterId)
            return (
              '<div class="master-item">' +
              '<div class="master-info">' +
              '<div class="master-name">📝 ' +
              escapeHtml(t.name) +
              "</div>" +
              '<div class="master-desc">既定クラスタ：' +
              escapeHtml(cls ? cls.name : "指定なし") +
              " ／ " +
              t.body.split("\n").length +
              "行</div>" +
              "</div>" +
              '<div class="btn-row">' +
              '<button type="button" class="btn btn-sm" data-edit-tpl="' +
              escapeHtml(t.id) +
              '">編集</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-tpl="' +
              escapeHtml(t.id) +
              '">削除</button>' +
              "</div>" +
              "</div>"
            )
          })
          .join("")
      : '<p class="field-help">構成テンプレートはまだ登録されていません。</p>'

    var tplClusterOptions = ['<option value="">（指定なし）</option>']
      .concat(
        state.clusters.map(function (c) {
          return (
            '<option value="' +
            escapeHtml(c.id) +
            '"' +
            (editTpl && editTpl.defaultClusterId === c.id ? " selected" : "") +
            ">" +
            escapeHtml(c.icon + " " + c.name) +
            "</option>"
          )
        }),
      )
      .join("")

    panel.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">🗂️ トピッククラスタ管理</h2><p class="card-subtitle">キーワードを束ねるテーマ・カテゴリを自由に編集できます。</p></div></div>' +
      '<div class="master-list">' +
      clusterListHtml +
      "</div>" +
      '<form id="cluster-form" class="master-form">' +
      '<div class="field-group">' +
      '<label class="field-label" for="m-cls-name">' +
      (editCls ? "クラスタ名を編集" : "新しいクラスタ名") +
      '<span class="req">*</span></label>' +
      '<input type="text" id="m-cls-name" required placeholder="例：導入事例・インタビュー" value="' +
      escapeHtml(editCls ? editCls.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-cls-icon">アイコン（絵文字1文字）</label>' +
      '<input type="text" id="m-cls-icon" maxlength="4" placeholder="📁" value="' +
      escapeHtml(editCls ? editCls.icon : "📁") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-cls-desc">説明メモ</label>' +
      '<input type="text" id="m-cls-desc" placeholder="このクラスタで狙う読者層や目的" value="' +
      escapeHtml(editCls ? editCls.description : "") +
      '" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editCls ? "更新する" : "＋ クラスタを追加") +
      "</button>" +
      (editCls
        ? '<button type="button" class="btn btn-sm" id="btn-cls-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">📝 記事構成テンプレート管理</h2><p class="card-subtitle">登録画面でワンクリック差し込みできるH2/H3の型を登録できます。</p></div></div>' +
      '<div class="master-list">' +
      tplListHtml +
      "</div>" +
      '<form id="template-form" class="master-form">' +
      '<div class="field-group">' +
      '<label class="field-label" for="m-tpl-name">' +
      (editTpl ? "テンプレート名を編集" : "新しいテンプレート名") +
      '<span class="req">*</span></label>' +
      '<input type="text" id="m-tpl-name" required placeholder="例：料金比較記事の標準構成" value="' +
      escapeHtml(editTpl ? editTpl.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-tpl-cluster">既定のクラスタ</label>' +
      '<select id="m-tpl-cluster">' +
      tplClusterOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-tpl-body">構成テンプレート本文<span class="req">*</span></label>' +
      '<textarea id="m-tpl-body" rows="6" required placeholder="## 見出し1&#10;- [ ] 確認項目">' +
      escapeHtml(editTpl ? editTpl.body : "") +
      "</textarea>" +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editTpl ? "更新する" : "＋ テンプレートを追加") +
      "</button>" +
      (editTpl
        ? '<button type="button" class="btn btn-sm" id="btn-tpl-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"

    panel.querySelectorAll("[data-edit-cls]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingClusterId = btn.getAttribute("data-edit-cls")
        renderMasterTab()
      })
    })
    panel.querySelectorAll("[data-del-cls]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cid = btn.getAttribute("data-del-cls")
        var cls = getClusterById(cid)
        if (!cls) return
        if (
          !window.confirm(
            "クラスタ「" +
              cls.name +
              "」を削除してもよろしいですか？（紐づくキーワードは未分類になります）",
          )
        ) {
          return
        }
        state.clusters = state.clusters.filter(function (c) {
          return c.id !== cid
        })
        state.keywords.forEach(function (k) {
          if (k.clusterId === cid) k.clusterId = ""
        })
        if (editingClusterId === cid) editingClusterId = null
        saveState()
        showToast("クラスタ「" + cls.name + "」を削除しました。")
        renderMasterTab()
      })
    })

    var btnClsCancel = document.getElementById("btn-cls-cancel")
    if (btnClsCancel) {
      btnClsCancel.addEventListener("click", function () {
        editingClusterId = null
        renderMasterTab()
      })
    }

    var clsForm = document.getElementById("cluster-form")
    if (clsForm) {
      clsForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("m-cls-name").value.trim()
        if (!name) return
        var icon = document.getElementById("m-cls-icon").value.trim() || "📁"
        var desc = document.getElementById("m-cls-desc").value.trim()
        if (editCls) {
          editCls.name = name
          editCls.icon = icon
          editCls.description = desc
          showToast("クラスタ「" + name + "」を更新しました。")
        } else {
          state.clusters.push({ id: makeId("cls"), name: name, icon: icon, description: desc })
          showToast("クラスタ「" + name + "」を追加しました。")
        }
        editingClusterId = null
        saveState()
        renderMasterTab()
      })
    }

    panel.querySelectorAll("[data-edit-tpl]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingTemplateId = btn.getAttribute("data-edit-tpl")
        renderMasterTab()
      })
    })
    panel.querySelectorAll("[data-del-tpl]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tid = btn.getAttribute("data-del-tpl")
        var targetTpl = null
        for (var m = 0; m < state.templates.length; m++) {
          if (state.templates[m].id === tid) {
            targetTpl = state.templates[m]
            break
          }
        }
        if (!targetTpl) return
        if (!window.confirm("テンプレート「" + targetTpl.name + "」を削除してもよろしいですか？")) {
          return
        }
        state.templates = state.templates.filter(function (t) {
          return t.id !== tid
        })
        if (editingTemplateId === tid) editingTemplateId = null
        saveState()
        showToast("テンプレート「" + targetTpl.name + "」を削除しました。")
        renderMasterTab()
      })
    })

    var btnTplCancel = document.getElementById("btn-tpl-cancel")
    if (btnTplCancel) {
      btnTplCancel.addEventListener("click", function () {
        editingTemplateId = null
        renderMasterTab()
      })
    }

    var tplForm = document.getElementById("template-form")
    if (tplForm) {
      tplForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("m-tpl-name").value.trim()
        var body = document.getElementById("m-tpl-body").value
        if (!name || !body.trim()) return
        var defaultClusterId = document.getElementById("m-tpl-cluster").value
        if (editTpl) {
          editTpl.name = name
          editTpl.defaultClusterId = defaultClusterId
          editTpl.body = body
          showToast("テンプレート「" + name + "」を更新しました。")
        } else {
          state.templates.push({
            id: makeId("tpl"),
            name: name,
            defaultClusterId: defaultClusterId,
            body: body,
          })
          showToast("テンプレート「" + name + "」を追加しました。")
        }
        editingTemplateId = null
        saveState()
        renderMasterTab()
      })
    }
  }

  function downloadTextFile(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType })
    var url = URL.createObjectURL(blob)
    var a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.setTimeout(function () {
      URL.revokeObjectURL(url)
    }, 1000)
  }

  function exportJson() {
    var filename = "rakko-keyword-daitai-" + todayIso(0) + ".json"
    downloadTextFile(filename, JSON.stringify(state, null, 2), "application/json;charset=utf-8")
    showToast("全データ（JSON）を出力しました。")
  }

  function csvCell(val) {
    var s = String(val == null ? "" : val).replace(/"/g, '""')
    return '"' + s + '"'
  }

  function exportCsv() {
    var headers = [
      "ID",
      "対象キーワード",
      "トピッククラスタ",
      "検索意図",
      "優先度",
      "記事ステータス",
      "月間検索ボリューム目安",
      "競合難易度",
      "担当者",
      "サジェスト候補",
      "共起語",
      "想定ペルソナ・悩み",
      "公開記事URL",
      "更新日",
      "記事構成メモ",
    ]
    var lines = [headers.map(csvCell).join(",")]
    state.keywords.forEach(function (k) {
      var cls = getClusterById(k.clusterId)
      var intentInfo = INTENT_META[k.intent] || INTENT_META.know
      var prioInfo = PRIORITY_META[k.priority] || PRIORITY_META.mid
      var stInfo = STATUS_META[k.status] || STATUS_META.todo
      lines.push(
        [
          k.id,
          k.keyword,
          cls ? cls.name : "",
          intentInfo.label,
          prioInfo.label,
          stInfo.label,
          k.volume,
          DIFFICULTY_META[k.difficulty] || "",
          k.assignee,
          k.suggests.join(" / "),
          k.cooccurs.join(" / "),
          k.persona,
          k.targetUrl,
          k.updatedAt,
          k.outline.replace(/\r?\n/g, " | "),
        ]
          .map(csvCell)
          .join(","),
      )
    })
    var filename = "rakko-keyword-daitai-" + todayIso(0) + ".csv"
    downloadTextFile(filename, "\uFEFF" + lines.join("\r\n"), "text/csv;charset=utf-8")
    showToast("Excel対応CSV（" + state.keywords.length + "件）を出力しました。")
  }

  function renderDataTab() {
    var panel = document.getElementById("panel-data")
    if (!panel) return

    var folderStatusText = fsState.dirHandle
      ? "現在「" +
        escapeHtml(fsState.folderName) +
        "/" +
        escapeHtml(DATA_FILE_NAME) +
        "」へ自動保存中です。"
      : fsState.supported
        ? "未接続です。PC版Chrome／Edgeなら指定フォルダへ毎回自動保存できます。"
        : "お使いのブラウザはPCフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。"

    panel.innerHTML =
      '<div class="card">' +
      '<div class="card-header"><div>' +
      '<h2 class="card-title">⚙️ データ管理・バックアップ</h2>' +
      '<p class="card-subtitle">現在の登録件数：キーワード ' +
      state.keywords.length +
      "件 ／ クラスタ " +
      state.clusters.length +
      "件 ／ 構成テンプレート " +
      state.templates.length +
      "件</p>" +
      "</div></div>" +
      '<div class="data-grid">' +
      '<div class="data-box">' +
      "<h3>📁 PCフォルダ自動保存（Chrome / Edge推奨）</h3>" +
      "<p>" +
      folderStatusText +
      "</p>" +
      '<div class="btn-row">' +
      (fsState.dirHandle
        ? '<button type="button" class="btn btn-danger btn-sm" id="btn-data-disconnect">接続を解除する</button>'
        : fsState.savedHandle
          ? '<button type="button" class="btn btn-primary btn-sm" id="btn-data-reconnect">前回フォルダへ再接続</button>' +
            '<button type="button" class="btn btn-sm" id="btn-data-connect">別フォルダを選ぶ</button>'
          : '<button type="button" class="btn btn-primary btn-sm" id="btn-data-connect"' +
            (fsState.supported ? "" : " disabled") +
            ">📁 保存先フォルダを選ぶ</button>") +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>💾 JSON出力・復元（全データバックアップ）</h3>" +
      "<p>キーワード・クラスタ・構成テンプレートをまるごと1つのJSONファイルで保存・復元できます。別PCへの移行やライター共有にも使えます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-json">⬇️ JSONを出力</button>' +
      '<label class="btn btn-sm" for="input-import-json" style="cursor:pointer;">⬆️ JSONから復元</label>' +
      '<input type="file" id="input-import-json" accept="application/json,.json" class="hidden" />' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📊 CSV出力（Excel・スプレッドシート用）</h3>" +
      "<p>文字化けしないUTF-8（BOM付き）形式でキーワード一覧・共起語・構成メモを出力します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-csv">⬇️ CSVを出力（' +
      state.keywords.length +
      "件）</button>" +
      "</div>" +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>🔄 サンプル再投入・全データ初期化</h3>" +
      "<p>動作確認用のサンプルデータ（6件）へ戻すか、キーワード0件のまっさらな状態から使い始められます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning btn-sm" id="btn-reload-sample">🔄 サンプルデータを再投入</button>' +
      '<button type="button" class="btn btn-danger btn-sm" id="btn-reset-empty">🗑️ 全データを初期化（0件）</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>"

    var btnConnect = document.getElementById("btn-data-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectPcFolder)
    var btnReconnect = document.getElementById("btn-data-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectPcFolder)
    var btnDisconnect = document.getElementById("btn-data-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectPcFolder)

    var btnJson = document.getElementById("btn-export-json")
    if (btnJson) btnJson.addEventListener("click", exportJson)
    var btnCsv = document.getElementById("btn-export-csv")
    if (btnCsv) btnCsv.addEventListener("click", exportCsv)

    var inputJson = document.getElementById("input-import-json")
    if (inputJson) {
      inputJson.addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0]
        if (!file) return
        var reader = new FileReader()
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || ""))
            if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.keywords)) {
              showToast("対応していないJSON形式です。本アプリで出力したJSONを選択してください。")
              return
            }
            if (
              !window.confirm(
                "現在のデータを上書きして「" +
                  file.name +
                  "」（キーワード " +
                  parsed.keywords.length +
                  "件）を復元してもよろしいですか？",
              )
            ) {
              return
            }
            state = normalizeState(parsed)
            editingKeywordId = null
            editingClusterId = null
            editingTemplateId = null
            filters.query = ""
            filters.intent = "all"
            filters.status = "all"
            filters.clusterId = "all"
            saveState()
            showToast(
              "JSONからデータを復元しました（キーワード " + state.keywords.length + "件）。",
            )
            renderAll()
          } catch (err) {
            showToast("JSONファイルの読み込みに失敗しました。ファイル内容を確認してください。")
          }
        }
        reader.readAsText(file, "utf-8")
        e.target.value = ""
      })
    }

    var btnSample = document.getElementById("btn-reload-sample")
    if (btnSample) {
      btnSample.addEventListener("click", function () {
        if (
          !window.confirm(
            "現在のキーワード・クラスタ・テンプレートをすべて上書きして、初期サンプルデータ（6件）を再投入してもよろしいですか？",
          )
        ) {
          return
        }
        state = createSampleData()
        editingKeywordId = null
        editingClusterId = null
        editingTemplateId = null
        filters.query = ""
        filters.intent = "all"
        filters.status = "all"
        filters.clusterId = "all"
        saveState()
        showToast("サンプルデータ（6件）を再投入しました。")
        renderAll()
      })
    }

    var btnReset = document.getElementById("btn-reset-empty")
    if (btnReset) {
      btnReset.addEventListener("click", function () {
        if (
          !window.confirm(
            "すべてのキーワードを削除して0件（初期状態）に戻してもよろしいですか？\n必要な場合は先にJSON出力でバックアップを取ってください。",
          )
        ) {
          return
        }
        state = createEmptyData()
        editingKeywordId = null
        editingClusterId = null
        editingTemplateId = null
        filters.query = ""
        filters.intent = "all"
        filters.status = "all"
        filters.clusterId = "all"
        saveState()
        showToast("全データを初期化（キーワード0件）しました。")
        renderAll()
      })
    }
  }

  function switchTab(tabName) {
    currentTab = tabName
    document.querySelectorAll("#tab-nav .tab-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      panel.classList.toggle("hidden", panel.getAttribute("data-panel") !== tabName)
    })
    renderCurrentTab()
  }

  function renderCurrentTab() {
    if (currentTab === "list") {
      renderListTab()
    } else if (currentTab === "form") {
      renderFormTab()
    } else if (currentTab === "master") {
      renderMasterTab()
    } else if (currentTab === "data") {
      renderDataTab()
    }
  }

  function renderAll() {
    renderStorageBar()
    renderCurrentTab()
  }

  function init() {
    document.querySelectorAll("#tab-nav .tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var nextTab = btn.getAttribute("data-tab")
        if (nextTab === "form" && currentTab !== "form") {
          editingKeywordId = null
        }
        switchTab(nextTab)
      })
    })

    var headerNew = document.getElementById("btn-header-new")
    if (headerNew) {
      headerNew.addEventListener("click", function () {
        editingKeywordId = null
        switchTab("form")
      })
    }

    renderAll()

    loadPersistedDirHandle().then(function (handle) {
      if (!handle) return
      fsState.savedHandle = handle
      fsState.folderName = handle.name || "選択フォルダ"
      if (typeof handle.queryPermission === "function") {
        handle
          .queryPermission({ mode: "readwrite" })
          .then(function (perm) {
            if (perm === "granted") {
              fsState.dirHandle = handle
            }
            renderStorageBar()
          })
          .catch(function () {
            renderStorageBar()
          })
      } else {
        renderStorageBar()
      }
    })
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
