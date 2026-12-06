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

  // ===== メディカル革命 byGMO代替：小規模院向け予約・順番・受付ボード =====
  const STORAGE_KEY = "joseg_medical_kakumei_daitai_v1"
  const FS_DB_NAME = "medical-kakumei-daitai-fs-db"
  const SAVE_FILENAME = "medical-kakumei-daitai-data.json"
  const FILE_PREFIX = "medical-kakumei-daitai"
  const ARRAY_KEYS = ["appointments"]
  const OBJECT_KEYS = ["filters", "settings"]
  const KEEP_ON_RESET = []

  const DEPTS = ["内科", "小児科", "整形外科", "皮膚科", "耳鼻咽喉科"]
  const STATUS = {
    booked: { label: "来院前（予約済）", short: "来院前", cls: "badge-muted" },
    waiting: { label: "待合", short: "待合", cls: "badge-keep" },
    consulting: { label: "診察中", short: "診察中", cls: "badge-candidate" },
    paid: { label: "会計済", short: "会計済", cls: "badge-done" },
    cancel: { label: "キャンセル", short: "キャンセル", cls: "badge-danger" },
  }
  const FLOW = ["booked", "waiting", "consulting", "paid"]
  const SOURCE = { web: "Web予約", phone: "電話予約", walkin: "当日来院" }
  const FEE_DEFAULT = { first: 2800, return: 1200 }

  function minusHm(min) {
    return minToHm(Math.max(0, nowMin() - min))
  }

  function createSampleState() {
    const t = todayStr()
    const ap = (
      id,
      time,
      name,
      kana,
      birth,
      phone,
      dept,
      visit,
      source,
      symptom,
      status,
      extra,
    ) => ({
      id,
      date: t,
      time,
      name,
      kana,
      birth,
      phone,
      dept,
      visit,
      source,
      symptom,
      insurance: true,
      status,
      ticketNo: null,
      arrivedAt: "",
      startedAt: "",
      paidAt: "",
      fee: 0,
      ...extra,
    })
    const appointments = [
      ap(
        "ap-1",
        "09:00",
        "山本 一郎",
        "やまもと いちろう",
        "1968-04-12",
        "090-0000-0101",
        "内科",
        "return",
        "web",
        "高血圧の定期受診。血圧手帳を持参。",
        "paid",
        {
          ticketNo: 1,
          arrivedAt: minusHm(70),
          startedAt: minusHm(55),
          paidAt: minusHm(42),
          fee: 1200,
        },
      ),
      ap(
        "ap-2",
        "09:20",
        "木村 花音",
        "きむら かのん",
        "2018-09-03",
        "090-0000-0102",
        "小児科",
        "return",
        "phone",
        "昨夜から37.8度の発熱と咳。",
        "consulting",
        {
          ticketNo: 2,
          arrivedAt: minusHm(38),
          startedAt: minusHm(7),
        },
      ),
      ap(
        "ap-3",
        "09:40",
        "井上 和夫",
        "いのうえ かずお",
        "1955-11-27",
        "090-0000-0103",
        "整形外科",
        "return",
        "web",
        "腰痛のリハビリ継続。",
        "waiting",
        {
          ticketNo: 3,
          arrivedAt: minusHm(24),
        },
      ),
      ap(
        "ap-4",
        "10:00",
        "斎藤 彩香",
        "さいとう あやか",
        "1992-02-18",
        "090-0000-0104",
        "皮膚科",
        "first",
        "web",
        "手の湿疹が1週間続いている。",
        "waiting",
        {
          ticketNo: 4,
          arrivedAt: minusHm(11),
        },
      ),
      ap(
        "ap-5",
        "10:20",
        "森田 誠",
        "もりた まこと",
        "1980-07-09",
        "090-0000-0105",
        "内科",
        "return",
        "phone",
        "健康診断の結果相談。",
        "booked",
        {},
      ),
      ap(
        "ap-6",
        "10:40",
        "清水 美咲",
        "しみず みさき",
        "2001-12-24",
        "090-0000-0106",
        "耳鼻咽喉科",
        "first",
        "web",
        "3日前から鼻づまりと喉の痛み。",
        "booked",
        {},
      ),
    ]
    return { appointments }
  }

  function createDefaultState() {
    return {
      activeTab: "board",
      ...createSampleState(),
      filters: { date: todayStr(), dept: "all", search: "" },
      settings: { avgConsultMin: 8 },
    }
  }

  function dayList() {
    const f = state.filters
    return state.appointments
      .filter((a) => a.date === f.date && (f.dept === "all" || a.dept === f.dept))
      .sort((a, b) => a.time.localeCompare(b.time))
  }
  function waitingQueue() {
    return state.appointments
      .filter((a) => a.date === state.filters.date && a.status === "waiting")
      .sort((a, b) => num(a.ticketNo) - num(b.ticketNo))
  }
  function nextTicket(date) {
    return (
      Math.max(
        0,
        ...state.appointments.filter((a) => a.date === date).map((a) => num(a.ticketNo)),
      ) + 1
    )
  }
  function waitedMin(a) {
    const s = hmToMin(a.arrivedAt)
    if (s == null) return null
    const e = a.startedAt ? hmToMin(a.startedAt) : a.date === todayStr() ? nowMin() : s
    return Math.max(0, e - s)
  }
  function deptOptions(withAll) {
    const list = DEPTS.map((d) => ({ value: d, label: d }))
    return withAll ? [{ value: "all", label: "全診療科" }, ...list] : list
  }
  function dateBar(prefix) {
    const f = state.filters
    return `<div class="filter-bar">
      <input type="date" id="${prefix}-date" class="form-input" data-change="board-date" value="${esc(f.date)}" aria-label="表示日" />
      <select id="${prefix}-dept" class="form-select" data-change="board-dept" aria-label="診療科">${opts(deptOptions(true), f.dept)}</select>
      <button type="button" class="btn btn-sm" data-act="board-today">今日へ</button>
    </div>`
  }
  onChange("board-date", (el) => {
    state.filters.date = el.value || todayStr()
    refresh(state.activeTab)
  })
  onChange("board-dept", (el) => {
    state.filters.dept = el.value
    refresh(state.activeTab)
  })
  onClick("board-today", () => {
    state.filters.date = todayStr()
    refresh(state.activeTab)
  })

  // ----- 状態遷移（共通） -----
  function moveStatus(a, next, fee) {
    const now = nowHm()
    if (next === "waiting") {
      a.ticketNo = a.ticketNo || nextTicket(a.date)
      a.arrivedAt = a.arrivedAt || now
      a.startedAt = ""
      a.paidAt = ""
    } else if (next === "consulting") {
      a.startedAt = a.startedAt || now
      a.paidAt = ""
    } else if (next === "paid") {
      a.paidAt = now
      a.fee = fee != null ? fee : a.fee
    } else if (next === "booked") {
      a.ticketNo = null
      a.arrivedAt = ""
      a.startedAt = ""
      a.paidAt = ""
    }
    a.status = next
  }
  function advance(a, dir, rerenderTab) {
    const cur = FLOW.indexOf(a.status)
    const next = FLOW[cur + dir]
    if (!next) return
    if (next === "paid") {
      openForm({
        title: `会計：${a.name}様`,
        intro: "会計金額（患者さま自己負担額）を入力してください。",
        fields: [
          { key: "fee", label: "会計金額（円）", type: "number", min: 0, step: 10, required: true },
        ],
        values: { fee: a.fee || FEE_DEFAULT[a.visit] },
        submitLabel: "会計済にする",
        onSubmit: (v) => {
          moveStatus(a, "paid", Math.max(0, Math.round(v.fee)))
          refresh(rerenderTab)
          showToast(`${a.name}様を会計済にしました`)
        },
      })
      return
    }
    moveStatus(a, next)
    refresh(rerenderTab)
    showToast(
      `${a.name}様：${STATUS[next].label}${next === "waiting" ? `（受付番号 ${a.ticketNo}番）` : ""}`,
    )
  }

  // ----- タブ1：本日の予約・順番待ちボード -----
  function renderBoard(panel) {
    const f = state.filters
    const list = dayList()
    const all = state.appointments.filter((a) => a.date === f.date)
    const queue = waitingQueue().filter((a) => f.dept === "all" || a.dept === f.dept)
    const consulting = all.filter(
      (a) => a.status === "consulting" && (f.dept === "all" || a.dept === f.dept),
    )
    const avg = num(state.settings.avgConsultMin, 8)
    const count = (s) => all.filter((a) => a.status === s).length
    const estWait = (count("waiting") + count("consulting")) * avg
    panel.innerHTML = `
      ${dateBar("bd")}
      <div class="kpi-grid">
        ${kpi("本日の予約数", `${all.filter((a) => a.status !== "cancel").length} 件`, `キャンセル ${count("cancel")}件`, "primary")}
        ${kpi("待合中", `${count("waiting")} 人`, `診察中 ${count("consulting")}人`, count("waiting") ? "accent" : "")}
        ${kpi("会計済", `${count("paid")} 人`, `来院前 ${count("booked")}人`, "success")}
        ${kpi("最後尾の待ち目安", `約 ${estWait} 分`, `1人あたり ${avg}分で計算`, "")}
      </div>
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">順番待ちボード</h2>
          <p class="card-subtitle">受付番号順に表示します。待合室のタブレットや受付モニターに映して使えます。</p>
          ${
            consulting.length
              ? `<div class="now-serving">${consulting.map((a) => `<div class="now-serving-item"><span class="form-hint">診察中</span><strong>${a.ticketNo ? `${a.ticketNo}番` : "—"}</strong><span>${esc(a.name)} 様（${esc(a.dept)}）</span></div>`).join("")}</div>`
              : `<p class="form-hint">現在、診察中の患者さまはいません。</p>`
          }
          ${
            queue.length === 0
              ? emptyState("待合の患者さまはいません", "来院受付をすると、ここに番号札が並びます。")
              : `<div class="ticket-list">${queue
                  .map((a, idx) => {
                    const ahead = idx + consulting.length
                    return `<div class="ticket">
                      <div class="ticket-no"><span>受付</span><strong>${a.ticketNo}</strong></div>
                      <div class="ticket-body">
                        <strong>${esc(a.name)} 様</strong>
                        <span class="form-hint">${esc(a.dept)}・${a.visit === "first" ? "初診" : "再診"}・予約 ${esc(a.time)}</span>
                        <span class="form-hint">前に ${ahead} 人／待ち目安 約${Math.max(avg, ahead * avg)}分（経過 ${waitedMin(a) == null ? "—" : waitedMin(a)}分）</span>
                      </div>
                      <button type="button" class="btn btn-sm btn-primary" data-act="bd-start" data-id="${esc(a.id)}">診察へ</button>
                    </div>`
                  })
                  .join("")}</div>`
          }
          <div class="form-group" style="margin-top:14px;max-width:260px;">
            <label class="form-label" for="avg-min">1人あたりの診察時間（分）</label>
            <input type="number" id="avg-min" class="form-input" min="1" max="60" data-change="avg-min" value="${avg}" />
          </div>
        </div>
        <div class="card">
          <h2 class="card-title">${esc(f.date)} の予約一覧</h2>
          ${
            list.length === 0
              ? emptyState(
                  "この日の予約はありません",
                  "「新規予約・来院受付」タブから登録できます。",
                )
              : `<div class="table-scroll"><table class="quota-table">
            <thead><tr><th>時間</th><th>患者さま</th><th>診療科</th><th>区分</th><th>状態</th><th>操作</th></tr></thead>
            <tbody>${list
              .map(
                (a) => `<tr>
              <td>${esc(a.time)}</td>
              <td>${esc(a.name)}${a.ticketNo ? `<br /><span class="form-hint">受付${a.ticketNo}番</span>` : ""}</td>
              <td>${esc(a.dept)}</td>
              <td>${a.visit === "first" ? "初診" : "再診"}<br /><span class="form-hint">${esc(SOURCE[a.source] || "")}</span></td>
              <td>${badge(STATUS[a.status].short, STATUS[a.status].cls)}</td>
              <td class="td-actions">
                ${a.status === "booked" ? `<button type="button" class="btn btn-sm btn-primary" data-act="bd-arrive" data-id="${esc(a.id)}">来院受付</button>` : ""}
                <button type="button" class="btn btn-sm" data-act="ap-edit" data-id="${esc(a.id)}">編集</button>
                <button type="button" class="btn btn-sm btn-danger" data-act="ap-del" data-id="${esc(a.id)}">削除</button>
              </td></tr>`,
              )
              .join("")}</tbody></table></div>`
          }
        </div>
      </div>
      <div class="info-box">個人情報の取り扱い：このデモのデータはお使いのブラウザ（またはPCフォルダ）内だけに保存されます。体験時に実在の患者さまの氏名・電話番号は入力しないでください（サンプルは架空の人物です）。</div>`
  }
  onChange("avg-min", (el) => {
    state.settings.avgConsultMin = Math.min(60, Math.max(1, num(el.value, 8)))
    refresh("board")
  })
  onClick("bd-arrive", (el) => {
    const a = byId(state.appointments, el.getAttribute("data-id"))
    if (a) advance(a, 1, "board")
  })
  onClick("bd-start", (el) => {
    const a = byId(state.appointments, el.getAttribute("data-id"))
    if (a) advance(a, 1, "board")
  })

  function apFields() {
    return [
      { key: "date", label: "予約日", type: "date", required: true, half: true },
      { key: "time", label: "予約時間", type: "time", required: true, half: true },
      { key: "name", label: "氏名", required: true, half: true, placeholder: "例：山本 一郎" },
      { key: "kana", label: "ふりがな", half: true },
      { key: "birth", label: "生年月日", type: "date", half: true },
      { key: "phone", label: "電話番号", type: "tel", half: true },
      { key: "dept", label: "診療科", type: "select", half: true, options: deptOptions(false) },
      {
        key: "visit",
        label: "初診・再診",
        type: "select",
        half: true,
        options: [
          { value: "first", label: "初診" },
          { value: "return", label: "再診" },
        ],
      },
      {
        key: "source",
        label: "予約経路",
        type: "select",
        options: Object.entries(SOURCE).map(([value, label]) => ({ value, label })),
      },
      { key: "symptom", label: "症状・問診メモ", type: "textarea" },
    ]
  }
  onClick("ap-edit", (el) => {
    const a = byId(state.appointments, el.getAttribute("data-id"))
    if (!a) return
    openForm({
      title: "予約を編集",
      fields: apFields(),
      values: a,
      onSubmit: (v) => {
        Object.assign(a, v)
        refresh(state.activeTab)
        showToast("予約を更新しました")
      },
    })
  })
  onClick("ap-del", (el) => {
    const a = byId(state.appointments, el.getAttribute("data-id"))
    if (!a || !window.confirm(`${a.name}様（${a.date} ${a.time}）の予約を削除しますか？`)) return
    state.appointments = state.appointments.filter((x) => x.id !== a.id)
    refresh(state.activeTab)
    showToast("予約を削除しました")
  })

  // ----- タブ2：新規予約・来院受付登録 -----
  const draft = { walkin: false }
  function renderReception(panel) {
    const f = state.filters
    const q = f.search.trim().toLowerCase()
    const today = todayStr()
    const pending = state.appointments
      .filter((a) => a.date === today && a.status === "booked")
      .filter((a) => !q || `${a.name} ${a.kana} ${a.phone}`.toLowerCase().includes(q))
      .sort((a, b) => a.time.localeCompare(b.time))
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">新規予約・当日来院の登録</h2>
          <p class="card-subtitle">電話・Webで受けた予約や、予約なしで来院された患者さまを登録します。</p>
          <form id="reception-form" novalidate>
            <div class="form-group">
              <label class="check-card ${draft.walkin ? "checked" : ""}" style="max-width:100%;">
                <input type="checkbox" id="rc-walkin" data-change="rc-walkin" ${draft.walkin ? "checked" : ""} />
                <span><span class="check-card-title">予約なしで来院（当日受付）</span><span class="check-card-desc">登録と同時に待合へ入れ、受付番号を発行します</span></span>
              </label>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="rc-date">予約日 *</label><input type="date" id="rc-date" class="form-input" value="${esc(today)}" ${draft.walkin ? "disabled" : ""} /></div>
              <div class="form-group"><label class="form-label" for="rc-time">予約時間 *</label><input type="time" id="rc-time" class="form-input" value="${esc(nowHm())}" ${draft.walkin ? "disabled" : ""} /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="rc-name">氏名 *</label><input type="text" id="rc-name" class="form-input" placeholder="例：山本 一郎" /></div>
              <div class="form-group"><label class="form-label" for="rc-kana">ふりがな</label><input type="text" id="rc-kana" class="form-input" placeholder="例：やまもと いちろう" /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="rc-birth">生年月日</label><input type="date" id="rc-birth" class="form-input" /></div>
              <div class="form-group"><label class="form-label" for="rc-phone">電話番号</label><input type="tel" id="rc-phone" class="form-input" placeholder="例：090-0000-0000" /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="rc-dept">診療科</label><select id="rc-dept" class="form-select">${opts(deptOptions(false), "内科")}</select></div>
              <div class="form-group"><label class="form-label" for="rc-visit">初診・再診</label><select id="rc-visit" class="form-select"><option value="first">初診</option><option value="return">再診</option></select></div>
            </div>
            <div class="form-group"><label class="form-label" for="rc-source">予約経路</label><select id="rc-source" class="form-select">${opts(
              Object.entries(SOURCE).map(([value, label]) => ({ value, label })),
              draft.walkin ? "walkin" : "phone",
            )}</select></div>
            <div class="form-group"><label class="form-label" for="rc-symptom">症状・問診メモ</label><textarea id="rc-symptom" class="form-textarea" placeholder="例：2日前からの腹痛。アレルギー：なし"></textarea></div>
            <div class="form-group"><label class="check-card" style="max-width:100%;"><input type="checkbox" id="rc-insurance" checked /><span><span class="check-card-title">保険証・マイナ保険証の確認済み</span></span></label></div>
            <div class="btn-row"><button type="submit" class="btn btn-primary">${draft.walkin ? "登録して待合へ入れる" : "予約を登録する"}</button></div>
          </form>
        </div>
        <div class="card">
          <h2 class="card-title">来院受付（本日の予約者）</h2>
          <p class="card-subtitle">来院された方を検索し、「来院受付」を押すと受付番号を発行して待合へ入れます。</p>
          <div class="filter-bar"><input type="search" id="rc-search" class="form-input" data-input="rc-search" placeholder="氏名・ふりがな・電話番号で検索" value="${esc(f.search)}" /></div>
          ${
            pending.length === 0
              ? emptyState(
                  "来院待ちの予約者はいません",
                  "予約者が来院済み、または本日の予約がありません。",
                )
              : `<div class="workflow-list">${pending
                  .map(
                    (a) => `<article class="workflow-item">
                <div class="workflow-top"><div class="workflow-title-wrap"><h3 class="workflow-name">${esc(a.name)} 様</h3>${badge(a.visit === "first" ? "初診" : "再診", "badge-candidate")}</div><span class="badge badge-outline">予約 ${esc(a.time)}</span></div>
                <div class="workflow-meta"><span><strong>診療科：</strong>${esc(a.dept)}</span><span><strong>電話：</strong>${esc(a.phone || "未登録")}</span><span><strong>経路：</strong>${esc(SOURCE[a.source] || "")}</span></div>
                ${a.symptom ? `<p class="workflow-notes">${esc(a.symptom)}</p>` : ""}
                <div class="workflow-actions"><button type="button" class="btn btn-sm btn-danger" data-act="rc-cancel" data-id="${esc(a.id)}">キャンセル</button><button type="button" class="btn btn-sm btn-primary" data-act="bd-arrive-rc" data-id="${esc(a.id)}">来院受付</button></div>
              </article>`,
                  )
                  .join("")}</div>`
          }
        </div>
      </div>`
    $("reception-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = $("rc-name").value.trim()
      if (!name) {
        showToast("氏名を入力してください。")
        $("rc-name").focus()
        return
      }
      const date = draft.walkin ? todayStr() : $("rc-date").value || todayStr()
      const time = draft.walkin ? nowHm() : $("rc-time").value || nowHm()
      const a = {
        id: uid("ap"),
        date,
        time,
        name,
        kana: $("rc-kana").value.trim(),
        birth: $("rc-birth").value,
        phone: $("rc-phone").value.trim(),
        dept: $("rc-dept").value,
        visit: $("rc-visit").value,
        source: draft.walkin ? "walkin" : $("rc-source").value,
        symptom: $("rc-symptom").value.trim(),
        insurance: $("rc-insurance").checked,
        status: "booked",
        ticketNo: null,
        arrivedAt: "",
        startedAt: "",
        paidAt: "",
        fee: 0,
      }
      if (draft.walkin) moveStatus(a, "waiting")
      state.appointments.unshift(a)
      draft.walkin = false
      refresh("reception")
      showToast(
        a.status === "waiting"
          ? `${a.name}様を受付しました（受付番号 ${a.ticketNo}番）`
          : `${a.name}様の予約を登録しました（${a.date} ${a.time}）`,
      )
    })
  }
  onChange("rc-walkin", (el) => {
    draft.walkin = el.checked
    renderTab("reception")
  })
  onInput("rc-search", (el) => {
    state.filters.search = el.value
    refresh("reception")
  })
  onClick("bd-arrive-rc", (el) => {
    const a = byId(state.appointments, el.getAttribute("data-id"))
    if (a) advance(a, 1, "reception")
  })
  onClick("rc-cancel", (el) => {
    const a = byId(state.appointments, el.getAttribute("data-id"))
    if (!a || !window.confirm(`${a.name}様の予約をキャンセル扱いにしますか？`)) return
    a.status = "cancel"
    refresh("reception")
    showToast("予約をキャンセル扱いにしました")
  })

  // ----- タブ3：診察ステータス管理 -----
  function renderStatus(panel) {
    const f = state.filters
    const day = state.appointments.filter(
      (a) => a.date === f.date && (f.dept === "all" || a.dept === f.dept),
    )
    const col = (s) =>
      day
        .filter((a) => a.status === s)
        .sort((a, b) => num(a.ticketNo) - num(b.ticketNo) || a.time.localeCompare(b.time))
    const waits = day.filter((a) => a.arrivedAt && a.startedAt).map((a) => waitedMin(a))
    const avgWait = waits.length ? Math.round(waits.reduce((s, x) => s + x, 0) / waits.length) : 0
    const consults = day
      .filter((a) => a.startedAt && a.paidAt)
      .map((a) => Math.max(0, hmToMin(a.paidAt) - hmToMin(a.startedAt)))
    const avgConsult = consults.length
      ? Math.round(consults.reduce((s, x) => s + x, 0) / consults.length)
      : 0
    const sales = day.filter((a) => a.status === "paid").reduce((s, a) => s + num(a.fee), 0)
    const deptCount = DEPTS.map((d) => ({
      d,
      n: day.filter((a) => a.dept === d && a.status !== "cancel").length,
    }))
    const maxDept = Math.max(1, ...deptCount.map((x) => x.n))
    panel.innerHTML = `
      ${dateBar("st")}
      <div class="kpi-grid">
        ${kpi("平均待ち時間", `${avgWait} 分`, `${waits.length}人の平均（来院→診察開始）`, "accent")}
        ${kpi("平均診察時間", `${avgConsult} 分`, `${consults.length}人の平均（診察→会計）`, "primary")}
        ${kpi("会計済の人数", `${day.filter((a) => a.status === "paid").length} 人`, "本日の診察完了", "success")}
        ${kpi("本日の会計合計", formatYen(sales), "自己負担額の合計", "primary")}
      </div>
      <div class="card">
        <h2 class="card-title">診察ステータスボード</h2>
        <p class="card-subtitle">来院前→待合→診察中→会計済の順にボタンで進めます。時刻は自動で記録され、待ち時間・診察時間の集計に使われます。</p>
        <div class="kanban kanban-4">
          ${FLOW.map((st, idx) => {
            const items = col(st)
            return `<section class="kanban-col"><h3 class="kanban-title">${STATUS[st].short}<span class="kanban-count">${items.length}</span></h3>
              ${
                items.length === 0
                  ? `<p class="form-hint">なし</p>`
                  : items
                      .map(
                        (a) => `<article class="kanban-card">
                          <div class="kanban-card-top">${a.ticketNo ? badge(`受付${a.ticketNo}番`, "badge-candidate") : ""}<span class="form-hint">予約 ${esc(a.time)}</span></div>
                          <strong class="kanban-card-title">${esc(a.name)} 様</strong>
                          <span class="form-hint">${esc(a.dept)}・${a.visit === "first" ? "初診" : "再診"}</span>
                          ${a.status === "waiting" ? `<span class="form-hint">待ち ${waitedMin(a)}分</span>` : ""}
                          ${a.status === "consulting" ? `<span class="form-hint">診察開始 ${esc(a.startedAt)}</span>` : ""}
                          ${a.status === "paid" ? `<span class="form-hint">会計 ${formatYen(a.fee)}</span>` : ""}
                          <div class="btn-row">
                            ${idx > 0 ? `<button type="button" class="btn btn-sm" data-act="st-move" data-dir="-1" data-id="${esc(a.id)}">◀ 戻す</button>` : ""}
                            ${idx < 3 ? `<button type="button" class="btn btn-sm btn-primary" data-act="st-move" data-dir="1" data-id="${esc(a.id)}">${["来院受付 ▶", "診察へ ▶", "会計へ ▶"][idx]}</button>` : ""}
                          </div>
                        </article>`,
                      )
                      .join("")
              }</section>`
          }).join("")}
        </div>
        ${
          col("cancel").length
            ? `<p class="form-hint" style="margin-top:10px;">キャンセル：${col("cancel")
                .map((a) => esc(a.name))
                .join("、")}</p>`
            : ""
        }
      </div>
      <div class="card">
        <h2 class="card-title">診療科別の来院予定人数（${esc(f.date)}）</h2>
        <div class="bar-chart">${deptCount.map((x) => barRow(x.d, `${x.n}人`, (x.n / maxDept) * 100, "gas")).join("")}</div>
      </div>`
  }
  onClick("st-move", (el) => {
    const a = byId(state.appointments, el.getAttribute("data-id"))
    if (a) advance(a, Number(el.getAttribute("data-dir")), "status")
  })

  // ----- CSVデータセット -----
  const DATASETS = [
    {
      key: "appointments",
      label: "予約・受付",
      headers: [
        "ID",
        "予約日",
        "予約時間",
        "氏名",
        "ふりがな",
        "生年月日",
        "電話番号",
        "診療科",
        "初診再診",
        "予約経路",
        "症状メモ",
        "保険証確認",
        "状態",
        "受付番号",
        "来院時刻",
        "診察開始",
        "会計時刻",
        "会計金額",
      ],
      row: (a) => [
        a.id,
        a.date,
        a.time,
        a.name,
        a.kana,
        a.birth,
        a.phone,
        a.dept,
        a.visit === "first" ? "初診" : "再診",
        SOURCE[a.source] || "",
        a.symptom,
        a.insurance ? "確認済" : "未確認",
        STATUS[a.status].label,
        a.ticketNo || "",
        a.arrivedAt,
        a.startedAt,
        a.paidAt,
        a.fee,
      ],
    },
  ]

  const TABS = [
    { id: "board", render: renderBoard },
    { id: "reception", render: renderReception },
    { id: "status", render: renderStatus },
    { id: "data", render: renderDataTab },
  ]

  // ===== 起動 =====
  state = loadState()
  renderAll()
  initFolderHandle()
})()
