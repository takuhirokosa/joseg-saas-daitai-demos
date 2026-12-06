;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_mosh_daitai_v1"
  const DATA_FILENAME = "mosh-daitai-data.json"
  const IDB_NAME = "mosh-daitai-fs-db"
  const IDB_STORE = "handles"
  const IDB_KEY = "dirHandle"

  const VALID_STATUSES = [
    "申込受付（入金待ち）",
    "決済済・予約確定",
    "受講中・継続中",
    "受講完了",
    "キャンセル",
  ]

  function createSampleData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      services: [
        {
          id: "sv-1",
          name: "店舗スタッフ向け衛生・接客オンライン研修（90分）",
          type: "単発レッスン",
          price: 33000,
        },
        {
          id: "sv-2",
          name: "法人SNS運用・リール制作 個別伴走コンサル",
          type: "月額サブスク",
          price: 55000,
        },
        {
          id: "sv-3",
          name: "受付接遇マナー＆電話対応ロールプレイ講座（全4回）",
          type: "回数コース",
          price: 48000,
        },
        {
          id: "sv-4",
          name: "施工事例スマホ撮影＆Instagram発信ワークショップ",
          type: "単発レッスン",
          price: 19800,
        },
        {
          id: "sv-5",
          name: "介護現場向け腰痛予防ストレッチ＆ピラティス指導",
          type: "月額サブスク",
          price: 44000,
        },
        {
          id: "sv-6",
          name: "オンライン商品設計＆初回体験セッション（60分）",
          type: "個別相談",
          price: 8800,
        },
      ],
      payments: [
        "クレジットカード（事前決済）",
        "銀行振込（請求書払い）",
        "月額自動課金（サブスク）",
        "QR決済・現地払い",
      ],
      bookings: [
        {
          id: "bk-001",
          date: "2026-12-08",
          time: "10:00",
          customer: "高橋 健一",
          company: "株式会社あおばフードサービス",
          email: "k.takahashi@aoba-food.example.jp",
          serviceId: "sv-1",
          price: 33000,
          payment: "銀行振込（請求書払い）",
          status: "決済済・予約確定",
          remaining: 1,
          memo: "新店舗アルバイト6名参加予定。Zoom URLとチェックシートPDF送付済み。",
        },
        {
          id: "bk-002",
          date: "2026-12-09",
          time: "14:00",
          customer: "佐藤 彩花",
          company: "合同会社みらいデザイン",
          email: "a.sato@mirai-design.example.jp",
          serviceId: "sv-2",
          price: 55000,
          payment: "月額自動課金（サブスク）",
          status: "受講中・継続中",
          remaining: 0,
          memo: "継続3ヶ月目。12月分のリール台本3本を添削中。次回定例で数値振り返り。",
        },
        {
          id: "bk-003",
          date: "2026-12-10",
          time: "13:30",
          customer: "中村 浩二",
          company: "医療法人社団さくらの森クリニック",
          email: "k.nakamura@sakuranomori.example.jp",
          serviceId: "sv-3",
          price: 48000,
          payment: "銀行振込（請求書払い）",
          status: "申込受付（入金待ち）",
          remaining: 4,
          memo: "請求書発行済み（支払期限12/12）。入金確認後に第1回テキストを郵送予定。",
        },
        {
          id: "bk-004",
          date: "2026-12-11",
          time: "16:00",
          customer: "鈴木 美穂",
          company: "有限会社やまと工務店",
          email: "m.suzuki@yamato-koumuten.example.jp",
          serviceId: "sv-4",
          price: 19800,
          payment: "クレジットカード（事前決済）",
          status: "決済済・予約確定",
          remaining: 1,
          memo: "広報担当2名で参加。モデルハウス撮影時の構図添削を希望。",
        },
        {
          id: "bk-005",
          date: "2026-12-12",
          time: "18:30",
          customer: "伊藤 拓海",
          company: "株式会社ひかりライフケア",
          email: "t.ito@hikari-lifecare.example.jp",
          serviceId: "sv-5",
          price: 44000,
          payment: "月額自動課金（サブスク）",
          status: "受講中・継続中",
          remaining: 0,
          memo: "隔週金曜のオンライン実技指導。施設長から次回スタッフ増員の相談あり。",
        },
        {
          id: "bk-006",
          date: "2026-12-04",
          time: "11:00",
          customer: "渡辺 琴音",
          company: "atelier koto（個人事業）",
          email: "kotone@atelier-koto.example.jp",
          serviceId: "sv-6",
          price: 8800,
          payment: "クレジットカード（事前決済）",
          status: "受講完了",
          remaining: 0,
          memo: "初回体験完了。月額伴走プランの見積もりを希望されており来週フォロー連絡予定。",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      services: [
        {
          id: "sv-default",
          name: "標準オンラインレッスン（60分）",
          type: "単発レッスン",
          price: 10000,
        },
      ],
      payments: ["クレジットカード（事前決済）", "銀行振込（請求書払い）"],
      bookings: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.bookings)) {
      return createSampleData()
    }
    const services =
      Array.isArray(raw.services) && raw.services.length > 0
        ? raw.services.map((s, idx) => ({
            id: typeof s.id === "string" && s.id ? s.id : `sv-${idx + 1}`,
            name: typeof s.name === "string" && s.name.trim() ? s.name.trim() : "未設定サービス",
            type: typeof s.type === "string" && s.type.trim() ? s.type.trim() : "単発レッスン",
            price: Math.max(0, Number(s.price) || 0),
          }))
        : createEmptyData().services

    const payments =
      Array.isArray(raw.payments) && raw.payments.length > 0
        ? raw.payments.filter((p) => typeof p === "string" && p.trim()).map((p) => p.trim())
        : createEmptyData().payments

    const bookings = raw.bookings
      .filter((b) => b && typeof b === "object")
      .map((b, idx) => ({
        id: typeof b.id === "string" && b.id ? b.id : `bk-${String(idx + 1).padStart(3, "0")}`,
        date: typeof b.date === "string" ? b.date : "2026-12-08",
        time: typeof b.time === "string" ? b.time : "10:00",
        customer: typeof b.customer === "string" ? b.customer.trim() : "",
        company: typeof b.company === "string" ? b.company.trim() : "",
        email: typeof b.email === "string" ? b.email.trim() : "",
        serviceId: typeof b.serviceId === "string" ? b.serviceId : services[0].id,
        price: Math.max(0, Number(b.price) || 0),
        payment: typeof b.payment === "string" && b.payment ? b.payment : payments[0],
        status: VALID_STATUSES.includes(b.status) ? b.status : "申込受付（入金待ち）",
        remaining: Math.max(0, Number(b.remaining) || 0),
        memo: typeof b.memo === "string" ? b.memo.trim() : "",
      }))

    return {
      version: 1,
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
      services,
      payments,
      bookings,
    }
  }

  let state = loadFromLocalStorage()
  let dirHandle = null
  let folderConnected = false
  let toastTimer = null

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.add("show")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600)
  }

  /* IndexedDB helpers for File System Access API */
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        resolve(null)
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
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // Ignore IDB errors gracefully
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return null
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

  async function clearHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return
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

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        const sample = createSampleData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sample))
        return sample
      }
      return normalizeState(JSON.parse(raw))
    } catch {
      return createSampleData()
    }
  }

  function saveToLocalStorage() {
    state.updatedAt = new Date().toISOString()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("localStorageへの保存に失敗しました")
    }
  }

  async function saveToFolderIfConnected(silent = true) {
    if (!dirHandle || !folderConnected) return false
    try {
      const fileHandle = await dirHandle.getFileHandle(DATA_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      if (!silent) {
        showToast(`フォルダ「${dirHandle.name}」へ保存しました`)
      }
      return true
    } catch {
      folderConnected = false
      updateStorageBar()
      if (!silent) {
        showToast("フォルダ書き込みに失敗しました。再接続してください")
      }
      return false
    }
  }

  async function persistState() {
    saveToLocalStorage()
    await saveToFolderIfConnected(true)
    updateStorageBar()
  }

  function updateStorageBar() {
    const bar = document.getElementById("storage-bar")
    const statusText = document.getElementById("storage-status-text")
    const btnReconnect = document.getElementById("btn-reconnect-folder")
    const btnSaveNow = document.getElementById("btn-save-folder-now")
    const btnDisconnect = document.getElementById("btn-disconnect-folder")
    const fsSupported = typeof window.showDirectoryPicker === "function"

    bar.classList.remove("is-connected", "is-reconnect")
    btnReconnect.classList.add("hidden")
    btnSaveNow.classList.add("hidden")
    btnDisconnect.classList.add("hidden")

    const now = new Date()
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

    if (folderConnected && dirHandle) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：フォルダ「${dirHandle.name} / ${DATA_FILENAME}」＋ブラウザ内へ自動保存中（${timeStr}）`
      btnSaveNow.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (dirHandle && !folderConnected) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `前回の保存フォルダ「${dirHandle.name}」への再接続が必要です（現在はブラウザ内へ保存中）`
      btnReconnect.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (fsSupported) {
      statusText.textContent = `保存先：ブラウザ内（localStorage）に自動保存中（${timeStr}・PCフォルダ自動保存も利用可能）`
    } else {
      statusText.textContent = `保存先：ブラウザ内（localStorage）に自動保存中（${timeStr}・フォルダ連携はChrome/Edge対応）`
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("お使いのブラウザはフォルダ自動保存に未対応です。JSONバックアップをご利用ください")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      await saveHandleToIdb(picked)

      let loadedFromFile = false
      try {
        const existingHandle = await dirHandle.getFileHandle(DATA_FILENAME)
        const file = await existingHandle.getFile()
        const text = await file.text()
        if (text.trim()) {
          const parsed = JSON.parse(text)
          const shouldLoad = window.confirm(
            `選択したフォルダ内に既存の「${DATA_FILENAME}」が見つかりました。\nファイル内のデータを読み込みますか？（キャンセルで現在の画面データを上書き保存します）`,
          )
          if (shouldLoad) {
            state = normalizeState(parsed)
            saveToLocalStorage()
            renderAll()
            loadedFromFile = true
            showToast(`フォルダ「${dirHandle.name}」からデータを読み込みました`)
          }
        }
      } catch {
        // File does not exist yet
      }

      if (!loadedFromFile) {
        await saveToFolderIfConnected(false)
      }
      updateStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続に失敗しました")
      }
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        await saveToFolderIfConnected(false)
        updateStorageBar()
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした")
      }
    } catch {
      showToast("フォルダ再接続に失敗しました。もう一度フォルダを選択してください")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm("PCフォルダとの自動保存連携を解除しますか？（ブラウザ内データは残ります）")
    ) {
      return
    }
    dirHandle = null
    folderConnected = false
    await clearHandleFromIdb()
    updateStorageBar()
    showToast("PCフォルダ連携を解除しました")
  }

  async function initFolderHandle() {
    const saved = await loadHandleFromIdb()
    if (!saved) {
      updateStorageBar()
      return
    }
    dirHandle = saved
    try {
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      folderConnected = perm === "granted"
    } catch {
      folderConnected = false
    }
    updateStorageBar()
  }

  function getService(id) {
    return (
      state.services.find((s) => s.id === id) || {
        name: "未設定サービス",
        type: "単発レッスン",
        price: 0,
      }
    )
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const active = b.dataset.tab === tabName
      b.classList.toggle("active", active)
      b.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.dataset.panel !== tabName)
    })
  }

  function populateSelects() {
    const fService = document.getElementById("f-service")
    const fPayment = document.getElementById("f-payment")
    const filterService = document.getElementById("filter-service")
    const prevFilter = filterService.value
    const prevService = fService.value
    const prevPayment = fPayment.value

    fService.innerHTML = state.services
      .map(
        (s) =>
          `<option value="${esc(s.id)}">${esc(s.name)}（${esc(s.type)} / ¥${s.price.toLocaleString()}）</option>`,
      )
      .join("")
    if (prevService && state.services.some((s) => s.id === prevService)) {
      fService.value = prevService
    }

    fPayment.innerHTML = state.payments
      .map((p) => `<option value="${esc(p)}">${esc(p)}</option>`)
      .join("")
    if (prevPayment && state.payments.includes(prevPayment)) {
      fPayment.value = prevPayment
    }

    filterService.innerHTML =
      `<option value="">すべてのサービス</option>` +
      state.services.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("")
    filterService.value = prevFilter
  }

  function statusBadge(s) {
    if (s === "申込受付（入金待ち）") return "badge-warning"
    if (s === "決済済・予約確定") return "badge-primary"
    if (s === "受講中・継続中") return "badge-accent"
    if (s === "受講完了") return "badge-success"
    return "badge-muted"
  }

  function renderList() {
    const q = document.getElementById("filter-search").value.trim().toLowerCase()
    const svc = document.getElementById("filter-service").value
    const st = document.getElementById("filter-status").value

    const revenue = state.bookings
      .filter((b) => b.status !== "申込受付（入金待ち）" && b.status !== "キャンセル")
      .reduce((sum, b) => sum + (Number(b.price) || 0), 0)
    const pendingCount = state.bookings.filter((b) => b.status === "申込受付（入金待ち）").length
    const activeDoneCount = state.bookings.filter(
      (b) => b.status === "受講中・継続中" || b.status === "受講完了",
    ).length

    document.getElementById("kpi-total").textContent = `${state.bookings.length}件`
    document.getElementById("kpi-revenue").textContent = `¥${revenue.toLocaleString()}`
    document.getElementById("kpi-pending").textContent = `${pendingCount}件`
    document.getElementById("kpi-active-done").textContent = `${activeDoneCount}件`

    const filtered = state.bookings
      .filter((b) => {
        if (svc && b.serviceId !== svc) return false
        if (st && b.status !== st) return false
        if (q) {
          const s = getService(b.serviceId)
          const hay =
            `${b.customer} ${b.company} ${b.email} ${s.name} ${s.type} ${b.payment} ${b.memo}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))

    const tbody = document.getElementById("list-tbody")
    const mobile = document.getElementById("list-mobile")

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">該当するサービス申込がありません</td></tr>`
      mobile.innerHTML = `<div class="empty-state">該当するサービス申込がありません</div>`
      return
    }

    tbody.innerHTML = filtered
      .map((b) => {
        const s = getService(b.serviceId)
        const quickBtn =
          b.status === "申込受付（入金待ち）"
            ? `<button type="button" class="btn btn-primary btn-sm" data-pay="${esc(b.id)}">決済済にする</button>`
            : b.status === "決済済・予約確定" || b.status === "受講中・継続中"
              ? `<button type="button" class="btn btn-primary btn-sm" data-complete="${esc(b.id)}">受講完了</button>`
              : ""
        const remLabel =
          s.type === "月額サブスク"
            ? `<span class="badge badge-accent">月額継続</span>`
            : `<span class="badge ${b.remaining > 0 ? "badge-primary" : "badge-muted"}">残 ${b.remaining} 回</span>`

        return `<tr>
          <td><strong>${esc(b.date)}</strong><span class="sub-text">${esc(b.time)}</span></td>
          <td>
            <strong>${esc(b.customer)}</strong>
            ${b.company ? `<span class="sub-text">${esc(b.company)}</span>` : ""}
            ${b.email ? `<span class="sub-text">${esc(b.email)}</span>` : ""}
          </td>
          <td>
            <strong>${esc(s.name)}</strong>
            <span class="sub-text">${esc(s.type)} ／ ¥${Number(b.price).toLocaleString()}</span>
          </td>
          <td>
            ${esc(b.payment)}
            <div style="margin-top:4px">${remLabel}</div>
          </td>
          <td><span class="badge ${statusBadge(b.status)}">${esc(b.status)}</span></td>
          <td class="memo-cell">${esc(b.memo || "—")}</td>
          <td>
            <div class="btn-row">
              ${quickBtn}
              <button type="button" class="btn btn-sm" data-edit="${esc(b.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-del="${esc(b.id)}">削除</button>
            </div>
          </td>
        </tr>`
      })
      .join("")

    mobile.innerHTML = filtered
      .map((b) => {
        const s = getService(b.serviceId)
        const quickBtn =
          b.status === "申込受付（入金待ち）"
            ? `<button type="button" class="btn btn-primary btn-sm" data-pay="${esc(b.id)}">決済済にする</button>`
            : b.status === "決済済・予約確定" || b.status === "受講中・継続中"
              ? `<button type="button" class="btn btn-primary btn-sm" data-complete="${esc(b.id)}">受講完了</button>`
              : ""
        return `<div class="record-card">
          <div class="record-card-top">
            <span class="record-card-title">${esc(b.customer)}${b.company ? `（${esc(b.company)}）` : ""}</span>
            <span class="badge ${statusBadge(b.status)}">${esc(b.status)}</span>
          </div>
          <div class="record-card-meta">
            日時：${esc(b.date)} ${esc(b.time)}<br />
            サービス：${esc(s.name)}（${esc(s.type)}）<br />
            金額：¥${Number(b.price).toLocaleString()} ／ ${esc(b.payment)} ／ ${s.type === "月額サブスク" ? "月額継続" : `残 ${b.remaining} 回`}<br />
            メモ：${esc(b.memo || "なし")}
          </div>
          <div class="btn-row">
            ${quickBtn}
            <button type="button" class="btn btn-sm" data-edit="${esc(b.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-del="${esc(b.id)}">削除</button>
          </div>
        </div>`
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("service-list").innerHTML = state.services
      .map(
        (s) => `<li class="master-item">
          <span class="master-item-text"><strong>${esc(s.name)}</strong>（${esc(s.type)} / ¥${Number(s.price).toLocaleString()}）</span>
          <button type="button" class="btn btn-danger btn-sm" data-del-service="${esc(s.id)}">削除</button>
        </li>`,
      )
      .join("")

    document.getElementById("payment-list").innerHTML = state.payments
      .map(
        (p, idx) => `<li class="master-item">
          <span class="master-item-text"><strong>${esc(p)}</strong></span>
          <button type="button" class="btn btn-danger btn-sm" data-del-payment="${idx}">削除</button>
        </li>`,
      )
      .join("")
  }

  function renderAll() {
    populateSelects()
    renderMasters()
    renderList()
  }

  function resetForm() {
    document.getElementById("booking-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-date").value = "2026-12-10"
    document.getElementById("f-time").value = "10:00"
    const firstSvc = state.services[0]
    if (firstSvc) {
      document.getElementById("f-service").value = firstSvc.id
      document.getElementById("f-price").value = firstSvc.price
    }
    document.getElementById("f-remaining").value = "1"
    document.getElementById("form-title").textContent = "新規サービス申込・顧客情報の登録"
    document.getElementById("form-submit-btn").textContent = "申込・顧客情報を保存"
    document.getElementById("form-cancel-edit").classList.add("hidden")
  }

  function startEdit(id) {
    const b = state.bookings.find((x) => x.id === id)
    if (!b) return
    document.getElementById("f-id").value = b.id
    document.getElementById("f-date").value = b.date
    document.getElementById("f-time").value = b.time
    document.getElementById("f-customer").value = b.customer
    document.getElementById("f-company").value = b.company || ""
    document.getElementById("f-email").value = b.email || ""
    document.getElementById("f-service").value = b.serviceId
    document.getElementById("f-price").value = b.price
    document.getElementById("f-payment").value = b.payment
    document.getElementById("f-status").value = b.status
    document.getElementById("f-remaining").value = b.remaining
    document.getElementById("f-memo").value = b.memo || ""
    document.getElementById("form-title").textContent = "申込・顧客情報を編集"
    document.getElementById("form-submit-btn").textContent = "変更を上書き保存"
    document.getElementById("form-cancel-edit").classList.remove("hidden")
    switchTab("form")
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // Event bindings
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })
  document.getElementById("header-new-btn").addEventListener("click", () => {
    resetForm()
    switchTab("form")
  })
  document.getElementById("form-cancel-edit").addEventListener("click", resetForm)
  document.getElementById("form-reset-btn").addEventListener("click", resetForm)
  document.getElementById("filter-search").addEventListener("input", renderList)
  document.getElementById("filter-service").addEventListener("change", renderList)
  document.getElementById("filter-status").addEventListener("change", renderList)

  document.getElementById("f-service").addEventListener("change", (e) => {
    const svc = getService(e.target.value)
    document.getElementById("f-price").value = svc.price
  })

  document.getElementById("panel-list").addEventListener("click", async (e) => {
    const payId = e.target.dataset.pay
    const completeId = e.target.dataset.complete
    const editId = e.target.dataset.edit
    const delId = e.target.dataset.del

    if (payId) {
      const target = state.bookings.find((b) => b.id === payId)
      if (target) {
        target.status = "決済済・予約確定"
        await persistState()
        renderList()
        showToast("ステータスを「決済済・予約確定」に更新しました")
      }
    }
    if (completeId) {
      const target = state.bookings.find((b) => b.id === completeId)
      if (target) {
        target.remaining = Math.max(0, Number(target.remaining) - 1)
        if (target.remaining === 0) {
          target.status = "受講完了"
        }
        await persistState()
        renderList()
        showToast("受講完了として更新しました")
      }
    }
    if (editId) startEdit(editId)
    if (delId) {
      if (!window.confirm("この申込データを削除しますか？")) return
      state.bookings = state.bookings.filter((b) => b.id !== delId)
      await persistState()
      renderList()
      showToast("申込データを削除しました")
    }
  })

  document.getElementById("booking-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const id = document.getElementById("f-id").value
    const rec = {
      id: id || `bk-${Date.now()}`,
      date: document.getElementById("f-date").value,
      time: document.getElementById("f-time").value,
      customer: document.getElementById("f-customer").value.trim(),
      company: document.getElementById("f-company").value.trim(),
      email: document.getElementById("f-email").value.trim(),
      serviceId: document.getElementById("f-service").value,
      price: Math.max(0, Number(document.getElementById("f-price").value) || 0),
      payment: document.getElementById("f-payment").value,
      status: document.getElementById("f-status").value,
      remaining: Math.max(0, Number(document.getElementById("f-remaining").value) || 0),
      memo: document.getElementById("f-memo").value.trim(),
    }
    if (id) {
      state.bookings = state.bookings.map((b) => (b.id === id ? rec : b))
      showToast("申込・顧客情報を更新しました")
    } else {
      state.bookings.unshift(rec)
      showToast("新規申込を登録しました")
    }
    await persistState()
    renderList()
    resetForm()
    switchTab("list")
  })

  document.getElementById("add-service-btn").addEventListener("click", async () => {
    const name = document.getElementById("new-service-name").value.trim()
    const type = document.getElementById("new-service-type").value
    const price = Math.max(0, Number(document.getElementById("new-service-price").value) || 0)
    if (!name) return
    state.services.push({ id: `sv-${Date.now()}`, name, type, price })
    document.getElementById("new-service-name").value = ""
    await persistState()
    renderAll()
    showToast("サービスを追加しました")
  })

  document.getElementById("add-payment-btn").addEventListener("click", async () => {
    const inp = document.getElementById("new-payment-name")
    const val = inp.value.trim()
    if (!val) return
    if (!state.payments.includes(val)) {
      state.payments.push(val)
      await persistState()
      renderAll()
      showToast("決済方法を追加しました")
    }
    inp.value = ""
  })

  document.getElementById("panel-master").addEventListener("click", async (e) => {
    const delSvc = e.target.dataset.delService
    const delPay = e.target.dataset.delPayment
    if (delSvc) {
      if (state.services.length <= 1) return window.alert("提供サービスは最低1件必要です")
      state.services = state.services.filter((s) => s.id !== delSvc)
      await persistState()
      renderAll()
      showToast("サービスを削除しました")
    }
    if (delPay !== undefined) {
      if (state.payments.length <= 1) return window.alert("決済方法は最低1件必要です")
      state.payments.splice(Number(delPay), 1)
      await persistState()
      renderAll()
      showToast("決済方法を削除しました")
    }
  })

  // Storage & backup actions
  document.getElementById("btn-connect-folder-bar").addEventListener("click", connectFolder)
  document.getElementById("btn-connect-folder").addEventListener("click", connectFolder)
  document.getElementById("btn-reconnect-folder").addEventListener("click", reconnectFolder)
  document.getElementById("btn-save-folder-now").addEventListener("click", () => {
    saveToFolderIfConnected(false)
  })
  document.getElementById("btn-disconnect-folder").addEventListener("click", disconnectFolder)

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = [
      "ID",
      "受講日",
      "開始時刻",
      "申込者名",
      "法人名・屋号",
      "メールアドレス",
      "提供サービス",
      "形態",
      "金額(円)",
      "決済方法",
      "ステータス",
      "残回数",
      "メモ",
    ]
    const rows = state.bookings.map((b) => {
      const s = getService(b.serviceId)
      return [
        b.id,
        b.date,
        b.time,
        b.customer,
        b.company,
        b.email,
        s.name,
        s.type,
        b.price,
        b.payment,
        b.status,
        b.remaining,
        b.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n")
    downloadFile("mosh-daitai-bookings.csv", csv, "text/csv;charset=utf-8;")
    showToast("申込・顧客CSVをダウンロードしました")
  })

  document.getElementById("export-services-csv-btn").addEventListener("click", () => {
    const header = ["ID", "サービス名", "提供形態", "価格(円)"]
    const rows = state.services.map((s) =>
      [s.id, s.name, s.type, s.price]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n")
    downloadFile("mosh-daitai-services.csv", csv, "text/csv;charset=utf-8;")
    showToast("サービスCSVをダウンロードしました")
  })

  document.getElementById("export-json-btn").addEventListener("click", () => {
    downloadFile(
      "mosh-daitai-backup.json",
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8;",
    )
    showToast("JSONバックアップを保存しました")
  })

  document.getElementById("import-json-file").addEventListener("change", async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!Array.isArray(parsed.bookings)) throw new Error("invalid")
      state = normalizeState(parsed)
      await persistState()
      renderAll()
      showToast("JSONからデータを復元しました")
    } catch {
      window.alert("JSONファイルの形式が正しくありません")
    }
    e.target.value = ""
  })

  document.getElementById("reset-sample-btn").addEventListener("click", async () => {
    if (!window.confirm("現在のデータを上書きして、サンプルデータ6件を再投入しますか？")) return
    state = createSampleData()
    await persistState()
    renderAll()
    resetForm()
    showToast("サンプルデータ6件を再投入しました")
  })

  document.getElementById("reset-empty-btn").addEventListener("click", async () => {
    if (!window.confirm("すべての申込データを0件に初期化しますか？（この操作は取り消せません）")) {
      return
    }
    state = createEmptyData()
    await persistState()
    renderAll()
    resetForm()
    showToast("全データを0件に初期化しました")
  })

  renderAll()
  resetForm()
  initFolderHandle()
})()
