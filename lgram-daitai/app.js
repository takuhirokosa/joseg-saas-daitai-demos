;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_lgram_daitai_v1"
  const FS_DB_NAME = "lgram-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "lgram-daitai-data.json"

  function createSampleCustomers() {
    return [
      {
        id: "lg-1",
        handle: "@hana_skincare_jp",
        name: "小林 花子",
        segment: "VIP購入者",
        tags: ["リール経由", "サンプル応募", "定期購入"],
        formAnswered: true,
        lastDm: "2026-12-06",
        notes: "敏感肌用セラムのリールに「詳細」コメント→回答フォーム経由で定期便成約。",
      },
      {
        id: "lg-2",
        handle: "@kento_coffee_lab",
        name: "中村 健人",
        segment: "見込み客",
        tags: ["ストーリーズ反応", "資料請求"],
        formAnswered: true,
        lastDm: "2026-12-05",
        notes: "カフェ開業向け焙煎豆卸の案内フォームに回答済み。見積書送付待ち。",
      },
      {
        id: "lg-3",
        handle: "@yui_pilates_nagoya",
        name: "加藤 結衣",
        segment: "体験予約済",
        tags: ["名古屋", "体験レッスン", "コメント特典"],
        formAnswered: true,
        lastDm: "2026-12-06",
        notes: "体験予約フォームから12/10 14:00枠を予約。駐車場案内をDM送付済み。",
      },
      {
        id: "lg-4",
        handle: "@shota_apparel_buyer",
        name: "松本 翔太",
        segment: "要フォロー",
        tags: ["DM問い合わせ", "サイズ相談"],
        formAnswered: false,
        lastDm: "2026-12-04",
        notes: "冬物コートM/Lサイズの着丈について質問あり。在庫確認後に再連絡予定。",
      },
      {
        id: "lg-5",
        handle: "@mika_sweets_tokyo",
        name: "吉田 美香",
        segment: "VIP購入者",
        tags: ["コラボ企画", "リピーター", "東京"],
        formAnswered: true,
        lastDm: "2026-12-05",
        notes: "クリスマス限定ギフトセットを3箱予約。レビュー投稿予定。",
      },
      {
        id: "lg-6",
        handle: "@daiki_fit_gym",
        name: "山本 大樹",
        segment: "見込み客",
        tags: ["リール経由", "キャンペーン応募"],
        formAnswered: false,
        lastDm: "2026-12-02",
        notes: "プロテイン無料試飲キャンペーンに応募。アンケート未回答のためリマインド対象。",
      },
    ]
  }

  function createSampleRules() {
    return [
      {
        id: "ar-1",
        name: "リール「詳細」コメント → 商品案内＆フォーム送付",
        triggerType: "投稿・リールコメント",
        keyword: "詳細",
        replyText:
          "コメントありがとうございます！\n詳細ページと初回限定クーポンをお送りします。\nご希望の肌タイプを下の回答フォームから選んでください。",
        formTitle: "肌質診断＆サンプル送付フォーム",
        formFields: ["お名前", "肌タイプ（乾燥・混合・敏感）", "配送先都道府県"],
        addTag: "リール経由",
        enabled: true,
      },
      {
        id: "ar-2",
        name: "ストーリーズ「体験」DM → 体験予約フォーム案内",
        triggerType: "ストーリーズ返信",
        keyword: "体験",
        replyText:
          "体験レッスンのお問い合わせありがとうございます！\nご希望日時を下記フォームからご回答ください。担当者より折り返し確定連絡いたします。",
        formTitle: "体験レッスン予約フォーム",
        formFields: ["お名前", "希望日時（第1・第2）", "ピラティス経験有無"],
        addTag: "体験レッスン",
        enabled: true,
      },
      {
        id: "ar-3",
        name: "「卸」「見積」DM → 法人向けヒアリングフォーム",
        triggerType: "DMキーワード受信",
        keyword: "見積",
        replyText:
          "法人・店舗様のお問い合わせありがとうございます。\n月間予定ロット数と店舗名をフォームへご入力いただければ、1営業日以内にお見積りをお送りします。",
        formTitle: "法人卸・見積依頼フォーム",
        formFields: ["店舗・会社名", "ご担当者名", "月間予定数量", "メールアドレス"],
        addTag: "資料請求",
        enabled: true,
      },
      {
        id: "ar-4",
        name: "営業時間外・自動一次受付メッセージ",
        triggerType: "営業時間外DM",
        keyword: "（すべて）",
        replyText:
          "ご連絡ありがとうございます。現在営業時間外（平日10:00〜18:00）のため、翌営業日に担当者より順番にご返信いたします。",
        formTitle: "なし（テキスト応答のみ）",
        formFields: [],
        addTag: "DM問い合わせ",
        enabled: false,
      },
    ]
  }

  function createSampleChats() {
    return [
      {
        id: "ch-1",
        customerId: "lg-4",
        customerName: "松本 翔太（@shota_apparel_buyer）",
        channel: "Instagram DM",
        staff: "EC担当・佐々木",
        status: "要返信",
        date: "2026-12-06 11:20",
        summary: "ウールコートLサイズの袖丈と再入荷日について問い合わせ。倉庫へ確認中。",
      },
      {
        id: "ch-2",
        customerId: "lg-2",
        customerName: "中村 健人（@kento_coffee_lab）",
        channel: "回答フォーム＋DM",
        staff: "法人営業・高橋",
        status: "対応中",
        date: "2026-12-05 16:45",
        summary: "月間30kgの焙煎豆卸見積を依頼。サンプル豆3種を明日発送手配済み。",
      },
      {
        id: "ch-3",
        customerId: "lg-3",
        customerName: "加藤 結衣（@yui_pilates_nagoya）",
        channel: "ストーリーズ返信",
        staff: "店舗受付・森田",
        status: "完了",
        date: "2026-12-05 14:10",
        summary: "12/10 14:00の体験枠を確定。持ち物と提携駐車場マップを案内済み。",
      },
      {
        id: "ch-4",
        customerId: "lg-1",
        customerName: "小林 花子（@hana_skincare_jp）",
        channel: "リールコメント自動応答",
        staff: "CS・林",
        status: "完了",
        date: "2026-12-04 19:05",
        summary: "定期便の配送サイクルを45日ごとへ変更希望。管理画面にて変更完了を連絡。",
      },
      {
        id: "ch-5",
        customerId: "lg-5",
        customerName: "吉田 美香（@mika_sweets_tokyo）",
        channel: "Instagram DM",
        staff: "広報・田辺",
        status: "完了",
        date: "2026-12-04 13:30",
        summary: "クリスマス限定ギフトの熨斗対応について確認。3箱すべて名入れ手配完了。",
      },
      {
        id: "ch-6",
        customerId: "lg-6",
        customerName: "山本 大樹（@daiki_fit_gym）",
        channel: "キャンペーン自動応答",
        staff: "マーケ・清水",
        status: "要返信",
        date: "2026-12-02 20:15",
        summary: "試飲キャンペーン応募後にフレーバー希望の質問あり。アンケートURLを再送予定。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "customers",
      customers: createSampleCustomers(),
      rules: createSampleRules(),
      chats: createSampleChats(),
      filters: {
        query: "",
        segment: "all",
        tag: "all",
        chatStatus: "all",
      },
      testKeyword: "詳細",
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingCustomerId = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        filters: { ...base.filters, ...(parsed.filters || {}) },
        customers: Array.isArray(parsed.customers) ? parsed.customers : base.customers,
        rules: Array.isArray(parsed.rules) ? parsed.rules : base.rules,
        chats: Array.isArray(parsed.chats) ? parsed.chats : base.chats,
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB helpers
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
    const fh = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fh.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch {
      showToast("ブラウザ保存に失敗しました。")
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
          if (parsed && Array.isArray(parsed.customers)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore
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

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です。")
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
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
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
    showToast("PCフォルダ連携を解除しました")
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

  function getAllTags() {
    const set = new Set()
    state.customers.forEach((c) => (c.tags || []).forEach((t) => t && set.add(t)))
    return Array.from(set)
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
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`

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

    const c = document.getElementById("btn-connect-folder")
    if (c) c.addEventListener("click", connectFolder)
    const r = document.getElementById("btn-reconnect-folder")
    if (r) r.addEventListener("click", reconnectFolder)
    const d = document.getElementById("btn-disconnect-folder")
    if (d) d.addEventListener("click", disconnectFolder)
  }

  // Tab 1: Customers & Tags
  function renderCustomersTab() {
    const panel = document.getElementById("tab-customers")
    const allTags = getAllTags()
    const answeredCount = state.customers.filter((c) => c.formAnswered).length
    const openChats = state.chats.filter((c) => c.status !== "完了").length
    const activeRules = state.rules.filter((r) => r.enabled).length

    const q = state.filters.query.trim().toLowerCase()
    const filtered = state.customers.filter((c) => {
      if (state.filters.segment !== "all" && c.segment !== state.filters.segment) return false
      if (state.filters.tag !== "all" && !(c.tags || []).includes(state.filters.tag)) return false
      if (q) {
        const hay =
          `${c.name} ${c.handle} ${c.segment} ${(c.tags || []).join(" ")} ${c.notes}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Instagram顧客数</div>
          <div class="kpi-value primary">${state.customers.length}名</div>
          <div class="kpi-sub">タグ種類 ${allTags.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">フォーム回答済</div>
          <div class="kpi-value success">${answeredCount}名</div>
          <div class="kpi-sub">回答率 ${state.customers.length ? Math.round((answeredCount / state.customers.length) * 100) : 0}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">稼働中の自動応答</div>
          <div class="kpi-value accent">${activeRules}件</div>
          <div class="kpi-sub">登録ルール ${state.rules.length}件中</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未完了チャット対応</div>
          <div class="kpi-value">${openChats}件</div>
          <div class="kpi-sub">要返信・対応中の合計</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Instagram顧客リスト＆タグ管理</h2>
            <p class="card-subtitle">アカウントID・タグ・フォーム回答状況から顧客を素早く検索できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-customer">＋ 顧客を追加</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="cust-query" class="form-input" placeholder="氏名・@アカウント・タグ・メモで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="cust-segment" class="form-select">
            <option value="all">すべての顧客区分</option>
            <option value="VIP購入者" ${state.filters.segment === "VIP購入者" ? "selected" : ""}>VIP購入者</option>
            <option value="体験予約済" ${state.filters.segment === "体験予約済" ? "selected" : ""}>体験予約済</option>
            <option value="見込み客" ${state.filters.segment === "見込み客" ? "selected" : ""}>見込み客</option>
            <option value="要フォロー" ${state.filters.segment === "要フォロー" ? "selected" : ""}>要フォロー</option>
          </select>
        </div>

        <div class="tag-cloud" id="cust-tag-cloud">
          <button type="button" class="tag-chip ${state.filters.tag === "all" ? "active" : ""}" data-tag="all">すべて</button>
          ${allTags
            .map(
              (t) =>
                `<button type="button" class="tag-chip ${state.filters.tag === t ? "active" : ""}" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`,
            )
            .join("")}
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する顧客がいません</h3><p>条件を変えるか、新規顧客を追加してください。</p></div>`
            : `<div class="item-list">
                ${filtered
                  .map(
                    (c) => `
                  <div class="item-card">
                    <div class="item-top">
                      <div class="item-title-wrap">
                        <h3 class="item-name">${escapeHtml(c.name)}</h3>
                        <span class="badge badge-vip">${escapeHtml(c.segment)}</span>
                        <span class="badge ${c.formAnswered ? "badge-done" : "badge-open"}">${c.formAnswered ? "フォーム回答済" : "フォーム未回答"}</span>
                      </div>
                      <div class="item-actions">
                        <button type="button" class="btn btn-sm" data-edit-cust="${escapeHtml(c.id)}">編集</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-cust="${escapeHtml(c.id)}">削除</button>
                      </div>
                    </div>
                    <div class="item-meta">
                      <span>Instagram：<strong>${escapeHtml(c.handle)}</strong></span>
                      <span>最終DM：<strong>${escapeHtml(c.lastDm || "-")}</strong></span>
                    </div>
                    <div class="btn-row">
                      ${(c.tags || []).map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`).join("")}
                    </div>
                    ${c.notes ? `<p class="item-notes">${escapeHtml(c.notes)}</p>` : ""}
                  </div>
                `,
                  )
                  .join("")}
              </div>`
        }
      </div>
    `

    document
      .getElementById("btn-add-customer")
      .addEventListener("click", () => openCustomerModal(null))
    document.getElementById("cust-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderCustomersTab()
    })
    document.getElementById("cust-segment").addEventListener("change", (e) => {
      state.filters.segment = e.target.value
      renderCustomersTab()
    })
    document.getElementById("cust-tag-cloud").addEventListener("click", (e) => {
      const btn = e.target.closest(".tag-chip")
      if (!btn) return
      state.filters.tag = btn.getAttribute("data-tag")
      renderCustomersTab()
    })
    panel.querySelectorAll("[data-edit-cust]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = state.customers.find((x) => x.id === btn.getAttribute("data-edit-cust"))
        if (target) openCustomerModal(target)
      })
    })
    panel.querySelectorAll("[data-del-cust]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-cust")
        const target = state.customers.find((x) => x.id === id)
        if (!target) return
        if (!window.confirm(`「${target.name}」さんを顧客リストから削除しますか？`)) return
        state.customers = state.customers.filter((x) => x.id !== id)
        persistState()
        renderCustomersTab()
        showToast("顧客を削除しました")
      })
    })
  }

  function openCustomerModal(cust) {
    editingCustomerId = cust ? cust.id : null
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${cust ? "顧客情報を編集" : "新規顧客を登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="cust-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-name">顧客名 *</label>
              <input type="text" id="mc-name" class="form-input" required value="${escapeHtml(cust ? cust.name : "")}" placeholder="例：小林 花子" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-handle">Instagramアカウント *</label>
              <input type="text" id="mc-handle" class="form-input" required value="${escapeHtml(cust ? cust.handle : "")}" placeholder="例：@sample_account" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-segment">顧客区分</label>
              <select id="mc-segment" class="form-select">
                ${["VIP購入者", "体験予約済", "見込み客", "要フォロー"]
                  .map(
                    (s) =>
                      `<option value="${s}" ${(cust ? cust.segment : "見込み客") === s ? "selected" : ""}>${s}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-form">回答フォーム状況</label>
              <select id="mc-form" class="form-select">
                <option value="true" ${cust && cust.formAnswered ? "selected" : ""}>回答済</option>
                <option value="false" ${!cust || !cust.formAnswered ? "selected" : ""}>未回答</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mc-tags">タグ（カンマ区切り）</label>
            <input type="text" id="mc-tags" class="form-input" value="${escapeHtml(cust ? (cust.tags || []).join(", ") : "")}" placeholder="例：リール経由, 体験レッスン, 名古屋" />
          </div>
          <div class="form-group">
            <label class="form-label" for="mc-notes">顧客メモ</label>
            <textarea id="mc-notes" class="form-textarea">${escapeHtml(cust ? cust.notes : "")}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${cust ? "更新する" : "登録する"}</button>
          </div>
        </form>
      </div>
    `
    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
      editingCustomerId = null
    }
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("cust-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("mc-name").value.trim()
      const handleRaw = document.getElementById("mc-handle").value.trim()
      if (!name || !handleRaw) return
      const handle = handleRaw.startsWith("@") ? handleRaw : `@${handleRaw}`
      const tags = document
        .getElementById("mc-tags")
        .value.split(/[,、]/)
        .map((s) => s.trim())
        .filter(Boolean)
      const payload = {
        id: editingCustomerId || `lg-${Date.now()}`,
        name,
        handle,
        segment: document.getElementById("mc-segment").value,
        formAnswered: document.getElementById("mc-form").value === "true",
        tags,
        lastDm: new Date().toISOString().slice(0, 10),
        notes: document.getElementById("mc-notes").value.trim(),
      }
      if (editingCustomerId) {
        state.customers = state.customers.map((x) => (x.id === editingCustomerId ? payload : x))
        showToast("顧客情報を更新しました")
      } else {
        state.customers.unshift(payload)
        showToast("新しい顧客を登録しました")
      }
      persistState()
      closeModal()
      renderCustomersTab()
    })
  }

  // Tab 2: Auto-reply & Answer Form Builder
  function renderAutomationTab() {
    const panel = document.getElementById("tab-automation")
    const testKw = (state.testKeyword || "").trim()
    const matched = state.rules.find(
      (r) => r.enabled && testKw && (r.keyword === testKw || testKw.includes(r.keyword)),
    )

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">自動応答・回答フォーム新規作成</h2>
          <p class="card-subtitle">キーワード反応時のDM返信文と、セットで送る回答フォーム項目を設計します。</p>
          <form id="rule-create-form" style="margin-top:12px;">
            <div class="form-group">
              <label class="form-label" for="r-name">ルール名 *</label>
              <input type="text" id="r-name" class="form-input" required placeholder="例：リール「クーポン」コメント自動返信" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="r-trigger">発火トリガー</label>
                <select id="r-trigger" class="form-select">
                  <option value="投稿・リールコメント">投稿・リールコメント</option>
                  <option value="ストーリーズ返信">ストーリーズ返信</option>
                  <option value="DMキーワード受信">DMキーワード受信</option>
                  <option value="ライブコメント">ライブコメント</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="r-keyword">反応キーワード *</label>
                <input type="text" id="r-keyword" class="form-input" required placeholder="例：クーポン" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="r-reply">自動返信DM本文 *</label>
              <textarea id="r-reply" class="form-textarea" required placeholder="例：コメントありがとうございます！初回クーポンをお送りします。"></textarea>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="r-form-title">添付する回答フォーム名</label>
                <input type="text" id="r-form-title" class="form-input" placeholder="例：初回アンケートフォーム" />
              </div>
              <div class="form-group">
                <label class="form-label" for="r-tag">自動付与タグ</label>
                <input type="text" id="r-tag" class="form-input" placeholder="例：クーポン希望" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="r-fields">回答フォーム設問（カンマ区切り）</label>
              <input type="text" id="r-fields" class="form-input" placeholder="例：お名前, ご希望メニュー, 来店希望曜日" />
            </div>
            <button type="submit" class="btn btn-primary">自動応答ルールを追加</button>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title">キーワード応答シミュレーター</h2>
          <p class="card-subtitle">フォロワーがコメント・DMする言葉を入力して、稼働中ルールの返答を確認できます。</p>
          <div class="form-group" style="margin-top:12px;">
            <label class="form-label" for="sim-kw">テスト入力ワード（例：詳細 / 体験 / 見積）</label>
            <input type="text" id="sim-kw" class="form-input" value="${escapeHtml(state.testKeyword)}" />
          </div>
          <div class="dm-preview">
            <div class="dm-user">${escapeHtml(testKw || "（キーワードを入力）")}</div>
            ${
              matched
                ? `<div class="dm-bot">
                    <strong>【発火ルール】${escapeHtml(matched.name)}</strong>\n${escapeHtml(matched.replyText)}
                    ${
                      matched.formFields && matched.formFields.length > 0
                        ? `<div class="form-preview-fields">
                            <div style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">📋 ${escapeHtml(matched.formTitle)}</div>
                            ${matched.formFields.map((f) => `<div class="form-preview-pill">設問：${escapeHtml(f)}</div>`).join("")}
                          </div>`
                        : ""
                    }
                    <div style="margin-top:8px;font-size:0.75rem;color:var(--primary);">自動付与タグ：#${escapeHtml(matched.addTag || "なし")}</div>
                  </div>`
                : `<div class="dm-bot">一致する稼働中ルールがありません。左のフォームから追加するか、別キーワードをお試しください。</div>`
            }
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">登録済み自動応答＆回答フォーム（${state.rules.length}件）</h2>
        <div class="item-list" style="margin-top:12px;">
          ${state.rules
            .map(
              (r) => `
            <div class="item-card">
              <div class="item-top">
                <div class="item-title-wrap">
                  <h3 class="item-name">${escapeHtml(r.name)}</h3>
                  <span class="badge ${r.enabled ? "badge-on" : "badge-off"}">${r.enabled ? "稼働中" : "停止中"}</span>
                </div>
                <div class="item-actions">
                  <button type="button" class="btn btn-sm" data-test-kw="${escapeHtml(r.keyword)}">テスト</button>
                  <button type="button" class="btn btn-sm" data-toggle-rule="${escapeHtml(r.id)}">${r.enabled ? "停止する" : "稼働する"}</button>
                  <button type="button" class="btn btn-danger btn-sm" data-del-rule="${escapeHtml(r.id)}">削除</button>
                </div>
              </div>
              <div class="item-meta">
                <span>トリガー：<strong>${escapeHtml(r.triggerType)}</strong></span>
                <span>キーワード：<strong>「${escapeHtml(r.keyword)}」</strong></span>
                <span>付与タグ：<strong>#${escapeHtml(r.addTag || "なし")}</strong></span>
              </div>
              <p class="item-notes">${escapeHtml(r.replyText)}</p>
              ${
                r.formFields && r.formFields.length > 0
                  ? `<div class="btn-row">
                      <span style="font-size:0.78rem;font-weight:700;color:var(--text-muted);">📋 ${escapeHtml(r.formTitle)}：</span>
                      ${r.formFields.map((f) => `<span class="tag-pill">${escapeHtml(f)}</span>`).join("")}
                    </div>`
                  : ""
              }
            </div>
          `,
            )
            .join("")}
        </div>
      </div>
    `

    document.getElementById("sim-kw").addEventListener("input", (e) => {
      state.testKeyword = e.target.value
      renderAutomationTab()
    })

    document.getElementById("rule-create-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("r-name").value.trim()
      const keyword = document.getElementById("r-keyword").value.trim()
      const replyText = document.getElementById("r-reply").value.trim()
      if (!name || !keyword || !replyText) return
      const fields = document
        .getElementById("r-fields")
        .value.split(/[,、]/)
        .map((s) => s.trim())
        .filter(Boolean)
      state.rules.unshift({
        id: `ar-${Date.now()}`,
        name,
        triggerType: document.getElementById("r-trigger").value,
        keyword,
        replyText,
        formTitle: document.getElementById("r-form-title").value.trim() || "回答フォーム",
        formFields: fields,
        addTag: document.getElementById("r-tag").value.trim() || "自動応答",
        enabled: true,
      })
      state.testKeyword = keyword
      persistState()
      renderAutomationTab()
      showToast("自動応答ルールを追加しました")
    })

    panel.querySelectorAll("[data-test-kw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.testKeyword = btn.getAttribute("data-test-kw")
        renderAutomationTab()
      })
    })
    panel.querySelectorAll("[data-toggle-rule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-rule")
        state.rules = state.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
        persistState()
        renderAutomationTab()
      })
    })
    panel.querySelectorAll("[data-del-rule]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-rule")
        if (!window.confirm("この自動応答ルールを削除しますか？")) return
        state.rules = state.rules.filter((r) => r.id !== id)
        persistState()
        renderAutomationTab()
        showToast("自動応答ルールを削除しました")
      })
    })
  }

  // Tab 3: Chat History & Memos
  function renderChatsTab() {
    const panel = document.getElementById("tab-chats")
    const filtered = state.chats.filter((c) => {
      if (state.filters.chatStatus !== "all" && c.status !== state.filters.chatStatus) return false
      return true
    })

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">チャット対応履歴メモを記録</h2>
          <p class="card-subtitle">DM個別対応の内容・担当者・ステータスを残してチーム内で引き継ぎます。</p>
          <form id="chat-log-form" style="margin-top:12px;">
            <div class="form-group">
              <label class="form-label" for="ch-customer">対象顧客</label>
              <select id="ch-customer" class="form-select">
                ${state.customers
                  .map(
                    (c) =>
                      `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（${escapeHtml(c.handle)}）</option>`,
                  )
                  .join("")}
                <option value="other">その他（新規DM顧客）</option>
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ch-channel">チャネル</label>
                <select id="ch-channel" class="form-select">
                  <option value="Instagram DM">Instagram DM</option>
                  <option value="回答フォーム＋DM">回答フォーム＋DM</option>
                  <option value="ストーリーズ返信">ストーリーズ返信</option>
                  <option value="リールコメント自動応答">リールコメント自動応答</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="ch-status">対応ステータス</label>
                <select id="ch-status" class="form-select">
                  <option value="要返信">要返信</option>
                  <option value="対応中">対応中</option>
                  <option value="完了">完了</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="ch-staff">担当者</label>
              <input type="text" id="ch-staff" class="form-input" placeholder="例：CS・林" value="EC担当・佐々木" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ch-summary">対応内容メモ *</label>
              <textarea id="ch-summary" class="form-textarea" required placeholder="問い合わせ内容と次のアクションを記入..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">対応履歴を追加</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">チャット対応履歴一覧（${filtered.length}件）</h2>
              <p class="card-subtitle">ワンクリックで「完了」へ更新できます。</p>
            </div>
            <select id="chat-status-filter" class="form-select" style="width:auto;min-width:140px;">
              <option value="all" ${state.filters.chatStatus === "all" ? "selected" : ""}>すべて表示</option>
              <option value="要返信" ${state.filters.chatStatus === "要返信" ? "selected" : ""}>要返信</option>
              <option value="対応中" ${state.filters.chatStatus === "対応中" ? "selected" : ""}>対応中</option>
              <option value="完了" ${state.filters.chatStatus === "完了" ? "selected" : ""}>完了</option>
            </select>
          </div>

          ${
            filtered.length === 0
              ? `<div class="empty-state"><h3>該当する対応履歴がありません</h3></div>`
              : `<div class="item-list">
                  ${filtered
                    .map(
                      (ch) => `
                    <div class="item-card">
                      <div class="item-top">
                        <div class="item-title-wrap">
                          <h3 class="item-name">${escapeHtml(ch.customerName)}</h3>
                          <span class="badge ${ch.status === "完了" ? "badge-done" : "badge-open"}">${escapeHtml(ch.status)}</span>
                        </div>
                        <div class="item-actions">
                          ${
                            ch.status !== "完了"
                              ? `<button type="button" class="btn btn-primary btn-sm" data-done-chat="${escapeHtml(ch.id)}">完了にする</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-danger btn-sm" data-del-chat="${escapeHtml(ch.id)}">削除</button>
                        </div>
                      </div>
                      <div class="item-meta">
                        <span>日時：<strong>${escapeHtml(ch.date)}</strong></span>
                        <span>経路：${escapeHtml(ch.channel)}</span>
                        <span>担当：${escapeHtml(ch.staff || "未設定")}</span>
                      </div>
                      <p class="item-notes">${escapeHtml(ch.summary)}</p>
                    </div>
                  `,
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `

    document.getElementById("chat-status-filter").addEventListener("change", (e) => {
      state.filters.chatStatus = e.target.value
      renderChatsTab()
    })

    document.getElementById("chat-log-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const summary = document.getElementById("ch-summary").value.trim()
      if (!summary) return
      const cid = document.getElementById("ch-customer").value
      const cust = state.customers.find((c) => c.id === cid)
      const now = new Date()
      const stamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`
      state.chats.unshift({
        id: `ch-${Date.now()}`,
        customerId: cid,
        customerName: cust ? `${cust.name}（${cust.handle}）` : "新規DM顧客",
        channel: document.getElementById("ch-channel").value,
        staff: document.getElementById("ch-staff").value.trim() || "担当者",
        status: document.getElementById("ch-status").value,
        date: stamp,
        summary,
      })
      persistState()
      renderChatsTab()
      showToast("対応履歴メモを追加しました")
    })

    panel.querySelectorAll("[data-done-chat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-done-chat")
        state.chats = state.chats.map((c) => (c.id === id ? { ...c, status: "完了" } : c))
        persistState()
        renderChatsTab()
        showToast("ステータスを完了に更新しました")
      })
    })
    panel.querySelectorAll("[data-del-chat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-chat")
        if (!window.confirm("この対応履歴を削除しますか？")) return
        state.chats = state.chats.filter((c) => c.id !== id)
        persistState()
        renderChatsTab()
        showToast("対応履歴を削除しました")
      })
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
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。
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
            顧客リストの全件をExcelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">顧客CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            顧客リスト・自動応答ルール・チャット対応履歴をまとめてJSON形式で保存・復元できます。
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
            日本企業・店舗向けのサンプル顧客6件を復元するか、全データを0件へ初期化します。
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
        "顧客名",
        "Instagramアカウント",
        "顧客区分",
        "タグ",
        "フォーム回答",
        "最終DM日",
        "メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.customers.map((c) => [
        c.id,
        c.name,
        c.handle,
        c.segment,
        (c.tags || []).join(" / "),
        c.formAnswered ? "回答済" : "未回答",
        c.lastDm,
        c.notes,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`lgram-daitai-customers-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `lgram-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.customers)) {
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
      if (!window.confirm("現在のデータをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("顧客・自動応答・チャット履歴をすべて0件に初期化しますか？")) return
      state.customers = []
      state.rules = []
      state.chats = []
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
    if (tabName === "customers") renderCustomersTab()
    if (tabName === "automation") renderAutomationTab()
    if (tabName === "chats") renderChatsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderCustomersTab()
    renderAutomationTab()
    renderChatsTab()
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
