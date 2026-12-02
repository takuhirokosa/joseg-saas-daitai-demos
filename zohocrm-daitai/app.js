;(function () {
  "use strict"

  var STORAGE_KEY = "zohocrm_daitai_state_v1"
  var DATA_FILE_NAME = "zohocrm-daitai-data.json"
  var FS_DB_NAME = "zohocrm_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var RANKS = ["A", "B", "C"]
  var RANK_LABELS = {
    A: "ランクA（重要・見込み高）",
    B: "ランクB（通常）",
    C: "ランクC（長期育成）",
  }

  var STATUSES = ["見込み", "商談中", "既存顧客", "休眠"]
  var STATUS_COLORS = {
    見込み: "#0369a1",
    商談中: "#b45309",
    既存顧客: "#0f766e",
    休眠: "#64748b",
  }

  var toastTimer = null
  var fsWriteChain = Promise.resolve()

  var fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    savedHandle: null,
    folderName: "",
    lastSavedAt: "",
    error: "",
  }

  var uiState = {
    activeTab: "list",
    filterSearch: "",
    filterRank: "all",
    filterStatus: "all",
    filterRep: "all",
    filterChannel: "all",
    filterOverdueOnly: false,
    editingCustomerId: null,
    editingChannelId: null,
    editingRepId: null,
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n)
  }

  function formatDateYMD(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate())
  }

  function formatDateTimeJP(date) {
    return (
      date.getFullYear() +
      "/" +
      pad2(date.getMonth() + 1) +
      "/" +
      pad2(date.getDate()) +
      " " +
      pad2(date.getHours()) +
      ":" +
      pad2(date.getMinutes())
    )
  }

  function offsetDaysYMD(days) {
    var d = new Date()
    d.setDate(d.getDate() + days)
    return formatDateYMD(d)
  }

  function getTodayYMD() {
    return formatDateYMD(new Date())
  }

  function isOverdueCustomer(customer, todayYMD) {
    if (!customer || !customer.nextFollowUp) return false
    if (customer.status === "休眠") return false
    return customer.nextFollowUp < (todayYMD || getTodayYMD())
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return ""
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function showToast(message) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(function () {
      el.classList.add("hidden")
    }, 3200)
  }

  function createSampleData() {
    var now = formatDateTimeJP(new Date())
    return {
      schemaVersion: 1,
      nextCustomerSeq: 7,
      channels: [
        {
          id: "ch-web",
          name: "Web問い合わせ",
          description: "自社サイトのお問い合わせ・資料請求フォーム経由",
        },
        {
          id: "ch-referral",
          name: "紹介・パートナー",
          description: "既存顧客・取引先・提携パートナーからのご紹介",
        },
        {
          id: "ch-event",
          name: "展示会・セミナー",
          description: "オンラインウェビナー・展示会での名刺交換",
        },
        {
          id: "ch-sns",
          name: "SNS・YouTube",
          description: "YouTube解説動画・X（旧Twitter）経由の流入",
        },
      ],
      reps: [
        { id: "rep-tanaka", name: "田中 翔太", area: "東日本・首都圏" },
        { id: "rep-suzuki", name: "鈴木 麻衣", area: "西日本・関西・九州" },
        { id: "rep-ito", name: "伊藤 健司", area: "東海・中部・オンライン全般" },
      ],
      customers: [
        {
          id: "CRM-001",
          name: "佐藤 健一",
          company: "株式会社ミナト製作所",
          email: "k.sato@minato-mfg.co.jp",
          phone: "03-5551-2041",
          rank: "A",
          status: "商談中",
          nextFollowUp: offsetDaysYMD(-3),
          repId: "rep-tanaka",
          channelId: "ch-web",
          memo: "現行のExcel顧客台帳からの移行を検討中。見積書を送付済みのため、社内稟議の進捗を電話フォロー予定。",
          updatedAt: now,
        },
        {
          id: "CRM-002",
          name: "高橋 美咲",
          company: "青葉フーズ株式会社",
          email: "m.takahashi@aoba-foods.jp",
          phone: "06-6442-8190",
          rank: "A",
          status: "既存顧客",
          nextFollowUp: offsetDaysYMD(5),
          repId: "rep-suzuki",
          channelId: "ch-referral",
          memo: "年次契約を更新済み。来月から関西支店3名分の追加利用についてオンボーディング日程を調整中。",
          updatedAt: now,
        },
        {
          id: "CRM-003",
          name: "中村 大輔",
          company: "合同会社ネクスト設計",
          email: "d.nakamura@next-sekkei.co.jp",
          phone: "045-221-4703",
          rank: "B",
          status: "商談中",
          nextFollowUp: offsetDaysYMD(2),
          repId: "rep-tanaka",
          channelId: "ch-event",
          memo: "オンラインデモを実施済み。顧客カルテとCSV出力機能を高評価。他社ツールとの比較表を次回MTGで提示予定。",
          updatedAt: now,
        },
        {
          id: "CRM-004",
          name: "小林 由香",
          company: "さくらデンタルクリニック",
          email: "y.kobayashi@sakura-dc.jp",
          phone: "052-910-3382",
          rank: "B",
          status: "見込み",
          nextFollowUp: offsetDaysYMD(4),
          repId: "rep-ito",
          channelId: "ch-sns",
          memo: "YouTube解説動画経由で資料請求。まずは少人数での無料体験から試したいとのこと。導入事例集を送付予定。",
          updatedAt: now,
        },
        {
          id: "CRM-005",
          name: "渡辺 誠",
          company: "東海ロジスティクス株式会社",
          email: "m.watanabe@tokai-logi.co.jp",
          phone: "052-774-1920",
          rank: "A",
          status: "既存顧客",
          nextFollowUp: offsetDaysYMD(14),
          repId: "rep-ito",
          channelId: "ch-referral",
          memo: "本稼働から半年経過し現場への定着が良好。四半期定例会にて担当者マスタの運用ルール見直しを提案予定。",
          updatedAt: now,
        },
        {
          id: "CRM-006",
          name: "山本 彩",
          company: "株式会社ハルカデザイン",
          email: "a.yamamoto@haruka-design.jp",
          phone: "092-401-6528",
          rank: "C",
          status: "休眠",
          nextFollowUp: "",
          repId: "rep-suzuki",
          channelId: "ch-web",
          memo: "昨秋に見送り（時期尚早）。来期の組織拡大タイミングで再検討したいとの申し送りあり。",
          updatedAt: now,
        },
      ],
    }
  }

  function createEmptyState() {
    return {
      schemaVersion: 1,
      nextCustomerSeq: 1,
      channels: [],
      reps: [],
      customers: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return null
    if (!Array.isArray(raw.customers)) return null

    var channels = Array.isArray(raw.channels)
      ? raw.channels
          .filter(function (c) {
            return c && typeof c === "object" && c.name
          })
          .map(function (c, idx) {
            return {
              id: String(c.id || "ch-" + (idx + 1)),
              name: String(c.name).trim(),
              description: String(c.description || "").trim(),
            }
          })
      : []

    var reps = Array.isArray(raw.reps)
      ? raw.reps
          .filter(function (r) {
            return r && typeof r === "object" && r.name
          })
          .map(function (r, idx) {
            return {
              id: String(r.id || "rep-" + (idx + 1)),
              name: String(r.name).trim(),
              area: String(r.area || "").trim(),
            }
          })
      : []

    var maxSeq = 0
    var customers = raw.customers
      .filter(function (c) {
        return c && typeof c === "object" && c.name
      })
      .map(function (c, idx) {
        var id = String(c.id || "CRM-" + String(idx + 1).padStart(3, "0"))
        var m = id.match(/^CRM-(\d+)$/)
        if (m) {
          var num = parseInt(m[1], 10)
          if (num > maxSeq) maxSeq = num
        }
        var rank = RANKS.indexOf(c.rank) >= 0 ? c.rank : "B"
        var status = STATUSES.indexOf(c.status) >= 0 ? c.status : "見込み"
        return {
          id: id,
          name: String(c.name).trim(),
          company: String(c.company || "").trim(),
          email: String(c.email || "").trim(),
          phone: String(c.phone || "").trim(),
          rank: rank,
          status: status,
          nextFollowUp: String(c.nextFollowUp || "").trim(),
          repId: String(c.repId || ""),
          channelId: String(c.channelId || ""),
          memo: String(c.memo || ""),
          updatedAt: String(c.updatedAt || formatDateTimeJP(new Date())),
        }
      })

    var nextSeq = Number(raw.nextCustomerSeq)
    if (!Number.isFinite(nextSeq) || nextSeq <= maxSeq) {
      nextSeq = maxSeq + 1
    }

    return {
      schemaVersion: 1,
      nextCustomerSeq: Math.max(1, nextSeq),
      channels: channels,
      reps: reps,
      customers: customers,
    }
  }

  function loadInitialState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        var parsed = JSON.parse(raw)
        var normalized = normalizeState(parsed)
        if (normalized) return normalized
      }
    } catch (e) {
      // localStorage 不可または破損時はサンプルデータで初期化
    }
    var sample = createSampleData()
    saveToLocalStorage(sample)
    return sample
  }

  function saveToLocalStorage(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      // ignore quota errors
    }
  }

  /* IndexedDB persistence for File System Access API directory handle */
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
        // ignore IndexedDB errors
      })
  }

  function readPersistedDirHandle() {
    return openHandleDb()
      .then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(FS_STORE_NAME, "readonly")
          var store = tx.objectStore(FS_STORE_NAME)
          var req = store.get(FS_KEY)
          req.onsuccess = function () {
            db.close()
            resolve(req.result || null)
          }
          req.onerror = function () {
            db.close()
            reject(req.error)
          }
        })
      })
      .catch(function () {
        return null
      })
  }

  function writeStateToFolder(handle, state) {
    if (!handle) return Promise.resolve()
    var payload = JSON.stringify(state, null, 2)
    fsWriteChain = fsWriteChain
      .then(function () {
        return handle.getFileHandle(DATA_FILE_NAME, { create: true })
      })
      .then(function (fileHandle) {
        return fileHandle.createWritable()
      })
      .then(function (writable) {
        return writable.write(payload).then(function () {
          return writable.close()
        })
      })
      .then(function () {
        fsState.lastSavedAt = formatDateTimeJP(new Date())
        fsState.error = ""
        renderStorageBar()
        if (uiState.activeTab === "data") {
          renderDataTab()
        }
      })
      .catch(function (err) {
        fsState.error =
          "フォルダへの自動保存に失敗しました: " + (err && err.message ? err.message : "")
        renderStorageBar()
      })
    return fsWriteChain
  }

  function readStateFromFolder(handle) {
    return handle
      .getFileHandle(DATA_FILE_NAME)
      .then(function (fileHandle) {
        return fileHandle.getFile()
      })
      .then(function (file) {
        return file.text()
      })
      .then(function (text) {
        var parsed = JSON.parse(text)
        return normalizeState(parsed)
      })
      .catch(function () {
        return null
      })
  }

  var appState = loadInitialState()

  function saveState() {
    saveToLocalStorage(appState)
    if (fsState.dirHandle) {
      writeStateToFolder(fsState.dirHandle, appState)
    }
  }

  function initFolderStatus() {
    if (!fsState.supported) {
      renderStorageBar()
      return
    }
    readPersistedDirHandle().then(function (handle) {
      if (!handle) {
        renderStorageBar()
        return
      }
      fsState.savedHandle = handle
      fsState.folderName = handle.name || "選択済みフォルダ"
      if (typeof handle.queryPermission === "function") {
        handle
          .queryPermission({ mode: "readwrite" })
          .then(function (perm) {
            if (perm === "granted") {
              fsState.dirHandle = handle
              readStateFromFolder(handle).then(function (folderData) {
                if (folderData) {
                  appState = folderData
                  saveToLocalStorage(appState)
                  renderAll()
                } else {
                  renderStorageBar()
                }
              })
            } else {
              renderStorageBar()
            }
          })
          .catch(function () {
            renderStorageBar()
          })
      } else {
        renderStorageBar()
      }
    })
  }

  function connectFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に未対応です。JSONバックアップをご利用ください。")
      return
    }
    window
      .showDirectoryPicker({ mode: "readwrite" })
      .then(function (handle) {
        fsState.dirHandle = handle
        fsState.savedHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        fsState.error = ""
        return persistDirHandle(handle).then(function () {
          return readStateFromFolder(handle).then(function (existing) {
            if (existing) {
              var loadExisting = window.confirm(
                "選択したフォルダ内に既存の保存データ（" +
                  DATA_FILE_NAME +
                  "）が見つかりました。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データで上書き保存する",
              )
              if (loadExisting) {
                appState = existing
                resetUiSelections()
                saveToLocalStorage(appState)
                fsState.lastSavedAt = formatDateTimeJP(new Date())
                renderAll()
                showToast("フォルダ内のデータを読み込み、自動保存を接続しました。")
                return
              }
            }
            return writeStateToFolder(handle, appState).then(function () {
              renderStorageBar()
              if (uiState.activeTab === "data") renderDataTab()
              showToast("PCフォルダ「" + fsState.folderName + "」へ自動保存を接続しました。")
            })
          })
        })
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダ接続を完了できませんでした。")
      })
  }

  function reconnectFolder() {
    if (!fsState.savedHandle) {
      connectFolder()
      return
    }
    var handle = fsState.savedHandle
    handle
      .requestPermission({ mode: "readwrite" })
      .then(function (perm) {
        if (perm !== "granted") {
          showToast("フォルダへの書き込み権限が許可されませんでした。")
          return
        }
        fsState.dirHandle = handle
        fsState.error = ""
        return readStateFromFolder(handle).then(function (existing) {
          if (existing) {
            var loadExisting = window.confirm(
              "再接続したフォルダ内に保存データ（" +
                DATA_FILE_NAME +
                "）があります。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データで上書き保存する",
            )
            if (loadExisting) {
              appState = existing
              resetUiSelections()
              saveToLocalStorage(appState)
              fsState.lastSavedAt = formatDateTimeJP(new Date())
              renderAll()
              showToast("フォルダへ再接続し、保存データを読み込みました。")
              return
            }
          }
          return writeStateToFolder(handle, appState).then(function () {
            renderStorageBar()
            if (uiState.activeTab === "data") renderDataTab()
            showToast("フォルダ「" + fsState.folderName + "」へ再接続しました。")
          })
        })
      })
      .catch(function () {
        showToast("フォルダ再接続に失敗しました。フォルダを選び直してください。")
      })
  }

  function disconnectFolder() {
    if (!fsState.dirHandle && !fsState.savedHandle) return
    var ok = window.confirm(
      "PCフォルダ自動保存の連携を解除しますか？\n（解除後はブラウザ内 localStorage への保存に切り替わります。フォルダ内のファイル自体は削除されません）",
    )
    if (!ok) return
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    persistDirHandle(null).then(function () {
      renderStorageBar()
      if (uiState.activeTab === "data") renderDataTab()
      showToast("PCフォルダ連携を解除しました。")
    })
  }

  function resetUiSelections() {
    uiState.filterSearch = ""
    uiState.filterRank = "all"
    uiState.filterStatus = "all"
    uiState.filterRep = "all"
    uiState.filterChannel = "all"
    uiState.filterOverdueOnly = false
    uiState.editingCustomerId = null
    uiState.editingChannelId = null
    uiState.editingRepId = null
  }

  function findRep(repId) {
    return (
      appState.reps.find(function (r) {
        return r.id === repId
      }) || null
    )
  }

  function findChannel(channelId) {
    return (
      appState.channels.find(function (c) {
        return c.id === channelId
      }) || null
    )
  }

  function findCustomer(customerId) {
    return (
      appState.customers.find(function (c) {
        return c.id === customerId
      }) || null
    )
  }

  function generateCustomerId() {
    var seq = appState.nextCustomerSeq || 1
    var id = "CRM-" + String(seq).padStart(3, "0")
    while (findCustomer(id)) {
      seq += 1
      id = "CRM-" + String(seq).padStart(3, "0")
    }
    appState.nextCustomerSeq = seq + 1
    return id
  }

  function generateMasterId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  /* Render: Storage Bar */
  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return

    bar.classList.remove("is-connected", "is-reconnect")
    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusHtml =
        "<strong>📂 PCフォルダ自動保存中：</strong>" +
        escapeHtml(fsState.folderName) +
        " / " +
        escapeHtml(DATA_FILE_NAME) +
        (fsState.lastSavedAt ? "（最終保存: " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="go-data">保存設定</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "<strong>⚠️ フォルダ再接続待ち：</strong>前回選択した「" +
        escapeHtml(fsState.folderName) +
        "」への権限再許可が必要です（現在はブラウザ内保存）"
      actionsHtml =
        '<button type="button" class="btn btn-warning btn-sm" data-action="reconnect-folder">🔄 再接続する</button>' +
        '<button type="button" class="btn btn-sm" data-action="connect-folder">フォルダ変更</button>'
    } else if (fsState.supported) {
      statusHtml =
        "<strong>💾 ブラウザ内保存（localStorage）：</strong>データは端末のブラウザに自動保存されています。PCフォルダ自動保存にも対応しています。"
      actionsHtml =
        '<button type="button" class="btn btn-secondary btn-sm" data-action="connect-folder">📁 PCフォルダに自動保存</button>'
    } else {
      statusHtml =
        "<strong>💾 ブラウザ内保存（localStorage）：</strong>このブラウザはフォルダ自動保存に未対応のため、ブラウザ内保存＋JSONバックアップをご利用ください。"
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="go-data">データ管理へ</button>'
    }

    if (fsState.error) {
      statusHtml += ' <span style="color:var(--danger);">(' + escapeHtml(fsState.error) + ")</span>"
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

  /* Render: Tab 1 (List) */
  function getFilteredCustomers() {
    var today = getTodayYMD()
    var q = uiState.filterSearch.trim().toLowerCase()

    return appState.customers
      .filter(function (c) {
        if (uiState.filterRank !== "all" && c.rank !== uiState.filterRank) return false
        if (uiState.filterStatus !== "all" && c.status !== uiState.filterStatus) return false
        if (uiState.filterRep !== "all" && c.repId !== uiState.filterRep) return false
        if (uiState.filterChannel !== "all" && c.channelId !== uiState.filterChannel) return false
        if (uiState.filterOverdueOnly && !isOverdueCustomer(c, today)) return false
        if (q) {
          var rep = findRep(c.repId)
          var ch = findChannel(c.channelId)
          var haystack = [
            c.id,
            c.name,
            c.company,
            c.email,
            c.phone,
            c.memo,
            rep ? rep.name : "",
            ch ? ch.name : "",
          ]
            .join(" ")
            .toLowerCase()
          if (haystack.indexOf(q) === -1) return false
        }
        return true
      })
      .sort(function (a, b) {
        var ao = isOverdueCustomer(a, today) ? 0 : 1
        var bo = isOverdueCustomer(b, today) ? 0 : 1
        if (ao !== bo) return ao - bo
        if (a.nextFollowUp && b.nextFollowUp && a.nextFollowUp !== b.nextFollowUp) {
          return a.nextFollowUp < b.nextFollowUp ? -1 : 1
        }
        if (a.nextFollowUp && !b.nextFollowUp) return -1
        if (!a.nextFollowUp && b.nextFollowUp) return 1
        return a.id < b.id ? -1 : 1
      })
  }

  function renderRankBadge(rank) {
    var cls = rank === "A" ? "badge-rank-a" : rank === "B" ? "badge-rank-b" : "badge-rank-c"
    return '<span class="badge ' + cls + '">ランク' + escapeHtml(rank) + "</span>"
  }

  function renderStatusBadge(status) {
    var cls =
      status === "見込み"
        ? "badge-status-lead"
        : status === "商談中"
          ? "badge-status-deal"
          : status === "既存顧客"
            ? "badge-status-customer"
            : "badge-status-dormant"
    return '<span class="badge ' + cls + '">' + escapeHtml(status) + "</span>"
  }

  function buildCustomerCardsHtml(filtered) {
    var today = getTodayYMD()

    if (appState.customers.length === 0) {
      return (
        '<div class="empty-state">' +
        "<p>登録されている顧客カルテはまだ0件です。</p>" +
        '<div class="btn-row" style="justify-content:center;">' +
        '<button type="button" class="btn btn-primary" data-action="new-customer">➕ 新規顧客を登録する</button>' +
        '<button type="button" class="btn btn-secondary" data-action="seed-sample">🧪 サンプルデータを再投入</button>' +
        "</div>" +
        "</div>"
      )
    }

    if (filtered.length === 0) {
      return (
        '<div class="empty-state">' +
        "<p>検索・絞り込み条件に一致する顧客カルテがありません。</p>" +
        '<div class="btn-row" style="justify-content:center;">' +
        '<button type="button" class="btn" data-action="reset-filters">絞り込み条件をクリア</button>' +
        "</div>" +
        "</div>"
      )
    }

    return (
      '<div class="record-list">' +
      filtered
        .map(function (c) {
          var overdue = isOverdueCustomer(c, today)
          var rep = findRep(c.repId)
          var ch = findChannel(c.channelId)
          var borderColor = overdue ? "#b91c1c" : STATUS_COLORS[c.status] || "#0f766e"
          var statusOptions = STATUSES.map(function (st) {
            return (
              '<option value="' +
              escapeHtml(st) +
              '"' +
              (c.status === st ? " selected" : "") +
              ">" +
              escapeHtml(st) +
              "</option>"
            )
          }).join("")

          return (
            '<article class="record-card' +
            (overdue ? " is-overdue-card" : "") +
            '" style="border-left-color:' +
            borderColor +
            '">' +
            '<div class="record-top">' +
            '<div class="record-title-wrap">' +
            '<div class="record-id">' +
            escapeHtml(c.id) +
            "</div>" +
            '<h3 class="record-title">' +
            escapeHtml(c.name) +
            "</h3>" +
            '<div class="record-company">' +
            escapeHtml(c.company || "会社名未設定") +
            "</div>" +
            "</div>" +
            '<div class="record-badges">' +
            (overdue ? '<span class="badge badge-overdue">⚠️ フォロー期限超過</span>' : "") +
            renderRankBadge(c.rank) +
            renderStatusBadge(c.status) +
            (ch ? '<span class="badge badge-channel">' + escapeHtml(ch.name) + "</span>" : "") +
            "</div>" +
            "</div>" +
            '<div class="record-meta">' +
            '<div class="meta-item">' +
            '<span class="meta-label">担当者</span>' +
            '<span class="meta-value">' +
            escapeHtml(rep ? rep.name : "未割当") +
            "</span>" +
            "</div>" +
            '<div class="meta-item">' +
            '<span class="meta-label">次回フォロー日</span>' +
            '<span class="meta-value' +
            (overdue ? " is-overdue" : "") +
            '">' +
            (c.nextFollowUp
              ? escapeHtml(c.nextFollowUp) + (overdue ? "（期限超過）" : "")
              : "未設定") +
            "</span>" +
            "</div>" +
            '<div class="meta-item">' +
            '<span class="meta-label">メールアドレス</span>' +
            '<span class="meta-value">' +
            escapeHtml(c.email || "—") +
            "</span>" +
            "</div>" +
            '<div class="meta-item">' +
            '<span class="meta-label">電話番号</span>' +
            '<span class="meta-value">' +
            escapeHtml(c.phone || "—") +
            "</span>" +
            "</div>" +
            "</div>" +
            (c.memo
              ? '<div class="record-memo">' + escapeHtml(c.memo) + "</div>"
              : '<div class="record-memo" style="color:var(--text-muted);">商談履歴・要望メモはまだ登録されていません。</div>') +
            '<div class="record-footer">' +
            '<div class="quick-status-wrap">' +
            '<label class="quick-status-label" for="qs-' +
            escapeHtml(c.id) +
            '">クイック状態変更:</label>' +
            '<select id="qs-' +
            escapeHtml(c.id) +
            '" class="quick-status-select" data-action="quick-status" data-id="' +
            escapeHtml(c.id) +
            '">' +
            statusOptions +
            "</select>" +
            "</div>" +
            '<div class="btn-row">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-customer" data-id="' +
            escapeHtml(c.id) +
            '">✏️ 編集</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-action="delete-customer" data-id="' +
            escapeHtml(c.id) +
            '">🗑️ 削除</button>' +
            "</div>" +
            "</div>" +
            "</article>"
          )
        })
        .join("") +
      "</div>"
    )
  }

  function renderListTab() {
    var panel = document.getElementById("panel-list")
    if (!panel) return

    var today = getTodayYMD()
    var totalCount = appState.customers.length
    var dealCount = appState.customers.filter(function (c) {
      return c.status === "商談中"
    }).length
    var overdueCount = appState.customers.filter(function (c) {
      return isOverdueCustomer(c, today)
    }).length
    var wonCount = appState.customers.filter(function (c) {
      return c.status === "既存顧客"
    }).length

    var filtered = getFilteredCustomers()

    var repOptions =
      '<option value="all">すべての担当者</option>' +
      appState.reps
        .map(function (r) {
          return (
            '<option value="' +
            escapeHtml(r.id) +
            '"' +
            (uiState.filterRep === r.id ? " selected" : "") +
            ">" +
            escapeHtml(r.name) +
            "</option>"
          )
        })
        .join("")

    var channelOptions =
      '<option value="all">すべてのチャネル</option>' +
      appState.channels
        .map(function (ch) {
          return (
            '<option value="' +
            escapeHtml(ch.id) +
            '"' +
            (uiState.filterChannel === ch.id ? " selected" : "") +
            ">" +
            escapeHtml(ch.name) +
            "</option>"
          )
        })
        .join("")

    var statusChipsHtml =
      '<button type="button" class="chip-btn' +
      (uiState.filterStatus === "all" && !uiState.filterOverdueOnly ? " active" : "") +
      '" data-action="chip-status" data-status="all">すべて (' +
      totalCount +
      ")</button>" +
      STATUSES.map(function (st) {
        var cnt = appState.customers.filter(function (c) {
          return c.status === st
        }).length
        var active = uiState.filterStatus === st && !uiState.filterOverdueOnly
        return (
          '<button type="button" class="chip-btn' +
          (active ? " active" : "") +
          '" data-action="chip-status" data-status="' +
          escapeHtml(st) +
          '"><span class="chip-dot" style="background:' +
          STATUS_COLORS[st] +
          '"></span>' +
          escapeHtml(st) +
          " (" +
          cnt +
          ")</button>"
        )
      }).join("") +
      '<button type="button" class="chip-btn' +
      (uiState.filterOverdueOnly ? " active" : "") +
      '" data-action="chip-overdue"><span class="chip-dot" style="background:#b91c1c"></span>期限超過のみ (' +
      overdueCount +
      ")</button>"

    panel.innerHTML =
      '<div class="kpi-grid">' +
      '<div class="kpi-card">' +
      '<div class="kpi-label">総顧客数</div>' +
      '<div class="kpi-value">' +
      totalCount +
      "件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">商談中</div>' +
      '<div class="kpi-value is-warning">' +
      dealCount +
      "件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">フォロー期限超過</div>' +
      '<div class="kpi-value' +
      (overdueCount > 0 ? " is-danger" : "") +
      '">' +
      overdueCount +
      "件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">成約顧客数（既存顧客）</div>' +
      '<div class="kpi-value is-primary">' +
      wonCount +
      "件</div>" +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">顧客検索・絞り込み</h2></div>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-sm" data-action="reset-filters">条件クリア</button>' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="new-customer">➕ 新規顧客を登録</button>' +
      "</div>" +
      "</div>" +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-search">キーワード検索</label>' +
      '<input type="text" id="filter-search" placeholder="氏名・会社名・メール・電話・商談メモ" value="' +
      escapeHtml(uiState.filterSearch) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-rank">顧客ランク</label>' +
      '<select id="filter-rank">' +
      '<option value="all"' +
      (uiState.filterRank === "all" ? " selected" : "") +
      ">すべて</option>" +
      RANKS.map(function (r) {
        return (
          '<option value="' +
          r +
          '"' +
          (uiState.filterRank === r ? " selected" : "") +
          ">ランク" +
          r +
          "</option>"
        )
      }).join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-status">ステータス</label>' +
      '<select id="filter-status">' +
      '<option value="all"' +
      (uiState.filterStatus === "all" ? " selected" : "") +
      ">すべて</option>" +
      STATUSES.map(function (st) {
        return (
          '<option value="' +
          escapeHtml(st) +
          '"' +
          (uiState.filterStatus === st ? " selected" : "") +
          ">" +
          escapeHtml(st) +
          "</option>"
        )
      }).join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-rep">担当者</label>' +
      '<select id="filter-rep">' +
      repOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-channel">流入チャネル</label>' +
      '<select id="filter-channel">' +
      channelOptions +
      "</select>" +
      "</div>" +
      "</div>" +
      '<div class="status-chips">' +
      statusChipsHtml +
      "</div>" +
      "</div>" +
      '<div class="list-summary-row">' +
      '<span id="list-summary-count">表示中: <strong>' +
      filtered.length +
      "</strong> 件 / 全 " +
      totalCount +
      " 件</span>" +
      "<span>並び順: フォロー期限超過優先 → 次回フォロー日昇順</span>" +
      "</div>" +
      '<div id="customer-list-container">' +
      buildCustomerCardsHtml(filtered) +
      "</div>"
  }

  function updateFilteredListOnly() {
    var container = document.getElementById("customer-list-container")
    var summary = document.getElementById("list-summary-count")
    if (!container) return
    var filtered = getFilteredCustomers()
    container.innerHTML = buildCustomerCardsHtml(filtered)
    if (summary) {
      summary.innerHTML =
        "表示中: <strong>" +
        filtered.length +
        "</strong> 件 / 全 " +
        appState.customers.length +
        " 件"
    }
  }

  /* Render: Tab 2 (Form) */
  function renderFormTab() {
    var panel = document.getElementById("panel-form")
    if (!panel) return

    var editing = uiState.editingCustomerId ? findCustomer(uiState.editingCustomerId) : null
    if (uiState.editingCustomerId && !editing) {
      uiState.editingCustomerId = null
    }

    var v = editing || {
      id: "",
      name: "",
      company: "",
      email: "",
      phone: "",
      rank: "B",
      status: "見込み",
      nextFollowUp: offsetDaysYMD(3),
      repId: appState.reps[0] ? appState.reps[0].id : "",
      channelId: appState.channels[0] ? appState.channels[0].id : "",
      memo: "",
    }

    var repOptions =
      '<option value="">未割当</option>' +
      appState.reps
        .map(function (r) {
          return (
            '<option value="' +
            escapeHtml(r.id) +
            '"' +
            (v.repId === r.id ? " selected" : "") +
            ">" +
            escapeHtml(r.name + (r.area ? "（" + r.area + "）" : "")) +
            "</option>"
          )
        })
        .join("")

    var channelOptions =
      '<option value="">未設定</option>' +
      appState.channels
        .map(function (ch) {
          return (
            '<option value="' +
            escapeHtml(ch.id) +
            '"' +
            (v.channelId === ch.id ? " selected" : "") +
            ">" +
            escapeHtml(ch.name) +
            "</option>"
          )
        })
        .join("")

    panel.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (editing ? "顧客カルテの編集" : "新規顧客カルテの登録") +
      "</h2>" +
      '<p class="card-subtitle">顧客の基本情報・ランク・ステータス・次回フォロー期日・商談履歴をまとめて管理します。</p>' +
      "</div>" +
      "</div>" +
      (editing
        ? '<div class="edit-banner">' +
          "<span><strong>編集中：</strong>" +
          escapeHtml(editing.id) +
          " / " +
          escapeHtml(editing.name) +
          "（" +
          escapeHtml(editing.company || "会社名未設定") +
          "）</span>" +
          '<button type="button" class="btn btn-sm" data-action="cancel-edit-customer">新規登録に戻る</button>' +
          "</div>"
        : "") +
      '<form id="customer-form">' +
      '<div class="form-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="cf-name">顧客氏名<span class="req">*</span></label>' +
      '<input type="text" id="cf-name" name="name" required placeholder="例：山田 太郎" value="' +
      escapeHtml(v.name) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cf-company">会社名<span class="req">*</span></label>' +
      '<input type="text" id="cf-company" name="company" required placeholder="例：株式会社サンプル商事" value="' +
      escapeHtml(v.company) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cf-email">メールアドレス</label>' +
      '<input type="email" id="cf-email" name="email" placeholder="example@company.co.jp" value="' +
      escapeHtml(v.email) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cf-phone">電話番号</label>' +
      '<input type="tel" id="cf-phone" name="phone" placeholder="03-1234-5678" value="' +
      escapeHtml(v.phone) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cf-rank">顧客ランク<span class="req">*</span></label>' +
      '<select id="cf-rank" name="rank">' +
      RANKS.map(function (r) {
        return (
          '<option value="' +
          r +
          '"' +
          (v.rank === r ? " selected" : "") +
          ">" +
          escapeHtml(RANK_LABELS[r]) +
          "</option>"
        )
      }).join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cf-status">ステータス<span class="req">*</span></label>' +
      '<select id="cf-status" name="status">' +
      STATUSES.map(function (st) {
        return (
          '<option value="' +
          escapeHtml(st) +
          '"' +
          (v.status === st ? " selected" : "") +
          ">" +
          escapeHtml(st) +
          "</option>"
        )
      }).join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cf-followup">次回フォロー日</label>' +
      '<input type="date" id="cf-followup" name="nextFollowUp" value="' +
      escapeHtml(v.nextFollowUp) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cf-rep">担当者</label>' +
      '<select id="cf-rep" name="repId">' +
      repOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="cf-channel">流入チャネル</label>' +
      '<select id="cf-channel" name="channelId">' +
      channelOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="cf-memo">商談履歴・要望メモ</label>' +
      '<textarea id="cf-memo" name="memo" placeholder="直近の商談内容、課題、見積条件、次回アクションなどを記録してください">' +
      escapeHtml(v.memo) +
      "</textarea>" +
      "</div>" +
      "</div>" +
      '<div class="form-actions">' +
      '<button type="submit" class="btn btn-primary">' +
      (editing ? "💾 変更を保存する" : "➕ 顧客を登録する") +
      "</button>" +
      (editing
        ? '<button type="button" class="btn" data-action="cancel-edit-customer">キャンセル</button>'
        : '<button type="button" class="btn" data-action="reset-customer-form">入力をクリア</button>') +
      "</div>" +
      "</form>" +
      "</div>"
  }

  /* Render: Tab 3 (Master) */
  function renderMasterTab() {
    var panel = document.getElementById("panel-master")
    if (!panel) return

    var editingChannel = uiState.editingChannelId ? findChannel(uiState.editingChannelId) : null
    if (uiState.editingChannelId && !editingChannel) {
      uiState.editingChannelId = null
    }

    var editingRep = uiState.editingRepId ? findRep(uiState.editingRepId) : null
    if (uiState.editingRepId && !editingRep) {
      uiState.editingRepId = null
    }

    var channelListHtml =
      appState.channels.length === 0
        ? '<div class="master-empty">流入チャネルはまだ登録されていません。下のフォームから追加してください。</div>'
        : '<div class="master-list">' +
          appState.channels
            .map(function (ch) {
              var count = appState.customers.filter(function (c) {
                return c.channelId === ch.id
              }).length
              return (
                '<div class="master-item">' +
                '<div class="master-info">' +
                '<div class="master-name-row">' +
                '<span class="master-name">' +
                escapeHtml(ch.name) +
                "</span>" +
                '<span class="master-count">利用中 ' +
                count +
                "件</span>" +
                "</div>" +
                '<div class="master-desc">' +
                escapeHtml(ch.description || "説明なし") +
                "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-channel" data-id="' +
                escapeHtml(ch.id) +
                '">編集</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-channel" data-id="' +
                escapeHtml(ch.id) +
                '">削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"

    var repListHtml =
      appState.reps.length === 0
        ? '<div class="master-empty">担当者はまだ登録されていません。下のフォームから追加してください。</div>'
        : '<div class="master-list">' +
          appState.reps
            .map(function (r) {
              var count = appState.customers.filter(function (c) {
                return c.repId === r.id
              }).length
              return (
                '<div class="master-item">' +
                '<div class="master-info">' +
                '<div class="master-name-row">' +
                '<span class="master-name">' +
                escapeHtml(r.name) +
                "</span>" +
                '<span class="master-count">担当 ' +
                count +
                "件</span>" +
                "</div>" +
                '<div class="master-desc">担当エリア: ' +
                escapeHtml(r.area || "未設定") +
                "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-rep" data-id="' +
                escapeHtml(r.id) +
                '">編集</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-rep" data-id="' +
                escapeHtml(r.id) +
                '">削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"

    panel.innerHTML =
      '<div class="master-grid">' +
      /* Channel master card */
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">流入チャネルマスタ（' +
      appState.channels.length +
      "件）</h2>" +
      '<p class="card-subtitle">顧客登録フォームと一覧絞り込みの選択肢に即時反映されます。</p>' +
      "</div>" +
      "</div>" +
      channelListHtml +
      '<form id="channel-form" class="master-form">' +
      (editingChannel
        ? '<div class="edit-banner" style="margin-bottom:4px;">' +
          "<span>編集中: <strong>" +
          escapeHtml(editingChannel.name) +
          "</strong></span>" +
          '<button type="button" class="btn btn-sm" data-action="cancel-edit-channel">キャンセル</button>' +
          "</div>"
        : "") +
      '<div class="field-group">' +
      '<label class="field-label" for="ch-name">チャネル名<span class="req">*</span></label>' +
      '<input type="text" id="ch-name" required placeholder="例：紹介・パートナー" value="' +
      escapeHtml(editingChannel ? editingChannel.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="ch-desc">説明</label>' +
      '<input type="text" id="ch-desc" placeholder="例：既存顧客や代理店からの紹介経由" value="' +
      escapeHtml(editingChannel ? editingChannel.description : "") +
      '" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editingChannel ? "💾 チャネルを更新" : "➕ チャネルを追加") +
      "</button>" +
      "</div>" +
      "</form>" +
      "</div>" +
      /* Rep master card */
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">担当者マスタ（' +
      appState.reps.length +
      "件）</h2>" +
      '<p class="card-subtitle">営業担当者・担当エリアを管理します。顧客一覧の絞り込みにも連動します。</p>' +
      "</div>" +
      "</div>" +
      repListHtml +
      '<form id="rep-form" class="master-form">' +
      (editingRep
        ? '<div class="edit-banner" style="margin-bottom:4px;">' +
          "<span>編集中: <strong>" +
          escapeHtml(editingRep.name) +
          "</strong></span>" +
          '<button type="button" class="btn btn-sm" data-action="cancel-edit-rep">キャンセル</button>' +
          "</div>"
        : "") +
      '<div class="field-group">' +
      '<label class="field-label" for="rep-name">氏名<span class="req">*</span></label>' +
      '<input type="text" id="rep-name" required placeholder="例：田中 翔太" value="' +
      escapeHtml(editingRep ? editingRep.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rep-area">担当エリア</label>' +
      '<input type="text" id="rep-area" placeholder="例：東日本・首都圏" value="' +
      escapeHtml(editingRep ? editingRep.area : "") +
      '" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editingRep ? "💾 担当者を更新" : "➕ 担当者を追加") +
      "</button>" +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"
  }

  /* Render: Tab 4 (Data) */
  function renderDataTab() {
    var panel = document.getElementById("panel-data")
    if (!panel) return

    var folderStatusText = ""
    var folderStatusClass = ""
    if (fsState.dirHandle) {
      folderStatusText =
        "接続中: " +
        fsState.folderName +
        " / " +
        DATA_FILE_NAME +
        (fsState.lastSavedAt ? "（最終保存 " + fsState.lastSavedAt + "）" : "")
      folderStatusClass = "is-ok"
    } else if (fsState.savedHandle) {
      folderStatusText = "再接続待ち: " + fsState.folderName + "（現在はブラウザ内保存）"
      folderStatusClass = "is-warn"
    } else if (fsState.supported) {
      folderStatusText = "未接続（ブラウザ内 localStorage に自動保存中）"
    } else {
      folderStatusText = "このブラウザはPCフォルダ自動保存に未対応（localStorage に保存中）"
    }

    panel.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">データ保存・エクスポート・初期化</h2>' +
      '<p class="card-subtitle">現在登録中: 顧客 ' +
      appState.customers.length +
      "件 / 流入チャネル " +
      appState.channels.length +
      "件 / 担当者 " +
      appState.reps.length +
      "件</p>" +
      "</div>" +
      "</div>" +
      '<div class="data-grid">' +
      /* Box 1: Folder auto-save */
      '<div class="data-box">' +
      "<h3>📂 PCフォルダ自動保存（File System Access API）</h3>" +
      "<p>Chrome / Edge 等の対応ブラウザでは、パソコン内の任意のフォルダを選ぶだけで変更のたびに JSON ファイルへ自動保存されます。未対応ブラウザでは自動的にブラウザ内 localStorage へ保存されます。</p>" +
      '<div><span class="data-status-pill ' +
      folderStatusClass +
      '">' +
      escapeHtml(folderStatusText) +
      "</span></div>" +
      '<div class="btn-row">' +
      (fsState.supported
        ? '<button type="button" class="btn btn-primary btn-sm" data-action="connect-folder">📁 保存先フォルダを選択</button>'
        : "") +
      (fsState.savedHandle && !fsState.dirHandle
        ? '<button type="button" class="btn btn-warning btn-sm" data-action="reconnect-folder">🔄 フォルダへ再接続</button>'
        : "") +
      (fsState.dirHandle || fsState.savedHandle
        ? '<button type="button" class="btn btn-sm" data-action="disconnect-folder">🔌 連携を解除</button>'
        : "") +
      "</div>" +
      "</div>" +
      /* Box 2: CSV Export */
      '<div class="data-box">' +
      "<h3>📄 CSVエクスポート（Excel対応 UTF-8 BOM）</h3>" +
      "<p>登録されているすべての顧客カルテを UTF-8（BOM付き）のCSVファイルとして出力します。Microsoft Excel でそのまま開いても文字化けしません。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="export-csv">⬇️ 顧客一覧をCSV出力（' +
      appState.customers.length +
      "件）</button>" +
      "</div>" +
      "</div>" +
      /* Box 3: JSON Backup & Restore */
      '<div class="data-box">' +
      "<h3>💾 JSONバックアップ＆復元</h3>" +
      "<p>顧客カルテ・流入チャネルマスタ・担当者マスタをまとめてJSONファイルに保存・復元できます。別PCへの移行や定期バックアップにご利用ください。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="export-json">⬇️ JSONバックアップ保存</button>' +
      '<button type="button" class="btn btn-sm" data-action="trigger-import-json">⬆️ JSONファイルから復元</button>' +
      '<input type="file" id="json-import-input" class="file-input-hidden" accept=".json,application/json" />' +
      "</div>" +
      "</div>" +
      /* Box 4: Seed & Reset */
      '<div class="data-box danger-zone">' +
      "<h3>⚠️ サンプル再投入・全データ初期化</h3>" +
      "<p>動作確認用のサンプルデータ（顧客6件・チャネル4件・担当者3件）に戻すか、全データを0件に初期化します。実行前に確認ダイアログが表示されます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning btn-sm" data-action="seed-sample">🧪 サンプルデータを再投入</button>' +
      '<button type="button" class="btn btn-danger btn-sm" data-action="reset-all">🗑️ 全データを初期化（0件）</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>"
  }

  function switchTab(tabName) {
    uiState.activeTab = tabName
    var buttons = document.querySelectorAll("#tab-nav .tab-btn")
    buttons.forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    var panels = document.querySelectorAll(".tab-panel")
    panels.forEach(function (panel) {
      panel.classList.toggle("hidden", panel.getAttribute("data-panel") !== tabName)
    })
    if (tabName === "list") renderListTab()
    if (tabName === "form") renderFormTab()
    if (tabName === "master") renderMasterTab()
    if (tabName === "data") renderDataTab()
  }

  function renderAll() {
    renderStorageBar()
    renderListTab()
    renderFormTab()
    renderMasterTab()
    renderDataTab()
  }

  /* CSV & JSON Helpers */
  function escapeCsvCell(value) {
    var s = value === null || value === undefined ? "" : String(value)
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"'
    }
    return s
  }

  function downloadFile(content, filename, mimeType) {
    var blob = new Blob([content], { type: mimeType })
    var url = URL.createObjectURL(blob)
    var a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(function () {
      URL.revokeObjectURL(url)
    }, 1000)
  }

  function exportCsv() {
    var headers = [
      "顧客ID",
      "顧客氏名",
      "会社名",
      "メールアドレス",
      "電話番号",
      "顧客ランク",
      "ステータス",
      "次回フォロー日",
      "担当者",
      "流入チャネル",
      "商談履歴・要望メモ",
      "更新日時",
    ]
    var rows = [headers.map(escapeCsvCell).join(",")]
    appState.customers.forEach(function (c) {
      var rep = findRep(c.repId)
      var ch = findChannel(c.channelId)
      var cols = [
        c.id,
        c.name,
        c.company,
        c.email,
        c.phone,
        c.rank,
        c.status,
        c.nextFollowUp,
        rep ? rep.name : "",
        ch ? ch.name : "",
        c.memo,
        c.updatedAt,
      ]
      rows.push(cols.map(escapeCsvCell).join(","))
    })
    var csvWithBom = "\uFEFF" + rows.join("\r\n")
    var dateStamp = getTodayYMD().replace(/-/g, "")
    downloadFile(csvWithBom, "zohocrm-customers-" + dateStamp + ".csv", "text/csv;charset=utf-8;")
    showToast("CSVファイル（UTF-8 BOM付）を出力しました。")
  }

  function exportJson() {
    var payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      nextCustomerSeq: appState.nextCustomerSeq,
      channels: appState.channels,
      reps: appState.reps,
      customers: appState.customers,
    }
    var dateStamp = getTodayYMD().replace(/-/g, "")
    downloadFile(
      JSON.stringify(payload, null, 2),
      "zohocrm-backup-" + dateStamp + ".json",
      "application/json;charset=utf-8;",
    )
    showToast("JSONバックアップを保存しました。")
  }

  function handleJsonImportFile(file) {
    if (!file) return
    var reader = new FileReader()
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""))
        var normalized = normalizeState(parsed)
        if (!normalized) {
          showToast("JSONの形式が正しくありません（顧客データ配列が見つかりません）。")
          return
        }
        var ok = window.confirm(
          "バックアップファイルを読み込み、現在のデータを上書き復元しますか？\n" +
            "（復元対象: 顧客 " +
            normalized.customers.length +
            "件 / チャネル " +
            normalized.channels.length +
            "件 / 担当者 " +
            normalized.reps.length +
            "件）",
        )
        if (!ok) return
        appState = normalized
        resetUiSelections()
        saveState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました。")
      } catch (e) {
        showToast("JSONファイルの解析に失敗しました。ファイル内容を確認してください。")
      }
    }
    reader.readAsText(file, "UTF-8")
  }

  /* Event Handlers */
  function handleCustomerFormSubmit(form) {
    var name = form.querySelector("#cf-name").value.trim()
    var company = form.querySelector("#cf-company").value.trim()
    if (!name || !company) {
      showToast("顧客氏名と会社名は必須です。")
      return
    }

    var recordData = {
      name: name,
      company: company,
      email: form.querySelector("#cf-email").value.trim(),
      phone: form.querySelector("#cf-phone").value.trim(),
      rank: form.querySelector("#cf-rank").value,
      status: form.querySelector("#cf-status").value,
      nextFollowUp: form.querySelector("#cf-followup").value,
      repId: form.querySelector("#cf-rep").value,
      channelId: form.querySelector("#cf-channel").value,
      memo: form.querySelector("#cf-memo").value.trim(),
      updatedAt: formatDateTimeJP(new Date()),
    }

    if (uiState.editingCustomerId) {
      var target = findCustomer(uiState.editingCustomerId)
      if (target) {
        Object.assign(target, recordData)
        saveState()
        uiState.editingCustomerId = null
        switchTab("list")
        showToast("顧客「" + target.name + "」を更新しました。")
        return
      }
    }

    var newCustomer = Object.assign({ id: generateCustomerId() }, recordData)
    appState.customers.unshift(newCustomer)
    saveState()
    uiState.editingCustomerId = null
    switchTab("list")
    showToast("新規顧客「" + newCustomer.name + "」を登録しました。")
  }

  function handleChannelFormSubmit(form) {
    var name = form.querySelector("#ch-name").value.trim()
    var description = form.querySelector("#ch-desc").value.trim()
    if (!name) {
      showToast("チャネル名を入力してください。")
      return
    }

    if (uiState.editingChannelId) {
      var target = findChannel(uiState.editingChannelId)
      if (target) {
        target.name = name
        target.description = description
        uiState.editingChannelId = null
        saveState()
        renderAll()
        showToast("流入チャネル「" + name + "」を更新しました。")
        return
      }
    }

    appState.channels.push({
      id: generateMasterId("ch"),
      name: name,
      description: description,
    })
    saveState()
    renderAll()
    showToast("流入チャネル「" + name + "」を追加しました。")
  }

  function handleRepFormSubmit(form) {
    var name = form.querySelector("#rep-name").value.trim()
    var area = form.querySelector("#rep-area").value.trim()
    if (!name) {
      showToast("担当者氏名を入力してください。")
      return
    }

    if (uiState.editingRepId) {
      var target = findRep(uiState.editingRepId)
      if (target) {
        target.name = name
        target.area = area
        uiState.editingRepId = null
        saveState()
        renderAll()
        showToast("担当者「" + name + "」を更新しました。")
        return
      }
    }

    appState.reps.push({
      id: generateMasterId("rep"),
      name: name,
      area: area,
    })
    saveState()
    renderAll()
    showToast("担当者「" + name + "」を追加しました。")
  }

  function bindGlobalEvents() {
    var tabNav = document.getElementById("tab-nav")
    if (tabNav) {
      tabNav.addEventListener("click", function (e) {
        var btn = e.target.closest(".tab-btn")
        if (!btn) return
        var tab = btn.getAttribute("data-tab")
        if (tab) switchTab(tab)
      })
    }

    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-action]")
      if (!btn) return
      var action = btn.getAttribute("data-action")
      var id = btn.getAttribute("data-id")

      if (action === "connect-folder") {
        connectFolder()
      } else if (action === "reconnect-folder") {
        reconnectFolder()
      } else if (action === "disconnect-folder") {
        disconnectFolder()
      } else if (action === "go-data") {
        switchTab("data")
      } else if (action === "new-customer") {
        uiState.editingCustomerId = null
        switchTab("form")
      } else if (action === "edit-customer" && id) {
        uiState.editingCustomerId = id
        switchTab("form")
        window.scrollTo({ top: 0, behavior: "smooth" })
      } else if (action === "cancel-edit-customer") {
        uiState.editingCustomerId = null
        renderFormTab()
      } else if (action === "reset-customer-form") {
        uiState.editingCustomerId = null
        renderFormTab()
        showToast("入力フォームをクリアしました。")
      } else if (action === "delete-customer" && id) {
        var c = findCustomer(id)
        if (!c) return
        var ok = window.confirm(
          "顧客「" +
            c.name +
            "（" +
            (c.company || "会社名未設定") +
            "）」を削除しますか？\nこの操作は元に戻せません。",
        )
        if (!ok) return
        appState.customers = appState.customers.filter(function (item) {
          return item.id !== id
        })
        if (uiState.editingCustomerId === id) {
          uiState.editingCustomerId = null
        }
        saveState()
        renderAll()
        showToast("顧客「" + c.name + "」を削除しました。")
      } else if (action === "reset-filters") {
        uiState.filterSearch = ""
        uiState.filterRank = "all"
        uiState.filterStatus = "all"
        uiState.filterRep = "all"
        uiState.filterChannel = "all"
        uiState.filterOverdueOnly = false
        renderListTab()
      } else if (action === "chip-status") {
        uiState.filterOverdueOnly = false
        uiState.filterStatus = btn.getAttribute("data-status") || "all"
        renderListTab()
      } else if (action === "chip-overdue") {
        uiState.filterOverdueOnly = !uiState.filterOverdueOnly
        if (uiState.filterOverdueOnly) {
          uiState.filterStatus = "all"
        }
        renderListTab()
      } else if (action === "edit-channel" && id) {
        uiState.editingChannelId = id
        renderMasterTab()
      } else if (action === "cancel-edit-channel") {
        uiState.editingChannelId = null
        renderMasterTab()
      } else if (action === "delete-channel" && id) {
        var ch = findChannel(id)
        if (!ch) return
        var usedCh = appState.customers.filter(function (item) {
          return item.channelId === id
        }).length
        var okCh = window.confirm(
          "流入チャネル「" +
            ch.name +
            "」を削除しますか？" +
            (usedCh > 0
              ? "\n（現在 " + usedCh + " 件の顧客に設定されており、削除後は「未設定」になります）"
              : ""),
        )
        if (!okCh) return
        appState.channels = appState.channels.filter(function (item) {
          return item.id !== id
        })
        appState.customers.forEach(function (item) {
          if (item.channelId === id) item.channelId = ""
        })
        if (uiState.editingChannelId === id) uiState.editingChannelId = null
        if (uiState.filterChannel === id) uiState.filterChannel = "all"
        saveState()
        renderAll()
        showToast("流入チャネル「" + ch.name + "」を削除しました。")
      } else if (action === "edit-rep" && id) {
        uiState.editingRepId = id
        renderMasterTab()
      } else if (action === "cancel-edit-rep") {
        uiState.editingRepId = null
        renderMasterTab()
      } else if (action === "delete-rep" && id) {
        var rep = findRep(id)
        if (!rep) return
        var usedRep = appState.customers.filter(function (item) {
          return item.repId === id
        }).length
        var okRep = window.confirm(
          "担当者「" +
            rep.name +
            "」を削除しますか？" +
            (usedRep > 0
              ? "\n（現在 " +
                usedRep +
                " 件の顧客に割り当てられており、削除後は「未割当」になります）"
              : ""),
        )
        if (!okRep) return
        appState.reps = appState.reps.filter(function (item) {
          return item.id !== id
        })
        appState.customers.forEach(function (item) {
          if (item.repId === id) item.repId = ""
        })
        if (uiState.editingRepId === id) uiState.editingRepId = null
        if (uiState.filterRep === id) uiState.filterRep = "all"
        saveState()
        renderAll()
        showToast("担当者「" + rep.name + "」を削除しました。")
      } else if (action === "export-csv") {
        exportCsv()
      } else if (action === "export-json") {
        exportJson()
      } else if (action === "trigger-import-json") {
        var input = document.getElementById("json-import-input")
        if (input) {
          input.value = ""
          input.click()
        }
      } else if (action === "seed-sample") {
        var okSeed = window.confirm(
          "現在のデータを上書きして、サンプルデータ（顧客6件・流入チャネル4件・担当者3件）を再投入しますか？",
        )
        if (!okSeed) return
        appState = createSampleData()
        resetUiSelections()
        saveState()
        renderAll()
        showToast("サンプルデータを再投入しました。")
      } else if (action === "reset-all") {
        var okReset = window.confirm(
          "すべての顧客データ・流入チャネルマスタ・担当者マスタを初期化（0件）しますか？\n事前にJSONバックアップを保存しておくことをおすすめします。",
        )
        if (!okReset) return
        appState = createEmptyState()
        resetUiSelections()
        saveState()
        renderAll()
        showToast("全データを初期化（0件）しました。")
      }
    })

    document.addEventListener("input", function (e) {
      if (e.target && e.target.id === "filter-search") {
        uiState.filterSearch = e.target.value
        updateFilteredListOnly()
      }
    })

    document.addEventListener("change", function (e) {
      var target = e.target
      if (!target) return

      if (target.id === "filter-rank") {
        uiState.filterRank = target.value
        renderListTab()
      } else if (target.id === "filter-status") {
        uiState.filterStatus = target.value
        uiState.filterOverdueOnly = false
        renderListTab()
      } else if (target.id === "filter-rep") {
        uiState.filterRep = target.value
        renderListTab()
      } else if (target.id === "filter-channel") {
        uiState.filterChannel = target.value
        renderListTab()
      } else if (target.getAttribute("data-action") === "quick-status") {
        var cid = target.getAttribute("data-id")
        var cust = findCustomer(cid)
        if (!cust) return
        cust.status = target.value
        cust.updatedAt = formatDateTimeJP(new Date())
        saveState()
        renderListTab()
        showToast("「" + cust.name + "」のステータスを「" + cust.status + "」に変更しました。")
      } else if (target.id === "json-import-input") {
        if (target.files && target.files[0]) {
          handleJsonImportFile(target.files[0])
        }
      }
    })

    document.addEventListener("submit", function (e) {
      var form = e.target
      if (!form) return
      if (form.id === "customer-form") {
        e.preventDefault()
        handleCustomerFormSubmit(form)
      } else if (form.id === "channel-form") {
        e.preventDefault()
        handleChannelFormSubmit(form)
      } else if (form.id === "rep-form") {
        e.preventDefault()
        handleRepFormSubmit(form)
      }
    })
  }

  /* Boot */
  bindGlobalEvents()
  renderAll()
  initFolderStatus()
})()
