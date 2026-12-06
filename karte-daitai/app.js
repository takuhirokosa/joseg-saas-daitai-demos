;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_karte_daitai_v1"
  const FS_DB_NAME = "karte-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "karte-daitai-data.json"

  const FORMAT_LABELS = {
    toast: "右下ポップアップ（トースト）",
    modal: "中央モーダル（離脱防止）",
    topbar: "上部お知らせバー",
  }

  const TRIGGER_LABELS = {
    delay: "滞在秒数で表示",
    scroll: "スクロール率で表示",
    exit: "離脱意図（カーソル上部移動）",
    repeat: "2回目以降の再訪問時",
  }

  function getTodayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function createSampleScenarios() {
    return [
      {
        id: "sc-1",
        name: "料金ページ30秒熟読ユーザー向け・無料相談ガイド",
        segment: "料金ページ熟読層",
        targetPath: "/pricing",
        triggerType: "delay",
        triggerValue: 30,
        format: "toast",
        accentColor: "#4338ca",
        headline: "プラン選びで迷われていませんか？",
        body: "自社規模に合う最安構成を3分で診断できるチェックシートを無料でお渡ししています。",
        ctaLabel: "無料診断シートを見る",
        ctaUrl: "/contact?from=pricing-toast",
        active: true,
        impressions: 3420,
        clicks: 246,
        conversions: 48,
      },
      {
        id: "sc-2",
        name: "初回LP訪問・スクロール50%到達時の導入事例ポップアップ",
        segment: "初回訪問（検索流入）",
        targetPath: "/lp/service",
        triggerType: "scroll",
        triggerValue: 50,
        format: "toast",
        accentColor: "#0f766e",
        headline: "同業種（社員10名規模）の削減事例あり",
        body: "月額固定費を半分以下に抑えた実際の導入ビフォー・アフター資料をすぐ閲覧できます。",
        ctaLabel: "導入事例PDFを読む",
        ctaUrl: "/cases?from=lp-scroll",
        active: true,
        impressions: 5810,
        clicks: 389,
        conversions: 71,
      },
      {
        id: "sc-3",
        name: "申込フォーム離脱防止・よくある質問モーダル",
        segment: "フォーム離脱検討層",
        targetPath: "/apply",
        triggerType: "exit",
        triggerValue: 0,
        format: "modal",
        accentColor: "#b45309",
        headline: "入力の途中ですか？1分で終わる簡易相談もあります",
        body: "項目入力が面倒な方は、メールアドレスだけの資料請求へ切り替えられます。",
        ctaLabel: "まずは資料だけ受け取る",
        ctaUrl: "/download?from=exit-modal",
        active: true,
        impressions: 1290,
        clicks: 162,
        conversions: 39,
      },
      {
        id: "sc-4",
        name: "2回目以降の再訪問者限定・オンライン個別相談バー",
        segment: "リピート比較検討層",
        targetPath: "/",
        triggerType: "repeat",
        triggerValue: 2,
        format: "topbar",
        accentColor: "#1d4ed8",
        headline: "再訪問ありがとうございます｜今月残り3枠の無料デモ相談を受付中",
        body: "気になっている画面をオンライン15分で実演します。",
        ctaLabel: "空き日程を見る",
        ctaUrl: "/reserve?from=repeat-bar",
        active: true,
        impressions: 2150,
        clicks: 141,
        conversions: 24,
      },
      {
        id: "sc-5",
        name: "休止中：GW限定キャンペーン上部告知バー",
        segment: "全訪問者",
        targetPath: "/",
        triggerType: "delay",
        triggerValue: 3,
        format: "topbar",
        accentColor: "#b91c1c",
        headline: "期間限定：初期セットアップ優待キャンペーン実施中",
        body: "対象期間中のお申し込みで初期費用を割引いたします。",
        ctaLabel: "詳細を確認",
        ctaUrl: "/campaign",
        active: false,
        impressions: 4100,
        clicks: 205,
        conversions: 19,
      },
    ]
  }

  function createSampleAbTests() {
    return [
      {
        id: "ab-1",
        title: "料金ページ接客：訴求文言（診断シート vs 無料見積り）",
        segment: "料金ページ熟読層",
        variantA: "3分でわかる最安構成診断シート",
        impA: 1700,
        cvA: 31,
        variantB: "今すぐ個別お見積りを依頼",
        impB: 1720,
        cvB: 17,
        status: "completed",
        memo: "心理的ハードルの低い『診断シート』の方がCVRが約1.8倍高かったためA案を本採用。",
      },
      {
        id: "ab-2",
        title: "LPスクロール50%：表示形式（右下トースト vs 中央モーダル）",
        segment: "初回訪問（検索流入）",
        variantA: "右下トースト（閲覧を邪魔しない）",
        impA: 2910,
        cvA: 42,
        variantB: "中央モーダル（全画面注目）",
        impB: 2900,
        cvB: 29,
        status: "completed",
        memo: "スマホ閲覧では中央モーダルの直帰が増えたため、右下トーストへ統一。",
      },
      {
        id: "ab-3",
        title: "再訪問バー：CTAボタン文言テスト",
        segment: "リピート比較検討層",
        variantA: "15分オンライン実演を見る",
        impA: 1080,
        cvA: 14,
        variantB: "導入相談を予約する",
        impB: 1070,
        cvB: 10,
        status: "running",
        memo: "引き続き計測中。2,000表示到達時点で確定予定。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "scenarios",
      scenarios: createSampleScenarios(),
      abTests: createSampleAbTests(),
      selectedScenarioId: "sc-1",
      filters: {
        query: "",
        status: "all",
        format: "all",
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
        scenarios: Array.isArray(parsed.scenarios) ? parsed.scenarios : base.scenarios,
        abTests: Array.isArray(parsed.abTests) ? parsed.abTests : base.abTests,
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
          if (parsed && Array.isArray(parsed.scenarios)) {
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

  function pct(part, total) {
    const t = Number(total) || 0
    if (t <= 0) return "0.0%"
    return `${((Number(part) / t) * 100).toFixed(1)}%`
  }

  function describeTrigger(s) {
    if (s.triggerType === "delay") return `滞在 ${Number(s.triggerValue) || 0}秒後`
    if (s.triggerType === "scroll") return `スクロール ${Number(s.triggerValue) || 50}%到達`
    if (s.triggerType === "exit") return "画面離脱意図を検知"
    if (s.triggerType === "repeat") return `${Number(s.triggerValue) || 2}回目以降の再訪問`
    return TRIGGER_LABELS[s.triggerType] || s.triggerType
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "コピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "コピーしました")
      } catch {
        showToast("コピーに失敗しました。")
      }
      document.body.removeChild(ta)
    }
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
    if (!fsSupported) return showToast("このブラウザはフォルダ自動保存に非対応です。")
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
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
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です`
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
    const cBtn = document.getElementById("btn-connect-folder")
    if (cBtn) cBtn.addEventListener("click", connectFolder)
    const rBtn = document.getElementById("btn-reconnect-folder")
    if (rBtn) rBtn.addEventListener("click", reconnectFolder)
    const dBtn = document.getElementById("btn-disconnect-folder")
    if (dBtn) dBtn.addEventListener("click", disconnectFolder)
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openScenarioModal(scenarioId) {
    const editing = scenarioId ? state.scenarios.find((s) => s.id === scenarioId) : null
    const s = editing || {
      id: "",
      name: "",
      segment: "初回訪問（検索流入）",
      targetPath: "/",
      triggerType: "delay",
      triggerValue: 15,
      format: "toast",
      accentColor: "#4338ca",
      headline: "",
      body: "",
      ctaLabel: "詳しく見る",
      ctaUrl: "/contact",
      active: true,
      impressions: 0,
      clicks: 0,
      conversions: 0,
    }

    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${editing ? "Web接客シナリオを編集" : "新しいWeb接客シナリオを作成"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="scenario-form">
          <div class="form-group">
            <label class="form-label" for="sc-name">シナリオ名 *</label>
            <input id="sc-name" class="form-input" required value="${escapeHtml(s.name)}" placeholder="例：料金ページ熟読者向け・無料診断ポップアップ" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sc-segment">対象セグメント *</label>
              <input id="sc-segment" class="form-input" required value="${escapeHtml(s.segment)}" placeholder="例：料金ページ熟読層" />
            </div>
            <div class="form-group">
              <label class="form-label" for="sc-path">対象ページURLパス</label>
              <input id="sc-path" class="form-input" value="${escapeHtml(s.targetPath)}" placeholder="例：/pricing" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sc-trigger">発動トリガー</label>
              <select id="sc-trigger" class="form-select">
                <option value="delay" ${s.triggerType === "delay" ? "selected" : ""}>滞在秒数で表示</option>
                <option value="scroll" ${s.triggerType === "scroll" ? "selected" : ""}>スクロール率（%）で表示</option>
                <option value="exit" ${s.triggerType === "exit" ? "selected" : ""}>離脱意図（カーソル上部移動）</option>
                <option value="repeat" ${s.triggerType === "repeat" ? "selected" : ""}>再訪問回数（回目以降）</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="sc-tval">条件の数値（秒 / % / 回数）</label>
              <input id="sc-tval" type="number" min="0" class="form-input" value="${Number(s.triggerValue) || 0}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sc-format">表示形式</label>
              <select id="sc-format" class="form-select">
                <option value="toast" ${s.format === "toast" ? "selected" : ""}>右下ポップアップ（トースト）</option>
                <option value="modal" ${s.format === "modal" ? "selected" : ""}>中央モーダル（離脱防止）</option>
                <option value="topbar" ${s.format === "topbar" ? "selected" : ""}>上部お知らせバー</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="sc-color">テーマカラー</label>
              <select id="sc-color" class="form-select">
                <option value="#4338ca" ${s.accentColor === "#4338ca" ? "selected" : ""}>インディゴ（標準）</option>
                <option value="#0f766e" ${s.accentColor === "#0f766e" ? "selected" : ""}>ティール（安心感）</option>
                <option value="#b45309" ${s.accentColor === "#b45309" ? "selected" : ""}>アンバー（注目・離脱防止）</option>
                <option value="#1d4ed8" ${s.accentColor === "#1d4ed8" ? "selected" : ""}>ブルー（法人向け）</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="sc-headline">見出しコピー *</label>
            <input id="sc-headline" class="form-input" required value="${escapeHtml(s.headline)}" placeholder="例：プラン選びでお困りですか？" />
          </div>
          <div class="form-group">
            <label class="form-label" for="sc-body">説明文</label>
            <textarea id="sc-body" class="form-textarea">${escapeHtml(s.body)}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sc-cta-label">ボタン文言</label>
              <input id="sc-cta-label" class="form-input" value="${escapeHtml(s.ctaLabel)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="sc-cta-url">遷移先URL</label>
              <input id="sc-cta-url" class="form-input" value="${escapeHtml(s.ctaUrl)}" />
            </div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "シナリオを登録"}</button>
          </div>
        </form>
      </div>
    `
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("scenario-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `sc-${Date.now()}`,
        name: document.getElementById("sc-name").value.trim(),
        segment: document.getElementById("sc-segment").value.trim(),
        targetPath: document.getElementById("sc-path").value.trim() || "/",
        triggerType: document.getElementById("sc-trigger").value,
        triggerValue: Math.max(0, Number(document.getElementById("sc-tval").value) || 0),
        format: document.getElementById("sc-format").value,
        accentColor: document.getElementById("sc-color").value,
        headline: document.getElementById("sc-headline").value.trim(),
        body: document.getElementById("sc-body").value.trim(),
        ctaLabel: document.getElementById("sc-cta-label").value.trim() || "詳しく見る",
        ctaUrl: document.getElementById("sc-cta-url").value.trim() || "#",
        active: editing ? editing.active : true,
        impressions: editing ? editing.impressions : 0,
        clicks: editing ? editing.clicks : 0,
        conversions: editing ? editing.conversions : 0,
      }
      if (!payload.name || !payload.headline) return
      if (editing) {
        state.scenarios = state.scenarios.map((x) => (x.id === editing.id ? payload : x))
        showToast("シナリオを更新しました")
      } else {
        state.scenarios.unshift(payload)
        state.selectedScenarioId = payload.id
        showToast("新しいWeb接客シナリオを登録しました")
      }
      closeModal()
      persistState()
      renderAll()
    })
  }

  function openAbModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">A/Bテスト検証ログを追加</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="ab-form">
          <div class="form-group">
            <label class="form-label" for="ab-title">検証テーマ *</label>
            <input id="ab-title" class="form-input" required placeholder="例：離脱モーダルの見出し文言テスト" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ab-seg">対象セグメント</label>
            <input id="ab-seg" class="form-input" value="料金ページ熟読層" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ab-va">A案ラベル *</label>
              <input id="ab-va" class="form-input" required placeholder="例：無料診断シート" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ab-vb">B案ラベル *</label>
              <input id="ab-vb" class="form-input" required placeholder="例：個別相談予約" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ab-impa">A案 表示数</label>
              <input id="ab-impa" type="number" min="0" class="form-input" value="1000" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ab-cva">A案 CV数</label>
              <input id="ab-cva" type="number" min="0" class="form-input" value="25" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ab-impb">B案 表示数</label>
              <input id="ab-impb" type="number" min="0" class="form-input" value="1000" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ab-cvb">B案 CV数</label>
              <input id="ab-cvb" type="number" min="0" class="form-input" value="18" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ab-memo">学び・改善メモ</label>
            <textarea id="ab-memo" class="form-textarea" placeholder="勝因や次の施策メモ"></textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">検証ログを登録</button>
          </div>
        </form>
      </div>
    `
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("ab-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const item = {
        id: `ab-${Date.now()}`,
        title: document.getElementById("ab-title").value.trim(),
        segment: document.getElementById("ab-seg").value.trim() || "全訪問者",
        variantA: document.getElementById("ab-va").value.trim(),
        impA: Math.max(0, Number(document.getElementById("ab-impa").value) || 0),
        cvA: Math.max(0, Number(document.getElementById("ab-cva").value) || 0),
        variantB: document.getElementById("ab-vb").value.trim(),
        impB: Math.max(0, Number(document.getElementById("ab-impb").value) || 0),
        cvB: Math.max(0, Number(document.getElementById("ab-cvb").value) || 0),
        status: "running",
        memo: document.getElementById("ab-memo").value.trim(),
      }
      if (!item.title || !item.variantA || !item.variantB) return
      state.abTests.unshift(item)
      closeModal()
      persistState()
      renderSegmentsTab()
      showToast("A/Bテスト検証ログを追加しました")
    })
  }

  function buildEmbedSnippet(s) {
    const safeTitle = JSON.stringify(s.headline)
    const safeBody = JSON.stringify(s.body)
    const safeCta = JSON.stringify(s.ctaLabel)
    const safeUrl = JSON.stringify(s.ctaUrl)
    const safePath = JSON.stringify(s.targetPath || "/")
    const safeColor = JSON.stringify(s.accentColor || "#4338ca")
    const val = Number(s.triggerValue) || 0

    let triggerCode = `setTimeout(showBanner, ${val * 1000});`
    if (s.triggerType === "scroll") {
      triggerCode = `window.addEventListener("scroll", function onSc() {
    var ratio = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight * 100;
    if (ratio >= ${val}) { window.removeEventListener("scroll", onSc); showBanner(); }
  });`
    } else if (s.triggerType === "exit") {
      triggerCode = `document.addEventListener("mouseout", function onEx(e) {
    if (e.clientY <= 0) { document.removeEventListener("mouseout", onEx); showBanner(); }
  });`
    } else if (s.triggerType === "repeat") {
      triggerCode = `var visits = Number(localStorage.getItem("cx_visits") || "0") + 1;
  localStorage.setItem("cx_visits", String(visits));
  if (visits >= ${Math.max(2, val)}) { setTimeout(showBanner, 1500); }`
    }

    return `<script>
/* 自社Web接客タグ（${s.name}）※sessionStorageで1セッション1回のみ表示 */
(function () {
  var key = "cx_shown_${s.id}";
  if (sessionStorage.getItem(key)) return;
  if (${safePath} !== "/" && location.pathname.indexOf(${safePath}) === -1) return;
  function showBanner() {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    var box = document.createElement("div");
    box.style.cssText = "${
      s.format === "topbar"
        ? `position:fixed;top:0;left:0;right:0;z-index:9999;background:${s.accentColor};color:#fff;padding:10px 16px;display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap;font-family:sans-serif;font-size:14px;`
        : s.format === "modal"
          ? `position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:sans-serif;`
          : `position:fixed;right:16px;bottom:16px;z-index:9999;max-width:320px;width:calc(100vw - 32px);background:#fff;border:2px solid ${s.accentColor};border-radius:10px;padding:14px;box-shadow:0 10px 24px rgba(0,0,0,.18);font-family:sans-serif;`
    }";
    var inner = document.createElement("div");
    ${s.format === "modal" ? `inner.style.cssText = "background:#fff;border-radius:12px;padding:20px;max-width:380px;width:100%;text-align:center;";` : ""}
    var h = document.createElement("div");
    h.style.cssText = "font-weight:700;margin-bottom:6px;";
    h.textContent = ${safeTitle};
    var p = document.createElement("div");
    p.style.cssText = "font-size:13px;margin-bottom:10px;opacity:.9;";
    p.textContent = ${safeBody};
    var a = document.createElement("a");
    a.href = ${safeUrl};
    a.textContent = ${safeCta};
    a.style.cssText = "display:inline-block;padding:7px 14px;border-radius:6px;background:" + ${safeColor} + ";color:#fff;font-weight:700;font-size:13px;text-decoration:none;margin-right:8px;";
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "閉じる";
    close.style.cssText = "border:1px solid #cbd5e1;background:#fff;color:#334155;padding:6px 10px;border-radius:6px;font-size:12px;cursor:pointer;";
    close.onclick = function () { box.remove(); };
    inner.append(h, p, a, close);
    box.appendChild(inner);
    document.body.appendChild(box);
  }
  ${triggerCode}
})();
</script>`
  }

  // Tab 1: Scenarios
  function renderScenariosTab() {
    const panel = document.getElementById("tab-scenarios")
    const activeScenarios = state.scenarios.filter((s) => s.active)
    const totalImp = state.scenarios.reduce((sum, s) => sum + (Number(s.impressions) || 0), 0)
    const totalClicks = state.scenarios.reduce((sum, s) => sum + (Number(s.clicks) || 0), 0)
    const totalCvs = state.scenarios.reduce((sum, s) => sum + (Number(s.conversions) || 0), 0)

    const q = (state.filters.query || "").trim().toLowerCase()
    const filtered = state.scenarios.filter((s) => {
      if (state.filters.status === "active" && !s.active) return false
      if (state.filters.status === "paused" && s.active) return false
      if (state.filters.format !== "all" && s.format !== state.filters.format) return false
      if (q) {
        const hay = `${s.name} ${s.segment} ${s.targetPath} ${s.headline}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働中シナリオ</div>
          <div class="kpi-value primary">${activeScenarios.length}本</div>
          <div class="kpi-sub">登録計 ${state.scenarios.length}本</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計表示回数（PV目安）</div>
          <div class="kpi-value">${totalImp.toLocaleString("ja-JP")}回</div>
          <div class="kpi-sub">UU従量課金なしで自社運用</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">全体クリック率（CTR）</div>
          <div class="kpi-value success">${pct(totalClicks, totalImp)}</div>
          <div class="kpi-sub">${totalClicks.toLocaleString("ja-JP")} クリック</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">全体成約率（CVR）</div>
          <div class="kpi-value warning">${pct(totalCvs, totalImp)}</div>
          <div class="kpi-sub">${totalCvs.toLocaleString("ja-JP")} 件の相談・資料請求</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Web接客シナリオ一覧（ターゲット×トリガー管理）</h2>
            <p class="card-subtitle">ページ閲覧・滞在秒数・スクロール・再訪問に応じた接客施策を一覧管理します</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-add-scenario">＋ 新規シナリオ作成</button>
          </div>
        </div>

        <div class="filter-bar">
          <input id="sc-search" class="form-input" placeholder="シナリオ名・セグメント・URLパスで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="sc-status-filter" class="form-select" aria-label="稼働状態">
            <option value="all" ${state.filters.status === "all" ? "selected" : ""}>全ステータス</option>
            <option value="active" ${state.filters.status === "active" ? "selected" : ""}>稼働中のみ</option>
            <option value="paused" ${state.filters.status === "paused" ? "selected" : ""}>休止中のみ</option>
          </select>
          <select id="sc-format-filter" class="form-select" aria-label="表示形式">
            <option value="all" ${state.filters.format === "all" ? "selected" : ""}>全表示形式</option>
            <option value="toast" ${state.filters.format === "toast" ? "selected" : ""}>右下ポップアップ</option>
            <option value="modal" ${state.filters.format === "modal" ? "selected" : ""}>中央モーダル</option>
            <option value="topbar" ${state.filters.format === "topbar" ? "selected" : ""}>上部お知らせバー</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する接客シナリオがありません</h3><p>新規シナリオを作成してみてください。</p></div>`
            : `<div class="record-list">
                ${filtered
                  .map((s) => {
                    const ctrNum =
                      s.impressions > 0 ? Math.min(100, (s.clicks / s.impressions) * 100 * 5) : 0
                    return `
                      <div class="record-item">
                        <div class="record-top">
                          <div class="record-title-wrap">
                            <span class="badge ${s.active ? "badge-success" : "badge-muted"}">${s.active ? "稼働中" : "休止中"}</span>
                            <span class="badge badge-primary">${escapeHtml(s.segment)}</span>
                            <span class="badge badge-accent">${FORMAT_LABELS[s.format] || s.format}</span>
                            <h3 class="record-name">${escapeHtml(s.name)}</h3>
                          </div>
                        </div>
                        <div class="record-meta">
                          <span>対象URL：<strong>${escapeHtml(s.targetPath)}</strong></span>
                          <span>トリガー：<strong>${escapeHtml(describeTrigger(s))}</strong></span>
                          <span>表示：<strong>${Number(s.impressions).toLocaleString("ja-JP")}回</strong></span>
                          <span>CTR：<strong>${pct(s.clicks, s.impressions)}</strong></span>
                          <span>CV：<strong>${Number(s.conversions)}件（${pct(s.conversions, s.impressions)}）</strong></span>
                        </div>
                        <div class="bar-track" aria-label="クリック率目安バー">
                          <div class="bar-fill ${s.active ? "success" : ""}" style="width:${ctrNum.toFixed(1)}%;"></div>
                        </div>
                        <p class="record-notes"><strong>表示コピー：</strong>${escapeHtml(s.headline)} ／ CTA「${escapeHtml(s.ctaLabel)}」</p>
                        <div class="record-actions">
                          <button type="button" class="btn btn-sm" data-toggle-active="${escapeHtml(s.id)}">${s.active ? "⏸ 休止にする" : "▶ 稼働にする"}</button>
                          <button type="button" class="btn btn-primary btn-sm" data-open-preview="${escapeHtml(s.id)}">✨ プレビュー＆タグ発行</button>
                          <button type="button" class="btn btn-sm" data-edit-sc="${escapeHtml(s.id)}">編集</button>
                          <button type="button" class="btn btn-danger btn-sm" data-del-sc="${escapeHtml(s.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document
      .getElementById("btn-add-scenario")
      .addEventListener("click", () => openScenarioModal(null))
    document.getElementById("sc-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderScenariosTab()
    })
    document.getElementById("sc-status-filter").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderScenariosTab()
    })
    document.getElementById("sc-format-filter").addEventListener("change", (e) => {
      state.filters.format = e.target.value
      renderScenariosTab()
    })

    panel.querySelectorAll("[data-toggle-active]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sc = state.scenarios.find((x) => x.id === btn.getAttribute("data-toggle-active"))
        if (!sc) return
        sc.active = !sc.active
        persistState()
        renderScenariosTab()
        showToast(sc.active ? "シナリオを稼働中にしました" : "シナリオを休止にしました")
      })
    })
    panel.querySelectorAll("[data-open-preview]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedScenarioId = btn.getAttribute("data-open-preview")
        switchTab("preview")
      })
    })
    panel.querySelectorAll("[data-edit-sc]").forEach((btn) => {
      btn.addEventListener("click", () => openScenarioModal(btn.getAttribute("data-edit-sc")))
    })
    panel.querySelectorAll("[data-del-sc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("この接客シナリオを削除しますか？")) return
        const id = btn.getAttribute("data-del-sc")
        state.scenarios = state.scenarios.filter((x) => x.id !== id)
        if (state.selectedScenarioId === id) {
          state.selectedScenarioId = state.scenarios[0] ? state.scenarios[0].id : ""
        }
        persistState()
        renderAll()
        showToast("シナリオを削除しました")
      })
    })
  }

  // Tab 2: Live Preview & Embed Tag
  function renderPreviewTab() {
    const panel = document.getElementById("tab-preview")
    if (state.scenarios.length === 0) {
      panel.innerHTML = `<div class="card"><div class="empty-state"><h3>シナリオがまだありません</h3><p>まず「接客シナリオ一覧」からシナリオを作成してください。</p></div></div>`
      return
    }
    const s = state.scenarios.find((x) => x.id === state.selectedScenarioId) || state.scenarios[0]
    state.selectedScenarioId = s.id
    const snippet = buildEmbedSnippet(s)

    let widgetHtml = ""
    if (s.format === "topbar") {
      widgetHtml = `
        <div class="cx-widget-topbar" style="background:${escapeHtml(s.accentColor)};">
          <span><strong>${escapeHtml(s.headline)}</strong> — ${escapeHtml(s.body)}</span>
          <span class="cx-widget-cta" style="background:#ffffff;color:${escapeHtml(s.accentColor)};">${escapeHtml(s.ctaLabel)}</span>
        </div>
        <div class="mock-page-body">
          <div class="mock-skel-title"></div>
          <div class="mock-skel-line"></div>
          <div class="mock-skel-line short"></div>
          <div class="mock-skel-line"></div>
        </div>
      `
    } else if (s.format === "modal") {
      widgetHtml = `
        <div class="mock-page-body" style="background:rgba(15,23,42,0.45);">
          <div class="cx-widget-modal" style="border-color:${escapeHtml(s.accentColor)};">
            <div class="cx-widget-title">${escapeHtml(s.headline)}</div>
            <div class="cx-widget-body">${escapeHtml(s.body)}</div>
            <span class="cx-widget-cta" style="background:${escapeHtml(s.accentColor)};">${escapeHtml(s.ctaLabel)}</span>
          </div>
        </div>
      `
    } else {
      widgetHtml = `
        <div class="mock-page-body">
          <div class="mock-skel-title"></div>
          <div class="mock-skel-line"></div>
          <div class="mock-skel-line short"></div>
          <div class="cx-widget-toast" style="border-color:${escapeHtml(s.accentColor)};">
            <div class="cx-widget-title">${escapeHtml(s.headline)}</div>
            <div class="cx-widget-body">${escapeHtml(s.body)}</div>
            <span class="cx-widget-cta" style="background:${escapeHtml(s.accentColor)};">${escapeHtml(s.ctaLabel)}</span>
          </div>
        </div>
      `
    }

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">接客ウィジェット実寸プレビュー</h2>
              <p class="card-subtitle">自社サイトに表示される見た目をその場で確認できます</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="prev-sc-select">プレビューするシナリオ</label>
            <select id="prev-sc-select" class="form-select">
              ${state.scenarios
                .map(
                  (x) =>
                    `<option value="${escapeHtml(x.id)}" ${x.id === s.id ? "selected" : ""}>${escapeHtml(x.name)}</option>`,
                )
                .join("")}
            </select>
          </div>

          <div class="record-meta" style="margin-bottom:10px;">
            <span>形式：<strong>${FORMAT_LABELS[s.format] || s.format}</strong></span>
            <span>条件：<strong>${escapeHtml(describeTrigger(s))}</strong></span>
            <span>URL：<strong>${escapeHtml(s.targetPath)}</strong></span>
          </div>

          <div class="mock-stage">
            <div class="mock-browser-bar">https://your-company-site.example.jp${escapeHtml(s.targetPath)}</div>
            ${widgetHtml}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">自社サイト埋込用・軽量JavaScriptタグ</h2>
              <p class="card-subtitle">外部SaaS依存ゼロ。WordPress・LP・UTAGE等のbody末尾に貼るだけで動きます</p>
            </div>
          </div>

          <textarea id="embed-code-box" class="code-block" readonly>${escapeHtml(snippet)}</textarea>

          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary" id="btn-copy-embed">📋 埋込タグをコピー</button>
            <button type="button" class="btn btn-sm" id="btn-edit-selected-sc">このシナリオを編集</button>
          </div>
          <p class="form-hint">※ 同一セッション内の再表示を自動で抑止する軽量設計です。本番反映前にテストページで表示崩れをご確認ください。</p>
        </div>
      </div>
    `

    document.getElementById("prev-sc-select").addEventListener("change", (e) => {
      state.selectedScenarioId = e.target.value
      persistState()
      renderPreviewTab()
    })
    document.getElementById("btn-copy-embed").addEventListener("click", () => {
      copyToClipboard(snippet, "自社サイト埋込用JavaScriptタグをコピーしました")
    })
    document.getElementById("btn-edit-selected-sc").addEventListener("click", () => {
      openScenarioModal(s.id)
    })
  }

  // Tab 3: Segments & A/B Tests
  function renderSegmentsTab() {
    const panel = document.getElementById("tab-segments")
    const segMap = new Map()
    state.scenarios.forEach((s) => {
      const cur = segMap.get(s.segment) || { name: s.segment, count: 0, imp: 0, cv: 0 }
      cur.count += 1
      cur.imp += Number(s.impressions) || 0
      cur.cv += Number(s.conversions) || 0
      segMap.set(s.segment, cur)
    })
    const segments = [...segMap.values()]

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">セグメント別パフォーマンス一覧</h2>
            <p class="card-subtitle">「誰に効いているか」をセグメント単位で集計します</p>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>顧客セグメント</th>
                <th class="text-right">施策数</th>
                <th class="text-right">累計表示数</th>
                <th class="text-right">累計CV数</th>
                <th class="text-right">平均CVR</th>
              </tr>
            </thead>
            <tbody>
              ${segments
                .map(
                  (seg) => `
                <tr>
                  <td><strong>${escapeHtml(seg.name)}</strong></td>
                  <td class="text-right">${seg.count}本</td>
                  <td class="text-right">${seg.imp.toLocaleString("ja-JP")}回</td>
                  <td class="text-right"><strong>${seg.cv}件</strong></td>
                  <td class="text-right"><span class="badge badge-primary">${pct(seg.cv, seg.imp)}</span></td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">A/Bテスト効果検証ログ（${state.abTests.length}件）</h2>
            <p class="card-subtitle">訴求コピーや表示形式の勝ちパターンを自社ナレッジとして蓄積します</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-ab">＋ A/B検証ログを追加</button>
          </div>
        </div>

        ${
          state.abTests.length === 0
            ? `<div class="empty-state"><h3>検証ログがありません</h3></div>`
            : `<div class="record-list">
                ${state.abTests
                  .map((ab) => {
                    const rateA = ab.impA > 0 ? ab.cvA / ab.impA : 0
                    const rateB = ab.impB > 0 ? ab.cvB / ab.impB : 0
                    const winner =
                      rateA > rateB ? "A案リード" : rateB > rateA ? "B案リード" : "同率"
                    return `
                      <div class="record-item">
                        <div class="record-top">
                          <div class="record-title-wrap">
                            <span class="badge ${ab.status === "completed" ? "badge-success" : "badge-warning"}">${ab.status === "completed" ? "検証完了" : "計測中"}</span>
                            <span class="badge badge-primary">${escapeHtml(ab.segment)}</span>
                            <span class="badge badge-accent">${winner}</span>
                            <h3 class="record-name">${escapeHtml(ab.title)}</h3>
                          </div>
                        </div>
                        <div class="record-meta">
                          <span>A案「${escapeHtml(ab.variantA)}」：<strong>${pct(ab.cvA, ab.impA)}</strong>（${ab.cvA}/${ab.impA}）</span>
                          <span>B案「${escapeHtml(ab.variantB)}」：<strong>${pct(ab.cvB, ab.impB)}</strong>（${ab.cvB}/${ab.impB}）</span>
                        </div>
                        ${ab.memo ? `<p class="record-notes">${escapeHtml(ab.memo)}</p>` : ""}
                        <div class="record-actions">
                          <button type="button" class="btn btn-sm" data-toggle-ab="${escapeHtml(ab.id)}">${ab.status === "completed" ? "計測中に戻す" : "検証完了にする"}</button>
                          <button type="button" class="btn btn-danger btn-sm" data-del-ab="${escapeHtml(ab.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-ab").addEventListener("click", openAbModal)
    panel.querySelectorAll("[data-toggle-ab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ab = state.abTests.find((x) => x.id === btn.getAttribute("data-toggle-ab"))
        if (!ab) return
        ab.status = ab.status === "completed" ? "running" : "completed"
        persistState()
        renderSegmentsTab()
        showToast("検証ステータスを更新しました")
      })
    })
    panel.querySelectorAll("[data-del-ab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("このA/B検証ログを削除しますか？")) return
        const id = btn.getAttribute("data-del-ab")
        state.abTests = state.abTests.filter((x) => x.id !== id)
        persistState()
        renderSegmentsTab()
        showToast("検証ログを削除しました")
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
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザではブラウザ内保存（localStorage）が使われます。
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
            Web接客シナリオ一覧やA/Bテスト検証ログをExcel対応のUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-sc-csv">接客シナリオCSV</button>
            <button type="button" class="btn btn-sm" id="btn-export-ab-csv">A/Bテスト検証CSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            全シナリオ設定とA/BテストログをまとめてJSON形式で保存・復元できます。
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
            中小企業のLP・料金ページ向けサンプル（シナリオ5本・A/B検証3件）を復元するか、全データを0件へ初期化します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプルを復元</button>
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

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-sc-csv").addEventListener("click", () => {
      const headers = [
        "シナリオ名",
        "状態",
        "セグメント",
        "対象URL",
        "発動条件",
        "表示形式",
        "見出し",
        "CTA文言",
        "表示回数",
        "クリック数",
        "CV数",
      ]
      const rows = state.scenarios.map((s) => [
        s.name,
        s.active ? "稼働中" : "休止中",
        s.segment,
        s.targetPath,
        describeTrigger(s),
        FORMAT_LABELS[s.format] || s.format,
        s.headline,
        s.ctaLabel,
        s.impressions,
        s.clicks,
        s.conversions,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`karte-scenarios-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("接客シナリオCSVをダウンロードしました")
    })

    document.getElementById("btn-export-ab-csv").addEventListener("click", () => {
      const headers = [
        "検証テーマ",
        "セグメント",
        "A案",
        "A表示",
        "A_CV",
        "B案",
        "B表示",
        "B_CV",
        "状態",
        "メモ",
      ]
      const rows = state.abTests.map((a) => [
        a.title,
        a.segment,
        a.variantA,
        a.impA,
        a.cvA,
        a.variantB,
        a.impB,
        a.cvB,
        a.status === "completed" ? "完了" : "計測中",
        a.memo,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`karte-abtests-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("A/Bテスト検証CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(
        `karte-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.scenarios)) {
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
      if (!window.confirm("現在のデータをサンプルで上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("全シナリオと検証ログを0件に初期化しますか？この操作は元に戻せません。"))
        return
      state.scenarios = []
      state.abTests = []
      state.selectedScenarioId = ""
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
    if (tabName === "scenarios") renderScenariosTab()
    if (tabName === "preview") renderPreviewTab()
    if (tabName === "segments") renderSegmentsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderScenariosTab()
    renderPreviewTab()
    renderSegmentsTab()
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
