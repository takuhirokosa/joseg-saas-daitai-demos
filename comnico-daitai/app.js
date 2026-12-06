;(() => {
  "use strict"

  const STORAGE_KEY = "comnico_daitai_app_v1"
  const FS_DB_NAME = "comnico_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "comnico-daitai-data.json"

  const WORKFLOW_STATUSES = [
    "下書き",
    "一次承認待ち",
    "最終承認待ち",
    "承認済・予約OK",
    "差し戻し",
    "投稿済",
  ]

  const COMPLIANCE_ITEMS = [
    { id: "chk_typo", label: "誤字脱字・リンク先URL・日時の事実確認を完了した" },
    { id: "chk_copyright", label: "画像・引用元・人物の肖像権・著作権許諾を確認した" },
    { id: "chk_adlaw", label: "景表法・薬機法・PR/広告表記（ステマ規制）を確認した" },
    { id: "chk_sensitivity", label: "差別・政治・宗教・災害時配慮など炎上リスク表現がない" },
    { id: "chk_privacy", label: "社外秘情報・顧客の個人情報・背景の映り込みがない" },
    { id: "chk_double", label: "起案者以外の第三者（上長・広報）による確認ルートを設定した" },
  ]

  let state = {
    posts: [],
    accounts: [],
    ngWords: [],
  }

  const ui = {
    activeTab: "board",
    search: "",
    filterAccount: "all",
    filterStatus: "all",
    filterRisk: "all",
    editingId: null,
  }

  const fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    connected: false,
    needsReconnect: false,
    folderName: "",
  }

  let toastTimer = null

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDateOffset(dayOffset) {
    const d = new Date()
    d.setDate(d.getDate() + dayOffset)
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function nowIso() {
    return new Date().toISOString()
  }

  function nowShort() {
    const d = new Date()
    return `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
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
    }, 2800)
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        // fallback below
      }
    }
    const ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.opacity = "0"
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

  function evaluateRisk(body, checks = []) {
    const text = String(body || "")
    const hits = state.ngWords.filter((ng) => ng.word && text.includes(ng.word))
    const checkedCount = Array.isArray(checks) ? checks.length : 0
    const hasHighNg = hits.some((h) => h.severity === "高")

    let level = "低リスク"
    if (hasHighNg || hits.length >= 2 || checkedCount <= 2) {
      level = "高リスク"
    } else if (hits.length === 1 || checkedCount < COMPLIANCE_ITEMS.length) {
      level = "要確認"
    }
    return { level, hits, checkedCount, totalChecks: COMPLIANCE_ITEMS.length }
  }

  function createSeedData() {
    const now = nowIso()
    const accounts = [
      {
        id: "acc_x",
        name: "X 公式（東海精密工業）",
        platform: "X",
        firstApprover: "広報課長・佐藤",
        finalApprover: "マーケティング部長・高橋",
        charLimit: 140,
      },
      {
        id: "acc_ig",
        name: "Instagram 公式（暮らしの精密家電）",
        platform: "Instagram",
        firstApprover: "ブランド担当・中村",
        finalApprover: "マーケティング部長・高橋",
        charLimit: 2200,
      },
      {
        id: "acc_li",
        name: "LinkedIn 公式（採用・技術広報）",
        platform: "LinkedIn",
        firstApprover: "人事採用課長・鈴木",
        finalApprover: "管理本部長・渡辺",
        charLimit: 3000,
      },
    ]

    const ngWords = [
      {
        id: "ng_1",
        word: "日本一",
        category: "景表法（優良誤認）",
        severity: "高",
        advice:
          "客観的な第三者調査の出典・調査年月を明記できない場合は「当社調べ」「好評」等へ変更",
      },
      {
        id: "ng_2",
        word: "絶対",
        category: "断定・誇大表現",
        severity: "高",
        advice: "「〜を目指しています」「当社検証では」など根拠付き表現へ言い換え",
      },
      {
        id: "ng_3",
        word: "最安",
        category: "景表法（有利誤認）",
        severity: "高",
        advice: "比較対象と調査日がない最安表記はNG。「当社従来モデル比でお求めやすく」等へ修正",
      },
      {
        id: "ng_4",
        word: "完全無料",
        category: "条件誤認リスク",
        severity: "中",
        advice: "送料や登録条件がある場合は「参加費無料（要事前申込）」のように条件を併記",
      },
      {
        id: "ng_5",
        word: "100%",
        category: "断定表現",
        severity: "中",
        advice: "保証と誤解される恐れあり。実測値や条件を明示する",
      },
    ]

    const posts = [
      {
        id: "cm_001",
        title: "新製品「静音サーキュレーターTS-40」プレスリリース連動告知",
        accountId: "acc_x",
        author: "広報・伊藤",
        scheduledDate: formatDateOffset(1),
        scheduledTime: "10:00",
        status: "最終承認待ち",
        mediaMemo: "製品白背景カット1枚（法務部スペック表記確認済）＋プレスリリースURL",
        body: "【新製品のお知らせ】本日10時より、図書館並みの静音設計（22dB）を実現した「静音サーキュレーターTS-40」を発表しました。\n東海精密工業のモーター加工技術を家庭向けに凝縮しています。詳細はプレスリリースをご覧ください。",
        checks: [
          "chk_typo",
          "chk_copyright",
          "chk_adlaw",
          "chk_sensitivity",
          "chk_privacy",
          "chk_double",
        ],
        remandReason: "",
        history: [
          `${formatDateOffset(-1)} 14:20 起案（広報・伊藤）`,
          `${formatDateOffset(-1)} 17:05 一次承認済（広報課長・佐藤）`,
        ],
        updatedAt: now,
      },
      {
        id: "cm_002",
        title: "夏の省エネキャンペーン告知（プレゼント企画）",
        accountId: "acc_ig",
        author: "販促・山本",
        scheduledDate: formatDateOffset(2),
        scheduledTime: "19:00",
        status: "差し戻し",
        mediaMemo: "キャンペーンバナー画像（応募規約リンク確認中）",
        body: "【夏の大感謝祭】フォロー＆いいねで最新モデルが当たる！日本一の静音性をぜひご自宅で体感してください。応募は完全無料です！",
        checks: ["chk_typo", "chk_copyright"],
        remandReason:
          "「日本一」「完全無料」が景表法リスクに該当。調査根拠のない最上級表現を削り、応募規約URLと発送対象地域（日本国内限定）を追記して再申請してください。（広報課長・佐藤）",
        history: [
          `${formatDateOffset(-1)} 11:00 起案（販促・山本）`,
          `${formatDateOffset(-1)} 15:40 差し戻し（広報課長・佐藤）`,
        ],
        updatedAt: now,
      },
      {
        id: "cm_003",
        title: "名古屋ものづくりワールド2026 出展ブースご案内",
        accountId: "acc_x",
        author: "広報・伊藤",
        scheduledDate: formatDateOffset(3),
        scheduledTime: "09:00",
        status: "一次承認待ち",
        mediaMemo: "ブース位置マップ画像＋事前来場登録リンク",
        body: "来週開催の「名古屋ものづくりワールド2026」に東海精密工業が出展します（ポートメッセなごや 第3展示館 B-14）。\n省電力小型モーターの実機デモをご用意してお待ちしております。",
        checks: ["chk_typo", "chk_copyright", "chk_adlaw", "chk_sensitivity", "chk_privacy"],
        remandReason: "",
        history: [`${formatDateOffset(0)} 09:15 起案・一次承認申請（広報・伊藤）`],
        updatedAt: now,
      },
      {
        id: "cm_004",
        title: "エンジニア採用インタビュー：機構設計チーム入社3年目の1日",
        accountId: "acc_li",
        author: "採用・加藤",
        scheduledDate: formatDateOffset(4),
        scheduledTime: "08:30",
        status: "承認済・予約OK",
        mediaMemo: "社員インタビュー写真2枚（本人肖像権同意書取得済・試作品モザイク処理済）",
        body: "東海精密工業の機構設計チームで活躍する入社3年目エンジニアのインタビューを公開しました。\nCAD設計から試作評価まで一貫して携われる環境と、育児と両立するフレックス勤務の実態を率直に語っています。",
        checks: [
          "chk_typo",
          "chk_copyright",
          "chk_adlaw",
          "chk_sensitivity",
          "chk_privacy",
          "chk_double",
        ],
        remandReason: "",
        history: [
          `${formatDateOffset(-2)} 10:00 起案（採用・加藤）`,
          `${formatDateOffset(-2)} 13:30 一次承認済（人事採用課長・鈴木）`,
          `${formatDateOffset(-1)} 16:00 最終承認済（管理本部長・渡辺）`,
        ],
        updatedAt: now,
      },
      {
        id: "cm_005",
        title: "【緊急テンプレ】台風接近に伴う直営ショールーム営業時間変更",
        accountId: "acc_x",
        author: "広報・伊藤",
        scheduledDate: formatDateOffset(0),
        scheduledTime: "16:00",
        status: "承認済・予約OK",
        mediaMemo: "テキストのみ（緊急連絡のため画像なし）",
        body: "【営業時間変更のお知らせ】台風接近に伴い、お客様および従業員の安全確保のため、本日名古屋ショールームは17時にて臨時閉館いたします。ご不便をおかけいたしますが、何卒ご理解賜りますようお願い申し上げます。",
        checks: [
          "chk_typo",
          "chk_copyright",
          "chk_adlaw",
          "chk_sensitivity",
          "chk_privacy",
          "chk_double",
        ],
        remandReason: "",
        history: [
          `${formatDateOffset(0)} 10:10 緊急起案（広報・伊藤）`,
          `${formatDateOffset(0)} 10:25 緊急最終承認済（マーケティング部長・高橋）`,
        ],
        updatedAt: now,
      },
      {
        id: "cm_006",
        title: "地元小学生向け・夏の工場見学会開催レポート",
        accountId: "acc_ig",
        author: "広報・伊藤",
        scheduledDate: formatDateOffset(-3),
        scheduledTime: "18:00",
        status: "投稿済",
        mediaMemo: "会場全景3枚（参加児童の顔が写らない後方アングル選定済・学校許可済）",
        body: "先週末、刈谷工場にて地元の小学生24名をお招きした「ものづくり体験見学会」を開催しました。\nモーターが回る仕組みを工作キットで学び、子どもたちの真剣な眼差しに社員一同も大きな刺激を受けました。",
        checks: [
          "chk_typo",
          "chk_copyright",
          "chk_adlaw",
          "chk_sensitivity",
          "chk_privacy",
          "chk_double",
        ],
        remandReason: "",
        history: [
          `${formatDateOffset(-5)} 15:00 起案（広報・伊藤）`,
          `${formatDateOffset(-4)} 11:00 最終承認済（マーケティング部長・高橋）`,
          `${formatDateOffset(-3)} 18:05 投稿完了記録`,
        ],
        updatedAt: now,
      },
    ]

    return { posts, accounts, ngWords }
  }

  /* ---------- IndexedDB & File System Access API ---------- */

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = window.indexedDB.open(FS_DB_NAME, 1)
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

  async function saveDirHandle(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  async function loadDirHandle() {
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

  async function clearDirHandle() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  async function writeStateToFolder() {
    if (!fsState.connected || !fsState.dirHandle) return
    try {
      const fileHandle = await fsState.dirHandle.getFileHandle(FS_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify({ version: 1, savedAt: nowIso(), ...state }, null, 2))
      await writable.close()
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
      renderStorageBar()
      showToast("フォルダへの書き込み権限が切れたため、ブラウザ内保存に切り替えました")
    }
  }

  async function initFolderHandle() {
    if (!fsState.supported) {
      renderStorageBar()
      return
    }
    const handle = await loadDirHandle()
    if (!handle) {
      renderStorageBar()
      return
    }
    fsState.dirHandle = handle
    fsState.folderName = handle.name || "選択済みフォルダ"
    try {
      const perm = await handle.queryPermission({ mode: "readwrite" })
      fsState.connected = perm === "granted"
      fsState.needsReconnect = perm !== "granted"
    } catch {
      fsState.connected = false
      fsState.needsReconnect = true
    }
    renderStorageBar()
  }

  async function connectFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に非対応のため、ブラウザ内保存を使用します")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsState.dirHandle = handle
      fsState.folderName = handle.name || "選択済みフォルダ"
      fsState.connected = true
      fsState.needsReconnect = false
      await saveDirHandle(handle)
      await writeStateToFolder()
      renderStorageBar()
      if (ui.activeTab === "data") renderDataTab()
      showToast(`フォルダ「${fsState.folderName}」へ自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!fsState.dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsState.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsState.connected = true
        fsState.needsReconnect = false
        await writeStateToFolder()
        renderStorageBar()
        if (ui.activeTab === "data") renderDataTab()
        showToast(`フォルダ「${fsState.folderName}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください")
    }
  }

  async function disconnectFolder() {
    fsState.dirHandle = null
    fsState.connected = false
    fsState.needsReconnect = false
    fsState.folderName = ""
    await clearDirHandle()
    renderStorageBar()
    if (ui.activeTab === "data") renderDataTab()
    showToast("フォルダ連携を解除し、ブラウザ内保存へ戻しました")
  }

  /* ---------- Persistence ---------- */

  function sanitizeState(raw) {
    const accounts = Array.isArray(raw?.accounts)
      ? raw.accounts
          .filter((a) => a && typeof a === "object")
          .map((a) => ({
            id: String(a.id || generateId("acc")),
            name: String(a.name || "公式アカウント").trim(),
            platform: String(a.platform || "X").trim(),
            firstApprover: String(a.firstApprover || "一次承認者").trim(),
            finalApprover: String(a.finalApprover || "最終承認者").trim(),
            charLimit: Math.max(1, Number.parseInt(a.charLimit, 10) || 140),
          }))
      : []

    const ngWords = Array.isArray(raw?.ngWords)
      ? raw.ngWords
          .filter((n) => n && typeof n === "object")
          .map((n) => ({
            id: String(n.id || generateId("ng")),
            word: String(n.word || "").trim(),
            category: String(n.category || "表現確認").trim(),
            severity: n.severity === "高" ? "高" : "中",
            advice: String(n.advice || "").trim(),
          }))
          .filter((n) => n.word)
      : []

    const posts = Array.isArray(raw?.posts)
      ? raw.posts
          .filter((p) => p && typeof p === "object")
          .map((p) => ({
            id: String(p.id || generateId("cm")),
            title: String(p.title || "無題の投稿案").trim(),
            accountId: String(p.accountId || accounts[0]?.id || ""),
            author: String(p.author || "担当者").trim(),
            scheduledDate: String(p.scheduledDate || formatDateOffset(0)),
            scheduledTime: String(p.scheduledTime || "10:00"),
            status: WORKFLOW_STATUSES.includes(p.status) ? p.status : "下書き",
            mediaMemo: String(p.mediaMemo || "").trim(),
            body: String(p.body || ""),
            checks: Array.isArray(p.checks) ? p.checks.map(String) : [],
            remandReason: String(p.remandReason || "").trim(),
            history: Array.isArray(p.history) ? p.history.map(String) : [],
            updatedAt: String(p.updatedAt || nowIso()),
          }))
      : []

    return { posts, accounts, ngWords }
  }

  function loadState() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        state = createSeedData()
        saveState({ skipFolder: true })
        return
      }
      state = sanitizeState(JSON.parse(saved))
    } catch {
      state = createSeedData()
    }
  }

  function saveState(options = {}) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ内ストレージへの保存に失敗しました")
    }
    if (!options.skipFolder && fsState.connected) {
      void writeStateToFolder()
    }
  }

  function getAccount(id) {
    return state.accounts.find((a) => a.id === id) || null
  }

  /* ---------- Rendering ---------- */

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")

    let text = "保存先：ブラウザ内（localStorage）に自動保存中"
    let buttons = ""

    if (fsState.supported) {
      if (fsState.connected) {
        bar.classList.add("is-connected")
        text = `保存先：PCフォルダ「${fsState.folderName} / ${FS_FILENAME}」に自動保存中`
      } else if (fsState.needsReconnect) {
        bar.classList.add("is-reconnect")
        text = `保存先：ブラウザ内保存中（前回フォルダ「${fsState.folderName}」は再接続で再開）`
        buttons = `<button type="button" class="btn btn-warning btn-sm" data-fs="reconnect">フォルダへ再接続</button>`
      } else {
        buttons = `<button type="button" class="btn btn-sm" data-fs="connect">PCフォルダ自動保存を設定</button>`
      }
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <span class="storage-status-text">${escapeHtml(text)}</span>
        <div class="btn-row">${buttons}</div>
      </div>
    `
  }

  function renderTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === ui.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== ui.activeTab)
    })
  }

  function renderBoardTab() {
    const el = document.getElementById("tab-board")
    const q = ui.search.trim().toLowerCase()

    const total = state.posts.length
    const waiting = state.posts.filter(
      (p) => p.status === "一次承認待ち" || p.status === "最終承認待ち",
    ).length
    const approved = state.posts.filter((p) => p.status === "承認済・予約OK").length
    const highRiskCount = state.posts.filter(
      (p) => evaluateRisk(p.body, p.checks).level === "高リスク" || p.status === "差し戻し",
    ).length

    const filtered = state.posts
      .filter((p) => {
        if (ui.filterAccount !== "all" && p.accountId !== ui.filterAccount) return false
        if (ui.filterStatus !== "all" && p.status !== ui.filterStatus) return false
        const risk = evaluateRisk(p.body, p.checks)
        if (ui.filterRisk !== "all" && risk.level !== ui.filterRisk) return false
        if (q) {
          const hay =
            `${p.title} ${p.body} ${p.author} ${p.mediaMemo} ${p.remandReason}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) =>
        `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(
          `${b.scheduledDate} ${b.scheduledTime}`,
        ),
      )

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">総投稿案</div>
          <div class="kpi-value">${total} 件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">社内承認待ち</div>
          <div class="kpi-value is-warning">${waiting} 件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">承認済・予約OK</div>
          <div class="kpi-value is-success">${approved} 件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">高リスク / 差し戻し</div>
          <div class="kpi-value is-danger">${highRiskCount} 件</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">投稿カレンダー・承認ステータス検索</h2>
            <p class="card-subtitle">一次承認・最終承認・差し戻しをワンクリックで記録し、炎上チェック済み案件だけを確実に公開できます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-nav="new-post">＋ 新規投稿案を起案</button>
            <button type="button" class="btn btn-sm" id="board-reset-filter">絞り込み解除</button>
          </div>
        </div>
        <div class="filter-grid">
          <div class="field-group">
            <label class="field-label" for="board-search">キーワード</label>
            <input type="search" id="board-search" value="${escapeHtml(ui.search)}" placeholder="企画名・本文・起案者..." />
          </div>
          <div class="field-group">
            <label class="field-label" for="board-account">公式アカウント</label>
            <select id="board-account">
              <option value="all" ${ui.filterAccount === "all" ? "selected" : ""}>すべてのアカウント</option>
              ${state.accounts
                .map(
                  (a) =>
                    `<option value="${escapeHtml(a.id)}" ${ui.filterAccount === a.id ? "selected" : ""}>${escapeHtml(a.name)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="board-status">承認ステータス</label>
            <select id="board-status">
              <option value="all" ${ui.filterStatus === "all" ? "selected" : ""}>すべて</option>
              ${WORKFLOW_STATUSES.map(
                (st) =>
                  `<option value="${escapeHtml(st)}" ${ui.filterStatus === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
              ).join("")}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="board-risk">炎上リスク判定</label>
            <select id="board-risk">
              <option value="all" ${ui.filterRisk === "all" ? "selected" : ""}>すべて</option>
              <option value="高リスク" ${ui.filterRisk === "高リスク" ? "selected" : ""}>高リスク</option>
              <option value="要確認" ${ui.filterRisk === "要確認" ? "selected" : ""}>要確認</option>
              <option value="低リスク" ${ui.filterRisk === "低リスク" ? "selected" : ""}>低リスク</option>
            </select>
          </div>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">条件に一致する投稿案がありません。</div>`
          : `<div class="record-list">
              ${filtered
                .map((p) => {
                  const acc = getAccount(p.accountId)
                  const risk = evaluateRisk(p.body, p.checks)
                  let nextActionBtn = ""
                  if (p.status === "下書き" || p.status === "差し戻し") {
                    nextActionBtn = `<button type="button" class="btn btn-primary btn-sm" data-wf="submit" data-id="${escapeHtml(p.id)}">一次承認を申請</button>`
                  } else if (p.status === "一次承認待ち") {
                    nextActionBtn = `<button type="button" class="btn btn-primary btn-sm" data-wf="approve1" data-id="${escapeHtml(p.id)}">一次承認する</button>`
                  } else if (p.status === "最終承認待ち") {
                    nextActionBtn = `<button type="button" class="btn btn-navy btn-sm" data-wf="approve2" data-id="${escapeHtml(p.id)}">最終承認する</button>`
                  } else if (p.status === "承認済・予約OK") {
                    nextActionBtn = `<button type="button" class="btn btn-secondary btn-sm" data-wf="publish" data-id="${escapeHtml(p.id)}">投稿済にする</button>`
                  }
                  const canRemand = p.status === "一次承認待ち" || p.status === "最終承認待ち"

                  return `
                    <article class="record-card ${p.status === "差し戻し" ? "is-remanded" : ""}">
                      <div class="record-top">
                        <div style="min-width:0; flex: 1 1 220px;">
                          <div class="btn-row" style="margin-bottom:4px;">
                            <span class="badge badge-account">${escapeHtml(acc ? acc.name : "未設定アカウント")}</span>
                            <span class="badge badge-status-${escapeHtml(p.status)}">${escapeHtml(p.status)}</span>
                            <span class="badge badge-risk-${escapeHtml(risk.level)}">${escapeHtml(risk.level)}（点検 ${risk.checkedCount}/${risk.totalChecks}）</span>
                          </div>
                          <h3 class="record-title">${escapeHtml(p.title)}</h3>
                        </div>
                        <span class="record-schedule">公開予定：${escapeHtml(p.scheduledDate)} ${escapeHtml(p.scheduledTime)}</span>
                      </div>

                      <div class="meta-line">
                        <span>起案：${escapeHtml(p.author)}</span>
                        ${acc ? `<span>一次承認：${escapeHtml(acc.firstApprover)}</span><span>最終承認：${escapeHtml(acc.finalApprover)}</span>` : ""}
                      </div>

                      <p class="record-body">${escapeHtml(p.body)}</p>
                      ${p.mediaMemo ? `<div class="field-hint">添付素材・URL確認メモ：${escapeHtml(p.mediaMemo)}</div>` : ""}

                      ${
                        risk.hits.length > 0
                          ? `<div class="hit-warning-box">NGワード検知：${risk.hits.map((h) => `「${escapeHtml(h.word)}」(${escapeHtml(h.category)})`).join("、")}</div>`
                          : ""
                      }

                      ${
                        p.remandReason
                          ? `<div class="remand-box">差し戻し指摘：${escapeHtml(p.remandReason)}</div>`
                          : ""
                      }

                      <div class="btn-row">
                        ${nextActionBtn}
                        ${
                          canRemand
                            ? `<button type="button" class="btn btn-warning btn-sm" data-wf="remand" data-id="${escapeHtml(p.id)}">差し戻す</button>`
                            : ""
                        }
                        <button type="button" class="btn btn-secondary btn-sm" data-post-action="copy" data-id="${escapeHtml(p.id)}">本文コピー</button>
                        <button type="button" class="btn btn-sm" data-post-action="edit" data-id="${escapeHtml(p.id)}">編集・点検</button>
                        <button type="button" class="btn btn-danger btn-sm" data-post-action="delete" data-id="${escapeHtml(p.id)}">削除</button>
                      </div>

                      ${
                        p.history.length > 0
                          ? `<div class="history-log">承認履歴：${escapeHtml(p.history[p.history.length - 1])}（全${p.history.length}件）</div>`
                          : ""
                      }
                    </article>
                  `
                })
                .join("")}
            </div>`
      }
    `
  }

  function renderFormTab() {
    const el = document.getElementById("tab-form")
    const target = ui.editingId ? state.posts.find((p) => p.id === ui.editingId) : null
    const data = target || {
      title: "",
      accountId: state.accounts[0]?.id || "",
      author: "広報担当",
      scheduledDate: formatDateOffset(1),
      scheduledTime: "10:00",
      status: "一次承認待ち",
      mediaMemo: "",
      body: "",
      checks: ["chk_typo", "chk_double"],
      remandReason: "",
    }

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${target ? "投稿案の編集・炎上再点検" : "新規法人SNS投稿案の作成＆炎上チェック"}</h2>
            <p class="card-subtitle">本文を入力すると、登録済みNGワードと6項目チェックリストから炎上・景表法リスクをリアルタイム判定します。</p>
          </div>
        </div>

        ${
          target
            ? `<div class="edit-banner">
                <span>「${escapeHtml(target.title)}」を編集中です</span>
                <button type="button" class="btn btn-sm" id="cancel-edit-btn">編集をキャンセル</button>
              </div>`
            : ""
        }

        <form id="comnico-form" novalidate>
          <div class="form-grid">
            <div class="field-group form-full">
              <label class="field-label" for="cf-title"><span>企画タイトル / 案件名<span class="req">*</span></span></label>
              <input type="text" id="cf-title" value="${escapeHtml(data.title)}" placeholder="例：新製品リリース連動X投稿（法務確認済）" required />
            </div>

            <div class="field-group">
              <label class="field-label" for="cf-account"><span>公式アカウント<span class="req">*</span></span></label>
              <select id="cf-account">
                ${
                  state.accounts.length === 0
                    ? `<option value="">先に承認ルールタブでアカウントを登録</option>`
                    : state.accounts
                        .map(
                          (a) =>
                            `<option value="${escapeHtml(a.id)}" ${data.accountId === a.id ? "selected" : ""}>${escapeHtml(a.name)}（上限 ${a.charLimit}字）</option>`,
                        )
                        .join("")
                }
              </select>
            </div>

            <div class="field-group">
              <label class="field-label" for="cf-author"><span>起案者名<span class="req">*</span></span></label>
              <input type="text" id="cf-author" value="${escapeHtml(data.author)}" placeholder="例：広報・伊藤" required />
            </div>

            <div class="field-group">
              <label class="field-label" for="cf-date"><span>公開予定日<span class="req">*</span></span></label>
              <input type="date" id="cf-date" value="${escapeHtml(data.scheduledDate)}" required />
            </div>

            <div class="field-group">
              <label class="field-label" for="cf-time"><span>公開予定時刻<span class="req">*</span></span></label>
              <input type="time" id="cf-time" value="${escapeHtml(data.scheduledTime)}" required />
            </div>

            <div class="field-group">
              <label class="field-label" for="cf-status"><span>承認ステータス<span class="req">*</span></span></label>
              <select id="cf-status">
                ${WORKFLOW_STATUSES.map(
                  (st) =>
                    `<option value="${escapeHtml(st)}" ${data.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
                ).join("")}
              </select>
            </div>

            <div class="field-group">
              <label class="field-label" for="cf-media"><span>添付素材・リンク・許諾メモ</span></label>
              <input type="text" id="cf-media" value="${escapeHtml(data.mediaMemo)}" placeholder="例：製品カット1枚（肖像権・法務確認済）" />
            </div>

            <div class="field-group form-full">
              <label class="field-label" for="cf-body">
                <span>投稿本文<span class="req">*</span></span>
                <span class="field-hint" id="cf-char-count"></span>
              </label>
              <textarea id="cf-body" rows="5" placeholder="法人公式アカウントの投稿本文を入力してください..." required>${escapeHtml(data.body)}</textarea>
            </div>

            <div class="field-group form-full">
              <div id="live-risk-panel" class="risk-panel"></div>
            </div>

            <div class="field-group form-full">
              <div class="field-label"><span>法人SNSコンプライアンス・炎上防止チェックリスト（6項目）</span></div>
              <div class="checklist-grid">
                ${COMPLIANCE_ITEMS.map(
                  (item) => `
                  <label class="check-item">
                    <input type="checkbox" name="cf-check" value="${escapeHtml(item.id)}" ${data.checks.includes(item.id) ? "checked" : ""} />
                    <span>${escapeHtml(item.label)}</span>
                  </label>
                `,
                ).join("")}
              </div>
            </div>

            <div class="field-group form-full">
              <label class="field-label" for="cf-remand"><span>承認メモ / 差し戻し指摘事項（任意）</span></label>
              <input type="text" id="cf-remand" value="${escapeHtml(data.remandReason)}" placeholder="例：PR表記と応募規約URLを追記してください" />
            </div>
          </div>

          <div class="btn-row" style="margin-top: 16px">
            <button type="submit" class="btn btn-primary">${target ? "変更を保存" : "投稿案を保存"}</button>
            <button type="button" class="btn" id="reset-form-btn">入力をクリア</button>
          </div>
        </form>
      </div>
    `
    updateFormRiskPreview()
  }

  function updateFormRiskPreview() {
    const bodyEl = document.getElementById("cf-body")
    const panel = document.getElementById("live-risk-panel")
    const charEl = document.getElementById("cf-char-count")
    if (!bodyEl || !panel) return

    const acc = getAccount(document.getElementById("cf-account")?.value)
    const limit = acc ? acc.charLimit : 140
    const body = bodyEl.value
    if (charEl) {
      charEl.textContent = `${body.length} / ${limit} 文字${body.length > limit ? "（上限超過）" : ""}`
    }

    const checks = Array.from(document.querySelectorAll('input[name="cf-check"]:checked')).map(
      (i) => i.value,
    )
    const risk = evaluateRisk(body, checks)

    panel.classList.remove("is-high", "is-mid", "is-low")
    if (risk.level === "高リスク") panel.classList.add("is-high")
    else if (risk.level === "要確認") panel.classList.add("is-mid")
    else panel.classList.add("is-low")

    panel.innerHTML = `
      <div class="risk-panel-title">
        リアルタイム炎上リスク判定：${escapeHtml(risk.level)}（NGワード検知 ${risk.hits.length} 件 ／ チェック完了 ${risk.checkedCount} / ${risk.totalChecks} 項目）
      </div>
      ${
        risk.hits.length > 0
          ? `<ul class="risk-hit-list">
              ${risk.hits
                .map(
                  (h) =>
                    `<li><strong>「${escapeHtml(h.word)}」</strong> [${escapeHtml(h.category)}・重要度:${escapeHtml(h.severity)}] — ${escapeHtml(h.advice || "表現を見直してください")}</li>`,
                )
                .join("")}
            </ul>`
          : `<div class="field-hint">登録済みのNGワードは検出されませんでした。</div>`
      }
    `
  }

  function renderRulesTab() {
    const el = document.getElementById("tab-rules")
    el.innerHTML = `
      <div class="rules-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">公式アカウント＆二段階承認ルート</h2>
              <p class="card-subtitle">媒体ごとの一次承認者・最終承認者・文字数上限を管理します。</p>
            </div>
          </div>
          <div class="master-list">
            ${
              state.accounts.length === 0
                ? `<div class="empty-state">公式アカウントが未登録です。</div>`
                : state.accounts
                    .map(
                      (a) => `
                  <div class="master-item">
                    <div class="master-item-main">
                      <div class="master-item-title">${escapeHtml(a.name)}（${escapeHtml(a.platform)}）</div>
                      <div class="master-item-sub">一次承認：${escapeHtml(a.firstApprover)} ／ 最終承認：${escapeHtml(a.finalApprover)} ／ 上限 ${a.charLimit}字</div>
                    </div>
                    <button type="button" class="btn btn-danger btn-sm" data-rule="del-account" data-id="${escapeHtml(a.id)}">削除</button>
                  </div>
                `,
                    )
                    .join("")
            }
          </div>
          <form id="account-add-form" class="master-form" novalidate>
            <div class="field-group">
              <label class="field-label" for="ra-name">アカウント表示名<span class="req">*</span></label>
              <input type="text" id="ra-name" placeholder="例：Facebook 公式（広報部）" required />
            </div>
            <div class="form-grid">
              <div class="field-group">
                <label class="field-label" for="ra-platform">媒体<span class="req">*</span></label>
                <input type="text" id="ra-platform" placeholder="X / Instagram / Facebook" required />
              </div>
              <div class="field-group">
                <label class="field-label" for="ra-limit">文字数上限<span class="req">*</span></label>
                <input type="number" id="ra-limit" min="1" value="500" required />
              </div>
              <div class="field-group">
                <label class="field-label" for="ra-first">一次承認者<span class="req">*</span></label>
                <input type="text" id="ra-first" placeholder="例：広報課長・佐藤" required />
              </div>
              <div class="field-group">
                <label class="field-label" for="ra-final">最終承認者<span class="req">*</span></label>
                <input type="text" id="ra-final" placeholder="例：部長・高橋" required />
              </div>
            </div>
            <div class="btn-row">
              <button type="submit" class="btn btn-primary btn-sm">承認ルートを追加</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">炎上・景表法NGワード辞書</h2>
              <p class="card-subtitle">ここに登録した語句は、投稿案作成時にリアルタイムで警告表示されます。</p>
            </div>
          </div>
          <div class="master-list">
            ${
              state.ngWords.length === 0
                ? `<div class="empty-state">NGワードが未登録です。</div>`
                : state.ngWords
                    .map(
                      (n) => `
                  <div class="master-item">
                    <div class="master-item-main">
                      <div class="master-item-title">「${escapeHtml(n.word)}」 <span class="badge ${n.severity === "高" ? "badge-risk-高リスク" : "badge-risk-要確認"}">重要度:${escapeHtml(n.severity)}</span></div>
                      <div class="master-item-sub">${escapeHtml(n.category)}：${escapeHtml(n.advice)}</div>
                    </div>
                    <button type="button" class="btn btn-danger btn-sm" data-rule="del-ng" data-id="${escapeHtml(n.id)}">削除</button>
                  </div>
                `,
                    )
                    .join("")
            }
          </div>
          <form id="ng-add-form" class="master-form" novalidate>
            <div class="form-grid">
              <div class="field-group">
                <label class="field-label" for="rn-word">NGワード<span class="req">*</span></label>
                <input type="text" id="rn-word" placeholder="例：業界No.1" required />
              </div>
              <div class="field-group">
                <label class="field-label" for="rn-severity">重要度<span class="req">*</span></label>
                <select id="rn-severity">
                  <option value="高">高（即高リスク判定）</option>
                  <option value="中">中（要確認判定）</option>
                </select>
              </div>
            </div>
            <div class="field-group">
              <label class="field-label" for="rn-category">分類<span class="req">*</span></label>
              <input type="text" id="rn-category" placeholder="例：景表法（優良誤認）" required />
            </div>
            <div class="field-group">
              <label class="field-label" for="rn-advice">言い換えアドバイス</label>
              <input type="text" id="rn-advice" placeholder="例：第三者機関の出典と調査時期を明記する" />
            </div>
            <div class="btn-row">
              <button type="submit" class="btn btn-primary btn-sm">NGワードを追加</button>
            </div>
          </form>
        </div>
      </div>
    `
  }

  function renderDataTab() {
    const el = document.getElementById("tab-data")
    let fsDesc = `PC版Chrome / Edge等では、手元のフォルダを選ぶと編集のたびに <code>${FS_FILENAME}</code> へ自動保存されます。非対応ブラウザではブラウザ内（localStorage）に自動保存されます。`
    let fsButtons = `<button type="button" class="btn btn-primary btn-sm" data-fs="connect">保存先フォルダを選択</button>`

    if (!fsState.supported) {
      fsDesc =
        "お使いのブラウザはFile System Access API非対応のため、ブラウザ内（localStorage）に自動保存しています。"
      fsButtons = ""
    } else if (fsState.connected) {
      fsDesc = `現在、PCフォルダ「${escapeHtml(fsState.folderName)}」内の <code>${FS_FILENAME}</code> へ自動保存中です。`
      fsButtons = `
        <button type="button" class="btn btn-primary btn-sm" data-fs="connect">保存先フォルダを変更</button>
        <button type="button" class="btn btn-sm" data-fs="disconnect">フォルダ連携を解除</button>
      `
    } else if (fsState.needsReconnect) {
      fsDesc = `前回フォルダ「${escapeHtml(fsState.folderName)}」への再接続が必要です。`
      fsButtons = `
        <button type="button" class="btn btn-warning btn-sm" data-fs="reconnect">フォルダへ再接続</button>
        <button type="button" class="btn btn-sm" data-fs="connect">別のフォルダを選択</button>
        <button type="button" class="btn btn-sm" data-fs="disconnect">連携を解除</button>
      `
    }

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">データ保存・社内監査CSV・初期化</h2>
            <p class="card-subtitle">承認履歴・炎上チェック結果を含む監査ログCSVや、設定丸ごとのJSONバックアップを出力できます。</p>
          </div>
        </div>
        <div class="data-grid">
          <div class="data-box">
            <h3>PCフォルダ自動保存（File System Access API）</h3>
            <p>${fsDesc}</p>
            <div class="btn-row">${fsButtons}</div>
          </div>

          <div class="data-box">
            <h3>承認・炎上チェック監査CSV（UTF-8 BOM付き）</h3>
            <p>全投稿案のステータス・リスク判定・NGワード検知・承認履歴をExcel対応CSVで書き出します。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-data-action="csv">監査CSVをダウンロード</button>
            </div>
          </div>

          <div class="data-box">
            <h3>JSONバックアップ / 復元</h3>
            <p>投稿案・公式アカウント承認ルート・NGワード辞書をまとめてJSON保存・復元できます。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-data-action="json-export">JSONをバックアップ</button>
              <label class="btn btn-sm" for="comnico-json-import">JSONから復元</label>
              <input type="file" id="comnico-json-import" class="file-input-hidden" accept="application/json,.json" />
            </div>
          </div>

          <div class="data-box danger-zone">
            <h3>サンプル再投入・全データ初期化</h3>
            <p>日本企業の法人広報サンプル（6案件・3アカウント・5NGワード）を戻すか、全データを0件にリセットできます。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-warning btn-sm" data-data-action="reseed">サンプルデータを再投入</button>
              <button type="button" class="btn btn-danger btn-sm" data-data-action="reset">全データを0件に初期化</button>
            </div>
          </div>
        </div>
      </div>
    `
  }

  function renderAll() {
    renderStorageBar()
    renderTabs()
    renderBoardTab()
    renderFormTab()
    renderRulesTab()
    renderDataTab()
  }

  /* ---------- Export / Import ---------- */

  function csvEscape(v) {
    const s = String(v ?? "")
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  function exportCsv() {
    const headers = [
      "ID",
      "公開予定日",
      "時刻",
      "公式アカウント",
      "起案者",
      "承認ステータス",
      "炎上リスク判定",
      "NGワード検知",
      "チェック完了数",
      "タイトル",
      "投稿本文",
      "差し戻し・メモ",
      "承認履歴",
    ]
    const rows = state.posts.map((p) => {
      const acc = getAccount(p.accountId)
      const risk = evaluateRisk(p.body, p.checks)
      return [
        p.id,
        p.scheduledDate,
        p.scheduledTime,
        acc ? acc.name : "",
        p.author,
        p.status,
        risk.level,
        risk.hits.map((h) => h.word).join(" / "),
        `${risk.checkedCount}/${risk.totalChecks}`,
        p.title,
        p.body,
        p.remandReason,
        p.history.join(" | "),
      ]
        .map(csvEscape)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `comnico-daitai-audit-${formatDateOffset(0)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast("UTF-8 BOM付き監査CSVをダウンロードしました")
  }

  function exportJson() {
    const blob = new Blob(
      [JSON.stringify({ version: 1, exportedAt: nowIso(), ...state }, null, 2)],
      {
        type: "application/json;charset=utf-8;",
      },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `comnico-daitai-backup-${formatDateOffset(0)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast("JSONバックアップをダウンロードしました")
  }

  function importJson(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || !Array.isArray(parsed.posts)) {
          showToast("JSON形式が正しくありません")
          return
        }
        if (
          !window.confirm(
            `読み込んだバックアップ（投稿案 ${parsed.posts.length} 件）で現在のデータを上書き復元しますか？`,
          )
        ) {
          return
        }
        state = sanitizeState(parsed)
        ui.editingId = null
        saveState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      }
    }
    reader.readAsText(file, "utf-8")
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    document.getElementById("main-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn")
      if (!btn) return
      ui.activeTab = btn.dataset.tab
      renderTabs()
    })

    document.body.addEventListener("click", async (e) => {
      const fsBtn = e.target.closest("[data-fs]")
      if (fsBtn) {
        if (fsBtn.dataset.fs === "connect") await connectFolder()
        if (fsBtn.dataset.fs === "reconnect") await reconnectFolder()
        if (fsBtn.dataset.fs === "disconnect") await disconnectFolder()
        return
      }

      if (e.target.closest('[data-nav="new-post"]')) {
        ui.editingId = null
        ui.activeTab = "form"
        renderTabs()
        renderFormTab()
        window.scrollTo({ top: 0, behavior: "smooth" })
        return
      }

      if (e.target.id === "board-reset-filter") {
        ui.search = ""
        ui.filterAccount = "all"
        ui.filterStatus = "all"
        ui.filterRisk = "all"
        renderBoardTab()
        showToast("絞り込み条件を解除しました")
        return
      }

      if (e.target.id === "cancel-edit-btn" || e.target.id === "reset-form-btn") {
        ui.editingId = null
        renderFormTab()
        showToast("フォームを初期化しました")
        return
      }

      const wfBtn = e.target.closest("[data-wf]")
      if (wfBtn) {
        const action = wfBtn.dataset.wf
        const post = state.posts.find((p) => p.id === wfBtn.dataset.id)
        if (!post) return
        const acc = getAccount(post.accountId)

        if (action === "submit") {
          post.status = "一次承認待ち"
          post.remandReason = ""
          post.history.push(`${nowShort()} 一次承認申請（${post.author}）`)
          showToast("一次承認を申請しました")
        } else if (action === "approve1") {
          post.status = "最終承認待ち"
          post.history.push(`${nowShort()} 一次承認済（${acc ? acc.firstApprover : "一次承認者"}）`)
          showToast("一次承認を記録しました（最終承認待ちへ移行）")
        } else if (action === "approve2") {
          post.status = "承認済・予約OK"
          post.history.push(`${nowShort()} 最終承認済（${acc ? acc.finalApprover : "最終承認者"}）`)
          showToast("最終承認が完了しました（予約OK）")
        } else if (action === "publish") {
          post.status = "投稿済"
          post.history.push(`${nowShort()} 投稿完了記録`)
          showToast("ステータスを「投稿済」にしました")
        } else if (action === "remand") {
          const reason = window.prompt("差し戻し理由を入力してください：", post.remandReason || "")
          if (reason === null) return
          post.status = "差し戻し"
          post.remandReason = reason.trim() || "表現・根拠の再確認をお願いします。"
          post.history.push(`${nowShort()} 差し戻し：${post.remandReason}`)
          showToast("差し戻しを記録しました")
        }
        post.updatedAt = nowIso()
        saveState()
        renderBoardTab()
        return
      }

      const postBtn = e.target.closest("[data-post-action]")
      if (postBtn) {
        const act = postBtn.dataset.postAction
        const id = postBtn.dataset.id
        const post = state.posts.find((p) => p.id === id)
        if (!post) return
        if (act === "copy") {
          const ok = await copyToClipboard(post.body)
          showToast(ok ? "投稿本文をコピーしました" : "コピーに失敗しました")
        } else if (act === "edit") {
          ui.editingId = post.id
          ui.activeTab = "form"
          renderTabs()
          renderFormTab()
          window.scrollTo({ top: 0, behavior: "smooth" })
        } else if (act === "delete") {
          if (!window.confirm(`「${post.title}」を削除しますか？`)) return
          state.posts = state.posts.filter((p) => p.id !== id)
          if (ui.editingId === id) ui.editingId = null
          saveState()
          renderAll()
          showToast("投稿案を削除しました")
        }
        return
      }

      const ruleBtn = e.target.closest("[data-rule]")
      if (ruleBtn) {
        const type = ruleBtn.dataset.rule
        const id = ruleBtn.dataset.id
        if (type === "del-account") {
          const acc = state.accounts.find((a) => a.id === id)
          if (!acc || !window.confirm(`アカウント「${acc.name}」を削除しますか？`)) return
          state.accounts = state.accounts.filter((a) => a.id !== id)
          saveState()
          renderAll()
          showToast("アカウント設定を削除しました")
        } else if (type === "del-ng") {
          const ng = state.ngWords.find((n) => n.id === id)
          if (!ng || !window.confirm(`NGワード「${ng.word}」を削除しますか？`)) return
          state.ngWords = state.ngWords.filter((n) => n.id !== id)
          saveState()
          renderAll()
          showToast("NGワードを削除しました")
        }
        return
      }

      const dataBtn = e.target.closest("[data-data-action]")
      if (dataBtn) {
        const act = dataBtn.dataset.dataAction
        if (act === "csv") exportCsv()
        else if (act === "json-export") exportJson()
        else if (act === "reseed") {
          if (
            !window.confirm(
              "現在のデータを上書きして、サンプルデータ（6案件・3アカウント・5NGワード）を再投入しますか？",
            )
          ) {
            return
          }
          state = createSeedData()
          ui.editingId = null
          saveState()
          renderAll()
          showToast("サンプルデータを再投入しました")
        } else if (act === "reset") {
          if (
            !window.confirm(
              "すべての投稿案・承認ルート・NGワードを0件に初期化します。よろしいですか？",
            )
          ) {
            return
          }
          state = { posts: [], accounts: [], ngWords: [] }
          ui.editingId = null
          saveState()
          renderAll()
          showToast("全データを0件に初期化しました")
        }
      }
    })

    document.body.addEventListener("change", (e) => {
      const id = e.target.id
      if (id === "board-account") {
        ui.filterAccount = e.target.value
        renderBoardTab()
      } else if (id === "board-status") {
        ui.filterStatus = e.target.value
        renderBoardTab()
      } else if (id === "board-risk") {
        ui.filterRisk = e.target.value
        renderBoardTab()
      } else if (id === "cf-account" || e.target.name === "cf-check") {
        updateFormRiskPreview()
      } else if (id === "comnico-json-import") {
        importJson(e.target.files?.[0])
        e.target.value = ""
      }
    })

    document.body.addEventListener("input", (e) => {
      if (e.target.id === "board-search") {
        ui.search = e.target.value
        renderBoardTab()
        const input = document.getElementById("board-search")
        if (input) {
          input.focus()
          input.setSelectionRange(input.value.length, input.value.length)
        }
      } else if (e.target.id === "cf-body") {
        updateFormRiskPreview()
      }
    })

    document.body.addEventListener("submit", (e) => {
      if (e.target.id === "comnico-form") {
        e.preventDefault()
        const title = document.getElementById("cf-title").value.trim()
        const accountId = document.getElementById("cf-account").value
        const author = document.getElementById("cf-author").value.trim()
        const scheduledDate = document.getElementById("cf-date").value
        const scheduledTime = document.getElementById("cf-time").value
        const status = document.getElementById("cf-status").value
        const mediaMemo = document.getElementById("cf-media").value.trim()
        const body = document.getElementById("cf-body").value.trim()
        const remandReason = document.getElementById("cf-remand").value.trim()
        const checks = Array.from(document.querySelectorAll('input[name="cf-check"]:checked')).map(
          (i) => i.value,
        )

        if (!title || !accountId || !author || !scheduledDate || !scheduledTime || !body) {
          showToast("必須項目（タイトル・アカウント・起案者・日時・本文）を入力してください")
          return
        }

        if (ui.editingId) {
          const target = state.posts.find((p) => p.id === ui.editingId)
          if (target) {
            Object.assign(target, {
              title,
              accountId,
              author,
              scheduledDate,
              scheduledTime,
              status,
              mediaMemo,
              body,
              remandReason,
              checks,
              updatedAt: nowIso(),
            })
            target.history.push(`${nowShort()} 内容更新（${author}）`)
          }
          showToast("投稿案を更新しました")
        } else {
          state.posts.unshift({
            id: generateId("cm"),
            title,
            accountId,
            author,
            scheduledDate,
            scheduledTime,
            status,
            mediaMemo,
            body,
            remandReason,
            checks,
            history: [`${nowShort()} 起案・登録（${author}）`],
            updatedAt: nowIso(),
          })
          showToast("新規投稿案を保存しました")
        }

        ui.editingId = null
        saveState()
        ui.activeTab = "board"
        renderAll()
      } else if (e.target.id === "account-add-form") {
        e.preventDefault()
        const name = document.getElementById("ra-name").value.trim()
        const platform = document.getElementById("ra-platform").value.trim()
        const charLimit = Number.parseInt(document.getElementById("ra-limit").value, 10)
        const firstApprover = document.getElementById("ra-first").value.trim()
        const finalApprover = document.getElementById("ra-final").value.trim()
        if (!name || !platform || !firstApprover || !finalApprover || !Number.isFinite(charLimit)) {
          showToast("アカウント設定の必須項目を入力してください")
          return
        }
        state.accounts.push({
          id: generateId("acc"),
          name,
          platform,
          charLimit: Math.max(1, charLimit),
          firstApprover,
          finalApprover,
        })
        saveState()
        renderAll()
        showToast("公式アカウント承認ルートを追加しました")
      } else if (e.target.id === "ng-add-form") {
        e.preventDefault()
        const word = document.getElementById("rn-word").value.trim()
        const severity = document.getElementById("rn-severity").value
        const category = document.getElementById("rn-category").value.trim()
        const advice = document.getElementById("rn-advice").value.trim()
        if (!word || !category) {
          showToast("NGワードと分類を入力してください")
          return
        }
        state.ngWords.push({ id: generateId("ng"), word, severity, category, advice })
        saveState()
        renderAll()
        showToast(`NGワード「${word}」を登録しました`)
      }
    })
  }

  function init() {
    loadState()
    bindEvents()
    renderAll()
    void initFolderHandle()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
