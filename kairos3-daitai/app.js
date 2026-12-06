;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_kairos3_daitai_v1"
  const FS_DB_NAME = "kairos3-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "kairos3-daitai-data.json"

  const LEAD_STATUS = {
    new: { label: "新規", badgeClass: "badge-new" },
    nurturing: { label: "育成中", badgeClass: "badge-warm" },
    hot: { label: "ホット", badgeClass: "badge-hot" },
    deal: { label: "商談化済", badgeClass: "badge-deal" },
  }

  const REACTION_POINTS = {
    料金表閲覧: 20,
    導入事例資料DL: 15,
    ウェビナー参加申込: 25,
    個別相談フォーム送信: 35,
    メルマガURLクリック: 10,
  }

  function createSampleLeads() {
    return [
      {
        id: "k3-1",
        company: "東海マシナリー株式会社",
        name: "森田 隆司",
        email: "morita@tokai-machinery.example.jp",
        source: "ウェビナー申込",
        score: 85,
        status: "hot",
        lastReaction: "料金表閲覧・個別相談フォーム送信",
        updatedAt: "2026-12-06",
      },
      {
        id: "k3-2",
        company: "株式会社クリエイト出版",
        name: "吉田 麻衣",
        email: "yoshida@create-pub.example.jp",
        source: "資料ダウンロード",
        score: 72,
        status: "hot",
        lastReaction: "導入事例資料DL・料金表閲覧",
        updatedAt: "2026-12-05",
      },
      {
        id: "k3-3",
        company: "株式会社西日本ロジ",
        name: "松本 健一",
        email: "matsumoto@west-logi.example.jp",
        source: "展示会名刺交換",
        score: 48,
        status: "nurturing",
        lastReaction: "メルマガURLクリック",
        updatedAt: "2026-12-04",
      },
      {
        id: "k3-4",
        company: "さくらクリニックグループ",
        name: "井上 由紀",
        email: "inoue@sakura-clinic.example.jp",
        source: "検索流入フォーム",
        score: 92,
        status: "deal",
        lastReaction: "個別相談フォーム送信（商談設定済）",
        updatedAt: "2026-12-06",
      },
      {
        id: "k3-5",
        company: "株式会社アルファ建設",
        name: "木村 大輔",
        email: "kimura@alpha-const.example.jp",
        source: "資料ダウンロード",
        score: 30,
        status: "new",
        lastReaction: "導入事例資料DL",
        updatedAt: "2026-12-03",
      },
      {
        id: "k3-6",
        company: "日本アグリフード株式会社",
        name: "清水 彩香",
        email: "shimizu@jp-agrifood.example.jp",
        source: "ウェビナー申込",
        score: 65,
        status: "nurturing",
        lastReaction: "ウェビナー参加申込・アンケート回答",
        updatedAt: "2026-12-05",
      },
    ]
  }

  function createSampleCampaigns() {
    return [
      {
        id: "cp-1",
        name: "資料DL後・3日間フォローアップシナリオ",
        segment: "資料ダウンロード流入（スコア50未満）",
        trigger: "フォーム送信直後 → 2日後 → 5日後",
        steps: 3,
        subject: "【事例集】同業他社が月30時間の工数を削減した手順とは？",
        body: "先日は資料をダウンロードいただきありがとうございます。導入企業3社の具体的な比較表をお送りします。",
        active: true,
        openRate: 42.5,
        clickRate: 11.2,
      },
      {
        id: "cp-2",
        name: "ウェビナー参加者向け 個別相談誘導メール",
        segment: "ウェビナー申込リード",
        trigger: "開催翌日 10:00 自動配信",
        steps: 2,
        subject: "本日のウェビナー録画＆個別無料相談のご案内",
        body: "ご参加ありがとうございました。アーカイブ動画と料金シミュレーションシートをご案内いたします。",
        active: true,
        openRate: 51.8,
        clickRate: 16.4,
      },
      {
        id: "cp-3",
        name: "休眠リード掘り起こし（月次ニュースレター）",
        segment: "最終反応から30日以上経過",
        trigger: "毎月第2火曜 09:30",
        steps: 1,
        subject: "【最新トレンド】2027年に向けた業務自動化チェックリスト",
        body: "最近のアップデート情報と、すぐ試せる無料テンプレートをまとめました。",
        active: false,
        openRate: 28.4,
        clickRate: 5.9,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "leads",
      leads: createSampleLeads(),
      campaigns: createSampleCampaigns(),
      hotThreshold: 70,
      filters: {
        query: "",
        status: "all",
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
        leads: Array.isArray(parsed.leads) ? parsed.leads : base.leads,
        campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : base.campaigns,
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
          if (parsed && Array.isArray(parsed.leads)) {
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

  function renderLeadsTab() {
    const panel = document.getElementById("tab-leads")
    const q = (state.filters.query || "").trim().toLowerCase()
    const filtered = state.leads.filter((l) => {
      if (state.filters.status !== "all" && l.status !== state.filters.status) return false
      if (q) {
        const s = `${l.company} ${l.name} ${l.email} ${l.source} ${l.lastReaction}`.toLowerCase()
        if (!s.includes(q)) return false
      }
      return true
    })

    const hotCount = state.leads.filter((l) => (Number(l.score) || 0) >= state.hotThreshold).length
    const dealCount = state.leads.filter((l) => l.status === "deal").length
    const avgScore =
      state.leads.length > 0
        ? Math.round(
            state.leads.reduce((s, l) => s + (Number(l.score) || 0), 0) / state.leads.length,
          )
        : 0

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録リード総数</div>
          <div class="kpi-value primary">${state.leads.length}名</div>
          <div class="kpi-sub">メール配信対象母数</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">ホットリード（${state.hotThreshold}点〜）</div>
          <div class="kpi-value primary">${hotCount}名</div>
          <div class="kpi-sub">営業トスアップ優先</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均エンゲージメント</div>
          <div class="kpi-value accent">${avgScore}点</div>
          <div class="kpi-sub">行動スコア平均値</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">商談化済リード</div>
          <div class="kpi-value success">${dealCount}件</div>
          <div class="kpi-sub">営業引き継ぎ完了</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">新規リードを登録</h2>
              <p class="card-subtitle">展示会名刺やフォーム流入の見込み客を即時追加できます。</p>
            </div>
          </div>
          <form id="lead-form">
            <div class="form-group">
              <label class="form-label" for="l-company">会社名</label>
              <input type="text" id="l-company" class="form-input" required placeholder="例：株式会社〇〇商事" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="l-name">担当者名</label>
                <input type="text" id="l-name" class="form-input" required placeholder="例：佐藤 健太" />
              </div>
              <div class="form-group">
                <label class="form-label" for="l-email">メールアドレス</label>
                <input type="email" id="l-email" class="form-input" required placeholder="sato@example.jp" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="l-source">獲得チャネル</label>
                <select id="l-source" class="form-select">
                  <option value="資料ダウンロード">資料ダウンロード</option>
                  <option value="ウェビナー申込">ウェビナー申込</option>
                  <option value="検索流入フォーム">検索流入フォーム</option>
                  <option value="展示会名刺交換">展示会名刺交換</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="l-score">初期スコア</label>
                <input type="number" id="l-score" class="form-input" min="0" max="200" value="35" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary">リードを追加する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">見込み客一覧＆スコア管理（${filtered.length}名）</h3>
          </div>
          <div class="filter-bar">
            <input type="text" id="filter-query" class="form-input" placeholder="会社名・担当者名・反応履歴で検索..." value="${escapeHtml(state.filters.query)}" />
            <select id="filter-status" class="form-select">
              <option value="all">全ステータス</option>
              <option value="new" ${state.filters.status === "new" ? "selected" : ""}>新規</option>
              <option value="nurturing" ${state.filters.status === "nurturing" ? "selected" : ""}>育成中</option>
              <option value="hot" ${state.filters.status === "hot" ? "selected" : ""}>ホット</option>
              <option value="deal" ${state.filters.status === "deal" ? "selected" : ""}>商談化済</option>
            </select>
          </div>
          ${
            filtered.length === 0
              ? `<div class="empty-state">条件に一致するリードがありません。</div>`
              : `<div class="item-list">
                  ${filtered
                    .map((l) => {
                      const st = LEAD_STATUS[l.status] || LEAD_STATUS.new
                      return `
                        <div class="item-card">
                          <div class="item-top">
                            <div class="item-title-wrap">
                              <h4 class="item-name">${escapeHtml(l.company)} ／ ${escapeHtml(l.name)}</h4>
                              <span class="badge ${st.badgeClass}">${st.label}</span>
                              <span class="score-pill">${l.score}点</span>
                            </div>
                          </div>
                          <div class="item-meta">
                            <span>${escapeHtml(l.email)}</span>
                            <span>流入：<strong>${escapeHtml(l.source)}</strong></span>
                            <span>更新：${escapeHtml(l.updatedAt)}</span>
                          </div>
                          <p class="item-note">直近反応：${escapeHtml(l.lastReaction)}</p>
                          <div class="item-actions">
                            <button type="button" class="btn btn-sm btn-primary" data-score-add="${escapeHtml(l.id)}">+10点</button>
                            <button type="button" class="btn btn-sm" data-score-sub="${escapeHtml(l.id)}">-10点</button>
                            ${l.status !== "deal" ? `<button type="button" class="btn btn-sm btn-accent" data-mark-deal="${escapeHtml(l.id)}">商談化</button>` : ""}
                            <button type="button" class="btn btn-danger btn-sm" data-del-lead="${escapeHtml(l.id)}">削除</button>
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

    document.getElementById("lead-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const score = Math.max(0, Number(document.getElementById("l-score").value) || 0)
      const entry = {
        id: `k3-${Date.now()}`,
        company: document.getElementById("l-company").value.trim(),
        name: document.getElementById("l-name").value.trim(),
        email: document.getElementById("l-email").value.trim(),
        source: document.getElementById("l-source").value,
        score,
        status: score >= state.hotThreshold ? "hot" : "new",
        lastReaction: `${document.getElementById("l-source").value}より新規登録`,
        updatedAt: new Date().toISOString().slice(0, 10),
      }
      if (!entry.company || !entry.name) return
      state.leads.unshift(entry)
      persistState()
      renderAll()
      showToast(`${entry.company}（${entry.name}様）を登録しました`)
    })

    document.getElementById("filter-query").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderLeadsTab()
    })
    document.getElementById("filter-status").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderLeadsTab()
    })

    panel.querySelectorAll("[data-score-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const l = state.leads.find((x) => x.id === btn.getAttribute("data-score-add"))
        if (!l) return
        l.score = (Number(l.score) || 0) + 10
        if (l.score >= state.hotThreshold && l.status !== "deal") l.status = "hot"
        l.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderAll()
        showToast(`${l.name}様のスコアを${l.score}点に更新しました`)
      })
    })
    panel.querySelectorAll("[data-score-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const l = state.leads.find((x) => x.id === btn.getAttribute("data-score-sub"))
        if (!l) return
        l.score = Math.max(0, (Number(l.score) || 0) - 10)
        persistState()
        renderAll()
      })
    })
    panel.querySelectorAll("[data-mark-deal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const l = state.leads.find((x) => x.id === btn.getAttribute("data-mark-deal"))
        if (!l) return
        l.status = "deal"
        persistState()
        renderAll()
        showToast(`${l.company}を「商談化済」に更新しました`)
      })
    })
    panel.querySelectorAll("[data-del-lead]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("このリードを削除しますか？")) return
        const id = btn.getAttribute("data-del-lead")
        state.leads = state.leads.filter((x) => x.id !== id)
        persistState()
        renderAll()
        showToast("リードを削除しました")
      })
    })
  }

  function renderCampaignsTab() {
    const panel = document.getElementById("tab-campaigns")
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">メール配信・ステップシナリオ作成</h2>
              <p class="card-subtitle">セグメント別の自動フォローメールを設計・保存できます（外部送信はされません）。</p>
            </div>
          </div>
          <form id="campaign-form">
            <div class="form-group">
              <label class="form-label" for="c-name">シナリオ名</label>
              <input type="text" id="c-name" class="form-input" required placeholder="例：料金表閲覧後の個別相談フォロー" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="c-seg">配信セグメント</label>
                <input type="text" id="c-seg" class="form-input" required placeholder="例：スコア50点以上の育成中リード" />
              </div>
              <div class="form-group">
                <label class="form-label" for="c-steps">配信ステップ数</label>
                <input type="number" id="c-steps" class="form-input" min="1" max="15" value="3" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="c-trigger">配信トリガー・間隔</label>
              <input type="text" id="c-trigger" class="form-input" required placeholder="例：フォーム送信直後 → 2日後 → 7日後" />
            </div>
            <div class="form-group">
              <label class="form-label" for="c-subject">件名テンプレート</label>
              <input type="text" id="c-subject" class="form-input" required placeholder="例：【導入事例】同業他社の成功パターン3選" />
            </div>
            <div class="form-group">
              <label class="form-label" for="c-body">本文ドラフト</label>
              <textarea id="c-body" class="form-textarea" required placeholder="配信本文の骨子を入力..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">シナリオを保存する</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">登録済みメールシナリオ（${state.campaigns.length}件）</h3>
          </div>
          ${
            state.campaigns.length === 0
              ? `<div class="empty-state">シナリオが登録されていません。</div>`
              : `<div class="item-list">
                  ${state.campaigns
                    .map(
                      (cp) => `
                    <div class="item-card">
                      <div class="item-top">
                        <div class="item-title-wrap">
                          <h4 class="item-name">${escapeHtml(cp.name)}</h4>
                          <span class="badge ${cp.active ? "badge-deal" : "badge-new"}">${cp.active ? "稼働中（設計済）" : "停止中"}</span>
                        </div>
                      </div>
                      <div class="item-meta">
                        <span>対象：<strong>${escapeHtml(cp.segment)}</strong></span>
                        <span>ステップ：<strong>${cp.steps}通</strong></span>
                        <span>参考開封率：<strong>${cp.openRate}%</strong> ／ クリック率：<strong>${cp.clickRate}%</strong></span>
                      </div>
                      <p class="item-note"><strong>件名：</strong>${escapeHtml(cp.subject)}<br>${escapeHtml(cp.body)}</p>
                      <div class="item-actions">
                        <button type="button" class="btn btn-sm ${cp.active ? "" : "btn-primary"}" data-toggle-cp="${escapeHtml(cp.id)}">${cp.active ? "一時停止" : "稼働ON"}</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-cp="${escapeHtml(cp.id)}">削除</button>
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

    document.getElementById("campaign-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const entry = {
        id: `cp-${Date.now()}`,
        name: document.getElementById("c-name").value.trim(),
        segment: document.getElementById("c-seg").value.trim(),
        trigger: document.getElementById("c-trigger").value.trim(),
        steps: Math.max(1, Number(document.getElementById("c-steps").value) || 1),
        subject: document.getElementById("c-subject").value.trim(),
        body: document.getElementById("c-body").value.trim(),
        active: true,
        openRate: 38.0,
        clickRate: 9.5,
      }
      if (!entry.name) return
      state.campaigns.unshift(entry)
      persistState()
      renderCampaignsTab()
      showToast("メールシナリオを保存しました")
    })

    panel.querySelectorAll("[data-toggle-cp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cp = state.campaigns.find((x) => x.id === btn.getAttribute("data-toggle-cp"))
        if (!cp) return
        cp.active = !cp.active
        persistState()
        renderCampaignsTab()
        showToast(cp.active ? "シナリオを稼働ONにしました" : "シナリオを一時停止しました")
      })
    })
    panel.querySelectorAll("[data-del-cp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("このシナリオを削除しますか？")) return
        const id = btn.getAttribute("data-del-cp")
        state.campaigns = state.campaigns.filter((x) => x.id !== id)
        persistState()
        renderCampaignsTab()
        showToast("シナリオを削除しました")
      })
    })
  }

  function renderHotLeadsTab() {
    const panel = document.getElementById("tab-hotleads")
    const hotList = state.leads
      .filter((l) => (Number(l.score) || 0) >= state.hotThreshold)
      .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">フォーム反応を記録して自動加点</h2>
              <p class="card-subtitle">見込み客のWeb行動・フォーム反応を選ぶとスコアを即時加算し、ホットリード抽出へ反映します。</p>
            </div>
          </div>
          <form id="reaction-form">
            <div class="form-group">
              <label class="form-label" for="rx-lead">対象リード</label>
              <select id="rx-lead" class="form-select">
                ${state.leads.map((l) => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.company)} ／ ${escapeHtml(l.name)}（現在${l.score}点）</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="rx-type">フォーム・Web反応種別</label>
              <select id="rx-type" class="form-select">
                ${Object.entries(REACTION_POINTS)
                  .map(
                    ([k, pt]) =>
                      `<option value="${escapeHtml(k)}">${escapeHtml(k)}（+${pt}点）</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <button type="submit" class="btn btn-primary" ${state.leads.length === 0 ? "disabled" : ""}>反応を記録して加点する</button>
          </form>

          <div class="form-group" style="margin-top:18px;">
            <label class="form-label" for="hot-threshold">ホットリード抽出ライン：<strong>${state.hotThreshold}点以上</strong></label>
            <div class="range-wrap">
              <input type="range" id="hot-threshold" min="30" max="120" step="5" value="${state.hotThreshold}" />
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">営業トスアップ対象（ホットリード ${hotList.length}名）</h3>
              <p class="card-subtitle">${state.hotThreshold}点以上の高関心リードをスコア順に自動抽出しています。</p>
            </div>
          </div>
          ${
            hotList.length === 0
              ? `<div class="empty-state">現在の基準（${state.hotThreshold}点以上）に該当するホットリードはありません。</div>`
              : `
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>スコア</th>
                    <th>会社名 / 担当者</th>
                    <th>直近反応</th>
                    <th>状態</th>
                  </tr>
                </thead>
                <tbody>
                  ${hotList
                    .map((l) => {
                      const st = LEAD_STATUS[l.status] || LEAD_STATUS.hot
                      return `
                        <tr>
                          <td><span class="score-pill">${l.score}点</span></td>
                          <td><strong>${escapeHtml(l.company)}</strong><div class="kpi-sub">${escapeHtml(l.name)}</div></td>
                          <td>${escapeHtml(l.lastReaction)}</td>
                          <td><span class="badge ${st.badgeClass}">${st.label}</span></td>
                        </tr>
                      `
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          `
          }
          <div class="info-box">
            <strong>架電タイミングの目安：</strong>料金表閲覧や個別相談フォーム送信から30分以内に営業担当へトスアップすると、商談化率が大きく高まります。
          </div>
        </div>
      </div>
    `

    document.getElementById("reaction-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const leadId = document.getElementById("rx-lead").value
      const rxType = document.getElementById("rx-type").value
      const pt = REACTION_POINTS[rxType] || 10
      const target = state.leads.find((l) => l.id === leadId)
      if (!target) return
      target.score = (Number(target.score) || 0) + pt
      target.lastReaction = `${rxType}（+${pt}点）`
      target.updatedAt = new Date().toISOString().slice(0, 10)
      if (target.score >= state.hotThreshold && target.status !== "deal") {
        target.status = "hot"
      } else if (target.status === "new") {
        target.status = "nurturing"
      }
      persistState()
      renderAll()
      showToast(`${target.name}様に「${rxType}（+${pt}点）」を記録しました`)
    })

    document.getElementById("hot-threshold").addEventListener("input", (e) => {
      state.hotThreshold = Number(e.target.value) || 70
      persistState()
      renderHotLeadsTab()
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
            リード一覧・スコア・直近反応を、ExcelやSFAへ取り込みやすいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            リードデータ・メールシナリオ・ホット抽出基準をまとめてJSON形式で保存・復元できます。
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
            日本B2B企業向けのサンプルリード6件＆シナリオ3件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "会社名",
        "担当者名",
        "メールアドレス",
        "獲得チャネル",
        "スコア",
        "ステータス",
        "直近反応",
        "更新日",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.leads.map((l) => [
        l.id,
        l.company,
        l.name,
        l.email,
        l.source,
        l.score,
        (LEAD_STATUS[l.status] && LEAD_STATUS[l.status].label) || l.status,
        l.lastReaction,
        l.updatedAt,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`kairos3-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `kairos3-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.leads)) {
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
      if (!window.confirm("現在のリード・シナリオをサンプルデータで上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録されている全リードとシナリオを0件に初期化しますか？")) return
      state.leads = []
      state.campaigns = []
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
    if (tabName === "leads") renderLeadsTab()
    if (tabName === "campaigns") renderCampaignsTab()
    if (tabName === "hotleads") renderHotLeadsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderLeadsTab()
    renderCampaignsTab()
    renderHotLeadsTab()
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
