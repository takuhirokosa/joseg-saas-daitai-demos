;(function () {
  "use strict"

  var STORAGE_KEY = "kintone_daitai_ledger_v1"
  var DATA_FILE_NAME = "kintone-daitai-data.json"
  var FS_DB_NAME = "kintone_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var currentTab = "list"
  var editingRecordId = null
  var editingStatusId = null
  var editingCategoryId = null

  var filters = {
    query: "",
    statusId: "all",
    categoryId: "all",
    assignee: "all",
    sortBy: "updated_desc",
  }

  var fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    savedHandle: null,
    folderName: "",
    lastSavedAt: "",
    error: "",
  }
  var fsWriteChain = Promise.resolve()
  var toastTimer = null

  function todayIso(offsetDays) {
    var d = new Date()
    d.setDate(d.getDate() + (offsetDays || 0))
    var y = d.getFullYear()
    var m = String(d.getMonth() + 1).padStart(2, "0")
    var day = String(d.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + day
  }

  function nowIso() {
    return new Date().toISOString()
  }

  function formatTimeHMS(date) {
    var pad = function (n) {
      return String(n).padStart(2, "0")
    }
    return pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds())
  }

  function formatYen(value) {
    var n = Number(value) || 0
    return n.toLocaleString("ja-JP") + "円"
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function makeId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  function createSampleData() {
    var now = nowIso()
    return {
      version: 1,
      statuses: [
        { id: "st-new", name: "新規受付", color: "#0369a1", isDone: false },
        { id: "st-estimate", name: "見積・提案中", color: "#b45309", isDone: false },
        { id: "st-progress", name: "進行中", color: "#0f766e", isDone: false },
        { id: "st-waiting", name: "顧客確認待ち", color: "#7c3aed", isDone: false },
        { id: "st-done", name: "完了・請求済", color: "#15803d", isDone: true },
        { id: "st-lost", name: "見送り・保留", color: "#64748b", isDone: true },
      ],
      categories: [
        {
          id: "cat-sales",
          name: "営業・商談",
          color: "#0f766e",
          description: "新規問い合わせ〜受注までの案件管理",
        },
        {
          id: "cat-delivery",
          name: "納品・制作",
          color: "#0369a1",
          description: "受注後の制作・納品・検収タスク",
        },
        {
          id: "cat-support",
          name: "保守・問い合わせ",
          color: "#b45309",
          description: "既存顧客からの修正依頼や保守対応",
        },
        {
          id: "cat-backoffice",
          name: "社内タスク・請求",
          color: "#64748b",
          description: "見積発行・請求確認・社内手続き",
        },
      ],
      records: [
        {
          id: "REC-001",
          title: "コーポレートサイト改修＆問い合わせ導線見直し",
          customer: "株式会社あおぞら工務店",
          categoryId: "cat-sales",
          statusId: "st-estimate",
          assignee: "佐藤",
          amount: 480000,
          dueDate: todayIso(3),
          priority: "高",
          contact: "tanaka@aozora-koumuten.example / 03-1111-2222",
          memo: "トップページと施工事例のスマホ表示改善。来週火曜にオンラインで最終見積を説明予定。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "REC-002",
          title: "月次保守レポート作成＆バックアップ確認",
          customer: "さくら整体院",
          categoryId: "cat-support",
          statusId: "st-progress",
          assignee: "鈴木",
          amount: 33000,
          dueDate: todayIso(1),
          priority: "中",
          contact: "info@sakura-seitai.example",
          memo: "予約フォームの動作チェック完了。今月分のアクセス集計をPDF化して送付する。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "REC-003",
          title: "商品カタログ印刷データ入稿・色校正確認",
          customer: "有限会社みどり食品",
          categoryId: "cat-delivery",
          statusId: "st-waiting",
          assignee: "高橋",
          amount: 220000,
          dueDate: todayIso(-1),
          priority: "高",
          contact: "yamada@midori-foods.example / 06-3333-4444",
          memo: "初校PDFを送付済み。先方社長の確認待ち。OKが出次第、印刷所へ入稿する。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "REC-004",
          title: "新規SNS運用代行の初回ヒアリング",
          customer: "ひまわりベーカリー",
          categoryId: "cat-sales",
          statusId: "st-new",
          assignee: "佐藤",
          amount: 150000,
          dueDate: todayIso(5),
          priority: "中",
          contact: "himawari.bakery@example.com",
          memo: "ホームページのフォームから問い合わせ。InstagramとLINE公式の運用を相談したいとのこと。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "REC-005",
          title: "業務マニュアルPDF化＆社内共有フォルダ整理",
          customer: "株式会社わかば物流",
          categoryId: "cat-delivery",
          statusId: "st-done",
          assignee: "鈴木",
          amount: 180000,
          dueDate: todayIso(-5),
          priority: "低",
          contact: "kato@wakaba-logi.example",
          memo: "全12業務の手順書を納品完了。請求書も送付済み、月末入金予定。",
          createdAt: now,
          updatedAt: now,
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      statuses: [
        { id: "st-new", name: "未着手", color: "#0369a1", isDone: false },
        { id: "st-progress", name: "進行中", color: "#0f766e", isDone: false },
        { id: "st-done", name: "完了", color: "#15803d", isDone: true },
      ],
      categories: [
        { id: "cat-general", name: "一般案件", color: "#0f766e", description: "標準カテゴリ" },
      ],
      records: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSampleData()
    var statuses = Array.isArray(raw.statuses) ? raw.statuses : []
    var categories = Array.isArray(raw.categories) ? raw.categories : []
    var records = Array.isArray(raw.records) ? raw.records : []
    return {
      version: 1,
      statuses: statuses.map(function (s, idx) {
        return {
          id: String(s.id || "st-" + idx),
          name: String(s.name || "ステータス"),
          color: String(s.color || "#0f766e"),
          isDone: Boolean(s.isDone),
        }
      }),
      categories: categories.map(function (c, idx) {
        return {
          id: String(c.id || "cat-" + idx),
          name: String(c.name || "カテゴリ"),
          color: String(c.color || "#0369a1"),
          description: String(c.description || ""),
        }
      }),
      records: records.map(function (r, idx) {
        return {
          id: String(r.id || "REC-" + String(idx + 1).padStart(3, "0")),
          title: String(r.title || ""),
          customer: String(r.customer || ""),
          categoryId: String(r.categoryId || ""),
          statusId: String(r.statusId || ""),
          assignee: String(r.assignee || ""),
          amount: Number(r.amount) || 0,
          dueDate: String(r.dueDate || ""),
          priority: r.priority === "高" || r.priority === "低" ? r.priority : "中",
          contact: String(r.contact || ""),
          memo: String(r.memo || ""),
          createdAt: String(r.createdAt || nowIso()),
          updatedAt: String(r.updatedAt || nowIso()),
        }
      }),
    }
  }

  function loadStateFromLocal() {
    try {
      var text = window.localStorage.getItem(STORAGE_KEY)
      if (!text) return createSampleData()
      return normalizeState(JSON.parse(text))
    } catch (e) {
      return createSampleData()
    }
  }

  var state = loadStateFromLocal()

  function showToast(msg) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(function () {
      el.classList.add("hidden")
    }, 3400)
  }

  /* File System Access API (PC Folder Auto-Save) */
  function openHandleDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      var req = window.indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = function () {
        var db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) {
          db.createObjectStore(FS_STORE_NAME)
        }
      }
      req.onsuccess = function () {
        resolve(req.result)
      }
      req.onerror = function () {
        reject(req.error)
      }
    })
  }

  function persistDirHandle(handle) {
    return openHandleDb()
      .then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(FS_STORE_NAME, "readwrite")
          var store = tx.objectStore(FS_STORE_NAME)
          if (handle) {
            store.put(handle, FS_KEY)
          } else {
            store.delete(FS_KEY)
          }
          tx.oncomplete = function () {
            db.close()
            resolve()
          }
          tx.onerror = function () {
            db.close()
            reject(tx.error)
          }
        })
      })
      .catch(function () {})
  }

  function loadPersistedDirHandle() {
    if (!fsState.supported) return Promise.resolve(null)
    return openHandleDb()
      .then(function (db) {
        return new Promise(function (resolve) {
          var tx = db.transaction(FS_STORE_NAME, "readonly")
          var req = tx.objectStore(FS_STORE_NAME).get(FS_KEY)
          req.onsuccess = function () {
            db.close()
            resolve(req.result || null)
          }
          req.onerror = function () {
            db.close()
            resolve(null)
          }
        })
      })
      .catch(function () {
        return null
      })
  }

  function writeStateToPcFolder() {
    if (!fsState.dirHandle) return Promise.resolve()
    var snapshot = JSON.stringify(state, null, 2)
    fsWriteChain = fsWriteChain
      .then(function () {
        if (!fsState.dirHandle) return
        return fsState.dirHandle
          .getFileHandle(DATA_FILE_NAME, { create: true })
          .then(function (fh) {
            return fh.createWritable().then(function (writable) {
              return writable.write(snapshot).then(function () {
                return writable.close()
              })
            })
          })
      })
      .then(function () {
        if (fsState.dirHandle) {
          fsState.lastSavedAt = formatTimeHMS(new Date())
          fsState.error = ""
          renderStorageBar()
        }
      })
      .catch(function () {
        fsState.error = "PCフォルダへの書き込みに失敗しました。再接続してください。"
        renderStorageBar()
      })
    return fsWriteChain
  }

  function activateDirHandle(handle, isReconnect) {
    fsState.dirHandle = handle
    fsState.savedHandle = handle
    fsState.folderName = handle.name || "選択フォルダ"
    fsState.error = ""
    return persistDirHandle(handle).then(function () {
      return handle
        .getFileHandle(DATA_FILE_NAME, { create: false })
        .then(function (fh) {
          return fh.getFile().then(function (file) {
            return file.text()
          })
        })
        .then(function (text) {
          var parsed = JSON.parse(text)
          if (
            !isReconnect &&
            window.confirm(
              "選択フォルダ内に既存の「" +
                DATA_FILE_NAME +
                "」が見つかりました。\nフォルダ内のデータを読み込みますか？（キャンセルすると現在の画面データでフォルダへ上書き保存します）",
            )
          ) {
            state = normalizeState(parsed)
            saveState(false)
            showToast("PCフォルダ「" + fsState.folderName + "」からデータを読み込みました。")
            renderAll()
            return
          }
          return writeStateToPcFolder().then(function () {
            showToast("PCフォルダ「" + fsState.folderName + "」への自動保存を開始しました。")
            renderAll()
          })
        })
        .catch(function () {
          return writeStateToPcFolder().then(function () {
            showToast("PCフォルダ「" + fsState.folderName + "」への自動保存を開始しました。")
            renderAll()
          })
        })
    })
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast(
        "このブラウザはPCフォルダ自動保存に非対応です。PC版Chrome/EdgeまたはJSON出力をご利用ください。",
      )
      return
    }
    window
      .showDirectoryPicker({ mode: "readwrite" })
      .then(function (handle) {
        return activateDirHandle(handle, false)
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダを選択できませんでした。もう一度お試しください。")
      })
  }

  function reconnectPcFolder() {
    if (!fsState.savedHandle) {
      connectPcFolder()
      return
    }
    var handle = fsState.savedHandle
    handle
      .requestPermission({ mode: "readwrite" })
      .then(function (perm) {
        if (perm !== "granted") {
          showToast("フォルダへの書き込み許可が取り消されました。")
          return
        }
        return activateDirHandle(handle, true)
      })
      .catch(function () {
        connectPcFolder()
      })
  }

  function disconnectPcFolder() {
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    persistDirHandle(null).then(function () {
      showToast("PCフォルダ自動保存を解除しました（以降はブラウザ内に保存されます）。")
      renderAll()
    })
  }

  function saveState(alsoWritePc) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      showToast("ブラウザの保存容量上限に達しました。JSONバックアップを実行してください。")
    }
    if (alsoWritePc !== false && fsState.dirHandle) {
      writeStateToPcFolder()
    }
  }

  /* Helpers */
  function findStatus(id) {
    for (var i = 0; i < state.statuses.length; i++) {
      if (state.statuses[i].id === id) return state.statuses[i]
    }
    return null
  }

  function findCategory(id) {
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].id === id) return state.categories[i]
    }
    return null
  }

  function findRecord(id) {
    for (var i = 0; i < state.records.length; i++) {
      if (state.records[i].id === id) return state.records[i]
    }
    return null
  }

  function getUniqueAssignees() {
    var map = {}
    var list = []
    state.records.forEach(function (r) {
      var name = (r.assignee || "").trim()
      if (name && !map[name]) {
        map[name] = true
        list.push(name)
      }
    })
    return list
  }

  function isOverdue(record) {
    if (!record.dueDate) return false
    var st = findStatus(record.statusId)
    if (st && st.isDone) return false
    return record.dueDate < todayIso(0)
  }

  function nextRecordId() {
    var maxNum = 0
    state.records.forEach(function (r) {
      var m = /^REC-(\d+)$/.exec(r.id)
      if (m) {
        var n = parseInt(m[1], 10)
        if (n > maxNum) maxNum = n
      }
    })
    return "REC-" + String(maxNum + 1).padStart(3, "0")
  }

  /* Storage Bar */
  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")

    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusHtml =
        "💾 <strong>PCフォルダ自動保存中：</strong>「" +
        escapeHtml(fsState.folderName) +
        "/" +
        escapeHtml(DATA_FILE_NAME) +
        "」" +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" id="btn-bar-disconnect">接続解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "📁 前回接続フォルダ「" +
        escapeHtml(fsState.folderName) +
        "」への自動保存は一時停止中です（現在はブラウザ内に保存）。"
      actionsHtml =
        '<button type="button" class="btn btn-primary btn-sm" id="btn-bar-reconnect">再接続する</button>' +
        '<button type="button" class="btn btn-sm" id="btn-bar-disconnect">解除</button>'
    } else {
      statusHtml = "💻 <strong>保存先：このブラウザ内のみ</strong>（外部送信なし・件数上限なし）"
      if (fsState.supported) {
        actionsHtml =
          '<button type="button" class="btn btn-secondary btn-sm" id="btn-bar-connect">📁 PCフォルダへ自動保存</button>'
      }
    }

    if (fsState.error) {
      statusHtml += ' <span style="color:var(--danger);">※ ' + escapeHtml(fsState.error) + "</span>"
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status-text">' +
      statusHtml +
      "</div>" +
      '<div class="storage-actions">' +
      actionsHtml +
      "</div>" +
      "</div>"

    var btnConnect = document.getElementById("btn-bar-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectPcFolder)
    var btnReconnect = document.getElementById("btn-bar-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectPcFolder)
    var btnDisconnect = document.getElementById("btn-bar-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectPcFolder)
  }

  /* Tab 1: Record List & Search & Status Filter */
  function getFilteredRecords() {
    var q = (filters.query || "").trim().toLowerCase()
    var list = state.records.filter(function (r) {
      if (filters.statusId !== "all" && r.statusId !== filters.statusId) return false
      if (filters.categoryId !== "all" && r.categoryId !== filters.categoryId) return false
      if (filters.assignee !== "all" && (r.assignee || "") !== filters.assignee) return false
      if (q) {
        var hay = [r.id, r.title, r.customer, r.assignee, r.contact, r.memo].join(" ").toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })

    list.sort(function (a, b) {
      if (filters.sortBy === "due_asc") {
        return (a.dueDate || "9999-99-99").localeCompare(b.dueDate || "9999-99-99")
      }
      if (filters.sortBy === "amount_desc") {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0)
      }
      if (filters.sortBy === "amount_asc") {
        return (Number(a.amount) || 0) - (Number(b.amount) || 0)
      }
      return (b.updatedAt || "").localeCompare(a.updatedAt || "")
    })
    return list
  }

  function renderListTab(container) {
    var totalCount = state.records.length
    var activeCount = 0
    var totalAmount = 0
    var overdueCount = 0

    state.records.forEach(function (r) {
      var st = findStatus(r.statusId)
      if (!st || !st.isDone) activeCount++
      totalAmount += Number(r.amount) || 0
      if (isOverdue(r)) overdueCount++
    })

    var filtered = getFilteredRecords()
    var assignees = getUniqueAssignees()

    var statusCounts = {}
    state.records.forEach(function (r) {
      statusCounts[r.statusId] = (statusCounts[r.statusId] || 0) + 1
    })

    var statusChipsHtml =
      '<button type="button" class="chip-btn ' +
      (filters.statusId === "all" ? "active" : "") +
      '" data-chip-status="all">すべて (' +
      totalCount +
      ")</button>"

    state.statuses.forEach(function (st) {
      var cnt = statusCounts[st.id] || 0
      statusChipsHtml +=
        '<button type="button" class="chip-btn ' +
        (filters.statusId === st.id ? "active" : "") +
        '" data-chip-status="' +
        escapeHtml(st.id) +
        '"><span class="chip-dot" style="background:' +
        escapeHtml(st.color) +
        '"></span>' +
        escapeHtml(st.name) +
        " (" +
        cnt +
        ")</button>"
    })

    var statusOptionsHtml = '<option value="all">すべてのステータス</option>'
    state.statuses.forEach(function (st) {
      statusOptionsHtml +=
        '<option value="' +
        escapeHtml(st.id) +
        '"' +
        (filters.statusId === st.id ? " selected" : "") +
        ">" +
        escapeHtml(st.name) +
        "</option>"
    })

    var categoryOptionsHtml = '<option value="all">すべてのカテゴリ</option>'
    state.categories.forEach(function (cat) {
      categoryOptionsHtml +=
        '<option value="' +
        escapeHtml(cat.id) +
        '"' +
        (filters.categoryId === cat.id ? " selected" : "") +
        ">" +
        escapeHtml(cat.name) +
        "</option>"
    })

    var assigneeOptionsHtml = '<option value="all">すべての担当者</option>'
    assignees.forEach(function (name) {
      assigneeOptionsHtml +=
        '<option value="' +
        escapeHtml(name) +
        '"' +
        (filters.assignee === name ? " selected" : "") +
        ">" +
        escapeHtml(name) +
        "</option>"
    })

    var recordsHtml = ""
    if (filtered.length === 0) {
      recordsHtml =
        '<div class="empty-state">' +
        "<p>" +
        (totalCount === 0
          ? "レコードがまだありません。「➕ レコード登録・編集」から最初の案件・顧客を登録してください。"
          : "条件に一致するレコードがありません。") +
        "</p>" +
        '<div class="btn-row" style="justify-content:center;">' +
        '<button type="button" class="btn btn-primary" id="btn-empty-add">➕ 新規レコードを登録</button>' +
        (totalCount > 0
          ? '<button type="button" class="btn" id="btn-empty-reset-filter">絞り込みを解除</button>'
          : "") +
        "</div>" +
        "</div>"
    } else {
      recordsHtml = '<div class="record-list">'
      filtered.forEach(function (r) {
        var st = findStatus(r.statusId)
        var cat = findCategory(r.categoryId)
        var stColor = st ? st.color : "#64748b"
        var stName = st ? st.name : "未設定"
        var catColor = cat ? cat.color : "#64748b"
        var catName = cat ? cat.name : "未分類"
        var prioClass =
          r.priority === "高"
            ? "badge-priority-high"
            : r.priority === "低"
              ? "badge-priority-low"
              : "badge-priority-mid"
        var overdue = isOverdue(r)

        var quickStatusOpts = ""
        state.statuses.forEach(function (optSt) {
          quickStatusOpts +=
            '<option value="' +
            escapeHtml(optSt.id) +
            '"' +
            (r.statusId === optSt.id ? " selected" : "") +
            ">" +
            escapeHtml(optSt.name) +
            "</option>"
        })

        recordsHtml +=
          '<article class="record-card" style="border-left-color:' +
          escapeHtml(stColor) +
          '">' +
          '<div class="record-top">' +
          '<div class="record-title-wrap">' +
          '<div class="record-id">' +
          escapeHtml(r.id) +
          "</div>" +
          '<h3 class="record-title">' +
          escapeHtml(r.title) +
          "</h3>" +
          "</div>" +
          '<div class="record-badges">' +
          '<span class="badge" style="background:' +
          escapeHtml(stColor) +
          "22;color:" +
          escapeHtml(stColor) +
          ";border-color:" +
          escapeHtml(stColor) +
          '55;">' +
          escapeHtml(stName) +
          "</span>" +
          '<span class="badge" style="background:' +
          escapeHtml(catColor) +
          "18;color:" +
          escapeHtml(catColor) +
          ';">' +
          escapeHtml(catName) +
          "</span>" +
          '<span class="badge ' +
          prioClass +
          '">優先度：' +
          escapeHtml(r.priority) +
          "</span>" +
          "</div>" +
          "</div>" +
          '<div class="record-meta">' +
          '<div class="meta-item"><span class="meta-label">顧客・取引先</span><span class="meta-value">' +
          escapeHtml(r.customer || "—") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">担当者</span><span class="meta-value">' +
          escapeHtml(r.assignee || "未割当") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">金額・見込額</span><span class="meta-value">' +
          escapeHtml(formatYen(r.amount)) +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">期日・次回対応日</span><span class="meta-value ' +
          (overdue ? "is-overdue" : "") +
          '">' +
          escapeHtml(r.dueDate || "未設定") +
          (overdue ? "（期限超過）" : "") +
          "</span></div>" +
          "</div>" +
          (r.contact
            ? '<div style="font-size:0.83rem;color:var(--text-muted);margin-top:8px;word-break:break-word;">📞 連絡先：' +
              escapeHtml(r.contact) +
              "</div>"
            : "") +
          (r.memo ? '<div class="record-memo">' + escapeHtml(r.memo) + "</div>" : "") +
          '<div class="record-footer">' +
          '<div class="quick-status-wrap">' +
          '<label class="field-label" for="qs-' +
          escapeHtml(r.id) +
          '">ステータス変更：</label>' +
          '<select id="qs-' +
          escapeHtml(r.id) +
          '" class="quick-status-select" data-quick-status="' +
          escapeHtml(r.id) +
          '">' +
          quickStatusOpts +
          "</select>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-edit-record="' +
          escapeHtml(r.id) +
          '">✏️ 全項目を編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-delete-record="' +
          escapeHtml(r.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>" +
          "</article>"
      })
      recordsHtml += "</div>"
    }

    container.innerHTML =
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">総レコード数</div><div class="kpi-value">' +
      totalCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">対応中・未完了</div><div class="kpi-value is-primary">' +
      activeCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">合計金額（全件）</div><div class="kpi-value">' +
      escapeHtml(formatYen(totalAmount)) +
      "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">期限超過（未完了）</div><div class="kpi-value ' +
      (overdueCount > 0 ? "is-warning" : "") +
      '">' +
      overdueCount +
      "件</div></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-query">キーワード検索（件名・顧客・担当・メモ）</label>' +
      '<input type="text" id="filter-query" value="' +
      escapeHtml(filters.query) +
      '" placeholder="例：工務店、見積、佐藤..." />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-status">ステータス</label>' +
      '<select id="filter-status">' +
      statusOptionsHtml +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-category">カテゴリ</label>' +
      '<select id="filter-category">' +
      categoryOptionsHtml +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-assignee">担当者</label>' +
      '<select id="filter-assignee">' +
      assigneeOptionsHtml +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-sort">並び替え</label>' +
      '<select id="filter-sort">' +
      '<option value="updated_desc"' +
      (filters.sortBy === "updated_desc" ? " selected" : "") +
      ">更新が新しい順</option>" +
      '<option value="due_asc"' +
      (filters.sortBy === "due_asc" ? " selected" : "") +
      ">期日が近い順</option>" +
      '<option value="amount_desc"' +
      (filters.sortBy === "amount_desc" ? " selected" : "") +
      ">金額が高い順</option>" +
      '<option value="amount_asc"' +
      (filters.sortBy === "amount_asc" ? " selected" : "") +
      ">金額が低い順</option>" +
      "</select>" +
      "</div>" +
      "</div>" +
      '<div class="status-chips">' +
      statusChipsHtml +
      "</div>" +
      "</div>" +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;">' +
      '<div style="font-size:0.88rem;color:var(--text-muted);">表示中：<strong>' +
      filtered.length +
      "件</strong> / 全" +
      totalCount +
      "件</div>" +
      (filters.query ||
      filters.statusId !== "all" ||
      filters.categoryId !== "all" ||
      filters.assignee !== "all"
        ? '<button type="button" class="btn btn-sm" id="btn-clear-filters">条件をリセット</button>'
        : "") +
      "</div>" +
      recordsHtml

    var qInput = document.getElementById("filter-query")
    if (qInput) {
      qInput.addEventListener("input", function (e) {
        filters.query = e.target.value
        renderCurrentTab()
        var el = document.getElementById("filter-query")
        if (el) {
          el.focus()
          el.setSelectionRange(el.value.length, el.value.length)
        }
      })
    }

    var stSel = document.getElementById("filter-status")
    if (stSel) {
      stSel.addEventListener("change", function (e) {
        filters.statusId = e.target.value
        renderCurrentTab()
      })
    }

    var catSel = document.getElementById("filter-category")
    if (catSel) {
      catSel.addEventListener("change", function (e) {
        filters.categoryId = e.target.value
        renderCurrentTab()
      })
    }

    var asSel = document.getElementById("filter-assignee")
    if (asSel) {
      asSel.addEventListener("change", function (e) {
        filters.assignee = e.target.value
        renderCurrentTab()
      })
    }

    var sortSel = document.getElementById("filter-sort")
    if (sortSel) {
      sortSel.addEventListener("change", function (e) {
        filters.sortBy = e.target.value
        renderCurrentTab()
      })
    }

    container.querySelectorAll("[data-chip-status]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filters.statusId = btn.getAttribute("data-chip-status")
        renderCurrentTab()
      })
    })

    var clearBtn = document.getElementById("btn-clear-filters")
    if (clearBtn) {
      clearBtn.addEventListener("click", resetFilters)
    }

    var emptyAdd = document.getElementById("btn-empty-add")
    if (emptyAdd) {
      emptyAdd.addEventListener("click", function () {
        editingRecordId = null
        switchTab("form")
      })
    }

    var emptyReset = document.getElementById("btn-empty-reset-filter")
    if (emptyReset) {
      emptyReset.addEventListener("click", resetFilters)
    }

    container.querySelectorAll("[data-quick-status]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var recId = sel.getAttribute("data-quick-status")
        var rec = findRecord(recId)
        if (!rec) return
        rec.statusId = sel.value
        rec.updatedAt = nowIso()
        saveState()
        var st = findStatus(rec.statusId)
        showToast(
          "「" + rec.title + "」のステータスを「" + (st ? st.name : "") + "」に更新しました。",
        )
        renderCurrentTab()
      })
    })

    container.querySelectorAll("[data-edit-record]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingRecordId = btn.getAttribute("data-edit-record")
        switchTab("form")
      })
    })

    container.querySelectorAll("[data-delete-record]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var recId = btn.getAttribute("data-delete-record")
        var rec = findRecord(recId)
        if (!rec) return
        if (
          !window.confirm(
            "レコード「" +
              rec.title +
              "」（" +
              rec.id +
              "）を削除してもよろしいですか？\nこの操作は取り消せません。",
          )
        ) {
          return
        }
        state.records = state.records.filter(function (item) {
          return item.id !== recId
        })
        if (editingRecordId === recId) {
          editingRecordId = null
        }
        saveState()
        showToast("レコード「" + rec.title + "」を削除しました。")
        renderCurrentTab()
      })
    })
  }

  function resetFilters() {
    filters.query = ""
    filters.statusId = "all"
    filters.categoryId = "all"
    filters.assignee = "all"
    renderCurrentTab()
  }

  /* Tab 2: Record Create / Edit ALL Fields */
  function renderFormTab(container) {
    var rec = editingRecordId ? findRecord(editingRecordId) : null
    if (editingRecordId && !rec) {
      editingRecordId = null
    }

    var defaultStatusId = state.statuses.length > 0 ? state.statuses[0].id : ""
    var defaultCategoryId = state.categories.length > 0 ? state.categories[0].id : ""

    var formData = rec
      ? {
          id: rec.id,
          title: rec.title,
          customer: rec.customer,
          categoryId: rec.categoryId || defaultCategoryId,
          statusId: rec.statusId || defaultStatusId,
          assignee: rec.assignee,
          amount: rec.amount,
          dueDate: rec.dueDate,
          priority: rec.priority || "中",
          contact: rec.contact,
          memo: rec.memo,
        }
      : {
          id: "",
          title: "",
          customer: "",
          categoryId: defaultCategoryId,
          statusId: defaultStatusId,
          assignee: "",
          amount: 0,
          dueDate: todayIso(7),
          priority: "中",
          contact: "",
          memo: "",
        }

    var catOpts = ""
    if (state.categories.length === 0) {
      catOpts = '<option value="">（カテゴリ未登録）</option>'
    } else {
      state.categories.forEach(function (c) {
        catOpts +=
          '<option value="' +
          escapeHtml(c.id) +
          '"' +
          (formData.categoryId === c.id ? " selected" : "") +
          ">" +
          escapeHtml(c.name) +
          "</option>"
      })
    }

    var stOpts = ""
    if (state.statuses.length === 0) {
      stOpts = '<option value="">（ステータス未登録）</option>'
    } else {
      state.statuses.forEach(function (s) {
        stOpts +=
          '<option value="' +
          escapeHtml(s.id) +
          '"' +
          (formData.statusId === s.id ? " selected" : "") +
          ">" +
          escapeHtml(s.name) +
          "</option>"
      })
    }

    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (rec ? "✏️ レコード編集（" + escapeHtml(rec.id) + "）" : "➕ 新規レコード登録") +
      "</h2>" +
      '<p class="card-subtitle">' +
      (rec ? "すべての項目を修正して保存できます。" : "案件・顧客・社内タスクを1件登録します。") +
      "</p>" +
      "</div>" +
      "</div>" +
      (rec
        ? '<div class="edit-banner">' +
          "<span>現在 <strong>" +
          escapeHtml(rec.id) +
          "「" +
          escapeHtml(rec.title) +
          "」</strong> を編集中です。</span>" +
          '<button type="button" class="btn btn-sm" id="btn-cancel-record-edit">新規登録へ切り替え</button>' +
          "</div>"
        : "") +
      '<form id="record-form" class="form-grid">' +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="rec-title">案件・件名<span class="req">*必須</span></label>' +
      '<input type="text" id="rec-title" required value="' +
      escapeHtml(formData.title) +
      '" placeholder="例：ホームページ改修の見積作成" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-customer">顧客・取引先名<span class="req">*必須</span></label>' +
      '<input type="text" id="rec-customer" required value="' +
      escapeHtml(formData.customer) +
      '" placeholder="例：株式会社〇〇" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-assignee">担当者</label>' +
      '<input type="text" id="rec-assignee" value="' +
      escapeHtml(formData.assignee) +
      '" placeholder="例：佐藤" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-category">カテゴリ</label>' +
      '<select id="rec-category">' +
      catOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-status">ステータス</label>' +
      '<select id="rec-status">' +
      stOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-amount">金額・見込額（円）</label>' +
      '<input type="number" id="rec-amount" min="0" step="1" value="' +
      escapeHtml(formData.amount) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-due">期日・次回対応日</label>' +
      '<input type="date" id="rec-due" value="' +
      escapeHtml(formData.dueDate) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-priority">優先度</label>' +
      '<select id="rec-priority">' +
      '<option value="高"' +
      (formData.priority === "高" ? " selected" : "") +
      ">高</option>" +
      '<option value="中"' +
      (formData.priority === "中" ? " selected" : "") +
      ">中</option>" +
      '<option value="低"' +
      (formData.priority === "低" ? " selected" : "") +
      ">低</option>" +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-contact">連絡先（メール・電話など）</label>' +
      '<input type="text" id="rec-contact" value="' +
      escapeHtml(formData.contact) +
      '" placeholder="例：tanaka@example.com / 03-0000-0000" />' +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="rec-memo">詳細メモ・対応履歴</label>' +
      '<textarea id="rec-memo" placeholder="打ち合わせ内容や次のアクションを記録...">' +
      escapeHtml(formData.memo) +
      "</textarea>" +
      "</div>" +
      '<div class="form-full btn-row" style="justify-content:space-between;margin-top:4px;">' +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary">' +
      (rec ? "💾 変更を保存する" : "➕ レコードを登録する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-back-list">一覧へ戻る</button>' +
      "</div>" +
      (rec
        ? '<button type="button" class="btn btn-danger" id="btn-delete-in-form">🗑️ このレコードを削除</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>"

    var cancelEditBtn = document.getElementById("btn-cancel-record-edit")
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", function () {
        editingRecordId = null
        renderCurrentTab()
      })
    }

    var backBtn = document.getElementById("btn-back-list")
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        editingRecordId = null
        switchTab("list")
      })
    }

    var delInForm = document.getElementById("btn-delete-in-form")
    if (delInForm && rec) {
      delInForm.addEventListener("click", function () {
        if (
          !window.confirm(
            "レコード「" +
              rec.title +
              "」（" +
              rec.id +
              "）を削除してもよろしいですか？\nこの操作は取り消せません。",
          )
        ) {
          return
        }
        state.records = state.records.filter(function (item) {
          return item.id !== rec.id
        })
        editingRecordId = null
        saveState()
        showToast("レコード「" + rec.title + "」を削除しました。")
        switchTab("list")
      })
    }

    var formEl = document.getElementById("record-form")
    if (formEl) {
      formEl.addEventListener("submit", function (e) {
        e.preventDefault()
        var title = document.getElementById("rec-title").value.trim()
        var customer = document.getElementById("rec-customer").value.trim()
        if (!title || !customer) {
          showToast("「案件・件名」と「顧客・取引先名」は必須です。")
          return
        }
        var payload = {
          title: title,
          customer: customer,
          assignee: document.getElementById("rec-assignee").value.trim(),
          categoryId: document.getElementById("rec-category").value,
          statusId: document.getElementById("rec-status").value,
          amount: Math.max(0, Number(document.getElementById("rec-amount").value) || 0),
          dueDate: document.getElementById("rec-due").value,
          priority: document.getElementById("rec-priority").value,
          contact: document.getElementById("rec-contact").value.trim(),
          memo: document.getElementById("rec-memo").value.trim(),
          updatedAt: nowIso(),
        }

        if (rec) {
          Object.assign(rec, payload)
          saveState()
          editingRecordId = null
          showToast("レコード「" + payload.title + "」を更新しました。")
          switchTab("list")
        } else {
          var newRec = Object.assign(
            {
              id: nextRecordId(),
              createdAt: nowIso(),
            },
            payload,
          )
          state.records.unshift(newRec)
          saveState()
          showToast("レコード「" + payload.title + "」（" + newRec.id + "）を登録しました。")
          switchTab("list")
        }
      })
    }
  }

  /* Tab 3: Status & Category Settings (Full CRUD on BOTH) */
  function renderMasterTab(container) {
    var editSt = editingStatusId ? findStatus(editingStatusId) : null
    if (editingStatusId && !editSt) editingStatusId = null

    var editCat = editingCategoryId ? findCategory(editingCategoryId) : null
    if (editingCategoryId && !editCat) editingCategoryId = null

    var statusListHtml = ""
    if (state.statuses.length === 0) {
      statusListHtml =
        '<div class="empty-state"><p>ステータスがありません。下から追加してください。</p></div>'
    } else {
      statusListHtml = '<div class="master-list">'
      state.statuses.forEach(function (st) {
        var usedCount = state.records.filter(function (r) {
          return r.statusId === st.id
        }).length
        statusListHtml +=
          '<div class="master-item">' +
          '<div class="master-info">' +
          '<span class="master-swatch" style="background:' +
          escapeHtml(st.color) +
          '"></span>' +
          '<span class="master-name">' +
          escapeHtml(st.name) +
          "</span>" +
          (st.isDone ? '<span class="badge badge-priority-low">完了扱い</span>' : "") +
          '<span class="master-desc">（使用中：' +
          usedCount +
          "件）</span>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-edit-status="' +
          escapeHtml(st.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-delete-status="' +
          escapeHtml(st.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>"
      })
      statusListHtml += "</div>"
    }

    var catListHtml = ""
    if (state.categories.length === 0) {
      catListHtml =
        '<div class="empty-state"><p>カテゴリがありません。下から追加してください。</p></div>'
    } else {
      catListHtml = '<div class="master-list">'
      state.categories.forEach(function (cat) {
        var usedCount = state.records.filter(function (r) {
          return r.categoryId === cat.id
        }).length
        catListHtml +=
          '<div class="master-item">' +
          '<div class="master-info">' +
          '<span class="master-swatch" style="background:' +
          escapeHtml(cat.color) +
          '"></span>' +
          "<div>" +
          '<div class="master-name">' +
          escapeHtml(cat.name) +
          ' <span class="master-desc">（使用中：' +
          usedCount +
          "件）</span></div>" +
          (cat.description
            ? '<div class="master-desc">' + escapeHtml(cat.description) + "</div>"
            : "") +
          "</div>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-edit-category="' +
          escapeHtml(cat.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-delete-category="' +
          escapeHtml(cat.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>"
      })
      catListHtml += "</div>"
    }

    container.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">🏷️ ステータス管理</h2>' +
      '<p class="card-subtitle">自社の業務フローに合わせて追加・名称/色変更・削除できます。</p>' +
      "</div>" +
      "</div>" +
      statusListHtml +
      '<form id="status-form" class="master-form">' +
      "<strong>" +
      (editSt ? "✏️ ステータスを編集：" + escapeHtml(editSt.name) : "➕ 新しいステータスを追加") +
      "</strong>" +
      '<div class="master-form-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="st-name">ステータス名<span class="req">*必須</span></label>' +
      '<input type="text" id="st-name" required value="' +
      escapeHtml(editSt ? editSt.name : "") +
      '" placeholder="例：請求書送付済" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="st-color">表示色</label>' +
      '<input type="color" id="st-color" value="' +
      escapeHtml(editSt ? editSt.color : "#0f766e") +
      '" />' +
      "</div>" +
      "</div>" +
      '<label class="checkbox-row">' +
      '<input type="checkbox" id="st-done"' +
      (editSt && editSt.isDone ? " checked" : "") +
      " />" +
      "<span>このステータスを「完了・終了扱い」（期限超過アラート対象外）にする</span>" +
      "</label>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editSt ? "💾 ステータスを更新" : "➕ ステータスを追加") +
      "</button>" +
      (editSt
        ? '<button type="button" class="btn btn-sm" id="btn-cancel-st-edit">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">📂 カテゴリ管理</h2>' +
      '<p class="card-subtitle">案件種別や部門ごとの分類を自由に追加・編集・削除できます。</p>' +
      "</div>" +
      "</div>" +
      catListHtml +
      '<form id="category-form" class="master-form">' +
      "<strong>" +
      (editCat ? "✏️ カテゴリを編集：" + escapeHtml(editCat.name) : "➕ 新しいカテゴリを追加") +
      "</strong>" +
      '<div class="master-form-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="cat-name">カテゴリ名<span class="req">*必須</span></label>' +
      '<input type="text" id="cat-name" required value="' +
      escapeHtml(editCat ? editCat.name : "") +
      '" placeholder="例：補助金申請" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cat-color">表示色</label>' +
      '<input type="color" id="cat-color" value="' +
      escapeHtml(editCat ? editCat.color : "#0369a1") +
      '" />' +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cat-desc">説明メモ（任意）</label>' +
      '<input type="text" id="cat-desc" value="' +
      escapeHtml(editCat ? editCat.description : "") +
      '" placeholder="例：助成金・補助金の申請サポート案件" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editCat ? "💾 カテゴリを更新" : "➕ カテゴリを追加") +
      "</button>" +
      (editCat
        ? '<button type="button" class="btn btn-sm" id="btn-cancel-cat-edit">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"

    /* Status events */
    container.querySelectorAll("[data-edit-status]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingStatusId = btn.getAttribute("data-edit-status")
        renderCurrentTab()
      })
    })

    container.querySelectorAll("[data-delete-status]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-delete-status")
        var st = findStatus(id)
        if (!st) return
        var usedCount = state.records.filter(function (r) {
          return r.statusId === id
        }).length
        var msg =
          "ステータス「" +
          st.name +
          "」を削除してもよろしいですか？" +
          (usedCount > 0
            ? "\n※現在 " +
              usedCount +
              "件のレコードがこのステータスを使用中です（削除後は先頭ステータスまたは未設定に変更されます）。"
            : "")
        if (!window.confirm(msg)) return

        state.statuses = state.statuses.filter(function (item) {
          return item.id !== id
        })
        var fallbackId = state.statuses.length > 0 ? state.statuses[0].id : ""
        state.records.forEach(function (r) {
          if (r.statusId === id) r.statusId = fallbackId
        })
        if (filters.statusId === id) filters.statusId = "all"
        if (editingStatusId === id) editingStatusId = null
        saveState()
        showToast("ステータス「" + st.name + "」を削除しました。")
        renderCurrentTab()
      })
    })

    var cancelStBtn = document.getElementById("btn-cancel-st-edit")
    if (cancelStBtn) {
      cancelStBtn.addEventListener("click", function () {
        editingStatusId = null
        renderCurrentTab()
      })
    }

    var stForm = document.getElementById("status-form")
    if (stForm) {
      stForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("st-name").value.trim()
        var color = document.getElementById("st-color").value || "#0f766e"
        var isDone = document.getElementById("st-done").checked
        if (!name) {
          showToast("ステータス名を入力してください。")
          return
        }
        if (editSt) {
          editSt.name = name
          editSt.color = color
          editSt.isDone = isDone
          editingStatusId = null
          saveState()
          showToast("ステータス「" + name + "」を更新しました。")
        } else {
          state.statuses.push({
            id: makeId("st"),
            name: name,
            color: color,
            isDone: isDone,
          })
          saveState()
          showToast("ステータス「" + name + "」を追加しました。")
        }
        renderCurrentTab()
      })
    }

    /* Category events */
    container.querySelectorAll("[data-edit-category]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingCategoryId = btn.getAttribute("data-edit-category")
        renderCurrentTab()
      })
    })

    container.querySelectorAll("[data-delete-category]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-delete-category")
        var cat = findCategory(id)
        if (!cat) return
        var usedCount = state.records.filter(function (r) {
          return r.categoryId === id
        }).length
        var msg =
          "カテゴリ「" +
          cat.name +
          "」を削除してもよろしいですか？" +
          (usedCount > 0
            ? "\n※現在 " +
              usedCount +
              "件のレコードがこのカテゴリを使用中です（削除後は先頭カテゴリまたは未分類に変更されます）。"
            : "")
        if (!window.confirm(msg)) return

        state.categories = state.categories.filter(function (item) {
          return item.id !== id
        })
        var fallbackId = state.categories.length > 0 ? state.categories[0].id : ""
        state.records.forEach(function (r) {
          if (r.categoryId === id) r.categoryId = fallbackId
        })
        if (filters.categoryId === id) filters.categoryId = "all"
        if (editingCategoryId === id) editingCategoryId = null
        saveState()
        showToast("カテゴリ「" + cat.name + "」を削除しました。")
        renderCurrentTab()
      })
    })

    var cancelCatBtn = document.getElementById("btn-cancel-cat-edit")
    if (cancelCatBtn) {
      cancelCatBtn.addEventListener("click", function () {
        editingCategoryId = null
        renderCurrentTab()
      })
    }

    var catForm = document.getElementById("category-form")
    if (catForm) {
      catForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("cat-name").value.trim()
        var color = document.getElementById("cat-color").value || "#0369a1"
        var desc = document.getElementById("cat-desc").value.trim()
        if (!name) {
          showToast("カテゴリ名を入力してください。")
          return
        }
        if (editCat) {
          editCat.name = name
          editCat.color = color
          editCat.description = desc
          editingCategoryId = null
          saveState()
          showToast("カテゴリ「" + name + "」を更新しました。")
        } else {
          state.categories.push({
            id: makeId("cat"),
            name: name,
            color: color,
            description: desc,
          })
          saveState()
          showToast("カテゴリ「" + name + "」を追加しました。")
        }
        renderCurrentTab()
      })
    }
  }

  /* Tab 4: Data Management */
  function downloadTextFile(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType })
    var url = URL.createObjectURL(blob)
    var a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function exportJson() {
    var filename = "kintone-daitai-backup-" + todayIso(0) + ".json"
    downloadTextFile(filename, JSON.stringify(state, null, 2), "application/json;charset=utf-8")
    showToast("JSONバックアップを出力しました。")
  }

  function csvCell(val) {
    var s = String(val == null ? "" : val).replace(/"/g, '""')
    return '"' + s + '"'
  }

  function exportCsv() {
    var headers = [
      "ID",
      "案件・件名",
      "顧客・取引先",
      "カテゴリ",
      "ステータス",
      "担当者",
      "金額(円)",
      "期日",
      "優先度",
      "連絡先",
      "詳細メモ",
      "更新日時",
    ]
    var lines = [headers.map(csvCell).join(",")]
    state.records.forEach(function (r) {
      var st = findStatus(r.statusId)
      var cat = findCategory(r.categoryId)
      lines.push(
        [
          r.id,
          r.title,
          r.customer,
          cat ? cat.name : "未分類",
          st ? st.name : "未設定",
          r.assignee,
          r.amount,
          r.dueDate,
          r.priority,
          r.contact,
          r.memo,
          r.updatedAt,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    var bom = "\uFEFF"
    var filename = "kintone-daitai-records-" + todayIso(0) + ".csv"
    downloadTextFile(filename, bom + lines.join("\r\n"), "text/csv;charset=utf-8")
    showToast("Excel対応CSV（" + state.records.length + "件）を出力しました。")
  }

  function renderDataTab(container) {
    var folderStatusText = fsState.dirHandle
      ? "現在「" +
        escapeHtml(fsState.folderName) +
        "/" +
        escapeHtml(DATA_FILE_NAME) +
        "」へ自動保存中です。"
      : fsState.supported
        ? "未接続です。PC版Chrome／Edgeなら指定フォルダへ毎回自動保存できます。"
        : "お使いのブラウザはPCフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。"

    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">⚙️ データ管理・バックアップ</h2>' +
      '<p class="card-subtitle">現在の登録件数：レコード ' +
      state.records.length +
      "件 ／ ステータス " +
      state.statuses.length +
      "件 ／ カテゴリ " +
      state.categories.length +
      "件</p>" +
      "</div>" +
      "</div>" +
      '<div class="data-grid">' +
      '<div class="data-box">' +
      "<h3>📁 PCフォルダ自動保存（Chrome / Edge推奨）</h3>" +
      "<p>" +
      folderStatusText +
      "</p>" +
      '<div class="btn-row">' +
      (fsState.dirHandle
        ? '<button type="button" class="btn btn-danger btn-sm" id="btn-data-disconnect">接続を解除する</button>'
        : fsState.savedHandle
          ? '<button type="button" class="btn btn-primary btn-sm" id="btn-data-reconnect">前回フォルダへ再接続</button>' +
            '<button type="button" class="btn btn-sm" id="btn-data-connect">別フォルダを選ぶ</button>'
          : '<button type="button" class="btn btn-primary btn-sm" id="btn-data-connect"' +
            (fsState.supported ? "" : " disabled") +
            ">📁 保存先フォルダを選ぶ</button>") +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>💾 JSON出力・復元（全データバックアップ）</h3>" +
      "<p>レコード・ステータス・カテゴリをまるごと1つのJSONファイルで保存・復元できます。別PCへの移行にも使えます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-json">⬇️ JSONを出力</button>' +
      '<label class="btn btn-sm" for="input-import-json" style="cursor:pointer;">⬆️ JSONから復元</label>' +
      '<input type="file" id="input-import-json" accept="application/json,.json" class="hidden" />' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📊 CSV出力（Excel・スプレッドシート用）</h3>" +
      "<p>文字化けしないUTF-8（BOM付き）形式でレコード一覧を出力します。経理共有や集計にそのまま使えます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-csv">⬇️ CSVを出力（' +
      state.records.length +
      "件）</button>" +
      "</div>" +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>🔄 サンプル再投入・全データ初期化</h3>" +
      "<p>動作確認用のサンプルデータへ戻すか、レコード0件のまっさらな状態から使い始められます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning btn-sm" id="btn-reload-sample">🔄 サンプルデータを再投入</button>' +
      '<button type="button" class="btn btn-danger btn-sm" id="btn-reset-empty">🗑️ 全データを初期化（0件）</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>"

    var btnConnect = document.getElementById("btn-data-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectPcFolder)
    var btnReconnect = document.getElementById("btn-data-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectPcFolder)
    var btnDisconnect = document.getElementById("btn-data-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectPcFolder)

    var btnJson = document.getElementById("btn-export-json")
    if (btnJson) btnJson.addEventListener("click", exportJson)

    var btnCsv = document.getElementById("btn-export-csv")
    if (btnCsv) btnCsv.addEventListener("click", exportCsv)

    var inputJson = document.getElementById("input-import-json")
    if (inputJson) {
      inputJson.addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0]
        if (!file) return
        var reader = new FileReader()
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || ""))
            if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.records)) {
              showToast("対応していないJSON形式です。本アプリで出力したJSONを選択してください。")
              return
            }
            if (
              !window.confirm(
                "現在のデータを上書きして「" +
                  file.name +
                  "」（レコード " +
                  parsed.records.length +
                  "件）を復元してもよろしいですか？",
              )
            ) {
              return
            }
            state = normalizeState(parsed)
            editingRecordId = null
            editingStatusId = null
            editingCategoryId = null
            filters.statusId = "all"
            filters.categoryId = "all"
            filters.assignee = "all"
            filters.query = ""
            saveState()
            showToast("JSONからデータを復元しました（レコード " + state.records.length + "件）。")
            renderAll()
          } catch (err) {
            showToast("JSONファイルの読み込みに失敗しました。ファイル内容を確認してください。")
          }
        }
        reader.readAsText(file, "utf-8")
        e.target.value = ""
      })
    }

    var btnSample = document.getElementById("btn-reload-sample")
    if (btnSample) {
      btnSample.addEventListener("click", function () {
        if (
          !window.confirm(
            "現在のレコード・ステータス・カテゴリをすべて上書きして、初期サンプルデータを再投入してもよろしいですか？",
          )
        ) {
          return
        }
        state = createSampleData()
        editingRecordId = null
        editingStatusId = null
        editingCategoryId = null
        filters.statusId = "all"
        filters.categoryId = "all"
        filters.assignee = "all"
        filters.query = ""
        saveState()
        showToast("サンプルデータを再投入しました。")
        renderAll()
      })
    }

    var btnReset = document.getElementById("btn-reset-empty")
    if (btnReset) {
      btnReset.addEventListener("click", function () {
        if (
          !window.confirm(
            "すべてのレコードを削除して0件（初期状態）に戻してもよろしいですか？\n必要な場合は先にJSON出力でバックアップを取ってください。",
          )
        ) {
          return
        }
        state = createEmptyData()
        editingRecordId = null
        editingStatusId = null
        editingCategoryId = null
        filters.statusId = "all"
        filters.categoryId = "all"
        filters.assignee = "all"
        filters.query = ""
        saveState()
        showToast("全データを初期化（レコード0件）しました。")
        renderAll()
      })
    }
  }

  /* Navigation & Render */
  function switchTab(tabName) {
    currentTab = tabName
    document.querySelectorAll("#main-tabs .tab-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    renderCurrentTab()
  }

  function renderCurrentTab() {
    var container = document.getElementById("tab-content")
    if (!container) return
    if (currentTab === "list") {
      renderListTab(container)
    } else if (currentTab === "form") {
      renderFormTab(container)
    } else if (currentTab === "master") {
      renderMasterTab(container)
    } else if (currentTab === "data") {
      renderDataTab(container)
    }
  }

  function renderAll() {
    renderStorageBar()
    renderCurrentTab()
  }

  function init() {
    document.querySelectorAll("#main-tabs .tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var nextTab = btn.getAttribute("data-tab")
        if (nextTab === "form" && currentTab !== "form") {
          editingRecordId = null
        }
        switchTab(nextTab)
      })
    })

    var quickAdd = document.getElementById("btn-quick-add")
    if (quickAdd) {
      quickAdd.addEventListener("click", function () {
        editingRecordId = null
        switchTab("form")
      })
    }

    renderAll()

    loadPersistedDirHandle().then(function (handle) {
      if (!handle) return
      fsState.savedHandle = handle
      fsState.folderName = handle.name || "選択フォルダ"
      if (typeof handle.queryPermission === "function") {
        handle
          .queryPermission({ mode: "readwrite" })
          .then(function (perm) {
            if (perm === "granted") {
              fsState.dirHandle = handle
            }
            renderStorageBar()
          })
          .catch(function () {
            renderStorageBar()
          })
      } else {
        renderStorageBar()
      }
    })
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
