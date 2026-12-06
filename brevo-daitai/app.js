;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_brevo_daitai_v1"
  const FS_DB_NAME = "brevo-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "brevo-daitai-data.json"

  const CAMPAIGN_STATUS = {
    draft: { label: "下書き", badge: "badge-muted" },
    scheduled: { label: "配信予定", badge: "badge-warning" },
    sent: { label: "配信済", badge: "badge-success" },
  }

  const DEAL_STAGE = {
    lead: { label: "リード獲得", badge: "badge-muted" },
    nurturing: { label: "メルマガ育成中", badge: "badge-info" },
    proposal: { label: "商談・提案中", badge: "badge-warning" },
    won: { label: "成約・既存客", badge: "badge-success" },
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function createSampleCampaigns() {
    const today = todayIso()
    return [
      {
        id: "cp-1",
        date: today,
        subject: "【12月限定】小規模チーム向け・業務サブスク棚卸しチェック表プレゼント",
        segment: "見込み客（資料請求済）",
        status: "sent",
        sentCount: 1420,
        openCount: 511,
        clickCount: 128,
        memo: "件名に【12月限定】を入れたところ開封率36%超。資料DLリンクのクリックが好調。",
      },
      {
        id: "cp-2",
        date: today,
        subject: "導入事例：月4万円の海外SaaSを自作ツールへ切り替えた3ステップ",
        segment: "見込み客（全リスト）",
        status: "sent",
        sentCount: 2850,
        openCount: 883,
        clickCount: 199,
        memo: "昼12:10配信。事例記事へのクリック率7%。商談予約が3件発生。",
      },
      {
        id: "cp-3",
        date: today,
        subject: "既存ユーザー様へ｜年明けバージョンアップと個別相談枠のご案内",
        segment: "既存取引先",
        status: "scheduled",
        sentCount: 420,
        openCount: 0,
        clickCount: 0,
        memo: "来週火曜10:00配信予定。担当者が文面チェック済。",
      },
      {
        id: "cp-4",
        date: today,
        subject: "展示会でお名刺交換いただいた皆様へ｜当日の配布スライド共有",
        segment: "展示会名刺リスト",
        status: "draft",
        sentCount: 310,
        openCount: 0,
        clickCount: 0,
        memo: "PDFリンクを差し替えたら予約設定する予定。",
      },
    ]
  }

  function createSampleContacts() {
    const today = todayIso()
    return [
      {
        id: "ct-1",
        company: "東海精密加工(株)",
        name: "森田 健一",
        email: "morita@example.co.jp",
        segment: "見込み客（資料請求済）",
        stage: "proposal",
        dealYen: 360000,
        lastContact: today,
        memo: "事例メールをクリック後に個別相談申込。来週見積提示予定。",
      },
      {
        id: "ct-2",
        company: "さくら不動産管理(有)",
        name: "斉藤 美穂",
        email: "saito@example.jp",
        segment: "既存取引先",
        stage: "won",
        dealYen: 480000,
        lastContact: today,
        memo: "年次保守契約中。別部門への展開も検討中。",
      },
      {
        id: "ct-3",
        company: "中部ロジスティクス(株)",
        name: "岡田 誠",
        email: "okada@example.co.jp",
        segment: "見込み客（全リスト）",
        stage: "nurturing",
        dealYen: 297000,
        lastContact: today,
        memo: "直近2通連続で開封あり。次回ウェビナー案内を送付予定。",
      },
      {
        id: "ct-4",
        company: "名古屋デザイン工房",
        name: "林 拓也",
        email: "hayashi@example.jp",
        segment: "展示会名刺リスト",
        stage: "lead",
        dealYen: 180000,
        lastContact: today,
        memo: "秋の展示会で名刺交換。まずはウェルカムシナリオへ投入予定。",
      },
    ]
  }

  function createSampleWorkflows() {
    return [
      {
        id: "wf-1",
        name: "資料請求直後の7日間フォロー自動化",
        trigger: "Webフォームから資料DL完了",
        waitDays: "即時 → 2日後 → 5日後 → 7日後",
        active: true,
        targetSegment: "見込み客（資料請求済）",
        summary:
          "1通目でPDF送付、2通目で導入事例、3通目でよくある質問、4通目で30分個別相談へ誘導。",
      },
      {
        id: "wf-2",
        name: "展示会名刺の熱量維持フォロー",
        trigger: "展示会リストへCSV登録",
        waitDays: "翌日 → 4日後 → 10日後",
        active: true,
        targetSegment: "展示会名刺リスト",
        summary: "お礼メール＋当日スライド共有から入り、オンラインデモ体験版URLへ案内。",
      },
      {
        id: "wf-3",
        name: "90日間未開封の休眠リスト棚卸し",
        trigger: "直近90日間の開封・クリックなし",
        waitDays: "90日目 → 97日目（解除確認）",
        active: false,
        targetSegment: "見込み客（全リスト）",
        summary:
          "配信継続希望の確認メールを送り、反応がない宛先は送信対象から外して到達率と通数枠を守る。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "campaigns",
      monthlyQuota: 5000,
      campaigns: createSampleCampaigns(),
      contacts: createSampleContacts(),
      workflows: createSampleWorkflows(),
      filters: {
        cpQuery: "",
        cpStatus: "all",
        ctQuery: "",
        ctStage: "all",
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
        filters: { ...base.filters, ...(parsed.filters || {}) },
        campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : base.campaigns,
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : base.contacts,
        workflows: Array.isArray(parsed.workflows) ? parsed.workflows : base.workflows,
      }
    } catch {
      return createDefaultState()
    }
  }

  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"))
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(FS_STORE_NAME)) {
          req.result.createObjectStore(FS_STORE_NAME)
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

  async function writeToFolder(payloadStr) {
    if (!dirHandle || !folderConnected) return false
    try {
      const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(payloadStr)
      await writable.close()
      return true
    } catch {
      folderConnected = false
      folderNeedsReconnect = true
      renderStorageBar()
      return false
    }
  }

  function persistState() {
    const serialized = JSON.stringify(state, null, 2)
    try {
      localStorage.setItem(STORAGE_KEY, serialized)
    } catch {
      showToast("ブラウザ保存容量が上限に近づいています。JSON出力を推奨します。")
    }
    lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    if (folderConnected && dirHandle) writeToFolder(serialized)
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) return
    try {
      const stored = await loadHandleFromDb()
      if (!stored) return
      dirHandle = stored
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      folderConnected = perm === "granted"
      folderNeedsReconnect = !folderConnected
      renderStorageBar()
    } catch {
      // ignore
    }
  }

  async function connectFolder() {
    if (!fsSupported) return showToast("ChromeまたはEdgeでフォルダ自動保存をご利用ください。")
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(handle)
      await writeToFolder(JSON.stringify(state, null, 2))
      renderStorageBar()
      renderDataTab()
      showToast(`PCフォルダ「${handle.name}」への自動保存を接続しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ接続に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeToFolder(JSON.stringify(state, null, 2))
        renderStorageBar()
        renderDataTab()
        showToast("PCフォルダ自動保存を再開しました")
      }
    } catch {
      showToast("再接続できませんでした")
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    try {
      await deleteHandleFromDb()
    } catch {
      // ignore
    }
    renderStorageBar()
    renderDataTab()
    showToast("PCフォルダ連携を解除しました")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")
    let dotClass = ""
    let statusText = "ブラウザ内（localStorage）に自動保存中"
    let actionHtml = ""
    if (folderConnected && dirHandle) {
      bar.classList.add("is-connected")
      dotClass = "connected"
      statusText = `PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」へ自動保存中`
      actionHtml = `<button type="button" class="btn btn-sm" id="btn-bar-disconnect">連携解除</button>`
    } else if (folderNeedsReconnect && dirHandle) {
      bar.classList.add("is-reconnect")
      dotClass = "reconnect"
      statusText = `PCフォルダ「${esc(dirHandle.name)}」の再許可が必要です`
      actionHtml = `<button type="button" class="btn btn-sm btn-warning" id="btn-bar-reconnect">再接続</button>`
    } else if (fsSupported) {
      actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="btn-bar-connect">📁 PCフォルダへ自動保存を接続</button>`
    }
    const savedNote = lastSavedAt ? `（最終保存 ${esc(lastSavedAt)}）` : ""
    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status"><span class="storage-dot ${dotClass}"></span><span>${statusText}${savedNote}</span></div>
        <div class="btn-row">${actionHtml}</div>
      </div>
    `
    bar.querySelector("#btn-bar-connect")?.addEventListener("click", connectFolder)
    bar.querySelector("#btn-bar-reconnect")?.addEventListener("click", reconnectFolder)
    bar.querySelector("#btn-bar-disconnect")?.addEventListener("click", disconnectFolder)
  }

  function renderCampaignsTab() {
    const root = document.getElementById("tab-campaigns")
    if (!root) return

    const totalPlannedSent = state.campaigns.reduce((s, c) => s + (Number(c.sentCount) || 0), 0)
    const sentOnly = state.campaigns.filter((c) => c.status === "sent" && Number(c.sentCount) > 0)
    const sumSent = sentOnly.reduce((s, c) => s + Number(c.sentCount), 0)
    const sumOpen = sentOnly.reduce((s, c) => s + Number(c.openCount), 0)
    const sumClick = sentOnly.reduce((s, c) => s + Number(c.clickCount), 0)
    const openRate = sumSent > 0 ? ((sumOpen / sumSent) * 100).toFixed(1) : "0.0"
    const clickRate = sumSent > 0 ? ((sumClick / sumSent) * 100).toFixed(1) : "0.0"
    const quota = Number(state.monthlyQuota) || 5000
    const quotaPct = Math.min(100, Math.round((totalPlannedSent / quota) * 100))

    const q = state.filters.cpQuery.trim().toLowerCase()
    const st = state.filters.cpStatus
    const filtered = state.campaigns.filter((c) => {
      if (st !== "all" && c.status !== st) return false
      if (q && !`${c.subject} ${c.segment} ${c.memo}`.toLowerCase().includes(q)) return false
      return true
    })

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">月間配信予定・実績通数</div>
          <div class="kpi-value primary">${totalPlannedSent.toLocaleString()}通</div>
          <div class="kpi-sub">枠 ${quota.toLocaleString()}通に対し ${quotaPct}%</div>
          <div class="bar-track"><div class="bar-fill" style="width:${quotaPct}%"></div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均開封率（配信済）</div>
          <div class="kpi-value success">${openRate}%</div>
          <div class="kpi-sub">${sumOpen.toLocaleString()} / ${sumSent.toLocaleString()}通</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均クリック率（配信済）</div>
          <div class="kpi-value">${clickRate}%</div>
          <div class="kpi-sub">クリック計 ${sumClick.toLocaleString()}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">CRM管理顧客・有効シナリオ</div>
          <div class="kpi-value warning">${state.contacts.length}社 / ${state.workflows.filter((w) => w.active).length}本</div>
          <div class="kpi-sub">商談・自動フォロー連携</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ 配信キャンペーンの追加</h2>
              <p class="card-subtitle">月間通数枠をオーバーしないよう、配信予定数と反応実績を一元記録します。</p>
            </div>
          </div>
          <form id="cp-form">
            <div class="form-group">
              <label class="form-label" for="cp-subject">メール件名</label>
              <input id="cp-subject" class="form-input" required placeholder="例：【ご案内】来月の無料オンライン勉強会" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="cp-segment">対象セグメント</label>
                <input id="cp-segment" class="form-input" required value="見込み客（全リスト）" />
              </div>
              <div class="form-group">
                <label class="form-label" for="cp-status">ステータス</label>
                <select id="cp-status" class="form-select">
                  <option value="draft">下書き</option>
                  <option value="scheduled">配信予定</option>
                  <option value="sent">配信済</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="cp-date">配信日</label>
                <input type="date" id="cp-date" class="form-input" value="${todayIso()}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="cp-sent">送信（予定）通数</label>
                <input type="number" id="cp-sent" class="form-input" min="0" value="500" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="cp-open">開封数（配信済のみ）</label>
                <input type="number" id="cp-open" class="form-input" min="0" value="0" />
              </div>
              <div class="form-group">
                <label class="form-label" for="cp-click">クリック数</label>
                <input type="number" id="cp-click" class="form-input" min="0" value="0" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="cp-memo">振り返り・A/Bテストメモ</label>
              <textarea id="cp-memo" class="form-textarea" placeholder="件名の狙いやクリック先の反応メモ"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">キャンペーンを登録</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📨 配信キャンペーン一覧（${filtered.length}件）</h2>
              <p class="card-subtitle">配信通数の消化状況と反応率を一覧で確認・ステータス切替できます。</p>
            </div>
          </div>
          <div class="filter-bar">
            <input id="filter-cp-q" class="form-input" value="${esc(state.filters.cpQuery)}" placeholder="件名・セグメントで検索..." />
            <select id="filter-cp-st" class="form-select">
              <option value="all" ${st === "all" ? "selected" : ""}>全ステータス</option>
              ${Object.entries(CAMPAIGN_STATUS)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${st === k ? "selected" : ""}>${esc(v.label)}</option>`,
                )
                .join("")}
            </select>
          </div>
          ${
            filtered.length === 0
              ? `<div class="empty-state"><p>該当する配信キャンペーンがありません。</p></div>`
              : `<div class="record-list">
                ${filtered
                  .map((c) => {
                    const meta = CAMPAIGN_STATUS[c.status] || CAMPAIGN_STATUS.draft
                    const oRate =
                      Number(c.sentCount) > 0
                        ? ((Number(c.openCount) / Number(c.sentCount)) * 100).toFixed(1)
                        : "0.0"
                    const cRate =
                      Number(c.sentCount) > 0
                        ? ((Number(c.clickCount) / Number(c.sentCount)) * 100).toFixed(1)
                        : "0.0"
                    return `
                      <div class="record-item">
                        <div class="record-top">
                          <div class="record-title-wrap">
                            <span class="badge ${meta.badge}">${esc(meta.label)}</span>
                            <span class="badge badge-info">${esc(c.segment)}</span>
                            <span class="record-meta">${esc(c.date)}</span>
                          </div>
                          <span class="record-meta">通数：<strong>${Number(c.sentCount).toLocaleString()}通</strong></span>
                        </div>
                        <h3 class="record-name">${esc(c.subject)}</h3>
                        <div class="record-meta">
                          <span>開封：<strong>${Number(c.openCount).toLocaleString()}件（${oRate}%）</strong></span>
                          <span>クリック：<strong>${Number(c.clickCount).toLocaleString()}件（${cRate}%）</strong></span>
                        </div>
                        ${c.memo ? `<p class="record-notes">${esc(c.memo)}</p>` : ""}
                        <div class="record-actions">
                          ${
                            c.status !== "sent"
                              ? `<button type="button" class="btn btn-sm btn-success" data-cp-mark="${esc(c.id)}">配信済にする</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-sm btn-danger" data-cp-del="${esc(c.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
          }
        </div>
      </div>
    `

    root.querySelector("#cp-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.campaigns.unshift({
        id: "cp-" + Date.now(),
        subject: root.querySelector("#cp-subject").value.trim(),
        segment: root.querySelector("#cp-segment").value.trim(),
        status: root.querySelector("#cp-status").value,
        date: root.querySelector("#cp-date").value || todayIso(),
        sentCount: Number(root.querySelector("#cp-sent").value) || 0,
        openCount: Number(root.querySelector("#cp-open").value) || 0,
        clickCount: Number(root.querySelector("#cp-click").value) || 0,
        memo: root.querySelector("#cp-memo").value.trim(),
      })
      persistState()
      renderCampaignsTab()
      showToast("配信キャンペーンを登録しました")
    })

    root.querySelector("#filter-cp-q")?.addEventListener("input", (e) => {
      state.filters.cpQuery = e.target.value
      renderCampaignsTab()
    })
    root.querySelector("#filter-cp-st")?.addEventListener("change", (e) => {
      state.filters.cpStatus = e.target.value
      renderCampaignsTab()
    })
    root.querySelectorAll("[data-cp-mark]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.campaigns.find((c) => c.id === btn.getAttribute("data-cp-mark"))
        if (item) {
          item.status = "sent"
          persistState()
          renderCampaignsTab()
          showToast("配信済へ更新しました")
        }
      })
    })
    root.querySelectorAll("[data-cp-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.campaigns = state.campaigns.filter((c) => c.id !== btn.getAttribute("data-cp-del"))
        persistState()
        renderCampaignsTab()
        showToast("キャンペーンを削除しました")
      })
    })
  }

  function renderContactsTab() {
    const root = document.getElementById("tab-contacts")
    if (!root) return

    const q = state.filters.ctQuery.trim().toLowerCase()
    const st = state.filters.ctStage
    const filtered = state.contacts.filter((c) => {
      if (st !== "all" && c.stage !== st) return false
      if (
        q &&
        !`${c.company} ${c.name} ${c.email} ${c.segment} ${c.memo}`.toLowerCase().includes(q)
      )
        return false
      return true
    })

    const pipelineTotal = state.contacts
      .filter((c) => c.stage !== "won")
      .reduce((s, c) => s + (Number(c.dealYen) || 0), 0)

    root.innerHTML = `
      <div class="alert-box info">
        進行中商談パイプライン合計：<strong>${pipelineTotal.toLocaleString()}円</strong>（登録顧客 ${state.contacts.length}件）
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ 顧客コンタクト＆商談の登録</h2>
              <p class="card-subtitle">メール配信先の顧客情報と商談ステージを1つの台帳で管理します。</p>
            </div>
          </div>
          <form id="ct-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ct-company">会社名・屋号</label>
                <input id="ct-company" class="form-input" required placeholder="例：愛知工業(株)" />
              </div>
              <div class="form-group">
                <label class="form-label" for="ct-name">担当者名</label>
                <input id="ct-name" class="form-input" required placeholder="例：山田 太郎" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ct-email">メールアドレス</label>
                <input type="email" id="ct-email" class="form-input" required placeholder="yamada@example.co.jp" />
              </div>
              <div class="form-group">
                <label class="form-label" for="ct-segment">配信セグメント</label>
                <input id="ct-segment" class="form-input" value="見込み客（資料請求済）" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ct-stage">商談ステージ</label>
                <select id="ct-stage" class="form-select">
                  ${Object.entries(DEAL_STAGE)
                    .map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`)
                    .join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="ct-deal">想定商談金額（円）</label>
                <input type="number" id="ct-deal" class="form-input" min="0" value="300000" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="ct-memo">反応履歴・フォローメモ</label>
              <textarea id="ct-memo" class="form-textarea" placeholder="開封傾向や次回の連絡予定を記入"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">顧客を登録</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">👥 顧客CRM・商談一覧（${filtered.length}件）</h2>
              <p class="card-subtitle">ステージ変更や検索で、今すぐ営業フォローすべき見込み客を抽出できます。</p>
            </div>
          </div>
          <div class="filter-bar">
            <input id="filter-ct-q" class="form-input" value="${esc(state.filters.ctQuery)}" placeholder="会社名・担当者・メールで検索..." />
            <select id="filter-ct-st" class="form-select">
              <option value="all" ${st === "all" ? "selected" : ""}>全ステージ</option>
              ${Object.entries(DEAL_STAGE)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${st === k ? "selected" : ""}>${esc(v.label)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="record-list">
            ${filtered
              .map((c) => {
                const meta = DEAL_STAGE[c.stage] || DEAL_STAGE.lead
                return `
                  <div class="record-item">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge ${meta.badge}">${esc(meta.label)}</span>
                        <span class="badge badge-info">${esc(c.segment)}</span>
                      </div>
                      <span class="record-meta">見込額：<strong>${Number(c.dealYen || 0).toLocaleString()}円</strong></span>
                    </div>
                    <h3 class="record-name">${esc(c.company)} / ${esc(c.name)}</h3>
                    <div class="record-meta">
                      <span>メール：<strong>${esc(c.email)}</strong></span>
                      <span>最終接触：${esc(c.lastContact)}</span>
                    </div>
                    ${c.memo ? `<p class="record-notes">${esc(c.memo)}</p>` : ""}
                    <div class="record-actions">
                      <button type="button" class="btn btn-sm btn-success" data-ct-next="${esc(c.id)}">ステージを進める</button>
                      <button type="button" class="btn btn-sm btn-danger" data-ct-del="${esc(c.id)}">削除</button>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#ct-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.contacts.unshift({
        id: "ct-" + Date.now(),
        company: root.querySelector("#ct-company").value.trim(),
        name: root.querySelector("#ct-name").value.trim(),
        email: root.querySelector("#ct-email").value.trim(),
        segment: root.querySelector("#ct-segment").value.trim() || "見込み客",
        stage: root.querySelector("#ct-stage").value,
        dealYen: Number(root.querySelector("#ct-deal").value) || 0,
        lastContact: todayIso(),
        memo: root.querySelector("#ct-memo").value.trim(),
      })
      persistState()
      renderContactsTab()
      showToast("顧客CRMへ登録しました")
    })

    root.querySelector("#filter-ct-q")?.addEventListener("input", (e) => {
      state.filters.ctQuery = e.target.value
      renderContactsTab()
    })
    root.querySelector("#filter-ct-st")?.addEventListener("change", (e) => {
      state.filters.ctStage = e.target.value
      renderContactsTab()
    })
    const stageOrder = ["lead", "nurturing", "proposal", "won"]
    root.querySelectorAll("[data-ct-next]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = state.contacts.find((x) => x.id === btn.getAttribute("data-ct-next"))
        if (!c) return
        const idx = stageOrder.indexOf(c.stage)
        c.stage = stageOrder[(idx + 1) % stageOrder.length]
        c.lastContact = todayIso()
        persistState()
        renderContactsTab()
        showToast(`ステージを「${DEAL_STAGE[c.stage].label}」へ更新しました`)
      })
    })
    root.querySelectorAll("[data-ct-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.contacts = state.contacts.filter((x) => x.id !== btn.getAttribute("data-ct-del"))
        persistState()
        renderContactsTab()
        showToast("顧客を削除しました")
      })
    })
  }

  function renderWorkflowsTab() {
    const root = document.getElementById("tab-workflows")
    if (!root) return

    root.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ 自動化シナリオの設計</h2>
              <p class="card-subtitle">登録・資料DL・休眠などのトリガーごとに自動フォローの設計図をまとめます。</p>
            </div>
          </div>
          <form id="wf-form">
            <div class="form-group">
              <label class="form-label" for="wf-name">シナリオ名</label>
              <input id="wf-name" class="form-input" required placeholder="例：無料体験申込後のオンボーディング3通" />
            </div>
            <div class="form-group">
              <label class="form-label" for="wf-trigger">開始トリガー</label>
              <input id="wf-trigger" class="form-input" required placeholder="例：体験版登録フォーム送信" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="wf-wait">配信タイミング</label>
                <input id="wf-wait" class="form-input" required placeholder="例：即時 → 3日後 → 7日後" />
              </div>
              <div class="form-group">
                <label class="form-label" for="wf-target">対象セグメント</label>
                <input id="wf-target" class="form-input" value="見込み客（資料請求済）" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="wf-summary">ステップ構成・内容メモ</label>
              <textarea id="wf-summary" class="form-textarea" required placeholder="各ステップで送る内容とゴールを記入"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">シナリオを追加</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔁 自動化シナリオ一覧（${state.workflows.length}本）</h2>
              <p class="card-subtitle">稼働中／停止中の切替やステップ内容の棚卸しに使えます。</p>
            </div>
          </div>
          <div class="record-list">
            ${state.workflows
              .map(
                (w) => `
              <div class="record-item">
                <div class="record-top">
                  <div class="record-title-wrap">
                    <span class="badge ${w.active ? "badge-success" : "badge-muted"}">${w.active ? "稼働設計中" : "停止中"}</span>
                    <span class="badge badge-info">${esc(w.targetSegment)}</span>
                  </div>
                  <span class="record-meta">タイミング：<strong>${esc(w.waitDays)}</strong></span>
                </div>
                <h3 class="record-name">${esc(w.name)}</h3>
                <div class="record-meta">トリガー：<strong>${esc(w.trigger)}</strong></div>
                <p class="record-notes">${esc(w.summary)}</p>
                <div class="record-actions">
                  <button type="button" class="btn btn-sm" data-wf-toggle="${esc(w.id)}">${w.active ? "停止にする" : "稼働にする"}</button>
                  <button type="button" class="btn btn-sm btn-danger" data-wf-del="${esc(w.id)}">削除</button>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#wf-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.workflows.unshift({
        id: "wf-" + Date.now(),
        name: root.querySelector("#wf-name").value.trim(),
        trigger: root.querySelector("#wf-trigger").value.trim(),
        waitDays: root.querySelector("#wf-wait").value.trim(),
        targetSegment: root.querySelector("#wf-target").value.trim() || "全リスト",
        summary: root.querySelector("#wf-summary").value.trim(),
        active: true,
      })
      persistState()
      renderWorkflowsTab()
      showToast("自動化シナリオを追加しました")
    })
    root.querySelectorAll("[data-wf-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const w = state.workflows.find((x) => x.id === btn.getAttribute("data-wf-toggle"))
        if (w) {
          w.active = !w.active
          persistState()
          renderWorkflowsTab()
          showToast("シナリオ状態を切り替えました")
        }
      })
    })
    root.querySelectorAll("[data-wf-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.workflows = state.workflows.filter((x) => x.id !== btn.getAttribute("data-wf-del"))
        persistState()
        renderWorkflowsTab()
        showToast("シナリオを削除しました")
      })
    })
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function csvEscape(v) {
    const s = String(v ?? "")
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  function parseCsvLine(line) {
    const res = []
    let cur = ""
    let q = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (q) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"'
          i++
        } else if (ch === '"') q = false
        else cur += ch
      } else {
        if (ch === '"') q = true
        else if (ch === ",") {
          res.push(cur)
          cur = ""
        } else cur += ch
      }
    }
    res.push(cur)
    return res
  }

  function renderDataTab() {
    const root = document.getElementById("tab-data")
    if (!root) return
    root.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📁 PCフォルダ自動保存（Chrome／Edge）</h2>
              <p class="card-subtitle">ローカルフォルダへ自動書き出ししてデータ消失を防ぎます。</p>
            </div>
          </div>
          <div class="alert-box info">
            現在の保存先：<strong>${
              folderConnected && dirHandle
                ? `PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」`
                : "ブラウザ内（localStorage）"
            }</strong>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-data-connect">PCフォルダを接続</button>
            ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning" id="btn-data-reconnect">再接続</button>` : ""}
            ${folderConnected ? `<button type="button" class="btn" id="btn-data-disconnect">解除</button>` : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📊 Excel対応CSV出力・顧客CSV取込</h2>
              <p class="card-subtitle">UTF-8 BOM付CSVで出力。他ツールから書き出した顧客リストの取り込みも可能です。</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-csv-cp">配信履歴をCSV出力</button>
            <button type="button" class="btn btn-accent" id="btn-csv-ct">顧客CRMをCSV出力</button>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="input-csv-ct">顧客CRM用CSVを取り込む（会社名,担当者,メール,セグメント,ステージ,金額,メモ）</label>
            <input type="file" id="input-csv-ct" accept=".csv,text/csv" class="form-input" />
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">💾 JSONバックアップ出力・復元</h2>
              <p class="card-subtitle">配信履歴・顧客CRM・自動化シナリオを丸ごと保存・復元します。</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-json-out">JSONバックアップを保存</button>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="input-json-in">JSONファイルから復元</label>
            <input type="file" id="input-json-in" accept=".json,application/json" class="form-input" />
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔄 サンプル再投入・データ初期化</h2>
              <p class="card-subtitle">月間通数上限の目安変更や、データの初期化を行います。</p>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="quota-input">月間目標通数枠（Brevo Starter目安：5,000通）</label>
            <div class="btn-row">
              <input type="number" id="quota-input" class="form-input" style="max-width:180px;" min="100" value="${Number(state.monthlyQuota) || 5000}" />
              <button type="button" class="btn btn-primary" id="btn-save-quota">枠を更新</button>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-warning" id="btn-reset-sample">サンプルを再投入</button>
            <button type="button" class="btn btn-danger" id="btn-clear-all">全データを空にする</button>
          </div>
        </div>
      </div>
    `

    root.querySelector("#btn-data-connect")?.addEventListener("click", connectFolder)
    root.querySelector("#btn-data-reconnect")?.addEventListener("click", reconnectFolder)
    root.querySelector("#btn-data-disconnect")?.addEventListener("click", disconnectFolder)

    root.querySelector("#btn-csv-cp")?.addEventListener("click", () => {
      const h = [
        "ID",
        "配信日",
        "件名",
        "セグメント",
        "ステータス",
        "送信数",
        "開封数",
        "クリック数",
        "メモ",
      ]
      const rows = state.campaigns.map((c) =>
        [
          c.id,
          c.date,
          c.subject,
          c.segment,
          c.status,
          c.sentCount,
          c.openCount,
          c.clickCount,
          c.memo,
        ]
          .map(csvEscape)
          .join(","),
      )
      downloadFile(
        `brevo-daitai-campaigns-${todayIso()}.csv`,
        "\uFEFF" + [h.join(","), ...rows].join("\r\n"),
        "text/csv;charset=utf-8",
      )
      showToast("配信履歴CSVを出力しました")
    })

    root.querySelector("#btn-csv-ct")?.addEventListener("click", () => {
      const h = ["会社名", "担当者", "メール", "セグメント", "ステージ", "想定金額", "メモ"]
      const rows = state.contacts.map((c) =>
        [c.company, c.name, c.email, c.segment, c.stage, c.dealYen, c.memo]
          .map(csvEscape)
          .join(","),
      )
      downloadFile(
        `brevo-daitai-contacts-${todayIso()}.csv`,
        "\uFEFF" + [h.join(","), ...rows].join("\r\n"),
        "text/csv;charset=utf-8",
      )
      showToast("顧客CRM CSVを出力しました")
    })

    root.querySelector("#input-csv-ct")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const lines = String(reader.result || "")
          .replace(/^\uFEFF/, "")
          .split(/\r?\n/)
          .filter((l) => l.trim())
        let added = 0
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i])
          if (cols.length < 3 || !cols[0]?.trim()) continue
          state.contacts.unshift({
            id: "ct-csv-" + Date.now() + "-" + i,
            company: cols[0].trim(),
            name: (cols[1] || "").trim(),
            email: (cols[2] || "").trim(),
            segment: (cols[3] || "CSV取込").trim(),
            stage: DEAL_STAGE[cols[4]?.trim()] ? cols[4].trim() : "lead",
            dealYen: Number(cols[5]) || 0,
            lastContact: todayIso(),
            memo: (cols[6] || "").trim(),
          })
          added++
        }
        persistState()
        renderDataTab()
        showToast(`CSVから${added}件の顧客を取り込みました`)
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    root.querySelector("#btn-json-out")?.addEventListener("click", () => {
      downloadFile(
        `brevo-daitai-backup-${todayIso()}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを保存しました")
    })

    root.querySelector("#input-json-in")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"))
          if (!Array.isArray(parsed.campaigns) || !Array.isArray(parsed.contacts))
            throw new Error("invalid")
          state = { ...createDefaultState(), ...parsed }
          persistState()
          renderAll()
          showToast("JSONバックアップから復元しました")
        } catch {
          showToast("JSON形式が正しくありません")
        }
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    root.querySelector("#btn-save-quota")?.addEventListener("click", () => {
      state.monthlyQuota = Math.max(100, Number(root.querySelector("#quota-input").value) || 5000)
      persistState()
      showToast(`月間通数枠を ${state.monthlyQuota.toLocaleString()}通 に更新しました`)
    })

    root.querySelector("#btn-reset-sample")?.addEventListener("click", () => {
      if (!window.confirm("サンプルデータを再投入しますか？")) return
      state = createDefaultState()
      state.activeTab = "data"
      persistState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    root.querySelector("#btn-clear-all")?.addEventListener("click", () => {
      if (!window.confirm("全データを空にしますか？")) return
      state.campaigns = []
      state.contacts = []
      state.workflows = []
      persistState()
      renderAll()
      showToast("全データを初期化しました")
    })
  }

  function switchTab(tabId) {
    state.activeTab = tabId
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabId}`)
    })
    if (tabId === "campaigns") renderCampaignsTab()
    else if (tabId === "contacts") renderContactsTab()
    else if (tabId === "workflows") renderWorkflowsTab()
    else if (tabId === "data") renderDataTab()
  }

  function renderAll() {
    renderStorageBar()
    switchTab(state.activeTab || "campaigns")
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab") || "campaigns"))
  })

  renderAll()
  initFolderHandle()
})()
