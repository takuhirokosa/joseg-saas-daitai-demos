;(() => {
  "use strict"

  const STORAGE_KEY = "relation_daitai_demo_v1"
  const FOLDER_FILE_NAME = "relation-daitai-data.json"
  const IDB_NAME = "relation_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_KEY = "saveDir"

  const CHANNELS = ["メール", "LINE", "ECモール", "電話"]
  const STATUSES = ["未対応", "対応中", "承認待ち", "完了"]

  const CHANNEL_LABELS = {
    メール: "メール",
    LINE: "LINE",
    ECモール: "楽天・EC",
    電話: "電話",
  }

  function createSeedData() {
    return {
      inquiries: [
        {
          id: "INQ-1001",
          subject: "注文番号 #EC-20481 のサイズ交換と返送先について",
          customer: "株式会社アルファ 総務部 鈴木様",
          channel: "メール",
          label: "返品・配送確認",
          assignee: "佐藤 美咲",
          status: "未対応",
          body: "先日届いたスタッフ用ユニフォーム（Lサイズ・5着）ですが、XLサイズへの交換は可能でしょうか。返送先住所と送料負担についてご教示ください。",
          replyDraft: "",
          updatedAt: "2026-04-18 09:15",
        },
        {
          id: "INQ-1002",
          subject: "届いた商品の外箱が破損していました（写真あり）",
          customer: "山本 彩花様",
          channel: "LINE",
          label: "クレーム・至急",
          assignee: "田中 健太",
          status: "承認待ち",
          body: "ギフト用に注文した商品ですが、外箱の角が大きく潰れて届きました。明後日の渡す予定に間に合うよう良品を再送していただけますか？",
          replyDraft:
            "【上長確認依頼】お詫び＋本日中の特急再送手配（着払い返送不要）で案内してよいかご確認ください。\n\n山本様、この度は外箱破損により大変ご迷惑をおかけし申し訳ございません。本日中に新しいお品物を最短便にて再発送いたします。",
          updatedAt: "2026-04-18 10:05",
        },
        {
          id: "INQ-1003",
          subject: "【楽天】あす楽指定の荷物がまだ届いていません",
          customer: "高橋 誠様",
          channel: "ECモール",
          label: "返品・配送確認",
          assignee: "佐藤 美咲",
          status: "対応中",
          body: "昨日午前中にあす楽で注文しましたが、追跡番号が「調査中」のまま動きません。現在の配送状況を至急確認お願いします。",
          replyDraft:
            "【社内メモ】佐藤にて配送業者へ電話照会中（10:30折り返し待ち）。二重返信防止のため他スタッフは返信せずお待ちください。",
          updatedAt: "2026-04-18 10:20",
        },
        {
          id: "INQ-1004",
          subject: "インボイス対応の領収書再発行のご依頼",
          customer: "有限会社みどり企画 伊藤様",
          channel: "電話",
          label: "返品・配送確認",
          assignee: "田中 健太",
          status: "完了",
          body: "3月購入分（注文番号 #EC-19802）について、適格請求書発行事業者番号入りの領収書をPDFで再送してほしいとの受電あり。",
          replyDraft:
            "インボイス番号記載の領収書PDFを作成し、ご登録メールアドレスへ送付完了。お電話でも到着確認済み。",
          updatedAt: "2026-04-17 17:40",
        },
        {
          id: "INQ-1005",
          subject: "法人まとめ買い（50個）の見積書と納期確認",
          customer: "渡辺 拓海様",
          channel: "メール",
          label: "クレーム・至急",
          assignee: "佐藤 美咲",
          status: "承認待ち",
          body: "来月の社内イベント向けに定番ギフトセットを50個検討しています。法人割引の有無と、4月末までに納品可能かお見積りをお願いします。",
          replyDraft:
            "【承認待ち】50個ロット10%OFF（税込247,500円・4/26納品可）の見積案を作成しました。店長承認後にPDF添付で返信します。",
          updatedAt: "2026-04-18 11:10",
        },
        {
          id: "INQ-1006",
          subject: "お届け先住所の変更をお願いできますか？",
          customer: "中村 優子様",
          channel: "LINE",
          label: "返品・配送確認",
          assignee: "",
          status: "未対応",
          body: "先ほど注文したばかりなのですが、番地を1文字間違えて登録してしまいました。発送前でしたら修正をお願いしたいです。",
          replyDraft: "",
          updatedAt: "2026-04-18 11:25",
        },
      ],
      templates: [
        {
          id: "tpl-1",
          name: "初回受付・確認中（メール標準）",
          channel: "メール",
          body: "いつもご利用ありがとうございます。\nお問い合わせを承りました。現在、担当部署にて状況を確認しております。\n確認が完了次第、本日中を目安に改めてご連絡いたしますので、今しばらくお待ちくださいませ。",
        },
        {
          id: "tpl-2",
          name: "LINE向け・配送状況のご案内",
          channel: "LINE",
          body: "ご連絡ありがとうございます！\n配送状況を確認いたしましたところ、現在最寄りの営業所にて配達準備中となっております。\nお待たせして申し訳ございませんが、到着まで今しばらくお待ちください。",
        },
        {
          id: "tpl-3",
          name: "ECモール・返品交換の手順案内",
          channel: "ECモール",
          body: "この度はご連絡いただきありがとうございます。\n交換をご希望の商品は、未使用・タグ付きの状態であれば到着後7日以内に承っております。\n下記返送先までお送りいただき、追跡番号をご返信くださいませ。\n【返送先】〒100-0001 東京都千代田区サンプル1-2-3 返品受付係",
        },
      ],
      masters: [
        { id: "mst-1", name: "クレーム・至急", type: "ラベル" },
        { id: "mst-2", name: "返品・配送確認", type: "ラベル" },
        { id: "mst-3", name: "佐藤 美咲", type: "担当者" },
        { id: "mst-4", name: "田中 健太", type: "担当者" },
      ],
    }
  }

  let state = {
    inquiries: [],
    templates: [],
    masters: [],
  }

  let filters = {
    search: "",
    channel: "",
    status: "",
    assignee: "",
  }

  let activeTab = "list"
  let editingInquiryId = null
  let editingTemplateId = null
  let editingMasterItemId = null

  // File System Access API state
  let dirHandle = null
  let pendingDirHandle = null
  let toastTimer = null

  // DOM helpers
  const $ = (id) => document.getElementById(id)

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function nowFormatted() {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    const hh = String(d.getHours()).padStart(2, "0")
    const mm = String(d.getMinutes()).padStart(2, "0")
    return `${y}-${m}-${day} ${hh}:${mm}`
  }

  function generateInquiryId() {
    const nums = state.inquiries
      .map((item) => {
        const m = /^INQ-(\d+)$/.exec(item.id || "")
        return m ? Number(m[1]) : 0
      })
      .filter((n) => Number.isFinite(n))
    const next = nums.length > 0 ? Math.max(...nums) + 1 : 1001
    return `INQ-${next}`
  }

  function generateUid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function showToast(message) {
    const el = $("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3000)
  }

  // IndexedDB helpers for File System Access handle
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
      // Ignore IDB errors in restricted contexts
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

  function supportsFileSystemAccess() {
    return typeof window.showDirectoryPicker === "function"
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return null
    const inquiries = Array.isArray(raw.inquiries)
      ? raw.inquiries
          .filter((item) => item && typeof item === "object")
          .map((item, idx) => ({
            id:
              typeof item.id === "string" && item.id.trim() ? item.id.trim() : `INQ-${1001 + idx}`,
            subject: String(item.subject ?? "").trim(),
            customer: String(item.customer ?? "").trim(),
            channel: CHANNELS.includes(item.channel) ? item.channel : "メール",
            label: String(item.label ?? "").trim(),
            assignee: String(item.assignee ?? "").trim(),
            status: STATUSES.includes(item.status) ? item.status : "未対応",
            body: String(item.body ?? ""),
            replyDraft: String(item.replyDraft ?? ""),
            updatedAt: String(item.updatedAt ?? nowFormatted()),
          }))
      : []

    const templates = Array.isArray(raw.templates)
      ? raw.templates
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : generateUid("tpl"),
            name: String(item.name ?? "").trim(),
            channel: ["全チャネル", ...CHANNELS].includes(item.channel)
              ? item.channel
              : "全チャネル",
            body: String(item.body ?? ""),
          }))
      : []

    const masters = Array.isArray(raw.masters)
      ? raw.masters
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : generateUid("mst"),
            name: String(item.name ?? "").trim(),
            type: item.type === "担当者" ? "担当者" : "ラベル",
          }))
      : []

    return { inquiries, templates, masters }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      return normalizeState(JSON.parse(raw))
    } catch {
      return null
    }
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ保存（localStorage）への書き込みに失敗しました")
    }
  }

  async function writeStateToFolder(handle) {
    if (!handle) return false
    try {
      const fileHandle = await handle.getFileHandle(FOLDER_FILE_NAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(
        JSON.stringify(
          {
            version: 1,
            savedAt: new Date().toISOString(),
            ...state,
          },
          null,
          2,
        ),
      )
      await writable.close()
      return true
    } catch {
      return false
    }
  }

  async function readStateFromFolder(handle) {
    if (!handle) return null
    try {
      const fileHandle = await handle.getFileHandle(FOLDER_FILE_NAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      return normalizeState(JSON.parse(text))
    } catch {
      return null
    }
  }

  async function persistState() {
    saveToLocalStorage()
    if (dirHandle) {
      const ok = await writeStateToFolder(dirHandle)
      if (!ok) {
        showToast("フォルダ自動保存に失敗したため、ブラウザ内保存へフォールバックしました")
      }
    }
  }

  function updateStorageBarUI() {
    const bar = $("storageBar")
    const text = $("storageStatusText")
    const barConnect = $("barConnectFolderBtn")
    const barReconnect = $("barReconnectFolderBtn")
    const barDisconnect = $("barDisconnectFolderBtn")
    const dataConnect = $("connectFolderBtn")
    const dataReconnect = $("reconnectFolderBtn")
    const dataDisconnect = $("disconnectFolderBtn")
    const note = $("folderSupportNote")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!supportsFileSystemAccess()) {
      text.textContent = "保存先：ブラウザ内（localStorage・自動保存）"
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
      note.innerHTML =
        "このブラウザは File System Access API に非対応のため、<code>localStorage</code> へ自動保存しています。必要に応じて下の JSON / CSV 書き出しをご利用ください。"
      return
    }

    if (dirHandle) {
      bar.classList.add("is-connected")
      text.textContent = `保存先：ローカルフォルダ自動保存ON（${dirHandle.name} / ${FOLDER_FILE_NAME}）＋ localStorage`
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.textContent = "別のフォルダに変更"
      dataConnect.classList.remove("hidden")
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (pendingDirHandle) {
      bar.classList.add("is-reconnect")
      text.textContent = `保存先：ブラウザ内保存中（前回のフォルダ「${pendingDirHandle.name}」への再接続が可能）`
      barConnect.classList.remove("hidden")
      barReconnect.classList.remove("hidden")
      barDisconnect.classList.remove("hidden")
      dataConnect.textContent = "保存フォルダを選択"
      dataConnect.classList.remove("hidden")
      dataReconnect.classList.remove("hidden")
      dataDisconnect.classList.remove("hidden")
    } else {
      text.textContent = "保存先：ブラウザ内（localStorage・自動保存）"
      barConnect.classList.remove("hidden")
      barReconnect.classList.add("hidden")
      barDisconnect.classList.add("hidden")
      dataConnect.textContent = "保存フォルダを選択"
      dataConnect.classList.remove("hidden")
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  async function handleConnectFolder() {
    if (!supportsFileSystemAccess()) {
      showToast("このブラウザではフォルダ自動保存機能は利用できません")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      const perm = await picked.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("フォルダへの書き込み権限が許可されませんでした")
        return
      }
      dirHandle = picked
      pendingDirHandle = null
      await saveHandleToIdb(dirHandle)

      const existing = await readStateFromFolder(dirHandle)
      if (existing) {
        const useFolder = window.confirm(
          `選択したフォルダ内に既存の ${FOLDER_FILE_NAME} が見つかりました。\nフォルダ内のデータを読み込みますか？（キャンセルすると現在の画面データで上書き保存します）`,
        )
        if (useFolder) {
          state = existing
          resetAllEditStates()
          saveToLocalStorage()
        } else {
          await writeStateToFolder(dirHandle)
        }
      } else {
        await writeStateToFolder(dirHandle)
      }

      updateStorageBarUI()
      renderAll()
      showToast(`フォルダ「${dirHandle.name}」への自動保存を開始しました`)
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダの接続に失敗しました")
    }
  }

  async function handleReconnectFolder() {
    if (!pendingDirHandle) return
    try {
      const perm = await pendingDirHandle.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("再接続の権限が許可されませんでした")
        return
      }
      dirHandle = pendingDirHandle
      pendingDirHandle = null
      const existing = await readStateFromFolder(dirHandle)
      if (existing) {
        state = existing
        resetAllEditStates()
        saveToLocalStorage()
      } else {
        await writeStateToFolder(dirHandle)
      }
      updateStorageBarUI()
      renderAll()
      showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
    } catch {
      showToast("フォルダへの再接続に失敗しました")
    }
  }

  async function handleDisconnectFolder() {
    if (
      !window.confirm(
        "ローカルフォルダとの自動保存連携を解除しますか？（保存済みファイルは削除されません）",
      )
    ) {
      return
    }
    dirHandle = null
    pendingDirHandle = null
    await clearHandleFromIdb()
    updateStorageBarUI()
    showToast("フォルダ連携を解除しました（localStorage保存を継続します）")
  }

  // Tab navigation
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName
      btn.classList.toggle("active", isMatch)
      btn.setAttribute("aria-selected", String(isMatch))
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Selectors population
  function getLabels() {
    return state.masters.filter((m) => m.type === "ラベル")
  }

  function getAgents() {
    return state.masters.filter((m) => m.type === "担当者")
  }

  function syncDropdownOptions() {
    // 1. Filter assignee select
    const filterAssigneeEl = $("filterAssignee")
    const agentNames = new Set(getAgents().map((a) => a.name))
    state.inquiries.forEach((inq) => {
      if (inq.assignee) agentNames.add(inq.assignee)
    })

    if (
      filters.assignee &&
      filters.assignee !== "__unassigned__" &&
      !agentNames.has(filters.assignee)
    ) {
      filters.assignee = ""
    }

    const filterOpts = [
      `<option value="">すべて</option>`,
      `<option value="__unassigned__">未割り当て</option>`,
      ...Array.from(agentNames).map(
        (name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`,
      ),
    ]
    filterAssigneeEl.innerHTML = filterOpts.join("")
    filterAssigneeEl.value = filters.assignee

    // 2. Inquiry form label select
    const inputLabelEl = $("inputLabel")
    const currentLabel = inputLabelEl.value
    const labelNames = new Set(getLabels().map((l) => l.name))
    if (editingInquiryId) {
      const target = state.inquiries.find((i) => i.id === editingInquiryId)
      if (target && target.label) labelNames.add(target.label)
    }
    inputLabelEl.innerHTML = [
      `<option value="">なし</option>`,
      ...Array.from(labelNames).map(
        (name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`,
      ),
    ].join("")
    if (currentLabel && labelNames.has(currentLabel)) {
      inputLabelEl.value = currentLabel
    }

    // 3. Inquiry form assignee select
    const inputAssigneeEl = $("inputAssignee")
    const currentAssignee = inputAssigneeEl.value
    const formAgentNames = new Set(getAgents().map((a) => a.name))
    if (editingInquiryId) {
      const target = state.inquiries.find((i) => i.id === editingInquiryId)
      if (target && target.assignee) formAgentNames.add(target.assignee)
    }
    inputAssigneeEl.innerHTML = [
      `<option value="">未割り当て</option>`,
      ...Array.from(formAgentNames).map(
        (name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`,
      ),
    ].join("")
    if (currentAssignee && formAgentNames.has(currentAssignee)) {
      inputAssigneeEl.value = currentAssignee
    }

    // 4. Template insert select
    const tplSelect = $("insertTemplateSelect")
    const prevTpl = tplSelect.value
    tplSelect.innerHTML = [
      `<option value="">テンプレートを選択...</option>`,
      ...state.templates.map(
        (tpl) =>
          `<option value="${escapeHtml(tpl.id)}">[${escapeHtml(tpl.channel)}] ${escapeHtml(tpl.name)}</option>`,
      ),
    ].join("")
    if (state.templates.some((t) => t.id === prevTpl)) {
      tplSelect.value = prevTpl
    }
  }

  // Rendering: KPI & List
  function renderKpis() {
    const total = state.inquiries.length
    const pending = state.inquiries.filter((i) => i.status === "未対応").length
    const approval = state.inquiries.filter((i) => i.status === "承認待ち").length
    const done = state.inquiries.filter((i) => i.status === "完了").length

    $("kpiTotal").textContent = `${total}件`
    $("kpiPending").textContent = `${pending}件`
    $("kpiApproval").textContent = `${approval}件`
    $("kpiDone").textContent = `${done}件`
  }

  function getStatusMeta(status) {
    switch (status) {
      case "未対応":
        return { cardClass: "status-pending", badgeClass: "badge-status-pending" }
      case "対応中":
        return { cardClass: "status-progress", badgeClass: "badge-status-progress" }
      case "承認待ち":
        return { cardClass: "status-approval", badgeClass: "badge-status-approval" }
      case "完了":
        return { cardClass: "status-done", badgeClass: "badge-status-done" }
      default:
        return { cardClass: "status-pending", badgeClass: "badge-status-pending" }
    }
  }

  function getChannelBadgeClass(channel) {
    switch (channel) {
      case "メール":
        return "badge-channel-mail"
      case "LINE":
        return "badge-channel-line"
      case "ECモール":
        return "badge-channel-ec"
      case "電話":
        return "badge-channel-phone"
      default:
        return "badge-channel-mail"
    }
  }

  function getFilteredInquiries() {
    const q = filters.search.trim().toLowerCase()
    return state.inquiries.filter((item) => {
      if (filters.channel && item.channel !== filters.channel) return false
      if (filters.status && item.status !== filters.status) return false
      if (filters.assignee === "__unassigned__") {
        if (item.assignee) return false
      } else if (filters.assignee && item.assignee !== filters.assignee) {
        return false
      }
      if (q) {
        const haystack = [
          item.id,
          item.subject,
          item.customer,
          item.channel,
          CHANNEL_LABELS[item.channel] || "",
          item.label,
          item.assignee,
          item.status,
          item.body,
          item.replyDraft,
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }

  function renderInquiryList() {
    const container = $("inquiryList")
    const filtered = getFilteredInquiries()
    $("listCountText").textContent = `表示中：${filtered.length}件 / 全${state.inquiries.length}件`

    if (state.inquiries.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されている問い合わせはありません（0件）。</p>
          <div class="btn-row" style="justify-content: center">
            <button type="button" class="btn btn-primary btn-sm" data-action="go-new-inquiry">
              ＋ 新規問い合わせを登録
            </button>
            <button type="button" class="btn btn-warning btn-sm" data-action="reseed-from-empty">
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
          <p>現在の検索・絞り込み条件に一致する問い合わせはありません。</p>
          <div class="btn-row" style="justify-content: center">
            <button type="button" class="btn btn-sm" data-action="clear-filters-empty">
              絞り込みを解除する
            </button>
          </div>
        </div>
      `
      return
    }

    container.innerHTML = filtered
      .map((item) => {
        const st = getStatusMeta(item.status)
        const chClass = getChannelBadgeClass(item.channel)
        const chLabel = CHANNEL_LABELS[item.channel] || item.channel
        const assigneeText = item.assignee ? item.assignee : "未割り当て"
        const labelBadge = item.label
          ? `<span class="badge badge-label">${escapeHtml(item.label)}</span>`
          : ""

        let lockAlertHtml = ""
        if (item.status === "対応中") {
          lockAlertHtml = `<div class="lock-alert is-progress">二重返信防止ロック中：${escapeHtml(assigneeText)}が現在対応しています。重複返信にご注意ください。</div>`
        } else if (item.status === "承認待ち") {
          lockAlertHtml = `<div class="lock-alert is-approval">承認待ち（送信ロック）：${escapeHtml(assigneeText)}の返信案を上長確認中です。</div>`
        }

        const statusOptions = STATUSES.map(
          (s) =>
            `<option value="${escapeHtml(s)}"${s === item.status ? " selected" : ""}>${escapeHtml(s)}</option>`,
        ).join("")

        return `
          <article class="record-card ${st.cardClass}" data-inquiry-id="${escapeHtml(item.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(item.id)} ・ 更新：${escapeHtml(item.updatedAt)}</div>
                <h3 class="record-title">${escapeHtml(item.subject)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${chClass}">${escapeHtml(chLabel)}</span>
                <span class="badge ${st.badgeClass}">${escapeHtml(item.status)}</span>
                ${labelBadge}
              </div>
            </div>

            ${lockAlertHtml}

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">顧客名</span>
                <span class="meta-value">${escapeHtml(item.customer)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">担当者</span>
                <span class="meta-value">${escapeHtml(assigneeText)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">ラベル</span>
                <span class="meta-value">${item.label ? escapeHtml(item.label) : "なし"}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">チャネル</span>
                <span class="meta-value">${escapeHtml(chLabel)}</span>
              </div>
            </div>

            <div class="record-memo-grid">
              <div class="record-memo">
                <span class="memo-heading">問い合わせ内容</span>${escapeHtml(item.body || "（未入力）")}
              </div>
              <div class="record-memo is-draft">
                <span class="memo-heading">返信案・社内コメント</span>${escapeHtml(item.replyDraft || "（未入力）")}
              </div>
            </div>

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label class="quick-status-label" for="qs-${escapeHtml(item.id)}">クイック変更：</label>
                <select
                  id="qs-${escapeHtml(item.id)}"
                  class="quick-status-select"
                  data-action="quick-status"
                  data-id="${escapeHtml(item.id)}"
                  aria-label="ステータス変更"
                >
                  ${statusOptions}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-inquiry"
                  data-id="${escapeHtml(item.id)}"
                >
                  全項目編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-inquiry"
                  data-id="${escapeHtml(item.id)}"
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

  // Rendering: Masters
  function renderTemplates() {
    const container = $("templateList")
    if (state.templates.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されている返信テンプレートはありません（0件）。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    container.innerHTML = state.templates
      .map(
        (tpl) => `
          <div class="master-item" data-template-id="${escapeHtml(tpl.id)}">
            <div class="master-item-row">
              <div class="master-info">
                <span class="badge ${tpl.channel === "全チャネル" ? "badge-label" : getChannelBadgeClass(tpl.channel)}">${escapeHtml(tpl.channel)}</span>
                <span class="master-name">${escapeHtml(tpl.name)}</span>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  data-action="copy-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  1クリックコピー
                </button>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-template"
                  data-id="${escapeHtml(tpl.id)}"
                >
                  削除
                </button>
              </div>
            </div>
            <p class="template-body-preview">${escapeHtml(tpl.body)}</p>
          </div>
        `,
      )
      .join("")
  }

  function renderMasterItems() {
    const container = $("masterItemList")
    if (state.masters.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>登録されているラベル・担当者はありません（0件）。下のフォームから追加できます。</p>
        </div>
      `
      return
    }

    container.innerHTML = state.masters
      .map((item) => {
        const typeClass = item.type === "担当者" ? "badge-type-agent" : "badge-type-label"
        return `
          <div class="master-item" data-master-id="${escapeHtml(item.id)}">
            <div class="master-item-row">
              <div class="master-info">
                <span class="badge ${typeClass}">${escapeHtml(item.type)}</span>
                <span class="master-name">${escapeHtml(item.name)}</span>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="edit-master"
                  data-id="${escapeHtml(item.id)}"
                >
                  編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-master"
                  data-id="${escapeHtml(item.id)}"
                >
                  削除
                </button>
              </div>
            </div>
          </div>
        `
      })
      .join("")
  }

  function syncQuickStatusChips() {
    document.querySelectorAll("#quickStatusChips .chip-btn").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.statusChip === filters.status)
    })
  }

  function renderAll() {
    syncDropdownOptions()
    syncQuickStatusChips()
    renderKpis()
    renderInquiryList()
    renderTemplates()
    renderMasterItems()
  }

  // Reset edit states
  function resetInquiryForm(silent = false) {
    editingInquiryId = null
    $("inquiryId").value = ""
    $("inquiryForm").reset()
    $("formHeading").textContent = "新規問い合わせの登録"
    $("saveInquiryBtn").textContent = "問い合わせを登録する"
    $("inquiryEditBanner").classList.add("hidden")
    syncDropdownOptions()
    if (!silent) {
      showToast("入力フォームをリセットしました")
    }
  }

  function resetTemplateForm() {
    editingTemplateId = null
    $("templateId").value = ""
    $("templateForm").reset()
    $("saveTemplateBtn").textContent = "テンプレートを追加"
    $("templateEditBanner").classList.add("hidden")
  }

  function resetMasterItemForm() {
    editingMasterItemId = null
    $("masterItemId").value = ""
    $("masterItemForm").reset()
    $("saveMasterItemBtn").textContent = "マスタを追加"
    $("masterItemEditBanner").classList.add("hidden")
  }

  function resetAllEditStates() {
    resetInquiryForm(true)
    resetTemplateForm()
    resetMasterItemForm()
  }

  // Inquiry CRUD handlers
  function startEditInquiry(id) {
    const item = state.inquiries.find((i) => i.id === id)
    if (!item) return

    editingInquiryId = item.id
    syncDropdownOptions()

    $("inquiryId").value = item.id
    $("inputSubject").value = item.subject
    $("inputCustomer").value = item.customer
    $("inputChannel").value = item.channel
    $("inputLabel").value = item.label || ""
    $("inputAssignee").value = item.assignee || ""
    $("inputStatus").value = item.status
    $("inputBody").value = item.body || ""
    $("inputReplyDraft").value = item.replyDraft || ""

    $("formHeading").textContent = `問い合わせの編集（${item.id}）`
    $("saveInquiryBtn").textContent = "変更を保存する"
    $("inquiryEditBannerText").textContent = `編集中：${item.id}「${item.subject}」`
    $("inquiryEditBanner").classList.remove("hidden")

    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleSaveInquiry(e) {
    e.preventDefault()
    const subject = $("inputSubject").value.trim()
    const customer = $("inputCustomer").value.trim()
    const channel = $("inputChannel").value
    const label = $("inputLabel").value
    const assignee = $("inputAssignee").value
    const status = $("inputStatus").value
    const body = $("inputBody").value.trim()
    const replyDraft = $("inputReplyDraft").value.trim()

    if (!subject) {
      showToast("件名を入力してください")
      $("inputSubject").focus()
      return
    }
    if (!customer) {
      showToast("顧客名を入力してください")
      $("inputCustomer").focus()
      return
    }

    if (editingInquiryId) {
      const idx = state.inquiries.findIndex((i) => i.id === editingInquiryId)
      if (idx !== -1) {
        state.inquiries[idx] = {
          ...state.inquiries[idx],
          subject,
          customer,
          channel,
          label,
          assignee,
          status,
          body,
          replyDraft,
          updatedAt: nowFormatted(),
        }
      }
      resetInquiryForm(true)
      await persistState()
      renderAll()
      switchTab("list")
      showToast("問い合わせを更新しました")
    } else {
      const newRecord = {
        id: generateInquiryId(),
        subject,
        customer,
        channel,
        label,
        assignee,
        status,
        body,
        replyDraft,
        updatedAt: nowFormatted(),
      }
      state.inquiries.unshift(newRecord)
      resetInquiryForm(true)
      await persistState()
      renderAll()
      switchTab("list")
      showToast(`問い合わせ（${newRecord.id}）を登録しました`)
    }
  }

  async function handleQuickStatusChange(id, newStatus) {
    const item = state.inquiries.find((i) => i.id === id)
    if (!item || !STATUSES.includes(newStatus)) return
    item.status = newStatus
    item.updatedAt = nowFormatted()
    await persistState()
    renderAll()
    showToast(`${item.id} のステータスを「${newStatus}」へ変更しました`)
  }

  async function handleDeleteInquiry(id) {
    const item = state.inquiries.find((i) => i.id === id)
    if (!item) return
    if (!window.confirm(`問い合わせ「${item.subject}（${item.id}）」を削除しますか？`)) {
      return
    }
    state.inquiries = state.inquiries.filter((i) => i.id !== id)
    if (editingInquiryId === id) {
      resetInquiryForm(true)
    }
    await persistState()
    renderAll()
    showToast(`問い合わせ（${id}）を削除しました`)
  }

  // Template CRUD & copy handlers
  async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.opacity = "0"
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand("copy")
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }

  async function handleCopyTemplate(id) {
    const tpl = state.templates.find((t) => t.id === id)
    if (!tpl) return
    const ok = await copyTextToClipboard(tpl.body)
    if (ok) {
      showToast(`テンプレート「${tpl.name}」をコピーしました`)
    } else {
      showToast("クリップボードへのコピーに失敗しました")
    }
  }

  function startEditTemplate(id) {
    const tpl = state.templates.find((t) => t.id === id)
    if (!tpl) return
    editingTemplateId = tpl.id
    $("templateId").value = tpl.id
    $("inputTemplateName").value = tpl.name
    $("inputTemplateChannel").value = tpl.channel
    $("inputTemplateBody").value = tpl.body
    $("saveTemplateBtn").textContent = "テンプレートを更新"
    $("templateEditBannerText").textContent = `編集中：${tpl.name}`
    $("templateEditBanner").classList.remove("hidden")
    $("inputTemplateName").focus()
  }

  async function handleSaveTemplate(e) {
    e.preventDefault()
    const name = $("inputTemplateName").value.trim()
    const channel = $("inputTemplateChannel").value
    const body = $("inputTemplateBody").value.trim()

    if (!name) {
      showToast("テンプレ名を入力してください")
      $("inputTemplateName").focus()
      return
    }
    if (!body) {
      showToast("テンプレート本文を入力してください")
      $("inputTemplateBody").focus()
      return
    }

    if (editingTemplateId) {
      const idx = state.templates.findIndex((t) => t.id === editingTemplateId)
      if (idx !== -1) {
        state.templates[idx] = { ...state.templates[idx], name, channel, body }
      }
      resetTemplateForm()
      await persistState()
      renderAll()
      showToast(`テンプレート「${name}」を更新しました`)
    } else {
      state.templates.push({
        id: generateUid("tpl"),
        name,
        channel,
        body,
      })
      resetTemplateForm()
      await persistState()
      renderAll()
      showToast(`テンプレート「${name}」を追加しました`)
    }
  }

  async function handleDeleteTemplate(id) {
    const tpl = state.templates.find((t) => t.id === id)
    if (!tpl) return
    if (!window.confirm(`返信テンプレート「${tpl.name}」を削除しますか？`)) {
      return
    }
    state.templates = state.templates.filter((t) => t.id !== id)
    if (editingTemplateId === id) {
      resetTemplateForm()
    }
    await persistState()
    renderAll()
    showToast(`テンプレート「${tpl.name}」を削除しました`)
  }

  // Labels & Agents Master CRUD
  function startEditMasterItem(id) {
    const item = state.masters.find((m) => m.id === id)
    if (!item) return
    editingMasterItemId = item.id
    $("masterItemId").value = item.id
    $("inputMasterItemName").value = item.name
    $("inputMasterItemType").value = item.type
    $("saveMasterItemBtn").textContent = "マスタを更新"
    $("masterItemEditBannerText").textContent = `編集中：${item.name}（${item.type}）`
    $("masterItemEditBanner").classList.remove("hidden")
    $("inputMasterItemName").focus()
  }

  async function handleSaveMasterItem(e) {
    e.preventDefault()
    const name = $("inputMasterItemName").value.trim()
    const type = $("inputMasterItemType").value

    if (!name) {
      showToast("名称を入力してください")
      $("inputMasterItemName").focus()
      return
    }

    const duplicate = state.masters.some(
      (m) => m.id !== editingMasterItemId && m.type === type && m.name === name,
    )
    if (duplicate) {
      showToast(`同じ種別（${type}）に「${name}」がすでに登録されています`)
      return
    }

    if (editingMasterItemId) {
      const idx = state.masters.findIndex((m) => m.id === editingMasterItemId)
      if (idx !== -1) {
        const prev = state.masters[idx]
        state.masters[idx] = { ...prev, name, type }

        // Keep inquiry references consistent when renaming within the same type
        if (prev.type === type && prev.name !== name) {
          state.inquiries.forEach((inq) => {
            if (type === "ラベル" && inq.label === prev.name) {
              inq.label = name
            } else if (type === "担当者" && inq.assignee === prev.name) {
              inq.assignee = name
            }
          })
          if (type === "担当者" && filters.assignee === prev.name) {
            filters.assignee = name
          }
        }
      }
      resetMasterItemForm()
      await persistState()
      renderAll()
      showToast(`マスタ「${name}（${type}）」を更新しました`)
    } else {
      state.masters.push({
        id: generateUid("mst"),
        name,
        type,
      })
      resetMasterItemForm()
      await persistState()
      renderAll()
      showToast(`マスタ「${name}（${type}）」を追加しました`)
    }
  }

  async function handleDeleteMasterItem(id) {
    const item = state.masters.find((m) => m.id === id)
    if (!item) return
    if (!window.confirm(`${item.type}「${item.name}」を削除しますか？`)) {
      return
    }
    state.masters = state.masters.filter((m) => m.id !== id)
    if (editingMasterItemId === id) {
      resetMasterItemForm()
    }
    if (item.type === "担当者" && filters.assignee === item.name) {
      filters.assignee = ""
    }
    await persistState()
    renderAll()
    showToast(`${item.type}「${item.name}」を削除しました`)
  }

  // Export / Import / Reseed / Reset
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function escapeCsvCell(value) {
    const str = String(value ?? "")
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  function handleExportCsv() {
    const headers = [
      "ID",
      "件名",
      "顧客名",
      "チャネル",
      "ラベル",
      "担当者",
      "ステータス",
      "問い合わせ内容",
      "返信案・社内コメント",
      "更新日時",
    ]
    const rows = state.inquiries.map((item) =>
      [
        item.id,
        item.subject,
        item.customer,
        item.channel,
        item.label,
        item.assignee || "未割り当て",
        item.status,
        item.body,
        item.replyDraft,
        item.updatedAt,
      ]
        .map(escapeCsvCell)
        .join(","),
    )
    const csv = "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const stamp = new Date().toISOString().slice(0, 10)
    downloadBlob(blob, `relation-daitai-inquiries-${stamp}.csv`)
    showToast(`CSVを出力しました（${state.inquiries.length}件）`)
  }

  function handleExportJson() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...state,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    const stamp = new Date().toISOString().slice(0, 10)
    downloadBlob(blob, `relation-daitai-backup-${stamp}.json`)
    showToast("JSONバックアップを書き出しました")
  }

  async function handleImportJson(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = ""
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const normalized = normalizeState(parsed)
      if (!normalized) {
        showToast("JSONの形式が正しくありません")
        return
      }
      if (
        !window.confirm(
          `選択したJSONファイル（問い合わせ${normalized.inquiries.length}件・テンプレ${normalized.templates.length}件・マスタ${normalized.masters.length}件）で現在のデータを上書き復元しますか？`,
        )
      ) {
        return
      }
      state = normalized
      clearFilters(true)
      resetAllEditStates()
      await persistState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    }
  }

  async function handleReseedSample() {
    if (
      !window.confirm(
        "現在のデータを上書きしてサンプルデータ（問い合わせ6件・テンプレ3件・マスタ4件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSeedData()
    clearFilters(true)
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  async function handleResetAllData() {
    if (
      !window.confirm(
        "すべての問い合わせ・返信テンプレート・ラベル／担当者マスタを削除し、0件に初期化しますか？この操作は取り消せません。",
      )
    ) {
      return
    }
    state = { inquiries: [], templates: [], masters: [] }
    clearFilters(true)
    resetAllEditStates()
    await persistState()
    renderAll()
    showToast("すべてのデータを0件に初期化しました")
  }

  function clearFilters(silent = false) {
    filters = { search: "", channel: "", status: "", assignee: "" }
    $("searchInput").value = ""
    $("filterChannel").value = ""
    $("filterStatus").value = ""
    $("filterAssignee").value = ""
    if (!silent) {
      renderAll()
    }
  }

  // Event bindings
  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    $("headerNewInquiryBtn").addEventListener("click", () => {
      if (editingInquiryId) {
        if (!window.confirm("現在の編集内容を破棄して新規問い合わせ登録へ切り替えますか？")) {
          return
        }
        resetInquiryForm(true)
      }
      switchTab("form")
      $("inputSubject").focus()
    })

    // Storage bar & Data tab folder controls
    $("barConnectFolderBtn").addEventListener("click", handleConnectFolder)
    $("barReconnectFolderBtn").addEventListener("click", handleReconnectFolder)
    $("barDisconnectFolderBtn").addEventListener("click", handleDisconnectFolder)
    $("connectFolderBtn").addEventListener("click", handleConnectFolder)
    $("reconnectFolderBtn").addEventListener("click", handleReconnectFolder)
    $("disconnectFolderBtn").addEventListener("click", handleDisconnectFolder)

    // Filters
    $("searchInput").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderInquiryList()
    })
    $("filterChannel").addEventListener("change", (e) => {
      filters.channel = e.target.value
      renderInquiryList()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      syncQuickStatusChips()
      renderInquiryList()
    })
    $("filterAssignee").addEventListener("change", (e) => {
      filters.assignee = e.target.value
      renderInquiryList()
    })
    $("clearFiltersBtn").addEventListener("click", () => clearFilters(false))

    $("quickStatusChips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn")
      if (!btn) return
      filters.status = btn.dataset.statusChip || ""
      $("filterStatus").value = filters.status
      syncQuickStatusChips()
      renderInquiryList()
    })

    // Inquiry list delegated actions
    $("inquiryList").addEventListener("change", (e) => {
      const sel = e.target.closest('select[data-action="quick-status"]')
      if (!sel) return
      handleQuickStatusChange(sel.dataset.id, sel.value)
    })

    $("inquiryList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      if (action === "edit-inquiry") {
        startEditInquiry(btn.dataset.id)
      } else if (action === "delete-inquiry") {
        handleDeleteInquiry(btn.dataset.id)
      } else if (action === "go-new-inquiry") {
        resetInquiryForm(true)
        switchTab("form")
        $("inputSubject").focus()
      } else if (action === "reseed-from-empty") {
        handleReseedSample()
      } else if (action === "clear-filters-empty") {
        clearFilters(false)
      }
    })

    // Inquiry form
    $("inquiryForm").addEventListener("submit", handleSaveInquiry)
    $("cancelInquiryEditBtn").addEventListener("click", () => {
      if (!window.confirm("編集をキャンセルして新規登録フォームへ戻しますか？")) return
      resetInquiryForm(false)
    })
    $("resetInquiryFormBtn").addEventListener("click", () => {
      const hasInput =
        $("inputSubject").value.trim() ||
        $("inputCustomer").value.trim() ||
        $("inputBody").value.trim() ||
        $("inputReplyDraft").value.trim() ||
        editingInquiryId
      if (hasInput && !window.confirm("現在の入力内容をクリアしますか？")) {
        return
      }
      resetInquiryForm(false)
    })
    $("insertTemplateBtn").addEventListener("click", () => {
      const tplId = $("insertTemplateSelect").value
      if (!tplId) {
        showToast("挿入するテンプレートを選択してください")
        return
      }
      const tpl = state.templates.find((t) => t.id === tplId)
      if (!tpl) return
      const draftEl = $("inputReplyDraft")
      draftEl.value = draftEl.value.trim() ? `${draftEl.value.trim()}\n\n${tpl.body}` : tpl.body
      showToast(`テンプレート「${tpl.name}」を返信案へ挿入しました`)
    })

    // Template master
    $("templateForm").addEventListener("submit", handleSaveTemplate)
    $("cancelTemplateEditBtn").addEventListener("click", () => {
      if (!window.confirm("テンプレートの編集をキャンセルしますか？")) return
      resetTemplateForm()
    })
    $("templateList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      if (action === "copy-template") {
        handleCopyTemplate(btn.dataset.id)
      } else if (action === "edit-template") {
        startEditTemplate(btn.dataset.id)
      } else if (action === "delete-template") {
        handleDeleteTemplate(btn.dataset.id)
      }
    })

    // Labels & Agents master
    $("masterItemForm").addEventListener("submit", handleSaveMasterItem)
    $("cancelMasterItemEditBtn").addEventListener("click", () => {
      if (!window.confirm("マスタ項目の編集をキャンセルしますか？")) return
      resetMasterItemForm()
    })
    $("masterItemList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      if (action === "edit-master") {
        startEditMasterItem(btn.dataset.id)
      } else if (action === "delete-master") {
        handleDeleteMasterItem(btn.dataset.id)
      }
    })

    // Data tab
    $("exportCsvBtn").addEventListener("click", handleExportCsv)
    $("exportJsonBtn").addEventListener("click", handleExportJson)
    $("importJsonInput").addEventListener("change", handleImportJson)
    $("reseedSampleBtn").addEventListener("click", handleReseedSample)
    $("resetAllDataBtn").addEventListener("click", handleResetAllData)
  }

  async function init() {
    const saved = loadFromLocalStorage()
    if (saved) {
      state = saved
    } else {
      state = createSeedData()
      saveToLocalStorage()
    }

    if (supportsFileSystemAccess()) {
      const storedHandle = await loadHandleFromIdb()
      if (storedHandle) {
        try {
          const perm = await storedHandle.queryPermission({ mode: "readwrite" })
          if (perm === "granted") {
            dirHandle = storedHandle
            const folderData = await readStateFromFolder(dirHandle)
            if (folderData) {
              state = folderData
              saveToLocalStorage()
            }
          } else {
            pendingDirHandle = storedHandle
          }
        } catch {
          pendingDirHandle = null
        }
      }
    }

    bindEvents()
    updateStorageBarUI()
    renderAll()
    switchTab(activeTab)
  }

  document.addEventListener("DOMContentLoaded", init)
})()
