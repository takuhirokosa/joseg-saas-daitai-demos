;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_tabelognote_daitai_v1"
  const FS_DB_NAME = "tabelognote-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "tabelognote-daitai-data.json"

  const SEAT_TYPES = [
    { key: "counter", label: "カウンター席", capacity: 8, maxUnits: 4 },
    { key: "table", label: "テーブル席", capacity: 16, maxUnits: 4 },
    { key: "semi_private", label: "半個室", capacity: 12, maxUnits: 2 },
    { key: "private", label: "完全個室", capacity: 10, maxUnits: 2 },
  ]

  const TIME_SLOTS = [
    "11:30",
    "12:00",
    "12:30",
    "17:30",
    "18:00",
    "18:30",
    "19:00",
    "19:30",
    "20:00",
    "20:30",
  ]

  const COURSES = [
    { name: "席のみ予約", unitPrice: 4500 },
    { name: "季節の和食おまかせコース（6,800円）", unitPrice: 6800 },
    { name: "炭火焼き特選会食コース（8,500円）", unitPrice: 8500 },
    { name: "飲み放題付き歓送迎会プラン（7,000円）", unitPrice: 7000 },
    { name: "ランチ御膳コース（3,200円）", unitPrice: 3200 },
  ]

  const STATUS_META = {
    reserved: { label: "予約確定", badgeClass: "badge-reserved" },
    seated: { label: "来店中", badgeClass: "badge-seated" },
    completed: { label: "会計済", badgeClass: "badge-completed" },
    cancelled: { label: "キャンセル", badgeClass: "badge-cancelled" },
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function createSampleReservations() {
    const today = todayIso()
    return [
      {
        id: "tn-1",
        date: today,
        time: "12:00",
        customerName: "株式会社東海フーズ 佐藤 健一 様",
        phone: "052-555-0141",
        guests: 4,
        seatType: "semi_private",
        course: "ランチ御膳コース（3,200円）",
        unitPrice: 3200,
        status: "completed",
        visitCount: 6,
        isVip: true,
        source: "電話予約",
        staff: "ホール・高橋",
        notes: "領収書は会社名義で発行。奥の静かな半個室を希望。えびアレルギー1名あり。",
      },
      {
        id: "tn-2",
        date: today,
        time: "18:00",
        customerName: "名駅デザイン事務所 鈴木 麻衣 様",
        phone: "090-1234-5671",
        guests: 2,
        seatType: "counter",
        course: "季節の和食おまかせコース（6,800円）",
        unitPrice: 6800,
        status: "seated",
        visitCount: 4,
        isVip: false,
        source: "自社Webフォーム",
        staff: "店長・中村",
        notes: "辛口日本酒のペアリング希望。カウンター中央席へご案内済。",
      },
      {
        id: "tn-3",
        date: today,
        time: "18:30",
        customerName: "中部精密工業株式会社 田中 誠 様",
        phone: "052-555-0198",
        guests: 6,
        seatType: "private",
        course: "炭火焼き特選会食コース（8,500円）",
        unitPrice: 8500,
        status: "seated",
        visitCount: 9,
        isVip: true,
        source: "電話予約",
        staff: "店長・中村",
        notes: "役員接待利用。生魚が苦手な方が1名いるため焼き物へ差し替え対応。",
      },
      {
        id: "tn-4",
        date: today,
        time: "19:00",
        customerName: "山田 浩司 様（常連グループ）",
        phone: "080-9876-5432",
        guests: 4,
        seatType: "table",
        course: "飲み放題付き歓送迎会プラン（7,000円）",
        unitPrice: 7000,
        status: "reserved",
        visitCount: 5,
        isVip: false,
        source: "LINE公式予約",
        staff: "ホール・伊藤",
        notes: "19:00ちょうどに乾杯予定。ラストオーダー30分前にお声がけ希望。",
      },
      {
        id: "tn-5",
        date: today,
        time: "19:30",
        customerName: "株式会社栄リテール 渡辺 由美 様",
        phone: "090-3344-7788",
        guests: 3,
        seatType: "table",
        course: "席のみ予約",
        unitPrice: 4500,
        status: "reserved",
        visitCount: 2,
        isVip: false,
        source: "Googleビジネスプロフィール",
        staff: "ホール・高橋",
        notes: "誕生日プレート（メッセージ：Happy Birthday 美咲さん）をデザート時に提供。",
      },
      {
        id: "tn-6",
        date: today,
        time: "20:00",
        customerName: "加藤 隆太 様",
        phone: "070-2211-8899",
        guests: 2,
        seatType: "counter",
        course: "席のみ予約",
        unitPrice: 4500,
        status: "reserved",
        visitCount: 1,
        isVip: false,
        source: "自社Webフォーム",
        staff: "ホール・伊藤",
        notes: "初来店。到着が10分ほど遅れる可能性ありと事前連絡あり。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "ledger",
      selectedDate: todayIso(),
      ledgerFilter: {
        seatType: "all",
        status: "all",
      },
      customerFilter: {
        query: "",
        status: "all",
      },
      reservations: createSampleReservations(),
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
        ledgerFilter: { ...base.ledgerFilter, ...(parsed.ledgerFilter || {}) },
        customerFilter: { ...base.customerFilter, ...(parsed.customerFilter || {}) },
        reservations: Array.isArray(parsed.reservations) ? parsed.reservations : base.reservations,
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
    return `${Math.round(amount).toLocaleString("ja-JP")}円`
  }

  function seatLabel(key) {
    const found = SEAT_TYPES.find((s) => s.key === key)
    return found ? found.label : key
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

  function computeDayStats(dateStr) {
    const dayItems = state.reservations.filter((r) => r.date === dateStr)
    const activeItems = dayItems.filter((r) => r.status !== "cancelled")
    const totalGroups = activeItems.length
    const totalGuests = activeItems.reduce((sum, r) => sum + (Number(r.guests) || 0), 0)
    const seatedGuests = activeItems
      .filter((r) => r.status === "seated")
      .reduce((sum, r) => sum + (Number(r.guests) || 0), 0)
    const estSales = activeItems.reduce(
      (sum, r) => sum + (Number(r.guests) || 0) * (Number(r.unitPrice) || 4500),
      0,
    )
    const seatUsage = SEAT_TYPES.map((st) => {
      const used = activeItems
        .filter((r) => r.seatType === st.key && r.status !== "completed")
        .reduce((sum, r) => sum + (Number(r.guests) || 0), 0)
      const groups = activeItems.filter(
        (r) => r.seatType === st.key && r.status !== "completed",
      ).length
      const remaining = Math.max(0, st.capacity - used)
      const pct = Math.min(100, Math.round((used / st.capacity) * 100))
      return { ...st, used, groups, remaining, pct }
    })
    return { dayItems, activeItems, totalGroups, totalGuests, seatedGuests, estSales, seatUsage }
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openEditModal(resId) {
    const target = state.reservations.find((r) => r.id === resId)
    if (!target) return
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">予約・顧客メモの編集</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="edit-res-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-date">来店日</label>
              <input type="date" id="m-date" class="form-input" value="${escapeHtml(target.date)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-time">来店時刻</label>
              <select id="m-time" class="form-select">
                ${TIME_SLOTS.map((t) => `<option value="${t}" ${target.time === t ? "selected" : ""}>${t}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-name">お客様名・会社名</label>
              <input type="text" id="m-name" class="form-input" value="${escapeHtml(target.customerName)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-phone">電話番号</label>
              <input type="text" id="m-phone" class="form-input" value="${escapeHtml(target.phone)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-guests">人数（名）</label>
              <input type="number" id="m-guests" class="form-input" min="1" max="30" value="${Number(target.guests) || 2}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-seat">席タイプ</label>
              <select id="m-seat" class="form-select">
                ${SEAT_TYPES.map((s) => `<option value="${s.key}" ${target.seatType === s.key ? "selected" : ""}>${escapeHtml(s.label)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-course">コース・プラン</label>
              <select id="m-course" class="form-select">
                ${COURSES.map((c) => `<option value="${escapeHtml(c.name)}" ${target.course === c.name ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-status">来店ステータス</label>
              <select id="m-status" class="form-select">
                ${Object.entries(STATUS_META)
                  .map(
                    ([k, v]) =>
                      `<option value="${k}" ${target.status === k ? "selected" : ""}>${v.label}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-staff">担当スタッフ</label>
              <input type="text" id="m-staff" class="form-input" value="${escapeHtml(target.staff || "")}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-vip">VIP・常連フラグ</label>
              <select id="m-vip" class="form-select">
                <option value="false" ${!target.isVip ? "selected" : ""}>通常</option>
                <option value="true" ${target.isVip ? "selected" : ""}>VIP・重点顧客</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-notes">アレルギー・席希望・顧客メモ</label>
            <textarea id="m-notes" class="form-textarea">${escapeHtml(target.notes || "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">変更を保存</button>
          </div>
        </form>
      </div>
    `

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.addEventListener("click", (e) => {
      if (e.target === root) closeModal()
    })

    document.getElementById("edit-res-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const courseName = document.getElementById("m-course").value
      const courseObj = COURSES.find((c) => c.name === courseName)
      const updated = {
        ...target,
        date: document.getElementById("m-date").value,
        time: document.getElementById("m-time").value,
        customerName: document.getElementById("m-name").value.trim(),
        phone: document.getElementById("m-phone").value.trim(),
        guests: Math.max(1, Number(document.getElementById("m-guests").value) || 1),
        seatType: document.getElementById("m-seat").value,
        course: courseName,
        unitPrice: courseObj ? courseObj.unitPrice : target.unitPrice || 4500,
        status: document.getElementById("m-status").value,
        staff: document.getElementById("m-staff").value.trim(),
        isVip: document.getElementById("m-vip").value === "true",
        notes: document.getElementById("m-notes").value.trim(),
      }
      state.reservations = state.reservations.map((r) => (r.id === resId ? updated : r))
      persistState()
      closeModal()
      renderAll()
      showToast("予約・顧客メモを更新しました")
    })
  }

  // Tab 1: Today's Vacancy & Reservation Ledger
  function renderLedgerTab() {
    const panel = document.getElementById("tab-ledger")
    const stats = computeDayStats(state.selectedDate)
    const flt = state.ledgerFilter

    const filtered = stats.dayItems
      .filter((r) => {
        if (flt.seatType !== "all" && r.seatType !== flt.seatType) return false
        if (flt.status !== "all" && r.status !== flt.status) return false
        return true
      })
      .sort((a, b) => a.time.localeCompare(b.time))

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">対象日の有効予約</div>
          <div class="kpi-value primary">${stats.totalGroups}組 / ${stats.totalGuests}名</div>
          <div class="kpi-sub">キャンセル除く</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">現在の来店中</div>
          <div class="kpi-value success">${stats.seatedGuests}名</div>
          <div class="kpi-sub">着席・提供中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">見込売上（コース換算）</div>
          <div class="kpi-value accent">${formatYen(stats.estSales)}</div>
          <div class="kpi-sub">席のみは単価4,500円試算</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">総残席数（営業中）</div>
          <div class="kpi-value">${stats.seatUsage.reduce((s, x) => s + x.remaining, 0)}席</div>
          <div class="kpi-sub">全46席中の空き目安</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">席タイプ別の空席状況（${escapeHtml(state.selectedDate)}）</h2>
            <p class="card-subtitle">会計済・キャンセルを除いた現在の稼働席数です。</p>
          </div>
          <div class="btn-row">
            <input type="date" id="ledger-date" class="form-input" style="width:auto;" value="${escapeHtml(state.selectedDate)}" />
            <button type="button" class="btn btn-primary btn-sm" id="btn-go-booking">＋ 新規予約を登録</button>
          </div>
        </div>
        <div class="seat-grid">
          ${stats.seatUsage
            .map(
              (s) => `
            <div class="seat-card ${s.remaining === 0 ? "full" : ""}">
              <div class="seat-name">${escapeHtml(s.label)}</div>
              <div class="seat-count">${s.remaining > 0 ? `残 ${s.remaining}席` : "満席"}</div>
              <div class="seat-bar"><div class="seat-bar-fill" style="width:${s.pct}%"></div></div>
              <div class="seat-meta">稼働 ${s.used}/${s.capacity}名（${s.groups}組）</div>
            </div>
          `,
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">予約タイムライン台帳（${filtered.length}件）</h2>
            <p class="card-subtitle">ボタン1つで「予約確定 → 来店中 → 会計済」へステータスを更新できます。</p>
          </div>
        </div>

        <div class="filter-bar">
          <select id="ledger-seat-filter" class="form-select">
            <option value="all" ${flt.seatType === "all" ? "selected" : ""}>すべての席タイプ</option>
            ${SEAT_TYPES.map((s) => `<option value="${s.key}" ${flt.seatType === s.key ? "selected" : ""}>${escapeHtml(s.label)}</option>`).join("")}
          </select>
          <select id="ledger-status-filter" class="form-select">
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
            ? `
          <div class="empty-state">
            <h3>該当する予約がありません</h3>
            <p>日付や絞り込み条件を変更するか、新規予約を登録してください。</p>
            <button type="button" class="btn btn-primary btn-sm" id="btn-empty-booking">新規予約フォームを開く</button>
          </div>
        `
            : `
          <div class="res-list">
            ${filtered
              .map((r) => {
                const st = STATUS_META[r.status] || STATUS_META.reserved
                return `
                  <article class="res-item">
                    <div class="res-top">
                      <div class="res-title-wrap">
                        <span class="res-time-chip">${escapeHtml(r.time)}</span>
                        <h3 class="res-name">${escapeHtml(r.customerName)}</h3>
                        <span class="badge ${st.badgeClass}">${st.label}</span>
                        ${r.isVip ? `<span class="badge badge-vip">VIP</span>` : ""}
                      </div>
                      <div class="res-actions">
                        ${r.status === "reserved" ? `<button type="button" class="btn btn-accent btn-sm" data-status-id="${r.id}" data-next="seated">来店案内に変更</button>` : ""}
                        ${r.status === "seated" ? `<button type="button" class="btn btn-primary btn-sm" data-status-id="${r.id}" data-next="completed">会計済にする</button>` : ""}
                        <button type="button" class="btn btn-sm" data-edit-id="${r.id}">編集</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-id="${r.id}">削除</button>
                      </div>
                    </div>
                    <div class="res-meta">
                      <span>人数：<strong>${r.guests}名</strong></span>
                      <span>席：<strong>${escapeHtml(seatLabel(r.seatType))}</strong></span>
                      <span>コース：<strong>${escapeHtml(r.course)}</strong></span>
                      <span>経由：<strong>${escapeHtml(r.source || "電話予約")}</strong></span>
                      <span>担当：<strong>${escapeHtml(r.staff || "未設定")}</strong></span>
                    </div>
                    ${r.notes ? `<p class="res-notes">メモ：${escapeHtml(r.notes)}</p>` : ""}
                  </article>
                `
              })
              .join("")}
          </div>
        `
        }
      </div>
    `

    document.getElementById("ledger-date").addEventListener("change", (e) => {
      state.selectedDate = e.target.value || todayIso()
      persistState()
      renderLedgerTab()
    })
    document.getElementById("btn-go-booking").addEventListener("click", () => switchTab("booking"))
    const emptyBtn = document.getElementById("btn-empty-booking")
    if (emptyBtn) emptyBtn.addEventListener("click", () => switchTab("booking"))

    document.getElementById("ledger-seat-filter").addEventListener("change", (e) => {
      state.ledgerFilter.seatType = e.target.value
      persistState()
      renderLedgerTab()
    })
    document.getElementById("ledger-status-filter").addEventListener("change", (e) => {
      state.ledgerFilter.status = e.target.value
      persistState()
      renderLedgerTab()
    })

    panel.querySelectorAll("[data-status-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-status-id")
        const next = btn.getAttribute("data-next")
        state.reservations = state.reservations.map((r) =>
          r.id === id ? { ...r, status: next } : r,
        )
        persistState()
        renderLedgerTab()
        showToast(`ステータスを「${STATUS_META[next].label}」へ更新しました`)
      })
    })

    panel.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => openEditModal(btn.getAttribute("data-edit-id")))
    })

    panel.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-id")
        if (!window.confirm("この予約データを削除しますか？")) return
        state.reservations = state.reservations.filter((r) => r.id !== id)
        persistState()
        renderAll()
        showToast("予約データを削除しました")
      })
    })
  }

  // Tab 2: Reservation Entry Form
  function renderBookingTab() {
    const panel = document.getElementById("tab-booking")
    const stats = computeDayStats(state.selectedDate)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">新規予約の受付登録</h2>
              <p class="card-subtitle">電話・LINE・Web経由の予約を統一フォーマットで台帳へ即時登録します。</p>
            </div>
          </div>

          <form id="booking-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="b-date">来店日</label>
                <input type="date" id="b-date" class="form-input" value="${escapeHtml(state.selectedDate)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="b-time">時間帯</label>
                <select id="b-time" class="form-select">
                  ${TIME_SLOTS.map((t) => `<option value="${t}" ${t === "19:00" ? "selected" : ""}>${t}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="b-guests">人数（名）</label>
                <input type="number" id="b-guests" class="form-input" min="1" max="30" value="4" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="b-seat">席タイプ</label>
                <select id="b-seat" class="form-select">
                  ${SEAT_TYPES.map((s) => `<option value="${s.key}">${escapeHtml(s.label)}（定員${s.capacity}名）</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="b-course">コース・プラン</label>
              <select id="b-course" class="form-select">
                ${COURSES.map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join("")}
              </select>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="b-name">お客様名・会社名</label>
                <input type="text" id="b-name" class="form-input" placeholder="例：株式会社名古屋商事 伊藤 様" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="b-phone">電話番号</label>
                <input type="tel" id="b-phone" class="form-input" placeholder="例：090-1234-5678" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="b-source">予約経路</label>
                <select id="b-source" class="form-select">
                  <option value="電話予約">電話予約</option>
                  <option value="自社Webフォーム">自社Webフォーム</option>
                  <option value="LINE公式予約">LINE公式予約</option>
                  <option value="Googleビジネスプロフィール">Googleビジネスプロフィール</option>
                  <option value="店頭直接予約">店頭直接予約</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="b-staff">受付担当</label>
                <input type="text" id="b-staff" class="form-input" value="店長・中村" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="b-notes">アレルギー・お祝い・席の要望メモ</label>
              <textarea id="b-notes" class="form-textarea" placeholder="例：甲殻類アレルギー1名、領収書は会社名義、静かな席希望"></textarea>
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">この内容で予約を登録する</button>
              <button type="reset" class="btn">入力をクリア</button>
            </div>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title">選択日（${escapeHtml(state.selectedDate)}）の席稼働目安</h2>
          <p class="card-subtitle">登録前のオーバーブッキング防止チェックにご活用ください。</p>
          <div class="info-box" style="margin-top:12px;">
            <strong>送客手数料ゼロ運用のヒント：</strong>
            食べログ経由の新規客も2回目以降はLINE公式や自社予約フォームへ誘導することで、1人あたり200円〜400円の送客手数料を大幅に削減できます。
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>席タイプ</th>
                  <th>定員</th>
                  <th>現在稼働</th>
                  <th>残席目安</th>
                </tr>
              </thead>
              <tbody>
                ${stats.seatUsage
                  .map(
                    (s) => `
                  <tr>
                    <td><strong>${escapeHtml(s.label)}</strong></td>
                    <td>${s.capacity}名</td>
                    <td>${s.used}名（${s.groups}組）</td>
                    <td>${s.remaining > 0 ? `${s.remaining}名分` : `<span style="color:var(--danger);font-weight:700;">満席</span>`}</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `

    document.getElementById("booking-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const courseName = document.getElementById("b-course").value
      const courseObj = COURSES.find((c) => c.name === courseName)
      const dateVal = document.getElementById("b-date").value || todayIso()
      const newRes = {
        id: `tn-${Date.now()}`,
        date: dateVal,
        time: document.getElementById("b-time").value,
        customerName: document.getElementById("b-name").value.trim(),
        phone: document.getElementById("b-phone").value.trim(),
        guests: Math.max(1, Number(document.getElementById("b-guests").value) || 2),
        seatType: document.getElementById("b-seat").value,
        course: courseName,
        unitPrice: courseObj ? courseObj.unitPrice : 4500,
        status: "reserved",
        visitCount: 1,
        isVip: false,
        source: document.getElementById("b-source").value,
        staff: document.getElementById("b-staff").value.trim(),
        notes: document.getElementById("b-notes").value.trim(),
      }
      state.reservations.push(newRes)
      state.selectedDate = dateVal
      persistState()
      showToast("新規予約を台帳に登録しました")
      switchTab("ledger")
    })
  }

  // Tab 3: Customer Memo & Visit Status List
  function renderCustomersTab() {
    const panel = document.getElementById("tab-customers")
    const flt = state.customerFilter
    const q = flt.query.trim().toLowerCase()

    const filtered = state.reservations
      .filter((r) => {
        if (flt.status !== "all" && r.status !== flt.status) return false
        if (q) {
          const hay = `${r.customerName} ${r.phone} ${r.course} ${r.notes} ${r.staff}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))

    const vipCount = state.reservations.filter((r) => r.isVip).length
    const repeatCount = state.reservations.filter((r) => (Number(r.visitCount) || 1) >= 2).length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録予約・顧客記録</div>
          <div class="kpi-value primary">${state.reservations.length}件</div>
          <div class="kpi-sub">全期間の台帳データ</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">VIP・重点顧客</div>
          <div class="kpi-value accent">${vipCount}件</div>
          <div class="kpi-sub">接待・常連マーク付き</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">リピーター比率</div>
          <div class="kpi-value success">${state.reservations.length ? Math.round((repeatCount / state.reservations.length) * 100) : 0}%</div>
          <div class="kpi-sub">来店2回以上：${repeatCount}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">アレルギー・要望記録</div>
          <div class="kpi-value">${state.reservations.filter((r) => r.notes && r.notes.trim()).length}件</div>
          <div class="kpi-sub">メモ記載あり</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">来店ステータス・顧客メモ一覧</h2>
            <p class="card-subtitle">過去の好み・アレルギー・領収書指定・VIPフラグを一覧で確認・編集できます。</p>
          </div>
        </div>

        <div class="filter-bar">
          <input type="search" id="cust-search" class="form-input" placeholder="お客様名・電話番号・アレルギーメモで検索..." value="${escapeHtml(flt.query)}" />
          <select id="cust-status" class="form-select">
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
            ? `<div class="empty-state"><h3>該当する顧客記録がありません</h3><p>検索条件をクリアしてご確認ください。</p></div>`
            : `
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>来店日時</th>
                  <th>お客様名 / 連絡先</th>
                  <th>人数・席</th>
                  <th>ステータス</th>
                  <th>来店回数</th>
                  <th>顧客メモ・要望</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map((r) => {
                    const st = STATUS_META[r.status] || STATUS_META.reserved
                    return `
                      <tr>
                        <td style="white-space:nowrap;">${escapeHtml(r.date)}<br /><strong>${escapeHtml(r.time)}</strong></td>
                        <td>
                          <strong>${escapeHtml(r.customerName)}</strong>
                          ${r.isVip ? `<span class="badge badge-vip" style="margin-left:4px;">VIP</span>` : ""}
                          <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(r.phone || "未登録")}</div>
                        </td>
                        <td style="white-space:nowrap;">${r.guests}名 / ${escapeHtml(seatLabel(r.seatType))}</td>
                        <td><span class="badge ${st.badgeClass}">${st.label}</span></td>
                        <td style="white-space:nowrap;">${Number(r.visitCount) || 1}回目</td>
                        <td>${escapeHtml(r.notes || "—")}</td>
                        <td style="white-space:nowrap;">
                          <button type="button" class="btn btn-sm" data-cust-edit="${r.id}">メモ編集</button>
                        </td>
                      </tr>
                    `
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        }
      </div>
    `

    document.getElementById("cust-search").addEventListener("input", (e) => {
      state.customerFilter.query = e.target.value
      persistState()
      renderCustomersTab()
    })
    document.getElementById("cust-status").addEventListener("change", (e) => {
      state.customerFilter.status = e.target.value
      persistState()
      renderCustomersTab()
    })
    panel.querySelectorAll("[data-cust-edit]").forEach((btn) => {
      btn.addEventListener("click", () => openEditModal(btn.getAttribute("data-cust-edit")))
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
            予約台帳・顧客メモの全件を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            全予約データ・顧客メモ・表示設定をまとめてJSON形式で保存・復元できます。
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
            日本店舗向けのサンプル予約6件を復元するか、台帳を0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "来店日",
        "時刻",
        "お客様名",
        "電話番号",
        "人数",
        "席タイプ",
        "コース",
        "想定単価",
        "ステータス",
        "来店回数",
        "VIP",
        "予約経路",
        "担当スタッフ",
        "顧客メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.reservations.map((r) => [
        r.id,
        r.date,
        r.time,
        r.customerName,
        r.phone,
        r.guests,
        seatLabel(r.seatType),
        r.course,
        r.unitPrice,
        (STATUS_META[r.status] && STATUS_META[r.status].label) || r.status,
        r.visitCount,
        r.isVip ? "VIP" : "",
        r.source,
        r.staff,
        r.notes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(`tabelognote-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = todayIso().replace(/-/g, "")
      downloadFile(
        `tabelognote-daitai-backup-${stamp}.json`,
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
      if (!window.confirm("現在の予約台帳をサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全予約データを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.reservations = []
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
    if (tabName === "ledger") renderLedgerTab()
    if (tabName === "booking") renderBookingTab()
    if (tabName === "customers") renderCustomersTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderLedgerTab()
    renderBookingTab()
    renderCustomersTab()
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
