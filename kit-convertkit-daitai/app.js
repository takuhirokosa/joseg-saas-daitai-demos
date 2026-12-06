;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_kit_convertkit_daitai_v1"
  const FS_DB_NAME = "kit-convertkit-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "kit-convertkit-daitai-data.json"

  const BC_STATUS = {
    draft: { label: "下書き", badge: "badge-muted" },
    scheduled: { label: "予約済", badge: "badge-warning" },
    sent: { label: "配信済", badge: "badge-success" },
  }

  const ENGAGE_META = {
    hot: { label: "高反応（優良読者）", badge: "badge-accent" },
    warm: { label: "通常購読", badge: "badge-success" },
    cold: { label: "未開封続き", badge: "badge-muted" },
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

  function createSampleBroadcasts() {
    const today = todayIso()
    return [
      {
        id: "bc-1",
        date: today,
        subject: "【号外】英語の有料メルマガを卒業してAI自作へ切り替えた全記録",
        targetTag: "全購読者",
        status: "sent",
        recipients: 1840,
        opens: 810,
        clicks: 202,
        salesYen: 89400,
        memo: "開封率44%・リンククリック11%。デジタル教材の購入が6件発生。",
      },
      {
        id: "bc-2",
        date: today,
        subject: "今週の無料テンプレート配布｜ひとり社長の週次振り返りシート",
        targetTag: "無料プレゼント登録",
        status: "sent",
        recipients: 1260,
        opens: 542,
        clicks: 164,
        salesYen: 29800,
        memo: "プレゼント配布URLのクリック率が13%と好調。返信も11通届いた。",
      },
      {
        id: "bc-3",
        date: today,
        subject: "来月のオンライン勉強会（アーカイブ動画付き）優先案内",
        targetTag: "有料教材購入者",
        status: "scheduled",
        recipients: 310,
        opens: 0,
        clicks: 0,
        salesYen: 0,
        memo: "金曜20:00配信予定。購入者限定クーポンURLを確認済。",
      },
      {
        id: "bc-4",
        date: today,
        subject: "2027年上半期のコンテンツロードマップ公開（読者アンケート付）",
        targetTag: "全購読者",
        status: "draft",
        recipients: 1900,
        opens: 0,
        clicks: 0,
        salesYen: 0,
        memo: "Googleフォームのアンケートリンクを貼って仕上げる予定。",
      },
    ]
  }

  function createSampleSequences() {
    return [
      {
        id: "sq-1",
        series: "無料登録後7日間メール講座",
        dayOffset: 0,
        subject: "【1通目】ご登録ありがとうございます！特典PDF＋動画の受取リンク",
        goal: "特典ダウンロード＆最初の返信をもらう",
        bodyOutline: "自己紹介・特典URL・一番解決したい悩みを1行で返信してもらう導線。",
        active: true,
      },
      {
        id: "sq-2",
        series: "無料登録後7日間メール講座",
        dayOffset: 2,
        subject: "【2通目】多くの発信者が『購読者数課金』で消耗する本当の理由",
        goal: "課題の言語化と共感づくり",
        bodyOutline: "購読者3,000人・5,000人で月額が跳ね上がる構造と解決の方向性を解説。",
        active: true,
      },
      {
        id: "sq-3",
        series: "無料登録後7日間メール講座",
        dayOffset: 5,
        subject: "【3通目】実演デモ公開｜読者タグとステップ配信をシンプルに回す型",
        goal: "体験版URLをクリックしてもらう",
        bodyOutline: "実画面スクショつきで運用手順を解説。クリック者に『興味あり』タグ付与想定。",
        active: true,
      },
      {
        id: "sq-4",
        series: "無料登録後7日間メール講座",
        dayOffset: 7,
        subject: "【最終通】実践ガイド教材＆コミュニティのご案内（48時間限定特典）",
        goal: "デジタル商品・コミュニティへの成約",
        bodyOutline: "よくある質問3つを先回り回答し、申込リンクへ案内。",
        active: true,
      },
    ]
  }

  function createSampleSubscribers() {
    const today = todayIso()
    return [
      {
        id: "sb-1",
        name: "川口 恵子",
        email: "kawaguchi@example.jp",
        tags: "無料プレゼント登録, 有料教材購入者, 勉強会参加",
        sourceForm: "LP：無料テンプレート請求",
        engagement: "hot",
        purchasedProduct: "バイブコーディング実践ガイド（14,900円）",
        joinedAt: today,
      },
      {
        id: "sb-2",
        name: "松田 浩二",
        email: "matsuda@example.co.jp",
        tags: "無料プレゼント登録, 体験版クリック",
        sourceForm: "ブログ記事下フォーム",
        engagement: "warm",
        purchasedProduct: "未購入",
        joinedAt: today,
      },
      {
        id: "sb-3",
        name: "井上 彩香",
        email: "inoue@example.com",
        tags: "Xプロフィール経由, 有料教材購入者",
        sourceForm: "X固定ポストLP",
        engagement: "hot",
        purchasedProduct: "デジタル教材セット（29,800円）",
        joinedAt: today,
      },
      {
        id: "sb-4",
        name: "橋本 大輔",
        email: "hashimoto@example.jp",
        tags: "無料プレゼント登録, 90日未開封",
        sourceForm: "過去ウェビナーLP",
        engagement: "cold",
        purchasedProduct: "未購入",
        joinedAt: today,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "broadcasts",
      broadcasts: createSampleBroadcasts(),
      sequences: createSampleSequences(),
      subscribers: createSampleSubscribers(),
      filters: {
        bcQuery: "",
        bcStatus: "all",
        sbQuery: "",
        sbEngage: "all",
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
        broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : base.broadcasts,
        sequences: Array.isArray(parsed.sequences) ? parsed.sequences : base.sequences,
        subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : base.subscribers,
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
      showToast("ブラウザ保存容量が上限に近づいています。JSON出力をおすすめします。")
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
    if (!fsSupported) return showToast("Chrome／Edgeでフォルダ自動保存をご利用ください。")
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(handle)
      await writeToFolder(JSON.stringify(state, null, 2))
      renderStorageBar()
      renderDataTab()
      showToast(`PCフォルダ「${handle.name}」へ自動保存を接続しました`)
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

  function renderBroadcastsTab() {
    const root = document.getElementById("tab-broadcasts")
    if (!root) return

    const sent = state.broadcasts.filter((b) => b.status === "sent" && Number(b.recipients) > 0)
    const sumRec = sent.reduce((s, b) => s + Number(b.recipients), 0)
    const sumOpen = sent.reduce((s, b) => s + Number(b.opens), 0)
    const sumClick = sent.reduce((s, b) => s + Number(b.clicks), 0)
    const sumSales = state.broadcasts.reduce((s, b) => s + (Number(b.salesYen) || 0), 0)
    const openRate = sumRec > 0 ? ((sumOpen / sumRec) * 100).toFixed(1) : "0.0"
    const clickRate = sumRec > 0 ? ((sumClick / sumRec) * 100).toFixed(1) : "0.0"

    const q = state.filters.bcQuery.trim().toLowerCase()
    const st = state.filters.bcStatus
    const filtered = state.broadcasts.filter((b) => {
      if (st !== "all" && b.status !== st) return false
      if (q && !`${b.subject} ${b.targetTag} ${b.memo}`.toLowerCase().includes(q)) return false
      return true
    })

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">平均開封率（配信済）</div>
          <div class="kpi-value accent">${openRate}%</div>
          <div class="kpi-sub">延べ開封 ${sumOpen.toLocaleString()}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均クリック率</div>
          <div class="kpi-value success">${clickRate}%</div>
          <div class="kpi-sub">延べクリック ${sumClick.toLocaleString()}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">メルマガ経由売上（記録計）</div>
          <div class="kpi-value">${sumSales.toLocaleString()}円</div>
          <div class="kpi-sub">デジタル商品・講座売上</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">ステップ配信／登録購読者</div>
          <div class="kpi-value warning">${state.sequences.length}通 / ${state.subscribers.length}名</div>
          <div class="kpi-sub">シーケンス＆タグ台帳</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ ニュースレター号の企画・実績登録</h2>
              <p class="card-subtitle">件名・対象タグ・開封率・商品売上まで1画面でストックできます。</p>
            </div>
          </div>
          <form id="bc-form">
            <div class="form-group">
              <label class="form-label" for="bc-subject">件名</label>
              <input id="bc-subject" class="form-input" required placeholder="例：【週刊レター】AIで業務を自動化する3つの視点" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="bc-tag">対象タグ</label>
                <input id="bc-tag" class="form-input" value="全購読者" />
              </div>
              <div class="form-group">
                <label class="form-label" for="bc-status">ステータス</label>
                <select id="bc-status" class="form-select">
                  <option value="draft">下書き</option>
                  <option value="scheduled">予約済</option>
                  <option value="sent">配信済</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="bc-date">配信日</label>
                <input type="date" id="bc-date" class="form-input" value="${todayIso()}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="bc-rec">配信数</label>
                <input type="number" id="bc-rec" class="form-input" min="0" value="1000" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="bc-open">開封数</label>
                <input type="number" id="bc-open" class="form-input" min="0" value="0" />
              </div>
              <div class="form-group">
                <label class="form-label" for="bc-click">クリック数</label>
                <input type="number" id="bc-click" class="form-input" min="0" value="0" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="bc-sales">この号からの商品売上（円・任意）</label>
              <input type="number" id="bc-sales" class="form-input" min="0" value="0" />
            </div>
            <div class="form-group">
              <label class="form-label" for="bc-memo">反応・改善メモ</label>
              <textarea id="bc-memo" class="form-textarea" placeholder="返信内容や次回に活かすフックを記録"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">ニュースレターを登録</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">✉️ ニュースレター配信・企画一覧（${filtered.length}本）</h2>
              <p class="card-subtitle">反応が良かった件名や売上につながった企画を一目で振り返れます。</p>
            </div>
          </div>
          <div class="filter-bar">
            <input id="filter-bc-q" class="form-input" value="${esc(state.filters.bcQuery)}" placeholder="件名・タグ・メモで検索..." />
            <select id="filter-bc-st" class="form-select">
              <option value="all" ${st === "all" ? "selected" : ""}>全ステータス</option>
              ${Object.entries(BC_STATUS)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${st === k ? "selected" : ""}>${esc(v.label)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="record-list">
            ${filtered
              .map((b) => {
                const meta = BC_STATUS[b.status] || BC_STATUS.draft
                const oRate =
                  Number(b.recipients) > 0
                    ? ((Number(b.opens) / Number(b.recipients)) * 100).toFixed(1)
                    : "0.0"
                const cRate =
                  Number(b.recipients) > 0
                    ? ((Number(b.clicks) / Number(b.recipients)) * 100).toFixed(1)
                    : "0.0"
                return `
                  <div class="record-item">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge ${meta.badge}">${esc(meta.label)}</span>
                        <span class="badge badge-info">${esc(b.targetTag)}</span>
                        <span class="record-meta">${esc(b.date)}</span>
                      </div>
                      <span class="record-meta">売上：<strong>${Number(b.salesYen || 0).toLocaleString()}円</strong></span>
                    </div>
                    <h3 class="record-name">${esc(b.subject)}</h3>
                    <div class="record-meta">
                      <span>配信：<strong>${Number(b.recipients).toLocaleString()}件</strong></span>
                      <span>開封：<strong>${oRate}%</strong></span>
                      <span>クリック：<strong>${cRate}%</strong></span>
                    </div>
                    ${b.memo ? `<p class="record-notes">${esc(b.memo)}</p>` : ""}
                    <div class="record-actions">
                      ${b.status !== "sent" ? `<button type="button" class="btn btn-sm btn-success" data-bc-sent="${esc(b.id)}">配信済にする</button>` : ""}
                      <button type="button" class="btn btn-sm btn-danger" data-bc-del="${esc(b.id)}">削除</button>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#bc-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.broadcasts.unshift({
        id: "bc-" + Date.now(),
        subject: root.querySelector("#bc-subject").value.trim(),
        targetTag: root.querySelector("#bc-tag").value.trim() || "全購読者",
        status: root.querySelector("#bc-status").value,
        date: root.querySelector("#bc-date").value || todayIso(),
        recipients: Number(root.querySelector("#bc-rec").value) || 0,
        opens: Number(root.querySelector("#bc-open").value) || 0,
        clicks: Number(root.querySelector("#bc-click").value) || 0,
        salesYen: Number(root.querySelector("#bc-sales").value) || 0,
        memo: root.querySelector("#bc-memo").value.trim(),
      })
      persistState()
      renderBroadcastsTab()
      showToast("ニュースレターを登録しました")
    })

    root.querySelector("#filter-bc-q")?.addEventListener("input", (e) => {
      state.filters.bcQuery = e.target.value
      renderBroadcastsTab()
    })
    root.querySelector("#filter-bc-st")?.addEventListener("change", (e) => {
      state.filters.bcStatus = e.target.value
      renderBroadcastsTab()
    })
    root.querySelectorAll("[data-bc-sent]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const b = state.broadcasts.find((x) => x.id === btn.getAttribute("data-bc-sent"))
        if (b) {
          b.status = "sent"
          persistState()
          renderBroadcastsTab()
          showToast("配信済へ更新しました")
        }
      })
    })
    root.querySelectorAll("[data-bc-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.broadcasts = state.broadcasts.filter((x) => x.id !== btn.getAttribute("data-bc-del"))
        persistState()
        renderBroadcastsTab()
        showToast("ニュースレターを削除しました")
      })
    })
  }

  function renderSequencesTab() {
    const root = document.getElementById("tab-sequences")
    if (!root) return

    const sorted = [...state.sequences].sort((a, b) => Number(a.dayOffset) - Number(b.dayOffset))

    root.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ ステップ配信（シーケンス）の追加</h2>
              <p class="card-subtitle">登録直後からの自動教育メールを「経過日数・件名・ゴール」で設計します。</p>
            </div>
          </div>
          <form id="sq-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="sq-series">シーケンス名</label>
                <input id="sq-series" class="form-input" required value="無料登録後7日間メール講座" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sq-day">登録からの経過日数（0＝即時）</label>
                <input type="number" id="sq-day" class="form-input" min="0" value="3" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="sq-subject">メール件名</label>
              <input id="sq-subject" class="form-input" required placeholder="例：読者から一番多かった質問に答えます" />
            </div>
            <div class="form-group">
              <label class="form-label" for="sq-goal">このステップのゴール</label>
              <input id="sq-goal" class="form-input" placeholder="例：記事クリック＆興味ありタグ付与" />
            </div>
            <div class="form-group">
              <label class="form-label" for="sq-outline">本文の骨子・CTAメモ</label>
              <textarea id="sq-outline" class="form-textarea" required placeholder="伝えるストーリーと誘導先リンクを記入"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">ステップを追加</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🧭 ステップ配信タイムライン（${sorted.length}通）</h2>
              <p class="card-subtitle">登録からの経過日数順に並べて、教育〜商品案内までの流れを俯瞰できます。</p>
            </div>
          </div>
          <div class="record-list">
            ${sorted
              .map(
                (s) => `
              <div class="record-item seq-step">
                <div class="record-top">
                  <div class="record-title-wrap">
                    <span class="badge badge-accent">${Number(s.dayOffset) === 0 ? "登録即時" : `${Number(s.dayOffset)}日後`}</span>
                    <span class="badge badge-info">${esc(s.series)}</span>
                    <span class="badge ${s.active ? "badge-success" : "badge-muted"}">${s.active ? "有効" : "停止"}</span>
                  </div>
                </div>
                <h3 class="record-name">${esc(s.subject)}</h3>
                <div class="record-meta">ゴール：<strong>${esc(s.goal || "—")}</strong></div>
                <p class="record-notes">${esc(s.bodyOutline)}</p>
                <div class="record-actions">
                  <button type="button" class="btn btn-sm" data-sq-toggle="${esc(s.id)}">${s.active ? "停止" : "有効化"}</button>
                  <button type="button" class="btn btn-sm btn-danger" data-sq-del="${esc(s.id)}">削除</button>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#sq-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.sequences.push({
        id: "sq-" + Date.now(),
        series: root.querySelector("#sq-series").value.trim() || "ステップ講座",
        dayOffset: Number(root.querySelector("#sq-day").value) || 0,
        subject: root.querySelector("#sq-subject").value.trim(),
        goal: root.querySelector("#sq-goal").value.trim(),
        bodyOutline: root.querySelector("#sq-outline").value.trim(),
        active: true,
      })
      persistState()
      renderSequencesTab()
      showToast("ステップ配信を追加しました")
    })
    root.querySelectorAll("[data-sq-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = state.sequences.find((x) => x.id === btn.getAttribute("data-sq-toggle"))
        if (s) {
          s.active = !s.active
          persistState()
          renderSequencesTab()
          showToast("ステップ状態を更新しました")
        }
      })
    })
    root.querySelectorAll("[data-sq-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sequences = state.sequences.filter((x) => x.id !== btn.getAttribute("data-sq-del"))
        persistState()
        renderSequencesTab()
        showToast("ステップを削除しました")
      })
    })
  }

  function renderSubscribersTab() {
    const root = document.getElementById("tab-subscribers")
    if (!root) return

    const q = state.filters.sbQuery.trim().toLowerCase()
    const eng = state.filters.sbEngage
    const filtered = state.subscribers.filter((s) => {
      if (eng !== "all" && s.engagement !== eng) return false
      if (
        q &&
        !`${s.name} ${s.email} ${s.tags} ${s.sourceForm} ${s.purchasedProduct}`
          .toLowerCase()
          .includes(q)
      )
        return false
      return true
    })

    const coldCount = state.subscribers.filter((s) => s.engagement === "cold").length

    root.innerHTML = `
      <div class="alert-box info">
        購読者数課金の節約ポイント：未開封続きの休眠読者（現在 <strong>${coldCount}名</strong>）を定期的に棚卸しすると、課金ランク上昇を防げます。
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ 購読者＆タグの登録</h2>
              <p class="card-subtitle">流入元フォーム・興味タグ・デジタル商品購入履歴を1人ずつ整理します。</p>
            </div>
          </div>
          <form id="sb-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="sb-name">読者名</label>
                <input id="sb-name" class="form-input" required placeholder="例：田中 美咲" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sb-email">メールアドレス</label>
                <input type="email" id="sb-email" class="form-input" required placeholder="tanaka@example.jp" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="sb-tags">付与タグ（カンマ区切り）</label>
              <input id="sb-tags" class="form-input" value="無料プレゼント登録" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="sb-source">流入フォーム・LP</label>
                <input id="sb-source" class="form-input" placeholder="例：ブログ記事下フォーム" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sb-eng">反応温度感</label>
                <select id="sb-eng" class="form-select">
                  <option value="hot">高反応（優良読者）</option>
                  <option value="warm" selected>通常購読</option>
                  <option value="cold">未開封続き</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="sb-prod">購入済デジタル商品・講座</label>
              <input id="sb-prod" class="form-input" placeholder="例：未購入／テンプレート集購入済" />
            </div>
            <button type="submit" class="btn btn-primary">購読者を登録</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🏷️ 購読者＆タグ一覧（${filtered.length}名）</h2>
              <p class="card-subtitle">タグ・購入商品・反応温度感で絞り込み、濃い読者だけに案内を出せます。</p>
            </div>
          </div>
          <div class="filter-bar">
            <input id="filter-sb-q" class="form-input" value="${esc(state.filters.sbQuery)}" placeholder="氏名・タグ・購入商品で検索..." />
            <select id="filter-sb-eng" class="form-select">
              <option value="all" ${eng === "all" ? "selected" : ""}>全温度感</option>
              ${Object.entries(ENGAGE_META)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${eng === k ? "selected" : ""}>${esc(v.label)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="record-list">
            ${filtered
              .map((s) => {
                const meta = ENGAGE_META[s.engagement] || ENGAGE_META.warm
                const tagBadges = String(s.tags || "")
                  .split(/[,、]+/)
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .map((t) => `<span class="badge badge-info">#${esc(t)}</span>`)
                  .join("")
                return `
                  <div class="record-item">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge ${meta.badge}">${esc(meta.label)}</span>
                        ${tagBadges}
                      </div>
                      <span class="record-meta">登録：${esc(s.joinedAt)}</span>
                    </div>
                    <h3 class="record-name">${esc(s.name)}（${esc(s.email)}）</h3>
                    <div class="record-meta">
                      <span>流入：<strong>${esc(s.sourceForm || "—")}</strong></span>
                      <span>購入商品：<strong>${esc(s.purchasedProduct || "未購入")}</strong></span>
                    </div>
                    <div class="record-actions">
                      <button type="button" class="btn btn-sm btn-danger" data-sb-del="${esc(s.id)}">削除</button>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#sb-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.subscribers.unshift({
        id: "sb-" + Date.now(),
        name: root.querySelector("#sb-name").value.trim(),
        email: root.querySelector("#sb-email").value.trim(),
        tags: root.querySelector("#sb-tags").value.trim(),
        sourceForm: root.querySelector("#sb-source").value.trim(),
        engagement: root.querySelector("#sb-eng").value,
        purchasedProduct: root.querySelector("#sb-prod").value.trim() || "未購入",
        joinedAt: todayIso(),
      })
      persistState()
      renderSubscribersTab()
      showToast("購読者台帳へ追加しました")
    })
    root.querySelector("#filter-sb-q")?.addEventListener("input", (e) => {
      state.filters.sbQuery = e.target.value
      renderSubscribersTab()
    })
    root.querySelector("#filter-sb-eng")?.addEventListener("change", (e) => {
      state.filters.sbEngage = e.target.value
      renderSubscribersTab()
    })
    root.querySelectorAll("[data-sb-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.subscribers = state.subscribers.filter(
          (x) => x.id !== btn.getAttribute("data-sb-del"),
        )
        persistState()
        renderSubscribersTab()
        showToast("購読者を削除しました")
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
              <p class="card-subtitle">ブラウザ履歴削除に備え、選んだPCフォルダへ毎回自動保存します。</p>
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
              <h2 class="card-title">📊 Excel対応CSV出力・購読者CSV取込</h2>
              <p class="card-subtitle">Kitや他ツールから移行した購読者リストのCSV一括取込・書き出しに対応。</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-csv-bc">配信履歴CSV出力</button>
            <button type="button" class="btn btn-accent" id="btn-csv-sb">購読者タグCSV出力</button>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="input-csv-sb">購読者CSVを取り込む（氏名,メール,タグ,流入フォーム,温度感,購入商品）</label>
            <input type="file" id="input-csv-sb" accept=".csv,text/csv" class="form-input" />
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">💾 JSONバックアップ出力・復元</h2>
              <p class="card-subtitle">配信履歴・ステップ設計・購読者台帳を1ファイルで保存・復元できます。</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-json-out">JSONバックアップ保存</button>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="input-json-in">JSONバックアップから復元</label>
            <input type="file" id="input-json-in" accept=".json,application/json" class="form-input" />
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔄 サンプル再投入・データ初期化</h2>
              <p class="card-subtitle">初期サンプルに戻すか、自社リスト用に空へリセットします。</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-warning" id="btn-reset-sample">サンプル再投入</button>
            <button type="button" class="btn btn-danger" id="btn-clear-all">全データを空にする</button>
          </div>
        </div>
      </div>
    `

    root.querySelector("#btn-data-connect")?.addEventListener("click", connectFolder)
    root.querySelector("#btn-data-reconnect")?.addEventListener("click", reconnectFolder)
    root.querySelector("#btn-data-disconnect")?.addEventListener("click", disconnectFolder)

    root.querySelector("#btn-csv-bc")?.addEventListener("click", () => {
      const h = [
        "配信日",
        "件名",
        "対象タグ",
        "ステータス",
        "配信数",
        "開封数",
        "クリック数",
        "売上円",
        "メモ",
      ]
      const rows = state.broadcasts.map((b) =>
        [
          b.date,
          b.subject,
          b.targetTag,
          b.status,
          b.recipients,
          b.opens,
          b.clicks,
          b.salesYen,
          b.memo,
        ]
          .map(csvEscape)
          .join(","),
      )
      downloadFile(
        `kit-daitai-broadcasts-${todayIso()}.csv`,
        "\uFEFF" + [h.join(","), ...rows].join("\r\n"),
        "text/csv;charset=utf-8",
      )
      showToast("配信履歴CSVを出力しました")
    })

    root.querySelector("#btn-csv-sb")?.addEventListener("click", () => {
      const h = ["氏名", "メール", "タグ", "流入フォーム", "温度感", "購入商品", "登録日"]
      const rows = state.subscribers.map((s) =>
        [s.name, s.email, s.tags, s.sourceForm, s.engagement, s.purchasedProduct, s.joinedAt]
          .map(csvEscape)
          .join(","),
      )
      downloadFile(
        `kit-daitai-subscribers-${todayIso()}.csv`,
        "\uFEFF" + [h.join(","), ...rows].join("\r\n"),
        "text/csv;charset=utf-8",
      )
      showToast("購読者タグCSVを出力しました")
    })

    root.querySelector("#input-csv-sb")?.addEventListener("change", (e) => {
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
          if (cols.length < 2 || !cols[0]?.trim()) continue
          state.subscribers.unshift({
            id: "sb-csv-" + Date.now() + "-" + i,
            name: cols[0].trim(),
            email: (cols[1] || "").trim(),
            tags: (cols[2] || "CSV取込").trim(),
            sourceForm: (cols[3] || "CSV取込").trim(),
            engagement: ENGAGE_META[cols[4]?.trim()] ? cols[4].trim() : "warm",
            purchasedProduct: (cols[5] || "未購入").trim(),
            joinedAt: todayIso(),
          })
          added++
        }
        persistState()
        renderDataTab()
        showToast(`CSVから${added}名の購読者を取り込みました`)
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    root.querySelector("#btn-json-out")?.addEventListener("click", () => {
      downloadFile(
        `kit-daitai-backup-${todayIso()}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを出力しました")
    })

    root.querySelector("#input-json-in")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"))
          if (!Array.isArray(parsed.broadcasts) || !Array.isArray(parsed.subscribers))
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
      state.broadcasts = []
      state.sequences = []
      state.subscribers = []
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
    if (tabId === "broadcasts") renderBroadcastsTab()
    else if (tabId === "sequences") renderSequencesTab()
    else if (tabId === "subscribers") renderSubscribersTab()
    else if (tabId === "data") renderDataTab()
  }

  function renderAll() {
    renderStorageBar()
    switchTab(state.activeTab || "broadcasts")
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab") || "broadcasts"))
  })

  renderAll()
  initFolderHandle()
})()
