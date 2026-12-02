;(() => {
  "use strict"

  const STORAGE_KEY = "haihaimail_daitai_state_v1"
  const IDB_NAME = "haihaimail_daitai_fs_db"
  const IDB_STORE = "handles"
  const IDB_KEY = "saveDirectory"
  const SAVE_FILENAME = "haihaimail-daitai-data.json"

  const STATUS_LIST = ["下書き", "承認待ち", "配信予約", "配信済"]

  const STATUS_META = {
    下書き: { cardClass: "status-draft", badgeClass: "badge-draft", dotColor: "#64748b" },
    承認待ち: { cardClass: "status-review", badgeClass: "badge-review", dotColor: "#0369a1" },
    配信予約: { cardClass: "status-scheduled", badgeClass: "badge-scheduled", dotColor: "#b45309" },
    配信済: { cardClass: "status-sent", badgeClass: "badge-sent", dotColor: "#15803d" },
  }

  function createSeedState() {
    return {
      version: 1,
      groups: [
        {
          id: "grp-1",
          name: "既存導入企業（全プラン契約中）",
          expectedCount: 420,
          note: "月額契約中の取引先担当者・機能アップデートや重要なお知らせ向け",
        },
        {
          id: "grp-2",
          name: "展示会・資料請求リード（直近90日）",
          expectedCount: 860,
          note: "展示会名刺交換・ホワイトペーパーDL経由の見込み客・ウェビナー案内向け",
        },
        {
          id: "grp-3",
          name: "休眠・失注フォロー対象（6ヶ月以上未接触）",
          expectedCount: 530,
          note: "過去に商談または見積提出歴があり半年以上動きがない企業",
        },
        {
          id: "grp-4",
          name: "販売代理店・パートナー企業",
          expectedCount: 95,
          note: "紹介パートナー・販売代理店の営業責任者および実務担当者",
        },
      ],
      signatures: [
        {
          id: "sig-1",
          name: "営業部 標準署名（ご案内・ウェビナー用）",
          body: [
            "----------------------------",
            "株式会社サンプルソリューションズ 営業部",
            "〒100-0001 東京都千代田区サンプル1-2-3",
            "TEL: 03-0000-1111 / MAIL: sales@example.co.jp",
            "Web: https://example.co.jp",
            "----------------------------",
          ].join("\n"),
        },
        {
          id: "sig-2",
          name: "カスタマーサクセス部 署名（既存顧客向け）",
          body: [
            "----------------------------",
            "株式会社サンプルソリューションズ",
            "カスタマーサクセス部 サポート窓口",
            "受付時間：平日 10:00〜18:00（土日祝除く）",
            "MAIL: support@example.co.jp",
            "----------------------------",
          ].join("\n"),
        },
        {
          id: "sig-3",
          name: "配信停止・お問い合わせ定型フッター",
          body: [
            "※本メールは送信専用アドレスより配信しております。",
            "※配信停止をご希望の場合は、以下フォームよりお手続きください。",
            "配信停止：https://example.co.jp/unsubscribe",
          ].join("\n"),
        },
      ],
      campaigns: [
        {
          id: "MAIL-2026-001",
          subject: "【ご案内】請求・業務管理クラウド Ver.4.2 機能アップデートのお知らせ",
          groupId: "grp-1",
          scheduledDate: "2026-04-08",
          status: "配信済",
          recipientCount: 420,
          owner: "佐藤 健太",
          body: [
            "{{会社名}}",
            "{{担当者名}} 様",
            "",
            "平素は弊社サービスをご利用いただき、誠にありがとうございます。",
            "4月10日（金）より、請求・業務管理クラウド Ver.4.2 を公開いたします。",
            "",
            "■ 主なアップデート内容",
            "・月次請求書の一括PDF出力スピードを約2倍に改善",
            "・取引先マスタのCSVインポート項目を追加",
            "",
            "アップデートに伴うサービス停止はございません。",
            "ご不明点がございましたらサポート窓口までお問い合わせください。",
          ].join("\n"),
          memo: "既存全契約社へ配信完了。開封後の問い合わせ3件対応済み。",
        },
        {
          id: "MAIL-2026-002",
          subject:
            "【無料ウェビナー】月次集計とメール配信コストを半減する業務見直し事例（4/22開催）",
          groupId: "grp-2",
          scheduledDate: "2026-04-14",
          status: "配信済",
          recipientCount: 860,
          owner: "田中 美咲",
          body: [
            "{{会社名}}",
            "{{担当者名}} 様",
            "",
            "先日は資料をご請求いただき、誠にありがとうございました。",
            "今回は、中堅・中小企業様向けに「固定費を抑えた法人メール運用」をテーマとした無料オンラインセミナーを開催いたします。",
            "",
            "■ 開催日時：2026年4月22日（水）14:00〜14:45",
            "■ 参加費：無料（Zoom開催・顔出し不要）",
            "",
            "当日ご都合が合わない方へもアーカイブ動画をお送りいたします。",
          ].join("\n"),
          memo: "申込42社獲得。前日リマインドは別途配信予定。",
        },
        {
          id: "MAIL-2026-003",
          subject: "【重要】ゴールデンウィーク期間中のサポート窓口営業日程のご案内",
          groupId: "grp-1",
          scheduledDate: "2026-04-24",
          status: "配信予約",
          recipientCount: 420,
          owner: "鈴木 大輔",
          body: [
            "{{会社名}}",
            "{{担当者名}} 様",
            "",
            "いつも大変お世話になっております。",
            "ゴールデンウィーク期間中のサポート窓口営業日程をご案内申し上げます。",
            "",
            "■ 休業期間：2026年5月2日（土）〜 5月6日（水）",
            "■ 通常営業再開：2026年5月7日（木）10:00〜",
            "",
            "休業期間中にいただいたお問い合わせは、5月7日より順次ご回答いたします。",
          ].join("\n"),
          memo: "CS責任者承認済み。4/24 10:00配信予定。",
        },
        {
          id: "MAIL-2026-004",
          subject: "【パートナー様限定】2026年Q2 紹介キャンペーン・最新営業資料のご共有",
          groupId: "grp-4",
          scheduledDate: "2026-04-28",
          status: "配信予約",
          recipientCount: 95,
          owner: "高橋 誠",
          body: [
            "{{会社名}}",
            "{{担当者名}} 様",
            "",
            "日頃より弊社サービスの拡販にご協力いただき、心より御礼申し上げます。",
            "2026年第2四半期のパートナー様向け最新営業資料と紹介キャンペーン要項を更新いたしました。",
            "",
            "■ 更新内容",
            "・競合比較シート（2026年春版）の追加",
            "・初回商談設定インセンティブの適用条件緩和",
            "",
            "パートナーポータルより最新PDFをダウンロードいただけます。",
          ].join("\n"),
          memo: "代理店向けポータルURL差し替え確認済み。",
        },
        {
          id: "MAIL-2026-005",
          subject:
            "【事例資料のご案内】導入3ヶ月で商談化率1.4倍になったBtoBメール運用チェックリスト",
          groupId: "grp-3",
          scheduledDate: "2026-05-07",
          status: "承認待ち",
          recipientCount: 530,
          owner: "田中 美咲",
          body: [
            "{{会社名}}",
            "{{担当者名}} 様",
            "",
            "ご無沙汰しております。株式会社サンプルソリューションズの田中です。",
            "以前お話しさせていただいた法人メール配信の運用改善について、最新の導入事例集をまとめましたのでお送りいたします。",
            "",
            "・名刺交換後のフォロー漏れを防ぐセグメント設計",
            "・営業担当ごとに文面がバラつく課題の解消手順",
            "",
            "15分ほどのオンライン情報交換も承っておりますので、お気軽にご返信ください。",
          ].join("\n"),
          memo: "営業部長の文面レビュー待ち。5/1までに承認予定。",
        },
        {
          id: "MAIL-2026-006",
          subject: "【個別相談会】既存システムからの移行・配信コスト見直し無料診断（5月枠）",
          groupId: "grp-2",
          scheduledDate: "2026-05-14",
          status: "下書き",
          recipientCount: 310,
          owner: "佐藤 健太",
          body: [
            "{{会社名}}",
            "{{担当者名}} 様",
            "",
            "お世話になっております。株式会社サンプルソリューションズの佐藤です。",
            "5月限定で、現在ご利用中のメール配信ツールの月額コストと運用工数を診断する個別相談会（30分・無料）を受け付けております。",
            "",
            "■ こんな企業様におすすめです",
            "・毎月数回の配信のために高額な固定費を支払っている",
            "・取引先リストと文面履歴がExcelで散在している",
          ].join("\n"),
          memo: "直近30日の資料請求リードのみに絞り込むか検討中。",
        },
      ],
    }
  }

  let state = createSeedState()
  let activeTab = "list"
  let filters = {
    keyword: "",
    groupId: "",
    status: "",
  }
  let fsDirHandle = null
  let fsNeedsReconnect = false
  let toastTimer = null

  const $ = (id) => document.getElementById(id)

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatNumber(num) {
    const n = Number(num)
    if (!Number.isFinite(n) || n < 0) return "0"
    return Math.floor(n).toLocaleString("ja-JP")
  }

  function showToast(message) {
    const el = $("toast")
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 3000)
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSeedState()
    const groups = Array.isArray(raw.groups)
      ? raw.groups
          .filter((g) => g && typeof g === "object" && typeof g.name === "string")
          .map((g, idx) => ({
            id: typeof g.id === "string" && g.id ? g.id : `grp-${Date.now()}-${idx}`,
            name: g.name.trim(),
            expectedCount: Math.max(0, Math.floor(Number(g.expectedCount) || 0)),
            note: typeof g.note === "string" ? g.note : "",
          }))
      : []
    const signatures = Array.isArray(raw.signatures)
      ? raw.signatures
          .filter((s) => s && typeof s === "object" && typeof s.name === "string")
          .map((s, idx) => ({
            id: typeof s.id === "string" && s.id ? s.id : `sig-${Date.now()}-${idx}`,
            name: s.name.trim(),
            body: typeof s.body === "string" ? s.body : "",
          }))
      : []
    const campaigns = Array.isArray(raw.campaigns)
      ? raw.campaigns
          .filter((c) => c && typeof c === "object" && typeof c.subject === "string")
          .map((c, idx) => ({
            id: typeof c.id === "string" && c.id ? c.id : `MAIL-${Date.now()}-${idx}`,
            subject: c.subject.trim(),
            groupId: typeof c.groupId === "string" ? c.groupId : "",
            scheduledDate: typeof c.scheduledDate === "string" ? c.scheduledDate : "",
            status: STATUS_LIST.includes(c.status) ? c.status : "下書き",
            recipientCount: Math.max(0, Math.floor(Number(c.recipientCount) || 0)),
            owner: typeof c.owner === "string" ? c.owner : "",
            body: typeof c.body === "string" ? c.body : "",
            memo: typeof c.memo === "string" ? c.memo : "",
          }))
      : []
    return {
      version: 1,
      groups,
      signatures,
      campaigns,
    }
  }

  function loadFromLocalStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        state = createSeedState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        return
      }
      state = normalizeState(JSON.parse(saved))
    } catch {
      state = createSeedState()
    }
  }

  async function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ保存領域の書き込みに失敗しました")
    }
    if (fsDirHandle && !fsNeedsReconnect) {
      try {
        const fileHandle = await fsDirHandle.getFileHandle(SAVE_FILENAME, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(JSON.stringify(state, null, 2))
        await writable.close()
      } catch {
        fsNeedsReconnect = true
        renderStorageBar()
      }
    }
  }

  // IndexedDB helpers for persisting File System Access API directory handle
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

  async function saveDirHandle(handle) {
    try {
      const db = await openHandleDb()
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
      await new Promise((res, rej) => {
        tx.oncomplete = res
        tx.onerror = () => rej(tx.error)
      })
    } catch {
      // ignore IndexedDB errors
    }
  }

  async function loadDirHandle() {
    try {
      const db = await openHandleDb()
      const tx = db.transaction(IDB_STORE, "readonly")
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      return await new Promise((res, rej) => {
        req.onsuccess = () => res(req.result || null)
        req.onerror = () => rej(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearDirHandle() {
    try {
      const db = await openHandleDb()
      const tx = db.transaction(IDB_STORE, "readwrite")
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      await new Promise((res, rej) => {
        tx.oncomplete = res
        tx.onerror = () => rej(tx.error)
      })
    } catch {
      // ignore
    }
  }

  function isFsSupported() {
    return typeof window.showDirectoryPicker === "function"
  }

  async function initFolderStorage() {
    if (!isFsSupported()) {
      renderStorageBar()
      return
    }
    const savedHandle = await loadDirHandle()
    if (!savedHandle) {
      renderStorageBar()
      return
    }
    fsDirHandle = savedHandle
    try {
      const perm = await fsDirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsNeedsReconnect = false
        await readFromConnectedFolderIfExists()
      } else {
        fsNeedsReconnect = true
      }
    } catch {
      fsNeedsReconnect = true
    }
    renderStorageBar()
  }

  async function readFromConnectedFolderIfExists() {
    if (!fsDirHandle) return
    try {
      const fileHandle = await fsDirHandle.getFileHandle(SAVE_FILENAME)
      const file = await fileHandle.getFile()
      const text = await file.text()
      if (text.trim()) {
        state = normalizeState(JSON.parse(text))
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        renderAll()
      }
    } catch {
      // File doesn't exist yet in folder; write current state
      await saveState()
    }
  }

  async function handleSelectFolder() {
    if (!isFsSupported()) {
      showToast("お使いのブラウザはフォルダ自動保存に非対応です（localStorageで保存されます）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      fsDirHandle = handle
      fsNeedsReconnect = false
      await saveDirHandle(handle)
      await saveState()
      renderStorageBar()
      showToast(`フォルダ「${handle.name}」への自動保存を開始しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダの選択に失敗しました")
      }
    }
  }

  async function handleReconnectFolder() {
    if (!fsDirHandle) {
      await handleSelectFolder()
      return
    }
    try {
      const perm = await fsDirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsNeedsReconnect = false
        await readFromConnectedFolderIfExists()
        renderStorageBar()
        showToast(`フォルダ「${fsDirHandle.name}」に再接続しました`)
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした")
      }
    } catch {
      showToast("フォルダへの再接続に失敗しました")
    }
  }

  async function handleDisconnectFolder() {
    fsDirHandle = null
    fsNeedsReconnect = false
    await clearDirHandle()
    renderStorageBar()
    showToast("フォルダ連携を解除し、ブラウザ内保存（localStorage）へ切り替えました")
  }

  function renderStorageBar() {
    const bar = $("storageBar")
    const statusText = $("storageStatusText")
    const detailText = $("folderDetailStatus")
    const btnQuickConnect = $("btnQuickConnectFolder")
    const btnQuickReconnect = $("btnQuickReconnectFolder")
    const btnSelect = $("btnSelectFolder")
    const btnReconnect = $("btnReconnectFolder")
    const btnDisconnect = $("btnDisconnectFolder")

    bar.classList.remove("is-connected", "is-reconnect")

    if (!isFsSupported()) {
      statusText.textContent =
        "保存先：ブラウザ内保存（localStorage）※フォルダ自動保存非対応ブラウザ"
      detailText.textContent =
        "現在の保存モード：localStorage（このブラウザはフォルダ自動保存非対応）"
      btnQuickConnect.classList.add("hidden")
      btnQuickReconnect.classList.add("hidden")
      btnSelect.disabled = true
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
      return
    }

    btnSelect.disabled = false

    if (fsDirHandle && !fsNeedsReconnect) {
      bar.classList.add("is-connected")
      statusText.textContent = `保存先：フォルダ自動保存中（${fsDirHandle.name} / ${SAVE_FILENAME}）`
      detailText.textContent = `現在の保存モード：フォルダ自動保存中（${fsDirHandle.name}）`
      btnQuickConnect.classList.add("hidden")
      btnQuickReconnect.classList.add("hidden")
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.remove("hidden")
    } else if (fsDirHandle && fsNeedsReconnect) {
      bar.classList.add("is-reconnect")
      statusText.textContent = `保存先：フォルダ「${fsDirHandle.name}」への再接続が必要です（現在はlocalStorage保存）`
      detailText.textContent = `現在の保存モード：再接続待ち（${fsDirHandle.name}）`
      btnQuickConnect.classList.add("hidden")
      btnQuickReconnect.classList.remove("hidden")
      btnReconnect.classList.remove("hidden")
      btnDisconnect.classList.remove("hidden")
    } else {
      statusText.textContent = "保存先：ブラウザ内保存（localStorage）"
      detailText.textContent = "現在の保存モード：localStorage（ブラウザ内保存）"
      btnQuickConnect.classList.remove("hidden")
      btnQuickReconnect.classList.add("hidden")
      btnReconnect.classList.add("hidden")
      btnDisconnect.classList.add("hidden")
    }
  }

  // Tab switching
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function getGroupName(groupId) {
    if (!groupId) return "未設定"
    const found = state.groups.find((g) => g.id === groupId)
    return found ? found.name : "削除済みグループ"
  }

  function nextCampaignId() {
    const year = new Date().getFullYear()
    let maxNum = 0
    state.campaigns.forEach((c) => {
      const m = String(c.id).match(/(\d+)$/)
      if (m) {
        const num = Number(m[1])
        if (num > maxNum) maxNum = num
      }
    })
    return `MAIL-${year}-${String(maxNum + 1).padStart(3, "0")}`
  }

  function renderKpis() {
    const total = state.campaigns.length
    const sent = state.campaigns.filter((c) => c.status === "配信済").length
    const scheduled = state.campaigns.filter((c) => c.status === "配信予約").length
    const totalRecipients = state.groups.reduce(
      (sum, g) => sum + Math.max(0, Number(g.expectedCount) || 0),
      0,
    )

    $("kpiTotalCampaigns").textContent = `${formatNumber(total)} 件`
    $("kpiSentCount").textContent = `${formatNumber(sent)} 件`
    $("kpiScheduledCount").textContent = `${formatNumber(scheduled)} 件`
    $("kpiTotalRecipients").textContent = `${formatNumber(totalRecipients)} 件`
  }

  function renderFilterControls() {
    const groupSelect = $("filterGroup")
    const prevValue = filters.groupId
    const options = ['<option value="">すべてのグループ</option>']
    state.groups.forEach((g) => {
      options.push(
        `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}（${formatNumber(g.expectedCount)}件）</option>`,
      )
    })
    groupSelect.innerHTML = options.join("")
    if (prevValue && state.groups.some((g) => g.id === prevValue)) {
      groupSelect.value = prevValue
    } else {
      filters.groupId = ""
      groupSelect.value = ""
    }

    $("filterStatus").value = filters.status
    $("filterKeyword").value = filters.keyword

    const chipsWrap = $("statusChips")
    const counts = {}
    STATUS_LIST.forEach((s) => {
      counts[s] = state.campaigns.filter((c) => c.status === s).length
    })
    const chipHtml = [
      `<button type="button" class="chip-btn ${filters.status === "" ? "active" : ""}" data-status-chip="">すべて (${state.campaigns.length})</button>`,
    ]
    STATUS_LIST.forEach((s) => {
      const meta = STATUS_META[s]
      chipHtml.push(
        `<button type="button" class="chip-btn ${filters.status === s ? "active" : ""}" data-status-chip="${escapeHtml(s)}"><span class="chip-dot" style="background:${meta.dotColor}"></span>${escapeHtml(s)} (${counts[s]})</button>`,
      )
    })
    chipsWrap.innerHTML = chipHtml.join("")
  }

  function getFilteredCampaigns() {
    const kw = filters.keyword.trim().toLowerCase()
    return state.campaigns.filter((c) => {
      if (filters.groupId && c.groupId !== filters.groupId) return false
      if (filters.status && c.status !== filters.status) return false
      if (kw) {
        const hay = [c.id, c.subject, c.body, c.owner, c.memo, getGroupName(c.groupId), c.status]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }

  function renderCampaignList() {
    const listEl = $("campaignList")
    const filtered = getFilteredCampaigns()
    $("listResultCount").textContent =
      `${filtered.length} 件表示（全 ${state.campaigns.length} 件）`

    if (state.campaigns.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>配信企画はまだ登録されていません。</p>
          <div class="btn-row" style="justify-content:center">
            <button type="button" class="btn btn-primary" id="btnEmptyCreate">＋ 新規配信企画を作成</button>
          </div>
        </div>
      `
      const btnEmptyCreate = $("btnEmptyCreate")
      if (btnEmptyCreate) {
        btnEmptyCreate.addEventListener("click", () => {
          resetCampaignForm()
          switchTab("form")
        })
      }
      return
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>条件に一致する配信企画が見つかりませんでした。</p>
          <div class="btn-row" style="justify-content:center">
            <button type="button" class="btn" id="btnEmptyClearFilter">絞り込み条件をクリア</button>
          </div>
        </div>
      `
      const btnClear = $("btnEmptyClearFilter")
      if (btnClear) {
        btnClear.addEventListener("click", resetFilters)
      }
      return
    }

    listEl.innerHTML = filtered
      .map((c) => {
        const meta = STATUS_META[c.status] || STATUS_META["下書き"]
        const groupName = getGroupName(c.groupId)
        const statusOptions = STATUS_LIST.map(
          (s) =>
            `<option value="${escapeHtml(s)}" ${c.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`,
        ).join("")
        const memoBlock = c.memo
          ? `<div class="record-memo"><strong>社内メモ：</strong>${escapeHtml(c.memo)}</div>`
          : ""

        return `
          <article class="record-card ${meta.cardClass}" data-campaign-id="${escapeHtml(c.id)}">
            <div class="record-top">
              <div class="record-title-wrap">
                <div class="record-id">${escapeHtml(c.id)}</div>
                <h3 class="record-title">${escapeHtml(c.subject)}</h3>
              </div>
              <div class="record-badges">
                <span class="badge ${meta.badgeClass}">${escapeHtml(c.status)}</span>
                <span class="badge badge-group">${escapeHtml(groupName)}</span>
              </div>
            </div>

            <div class="record-meta">
              <div class="meta-item">
                <span class="meta-label">配信予定日</span>
                <span class="meta-value">${escapeHtml(c.scheduledDate || "未定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">配信対象件数</span>
                <span class="meta-value">${formatNumber(c.recipientCount)} 件</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">担当者</span>
                <span class="meta-value">${escapeHtml(c.owner || "未設定")}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">対象グループ</span>
                <span class="meta-value">${escapeHtml(groupName)}</span>
              </div>
            </div>

            <pre class="record-body-preview">${escapeHtml(c.body)}</pre>
            ${memoBlock}

            <div class="record-footer">
              <div class="quick-status-wrap">
                <label for="qs-${escapeHtml(c.id)}">ステータス変更：</label>
                <select
                  id="qs-${escapeHtml(c.id)}"
                  class="quick-status-select"
                  data-action="quick-status"
                  data-id="${escapeHtml(c.id)}"
                >
                  ${statusOptions}
                </select>
              </div>
              <div class="btn-row">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="copy-campaign"
                  data-id="${escapeHtml(c.id)}"
                >
                  📋 件名＋本文コピー
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  data-action="edit-campaign"
                  data-id="${escapeHtml(c.id)}"
                >
                  ✏️ 編集
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  data-action="delete-campaign"
                  data-id="${escapeHtml(c.id)}"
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

  async function copyText(text, successMessage) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
        showToast(successMessage)
        return
      }
    } catch {
      // fallback below
    }
    const ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand("copy")
      showToast(successMessage)
    } catch {
      showToast("コピーに失敗しました")
    } finally {
      document.body.removeChild(ta)
    }
  }

  // Campaign Form
  function populateCampaignFormSelects(selectedGroupId = "") {
    const groupSelect = $("campaignGroupId")
    const opts = []
    if (state.groups.length === 0) {
      opts.push('<option value="">（配信先グループ未登録）</option>')
    } else {
      opts.push('<option value="">グループを選択してください</option>')
      state.groups.forEach((g) => {
        opts.push(
          `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}（想定 ${formatNumber(g.expectedCount)}件）</option>`,
        )
      })
    }
    if (selectedGroupId && !state.groups.some((g) => g.id === selectedGroupId)) {
      opts.push(`<option value="${escapeHtml(selectedGroupId)}">（削除済みグループ）</option>`)
    }
    groupSelect.innerHTML = opts.join("")
    groupSelect.value = selectedGroupId || ""

    const sigSelect = $("signatureInsertSelect")
    if (state.signatures.length === 0) {
      sigSelect.innerHTML = '<option value="">（登録済みの署名がありません）</option>'
      $("btnInsertSignature").disabled = true
    } else {
      sigSelect.innerHTML = state.signatures
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
        .join("")
      $("btnInsertSignature").disabled = false
    }
  }

  function updateMergePreview() {
    const subject = $("campaignSubject").value
    const body = $("campaignBody").value
    const replaceTags = (str) =>
      str
        .replace(/\{\{会社名\}\}/g, "株式会社サンプル商事")
        .replace(/\{\{担当者名\}\}/g, "山田 太郎")

    $("mergePreviewSubject").textContent = subject.trim()
      ? `件名：${replaceTags(subject)}`
      : "（件名未入力）"
    $("mergePreviewBody").textContent = body.trim()
      ? replaceTags(body)
      : "（本文を入力すると差し込み後のイメージが表示されます）"
  }

  function resetCampaignForm() {
    $("campaignId").value = ""
    $("campaignSubject").value = ""
    populateCampaignFormSelects("")
    $("campaignScheduledDate").value = ""
    $("campaignStatus").value = "下書き"
    $("campaignRecipientCount").value = ""
    $("campaignOwner").value = ""
    $("campaignBody").value = ""
    $("campaignMemo").value = ""
    $("campaignFormTitle").textContent = "新規配信企画の作成"
    $("btnSaveCampaign").textContent = "新規配信企画を保存"
    $("campaignEditBanner").classList.add("hidden")
    updateMergePreview()
  }

  function startEditCampaign(id) {
    const c = state.campaigns.find((item) => item.id === id)
    if (!c) return
    $("campaignId").value = c.id
    $("campaignSubject").value = c.subject
    populateCampaignFormSelects(c.groupId)
    $("campaignScheduledDate").value = c.scheduledDate || ""
    $("campaignStatus").value = STATUS_LIST.includes(c.status) ? c.status : "下書き"
    $("campaignRecipientCount").value = String(c.recipientCount ?? 0)
    $("campaignOwner").value = c.owner || ""
    $("campaignBody").value = c.body || ""
    $("campaignMemo").value = c.memo || ""
    $("campaignFormTitle").textContent = `配信企画を編集（${c.id}）`
    $("btnSaveCampaign").textContent = "変更内容を更新"
    $("campaignEditBannerText").textContent = `編集中：${c.id}「${c.subject}」`
    $("campaignEditBanner").classList.remove("hidden")
    updateMergePreview()
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleSaveCampaign(e) {
    e.preventDefault()
    const subject = $("campaignSubject").value.trim()
    const body = $("campaignBody").value.trim()
    if (!subject) {
      showToast("配信件名を入力してください")
      $("campaignSubject").focus()
      return
    }
    if (!body) {
      showToast("本文を入力してください")
      $("campaignBody").focus()
      return
    }

    const editId = $("campaignId").value.trim()
    const groupId = $("campaignGroupId").value
    const scheduledDate = $("campaignScheduledDate").value
    const status = STATUS_LIST.includes($("campaignStatus").value)
      ? $("campaignStatus").value
      : "下書き"
    const rawCount = $("campaignRecipientCount").value
    let recipientCount = Math.max(0, Math.floor(Number(rawCount) || 0))
    if (rawCount === "" && groupId) {
      const grp = state.groups.find((g) => g.id === groupId)
      if (grp) recipientCount = grp.expectedCount
    }
    const owner = $("campaignOwner").value.trim()
    const memo = $("campaignMemo").value.trim()

    if (editId) {
      const idx = state.campaigns.findIndex((c) => c.id === editId)
      if (idx >= 0) {
        state.campaigns[idx] = {
          ...state.campaigns[idx],
          subject,
          groupId,
          scheduledDate,
          status,
          recipientCount,
          owner,
          body,
          memo,
        }
        await saveState()
        resetCampaignForm()
        renderAll()
        switchTab("list")
        showToast(`配信企画「${subject}」を更新しました`)
        return
      }
    }

    const newCampaign = {
      id: nextCampaignId(),
      subject,
      groupId,
      scheduledDate,
      status,
      recipientCount,
      owner,
      body,
      memo,
    }
    state.campaigns.unshift(newCampaign)
    await saveState()
    resetCampaignForm()
    renderAll()
    switchTab("list")
    showToast(`配信企画「${subject}」を登録しました`)
  }

  async function handleDeleteCampaign(id) {
    const target = state.campaigns.find((c) => c.id === id)
    if (!target) return
    if (
      !window.confirm(`配信企画「${target.subject}」を削除しますか？この操作は元に戻せません。`)
    ) {
      return
    }
    state.campaigns = state.campaigns.filter((c) => c.id !== id)
    if ($("campaignId").value === id) {
      resetCampaignForm()
    }
    await saveState()
    renderAll()
    showToast("配信企画を削除しました")
  }

  // Master: Delivery Groups
  function renderGroupMaster() {
    const listEl = $("groupMasterList")
    if (state.groups.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state empty-state-sm"><p>配信先グループが登録されていません。下のフォームから追加できます。</p></div>'
      return
    }
    listEl.innerHTML = state.groups
      .map(
        (g) => `
          <div class="master-item">
            <div class="master-info">
              <div class="master-title-row">
                <span class="master-name">${escapeHtml(g.name)}</span>
                <span class="badge badge-group">想定 ${formatNumber(g.expectedCount)} 件</span>
              </div>
              <div class="master-desc">${escapeHtml(g.note || "属性メモなし")}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-action="edit-group" data-id="${escapeHtml(g.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-group" data-id="${escapeHtml(g.id)}">
                削除
              </button>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function resetGroupForm() {
    $("groupEditId").value = ""
    $("groupName").value = ""
    $("groupExpectedCount").value = ""
    $("groupNote").value = ""
    $("btnSaveGroup").textContent = "グループを追加"
    $("groupEditBanner").classList.add("hidden")
  }

  function startEditGroup(id) {
    const g = state.groups.find((item) => item.id === id)
    if (!g) return
    $("groupEditId").value = g.id
    $("groupName").value = g.name
    $("groupExpectedCount").value = String(g.expectedCount ?? 0)
    $("groupNote").value = g.note || ""
    $("btnSaveGroup").textContent = "グループを更新"
    $("groupEditBannerText").textContent = `編集中：${g.name}`
    $("groupEditBanner").classList.remove("hidden")
    $("groupName").focus()
  }

  async function handleSaveGroup(e) {
    e.preventDefault()
    const name = $("groupName").value.trim()
    if (!name) {
      showToast("グループ名を入力してください")
      $("groupName").focus()
      return
    }
    const expectedCount = Math.max(0, Math.floor(Number($("groupExpectedCount").value) || 0))
    const note = $("groupNote").value.trim()
    const editId = $("groupEditId").value.trim()

    if (editId) {
      const idx = state.groups.findIndex((g) => g.id === editId)
      if (idx >= 0) {
        state.groups[idx] = { ...state.groups[idx], name, expectedCount, note }
        await saveState()
        resetGroupForm()
        renderAll()
        showToast(`配信先グループ「${name}」を更新しました`)
        return
      }
    }

    state.groups.push({
      id: `grp-${Date.now()}`,
      name,
      expectedCount,
      note,
    })
    await saveState()
    resetGroupForm()
    renderAll()
    showToast(`配信先グループ「${name}」を追加しました`)
  }

  async function handleDeleteGroup(id) {
    const target = state.groups.find((g) => g.id === id)
    if (!target) return
    if (!window.confirm(`配信先グループ「${target.name}」を削除しますか？`)) {
      return
    }
    state.groups = state.groups.filter((g) => g.id !== id)
    if ($("groupEditId").value === id) {
      resetGroupForm()
    }
    if (filters.groupId === id) {
      filters.groupId = ""
    }
    await saveState()
    renderAll()
    showToast("配信先グループを削除しました")
  }

  // Master: Signatures
  function renderSignatureMaster() {
    const listEl = $("signatureMasterList")
    if (state.signatures.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state empty-state-sm"><p>法人メール署名が登録されていません。下のフォームから追加できます。</p></div>'
      return
    }
    listEl.innerHTML = state.signatures
      .map(
        (s) => `
          <div class="master-item">
            <div class="master-info">
              <div class="master-title-row">
                <span class="master-name">${escapeHtml(s.name)}</span>
              </div>
              <div class="master-desc">${escapeHtml(s.body)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="copy-signature" data-id="${escapeHtml(s.id)}">
                コピー
              </button>
              <button type="button" class="btn btn-sm" data-action="edit-signature" data-id="${escapeHtml(s.id)}">
                編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-signature" data-id="${escapeHtml(s.id)}">
                削除
              </button>
            </div>
          </div>
        `,
      )
      .join("")
  }

  function resetSignatureForm() {
    $("signatureEditId").value = ""
    $("signatureName").value = ""
    $("signatureBody").value = ""
    $("btnSaveSignature").textContent = "署名を追加"
    $("signatureEditBanner").classList.add("hidden")
  }

  function startEditSignature(id) {
    const s = state.signatures.find((item) => item.id === id)
    if (!s) return
    $("signatureEditId").value = s.id
    $("signatureName").value = s.name
    $("signatureBody").value = s.body
    $("btnSaveSignature").textContent = "署名を更新"
    $("signatureEditBannerText").textContent = `編集中：${s.name}`
    $("signatureEditBanner").classList.remove("hidden")
    $("signatureName").focus()
  }

  async function handleSaveSignature(e) {
    e.preventDefault()
    const name = $("signatureName").value.trim()
    const body = $("signatureBody").value.trim()
    if (!name) {
      showToast("署名名を入力してください")
      $("signatureName").focus()
      return
    }
    if (!body) {
      showToast("署名本文を入力してください")
      $("signatureBody").focus()
      return
    }
    const editId = $("signatureEditId").value.trim()

    if (editId) {
      const idx = state.signatures.findIndex((s) => s.id === editId)
      if (idx >= 0) {
        state.signatures[idx] = { ...state.signatures[idx], name, body }
        await saveState()
        resetSignatureForm()
        renderAll()
        showToast(`署名「${name}」を更新しました`)
        return
      }
    }

    state.signatures.push({
      id: `sig-${Date.now()}`,
      name,
      body,
    })
    await saveState()
    resetSignatureForm()
    renderAll()
    showToast(`署名「${name}」を追加しました`)
  }

  async function handleDeleteSignature(id) {
    const target = state.signatures.find((s) => s.id === id)
    if (!target) return
    if (!window.confirm(`署名「${target.name}」を削除しますか？`)) {
      return
    }
    state.signatures = state.signatures.filter((s) => s.id !== id)
    if ($("signatureEditId").value === id) {
      resetSignatureForm()
    }
    await saveState()
    renderAll()
    showToast("署名を削除しました")
  }

  // Data Export / Import / Reset
  function formatDateStamp() {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}${m}${day}`
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function csvCell(value) {
    const str = String(value ?? "").replace(/\r\n/g, "\n")
    return `"${str.replace(/"/g, '""')}"`
  }

  function handleExportCsv() {
    const headers = [
      "企画ID",
      "配信件名",
      "対象配信グループ",
      "配信予定日",
      "ステータス",
      "配信対象件数",
      "担当者",
      "本文",
      "社内メモ",
    ]
    const rows = [headers.map(csvCell).join(",")]
    state.campaigns.forEach((c) => {
      rows.push(
        [
          c.id,
          c.subject,
          getGroupName(c.groupId),
          c.scheduledDate,
          c.status,
          c.recipientCount,
          c.owner,
          c.body,
          c.memo,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    const bom = "\uFEFF"
    const blob = new Blob([bom + rows.join("\r\n")], { type: "text/csv;charset=utf-8;" })
    downloadBlob(blob, `haihaimail-campaigns-${formatDateStamp()}.csv`)
    showToast("UTF-8 BOM付きCSVをダウンロードしました")
  }

  function handleExportJson() {
    const payload = {
      ...state,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    })
    downloadBlob(blob, `haihaimail-backup-${formatDateStamp()}.json`)
    showToast("JSONバックアップをダウンロードしました")
  }

  async function handleImportJson(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = ""
    if (!file) return
    if (!window.confirm("現在のデータをJSONファイルの内容で上書き復元しますか？")) {
      return
    }
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (
        !parsed ||
        typeof parsed !== "object" ||
        (!Array.isArray(parsed.campaigns) &&
          !Array.isArray(parsed.groups) &&
          !Array.isArray(parsed.signatures))
      ) {
        showToast("JSON形式が正しくありません")
        return
      }
      state = normalizeState(parsed)
      resetFiltersState()
      resetCampaignForm()
      resetGroupForm()
      resetSignatureForm()
      await saveState()
      renderAll()
      showToast("JSONバックアップからデータを復元しました")
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    }
  }

  async function handleReseedSample() {
    if (
      !window.confirm(
        "現在のデータをサンプルデータ（配信企画6件・グループ4件・署名3件）で上書きしますか？",
      )
    ) {
      return
    }
    state = createSeedState()
    resetFiltersState()
    resetCampaignForm()
    resetGroupForm()
    resetSignatureForm()
    await saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  async function handleResetAll() {
    if (
      !window.confirm(
        "すべての配信企画・配信先グループ・署名を0件に初期化しますか？この操作は元に戻せません。",
      )
    ) {
      return
    }
    state = {
      version: 1,
      groups: [],
      signatures: [],
      campaigns: [],
    }
    resetFiltersState()
    resetCampaignForm()
    resetGroupForm()
    resetSignatureForm()
    await saveState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  function resetFiltersState() {
    filters = { keyword: "", groupId: "", status: "" }
  }

  function resetFilters() {
    resetFiltersState()
    renderFilterControls()
    renderCampaignList()
  }

  function renderAll() {
    const currentSelectedGroupId = $("campaignGroupId").value
    renderKpis()
    renderFilterControls()
    renderCampaignList()
    renderGroupMaster()
    renderSignatureMaster()
    populateCampaignFormSelects(currentSelectedGroupId)
    updateMergePreview()
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    $("btnHeaderNew").addEventListener("click", () => {
      resetCampaignForm()
      switchTab("form")
    })

    // Storage bar & Data tab folder controls
    $("btnQuickConnectFolder").addEventListener("click", handleSelectFolder)
    $("btnQuickReconnectFolder").addEventListener("click", handleReconnectFolder)
    $("btnSelectFolder").addEventListener("click", handleSelectFolder)
    $("btnReconnectFolder").addEventListener("click", handleReconnectFolder)
    $("btnDisconnectFolder").addEventListener("click", handleDisconnectFolder)

    // Filters
    $("filterKeyword").addEventListener("input", (e) => {
      filters.keyword = e.target.value
      renderCampaignList()
    })
    $("filterGroup").addEventListener("change", (e) => {
      filters.groupId = e.target.value
      renderCampaignList()
    })
    $("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderFilterControls()
      renderCampaignList()
    })
    $("btnResetFilters").addEventListener("click", resetFilters)

    $("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status-chip]")
      if (!btn) return
      filters.status = btn.dataset.statusChip
      renderFilterControls()
      renderCampaignList()
    })

    // Campaign list actions (delegated)
    $("campaignList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      if (action === "copy-campaign") {
        const c = state.campaigns.find((item) => item.id === id)
        if (!c) return
        const text = `件名：${c.subject}\n\n${c.body}`
        copyText(text, "件名＋本文をクリップボードにコピーしました")
      } else if (action === "edit-campaign") {
        startEditCampaign(id)
      } else if (action === "delete-campaign") {
        handleDeleteCampaign(id)
      }
    })

    $("campaignList").addEventListener("change", async (e) => {
      const select = e.target.closest('[data-action="quick-status"]')
      if (!select) return
      const id = select.dataset.id
      const newStatus = select.value
      const target = state.campaigns.find((c) => c.id === id)
      if (!target || !STATUS_LIST.includes(newStatus)) return
      target.status = newStatus
      await saveState()
      renderKpis()
      renderFilterControls()
      renderCampaignList()
      showToast(`ステータスを「${newStatus}」に変更しました`)
    })

    // Campaign form
    $("campaignForm").addEventListener("submit", handleSaveCampaign)
    $("btnResetCampaignForm").addEventListener("click", () => {
      resetCampaignForm()
      showToast("入力内容をクリアしました")
    })
    $("btnCancelCampaignEdit").addEventListener("click", () => {
      resetCampaignForm()
      showToast("編集をキャンセルしました")
    })
    $("campaignSubject").addEventListener("input", updateMergePreview)
    $("campaignBody").addEventListener("input", updateMergePreview)
    $("campaignGroupId").addEventListener("change", (e) => {
      const grp = state.groups.find((g) => g.id === e.target.value)
      if (grp && !$("campaignId").value) {
        $("campaignRecipientCount").value = String(grp.expectedCount)
      }
    })

    document.querySelectorAll("[data-insert-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tag = btn.dataset.insertTag
        const ta = $("campaignBody")
        const start = ta.selectionStart ?? ta.value.length
        const end = ta.selectionEnd ?? ta.value.length
        ta.value = ta.value.slice(0, start) + tag + ta.value.slice(end)
        ta.focus()
        ta.selectionStart = ta.selectionEnd = start + tag.length
        updateMergePreview()
      })
    })

    $("btnInsertSignature").addEventListener("click", () => {
      const sigId = $("signatureInsertSelect").value
      const sig = state.signatures.find((s) => s.id === sigId)
      if (!sig) return
      const ta = $("campaignBody")
      const current = ta.value.trimEnd()
      ta.value = current ? `${current}\n\n${sig.body}` : sig.body
      updateMergePreview()
      showToast(`署名「${sig.name}」を本文末尾に挿入しました`)
    })

    // Group master
    $("groupForm").addEventListener("submit", handleSaveGroup)
    $("btnCancelGroupEdit").addEventListener("click", resetGroupForm)
    $("groupMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      if (btn.dataset.action === "edit-group") {
        startEditGroup(btn.dataset.id)
      } else if (btn.dataset.action === "delete-group") {
        handleDeleteGroup(btn.dataset.id)
      }
    })

    // Signature master
    $("signatureForm").addEventListener("submit", handleSaveSignature)
    $("btnCancelSignatureEdit").addEventListener("click", resetSignatureForm)
    $("signatureMasterList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      if (btn.dataset.action === "copy-signature") {
        const sig = state.signatures.find((s) => s.id === btn.dataset.id)
        if (sig) copyText(sig.body, `署名「${sig.name}」をコピーしました`)
      } else if (btn.dataset.action === "edit-signature") {
        startEditSignature(btn.dataset.id)
      } else if (btn.dataset.action === "delete-signature") {
        handleDeleteSignature(btn.dataset.id)
      }
    })

    // Data tab
    $("btnExportCsv").addEventListener("click", handleExportCsv)
    $("btnExportJson").addEventListener("click", handleExportJson)
    $("inputImportJson").addEventListener("change", handleImportJson)
    $("btnReseedSample").addEventListener("click", handleReseedSample)
    $("btnResetAll").addEventListener("click", handleResetAll)
  }

  function init() {
    loadFromLocalStorage()
    bindEvents()
    renderAll()
    initFolderStorage()
  }

  init()
})()
