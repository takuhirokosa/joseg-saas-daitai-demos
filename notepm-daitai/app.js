;(() => {
  "use strict"

  const STORAGE_KEY = "notepm_daitai_demo_v1"
  const FS_DB_NAME = "notepm_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directory"
  const FS_DATA_FILENAME = "notepm-wiki-data.json"
  const STATUS_LIST = ["公開中", "下書き", "要改訂"]

  function createSeedData() {
    const folders = [
      {
        id: "fld-onboarding",
        name: "入社・オンボーディング",
        description: "新入社員・中途入社者向けの初日手続き・環境構築マニュアル",
        accessScope: "全社公開（入社予定者へ事前共有可）",
      },
      {
        id: "fld-it",
        name: "情シス・IT運用",
        description: "PCキッティング、アカウント発行、セキュリティ対応手順",
        accessScope: "情シス・管理職・各部リーダー",
      },
      {
        id: "fld-sales-cs",
        name: "営業・CS業務",
        description: "商談引き継ぎ、見積作成、問い合わせ一次対応フロー",
        accessScope: "営業部・CS部・バックオフィス",
      },
      {
        id: "fld-backoffice",
        name: "総務・経理・労務",
        description: "経費精算、勤怠申請、請求書処理、備品発注ルール",
        accessScope: "全社公開（経理承認手順は担当者のみ）",
      },
    ]

    const templates = [
      {
        id: "tpl-sop",
        name: "標準業務手順書（SOP）",
        defaultFolderId: "fld-backoffice",
        body: [
          "■ 目的・対象者",
          "・この手順書が対象とする業務と担当者ロールを記載します。",
          "",
          "■ 事前準備",
          "・必要な権限・ツール・参照ファイルを記載します。",
          "",
          "■ 作業手順",
          "1. 申請内容・入力データを確認する",
          "2. 規定のシステムへ登録・更新する",
          "3. ダブルチェック後、関係者へ完了連絡する",
          "",
          "■ 完了確認チェックリスト",
          "[ ] 必須項目に漏れがないか",
          "[ ] 証跡・ログを規定フォルダへ保存したか",
          "",
          "■ 例外時のエスカレーション先",
          "・判断に迷う場合は部門リーダーへチャットで相談する。",
        ].join("\n"),
      },
      {
        id: "tpl-trouble",
        name: "障害・クレーム一次対応マニュアル",
        defaultFolderId: "fld-it",
        body: [
          "■ 発生時の初動（15分以内）",
          "1. 事象の発生時刻・影響ユーザー・再現条件をヒアリングする",
          "2. 緊急度（高・中・低）を判定し、関係チャンネルへ速報を投稿する",
          "",
          "■ 一次連絡テンプレート",
          "「ご連絡ありがとうございます。現在状況を確認しております。〇〇時までに進捗をご報告いたします。」",
          "",
          "■ 恒久対策・振り返り記録",
          "・原因分類、再発防止策、手順書への反映内容を記録する。",
        ].join("\n"),
      },
      {
        id: "tpl-onboarding",
        name: "新入社員オンボーディング手順",
        defaultFolderId: "fld-onboarding",
        body: [
          "■ 初日までに完了すること",
          "・貸与PCの初期ログインとパスコード設定",
          "・社内メール・チャット・勤怠ツールの動作確認",
          "",
          "■ 1週目の必読資料",
          "・就業規則・経費精算ルール",
          "・セキュリティガイドライン",
          "",
          "■ 質問窓口",
          "・PC／アカウント関連：情シス窓口",
          "・勤怠／労務関連：総務・人事窓口",
        ].join("\n"),
      },
    ]

    const manuals = [
      {
        id: "WIKI-001",
        title: "新入社員のPCセットアップ＆アカウント発行手順",
        folderId: "fld-it",
        status: "公開中",
        author: "佐藤 健一",
        tags: ["情シス", "新入社員", "アカウント"],
        version: 3,
        revisionNote: "2FA必須化に伴い初期ログイン確認手順を追記",
        body: [
          "■ 目的",
          "入社初日にスムーズに業務開始できるよう、貸与PCのキッティングと各種SaaSアカウント発行を標準化する。",
          "",
          "■ 事前準備（入社5営業日前まで）",
          "1. 人事からの入社連絡票で氏名・所属部署・雇用形態を確認する。",
          "2. 在庫PCから割当端末を選び、資産管理台帳へ利用者名を登録する。",
          "",
          "■ 作業手順",
          "1. Google Workspace / Microsoft 365 のアカウントを発行し、初期パスワードを安全な方法で通知する。",
          "2. チャットツール・勤怠システム・社内Wikiの権限グループへ追加する。",
          "3. 端末のディスク暗号化（FileVault / BitLocker）とOS最新化を実施する。",
          "4. 入社当日のオリエンテーションで二要素認証（2FA）の登録完了を立ち会い確認する。",
        ].join("\n"),
        createdAt: "2026-01-12",
        updatedAt: "2026-03-18",
        revisions: [
          {
            version: 3,
            updatedAt: "2026-03-18",
            author: "佐藤 健一",
            note: "2FA必須化に伴い初期ログイン確認手順を追記",
          },
          {
            version: 2,
            updatedAt: "2026-02-10",
            author: "佐藤 健一",
            note: "資産管理台帳への登録ステップを事前準備へ移動",
          },
          {
            version: 1,
            updatedAt: "2026-01-12",
            author: "高橋 美咲",
            note: "初版作成",
          },
        ],
      },
      {
        id: "WIKI-002",
        title: "月次経費精算・領収書提出ルール（インボイス対応版）",
        folderId: "fld-backoffice",
        status: "公開中",
        author: "高橋 美咲",
        tags: ["経理", "経費精算", "月次"],
        version: 4,
        revisionNote: "電子帳簿保存法対応のPDFファイル命名規則を明確化",
        body: [
          "■ 提出締切",
          "毎月末日までの利用分を、翌月第3営業日の17:00までに申請すること。",
          "",
          "■ 領収書の必須記載事項",
          "1. 宛名（会社名フルネーム。「上様」は原則不可）",
          "2. 利用日・金額・但し書き（具体的な品目）",
          "3. 適格請求書発行事業者の登録番号（T＋13桁）",
          "",
          "■ 電子領収書のファイル命名規則",
          "YYYYMMDD_支払先名_金額.pdf（例：20260315_株式会社〇〇_11000.pdf）",
          "",
          "■ 承認・振込スケジュール",
          "上長承認 → 経理チェック → 翌月25日の給与と合算して振込。",
        ].join("\n"),
        createdAt: "2025-11-05",
        updatedAt: "2026-03-22",
        revisions: [
          {
            version: 4,
            updatedAt: "2026-03-22",
            author: "高橋 美咲",
            note: "電子帳簿保存法対応のPDFファイル命名規則を明確化",
          },
          {
            version: 3,
            updatedAt: "2026-02-01",
            author: "高橋 美咲",
            note: "インボイス登録番号の確認チェック項目を追加",
          },
          {
            version: 2,
            updatedAt: "2025-12-18",
            author: "高橋 美咲",
            note: "提出締切を翌月第3営業日に統一",
          },
          {
            version: 1,
            updatedAt: "2025-11-05",
            author: "高橋 美咲",
            note: "初版作成",
          },
        ],
      },
      {
        id: "WIKI-003",
        title: "お客様問い合わせ一次対応＆エスカレーション基準",
        folderId: "fld-sales-cs",
        status: "要改訂",
        author: "鈴木 翔太",
        tags: ["CS", "問い合わせ", "SLA"],
        version: 2,
        revisionNote: "新プラン追加に伴い営業時間外の緊急窓口連絡先を要見直し",
        body: [
          "■ 一次返信の目安（SLA）",
          "・平日9:30〜18:00の受信分：2時間以内に一次返信を行う。",
          "・障害報告やログイン不可などの重大事象：30分以内に一次返信＋開発へ連携。",
          "",
          "■ エスカレーション基準",
          "1. 仕様確認で回答に迷う場合：CSリーダーへチャット相談",
          "2. 不具合・システム障害の疑い：再現手順とスクショを添えて開発チャンネルへ起票",
          "3. 解約・返金・契約条件変更の要望：担当営業とマネージャーへ共有",
          "",
          "■ 改訂予定メモ",
          "※エンタープライズプラン向けの優先対応フローを追記予定。",
        ].join("\n"),
        createdAt: "2025-12-03",
        updatedAt: "2026-03-10",
        revisions: [
          {
            version: 2,
            updatedAt: "2026-03-10",
            author: "鈴木 翔太",
            note: "新プラン追加に伴い営業時間外の緊急窓口連絡先を要見直し",
          },
          {
            version: 1,
            updatedAt: "2025-12-03",
            author: "鈴木 翔太",
            note: "初版作成",
          },
        ],
      },
      {
        id: "WIKI-004",
        title: "入社初日〜1週目のオンボーディングチェックリスト",
        folderId: "fld-onboarding",
        status: "公開中",
        author: "田中 優子",
        tags: ["新入社員", "人事", "チェックリスト"],
        version: 2,
        revisionNote: "リモート入社者向けの郵送物受取確認項目を追加",
        body: [
          "■ 入社初日に実施すること",
          "[ ] 貸与PC・社員証・セキュリティカードの受領確認",
          "[ ] 全社チャットへの自己紹介投稿",
          "[ ] 勤怠システムでの打刻テスト・有給休暇ルール確認",
          "",
          "■ 入社3日目までに実施すること",
          "[ ] 情報セキュリティ研修スライドの閲覧",
          "[ ] 所属チームの定例ミーティングへ参加",
          "[ ] メンターとの1on1初回面談",
          "",
          "■ 1週目終了時の振り返り",
          "不明点や権限不足がないかをメンター・上長と15分で棚卸しする。",
        ].join("\n"),
        createdAt: "2026-01-20",
        updatedAt: "2026-03-05",
        revisions: [
          {
            version: 2,
            updatedAt: "2026-03-05",
            author: "田中 優子",
            note: "リモート入社者向けの郵送物受取確認項目を追加",
          },
          {
            version: 1,
            updatedAt: "2026-01-20",
            author: "田中 優子",
            note: "初版作成",
          },
        ],
      },
      {
        id: "WIKI-005",
        title: "受注案件のCS引き継ぎシート作成＆キックオフ手順",
        folderId: "fld-sales-cs",
        status: "公開中",
        author: "山本 大輔",
        tags: ["営業", "CS", "引き継ぎ"],
        version: 1,
        revisionNote: "初版作成（営業〜CS間の引き継ぎ漏れ防止のため標準化）",
        body: [
          "■ 引き継ぎのタイミング",
          "申込書受領から2営業日以内に営業担当が引き継ぎシートを作成し、CS担当へメンション連絡する。",
          "",
          "■ 引き継ぎシートの必須記載項目",
          "1. 導入目的・お客様が期待している成果指標（KPI）",
          "2. 決裁者・実務担当者・IT担当者の連絡先と役割",
          "3. 商談時に合意したスケジュール・特約事項・注意点",
          "",
          "■ キックオフMTGの進め方",
          "営業が同席して関係性を繋ぎ、初回設定の宿題と次回日程をその場で確定させる。",
        ].join("\n"),
        createdAt: "2026-02-14",
        updatedAt: "2026-02-14",
        revisions: [
          {
            version: 1,
            updatedAt: "2026-02-14",
            author: "山本 大輔",
            note: "初版作成（営業〜CS間の引き継ぎ漏れ防止のため標準化）",
          },
        ],
      },
      {
        id: "WIKI-006",
        title: "退職者アカウント停止・貸与PC回収フロー（改定案）",
        folderId: "fld-it",
        status: "下書き",
        author: "佐藤 健一",
        tags: ["情シス", "セキュリティ", "退職手続き"],
        version: 1,
        revisionNote: "最終出社日18時での自動停止手順ドラフト作成",
        body: [
          "■ 目的",
          "退職時の情報漏えい・不正アクセス・備品未回収を防ぐためのチェック手順。",
          "",
          "■ 最終出社日当日（18:00まで）",
          "1. IdP / Google Workspace / チャット / VPNのログインを即時停止する。",
          "2. 共有ドライブ・顧客データの引き継ぎ先オーナーを部門長へ移管する。",
          "",
          "■ 貸与物回収（最終出社日から3営業日以内）",
          "・貸与PC本体、ACアダプタ、社員証、入館カードの返却を確認し台帳を更新する。",
          "・端末のデータ消去完了ログを保存する。",
        ].join("\n"),
        createdAt: "2026-03-25",
        updatedAt: "2026-03-25",
        revisions: [
          {
            version: 1,
            updatedAt: "2026-03-25",
            author: "佐藤 健一",
            note: "最終出社日18時での自動停止手順ドラフト作成",
          },
        ],
      },
    ]

    return {
      schemaVersion: 1,
      folders,
      templates,
      manuals,
    }
  }

  let state = {
    schemaVersion: 1,
    folders: [],
    templates: [],
    manuals: [],
  }

  let activeTab = "list"
  let filters = {
    query: "",
    folderId: "",
    status: "",
    tag: "",
  }

  let directoryHandle = null
  let fsConnected = false
  let fsNeedsReconnect = false
  let toastTimer = null

  // DOM helpers
  const $ = (id) => document.getElementById(id)

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function todayIso() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function showToast(message) {
    const toast = $("toast")
    if (!toast) return
    toast.textContent = message
    toast.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden")
    }, 3200)
  }

  function normalizeTags(raw) {
    if (Array.isArray(raw)) {
      return raw
        .map((t) => String(t).trim())
        .filter((t, idx, arr) => t.length > 0 && arr.indexOf(t) === idx)
    }
    return String(raw || "")
      .split(/[,、\n]/)
      .map((t) => t.trim())
      .filter((t, idx, arr) => t.length > 0 && arr.indexOf(t) === idx)
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== "object") return null
    if (
      !Array.isArray(raw.manuals) ||
      !Array.isArray(raw.folders) ||
      !Array.isArray(raw.templates)
    ) {
      return null
    }

    const folders = raw.folders
      .filter((f) => f && typeof f === "object" && String(f.name || "").trim())
      .map((f, idx) => ({
        id: String(f.id || `fld-${Date.now()}-${idx}`),
        name: String(f.name).trim(),
        description: String(f.description || "").trim(),
        accessScope: String(f.accessScope || "").trim(),
      }))

    const templates = raw.templates
      .filter((t) => t && typeof t === "object" && String(t.name || "").trim())
      .map((t, idx) => ({
        id: String(t.id || `tpl-${Date.now()}-${idx}`),
        name: String(t.name).trim(),
        defaultFolderId: String(t.defaultFolderId || ""),
        body: String(t.body || ""),
      }))

    const manuals = raw.manuals
      .filter((m) => m && typeof m === "object" && String(m.title || "").trim())
      .map((m, idx) => {
        const status = STATUS_LIST.includes(m.status) ? m.status : "下書き"
        const version = Math.max(1, Number(m.version) || 1)
        const updatedAt = String(m.updatedAt || todayIso())
        const createdAt = String(m.createdAt || updatedAt)
        const author = String(m.author || "担当者未設定").trim()
        const revisionNote = String(m.revisionNote || "").trim()
        const revisions =
          Array.isArray(m.revisions) && m.revisions.length > 0
            ? m.revisions.map((r, rIdx) => ({
                version: Math.max(1, Number(r.version) || version - rIdx),
                updatedAt: String(r.updatedAt || updatedAt),
                author: String(r.author || author),
                note: String(r.note || "内容更新"),
              }))
            : [
                {
                  version,
                  updatedAt,
                  author,
                  note: revisionNote || "初版作成",
                },
              ]

        return {
          id: String(m.id || `WIKI-${String(idx + 1).padStart(3, "0")}`),
          title: String(m.title).trim(),
          folderId: String(m.folderId || ""),
          status,
          author,
          tags: normalizeTags(m.tags),
          version,
          revisionNote,
          body: String(m.body || ""),
          createdAt,
          updatedAt,
          revisions,
        }
      })

    return {
      schemaVersion: 1,
      folders,
      templates,
      manuals,
    }
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = sanitizeState(JSON.parse(saved))
        if (parsed) {
          state = parsed
          return
        }
      }
    } catch {
      // Fallback to seed data
    }
    state = createSeedData()
    saveToLocalStorage()
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors in restricted environments
    }
  }

  // IndexedDB helpers for File System Access API directory handle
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

  async function saveDirectoryHandleToDb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Non-fatal
    }
  }

  async function loadDirectoryHandleFromDb() {
    try {
      const db = await openHandleDb()
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readonly")
        const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearDirectoryHandleFromDb() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Non-fatal
    }
  }

  function isFsApiSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function writeStateToDirectory(handle) {
    if (!handle) return false
    try {
      const fileHandle = await handle.getFileHandle(FS_DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      return true
    } catch {
      return false
    }
  }

  async function readStateFromDirectory(handle) {
    if (!handle) return null
    try {
      const fileHandle = await handle.getFileHandle(FS_DATA_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      return sanitizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  async function persistState() {
    saveToLocalStorage()
    if (directoryHandle && fsConnected) {
      const ok = await writeStateToDirectory(directoryHandle)
      if (!ok) {
        fsConnected = false
        fsNeedsReconnect = true
        updateStorageUi()
        showToast("フォルダへの自動保存に失敗したため、ブラウザ内保存へ切り替えました。")
      }
    }
  }

  function updateStorageUi() {
    const bar = $("storageBar")
    const statusText = $("storageStatusText")
    const dataStatus = $("dataFolderStatus")
    const quickPick = $("quickPickFolderBtn")
    const quickReconnect = $("quickReconnectFolderBtn")
    const pickBtn = $("pickFolderBtn")
    const reconnectBtn = $("reconnectFolderBtn")
    const disconnectBtn = $("disconnectFolderBtn")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!isFsApiSupported()) {
      statusText.textContent =
        "保存モード: ブラウザ内保存（localStorage／このブラウザはフォルダ自動保存非対応）"
      dataStatus.textContent =
        "現在の保存先：ブラウザ内保存（localStorage／お使いのブラウザは File System Access API 非対応です）"
      quickPick.classList.add("hidden")
      quickReconnect.classList.add("hidden")
      pickBtn.disabled = true
      pickBtn.textContent = "このブラウザは非対応です"
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.add("hidden")
      return
    }

    pickBtn.disabled = false
    pickBtn.textContent = "保存先フォルダを選ぶ"

    if (directoryHandle && fsConnected) {
      bar.classList.add("is-connected")
      const label = `${directoryHandle.name} / ${FS_DATA_FILENAME}`
      statusText.textContent = `フォルダ自動保存 接続中（${label}）`
      dataStatus.textContent = `現在の保存先：ローカルフォルダ自動保存（${label}）＋ ブラウザ内バックアップ`
      quickPick.classList.add("hidden")
      quickReconnect.classList.add("hidden")
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.remove("hidden")
    } else if (directoryHandle && fsNeedsReconnect) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `フォルダ再接続待ち（前回のフォルダ: ${directoryHandle.name}）`
      dataStatus.textContent = `現在の保存先：ブラウザ内保存（前回のフォルダ「${directoryHandle.name}」へ再接続できます）`
      quickPick.classList.remove("hidden")
      quickReconnect.classList.remove("hidden")
      reconnectBtn.classList.remove("hidden")
      disconnectBtn.classList.remove("hidden")
    } else {
      statusText.textContent = "保存モード: ブラウザ内保存（localStorage）"
      dataStatus.textContent = "現在の保存先：ブラウザ内保存（localStorage）"
      quickPick.classList.remove("hidden")
      quickReconnect.classList.add("hidden")
      reconnectBtn.classList.add("hidden")
      disconnectBtn.classList.add("hidden")
    }
  }

  async function initDirectoryHandle() {
    if (!isFsApiSupported()) {
      updateStorageUi()
      return
    }
    const savedHandle = await loadDirectoryHandleFromDb()
    if (!savedHandle) {
      updateStorageUi()
      return
    }
    directoryHandle = savedHandle
    try {
      const perm = await savedHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        fsNeedsReconnect = false
        const diskState = await readStateFromDirectory(savedHandle)
        if (diskState) {
          state = diskState
          saveToLocalStorage()
          renderAll()
        }
      } else {
        fsConnected = false
        fsNeedsReconnect = true
      }
    } catch {
      fsConnected = false
      fsNeedsReconnect = true
    }
    updateStorageUi()
  }

  async function handlePickFolder() {
    if (!isFsApiSupported()) {
      showToast("お使いのブラウザはフォルダ自動保存に対応していません。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      directoryHandle = handle
      fsConnected = true
      fsNeedsReconnect = false
      await saveDirectoryHandleToDb(handle)

      const existing = await readStateFromDirectory(handle)
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダ内に「${FS_DATA_FILENAME}」が見つかりました。\nフォルダ内のデータを読み込みますか？（「キャンセル」を選ぶと現在の画面データでフォルダへ上書き保存します）`,
        )
        if (shouldLoad) {
          state = existing
          saveToLocalStorage()
          resetForm()
          resetFolderForm()
          resetTemplateForm()
          renderAll()
          updateStorageUi()
          showToast(`フォルダ「${handle.name}」のデータを読み込みました。`)
          return
        }
      }

      await writeStateToDirectory(handle)
      updateStorageUi()
      showToast(`フォルダ「${handle.name}」への自動保存を開始しました。`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択をキャンセルまたは失敗しました。")
    }
  }

  async function handleReconnectFolder() {
    if (!directoryHandle) return
    try {
      const perm = await directoryHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        fsNeedsReconnect = false
        await writeStateToDirectory(directoryHandle)
        updateStorageUi()
        showToast(`フォルダ「${directoryHandle.name}」へ再接続しました。`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした。")
      }
    } catch {
      showToast("フォルダの再接続に失敗しました。もう一度フォルダを選び直してください。")
    }
  }

  async function handleDisconnectFolder() {
    if (
      !window.confirm(
        "フォルダ自動保存の連携を解除しますか？（フォルダ内のファイル自体は削除されません）",
      )
    ) {
      return
    }
    directoryHandle = null
    fsConnected = false
    fsNeedsReconnect = false
    await clearDirectoryHandleFromDb()
    updateStorageUi()
    showToast("フォルダ連携を解除し、ブラウザ内保存へ切り替えました。")
  }

  // Domain helpers
  function getFolderById(folderId) {
    return state.folders.find((f) => f.id === folderId) || null
  }

  function getFolderName(folderId) {
    const folder = getFolderById(folderId)
    return folder ? folder.name : "未分類"
  }

  function getAllUniqueTags() {
    const set = new Set()
    state.manuals.forEach((m) => {
      ;(m.tags || []).forEach((t) => set.add(t))
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b, "ja"))
  }

  function generateNextManualId() {
    let maxNum = 0
    state.manuals.forEach((m) => {
      const match = /^WIKI-(\d+)$/.exec(m.id)
      if (match) {
        const n = Number(match[1])
        if (n > maxNum) maxNum = n
      }
    })
    return `WIKI-${String(maxNum + 1).padStart(3, "0")}`
  }

  function getStatusClass(status) {
    if (status === "公開中")
      return { card: "status-published", badge: "badge-published", dot: "#15803d" }
    if (status === "要改訂")
      return { card: "status-needs-revision", badge: "badge-needs-revision", dot: "#b45309" }
    return { card: "status-draft", badge: "badge-draft", dot: "#64748b" }
  }

  function getFilteredManuals() {
    const q = filters.query.trim().toLowerCase()
    return state.manuals
      .filter((m) => {
        if (filters.folderId) {
          if (filters.folderId === "__unassigned__") {
            if (getFolderById(m.folderId)) return false
          } else if (m.folderId !== filters.folderId) {
            return false
          }
        }
        if (filters.status && m.status !== filters.status) return false
        if (filters.tag && !(m.tags || []).includes(filters.tag)) return false
        if (q) {
          const folderName = getFolderName(m.folderId)
          const haystack = [
            m.id,
            m.title,
            m.body,
            m.author,
            m.revisionNote,
            folderName,
            ...(m.tags || []),
            ...(m.revisions || []).map((r) => `${r.note} ${r.author}`),
          ]
            .join(" ")
            .toLowerCase()
          if (!haystack.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (b.updatedAt !== a.updatedAt) return b.updatedAt.localeCompare(a.updatedAt)
        return b.id.localeCompare(a.id)
      })
  }

  // Tabs
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", isActive ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
  }

  // Rendering
  function renderKpis() {
    const total = state.manuals.length
    const published = state.manuals.filter((m) => m.status === "公開中").length
    const needsRevision = state.manuals.filter((m) => m.status === "要改訂").length
    const folderCount = state.folders.length

    $("kpiTotal").textContent = `${total} 件`
    $("kpiPublished").textContent = `${published} 件`
    $("kpiNeedsRevision").textContent = `${needsRevision} 件`
    $("kpiFolders").textContent = `${folderCount} 件`
  }

  function renderFilterOptions() {
    // Folder filter
    const folderFilter = $("folderFilter")
    const hasUnassigned = state.manuals.some((m) => !getFolderById(m.folderId))
    if (
      filters.folderId &&
      filters.folderId !== "__unassigned__" &&
      !getFolderById(filters.folderId)
    ) {
      filters.folderId = ""
    }
    if (filters.folderId === "__unassigned__" && !hasUnassigned) {
      filters.folderId = ""
    }

    const folderOptions = ['<option value="">すべてのフォルダ</option>']
    state.folders.forEach((f) => {
      folderOptions.push(`<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`)
    })
    if (hasUnassigned) {
      folderOptions.push('<option value="__unassigned__">未分類</option>')
    }
    folderFilter.innerHTML = folderOptions.join("")
    folderFilter.value = filters.folderId

    // Tag filter
    const tags = getAllUniqueTags()
    if (filters.tag && !tags.includes(filters.tag)) {
      filters.tag = ""
    }
    const tagFilter = $("tagFilter")
    const tagOptions = ['<option value="">すべてのタグ</option>']
    tags.forEach((t) => {
      tagOptions.push(`<option value="${escapeHtml(t)}">#${escapeHtml(t)}</option>`)
    })
    tagFilter.innerHTML = tagOptions.join("")
    tagFilter.value = filters.tag

    // Status filter
    $("statusFilter").value = filters.status

    // Status quick chips
    const counts = {
      "": state.manuals.length,
      公開中: state.manuals.filter((m) => m.status === "公開中").length,
      下書き: state.manuals.filter((m) => m.status === "下書き").length,
      要改訂: state.manuals.filter((m) => m.status === "要改訂").length,
    }
    const chipsHtml = [
      { value: "", label: "すべて", dot: "#0f766e" },
      { value: "公開中", label: "公開中", dot: "#15803d" },
      { value: "下書き", label: "下書き", dot: "#64748b" },
      { value: "要改訂", label: "要改訂", dot: "#b45309" },
    ]
      .map((item) => {
        const activeClass = filters.status === item.value ? " active" : ""
        return `<button type="button" class="chip-btn${activeClass}" data-chip-status="${escapeHtml(item.value)}"><span class="chip-dot" style="background:${item.dot}"></span>${escapeHtml(item.label)} (${counts[item.value]})</button>`
      })
      .join("")
    $("statusChips").innerHTML = chipsHtml
  }

  function renderManualList() {
    const container = $("manualList")
    const filtered = getFilteredManuals()
    $("listCountText").textContent = `${filtered.length} 件表示中（全 ${state.manuals.length} 件）`

    if (state.manuals.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>登録されているマニュアルはまだありません（0件）。</strong></p>
          <p>新しいマニュアルを作成するか、サンプルデータを再投入して動作をお試しください。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="create">＋ 新規マニュアルを作成</button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">サンプルデータを再投入</button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>条件に一致するマニュアルが見つかりませんでした。</strong></p>
          <p>検索キーワードや絞り込み条件を変更してお試しください。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-sm" data-empty-action="clear-filters">絞り込みをリセット</button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((m) => {
        const st = getStatusClass(m.status)
        const folderName = getFolderName(m.folderId)
        const revisionCount =
          Array.isArray(m.revisions) && m.revisions.length > 0 ? m.revisions.length : m.version
        const latestNote =
          m.revisionNote || (m.revisions && m.revisions[0] && m.revisions[0].note) || "更新メモなし"

        const tagsHtml =
          m.tags && m.tags.length > 0
            ? `<div class="record-tags">${m.tags
                .map(
                  (tag) =>
                    `<button type="button" class="tag-pill" data-tag-click="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`,
                )
                .join("")}</div>`
            : ""

        const revisionsHtml = (m.revisions || [])
          .map(
            (r) => `
              <li class="revision-item">
                <span class="revision-ver">v${escapeHtml(r.version)}</span>
                <span class="revision-meta">${escapeHtml(r.updatedAt)} / ${escapeHtml(r.author)}</span>
                <span>${escapeHtml(r.note)}</span>
              </li>
            `,
          )
          .join("")

        const statusOptions = STATUS_LIST.map(
          (s) =>
            `<option value="${escapeHtml(s)}"${m.status === s ? " selected" : ""}>${escapeHtml(s)}</option>`,
        ).join("")

        return `
          <article class="record-card ${st.card}" data-manual-id="${escapeHtml(m.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(m.id)}</div>
                <h3 class="record-title">${escapeHtml(m.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${st.badge}">${escapeHtml(m.status)}</span>
                <span class="badge badge-version">v${escapeHtml(m.version)}（改訂 ${escapeHtml(revisionCount)}回）</span>
                <span class="badge badge-folder">${escapeHtml(folderName)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">フォルダ</span>
                <span class="meta-value">${escapeHtml(folderName)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">作成・更新者</span>
                <span class="meta-value">${escapeHtml(m.author)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">最終更新日</span>
                <span class="meta-value">${escapeHtml(m.updatedAt)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">改訂回数</span>
                <span class="meta-value">v${escapeHtml(m.version)}（履歴 ${escapeHtml(revisionCount)}件）</span>
              </div>
            </div>

            ${tagsHtml}

            <div class="record-memo"><strong>最新更新メモ：</strong>${escapeHtml(latestNote)}</div>

            <details class="record-details">
              <summary>本文・更新履歴プレビュー（v${escapeHtml(m.version)} / 改訂 ${escapeHtml(revisionCount)}回）</summary>
              <div class="record-details-body">
                <div class="manual-body-preview">${escapeHtml(m.body)}</div>
                <div class="revision-history-title">更新履歴（新しい順）</div>
                <ul class="revision-list">${revisionsHtml}</ul>
              </div>
            </details>

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="quick-status-label" for="qs-${escapeHtml(m.id)}">ステータス変更</label>
                <select
                  id="qs-${escapeHtml(m.id)}"
                  class="quick-status-select"
                  data-quick-status="${escapeHtml(m.id)}"
                  aria-label="${escapeHtml(m.title)} のステータス"
                >
                  ${statusOptions}
                </select>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-manual="${escapeHtml(m.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-manual="${escapeHtml(m.id)}">削除</button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  function renderFormSelects() {
    // Folder select in manual form
    const folderInput = $("folderInput")
    const prevFolder = folderInput.value
    if (state.folders.length === 0) {
      folderInput.innerHTML = '<option value="">未分類（フォルダ未登録）</option>'
    } else {
      folderInput.innerHTML = state.folders
        .map((f) => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`)
        .join("")
      if (state.folders.some((f) => f.id === prevFolder)) {
        folderInput.value = prevFolder
      }
    }

    // Template select in manual form
    const templateSelect = $("templateSelect")
    const prevTpl = templateSelect.value
    const tplOptions = ['<option value="">テンプレートを選択してください</option>']
    state.templates.forEach((t) => {
      const fName = t.defaultFolderId ? `（${getFolderName(t.defaultFolderId)}）` : ""
      tplOptions.push(
        `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}${escapeHtml(fName)}</option>`,
      )
    })
    templateSelect.innerHTML = tplOptions.join("")
    if (state.templates.some((t) => t.id === prevTpl)) {
      templateSelect.value = prevTpl
    }

    // Default folder select in template master form
    const tplFolderInput = $("templateFolderInput")
    const prevTplFolder = tplFolderInput.value
    const tplFolderOpts = ['<option value="">指定なし</option>']
    state.folders.forEach((f) => {
      tplFolderOpts.push(`<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`)
    })
    tplFolderInput.innerHTML = tplFolderOpts.join("")
    if (state.folders.some((f) => f.id === prevTplFolder)) {
      tplFolderInput.value = prevTplFolder
    }
  }

  function renderMasterLists() {
    // Folders
    const folderList = $("folderMasterList")
    if (state.folders.length === 0) {
      folderList.innerHTML =
        '<div class="empty-state"><p>フォルダがまだ登録されていません（0件）。下のフォームから追加できます。</p></div>'
    } else {
      folderList.innerHTML = state.folders
        .map((f) => {
          const count = state.manuals.filter((m) => m.folderId === f.id).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-name-row">
                  <span class="master-name">${escapeHtml(f.name)}</span>
                  <span class="master-count">${count} 件</span>
                </div>
                ${f.description ? `<div class="master-desc">${escapeHtml(f.description)}</div>` : ""}
                ${f.accessScope ? `<div class="master-scope">閲覧範囲：${escapeHtml(f.accessScope)}</div>` : ""}
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-folder="${escapeHtml(f.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-folder="${escapeHtml(f.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }

    // Templates
    const tplList = $("templateMasterList")
    if (state.templates.length === 0) {
      tplList.innerHTML =
        '<div class="empty-state"><p>テンプレートがまだ登録されていません（0件）。下のフォームから追加できます。</p></div>'
    } else {
      tplList.innerHTML = state.templates
        .map((t) => {
          const folderLabel = t.defaultFolderId ? getFolderName(t.defaultFolderId) : "指定なし"
          const snippet = t.body.replace(/\s+/g, " ").slice(0, 64)
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-name-row">
                  <span class="master-name">${escapeHtml(t.name)}</span>
                  <span class="master-count">${escapeHtml(folderLabel)}</span>
                </div>
                <div class="master-desc">${escapeHtml(snippet)}${t.body.length > 64 ? "…" : ""}</div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-template="${escapeHtml(t.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-template="${escapeHtml(t.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }
  }

  function renderAll() {
    renderKpis()
    renderFilterOptions()
    renderManualList()
    renderFormSelects()
    renderMasterLists()
  }

  // Manual CRUD
  function resetForm() {
    $("manualIdInput").value = ""
    $("titleInput").value = ""
    if (state.folders.length > 0) {
      $("folderInput").value = state.folders[0].id
    } else {
      $("folderInput").value = ""
    }
    $("statusInput").value = "公開中"
    $("authorInput").value = ""
    $("tagsInput").value = ""
    $("revisionNoteInput").value = ""
    $("bodyInput").value = ""
    $("templateSelect").value = ""

    $("formHeading").textContent = "マニュアル新規作成"
    $("saveManualBtn").textContent = "マニュアルを保存する"
    $("editBanner").classList.add("hidden")
  }

  function startEditManual(manualId) {
    const manual = state.manuals.find((m) => m.id === manualId)
    if (!manual) return

    renderFormSelects()
    $("manualIdInput").value = manual.id
    $("titleInput").value = manual.title
    if (state.folders.some((f) => f.id === manual.folderId)) {
      $("folderInput").value = manual.folderId
    } else if (state.folders.length > 0) {
      $("folderInput").value = state.folders[0].id
    } else {
      $("folderInput").value = ""
    }
    $("statusInput").value = manual.status
    $("authorInput").value = manual.author
    $("tagsInput").value = (manual.tags || []).join(", ")
    $("revisionNoteInput").value = ""
    $("bodyInput").value = manual.body

    $("formHeading").textContent = `マニュアル編集（${manual.id}）`
    $("saveManualBtn").textContent = `v${manual.version + 1} として更新保存する`
    $("editBannerText").textContent =
      `編集中: ${manual.id}「${manual.title}」（現在 v${manual.version} → 保存すると v${manual.version + 1} に自動更新）`
    $("editBanner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleSaveManual(e) {
    e.preventDefault()
    const editingId = $("manualIdInput").value.trim()
    const title = $("titleInput").value.trim()
    const folderId = $("folderInput").value
    const status = STATUS_LIST.includes($("statusInput").value) ? $("statusInput").value : "公開中"
    const author = $("authorInput").value.trim()
    const tags = normalizeTags($("tagsInput").value)
    const revisionNote = $("revisionNoteInput").value.trim()
    const body = $("bodyInput").value.trim()

    if (!title) {
      showToast("タイトルを入力してください。")
      $("titleInput").focus()
      return
    }
    if (!author) {
      showToast("作成・更新者を入力してください。")
      $("authorInput").focus()
      return
    }
    if (!body) {
      showToast("本文を入力してください。")
      $("bodyInput").focus()
      return
    }

    const today = todayIso()

    if (editingId) {
      const idx = state.manuals.findIndex((m) => m.id === editingId)
      if (idx === -1) {
        resetForm()
        showToast("編集対象のマニュアルが見つかりませんでした。")
        return
      }
      const existing = state.manuals[idx]
      const nextVersion = (Number(existing.version) || 1) + 1
      const noteText = revisionNote || "内容更新"
      const nextRevisions = [
        {
          version: nextVersion,
          updatedAt: today,
          author,
          note: noteText,
        },
        ...(Array.isArray(existing.revisions) ? existing.revisions : []),
      ]

      state.manuals[idx] = {
        ...existing,
        title,
        folderId,
        status,
        author,
        tags,
        version: nextVersion,
        revisionNote: noteText,
        body,
        updatedAt: today,
        revisions: nextRevisions,
      }

      await persistState()
      resetForm()
      renderAll()
      switchTab("list")
      showToast(`「${title}」を v${nextVersion} として更新しました。`)
    } else {
      const newId = generateNextManualId()
      const noteText = revisionNote || "初版作成"
      state.manuals.unshift({
        id: newId,
        title,
        folderId,
        status,
        author,
        tags,
        version: 1,
        revisionNote: noteText,
        body,
        createdAt: today,
        updatedAt: today,
        revisions: [
          {
            version: 1,
            updatedAt: today,
            author,
            note: noteText,
          },
        ],
      })

      await persistState()
      resetForm()
      renderAll()
      switchTab("list")
      showToast(`「${title}」（${newId} / v1）を作成しました。`)
    }
  }

  async function handleQuickStatusChange(manualId, nextStatus) {
    if (!STATUS_LIST.includes(nextStatus)) return
    const manual = state.manuals.find((m) => m.id === manualId)
    if (!manual || manual.status === nextStatus) return

    manual.status = nextStatus
    manual.updatedAt = todayIso()
    await persistState()
    renderAll()
    showToast(`「${manual.title}」のステータスを「${nextStatus}」に変更しました。`)
  }

  async function handleDeleteManual(manualId) {
    const manual = state.manuals.find((m) => m.id === manualId)
    if (!manual) return
    if (
      !window.confirm(
        `マニュアル「${manual.title}」（${manual.id}）を削除しますか？\nこの操作は取り消せません。`,
      )
    ) {
      return
    }

    state.manuals = state.manuals.filter((m) => m.id !== manualId)
    if ($("manualIdInput").value === manualId) {
      resetForm()
    }
    await persistState()
    renderAll()
    showToast(`「${manual.title}」を削除しました。`)
  }

  function handleApplyTemplate() {
    const tplId = $("templateSelect").value
    if (!tplId) {
      showToast("反映するテンプレートを選択してください。")
      return
    }
    const tpl = state.templates.find((t) => t.id === tplId)
    if (!tpl) return

    const currentBody = $("bodyInput").value.trim()
    if (currentBody) {
      const ok = window.confirm(
        `現在入力中の本文をテンプレート「${tpl.name}」の内容で置き換えますか？`,
      )
      if (!ok) return
    }

    $("bodyInput").value = tpl.body
    if (tpl.defaultFolderId && state.folders.some((f) => f.id === tpl.defaultFolderId)) {
      $("folderInput").value = tpl.defaultFolderId
    }
    showToast(`テンプレート「${tpl.name}」を反映しました。`)
  }

  // Folder Master CRUD
  function resetFolderForm() {
    $("folderEditId").value = ""
    $("folderNameInput").value = ""
    $("folderDescInput").value = ""
    $("folderScopeInput").value = ""
    $("folderFormHeading").textContent = "新しいフォルダを追加"
    $("saveFolderBtn").textContent = "フォルダを追加"
    $("cancelFolderEditBtn").classList.add("hidden")
  }

  function startEditFolder(folderId) {
    const folder = getFolderById(folderId)
    if (!folder) return
    $("folderEditId").value = folder.id
    $("folderNameInput").value = folder.name
    $("folderDescInput").value = folder.description
    $("folderScopeInput").value = folder.accessScope
    $("folderFormHeading").textContent = `フォルダを編集（${folder.name}）`
    $("saveFolderBtn").textContent = "変更を保存"
    $("cancelFolderEditBtn").classList.remove("hidden")
    $("folderNameInput").focus()
  }

  async function handleSaveFolder(e) {
    e.preventDefault()
    const editId = $("folderEditId").value.trim()
    const name = $("folderNameInput").value.trim()
    const description = $("folderDescInput").value.trim()
    const accessScope = $("folderScopeInput").value.trim()

    if (!name) {
      showToast("フォルダ名を入力してください。")
      $("folderNameInput").focus()
      return
    }

    if (editId) {
      const folder = getFolderById(editId)
      if (!folder) {
        resetFolderForm()
        return
      }
      folder.name = name
      folder.description = description
      folder.accessScope = accessScope
      await persistState()
      resetFolderForm()
      renderAll()
      showToast(`フォルダ「${name}」を更新しました。`)
    } else {
      const newFolder = {
        id: `fld-${Date.now()}`,
        name,
        description,
        accessScope,
      }
      state.folders.push(newFolder)
      await persistState()
      resetFolderForm()
      renderAll()
      showToast(`フォルダ「${name}」を追加しました。`)
    }
  }

  async function handleDeleteFolder(folderId) {
    const folder = getFolderById(folderId)
    if (!folder) return
    const linkedCount = state.manuals.filter((m) => m.folderId === folderId).length
    const msg =
      linkedCount > 0
        ? `フォルダ「${folder.name}」を削除しますか？\nこのフォルダに紐づく ${linkedCount} 件のマニュアルは「未分類」として残ります。`
        : `フォルダ「${folder.name}」を削除しますか？`

    if (!window.confirm(msg)) return

    state.folders = state.folders.filter((f) => f.id !== folderId)
    state.manuals.forEach((m) => {
      if (m.folderId === folderId) m.folderId = ""
    })
    state.templates.forEach((t) => {
      if (t.defaultFolderId === folderId) t.defaultFolderId = ""
    })
    if ($("folderEditId").value === folderId) {
      resetFolderForm()
    }
    if (filters.folderId === folderId) {
      filters.folderId = ""
    }

    await persistState()
    renderAll()
    showToast(`フォルダ「${folder.name}」を削除しました。`)
  }

  // Template Master CRUD
  function resetTemplateForm() {
    $("templateEditId").value = ""
    $("templateNameInput").value = ""
    $("templateFolderInput").value = ""
    $("templateBodyInput").value = ""
    $("templateFormHeading").textContent = "新しいテンプレートを追加"
    $("saveTemplateBtn").textContent = "テンプレートを追加"
    $("cancelTemplateEditBtn").classList.add("hidden")
  }

  function startEditTemplate(templateId) {
    const tpl = state.templates.find((t) => t.id === templateId)
    if (!tpl) return
    renderFormSelects()
    $("templateEditId").value = tpl.id
    $("templateNameInput").value = tpl.name
    $("templateFolderInput").value = state.folders.some((f) => f.id === tpl.defaultFolderId)
      ? tpl.defaultFolderId
      : ""
    $("templateBodyInput").value = tpl.body
    $("templateFormHeading").textContent = `テンプレートを編集（${tpl.name}）`
    $("saveTemplateBtn").textContent = "変更を保存"
    $("cancelTemplateEditBtn").classList.remove("hidden")
    $("templateNameInput").focus()
  }

  async function handleSaveTemplate(e) {
    e.preventDefault()
    const editId = $("templateEditId").value.trim()
    const name = $("templateNameInput").value.trim()
    const defaultFolderId = $("templateFolderInput").value
    const body = $("templateBodyInput").value.trim()

    if (!name) {
      showToast("テンプレ名を入力してください。")
      $("templateNameInput").focus()
      return
    }
    if (!body) {
      showToast("ひな形本文を入力してください。")
      $("templateBodyInput").focus()
      return
    }

    if (editId) {
      const tpl = state.templates.find((t) => t.id === editId)
      if (!tpl) {
        resetTemplateForm()
        return
      }
      tpl.name = name
      tpl.defaultFolderId = defaultFolderId
      tpl.body = body
      await persistState()
      resetTemplateForm()
      renderAll()
      showToast(`テンプレート「${name}」を更新しました。`)
    } else {
      state.templates.push({
        id: `tpl-${Date.now()}`,
        name,
        defaultFolderId,
        body,
      })
      await persistState()
      resetTemplateForm()
      renderAll()
      showToast(`テンプレート「${name}」を追加しました。`)
    }
  }

  async function handleDeleteTemplate(templateId) {
    const tpl = state.templates.find((t) => t.id === templateId)
    if (!tpl) return
    if (!window.confirm(`テンプレート「${tpl.name}」を削除しますか？`)) return

    state.templates = state.templates.filter((t) => t.id !== templateId)
    if ($("templateEditId").value === templateId) {
      resetTemplateForm()
    }
    await persistState()
    renderAll()
    showToast(`テンプレート「${tpl.name}」を削除しました。`)
  }

  // Export / Import / Reseed / Reset
  function csvCell(value) {
    const str = String(value == null ? "" : value).replace(/\r\n/g, "\n")
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function handleExportCsv() {
    const headers = [
      "マニュアルID",
      "タイトル",
      "フォルダ",
      "ステータス",
      "バージョン",
      "改訂回数",
      "作成・更新者",
      "タグ",
      "作成日",
      "最終更新日",
      "最新更新メモ",
      "本文",
    ]
    const rows = state.manuals.map((m) => [
      m.id,
      m.title,
      getFolderName(m.folderId),
      m.status,
      `v${m.version}`,
      Array.isArray(m.revisions) ? m.revisions.length : m.version,
      m.author,
      (m.tags || []).join(" / "),
      m.createdAt,
      m.updatedAt,
      m.revisionNote,
      m.body,
    ])

    const csvText = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")
    const blob = new Blob(["\uFEFF" + csvText], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `notepm-wiki-manuals-${todayIso()}.csv`)
    showToast(`UTF-8 BOM付きCSV（${state.manuals.length} 件）を書き出しました。`)
  }

  function handleExportJson() {
    const payload = {
      ...state,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    downloadBlob(blob, `notepm-wiki-backup-${todayIso()}.json`)
    showToast("JSONバックアップを書き出しました。")
  }

  async function handleImportJson(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = ""
    if (!file) return

    try {
      const text = await file.text()
      const parsed = sanitizeState(JSON.parse(text))
      if (!parsed) {
        showToast("JSONファイルの形式が正しくありません。")
        return
      }

      const ok = window.confirm(
        `選択したJSONバックアップ（マニュアル ${parsed.manuals.length}件・フォルダ ${parsed.folders.length}件・テンプレート ${parsed.templates.length}件）で現在のデータを上書き復元しますか？`,
      )
      if (!ok) return

      state = parsed
      filters = { query: "", folderId: "", status: "", tag: "" }
      $("searchInput").value = ""
      resetForm()
      resetFolderForm()
      resetTemplateForm()
      await persistState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました。")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。")
    }
  }

  async function handleReseedSample() {
    if (
      !window.confirm(
        "現在のデータを上書きして、初期サンプル（マニュアル6件・フォルダ4件・テンプレート3件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSeedData()
    filters = { query: "", folderId: "", status: "", tag: "" }
    $("searchInput").value = ""
    resetForm()
    resetFolderForm()
    resetTemplateForm()
    await persistState()
    renderAll()
    showToast("初期サンプルデータを再投入しました。")
  }

  async function handleResetAll() {
    if (
      !window.confirm(
        "すべてのマニュアル・フォルダ・テンプレートを完全に削除して0件に初期化しますか？\nこの操作は取り消せません。",
      )
    ) {
      return
    }
    state = {
      schemaVersion: 1,
      folders: [],
      templates: [],
      manuals: [],
    }
    filters = { query: "", folderId: "", status: "", tag: "" }
    $("searchInput").value = ""
    resetForm()
    resetFolderForm()
    resetTemplateForm()
    await persistState()
    renderAll()
    showToast("全データを初期化しました（0件）。")
  }

  // Event binding
  function bindEvents() {
    // Tab navigation
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header & storage bar quick actions
    $("headerNewBtn").addEventListener("click", () => {
      resetForm()
      switchTab("form")
      $("titleInput").focus()
    })
    $("quickPickFolderBtn").addEventListener("click", handlePickFolder)
    $("quickReconnectFolderBtn").addEventListener("click", handleReconnectFolder)
    $("quickDataTabBtn").addEventListener("click", () => switchTab("data"))

    // Filter controls
    $("searchInput").addEventListener("input", (e) => {
      filters.query = e.target.value
      renderManualList()
    })
    $("folderFilter").addEventListener("change", (e) => {
      filters.folderId = e.target.value
      renderManualList()
    })
    $("statusFilter").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderFilterOptions()
      renderManualList()
    })
    $("tagFilter").addEventListener("change", (e) => {
      filters.tag = e.target.value
      renderManualList()
    })
    $("resetFilterBtn").addEventListener("click", () => {
      filters = { query: "", folderId: "", status: "", tag: "" }
      $("searchInput").value = ""
      renderFilterOptions()
      renderManualList()
    })

    $("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      renderFilterOptions()
      renderManualList()
    })

    // Manual list delegation
    $("manualList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-manual]")
      if (editBtn) {
        startEditManual(editBtn.dataset.editManual)
        return
      }

      const deleteBtn = e.target.closest("[data-delete-manual]")
      if (deleteBtn) {
        handleDeleteManual(deleteBtn.dataset.deleteManual)
        return
      }

      const tagBtn = e.target.closest("[data-tag-click]")
      if (tagBtn) {
        filters.tag = tagBtn.dataset.tagClick
        renderFilterOptions()
        renderManualList()
        showToast(`タグ「#${filters.tag}」で絞り込みました。`)
        return
      }

      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const action = emptyBtn.dataset.emptyAction
        if (action === "create") {
          resetForm()
          switchTab("form")
          $("titleInput").focus()
        } else if (action === "reseed") {
          handleReseedSample()
        } else if (action === "clear-filters") {
          filters = { query: "", folderId: "", status: "", tag: "" }
          $("searchInput").value = ""
          renderFilterOptions()
          renderManualList()
        }
      }
    })

    $("manualList").addEventListener("change", (e) => {
      const select = e.target.closest("[data-quick-status]")
      if (!select) return
      handleQuickStatusChange(select.dataset.quickStatus, select.value)
    })

    // Manual form
    $("manualForm").addEventListener("submit", handleSaveManual)
    $("cancelEditBtn").addEventListener("click", () => {
      resetForm()
      showToast("編集をキャンセルしました。")
    })
    $("clearFormBtn").addEventListener("click", () => {
      resetForm()
      showToast("入力フォームをクリアしました。")
    })
    $("applyTemplateBtn").addEventListener("click", handleApplyTemplate)

    // Master: folders
    $("folderForm").addEventListener("submit", handleSaveFolder)
    $("cancelFolderEditBtn").addEventListener("click", resetFolderForm)
    $("folderMasterList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-folder]")
      if (editBtn) {
        startEditFolder(editBtn.dataset.editFolder)
        return
      }
      const delBtn = e.target.closest("[data-delete-folder]")
      if (delBtn) {
        handleDeleteFolder(delBtn.dataset.deleteFolder)
      }
    })

    // Master: templates
    $("templateForm").addEventListener("submit", handleSaveTemplate)
    $("cancelTemplateEditBtn").addEventListener("click", resetTemplateForm)
    $("templateMasterList").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-template]")
      if (editBtn) {
        startEditTemplate(editBtn.dataset.editTemplate)
        return
      }
      const delBtn = e.target.closest("[data-delete-template]")
      if (delBtn) {
        handleDeleteTemplate(delBtn.dataset.deleteTemplate)
      }
    })

    // Data management
    $("pickFolderBtn").addEventListener("click", handlePickFolder)
    $("reconnectFolderBtn").addEventListener("click", handleReconnectFolder)
    $("disconnectFolderBtn").addEventListener("click", handleDisconnectFolder)
    $("exportCsvBtn").addEventListener("click", handleExportCsv)
    $("exportJsonBtn").addEventListener("click", handleExportJson)
    $("importJsonInput").addEventListener("change", handleImportJson)
    $("reseedSampleBtn").addEventListener("click", handleReseedSample)
    $("resetAllBtn").addEventListener("click", handleResetAll)
  }

  function init() {
    loadInitialState()
    bindEvents()
    renderAll()
    resetForm()
    initDirectoryHandle()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
