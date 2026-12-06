;(() => {
  "use strict"

  const STORAGE_KEY = "confluence_daitai_demo_v1"
  const FS_DB_NAME = "confluence_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directory"
  const FS_DATA_FILENAME = "confluence-wiki-data.json"

  const DOC_TYPES = ["仕様書", "議事録", "設計書", "運用手順"]
  const STATUS_LIST = ["公開中", "レビュー待ち", "下書き", "要更新"]

  function createSeedData() {
    const spaces = [
      {
        id: "spc-prod",
        key: "PROD",
        name: "プロダクト企画・仕様",
        description: "機能仕様書（PRD）、ロードマップ、要件定義・企画定例議事録",
        accessScope: "全社閲覧可／編集はPM・デザイナー・開発リーダー",
      },
      {
        id: "spc-eng",
        key: "ENG",
        name: "エンジニアリング・設計",
        description: "API設計書、アーキテクチャ決定記録（ADR）、障害振り返り・リリース手順",
        accessScope: "開発部・SRE・情シス（社内公開）",
      },
      {
        id: "spc-cs",
        key: "CS",
        name: "法人営業・導入支援",
        description: "顧客オンボーディング議事録、エンタープライズ導入要件、FAQ",
        accessScope: "営業部・CS部・プロダクト部",
      },
      {
        id: "spc-corp",
        key: "CORP",
        name: "コーポレート・情シス",
        description: "情報セキュリティ規程、生成AI利用ガイドライン、社内稟議ルール",
        accessScope: "全社公開（改定承認は管理本部長）",
      },
    ]

    const templates = [
      {
        id: "tpl-prd",
        name: "機能仕様書（PRD）テンプレート",
        defaultSpaceId: "spc-prod",
        defaultDocType: "仕様書",
        body: [
          "■ 1. 背景・解決したい課題",
          "・ユーザー／社内から挙がっている課題とビジネス目的を記載します。",
          "",
          "■ 2. 対象ユーザー・利用シーン",
          "・対象ロール：管理者／一般ユーザー",
          "",
          "■ 3. 機能要件（Must / Should）",
          "1. [Must] 必須機能の仕様を記載",
          "2. [Should] 次フェーズでも可の要件を記載",
          "",
          "■ 4. 非機能要件・例外処理",
          "・権限チェック、エラー表示、監査ログの出力方針",
          "",
          "■ 5. リリース判定・計測KPI",
          "・リリース目標日・効果測定指標を記載",
        ].join("\n"),
      },
      {
        id: "tpl-minutes",
        name: "定例・プロジェクト議事録",
        defaultSpaceId: "spc-prod",
        defaultDocType: "議事録",
        body: [
          "■ 開催情報",
          "・日時：2026-XX-XX 10:00〜11:00",
          "・参加者：〇〇、〇〇、〇〇（記録：〇〇）",
          "",
          "■ アジェンダ・議論メモ",
          "1. 進捗共有とブロッカー確認",
          "2. 仕様・スケジュール調整事項",
          "",
          "■ 決定事項（Decision）",
          "・[決定1] 〇〇の方針で合意",
          "",
          "■ ネクストアクション（Action Item）",
          "[ ] 担当：〇〇 ／ 期日：MM/DD ／ 内容：〇〇",
        ].join("\n"),
      },
      {
        id: "tpl-adr",
        name: "技術設計・アーキテクチャ決定記録（ADR）",
        defaultSpaceId: "spc-eng",
        defaultDocType: "設計書",
        body: [
          "■ ステータス・対象システム",
          "・提案中 / 採用済み / 非推奨",
          "",
          "■ コンテキスト（技術的背景）",
          "・現状の制約やスケール上の課題を記載します。",
          "",
          "■ 比較した選択肢",
          "・案A：メリット／デメリット",
          "・案B：メリット／デメリット",
          "",
          "■ 決定内容と理由",
          "・採用案とその根拠を簡潔に記述します。",
          "",
          "■ 影響範囲・移行計画",
          "・既存データへの影響、ロールバック方法",
        ].join("\n"),
      },
      {
        id: "tpl-postmortem",
        name: "障害振り返り（ポストモーテム）",
        defaultSpaceId: "spc-eng",
        defaultDocType: "運用手順",
        body: [
          "■ 発生概要",
          "・発生時刻〜復旧時刻：",
          "・影響範囲（対象機能・影響件数）：",
          "",
          "■ タイムライン",
          "・HH:MM 検知／アラート発報",
          "・HH:MM 一次対応・切り分け",
          "・HH:MM 復旧確認",
          "",
          "■ 根本原因（Root Cause）",
          "・原因の技術的詳細",
          "",
          "■ 再発防止策（恒久対策）",
          "[ ] 対策1（担当・期限）",
        ].join("\n"),
      },
    ]

    const docs = [
      {
        id: "CONF-001",
        title: "法人請求書PDF自動発行・適格請求書対応 機能仕様書（PRD）",
        spaceId: "spc-prod",
        docType: "仕様書",
        status: "公開中",
        author: "山田 太郎（PM）",
        parentRef: "2026年Q2ロードマップ / BILL-204",
        labels: ["PRD", "請求機能", "インボイス"],
        version: 3,
        revisionNote: "適格請求書登録番号（T+13桁）の桁数チェックと端数処理仕様を確定",
        body: [
          "■ 1. 背景・目的",
          "毎月末の法人請求書発行作業（約180社分）を営業事務が手作業でPDF作成しており、転記ミスと月次締め遅延が発生している。管理画面から一括PDF生成・送付履歴管理できる機能を実装する。",
          "",
          "■ 2. 機能要件",
          "1. 請求対象月を選択し、契約マスタから請求明細を自動集計する。",
          "2. 適格請求書発行事業者の登録番号（T+13桁）と税率別合計額（10%／8%）を自動印字する。",
          "3. 発行済みPDFは改ざん防止のためステータスを「確定」にロックし、修正時は赤黒伝票方式で再発行する。",
          "",
          "■ 3. 権限・監査ログ",
          "・発行確定ボタンは「経理管理者」ロールのみ押下可能とする。",
          "・誰がいつ発行・ダウンロードしたかを監査ログへ保存する。",
        ].join("\n"),
        createdAt: "2026-02-18",
        updatedAt: "2026-04-12",
        revisions: [
          {
            version: 3,
            updatedAt: "2026-04-12",
            author: "山田 太郎（PM）",
            note: "適格請求書登録番号（T+13桁）の桁数チェックと端数処理仕様を確定",
          },
          {
            version: 2,
            updatedAt: "2026-03-19",
            author: "渡辺 美穂（経理）",
            note: "赤黒伝票による再発行フローと経理管理者権限の要件を追記",
          },
          {
            version: 1,
            updatedAt: "2026-02-18",
            author: "山田 太郎（PM）",
            note: "初版ドラフト作成",
          },
        ],
      },
      {
        id: "CONF-002",
        title: "2026年Q2 プロダクト開発定例 議事録（4月第2週）",
        spaceId: "spc-prod",
        docType: "議事録",
        status: "公開中",
        author: "中村 彩香（PMO）",
        parentRef: "プロダクト開発定例 / 2026-04",
        labels: ["議事録", "定例", "2026Q2"],
        version: 2,
        revisionNote: "QA開始日とスマホ表示チェック担当者を確定して反映",
        body: [
          "■ 開催情報",
          "・日時：2026-04-14（火）10:00〜10:50",
          "・参加者：山田、佐々木、高橋、中村（記録）",
          "",
          "■ 議論・進捗共有",
          "1. 請求書自動発行機能（BILL-204）：バックエンドAPI完了。今週木曜からステージングQA開始。",
          "2. 顧客向けフォーム分岐機能：スマホ375px幅での折り返し崩れを修正済み。",
          "",
          "■ 決定事項",
          "・4/24（金）18:00のリリーストレインに請求書自動発行機能を含める。",
          "・既存ユーザー向けのお知らせバナーは4/20（月）から先行表示する。",
          "",
          "■ ネクストアクション",
          "[ ] 担当：佐々木 ／ 期日：04/17 ／ 内容：ステージング環境で180社分の負荷テスト実施",
          "[ ] 担当：高橋 ／ 期日：04/18 ／ 内容：CSチーム向けリリース説明会の資料作成",
        ].join("\n"),
        createdAt: "2026-04-14",
        updatedAt: "2026-04-15",
        revisions: [
          {
            version: 2,
            updatedAt: "2026-04-15",
            author: "中村 彩香（PMO）",
            note: "QA開始日とスマホ表示チェック担当者を確定して反映",
          },
          {
            version: 1,
            updatedAt: "2026-04-14",
            author: "中村 彩香（PMO）",
            note: "定例会議メモを初版公開",
          },
        ],
      },
      {
        id: "CONF-003",
        title: "決済API Webhook冪等性・リトライ設計書（ADR-014）",
        spaceId: "spc-eng",
        docType: "設計書",
        status: "レビュー待ち",
        author: "佐々木 翼（Tech Lead）",
        parentRef: "ADR一覧 / ENG-412",
        labels: ["ADR", "API設計", "決済"],
        version: 2,
        revisionNote: "デッドレターキュー（DLQ）滞留時のSlack通知閾値を追記しレビュー依頼",
        body: [
          "■ 1. 背景",
          "決済ゲートウェイからのWebhookがネットワーク瞬断で重複配送された際、二重課金記録やステータス巻き戻りを防ぐ必要がある。",
          "",
          "■ 2. 設計方針（決定案）",
          "1. 受信エンドポイントは `event_id` を一意キーとして `webhook_events` テーブルへINSERTし、重複時は 200 OK を返してスキップする。",
          "2. 重い後続処理（請求書生成・メール送信）は非同期キューへ投入し、受信応答は500ms以内に返す。",
          "3. 失敗時は指数バックオフ（1分→5分→30分）で最大5回リトライし、超過時はDLQへ退避してSREチャンネルへ通知する。",
          "",
          "■ 3. レビュー確認ポイント",
          "・署名検証のシークレットローテーション手順に抜け漏れがないか確認をお願いします。",
        ].join("\n"),
        createdAt: "2026-04-10",
        updatedAt: "2026-04-16",
        revisions: [
          {
            version: 2,
            updatedAt: "2026-04-16",
            author: "佐々木 翼（Tech Lead）",
            note: "デッドレターキュー（DLQ）滞留時のSlack通知閾値を追記しレビュー依頼",
          },
          {
            version: 1,
            updatedAt: "2026-04-10",
            author: "佐々木 翼（Tech Lead）",
            note: "初版作成",
          },
        ],
      },
      {
        id: "CONF-004",
        title: "本番リリース前チェックリスト＆ロールバック運用手順",
        spaceId: "spc-eng",
        docType: "運用手順",
        status: "要更新",
        author: "伊藤 健二（SRE）",
        parentRef: "SRE運用ガイド / OPS-088",
        labels: ["リリース", "SRE", "チェックリスト"],
        version: 4,
        revisionNote: "Cloudflare Workers移行に伴い旧サーバー再起動手順の書き換えが必要",
        body: [
          "■ リリース前確認（必須）",
          "[ ] ステージング環境でのE2Eテスト・主要画面の375pxスマホ表示確認が完了している",
          "[ ] DBマイグレーションが後方互換性を保っている（ダウンタイムなし）",
          "[ ] リリース担当者・監視担当者・ロールバック判断者が決定している",
          "",
          "■ ロールバック判断基準",
          "・リリース後15分以内に 5xx エラー率が 1.0% を超えた場合は即時ロールバックを実行する。",
          "・主要決済・ログインAPIのp95レイテンシが2倍以上に悪化した場合も同様に切り戻す。",
          "",
          "■ 要更新メモ",
          "※旧EC2向けデプロイコマンドが残っているため、次回のSRE定例までに新CI手順へ更新すること。",
        ].join("\n"),
        createdAt: "2025-10-08",
        updatedAt: "2026-03-28",
        revisions: [
          {
            version: 4,
            updatedAt: "2026-03-28",
            author: "伊藤 健二（SRE）",
            note: "Cloudflare Workers移行に伴い旧サーバー再起動手順の書き換えが必要",
          },
          {
            version: 3,
            updatedAt: "2026-01-15",
            author: "伊藤 健二（SRE）",
            note: "ロールバック判断基準のエラー率閾値を明文化",
          },
        ],
      },
      {
        id: "CONF-005",
        title: "株式会社青葉商事 エンタープライズ導入キックオフ議事録",
        spaceId: "spc-cs",
        docType: "議事録",
        status: "公開中",
        author: "鈴木 翔太（CS）",
        parentRef: "導入案件一覧 / DEAL-319",
        labels: ["顧客議事録", "導入支援", "青葉商事"],
        version: 1,
        revisionNote: "初回キックオフの合意スケジュールとSSO連携要件を整理",
        body: [
          "■ 開催情報",
          "・日時：2026-04-11（土）→ 振替 2026-04-13（月）14:00〜15:00",
          "・先方参加者：情報システム部 課長 田中様、営業推進課 斎藤様",
          "・当社参加者：高橋（営業）、鈴木（CS）",
          "",
          "■ 導入スケジュール合意",
          "・4/20：テスト環境発行・管理者アカウント払い出し",
          "・5/01：営業部（35名）先行パイロット開始",
          "・6/01：全社（180名）本番稼働",
          "",
          "■ 課題・確認事項",
          "・先方はMicrosoft Entra IDによるSSO連携を必須要件として希望。",
          "・既存Excel台帳（約1,200行）のCSVインポート手順書を4/18までに送付する。",
        ].join("\n"),
        createdAt: "2026-04-13",
        updatedAt: "2026-04-13",
        revisions: [
          {
            version: 1,
            updatedAt: "2026-04-13",
            author: "鈴木 翔太（CS）",
            note: "初回キックオフの合意スケジュールとSSO連携要件を整理",
          },
        ],
      },
      {
        id: "CONF-006",
        title: "生成AIツール業務利用ガイドライン＆機密情報取り扱い規程（改定案）",
        spaceId: "spc-corp",
        docType: "仕様書",
        status: "下書き",
        author: "佐藤 健一（情シス）",
        parentRef: "情報セキュリティ規程 / SEC-012",
        labels: ["セキュリティ", "ガイドライン", "全社規程"],
        version: 1,
        revisionNote: "2026年度版の法人向け学習オフ契約ツール一覧を追記中",
        body: [
          "■ 1. 基本方針",
          "業務効率化のため生成AIの活用を推奨するが、学習オプトアウト契約がない無料アカウントへの顧客個人情報・未公開財務情報の入力は禁止する。",
          "",
          "■ 2. 利用許可ツール一覧（法人契約）",
          "・社内承認済みの法人プランアカウントのみ利用可。",
          "・ローカル完結型のブラウザ体験ツール（外部送信なし）は検証用途で利用可。",
          "",
          "■ 3. 出力物の確認責任",
          "・外部送付する契約書・提案書・ソースコードは、必ず担当者がファクトチェックおよびセキュリティ確認を行ってから利用すること。",
        ].join("\n"),
        createdAt: "2026-04-15",
        updatedAt: "2026-04-15",
        revisions: [
          {
            version: 1,
            updatedAt: "2026-04-15",
            author: "佐藤 健一（情シス）",
            note: "2026年度版の法人向け学習オフ契約ツール一覧を追記中",
          },
        ],
      },
    ]

    return {
      schemaVersion: 1,
      spaces,
      templates,
      docs,
    }
  }

  let state = loadFromLocalStorage()
  let activeTab = "list"
  let filters = {
    keyword: "",
    spaceId: "",
    docType: "",
    status: "",
    label: "",
  }

  let fsDirHandle = null
  let fsStatus = "local" // "local" | "connected" | "reconnect"
  let toastTimer = null

  const $ = (id) => document.getElementById(id)

  function todayStr() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }

  function dateStamp() {
    return todayStr().replace(/-/g, "")
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function generateId(prefix) {
    const rand = Math.floor(100 + Math.random() * 900)
    const tail = String(Date.now()).slice(-3)
    return `${prefix}-${rand}${tail}`
  }

  function parseLabels(raw) {
    if (Array.isArray(raw)) {
      return raw.map((s) => String(s).trim()).filter(Boolean)
    }
    return String(raw || "")
      .split(/[,、]/)
      .map((s) => s.trim())
      .filter(Boolean)
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return createSeedData()
    }
    const spaces = Array.isArray(raw.spaces)
      ? raw.spaces.map((s) => ({
          id: String(s.id || generateId("spc")),
          key: String(s.key || "DOC").toUpperCase(),
          name: String(s.name || "未設定スペース"),
          description: String(s.description || ""),
          accessScope: String(s.accessScope || ""),
        }))
      : []

    const templates = Array.isArray(raw.templates)
      ? raw.templates.map((t) => ({
          id: String(t.id || generateId("tpl")),
          name: String(t.name || "無題テンプレート"),
          defaultSpaceId: String(t.defaultSpaceId || ""),
          defaultDocType: DOC_TYPES.includes(t.defaultDocType) ? t.defaultDocType : "仕様書",
          body: String(t.body || ""),
        }))
      : []

    const docs = Array.isArray(raw.docs)
      ? raw.docs.map((d) => ({
          id: String(d.id || generateId("CONF")),
          title: String(d.title || "無題ページ"),
          spaceId: String(d.spaceId || (spaces[0] ? spaces[0].id : "")),
          docType: DOC_TYPES.includes(d.docType) ? d.docType : "仕様書",
          status: STATUS_LIST.includes(d.status) ? d.status : "下書き",
          author: String(d.author || "担当者未設定"),
          parentRef: String(d.parentRef || ""),
          labels: parseLabels(d.labels),
          version: Number.isFinite(Number(d.version))
            ? Math.max(1, Math.round(Number(d.version)))
            : 1,
          revisionNote: String(d.revisionNote || ""),
          body: String(d.body || ""),
          createdAt: String(d.createdAt || todayStr()),
          updatedAt: String(d.updatedAt || todayStr()),
          revisions: Array.isArray(d.revisions)
            ? d.revisions.map((r) => ({
                version: Number(r.version) || 1,
                updatedAt: String(r.updatedAt || todayStr()),
                author: String(r.author || ""),
                note: String(r.note || ""),
              }))
            : [],
        }))
      : []

    return { schemaVersion: 1, spaces, templates, docs }
  }

  function loadFromLocalStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        const seed = createSeedData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
        return seed
      }
      return normalizeState(JSON.parse(saved))
    } catch {
      return createSeedData()
    }
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors
    }

    if (fsDirHandle && fsStatus === "connected") {
      try {
        const fileHandle = await fsDirHandle.getFileHandle(FS_DATA_FILENAME, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(JSON.stringify(state, null, 2))
        await writable.close()
      } catch {
        fsStatus = "reconnect"
        updateStorageBar()
      }
    }
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // IndexedDB helpers for File System Access API
  function openFsDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB not supported"))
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

  async function saveStoredHandle(handle) {
    try {
      const db = await openFsDb()
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
    } catch {
      // Ignore
    }
  }

  async function loadStoredHandle() {
    try {
      const db = await openFsDb()
      return await new Promise((resolve) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => resolve(null)
      })
    } catch {
      return null
    }
  }

  async function clearStoredHandle() {
    try {
      const db = await openFsDb()
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
    } catch {
      // Ignore
    }
  }

  function isFsApiSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function initFolderStorage() {
    if (!isFsApiSupported()) {
      fsStatus = "local"
      updateStorageBar()
      return
    }
    const stored = await loadStoredHandle()
    if (!stored) {
      fsStatus = "local"
      updateStorageBar()
      return
    }
    fsDirHandle = stored
    try {
      const perm = await fsDirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsStatus = "connected"
        await syncFromFolderOrWrite()
      } else {
        fsStatus = "reconnect"
      }
    } catch {
      fsStatus = "reconnect"
    }
    updateStorageBar()
  }

  async function syncFromFolderOrWrite() {
    if (!fsDirHandle) return
    try {
      const fileHandle = await fsDirHandle.getFileHandle(FS_DATA_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      if (text.trim()) {
        state = normalizeState(JSON.parse(text))
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        renderAll()
        return
      }
    } catch {
      // File does not exist yet
    }
    await persistState()
  }

  async function connectFolder() {
    if (!isFsApiSupported()) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存を利用中）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsDirHandle = handle
      fsStatus = "connected"
      await saveStoredHandle(handle)
      await syncFromFolderOrWrite()
      updateStorageBar()
      showToast(`フォルダ「${handle.name}」へ自動保存を接続しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続に失敗しました。ブラウザ内保存を継続します。")
      }
    }
  }

  async function reconnectFolder() {
    if (!fsDirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsDirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsStatus = "connected"
        await syncFromFolderOrWrite()
        updateStorageBar()
        showToast(`フォルダ「${fsDirHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選択し直してください")
    }
  }

  async function disconnectFolder() {
    fsDirHandle = null
    fsStatus = "local"
    await clearStoredHandle()
    updateStorageBar()
    showToast("フォルダ連携を解除しました（ブラウザ内保存に切替）")
  }

  function updateStorageBar() {
    const bar = $("storageBar")
    const text = $("storageStatusText")
    const dataStatus = $("dataFolderStatus")
    const quickPick = $("quickPickFolderBtn")
    const quickReconnect = $("quickReconnectFolderBtn")
    const pickBtn = $("pickFolderBtn")
    const reconnectBtn = $("reconnectFolderBtn")
    const disconnectBtn = $("disconnectFolderBtn")
    const desc = $("fsApiDescription")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!isFsApiSupported()) {
      const msg = "保存モード：ブラウザ内保存（localStorage / フォルダ保存非対応ブラウザ）"
      text.textContent = msg
      if (dataStatus) dataStatus.textContent = `現在の保存先：ブラウザ内保存（localStorage）`
      quickPick.classList.add("hidden")
      quickReconnect.classList.add("hidden")
      pickBtn.disabled = true
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.add("hidden")
      if (desc) {
        desc.textContent =
          "お使いのブラウザはFile System Access APIに非対応のため、ブラウザ内（localStorage）に自動保存されています。JSONバックアップも併用できます。"
      }
      return
    }

    if (fsStatus === "connected" && fsDirHandle) {
      bar.classList.add("is-connected")
      text.textContent = `保存先：ローカルフォルダ「${fsDirHandle.name} / ${FS_DATA_FILENAME}」に自動保存中`
      if (dataStatus) {
        dataStatus.textContent = `現在の保存先：ローカルフォルダ「${fsDirHandle.name} / ${FS_DATA_FILENAME}」`
      }
      quickPick.classList.add("hidden")
      quickReconnect.classList.add("hidden")
      pickBtn.classList.remove("hidden")
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.remove("hidden")
    } else if (fsStatus === "reconnect" && fsDirHandle) {
      bar.classList.add("is-reconnect")
      text.textContent = `保存先：フォルダ「${fsDirHandle.name}」への再接続が必要です（現在はブラウザ内に一時保存中）`
      if (dataStatus) {
        dataStatus.textContent = `現在の保存先：フォルダ「${fsDirHandle.name}」再接続待ち（localStorage併用中）`
      }
      quickPick.classList.add("hidden")
      quickReconnect.classList.remove("hidden")
      pickBtn.classList.remove("hidden")
      reconnectBtn.classList.remove("hidden")
      disconnectBtn.classList.remove("hidden")
    } else {
      text.textContent = "保存モード：ブラウザ内保存（localStorage）"
      if (dataStatus) dataStatus.textContent = "現在の保存先：ブラウザ内保存（localStorage）"
      quickPick.classList.remove("hidden")
      quickReconnect.classList.add("hidden")
      pickBtn.classList.remove("hidden")
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.add("hidden")
    }
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
  }

  function getSpaceById(spaceId) {
    return state.spaces.find((s) => s.id === spaceId) || null
  }

  function getSpaceLabel(spaceId) {
    const sp = getSpaceById(spaceId)
    return sp ? `[${sp.key}] ${sp.name}` : "未分類スペース"
  }

  function getStatusClass(status) {
    if (status === "公開中")
      return { card: "status-published", badge: "badge-published", dot: "#15803d" }
    if (status === "レビュー待ち")
      return { card: "status-review", badge: "badge-review", dot: "#7c3aed" }
    if (status === "要更新")
      return { card: "status-needs-update", badge: "badge-needs-update", dot: "#b45309" }
    return { card: "status-draft", badge: "badge-draft", dot: "#64748b" }
  }

  // KPI
  function renderKpis() {
    const total = state.docs.length
    const published = state.docs.filter((d) => d.status === "公開中").length
    const needsAction = state.docs.filter(
      (d) => d.status === "レビュー待ち" || d.status === "要更新",
    ).length
    const spacesCount = state.spaces.length

    $("kpiTotal").textContent = `${total} 件`
    $("kpiPublished").textContent = `${published} 件`
    $("kpiNeedsAction").textContent = `${needsAction} 件`
    $("kpiSpaces").textContent = `${spacesCount} 件`
  }

  function renderSelectOptions() {
    // Space filter
    const spaceFilter = $("spaceFilter")
    const prevSpaceFilter = filters.spaceId
    spaceFilter.innerHTML =
      `<option value="">すべてのスペース</option>` +
      state.spaces
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">[${escapeHtml(s.key)}] ${escapeHtml(s.name)}</option>`,
        )
        .join("")
    spaceFilter.value = state.spaces.some((s) => s.id === prevSpaceFilter) ? prevSpaceFilter : ""
    filters.spaceId = spaceFilter.value

    // Form space input
    const spaceInput = $("spaceInput")
    const prevSpaceInput = spaceInput.value
    if (state.spaces.length === 0) {
      spaceInput.innerHTML = `<option value="">（スペースを追加してください）</option>`
    } else {
      spaceInput.innerHTML = state.spaces
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">[${escapeHtml(s.key)}] ${escapeHtml(s.name)}</option>`,
        )
        .join("")
      if (state.spaces.some((s) => s.id === prevSpaceInput)) {
        spaceInput.value = prevSpaceInput
      }
    }

    // Template default space
    const tplSpace = $("templateSpaceInput")
    const prevTplSpace = tplSpace.value
    tplSpace.innerHTML =
      `<option value="">指定なし</option>` +
      state.spaces
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">[${escapeHtml(s.key)}] ${escapeHtml(s.name)}</option>`,
        )
        .join("")
    tplSpace.value = state.spaces.some((s) => s.id === prevTplSpace) ? prevTplSpace : ""

    // Template apply dropdown
    const tplSelect = $("templateSelect")
    const prevTpl = tplSelect.value
    tplSelect.innerHTML =
      `<option value="">テンプレートを選択してください</option>` +
      state.templates
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（${escapeHtml(t.defaultDocType)}）</option>`,
        )
        .join("")
    tplSelect.value = state.templates.some((t) => t.id === prevTpl) ? prevTpl : ""

    // Labels filter
    const labelSet = new Set()
    state.docs.forEach((d) => d.labels.forEach((l) => labelSet.add(l)))
    const labels = Array.from(labelSet).sort((a, b) => a.localeCompare(b, "ja"))
    const labelFilter = $("labelFilter")
    const prevLabel = filters.label
    labelFilter.innerHTML =
      `<option value="">すべてのラベル</option>` +
      labels.map((l) => `<option value="${escapeHtml(l)}">#${escapeHtml(l)}</option>`).join("")
    labelFilter.value = labels.includes(prevLabel) ? prevLabel : ""
    filters.label = labelFilter.value
  }

  function renderStatusChips() {
    const container = $("statusChips")
    const counts = {
      "": state.docs.length,
      公開中: state.docs.filter((d) => d.status === "公開中").length,
      レビュー待ち: state.docs.filter((d) => d.status === "レビュー待ち").length,
      下書き: state.docs.filter((d) => d.status === "下書き").length,
      要更新: state.docs.filter((d) => d.status === "要更新").length,
    }

    const items = [
      { value: "", label: `すべて (${counts[""]})`, dot: "" },
      { value: "公開中", label: `公開中 (${counts["公開中"]})`, dot: "#15803d" },
      { value: "レビュー待ち", label: `レビュー待ち (${counts["レビュー待ち"]})`, dot: "#7c3aed" },
      { value: "下書き", label: `下書き (${counts["下書き"]})`, dot: "#64748b" },
      { value: "要更新", label: `要更新 (${counts["要更新"]})`, dot: "#b45309" },
    ]

    container.innerHTML = items
      .map((item) => {
        const active = filters.status === item.value ? "active" : ""
        const dotHtml = item.dot
          ? `<span class="chip-dot" style="background: ${item.dot}"></span>`
          : ""
        return `
          <button type="button" class="chip-btn ${active}" data-status-chip="${escapeHtml(item.value)}">
            ${dotHtml}${escapeHtml(item.label)}
          </button>
        `
      })
      .join("")
  }

  // Tab 1: Document list
  function renderDocList() {
    const container = $("docList")
    const kw = filters.keyword.trim().toLowerCase()

    const filtered = state.docs.filter((doc) => {
      if (filters.spaceId && doc.spaceId !== filters.spaceId) return false
      if (filters.docType && doc.docType !== filters.docType) return false
      if (filters.status && doc.status !== filters.status) return false
      if (filters.label && !doc.labels.includes(filters.label)) return false
      if (kw) {
        const hay = [
          doc.id,
          doc.title,
          doc.author,
          doc.parentRef,
          doc.revisionNote,
          doc.body,
          doc.labels.join(" "),
          getSpaceLabel(doc.spaceId),
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    $("listCountText").textContent = `${filtered.length} 件表示中（全 ${state.docs.length} 件）`

    if (state.docs.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されているドキュメントは 0 件です。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-action="empty-create">
              新規ページを作成
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-action="empty-reseed">
              サンプルデータを再投入
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>検索・絞り込み条件に一致するドキュメントが見つかりません。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="empty-reset-filters">
              絞り込みをリセット
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((doc) => {
        const st = getStatusClass(doc.status)
        const spaceLabel = getSpaceLabel(doc.spaceId)
        const labelsHtml = doc.labels
          .map(
            (lb) =>
              `<button type="button" class="tag-pill" data-action="filter-label" data-label="${escapeHtml(lb)}">#${escapeHtml(lb)}</button>`,
          )
          .join("")

        const revHtml =
          doc.revisions && doc.revisions.length > 0
            ? doc.revisions
                .map(
                  (r) => `
                  <li class="revision-item">
                    <span class="revision-ver">v${escapeHtml(r.version)}</span>
                    <span class="revision-meta">${escapeHtml(r.updatedAt)} / ${escapeHtml(r.author)}</span>
                    <span>${escapeHtml(r.note || "更新")}</span>
                  </li>
                `,
                )
                .join("")
            : `<li class="revision-item">改訂履歴なし</li>`

        return `
          <article class="record-card ${st.card}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(doc.id)} ・ ${escapeHtml(doc.parentRef || "ルートページ")}</div>
                <h3 class="record-title">${escapeHtml(doc.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge badge-space">${escapeHtml(spaceLabel)}</span>
                <span class="badge badge-doctype">${escapeHtml(doc.docType)}</span>
                <span class="badge badge-version">v${escapeHtml(doc.version)}</span>
                <span class="badge ${st.badge}">${escapeHtml(doc.status)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">作成・更新者</span>
                <span class="meta-value">${escapeHtml(doc.author)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">最終更新日</span>
                <span class="meta-value">${escapeHtml(doc.updatedAt)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">作成日</span>
                <span class="meta-value">${escapeHtml(doc.createdAt)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">改訂履歴</span>
                <span class="meta-value">${(doc.revisions || []).length} 件</span>
              </div>
            </div>

            ${labelsHtml ? `<div class="record-tags">${labelsHtml}</div>` : ""}

            ${
              doc.revisionNote
                ? `<div class="record-memo"><strong>最新改訂メモ：</strong>${escapeHtml(doc.revisionNote)}</div>`
                : ""
            }

            <details class="record-details">
              <summary>本文と改訂履歴（v${escapeHtml(doc.version)}）を表示</summary>
              <div class="record-details-body">
                <pre class="doc-body-preview">${escapeHtml(doc.body)}</pre>
                <h4 class="revision-history-title">改訂履歴</h4>
                <ul class="revision-list">${revHtml}</ul>
              </div>
            </details>

            <div class="record-footer">
              <div class="quick-status-wrap">
                <span class="quick-status-label">ステータス変更：</span>
                <select
                  class="quick-status-select"
                  data-action="quick-status"
                  data-id="${escapeHtml(doc.id)}"
                  aria-label="ステータスを切り替え"
                >
                  ${STATUS_LIST.map(
                    (s) =>
                      `<option value="${escapeHtml(s)}" ${doc.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-doc"
                  data-id="${escapeHtml(doc.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-doc"
                  data-id="${escapeHtml(doc.id)}"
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

  // Tab 2: Document form
  function resetDocForm() {
    $("docIdInput").value = ""
    $("docForm").reset()
    $("formHeading").textContent = "ページ新規作成"
    $("saveDocBtn").textContent = "ページを保存する"
    $("editBanner").classList.add("hidden")
    if (state.spaces[0]) {
      $("spaceInput").value = state.spaces[0].id
    }
  }

  function startEditDoc(docId) {
    const doc = state.docs.find((d) => d.id === docId)
    if (!doc) return
    $("docIdInput").value = doc.id
    $("titleInput").value = doc.title
    $("spaceInput").value = doc.spaceId
    $("docTypeInput").value = doc.docType
    $("statusInput").value = doc.status
    $("authorInput").value = doc.author
    $("parentRefInput").value = doc.parentRef
    $("labelsInput").value = doc.labels.join(", ")
    $("revisionNoteInput").value = ""
    $("bodyInput").value = doc.body
    $("formHeading").textContent = `ページ編集（現在 v${doc.version} → 保存で v${doc.version + 1}）`
    $("saveDocBtn").textContent = "改訂版として保存する"
    $("editBannerText").textContent = `編集中：${doc.title}（${doc.id}）`
    $("editBanner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Tab 3: Space Master
  function renderSpacesMaster() {
    const container = $("spaceMasterList")
    if (state.spaces.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>スペースがありません。下のフォームから追加してください。</p></div>`
      return
    }
    container.innerHTML = state.spaces
      .map((sp) => {
        const docCount = state.docs.filter((d) => d.spaceId === sp.id).length
        return `
          <div class="master-item">
            <div class="master-info">
              <div class="master-name-row">
                <span class="master-key">${escapeHtml(sp.key)}</span>
                <span class="master-name">${escapeHtml(sp.name)}</span>
                <span class="master-count">${docCount}件</span>
              </div>
              ${sp.description ? `<div class="master-desc">${escapeHtml(sp.description)}</div>` : ""}
              ${sp.accessScope ? `<div class="master-scope">権限：${escapeHtml(sp.accessScope)}</div>` : ""}
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="edit-space" data-id="${escapeHtml(sp.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-space" data-id="${escapeHtml(sp.id)}">
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function resetSpaceForm() {
    $("spaceEditId").value = ""
    $("spaceForm").reset()
    $("spaceFormHeading").textContent = "新しいスペースを追加"
    $("saveSpaceBtn").textContent = "スペースを追加"
    $("cancelSpaceEditBtn").classList.add("hidden")
  }

  function startEditSpace(spaceId) {
    const sp = state.spaces.find((s) => s.id === spaceId)
    if (!sp) return
    $("spaceEditId").value = sp.id
    $("spaceKeyInput").value = sp.key
    $("spaceNameInput").value = sp.name
    $("spaceDescInput").value = sp.description
    $("spaceScopeInput").value = sp.accessScope
    $("spaceFormHeading").textContent = `スペースを編集：${sp.name}`
    $("saveSpaceBtn").textContent = "スペースを更新"
    $("cancelSpaceEditBtn").classList.remove("hidden")
    $("spaceKeyInput").focus()
  }

  // Tab 3: Template Master
  function renderTemplatesMaster() {
    const container = $("templateMasterList")
    if (state.templates.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>テンプレートがありません。下のフォームから追加してください。</p></div>`
      return
    }
    container.innerHTML = state.templates
      .map((tpl) => {
        const sp = getSpaceById(tpl.defaultSpaceId)
        const spLabel = sp ? `[${sp.key}] ${sp.name}` : "スペース指定なし"
        return `
          <div class="master-item">
            <div class="master-info">
              <div class="master-name-row">
                <span class="master-name">${escapeHtml(tpl.name)}</span>
                <span class="master-count">${escapeHtml(tpl.defaultDocType)}</span>
              </div>
              <div class="master-desc">既定スペース：${escapeHtml(spLabel)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="edit-template" data-id="${escapeHtml(tpl.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-template" data-id="${escapeHtml(tpl.id)}">
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function resetTemplateForm() {
    $("templateEditId").value = ""
    $("templateForm").reset()
    $("templateFormHeading").textContent = "新しいテンプレートを追加"
    $("saveTemplateBtn").textContent = "テンプレートを追加"
    $("cancelTemplateEditBtn").classList.add("hidden")
  }

  function startEditTemplate(templateId) {
    const tpl = state.templates.find((t) => t.id === templateId)
    if (!tpl) return
    $("templateEditId").value = tpl.id
    $("templateNameInput").value = tpl.name
    $("templateSpaceInput").value = tpl.defaultSpaceId
    $("templateDocTypeInput").value = tpl.defaultDocType
    $("templateBodyInput").value = tpl.body
    $("templateFormHeading").textContent = `テンプレートを編集：${tpl.name}`
    $("saveTemplateBtn").textContent = "テンプレートを更新"
    $("cancelTemplateEditBtn").classList.remove("hidden")
    $("templateNameInput").focus()
  }

  // CSV / JSON export & import
  function csvCell(val) {
    const str = String(val ?? "")
    return `"${str.replace(/"/g, '""')}"`
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function exportCsv() {
    const headers = [
      "ドキュメントID",
      "タイトル",
      "スペース",
      "種別",
      "ステータス",
      "版数",
      "作成・更新者",
      "親ページ／関連チケット",
      "ラベル",
      "作成日",
      "最終更新日",
      "最新改訂メモ",
      "本文",
    ]
    const rows = state.docs.map((d) => [
      d.id,
      d.title,
      getSpaceLabel(d.spaceId),
      d.docType,
      d.status,
      `v${d.version}`,
      d.author,
      d.parentRef,
      d.labels.join(", "),
      d.createdAt,
      d.updatedAt,
      d.revisionNote,
      d.body.replace(/\r?\n/g, " / "),
    ])
    const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `confluence-daitai-docs-${dateStamp()}.csv`,
    )
    showToast("ドキュメント一覧CSV（UTF-8 BOM付き）をダウンロードしました")
  }

  function exportJson() {
    const json = JSON.stringify(state, null, 2)
    downloadBlob(
      new Blob([json], { type: "application/json;charset=utf-8;" }),
      `confluence-daitai-backup-${dateStamp()}.json`,
    )
    showToast("JSONバックアップを保存しました")
  }

  function handleJsonImport(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (
          !parsed ||
          typeof parsed !== "object" ||
          (!Array.isArray(parsed.docs) && !Array.isArray(parsed.spaces))
        ) {
          showToast("有効なバックアップJSON形式ではありません")
          return
        }
        if (!window.confirm("現在のデータを上書きして、選択したJSONファイルから復元しますか？")) {
          return
        }
        state = normalizeState(parsed)
        resetDocForm()
        resetSpaceForm()
        resetTemplateForm()
        persistState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      }
    }
    reader.readAsText(file)
  }

  function resetAllFilters() {
    filters = { keyword: "", spaceId: "", docType: "", status: "", label: "" }
    $("searchInput").value = ""
    $("spaceFilter").value = ""
    $("docTypeFilter").value = ""
    $("statusFilter").value = ""
    $("labelFilter").value = ""
    renderStatusChips()
    renderDocList()
  }

  function reseedSampleData() {
    if (
      !window.confirm(
        "現在のデータを上書きして、体験用サンプルデータ（ドキュメント6件・スペース4件・テンプレート4件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSeedData()
    resetAllFilters()
    resetDocForm()
    resetSpaceForm()
    resetTemplateForm()
    persistState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  function resetAllData() {
    if (
      !window.confirm(
        "すべてのドキュメント・スペース・テンプレートを完全に削除して 0 件に初期化しますか？この操作は取り消せません。",
      )
    ) {
      return
    }
    state = { schemaVersion: 1, spaces: [], templates: [], docs: [] }
    resetAllFilters()
    resetDocForm()
    resetSpaceForm()
    resetTemplateForm()
    persistState()
    renderAll()
    showToast("全データを初期化しました（0件）")
  }

  function renderAll() {
    renderKpis()
    renderSelectOptions()
    renderStatusChips()
    renderDocList()
    renderSpacesMaster()
    renderTemplatesMaster()
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    $("headerNewBtn").addEventListener("click", () => {
      if ($("docIdInput").value) {
        if (!window.confirm("編集中の内容を破棄して新規ページ作成へ切り替えますか？")) return
      }
      resetDocForm()
      switchTab("form")
      $("titleInput").focus()
    })

    // Storage bar & Data tab buttons
    $("quickPickFolderBtn").addEventListener("click", connectFolder)
    $("quickReconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("quickDataTabBtn").addEventListener("click", () => switchTab("data"))
    $("pickFolderBtn").addEventListener("click", connectFolder)
    $("reconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("disconnectFolderBtn").addEventListener("click", disconnectFolder)

    // Filters
    $("searchInput").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderDocList()
    })
    $("spaceFilter").addEventListener("change", (e) => {
      filters.spaceId = e.target.value
      renderDocList()
    })
    $("docTypeFilter").addEventListener("change", (e) => {
      filters.docType = e.target.value
      renderDocList()
    })
    $("statusFilter").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderStatusChips()
      renderDocList()
    })
    $("labelFilter").addEventListener("change", (e) => {
      filters.label = e.target.value
      renderDocList()
    })
    $("resetFilterBtn").addEventListener("click", resetAllFilters)

    $("statusChips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-status-chip]")
      if (!chip) return
      filters.status = chip.dataset.statusChip || ""
      $("statusFilter").value = filters.status
      renderStatusChips()
      renderDocList()
    })

    // Doc list actions
    $("docList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "edit-doc") {
        startEditDoc(id)
      } else if (action === "delete-doc") {
        const target = state.docs.find((d) => d.id === id)
        if (!target) return
        if (!window.confirm(`ドキュメント「${target.title}」を削除しますか？`)) return
        state.docs = state.docs.filter((d) => d.id !== id)
        if ($("docIdInput").value === id) resetDocForm()
        persistState()
        renderAll()
        showToast(`「${target.title}」を削除しました`)
      } else if (action === "filter-label") {
        filters.label = btn.dataset.label || ""
        $("labelFilter").value = filters.label
        renderDocList()
      } else if (action === "empty-create") {
        resetDocForm()
        switchTab("form")
      } else if (action === "empty-reseed") {
        reseedSampleData()
      } else if (action === "empty-reset-filters") {
        resetAllFilters()
      }
    })

    $("docList").addEventListener("change", (e) => {
      const select = e.target.closest("[data-action='quick-status']")
      if (!select) return
      const id = select.dataset.id
      const target = state.docs.find((d) => d.id === id)
      if (!target) return
      target.status = select.value
      target.updatedAt = todayStr()
      persistState()
      renderKpis()
      renderStatusChips()
      renderDocList()
      showToast(`「${target.title}」のステータスを「${target.status}」へ変更しました`)
    })

    // Tab 2: Template apply & Doc form
    $("applyTemplateBtn").addEventListener("click", () => {
      const tplId = $("templateSelect").value
      if (!tplId) {
        showToast("反映するテンプレートを選択してください")
        return
      }
      const tpl = state.templates.find((t) => t.id === tplId)
      if (!tpl) return
      if ($("bodyInput").value.trim()) {
        if (!window.confirm("現在入力中の本文をテンプレートの内容で上書きしますか？")) return
      }
      $("bodyInput").value = tpl.body
      if (tpl.defaultSpaceId && state.spaces.some((s) => s.id === tpl.defaultSpaceId)) {
        $("spaceInput").value = tpl.defaultSpaceId
      }
      if (tpl.defaultDocType) {
        $("docTypeInput").value = tpl.defaultDocType
      }
      showToast(`テンプレート「${tpl.name}」を反映しました`)
    })

    $("cancelEditBtn").addEventListener("click", () => {
      if (!window.confirm("ページの編集をキャンセルしますか？未保存の変更は破棄されます。")) return
      resetDocForm()
      showToast("編集をキャンセルしました")
    })

    $("clearFormBtn").addEventListener("click", () => {
      if (!window.confirm("入力中の内容をクリアしますか？")) return
      resetDocForm()
    })

    $("docForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = $("titleInput").value.trim()
      const spaceId = $("spaceInput").value
      const docType = $("docTypeInput").value
      const status = $("statusInput").value
      const author = $("authorInput").value.trim()
      const parentRef = $("parentRefInput").value.trim()
      const labels = parseLabels($("labelsInput").value)
      const revisionNote = $("revisionNoteInput").value.trim()
      const body = $("bodyInput").value.trim()

      if (!title || !author || !body) {
        showToast("タイトル・作成者・本文は必須項目です")
        return
      }

      const editingId = $("docIdInput").value
      const today = todayStr()

      if (editingId) {
        const target = state.docs.find((d) => d.id === editingId)
        if (target) {
          target.title = title
          target.spaceId = spaceId
          target.docType = docType
          target.status = status
          target.author = author
          target.parentRef = parentRef
          target.labels = labels
          target.version = (Number(target.version) || 1) + 1
          target.revisionNote = revisionNote || "内容を改訂"
          target.body = body
          target.updatedAt = today
          target.revisions = [
            {
              version: target.version,
              updatedAt: today,
              author,
              note: target.revisionNote,
            },
            ...(target.revisions || []),
          ]
        }
        showToast(`「${title}」を v${target ? target.version : ""} として更新しました`)
      } else {
        const note = revisionNote || "初版作成"
        state.docs.unshift({
          id: generateId("CONF"),
          title,
          spaceId,
          docType,
          status,
          author,
          parentRef,
          labels,
          version: 1,
          revisionNote: note,
          body,
          createdAt: today,
          updatedAt: today,
          revisions: [
            {
              version: 1,
              updatedAt: today,
              author,
              note,
            },
          ],
        })
        showToast(`新規ページ「${title}」を作成しました`)
      }

      persistState()
      resetDocForm()
      renderAll()
      switchTab("list")
    })

    // Tab 3: Space Master CRUD
    $("spaceMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      if (action === "edit-space") {
        startEditSpace(id)
      } else if (action === "delete-space") {
        const target = state.spaces.find((s) => s.id === id)
        if (!target) return
        const linkedCount = state.docs.filter((d) => d.spaceId === id).length
        const msg =
          linkedCount > 0
            ? `スペース「${target.name}」を削除しますか？（配下の${linkedCount}件は未分類スペース扱いになります）`
            : `スペース「${target.name}」を削除しますか？`
        if (!window.confirm(msg)) return
        state.spaces = state.spaces.filter((s) => s.id !== id)
        if ($("spaceEditId").value === id) resetSpaceForm()
        persistState()
        renderAll()
        showToast(`スペース「${target.name}」を削除しました`)
      }
    })

    $("cancelSpaceEditBtn").addEventListener("click", resetSpaceForm)

    $("spaceForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const key = $("spaceKeyInput").value.trim().toUpperCase()
      const name = $("spaceNameInput").value.trim()
      const description = $("spaceDescInput").value.trim()
      const accessScope = $("spaceScopeInput").value.trim()
      if (!key || !name) {
        showToast("スペースキーとスペース名を入力してください")
        return
      }
      const editingId = $("spaceEditId").value
      if (editingId) {
        const target = state.spaces.find((s) => s.id === editingId)
        if (target) {
          target.key = key
          target.name = name
          target.description = description
          target.accessScope = accessScope
        }
        showToast(`スペース「${name}」を更新しました`)
      } else {
        state.spaces.push({
          id: generateId("spc"),
          key,
          name,
          description,
          accessScope,
        })
        showToast(`スペース「${name}」を追加しました`)
      }
      persistState()
      resetSpaceForm()
      renderAll()
    })

    // Tab 3: Template Master CRUD
    $("templateMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      if (action === "edit-template") {
        startEditTemplate(id)
      } else if (action === "delete-template") {
        const target = state.templates.find((t) => t.id === id)
        if (!target) return
        if (!window.confirm(`テンプレート「${target.name}」を削除しますか？`)) return
        state.templates = state.templates.filter((t) => t.id !== id)
        if ($("templateEditId").value === id) resetTemplateForm()
        persistState()
        renderAll()
        showToast(`テンプレート「${target.name}」を削除しました`)
      }
    })

    $("cancelTemplateEditBtn").addEventListener("click", resetTemplateForm)

    $("templateForm").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("templateNameInput").value.trim()
      const defaultSpaceId = $("templateSpaceInput").value
      const defaultDocType = $("templateDocTypeInput").value
      const body = $("templateBodyInput").value.trim()
      if (!name || !body) {
        showToast("テンプレ名とひな形本文を入力してください")
        return
      }
      const editingId = $("templateEditId").value
      if (editingId) {
        const target = state.templates.find((t) => t.id === editingId)
        if (target) {
          target.name = name
          target.defaultSpaceId = defaultSpaceId
          target.defaultDocType = defaultDocType
          target.body = body
        }
        showToast(`テンプレート「${name}」を更新しました`)
      } else {
        state.templates.push({
          id: generateId("tpl"),
          name,
          defaultSpaceId,
          defaultDocType,
          body,
        })
        showToast(`テンプレート「${name}」を追加しました`)
      }
      persistState()
      resetTemplateForm()
      renderAll()
    })

    // Tab 4: Data Management
    $("exportCsvBtn").addEventListener("click", exportCsv)
    $("exportJsonBtn").addEventListener("click", exportJson)
    $("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (file) handleJsonImport(file)
      e.target.value = ""
    })
    $("reseedSampleBtn").addEventListener("click", reseedSampleData)
    $("resetAllBtn").addEventListener("click", resetAllData)
  }

  // Init
  bindEvents()
  renderAll()
  initFolderStorage()
})()
