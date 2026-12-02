;(() => {
  "use strict"

  const STORAGE_KEY = "rakurakuseisan_daitai_v1"
  const IDB_NAME = "rakurakuseisan_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "dataDirectory"
  const DATA_FILENAME = "rakurakuseisan-daitai-data.json"

  const STATUS_LIST = ["申請中", "承認済", "差戻し", "精算済"]
  const TAX_TYPES = ["10%", "8%軽減", "非課税"]

  let state = {
    categories: [],
    applicants: [],
    claims: [],
  }

  let filters = {
    query: "",
    applicantId: "",
    categoryId: "",
    status: "",
  }

  let activeTab = "list"
  let editingClaimId = null
  let editingCategoryId = null
  let editingApplicantId = null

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
      const m = /^EXP-(\d+)$/.exec(c.id || "")
      if (m) {
        const n = Number(m[1])
        if (n > maxNum) maxNum = n
      }
    }
    return `EXP-${maxNum + 1}`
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

  function getStatusClass(status) {
    switch (status) {
      case "申請中":
        return "pending"
      case "承認済":
        return "approved"
      case "差戻し":
        return "rejected"
      case "精算済":
        return "settled"
      default:
        return "pending"
    }
  }

  // ---------- Seed Data ----------

  function createSampleData() {
    const today = getTodayString()
    const d1 = getDateOffsetInCurrentMonth(2)
    const d2 = getDateOffsetInCurrentMonth(4)
    const d3 = getDateOffsetInCurrentMonth(6)
    const d4 = getDateOffsetInCurrentMonth(8)
    const d5 = getDateOffsetInCurrentMonth(10)

    const categories = [
      {
        id: "cat-travel",
        name: "旅費交通費",
        defaultTaxType: "10%",
        description: "電車・バス・タクシー・出張旅費など",
      },
      {
        id: "cat-meeting",
        name: "会議費",
        defaultTaxType: "8%軽減",
        description: "打合せ時の飲食・貸会議室利用など",
      },
      {
        id: "cat-entertainment",
        name: "交際費",
        defaultTaxType: "10%",
        description: "取引先との会食・手土産・贈答品など",
      },
      {
        id: "cat-supplies",
        name: "消耗品費",
        defaultTaxType: "10%",
        description: "文房具・PC周辺機器・事務備品など",
      },
      {
        id: "cat-telecom",
        name: "通信費",
        defaultTaxType: "10%",
        description: "切手・レターパック・モバイルWi-Fiなど",
      },
    ]

    const applicants = [
      {
        id: "app-sato",
        name: "佐藤 健太",
        department: "営業部",
        bankMemo: "三菱UFJ銀行 新宿支店（社内台帳登録済）",
      },
      {
        id: "app-suzuki",
        name: "鈴木 美咲",
        department: "制作・デザイン部",
        bankMemo: "楽天銀行 第一営業支店（社内台帳登録済）",
      },
      {
        id: "app-takahashi",
        name: "高橋 誠",
        department: "管理部",
        bankMemo: "みずほ銀行 渋谷支店（社内台帳登録済）",
      },
    ]

    const claims = [
      {
        id: "EXP-1001",
        appliedDate: today,
        usageDate: d5,
        applicantId: "app-sato",
        applicantNameSnapshot: "佐藤 健太",
        applicantDeptSnapshot: "営業部",
        categoryId: "cat-travel",
        categoryNameSnapshot: "旅費交通費",
        vendorOrRoute: "JR東日本（新宿〜品川 往復）＋タクシー",
        amount: 2480,
        taxType: "10%",
        hasReceipt: "あり",
        status: "申請中",
        memo: "株式会社青葉商事様 定例提案訪問（帰路大雨のためタクシー利用）",
      },
      {
        id: "EXP-1002",
        appliedDate: d4,
        usageDate: d4,
        applicantId: "app-suzuki",
        applicantNameSnapshot: "鈴木 美咲",
        applicantDeptSnapshot: "制作・デザイン部",
        categoryId: "cat-supplies",
        categoryNameSnapshot: "消耗品費",
        vendorOrRoute: "ヨドバシカメラ 新宿西口本店（USB-Cハブ）",
        amount: 4980,
        taxType: "10%",
        hasReceipt: "あり",
        status: "承認済",
        memo: "デザイン確認用の外部モニター接続アダプタ購入",
      },
      {
        id: "EXP-1003",
        appliedDate: today,
        usageDate: d5,
        applicantId: "app-sato",
        applicantNameSnapshot: "佐藤 健太",
        applicantDeptSnapshot: "営業部",
        categoryId: "cat-meeting",
        categoryNameSnapshot: "会議費",
        vendorOrRoute: "スターバックス 渋谷スクランブルスクエア店",
        amount: 1620,
        taxType: "8%軽減",
        hasReceipt: "あり",
        status: "申請中",
        memo: "新規LP要件定義打合せ（社内2名・先方1名 テイクアウト飲料）",
      },
      {
        id: "EXP-1004",
        appliedDate: d2,
        usageDate: d1,
        applicantId: "app-takahashi",
        applicantNameSnapshot: "高橋 誠",
        applicantDeptSnapshot: "管理部",
        categoryId: "cat-telecom",
        categoryNameSnapshot: "通信費",
        vendorOrRoute: "日本郵便 渋谷郵便局（レターパックプラス 5通）",
        amount: 3000,
        taxType: "10%",
        hasReceipt: "あり",
        status: "精算済",
        memo: "契約書原本および請求書郵送用（管理部ストック分）",
      },
      {
        id: "EXP-1005",
        appliedDate: d3,
        usageDate: d3,
        applicantId: "app-sato",
        applicantNameSnapshot: "佐藤 健太",
        applicantDeptSnapshot: "営業部",
        categoryId: "cat-entertainment",
        categoryNameSnapshot: "交際費",
        vendorOrRoute: "和食ダイニング 恵比寿 蔵（取引先会食）",
        amount: 16500,
        taxType: "10%",
        hasReceipt: "あり",
        status: "承認済",
        memo: "株式会社ミライ製作所 担当者様との年間保守更新会食（計3名）",
      },
      {
        id: "EXP-1006",
        appliedDate: d2,
        usageDate: d1,
        applicantId: "app-suzuki",
        applicantNameSnapshot: "鈴木 美咲",
        applicantDeptSnapshot: "制作・デザイン部",
        categoryId: "cat-travel",
        categoryNameSnapshot: "旅費交通費",
        vendorOrRoute: "東京メトロ（表参道〜銀座 往復）",
        amount: 420,
        taxType: "10%",
        hasReceipt: "なし",
        status: "差戻し",
        memo: "印刷見本確認のため訪問（※差戻し理由：訪問先社名をメモに追記してください）",
      },
    ]

    return { categories, applicants, claims }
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
            description: String(c.description || "").trim(),
          }))
      : []

    const applicants = Array.isArray(raw.applicants)
      ? raw.applicants
          .filter((a) => a && typeof a.name === "string" && a.name.trim())
          .map((a) => ({
            id: String(a.id || generateId("app")),
            name: a.name.trim(),
            department: String(a.department || "").trim(),
            bankMemo: String(a.bankMemo || "").trim(),
          }))
      : []

    const claims = Array.isArray(raw.claims)
      ? raw.claims
          .filter((c) => c && typeof c.vendorOrRoute === "string")
          .map((c) => ({
            id: String(c.id || generateId("EXP")),
            appliedDate: String(c.appliedDate || getTodayString()),
            usageDate: String(c.usageDate || c.appliedDate || getTodayString()),
            applicantId: String(c.applicantId || ""),
            applicantNameSnapshot: String(c.applicantNameSnapshot || ""),
            applicantDeptSnapshot: String(c.applicantDeptSnapshot || ""),
            categoryId: String(c.categoryId || ""),
            categoryNameSnapshot: String(c.categoryNameSnapshot || ""),
            vendorOrRoute: String(c.vendorOrRoute || "").trim(),
            amount: Math.max(0, Math.round(Number(c.amount) || 0)),
            taxType: TAX_TYPES.includes(c.taxType) ? c.taxType : "10%",
            hasReceipt: c.hasReceipt === "なし" ? "なし" : "あり",
            status: STATUS_LIST.includes(c.status) ? c.status : "申請中",
            memo: String(c.memo || "").trim(),
          }))
      : []

    return { categories, applicants, claims }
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
        app: "rakurakuseisan-daitai",
        updatedAt: new Date().toISOString(),
        categories: state.categories,
        applicants: state.applicants,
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
        "お使いのブラウザは File System Access API に非対応のため、自動的にブラウザ内（localStorage）へ保存されます。必要な場合は下のJSONバックアップをご活用ください。"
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

  function getApplicantById(id) {
    return state.applicants.find((a) => a.id === id) || null
  }

  function resolveClaimCategoryName(claim) {
    const cat = getCategoryById(claim.categoryId)
    if (cat) return cat.name
    return claim.categoryNameSnapshot ? `${claim.categoryNameSnapshot}（マスタ削除済）` : "未設定"
  }

  function resolveClaimApplicantInfo(claim) {
    const app = getApplicantById(claim.applicantId)
    if (app) {
      return { name: app.name, department: app.department, bankMemo: app.bankMemo }
    }
    return {
      name: claim.applicantNameSnapshot
        ? `${claim.applicantNameSnapshot}（マスタ削除済）`
        : "未設定",
      department: claim.applicantDeptSnapshot || "",
      bankMemo: "",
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
        if (filters.applicantId && claim.applicantId !== filters.applicantId) return false
        if (filters.categoryId && claim.categoryId !== filters.categoryId) return false
        if (filters.status && claim.status !== filters.status) return false
        if (q) {
          const catName = resolveClaimCategoryName(claim).toLowerCase()
          const appInfo = resolveClaimApplicantInfo(claim)
          const haystack = [
            claim.id,
            claim.vendorOrRoute,
            claim.memo,
            claim.taxType,
            claim.status,
            catName,
            appInfo.name.toLowerCase(),
            appInfo.department.toLowerCase(),
          ]
            .join(" ")
            .toLowerCase()
          if (!haystack.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (b.appliedDate !== a.appliedDate) {
          return b.appliedDate.localeCompare(a.appliedDate)
        }
        return b.id.localeCompare(a.id)
      })
  }

  function renderKpis() {
    const totalCount = state.claims.length
    const totalAmount = state.claims.reduce((sum, c) => sum + c.amount, 0)

    const pendingClaims = state.claims.filter((c) => c.status === "申請中")
    const pendingAmount = pendingClaims.reduce((sum, c) => sum + c.amount, 0)

    const approvedClaims = state.claims.filter((c) => c.status === "承認済")
    const approvedAmount = approvedClaims.reduce((sum, c) => sum + c.amount, 0)

    const ym = getCurrentYearMonth()
    const monthlyScheduledClaims = state.claims.filter((c) => {
      const inMonth = (c.appliedDate || "").startsWith(ym) || (c.usageDate || "").startsWith(ym)
      return inMonth && (c.status === "申請中" || c.status === "承認済")
    })
    const monthlyAmount = monthlyScheduledClaims.reduce((sum, c) => sum + c.amount, 0)

    document.getElementById("kpiTotalCount").textContent = `${totalCount}件`
    document.getElementById("kpiTotalAmountSub").textContent =
      `全申請合計 ${formatYen(totalAmount)}`

    document.getElementById("kpiPendingCount").textContent = `${pendingClaims.length}件`
    document.getElementById("kpiPendingAmountSub").textContent =
      `申請中 ${formatYen(pendingAmount)}`

    document.getElementById("kpiApprovedAmount").textContent = formatYen(approvedAmount)
    document.getElementById("kpiApprovedCountSub").textContent = `承認済 ${approvedClaims.length}件`

    document.getElementById("kpiMonthlyAmount").textContent = formatYen(monthlyAmount)
    document.getElementById("kpiMonthlyLabelSub").textContent =
      `${formatCurrentYearMonthJp()}（申請中＋承認済）`
  }

  function renderFilterOptions() {
    const appSelect = document.getElementById("filterApplicant")
    const catSelect = document.getElementById("filterCategory")
    const statusSelect = document.getElementById("filterStatus")

    const prevApp = filters.applicantId
    appSelect.innerHTML =
      '<option value="">すべての申請者</option>' +
      state.applicants
        .map(
          (a) =>
            `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}${a.department ? `（${escapeHtml(a.department)}）` : ""}</option>`,
        )
        .join("")
    if (state.applicants.some((a) => a.id === prevApp)) {
      appSelect.value = prevApp
    } else {
      filters.applicantId = ""
      appSelect.value = ""
    }

    const prevCat = filters.categoryId
    catSelect.innerHTML =
      '<option value="">すべての科目</option>' +
      state.categories
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
        .join("")
    if (state.categories.some((c) => c.id === prevCat)) {
      catSelect.value = prevCat
    } else {
      filters.categoryId = ""
      catSelect.value = ""
    }

    statusSelect.value = filters.status
    document.querySelectorAll("#statusChips .chip-btn").forEach((btn) => {
      btn.classList.toggle("active", (btn.dataset.statusChip || "") === filters.status)
    })
  }

  function buildQuickActionButtons(claim) {
    const buttons = []
    if (claim.status === "申請中") {
      buttons.push(
        `<button type="button" class="btn btn-primary btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status="承認済">承認する</button>`,
      )
      buttons.push(
        `<button type="button" class="btn btn-danger btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status="差戻し">差戻し</button>`,
      )
    } else if (claim.status === "承認済") {
      buttons.push(
        `<button type="button" class="btn btn-success btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status="精算済">精算済にする</button>`,
      )
      buttons.push(
        `<button type="button" class="btn btn-danger btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status="差戻し">差戻し</button>`,
      )
    } else if (claim.status === "差戻し") {
      buttons.push(
        `<button type="button" class="btn btn-warning btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status="申請中">再申請</button>`,
      )
      buttons.push(
        `<button type="button" class="btn btn-primary btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status="承認済">承認する</button>`,
      )
    } else if (claim.status === "精算済") {
      buttons.push(
        `<button type="button" class="btn btn-sm" data-action="quick-status" data-id="${escapeHtml(claim.id)}" data-next-status="承認済">承認済へ戻す</button>`,
      )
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
          <p>「新規経費申請」から登録するか、サンプルデータを再投入して動作を確認できます。</p>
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
          <p>検索キーワードやフィルター条件を変更してください。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-sm" data-action="reset-filters">絞り込みを解除</button>
          </div>
        </div>
      `
      return
    }

    listEl.innerHTML = filtered
      .map((claim) => {
        const statusKey = getStatusClass(claim.status)
        const catName = resolveClaimCategoryName(claim)
        const appInfo = resolveClaimApplicantInfo(claim)
        const taxEst = calcEstimatedTax(claim.amount, claim.taxType)
        const receiptBadgeClass =
          claim.hasReceipt === "あり" ? "badge-receipt-yes" : "badge-receipt-no"

        const statusOptionsHtml = STATUS_LIST.map(
          (st) =>
            `<option value="${escapeHtml(st)}" ${st === claim.status ? "selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="record-card status-${statusKey}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(claim.id)}</div>
                <h3 class="record-title">${escapeHtml(claim.vendorOrRoute)}</h3>
                <div class="record-badges">
                  <span class="badge badge-status-${statusKey}">${escapeHtml(claim.status)}</span>
                  <span class="badge badge-neutral">${escapeHtml(catName)}</span>
                  <span class="badge badge-neutral">${escapeHtml(claim.taxType)}</span>
                  <span class="badge ${receiptBadgeClass}">領収書：${escapeHtml(claim.hasReceipt)}</span>
                </div>
              </div>
              <div class="record-amount-wrap">
                <div class="record-amount">${formatYen(claim.amount)}</div>
                <div class="field-hint">税込（うち消費税目安 ${formatYen(taxEst)}）</div>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">利用日</span>
                <span class="meta-value">${escapeHtml(claim.usageDate)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">申請日</span>
                <span class="meta-value">${escapeHtml(claim.appliedDate)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">申請者・部署</span>
                <span class="meta-value">${escapeHtml(appInfo.name)}${appInfo.department ? `（${escapeHtml(appInfo.department)}）` : ""}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">経費科目 / 税区分</span>
                <span class="meta-value">${escapeHtml(catName)} / ${escapeHtml(claim.taxType)}</span>
              </div>
            </div>

            ${claim.memo ? `<div class="record-memo">${escapeHtml(claim.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                ${buildQuickActionButtons(claim)}
                <select
                  class="quick-status-select"
                  aria-label="${escapeHtml(claim.id)} のステータス変更"
                  data-action="select-status"
                  data-id="${escapeHtml(claim.id)}"
                >
                  ${statusOptionsHtml}
                </select>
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

  function renderClaimFormSelects() {
    const appSelect = document.getElementById("applicantSelect")
    const catSelect = document.getElementById("categorySelect")
    const warningEl = document.getElementById("formMasterWarning")

    const currentAppVal = appSelect.value
    const currentCatVal = catSelect.value

    if (state.applicants.length === 0) {
      appSelect.innerHTML = '<option value="">（申請者マスタが未登録です）</option>'
    } else {
      appSelect.innerHTML = state.applicants
        .map(
          (a) =>
            `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}${a.department ? `（${escapeHtml(a.department)}）` : ""}</option>`,
        )
        .join("")
      if (state.applicants.some((a) => a.id === currentAppVal)) {
        appSelect.value = currentAppVal
      }
    }

    if (state.categories.length === 0) {
      catSelect.innerHTML = '<option value="">（経費科目マスタが未登録です）</option>'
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

    const hasMissingMaster = state.applicants.length === 0 || state.categories.length === 0
    warningEl.classList.toggle("hidden", !hasMissingMaster)
  }

  function resetClaimForm() {
    editingClaimId = null
    document.getElementById("claimIdInput").value = ""
    const today = getTodayString()
    document.getElementById("appliedDateInput").value = today
    document.getElementById("usageDateInput").value = today

    renderClaimFormSelects()

    if (state.applicants.length > 0) {
      document.getElementById("applicantSelect").value = state.applicants[0].id
    }
    if (state.categories.length > 0) {
      document.getElementById("categorySelect").value = state.categories[0].id
      document.getElementById("taxTypeSelect").value = state.categories[0].defaultTaxType
    } else {
      document.getElementById("taxTypeSelect").value = "10%"
    }

    document.getElementById("vendorOrRouteInput").value = ""
    document.getElementById("amountInput").value = ""
    document.getElementById("receiptSelect").value = "あり"
    document.getElementById("statusSelect").value = "申請中"
    document.getElementById("memoInput").value = ""

    document.getElementById("claimFormHeading").textContent = "新規経費・交通費の申請"
    document.getElementById("submitClaimBtn").textContent = "申請を登録する"
    document.getElementById("claimEditBanner").classList.add("hidden")
  }

  function startEditClaim(claimId) {
    const claim = state.claims.find((c) => c.id === claimId)
    if (!claim) return

    editingClaimId = claim.id
    renderClaimFormSelects()

    document.getElementById("claimIdInput").value = claim.id
    document.getElementById("appliedDateInput").value = claim.appliedDate
    document.getElementById("usageDateInput").value = claim.usageDate

    const appSelect = document.getElementById("applicantSelect")
    if (state.applicants.some((a) => a.id === claim.applicantId)) {
      appSelect.value = claim.applicantId
    } else if (state.applicants.length > 0) {
      appSelect.value = state.applicants[0].id
    }

    const catSelect = document.getElementById("categorySelect")
    if (state.categories.some((c) => c.id === claim.categoryId)) {
      catSelect.value = claim.categoryId
    } else if (state.categories.length > 0) {
      catSelect.value = state.categories[0].id
    }

    document.getElementById("vendorOrRouteInput").value = claim.vendorOrRoute
    document.getElementById("amountInput").value = String(claim.amount)
    document.getElementById("taxTypeSelect").value = claim.taxType
    document.getElementById("receiptSelect").value = claim.hasReceipt
    document.getElementById("statusSelect").value = claim.status
    document.getElementById("memoInput").value = claim.memo

    document.getElementById("claimFormHeading").textContent = `経費申請を編集（${claim.id}）`
    document.getElementById("submitClaimBtn").textContent = "変更を保存する"
    document.getElementById("claimEditBannerText").textContent =
      `${claim.id}「${claim.vendorOrRoute}」を編集中です`
    document.getElementById("claimEditBanner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleClaimFormSubmit(e) {
    e.preventDefault()

    const appliedDate = document.getElementById("appliedDateInput").value.trim()
    const usageDate = document.getElementById("usageDateInput").value.trim()
    const applicantId = document.getElementById("applicantSelect").value
    const categoryId = document.getElementById("categorySelect").value
    const vendorOrRoute = document.getElementById("vendorOrRouteInput").value.trim()
    const amountRaw = document.getElementById("amountInput").value
    const amount = Math.round(Number(amountRaw))
    const taxType = document.getElementById("taxTypeSelect").value
    const hasReceipt = document.getElementById("receiptSelect").value
    const status = document.getElementById("statusSelect").value
    const memo = document.getElementById("memoInput").value.trim()

    if (!appliedDate || !usageDate) {
      showToast("申請日と利用日を入力してください。")
      return
    }
    if (!applicantId) {
      showToast("申請者を選択してください（未登録の場合はマスタから追加してください）。")
      return
    }
    if (!categoryId) {
      showToast("経費科目を選択してください（未登録の場合はマスタから追加してください）。")
      return
    }
    if (!vendorOrRoute) {
      showToast("支払先・区間を入力してください。")
      return
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast("金額（税込）は1円以上の整数で入力してください。")
      return
    }

    const applicant = getApplicantById(applicantId)
    const category = getCategoryById(categoryId)

    const record = {
      id: editingClaimId || generateClaimCode(),
      appliedDate,
      usageDate,
      applicantId,
      applicantNameSnapshot: applicant ? applicant.name : "",
      applicantDeptSnapshot: applicant ? applicant.department : "",
      categoryId,
      categoryNameSnapshot: category ? category.name : "",
      vendorOrRoute,
      amount,
      taxType: TAX_TYPES.includes(taxType) ? taxType : "10%",
      hasReceipt: hasReceipt === "なし" ? "なし" : "あり",
      status: STATUS_LIST.includes(status) ? status : "申請中",
      memo,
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

  async function updateClaimStatus(claimId, nextStatus) {
    const claim = state.claims.find((c) => c.id === claimId)
    if (!claim || !STATUS_LIST.includes(nextStatus)) return
    if (claim.status === nextStatus) return
    claim.status = nextStatus
    await persistState()
    renderAll()
    showToast(`${claim.id} のステータスを「${nextStatus}」に変更しました`)
  }

  async function deleteClaim(claimId) {
    const claim = state.claims.find((c) => c.id === claimId)
    if (!claim) return
    const ok = window.confirm(
      `申請 ${claim.id}「${claim.vendorOrRoute}」（${formatYen(claim.amount)}）を削除しますか？\nこの操作は取り消せません。`,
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

  // ---------- Rendering: Master ----------

  function renderCategoryMaster() {
    const listEl = document.getElementById("categoryMasterList")
    if (state.categories.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state" style="padding: 18px 12px;"><p style="margin:0;">経費科目が0件です。下のフォームから追加してください。</p></div>'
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
    document.getElementById("submitCategoryBtn").textContent = "科目を追加"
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
    document.getElementById("submitCategoryBtn").textContent = "科目を更新"
    document.getElementById("categoryEditBannerText").textContent = `科目「${cat.name}」を編集中`
    document.getElementById("categoryEditBanner").classList.remove("hidden")
    document.getElementById("categoryNameInput").focus()
  }

  async function handleCategoryFormSubmit(e) {
    e.preventDefault()
    const name = document.getElementById("categoryNameInput").value.trim()
    const defaultTaxType = document.getElementById("categoryDefaultTaxSelect").value
    const description = document.getElementById("categoryDescInput").value.trim()

    if (!name) {
      showToast("科目名を入力してください。")
      return
    }

    if (editingCategoryId) {
      const target = getCategoryById(editingCategoryId)
      if (target) {
        target.name = name
        target.defaultTaxType = TAX_TYPES.includes(defaultTaxType) ? defaultTaxType : "10%"
        target.description = description
        state.claims.forEach((c) => {
          if (c.categoryId === target.id) {
            c.categoryNameSnapshot = target.name
          }
        })
      }
      showToast(`経費科目「${name}」を更新しました`)
    } else {
      state.categories.push({
        id: generateId("cat"),
        name,
        defaultTaxType: TAX_TYPES.includes(defaultTaxType) ? defaultTaxType : "10%",
        description,
      })
      showToast(`経費科目「${name}」を追加しました`)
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
        ? `\n※既存の申請 ${usedCount}件 で使用されています（削除しても申請自体は残り、科目名は「${cat.name}（マスタ削除済）」と表示されます）。`
        : ""
    const ok = window.confirm(`経費科目「${cat.name}」を削除しますか？${extraMsg}`)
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
    showToast(`経費科目「${cat.name}」を削除しました`)
  }

  function renderApplicantMaster() {
    const listEl = document.getElementById("applicantMasterList")
    if (state.applicants.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state" style="padding: 18px 12px;"><p style="margin:0;">申請者が0件です。下のフォームから追加してください。</p></div>'
      return
    }

    listEl.innerHTML = state.applicants
      .map(
        (app) => `
        <div class="master-item">
          <div class="master-info">
            <div class="master-head">
              <span class="master-name">${escapeHtml(app.name)}</span>
              ${app.department ? `<span class="badge badge-neutral">${escapeHtml(app.department)}</span>` : ""}
            </div>
            ${app.bankMemo ? `<div class="master-desc">精算口座メモ：${escapeHtml(app.bankMemo)}</div>` : ""}
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="edit-applicant" data-id="${escapeHtml(app.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-applicant" data-id="${escapeHtml(app.id)}">削除</button>
          </div>
        </div>
      `,
      )
      .join("")
  }

  function resetApplicantForm() {
    editingApplicantId = null
    document.getElementById("applicantEditId").value = ""
    document.getElementById("applicantNameInput").value = ""
    document.getElementById("applicantDeptInput").value = ""
    document.getElementById("applicantBankInput").value = ""
    document.getElementById("submitApplicantBtn").textContent = "申請者を追加"
    document.getElementById("applicantEditBanner").classList.add("hidden")
  }

  function startEditApplicant(appId) {
    const app = getApplicantById(appId)
    if (!app) return
    editingApplicantId = app.id
    document.getElementById("applicantEditId").value = app.id
    document.getElementById("applicantNameInput").value = app.name
    document.getElementById("applicantDeptInput").value = app.department
    document.getElementById("applicantBankInput").value = app.bankMemo
    document.getElementById("submitApplicantBtn").textContent = "申請者を更新"
    document.getElementById("applicantEditBannerText").textContent = `申請者「${app.name}」を編集中`
    document.getElementById("applicantEditBanner").classList.remove("hidden")
    document.getElementById("applicantNameInput").focus()
  }

  async function handleApplicantFormSubmit(e) {
    e.preventDefault()
    const name = document.getElementById("applicantNameInput").value.trim()
    const department = document.getElementById("applicantDeptInput").value.trim()
    const bankMemo = document.getElementById("applicantBankInput").value.trim()

    if (!name || !department) {
      showToast("氏名と部署を入力してください。")
      return
    }

    if (editingApplicantId) {
      const target = getApplicantById(editingApplicantId)
      if (target) {
        target.name = name
        target.department = department
        target.bankMemo = bankMemo
        state.claims.forEach((c) => {
          if (c.applicantId === target.id) {
            c.applicantNameSnapshot = target.name
            c.applicantDeptSnapshot = target.department
          }
        })
      }
      showToast(`申請者「${name}」を更新しました`)
    } else {
      state.applicants.push({
        id: generateId("app"),
        name,
        department,
        bankMemo,
      })
      showToast(`申請者「${name}」を追加しました`)
    }

    await persistState()
    resetApplicantForm()
    renderAll()
  }

  async function deleteApplicant(appId) {
    const app = getApplicantById(appId)
    if (!app) return
    const usedCount = state.claims.filter((c) => c.applicantId === appId).length
    const extraMsg =
      usedCount > 0
        ? `\n※既存の申請 ${usedCount}件 で使用されています（削除しても申請自体は残り、氏名に「（マスタ削除済）」と表示されます）。`
        : ""
    const ok = window.confirm(`申請者「${app.name}」を削除しますか？${extraMsg}`)
    if (!ok) return

    state.applicants = state.applicants.filter((a) => a.id !== appId)
    if (editingApplicantId === appId) {
      resetApplicantForm()
    }
    if (filters.applicantId === appId) {
      filters.applicantId = ""
    }
    await persistState()
    renderAll()
    showToast(`申請者「${app.name}」を削除しました`)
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
      ? state.claims.filter((c) => c.status === "承認済" || c.status === "精算済")
      : state.claims

    if (targetClaims.length === 0) {
      showToast("出力対象の申請データがありません。")
      return
    }

    const headers = [
      "申請ID",
      "申請日",
      "利用日",
      "申請者",
      "部署",
      "経費科目",
      "支払先・区間",
      "金額(税込)",
      "税区分",
      "消費税目安",
      "領収書有無",
      "ステータス",
      "目的・メモ",
      "精算口座メモ",
    ]

    const rows = targetClaims.map((claim) => {
      const appInfo = resolveClaimApplicantInfo(claim)
      const catName = resolveClaimCategoryName(claim)
      const taxEst = calcEstimatedTax(claim.amount, claim.taxType)
      return [
        claim.id,
        claim.appliedDate,
        claim.usageDate,
        appInfo.name,
        appInfo.department,
        catName,
        claim.vendorOrRoute,
        claim.amount,
        claim.taxType,
        taxEst,
        claim.hasReceipt,
        claim.status,
        claim.memo,
        appInfo.bankMemo,
      ]
        .map(csvEscape)
        .join(",")
    })

    const csvString = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const dateStamp = getTodayString().replace(/-/g, "")
    const suffix = onlyApprovedOrSettled ? "approved" : "all"
    downloadBlob(
      csvString,
      `rakurakuseisan-keihi-${suffix}-${dateStamp}.csv`,
      "text/csv;charset=utf-8;",
    )
    showToast(`CSV（${targetClaims.length}件・UTF-8 BOM付）を出力しました`)
  }

  function exportJsonBackup() {
    const dateStamp = getTodayString().replace(/-/g, "")
    downloadBlob(
      serializeStatePayload(),
      `rakurakuseisan-backup-${dateStamp}.json`,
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
          !Array.isArray(parsed.applicants))
      ) {
        showToast("対応していないJSONファイル形式です。")
        return
      }
      const normalized = normalizeState(parsed)
      const ok = window.confirm(
        `JSONファイルから復元しますか？\n現在のデータは上書きされます。\n（復元対象：申請 ${normalized.claims.length}件 / 科目 ${normalized.categories.length}件 / 申請者 ${normalized.applicants.length}名）`,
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
      "初期サンプルデータ（申請6件・経費科目5件・申請者3名）を再投入しますか？\n現在のデータは上書きされます。",
    )
    if (!ok) return

    state = createSampleData()
    resetFilters()
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  async function resetAllDataToZero() {
    const ok = window.confirm(
      "すべての申請データ・経費科目マスタ・申請者マスタを0件に初期化しますか？\nこの操作は取り消せません。",
    )
    if (!ok) return

    state = { categories: [], applicants: [], claims: [] }
    resetFilters()
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  function resetFilters() {
    filters = { query: "", applicantId: "", categoryId: "", status: "" }
    const searchEl = document.getElementById("searchInput")
    if (searchEl) searchEl.value = ""
  }

  function resetAllEditStates() {
    resetClaimForm()
    resetCategoryForm()
    resetApplicantForm()
  }

  // ---------- Master Render All ----------

  function renderAll() {
    renderKpis()
    renderFilterOptions()
    renderClaimList()
    renderClaimFormSelects()
    renderCategoryMaster()
    renderApplicantMaster()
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
    document.getElementById("filterApplicant").addEventListener("change", (e) => {
      filters.applicantId = e.target.value
      renderClaimList()
    })
    document.getElementById("filterCategory").addEventListener("change", (e) => {
      filters.categoryId = e.target.value
      renderClaimList()
    })
    document.getElementById("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderFilterOptions()
      renderClaimList()
    })
    document.getElementById("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn")
      if (!btn) return
      filters.status = btn.dataset.statusChip || ""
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
        updateClaimStatus(id, btn.dataset.nextStatus)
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
      updateClaimStatus(select.dataset.id, select.value)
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
      if (!window.confirm("経費科目の編集をキャンセルしますか？")) return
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

    // Applicant master
    document
      .getElementById("applicantMasterForm")
      .addEventListener("submit", handleApplicantFormSubmit)
    document.getElementById("cancelApplicantEditBtn").addEventListener("click", () => {
      if (!window.confirm("申請者の編集をキャンセルしますか？")) return
      resetApplicantForm()
    })
    document.getElementById("applicantMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      if (btn.dataset.action === "edit-applicant") {
        startEditApplicant(btn.dataset.id)
      } else if (btn.dataset.action === "delete-applicant") {
        deleteApplicant(btn.dataset.id)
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
