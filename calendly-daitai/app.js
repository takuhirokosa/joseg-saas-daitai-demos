;(() => {
  "use strict"

  const STORAGE_KEY = "calendly_daitai_demo_v1"
  const FS_DB_NAME = "calendly_daitai_fs_db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "dirHandle"
  const FS_FILENAME = "calendly-daitai-data.json"
  const STATUS_LIST = ["確定", "調整中", "完了", "キャンセル"]

  // Application state
  let state = {
    bookings: [],
    menus: [],
    members: [],
  }

  let filters = {
    search: "",
    status: "all",
    memberId: "all",
    menuId: "all",
    sort: "date_asc",
  }

  let activeTab = "list"
  let dirHandle = null
  let pendingReconnectHandle = null
  let toastTimer = null

  // Helpers
  function formatDateISO(dateObj) {
    const y = dateObj.getFullYear()
    const m = String(dateObj.getMonth() + 1).padStart(2, "0")
    const d = String(dateObj.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }

  function addDays(baseDate, days) {
    const d = new Date(baseDate.getTime())
    d.setDate(d.getDate() + days)
    return d
  }

  function getTodayISO() {
    return formatDateISO(new Date())
  }

  function timeToMinutes(timeStr) {
    if (!timeStr || !timeStr.includes(":")) return 0
    const [h, m] = timeStr.split(":").map(Number)
    return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0)
  }

  function minutesToTime(totalMin) {
    const clamped = ((totalMin % 1440) + 1440) % 1440
    const h = Math.floor(clamped / 60)
    const m = clamped % 60
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
  }

  function computeEndTime(startTime, durationMin) {
    const start = timeToMinutes(startTime)
    const dur = Math.max(5, Number(durationMin) || 30)
    return minutesToTime(start + dur)
  }

  function formatDateWithWeekday(dateStr) {
    if (!dateStr) return "日付未設定"
    const parts = dateStr.split("-").map(Number)
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dateStr
    const d = new Date(parts[0], parts[1] - 1, parts[2])
    const weekdays = ["日", "月", "火", "水", "木", "金", "土"]
    return `${dateStr}（${weekdays[d.getDay()]}）`
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function isSafeHttpUrl(url) {
    return /^https?:\/\/[^\s]+$/i.test(String(url || "").trim())
  }

  function generateId(prefix) {
    const rand = Math.floor(1000 + Math.random() * 9000)
    return `${prefix}-${Date.now().toString(36).slice(-4).toUpperCase()}${rand}`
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

  // Sample data factory (6 bookings, 4 menus, 3 members)
  function createSampleData() {
    const today = new Date()
    const nowIso = today.toISOString()

    const menus = [
      {
        id: "menu-1",
        name: "初回ヒアリング（オンライン）",
        durationMin: 30,
        color: "#0f766e",
        description: "課題整理とご提案の方向性を確認する初回面談",
      },
      {
        id: "menu-2",
        name: "製品デモ・個別相談",
        durationMin: 45,
        color: "#0369a1",
        description: "画面共有による機能デモと導入スケジュールの相談",
      },
      {
        id: "menu-3",
        name: "導入要件定義ミーティング",
        durationMin: 60,
        color: "#7c3aed",
        description: "既存業務フロー・データ移行・連携要件のすり合わせ",
      },
      {
        id: "menu-4",
        name: "15分クイック確認",
        durationMin: 15,
        color: "#b45309",
        description: "見積・契約条件などの短時間フォローアップ",
      },
    ]

    const members = [
      {
        id: "mem-1",
        name: "佐藤 健太",
        availableDays: "月・火・水・木・金",
        availableHours: "10:00〜18:00",
      },
      {
        id: "mem-2",
        name: "鈴木 美咲",
        availableDays: "月・火・木・金",
        availableHours: "09:30〜17:00",
      },
      {
        id: "mem-3",
        name: "高橋 誠",
        availableDays: "火・水・木",
        availableHours: "13:00〜19:00",
      },
    ]

    const bookings = [
      {
        id: "BK-1001",
        title: "業務自動化ツールの初回ヒアリング",
        guestName: "田中 陽一",
        company: "株式会社アークス物流",
        email: "y.tanaka@arcs-logistics.example.jp",
        menuId: "menu-1",
        memberId: "mem-1",
        date: formatDateISO(addDays(today, 1)),
        startTime: "10:00",
        durationMin: 30,
        status: "確定",
        meetingUrl: "https://meet.google.com/abc-defg-hij",
        memo: "配車表のExcel転記作業を自動化したいとのこと。現行フォーマットを画面共有いただく予定。",
        updatedAt: nowIso,
      },
      {
        id: "BK-1002",
        title: "予約管理システム導入デモ",
        guestName: "中村 彩香",
        company: "合同会社ミライケア",
        email: "nakamura@miraicare.example.jp",
        menuId: "menu-2",
        memberId: "mem-2",
        date: formatDateISO(addDays(today, 1)),
        startTime: "14:00",
        durationMin: 45,
        status: "確定",
        meetingUrl: "https://zoom.us/j/98765432100",
        memo: "スタッフ3名分のシフト連携とCSV出力の使い勝手を中心にデモを実施。",
        updatedAt: nowIso,
      },
      {
        id: "BK-1003",
        title: "既存スプレッドシート移行の要件定義",
        guestName: "伊藤 大輔",
        company: "東和精密工業株式会社",
        email: "d-ito@towa-seimitsu.example.jp",
        menuId: "menu-3",
        memberId: "mem-3",
        date: formatDateISO(addDays(today, 2)),
        startTime: "15:00",
        durationMin: 60,
        status: "調整中",
        meetingUrl: "https://meet.google.com/klm-nopq-rst",
        memo: "先方情シス担当者様の同席可否を確認中。承認が取れ次第ステータスを確定へ変更。",
        updatedAt: nowIso,
      },
      {
        id: "BK-1004",
        title: "お見積書の内容確認（15分）",
        guestName: "山本 恵子",
        company: "ヤマモト会計事務所",
        email: "k.yamamoto@yamamoto-tax.example.jp",
        menuId: "menu-4",
        memberId: "mem-1",
        date: formatDateISO(addDays(today, 3)),
        startTime: "11:00",
        durationMin: 15,
        status: "確定",
        meetingUrl: "https://meet.google.com/uvw-xyza-bcd",
        memo: "初期構築費と保守プランの2パターンについて最終確認。",
        updatedAt: nowIso,
      },
      {
        id: "BK-1005",
        title: "採用カジュアル面談（Webディレクター）",
        guestName: "小林 翔太",
        company: "個人",
        email: "s.kobayashi@example.com",
        menuId: "menu-1",
        memberId: "mem-2",
        date: formatDateISO(addDays(today, -2)),
        startTime: "16:00",
        durationMin: 30,
        status: "完了",
        meetingUrl: "https://meet.google.com/efg-hijk-lmn",
        memo: "ポートフォリオ確認済み。次回一次面接の候補日をメール送付済み。",
        updatedAt: nowIso,
      },
      {
        id: "BK-1006",
        title: "社内DX研修の事前打ち合わせ",
        guestName: "渡辺 隆",
        company: "株式会社ネクストステップ",
        email: "watanabe@nextstep.example.jp",
        menuId: "menu-2",
        memberId: "mem-3",
        date: formatDateISO(addDays(today, 4)),
        startTime: "13:30",
        durationMin: 45,
        status: "キャンセル",
        meetingUrl: "本社第2会議室（来社）",
        memo: "先方都合により来月へ延期。再調整の連絡待ち。",
        updatedAt: nowIso,
      },
    ]

    return { bookings, menus, members }
  }

  // Persistence: localStorage
  function loadStateFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw === null) {
        state = createSampleData()
        saveStateToLocalStorage()
        return
      }
      const parsed = JSON.parse(raw)
      if (
        parsed &&
        Array.isArray(parsed.bookings) &&
        Array.isArray(parsed.menus) &&
        Array.isArray(parsed.members)
      ) {
        state = {
          bookings: parsed.bookings,
          menus: parsed.menus,
          members: parsed.members,
        }
      } else {
        state = createSampleData()
        saveStateToLocalStorage()
      }
    } catch {
      state = createSampleData()
      saveStateToLocalStorage()
    }
  }

  function saveStateToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (err) {
      console.error("localStorage save failed:", err)
    }
  }

  async function persistAll() {
    saveStateToLocalStorage()
    if (dirHandle) {
      await writeToConnectedFolder(false)
    }
  }

  // Persistence: File System Access API + IndexedDB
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

  async function saveDirHandleToDb(handle) {
    try {
      const db = await openHandleDb()
      await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch (err) {
      console.warn("Could not persist folder handle:", err)
    }
  }

  async function loadDirHandleFromDb() {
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

  async function clearDirHandleFromDb() {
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

  async function writeToConnectedFolder(notifyUser) {
    if (!dirHandle) return false
    try {
      const fileHandle = await dirHandle.getFileHandle(FS_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      const payload = {
        version: 1,
        savedAt: new Date().toISOString(),
        bookings: state.bookings,
        menus: state.menus,
        members: state.members,
      }
      await writable.write(JSON.stringify(payload, null, 2))
      await writable.close()
      if (notifyUser) {
        showToast(`フォルダ「${dirHandle.name}」に ${FS_FILENAME} を保存しました`)
      }
      return true
    } catch (err) {
      console.error("Folder write failed:", err)
      if (notifyUser) {
        showToast("フォルダへの保存に失敗しました。権限を確認してください。")
      }
      return false
    }
  }

  async function initFolderHandleStatus() {
    const supported = typeof window.showDirectoryPicker === "function"
    if (!supported) {
      updateStorageUI()
      return
    }
    const savedHandle = await loadDirHandleFromDb()
    if (!savedHandle) {
      updateStorageUI()
      return
    }
    try {
      const perm = await savedHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        dirHandle = savedHandle
        pendingReconnectHandle = null
      } else {
        pendingReconnectHandle = savedHandle
      }
    } catch {
      pendingReconnectHandle = null
    }
    updateStorageUI()
  }

  function updateStorageUI() {
    const supported = typeof window.showDirectoryPicker === "function"
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const barReconnectBtn = document.getElementById("bar-reconnect-btn")
    const barConnectBtn = document.getElementById("bar-connect-btn")

    const fsDetail = document.getElementById("fs-status-detail")
    const fsConnectBtn = document.getElementById("fs-connect-btn")
    const fsReconnectBtn = document.getElementById("fs-reconnect-btn")
    const fsSaveNowBtn = document.getElementById("fs-save-now-btn")
    const fsDisconnectBtn = document.getElementById("fs-disconnect-btn")

    bar.classList.remove("is-connected", "is-reconnect")

    if (dirHandle) {
      bar.classList.add("is-connected")
      statusText.textContent = `📁 フォルダ自動保存連携中：「${dirHandle.name}」 / ${FS_FILENAME}（ブラウザ内保存も併用）`
      barReconnectBtn.classList.add("hidden")
      barConnectBtn.textContent = "保存先フォルダを変更"
      barConnectBtn.classList.remove("hidden")

      fsDetail.innerHTML = `現在：フォルダ <strong>${escapeHtml(dirHandle.name)}</strong> に連携中です。変更のたびに <code>${FS_FILENAME}</code> を自動更新します。`
      fsConnectBtn.textContent = "別のフォルダに変更"
      fsConnectBtn.disabled = false
      fsReconnectBtn.classList.add("hidden")
      fsSaveNowBtn.classList.remove("hidden")
      fsDisconnectBtn.classList.remove("hidden")
    } else if (pendingReconnectHandle && supported) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `⚠️ 前回のフォルダ「${pendingReconnectHandle.name}」への再接続待ち（現在はブラウザ内保存のみ）`
      barReconnectBtn.classList.remove("hidden")
      barConnectBtn.textContent = "別フォルダを選択"
      barConnectBtn.classList.remove("hidden")

      fsDetail.innerHTML = `前回のフォルダ <strong>${escapeHtml(pendingReconnectHandle.name)}</strong> を記憶しています。「前回のフォルダに再接続」を押すと自動保存を再開できます。`
      fsConnectBtn.textContent = "新しいフォルダを選択"
      fsConnectBtn.disabled = false
      fsReconnectBtn.classList.remove("hidden")
      fsSaveNowBtn.classList.add("hidden")
      fsDisconnectBtn.classList.remove("hidden")
    } else if (!supported) {
      statusText.textContent =
        "💾 保存先：ブラウザ内（localStorage）に自動保存中 ※フォルダ自動保存はPC版 Chrome / Edge のみ対応"
      barReconnectBtn.classList.add("hidden")
      barConnectBtn.classList.add("hidden")

      fsDetail.textContent =
        "お使いのブラウザは File System Access API に非対応のため、ブラウザ内保存（localStorage）で動作しています。定期的なJSONバックアップをおすすめします。"
      fsConnectBtn.textContent = "このブラウザは非対応"
      fsConnectBtn.disabled = true
      fsReconnectBtn.classList.add("hidden")
      fsSaveNowBtn.classList.add("hidden")
      fsDisconnectBtn.classList.add("hidden")
    } else {
      statusText.textContent = "💾 保存先：ブラウザ内（localStorage）に自動保存中"
      barReconnectBtn.classList.add("hidden")
      barConnectBtn.textContent = "フォルダ自動保存を設定"
      barConnectBtn.classList.remove("hidden")

      fsDetail.innerHTML = `現在：ブラウザ内保存（localStorage）のみ。フォルダを連携すると変更のたびに <code>${FS_FILENAME}</code> を自動保存します。`
      fsConnectBtn.textContent = "保存フォルダを選択して連携"
      fsConnectBtn.disabled = false
      fsReconnectBtn.classList.add("hidden")
      fsSaveNowBtn.classList.add("hidden")
      fsDisconnectBtn.classList.add("hidden")
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("フォルダ自動保存は PC版 Chrome / Edge で利用できます")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      pendingReconnectHandle = null
      await saveDirHandleToDb(picked)
      await writeToConnectedFolder(false)
      updateStorageUI()
      showToast(`フォルダ「${picked.name}」を自動保存先に連携しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの連携をキャンセルまたは失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!pendingReconnectHandle) return
    try {
      const perm = await pendingReconnectHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        dirHandle = pendingReconnectHandle
        pendingReconnectHandle = null
        await writeToConnectedFolder(false)
        updateStorageUI()
        showToast(`フォルダ「${dirHandle.name}」に再接続しました`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした")
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    if (
      !confirm(
        "ローカルフォルダとの自動保存連携を解除しますか？（保存済みのファイルは削除されません）",
      )
    ) {
      return
    }
    dirHandle = null
    pendingReconnectHandle = null
    await clearDirHandleFromDb()
    updateStorageUI()
    showToast("フォルダ連携を解除しました（ブラウザ内保存は継続します）")
  }

  // Lookup helpers
  function getMenuById(menuId) {
    return state.menus.find((m) => m.id === menuId) || null
  }

  function getMemberById(memberId) {
    return state.members.find((m) => m.id === memberId) || null
  }

  function getStatusBadgeClass(status) {
    switch (status) {
      case "確定":
        return "badge-status-confirmed"
      case "調整中":
        return "badge-status-tentative"
      case "完了":
        return "badge-status-done"
      case "キャンセル":
        return "badge-status-cancelled"
      default:
        return "badge-menu"
    }
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName
      btn.classList.toggle("active", isMatch)
      btn.setAttribute("aria-selected", isMatch ? "true" : "false")
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Render: KPIs & Availability
  function renderKpis() {
    const todayStr = getTodayISO()
    const weekEndStr = formatDateISO(addDays(new Date(), 6))

    const total = state.bookings.length
    const confirmed = state.bookings.filter((b) => b.status === "確定").length
    const tentative = state.bookings.filter((b) => b.status === "調整中").length
    const thisWeek = state.bookings.filter(
      (b) => b.status !== "キャンセル" && b.date >= todayStr && b.date <= weekEndStr,
    ).length

    document.getElementById("kpi-total").textContent = `${total}件`
    document.getElementById("kpi-confirmed").textContent = `${confirmed}件`
    document.getElementById("kpi-tentative").textContent = `${tentative}件`
    document.getElementById("kpi-this-week").textContent = `${thisWeek}件`
  }

  function renderAvailability() {
    const container = document.getElementById("availability-grid")
    if (!container) return

    if (state.members.length === 0) {
      container.innerHTML = `
        <div class="empty-state-sm" style="grid-column: 1 / -1; margin-bottom: 0;">
          担当者が登録されていません。「⏰ 面談メニュー・担当者設定」タブから担当者を追加してください。
        </div>
      `
      return
    }

    const todayStr = getTodayISO()
    const weekEndStr = formatDateISO(addDays(new Date(), 6))

    container.innerHTML = state.members
      .map((member) => {
        const weekCount = state.bookings.filter(
          (b) =>
            b.memberId === member.id &&
            b.status !== "キャンセル" &&
            b.date >= todayStr &&
            b.date <= weekEndStr,
        ).length

        return `
          <div class="availability-card">
            <div class="availability-top">
              <span class="availability-name">${escapeHtml(member.name)}</span>
              <span class="availability-count">今週 ${weekCount}件</span>
            </div>
            <div class="availability-rule">
              受付曜日：${escapeHtml(member.availableDays || "未設定")}<br />
              受付時間：${escapeHtml(member.availableHours || "未設定")}
            </div>
            <div class="btn-row" style="margin-top: 2px;">
              <button
                type="button"
                class="btn btn-sm"
                data-action="quick-book-member"
                data-member-id="${escapeHtml(member.id)}"
              >
                この担当者で予約登録
              </button>
            </div>
          </div>
        `
      })
      .join("")
  }

  // Render: Filter dropdowns & status chips
  function renderFilterOptions() {
    const memberSelect = document.getElementById("filter-member")
    const menuSelect = document.getElementById("filter-menu")

    if (filters.memberId !== "all" && !getMemberById(filters.memberId)) {
      filters.memberId = "all"
    }
    if (filters.menuId !== "all" && !getMenuById(filters.menuId)) {
      filters.menuId = "all"
    }

    memberSelect.innerHTML =
      `<option value="all">すべての担当者</option>` +
      state.members
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}"${
              filters.memberId === m.id ? " selected" : ""
            }>${escapeHtml(m.name)}</option>`,
        )
        .join("")

    menuSelect.innerHTML =
      `<option value="all">すべてのメニュー</option>` +
      state.menus
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}"${
              filters.menuId === m.id ? " selected" : ""
            }>${escapeHtml(m.name)}（${Number(m.durationMin) || 30}分）</option>`,
        )
        .join("")

    // Update status chips counts & active class
    const counts = {
      all: state.bookings.length,
      確定: 0,
      調整中: 0,
      完了: 0,
      キャンセル: 0,
    }
    state.bookings.forEach((b) => {
      if (Object.prototype.hasOwnProperty.call(counts, b.status)) {
        counts[b.status] += 1
      }
    })

    const chipColors = {
      確定: "#15803d",
      調整中: "#b45309",
      完了: "#0369a1",
      キャンセル: "#b91c1c",
    }

    document.querySelectorAll("#status-chips .chip-btn").forEach((btn) => {
      const st = btn.dataset.status
      btn.classList.toggle("active", filters.status === st)
      if (st === "all") {
        btn.textContent = `すべて (${counts.all})`
      } else {
        btn.innerHTML = `<span class="chip-dot" style="background:${chipColors[st]}"></span>${escapeHtml(st)} (${counts[st]})`
      }
    })
  }

  // Render: Booking list
  function getFilteredBookings() {
    const q = filters.search.trim().toLowerCase()

    const filtered = state.bookings.filter((b) => {
      if (filters.status !== "all" && b.status !== filters.status) return false
      if (filters.memberId !== "all" && b.memberId !== filters.memberId) return false
      if (filters.menuId !== "all" && b.menuId !== filters.menuId) return false
      if (q) {
        const menu = getMenuById(b.menuId)
        const member = getMemberById(b.memberId)
        const haystack = [
          b.id,
          b.title,
          b.guestName,
          b.company,
          b.email,
          b.meetingUrl,
          b.memo,
          b.date,
          menu ? menu.name : "",
          member ? member.name : "",
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    filtered.sort((a, b) => {
      if (filters.sort === "updated_desc") {
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
      }
      const keyA = `${a.date || "9999-99-99"} ${a.startTime || "99:99"}`
      const keyB = `${b.date || "9999-99-99"} ${b.startTime || "99:99"}`
      return filters.sort === "date_desc" ? keyB.localeCompare(keyA) : keyA.localeCompare(keyB)
    })

    return filtered
  }

  function renderBookingList() {
    const container = document.getElementById("booking-list")
    const countLabel = document.getElementById("list-result-count")
    const filtered = getFilteredBookings()

    countLabel.textContent = `全${state.bookings.length}件中 ${filtered.length}件を表示中`

    if (state.bookings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されている予約はまだありません。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-primary btn-sm" data-action="empty-new-booking">
              ➕ 新規予約を登録する
            </button>
            <button type="button" class="btn btn-sm" data-action="empty-seed-sample">
              サンプルデータを再投入
            </button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>現在の検索・絞り込み条件に一致する予約はありません。</p>
          <div class="btn-row" style="justify-content: center;">
            <button type="button" class="btn btn-sm" data-action="empty-reset-filters">
              絞り込み条件を解除
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((b) => {
        const menu = getMenuById(b.menuId)
        const member = getMemberById(b.memberId)
        const menuColor = menu && menu.color ? menu.color : "#0f766e"
        const menuName = menu ? menu.name : "未設定メニュー"
        const memberName = member ? member.name : "担当者未設定"
        const endTime = computeEndTime(b.startTime, b.durationMin)

        const locationHtml = b.meetingUrl
          ? isSafeHttpUrl(b.meetingUrl)
            ? `<a class="meta-link" href="${escapeHtml(b.meetingUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(b.meetingUrl)}</a>`
            : `<span class="meta-value">${escapeHtml(b.meetingUrl)}</span>`
          : `<span class="meta-sub">未設定</span>`

        const guestSubParts = []
        if (b.company) guestSubParts.push(b.company)
        if (b.email) guestSubParts.push(b.email)

        const statusOptionsHtml = STATUS_LIST.map(
          (st) =>
            `<option value="${escapeHtml(st)}"${b.status === st ? " selected" : ""}>${escapeHtml(st)}</option>`,
        ).join("")

        return `
          <article class="record-card" style="border-left-color: ${escapeHtml(menuColor)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(b.id)}</div>
                <h3 class="record-title">${escapeHtml(b.title)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${getStatusBadgeClass(b.status)}">${escapeHtml(b.status)}</span>
                <span class="badge badge-menu">
                  <span class="chip-dot" style="background: ${escapeHtml(menuColor)}"></span>
                  ${escapeHtml(menuName)}
                </span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">日時・所要時間</span>
                <span class="meta-value">${escapeHtml(formatDateWithWeekday(b.date))}</span>
                <span class="meta-sub">${escapeHtml(b.startTime || "--:--")}〜${escapeHtml(endTime)}（${Number(b.durationMin) || 30}分）</span>
              </div>

              <div class="meta-item">
                <span class="meta-label">相手・会社</span>
                <span class="meta-value">${escapeHtml(b.guestName)}</span>
                ${
                  guestSubParts.length > 0
                    ? `<span class="meta-sub">${escapeHtml(guestSubParts.join(" / "))}</span>`
                    : ""
                }
              </div>

              <div class="meta-item">
                <span class="meta-label">担当者</span>
                <span class="meta-value">${escapeHtml(memberName)}</span>
                ${
                  member
                    ? `<span class="meta-sub">${escapeHtml(member.availableDays)} ${escapeHtml(member.availableHours)}</span>`
                    : ""
                }
              </div>

              <div class="meta-item">
                <span class="meta-label">会議URL / 場所</span>
                ${locationHtml}
              </div>
            </div>

            ${b.memo ? `<div class="record-memo">${escapeHtml(b.memo)}</div>` : ""}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="quick-status-label" for="qs-${escapeHtml(b.id)}">ステータス変更：</label>
                <select
                  id="qs-${escapeHtml(b.id)}"
                  class="quick-status-select"
                  data-action="quick-status"
                  data-id="${escapeHtml(b.id)}"
                >
                  ${statusOptionsHtml}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-booking"
                  data-id="${escapeHtml(b.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-booking"
                  data-id="${escapeHtml(b.id)}"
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

  // Render: Booking form selects & conflict check
  function renderBookingFormSelects(selectedMenuId, selectedMemberId) {
    const menuSelect = document.getElementById("field-menu")
    const memberSelect = document.getElementById("field-member")

    const currentMenuVal = selectedMenuId !== undefined ? selectedMenuId : menuSelect.value
    const currentMemberVal = selectedMemberId !== undefined ? selectedMemberId : memberSelect.value

    if (state.menus.length === 0) {
      menuSelect.innerHTML = `<option value="">（面談メニュー未登録）</option>`
    } else {
      menuSelect.innerHTML = state.menus
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}（${Number(m.durationMin) || 30}分）</option>`,
        )
        .join("")
      if (state.menus.some((m) => m.id === currentMenuVal)) {
        menuSelect.value = currentMenuVal
      }
    }

    if (state.members.length === 0) {
      memberSelect.innerHTML = `<option value="">（担当者未登録）</option>`
    } else {
      memberSelect.innerHTML = state.members
        .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`)
        .join("")
      if (state.members.some((m) => m.id === currentMemberVal)) {
        memberSelect.value = currentMemberVal
      }
    }

    updateMemberRuleHint()
    checkBookingConflict()
  }

  function updateMemberRuleHint() {
    const memberId = document.getElementById("field-member").value
    const hint = document.getElementById("member-rule-hint")
    const member = getMemberById(memberId)
    if (member) {
      hint.textContent = `受付ルール：${member.availableDays || "未設定"} / ${member.availableHours || "未設定"}`
    } else {
      hint.textContent =
        "※担当者が未登録の場合は「⏰ 面談メニュー・担当者設定」タブから追加できます。"
    }
  }

  function checkBookingConflict() {
    const warningEl = document.getElementById("conflict-warning")
    const editingId = document.getElementById("field-booking-id").value
    const memberId = document.getElementById("field-member").value
    const date = document.getElementById("field-date").value
    const startTime = document.getElementById("field-start-time").value
    const durationMin = Number(document.getElementById("field-duration").value) || 30
    const status = document.getElementById("field-status").value

    if (!memberId || !date || !startTime || status === "キャンセル") {
      warningEl.classList.add("hidden")
      return
    }

    const startA = timeToMinutes(startTime)
    const endA = startA + Math.max(5, durationMin)

    const conflicts = state.bookings.filter((b) => {
      if (b.id === editingId) return false
      if (b.status === "キャンセル") return false
      if (b.memberId !== memberId || b.date !== date) return false
      const startB = timeToMinutes(b.startTime)
      const endB = startB + Math.max(5, Number(b.durationMin) || 30)
      return startA < endB && startB < endA
    })

    if (conflicts.length > 0) {
      const names = conflicts
        .map(
          (c) => `「${c.title}（${c.startTime}〜${computeEndTime(c.startTime, c.durationMin)}）」`,
        )
        .join("、")
      warningEl.textContent = `⚠️ 時間重複の注意：同じ担当者に同日の重複予定があります → ${names}`
      warningEl.classList.remove("hidden")
    } else {
      warningEl.classList.add("hidden")
    }
  }

  function resetBookingForm(presetMemberId) {
    document.getElementById("field-booking-id").value = ""
    document.getElementById("field-title").value = ""
    document.getElementById("field-guest-name").value = ""
    document.getElementById("field-company").value = ""
    document.getElementById("field-email").value = ""
    document.getElementById("field-date").value = formatDateISO(addDays(new Date(), 1))
    document.getElementById("field-start-time").value = "10:00"
    document.getElementById("field-status").value = "確定"
    document.getElementById("field-meeting-url").value = ""
    document.getElementById("field-memo").value = ""

    const defaultMenu = state.menus[0] || null
    const defaultMemberId =
      presetMemberId && getMemberById(presetMemberId)
        ? presetMemberId
        : state.members[0]
          ? state.members[0].id
          : ""

    renderBookingFormSelects(defaultMenu ? defaultMenu.id : "", defaultMemberId)
    document.getElementById("field-duration").value = defaultMenu
      ? String(defaultMenu.durationMin || 30)
      : "30"

    document.getElementById("form-heading").textContent = "日程予約の新規登録"
    document.getElementById("booking-submit-btn").textContent = "この内容で予約を登録"
    document.getElementById("booking-edit-banner").classList.add("hidden")
    checkBookingConflict()
  }

  function loadBookingIntoForm(bookingId) {
    const b = state.bookings.find((item) => item.id === bookingId)
    if (!b) return

    document.getElementById("field-booking-id").value = b.id
    document.getElementById("field-title").value = b.title || ""
    document.getElementById("field-guest-name").value = b.guestName || ""
    document.getElementById("field-company").value = b.company || ""
    document.getElementById("field-email").value = b.email || ""
    renderBookingFormSelects(b.menuId || "", b.memberId || "")
    document.getElementById("field-date").value = b.date || ""
    document.getElementById("field-start-time").value = b.startTime || "10:00"
    document.getElementById("field-duration").value = String(b.durationMin || 30)
    document.getElementById("field-status").value = STATUS_LIST.includes(b.status)
      ? b.status
      : "確定"
    document.getElementById("field-meeting-url").value = b.meetingUrl || ""
    document.getElementById("field-memo").value = b.memo || ""

    document.getElementById("form-heading").textContent = `日程予約の編集（${b.id}）`
    document.getElementById("booking-submit-btn").textContent = "この内容で予約を更新"
    document.getElementById("booking-edit-label").textContent = `編集中：${b.id}「${b.title}」`
    document.getElementById("booking-edit-banner").classList.remove("hidden")
    checkBookingConflict()
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // Render: Master tab (Menus & Members)
  function renderMenuList() {
    const container = document.getElementById("menu-list")
    if (state.menus.length === 0) {
      container.innerHTML = `<div class="empty-state-sm">面談メニューが登録されていません。下のフォームから追加してください。</div>`
      return
    }

    container.innerHTML = state.menus
      .map(
        (m) => `
          <div class="master-item">
            <div class="master-info">
              <span class="master-swatch" style="background: ${escapeHtml(m.color || "#0f766e")}"></span>
              <div class="master-text">
                <span class="master-name">${escapeHtml(m.name)}（${Number(m.durationMin) || 30}分）</span>
                ${m.description ? `<span class="master-desc">${escapeHtml(m.description)}</span>` : ""}
              </div>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="edit-menu"
                data-id="${escapeHtml(m.id)}"
              >
                編集
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-action="delete-menu"
                data-id="${escapeHtml(m.id)}"
              >
                削除
              </button>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function resetMenuForm() {
    document.getElementById("menu-edit-id").value = ""
    document.getElementById("menu-name").value = ""
    document.getElementById("menu-duration").value = "30"
    document.getElementById("menu-color").value = "#0f766e"
    document.getElementById("menu-description").value = ""
    document.getElementById("menu-form-title").textContent = "新しい面談メニューを追加"
    document.getElementById("menu-submit-btn").textContent = "メニューを追加"
    document.getElementById("menu-cancel-btn").classList.add("hidden")
  }

  function loadMenuIntoForm(menuId) {
    const m = getMenuById(menuId)
    if (!m) return
    document.getElementById("menu-edit-id").value = m.id
    document.getElementById("menu-name").value = m.name || ""
    document.getElementById("menu-duration").value = String(m.durationMin || 30)
    document.getElementById("menu-color").value = m.color || "#0f766e"
    document.getElementById("menu-description").value = m.description || ""
    document.getElementById("menu-form-title").textContent = `面談メニューを編集：${m.name}`
    document.getElementById("menu-submit-btn").textContent = "メニューを更新"
    document.getElementById("menu-cancel-btn").classList.remove("hidden")
  }

  function renderMemberList() {
    const container = document.getElementById("member-list")
    if (state.members.length === 0) {
      container.innerHTML = `<div class="empty-state-sm">担当者が登録されていません。下のフォームから追加してください。</div>`
      return
    }

    container.innerHTML = state.members
      .map(
        (m) => `
          <div class="master-item">
            <div class="master-info">
              <div class="master-text">
                <span class="master-name">${escapeHtml(m.name)}</span>
                <span class="master-desc">
                  受付曜日：${escapeHtml(m.availableDays || "未設定")} / 受付時間帯：${escapeHtml(m.availableHours || "未設定")}
                </span>
              </div>
            </div>
            <div class="btn-row">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="edit-member"
                data-id="${escapeHtml(m.id)}"
              >
                編集
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-action="delete-member"
                data-id="${escapeHtml(m.id)}"
              >
                削除
              </button>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function resetMemberForm() {
    document.getElementById("member-edit-id").value = ""
    document.getElementById("member-name").value = ""
    document.getElementById("member-days").value = ""
    document.getElementById("member-hours").value = ""
    document.getElementById("member-form-title").textContent = "新しい担当者を追加"
    document.getElementById("member-submit-btn").textContent = "担当者を追加"
    document.getElementById("member-cancel-btn").classList.add("hidden")
  }

  function loadMemberIntoForm(memberId) {
    const m = getMemberById(memberId)
    if (!m) return
    document.getElementById("member-edit-id").value = m.id
    document.getElementById("member-name").value = m.name || ""
    document.getElementById("member-days").value = m.availableDays || ""
    document.getElementById("member-hours").value = m.availableHours || ""
    document.getElementById("member-form-title").textContent = `担当者を編集：${m.name}`
    document.getElementById("member-submit-btn").textContent = "担当者を更新"
    document.getElementById("member-cancel-btn").classList.remove("hidden")
  }

  // Full UI refresh
  function renderAll() {
    renderKpis()
    renderAvailability()
    renderFilterOptions()
    renderBookingList()
    renderBookingFormSelects()
    renderMenuList()
    renderMemberList()
  }

  // CSV / JSON export & import
  function csvCell(val) {
    const str = String(val ?? "")
    return `"${str.replace(/"/g, '""')}"`
  }

  function exportCsv() {
    const headers = [
      "予約ID",
      "面談タイトル",
      "ステータス",
      "日付",
      "開始時刻",
      "終了時刻",
      "所要時間(分)",
      "面談メニュー",
      "担当者",
      "相手氏名",
      "会社名",
      "メールアドレス",
      "会議URL/場所",
      "事前メモ",
      "更新日時",
    ]

    const rows = state.bookings.map((b) => {
      const menu = getMenuById(b.menuId)
      const member = getMemberById(b.memberId)
      return [
        b.id,
        b.title,
        b.status,
        b.date,
        b.startTime,
        computeEndTime(b.startTime, b.durationMin),
        b.durationMin,
        menu ? menu.name : "",
        member ? member.name : "",
        b.guestName,
        b.company,
        b.email,
        b.meetingUrl,
        b.memo,
        b.updatedAt || "",
      ]
        .map(csvCell)
        .join(",")
    })

    const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `calendly-daitai-bookings-${getTodayISO().replace(/-/g, "")}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    showToast(`予約データ ${state.bookings.length}件をCSV出力しました`)
  }

  function exportJson() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      bookings: state.bookings,
      menus: state.menus,
      members: state.members,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `calendly-daitai-backup-${getTodayISO().replace(/-/g, "")}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    showToast("JSONバックアップを保存しました")
  }

  function handleJsonImport(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (
          !parsed ||
          !Array.isArray(parsed.bookings) ||
          !Array.isArray(parsed.menus) ||
          !Array.isArray(parsed.members)
        ) {
          showToast("JSON形式が正しくありません（bookings / menus / members が必要です）")
          return
        }
        if (
          !confirm(
            `JSONファイル（予約 ${parsed.bookings.length}件・メニュー ${parsed.menus.length}件・担当者 ${parsed.members.length}名）で現在のデータを上書き復元しますか？`,
          )
        ) {
          return
        }
        state = {
          bookings: parsed.bookings,
          menus: parsed.menus,
          members: parsed.members,
        }
        resetFilters()
        resetBookingForm()
        resetMenuForm()
        resetMemberForm()
        await persistAll()
        renderAll()
        showToast("JSONバックアップからデータを復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      }
    }
    reader.readAsText(file, "utf-8")
  }

  function resetFilters() {
    filters = {
      search: "",
      status: "all",
      memberId: "all",
      menuId: "all",
      sort: "date_asc",
    }
    document.getElementById("filter-search").value = ""
    document.getElementById("filter-sort").value = "date_asc"
  }

  async function seedSampleData() {
    if (
      !confirm(
        "現在のデータを上書きして、サンプルデータ（予約6件・面談メニュー4件・担当者3名）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSampleData()
    resetFilters()
    resetBookingForm()
    resetMenuForm()
    resetMemberForm()
    await persistAll()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  async function clearAllData() {
    if (
      !confirm(
        "登録されているすべての予約・面談メニュー・担当者データを完全に初期化しますか？この操作は元に戻せません。",
      )
    ) {
      return
    }
    state = { bookings: [], menus: [], members: [] }
    resetFilters()
    resetBookingForm()
    resetMenuForm()
    resetMemberForm()
    await persistAll()
    renderAll()
    showToast("すべてのデータを初期化しました")
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    // Header quick new button
    document.getElementById("header-new-btn").addEventListener("click", () => {
      resetBookingForm()
      switchTab("form")
    })

    // Storage bar buttons
    document.getElementById("bar-connect-btn").addEventListener("click", connectFolder)
    document.getElementById("bar-reconnect-btn").addEventListener("click", reconnectFolder)

    // Filter controls
    document.getElementById("filter-search").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderBookingList()
    })

    document.getElementById("filter-member").addEventListener("change", (e) => {
      filters.memberId = e.target.value
      renderBookingList()
    })

    document.getElementById("filter-menu").addEventListener("change", (e) => {
      filters.menuId = e.target.value
      renderBookingList()
    })

    document.getElementById("filter-sort").addEventListener("change", (e) => {
      filters.sort = e.target.value
      renderBookingList()
    })

    document.getElementById("reset-filters-btn").addEventListener("click", () => {
      resetFilters()
      renderFilterOptions()
      renderBookingList()
      showToast("絞り込み条件を解除しました")
    })

    document.getElementById("status-chips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn")
      if (!btn) return
      filters.status = btn.dataset.status || "all"
      renderFilterOptions()
      renderBookingList()
    })

    // Availability quick book button
    document.getElementById("availability-grid").addEventListener("click", (e) => {
      const btn = e.target.closest('[data-action="quick-book-member"]')
      if (!btn) return
      const memberId = btn.dataset.memberId
      resetBookingForm(memberId)
      switchTab("form")
    })

    // Booking list delegated actions
    const bookingListEl = document.getElementById("booking-list")

    bookingListEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "edit-booking") {
        loadBookingIntoForm(id)
      } else if (action === "delete-booking") {
        const target = state.bookings.find((b) => b.id === id)
        if (!target) return
        if (!confirm(`予約「${target.title}（${target.guestName}）」を削除しますか？`)) {
          return
        }
        state.bookings = state.bookings.filter((b) => b.id !== id)
        if (document.getElementById("field-booking-id").value === id) {
          resetBookingForm()
        }
        await persistAll()
        renderAll()
        showToast("予約を削除しました")
      } else if (action === "empty-new-booking") {
        resetBookingForm()
        switchTab("form")
      } else if (action === "empty-seed-sample") {
        await seedSampleData()
      } else if (action === "empty-reset-filters") {
        resetFilters()
        renderFilterOptions()
        renderBookingList()
      }
    })

    bookingListEl.addEventListener("change", async (e) => {
      const sel = e.target.closest('select[data-action="quick-status"]')
      if (!sel) return
      const id = sel.dataset.id
      const newStatus = sel.value
      const target = state.bookings.find((b) => b.id === id)
      if (!target) return
      target.status = newStatus
      target.updatedAt = new Date().toISOString()
      await persistAll()
      renderAll()
      showToast(`「${target.title}」のステータスを「${newStatus}」に変更しました`)
    })

    // Booking form events
    document.getElementById("field-menu").addEventListener("change", (e) => {
      const menu = getMenuById(e.target.value)
      if (menu && menu.durationMin) {
        document.getElementById("field-duration").value = String(menu.durationMin)
      }
      checkBookingConflict()
    })

    document.getElementById("field-member").addEventListener("change", () => {
      updateMemberRuleHint()
      checkBookingConflict()
    })
    ;["field-date", "field-start-time", "field-duration", "field-status"].forEach((id) => {
      document.getElementById(id).addEventListener("change", checkBookingConflict)
      document.getElementById(id).addEventListener("input", checkBookingConflict)
    })

    document.getElementById("cancel-edit-banner-btn").addEventListener("click", () => {
      resetBookingForm()
      showToast("新規登録モードに戻しました")
    })

    document.getElementById("booking-reset-btn").addEventListener("click", () => {
      const isEditing = Boolean(document.getElementById("field-booking-id").value)
      resetBookingForm()
      showToast(isEditing ? "編集をキャンセルしました" : "入力内容をリセットしました")
    })

    document.getElementById("booking-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const editingId = document.getElementById("field-booking-id").value.trim()
      const title = document.getElementById("field-title").value.trim()
      const guestName = document.getElementById("field-guest-name").value.trim()
      const company = document.getElementById("field-company").value.trim()
      const email = document.getElementById("field-email").value.trim()
      const menuId = document.getElementById("field-menu").value
      const memberId = document.getElementById("field-member").value
      const date = document.getElementById("field-date").value
      const startTime = document.getElementById("field-start-time").value
      const durationMin = Math.max(
        5,
        Math.min(480, Number(document.getElementById("field-duration").value) || 30),
      )
      const status = document.getElementById("field-status").value
      const meetingUrl = document.getElementById("field-meeting-url").value.trim()
      const memo = document.getElementById("field-memo").value.trim()

      if (!title || !guestName || !date || !startTime) {
        showToast("必須項目（面談タイトル・相手氏名・日付・開始時刻）を入力してください")
        return
      }

      const nowIso = new Date().toISOString()

      if (editingId) {
        const idx = state.bookings.findIndex((b) => b.id === editingId)
        if (idx !== -1) {
          state.bookings[idx] = {
            ...state.bookings[idx],
            title,
            guestName,
            company,
            email,
            menuId,
            memberId,
            date,
            startTime,
            durationMin,
            status,
            meetingUrl,
            memo,
            updatedAt: nowIso,
          }
        }
        await persistAll()
        resetBookingForm()
        renderAll()
        switchTab("list")
        showToast(`予約「${title}」を更新しました`)
      } else {
        const newBooking = {
          id: generateId("BK"),
          title,
          guestName,
          company,
          email,
          menuId,
          memberId,
          date,
          startTime,
          durationMin,
          status,
          meetingUrl,
          memo,
          updatedAt: nowIso,
        }
        state.bookings.unshift(newBooking)
        await persistAll()
        resetBookingForm()
        renderAll()
        switchTab("list")
        showToast(`予約「${title}」を登録しました`)
      }
    })

    // Master: Menu CRUD
    document.getElementById("menu-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "edit-menu") {
        loadMenuIntoForm(id)
      } else if (action === "delete-menu") {
        const target = getMenuById(id)
        if (!target) return
        if (
          !confirm(`面談メニュー「${target.name}」を削除しますか？（既存予約の履歴は残ります）`)
        ) {
          return
        }
        state.menus = state.menus.filter((m) => m.id !== id)
        if (document.getElementById("menu-edit-id").value === id) {
          resetMenuForm()
        }
        if (filters.menuId === id) {
          filters.menuId = "all"
        }
        await persistAll()
        renderAll()
        showToast(`面談メニュー「${target.name}」を削除しました`)
      }
    })

    document.getElementById("menu-cancel-btn").addEventListener("click", () => {
      resetMenuForm()
    })

    document.getElementById("menu-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const editId = document.getElementById("menu-edit-id").value.trim()
      const name = document.getElementById("menu-name").value.trim()
      const durationMin = Math.max(
        5,
        Math.min(480, Number(document.getElementById("menu-duration").value) || 30),
      )
      const color = document.getElementById("menu-color").value || "#0f766e"
      const description = document.getElementById("menu-description").value.trim()

      if (!name) {
        showToast("メニュー名を入力してください")
        return
      }

      if (editId) {
        const idx = state.menus.findIndex((m) => m.id === editId)
        if (idx !== -1) {
          state.menus[idx] = {
            ...state.menus[idx],
            name,
            durationMin,
            color,
            description,
          }
        }
        resetMenuForm()
        await persistAll()
        renderAll()
        showToast(`面談メニュー「${name}」を更新しました`)
      } else {
        state.menus.push({
          id: generateId("menu"),
          name,
          durationMin,
          color,
          description,
        })
        resetMenuForm()
        await persistAll()
        renderAll()
        showToast(`面談メニュー「${name}」を追加しました`)
      }
    })

    // Master: Member CRUD
    document.getElementById("member-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id

      if (action === "edit-member") {
        loadMemberIntoForm(id)
      } else if (action === "delete-member") {
        const target = getMemberById(id)
        if (!target) return
        if (!confirm(`担当者「${target.name}」を削除しますか？（既存予約の履歴は残ります）`)) {
          return
        }
        state.members = state.members.filter((m) => m.id !== id)
        if (document.getElementById("member-edit-id").value === id) {
          resetMemberForm()
        }
        if (filters.memberId === id) {
          filters.memberId = "all"
        }
        await persistAll()
        renderAll()
        showToast(`担当者「${target.name}」を削除しました`)
      }
    })

    document.getElementById("member-cancel-btn").addEventListener("click", () => {
      resetMemberForm()
    })

    document.getElementById("member-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const editId = document.getElementById("member-edit-id").value.trim()
      const name = document.getElementById("member-name").value.trim()
      const availableDays = document.getElementById("member-days").value.trim()
      const availableHours = document.getElementById("member-hours").value.trim()

      if (!name || !availableDays || !availableHours) {
        showToast("担当者名・受付曜日・受付時間帯をすべて入力してください")
        return
      }

      if (editId) {
        const idx = state.members.findIndex((m) => m.id === editId)
        if (idx !== -1) {
          state.members[idx] = {
            ...state.members[idx],
            name,
            availableDays,
            availableHours,
          }
        }
        resetMemberForm()
        await persistAll()
        renderAll()
        showToast(`担当者「${name}」を更新しました`)
      } else {
        state.members.push({
          id: generateId("mem"),
          name,
          availableDays,
          availableHours,
        })
        resetMemberForm()
        await persistAll()
        renderAll()
        showToast(`担当者「${name}」を追加しました`)
      }
    })

    // Data tab actions
    document.getElementById("fs-connect-btn").addEventListener("click", connectFolder)
    document.getElementById("fs-reconnect-btn").addEventListener("click", reconnectFolder)
    document.getElementById("fs-save-now-btn").addEventListener("click", () => {
      writeToConnectedFolder(true)
    })
    document.getElementById("fs-disconnect-btn").addEventListener("click", disconnectFolder)

    document.getElementById("export-csv-btn").addEventListener("click", exportCsv)
    document.getElementById("export-json-btn").addEventListener("click", exportJson)

    const importInput = document.getElementById("import-json-input")
    document.getElementById("import-json-trigger-btn").addEventListener("click", () => {
      importInput.value = ""
      importInput.click()
    })
    importInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0]
      if (file) handleJsonImport(file)
    })

    document.getElementById("seed-sample-btn").addEventListener("click", seedSampleData)
    document.getElementById("clear-all-btn").addEventListener("click", clearAllData)
  }

  // Bootstrap
  function init() {
    loadStateFromLocalStorage()
    bindEvents()
    resetBookingForm()
    renderAll()
    initFolderHandleStatus()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
