;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_formbridge_daitai_v1"
  const FS_DB_NAME = "formbridge-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "formbridge-daitai-data.json"

  const FORM_STATUS_META = {
    published: { label: "公開中", badgeClass: "badge-published" },
    draft: { label: "下書き", badgeClass: "badge-draft" },
    closed: { label: "受付停止", badgeClass: "badge-closed" },
  }

  const RESPONSE_STATUS_META = {
    new: { label: "未対応", badgeClass: "badge-new" },
    in_progress: { label: "対応中", badgeClass: "badge-in_progress" },
    done: { label: "完了", badgeClass: "badge-done" },
    hold: { label: "保留", badgeClass: "badge-hold" },
  }

  const FIELD_TYPES = [
    { value: "text", label: "1行テキスト" },
    { value: "email", label: "メールアドレス" },
    { value: "number", label: "数値" },
    { value: "select", label: "ドロップダウン" },
    { value: "radio", label: "ラジオボタン" },
    { value: "textarea", label: "複数行テキスト" },
  ]

  function createSampleForms() {
    const today = new Date().toISOString().slice(0, 10)
    return [
      {
        id: "fb-1",
        title: "法人向け導入相談・見積依頼フォーム",
        category: "営業・リード獲得",
        status: "published",
        owner: "営業企画部・佐藤",
        targetApp: "kintone：案件管理アプリ",
        description:
          "問い合わせ種別に応じて、見積希望時期や想定ユーザー数の質問が自動で切り替わる条件分岐フォームです。",
        updatedAt: today,
        fields: [
          {
            id: "f1",
            label: "貴社名",
            type: "text",
            required: true,
            placeholder: "例：株式会社東海ロジスティクス",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "f2",
            label: "ご担当者名",
            type: "text",
            required: true,
            placeholder: "例：山田 太郎",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "f3",
            label: "メールアドレス",
            type: "email",
            required: true,
            placeholder: "yamada@example.co.jp",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "f4",
            label: "お問い合わせ種別",
            type: "radio",
            required: true,
            placeholder: "",
            options: ["見積依頼", "製品デモ希望", "資料請求のみ"],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "f5",
            label: "想定利用人数（見積依頼時のみ表示）",
            type: "select",
            required: true,
            placeholder: "",
            options: ["10名未満", "10〜49名", "50〜199名", "200名以上"],
            conditionFieldId: "f4",
            conditionValue: "見積依頼",
          },
          {
            id: "f6",
            label: "希望導入時期（見積依頼時のみ表示）",
            type: "select",
            required: false,
            placeholder: "",
            options: ["1ヶ月以内", "3ヶ月以内", "半年以内", "情報収集中"],
            conditionFieldId: "f4",
            conditionValue: "見積依頼",
          },
          {
            id: "f7",
            label: "デモ希望日時・ご要望（製品デモ希望時のみ表示）",
            type: "textarea",
            required: true,
            placeholder: "第1〜第3希望日時や確認したい業務フローをご記入ください",
            options: [],
            conditionFieldId: "f4",
            conditionValue: "製品デモ希望",
          },
        ],
      },
      {
        id: "fb-2",
        title: "展示会・セミナー参加申込フォーム",
        category: "マーケティング",
        status: "published",
        owner: "広報マーケ・鈴木",
        targetApp: "kintone：セミナー参加者管理",
        description:
          "参加形式（会場参加／オンライン）に応じて、懇親会出欠や視聴環境の確認項目を出し分けます。",
        updatedAt: today,
        fields: [
          {
            id: "s1",
            label: "会社名・団体名",
            type: "text",
            required: true,
            placeholder: "例：株式会社中部精密工業",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "s2",
            label: "参加者氏名",
            type: "text",
            required: true,
            placeholder: "例：高橋 美咲",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "s3",
            label: "参加形式",
            type: "radio",
            required: true,
            placeholder: "",
            options: ["名古屋会場で参加", "オンライン視聴"],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "s4",
            label: "終了後の名刺交換会への参加（会場参加時のみ）",
            type: "select",
            required: true,
            placeholder: "",
            options: ["参加する", "参加しない"],
            conditionFieldId: "s3",
            conditionValue: "名古屋会場で参加",
          },
          {
            id: "s5",
            label: "事前質問・聞きたいテーマ",
            type: "textarea",
            required: false,
            placeholder: "当日取り上げてほしいテーマがあればご記入ください",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
        ],
      },
      {
        id: "fb-3",
        title: "取引先口座登録・インボイス番号申請フォーム",
        category: "経理・総務",
        status: "published",
        owner: "経理部・田中",
        targetApp: "kintone：取引先マスタ",
        description:
          "適格請求書発行事業者の登録有無に応じて、T番号入力欄を自動で表示・必須化します。",
        updatedAt: today,
        fields: [
          {
            id: "a1",
            label: "取引先正式名称",
            type: "text",
            required: true,
            placeholder: "例：株式会社三河システムズ",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "a2",
            label: "インボイス登録状況",
            type: "radio",
            required: true,
            placeholder: "",
            options: ["登録済み（課税事業者）", "未登録（免税事業者）"],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "a3",
            label: "適格請求書発行事業者登録番号（T＋13桁）",
            type: "text",
            required: true,
            placeholder: "例：T1234567890123",
            options: [],
            conditionFieldId: "a2",
            conditionValue: "登録済み（課税事業者）",
          },
          {
            id: "a4",
            label: "振込先銀行・支店・口座番号",
            type: "textarea",
            required: true,
            placeholder: "銀行名／支店名／普通・当座／口座番号／名義カナ",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
        ],
      },
      {
        id: "fb-4",
        title: "保守サポート・障害受付フォーム",
        category: "カスタマーサポート",
        status: "published",
        owner: "サポート課・伊藤",
        targetApp: "kintone：問い合わせチケット",
        description:
          "緊急度「業務停止（至急）」選択時のみ、折り返し電話番号の入力欄を表示して即時エスカレーションします。",
        updatedAt: today,
        fields: [
          {
            id: "c1",
            label: "ご契約社名",
            type: "text",
            required: true,
            placeholder: "例：大和フーズ株式会社",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "c2",
            label: "緊急度",
            type: "select",
            required: true,
            placeholder: "",
            options: ["通常質問", "一部機能エラー", "業務停止（至急）"],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "c3",
            label: "緊急連絡先電話番号（至急時のみ）",
            type: "text",
            required: true,
            placeholder: "例：052-000-1234",
            options: [],
            conditionFieldId: "c2",
            conditionValue: "業務停止（至急）",
          },
          {
            id: "c4",
            label: "発生事象の詳細",
            type: "textarea",
            required: true,
            placeholder: "エラーメッセージや発生時刻をご記入ください",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
        ],
      },
      {
        id: "fb-5",
        title: "中途採用エントリー＆カジュアル面談申込",
        category: "人事・採用",
        status: "draft",
        owner: "人事部・中村",
        targetApp: "kintone：採用候補者管理",
        description:
          "希望職種に応じて、ポートフォリオURL入力欄を出し分ける採用エントリーフォーム（公開前テスト中）。",
        updatedAt: today,
        fields: [
          {
            id: "r1",
            label: "氏名",
            type: "text",
            required: true,
            placeholder: "例：小林 健太",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "r2",
            label: "希望職種",
            type: "select",
            required: true,
            placeholder: "",
            options: ["Webエンジニア", "法人営業", "カスタマーサクセス"],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "r3",
            label: "GitHub / ポートフォリオURL（エンジニア希望時のみ）",
            type: "text",
            required: false,
            placeholder: "https://...",
            options: [],
            conditionFieldId: "r2",
            conditionValue: "Webエンジニア",
          },
        ],
      },
      {
        id: "fb-6",
        title: "2026年夏期キャンペーン特典申請フォーム",
        category: "販促キャンペーン",
        status: "closed",
        owner: "販売促進・渡辺",
        targetApp: "kintone：キャンペーン応募台帳",
        description: "応募期間終了のため受付停止中。過去回答データと対応履歴のみ保管しています。",
        updatedAt: today,
        fields: [
          {
            id: "p1",
            label: "購入店舗・法人名",
            type: "text",
            required: true,
            placeholder: "",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
          {
            id: "p2",
            label: "シリアル番号",
            type: "text",
            required: true,
            placeholder: "",
            options: [],
            conditionFieldId: "",
            conditionValue: "",
          },
        ],
      },
    ]
  }

  function createSampleResponses() {
    return [
      {
        id: "res-101",
        formId: "fb-1",
        submittedAt: "2026-12-06 09:42",
        respondentName: "株式会社東海ロジスティクス / 山田 太郎",
        respondentEmail: "yamada@tokai-logi.example.co.jp",
        status: "new",
        assignee: "佐藤",
        memo: "50名規模でのフォームブリッジ乗換相談。本日14時に初回ヒアリング電話予定。",
        answers: {
          貴社名: "株式会社東海ロジスティクス",
          ご担当者名: "山田 太郎",
          メールアドレス: "yamada@tokai-logi.example.co.jp",
          お問い合わせ種別: "見積依頼",
          "想定利用人数（見積依頼時のみ表示）": "50〜199名",
          "希望導入時期（見積依頼時のみ表示）": "3ヶ月以内",
        },
      },
      {
        id: "res-102",
        formId: "fb-1",
        submittedAt: "2026-12-05 16:18",
        respondentName: "名駅メディカル株式会社 / 佐々木 恵",
        respondentEmail: "sasaki@meieki-med.example.co.jp",
        status: "in_progress",
        assignee: "佐藤",
        memo: "条件分岐デモを12/8 11:00で確定。Zoomリンク送付済み。",
        answers: {
          貴社名: "名駅メディカル株式会社",
          ご担当者名: "佐々木 恵",
          メールアドレス: "sasaki@meieki-med.example.co.jp",
          お問い合わせ種別: "製品デモ希望",
          "デモ希望日時・ご要望（製品デモ希望時のみ表示）":
            "12/8(火) 11:00〜希望。問診票の分岐設定を確認したいです。",
        },
      },
      {
        id: "res-103",
        formId: "fb-2",
        submittedAt: "2026-12-05 11:05",
        respondentName: "株式会社中部精密工業 / 高橋 美咲",
        respondentEmail: "takahashi@chubu-seimitsu.example.co.jp",
        status: "done",
        assignee: "鈴木",
        memo: "受講票PDFと会場アクセス案内を送付完了。懇親会名簿へ追加済み。",
        answers: {
          "会社名・団体名": "株式会社中部精密工業",
          参加者氏名: "高橋 美咲",
          参加形式: "名古屋会場で参加",
          "終了後の名刺交換会への参加（会場参加時のみ）": "参加する",
          "事前質問・聞きたいテーマ": "社内申請フォームのペーパーレス化事例を聞きたいです。",
        },
      },
      {
        id: "res-104",
        formId: "fb-3",
        submittedAt: "2026-12-04 15:30",
        respondentName: "株式会社三河システムズ / 経理担当",
        respondentEmail: "keiri@mikawa-sys.example.co.jp",
        status: "done",
        assignee: "田中",
        memo: "国税庁インボイス公表サイトでT番号照合OK。会計マスタへ登録完了。",
        answers: {
          取引先正式名称: "株式会社三河システムズ",
          インボイス登録状況: "登録済み（課税事業者）",
          "適格請求書発行事業者登録番号（T＋13桁）": "T4180001029384",
          "振込先銀行・支店・口座番号": "三菱UFJ銀行 岡崎支店 普通 1234567 カ）ミカワシステムズ",
        },
      },
      {
        id: "res-105",
        formId: "fb-4",
        submittedAt: "2026-12-06 08:55",
        respondentName: "大和フーズ株式会社 / 情報システム部",
        respondentEmail: "sys@yamato-foods.example.co.jp",
        status: "new",
        assignee: "伊藤",
        memo: "至急案件。CSV取込時の文字コードエラー確認中。折り返し架電予定。",
        answers: {
          ご契約社名: "大和フーズ株式会社",
          緊急度: "業務停止（至急）",
          "緊急連絡先電話番号（至急時のみ）": "052-555-0192",
          発生事象の詳細: "朝の受注データCSVインポートでタイムアウトが発生しています。",
        },
      },
      {
        id: "res-106",
        formId: "fb-4",
        submittedAt: "2026-12-03 14:12",
        respondentName: "北陸建材商事株式会社 / 営業事務",
        respondentEmail: "jim@hokuriku-kenzai.example.co.jp",
        status: "hold",
        assignee: "伊藤",
        memo: "追加のエラー画面キャプチャ返信待ち。12/9にリマインド予定。",
        answers: {
          ご契約社名: "北陸建材商事株式会社",
          緊急度: "一部機能エラー",
          発生事象の詳細: "スマホ画面で添付ファイル選択ボタンが反応しにくい時があります。",
        },
      },
    ]
  }

  function createDefaultState() {
    const forms = createSampleForms()
    return {
      activeTab: "forms",
      forms,
      responses: createSampleResponses(),
      selectedBuilderFormId: forms[0].id,
      formFilters: {
        query: "",
        status: "all",
      },
      responseFilters: {
        formId: "all",
        status: "all",
        query: "",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let previewDraft = {}

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      const forms = Array.isArray(parsed.forms) ? parsed.forms : base.forms
      const responses = Array.isArray(parsed.responses) ? parsed.responses : base.responses
      const selectedBuilderFormId =
        parsed.selectedBuilderFormId && forms.some((f) => f.id === parsed.selectedBuilderFormId)
          ? parsed.selectedBuilderFormId
          : forms[0]
            ? forms[0].id
            : ""
      return {
        ...base,
        ...parsed,
        forms,
        responses,
        selectedBuilderFormId,
        formFilters: { ...base.formFilters, ...(parsed.formFilters || {}) },
        responseFilters: { ...base.responseFilters, ...(parsed.responseFilters || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB helpers for File System Access API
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
          if (parsed && Array.isArray(parsed.forms)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // File not yet created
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

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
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

  function nowStamp() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  // Folder connection handlers
  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ連携に失敗しました。")
      }
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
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
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存は継続します）")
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
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) {
      statusText += `（最終保存 ${lastSavedAt}）`
    }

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

    const connectBtn = document.getElementById("btn-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const reconnectBtn = document.getElementById("btn-reconnect-folder")
    if (reconnectBtn) reconnectBtn.addEventListener("click", reconnectFolder)
    const disconnectBtn = document.getElementById("btn-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)
  }

  function getFormById(formId) {
    return state.forms.find((f) => f.id === formId) || null
  }

  function getFormResponseCounts(formId) {
    let total = 0
    let unread = 0
    for (const r of state.responses) {
      if (r.formId === formId) {
        total += 1
        if (r.status === "new") unread += 1
      }
    }
    return { total, unread }
  }

  // Modal helpers
  function openModal(html) {
    const root = document.getElementById("modal-root")
    root.innerHTML = `<div class="modal-card">${html}</div>`
    root.classList.remove("hidden")
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    const closeBtn = root.querySelector(".modal-close")
    if (closeBtn) closeBtn.addEventListener("click", closeModal)
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  // Tab 1: Forms list & response status overview
  function renderFormsTab() {
    const panel = document.getElementById("tab-forms")
    const publishedCount = state.forms.filter((f) => f.status === "published").length
    const totalResponses = state.responses.length
    const unreadResponses = state.responses.filter((r) => r.status === "new").length
    const condFormCount = state.forms.filter((f) =>
      (f.fields || []).some((fld) => fld.conditionFieldId),
    ).length

    const q = (state.formFilters.query || "").trim().toLowerCase()
    const st = state.formFilters.status || "all"
    const filtered = state.forms.filter((f) => {
      if (st !== "all" && f.status !== st) return false
      if (q) {
        const hay =
          `${f.title} ${f.category} ${f.owner} ${f.targetApp} ${f.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">公開中フォーム</div>
          <div class="kpi-value primary">${publishedCount} 件</div>
          <div class="kpi-sub">全 ${state.forms.length} フォーム中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">条件分岐設定済</div>
          <div class="kpi-value success">${condFormCount} 件</div>
          <div class="kpi-sub">出し分けルール稼働中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計回答数</div>
          <div class="kpi-value">${totalResponses} 件</div>
          <div class="kpi-sub">全フォーム合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未対応の回答</div>
          <div class="kpi-value ${unreadResponses > 0 ? "danger" : "success"}">${unreadResponses} 件</div>
          <div class="kpi-sub">対応ステータス「未対応」</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">フォーム一覧＆回答ステータス管理</h2>
            <p class="card-subtitle">Webフォームの公開状態・条件分岐数・未対応回答数を一覧で管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-form">＋ 新規フォームを作成</button>
        </div>

        <div class="filter-bar">
          <input
            type="text"
            id="form-search-input"
            class="form-input"
            placeholder="フォーム名・部署・連携先で検索..."
            value="${escapeHtml(state.formFilters.query)}"
          />
          <select id="form-status-filter" class="form-select">
            <option value="all" ${st === "all" ? "selected" : ""}>すべての状態</option>
            <option value="published" ${st === "published" ? "selected" : ""}>公開中</option>
            <option value="draft" ${st === "draft" ? "selected" : ""}>下書き</option>
            <option value="closed" ${st === "closed" ? "selected" : ""}>受付停止</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="empty-state">
            <h3>該当するフォームがありません</h3>
            <p>検索条件を変更するか、新しいWebフォームを作成してください。</p>
            <button type="button" class="btn btn-primary btn-sm" id="btn-empty-new-form">＋ 新規フォームを作成</button>
          </div>
        `
            : `
          <div class="item-list">
            ${filtered
              .map((form) => {
                const meta = FORM_STATUS_META[form.status] || FORM_STATUS_META.draft
                const counts = getFormResponseCounts(form.id)
                const branchCount = (form.fields || []).filter((fld) => fld.conditionFieldId).length
                return `
                  <article class="list-card" data-form-id="${escapeHtml(form.id)}">
                    <div class="list-card-top">
                      <div class="list-title-wrap">
                        <span class="badge ${meta.badgeClass}">${meta.label}</span>
                        <span class="badge badge-tag">${escapeHtml(form.category || "一般")}</span>
                        <h3 class="list-title">${escapeHtml(form.title)}</h3>
                      </div>
                      <div class="btn-row">
                        <span class="badge ${counts.unread > 0 ? "badge-new" : "badge-done"}">
                          未対応 ${counts.unread} / 全 ${counts.total}件
                        </span>
                      </div>
                    </div>
                    <div class="list-meta">
                      <span>項目数：<strong>${(form.fields || []).length}問</strong></span>
                      <span>条件分岐：<strong>${branchCount}件</strong></span>
                      <span>担当：<strong>${escapeHtml(form.owner || "未設定")}</strong></span>
                      <span>想定連携先：<strong>${escapeHtml(form.targetApp || "未設定")}</strong></span>
                      <span>更新：${escapeHtml(form.updatedAt || "-")}</span>
                    </div>
                    ${form.description ? `<p class="list-note">${escapeHtml(form.description)}</p>` : ""}
                    <div class="list-actions">
                      <button type="button" class="btn btn-primary btn-sm" data-action="open-builder" data-id="${escapeHtml(form.id)}">🔀 条件分岐編集＆プレビュー</button>
                      <button type="button" class="btn btn-sm" data-action="open-responses" data-id="${escapeHtml(form.id)}">📥 回答を見る（${counts.total}）</button>
                      <button type="button" class="btn btn-sm" data-action="edit-form-meta" data-id="${escapeHtml(form.id)}">基本設定</button>
                      <button type="button" class="btn btn-sm" data-action="cycle-status" data-id="${escapeHtml(form.id)}">状態切替</button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-form" data-id="${escapeHtml(form.id)}">削除</button>
                    </div>
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document.getElementById("btn-new-form").addEventListener("click", () => openFormMetaModal(null))
    const emptyBtn = document.getElementById("btn-empty-new-form")
    if (emptyBtn) emptyBtn.addEventListener("click", () => openFormMetaModal(null))

    document.getElementById("form-search-input").addEventListener("input", (e) => {
      state.formFilters.query = e.target.value
      renderFormsTab()
    })
    document.getElementById("form-status-filter").addEventListener("change", (e) => {
      state.formFilters.status = e.target.value
      renderFormsTab()
    })

    panel.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-action")
        const id = btn.getAttribute("data-id")
        if (action === "open-builder") {
          state.selectedBuilderFormId = id
          previewDraft = {}
          switchTab("builder")
        } else if (action === "open-responses") {
          state.responseFilters.formId = id
          switchTab("responses")
        } else if (action === "edit-form-meta") {
          openFormMetaModal(id)
        } else if (action === "cycle-status") {
          const form = getFormById(id)
          if (!form) return
          const order = ["published", "draft", "closed"]
          const next = order[(order.indexOf(form.status) + 1) % order.length]
          form.status = next
          form.updatedAt = new Date().toISOString().slice(0, 10)
          persistState()
          renderFormsTab()
          showToast(`ステータスを「${FORM_STATUS_META[next].label}」へ変更しました`)
        } else if (action === "delete-form") {
          const form = getFormById(id)
          if (!form) return
          if (
            !window.confirm(
              `フォーム「${form.title}」を削除しますか？（紐づく回答も同時に削除されます）`,
            )
          ) {
            return
          }
          state.forms = state.forms.filter((f) => f.id !== id)
          state.responses = state.responses.filter((r) => r.formId !== id)
          if (state.selectedBuilderFormId === id) {
            state.selectedBuilderFormId = state.forms[0] ? state.forms[0].id : ""
          }
          persistState()
          renderAll()
          showToast("フォームを削除しました")
        }
      })
    })
  }

  function openFormMetaModal(formId) {
    const existing = formId ? getFormById(formId) : null
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${existing ? "フォーム基本設定を編集" : "新規Webフォームを作成"}</h3>
        <button type="button" class="modal-close" aria-label="閉じる">×</button>
      </div>
      <form id="form-meta-editor">
        <div class="form-group">
          <label class="form-label" for="fm-title">フォーム名<span class="req-mark">必須</span></label>
          <input type="text" id="fm-title" class="form-input" required value="${escapeHtml(existing ? existing.title : "")}" placeholder="例：製品資料請求・見積依頼フォーム" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="fm-category">カテゴリ</label>
            <input type="text" id="fm-category" class="form-input" value="${escapeHtml(existing ? existing.category : "営業・リード獲得")}" placeholder="例：営業・リード獲得" />
          </div>
          <div class="form-group">
            <label class="form-label" for="fm-status">公開ステータス</label>
            <select id="fm-status" class="form-select">
              <option value="published" ${!existing || existing.status === "published" ? "selected" : ""}>公開中</option>
              <option value="draft" ${existing && existing.status === "draft" ? "selected" : ""}>下書き</option>
              <option value="closed" ${existing && existing.status === "closed" ? "selected" : ""}>受付停止</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="fm-owner">管理担当</label>
            <input type="text" id="fm-owner" class="form-input" value="${escapeHtml(existing ? existing.owner : "")}" placeholder="例：営業企画部・佐藤" />
          </div>
          <div class="form-group">
            <label class="form-label" for="fm-target">想定連携先アプリ</label>
            <input type="text" id="fm-target" class="form-input" value="${escapeHtml(existing ? existing.targetApp : "kintone：問い合わせ管理")}" placeholder="例：kintone：案件管理" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="fm-desc">フォーム説明文（回答画面上部に表示）</label>
          <textarea id="fm-desc" class="form-textarea" placeholder="回答者向けの案内文を入力してください">${escapeHtml(existing ? existing.description : "")}</textarea>
        </div>
        <div class="btn-row" style="justify-content:flex-end;">
          <button type="button" class="btn" id="btn-cancel-meta">キャンセル</button>
          <button type="submit" class="btn btn-primary">${existing ? "更新する" : "作成して項目編集へ"}</button>
        </div>
      </form>
    `)

    document.getElementById("btn-cancel-meta").addEventListener("click", closeModal)
    document.getElementById("form-meta-editor").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = document.getElementById("fm-title").value.trim()
      if (!title) return
      const today = new Date().toISOString().slice(0, 10)
      if (existing) {
        existing.title = title
        existing.category = document.getElementById("fm-category").value.trim() || "一般"
        existing.status = document.getElementById("fm-status").value
        existing.owner = document.getElementById("fm-owner").value.trim() || "未設定"
        existing.targetApp = document.getElementById("fm-target").value.trim() || "未設定"
        existing.description = document.getElementById("fm-desc").value.trim()
        existing.updatedAt = today
        persistState()
        closeModal()
        renderAll()
        showToast("フォーム基本設定を更新しました")
      } else {
        const newId = `fb-${Date.now().toString(36)}`
        const newForm = {
          id: newId,
          title,
          category: document.getElementById("fm-category").value.trim() || "一般",
          status: document.getElementById("fm-status").value,
          owner: document.getElementById("fm-owner").value.trim() || "未設定",
          targetApp: document.getElementById("fm-target").value.trim() || "未設定",
          description: document.getElementById("fm-desc").value.trim(),
          updatedAt: today,
          fields: [
            {
              id: `fld-${Date.now().toString(36)}-1`,
              label: "貴社名・お名前",
              type: "text",
              required: true,
              placeholder: "例：株式会社サンプル / 山田 太郎",
              options: [],
              conditionFieldId: "",
              conditionValue: "",
            },
            {
              id: `fld-${Date.now().toString(36)}-2`,
              label: "メールアドレス",
              type: "email",
              required: true,
              placeholder: "info@example.co.jp",
              options: [],
              conditionFieldId: "",
              conditionValue: "",
            },
            {
              id: `fld-${Date.now().toString(36)}-3`,
              label: "ご相談種別",
              type: "radio",
              required: true,
              placeholder: "",
              options: ["見積依頼", "その他のお問い合わせ"],
              conditionFieldId: "",
              conditionValue: "",
            },
            {
              id: `fld-${Date.now().toString(36)}-4`,
              label: "ご予算目安（見積依頼時のみ表示）",
              type: "select",
              required: false,
              placeholder: "",
              options: ["50万円未満", "50〜100万円", "100万円以上"],
              conditionFieldId: `fld-${Date.now().toString(36)}-3`,
              conditionValue: "見積依頼",
            },
          ],
        }
        // Ensure conditionFieldId matches exact field id
        newForm.fields[3].conditionFieldId = newForm.fields[2].id
        state.forms.unshift(newForm)
        state.selectedBuilderFormId = newId
        previewDraft = {}
        persistState()
        closeModal()
        switchTab("builder")
        showToast("新規フォームを作成しました")
      }
    })
  }

  // Tab 2: Conditional Branch Form Builder & Live Preview
  function isFieldVisibleInPreview(field) {
    if (!field.conditionFieldId || !field.conditionValue) return true
    return String(previewDraft[field.conditionFieldId] || "") === String(field.conditionValue)
  }

  function renderBuilderTab() {
    const panel = document.getElementById("tab-builder")
    if (state.forms.length === 0) {
      panel.innerHTML = `
        <div class="card">
          <div class="empty-state">
            <h3>編集できるフォームがありません</h3>
            <p>まずは「フォーム一覧」から新規フォームを作成するか、データ管理タブからサンプルを復元してください。</p>
            <button type="button" class="btn btn-primary btn-sm" id="btn-builder-goto-forms">フォーム一覧へ戻る</button>
          </div>
        </div>
      `
      document
        .getElementById("btn-builder-goto-forms")
        .addEventListener("click", () => switchTab("forms"))
      return
    }

    let form = getFormById(state.selectedBuilderFormId)
    if (!form) {
      form = state.forms[0]
      state.selectedBuilderFormId = form.id
    }

    const triggerCandidates = (form.fields || []).filter(
      (f) => (f.type === "radio" || f.type === "select") && (f.options || []).length > 0,
    )

    const visibleFields = (form.fields || []).filter((f) => isFieldVisibleInPreview(f))
    const hiddenByBranchCount = (form.fields || []).length - visibleFields.length

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">条件分岐フォーム作成＆リアルタイムプレビュー</h2>
            <p class="card-subtitle">左で設問と表示条件を編集すると、右のプレビュー画面で分岐動作を即座にテストできます。</p>
          </div>
          <div class="btn-row">
            <select id="builder-form-select" class="form-select" style="width:auto;min-width:220px;">
              ${state.forms
                .map(
                  (f) =>
                    `<option value="${escapeHtml(f.id)}" ${f.id === form.id ? "selected" : ""}>${escapeHtml(f.title)}</option>`,
                )
                .join("")}
            </select>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">1. 設問・条件分岐ルール編集</h3>
              <p class="card-subtitle">ラジオボタン／ドロップダウンの回答値に応じて、特定項目を出し分けられます。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-field">＋ 設問を追加</button>
          </div>

          <div class="field-editor-list">
            ${(form.fields || [])
              .map((fld, idx) => {
                const isChoice = fld.type === "radio" || fld.type === "select"
                const otherTriggers = triggerCandidates.filter((t) => t.id !== fld.id)
                const selectedTrigger = otherTriggers.find((t) => t.id === fld.conditionFieldId)
                return `
                  <div class="field-editor-item" data-field-id="${escapeHtml(fld.id)}">
                    <div class="field-editor-head">
                      <div class="btn-row" style="align-items:center;">
                        <span class="field-index">Q${idx + 1}</span>
                        ${fld.conditionFieldId ? `<span class="cond-mark">条件分岐あり</span>` : ""}
                        ${fld.required ? `<span class="req-mark">必須</span>` : ""}
                      </div>
                      <div class="btn-row">
                        <button type="button" class="btn btn-sm" data-field-action="up" data-idx="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
                        <button type="button" class="btn btn-sm" data-field-action="down" data-idx="${idx}" ${idx === form.fields.length - 1 ? "disabled" : ""}>↓</button>
                        <button type="button" class="btn btn-danger btn-sm" data-field-action="remove" data-idx="${idx}">削除</button>
                      </div>
                    </div>

                    <div class="form-row">
                      <div>
                        <label class="form-label">設問ラベル</label>
                        <input type="text" class="form-input js-field-label" data-idx="${idx}" value="${escapeHtml(fld.label)}" />
                      </div>
                      <div>
                        <label class="form-label">入力形式</label>
                        <select class="form-select js-field-type" data-idx="${idx}">
                          ${FIELD_TYPES.map(
                            (t) =>
                              `<option value="${t.value}" ${fld.type === t.value ? "selected" : ""}>${t.label}</option>`,
                          ).join("")}
                        </select>
                      </div>
                    </div>

                    ${
                      isChoice
                        ? `
                      <div>
                        <label class="form-label">選択肢（カンマ「,」区切り）</label>
                        <input type="text" class="form-input js-field-options" data-idx="${idx}" value="${escapeHtml((fld.options || []).join(", "))}" placeholder="選択肢1, 選択肢2, 選択肢3" />
                      </div>
                    `
                        : `
                      <div>
                        <label class="form-label">入力ヒント（プレースホルダー）</label>
                        <input type="text" class="form-input js-field-placeholder" data-idx="${idx}" value="${escapeHtml(fld.placeholder || "")}" />
                      </div>
                    `
                    }

                    <div class="form-row-3" style="align-items:end;">
                      <div>
                        <label class="form-label">表示条件（親設問）</label>
                        <select class="form-select js-field-cond-id" data-idx="${idx}">
                          <option value="">常に表示</option>
                          ${otherTriggers
                            .map(
                              (t) =>
                                `<option value="${escapeHtml(t.id)}" ${fld.conditionFieldId === t.id ? "selected" : ""}>${escapeHtml(t.label)}</option>`,
                            )
                            .join("")}
                        </select>
                      </div>
                      <div>
                        <label class="form-label">一致する値</label>
                        <select class="form-select js-field-cond-val" data-idx="${idx}" ${!selectedTrigger ? "disabled" : ""}>
                          <option value="">選択してください</option>
                          ${
                            selectedTrigger
                              ? (selectedTrigger.options || [])
                                  .map(
                                    (opt) =>
                                      `<option value="${escapeHtml(opt)}" ${fld.conditionValue === opt ? "selected" : ""}>${escapeHtml(opt)}</option>`,
                                  )
                                  .join("")
                              : ""
                          }
                        </select>
                      </div>
                      <div>
                        <label class="radio-option" style="margin:0;">
                          <input type="checkbox" class="js-field-required" data-idx="${idx}" ${fld.required ? "checked" : ""} />
                          <span>必須項目にする</span>
                        </label>
                      </div>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">2. リアルタイム動作プレビュー</h3>
              <p class="card-subtitle">選択肢をクリックすると条件分岐項目が切り替わります。テスト送信で回答一覧へ登録できます。</p>
            </div>
            <button type="button" class="btn btn-sm" id="btn-reset-preview">入力クリア</button>
          </div>

          <div class="branch-indicator">
            現在表示中：${visibleFields.length} 問 ／ 条件により非表示：${hiddenByBranchCount} 問
          </div>

          <div class="preview-shell">
            <div class="preview-header">
              <h4 class="preview-title">${escapeHtml(form.title)}</h4>
              ${form.description ? `<p class="preview-desc">${escapeHtml(form.description)}</p>` : ""}
            </div>

            <form id="live-preview-form">
              ${visibleFields
                .map((fld) => {
                  const val = previewDraft[fld.id] || ""
                  let inputHtml = ""
                  if (fld.type === "radio") {
                    inputHtml = `
                      <div class="radio-group">
                        ${(fld.options || [])
                          .map(
                            (opt) => `
                          <label class="radio-option">
                            <input
                              type="radio"
                              name="pv_${escapeHtml(fld.id)}"
                              value="${escapeHtml(opt)}"
                              class="js-preview-input"
                              data-fid="${escapeHtml(fld.id)}"
                              ${val === opt ? "checked" : ""}
                              ${fld.required ? "required" : ""}
                            />
                            <span>${escapeHtml(opt)}</span>
                          </label>
                        `,
                          )
                          .join("")}
                      </div>
                    `
                  } else if (fld.type === "select") {
                    inputHtml = `
                      <select
                        class="form-select js-preview-input"
                        data-fid="${escapeHtml(fld.id)}"
                        ${fld.required ? "required" : ""}
                      >
                        <option value="">選択してください</option>
                        ${(fld.options || [])
                          .map(
                            (opt) =>
                              `<option value="${escapeHtml(opt)}" ${val === opt ? "selected" : ""}>${escapeHtml(opt)}</option>`,
                          )
                          .join("")}
                      </select>
                    `
                  } else if (fld.type === "textarea") {
                    inputHtml = `
                      <textarea
                        class="form-textarea js-preview-input"
                        data-fid="${escapeHtml(fld.id)}"
                        placeholder="${escapeHtml(fld.placeholder || "")}"
                        ${fld.required ? "required" : ""}
                      >${escapeHtml(val)}</textarea>
                    `
                  } else {
                    inputHtml = `
                      <input
                        type="${escapeHtml(fld.type)}"
                        class="form-input js-preview-input"
                        data-fid="${escapeHtml(fld.id)}"
                        value="${escapeHtml(val)}"
                        placeholder="${escapeHtml(fld.placeholder || "")}"
                        ${fld.required ? "required" : ""}
                      />
                    `
                  }

                  return `
                    <div class="form-group">
                      <label class="form-label">
                        ${escapeHtml(fld.label)}
                        ${fld.required ? `<span class="req-mark">必須</span>` : ""}
                        ${fld.conditionFieldId ? `<span class="cond-mark">条件表示</span>` : ""}
                      </label>
                      ${inputHtml}
                    </div>
                  `
                })
                .join("")}

              <div class="btn-row" style="margin-top:16px;">
                <button type="submit" class="btn btn-primary">テスト回答を送信（ブラウザ内保存）</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `

    // Form selector
    document.getElementById("builder-form-select").addEventListener("change", (e) => {
      state.selectedBuilderFormId = e.target.value
      previewDraft = {}
      persistState()
      renderBuilderTab()
    })

    // Add field
    document.getElementById("btn-add-field").addEventListener("click", () => {
      form.fields.push({
        id: `fld-${Date.now().toString(36)}`,
        label: `新しい設問 ${form.fields.length + 1}`,
        type: "text",
        required: false,
        placeholder: "入力内容をご記入ください",
        options: [],
        conditionFieldId: "",
        conditionValue: "",
      })
      form.updatedAt = new Date().toISOString().slice(0, 10)
      persistState()
      renderBuilderTab()
      showToast("設問を追加しました")
    })

    // Field move/remove
    panel.querySelectorAll("[data-field-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-field-action")
        const idx = Number(btn.getAttribute("data-idx"))
        if (action === "up" && idx > 0) {
          const tmp = form.fields[idx - 1]
          form.fields[idx - 1] = form.fields[idx]
          form.fields[idx] = tmp
        } else if (action === "down" && idx < form.fields.length - 1) {
          const tmp = form.fields[idx + 1]
          form.fields[idx + 1] = form.fields[idx]
          form.fields[idx] = tmp
        } else if (action === "remove") {
          const removedId = form.fields[idx].id
          form.fields.splice(idx, 1)
          form.fields.forEach((f) => {
            if (f.conditionFieldId === removedId) {
              f.conditionFieldId = ""
              f.conditionValue = ""
            }
          })
        }
        form.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderBuilderTab()
      })
    })

    // Field property listeners
    panel.querySelectorAll(".js-field-label").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.getAttribute("data-idx"))
        form.fields[idx].label = e.target.value.trim() || `設問 ${idx + 1}`
        form.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderBuilderTab()
      })
    })

    panel.querySelectorAll(".js-field-type").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.getAttribute("data-idx"))
        const newType = e.target.value
        form.fields[idx].type = newType
        if (
          (newType === "radio" || newType === "select") &&
          (!form.fields[idx].options || form.fields[idx].options.length === 0)
        ) {
          form.fields[idx].options = ["選択肢A", "選択肢B"]
        }
        form.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderBuilderTab()
      })
    })

    panel.querySelectorAll(".js-field-options").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.getAttribute("data-idx"))
        const opts = e.target.value
          .split(/[,、]/)
          .map((s) => s.trim())
          .filter(Boolean)
        form.fields[idx].options = opts.length > 0 ? opts : ["選択肢A"]
        form.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderBuilderTab()
      })
    })

    panel.querySelectorAll(".js-field-placeholder").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.getAttribute("data-idx"))
        form.fields[idx].placeholder = e.target.value
        persistState()
        renderBuilderTab()
      })
    })

    panel.querySelectorAll(".js-field-cond-id").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.getAttribute("data-idx"))
        const cid = e.target.value
        form.fields[idx].conditionFieldId = cid
        const trigger = form.fields.find((f) => f.id === cid)
        form.fields[idx].conditionValue =
          trigger && trigger.options && trigger.options[0] ? trigger.options[0] : ""
        form.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderBuilderTab()
      })
    })

    panel.querySelectorAll(".js-field-cond-val").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.getAttribute("data-idx"))
        form.fields[idx].conditionValue = e.target.value
        form.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderBuilderTab()
      })
    })

    panel.querySelectorAll(".js-field-required").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.getAttribute("data-idx"))
        form.fields[idx].required = e.target.checked
        persistState()
        renderBuilderTab()
      })
    })

    // Preview inputs
    panel.querySelectorAll(".js-preview-input").forEach((el) => {
      const eventName = el.type === "radio" || el.tagName === "SELECT" ? "change" : "input"
      el.addEventListener(eventName, (e) => {
        const fid = e.target.getAttribute("data-fid")
        previewDraft[fid] = e.target.value
        if (eventName === "change") {
          renderBuilderTab()
        }
      })
    })

    document.getElementById("btn-reset-preview").addEventListener("click", () => {
      previewDraft = {}
      renderBuilderTab()
      showToast("プレビューの入力内容をクリアしました")
    })

    document.getElementById("live-preview-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const answers = {}
      let respondentName = ""
      let respondentEmail = ""
      for (const fld of visibleFields) {
        const val = String(previewDraft[fld.id] || "").trim()
        answers[fld.label] = val || "（未入力）"
        if (!respondentEmail && fld.type === "email" && val) {
          respondentEmail = val
        }
        if (!respondentName && fld.type === "text" && val) {
          respondentName = val
        }
      }

      const newRes = {
        id: `res-${Date.now().toString(36)}`,
        formId: form.id,
        submittedAt: nowStamp(),
        respondentName: respondentName || "テスト回答者",
        respondentEmail: respondentEmail || "test@example.co.jp",
        status: "new",
        assignee: (form.owner || "未割当").split("・").pop(),
        memo: "条件分岐プレビューからのテスト回答",
        answers,
      }
      state.responses.unshift(newRes)
      previewDraft = {}
      persistState()
      renderBuilderTab()
      showToast("テスト回答を「回答・対応管理」へ登録しました")
    })
  }

  // Tab 3: Responses list, notes, search
  function renderResponsesTab() {
    const panel = document.getElementById("tab-responses")
    const rf = state.responseFilters
    const q = (rf.query || "").trim().toLowerCase()

    const filtered = state.responses.filter((r) => {
      if (rf.formId !== "all" && r.formId !== rf.formId) return false
      if (rf.status !== "all" && r.status !== rf.status) return false
      if (q) {
        const form = getFormById(r.formId)
        const ansText = Object.entries(r.answers || {})
          .map(([k, v]) => `${k} ${v}`)
          .join(" ")
        const hay =
          `${r.respondentName} ${r.respondentEmail} ${r.assignee} ${r.memo} ${form ? form.title : ""} ${ansText}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const countBy = (st) => state.responses.filter((r) => r.status === st).length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">未対応</div>
          <div class="kpi-value danger">${countBy("new")} 件</div>
          <div class="kpi-sub">最優先で確認</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">対応中</div>
          <div class="kpi-value primary">${countBy("in_progress")} 件</div>
          <div class="kpi-sub">折り返し・提案中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">完了</div>
          <div class="kpi-value success">${countBy("done")} 件</div>
          <div class="kpi-sub">対応クローズ済</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">保留</div>
          <div class="kpi-value warning">${countBy("hold")} 件</div>
          <div class="kpi-sub">顧客返信待ち等</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">回答一覧・対応メモ・検索</h2>
            <p class="card-subtitle">受信したフォーム回答のステータス更新・担当者割当・対応メモの記録ができます。</p>
          </div>
          <span class="badge badge-tag">表示中 ${filtered.length} / 全 ${state.responses.length}件</span>
        </div>

        <div class="filter-bar">
          <input
            type="text"
            id="res-search-input"
            class="form-input"
            placeholder="会社名・氏名・回答内容・対応メモで検索..."
            value="${escapeHtml(rf.query)}"
          />
          <select id="res-form-filter" class="form-select">
            <option value="all" ${rf.formId === "all" ? "selected" : ""}>すべてのフォーム</option>
            ${state.forms
              .map(
                (f) =>
                  `<option value="${escapeHtml(f.id)}" ${rf.formId === f.id ? "selected" : ""}>${escapeHtml(f.title)}</option>`,
              )
              .join("")}
          </select>
          <select id="res-status-filter" class="form-select">
            <option value="all" ${rf.status === "all" ? "selected" : ""}>すべての対応状況</option>
            <option value="new" ${rf.status === "new" ? "selected" : ""}>未対応</option>
            <option value="in_progress" ${rf.status === "in_progress" ? "selected" : ""}>対応中</option>
            <option value="done" ${rf.status === "done" ? "selected" : ""}>完了</option>
            <option value="hold" ${rf.status === "hold" ? "selected" : ""}>保留</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `
          <div class="empty-state">
            <h3>該当する回答がありません</h3>
            <p>検索条件を緩めるか、「条件分岐作成」タブのプレビューからテスト回答を送信してみてください。</p>
          </div>
        `
            : `
          <div class="item-list">
            ${filtered
              .map((res) => {
                const form = getFormById(res.formId)
                const stMeta = RESPONSE_STATUS_META[res.status] || RESPONSE_STATUS_META.new
                const answerPairs = Object.entries(res.answers || {})
                return `
                  <article class="list-card">
                    <div class="list-card-top">
                      <div class="list-title-wrap">
                        <span class="badge ${stMeta.badgeClass}">${stMeta.label}</span>
                        <span class="badge badge-tag">${escapeHtml(form ? form.title : "削除済フォーム")}</span>
                        <h3 class="list-title">${escapeHtml(res.respondentName)}</h3>
                      </div>
                      <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(res.submittedAt)}</span>
                    </div>

                    <div class="list-meta">
                      <span>メール：<strong>${escapeHtml(res.respondentEmail || "-")}</strong></span>
                      <span>担当：<strong>${escapeHtml(res.assignee || "未割当")}</strong></span>
                    </div>

                    <div class="answer-grid">
                      ${answerPairs
                        .map(
                          ([k, v]) => `
                        <div class="answer-pair">
                          <span class="answer-key">${escapeHtml(k)}</span>
                          <span class="answer-val">${escapeHtml(v)}</span>
                        </div>
                      `,
                        )
                        .join("")}
                    </div>

                    <div class="form-row">
                      <div>
                        <label class="form-label">対応ステータス／担当者</label>
                        <div class="btn-row">
                          <select class="form-select js-res-status" data-id="${escapeHtml(res.id)}" style="flex:1 1 120px;">
                            <option value="new" ${res.status === "new" ? "selected" : ""}>未対応</option>
                            <option value="in_progress" ${res.status === "in_progress" ? "selected" : ""}>対応中</option>
                            <option value="done" ${res.status === "done" ? "selected" : ""}>完了</option>
                            <option value="hold" ${res.status === "hold" ? "selected" : ""}>保留</option>
                          </select>
                          <input
                            type="text"
                            class="form-input js-res-assignee"
                            data-id="${escapeHtml(res.id)}"
                            value="${escapeHtml(res.assignee || "")}"
                            placeholder="担当者名"
                            style="flex:1 1 110px;"
                          />
                        </div>
                      </div>
                      <div>
                        <label class="form-label">対応メモ（自動保存）</label>
                        <input
                          type="text"
                          class="form-input js-res-memo"
                          data-id="${escapeHtml(res.id)}"
                          value="${escapeHtml(res.memo || "")}"
                          placeholder="架電結果や次回アクションを入力..."
                        />
                      </div>
                    </div>

                    <div class="list-actions">
                      <button type="button" class="btn btn-danger btn-sm js-res-delete" data-id="${escapeHtml(res.id)}">この回答を削除</button>
                    </div>
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document.getElementById("res-search-input").addEventListener("input", (e) => {
      state.responseFilters.query = e.target.value
      renderResponsesTab()
    })
    document.getElementById("res-form-filter").addEventListener("change", (e) => {
      state.responseFilters.formId = e.target.value
      renderResponsesTab()
    })
    document.getElementById("res-status-filter").addEventListener("change", (e) => {
      state.responseFilters.status = e.target.value
      renderResponsesTab()
    })

    panel.querySelectorAll(".js-res-status").forEach((el) => {
      el.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-id")
        const target = state.responses.find((r) => r.id === id)
        if (!target) return
        target.status = e.target.value
        persistState()
        renderResponsesTab()
        showToast("対応ステータスを更新しました")
      })
    })

    panel.querySelectorAll(".js-res-assignee").forEach((el) => {
      el.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-id")
        const target = state.responses.find((r) => r.id === id)
        if (!target) return
        target.assignee = e.target.value.trim()
        persistState()
        showToast("担当者を更新しました")
      })
    })

    panel.querySelectorAll(".js-res-memo").forEach((el) => {
      el.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-id")
        const target = state.responses.find((r) => r.id === id)
        if (!target) return
        target.memo = e.target.value.trim()
        persistState()
        showToast("対応メモを保存しました")
      })
    })

    panel.querySelectorAll(".js-res-delete").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        if (!window.confirm("この回答データを削除しますか？")) return
        state.responses = state.responses.filter((r) => r.id !== id)
        persistState()
        renderResponsesTab()
        showToast("回答データを削除しました")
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
            回答一覧・フォーム一覧をExcelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-responses-csv">回答一覧CSVをダウンロード</button>
            <button type="button" class="btn btn-sm" id="btn-export-forms-csv">フォーム一覧CSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            フォーム定義・条件分岐ルール・回答データ・対応メモをすべてまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプルフォーム6件・回答6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件ずつを復元</button>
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

    const escCsv = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-responses-csv").addEventListener("click", () => {
      const headers = [
        "回答ID",
        "受信日時",
        "フォーム名",
        "回答者",
        "メールアドレス",
        "対応ステータス",
        "担当者",
        "対応メモ",
        "回答内容",
      ]
      const rows = state.responses.map((r) => {
        const form = getFormById(r.formId)
        const st = RESPONSE_STATUS_META[r.status] ? RESPONSE_STATUS_META[r.status].label : r.status
        const ansStr = Object.entries(r.answers || {})
          .map(([k, v]) => `${k}: ${v}`)
          .join(" / ")
        return [
          r.id,
          r.submittedAt,
          form ? form.title : "削除済フォーム",
          r.respondentName,
          r.respondentEmail,
          st,
          r.assignee,
          r.memo,
          ansStr,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(escCsv).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`formbridge-daitai-responses-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("回答一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-forms-csv").addEventListener("click", () => {
      const headers = [
        "フォームID",
        "フォーム名",
        "カテゴリ",
        "公開状態",
        "設問数",
        "条件分岐数",
        "回答総数",
        "未対応数",
        "管理担当",
        "想定連携先",
        "更新日",
      ]
      const rows = state.forms.map((f) => {
        const counts = getFormResponseCounts(f.id)
        const st = FORM_STATUS_META[f.status] ? FORM_STATUS_META[f.status].label : f.status
        const branchCount = (f.fields || []).filter((fld) => fld.conditionFieldId).length
        return [
          f.id,
          f.title,
          f.category,
          st,
          (f.fields || []).length,
          branchCount,
          counts.total,
          counts.unread,
          f.owner,
          f.targetApp,
          f.updatedAt,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(escCsv).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`formbridge-daitai-forms-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("フォーム一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `formbridge-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.forms) || !Array.isArray(parsed.responses)) {
          showToast("有効なバックアップJSONではありません。")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        previewDraft = {}
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在のフォーム・回答データをサンプル6件ずつで上書き復元しますか？")) {
        return
      }
      state = createDefaultState()
      previewDraft = {}
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全フォームと全回答を0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.forms = []
      state.responses = []
      state.selectedBuilderFormId = ""
      previewDraft = {}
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
    if (tabName === "forms") renderFormsTab()
    if (tabName === "builder") renderBuilderTab()
    if (tabName === "responses") renderResponsesTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderFormsTab()
    renderBuilderTab()
    renderResponsesTab()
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
