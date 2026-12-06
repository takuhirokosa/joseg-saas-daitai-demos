;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_mf_admina_daitai_v1"
  const FS_DB_NAME = "mf-admina-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "mf-admina-daitai-data.json"

  function createSampleSaas() {
    return [
      {
        id: "sa-1",
        name: "Google Workspace Business Standard",
        category: "グループウェア",
        seatsTotal: 45,
        seatsActive: 41,
        unitPrice: 1600,
        renewalDate: "2027-03-31",
        owner: "情シス・高橋",
        approved: true,
        note: "退職者4名分のライセンス棚卸し待ち。",
      },
      {
        id: "sa-2",
        name: "Slack Pro",
        category: "チャット",
        seatsTotal: 42,
        seatsActive: 37,
        unitPrice: 1050,
        renewalDate: "2027-01-31",
        owner: "情シス・高橋",
        approved: true,
        note: "業務委託終了済の5アカウントを無効化予定。",
      },
      {
        id: "sa-3",
        name: "Notion Plus",
        category: "ナレッジ管理",
        seatsTotal: 30,
        seatsActive: 22,
        unitPrice: 1650,
        renewalDate: "2027-02-28",
        owner: "開発部・佐藤",
        approved: true,
        note: "閲覧専用メンバーが有料枠を消費中。ゲストへ切替検討。",
      },
      {
        id: "sa-4",
        name: "Salesforce Sales Cloud",
        category: "SFA / CRM",
        seatsTotal: 15,
        seatsActive: 11,
        unitPrice: 18000,
        renewalDate: "2027-04-30",
        owner: "営業企画・鈴木",
        approved: true,
        note: "未ログイン90日超の4ライセンスを次回更新時に削減候補。",
      },
      {
        id: "sa-5",
        name: "Chatwork ビジネス",
        category: "チャット",
        seatsTotal: 25,
        seatsActive: 24,
        unitPrice: 700,
        renewalDate: "2027-01-15",
        owner: "総務部・田中",
        approved: true,
        note: "外部取引先との連絡用に稼働率ほぼ100%。",
      },
      {
        id: "sa-6",
        name: "未承認AI議事録クラウド（法人カード個別契約）",
        category: "生成AI / 議事録",
        seatsTotal: 6,
        seatsActive: 4,
        unitPrice: 3000,
        renewalDate: "2026-12-31",
        owner: "営業部・個人決済",
        approved: false,
        note: "シャドーIT検知：情シス未申請で導入。セキュリティ審査と契約一本化が必要。",
      },
    ]
  }

  function createSampleAccounts() {
    return [
      {
        id: "ac-1",
        employee: "山本 健太",
        department: "営業部",
        empStatus: "退職済",
        saasName: "Salesforce Sales Cloud",
        lastLogin: "2026-09-28",
        auditStatus: "回収待ち",
      },
      {
        id: "ac-2",
        employee: "山本 健太",
        department: "営業部",
        empStatus: "退職済",
        saasName: "Google Workspace Business Standard",
        lastLogin: "2026-09-30",
        auditStatus: "回収待ち",
      },
      {
        id: "ac-3",
        employee: "佐々木 梨花",
        department: "マーケティング部",
        empStatus: "退職予定",
        saasName: "Slack Pro",
        lastLogin: "2026-12-05",
        auditStatus: "回収待ち",
      },
      {
        id: "ac-4",
        employee: "渡辺 誠",
        department: "開発部",
        empStatus: "在籍",
        saasName: "Notion Plus",
        lastLogin: "2026-12-06",
        auditStatus: "継続",
      },
      {
        id: "ac-5",
        employee: "中村 彩",
        department: "営業部",
        empStatus: "在籍",
        saasName: "未承認AI議事録クラウド（法人カード個別契約）",
        lastLogin: "2026-12-04",
        auditStatus: "要確認",
      },
      {
        id: "ac-6",
        employee: "旧業務委託・小林",
        department: "デザイン室",
        empStatus: "退職済",
        saasName: "Slack Pro",
        lastLogin: "2026-08-15",
        auditStatus: "停止済",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "saas",
      saasList: createSampleSaas(),
      accounts: createSampleAccounts(),
      filters: {
        query: "",
        approved: "all",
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
        saasList: Array.isArray(parsed.saasList) ? parsed.saasList : base.saasList,
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : base.accounts,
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
          if (parsed && Array.isArray(parsed.saasList)) {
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

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
  }

  function monthlyCost(item) {
    return (Number(item.seatsTotal) || 0) * (Number(item.unitPrice) || 0)
  }

  function unusedSeats(item) {
    return Math.max(0, (Number(item.seatsTotal) || 0) - (Number(item.seatsActive) || 0))
  }

  function wasteCost(item) {
    return unusedSeats(item) * (Number(item.unitPrice) || 0)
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
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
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

  function renderSaasTab() {
    const panel = document.getElementById("tab-saas")
    const q = (state.filters.query || "").trim().toLowerCase()
    const filtered = state.saasList.filter((s) => {
      if (state.filters.approved === "approved" && !s.approved) return false
      if (state.filters.approved === "shadow" && s.approved) return false
      if (q) {
        const text = `${s.name} ${s.category} ${s.owner} ${s.note}`.toLowerCase()
        if (!text.includes(q)) return false
      }
      return true
    })

    const totalMonthly = state.saasList.reduce((sum, s) => sum + monthlyCost(s), 0)
    const totalWaste = state.saasList.reduce((sum, s) => sum + wasteCost(s), 0)
    const shadowCount = state.saasList.filter((s) => !s.approved).length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">管理SaaS契約数</div>
          <div class="kpi-value primary">${state.saasList.length}件</div>
          <div class="kpi-sub">未承認シャドーIT ${shadowCount}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">月額SaaS総コスト</div>
          <div class="kpi-value">${formatYen(totalMonthly)}</div>
          <div class="kpi-sub">年額換算 ${formatYen(totalMonthly * 12)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未利用ライセンス損失</div>
          <div class="kpi-value ${totalWaste > 0 ? "danger" : "success"}">${formatYen(totalWaste)}</div>
          <div class="kpi-sub">年額 ${formatYen(totalWaste * 12)} の削減余地</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">退職者未回収アカウント</div>
          <div class="kpi-value ${state.accounts.filter((a) => a.empStatus !== "在籍" && a.auditStatus !== "停止済").length > 0 ? "danger" : "success"}">${state.accounts.filter((a) => a.empStatus !== "在籍" && a.auditStatus !== "停止済").length}件</div>
          <div class="kpi-sub">早急なアカウント停止推奨</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">社内SaaS契約を新規登録</h2>
              <p class="card-subtitle">契約ID数・稼働ID数・単価を入力すると余剰コストを自動計算します。</p>
            </div>
          </div>
          <form id="saas-form">
            <div class="form-group">
              <label class="form-label" for="s-name">SaaS名</label>
              <input type="text" id="s-name" class="form-input" required placeholder="例：Zoom Workplace Pro" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-cat">カテゴリ</label>
                <input type="text" id="s-cat" class="form-input" required placeholder="例：Web会議 / チャット" value="業務アプリ" />
              </div>
              <div class="form-group">
                <label class="form-label" for="s-owner">管理責任者</label>
                <input type="text" id="s-owner" class="form-input" required placeholder="例：情シス・高橋" value="情シス・高橋" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-total">契約ライセンス数</label>
                <input type="number" id="s-total" class="form-input" min="1" required value="20" />
              </div>
              <div class="form-group">
                <label class="form-label" for="s-active">実利用ライセンス数</label>
                <input type="number" id="s-active" class="form-input" min="0" required value="16" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="s-price">1IDあたり月額（円）</label>
                <input type="number" id="s-price" class="form-input" min="0" step="100" required value="2000" />
              </div>
              <div class="form-group">
                <label class="form-label" for="s-renew">契約更新日</label>
                <input type="date" id="s-renew" class="form-input" value="2027-03-31" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="s-approved">承認ステータス</label>
              <select id="s-approved" class="form-select">
                <option value="true">承認済（公式SaaS）</option>
                <option value="false">未承認（シャドーIT）</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary">SaaS台帳に追加する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">社内SaaS契約＆コスト一覧（${filtered.length}件）</h3>
          </div>
          <div class="filter-bar">
            <input type="text" id="filter-query" class="form-input" placeholder="SaaS名・カテゴリ・管理責任者で検索..." value="${escapeHtml(state.filters.query)}" />
            <select id="filter-approved" class="form-select">
              <option value="all">すべて</option>
              <option value="approved" ${state.filters.approved === "approved" ? "selected" : ""}>承認済のみ</option>
              <option value="shadow" ${state.filters.approved === "shadow" ? "selected" : ""}>シャドーITのみ</option>
            </select>
          </div>
          ${
            filtered.length === 0
              ? `<div class="empty-state">条件に一致するSaaS契約がありません。</div>`
              : `<div class="item-list">
                  ${filtered
                    .map((s) => {
                      const unused = unusedSeats(s)
                      return `
                        <div class="item-card ${!s.approved ? "alert-card" : ""}">
                          <div class="item-top">
                            <div class="item-title-wrap">
                              <h4 class="item-name">${escapeHtml(s.name)}</h4>
                              <span class="badge ${s.approved ? "badge-approved" : "badge-shadow"}">${s.approved ? "承認済" : "シャドーIT"}</span>
                              ${unused > 0 ? `<span class="badge badge-warn">余剰 ${unused}ID</span>` : ""}
                            </div>
                          </div>
                          <div class="item-meta">
                            <span>月額：<strong>${formatYen(monthlyCost(s))}</strong>（@${formatYen(s.unitPrice)}）</span>
                            <span>稼働：<strong>${s.seatsActive} / ${s.seatsTotal} ID</strong></span>
                            <span>更新日：${escapeHtml(s.renewalDate)}</span>
                            <span>担当：${escapeHtml(s.owner)}</span>
                          </div>
                          ${s.note ? `<p class="item-note">${escapeHtml(s.note)}</p>` : ""}
                          <div class="item-actions">
                            ${!s.approved ? `<button type="button" class="btn btn-primary btn-sm" data-approve-saas="${escapeHtml(s.id)}">公式承認にする</button>` : ""}
                            ${unused > 0 ? `<button type="button" class="btn btn-accent btn-sm" data-trim-saas="${escapeHtml(s.id)}">余剰${unused}IDを削減反映</button>` : ""}
                            <button type="button" class="btn btn-danger btn-sm" data-del-saas="${escapeHtml(s.id)}">削除</button>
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

    document.getElementById("saas-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const total = Math.max(1, Number(document.getElementById("s-total").value) || 1)
      const active = Math.min(
        total,
        Math.max(0, Number(document.getElementById("s-active").value) || 0),
      )
      const entry = {
        id: `sa-${Date.now()}`,
        name: document.getElementById("s-name").value.trim(),
        category: document.getElementById("s-cat").value.trim(),
        seatsTotal: total,
        seatsActive: active,
        unitPrice: Math.max(0, Number(document.getElementById("s-price").value) || 0),
        renewalDate: document.getElementById("s-renew").value,
        owner: document.getElementById("s-owner").value.trim(),
        approved: document.getElementById("s-approved").value === "true",
        note: "新規登録されたSaaS契約。",
      }
      if (!entry.name) return
      state.saasList.unshift(entry)
      persistState()
      renderAll()
      showToast(`「${entry.name}」をSaaS台帳に追加しました`)
    })

    document.getElementById("filter-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderSaasTab()
    })
    document.getElementById("filter-approved").addEventListener("change", (e) => {
      state.filters.approved = e.target.value
      renderSaasTab()
    })

    panel.querySelectorAll("[data-approve-saas]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = state.saasList.find((x) => x.id === btn.getAttribute("data-approve-saas"))
        if (!s) return
        s.approved = true
        persistState()
        renderAll()
        showToast(`「${s.name}」を公式承認済にしました`)
      })
    })
    panel.querySelectorAll("[data-trim-saas]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = state.saasList.find((x) => x.id === btn.getAttribute("data-trim-saas"))
        if (!s) return
        s.seatsTotal = s.seatsActive
        persistState()
        renderAll()
        showToast(`「${s.name}」の余剰ライセンス削減を反映しました`)
      })
    })
    panel.querySelectorAll("[data-del-saas]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("このSaaS契約を台帳から削除しますか？")) return
        const id = btn.getAttribute("data-del-saas")
        state.saasList = state.saasList.filter((x) => x.id !== id)
        persistState()
        renderAll()
        showToast("SaaS契約を削除しました")
      })
    })
  }

  function renderAccountsTab() {
    const panel = document.getElementById("tab-accounts")
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">社員アカウント棚卸し対象を登録</h2>
              <p class="card-subtitle">退職者・退職予定者のアカウント回収漏れを一覧で管理します。</p>
            </div>
          </div>
          <form id="account-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="a-emp">社員・業務委託名</label>
                <input type="text" id="a-emp" class="form-input" required placeholder="例：伊藤 翔太" />
              </div>
              <div class="form-group">
                <label class="form-label" for="a-dept">部署</label>
                <input type="text" id="a-dept" class="form-input" required placeholder="例：営業部" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="a-status">在籍ステータス</label>
                <select id="a-status" class="form-select">
                  <option value="退職済">退職済</option>
                  <option value="退職予定">退職予定</option>
                  <option value="在籍">在籍</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="a-saas">利用SaaS名</label>
                <input type="text" id="a-saas" class="form-input" required placeholder="例：Slack Pro" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="a-login">最終ログイン日</label>
              <input type="date" id="a-login" class="form-input" value="2026-11-30" />
            </div>
            <button type="submit" class="btn btn-primary">棚卸しリストへ追加</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">社員アカウント棚卸し＆退職者チェック（${state.accounts.length}件）</h3>
          </div>
          ${
            state.accounts.length === 0
              ? `<div class="empty-state">アカウント棚卸しデータがありません。</div>`
              : `
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>社員名 / 部署</th>
                    <th>在籍</th>
                    <th>利用SaaS</th>
                    <th>最終ログイン</th>
                    <th>棚卸し状態</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  ${state.accounts
                    .map((a) => {
                      const isRisk = a.empStatus !== "在籍" && a.auditStatus !== "停止済"
                      return `
                        <tr>
                          <td><strong>${escapeHtml(a.employee)}</strong><div class="kpi-sub">${escapeHtml(a.department)}</div></td>
                          <td><span class="badge ${a.empStatus === "在籍" ? "badge-approved" : "badge-shadow"}">${escapeHtml(a.empStatus)}</span></td>
                          <td>${escapeHtml(a.saasName)}</td>
                          <td>${escapeHtml(a.lastLogin)}</td>
                          <td><span class="badge ${isRisk ? "badge-shadow" : a.auditStatus === "停止済" ? "badge-info" : "badge-approved"}">${escapeHtml(a.auditStatus)}</span></td>
                          <td>
                            ${
                              a.auditStatus !== "停止済"
                                ? `<button type="button" class="btn btn-primary btn-sm" data-stop-acc="${escapeHtml(a.id)}">停止済にする</button>`
                                : `<button type="button" class="btn btn-danger btn-sm" data-del-acc="${escapeHtml(a.id)}">削除</button>`
                            }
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
      </div>
    `

    document.getElementById("account-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const empStatus = document.getElementById("a-status").value
      const entry = {
        id: `ac-${Date.now()}`,
        employee: document.getElementById("a-emp").value.trim(),
        department: document.getElementById("a-dept").value.trim(),
        empStatus,
        saasName: document.getElementById("a-saas").value.trim(),
        lastLogin: document.getElementById("a-login").value,
        auditStatus: empStatus === "在籍" ? "継続" : "回収待ち",
      }
      if (!entry.employee || !entry.saasName) return
      state.accounts.unshift(entry)
      persistState()
      renderAll()
      showToast(`${entry.employee}さんのアカウントを棚卸しリストへ追加しました`)
    })

    panel.querySelectorAll("[data-stop-acc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const a = state.accounts.find((x) => x.id === btn.getAttribute("data-stop-acc"))
        if (!a) return
        a.auditStatus = "停止済"
        persistState()
        renderAll()
        showToast(`${a.employee}さん（${a.saasName}）を「停止済」に更新しました`)
      })
    })
    panel.querySelectorAll("[data-del-acc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("この棚卸し行を削除しますか？")) return
        const id = btn.getAttribute("data-del-acc")
        state.accounts = state.accounts.filter((x) => x.id !== id)
        persistState()
        renderAll()
        showToast("棚卸し行を削除しました")
      })
    })
  }

  function renderAlertsTab() {
    const panel = document.getElementById("tab-alerts")
    const shadowList = state.saasList.filter((s) => !s.approved)
    const wasteList = state.saasList.filter((s) => unusedSeats(s) > 0)
    const retiredOpen = state.accounts.filter(
      (a) => a.empStatus !== "在籍" && a.auditStatus !== "停止済",
    )
    const totalWasteMonthly = wasteList.reduce((sum, s) => sum + wasteCost(s), 0)
    const maxWaste = Math.max(10000, ...wasteList.map((s) => wasteCost(s)))

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">シャドーIT検知</div>
          <div class="kpi-value ${shadowList.length > 0 ? "danger" : "success"}">${shadowList.length}件</div>
          <div class="kpi-sub">未承認の野良SaaS</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">退職者アカウント未停止</div>
          <div class="kpi-value ${retiredOpen.length > 0 ? "danger" : "success"}">${retiredOpen.length}件</div>
          <div class="kpi-sub">情報漏えいリスク最優先</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">余剰ライセンスあり</div>
          <div class="kpi-value ${wasteList.length > 0 ? "warning" : "success"}">${wasteList.length}サービス</div>
          <div class="kpi-sub">契約数 ＞ 実利用数</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">年間コスト削減見込</div>
          <div class="kpi-value primary">${formatYen(totalWasteMonthly * 12)}</div>
          <div class="kpi-sub">月額 ${formatYen(totalWasteMonthly)}</div>
        </div>
      </div>

      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">🚨 セキュリティ優先アラート（退職者未回収・シャドーIT）</h2>
          <p class="card-subtitle" style="margin-bottom:12px;">放置すると情報漏えい・不正アクセスに直結する項目を自動抽出しています。</p>
          ${
            retiredOpen.length === 0 && shadowList.length === 0
              ? `<div class="empty-state">現在、重大なセキュリティアラートはありません。</div>`
              : `<div class="item-list">
                  ${retiredOpen
                    .map(
                      (a) => `
                    <div class="item-card alert-card">
                      <div class="item-top">
                        <div class="item-title-wrap">
                          <h4 class="item-name">【退職者未停止】${escapeHtml(a.employee)}（${escapeHtml(a.saasName)}）</h4>
                          <span class="badge badge-shadow">${escapeHtml(a.empStatus)}</span>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm" data-alert-stop="${escapeHtml(a.id)}">停止済にする</button>
                      </div>
                      <div class="item-meta"><span>部署：${escapeHtml(a.department)}</span><span>最終ログイン：${escapeHtml(a.lastLogin)}</span></div>
                    </div>
                  `,
                    )
                    .join("")}
                  ${shadowList
                    .map(
                      (s) => `
                    <div class="item-card alert-card">
                      <div class="item-top">
                        <div class="item-title-wrap">
                          <h4 class="item-name">【シャドーIT】${escapeHtml(s.name)}</h4>
                          <span class="badge badge-shadow">未承認</span>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm" data-alert-approve="${escapeHtml(s.id)}">審査済・承認</button>
                      </div>
                      <div class="item-meta"><span>月額：${formatYen(monthlyCost(s))}</span><span>契約者：${escapeHtml(s.owner)}</span></div>
                    </div>
                  `,
                    )
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          <h3 class="card-title">💸 未利用ライセンスによる月額無駄コスト</h3>
          <p class="card-subtitle">次回更新前または月次タイミングで契約ID数を最適化すべきSaaSです。</p>
          ${
            wasteList.length === 0
              ? `<div class="empty-state" style="margin-top:12px;">余剰ライセンスはありません。適正運用されています。</div>`
              : `
            <div class="bar-chart">
              ${wasteList
                .map((s) => {
                  const w = wasteCost(s)
                  const pct = Math.min(100, Math.round((w / maxWaste) * 100))
                  return `
                    <div class="bar-row">
                      <div class="bar-row-label">
                        <span>${escapeHtml(s.name)}（余剰 ${unusedSeats(s)}ID）</span>
                        <span>${formatYen(w)} / 月</span>
                      </div>
                      <div class="bar-track">
                        <div class="bar-fill" style="width:${Math.max(4, pct)}%"></div>
                      </div>
                    </div>
                  `
                })
                .join("")}
            </div>
          `
          }
          <div class="info-box">
            <strong>情シス月次ルーチンのコツ：</strong>毎月25日に人事部の退職予定リストと突合し、「退職日当日の18時にアカウント停止＋余剰ID削減」をセットで回すと無駄コストと漏えいリスクを同時に防げます。
          </div>
        </div>
      </div>
    `

    panel.querySelectorAll("[data-alert-stop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const a = state.accounts.find((x) => x.id === btn.getAttribute("data-alert-stop"))
        if (!a) return
        a.auditStatus = "停止済"
        persistState()
        renderAll()
        showToast(`${a.employee}さんのアカウントを停止済にしました`)
      })
    })
    panel.querySelectorAll("[data-alert-approve]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = state.saasList.find((x) => x.id === btn.getAttribute("data-alert-approve"))
        if (!s) return
        s.approved = true
        persistState()
        renderAll()
        showToast(`「${s.name}」を公式承認済に更新しました`)
      })
    })
  }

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
            社内SaaS台帳・コスト・余剰ID一覧を、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            SaaS台帳と社員アカウント棚卸しデータをまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプルSaaS6件＆アカウント6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "SaaS名",
        "カテゴリ",
        "契約ID数",
        "稼働ID数",
        "余剰ID数",
        "単価(円)",
        "月額コスト(円)",
        "月額無駄コスト(円)",
        "更新日",
        "管理責任者",
        "承認状態",
        "メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.saasList.map((s) => [
        s.id,
        s.name,
        s.category,
        s.seatsTotal,
        s.seatsActive,
        unusedSeats(s),
        s.unitPrice,
        monthlyCost(s),
        wasteCost(s),
        s.renewalDate,
        s.owner,
        s.approved ? "承認済" : "シャドーIT",
        s.note,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`mf-admina-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `mf-admina-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.saasList)) {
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
      if (!window.confirm("現在のSaaS台帳と棚卸しデータをサンプル6件で上書き復元しますか？")) {
        return
      }
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録されている全SaaS契約とアカウント棚卸しを0件に初期化しますか？")) {
        return
      }
      state.saasList = []
      state.accounts = []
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
    if (tabName === "saas") renderSaasTab()
    if (tabName === "accounts") renderAccountsTab()
    if (tabName === "alerts") renderAlertsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderSaasTab()
    renderAccountsTab()
    renderAlertsTab()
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
