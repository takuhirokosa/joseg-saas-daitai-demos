;(() => {
  "use strict"

  const STORAGE_KEY = "kajabi_daitai_board_v1"
  const IDB_NAME = "kajabi_daitai_fs_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directory"
  const DATA_FILENAME = "kajabi-business-data.json"

  const STATUS_LABELS = {
    active: "アクティブ会員",
    drip: "ステップ配信中",
    pending: "決済・案内待ち",
    churned: "解約・停止",
  }

  const VALID_STATUSES = new Set(Object.keys(STATUS_LABELS))

  let state = {
    version: 1,
    offers: [],
    sequences: [],
    members: [],
  }

  let editingMemberId = null
  let editingOfferId = null
  let editingSequenceId = null

  const filters = {
    keyword: "",
    offerId: "all",
    status: "all",
    offerType: "all",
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

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  }

  function formatYen(n) {
    return `${Number(n || 0).toLocaleString("ja-JP")}円`
  }

  function generateId(prefix, list) {
    const maxNum = list.reduce((max, item) => {
      const m = String(item.id || "").match(/(\d+)$/)
      return m ? Math.max(max, Number(m[1])) : max
    }, 0)
    return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function createSeedState() {
    return {
      version: 1,
      offers: [
        {
          id: "OF-001",
          name: "オンライン講座構築＆自動化マスタープログラム",
          type: "オンライン講座",
          billing: "買い切り",
          price: 198000,
        },
        {
          id: "OF-002",
          name: "オーナー経営者向け月額コミュニティ（定例会付）",
          type: "月額コミュニティ",
          billing: "月額サブスク",
          price: 19800,
        },
        {
          id: "OF-003",
          name: "デジタル教材・LPテンプレート実践パック",
          type: "デジタル教材",
          billing: "買い切り",
          price: 29800,
        },
        {
          id: "OF-004",
          name: "無料動画セミナー（自社ファネル設計ガイド）",
          type: "無料リード獲得",
          billing: "無料登録",
          price: 0,
        },
      ],
      sequences: [
        {
          id: "SQ-001",
          name: "講座購入者オンボーディング（全5通）",
          totalEmails: 5,
          trigger: "講座決済完了時",
        },
        {
          id: "SQ-002",
          name: "無料登録→個別相談7日間ステップメール",
          totalEmails: 7,
          trigger: "無料LP登録時",
        },
        {
          id: "SQ-003",
          name: "月額会員向け月次ニュースレター＆イベント案内",
          totalEmails: 12,
          trigger: "コミュニティ入会時",
        },
      ],
      members: [
        {
          id: "MB-001",
          name: "中村 剛",
          company: "有限会社ナカムラ工芸",
          email: "nakamura@nakamura-kogei.co.jp",
          joinDate: offsetDays(-18),
          offerId: "OF-001",
          sequenceId: "SQ-001",
          amount: 198000,
          sentEmails: 4,
          status: "active",
          tag: "ウェビナー経由 / 法人購入",
          memo: "自社職人の技術講座をオンライン化するため受講中。第4通のチェックリスト提出済。",
        },
        {
          id: "MB-002",
          name: "佐藤 恵美",
          company: "株式会社フルール美容企画",
          email: "sato@fleur-beauty.jp",
          joinDate: offsetDays(-62),
          offerId: "OF-002",
          sequenceId: "SQ-003",
          amount: 19800,
          sentEmails: 6,
          status: "active",
          tag: "月額継続3ヶ月目 / VIP",
          memo: "毎月のグループ勉強会に皆勤参加。来期の高単価講座リリースを相談中。",
        },
        {
          id: "MB-003",
          name: "山田 健一",
          company: "株式会社ヤマダ設備工業",
          email: "k-yamada@yamada-setsubi.co.jp",
          joinDate: offsetDays(-4),
          offerId: "OF-004",
          sequenceId: "SQ-002",
          amount: 0,
          sentEmails: 4,
          status: "drip",
          tag: "無料動画登録 / 開封率高",
          memo: "4通目まで全通開封・動画視聴完了。5通目の個別相談オファー送付タイミングを確認中。",
        },
        {
          id: "MB-004",
          name: "木村 奈々",
          company: "合同会社ミライキャリア",
          email: "kimura@mirai-career.co.jp",
          joinDate: offsetDays(-11),
          offerId: "OF-003",
          sequenceId: "SQ-001",
          amount: 29800,
          sentEmails: 5,
          status: "active",
          tag: "フロント購入 / アップセル候補",
          memo: "テンプレートパック購入済。本体講座（OF-001）の案内メールにクリック反応あり。",
        },
        {
          id: "MB-005",
          name: "加藤 浩二",
          company: "東海フードサービス株式会社",
          email: "kato@tokai-food.co.jp",
          joinDate: offsetDays(-1),
          offerId: "OF-001",
          sequenceId: "SQ-001",
          amount: 198000,
          sentEmails: 1,
          status: "pending",
          tag: "銀行振込待ち / 請求書発行済",
          memo: "法人請求書をPDF送付済。入金確認後に会員サイト権限をアクティブ化予定。",
        },
        {
          id: "MB-006",
          name: "吉田 麻衣",
          company: "オフィスヨシダ",
          email: "yoshida@office-yoshida.jp",
          joinDate: offsetDays(-95),
          offerId: "OF-002",
          sequenceId: "SQ-003",
          amount: 19800,
          sentEmails: 3,
          status: "churned",
          tag: "先月末解約 / 再案内可",
          memo: "繁忙期のため一時退会。春の新規講座キャンペーン時に再案内希望あり。",
        },
      ],
    }
  }

  function normalizeState(raw) {
    const seed = createSeedState()
    const offers =
      Array.isArray(raw?.offers) && raw.offers.length > 0
        ? raw.offers
            .filter((o) => o && typeof o.name === "string" && o.name.trim())
            .map((o, idx) => ({
              id:
                typeof o.id === "string" && o.id.trim()
                  ? o.id.trim()
                  : `OF-${String(idx + 1).padStart(3, "0")}`,
              name: o.name.trim(),
              type: typeof o.type === "string" ? o.type.trim() : "オンライン講座",
              billing: typeof o.billing === "string" ? o.billing.trim() : "買い切り",
              price: Math.max(0, Number(o.price) || 0),
            }))
        : seed.offers

    const sequences =
      Array.isArray(raw?.sequences) && raw.sequences.length > 0
        ? raw.sequences
            .filter((s) => s && typeof s.name === "string" && s.name.trim())
            .map((s, idx) => ({
              id:
                typeof s.id === "string" && s.id.trim()
                  ? s.id.trim()
                  : `SQ-${String(idx + 1).padStart(3, "0")}`,
              name: s.name.trim(),
              totalEmails: Math.max(1, Number(s.totalEmails) || 5),
              trigger: typeof s.trigger === "string" ? s.trigger.trim() : "",
            }))
        : seed.sequences

    const members = Array.isArray(raw?.members)
      ? raw.members
          .filter((m) => m && typeof m.name === "string" && m.name.trim())
          .map((m, idx) => ({
            id:
              typeof m.id === "string" && m.id.trim()
                ? m.id.trim()
                : `MB-${String(idx + 1).padStart(3, "0")}`,
            name: m.name.trim(),
            company: typeof m.company === "string" ? m.company.trim() : "",
            email: typeof m.email === "string" ? m.email.trim() : "",
            joinDate: typeof m.joinDate === "string" && m.joinDate ? m.joinDate : offsetDays(0),
            offerId: typeof m.offerId === "string" ? m.offerId.trim() : offers[0].id,
            sequenceId: typeof m.sequenceId === "string" ? m.sequenceId.trim() : sequences[0].id,
            amount: Math.max(0, Number(m.amount) || 0),
            sentEmails: Math.max(0, Number(m.sentEmails) || 0),
            status: VALID_STATUSES.has(m.status) ? m.status : "active",
            tag: typeof m.tag === "string" ? m.tag.trim() : "",
            memo: typeof m.memo === "string" ? m.memo : "",
          }))
      : []

    return { version: 1, offers, sequences, members }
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
    if (!window.confirm("PCフォルダ自動保存の連携を解除しますか？（ブラウザ内保存は継続されます）"))
      return
    fsDirHandle = null
    fsPendingHandle = null
    try {
      await idbClearHandle()
    } catch {
      // ignore
    }
    renderStorageStatus()
    showToast("PCフォルダ連携を解除しました")
  }

  function renderStorageStatus() {
    const bar = document.getElementById("storage-bar")
    const barText = document.getElementById("storage-status-text")
    const btnBarConnect = document.getElementById("btn-bar-connect")
    const btnBarReconnect = document.getElementById("btn-bar-reconnect")

    const dataText = document.getElementById("data-fs-status")
    const btnFsConnect = document.getElementById("btn-fs-connect")
    const btnFsReconnect = document.getElementById("btn-fs-reconnect")
    const btnFsDisconnect = document.getElementById("btn-fs-disconnect")

    bar.classList.remove("is-connected", "is-reconnect")
    const savedSuffix = lastSavedAt ? `（最終保存: ${lastSavedAt}）` : ""

    if (fsDirHandle) {
      const msg = `保存先: PCフォルダ「${fsDirHandle.name}/${DATA_FILENAME}」へ自動保存中${savedSuffix}`
      bar.classList.add("is-connected")
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを変更"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else if (fsPendingHandle) {
      const msg = `前回のフォルダ「${fsPendingHandle.name}」が未再接続です（現在はブラウザ内保存中）${savedSuffix}`
      bar.classList.add("is-reconnect")
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.add("hidden")
      btnBarReconnect.classList.remove("hidden")
      btnFsConnect.textContent = "別のフォルダを選択"
      btnFsReconnect.classList.remove("hidden")
      btnFsDisconnect.classList.remove("hidden")
    } else {
      const msg = isFsSupported()
        ? `保存先: ブラウザ内保存（localStorage）${savedSuffix}`
        : `保存先: ブラウザ内保存（localStorage／フォルダ自動保存非対応ブラウザ）${savedSuffix}`
      barText.textContent = msg
      dataText.textContent = msg
      btnBarConnect.classList.toggle("hidden", !isFsSupported())
      btnBarReconnect.classList.add("hidden")
      btnFsConnect.textContent = "保存フォルダを選択"
      btnFsReconnect.classList.add("hidden")
      btnFsDisconnect.classList.add("hidden")
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600)
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName
      btn.classList.toggle("active", active)
      btn.setAttribute("aria-selected", String(active))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function getOfferById(id) {
    return state.offers.find((o) => o.id === id) || null
  }

  function getSequenceById(id) {
    return state.sequences.find((s) => s.id === id) || null
  }

  function renderSelectOptions() {
    const filterOffer = document.getElementById("filter-offer")
    filterOffer.innerHTML =
      '<option value="all">すべてのオファー</option>' +
      state.offers.map((o) => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join("")
    filterOffer.value =
      filters.offerId !== "all" && getOfferById(filters.offerId) ? filters.offerId : "all"

    const fOffer = document.getElementById("f-offer")
    const prevOffer = fOffer.value
    fOffer.innerHTML = state.offers
      .map(
        (o) =>
          `<option value="${esc(o.id)}">${esc(o.name)}（${esc(o.billing)}・${formatYen(o.price)}）</option>`,
      )
      .join("")
    if (prevOffer && getOfferById(prevOffer)) fOffer.value = prevOffer

    const fSeq = document.getElementById("f-sequence")
    const prevSeq = fSeq.value
    fSeq.innerHTML = state.sequences
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}（全${s.totalEmails}通）</option>`)
      .join("")
    if (prevSeq && getSequenceById(prevSeq)) fSeq.value = prevSeq
  }

  function renderTypeChips() {
    const types = ["all", ...new Set(state.offers.map((o) => o.type))]
    const container = document.getElementById("type-chips")
    container.innerHTML = types
      .map(
        (t) => `
      <button type="button" class="chip-btn ${filters.offerType === t ? "active" : ""}" data-chip-type="${esc(t)}">
        ${t === "all" ? "すべて" : esc(t)}
      </button>
    `,
      )
      .join("")
  }

  function renderKpis() {
    const total = state.members.length
    const active = state.members.filter((m) => m.status === "active").length
    const revenue = state.members
      .filter((m) => m.status === "active" || m.status === "drip")
      .reduce((sum, m) => sum + Number(m.amount || 0), 0)
    const drip = state.members.filter((m) => m.status === "drip").length

    document.getElementById("kpi-total").textContent = `${total}名`
    document.getElementById("kpi-active").textContent = `${active}名`
    document.getElementById("kpi-revenue").textContent = formatYen(revenue)
    document.getElementById("kpi-drip").textContent = `${drip}名`
  }

  function getFilteredMembers() {
    const kw = filters.keyword.trim().toLowerCase()
    return state.members.filter((m) => {
      const offer = getOfferById(m.offerId)
      const seq = getSequenceById(m.sequenceId)
      if (filters.offerId !== "all" && m.offerId !== filters.offerId) return false
      if (filters.status !== "all" && m.status !== filters.status) return false
      if (filters.offerType !== "all" && offer?.type !== filters.offerType) return false
      if (kw) {
        const hay = [
          m.id,
          m.name,
          m.company,
          m.email,
          m.tag,
          m.memo,
          offer?.name,
          offer?.type,
          seq?.name,
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function renderMemberList() {
    const list = getFilteredMembers()
    document.getElementById("list-count-text").textContent =
      `${list.length}名を表示中（全${state.members.length}名）`

    const container = document.getElementById("member-list")
    if (list.length === 0) {
      container.innerHTML =
        '<div class="empty-state">条件に一致する会員・販売データがありません。検索条件を緩めるか新規登録してください。</div>'
      return
    }

    container.innerHTML = list
      .map((m) => {
        const offer = getOfferById(m.offerId)
        const seq = getSequenceById(m.sequenceId)
        const totalEmails = seq ? seq.totalEmails : 5
        const sent = Math.min(totalEmails, Math.max(0, Number(m.sentEmails) || 0))
        const statusLabel = STATUS_LABELS[m.status] || m.status

        return `
        <article class="record-card">
          <div class="record-top">
            <div>
              <h3 class="record-title">${esc(m.name)} ${m.company ? `<span style="font-weight:500;font-size:0.86rem;color:var(--text-muted)">（${esc(m.company)}）</span>` : ""}</h3>
              <p class="record-sub">${esc(offer ? offer.name : "オファー未設定")} ／ ${esc(offer?.billing || "")} ${formatYen(m.amount)}</p>
            </div>
            <div class="badge-row">
              <span class="badge badge-status-${esc(m.status)}">${esc(statusLabel)}</span>
              <span class="badge badge-accent">${esc(offer?.type || "商品")}</span>
              ${m.tag ? `<span class="badge badge-neutral">${esc(m.tag)}</span>` : ""}
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">メルマガ配信進捗</span>
              <span class="meta-value">${esc(seq?.name || "未設定")}（${sent}/${totalEmails}通済）</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">登録・購入日</span>
              <span class="meta-value">${esc(m.joinDate || "-")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">メールアドレス</span>
              <span class="meta-value">${esc(m.email || "未登録")}</span>
            </div>
          </div>

          ${m.memo ? `<div class="record-memo">${esc(m.memo)}</div>` : ""}

          <div class="record-footer">
            <div class="btn-row">
              ${
                sent < totalEmails
                  ? `<button type="button" class="btn btn-primary btn-sm" data-action="step-email" data-id="${esc(m.id)}">配信ステップ +1</button>`
                  : ""
              }
              ${
                m.status !== "active"
                  ? `<button type="button" class="btn btn-success btn-sm" data-action="activate" data-id="${esc(m.id)}">アクティブ会員にする</button>`
                  : ""
              }
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${esc(m.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${esc(m.id)}">削除</button>
            </div>
          </div>
        </article>
      `
      })
      .join("")
  }

  function renderMasterLists() {
    const offerList = document.getElementById("offer-master-list")
    offerList.innerHTML = state.offers
      .map(
        (o) => `
      <div class="master-item">
        <div class="master-info">
          <span class="master-name">${esc(o.name)}</span>
          <span class="master-desc">${esc(o.type)} ／ ${esc(o.billing)} ／ ${formatYen(o.price)}</span>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-offer-edit="${esc(o.id)}">編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-offer-del="${esc(o.id)}">削除</button>
        </div>
      </div>
    `,
      )
      .join("")

    const seqList = document.getElementById("sequence-master-list")
    seqList.innerHTML = state.sequences
      .map(
        (s) => `
      <div class="master-item">
        <div class="master-info">
          <span class="master-name">${esc(s.name)}</span>
          <span class="master-desc">全${s.totalEmails}通 ／ トリガー：${esc(s.trigger || "手動登録")}</span>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" data-seq-edit="${esc(s.id)}">編集</button>
          <button type="button" class="btn btn-danger btn-sm" data-seq-del="${esc(s.id)}">削除</button>
        </div>
      </div>
    `,
      )
      .join("")
  }

  function renderAll() {
    renderSelectOptions()
    renderTypeChips()
    renderKpis()
    renderMemberList()
    renderMasterLists()
    renderStorageStatus()
  }

  function resetMemberForm() {
    editingMemberId = null
    document.getElementById("member-form").reset()
    document.getElementById("f-id").value = ""
    document.getElementById("f-join-date").value = offsetDays(0)
    const firstOffer = state.offers[0]
    document.getElementById("f-amount").value = String(firstOffer ? firstOffer.price : 0)
    document.getElementById("f-sent-emails").value = "1"
    document.getElementById("form-heading").textContent = "会員・オファー・メルマガの登録"
    document.getElementById("btn-form-submit").textContent = "会員・販売を保存"
    document.getElementById("form-edit-banner").classList.add("hidden")
  }

  function startEditMember(id) {
    const item = state.members.find((m) => m.id === id)
    if (!item) return
    editingMemberId = item.id
    document.getElementById("f-id").value = item.id
    document.getElementById("f-name").value = item.name
    document.getElementById("f-company").value = item.company || ""
    document.getElementById("f-email").value = item.email || ""
    document.getElementById("f-join-date").value = item.joinDate || offsetDays(0)
    document.getElementById("f-offer").value = item.offerId
    document.getElementById("f-sequence").value = item.sequenceId
    document.getElementById("f-amount").value = String(item.amount || 0)
    document.getElementById("f-sent-emails").value = String(item.sentEmails || 0)
    document.getElementById("f-status").value = item.status
    document.getElementById("f-tag").value = item.tag || ""
    document.getElementById("f-memo").value = item.memo || ""
    document.getElementById("form-heading").textContent = "会員・販売データを編集"
    document.getElementById("btn-form-submit").textContent = "変更を保存"
    document.getElementById("form-edit-banner-text").textContent =
      `編集中：${item.name}様（${item.id}）`
    document.getElementById("form-edit-banner").classList.remove("hidden")
    switchTab("form")
  }

  function resetOfferForm() {
    editingOfferId = null
    document.getElementById("offer-form").reset()
    document.getElementById("mo-id").value = ""
    document.getElementById("mo-price").value = "98000"
    document.getElementById("btn-mo-submit").textContent = "オファーを追加"
    document.getElementById("btn-mo-cancel").classList.add("hidden")
  }

  function resetSequenceForm() {
    editingSequenceId = null
    document.getElementById("sequence-form").reset()
    document.getElementById("ms-id").value = ""
    document.getElementById("ms-total").value = "7"
    document.getElementById("btn-ms-submit").textContent = "シーケンスを追加"
    document.getElementById("btn-ms-cancel").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetMemberForm()
    resetOfferForm()
    resetSequenceForm()
  }

  function exportCsv() {
    const header = [
      "ID",
      "会員氏名",
      "会社名・屋号",
      "メールアドレス",
      "登録・購入日",
      "購入オファー",
      "商品種別",
      "課金形態",
      "決済金額",
      "メルマガシーケンス",
      "配信済通数",
      "ステータス",
      "タグ",
      "メモ",
    ]
    const rows = state.members.map((m) => {
      const o = getOfferById(m.offerId)
      const s = getSequenceById(m.sequenceId)
      return [
        m.id,
        m.name,
        m.company,
        m.email,
        m.joinDate,
        o?.name || "",
        o?.type || "",
        o?.billing || "",
        m.amount,
        s?.name || "",
        `${m.sentEmails}/${s?.totalEmails || 5}`,
        STATUS_LABELS[m.status] || m.status,
        m.tag,
        m.memo,
      ]
    })
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `kajabi-business-${formatDate(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("CSVをダウンロードしました")
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `kajabi-business-backup-${formatDate(new Date())}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    showToast("JSONバックアップを保存しました")
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("btn-header-new").addEventListener("click", () => {
      resetMemberForm()
      switchTab("form")
    })
    document.getElementById("btn-list-new").addEventListener("click", () => {
      resetMemberForm()
      switchTab("form")
    })
    document.getElementById("btn-bar-data").addEventListener("click", () => switchTab("data"))
    document.getElementById("btn-bar-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-bar-reconnect").addEventListener("click", reconnectFolder)
    document.getElementById("btn-fs-connect").addEventListener("click", connectFolder)
    document.getElementById("btn-fs-reconnect").addEventListener("click", reconnectFolder)
    document.getElementById("btn-fs-disconnect").addEventListener("click", disconnectFolder)

    document.getElementById("f-offer").addEventListener("change", (e) => {
      if (editingMemberId) return
      const o = getOfferById(e.target.value)
      if (o) document.getElementById("f-amount").value = String(o.price)
    })

    document.getElementById("filter-keyword").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderMemberList()
    })
    document.getElementById("filter-offer").addEventListener("change", (e) => {
      filters.offerId = e.target.value
      renderMemberList()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderMemberList()
    })
    document.getElementById("type-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-type]")
      if (!btn) return
      filters.offerType = btn.dataset.chipType
      renderTypeChips()
      renderMemberList()
    })
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      filters.keyword = ""
      filters.offerId = "all"
      filters.status = "all"
      filters.offerType = "all"
      document.getElementById("filter-keyword").value = ""
      document.getElementById("filter-offer").value = "all"
      document.getElementById("filter-status").value = "all"
      renderTypeChips()
      renderMemberList()
    })

    document.getElementById("member-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const id = btn.dataset.id
      const action = btn.dataset.action
      const target = state.members.find((m) => m.id === id)
      if (!target) return

      if (action === "step-email") {
        const seq = getSequenceById(target.sequenceId)
        const maxEmails = seq ? seq.totalEmails : 5
        target.sentEmails = Math.min(maxEmails, Number(target.sentEmails || 0) + 1)
        await saveState()
        renderKpis()
        renderMemberList()
        showToast(`${target.name}様の配信進捗を ${target.sentEmails}/${maxEmails}通へ更新しました`)
      } else if (action === "activate") {
        target.status = "active"
        await saveState()
        renderKpis()
        renderMemberList()
        showToast(`${target.name}様をアクティブ会員へ切り替えました`)
      } else if (action === "edit") {
        startEditMember(id)
      } else if (action === "delete") {
        if (!window.confirm(`${target.name}様のデータ（${target.id}）を削除しますか？`)) return
        state.members = state.members.filter((m) => m.id !== id)
        await saveState()
        renderKpis()
        renderMemberList()
        showToast("会員データを削除しました")
      }
    })

    document.getElementById("btn-cancel-edit").addEventListener("click", resetMemberForm)
    document.getElementById("btn-form-clear").addEventListener("click", resetMemberForm)

    document.getElementById("member-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("f-name").value.trim()
      const joinDate = document.getElementById("f-join-date").value
      const offerId = document.getElementById("f-offer").value
      const sequenceId = document.getElementById("f-sequence").value
      if (!name || !joinDate || !offerId || !sequenceId) {
        showToast("必須項目（氏名・登録日・オファー・シーケンス）を入力してください")
        return
      }

      const record = {
        id: editingMemberId || generateId("MB", state.members),
        name,
        company: document.getElementById("f-company").value.trim(),
        email: document.getElementById("f-email").value.trim(),
        joinDate,
        offerId,
        sequenceId,
        amount: Math.max(0, Number(document.getElementById("f-amount").value) || 0),
        sentEmails: Math.max(0, Number(document.getElementById("f-sent-emails").value) || 0),
        status: document.getElementById("f-status").value,
        tag: document.getElementById("f-tag").value.trim(),
        memo: document.getElementById("f-memo").value.trim(),
      }

      if (editingMemberId) {
        state.members = state.members.map((m) => (m.id === editingMemberId ? record : m))
        showToast("会員・販売データを更新しました")
      } else {
        state.members.unshift(record)
        showToast("会員・販売データを登録しました")
      }

      await saveState()
      resetMemberForm()
      renderAll()
      switchTab("list")
    })

    document.getElementById("offer-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("mo-name").value.trim()
      if (!name) {
        showToast("オファー・商品名を入力してください")
        return
      }
      const item = {
        id: editingOfferId || generateId("OF", state.offers),
        name,
        type: document.getElementById("mo-type").value,
        billing: document.getElementById("mo-billing").value,
        price: Math.max(0, Number(document.getElementById("mo-price").value) || 0),
      }
      if (editingOfferId) {
        state.offers = state.offers.map((o) => (o.id === editingOfferId ? item : o))
        showToast("オファーを更新しました")
      } else {
        state.offers.push(item)
        showToast("オファーを追加しました")
      }
      await saveState()
      resetOfferForm()
      renderAll()
    })

    document.getElementById("btn-mo-cancel").addEventListener("click", resetOfferForm)

    document.getElementById("offer-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-offer-edit]")
      const delBtn = e.target.closest("[data-offer-del]")
      if (editBtn) {
        const o = getOfferById(editBtn.dataset.offerEdit)
        if (!o) return
        editingOfferId = o.id
        document.getElementById("mo-id").value = o.id
        document.getElementById("mo-name").value = o.name
        document.getElementById("mo-type").value = o.type
        document.getElementById("mo-billing").value = o.billing
        document.getElementById("mo-price").value = String(o.price)
        document.getElementById("btn-mo-submit").textContent = "オファーを更新"
        document.getElementById("btn-mo-cancel").classList.remove("hidden")
      } else if (delBtn) {
        if (state.offers.length <= 1) {
          showToast("オファーは最低1件残してください")
          return
        }
        if (!window.confirm("このオファーを削除しますか？")) return
        state.offers = state.offers.filter((o) => o.id !== delBtn.dataset.offerDel)
        await saveState()
        resetOfferForm()
        renderAll()
        showToast("オファーを削除しました")
      }
    })

    document.getElementById("sequence-form").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("ms-name").value.trim()
      if (!name) {
        showToast("シーケンス名を入力してください")
        return
      }
      const item = {
        id: editingSequenceId || generateId("SQ", state.sequences),
        name,
        totalEmails: Math.max(1, Number(document.getElementById("ms-total").value) || 5),
        trigger: document.getElementById("ms-trigger").value.trim(),
      }
      if (editingSequenceId) {
        state.sequences = state.sequences.map((s) => (s.id === editingSequenceId ? item : s))
        showToast("シーケンスを更新しました")
      } else {
        state.sequences.push(item)
        showToast("シーケンスを追加しました")
      }
      await saveState()
      resetSequenceForm()
      renderAll()
    })

    document.getElementById("btn-ms-cancel").addEventListener("click", resetSequenceForm)

    document.getElementById("sequence-master-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-seq-edit]")
      const delBtn = e.target.closest("[data-seq-del]")
      if (editBtn) {
        const s = getSequenceById(editBtn.dataset.seqEdit)
        if (!s) return
        editingSequenceId = s.id
        document.getElementById("ms-id").value = s.id
        document.getElementById("ms-name").value = s.name
        document.getElementById("ms-total").value = String(s.totalEmails)
        document.getElementById("ms-trigger").value = s.trigger || ""
        document.getElementById("btn-ms-submit").textContent = "シーケンスを更新"
        document.getElementById("btn-ms-cancel").classList.remove("hidden")
      } else if (delBtn) {
        if (state.sequences.length <= 1) {
          showToast("シーケンスは最低1件残してください")
          return
        }
        if (!window.confirm("このシーケンスを削除しますか？")) return
        state.sequences = state.sequences.filter((s) => s.id !== delBtn.dataset.seqDel)
        await saveState()
        resetSequenceForm()
        renderAll()
        showToast("シーケンスを削除しました")
      }
    })

    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJson)

    document.getElementById("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || ""))
          if (!Array.isArray(parsed.members)) throw new Error("Invalid")
          state = normalizeState(parsed)
          resetAllEditStates()
          await saveState()
          renderAll()
          showToast("JSONファイルからデータを復元しました")
        } catch {
          showToast("JSONファイルの形式が正しくありません")
        } finally {
          e.target.value = ""
        }
      }
      reader.readAsText(file)
    })

    document.getElementById("btn-reseed-sample").addEventListener("click", async () => {
      if (!window.confirm("現在のデータを初期サンプルデータ（6名）へ戻しますか？")) return
      state = createSeedState()
      resetAllEditStates()
      await saveState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", async () => {
      if (
        !window.confirm(
          "すべての会員・販売データを0件に初期化しますか？（オファー・シーケンス設定は残ります）",
        )
      )
        return
      state.members = []
      resetMemberForm()
      await saveState()
      renderAll()
      showToast("会員・販売データを0件に初期化しました")
    })
  }

  function init() {
    loadLocalState()
    bindEvents()
    resetMemberForm()
    renderAll()
    restoreSavedFolderHandle()
  }

  init()
})()
