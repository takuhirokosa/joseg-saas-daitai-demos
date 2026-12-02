;(function () {
  "use strict"

  var STORAGE_KEY = "kingoftime_daitai_state_v1"
  var DATA_FILE_NAME = "kingoftime-daitai-data.json"
  var FS_DB_NAME = "kingoftime_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"]

  var EMPLOYMENT_TYPES = ["正社員", "パート・アルバイト", "業務委託"]

  var WORK_TYPES = [
    { id: "normal", label: "通常勤務", color: "#0f766e", badgeClass: "badge-normal" },
    { id: "paid_leave", label: "有給休暇", color: "#0369a1", badgeClass: "badge-paid-leave" },
    { id: "late_early", label: "遅刻・早退", color: "#b45309", badgeClass: "badge-late-early" },
    { id: "holiday_work", label: "休日出勤", color: "#6d28d9", badgeClass: "badge-holiday-work" },
  ]

  var WORK_TYPE_MAP = {}
  WORK_TYPES.forEach(function (wt) {
    WORK_TYPE_MAP[wt.id] = wt
  })

  // ---------- Utility Functions ----------

  function escapeHtml(str) {
    if (str === null || str === undefined) return ""
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function pad2(num) {
    return String(num).padStart(2, "0")
  }

  function formatDateYMD(dateObj) {
    return (
      dateObj.getFullYear() + "-" + pad2(dateObj.getMonth() + 1) + "-" + pad2(dateObj.getDate())
    )
  }

  function formatDateWithWeekday(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd || "-"
    var parts = ymd.split("-")
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
    return ymd + " (" + WEEKDAYS[d.getDay()] + ")"
  }

  function formatCurrentTimeHM(dateObj) {
    return pad2(dateObj.getHours()) + ":" + pad2(dateObj.getMinutes())
  }

  function formatCurrentTimeHMS(dateObj) {
    return (
      pad2(dateObj.getHours()) + ":" + pad2(dateObj.getMinutes()) + ":" + pad2(dateObj.getSeconds())
    )
  }

  function getRelativeYMD(offsetDays) {
    var d = new Date()
    d.setDate(d.getDate() + offsetDays)
    return formatDateYMD(d)
  }

  function parseTimeToMinutes(hhmm) {
    if (!hhmm || typeof hhmm !== "string") return null
    var m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim())
    if (!m) return null
    var h = Number(m[1])
    var min = Number(m[2])
    if (h < 0 || h > 23 || min < 0 || min > 59) return null
    return h * 60 + min
  }

  function formatMinutesJP(totalMinutes) {
    var safe = Math.max(0, Math.round(Number(totalMinutes) || 0))
    var h = Math.floor(safe / 60)
    var m = safe % 60
    return h + "時間" + pad2(m) + "分"
  }

  function formatMinutesDecimal(totalMinutes) {
    var safe = Math.max(0, Math.round(Number(totalMinutes) || 0))
    return (safe / 60).toFixed(2)
  }

  function generateId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  function getStaffById(staffId) {
    return (
      appState.staffs.find(function (s) {
        return s.id === staffId
      }) || null
    )
  }

  function calcRecordMetrics(record, staffObj) {
    var staff = staffObj !== undefined ? staffObj : getStaffById(record.staffId)
    var scheduledHours = staff ? Number(staff.scheduledHours) || 8 : 8
    var scheduledMinutes = Math.round(scheduledHours * 60)

    if (record.type === "paid_leave") {
      return {
        workMinutes: 0,
        overtimeMinutes: 0,
        scheduledHours: scheduledHours,
        scheduledMinutes: scheduledMinutes,
        isWorking: false,
      }
    }

    var inMin = parseTimeToMinutes(record.clockIn)
    var outMin = parseTimeToMinutes(record.clockOut)

    if (inMin !== null && outMin === null) {
      return {
        workMinutes: 0,
        overtimeMinutes: 0,
        scheduledHours: scheduledHours,
        scheduledMinutes: scheduledMinutes,
        isWorking: true,
      }
    }

    if (inMin === null || outMin === null) {
      return {
        workMinutes: 0,
        overtimeMinutes: 0,
        scheduledHours: scheduledHours,
        scheduledMinutes: scheduledMinutes,
        isWorking: false,
      }
    }

    var diff = outMin >= inMin ? outMin - inMin : outMin + 1440 - inMin
    var breakMin = Math.max(0, Number(record.breakMinutes) || 0)
    var workMinutes = Math.max(0, diff - breakMin)
    var overtimeMinutes = Math.max(0, workMinutes - scheduledMinutes)

    return {
      workMinutes: workMinutes,
      overtimeMinutes: overtimeMinutes,
      scheduledHours: scheduledHours,
      scheduledMinutes: scheduledMinutes,
      isWorking: false,
    }
  }

  // ---------- Sample Data ----------

  function createSampleData() {
    var staffs = [
      {
        id: "stf-1",
        name: "佐藤 健太",
        employmentType: "正社員",
        scheduledHours: 8,
        defaultBreakMinutes: 60,
      },
      {
        id: "stf-2",
        name: "鈴木 美咲",
        employmentType: "正社員",
        scheduledHours: 8,
        defaultBreakMinutes: 60,
      },
      {
        id: "stf-3",
        name: "高橋 翔太",
        employmentType: "パート・アルバイト",
        scheduledHours: 5,
        defaultBreakMinutes: 0,
      },
    ]

    var nowIso = new Date().toISOString()

    var records = [
      {
        id: "att-1001",
        staffId: "stf-1",
        staffNameSnapshot: "佐藤 健太",
        date: getRelativeYMD(-1),
        type: "normal",
        clockIn: "08:55",
        clockOut: "18:45",
        breakMinutes: 60,
        note: "新規顧客向け提案資料の作成で残業",
        updatedAt: nowIso,
      },
      {
        id: "att-1002",
        staffId: "stf-2",
        staffNameSnapshot: "鈴木 美咲",
        date: getRelativeYMD(-1),
        type: "normal",
        clockIn: "09:00",
        clockOut: "18:00",
        breakMinutes: 60,
        note: "通常業務・定時退社",
        updatedAt: nowIso,
      },
      {
        id: "att-1003",
        staffId: "stf-3",
        staffNameSnapshot: "高橋 翔太",
        date: getRelativeYMD(-1),
        type: "normal",
        clockIn: "10:00",
        clockOut: "15:30",
        breakMinutes: 0,
        note: "午後シフト・在庫検品対応のため30分延長",
        updatedAt: nowIso,
      },
      {
        id: "att-1004",
        staffId: "stf-1",
        staffNameSnapshot: "佐藤 健太",
        date: getRelativeYMD(-2),
        type: "late_early",
        clockIn: "10:15",
        clockOut: "18:00",
        breakMinutes: 60,
        note: "JR線遅延のため遅刻（遅延証明書提出済）",
        updatedAt: nowIso,
      },
      {
        id: "att-1005",
        staffId: "stf-2",
        staffNameSnapshot: "鈴木 美咲",
        date: getRelativeYMD(-2),
        type: "paid_leave",
        clockIn: "",
        clockOut: "",
        breakMinutes: 0,
        note: "年次有給休暇（終日）",
        updatedAt: nowIso,
      },
      {
        id: "att-1006",
        staffId: "stf-3",
        staffNameSnapshot: "高橋 翔太",
        date: getRelativeYMD(-3),
        type: "normal",
        clockIn: "10:00",
        clockOut: "15:00",
        breakMinutes: 0,
        note: "店頭接客・レジ締め補助",
        updatedAt: nowIso,
      },
      {
        id: "att-1007",
        staffId: "stf-1",
        staffNameSnapshot: "佐藤 健太",
        date: getRelativeYMD(-4),
        type: "holiday_work",
        clockIn: "09:30",
        clockOut: "18:30",
        breakMinutes: 60,
        note: "展示会ブース対応（休日出勤）",
        updatedAt: nowIso,
      },
      {
        id: "att-1008",
        staffId: "stf-2",
        staffNameSnapshot: "鈴木 美咲",
        date: getRelativeYMD(-4),
        type: "normal",
        clockIn: "09:00",
        clockOut: "19:15",
        breakMinutes: 60,
        note: "月次請求・締め処理対応",
        updatedAt: nowIso,
      },
    ]

    return {
      version: 1,
      staffs: staffs,
      records: records,
    }
  }

  function normalizeState(rawObj) {
    if (!rawObj || typeof rawObj !== "object") return null
    if (!Array.isArray(rawObj.staffs) || !Array.isArray(rawObj.records)) return null

    var staffs = rawObj.staffs
      .filter(function (s) {
        return s && typeof s.name === "string" && s.name.trim() !== ""
      })
      .map(function (s) {
        return {
          id: s.id ? String(s.id) : generateId("stf"),
          name: s.name.trim(),
          employmentType:
            EMPLOYMENT_TYPES.indexOf(s.employmentType) >= 0 ? s.employmentType : "正社員",
          scheduledHours: Math.max(0.5, Math.min(24, Number(s.scheduledHours) || 8)),
          defaultBreakMinutes: Math.max(0, Math.min(480, Number(s.defaultBreakMinutes) || 0)),
        }
      })

    var records = rawObj.records
      .filter(function (r) {
        return r && typeof r.date === "string" && r.date.trim() !== ""
      })
      .map(function (r) {
        var type = WORK_TYPE_MAP[r.type] ? r.type : "normal"
        return {
          id: r.id ? String(r.id) : generateId("att"),
          staffId: r.staffId ? String(r.staffId) : "",
          staffNameSnapshot: r.staffNameSnapshot ? String(r.staffNameSnapshot) : "",
          date: String(r.date).trim(),
          type: type,
          clockIn: r.clockIn ? String(r.clockIn).trim() : "",
          clockOut: r.clockOut ? String(r.clockOut).trim() : "",
          breakMinutes: Math.max(0, Math.min(480, Number(r.breakMinutes) || 0)),
          note: r.note ? String(r.note) : "",
          updatedAt: r.updatedAt ? String(r.updatedAt) : new Date().toISOString(),
        }
      })

    return {
      version: 1,
      staffs: staffs,
      records: records,
    }
  }

  // ---------- Storage & File System Access API ----------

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
        // Ignore IndexedDB errors
      })
  }

  function loadPersistedDirHandle() {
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

  function writeStateToFolder(state) {
    if (!fsState.dirHandle) return Promise.resolve()
    var handle = fsState.dirHandle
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
        fsState.lastSavedAt = formatCurrentTimeHMS(new Date())
        fsState.error = ""
        renderStorageBar()
      })
      .catch(function (err) {
        fsState.error =
          "フォルダへの書き込みに失敗しました: " + (err && err.message ? err.message : "")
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

  function connectFolder() {
    if (!fsState.supported) {
      showToast(
        "このブラウザはPCフォルダ自動保存に非対応です（ブラウザ内localStorageに自動保存されています）",
      )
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
          return readStateFromFolder(handle)
        })
      })
      .then(function (existingState) {
        if (existingState) {
          var loadExisting = window.confirm(
            "選択したフォルダ内に既存の勤怠データ（" +
              DATA_FILE_NAME +
              "）が見つかりました。\n\nOK：フォルダ内のデータを読み込む\nキャンセル：現在の画面データでフォルダを上書き保存する",
          )
          if (loadExisting) {
            appState = existingState
            syncUiAfterStateReplace()
            saveStateToLocalStorage(appState)
            renderStorageBar()
            renderAll()
            showToast("フォルダ「" + fsState.folderName + "」からデータを読み込みました")
            return
          }
        }
        writeStateToFolder(appState)
        renderStorageBar()
        if (uiState.activeTab === "data") renderDataTab()
        showToast("フォルダ「" + fsState.folderName + "」への自動保存を開始しました")
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダの接続に失敗しました")
      })
  }

  function reconnectSavedFolder() {
    if (!fsState.savedHandle) {
      connectFolder()
      return
    }
    fsState.savedHandle
      .requestPermission({ mode: "readwrite" })
      .then(function (perm) {
        if (perm !== "granted") {
          showToast("フォルダへのアクセス許可が得られませんでした")
          return
        }
        fsState.dirHandle = fsState.savedHandle
        fsState.folderName = fsState.dirHandle.name || "選択フォルダ"
        fsState.error = ""
        return readStateFromFolder(fsState.dirHandle).then(function (existingState) {
          if (existingState) {
            appState = existingState
            syncUiAfterStateReplace()
            saveStateToLocalStorage(appState)
            renderAll()
          } else {
            writeStateToFolder(appState)
          }
          renderStorageBar()
          showToast("フォルダ「" + fsState.folderName + "」に再接続しました")
        })
      })
      .catch(function () {
        showToast("再接続に失敗しました。フォルダを選び直してください")
      })
  }

  function disconnectFolder() {
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    persistDirHandle(null)
    renderStorageBar()
    if (uiState.activeTab === "data") renderDataTab()
    showToast("PCフォルダ連携を解除しました（以降はブラウザ内保存のみ）")
  }

  function initSavedFolderHandle() {
    if (!fsState.supported) return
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
              return readStateFromFolder(handle).then(function (existing) {
                if (existing) {
                  appState = existing
                  syncUiAfterStateReplace()
                  saveStateToLocalStorage(appState)
                  renderAll()
                }
                renderStorageBar()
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

  function saveStateToLocalStorage(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      // Ignore quota/private mode errors
    }
  }

  function saveState() {
    saveStateToLocalStorage(appState)
    if (fsState.dirHandle) {
      writeStateToFolder(appState)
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
      // Fallback to sample data
    }
    var sample = createSampleData()
    saveStateToLocalStorage(sample)
    return sample
  }

  // ---------- Application State ----------

  var appState = loadInitialState()
  var toastTimer = null

  var uiState = {
    activeTab: "list",
    punchStaffId: appState.staffs[0] ? appState.staffs[0].id : "",
    filterSearch: "",
    filterStaffId: "all",
    filterType: "all",
    filterMonth: "all",
    editingRecordId: null,
    editingStaffId: null,
    summaryMonth: "all",
  }

  function syncUiAfterStateReplace() {
    var hasPunchStaff = appState.staffs.some(function (s) {
      return s.id === uiState.punchStaffId
    })
    if (!hasPunchStaff) {
      uiState.punchStaffId = appState.staffs[0] ? appState.staffs[0].id : ""
    }

    if (
      uiState.filterStaffId !== "all" &&
      !appState.staffs.some(function (s) {
        return s.id === uiState.filterStaffId
      })
    ) {
      uiState.filterStaffId = "all"
    }

    if (
      uiState.editingRecordId &&
      !appState.records.some(function (r) {
        return r.id === uiState.editingRecordId
      })
    ) {
      uiState.editingRecordId = null
    }

    if (
      uiState.editingStaffId &&
      !appState.staffs.some(function (s) {
        return s.id === uiState.editingStaffId
      })
    ) {
      uiState.editingStaffId = null
    }
  }

  // ---------- Toast ----------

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

  // ---------- Storage Bar ----------

  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return

    bar.classList.remove("is-connected", "is-reconnect")

    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusHtml =
        "📂 <strong>PCフォルダ自動保存中：</strong>「" +
        escapeHtml(fsState.folderName) +
        " / " +
        DATA_FILE_NAME +
        "」" +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "") +
        (fsState.error ? " ⚠️ " + escapeHtml(fsState.error) : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" id="bar-btn-disconnect">連携解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "🔄 <strong>前回フォルダへの再接続待ち：</strong>「" +
        escapeHtml(fsState.folderName) +
        "」（現在はブラウザ内保存中）"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-primary" id="bar-btn-reconnect">🔄 再接続する</button>' +
        '<button type="button" class="btn btn-sm" id="bar-btn-disconnect">解除</button>'
    } else if (fsState.supported) {
      statusHtml =
        "💾 <strong>保存先：ブラウザ内（localStorage）</strong> — PC Chrome/Edgeならローカルフォルダ自動保存にも対応"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-secondary" id="bar-btn-connect">📂 PCフォルダ自動保存を設定</button>'
    } else {
      statusHtml =
        "💾 <strong>保存先：ブラウザ内（localStorage）</strong> — 定期的なJSONバックアップをおすすめします"
      actionsHtml = ""
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status-text">' +
      statusHtml +
      "</div>" +
      (actionsHtml ? '<div class="storage-actions">' + actionsHtml + "</div>" : "") +
      "</div>"

    var btnConnect = document.getElementById("bar-btn-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectFolder)
    var btnReconnect = document.getElementById("bar-btn-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectSavedFolder)
    var btnDisconnect = document.getElementById("bar-btn-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectFolder)
  }

  // ---------- Tab Navigation ----------

  function switchTab(tabName) {
    uiState.activeTab = tabName
    var buttons = document.querySelectorAll("#main-tabs .tab-btn")
    buttons.forEach(function (btn) {
      if (btn.getAttribute("data-tab") === tabName) {
        btn.classList.add("active")
      } else {
        btn.classList.remove("active")
      }
    })

    var panels = ["list", "form", "master", "data"]
    panels.forEach(function (p) {
      var el = document.getElementById("tab-" + p)
      if (!el) return
      if (p === tabName) {
        el.classList.remove("hidden")
      } else {
        el.classList.add("hidden")
      }
    })

    if (tabName === "list") renderListTab()
    if (tabName === "form") renderFormTab()
    if (tabName === "master") renderMasterTab()
    if (tabName === "data") renderDataTab()
  }

  // ---------- Month Helpers ----------

  function getAvailableMonths() {
    var map = {}
    appState.records.forEach(function (r) {
      if (r.date && r.date.length >= 7) {
        map[r.date.slice(0, 7)] = true
      }
    })
    return Object.keys(map).sort(function (a, b) {
      return b.localeCompare(a)
    })
  }

  // ---------- Tab 1: 打刻・勤怠一覧 ----------

  function getFilteredRecords() {
    var q = uiState.filterSearch.trim().toLowerCase()
    return appState.records
      .filter(function (rec) {
        if (uiState.filterStaffId !== "all" && rec.staffId !== uiState.filterStaffId) {
          return false
        }
        if (uiState.filterType !== "all" && rec.type !== uiState.filterType) {
          return false
        }
        if (uiState.filterMonth !== "all" && rec.date.slice(0, 7) !== uiState.filterMonth) {
          return false
        }
        if (q) {
          var staff = getStaffById(rec.staffId)
          var staffName = staff ? staff.name : rec.staffNameSnapshot || ""
          var wt = WORK_TYPE_MAP[rec.type] ? WORK_TYPE_MAP[rec.type].label : ""
          var haystack = (
            rec.id +
            " " +
            rec.date +
            " " +
            staffName +
            " " +
            wt +
            " " +
            (rec.note || "")
          ).toLowerCase()
          if (haystack.indexOf(q) === -1) return false
        }
        return true
      })
      .sort(function (a, b) {
        if (a.date !== b.date) return b.date.localeCompare(a.date)
        return (b.clockIn || "").localeCompare(a.clockIn || "")
      })
  }

  function getTodayPunchStatusHtml(staffId) {
    if (!staffId) {
      return '<div class="punch-status-note">スタッフが未登録です。「スタッフ・所定労働設定」タブから追加してください。</div>'
    }
    var today = formatDateYMD(new Date())
    var todayRecords = appState.records.filter(function (r) {
      return r.staffId === staffId && r.date === today
    })
    if (todayRecords.length === 0) {
      return '<div class="punch-status-note">本日の打刻状況：未打刻</div>'
    }
    var latest = todayRecords[0]
    if (latest.type === "paid_leave") {
      return '<div class="punch-status-note">本日の打刻状況：有給休暇</div>'
    }
    if (latest.clockIn && !latest.clockOut) {
      return (
        '<div class="punch-status-note is-working">🟢 出勤中（' +
        escapeHtml(latest.clockIn) +
        " 出勤）</div>"
      )
    }
    return (
      '<div class="punch-status-note">✅ 本日退勤済（' +
      escapeHtml(latest.clockIn || "--:--") +
      " 〜 " +
      escapeHtml(latest.clockOut || "--:--") +
      "）</div>"
    )
  }

  function handleClockIn() {
    var staff = getStaffById(uiState.punchStaffId)
    if (!staff) {
      showToast("打刻するスタッフを選択してください")
      return
    }
    var now = new Date()
    var today = formatDateYMD(now)
    var nowHM = formatCurrentTimeHM(now)

    var openToday = appState.records.find(function (r) {
      return r.staffId === staff.id && r.date === today && r.clockIn && !r.clockOut
    })
    if (openToday) {
      showToast(
        staff.name +
          "さんは本日すでに " +
          openToday.clockIn +
          " に出勤打刻済みです（退勤打刻または編集を行ってください）",
      )
      return
    }

    var newRec = {
      id: generateId("att"),
      staffId: staff.id,
      staffNameSnapshot: staff.name,
      date: today,
      type: "normal",
      clockIn: nowHM,
      clockOut: "",
      breakMinutes: staff.defaultBreakMinutes,
      note: "ワンクリック打刻",
      updatedAt: now.toISOString(),
    }

    appState.records.unshift(newRec)
    saveState()
    renderListTab()
    showToast("🟢 " + staff.name + "さんの出勤打刻（" + nowHM + "）を記録しました")
  }

  function handleClockOut() {
    var staff = getStaffById(uiState.punchStaffId)
    if (!staff) {
      showToast("打刻するスタッフを選択してください")
      return
    }
    var now = new Date()
    var today = formatDateYMD(now)
    var nowHM = formatCurrentTimeHM(now)

    // Prioritize today's open record, fallback to any latest open record for this staff
    var target = appState.records.find(function (r) {
      return r.staffId === staff.id && r.date === today && r.clockIn && !r.clockOut
    })
    if (!target) {
      target = appState.records.find(function (r) {
        return r.staffId === staff.id && r.clockIn && !r.clockOut
      })
    }

    if (!target) {
      showToast(
        staff.name + "さんの未退勤レコードが見つかりません。先に「出勤打刻」を行ってください。",
      )
      return
    }

    target.clockOut = nowHM
    target.updatedAt = now.toISOString()
    var metrics = calcRecordMetrics(target, staff)
    saveState()
    renderListTab()
    showToast(
      "🔴 " +
        staff.name +
        "さんの退勤打刻（" +
        nowHM +
        "）を記録しました（実働 " +
        formatMinutesJP(metrics.workMinutes) +
        "）",
    )
  }

  function renderListTab() {
    var container = document.getElementById("tab-list")
    if (!container) return

    syncUiAfterStateReplace()

    var now = new Date()
    var hasStaffs = appState.staffs.length > 0
    var staffOptionsHtml = hasStaffs
      ? appState.staffs
          .map(function (s) {
            return (
              '<option value="' +
              escapeHtml(s.id) +
              '"' +
              (s.id === uiState.punchStaffId ? " selected" : "") +
              ">" +
              escapeHtml(s.name) +
              "（" +
              escapeHtml(s.employmentType) +
              " / 所定" +
              s.scheduledHours +
              "h）</option>"
            )
          })
          .join("")
      : '<option value="">（スタッフ未登録）</option>'

    var filterStaffOptions =
      '<option value="all">すべてのスタッフ</option>' +
      appState.staffs
        .map(function (s) {
          return (
            '<option value="' +
            escapeHtml(s.id) +
            '"' +
            (s.id === uiState.filterStaffId ? " selected" : "") +
            ">" +
            escapeHtml(s.name) +
            "</option>"
          )
        })
        .join("")

    var months = getAvailableMonths()
    if (uiState.filterMonth !== "all" && months.indexOf(uiState.filterMonth) === -1) {
      uiState.filterMonth = "all"
    }
    var monthOptions =
      '<option value="all">すべての期間</option>' +
      months
        .map(function (ym) {
          return (
            '<option value="' +
            escapeHtml(ym) +
            '"' +
            (ym === uiState.filterMonth ? " selected" : "") +
            ">" +
            escapeHtml(ym) +
            "</option>"
          )
        })
        .join("")

    container.innerHTML =
      '<div class="card punch-card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">⏱️ ワンクリック打刻</h2>' +
      '<p class="card-subtitle">共有PC・タブレット等でスタッフを選んで出勤／退勤を打刻できます</p></div>' +
      "</div>" +
      '<div class="punch-layout">' +
      '<div class="clock-box">' +
      '<div class="clock-date" id="live-clock-date">' +
      escapeHtml(formatDateWithWeekday(formatDateYMD(now))) +
      "</div>" +
      '<div class="clock-time" id="live-clock-time">' +
      escapeHtml(formatCurrentTimeHMS(now)) +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="punch-staff">打刻スタッフ</label>' +
      '<select id="punch-staff"' +
      (!hasStaffs ? " disabled" : "") +
      ">" +
      staffOptionsHtml +
      "</select>" +
      '<div id="punch-status-wrap">' +
      getTodayPunchStatusHtml(uiState.punchStaffId) +
      "</div>" +
      "</div>" +
      '<div class="punch-actions">' +
      '<button type="button" class="btn btn-punch btn-clock-in" id="btn-clock-in"' +
      (!hasStaffs ? " disabled" : "") +
      ">🟢 出勤打刻</button>" +
      '<button type="button" class="btn btn-punch btn-clock-out" id="btn-clock-out"' +
      (!hasStaffs ? " disabled" : "") +
      ">🔴 退勤打刻</button>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div id="list-kpi-area"></div>' +
      '<div class="card">' +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-search">キーワード検索</label>' +
      '<input type="text" id="filter-search" placeholder="スタッフ名・日付・備考で検索..." value="' +
      escapeHtml(uiState.filterSearch) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-staff">スタッフ絞り込み</label>' +
      '<select id="filter-staff">' +
      filterStaffOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-month">対象月</label>' +
      '<select id="filter-month">' +
      monthOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<button type="button" class="btn" id="btn-filter-reset">条件をリセット</button>' +
      "</div>" +
      "</div>" +
      '<div class="status-chips" id="list-chips-area"></div>' +
      "</div>" +
      '<div id="list-records-area"></div>'

    // Wire events
    var punchStaffSel = document.getElementById("punch-staff")
    if (punchStaffSel) {
      punchStaffSel.addEventListener("change", function () {
        uiState.punchStaffId = punchStaffSel.value
        var wrap = document.getElementById("punch-status-wrap")
        if (wrap) wrap.innerHTML = getTodayPunchStatusHtml(uiState.punchStaffId)
      })
    }

    var btnIn = document.getElementById("btn-clock-in")
    if (btnIn) btnIn.addEventListener("click", handleClockIn)
    var btnOut = document.getElementById("btn-clock-out")
    if (btnOut) btnOut.addEventListener("click", handleClockOut)

    var searchInput = document.getElementById("filter-search")
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        uiState.filterSearch = searchInput.value
        renderListResultsOnly()
      })
    }

    var staffSel = document.getElementById("filter-staff")
    if (staffSel) {
      staffSel.addEventListener("change", function () {
        uiState.filterStaffId = staffSel.value
        renderListResultsOnly()
      })
    }

    var monthSel = document.getElementById("filter-month")
    if (monthSel) {
      monthSel.addEventListener("change", function () {
        uiState.filterMonth = monthSel.value
        renderListResultsOnly()
      })
    }

    var resetBtn = document.getElementById("btn-filter-reset")
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        uiState.filterSearch = ""
        uiState.filterStaffId = "all"
        uiState.filterType = "all"
        uiState.filterMonth = "all"
        renderListTab()
      })
    }

    renderListResultsOnly()
  }

  function renderListResultsOnly() {
    var kpiArea = document.getElementById("list-kpi-area")
    var chipsArea = document.getElementById("list-chips-area")
    var recordsArea = document.getElementById("list-records-area")
    if (!kpiArea || !chipsArea || !recordsArea) return

    var filtered = getFilteredRecords()

    // KPI calculation
    var workDays = 0
    var totalWorkMin = 0
    var totalOvertimeMin = 0
    var leaveOrLateCount = 0

    filtered.forEach(function (rec) {
      var metrics = calcRecordMetrics(rec)
      if (rec.type !== "paid_leave") {
        workDays += 1
      }
      if (rec.type === "paid_leave" || rec.type === "late_early") {
        leaveOrLateCount += 1
      }
      totalWorkMin += metrics.workMinutes
      totalOvertimeMin += metrics.overtimeMinutes
    })

    kpiArea.innerHTML =
      '<div class="kpi-grid">' +
      '<div class="kpi-card">' +
      '<div class="kpi-label">総勤務日数</div>' +
      '<div class="kpi-value">' +
      workDays +
      "日</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">総実働時間</div>' +
      '<div class="kpi-value is-primary">' +
      escapeHtml(formatMinutesJP(totalWorkMin)) +
      "</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">残業合計</div>' +
      '<div class="kpi-value' +
      (totalOvertimeMin > 0 ? " is-warning" : "") +
      '">' +
      escapeHtml(formatMinutesJP(totalOvertimeMin)) +
      "</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">有給・遅刻早退</div>' +
      '<div class="kpi-value">' +
      leaveOrLateCount +
      "件</div>" +
      "</div>" +
      "</div>"

    // Status chips
    var chipItems = [{ id: "all", label: "すべて", color: null }].concat(WORK_TYPES)
    chipsArea.innerHTML = chipItems
      .map(function (c) {
        var isActive = uiState.filterType === c.id
        var dotHtml = c.color
          ? '<span class="chip-dot" style="background:' + c.color + '"></span>'
          : ""
        return (
          '<button type="button" class="chip-btn' +
          (isActive ? " active" : "") +
          '" data-filter-type="' +
          escapeHtml(c.id) +
          '">' +
          dotHtml +
          escapeHtml(c.label) +
          "</button>"
        )
      })
      .join("")

    chipsArea.querySelectorAll(".chip-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        uiState.filterType = btn.getAttribute("data-filter-type") || "all"
        renderListResultsOnly()
      })
    })

    // Record list or empty state
    if (appState.records.length === 0) {
      recordsArea.innerHTML =
        '<div class="empty-state">' +
        "<p>勤怠レコードがまだ登録されていません。</p>" +
        '<div class="btn-row" style="justify-content:center">' +
        '<button type="button" class="btn btn-primary" id="empty-goto-form">➕ 手入力で追加する</button>' +
        '<button type="button" class="btn btn-secondary" id="empty-goto-data">⚙️ サンプルデータを再投入する</button>' +
        "</div>" +
        "</div>"

      var goForm = document.getElementById("empty-goto-form")
      if (goForm) {
        goForm.addEventListener("click", function () {
          uiState.editingRecordId = null
          switchTab("form")
        })
      }
      var goData = document.getElementById("empty-goto-data")
      if (goData) {
        goData.addEventListener("click", function () {
          switchTab("data")
        })
      }
      return
    }

    if (filtered.length === 0) {
      recordsArea.innerHTML =
        '<div class="empty-state">' +
        "<p>絞り込み条件に一致する勤怠レコードはありません。</p>" +
        '<button type="button" class="btn" id="empty-clear-filter">絞り込みを解除</button>' +
        "</div>"

      var clearBtn = document.getElementById("empty-clear-filter")
      if (clearBtn) {
        clearBtn.addEventListener("click", function () {
          uiState.filterSearch = ""
          uiState.filterStaffId = "all"
          uiState.filterType = "all"
          uiState.filterMonth = "all"
          renderListTab()
        })
      }
      return
    }

    recordsArea.innerHTML =
      '<div class="record-list">' +
      filtered
        .map(function (rec) {
          var staff = getStaffById(rec.staffId)
          var staffName = staff
            ? staff.name
            : (rec.staffNameSnapshot || "不明なスタッフ") + "（マスタ削除済）"
          var empType = staff ? staff.employmentType : "未設定"
          var wt = WORK_TYPE_MAP[rec.type] || WORK_TYPES[0]
          var metrics = calcRecordMetrics(rec, staff)

          var timeRangeText = ""
          if (rec.type === "paid_leave") {
            timeRangeText = "終日有給"
          } else if (rec.clockIn && rec.clockOut) {
            timeRangeText = rec.clockIn + " 〜 " + rec.clockOut
          } else if (rec.clockIn) {
            timeRangeText = rec.clockIn + " 〜 未退勤"
          } else {
            timeRangeText = "未入力"
          }

          var workText = metrics.isWorking
            ? "勤務中"
            : rec.type === "paid_leave"
              ? "—"
              : formatMinutesJP(metrics.workMinutes)

          var overtimeText =
            rec.type === "paid_leave" || metrics.isWorking
              ? "—"
              : formatMinutesJP(metrics.overtimeMinutes)

          var extraBadges = ""
          if (metrics.isWorking) {
            extraBadges += '<span class="badge badge-working">勤務中</span>'
          }
          if (metrics.overtimeMinutes > 0) {
            extraBadges +=
              '<span class="badge badge-overtime">残業 ' +
              escapeHtml(formatMinutesJP(metrics.overtimeMinutes)) +
              "</span>"
          }

          return (
            '<article class="record-card" style="border-left-color:' +
            wt.color +
            '">' +
            '<div class="record-top">' +
            '<div class="record-title-wrap">' +
            '<div class="record-id">' +
            escapeHtml(rec.id) +
            " ・ " +
            escapeHtml(formatDateWithWeekday(rec.date)) +
            "</div>" +
            '<h3 class="record-title">' +
            escapeHtml(staffName) +
            "</h3>" +
            "</div>" +
            '<div class="record-badges">' +
            '<span class="badge ' +
            wt.badgeClass +
            '">' +
            escapeHtml(wt.label) +
            "</span>" +
            '<span class="badge badge-neutral">' +
            escapeHtml(empType) +
            "</span>" +
            extraBadges +
            "</div>" +
            "</div>" +
            '<div class="record-meta">' +
            '<div class="meta-item">' +
            '<span class="meta-label">出勤 / 退勤</span>' +
            '<span class="meta-value">' +
            escapeHtml(timeRangeText) +
            "</span>" +
            "</div>" +
            '<div class="meta-item">' +
            '<span class="meta-label">休憩時間</span>' +
            '<span class="meta-value">' +
            (rec.type === "paid_leave" ? "—" : escapeHtml(String(rec.breakMinutes)) + "分") +
            "</span>" +
            "</div>" +
            '<div class="meta-item">' +
            '<span class="meta-label">実働時間</span>' +
            '<span class="meta-value is-primary">' +
            escapeHtml(workText) +
            "</span>" +
            "</div>" +
            '<div class="meta-item">' +
            '<span class="meta-label">残業（所定' +
            metrics.scheduledHours +
            "h超過）</span>" +
            '<span class="meta-value' +
            (metrics.overtimeMinutes > 0 ? " is-overtime" : "") +
            '">' +
            escapeHtml(overtimeText) +
            "</span>" +
            "</div>" +
            "</div>" +
            (rec.note ? '<div class="record-memo">' + escapeHtml(rec.note) + "</div>" : "") +
            '<div class="record-footer">' +
            '<span class="record-subinfo">所定労働：' +
            metrics.scheduledHours +
            "時間/日</span>" +
            '<div class="btn-row">' +
            '<button type="button" class="btn btn-sm btn-secondary" data-edit-record="' +
            escapeHtml(rec.id) +
            '">✏️ 編集</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-delete-record="' +
            escapeHtml(rec.id) +
            '">🗑️ 削除</button>' +
            "</div>" +
            "</div>" +
            "</article>"
          )
        })
        .join("") +
      "</div>"

    recordsArea.querySelectorAll("[data-edit-record]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        uiState.editingRecordId = btn.getAttribute("data-edit-record")
        switchTab("form")
      })
    })

    recordsArea.querySelectorAll("[data-delete-record]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var recId = btn.getAttribute("data-delete-record")
        var rec = appState.records.find(function (r) {
          return r.id === recId
        })
        if (!rec) return
        var staff = getStaffById(rec.staffId)
        var sName = staff ? staff.name : rec.staffNameSnapshot || "スタッフ"
        var ok = window.confirm(
          "この勤怠レコードを削除しますか？\n\n対象：" +
            rec.date +
            " / " +
            sName +
            "\n※この操作は取り消せません。",
        )
        if (!ok) return

        appState.records = appState.records.filter(function (r) {
          return r.id !== recId
        })
        if (uiState.editingRecordId === recId) {
          uiState.editingRecordId = null
        }
        saveState()
        renderListTab()
        showToast("勤怠レコードを削除しました")
      })
    })
  }

  // ---------- Tab 2: 勤怠レコード手入力・修正 ----------

  function renderFormTab() {
    var container = document.getElementById("tab-form")
    if (!container) return

    syncUiAfterStateReplace()

    var editingRec = uiState.editingRecordId
      ? appState.records.find(function (r) {
          return r.id === uiState.editingRecordId
        })
      : null

    if (appState.staffs.length === 0 && !editingRec) {
      container.innerHTML =
        '<div class="card">' +
        '<div class="empty-state">' +
        "<p>勤怠レコードを入力するには、先にスタッフを1名以上登録してください。</p>" +
        '<button type="button" class="btn btn-primary" id="form-goto-master">👥 スタッフ設定へ移動</button>' +
        "</div>" +
        "</div>"
      var goMaster = document.getElementById("form-goto-master")
      if (goMaster) {
        goMaster.addEventListener("click", function () {
          switchTab("master")
        })
      }
      return
    }

    var defaultStaff = appState.staffs[0] || null
    var initialStaffId = editingRec ? editingRec.staffId : defaultStaff ? defaultStaff.id : ""
    var initialDate = editingRec ? editingRec.date : formatDateYMD(new Date())
    var initialType = editingRec ? editingRec.type : "normal"
    var initialClockIn = editingRec ? editingRec.clockIn : "09:00"
    var initialClockOut = editingRec ? editingRec.clockOut : "18:00"
    var initialBreak = editingRec
      ? editingRec.breakMinutes
      : defaultStaff
        ? defaultStaff.defaultBreakMinutes
        : 60
    var initialNote = editingRec ? editingRec.note : ""

    var staffOptions = appState.staffs
      .map(function (s) {
        return (
          '<option value="' +
          escapeHtml(s.id) +
          '"' +
          (s.id === initialStaffId ? " selected" : "") +
          ">" +
          escapeHtml(s.name) +
          "（" +
          escapeHtml(s.employmentType) +
          " / 所定" +
          s.scheduledHours +
          "h）</option>"
        )
      })
      .join("")

    // If editing a record whose staff was deleted, keep an option so it doesn't break
    if (editingRec && !getStaffById(editingRec.staffId)) {
      staffOptions =
        '<option value="' +
        escapeHtml(editingRec.staffId) +
        '" selected>' +
        escapeHtml(editingRec.staffNameSnapshot || "削除済スタッフ") +
        "（マスタ削除済）</option>" +
        staffOptions
    }

    var typeOptions = WORK_TYPES.map(function (wt) {
      return (
        '<option value="' +
        escapeHtml(wt.id) +
        '"' +
        (wt.id === initialType ? " selected" : "") +
        ">" +
        escapeHtml(wt.label) +
        "</option>"
      )
    }).join("")

    var editBannerHtml = editingRec
      ? '<div class="edit-banner">' +
        "<span>✏️ <strong>編集中：</strong>" +
        escapeHtml(editingRec.id) +
        "（" +
        escapeHtml(editingRec.date) +
        "）</span>" +
        '<button type="button" class="btn btn-sm" id="btn-cancel-record-edit">編集をキャンセル</button>' +
        "</div>"
      : ""

    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">' +
      (editingRec ? "✏️ 勤怠レコードの修正" : "➕ 勤怠レコードの手入力登録") +
      "</h2>" +
      '<p class="card-subtitle">打刻忘れの補完、有給休暇・遅刻早退・休日出勤の登録や修正ができます</p></div>' +
      "</div>" +
      editBannerHtml +
      '<form id="attendance-form" class="form-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-staff">スタッフ<span class="req">*</span></label>' +
      '<select id="rec-staff" required>' +
      staffOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-date">日付<span class="req">*</span></label>' +
      '<input type="date" id="rec-date" required value="' +
      escapeHtml(initialDate) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-type">勤務区分<span class="req">*</span></label>' +
      '<select id="rec-type" required>' +
      typeOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-break">休憩時間（分）</label>' +
      '<input type="number" id="rec-break" min="0" max="480" step="1" value="' +
      escapeHtml(String(initialBreak)) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-clock-in">出勤時刻</label>' +
      '<input type="time" id="rec-clock-in" value="' +
      escapeHtml(initialClockIn) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="rec-clock-out">退勤時刻</label>' +
      '<input type="time" id="rec-clock-out" value="' +
      escapeHtml(initialClockOut) +
      '" />' +
      "</div>" +
      '<div class="form-full">' +
      '<div class="calc-preview" id="form-calc-preview"></div>' +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="rec-note">備考</label>' +
      '<textarea id="rec-note" placeholder="残業理由、電車遅延、有給申請メモなど">' +
      escapeHtml(initialNote) +
      "</textarea>" +
      "</div>" +
      '<div class="form-full btn-row">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingRec ? "💾 変更を保存する" : "💾 勤怠を登録する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-form-back">一覧へ戻る</button>' +
      "</div>" +
      "</form>" +
      "</div>"

    var staffEl = document.getElementById("rec-staff")
    var typeEl = document.getElementById("rec-type")
    var inEl = document.getElementById("rec-clock-in")
    var outEl = document.getElementById("rec-clock-out")
    var breakEl = document.getElementById("rec-break")
    var previewEl = document.getElementById("form-calc-preview")

    function updateCalcPreview() {
      var tempRec = {
        staffId: staffEl.value,
        type: typeEl.value,
        clockIn: inEl.value,
        clockOut: outEl.value,
        breakMinutes: Number(breakEl.value) || 0,
      }
      var isPaidLeave = tempRec.type === "paid_leave"
      inEl.disabled = isPaidLeave
      outEl.disabled = isPaidLeave
      breakEl.disabled = isPaidLeave

      var metrics = calcRecordMetrics(tempRec)
      previewEl.innerHTML =
        '<div><div class="calc-item-label">所定労働時間</div><div class="calc-item-value">' +
        metrics.scheduledHours +
        "時間/日</div></div>" +
        '<div><div class="calc-item-label">自動計算：実働時間</div><div class="calc-item-value is-primary">' +
        (isPaidLeave
          ? "有給（0時間00分）"
          : metrics.isWorking
            ? "勤務中（退勤未入力）"
            : escapeHtml(formatMinutesJP(metrics.workMinutes))) +
        "</div></div>" +
        '<div><div class="calc-item-label">自動計算：残業時間</div><div class="calc-item-value' +
        (metrics.overtimeMinutes > 0 ? " is-warning" : "") +
        '">' +
        (isPaidLeave || metrics.isWorking
          ? "—"
          : escapeHtml(formatMinutesJP(metrics.overtimeMinutes))) +
        "</div></div>"
    }

    staffEl.addEventListener("change", function () {
      if (!editingRec) {
        var st = getStaffById(staffEl.value)
        if (st) {
          breakEl.value = String(st.defaultBreakMinutes)
        }
      }
      updateCalcPreview()
    })
    typeEl.addEventListener("change", updateCalcPreview)
    inEl.addEventListener("input", updateCalcPreview)
    outEl.addEventListener("input", updateCalcPreview)
    breakEl.addEventListener("input", updateCalcPreview)
    updateCalcPreview()

    var cancelEditBtn = document.getElementById("btn-cancel-record-edit")
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", function () {
        if (!window.confirm("編集内容を破棄して新規入力モードに戻りますか？")) return
        uiState.editingRecordId = null
        renderFormTab()
      })
    }

    var backBtn = document.getElementById("btn-form-back")
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        if (uiState.editingRecordId) {
          if (!window.confirm("編集をキャンセルして一覧へ戻りますか？")) return
          uiState.editingRecordId = null
        }
        switchTab("list")
      })
    }

    var formEl = document.getElementById("attendance-form")
    formEl.addEventListener("submit", function (e) {
      e.preventDefault()
      var staffId = staffEl.value
      var dateVal = document.getElementById("rec-date").value
      var typeVal = typeEl.value
      var clockInVal = typeVal === "paid_leave" ? "" : inEl.value
      var clockOutVal = typeVal === "paid_leave" ? "" : outEl.value
      var breakVal = typeVal === "paid_leave" ? 0 : Math.max(0, Number(breakEl.value) || 0)
      var noteVal = document.getElementById("rec-note").value.trim()

      if (!staffId || !dateVal) {
        showToast("スタッフと日付は必須です")
        return
      }
      if (typeVal !== "paid_leave" && !clockInVal) {
        showToast("出勤時刻を入力してください（有給休暇の場合は不要です）")
        return
      }

      var staff = getStaffById(staffId)
      var snapshot = staff
        ? staff.name
        : editingRec
          ? editingRec.staffNameSnapshot
          : "不明なスタッフ"

      if (editingRec) {
        editingRec.staffId = staffId
        editingRec.staffNameSnapshot = snapshot
        editingRec.date = dateVal
        editingRec.type = typeVal
        editingRec.clockIn = clockInVal
        editingRec.clockOut = clockOutVal
        editingRec.breakMinutes = breakVal
        editingRec.note = noteVal
        editingRec.updatedAt = new Date().toISOString()
        uiState.editingRecordId = null
        saveState()
        showToast("勤怠レコードを更新しました")
      } else {
        appState.records.unshift({
          id: generateId("att"),
          staffId: staffId,
          staffNameSnapshot: snapshot,
          date: dateVal,
          type: typeVal,
          clockIn: clockInVal,
          clockOut: clockOutVal,
          breakMinutes: breakVal,
          note: noteVal,
          updatedAt: new Date().toISOString(),
        })
        saveState()
        showToast("勤怠レコードを登録しました")
      }

      switchTab("list")
    })
  }

  // ---------- Tab 3: スタッフ・所定労働設定 ----------

  function renderMasterTab() {
    var container = document.getElementById("tab-master")
    if (!container) return

    syncUiAfterStateReplace()

    var editingStaff = uiState.editingStaffId ? getStaffById(uiState.editingStaffId) : null

    var staffListHtml =
      appState.staffs.length === 0
        ? '<div class="empty-state"><p>スタッフが登録されていません。下のフォームから追加してください。</p></div>'
        : '<div class="master-list">' +
          appState.staffs
            .map(function (s) {
              return (
                '<div class="master-item">' +
                '<div class="master-info">' +
                '<div class="master-name-row">' +
                '<span class="master-name">' +
                escapeHtml(s.name) +
                "</span>" +
                '<span class="badge badge-neutral">' +
                escapeHtml(s.employmentType) +
                "</span>" +
                "</div>" +
                '<div class="master-desc">所定労働：' +
                s.scheduledHours +
                "時間/日 ・ デフォルト休憩：" +
                s.defaultBreakMinutes +
                "分</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-sm btn-secondary" data-edit-staff="' +
                escapeHtml(s.id) +
                '">✏️ 編集</button>' +
                '<button type="button" class="btn btn-sm btn-danger" data-delete-staff="' +
                escapeHtml(s.id) +
                '">🗑️ 削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"

    var empOptions = EMPLOYMENT_TYPES.map(function (et) {
      var selected = editingStaff ? editingStaff.employmentType === et : et === "正社員"
      return (
        '<option value="' +
        escapeHtml(et) +
        '"' +
        (selected ? " selected" : "") +
        ">" +
        escapeHtml(et) +
        "</option>"
      )
    }).join("")

    var staffEditBanner = editingStaff
      ? '<div class="edit-banner">' +
        "<span>✏️ <strong>スタッフ編集中：</strong>" +
        escapeHtml(editingStaff.name) +
        "</span>" +
        '<button type="button" class="btn btn-sm" id="btn-cancel-staff-edit">キャンセル</button>' +
        "</div>"
      : ""

    // Monthly Summary Table
    var months = getAvailableMonths()
    if (uiState.summaryMonth !== "all" && months.indexOf(uiState.summaryMonth) === -1) {
      uiState.summaryMonth = "all"
    }
    var summaryMonthOptions =
      '<option value="all">全期間</option>' +
      months
        .map(function (ym) {
          return (
            '<option value="' +
            escapeHtml(ym) +
            '"' +
            (ym === uiState.summaryMonth ? " selected" : "") +
            ">" +
            escapeHtml(ym) +
            "</option>"
          )
        })
        .join("")

    var summaryRows = appState.staffs.map(function (s) {
      var staffRecs = appState.records.filter(function (r) {
        if (r.staffId !== s.id) return false
        if (uiState.summaryMonth !== "all" && r.date.slice(0, 7) !== uiState.summaryMonth) {
          return false
        }
        return true
      })
      var days = 0
      var paidLeaves = 0
      var workMin = 0
      var overtimeMin = 0
      staffRecs.forEach(function (r) {
        if (r.type === "paid_leave") {
          paidLeaves += 1
        } else {
          days += 1
        }
        var m = calcRecordMetrics(r, s)
        workMin += m.workMinutes
        overtimeMin += m.overtimeMinutes
      })
      return {
        staff: s,
        days: days,
        paidLeaves: paidLeaves,
        workMin: workMin,
        overtimeMin: overtimeMin,
      }
    })

    var grandDays = 0
    var grandPaid = 0
    var grandWork = 0
    var grandOvertime = 0
    summaryRows.forEach(function (row) {
      grandDays += row.days
      grandPaid += row.paidLeaves
      grandWork += row.workMin
      grandOvertime += row.overtimeMin
    })

    var summaryTableHtml =
      appState.staffs.length === 0
        ? '<div class="empty-state"><p>集計対象のスタッフがいません。</p></div>'
        : '<div class="table-wrap">' +
          '<table class="summary-table">' +
          "<thead><tr>" +
          "<th>スタッフ</th>" +
          '<th class="num">出勤日数</th>' +
          '<th class="num">有給</th>' +
          '<th class="num">総実働</th>' +
          '<th class="num">残業合計</th>' +
          "</tr></thead>" +
          "<tbody>" +
          summaryRows
            .map(function (row) {
              return (
                "<tr>" +
                "<td><strong>" +
                escapeHtml(row.staff.name) +
                '</strong><br><span class="master-desc">' +
                escapeHtml(row.staff.employmentType) +
                " / 所定" +
                row.staff.scheduledHours +
                "h</span></td>" +
                '<td class="num">' +
                row.days +
                "日</td>" +
                '<td class="num">' +
                row.paidLeaves +
                "日</td>" +
                '<td class="num">' +
                escapeHtml(formatMinutesJP(row.workMin)) +
                "</td>" +
                '<td class="num' +
                (row.overtimeMin > 0 ? " text-overtime" : "") +
                '">' +
                escapeHtml(formatMinutesJP(row.overtimeMin)) +
                "</td>" +
                "</tr>"
              )
            })
            .join("") +
          "</tbody>" +
          "<tfoot><tr>" +
          "<td>合計</td>" +
          '<td class="num">' +
          grandDays +
          "日</td>" +
          '<td class="num">' +
          grandPaid +
          "日</td>" +
          '<td class="num">' +
          escapeHtml(formatMinutesJP(grandWork)) +
          "</td>" +
          '<td class="num' +
          (grandOvertime > 0 ? " text-overtime" : "") +
          '">' +
          escapeHtml(formatMinutesJP(grandOvertime)) +
          "</td>" +
          "</tr></tfoot>" +
          "</table>" +
          "</div>"

    container.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">👥 スタッフマスタ</h2>' +
      '<p class="card-subtitle">雇用形態・所定労働時間・デフォルト休憩を設定します（残業計算に即時反映）</p></div>' +
      "</div>" +
      staffListHtml +
      '<form id="staff-form" class="master-form">' +
      staffEditBanner +
      '<div class="master-form-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="stf-name">氏名<span class="req">*</span></label>' +
      '<input type="text" id="stf-name" required placeholder="例：山田 太郎" value="' +
      escapeHtml(editingStaff ? editingStaff.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="stf-emp">雇用形態<span class="req">*</span></label>' +
      '<select id="stf-emp" required>' +
      empOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="stf-hours">所定労働時間（時間/日）<span class="req">*</span></label>' +
      '<input type="number" id="stf-hours" required min="0.5" max="24" step="0.5" value="' +
      escapeHtml(String(editingStaff ? editingStaff.scheduledHours : 8)) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="stf-break">デフォルト休憩（分）<span class="req">*</span></label>' +
      '<input type="number" id="stf-break" required min="0" max="240" step="5" value="' +
      escapeHtml(String(editingStaff ? editingStaff.defaultBreakMinutes : 60)) +
      '" />' +
      "</div>" +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingStaff ? "💾 スタッフ情報を更新" : "➕ スタッフを追加") +
      "</button>" +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">📊 スタッフ別 月次集計サマリー</h2>' +
      '<p class="card-subtitle">各スタッフの出勤日数・総実働・残業合計をリアルタイム集計</p></div>' +
      '<div class="field-group" style="min-width:130px">' +
      '<select id="summary-month" aria-label="集計対象月">' +
      summaryMonthOptions +
      "</select>" +
      "</div>" +
      "</div>" +
      summaryTableHtml +
      "</div>" +
      "</div>"

    // Wire events
    var summaryMonthSel = document.getElementById("summary-month")
    if (summaryMonthSel) {
      summaryMonthSel.addEventListener("change", function () {
        uiState.summaryMonth = summaryMonthSel.value
        renderMasterTab()
      })
    }

    container.querySelectorAll("[data-edit-staff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        uiState.editingStaffId = btn.getAttribute("data-edit-staff")
        renderMasterTab()
      })
    })

    container.querySelectorAll("[data-delete-staff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var stfId = btn.getAttribute("data-delete-staff")
        var stf = getStaffById(stfId)
        if (!stf) return
        var linkedCount = appState.records.filter(function (r) {
          return r.staffId === stfId
        }).length
        var msg =
          "スタッフ「" +
          stf.name +
          "」をマスタから削除しますか？" +
          (linkedCount > 0
            ? "\n※このスタッフに紐づく勤怠レコードが" +
              linkedCount +
              "件あります（履歴レコード自体は保持されます）。"
            : "")
        if (!window.confirm(msg)) return

        appState.staffs = appState.staffs.filter(function (s) {
          return s.id !== stfId
        })
        syncUiAfterStateReplace()
        saveState()
        renderMasterTab()
        showToast("スタッフ「" + stf.name + "」を削除しました")
      })
    })

    var cancelStaffBtn = document.getElementById("btn-cancel-staff-edit")
    if (cancelStaffBtn) {
      cancelStaffBtn.addEventListener("click", function () {
        if (!window.confirm("スタッフ編集をキャンセルしますか？")) return
        uiState.editingStaffId = null
        renderMasterTab()
      })
    }

    var staffForm = document.getElementById("staff-form")
    staffForm.addEventListener("submit", function (e) {
      e.preventDefault()
      var nameVal = document.getElementById("stf-name").value.trim()
      var empVal = document.getElementById("stf-emp").value
      var hoursVal = Number(document.getElementById("stf-hours").value)
      var breakVal = Number(document.getElementById("stf-break").value)

      if (!nameVal) {
        showToast("スタッフ氏名を入力してください")
        return
      }
      if (isNaN(hoursVal) || hoursVal < 0.5 || hoursVal > 24) {
        showToast("所定労働時間は0.5〜24時間の範囲で入力してください")
        return
      }
      if (isNaN(breakVal) || breakVal < 0 || breakVal > 240) {
        showToast("デフォルト休憩は0〜240分の範囲で入力してください")
        return
      }

      if (editingStaff) {
        editingStaff.name = nameVal
        editingStaff.employmentType = empVal
        editingStaff.scheduledHours = hoursVal
        editingStaff.defaultBreakMinutes = breakVal
        // Update snapshot on existing records for consistency
        appState.records.forEach(function (r) {
          if (r.staffId === editingStaff.id) {
            r.staffNameSnapshot = nameVal
          }
        })
        uiState.editingStaffId = null
        saveState()
        renderMasterTab()
        showToast("スタッフ「" + nameVal + "」の情報を更新しました")
      } else {
        var newStaff = {
          id: generateId("stf"),
          name: nameVal,
          employmentType: empVal,
          scheduledHours: hoursVal,
          defaultBreakMinutes: breakVal,
        }
        appState.staffs.push(newStaff)
        if (!uiState.punchStaffId) {
          uiState.punchStaffId = newStaff.id
        }
        saveState()
        renderMasterTab()
        showToast("スタッフ「" + nameVal + "」を追加しました")
      }
    })
  }

  // ---------- Tab 4: データ管理 ----------

  function escapeCsvCell(val) {
    var s = val === null || val === undefined ? "" : String(val)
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

  function exportPayrollCsv() {
    var headers = [
      "レコードID",
      "日付",
      "スタッフ名",
      "雇用形態",
      "勤務区分",
      "出勤時刻",
      "退勤時刻",
      "休憩(分)",
      "実働(分)",
      "実働(時間)",
      "所定労働(時間)",
      "残業(分)",
      "残業(時間)",
      "備考",
    ]
    var sorted = appState.records.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date.localeCompare(b.date)
      return (a.clockIn || "").localeCompare(b.clockIn || "")
    })

    var lines = [headers.map(escapeCsvCell).join(",")]
    sorted.forEach(function (rec) {
      var staff = getStaffById(rec.staffId)
      var staffName = staff ? staff.name : rec.staffNameSnapshot || "不明"
      var empType = staff ? staff.employmentType : ""
      var wtLabel = WORK_TYPE_MAP[rec.type] ? WORK_TYPE_MAP[rec.type].label : rec.type
      var metrics = calcRecordMetrics(rec, staff)

      var row = [
        rec.id,
        rec.date,
        staffName,
        empType,
        wtLabel,
        rec.clockIn || "",
        rec.clockOut || "",
        rec.type === "paid_leave" ? 0 : rec.breakMinutes,
        metrics.workMinutes,
        formatMinutesDecimal(metrics.workMinutes),
        metrics.scheduledHours,
        metrics.overtimeMinutes,
        formatMinutesDecimal(metrics.overtimeMinutes),
        rec.note || "",
      ]
      lines.push(row.map(escapeCsvCell).join(","))
    })

    var bom = "\uFEFF"
    var ymd = formatDateYMD(new Date()).replace(/-/g, "")
    downloadFile(
      bom + lines.join("\r\n"),
      "kintai-payroll-" + ymd + ".csv",
      "text/csv;charset=utf-8",
    )
    showToast("給与計算用CSV（UTF-8 BOM付）を出力しました")
  }

  function exportSummaryCsv() {
    var headers = [
      "スタッフ名",
      "雇用形態",
      "所定労働(時間/日)",
      "出勤日数",
      "有給日数",
      "総実働(分)",
      "総実働(時間)",
      "残業合計(分)",
      "残業合計(時間)",
    ]
    var lines = [headers.map(escapeCsvCell).join(",")]

    appState.staffs.forEach(function (s) {
      var recs = appState.records.filter(function (r) {
        return r.staffId === s.id
      })
      var days = 0
      var paid = 0
      var workMin = 0
      var overtimeMin = 0
      recs.forEach(function (r) {
        if (r.type === "paid_leave") paid += 1
        else days += 1
        var m = calcRecordMetrics(r, s)
        workMin += m.workMinutes
        overtimeMin += m.overtimeMinutes
      })
      lines.push(
        [
          s.name,
          s.employmentType,
          s.scheduledHours,
          days,
          paid,
          workMin,
          formatMinutesDecimal(workMin),
          overtimeMin,
          formatMinutesDecimal(overtimeMin),
        ]
          .map(escapeCsvCell)
          .join(","),
      )
    })

    var bom = "\uFEFF"
    var ymd = formatDateYMD(new Date()).replace(/-/g, "")
    downloadFile(
      bom + lines.join("\r\n"),
      "kintai-summary-" + ymd + ".csv",
      "text/csv;charset=utf-8",
    )
    showToast("スタッフ別集計CSV（UTF-8 BOM付）を出力しました")
  }

  function exportJsonBackup() {
    var ymd = formatDateYMD(new Date()).replace(/-/g, "")
    downloadFile(
      JSON.stringify(appState, null, 2),
      "kingoftime-daitai-backup-" + ymd + ".json",
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました")
  }

  function handleJsonImport(file) {
    if (!file) return
    var reader = new FileReader()
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""))
        var normalized = normalizeState(parsed)
        if (!normalized) {
          showToast("無効なJSONファイルです（勤怠バックアップ形式ではありません）")
          return
        }
        var ok = window.confirm(
          "選択したJSONファイルで現在のデータを上書き復元しますか？\n\n読み込み予定：スタッフ " +
            normalized.staffs.length +
            "名 / 勤怠レコード " +
            normalized.records.length +
            "件",
        )
        if (!ok) return
        appState = normalized
        syncUiAfterStateReplace()
        saveState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました")
      } catch (err) {
        showToast("JSONの読み込みに失敗しました")
      }
    }
    reader.readAsText(file, "utf-8")
  }

  function renderDataTab() {
    var container = document.getElementById("tab-data")
    if (!container) return

    var fsDesc = fsState.dirHandle
      ? "現在「" + escapeHtml(fsState.folderName) + "/" + DATA_FILE_NAME + "」へ自動保存中です。"
      : fsState.supported
        ? "PC版のChrome / Edgeでは、任意のローカルフォルダを選択すると打刻・編集のたびに自動でJSON保存されます（ブラウザ履歴削除による消失を防止）。"
        : "現在ご利用のブラウザはフォルダ自動保存に非対応のため、ブラウザ内（localStorage）に自動保存されています。下のJSONバックアップを定期的に保存してください。"

    var fsButtons = fsState.dirHandle
      ? '<button type="button" class="btn btn-secondary" id="data-btn-connect">📂 保存先フォルダを変更</button>' +
        '<button type="button" class="btn" id="data-btn-disconnect">連携を解除</button>'
      : fsState.savedHandle
        ? '<button type="button" class="btn btn-primary" id="data-btn-reconnect">🔄 前回のフォルダに再接続</button>' +
          '<button type="button" class="btn btn-secondary" id="data-btn-connect">📂 別フォルダを選択</button>'
        : fsState.supported
          ? '<button type="button" class="btn btn-primary" id="data-btn-connect">📂 保存先フォルダを選択</button>'
          : ""

    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">⚙️ データ管理・エクスポート</h2>' +
      '<p class="card-subtitle">現在の登録件数：スタッフ ' +
      appState.staffs.length +
      "名 ／ 勤怠レコード " +
      appState.records.length +
      "件</p></div>" +
      "</div>" +
      '<div class="data-grid">' +
      '<div class="data-box">' +
      "<h3>📂 PCフォルダ自動保存（Chrome / Edge）</h3>" +
      "<p>" +
      fsDesc +
      "</p>" +
      (fsButtons ? '<div class="btn-row">' + fsButtons + "</div>" : "") +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📊 給与計算用 CSV エクスポート</h3>" +
      "<p>Excelで文字化けしない UTF-8 BOM 形式で出力します。給与計算ソフトへの取り込みや社労士への共有に利用できます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-primary" id="btn-export-csv">📥 勤怠明細CSVを出力</button>' +
      '<button type="button" class="btn btn-secondary" id="btn-export-summary-csv">📥 スタッフ別集計CSV</button>' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>💾 JSON バックアップ出力・復元</h3>" +
      "<p>スタッフマスタと勤怠レコードをまとめて1つのJSONファイルに保存・復元できます。端末移行時にも使えます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary" id="btn-export-json">💾 JSONを保存</button>' +
      '<button type="button" class="btn" id="btn-import-json">📂 JSONから復元</button>' +
      '<input type="file" id="input-import-json" class="file-input-hidden" accept=".json,application/json" />' +
      "</div>" +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>⚠️ サンプル再投入・データ初期化</h3>" +
      "<p>動作確認用のサンプルデータ（スタッフ3名・勤怠8件）を再投入するか、すべてのデータを0件に初期化します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning" id="btn-reseed-sample">🔄 サンプルデータを再投入</button>' +
      '<button type="button" class="btn btn-danger" id="btn-clear-all">🗑️ 全データを初期化</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>"

    var btnConnect = document.getElementById("data-btn-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectFolder)
    var btnReconnect = document.getElementById("data-btn-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectSavedFolder)
    var btnDisconnect = document.getElementById("data-btn-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectFolder)

    document.getElementById("btn-export-csv").addEventListener("click", exportPayrollCsv)
    document.getElementById("btn-export-summary-csv").addEventListener("click", exportSummaryCsv)
    document.getElementById("btn-export-json").addEventListener("click", exportJsonBackup)

    var fileInput = document.getElementById("input-import-json")
    document.getElementById("btn-import-json").addEventListener("click", function () {
      fileInput.value = ""
      fileInput.click()
    })
    fileInput.addEventListener("change", function () {
      if (fileInput.files && fileInput.files[0]) {
        handleJsonImport(fileInput.files[0])
      }
    })

    document.getElementById("btn-reseed-sample").addEventListener("click", function () {
      var ok = window.confirm(
        "現在のデータを上書きして、サンプルデータ（スタッフ3名・勤怠8件）を再投入しますか？",
      )
      if (!ok) return
      appState = createSampleData()
      uiState.filterSearch = ""
      uiState.filterStaffId = "all"
      uiState.filterType = "all"
      uiState.filterMonth = "all"
      uiState.summaryMonth = "all"
      uiState.editingRecordId = null
      uiState.editingStaffId = null
      syncUiAfterStateReplace()
      saveState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    document.getElementById("btn-clear-all").addEventListener("click", function () {
      var ok = window.confirm(
        "すべてのスタッフマスタと勤怠レコードを削除して0件に初期化します。\nよろしいですか？（必要な場合は先にJSONバックアップを保存してください）",
      )
      if (!ok) return
      appState = {
        version: 1,
        staffs: [],
        records: [],
      }
      uiState.punchStaffId = ""
      uiState.filterSearch = ""
      uiState.filterStaffId = "all"
      uiState.filterType = "all"
      uiState.filterMonth = "all"
      uiState.summaryMonth = "all"
      uiState.editingRecordId = null
      uiState.editingStaffId = null
      saveState()
      renderAll()
      showToast("全データを初期化しました")
    })
  }

  // ---------- Live Clock Ticker ----------

  function startClockTicker() {
    setInterval(function () {
      var dateEl = document.getElementById("live-clock-date")
      var timeEl = document.getElementById("live-clock-time")
      if (!dateEl || !timeEl) return
      var now = new Date()
      dateEl.textContent = formatDateWithWeekday(formatDateYMD(now))
      timeEl.textContent = formatCurrentTimeHMS(now)
    }, 1000)
  }

  // ---------- Bootstrap ----------

  function renderAll() {
    renderStorageBar()
    if (uiState.activeTab === "list") renderListTab()
    if (uiState.activeTab === "form") renderFormTab()
    if (uiState.activeTab === "master") renderMasterTab()
    if (uiState.activeTab === "data") renderDataTab()
  }

  function init() {
    document.querySelectorAll("#main-tabs .tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetTab = btn.getAttribute("data-tab")
        if (targetTab) switchTab(targetTab)
      })
    })

    renderAll()
    startClockTicker()
    initSavedFolderHandle()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
