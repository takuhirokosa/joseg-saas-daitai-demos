;(() => {
  "use strict"

  const STORAGE_KEY = "jobcan_keihi_daitai_v1"
  const IDB_NAME = "jobcan_keihi_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dataDirectory"
  const DATA_FILENAME = "jobcan-keihi-daitai-data.json"

  const TAX_TYPES = ["10%", "8%軽減", "非課税", "対象外"]
  const STATUS_ROLES = ["pending", "approved", "rejected", "settled"]
  const STATUS_TONES = ["warning", "primary", "danger", "success", "neutral"]

  const ROLE_LABELS = {
    pending: "承認待ち扱い",
    approved: "承認済扱い",
    rejected: "差戻し扱い",
    settled: "精算済・完了扱い",
  }

  let state = {
    categories: [],
    statuses: [],
    claims: [],
  }

  let filters = {
    query: "",
    categoryId: "",
    statusId: "",
  }

  let activeTab = "list"
  let editingClaimId = null
  let editingCategoryId = null
  let editingStatusId = null

  let directoryHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let toastTimer = null

  // ---------- Utilities ----------

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    const num = Number(amount) || 0
    return `¥${num.toLocaleString("ja-JP")}`
  }

  function calcEstimatedTax(amount, taxType) {
    const num = Number(amount) || 0
    if (taxType === "10%") {
      return Math.floor((num * 10) / 110)
    }
    if (taxType === "8%軽減") {
      return Math.floor((num * 8) / 108)
    }
    return 0
  }

  function normalizeInvoiceNumber(raw) {
    const cleaned = String(raw || "")
      .trim()
      .replace(/[\s-]/g, "")
      .toUpperCase()
    return cleaned
  }

  function isValidInvoiceFormat(value) {
    if (!value) return true
    return /^T\d{13}$/.test(value)
  }

  function getTodayString() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function getDateOffsetInCurrentMonth(dayOfMonth) {
    const now = new Date()
    const y = now.getFullYear()
    const m = now.getMonth()
    const maxDay = new Date(y, m + 1, 0).getDate()
    const clampedDay = Math.min(Math.max(1, dayOfMonth), Math.min(now.getDate(), maxDay))
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`
  }

  function getCurrentYearMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  }

  function formatCurrentYearMonthJp() {
    const now = new Date()
    return `${now.getFullYear()}年${now.getMonth() + 1}月`
  }

  function generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function generateClaimCode() {
    let maxNum = 1000
    for (const c of state.claims) {
      const m = /^JC-(\d+)$/.exec(c.id || "")
      if (m) {
        const n = Number(m[1])
        if (n > maxNum) maxNum = n
      }
    }
    return `JC-${maxNum + 1}`
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // ---------- Seed Data ----------

  function createSampleData() {
    const d1 = getDateOffsetInCurrentMonth(1)
    const d2 = getDateOffsetInCurrentMonth(2)
    const d3 = getDateOffsetInCurrentMonth(3)
    const d4 = getDateOffsetInCurrentMonth(4)
    const d5 = getDateOffsetInCurrentMonth(5)
    const d6 = getDateOffsetInCurrentMonth(6)

    const categories = [
      {
        id: "cat-travel",
        name: "旅費交通費",
        defaultTaxType: "10%",
        isTravel: true,
        description: "電車・バス・タクシー・新幹線・駐車場代など",
      },
      {
        id: "cat-meeting",
        name: "会議費",
        defaultTaxType: "8%軽減",
        isTravel: false,
        description: "打合せ時の飲料・軽食・貸会議室利用料など",
      },
      {
        id: "cat-entertainment",
        name: "交際費",
        defaultTaxType: "10%",
        isTravel: false,
        description: "取引先との懇親会・手土産・慶弔費など",
      },
      {
        id: "cat-supplies",
        name: "消耗品費",
        defaultTaxType: "10%",
        isTravel: false,
        description: "事務用品・コピー用紙・PC周辺機器など",
      },
      {
        id: "cat-telecom",
        name: "通信費",
        defaultTaxType: "10%",
        isTravel: false,
        description: "切手・レターパック・モバイルWi-Fiなど",
      },
      {
        id: "cat-books",
        name: "新聞図書費",
        defaultTaxType: "10%",
        isTravel: false,
        description: "業務書籍・業界誌・リサーチ資料購入など",
      },
    ]

    const statuses = [
      {
        id: "st-pending",
        name: "承認待ち",
        role: "pending",
        tone: "warning",
        description: "上長・代表の確認待ち",
      },
      {
        id: "st-approved",
        name: "承認済",
        role: "approved",
        tone: "primary",
        description: "承認完了・次回振込対象",
      },
      {
        id: "st-rejected",
        name: "差戻し",
        role: "rejected",
        tone: "danger",
        description: "内容修正・領収書再確認が必要",
      },
      {
        id: "st-settled",
        name: "精算済",
        role: "settled",
        tone: "success",
        description: "振込・現金精算および記帳完了",
      },
    ]

    const claims = [
      {
        id: "JC-1001",
        date: d6,
        applicant: "中村 翔太",
        categoryId: "cat-travel",
        categoryNameSnapshot: "旅費交通費",
        vendor: "JR東海（名古屋〜品川 往復新幹線）",
        amount: 21120,
        invoiceNumber: "T1234567890001",
        taxType: "10%",
        statusId: "st-pending",
        statusNameSnapshot: "承認待ち",
        statusRoleSnapshot: "pending",
        statusToneSnapshot: "warning",
        memo: "株式会社みどり企画様 業務システム導入キックオフ訪問（日帰り出張）",
        receiptMemo: "券売機領収書あり・PDF保存済（2026_shinkansen_01.pdf）",
      },
      {
        id: "JC-1002",
        date: d5,
        applicant: "伊藤 彩花",
        categoryId: "cat-supplies",
        categoryNameSnapshot: "消耗品費",
        vendor: "アスクル株式会社（コピー用紙・封筒・ファイル一式）",
        amount: 5280,
        invoiceNumber: "T1234567890002",
        taxType: "10%",
        statusId: "st-approved",
        statusNameSnapshot: "承認済",
        statusRoleSnapshot: "approved",
        statusToneSnapshot: "primary",
        memo: "月末請求書発送および営業資料印刷用の消耗品補充",
        receiptMemo: "電子領収書DL済（注文番号 #AS-88412）",
      },
      {
        id: "JC-1003",
        date: d4,
        applicant: "中村 翔太",
        categoryId: "cat-meeting",
        categoryNameSnapshot: "会議費",
        vendor: "ドトールコーヒーショップ 名駅南店",
        amount: 1296,
        invoiceNumber: "T1234567890003",
        taxType: "8%軽減",
        statusId: "st-pending",
        statusNameSnapshot: "承認待ち",
        statusRoleSnapshot: "pending",
        statusToneSnapshot: "warning",
        memo: "採用面接前の社内すり合わせ用テイクアウト飲料（計3名分）",
        receiptMemo: "レシート原本を総務BOXへ提出済",
      },
      {
        id: "JC-1004",
        date: d3,
        applicant: "渡辺 健司",
        categoryId: "cat-travel",
        categoryNameSnapshot: "旅費交通費",
        vendor: "名古屋市営地下鉄（伏見〜栄 往復）＋コインパーキング",
        amount: 1640,
        invoiceNumber: "",
        taxType: "10%",
        statusId: "st-approved",
        statusNameSnapshot: "承認済",
        statusRoleSnapshot: "approved",
        statusToneSnapshot: "primary",
        memo: "株式会社さくら印刷様 パンフレット色校正サンプル受け取り",
        receiptMemo: "交通系IC履歴メモ＋駐車場精算レシート貼付（3万円未満特例確認済）",
      },
      {
        id: "JC-1005",
        date: d2,
        applicant: "田中 裕子",
        categoryId: "cat-entertainment",
        categoryNameSnapshot: "交際費",
        vendor: "旬菜和食 まるや本店（取引先懇親会）",
        amount: 19800,
        invoiceNumber: "T1234567890004",
        taxType: "10%",
        statusId: "st-settled",
        statusNameSnapshot: "精算済",
        statusRoleSnapshot: "settled",
        statusToneSnapshot: "success",
        memo: "株式会社東海システム様 年間保守更新の懇親会（先方2名・社内2名 計4名）",
        receiptMemo: "適格簡易請求書あり（領収書No.0428・振込精算済）",
      },
      {
        id: "JC-1006",
        date: d1,
        applicant: "伊藤 彩花",
        categoryId: "cat-books",
        categoryNameSnapshot: "新聞図書費",
        vendor: "ジュンク堂書店 名古屋店（UI設計・実務書籍2冊）",
        amount: 6160,
        invoiceNumber: "T1234567890005",
        taxType: "10%",
        statusId: "st-rejected",
        statusNameSnapshot: "差戻し",
        statusRoleSnapshot: "rejected",
        statusToneSnapshot: "danger",
        memo: "Webリニューアル案件の参考資料（※差戻し理由：書籍タイトルをメモに追記してください）",
        receiptMemo: "レシートあり・但し書き確認待ち",
      },
    ]

    return { categories, statuses, claims }
  }

  // ---------- Data Normalization ----------

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return createSampleData()
    }

    const categories = Array.isArray(raw.categories)
      ? raw.categories
          .filter((c) => c && typeof c.name === "string" && c.name.trim())
          .map((c) => ({
            id: String(c.id || generateId("cat")),
            name: c.name.trim(),
            defaultTaxType: TAX_TYPES.includes(c.defaultTaxType) ? c.defaultTaxType : "10%",
            isTravel: Boolean(c.isTravel),
            description: String(c.description || "").trim(),
          }))
      : []

    const statuses = Array.isArray(raw.statuses)
      ? raw.statuses
          .filter((s) => s && typeof s.name === "string" && s.name.trim())
          .map((s) => ({
            id: String(s.id || generateId("st")),
            name: s.name.trim(),
            role: STATUS_ROLES.includes(s.role) ? s.role : "pending",
            tone: STATUS_TONES.includes(s.tone) ? s.tone : "neutral",
            description: String(s.description || "").trim(),
          }))
      : []

    const claims = Array.isArray(raw.claims)
      ? raw.claims
          .filter((c) => c && typeof c.vendor === "string")
          .map((c) => ({
            id: String(c.id || generateId("JC")),
            date: String(c.date || getTodayString()),
            applicant: String(c.applicant || "").trim(),
            categoryId: String(c.categoryId || ""),
            categoryNameSnapshot: String(c.categoryNameSnapshot || ""),
            vendor: String(c.vendor || "").trim(),
            amount: Math.max(0, Math.round(Number(c.amount) || 0)),
            invoiceNumber: normalizeInvoiceNumber(c.invoiceNumber),
            taxType: TAX_TYPES.includes(c.taxType) ? c.taxType : "10%",
            statusId: String(c.statusId || ""),
            statusNameSnapshot: String(c.statusNameSnapshot || ""),
            statusRoleSnapshot: STATUS_ROLES.includes(c.statusRoleSnapshot)
              ? c.statusRoleSnapshot
              : "pending",
            statusToneSnapshot: STATUS_TONES.includes(c.statusToneSnapshot)
              ? c.statusToneSnapshot
              : "neutral",
            memo: String(c.memo || "").trim(),
            receiptMemo: String(c.receiptMemo || "").trim(),
          }))
      : []

    return { categories, statuses, claims }
  }

  // ---------- IndexedDB & File System Access API ----------

  function isFileSystemSupported() {
    return typeof window.showDirectoryPicker === "function"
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

  async function saveDirectoryHandleToDb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IndexedDB storage failures in restricted contexts
    }
  }

  async function loadDirectoryHandleFromDb() {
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

  async function clearDirectoryHandleFromDb() {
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

  function serializeStatePayload() {
    return JSON.stringify(
      {
        schemaVersion: 1,
        app: "jobcan-keihi-daitai",
        updatedAt: new Date().toISOString(),
        categories: state.categories,
        statuses: state.statuses,
        claims: state.claims,
      },
      null,
      2,
    )
  }

  async function writeStateToFolder(silent = true) {
    if (!directoryHandle || !folderConnected) return false
    try {
      const perm = await directoryHandle.queryPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        folderConnected = false
        folderNeedsReconnect = true
        updateStorageStatusUI()
        return false
      }
      const fileHandle = await directoryHandle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(serializeStatePayload())
      await writable.close()
      lastSavedAt = new Date()
      updateStorageStatusUI()
      if (!silent) {
        showToast(`フォルダ内の ${DATA_FILENAME} へ保存しました`)
      }
      return true
    } catch {
      folderConnected = false
      folderNeedsReconnect = Boolean(directoryHandle)
      updateStorageStatusUI()
      if (!silent) {
        showToast("フォルダへの保存に失敗しました。localStorageには保存されています。")
      }
      return false
    }
  }

  async function readStateFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      if (!text.trim()) return null
      return normalizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  function saveStateToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, serializeStatePayload())
      lastSavedAt = new Date()
    } catch {
      showToast("ブラウザの保存容量が不足しているため保存できませんでした。")
    }
  }

  async function persistState() {
    saveStateToLocalStorage()
    if (folderConnected && directoryHandle) {
      await writeStateToFolder(true)
    } else {
      updateStorageStatusUI()
    }
  }

  function loadStateFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        state = createSampleData()
        saveStateToLocalStorage()
        return
      }
      state = normalizeState(JSON.parse(raw))
    } catch {
      state = createSampleData()
      saveStateToLocalStorage()
    }
  }

  async function initFolderHandle() {
    if (!isFileSystemSupported()) {
      updateStorageStatusUI()
      return
    }
    const savedHandle = await loadDirectoryHandleFromDb()
    if (!savedHandle) {
      updateStorageStatusUI()
      return
    }
    directoryHandle = savedHandle
    try {
      const perm = await savedHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        const folderData = await readStateFromFolder(savedHandle)
        if (folderData) {
          state = folderData
          saveStateToLocalStorage()
          renderAll()
        }
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
      folderNeedsReconnect = false
    }
    updateStorageStatusUI()
  }

  async function connectFolder() {
    if (!isFileSystemSupported()) {
      showToast("このブラウザはフォルダ自動保存に対応していません（localStorageに保存中です）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      directoryHandle = handle
      folderConnected = true
      folderNeedsReconnect = false
      await saveDirectoryHandleToDb(handle)

      const existing = await readStateFromFolder(handle)
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダに既存の ${DATA_FILENAME} が見つかりました。\nフォルダ内のデータを読み込みますか？（キャンセルすると現在の画面データで上書き保存します）`,
        )
        if (shouldLoad) {
          state = existing
          saveStateToLocalStorage()
          resetAllEditStates()
          renderAll()
          showToast(`フォルダ「${handle.name}」のデータを読み込みました`)
          updateStorageStatusUI()
          return
        }
      }
      await writeStateToFolder(false)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択を完了できませんでした。")
    }
  }

  async function reconnectFolder() {
    if (!directoryHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await directoryHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        const existing = await readStateFromFolder(directoryHandle)
        if (existing) {
          state = existing
          saveStateToLocalStorage()
          resetAllEditStates()
          renderAll()
        } else {
          await writeStateToFolder(true)
        }
        updateStorageStatusUI()
        showToast(`フォルダ「${directoryHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした。")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "ローカルフォルダとの自動保存連携を解除しますか？（フォルダ内のファイル自体は削除されません）",
      )
    ) {
      return
    }
    directoryHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await clearDirectoryHandleFromDb()
    updateStorageStatusUI()
    showToast("フォルダ連携を解除しました（今後はlocalStorageに保存されます）")
  }

  function updateStorageStatusUI() {
    const bar = document.getElementById("storageBar")
    const statusText = document.getElementById("storageStatusText")
    const barConnect = document.getElementById("barConnectFolderBtn")
    const barReconnect = document.getElementById("barReconnectFolderBtn")
    const barSaveNow = document.getElementById("barSaveNowBtn")

    const dataSupportNote = document.getElementById("folderSupportNote")
    const dataDetailStatus = document.getElementById("folderDetailStatus")
    const dataConnect = document.getElementById("dataConnectFolderBtn")
    const dataReconnect = document.getElementById("dataReconnectFolderBtn")
    const dataSaveNow = document.getElementById("dataSaveNowBtn")
    const dataDisconnect = document.getElementById("dataDisconnectFolderBtn")

    const supported = isFileSystemSupported()
    const timeStr = lastSavedAt
      ? `（最終保存 ${lastSavedAt.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}）`
      : ""

    bar.classList.remove("is-connected", "is-reconnect")

    if (!supported) {
      statusText.textContent = `保存先：ブラウザ内（localStorage）に自動保存中${timeStr}`
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barSaveNow.classList.add("hidden")
      dataSupportNote.textContent =
        "お使いのブラウザは指定フォルダ自動保存（File System Access API）に非対応のため、自動的にブラウザ内（localStorage）へ保存されます。必要な場合は下のJSONバックアップをご活用ください。"
      dataDetailStatus.textContent = `現在の保存モード：localStorage（ブラウザ内保存）${timeStr}`
      dataConnect.disabled = true
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      return
    }

    dataConnect.disabled = false

    if (folderConnected && directoryHandle) {
      bar.classList.add("is-connected")
      const label = `保存先：フォルダ「${directoryHandle.name}」/${DATA_FILENAME} へ自動保存中${timeStr}`
      statusText.textContent = label
      dataDetailStatus.textContent = label
      barConnect.textContent = "フォルダ変更"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      barSaveNow.classList.remove("hidden")
      dataConnect.textContent = "保存フォルダを変更"
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (folderNeedsReconnect && directoryHandle) {
      bar.classList.add("is-reconnect")
      const label = `保存先：フォルダ「${directoryHandle.name}」は再接続待ち（現在はlocalStorageへ保存中）`
      statusText.textContent = label
      dataDetailStatus.textContent = label
      barConnect.textContent = "別フォルダを選択"
      barConnect.classList.remove("hidden")
      barReconnect.classList.remove("hidden")
      barSaveNow.classList.add("hidden")
      dataConnect.textContent = "別フォルダを選択"
      dataReconnect.classList.remove("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else {
      const label = `保存先：ブラウザ内（localStorage）に自動保存中${timeStr}`
      statusText.textContent = label
      dataDetailStatus.textContent = label
      barConnect.textContent = "保存フォルダを選択"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      barSaveNow.classList.add("hidden")
      dataConnect.textContent = "保存フォルダを選択"
      dataReconnect.classList.add("hidden")
      dataSaveNow.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  // ---------- Lookup Helpers ----------

  function getCategoryById(id) {
    return state.categories.find((c) => c.id === id) || null
  }

  function getStatusById(id) {
    return state.statuses.find((s) => s.id === id) || null
  }

  function findFirstStatusByRole(role) {
    return state.statuses.find((s) => s.role === role) || null
  }

  function resolveClaimCategory(claim) {
    const cat = getCategoryById(claim.categoryId)
    if (cat) {
      return { name: cat.name, isTravel: Boolean(cat.isTravel) }
    }
    const fallbackName = claim.categoryNameSnapshot || "未設定"
    return {
      name: claim.categoryNameSnapshot ? `${claim.categoryNameSnapshot}（削除済）` : "未設定",
      isTravel: fallbackName.includes("交通"),
    }
  }

  function resolveClaimStatus(claim) {
    const st = getStatusById(claim.statusId)
    if (st) {
      return { id: st.id, name: st.name, role: st.role, tone: st.tone }
    }
    return {
      id: claim.statusId,
      name: claim.statusNameSnapshot ? `${claim.statusNameSnapshot}（削除済）` : "未設定",
      role: claim.statusRoleSnapshot || "pending",
      tone: claim.statusToneSnapshot || "neutral",
    }
  }

  // ---------- Tab Switching ----------

  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", isActive ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // ---------- Rendering: KPI & List ----------

  function getFilteredClaims() {
    const q = filters.query.trim().toLowerCase()
    return state.claims
      .filter((claim) => {
        if (filters.categoryId && claim.categoryId !== filters.categoryId) return false
        if (filters.statusId && claim.statusId !== filters.statusId) return false
        if (q) {
          const catInfo = resolveClaimCategory(claim)
          const stInfo = resolveClaimStatus(claim)
          const haystack = [
            claim.id,
            claim.date,
            claim.applicant,
            claim.vendor,
            claim.invoiceNumber,
            claim.taxType,
            claim.memo,
            claim.receiptMemo,
            catInfo.name,
            stInfo.name,
          ]
            .join(" ")
            .toLowerCase()
          if (!haystack.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (b.date !== a.date) {
          return b.date.localeCompare(a.date)
        }
        return b.id.localeCompare(a.id)
      })
  }

  function renderKpis() {
    const totalCount = state.claims.length
    const totalAmount = state.claims.reduce((sum, c) => sum + c.amount, 0)

    const pendingClaims = state.claims.filter((c) => resolveClaimStatus(c).role === "pending")
    const pendingAmount = pendingClaims.reduce((sum, c) => sum + c.amount, 0)

    const approvedClaims = state.claims.filter((c) => {
      const role = resolveClaimStatus(c).role
      return role === "approved" || role === "settled"
    })
    const approvedAmount = approvedClaims.reduce((sum, c) => sum + c.amount, 0)

    const ym = getCurrentYearMonth()
    const monthlyTravelClaims = state.claims.filter((c) => {
      const inMonth = (c.date || "").startsWith(ym)
      const catInfo = resolveClaimCategory(c)
      return inMonth && catInfo.isTravel
    })
    const monthlyTravelAmount = monthlyTravelClaims.reduce((sum, c) => sum + c.amount, 0)

    document.getElementById("kpiTotalCount").textContent = `${totalCount}件`
    document.getElementById("kpiTotalAmountSub").textContent =
      `全申請合計 ${formatYen(totalAmount)}`

    document.getElementById("kpiPendingCount").textContent = `${pendingClaims.length}件`
    document.getElementById("kpiPendingAmountSub").textContent =
      `承認待ち合計 ${formatYen(pendingAmount)}`

    document.getElementById("kpiApprovedAmount").textContent = formatYen(approvedAmount)
    document.getElementById("kpiApprovedCountSub").textContent =
      `承認済・精算済 ${approvedClaims.length}件`

    document.getElementById("kpiMonthlyTravelAmount").textContent = formatYen(monthlyTravelAmount)
    document.getElementById("kpiMonthlyTravelSub").textContent =
      `${formatCurrentYearMonthJp()}（${monthlyTravelClaims.length}件）`
  }

  function renderFilterOptions() {
    const catSelect = document.getElementById("filterCategory")
    const statusSelect = document.getElementById("filterStatus")
    const chipsContainer = document.getElementById("statusChips")

    const prevCat = filters.categoryId
    catSelect.innerHTML =
      '<option value="">すべての勘定科目</option>' +
      state.categories
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
        .join("")
    if (state.categories.some((c) => c.id === prevCat)) {
      catSelect.value = prevCat
    } else {
      filters.categoryId = ""
      catSelect.value = ""
    }

    const prevStatus = filters.statusId
    statusSelect.innerHTML =
      '<option value="">すべてのステータス</option>' +
      state.statuses
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
    if (state.statuses.some((s) => s.id === prevStatus)) {
      statusSelect.value = prevStatus
    } else {
      filters.statusId = ""
      statusSelect.value = ""
    }

    const allCount = state.claims.length
    const chipsHtml = [
      `<button type="button" class="chip-btn ${filters.statusId === "" ? "active" : ""}" data-status-chip="">すべて（${allCount}）</button>`,
      ...state.statuses.map((st) => {
        const count = state.claims.filter((c) => c.statusId === st.id).length
        const isActive = filters.statusId === st.id
        return `<button type="button" class="chip-btn tone-${escapeHtml(st.tone)} ${isActive ? "active" : ""}" data-status-chip="${escapeHtml(st.id)}">${escapeHtml(st.name)}（${count}）</button>`
      }),
    ].join("")
    chipsContainer.innerHTML = chipsHtml
  }

  function buildQuickActionButtons(claim, statusInfo) {
    const approvedSt = findFirstStatusByRole("approved")
    const rejectedSt = findFirstStatusByRole("rejected")
    const settledSt = findFirstStatusByRole("settled")
    const pendingSt = findFirstStatusByRole("pending")

    const buttons = []

    if (statusInfo.role === "pending") {
      if (approvedSt) {
        buttons.push(
          `<button type="button" class="btn btn-primary btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status-id="${escapeHtml(approvedSt.id)}">承認する</button>`,
        )
      }
      if (rejectedSt) {
        buttons.push(
          `<button type="button" class="btn btn-danger btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status-id="${escapeHtml(rejectedSt.id)}">差戻し</button>`,
        )
      }
    } else if (statusInfo.role === "approved") {
      if (settledSt) {
        buttons.push(
          `<button type="button" class="btn btn-success btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status-id="${escapeHtml(settledSt.id)}">精算済にする</button>`,
        )
      }
      if (rejectedSt) {
        buttons.push(
          `<button type="button" class="btn btn-danger btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status-id="${escapeHtml(rejectedSt.id)}">差戻し</button>`,
        )
      }
    } else if (statusInfo.role === "rejected") {
      if (pendingSt) {
        buttons.push(
          `<button type="button" class="btn btn-warning btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status-id="${escapeHtml(pendingSt.id)}">再申請する</button>`,
        )
      }
      if (approvedSt) {
        buttons.push(
          `<button type="button" class="btn btn-primary btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status-id="${escapeHtml(approvedSt.id)}">承認する</button>`,
        )
      }
    } else if (statusInfo.role === "settled") {
      if (approvedSt) {
        buttons.push(
          `<button type="button" class="btn btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status-id="${escapeHtml(approvedSt.id)}">承認済へ戻す</button>`,
        )
      }
    }

    return buttons.join("")
  }

  function renderClaimList() {
    const listEl = document.getElementById("claimList")
    const filtered = getFilteredClaims()
    const filteredAmount = filtered.reduce((sum, c) => sum + c.amount, 0)

    document.getElementById("filteredCountText").textContent =
      `表示中：${filtered.length}件（全${state.claims.length}件）`
    document.getElementById("filteredAmountText").textContent =
      `表示合計：${formatYen(filteredAmount)}`

    if (state.claims.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p><strong>経費申請データがまだありません（0件）</strong></p>
          <p>「新規経費申請」から登録するか、サンプルデータ（6件）を再投入して動作を確認できます。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-action="go-new-claim">＋ 新規経費申請を作成</button>
            <button type="button" class="btn btn-warning btn-sm" data-action="reseed-from-empty">サンプルデータを再投入</button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p><strong>絞り込み条件に一致する申請がありません（0件）</strong></p>
          <p>検索キーワードや勘定科目・ステータスの条件を変更してください。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-sm" data-action="reset-filters">絞り込みを解除</button>
          </div>
        </div>
      `
      return
    }

    listEl.innerHTML = filtered
      .map((claim) => {
        const catInfo = resolveClaimCategory(claim)
        const statusInfo = resolveClaimStatus(claim)
        const taxEst = calcEstimatedTax(claim.amount, claim.taxType)
        const hasInvoice = Boolean(claim.invoiceNumber)

        const statusOptionsHtml = state.statuses
          .map(
            (st) =>
              `<option value="${escapeHtml(st.id)}" ${st.id === claim.statusId ? "selected" : ""}>${escapeHtml(st.name)}</option>`,
          )
          .join("")

        const statusSelectHtml =
          state.statuses.length > 0
            ? `
              <select
                class="quick-status-select"
                aria-label="${escapeHtml(claim.id)} のステータス変更"
                data-action="select-status"
                data-id="${escapeHtml(claim.id)}"
              >
                ${
                  state.statuses.some((st) => st.id === claim.statusId)
                    ? ""
                    : `<option value="" selected>${escapeHtml(statusInfo.name)}</option>`
                }
                ${statusOptionsHtml}
              </select>
            `
            : ""

        return `
          <article class="record-card tone-${escapeHtml(statusInfo.tone)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(claim.id)}</div>
                <h3 class="record-title">${escapeHtml(claim.vendor)}</h3>
                <div class="record-badges">
                  <span class="badge badge-tone-${escapeHtml(statusInfo.tone)}">${escapeHtml(statusInfo.name)}</span>
                  <span class="badge badge-neutral">${escapeHtml(catInfo.name)}</span>
                  <span class="badge badge-neutral">${escapeHtml(claim.taxType)}</span>
                  <span class="badge ${hasInvoice ? "badge-invoice-ok" : "badge-invoice-none"}">
                    ${hasInvoice ? `インボイス：${escapeHtml(claim.invoiceNumber)}` : "インボイス：未入力"}
                  </span>
                </div>
              </div>
              <div class="record-amount-wrap">
                <div class="record-amount">${formatYen(claim.amount)}</div>
                <div class="field-hint">税込（うち消費税目安 ${formatYen(taxEst)}）</div>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">日付</span>
                <span class="meta-value">${escapeHtml(claim.date)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">申請者</span>
                <span class="meta-value">${escapeHtml(claim.applicant || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">勘定科目 / 税区分</span>
                <span class="meta-value">${escapeHtml(catInfo.name)} / ${escapeHtml(claim.taxType)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">インボイス登録番号</span>
                <span class="meta-value mono-text">${escapeHtml(claim.invoiceNumber || "なし")}</span>
              </div>
            </div>

            ${
              claim.memo || claim.receiptMemo
                ? `
                  <div class="record-notes">
                    ${claim.memo ? `<div class="record-memo"><strong>メモ：</strong>${escapeHtml(claim.memo)}</div>` : ""}
                    ${claim.receiptMemo ? `<div class="record-receipt-memo"><strong>領収書メモ：</strong>${escapeHtml(claim.receiptMemo)}</div>` : ""}
                  </div>
                `
                : ""
            }

            <div class="record-footer">
              <div class="quick-status-wrap">
                ${buildQuickActionButtons(claim, statusInfo)}
                ${statusSelectHtml}
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-action="edit-claim" data-id="${escapeHtml(claim.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete-claim" data-id="${escapeHtml(claim.id)}">削除</button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  // ---------- Rendering: Form ----------

  function renderApplicantSuggestions() {
    const datalist = document.getElementById("applicantSuggestions")
    const names = Array.from(
      new Set(state.claims.map((c) => c.applicant).filter((name) => Boolean(name))),
    )
    datalist.innerHTML = names
      .map((name) => `<option value="${escapeHtml(name)}"></option>`)
      .join("")
  }

  function renderClaimFormSelects() {
    const catSelect = document.getElementById("categorySelect")
    const statusSelect = document.getElementById("statusSelect")
    const warningEl = document.getElementById("formMasterWarning")

    const currentCatVal = catSelect.value
    const currentStatusVal = statusSelect.value

    if (state.categories.length === 0) {
      catSelect.innerHTML = '<option value="">（勘定科目が未登録です）</option>'
    } else {
      catSelect.innerHTML = state.categories
        .map(
          (c) =>
            `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（標準：${escapeHtml(c.defaultTaxType)}）</option>`,
        )
        .join("")
      if (state.categories.some((c) => c.id === currentCatVal)) {
        catSelect.value = currentCatVal
      }
    }

    if (state.statuses.length === 0) {
      statusSelect.innerHTML = '<option value="">（承認ステータスが未登録です）</option>'
    } else {
      statusSelect.innerHTML = state.statuses
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
      if (state.statuses.some((s) => s.id === currentStatusVal)) {
        statusSelect.value = currentStatusVal
      }
    }

    const hasMissingMaster = state.categories.length === 0 || state.statuses.length === 0
    warningEl.classList.toggle("hidden", !hasMissingMaster)
    renderApplicantSuggestions()
  }

  function resetClaimForm() {
    editingClaimId = null
    document.getElementById("claimIdInput").value = ""
    document.getElementById("expenseDateInput").value = getTodayString()
    document.getElementById("applicantNameInput").value = ""

    renderClaimFormSelects()

    if (state.categories.length > 0) {
      document.getElementById("categorySelect").value = state.categories[0].id
      document.getElementById("taxTypeSelect").value = state.categories[0].defaultTaxType
    } else {
      document.getElementById("taxTypeSelect").value = "10%"
    }

    const defaultPending = findFirstStatusByRole("pending") || state.statuses[0]
    if (defaultPending) {
      document.getElementById("statusSelect").value = defaultPending.id
    }

    document.getElementById("vendorInput").value = ""
    document.getElementById("amountInput").value = ""
    document.getElementById("invoiceNumberInput").value = ""
    document.getElementById("memoInput").value = ""
    document.getElementById("receiptMemoInput").value = ""

    document.getElementById("claimFormHeading").textContent = "新規経費申請"
    document.getElementById("submitClaimBtn").textContent = "申請を登録する"
    document.getElementById("claimEditBanner").classList.add("hidden")
  }

  function startEditClaim(claimId) {
    const claim = state.claims.find((c) => c.id === claimId)
    if (!claim) return

    editingClaimId = claim.id
    renderClaimFormSelects()

    document.getElementById("claimIdInput").value = claim.id
    document.getElementById("expenseDateInput").value = claim.date
    document.getElementById("applicantNameInput").value = claim.applicant

    const catSelect = document.getElementById("categorySelect")
    if (state.categories.some((c) => c.id === claim.categoryId)) {
      catSelect.value = claim.categoryId
    } else if (state.categories.length > 0) {
      catSelect.value = state.categories[0].id
    }

    const statusSelect = document.getElementById("statusSelect")
    if (state.statuses.some((s) => s.id === claim.statusId)) {
      statusSelect.value = claim.statusId
    } else if (state.statuses.length > 0) {
      statusSelect.value = state.statuses[0].id
    }

    document.getElementById("vendorInput").value = claim.vendor
    document.getElementById("amountInput").value = String(claim.amount)
    document.getElementById("taxTypeSelect").value = claim.taxType
    document.getElementById("invoiceNumberInput").value = claim.invoiceNumber || ""
    document.getElementById("memoInput").value = claim.memo || ""
    document.getElementById("receiptMemoInput").value = claim.receiptMemo || ""

    document.getElementById("claimFormHeading").textContent = `経費申請を編集（${claim.id}）`
    document.getElementById("submitClaimBtn").textContent = "変更を保存する"
    document.getElementById("claimEditBannerText").textContent =
      `${claim.id}「${claim.vendor}」を編集中です`
    document.getElementById("claimEditBanner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleClaimFormSubmit(e) {
    e.preventDefault()

    const date = document.getElementById("expenseDateInput").value.trim()
    const applicant = document.getElementById("applicantNameInput").value.trim()
    const categoryId = document.getElementById("categorySelect").value
    const statusId = document.getElementById("statusSelect").value
    const vendor = document.getElementById("vendorInput").value.trim()
    const amountRaw = document.getElementById("amountInput").value
    const amount = Math.round(Number(amountRaw))
    const taxType = document.getElementById("taxTypeSelect").value
    const invoiceNumber = normalizeInvoiceNumber(
      document.getElementById("invoiceNumberInput").value,
    )
    const memo = document.getElementById("memoInput").value.trim()
    const receiptMemo = document.getElementById("receiptMemoInput").value.trim()

    if (!date) {
      showToast("日付を入力してください。")
      return
    }
    if (!applicant) {
      showToast("申請者を入力してください。")
      return
    }
    if (!categoryId) {
      showToast("勘定科目を選択してください（設定タブから追加できます）。")
      return
    }
    if (!statusId) {
      showToast("承認ステータスを選択してください（設定タブから追加できます）。")
      return
    }
    if (!vendor) {
      showToast("支払先を入力してください。")
      return
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast("金額（税込）は1円以上の整数で入力してください。")
      return
    }
    if (invoiceNumber && !isValidInvoiceFormat(invoiceNumber)) {
      const ok = window.confirm(
        `インボイス登録番号「${invoiceNumber}」は「T＋13桁の数字」形式ではありません。\nこのまま登録してもよろしいですか？`,
      )
      if (!ok) return
    }

    const category = getCategoryById(categoryId)
    const status = getStatusById(statusId)

    const record = {
      id: editingClaimId || generateClaimCode(),
      date,
      applicant,
      categoryId,
      categoryNameSnapshot: category ? category.name : "",
      vendor,
      amount,
      invoiceNumber,
      taxType: TAX_TYPES.includes(taxType) ? taxType : "10%",
      statusId,
      statusNameSnapshot: status ? status.name : "",
      statusRoleSnapshot: status ? status.role : "pending",
      statusToneSnapshot: status ? status.tone : "neutral",
      memo,
      receiptMemo,
    }

    if (editingClaimId) {
      const idx = state.claims.findIndex((c) => c.id === editingClaimId)
      if (idx !== -1) {
        state.claims[idx] = record
      } else {
        state.claims.unshift(record)
      }
      showToast(`申請 ${record.id} を更新しました`)
    } else {
      state.claims.unshift(record)
      showToast(`申請 ${record.id} を登録しました`)
    }

    await persistState()
    resetClaimForm()
    renderAll()
    switchTab("list")
  }

  async function updateClaimStatus(claimId, nextStatusId) {
    const claim = state.claims.find((c) => c.id === claimId)
    const nextStatus = getStatusById(nextStatusId)
    if (!claim || !nextStatus) return
    if (claim.statusId === nextStatus.id) return

    claim.statusId = nextStatus.id
    claim.statusNameSnapshot = nextStatus.name
    claim.statusRoleSnapshot = nextStatus.role
    claim.statusToneSnapshot = nextStatus.tone

    await persistState()
    renderAll()
    showToast(`${claim.id} のステータスを「${nextStatus.name}」に変更しました`)
  }

  async function deleteClaim(claimId) {
    const claim = state.claims.find((c) => c.id === claimId)
    if (!claim) return
    const ok = window.confirm(
      `申請 ${claim.id}「${claim.vendor}」（${formatYen(claim.amount)}）を削除しますか？\nこの操作は取り消せません。`,
    )
    if (!ok) return

    state.claims = state.claims.filter((c) => c.id !== claimId)
    if (editingClaimId === claimId) {
      resetClaimForm()
    }
    await persistState()
    renderAll()
    showToast(`申請 ${claim.id} を削除しました`)
  }

  // ---------- Rendering: Settings (Categories & Statuses) ----------

  function renderCategoryMaster() {
    const listEl = document.getElementById("categoryMasterList")
    if (state.categories.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state" style="padding: 18px 12px;"><p style="margin:0;">勘定科目が0件です。下のフォームから追加してください。</p></div>'
      return
    }

    listEl.innerHTML = state.categories
      .map(
        (cat) => `
        <div class="master-item">
          <div class="master-info">
            <div class="master-head">
              <span class="master-name">${escapeHtml(cat.name)}</span>
              <span class="badge badge-neutral">標準：${escapeHtml(cat.defaultTaxType)}</span>
              ${cat.isTravel ? '<span class="badge badge-invoice-ok">今月交通費対象</span>' : ""}
            </div>
            ${cat.description ? `<div class="master-desc">${escapeHtml(cat.description)}</div>` : ""}
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="edit-category" data-id="${escapeHtml(cat.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-category" data-id="${escapeHtml(cat.id)}">削除</button>
          </div>
        </div>
      `,
      )
      .join("")
  }

  function resetCategoryForm() {
    editingCategoryId = null
    document.getElementById("categoryEditId").value = ""
    document.getElementById("categoryNameInput").value = ""
    document.getElementById("categoryDefaultTaxSelect").value = "10%"
    document.getElementById("categoryDescInput").value = ""
    document.getElementById("categoryIsTravelInput").checked = false
    document.getElementById("submitCategoryBtn").textContent = "勘定科目を追加"
    document.getElementById("categoryEditBanner").classList.add("hidden")
  }

  function startEditCategory(catId) {
    const cat = getCategoryById(catId)
    if (!cat) return
    editingCategoryId = cat.id
    document.getElementById("categoryEditId").value = cat.id
    document.getElementById("categoryNameInput").value = cat.name
    document.getElementById("categoryDefaultTaxSelect").value = cat.defaultTaxType
    document.getElementById("categoryDescInput").value = cat.description
    document.getElementById("categoryIsTravelInput").checked = Boolean(cat.isTravel)
    document.getElementById("submitCategoryBtn").textContent = "勘定科目を更新"
    document.getElementById("categoryEditBannerText").textContent =
      `勘定科目「${cat.name}」を編集中`
    document.getElementById("categoryEditBanner").classList.remove("hidden")
    document.getElementById("categoryNameInput").focus()
  }

  async function handleCategoryFormSubmit(e) {
    e.preventDefault()
    const name = document.getElementById("categoryNameInput").value.trim()
    const defaultTaxType = document.getElementById("categoryDefaultTaxSelect").value
    const description = document.getElementById("categoryDescInput").value.trim()
    const isTravel = document.getElementById("categoryIsTravelInput").checked

    if (!name) {
      showToast("勘定科目名を入力してください。")
      return
    }

    if (editingCategoryId) {
      const target = getCategoryById(editingCategoryId)
      if (target) {
        target.name = name
        target.defaultTaxType = TAX_TYPES.includes(defaultTaxType) ? defaultTaxType : "10%"
        target.description = description
        target.isTravel = isTravel
        state.claims.forEach((c) => {
          if (c.categoryId === target.id) {
            c.categoryNameSnapshot = target.name
          }
        })
      }
      showToast(`勘定科目「${name}」を更新しました`)
    } else {
      state.categories.push({
        id: generateId("cat"),
        name,
        defaultTaxType: TAX_TYPES.includes(defaultTaxType) ? defaultTaxType : "10%",
        isTravel,
        description,
      })
      showToast(`勘定科目「${name}」を追加しました`)
    }

    await persistState()
    resetCategoryForm()
    renderAll()
  }

  async function deleteCategory(catId) {
    const cat = getCategoryById(catId)
    if (!cat) return
    const usedCount = state.claims.filter((c) => c.categoryId === catId).length
    const extraMsg =
      usedCount > 0
        ? `\n※既存の申請 ${usedCount}件 で使用されています（削除しても申請自体は残り、科目名は「${cat.name}（削除済）」と表示されます）。`
        : ""
    const ok = window.confirm(`勘定科目「${cat.name}」を削除しますか？${extraMsg}`)
    if (!ok) return

    state.categories = state.categories.filter((c) => c.id !== catId)
    if (editingCategoryId === catId) {
      resetCategoryForm()
    }
    if (filters.categoryId === catId) {
      filters.categoryId = ""
    }
    await persistState()
    renderAll()
    showToast(`勘定科目「${cat.name}」を削除しました`)
  }

  function renderStatusMaster() {
    const listEl = document.getElementById("statusMasterList")
    if (state.statuses.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state" style="padding: 18px 12px;"><p style="margin:0;">承認ステータスが0件です。下のフォームから追加してください。</p></div>'
      return
    }

    listEl.innerHTML = state.statuses
      .map(
        (st) => `
        <div class="master-item">
          <div class="master-info">
            <div class="master-head">
              <span class="badge badge-tone-${escapeHtml(st.tone)}">${escapeHtml(st.name)}</span>
              <span class="badge badge-neutral">${escapeHtml(ROLE_LABELS[st.role] || st.role)}</span>
            </div>
            ${st.description ? `<div class="master-desc">${escapeHtml(st.description)}</div>` : ""}
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="edit-status" data-id="${escapeHtml(st.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-status" data-id="${escapeHtml(st.id)}">削除</button>
          </div>
        </div>
      `,
      )
      .join("")
  }

  function resetStatusForm() {
    editingStatusId = null
    document.getElementById("statusEditId").value = ""
    document.getElementById("statusNameInput").value = ""
    document.getElementById("statusRoleSelect").value = "pending"
    document.getElementById("statusToneSelect").value = "warning"
    document.getElementById("statusDescInput").value = ""
    document.getElementById("submitStatusBtn").textContent = "ステータスを追加"
    document.getElementById("statusEditBanner").classList.add("hidden")
  }

  function startEditStatus(statusId) {
    const st = getStatusById(statusId)
    if (!st) return
    editingStatusId = st.id
    document.getElementById("statusEditId").value = st.id
    document.getElementById("statusNameInput").value = st.name
    document.getElementById("statusRoleSelect").value = st.role
    document.getElementById("statusToneSelect").value = st.tone
    document.getElementById("statusDescInput").value = st.description
    document.getElementById("submitStatusBtn").textContent = "ステータスを更新"
    document.getElementById("statusEditBannerText").textContent =
      `承認ステータス「${st.name}」を編集中`
    document.getElementById("statusEditBanner").classList.remove("hidden")
    document.getElementById("statusNameInput").focus()
  }

  async function handleStatusFormSubmit(e) {
    e.preventDefault()
    const name = document.getElementById("statusNameInput").value.trim()
    const role = document.getElementById("statusRoleSelect").value
    const tone = document.getElementById("statusToneSelect").value
    const description = document.getElementById("statusDescInput").value.trim()

    if (!name) {
      showToast("ステータス名を入力してください。")
      return
    }

    if (editingStatusId) {
      const target = getStatusById(editingStatusId)
      if (target) {
        target.name = name
        target.role = STATUS_ROLES.includes(role) ? role : "pending"
        target.tone = STATUS_TONES.includes(tone) ? tone : "neutral"
        target.description = description
        state.claims.forEach((c) => {
          if (c.statusId === target.id) {
            c.statusNameSnapshot = target.name
            c.statusRoleSnapshot = target.role
            c.statusToneSnapshot = target.tone
          }
        })
      }
      showToast(`承認ステータス「${name}」を更新しました`)
    } else {
      state.statuses.push({
        id: generateId("st"),
        name,
        role: STATUS_ROLES.includes(role) ? role : "pending",
        tone: STATUS_TONES.includes(tone) ? tone : "neutral",
        description,
      })
      showToast(`承認ステータス「${name}」を追加しました`)
    }

    await persistState()
    resetStatusForm()
    renderAll()
  }

  async function deleteStatus(statusId) {
    const st = getStatusById(statusId)
    if (!st) return
    const usedCount = state.claims.filter((c) => c.statusId === statusId).length
    const extraMsg =
      usedCount > 0
        ? `\n※既存の申請 ${usedCount}件 で使用されています（削除しても申請自体は残り、ステータスは「${st.name}（削除済）」と表示されます）。`
        : ""
    const ok = window.confirm(`承認ステータス「${st.name}」を削除しますか？${extraMsg}`)
    if (!ok) return

    state.statuses = state.statuses.filter((s) => s.id !== statusId)
    if (editingStatusId === statusId) {
      resetStatusForm()
    }
    if (filters.statusId === statusId) {
      filters.statusId = ""
    }
    await persistState()
    renderAll()
    showToast(`承認ステータス「${st.name}」を削除しました`)
  }

  // ---------- CSV & JSON Export / Import / Reset ----------

  function csvEscape(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportCsv(onlyApprovedOrSettled = false) {
    const targetClaims = onlyApprovedOrSettled
      ? state.claims.filter((c) => {
          const role = resolveClaimStatus(c).role
          return role === "approved" || role === "settled"
        })
      : state.claims

    if (targetClaims.length === 0) {
      showToast("出力対象の経費申請データがありません。")
      return
    }

    const headers = [
      "申請ID",
      "日付",
      "申請者",
      "勘定科目",
      "支払先",
      "金額(税込)",
      "税区分",
      "消費税目安",
      "インボイス登録番号",
      "承認ステータス",
      "メモ",
      "領収書メモ",
    ]

    const rows = targetClaims.map((claim) => {
      const catInfo = resolveClaimCategory(claim)
      const stInfo = resolveClaimStatus(claim)
      const taxEst = calcEstimatedTax(claim.amount, claim.taxType)
      return [
        claim.id,
        claim.date,
        claim.applicant,
        catInfo.name,
        claim.vendor,
        claim.amount,
        claim.taxType,
        taxEst,
        claim.invoiceNumber,
        stInfo.name,
        claim.memo,
        claim.receiptMemo,
      ]
        .map(csvEscape)
        .join(",")
    })

    const csvString = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const dateStamp = getTodayString().replace(/-/g, "")
    const suffix = onlyApprovedOrSettled ? "approved" : "all"
    downloadBlob(csvString, `jobcan-keihi-${suffix}-${dateStamp}.csv`, "text/csv;charset=utf-8;")
    showToast(`CSV（${targetClaims.length}件・UTF-8 BOM付）を出力しました`)
  }

  function exportJsonBackup() {
    const dateStamp = getTodayString().replace(/-/g, "")
    downloadBlob(
      serializeStatePayload(),
      `jobcan-keihi-backup-${dateStamp}.json`,
      "application/json;charset=utf-8;",
    )
    showToast("JSONバックアップファイルを保存しました")
  }

  async function handleImportJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (
        !parsed ||
        typeof parsed !== "object" ||
        (!Array.isArray(parsed.claims) &&
          !Array.isArray(parsed.categories) &&
          !Array.isArray(parsed.statuses))
      ) {
        showToast("対応していないJSONファイル形式です。")
        return
      }
      const normalized = normalizeState(parsed)
      const ok = window.confirm(
        `JSONファイルから復元しますか？\n現在のデータは上書きされます。\n（復元対象：申請 ${normalized.claims.length}件 / 勘定科目 ${normalized.categories.length}件 / ステータス ${normalized.statuses.length}件）`,
      )
      if (!ok) return

      state = normalized
      resetFilters()
      resetAllEditStates()
      await persistState()
      renderAll()
      showToast(`JSONから復元しました（申請 ${state.claims.length}件）`)
    } catch {
      showToast("JSONファイルの読み込みに失敗しました。形式を確認してください。")
    }
  }

  async function reseedSampleData() {
    const ok = window.confirm(
      "初期サンプルデータ（経費申請6件・勘定科目6件・承認ステータス4件）を再投入しますか？\n現在のデータは上書きされます。",
    )
    if (!ok) return

    state = createSampleData()
    resetFilters()
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("サンプルデータ（6件）を再投入しました")
  }

  async function resetAllDataToZero() {
    const ok = window.confirm(
      "すべての経費申請・勘定科目・承認ステータスを0件に初期化しますか？\nこの操作は取り消せません。",
    )
    if (!ok) return

    state = { categories: [], statuses: [], claims: [] }
    resetFilters()
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  function resetFilters() {
    filters = { query: "", categoryId: "", statusId: "" }
    const searchEl = document.getElementById("searchInput")
    if (searchEl) searchEl.value = ""
  }

  function resetAllEditStates() {
    resetClaimForm()
    resetCategoryForm()
    resetStatusForm()
  }

  // ---------- Render All ----------

  function renderAll() {
    renderKpis()
    renderFilterOptions()
    renderClaimList()
    renderClaimFormSelects()
    renderCategoryMaster()
    renderStatusMaster()
    updateStorageStatusUI()
  }

  // ---------- Event Listeners ----------

  function bindEvents() {
    // Tab navigation
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header new claim button
    document.getElementById("headerNewClaimBtn").addEventListener("click", () => {
      if (editingClaimId) {
        if (!window.confirm("編集中の内容を破棄して新規申請を作成しますか？")) {
          return
        }
      }
      resetClaimForm()
      switchTab("form")
    })

    // Storage bar & data tab folder buttons
    document.getElementById("barConnectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("barReconnectFolderBtn").addEventListener("click", reconnectFolder)
    document.getElementById("barSaveNowBtn").addEventListener("click", () => {
      writeStateToFolder(false)
    })
    document.getElementById("dataConnectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
    document.getElementById("dataSaveNowBtn").addEventListener("click", () => {
      writeStateToFolder(false)
    })
    document.getElementById("dataDisconnectFolderBtn").addEventListener("click", disconnectFolder)

    // Filters
    document.getElementById("searchInput").addEventListener("input", (e) => {
      filters.query = e.target.value
      renderClaimList()
    })
    document.getElementById("filterCategory").addEventListener("change", (e) => {
      filters.categoryId = e.target.value
      renderClaimList()
    })
    document.getElementById("filterStatus").addEventListener("change", (e) => {
      filters.statusId = e.target.value
      renderFilterOptions()
      renderClaimList()
    })
    document.getElementById("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn")
      if (!btn) return
      filters.statusId = btn.dataset.statusChip || ""
      renderFilterOptions()
      renderClaimList()
    })
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      resetFilters()
      renderFilterOptions()
      renderClaimList()
    })
    document.getElementById("quickExportCsvBtn").addEventListener("click", () => {
      exportCsv(false)
    })

    // Claim list delegated actions
    document.getElementById("claimList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "quick-status") {
        updateClaimStatus(id, btn.dataset.nextStatusId)
      } else if (action === "edit-claim") {
        startEditClaim(id)
      } else if (action === "delete-claim") {
        deleteClaim(id)
      } else if (action === "go-new-claim") {
        resetClaimForm()
        switchTab("form")
      } else if (action === "reseed-from-empty") {
        reseedSampleData()
      } else if (action === "reset-filters") {
        resetFilters()
        renderFilterOptions()
        renderClaimList()
      }
    })

    document.getElementById("claimList").addEventListener("change", (e) => {
      const select = e.target.closest('select[data-action="select-status"]')
      if (!select) return
      if (select.value) {
        updateClaimStatus(select.dataset.id, select.value)
      }
    })

    // Claim form
    document.getElementById("claimForm").addEventListener("submit", handleClaimFormSubmit)
    document.getElementById("categorySelect").addEventListener("change", (e) => {
      if (editingClaimId) return
      const cat = getCategoryById(e.target.value)
      if (cat) {
        document.getElementById("taxTypeSelect").value = cat.defaultTaxType
      }
    })
    document.getElementById("cancelClaimEditBtn").addEventListener("click", () => {
      if (!window.confirm("編集中の内容を破棄してキャンセルしますか？")) return
      resetClaimForm()
      showToast("編集をキャンセルしました")
    })
    document.getElementById("resetClaimFormBtn").addEventListener("click", () => {
      if (!window.confirm("入力中の内容をクリアしますか？")) return
      resetClaimForm()
    })

    // Category master
    document
      .getElementById("categoryMasterForm")
      .addEventListener("submit", handleCategoryFormSubmit)
    document.getElementById("cancelCategoryEditBtn").addEventListener("click", () => {
      if (!window.confirm("勘定科目の編集をキャンセルしますか？")) return
      resetCategoryForm()
    })
    document.getElementById("categoryMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      if (btn.dataset.action === "edit-category") {
        startEditCategory(btn.dataset.id)
      } else if (btn.dataset.action === "delete-category") {
        deleteCategory(btn.dataset.id)
      }
    })

    // Status master
    document.getElementById("statusMasterForm").addEventListener("submit", handleStatusFormSubmit)
    document.getElementById("cancelStatusEditBtn").addEventListener("click", () => {
      if (!window.confirm("承認ステータスの編集をキャンセルしますか？")) return
      resetStatusForm()
    })
    document.getElementById("statusMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      if (btn.dataset.action === "edit-status") {
        startEditStatus(btn.dataset.id)
      } else if (btn.dataset.action === "delete-status") {
        deleteStatus(btn.dataset.id)
      }
    })

    // Data tab actions
    document.getElementById("exportAllCsvBtn").addEventListener("click", () => exportCsv(false))
    document.getElementById("exportApprovedCsvBtn").addEventListener("click", () => exportCsv(true))
    document.getElementById("exportJsonBtn").addEventListener("click", exportJsonBackup)
    document.getElementById("importJsonBtn").addEventListener("click", () => {
      const input = document.getElementById("importJsonInput")
      input.value = ""
      input.click()
    })
    document.getElementById("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (file) handleImportJsonFile(file)
    })
    document.getElementById("reseedSampleBtn").addEventListener("click", reseedSampleData)
    document.getElementById("resetAllDataBtn").addEventListener("click", resetAllDataToZero)
  }

  // ---------- Init ----------

  function init() {
    loadStateFromLocalStorage()
    bindEvents()
    resetClaimForm()
    renderAll()
    initFolderHandle()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
