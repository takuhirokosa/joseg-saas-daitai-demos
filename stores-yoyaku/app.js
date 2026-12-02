;(function () {
  "use strict"

  var Logic = window.BookingLogic
  if (!Logic) {
    throw new Error("BookingLogic が読み込まれていません。")
  }

  var WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"]

  var appState = loadState()
  var currentMode = "customer" // 'customer' | 'admin'
  var currentAdminTab = "reservations"
  var toastTimer = null

  var initialToday = Logic.formatDateYMD(new Date())
  var initialDateObj = Logic.parseDateYMD(initialToday)
  var firstActiveMenu = appState.menus.find(function (m) {
    return m.active !== false
  })

  var bookingDraft = {
    step: 1,
    menuId: firstActiveMenu ? firstActiveMenu.id : "",
    staffId: "any",
    viewYear: initialDateObj.getFullYear(),
    viewMonth: initialDateObj.getMonth(), // 0-11
    selectedDate: initialToday,
    startTime: "",
    customerName: "",
    customerKana: "",
    customerPhone: "",
    customerEmail: "",
    note: "",
    selectedTicketId: "",
    completedReservationId: null,
  }

  var adminUi = {
    filterDate: "",
    filterStatus: "all",
    filterStaffId: "all",
    lastPromotion: null, // { reservationId, customerName, warning }
    icsImportMessage: "",
    icsTargetStaffId: appState.staffs[0] ? appState.staffs[0].id : "all",
    customerSearch: "",
    selectedCustomerId: appState.customers[0] ? appState.customers[0].id : "",
    receiptReservationId: appState.reservations[0] ? appState.reservations[0].id : "",
    receiptAddressee: "",
    receiptNote: "",
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(Logic.STORAGE_KEY)
      if (raw) {
        var imported = Logic.importStateJSON(raw)
        if (imported.ok) {
          return imported.state
        }
      }
    } catch (e) {
      // localStorage 不可または破損時はサンプルデータで初期化
    }
    var sample = Logic.createSampleData()
    saveState(sample)
    return sample
  }

  var DATA_FILE_NAME = "yoyaku-data.json"
  var FS_DB_NAME = "yoyaku_note_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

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

  function formatTimeHMS(date) {
    var pad = function (n) {
      return String(n).padStart(2, "0")
    }
    return pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds())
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
        var imported = Logic.importStateJSON(text)
        if (imported.ok) {
          var shouldLoad = isReconnect
            ? true
            : window.confirm(
                "選んだフォルダに既存の予約データ（" +
                  DATA_FILE_NAME +
                  "）が見つかりました。\n\n" +
                  "「OK」：既存の予約データを読み込んで続ける\n" +
                  "「キャンセル」：現在の画面データで上書き保存する",
              )
          if (shouldLoad) {
            appState = imported.state
            try {
              window.localStorage.setItem(Logic.STORAGE_KEY, Logic.exportStateJSON(appState))
            } catch (e) {
              // noop
            }
            adminUi.lastPromotion = null
            adminUi.receiptAddressee = ""
            adminUi.receiptNote = ""
            return true
          }
        }
        return false
      })
      .catch(function () {
        // ファイル未作成時は新規作成へ進む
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
            queueWriteToPcFolder(Logic.exportStateJSON(appState))
            showToast(
              "フォルダ「" +
                fsState.folderName +
                "/" +
                DATA_FILE_NAME +
                "」への自動保存を開始しました。",
            )
            renderAll()
          }
        })
      })
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast(
        "このブラウザはPCフォルダ自動保存に非対応です。PC版Chrome/Edgeをご利用いただくか、JSONバックアップをご利用ください。",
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
      showToast("PCフォルダの自動保存を解除しました（今後はブラウザ内に保存されます）。")
      renderStorageBar()
      if (currentMode === "admin" && currentAdminTab === "settings") {
        renderAdminView()
      }
    })
  }

  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return

    bar.classList.remove("is-connected", "is-reconnect")

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      var timeNote = fsState.lastSavedAt
        ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）"
        : ""
      bar.innerHTML =
        '<div class="storage-bar-inner">' +
        '<div class="storage-bar-text">' +
        "<strong>✅ 店舗内台帳モード（PCフォルダ自動保存中）：</strong>" +
        "<span>「" +
        escapeHtml(fsState.folderName) +
        "/" +
        DATA_FILE_NAME +
        "」" +
        timeNote +
        "｜電話・LINE予約は左の「予約入力」からスタッフが代理登録して使えます。</span>" +
        "</div>" +
        '<div class="storage-bar-actions">' +
        '<button type="button" id="btn-bar-change-folder" class="btn btn-sm">📁 フォルダ変更</button>' +
        '<button type="button" id="btn-bar-disconnect-folder" class="btn btn-sm">接続解除</button>' +
        "</div>" +
        "</div>"
      document.getElementById("btn-bar-change-folder").addEventListener("click", connectPcFolder)
      document
        .getElementById("btn-bar-disconnect-folder")
        .addEventListener("click", disconnectPcFolder)
      return
    }

    if (fsState.supported && fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      bar.innerHTML =
        '<div class="storage-bar-inner">' +
        '<div class="storage-bar-text">' +
        "<strong>📁 前回の保存先フォルダ「" +
        escapeHtml(fsState.folderName) +
        "」が記録されています</strong>" +
        "<span>（1クリックで店舗内台帳の自動保存を再開できます）</span>" +
        "</div>" +
        '<div class="storage-bar-actions">' +
        '<button type="button" id="btn-bar-reconnect-folder" class="btn btn-sm btn-primary">🔄 再接続して自動保存を再開</button>' +
        '<button type="button" id="btn-bar-pick-folder" class="btn btn-sm">別のフォルダを選ぶ</button>' +
        "</div>" +
        "</div>"
      document
        .getElementById("btn-bar-reconnect-folder")
        .addEventListener("click", reconnectPcFolder)
      document.getElementById("btn-bar-pick-folder").addEventListener("click", connectPcFolder)
      return
    }

    if (fsState.supported) {
      bar.classList.add("is-reconnect")
      bar.innerHTML =
        '<div class="storage-bar-inner">' +
        '<div class="storage-bar-text">' +
        "<strong>💡 店舗内台帳・体験版：</strong>" +
        "<span>電話・LINE・店頭でお客様から聞いた予約を、スタッフが左の「予約入力」から代わりに入れてそのまま現場で使えます（右の「PCフォルダ自動保存」で履歴削除も安心）。※このURLをお客様へ送ってもお店へは届きません。</span>" +
        "</div>" +
        '<div class="storage-bar-actions">' +
        '<button type="button" id="btn-bar-pick-folder" class="btn btn-sm btn-primary">📁 PCの指定フォルダへ自動保存</button>' +
        "</div>" +
        "</div>"
      document.getElementById("btn-bar-pick-folder").addEventListener("click", connectPcFolder)
      return
    }

    bar.classList.add("is-reconnect")
    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-bar-text">' +
      "<strong>💡 店舗内台帳・体験版：</strong>" +
      "<span>電話・LINE・店頭でお客様から聞いた予約を、スタッフが左の「予約入力」から代わりに入れて使えます（PC版Chrome/Edgeなら指定フォルダ自動保存に対応）。※このURLをお客様へ送ってもお店へは届きません。</span>" +
      "</div>" +
      '<div class="storage-bar-actions">' +
      '<button type="button" id="btn-bar-quick-backup" class="btn btn-sm btn-primary">💾 今すぐバックアップ保存</button>' +
      "</div>" +
      "</div>"
    document.getElementById("btn-bar-quick-backup").addEventListener("click", function () {
      var todayCompact = Logic.formatDateYMD(new Date()).replace(/-/g, "")
      downloadFile(
        "booking_backup_" + todayCompact + ".json",
        Logic.exportStateJSON(appState),
        "application/json;charset=utf-8",
      )
      showToast("全データのJSONバックアップを保存しました。")
    })
  }

  function saveState(nextState) {
    appState = nextState
    var serialized = Logic.exportStateJSON(appState)
    try {
      window.localStorage.setItem(Logic.STORAGE_KEY, serialized)
    } catch (e) {
      // ストレージ容量超過等の例外を安全に吸収
    }
    if (fsState.dirHandle) {
      queueWriteToPcFolder(serialized)
    }
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    return "¥" + (Number(amount) || 0).toLocaleString("ja-JP")
  }

  function showToast(message) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(function () {
      el.classList.add("hidden")
    }, 3200)
  }

  function copyToClipboard(text, successMessage) {
    var msg = successMessage || "クリップボードにコピーしました。"
    var fallback = function () {
      var ta = document.createElement("textarea")
      ta.value = text
      ta.setAttribute("readonly", "")
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
      } catch (e) {
        // noop
      }
      document.body.removeChild(ta)
      showToast(msg)
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(
        function () {
          showToast(msg)
        },
        function () {
          fallback()
        },
      )
    } else {
      fallback()
    }
  }

  function downloadFile(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" })
    var url = URL.createObjectURL(blob)
    var a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.setTimeout(function () {
      URL.revokeObjectURL(url)
    }, 1000)
  }

  function ensureValidSelections() {
    var activeMenus = appState.menus.filter(function (m) {
      return m.active !== false
    })
    if (
      !activeMenus.some(function (m) {
        return m.id === bookingDraft.menuId
      })
    ) {
      bookingDraft.menuId = activeMenus[0] ? activeMenus[0].id : ""
    }
    var activeStaffs = Logic.getActiveStaffs(appState)
    if (
      bookingDraft.staffId !== "any" &&
      !activeStaffs.some(function (s) {
        return s.id === bookingDraft.staffId
      })
    ) {
      bookingDraft.staffId = "any"
    }
    if (
      !appState.customers.some(function (c) {
        return c.id === adminUi.selectedCustomerId
      })
    ) {
      adminUi.selectedCustomerId = appState.customers[0] ? appState.customers[0].id : ""
    }
    if (
      !appState.reservations.some(function (r) {
        return r.id === adminUi.receiptReservationId
      })
    ) {
      adminUi.receiptReservationId = appState.reservations[0] ? appState.reservations[0].id : ""
    }
  }

  function renderAll() {
    ensureValidSelections()
    renderStorageBar()
    var shopLabel = (appState.settings && appState.settings.shopName) || "カルテ＆予約ノート"
    var demoPrefix = fsState.dirHandle ? "" : "【店舗内台帳・体験版】"
    var headerShop = document.getElementById("header-shop-name")
    if (headerShop) {
      headerShop.textContent = demoPrefix + shopLabel
    }
    document.title = demoPrefix + shopLabel + " | 予約管理"

    var btnCustomer = document.getElementById("btn-mode-customer")
    var btnAdmin = document.getElementById("btn-mode-admin")
    var viewCustomer = document.getElementById("view-customer")
    var viewAdmin = document.getElementById("view-admin")

    if (currentMode === "customer") {
      btnCustomer.classList.add("active")
      btnAdmin.classList.remove("active")
      viewCustomer.classList.remove("hidden")
      viewAdmin.classList.add("hidden")
      renderCustomerView()
    } else {
      btnCustomer.classList.remove("active")
      btnAdmin.classList.add("active")
      viewCustomer.classList.add("hidden")
      viewAdmin.classList.remove("hidden")
      renderAdminView()
    }
  }

  /* =========================================================================
   * 顧客向け予約画面 (S-01 〜 S-04)
   * ========================================================================= */
  function renderStepBar() {
    var items = document.querySelectorAll("#booking-steps .step-item")
    items.forEach(function (el) {
      var stepNum = parseInt(el.getAttribute("data-step"), 10)
      el.classList.remove("active", "done")
      if (stepNum === bookingDraft.step) el.classList.add("active")
      else if (stepNum < bookingDraft.step) el.classList.add("done")
    })
  }

  function renderCustomerView() {
    renderStepBar()
    var container = document.getElementById("customer-content")
    if (!container) return

    if (bookingDraft.step === 1) {
      renderS01(container)
    } else if (bookingDraft.step === 2) {
      renderS02(container)
    } else if (bookingDraft.step === 3) {
      renderS03(container)
    } else {
      renderS04(container)
    }
  }

  function renderS01(container) {
    var activeMenus = appState.menus.filter(function (m) {
      return m.active !== false
    })
    var activeStaffs = Logic.getActiveStaffs(appState)

    var menuHtml =
      activeMenus.length === 0
        ? '<p class="muted">現在予約可能なメニューがありません。店舗管理画面からメニューを登録してください。</p>'
        : activeMenus
            .map(function (m) {
              var selected = m.id === bookingDraft.menuId ? "selected" : ""
              var capLabel = (m.capacity || 1) > 1 ? "定員 " + m.capacity + "名" : "個人枠"
              return (
                '<button type="button" class="select-card ' +
                selected +
                '" data-select-menu="' +
                escapeHtml(m.id) +
                '">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                "<strong>" +
                escapeHtml(m.name) +
                "</strong>" +
                "<strong>" +
                formatYen(m.price) +
                ' <span class="muted">（税込）</span></strong>' +
                "</div>" +
                '<div class="btn-row" style="gap:6px;">' +
                '<span class="badge badge-primary">' +
                escapeHtml(m.durationMin) +
                "分</span>" +
                '<span class="badge badge-accent">' +
                capLabel +
                "</span>" +
                (m.ticketEligible
                  ? '<span class="badge badge-success">🎟️ 回数券可</span>'
                  : '<span class="badge badge-muted">回数券対象外</span>') +
                "</div>" +
                (m.description
                  ? '<div class="muted">' + escapeHtml(m.description) + "</div>"
                  : "") +
                "</button>"
              )
            })
            .join("")

    var staffHtml =
      '<button type="button" class="staff-chip ' +
      (bookingDraft.staffId === "any" ? "selected" : "") +
      '" data-select-staff="any">' +
      "指名なし（空きスタッフを自動割当）" +
      "</button>" +
      activeStaffs
        .map(function (s) {
          var selected = s.id === bookingDraft.staffId ? "selected" : ""
          return (
            '<button type="button" class="staff-chip ' +
            selected +
            '" data-select-staff="' +
            escapeHtml(s.id) +
            '">' +
            escapeHtml(s.name) +
            (s.role ? ' <span class="muted">（' + escapeHtml(s.role) + "）</span>" : "") +
            "</button>"
          )
        })
        .join("")

    container.innerHTML =
      '<div class="card">' +
      '<h2 class="card-title">1. メニューを選択してください</h2>' +
      '<div class="menu-grid">' +
      menuHtml +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">2. 担当スタッフを選択してください</h2>' +
      '<div class="staff-grid">' +
      staffHtml +
      "</div>" +
      "</div>" +
      '<div class="btn-row" style="justify-content:flex-end;">' +
      '<button type="button" id="btn-to-s02" class="btn btn-primary" ' +
      (!bookingDraft.menuId ? "disabled" : "") +
      ">" +
      "日時選択へ進む →" +
      "</button>" +
      "</div>"

    container.querySelectorAll("[data-select-menu]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        bookingDraft.menuId = btn.getAttribute("data-select-menu")
        renderS01(container)
      })
    })

    container.querySelectorAll("[data-select-staff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        bookingDraft.staffId = btn.getAttribute("data-select-staff")
        renderS01(container)
      })
    })

    var nextBtn = document.getElementById("btn-to-s02")
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (!bookingDraft.menuId) return
        bookingDraft.step = 2
        renderCustomerView()
      })
    }
  }

  function renderS02(container) {
    var menu = Logic.getMenuById(appState, bookingDraft.menuId)
    if (!menu) {
      bookingDraft.step = 1
      renderCustomerView()
      return
    }

    var staffLabel =
      bookingDraft.staffId === "any"
        ? "指名なし（自動割当）"
        : (Logic.getStaffById(appState, bookingDraft.staffId) || {}).name || ""

    var year = bookingDraft.viewYear
    var month = bookingDraft.viewMonth
    var firstDay = new Date(year, month, 1)
    var firstWeekday = firstDay.getDay()
    var daysInMonth = new Date(year, month + 1, 0).getDate()

    var calCellsHtml = WEEKDAY_LABELS.map(function (w) {
      return '<div class="cal-weekday">' + w + "</div>"
    }).join("")

    for (var i = 0; i < firstWeekday; i++) {
      calCellsHtml += '<div class="cal-cell empty"></div>'
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var ymd = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0")
      var summary = Logic.getDateSummaryStatus(appState, {
        menuId: bookingDraft.menuId,
        staffId: bookingDraft.staffId,
        date: ymd,
      })
      var isSelected = ymd === bookingDraft.selectedDate
      var cls = ["cal-cell", summary.status]
      if (isSelected) cls.push("selected")

      var markClass = "cal-mark"
      if (summary.status === "available") markClass += " cal-mark-available"
      else if (summary.status === "few") markClass += " cal-mark-few"
      else if (summary.status === "waitlist") markClass += " cal-mark-waitlist"

      calCellsHtml +=
        '<button type="button" class="' +
        cls.join(" ") +
        '" data-cal-date="' +
        ymd +
        '" aria-label="' +
        ymd +
        " " +
        summary.label +
        '">' +
        '<span class="cal-day-num">' +
        day +
        "</span>" +
        '<span class="' +
        markClass +
        '">' +
        summary.mark +
        "</span>" +
        "</button>"
    }

    var slots = Logic.generateDaySlots(appState, {
      menuId: bookingDraft.menuId,
      staffId: bookingDraft.staffId,
      date: bookingDraft.selectedDate,
    })

    var selectedWeekday = WEEKDAY_LABELS[Logic.getWeekday(bookingDraft.selectedDate)] || ""
    var slotsHtml = ""

    if (slots.length === 0) {
      slotsHtml =
        '<p class="muted">この日は定休日または受付対象外です。別の日付をお選びください。</p>'
    } else {
      slotsHtml =
        '<div class="slot-list">' +
        slots
          .map(function (s) {
            var btnClass = "slot-btn"
            if (s.status === "waitlist") btnClass += " slot-waitlist"
            if (s.status === "unavailable") btnClass += " slot-unavailable"
            var disabled = s.status === "unavailable" ? "disabled" : ""
            var extra = ""
            if (s.status === "waitlist") {
              extra = "（現在待ち " + s.waitlistCount + "名）"
            } else if (
              (menu.capacity || 1) > 1 &&
              (s.status === "available" || s.status === "few")
            ) {
              extra = "（残 " + s.remaining + "/" + menu.capacity + "）"
            }
            return (
              '<button type="button" class="' +
              btnClass +
              '" data-slot-time="' +
              s.startTime +
              '" ' +
              disabled +
              ">" +
              '<span class="slot-time">' +
              s.startTime +
              "〜" +
              s.endTime +
              "</span>" +
              '<span class="slot-status">' +
              escapeHtml(s.label + extra) +
              "</span>" +
              "</button>"
            )
          })
          .join("") +
        "</div>"
    }

    container.innerHTML =
      '<div class="summary-strip">' +
      "<div>" +
      "<strong>" +
      escapeHtml(menu.name) +
      "</strong>（" +
      formatYen(menu.price) +
      " / " +
      menu.durationMin +
      "分）" +
      " ／ 担当: <strong>" +
      escapeHtml(staffLabel) +
      "</strong>" +
      "</div>" +
      '<button type="button" id="btn-back-s01" class="btn btn-sm">← メニュー・スタッフ変更</button>' +
      "</div>" +
      '<div class="calendar-layout">' +
      '<div class="card">' +
      '<div class="cal-header">' +
      '<button type="button" id="btn-prev-month" class="btn btn-sm">◀ 前月</button>' +
      '<span class="cal-month-label" id="cal-month-label">' +
      year +
      "年" +
      (month + 1) +
      "月</span>" +
      '<button type="button" id="btn-next-month" class="btn btn-sm">翌月 ▶</button>' +
      "</div>" +
      '<div class="cal-grid">' +
      calCellsHtml +
      "</div>" +
      '<div class="muted" style="margin-top:10px;">◎ 空き ／ △ 残りわずか ／ ⏳ キャンセル待ち可 ／ × 不可 ／ 休 定休日</div>' +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title" id="selected-date-heading">📅 ' +
      escapeHtml(bookingDraft.selectedDate) +
      "（" +
      selectedWeekday +
      "）の予約枠</h2>" +
      slotsHtml +
      "</div>" +
      "</div>"

    document.getElementById("btn-back-s01").addEventListener("click", function () {
      bookingDraft.step = 1
      renderCustomerView()
    })

    document.getElementById("btn-prev-month").addEventListener("click", function () {
      if (bookingDraft.viewMonth === 0) {
        bookingDraft.viewYear -= 1
        bookingDraft.viewMonth = 11
      } else {
        bookingDraft.viewMonth -= 1
      }
      renderS02(container)
    })

    document.getElementById("btn-next-month").addEventListener("click", function () {
      if (bookingDraft.viewMonth === 11) {
        bookingDraft.viewYear += 1
        bookingDraft.viewMonth = 0
      } else {
        bookingDraft.viewMonth += 1
      }
      renderS02(container)
    })

    container.querySelectorAll("[data-cal-date]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        bookingDraft.selectedDate = btn.getAttribute("data-cal-date")
        var d = Logic.parseDateYMD(bookingDraft.selectedDate)
        bookingDraft.viewYear = d.getFullYear()
        bookingDraft.viewMonth = d.getMonth()
        renderS02(container)
      })
    })

    container.querySelectorAll("[data-slot-time]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        bookingDraft.startTime = btn.getAttribute("data-slot-time")
        bookingDraft.step = 3
        renderCustomerView()
      })
    })
  }

  function buildTicketSelectHtml(menu, phone, email, selectedTicketId) {
    if (!menu || !menu.ticketEligible) return ""
    var existingCustomer = Logic.findCustomerByContact(appState, phone, email)
    if (!existingCustomer) return ""
    var usableTickets = Logic.getUsableTicketsForCustomer(
      appState,
      existingCustomer.id,
      Logic.formatDateYMD(new Date()),
    )
    if (usableTickets.length === 0) return ""

    var options =
      '<option value="">回数券を使わない（店頭・オンライン決済）</option>' +
      usableTickets
        .map(function (t) {
          var expLabel = t.expiresAt ? " / 期限 " + t.expiresAt : " / 無期限"
          var sel = t.id === selectedTicketId ? "selected" : ""
          return (
            '<option value="' +
            escapeHtml(t.id) +
            '" ' +
            sel +
            ">" +
            escapeHtml(t.name) +
            "（残 " +
            t.remainingCount +
            "回" +
            expLabel +
            "）" +
            "</option>"
          )
        })
        .join("")

    return (
      '<div class="ticket-box">' +
      '<div class="sub-title">🎟️ ' +
      escapeHtml(existingCustomer.name) +
      " 様の保有回数券が見つかりました</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="input-ticket-select">使用する回数券（任意）</label>' +
      '<select id="input-ticket-select">' +
      options +
      "</select>" +
      "</div>" +
      "</div>"
    )
  }

  function renderS03(container) {
    var menu = Logic.getMenuById(appState, bookingDraft.menuId)
    if (!menu || !bookingDraft.startTime) {
      bookingDraft.step = 2
      renderCustomerView()
      return
    }

    var availability = Logic.getSlotAvailability(appState, {
      menuId: bookingDraft.menuId,
      staffId: bookingDraft.staffId,
      date: bookingDraft.selectedDate,
      startTime: bookingDraft.startTime,
    })

    var endTime = Logic.minutesToTime(
      Logic.timeToMinutes(bookingDraft.startTime) + (menu.durationMin || 60),
    )
    var assignedStaff = availability.assignedStaffId
      ? Logic.getStaffById(appState, availability.assignedStaffId)
      : null
    var staffDisplay =
      bookingDraft.staffId === "any"
        ? "指名なし（予定担当: " + (assignedStaff ? assignedStaff.name : "自動割当") + "）"
        : assignedStaff
          ? assignedStaff.name
          : ""

    var isWaitlist = availability.status === "waitlist"

    container.innerHTML =
      '<div class="card">' +
      '<h2 class="card-title">ご予約内容の確認</h2>' +
      (isWaitlist
        ? '<div class="banner banner-warning"><div>⏳ 選択された枠は現在満席のため、<strong>キャンセル待ち（順番付き自動繰り上げ）</strong>として受付いたします。</div></div>'
        : "") +
      '<div class="summary-strip" style="margin-bottom:0;">' +
      "<div>" +
      "<div><strong>日時:</strong> " +
      escapeHtml(bookingDraft.selectedDate) +
      " " +
      escapeHtml(bookingDraft.startTime) +
      "〜" +
      escapeHtml(endTime) +
      "</div>" +
      "<div><strong>メニュー:</strong> " +
      escapeHtml(menu.name) +
      "（" +
      formatYen(menu.price) +
      " 税込）</div>" +
      "<div><strong>担当:</strong> " +
      escapeHtml(staffDisplay) +
      "</div>" +
      "</div>" +
      '<button type="button" id="btn-back-s02" class="btn btn-sm">← 日時選択へ戻る</button>' +
      "</div>" +
      "</div>" +
      '<form id="booking-form" class="card">' +
      '<h2 class="card-title">お客様情報（会員登録不要）</h2>' +
      '<p class="muted" style="margin-top:0;">お名前と電話番号（またはメールアドレス）だけでご予約いただけます。</p>' +
      '<div class="form-grid">' +
      '<div class="form-group">' +
      '<label for="input-cus-name">お名前 <span class="badge badge-danger">必須</span></label>' +
      '<input type="text" id="input-cus-name" required placeholder="例: 山田 花子" value="' +
      escapeHtml(bookingDraft.customerName) +
      '">' +
      "</div>" +
      '<div class="form-group">' +
      '<label for="input-cus-kana">フリガナ（任意）</label>' +
      '<input type="text" id="input-cus-kana" placeholder="例: ヤマダ ハナコ" value="' +
      escapeHtml(bookingDraft.customerKana) +
      '">' +
      "</div>" +
      '<div class="form-group">' +
      '<label for="input-cus-phone">電話番号 <span class="badge badge-danger">必須</span></label>' +
      '<input type="tel" id="input-cus-phone" required placeholder="例: 090-1234-5678" value="' +
      escapeHtml(bookingDraft.customerPhone) +
      '">' +
      "</div>" +
      '<div class="form-group">' +
      '<label for="input-cus-email">メールアドレス（任意）</label>' +
      '<input type="email" id="input-cus-email" placeholder="例: sample@example.com" value="' +
      escapeHtml(bookingDraft.customerEmail) +
      '">' +
      "</div>" +
      "</div>" +
      '<div id="ticket-select-area">' +
      buildTicketSelectHtml(
        menu,
        bookingDraft.customerPhone,
        bookingDraft.customerEmail,
        bookingDraft.selectedTicketId,
      ) +
      "</div>" +
      '<div class="form-group">' +
      '<label for="input-cus-note">ご要望・気になる症状メモ（任意）</label>' +
      '<textarea id="input-cus-note" placeholder="例: 右肩のコリが気になります">' +
      escapeHtml(bookingDraft.note) +
      "</textarea>" +
      "</div>" +
      '<div id="booking-form-error" class="banner banner-warning hidden"></div>' +
      '<div class="btn-row" style="justify-content:space-between;">' +
      '<button type="button" id="btn-back-s02-bottom" class="btn">← 日時選択へ戻る</button>' +
      '<button type="submit" id="btn-submit-booking" class="btn btn-primary">' +
      (isWaitlist ? "⏳ キャンセル待ちを申し込む" : "✅ この内容で予約を確定する") +
      "</button>" +
      "</div>" +
      "</form>"

    function syncDraftFromInputs() {
      var nameEl = document.getElementById("input-cus-name")
      var kanaEl = document.getElementById("input-cus-kana")
      var phoneEl = document.getElementById("input-cus-phone")
      var emailEl = document.getElementById("input-cus-email")
      var noteEl = document.getElementById("input-cus-note")
      var ticketEl = document.getElementById("input-ticket-select")
      if (nameEl) bookingDraft.customerName = nameEl.value
      if (kanaEl) bookingDraft.customerKana = kanaEl.value
      if (phoneEl) bookingDraft.customerPhone = phoneEl.value
      if (emailEl) bookingDraft.customerEmail = emailEl.value
      if (noteEl) bookingDraft.note = noteEl.value
      bookingDraft.selectedTicketId = ticketEl ? ticketEl.value : ""
    }

    function refreshTicketArea() {
      syncDraftFromInputs()
      var area = document.getElementById("ticket-select-area")
      if (!area) return
      area.innerHTML = buildTicketSelectHtml(
        menu,
        bookingDraft.customerPhone,
        bookingDraft.customerEmail,
        bookingDraft.selectedTicketId,
      )
      var tSel = document.getElementById("input-ticket-select")
      if (tSel) {
        tSel.addEventListener("change", function () {
          bookingDraft.selectedTicketId = tSel.value
        })
      }
    }

    function goBackToS02() {
      syncDraftFromInputs()
      // 重要: viewYear, viewMonth, selectedDate, menuId, staffId は一切リセットしない
      bookingDraft.step = 2
      renderCustomerView()
    }

    document.getElementById("btn-back-s02").addEventListener("click", goBackToS02)
    document.getElementById("btn-back-s02-bottom").addEventListener("click", goBackToS02)
    document.getElementById("input-cus-phone").addEventListener("input", refreshTicketArea)
    document.getElementById("input-cus-email").addEventListener("input", refreshTicketArea)

    var initialTicketSel = document.getElementById("input-ticket-select")
    if (initialTicketSel) {
      initialTicketSel.addEventListener("change", function () {
        bookingDraft.selectedTicketId = initialTicketSel.value
      })
    }

    document.getElementById("booking-form").addEventListener("submit", function (e) {
      e.preventDefault()
      syncDraftFromInputs()
      var result = Logic.createReservation(appState, {
        menuId: bookingDraft.menuId,
        staffId: bookingDraft.staffId,
        date: bookingDraft.selectedDate,
        startTime: bookingDraft.startTime,
        customer: {
          name: bookingDraft.customerName,
          kana: bookingDraft.customerKana,
          phone: bookingDraft.customerPhone,
          email: bookingDraft.customerEmail,
        },
        ticketId: bookingDraft.selectedTicketId || null,
        note: bookingDraft.note,
      })

      var errEl = document.getElementById("booking-form-error")
      if (!result.ok) {
        errEl.textContent = result.error
        errEl.classList.remove("hidden")
        return
      }

      saveState(result.state)
      bookingDraft.completedReservationId = result.reservation.id
      bookingDraft.step = 4
      renderCustomerView()
      showToast(
        result.reservation.status === "waitlisted"
          ? "キャンセル待ちを受け付けました。"
          : "ご予約が確定しました。",
      )
    })
  }

  function renderS04(container) {
    var res = Logic.getReservationById(appState, bookingDraft.completedReservationId)
    if (!res) {
      bookingDraft.step = 1
      renderCustomerView()
      return
    }

    var menu = Logic.getMenuById(appState, res.menuId)
    var staff = Logic.getStaffById(appState, res.staffId)
    var customer = Logic.getCustomerById(appState, res.customerId)
    var usedTicket = res.usedTicketId ? Logic.getTicketById(appState, res.usedTicketId) : null
    var wantsTicket = res.wantsTicketId ? Logic.getTicketById(appState, res.wantsTicketId) : null
    var isWaitlist = res.status === "waitlisted"

    var confirmationText = Logic.buildConfirmationMessage(appState, res.id)
    var mailtoHref =
      "mailto:" +
      encodeURIComponent((customer && customer.email) || "") +
      "?subject=" +
      encodeURIComponent("【ご予約控え】" + res.reservationCode) +
      "&body=" +
      encodeURIComponent(confirmationText)

    var demoNoticeBanner = !fsState.dirHandle
      ? '<div class="banner banner-warning" style="margin-bottom:14px;">' +
        "<div>" +
        "<strong>💡 この端末（店舗内台帳・体験版）に記録されました（外部サーバーへの送信なし）</strong>" +
        "<div>電話・LINE予約のスタッフ代理入力としてそのまま使えます。下の「予約控えをコピー」でお客様へ案内を送れます。※このURLをお客様へ送ってもお店へ予約は届きません。</div>" +
        "</div>" +
        "</div>"
      : '<div class="banner banner-success" style="margin-bottom:14px;">' +
        "<div>" +
        "<strong>✅ PCの指定フォルダへ自動保存されました（店舗内台帳モード）</strong>" +
        "<div>下の「予約控えをコピー」を押すと、LINEやメールでお客様へそのまま案内を送れます。</div>" +
        "</div>" +
        "</div>"

    container.innerHTML =
      '<div class="card">' +
      demoNoticeBanner +
      '<div class="banner ' +
      (isWaitlist ? "banner-warning" : "banner-success") +
      '">' +
      "<div>" +
      "<strong>" +
      (isWaitlist
        ? "⏳ キャンセル待ちを受け付けました（現在の待ち順: " + res.waitlistPosition + "番目）"
        : "✅ ご予約が確定いたしました") +
      "</strong>" +
      "<div>" +
      (isWaitlist
        ? "空きが出次第、順番に自動繰り上げとなります。"
        : "当日のお越しをお待ちしております。") +
      "</div>" +
      "</div>" +
      "</div>" +
      '<table class="data-table" style="margin-bottom:16px;">' +
      "<tbody>" +
      '<tr><th>予約番号</th><td><strong id="completed-reservation-code">' +
      escapeHtml(res.reservationCode) +
      "</strong></td></tr>" +
      "<tr><th>日時</th><td>" +
      escapeHtml(res.date) +
      " " +
      escapeHtml(res.startTime) +
      "〜" +
      escapeHtml(res.endTime) +
      "</td></tr>" +
      "<tr><th>メニュー</th><td>" +
      escapeHtml(menu ? menu.name : "") +
      "（" +
      formatYen(menu ? menu.price : 0) +
      " 税込）</td></tr>" +
      "<tr><th>担当スタッフ</th><td>" +
      escapeHtml(staff ? staff.name : "") +
      "</td></tr>" +
      "<tr><th>お客様名</th><td>" +
      escapeHtml(customer ? customer.name : "") +
      " 様</td></tr>" +
      (usedTicket
        ? "<tr><th>回数券</th><td>🎟️ " +
          escapeHtml(usedTicket.name) +
          " を1回消化（残り <strong>" +
          usedTicket.remainingCount +
          "回</strong>）</td></tr>"
        : "") +
      (wantsTicket && isWaitlist
        ? "<tr><th>希望回数券</th><td>🎟️ " +
          escapeHtml(wantsTicket.name) +
          "（繰り上げ確定時に自動消化されます）</td></tr>"
        : "") +
      (menu && menu.meetingUrl
        ? '<tr><th>オンライン参加URL</th><td><a href="' +
          escapeHtml(menu.meetingUrl) +
          '" target="_blank" rel="noopener noreferrer">' +
          escapeHtml(menu.meetingUrl) +
          "</a></td></tr>"
        : "") +
      "</tbody>" +
      "</table>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-download-ics" class="btn btn-primary">📅 カレンダーに追加 (.ics)</button>' +
      '<button type="button" id="btn-copy-confirm" class="btn">📋 予約控えをコピー</button>' +
      '<a href="' +
      mailtoHref +
      '" class="btn">✉️ メールアプリで控えを開く</a>' +
      (menu && menu.paymentUrl
        ? '<a href="' +
          escapeHtml(menu.paymentUrl) +
          '" target="_blank" rel="noopener noreferrer" class="btn btn-accent">💳 オンライン事前決済へ進む</a>'
        : "") +
      "</div>" +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-new-booking" class="btn">トップへ戻って新しく予約する</button>' +
      "</div>"

    document.getElementById("btn-download-ics").addEventListener("click", function () {
      var ics = Logic.generateReservationICS(appState, res.id)
      downloadFile(res.reservationCode + ".ics", ics, "text/calendar;charset=utf-8")
      showToast("カレンダーファイル（.ics）をダウンロードしました。")
    })

    document.getElementById("btn-copy-confirm").addEventListener("click", function () {
      copyToClipboard(confirmationText, "予約控え文面をコピーしました。")
    })

    document.getElementById("btn-new-booking").addEventListener("click", function () {
      bookingDraft.step = 1
      bookingDraft.startTime = ""
      bookingDraft.customerName = ""
      bookingDraft.customerKana = ""
      bookingDraft.customerPhone = ""
      bookingDraft.customerEmail = ""
      bookingDraft.note = ""
      bookingDraft.selectedTicketId = ""
      bookingDraft.completedReservationId = null
      renderCustomerView()
    })
  }

  /* =========================================================================
   * 店舗管理画面 (A-01 〜 A-06)
   * ========================================================================= */
  function renderAdminView() {
    document.querySelectorAll("#admin-tabs .tab-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === currentAdminTab)
    })
    var container = document.getElementById("admin-content")
    if (!container) return

    if (currentAdminTab === "reservations") renderA01(container)
    else if (currentAdminTab === "staff") renderA02(container)
    else if (currentAdminTab === "tickets") renderA03(container)
    else if (currentAdminTab === "customers") renderA04(container)
    else if (currentAdminTab === "receipt") renderA05(container)
    else if (currentAdminTab === "settings") renderA06(container)
  }

  function statusBadgeHtml(r) {
    if (r.status === "confirmed") return '<span class="badge badge-success">確定</span>'
    if (r.status === "waitlisted")
      return '<span class="badge badge-accent">待ち ' + r.waitlistPosition + "番</span>"
    return '<span class="badge badge-muted">キャンセル済</span>'
  }

  function renderA01(container) {
    var filtered = appState.reservations
      .filter(function (r) {
        if (adminUi.filterDate && r.date !== adminUi.filterDate) return false
        if (adminUi.filterStatus !== "all" && r.status !== adminUi.filterStatus) return false
        if (adminUi.filterStaffId !== "all" && r.staffId !== adminUi.filterStaffId) return false
        return true
      })
      .sort(function (a, b) {
        var ka = a.date + " " + a.startTime
        var kb = b.date + " " + b.startTime
        return ka.localeCompare(kb)
      })

    var confirmedTotal = appState.reservations.filter(function (r) {
      return r.status === "confirmed"
    }).length
    var waitlistedTotal = appState.reservations.filter(function (r) {
      return r.status === "waitlisted"
    }).length

    var promoBannerHtml = ""
    if (adminUi.lastPromotion) {
      promoBannerHtml =
        '<div class="banner banner-success" id="promotion-banner">' +
        "<div>" +
        "<strong>🎉 自動繰り上げ確定: " +
        escapeHtml(adminUi.lastPromotion.customerName) +
        " 様</strong> がキャンセル待ちから確定へ昇格しました。" +
        (adminUi.lastPromotion.warning
          ? '<div style="margin-top:4px;">⚠️ ' +
            escapeHtml(adminUi.lastPromotion.warning) +
            "</div>"
          : "") +
        "</div>" +
        '<div class="btn-row">' +
        '<button type="button" id="btn-copy-promo" class="btn btn-sm btn-primary">📋 繰り上げ案内文面をコピー</button>' +
        '<button type="button" id="btn-close-promo" class="btn btn-sm">閉じる</button>' +
        "</div>" +
        "</div>"
    }

    var staffOptions =
      '<option value="all">全スタッフ</option>' +
      appState.staffs
        .map(function (s) {
          return (
            '<option value="' +
            escapeHtml(s.id) +
            '" ' +
            (adminUi.filterStaffId === s.id ? "selected" : "") +
            ">" +
            escapeHtml(s.name) +
            "</option>"
          )
        })
        .join("")

    var rowsHtml =
      filtered.length === 0
        ? '<tr><td colspan="7" class="muted">条件に一致する予約はありません。</td></tr>'
        : filtered
            .map(function (r) {
              var menu = Logic.getMenuById(appState, r.menuId)
              var staff = Logic.getStaffById(appState, r.staffId)
              var customer = Logic.getCustomerById(appState, r.customerId)
              var payLabel = r.usedTicketId
                ? "🎟️ 回数券消化済"
                : r.wantsTicketId
                  ? "🎟️ 回数券希望"
                  : "店頭/外部決済"
              return (
                '<tr data-res-id="' +
                escapeHtml(r.id) +
                '">' +
                "<td><strong>" +
                escapeHtml(r.reservationCode) +
                '</strong><div class="muted">' +
                escapeHtml(r.date) +
                " " +
                escapeHtml(r.startTime) +
                "〜" +
                escapeHtml(r.endTime) +
                "</div></td>" +
                "<td>" +
                escapeHtml(menu ? menu.name : "") +
                '<div class="muted">' +
                formatYen(menu ? menu.price : 0) +
                "</div></td>" +
                "<td>" +
                escapeHtml(staff ? staff.name : "") +
                "</td>" +
                "<td>" +
                escapeHtml(customer ? customer.name : "") +
                '<div class="muted">' +
                escapeHtml(customer ? customer.phone : "") +
                "</div></td>" +
                "<td>" +
                statusBadgeHtml(r) +
                "</td>" +
                "<td>" +
                payLabel +
                "</td>" +
                "<td>" +
                '<div class="btn-row" style="gap:6px;">' +
                '<button type="button" class="btn btn-sm" data-copy-reminder="' +
                escapeHtml(r.id) +
                '">📋 リマインド</button>' +
                '<button type="button" class="btn btn-sm" data-open-receipt="' +
                escapeHtml(r.id) +
                '">🧾 領収書</button>' +
                '<button type="button" class="btn btn-sm" data-export-ics="' +
                escapeHtml(r.id) +
                '">📅 .ics</button>' +
                (r.status !== "cancelled"
                  ? '<button type="button" class="btn btn-sm btn-danger" data-cancel-res="' +
                    escapeHtml(r.id) +
                    '">❌ キャンセル</button>'
                  : "") +
                "</div>" +
                "</td>" +
                "</tr>"
              )
            })
            .join("")

    container.innerHTML =
      promoBannerHtml +
      '<div class="card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' +
      '<h2 class="card-title" style="margin:0;">📅 予約台帳（件数上限なし）</h2>' +
      '<div class="btn-row">' +
      '<span class="badge badge-success">確定: ' +
      confirmedTotal +
      "件</span>" +
      '<span class="badge badge-accent">キャンセル待ち: ' +
      waitlistedTotal +
      "件</span>" +
      '<span class="badge badge-muted">全履歴: ' +
      appState.reservations.length +
      "件</span>" +
      "</div>" +
      "</div>" +
      '<div class="form-grid" style="margin-bottom:12px;">' +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="filter-date">日付で絞り込み</label>' +
      '<input type="date" id="filter-date" value="' +
      escapeHtml(adminUi.filterDate) +
      '">' +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="filter-status">ステータス</label>' +
      '<select id="filter-status">' +
      '<option value="all" ' +
      (adminUi.filterStatus === "all" ? "selected" : "") +
      ">すべて</option>" +
      '<option value="confirmed" ' +
      (adminUi.filterStatus === "confirmed" ? "selected" : "") +
      ">確定のみ</option>" +
      '<option value="waitlisted" ' +
      (adminUi.filterStatus === "waitlisted" ? "selected" : "") +
      ">キャンセル待ちのみ</option>" +
      '<option value="cancelled" ' +
      (adminUi.filterStatus === "cancelled" ? "selected" : "") +
      ">キャンセル済</option>" +
      "</select>" +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="filter-staff">担当スタッフ</label>' +
      '<select id="filter-staff">' +
      staffOptions +
      "</select>" +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;justify-content:flex-end;">' +
      '<button type="button" id="btn-clear-filter" class="btn">絞り込みクリア</button>' +
      "</div>" +
      "</div>" +
      '<div class="table-wrap">' +
      '<table class="data-table">' +
      "<thead><tr><th>予約番号・日時</th><th>メニュー</th><th>担当</th><th>お客様</th><th>状態</th><th>決済/回数券</th><th>操作</th></tr></thead>" +
      "<tbody>" +
      rowsHtml +
      "</tbody>" +
      "</table>" +
      "</div>" +
      "</div>"

    if (adminUi.lastPromotion) {
      document.getElementById("btn-copy-promo").addEventListener("click", function () {
        var text = Logic.buildPromotionMessage(appState, adminUi.lastPromotion.reservationId)
        copyToClipboard(text, "繰り上げ案内文面をコピーしました。")
      })
      document.getElementById("btn-close-promo").addEventListener("click", function () {
        adminUi.lastPromotion = null
        renderA01(container)
      })
    }

    document.getElementById("filter-date").addEventListener("change", function (e) {
      adminUi.filterDate = e.target.value
      renderA01(container)
    })
    document.getElementById("filter-status").addEventListener("change", function (e) {
      adminUi.filterStatus = e.target.value
      renderA01(container)
    })
    document.getElementById("filter-staff").addEventListener("change", function (e) {
      adminUi.filterStaffId = e.target.value
      renderA01(container)
    })
    document.getElementById("btn-clear-filter").addEventListener("click", function () {
      adminUi.filterDate = ""
      adminUi.filterStatus = "all"
      adminUi.filterStaffId = "all"
      renderA01(container)
    })

    container.querySelectorAll("[data-copy-reminder]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-copy-reminder")
        var text = Logic.buildReminderMessage(appState, id)
        copyToClipboard(text, "リマインド文面をコピーしました。")
      })
    })

    container.querySelectorAll("[data-open-receipt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-open-receipt")
        adminUi.receiptReservationId = id
        var res = Logic.getReservationById(appState, id)
        var cus = res ? Logic.getCustomerById(appState, res.customerId) : null
        var menu = res ? Logic.getMenuById(appState, res.menuId) : null
        adminUi.receiptAddressee = cus ? cus.name : ""
        adminUi.receiptNote = menu ? menu.name + " 代として" : "施術・レッスン代として"
        currentAdminTab = "receipt"
        renderAdminView()
      })
    })

    container.querySelectorAll("[data-export-ics]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-export-ics")
        var res = Logic.getReservationById(appState, id)
        if (!res) return
        var ics = Logic.generateReservationICS(appState, id)
        downloadFile(res.reservationCode + ".ics", ics, "text/calendar;charset=utf-8")
        showToast("予約の .ics ファイルをダウンロードしました。")
      })
    })

    container.querySelectorAll("[data-cancel-res]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-cancel-res")
        var targetRes = Logic.getReservationById(appState, id)
        var targetCus = targetRes ? Logic.getCustomerById(appState, targetRes.customerId) : null
        var label = targetRes
          ? targetRes.date +
            " " +
            targetRes.startTime +
            "（" +
            (targetCus ? targetCus.name + " 様" : targetRes.reservationCode) +
            "）"
          : "この予約"
        if (!window.confirm(label + " をキャンセルしてもよろしいですか？")) return
        var result = Logic.cancelReservation(appState, id)
        if (!result.ok) {
          showToast(result.error)
          return
        }
        saveState(result.state)
        if (result.promotedReservation) {
          var pCus = Logic.getCustomerById(appState, result.promotedReservation.customerId)
          adminUi.lastPromotion = {
            reservationId: result.promotedReservation.id,
            customerName: pCus ? pCus.name : "お客様",
            warning: result.promotionWarning || "",
          }
          showToast("キャンセル完了。キャンセル待ち1番を自動繰り上げ確定しました。")
        } else if (result.refundedTicket) {
          showToast(
            "キャンセル完了。回数券を1回返還しました（残 " +
              result.refundedTicket.remainingCount +
              "回）。",
          )
        } else {
          showToast("予約をキャンセルしました。")
        }
        renderA01(container)
      })
    })
  }

  function renderA02(container) {
    var staffRows =
      appState.staffs.length === 0
        ? '<tr><td colspan="4" class="muted">登録済みのスタッフがいません。上のフォームから追加してください。</td></tr>'
        : appState.staffs
            .map(function (s) {
              return (
                "<tr>" +
                '<td><input type="text" data-staff-name="' +
                escapeHtml(s.id) +
                '" value="' +
                escapeHtml(s.name) +
                '" required style="min-width:130px;"></td>' +
                '<td><input type="text" data-staff-role="' +
                escapeHtml(s.id) +
                '" value="' +
                escapeHtml(s.role || "") +
                '" placeholder="担当・役割" style="min-width:140px;"></td>' +
                "<td>" +
                (s.active !== false
                  ? '<span class="badge badge-success">有効</span>'
                  : '<span class="badge badge-muted">停止中</span>') +
                "</td>" +
                '<td><div class="btn-row" style="gap:6px;">' +
                '<button type="button" class="btn btn-sm btn-primary" data-save-staff="' +
                escapeHtml(s.id) +
                '">💾 保存</button>' +
                '<button type="button" class="btn btn-sm" data-toggle-staff="' +
                escapeHtml(s.id) +
                '">' +
                (s.active !== false ? "停止にする" : "有効にする") +
                "</button>" +
                '<button type="button" class="btn btn-sm btn-danger" data-delete-staff="' +
                escapeHtml(s.id) +
                '">🗑️ 削除</button>' +
                "</div></td>" +
                "</tr>"
              )
            })
            .join("")

    var staffSelectOptions =
      '<option value="all">全スタッフ共通</option>' +
      appState.staffs
        .map(function (s) {
          return '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + "</option>"
        })
        .join("")

    var icsStaffOptions =
      '<option value="all" ' +
      (adminUi.icsTargetStaffId === "all" ? "selected" : "") +
      ">全スタッフ共通</option>" +
      appState.staffs
        .map(function (s) {
          return (
            '<option value="' +
            escapeHtml(s.id) +
            '" ' +
            (adminUi.icsTargetStaffId === s.id ? "selected" : "") +
            ">" +
            escapeHtml(s.name) +
            "</option>"
          )
        })
        .join("")

    var blockRows =
      appState.externalBlocks.length === 0
        ? '<tr><td colspan="5" class="muted">登録済みの外部予定ブロックはありません。</td></tr>'
        : appState.externalBlocks
            .map(function (b) {
              var stfName =
                b.staffId === "all"
                  ? "全スタッフ"
                  : (Logic.getStaffById(appState, b.staffId) || {}).name || b.staffId
              return (
                "<tr>" +
                "<td>" +
                escapeHtml(b.date) +
                " " +
                escapeHtml(b.startTime) +
                "〜" +
                escapeHtml(b.endTime) +
                "</td>" +
                "<td>" +
                escapeHtml(stfName) +
                "</td>" +
                "<td>" +
                escapeHtml(b.title) +
                "</td>" +
                '<td><span class="badge ' +
                (b.source === "ics" ? "badge-accent" : "badge-muted") +
                '">' +
                (b.source === "ics" ? "ICS取込" : "手動") +
                "</span></td>" +
                '<td><button type="button" class="btn btn-sm btn-danger" data-del-block="' +
                escapeHtml(b.id) +
                '">削除</button></td>' +
                "</tr>"
              )
            })
            .join("")

    container.innerHTML =
      '<div class="card">' +
      '<h2 class="card-title">👥 スタッフ管理（登録上限なし）</h2>' +
      '<form id="form-add-staff" class="form-grid" style="margin-bottom:12px;">' +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="input-staff-name">スタッフ氏名</label>' +
      '<input type="text" id="input-staff-name" required placeholder="例: 田中 美咲">' +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="input-staff-role">担当・役割</label>' +
      '<input type="text" id="input-staff-role" placeholder="例: ピラティス担当">' +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;justify-content:flex-end;">' +
      '<button type="submit" class="btn btn-primary">＋ スタッフを追加</button>' +
      "</div>" +
      "</form>" +
      '<div class="table-wrap">' +
      '<table class="data-table"><thead><tr><th>氏名</th><th>役割</th><th>状態</th><th>操作</th></tr></thead><tbody>' +
      staffRows +
      "</tbody></table>" +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">📥 Google / Apple カレンダー（.ics）取込による空き枠ブロック</h2>' +
      '<p class="muted" style="margin-top:0;">外部カレンダーから書き出した <code>.ics</code> ファイルを取り込むと、該当時間帯の予約枠を自動で塞ぎます（同一UIDは重複スキップ）。</p>' +
      '<div class="form-grid">' +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="ics-staff-select">ブロック対象スタッフ</label>' +
      '<select id="ics-staff-select">' +
      icsStaffOptions +
      "</select>" +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="ics-file-input">.ics ファイルを選択</label>' +
      '<input type="file" id="ics-file-input" accept=".ics,text/calendar">' +
      "</div>" +
      "</div>" +
      (adminUi.icsImportMessage
        ? '<div id="ics-import-result" class="banner banner-success" style="margin-top:12px;margin-bottom:0;">' +
          escapeHtml(adminUi.icsImportMessage) +
          "</div>"
        : '<div id="ics-import-result" class="hidden"></div>') +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">🚫 手動の予定ブロック登録</h2>' +
      '<form id="form-add-block" class="form-grid">' +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="block-staff">対象スタッフ</label>' +
      '<select id="block-staff">' +
      staffSelectOptions +
      "</select>" +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="block-date">日付</label>' +
      '<input type="date" id="block-date" required value="' +
      Logic.formatDateYMD(new Date()) +
      '">' +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="block-start">開始時刻</label>' +
      '<input type="time" id="block-start" required value="13:00">' +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="block-end">終了時刻</label>' +
      '<input type="time" id="block-end" required value="14:00">' +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="block-title">予定タイトル</label>' +
      '<input type="text" id="block-title" required placeholder="例: 外部会議・私用">' +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;justify-content:flex-end;">' +
      '<button type="submit" class="btn btn-primary">ブロックを登録</button>' +
      "</div>" +
      "</form>" +
      '<div class="table-wrap" style="margin-top:14px;">' +
      '<table class="data-table"><thead><tr><th>日時</th><th>対象</th><th>タイトル</th><th>種別</th><th>操作</th></tr></thead><tbody>' +
      blockRows +
      "</tbody></table>" +
      "</div>" +
      "</div>"

    document.getElementById("form-add-staff").addEventListener("submit", function (e) {
      e.preventDefault()
      var name = document.getElementById("input-staff-name").value.trim()
      var role = document.getElementById("input-staff-role").value.trim()
      if (!name) return
      var next = Logic.deepClone(appState)
      next.staffs.push({ id: Logic.generateId("stf"), name: name, role: role, active: true })
      saveState(next)
      showToast("スタッフ「" + name + "」を追加しました。")
      renderA02(container)
    })

    container.querySelectorAll("[data-save-staff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-save-staff")
        var nameInput = container.querySelector('[data-staff-name="' + id + '"]')
        var roleInput = container.querySelector('[data-staff-role="' + id + '"]')
        var nextName = nameInput ? nameInput.value.trim() : ""
        if (!nextName) {
          showToast("スタッフ氏名を入力してください。")
          return
        }
        var next = Logic.deepClone(appState)
        var stf = next.staffs.find(function (s) {
          return s.id === id
        })
        if (!stf) return
        stf.name = nextName
        stf.role = roleInput ? roleInput.value.trim() : ""
        saveState(next)
        showToast("スタッフ「" + stf.name + "」の変更を保存しました。")
        renderA02(container)
      })
    })

    container.querySelectorAll("[data-toggle-staff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-toggle-staff")
        var next = Logic.deepClone(appState)
        var stf = next.staffs.find(function (s) {
          return s.id === id
        })
        if (stf) stf.active = stf.active === false
        saveState(next)
        renderA02(container)
      })
    })

    container.querySelectorAll("[data-delete-staff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-delete-staff")
        var target = appState.staffs.find(function (s) {
          return s.id === id
        })
        if (!target) return
        if (
          !window.confirm(
            "スタッフ「" +
              target.name +
              "」を削除してもよろしいですか？（過去の予約履歴は残ります）",
          )
        ) {
          return
        }
        var next = Logic.deepClone(appState)
        next.staffs = next.staffs.filter(function (s) {
          return s.id !== id
        })
        if (bookingDraft.staffId === id) {
          bookingDraft.staffId = "any"
        }
        if (adminUi.filterStaffId === id) {
          adminUi.filterStaffId = "all"
        }
        if (adminUi.icsTargetStaffId === id) {
          adminUi.icsTargetStaffId = next.staffs[0] ? next.staffs[0].id : "all"
        }
        saveState(next)
        showToast("スタッフ「" + target.name + "」を削除しました。")
        renderA02(container)
      })
    })

    document.getElementById("ics-staff-select").addEventListener("change", function (e) {
      adminUi.icsTargetStaffId = e.target.value
    })

    document.getElementById("ics-file-input").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0]
      if (!file) return
      var targetStaffId = document.getElementById("ics-staff-select").value
      var reader = new FileReader()
      reader.onload = function () {
        var res = Logic.importICSBlocks(appState, String(reader.result || ""), targetStaffId)
        saveState(res.state)
        adminUi.icsImportMessage =
          "ICS取込完了: 新規追加 " +
          res.addedCount +
          "件 ／ 重複スキップ " +
          res.skippedCount +
          "件"
        showToast(adminUi.icsImportMessage)
        renderA02(container)
      }
      reader.readAsText(file, "utf-8")
    })

    document.getElementById("form-add-block").addEventListener("submit", function (e) {
      e.preventDefault()
      var staffId = document.getElementById("block-staff").value
      var date = document.getElementById("block-date").value
      var startTime = document.getElementById("block-start").value
      var endTime = document.getElementById("block-end").value
      var title = document.getElementById("block-title").value.trim()
      if (!date || !startTime || !endTime || !title) return
      if (Logic.timeToMinutes(endTime) <= Logic.timeToMinutes(startTime)) {
        showToast("終了時刻は開始時刻より後にしてください。")
        return
      }
      var next = Logic.deepClone(appState)
      next.externalBlocks.push({
        id: Logic.generateId("blk"),
        staffId: staffId,
        date: date,
        startTime: startTime,
        endTime: endTime,
        title: title,
        source: "manual",
        uid: "",
      })
      saveState(next)
      showToast("予定ブロックを登録しました。")
      renderA02(container)
    })

    container.querySelectorAll("[data-del-block]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-del-block")
        var next = Logic.deepClone(appState)
        next.externalBlocks = next.externalBlocks.filter(function (b) {
          return b.id !== id
        })
        saveState(next)
        showToast("予定ブロックを削除しました。")
        renderA02(container)
      })
    })
  }

  function renderA03(container) {
    var today = Logic.formatDateYMD(new Date())
    var customerOptions = appState.customers
      .map(function (c) {
        return (
          '<option value="' +
          escapeHtml(c.id) +
          '">' +
          escapeHtml(c.name) +
          "（" +
          escapeHtml(c.phone || c.email || "") +
          "）</option>"
        )
      })
      .join("")

    var ticketRows =
      appState.tickets.length === 0
        ? '<tr><td colspan="6" class="muted">発行済みの回数券はありません。</td></tr>'
        : appState.tickets
            .map(function (t) {
              var cus = Logic.getCustomerById(appState, t.customerId)
              var expired = Logic.isDateExpired(t.expiresAt, today)
              var statusBadge = ""
              if (expired) statusBadge = '<span class="badge badge-danger">期限切れ</span>'
              else if (t.remainingCount <= 0)
                statusBadge = '<span class="badge badge-muted">消化済</span>'
              else statusBadge = '<span class="badge badge-success">有効</span>'

              var histHtml =
                (t.history || []).length === 0
                  ? '<div class="muted">履歴なし</div>'
                  : '<ul style="margin:6px 0 0;padding-left:18px;font-size:0.82rem;">' +
                    t.history
                      .map(function (h) {
                        var sign = h.delta > 0 ? "+" + h.delta : String(h.delta)
                        return (
                          "<li>" +
                          escapeHtml(
                            String(h.at || "")
                              .slice(0, 16)
                              .replace("T", " "),
                          ) +
                          " [" +
                          sign +
                          "] " +
                          escapeHtml(h.reason) +
                          "</li>"
                        )
                      })
                      .join("") +
                    "</ul>"

              return (
                '<tr data-ticket-id="' +
                escapeHtml(t.id) +
                '">' +
                "<td><strong>" +
                escapeHtml(cus ? cus.name : "") +
                "</strong></td>" +
                '<td><input type="text" data-ticket-name="' +
                escapeHtml(t.id) +
                '" value="' +
                escapeHtml(t.name) +
                '" style="min-width:140px;margin-bottom:4px;">' +
                '<div style="display:flex;align-items:center;gap:4px;"><input type="number" min="0" step="100" data-ticket-price="' +
                escapeHtml(t.id) +
                '" value="' +
                escapeHtml(t.price) +
                '" style="width:100px;"><span class="muted">円</span></div></td>' +
                "<td><strong>" +
                t.remainingCount +
                "</strong> / " +
                t.totalCount +
                " 回</td>" +
                '<td><input type="date" data-ticket-expires="' +
                escapeHtml(t.id) +
                '" value="' +
                escapeHtml(t.expiresAt || "") +
                '" style="margin-bottom:4px;"><div>' +
                statusBadge +
                "</div></td>" +
                "<td>" +
                '<div class="btn-row" style="gap:6px;">' +
                '<button type="button" class="btn btn-sm" data-adj-ticket="' +
                escapeHtml(t.id) +
                '" data-delta="1">＋1</button>' +
                '<button type="button" class="btn btn-sm" data-adj-ticket="' +
                escapeHtml(t.id) +
                '" data-delta="-1" ' +
                (t.remainingCount <= 0 ? "disabled" : "") +
                ">−1</button>" +
                '<button type="button" class="btn btn-sm btn-primary" data-save-ticket="' +
                escapeHtml(t.id) +
                '">💾 保存</button>' +
                '<button type="button" class="btn btn-sm btn-danger" data-delete-ticket="' +
                escapeHtml(t.id) +
                '">🗑️ 削除</button>' +
                "</div>" +
                "</td>" +
                '<td><details><summary style="cursor:pointer;">履歴 (' +
                (t.history || []).length +
                ")</summary>" +
                histHtml +
                "</details></td>" +
                "</tr>"
              )
            })
            .join("")

    container.innerHTML =
      '<div class="card">' +
      '<h2 class="card-title">🎟️ 新規回数券の発行</h2>' +
      (appState.customers.length === 0
        ? '<p class="muted">先に顧客カルテから顧客を登録するか、予約を作成してください。</p>'
        : '<form id="form-issue-ticket" class="form-grid">' +
          '<div class="form-group" style="margin-bottom:0;">' +
          '<label for="tkt-customer">対象顧客</label>' +
          '<select id="tkt-customer" required>' +
          customerOptions +
          "</select>" +
          "</div>" +
          '<div class="form-group" style="margin-bottom:0;">' +
          '<label for="tkt-name">回数券名称</label>' +
          '<input type="text" id="tkt-name" required placeholder="例: 整体 5回回数券">' +
          "</div>" +
          '<div class="form-group" style="margin-bottom:0;">' +
          '<label for="tkt-count">回数</label>' +
          '<input type="number" id="tkt-count" required min="1" value="5">' +
          "</div>" +
          '<div class="form-group" style="margin-bottom:0;">' +
          '<label for="tkt-expires">有効期限（空欄で無期限）</label>' +
          '<input type="date" id="tkt-expires" value="' +
          Logic.addDays(today, 180) +
          '">' +
          "</div>" +
          '<div class="form-group" style="margin-bottom:0;">' +
          '<label for="tkt-price">販売金額（税込・円）</label>' +
          '<input type="number" id="tkt-price" min="0" value="30000">' +
          "</div>" +
          '<div class="form-group" style="margin-bottom:0;justify-content:flex-end;">' +
          '<button type="submit" class="btn btn-primary">回数券を発行する</button>' +
          "</div>" +
          "</form>") +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">保有回数券一覧</h2>' +
      '<div class="table-wrap">' +
      '<table class="data-table"><thead><tr><th>顧客</th><th>名称</th><th>残数</th><th>有効期限</th><th>手動調整</th><th>利用履歴</th></tr></thead><tbody>' +
      ticketRows +
      "</tbody></table>" +
      "</div>" +
      "</div>"

    var form = document.getElementById("form-issue-ticket")
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault()
        var res = Logic.issueTicket(appState, {
          customerId: document.getElementById("tkt-customer").value,
          name: document.getElementById("tkt-name").value,
          totalCount: document.getElementById("tkt-count").value,
          expiresAt: document.getElementById("tkt-expires").value,
          price: document.getElementById("tkt-price").value,
        })
        if (!res.ok) {
          showToast(res.error)
          return
        }
        saveState(res.state)
        showToast("回数券「" + res.ticket.name + "」を発行しました。")
        renderA03(container)
      })
    }

    container.querySelectorAll("[data-adj-ticket]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-adj-ticket")
        var delta = parseInt(btn.getAttribute("data-delta"), 10)
        var res = Logic.adjustTicketCount(appState, id, delta, delta > 0 ? "手動加算" : "手動減算")
        if (!res.ok) {
          showToast(res.error)
          return
        }
        saveState(res.state)
        showToast("回数券の残数を更新しました（残 " + res.ticket.remainingCount + "回）。")
        renderA03(container)
      })
    })

    container.querySelectorAll("[data-save-ticket]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-save-ticket")
        var nameInput = container.querySelector('[data-ticket-name="' + id + '"]')
        var priceInput = container.querySelector('[data-ticket-price="' + id + '"]')
        var expInput = container.querySelector('[data-ticket-expires="' + id + '"]')
        var nextName = nameInput ? nameInput.value.trim() : ""
        if (!nextName) {
          showToast("回数券名称を入力してください。")
          return
        }
        var next = Logic.deepClone(appState)
        var ticket = next.tickets.find(function (t) {
          return t.id === id
        })
        if (!ticket) return
        ticket.name = nextName
        ticket.price = Math.max(0, parseInt(priceInput ? priceInput.value : "0", 10) || 0)
        ticket.expiresAt = expInput ? expInput.value.trim() : ""
        saveState(next)
        showToast("回数券「" + ticket.name + "」の変更を保存しました。")
        renderA03(container)
      })
    })

    container.querySelectorAll("[data-delete-ticket]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-delete-ticket")
        var target = appState.tickets.find(function (t) {
          return t.id === id
        })
        if (!target) return
        if (!window.confirm("回数券「" + target.name + "」を削除してもよろしいですか？")) return
        var next = Logic.deepClone(appState)
        next.tickets = next.tickets.filter(function (t) {
          return t.id !== id
        })
        saveState(next)
        showToast("回数券「" + target.name + "」を削除しました。")
        renderA03(container)
      })
    })
  }

  function renderCustomerListItems() {
    var q = adminUi.customerSearch.trim().toLowerCase()
    var filtered = appState.customers.filter(function (c) {
      if (!q) return true
      return (
        String(c.name || "")
          .toLowerCase()
          .indexOf(q) !== -1 ||
        String(c.kana || "")
          .toLowerCase()
          .indexOf(q) !== -1 ||
        String(c.phone || "")
          .toLowerCase()
          .indexOf(q) !== -1
      )
    })

    if (filtered.length === 0) {
      return '<p class="muted">該当する顧客がいません。</p>'
    }

    return filtered
      .map(function (c) {
        var sel = c.id === adminUi.selectedCustomerId ? "selected" : ""
        return (
          '<button type="button" class="customer-item ' +
          sel +
          '" data-select-customer="' +
          escapeHtml(c.id) +
          '">' +
          "<div><strong>" +
          escapeHtml(c.name) +
          '</strong> <span class="muted">' +
          escapeHtml(c.kana || "") +
          "</span></div>" +
          '<div class="muted">' +
          escapeHtml(c.phone || "") +
          (c.email ? " / " + escapeHtml(c.email) : "") +
          "</div>" +
          "</button>"
        )
      })
      .join("")
  }

  function renderA04(container) {
    var selectedCustomer = Logic.getCustomerById(appState, adminUi.selectedCustomerId)
    var detailHtml = '<p class="muted">左の一覧から顧客を選択してください。</p>'

    if (selectedCustomer) {
      var cusReservations = appState.reservations
        .filter(function (r) {
          return r.customerId === selectedCustomer.id
        })
        .sort(function (a, b) {
          return (b.date + " " + b.startTime).localeCompare(a.date + " " + a.startTime)
        })

      var cusTickets = appState.tickets.filter(function (t) {
        return t.customerId === selectedCustomer.id
      })

      detailHtml =
        '<form id="form-edit-customer">' +
        '<div class="form-grid">' +
        '<div class="form-group"><label for="edit-cus-name">氏名</label><input type="text" id="edit-cus-name" required value="' +
        escapeHtml(selectedCustomer.name) +
        '"></div>' +
        '<div class="form-group"><label for="edit-cus-kana">フリガナ</label><input type="text" id="edit-cus-kana" value="' +
        escapeHtml(selectedCustomer.kana || "") +
        '"></div>' +
        '<div class="form-group"><label for="edit-cus-phone">電話番号</label><input type="tel" id="edit-cus-phone" value="' +
        escapeHtml(selectedCustomer.phone || "") +
        '"></div>' +
        '<div class="form-group"><label for="edit-cus-email">メールアドレス</label><input type="email" id="edit-cus-email" value="' +
        escapeHtml(selectedCustomer.email || "") +
        '"></div>' +
        "</div>" +
        '<div class="form-group">' +
        '<label for="edit-cus-memo">施術・受講カルテメモ</label>' +
        '<textarea id="edit-cus-memo" rows="4">' +
        escapeHtml(selectedCustomer.memo || "") +
        "</textarea>" +
        "</div>" +
        '<div class="btn-row">' +
        '<button type="submit" id="btn-save-karte" class="btn btn-primary">💾 カルテを保存</button>' +
        '<button type="button" id="btn-delete-customer" class="btn btn-danger">🗑️ この顧客を削除</button>' +
        "</div>" +
        "</form>" +
        '<hr style="border:none;border-top:1px solid var(--border);margin:18px 0;">' +
        '<h3 class="sub-title">🎟️ 保有回数券（' +
        cusTickets.length +
        "件）</h3>" +
        (cusTickets.length === 0
          ? '<p class="muted">保有回数券なし</p>'
          : "<ul>" +
            cusTickets
              .map(function (t) {
                return (
                  "<li>" +
                  escapeHtml(t.name) +
                  "：残 <strong>" +
                  t.remainingCount +
                  "/" +
                  t.totalCount +
                  "回</strong>（期限: " +
                  escapeHtml(t.expiresAt || "無期限") +
                  "）</li>"
                )
              })
              .join("") +
            "</ul>") +
        '<h3 class="sub-title">📅 予約履歴（' +
        cusReservations.length +
        "件）</h3>" +
        (cusReservations.length === 0
          ? '<p class="muted">予約履歴なし</p>'
          : '<div class="table-wrap"><table class="data-table"><thead><tr><th>日時</th><th>メニュー</th><th>状態</th></tr></thead><tbody>' +
            cusReservations
              .map(function (r) {
                var menu = Logic.getMenuById(appState, r.menuId)
                return (
                  "<tr><td>" +
                  escapeHtml(r.date + " " + r.startTime) +
                  "</td><td>" +
                  escapeHtml(menu ? menu.name : "") +
                  "</td><td>" +
                  statusBadgeHtml(r) +
                  "</td></tr>"
                )
              })
              .join("") +
            "</tbody></table></div>")
    }

    container.innerHTML =
      '<div class="split-grid">' +
      '<div class="card">' +
      '<h2 class="card-title">🗂️ 顧客検索・一覧</h2>' +
      '<div class="form-group">' +
      '<label for="customer-search-input">氏名・カナ・電話番号で検索</label>' +
      '<input type="text" id="customer-search-input" placeholder="キーワードを入力..." value="' +
      escapeHtml(adminUi.customerSearch) +
      '">' +
      "</div>" +
      '<div id="customer-list-wrap">' +
      renderCustomerListItems() +
      "</div>" +
      '<details style="margin-top:14px;">' +
      '<summary style="cursor:pointer;font-weight:600;">＋ 新規顧客を手動追加</summary>' +
      '<form id="form-add-customer" style="margin-top:10px;">' +
      '<div class="form-group"><label for="new-cus-name">氏名</label><input type="text" id="new-cus-name" required></div>' +
      '<div class="form-group"><label for="new-cus-phone">電話番号</label><input type="tel" id="new-cus-phone" required></div>' +
      '<div class="form-group"><label for="new-cus-email">メールアドレス</label><input type="email" id="new-cus-email"></div>' +
      '<button type="submit" class="btn btn-primary btn-sm">顧客を追加</button>' +
      "</form>" +
      "</details>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">📋 顧客カルテ詳細</h2>' +
      detailHtml +
      "</div>" +
      "</div>"

    function bindCustomerItemClicks() {
      container.querySelectorAll("[data-select-customer]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          adminUi.selectedCustomerId = btn.getAttribute("data-select-customer")
          renderA04(container)
        })
      })
    }

    bindCustomerItemClicks()

    document.getElementById("customer-search-input").addEventListener("input", function (e) {
      adminUi.customerSearch = e.target.value
      var wrap = document.getElementById("customer-list-wrap")
      if (wrap) {
        wrap.innerHTML = renderCustomerListItems()
        bindCustomerItemClicks()
      }
    })

    var editForm = document.getElementById("form-edit-customer")
    if (editForm && selectedCustomer) {
      editForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var next = Logic.deepClone(appState)
        var target = next.customers.find(function (c) {
          return c.id === selectedCustomer.id
        })
        if (!target) return
        target.name = document.getElementById("edit-cus-name").value.trim()
        target.kana = document.getElementById("edit-cus-kana").value.trim()
        target.phone = document.getElementById("edit-cus-phone").value.trim()
        target.email = document.getElementById("edit-cus-email").value.trim()
        target.memo = document.getElementById("edit-cus-memo").value
        saveState(next)
        showToast("顧客カルテを保存しました。")
        renderA04(container)
      })
    }

    var delCusBtn = document.getElementById("btn-delete-customer")
    if (delCusBtn && selectedCustomer) {
      delCusBtn.addEventListener("click", function () {
        if (
          !window.confirm(
            "顧客「" +
              selectedCustomer.name +
              "」を削除してもよろしいですか？（過去の予約履歴は残ります）",
          )
        ) {
          return
        }
        var next = Logic.deepClone(appState)
        next.customers = next.customers.filter(function (c) {
          return c.id !== selectedCustomer.id
        })
        saveState(next)
        adminUi.selectedCustomerId = next.customers[0] ? next.customers[0].id : ""
        showToast("顧客「" + selectedCustomer.name + "」を削除しました。")
        renderA04(container)
      })
    }

    var addForm = document.getElementById("form-add-customer")
    if (addForm) {
      addForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var next = Logic.deepClone(appState)
        var newCus = {
          id: Logic.generateId("cus"),
          name: document.getElementById("new-cus-name").value.trim(),
          kana: "",
          phone: document.getElementById("new-cus-phone").value.trim(),
          email: document.getElementById("new-cus-email").value.trim(),
          memo: "",
          createdAt: new Date().toISOString(),
        }
        next.customers.push(newCus)
        saveState(next)
        adminUi.selectedCustomerId = newCus.id
        showToast("顧客「" + newCus.name + "」を追加しました。")
        renderA04(container)
      })
    }
  }

  function renderA05(container) {
    var reservations = appState.reservations
    var selectedRes =
      Logic.getReservationById(appState, adminUi.receiptReservationId) || reservations[0] || null

    if (!selectedRes) {
      container.innerHTML =
        '<div class="card"><h2 class="card-title">🧾 インボイス対応 簡易領収書</h2><p class="muted">領収書を発行できる予約がありません。</p></div>'
      return
    }

    adminUi.receiptReservationId = selectedRes.id
    var customer = Logic.getCustomerById(appState, selectedRes.customerId)
    var menu = Logic.getMenuById(appState, selectedRes.menuId)
    var shop = appState.settings || {}

    if (!adminUi.receiptAddressee) {
      adminUi.receiptAddressee = customer ? customer.name : ""
    }
    if (!adminUi.receiptNote) {
      adminUi.receiptNote = menu ? menu.name + " 代として" : "施術・レッスン代として"
    }

    var price = menu ? menu.price : 0
    var taxRate = menu ? menu.taxRate || 10 : 10
    var taxCalc = Logic.calculateInvoiceTax(price, taxRate)
    var issueDate = Logic.formatDateYMD(new Date())

    var resOptions = reservations
      .map(function (r) {
        var c = Logic.getCustomerById(appState, r.customerId)
        var m = Logic.getMenuById(appState, r.menuId)
        return (
          '<option value="' +
          escapeHtml(r.id) +
          '" ' +
          (r.id === selectedRes.id ? "selected" : "") +
          ">" +
          escapeHtml(
            r.reservationCode +
              " | " +
              r.date +
              " | " +
              (c ? c.name : "") +
              " | " +
              (m ? m.name : ""),
          ) +
          "</option>"
        )
      })
      .join("")

    container.innerHTML =
      '<div class="card receipt-controls no-print">' +
      '<h2 class="card-title">🧾 インボイス対応 簡易領収書設定</h2>' +
      '<div class="form-grid">' +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="receipt-res-select">対象の予約</label>' +
      '<select id="receipt-res-select">' +
      resOptions +
      "</select>" +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="receipt-addressee-input">宛名（編集可）</label>' +
      '<input type="text" id="receipt-addressee-input" value="' +
      escapeHtml(adminUi.receiptAddressee) +
      '">' +
      "</div>" +
      '<div class="form-group" style="margin-bottom:0;">' +
      '<label for="receipt-note-input">但し書き（編集可）</label>' +
      '<input type="text" id="receipt-note-input" value="' +
      escapeHtml(adminUi.receiptNote) +
      '">' +
      "</div>" +
      "</div>" +
      '<div class="btn-row" style="margin-top:12px;">' +
      '<button type="button" id="btn-print-receipt" class="btn btn-primary">🖨️ 印刷 / PDF保存</button>' +
      "</div>" +
      "</div>" +
      '<div id="receipt-printable" class="receipt-sheet">' +
      '<div class="receipt-header">' +
      '<h2 class="receipt-title">領 収 書</h2>' +
      '<div style="text-align:right;font-size:0.88rem;">' +
      "<div>発行日: " +
      escapeHtml(issueDate) +
      "</div>" +
      "<div>No. " +
      escapeHtml(selectedRes.reservationCode) +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="receipt-addressee"><span id="receipt-addressee-text">' +
      escapeHtml(adminUi.receiptAddressee) +
      "</span> 様</div>" +
      '<div class="receipt-amount-box">' +
      "<span>領収金額（税込）</span>" +
      '<span class="receipt-amount">' +
      formatYen(taxCalc.total) +
      " −</span>" +
      "</div>" +
      '<div style="margin-bottom:14px;">但し <span id="receipt-note-text">' +
      escapeHtml(adminUi.receiptNote) +
      "</span> 上記正に領収いたしました。</div>" +
      '<table class="receipt-breakdown">' +
      "<thead><tr><th>税率区分</th><th>税込合計</th><th>税抜金額</th><th>内消費税額</th></tr></thead>" +
      "<tbody>" +
      "<tr>" +
      "<td>" +
      taxCalc.taxRate +
      "%対象</td>" +
      "<td>" +
      formatYen(taxCalc.total) +
      "</td>" +
      "<td>" +
      formatYen(taxCalc.net) +
      "</td>" +
      "<td>" +
      formatYen(taxCalc.tax) +
      "</td>" +
      "</tr>" +
      "</tbody>" +
      "</table>" +
      '<div class="receipt-issuer">' +
      "<div><strong>" +
      escapeHtml(shop.shopName || "") +
      "</strong></div>" +
      '<div>適格請求書発行事業者登録番号: <strong id="receipt-invoice-number">' +
      escapeHtml(shop.invoiceNumber || "未設定") +
      "</strong></div>" +
      "<div>所在地: " +
      escapeHtml(shop.address || "") +
      "</div>" +
      "<div>TEL: " +
      escapeHtml(shop.phone || "") +
      "</div>" +
      "</div>" +
      "</div>"

    document.getElementById("receipt-res-select").addEventListener("change", function (e) {
      adminUi.receiptReservationId = e.target.value
      var r = Logic.getReservationById(appState, e.target.value)
      var c = r ? Logic.getCustomerById(appState, r.customerId) : null
      var m = r ? Logic.getMenuById(appState, r.menuId) : null
      adminUi.receiptAddressee = c ? c.name : ""
      adminUi.receiptNote = m ? m.name + " 代として" : "施術・レッスン代として"
      renderA05(container)
    })

    document.getElementById("receipt-addressee-input").addEventListener("input", function (e) {
      adminUi.receiptAddressee = e.target.value
      var t = document.getElementById("receipt-addressee-text")
      if (t) t.textContent = e.target.value
    })

    document.getElementById("receipt-note-input").addEventListener("input", function (e) {
      adminUi.receiptNote = e.target.value
      var t = document.getElementById("receipt-note-text")
      if (t) t.textContent = e.target.value
    })

    document.getElementById("btn-print-receipt").addEventListener("click", function () {
      window.print()
    })
  }

  function renderA06(container) {
    var s = appState.settings || {}
    var closed = s.closedWeekdays || []

    var weekdayChecks = WEEKDAY_LABELS.map(function (label, idx) {
      var checked = closed.indexOf(idx) !== -1 ? "checked" : ""
      return (
        '<label class="weekday-label"><input type="checkbox" name="closedWeekday" value="' +
        idx +
        '" ' +
        checked +
        "> " +
        label +
        "</label>"
      )
    }).join("")

    var menuCards =
      appState.menus.length === 0
        ? '<p class="muted">登録済みのメニューがありません。上のフォームから追加してください。</p>'
        : appState.menus
            .map(function (m) {
              return (
                '<div class="menu-edit-item" style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:12px;background:#f8fafc;">' +
                '<div class="form-grid">' +
                '<div class="form-group"><label>メニュー名</label><input type="text" data-menu-name="' +
                escapeHtml(m.id) +
                '" value="' +
                escapeHtml(m.name || "") +
                '" required></div>' +
                '<div class="form-group"><label>税込価格（円）</label><input type="number" min="0" step="100" data-menu-price="' +
                escapeHtml(m.id) +
                '" value="' +
                escapeHtml(m.price) +
                '"></div>' +
                '<div class="form-group"><label>所要時間（分）</label><input type="number" min="10" max="300" step="5" data-menu-duration="' +
                escapeHtml(m.id) +
                '" value="' +
                escapeHtml(m.durationMin) +
                '"></div>' +
                '<div class="form-group"><label>定員（1=個人枠、2以上=クラス）</label><input type="number" min="1" max="50" data-menu-capacity="' +
                escapeHtml(m.id) +
                '" value="' +
                escapeHtml(m.capacity) +
                '"></div>' +
                '<div class="form-group"><label>説明文（任意）</label><input type="text" data-menu-desc="' +
                escapeHtml(m.id) +
                '" value="' +
                escapeHtml(m.description || "") +
                '" placeholder="予約入力画面に表示される一言説明"></div>' +
                '<div class="form-group" style="display:flex;align-items:flex-end;"><label class="weekday-label"><input type="checkbox" data-menu-ticket="' +
                escapeHtml(m.id) +
                '" ' +
                (m.ticketEligible ? "checked" : "") +
                "> 回数券の対象にする</label></div>" +
                '<div class="form-group"><label>外部決済リンクURL（任意）</label><input type="url" data-menu-pay="' +
                escapeHtml(m.id) +
                '" value="' +
                escapeHtml(m.paymentUrl || "") +
                '" placeholder="https://buy.stripe.com/..."></div>' +
                '<div class="form-group"><label>オンライン会議URL（任意）</label><input type="url" data-menu-meet="' +
                escapeHtml(m.id) +
                '" value="' +
                escapeHtml(m.meetingUrl || "") +
                '" placeholder="https://meet.google.com/..."></div>' +
                "</div>" +
                '<div class="btn-row" style="margin-top:8px;">' +
                '<button type="button" class="btn btn-sm btn-primary" data-save-menu="' +
                escapeHtml(m.id) +
                '">💾 変更を保存</button>' +
                '<button type="button" class="btn btn-sm btn-danger" data-delete-menu="' +
                escapeHtml(m.id) +
                '">🗑️ 削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("")

    var folderStatusText = fsState.dirHandle
      ? "接続中：「" +
        escapeHtml(fsState.folderName) +
        "/" +
        DATA_FILE_NAME +
        "」（変更のたびに自動保存されます）"
      : fsState.supported
        ? "未接続（ブラウザ内のみに保存中）。下のボタンからパソコンの好きなフォルダを選ぶと、以降すべての変更が自動上書き保存されます。"
        : "このブラウザはPCフォルダ自動保存に非対応です（PC版Chrome/Edgeで対応）。下のJSONバックアップ保存をご利用ください。"

    container.innerHTML =
      '<div class="card">' +
      '<h2 class="card-title">📁 パソコンの指定フォルダへ自動保存（Chrome / Edge推奨）</h2>' +
      '<p class="muted" style="margin-top:0;">' +
      folderStatusText +
      "</p>" +
      '<div class="btn-row">' +
      (fsState.supported
        ? '<button type="button" id="btn-settings-pick-folder" class="btn btn-primary">📁 ' +
          (fsState.dirHandle ? "保存フォルダを変更する" : "パソコンの保存フォルダを選ぶ") +
          "</button>"
        : "") +
      (fsState.dirHandle
        ? '<button type="button" id="btn-settings-disconnect-folder" class="btn btn-sm">自動保存を解除</button>'
        : "") +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">📥 CSV出力（UTF-8 BOM付き・Excel文字化け対策済）</h2>' +
      '<p class="muted" style="margin-top:0;">すべてのデータをいつでも手元へ持ち出せます。</p>' +
      '<div class="btn-row">' +
      '<button type="button" id="btn-csv-reservations" class="btn btn-primary">📥 予約一覧 CSV</button>' +
      '<button type="button" id="btn-csv-customers" class="btn btn-primary">📥 顧客一覧 CSV</button>' +
      '<button type="button" id="btn-csv-tickets" class="btn btn-primary">📥 回数券一覧 CSV</button>' +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">💾 JSON全件バックアップ ＆ 復元</h2>' +
      '<div class="btn-row" style="margin-bottom:12px;">' +
      '<button type="button" id="btn-export-json" class="btn btn-accent">💾 全データ JSONバックアップ</button>' +
      '<label class="btn" style="cursor:pointer;">📤 JSONファイルから復元<input type="file" id="json-import-input" accept=".json,application/json" style="display:none;"></label>' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-load-sample" class="btn btn-sm">🔄 初期サンプルデータを再投入</button>' +
      '<button type="button" id="btn-reset-empty" class="btn btn-sm btn-danger">🗑️ 全データを初期化（空にする）</button>' +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">⚙️ 店舗基本情報・営業時間・インボイス設定</h2>' +
      '<form id="form-shop-settings">' +
      '<div class="form-grid">' +
      '<div class="form-group"><label for="set-shop-name">店舗・教室名</label><input type="text" id="set-shop-name" required value="' +
      escapeHtml(s.shopName || "") +
      '"></div>' +
      '<div class="form-group"><label for="set-invoice-num">インボイス登録番号（T+13桁）</label><input type="text" id="set-invoice-num" value="' +
      escapeHtml(s.invoiceNumber || "") +
      '" placeholder="T1234567890123"></div>' +
      '<div class="form-group"><label for="set-address">所在地</label><input type="text" id="set-address" value="' +
      escapeHtml(s.address || "") +
      '"></div>' +
      '<div class="form-group"><label for="set-phone">電話番号</label><input type="tel" id="set-phone" value="' +
      escapeHtml(s.phone || "") +
      '"></div>' +
      '<div class="form-group"><label for="set-open">営業開始時刻</label><input type="time" id="set-open" required value="' +
      escapeHtml(s.openTime || "09:00") +
      '"></div>' +
      '<div class="form-group"><label for="set-close">営業終了時刻</label><input type="time" id="set-close" required value="' +
      escapeHtml(s.closeTime || "20:00") +
      '"></div>' +
      '<div class="form-group"><label for="set-step">予約枠の刻み（分）</label><input type="number" id="set-step" min="10" max="120" step="5" value="' +
      escapeHtml(s.slotStepMin || 30) +
      '"></div>' +
      "</div>" +
      '<div class="form-group">' +
      "<label>定休日</label>" +
      '<div class="weekday-list">' +
      weekdayChecks +
      "</div>" +
      "</div>" +
      '<button type="submit" class="btn btn-primary">💾 店舗設定を保存</button>' +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">📋 メニュー管理・外部決済URL設定</h2>' +
      '<form id="form-add-menu" style="margin-bottom:16px;">' +
      '<div class="form-grid">' +
      '<div class="form-group"><label for="new-menu-name">新規メニュー名</label><input type="text" id="new-menu-name" required placeholder="例：骨盤矯正 45分"></div>' +
      '<div class="form-group"><label for="new-menu-price">税込価格（円）</label><input type="number" id="new-menu-price" min="0" step="100" required value="5500"></div>' +
      '<div class="form-group"><label for="new-menu-duration">所要時間（分）</label><input type="number" id="new-menu-duration" min="10" max="300" step="5" required value="60"></div>' +
      '<div class="form-group"><label for="new-menu-capacity">定員（1=個人枠、2以上=クラス）</label><input type="number" id="new-menu-capacity" min="1" max="50" required value="1"></div>' +
      '<div class="form-group"><label for="new-menu-desc">説明文（任意）</label><input type="text" id="new-menu-desc" placeholder="お客様画面に表示される一言説明"></div>' +
      '<div class="form-group" style="display:flex;align-items:flex-end;"><label class="weekday-label"><input type="checkbox" id="new-menu-ticket" checked> 回数券の対象にする</label></div>' +
      "</div>" +
      '<button type="submit" class="btn btn-primary">＋ メニューを追加</button>' +
      "</form>" +
      '<h3 style="margin:18px 0 10px;font-size:0.95rem;">登録済みメニューの変更・削除</h3>' +
      menuCards +
      "</div>"

    var btnPickFolder = document.getElementById("btn-settings-pick-folder")
    if (btnPickFolder) {
      btnPickFolder.addEventListener("click", connectPcFolder)
    }
    var btnDisconnectFolder = document.getElementById("btn-settings-disconnect-folder")
    if (btnDisconnectFolder) {
      btnDisconnectFolder.addEventListener("click", disconnectPcFolder)
    }

    var formAddMenu = document.getElementById("form-add-menu")
    if (formAddMenu) {
      formAddMenu.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("new-menu-name").value.trim()
        if (!name) return
        var price = Math.max(0, parseInt(document.getElementById("new-menu-price").value, 10) || 0)
        var durationMin = Math.max(
          10,
          parseInt(document.getElementById("new-menu-duration").value, 10) || 60,
        )
        var capacity = Math.max(
          1,
          parseInt(document.getElementById("new-menu-capacity").value, 10) || 1,
        )
        var desc = document.getElementById("new-menu-desc").value.trim()
        var ticketEligible = document.getElementById("new-menu-ticket").checked
        var next = Logic.deepClone(appState)
        next.menus.push({
          id: "menu_" + Date.now(),
          name: name,
          description: desc,
          durationMin: durationMin,
          price: price,
          taxRate: 10,
          capacity: capacity,
          ticketEligible: ticketEligible,
          paymentUrl: "",
          meetingUrl: "",
          active: true,
        })
        saveState(next)
        showToast("メニュー「" + name + "」を追加しました。")
        renderAll()
      })
    }

    var todayCompact = Logic.formatDateYMD(new Date()).replace(/-/g, "")

    document.getElementById("btn-csv-reservations").addEventListener("click", function () {
      downloadFile(
        "reservations_" + todayCompact + ".csv",
        Logic.exportReservationsCSV(appState),
        "text/csv;charset=utf-8",
      )
      showToast("予約一覧CSVを出力しました。")
    })

    document.getElementById("btn-csv-customers").addEventListener("click", function () {
      downloadFile(
        "customers_" + todayCompact + ".csv",
        Logic.exportCustomersCSV(appState),
        "text/csv;charset=utf-8",
      )
      showToast("顧客一覧CSVを出力しました。")
    })

    document.getElementById("btn-csv-tickets").addEventListener("click", function () {
      downloadFile(
        "tickets_" + todayCompact + ".csv",
        Logic.exportTicketsCSV(appState),
        "text/csv;charset=utf-8",
      )
      showToast("回数券一覧CSVを出力しました。")
    })

    document.getElementById("btn-export-json").addEventListener("click", function () {
      downloadFile(
        "booking_backup_" + todayCompact + ".json",
        Logic.exportStateJSON(appState),
        "application/json;charset=utf-8",
      )
      showToast("全データのJSONバックアップを保存しました。")
    })

    document.getElementById("json-import-input").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0]
      if (!file) return
      var reader = new FileReader()
      reader.onload = function () {
        var res = Logic.importStateJSON(String(reader.result || ""))
        e.target.value = ""
        if (!res.ok) {
          showToast("復元エラー: " + res.error)
          return
        }
        saveState(res.state)
        adminUi.lastPromotion = null
        adminUi.receiptAddressee = ""
        adminUi.receiptNote = ""
        showToast("JSONファイルから全データを復元しました。")
        renderAll()
      }
      reader.readAsText(file, "utf-8")
    })

    document.getElementById("btn-load-sample").addEventListener("click", function () {
      if (
        !window.confirm(
          "現在のデータを上書きして、初期サンプルデータを再投入してもよろしいですか？",
        )
      ) {
        return
      }
      saveState(Logic.createSampleData())
      adminUi.lastPromotion = null
      adminUi.receiptAddressee = ""
      adminUi.receiptNote = ""
      showToast("初期サンプルデータを再投入しました。")
      renderAll()
    })

    document.getElementById("btn-reset-empty").addEventListener("click", function () {
      if (
        !window.confirm(
          "全データ（予約・顧客・メニュー・スタッフ・回数券）を初期化（空）にします。元に戻せません。よろしいですか？",
        )
      ) {
        return
      }
      saveState(Logic.createEmptyState())
      adminUi.lastPromotion = null
      adminUi.receiptAddressee = ""
      adminUi.receiptNote = ""
      showToast("全データを初期化しました。")
      renderAll()
    })

    document.getElementById("form-shop-settings").addEventListener("submit", function (e) {
      e.preventDefault()
      var next = Logic.deepClone(appState)
      var checkedDays = []
      container.querySelectorAll('input[name="closedWeekday"]:checked').forEach(function (cb) {
        checkedDays.push(parseInt(cb.value, 10))
      })
      next.settings.shopName = document.getElementById("set-shop-name").value.trim()
      next.settings.invoiceNumber = document.getElementById("set-invoice-num").value.trim()
      next.settings.address = document.getElementById("set-address").value.trim()
      next.settings.phone = document.getElementById("set-phone").value.trim()
      next.settings.openTime = document.getElementById("set-open").value
      next.settings.closeTime = document.getElementById("set-close").value
      next.settings.slotStepMin = Math.max(
        5,
        parseInt(document.getElementById("set-step").value, 10) || 30,
      )
      next.settings.closedWeekdays = checkedDays
      saveState(next)
      showToast("店舗設定を保存しました。")
      renderAll()
    })

    container.querySelectorAll("[data-save-menu]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-save-menu")
        var nameInput = container.querySelector('[data-menu-name="' + id + '"]')
        var priceInput = container.querySelector('[data-menu-price="' + id + '"]')
        var durInput = container.querySelector('[data-menu-duration="' + id + '"]')
        var capInput = container.querySelector('[data-menu-capacity="' + id + '"]')
        var descInput = container.querySelector('[data-menu-desc="' + id + '"]')
        var ticketInput = container.querySelector('[data-menu-ticket="' + id + '"]')
        var payInput = container.querySelector('[data-menu-pay="' + id + '"]')
        var meetInput = container.querySelector('[data-menu-meet="' + id + '"]')
        var nextName = nameInput ? nameInput.value.trim() : ""
        if (!nextName) {
          showToast("メニュー名を入力してください。")
          return
        }
        var next = Logic.deepClone(appState)
        var menu = next.menus.find(function (m) {
          return m.id === id
        })
        if (!menu) return
        menu.name = nextName
        menu.price = Math.max(0, parseInt(priceInput ? priceInput.value : "0", 10) || 0)
        menu.durationMin = Math.max(10, parseInt(durInput ? durInput.value : "60", 10) || 60)
        menu.capacity = Math.max(1, parseInt(capInput ? capInput.value : "1", 10) || 1)
        menu.description = descInput ? descInput.value.trim() : ""
        menu.ticketEligible = ticketInput ? Boolean(ticketInput.checked) : false
        menu.paymentUrl = payInput ? payInput.value.trim() : ""
        menu.meetingUrl = meetInput ? meetInput.value.trim() : ""
        saveState(next)
        showToast("メニュー「" + menu.name + "」の変更を保存しました。")
        renderAll()
      })
    })

    container.querySelectorAll("[data-delete-menu]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-delete-menu")
        var target = appState.menus.find(function (m) {
          return m.id === id
        })
        if (!target) return
        if (!window.confirm("メニュー「" + target.name + "」を削除してもよろしいですか？")) return
        var next = Logic.deepClone(appState)
        next.menus = next.menus.filter(function (m) {
          return m.id !== id
        })
        if (bookingDraft.menuId === id) {
          var fallbackMenu = next.menus.find(function (m) {
            return m.active !== false
          })
          bookingDraft.menuId = fallbackMenu ? fallbackMenu.id : ""
        }
        saveState(next)
        showToast("メニュー「" + target.name + "」を削除しました。")
        renderAll()
      })
    })
  }

  /* =========================================================================
   * 初期化・グローバルナビゲーションイベント
   * ========================================================================= */
  document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("btn-mode-customer").addEventListener("click", function () {
      currentMode = "customer"
      renderAll()
    })

    document.getElementById("btn-mode-admin").addEventListener("click", function () {
      currentMode = "admin"
      renderAll()
    })

    document.querySelectorAll("#admin-tabs .tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentAdminTab = btn.getAttribute("data-tab")
        renderAdminView()
      })
    })

    renderAll()

    loadPersistedDirHandle().then(function (saved) {
      if (!saved) return
      fsState.savedHandle = saved
      fsState.folderName = saved.name || "選択フォルダ"
      if (typeof saved.queryPermission === "function") {
        saved
          .queryPermission({ mode: "readwrite" })
          .then(function (perm) {
            if (perm === "granted") {
              activateDirHandle(saved, true)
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
  })
})()
