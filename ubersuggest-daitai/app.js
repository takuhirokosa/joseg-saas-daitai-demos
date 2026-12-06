;(function () {
  "use strict"

  var STORAGE_KEY = "ubersuggest_daitai_seo_v1"
  var DATA_FILE_NAME = "ubersuggest-daitai-data.json"
  var FS_DB_NAME = "ubersuggest_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var currentTab = "list"
  var editingRecordId = null
  var editingStatusId = null
  var editingIntentId = null

  var filters = {
    query: "",
    statusId: "all",
    intentId: "all",
    sdBand: "all",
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

  function sanitizeHex(hex, fallback) {
    var val = String(hex || "").trim()
    return /^#[0-9a-fA-F]{6}$/.test(val) ? val.toLowerCase() : fallback
  }

  function showToast(msg) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(function () {
      el.classList.add("hidden")
    }, 3200)
  }

  function createSampleData() {
    var now = nowIso()
    return {
      version: 1,
      statuses: [
        { id: "st-audit", name: "調査・構成見直し", color: "#0369a1", isDone: false },
        { id: "st-rewrite", name: "リライト予定", color: "#b45309", isDone: false },
        { id: "st-working", name: "サイト改善中", color: "#0f766e", isDone: false },
        { id: "st-verify", name: "順位検証待ち", color: "#7c3aed", isDone: false },
        { id: "st-top10", name: "TOP10維持・完了", color: "#15803d", isDone: true },
        { id: "st-hold", name: "保留・見送り", color: "#64748b", isDone: true },
      ],
      intents: [
        {
          id: "int-buy",
          name: "申込・購入（Buy）",
          color: "#b91c1c",
          description: "問い合わせ・見積・予約に直結する高CVキーワード",
        },
        {
          id: "int-commercial",
          name: "比較検討（Commercial）",
          color: "#b45309",
          description: "相場・選び方・比較など検討段階のキーワード",
        },
        {
          id: "int-local",
          name: "地域・指名（Local）",
          color: "#0f766e",
          description: "エリア名＋業種など地域集客向けキーワード",
        },
        {
          id: "int-know",
          name: "情報収集（Know）",
          color: "#0369a1",
          description: "ノウハウ・基礎知識など潜在層向けキーワード",
        },
      ],
      records: [
        {
          id: "KW-001",
          keyword: "名古屋 注文住宅 断熱等級6",
          company: "株式会社あおぞら工務店",
          targetUrl: "https://aozora-koumuten.example/column/insulation-grade6",
          intentId: "int-commercial",
          statusId: "st-working",
          assignee: "佐藤",
          currentRank: 7,
          prevRank: 11,
          volume: 1900,
          sd: 34,
          cpc: 620,
          priority: "高",
          dueDate: todayIso(3),
          taskMemo:
            "施工事例写真とUA値実測表を追記済み。次はトップページからの内部リンクを2本追加し、タイトルに『補助金対応』を入れる。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "KW-002",
          keyword: "栄 腰痛 整体 口コミ",
          company: "さくら整体院",
          targetUrl: "https://sakura-seitai.example/yotsu-sakae",
          intentId: "int-local",
          statusId: "st-top10",
          assignee: "鈴木",
          currentRank: 4,
          prevRank: 5,
          volume: 1300,
          sd: 28,
          cpc: 450,
          priority: "中",
          dueDate: todayIso(10),
          taskMemo:
            "Googleビジネスプロフィールと施術者の顔写真・国家資格情報を統一。スマホ表示の予約ボタン位置を上部に固定済み。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "KW-003",
          keyword: "業務用 冷凍惣菜 小ロット 仕入れ",
          company: "有限会社みどり食品",
          targetUrl: "https://midori-foods.example/b2b/small-lot",
          intentId: "int-buy",
          statusId: "st-rewrite",
          assignee: "高橋",
          currentRank: 12,
          prevRank: 18,
          volume: 880,
          sd: 22,
          cpc: 510,
          priority: "高",
          dueDate: todayIso(-1),
          taskMemo:
            "2ページ目上位まで上昇。最小ロット数・送料表・無料サンプル請求FAQをH2見出しで追加し、1ページ目入りを狙う。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "KW-004",
          keyword: "東海 倉庫 保管 料金 相場",
          company: "株式会社わかば物流",
          targetUrl: "https://wakaba-logi.example/price/warehouse",
          intentId: "int-commercial",
          statusId: "st-verify",
          assignee: "鈴木",
          currentRank: 9,
          prevRank: 9,
          volume: 1600,
          sd: 41,
          cpc: 780,
          priority: "中",
          dueDate: todayIso(4),
          taskMemo:
            "パレット単価・坪単価の比較表を実装し、LCP速度を3.4秒→1.6秒に改善済み。Search Consoleのインデックス再登録後の順位推移を観察中。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "KW-005",
          keyword: "マウスピース矯正 費用 分割",
          company: "ひまわり歯科クリニック",
          targetUrl: "https://himawari-dental.example/mouthpiece-cost",
          intentId: "int-know",
          statusId: "st-audit",
          assignee: "佐藤",
          currentRank: 19,
          prevRank: 24,
          volume: 6600,
          sd: 68,
          cpc: 920,
          priority: "高",
          dueDate: todayIso(2),
          taskMemo:
            "競合が強く難易度高め。デンタルローン月額シミュレーション表と医療費控除の具体例を追加し、監修歯科医師プロフィールを構造化データ化。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "KW-006",
          keyword: "中小企業 創業融資 事業計画書 書き方",
          company: "株式会社カエデ税理士法人",
          targetUrl: "https://kaede-tax.example/guide/startup-loan",
          intentId: "int-know",
          statusId: "st-top10",
          assignee: "高橋",
          currentRank: 3,
          prevRank: 6,
          volume: 3200,
          sd: 47,
          cpc: 540,
          priority: "低",
          dueDate: todayIso(14),
          taskMemo:
            "記入例PDFダウンロード導線を追加後、滞在時間と問い合わせ率が改善。四半期ごとに公庫の最新金利情報へ更新する。",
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
        { id: "st-audit", name: "調査中", color: "#0369a1", isDone: false },
        { id: "st-working", name: "改善中", color: "#0f766e", isDone: false },
        { id: "st-top10", name: "完了", color: "#15803d", isDone: true },
      ],
      intents: [
        {
          id: "int-general",
          name: "一般キーワード",
          color: "#0f766e",
          description: "標準の検索意図カテゴリ",
        },
      ],
      records: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSampleData()
    var statuses =
      Array.isArray(raw.statuses) && raw.statuses.length > 0
        ? raw.statuses
        : createSampleData().statuses
    var intents =
      Array.isArray(raw.intents) && raw.intents.length > 0
        ? raw.intents
        : createSampleData().intents
    var records = Array.isArray(raw.records) ? raw.records : []
    return {
      version: 1,
      statuses: statuses.map(function (s, idx) {
        return {
          id: String(s.id || "st-" + (idx + 1)),
          name: String(s.name || "未設定"),
          color: sanitizeHex(s.color, "#0f766e"),
          isDone: Boolean(s.isDone),
        }
      }),
      intents: intents.map(function (it, idx) {
        return {
          id: String(it.id || "int-" + (idx + 1)),
          name: String(it.name || "未設定"),
          color: sanitizeHex(it.color, "#0369a1"),
          description: String(it.description || ""),
        }
      }),
      records: records.map(function (r, idx) {
        return {
          id: String(r.id || "KW-" + String(idx + 1).padStart(3, "0")),
          keyword: String(r.keyword || ""),
          company: String(r.company || ""),
          targetUrl: String(r.targetUrl || ""),
          intentId: String(r.intentId || intents[0].id),
          statusId: String(r.statusId || statuses[0].id),
          assignee: String(r.assignee || ""),
          currentRank: Math.max(0, Number(r.currentRank) || 0),
          prevRank: Math.max(0, Number(r.prevRank) || 0),
          volume: Math.max(0, Number(r.volume) || 0),
          sd: Math.min(100, Math.max(0, Number(r.sd) || 0)),
          cpc: Math.max(0, Number(r.cpc) || 0),
          priority: r.priority === "高" || r.priority === "低" ? r.priority : "中",
          dueDate: String(r.dueDate || ""),
          taskMemo: String(r.taskMemo || ""),
          createdAt: String(r.createdAt || nowIso()),
          updatedAt: String(r.updatedAt || nowIso()),
        }
      }),
    }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        var initial = createSampleData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
        return initial
      }
      return normalizeState(JSON.parse(raw))
    } catch (e) {
      return createSampleData()
    }
  }

  var state = loadState()

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      // ignore quota errors
    }
  }

  // IndexedDB for File System Access API directory handle
  function openHandleDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB not available"))
        return
      }
      var req = indexedDB.open(FS_DB_NAME, 1)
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

  function saveDirHandleToDb(handle) {
    return openHandleDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).put(handle, FS_KEY)
        tx.oncomplete = function () {
          resolve()
        }
        tx.onerror = function () {
          reject(tx.error)
        }
      })
    })
  }

  function loadDirHandleFromDb() {
    return openHandleDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(FS_STORE_NAME, "readonly")
        var req = tx.objectStore(FS_STORE_NAME).get(FS_KEY)
        req.onsuccess = function () {
          resolve(req.result || null)
        }
        req.onerror = function () {
          reject(req.error)
        }
      })
    })
  }

  function clearDirHandleFromDb() {
    return openHandleDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_KEY)
        tx.oncomplete = function () {
          resolve()
        }
        tx.onerror = function () {
          reject(tx.error)
        }
      })
    })
  }

  function writeStateToFolder() {
    if (!fsState.dirHandle) return Promise.resolve()
    var snapshot = JSON.stringify(state, null, 2)
    fsWriteChain = fsWriteChain
      .then(function () {
        return fsState.dirHandle.getFileHandle(DATA_FILE_NAME, { create: true })
      })
      .then(function (fileHandle) {
        return fileHandle.createWritable()
      })
      .then(function (writable) {
        return writable.write(snapshot).then(function () {
          return writable.close()
        })
      })
      .then(function () {
        fsState.lastSavedAt = formatTimeHMS(new Date())
        fsState.error = ""
        renderStorageBar()
      })
      .catch(function (err) {
        fsState.error = "フォルダ保存失敗：" + (err && err.message ? err.message : "権限エラー")
        renderStorageBar()
      })
    return fsWriteChain
  }

  function persistState() {
    saveToLocalStorage()
    if (fsState.dirHandle) {
      writeStateToFolder()
    }
  }

  function connectFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に対応していません（PC版Chrome／Edge推奨）")
      return
    }
    window
      .showDirectoryPicker({ mode: "readwrite" })
      .then(function (handle) {
        fsState.dirHandle = handle
        fsState.savedHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        fsState.error = ""
        return saveDirHandleToDb(handle)
          .catch(function () {})
          .then(function () {
            return handle.getFileHandle(DATA_FILE_NAME).then(
              function (existingFile) {
                return existingFile.getFile().then(function (f) {
                  return f.text().then(function (txt) {
                    if (
                      txt &&
                      window.confirm(
                        "フォルダ内に既存の " +
                          DATA_FILE_NAME +
                          " が見つかりました。フォルダのデータを読み込みますか？（キャンセルで現在のデータを上書き保存します）",
                      )
                    ) {
                      state = normalizeState(JSON.parse(txt))
                      saveToLocalStorage()
                      showToast("PCフォルダからデータを読み込みました")
                    } else {
                      return writeStateToFolder()
                    }
                  })
                })
              },
              function () {
                return writeStateToFolder()
              },
            )
          })
      })
      .then(function () {
        renderAll()
        showToast("PCフォルダ「" + fsState.folderName + "」へ自動保存を接続しました")
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダ接続をキャンセルまたは失敗しました")
      })
  }

  function reconnectFolder() {
    if (!fsState.savedHandle) return
    fsState.savedHandle
      .requestPermission({ mode: "readwrite" })
      .then(function (perm) {
        if (perm === "granted") {
          fsState.dirHandle = fsState.savedHandle
          fsState.folderName = fsState.savedHandle.name || "選択フォルダ"
          fsState.error = ""
          return writeStateToFolder().then(function () {
            renderAll()
            showToast("PCフォルダ「" + fsState.folderName + "」に再接続しました")
          })
        } else {
          showToast("フォルダへの書き込み権限が許可されませんでした")
        }
      })
      .catch(function () {
        showToast("再接続に失敗しました。もう一度フォルダを選択してください")
      })
  }

  function disconnectFolder() {
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    clearDirHandleFromDb()
      .catch(function () {})
      .then(function () {
        renderAll()
        showToast("PCフォルダ自動保存を解除しました（ブラウザ内保存は継続）")
      })
  }

  function initFolderHandle() {
    if (!fsState.supported) {
      renderStorageBar()
      return
    }
    loadDirHandleFromDb()
      .then(function (handle) {
        if (!handle) {
          renderStorageBar()
          return
        }
        fsState.savedHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        if (typeof handle.queryPermission === "function") {
          return handle.queryPermission({ mode: "readwrite" }).then(function (perm) {
            if (perm === "granted") {
              fsState.dirHandle = handle
              return writeStateToFolder()
            }
            renderStorageBar()
          })
        }
        renderStorageBar()
      })
      .catch(function () {
        renderStorageBar()
      })
  }

  function getStatusById(id) {
    return (
      state.statuses.find(function (s) {
        return s.id === id
      }) || state.statuses[0]
    )
  }

  function getIntentById(id) {
    return (
      state.intents.find(function (it) {
        return it.id === id
      }) || state.intents[0]
    )
  }

  function sdColor(sd) {
    if (sd <= 30) return "#15803d"
    if (sd <= 60) return "#b45309"
    return "#b91c1c"
  }

  function sdLabel(sd) {
    if (sd <= 30) return "低（狙い目）"
    if (sd <= 60) return "中（標準）"
    return "高（激戦）"
  }

  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")

    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusHtml =
        "📁 <strong>PCフォルダ自動保存中：</strong>「" +
        escapeHtml(fsState.folderName) +
        "」/" +
        escapeHtml(DATA_FILE_NAME) +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" id="btn-bar-disconnect">フォルダ連携を解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "⚠️ 前回のPCフォルダ「" +
        escapeHtml(fsState.folderName) +
        "」への再接続が必要です（現在はブラウザ内localStorageに保存中）"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-warning" id="btn-bar-reconnect">フォルダへ再接続</button>' +
        '<button type="button" class="btn btn-sm" id="btn-bar-connect">別のフォルダを選択</button>'
    } else if (fsState.supported) {
      statusHtml = "💾 保存先：ブラウザ内（localStorage）に自動保存中"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-secondary" id="btn-bar-connect">📁 PCフォルダ自動保存を接続</button>'
    } else {
      statusHtml =
        "💾 保存先：ブラウザ内（localStorage）に自動保存中（PCフォルダ自動保存はPC版Chrome／Edge対応）"
    }

    if (fsState.error) {
      statusHtml += ' <span class="overdue-text">(' + escapeHtml(fsState.error) + ")</span>"
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status-text">' +
      statusHtml +
      "</div>" +
      (actionsHtml ? '<div class="storage-actions">' + actionsHtml + "</div>" : "") +
      "</div>"

    var btnConnect = document.getElementById("btn-bar-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectFolder)
    var btnReconnect = document.getElementById("btn-bar-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectFolder)
    var btnDisconnect = document.getElementById("btn-bar-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectFolder)
  }

  function getFilteredRecords() {
    var q = filters.query.trim().toLowerCase()
    var list = state.records.filter(function (r) {
      if (filters.statusId !== "all" && r.statusId !== filters.statusId) return false
      if (filters.intentId !== "all" && r.intentId !== filters.intentId) return false
      if (filters.sdBand === "low" && r.sd > 30) return false
      if (filters.sdBand === "mid" && (r.sd <= 30 || r.sd > 60)) return false
      if (filters.sdBand === "high" && r.sd <= 60) return false
      if (q) {
        var hay = (
          r.keyword +
          " " +
          r.company +
          " " +
          r.targetUrl +
          " " +
          r.assignee +
          " " +
          r.taskMemo
        ).toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })

    list.sort(function (a, b) {
      if (filters.sortBy === "rank_asc") {
        var ra = a.currentRank > 0 ? a.currentRank : 999
        var rb = b.currentRank > 0 ? b.currentRank : 999
        return ra - rb
      }
      if (filters.sortBy === "volume_desc") {
        return b.volume - a.volume
      }
      if (filters.sortBy === "sd_asc") {
        return a.sd - b.sd
      }
      return String(b.updatedAt).localeCompare(String(a.updatedAt))
    })
    return list
  }

  function renderListTab() {
    var total = state.records.length
    var top10Count = state.records.filter(function (r) {
      return r.currentRank >= 1 && r.currentRank <= 10
    }).length
    var avgVolume = total
      ? Math.round(
          state.records.reduce(function (sum, r) {
            return sum + (Number(r.volume) || 0)
          }, 0) / total,
        )
      : 0
    var openTasks = state.records.filter(function (r) {
      var st = getStatusById(r.statusId)
      return !st || !st.isDone
    }).length

    var filtered = getFilteredRecords()
    var today = todayIso(0)

    var statusOptions =
      '<option value="all">すべて</option>' +
      state.statuses
        .map(function (s) {
          return (
            '<option value="' +
            escapeHtml(s.id) +
            '"' +
            (filters.statusId === s.id ? " selected" : "") +
            ">" +
            escapeHtml(s.name) +
            "</option>"
          )
        })
        .join("")

    var intentOptions =
      '<option value="all">すべて</option>' +
      state.intents
        .map(function (it) {
          return (
            '<option value="' +
            escapeHtml(it.id) +
            '"' +
            (filters.intentId === it.id ? " selected" : "") +
            ">" +
            escapeHtml(it.name) +
            "</option>"
          )
        })
        .join("")

    var chipsHtml =
      '<button type="button" class="chip-btn' +
      (filters.statusId === "all" ? " active" : "") +
      '" data-chip-status="all">すべて (' +
      total +
      ")</button>" +
      state.statuses
        .map(function (s) {
          var cnt = state.records.filter(function (r) {
            return r.statusId === s.id
          }).length
          return (
            '<button type="button" class="chip-btn' +
            (filters.statusId === s.id ? " active" : "") +
            '" data-chip-status="' +
            escapeHtml(s.id) +
            '">' +
            escapeHtml(s.name) +
            " (" +
            cnt +
            ")</button>"
          )
        })
        .join("")

    var cardsHtml = ""
    if (filtered.length === 0) {
      cardsHtml =
        '<div class="empty-state">' +
        "<p>条件に一致するキーワードがありません。</p>" +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-empty-add">＋ 新規キーワードを登録</button>' +
        "</div>"
    } else {
      cardsHtml = filtered
        .map(function (r) {
          var st = getStatusById(r.statusId)
          var it = getIntentById(r.intentId)
          var rankText = r.currentRank > 0 ? r.currentRank + "位" : "圏外"
          var diffHtml = ""
          if (r.currentRank > 0 && r.prevRank > 0) {
            var diff = r.prevRank - r.currentRank
            if (diff > 0) {
              diffHtml = '<span class="rank-up">▲' + diff + "</span>"
            } else if (diff < 0) {
              diffHtml = '<span class="rank-down">▼' + Math.abs(diff) + "</span>"
            } else {
              diffHtml = '<span class="rank-flat">→0</span>'
            }
          }
          var pClass =
            r.priority === "高"
              ? "badge-priority-high"
              : r.priority === "低"
                ? "badge-priority-low"
                : "badge-priority-mid"
          var isOverdue = r.dueDate && r.dueDate < today && st && !st.isDone

          var quickStatusOptions = state.statuses
            .map(function (s) {
              return (
                '<option value="' +
                escapeHtml(s.id) +
                '"' +
                (s.id === r.statusId ? " selected" : "") +
                ">" +
                escapeHtml(s.name) +
                "</option>"
              )
            })
            .join("")

          return (
            '<article class="record-card" style="border-left-color:' +
            escapeHtml(st ? st.color : "#0f766e") +
            '">' +
            '<div class="record-top">' +
            '<div class="record-title-wrap">' +
            '<div class="record-badges">' +
            '<span class="badge" style="background:' +
            escapeHtml(st ? st.color : "#0f766e") +
            ';color:#fff;border-color:transparent;">' +
            escapeHtml(st ? st.name : "未設定") +
            "</span>" +
            '<span class="badge">' +
            escapeHtml(it ? it.name : "一般") +
            "</span>" +
            '<span class="badge ' +
            pClass +
            '">優先度：' +
            escapeHtml(r.priority) +
            "</span>" +
            "</div>" +
            '<h3 class="record-kw">' +
            escapeHtml(r.keyword) +
            "</h3>" +
            '<div class="record-sub">' +
            escapeHtml(r.company) +
            (r.targetUrl ? " ／ " + escapeHtml(r.targetUrl) : "") +
            "</div>" +
            "</div>" +
            '<div class="btn-row">' +
            '<select class="quick-status-select" data-quick-status="' +
            escapeHtml(r.id) +
            '" aria-label="ステータス変更">' +
            quickStatusOptions +
            "</select>" +
            "</div>" +
            "</div>" +
            '<div class="record-meta">' +
            '<div class="meta-box">' +
            '<div class="meta-label">現在順位（前回比）</div>' +
            '<div class="meta-val">' +
            escapeHtml(rankText) +
            diffHtml +
            "</div>" +
            "</div>" +
            '<div class="meta-box">' +
            '<div class="meta-label">月間検索ボリューム</div>' +
            '<div class="meta-val">' +
            Number(r.volume || 0).toLocaleString("ja-JP") +
            "</div>" +
            "</div>" +
            '<div class="meta-box">' +
            '<div class="meta-label">SEO難易度（SD）</div>' +
            '<div class="meta-val">' +
            escapeHtml(String(r.sd)) +
            " / 100（" +
            escapeHtml(sdLabel(r.sd)) +
            "）</div>" +
            '<div class="sd-bar-track"><div class="sd-bar-fill" style="width:' +
            escapeHtml(String(r.sd)) +
            "%;background:" +
            escapeHtml(sdColor(r.sd)) +
            ';"></div></div>' +
            "</div>" +
            '<div class="meta-box">' +
            '<div class="meta-label">想定CPC</div>' +
            '<div class="meta-val">¥' +
            Number(r.cpc || 0).toLocaleString("ja-JP") +
            "</div>" +
            "</div>" +
            "</div>" +
            (r.taskMemo
              ? '<div class="record-memo"><strong>🛠 サイト改善タスク：</strong>' +
                escapeHtml(r.taskMemo) +
                "</div>"
              : "") +
            '<div class="record-footer">' +
            '<div class="record-info-line">' +
            "<span>担当：" +
            escapeHtml(r.assignee || "未設定") +
            "</span>" +
            '<span class="' +
            (isOverdue ? "overdue-text" : "") +
            '">期限：' +
            escapeHtml(r.dueDate || "未設定") +
            (isOverdue ? "（期限超過）" : "") +
            "</span>" +
            "</div>" +
            '<div class="btn-row">' +
            '<button type="button" class="btn btn-sm btn-secondary" data-edit-id="' +
            escapeHtml(r.id) +
            '">✏️ 編集</button>' +
            '<button type="button" class="btn btn-sm" data-dup-id="' +
            escapeHtml(r.id) +
            '">📋 複製</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-del-id="' +
            escapeHtml(r.id) +
            '">🗑 削除</button>' +
            "</div>" +
            "</div>" +
            "</article>"
          )
        })
        .join("")
    }

    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">管理キーワード数</div><div class="kpi-value is-primary">' +
      total +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">TOP10入り（1〜10位）</div><div class="kpi-value is-success">' +
      top10Count +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">平均月間ボリューム</div><div class="kpi-value">' +
      avgVolume.toLocaleString("ja-JP") +
      "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">未完了の改善タスク</div><div class="kpi-value is-warning">' +
      openTasks +
      "件</div></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">キーワード検索・絞り込み</h2><p class="card-subtitle">キーワード・企業名・URL・改善メモから横断検索できます</p></div>' +
      '<button type="button" class="btn btn-sm" id="btn-filter-clear">条件をクリア</button>' +
      "</div>" +
      '<div class="filter-grid">' +
      '<div class="field-group"><label class="field-label" for="f-query">キーワード検索</label><input type="text" id="f-query" value="' +
      escapeHtml(filters.query) +
      '" placeholder="例：名古屋、断熱、工務店..." /></div>' +
      '<div class="field-group"><label class="field-label" for="f-intent">検索意図</label><select id="f-intent">' +
      intentOptions +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="f-sd">SEO難易度（SD）</label><select id="f-sd">' +
      '<option value="all"' +
      (filters.sdBand === "all" ? " selected" : "") +
      ">すべて</option>" +
      '<option value="low"' +
      (filters.sdBand === "low" ? " selected" : "") +
      ">低（0〜30：狙い目）</option>" +
      '<option value="mid"' +
      (filters.sdBand === "mid" ? " selected" : "") +
      ">中（31〜60：標準）</option>" +
      '<option value="high"' +
      (filters.sdBand === "high" ? " selected" : "") +
      ">高（61〜100：激戦）</option>" +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="f-sort">並び替え</label><select id="f-sort">' +
      '<option value="updated_desc"' +
      (filters.sortBy === "updated_desc" ? " selected" : "") +
      ">更新が新しい順</option>" +
      '<option value="rank_asc"' +
      (filters.sortBy === "rank_asc" ? " selected" : "") +
      ">順位が良い順</option>" +
      '<option value="volume_desc"' +
      (filters.sortBy === "volume_desc" ? " selected" : "") +
      ">検索ボリューム多い順</option>" +
      '<option value="sd_asc"' +
      (filters.sortBy === "sd_asc" ? " selected" : "") +
      ">SEO難易度が低い順</option>" +
      "</select></div>" +
      "</div>" +
      '<div class="status-chips">' +
      chipsHtml +
      "</div>" +
      "</div>" +
      '<div class="record-list">' +
      cardsHtml +
      "</div>"

    var fQuery = document.getElementById("f-query")
    if (fQuery) {
      fQuery.addEventListener("input", function () {
        filters.query = fQuery.value
        renderListTab()
      })
    }
    var fIntent = document.getElementById("f-intent")
    if (fIntent) {
      fIntent.addEventListener("change", function () {
        filters.intentId = fIntent.value
        renderListTab()
      })
    }
    var fSd = document.getElementById("f-sd")
    if (fSd) {
      fSd.addEventListener("change", function () {
        filters.sdBand = fSd.value
        renderListTab()
      })
    }
    var fSort = document.getElementById("f-sort")
    if (fSort) {
      fSort.addEventListener("change", function () {
        filters.sortBy = fSort.value
        renderListTab()
      })
    }
    var btnClear = document.getElementById("btn-filter-clear")
    if (btnClear) {
      btnClear.addEventListener("click", function () {
        filters = {
          query: "",
          statusId: "all",
          intentId: "all",
          sdBand: "all",
          sortBy: "updated_desc",
        }
        renderListTab()
      })
    }
    var btnEmptyAdd = document.getElementById("btn-empty-add")
    if (btnEmptyAdd) {
      btnEmptyAdd.addEventListener("click", function () {
        editingRecordId = null
        switchTab("form")
      })
    }

    container.querySelectorAll("[data-chip-status]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filters.statusId = btn.getAttribute("data-chip-status")
        renderListTab()
      })
    })

    container.querySelectorAll("[data-quick-status]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var id = sel.getAttribute("data-quick-status")
        var rec = state.records.find(function (r) {
          return r.id === id
        })
        if (!rec) return
        rec.statusId = sel.value
        rec.updatedAt = nowIso()
        persistState()
        renderListTab()
        showToast("ステータスを更新しました")
      })
    })

    container.querySelectorAll("[data-edit-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingRecordId = btn.getAttribute("data-edit-id")
        switchTab("form")
      })
    })

    container.querySelectorAll("[data-dup-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-dup-id")
        var orig = state.records.find(function (r) {
          return r.id === id
        })
        if (!orig) return
        var copy = Object.assign({}, orig, {
          id: makeId("KW"),
          keyword: orig.keyword + "（複製）",
          createdAt: nowIso(),
          updatedAt: nowIso(),
        })
        state.records.unshift(copy)
        persistState()
        renderListTab()
        showToast("キーワードを複製しました")
      })
    })

    container.querySelectorAll("[data-del-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-del-id")
        var rec = state.records.find(function (r) {
          return r.id === id
        })
        if (!rec) return
        if (!window.confirm("「" + rec.keyword + "」を削除しますか？")) return
        state.records = state.records.filter(function (r) {
          return r.id !== id
        })
        persistState()
        renderListTab()
        showToast("キーワードを削除しました")
      })
    })
  }

  function renderFormTab() {
    var rec = editingRecordId
      ? state.records.find(function (r) {
          return r.id === editingRecordId
        })
      : null

    var statusOpts = state.statuses
      .map(function (s) {
        var sel = rec ? rec.statusId === s.id : false
        return (
          '<option value="' +
          escapeHtml(s.id) +
          '"' +
          (sel ? " selected" : "") +
          ">" +
          escapeHtml(s.name) +
          "</option>"
        )
      })
      .join("")

    var intentOpts = state.intents
      .map(function (it) {
        var sel = rec ? rec.intentId === it.id : false
        return (
          '<option value="' +
          escapeHtml(it.id) +
          '"' +
          (sel ? " selected" : "") +
          ">" +
          escapeHtml(it.name) +
          "</option>"
        )
      })
      .join("")

    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">' +
      (rec ? "キーワード・改善タスクを編集" : "新規キーワード・改善タスク登録") +
      '</h2><p class="card-subtitle">対策キーワードの指標（順位・ボリューム・SD・CPC）と改善タスクを記録します</p></div>' +
      "</div>" +
      (rec
        ? '<div class="edit-banner"><span>編集中：<strong>' +
          escapeHtml(rec.keyword) +
          '</strong></span><button type="button" class="btn btn-sm" id="btn-cancel-edit">新規登録に切替</button></div>'
        : "") +
      '<form id="kw-form">' +
      '<div class="form-grid">' +
      '<div class="field-group"><label class="field-label" for="in-keyword">対策キーワード *</label><input type="text" id="in-keyword" required value="' +
      escapeHtml(rec ? rec.keyword : "") +
      '" placeholder="例：名古屋 注文住宅 断熱等級6" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-company">企業・サイト名 *</label><input type="text" id="in-company" required value="' +
      escapeHtml(rec ? rec.company : "") +
      '" placeholder="例：株式会社あおぞら工務店" /></div>' +
      '<div class="field-group full-span"><label class="field-label" for="in-url">対策ページURL</label><input type="url" id="in-url" value="' +
      escapeHtml(rec ? rec.targetUrl : "") +
      '" placeholder="https://example.com/column/seo-guide" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-intent">検索意図カテゴリ</label><select id="in-intent">' +
      intentOpts +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="in-status">対策ステータス</label><select id="in-status">' +
      statusOpts +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="in-rank">現在順位（0で圏外）</label><input type="number" id="in-rank" min="0" max="200" value="' +
      escapeHtml(rec ? String(rec.currentRank) : "0") +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-prev-rank">前回順位（0で圏外）</label><input type="number" id="in-prev-rank" min="0" max="200" value="' +
      escapeHtml(rec ? String(rec.prevRank) : "0") +
      '" /></div>' +
      "</div>" +
      '<div class="form-grid-3" style="margin-top:12px;">' +
      '<div class="field-group"><label class="field-label" for="in-volume">月間検索ボリューム</label><input type="number" id="in-volume" min="0" step="10" value="' +
      escapeHtml(rec ? String(rec.volume) : "1000") +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-sd">SEO難易度 SD（0〜100）</label><input type="number" id="in-sd" min="0" max="100" value="' +
      escapeHtml(rec ? String(rec.sd) : "35") +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-cpc">想定CPC（円）</label><input type="number" id="in-cpc" min="0" step="10" value="' +
      escapeHtml(rec ? String(rec.cpc) : "300") +
      '" /></div>' +
      "</div>" +
      '<div class="form-grid-3" style="margin-top:12px;">' +
      '<div class="field-group"><label class="field-label" for="in-priority">優先度</label><select id="in-priority">' +
      '<option value="高"' +
      (rec && rec.priority === "高" ? " selected" : "") +
      ">高</option>" +
      '<option value="中"' +
      (!rec || rec.priority === "中" ? " selected" : "") +
      ">中</option>" +
      '<option value="低"' +
      (rec && rec.priority === "低" ? " selected" : "") +
      ">低</option>" +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="in-assignee">担当者</label><input type="text" id="in-assignee" value="' +
      escapeHtml(rec ? rec.assignee : "") +
      '" placeholder="例：佐藤" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-due">改善期限</label><input type="date" id="in-due" value="' +
      escapeHtml(rec ? rec.dueDate : todayIso(7)) +
      '" /></div>' +
      "</div>" +
      '<div class="field-group" style="margin-top:12px;"><label class="field-label" for="in-memo">サイト改善タスク・メモ</label><textarea id="in-memo" placeholder="例：タイトル修正、H2見出し追記、内部リンク追加、表示速度改善など">' +
      escapeHtml(rec ? rec.taskMemo : "") +
      "</textarea></div>" +
      '<div class="btn-row" style="margin-top:16px;">' +
      '<button type="submit" class="btn btn-primary">' +
      (rec ? "💾 更新を保存する" : "💾 キーワードを登録する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-back-list">一覧へ戻る</button>' +
      "</div>" +
      "</form>" +
      "</div>"

    var btnCancel = document.getElementById("btn-cancel-edit")
    if (btnCancel) {
      btnCancel.addEventListener("click", function () {
        editingRecordId = null
        renderFormTab()
      })
    }
    var btnBack = document.getElementById("btn-back-list")
    if (btnBack) {
      btnBack.addEventListener("click", function () {
        editingRecordId = null
        switchTab("list")
      })
    }
    var form = document.getElementById("kw-form")
    form.addEventListener("submit", function (e) {
      e.preventDefault()
      var kw = document.getElementById("in-keyword").value.trim()
      var company = document.getElementById("in-company").value.trim()
      if (!kw || !company) {
        showToast("対策キーワードと企業・サイト名は必須です")
        return
      }
      var payload = {
        keyword: kw,
        company: company,
        targetUrl: document.getElementById("in-url").value.trim(),
        intentId: document.getElementById("in-intent").value,
        statusId: document.getElementById("in-status").value,
        currentRank: Math.max(0, Number(document.getElementById("in-rank").value) || 0),
        prevRank: Math.max(0, Number(document.getElementById("in-prev-rank").value) || 0),
        volume: Math.max(0, Number(document.getElementById("in-volume").value) || 0),
        sd: Math.min(100, Math.max(0, Number(document.getElementById("in-sd").value) || 0)),
        cpc: Math.max(0, Number(document.getElementById("in-cpc").value) || 0),
        priority: document.getElementById("in-priority").value,
        assignee: document.getElementById("in-assignee").value.trim(),
        dueDate: document.getElementById("in-due").value,
        taskMemo: document.getElementById("in-memo").value.trim(),
        updatedAt: nowIso(),
      }

      if (rec) {
        Object.assign(rec, payload)
        showToast("キーワードを更新しました")
      } else {
        state.records.unshift(
          Object.assign(
            {
              id: makeId("KW"),
              createdAt: nowIso(),
            },
            payload,
          ),
        )
        showToast("新規キーワードを登録しました")
      }
      editingRecordId = null
      persistState()
      switchTab("list")
    })
  }

  function renderMasterTab() {
    var editSt = editingStatusId
      ? state.statuses.find(function (s) {
          return s.id === editingStatusId
        })
      : null
    var editInt = editingIntentId
      ? state.intents.find(function (it) {
          return it.id === editingIntentId
        })
      : null

    var statusListHtml = state.statuses
      .map(function (s) {
        return (
          '<div class="master-item">' +
          '<div class="master-item-main">' +
          '<span class="master-swatch" style="background:' +
          escapeHtml(s.color) +
          '"></span>' +
          '<div><div class="master-name">' +
          escapeHtml(s.name) +
          (s.isDone ? "（完了扱い）" : "") +
          "</div></div>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm" data-st-edit="' +
          escapeHtml(s.id) +
          '">編集</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-st-del="' +
          escapeHtml(s.id) +
          '">削除</button>' +
          "</div>" +
          "</div>"
        )
      })
      .join("")

    var intentListHtml = state.intents
      .map(function (it) {
        return (
          '<div class="master-item">' +
          '<div class="master-item-main">' +
          '<span class="master-swatch" style="background:' +
          escapeHtml(it.color) +
          '"></span>' +
          '<div><div class="master-name">' +
          escapeHtml(it.name) +
          '</div><div class="master-desc">' +
          escapeHtml(it.description || "") +
          "</div></div>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm" data-int-edit="' +
          escapeHtml(it.id) +
          '">編集</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-int-del="' +
          escapeHtml(it.id) +
          '">削除</button>' +
          "</div>" +
          "</div>"
        )
      })
      .join("")

    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">対策ステータス設定</h2><p class="card-subtitle">SEO改善の進捗ステータスを自由に追加・変更できます</p></div></div>' +
      '<div class="master-list">' +
      statusListHtml +
      "</div>" +
      '<form id="status-form" class="master-form">' +
      '<div class="master-form-row">' +
      '<div class="field-group"><label class="field-label" for="st-name">ステータス名</label><input type="text" id="st-name" required value="' +
      escapeHtml(editSt ? editSt.name : "") +
      '" placeholder="例：被リンク対策中" /></div>' +
      '<div class="field-group"><label class="field-label" for="st-color">色</label><input type="color" id="st-color" value="' +
      escapeHtml(editSt ? editSt.color : "#0f766e") +
      '" /></div>' +
      "</div>" +
      '<label class="checkbox-row"><input type="checkbox" id="st-done"' +
      (editSt && editSt.isDone ? " checked" : "") +
      " /> このステータスを「完了扱い」にする</label>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editSt ? "ステータスを更新" : "＋ ステータスを追加") +
      "</button>" +
      (editSt
        ? '<button type="button" class="btn btn-sm" id="btn-st-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">検索意図カテゴリ設定</h2><p class="card-subtitle">キーワードの検索意図（購入・比較・地域・情報収集など）を管理します</p></div></div>' +
      '<div class="master-list">' +
      intentListHtml +
      "</div>" +
      '<form id="intent-form" class="master-form">' +
      '<div class="master-form-row">' +
      '<div class="field-group"><label class="field-label" for="int-name">検索意図名</label><input type="text" id="int-name" required value="' +
      escapeHtml(editInt ? editInt.name : "") +
      '" placeholder="例：事例・口コミ検索" /></div>' +
      '<div class="field-group"><label class="field-label" for="int-color">色</label><input type="color" id="int-color" value="' +
      escapeHtml(editInt ? editInt.color : "#0369a1") +
      '" /></div>' +
      "</div>" +
      '<div class="field-group"><label class="field-label" for="int-desc">説明メモ</label><input type="text" id="int-desc" value="' +
      escapeHtml(editInt ? editInt.description : "") +
      '" placeholder="例：導入検討者の最終確認向け" /></div>' +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editInt ? "検索意図を更新" : "＋ 検索意図を追加") +
      "</button>" +
      (editInt
        ? '<button type="button" class="btn btn-sm" id="btn-int-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"

    container.querySelectorAll("[data-st-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingStatusId = btn.getAttribute("data-st-edit")
        renderMasterTab()
      })
    })
    container.querySelectorAll("[data-st-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (state.statuses.length <= 1) {
          showToast("ステータスは最低1つ必要です")
          return
        }
        var id = btn.getAttribute("data-st-del")
        if (
          !window.confirm(
            "このステータスを削除しますか？（使用中レコードは先頭ステータスへ移動します）",
          )
        )
          return
        state.statuses = state.statuses.filter(function (s) {
          return s.id !== id
        })
        state.records.forEach(function (r) {
          if (r.statusId === id) r.statusId = state.statuses[0].id
        })
        if (editingStatusId === id) editingStatusId = null
        persistState()
        renderMasterTab()
        showToast("ステータスを削除しました")
      })
    })
    var stCancel = document.getElementById("btn-st-cancel")
    if (stCancel) {
      stCancel.addEventListener("click", function () {
        editingStatusId = null
        renderMasterTab()
      })
    }
    document.getElementById("status-form").addEventListener("submit", function (e) {
      e.preventDefault()
      var name = document.getElementById("st-name").value.trim()
      if (!name) return
      var color = sanitizeHex(document.getElementById("st-color").value, "#0f766e")
      var isDone = document.getElementById("st-done").checked
      if (editSt) {
        editSt.name = name
        editSt.color = color
        editSt.isDone = isDone
        editingStatusId = null
        showToast("ステータスを更新しました")
      } else {
        state.statuses.push({ id: makeId("st"), name: name, color: color, isDone: isDone })
        showToast("ステータスを追加しました")
      }
      persistState()
      renderMasterTab()
    })

    container.querySelectorAll("[data-int-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingIntentId = btn.getAttribute("data-int-edit")
        renderMasterTab()
      })
    })
    container.querySelectorAll("[data-int-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (state.intents.length <= 1) {
          showToast("検索意図カテゴリは最低1つ必要です")
          return
        }
        var id = btn.getAttribute("data-int-del")
        if (!window.confirm("この検索意図カテゴリを削除しますか？")) return
        state.intents = state.intents.filter(function (it) {
          return it.id !== id
        })
        state.records.forEach(function (r) {
          if (r.intentId === id) r.intentId = state.intents[0].id
        })
        if (editingIntentId === id) editingIntentId = null
        persistState()
        renderMasterTab()
        showToast("検索意図カテゴリを削除しました")
      })
    })
    var intCancel = document.getElementById("btn-int-cancel")
    if (intCancel) {
      intCancel.addEventListener("click", function () {
        editingIntentId = null
        renderMasterTab()
      })
    }
    document.getElementById("intent-form").addEventListener("submit", function (e) {
      e.preventDefault()
      var name = document.getElementById("int-name").value.trim()
      if (!name) return
      var color = sanitizeHex(document.getElementById("int-color").value, "#0369a1")
      var description = document.getElementById("int-desc").value.trim()
      if (editInt) {
        editInt.name = name
        editInt.color = color
        editInt.description = description
        editingIntentId = null
        showToast("検索意図カテゴリを更新しました")
      } else {
        state.intents.push({
          id: makeId("int"),
          name: name,
          color: color,
          description: description,
        })
        showToast("検索意図カテゴリを追加しました")
      }
      persistState()
      renderMasterTab()
    })
  }

  function downloadBlob(content, filename, mimeType) {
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

  function csvEscape(val) {
    var s = String(val == null ? "" : val)
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"'
    }
    return s
  }

  function exportJson() {
    downloadBlob(
      JSON.stringify(state, null, 2),
      "ubersuggest-daitai-" + todayIso(0) + ".json",
      "application/json",
    )
    showToast("JSONファイルを書き出しました")
  }

  function exportCsv() {
    var headers = [
      "ID",
      "対策キーワード",
      "企業・サイト名",
      "対策URL",
      "検索意図",
      "ステータス",
      "現在順位",
      "前回順位",
      "月間検索ボリューム",
      "SEO難易度(SD)",
      "想定CPC",
      "優先度",
      "担当者",
      "期限",
      "サイト改善タスク",
    ]
    var rows = [headers.map(csvEscape).join(",")]
    state.records.forEach(function (r) {
      var st = getStatusById(r.statusId)
      var it = getIntentById(r.intentId)
      rows.push(
        [
          r.id,
          r.keyword,
          r.company,
          r.targetUrl,
          it ? it.name : "",
          st ? st.name : "",
          r.currentRank || "圏外",
          r.prevRank || "圏外",
          r.volume,
          r.sd,
          r.cpc,
          r.priority,
          r.assignee,
          r.dueDate,
          r.taskMemo,
        ]
          .map(csvEscape)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + rows.join("\r\n"),
      "ubersuggest-daitai-" + todayIso(0) + ".csv",
      "text/csv;charset=utf-8",
    )
    showToast("CSVファイル（Excel対応）を書き出しました")
  }

  function renderDataTab() {
    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="data-grid">' +
      '<div class="data-box">' +
      "<h3>📁 PCフォルダ自動保存（Chrome／Edge）</h3>" +
      "<p>パソコン内の任意のフォルダを接続すると、変更のたびに <code>" +
      escapeHtml(DATA_FILE_NAME) +
      "</code> へ自動上書き保存します。</p>" +
      '<div class="btn-row">' +
      (fsState.supported
        ? '<button type="button" class="btn btn-primary btn-sm" id="btn-data-connect">📁 フォルダを選択・接続</button>' +
          (fsState.dirHandle
            ? '<button type="button" class="btn btn-sm" id="btn-data-disconnect">連携を解除</button>'
            : "")
        : '<span class="field-hint">※現在お使いのブラウザはフォルダ自動保存に非対応です。下のJSON書き出しをご利用ください。</span>') +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📤 バックアップ書き出し（JSON／CSV）</h3>" +
      "<p>JSONは全設定込みで復元可能、CSVはExcelやGoogleスプレッドシートでの集計に便利です。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-json">⬇ JSON書き出し</button>' +
      '<button type="button" class="btn btn-sm" id="btn-export-csv">⬇ CSV書き出し（Excel用）</button>' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📥 JSONファイルから復元・読み込み</h3>" +
      "<p>他のPCやメンバーから受け取ったJSONファイルを読み込みます（現在のデータは上書きされます）。</p>" +
      '<input type="file" id="input-import-json" accept="application/json,.json" />' +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>🧹 データの初期化（確認あり）</h3>" +
      "<p>初期サンプル6件に戻すか、全キーワードを消去して白紙から始められます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning btn-sm" id="btn-reset-sample">🔄 サンプル6件に戻す</button>' +
      '<button type="button" class="btn btn-danger btn-sm" id="btn-reset-empty">🗑 全データを空にする</button>' +
      "</div>" +
      "</div>" +
      "</div>"

    var btnConnect = document.getElementById("btn-data-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectFolder)
    var btnDisconnect = document.getElementById("btn-data-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectFolder)

    document.getElementById("btn-export-json").addEventListener("click", exportJson)
    document.getElementById("btn-export-csv").addEventListener("click", exportCsv)

    document.getElementById("input-import-json").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0]
      if (!file) return
      var reader = new FileReader()
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result || ""))
          if (
            !window.confirm("選択したJSONファイルで現在のデータを上書きします。よろしいですか？")
          ) {
            e.target.value = ""
            return
          }
          state = normalizeState(parsed)
          persistState()
          renderAll()
          showToast("JSONデータを読み込みました")
        } catch (err) {
          showToast("JSONの形式が正しくありません")
        }
        e.target.value = ""
      }
      reader.readAsText(file, "UTF-8")
    })

    document.getElementById("btn-reset-sample").addEventListener("click", function () {
      if (
        !window.confirm("現在のデータを上書きして、日本企業サンプル6件の初期状態に戻しますか？")
      ) {
        return
      }
      state = createSampleData()
      editingRecordId = null
      persistState()
      renderAll()
      showToast("サンプル6件の初期状態に戻しました")
    })

    document.getElementById("btn-reset-empty").addEventListener("click", function () {
      if (
        !window.confirm(
          "登録済みのキーワードをすべて削除して空にしますか？（必要な場合は先にJSON書き出しを行ってください）",
        )
      ) {
        return
      }
      state = createEmptyData()
      editingRecordId = null
      persistState()
      renderAll()
      showToast("全データを空に初期化しました")
    })
  }

  function switchTab(tabName) {
    currentTab = tabName
    document.querySelectorAll("#main-tabs .tab-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    if (tabName === "list") renderListTab()
    else if (tabName === "form") renderFormTab()
    else if (tabName === "master") renderMasterTab()
    else if (tabName === "data") renderDataTab()
  }

  function renderAll() {
    renderStorageBar()
    switchTab(currentTab)
  }

  document.querySelectorAll("#main-tabs .tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-tab")
      if (tab === "form" && currentTab !== "form") {
        editingRecordId = null
      }
      switchTab(tab)
    })
  })

  var btnQuickAdd = document.getElementById("btn-quick-add")
  if (btnQuickAdd) {
    btnQuickAdd.addEventListener("click", function () {
      editingRecordId = null
      switchTab("form")
    })
  }

  initFolderHandle()
  renderAll()
})()
