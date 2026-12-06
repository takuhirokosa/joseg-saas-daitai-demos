;(() => {
  "use strict"

  const STORAGE_KEY = "benchmarkemail_daitai_board_v1"
  const IDB_NAME = "benchmarkemail_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "benchmarkemail-board-data.json"

  const STATUS_LABELS = {
    sent: "配信済",
    scheduled: "配信予約中",
    draft: "下書き",
  }

  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))

  let state = {
    version: 1,
    lists: [],
    campaigns: [],
  }

  let editingCampaignId = null
  let editingListId = null

  const filters = {
    keyword: "",
    listId: "all",
    status: "all",
  }

  let fsDirHandle = null
  let fsPendingHandle = null
  let lastSavedAt = ""
  let toastTimer = null

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
  }

  function formatDateTime(date) {
    return `${formatDate(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  }

  function offsetDays(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return formatDate(d)
  }

  function pct(part, total) {
    if (!total) return "0.0%"
    return `${((part / total) * 100).toFixed(1)}%`
  }

  function createSeedState() {
    const nowStamp = formatDateTime(new Date())
    return {
      version: 1,
      lists: [
        {
          id: "LST-001",
          name: "既存法人クライアント（保守・定期契約）",
          count: 380,
          cadence: "月1〜2回（第1火曜 10:00）",
          rule: "契約窓口担当者のみ／メンテナンス告知・事例配信",
        },
        {
          id: "LST-002",
          name: "Web資料請求・ホワイトペーパー読者",
          count: 1420,
          cadence: "隔週水曜 11:00",
          rule: "直近18ヶ月以内のオプトイン取得済／配信停止除外",
        },
        {
          id: "LST-003",
          name: "展示会・セミナー名刺交換リスト",
          count: 860,
          cadence: "月2回（木曜 14:00）",
          rule: "名刺交換後のお礼メール到達確認済アドレス",
        },
        {
          id: "LST-004",
          name: "休眠・見積失注フォローリスト",
          count: 540,
          cadence: "月1回（月末金曜 10:00）",
          rule: "最終商談から6ヶ月以上経過・開封ゼロ3回連続で除外",
        },
      ],
      campaigns: [
        {
          id: "BM-001",
          subject: "【導入事例】社員12名の受発注転記を月42時間削減したチェック表",
          listId: "LST-002",
          status: "sent",
          date: offsetDays(-6),
          time: "11:00",
          owner: "広報・佐々木",
          sent: 1410,
          opened: 542,
          clicked: 118,
          memo: "件名A/Bテストで「数字入り件名」が開封率38.4%で勝利。資料ダウンロード19件・個別相談2件を獲得。",
          updatedAt: nowStamp,
        },
        {
          id: "BM-002",
          subject: "【重要なお知らせ】冬季メンテナンス日程と緊急連絡窓口のご案内",
          listId: "LST-001",
          status: "sent",
          date: offsetDays(-4),
          time: "10:00",
          owner: "カスタマーサクセス・森田",
          sent: 380,
          opened: 296,
          clicked: 54,
          memo: "既存法人向けのため開封率77.9%と非常に良好。バウンス3件を確認し担当者変更を反映済み。",
          updatedAt: nowStamp,
        },
        {
          id: "BM-003",
          subject: "名古屋・東海エリア限定：業務サブスク棚卸し無料オンライン相談会",
          listId: "LST-003",
          status: "sent",
          date: offsetDays(-2),
          time: "14:00",
          owner: "営業企画・高橋",
          sent: 845,
          opened: 312,
          clicked: 67,
          memo: "地域名を件名冒頭に入れたことでクリック率7.9%に改善。配信後90分以内に申込が集中。",
          updatedAt: nowStamp,
        },
        {
          id: "BM-004",
          subject: "【来週開催】経理・総務の二重入力をなくす無料Webセミナー（残席8名）",
          listId: "LST-002",
          status: "scheduled",
          date: offsetDays(2),
          time: "11:00",
          owner: "広報・佐々木",
          sent: 1420,
          opened: 0,
          clicked: 0,
          memo: "HTMLメール＋テキスト併用で予約済。冒頭に申込ボタンを配置してスマホ開封時の離脱を防ぐ設計。",
          updatedAt: nowStamp,
        },
        {
          id: "BM-005",
          subject: "【再提案のご案内】月額固定費を見直したい企業様向け 比較シート無料配布",
          listId: "LST-004",
          status: "scheduled",
          date: offsetDays(5),
          time: "10:00",
          owner: "営業企画・高橋",
          sent: 540,
          opened: 0,
          clicked: 0,
          memo: "休眠掘り起こし向け。装飾を抑えたシンプルテキスト形式で個人宛て感を出すテストを実施予定。",
          updatedAt: nowStamp,
        },
        {
          id: "BM-006",
          subject: "2027年春の新機能ロードマップ先行公開＆モニター企業募集",
          listId: "LST-001",
          status: "draft",
          date: offsetDays(10),
          time: "10:00",
          owner: "カスタマーサクセス・森田",
          sent: 380,
          opened: 0,
          clicked: 0,
          memo: "モニター特典の記載内容を代表確認中。承認後にテスト配信して予約確定する予定。",
          updatedAt: nowStamp,
        },
      ],
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function generateId(prefix, list) {
    let maxNum = 0
    const regex = new RegExp(`^${prefix}-(\\d+)$`)
    for (const row of list) {
      const m = String(row.id || "").match(regex)
      if (m) {
        const num = Number(m[1])
        if (num > maxNum) maxNum = num
      }
    }
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function showToast(message) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3000)
  }

  function normalizeState(raw) {
    const nowStamp = formatDateTime(new Date())
    const lists = Array.isArray(raw?.lists)
      ? raw.lists
          .filter((l) => l && typeof l.name === "string" && l.name.trim())
          .map((l, idx) => ({
            id:
              typeof l.id === "string" && l.id.trim()
                ? l.id.trim()
                : `LST-${String(idx + 1).padStart(3, "0")}`,
            name: l.name.trim(),
            count: Math.max(0, Number(l.count) || 0),
            cadence: typeof l.cadence === "string" ? l.cadence.trim() : "",
            rule: typeof l.rule === "string" ? l.rule.trim() : "",
          }))
      : []

    const campaigns = Array.isArray(raw?.campaigns)
      ? raw.campaigns
          .filter((c) => c && typeof c.subject === "string" && c.subject.trim())
          .map((c, idx) => ({
            id:
              typeof c.id === "string" && c.id.trim()
                ? c.id.trim()
                : `BM-${String(idx + 1).padStart(3, "0")}`,
            subject: c.subject.trim(),
            listId: typeof c.listId === "string" ? c.listId.trim() : "",
            status: VALID_STATUSES.has(c.status) ? c.status : "draft",
            date: typeof c.date === "string" ? c.date.trim() : offsetDays(0),
            time: typeof c.time === "string" ? c.time.trim() : "",
            owner: typeof c.owner === "string" ? c.owner.trim() : "",
            sent: Math.max(0, Number(c.sent) || 0),
            opened: Math.max(0, Number(c.opened) || 0),
            clicked: Math.max(0, Number(c.clicked) || 0),
            memo: typeof c.memo === "string" ? c.memo : "",
            updatedAt: typeof c.updatedAt === "string" && c.updatedAt ? c.updatedAt : nowStamp,
          }))
      : []

    return { version: 1, lists, campaigns }
  }

  // --- IndexedDB for File System Access API ---
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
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

  async function idbSetHandle(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  }

  async function idbGetHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly")
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => {
        db.close()
        resolve(req.result || null)
      }
      req.onerror = () => {
        db.close()
        reject(req.error)
      }
    })
  }

  async function idbClearHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  }

  function isFsSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function writeStateToFolder(handle) {
    const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function readStateFromFolder(handle) {
    try {
      const fileHandle = await handle.getFileHandle(DATA_FILENAME, { create: false })
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  function saveLocalOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatDateTime(new Date())
    } catch {
      // Ignore quota errors
    }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        state = createSeedState()
        saveLocalOnly()
        return
      }
      state = normalizeState(JSON.parse(raw))
    } catch {
      state = createSeedState()
      saveLocalOnly()
    }
  }

  async function saveState() {
    saveLocalOnly()
    if (fsDirHandle) {
      try {
        await writeStateToFolder(fsDirHandle)
        lastSavedAt = formatDateTime(new Date())
      } catch {
        fsPendingHandle = fsDirHandle
        fsDirHandle = null
        showToast(
          "フォルダへの自動保存に失敗しました。再接続してください（localStorageには保存済み）",
        )
      }
    }
    renderStorageStatus()
  }

  async function restoreSavedFolderHandle() {
    if (!isFsSupported()) {
      renderStorageStatus()
      return
    }
    try {
      const handle = await idbGetHandle()
      if (!handle) {
        renderStorageStatus()
        return
      }
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsDirHandle = handle
        fsPendingHandle = null
        const folderState = await readStateFromFolder(handle)
        if (folderState) {
          state = folderState
          saveLocalOnly()
          renderAll()
        }
      } else {
        fsPendingHandle = handle
        fsDirHandle = null
      }
    } catch {
      fsDirHandle = null
      fsPendingHandle = null
    }
    renderStorageStatus()
  }

  async function connectFolder() {
    if (!isFsSupported()) {
      showToast("お使いのブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で動作します）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const existing = await readStateFromFolder(handle)
      if (existing) {
        const shouldLoad = window.confirm(
          `選択したフォルダ「${handle.name}」に既存データ（${DATA_FILENAME}）が見つかりました。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データで上書き保存する`,
        )
        if (shouldLoad) {
          state = existing
          resetAllEditStates()
        }
      }
      fsDirHandle = handle
      fsPendingHandle = null
      await idbSetHandle(handle)
      await saveState()
      renderAll()
      showToast(`フォルダ「${handle.name}」への自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの選択に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!fsPendingHandle) {
      await connectFolder()
      return
    }
    try {
      const perm = await fsPendingHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsDirHandle = fsPendingHandle
        fsPendingHandle = null
        const folderState = await readStateFromFolder(fsDirHandle)
        if (folderState) {
          const shouldLoad = window.confirm(
            `フォルダ「${fsDirHandle.name}」のデータ（${DATA_FILENAME}）を読み込みますか？\n\nOK：フォルダのデータを読み込む\nキャンセル：現在の画面データで上書き保存する`,
          )
          if (shouldLoad) {
            state = folderState
            resetAllEditStates()
          }
        }
        await saveState()
        renderAll()
        showToast(`フォルダ「${fsDirHandle.name}」へ再接続しました`)
      } else {
        showToast("フォルダへのアクセス許可が得られませんでした")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました")
    }
  }

  async function disconnectFolder() {
    if (
      !window.confirm(
        "フォルダ自動保存の連携を解除して、ブラウザ内保存（localStorage）のみに戻しますか？",
      )
    ) {
      return
    }
    fsDirHandle = null
    fsPendingHandle = null
    try {
      await idbClearHandle()
    } catch {
      // Ignore
    }
    renderStorageStatus()
    showToast("フォルダ連携を解除しました（localStorageへ保存継続）")
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", String(isActive))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function getListById(id) {
    return state.lists.find((l) => l.id === id)
  }

  function renderStorageStatus() {
    const bar = document.getElementById("storage-bar")
    const barText = document.getElementById("storage-status-text")
    const btnBarConnect = document.getElementById("btn-bar-connect")
    const btnBarReconnect = document.getElementById("btn-bar-reconnect")

    const dataStatus = document.getElementById("data-fs-status")
    const btnFsConnect = document.getElementById("btn-fs-connect")
    const btnFsReconnect = document.getElementById("btn-fs-reconnect")
    const btnFsDisconnect = document.getElementById("btn-fs-disconnect")

    bar.classList.remove("is-connected", "is-reconnect")
    const timeSuffix = lastSavedAt ? `（最終保存: ${lastSavedAt}）` : ""

    if (!isFsSupported()) {
      const msg = `保存先: ブラウザ内保存（localStorage）※フォルダ自動保存非対応ブラウザ ${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.classList.add("hidden")
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
      return
    }

    if (fsDirHandle) {
      bar.classList.add("is-connected")
      const msg = `保存先: PCフォルダ自動保存中「${fsDirHandle.name}/${DATA_FILENAME}」${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.classList.remove("hidden")
      btnFsConnect.textContent = "保存フォルダを変更"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else if (fsPendingHandle) {
      bar.classList.add("is-reconnect")
      const msg = `保存先: ブラウザ内保存（前回フォルダ「${fsPendingHandle.name}」への再接続待ち）${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnFsConnect.classList.remove("hidden")
      btnFsConnect.textContent = "別のフォルダを選択"
      btnFsReconnect.classList.remove("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else {
      const msg = `保存先: ブラウザ内保存（localStorage）${timeSuffix}`
      barText.textContent = msg
      dataStatus.textContent = msg
      btnBarConnect.classList.remove("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.classList.remove("hidden")
      btnFsConnect.textContent = "保存フォルダを選択"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
    }
  }

  function renderSelects() {
    const filterSel = document.getElementById("filter-list")
    const formSel = document.getElementById("c-list")
    const prevFilter = filterSel.value
    const prevForm = formSel.value

    filterSel.innerHTML =
      `<option value="all">すべての読者リスト</option>` +
      state.lists
        .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
        .join("")

    if (state.lists.length === 0) {
      formSel.innerHTML = `<option value="">（先に読者リストを登録してください）</option>`
    } else {
      formSel.innerHTML = state.lists
        .map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name)}</option>`)
        .join("")
    }

    if (prevFilter && [...filterSel.options].some((o) => o.value === prevFilter)) {
      filterSel.value = prevFilter
    }
    if (prevForm && [...formSel.options].some((o) => o.value === prevForm)) {
      formSel.value = prevForm
    }
  }

  function renderKpis() {
    const delivered = state.campaigns.filter((c) => c.status === "sent" && c.sent > 0)
    const totalSent = delivered.reduce((a, b) => a + b.sent, 0)
    const totalOpened = delivered.reduce((a, b) => a + b.opened, 0)
    const totalClicked = delivered.reduce((a, b) => a + b.clicked, 0)
    const listTotal = state.lists.reduce((a, b) => a + (Number(b.count) || 0), 0)

    document.getElementById("kpi-total").textContent = `${state.campaigns.length}件`
    document.getElementById("kpi-open-rate").textContent = pct(totalOpened, totalSent)
    document.getElementById("kpi-click-rate").textContent = pct(totalClicked, totalSent)
    document.getElementById("kpi-list-total").textContent = `${listTotal.toLocaleString()}名`
  }

  function renderCampaignList() {
    const kw = filters.keyword.trim().toLowerCase()
    const filtered = state.campaigns.filter((c) => {
      if (filters.listId !== "all" && c.listId !== filters.listId) return false
      if (filters.status !== "all" && c.status !== filters.status) return false
      if (kw) {
        const listObj = getListById(c.listId)
        const hay =
          `${c.id} ${c.subject} ${c.owner} ${c.memo} ${listObj ? listObj.name : ""}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    document.getElementById("list-count-text").textContent =
      `${filtered.length}件を表示中（全${state.campaigns.length}件）`

    const container = document.getElementById("campaign-list")
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">条件に一致する配信予約・履歴がありません。</div>`
      return
    }

    container.innerHTML = filtered
      .map((c) => {
        const listObj = getListById(c.listId)
        const statusOptions = Object.entries(STATUS_LABELS)
          .map(
            ([k, label]) =>
              `<option value="${k}" ${c.status === k ? "selected" : ""}>${escapeHtml(label)}</option>`,
          )
          .join("")

        return `
        <article class="record-card status-${escapeHtml(c.status)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(c.id)}</div>
              <h3 class="record-title">${escapeHtml(c.subject)}</h3>
              <div class="record-sub">
                対象リスト: ${escapeHtml(listObj ? listObj.name : "未設定")} ／ 配信日: ${escapeHtml(c.date || "-")}${c.time ? ` ${escapeHtml(c.time)}` : ""} ／ 担当: ${escapeHtml(c.owner || "未記入")}
              </div>
            </div>
            <div class="record-badges">
              <span class="badge badge-status-${escapeHtml(c.status)}">${escapeHtml(STATUS_LABELS[c.status] || c.status)}</span>
            </div>
          </div>

          <div class="metrics-strip">
            <div class="metric-pill">送信数<strong>${Number(c.sent).toLocaleString()}件</strong></div>
            <div class="metric-pill">開封数（開封率）<strong>${Number(c.opened).toLocaleString()}件（${pct(c.opened, c.sent)}）</strong></div>
            <div class="metric-pill">クリック数（率）<strong>${Number(c.clicked).toLocaleString()}件（${pct(c.clicked, c.sent)}）</strong></div>
          </div>

          ${c.memo ? `<div class="record-memo">${escapeHtml(c.memo)}</div>` : ""}

          <div class="record-footer">
            <div class="quick-status-wrap">
              <select class="quick-status-select" data-quick-status="${escapeHtml(c.id)}" aria-label="ステータス変更">
                ${statusOptions}
              </select>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-campaign="${escapeHtml(c.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-campaign="${escapeHtml(c.id)}">削除</button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderReaderListMaster() {
    document.getElementById("list-master-count-badge").textContent = `${state.lists.length}件`
    const container = document.getElementById("reader-list-master")
    if (state.lists.length === 0) {
      container.innerHTML = `<div class="empty-state">読者リストがまだ登録されていません。</div>`
      return
    }
    container.innerHTML = state.lists
      .map((l) => {
        const usedCount = state.campaigns.filter((c) => c.listId === l.id).length
        return `
        <article class="record-card">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">${escapeHtml(l.id)}</div>
              <h3 class="record-title">${escapeHtml(l.name)}</h3>
              <div class="record-sub">推奨配信ペース: ${escapeHtml(l.cadence || "未設定")}</div>
            </div>
            <div class="record-badges">
              <span class="badge badge-primary">${Number(l.count).toLocaleString()}名</span>
              <span class="badge badge-accent">配信紐づけ ${usedCount}件</span>
            </div>
          </div>
          ${l.rule ? `<div class="record-memo">抽出条件・運用ルール: ${escapeHtml(l.rule)}</div>` : ""}
          <div class="record-footer">
            <span></span>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-edit-list="${escapeHtml(l.id)}">編集</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-list="${escapeHtml(l.id)}">削除</button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderAll() {
    renderSelects()
    renderKpis()
    renderCampaignList()
    renderReaderListMaster()
    renderStorageStatus()
  }

  function resetCampaignForm() {
    editingCampaignId = null
    document.getElementById("campaign-form").reset()
    document.getElementById("c-id").value = ""
    document.getElementById("c-date").value = offsetDays(0)
    document.getElementById("form-heading").textContent = "新規メルマガ配信の登録"
    document.getElementById("btn-submit-campaign").textContent = "この内容で保存する"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function resetListForm() {
    editingListId = null
    document.getElementById("list-form").reset()
    document.getElementById("l-id").value = ""
    document.getElementById("list-edit-banner").classList.add("hidden")
    document.getElementById("btn-list-submit").textContent = "読者リストを追加"
  }

  function resetAllEditStates() {
    resetCampaignForm()
    resetListForm()
  }

  function syncStatusChips() {
    document.querySelectorAll("#status-chips .chip-btn").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.chipStatus === filters.status)
    })
  }

  // --- Event bindings ---
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  document.getElementById("btn-header-new").addEventListener("click", () => {
    resetCampaignForm()
    switchTab("form")
  })

  document.getElementById("btn-list-new").addEventListener("click", () => {
    resetCampaignForm()
    switchTab("form")
  })

  document.getElementById("btn-bar-data").addEventListener("click", () => switchTab("data"))
  document.getElementById("btn-bar-connect").addEventListener("click", connectFolder)
  document.getElementById("btn-bar-reconnect").addEventListener("click", reconnectFolder)
  document.getElementById("btn-fs-connect").addEventListener("click", connectFolder)
  document.getElementById("btn-fs-reconnect").addEventListener("click", reconnectFolder)
  document.getElementById("btn-fs-disconnect").addEventListener("click", disconnectFolder)

  document.getElementById("filter-keyword").addEventListener("input", (e) => {
    filters.keyword = e.target.value
    renderCampaignList()
  })

  document.getElementById("filter-list").addEventListener("change", (e) => {
    filters.listId = e.target.value
    renderCampaignList()
  })

  document.getElementById("filter-status").addEventListener("change", (e) => {
    filters.status = e.target.value
    syncStatusChips()
    renderCampaignList()
  })

  document.getElementById("status-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("button[data-chip-status]")
    if (!chip) return
    filters.status = chip.dataset.chipStatus
    document.getElementById("filter-status").value = filters.status
    syncStatusChips()
    renderCampaignList()
  })

  document.getElementById("btn-reset-filters").addEventListener("click", () => {
    filters.keyword = ""
    filters.listId = "all"
    filters.status = "all"
    document.getElementById("filter-keyword").value = ""
    document.getElementById("filter-list").value = "all"
    document.getElementById("filter-status").value = "all"
    syncStatusChips()
    renderCampaignList()
  })

  document.getElementById("campaign-list").addEventListener("change", async (e) => {
    const sel = e.target.closest("select[data-quick-status]")
    if (!sel) return
    const item = state.campaigns.find((c) => c.id === sel.dataset.quickStatus)
    if (!item || !VALID_STATUSES.has(sel.value)) return
    item.status = sel.value
    item.updatedAt = formatDateTime(new Date())
    await saveState()
    renderAll()
    showToast(`ステータスを「${STATUS_LABELS[item.status]}」に変更しました`)
  })

  document.getElementById("campaign-list").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("button[data-edit-campaign]")
    if (editBtn) {
      const item = state.campaigns.find((c) => c.id === editBtn.dataset.editCampaign)
      if (!item) return
      editingCampaignId = item.id
      renderSelects()
      document.getElementById("c-id").value = item.id
      document.getElementById("c-subject").value = item.subject
      document.getElementById("c-list").value = item.listId
      document.getElementById("c-status").value = item.status
      document.getElementById("c-date").value = item.date
      document.getElementById("c-time").value = item.time || ""
      document.getElementById("c-owner").value = item.owner || ""
      document.getElementById("c-sent").value = item.sent
      document.getElementById("c-opened").value = item.opened
      document.getElementById("c-clicked").value = item.clicked
      document.getElementById("c-memo").value = item.memo || ""
      document.getElementById("form-heading").textContent = "メルマガ配信記録の編集"
      document.getElementById("btn-submit-campaign").textContent = "変更を保存する"
      document.getElementById("form-edit-banner-text").textContent =
        `編集中: ${item.id} ${item.subject}`
      document.getElementById("form-edit-banner").classList.remove("hidden")
      switchTab("form")
      return
    }

    const delBtn = e.target.closest("button[data-delete-campaign]")
    if (delBtn) {
      const idx = state.campaigns.findIndex((c) => c.id === delBtn.dataset.deleteCampaign)
      if (idx === -1) return
      const target = state.campaigns[idx]
      if (!window.confirm(`「${target.subject}」を削除してよろしいですか？`)) return
      state.campaigns.splice(idx, 1)
      if (editingCampaignId === target.id) resetCampaignForm()
      await saveState()
      renderAll()
      showToast("配信記録を削除しました")
    }
  })

  document.getElementById("campaign-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const subject = document.getElementById("c-subject").value.trim()
    const listId = document.getElementById("c-list").value
    const date = document.getElementById("c-date").value
    if (!subject || !date) {
      showToast("メール件名と配信日は必須入力です")
      return
    }
    const payload = {
      id: editingCampaignId || generateId("BM", state.campaigns),
      subject,
      listId,
      status: document.getElementById("c-status").value,
      date,
      time: document.getElementById("c-time").value.trim(),
      owner: document.getElementById("c-owner").value.trim(),
      sent: Math.max(0, Number(document.getElementById("c-sent").value) || 0),
      opened: Math.max(0, Number(document.getElementById("c-opened").value) || 0),
      clicked: Math.max(0, Number(document.getElementById("c-clicked").value) || 0),
      memo: document.getElementById("c-memo").value.trim(),
      updatedAt: formatDateTime(new Date()),
    }
    if (editingCampaignId) {
      const idx = state.campaigns.findIndex((c) => c.id === editingCampaignId)
      if (idx !== -1) state.campaigns[idx] = payload
      showToast("配信記録を更新しました")
    } else {
      state.campaigns.unshift(payload)
      showToast("新規配信を登録しました")
    }
    await saveState()
    resetCampaignForm()
    renderAll()
    switchTab("list")
  })

  document.getElementById("btn-reset-form").addEventListener("click", resetCampaignForm)
  document.getElementById("btn-cancel-edit").addEventListener("click", resetCampaignForm)

  // Reader list master events
  document.getElementById("list-form").addEventListener("submit", async (e) => {
    e.preventDefault()
    const name = document.getElementById("l-name").value.trim()
    if (!name) {
      showToast("読者リスト名を入力してください")
      return
    }
    const payload = {
      id: editingListId || generateId("LST", state.lists),
      name,
      count: Math.max(0, Number(document.getElementById("l-count").value) || 0),
      cadence: document.getElementById("l-cadence").value.trim(),
      rule: document.getElementById("l-rule").value.trim(),
    }
    if (editingListId) {
      const idx = state.lists.findIndex((l) => l.id === editingListId)
      if (idx !== -1) state.lists[idx] = payload
      showToast("読者リストを更新しました")
    } else {
      state.lists.push(payload)
      showToast("読者リストを追加しました")
    }
    await saveState()
    resetListForm()
    renderAll()
  })

  document.getElementById("btn-list-cancel").addEventListener("click", resetListForm)

  document.getElementById("reader-list-master").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("button[data-edit-list]")
    if (editBtn) {
      const l = state.lists.find((row) => row.id === editBtn.dataset.editList)
      if (!l) return
      editingListId = l.id
      document.getElementById("l-id").value = l.id
      document.getElementById("l-name").value = l.name
      document.getElementById("l-count").value = l.count
      document.getElementById("l-cadence").value = l.cadence || ""
      document.getElementById("l-rule").value = l.rule || ""
      document.getElementById("list-edit-banner-text").textContent = `編集中: ${l.name}`
      document.getElementById("list-edit-banner").classList.remove("hidden")
      document.getElementById("btn-list-submit").textContent = "読者リストを更新"
      return
    }

    const delBtn = e.target.closest("button[data-delete-list]")
    if (delBtn) {
      const idx = state.lists.findIndex((row) => row.id === delBtn.dataset.deleteList)
      if (idx === -1) return
      const target = state.lists[idx]
      if (!window.confirm(`読者リスト「${target.name}」を削除してよろしいですか？`)) return
      state.lists.splice(idx, 1)
      if (editingListId === target.id) resetListForm()
      await saveState()
      renderAll()
      showToast("読者リストを削除しました")
    }
  })

  // Export / Import / Reset
  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const headers = [
      "ID",
      "件名",
      "対象読者リスト",
      "ステータス",
      "配信日",
      "時刻",
      "担当者",
      "送信数",
      "開封数",
      "開封率",
      "クリック数",
      "クリック率",
      "開封メモ",
    ]
    const rows = state.campaigns.map((c) => {
      const listObj = getListById(c.listId)
      return [
        c.id,
        c.subject,
        listObj ? listObj.name : "",
        STATUS_LABELS[c.status] || c.status,
        c.date,
        c.time,
        c.owner,
        c.sent,
        c.opened,
        pct(c.opened, c.sent),
        c.clicked,
        pct(c.clicked, c.sent),
        c.memo,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `benchmarkemail-board-${formatDate(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  })

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `benchmarkemail-board-backup-${formatDate(new Date())}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを保存しました")
  })

  document.getElementById("input-import-json").addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!parsed || !Array.isArray(parsed.campaigns)) throw new Error("invalid")
        if (!window.confirm("選択したJSONファイルのデータで現在の内容を上書き復元しますか？")) {
          e.target.value = ""
          return
        }
        state = normalizeState(parsed)
        resetAllEditStates()
        await saveState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONファイルの形式が正しくありません")
      }
      e.target.value = ""
    }
    reader.readAsText(file)
  })

  document.getElementById("btn-reseed-sample").addEventListener("click", async () => {
    if (!window.confirm("現在のデータを初期サンプルデータ（6件）で上書きしてよろしいですか？")) {
      return
    }
    state = createSeedState()
    resetAllEditStates()
    await saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  })

  document.getElementById("btn-reset-all").addEventListener("click", async () => {
    if (!window.confirm("登録済みの配信記録と読者リストをすべて削除して0件に初期化しますか？")) {
      return
    }
    state = { version: 1, lists: [], campaigns: [] }
    resetAllEditStates()
    await saveState()
    renderAll()
    showToast("全データを初期化しました")
  })

  loadLocalState()
  resetCampaignForm()
  renderAll()
  restoreSavedFolderHandle()
})()
