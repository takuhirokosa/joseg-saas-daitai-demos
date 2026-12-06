;(function () {
  "use strict"

  var STORAGE_KEY = "jobcan_workflow_daitai_v1"
  var DATA_FILE_NAME = "jobcan-workflow-daitai-data.json"
  var FS_DB_NAME = "jobcan_workflow_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var currentTab = "list"
  var editingRequestId = null
  var editingFormTypeId = null
  var editingStatusId = null

  var filters = {
    query: "",
    statusId: "all",
    formTypeId: "all",
    applicant: "all",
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

  function formatDateShort(iso) {
    if (!iso) return "—"
    return String(iso).slice(0, 10)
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

  function kindLabel(kind) {
    if (kind === "pending") return "承認待ち枠"
    if (kind === "approved") return "承認済枠"
    if (kind === "returned") return "差戻し枠"
    return "その他"
  }

  function createSampleData() {
    var now = nowIso()
    return {
      version: 1,
      statuses: [
        { id: "st-pending", name: "承認待ち", color: "#b45309", kind: "pending" },
        { id: "st-approved", name: "承認済", color: "#15803d", kind: "approved" },
        { id: "st-returned", name: "差戻し", color: "#b91c1c", kind: "returned" },
        { id: "st-draft", name: "下書き・確認中", color: "#64748b", kind: "other" },
      ],
      formTypes: [
        {
          id: "ft-purchase",
          name: "購買稟議",
          color: "#1d4ed8",
          defaultRoute: "直属上長 → 代表取締役",
          description: "PC・備品購入、外注発注、ツール契約などの事前稟議",
        },
        {
          id: "ft-seal",
          name: "押印申請",
          color: "#0369a1",
          defaultRoute: "総務確認 → 代表取締役",
          description: "契約書・注文書・見積書への社印・代表者印の押印",
        },
        {
          id: "ft-leave",
          name: "休暇申請",
          color: "#7c3aed",
          defaultRoute: "直属上長 → 総務確認",
          description: "年次有給休暇・慶弔休暇・振替休日の取得申請",
        },
        {
          id: "ft-contract",
          name: "契約承認",
          color: "#b45309",
          defaultRoute: "担当責任者 → 代表取締役",
          description: "新規取引契約・NDA・年間保守契約の締結・更新承認",
        },
        {
          id: "ft-expense",
          name: "経費事前申請",
          color: "#0f766e",
          defaultRoute: "直属上長 → 経理担当",
          description: "出張旅費・接待交際費・研修費などの事前申請",
        },
      ],
      requests: [
        {
          id: "WF-001",
          formTypeId: "ft-purchase",
          title: "営業用ノートPC 2台購入の件（新メンバー配属対応）",
          applicant: "佐藤 健太",
          amount: 298000,
          desiredDate: todayIso(2),
          approvalRoute: "営業部長（高橋） → 代表取締役（田中）",
          statusId: "st-pending",
          details:
            "来月入社の営業担当2名分のノートPCを購入します。\n・機種：ビジネスノートPC（14インチ／メモリ16GB／SSD 512GB）\n・単価：149,000円（税込）× 2台\n・納品予定：発注から5営業日以内",
          approverComment: "",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "WF-002",
          formTypeId: "ft-seal",
          title: "株式会社みどり食品様 業務委託基本契約書への代表者印押印申請",
          applicant: "鈴木 美咲",
          amount: 0,
          desiredDate: todayIso(1),
          approvalRoute: "総務確認（中村） → 代表取締役（田中）",
          statusId: "st-pending",
          details:
            "Webサイト保守運用の新規取引開始にあたり、先方フォーマットの業務委託基本契約書（2通）へ代表者印の押印をお願いします。\n・契約期間：1年間（自動更新あり）\n・法務チェックポイント（損害賠償上限・秘密保持）確認済み",
          approverComment: "",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "WF-003",
          formTypeId: "ft-contract",
          title: "クラウド会計・請求書ソフト 年間プラン契約更新の件",
          applicant: "中村 優子",
          amount: 158400,
          desiredDate: todayIso(-3),
          approvalRoute: "経理担当（中村） → 代表取締役（田中）",
          statusId: "st-approved",
          details:
            "今月末で満了となるクラウド会計・請求書発行ツールの年間契約を更新します。\n・年払い割引適用（月払い比 15%OFF）\n・利用アカウント数：5名分（増減なし）",
          approverComment: "前年実績どおり問題ありません。更新手続きを進めてください。（田中）",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "WF-004",
          formTypeId: "ft-leave",
          title: "年次有給休暇取得申請（3日間・家族帰省のため）",
          applicant: "高橋 大輔",
          amount: 0,
          desiredDate: todayIso(5),
          approvalRoute: "直属上長（佐藤） → 総務確認（中村）",
          statusId: "st-approved",
          details:
            "取得希望日：来月第2週の月曜〜水曜（計3日間）\n・不在中の顧客対応および進行中案件は佐藤へ引き継ぎ済み\n・緊急連絡は携帯電話にて対応可能",
          approverComment: "引き継ぎ内容を確認しました。承認します。（佐藤）",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "WF-005",
          formTypeId: "ft-purchase",
          title: "展示会出展用ノベルティ・会社案内パンフレット制作費の稟議",
          applicant: "山田 翔太",
          amount: 185000,
          desiredDate: todayIso(-1),
          approvalRoute: "営業部長（高橋） → 代表取締役（田中）",
          statusId: "st-returned",
          details:
            "来月の中小企業向け展示会で配布するパンフレット（1,000部）とクリアファイル（500枚）の制作を発注します。\n・発注先候補：株式会社さくら印刷\n・納期：校了から7営業日",
          approverComment:
            "10万円以上の購買稟議のため、2社以上の相見積もり比較を詳細内容へ追記して再申請してください。（高橋）",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "WF-006",
          formTypeId: "ft-expense",
          title: "大阪エリア既存顧客3社訪問の出張旅費（新幹線・宿泊1泊）",
          applicant: "佐藤 健太",
          amount: 42600,
          desiredDate: todayIso(4),
          approvalRoute: "営業部長（高橋） → 経理担当（中村）",
          statusId: "st-pending",
          details:
            "関西エリアの主要取引先3社への定期訪問および次期リニューアル提案のための出張旅費を事前申請します。\n・新幹線往復：29,400円\n・ビジネスホテル1泊：11,000円\n・現地交通費見込：2,200円",
          approverComment: "",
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
        { id: "st-pending", name: "承認待ち", color: "#b45309", kind: "pending" },
        { id: "st-approved", name: "承認済", color: "#15803d", kind: "approved" },
        { id: "st-returned", name: "差戻し", color: "#b91c1c", kind: "returned" },
      ],
      formTypes: [
        {
          id: "ft-purchase",
          name: "購買稟議",
          color: "#1d4ed8",
          defaultRoute: "直属上長 → 代表取締役",
          description: "備品・サービス購入の事前承認",
        },
        {
          id: "ft-seal",
          name: "押印申請",
          color: "#0369a1",
          defaultRoute: "総務確認 → 代表取締役",
          description: "契約書などへの押印申請",
        },
        {
          id: "ft-leave",
          name: "休暇申請",
          color: "#7c3aed",
          defaultRoute: "直属上長 → 総務確認",
          description: "有給休暇などの取得申請",
        },
      ],
      requests: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSampleData()
    var statuses = Array.isArray(raw.statuses) ? raw.statuses : []
    var formTypes = Array.isArray(raw.formTypes) ? raw.formTypes : []
    var requests = Array.isArray(raw.requests) ? raw.requests : []
    var validKinds = { pending: true, approved: true, returned: true, other: true }

    return {
      version: 1,
      statuses: statuses.map(function (s, idx) {
        var kind = validKinds[s.kind] ? s.kind : "other"
        return {
          id: String(s.id || "st-" + idx),
          name: String(s.name || "ステータス"),
          color: String(s.color || "#1d4ed8"),
          kind: kind,
        }
      }),
      formTypes: formTypes.map(function (f, idx) {
        return {
          id: String(f.id || "ft-" + idx),
          name: String(f.name || "申請書種別"),
          color: String(f.color || "#0369a1"),
          defaultRoute: String(f.defaultRoute || ""),
          description: String(f.description || ""),
        }
      }),
      requests: requests.map(function (r, idx) {
        return {
          id: String(r.id || "WF-" + String(idx + 1).padStart(3, "0")),
          formTypeId: String(r.formTypeId || ""),
          title: String(r.title || ""),
          applicant: String(r.applicant || ""),
          amount: Math.max(0, Number(r.amount) || 0),
          desiredDate: String(r.desiredDate || ""),
          approvalRoute: String(r.approvalRoute || ""),
          statusId: String(r.statusId || ""),
          details: String(r.details || ""),
          approverComment: String(r.approverComment || ""),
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

  function findStatusByKind(kind) {
    for (var i = 0; i < state.statuses.length; i++) {
      if (state.statuses[i].kind === kind) return state.statuses[i]
    }
    return null
  }

  function findFormType(id) {
    for (var i = 0; i < state.formTypes.length; i++) {
      if (state.formTypes[i].id === id) return state.formTypes[i]
    }
    return null
  }

  function findRequest(id) {
    for (var i = 0; i < state.requests.length; i++) {
      if (state.requests[i].id === id) return state.requests[i]
    }
    return null
  }

  function getUniqueApplicants() {
    var map = {}
    var list = []
    state.requests.forEach(function (r) {
      var name = (r.applicant || "").trim()
      if (name && !map[name]) {
        map[name] = true
        list.push(name)
      }
    })
    return list
  }

  function isOverdue(req) {
    if (!req.desiredDate) return false
    var st = findStatus(req.statusId)
    if (st && st.kind === "approved") return false
    return req.desiredDate < todayIso(0)
  }

  function nextRequestId() {
    var maxNum = 0
    state.requests.forEach(function (r) {
      var m = /^WF-(\d+)$/.exec(r.id)
      if (m) {
        var n = parseInt(m[1], 10)
        if (n > maxNum) maxNum = n
      }
    })
    return "WF-" + String(maxNum + 1).padStart(3, "0")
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

  /* Tab 1: Request List & Search & Status Filter & One-Click Approve/Return */
  function getFilteredRequests() {
    var q = (filters.query || "").trim().toLowerCase()
    var list = state.requests.filter(function (r) {
      if (filters.statusId !== "all" && r.statusId !== filters.statusId) return false
      if (filters.formTypeId !== "all" && r.formTypeId !== filters.formTypeId) return false
      if (filters.applicant !== "all" && (r.applicant || "") !== filters.applicant) return false
      if (q) {
        var ft = findFormType(r.formTypeId)
        var hay = [
          r.id,
          r.title,
          r.applicant,
          r.approvalRoute,
          r.details,
          r.approverComment,
          ft ? ft.name : "",
        ]
          .join(" ")
          .toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })

    list.sort(function (a, b) {
      if (filters.sortBy === "desired_asc") {
        return (a.desiredDate || "9999-99-99").localeCompare(b.desiredDate || "9999-99-99")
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
    var totalCount = state.requests.length
    var pendingCount = 0
    var approvedCount = 0
    var returnedCount = 0

    state.requests.forEach(function (r) {
      var st = findStatus(r.statusId)
      if (!st) return
      if (st.kind === "pending") pendingCount++
      else if (st.kind === "approved") approvedCount++
      else if (st.kind === "returned") returnedCount++
    })

    var approvedTargetStatus = findStatusByKind("approved")
    var returnedTargetStatus = findStatusByKind("returned")

    var filtered = getFilteredRequests()
    var applicants = getUniqueApplicants()

    var statusCounts = {}
    state.requests.forEach(function (r) {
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

    var statusOptionsHtml = '<option value="all">すべての承認ステータス</option>'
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

    var formTypeOptionsHtml = '<option value="all">すべての申請書種別</option>'
    state.formTypes.forEach(function (ft) {
      formTypeOptionsHtml +=
        '<option value="' +
        escapeHtml(ft.id) +
        '"' +
        (filters.formTypeId === ft.id ? " selected" : "") +
        ">" +
        escapeHtml(ft.name) +
        "</option>"
    })

    var applicantOptionsHtml = '<option value="all">すべての申請者</option>'
    applicants.forEach(function (name) {
      applicantOptionsHtml +=
        '<option value="' +
        escapeHtml(name) +
        '"' +
        (filters.applicant === name ? " selected" : "") +
        ">" +
        escapeHtml(name) +
        "</option>"
    })

    var requestsHtml = ""
    if (filtered.length === 0) {
      requestsHtml =
        '<div class="empty-state">' +
        "<p>" +
        (totalCount === 0
          ? "稟議・申請がまだありません。「📝 新規稟議申請・編集」から最初の申請を作成してください。"
          : "条件に一致する稟議・申請がありません。") +
        "</p>" +
        '<div class="btn-row" style="justify-content:center;">' +
        '<button type="button" class="btn btn-primary" id="btn-empty-add">➕ 新規稟議を申請</button>' +
        (totalCount > 0
          ? '<button type="button" class="btn" id="btn-empty-reset-filter">絞り込みを解除</button>'
          : "") +
        "</div>" +
        "</div>"
    } else {
      requestsHtml = '<div class="request-list">'
      filtered.forEach(function (r) {
        var st = findStatus(r.statusId)
        var ft = findFormType(r.formTypeId)
        var stColor = st ? st.color : "#64748b"
        var stName = st ? st.name : "未設定"
        var stKind = st ? st.kind : "other"
        var ftColor = ft ? ft.color : "#64748b"
        var ftName = ft ? ft.name : "未分類"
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

        var approveBtnHtml = approvedTargetStatus
          ? '<button type="button" class="btn btn-approve btn-sm" data-oneclick-approve="' +
            escapeHtml(r.id) +
            '"' +
            (stKind === "approved" ? " disabled" : "") +
            ">" +
            (stKind === "approved" ? "✅ 承認済" : "✅ 承認する") +
            "</button>"
          : ""

        var returnBtnHtml = returnedTargetStatus
          ? '<button type="button" class="btn btn-return btn-sm" data-oneclick-return="' +
            escapeHtml(r.id) +
            '"' +
            (stKind === "returned" ? " disabled" : "") +
            ">" +
            (stKind === "returned" ? "↩️ 差戻し済" : "↩️ 差戻す") +
            "</button>"
          : ""

        requestsHtml +=
          '<article class="request-card" style="border-left-color:' +
          escapeHtml(stColor) +
          '">' +
          '<div class="request-top">' +
          '<div class="request-title-wrap">' +
          '<div class="request-id">' +
          escapeHtml(r.id) +
          " ・ 最終更新 " +
          escapeHtml(formatDateShort(r.updatedAt)) +
          "</div>" +
          '<h3 class="request-title">' +
          escapeHtml(r.title) +
          "</h3>" +
          "</div>" +
          '<div class="request-badges">' +
          '<span class="badge" style="background:' +
          escapeHtml(stColor) +
          "20;color:" +
          escapeHtml(stColor) +
          ";border-color:" +
          escapeHtml(stColor) +
          '55;">' +
          escapeHtml(stName) +
          "</span>" +
          '<span class="badge" style="background:' +
          escapeHtml(ftColor) +
          "18;color:" +
          escapeHtml(ftColor) +
          ';">' +
          escapeHtml(ftName) +
          "</span>" +
          "</div>" +
          "</div>" +
          '<div class="request-meta">' +
          '<div class="meta-item"><span class="meta-label">申請者</span><span class="meta-value">' +
          escapeHtml(r.applicant || "未記入") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">金額</span><span class="meta-value">' +
          (Number(r.amount) > 0 ? escapeHtml(formatYen(r.amount)) : "金額なし（0円）") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">希望決裁日</span><span class="meta-value ' +
          (overdue ? "is-overdue" : "") +
          '">' +
          escapeHtml(r.desiredDate || "未設定") +
          (overdue ? "（期限超過）" : "") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">申請書種別</span><span class="meta-value">' +
          escapeHtml(ftName) +
          "</span></div>" +
          "</div>" +
          (r.approvalRoute
            ? '<div class="request-route"><strong>承認ルート：</strong>' +
              escapeHtml(r.approvalRoute) +
              "</div>"
            : "") +
          (r.details ? '<div class="request-detail">' + escapeHtml(r.details) + "</div>" : "") +
          (r.approverComment
            ? '<div class="request-comment ' +
              (stKind === "approved" ? "is-approved" : "") +
              '"><strong>決裁者コメント：</strong>' +
              escapeHtml(r.approverComment) +
              "</div>"
            : "") +
          '<div class="request-footer">' +
          '<div class="quick-action-wrap">' +
          approveBtnHtml +
          returnBtnHtml +
          '<select aria-label="承認ステータスを変更" class="quick-status-select" data-quick-status="' +
          escapeHtml(r.id) +
          '">' +
          quickStatusOpts +
          "</select>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-edit-request="' +
          escapeHtml(r.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-delete-request="' +
          escapeHtml(r.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>" +
          "</article>"
      })
      requestsHtml += "</div>"
    }

    container.innerHTML =
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">総申請数</div><div class="kpi-value">' +
      totalCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">承認待ち</div><div class="kpi-value is-warning">' +
      pendingCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">承認済</div><div class="kpi-value is-success">' +
      approvedCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">差戻し</div><div class="kpi-value is-danger">' +
      returnedCount +
      "件</div></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-query">キーワード検索（件名・申請者・承認ルート・詳細）</label>' +
      '<input type="text" id="filter-query" value="' +
      escapeHtml(filters.query) +
      '" placeholder="例：ノートPC、押印、佐藤..." />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-status">承認ステータス</label>' +
      '<select id="filter-status">' +
      statusOptionsHtml +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-form-type">申請書種別</label>' +
      '<select id="filter-form-type">' +
      formTypeOptionsHtml +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-applicant">申請者</label>' +
      '<select id="filter-applicant">' +
      applicantOptionsHtml +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-sort">並び替え</label>' +
      '<select id="filter-sort">' +
      '<option value="updated_desc"' +
      (filters.sortBy === "updated_desc" ? " selected" : "") +
      ">更新が新しい順</option>" +
      '<option value="desired_asc"' +
      (filters.sortBy === "desired_asc" ? " selected" : "") +
      ">希望決裁日が近い順</option>" +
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
      filters.formTypeId !== "all" ||
      filters.applicant !== "all"
        ? '<button type="button" class="btn btn-sm" id="btn-clear-filters">条件をリセット</button>'
        : "") +
      "</div>" +
      requestsHtml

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

    var ftSel = document.getElementById("filter-form-type")
    if (ftSel) {
      ftSel.addEventListener("change", function (e) {
        filters.formTypeId = e.target.value
        renderCurrentTab()
      })
    }

    var appSel = document.getElementById("filter-applicant")
    if (appSel) {
      appSel.addEventListener("change", function (e) {
        filters.applicant = e.target.value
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
    if (clearBtn) clearBtn.addEventListener("click", resetFilters)

    var emptyAdd = document.getElementById("btn-empty-add")
    if (emptyAdd) {
      emptyAdd.addEventListener("click", function () {
        editingRequestId = null
        switchTab("form")
      })
    }

    var emptyReset = document.getElementById("btn-empty-reset-filter")
    if (emptyReset) emptyReset.addEventListener("click", resetFilters)

    container.querySelectorAll("[data-oneclick-approve]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var reqId = btn.getAttribute("data-oneclick-approve")
        var req = findRequest(reqId)
        var target = findStatusByKind("approved")
        if (!req || !target) return
        req.statusId = target.id
        req.updatedAt = nowIso()
        saveState()
        showToast("「" + req.title + "」をワンクリックで「" + target.name + "」にしました。")
        renderCurrentTab()
      })
    })

    container.querySelectorAll("[data-oneclick-return]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var reqId = btn.getAttribute("data-oneclick-return")
        var req = findRequest(reqId)
        var target = findStatusByKind("returned")
        if (!req || !target) return
        req.statusId = target.id
        req.updatedAt = nowIso()
        saveState()
        showToast("「" + req.title + "」を「" + target.name + "」にしました。")
        renderCurrentTab()
      })
    })

    container.querySelectorAll("[data-quick-status]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var reqId = sel.getAttribute("data-quick-status")
        var req = findRequest(reqId)
        if (!req) return
        req.statusId = sel.value
        req.updatedAt = nowIso()
        saveState()
        var st = findStatus(req.statusId)
        showToast(
          "「" + req.title + "」の承認ステータスを「" + (st ? st.name : "") + "」に更新しました。",
        )
        renderCurrentTab()
      })
    })

    container.querySelectorAll("[data-edit-request]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingRequestId = btn.getAttribute("data-edit-request")
        switchTab("form")
      })
    })

    container.querySelectorAll("[data-delete-request]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var reqId = btn.getAttribute("data-delete-request")
        var req = findRequest(reqId)
        if (!req) return
        if (
          !window.confirm(
            "申請「" +
              req.title +
              "」（" +
              req.id +
              "）を削除してもよろしいですか？\nこの操作は取り消せません。",
          )
        ) {
          return
        }
        state.requests = state.requests.filter(function (item) {
          return item.id !== reqId
        })
        if (editingRequestId === reqId) editingRequestId = null
        saveState()
        showToast("申請「" + req.title + "」を削除しました。")
        renderCurrentTab()
      })
    })
  }

  function resetFilters() {
    filters.query = ""
    filters.statusId = "all"
    filters.formTypeId = "all"
    filters.applicant = "all"
    renderCurrentTab()
  }

  /* Tab 2: New Request / Edit Form */
  function renderFormTab(container) {
    var req = editingRequestId ? findRequest(editingRequestId) : null
    if (editingRequestId && !req) editingRequestId = null

    var pendingStatus = findStatusByKind("pending")
    var defaultStatusId = pendingStatus
      ? pendingStatus.id
      : state.statuses.length > 0
        ? state.statuses[0].id
        : ""
    var defaultFormType = state.formTypes.length > 0 ? state.formTypes[0] : null
    var defaultFormTypeId = defaultFormType ? defaultFormType.id : ""

    var formData = req
      ? {
          id: req.id,
          formTypeId: req.formTypeId || defaultFormTypeId,
          title: req.title,
          applicant: req.applicant,
          amount: req.amount,
          desiredDate: req.desiredDate,
          approvalRoute: req.approvalRoute,
          statusId: req.statusId || defaultStatusId,
          details: req.details,
          approverComment: req.approverComment,
        }
      : {
          id: "",
          formTypeId: defaultFormTypeId,
          title: "",
          applicant: "",
          amount: 0,
          desiredDate: todayIso(3),
          approvalRoute: defaultFormType ? defaultFormType.defaultRoute : "",
          statusId: defaultStatusId,
          details: "",
          approverComment: "",
        }

    var ftOpts = ""
    if (state.formTypes.length === 0) {
      ftOpts = '<option value="">（申請書種別未登録）</option>'
    } else {
      state.formTypes.forEach(function (ft) {
        ftOpts +=
          '<option value="' +
          escapeHtml(ft.id) +
          '"' +
          (formData.formTypeId === ft.id ? " selected" : "") +
          ">" +
          escapeHtml(ft.name) +
          "</option>"
      })
    }

    var stOpts = ""
    if (state.statuses.length === 0) {
      stOpts = '<option value="">（ステータス未登録）</option>'
    } else {
      state.statuses.forEach(function (st) {
        stOpts +=
          '<option value="' +
          escapeHtml(st.id) +
          '"' +
          (formData.statusId === st.id ? " selected" : "") +
          ">" +
          escapeHtml(st.name) +
          "</option>"
      })
    }

    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (req ? "✏️ 稟議・申請の編集（" + escapeHtml(req.id) + "）" : "📝 新規稟議・申請の作成") +
      "</h2>" +
      '<p class="card-subtitle">' +
      (req
        ? "申請内容や承認ルート・決裁者コメントを修正して保存できます。"
        : "購買稟議・押印申請・休暇申請・契約承認などを1件起票します。") +
      "</p>" +
      "</div>" +
      "</div>" +
      (req
        ? '<div class="edit-banner">' +
          "<span>現在 <strong>" +
          escapeHtml(req.id) +
          "「" +
          escapeHtml(req.title) +
          "」</strong> を編集中です。</span>" +
          '<button type="button" class="btn btn-sm" id="btn-cancel-request-edit">新規申請へ切り替え</button>' +
          "</div>"
        : "") +
      '<form id="request-form" class="form-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="wf-form-type">申請書種別</label>' +
      '<select id="wf-form-type">' +
      ftOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="wf-status">承認ステータス</label>' +
      '<select id="wf-status">' +
      stOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="wf-title">件名<span class="req">*必須</span></label>' +
      '<input type="text" id="wf-title" required value="' +
      escapeHtml(formData.title) +
      '" placeholder="例：営業用ノートPC 2台購入の件" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="wf-applicant">申請者<span class="req">*必須</span></label>' +
      '<input type="text" id="wf-applicant" required value="' +
      escapeHtml(formData.applicant) +
      '" placeholder="例：佐藤 健太" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="wf-amount">金額（円）</label>' +
      '<input type="number" id="wf-amount" min="0" step="1" value="' +
      escapeHtml(formData.amount) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="wf-desired-date">希望決裁日</label>' +
      '<input type="date" id="wf-desired-date" value="' +
      escapeHtml(formData.desiredDate) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="wf-route">承認ルート<span class="req">*必須</span></label>' +
      '<input type="text" id="wf-route" required value="' +
      escapeHtml(formData.approvalRoute) +
      '" placeholder="例：直属上長（高橋） → 代表取締役（田中）" />' +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="wf-details">詳細内容（背景・見積・引き継ぎ事項など）</label>' +
      '<textarea id="wf-details" placeholder="購入理由、発注先候補、納期、休暇中の引き継ぎ先などを記入...">' +
      escapeHtml(formData.details) +
      "</textarea>" +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="wf-comment">決裁者コメント・差戻し理由（任意）</label>' +
      '<textarea id="wf-comment" style="min-height:70px;" placeholder="承認時の申し送りや差戻し時の修正指示を記録...">' +
      escapeHtml(formData.approverComment) +
      "</textarea>" +
      "</div>" +
      '<div class="form-full btn-row" style="justify-content:space-between;margin-top:4px;">' +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary">' +
      (req ? "💾 変更を保存する" : "📤 稟議を申請する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-back-list">一覧へ戻る</button>' +
      "</div>" +
      (req
        ? '<button type="button" class="btn btn-danger" id="btn-delete-in-form">🗑️ この申請を削除</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>"

    var ftSelect = document.getElementById("wf-form-type")
    var routeInput = document.getElementById("wf-route")
    if (ftSelect && routeInput && !req) {
      ftSelect.addEventListener("change", function () {
        var selectedFt = findFormType(ftSelect.value)
        if (!selectedFt || !selectedFt.defaultRoute) return
        var currentVal = routeInput.value.trim()
        var isKnownDefault =
          !currentVal ||
          state.formTypes.some(function (f) {
            return f.defaultRoute === currentVal
          })
        if (isKnownDefault) {
          routeInput.value = selectedFt.defaultRoute
        }
      })
    }

    var cancelEditBtn = document.getElementById("btn-cancel-request-edit")
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", function () {
        editingRequestId = null
        renderCurrentTab()
      })
    }

    var backBtn = document.getElementById("btn-back-list")
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        editingRequestId = null
        switchTab("list")
      })
    }

    var delInForm = document.getElementById("btn-delete-in-form")
    if (delInForm && req) {
      delInForm.addEventListener("click", function () {
        if (
          !window.confirm(
            "申請「" +
              req.title +
              "」（" +
              req.id +
              "）を削除してもよろしいですか？\nこの操作は取り消せません。",
          )
        ) {
          return
        }
        state.requests = state.requests.filter(function (item) {
          return item.id !== req.id
        })
        editingRequestId = null
        saveState()
        showToast("申請「" + req.title + "」を削除しました。")
        switchTab("list")
      })
    }

    var formEl = document.getElementById("request-form")
    if (formEl) {
      formEl.addEventListener("submit", function (e) {
        e.preventDefault()
        var title = document.getElementById("wf-title").value.trim()
        var applicant = document.getElementById("wf-applicant").value.trim()
        var route = document.getElementById("wf-route").value.trim()
        if (!title || !applicant || !route) {
          showToast("「件名」「申請者」「承認ルート」は必須です。")
          return
        }
        var payload = {
          formTypeId: document.getElementById("wf-form-type").value,
          title: title,
          applicant: applicant,
          amount: Math.max(0, Number(document.getElementById("wf-amount").value) || 0),
          desiredDate: document.getElementById("wf-desired-date").value,
          approvalRoute: route,
          statusId: document.getElementById("wf-status").value,
          details: document.getElementById("wf-details").value.trim(),
          approverComment: document.getElementById("wf-comment").value.trim(),
          updatedAt: nowIso(),
        }

        if (req) {
          Object.assign(req, payload)
          saveState()
          editingRequestId = null
          showToast("申請「" + payload.title + "」を更新しました。")
          switchTab("list")
        } else {
          var newReq = Object.assign(
            {
              id: nextRequestId(),
              createdAt: nowIso(),
            },
            payload,
          )
          state.requests.unshift(newReq)
          saveState()
          showToast("申請「" + payload.title + "」（" + newReq.id + "）を起票しました。")
          switchTab("list")
        }
      })
    }
  }

  /* Tab 3: Form Type & Approval Status Settings (Add / Edit / Delete) */
  function renderMasterTab(container) {
    var editFt = editingFormTypeId ? findFormType(editingFormTypeId) : null
    if (editingFormTypeId && !editFt) editingFormTypeId = null

    var editSt = editingStatusId ? findStatus(editingStatusId) : null
    if (editingStatusId && !editSt) editingStatusId = null

    var ftListHtml = ""
    if (state.formTypes.length === 0) {
      ftListHtml =
        '<div class="empty-state"><p>申請フォーム種別がありません。下から追加してください。</p></div>'
    } else {
      ftListHtml = '<div class="master-list">'
      state.formTypes.forEach(function (ft) {
        var usedCount = state.requests.filter(function (r) {
          return r.formTypeId === ft.id
        }).length
        ftListHtml +=
          '<div class="master-item">' +
          '<div class="master-info">' +
          '<span class="master-swatch" style="background:' +
          escapeHtml(ft.color) +
          '"></span>' +
          "<div>" +
          '<div class="master-name">' +
          escapeHtml(ft.name) +
          ' <span class="master-desc">（使用中：' +
          usedCount +
          "件）</span></div>" +
          (ft.defaultRoute
            ? '<div class="master-desc">標準ルート：' + escapeHtml(ft.defaultRoute) + "</div>"
            : "") +
          (ft.description
            ? '<div class="master-desc">' + escapeHtml(ft.description) + "</div>"
            : "") +
          "</div>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-edit-ft="' +
          escapeHtml(ft.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-delete-ft="' +
          escapeHtml(ft.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>"
      })
      ftListHtml += "</div>"
    }

    var stListHtml = ""
    if (state.statuses.length === 0) {
      stListHtml =
        '<div class="empty-state"><p>承認ステータスがありません。下から追加してください。</p></div>'
    } else {
      stListHtml = '<div class="master-list">'
      state.statuses.forEach(function (st) {
        var usedCount = state.requests.filter(function (r) {
          return r.statusId === st.id
        }).length
        stListHtml +=
          '<div class="master-item">' +
          '<div class="master-info">' +
          '<span class="master-swatch" style="background:' +
          escapeHtml(st.color) +
          '"></span>' +
          '<span class="master-name">' +
          escapeHtml(st.name) +
          "</span>" +
          '<span class="badge badge-neutral">' +
          escapeHtml(kindLabel(st.kind)) +
          "</span>" +
          '<span class="master-desc">（使用中：' +
          usedCount +
          "件）</span>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-edit-st="' +
          escapeHtml(st.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-delete-st="' +
          escapeHtml(st.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>"
      })
      stListHtml += "</div>"
    }

    container.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">📄 申請フォーム種別設定</h2>' +
      '<p class="card-subtitle">購買稟議・押印申請・休暇申請など、自社で使う申請書を追加・編集・削除できます。</p>' +
      "</div>" +
      "</div>" +
      ftListHtml +
      '<form id="form-type-form" class="master-form">' +
      "<strong>" +
      (editFt
        ? "✏️ 申請フォーム種別を編集：" + escapeHtml(editFt.name)
        : "➕ 新しい申請フォーム種別を追加") +
      "</strong>" +
      '<div class="master-form-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="ft-name">申請書種別名<span class="req">*必須</span></label>' +
      '<input type="text" id="ft-name" required value="' +
      escapeHtml(editFt ? editFt.name : "") +
      '" placeholder="例：採用稟議" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="ft-color">表示色</label>' +
      '<input type="color" id="ft-color" value="' +
      escapeHtml(editFt ? editFt.color : "#1d4ed8") +
      '" />' +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="ft-route">標準承認ルート（新規起票時の初期値）</label>' +
      '<input type="text" id="ft-route" value="' +
      escapeHtml(editFt ? editFt.defaultRoute : "") +
      '" placeholder="例：部門責任者 → 代表取締役" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="ft-desc">用途メモ（任意）</label>' +
      '<input type="text" id="ft-desc" value="' +
      escapeHtml(editFt ? editFt.description : "") +
      '" placeholder="例：正社員・業務委託の新規採用承認" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editFt ? "💾 申請書種別を更新" : "➕ 申請書種別を追加") +
      "</button>" +
      (editFt
        ? '<button type="button" class="btn btn-sm" id="btn-cancel-ft-edit">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">🏷️ 承認ステータス設定</h2>' +
      '<p class="card-subtitle">一次承認待ち・経理確認待ちなど、自社の決裁段階に合わせて調整できます。</p>' +
      "</div>" +
      "</div>" +
      stListHtml +
      '<form id="status-form" class="master-form">' +
      "<strong>" +
      (editSt
        ? "✏️ 承認ステータスを編集：" + escapeHtml(editSt.name)
        : "➕ 新しい承認ステータスを追加") +
      "</strong>" +
      '<div class="master-form-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="st-name">ステータス名<span class="req">*必須</span></label>' +
      '<input type="text" id="st-name" required value="' +
      escapeHtml(editSt ? editSt.name : "") +
      '" placeholder="例：一次承認済（社長決裁待ち）" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="st-color">表示色</label>' +
      '<input type="color" id="st-color" value="' +
      escapeHtml(editSt ? editSt.color : "#b45309") +
      '" />' +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="st-kind">集計区分（一覧カード・ワンクリック判定）</label>' +
      '<select id="st-kind">' +
      '<option value="pending"' +
      (!editSt || editSt.kind === "pending" ? " selected" : "") +
      ">承認待ち枠（未決裁・期限超過チェック対象）</option>" +
      '<option value="approved"' +
      (editSt && editSt.kind === "approved" ? " selected" : "") +
      ">承認済枠（決裁完了）</option>" +
      '<option value="returned"' +
      (editSt && editSt.kind === "returned" ? " selected" : "") +
      ">差戻し枠（修正待ち）</option>" +
      '<option value="other"' +
      (editSt && editSt.kind === "other" ? " selected" : "") +
      ">その他（下書き・取下げなど）</option>" +
      "</select>" +
      "</div>" +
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
      "</div>"

    /* Form Type events */
    container.querySelectorAll("[data-edit-ft]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingFormTypeId = btn.getAttribute("data-edit-ft")
        renderCurrentTab()
      })
    })

    container.querySelectorAll("[data-delete-ft]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-delete-ft")
        var ft = findFormType(id)
        if (!ft) return
        var usedCount = state.requests.filter(function (r) {
          return r.formTypeId === id
        }).length
        var msg =
          "申請フォーム種別「" +
          ft.name +
          "」を削除してもよろしいですか？" +
          (usedCount > 0
            ? "\n※現在 " +
              usedCount +
              "件の申請がこの種別を使用中です（削除後は先頭種別または未分類に変更されます）。"
            : "")
        if (!window.confirm(msg)) return

        state.formTypes = state.formTypes.filter(function (item) {
          return item.id !== id
        })
        var fallbackId = state.formTypes.length > 0 ? state.formTypes[0].id : ""
        state.requests.forEach(function (r) {
          if (r.formTypeId === id) r.formTypeId = fallbackId
        })
        if (filters.formTypeId === id) filters.formTypeId = "all"
        if (editingFormTypeId === id) editingFormTypeId = null
        saveState()
        showToast("申請フォーム種別「" + ft.name + "」を削除しました。")
        renderCurrentTab()
      })
    })

    var cancelFtBtn = document.getElementById("btn-cancel-ft-edit")
    if (cancelFtBtn) {
      cancelFtBtn.addEventListener("click", function () {
        editingFormTypeId = null
        renderCurrentTab()
      })
    }

    var ftForm = document.getElementById("form-type-form")
    if (ftForm) {
      ftForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("ft-name").value.trim()
        var color = document.getElementById("ft-color").value || "#1d4ed8"
        var defaultRoute = document.getElementById("ft-route").value.trim()
        var description = document.getElementById("ft-desc").value.trim()
        if (!name) {
          showToast("申請書種別名を入力してください。")
          return
        }
        if (editFt) {
          editFt.name = name
          editFt.color = color
          editFt.defaultRoute = defaultRoute
          editFt.description = description
          editingFormTypeId = null
          saveState()
          showToast("申請フォーム種別「" + name + "」を更新しました。")
        } else {
          state.formTypes.push({
            id: makeId("ft"),
            name: name,
            color: color,
            defaultRoute: defaultRoute,
            description: description,
          })
          saveState()
          showToast("申請フォーム種別「" + name + "」を追加しました。")
        }
        renderCurrentTab()
      })
    }

    /* Status events */
    container.querySelectorAll("[data-edit-st]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingStatusId = btn.getAttribute("data-edit-st")
        renderCurrentTab()
      })
    })

    container.querySelectorAll("[data-delete-st]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-delete-st")
        var st = findStatus(id)
        if (!st) return
        var usedCount = state.requests.filter(function (r) {
          return r.statusId === id
        }).length
        var msg =
          "承認ステータス「" +
          st.name +
          "」を削除してもよろしいですか？" +
          (usedCount > 0
            ? "\n※現在 " +
              usedCount +
              "件の申請がこのステータスを使用中です（削除後は先頭ステータスまたは未設定に変更されます）。"
            : "")
        if (!window.confirm(msg)) return

        state.statuses = state.statuses.filter(function (item) {
          return item.id !== id
        })
        var fallbackId = state.statuses.length > 0 ? state.statuses[0].id : ""
        state.requests.forEach(function (r) {
          if (r.statusId === id) r.statusId = fallbackId
        })
        if (filters.statusId === id) filters.statusId = "all"
        if (editingStatusId === id) editingStatusId = null
        saveState()
        showToast("承認ステータス「" + st.name + "」を削除しました。")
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
        var color = document.getElementById("st-color").value || "#b45309"
        var kind = document.getElementById("st-kind").value || "other"
        if (!name) {
          showToast("ステータス名を入力してください。")
          return
        }
        if (editSt) {
          editSt.name = name
          editSt.color = color
          editSt.kind = kind
          editingStatusId = null
          saveState()
          showToast("承認ステータス「" + name + "」を更新しました。")
        } else {
          state.statuses.push({
            id: makeId("st"),
            name: name,
            color: color,
            kind: kind,
          })
          saveState()
          showToast("承認ステータス「" + name + "」を追加しました。")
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
    var filename = "jobcan-workflow-daitai-backup-" + todayIso(0) + ".json"
    downloadTextFile(filename, JSON.stringify(state, null, 2), "application/json;charset=utf-8")
    showToast("JSONバックアップを出力しました。")
  }

  function csvCell(val) {
    var s = String(val == null ? "" : val).replace(/"/g, '""')
    return '"' + s + '"'
  }

  function exportCsv() {
    var headers = [
      "申請ID",
      "申請書種別",
      "件名",
      "申請者",
      "金額(円)",
      "希望決裁日",
      "承認ルート",
      "承認ステータス",
      "詳細内容",
      "決裁者コメント",
      "更新日時",
    ]
    var lines = [headers.map(csvCell).join(",")]
    state.requests.forEach(function (r) {
      var st = findStatus(r.statusId)
      var ft = findFormType(r.formTypeId)
      lines.push(
        [
          r.id,
          ft ? ft.name : "未分類",
          r.title,
          r.applicant,
          r.amount,
          r.desiredDate,
          r.approvalRoute,
          st ? st.name : "未設定",
          r.details,
          r.approverComment,
          r.updatedAt,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    var bom = "\uFEFF"
    var filename = "jobcan-workflow-daitai-requests-" + todayIso(0) + ".csv"
    downloadTextFile(filename, bom + lines.join("\r\n"), "text/csv;charset=utf-8")
    showToast("Excel対応CSV（" + state.requests.length + "件）を出力しました。")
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
      '<p class="card-subtitle">現在の登録件数：稟議・申請 ' +
      state.requests.length +
      "件 ／ 申請書種別 " +
      state.formTypes.length +
      "件 ／ 承認ステータス " +
      state.statuses.length +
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
      "<p>稟議・申請データ、申請書種別、承認ステータスをまとめて1つのJSONファイルで保存・復元できます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-json">⬇️ JSONを出力</button>' +
      '<label class="btn btn-sm" for="input-import-json" style="cursor:pointer;">⬆️ JSONから復元</label>' +
      '<input type="file" id="input-import-json" accept="application/json,.json" class="hidden" />' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📊 CSV出力（Excel・スプレッドシート用）</h3>" +
      "<p>文字化けしないUTF-8（BOM付き）形式で稟議・申請一覧を出力します。経理共有や月次集計にそのまま使えます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-csv">⬇️ CSVを出力（' +
      state.requests.length +
      "件）</button>" +
      "</div>" +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>🔄 サンプル再投入・全データ初期化</h3>" +
      "<p>動作確認用のサンプルデータ（6件）へ戻すか、申請0件のまっさらな状態から使い始められます。</p>" +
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
            if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.requests)) {
              showToast("対応していないJSON形式です。本アプリで出力したJSONを選択してください。")
              return
            }
            if (
              !window.confirm(
                "現在のデータを上書きして「" +
                  file.name +
                  "」（稟議・申請 " +
                  parsed.requests.length +
                  "件）を復元してもよろしいですか？",
              )
            ) {
              return
            }
            state = normalizeState(parsed)
            editingRequestId = null
            editingFormTypeId = null
            editingStatusId = null
            filters.statusId = "all"
            filters.formTypeId = "all"
            filters.applicant = "all"
            filters.query = ""
            saveState()
            showToast(
              "JSONからデータを復元しました（稟議・申請 " + state.requests.length + "件）。",
            )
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
            "現在の稟議・申請、申請書種別、承認ステータスをすべて上書きして、初期サンプルデータ（6件）を再投入してもよろしいですか？",
          )
        ) {
          return
        }
        state = createSampleData()
        editingRequestId = null
        editingFormTypeId = null
        editingStatusId = null
        filters.statusId = "all"
        filters.formTypeId = "all"
        filters.applicant = "all"
        filters.query = ""
        saveState()
        showToast("サンプルデータ（6件）を再投入しました。")
        renderAll()
      })
    }

    var btnReset = document.getElementById("btn-reset-empty")
    if (btnReset) {
      btnReset.addEventListener("click", function () {
        if (
          !window.confirm(
            "すべての稟議・申請を削除して0件（初期状態）に戻してもよろしいですか？\n必要な場合は先にJSON出力でバックアップを取ってください。",
          )
        ) {
          return
        }
        state = createEmptyData()
        editingRequestId = null
        editingFormTypeId = null
        editingStatusId = null
        filters.statusId = "all"
        filters.formTypeId = "all"
        filters.applicant = "all"
        filters.query = ""
        saveState()
        showToast("全データを初期化（申請0件）しました。")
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
          editingRequestId = null
        }
        switchTab(nextTab)
      })
    })

    var quickAdd = document.getElementById("btn-quick-add")
    if (quickAdd) {
      quickAdd.addEventListener("click", function () {
        editingRequestId = null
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
