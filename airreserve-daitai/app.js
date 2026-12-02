;(() => {
  "use strict"

  const STORAGE_KEY = "airreserve_daitai_v1"
  const FOLDER_FILE_NAME = "airreserve-daitai-data.json"

  const CHANNELS = ["電話", "LINE", "店頭", "メール", "その他"]
  const STATUS_MAP = {
    confirmed: { label: "予約確定", badgeClass: "badge-confirmed" },
    visited: { label: "来店済", badgeClass: "badge-visited" },
    cancelled: { label: "キャンセル", badgeClass: "badge-cancelled" },
  }

  function getTodayStr(offsetDays = 0) {
    const d = new Date()
    d.setDate(d.getDate() + offsetDays)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }

  function createSampleData() {
    const today = getTodayStr(0)
    const tomorrow = getTodayStr(1)
    const dayAfter = getTodayStr(2)
    return {
      version: 1,
      shop: {
        name: "こもれび整体＆リラクゼーション",
        phone: "03-1234-5678",
        hours: "10:00〜20:00（水曜定休）",
        address: "東京都〇〇区△△1-2-3 2F",
      },
      menus: [
        {
          id: "menu-1",
          name: "全身ボディケア 60分",
          category: "整体",
          durationMin: 60,
          price: 6600,
          active: true,
          description: "肩こり・腰痛を中心にした定番の全身施術コース",
        },
        {
          id: "menu-2",
          name: "じっくり整体＋ヘッドスパ 90分",
          category: "整体",
          durationMin: 90,
          price: 9900,
          active: true,
          description: "目の疲れ・首肩の張りまでしっかりほぐす人気コース",
        },
        {
          id: "menu-3",
          name: "クイック肩首ケア 30分",
          category: "ショート",
          durationMin: 30,
          price: 3500,
          active: true,
          description: "スキマ時間におすすめの部位集中コース",
        },
        {
          id: "menu-4",
          name: "アロマオイルトリートメント 75分",
          category: "リラク",
          durationMin: 75,
          price: 8800,
          active: true,
          description: "お好みの精油で全身を流すリラクゼーションコース",
        },
      ],
      customers: [
        {
          id: "cust-1",
          name: "佐藤 健太",
          kana: "サトウ ケンタ",
          phone: "090-1111-2222",
          email: "sato@example.com",
          visitCount: 5,
          favoriteMenu: "全身ボディケア 60分",
          notes: "右肩と腰が張りやすい。圧はやや強め希望。うつ伏せ時は足首にタオル。",
        },
        {
          id: "cust-2",
          name: "鈴木 美咲",
          kana: "スズキ ミサキ",
          phone: "080-3333-4444",
          email: "suzuki@example.com",
          visitCount: 3,
          favoriteMenu: "じっくり整体＋ヘッドスパ 90分",
          notes: "デスクワークによる眼精疲労。ラベンダー系の香りが好み。",
        },
        {
          id: "cust-3",
          name: "高橋 直樹",
          kana: "タカハシ ナオキ",
          phone: "070-5555-6666",
          email: "",
          visitCount: 1,
          favoriteMenu: "クイック肩首ケア 30分",
          notes: "初回は電話予約。平日夕方の来店が多い。",
        },
      ],
      reservations: [
        {
          id: "AR-2026-001",
          date: today,
          startTime: "10:30",
          durationMin: 60,
          menuId: "menu-1",
          menuName: "全身ボディケア 60分",
          price: 6600,
          staff: "田中",
          customerId: "cust-1",
          customerName: "佐藤 健太",
          phone: "090-1111-2222",
          email: "sato@example.com",
          channel: "LINE",
          status: "confirmed",
          memo: "前回と同じく右肩中心で希望",
          createdAt: new Date().toISOString(),
        },
        {
          id: "AR-2026-002",
          date: today,
          startTime: "13:00",
          durationMin: 90,
          menuId: "menu-2",
          menuName: "じっくり整体＋ヘッドスパ 90分",
          price: 9900,
          staff: "山本",
          customerId: "cust-2",
          customerName: "鈴木 美咲",
          phone: "080-3333-4444",
          email: "suzuki@example.com",
          channel: "電話",
          status: "visited",
          memo: "次回予約も検討中",
          createdAt: new Date().toISOString(),
        },
        {
          id: "AR-2026-003",
          date: tomorrow,
          startTime: "17:30",
          durationMin: 30,
          menuId: "menu-3",
          menuName: "クイック肩首ケア 30分",
          price: 3500,
          staff: "指名なし",
          customerId: "cust-3",
          customerName: "高橋 直樹",
          phone: "070-5555-6666",
          email: "",
          channel: "店頭",
          status: "confirmed",
          memo: "仕事帰りのため5分ほど遅れる可能性あり",
          createdAt: new Date().toISOString(),
        },
        {
          id: "AR-2026-004",
          date: dayAfter,
          startTime: "11:00",
          durationMin: 75,
          menuId: "menu-4",
          menuName: "アロマオイルトリートメント 75分",
          price: 8800,
          staff: "山本",
          customerId: "",
          customerName: "伊藤 陽子",
          phone: "090-7777-8888",
          email: "ito@example.com",
          channel: "メール",
          status: "cancelled",
          memo: "体調不良のためキャンセル（来週再予約予定）",
          createdAt: new Date().toISOString(),
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      shop: {
        name: "店舗予約台帳",
        phone: "",
        hours: "",
        address: "",
      },
      menus: [],
      customers: [],
      reservations: [],
    }
  }

  // App state
  let data = loadFromStorage()
  let activeTab = "register"
  let catalogSubTab = "menus" // "menus" | "customers"
  let editingReservationId = null
  let editingMenuId = null
  let editingCustomerId = null
  let lastCreatedReservation = null
  let registerPrefill = null

  // Ledger filters
  let ledgerFilter = {
    datePreset: "all", // "all" | "today" | "tomorrow" | "custom"
    customDate: "",
    status: "all", // "all" | "confirmed" | "visited" | "cancelled"
    keyword: "",
  }

  // Catalog search
  let customerSearch = ""

  // File System Access API state
  let dirHandle = null
  let lastFolderSavedAt = null
  let folderError = ""

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        const sample = createSampleData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sample))
        return sample
      }
      const parsed = JSON.parse(raw)
      return normalizeData(parsed)
    } catch (_err) {
      return createSampleData()
    }
  }

  function normalizeData(raw) {
    const base = createEmptyData()
    if (!raw || typeof raw !== "object") return base
    return {
      version: 1,
      shop: {
        name: String(raw.shop?.name ?? base.shop.name),
        phone: String(raw.shop?.phone ?? ""),
        hours: String(raw.shop?.hours ?? ""),
        address: String(raw.shop?.address ?? ""),
      },
      menus: Array.isArray(raw.menus)
        ? raw.menus.map((m, idx) => ({
            id: String(m.id || `menu-${Date.now()}-${idx}`),
            name: String(m.name || "無題メニュー"),
            category: String(m.category || ""),
            durationMin: Math.max(5, Number(m.durationMin) || 60),
            price: Math.max(0, Number(m.price) || 0),
            active: m.active !== false,
            description: String(m.description || ""),
          }))
        : [],
      customers: Array.isArray(raw.customers)
        ? raw.customers.map((c, idx) => ({
            id: String(c.id || `cust-${Date.now()}-${idx}`),
            name: String(c.name || "名称未設定"),
            kana: String(c.kana || ""),
            phone: String(c.phone || ""),
            email: String(c.email || ""),
            visitCount: Math.max(0, Number(c.visitCount) || 0),
            favoriteMenu: String(c.favoriteMenu || ""),
            notes: String(c.notes || ""),
          }))
        : [],
      reservations: Array.isArray(raw.reservations)
        ? raw.reservations.map((r, idx) => ({
            id: String(r.id || `AR-${Date.now()}-${idx}`),
            date: String(r.date || getTodayStr(0)),
            startTime: String(r.startTime || "10:00"),
            durationMin: Math.max(5, Number(r.durationMin) || 60),
            menuId: String(r.menuId || ""),
            menuName: String(r.menuName || "自由枠メニュー"),
            price: Math.max(0, Number(r.price) || 0),
            staff: String(r.staff || "指名なし"),
            customerId: String(r.customerId || ""),
            customerName: String(r.customerName || "未入力"),
            phone: String(r.phone || ""),
            email: String(r.email || ""),
            channel: String(r.channel || "電話"),
            status: STATUS_MAP[r.status] ? r.status : "confirmed",
            memo: String(r.memo || ""),
            createdAt: String(r.createdAt || new Date().toISOString()),
          }))
        : [],
    }
  }

  async function persistData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch (_err) {
      showToast("ブラウザ保存容量を超過しました。JSONバックアップをご利用ください。")
    }
    if (dirHandle) {
      await writeToFolder()
    }
    renderHeader()
    renderStorageBar()
  }

  async function writeToFolder() {
    if (!dirHandle) return false
    try {
      const fileHandle = await dirHandle.getFileHandle(FOLDER_FILE_NAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(data, null, 2))
      await writable.close()
      lastFolderSavedAt = new Date()
      folderError = ""
      return true
    } catch (err) {
      folderError = `PCフォルダへの保存に失敗しました（${err?.message || "権限エラー"}）`
      return false
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("このブラウザはPCフォルダ自動保存に非対応です（PC版Chrome/Edgeをご利用ください）。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      folderError = ""

      // Check if existing file exists in folder
      let loadedExisting = false
      try {
        const existingHandle = await dirHandle.getFileHandle(FOLDER_FILE_NAME)
        const existingFile = await existingHandle.getFile()
        const text = await existingFile.text()
        const parsed = JSON.parse(text)
        if (
          window.confirm(
            `選択したフォルダ内に既存の「${FOLDER_FILE_NAME}」が見つかりました。\nフォルダ内のデータを読み込みますか？（「キャンセル」を選ぶと現在の画面データでフォルダへ上書き保存します）`,
          )
        ) {
          data = normalizeData(parsed)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
          lastFolderSavedAt = new Date()
          loadedExisting = true
          editingReservationId = null
          editingMenuId = null
          editingCustomerId = null
          showToast("PCフォルダ内のデータを読み込み、自動保存を連携しました。")
        }
      } catch (_notFound) {
        // File does not exist yet
      }

      if (!loadedExisting) {
        const ok = await writeToFolder()
        if (ok) {
          showToast(`PCフォルダ「${dirHandle.name}」と連携し、自動保存を開始しました。`)
        }
      }
      renderAll()
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ連携がキャンセルまたは拒否されました。")
    }
  }

  function disconnectFolder() {
    dirHandle = null
    lastFolderSavedAt = null
    folderError = ""
    showToast("PCフォルダ自動保存の連携を解除しました（ブラウザ内保存は継続されます）。")
    renderAll()
  }

  // Utilities
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function timeToMinutes(hhmm) {
    const parts = String(hhmm || "00:00").split(":")
    const h = Number(parts[0]) || 0
    const m = Number(parts[1]) || 0
    return h * 60 + m
  }

  function minutesToTime(totalMin) {
    const safe = ((totalMin % 1440) + 1440) % 1440
    const h = String(Math.floor(safe / 60)).padStart(2, "0")
    const m = String(safe % 60).padStart(2, "0")
    return `${h}:${m}`
  }

  function getEndTime(startTime, durationMin) {
    return minutesToTime(timeToMinutes(startTime) + (Number(durationMin) || 60))
  }

  function formatYen(amount) {
    return `${Number(amount || 0).toLocaleString("ja-JP")}円`
  }

  function generateReservationId() {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, "0")
    const d = String(now.getDate()).padStart(2, "0")
    const rand = String(Math.floor(100 + Math.random() * 900))
    return `AR-${y}${m}${d}-${rand}`
  }

  function buildReceiptText(r) {
    const endTime = getEndTime(r.startTime, r.durationMin)
    const lines = [
      `【ご予約控え】${data.shop.name}`,
      `予約番号：${r.id}`,
      `お名前：${r.customerName} 様`,
      `日時：${r.date} ${r.startTime}〜${endTime}（${r.durationMin}分）`,
      `メニュー：${r.menuName}（${formatYen(r.price)}）`,
      `担当：${r.staff || "指名なし"}`,
    ]
    if (r.memo) {
      lines.push(`備考：${r.memo}`)
    }
    if (data.shop.phone) {
      lines.push(`お問い合わせ：${data.shop.phone}`)
    }
    if (data.shop.address) {
      lines.push(`場所：${data.shop.address}`)
    }
    lines.push("ご来店をお待ちしております。変更・キャンセルの際はお早めにご連絡ください。")
    return lines.join("\n")
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement("textarea")
        ta.value = text
        ta.style.position = "fixed"
        ta.style.opacity = "0"
        document.body.appendChild(ta)
        ta.select()
        document.execCommand("copy")
        document.body.removeChild(ta)
      }
      showToast(successMsg || "クリップボードにコピーしました。")
    } catch (_err) {
      showToast("コピーに失敗しました。画面の文面を手動で選択してコピーしてください。")
    }
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3200)
  }

  function findOverlaps(date, startTime, durationMin, excludeId = "") {
    const start = timeToMinutes(startTime)
    const end = start + (Number(durationMin) || 60)
    return data.reservations.filter((r) => {
      if (r.id === excludeId) return false
      if (r.status === "cancelled") return false
      if (r.date !== date) return false
      const rStart = timeToMinutes(r.startTime)
      const rEnd = rStart + (Number(r.durationMin) || 60)
      return start < rEnd && rStart < end
    })
  }

  // Rendering
  function renderHeader() {
    const titleEl = document.getElementById("header-shop-name")
    if (titleEl) {
      titleEl.textContent = `${data.shop.name || "店舗予約台帳"} 予約台帳`
    }
    const kpiEl = document.getElementById("header-kpi")
    if (!kpiEl) return
    const today = getTodayStr(0)
    const todayActive = data.reservations.filter(
      (r) => r.date === today && r.status !== "cancelled",
    ).length
    const confirmedCount = data.reservations.filter((r) => r.status === "confirmed").length
    kpiEl.innerHTML = `
      <span class="kpi-pill">本日 <strong>${todayActive}件</strong></span>
      <span class="kpi-pill">確定予約 <strong>${confirmedCount}件</strong></span>
      <span class="kpi-pill">顧客メモ <strong>${data.customers.length}名</strong></span>
    `
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    const supportsFs = typeof window.showDirectoryPicker === "function"
    if (dirHandle) {
      const timeStr = lastFolderSavedAt
        ? lastFolderSavedAt.toLocaleTimeString("ja-JP", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        : "--:--"
      bar.innerHTML = `
        <div class="storage-bar-inner">
          <div class="storage-status">
            <span class="status-dot folder"></span>
            <span><strong>PCフォルダ自動保存中：</strong>${esc(dirHandle.name)} / ${FOLDER_FILE_NAME}（最終保存 ${timeStr}）</span>
            ${folderError ? `<span style="color:var(--danger)">${esc(folderError)}</span>` : ""}
          </div>
          <div class="storage-actions">
            <button type="button" class="btn btn-sm" id="bar-disconnect-folder">フォルダ連携を解除</button>
          </div>
        </div>
      `
      const btn = document.getElementById("bar-disconnect-folder")
      if (btn) btn.addEventListener("click", disconnectFolder)
    } else {
      bar.innerHTML = `
        <div class="storage-bar-inner">
          <div class="storage-status">
            <span class="status-dot local"></span>
            <span>保存先：このブラウザ内（外部送信なし）</span>
          </div>
          <div class="storage-actions">
            ${
              supportsFs
                ? `<button type="button" class="btn btn-sm" id="bar-connect-folder">📁 PCの指定フォルダへ自動保存</button>`
                : `<span>※JSONバックアップは「⚙️ データ管理」から実行できます</span>`
            }
          </div>
        </div>
      `
      const btn = document.getElementById("bar-connect-folder")
      if (btn) btn.addEventListener("click", connectFolder)
    }
  }

  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll("#main-tabs .tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    ;["register", "ledger", "catalog", "data"].forEach((name) => {
      const panel = document.getElementById(`tab-${name}`)
      if (panel) panel.classList.toggle("hidden", name !== tabName)
    })
    renderActiveTab()
  }

  function renderActiveTab() {
    if (activeTab === "register") renderRegisterTab()
    else if (activeTab === "ledger") renderLedgerTab()
    else if (activeTab === "catalog") renderCatalogTab()
    else if (activeTab === "data") renderDataTab()
  }

  // Tab 1: Reservation Register
  function renderRegisterTab() {
    const container = document.getElementById("tab-register")
    if (!container) return

    const activeMenus = data.menus.filter((m) => m.active)
    const defaultMenu = activeMenus[0] || data.menus[0] || null
    const pre = registerPrefill || {}
    const initDate = pre.date || getTodayStr(0)
    const initTime = pre.startTime || "11:00"
    const initMenuId = pre.menuId || (defaultMenu ? defaultMenu.id : "")
    const selectedMenu = data.menus.find((m) => m.id === initMenuId) || defaultMenu
    const initMenuName = pre.menuName || (selectedMenu ? selectedMenu.name : "自由枠メニュー")
    const initDuration = pre.durationMin || (selectedMenu ? selectedMenu.durationMin : 60)
    const initPrice = pre.price !== undefined ? pre.price : selectedMenu ? selectedMenu.price : 0

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📝 自由受付タイプ 予約登録（代理入力／デモ）</h2>
              <p class="card-subtitle">電話・LINE・店頭で受けた予約を任意の開始時間・所要時間で登録できます。</p>
            </div>
          </div>

          <form id="register-form">
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label" for="reg-customer-pick">既存顧客メモから呼び出す（任意）</label>
                <select id="reg-customer-pick">
                  <option value="">-- 新規入力／顧客メモから選択 --</option>
                  ${data.customers
                    .map(
                      (c) =>
                        `<option value="${esc(c.id)}" ${pre.customerId === c.id ? "selected" : ""}>${esc(c.name)}${c.phone ? `（${esc(c.phone)}）` : ""}</option>`,
                    )
                    .join("")}
                </select>
                <span class="help-text">選ぶと名前・電話・メールが自動入力され、顧客メモも下に表示されます。</span>
              </div>

              <div id="reg-customer-note-preview" class="form-group full hidden"></div>

              <div class="form-group">
                <label class="form-label" for="reg-name">お客様名<span class="required-mark">*</span></label>
                <input type="text" id="reg-name" required placeholder="例：山田 花子" value="${esc(pre.customerName || "")}" />
              </div>

              <div class="form-group">
                <label class="form-label" for="reg-phone">電話番号</label>
                <input type="tel" id="reg-phone" placeholder="例：090-1234-5678" value="${esc(pre.phone || "")}" />
              </div>

              <div class="form-group">
                <label class="form-label" for="reg-email">メールアドレス</label>
                <input type="email" id="reg-email" placeholder="例：yamada@example.com" value="${esc(pre.email || "")}" />
              </div>

              <div class="form-group">
                <label class="form-label" for="reg-channel">受付経路</label>
                <select id="reg-channel">
                  ${CHANNELS.map(
                    (ch) =>
                      `<option value="${esc(ch)}" ${pre.channel === ch ? "selected" : ""}>${esc(ch)}</option>`,
                  ).join("")}
                </select>
              </div>

              <div class="form-group full">
                <label class="form-label" for="reg-menu-select">登録メニューから選ぶ（任意）</label>
                <select id="reg-menu-select">
                  <option value="">-- 自由入力（カスタムメニュー） --</option>
                  ${data.menus
                    .map(
                      (m) =>
                        `<option value="${esc(m.id)}" ${m.id === initMenuId ? "selected" : ""}>${esc(m.name)}（${m.durationMin}分 / ${formatYen(m.price)}）${m.active ? "" : " [非公開]"}</option>`,
                    )
                    .join("")}
                </select>
              </div>

              <div class="form-group full">
                <label class="form-label" for="reg-menu-name">メニュー名<span class="required-mark">*</span></label>
                <input type="text" id="reg-menu-name" required value="${esc(initMenuName)}" placeholder="例：全身ボディケア 60分" />
              </div>

              <div class="form-group">
                <label class="form-label" for="reg-date">予約日<span class="required-mark">*</span></label>
                <input type="date" id="reg-date" required value="${esc(initDate)}" />
              </div>

              <div class="form-group">
                <label class="form-label" for="reg-start">開始時刻（自由枠）<span class="required-mark">*</span></label>
                <input type="time" id="reg-start" required step="300" value="${esc(initTime)}" />
              </div>

              <div class="form-group">
                <label class="form-label" for="reg-duration">所要時間（分）<span class="required-mark">*</span></label>
                <input type="number" id="reg-duration" required min="5" max="600" step="5" value="${esc(initDuration)}" />
                <span class="help-text" id="reg-endtime-preview">終了予定：${getEndTime(initTime, initDuration)}</span>
              </div>

              <div class="form-group">
                <label class="form-label" for="reg-price">料金（税込・円）</label>
                <input type="number" id="reg-price" min="0" step="100" value="${esc(initPrice)}" />
              </div>

              <div class="form-group full">
                <label class="form-label" for="reg-staff">担当スタッフ・席／リソース</label>
                <input type="text" id="reg-staff" placeholder="例：田中／指名なし／個室A" value="${esc(pre.staff || "指名なし")}" />
              </div>

              <div class="form-group full">
                <label class="form-label" for="reg-memo">ご要望・店舗メモ</label>
                <textarea id="reg-memo" placeholder="例：肩こり中心で希望、初回カウンセリングあり">${esc(pre.memo || "")}</textarea>
              </div>

              <div class="form-group full">
                <label style="display:flex;align-items:center;gap:6px;font-size:0.84rem;cursor:pointer;">
                  <input type="checkbox" id="reg-save-customer" checked style="width:auto;" />
                  <span>新規のお客様の場合、顧客メモ一覧にも自動追加する</span>
                </label>
              </div>
            </div>

            <div id="reg-overlap-warning" class="alert-box alert-warning hidden" style="margin-top:12px;"></div>

            <div class="btn-row" style="margin-top:14px;">
              <button type="submit" class="btn btn-primary">✅ この内容で予約を登録する</button>
              <button type="button" class="btn" id="reg-reset-form">入力をクリア</button>
            </div>
          </form>
        </div>

        <div>
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">📋 登録完了・予約控えコピー</h2>
                <p class="card-subtitle">登録後、そのままLINEやメールへ貼り付けてお客様へ送れます。</p>
              </div>
            </div>
            ${
              lastCreatedReservation
                ? `
                  <div class="alert-box alert-success">
                    <strong>予約を登録しました！</strong>（予約番号：${esc(lastCreatedReservation.id)}）
                  </div>
                  <div class="receipt-preview" id="receipt-preview-box">${esc(buildReceiptText(lastCreatedReservation))}</div>
                  <div class="btn-row">
                    <button type="button" class="btn btn-teal" id="btn-copy-last-receipt">📋 予約控えをコピー</button>
                    <button type="button" class="btn" id="btn-jump-ledger">📅 予約台帳で確認する</button>
                  </div>
                `
                : `
                  <div class="empty-state">
                    左のフォームから予約を登録すると、ここに<strong>お客様送付用の予約控え文面</strong>が自動生成されます。<br />
                    1クリックでコピーしてLINE・メールへそのまま返信できます。
                  </div>
                `
            }
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">📅 選択日の予約状況（空き確認）</h2>
                <p class="card-subtitle" id="day-schedule-subtitle">${esc(initDate)} の予約一覧</p>
              </div>
            </div>
            <div id="day-schedule-list"></div>
          </div>
        </div>
      </div>
    `

    // Clear prefill after rendering once
    registerPrefill = null

    // Bind interactive behaviors
    const custPick = document.getElementById("reg-customer-pick")
    const custNotePreview = document.getElementById("reg-customer-note-preview")
    const menuSelect = document.getElementById("reg-menu-select")
    const dateInput = document.getElementById("reg-date")
    const startInput = document.getElementById("reg-start")
    const durInput = document.getElementById("reg-duration")
    const endPreview = document.getElementById("reg-endtime-preview")
    const overlapBox = document.getElementById("reg-overlap-warning")

    function updateCustomerPreview(custId) {
      const cust = data.customers.find((c) => c.id === custId)
      if (cust && cust.notes) {
        custNotePreview.classList.remove("hidden")
        custNotePreview.innerHTML = `<div class="alert-box alert-info" style="margin:0;"><strong>顧客メモ（${esc(cust.name)}／来店${cust.visitCount}回）：</strong>${esc(cust.notes)}</div>`
      } else {
        custNotePreview.classList.add("hidden")
        custNotePreview.innerHTML = ""
      }
    }

    function updateTimeAndSchedule() {
      const d = dateInput.value
      const s = startInput.value
      const dur = Number(durInput.value) || 60
      endPreview.textContent = `終了予定：${getEndTime(s, dur)}`

      const overlaps = findOverlaps(d, s, dur)
      if (overlaps.length > 0) {
        overlapBox.classList.remove("hidden")
        overlapBox.innerHTML = `<strong>時間帯の重複注意（${overlaps.length}件）：</strong>${overlaps
          .map(
            (o) =>
              `${esc(o.startTime)}〜${getEndTime(o.startTime, o.durationMin)} ${esc(o.customerName)}様（${esc(o.staff)}）`,
          )
          .join(" / ")} ※複数スタッフ・複数席で対応可能ならこのまま登録できます。`
      } else {
        overlapBox.classList.add("hidden")
        overlapBox.innerHTML = ""
      }

      const subtitle = document.getElementById("day-schedule-subtitle")
      const listEl = document.getElementById("day-schedule-list")
      if (subtitle) subtitle.textContent = `${d || "日付未選択"} の予約一覧`
      if (listEl) {
        const sameDay = data.reservations
          .filter((r) => r.date === d && r.status !== "cancelled")
          .sort((a, b) => a.startTime.localeCompare(b.startTime))
        if (sameDay.length === 0) {
          listEl.innerHTML = `<div class="empty-state">この日の有効な予約はまだありません（全時間帯あいています）。</div>`
        } else {
          listEl.innerHTML = `<div class="item-list">${sameDay
            .map(
              (r) => `
              <div class="item-card" style="padding:10px 12px;">
                <div class="item-title-row">
                  <span class="item-datetime">${esc(r.startTime)}〜${getEndTime(r.startTime, r.durationMin)}</span>
                  <span class="badge ${STATUS_MAP[r.status].badgeClass}">${STATUS_MAP[r.status].label}</span>
                  <span><strong>${esc(r.customerName)}</strong> 様</span>
                </div>
                <div class="item-meta" style="margin-bottom:0;margin-top:4px;">
                  <span>${esc(r.menuName)}</span>
                  <span>担当：${esc(r.staff)}</span>
                </div>
              </div>
            `,
            )
            .join("")}</div>`
        }
      }
    }

    if (custPick.value) updateCustomerPreview(custPick.value)
    updateTimeAndSchedule()

    custPick.addEventListener("change", () => {
      const cust = data.customers.find((c) => c.id === custPick.value)
      if (cust) {
        document.getElementById("reg-name").value = cust.name
        document.getElementById("reg-phone").value = cust.phone
        document.getElementById("reg-email").value = cust.email
        if (cust.favoriteMenu) {
          const fav = data.menus.find((m) => m.name === cust.favoriteMenu)
          if (fav) {
            menuSelect.value = fav.id
            document.getElementById("reg-menu-name").value = fav.name
            durInput.value = fav.durationMin
            document.getElementById("reg-price").value = fav.price
            updateTimeAndSchedule()
          }
        }
      }
      updateCustomerPreview(custPick.value)
    })

    menuSelect.addEventListener("change", () => {
      const m = data.menus.find((x) => x.id === menuSelect.value)
      if (m) {
        document.getElementById("reg-menu-name").value = m.name
        durInput.value = m.durationMin
        document.getElementById("reg-price").value = m.price
        updateTimeAndSchedule()
      }
    })

    dateInput.addEventListener("change", updateTimeAndSchedule)
    startInput.addEventListener("change", updateTimeAndSchedule)
    durInput.addEventListener("input", updateTimeAndSchedule)

    document.getElementById("reg-reset-form").addEventListener("click", () => {
      registerPrefill = null
      renderRegisterTab()
    })

    const copyLastBtn = document.getElementById("btn-copy-last-receipt")
    if (copyLastBtn) {
      copyLastBtn.addEventListener("click", () => {
        if (lastCreatedReservation) {
          copyText(buildReceiptText(lastCreatedReservation), "予約控えをコピーしました！")
        }
      })
    }

    const jumpLedgerBtn = document.getElementById("btn-jump-ledger")
    if (jumpLedgerBtn) {
      jumpLedgerBtn.addEventListener("click", () => {
        ledgerFilter.datePreset = "all"
        ledgerFilter.status = "all"
        ledgerFilter.keyword = ""
        switchTab("ledger")
      })
    }

    document.getElementById("register-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const customerName = document.getElementById("reg-name").value.trim()
      const menuName = document.getElementById("reg-menu-name").value.trim()
      const date = dateInput.value
      const startTime = startInput.value
      const durationMin = Math.max(5, Number(durInput.value) || 60)
      const price = Math.max(0, Number(document.getElementById("reg-price").value) || 0)
      const phone = document.getElementById("reg-phone").value.trim()
      const email = document.getElementById("reg-email").value.trim()
      const staff = document.getElementById("reg-staff").value.trim() || "指名なし"
      const channel = document.getElementById("reg-channel").value
      const memo = document.getElementById("reg-memo").value.trim()
      const saveCustomer = document.getElementById("reg-save-customer").checked

      if (!customerName || !menuName || !date || !startTime) {
        showToast("必須項目を入力してください。")
        return
      }

      let customerId = custPick.value || ""
      if (!customerId && saveCustomer) {
        const existing = data.customers.find(
          (c) => c.name === customerName && (!phone || c.phone === phone),
        )
        if (existing) {
          customerId = existing.id
        } else {
          const newCust = {
            id: `cust-${Date.now()}`,
            name: customerName,
            kana: "",
            phone,
            email,
            visitCount: 0,
            favoriteMenu: menuName,
            notes: memo ? `初回予約時メモ：${memo}` : "",
          }
          data.customers.unshift(newCust)
          customerId = newCust.id
        }
      }

      const newRes = {
        id: generateReservationId(),
        date,
        startTime,
        durationMin,
        menuId: menuSelect.value || "",
        menuName,
        price,
        staff,
        customerId,
        customerName,
        phone,
        email,
        channel,
        status: "confirmed",
        memo,
        createdAt: new Date().toISOString(),
      }

      data.reservations.unshift(newRes)
      lastCreatedReservation = newRes
      await persistData()
      showToast(`予約を登録しました（${newRes.id}）`)
      renderRegisterTab()
    })
  }

  // Tab 2: Reservation Ledger
  function getFilteredReservations() {
    const today = getTodayStr(0)
    const tomorrow = getTodayStr(1)
    const kw = ledgerFilter.keyword.trim().toLowerCase()

    return data.reservations
      .filter((r) => {
        if (ledgerFilter.datePreset === "today" && r.date !== today) return false
        if (ledgerFilter.datePreset === "tomorrow" && r.date !== tomorrow) return false
        if (
          ledgerFilter.datePreset === "custom" &&
          ledgerFilter.customDate &&
          r.date !== ledgerFilter.customDate
        ) {
          return false
        }
        if (ledgerFilter.status !== "all" && r.status !== ledgerFilter.status) return false
        if (kw) {
          const hay =
            `${r.id} ${r.customerName} ${r.phone} ${r.email} ${r.menuName} ${r.staff} ${r.memo} ${r.channel}`.toLowerCase()
          if (!hay.includes(kw)) return false
        }
        return true
      })
      .sort((a, b) => {
        const cmp = a.date.localeCompare(b.date)
        if (cmp !== 0) return cmp
        return a.startTime.localeCompare(b.startTime)
      })
  }

  function renderLedgerTab() {
    const container = document.getElementById("tab-ledger")
    if (!container) return

    const list = getFilteredReservations()
    const confirmedCount = list.filter((r) => r.status === "confirmed").length
    const visitedCount = list.filter((r) => r.status === "visited").length
    const cancelledCount = list.filter((r) => r.status === "cancelled").length
    const expectedSales = list
      .filter((r) => r.status !== "cancelled")
      .reduce((sum, r) => sum + (Number(r.price) || 0), 0)

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">📅 予約台帳（絞り込み・全項目編集・ステータス管理）</h2>
            <p class="card-subtitle">日付・状態・キーワードで絞り込み、全項目の編集やキャンセル・控えコピーが行えます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="ledger-add-btn">＋ 新規予約を登録</button>
        </div>

        <div class="filter-bar">
          <div class="form-group">
            <label class="form-label" for="flt-date-preset">日付絞り込み</label>
            <select id="flt-date-preset">
              <option value="all" ${ledgerFilter.datePreset === "all" ? "selected" : ""}>全期間</option>
              <option value="today" ${ledgerFilter.datePreset === "today" ? "selected" : ""}>本日（${getTodayStr(0)}）</option>
              <option value="tomorrow" ${ledgerFilter.datePreset === "tomorrow" ? "selected" : ""}>明日（${getTodayStr(1)}）</option>
              <option value="custom" ${ledgerFilter.datePreset === "custom" ? "selected" : ""}>日付を指定</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="flt-custom-date">指定日</label>
            <input type="date" id="flt-custom-date" value="${esc(ledgerFilter.customDate || getTodayStr(0))}" ${ledgerFilter.datePreset === "custom" ? "" : "disabled"} />
          </div>

          <div class="form-group">
            <label class="form-label" for="flt-status">状態</label>
            <select id="flt-status">
              <option value="all" ${ledgerFilter.status === "all" ? "selected" : ""}>すべて</option>
              <option value="confirmed" ${ledgerFilter.status === "confirmed" ? "selected" : ""}>予約確定</option>
              <option value="visited" ${ledgerFilter.status === "visited" ? "selected" : ""}>来店済</option>
              <option value="cancelled" ${ledgerFilter.status === "cancelled" ? "selected" : ""}>キャンセル</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="flt-keyword">キーワード検索</label>
            <input type="search" id="flt-keyword" placeholder="氏名・電話・メニュー・メモ" value="${esc(ledgerFilter.keyword)}" />
          </div>
        </div>

        <div class="summary-strip">
          <div class="summary-box">
            <div class="summary-label">表示中の予約確定</div>
            <div class="summary-value">${confirmedCount}件</div>
          </div>
          <div class="summary-box">
            <div class="summary-label">来店済</div>
            <div class="summary-value">${visitedCount}件</div>
          </div>
          <div class="summary-box">
            <div class="summary-label">キャンセル</div>
            <div class="summary-value">${cancelledCount}件</div>
          </div>
          <div class="summary-box">
            <div class="summary-label">有効予約 売上見込</div>
            <div class="summary-value">${formatYen(expectedSales)}</div>
          </div>
        </div>

        <div class="item-list" id="ledger-list">
          ${
            list.length === 0
              ? `<div class="empty-state">条件に一致する予約はありません。<br />絞り込み条件を変更するか、「📝 予約登録」から新しく追加してください。</div>`
              : list.map((r) => renderReservationCard(r)).join("")
          }
        </div>
      </div>
    `

    // Filter bindings
    document.getElementById("ledger-add-btn").addEventListener("click", () => switchTab("register"))
    document.getElementById("flt-date-preset").addEventListener("change", (e) => {
      ledgerFilter.datePreset = e.target.value
      if (ledgerFilter.datePreset === "custom" && !ledgerFilter.customDate) {
        ledgerFilter.customDate = getTodayStr(0)
      }
      renderLedgerTab()
    })
    document.getElementById("flt-custom-date").addEventListener("change", (e) => {
      ledgerFilter.customDate = e.target.value
      renderLedgerTab()
    })
    document.getElementById("flt-status").addEventListener("change", (e) => {
      ledgerFilter.status = e.target.value
      renderLedgerTab()
    })
    document.getElementById("flt-keyword").addEventListener("input", (e) => {
      ledgerFilter.keyword = e.target.value
      renderLedgerTab()
    })

    // Action bindings via delegation
    const ledgerListEl = document.getElementById("ledger-list")
    ledgerListEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      const target = data.reservations.find((r) => r.id === id)
      if (!target) return

      if (action === "copy") {
        copyText(buildReceiptText(target), "予約控えをコピーしました！")
      } else if (action === "edit") {
        editingReservationId = id
        renderLedgerTab()
      } else if (action === "cancel-edit") {
        editingReservationId = null
        renderLedgerTab()
      } else if (action === "mark-visited") {
        target.status = "visited"
        if (target.customerId) {
          const cust = data.customers.find((c) => c.id === target.customerId)
          if (cust) cust.visitCount = (Number(cust.visitCount) || 0) + 1
        }
        await persistData()
        showToast(`${target.customerName}様を「来店済」に更新しました。`)
        renderLedgerTab()
      } else if (action === "mark-confirmed") {
        target.status = "confirmed"
        await persistData()
        showToast(`${target.customerName}様を「予約確定」に戻しました。`)
        renderLedgerTab()
      } else if (action === "cancel-res") {
        if (
          !window.confirm(
            `以下の予約をキャンセル状態に変更しますか？\n\n日時：${target.date} ${target.startTime}\nお名前：${target.customerName} 様\nメニュー：${target.menuName}`,
          )
        ) {
          return
        }
        target.status = "cancelled"
        await persistData()
        showToast(`${target.customerName}様の予約をキャンセルしました。`)
        renderLedgerTab()
      } else if (action === "delete-res") {
        if (
          !window.confirm(
            `以下の予約データを台帳から完全に削除しますか？（元に戻せません）\n\n予約番号：${target.id}\nお名前：${target.customerName} 様`,
          )
        ) {
          return
        }
        data.reservations = data.reservations.filter((r) => r.id !== id)
        if (editingReservationId === id) editingReservationId = null
        if (lastCreatedReservation && lastCreatedReservation.id === id)
          lastCreatedReservation = null
        await persistData()
        showToast("予約データを削除しました。")
        renderLedgerTab()
      }
    })

    // Save edit form
    const editForm = document.getElementById("res-edit-form")
    if (editForm) {
      editForm.addEventListener("submit", async (e) => {
        e.preventDefault()
        const id = editForm.dataset.id
        const target = data.reservations.find((r) => r.id === id)
        if (!target) return

        target.date = editForm.querySelector("[name='date']").value
        target.startTime = editForm.querySelector("[name='startTime']").value
        target.durationMin = Math.max(
          5,
          Number(editForm.querySelector("[name='durationMin']").value) || 60,
        )
        target.menuName =
          editForm.querySelector("[name='menuName']").value.trim() || "自由枠メニュー"
        target.price = Math.max(0, Number(editForm.querySelector("[name='price']").value) || 0)
        target.staff = editForm.querySelector("[name='staff']").value.trim() || "指名なし"
        target.customerName =
          editForm.querySelector("[name='customerName']").value.trim() || "未入力"
        target.phone = editForm.querySelector("[name='phone']").value.trim()
        target.email = editForm.querySelector("[name='email']").value.trim()
        target.channel = editForm.querySelector("[name='channel']").value
        target.status = editForm.querySelector("[name='status']").value
        target.memo = editForm.querySelector("[name='memo']").value.trim()

        editingReservationId = null
        await persistData()
        showToast("予約の全項目を更新しました。")
        renderLedgerTab()
      })
    }
  }

  function renderReservationCard(r) {
    const st = STATUS_MAP[r.status] || STATUS_MAP.confirmed
    const endTime = getEndTime(r.startTime, r.durationMin)

    if (editingReservationId === r.id) {
      return `
        <div class="item-card is-editing">
          <form id="res-edit-form" data-id="${esc(r.id)}">
            <div class="card-header" style="margin-bottom:10px;padding-bottom:8px;">
              <strong>✏️ 予約の全項目編集（${esc(r.id)}）</strong>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">予約日</label>
                <input type="date" name="date" required value="${esc(r.date)}" />
              </div>
              <div class="form-group">
                <label class="form-label">開始時刻</label>
                <input type="time" name="startTime" required value="${esc(r.startTime)}" />
              </div>
              <div class="form-group">
                <label class="form-label">所要時間（分）</label>
                <input type="number" name="durationMin" required min="5" max="600" step="5" value="${esc(r.durationMin)}" />
              </div>
              <div class="form-group">
                <label class="form-label">料金（円）</label>
                <input type="number" name="price" min="0" step="100" value="${esc(r.price)}" />
              </div>
              <div class="form-group full">
                <label class="form-label">メニュー名</label>
                <input type="text" name="menuName" required value="${esc(r.menuName)}" />
              </div>
              <div class="form-group">
                <label class="form-label">お客様名</label>
                <input type="text" name="customerName" required value="${esc(r.customerName)}" />
              </div>
              <div class="form-group">
                <label class="form-label">電話番号</label>
                <input type="tel" name="phone" value="${esc(r.phone)}" />
              </div>
              <div class="form-group">
                <label class="form-label">メールアドレス</label>
                <input type="email" name="email" value="${esc(r.email)}" />
              </div>
              <div class="form-group">
                <label class="form-label">担当スタッフ・席</label>
                <input type="text" name="staff" value="${esc(r.staff)}" />
              </div>
              <div class="form-group">
                <label class="form-label">受付経路</label>
                <select name="channel">
                  ${CHANNELS.map(
                    (ch) =>
                      `<option value="${esc(ch)}" ${r.channel === ch ? "selected" : ""}>${esc(ch)}</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">状態</label>
                <select name="status">
                  <option value="confirmed" ${r.status === "confirmed" ? "selected" : ""}>予約確定</option>
                  <option value="visited" ${r.status === "visited" ? "selected" : ""}>来店済</option>
                  <option value="cancelled" ${r.status === "cancelled" ? "selected" : ""}>キャンセル</option>
                </select>
              </div>
              <div class="form-group full">
                <label class="form-label">ご要望・メモ</label>
                <textarea name="memo">${esc(r.memo)}</textarea>
              </div>
            </div>
            <div class="btn-row" style="margin-top:12px;">
              <button type="submit" class="btn btn-primary btn-sm">💾 変更を保存</button>
              <button type="button" class="btn btn-sm" data-action="cancel-edit" data-id="${esc(r.id)}">キャンセル</button>
            </div>
          </form>
        </div>
      `
    }

    return `
      <div class="item-card ${r.status === "cancelled" ? "is-cancelled" : ""}">
        <div class="item-top">
          <div class="item-title-row">
            <span class="badge ${st.badgeClass}">${st.label}</span>
            <span class="item-datetime">${esc(r.date)} ${esc(r.startTime)}〜${endTime}（${r.durationMin}分）</span>
            <span class="badge badge-tag">${esc(r.channel)}</span>
          </div>
          <span style="font-size:0.78rem;color:var(--text-muted);">${esc(r.id)}</span>
        </div>

        <div class="item-meta">
          <span>お客様：<strong>${esc(r.customerName)}</strong> 様</span>
          <span>メニュー：<strong>${esc(r.menuName)}</strong>（${formatYen(r.price)}）</span>
          <span>担当：${esc(r.staff)}</span>
          ${r.phone ? `<span>TEL：${esc(r.phone)}</span>` : ""}
          ${r.email ? `<span>Email：${esc(r.email)}</span>` : ""}
        </div>

        ${r.memo ? `<div class="item-memo">${esc(r.memo)}</div>` : ""}

        <div class="btn-row">
          ${
            r.status === "confirmed"
              ? `<button type="button" class="btn btn-teal btn-sm" data-action="mark-visited" data-id="${esc(r.id)}">✅ 来店済にする</button>`
              : `<button type="button" class="btn btn-sm" data-action="mark-confirmed" data-id="${esc(r.id)}">↩ 確定に戻す</button>`
          }
          <button type="button" class="btn btn-sm" data-action="copy" data-id="${esc(r.id)}">📋 控えコピー</button>
          <button type="button" class="btn btn-sm" data-action="edit" data-id="${esc(r.id)}">✏️ 編集</button>
          ${
            r.status !== "cancelled"
              ? `<button type="button" class="btn btn-warning btn-sm" data-action="cancel-res" data-id="${esc(r.id)}">🚫 キャンセル</button>`
              : ""
          }
          <button type="button" class="btn btn-danger btn-sm" data-action="delete-res" data-id="${esc(r.id)}">🗑️ 削除</button>
        </div>
      </div>
    `
  }

  // Tab 3: Menus & Customer Memos
  function renderCatalogTab() {
    const container = document.getElementById("tab-catalog")
    if (!container) return

    container.innerHTML = `
      <div class="sub-tabs" role="tablist">
        <button type="button" class="sub-tab-btn ${catalogSubTab === "menus" ? "active" : ""}" data-subtab="menus">
          🏷️ メニュー管理（${data.menus.length}件）
        </button>
        <button type="button" class="sub-tab-btn ${catalogSubTab === "customers" ? "active" : ""}" data-subtab="customers">
          👤 顧客メモ管理（${data.customers.length}名）
        </button>
      </div>
      <div id="catalog-body"></div>
    `

    container.querySelectorAll(".sub-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        catalogSubTab = btn.dataset.subtab
        renderCatalogTab()
      })
    })

    if (catalogSubTab === "menus") {
      renderMenusSection(document.getElementById("catalog-body"))
    } else {
      renderCustomersSection(document.getElementById("catalog-body"))
    }
  }

  function renderMenusSection(host) {
    host.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">＋ 新規メニューを追加</h2>
              <p class="card-subtitle">ここで追加したメニューは「📝 予約登録」のプルダウンに即時反映されます。</p>
            </div>
          </div>
          <form id="menu-add-form">
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label" for="m-name">メニュー名<span class="required-mark">*</span></label>
                <input type="text" id="m-name" required placeholder="例：骨盤矯正コース 45分" />
              </div>
              <div class="form-group">
                <label class="form-label" for="m-cat">カテゴリ</label>
                <input type="text" id="m-cat" placeholder="例：整体／リラク" />
              </div>
              <div class="form-group">
                <label class="form-label" for="m-active">公開状態</label>
                <select id="m-active">
                  <option value="true" selected>公開（標準）</option>
                  <option value="false">非公開（裏メニュー等）</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="m-dur">所要時間（分）<span class="required-mark">*</span></label>
                <input type="number" id="m-dur" required min="5" max="600" step="5" value="60" />
              </div>
              <div class="form-group">
                <label class="form-label" for="m-price">料金（税込・円）<span class="required-mark">*</span></label>
                <input type="number" id="m-price" required min="0" step="100" value="6000" />
              </div>
              <div class="form-group full">
                <label class="form-label" for="m-desc">説明メモ</label>
                <textarea id="m-desc" placeholder="例：初回カウンセリング込み"></textarea>
              </div>
            </div>
            <div class="btn-row" style="margin-top:12px;">
              <button type="submit" class="btn btn-primary">✅ メニューを追加</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">登録済みメニュー一覧（${data.menus.length}件）</h2>
              <p class="card-subtitle">全項目の編集・削除が行えます。</p>
            </div>
          </div>
          <div class="item-list" id="menu-list">
            ${
              data.menus.length === 0
                ? `<div class="empty-state">登録済みのメニューはまだありません。左のフォームから追加してください。</div>`
                : data.menus.map((m) => renderMenuCard(m)).join("")
            }
          </div>
        </div>
      </div>
    `

    document.getElementById("menu-add-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("m-name").value.trim()
      if (!name) return
      const newMenu = {
        id: `menu-${Date.now()}`,
        name,
        category: document.getElementById("m-cat").value.trim(),
        durationMin: Math.max(5, Number(document.getElementById("m-dur").value) || 60),
        price: Math.max(0, Number(document.getElementById("m-price").value) || 0),
        active: document.getElementById("m-active").value === "true",
        description: document.getElementById("m-desc").value.trim(),
      }
      data.menus.push(newMenu)
      await persistData()
      showToast(`メニュー「${name}」を追加しました。`)
      renderCatalogTab()
    })

    const menuListEl = document.getElementById("menu-list")
    menuListEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      const target = data.menus.find((m) => m.id === id)
      if (!target) return

      if (action === "edit-menu") {
        editingMenuId = id
        renderCatalogTab()
      } else if (action === "cancel-menu-edit") {
        editingMenuId = null
        renderCatalogTab()
      } else if (action === "delete-menu") {
        if (
          !window.confirm(
            `メニュー「${target.name}」を削除しますか？（過去の予約履歴の文字は消えません）`,
          )
        ) {
          return
        }
        data.menus = data.menus.filter((m) => m.id !== id)
        if (editingMenuId === id) editingMenuId = null
        await persistData()
        showToast(`メニュー「${target.name}」を削除しました。`)
        renderCatalogTab()
      }
    })

    const editForm = document.getElementById("menu-edit-form")
    if (editForm) {
      editForm.addEventListener("submit", async (e) => {
        e.preventDefault()
        const id = editForm.dataset.id
        const target = data.menus.find((m) => m.id === id)
        if (!target) return
        target.name = editForm.querySelector("[name='name']").value.trim() || "無題メニュー"
        target.category = editForm.querySelector("[name='category']").value.trim()
        target.durationMin = Math.max(
          5,
          Number(editForm.querySelector("[name='durationMin']").value) || 60,
        )
        target.price = Math.max(0, Number(editForm.querySelector("[name='price']").value) || 0)
        target.active = editForm.querySelector("[name='active']").value === "true"
        target.description = editForm.querySelector("[name='description']").value.trim()
        editingMenuId = null
        await persistData()
        showToast("メニューを更新しました。")
        renderCatalogTab()
      })
    }
  }

  function renderMenuCard(m) {
    if (editingMenuId === m.id) {
      return `
        <div class="item-card is-editing">
          <form id="menu-edit-form" data-id="${esc(m.id)}">
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label">メニュー名</label>
                <input type="text" name="name" required value="${esc(m.name)}" />
              </div>
              <div class="form-group">
                <label class="form-label">カテゴリ</label>
                <input type="text" name="category" value="${esc(m.category)}" />
              </div>
              <div class="form-group">
                <label class="form-label">公開状態</label>
                <select name="active">
                  <option value="true" ${m.active ? "selected" : ""}>公開</option>
                  <option value="false" ${!m.active ? "selected" : ""}>非公開</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">所要時間（分）</label>
                <input type="number" name="durationMin" required min="5" max="600" step="5" value="${esc(m.durationMin)}" />
              </div>
              <div class="form-group">
                <label class="form-label">料金（円）</label>
                <input type="number" name="price" required min="0" step="100" value="${esc(m.price)}" />
              </div>
              <div class="form-group full">
                <label class="form-label">説明メモ</label>
                <textarea name="description">${esc(m.description)}</textarea>
              </div>
            </div>
            <div class="btn-row" style="margin-top:10px;">
              <button type="submit" class="btn btn-primary btn-sm">💾 保存</button>
              <button type="button" class="btn btn-sm" data-action="cancel-menu-edit" data-id="${esc(m.id)}">キャンセル</button>
            </div>
          </form>
        </div>
      `
    }

    return `
      <div class="item-card">
        <div class="item-top">
          <div class="item-title-row">
            <strong>${esc(m.name)}</strong>
            ${m.category ? `<span class="badge badge-tag">${esc(m.category)}</span>` : ""}
            <span class="badge ${m.active ? "badge-visited" : "badge-cancelled"}">${m.active ? "公開" : "非公開"}</span>
          </div>
          <strong>${formatYen(m.price)}</strong>
        </div>
        <div class="item-meta">
          <span>所要時間：${m.durationMin}分</span>
        </div>
        ${m.description ? `<div class="item-memo">${esc(m.description)}</div>` : ""}
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-action="edit-menu" data-id="${esc(m.id)}">✏️ 編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="delete-menu" data-id="${esc(m.id)}">🗑️ 削除</button>
        </div>
      </div>
    `
  }

  function renderCustomersSection(host) {
    const kw = customerSearch.trim().toLowerCase()
    const filtered = data.customers.filter((c) => {
      if (!kw) return true
      return `${c.name} ${c.kana} ${c.phone} ${c.email} ${c.favoriteMenu} ${c.notes}`
        .toLowerCase()
        .includes(kw)
    })

    host.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">＋ 新規顧客メモを登録</h2>
              <p class="card-subtitle">好み・注意点・アレルギー・前回メニュー等をカルテ代わりに記録できます。</p>
            </div>
          </div>
          <form id="cust-add-form">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="c-name">お客様名<span class="required-mark">*</span></label>
                <input type="text" id="c-name" required placeholder="例：田中 太郎" />
              </div>
              <div class="form-group">
                <label class="form-label" for="c-kana">フリガナ</label>
                <input type="text" id="c-kana" placeholder="例：タナカ タロウ" />
              </div>
              <div class="form-group">
                <label class="form-label" for="c-phone">電話番号</label>
                <input type="tel" id="c-phone" placeholder="例：090-0000-0000" />
              </div>
              <div class="form-group">
                <label class="form-label" for="c-email">メールアドレス</label>
                <input type="email" id="c-email" placeholder="例：tanaka@example.com" />
              </div>
              <div class="form-group">
                <label class="form-label" for="c-visits">来店回数</label>
                <input type="number" id="c-visits" min="0" value="0" />
              </div>
              <div class="form-group">
                <label class="form-label" for="c-fav">よく選ぶメニュー</label>
                <input type="text" id="c-fav" placeholder="例：全身ボディケア 60分" />
              </div>
              <div class="form-group full">
                <label class="form-label" for="c-notes">顧客メモ（好み・注意点・会話メモ）</label>
                <textarea id="c-notes" placeholder="例：強めの圧が好み、右肩が凝りやすい"></textarea>
              </div>
            </div>
            <div class="btn-row" style="margin-top:12px;">
              <button type="submit" class="btn btn-primary">✅ 顧客メモを登録</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">顧客メモ一覧（${filtered.length} / ${data.customers.length}名）</h2>
              <p class="card-subtitle">検索・全項目編集・削除・この顧客での予約登録ができます。</p>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <input type="search" id="cust-search-input" placeholder="氏名・カナ・電話番号・メモ内容で検索..." value="${esc(customerSearch)}" />
          </div>

          <div class="item-list" id="customer-list">
            ${
              filtered.length === 0
                ? `<div class="empty-state">該当する顧客メモはありません。</div>`
                : filtered.map((c) => renderCustomerCard(c)).join("")
            }
          </div>
        </div>
      </div>
    `

    document.getElementById("cust-search-input").addEventListener("input", (e) => {
      customerSearch = e.target.value
      renderCustomersSection(host)
      const inp = document.getElementById("cust-search-input")
      if (inp) {
        inp.focus()
        inp.setSelectionRange(inp.value.length, inp.value.length)
      }
    })

    document.getElementById("cust-add-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("c-name").value.trim()
      if (!name) return
      const newCust = {
        id: `cust-${Date.now()}`,
        name,
        kana: document.getElementById("c-kana").value.trim(),
        phone: document.getElementById("c-phone").value.trim(),
        email: document.getElementById("c-email").value.trim(),
        visitCount: Math.max(0, Number(document.getElementById("c-visits").value) || 0),
        favoriteMenu: document.getElementById("c-fav").value.trim(),
        notes: document.getElementById("c-notes").value.trim(),
      }
      data.customers.unshift(newCust)
      await persistData()
      showToast(`顧客メモ「${name}様」を登録しました。`)
      renderCatalogTab()
    })

    const custListEl = document.getElementById("customer-list")
    custListEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      const target = data.customers.find((c) => c.id === id)
      if (!target) return

      if (action === "book-for-cust") {
        const favMenu = data.menus.find((m) => m.name === target.favoriteMenu)
        registerPrefill = {
          customerId: target.id,
          customerName: target.name,
          phone: target.phone,
          email: target.email,
          menuId: favMenu ? favMenu.id : "",
          menuName: favMenu ? favMenu.name : target.favoriteMenu || "",
          durationMin: favMenu ? favMenu.durationMin : undefined,
          price: favMenu ? favMenu.price : undefined,
        }
        switchTab("register")
      } else if (action === "edit-cust") {
        editingCustomerId = id
        renderCustomersSection(host)
      } else if (action === "cancel-cust-edit") {
        editingCustomerId = null
        renderCustomersSection(host)
      } else if (action === "delete-cust") {
        if (!window.confirm(`顧客メモ「${target.name} 様」を削除しますか？（元に戻せません）`)) {
          return
        }
        data.customers = data.customers.filter((c) => c.id !== id)
        if (editingCustomerId === id) editingCustomerId = null
        await persistData()
        showToast(`顧客メモ「${target.name}様」を削除しました。`)
        renderCatalogTab()
      }
    })

    const editForm = document.getElementById("cust-edit-form")
    if (editForm) {
      editForm.addEventListener("submit", async (e) => {
        e.preventDefault()
        const id = editForm.dataset.id
        const target = data.customers.find((c) => c.id === id)
        if (!target) return
        target.name = editForm.querySelector("[name='name']").value.trim() || "名称未設定"
        target.kana = editForm.querySelector("[name='kana']").value.trim()
        target.phone = editForm.querySelector("[name='phone']").value.trim()
        target.email = editForm.querySelector("[name='email']").value.trim()
        target.visitCount = Math.max(
          0,
          Number(editForm.querySelector("[name='visitCount']").value) || 0,
        )
        target.favoriteMenu = editForm.querySelector("[name='favoriteMenu']").value.trim()
        target.notes = editForm.querySelector("[name='notes']").value.trim()
        editingCustomerId = null
        await persistData()
        showToast("顧客メモを更新しました。")
        renderCatalogTab()
      })
    }
  }

  function renderCustomerCard(c) {
    const linkedBookings = data.reservations.filter(
      (r) =>
        r.customerId === c.id || (r.customerName === c.name && (!c.phone || r.phone === c.phone)),
    ).length

    if (editingCustomerId === c.id) {
      return `
        <div class="item-card is-editing">
          <form id="cust-edit-form" data-id="${esc(c.id)}">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">お客様名</label>
                <input type="text" name="name" required value="${esc(c.name)}" />
              </div>
              <div class="form-group">
                <label class="form-label">フリガナ</label>
                <input type="text" name="kana" value="${esc(c.kana)}" />
              </div>
              <div class="form-group">
                <label class="form-label">電話番号</label>
                <input type="tel" name="phone" value="${esc(c.phone)}" />
              </div>
              <div class="form-group">
                <label class="form-label">メールアドレス</label>
                <input type="email" name="email" value="${esc(c.email)}" />
              </div>
              <div class="form-group">
                <label class="form-label">来店回数</label>
                <input type="number" name="visitCount" min="0" value="${esc(c.visitCount)}" />
              </div>
              <div class="form-group">
                <label class="form-label">よく選ぶメニュー</label>
                <input type="text" name="favoriteMenu" value="${esc(c.favoriteMenu)}" />
              </div>
              <div class="form-group full">
                <label class="form-label">顧客メモ</label>
                <textarea name="notes">${esc(c.notes)}</textarea>
              </div>
            </div>
            <div class="btn-row" style="margin-top:10px;">
              <button type="submit" class="btn btn-primary btn-sm">💾 保存</button>
              <button type="button" class="btn btn-sm" data-action="cancel-cust-edit" data-id="${esc(c.id)}">キャンセル</button>
            </div>
          </form>
        </div>
      `
    }

    return `
      <div class="item-card">
        <div class="item-top">
          <div class="item-title-row">
            <strong>${esc(c.name)} 様</strong>
            ${c.kana ? `<span style="font-size:0.78rem;color:var(--text-muted);">${esc(c.kana)}</span>` : ""}
            <span class="badge badge-confirmed">来店 ${c.visitCount}回</span>
            <span class="badge badge-tag">台帳履歴 ${linkedBookings}件</span>
          </div>
        </div>
        <div class="item-meta">
          ${c.phone ? `<span>TEL：${esc(c.phone)}</span>` : ""}
          ${c.email ? `<span>Email：${esc(c.email)}</span>` : ""}
          ${c.favoriteMenu ? `<span>定番：${esc(c.favoriteMenu)}</span>` : ""}
        </div>
        ${c.notes ? `<div class="item-memo">${esc(c.notes)}</div>` : ""}
        <div class="btn-row">
          <button type="button" class="btn btn-teal btn-sm" data-action="book-for-cust" data-id="${esc(c.id)}">📝 この顧客で予約登録</button>
          <button type="button" class="btn btn-sm" data-action="edit-cust" data-id="${esc(c.id)}">✏️ 編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="delete-cust" data-id="${esc(c.id)}">🗑️ 削除</button>
        </div>
      </div>
    `
  }

  // Tab 4: Data Management
  function renderDataTab() {
    const container = document.getElementById("tab-data")
    if (!container) return
    const supportsFs = typeof window.showDirectoryPicker === "function"

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🏪 店舗基本情報（予約控えに反映）</h2>
              <p class="card-subtitle">登録した店舗名や連絡先は、予約控えコピー文面に自動で入ります。</p>
            </div>
          </div>
          <form id="shop-settings-form">
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label" for="shop-name">店舗名</label>
                <input type="text" id="shop-name" value="${esc(data.shop.name)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="shop-phone">電話番号</label>
                <input type="tel" id="shop-phone" value="${esc(data.shop.phone)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="shop-hours">営業時間メモ</label>
                <input type="text" id="shop-hours" value="${esc(data.shop.hours)}" />
              </div>
              <div class="form-group full">
                <label class="form-label" for="shop-address">住所・場所</label>
                <input type="text" id="shop-address" value="${esc(data.shop.address)}" />
              </div>
            </div>
            <div class="btn-row" style="margin-top:12px;">
              <button type="submit" class="btn btn-primary">💾 店舗情報を保存</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📁 PCフォルダ自動保存（Chrome／Edge対応）</h2>
              <p class="card-subtitle">パソコン内の任意のフォルダを選ぶと、変更のたびにJSONファイルへ自動上書き保存されます。</p>
            </div>
          </div>
          ${
            supportsFs
              ? `
                <div class="alert-box ${dirHandle ? "alert-success" : "alert-info"}">
                  ${
                    dirHandle
                      ? `<strong>連携中：</strong>フォルダ「${esc(dirHandle.name)}」内の <code>${FOLDER_FILE_NAME}</code> へ自動保存しています。`
                      : "現在はブラウザ内（localStorage）のみに保存されています。PCフォルダを連携すると、ブラウザ履歴削除時のデータ消失を防げます。"
                  }
                </div>
                <div class="btn-row">
                  <button type="button" class="btn btn-teal" id="data-connect-folder">📁 ${dirHandle ? "保存先フォルダを変更" : "PCフォルダを選んで自動保存を開始"}</button>
                  ${
                    dirHandle
                      ? `<button type="button" class="btn" id="data-disconnect-folder">連携を解除</button>`
                      : ""
                  }
                </div>
              `
              : `
                <div class="alert-box alert-warning">
                  お使いのブラウザ（Safari・スマホ等）はPCフォルダ自動保存 API（showDirectoryPicker）に非対応です。下の「JSONバックアップ保存」をご利用ください。
                </div>
              `
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">💾 バックアップ・CSV書き出し</h2>
              <p class="card-subtitle">JSONで丸ごと保存・復元、またはExcelでそのまま開けるCSV形式で出力できます。</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-export-json">⬇️ JSONバックアップ保存</button>
            <label class="btn" style="cursor:pointer;">
              ⬆️ JSONから復元
              <input type="file" id="input-import-json" accept="application/json,.json" class="hidden" />
            </label>
          </div>
          <div class="btn-row">
            <button type="button" class="btn" id="btn-export-res-csv">📊 予約台帳CSVを出力（${data.reservations.length}件）</button>
            <button type="button" class="btn" id="btn-export-cust-csv">📊 顧客メモCSVを出力（${data.customers.length}名）</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔄 サンプル再投入・全データ初期化</h2>
              <p class="card-subtitle">操作テスト後のやり直しや、自店舗用に真っ白から始めたい時に使います。</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-warning" id="btn-reload-sample">🔄 サンプルデータを再投入</button>
            <button type="button" class="btn btn-danger-solid" id="btn-reset-all">🗑️ 全データを初期化（0件）</button>
          </div>
        </div>
      </div>
    `

    document.getElementById("shop-settings-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      data.shop.name = document.getElementById("shop-name").value.trim() || "店舗予約台帳"
      data.shop.phone = document.getElementById("shop-phone").value.trim()
      data.shop.hours = document.getElementById("shop-hours").value.trim()
      data.shop.address = document.getElementById("shop-address").value.trim()
      await persistData()
      showToast("店舗情報を保存しました。")
    })

    const connectBtn = document.getElementById("data-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const disconnectBtn = document.getElementById("data-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(
        JSON.stringify(data, null, 2),
        `airreserve-daitai-backup-${getTodayStr(0)}.json`,
        "application/json",
      )
      showToast("JSONバックアップをダウンロードしました。")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      try {
        const text = await file.text()
        const parsed = JSON.parse(text)
        if (
          !window.confirm(
            `選択したJSONファイル（${file.name}）で現在のデータをすべて上書き復元しますか？`,
          )
        ) {
          e.target.value = ""
          return
        }
        data = normalizeData(parsed)
        editingReservationId = null
        editingMenuId = null
        editingCustomerId = null
        lastCreatedReservation = null
        await persistData()
        showToast("JSONバックアップから復元しました。")
        renderAll()
      } catch (_err) {
        showToast("JSONファイルの読み込みに失敗しました。形式を確認してください。")
      } finally {
        e.target.value = ""
      }
    })

    document.getElementById("btn-export-res-csv").addEventListener("click", () => {
      const header = [
        "予約番号",
        "予約日",
        "開始時刻",
        "終了時刻",
        "所要時間(分)",
        "状態",
        "お客様名",
        "電話番号",
        "メール",
        "メニュー名",
        "料金(円)",
        "担当",
        "受付経路",
        "メモ",
      ]
      const rows = data.reservations.map((r) => [
        r.id,
        r.date,
        r.startTime,
        getEndTime(r.startTime, r.durationMin),
        r.durationMin,
        STATUS_MAP[r.status]?.label || r.status,
        r.customerName,
        r.phone,
        r.email,
        r.menuName,
        r.price,
        r.staff,
        r.channel,
        r.memo,
      ])
      downloadCsv(header, rows, `reservations-${getTodayStr(0)}.csv`)
      showToast("予約台帳CSVを出力しました。")
    })

    document.getElementById("btn-export-cust-csv").addEventListener("click", () => {
      const header = [
        "顧客ID",
        "お客様名",
        "フリガナ",
        "電話番号",
        "メール",
        "来店回数",
        "定番メニュー",
        "顧客メモ",
      ]
      const rows = data.customers.map((c) => [
        c.id,
        c.name,
        c.kana,
        c.phone,
        c.email,
        c.visitCount,
        c.favoriteMenu,
        c.notes,
      ])
      downloadCsv(header, rows, `customers-${getTodayStr(0)}.csv`)
      showToast("顧客メモCSVを出力しました。")
    })

    document.getElementById("btn-reload-sample").addEventListener("click", async () => {
      if (
        !window.confirm(
          "現在のデータを上書きして、サンプルデータ（メニュー4件・顧客3名・予約4件）を再投入しますか？",
        )
      ) {
        return
      }
      data = createSampleData()
      editingReservationId = null
      editingMenuId = null
      editingCustomerId = null
      lastCreatedReservation = null
      await persistData()
      showToast("サンプルデータを再投入しました。")
      renderAll()
    })

    document.getElementById("btn-reset-all").addEventListener("click", async () => {
      if (
        !window.confirm(
          "すべての予約・メニュー・顧客メモを完全に削除して0件に初期化しますか？（この操作は取り消せません）",
        )
      ) {
        return
      }
      data = createEmptyData()
      editingReservationId = null
      editingMenuId = null
      editingCustomerId = null
      lastCreatedReservation = null
      await persistData()
      showToast("全データを0件に初期化しました。")
      renderAll()
    })
  }

  function csvCell(val) {
    const s = String(val ?? "").replace(/"/g, '""')
    return `"${s}"`
  }

  function downloadCsv(header, rows, filename) {
    const bom = "\uFEFF"
    const lines = [header.map(csvCell).join(","), ...rows.map((row) => row.map(csvCell).join(","))]
    downloadFile(bom + lines.join("\r\n"), filename, "text/csv;charset=utf-8")
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function renderAll() {
    renderHeader()
    renderStorageBar()
    renderActiveTab()
  }

  function init() {
    document.querySelectorAll("#main-tabs .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })
    renderAll()
  }

  document.addEventListener("DOMContentLoaded", init)
})()
