;(() => {
  "use strict"

  const STORAGE_KEY = "proline_daitai_demo_v1"
  const IDB_NAME = "proline_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "proline-daitai-data.json"

  const RESERVATION_STATUSES = ["未予約", "予約確定", "実施済み", "キャンセル"]
  const TAG_COLORS = ["green", "blue", "amber", "purple", "rose"]

  const SIM_QUESTIONS = {
    q1: [
      {
        id: "lead",
        main: "集客・ステップ配信の自動化",
        sub: "友だち登録直後から見込み客を育成したい",
      },
      {
        id: "booking",
        main: "来店・個別面談の予約管理",
        sub: "LINE内で日程調整とリマインドを完結したい",
      },
      {
        id: "repeat",
        main: "既存顧客のリピート・VIP管理",
        sub: "購入履歴やタグ別に案内を出し分けたい",
      },
    ],
    q2: [
      { id: "now", main: "今月中に導入したい", sub: "すぐ使える構成・個別相談を優先" },
      { id: "quarter", main: "1〜3ヶ月以内に検討", sub: "事例とステップ配信サンプルを比較中" },
      { id: "research", main: "まずは情報収集", sub: "自社に合う運用パターンを知りたい" },
    ],
    q3: [
      { id: "consult", main: "個別オンライン相談を予約", sub: "45分の設計ヒアリング枠へ案内" },
      { id: "webinar", main: "オンライン説明会に参加", sub: "デモ画面を見ながら全体像を確認" },
      { id: "step", main: "ステップ配信で事例を受け取る", sub: "3日間の自動化事例シナリオへ移動" },
    ],
  }

  function getTodayString() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function createSeedData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      scenarios: [
        {
          id: "SCN-001",
          name: "初回友だち登録・見込み育成シナリオ",
          steps: 5,
          message:
            "友だち追加ありがとうございます！まずは1分で分かる導入チェックリストをお届けします。ご希望のテーマを下から選ぶと、業種別の活用事例をお送りします。",
        },
        {
          id: "SCN-002",
          name: "面談・来店予約前リマインドシナリオ",
          steps: 3,
          message:
            "ご予約ありがとうございます！当日は開始10分前に参加URLをお送りします。事前に確認したいテーマがあればこのままトークへご返信ください。",
        },
        {
          id: "SCN-003",
          name: "既存顧客・VIP定着フォローシナリオ",
          steps: 6,
          message:
            "いつもご利用ありがとうございます。導入済みのお客様限定で、最新の運用テンプレートと活用勉強会のご案内を優先配信しております。",
        },
        {
          id: "SCN-004",
          name: "キャンセル・休眠向け再アプローチシナリオ",
          steps: 3,
          message:
            "先日は日程のご調整ありがとうございました。来週以降の新規相談枠を追加しましたので、ご都合の良いタイミングがあればいつでもお選びください。",
        },
      ],
      tags: [
        { id: "TAG-001", name: "今月導入検討", color: "rose" },
        { id: "TAG-002", name: "予約自動化希望", color: "blue" },
        { id: "TAG-003", name: "ステップ配信希望", color: "green" },
        { id: "TAG-004", name: "既存・VIP顧客", color: "purple" },
        { id: "TAG-005", name: "説明会参加", color: "amber" },
        { id: "TAG-006", name: "要再フォロー", color: "amber" },
      ],
      slots: [
        {
          id: "SLT-001",
          title: "オンライン個別導入相談（45分）",
          datetime: "2026/12/16(水) 14:00〜14:45",
          capacity: 3,
        },
        {
          id: "SLT-002",
          title: "LINE自動化・実画面デモ説明会（60分）",
          datetime: "2026/12/18(金) 19:00〜20:00",
          capacity: 10,
        },
        {
          id: "SLT-003",
          title: "既存顧客向け・シナリオ改善レビュー（30分）",
          datetime: "2026/12/21(月) 11:00〜11:30",
          capacity: 5,
        },
      ],
      friends: [
        {
          id: "FRD-001",
          company: "株式会社ナゴヤ不動産パートナーズ",
          lineName: "山田＠ナゴヤ不動産",
          contact: "山田 浩司",
          scenarioId: "SCN-002",
          tagIds: ["TAG-001", "TAG-002"],
          slotId: "SLT-001",
          reservationStatus: "予約確定",
          memo: "内見予約の無断キャンセル防止リマインドをLINEで自動化したい。当日ヒアリング予定。",
          updatedAt: "2026-12-05",
        },
        {
          id: "FRD-002",
          company: "株式会社ツバキ美容商事",
          lineName: "小林さや＠ツバキ美容",
          contact: "小林 沙耶",
          scenarioId: "SCN-003",
          tagIds: ["TAG-003", "TAG-004"],
          slotId: "SLT-003",
          reservationStatus: "実施済み",
          memo: "サロンオーナー向け卸売LINEを運用中。VIPタグ別のキャンペーン出し分けをレビュー完了。",
          updatedAt: "2026-12-04",
        },
        {
          id: "FRD-003",
          company: "合同会社ハルカ整体院グループ",
          lineName: "渡辺＠ハルカ整体",
          contact: "渡辺 翔太",
          scenarioId: "SCN-002",
          tagIds: ["TAG-002", "TAG-005"],
          slotId: "SLT-002",
          reservationStatus: "予約確定",
          memo: "3店舗分の初回体験予約と来店後7日間フォローを1つの台帳で管理したいと要望あり。",
          updatedAt: "2026-12-05",
        },
        {
          id: "FRD-004",
          company: "株式会社ワカバ建設コンサル",
          lineName: "加藤＠ワカバ建設",
          contact: "加藤 隆",
          scenarioId: "SCN-001",
          tagIds: ["TAG-003"],
          slotId: "",
          reservationStatus: "未予約",
          memo: "採用応募者向けのステップ配信シナリオを検討中。現在3通目まで閲覧済み。",
          updatedAt: "2026-12-03",
        },
        {
          id: "FRD-005",
          company: "税理士法人あかつきパートナーズ",
          lineName: "吉田＠あかつき税理士",
          contact: "吉田 真理",
          scenarioId: "SCN-003",
          tagIds: ["TAG-004", "TAG-005"],
          slotId: "SLT-001",
          reservationStatus: "実施済み",
          memo: "顧問先からの月次資料提出リマインドに活用中。追加シナリオ設計の相談あり。",
          updatedAt: "2026-12-01",
        },
        {
          id: "FRD-006",
          company: "株式会社ソラノ学習塾",
          lineName: "松本＠ソラノ塾",
          contact: "松本 大輔",
          scenarioId: "SCN-004",
          tagIds: ["TAG-002", "TAG-006"],
          slotId: "SLT-002",
          reservationStatus: "キャンセル",
          memo: "冬期講習準備で説明会キャンセル。年明け1月枠で再案内を送付予定。",
          updatedAt: "2026-11-30",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      scenarios: [],
      tags: [],
      slots: [],
      friends: [],
    }
  }

  const state = {
    data: createSeedData(),
    activeTab: "sim",
    sim: {
      q1: "booking",
      q2: "now",
      q3: "consult",
    },
    filters: {
      keyword: "",
      scenarioId: "",
      tagId: "",
      resStatus: "",
    },
    friendFormOpen: false,
    editingFriendId: null,
    editingScenarioId: null,
    editingSlotId: null,
    fs: {
      supported: typeof window.showDirectoryPicker === "function",
      dirHandle: null,
      status: "local",
      folderName: "",
      lastSavedAt: "",
    },
    toastTimer: null,
  }

  const $ = (id) => document.getElementById(id)

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function sanitizePositiveInt(value, fallback = 1) {
    const n = Math.floor(Number(value))
    if (!Number.isFinite(n) || n < 1) return fallback
    return n
  }

  function generateNextId(prefix, list) {
    let maxNum = 0
    for (const row of list) {
      const m = String(row.id || "").match(/(\d+)$/)
      if (m) {
        const n = Number(m[1])
        if (n > maxNum) maxNum = n
      }
    }
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function normalizeData(raw) {
    if (!raw || typeof raw !== "object") return null

    const scenarios = (Array.isArray(raw.scenarios) ? raw.scenarios : [])
      .filter((s) => s && typeof s === "object" && String(s.name || "").trim())
      .map((s, i) => ({
        id: String(s.id || `SCN-${String(i + 1).padStart(3, "0")}`),
        name: String(s.name).trim(),
        steps: sanitizePositiveInt(s.steps, 1),
        message: String(s.message || "").trim(),
      }))

    const tags = (Array.isArray(raw.tags) ? raw.tags : [])
      .filter((t) => t && typeof t === "object" && String(t.name || "").trim())
      .map((t, i) => ({
        id: String(t.id || `TAG-${String(i + 1).padStart(3, "0")}`),
        name: String(t.name).trim(),
        color: TAG_COLORS.includes(t.color) ? t.color : "green",
      }))

    const slots = (Array.isArray(raw.slots) ? raw.slots : [])
      .filter((s) => s && typeof s === "object" && String(s.title || "").trim())
      .map((s, i) => ({
        id: String(s.id || `SLT-${String(i + 1).padStart(3, "0")}`),
        title: String(s.title).trim(),
        datetime: String(s.datetime || "").trim(),
        capacity: sanitizePositiveInt(s.capacity, 3),
      }))

    const friends = (Array.isArray(raw.friends) ? raw.friends : [])
      .filter((f) => f && typeof f === "object" && String(f.lineName || "").trim())
      .map((f, i) => ({
        id: String(f.id || `FRD-${String(i + 1).padStart(3, "0")}`),
        company: String(f.company || "個人・屋号未設定").trim(),
        lineName: String(f.lineName).trim(),
        contact: String(f.contact || "").trim(),
        scenarioId: String(f.scenarioId || ""),
        tagIds: Array.isArray(f.tagIds) ? f.tagIds.map(String) : [],
        slotId: String(f.slotId || ""),
        reservationStatus: RESERVATION_STATUSES.includes(f.reservationStatus)
          ? f.reservationStatus
          : "未予約",
        memo: String(f.memo || "").trim(),
        updatedAt: String(f.updatedAt || getTodayString()),
      }))

    return {
      version: 1,
      updatedAt: String(raw.updatedAt || new Date().toISOString()),
      scenarios,
      tags,
      slots,
      friends,
    }
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (state.toastTimer) clearTimeout(state.toastTimer)
    state.toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  // LocalStorage
  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      return normalizeData(JSON.parse(raw))
    } catch {
      return null
    }
  }

  function saveToLocalStorage() {
    try {
      state.data.updatedAt = new Date().toISOString()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data))
      return true
    } catch {
      return false
    }
  }

  // IndexedDB for File System Access API
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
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

  async function saveStoredDirHandle(handle) {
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
      // Ignore
    }
  }

  async function loadStoredDirHandle() {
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

  async function clearStoredDirHandle() {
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

  async function writeDataToFolder(handle) {
    const fileHandle = await handle.getFileHandle(FS_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state.data, null, 2))
    await writable.close()
    const now = new Date()
    state.fs.lastSavedAt = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes(),
    ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
  }

  async function readDataFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(FS_FILENAME, { create: false })
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeData(JSON.parse(text))
    } catch {
      return null
    }
  }

  async function persistData() {
    saveToLocalStorage()
    if (state.fs.status === "connected" && state.fs.dirHandle) {
      try {
        await writeDataToFolder(state.fs.dirHandle)
        renderStorageStatus()
      } catch {
        state.fs.status = "reconnect"
        renderStorageStatus()
        showToast("フォルダへの自動保存に失敗しました。再接続してください（localStorage保存済み）")
      }
    }
  }

  async function initFileSystemState() {
    if (!state.fs.supported) {
      state.fs.status = "unsupported"
      renderStorageStatus()
      return
    }
    const storedHandle = await loadStoredDirHandle()
    if (!storedHandle) {
      state.fs.status = "local"
      renderStorageStatus()
      return
    }
    state.fs.dirHandle = storedHandle
    state.fs.folderName = storedHandle.name || "選択済みフォルダ"
    try {
      const perm = await storedHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.status = "connected"
        const fileData = await readDataFromFolder(storedHandle)
        if (fileData) {
          state.data = fileData
          saveToLocalStorage()
          renderAll()
        }
      } else {
        state.fs.status = "reconnect"
      }
    } catch {
      state.fs.status = "reconnect"
    }
    renderStorageStatus()
  }

  async function connectFolder() {
    if (!state.fs.supported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（localStorageで自動保存されます）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      state.fs.dirHandle = handle
      state.fs.folderName = handle.name || "選択フォルダ"
      state.fs.status = "connected"
      await saveStoredDirHandle(handle)

      const existing = await readDataFromFolder(handle)
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダに既存の「${FS_FILENAME}」が見つかりました。\nフォルダ内のデータを読み込みますか？\n（「キャンセル」を選ぶと、現在の画面データで上書き保存します）`,
        )
        if (shouldLoad) {
          state.data = existing
          resetAllEditStates()
          saveToLocalStorage()
          renderAll()
          showToast(`フォルダ「${state.fs.folderName}」からデータを読み込みました`)
          renderStorageStatus()
          return
        }
      }

      await writeDataToFolder(handle)
      renderStorageStatus()
      showToast(`フォルダ「${state.fs.folderName}」へ自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携に失敗しました。ブラウザ権限をご確認ください。")
    }
  }

  async function reconnectFolder() {
    if (!state.fs.dirHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await state.fs.dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        state.fs.status = "connected"
        await writeDataToFolder(state.fs.dirHandle)
        renderStorageStatus()
        showToast(`フォルダ「${state.fs.folderName}」へ再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("再接続できませんでした。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm("ローカルフォルダとの自動保存連携を解除しますか？（データ自体は消えません）")
    ) {
      return
    }
    state.fs.dirHandle = null
    state.fs.folderName = ""
    state.fs.lastSavedAt = ""
    state.fs.status = state.fs.supported ? "local" : "unsupported"
    await clearStoredDirHandle()
    renderStorageStatus()
    showToast("フォルダ連携を解除しました（localStorage保存へ切替）")
  }

  function renderStorageStatus() {
    const bar = $("storage-bar")
    const statusText = $("storage-status-text")
    const barConnect = $("bar-connect-btn")
    const barReconnect = $("bar-reconnect-btn")
    const barDisconnect = $("bar-disconnect-btn")

    const dataStatus = $("data-fs-status")
    const fsConnect = $("fs-connect-btn")
    const fsSaveNow = $("fs-save-now-btn")
    const fsReconnect = $("fs-reconnect-btn")
    const fsDisconnect = $("fs-disconnect-btn")

    bar.classList.remove("is-connected", "is-reconnect")

    if (state.fs.status === "connected") {
      bar.classList.add("is-connected")
      const timeSuffix = state.fs.lastSavedAt ? `（最終保存 ${state.fs.lastSavedAt}）` : ""
      const msg = `保存先: フォルダ自動保存中「${state.fs.folderName}/${FS_FILENAME}」${timeSuffix}`
      statusText.textContent = msg
      dataStatus.textContent = msg

      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.remove("hidden")

      fsConnect.classList.remove("hidden")
      fsConnect.textContent = "保存フォルダを変更"
      fsConnect.disabled = false
      fsSaveNow.classList.remove("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.remove("hidden")
    } else if (state.fs.status === "reconnect") {
      bar.classList.add("is-reconnect")
      const msg = `保存先: フォルダ「${state.fs.folderName}」は再接続待ち（現在はlocalStorageへ一時保存）`
      statusText.textContent = msg
      dataStatus.textContent = msg

      barConnect.classList.add("hidden")
      barReconnect.classList.remove("hidden")
      barDisconnect.classList.remove("hidden")

      fsConnect.classList.remove("hidden")
      fsConnect.textContent = "別のフォルダを選択"
      fsConnect.disabled = false
      fsSaveNow.classList.add("hidden")
      fsReconnect.classList.remove("hidden")
      fsDisconnect.classList.remove("hidden")
    } else if (state.fs.status === "unsupported") {
      const msg = "保存先: ブラウザ内（localStorage自動保存・このブラウザはフォルダ連携非対応）"
      statusText.textContent = msg
      dataStatus.textContent = msg

      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")

      fsConnect.classList.remove("hidden")
      fsConnect.textContent = "保存フォルダを選択（非対応ブラウザ）"
      fsConnect.disabled = true
      fsSaveNow.classList.add("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.add("hidden")
    } else {
      const msg = "保存先: ブラウザ内（localStorage自動保存）"
      statusText.textContent = msg
      dataStatus.textContent = msg

      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")

      fsConnect.classList.remove("hidden")
      fsConnect.textContent = "保存フォルダを選択"
      fsConnect.disabled = false
      fsSaveNow.classList.add("hidden")
      fsReconnect.classList.add("hidden")
      fsDisconnect.classList.add("hidden")
    }
  }

  // Lookups
  function findScenario(id) {
    return state.data.scenarios.find((s) => s.id === id) || null
  }

  function findTag(id) {
    return state.data.tags.find((t) => t.id === id) || null
  }

  function findSlot(id) {
    return state.data.slots.find((s) => s.id === id) || null
  }

  function getResBadgeClass(status) {
    if (status === "予約確定") return "badge-res-booked"
    if (status === "実施済み") return "badge-res-done"
    if (status === "キャンセル") return "badge-res-cancel"
    return "badge-res-none"
  }

  function getResCardClass(status) {
    if (status === "予約確定") return "res-booked"
    if (status === "実施済み") return "res-done"
    if (status === "キャンセル") return "res-cancel"
    return ""
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Simulator calculation
  function computeSimulation() {
    const { q1, q2, q3 } = state.sim
    const autoTags = []
    if (q2 === "now") autoTags.push("TAG-001")
    if (q1 === "booking") autoTags.push("TAG-002")
    if (q1 === "lead") autoTags.push("TAG-003")
    if (q1 === "repeat") autoTags.push("TAG-004")
    if (q3 === "webinar") autoTags.push("TAG-005")

    let targetScenarioId = "SCN-001"
    let suggestedSlotId = ""
    let suggestedResStatus = "未予約"

    if (q3 === "consult") {
      targetScenarioId = "SCN-002"
      suggestedSlotId = state.data.slots[0] ? state.data.slots[0].id : ""
      suggestedResStatus = "予約確定"
    } else if (q3 === "webinar") {
      targetScenarioId = "SCN-002"
      suggestedSlotId = state.data.slots[1] ? state.data.slots[1].id : ""
      suggestedResStatus = "予約確定"
    } else if (q1 === "repeat") {
      targetScenarioId = "SCN-003"
      suggestedSlotId = state.data.slots[2] ? state.data.slots[2].id : ""
      suggestedResStatus = "未予約"
    }

    const scenario = findScenario(targetScenarioId) || state.data.scenarios[0] || null
    const slot = findSlot(suggestedSlotId)
    const validTagIds = autoTags.filter((id) => state.data.tags.some((t) => t.id === id))

    const q1Obj = SIM_QUESTIONS.q1.find((x) => x.id === q1)
    const q2Obj = SIM_QUESTIONS.q2.find((x) => x.id === q2)
    const q3Obj = SIM_QUESTIONS.q3.find((x) => x.id === q3)

    const previewLines = [
      "ご回答ありがとうございます！",
      `【ご希望】${q1Obj ? q1Obj.main : ""}（${q2Obj ? q2Obj.main : ""}）`,
      "",
      scenario
        ? `▶ 移動先シナリオ：「${scenario.name}」（全${scenario.steps}通）\n${scenario.message}`
        : "▶ シナリオ未登録のため標準メッセージを配信します。",
      slot ? `\n📅 おすすめ予約枠：${slot.title}（${slot.datetime}）` : "",
      "\nご不明点はこのままトーク画面からお気軽にご返信ください。",
    ].filter(Boolean)

    return {
      scenario,
      slot,
      tagIds: validTagIds,
      resStatus: suggestedResStatus,
      messageText: previewLines.join("\n"),
      summaryLabel: `${q1Obj ? q1Obj.main : ""} / ${q2Obj ? q2Obj.main : ""} / ${q3Obj ? q3Obj.main : ""}`,
    }
  }

  function renderSimulator() {
    ;["q1", "q2", "q3"].forEach((key) => {
      const container = $(`sim-${key}`)
      container.innerHTML = SIM_QUESTIONS[key]
        .map((opt) => {
          const sel = state.sim[key] === opt.id ? "selected" : ""
          return `
            <button type="button" class="sim-opt-btn ${sel}" data-sim-key="${key}" data-sim-val="${opt.id}">
              <span class="sim-opt-main">${escapeHtml(opt.main)}</span>
              <span class="sim-opt-sub">${escapeHtml(opt.sub)}</span>
            </button>
          `
        })
        .join("")
    })

    const res = computeSimulation()
    const tagBadges =
      res.tagIds.length > 0
        ? res.tagIds
            .map((id) => {
              const t = findTag(id)
              return t
                ? `<span class="tag-chip tag-${escapeHtml(t.color)}">#${escapeHtml(t.name)}</span>`
                : ""
            })
            .join("")
        : `<span class="muted">（一致タグなし）</span>`

    const slotOptions =
      `<option value="">（予約なし）</option>` +
      state.data.slots
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}" ${res.slot && res.slot.id === s.id ? "selected" : ""}>${escapeHtml(s.title)}（${escapeHtml(s.datetime)}）</option>`,
        )
        .join("")

    $("sim-result").innerHTML = `
      <div class="sim-result-head">
        <h3 class="sim-result-title">
          分岐結果：${escapeHtml(res.scenario ? res.scenario.name : "シナリオ未設定")}
        </h3>
        <button type="button" id="sim-copy-msg-btn" class="btn btn-secondary btn-sm">
          配信文面を1クリックコピー
        </button>
      </div>
      <div class="tag-list" style="margin-bottom: 8px">
        <span class="muted" style="font-weight:700">自動付与タグ：</span>
        ${tagBadges}
      </div>
      <div class="sim-msg-preview">${escapeHtml(res.messageText)}</div>

      <div class="sim-quick-register">
        <strong style="font-size:0.88rem">この分岐結果でテスト友だちを台帳＆予約ボードへ登録</strong>
        <div class="sim-quick-grid">
          <div class="field-group">
            <label for="sim-reg-company" class="field-label">会社名・店舗名</label>
            <input type="text" id="sim-reg-company" placeholder="例：株式会社テスト商事" />
          </div>
          <div class="field-group">
            <label for="sim-reg-line" class="field-label">LINE表示名</label>
            <input type="text" id="sim-reg-line" placeholder="例：佐藤＠テスト商事" />
          </div>
          <div class="field-group">
            <label for="sim-reg-slot" class="field-label">予約枠</label>
            <select id="sim-reg-slot">${slotOptions}</select>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" id="sim-register-btn" class="btn btn-primary btn-sm">
            この条件で友だち＆予約を登録する
          </button>
        </div>
      </div>
    `
  }

  // Header stats & KPIs
  function renderStats() {
    const friends = state.data.friends
    const booked = friends.filter((f) => f.reservationStatus === "予約確定").length
    const done = friends.filter((f) => f.reservationStatus === "実施済み").length

    $("header-stats").innerHTML = `
      <span class="stat-pill">友だち ${friends.length}名</span>
      <span class="stat-pill">予約確定 ${booked}件</span>
      <span class="stat-pill">シナリオ ${state.data.scenarios.length}本</span>
    `

    $("kpi-total").textContent = `${friends.length}名`
    $("kpi-booked").textContent = `${booked}件`
    $("kpi-done").textContent = `${done}件`
    $("kpi-scenarios").textContent = `${state.data.scenarios.length}本`
  }

  function populateSelects() {
    const scOpts = state.data.scenarios
      .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
      .join("")
    const slOpts = state.data.slots
      .map(
        (s) =>
          `<option value="${escapeHtml(s.id)}">${escapeHtml(s.title)}（${escapeHtml(s.datetime)}）</option>`,
      )
      .join("")
    const tgOpts = state.data.tags
      .map((t) => `<option value="${escapeHtml(t.id)}">#${escapeHtml(t.name)}</option>`)
      .join("")

    const curFilterSc = $("filter-scenario").value
    $("filter-scenario").innerHTML = `<option value="">すべてのシナリオ</option>${scOpts}`
    $("filter-scenario").value = curFilterSc

    const curFilterTag = $("filter-tag").value
    $("filter-tag").innerHTML = `<option value="">すべてのタグ</option>${tgOpts}`
    $("filter-tag").value = curFilterTag

    const curFrSc = $("fr-scenario").value
    $("fr-scenario").innerHTML = `<option value="">（シナリオ未設定）</option>${scOpts}`
    if (state.data.scenarios.some((s) => s.id === curFrSc)) $("fr-scenario").value = curFrSc

    const curFrSl = $("fr-slot").value
    $("fr-slot").innerHTML = `<option value="">（予約枠未選択）</option>${slOpts}`
    if (state.data.slots.some((s) => s.id === curFrSl)) $("fr-slot").value = curFrSl

    renderFriendFormTags()
  }

  function renderFriendFormTags(selectedIds = null) {
    const container = $("fr-tags-group")
    const checkedSet = new Set(
      selectedIds ||
        Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map(
          (el) => el.value,
        ),
    )
    if (state.data.tags.length === 0) {
      container.innerHTML = `<span class="muted">タグマスタが未登録です</span>`
      return
    }
    container.innerHTML = state.data.tags
      .map(
        (t) => `
        <label class="tag-check-label">
          <input type="checkbox" value="${escapeHtml(t.id)}" ${checkedSet.has(t.id) ? "checked" : ""} />
          <span class="tag-chip tag-${escapeHtml(t.color)}">#${escapeHtml(t.name)}</span>
        </label>
      `,
      )
      .join("")
  }

  function getFilteredFriends() {
    const kw = state.filters.keyword.trim().toLowerCase()
    return state.data.friends.filter((f) => {
      if (state.filters.scenarioId && f.scenarioId !== state.filters.scenarioId) return false
      if (state.filters.tagId && !f.tagIds.includes(state.filters.tagId)) return false
      if (state.filters.resStatus && f.reservationStatus !== state.filters.resStatus) return false
      if (kw) {
        const sc = findScenario(f.scenarioId)
        const sl = findSlot(f.slotId)
        const hay = [
          f.id,
          f.company,
          f.lineName,
          f.contact,
          f.memo,
          sc ? sc.name : "",
          sl ? `${sl.title} ${sl.datetime}` : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function renderFriendList() {
    const container = $("friend-list")
    const filtered = getFilteredFriends()
    $("list-count-text").textContent = `${filtered.length}件表示 / 全${state.data.friends.length}件`

    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する友だち・予約データがありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((f) => {
        const sc = findScenario(f.scenarioId)
        const sl = findSlot(f.slotId)
        const tagsHtml =
          f.tagIds.length > 0
            ? f.tagIds
                .map((id) => {
                  const t = findTag(id)
                  return t
                    ? `<span class="tag-chip tag-${escapeHtml(t.color)}">#${escapeHtml(t.name)}</span>`
                    : ""
                })
                .join("")
            : `<span class="muted">タグなし</span>`

        const scOpts =
          `<option value="">（未設定）</option>` +
          state.data.scenarios
            .map(
              (s) =>
                `<option value="${escapeHtml(s.id)}" ${f.scenarioId === s.id ? "selected" : ""}>${escapeHtml(s.name)}</option>`,
            )
            .join("")

        const resOpts = RESERVATION_STATUSES.map(
          (st) =>
            `<option value="${escapeHtml(st)}" ${f.reservationStatus === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="record-card ${getResCardClass(f.reservationStatus)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(f.id)} ・ 更新 ${escapeHtml(f.updatedAt)}</div>
                <h3 class="record-title">${escapeHtml(f.company)}（${escapeHtml(f.lineName)}）</h3>
                ${f.contact ? `<div class="record-subline">担当：${escapeHtml(f.contact)} 様</div>` : ""}
              </div>
              <div class="record-badges">
                <span class="badge badge-scenario">${escapeHtml(sc ? sc.name : "シナリオ未設定")}</span>
                <span class="badge ${getResBadgeClass(f.reservationStatus)}">予約: ${escapeHtml(f.reservationStatus)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">予約メニュー・日時枠</span>
                <span class="meta-value">${escapeHtml(sl ? `${sl.title}（${sl.datetime}）` : "予約枠未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">シナリオ規模</span>
                <span class="meta-value">${sc ? `全${sc.steps}ステップ` : "—"}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">付与タグ</span>
                <div class="tag-list" style="margin-top:3px">${tagsHtml}</div>
              </div>
            </div>

            ${f.memo ? `<div class="record-memo">${escapeHtml(f.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-controls">
                <label>
                  シナリオ移動:
                  <select class="quick-select" data-quick-scenario="${escapeHtml(f.id)}" aria-label="${escapeHtml(f.lineName)}のシナリオ">
                    ${scOpts}
                  </select>
                </label>
                <label>
                  予約:
                  <select class="quick-select" data-quick-res="${escapeHtml(f.id)}" aria-label="${escapeHtml(f.lineName)}の予約状況">
                    ${resOpts}
                  </select>
                </label>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" data-copy-line="${escapeHtml(f.id)}">
                  LINE文面コピー
                </button>
                <button type="button" class="btn btn-sm" data-edit-friend="${escapeHtml(f.id)}">
                  編集
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-friend="${escapeHtml(f.id)}">
                  削除
                </button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  function renderMasters() {
    // Scenarios
    const scList = $("scenario-list")
    if (state.data.scenarios.length === 0) {
      scList.innerHTML = `<div class="empty-state">シナリオが未登録です。</div>`
    } else {
      scList.innerHTML = state.data.scenarios
        .map((s) => {
          const count = state.data.friends.filter((f) => f.scenarioId === s.id).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-head">
                  <span class="master-name">${escapeHtml(s.name)}</span>
                  <span class="badge badge-scenario">全${s.steps}通 / 対象${count}名</span>
                </div>
                <div class="master-desc">${escapeHtml(s.message)}</div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit-sc="${escapeHtml(s.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-sc="${escapeHtml(s.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }

    // Tags
    const tgList = $("tag-master-list")
    if (state.data.tags.length === 0) {
      tgList.innerHTML = `<div class="muted">タグが未登録です。</div>`
    } else {
      tgList.innerHTML = state.data.tags
        .map((t) => {
          const cnt = state.data.friends.filter((f) => f.tagIds.includes(t.id)).length
          return `
            <span class="tag-master-item">
              <span class="tag-chip tag-${escapeHtml(t.color)}">#${escapeHtml(t.name)}（${cnt}）</span>
              <button type="button" class="tag-del-btn" data-delete-tag="${escapeHtml(t.id)}" aria-label="${escapeHtml(t.name)}を削除">×</button>
            </span>
          `
        })
        .join("")
    }

    // Slots
    const slList = $("slot-list")
    if (state.data.slots.length === 0) {
      slList.innerHTML = `<div class="empty-state">予約枠が未登録です。</div>`
    } else {
      slList.innerHTML = state.data.slots
        .map((s) => {
          const booked = state.data.friends.filter(
            (f) =>
              f.slotId === s.id &&
              (f.reservationStatus === "予約確定" || f.reservationStatus === "実施済み"),
          ).length
          return `
            <div class="master-item">
              <div class="master-info">
                <div class="master-head">
                  <span class="master-name">${escapeHtml(s.title)}</span>
                  <span class="badge badge-res-booked">予約 ${booked}/${s.capacity}枠</span>
                </div>
                <div class="master-desc">日時枠：${escapeHtml(s.datetime || "随時調整")}</div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit-slot="${escapeHtml(s.id)}">編集</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-slot="${escapeHtml(s.id)}">削除</button>
              </div>
            </div>
          `
        })
        .join("")
    }
  }

  function setFriendFormOpen(open) {
    state.friendFormOpen = open
    $("friend-form-wrap").classList.toggle("hidden", !open)
    $("toggle-friend-form-btn").textContent = open ? "フォームを閉じる" : "＋ 登録フォームを開く"
  }

  function resetFriendForm() {
    state.editingFriendId = null
    $("friend-form").reset()
    renderFriendFormTags([])
    $("friend-form-heading").textContent = "友だち・予約の新規登録／編集"
    $("fr-submit-btn").textContent = "この内容で登録する"
    $("friend-edit-banner").classList.add("hidden")
  }

  function resetScenarioForm() {
    state.editingScenarioId = null
    $("scenario-form").reset()
    $("sc-steps").value = "5"
    $("sc-submit-btn").textContent = "シナリオを追加"
    $("scenario-edit-banner").classList.add("hidden")
  }

  function resetSlotForm() {
    state.editingSlotId = null
    $("slot-form").reset()
    $("slot-capacity").value = "3"
    $("slot-submit-btn").textContent = "予約枠を追加"
    $("slot-edit-banner").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetFriendForm()
    resetScenarioForm()
    resetSlotForm()
  }

  async function copyLineMessage(friendId) {
    const f = state.data.friends.find((x) => x.id === friendId)
    if (!f) return
    const sc = findScenario(f.scenarioId)
    const sl = findSlot(f.slotId)
    const text = [
      `${f.company} ${f.contact || f.lineName} 様`,
      "",
      sc ? sc.message : "いつもLINE公式アカウントをご覧いただきありがとうございます。",
      sl ? `\n📅 ご予約枠：${sl.title}（${sl.datetime}）` : "",
      "\nご都合の変更やご質問があれば、このトークへそのままご返信ください。",
    ]
      .filter(Boolean)
      .join("\n")

    try {
      await navigator.clipboard.writeText(text)
      showToast(`${f.lineName}様宛のLINE配信文面をコピーしました`)
    } catch {
      window.prompt("以下のLINE文面をコピーしてください：", text)
    }
  }

  // Export / Import
  function csvCell(val) {
    const str = String(val ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportCsv() {
    const headers = [
      "友だちID",
      "会社名・店舗名",
      "LINE表示名",
      "担当者氏名",
      "現在シナリオ",
      "付与タグ",
      "予約メニュー・枠",
      "予約ステータス",
      "対応メモ",
      "最終更新日",
    ]
    const rows = state.data.friends.map((f) => {
      const sc = findScenario(f.scenarioId)
      const sl = findSlot(f.slotId)
      const tagNames = f.tagIds
        .map((id) => findTag(id))
        .filter(Boolean)
        .map((t) => t.name)
        .join(" / ")
      return [
        f.id,
        f.company,
        f.lineName,
        f.contact,
        sc ? sc.name : "",
        tagNames,
        sl ? `${sl.title}（${sl.datetime}）` : "",
        f.reservationStatus,
        f.memo,
        f.updatedAt,
      ]
        .map(csvCell)
        .join(",")
    })
    const bom = "\uFEFF"
    const csv = bom + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    triggerDownload(blob, `proline-daitai-friends-${getTodayString()}.csv`)
    showToast("友だち・予約台帳をCSVダウンロードしました（UTF-8 BOM付き）")
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    triggerDownload(blob, `proline-daitai-backup-${getTodayString()}.json`)
    showToast("全データをJSONファイルへ書き出しました")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = normalizeData(JSON.parse(text))
      if (!parsed) {
        showToast("JSONの形式が正しくありません")
        return
      }
      if (
        !window.confirm(
          `読み込んだJSONデータ（友だち${parsed.friends.length}件・シナリオ${parsed.scenarios.length}本・タグ${parsed.tags.length}件・予約枠${parsed.slots.length}件）で現在のデータを上書き復元しますか？`,
        )
      ) {
        return
      }
      state.data = parsed
      resetAllEditStates()
      await persistData()
      renderAll()
      showToast("JSONファイルからデータを復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    }
  }

  function renderAll() {
    renderStats()
    renderSimulator()
    populateSelects()
    renderFriendList()
    renderMasters()
  }

  // Event bindings
  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    // Simulator
    $("tab-sim").addEventListener("click", async (e) => {
      const optBtn = e.target.closest("[data-sim-key]")
      if (optBtn) {
        state.sim[optBtn.dataset.simKey] = optBtn.dataset.simVal
        renderSimulator()
        return
      }
      if (e.target.closest("#sim-copy-msg-btn")) {
        const res = computeSimulation()
        try {
          await navigator.clipboard.writeText(res.messageText)
          showToast("シミュレーション配信文面をコピーしました")
        } catch {
          window.prompt("以下の文面をコピーしてください：", res.messageText)
        }
        return
      }
      if (e.target.closest("#sim-register-btn")) {
        const company = ($("sim-reg-company").value || "").trim() || "株式会社サンプル商事"
        const lineName = ($("sim-reg-line").value || "").trim() || "テスト友だち"
        const slotId = $("sim-reg-slot").value
        const res = computeSimulation()
        const newFriend = {
          id: generateNextId("FRD", state.data.friends),
          company,
          lineName,
          contact: "",
          scenarioId: res.scenario ? res.scenario.id : "",
          tagIds: res.tagIds,
          slotId,
          reservationStatus: slotId ? "予約確定" : "未予約",
          memo: `シミュレーター登録（${res.summaryLabel}）`,
          updatedAt: getTodayString(),
        }
        state.data.friends.unshift(newFriend)
        await persistData()
        renderAll()
        switchTab("friends")
        showToast(`${company}（${lineName}）を台帳へ登録しました`)
      }
    })

    $("sim-reset-btn").addEventListener("click", () => {
      state.sim = { q1: "booking", q2: "now", q3: "consult" }
      renderSimulator()
      showToast("シミュレーターの選択を初期状態に戻しました")
    })

    // Friend form toggle & submit
    $("toggle-friend-form-btn").addEventListener("click", () => {
      setFriendFormOpen(!state.friendFormOpen)
    })
    $("friend-cancel-edit-btn").addEventListener("click", () => {
      resetFriendForm()
      setFriendFormOpen(false)
    })
    $("fr-reset-btn").addEventListener("click", resetFriendForm)

    $("friend-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const company = $("fr-company").value.trim()
      const lineName = $("fr-line-name").value.trim()
      if (!company || !lineName) {
        showToast("会社名・店舗名とLINE表示名は必須です")
        return
      }
      const tagIds = Array.from(
        $("fr-tags-group").querySelectorAll('input[type="checkbox"]:checked'),
      ).map((el) => el.value)

      const payload = {
        company,
        lineName,
        contact: $("fr-contact").value.trim(),
        scenarioId: $("fr-scenario").value,
        tagIds,
        slotId: $("fr-slot").value,
        reservationStatus: $("fr-res-status").value,
        memo: $("fr-memo").value.trim(),
        updatedAt: getTodayString(),
      }

      if (state.editingFriendId) {
        const idx = state.data.friends.findIndex((f) => f.id === state.editingFriendId)
        if (idx >= 0) state.data.friends[idx] = { id: state.editingFriendId, ...payload }
        showToast("友だち・予約情報を更新しました")
      } else {
        state.data.friends.unshift({ id: generateNextId("FRD", state.data.friends), ...payload })
        showToast("新しい友だちを台帳へ登録しました")
      }

      resetFriendForm()
      setFriendFormOpen(false)
      await persistData()
      renderAll()
    })

    // Filters
    $("filter-keyword").addEventListener("input", (e) => {
      state.filters.keyword = e.target.value
      renderFriendList()
    })
    $("filter-scenario").addEventListener("change", (e) => {
      state.filters.scenarioId = e.target.value
      renderFriendList()
    })
    $("filter-tag").addEventListener("change", (e) => {
      state.filters.tagId = e.target.value
      renderFriendList()
    })
    $("filter-res-status").addEventListener("change", (e) => {
      state.filters.resStatus = e.target.value
      renderFriendList()
    })
    $("filter-clear-btn").addEventListener("click", () => {
      state.filters = { keyword: "", scenarioId: "", tagId: "", resStatus: "" }
      $("filter-keyword").value = ""
      $("filter-scenario").value = ""
      $("filter-tag").value = ""
      $("filter-res-status").value = ""
      renderFriendList()
    })

    // Friend list actions
    $("friend-list").addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-copy-line]")
      if (copyBtn) {
        await copyLineMessage(copyBtn.dataset.copyLine)
        return
      }
      const editBtn = e.target.closest("[data-edit-friend]")
      if (editBtn) {
        const f = state.data.friends.find((x) => x.id === editBtn.dataset.editFriend)
        if (!f) return
        state.editingFriendId = f.id
        populateSelects()
        $("fr-company").value = f.company
        $("fr-line-name").value = f.lineName
        $("fr-contact").value = f.contact
        $("fr-scenario").value = f.scenarioId || ""
        $("fr-slot").value = f.slotId || ""
        $("fr-res-status").value = f.reservationStatus
        $("fr-memo").value = f.memo
        renderFriendFormTags(f.tagIds)
        $("friend-form-heading").textContent = `友だち・予約情報の編集（${f.id}）`
        $("fr-submit-btn").textContent = "変更を保存する"
        $("friend-edit-banner-text").textContent = `編集中: ${f.company}（${f.lineName}）`
        $("friend-edit-banner").classList.remove("hidden")
        setFriendFormOpen(true)
        window.scrollTo({ top: 0, behavior: "smooth" })
        return
      }
      const delBtn = e.target.closest("[data-delete-friend]")
      if (delBtn) {
        const id = delBtn.dataset.deleteFriend
        const f = state.data.friends.find((x) => x.id === id)
        if (!f) return
        if (!window.confirm(`「${f.company}（${f.lineName}）」を台帳から削除しますか？`)) return
        state.data.friends = state.data.friends.filter((x) => x.id !== id)
        if (state.editingFriendId === id) resetFriendForm()
        await persistData()
        renderAll()
        showToast("友だちデータを削除しました")
      }
    })

    $("friend-list").addEventListener("change", async (e) => {
      const scSel = e.target.closest("[data-quick-scenario]")
      if (scSel) {
        const f = state.data.friends.find((x) => x.id === scSel.dataset.quickScenario)
        if (!f) return
        f.scenarioId = scSel.value
        f.updatedAt = getTodayString()
        await persistData()
        renderAll()
        const sc = findScenario(f.scenarioId)
        showToast(`${f.lineName}のシナリオを「${sc ? sc.name : "未設定"}」へ移動しました`)
        return
      }
      const resSel = e.target.closest("[data-quick-res]")
      if (resSel) {
        const f = state.data.friends.find((x) => x.id === resSel.dataset.quickRes)
        if (!f) return
        f.reservationStatus = resSel.value
        f.updatedAt = getTodayString()
        await persistData()
        renderAll()
        showToast(`${f.lineName}の予約ステータスを「${f.reservationStatus}」へ更新しました`)
      }
    })

    // Scenario master
    $("scenario-cancel-btn").addEventListener("click", resetScenarioForm)
    $("scenario-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("sc-name").value.trim()
      const message = $("sc-message").value.trim()
      if (!name || !message) {
        showToast("シナリオ名と配信要点は必須です")
        return
      }
      const payload = {
        name,
        steps: sanitizePositiveInt($("sc-steps").value, 1),
        message,
      }
      if (state.editingScenarioId) {
        const idx = state.data.scenarios.findIndex((s) => s.id === state.editingScenarioId)
        if (idx >= 0) state.data.scenarios[idx] = { id: state.editingScenarioId, ...payload }
        showToast("シナリオを更新しました")
      } else {
        state.data.scenarios.push({ id: generateNextId("SCN", state.data.scenarios), ...payload })
        showToast("シナリオを追加しました")
      }
      resetScenarioForm()
      await persistData()
      renderAll()
    })

    $("scenario-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-sc]")
      if (editBtn) {
        const sc = findScenario(editBtn.dataset.editSc)
        if (!sc) return
        state.editingScenarioId = sc.id
        $("sc-name").value = sc.name
        $("sc-steps").value = String(sc.steps)
        $("sc-message").value = sc.message
        $("sc-submit-btn").textContent = "シナリオを更新"
        $("scenario-edit-banner-text").textContent = `編集中: ${sc.name}`
        $("scenario-edit-banner").classList.remove("hidden")
        return
      }
      const delBtn = e.target.closest("[data-delete-sc]")
      if (delBtn) {
        const id = delBtn.dataset.deleteSc
        const sc = findScenario(id)
        if (!sc) return
        if (!window.confirm(`シナリオ「${sc.name}」を削除しますか？`)) return
        state.data.scenarios = state.data.scenarios.filter((s) => s.id !== id)
        state.data.friends.forEach((f) => {
          if (f.scenarioId === id) f.scenarioId = ""
        })
        if (state.editingScenarioId === id) resetScenarioForm()
        await persistData()
        renderAll()
        showToast("シナリオを削除しました")
      }
    })

    // Tag master
    $("tag-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = $("tag-name").value.trim()
      if (!name) {
        showToast("タグ名を入力してください")
        return
      }
      state.data.tags.push({
        id: generateNextId("TAG", state.data.tags),
        name,
        color: $("tag-color").value,
      })
      $("tag-form").reset()
      await persistData()
      renderAll()
      showToast(`タグ「#${name}」を追加しました`)
    })

    $("tag-master-list").addEventListener("click", async (e) => {
      const delBtn = e.target.closest("[data-delete-tag]")
      if (!delBtn) return
      const id = delBtn.dataset.deleteTag
      const tag = findTag(id)
      if (!tag) return
      if (!window.confirm(`タグ「#${tag.name}」を削除しますか？`)) return
      state.data.tags = state.data.tags.filter((t) => t.id !== id)
      state.data.friends.forEach((f) => {
        f.tagIds = f.tagIds.filter((tid) => tid !== id)
      })
      await persistData()
      renderAll()
      showToast("タグを削除しました")
    })

    // Slot master
    $("slot-cancel-btn").addEventListener("click", resetSlotForm)
    $("slot-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const title = $("slot-title").value.trim()
      if (!title) {
        showToast("予約メニュー名は必須です")
        return
      }
      const payload = {
        title,
        datetime: $("slot-datetime").value.trim(),
        capacity: sanitizePositiveInt($("slot-capacity").value, 3),
      }
      if (state.editingSlotId) {
        const idx = state.data.slots.findIndex((s) => s.id === state.editingSlotId)
        if (idx >= 0) state.data.slots[idx] = { id: state.editingSlotId, ...payload }
        showToast("予約枠を更新しました")
      } else {
        state.data.slots.push({ id: generateNextId("SLT", state.data.slots), ...payload })
        showToast("予約枠を追加しました")
      }
      resetSlotForm()
      await persistData()
      renderAll()
    })

    $("slot-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-slot]")
      if (editBtn) {
        const sl = findSlot(editBtn.dataset.editSlot)
        if (!sl) return
        state.editingSlotId = sl.id
        $("slot-title").value = sl.title
        $("slot-datetime").value = sl.datetime
        $("slot-capacity").value = String(sl.capacity)
        $("slot-submit-btn").textContent = "予約枠を更新"
        $("slot-edit-banner-text").textContent = `編集中: ${sl.title}`
        $("slot-edit-banner").classList.remove("hidden")
        return
      }
      const delBtn = e.target.closest("[data-delete-slot]")
      if (delBtn) {
        const id = delBtn.dataset.deleteSlot
        const sl = findSlot(id)
        if (!sl) return
        if (!window.confirm(`予約枠「${sl.title}」を削除しますか？`)) return
        state.data.slots = state.data.slots.filter((s) => s.id !== id)
        state.data.friends.forEach((f) => {
          if (f.slotId === id) f.slotId = ""
        })
        if (state.editingSlotId === id) resetSlotForm()
        await persistData()
        renderAll()
        showToast("予約枠を削除しました")
      }
    })

    // Folder & Data controls
    $("bar-connect-btn").addEventListener("click", connectFolder)
    $("bar-reconnect-btn").addEventListener("click", reconnectFolder)
    $("bar-disconnect-btn").addEventListener("click", disconnectFolder)
    $("fs-connect-btn").addEventListener("click", connectFolder)
    $("fs-reconnect-btn").addEventListener("click", reconnectFolder)
    $("fs-disconnect-btn").addEventListener("click", disconnectFolder)
    $("fs-save-now-btn").addEventListener("click", async () => {
      if (state.fs.status !== "connected" || !state.fs.dirHandle) return
      try {
        await writeDataToFolder(state.fs.dirHandle)
        renderStorageStatus()
        showToast("ローカルフォルダへ今すぐ保存しました")
      } catch {
        state.fs.status = "reconnect"
        renderStorageStatus()
        showToast("保存に失敗しました。再接続をお試しください")
      }
    })

    $("export-csv-btn").addEventListener("click", exportCsv)
    $("export-json-btn").addEventListener("click", exportJson)
    $("import-json-btn").addEventListener("click", () => $("import-json-input").click())
    $("import-json-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      await importJsonFile(file)
      e.target.value = ""
    })

    $("reseed-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "現在のデータを上書きして、サンプルデータ（日本企業6件・シナリオ4本・タグ6種・予約枠3件）を再投入しますか？",
        )
      ) {
        return
      }
      state.data = createSeedData()
      resetAllEditStates()
      await persistData()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    $("reset-all-btn").addEventListener("click", async () => {
      if (
        !window.confirm(
          "本当にすべての友だち・シナリオ・タグ・予約枠データを削除して0件に初期化しますか？\n（この操作は取り消せません）",
        )
      ) {
        return
      }
      state.data = createEmptyData()
      resetAllEditStates()
      await persistData()
      renderAll()
      showToast("全データを初期化しました（0件）")
    })
  }

  async function init() {
    const saved = loadFromLocalStorage()
    if (saved) {
      state.data = saved
    } else {
      state.data = createSeedData()
      saveToLocalStorage()
    }
    bindEvents()
    renderAll()
    await initFileSystemState()
  }

  init()
})()
