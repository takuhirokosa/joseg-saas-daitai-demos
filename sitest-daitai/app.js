;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_sitest_daitai_v1"
  const FS_DB_NAME = "sitest-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "sitest-daitai-data.json"

  const TASK_STATUS_META = {
    planned: { label: "施策予定", badgeClass: "badge-muted" },
    testing: { label: "A/B検証中", badgeClass: "badge-info" },
    deployed: { label: "本番反映済", badgeClass: "badge-success" },
    hold: { label: "保留・見送り", badgeClass: "badge-warning" },
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function num(val) {
    const n = Number(val)
    return Number.isFinite(n) ? n : 0
  }

  function pct(part, total) {
    if (!total || total <= 0) return 0
    return (part / total) * 100
  }

  function fmtInt(n) {
    return Math.round(num(n)).toLocaleString("ja-JP")
  }

  function fmtPct(n, d = 1) {
    return `${num(n).toFixed(d)}%`
  }

  function createSampleData() {
    const today = todayIso()
    return {
      version: 1,
      updatedAt: today,
      selectedFormId: "fm-1",
      selectedDevice: "all",
      roiConfig: {
        monthlyVisitors: 6000,
        currentCvr: 1.8,
        targetCvr: 2.5,
        dealValueYen: 120000,
        closeRatePct: 25,
      },
      forms: [
        {
          id: "fm-1",
          name: "無料相談・個別見積もりフォーム（主力LP）",
          url: "https://example.co.jp/contact",
          visits: 1840,
          completions: 239,
          updatedAt: today,
        },
        {
          id: "fm-2",
          name: "3分でわかるサービス資料請求フォーム",
          url: "https://example.co.jp/download",
          visits: 1250,
          completions: 356,
          updatedAt: today,
        },
      ],
      efoFields: [
        {
          id: "ef-1",
          formId: "fm-1",
          order: 1,
          label: "会社名・屋号",
          required: true,
          reached: 1840,
          errors: 42,
          dropouts: 95,
          hint: "個人事業主が『会社名』で迷うため『会社名（個人の場合は屋号）』へ文言変更予定。",
        },
        {
          id: "ef-2",
          formId: "fm-1",
          order: 2,
          label: "お名前（姓・名 分割）",
          required: true,
          reached: 1745,
          errors: 68,
          dropouts: 118,
          hint: "SPで姓・名＋フリガナの4枠が煩雑。1枠の『お名前』へ統合すると離脱減。",
        },
        {
          id: "ef-3",
          formId: "fm-1",
          order: 3,
          label: "メールアドレス",
          required: true,
          reached: 1627,
          errors: 134,
          dropouts: 146,
          hint: "確認用メールの2回入力＋全角エラーが多発。半角自動変換と確認欄廃止が有効。",
        },
        {
          id: "ef-4",
          formId: "fm-1",
          order: 4,
          label: "電話番号（ハイフン必須）",
          required: true,
          reached: 1481,
          errors: 312,
          dropouts: 468,
          hint: "最大の離脱ボトルネック！営業電話への警戒感とハイフン有無エラーが集中。任意化を最優先。",
        },
        {
          id: "ef-5",
          formId: "fm-1",
          order: 5,
          label: "郵便番号・住所",
          required: true,
          reached: 1013,
          errors: 148,
          dropouts: 294,
          hint: "オンライン相談なのに住所が必須になっている。項目自体の削除で大幅改善見込み。",
        },
        {
          id: "ef-6",
          formId: "fm-1",
          order: 6,
          label: "ご相談内容（自由記述）",
          required: true,
          reached: 719,
          errors: 89,
          dropouts: 312,
          hint: "何を書けばよいか分からず離脱。チェックボックス選択式＋任意メモへ変更推奨。",
        },
        {
          id: "ef-7",
          formId: "fm-1",
          order: 7,
          label: "個人情報同意＆送信ボタン",
          required: true,
          reached: 407,
          errors: 54,
          dropouts: 168,
          hint: "送信確認画面への遷移でさらに脱落。1画面完結＋リアルタイム入力チェックが有効。",
        },
        {
          id: "ef-8",
          formId: "fm-2",
          order: 1,
          label: "会社名・お名前",
          required: true,
          reached: 1250,
          errors: 24,
          dropouts: 142,
          hint: "シンプルで入力率良好。",
        },
        {
          id: "ef-9",
          formId: "fm-2",
          order: 2,
          label: "会社メールアドレス",
          required: true,
          reached: 1108,
          errors: 186,
          dropouts: 348,
          hint: "Gmail不可バリデーションで個人事業主・社長層が弾かれている。",
        },
        {
          id: "ef-10",
          formId: "fm-2",
          order: 3,
          label: "電話番号（必須）",
          required: true,
          reached: 760,
          errors: 112,
          dropouts: 404,
          hint: "資料DLだけで電話番号必須は重すぎる。任意化で完了率倍増の余地あり。",
        },
      ],
      lpoAreas: [
        {
          id: "lp-a1",
          pageName: "主力サービスLP",
          device: "SP",
          sectionName: "01. ファーストビュー",
          scrollReach: 100,
          attentionSec: 7.4,
          ctaClickRate: 2.1,
          memo: "SPではキャッチが3行に折り返され、ボタンが初期画面の下に隠れている。",
        },
        {
          id: "lp-a2",
          pageName: "主力サービスLP",
          device: "PC",
          sectionName: "01. ファーストビュー",
          scrollReach: 100,
          attentionSec: 11.2,
          ctaClickRate: 4.6,
          memo: "PCは1画面に収まりCTAクリック率良好。",
        },
        {
          id: "lp-a3",
          pageName: "主力サービスLP",
          device: "SP",
          sectionName: "02. 導入実績・比較表",
          scrollReach: 64,
          attentionSec: 19.5,
          ctaClickRate: 3.4,
          memo: "横長テーブルがSPで読みづらく、カード型へ変える必要あり。",
        },
        {
          id: "lp-a4",
          pageName: "主力サービスLP",
          device: "PC",
          sectionName: "02. 導入実績・比較表",
          scrollReach: 78,
          attentionSec: 24.8,
          ctaClickRate: 5.1,
          memo: "比較表での熟読が非常に長い。直下に資料DLボタンを置くと反応増。",
        },
        {
          id: "lp-a5",
          pageName: "主力サービスLP",
          device: "SP",
          sectionName: "03. 料金プラン＆申込導線",
          scrollReach: 38,
          attentionSec: 22.1,
          ctaClickRate: 1.9,
          memo: "到達した人の38%のうち多くが料金の税込表記を探して上下スクロールしている。",
        },
        {
          id: "lp-a6",
          pageName: "主力サービスLP",
          device: "PC",
          sectionName: "03. 料金プラン＆申込導線",
          scrollReach: 56,
          attentionSec: 27.3,
          ctaClickRate: 4.8,
          memo: "PCのフォーム到達は安定。SPとの差（38% vs 56%）を埋めるのが最優先。",
        },
      ],
      tasks: [
        {
          id: "tk-1",
          title: "相談フォームの「電話番号・住所」を任意化＋項目を7→4へ削減",
          target: "無料相談・個別見積もりフォーム",
          status: "testing",
          beforeCvr: 13.0,
          afterCvr: 22.4,
          priority: "最優先（高インパクト）",
          memo: "EFO離脱の約5割を占める2項目を削除・任意化。テスト開始1週間で完了率が大幅改善中。",
        },
        {
          id: "tk-2",
          title: "SPファーストビューの高さを圧縮し、CTAボタンを初期表示枠内へ収める",
          target: "主力サービスLP（SP）",
          status: "deployed",
          beforeCvr: 1.6,
          afterCvr: 2.3,
          priority: "高",
          memo: "SP直帰率が11ポイント改善。追従フッターCTAと併用して安定稼働中。",
        },
        {
          id: "tk-3",
          title: "リアルタイム入力バリデーション＆半角自動変換（軽量JS）をフォームに導入",
          target: "全フォーム共通",
          status: "planned",
          beforeCvr: 18.0,
          afterCvr: 23.0,
          priority: "中",
          memo: "全角メール・ハイフンエラーによる送信やり直し離脱をゼロにする施策。",
        },
      ],
    }
  }

  let state = createSampleData()
  let activeTab = "efo"
  let dirHandle = null
  let fsConnected = false
  let fsNeedsReconnect = false
  let lastSavedTime = ""

  // IndexedDB helpers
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

  async function saveDirHandle(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadDirHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function clearDirHandle() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => resolve()
      })
    } catch (_) {}
  }

  async function writeToDisk() {
    if (!dirHandle || !fsConnected) return
    try {
      const fh = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
      const w = await fh.createWritable()
      await w.write(JSON.stringify(state, null, 2))
      await w.close()
      lastSavedTime = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch (_) {
      fsConnected = false
      fsNeedsReconnect = true
    }
  }

  function persistState() {
    state.updatedAt = todayIso()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (_) {}
    writeToDisk().then(() => renderStorageBar())
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.forms)) {
        state = {
          ...createSampleData(),
          ...parsed,
        }
      }
    } catch (_) {}
  }

  async function initFolderHandle() {
    if (!("showDirectoryPicker" in window)) return
    try {
      const saved = await loadDirHandle()
      if (!saved) return
      dirHandle = saved
      const perm = await saved.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        fsNeedsReconnect = false
        try {
          const fh = await saved.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.forms)) {
            state = { ...createSampleData(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch (_) {}
      } else {
        fsConnected = false
        fsNeedsReconnect = true
      }
      renderStorageBar()
    } catch (_) {}
  }

  async function pickFolder() {
    if (!("showDirectoryPicker" in window)) {
      showToast("PCフォルダ自動保存はPC版Chrome／Edgeでご利用いただけます")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      fsConnected = true
      fsNeedsReconnect = false
      await saveDirHandle(handle)
      await writeToDisk()
      renderStorageBar()
      showToast(`フォルダ「${handle.name}」への自動保存を設定しました`)
    } catch (_) {}
  }

  async function reconnectFolder() {
    if (!dirHandle) return pickFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        fsNeedsReconnect = false
        await writeToDisk()
        renderStorageBar()
        showToast("PCフォルダ自動保存を再接続しました")
      }
    } catch (_) {}
  }

  async function disconnectFolder() {
    dirHandle = null
    fsConnected = false
    fsNeedsReconnect = false
    await clearDirHandle()
    renderStorageBar()
    showToast("PCフォルダ連携を解除しました")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function toCsvCell(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }

  function parseCsvRows(text) {
    const clean = String(text || "").replace(/^\uFEFF/, "")
    const rows = []
    let cur = []
    let cell = ""
    let inQuotes = false
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i]
      if (inQuotes) {
        if (ch === '"' && clean[i + 1] === '"') {
          cell += '"'
          i++
        } else if (ch === '"') {
          inQuotes = false
        } else {
          cell += ch
        }
      } else if (ch === '"') {
        inQuotes = true
      } else if (ch === ",") {
        cur.push(cell)
        cell = ""
      } else if (ch === "\n") {
        cur.push(cell.replace(/\r$/, ""))
        if (cur.some((v) => v.trim() !== "")) rows.push(cur)
        cur = []
        cell = ""
      } else {
        cell += ch
      }
    }
    if (cell.length > 0 || cur.length > 0) {
      cur.push(cell.replace(/\r$/, ""))
      if (cur.some((v) => v.trim() !== "")) rows.push(cur)
    }
    return rows
  }

  function exportEfoCsv() {
    const header = [
      "フォーム名",
      "順番",
      "項目名",
      "必須",
      "到達数",
      "エラー数",
      "離脱数",
      "離脱率(%)",
      "改善メモ",
    ]
    const rows = state.efoFields.map((f) => {
      const form = state.forms.find((x) => x.id === f.formId)
      return [
        form ? form.name : "",
        f.order,
        f.label,
        f.required ? "必須" : "任意",
        f.reached,
        f.errors,
        f.dropouts,
        pct(f.dropouts, f.reached).toFixed(1),
        f.hint,
      ]
        .map(toCsvCell)
        .join(",")
    })
    downloadBlob(
      `sitest-efo-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    )
    showToast("EFOフォーム離脱分析CSVを出力しました")
  }

  function exportLpoCsv() {
    const header = [
      "LP名",
      "デバイス",
      "エリア名",
      "到達率(%)",
      "熟読秒数",
      "CTAクリック率(%)",
      "メモ",
    ]
    const rows = state.lpoAreas.map((a) =>
      [a.pageName, a.device, a.sectionName, a.scrollReach, a.attentionSec, a.ctaClickRate, a.memo]
        .map(toCsvCell)
        .join(","),
    )
    downloadBlob(
      `sitest-lpo-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    )
    showToast("LPエリア分析CSVを出力しました")
  }

  function exportTasksCsv() {
    const header = [
      "施策名",
      "対象",
      "ステータス",
      "Before CVR(%)",
      "After CVR(%)",
      "優先度",
      "メモ",
    ]
    const rows = state.tasks.map((t) =>
      [
        t.title,
        t.target,
        (TASK_STATUS_META[t.status] || {}).label || t.status,
        t.beforeCvr,
        t.afterCvr,
        t.priority,
        t.memo,
      ]
        .map(toCsvCell)
        .join(","),
    )
    downloadBlob(
      `sitest-tasks-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    )
    showToast("LPO改善タスクCSVを出力しました")
  }

  function importEfoCsv(text) {
    const rows = parseCsvRows(text)
    if (rows.length < 2) {
      showToast("CSVにデータ行が見つかりません")
      return
    }
    let added = 0
    for (let i = 1; i < rows.length; i++) {
      const [formName, order, label, reqStr, reached, errors, dropouts, _rate, hint] = rows[i]
      if (!label) continue
      let form = state.forms.find((x) => x.name === formName) || state.forms[0]
      if (!form) {
        form = {
          id: uid("fm"),
          name: formName || "CSV取込フォーム",
          url: "",
          visits: num(reached) || 1000,
          completions: 150,
          updatedAt: todayIso(),
        }
        state.forms.push(form)
        state.selectedFormId = form.id
      }
      state.efoFields.push({
        id: uid("ef"),
        formId: form.id,
        order: num(order) || i,
        label: label.trim(),
        required: reqStr !== "任意",
        reached: num(reached),
        errors: num(errors),
        dropouts: num(dropouts),
        hint: (hint || "").trim(),
      })
      added++
    }
    persistState()
    renderAll()
    showToast(`CSVから ${added} 件のEFO項目を取り込みました`)
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.className = "storage-bar"
    let dotClass = "storage-dot"
    let label =
      "ブラウザ内保存（localStorage）で動作中｜PC版Chrome／Edgeなら指定フォルダへ自動保存できます"
    let actions = `<button type="button" class="btn btn-sm" id="btn-bar-pick">📁 PCフォルダへ自動保存を設定</button>`

    if (fsConnected && dirHandle) {
      bar.classList.add("is-connected")
      dotClass = "storage-dot connected"
      label = `PCフォルダ「${esc(dirHandle.name)}」へ自動保存中（${SAVE_FILENAME}${lastSavedTime ? `・最終 ${lastSavedTime}` : ""}）`
      actions = `<button type="button" class="btn btn-sm" id="btn-bar-disconnect">連携解除</button>`
    } else if (fsNeedsReconnect && dirHandle) {
      bar.classList.add("is-reconnect")
      dotClass = "storage-dot reconnect"
      label = `前回フォルダ「${esc(dirHandle.name)}」の再許可が必要です`
      actions = `<button type="button" class="btn btn-sm btn-primary" id="btn-bar-reconnect">🔄 フォルダ再接続</button>`
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status"><span class="${dotClass}"></span><span>${label}</span></div>
        <div class="filter-group">${actions}</div>
      </div>
    `
    const pickBtn = document.getElementById("btn-bar-pick")
    if (pickBtn) pickBtn.onclick = pickFolder
    const recBtn = document.getElementById("btn-bar-reconnect")
    if (recBtn) recBtn.onclick = reconnectFolder
    const disBtn = document.getElementById("btn-bar-disconnect")
    if (disBtn) disBtn.onclick = disconnectFolder
  }

  function openModal(title, bodyHtml, onMount) {
    const root = document.getElementById("modal-root")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${esc(title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <div id="modal-body">${bodyHtml}</div>
      </div>
    `
    root.classList.remove("hidden")
    document.getElementById("modal-close-btn").onclick = closeModal
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    if (onMount) onMount(root)
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function renderEfoTab() {
    const container = document.getElementById("tab-efo")
    const totalVisits = state.forms.reduce((s, f) => s + num(f.visits), 0)
    const totalComp = state.forms.reduce((s, f) => s + num(f.completions), 0)
    const overallCompRate = pct(totalComp, totalVisits)

    const selectedForm = state.forms.find((f) => f.id === state.selectedFormId) || state.forms[0]
    if (selectedForm) state.selectedFormId = selectedForm.id

    const fields = state.efoFields
      .filter((f) => selectedForm && f.formId === selectedForm.id)
      .sort((a, b) => num(a.order) - num(b.order))

    const worstField = [...fields].sort(
      (a, b) => pct(b.dropouts, b.reached) - pct(a.dropouts, a.reached),
    )[0]
    const totalErrors = fields.reduce((s, f) => s + num(f.errors), 0)

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">分析対象フォーム</div>
          <div class="kpi-value primary">${fmtInt(state.forms.length)} 本</div>
          <div class="kpi-sub">申込・資料請求・見積フォーム</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">フォーム到達合計</div>
          <div class="kpi-value">${fmtInt(totalVisits)} 件</div>
          <div class="kpi-sub">計測期間の訪問セッション</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">送信完了数（CV）</div>
          <div class="kpi-value success">${fmtInt(totalComp)} 件</div>
          <div class="kpi-sub">平均完了率 ${fmtPct(overallCompRate, 1)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">選択フォームの入力エラー合計</div>
          <div class="kpi-value danger">${fmtInt(totalErrors)} 回</div>
          <div class="kpi-sub">エラー削減が最速のEFO改善</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="filter-group">
            <label for="form-select" style="font-weight:700;font-size:0.86rem;">分析するフォーム：</label>
            <select id="form-select">
              ${state.forms
                .map(
                  (f) =>
                    `<option value="${esc(f.id)}" ${selectedForm && f.id === selectedForm.id ? "selected" : ""}>${esc(f.name)}（完了率 ${fmtPct(pct(f.completions, f.visits), 1)}）</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="filter-group">
            <button type="button" class="btn" id="btn-add-form">＋ フォームを追加</button>
            <button type="button" class="btn btn-primary" id="btn-add-field">＋ 入力項目を追加</button>
          </div>
        </div>

        ${
          worstField
            ? `
          <div class="diagnosis-box">
            <strong>🎯 EFO自動診断（最優先ボトルネック）：</strong>
            最も離脱率が高い項目は「<strong>${esc(worstField.label)}</strong>」（離脱率 <strong>${fmtPct(pct(worstField.dropouts, worstField.reached), 1)}</strong> ／ 入力エラー ${fmtInt(worstField.errors)}回）。
            ${worstField.required ? "現在『必須』設定です。任意化または入力補助（半角自動変換・住所自動補完）を入れるだけで完了率の大幅改善が見込めます。" : "入力欄の説明文やプレースホルダー見直しを推奨します。"}
          </div>
        `
            : ""
        }

        <div class="efo-list">
          ${
            fields.length === 0
              ? `<p style="color:var(--text-muted);font-size:0.88rem;">まだフォーム項目が登録されていません。</p>`
              : fields
                  .map((f) => {
                    const dropRate = pct(f.dropouts, f.reached)
                    const errRate = pct(f.errors, f.reached)
                    const sevClass =
                      dropRate >= 25 ? "sev-high" : dropRate >= 12 ? "sev-mid" : "sev-low"
                    const sevBadge =
                      dropRate >= 25
                        ? `<span class="badge badge-danger">危険・最優先改善</span>`
                        : dropRate >= 12
                          ? `<span class="badge badge-warning">要改善</span>`
                          : `<span class="badge badge-success">良好</span>`
                    return `
                      <div class="efo-row ${sevClass}">
                        <div>
                          <div class="row-title">
                            ${num(f.order)}. ${esc(f.label)}
                            <span class="badge ${f.required ? "badge-info" : "badge-muted"}">${f.required ? "必須" : "任意"}</span>
                            ${sevBadge}
                          </div>
                          <div class="row-meta">
                            <span>到達：<strong>${fmtInt(f.reached)}</strong></span>
                            <span>離脱：<strong>${fmtInt(f.dropouts)}人（${fmtPct(dropRate, 1)}）</strong></span>
                            <span>エラー：<strong>${fmtInt(f.errors)}回（${fmtPct(errRate, 1)}）</strong></span>
                          </div>
                          ${f.hint ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:4px;">💡 ${esc(f.hint)}</div>` : ""}
                        </div>
                        <div class="bar-stack">
                          <div class="bar-item">
                            <span>離脱率</span>
                            <div class="bar-track"><div class="bar-fill danger" style="width:${Math.min(100, dropRate * 1.8).toFixed(1)}%"></div></div>
                            <strong>${fmtPct(dropRate, 1)}</strong>
                          </div>
                          <div class="bar-item">
                            <span>エラー率</span>
                            <div class="bar-track"><div class="bar-fill warning" style="width:${Math.min(100, errRate * 2.5).toFixed(1)}%"></div></div>
                            <strong>${fmtPct(errRate, 1)}</strong>
                          </div>
                        </div>
                        <div class="row-actions">
                          <button type="button" class="btn btn-sm" data-edit-ef="${esc(f.id)}">編集</button>
                          <button type="button" class="btn btn-sm btn-danger" data-del-ef="${esc(f.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")
          }
        </div>
      </div>
    `

    const sel = document.getElementById("form-select")
    if (sel) {
      sel.onchange = () => {
        state.selectedFormId = sel.value
        persistState()
        renderEfoTab()
      }
    }
    document.getElementById("btn-add-form").onclick = () => openFormModal()
    document.getElementById("btn-add-field").onclick = () => openFieldModal(null)
    container.querySelectorAll("[data-edit-ef]").forEach((btn) => {
      btn.onclick = () => {
        const f = state.efoFields.find((x) => x.id === btn.dataset.editEf)
        if (f) openFieldModal(f)
      }
    })
    container.querySelectorAll("[data-del-ef]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("このフォーム項目を削除しますか？")) return
        state.efoFields = state.efoFields.filter((x) => x.id !== btn.dataset.delEf)
        persistState()
        renderEfoTab()
        showToast("項目を削除しました")
      }
    })
  }

  function openFormModal() {
    openModal(
      "分析対象フォームを追加",
      `
        <form id="new-form-form" class="form-grid">
          <div class="form-field">
            <label>フォーム名 *</label>
            <input type="text" name="name" required placeholder="例：無料体験申込フォーム" />
          </div>
          <div class="form-field">
            <label>URL</label>
            <input type="text" name="url" value="https://example.co.jp/apply" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>フォーム到達数</label>
              <input type="number" name="visits" min="0" value="1000" />
            </div>
            <div class="form-field">
              <label>送信完了数</label>
              <input type="number" name="completions" min="0" value="180" />
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">追加する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("new-form-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const item = {
            id: uid("fm"),
            name: String(fd.get("name")).trim(),
            url: String(fd.get("url")).trim(),
            visits: num(fd.get("visits")),
            completions: num(fd.get("completions")),
            updatedAt: todayIso(),
          }
          state.forms.push(item)
          state.selectedFormId = item.id
          persistState()
          closeModal()
          renderEfoTab()
          showToast("フォームを追加しました")
        }
      },
    )
  }

  function openFieldModal(field) {
    const isEdit = Boolean(field)
    const nextOrder = state.efoFields.filter((x) => x.formId === state.selectedFormId).length + 1
    openModal(
      isEdit ? "EFO項目を編集" : "EFO項目を追加",
      `
        <form id="efo-field-form" class="form-grid">
          <div class="form-row">
            <div class="form-field">
              <label>順番</label>
              <input type="number" name="order" min="1" value="${field ? num(field.order) : nextOrder}" />
            </div>
            <div class="form-field">
              <label>必須／任意</label>
              <select name="required">
                <option value="1" ${!field || field.required ? "selected" : ""}>必須項目</option>
                <option value="0" ${field && !field.required ? "selected" : ""}>任意項目</option>
              </select>
            </div>
          </div>
          <div class="form-field">
            <label>項目名 *</label>
            <input type="text" name="label" required value="${esc(field ? field.label : "")}" placeholder="例：電話番号（ハイフン必須）" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>到達数（人）</label>
              <input type="number" name="reached" min="0" value="${field ? num(field.reached) : 1000}" />
            </div>
            <div class="form-field">
              <label>離脱数（人）</label>
              <input type="number" name="dropouts" min="0" value="${field ? num(field.dropouts) : 180}" />
            </div>
          </div>
          <div class="form-field">
            <label>入力エラー発生数（回）</label>
            <input type="number" name="errors" min="0" value="${field ? num(field.errors) : 95}" />
          </div>
          <div class="form-field">
            <label>改善アイデア・メモ</label>
            <textarea name="hint" rows="2">${esc(field ? field.hint : "")}</textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("efo-field-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const item = {
            id: isEdit ? field.id : uid("ef"),
            formId: isEdit ? field.formId : state.selectedFormId,
            order: num(fd.get("order")) || 1,
            label: String(fd.get("label")).trim(),
            required: fd.get("required") === "1",
            reached: num(fd.get("reached")),
            dropouts: num(fd.get("dropouts")),
            errors: num(fd.get("errors")),
            hint: String(fd.get("hint")).trim(),
          }
          if (isEdit) {
            state.efoFields = state.efoFields.map((x) => (x.id === field.id ? item : x))
          } else {
            state.efoFields.push(item)
          }
          persistState()
          closeModal()
          renderEfoTab()
          showToast(isEdit ? "EFO項目を更新しました" : "EFO項目を追加しました")
        }
      },
    )
  }

  function renderLpoTab() {
    const container = document.getElementById("tab-lpo")
    const filtered = state.lpoAreas.filter((a) =>
      state.selectedDevice === "all" ? true : a.device === state.selectedDevice,
    )
    const spList = state.lpoAreas.filter((a) => a.device === "SP")
    const pcList = state.lpoAreas.filter((a) => a.device === "PC")
    const avgSpCta = spList.length
      ? spList.reduce((s, a) => s + num(a.ctaClickRate), 0) / spList.length
      : 0
    const avgPcCta = pcList.length
      ? pcList.reduce((s, a) => s + num(a.ctaClickRate), 0) / pcList.length
      : 0
    const alertCount = state.lpoAreas.filter(
      (a) => num(a.scrollReach) < 50 || num(a.ctaClickRate) < 2.5,
    ).length

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">計測エリア数</div>
          <div class="kpi-value primary">${fmtInt(state.lpoAreas.length)} エリア</div>
          <div class="kpi-sub">SP・PC別の到達＆クリック比較</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">SP平均CTAクリック率</div>
          <div class="kpi-value ${avgSpCta < 3 ? "warning" : "success"}">${fmtPct(avgSpCta, 1)}</div>
          <div class="kpi-sub">スマホ最適化の重要指標</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">PC平均CTAクリック率</div>
          <div class="kpi-value primary">${fmtPct(avgPcCta, 1)}</div>
          <div class="kpi-sub">PCとのギャップを可視化</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">要改善エリア</div>
          <div class="kpi-value danger">${fmtInt(alertCount)} 箇所</div>
          <div class="kpi-sub">到達50%未満 or CTA2.5%未満</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="filter-group">
            <label for="dev-filter" style="font-weight:700;font-size:0.86rem;">デバイス絞込：</label>
            <select id="dev-filter">
              <option value="all" ${state.selectedDevice === "all" ? "selected" : ""}>SP＋PCすべて</option>
              <option value="SP" ${state.selectedDevice === "SP" ? "selected" : ""}>スマホ（SP）のみ</option>
              <option value="PC" ${state.selectedDevice === "PC" ? "selected" : ""}>パソコン（PC）のみ</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-lpo">＋ エリア計測を追加</button>
        </div>

        <div class="efo-list">
          ${filtered
            .map((a) => {
              const sevClass =
                num(a.ctaClickRate) < 2.2 || num(a.scrollReach) < 45
                  ? "sev-high"
                  : num(a.ctaClickRate) < 3.5
                    ? "sev-mid"
                    : "sev-low"
              return `
                <div class="efo-row ${sevClass}">
                  <div>
                    <div class="row-title">
                      <span class="badge ${a.device === "SP" ? "badge-warning" : "badge-info"}">${esc(a.device)}</span>
                      ${esc(a.pageName)}｜${esc(a.sectionName)}
                    </div>
                    <div class="row-meta">
                      <span>到達率：<strong>${fmtPct(a.scrollReach, 0)}</strong></span>
                      <span>熟読時間：<strong>${num(a.attentionSec).toFixed(1)}秒</strong></span>
                      <span>CTAクリック率：<strong>${fmtPct(a.ctaClickRate, 1)}</strong></span>
                    </div>
                    ${a.memo ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:4px;">💡 ${esc(a.memo)}</div>` : ""}
                  </div>
                  <div class="bar-stack">
                    <div class="bar-item">
                      <span>スクロール到達</span>
                      <div class="bar-track"><div class="bar-fill primary" style="width:${Math.min(100, num(a.scrollReach))}%"></div></div>
                      <strong>${fmtPct(a.scrollReach, 0)}</strong>
                    </div>
                    <div class="bar-item">
                      <span>CTA反応率</span>
                      <div class="bar-track"><div class="bar-fill success" style="width:${Math.min(100, num(a.ctaClickRate) * 14).toFixed(1)}%"></div></div>
                      <strong>${fmtPct(a.ctaClickRate, 1)}</strong>
                    </div>
                  </div>
                  <div class="row-actions">
                    <button type="button" class="btn btn-sm" data-edit-lpo="${esc(a.id)}">編集</button>
                    <button type="button" class="btn btn-sm btn-danger" data-del-lpo="${esc(a.id)}">削除</button>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
      </div>
    `

    document.getElementById("dev-filter").onchange = (e) => {
      state.selectedDevice = e.target.value
      renderLpoTab()
    }
    document.getElementById("btn-add-lpo").onclick = () => openLpoModal(null)
    container.querySelectorAll("[data-edit-lpo]").forEach((btn) => {
      btn.onclick = () => {
        const a = state.lpoAreas.find((x) => x.id === btn.dataset.editLpo)
        if (a) openLpoModal(a)
      }
    })
    container.querySelectorAll("[data-del-lpo]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("このLPエリア計測を削除しますか？")) return
        state.lpoAreas = state.lpoAreas.filter((x) => x.id !== btn.dataset.delLpo)
        persistState()
        renderLpoTab()
        showToast("LPエリア計測を削除しました")
      }
    })
  }

  function openLpoModal(area) {
    const isEdit = Boolean(area)
    openModal(
      isEdit ? "LPエリア計測を編集" : "LPエリア計測を追加",
      `
        <form id="lpo-form" class="form-grid">
          <div class="form-row">
            <div class="form-field">
              <label>対象LP名 *</label>
              <input type="text" name="pageName" required value="${esc(area ? area.pageName : "主力サービスLP")}" />
            </div>
            <div class="form-field">
              <label>デバイス</label>
              <select name="device">
                <option value="SP" ${!area || area.device === "SP" ? "selected" : ""}>SP（スマホ）</option>
                <option value="PC" ${area && area.device === "PC" ? "selected" : ""}>PC（パソコン）</option>
              </select>
            </div>
          </div>
          <div class="form-field">
            <label>エリア名 *</label>
            <input type="text" name="sectionName" required value="${esc(area ? area.sectionName : "")}" placeholder="例：04. よくある質問＆CTA" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>スクロール到達率（%）</label>
              <input type="number" name="scrollReach" min="0" max="100" value="${area ? num(area.scrollReach) : 55}" />
            </div>
            <div class="form-field">
              <label>平均熟読秒数（秒）</label>
              <input type="number" name="attentionSec" min="0" step="0.1" value="${area ? num(area.attentionSec) : 15.0}" />
            </div>
          </div>
          <div class="form-field">
            <label>CTAクリック率（%）</label>
            <input type="number" name="ctaClickRate" min="0" max="100" step="0.1" value="${area ? num(area.ctaClickRate) : 3.0}" />
          </div>
          <div class="form-field">
            <label>所見・改善メモ</label>
            <textarea name="memo" rows="2">${esc(area ? area.memo : "")}</textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("lpo-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const item = {
            id: isEdit ? area.id : uid("lp-a"),
            pageName: String(fd.get("pageName")).trim(),
            device: String(fd.get("device")),
            sectionName: String(fd.get("sectionName")).trim(),
            scrollReach: Math.max(0, Math.min(100, num(fd.get("scrollReach")))),
            attentionSec: Math.max(0, num(fd.get("attentionSec"))),
            ctaClickRate: Math.max(0, num(fd.get("ctaClickRate"))),
            memo: String(fd.get("memo")).trim(),
          }
          if (isEdit) {
            state.lpoAreas = state.lpoAreas.map((x) => (x.id === area.id ? item : x))
          } else {
            state.lpoAreas.push(item)
          }
          persistState()
          closeModal()
          renderLpoTab()
          showToast(isEdit ? "LPエリアを更新しました" : "LPエリアを追加しました")
        }
      },
    )
  }

  function renderTestsTab() {
    const container = document.getElementById("tab-tests")
    const rc = state.roiConfig
    const curCv = (num(rc.monthlyVisitors) * num(rc.currentCvr)) / 100
    const tgtCv = (num(rc.monthlyVisitors) * num(rc.targetCvr)) / 100
    const deltaCv = Math.max(0, tgtCv - curCv)
    const monthlyLiftYen = deltaCv * (num(rc.closeRatePct) / 100) * num(rc.dealValueYen)

    container.innerHTML = `
      <div class="roi-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <strong style="color:var(--success);font-size:0.96rem;">💰 LPO・EFO改善の売上インパクト試算シミュレーター</strong>
            <div style="font-size:0.82rem;color:var(--text-muted);">CVRが ${num(rc.currentCvr).toFixed(1)}% → ${num(rc.targetCvr).toFixed(1)}% に上がると、月間CVが <strong>+${deltaCv.toFixed(1)}件</strong> 増え、推定売上インパクトは <strong>＋${fmtInt(monthlyLiftYen)}円／月（年＋${fmtInt(monthlyLiftYen * 12)}円）</strong> です。</div>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-edit-roi">試算条件を変更</button>
        </div>
        <div class="roi-grid">
          <div class="kpi-card">
            <div class="kpi-label">月間LP流入数</div>
            <div class="kpi-value">${fmtInt(rc.monthlyVisitors)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">CVR変化（現状→目標）</div>
            <div class="kpi-value primary">${num(rc.currentCvr).toFixed(1)}% → ${num(rc.targetCvr).toFixed(1)}%</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">増加CV見込み</div>
            <div class="kpi-value success">+${deltaCv.toFixed(1)} 件/月</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">月間売上増インパクト</div>
            <div class="kpi-value success">+${fmtInt(monthlyLiftYen)}円</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div>
            <h2 class="card-title">LPO・EFO改善施策＆検証ログ</h2>
            <p class="card-subtitle">フォーム離脱やヒートマップから見つけた改善仮説の優先順位とBefore/Afterを一覧管理します。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-task">＋ 改善施策を登録</button>
        </div>

        <div class="task-list">
          ${state.tasks
            .map((t) => {
              const st = TASK_STATUS_META[t.status] || TASK_STATUS_META.planned
              const lift =
                num(t.beforeCvr) > 0
                  ? ((num(t.afterCvr) - num(t.beforeCvr)) / num(t.beforeCvr)) * 100
                  : 0
              return `
                <div class="task-card">
                  <div class="task-head">
                    <div>
                      <div class="row-title">${esc(t.title)}</div>
                      <div style="font-size:0.78rem;color:var(--text-muted);">対象：${esc(t.target)} ／ 優先度：<strong>${esc(t.priority)}</strong></div>
                    </div>
                    <span class="badge ${st.badgeClass}">${st.label}</span>
                  </div>
                  <div class="task-metrics">
                    <div>Before CVR<br /><strong>${num(t.beforeCvr).toFixed(1)}%</strong></div>
                    <div>After / 目標 CVR<br /><strong>${num(t.afterCvr).toFixed(1)}%</strong></div>
                    <div>改善幅<br /><strong style="color:${lift >= 0 ? "var(--success)" : "var(--danger)"};">${lift >= 0 ? "+" : ""}${lift.toFixed(1)}%</strong></div>
                    <div>ステータス<br /><strong>${st.label}</strong></div>
                  </div>
                  ${t.memo ? `<div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:10px;">📝 ${esc(t.memo)}</div>` : ""}
                  <div class="row-actions">
                    <button type="button" class="btn btn-sm" data-edit-tk="${esc(t.id)}">編集</button>
                    <button type="button" class="btn btn-sm btn-danger" data-del-tk="${esc(t.id)}">削除</button>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
      </div>
    `

    document.getElementById("btn-edit-roi").onclick = openRoiModal
    document.getElementById("btn-add-task").onclick = () => openTaskModal(null)
    container.querySelectorAll("[data-edit-tk]").forEach((btn) => {
      btn.onclick = () => {
        const t = state.tasks.find((x) => x.id === btn.dataset.editTk)
        if (t) openTaskModal(t)
      }
    })
    container.querySelectorAll("[data-del-tk]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("この改善施策を削除しますか？")) return
        state.tasks = state.tasks.filter((x) => x.id !== btn.dataset.delTk)
        persistState()
        renderTestsTab()
        showToast("改善施策を削除しました")
      }
    })
  }

  function openRoiModal() {
    const rc = state.roiConfig
    openModal(
      "売上インパクト試算条件を編集",
      `
        <form id="roi-form" class="form-grid">
          <div class="form-row">
            <div class="form-field">
              <label>月間LP流入数</label>
              <input type="number" name="monthlyVisitors" min="0" value="${num(rc.monthlyVisitors)}" />
            </div>
            <div class="form-field">
              <label>成約率（%）</label>
              <input type="number" name="closeRatePct" min="0" max="100" step="1" value="${num(rc.closeRatePct)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>現状CVR（%）</label>
              <input type="number" name="currentCvr" min="0" max="100" step="0.1" value="${num(rc.currentCvr)}" />
            </div>
            <div class="form-field">
              <label>改善後の目標CVR（%）</label>
              <input type="number" name="targetCvr" min="0" max="100" step="0.1" value="${num(rc.targetCvr)}" />
            </div>
          </div>
          <div class="form-field">
            <label>1件あたり平均受注単価（円）</label>
            <input type="number" name="dealValueYen" min="0" step="1000" value="${num(rc.dealValueYen)}" />
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">再計算する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("roi-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          state.roiConfig = {
            monthlyVisitors: num(fd.get("monthlyVisitors")),
            currentCvr: num(fd.get("currentCvr")),
            targetCvr: num(fd.get("targetCvr")),
            dealValueYen: num(fd.get("dealValueYen")),
            closeRatePct: num(fd.get("closeRatePct")),
          }
          persistState()
          closeModal()
          renderTestsTab()
          showToast("試算条件を更新しました")
        }
      },
    )
  }

  function openTaskModal(task) {
    const isEdit = Boolean(task)
    openModal(
      isEdit ? "改善施策を編集" : "改善施策を登録",
      `
        <form id="tk-form" class="form-grid">
          <div class="form-field">
            <label>施策名 *</label>
            <input type="text" name="title" required value="${esc(task ? task.title : "")}" placeholder="例：電話番号を任意化＆項目を削減" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>対象LP・フォーム</label>
              <input type="text" name="target" value="${esc(task ? task.target : "無料相談フォーム")}" />
            </div>
            <div class="form-field">
              <label>ステータス</label>
              <select name="status">
                ${Object.entries(TASK_STATUS_META)
                  .map(
                    ([k, v]) =>
                      `<option value="${k}" ${task && task.status === k ? "selected" : ""}>${v.label}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>Before CVR（%）</label>
              <input type="number" name="beforeCvr" min="0" max="100" step="0.1" value="${task ? num(task.beforeCvr) : 2.0}" />
            </div>
            <div class="form-field">
              <label>After／目標 CVR（%）</label>
              <input type="number" name="afterCvr" min="0" max="100" step="0.1" value="${task ? num(task.afterCvr) : 3.2}" />
            </div>
          </div>
          <div class="form-field">
            <label>優先度</label>
            <input type="text" name="priority" value="${esc(task ? task.priority : "高")}" />
          </div>
          <div class="form-field">
            <label>メモ・学び</label>
            <textarea name="memo" rows="2">${esc(task ? task.memo : "")}</textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("tk-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const item = {
            id: isEdit ? task.id : uid("tk"),
            title: String(fd.get("title")).trim(),
            target: String(fd.get("target")).trim(),
            status: String(fd.get("status")),
            beforeCvr: num(fd.get("beforeCvr")),
            afterCvr: num(fd.get("afterCvr")),
            priority: String(fd.get("priority")).trim() || "中",
            memo: String(fd.get("memo")).trim(),
          }
          if (isEdit) {
            state.tasks = state.tasks.map((x) => (x.id === task.id ? item : x))
          } else {
            state.tasks.unshift(item)
          }
          persistState()
          closeModal()
          renderTestsTab()
          showToast(isEdit ? "施策を更新しました" : "施策を追加しました")
        }
      },
    )
  }

  function renderDataTab() {
    const container = document.getElementById("tab-data")
    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">📁 PCフォルダへの自動保存（Chrome／Edge対応）</h2>
          <p class="card-subtitle">ブラウザ履歴削除による消失を防ぐため、指定フォルダへ <code>${SAVE_FILENAME}</code> を毎回自動保存できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn btn-primary" id="btn-data-pick">📁 保存先フォルダを選ぶ</button>
            ${fsConnected ? `<button type="button" class="btn" id="btn-data-disconnect">連携を解除</button>` : ""}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">📊 Excel対応CSV出力＆取込</h2>
          <p class="card-subtitle">UTF-8（BOM付き）で書き出し・取込できるため、社内報告資料やExcelでの集計とシームレスに往復できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn" id="btn-csv-efo">📋 EFO分析CSV出力</button>
            <button type="button" class="btn" id="btn-csv-lpo">🔥 LPエリアCSV出力</button>
            <button type="button" class="btn" id="btn-csv-tk">🧪 改善タスクCSV出力</button>
            <label class="btn btn-primary" style="cursor:pointer;">
              ⬆️ EFO分析CSV取込
              <input type="file" id="input-csv-import" accept=".csv,text/csv" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">💾 JSONバックアップ＆復元</h2>
          <p class="card-subtitle">全フォーム・EFO項目・LPエリア・改善タスクを丸ごとJSON保存・復元できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn btn-primary" id="btn-json-export">⬇️ JSONバックアップ保存</button>
            <label class="btn" style="cursor:pointer;">
              ⬆️ JSONファイルから復元
              <input type="file" id="input-json-import" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">🔄 サンプル再投入・データ初期化</h2>
          <p class="card-subtitle">テスト用サンプルのやり直し、または自社データ登録用の全初期化を行います。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn" id="btn-load-sample">🧪 サンプルデータを再投入</button>
            <button type="button" class="btn btn-danger" id="btn-reset-all">🗑️ 全データを初期化</button>
          </div>
        </div>
      </div>
    `

    document.getElementById("btn-data-pick").onclick = pickFolder
    const disBtn = document.getElementById("btn-data-disconnect")
    if (disBtn) disBtn.onclick = disconnectFolder
    document.getElementById("btn-csv-efo").onclick = exportEfoCsv
    document.getElementById("btn-csv-lpo").onclick = exportLpoCsv
    document.getElementById("btn-csv-tk").onclick = exportTasksCsv
    document.getElementById("input-csv-import").onchange = (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => importEfoCsv(String(reader.result || ""))
      reader.readAsText(file)
      e.target.value = ""
    }
    document.getElementById("btn-json-export").onclick = () => {
      downloadBlob(
        `sitest-daitai-backup-${todayIso()}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを保存しました")
    }
    document.getElementById("input-json-import").onchange = (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result))
          if (!parsed || !Array.isArray(parsed.forms)) {
            showToast("JSON形式が正しくありません")
            return
          }
          state = { ...createSampleData(), ...parsed }
          persistState()
          renderAll()
          showToast("JSONバックアップから復元しました")
        } catch (_) {
          showToast("JSONの読み込みに失敗しました")
        }
      }
      reader.readAsText(file)
      e.target.value = ""
    }
    document.getElementById("btn-load-sample").onclick = () => {
      if (!confirm("現在のデータを上書きしてサンプルデータを再投入しますか？")) return
      state = createSampleData()
      persistState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    }
    document.getElementById("btn-reset-all").onclick = () => {
      if (!confirm("本当に全データを初期化しますか？")) return
      state = {
        ...createSampleData(),
        selectedFormId: "",
        forms: [],
        efoFields: [],
        lpoAreas: [],
        tasks: [],
      }
      persistState()
      renderAll()
      showToast("全データを初期化しました")
    }
  }

  function renderAll() {
    renderStorageBar()
    renderEfoTab()
    renderLpoTab()
    renderTestsTab()
    renderDataTab()
  }

  function initTabs() {
    const btns = document.querySelectorAll(".tab-btn")
    btns.forEach((btn) => {
      btn.onclick = () => {
        activeTab = btn.dataset.tab
        btns.forEach((b) => b.classList.toggle("active", b === btn))
        document.querySelectorAll(".tab-panel").forEach((panel) => {
          panel.classList.toggle("hidden", panel.id !== `tab-${activeTab}`)
        })
      }
    })
  }

  loadLocalState()
  initTabs()
  renderAll()
  initFolderHandle()
})()
