;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_pipedrive_daitai_v1"
  const FS_DB_NAME = "pipedrive-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "pipedrive-daitai-data.json"

  const STAGES = [
    { key: "contact", label: "初回接触", defaultProb: 20 },
    { key: "proposal", label: "提案", defaultProb: 45 },
    { key: "quote", label: "見積", defaultProb: 75 },
    { key: "won", label: "受注", defaultProb: 100 },
  ]

  function createSampleDeals() {
    return [
      {
        id: "pd-1",
        title: "倉庫在庫管理クラウド導入",
        company: "株式会社ミライ物流",
        owner: "営業・佐藤",
        stage: "quote",
        amount: 2400000,
        probability: 75,
        closeDate: "2026-12-20",
        nextAction: "最終見積書の役員決裁フォロー電話",
        actionDue: "2026-12-08",
        actionDone: false,
        note: "競合1社あり。導入スピードとサポート体制で優位。",
      },
      {
        id: "pd-2",
        title: "品質検査AIダッシュボード刷新",
        company: "大和精密工業株式会社",
        owner: "営業・鈴木",
        stage: "proposal",
        amount: 3800000,
        probability: 45,
        closeDate: "2027-01-15",
        nextAction: "工場長向けデモ環境の画面共有MTG",
        actionDue: "2026-12-10",
        actionDone: false,
        note: "PoC予算は確保済。セキュリティ要件表を事前送付予定。",
      },
      {
        id: "pd-3",
        title: "診療予約・問票システム年間契約",
        company: "青葉メディカル株式会社",
        owner: "営業・佐藤",
        stage: "won",
        amount: 1650000,
        probability: 100,
        closeDate: "2026-12-02",
        nextAction: "キックオフ日程の確定メール送付",
        actionDue: "2026-12-07",
        actionDone: true,
        note: "3院一括導入で受注確定。追加オプション提案余地あり。",
      },
      {
        id: "pd-4",
        title: "店舗シフト・売上分析ツール導入",
        company: "株式会社ネクストリテール",
        owner: "営業・高橋",
        stage: "contact",
        amount: 1200000,
        probability: 20,
        closeDate: "2027-01-31",
        nextAction: "課題ヒアリングシート回収＆オンライン面談設定",
        actionDue: "2026-12-09",
        actionDone: false,
        note: "展示会リード。まず3店舗でのスモールスタート希望。",
      },
      {
        id: "pd-5",
        title: "受発注FAXデジタル化支援",
        company: "北陸フードサービス株式会社",
        owner: "営業・鈴木",
        stage: "quote",
        amount: 1950000,
        probability: 80,
        closeDate: "2026-12-25",
        nextAction: "契約書ひな形の法務確認結果を受け取る",
        actionDue: "2026-12-11",
        actionDone: false,
        note: "IT導入補助金ではなく自社予算で年内発注見込み。",
      },
      {
        id: "pd-6",
        title: "設備点検モバイルアプリ導入",
        company: "株式会社グリーンテック",
        owner: "営業・高橋",
        stage: "proposal",
        amount: 2100000,
        probability: 50,
        closeDate: "2027-01-20",
        nextAction: "現行帳票5種のサンプルデータ受領と試作提示",
        actionDue: "2026-12-12",
        actionDone: false,
        note: "現場責任者の評価は高水準。情報システム部の承認待ち。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "pipeline",
      deals: createSampleDeals(),
      filters: {
        query: "",
        owner: "all",
      },
      monthlyTarget: 8000000,
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let editingId = null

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
        deals: Array.isArray(parsed.deals) ? parsed.deals : base.deals,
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
          if (parsed && Array.isArray(parsed.deals)) {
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

  function stageLabel(key) {
    const found = STAGES.find((s) => s.key === key)
    return found ? found.label : key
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

  function renderPipelineTab() {
    const panel = document.getElementById("tab-pipeline")
    const owners = [...new Set(state.deals.map((d) => d.owner))].filter(Boolean)
    const q = (state.filters.query || "").trim().toLowerCase()
    const filtered = state.deals.filter((d) => {
      if (state.filters.owner !== "all" && d.owner !== state.filters.owner) return false
      if (q) {
        const s = `${d.title} ${d.company} ${d.owner} ${d.nextAction} ${d.note}`.toLowerCase()
        if (!s.includes(q)) return false
      }
      return true
    })

    const openDeals = state.deals.filter((d) => d.stage !== "won")
    const totalPipeline = openDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
    const weightedTotal = state.deals.reduce(
      (sum, d) => sum + ((Number(d.amount) || 0) * (Number(d.probability) || 0)) / 100,
      0,
    )
    const wonTotal = state.deals
      .filter((d) => d.stage === "won")
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
    const pendingActions = state.deals.filter((d) => !d.actionDone).length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">進行中商談総額</div>
          <div class="kpi-value primary">${formatYen(totalPipeline)}</div>
          <div class="kpi-sub">進行中 ${openDeals.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">加重受注予測額</div>
          <div class="kpi-value accent">${formatYen(weightedTotal)}</div>
          <div class="kpi-sub">受注済＋確度加味見込</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">受注済金額</div>
          <div class="kpi-value primary">${formatYen(wonTotal)}</div>
          <div class="kpi-sub">目標 ${formatYen(state.monthlyTarget)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未完了アクション</div>
          <div class="kpi-value warning">${pendingActions}件</div>
          <div class="kpi-sub">次アクション設定済</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">商談パイプラインボード（初回接触 → 提案 → 見積 → 受注）</h2>
            <p class="card-subtitle">各カードの「次へ進める」ボタンでステージを前進させ、確度と予測額を自動更新できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-deal">＋ 新規商談を登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="filter-query" class="form-input" placeholder="企業名・案件名・ネクストアクションで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="filter-owner" class="form-select">
            <option value="all">全担当者</option>
            ${owners.map((o) => `<option value="${escapeHtml(o)}" ${state.filters.owner === o ? "selected" : ""}>${escapeHtml(o)}</option>`).join("")}
          </select>
        </div>

        <div class="pipeline-grid">
          ${STAGES.map((st, idx) => {
            const list = filtered.filter((d) => d.stage === st.key)
            const sum = list.reduce((acc, d) => acc + (Number(d.amount) || 0), 0)
            return `
              <div class="stage-col">
                <div class="stage-head">
                  <span class="stage-title">${st.label}（${list.length}）</span>
                  <span class="stage-sum">${formatYen(sum)}</span>
                </div>
                ${
                  list.length === 0
                    ? `<div class="empty-state">案件なし</div>`
                    : list
                        .map(
                          (d) => `
                      <div class="deal-card">
                        <div class="deal-company">${escapeHtml(d.company)} ／ ${escapeHtml(d.owner)}</div>
                        <div class="deal-title">${escapeHtml(d.title)}</div>
                        <div class="deal-amount">${formatYen(d.amount)} <span class="badge ${d.stage === "won" ? "badge-won" : "badge-active"}">${d.probability}%</span></div>
                        <div class="deal-meta">
                          次：${escapeHtml(d.nextAction)}（${escapeHtml(d.actionDue)}）
                        </div>
                        <div class="deal-actions">
                          ${idx > 0 ? `<button type="button" class="btn btn-sm" data-move-prev="${escapeHtml(d.id)}">←戻す</button>` : ""}
                          ${idx < STAGES.length - 1 ? `<button type="button" class="btn btn-primary btn-sm" data-move-next="${escapeHtml(d.id)}">次へ→</button>` : ""}
                          <button type="button" class="btn btn-sm" data-edit-deal="${escapeHtml(d.id)}">編集</button>
                        </div>
                      </div>
                    `,
                        )
                        .join("")
                }
              </div>
            `
          }).join("")}
        </div>
      </div>
    `

    document.getElementById("btn-new-deal").addEventListener("click", () => {
      editingId = null
      switchTab("deals")
    })
    document.getElementById("filter-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderPipelineTab()
    })
    document.getElementById("filter-owner").addEventListener("change", (e) => {
      state.filters.owner = e.target.value
      renderPipelineTab()
    })

    panel.querySelectorAll("[data-move-next]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = state.deals.find((x) => x.id === btn.getAttribute("data-move-next"))
        if (!d) return
        const idx = STAGES.findIndex((s) => s.key === d.stage)
        if (idx >= 0 && idx < STAGES.length - 1) {
          d.stage = STAGES[idx + 1].key
          d.probability = STAGES[idx + 1].defaultProb
          persistState()
          renderAll()
          showToast(`「${d.title}」を【${STAGES[idx + 1].label}】へ進めました`)
        }
      })
    })
    panel.querySelectorAll("[data-move-prev]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = state.deals.find((x) => x.id === btn.getAttribute("data-move-prev"))
        if (!d) return
        const idx = STAGES.findIndex((s) => s.key === d.stage)
        if (idx > 0) {
          d.stage = STAGES[idx - 1].key
          d.probability = STAGES[idx - 1].defaultProb
          persistState()
          renderAll()
          showToast(`「${d.title}」を【${STAGES[idx - 1].label}】へ戻しました`)
        }
      })
    })
    panel.querySelectorAll("[data-edit-deal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingId = btn.getAttribute("data-edit-deal")
        switchTab("deals")
      })
    })
  }

  function renderDealsTab() {
    const panel = document.getElementById("tab-deals")
    const target = editingId ? state.deals.find((d) => d.id === editingId) : null
    const sortedActions = [...state.deals].sort((a, b) =>
      String(a.actionDue || "").localeCompare(String(b.actionDue || "")),
    )

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${target ? "商談情報を編集" : "新規商談＆ネクストアクション登録"}</h2>
              <p class="card-subtitle">すべての商談に必ず「次のアクションと期日」を設定して滞留を防ぎます。</p>
            </div>
            ${target ? `<button type="button" class="btn btn-sm" id="btn-cancel-edit">新規登録へ戻る</button>` : ""}
          </div>

          <form id="deal-form">
            <div class="form-group">
              <label class="form-label" for="d-title">案件名</label>
              <input type="text" id="d-title" class="form-input" required placeholder="例：クラウド在庫管理システム導入" value="${escapeHtml(target ? target.title : "")}" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="d-company">顧客企業名</label>
                <input type="text" id="d-company" class="form-input" required placeholder="例：株式会社〇〇製作所" value="${escapeHtml(target ? target.company : "")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="d-owner">営業担当</label>
                <input type="text" id="d-owner" class="form-input" required placeholder="例：営業・佐藤" value="${escapeHtml(target ? target.owner : "営業・佐藤")}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="d-stage">ステージ</label>
                <select id="d-stage" class="form-select">
                  ${STAGES.map((s) => `<option value="${s.key}" ${(target ? target.stage : "contact") === s.key ? "selected" : ""}>${s.label}（目安${s.defaultProb}%）</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="d-amount">見込金額（円）</label>
                <input type="number" id="d-amount" class="form-input" min="0" step="10000" required value="${target ? target.amount : 1500000}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="d-prob">受注確度（%）</label>
                <input type="number" id="d-prob" class="form-input" min="0" max="100" step="5" required value="${target ? target.probability : 20}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="d-close">受注予定日</label>
                <input type="date" id="d-close" class="form-input" value="${escapeHtml(target ? target.closeDate : "2026-12-28")}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="d-action">ネクストアクション</label>
                <input type="text" id="d-action" class="form-input" required placeholder="例：見積書の修正版送付・架電" value="${escapeHtml(target ? target.nextAction : "")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="d-due">アクション期日</label>
                <input type="date" id="d-due" class="form-input" value="${escapeHtml(target ? target.actionDue : "2026-12-10")}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="d-note">商談メモ・競合状況</label>
              <textarea id="d-note" class="form-textarea" placeholder="例：決裁者は専務。今月末までに提案比較予定。">${escapeHtml(target ? target.note : "")}</textarea>
            </div>
            <button type="submit" class="btn btn-primary">${target ? "商談を更新する" : "商談を登録する"}</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">ネクストアクション管理（期日順・${sortedActions.length}件）</h3>
              <p class="card-subtitle">完了チェックや編集・削除をすぐに行えます。</p>
            </div>
          </div>
          ${
            sortedActions.length === 0
              ? `<div class="empty-state">商談が登録されていません。</div>`
              : `<div class="item-list">
                  ${sortedActions
                    .map(
                      (d) => `
                    <div class="item-card">
                      <div class="item-top">
                        <div class="item-title-wrap">
                          <h4 class="item-name">${escapeHtml(d.company)}：${escapeHtml(d.title)}</h4>
                          <span class="badge ${d.actionDone ? "badge-won" : "badge-due"}">${d.actionDone ? "アクション完了" : `期日 ${escapeHtml(d.actionDue)}`}</span>
                        </div>
                      </div>
                      <div class="item-meta">
                        <span>ステージ：<strong>${stageLabel(d.stage)}（${d.probability}%）</strong></span>
                        <span>金額：<strong>${formatYen(d.amount)}</strong></span>
                        <span>担当：<strong>${escapeHtml(d.owner)}</strong></span>
                      </div>
                      <p class="item-note">次アクション：${escapeHtml(d.nextAction)}</p>
                      <div class="item-actions">
                        <button type="button" class="btn btn-sm ${d.actionDone ? "" : "btn-primary"}" data-toggle-done="${escapeHtml(d.id)}">${d.actionDone ? "未完了に戻す" : "完了にする"}</button>
                        <button type="button" class="btn btn-sm" data-edit-item="${escapeHtml(d.id)}">編集</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-item="${escapeHtml(d.id)}">削除</button>
                      </div>
                    </div>
                  `,
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `

    const cancelBtn = document.getElementById("btn-cancel-edit")
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        editingId = null
        renderDealsTab()
      })
    }

    document.getElementById("d-stage").addEventListener("change", (e) => {
      const found = STAGES.find((s) => s.key === e.target.value)
      if (found) document.getElementById("d-prob").value = found.defaultProb
    })

    document.getElementById("deal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const entry = {
        id: target ? target.id : `pd-${Date.now()}`,
        title: document.getElementById("d-title").value.trim(),
        company: document.getElementById("d-company").value.trim(),
        owner: document.getElementById("d-owner").value.trim(),
        stage: document.getElementById("d-stage").value,
        amount: Math.max(0, Number(document.getElementById("d-amount").value) || 0),
        probability: Math.min(
          100,
          Math.max(0, Number(document.getElementById("d-prob").value) || 0),
        ),
        closeDate: document.getElementById("d-close").value,
        nextAction: document.getElementById("d-action").value.trim(),
        actionDue: document.getElementById("d-due").value,
        actionDone: target ? Boolean(target.actionDone) : false,
        note: document.getElementById("d-note").value.trim(),
      }
      if (!entry.title || !entry.company) return
      if (target) {
        state.deals = state.deals.map((d) => (d.id === target.id ? entry : d))
        editingId = null
        showToast("商談情報を更新しました")
      } else {
        state.deals.unshift(entry)
        showToast("新規商談を登録しました")
      }
      persistState()
      renderAll()
    })

    panel.querySelectorAll("[data-toggle-done]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = state.deals.find((x) => x.id === btn.getAttribute("data-toggle-done"))
        if (!d) return
        d.actionDone = !d.actionDone
        persistState()
        renderAll()
        showToast(d.actionDone ? "アクションを完了にしました" : "アクションを未完了に戻しました")
      })
    })
    panel.querySelectorAll("[data-edit-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingId = btn.getAttribute("data-edit-item")
        renderDealsTab()
      })
    })
    panel.querySelectorAll("[data-del-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("この商談を削除しますか？")) return
        const id = btn.getAttribute("data-del-item")
        state.deals = state.deals.filter((x) => x.id !== id)
        persistState()
        renderAll()
        showToast("商談を削除しました")
      })
    })
  }

  function renderForecastTab() {
    const panel = document.getElementById("tab-forecast")
    const totalGross = state.deals.reduce((s, d) => s + (Number(d.amount) || 0), 0)
    const totalWeighted = state.deals.reduce(
      (s, d) => s + ((Number(d.amount) || 0) * (Number(d.probability) || 0)) / 100,
      0,
    )
    const targetYen = Math.max(1, Number(state.monthlyTarget) || 8000000)
    const achieveRate = Math.round((totalWeighted / targetYen) * 100)

    const stageStats = STAGES.map((st) => {
      const list = state.deals.filter((d) => d.stage === st.key)
      const gross = list.reduce((s, d) => s + (Number(d.amount) || 0), 0)
      const weighted = list.reduce(
        (s, d) => s + ((Number(d.amount) || 0) * (Number(d.probability) || 0)) / 100,
        0,
      )
      return { ...st, count: list.length, gross, weighted }
    })
    const maxGross = Math.max(1000000, ...stageStats.map((s) => s.gross))

    const owners = [...new Set(state.deals.map((d) => d.owner))].filter(Boolean)
    const ownerStats = owners.map((owner) => {
      const list = state.deals.filter((d) => d.owner === owner)
      const gross = list.reduce((s, d) => s + (Number(d.amount) || 0), 0)
      const weighted = list.reduce(
        (s, d) => s + ((Number(d.amount) || 0) * (Number(d.probability) || 0)) / 100,
        0,
      )
      return { owner, count: list.length, gross, weighted }
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">全パイプライン総額</div>
          <div class="kpi-value">${formatYen(totalGross)}</div>
          <div class="kpi-sub">全 ${state.deals.length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">加重受注予測額</div>
          <div class="kpi-value primary">${formatYen(totalWeighted)}</div>
          <div class="kpi-sub">確度ベース期待売上</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">目標達成見込み</div>
          <div class="kpi-value ${achieveRate >= 100 ? "primary" : "warning"}">${achieveRate}%</div>
          <div class="kpi-sub">目標 ${formatYen(targetYen)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">目標までのギャップ</div>
          <div class="kpi-value">${totalWeighted >= targetYen ? "達成見込" : formatYen(targetYen - totalWeighted)}</div>
          <div class="kpi-sub">加重予測ベース</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ステージ別 パイプライン金額＆加重予測</h2>
            <p class="card-subtitle">月次売上目標を変更して達成見込みを即時シミュレーションできます。</p>
          </div>
          <div class="btn-row" style="align-items:center;">
            <label class="form-label" for="target-input" style="margin:0;">売上目標（円）</label>
            <input type="number" id="target-input" class="form-input" style="width:150px;" step="500000" min="100000" value="${state.monthlyTarget}" />
          </div>
        </div>

        <div class="bar-chart">
          ${stageStats
            .map(
              (s) => `
            <div class="bar-row">
              <div class="bar-row-label">
                <span>${s.label}（${s.count}件）</span>
                <span>総額 ${formatYen(s.gross)} ／ 加重 ${formatYen(s.weighted)}</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill ${s.key === "won" ? "" : "accent"}" style="width:${Math.max(2, Math.round((s.gross / maxGross) * 100))}%"></div>
              </div>
            </div>
          `,
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title" style="margin-bottom:10px;">担当者別 売上パイプライン集計</h3>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>営業担当</th>
                <th>担当件数</th>
                <th>商談総額</th>
                <th>加重受注予測額</th>
              </tr>
            </thead>
            <tbody>
              ${ownerStats
                .map(
                  (o) => `
                <tr>
                  <td><strong>${escapeHtml(o.owner)}</strong></td>
                  <td>${o.count}件</td>
                  <td>${formatYen(o.gross)}</td>
                  <td><strong>${formatYen(o.weighted)}</strong></td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
        <div class="info-box">
          <strong>パイプライン健全化の目安：</strong>目標金額に対して「初回接触〜見積」の進行中総額が3倍以上あると、失注を織り込んでも安定して月次目標へ届きやすくなります。
        </div>
      </div>
    `

    document.getElementById("target-input").addEventListener("change", (e) => {
      state.monthlyTarget = Math.max(100000, Number(e.target.value) || 8000000)
      persistState()
      renderForecastTab()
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
            全商談・受注予測・ネクストアクションを、Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            商談データと売上目標設定をまとめてJSON形式で保存・復元できます。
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
            日本企業B2B向けのサンプル商談6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "案件名",
        "顧客企業名",
        "営業担当",
        "ステージ",
        "見込金額(円)",
        "確度(%)",
        "加重予測額(円)",
        "受注予定日",
        "ネクストアクション",
        "期日",
        "完了",
        "メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.deals.map((d) => [
        d.id,
        d.title,
        d.company,
        d.owner,
        stageLabel(d.stage),
        d.amount,
        d.probability,
        Math.round(((Number(d.amount) || 0) * (Number(d.probability) || 0)) / 100),
        d.closeDate,
        d.nextAction,
        d.actionDue,
        d.actionDone ? "完了" : "未完了",
        d.note,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`pipedrive-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `pipedrive-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.deals)) {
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
      if (!window.confirm("現在の商談データをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      editingId = null
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm("登録されている全商談を0件に初期化しますか？この操作は元に戻せません。")
      ) {
        return
      }
      state.deals = []
      editingId = null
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
    if (tabName === "pipeline") renderPipelineTab()
    if (tabName === "deals") renderDealsTab()
    if (tabName === "forecast") renderForecastTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderPipelineTab()
    renderDealsTab()
    renderForecastTab()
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
