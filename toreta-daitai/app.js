;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_toreta_daitai_v1"
  const FS_DB_NAME = "toreta-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "toreta-daitai-data.json"

  const TABLES = [
    { id: "C1", name: "カウンター C1", capacity: 2 },
    { id: "C2", name: "カウンター C2", capacity: 2 },
    { id: "T1", name: "テーブル T1", capacity: 4 },
    { id: "T2", name: "テーブル T2", capacity: 4 },
    { id: "T3", name: "テーブル T3", capacity: 4 },
    { id: "T4", name: "テーブル T4", capacity: 6 },
    { id: "K1", name: "半個室 K1", capacity: 6 },
    { id: "K2", name: "完全個室 K2", capacity: 8 },
  ]

  const COURSES = [
    { id: "seat_only", name: "席のみ予約（アラカルト）", pricePerPerson: 0 },
    { id: "lunch", name: "季節の彩りランチ御膳", pricePerPerson: 2800 },
    { id: "seasonal", name: "旬の味覚コース（全8品）", pricePerPerson: 5500 },
    { id: "banquet", name: "飲み放題付 宴会コース（2時間）", pricePerPerson: 6600 },
    { id: "wagyu", name: "特選飛騨牛 懐石コース（全10品）", pricePerPerson: 8800 },
  ]

  const ALLERGY_TAGS = [
    "甲殻類（えび・かに）",
    "そば",
    "卵",
    "乳製品",
    "小麦",
    "ナッツ類",
    "生魚・貝類NG",
    "アルコール不可",
  ]

  const STATUS_META = {
    reserved: { label: "予約確定", badgeClass: "badge-reserved" },
    seated: { label: "来店着席", badgeClass: "badge-seated" },
    paid: { label: "会計済", badgeClass: "badge-paid" },
    cancelled: { label: "キャンセル", badgeClass: "badge-cancelled" },
  }

  const TIME_SLOTS = [
    "11:30",
    "12:00",
    "12:30",
    "13:00",
    "17:00",
    "17:30",
    "18:00",
    "18:30",
    "19:00",
    "19:30",
    "20:00",
    "20:30",
    "21:00",
  ]

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function timeToMin(hhmm) {
    const [h, m] = String(hhmm || "18:00")
      .split(":")
      .map((n) => Number(n) || 0)
    return h * 60 + m
  }

  function minToTime(totalMin) {
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
  }

  function createSampleGuests() {
    const today = todayIso()
    return [
      {
        id: "tr-g1",
        name: "鈴木 健太郎",
        company: "株式会社東海製作所 営業部",
        phone: "090-1010-2020",
        visitCount: 14,
        totalPartyCount: 52,
        lastVisit: today,
        rank: "vip",
        allergies: ["甲殻類（えび・かに）"],
        preference: "完全個室K2を好む。日本酒は辛口（醸し人九平次など）。接待利用が多い。",
      },
      {
        id: "tr-g2",
        name: "山田 花子",
        company: "",
        phone: "080-3030-4040",
        visitCount: 6,
        totalPartyCount: 16,
        lastVisit: today,
        rank: "regular",
        allergies: ["ナッツ類"],
        preference: "窓側テーブル希望。記念日利用あり。デザートプレート相談が多い。",
      },
      {
        id: "tr-g3",
        name: "佐藤 誠一",
        company: "名駅会計事務所",
        phone: "090-5050-6060",
        visitCount: 21,
        totalPartyCount: 34,
        lastVisit: today,
        rank: "vip",
        allergies: [],
        preference: "カウンターC1常連。最初は必ず生ビール（薄張りグラス）、その後芋焼酎お湯割り。",
      },
      {
        id: "tr-g4",
        name: "高橋 美咲",
        company: "中部デザイン株式会社",
        phone: "070-7070-8080",
        visitCount: 4,
        totalPartyCount: 20,
        lastVisit: today,
        rank: "regular",
        allergies: ["生魚・貝類NG"],
        preference: "チーム懇親会で飲み放題コース利用が多い。請求書・領収書（会社名宛）必須。",
      },
      {
        id: "tr-g5",
        name: "中村 隆",
        company: "",
        phone: "090-8181-9292",
        visitCount: 2,
        totalPartyCount: 6,
        lastVisit: today,
        rank: "regular",
        allergies: ["アルコール不可"],
        preference: "車来店のためノンアルコールドリンク充実を喜ばれる。ご家族利用。",
      },
      {
        id: "tr-g6",
        name: "小林 彩香",
        company: "",
        phone: "080-9393-1414",
        visitCount: 1,
        totalPartyCount: 2,
        lastVisit: today,
        rank: "new",
        allergies: ["そば"],
        preference: "Web経由の初来店予約。ランチ御膳をご希望。",
      },
    ]
  }

  function createSampleReservations() {
    const today = todayIso()
    return [
      {
        id: "tr-r1",
        date: today,
        startTime: "12:00",
        duration: 90,
        endTime: "13:30",
        guestId: "tr-g6",
        guestName: "小林 彩香",
        partySize: 2,
        courseId: "lunch",
        courseName: "季節の彩りランチ御膳",
        pricePerPerson: 2800,
        estimatedTotal: 5600,
        tableId: "T1",
        status: "paid",
        allergies: ["そば"],
        note: "1名そばアレルギーあり。出汁・付け合わせ確認済。",
      },
      {
        id: "tr-r2",
        date: today,
        startTime: "17:30",
        duration: 120,
        endTime: "19:30",
        guestId: "tr-g3",
        guestName: "佐藤 誠一",
        partySize: 2,
        courseId: "seat_only",
        courseName: "席のみ予約（アラカルト）",
        pricePerPerson: 0,
        estimatedTotal: 0,
        tableId: "C1",
        status: "seated",
        allergies: [],
        note: "常連様。お通しは季節の小鉢3種盛りに変更。",
      },
      {
        id: "tr-r3",
        date: today,
        startTime: "18:00",
        duration: 150,
        endTime: "20:30",
        guestId: "tr-g1",
        guestName: "鈴木 健太郎",
        partySize: 6,
        courseId: "wagyu",
        courseName: "特選飛騨牛 懐石コース（全10品）",
        pricePerPerson: 8800,
        estimatedTotal: 52800,
        tableId: "K2",
        status: "seated",
        allergies: ["甲殻類（えび・かに）"],
        note: "重要取引先様との接待。主賓1名がえび・かにNG（焼き魚へ差し替え）。",
      },
      {
        id: "tr-r4",
        date: today,
        startTime: "18:30",
        duration: 120,
        endTime: "20:30",
        guestId: "tr-g2",
        guestName: "山田 花子",
        partySize: 3,
        courseId: "seasonal",
        courseName: "旬の味覚コース（全8品）",
        pricePerPerson: 5500,
        estimatedTotal: 16500,
        tableId: "T2",
        status: "reserved",
        allergies: ["ナッツ類"],
        note: "お誕生日祝い。デザート時にメッセージプレート用意。",
      },
      {
        id: "tr-r5",
        date: today,
        startTime: "19:00",
        duration: 120,
        endTime: "21:00",
        guestId: "tr-g4",
        guestName: "高橋 美咲",
        partySize: 5,
        courseId: "banquet",
        courseName: "飲み放題付 宴会コース（2時間）",
        pricePerPerson: 6600,
        estimatedTotal: 33000,
        tableId: "K1",
        status: "reserved",
        allergies: ["生魚・貝類NG"],
        note: "1名様お造りをローストビーフへ変更。領収書「中部デザイン株式会社」宛。",
      },
      {
        id: "tr-r6",
        date: today,
        startTime: "19:30",
        duration: 120,
        endTime: "21:30",
        guestId: "tr-g5",
        guestName: "中村 隆",
        partySize: 4,
        courseId: "seasonal",
        courseName: "旬の味覚コース（全8品）",
        pricePerPerson: 5500,
        estimatedTotal: 22000,
        tableId: "T3",
        status: "reserved",
        allergies: ["アルコール不可"],
        note: "お子様用取り皿2セット用意。料理の酒蒸し・みりん風味も控えめで希望。",
      },
    ]
  }

  function createDefaultState() {
    const today = todayIso()
    return {
      activeTab: "seating",
      selectedDate: today,
      seatingFilter: { shift: "all", status: "all" },
      guestFilter: { query: "", rank: "all" },
      guests: createSampleGuests(),
      reservations: createSampleReservations(),
      draft: {
        guestMode: "existing",
        guestId: "tr-g1",
        newName: "",
        newCompany: "",
        newPhone: "",
        date: today,
        startTime: "19:00",
        duration: 120,
        partySize: 4,
        courseId: "seasonal",
        tableId: "T4",
        allergies: [],
        note: "",
      },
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
        guests: Array.isArray(parsed.guests) ? parsed.guests : base.guests,
        reservations: Array.isArray(parsed.reservations) ? parsed.reservations : base.reservations,
        seatingFilter: { ...base.seatingFilter, ...(parsed.seatingFilter || {}) },
        guestFilter: { ...base.guestFilter, ...(parsed.guestFilter || {}) },
        draft: { ...base.draft, ...(parsed.draft || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB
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
          if (parsed && Array.isArray(parsed.reservations)) {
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

  function formatYen(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
  }

  function tableLabel(tableId) {
    const t = TABLES.find((item) => item.id === tableId)
    return t ? `${t.name}（〜${t.capacity}名）` : tableId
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

  function findTableConflict(date, tableId, startTime, duration, excludeId) {
    const startA = timeToMin(startTime)
    const endA = startA + duration
    return state.reservations.find((r) => {
      if (r.id === excludeId || r.status === "cancelled") return false
      if (r.date !== date || r.tableId !== tableId) return false
      const startB = timeToMin(r.startTime)
      const endB = timeToMin(r.endTime)
      return startA < endB && startB < endA
    })
  }

  // Tab 1: Seating Map & Reservation Timeline
  function renderSeatingTab() {
    const panel = document.getElementById("tab-seating")
    const dayRes = state.reservations
      .filter((r) => r.date === state.selectedDate)
      .sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime))

    const activeDay = dayRes.filter((r) => r.status !== "cancelled")
    const totalGuests = activeDay.reduce((sum, r) => sum + (Number(r.partySize) || 0), 0)
    const usedTables = new Set(activeDay.map((r) => r.tableId)).size
    const allergyCount = activeDay.filter(
      (r) => Array.isArray(r.allergies) && r.allergies.length > 0,
    ).length

    const filtered = dayRes.filter((r) => {
      if (state.seatingFilter.shift === "lunch" && timeToMin(r.startTime) >= 16 * 60) return false
      if (state.seatingFilter.shift === "dinner" && timeToMin(r.startTime) < 16 * 60) return false
      if (state.seatingFilter.status !== "all" && r.status !== state.seatingFilter.status) {
        return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">本日の有効予約</div>
          <div class="kpi-value primary">${activeDay.length}組</div>
          <div class="kpi-sub">${escapeHtml(state.selectedDate)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">来店予定人数</div>
          <div class="kpi-value">${totalGuests}名</div>
          <div class="kpi-sub">ランチ・ディナー合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">配席稼働テーブル</div>
          <div class="kpi-value accent">${usedTables} / ${TABLES.length}席</div>
          <div class="kpi-sub">稼働率 ${Math.round((usedTables / TABLES.length) * 100)}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">アレルギー要注意</div>
          <div class="kpi-value ${allergyCount > 0 ? "danger" : ""}">${allergyCount}組</div>
          <div class="kpi-sub">厨房・ホール共有必須</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">配席テーブル状況（全${TABLES.length}席）</h2>
            <p class="card-subtitle">席ごとの予約時間帯と人数を一覧で確認できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-go-new-res">＋ 新規予約を登録</button>
        </div>

        <div class="filter-bar">
          <input type="date" id="seat-date" class="form-input" style="max-width:190px;" value="${escapeHtml(state.selectedDate)}" />
          <select id="seat-shift" class="form-select">
            <option value="all" ${state.seatingFilter.shift === "all" ? "selected" : ""}>全時間帯</option>
            <option value="lunch" ${state.seatingFilter.shift === "lunch" ? "selected" : ""}>ランチ（〜15:59）</option>
            <option value="dinner" ${state.seatingFilter.shift === "dinner" ? "selected" : ""}>ディナー（16:00〜）</option>
          </select>
          <select id="seat-status" class="form-select">
            <option value="all">全ステータス</option>
            ${Object.entries(STATUS_META)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${state.seatingFilter.status === k ? "selected" : ""}>${v.label}</option>`,
              )
              .join("")}
          </select>
          <button type="button" class="btn btn-sm" id="btn-seat-today">本日へ戻す</button>
        </div>

        <div class="seating-grid">
          ${TABLES.map((t) => {
            const hits = activeDay.filter((r) => r.tableId === t.id)
            return `
              <div class="seat-card ${hits.length > 0 ? "is-busy" : ""}">
                <div class="seat-head">
                  <span>${escapeHtml(t.name)}</span>
                  <span class="seat-cap">定員${t.capacity}名</span>
                </div>
                ${
                  hits.length === 0
                    ? `<div class="seat-empty">空き席</div>`
                    : hits
                        .map(
                          (r) => `
                          <div class="seat-booking">
                            <strong>${escapeHtml(r.startTime)}〜${escapeHtml(r.endTime)}</strong><br />
                            ${escapeHtml(r.guestName)}様（${r.partySize}名）
                          </div>
                        `,
                        )
                        .join("")
                }
              </div>
            `
          }).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">予約タイムライン一覧（${filtered.length}件）</h2>
            <p class="card-subtitle">来店着席・会計済のワンクリック更新とアレルギー注意喚起を確認できます。</p>
          </div>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する予約はありません</h3>
                <p>日付や絞り込み条件を変えるか、新規予約を登録してください。</p>
                <button type="button" class="btn btn-primary btn-sm" id="btn-go-new-res-empty">＋ 新規予約を登録</button>
              </div>`
            : `<div class="item-list">
                ${filtered
                  .map((r) => {
                    const meta = STATUS_META[r.status] || {
                      label: r.status,
                      badgeClass: "badge-cancelled",
                    }
                    const nextMap = {
                      reserved: { next: "seated", label: "来店着席にする" },
                      seated: { next: "paid", label: "会計済にする" },
                    }
                    const nextAct = nextMap[r.status]
                    const hasAllergy = Array.isArray(r.allergies) && r.allergies.length > 0
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="seat-pill">${escapeHtml(r.startTime)}-${escapeHtml(r.endTime)} / ${escapeHtml(r.tableId)}</span>
                            <h3 class="item-title">${escapeHtml(r.guestName)} 様（${r.partySize}名）</h3>
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                            ${hasAllergy ? `<span class="badge badge-allergy">⚠️ アレルギー注意</span>` : ""}
                          </div>
                          <div class="btn-row">
                            ${
                              nextAct
                                ? `<button type="button" class="btn btn-primary btn-sm" data-next-res="${escapeHtml(r.id)}" data-next-status="${nextAct.next}">${nextAct.label}</button>`
                                : ""
                            }
                            ${
                              r.status !== "cancelled" && r.status !== "paid"
                                ? `<button type="button" class="btn btn-sm" data-cancel-res="${escapeHtml(r.id)}">キャンセル</button>`
                                : ""
                            }
                            <button type="button" class="btn btn-danger btn-sm" data-del-res="${escapeHtml(r.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>席：<strong>${escapeHtml(tableLabel(r.tableId))}</strong></span>
                          <span>コース：<strong>${escapeHtml(r.courseName)}</strong></span>
                          <span>コース想定計：<strong>${r.estimatedTotal > 0 ? formatYen(r.estimatedTotal) : "アラカルト"}</strong></span>
                        </div>
                        ${
                          hasAllergy
                            ? `<div class="allergy-banner">⚠️ アレルギー・NG食材：${escapeHtml(r.allergies.join(" / "))}</div>`
                            : ""
                        }
                        ${r.note ? `<p class="memo-box">申し送りメモ：${escapeHtml(r.note)}</p>` : ""}
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-go-new-res").addEventListener("click", () => switchTab("new-res"))
    const emptyBtn = document.getElementById("btn-go-new-res-empty")
    if (emptyBtn) emptyBtn.addEventListener("click", () => switchTab("new-res"))

    document.getElementById("seat-date").addEventListener("change", (e) => {
      state.selectedDate = e.target.value || todayIso()
      renderSeatingTab()
    })
    document.getElementById("seat-shift").addEventListener("change", (e) => {
      state.seatingFilter.shift = e.target.value
      renderSeatingTab()
    })
    document.getElementById("seat-status").addEventListener("change", (e) => {
      state.seatingFilter.status = e.target.value
      renderSeatingTab()
    })
    document.getElementById("btn-seat-today").addEventListener("click", () => {
      state.selectedDate = todayIso()
      renderSeatingTab()
    })

    panel.querySelectorAll("[data-next-res]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-next-res")
        const nextStatus = btn.getAttribute("data-next-status")
        const res = state.reservations.find((item) => item.id === id)
        if (!res) return
        res.status = nextStatus
        persistState()
        renderSeatingTab()
        showToast(`${res.guestName} 様を「${STATUS_META[nextStatus].label}」へ更新しました`)
      })
    })

    panel.querySelectorAll("[data-cancel-res]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-cancel-res")
        const res = state.reservations.find((item) => item.id === id)
        if (!res) return
        if (!window.confirm(`${res.guestName} 様の予約をキャンセル扱いにしますか？`)) return
        res.status = "cancelled"
        persistState()
        renderSeatingTab()
        showToast("予約をキャンセル済にしました")
      })
    })

    panel.querySelectorAll("[data-del-res]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-res")
        const res = state.reservations.find((item) => item.id === id)
        if (!res) return
        if (!window.confirm(`${res.guestName} 様の予約を削除しますか？`)) return
        state.reservations = state.reservations.filter((item) => item.id !== id)
        persistState()
        renderSeatingTab()
        showToast("予約を削除しました")
      })
    })
  }

  // Tab 2: New Reservation
  function renderNewResTab() {
    const panel = document.getElementById("tab-new-res")
    const d = state.draft
    const course = COURSES.find((c) => c.id === d.courseId) || COURSES[0]
    const table = TABLES.find((t) => t.id === d.tableId) || TABLES[0]
    const partySize = Math.max(1, Math.floor(Number(d.partySize) || 1))
    const duration = Math.max(60, Math.floor(Number(d.duration) || 120))
    const endTime = minToTime(timeToMin(d.startTime) + duration)
    const estimatedTotal = course.pricePerPerson * partySize
    const conflict = findTableConflict(d.date, d.tableId, d.startTime, duration, null)
    const overCapacity = partySize > table.capacity

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">新規予約登録（配席・コース・アレルギー）</h2>
              <p class="card-subtitle">席の重複や定員オーバーを自動チェックしながら予約を登録します。</p>
            </div>
          </div>

          <form id="new-res-form">
            <div class="form-group">
              <label class="form-label">お客様の指定</label>
              <div class="btn-row">
                <label class="btn btn-sm ${d.guestMode === "existing" ? "btn-primary" : ""}" style="cursor:pointer;">
                  <input type="radio" name="guest-mode" value="existing" ${d.guestMode === "existing" ? "checked" : ""} class="hidden" />
                  常連台帳から選ぶ
                </label>
                <label class="btn btn-sm ${d.guestMode === "new" ? "btn-primary" : ""}" style="cursor:pointer;">
                  <input type="radio" name="guest-mode" value="new" ${d.guestMode === "new" ? "checked" : ""} class="hidden" />
                  新規お客様を登録
                </label>
              </div>
            </div>

            ${
              d.guestMode === "existing"
                ? `<div class="form-group">
                    <label class="form-label" for="nr-guest">常連顧客を選択 *</label>
                    <select id="nr-guest" class="form-select">
                      ${
                        state.guests.length === 0
                          ? `<option value="">（顧客未登録：新規登録に切り替えてください）</option>`
                          : state.guests
                              .map(
                                (g) =>
                                  `<option value="${escapeHtml(g.id)}" ${d.guestId === g.id ? "selected" : ""}>${escapeHtml(g.name)} 様（来店${g.visitCount}回${g.company ? ` / ${escapeHtml(g.company)}` : ""}）</option>`,
                              )
                              .join("")
                      }
                    </select>
                  </div>`
                : `<div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="nr-new-name">お客様氏名 *</label>
                      <input type="text" id="nr-new-name" class="form-input" value="${escapeHtml(d.newName)}" placeholder="例：伊藤 誠" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="nr-new-company">会社名・団体名（任意）</label>
                      <input type="text" id="nr-new-company" class="form-input" value="${escapeHtml(d.newCompany)}" placeholder="例：名古屋商事株式会社" />
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="nr-new-phone">電話番号</label>
                    <input type="tel" id="nr-new-phone" class="form-input" value="${escapeHtml(d.newPhone)}" placeholder="例：090-0000-5678" />
                  </div>`
            }

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="nr-date">予約日 *</label>
                <input type="date" id="nr-date" class="form-input" value="${escapeHtml(d.date)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="nr-start">開始時間 *</label>
                <select id="nr-start" class="form-select">
                  ${TIME_SLOTS.map(
                    (t) =>
                      `<option value="${t}" ${d.startTime === t ? "selected" : ""}>${t}</option>`,
                  ).join("")}
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="nr-party">人数（名） *</label>
                <input type="number" id="nr-party" class="form-input" min="1" max="20" value="${partySize}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="nr-duration">滞在時間</label>
                <select id="nr-duration" class="form-select">
                  <option value="90" ${duration === 90 ? "selected" : ""}>90分</option>
                  <option value="120" ${duration === 120 ? "selected" : ""}>120分（標準）</option>
                  <option value="150" ${duration === 150 ? "selected" : ""}>150分（ゆったり・接待）</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="nr-course">コース選択</label>
                <select id="nr-course" class="form-select">
                  ${COURSES.map(
                    (c) =>
                      `<option value="${c.id}" ${d.courseId === c.id ? "selected" : ""}>${escapeHtml(c.name)}${c.pricePerPerson > 0 ? `（${formatYen(c.pricePerPerson)}/名）` : ""}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="nr-table">割当テーブル</label>
                <select id="nr-table" class="form-select">
                  ${TABLES.map(
                    (t) =>
                      `<option value="${t.id}" ${d.tableId === t.id ? "selected" : ""}>${escapeHtml(t.name)}（定員${t.capacity}名）</option>`,
                  ).join("")}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">アレルギー・NG食材（厨房共有タグ）</label>
              <div class="pill-grid">
                ${ALLERGY_TAGS.map((tag) => {
                  const checked = (d.allergies || []).includes(tag)
                  return `
                    <label class="pill-check ${checked ? "checked" : ""}">
                      <input type="checkbox" class="nr-allergy-chk" value="${escapeHtml(tag)}" ${checked ? "checked" : ""} />
                      <span>${escapeHtml(tag)}</span>
                    </label>
                  `
                }).join("")}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="nr-note">接待・記念日・アレルギー詳細メモ</label>
              <textarea id="nr-note" class="form-textarea" placeholder="例：誕生日プレート希望、領収書宛名、アレルギー差し替え希望など">${escapeHtml(d.note)}</textarea>
            </div>

            <button type="submit" class="btn btn-primary">この内容で配席・予約を登録する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">配席チェック＆売上見込み</h2>
              <p class="card-subtitle">選択中のテーブル空き状況とコース金額</p>
            </div>
          </div>

          <div class="calc-box">
            <div class="calc-row">
              <span>予約日時</span>
              <strong>${escapeHtml(d.date)} ${escapeHtml(d.startTime)} 〜 ${endTime}</strong>
            </div>
            <div class="calc-row">
              <span>割当テーブル</span>
              <strong>${escapeHtml(table.name)}（定員${table.capacity}名）</strong>
            </div>
            <div class="calc-row">
              <span>人数</span>
              <strong>${partySize}名</strong>
            </div>
            <div class="calc-row">
              <span>コース</span>
              <strong>${escapeHtml(course.name)}</strong>
            </div>
            <div class="calc-total">
              <span>コース見込み合計</span>
              <span>${estimatedTotal > 0 ? formatYen(estimatedTotal) : "席のみ（当日会計）"}</span>
            </div>
          </div>

          ${
            conflict
              ? `<div class="warn-box">
                  ⚠️ 配席重複アラート：${escapeHtml(table.name)} は ${escapeHtml(conflict.startTime)}〜${escapeHtml(conflict.endTime)} に ${escapeHtml(conflict.guestName)} 様（${conflict.partySize}名）の予約が入っています。
                </div>`
              : `<p class="form-hint" style="margin-top:12px;">✅ 選択したテーブル・時間帯は空いています。</p>`
          }
          ${
            overCapacity
              ? `<div class="warn-box">
                  ⚠️ 定員オーバー：${escapeHtml(table.name)} の定員は ${table.capacity}名ですが、${partySize}名で指定されています。
                </div>`
              : ""
          }
        </div>
      </div>
    `

    panel.querySelectorAll('input[name="guest-mode"]').forEach((r) => {
      r.addEventListener("change", (e) => {
        state.draft.guestMode = e.target.value
        renderNewResTab()
      })
    })
    const nrGuest = document.getElementById("nr-guest")
    if (nrGuest) {
      nrGuest.addEventListener("change", (e) => {
        state.draft.guestId = e.target.value
        const g = state.guests.find((item) => item.id === e.target.value)
        if (g && Array.isArray(g.allergies)) {
          state.draft.allergies = [...g.allergies]
          renderNewResTab()
        }
      })
    }
    const newNameEl = document.getElementById("nr-new-name")
    if (newNameEl)
      newNameEl.addEventListener("input", (e) => (state.draft.newName = e.target.value))
    const newCompEl = document.getElementById("nr-new-company")
    if (newCompEl)
      newCompEl.addEventListener("input", (e) => (state.draft.newCompany = e.target.value))
    const newPhoneEl = document.getElementById("nr-new-phone")
    if (newPhoneEl)
      newPhoneEl.addEventListener("input", (e) => (state.draft.newPhone = e.target.value))

    document.getElementById("nr-date").addEventListener("change", (e) => {
      state.draft.date = e.target.value || todayIso()
      renderNewResTab()
    })
    document.getElementById("nr-start").addEventListener("change", (e) => {
      state.draft.startTime = e.target.value
      renderNewResTab()
    })
    document.getElementById("nr-party").addEventListener("change", (e) => {
      state.draft.partySize = Math.max(1, Math.floor(Number(e.target.value) || 1))
      renderNewResTab()
    })
    document.getElementById("nr-duration").addEventListener("change", (e) => {
      state.draft.duration = Number(e.target.value) || 120
      renderNewResTab()
    })
    document.getElementById("nr-course").addEventListener("change", (e) => {
      state.draft.courseId = e.target.value
      renderNewResTab()
    })
    document.getElementById("nr-table").addEventListener("change", (e) => {
      state.draft.tableId = e.target.value
      renderNewResTab()
    })
    panel.querySelectorAll(".nr-allergy-chk").forEach((chk) => {
      chk.addEventListener("change", () => {
        state.draft.allergies = Array.from(panel.querySelectorAll(".nr-allergy-chk:checked")).map(
          (c) => c.value,
        )
        renderNewResTab()
      })
    })
    document.getElementById("nr-note").addEventListener("input", (e) => {
      state.draft.note = e.target.value
    })

    document.getElementById("new-res-form").addEventListener("submit", (e) => {
      e.preventDefault()
      let guestId = state.draft.guestId
      let guestName = ""

      if (state.draft.guestMode === "new" || state.guests.length === 0) {
        const name = (state.draft.newName || "").trim()
        if (!name) {
          showToast("お客様氏名を入力してください")
          return
        }
        const newGuest = {
          id: `tr-g-${Date.now()}`,
          name,
          company: (state.draft.newCompany || "").trim(),
          phone: (state.draft.newPhone || "").trim() || "未登録",
          visitCount: 1,
          totalPartyCount: partySize,
          lastVisit: state.draft.date,
          rank: "new",
          allergies: [...(state.draft.allergies || [])],
          preference: state.draft.note.trim() || "初回登録",
        }
        state.guests.unshift(newGuest)
        guestId = newGuest.id
        guestName = newGuest.name
      } else {
        const guest = state.guests.find((g) => g.id === guestId)
        if (!guest) {
          showToast("お客様を選択してください")
          return
        }
        guest.visitCount = (Number(guest.visitCount) || 0) + 1
        guest.totalPartyCount = (Number(guest.totalPartyCount) || 0) + partySize
        guest.lastVisit = state.draft.date
        if (guest.visitCount >= 10) guest.rank = "vip"
        else if (guest.visitCount >= 2 && guest.rank === "new") guest.rank = "regular"
        guestName = guest.name
      }

      const reservation = {
        id: `tr-r-${Date.now()}`,
        date: state.draft.date,
        startTime: state.draft.startTime,
        duration,
        endTime,
        guestId,
        guestName,
        partySize,
        courseId: course.id,
        courseName: course.name,
        pricePerPerson: course.pricePerPerson,
        estimatedTotal,
        tableId: table.id,
        status: "reserved",
        allergies: [...(state.draft.allergies || [])],
        note: state.draft.note.trim(),
      }

      state.reservations.push(reservation)
      state.selectedDate = reservation.date
      state.draft.newName = ""
      state.draft.newCompany = ""
      state.draft.newPhone = ""
      state.draft.note = ""
      persistState()
      showToast(`${guestName} 様（${table.id} / ${reservation.startTime}〜）の予約を登録しました`)
      switchTab("seating")
    })
  }

  // Tab 3: Regular Guests Ledger
  function renderGuestsTab() {
    const panel = document.getElementById("tab-guests")
    const guests = state.guests
    const vipCount = guests.filter((g) => g.rank === "vip").length
    const repeaters = guests.filter((g) => (Number(g.visitCount) || 0) >= 2).length
    const repeatRate = guests.length > 0 ? Math.round((repeaters / guests.length) * 100) : 0
    const totalVisits = guests.reduce((sum, g) => sum + (Number(g.visitCount) || 0), 0)

    const q = (state.guestFilter.query || "").trim().toLowerCase()
    const filtered = guests
      .filter((g) => {
        if (state.guestFilter.rank !== "all" && g.rank !== state.guestFilter.rank) return false
        if (!q) return true
        return (
          g.name.toLowerCase().includes(q) ||
          (g.company || "").toLowerCase().includes(q) ||
          (g.phone || "").toLowerCase().includes(q) ||
          (g.preference || "").toLowerCase().includes(q)
        )
      })
      .sort((a, b) => (Number(b.visitCount) || 0) - (Number(a.visitCount) || 0))

    const rankBadge = (rank) => {
      if (rank === "vip") return `<span class="badge badge-vip">★ VIP常連</span>`
      if (rank === "regular") return `<span class="badge badge-regular">常連</span>`
      return `<span class="badge badge-cancelled">新規</span>`
    }

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録顧客数</div>
          <div class="kpi-value primary">${guests.length}名</div>
          <div class="kpi-sub">常連台帳登録済</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">リピーター率</div>
          <div class="kpi-value accent">${repeatRate}%</div>
          <div class="kpi-sub">来店2回以上 ${repeaters}名</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">VIP常連顧客</div>
          <div class="kpi-value">${vipCount}名</div>
          <div class="kpi-sub">接待・高頻度リピーター</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計来店回数</div>
          <div class="kpi-value">${totalVisits}回</div>
          <div class="kpi-sub">台帳全体の合算</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">常連顧客台帳・来店回数ランキング</h2>
            <p class="card-subtitle">来店回数順に表示。好みの席・お酒・アレルギー情報をスタッフ全員で共有できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-guest">＋ 顧客を登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="guest-search" class="form-input" placeholder="氏名・会社名・電話番号・好みメモで検索..." value="${escapeHtml(state.guestFilter.query)}" />
          <select id="guest-rank" class="form-select">
            <option value="all" ${state.guestFilter.rank === "all" ? "selected" : ""}>全ランク</option>
            <option value="vip" ${state.guestFilter.rank === "vip" ? "selected" : ""}>VIP常連</option>
            <option value="regular" ${state.guestFilter.rank === "regular" ? "selected" : ""}>常連</option>
            <option value="new" ${state.guestFilter.rank === "new" ? "selected" : ""}>新規</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <h3>該当する顧客がありません</h3>
                <p>検索条件を変更するか、新規顧客を登録してください。</p>
              </div>`
            : `<div class="item-list">
                ${filtered
                  .map((g) => {
                    const hasAllergy = Array.isArray(g.allergies) && g.allergies.length > 0
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h3 class="item-title">${escapeHtml(g.name)} 様</h3>
                            ${rankBadge(g.rank)}
                            <span class="badge badge-paid">来店 ${g.visitCount}回</span>
                            ${g.company ? `<span style="font-size:0.8rem;color:var(--text-muted);">${escapeHtml(g.company)}</span>` : ""}
                          </div>
                          <div class="btn-row">
                            <button type="button" class="btn btn-sm" data-edit-guest="${escapeHtml(g.id)}">編集</button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-guest="${escapeHtml(g.id)}">削除</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>電話：<strong>${escapeHtml(g.phone)}</strong></span>
                          <span>累計来店人数：<strong>${g.totalPartyCount || 0}名</strong></span>
                          <span>最終来店日：<strong>${escapeHtml(g.lastVisit || "-")}</strong></span>
                        </div>
                        ${
                          hasAllergy
                            ? `<div class="allergy-banner">⚠️ 登録アレルギー：${escapeHtml(g.allergies.join(" / "))}</div>`
                            : ""
                        }
                        <p class="memo-box"><strong>好み・接客メモ：</strong>${escapeHtml(g.preference || "記録なし")}</p>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-guest").addEventListener("click", () => openGuestModal(null))
    document.getElementById("guest-search").addEventListener("input", (e) => {
      state.guestFilter.query = e.target.value
      renderGuestsTab()
    })
    document.getElementById("guest-rank").addEventListener("change", (e) => {
      state.guestFilter.rank = e.target.value
      renderGuestsTab()
    })

    panel.querySelectorAll("[data-edit-guest]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = state.guests.find((item) => item.id === btn.getAttribute("data-edit-guest"))
        if (g) openGuestModal(g)
      })
    })
    panel.querySelectorAll("[data-del-guest]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-guest")
        const g = state.guests.find((item) => item.id === id)
        if (!g) return
        if (!window.confirm(`${g.name} 様を顧客台帳から削除しますか？`)) return
        state.guests = state.guests.filter((item) => item.id !== id)
        persistState()
        renderGuestsTab()
        showToast("顧客情報を削除しました")
      })
    })
  }

  function openGuestModal(guest) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    const isEdit = Boolean(guest)
    const g = guest || {
      name: "",
      company: "",
      phone: "",
      visitCount: 1,
      totalPartyCount: 2,
      lastVisit: todayIso(),
      rank: "new",
      allergies: [],
      preference: "",
    }

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? "顧客情報を編集" : "新規顧客を登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="guest-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mg-name">氏名 *</label>
              <input type="text" id="mg-name" class="form-input" required value="${escapeHtml(g.name)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mg-company">会社名・団体名</label>
              <input type="text" id="mg-company" class="form-input" value="${escapeHtml(g.company || "")}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mg-phone">電話番号</label>
              <input type="tel" id="mg-phone" class="form-input" value="${escapeHtml(g.phone || "")}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mg-rank">顧客ランク</label>
              <select id="mg-rank" class="form-select">
                <option value="vip" ${g.rank === "vip" ? "selected" : ""}>VIP常連</option>
                <option value="regular" ${g.rank === "regular" ? "selected" : ""}>常連</option>
                <option value="new" ${g.rank === "new" ? "selected" : ""}>新規</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mg-visits">来店回数</label>
              <input type="number" id="mg-visits" class="form-input" min="0" value="${Number(g.visitCount) || 0}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mg-party">累計来店人数</label>
              <input type="number" id="mg-party" class="form-input" min="0" value="${Number(g.totalPartyCount) || 0}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">登録アレルギー・NG食材</label>
            <div class="pill-grid">
              ${ALLERGY_TAGS.map((tag) => {
                const checked = (g.allergies || []).includes(tag)
                return `
                  <label class="pill-check ${checked ? "checked" : ""}">
                    <input type="checkbox" class="mg-allergy-chk" value="${escapeHtml(tag)}" ${checked ? "checked" : ""} />
                    <span>${escapeHtml(tag)}</span>
                  </label>
                `
              }).join("")}
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mg-pref">好みの席・お酒・接客メモ</label>
            <textarea id="mg-pref" class="form-textarea">${escapeHtml(g.preference || "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "更新する" : "登録する"}</button>
          </div>
        </form>
      </div>
    `

    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("guest-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("mg-name").value.trim()
      if (!name) return
      const allergies = Array.from(root.querySelectorAll(".mg-allergy-chk:checked")).map(
        (c) => c.value,
      )
      const payload = {
        id: isEdit ? guest.id : `tr-g-${Date.now()}`,
        name,
        company: document.getElementById("mg-company").value.trim(),
        phone: document.getElementById("mg-phone").value.trim() || "未登録",
        rank: document.getElementById("mg-rank").value,
        visitCount: Math.max(
          0,
          Math.floor(Number(document.getElementById("mg-visits").value) || 0),
        ),
        totalPartyCount: Math.max(
          0,
          Math.floor(Number(document.getElementById("mg-party").value) || 0),
        ),
        lastVisit: isEdit ? guest.lastVisit : todayIso(),
        allergies,
        preference: document.getElementById("mg-pref").value.trim(),
      }
      if (isEdit) {
        state.guests = state.guests.map((item) => (item.id === guest.id ? payload : item))
        showToast("顧客情報を更新しました")
      } else {
        state.guests.unshift(payload)
        showToast("新規顧客を登録しました")
      }
      persistState()
      closeModal()
      renderGuestsTab()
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
            Excelで文字化けしにくいUTF-8（BOM付き）形式で、予約・配席台帳または常連顧客台帳を書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-res-csv">予約・配席CSV出力</button>
            <button type="button" class="btn btn-sm" id="btn-export-guests-csv">常連顧客CSV出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            予約・配席データと常連顧客台帳をまとめてJSON形式で保存・復元できます。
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
            飲食店向けのサンプル予約6組・常連顧客6名を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-res-csv").addEventListener("click", () => {
      const headers = [
        "予約ID",
        "予約日",
        "開始",
        "終了",
        "席ID",
        "お客様名",
        "人数",
        "コース",
        "見込み金額",
        "ステータス",
        "アレルギー",
        "メモ",
      ]
      const rows = state.reservations.map((r) => [
        r.id,
        r.date,
        r.startTime,
        r.endTime,
        r.tableId,
        r.guestName,
        r.partySize,
        r.courseName,
        r.estimatedTotal,
        (STATUS_META[r.status] && STATUS_META[r.status].label) || r.status,
        (r.allergies || []).join(" / "),
        r.note,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`toreta-reservations-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("予約・配席CSVをダウンロードしました")
    })

    document.getElementById("btn-export-guests-csv").addEventListener("click", () => {
      const headers = [
        "顧客ID",
        "氏名",
        "会社名",
        "電話番号",
        "ランク",
        "来店回数",
        "累計人数",
        "最終来店日",
        "アレルギー",
        "好み・接客メモ",
      ]
      const rows = state.guests.map((g) => [
        g.id,
        g.name,
        g.company,
        g.phone,
        g.rank,
        g.visitCount,
        g.totalPartyCount,
        g.lastVisit,
        (g.allergies || []).join(" / "),
        g.preference,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`toreta-guests-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("常連顧客CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(
        `toreta-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.reservations)) {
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
      if (!window.confirm("現在の予約・常連顧客データをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録されている予約・顧客データをすべて0件に初期化しますか？")) return
      state.reservations = []
      state.guests = []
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
    if (tabName === "seating") renderSeatingTab()
    if (tabName === "new-res") renderNewResTab()
    if (tabName === "guests") renderGuestsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderSeatingTab()
    renderNewResTab()
    renderGuestsTab()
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
