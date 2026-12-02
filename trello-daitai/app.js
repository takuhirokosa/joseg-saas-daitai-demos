;(function () {
  "use strict"

  var STORAGE_KEY = "trello_daitai_kanban_state_v1"
  var DATA_FILE_NAME = "trello-daitai-data.json"
  var FS_DB_NAME = "trello_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var COLUMNS = [
    { key: "未着手", label: "未着手", badgeClass: "badge-col-todo", dotColor: "#64748b" },
    { key: "進行中", label: "進行中", badgeClass: "badge-col-doing", dotColor: "#0369a1" },
    { key: "確認待ち", label: "確認待ち", badgeClass: "badge-col-review", dotColor: "#b45309" },
    { key: "完了", label: "完了", badgeClass: "badge-col-done", dotColor: "#15803d" },
  ]

  var COLUMN_KEYS = COLUMNS.map(function (c) {
    return c.key
  })

  var toastTimer = null

  function formatDateYMD(date) {
    var y = date.getFullYear()
    var m = String(date.getMonth() + 1).padStart(2, "0")
    var d = String(date.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + d
  }

  function addDaysYMD(baseDate, offsetDays) {
    var d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate())
    d.setDate(d.getDate() + offsetDays)
    return formatDateYMD(d)
  }

  function formatTimeHMS(date) {
    var pad = function (n) {
      return String(n).padStart(2, "0")
    }
    return pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds())
  }

  function formatDateTimeNow() {
    var now = new Date()
    return formatDateYMD(now) + " " + formatTimeHMS(now)
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function generateId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  function generateCardCode(cards) {
    var maxNum = 0
    cards.forEach(function (card) {
      var m = /^CARD-(\d+)$/.exec(card.code || "")
      if (m) {
        var n = parseInt(m[1], 10)
        if (n > maxNum) maxNum = n
      }
    })
    return "CARD-" + String(maxNum + 1).padStart(3, "0")
  }

  function createSampleData() {
    var today = new Date()
    var nowStr = formatDateTimeNow()

    var boards = [
      {
        id: "brd-1",
        name: "Webサイト刷新プロジェクト",
        description: "コーポレートサイトのリニューアル・LP制作タスク管理",
      },
      {
        id: "brd-2",
        name: "顧客導入・オンボーディング",
        description: "新規契約クライアントの初期設定・操作レクチャー進行管理",
      },
      {
        id: "brd-3",
        name: "バックオフィス・定例業務",
        description: "請求処理・採用・社内マニュアル整備の定例タスク",
      },
    ]

    var labels = [
      { id: "lbl-1", name: "至急対応", color: "#dc2626" },
      { id: "lbl-2", name: "デザイン・制作", color: "#0369a1" },
      { id: "lbl-3", name: "顧客確認待ち", color: "#d97706" },
      { id: "lbl-4", name: "定例・改善", color: "#0f766e" },
    ]

    var cards = [
      {
        id: "card-1",
        code: "CARD-001",
        title: "トップページLPのファーストビュー文言・導線修正",
        boardId: "brd-1",
        column: "進行中",
        labelId: "lbl-1",
        assignee: "佐藤 健太",
        dueDate: addDaysYMD(today, -2),
        checklist: [
          { text: "競合3社の訴求ポイント整理", done: true },
          { text: "CTAボタン文言のA/B案作成", done: true },
          { text: "スマホ表示（375px）での折り返し最終確認", done: false },
        ],
        memo: "代表レビューで『導入メリットを3行以内に絞る』方針に決定。本日中に最終版を共有する。",
        updatedAt: nowStr,
      },
      {
        id: "card-2",
        code: "CARD-002",
        title: "料金プラン比較表のコンポーネント設計・画像差し替え",
        boardId: "brd-1",
        column: "未着手",
        labelId: "lbl-2",
        assignee: "高橋 美咲",
        dueDate: addDaysYMD(today, 3),
        checklist: [
          { text: "新料金改定表の数値確認（営業部）", done: false },
          { text: "PC・スマホ別の表レイアウト作成", done: false },
          { text: "FAQセクションとのリンク整合性チェック", done: false },
        ],
        memo: "月額・年額切替の見せ方をシンプルに統一する。",
        updatedAt: nowStr,
      },
      {
        id: "card-3",
        code: "CARD-003",
        title: "株式会社青葉商事様 初期アカウント発行＆データ移行確認",
        boardId: "brd-2",
        column: "確認待ち",
        labelId: "lbl-3",
        assignee: "鈴木 一郎",
        dueDate: addDaysYMD(today, 1),
        checklist: [
          { text: "CSVインポート用テンプレートの事前検証", done: true },
          { text: "管理者権限アカウントの発行通知送付", done: true },
          { text: "先方担当者によるテストログイン完了報告受領", done: false },
        ],
        memo: "先方の情報システム部へ確認依頼済み。明日15時までに返答予定。",
        updatedAt: nowStr,
      },
      {
        id: "card-4",
        code: "CARD-004",
        title: "導入キックオフMTG資料と操作マニュアルPDFの最終化",
        boardId: "brd-2",
        column: "進行中",
        labelId: "lbl-1",
        assignee: "田中 優子",
        dueDate: addDaysYMD(today, 0),
        checklist: [
          { text: "画面キャプチャを最新UIへ差し替え", done: true },
          { text: "よくある質問トップ5を巻末に追加", done: false },
        ],
        memo: "明日の10時からのオンライン説明会で使用する配布資料。",
        updatedAt: nowStr,
      },
      {
        id: "card-5",
        code: "CARD-005",
        title: "今月分の外注パートナー請求書回収・支払一覧チェック",
        boardId: "brd-3",
        column: "未着手",
        labelId: "lbl-4",
        assignee: "伊藤 誠",
        dueDate: addDaysYMD(today, 5),
        checklist: [
          { text: "全パートナーからの請求書PDF受領確認", done: false },
          { text: "インボイス登録番号と振込先口座の突合", done: false },
        ],
        memo: "月末3営業日前までに経理フォルダへ格納する。",
        updatedAt: nowStr,
      },
      {
        id: "card-6",
        code: "CARD-006",
        title: "新入社員向けオンボーディング手順書のNotion→社内Wiki移行",
        boardId: "brd-3",
        column: "完了",
        labelId: "lbl-4",
        assignee: "山本 さくら",
        dueDate: addDaysYMD(today, -3),
        checklist: [
          { text: "PC初期セットアップ手順の最新化", done: true },
          { text: "勤怠・経費精算リンクの動作確認", done: true },
        ],
        memo: "全項目移行完了。次回の入社オリエンテーションから新手順書を適用。",
        updatedAt: nowStr,
      },
    ]

    return {
      version: 1,
      boards: boards,
      labels: labels,
      cards: cards,
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      boards: [],
      labels: [],
      cards: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return { ok: false, error: "JSONオブジェクトではありません。" }
    }
    if (!Array.isArray(raw.cards)) {
      return { ok: false, error: "cards 配列が見つかりません。" }
    }
    var boards = Array.isArray(raw.boards)
      ? raw.boards
          .filter(function (b) {
            return b && typeof b === "object" && String(b.name || "").trim()
          })
          .map(function (b) {
            return {
              id: String(b.id || generateId("brd")),
              name: String(b.name).trim(),
              description: String(b.description || "").trim(),
            }
          })
      : []

    var labels = Array.isArray(raw.labels)
      ? raw.labels
          .filter(function (l) {
            return l && typeof l === "object" && String(l.name || "").trim()
          })
          .map(function (l) {
            var color = /^#[0-9a-fA-F]{6}$/.test(String(l.color || "")) ? l.color : "#0f766e"
            return {
              id: String(l.id || generateId("lbl")),
              name: String(l.name).trim(),
              color: color,
            }
          })
      : []

    var boardIds = {}
    boards.forEach(function (b) {
      boardIds[b.id] = true
    })
    var labelIds = {}
    labels.forEach(function (l) {
      labelIds[l.id] = true
    })

    var cards = raw.cards
      .filter(function (c) {
        return c && typeof c === "object" && String(c.title || "").trim()
      })
      .map(function (c, idx) {
        var col = COLUMN_KEYS.indexOf(c.column) >= 0 ? c.column : "未着手"
        var checklist = Array.isArray(c.checklist)
          ? c.checklist
              .filter(function (item) {
                return item && typeof item === "object" && String(item.text || "").trim()
              })
              .map(function (item) {
                return {
                  text: String(item.text).trim(),
                  done: Boolean(item.done),
                }
              })
          : []
        return {
          id: String(c.id || generateId("card")),
          code: String(c.code || "CARD-" + String(idx + 1).padStart(3, "0")),
          title: String(c.title).trim(),
          boardId: boardIds[c.boardId] ? c.boardId : "",
          column: col,
          labelId: labelIds[c.labelId] ? c.labelId : "",
          assignee: String(c.assignee || "").trim(),
          dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(c.dueDate || "")) ? c.dueDate : "",
          checklist: checklist,
          memo: String(c.memo || "").trim(),
          updatedAt: String(c.updatedAt || formatDateTimeNow()),
        }
      })

    return {
      ok: true,
      state: {
        version: 1,
        boards: boards,
        labels: labels,
        cards: cards,
      },
    }
  }

  function importStateJSON(text) {
    try {
      var parsed = JSON.parse(text)
      return normalizeState(parsed)
    } catch (e) {
      return { ok: false, error: "JSONの解析に失敗しました。" }
    }
  }

  function exportStateJSON(state) {
    return JSON.stringify(state, null, 2)
  }

  function loadInitialState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        var res = importStateJSON(raw)
        if (res.ok) return res.state
      }
    } catch (e) {
      // localStorage 不可または破損時はサンプルで初期化
    }
    var sample = createSampleData()
    try {
      window.localStorage.setItem(STORAGE_KEY, exportStateJSON(sample))
    } catch (e) {
      // noop
    }
    return sample
  }

  var appState = loadInitialState()

  var uiState = {
    activeTab: "list",
    search: "",
    filterBoardId: "all",
    filterColumn: "all",
    filterLabelId: "all",
    editingCardId: null,
    editingBoardId: null,
    editingLabelId: null,
  }

  /* File System Access API + IndexedDB handle persistence */
  var fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    savedHandle: null,
    folderName: "",
    lastSavedAt: "",
    error: "",
  }
  var fsWriteChain = Promise.resolve()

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
      .catch(function () {
        // IndexedDB 利用不可時はセッション内接続のみで継続
      })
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

  function queueWriteToPcFolder(jsonText) {
    if (!fsState.dirHandle) return
    var handle = fsState.dirHandle
    fsWriteChain = fsWriteChain.then(function () {
      return handle
        .getFileHandle(DATA_FILE_NAME, { create: true })
        .then(function (fileHandle) {
          return fileHandle.createWritable()
        })
        .then(function (writable) {
          return writable.write(jsonText).then(function () {
            return writable.close()
          })
        })
        .then(function () {
          fsState.lastSavedAt = formatTimeHMS(new Date())
          fsState.error = ""
          renderStorageBar()
        })
        .catch(function (err) {
          fsState.error = "フォルダへの自動保存に失敗しました（再接続してください）"
          fsState.dirHandle = null
          renderStorageBar()
          if (err && err.name !== "AbortError") {
            showToast(
              "PCフォルダへの保存に失敗しました。再接続するかJSONバックアップをご利用ください。",
            )
          }
        })
    })
  }

  function saveState() {
    var jsonText = exportStateJSON(appState)
    try {
      window.localStorage.setItem(STORAGE_KEY, jsonText)
    } catch (e) {
      showToast("ブラウザ保存領域に書き込めませんでした。JSONバックアップをご利用ください。")
    }
    if (fsState.dirHandle) {
      queueWriteToPcFolder(jsonText)
    }
  }

  function activateDirHandle(handle, isReconnect) {
    return handle
      .getFileHandle(DATA_FILE_NAME, { create: false })
      .then(function (fileHandle) {
        return fileHandle.getFile()
      })
      .then(function (file) {
        return file.text()
      })
      .then(function (text) {
        var imported = importStateJSON(text)
        if (imported.ok) {
          var shouldLoad = isReconnect
            ? true
            : window.confirm(
                "選んだフォルダに既存のカンバンデータ（" +
                  DATA_FILE_NAME +
                  "）が見つかりました。\n\n" +
                  "「OK」：既存のデータを読み込んで続ける\n" +
                  "「キャンセル」：現在の画面データで上書き保存する",
              )
          if (shouldLoad) {
            appState = imported.state
            resetUiSelections()
            try {
              window.localStorage.setItem(STORAGE_KEY, exportStateJSON(appState))
            } catch (e) {
              // noop
            }
            return true
          }
        }
        return false
      })
      .catch(function () {
        return false
      })
      .then(function (loadedExisting) {
        fsState.dirHandle = handle
        fsState.savedHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        fsState.error = ""
        return persistDirHandle(handle).then(function () {
          if (loadedExisting) {
            fsState.lastSavedAt = formatTimeHMS(new Date())
            showToast(
              "フォルダ「" +
                fsState.folderName +
                "」から既存データを読み込み、自動保存を開始しました。",
            )
            renderAll()
          } else {
            queueWriteToPcFolder(exportStateJSON(appState))
            showToast(
              "フォルダ「" +
                fsState.folderName +
                "」を保存先に設定しました（" +
                DATA_FILE_NAME +
                " に自動保存）。",
            )
            renderStorageBar()
            if (uiState.activeTab === "data") {
              renderDataTab()
            }
          }
        })
      })
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast(
        "このブラウザはPCフォルダ自動保存に未対応です（Chrome / Edge のPC版でご利用いただけます）。",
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
        showToast("フォルダの選択に失敗しました。")
      })
  }

  function reconnectPcFolder() {
    if (!fsState.savedHandle) {
      connectPcFolder()
      return
    }
    var handle = fsState.savedHandle
    var checkPerm =
      typeof handle.requestPermission === "function"
        ? handle.requestPermission({ mode: "readwrite" })
        : Promise.resolve("granted")
    checkPerm
      .then(function (perm) {
        if (perm === "granted") {
          return activateDirHandle(handle, true)
        }
        showToast("フォルダへの書き込み許可が得られませんでした。")
      })
      .catch(function () {
        showToast("再接続に失敗しました。フォルダを選び直してください。")
      })
  }

  function disconnectPcFolder() {
    if (
      !window.confirm(
        "PCフォルダ自動保存の連携を解除しますか？（フォルダ内の既存ファイルは削除されず、今後はブラウザ内 localStorage のみに保存されます）",
      )
    ) {
      return
    }
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    persistDirHandle(null).then(function () {
      showToast("PCフォルダ自動保存を解除しました。")
      renderStorageBar()
      if (uiState.activeTab === "data") {
        renderDataTab()
      }
    })
  }

  function initPersistedFolderState() {
    loadPersistedDirHandle().then(function (handle) {
      if (!handle) {
        renderStorageBar()
        return
      }
      fsState.savedHandle = handle
      fsState.folderName = handle.name || "選択フォルダ"
      if (typeof handle.queryPermission === "function") {
        handle
          .queryPermission({ mode: "readwrite" })
          .then(function (perm) {
            if (perm === "granted") {
              return activateDirHandle(handle, true)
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

  /* Helpers */
  function showToast(message) {
    var toastEl = document.getElementById("toast")
    if (!toastEl) return
    toastEl.textContent = message
    toastEl.classList.remove("hidden")
    if (toastTimer) {
      window.clearTimeout(toastTimer)
    }
    toastTimer = window.setTimeout(function () {
      toastEl.classList.add("hidden")
    }, 3200)
  }

  function resetUiSelections() {
    uiState.search = ""
    uiState.filterBoardId = "all"
    uiState.filterColumn = "all"
    uiState.filterLabelId = "all"
    uiState.editingCardId = null
    uiState.editingBoardId = null
    uiState.editingLabelId = null
  }

  function getBoardById(boardId) {
    for (var i = 0; i < appState.boards.length; i++) {
      if (appState.boards[i].id === boardId) return appState.boards[i]
    }
    return null
  }

  function getLabelById(labelId) {
    for (var i = 0; i < appState.labels.length; i++) {
      if (appState.labels[i].id === labelId) return appState.labels[i]
    }
    return null
  }

  function getCardById(cardId) {
    for (var i = 0; i < appState.cards.length; i++) {
      if (appState.cards[i].id === cardId) return appState.cards[i]
    }
    return null
  }

  function getColumnMeta(colKey) {
    for (var i = 0; i < COLUMNS.length; i++) {
      if (COLUMNS[i].key === colKey) return COLUMNS[i]
    }
    return COLUMNS[0]
  }

  function isCardOverdue(card) {
    if (!card.dueDate || card.column === "完了") return false
    var todayStr = formatDateYMD(new Date())
    return card.dueDate < todayStr
  }

  function getNextColumn(colKey) {
    var idx = COLUMN_KEYS.indexOf(colKey)
    if (idx >= 0 && idx < COLUMN_KEYS.length - 1) {
      return COLUMN_KEYS[idx + 1]
    }
    return null
  }

  function getPrevColumn(colKey) {
    var idx = COLUMN_KEYS.indexOf(colKey)
    if (idx > 0) {
      return COLUMN_KEYS[idx - 1]
    }
    return null
  }

  function getFilteredCards() {
    var q = uiState.search.trim().toLowerCase()
    return appState.cards.filter(function (card) {
      if (uiState.filterBoardId !== "all" && card.boardId !== uiState.filterBoardId) {
        return false
      }
      if (uiState.filterColumn !== "all" && card.column !== uiState.filterColumn) {
        return false
      }
      if (uiState.filterLabelId !== "all" && card.labelId !== uiState.filterLabelId) {
        return false
      }
      if (q) {
        var board = getBoardById(card.boardId)
        var label = getLabelById(card.labelId)
        var checklistText = (card.checklist || [])
          .map(function (it) {
            return it.text
          })
          .join(" ")
        var haystack = [
          card.code,
          card.title,
          card.assignee,
          card.memo,
          card.column,
          board ? board.name : "",
          label ? label.name : "",
          checklistText,
        ]
          .join(" ")
          .toLowerCase()
        if (haystack.indexOf(q) === -1) return false
      }
      return true
    })
  }

  function switchTab(tabName) {
    uiState.activeTab = tabName
    var buttons = document.querySelectorAll("#tab-nav .tab-btn")
    buttons.forEach(function (btn) {
      var isActive = btn.getAttribute("data-tab") === tabName
      btn.classList.toggle("active", isActive)
    })
    var panels = document.querySelectorAll(".tab-panel")
    panels.forEach(function (panel) {
      var isMatch = panel.getAttribute("data-panel") === tabName
      panel.classList.toggle("hidden", !isMatch)
    })
    renderActiveTab()
  }

  /* Render: Storage bar */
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
        "」 / " +
        escapeHtml(DATA_FILE_NAME) +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="fs-disconnect">連携解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "⚠️ <strong>保存先フォルダ未接続：</strong>前回フォルダ「" +
        escapeHtml(fsState.folderName) +
        "」へ再接続すると自動保存を再開します（現在はブラウザ内 localStorage に保存中）。"
      actionsHtml =
        '<button type="button" class="btn btn-warning btn-sm" data-action="fs-reconnect">再接続する</button>' +
        '<button type="button" class="btn btn-sm" data-action="fs-connect">別フォルダを選択</button>'
    } else if (fsState.supported) {
      statusHtml =
        "🗂️ <strong>保存先：</strong>ブラウザ内（localStorage）に自動保存中。" +
        (fsState.error ? " " + escapeHtml(fsState.error) : "")
      actionsHtml =
        '<button type="button" class="btn btn-secondary btn-sm" data-action="fs-connect">PCフォルダ自動保存を設定</button>'
    } else {
      statusHtml =
        "🗂️ <strong>保存先：</strong>ブラウザ内（localStorage）に自動保存中（PCフォルダ自動保存はPC版 Chrome / Edge 対応）。"
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="goto-data">バックアップ管理</button>'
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
  }

  /* Render: Tab 1 (list) */
  function renderListTab() {
    var container = document.getElementById("tab-panel-list")
    if (!container) return

    var totalCount = appState.cards.length
    var doingCount = 0
    var overdueCount = 0
    var doneCount = 0
    var colCounts = { 未着手: 0, 進行中: 0, 確認待ち: 0, 完了: 0 }

    appState.cards.forEach(function (card) {
      if (colCounts[card.column] !== undefined) {
        colCounts[card.column]++
      }
      if (card.column === "進行中") doingCount++
      if (card.column === "完了") doneCount++
      if (isCardOverdue(card)) overdueCount++
    })

    // Ensure filters point to existing masters
    if (uiState.filterBoardId !== "all" && !getBoardById(uiState.filterBoardId)) {
      uiState.filterBoardId = "all"
    }
    if (uiState.filterLabelId !== "all" && !getLabelById(uiState.filterLabelId)) {
      uiState.filterLabelId = "all"
    }

    var filtered = getFilteredCards()

    var boardOptions = '<option value="all">すべてのボード</option>'
    appState.boards.forEach(function (b) {
      var selected = uiState.filterBoardId === b.id ? " selected" : ""
      boardOptions +=
        '<option value="' +
        escapeHtml(b.id) +
        '"' +
        selected +
        ">" +
        escapeHtml(b.name) +
        "</option>"
    })

    var columnOptions = '<option value="all">すべてのリスト列</option>'
    COLUMNS.forEach(function (c) {
      var selected = uiState.filterColumn === c.key ? " selected" : ""
      columnOptions +=
        '<option value="' +
        escapeHtml(c.key) +
        '"' +
        selected +
        ">" +
        escapeHtml(c.label) +
        "</option>"
    })

    var labelOptions = '<option value="all">すべてのラベル</option>'
    appState.labels.forEach(function (l) {
      var selected = uiState.filterLabelId === l.id ? " selected" : ""
      labelOptions +=
        '<option value="' +
        escapeHtml(l.id) +
        '"' +
        selected +
        ">" +
        escapeHtml(l.name) +
        "</option>"
    })

    var chipsHtml =
      '<button type="button" class="chip-btn' +
      (uiState.filterColumn === "all" ? " active" : "") +
      '" data-action="chip-column" data-column="all">すべて (' +
      totalCount +
      ")</button>"
    COLUMNS.forEach(function (c) {
      var activeCls = uiState.filterColumn === c.key ? " active" : ""
      chipsHtml +=
        '<button type="button" class="chip-btn' +
        activeCls +
        '" data-action="chip-column" data-column="' +
        escapeHtml(c.key) +
        '"><span class="chip-dot" style="background:' +
        escapeHtml(c.dotColor) +
        '"></span>' +
        escapeHtml(c.label) +
        " (" +
        colCounts[c.key] +
        ")</button>"
    })

    var listBodyHtml = ""
    if (totalCount === 0) {
      listBodyHtml =
        '<div class="empty-state">' +
        "<p><strong>登録されているカードはありません（0件）</strong></p>" +
        "<p>新しいカードを登録するか、「保存・CSV・バックアップ」タブからサンプルデータを再投入できます。</p>" +
        '<div class="btn-row" style="justify-content:center">' +
        '<button type="button" class="btn btn-primary" data-action="goto-new-card">＋ 新規カードを登録する</button>' +
        '<button type="button" class="btn" data-action="goto-data">サンプル再投入・復元へ</button>' +
        "</div>" +
        "</div>"
    } else if (filtered.length === 0) {
      listBodyHtml =
        '<div class="empty-state">' +
        "<p><strong>検索・絞り込み条件に一致するカードがありません。</strong></p>" +
        '<button type="button" class="btn" data-action="clear-filters">絞り込み条件をクリア</button>' +
        "</div>"
    } else {
      listBodyHtml =
        '<div class="record-list">' +
        filtered
          .map(function (card) {
            return renderCardItem(card)
          })
          .join("") +
        "</div>"
    }

    container.innerHTML =
      '<div class="kpi-grid">' +
      '<div class="kpi-card">' +
      '<div class="kpi-label">総カード数</div>' +
      '<div class="kpi-value">' +
      totalCount +
      "件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">進行中</div>' +
      '<div class="kpi-value is-primary">' +
      doingCount +
      "件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">期限超過</div>' +
      '<div class="kpi-value is-danger">' +
      overdueCount +
      "件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">完了済</div>' +
      '<div class="kpi-value is-success">' +
      doneCount +
      "件</div>" +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">カード検索・絞り込み</h2>' +
      '<p class="card-subtitle">表示件数：' +
      filtered.length +
      " / " +
      totalCount +
      "件</p></div>" +
      '<button type="button" class="btn btn-primary btn-sm" data-action="goto-new-card">＋ 新規カード作成</button>' +
      "</div>" +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-search">キーワード検索</label>' +
      '<input type="text" id="filter-search" placeholder="タイトル・担当者・メモ・チェックリストで検索" value="' +
      escapeHtml(uiState.search) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-board">ボード</label>' +
      '<select id="filter-board">' +
      boardOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-column">リスト列</label>' +
      '<select id="filter-column">' +
      columnOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-label">ラベル</label>' +
      '<select id="filter-label">' +
      labelOptions +
      "</select>" +
      "</div>" +
      '<button type="button" class="btn" data-action="clear-filters">条件クリア</button>' +
      "</div>" +
      '<div class="status-chips">' +
      chipsHtml +
      "</div>" +
      "</div>" +
      listBodyHtml
  }

  function renderCardItem(card) {
    var board = getBoardById(card.boardId)
    var label = getLabelById(card.labelId)
    var colMeta = getColumnMeta(card.column)
    var overdue = isCardOverdue(card)
    var borderColor = label ? label.color : colMeta.dotColor

    var checklist = Array.isArray(card.checklist) ? card.checklist : []
    var doneItems = checklist.filter(function (it) {
      return it.done
    }).length

    var checklistHtml = ""
    if (checklist.length > 0) {
      checklistHtml =
        '<div class="checklist-box">' +
        '<div class="checklist-header">' +
        "<span>チェックリスト</span>" +
        "<span>" +
        doneItems +
        " / " +
        checklist.length +
        " 完了</span>" +
        "</div>" +
        '<ul class="checklist-items">' +
        checklist
          .map(function (item, idx) {
            return (
              '<li class="checklist-item' +
              (item.done ? " is-done" : "") +
              '">' +
              "<label>" +
              '<input type="checkbox" data-action="toggle-check" data-card-id="' +
              escapeHtml(card.id) +
              '" data-check-index="' +
              idx +
              '"' +
              (item.done ? " checked" : "") +
              " />" +
              "<span>" +
              escapeHtml(item.text) +
              "</span>" +
              "</label>" +
              "</li>"
            )
          })
          .join("") +
        "</ul>" +
        "</div>"
    }

    var memoHtml = card.memo ? '<div class="record-memo">' + escapeHtml(card.memo) + "</div>" : ""

    var quickOptions = COLUMNS.map(function (c) {
      var selected = card.column === c.key ? " selected" : ""
      return (
        '<option value="' +
        escapeHtml(c.key) +
        '"' +
        selected +
        ">" +
        escapeHtml(c.label) +
        "</option>"
      )
    }).join("")

    var nextCol = getNextColumn(card.column)
    var prevCol = getPrevColumn(card.column)
    var stepButtonsHtml = ""
    if (prevCol) {
      stepButtonsHtml +=
        '<button type="button" class="btn btn-sm" data-action="move-column" data-card-id="' +
        escapeHtml(card.id) +
        '" data-target-column="' +
        escapeHtml(prevCol) +
        '">← ' +
        escapeHtml(prevCol) +
        "</button>"
    }
    if (nextCol) {
      stepButtonsHtml +=
        '<button type="button" class="btn btn-secondary btn-sm" data-action="move-column" data-card-id="' +
        escapeHtml(card.id) +
        '" data-target-column="' +
        escapeHtml(nextCol) +
        '">' +
        escapeHtml(nextCol) +
        "へ →</button>"
    }

    return (
      '<article class="record-card" style="border-left-color:' +
      escapeHtml(borderColor) +
      '">' +
      '<div class="record-top">' +
      '<div class="record-title-wrap">' +
      '<div class="record-id">' +
      escapeHtml(card.code) +
      "</div>" +
      '<h3 class="record-title">' +
      escapeHtml(card.title) +
      "</h3>" +
      "</div>" +
      '<div class="record-badges">' +
      '<span class="badge ' +
      escapeHtml(colMeta.badgeClass) +
      '">' +
      escapeHtml(colMeta.label) +
      "</span>" +
      (label
        ? '<span class="badge badge-label"><span class="chip-dot" style="background:' +
          escapeHtml(label.color) +
          '"></span>' +
          escapeHtml(label.name) +
          "</span>"
        : "") +
      (overdue ? '<span class="badge badge-overdue">期限超過</span>' : "") +
      "</div>" +
      "</div>" +
      '<div class="record-meta">' +
      '<div class="meta-item"><span class="meta-label">ボード</span><span class="meta-value">' +
      escapeHtml(board ? board.name : "未設定") +
      "</span></div>" +
      '<div class="meta-item"><span class="meta-label">担当者</span><span class="meta-value">' +
      escapeHtml(card.assignee || "未設定") +
      "</span></div>" +
      '<div class="meta-item"><span class="meta-label">期限日</span><span class="meta-value' +
      (overdue ? " is-overdue" : "") +
      '">' +
      escapeHtml(card.dueDate || "未設定") +
      "</span></div>" +
      '<div class="meta-item"><span class="meta-label">チェックリスト</span><span class="meta-value">' +
      (checklist.length > 0 ? doneItems + " / " + checklist.length + " 完了" : "なし") +
      "</span></div>" +
      "</div>" +
      checklistHtml +
      memoHtml +
      '<div class="record-footer">' +
      '<div class="quick-status-wrap">' +
      '<select class="quick-status-select" aria-label="リスト列を変更" data-action="select-column" data-card-id="' +
      escapeHtml(card.id) +
      '">' +
      quickOptions +
      "</select>" +
      stepButtonsHtml +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-sm" data-action="edit-card" data-card-id="' +
      escapeHtml(card.id) +
      '">編集</button>' +
      '<button type="button" class="btn btn-danger btn-sm" data-action="delete-card" data-card-id="' +
      escapeHtml(card.id) +
      '">削除</button>' +
      "</div>" +
      "</div>" +
      "</article>"
    )
  }

  /* Render: Tab 2 (form) */
  function renderFormTab() {
    var container = document.getElementById("tab-panel-form")
    if (!container) return

    var editingCard = uiState.editingCardId ? getCardById(uiState.editingCardId) : null
    if (uiState.editingCardId && !editingCard) {
      uiState.editingCardId = null
    }

    var titleVal = editingCard ? editingCard.title : ""
    var boardIdVal = editingCard
      ? editingCard.boardId
      : appState.boards[0]
        ? appState.boards[0].id
        : ""
    var columnVal = editingCard ? editingCard.column : "未着手"
    var labelIdVal = editingCard ? editingCard.labelId : ""
    var assigneeVal = editingCard ? editingCard.assignee : ""
    var dueDateVal = editingCard ? editingCard.dueDate : ""
    var checklistVal = editingCard
      ? (editingCard.checklist || [])
          .map(function (it) {
            return it.text
          })
          .join("\n")
      : ""
    var memoVal = editingCard ? editingCard.memo : ""

    var boardOptions = '<option value="">（ボード未設定）</option>'
    appState.boards.forEach(function (b) {
      var selected = boardIdVal === b.id ? " selected" : ""
      boardOptions +=
        '<option value="' +
        escapeHtml(b.id) +
        '"' +
        selected +
        ">" +
        escapeHtml(b.name) +
        "</option>"
    })

    var columnOptions = COLUMNS.map(function (c) {
      var selected = columnVal === c.key ? " selected" : ""
      return (
        '<option value="' +
        escapeHtml(c.key) +
        '"' +
        selected +
        ">" +
        escapeHtml(c.label) +
        "</option>"
      )
    }).join("")

    var labelOptions = '<option value="">（ラベルなし）</option>'
    appState.labels.forEach(function (l) {
      var selected = labelIdVal === l.id ? " selected" : ""
      labelOptions +=
        '<option value="' +
        escapeHtml(l.id) +
        '"' +
        selected +
        ">" +
        escapeHtml(l.name) +
        "</option>"
    })

    var editBannerHtml = editingCard
      ? '<div class="edit-banner">' +
        "<span>✏️ 編集中：<strong>" +
        escapeHtml(editingCard.code) +
        " " +
        escapeHtml(editingCard.title) +
        "</strong></span>" +
        '<button type="button" class="btn btn-sm" data-action="cancel-edit-card">編集をキャンセルして新規登録へ</button>' +
        "</div>"
      : ""

    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">' +
      (editingCard ? "カードを編集" : "新規カードを登録") +
      "</h2>" +
      '<p class="card-subtitle">ボード・リスト列・ラベル・担当者・期限・チェックリストを一括で管理できます。</p></div>' +
      "</div>" +
      editBannerHtml +
      '<form id="card-form">' +
      '<div class="form-grid">' +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="card-title">カードタイトル<span class="req">*</span></label>' +
      '<input type="text" id="card-title" required placeholder="例：トップページLPのファーストビュー修正" value="' +
      escapeHtml(titleVal) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="card-board">ボード名</label>' +
      '<select id="card-board">' +
      boardOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="card-column">リスト列<span class="req">*</span></label>' +
      '<select id="card-column" required>' +
      columnOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="card-label">ラベル</label>' +
      '<select id="card-label">' +
      labelOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="card-assignee">担当者</label>' +
      '<input type="text" id="card-assignee" placeholder="例：佐藤 健太" value="' +
      escapeHtml(assigneeVal) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="card-due-date">期限日</label>' +
      '<input type="date" id="card-due-date" value="' +
      escapeHtml(dueDateVal) +
      '" />' +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="card-checklist">チェックリスト項目（改行区切り）</label>' +
      '<textarea id="card-checklist" placeholder="1行につき1項目を入力してください&#10;例：&#10;要件整理&#10;デザイン確認&#10;本番公開チェック">' +
      escapeHtml(checklistVal) +
      "</textarea>" +
      '<span class="field-hint">※既存カードを編集する場合、文言が同じチェック項目の完了状態はそのまま引き継がれます。</span>' +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="card-memo">詳細メモ</label>' +
      '<textarea id="card-memo" placeholder="背景・確認事項・関連URLなどを記録できます">' +
      escapeHtml(memoVal) +
      "</textarea>" +
      "</div>" +
      "</div>" +
      '<div class="btn-row" style="margin-top:16px">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingCard ? "変更を保存する" : "カードを登録する") +
      "</button>" +
      '<button type="button" class="btn" data-action="reset-card-form">' +
      (editingCard ? "編集をキャンセル" : "入力をクリア") +
      "</button>" +
      "</div>" +
      "</form>" +
      "</div>"
  }

  /* Render: Tab 3 (master) */
  function renderMasterTab() {
    var container = document.getElementById("tab-panel-master")
    if (!container) return

    var editingBoard = uiState.editingBoardId ? getBoardById(uiState.editingBoardId) : null
    if (uiState.editingBoardId && !editingBoard) uiState.editingBoardId = null

    var editingLabel = uiState.editingLabelId ? getLabelById(uiState.editingLabelId) : null
    if (uiState.editingLabelId && !editingLabel) uiState.editingLabelId = null

    var boardListHtml =
      appState.boards.length === 0
        ? '<div class="empty-state" style="padding:20px 12px;margin-bottom:14px"><p style="margin:0">登録されているボードはありません。</p></div>'
        : '<div class="master-list">' +
          appState.boards
            .map(function (b) {
              var count = appState.cards.filter(function (c) {
                return c.boardId === b.id
              }).length
              return (
                '<div class="master-item">' +
                '<div class="master-info">' +
                '<div class="master-text-wrap">' +
                '<div class="master-name">' +
                escapeHtml(b.name) +
                " (" +
                count +
                "件)</div>" +
                (b.description
                  ? '<div class="master-desc">' + escapeHtml(b.description) + "</div>"
                  : "") +
                "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-sm" data-action="edit-board" data-board-id="' +
                escapeHtml(b.id) +
                '">編集</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-board" data-board-id="' +
                escapeHtml(b.id) +
                '">削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"

    var labelListHtml =
      appState.labels.length === 0
        ? '<div class="empty-state" style="padding:20px 12px;margin-bottom:14px"><p style="margin:0">登録されているラベルはありません。</p></div>'
        : '<div class="master-list">' +
          appState.labels
            .map(function (l) {
              var count = appState.cards.filter(function (c) {
                return c.labelId === l.id
              }).length
              return (
                '<div class="master-item">' +
                '<div class="master-info">' +
                '<span class="master-swatch" style="background:' +
                escapeHtml(l.color) +
                '"></span>' +
                '<div class="master-text-wrap">' +
                '<div class="master-name">' +
                escapeHtml(l.name) +
                " (" +
                count +
                "件)</div>" +
                '<div class="master-desc">' +
                escapeHtml(l.color) +
                "</div>" +
                "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-sm" data-action="edit-label" data-label-id="' +
                escapeHtml(l.id) +
                '">編集</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-label" data-label-id="' +
                escapeHtml(l.id) +
                '">削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"

    container.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">ボード・プロジェクトマスタ</h2>' +
      '<p class="card-subtitle">案件や部署ごとのボードを追加・編集・削除できます。</p></div>' +
      "</div>" +
      boardListHtml +
      '<form id="board-form" class="master-form">' +
      '<div class="field-group">' +
      '<label class="field-label" for="board-name">ボード名<span class="req">*</span></label>' +
      '<input type="text" id="board-name" required placeholder="例：新規事業立ち上げ" value="' +
      escapeHtml(editingBoard ? editingBoard.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="board-desc">説明</label>' +
      '<input type="text" id="board-desc" placeholder="例：プロジェクトの目的や対象範囲" value="' +
      escapeHtml(editingBoard ? editingBoard.description : "") +
      '" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editingBoard ? "ボードを更新する" : "ボードを追加する") +
      "</button>" +
      (editingBoard
        ? '<button type="button" class="btn btn-sm" data-action="cancel-edit-board">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">ラベルマスタ</h2>' +
      '<p class="card-subtitle">優先度や種別を示すカラーラベルを追加・編集・削除できます。</p></div>' +
      "</div>" +
      labelListHtml +
      '<form id="label-form" class="master-form">' +
      '<div class="master-form-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="label-name">ラベル名<span class="req">*</span></label>' +
      '<input type="text" id="label-name" required placeholder="例：確認依頼" value="' +
      escapeHtml(editingLabel ? editingLabel.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="label-color">色</label>' +
      '<input type="color" id="label-color" value="' +
      escapeHtml(editingLabel ? editingLabel.color : "#0f766e") +
      '" />' +
      "</div>" +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editingLabel ? "ラベルを更新する" : "ラベルを追加する") +
      "</button>" +
      (editingLabel
        ? '<button type="button" class="btn btn-sm" data-action="cancel-edit-label">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"
  }

  /* Render: Tab 4 (data) */
  function renderDataTab() {
    var container = document.getElementById("tab-panel-data")
    if (!container) return

    var fsDesc = ""
    var fsBtns = ""
    if (fsState.dirHandle) {
      fsDesc =
        "現在、PCフォルダ「" +
        escapeHtml(fsState.folderName) +
        "」内の " +
        escapeHtml(DATA_FILE_NAME) +
        " へ自動保存しています。" +
        (fsState.lastSavedAt ? "（最終保存：" + escapeHtml(fsState.lastSavedAt) + "）" : "")
      fsBtns =
        '<button type="button" class="btn btn-sm" data-action="fs-connect">別のフォルダへ変更</button>' +
        '<button type="button" class="btn btn-danger btn-sm" data-action="fs-disconnect">フォルダ連携を解除</button>'
    } else if (fsState.savedHandle) {
      fsDesc =
        "前回連携したフォルダ「" +
        escapeHtml(fsState.folderName) +
        "」が記憶されています。再接続すると自動保存を再開します。"
      fsBtns =
        '<button type="button" class="btn btn-warning btn-sm" data-action="fs-reconnect">再接続する</button>' +
        '<button type="button" class="btn btn-sm" data-action="fs-connect">別フォルダを選択</button>'
    } else if (fsState.supported) {
      fsDesc =
        "Chrome / Edge（PC版）では、任意のPCフォルダを選ぶと変更のたびに " +
        escapeHtml(DATA_FILE_NAME) +
        " へ自動保存されます。未設定時はブラウザ内 localStorage に自動保存されます。"
      fsBtns =
        '<button type="button" class="btn btn-primary btn-sm" data-action="fs-connect">保存先フォルダを選択</button>'
    } else {
      fsDesc =
        "このブラウザは File System Access API に未対応のため、ブラウザ内 localStorage に自動保存しています。定期的なJSONバックアップをおすすめします。"
      fsBtns = ""
    }

    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">保存設定・CSV出力・バックアップ管理</h2>' +
      '<p class="card-subtitle">現在の登録件数：カード ' +
      appState.cards.length +
      "件 ／ ボード " +
      appState.boards.length +
      "件 ／ ラベル " +
      appState.labels.length +
      "件</p></div>" +
      "</div>" +
      '<div class="data-grid">' +
      '<div class="data-box">' +
      "<h3>📁 PCフォルダ自動保存（File System Access API）</h3>" +
      "<p>" +
      fsDesc +
      "</p>" +
      (fsBtns ? '<div class="btn-row">' + fsBtns + "</div>" : "") +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📊 CSV出力（Excel対応・UTF-8 BOM付き）</h3>" +
      "<p>全カードの一覧（ボード名・リスト列・ラベル・担当者・期限・チェックリスト進捗・メモ）を文字化けしにくい UTF-8 BOM 付きCSVで書き出します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="export-csv">CSVをダウンロード</button>' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>💾 JSONバックアップ・復元</h3>" +
      "<p>カード・ボード・ラベルの全データをJSONファイルとして保存し、別ブラウザや復元時に読み込めます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="export-json">JSONバックアップを保存</button>' +
      '<label class="btn btn-sm" for="json-restore-input">JSONファイルから復元</label>' +
      '<input type="file" id="json-restore-input" accept="application/json,.json" class="hidden" />' +
      "</div>" +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>⚠️ サンプル再投入・全データ初期化</h3>" +
      "<p>検証用のサンプルデータ（カード6件・ボード3件・ラベル4件）へ戻すか、すべてのデータを0件に初期化します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning btn-sm" data-action="reseed-sample">サンプルデータを再投入</button>' +
      '<button type="button" class="btn btn-danger btn-sm" data-action="reset-all">全データを0件に初期化</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>"
  }

  function renderActiveTab() {
    if (uiState.activeTab === "list") {
      renderListTab()
    } else if (uiState.activeTab === "form") {
      renderFormTab()
    } else if (uiState.activeTab === "master") {
      renderMasterTab()
    } else if (uiState.activeTab === "data") {
      renderDataTab()
    }
  }

  function renderAll() {
    renderStorageBar()
    renderActiveTab()
  }

  /* Actions */
  function handleCardSubmit(form) {
    var titleInput = form.querySelector("#card-title")
    var boardSelect = form.querySelector("#card-board")
    var columnSelect = form.querySelector("#card-column")
    var labelSelect = form.querySelector("#card-label")
    var assigneeInput = form.querySelector("#card-assignee")
    var dueDateInput = form.querySelector("#card-due-date")
    var checklistArea = form.querySelector("#card-checklist")
    var memoArea = form.querySelector("#card-memo")

    var title = String(titleInput.value || "").trim()
    if (!title) {
      showToast("カードタイトルを入力してください。")
      titleInput.focus()
      return
    }

    var existingCard = uiState.editingCardId ? getCardById(uiState.editingCardId) : null
    var prevDoneMap = {}
    if (existingCard && Array.isArray(existingCard.checklist)) {
      existingCard.checklist.forEach(function (it) {
        if (it.done) prevDoneMap[it.text] = true
      })
    }

    var checklistLines = String(checklistArea.value || "")
      .split(/\r?\n/)
      .map(function (line) {
        return line.trim()
      })
      .filter(function (line) {
        return line.length > 0
      })

    var checklist = checklistLines.map(function (text) {
      return {
        text: text,
        done: Boolean(prevDoneMap[text]),
      }
    })

    var payload = {
      title: title,
      boardId: boardSelect.value || "",
      column: COLUMN_KEYS.indexOf(columnSelect.value) >= 0 ? columnSelect.value : "未着手",
      labelId: labelSelect.value || "",
      assignee: String(assigneeInput.value || "").trim(),
      dueDate: String(dueDateInput.value || "").trim(),
      checklist: checklist,
      memo: String(memoArea.value || "").trim(),
      updatedAt: formatDateTimeNow(),
    }

    if (existingCard) {
      existingCard.title = payload.title
      existingCard.boardId = payload.boardId
      existingCard.column = payload.column
      existingCard.labelId = payload.labelId
      existingCard.assignee = payload.assignee
      existingCard.dueDate = payload.dueDate
      existingCard.checklist = payload.checklist
      existingCard.memo = payload.memo
      existingCard.updatedAt = payload.updatedAt
      uiState.editingCardId = null
      saveState()
      showToast("カード「" + existingCard.title + "」を更新しました。")
      switchTab("list")
    } else {
      var newCard = {
        id: generateId("card"),
        code: generateCardCode(appState.cards),
        title: payload.title,
        boardId: payload.boardId,
        column: payload.column,
        labelId: payload.labelId,
        assignee: payload.assignee,
        dueDate: payload.dueDate,
        checklist: payload.checklist,
        memo: payload.memo,
        updatedAt: payload.updatedAt,
      }
      appState.cards.unshift(newCard)
      saveState()
      showToast("カード「" + newCard.title + "」を登録しました。")
      switchTab("list")
    }
  }

  function handleBoardSubmit(form) {
    var nameInput = form.querySelector("#board-name")
    var descInput = form.querySelector("#board-desc")
    var name = String(nameInput.value || "").trim()
    var desc = String(descInput.value || "").trim()
    if (!name) {
      showToast("ボード名を入力してください。")
      nameInput.focus()
      return
    }

    if (uiState.editingBoardId) {
      var target = getBoardById(uiState.editingBoardId)
      if (target) {
        target.name = name
        target.description = desc
        uiState.editingBoardId = null
        saveState()
        showToast("ボード「" + name + "」を更新しました。")
        renderMasterTab()
        return
      }
    }

    appState.boards.push({
      id: generateId("brd"),
      name: name,
      description: desc,
    })
    saveState()
    showToast("ボード「" + name + "」を追加しました。")
    renderMasterTab()
  }

  function handleLabelSubmit(form) {
    var nameInput = form.querySelector("#label-name")
    var colorInput = form.querySelector("#label-color")
    var name = String(nameInput.value || "").trim()
    var color = /^#[0-9a-fA-F]{6}$/.test(colorInput.value) ? colorInput.value : "#0f766e"
    if (!name) {
      showToast("ラベル名を入力してください。")
      nameInput.focus()
      return
    }

    if (uiState.editingLabelId) {
      var target = getLabelById(uiState.editingLabelId)
      if (target) {
        target.name = name
        target.color = color
        uiState.editingLabelId = null
        saveState()
        showToast("ラベル「" + name + "」を更新しました。")
        renderMasterTab()
        return
      }
    }

    appState.labels.push({
      id: generateId("lbl"),
      name: name,
      color: color,
    })
    saveState()
    showToast("ラベル「" + name + "」を追加しました。")
    renderMasterTab()
  }

  function csvEscape(value) {
    var s = String(value == null ? "" : value)
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"'
    }
    return s
  }

  function triggerDownload(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType })
    var url = window.URL.createObjectURL(blob)
    var a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.setTimeout(function () {
      window.URL.revokeObjectURL(url)
    }, 1000)
  }

  function exportCsv() {
    var header = [
      "カードID",
      "カードタイトル",
      "ボード名",
      "リスト列",
      "ラベル",
      "担当者",
      "期限日",
      "期限状態",
      "チェックリスト完了数",
      "チェックリスト総数",
      "チェックリスト項目",
      "詳細メモ",
      "更新日時",
    ]
    var rows = [header.map(csvEscape).join(",")]
    appState.cards.forEach(function (card) {
      var board = getBoardById(card.boardId)
      var label = getLabelById(card.labelId)
      var checklist = Array.isArray(card.checklist) ? card.checklist : []
      var doneCount = checklist.filter(function (it) {
        return it.done
      }).length
      var checklistSummary = checklist
        .map(function (it) {
          return (it.done ? "[完了] " : "[未] ") + it.text
        })
        .join(" / ")
      var dueStatus =
        card.column === "完了"
          ? "完了済"
          : isCardOverdue(card)
            ? "期限超過"
            : card.dueDate
              ? "期限内"
              : "未設定"
      var cols = [
        card.code,
        card.title,
        board ? board.name : "",
        card.column,
        label ? label.name : "",
        card.assignee,
        card.dueDate,
        dueStatus,
        doneCount,
        checklist.length,
        checklistSummary,
        card.memo,
        card.updatedAt,
      ]
      rows.push(cols.map(csvEscape).join(","))
    })
    var bom = "\uFEFF"
    var filename = "trello-daitai-cards-" + formatDateYMD(new Date()) + ".csv"
    triggerDownload(filename, bom + rows.join("\r\n"), "text/csv;charset=utf-8;")
    showToast("CSVファイル（" + appState.cards.length + "件）をダウンロードしました。")
  }

  function exportJson() {
    var filename = "trello-daitai-backup-" + formatDateYMD(new Date()) + ".json"
    triggerDownload(filename, exportStateJSON(appState), "application/json;charset=utf-8;")
    showToast("JSONバックアップをダウンロードしました。")
  }

  function handleJsonRestore(file) {
    if (!file) return
    var reader = new FileReader()
    reader.onload = function () {
      var imported = importStateJSON(String(reader.result || ""))
      if (!imported.ok) {
        showToast("復元失敗：" + imported.error)
        return
      }
      var msg =
        "選択したJSONファイル（カード " +
        imported.state.cards.length +
        "件・ボード " +
        imported.state.boards.length +
        "件・ラベル " +
        imported.state.labels.length +
        "件）で現在のデータを上書き復元しますか？"
      if (!window.confirm(msg)) {
        return
      }
      appState = imported.state
      resetUiSelections()
      saveState()
      showToast("JSONバックアップからデータを復元しました。")
      renderAll()
    }
    reader.onerror = function () {
      showToast("ファイルの読み込みに失敗しました。")
    }
    reader.readAsText(file, "utf-8")
  }

  /* Event Delegation */
  document.addEventListener("click", function (e) {
    var tabBtn = e.target.closest("#tab-nav .tab-btn")
    if (tabBtn) {
      var targetTab = tabBtn.getAttribute("data-tab")
      if (targetTab) switchTab(targetTab)
      return
    }

    var actionEl = e.target.closest("[data-action]")
    if (!actionEl) return
    var action = actionEl.getAttribute("data-action")

    if (action === "fs-connect") {
      connectPcFolder()
    } else if (action === "fs-reconnect") {
      reconnectPcFolder()
    } else if (action === "fs-disconnect") {
      disconnectPcFolder()
    } else if (action === "goto-data") {
      switchTab("data")
    } else if (action === "goto-new-card") {
      uiState.editingCardId = null
      switchTab("form")
    } else if (action === "clear-filters") {
      uiState.search = ""
      uiState.filterBoardId = "all"
      uiState.filterColumn = "all"
      uiState.filterLabelId = "all"
      renderListTab()
    } else if (action === "chip-column") {
      uiState.filterColumn = actionEl.getAttribute("data-column") || "all"
      renderListTab()
    } else if (action === "move-column") {
      var cardId = actionEl.getAttribute("data-card-id")
      var targetCol = actionEl.getAttribute("data-target-column")
      var card = getCardById(cardId)
      if (card && COLUMN_KEYS.indexOf(targetCol) >= 0) {
        card.column = targetCol
        card.updatedAt = formatDateTimeNow()
        saveState()
        showToast("「" + card.title + "」を「" + targetCol + "」へ移動しました。")
        renderListTab()
      }
    } else if (action === "edit-card") {
      var editId = actionEl.getAttribute("data-card-id")
      if (getCardById(editId)) {
        uiState.editingCardId = editId
        switchTab("form")
      }
    } else if (action === "cancel-edit-card") {
      if (window.confirm("編集中の内容を破棄して新規登録画面へ戻りますか？")) {
        uiState.editingCardId = null
        renderFormTab()
      }
    } else if (action === "reset-card-form") {
      if (uiState.editingCardId) {
        if (window.confirm("編集をキャンセルしてカード一覧へ戻りますか？")) {
          uiState.editingCardId = null
          switchTab("list")
        }
      } else {
        var form = document.getElementById("card-form")
        if (form) form.reset()
        showToast("入力内容をクリアしました。")
      }
    } else if (action === "delete-card") {
      var delId = actionEl.getAttribute("data-card-id")
      var delCard = getCardById(delId)
      if (!delCard) return
      if (!window.confirm("カード「" + delCard.title + "」を削除しますか？")) {
        return
      }
      appState.cards = appState.cards.filter(function (c) {
        return c.id !== delId
      })
      if (uiState.editingCardId === delId) {
        uiState.editingCardId = null
      }
      saveState()
      showToast("カードを削除しました。")
      renderListTab()
    } else if (action === "edit-board") {
      var bId = actionEl.getAttribute("data-board-id")
      if (getBoardById(bId)) {
        uiState.editingBoardId = bId
        renderMasterTab()
      }
    } else if (action === "cancel-edit-board") {
      uiState.editingBoardId = null
      renderMasterTab()
    } else if (action === "delete-board") {
      var delBoardId = actionEl.getAttribute("data-board-id")
      var delBoard = getBoardById(delBoardId)
      if (!delBoard) return
      var usedBoardCount = appState.cards.filter(function (c) {
        return c.boardId === delBoardId
      }).length
      var boardMsg =
        "ボード「" +
        delBoard.name +
        "」を削除しますか？" +
        (usedBoardCount > 0
          ? "\n（※このボードが設定されている " +
            usedBoardCount +
            " 件のカードは「ボード未設定」に変更されます）"
          : "")
      if (!window.confirm(boardMsg)) return
      appState.boards = appState.boards.filter(function (b) {
        return b.id !== delBoardId
      })
      appState.cards.forEach(function (c) {
        if (c.boardId === delBoardId) c.boardId = ""
      })
      if (uiState.editingBoardId === delBoardId) uiState.editingBoardId = null
      if (uiState.filterBoardId === delBoardId) uiState.filterBoardId = "all"
      saveState()
      showToast("ボード「" + delBoard.name + "」を削除しました。")
      renderMasterTab()
    } else if (action === "edit-label") {
      var lId = actionEl.getAttribute("data-label-id")
      if (getLabelById(lId)) {
        uiState.editingLabelId = lId
        renderMasterTab()
      }
    } else if (action === "cancel-edit-label") {
      uiState.editingLabelId = null
      renderMasterTab()
    } else if (action === "delete-label") {
      var delLabelId = actionEl.getAttribute("data-label-id")
      var delLabel = getLabelById(delLabelId)
      if (!delLabel) return
      var usedLabelCount = appState.cards.filter(function (c) {
        return c.labelId === delLabelId
      }).length
      var labelMsg =
        "ラベル「" +
        delLabel.name +
        "」を削除しますか？" +
        (usedLabelCount > 0
          ? "\n（※このラベルが設定されている " +
            usedLabelCount +
            " 件のカードは「ラベルなし」に変更されます）"
          : "")
      if (!window.confirm(labelMsg)) return
      appState.labels = appState.labels.filter(function (l) {
        return l.id !== delLabelId
      })
      appState.cards.forEach(function (c) {
        if (c.labelId === delLabelId) c.labelId = ""
      })
      if (uiState.editingLabelId === delLabelId) uiState.editingLabelId = null
      if (uiState.filterLabelId === delLabelId) uiState.filterLabelId = "all"
      saveState()
      showToast("ラベル「" + delLabel.name + "」を削除しました。")
      renderMasterTab()
    } else if (action === "export-csv") {
      exportCsv()
    } else if (action === "export-json") {
      exportJson()
    } else if (action === "reseed-sample") {
      if (
        !window.confirm(
          "現在のデータを上書きして、サンプルデータ（カード6件・ボード3件・ラベル4件）を再投入しますか？",
        )
      ) {
        return
      }
      appState = createSampleData()
      resetUiSelections()
      saveState()
      showToast("サンプルデータを再投入しました。")
      renderAll()
    } else if (action === "reset-all") {
      if (
        !window.confirm(
          "すべてのカード・ボード・ラベルを削除し、0件の状態に初期化しますか？（この操作は元に戻せません）",
        )
      ) {
        return
      }
      appState = createEmptyData()
      resetUiSelections()
      saveState()
      showToast("全データを0件に初期化しました。")
      renderAll()
    }
  })

  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "filter-search") {
      uiState.search = e.target.value
      var caretPos = e.target.selectionStart
      renderListTab()
      var newInput = document.getElementById("filter-search")
      if (newInput) {
        newInput.focus()
        if (typeof caretPos === "number") {
          newInput.setSelectionRange(caretPos, caretPos)
        }
      }
    }
  })

  document.addEventListener("change", function (e) {
    var target = e.target
    if (!target) return

    if (target.id === "filter-board") {
      uiState.filterBoardId = target.value
      renderListTab()
      return
    }
    if (target.id === "filter-column") {
      uiState.filterColumn = target.value
      renderListTab()
      return
    }
    if (target.id === "filter-label") {
      uiState.filterLabelId = target.value
      renderListTab()
      return
    }
    if (target.id === "json-restore-input") {
      var file = target.files && target.files[0]
      handleJsonRestore(file)
      target.value = ""
      return
    }

    var action = target.getAttribute("data-action")
    if (action === "select-column") {
      var cardId = target.getAttribute("data-card-id")
      var card = getCardById(cardId)
      if (card && COLUMN_KEYS.indexOf(target.value) >= 0) {
        card.column = target.value
        card.updatedAt = formatDateTimeNow()
        saveState()
        showToast("「" + card.title + "」を「" + target.value + "」へ移動しました。")
        renderListTab()
      }
    } else if (action === "toggle-check") {
      var cId = target.getAttribute("data-card-id")
      var idx = parseInt(target.getAttribute("data-check-index"), 10)
      var targetCard = getCardById(cId)
      if (targetCard && targetCard.checklist && targetCard.checklist[idx]) {
        targetCard.checklist[idx].done = Boolean(target.checked)
        targetCard.updatedAt = formatDateTimeNow()
        saveState()
        renderListTab()
      }
    }
  })

  document.addEventListener("submit", function (e) {
    var form = e.target
    if (!form) return
    if (form.id === "card-form") {
      e.preventDefault()
      handleCardSubmit(form)
    } else if (form.id === "board-form") {
      e.preventDefault()
      handleBoardSubmit(form)
    } else if (form.id === "label-form") {
      e.preventDefault()
      handleLabelSubmit(form)
    }
  })

  /* Boot */
  renderAll()
  initPersistedFolderState()
})()
