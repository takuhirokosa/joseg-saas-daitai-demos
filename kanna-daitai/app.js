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

  // ===== KANNA代替：現場案件・報告・工程管理ボード =====
  const STORAGE_KEY = "joseg_kanna_daitai_v1"
  const FS_DB_NAME = "kanna-daitai-fs-db"
  const SAVE_FILENAME = "kanna-daitai-data.json"
  const FILE_PREFIX = "kanna-daitai"
  const ARRAY_KEYS = ["projects", "tasks", "reports", "staff"]
  const OBJECT_KEYS = ["filters"]
  const KEEP_ON_RESET = ["staff"]

  const PROJECT_STATUS = {
    planning: { label: "着工前", cls: "badge-candidate" },
    active: { label: "施工中", cls: "badge-done" },
    delayed: { label: "遅延", cls: "badge-danger" },
    done: { label: "完工", cls: "badge-muted" },
  }
  const TASK_STATUS = {
    todo: { label: "未着手", cls: "badge-muted" },
    doing: { label: "進行中", cls: "badge-candidate" },
    done: { label: "完了", cls: "badge-done" },
  }
  const TASK_FLOW = ["todo", "doing", "done"]
  const PRIORITY = {
    high: { label: "高", cls: "badge-danger" },
    mid: { label: "中", cls: "badge-keep" },
    low: { label: "低", cls: "badge-muted" },
  }
  const WEATHERS = ["晴れ", "曇り", "雨", "雪", "強風"]

  function createSampleState() {
    const t = todayStr()
    const projects = [
      {
        id: "pj-1",
        name: "横浜市港北区 M様邸 新築工事（木造2階建）",
        client: "株式会社北斗ホームズ",
        address: "神奈川県横浜市港北区新羽町",
        manager: "佐藤 健一",
        startDate: addDays(t, -62),
        endDate: addDays(t, 48),
        amount: 38500000,
        progress: 58,
        status: "active",
      },
      {
        id: "pj-2",
        name: "渋谷店 カフェ内装改修工事",
        client: "株式会社カフェ・ド・みなと",
        address: "東京都渋谷区道玄坂",
        manager: "鈴木 美咲",
        startDate: addDays(t, -25),
        endDate: addDays(t, 12),
        amount: 12800000,
        progress: 72,
        status: "active",
      },
      {
        id: "pj-3",
        name: "パークハイツ中野 外壁・防水大規模修繕",
        client: "パークハイツ中野管理組合",
        address: "東京都中野区中野",
        manager: "高橋 大輔",
        startDate: addDays(t, -90),
        endDate: addDays(t, -6),
        amount: 64200000,
        progress: 88,
        status: "active",
      },
      {
        id: "pj-4",
        name: "埼玉工場 第2棟 増築工事",
        client: "関東精密工業株式会社",
        address: "埼玉県川口市本蓮",
        manager: "田中 浩二",
        startDate: addDays(t, 14),
        endDate: addDays(t, 150),
        amount: 98000000,
        progress: 0,
        status: "planning",
      },
      {
        id: "pj-5",
        name: "大和ビル5F テナント原状回復工事",
        client: "大和不動産株式会社",
        address: "東京都千代田区神田須田町",
        manager: "伊藤 真由",
        startDate: addDays(t, -9),
        endDate: addDays(t, 6),
        amount: 4650000,
        progress: 41,
        status: "active",
      },
      {
        id: "pj-6",
        name: "緑樹会クリニック 空調設備更新工事",
        client: "医療法人 緑樹会",
        address: "千葉県船橋市本町",
        manager: "渡辺 剛",
        startDate: addDays(t, -40),
        endDate: addDays(t, -10),
        amount: 7300000,
        progress: 100,
        status: "done",
      },
    ]
    const task = (id, projectId, title, assignee, due, priority, status) => ({
      id,
      projectId,
      title,
      assignee,
      due,
      priority,
      status,
    })
    const tasks = [
      task(
        "tk-1",
        "pj-1",
        "上棟後の屋根防水シート施工",
        "佐藤 健一",
        addDays(t, 2),
        "high",
        "doing",
      ),
      task("tk-2", "pj-1", "サッシ・玄関ドア搬入立会い", "高橋 大輔", addDays(t, 5), "mid", "todo"),
      task(
        "tk-3",
        "pj-2",
        "厨房ダクト・給排水の配管検査",
        "鈴木 美咲",
        addDays(t, 1),
        "high",
        "doing",
      ),
      task(
        "tk-4",
        "pj-3",
        "3階南面 外壁タイル張替え・打診検査",
        "高橋 大輔",
        addDays(t, -2),
        "high",
        "doing",
      ),
      task(
        "tk-5",
        "pj-5",
        "原状回復 内装解体・産廃マニフェスト確認",
        "伊藤 真由",
        addDays(t, 3),
        "mid",
        "todo",
      ),
      task(
        "tk-6",
        "pj-4",
        "地盤調査報告書の受領・基礎配筋図の確認",
        "田中 浩二",
        addDays(t, 10),
        "mid",
        "todo",
      ),
      task(
        "tk-7",
        "pj-6",
        "完了検査・引渡し書類一式の作成",
        "渡辺 剛",
        addDays(t, -11),
        "low",
        "done",
      ),
    ]
    const report = (id, offset, projectId, author, weather, workers, hours, content, issues) => ({
      id,
      date: addDays(t, offset),
      projectId,
      author,
      weather,
      workers,
      hours,
      content,
      issues,
    })
    const reports = [
      report(
        "rp-1",
        -5,
        "pj-1",
        "佐藤 健一",
        "晴れ",
        6,
        8,
        "2階床梁の組み上げ完了。屋根垂木の取付け開始。",
        "資材搬入トラックの待機場所が狭く、近隣へ事前連絡済み。",
      ),
      report(
        "rp-2",
        -4,
        "pj-2",
        "鈴木 美咲",
        "曇り",
        4,
        7.5,
        "壁下地ボード貼り・厨房エリアの床防水立上げ。",
        "",
      ),
      report(
        "rp-3",
        -3,
        "pj-3",
        "高橋 大輔",
        "雨",
        5,
        4,
        "降雨のため足場上の作業を中止。共用部の養生点検のみ実施。",
        "雨天で工程が半日遅延。土曜の振替作業を管理組合へ相談。",
      ),
      report(
        "rp-4",
        -2,
        "pj-5",
        "伊藤 真由",
        "晴れ",
        3,
        8,
        "天井・床仕上げ材の撤去、産業廃棄物の分別搬出。",
        "",
      ),
      report(
        "rp-5",
        -1,
        "pj-3",
        "高橋 大輔",
        "晴れ",
        7,
        9,
        "3階南面タイル張替え・シーリング打替え。打診で浮き12か所を補修。",
        "追加補修の見積りを管理組合へ提出予定。",
      ),
      report(
        "rp-6",
        0,
        "pj-2",
        "鈴木 美咲",
        "晴れ",
        5,
        8,
        "カウンター造作・電気配線の結線、照明器具の取付け。",
        "照明器具1点の納期遅れ（3日）。代替品を手配中。",
      ),
    ]
    return {
      projects,
      tasks,
      reports,
      staff: ["佐藤 健一", "鈴木 美咲", "高橋 大輔", "田中 浩二", "伊藤 真由", "渡辺 剛"],
    }
  }

  function createDefaultState() {
    return {
      activeTab: "projects",
      ...createSampleState(),
      filters: {
        projectQuery: "",
        projectStatus: "all",
        taskProject: "all",
        taskAssignee: "all",
        reportProject: "",
        reportFrom: addDays(todayStr(), -7),
        reportTo: todayStr(),
      },
    }
  }

  function effectiveStatus(p) {
    if (p.status === "done") return "done"
    if (p.status === "planning") return "planning"
    if (p.endDate && p.endDate < todayStr() && num(p.progress) < 100) return "delayed"
    return p.status === "delayed" ? "delayed" : "active"
  }
  function projectName(id) {
    const p = byId(state.projects, id)
    return p ? p.name : "（削除済み案件）"
  }
  function projectOptions(withAll) {
    const list = state.projects.map((p) => ({ value: p.id, label: p.name }))
    return withAll ? [{ value: "all", label: "すべての案件" }, ...list] : list
  }
  function staffOptions(withAll) {
    const list = state.staff.map((s) => ({ value: s, label: s }))
    return withAll ? [{ value: "all", label: "全担当者" }, ...list] : list
  }

  // ----- タブ1：プロジェクト一覧＆進捗KPI -----
  function renderProjects(panel) {
    const f = state.filters
    const q = f.projectQuery.trim().toLowerCase()
    const withStatus = state.projects.map((p) => ({ ...p, eff: effectiveStatus(p) }))
    const active = withStatus.filter((p) => p.eff === "active" || p.eff === "delayed")
    const delayed = withStatus.filter((p) => p.eff === "delayed")
    const totalAmount = state.projects.reduce((s, p) => s + num(p.amount), 0)
    const earned = state.projects.reduce((s, p) => s + (num(p.amount) * num(p.progress)) / 100, 0)
    const avgProgress = active.length
      ? Math.round(active.reduce((s, p) => s + num(p.progress), 0) / active.length)
      : 0
    const list = withStatus.filter((p) => {
      if (f.projectStatus !== "all" && p.eff !== f.projectStatus) return false
      if (!q) return true
      return `${p.name} ${p.client} ${p.manager} ${p.address}`.toLowerCase().includes(q)
    })
    panel.innerHTML = `
      <div class="kpi-grid">
        ${kpi("施工中の案件", `${active.length} 件`, `全${state.projects.length}件中（遅延含む）`, "primary")}
        ${kpi("契約金額 合計", formatYen(totalAmount), `出来高 ${formatYen(earned)}（${pct(earned, totalAmount)}%）`, "accent")}
        ${kpi("施工中の平均進捗", `${avgProgress} %`, "着工前・完工は除く", "success")}
        ${kpi("遅延アラート", `${delayed.length} 件`, delayed.length ? "工期超過の案件があります" : "遅延はありません", delayed.length ? "danger" : "")}
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">プロジェクト一覧</h2>
            <p class="card-subtitle">案件ごとの工期・契約金額・進捗率を一覧管理します。工期を過ぎて未完了の案件は自動で「遅延」表示になります。</p>
          </div>
          <button type="button" class="btn btn-primary" data-act="project-add">＋ 案件を追加</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="pj-search" class="form-input" data-input="project-query" placeholder="案件名・発注者・担当・住所で検索" value="${esc(f.projectQuery)}" />
          <select id="pj-status" class="form-select" data-change="project-status">
            <option value="all" ${f.projectStatus === "all" ? "selected" : ""}>状態：すべて</option>
            ${Object.entries(PROJECT_STATUS)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${f.projectStatus === k ? "selected" : ""}>${v.label}</option>`,
              )
              .join("")}
          </select>
        </div>
        ${
          list.length === 0
            ? emptyState(
                "該当する案件がありません",
                "検索条件を変えるか、新しい案件を追加してください。",
              )
            : `<div class="workflow-list">${list
                .map((p) => {
                  const st = PROJECT_STATUS[p.eff]
                  const taskCount = state.tasks.filter((t) => t.projectId === p.id).length
                  const left = p.endDate ? diffDays(todayStr(), p.endDate) : null
                  return `
                <article class="workflow-item">
                  <div class="workflow-top">
                    <div class="workflow-title-wrap">
                      <h3 class="workflow-name">${esc(p.name)}</h3>
                      ${badge(st.label, st.cls)}
                    </div>
                    <span class="badge badge-outline">${formatYen(p.amount)}</span>
                  </div>
                  <div>
                    <div class="bar-row-label"><span>進捗率</span><strong>${num(p.progress)}%</strong></div>
                    ${progressBar(p.progress, p.eff === "delayed" ? "danger" : "")}
                  </div>
                  <div class="workflow-meta">
                    <span><strong>発注者：</strong>${esc(p.client)}</span>
                    <span><strong>現場監督：</strong>${esc(p.manager)}</span>
                    <span><strong>工期：</strong>${esc(p.startDate)} 〜 ${esc(p.endDate)}${left != null && p.eff !== "done" ? `（${left >= 0 ? `残り${left}日` : `${-left}日超過`}）` : ""}</span>
                    <span><strong>現場住所：</strong>${esc(p.address)}</span>
                    <span><strong>タスク：</strong>${taskCount}件</span>
                  </div>
                  <div class="workflow-actions">
                    <button type="button" class="btn btn-sm" data-act="project-progress" data-id="${esc(p.id)}">進捗を更新</button>
                    <button type="button" class="btn btn-sm" data-act="project-edit" data-id="${esc(p.id)}">編集</button>
                    <button type="button" class="btn btn-sm btn-danger" data-act="project-del" data-id="${esc(p.id)}">削除</button>
                  </div>
                </article>`
                })
                .join("")}</div>`
        }
      </div>`
  }

  function projectFields() {
    return [
      {
        key: "name",
        label: "案件名",
        required: true,
        placeholder: "例：横浜市港北区 M様邸 新築工事",
      },
      { key: "client", label: "発注者", half: true, placeholder: "例：株式会社北斗ホームズ" },
      { key: "manager", label: "現場監督", half: true, placeholder: "例：佐藤 健一" },
      { key: "address", label: "現場住所" },
      { key: "startDate", label: "着工日", type: "date", half: true, required: true },
      { key: "endDate", label: "完工予定日", type: "date", half: true, required: true },
      { key: "amount", label: "契約金額（円）", type: "number", min: 0, step: 10000, half: true },
      { key: "progress", label: "進捗率（%）", type: "number", min: 0, max: 100, half: true },
      {
        key: "status",
        label: "状態",
        type: "select",
        options: Object.entries(PROJECT_STATUS).map(([value, v]) => ({ value, label: v.label })),
      },
    ]
  }
  onClick("project-add", () => {
    const t = todayStr()
    openForm({
      title: "案件を追加",
      fields: projectFields(),
      values: {
        startDate: t,
        endDate: addDays(t, 60),
        amount: 5000000,
        progress: 0,
        status: "planning",
      },
      submitLabel: "追加する",
      onSubmit: (v) => {
        state.projects.unshift({
          id: uid("pj"),
          ...v,
          progress: Math.min(100, Math.max(0, v.progress)),
        })
        refresh("projects")
        showToast("案件を追加しました")
      },
    })
  })
  onClick("project-edit", (el) => {
    const p = byId(state.projects, el.getAttribute("data-id"))
    if (!p) return
    openForm({
      title: "案件を編集",
      fields: projectFields(),
      values: p,
      onSubmit: (v) => {
        Object.assign(p, v, { progress: Math.min(100, Math.max(0, v.progress)) })
        refresh("projects")
        showToast("案件を更新しました")
      },
    })
  })
  onClick("project-progress", (el) => {
    const p = byId(state.projects, el.getAttribute("data-id"))
    if (!p) return
    openForm({
      title: `進捗を更新：${p.name}`,
      fields: [
        { key: "progress", label: "進捗率（%）", type: "number", min: 0, max: 100, required: true },
      ],
      values: { progress: p.progress },
      onSubmit: (v) => {
        p.progress = Math.min(100, Math.max(0, v.progress))
        if (p.progress >= 100) p.status = "done"
        else if (p.status === "planning" && p.progress > 0) p.status = "active"
        refresh("projects")
        showToast(`進捗を${p.progress}%に更新しました`)
      },
    })
  })
  onClick("project-del", (el) => {
    const p = byId(state.projects, el.getAttribute("data-id"))
    if (
      !p ||
      !window.confirm(`案件「${p.name}」を削除しますか？（関連タスク・日報も削除されます）`)
    )
      return
    state.projects = state.projects.filter((x) => x.id !== p.id)
    state.tasks = state.tasks.filter((x) => x.projectId !== p.id)
    state.reports = state.reports.filter((x) => x.projectId !== p.id)
    refresh("projects")
    showToast("案件を削除しました")
  })
  onInput("project-query", (el) => {
    state.filters.projectQuery = el.value
    refresh("projects")
  })
  onChange("project-status", (el) => {
    state.filters.projectStatus = el.value
    refresh("projects")
  })

  // ----- タブ2：現場タスク・担当者割当 -----
  function renderTasks(panel) {
    const f = state.filters
    const visible = state.tasks.filter(
      (t) =>
        (f.taskProject === "all" || t.projectId === f.taskProject) &&
        (f.taskAssignee === "all" || t.assignee === f.taskAssignee),
    )
    const today = todayStr()
    const load = state.staff.map((name) => {
      const mine = state.tasks.filter((t) => t.assignee === name && t.status !== "done")
      return {
        name,
        open: mine.length,
        overdue: mine.filter((t) => t.due && t.due < today).length,
      }
    })
    const maxLoad = Math.max(1, ...load.map((l) => l.open))
    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">現場タスクボード</h2>
            <p class="card-subtitle">案件ごとの作業を「未着手→進行中→完了」で管理し、担当者をその場で割り当てます。</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-act="staff-add">＋ 担当者を追加</button>
            <button type="button" class="btn btn-primary" data-act="task-add">＋ タスクを追加</button>
          </div>
        </div>
        <div class="filter-bar">
          <select id="tk-project" class="form-select" data-change="task-project">${opts(projectOptions(true), f.taskProject)}</select>
          <select id="tk-assignee" class="form-select" data-change="task-assignee">${opts(staffOptions(true), f.taskAssignee)}</select>
        </div>
        <div class="kanban">
          ${TASK_FLOW.map((st) => {
            const col = visible.filter((t) => t.status === st)
            return `<section class="kanban-col"><h3 class="kanban-title">${TASK_STATUS[st].label}<span class="kanban-count">${col.length}</span></h3>
              ${
                col.length === 0
                  ? `<p class="form-hint">タスクなし</p>`
                  : col
                      .map((t) => {
                        const overdue = t.status !== "done" && t.due && t.due < today
                        const idx = TASK_FLOW.indexOf(t.status)
                        return `<article class="kanban-card">
                          <div class="kanban-card-top">${badge(`優先度 ${PRIORITY[t.priority].label}`, PRIORITY[t.priority].cls)}${overdue ? badge("期限超過", "badge-danger") : ""}</div>
                          <strong class="kanban-card-title">${esc(t.title)}</strong>
                          <span class="form-hint">${esc(projectName(t.projectId))}</span>
                          <span class="form-hint">期限：${esc(t.due || "未設定")}</span>
                          <select class="form-select kanban-assign" data-change="task-assign" data-id="${esc(t.id)}" aria-label="担当者">
                            <option value="" ${t.assignee ? "" : "selected"}>担当者を選択</option>
                            ${opts(staffOptions(false), t.assignee)}
                          </select>
                          <div class="btn-row">
                            ${idx > 0 ? `<button type="button" class="btn btn-sm" data-act="task-move" data-dir="-1" data-id="${esc(t.id)}">◀ 戻す</button>` : ""}
                            ${idx < 2 ? `<button type="button" class="btn btn-sm btn-primary" data-act="task-move" data-dir="1" data-id="${esc(t.id)}">${idx === 0 ? "着手 ▶" : "完了 ▶"}</button>` : ""}
                            <button type="button" class="btn btn-sm" data-act="task-edit" data-id="${esc(t.id)}">編集</button>
                            <button type="button" class="btn btn-sm btn-danger" data-act="task-del" data-id="${esc(t.id)}">削除</button>
                          </div>
                        </article>`
                      })
                      .join("")
              }</section>`
          }).join("")}
        </div>
      </div>
      <div class="card">
        <h2 class="card-title">担当者別の負荷（未完了タスク数）</h2>
        <div class="bar-chart">
          ${load
            .map((l) =>
              barRow(
                l.name,
                `${l.open}件${l.overdue ? `（期限超過${l.overdue}件）` : ""}`,
                (l.open / maxLoad) * 100,
                l.overdue ? "warn" : "gas",
              ),
            )
            .join("")}
        </div>
      </div>`
  }

  function taskFields() {
    return [
      {
        key: "title",
        label: "タスク内容",
        required: true,
        placeholder: "例：2階床 配筋検査の立会い",
      },
      { key: "projectId", label: "案件", type: "select", options: projectOptions(false) },
      {
        key: "assignee",
        label: "担当者",
        type: "select",
        half: true,
        options: [{ value: "", label: "未割当" }, ...staffOptions(false)],
      },
      { key: "due", label: "期限", type: "date", half: true },
      {
        key: "priority",
        label: "優先度",
        type: "select",
        half: true,
        options: Object.entries(PRIORITY).map(([value, v]) => ({ value, label: v.label })),
      },
      {
        key: "status",
        label: "状態",
        type: "select",
        half: true,
        options: TASK_FLOW.map((value) => ({ value, label: TASK_STATUS[value].label })),
      },
    ]
  }
  onClick("task-add", () => {
    if (state.projects.length === 0) {
      showToast("先に「プロジェクト一覧」で案件を追加してください。")
      return
    }
    openForm({
      title: "タスクを追加",
      fields: taskFields(),
      values: {
        projectId: state.projects[0].id,
        due: addDays(todayStr(), 3),
        priority: "mid",
        status: "todo",
      },
      submitLabel: "追加する",
      onSubmit: (v) => {
        state.tasks.unshift({ id: uid("tk"), ...v })
        refresh("tasks")
        showToast("タスクを追加しました")
      },
    })
  })
  onClick("task-edit", (el) => {
    const t = byId(state.tasks, el.getAttribute("data-id"))
    if (!t) return
    openForm({
      title: "タスクを編集",
      fields: taskFields(),
      values: t,
      onSubmit: (v) => {
        Object.assign(t, v)
        refresh("tasks")
        showToast("タスクを更新しました")
      },
    })
  })
  onClick("task-move", (el) => {
    const t = byId(state.tasks, el.getAttribute("data-id"))
    if (!t) return
    const next = TASK_FLOW[TASK_FLOW.indexOf(t.status) + Number(el.getAttribute("data-dir"))]
    if (!next) return
    t.status = next
    refresh("tasks")
    showToast(`「${t.title}」を${TASK_STATUS[next].label}にしました`)
  })
  onClick("task-del", (el) => {
    const t = byId(state.tasks, el.getAttribute("data-id"))
    if (!t || !window.confirm(`タスク「${t.title}」を削除しますか？`)) return
    state.tasks = state.tasks.filter((x) => x.id !== t.id)
    refresh("tasks")
    showToast("タスクを削除しました")
  })
  onChange("task-assign", (el) => {
    const t = byId(state.tasks, el.getAttribute("data-id"))
    if (!t) return
    t.assignee = el.value
    refresh("tasks")
    showToast(el.value ? `担当を「${el.value}」に割り当てました` : "担当を未割当に戻しました")
  })
  onChange("task-project", (el) => {
    state.filters.taskProject = el.value
    refresh("tasks")
  })
  onChange("task-assignee", (el) => {
    state.filters.taskAssignee = el.value
    refresh("tasks")
  })
  onClick("staff-add", () => {
    openForm({
      title: "担当者を追加",
      fields: [{ key: "name", label: "氏名", required: true, placeholder: "例：中村 圭太" }],
      submitLabel: "追加する",
      onSubmit: (v) => {
        if (state.staff.includes(v.name)) {
          showToast("同じ名前の担当者がすでに登録されています。")
          return false
        }
        state.staff.push(v.name)
        refresh("tasks")
        showToast("担当者を追加しました")
      },
    })
  })

  // ----- タブ3：日報＆報告書出力 -----
  function buildReportText() {
    const f = state.filters
    const project = byId(state.projects, f.reportProject) || state.projects[0]
    if (!project) return "案件が登録されていません。"
    const rows = state.reports
      .filter((r) => r.projectId === project.id && r.date >= f.reportFrom && r.date <= f.reportTo)
      .sort((a, b) => a.date.localeCompare(b.date))
    const tasks = state.tasks.filter((t) => t.projectId === project.id)
    const lines = []
    lines.push("【工事進捗報告書】")
    lines.push(`工事名　　：${project.name}`)
    lines.push(`発注者　　：${project.client}`)
    lines.push(`現場監督　：${project.manager}`)
    lines.push(`工期　　　：${project.startDate} 〜 ${project.endDate}`)
    lines.push(`報告期間　：${f.reportFrom} 〜 ${f.reportTo}`)
    lines.push(`現在の進捗：${num(project.progress)}%（契約金額 ${formatYen(project.amount)}）`)
    lines.push("")
    const workers = rows.reduce((s, r) => s + num(r.workers), 0)
    const hours = rows.reduce((s, r) => s + num(r.workers) * num(r.hours), 0)
    lines.push(`■ 期間サマリー`)
    lines.push(
      `日報件数：${rows.length}件 ／ 延べ作業員数：${workers}人 ／ 延べ作業時間：${hours}人時`,
    )
    lines.push(
      `タスク状況：完了${tasks.filter((t) => t.status === "done").length}件 ／ 進行中${tasks.filter((t) => t.status === "doing").length}件 ／ 未着手${tasks.filter((t) => t.status === "todo").length}件`,
    )
    lines.push("")
    lines.push("■ 日別の作業内容")
    if (rows.length === 0) lines.push("（この期間の日報はありません）")
    rows.forEach((r) => {
      lines.push(`${r.date}（${r.weather}／${r.workers}名／${r.hours}h／報告者：${r.author}）`)
      lines.push(`  作業：${r.content}`)
      if (r.issues) lines.push(`  課題：${r.issues}`)
    })
    const issues = rows.filter((r) => r.issues)
    lines.push("")
    lines.push("■ 課題・特記事項（要確認）")
    if (issues.length === 0) lines.push("特になし")
    issues.forEach((r) => lines.push(`・${r.date}：${r.issues}`))
    return lines.join("\n")
  }

  function renderReports(panel) {
    const f = state.filters
    if (!byId(state.projects, f.reportProject) && state.projects[0])
      f.reportProject = state.projects[0].id
    const sorted = [...state.reports].sort((a, b) => b.date.localeCompare(a.date))
    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">作業日報</h2>
            <p class="card-subtitle">現場ごとの天候・作業員数・作業内容・課題を記録します。</p>
          </div>
          <button type="button" class="btn btn-primary" data-act="report-add">＋ 日報を追加</button>
        </div>
        ${
          sorted.length === 0
            ? emptyState("日報がありません", "「＋ 日報を追加」から今日の作業を記録しましょう。")
            : `<div class="workflow-list">${sorted
                .map(
                  (r) => `
              <article class="workflow-item">
                <div class="workflow-top">
                  <div class="workflow-title-wrap">
                    <h3 class="workflow-name">${esc(r.date)}　${esc(projectName(r.projectId))}</h3>
                  </div>
                  <span class="badge badge-outline">${esc(r.weather)}・${num(r.workers)}名・${num(r.hours)}h</span>
                </div>
                <p class="workflow-notes"><strong>作業：</strong>${esc(r.content)}</p>
                ${r.issues ? `<p class="workflow-notes warn-note"><strong>課題：</strong>${esc(r.issues)}</p>` : ""}
                <div class="workflow-meta"><span><strong>報告者：</strong>${esc(r.author)}</span></div>
                <div class="workflow-actions">
                  <button type="button" class="btn btn-sm" data-act="report-edit" data-id="${esc(r.id)}">編集</button>
                  <button type="button" class="btn btn-sm btn-danger" data-act="report-del" data-id="${esc(r.id)}">削除</button>
                </div>
              </article>`,
                )
                .join("")}</div>`
        }
      </div>
      <div class="card">
        <h2 class="card-title">報告書の出力（発注者・本社提出用テキスト）</h2>
        <p class="card-subtitle">案件と期間を選ぶと、日報を集計した進捗報告書を自動で作成します。コピーしてメールやチャットに貼り付けられます。</p>
        <div class="form-row" style="margin-top:12px;">
          <div class="form-group"><label class="form-label" for="rp-project">案件</label><select id="rp-project" class="form-select" data-change="report-project">${opts(projectOptions(false), f.reportProject)}</select></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="rp-from">開始日</label><input type="date" id="rp-from" class="form-input" data-change="report-from" value="${esc(f.reportFrom)}" /></div>
            <div class="form-group"><label class="form-label" for="rp-to">終了日</label><input type="date" id="rp-to" class="form-input" data-change="report-to" value="${esc(f.reportTo)}" /></div>
          </div>
        </div>
        <div class="code-toolbar">
          <span class="code-filename">進捗報告書.txt</span>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-act="report-copy">報告書をコピー</button>
            <button type="button" class="btn btn-sm" data-act="report-download">.txtで保存</button>
          </div>
        </div>
        <pre class="code-box wrap-pre"><code>${esc(buildReportText())}</code></pre>
      </div>`
  }

  function reportFields() {
    return [
      { key: "date", label: "作業日", type: "date", required: true, half: true },
      {
        key: "projectId",
        label: "案件",
        type: "select",
        half: true,
        options: projectOptions(false),
      },
      { key: "author", label: "報告者", type: "select", half: true, options: staffOptions(false) },
      {
        key: "weather",
        label: "天候",
        type: "select",
        half: true,
        options: WEATHERS.map((w) => ({ value: w, label: w })),
      },
      { key: "workers", label: "作業員数（人）", type: "number", min: 0, half: true },
      { key: "hours", label: "作業時間（h）", type: "number", min: 0, step: 0.5, half: true },
      { key: "content", label: "作業内容", type: "textarea", required: true },
      { key: "issues", label: "課題・特記事項", type: "textarea" },
    ]
  }
  onClick("report-add", () => {
    if (state.projects.length === 0) {
      showToast("先に「プロジェクト一覧」で案件を追加してください。")
      return
    }
    openForm({
      title: "日報を追加",
      fields: reportFields(),
      values: {
        date: todayStr(),
        projectId: state.filters.reportProject || state.projects[0].id,
        author: state.staff[0] || "",
        weather: "晴れ",
        workers: 4,
        hours: 8,
      },
      submitLabel: "追加する",
      onSubmit: (v) => {
        state.reports.unshift({ id: uid("rp"), ...v })
        refresh("reports")
        showToast("日報を追加しました")
      },
    })
  })
  onClick("report-edit", (el) => {
    const r = byId(state.reports, el.getAttribute("data-id"))
    if (!r) return
    openForm({
      title: "日報を編集",
      fields: reportFields(),
      values: r,
      onSubmit: (v) => {
        Object.assign(r, v)
        refresh("reports")
        showToast("日報を更新しました")
      },
    })
  })
  onClick("report-del", (el) => {
    const r = byId(state.reports, el.getAttribute("data-id"))
    if (!r || !window.confirm(`${r.date}の日報を削除しますか？`)) return
    state.reports = state.reports.filter((x) => x.id !== r.id)
    refresh("reports")
    showToast("日報を削除しました")
  })
  onChange("report-project", (el) => {
    state.filters.reportProject = el.value
    refresh("reports")
  })
  onChange("report-from", (el) => {
    state.filters.reportFrom = el.value || addDays(todayStr(), -7)
    refresh("reports")
  })
  onChange("report-to", (el) => {
    state.filters.reportTo = el.value || todayStr()
    refresh("reports")
  })
  onClick("report-copy", () => copyToClipboard(buildReportText(), "進捗報告書をコピーしました"))
  onClick("report-download", () => {
    downloadFile(
      `${FILE_PREFIX}-report-${stamp()}.txt`,
      `﻿${buildReportText()}`,
      "text/plain;charset=utf-8",
    )
    showToast("進捗報告書を保存しました")
  })

  // ----- CSVデータセット -----
  const DATASETS = [
    {
      key: "projects",
      label: "プロジェクト",
      headers: [
        "ID",
        "案件名",
        "発注者",
        "現場監督",
        "現場住所",
        "着工日",
        "完工予定日",
        "契約金額",
        "進捗率(%)",
        "状態",
      ],
      row: (p) => [
        p.id,
        p.name,
        p.client,
        p.manager,
        p.address,
        p.startDate,
        p.endDate,
        p.amount,
        p.progress,
        PROJECT_STATUS[effectiveStatus(p)].label,
      ],
    },
    {
      key: "tasks",
      label: "タスク",
      headers: ["ID", "案件", "タスク内容", "担当者", "期限", "優先度", "状態"],
      row: (t) => [
        t.id,
        projectName(t.projectId),
        t.title,
        t.assignee,
        t.due,
        PRIORITY[t.priority].label,
        TASK_STATUS[t.status].label,
      ],
    },
    {
      key: "reports",
      label: "日報",
      headers: [
        "ID",
        "作業日",
        "案件",
        "報告者",
        "天候",
        "作業員数",
        "作業時間(h)",
        "作業内容",
        "課題",
      ],
      row: (r) => [
        r.id,
        r.date,
        projectName(r.projectId),
        r.author,
        r.weather,
        r.workers,
        r.hours,
        r.content,
        r.issues,
      ],
    },
  ]

  const TABS = [
    { id: "projects", render: renderProjects },
    { id: "tasks", render: renderTasks },
    { id: "reports", render: renderReports },
    { id: "data", render: renderDataTab },
  ]

  // ===== 起動 =====
  state = loadState()
  renderAll()
  initFolderHandle()
})()
