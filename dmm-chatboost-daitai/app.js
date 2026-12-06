;(() => {
  "use strict"

  // ===== 共通基盤（保存・フォルダ連携・モーダル・CSV・JSON） =====
  const fsSupported = typeof window.showDirectoryPicker === "function"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  let state = null
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  const clickHandlers = {}
  const inputHandlers = {}
  const changeHandlers = {}

  function onClick(name, fn) {
    clickHandlers[name] = fn
  }
  function onInput(name, fn) {
    inputHandlers[name] = fn
  }
  function onChange(name, fn) {
    changeHandlers[name] = fn
  }

  const $ = (id) => document.getElementById(id)
  const pad2 = (n) => String(n).padStart(2, "0")

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function fmtDate(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }
  function todayStr() {
    return fmtDate(new Date())
  }
  function nowHm() {
    const d = new Date()
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }
  function addDays(dateStr, n) {
    const d = new Date(`${dateStr}T00:00:00`)
    d.setDate(d.getDate() + n)
    return fmtDate(d)
  }
  function diffDays(from, to) {
    return Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / 86400000)
  }
  function hmToMin(hm) {
    if (!hm || !/^\d{1,2}:\d{2}$/.test(hm)) return null
    const [h, m] = hm.split(":").map(Number)
    return h * 60 + m
  }
  function minToHm(min) {
    const v = Math.max(0, Math.round(min))
    return `${pad2(Math.floor(v / 60) % 24)}:${pad2(v % 60)}`
  }
  function nowMin() {
    const d = new Date()
    return d.getHours() * 60 + d.getMinutes()
  }
  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  }
  function num(v, fallback) {
    const n = Number(v)
    return Number.isFinite(n) ? n : fallback == null ? 0 : fallback
  }
  function formatYen(amount) {
    return `${Math.round(num(amount)).toLocaleString("ja-JP")}円`
  }
  function formatNum(n) {
    return Math.round(num(n)).toLocaleString("ja-JP")
  }
  function pct(a, b) {
    return b > 0 ? Math.round((a / b) * 100) : 0
  }
  function byId(list, id) {
    return list.find((x) => x.id === id)
  }

  // ----- 状態の読み書き -----
  function normalizeState(parsed) {
    const base = createDefaultState()
    const src = parsed && typeof parsed === "object" ? parsed : {}
    const out = { ...base, ...src }
    for (const k of ARRAY_KEYS) {
      if (!Array.isArray(out[k])) out[k] = base[k]
    }
    for (const k of OBJECT_KEYS) {
      out[k] = { ...base[k], ...(src[k] && typeof src[k] === "object" ? src[k] : {}) }
    }
    if (!TABS.some((t) => t.id === out.activeTab)) out.activeTab = base.activeTab
    return out
  }

  function isBackup(parsed) {
    return (
      !!parsed && typeof parsed === "object" && ARRAY_KEYS.some((k) => Array.isArray(parsed[k]))
    )
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      return normalizeState(JSON.parse(raw))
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
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) db.createObjectStore(FS_STORE_NAME)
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
      const req = db
        .transaction(FS_STORE_NAME, "readonly")
        .objectStore(FS_STORE_NAME)
        .get(FS_HANDLE_KEY)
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
          if (isBackup(parsed)) {
            state = normalizeState(parsed)
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // まだ保存ファイルがない場合は何もしない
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

  // ----- UI部品 -----
  let toastTimer = null
  function showToast(msg) {
    const el = $("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
  }

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。手動で選択してください。")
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

  function stamp() {
    return todayStr().replace(/-/g, "")
  }

  function kpi(label, value, sub, cls) {
    return `<div class="kpi-card"><div class="kpi-label">${esc(label)}</div><div class="kpi-value ${cls || ""}">${value}</div>${sub ? `<div class="kpi-sub">${sub}</div>` : ""}</div>`
  }
  function badge(text, cls) {
    return `<span class="badge ${cls || "badge-muted"}">${esc(text)}</span>`
  }
  function barRow(label, valueText, ratio, cls) {
    const w = Math.max(0, Math.min(100, Math.round(ratio)))
    return `<div class="bar-row"><div class="bar-row-label"><span>${esc(label)}</span><span>${esc(valueText)}</span></div><div class="bar-track"><div class="bar-fill ${cls || "gas"}" style="width:${w}%"></div></div></div>`
  }
  function progressBar(value, cls) {
    const w = Math.max(0, Math.min(100, Math.round(num(value))))
    return `<div class="progress" role="progressbar" aria-valuenow="${w}" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill ${cls || ""}" style="width:${w}%"></div></div>`
  }
  function emptyState(title, text) {
    return `<div class="empty-state"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`
  }
  function opts(list, current) {
    return list
      .map(
        (o) =>
          `<option value="${esc(o.value)}" ${String(o.value) === String(current) ? "selected" : ""}>${esc(o.label)}</option>`,
      )
      .join("")
  }

  // ----- 汎用フォームモーダル -----
  function fieldHtml(f, v) {
    const id = `f-${f.key}`
    let input
    if (f.type === "select") {
      input = `<select id="${id}" class="form-select">${opts(f.options, v)}</select>`
    } else if (f.type === "textarea") {
      input = `<textarea id="${id}" class="form-textarea" ${f.rows ? `rows="${f.rows}"` : ""} placeholder="${esc(f.placeholder || "")}">${esc(v)}</textarea>`
    } else {
      input = `<input type="${f.type || "text"}" id="${id}" class="form-input" value="${esc(v)}" ${f.required ? "required" : ""} ${f.min != null ? `min="${f.min}"` : ""} ${f.max != null ? `max="${f.max}"` : ""} ${f.step ? `step="${f.step}"` : ""} placeholder="${esc(f.placeholder || "")}" />`
    }
    return `<div class="form-group"><label class="form-label" for="${id}">${esc(f.label)}${f.required ? " *" : ""}</label>${input}${f.hint ? `<div class="form-hint">${esc(f.hint)}</div>` : ""}</div>`
  }

  function closeModal() {
    const root = $("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openForm(cfg) {
    const root = $("modal-root")
    const values = cfg.values || {}
    const parts = []
    for (let i = 0; i < cfg.fields.length; i += 1) {
      const f = cfg.fields[i]
      const next = cfg.fields[i + 1]
      if (f.half && next && next.half) {
        parts.push(
          `<div class="form-row">${fieldHtml(f, values[f.key] != null ? values[f.key] : f.def)}${fieldHtml(next, values[next.key] != null ? values[next.key] : next.def)}</div>`,
        )
        i += 1
      } else {
        parts.push(fieldHtml(f, values[f.key] != null ? values[f.key] : f.def))
      }
    }
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${esc(cfg.title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="modal-form">
          ${cfg.intro ? `<p class="card-subtitle" style="margin:0 0 12px;">${esc(cfg.intro)}</p>` : ""}
          ${parts.join("")}
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${esc(cfg.submitLabel || "保存する")}</button>
          </div>
        </form>
      </div>
    `
    $("modal-close-btn").addEventListener("click", closeModal)
    $("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    $("modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const out = {}
      for (const f of cfg.fields) {
        const el = $(`f-${f.key}`)
        const raw = el ? el.value : ""
        out[f.key] = f.type === "number" ? num(raw) : String(raw).trim()
      }
      const result = cfg.onSubmit(out)
      if (result === false) return
      closeModal()
    })
    const first = root.querySelector("input, select, textarea")
    if (first && window.innerWidth > 560) first.focus()
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("modal-root").classList.contains("hidden")) closeModal()
  })

  // ----- イベント委譲 -----
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]")
    if (!el) return
    const fn = clickHandlers[el.getAttribute("data-act")]
    if (fn) fn(el, e)
  })
  document.addEventListener("input", (e) => {
    const el = e.target.closest("[data-input]")
    if (!el) return
    const fn = inputHandlers[el.getAttribute("data-input")]
    if (fn) fn(el, e)
  })
  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-change]")
    if (!el) return
    const fn = changeHandlers[el.getAttribute("data-change")]
    if (fn) fn(el, e)
  })

  // ----- 共通レンダリング -----
  function renderStorageBar() {
    const bar = $("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")
    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"
    let statusText = "保存先：ブラウザ内（localStorage）に自動保存中"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `PCフォルダ「${esc(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`
    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status"><span class="${dotClass}"></span><span>${statusText}</span></div>
        <div class="btn-row">
          ${
            fsSupported
              ? folderConnected
                ? `<button type="button" class="btn btn-sm" data-act="folder-disconnect">フォルダ連携を解除</button>`
                : folderNeedsReconnect
                  ? `<button type="button" class="btn btn-sm btn-warning" data-act="folder-reconnect">フォルダを再接続</button><button type="button" class="btn btn-sm" data-act="folder-disconnect">解除</button>`
                  : `<button type="button" class="btn btn-sm btn-primary" data-act="folder-connect">PCフォルダ自動保存を設定</button>`
              : `<span class="form-hint">※フォルダ自動保存はChrome/Edge対応（他は「データ管理」でJSON保存）</span>`
          }
        </div>
      </div>
    `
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
      renderTab("data")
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
        renderTab("data")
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
    renderTab("data")
  }
  onClick("folder-connect", connectFolder)
  onClick("folder-reconnect", reconnectFolder)
  onClick("folder-disconnect", disconnectFolder)
  onClick("folder-save-now", async () => {
    await persistState()
    showToast("PCフォルダへ最新データを保存しました")
  })

  // ----- データ管理タブ（共通） -----
  function csvEscape(v) {
    return `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
  }
  function buildCsv(headers, rows) {
    return "﻿" + [headers, ...rows].map((r) => r.map(csvEscape).join(",")).join("\r\n")
  }

  function renderDataTab(panel) {
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）のみで動きます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" data-act="folder-connect">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" data-act="folder-reconnect">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" data-act="folder-save-now">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" data-act="folder-disconnect">連携を解除</button>` : ""}
            `
                : `<span class="form-hint">現在のブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">
            Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            ${DATASETS.map(
              (ds) =>
                `<button type="button" class="btn btn-accent btn-sm" data-act="csv" data-ds="${ds.key}">${esc(ds.label)}CSV</button>`,
            ).join("")}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            すべてのデータと設定をまとめてJSON形式で保存・復元できます。別のパソコンへの引っ越しにも使えます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" data-act="json-export">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" data-change="json-import" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            サンプルデータ6件を復元するか、登録データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" data-act="restore-sample">サンプルを復元</button>
            <button type="button" class="btn btn-danger btn-sm" data-act="reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>
    `
  }

  onClick("csv", (el) => {
    const ds = DATASETS.find((d) => d.key === el.getAttribute("data-ds"))
    if (!ds) return
    const csv = buildCsv(
      ds.headers,
      state[ds.stateKey || ds.key].map((item) => ds.row(item)),
    )
    downloadFile(`${FILE_PREFIX}-${ds.key}-${stamp()}.csv`, csv, "text/csv;charset=utf-8")
    showToast(`${ds.label}のCSV（UTF-8 BOM付）をダウンロードしました`)
  })
  onClick("json-export", () => {
    downloadFile(
      `${FILE_PREFIX}-backup-${stamp()}.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました")
  })
  onChange("json-import", async (el) => {
    const file = el.files && el.files[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!isBackup(parsed)) {
        showToast("有効なバックアップJSONではありません。")
        el.value = ""
        return
      }
      if (!window.confirm("現在のデータをバックアップの内容で上書き復元しますか？")) {
        el.value = ""
        return
      }
      state = normalizeState(parsed)
      await persistState()
      renderAll()
      showToast("JSONからデータを復元しました")
    } catch {
      showToast("JSONの読み込みに失敗しました。")
    }
    el.value = ""
  })
  onClick("restore-sample", () => {
    if (!window.confirm("現在のデータをすべて破棄し、サンプルデータ6件の初期状態に戻しますか？"))
      return
    state = createDefaultState()
    persistState()
    renderAll()
    showToast("サンプルデータを復元しました")
  })
  onClick("reset-all", () => {
    if (!window.confirm("登録されている全データを0件に初期化しますか？この操作は元に戻せません。"))
      return
    for (const k of ARRAY_KEYS) {
      if (!KEEP_ON_RESET.includes(k)) state[k] = []
    }
    persistState()
    renderAll()
    showToast("全データを0件に初期化しました")
  })

  // ----- タブ切替・全体描画 -----
  function renderTab(id) {
    const tab = TABS.find((t) => t.id === id)
    const panel = $(`tab-${id}`)
    if (!tab || !panel) return
    const active = document.activeElement
    const activeId = active && panel.contains(active) ? active.id : null
    const caret =
      activeId && typeof active.selectionStart === "number" ? active.selectionStart : null
    tab.render(panel)
    if (activeId) {
      const again = $(activeId)
      if (again) {
        again.focus()
        if (caret != null && typeof again.setSelectionRange === "function") {
          try {
            again.setSelectionRange(caret, caret)
          } catch {
            // 数値入力などは無視
          }
        }
      }
    }
  }

  function refresh(id) {
    persistState()
    renderTab(id || state.activeTab)
  }

  function applyTabVisibility() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    applyTabVisibility()
    renderTab(tabName)
    persistState()
    window.scrollTo({ top: 0 })
  }

  function renderAll() {
    renderStorageBar()
    TABS.forEach((t) => renderTab(t.id))
    applyTabVisibility()
  }

  $("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  // ===== DMMチャットブースト代替：店舗LINE接客・EC問い合わせ管理ボード =====
  const STORAGE_KEY = "joseg_dmm_chatboost_daitai_v1"
  const FS_DB_NAME = "dmm-chatboost-daitai-fs-db"
  const SAVE_FILENAME = "dmm-chatboost-daitai-data.json"
  const FILE_PREFIX = "dmm-chatboost-daitai"
  const ARRAY_KEYS = ["customers", "inquiries", "orders", "flows"]
  const OBJECT_KEYS = ["filters", "sim"]
  const KEEP_ON_RESET = []

  const INQ_STATUS = {
    new: { label: "未対応", cls: "badge-danger" },
    doing: { label: "対応中", cls: "badge-keep" },
    done: { label: "完了", cls: "badge-done" },
  }
  const INQ_FLOW = ["new", "doing", "done"]
  const CATEGORIES = ["配送", "返品・交換", "商品", "決済", "その他"]
  const SHIP = {
    preparing: { label: "出荷準備中", cls: "badge-muted" },
    shipped: { label: "発送済", cls: "badge-candidate" },
    delivered: { label: "配達完了", cls: "badge-done" },
    returned: { label: "返品対応中", cls: "badge-keep" },
  }

  function createSampleState() {
    const t = todayStr()
    const customers = [
      {
        id: "cu-1",
        name: "山田 花子",
        lineName: "はなこ",
        email: "hanako.y@example.jp",
        tags: "リピーター,敏感肌",
        firstContact: addDays(t, -240),
        note: "化粧水を定期購入。香りなし希望。",
      },
      {
        id: "cu-2",
        name: "佐々木 美穂",
        lineName: "miho_s",
        email: "miho.sasaki@example.jp",
        tags: "新規,クーポン利用",
        firstContact: addDays(t, -12),
        note: "友だち追加のクーポンで初回購入。",
      },
      {
        id: "cu-3",
        name: "中村 拓也",
        lineName: "Takuya N.",
        email: "t.nakamura@example.jp",
        tags: "ギフト",
        firstContact: addDays(t, -95),
        note: "母の日・誕生日にギフト購入。のし対応希望。",
      },
      {
        id: "cu-4",
        name: "小林 さくら",
        lineName: "さくら🌸",
        email: "sakura.k@example.jp",
        tags: "リピーター",
        firstContact: addDays(t, -180),
        note: "美容液とクリームをセット購入。",
      },
      {
        id: "cu-5",
        name: "加藤 健太",
        lineName: "ken",
        email: "k.kato@example.jp",
        tags: "新規",
        firstContact: addDays(t, -4),
        note: "",
      },
      {
        id: "cu-6",
        name: "松本 由美",
        lineName: "ゆみ",
        email: "yumi.m@example.jp",
        tags: "リピーター,法人",
        firstContact: addDays(t, -300),
        note: "サロン備品として月1回まとめ買い。請求書払い希望。",
      },
    ]
    const orders = [
      {
        id: "od-1",
        orderNo: "HD-10231",
        customerId: "cu-1",
        orderedAt: addDays(t, -150),
        items: "オーガニック化粧水 200ml ×2",
        amount: 5280,
        ship: "delivered",
        memo: "定期便1回目",
      },
      {
        id: "od-2",
        orderNo: "HD-10492",
        customerId: "cu-1",
        orderedAt: addDays(t, -60),
        items: "オーガニック化粧水 200ml ×2 / 保湿クリーム 50g",
        amount: 8360,
        ship: "delivered",
        memo: "定期便・香りなし指定",
      },
      {
        id: "od-3",
        orderNo: "HD-10788",
        customerId: "cu-1",
        orderedAt: addDays(t, -3),
        items: "オーガニック化粧水 200ml ×2",
        amount: 5280,
        ship: "shipped",
        memo: "定期便・配送中",
      },
      {
        id: "od-4",
        orderNo: "HD-10755",
        customerId: "cu-2",
        orderedAt: addDays(t, -9),
        items: "ハンドクリーム 3本セット",
        amount: 3480,
        ship: "delivered",
        memo: "友だち追加クーポン500円OFF",
      },
      {
        id: "od-5",
        orderNo: "HD-10610",
        customerId: "cu-3",
        orderedAt: addDays(t, -30),
        items: "ギフトセット（化粧水＋美容液）",
        amount: 9680,
        ship: "delivered",
        memo: "のし・メッセージカード付き",
      },
      {
        id: "od-6",
        orderNo: "HD-10701",
        customerId: "cu-4",
        orderedAt: addDays(t, -20),
        items: "美容液 30ml / 保湿クリーム 50g",
        amount: 7920,
        ship: "delivered",
        memo: "",
      },
      {
        id: "od-7",
        orderNo: "HD-10795",
        customerId: "cu-4",
        orderedAt: addDays(t, -2),
        items: "美容液 30ml ×2",
        amount: 6600,
        ship: "preparing",
        memo: "出荷待ち（入荷3日遅れ）",
      },
      {
        id: "od-8",
        orderNo: "HD-10801",
        customerId: "cu-6",
        orderedAt: addDays(t, -1),
        items: "業務用シャンプー 1L ×4 / トリートメント 1L ×4",
        amount: 38400,
        ship: "preparing",
        memo: "請求書払い・月末締め",
      },
      {
        id: "od-9",
        orderNo: "HD-10566",
        customerId: "cu-6",
        orderedAt: addDays(t, -34),
        items: "業務用シャンプー 1L ×4",
        amount: 19200,
        ship: "delivered",
        memo: "請求書払い",
      },
    ]
    const inq = (
      id,
      customerId,
      offset,
      time,
      category,
      message,
      status,
      assignee,
      orderNo,
      firstResponseMin,
    ) => ({
      id,
      customerId,
      date: addDays(t, offset),
      time,
      category,
      message,
      status,
      assignee,
      orderNo,
      firstResponseMin,
    })
    const inquiries = [
      inq(
        "iq-1",
        "cu-1",
        0,
        "09:12",
        "配送",
        "先日注文した定期便の化粧水、いつ頃届きますか？",
        "doing",
        "スタッフA（岡田）",
        "HD-10788",
        6,
      ),
      inq(
        "iq-2",
        "cu-4",
        0,
        "10:40",
        "配送",
        "注文したのにまだ発送の連絡が来ません。",
        "new",
        "",
        "HD-10795",
        null,
      ),
      inq(
        "iq-3",
        "cu-2",
        -3,
        "14:05",
        "返品・交換",
        "ハンドクリームの香りが好みと違いました。交換できますか？",
        "doing",
        "スタッフB（遠藤）",
        "HD-10755",
        12,
      ),
      inq(
        "iq-4",
        "cu-3",
        -6,
        "19:30",
        "商品",
        "ギフトセットにメッセージカードを追加できますか？",
        "done",
        "スタッフA（岡田）",
        "HD-10610",
        4,
      ),
      inq(
        "iq-5",
        "cu-6",
        -1,
        "11:20",
        "決済",
        "請求書払いの締め日と支払期限を教えてください。",
        "new",
        "",
        "HD-10801",
        null,
      ),
      inq(
        "iq-6",
        "cu-5",
        -2,
        "21:15",
        "その他",
        "営業時間外でも問い合わせは受け付けていますか？",
        "done",
        "自動応答",
        "",
        1,
      ),
    ]
    const flow = (id, name, keywords, reply, enabled, hits) => ({
      id,
      name,
      keywords,
      reply,
      enabled,
      hits,
    })
    const flows = [
      flow(
        "fl-1",
        "配送状況の案内",
        "届かない,配送,発送,いつ届く,到着",
        "{name}様、いつもありがとうございます。ご注文 {orderNo} の現在の状況は「{ship}」です。発送後はヤマト運輸の追跡番号をLINEでお知らせします。",
        true,
        42,
      ),
      flow(
        "fl-2",
        "返品・交換の受付",
        "返品,交換,返金,キャンセル",
        "{name}様、ご不便をおかけしました。未開封・到着後7日以内の商品は交換・返品を承ります。ご注文番号 {orderNo} をご確認のうえ、お手数ですが商品の状態の写真をお送りください。",
        true,
        17,
      ),
      flow(
        "fl-3",
        "営業時間・休業日",
        "営業時間,休み,休業,何時まで,土日",
        "カスタマーサポートの受付は平日10:00〜18:00です。時間外のご連絡も受け付けており、翌営業日に順次ご返信します。",
        true,
        28,
      ),
      flow(
        "fl-4",
        "送料・配送料",
        "送料,配送料,無料",
        "送料は全国一律550円（税込）、7,000円以上のご注文で無料です。離島・一部地域は追加料金がかかる場合があります。",
        true,
        21,
      ),
      flow(
        "fl-5",
        "クーポン・ポイント",
        "クーポン,ポイント,割引",
        "友だち追加クーポン（初回500円OFF）は、決済画面の「クーポンを使う」から適用できます。ポイントは100円=1ポイントで貯まります。",
        true,
        15,
      ),
      flow(
        "fl-6",
        "定期便の変更・解約",
        "定期便,解約,スキップ,お休み",
        "定期便の変更・スキップ・解約は次回発送日の5日前までマイページから行えます。難しい場合は、このトークで「定期便の変更」とお送りください。担当が対応します。",
        false,
        6,
      ),
    ]
    return { customers, inquiries, orders, flows }
  }

  function createDefaultState() {
    return {
      activeTab: "inquiries",
      ...createSampleState(),
      filters: { query: "", status: "all", category: "all" },
      sim: { customerId: "cu-1", message: "注文した商品がまだ届かないのですが…" },
    }
  }

  function customerName(id) {
    const c = byId(state.customers, id)
    return c ? c.name : "（削除済み顧客）"
  }
  function ordersOf(customerId) {
    return state.orders.filter((o) => o.customerId === customerId)
  }
  function customerOptions() {
    return state.customers.map((c) => ({ value: c.id, label: `${c.name}（${c.lineName}）` }))
  }
  function orderOptions(customerId) {
    const list = state.orders
      .filter((o) => !customerId || o.customerId === customerId)
      .map((o) => ({ value: o.orderNo, label: `${o.orderNo}｜${o.items.slice(0, 18)}` }))
    return [{ value: "", label: "紐付けなし" }, ...list]
  }

  // ----- タブ1：LINE問い合わせ・顧客一覧 -----
  function renderInquiries(panel) {
    const f = state.filters
    const q = f.query.trim().toLowerCase()
    const list = [...state.inquiries]
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
      .filter((i) => {
        if (f.status !== "all" && i.status !== f.status) return false
        if (f.category !== "all" && i.category !== f.category) return false
        if (!q) return true
        const c = byId(state.customers, i.customerId)
        return `${i.message} ${c ? c.name + c.lineName : ""} ${i.orderNo} ${i.assignee}`
          .toLowerCase()
          .includes(q)
      })
    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">LINE問い合わせ一覧</h2>
            <p class="card-subtitle">LINE公式アカウントに届いた問い合わせを、顧客・注文番号と紐付けて管理します。</p>
          </div>
          <button type="button" class="btn btn-primary" data-act="inq-add">＋ 問い合わせを登録</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="iq-search" class="form-input" data-input="inq-query" placeholder="本文・顧客名・注文番号で検索" value="${esc(f.query)}" />
          <select id="iq-status" class="form-select" data-change="inq-status">
            <option value="all" ${f.status === "all" ? "selected" : ""}>状態：すべて</option>
            ${INQ_FLOW.map((k) => `<option value="${k}" ${f.status === k ? "selected" : ""}>${INQ_STATUS[k].label}</option>`).join("")}
          </select>
          <select id="iq-category" class="form-select" data-change="inq-category">
            <option value="all" ${f.category === "all" ? "selected" : ""}>カテゴリ：すべて</option>
            ${CATEGORIES.map((c) => `<option value="${c}" ${f.category === c ? "selected" : ""}>${c}</option>`).join("")}
          </select>
        </div>
        ${
          list.length === 0
            ? emptyState(
                "該当する問い合わせがありません",
                "条件を変えるか、新しい問い合わせを登録してください。",
              )
            : `<div class="workflow-list">${list
                .map((i) => {
                  const c = byId(state.customers, i.customerId)
                  const od = state.orders.find((o) => o.orderNo === i.orderNo)
                  return `
              <article class="workflow-item">
                <div class="workflow-top">
                  <div class="workflow-title-wrap">
                    <h3 class="workflow-name">${esc(c ? c.name : "（削除済み顧客）")}${c ? `<span class="line-name">LINE：${esc(c.lineName)}</span>` : ""}</h3>
                    ${badge(INQ_STATUS[i.status].label, INQ_STATUS[i.status].cls)}${badge(i.category, "badge-candidate")}
                  </div>
                  <span class="badge badge-outline">${esc(i.date)} ${esc(i.time)}</span>
                </div>
                <p class="workflow-notes chat-bubble">${esc(i.message)}</p>
                <div class="workflow-meta">
                  <span><strong>担当：</strong>${esc(i.assignee || "未割当")}</span>
                  <span><strong>注文：</strong>${od ? `${esc(od.orderNo)} ${badge(SHIP[od.ship].label, SHIP[od.ship].cls)}` : "紐付けなし"}</span>
                  <span><strong>初回応答：</strong>${i.firstResponseMin != null ? `${i.firstResponseMin}分` : "未応答"}</span>
                </div>
                <div class="workflow-actions">
                  <button type="button" class="btn btn-sm" data-act="inq-edit" data-id="${esc(i.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-act="inq-del" data-id="${esc(i.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
        }
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">顧客一覧（友だち）</h2>
            <p class="card-subtitle">注文回数・累計購入額は注文メモから自動集計されます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="cu-add">＋ 顧客を追加</button>
        </div>
        ${
          state.customers.length === 0
            ? emptyState("顧客がいません", "「＋ 顧客を追加」から登録してください。")
            : `<div class="workflow-list">${state.customers
                .map((c) => {
                  const od = ordersOf(c.id)
                  const total = od.reduce((s, o) => s + num(o.amount), 0)
                  const count = state.inquiries.filter((i) => i.customerId === c.id).length
                  return `
              <article class="workflow-item">
                <div class="workflow-top">
                  <div class="workflow-title-wrap">
                    <h3 class="workflow-name">${esc(c.name)}<span class="line-name">LINE：${esc(c.lineName)}</span></h3>
                    ${od.length >= 2 ? badge("リピーター", "badge-done") : ""}
                    ${String(c.tags || "")
                      .split(",")
                      .filter(Boolean)
                      .map((tg) => badge(tg.trim(), "badge-muted"))
                      .join("")}
                  </div>
                  <span class="badge badge-outline">累計 ${formatYen(total)}</span>
                </div>
                <div class="workflow-meta">
                  <span><strong>注文：</strong>${od.length}回</span>
                  <span><strong>問い合わせ：</strong>${count}件</span>
                  <span><strong>友だち追加：</strong>${esc(c.firstContact)}</span>
                  <span><strong>メール：</strong>${esc(c.email || "未登録")}</span>
                </div>
                ${c.note ? `<p class="workflow-notes">${esc(c.note)}</p>` : ""}
                <div class="workflow-actions">
                  <button type="button" class="btn btn-sm" data-act="cu-edit" data-id="${esc(c.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-act="cu-del" data-id="${esc(c.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
        }
      </div>`
  }

  function inquiryFields(customerId) {
    return [
      { key: "customerId", label: "顧客", type: "select", options: customerOptions() },
      { key: "date", label: "受信日", type: "date", half: true, required: true },
      { key: "time", label: "受信時刻", type: "time", half: true, required: true },
      {
        key: "category",
        label: "カテゴリ",
        type: "select",
        half: true,
        options: CATEGORIES.map((c) => ({ value: c, label: c })),
      },
      {
        key: "status",
        label: "状態",
        type: "select",
        half: true,
        options: INQ_FLOW.map((k) => ({ value: k, label: INQ_STATUS[k].label })),
      },
      { key: "message", label: "問い合わせ内容", type: "textarea", required: true },
      { key: "assignee", label: "担当者", half: true, placeholder: "例：スタッフA（岡田）" },
      {
        key: "orderNo",
        label: "紐付ける注文",
        type: "select",
        half: true,
        options: orderOptions(customerId),
      },
    ]
  }
  onClick("inq-add", () => {
    if (state.customers.length === 0) {
      showToast("先に顧客を追加してください。")
      return
    }
    const cid = state.customers[0].id
    openForm({
      title: "問い合わせを登録",
      fields: inquiryFields(),
      values: { customerId: cid, date: todayStr(), time: nowHm(), category: "配送", status: "new" },
      submitLabel: "登録する",
      onSubmit: (v) => {
        state.inquiries.unshift({ id: uid("iq"), ...v, firstResponseMin: null })
        refresh("inquiries")
        showToast("問い合わせを登録しました")
      },
    })
  })
  onClick("inq-edit", (el) => {
    const i = byId(state.inquiries, el.getAttribute("data-id"))
    if (!i) return
    openForm({
      title: "問い合わせを編集",
      fields: inquiryFields(i.customerId),
      values: i,
      onSubmit: (v) => {
        Object.assign(i, v)
        refresh("inquiries")
        showToast("問い合わせを更新しました")
      },
    })
  })
  onClick("inq-del", (el) => {
    const i = byId(state.inquiries, el.getAttribute("data-id"))
    if (!i || !window.confirm("この問い合わせを削除しますか？")) return
    state.inquiries = state.inquiries.filter((x) => x.id !== i.id)
    refresh("inquiries")
    showToast("問い合わせを削除しました")
  })
  onInput("inq-query", (el) => {
    state.filters.query = el.value
    refresh("inquiries")
  })
  onChange("inq-status", (el) => {
    state.filters.status = el.value
    refresh("inquiries")
  })
  onChange("inq-category", (el) => {
    state.filters.category = el.value
    refresh("inquiries")
  })

  function customerFields() {
    return [
      { key: "name", label: "氏名", required: true, half: true, placeholder: "例：山田 花子" },
      { key: "lineName", label: "LINE表示名", half: true },
      { key: "email", label: "メールアドレス", type: "email" },
      { key: "tags", label: "タグ（カンマ区切り）", placeholder: "例：リピーター,敏感肌" },
      { key: "firstContact", label: "友だち追加日", type: "date" },
      { key: "note", label: "メモ", type: "textarea" },
    ]
  }
  onClick("cu-add", () => {
    openForm({
      title: "顧客を追加",
      fields: customerFields(),
      values: { firstContact: todayStr() },
      submitLabel: "追加する",
      onSubmit: (v) => {
        state.customers.unshift({ id: uid("cu"), ...v })
        refresh("inquiries")
        showToast("顧客を追加しました")
      },
    })
  })
  onClick("cu-edit", (el) => {
    const c = byId(state.customers, el.getAttribute("data-id"))
    if (!c) return
    openForm({
      title: "顧客を編集",
      fields: customerFields(),
      values: c,
      onSubmit: (v) => {
        Object.assign(c, v)
        refresh("inquiries")
        showToast("顧客を更新しました")
      },
    })
  })
  onClick("cu-del", (el) => {
    const c = byId(state.customers, el.getAttribute("data-id"))
    if (!c || !window.confirm(`顧客「${c.name}」を削除しますか？（問い合わせ・注文は残ります）`))
      return
    state.customers = state.customers.filter((x) => x.id !== c.id)
    refresh("inquiries")
    showToast("顧客を削除しました")
  })

  // ----- タブ2：自動案内フロー＆EC注文紐付けメモ -----
  function matchFlow(message) {
    const text = String(message || "")
    if (!text.trim()) return null
    return (
      state.flows.find(
        (f) =>
          f.enabled &&
          String(f.keywords)
            .split(/[,、]/)
            .map((k) => k.trim())
            .filter(Boolean)
            .some((k) => text.includes(k)),
      ) || null
    )
  }
  function fillReply(reply, customerId) {
    const c = byId(state.customers, customerId)
    const od = ordersOf(customerId).sort((a, b) => b.orderedAt.localeCompare(a.orderedAt))[0]
    return String(reply)
      .replace(/\{name\}/g, c ? c.name : "お客")
      .replace(/\{orderNo\}/g, od ? od.orderNo : "（注文番号）")
      .replace(/\{ship\}/g, od ? SHIP[od.ship].label : "確認中")
  }
  function simResultHtml() {
    const sim = state.sim
    const hit = matchFlow(sim.message)
    if (!sim.message.trim())
      return `<p class="form-hint">メッセージを入力すると、自動で返信が表示されます。</p>`
    if (!hit)
      return `<div class="chat-bubble bot-miss"><strong>該当フローなし</strong><br />有人対応へ引き継ぎます。（問い合わせ一覧の「未対応」に登録されます）</div>`
    return `<div class="chat-bubble bot-hit"><span class="form-hint">適用フロー：${esc(hit.name)}</span><br />${esc(fillReply(hit.reply, sim.customerId)).replace(/\n/g, "<br />")}</div>`
  }

  function renderFlows(panel) {
    const sim = state.sim
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">自動案内フローのテスト</h2>
          <p class="card-subtitle">お客様がLINEで送りそうな文を入れて、どの自動返信が返るか確認できます。</p>
          <div class="form-group">
            <label class="form-label" for="sim-customer">お客様（差し込み情報に使用）</label>
            <select id="sim-customer" class="form-select" data-change="sim-customer">${opts(customerOptions(), sim.customerId)}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="sim-message">お客様のメッセージ</label>
            <textarea id="sim-message" class="form-textarea" data-input="sim-message">${esc(sim.message)}</textarea>
          </div>
          <div id="sim-result">${simResultHtml()}</div>
          <p class="form-hint" style="margin-top:8px;">※この画面からLINEへ実際に送信されることはありません。</p>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">自動案内フロー</h2>
              <p class="card-subtitle">キーワードに一致すると返信文を自動で返します。{name}・{orderNo}・{ship}が差し込めます。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-act="flow-add">＋ フローを追加</button>
          </div>
          <div class="workflow-list">
            ${state.flows
              .map(
                (fl) => `
              <article class="workflow-item">
                <div class="workflow-top">
                  <div class="workflow-title-wrap">
                    <h3 class="workflow-name">${esc(fl.name)}</h3>
                    ${fl.enabled ? badge("有効", "badge-done") : badge("停止中", "badge-muted")}
                  </div>
                  <span class="badge badge-outline">利用 ${num(fl.hits)}回</span>
                </div>
                <div class="workflow-meta"><span><strong>キーワード：</strong>${esc(fl.keywords)}</span></div>
                <p class="workflow-notes">${esc(fl.reply)}</p>
                <div class="workflow-actions">
                  <button type="button" class="btn btn-sm" data-act="flow-toggle" data-id="${esc(fl.id)}">${fl.enabled ? "停止する" : "有効にする"}</button>
                  <button type="button" class="btn btn-sm" data-act="flow-edit" data-id="${esc(fl.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-act="flow-del" data-id="${esc(fl.id)}">削除</button>
                </div>
              </article>`,
              )
              .join("")}
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">EC注文メモ（注文番号の紐付け）</h2>
            <p class="card-subtitle">ECカートの注文情報をメモ登録しておくと、問い合わせ・自動返信と注文番号で紐付きます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="ord-add">＋ 注文メモを追加</button>
        </div>
        ${
          state.orders.length === 0
            ? emptyState("注文メモがありません", "「＋ 注文メモを追加」から登録してください。")
            : `<div class="table-scroll"><table class="quota-table">
          <thead><tr><th>注文番号</th><th>顧客</th><th>注文日</th><th>商品</th><th>金額</th><th>配送</th><th>メモ</th><th>操作</th></tr></thead>
          <tbody>
            ${[...state.orders]
              .sort((a, b) => b.orderedAt.localeCompare(a.orderedAt))
              .map(
                (o) => `<tr>
              <td>${esc(o.orderNo)}</td><td>${esc(customerName(o.customerId))}</td><td>${esc(o.orderedAt)}</td>
              <td>${esc(o.items)}</td><td>${formatYen(o.amount)}</td>
              <td>${badge(SHIP[o.ship].label, SHIP[o.ship].cls)}</td><td>${esc(o.memo)}</td>
              <td class="td-actions"><button type="button" class="btn btn-sm" data-act="ord-edit" data-id="${esc(o.id)}">編集</button> <button type="button" class="btn btn-sm btn-danger" data-act="ord-del" data-id="${esc(o.id)}">削除</button></td>
            </tr>`,
              )
              .join("")}
          </tbody></table></div>`
        }
      </div>`
  }

  onChange("sim-customer", (el) => {
    state.sim.customerId = el.value
    persistState()
    $("sim-result").innerHTML = simResultHtml()
  })
  onInput("sim-message", (el) => {
    state.sim.message = el.value
    persistState()
    $("sim-result").innerHTML = simResultHtml()
  })

  function flowFields() {
    return [
      { key: "name", label: "フロー名", required: true, placeholder: "例：配送状況の案内" },
      {
        key: "keywords",
        label: "キーワード（カンマ区切り）",
        required: true,
        placeholder: "例：届かない,配送,発送",
      },
      {
        key: "reply",
        label: "自動返信文",
        type: "textarea",
        rows: 5,
        required: true,
        hint: "差し込み：{name}（顧客名）／{orderNo}（直近の注文番号）／{ship}（配送状況）",
      },
      {
        key: "enabled",
        label: "状態",
        type: "select",
        options: [
          { value: "1", label: "有効" },
          { value: "0", label: "停止中" },
        ],
      },
    ]
  }
  onClick("flow-add", () => {
    openForm({
      title: "自動案内フローを追加",
      fields: flowFields(),
      values: { enabled: "1" },
      submitLabel: "追加する",
      onSubmit: (v) => {
        state.flows.push({
          id: uid("fl"),
          name: v.name,
          keywords: v.keywords,
          reply: v.reply,
          enabled: v.enabled === "1",
          hits: 0,
        })
        refresh("flows")
        showToast("フローを追加しました")
      },
    })
  })
  onClick("flow-edit", (el) => {
    const fl = byId(state.flows, el.getAttribute("data-id"))
    if (!fl) return
    openForm({
      title: "自動案内フローを編集",
      fields: flowFields(),
      values: { ...fl, enabled: fl.enabled ? "1" : "0" },
      onSubmit: (v) => {
        Object.assign(fl, {
          name: v.name,
          keywords: v.keywords,
          reply: v.reply,
          enabled: v.enabled === "1",
        })
        refresh("flows")
        showToast("フローを更新しました")
      },
    })
  })
  onClick("flow-toggle", (el) => {
    const fl = byId(state.flows, el.getAttribute("data-id"))
    if (!fl) return
    fl.enabled = !fl.enabled
    refresh("flows")
    showToast(`「${fl.name}」を${fl.enabled ? "有効" : "停止"}にしました`)
  })
  onClick("flow-del", (el) => {
    const fl = byId(state.flows, el.getAttribute("data-id"))
    if (!fl || !window.confirm(`フロー「${fl.name}」を削除しますか？`)) return
    state.flows = state.flows.filter((x) => x.id !== fl.id)
    refresh("flows")
    showToast("フローを削除しました")
  })

  function orderFields() {
    return [
      {
        key: "orderNo",
        label: "注文番号",
        required: true,
        half: true,
        placeholder: "例：HD-10802",
      },
      { key: "customerId", label: "顧客", type: "select", half: true, options: customerOptions() },
      { key: "orderedAt", label: "注文日", type: "date", half: true },
      { key: "amount", label: "金額（円）", type: "number", min: 0, half: true },
      { key: "items", label: "商品", required: true },
      {
        key: "ship",
        label: "配送状況",
        type: "select",
        options: Object.entries(SHIP).map(([value, v]) => ({ value, label: v.label })),
      },
      { key: "memo", label: "メモ（対応履歴など）", type: "textarea" },
    ]
  }
  onClick("ord-add", () => {
    if (state.customers.length === 0) {
      showToast("先に顧客を追加してください。")
      return
    }
    openForm({
      title: "注文メモを追加",
      fields: orderFields(),
      values: {
        customerId: state.customers[0].id,
        orderedAt: todayStr(),
        amount: 5000,
        ship: "preparing",
      },
      submitLabel: "追加する",
      onSubmit: (v) => {
        state.orders.unshift({ id: uid("od"), ...v })
        refresh("flows")
        showToast("注文メモを追加しました")
      },
    })
  })
  onClick("ord-edit", (el) => {
    const o = byId(state.orders, el.getAttribute("data-id"))
    if (!o) return
    openForm({
      title: "注文メモを編集",
      fields: orderFields(),
      values: o,
      onSubmit: (v) => {
        Object.assign(o, v)
        refresh("flows")
        showToast("注文メモを更新しました")
      },
    })
  })
  onClick("ord-del", (el) => {
    const o = byId(state.orders, el.getAttribute("data-id"))
    if (!o || !window.confirm(`注文「${o.orderNo}」のメモを削除しますか？`)) return
    state.orders = state.orders.filter((x) => x.id !== o.id)
    refresh("flows")
    showToast("注文メモを削除しました")
  })

  // ----- タブ3：対応ステータス・リピート集計 -----
  function renderStatus(panel) {
    const inqs = state.inquiries
    const cnt = (s) => inqs.filter((i) => i.status === s).length
    const responded = inqs.filter((i) => i.firstResponseMin != null)
    const avgResp = responded.length
      ? Math.round(responded.reduce((s, i) => s + num(i.firstResponseMin), 0) / responded.length)
      : 0
    const buyers = state.customers
      .map((c) => {
        const od = ordersOf(c.id)
        return {
          c,
          count: od.length,
          total: od.reduce((s, o) => s + num(o.amount), 0),
          last:
            od
              .map((o) => o.orderedAt)
              .sort()
              .pop() || "",
        }
      })
      .filter((b) => b.count > 0)
    const repeaters = buyers.filter((b) => b.count >= 2)
    const totalSales = buyers.reduce((s, b) => s + b.total, 0)
    const ranking = [...buyers].sort((a, b) => b.total - a.total)
    const catCount = CATEGORIES.map((c) => ({ c, n: inqs.filter((i) => i.category === c).length }))
    const maxCat = Math.max(1, ...catCount.map((x) => x.n))
    panel.innerHTML = `
      <div class="kpi-grid">
        ${kpi("未対応", `${cnt("new")} 件`, "すぐに返信が必要", cnt("new") ? "danger" : "")}
        ${kpi("対応中", `${cnt("doing")} 件`, "回答待ち・確認中", "accent")}
        ${kpi("完了率", `${pct(cnt("done"), inqs.length)} %`, `完了 ${cnt("done")}件 / 全${inqs.length}件`, "success")}
        ${kpi("平均 初回応答", `${avgResp} 分`, `${responded.length}件の平均`, "primary")}
      </div>
      <div class="card">
        <h2 class="card-title">対応ステータスボード</h2>
        <p class="card-subtitle">カードのボタンで対応を進めます。未対応→対応中へ進める時に初回応答までの時間を記録します。</p>
        <div class="kanban">
          ${INQ_FLOW.map((st) => {
            const col = inqs.filter((i) => i.status === st)
            return `<section class="kanban-col"><h3 class="kanban-title">${INQ_STATUS[st].label}<span class="kanban-count">${col.length}</span></h3>
              ${
                col.length === 0
                  ? `<p class="form-hint">なし</p>`
                  : col
                      .map((i) => {
                        const idx = INQ_FLOW.indexOf(st)
                        return `<article class="kanban-card">
                          <div class="kanban-card-top">${badge(i.category, "badge-candidate")}<span class="form-hint">${esc(i.date)} ${esc(i.time)}</span></div>
                          <strong class="kanban-card-title">${esc(customerName(i.customerId))}</strong>
                          <span class="form-hint">${esc(i.message.length > 44 ? i.message.slice(0, 44) + "…" : i.message)}</span>
                          <div class="btn-row">
                            ${idx > 0 ? `<button type="button" class="btn btn-sm" data-act="inq-move" data-dir="-1" data-id="${esc(i.id)}">◀ 戻す</button>` : ""}
                            ${idx < 2 ? `<button type="button" class="btn btn-sm btn-primary" data-act="inq-move" data-dir="1" data-id="${esc(i.id)}">${idx === 0 ? "対応開始 ▶" : "完了 ▶"}</button>` : ""}
                          </div>
                        </article>`
                      })
                      .join("")
              }</section>`
          }).join("")}
        </div>
      </div>
      <div class="kpi-grid">
        ${kpi("購入顧客数", `${buyers.length} 人`, `友だち全${state.customers.length}人中`, "primary")}
        ${kpi("リピート率", `${pct(repeaters.length, buyers.length)} %`, `2回以上購入：${repeaters.length}人`, "success")}
        ${kpi("平均購入回数", `${buyers.length ? (buyers.reduce((s, b) => s + b.count, 0) / buyers.length).toFixed(1) : "0.0"} 回`, "購入顧客1人あたり", "accent")}
        ${kpi("顧客あたり累計購入額", formatYen(buyers.length ? totalSales / buyers.length : 0), `売上合計 ${formatYen(totalSales)}`, "primary")}
      </div>
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">問い合わせカテゴリ別の件数</h2>
          <div class="bar-chart">${catCount.map((x) => barRow(x.c, `${x.n}件`, (x.n / maxCat) * 100, "gas")).join("")}</div>
        </div>
        <div class="card">
          <h2 class="card-title">自動案内フローの利用回数</h2>
          <div class="bar-chart">${(() => {
            const mx = Math.max(1, ...state.flows.map((f) => num(f.hits)))
            return state.flows
              .map((f) =>
                barRow(
                  f.name,
                  `${num(f.hits)}回${f.enabled ? "" : "（停止中）"}`,
                  (num(f.hits) / mx) * 100,
                  f.enabled ? "saas" : "warn",
                ),
              )
              .join("")
          })()}</div>
        </div>
      </div>
      <div class="card">
        <h2 class="card-title">リピート顧客ランキング（累計購入額順）</h2>
        ${
          ranking.length === 0
            ? emptyState(
                "購入データがありません",
                "「自動案内フロー・注文紐付け」タブで注文メモを追加してください。",
              )
            : `<div class="table-scroll"><table class="quota-table">
          <thead><tr><th>順位</th><th>顧客</th><th>注文回数</th><th>累計購入額</th><th>直近の注文日</th><th>区分</th></tr></thead>
          <tbody>${ranking
            .map(
              (b, i) =>
                `<tr><td>${i + 1}</td><td>${esc(b.c.name)}</td><td>${b.count}回</td><td>${formatYen(b.total)}</td><td>${esc(b.last)}</td><td>${b.count >= 2 ? badge("リピーター", "badge-done") : badge("初回購入", "badge-muted")}</td></tr>`,
            )
            .join("")}</tbody></table></div>`
        }
      </div>`
  }
  onClick("inq-move", (el) => {
    const i = byId(state.inquiries, el.getAttribute("data-id"))
    if (!i) return
    const dir = Number(el.getAttribute("data-dir"))
    const next = INQ_FLOW[INQ_FLOW.indexOf(i.status) + dir]
    if (!next) return
    if (i.status === "new" && next === "doing" && i.firstResponseMin == null) {
      openForm({
        title: "対応開始：初回応答の記録",
        intro: `${customerName(i.customerId)}様の問い合わせに初回返信するまでにかかった時間を記録します。`,
        fields: [
          { key: "min", label: "初回応答までの時間（分）", type: "number", min: 0, required: true },
        ],
        values: { min: 10 },
        submitLabel: "対応を開始する",
        onSubmit: (v) => {
          i.firstResponseMin = Math.max(0, Math.round(v.min))
          i.status = "doing"
          refresh("status")
          showToast("対応中にしました")
        },
      })
      return
    }
    i.status = next
    refresh("status")
    showToast(`「${INQ_STATUS[next].label}」にしました`)
  })

  // ----- CSVデータセット -----
  const DATASETS = [
    {
      key: "inquiries",
      label: "問い合わせ",
      headers: [
        "ID",
        "受信日",
        "受信時刻",
        "顧客",
        "カテゴリ",
        "内容",
        "状態",
        "担当者",
        "注文番号",
        "初回応答(分)",
      ],
      row: (i) => [
        i.id,
        i.date,
        i.time,
        customerName(i.customerId),
        i.category,
        i.message,
        INQ_STATUS[i.status].label,
        i.assignee,
        i.orderNo,
        i.firstResponseMin == null ? "" : i.firstResponseMin,
      ],
    },
    {
      key: "customers",
      label: "顧客",
      headers: [
        "ID",
        "氏名",
        "LINE表示名",
        "メール",
        "タグ",
        "友だち追加日",
        "メモ",
        "注文回数",
        "累計購入額",
      ],
      row: (c) => [
        c.id,
        c.name,
        c.lineName,
        c.email,
        c.tags,
        c.firstContact,
        c.note,
        ordersOf(c.id).length,
        ordersOf(c.id).reduce((s, o) => s + num(o.amount), 0),
      ],
    },
    {
      key: "orders",
      label: "注文メモ",
      headers: ["ID", "注文番号", "顧客", "注文日", "商品", "金額", "配送状況", "メモ"],
      row: (o) => [
        o.id,
        o.orderNo,
        customerName(o.customerId),
        o.orderedAt,
        o.items,
        o.amount,
        SHIP[o.ship].label,
        o.memo,
      ],
    },
    {
      key: "flows",
      label: "自動案内フロー",
      headers: ["ID", "フロー名", "キーワード", "返信文", "状態", "利用回数"],
      row: (f) => [f.id, f.name, f.keywords, f.reply, f.enabled ? "有効" : "停止中", f.hits],
    },
  ]

  const TABS = [
    { id: "inquiries", render: renderInquiries },
    { id: "flows", render: renderFlows },
    { id: "status", render: renderStatus },
    { id: "data", render: renderDataTab },
  ]

  // ===== 起動 =====
  state = loadState()
  renderAll()
  initFolderHandle()
})()
