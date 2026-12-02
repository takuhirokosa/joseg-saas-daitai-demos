;(() => {
  "use strict"

  const STORAGE_KEY = "tldv_daitai_demo_v1"
  const IDB_NAME = "tldv_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_HANDLE_KEY = "data_dir_handle"
  const FOLDER_FILE_NAME = "tldv-daitai-data.json"

  const STATUS_LIST = ["フォロー待ち", "提案準備", "前進", "保留"]

  const STATUS_META = {
    フォロー待ち: {
      cardClass: "status-waiting",
      badgeClass: "badge-status-waiting",
      dotColor: "#b45309",
    },
    提案準備: {
      cardClass: "status-preparing",
      badgeClass: "badge-status-preparing",
      dotColor: "#0369a1",
    },
    前進: {
      cardClass: "status-advanced",
      badgeClass: "badge-status-advanced",
      dotColor: "#15803d",
    },
    保留: {
      cardClass: "status-hold",
      badgeClass: "badge-status-hold",
      dotColor: "#64748b",
    },
  }

  function createSampleData() {
    const tags = [
      {
        id: "tag-budget",
        name: "予算・費用感",
        color: "#0f766e",
        description: "価格帯・月額上限・ROI試算・稟議条件に関する発言",
      },
      {
        id: "tag-decision",
        name: "決裁フロー",
        color: "#0369a1",
        description: "決裁者・承認ルート・導入時期・社内稟議スケジュール",
      },
      {
        id: "tag-competitor",
        name: "競合・現行ツール",
        color: "#b45309",
        description: "現在利用中のツールや他社比較・乗り換え時の懸念点",
      },
      {
        id: "tag-security",
        name: "セキュリティ・運用",
        color: "#b91c1c",
        description: "録画データ保管先・権限管理・社内展開時の運用ルール",
      },
    ]

    const templates = [
      {
        id: "tpl-thanks",
        name: "初回商談お礼＋要点共有",
        subject: "【御礼】本日のお打ち合わせ要点と次回のご案内（{商談タイトル}）",
        body:
          "{相手会社}\n\n" +
          "お世話になっております。{営業担当}です。\n" +
          "本日（{実施日}）は「{商談タイトル}」のお打ち合わせにお時間をいただき、誠にありがとうございました。\n\n" +
          "本日の主な要点を下記の通り整理いたしました。\n\n" +
          "【本日のタイムスタンプ要点】\n" +
          "{タイムスタンプ要点}\n\n" +
          "【録画共有URL】\n" +
          "{録画URL}\n\n" +
          "【次回アクション・フォロー内容】\n" +
          "{次回フォロー内容}\n\n" +
          "認識に相違がある点や追加のご要望がございましたら、お気軽にご返信ください。\n" +
          "引き続きよろしくお願いいたします。",
      },
      {
        id: "tpl-proposal",
        name: "見積・提案書送付フォロー",
        subject: "【ご提案】{商談タイトル} に関するお見積り・導入案の送付",
        body:
          "{相手会社}\n\n" +
          "いつもお世話になっております。{営業担当}です。\n" +
          "{実施日}のお打ち合わせでお伺いした内容を踏まえ、お見積りおよび導入スケジュール案をお送りいたします。\n\n" +
          "【反映した主なポイント】\n" +
          "{タイムスタンプ要点}\n\n" +
          "【今後の進め方】\n" +
          "{次回フォロー内容}\n\n" +
          "社内でのご検討にあたり補足資料が必要な箇所があれば、すぐにご用意いたします。\n" +
          "ご確認のほどよろしくお願いいたします。",
      },
      {
        id: "tpl-nudge",
        name: "検討状況の確認（リマインド）",
        subject: "【ご確認】{商談タイトル} のご検討状況について",
        body:
          "{相手会社}\n\n" +
          "お世話になっております。{営業担当}です。\n" +
          "先日の「{商談タイトル}」（{実施日}実施）の件につきまして、その後の社内ご検討状況はいかがでしょうか。\n\n" +
          "【前回確認事項】\n" +
          "{次回フォロー内容}\n\n" +
          "ご不明点や追加で確認されたい点（セキュリティ・運用フロー等）がございましたら、15分ほどのオンライン確認も可能です。\n" +
          "お手数ですが、ご都合の良いタイミングでご返信いただけますと幸いです。",
      },
    ]

    const calls = [
      {
        id: "CALL-001",
        title: "営業部20名向け商談録画・要点共有ツール導入相談",
        company: "株式会社青葉ロジスティクス / 営業企画部 佐藤 健一様",
        date: "2026-11-28",
        owner: "高橋 誠",
        status: "フォロー待ち",
        recordingUrl: "https://drive.google.com/file/d/1aoba-sales-rec-20261128/view",
        timestamps:
          "03:40 予算感：月額5万円以内なら部門決裁で今期中に導入可能\n" +
          "11:25 決裁フロー：来週火曜の営業部長レビュー通過後に正式発注見込み\n" +
          "24:10 課題：tl;dvの英語UIと従量課金が定着の壁になっていた",
        tagIds: ["tag-budget", "tag-decision"],
        nextFollowup:
          "12/02(水)15:00までに20名利用時のコスト比較表と導入ステップ案を送付し、部長レビュー用資料として使っていただく。",
        updatedAt: "2026-11-28T16:40:00+09:00",
      },
      {
        id: "CALL-002",
        title: "インサイドセールス定例・録画クリップ運用設計MTG",
        company: "株式会社みなとクラウド / ISマネージャー 鈴木 麻衣様",
        date: "2026-11-26",
        owner: "中村 優子",
        status: "前進",
        recordingUrl: "https://us02web.zoom.us/rec/share/minato-is-20261126",
        timestamps:
          "02:15 現行ツール：Zoom標準録画をDrive保管しているが振り返りが進まない\n" +
          "14:50 セキュリティ：外部AIサーバーへ商談音声を送らず社内で完結させたい\n" +
          "28:05 合意事項：まずはISチーム6名で2週間トライアル運用を開始",
        tagIds: ["tag-competitor", "tag-security"],
        nextFollowup:
          "12/01(火)の定例前にIS向けハイライトタグ4種を確定し、初回オンボーディング手順書を共有する。",
        updatedAt: "2026-11-26T18:10:00+09:00",
      },
      {
        id: "CALL-003",
        title: "SaaS商談振り返り・オンボーディング改善ヒアリング",
        company: "ネクスト製造株式会社 / DX推進室 田中 浩二様",
        date: "2026-11-24",
        owner: "高橋 誠",
        status: "提案準備",
        recordingUrl: "https://drive.google.com/file/d/1next-mfg-dx-20261124/view",
        timestamps:
          "05:10 課題：新人営業3名の商談ロープレ確認にマネージャーが毎週5時間かけている\n" +
          "12:40 予算感：初期構築費込みで年間60万円以内ならDX予算から捻出可能\n" +
          "19:30 セキュリティ：情シス規定により外部Botの会議自動参加はNG\n" +
          "31:15 次回要望：Google Drive録画リンク＋手動要点クリップの運用デモ希望",
        tagIds: ["tag-budget", "tag-security"],
        nextFollowup:
          "情シス説明用の「外部Bot不要・ブラウザ内完結」構成図と概算見積書を作成し、12/03(木)の次回商談で提示する。",
        updatedAt: "2026-11-24T17:25:00+09:00",
      },
      {
        id: "CALL-004",
        title: "CS部門の顧客ヒアリング記録・引き継ぎ効率化提案",
        company: "株式会社ひかりリテール / CS統括部 渡辺 恵様",
        date: "2026-11-21",
        owner: "伊藤 翔太",
        status: "フォロー待ち",
        recordingUrl: "https://us02web.zoom.us/rec/share/hikari-cs-20261121",
        timestamps:
          "04:05 現行ツール：Notionへ議事録を貼っているが録画の該当箇所を探すのが手間\n" +
          "16:20 決裁フロー：CS部長と事業責任者の2名承認が必要（月次会議は第2週）\n" +
          "22:45 要望：引き継ぎ用のフォローメール定型文をワンクリックで出したい",
        tagIds: ["tag-decision", "tag-competitor"],
        nextFollowup:
          "CS引き継ぎ用のメール定型文サンプルを2パターン作成し、12/01(火)午前中にメール送付して第2週会議への上程可否を確認。",
        updatedAt: "2026-11-21T15:50:00+09:00",
      },
      {
        id: "CALL-005",
        title: "代理店パートナー向け商談レビュー仕組み化相談",
        company: "サンライズ商事株式会社 / 営業二部 山本 大輔様",
        date: "2026-11-18",
        owner: "中村 優子",
        status: "前進",
        recordingUrl: "https://drive.google.com/file/d/1sunrise-partner-20261118/view",
        timestamps:
          "06:30 予算感：代理店アカウント追加で課金が増えるSaaSは避けたい\n" +
          "15:10 決裁フロー：営業本部長がすでに前向き。CSVで月次集計できれば即決\n" +
          "26:50 運用イメージ：週次で要点クリップCSVを出力し管理シートへ集約",
        tagIds: ["tag-budget", "tag-decision"],
        nextFollowup:
          "UTF-8 BOM付きCSVの出力サンプルを共有済み。12/05(土)までに正式導入スケジュールと初期マスタ設計を確定する。",
        updatedAt: "2026-11-18T19:05:00+09:00",
      },
      {
        id: "CALL-006",
        title: "全社議事録コスト見直し・脱tl;dv比較ディスカッション",
        company: "株式会社ミライ建設コンサル / 情報システム部 小林 拓也様",
        date: "2026-11-14",
        owner: "伊藤 翔太",
        status: "保留",
        recordingUrl: "",
        timestamps:
          "03:00 現行ツール：海外製録画AIツールを15ライセンス契約中（月額約7万円）\n" +
          "18:45 セキュリティ：全社セキュリティポリシー改定が来年1月まで完了しない\n" +
          "29:20 再接触時期：1月中旬のポリシー確定後に再提案を希望",
        tagIds: ["tag-competitor", "tag-security"],
        nextFollowup:
          "2027年1月15日を目安にポリシー改定状況をフォローメールで確認し、再デモ日程を調整する。",
        updatedAt: "2026-11-14T14:20:00+09:00",
      },
    ]

    return {
      version: 1,
      calls,
      tags,
      templates,
    }
  }

  let state = {
    version: 1,
    calls: [],
    tags: [],
    templates: [],
  }

  let activeTab = "list"
  let editingCallId = null
  let editingTagId = null
  let editingTemplateId = null

  let filters = {
    query: "",
    status: "",
    tagId: "",
    owner: "",
    sort: "date_desc",
  }

  // File System Access API state
  let dirHandle = null
  let folderConnected = false
  let folderName = ""
  let toastTimer = null

  // DOM helpers
  const $ = (id) => document.getElementById(id)

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function sanitizeColor(color) {
    return /^#[0-9a-fA-F]{6}$/.test(String(color || "")) ? color : "#0f766e"
  }

  function sanitizeHttpUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim()
    if (!trimmed) return ""
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href
      }
      return ""
    } catch {
      return ""
    }
  }

  function getTodayIso() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function parseTimestampLines(rawText) {
    return String(rawText || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => {
        const match = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:[-–—:｜|]\s*)?(.*)$/)
        if (match) {
          return {
            time: match[1],
            text: match[2].trim() || "（メモなし）",
          }
        }
        return {
          time: "要点",
          text: line,
        }
      })
  }

  function generateNextCallId() {
    let maxNum = 0
    for (const call of state.calls) {
      const match = String(call.id || "").match(/^CALL-(\d+)$/)
      if (match) {
        const num = Number(match[1])
        if (num > maxNum) maxNum = num
      }
    }
    return `CALL-${String(maxNum + 1).padStart(3, "0")}`
  }

  function generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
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

  // IndexedDB helpers for File System Access API handle persistence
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

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore IDB failures silently
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      const handle = await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_HANDLE_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
      db.close()
      return handle
    } catch {
      return null
    }
  }

  async function clearHandleFromIdb() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    } catch {
      // Ignore
    }
  }

  function isFsAccessSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  function normalizeState(raw) {
    const safeTags = Array.isArray(raw?.tags)
      ? raw.tags
          .filter((t) => t && typeof t.name === "string" && t.name.trim())
          .map((t) => ({
            id: String(t.id || generateId("tag")),
            name: t.name.trim(),
            color: sanitizeColor(t.color),
            description: String(t.description || "").trim(),
          }))
      : []

    const validTagIds = new Set(safeTags.map((t) => t.id))

    const safeTemplates = Array.isArray(raw?.templates)
      ? raw.templates
          .filter((tpl) => tpl && typeof tpl.name === "string" && tpl.name.trim())
          .map((tpl) => ({
            id: String(tpl.id || generateId("tpl")),
            name: tpl.name.trim(),
            subject: String(tpl.subject || "").trim(),
            body: String(tpl.body || ""),
          }))
      : []

    const safeCalls = Array.isArray(raw?.calls)
      ? raw.calls
          .filter((c) => c && typeof c.title === "string" && c.title.trim())
          .map((c, idx) => ({
            id: String(c.id || `CALL-${String(idx + 1).padStart(3, "0")}`),
            title: c.title.trim(),
            company: String(c.company || "").trim(),
            date: String(c.date || getTodayIso()),
            owner: String(c.owner || "").trim(),
            status: STATUS_LIST.includes(c.status) ? c.status : "フォロー待ち",
            recordingUrl: String(c.recordingUrl || "").trim(),
            timestamps: String(c.timestamps || ""),
            tagIds: Array.isArray(c.tagIds) ? c.tagIds.filter((id) => validTagIds.has(id)) : [],
            nextFollowup: String(c.nextFollowup || ""),
            updatedAt: String(c.updatedAt || new Date().toISOString()),
          }))
      : []

    return {
      version: 1,
      calls: safeCalls,
      tags: safeTags,
      templates: safeTemplates,
    }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        const sample = createSampleData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sample))
        return sample
      }
      const parsed = JSON.parse(raw)
      return normalizeState(parsed)
    } catch {
      return createSampleData()
    }
  }

  async function writeStateToFolder(silent = true) {
    if (!dirHandle || !folderConnected) return false
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        folderConnected = false
        updateStorageBarUI()
        return false
      }
      const fileHandle = await dirHandle.getFileHandle(FOLDER_FILE_NAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(
        JSON.stringify(
          {
            ...state,
            savedAt: new Date().toISOString(),
          },
          null,
          2,
        ),
      )
      await writable.close()
      if (!silent) {
        showToast(`フォルダ「${folderName}」の ${FOLDER_FILE_NAME} に保存しました`)
      }
      return true
    } catch {
      if (!silent) {
        showToast("フォルダへの保存に失敗しました（localStorageには保存済み）")
      }
      return false
    }
  }

  async function readStateFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(FOLDER_FILE_NAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      const parsed = JSON.parse(text)
      return normalizeState(parsed)
    } catch {
      return null
    }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("localStorageへの保存容量が不足しています。JSONバックアップをお試しください。")
    }
    if (dirHandle && folderConnected) {
      writeStateToFolder(true)
    }
  }

  function updateStorageBarUI() {
    const bar = $("storageBar")
    const statusText = $("storageStatusText")
    const barReconnectBtn = $("barReconnectBtn")
    const barChooseBtn = $("barChooseFolderBtn")
    const dataChooseBtn = $("dataChooseFolderBtn")
    const dataReconnectBtn = $("dataReconnectFolderBtn")
    const dataManualSaveBtn = $("dataManualSaveFolderBtn")
    const dataDisconnectBtn = $("dataDisconnectFolderBtn")
    const folderDetailText = $("folderDetailText")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!isFsAccessSupported()) {
      statusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（このブラウザはローカルフォルダ連携非対応）"
      barReconnectBtn.classList.add("hidden")
      barChooseBtn.classList.add("hidden")
      dataChooseBtn.disabled = true
      dataReconnectBtn.classList.add("hidden")
      dataManualSaveBtn.classList.add("hidden")
      dataDisconnectBtn.classList.add("hidden")
      folderDetailText.textContent =
        "お使いのブラウザは File System Access API 非対応のため、localStorage への自動保存で動作しています。必要に応じてJSONバックアップをご利用ください。"
      return
    }

    dataChooseBtn.disabled = false

    if (dirHandle && folderConnected) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：ローカルフォルダ「${folderName}」/ ${FOLDER_FILE_NAME} に自動保存中（localStorage併用）`
      barReconnectBtn.classList.add("hidden")
      barChooseBtn.classList.remove("hidden")
      barChooseBtn.textContent = "保存先を変更"
      dataReconnectBtn.classList.add("hidden")
      dataManualSaveBtn.classList.remove("hidden")
      dataDisconnectBtn.classList.remove("hidden")
      folderDetailText.textContent = `現在「${folderName}」フォルダと連携中です。商談記録・マスタの変更は ${FOLDER_FILE_NAME} に自動反映されます。`
    } else if (dirHandle && !folderConnected) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `保存先：ブラウザ内（localStorage）に保存中｜前回フォルダ「${folderName}」へ再接続できます`
      barReconnectBtn.classList.remove("hidden")
      barChooseBtn.classList.remove("hidden")
      barChooseBtn.textContent = "別フォルダを選択"
      dataReconnectBtn.classList.remove("hidden")
      dataManualSaveBtn.classList.add("hidden")
      dataDisconnectBtn.classList.remove("hidden")
      folderDetailText.textContent = `前回連携したフォルダ「${folderName}」が見つかりました。「フォルダを再接続」を押すとアクセス許可を復元して自動保存を再開します。`
    } else {
      statusText.textContent =
        "保存先：ブラウザ内（localStorage）に自動保存中（任意でPCフォルダ連携も可能）"
      barReconnectBtn.classList.add("hidden")
      barChooseBtn.classList.remove("hidden")
      barChooseBtn.textContent = "保存先フォルダを連携"
      dataReconnectBtn.classList.add("hidden")
      dataManualSaveBtn.classList.add("hidden")
      dataDisconnectBtn.classList.add("hidden")
      folderDetailText.textContent = `Chrome / Edge 等の対応ブラウザでは、PC上の任意フォルダを選択すると ${FOLDER_FILE_NAME} へ自動保存できます。未連携時は localStorage へ自動保存されます。`
    }
  }

  async function initFolderHandle() {
    if (!isFsAccessSupported()) {
      updateStorageBarUI()
      return
    }
    const savedHandle = await loadHandleFromIdb()
    if (!savedHandle) {
      updateStorageBarUI()
      return
    }
    dirHandle = savedHandle
    folderName = savedHandle.name || "選択フォルダ"
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        const folderData = await readStateFromFolder(dirHandle)
        if (folderData) {
          state = folderData
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
          renderAll()
        }
      } else {
        folderConnected = false
      }
    } catch {
      folderConnected = false
    }
    updateStorageBarUI()
  }

  async function chooseFolder() {
    if (!isFsAccessSupported()) {
      showToast("このブラウザはフォルダ自動保存に対応していません")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderName = picked.name || "選択フォルダ"
      folderConnected = true
      await saveHandleToIdb(picked)

      const existing = await readStateFromFolder(picked)
      if (existing) {
        const shouldLoad = window.confirm(
          `フォルダ「${folderName}」内に既存の ${FOLDER_FILE_NAME} が見つかりました。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データでフォルダ側を上書き保存する`,
        )
        if (shouldLoad) {
          state = existing
          resetAllEditStates()
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
          renderAll()
          updateStorageBarUI()
          showToast(`「${folderName}」からデータを読み込みました`)
          return
        }
      }

      await writeStateToFolder(true)
      updateStorageBarUI()
      showToast(`フォルダ「${folderName}」と連携し自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携を完了できませんでした")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        const existing = await readStateFromFolder(dirHandle)
        if (existing) {
          const shouldLoad = window.confirm(
            `フォルダ「${folderName}」に再接続しました。\n\nOK：フォルダ内の ${FOLDER_FILE_NAME} を読み込む\nキャンセル：現在の画面データをフォルダへ保存する`,
          )
          if (shouldLoad) {
            state = existing
            resetAllEditStates()
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          } else {
            await writeStateToFolder(true)
          }
        } else {
          await writeStateToFolder(true)
        }
        updateStorageBarUI()
        showToast(`フォルダ「${folderName}」へ再接続しました`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした")
      }
    } catch {
      showToast("フォルダの再接続に失敗しました")
    }
  }

  async function disconnectFolder() {
    const ok = window.confirm(
      "ローカルフォルダとの自動保存連携を解除しますか？（フォルダ内のファイル自体は削除されません）",
    )
    if (!ok) return
    dirHandle = null
    folderConnected = false
    folderName = ""
    await clearHandleFromIdb()
    updateStorageBarUI()
    showToast("フォルダ連携を解除しました（localStorage保存を継続します）")
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Rendering: KPIs & Filters
  function renderKpis() {
    const totalCalls = state.calls.length
    const totalClips = state.calls.reduce(
      (sum, call) => sum + parseTimestampLines(call.timestamps).length,
      0,
    )
    const waitingCount = state.calls.filter((c) => c.status === "フォロー待ち").length
    const advancedCount = state.calls.filter((c) => c.status === "前進").length

    $("kpiTotalCalls").textContent = `${totalCalls}件`
    $("kpiTotalClips").textContent = `${totalClips}件`
    $("kpiWaiting").textContent = `${waitingCount}件`
    $("kpiAdvanced").textContent = `${advancedCount}件`
  }

  function renderFilterOptions() {
    const tagSelect = $("tagFilter")
    const prevTag = filters.tagId
    tagSelect.innerHTML =
      '<option value="">すべてのタグ</option>' +
      state.tags
        .map((tag) => `<option value="${escapeHtml(tag.id)}">${escapeHtml(tag.name)}</option>`)
        .join("")
    if (state.tags.some((t) => t.id === prevTag)) {
      tagSelect.value = prevTag
    } else {
      filters.tagId = ""
      tagSelect.value = ""
    }

    const ownerSelect = $("ownerFilter")
    const prevOwner = filters.owner
    const owners = Array.from(
      new Set(state.calls.map((c) => c.owner).filter((v) => v && v.trim())),
    ).sort((a, b) => a.localeCompare(b, "ja"))

    ownerSelect.innerHTML =
      '<option value="">すべての担当</option>' +
      owners
        .map((owner) => `<option value="${escapeHtml(owner)}">${escapeHtml(owner)}</option>`)
        .join("")
    if (owners.includes(prevOwner)) {
      ownerSelect.value = prevOwner
    } else {
      filters.owner = ""
      ownerSelect.value = ""
    }

    $("searchInput").value = filters.query
    $("statusFilter").value = filters.status
    $("sortSelect").value = filters.sort
  }

  function renderStatusChips() {
    const container = $("statusChips")
    const total = state.calls.length
    const chips = [
      {
        value: "",
        label: `すべて (${total})`,
        dot: "#0f766e",
      },
      ...STATUS_LIST.map((st) => ({
        value: st,
        label: `${st} (${state.calls.filter((c) => c.status === st).length})`,
        dot: STATUS_META[st].dotColor,
      })),
    ]

    container.innerHTML = chips
      .map(
        (chip) => `
          <button
            type="button"
            class="chip-btn ${filters.status === chip.value ? "active" : ""}"
            data-chip-status="${escapeHtml(chip.value)}"
          >
            <span class="chip-dot" style="background:${chip.dot}"></span>
            <span>${escapeHtml(chip.label)}</span>
          </button>
        `,
      )
      .join("")
  }

  function getFilteredCalls() {
    const q = filters.query.trim().toLowerCase()
    const tagMap = new Map(state.tags.map((t) => [t.id, t]))

    const filtered = state.calls.filter((call) => {
      if (filters.status && call.status !== filters.status) return false
      if (filters.tagId && !(call.tagIds || []).includes(filters.tagId)) return false
      if (filters.owner && call.owner !== filters.owner) return false

      if (q) {
        const tagNames = (call.tagIds || []).map((id) => tagMap.get(id)?.name || "").join(" ")
        const haystack = [
          call.id,
          call.title,
          call.company,
          call.owner,
          call.status,
          call.timestamps,
          call.nextFollowup,
          call.recordingUrl,
          tagNames,
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }

      return true
    })

    filtered.sort((a, b) => {
      if (filters.sort === "date_asc") {
        return String(a.date || "").localeCompare(String(b.date || ""))
      }
      if (filters.sort === "updated_desc") {
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
      }
      if (filters.sort === "clips_desc") {
        const diff =
          parseTimestampLines(b.timestamps).length - parseTimestampLines(a.timestamps).length
        if (diff !== 0) return diff
      }
      return String(b.date || "").localeCompare(String(a.date || ""))
    })

    return filtered
  }

  function renderCallList() {
    const listEl = $("recordList")
    const countEl = $("listCountText")
    const filtered = getFilteredCalls()
    const tagMap = new Map(state.tags.map((t) => [t.id, t]))

    countEl.textContent = `${filtered.length}件表示中（全${state.calls.length}件）`

    if (state.calls.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p><strong>商談記録がまだ0件です。</strong></p>
          <p>「新規商談を記録」から録画URLとタイムスタンプ要点を登録するか、サンプルデータを再投入してお試しください。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="new">
              ＋ 新規商談を記録する
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">
              サンプルデータを再投入
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p><strong>条件に一致する商談記録がありません。</strong></p>
          <p>検索キーワードやタグ・ステータスの絞り込みを解除してください。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-sm" data-empty-action="clear-filter">
              絞り込みを解除
            </button>
          </div>
        </div>
      `
      return
    }

    const templateOptionsHtml =
      state.templates.length > 0
        ? state.templates
            .map((tpl) => `<option value="${escapeHtml(tpl.id)}">${escapeHtml(tpl.name)}</option>`)
            .join("")
        : '<option value="">（定型文なし：標準形式でコピー）</option>'

    listEl.innerHTML = filtered
      .map((call) => {
        const stMeta = STATUS_META[call.status] || STATUS_META["フォロー待ち"]
        const clips = parseTimestampLines(call.timestamps)
        const safeUrl = sanitizeHttpUrl(call.recordingUrl)
        const tagBadges = (call.tagIds || [])
          .map((id) => tagMap.get(id))
          .filter(Boolean)
          .map(
            (tag) => `
              <span class="badge badge-tag">
                <span class="chip-dot" style="background:${sanitizeColor(tag.color)}"></span>
                <span>${escapeHtml(tag.name)}</span>
              </span>
            `,
          )
          .join("")

        const clipsHtml =
          clips.length > 0
            ? `
              <div class="clips-section">
                <div class="section-mini-label">タイムスタンプ要点（${clips.length}件）</div>
                <ul class="clip-list">
                  ${clips
                    .map(
                      (clip) => `
                        <li class="clip-item">
                          <span class="clip-time">${escapeHtml(clip.time)}</span>
                          <span class="clip-text">${escapeHtml(clip.text)}</span>
                        </li>
                      `,
                    )
                    .join("")}
                </ul>
              </div>
            `
            : `<div class="clips-section"><div class="section-mini-label">タイムスタンプ要点：未登録</div></div>`

        const followupHtml = call.nextFollowup.trim()
          ? `
            <div class="record-memo">
              <span class="record-memo-label">次回フォロー内容</span>${escapeHtml(call.nextFollowup)}
            </div>
          `
          : ""

        const recordingHtml = safeUrl
          ? `<a class="recording-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">録画を開く ↗</a>`
          : '<span class="meta-value">未登録</span>'

        const statusOptionsHtml = STATUS_LIST.map(
          (st) =>
            `<option value="${escapeHtml(st)}" ${call.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="record-card ${stMeta.cardClass}" data-call-id="${escapeHtml(call.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(call.id)}</div>
                <h3 class="record-title">${escapeHtml(call.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${stMeta.badgeClass}">${escapeHtml(call.status)}</span>
                ${tagBadges}
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">相手会社・担当者</span>
                <span class="meta-value">${escapeHtml(call.company || "未入力")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">実施日</span>
                <span class="meta-value">${escapeHtml(call.date || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">営業担当</span>
                <span class="meta-value">${escapeHtml(call.owner || "未入力")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">録画URL</span>
                ${recordingHtml}
              </div>
            </div>

            ${clipsHtml}
            ${followupHtml}

            <div class="record-footer">
              <div class="quick-controls-wrap">
                <select
                  class="quick-status-select"
                  aria-label="ステータスを変更"
                  data-action="quick-status"
                  data-id="${escapeHtml(call.id)}"
                >
                  ${statusOptionsHtml}
                </select>

                <select
                  class="quick-tpl-select"
                  aria-label="フォローメール定型文を選択"
                  data-role="tpl-select"
                  data-id="${escapeHtml(call.id)}"
                >
                  ${templateOptionsHtml}
                </select>

                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="copy-email"
                  data-id="${escapeHtml(call.id)}"
                >
                  ✉️ フォローメールをコピー
                </button>
              </div>

              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-sm"
                  data-action="edit-call"
                  data-id="${escapeHtml(call.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-call"
                  data-id="${escapeHtml(call.id)}"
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

  // Follow-up email generation & copy
  function buildFollowupEmailText(call, templateId) {
    const clips = parseTimestampLines(call.timestamps)
    const clipsFormatted =
      clips.length > 0
        ? clips.map((c) => `・[${c.time}] ${c.text}`).join("\n")
        : "・（タイムスタンプ要点なし）"
    const recordingText = sanitizeHttpUrl(call.recordingUrl) || "（録画URL未登録）"
    const followupText = call.nextFollowup.trim() || "（次回フォロー内容未入力）"

    const tpl = state.templates.find((t) => t.id === templateId) || state.templates[0] || null

    const replaceVars = (str) =>
      String(str || "")
        .replaceAll("{相手会社}", call.company || "ご担当者様")
        .replaceAll("{商談タイトル}", call.title || "")
        .replaceAll("{実施日}", call.date || "")
        .replaceAll("{営業担当}", call.owner || "")
        .replaceAll("{タイムスタンプ要点}", clipsFormatted)
        .replaceAll("{次回フォロー内容}", followupText)
        .replaceAll("{録画URL}", recordingText)

    if (!tpl) {
      return (
        `件名: 【御礼】本日の商談要点（${call.title}）\n\n` +
        `${call.company || "ご担当者様"}\n\n` +
        `本日はありがとうございました。要点と次回アクションを共有いたします。\n\n` +
        `【タイムスタンプ要点】\n${clipsFormatted}\n\n` +
        `【録画URL】\n${recordingText}\n\n` +
        `【次回フォロー内容】\n${followupText}\n\n` +
        `担当：${call.owner || ""}`
      )
    }

    const subject = replaceVars(tpl.subject)
    const body = replaceVars(tpl.body)
    return `件名: ${subject}\n\n${body}`
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        // Fallback below
      }
    }
    const ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.left = "-9999px"
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try {
      ok = document.execCommand("copy")
    } catch {
      ok = false
    }
    document.body.removeChild(ta)
    return ok
  }

  // Rendering: Call Form
  function renderFormTagCheckboxes(selectedIds = []) {
    const container = $("formTagCheckboxes")
    const selectedSet = new Set(selectedIds)
    if (state.tags.length === 0) {
      container.innerHTML =
        '<div class="empty-inline">タグが未登録です。「タグ・定型文マスタ」タブから追加できます。</div>'
      return
    }
    container.innerHTML = state.tags
      .map(
        (tag) => `
          <label class="tag-checkbox-item">
            <input
              type="checkbox"
              name="callTagIds"
              value="${escapeHtml(tag.id)}"
              ${selectedSet.has(tag.id) ? "checked" : ""}
            />
            <span class="chip-dot" style="background:${sanitizeColor(tag.color)}"></span>
            <span>${escapeHtml(tag.name)}</span>
          </label>
        `,
      )
      .join("")
  }

  function resetCallForm() {
    editingCallId = null
    $("callForm").reset()
    $("callDate").value = getTodayIso()
    $("callStatus").value = "フォロー待ち"
    $("formHeading").textContent = "新規商談記録の登録"
    $("submitCallBtn").textContent = "商談記録を登録する"
    $("editBanner").classList.add("hidden")
    renderFormTagCheckboxes([])
  }

  function startEditCall(callId) {
    const call = state.calls.find((c) => c.id === callId)
    if (!call) return
    editingCallId = call.id
    $("callTitle").value = call.title
    $("callCompany").value = call.company
    $("callDate").value = call.date || getTodayIso()
    $("callOwner").value = call.owner
    $("callStatus").value = STATUS_LIST.includes(call.status) ? call.status : "フォロー待ち"
    $("callRecordingUrl").value = call.recordingUrl || ""
    $("callTimestamps").value = call.timestamps || ""
    $("callNextFollowup").value = call.nextFollowup || ""
    renderFormTagCheckboxes(call.tagIds || [])

    $("formHeading").textContent = `商談記録の編集（${call.id}）`
    $("submitCallBtn").textContent = "変更を保存する"
    $("editBannerText").textContent = `編集中：${call.id}「${call.title}」`
    $("editBanner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function handleCallFormSubmit(event) {
    event.preventDefault()
    const title = $("callTitle").value.trim()
    const company = $("callCompany").value.trim()
    const date = $("callDate").value || getTodayIso()
    const owner = $("callOwner").value.trim()
    const status = $("callStatus").value
    const recordingUrl = $("callRecordingUrl").value.trim()
    const timestamps = $("callTimestamps").value.trim()
    const nextFollowup = $("callNextFollowup").value.trim()

    if (!title || !company || !owner) {
      showToast("必須項目（商談タイトル・相手会社・営業担当）を入力してください")
      return
    }

    if (recordingUrl && !sanitizeHttpUrl(recordingUrl)) {
      showToast("録画URLは http:// または https:// で始まるURLを入力してください")
      return
    }

    const selectedTagIds = Array.from(
      document.querySelectorAll('input[name="callTagIds"]:checked'),
    ).map((el) => el.value)

    const nowIso = new Date().toISOString()

    if (editingCallId) {
      const idx = state.calls.findIndex((c) => c.id === editingCallId)
      if (idx !== -1) {
        state.calls[idx] = {
          ...state.calls[idx],
          title,
          company,
          date,
          owner,
          status,
          recordingUrl,
          timestamps,
          tagIds: selectedTagIds,
          nextFollowup,
          updatedAt: nowIso,
        }
        persistState()
        resetCallForm()
        renderAll()
        switchTab("list")
        showToast("商談記録を更新しました")
        return
      }
    }

    const newCall = {
      id: generateNextCallId(),
      title,
      company,
      date,
      owner,
      status,
      recordingUrl,
      timestamps,
      tagIds: selectedTagIds,
      nextFollowup,
      updatedAt: nowIso,
    }

    state.calls.unshift(newCall)
    persistState()
    resetCallForm()
    renderAll()
    switchTab("list")
    showToast(`商談記録（${newCall.id}）を登録しました`)
  }

  // Rendering & CRUD: Master (Tags & Templates)
  function renderTagMasterList() {
    const container = $("tagMasterList")
    if (state.tags.length === 0) {
      container.innerHTML =
        '<div class="empty-inline">ハイライトタグが0件です。下のフォームから追加できます。</div>'
      return
    }

    container.innerHTML = state.tags
      .map((tag) => {
        const usageCount = state.calls.filter((c) => (c.tagIds || []).includes(tag.id)).length
        return `
          <div class="master-item">
            <div class="master-info">
              <div class="master-title-line">
                <span class="master-swatch" style="background:${sanitizeColor(tag.color)}"></span>
                <span class="master-name">${escapeHtml(tag.name)}</span>
                <span class="badge badge-tag">${usageCount}件で使用</span>
              </div>
              <div class="master-desc">${escapeHtml(tag.description || "説明なし")}</div>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn btn-sm"
                data-master-action="edit-tag"
                data-id="${escapeHtml(tag.id)}"
              >
                編集
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-master-action="delete-tag"
                data-id="${escapeHtml(tag.id)}"
              >
                削除
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  function resetTagForm() {
    editingTagId = null
    $("tagMasterForm").reset()
    $("tagColorInput").value = "#0f766e"
    $("tagFormHeading").textContent = "新規タグを追加"
    $("tagSubmitBtn").textContent = "タグを追加"
    $("tagCancelEditBtn").classList.add("hidden")
  }

  function startEditTag(tagId) {
    const tag = state.tags.find((t) => t.id === tagId)
    if (!tag) return
    editingTagId = tag.id
    $("tagNameInput").value = tag.name
    $("tagColorInput").value = sanitizeColor(tag.color)
    $("tagDescInput").value = tag.description || ""
    $("tagFormHeading").textContent = `タグを編集中：${tag.name}`
    $("tagSubmitBtn").textContent = "タグを更新"
    $("tagCancelEditBtn").classList.remove("hidden")
  }

  function handleTagFormSubmit(event) {
    event.preventDefault()
    const name = $("tagNameInput").value.trim()
    const color = sanitizeColor($("tagColorInput").value)
    const description = $("tagDescInput").value.trim()

    if (!name) {
      showToast("タグ名を入力してください")
      return
    }

    if (editingTagId) {
      const idx = state.tags.findIndex((t) => t.id === editingTagId)
      if (idx !== -1) {
        state.tags[idx] = { ...state.tags[idx], name, color, description }
        persistState()
        resetTagForm()
        renderAll()
        showToast(`タグ「${name}」を更新しました`)
        return
      }
    }

    state.tags.push({
      id: generateId("tag"),
      name,
      color,
      description,
    })
    persistState()
    resetTagForm()
    renderAll()
    showToast(`タグ「${name}」を追加しました`)
  }

  function deleteTag(tagId) {
    const tag = state.tags.find((t) => t.id === tagId)
    if (!tag) return
    const ok = window.confirm(
      `ハイライトタグ「${tag.name}」を削除しますか？\n（商談記録に付与されている同タグの紐付けも解除されます）`,
    )
    if (!ok) return

    state.tags = state.tags.filter((t) => t.id !== tagId)
    state.calls = state.calls.map((c) => ({
      ...c,
      tagIds: (c.tagIds || []).filter((id) => id !== tagId),
    }))
    if (filters.tagId === tagId) filters.tagId = ""
    if (editingTagId === tagId) resetTagForm()

    persistState()
    renderAll()
    showToast(`タグ「${tag.name}」を削除しました`)
  }

  function renderTemplateMasterList() {
    const container = $("templateMasterList")
    if (state.templates.length === 0) {
      container.innerHTML =
        '<div class="empty-inline">フォローメール定型文が0件です。下のフォームから追加できます。</div>'
      return
    }

    container.innerHTML = state.templates
      .map(
        (tpl) => `
          <div class="master-item">
            <div class="master-info">
              <div class="master-title-line">
                <span class="master-name">${escapeHtml(tpl.name)}</span>
              </div>
              <div class="master-desc">件名：${escapeHtml(tpl.subject)}</div>
              <div class="master-preview">${escapeHtml(tpl.body)}</div>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn btn-sm"
                data-master-action="edit-tpl"
                data-id="${escapeHtml(tpl.id)}"
              >
                編集
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-master-action="delete-tpl"
                data-id="${escapeHtml(tpl.id)}"
              >
                削除
              </button>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function resetTemplateForm() {
    editingTemplateId = null
    $("templateMasterForm").reset()
    $("templateFormHeading").textContent = "新規定型文を追加"
    $("tplSubmitBtn").textContent = "定型文を追加"
    $("tplCancelEditBtn").classList.add("hidden")
  }

  function startEditTemplate(tplId) {
    const tpl = state.templates.find((t) => t.id === tplId)
    if (!tpl) return
    editingTemplateId = tpl.id
    $("tplNameInput").value = tpl.name
    $("tplSubjectInput").value = tpl.subject
    $("tplBodyInput").value = tpl.body
    $("templateFormHeading").textContent = `定型文を編集中：${tpl.name}`
    $("tplSubmitBtn").textContent = "定型文を更新"
    $("tplCancelEditBtn").classList.remove("hidden")
  }

  function handleTemplateFormSubmit(event) {
    event.preventDefault()
    const name = $("tplNameInput").value.trim()
    const subject = $("tplSubjectInput").value.trim()
    const body = $("tplBodyInput").value.trim()

    if (!name || !subject || !body) {
      showToast("テンプレ名・件名・本文をすべて入力してください")
      return
    }

    if (editingTemplateId) {
      const idx = state.templates.findIndex((t) => t.id === editingTemplateId)
      if (idx !== -1) {
        state.templates[idx] = { ...state.templates[idx], name, subject, body }
        persistState()
        resetTemplateForm()
        renderAll()
        showToast(`定型文「${name}」を更新しました`)
        return
      }
    }

    state.templates.push({
      id: generateId("tpl"),
      name,
      subject,
      body,
    })
    persistState()
    resetTemplateForm()
    renderAll()
    showToast(`定型文「${name}」を追加しました`)
  }

  function deleteTemplate(tplId) {
    const tpl = state.templates.find((t) => t.id === tplId)
    if (!tpl) return
    const ok = window.confirm(`フォローメール定型文「${tpl.name}」を削除しますか？`)
    if (!ok) return

    state.templates = state.templates.filter((t) => t.id !== tplId)
    if (editingTemplateId === tplId) resetTemplateForm()

    persistState()
    renderAll()
    showToast(`定型文「${tpl.name}」を削除しました`)
  }

  // Export / Import / Reseed / Reset
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function csvCell(val) {
    const str = String(val ?? "")
    return `"${str.replace(/"/g, '""')}"`
  }

  function exportCsv() {
    const tagMap = new Map(state.tags.map((t) => [t.id, t.name]))
    const headers = [
      "ID",
      "商談タイトル",
      "相手会社・担当者",
      "実施日",
      "営業担当",
      "ステータス",
      "録画URL",
      "課題・懸念タグ",
      "要点クリップ数",
      "タイムスタンプ要点",
      "次回フォロー内容",
      "更新日時",
    ]

    const rows = state.calls.map((c) => {
      const clips = parseTimestampLines(c.timestamps)
      const tagNames = (c.tagIds || [])
        .map((id) => tagMap.get(id))
        .filter(Boolean)
        .join(" / ")
      return [
        c.id,
        c.title,
        c.company,
        c.date,
        c.owner,
        c.status,
        c.recordingUrl,
        tagNames,
        clips.length,
        c.timestamps,
        c.nextFollowup,
        c.updatedAt,
      ]
        .map(csvCell)
        .join(",")
    })

    const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `tldv-daitai-calls-${getTodayIso()}.csv`)
    showToast(`CSV（${state.calls.length}件・UTF-8 BOM付き）をダウンロードしました`)
  }

  function exportJson() {
    const payload = {
      ...state,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    downloadBlob(blob, `tldv-daitai-backup-${getTodayIso()}.json`)
    showToast("JSONバックアップを保存しました")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || !Array.isArray(parsed.calls)) {
        showToast("有効なバックアップJSONではありません（calls配列が見つかりません）")
        return
      }
      const normalized = normalizeState(parsed)
      const ok = window.confirm(
        `JSONファイルから復元しますか？\n現在のデータは上書きされます。\n（商談記録：${normalized.calls.length}件 / タグ：${normalized.tags.length}件 / 定型文：${normalized.templates.length}件）`,
      )
      if (!ok) return

      state = normalized
      resetAllEditStates()
      resetFilters()
      persistState()
      renderAll()
      switchTab("list")
      showToast("JSONバックアップからデータを復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    } finally {
      $("importJsonInput").value = ""
    }
  }

  function reseedSampleData() {
    const ok = window.confirm(
      "サンプルデータ（商談6件・タグ4件・定型文3件）を再投入しますか？\n現在のデータは上書きされます。",
    )
    if (!ok) return

    state = createSampleData()
    resetAllEditStates()
    resetFilters()
    persistState()
    renderAll()
    switchTab("list")
    showToast("サンプルデータを再投入しました")
  }

  function resetAllData() {
    const ok = window.confirm(
      "すべてのデータ（商談記録・タグ・定型文）を0件に初期化しますか？\nこの操作は取り消せません。",
    )
    if (!ok) return

    state = {
      version: 1,
      calls: [],
      tags: [],
      templates: [],
    }
    resetAllEditStates()
    resetFilters()
    persistState()
    renderAll()
    switchTab("list")
    showToast("全データを0件に初期化しました")
  }

  function resetAllEditStates() {
    resetCallForm()
    resetTagForm()
    resetTemplateForm()
  }

  function resetFilters() {
    filters = {
      query: "",
      status: "",
      tagId: "",
      owner: "",
      sort: "date_desc",
    }
  }

  function renderAll() {
    renderKpis()
    renderFilterOptions()
    renderStatusChips()
    renderCallList()
    renderTagMasterList()
    renderTemplateMasterList()

    // Preserve currently checked tags in the call form when re-rendering
    const currentChecked = Array.from(
      document.querySelectorAll('input[name="callTagIds"]:checked'),
    ).map((el) => el.value)
    renderFormTagCheckboxes(
      editingCallId
        ? state.calls.find((c) => c.id === editingCallId)?.tagIds || currentChecked
        : currentChecked,
    )
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header new button
    $("headerNewBtn").addEventListener("click", () => {
      resetCallForm()
      switchTab("form")
      $("callTitle").focus()
    })

    // Storage bar & Data folder buttons
    $("barChooseFolderBtn").addEventListener("click", chooseFolder)
    $("barReconnectBtn").addEventListener("click", reconnectFolder)
    $("dataChooseFolderBtn").addEventListener("click", chooseFolder)
    $("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
    $("dataManualSaveFolderBtn").addEventListener("click", () => writeStateToFolder(false))
    $("dataDisconnectFolderBtn").addEventListener("click", disconnectFolder)

    // Filters
    $("searchInput").addEventListener("input", (e) => {
      filters.query = e.target.value
      renderCallList()
    })
    $("statusFilter").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderStatusChips()
      renderCallList()
    })
    $("tagFilter").addEventListener("change", (e) => {
      filters.tagId = e.target.value
      renderCallList()
    })
    $("ownerFilter").addEventListener("change", (e) => {
      filters.owner = e.target.value
      renderCallList()
    })
    $("sortSelect").addEventListener("change", (e) => {
      filters.sort = e.target.value
      renderCallList()
    })
    $("resetFilterBtn").addEventListener("click", () => {
      resetFilters()
      renderFilterOptions()
      renderStatusChips()
      renderCallList()
    })

    // Status chips
    $("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      $("statusFilter").value = filters.status
      renderStatusChips()
      renderCallList()
    })

    // Record list delegated actions
    $("recordList").addEventListener("click", async (e) => {
      const emptyBtn = e.target.closest("[data-empty-action]")
      if (emptyBtn) {
        const act = emptyBtn.dataset.emptyAction
        if (act === "new") {
          resetCallForm()
          switchTab("form")
        } else if (act === "reseed") {
          reseedSampleData()
        } else if (act === "clear-filter") {
          resetFilters()
          renderFilterOptions()
          renderStatusChips()
          renderCallList()
        }
        return
      }

      const actionBtn = e.target.closest("[data-action]")
      if (!actionBtn) return

      const action = actionBtn.dataset.action
      const callId = actionBtn.dataset.id

      if (action === "edit-call") {
        startEditCall(callId)
      } else if (action === "delete-call") {
        const call = state.calls.find((c) => c.id === callId)
        if (!call) return
        const ok = window.confirm(`商談記録「${call.title}（${call.id}）」を削除しますか？`)
        if (!ok) return
        state.calls = state.calls.filter((c) => c.id !== callId)
        if (editingCallId === callId) {
          resetCallForm()
        }
        persistState()
        renderAll()
        showToast(`商談記録（${call.id}）を削除しました`)
      } else if (action === "copy-email") {
        const call = state.calls.find((c) => c.id === callId)
        if (!call) return
        const card = actionBtn.closest(".record-card")
        const selectEl = card?.querySelector('[data-role="tpl-select"]')
        const tplId = selectEl ? selectEl.value : ""
        const emailText = buildFollowupEmailText(call, tplId)
        const copied = await copyTextToClipboard(emailText)
        if (copied) {
          showToast("フォローメール本文をクリップボードにコピーしました")
        } else {
          showToast("コピーに失敗しました。ブラウザの権限設定をご確認ください")
        }
      }
    })

    $("recordList").addEventListener("change", (e) => {
      const select = e.target.closest('[data-action="quick-status"]')
      if (!select) return
      const callId = select.dataset.id
      const newStatus = select.value
      if (!STATUS_LIST.includes(newStatus)) return
      const idx = state.calls.findIndex((c) => c.id === callId)
      if (idx === -1) return
      state.calls[idx] = {
        ...state.calls[idx],
        status: newStatus,
        updatedAt: new Date().toISOString(),
      }
      persistState()
      renderKpis()
      renderStatusChips()
      renderCallList()
      showToast(`${callId} のステータスを「${newStatus}」に更新しました`)
    })

    // Call form
    $("callForm").addEventListener("submit", handleCallFormSubmit)
    $("resetCallFormBtn").addEventListener("click", () => {
      resetCallForm()
      showToast("フォーム入力をクリアしました")
    })
    $("cancelEditBtn").addEventListener("click", () => {
      resetCallForm()
      showToast("編集をキャンセルしました")
    })
    $("insertTimestampBtn").addEventListener("click", () => {
      const ta = $("callTimestamps")
      const prefix = ta.value.trim() ? "\n" : ""
      ta.value += `${prefix}00:00 項目名：要点メモを入力`
      ta.focus()
    })

    // Master forms & lists
    $("tagMasterForm").addEventListener("submit", handleTagFormSubmit)
    $("tagCancelEditBtn").addEventListener("click", resetTagForm)
    $("tagMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-master-action]")
      if (!btn) return
      if (btn.dataset.masterAction === "edit-tag") {
        startEditTag(btn.dataset.id)
      } else if (btn.dataset.masterAction === "delete-tag") {
        deleteTag(btn.dataset.id)
      }
    })

    $("templateMasterForm").addEventListener("submit", handleTemplateFormSubmit)
    $("tplCancelEditBtn").addEventListener("click", resetTemplateForm)
    $("templateMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-master-action]")
      if (!btn) return
      if (btn.dataset.masterAction === "edit-tpl") {
        startEditTemplate(btn.dataset.id)
      } else if (btn.dataset.masterAction === "delete-tpl") {
        deleteTemplate(btn.dataset.id)
      }
    })

    // Data tab actions
    $("exportCsvBtn").addEventListener("click", exportCsv)
    $("exportJsonBtn").addEventListener("click", exportJson)
    $("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (file) importJsonFile(file)
    })
    $("reseedSampleBtn").addEventListener("click", reseedSampleData)
    $("resetAllDataBtn").addEventListener("click", resetAllData)
  }

  function init() {
    state = loadFromLocalStorage()
    resetCallForm()
    bindEvents()
    renderAll()
    initFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
