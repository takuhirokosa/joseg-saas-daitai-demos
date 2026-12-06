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

  // ===== カミナシ代替：現場点検・チェックリスト＆異常報告アプリ =====
  const STORAGE_KEY = "joseg_kaminashi_daitai_v1"
  const FS_DB_NAME = "kaminashi-daitai-fs-db"
  const SAVE_FILENAME = "kaminashi-daitai-data.json"
  const FILE_PREFIX = "kaminashi-daitai"
  const ARRAY_KEYS = ["templates", "records", "actions"]
  const OBJECT_KEYS = ["filters", "inspect"]
  const KEEP_ON_RESET = []

  const JUDGE = {
    ok: { label: "良", cls: "badge-done" },
    ng: { label: "否（異常）", cls: "badge-danger" },
    na: { label: "該当なし", cls: "badge-muted" },
  }
  const ACTION_STATUS = {
    open: { label: "未対応", cls: "badge-danger" },
    doing: { label: "対応中", cls: "badge-keep" },
    done: { label: "完了", cls: "badge-done" },
  }
  const ACTION_FLOW = ["open", "doing", "done"]

  // 項目の書式：「項目名」→良否チェック／「項目名|下限|上限|単位」→数値の範囲判定
  function parseItems(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, min, max, unit] = line.split("|").map((s) => s.trim())
        if (min !== undefined && min !== "" && max !== undefined && max !== "") {
          return { name, type: "number", min: num(min), max: num(max), unit: unit || "" }
        }
        return { name, type: "check" }
      })
  }
  function itemsToText(items) {
    return items
      .map((it) =>
        it.type === "number" ? `${it.name}|${it.min}|${it.max}|${it.unit || ""}` : it.name,
      )
      .join("\n")
  }
  function judgeNumber(item, value) {
    if (value === "" || value == null || !Number.isFinite(Number(value))) return null
    const v = Number(value)
    return v >= item.min && v <= item.max ? "ok" : "ng"
  }

  function createSampleState() {
    const t = todayStr()
    const tpl = (id, name, category, text) => ({ id, name, category, items: parseItems(text) })
    const templates = [
      tpl(
        "tp-1",
        "工場 開店前 衛生点検（日次）",
        "食品工場",
        "手洗い設備の石けん・消毒液の補充\n床・排水溝の清掃状態\n冷蔵庫庫内温度|0|5|℃\n冷凍庫庫内温度|-25|-18|℃\n作業者の健康状態申告の確認",
      ),
      tpl(
        "tp-2",
        "厨房 加熱調理 温度記録",
        "飲食店",
        "ハンバーグ 中心温度|75|100|℃\nフライヤー油温|160|180|℃\n調理器具の洗浄・殺菌\n食材の消費期限・保管温度の確認",
      ),
      tpl(
        "tp-3",
        "フォークリフト 始業前点検",
        "物流倉庫",
        "ブレーキ・ハンドルの作動\nフォーク・マストの損傷\n油圧オイル・バッテリー液の漏れ\nヘッドライト・警告灯の点灯\nタイヤ空気圧|700|900|kPa",
      ),
      tpl(
        "tp-4",
        "店舗 閉店後 防火・施錠点検",
        "小売店舗",
        "火元（ガス・IH）の元栓閉鎖\n消火器の設置位置・使用期限\n非常口・避難経路の確保\nシャッター・裏口の施錠\nレジ金庫の施錠",
      ),
      tpl(
        "tp-5",
        "介護施設 夜間巡視チェック",
        "介護施設",
        "居室内の室温|20|26|℃\n居室内の湿度|40|70|%\n転倒・転落リスクの確認\n非常ボタン・ナースコールの動作\n共用部の消灯・施錠",
      ),
      tpl(
        "tp-6",
        "貯水槽・空調設備 月次点検",
        "ビル管理",
        "受水槽の残留塩素|0.1|1.0|mg/L\n貯湯槽の温度|60|70|℃\nエアコンフィルターの汚れ\n配管・バルブの水漏れ\n制御盤の異常表示",
      ),
    ]
    const mk = (id, offset, templateId, location, inspector, overrides) => {
      const tp = templates.find((x) => x.id === templateId)
      const results = tp.items.map((it, i) => {
        if (it.type === "number") {
          const value =
            overrides && overrides[i] != null
              ? overrides[i]
              : Math.round(((it.min + it.max) / 2) * 10) / 10
          return {
            name: it.name,
            type: "number",
            unit: it.unit,
            min: it.min,
            max: it.max,
            value,
            judge: judgeNumber(it, value),
          }
        }
        const judge = overrides && overrides[i] != null ? overrides[i] : "ok"
        return { name: it.name, type: "check", judge }
      })
      const ngCount = results.filter((r) => r.judge === "ng").length
      return {
        id,
        date: addDays(t, offset),
        templateId,
        templateName: tp.name,
        location,
        inspector,
        results,
        ngCount,
        status: ngCount > 0 ? "anomaly" : "pass",
      }
    }
    const records = [
      mk("rc-1", -14, "tp-1", "川崎工場 第1ライン", "佐藤 健一", null),
      mk("rc-2", -11, "tp-3", "市川物流センター B棟", "高橋 大輔", { 4: 620 }),
      mk("rc-3", -8, "tp-2", "レストラン山手 厨房", "鈴木 美咲", { 0: 68.5 }),
      mk("rc-4", -5, "tp-5", "グリーンホーム横浜 2階", "伊藤 真由", null),
      mk("rc-5", -2, "tp-1", "川崎工場 第1ライン", "田中 浩二", { 2: 7.2, 4: "ng" }),
      mk("rc-6", -1, "tp-6", "大和ビル 屋上機械室", "渡辺 剛", { 0: 0.05 }),
    ]
    const act = (id, recordId, title, assignee, dueOffset, status, note, createdOffset) => ({
      id,
      recordId,
      title,
      assignee,
      due: addDays(t, dueOffset),
      status,
      note,
      createdAt: addDays(t, createdOffset),
    })
    const actions = [
      act(
        "ac-1",
        "rc-2",
        "市川物流センターB棟 フォークリフト3号機のタイヤ空気圧不足（620kPa）→空気圧調整",
        "高橋 大輔",
        -8,
        "done",
        "調整済み。月次で空気圧を再測定する。",
        -11,
      ),
      act(
        "ac-2",
        "rc-3",
        "レストラン山手 ハンバーグの中心温度68.5℃（基準75℃以上）→再加熱・調理手順の再教育",
        "鈴木 美咲",
        -5,
        "done",
        "加熱時間を2分延長。全スタッフへ周知済み。",
        -8,
      ),
      act(
        "ac-3",
        "rc-5",
        "川崎工場 冷蔵庫庫内温度7.2℃（基準0〜5℃）→コンプレッサー点検を依頼",
        "佐藤 健一",
        1,
        "doing",
        "メーカーへ点検を依頼済み。内容物は予備冷蔵庫へ退避。",
        -2,
      ),
      act(
        "ac-4",
        "rc-5",
        "川崎工場 作業者の健康状態申告が未提出→朝礼で再周知",
        "田中 浩二",
        -1,
        "open",
        "",
        -2,
      ),
      act(
        "ac-5",
        "rc-6",
        "大和ビル 受水槽の残留塩素0.05mg/L（基準0.1〜1.0）→次亜塩素酸の注入量調整",
        "渡辺 剛",
        2,
        "open",
        "水質検査会社へ連絡予定。",
        -1,
      ),
      act(
        "ac-6",
        "",
        "冷凍庫の霜取りと庫内整理（点検で気づいた改善事項）",
        "佐藤 健一",
        7,
        "open",
        "",
        0,
      ),
    ]
    return { templates, records, actions }
  }

  function createDefaultState() {
    return {
      activeTab: "records",
      ...createSampleState(),
      filters: { query: "", result: "all", template: "all", actionStatus: "all" },
      inspect: { templateId: "tp-1", location: "", inspector: "", date: todayStr(), values: {} },
    }
  }

  function templateOptions(withAll) {
    const list = state.templates.map((x) => ({ value: x.id, label: x.name }))
    return withAll ? [{ value: "all", label: "すべてのシート" }, ...list] : list
  }

  // ----- タブ1：点検記録一覧 -----
  function renderRecords(panel) {
    const f = state.filters
    const q = f.query.trim().toLowerCase()
    const total = state.records.length
    const anomaly = state.records.filter((r) => r.status === "anomaly").length
    const openActions = state.actions.filter((a) => a.status !== "done").length
    const list = [...state.records]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((r) => {
        if (f.result !== "all" && r.status !== f.result) return false
        if (f.template !== "all" && r.templateId !== f.template) return false
        if (!q) return true
        return `${r.templateName} ${r.location} ${r.inspector}`.toLowerCase().includes(q)
      })
    panel.innerHTML = `
      <div class="kpi-grid">
        ${kpi("点検記録", `${total} 件`, "登録済みの点検シート実施数", "primary")}
        ${kpi("合格率", `${pct(total - anomaly, total)} %`, `合格 ${total - anomaly}件`, "success")}
        ${kpi("異常あり", `${anomaly} 件`, "否・基準外の項目を含む記録", anomaly ? "danger" : "")}
        ${kpi("是正対応 未完了", `${openActions} 件`, "未対応・対応中の合計", "accent")}
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">点検記録一覧</h2>
            <p class="card-subtitle">実施した点検の結果を一覧で確認します。異常を含む記録は赤く表示され、詳細で項目ごとの判定を見られます。</p>
          </div>
          <button type="button" class="btn btn-primary" data-act="goto-inspect">＋ 点検を実施する</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="rc-search" class="form-input" data-input="rec-query" placeholder="シート名・場所・点検者で検索" value="${esc(f.query)}" />
          <select id="rc-result" class="form-select" data-change="rec-result">
            <option value="all" ${f.result === "all" ? "selected" : ""}>結果：すべて</option>
            <option value="pass" ${f.result === "pass" ? "selected" : ""}>合格のみ</option>
            <option value="anomaly" ${f.result === "anomaly" ? "selected" : ""}>異常ありのみ</option>
          </select>
          <select id="rc-template" class="form-select" data-change="rec-template">${opts(templateOptions(true), f.template)}</select>
        </div>
        ${
          list.length === 0
            ? emptyState("該当する点検記録がありません", "条件を変えるか、点検を実施してください。")
            : `<div class="workflow-list">${list
                .map((r) => {
                  const linked = state.actions.filter((a) => a.recordId === r.id)
                  return `
              <article class="workflow-item ${r.status === "anomaly" ? "is-alert" : ""}">
                <div class="workflow-top">
                  <div class="workflow-title-wrap">
                    <h3 class="workflow-name">${esc(r.templateName)}</h3>
                    ${r.status === "anomaly" ? badge(`異常 ${r.ngCount}件`, "badge-danger") : badge("合格", "badge-done")}
                  </div>
                  <span class="badge badge-outline">${esc(r.date)}</span>
                </div>
                <div class="workflow-meta">
                  <span><strong>場所：</strong>${esc(r.location)}</span>
                  <span><strong>点検者：</strong>${esc(r.inspector)}</span>
                  <span><strong>項目数：</strong>${r.results.length}</span>
                  <span><strong>是正対応：</strong>${linked.length}件</span>
                </div>
                <details class="detail-box">
                  <summary>項目ごとの判定を見る</summary>
                  <ul class="result-list">
                    ${r.results
                      .map(
                        (it) =>
                          `<li class="${it.judge === "ng" ? "ng" : ""}"><span>${esc(it.name)}${it.type === "number" ? `：<strong>${esc(it.value)}${esc(it.unit)}</strong>（基準 ${esc(it.min)}〜${esc(it.max)}${esc(it.unit)}）` : ""}</span>${badge(JUDGE[it.judge].label, JUDGE[it.judge].cls)}</li>`,
                      )
                      .join("")}
                  </ul>
                </details>
                <div class="workflow-actions">
                  <button type="button" class="btn btn-sm btn-danger" data-act="rec-del" data-id="${esc(r.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
        }
      </div>`
  }
  onInput("rec-query", (el) => {
    state.filters.query = el.value
    refresh("records")
  })
  onChange("rec-result", (el) => {
    state.filters.result = el.value
    refresh("records")
  })
  onChange("rec-template", (el) => {
    state.filters.template = el.value
    refresh("records")
  })
  onClick("goto-inspect", () => switchTab("inspect"))
  onClick("rec-del", (el) => {
    const r = byId(state.records, el.getAttribute("data-id"))
    if (!r || !window.confirm(`${r.date}「${r.templateName}」の点検記録を削除しますか？`)) return
    state.records = state.records.filter((x) => x.id !== r.id)
    refresh("records")
    showToast("点検記録を削除しました")
  })

  // ----- タブ2：点検シート作成＆合否入力 -----
  function currentTemplate() {
    return byId(state.templates, state.inspect.templateId) || state.templates[0] || null
  }

  function judgeBadgeHtml(item, value) {
    const j = judgeNumber(item, value)
    if (!j) return `<span class="badge badge-muted">未入力</span>`
    return j === "ok"
      ? `<span class="badge badge-done">範囲内</span>`
      : `<span class="badge badge-danger">基準外：異常</span>`
  }

  function renderInspect(panel) {
    const ins = state.inspect
    const tp = currentTemplate()
    if (tp && ins.templateId !== tp.id) ins.templateId = tp.id
    const formHtml = !tp
      ? emptyState("点検シートがありません", "下の「点検シートの管理」から新規作成してください。")
      : `
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="in-template">点検シート</label><select id="in-template" class="form-select" data-change="ins-template">${opts(templateOptions(false), tp.id)}</select></div>
          <div class="form-group"><label class="form-label" for="in-date">点検日</label><input type="date" id="in-date" class="form-input" data-input="ins-date" value="${esc(ins.date)}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="in-location">場所・設備名 *</label><input type="text" id="in-location" class="form-input" data-input="ins-location" placeholder="例：川崎工場 第1ライン" value="${esc(ins.location)}" /></div>
          <div class="form-group"><label class="form-label" for="in-inspector">点検者 *</label><input type="text" id="in-inspector" class="form-input" data-input="ins-inspector" placeholder="例：佐藤 健一" value="${esc(ins.inspector)}" /></div>
        </div>
        <div class="check-list">
          ${tp.items
            .map((it, i) => {
              const v = ins.values[i]
              if (it.type === "number") {
                return `<div class="check-row">
                  <div class="check-row-name">${i + 1}. ${esc(it.name)}<span class="form-hint">基準：${esc(it.min)}〜${esc(it.max)} ${esc(it.unit)}</span></div>
                  <div class="check-row-input">
                    <input type="number" step="any" inputmode="decimal" class="form-input" id="in-num-${i}" data-input="ins-num" data-idx="${i}" value="${esc(v == null ? "" : v)}" placeholder="測定値" aria-label="${esc(it.name)}の測定値" />
                    <span class="unit">${esc(it.unit)}</span>
                    <span id="in-judge-${i}">${judgeBadgeHtml(it, v)}</span>
                  </div>
                </div>`
              }
              return `<div class="check-row">
                <div class="check-row-name">${i + 1}. ${esc(it.name)}</div>
                <div class="seg" role="radiogroup" aria-label="${esc(it.name)}">
                  ${["ok", "ng", "na"]
                    .map(
                      (j) =>
                        `<button type="button" class="seg-btn ${v === j ? `on-${j}` : ""}" data-act="ins-judge" data-idx="${i}" data-j="${j}" aria-pressed="${v === j}">${JUDGE[j].label}</button>`,
                    )
                    .join("")}
                </div>
              </div>`
            })
            .join("")}
        </div>
        <div id="in-summary" class="info-box">${summaryText(tp)}</div>
        <div class="btn-row" style="margin-top:12px;">
          <button type="button" class="btn btn-primary" data-act="ins-submit">この内容で点検を記録する</button>
          <button type="button" class="btn" data-act="ins-clear">入力をクリア</button>
        </div>`
    panel.innerHTML = `
      <div class="card">
        <h2 class="card-title">点検の実施（合否入力）</h2>
        <p class="card-subtitle">チェック項目は「良／否／該当なし」、数値項目は測定値を入れると基準範囲で自動判定します。異常があると是正対応を自動で起票します。</p>
        ${formHtml}
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">点検シートの管理</h2>
            <p class="card-subtitle">自社の点検項目に合わせたシートを作成できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-act="tpl-add">＋ 点検シートを作成</button>
        </div>
        <div class="workflow-list">
          ${state.templates
            .map(
              (x) => `
            <article class="workflow-item">
              <div class="workflow-top">
                <div class="workflow-title-wrap"><h3 class="workflow-name">${esc(x.name)}</h3>${badge(x.category || "未分類", "badge-candidate")}</div>
                <span class="badge badge-outline">${x.items.length}項目（数値${x.items.filter((i) => i.type === "number").length}）</span>
              </div>
              <div class="workflow-actions">
                <button type="button" class="btn btn-sm" data-act="tpl-use" data-id="${esc(x.id)}">このシートで点検</button>
                <button type="button" class="btn btn-sm" data-act="tpl-edit" data-id="${esc(x.id)}">編集</button>
                <button type="button" class="btn btn-sm btn-danger" data-act="tpl-del" data-id="${esc(x.id)}">削除</button>
              </div>
            </article>`,
            )
            .join("")}
        </div>
      </div>`
  }

  function summaryText(tp) {
    const vals = state.inspect.values
    let answered = 0
    let ng = 0
    tp.items.forEach((it, i) => {
      const v = vals[i]
      if (it.type === "number") {
        const j = judgeNumber(it, v)
        if (j) answered += 1
        if (j === "ng") ng += 1
      } else if (v) {
        answered += 1
        if (v === "ng") ng += 1
      }
    })
    return `入力済み <strong>${answered} / ${tp.items.length}</strong> 項目　／　異常フラグ <strong class="${ng ? "text-danger" : ""}">${ng} 件</strong>${ng ? "（記録すると是正対応を自動起票します）" : ""}`
  }
  function refreshSummary() {
    const tp = currentTemplate()
    const box = $("in-summary")
    if (tp && box) box.innerHTML = summaryText(tp)
  }

  onChange("ins-template", (el) => {
    state.inspect.templateId = el.value
    state.inspect.values = {}
    refresh("inspect")
  })
  onInput("ins-date", (el) => {
    state.inspect.date = el.value
    persistState()
  })
  onInput("ins-location", (el) => {
    state.inspect.location = el.value
    persistState()
  })
  onInput("ins-inspector", (el) => {
    state.inspect.inspector = el.value
    persistState()
  })
  onInput("ins-num", (el) => {
    const tp = currentTemplate()
    const i = Number(el.getAttribute("data-idx"))
    state.inspect.values[i] = el.value === "" ? undefined : Number(el.value)
    const holder = $(`in-judge-${i}`)
    if (tp && holder) holder.innerHTML = judgeBadgeHtml(tp.items[i], el.value)
    refreshSummary()
    persistState()
  })
  onClick("ins-judge", (el) => {
    const i = Number(el.getAttribute("data-idx"))
    state.inspect.values[i] = el.getAttribute("data-j")
    refresh("inspect")
  })
  onClick("ins-clear", () => {
    state.inspect.values = {}
    refresh("inspect")
    showToast("入力をクリアしました")
  })
  onClick("ins-submit", () => {
    const tp = currentTemplate()
    const ins = state.inspect
    if (!tp) return
    if (!ins.location.trim() || !ins.inspector.trim()) {
      showToast("場所・設備名と点検者を入力してください。")
      return
    }
    const missing = tp.items
      .map((it, i) => ({ it, i }))
      .filter(({ it, i }) =>
        it.type === "number" ? judgeNumber(it, ins.values[i]) == null : !ins.values[i],
      )
    if (missing.length) {
      showToast(`未入力の項目があります：${missing.map((m) => m.i + 1).join("・")}番`)
      return
    }
    const results = tp.items.map((it, i) =>
      it.type === "number"
        ? {
            name: it.name,
            type: "number",
            unit: it.unit,
            min: it.min,
            max: it.max,
            value: ins.values[i],
            judge: judgeNumber(it, ins.values[i]),
          }
        : { name: it.name, type: "check", judge: ins.values[i] },
    )
    const ngItems = results.filter((r) => r.judge === "ng")
    const rec = {
      id: uid("rc"),
      date: ins.date || todayStr(),
      templateId: tp.id,
      templateName: tp.name,
      location: ins.location.trim(),
      inspector: ins.inspector.trim(),
      results,
      ngCount: ngItems.length,
      status: ngItems.length ? "anomaly" : "pass",
    }
    state.records.unshift(rec)
    ngItems.forEach((r) => {
      const detail =
        r.type === "number"
          ? `${r.name} ${r.value}${r.unit}（基準${r.min}〜${r.max}${r.unit}）`
          : r.name
      state.actions.unshift({
        id: uid("ac"),
        recordId: rec.id,
        title: `${rec.location}：${detail} → 是正対応が必要`,
        assignee: rec.inspector,
        due: addDays(rec.date, 3),
        status: "open",
        note: "点検の異常判定から自動起票",
        createdAt: rec.date,
      })
    })
    state.inspect.values = {}
    state.inspect.location = ""
    persistState()
    if (ngItems.length) {
      state.activeTab = "actions"
      applyTabVisibility()
      renderTab("actions")
      showToast(`異常${ngItems.length}件を検知しました。是正対応を自動起票しました`)
    } else {
      state.activeTab = "records"
      applyTabVisibility()
      renderTab("records")
      showToast("全項目合格で点検を記録しました")
    }
    persistState()
    window.scrollTo({ top: 0 })
  })

  function templateFields() {
    return [
      {
        key: "name",
        label: "点検シート名",
        required: true,
        placeholder: "例：冷蔵庫 日次温度点検",
      },
      { key: "category", label: "業種・カテゴリ", placeholder: "例：食品工場" },
      {
        key: "itemsText",
        label: "点検項目（1行に1項目）",
        type: "textarea",
        rows: 8,
        required: true,
        hint: "良否チェックは「項目名」だけ。数値の範囲判定は「項目名|下限|上限|単位」（例：冷蔵庫温度|0|5|℃）",
      },
    ]
  }
  onClick("tpl-add", () => {
    openForm({
      title: "点検シートを作成",
      fields: templateFields(),
      values: { itemsText: "例：床の清掃状態\n例：庫内温度|0|5|℃" },
      submitLabel: "作成する",
      onSubmit: (v) => {
        const items = parseItems(v.itemsText)
        if (!items.length) {
          showToast("点検項目を1つ以上入力してください。")
          return false
        }
        const tp = { id: uid("tp"), name: v.name, category: v.category, items }
        state.templates.push(tp)
        state.inspect.templateId = tp.id
        state.inspect.values = {}
        refresh("inspect")
        showToast("点検シートを作成しました")
      },
    })
  })
  onClick("tpl-edit", (el) => {
    const tp = byId(state.templates, el.getAttribute("data-id"))
    if (!tp) return
    openForm({
      title: "点検シートを編集",
      fields: templateFields(),
      values: { name: tp.name, category: tp.category, itemsText: itemsToText(tp.items) },
      onSubmit: (v) => {
        const items = parseItems(v.itemsText)
        if (!items.length) {
          showToast("点検項目を1つ以上入力してください。")
          return false
        }
        Object.assign(tp, { name: v.name, category: v.category, items })
        if (state.inspect.templateId === tp.id) state.inspect.values = {}
        refresh("inspect")
        showToast("点検シートを更新しました（過去の記録はそのまま保持されます）")
      },
    })
  })
  onClick("tpl-use", (el) => {
    state.inspect.templateId = el.getAttribute("data-id")
    state.inspect.values = {}
    refresh("inspect")
    window.scrollTo({ top: 0, behavior: "smooth" })
  })
  onClick("tpl-del", (el) => {
    const tp = byId(state.templates, el.getAttribute("data-id"))
    if (
      !tp ||
      !window.confirm(`点検シート「${tp.name}」を削除しますか？（過去の点検記録は残ります）`)
    )
      return
    state.templates = state.templates.filter((x) => x.id !== tp.id)
    refresh("inspect")
    showToast("点検シートを削除しました")
  })

  // ----- タブ3：是正対応・履歴集計 -----
  function renderActions(panel) {
    const f = state.filters
    const today = todayStr()
    const openCount = state.actions.filter((a) => a.status === "open").length
    const doingCount = state.actions.filter((a) => a.status === "doing").length
    const doneCount = state.actions.filter((a) => a.status === "done").length
    const overdue = state.actions.filter(
      (a) => a.status !== "done" && a.due && a.due < today,
    ).length
    const list = state.actions
      .filter((a) => f.actionStatus === "all" || a.status === f.actionStatus)
      .sort((a, b) => (a.due || "").localeCompare(b.due || ""))

    // 集計
    const byMonth = {}
    state.records.forEach((r) => {
      const m = r.date.slice(0, 7)
      byMonth[m] = byMonth[m] || { total: 0, ng: 0 }
      byMonth[m].total += 1
      if (r.status === "anomaly") byMonth[m].ng += 1
    })
    const months = Object.keys(byMonth).sort()
    const byLocation = {}
    const ngItemCount = {}
    state.records.forEach((r) => {
      if (r.ngCount > 0) byLocation[r.location] = (byLocation[r.location] || 0) + r.ngCount
      r.results
        .filter((it) => it.judge === "ng")
        .forEach((it) => {
          ngItemCount[it.name] = (ngItemCount[it.name] || 0) + 1
        })
    })
    const locRank = Object.entries(byLocation).sort((a, b) => b[1] - a[1])
    const itemRank = Object.entries(ngItemCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
    const maxLoc = Math.max(1, ...locRank.map((x) => x[1]))
    const maxItem = Math.max(1, ...itemRank.map((x) => x[1]))

    panel.innerHTML = `
      <div class="kpi-grid">
        ${kpi("未対応", `${openCount} 件`, "まだ着手していない是正", openCount ? "danger" : "")}
        ${kpi("対応中", `${doingCount} 件`, "修理・再教育などを実施中", "accent")}
        ${kpi("完了", `${doneCount} 件`, "是正完了・再発防止済み", "success")}
        ${kpi("期限超過", `${overdue} 件`, overdue ? "至急ご確認ください" : "超過はありません", overdue ? "danger" : "")}
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">是正対応リスト</h2>
            <p class="card-subtitle">点検で見つかった異常の是正状況を管理します。ステータスを進めると履歴集計にも反映されます。</p>
          </div>
          <button type="button" class="btn btn-primary" data-act="act-add">＋ 是正対応を追加</button>
        </div>
        <div class="filter-bar">
          <select id="ac-status" class="form-select" data-change="act-status">
            <option value="all" ${f.actionStatus === "all" ? "selected" : ""}>状態：すべて</option>
            ${ACTION_FLOW.map((k) => `<option value="${k}" ${f.actionStatus === k ? "selected" : ""}>${ACTION_STATUS[k].label}</option>`).join("")}
          </select>
        </div>
        ${
          list.length === 0
            ? emptyState("是正対応はありません", "点検で異常が見つかるとここに自動で追加されます。")
            : `<div class="workflow-list">${list
                .map((a) => {
                  const st = ACTION_STATUS[a.status]
                  const idx = ACTION_FLOW.indexOf(a.status)
                  const late = a.status !== "done" && a.due && a.due < today
                  const rec = byId(state.records, a.recordId)
                  return `
              <article class="workflow-item ${a.status !== "done" && late ? "is-alert" : ""}">
                <div class="workflow-top">
                  <div class="workflow-title-wrap">
                    <h3 class="workflow-name">${esc(a.title)}</h3>
                    ${badge(st.label, st.cls)}${late ? badge("期限超過", "badge-danger") : ""}
                  </div>
                </div>
                <div class="workflow-meta">
                  <span><strong>担当：</strong>${esc(a.assignee || "未割当")}</span>
                  <span><strong>期限：</strong>${esc(a.due || "未設定")}</span>
                  <span><strong>起票日：</strong>${esc(a.createdAt)}</span>
                  <span><strong>元の点検：</strong>${rec ? `${esc(rec.date)} ${esc(rec.templateName)}` : "手動起票"}</span>
                </div>
                ${a.note ? `<p class="workflow-notes">${esc(a.note)}</p>` : ""}
                <div class="workflow-actions">
                  ${idx > 0 ? `<button type="button" class="btn btn-sm" data-act="act-move" data-dir="-1" data-id="${esc(a.id)}">◀ 戻す</button>` : ""}
                  ${idx < 2 ? `<button type="button" class="btn btn-sm btn-primary" data-act="act-move" data-dir="1" data-id="${esc(a.id)}">${idx === 0 ? "対応を開始 ▶" : "完了にする ▶"}</button>` : ""}
                  <button type="button" class="btn btn-sm" data-act="act-edit" data-id="${esc(a.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-act="act-del" data-id="${esc(a.id)}">削除</button>
                </div>
              </article>`
                })
                .join("")}</div>`
        }
      </div>
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">月別の点検合格率</h2>
          <div class="bar-chart">
            ${
              months.length === 0
                ? `<p class="form-hint">点検記録がありません</p>`
                : months
                    .map((m) => {
                      const d = byMonth[m]
                      return barRow(
                        `${m}（${d.total}件）`,
                        `合格率 ${pct(d.total - d.ng, d.total)}%`,
                        pct(d.total - d.ng, d.total),
                        "gas",
                      )
                    })
                    .join("")
            }
          </div>
        </div>
        <div class="card">
          <h2 class="card-title">場所別の異常件数</h2>
          <div class="bar-chart">
            ${
              locRank.length === 0
                ? `<p class="form-hint">異常の記録はありません</p>`
                : locRank
                    .map(([name, n]) => barRow(name, `${n}件`, (n / maxLoc) * 100, "warn"))
                    .join("")
            }
          </div>
        </div>
      </div>
      <div class="card">
        <h2 class="card-title">異常が多い点検項目ランキング（上位5）</h2>
        <div class="bar-chart">
          ${
            itemRank.length === 0
              ? `<p class="form-hint">異常項目はまだありません</p>`
              : itemRank
                  .map(([name, n]) => barRow(name, `${n}回`, (n / maxItem) * 100, "danger"))
                  .join("")
          }
        </div>
        <div class="info-box">同じ項目の異常が繰り返される場合は、点検頻度の引き上げや設備更新、手順書の見直しを検討しましょう。</div>
      </div>`
  }

  function actionFields() {
    return [
      {
        key: "title",
        label: "是正内容",
        required: true,
        placeholder: "例：冷蔵庫温度の再測定とコンプレッサー点検",
      },
      { key: "assignee", label: "担当者", half: true },
      { key: "due", label: "期限", type: "date", half: true },
      {
        key: "status",
        label: "状態",
        type: "select",
        options: ACTION_FLOW.map((v) => ({ value: v, label: ACTION_STATUS[v].label })),
      },
      { key: "note", label: "対応メモ", type: "textarea" },
    ]
  }
  onClick("act-add", () => {
    openForm({
      title: "是正対応を追加",
      fields: actionFields(),
      values: { due: addDays(todayStr(), 7), status: "open" },
      submitLabel: "追加する",
      onSubmit: (v) => {
        state.actions.unshift({ id: uid("ac"), recordId: "", createdAt: todayStr(), ...v })
        refresh("actions")
        showToast("是正対応を追加しました")
      },
    })
  })
  onClick("act-edit", (el) => {
    const a = byId(state.actions, el.getAttribute("data-id"))
    if (!a) return
    openForm({
      title: "是正対応を編集",
      fields: actionFields(),
      values: a,
      onSubmit: (v) => {
        Object.assign(a, v)
        refresh("actions")
        showToast("是正対応を更新しました")
      },
    })
  })
  onClick("act-move", (el) => {
    const a = byId(state.actions, el.getAttribute("data-id"))
    if (!a) return
    const next = ACTION_FLOW[ACTION_FLOW.indexOf(a.status) + Number(el.getAttribute("data-dir"))]
    if (!next) return
    a.status = next
    refresh("actions")
    showToast(`状態を「${ACTION_STATUS[next].label}」にしました`)
  })
  onClick("act-del", (el) => {
    const a = byId(state.actions, el.getAttribute("data-id"))
    if (!a || !window.confirm("この是正対応を削除しますか？")) return
    state.actions = state.actions.filter((x) => x.id !== a.id)
    refresh("actions")
    showToast("是正対応を削除しました")
  })
  onChange("act-status", (el) => {
    state.filters.actionStatus = el.value
    refresh("actions")
  })

  // ----- CSVデータセット -----
  const DATASETS = [
    {
      key: "records",
      label: "点検記録",
      headers: [
        "ID",
        "点検日",
        "点検シート",
        "場所",
        "点検者",
        "項目数",
        "異常件数",
        "結果",
        "異常項目",
      ],
      row: (r) => [
        r.id,
        r.date,
        r.templateName,
        r.location,
        r.inspector,
        r.results.length,
        r.ngCount,
        r.status === "anomaly" ? "異常あり" : "合格",
        r.results
          .filter((i) => i.judge === "ng")
          .map((i) => i.name)
          .join(" / "),
      ],
    },
    {
      key: "actions",
      label: "是正対応",
      headers: ["ID", "是正内容", "担当者", "期限", "状態", "起票日", "対応メモ", "元の点検ID"],
      row: (a) => [
        a.id,
        a.title,
        a.assignee,
        a.due,
        ACTION_STATUS[a.status].label,
        a.createdAt,
        a.note,
        a.recordId,
      ],
    },
    {
      key: "templates",
      label: "点検シート",
      headers: ["ID", "シート名", "カテゴリ", "項目数", "項目（改行区切り）"],
      row: (x) => [
        x.id,
        x.name,
        x.category,
        x.items.length,
        itemsToText(x.items).replace(/\n/g, " / "),
      ],
    },
  ]

  const TABS = [
    { id: "records", render: renderRecords },
    { id: "inspect", render: renderInspect },
    { id: "actions", render: renderActions },
    { id: "data", render: renderDataTab },
  ]

  // ===== 起動 =====
  state = loadState()
  renderAll()
  initFolderHandle()
})()
