;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_cacoo_daitai_v1"
  const FS_DB_NAME = "cacoo-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "cacoo-daitai-data.json"

  const CATEGORIES = [
    "営業・受注業務",
    "経理・稟議承認",
    "採用・労務",
    "システム構成・開発",
    "CS・サポート",
  ]

  const STATUS_META = {
    approved: { label: "承認済・運用中", badgeClass: "badge-approved" },
    review: { label: "レビュー中", badgeClass: "badge-review" },
    draft: { label: "下書き", badgeClass: "badge-draft" },
  }

  const NODE_TYPE_META = {
    start: { label: "開始", cssClass: "node-start" },
    process: { label: "処理・作業", cssClass: "node-process" },
    decision: { label: "条件分岐・確認", cssClass: "node-decision" },
    end: { label: "完了", cssClass: "node-end" },
  }

  function createSampleDiagrams() {
    return [
      {
        id: "cc-1",
        title: "新規受注〜請求書発行・入金消込フロー",
        category: "営業・受注業務",
        status: "approved",
        owner: "営業企画・佐藤",
        version: "v2.1",
        updatedAt: "2026-12-06",
        nodes: [
          {
            id: "n1",
            type: "start",
            role: "営業担当",
            title: "注文書受領・案件台帳登録",
            note: "PDFを案件フォルダへ格納",
          },
          {
            id: "n2",
            type: "decision",
            role: "営業部長",
            title: "与信・粗利率基準（30%以上）チェック",
            note: "基準未満は役員決裁へ回付",
          },
          {
            id: "n3",
            type: "process",
            role: "経理部",
            title: "請求書PDF発行＆顧客へ送付",
            note: "適格請求書番号を自動印字",
          },
          {
            id: "n4",
            type: "end",
            role: "経理部",
            title: "着金確認・入金消込完了",
            note: "月末締め翌月末払い基準",
          },
        ],
        comments: [
          {
            id: "rc-1",
            author: "経理部・田中",
            text: "2番目の与信チェックに「新規取引先は反社チェック必須」の注記を追加済みです。",
            resolved: true,
            createdAt: "2026-12-05 15:10",
          },
        ],
        revisions: [
          {
            version: "v2.1",
            author: "営業企画・佐藤",
            date: "2026-12-06",
            summary: "インボイス対応の注記を追記",
          },
          {
            version: "v2.0",
            author: "経理部・田中",
            date: "2026-11-28",
            summary: "与信チェック分岐ステップを追加",
          },
        ],
      },
      {
        id: "cc-2",
        title: "経費精算・稟議承認ワークフロー（5万円分岐）",
        category: "経理・稟議承認",
        status: "approved",
        owner: "総務経理・田中",
        version: "v1.4",
        updatedAt: "2026-12-04",
        nodes: [
          {
            id: "n1",
            type: "start",
            role: "申請者",
            title: "領収書撮影＆経費フォーム申請",
            note: "インボイス番号・勘定科目を入力",
          },
          {
            id: "n2",
            type: "decision",
            role: "上長",
            title: "金額5万円以上か判定",
            note: "5万円未満は部長承認で確定",
          },
          {
            id: "n3",
            type: "process",
            role: "役員・経理",
            title: "役員決裁＆仕訳データ作成",
            note: "毎週水曜に振込バッチ作成",
          },
          {
            id: "n4",
            type: "end",
            role: "経理部",
            title: "振込完了・証憑アーカイブ",
            note: "電帳法フォルダへ7年保管",
          },
        ],
        comments: [],
        revisions: [
          {
            version: "v1.4",
            author: "総務経理・田中",
            date: "2026-12-04",
            summary: "電帳法アーカイブ手順を明記",
          },
        ],
      },
      {
        id: "cc-3",
        title: "中途採用 書類選考〜内定承諾オンボーディング図",
        category: "採用・労務",
        status: "review",
        owner: "人事部・渡辺",
        version: "v1.2",
        updatedAt: "2026-12-05",
        nodes: [
          {
            id: "n1",
            type: "start",
            role: "人事担当",
            title: "応募受付・書類スクリーニング",
            note: "48時間以内に一次返信",
          },
          {
            id: "n2",
            type: "process",
            role: "現場リーダー",
            title: "カジュアル面談＆スキル確認",
            note: "評価シートへ所感を記録",
          },
          {
            id: "n3",
            type: "decision",
            role: "役員",
            title: "最終面接・オファー条件承認",
            note: "年収レンジと入社希望日を確認",
          },
          {
            id: "n4",
            type: "end",
            role: "人事・情シス",
            title: "内定承諾・PC＆アカウント手配",
            note: "入社2週間前までに発送",
          },
        ],
        comments: [
          {
            id: "rc-2",
            author: "情シス・中村",
            text: "PC手配のリードタイムを「入社2週間前」から「3週間前」へ前倒ししたいです。",
            resolved: false,
            createdAt: "2026-12-05 18:20",
          },
        ],
        revisions: [
          {
            version: "v1.2",
            author: "人事部・渡辺",
            date: "2026-12-05",
            summary: "情シスアカウント手配ステップを追加",
          },
        ],
      },
      {
        id: "cc-4",
        title: "本番障害発生時の一次切り分け・エスカレーション図",
        category: "システム構成・開発",
        status: "approved",
        owner: "SRE・中村",
        version: "v3.0",
        updatedAt: "2026-12-03",
        nodes: [
          {
            id: "n1",
            type: "start",
            role: "監視アラート",
            title: "死活監視・エラー率急増を検知",
            note: "Slack #ops-alert へ即時通知",
          },
          {
            id: "n2",
            type: "decision",
            role: "当番エンジニア",
            title: "影響範囲判定（全顧客 / 一部）",
            note: "10分以内に一次報を共有",
          },
          {
            id: "n3",
            type: "process",
            role: "開発・CS",
            title: "ロールバック実施＆ステータス公開",
            note: "顧客向けお詫び文を同時配信",
          },
          {
            id: "n4",
            type: "end",
            role: "SRE",
            title: "復旧宣言＆ポストモーテム作成",
            note: "翌営業日中に再発防止策を起票",
          },
        ],
        comments: [],
        revisions: [
          {
            version: "v3.0",
            author: "SRE・中村",
            date: "2026-12-03",
            summary: "10分以内の一次報ルールを明文化",
          },
        ],
      },
      {
        id: "cc-5",
        title: "問い合わせ一次受付〜FAQ改善フィードバック循環",
        category: "CS・サポート",
        status: "review",
        owner: "CS・鈴木",
        version: "v1.1",
        updatedAt: "2026-12-02",
        nodes: [
          {
            id: "n1",
            type: "start",
            role: "CS窓口",
            title: "メール・チャット問い合わせ受信",
            note: "カテゴリタグを自動付与",
          },
          {
            id: "n2",
            type: "decision",
            role: "CS担当",
            title: "既存FAQで即時回答可能か判定",
            note: "不可の場合は開発チームへ調査依頼",
          },
          {
            id: "n3",
            type: "process",
            role: "CS担当",
            title: "回答送信＆FAQ記事を新規追記",
            note: "同種質問が月3件以上で記事化",
          },
          {
            id: "n4",
            type: "end",
            role: "CSリーダー",
            title: "チケットクローズ・満足度集計",
            note: "週次レポートへ反映",
          },
        ],
        comments: [],
        revisions: [
          {
            version: "v1.1",
            author: "CS・鈴木",
            date: "2026-12-02",
            summary: "FAQ記事化基準（月3件以上）を追加",
          },
        ],
      },
      {
        id: "cc-6",
        title: "展示会リード獲得〜インサイドセールス商談化フロー",
        category: "営業・受注業務",
        status: "draft",
        owner: "マーケ・山田",
        version: "v0.9",
        updatedAt: "2026-12-06",
        nodes: [
          {
            id: "n1",
            type: "start",
            role: "展示会スタッフ",
            title: "名刺スキャン＆温度感タグ入力",
            note: "A/B/Cの3段階で当日中に分類",
          },
          {
            id: "n2",
            type: "process",
            role: "マーケ",
            title: "翌営業日朝にお礼メール＋資料送付",
            note: "開封・クリックを計測",
          },
          {
            id: "n3",
            type: "decision",
            role: "IS担当",
            title: "架電ヒアリング・BANT条件確認",
            note: "時期明確ならフィールドセールスへ",
          },
          {
            id: "n4",
            type: "end",
            role: "営業担当",
            title: "初回商談日程確定・CRM登録",
            note: "商談メモテンプレート自動展開",
          },
        ],
        comments: [],
        revisions: [
          {
            version: "v0.9",
            author: "マーケ・山田",
            date: "2026-12-06",
            summary: "初稿ドラフト作成",
          },
        ],
      },
    ]
  }

  function createDefaultState() {
    const list = createSampleDiagrams()
    return {
      activeTab: "diagrams",
      selectedDiagramId: list[0].id,
      filter: {
        query: "",
        category: "all",
        status: "all",
      },
      diagrams: list,
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        filter: { ...base.filter, ...(parsed.filter || {}) },
        diagrams: Array.isArray(parsed.diagrams) ? parsed.diagrams : base.diagrams,
      }
    } catch {
      return createDefaultState()
    }
  }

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
          if (parsed && Array.isArray(parsed.diagrams)) {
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

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。")
      }
      document.body.removeChild(ta)
    }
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
      if (state.activeTab === "data") renderDataTab()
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
        if (state.activeTab === "data") renderDataTab()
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
    if (state.activeTab === "data") renderDataTab()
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

  function getSelectedDiagram() {
    if (!state.diagrams.length) return null
    const found = state.diagrams.find((d) => d.id === state.selectedDiagramId)
    if (found) return found
    state.selectedDiagramId = state.diagrams[0].id
    return state.diagrams[0]
  }

  function buildMermaidText(diagram) {
    const lines = ["flowchart TD"]
    ;(diagram.nodes || []).forEach((n, idx) => {
      const id = `S${idx + 1}`
      const safeLabel = `${n.role ? `[${n.role}] ` : ""}${n.title}`.replace(/"/g, "'")
      if (n.type === "start" || n.type === "end") {
        lines.push(`  ${id}(["${safeLabel}"])`)
      } else if (n.type === "decision") {
        lines.push(`  ${id}{"${safeLabel}"}`)
      } else {
        lines.push(`  ${id}["${safeLabel}"]`)
      }
      if (idx > 0) {
        lines.push(`  S${idx} --> ${id}`)
      }
    })
    return lines.join("\n")
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openNewDiagramModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">新しい業務フロー・図解を作成</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="new-diagram-form">
          <div class="form-group">
            <label class="form-label" for="nd-title">図解タイトル</label>
            <input type="text" id="nd-title" class="form-input" placeholder="例：新規顧客アカウント発行〜初期設定フロー" required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="nd-cat">カテゴリ</label>
              <select id="nd-cat" class="form-select">
                ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="nd-owner">作成者・管理担当</label>
              <input type="text" id="nd-owner" class="form-input" value="業務改善・佐藤" required />
            </div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">作成してエディタを開く</button>
          </div>
        </form>
      </div>
    `

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.addEventListener("click", (e) => {
      if (e.target === root) closeModal()
    })

    document.getElementById("new-diagram-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const today = new Date().toISOString().slice(0, 10)
      const owner = document.getElementById("nd-owner").value.trim()
      const created = {
        id: `cc-${Date.now()}`,
        title: document.getElementById("nd-title").value.trim(),
        category: document.getElementById("nd-cat").value,
        status: "draft",
        owner,
        version: "v1.0",
        updatedAt: today,
        nodes: [
          {
            id: `n-${Date.now()}-1`,
            type: "start",
            role: "起票担当",
            title: "受付・トリガー発生",
            note: "開始条件を記入",
          },
          {
            id: `n-${Date.now()}-2`,
            type: "process",
            role: "実務担当",
            title: "確認・処理ステップ",
            note: "作業内容とツールを記入",
          },
          {
            id: `n-${Date.now()}-3`,
            type: "end",
            role: "確認者",
            title: "完了・記録保存",
            note: "完了条件を記入",
          },
        ],
        comments: [],
        revisions: [{ version: "v1.0", author: owner, date: today, summary: "新規作成" }],
      }
      state.diagrams.unshift(created)
      state.selectedDiagramId = created.id
      persistState()
      closeModal()
      showToast("新しい業務フローを作成しました")
      switchTab("editor")
    })
  }

  // Tab 1: Diagram Library
  function renderDiagramsTab() {
    const panel = document.getElementById("tab-diagrams")
    const flt = state.filter
    const q = flt.query.trim().toLowerCase()

    const filtered = state.diagrams.filter((d) => {
      if (flt.category !== "all" && d.category !== flt.category) return false
      if (flt.status !== "all" && d.status !== flt.status) return false
      if (q) {
        const nodeText = (d.nodes || []).map((n) => `${n.role} ${n.title}`).join(" ")
        const hay = `${d.title} ${d.owner} ${d.category} ${nodeText}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const totalNodes = state.diagrams.reduce((s, d) => s + (d.nodes ? d.nodes.length : 0), 0)
    const unresolvedComments = state.diagrams.reduce(
      (s, d) => s + (d.comments || []).filter((c) => !c.resolved).length,
      0,
    )
    const approvedCount = state.diagrams.filter((d) => d.status === "approved").length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録業務フロー数</div>
          <div class="kpi-value primary">${state.diagrams.length}件</div>
          <div class="kpi-sub">社内図解ライブラリ</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">承認済・運用中</div>
          <div class="kpi-value success">${approvedCount}件</div>
          <div class="kpi-sub">標準マニュアル確定</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">構成ノード総数</div>
          <div class="kpi-value accent">${totalNodes}個</div>
          <div class="kpi-sub">ステップ・分岐合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未解決レビュー指摘</div>
          <div class="kpi-value" style="color:${unresolvedComments > 0 ? "var(--warning)" : "var(--success)"};">${unresolvedComments}件</div>
          <div class="kpi-sub">確認待ちコメント</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">業務フロー・図解一覧（${filtered.length}件）</h2>
            <p class="card-subtitle">各業務フローを開いてノード構成の編集・CSSフロープレビュー・レビュー管理を行えます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-diagram">＋ 新規フローを作成</button>
        </div>

        <div class="filter-bar">
          <input type="search" id="diag-search" class="form-input" placeholder="タイトル・担当・ステップ名で検索..." value="${escapeHtml(flt.query)}" />
          <select id="diag-cat" class="form-select">
            <option value="all" ${flt.category === "all" ? "selected" : ""}>すべてのカテゴリ</option>
            ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${flt.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
          </select>
          <select id="diag-status" class="form-select">
            <option value="all" ${flt.status === "all" ? "selected" : ""}>すべてのステータス</option>
            ${Object.entries(STATUS_META)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${flt.status === k ? "selected" : ""}>${v.label}</option>`,
              )
              .join("")}
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">該当する業務フローがありません。</div>`
            : `
          <div class="diagram-grid">
            ${filtered
              .map((d) => {
                const sm = STATUS_META[d.status] || STATUS_META.draft
                return `
                  <article class="diagram-card ${d.id === state.selectedDiagramId ? "selected" : ""}">
                    <div class="diagram-top">
                      <div>
                        <h3 class="diagram-title">${escapeHtml(d.title)}</h3>
                        <div style="font-size:0.78rem;color:var(--text-muted);margin-top:3px;">
                          担当：<strong>${escapeHtml(d.owner)}</strong> / ${escapeHtml(d.version)} / 更新 ${escapeHtml(d.updatedAt)}
                        </div>
                      </div>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <span class="badge badge-cat">${escapeHtml(d.category)}</span>
                        <span class="badge ${sm.badgeClass}">${sm.label}</span>
                      </div>
                    </div>

                    <div class="diagram-mini-flow">
                      ${(d.nodes || [])
                        .map(
                          (n, i) =>
                            `${i > 0 ? "<span>→</span>" : ""}<span class="mini-node">${escapeHtml(n.title)}</span>`,
                        )
                        .join("")}
                    </div>

                    <div class="btn-row">
                      <button type="button" class="btn btn-primary btn-sm" data-open-editor="${d.id}">エディタで編集</button>
                      <button type="button" class="btn btn-sm" data-open-review="${d.id}">レビュー (${(d.comments || []).length})</button>
                      <button type="button" class="btn btn-sm" data-dup-diag="${d.id}">複製</button>
                      <button type="button" class="btn btn-danger btn-sm" data-del-diag="${d.id}">削除</button>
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

    document.getElementById("btn-new-diagram").addEventListener("click", openNewDiagramModal)
    document.getElementById("diag-search").addEventListener("input", (e) => {
      state.filter.query = e.target.value
      persistState()
      renderDiagramsTab()
    })
    document.getElementById("diag-cat").addEventListener("change", (e) => {
      state.filter.category = e.target.value
      persistState()
      renderDiagramsTab()
    })
    document.getElementById("diag-status").addEventListener("change", (e) => {
      state.filter.status = e.target.value
      persistState()
      renderDiagramsTab()
    })

    panel.querySelectorAll("[data-open-editor]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedDiagramId = btn.getAttribute("data-open-editor")
        switchTab("editor")
      })
    })
    panel.querySelectorAll("[data-open-review]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedDiagramId = btn.getAttribute("data-open-review")
        switchTab("reviews")
      })
    })
    panel.querySelectorAll("[data-dup-diag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = state.diagrams.find((d) => d.id === btn.getAttribute("data-dup-diag"))
        if (!src) return
        const copy = JSON.parse(JSON.stringify(src))
        copy.id = `cc-${Date.now()}`
        copy.title = `${src.title}（コピー）`
        copy.status = "draft"
        copy.updatedAt = new Date().toISOString().slice(0, 10)
        state.diagrams.unshift(copy)
        state.selectedDiagramId = copy.id
        persistState()
        renderDiagramsTab()
        showToast("業務フローを複製しました")
      })
    })
    panel.querySelectorAll("[data-del-diag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-diag")
        if (!window.confirm("この業務フロー図解を削除しますか？")) return
        state.diagrams = state.diagrams.filter((d) => d.id !== id)
        if (state.selectedDiagramId === id) {
          state.selectedDiagramId = state.diagrams[0] ? state.diagrams[0].id : null
        }
        persistState()
        renderAll()
        showToast("業務フローを削除しました")
      })
    })
  }

  // Tab 2: Node & Step Editor with Pure CSS Flow Preview
  function renderEditorTab() {
    const panel = document.getElementById("tab-editor")
    const diagram = getSelectedDiagram()

    if (!diagram) {
      panel.innerHTML = `<div class="card"><div class="empty-state">編集する図解がありません。一覧タブから新規作成してください。</div></div>`
      return
    }

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">編集対象の業務フロー</h2>
            <p class="card-subtitle">ステップを編集すると右側のCSSフロープレビューが即時更新されます。</p>
          </div>
          <div class="btn-row">
            <select id="ed-diagram-select" class="form-select" style="width:auto;max-width:340px;">
              ${state.diagrams.map((d) => `<option value="${d.id}" ${d.id === diagram.id ? "selected" : ""}>${escapeHtml(d.title)}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-accent btn-sm" id="btn-copy-mermaid">Mermaid記法をコピー</button>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ed-title">図解タイトル</label>
            <input type="text" id="ed-title" class="form-input" value="${escapeHtml(diagram.title)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ed-status">ステータス</label>
            <select id="ed-status" class="form-select">
              ${Object.entries(STATUS_META)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${diagram.status === k ? "selected" : ""}>${v.label}</option>`,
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
              <h2 class="card-title">ノード＆ステップ構成（${(diagram.nodes || []).length}件）</h2>
              <p class="card-subtitle">種別（開始・処理・分岐・完了）・担当部署・手順メモを編集できます。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-node">＋ ステップ追加</button>
          </div>

          <div class="step-editor-list">
            ${(diagram.nodes || [])
              .map(
                (n, idx) => `
              <div class="step-row">
                <div class="step-row-top">
                  <strong>Step ${idx + 1}</strong>
                  <div class="btn-row">
                    ${idx > 0 ? `<button type="button" class="btn btn-xs" data-node-up="${idx}">↑ 上へ</button>` : ""}
                    ${idx < diagram.nodes.length - 1 ? `<button type="button" class="btn btn-xs" data-node-down="${idx}">↓ 下へ</button>` : ""}
                    <button type="button" class="btn btn-danger btn-xs" data-node-del="${idx}">削除</button>
                  </div>
                </div>
                <div class="form-row">
                  <select class="form-select node-type-input" data-idx="${idx}">
                    ${Object.entries(NODE_TYPE_META)
                      .map(
                        ([k, v]) =>
                          `<option value="${k}" ${n.type === k ? "selected" : ""}>${v.label}</option>`,
                      )
                      .join("")}
                  </select>
                  <input type="text" class="form-input node-role-input" data-idx="${idx}" value="${escapeHtml(n.role || "")}" placeholder="担当部署・役割" />
                </div>
                <input type="text" class="form-input node-title-input" data-idx="${idx}" value="${escapeHtml(n.title || "")}" placeholder="ステップ名（例：上長承認チェック）" />
                <input type="text" class="form-input node-note-input" data-idx="${idx}" value="${escapeHtml(n.note || "")}" placeholder="補足メモ・分岐条件など" />
              </div>
            `,
              )
              .join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">CSSフロープレビュー（リアルタイム描画）</h2>
              <p class="card-subtitle">SVGを使わず軽量HTML/CSSのみで業務フローを視覚化しています。</p>
            </div>
          </div>

          <div class="flow-canvas" id="flow-preview-canvas">
            ${renderFlowPreviewHtml(diagram)}
          </div>
        </div>
      </div>
    `

    const refreshPreview = () => {
      diagram.updatedAt = new Date().toISOString().slice(0, 10)
      const canvas = document.getElementById("flow-preview-canvas")
      if (canvas) canvas.innerHTML = renderFlowPreviewHtml(diagram)
      persistState()
    }

    document.getElementById("ed-diagram-select").addEventListener("change", (e) => {
      state.selectedDiagramId = e.target.value
      persistState()
      renderEditorTab()
    })

    document.getElementById("ed-title").addEventListener("input", (e) => {
      diagram.title = e.target.value
      refreshPreview()
    })
    document.getElementById("ed-status").addEventListener("change", (e) => {
      diagram.status = e.target.value
      refreshPreview()
    })

    document.getElementById("btn-copy-mermaid").addEventListener("click", () => {
      copyToClipboard(buildMermaidText(diagram), "Mermaid記法（flowchart TD）をコピーしました")
    })

    document.getElementById("btn-add-node").addEventListener("click", () => {
      diagram.nodes = diagram.nodes || []
      diagram.nodes.push({
        id: `n-${Date.now()}`,
        type: "process",
        role: "担当部署",
        title: "新しい処理ステップ",
        note: "",
      })
      diagram.updatedAt = new Date().toISOString().slice(0, 10)
      persistState()
      renderEditorTab()
      showToast("新しいステップを追加しました")
    })

    panel.querySelectorAll(".node-type-input").forEach((el) => {
      el.addEventListener("change", () => {
        diagram.nodes[Number(el.getAttribute("data-idx"))].type = el.value
        refreshPreview()
      })
    })
    panel.querySelectorAll(".node-role-input").forEach((el) => {
      el.addEventListener("input", () => {
        diagram.nodes[Number(el.getAttribute("data-idx"))].role = el.value
        refreshPreview()
      })
    })
    panel.querySelectorAll(".node-title-input").forEach((el) => {
      el.addEventListener("input", () => {
        diagram.nodes[Number(el.getAttribute("data-idx"))].title = el.value
        refreshPreview()
      })
    })
    panel.querySelectorAll(".node-note-input").forEach((el) => {
      el.addEventListener("input", () => {
        diagram.nodes[Number(el.getAttribute("data-idx"))].note = el.value
        refreshPreview()
      })
    })

    panel.querySelectorAll("[data-node-up]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-node-up"))
        if (idx <= 0) return
        const tmp = diagram.nodes[idx - 1]
        diagram.nodes[idx - 1] = diagram.nodes[idx]
        diagram.nodes[idx] = tmp
        persistState()
        renderEditorTab()
      })
    })
    panel.querySelectorAll("[data-node-down]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-node-down"))
        if (idx >= diagram.nodes.length - 1) return
        const tmp = diagram.nodes[idx + 1]
        diagram.nodes[idx + 1] = diagram.nodes[idx]
        diagram.nodes[idx] = tmp
        persistState()
        renderEditorTab()
      })
    })
    panel.querySelectorAll("[data-node-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-node-del"))
        if (diagram.nodes.length <= 1) {
          showToast("最低1つのステップが必要です")
          return
        }
        diagram.nodes.splice(idx, 1)
        persistState()
        renderEditorTab()
      })
    })
  }

  function renderFlowPreviewHtml(diagram) {
    const nodes = diagram.nodes || []
    if (!nodes.length) return `<div class="empty-state">ノードがありません</div>`
    return nodes
      .map((n, idx) => {
        const meta = NODE_TYPE_META[n.type] || NODE_TYPE_META.process
        return `
          ${idx > 0 ? `<div class="flow-arrow" aria-hidden="true">↓</div>` : ""}
          <div class="flow-node ${meta.cssClass}">
            <div class="flow-node-head">
              <span>${meta.label}</span>
              ${n.role ? `<span>担当：${escapeHtml(n.role)}</span>` : ""}
            </div>
            <div class="flow-node-title">${escapeHtml(n.title || "（名称未入力）")}</div>
            ${n.note ? `<div class="flow-node-note">${escapeHtml(n.note)}</div>` : ""}
          </div>
        `
      })
      .join("")
  }

  // Tab 3: Reviews & Revision History
  function renderReviewsTab() {
    const panel = document.getElementById("tab-reviews")
    const diagram = getSelectedDiagram()

    if (!diagram) {
      panel.innerHTML = `<div class="card"><div class="empty-state">図解が登録されていません。</div></div>`
      return
    }

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">レビュー・改訂履歴の対象図解</h2>
            <p class="card-subtitle">現行バージョン：<strong>${escapeHtml(diagram.version)}</strong>（更新日：${escapeHtml(diagram.updatedAt)}）</p>
          </div>
          <select id="rev-diag-select" class="form-select" style="max-width:400px;">
            ${state.diagrams.map((d) => `<option value="${d.id}" ${d.id === diagram.id ? "selected" : ""}>${escapeHtml(d.title)}（${escapeHtml(d.version)}）</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">レビューコメント（${(diagram.comments || []).length}件）</h2>
          <p class="card-subtitle">関係部署からの修正依頼や確認完了ステータスを管理します。</p>

          <form id="add-rev-comment" style="margin-top:12px;">
            <div class="form-group">
              <label class="form-label" for="rc-author">レビュアー</label>
              <input type="text" id="rc-author" class="form-input" value="経理部・田中" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="rc-text">指摘・コメント</label>
              <textarea id="rc-text" class="form-textarea" placeholder="例：Step 2の承認条件に金額上限を明記してください。" required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">コメントを登録</button>
          </form>

          <div class="item-list">
            ${
              !(diagram.comments && diagram.comments.length)
                ? `<div class="empty-state">レビューコメントはまだありません。</div>`
                : diagram.comments
                    .map(
                      (c, idx) => `
                  <div class="item-box">
                    <div class="item-box-head">
                      <span><strong>${escapeHtml(c.author)}</strong>（${escapeHtml(c.createdAt)}）</span>
                      <button type="button" class="btn btn-xs ${c.resolved ? "btn-accent" : "btn-warning"}" data-toggle-rc="${idx}">
                        ${c.resolved ? "✓ 解決済" : "未解決"}
                      </button>
                    </div>
                    <div style="font-size:0.86rem;word-break:break-word;">${escapeHtml(c.text)}</div>
                  </div>
                `,
                    )
                    .join("")
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">改訂履歴（バージョン管理）</h2>
          <p class="card-subtitle">業務ルール変更の経緯を版数つきで記録できます。</p>

          <form id="add-revision-form" style="margin-top:12px;">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="rv-ver">新バージョン</label>
                <input type="text" id="rv-ver" class="form-input" placeholder="例：v2.2" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="rv-author">改訂者</label>
                <input type="text" id="rv-author" class="form-input" value="${escapeHtml(diagram.owner)}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="rv-summary">変更内容の要約</label>
              <input type="text" id="rv-summary" class="form-input" placeholder="例：承認ステップを1段階簡素化" required />
            </div>
            <button type="submit" class="btn btn-accent btn-sm">改訂履歴を記録する</button>
          </form>

          <div class="item-list">
            ${(diagram.revisions || [])
              .map(
                (r) => `
              <div class="item-box">
                <div class="item-box-head">
                  <span><span class="badge badge-cat">${escapeHtml(r.version)}</span> <strong>${escapeHtml(r.author)}</strong></span>
                  <span>${escapeHtml(r.date)}</span>
                </div>
                <div style="font-size:0.86rem;word-break:break-word;">${escapeHtml(r.summary)}</div>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      </div>
    `

    document.getElementById("rev-diag-select").addEventListener("change", (e) => {
      state.selectedDiagramId = e.target.value
      persistState()
      renderReviewsTab()
    })

    document.getElementById("add-rev-comment").addEventListener("submit", (e) => {
      e.preventDefault()
      diagram.comments = diagram.comments || []
      diagram.comments.unshift({
        id: `rc-${Date.now()}`,
        author: document.getElementById("rc-author").value.trim(),
        text: document.getElementById("rc-text").value.trim(),
        resolved: false,
        createdAt: new Date().toLocaleString("ja-JP", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
      })
      persistState()
      renderReviewsTab()
      showToast("レビューコメントを追加しました")
    })

    panel.querySelectorAll("[data-toggle-rc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-toggle-rc"))
        diagram.comments[idx].resolved = !diagram.comments[idx].resolved
        persistState()
        renderReviewsTab()
      })
    })

    document.getElementById("add-revision-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const ver = document.getElementById("rv-ver").value.trim()
      const today = new Date().toISOString().slice(0, 10)
      diagram.version = ver
      diagram.updatedAt = today
      diagram.revisions = diagram.revisions || []
      diagram.revisions.unshift({
        version: ver,
        author: document.getElementById("rv-author").value.trim(),
        date: today,
        summary: document.getElementById("rv-summary").value.trim(),
      })
      persistState()
      renderReviewsTab()
      showToast(`改訂履歴（${ver}）を記録しました`)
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
            登録されている全業務フローとステップ構成をUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            業務フロー・ノード構成・レビューコメント・改訂履歴をまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプル業務フロー6件を復元するか、全図解を0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件を復元</button>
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

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "ID",
        "図解タイトル",
        "カテゴリ",
        "ステータス",
        "担当",
        "バージョン",
        "更新日",
        "ノード数",
        "ステップ一覧",
        "レビュー件数",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.diagrams.map((d) => [
        d.id,
        d.title,
        d.category,
        (STATUS_META[d.status] && STATUS_META[d.status].label) || d.status,
        d.owner,
        d.version,
        d.updatedAt,
        (d.nodes || []).length,
        (d.nodes || []).map((n, i) => `${i + 1}.${n.title}(${n.role || "-"})`).join(" → "),
        (d.comments || []).length,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`cacoo-daitai-flows-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `cacoo-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.diagrams)) {
          showToast("有効なバックアップJSONではありません。")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在の業務フロー一覧をサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全業務フローを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.diagrams = []
      state.selectedDiagramId = null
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
    if (tabName === "diagrams") renderDiagramsTab()
    if (tabName === "editor") renderEditorTab()
    if (tabName === "reviews") renderReviewsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderDiagramsTab()
    renderEditorTab()
    renderReviewsTab()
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
