;(function () {
  "use strict"

  var STORAGE_KEY = "reserva_daitai_state_v1"
  var DATA_FILE_NAME = "reserva-daitai-data.json"
  var FS_DB_NAME = "reserva_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var CATEGORIES = ["セミナー", "ワークショップ", "教室・レッスン", "説明会", "交流会"]
  var STATUS_LABELS = {
    confirmed: "申込確定",
    checked_in: "受付済",
    waitlist: "キャンセル待ち",
    cancelled: "キャンセル",
  }
  var PAYMENT_LABELS = {
    unpaid: "当日現金・未払い",
    paid_onsite: "現地決済済",
    paid_pre: "事前決済済",
    free: "無料",
  }

  var toastTimer = null

  var fsState = {
    supported: typeof window.showDirectoryPicker === "function",
    dirHandle: null,
    savedHandle: null,
    folderName: "",
    lastSavedAt: "",
    error: "",
  }
  var fsWriteChain = Promise.resolve()

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatDateYMD(date) {
    var y = date.getFullYear()
    var m = String(date.getMonth() + 1).padStart(2, "0")
    var d = String(date.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + d
  }

  function addDaysYMD(baseDate, days) {
    var d = new Date(baseDate.getTime())
    d.setDate(d.getDate() + days)
    return formatDateYMD(d)
  }

  function formatTimeHMS(date) {
    return (
      String(date.getHours()).padStart(2, "0") +
      ":" +
      String(date.getMinutes()).padStart(2, "0") +
      ":" +
      String(date.getSeconds()).padStart(2, "0")
    )
  }

  function formatYen(amount) {
    var n = Number(amount) || 0
    if (n <= 0) return "無料"
    return "¥" + n.toLocaleString("ja-JP")
  }

  function generateId(prefix) {
    return prefix + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6)
  }

  function generateBookingCode() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    var code = "RSV-"
    for (var i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }

  function createSampleState() {
    var today = new Date()
    var d1 = addDaysYMD(today, 2)
    var d2 = addDaysYMD(today, 5)
    var d3 = addDaysYMD(today, 9)

    var ev1Id = "ev_sample_1"
    var ev2Id = "ev_sample_2"
    var ev3Id = "ev_sample_3"

    return {
      version: 1,
      orgName: "ひだまりカルチャー＆セミナー受付台帳",
      events: [
        {
          id: ev1Id,
          title: "はじめての生成AI業務活用ワークショップ（少人数実践編）",
          category: "ワークショップ",
          date: d1,
          startTime: "14:00",
          endTime: "16:00",
          capacity: 4,
          fee: 3300,
          location: "第1会議室（駅前ビル4F）",
          instructor: "佐藤 健太",
          status: "open",
          description: "ノートPC持参で、日々の事務作業をAIで短縮する手順をその場で体験します。",
        },
        {
          id: ev2Id,
          title: "週末パン作り教室｜焼きたて塩バターロール",
          category: "教室・レッスン",
          date: d2,
          startTime: "10:00",
          endTime: "12:30",
          capacity: 6,
          fee: 4500,
          location: "キッチンスタジオA",
          instructor: "高橋 美咲",
          status: "open",
          description: "初心者歓迎。エプロンとハンドタオルをお持ちください（材料費込）。",
        },
        {
          id: ev3Id,
          title: "小規模事業者向け 補助金・IT導入ミニ説明会",
          category: "説明会",
          date: d3,
          startTime: "19:00",
          endTime: "20:00",
          capacity: 15,
          fee: 0,
          location: "オンライン（Zoom URLは前日送付）",
          instructor: "鈴木 誠",
          status: "open",
          description: "最新制度のポイントと申請前の準備チェックリストを解説します。",
        },
      ],
      bookings: [
        {
          id: "bk_sample_1",
          code: "RSV-A102K",
          eventId: ev1Id,
          name: "山田 花子",
          kana: "ヤマダ ハナコ",
          email: "hanako.yamada@example.com",
          phone: "090-1234-5678",
          count: 2,
          status: "checked_in",
          paymentStatus: "paid_onsite",
          checkedInAt: d1 + " 13:48",
          memo: "同僚と2名で参加します。",
          createdAt: formatDateYMD(today) + " 09:15",
        },
        {
          id: "bk_sample_2",
          code: "RSV-B204M",
          eventId: ev1Id,
          name: "中村 太郎",
          kana: "ナカムラ タロウ",
          email: "taro.nakamura@example.com",
          phone: "080-2345-6789",
          count: 2,
          status: "confirmed",
          paymentStatus: "unpaid",
          checkedInAt: "",
          memo: "領収書（会社名義）希望",
          createdAt: formatDateYMD(today) + " 10:20",
        },
        {
          id: "bk_sample_3",
          code: "RSV-W309P",
          eventId: ev1Id,
          name: "小林 彩",
          kana: "コバヤシ アヤ",
          email: "aya.kobayashi@example.com",
          phone: "070-3456-7890",
          count: 1,
          status: "waitlist",
          paymentStatus: "unpaid",
          checkedInAt: "",
          memo: "空きが出たらぜひ参加したいです。",
          createdAt: formatDateYMD(today) + " 11:05",
        },
        {
          id: "bk_sample_4",
          code: "RSV-C412R",
          eventId: ev2Id,
          name: "伊藤 結衣",
          kana: "イトウ ユイ",
          email: "yui.ito@example.com",
          phone: "090-4567-8901",
          count: 1,
          status: "confirmed",
          paymentStatus: "paid_pre",
          checkedInAt: "",
          memo: "アレルギーなし",
          createdAt: formatDateYMD(today) + " 12:30",
        },
        {
          id: "bk_sample_5",
          code: "RSV-D518S",
          eventId: ev3Id,
          name: "渡辺 健一",
          kana: "ワタナベ ケンイチ",
          email: "kenichi.watanabe@example.com",
          phone: "080-5678-9012",
          count: 1,
          status: "confirmed",
          paymentStatus: "free",
          checkedInAt: "",
          memo: "Zoom事前テスト希望",
          createdAt: formatDateYMD(today) + " 13:10",
        },
      ],
    }
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== "object") return null
    var orgName =
      typeof raw.orgName === "string" && raw.orgName.trim()
        ? raw.orgName.trim()
        : "イベント・教室受付台帳"
    var events = Array.isArray(raw.events) ? raw.events : []
    var bookings = Array.isArray(raw.bookings) ? raw.bookings : []

    var cleanEvents = events
      .filter(function (ev) {
        return ev && typeof ev === "object" && ev.id && ev.title
      })
      .map(function (ev) {
        return {
          id: String(ev.id),
          title: String(ev.title),
          category: String(ev.category || "セミナー"),
          date: String(ev.date || formatDateYMD(new Date())),
          startTime: String(ev.startTime || "10:00"),
          endTime: String(ev.endTime || "11:00"),
          capacity: Math.max(1, parseInt(ev.capacity, 10) || 1),
          fee: Math.max(0, parseInt(ev.fee, 10) || 0),
          location: String(ev.location || ""),
          instructor: String(ev.instructor || ""),
          status: ev.status === "closed" ? "closed" : "open",
          description: String(ev.description || ""),
        }
      })

    var cleanBookings = bookings
      .filter(function (bk) {
        return bk && typeof bk === "object" && bk.id && bk.name
      })
      .map(function (bk) {
        var st = bk.status
        if (st !== "confirmed" && st !== "checked_in" && st !== "waitlist" && st !== "cancelled") {
          st = "confirmed"
        }
        var pay = bk.paymentStatus
        if (pay !== "unpaid" && pay !== "paid_onsite" && pay !== "paid_pre" && pay !== "free") {
          pay = "unpaid"
        }
        return {
          id: String(bk.id),
          code: String(bk.code || generateBookingCode()),
          eventId: String(bk.eventId || ""),
          name: String(bk.name),
          kana: String(bk.kana || ""),
          email: String(bk.email || ""),
          phone: String(bk.phone || ""),
          count: Math.max(1, parseInt(bk.count, 10) || 1),
          status: st,
          paymentStatus: pay,
          checkedInAt: String(bk.checkedInAt || ""),
          memo: String(bk.memo || ""),
          createdAt: String(bk.createdAt || ""),
        }
      })

    return {
      version: 1,
      orgName: orgName,
      events: cleanEvents,
      bookings: cleanBookings,
    }
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        var parsed = JSON.parse(raw)
        var clean = sanitizeState(parsed)
        if (clean) return clean
      }
    } catch (e) {
      // ignore corrupted storage
    }
    var sample = createSampleState()
    persistLocal(sample)
    return sample
  }

  function persistLocal(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      // localStorage unavailable
    }
  }

  var appState = loadState()

  var ui = {
    activeTab: "apply",
    selectedEventId: "",
    lastBookingId: "",
    editingEventId: "",
    editingBookingId: "",
    filterEventId: "all",
    filterStatus: "all",
    filterQuery: "",
    lastPromotion: null, // { bookingId, name, eventTitle, text }
    applyDraft: {
      name: "",
      kana: "",
      email: "",
      phone: "",
      count: 1,
      paymentStatus: "unpaid",
      memo: "",
    },
  }

  function ensureValidSelections() {
    var openEvents = appState.events.filter(function (ev) {
      return ev.status === "open"
    })
    var hasSelected = openEvents.some(function (ev) {
      return ev.id === ui.selectedEventId
    })
    if (!hasSelected) {
      ui.selectedEventId = openEvents.length > 0 ? openEvents[0].id : ""
    }

    if (
      ui.filterEventId !== "all" &&
      !appState.events.some(function (ev) {
        return ev.id === ui.filterEventId
      })
    ) {
      ui.filterEventId = "all"
    }

    if (
      ui.editingEventId &&
      !appState.events.some(function (ev) {
        return ev.id === ui.editingEventId
      })
    ) {
      ui.editingEventId = ""
    }

    if (
      ui.editingBookingId &&
      !appState.bookings.some(function (bk) {
        return bk.id === ui.editingBookingId
      })
    ) {
      ui.editingBookingId = ""
    }

    if (
      ui.lastBookingId &&
      !appState.bookings.some(function (bk) {
        return bk.id === ui.lastBookingId
      })
    ) {
      ui.lastBookingId = ""
    }
  }

  ensureValidSelections()

  // --- File System Access API (PC Folder Auto-Save) ---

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
        // ignore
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
          fsState.error =
            "PCフォルダへの書き込みに失敗しました: " + (err && err.message ? err.message : "")
          renderStorageBar()
        })
    })
  }

  function saveState() {
    var jsonText = JSON.stringify(appState, null, 2)
    persistLocal(appState)
    queueWriteToPcFolder(jsonText)
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast("お使いのブラウザはPCフォルダ自動保存に非対応です（PC版Chrome / Edge対応）")
      return
    }
    window
      .showDirectoryPicker({ mode: "readwrite" })
      .then(function (dirHandle) {
        fsState.dirHandle = dirHandle
        fsState.savedHandle = dirHandle
        fsState.folderName = dirHandle.name || "選択フォルダ"
        fsState.error = ""
        return persistDirHandle(dirHandle).then(function () {
          return dirHandle
            .getFileHandle(DATA_FILE_NAME)
            .then(function (fh) {
              return fh.getFile()
            })
            .then(function (file) {
              return file.text()
            })
            .then(function (text) {
              var parsed = sanitizeState(JSON.parse(text))
              if (
                parsed &&
                window.confirm(
                  "選択したフォルダ内に既存の保存ファイル（" +
                    DATA_FILE_NAME +
                    "）が見つかりました。\nフォルダ内のデータを読み込みますか？（キャンセルすると現在の画面データで上書き保存します）",
                )
              ) {
                appState = parsed
                ensureValidSelections()
                persistLocal(appState)
                fsState.lastSavedAt = formatTimeHMS(new Date())
                renderAll()
                showToast("PCフォルダからデータを読み込みました")
              } else {
                saveState()
                renderStorageBar()
                showToast("PCフォルダ「" + fsState.folderName + "」へ自動保存を開始しました")
              }
            })
            .catch(function () {
              saveState()
              renderStorageBar()
              showToast("PCフォルダ「" + fsState.folderName + "」へ自動保存を開始しました")
            })
        })
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダの連携をキャンセルまたは失敗しました")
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
          showToast("フォルダへのアクセス許可が必要です")
          return
        }
        fsState.dirHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        fsState.error = ""
        saveState()
        renderStorageBar()
        showToast("PCフォルダ「" + fsState.folderName + "」へ再接続しました")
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
    persistDirHandle(null)
    renderStorageBar()
    if (ui.activeTab === "data") renderDataTab()
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存に戻りました）")
  }

  // --- Helpers for stats & text generation ---

  function getEventById(eventId) {
    for (var i = 0; i < appState.events.length; i++) {
      if (appState.events[i].id === eventId) return appState.events[i]
    }
    return null
  }

  function getEventStats(eventId) {
    var ev = getEventById(eventId)
    var confirmedSeats = 0
    var checkedInSeats = 0
    var waitlistSeats = 0
    var cancelledCount = 0
    var bookingCount = 0

    for (var i = 0; i < appState.bookings.length; i++) {
      var bk = appState.bookings[i]
      if (bk.eventId !== eventId) continue
      bookingCount += 1
      if (bk.status === "confirmed") {
        confirmedSeats += bk.count
      } else if (bk.status === "checked_in") {
        confirmedSeats += bk.count
        checkedInSeats += bk.count
      } else if (bk.status === "waitlist") {
        waitlistSeats += bk.count
      } else if (bk.status === "cancelled") {
        cancelledCount += 1
      }
    }

    var capacity = ev ? ev.capacity : 0
    var remaining = Math.max(0, capacity - confirmedSeats)
    return {
      capacity: capacity,
      confirmedSeats: confirmedSeats,
      checkedInSeats: checkedInSeats,
      waitlistSeats: waitlistSeats,
      cancelledCount: cancelledCount,
      bookingCount: bookingCount,
      remaining: remaining,
      isFull: remaining <= 0,
    }
  }

  function buildConfirmationText(booking, ev) {
    var lines = []
    lines.push("【" + appState.orgName + "】お申し込み控え")
    lines.push("--------------------------------")
    lines.push("受付番号：" + booking.code)
    lines.push(
      "ステータス：" +
        (booking.status === "waitlist"
          ? "キャンセル待ち（空きが出次第ご連絡します）"
          : "お申し込み確定"),
    )
    if (ev) {
      lines.push("講座・イベント：" + ev.title)
      lines.push("開催日時：" + ev.date + " " + ev.startTime + "〜" + ev.endTime)
      if (ev.location) lines.push("会場／形式：" + ev.location)
      lines.push(
        "参加費：" + formatYen(ev.fee) + (booking.count > 1 ? " × " + booking.count + "名" : ""),
      )
    }
    lines.push("お名前：" + booking.name + " 様（" + booking.count + "名）")
    if (booking.memo) lines.push("備考：" + booking.memo)
    lines.push("--------------------------------")
    lines.push("※ご変更・キャンセルの際は受付番号をお知らせください。")
    return lines.join("\n")
  }

  function buildReminderText(booking, ev) {
    var lines = []
    lines.push(booking.name + " 様")
    lines.push("")
    lines.push("【" + appState.orgName + "】開催のご案内（リマインド）です。")
    if (ev) {
      lines.push("■ 講座・イベント：" + ev.title)
      lines.push("■ 開催日時：" + ev.date + " " + ev.startTime + "〜" + ev.endTime)
      if (ev.location) lines.push("■ 会場／アクセス：" + ev.location)
      lines.push(
        "■ 参加費：" +
          formatYen(ev.fee) +
          (ev.fee > 0 ? "（" + (PAYMENT_LABELS[booking.paymentStatus] || "") + "）" : ""),
      )
    }
    lines.push("■ 受付番号：" + booking.code + "（" + booking.count + "名様）")
    lines.push("")
    lines.push(
      "当日は受付にてお名前または受付番号をお伝えください。お会いできるのを楽しみにしております。",
    )
    return lines.join("\n")
  }

  function buildPromotionText(booking, ev) {
    var lines = []
    lines.push(booking.name + " 様")
    lines.push("")
    lines.push("【" + appState.orgName + "】キャンセル待ち繰り上げのご案内です。")
    lines.push("空きが出ましたため、以下の講座のお席が確定いたしました。")
    if (ev) {
      lines.push("■ 講座・イベント：" + ev.title)
      lines.push("■ 開催日時：" + ev.date + " " + ev.startTime + "〜" + ev.endTime)
      if (ev.location) lines.push("■ 会場／形式：" + ev.location)
    }
    lines.push("■ 受付番号：" + booking.code + "（" + booking.count + "名様）")
    lines.push("")
    lines.push("ご都合が合わない場合は、お手数ですが本メッセージへご返信ください。")
    return lines.join("\n")
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast(successMsg || "コピーしました")
        })
        .catch(function () {
          fallbackCopy(text, successMsg)
        })
    } else {
      fallbackCopy(text, successMsg)
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand("copy")
      showToast(successMsg || "コピーしました")
    } catch (e) {
      showToast("コピーに失敗しました。手動で選択してコピーしてください")
    }
    document.body.removeChild(ta)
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

  function tryAutoPromoteWaitlist(eventId) {
    var ev = getEventById(eventId)
    if (!ev) return null
    var stats = getEventStats(eventId)
    if (stats.remaining <= 0) return null

    for (var i = 0; i < appState.bookings.length; i++) {
      var bk = appState.bookings[i]
      if (bk.eventId === eventId && bk.status === "waitlist" && bk.count <= stats.remaining) {
        bk.status = "confirmed"
        return {
          bookingId: bk.id,
          name: bk.name,
          eventTitle: ev.title,
          text: buildPromotionText(bk, ev),
        }
      }
    }
    return null
  }

  // --- Rendering ---

  function renderHeader() {
    var titleEl = document.getElementById("header-org-name")
    if (titleEl) titleEl.textContent = appState.orgName

    var kpiEl = document.getElementById("header-kpi")
    if (kpiEl) {
      var activeBookings = appState.bookings.filter(function (b) {
        return b.status === "confirmed" || b.status === "checked_in"
      })
      var totalSeats = activeBookings.reduce(function (sum, b) {
        return sum + b.count
      }, 0)
      var checkedInSeats = appState.bookings
        .filter(function (b) {
          return b.status === "checked_in"
        })
        .reduce(function (sum, b) {
          return sum + b.count
        }, 0)
      kpiEl.innerHTML =
        '<span class="kpi-pill">開催枠 <strong>' +
        appState.events.length +
        "</strong>件</span>" +
        '<span class="kpi-pill">確定参加 <strong>' +
        totalSeats +
        "</strong>名（受付済 " +
        checkedInSeats +
        "名）</span>"
    }

    var tabButtons = document.querySelectorAll("#main-tabs .tab-btn")
    for (var i = 0; i < tabButtons.length; i++) {
      var btn = tabButtons[i]
      if (btn.getAttribute("data-tab") === ui.activeTab) {
        btn.classList.add("active")
      } else {
        btn.classList.remove("active")
      }
    }
  }

  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.className = "storage-bar no-print"

    var textHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      textHtml =
        "<strong>📁 PCフォルダ自動保存中：</strong>" +
        escapeHtml(fsState.folderName) +
        " / " +
        DATA_FILE_NAME +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "") +
        (fsState.error
          ? ' <span style="color:#b91c1c;">' + escapeHtml(fsState.error) + "</span>"
          : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="fs-disconnect">連携解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      textHtml =
        "<strong>📁 前回のPCフォルダ（" +
        escapeHtml(fsState.savedHandle.name || "選択済") +
        "）へ再接続できます</strong>（現在はブラウザ内保存のみ）"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-warning" data-action="fs-reconnect">再接続する</button>' +
        '<button type="button" class="btn btn-sm" data-action="fs-disconnect">解除</button>'
    } else if (fsState.supported) {
      textHtml =
        "<strong>💾 ブラウザ内保存モード</strong>（外部サーバー送信なし・履歴削除対策にPCフォルダ自動保存が利用できます）"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-teal" data-action="fs-connect">📁 PCフォルダへ自動保存</button>'
    } else {
      textHtml =
        "<strong>💾 ブラウザ内保存モード</strong>（外部サーバー送信なし・定期的なJSONバックアップ推奨）"
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="goto-data">⚙️ バックアップ画面</button>'
    }

    bar.innerHTML =
      '<div class="storage-bar-inner"><div class="storage-bar-text">' +
      textHtml +
      '</div><div class="storage-bar-actions">' +
      actionsHtml +
      "</div></div>"
  }

  function renderApplyTab() {
    var panel = document.getElementById("tab-apply")
    if (!panel) return

    var openEvents = appState.events.filter(function (ev) {
      return ev.status === "open"
    })

    var html = ""

    // Completed confirmation card if just submitted
    if (ui.lastBookingId) {
      var doneBk = null
      for (var i = 0; i < appState.bookings.length; i++) {
        if (appState.bookings[i].id === ui.lastBookingId) {
          doneBk = appState.bookings[i]
          break
        }
      }
      if (doneBk) {
        var doneEv = getEventById(doneBk.eventId)
        var copyText = buildConfirmationText(doneBk, doneEv)
        var isWait = doneBk.status === "waitlist"
        html +=
          '<div class="card">' +
          '<div class="confirm-box' +
          (isWait ? " is-waitlist" : "") +
          '">' +
          '<h2 class="card-title">' +
          (isWait ? "⏳ キャンセル待ちとして登録しました" : "✅ お申し込みを台帳に登録しました") +
          "</h2>" +
          '<p class="card-subtitle" style="color:inherit;">受付番号：<span class="confirm-code">' +
          escapeHtml(doneBk.code) +
          "</span></p>" +
          '<div class="copy-preview">' +
          escapeHtml(copyText) +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" data-action="copy-last-booking">📋 申込控えをコピー（LINE・メール送付用）</button>' +
          '<button type="button" class="btn" data-action="new-apply">＋ 続けて別の申込を入力</button>' +
          '<button type="button" class="btn" data-action="goto-attendees">🙋 参加者台帳で確認</button>' +
          "</div>" +
          "</div>" +
          "</div>"
        panel.innerHTML = html
        return
      }
    }

    html += '<div class="card">'
    html += '<div class="card-header">'
    html +=
      '<div><h2 class="card-title">📝 講座・イベント申込（スタッフ代理入力／動作デモ）</h2>' +
      '<p class="card-subtitle">会員登録なし・広告バナーなし・月間件数上限なし。電話やLINEで受けた申込をそのまま台帳登録し、控え文面を1クリックでコピーできます。</p></div>'
    html += "</div>"

    if (openEvents.length === 0) {
      html +=
        '<div class="empty-state">' +
        "<p>現在、受付中の講座・イベント枠がありません。</p>" +
        '<button type="button" class="btn btn-primary" data-action="goto-events">📅 開催枠を追加する</button>' +
        "</div></div>"
      panel.innerHTML = html
      return
    }

    html += '<h3 style="margin:0 0 10px;font-size:0.94rem;">1. 講座・イベントを選択</h3>'
    html += '<div class="event-picker-grid">'
    for (var j = 0; j < openEvents.length; j++) {
      var ev = openEvents[j]
      var stats = getEventStats(ev.id)
      var pct = Math.min(100, Math.round((stats.confirmedSeats / Math.max(1, ev.capacity)) * 100))
      var isSelected = ev.id === ui.selectedEventId
      html +=
        '<button type="button" class="event-pick-card' +
        (isSelected ? " selected" : "") +
        '" data-action="select-apply-event" data-event-id="' +
        escapeHtml(ev.id) +
        '">' +
        '<div class="btn-row" style="justify-content:space-between;width:100%;">' +
        '<span class="badge badge-cat">' +
        escapeHtml(ev.category) +
        "</span>" +
        (stats.isFull
          ? '<span class="badge badge-full">満席（キャンセル待ち受付）</span>'
          : '<span class="badge badge-open">残席 ' +
            stats.remaining +
            " / " +
            ev.capacity +
            "名</span>") +
        "</div>" +
        '<div class="event-pick-title">' +
        escapeHtml(ev.title) +
        "</div>" +
        '<div class="event-pick-meta">' +
        "<span>🗓️ " +
        escapeHtml(ev.date) +
        " " +
        escapeHtml(ev.startTime) +
        "〜" +
        escapeHtml(ev.endTime) +
        "</span>" +
        "<span>💴 " +
        escapeHtml(formatYen(ev.fee)) +
        "</span>" +
        (ev.location ? "<span>📍 " + escapeHtml(ev.location) + "</span>" : "") +
        "</div>" +
        '<div class="cap-bar-wrap"><div class="cap-bar-fill' +
        (stats.isFull ? " is-full" : "") +
        '" style="width:' +
        pct +
        '%"></div></div>' +
        "</button>"
    }
    html += "</div>"

    var selectedEv = getEventById(ui.selectedEventId) || openEvents[0]
    var selStats = getEventStats(selectedEv.id)
    var draft = ui.applyDraft
    var willWaitlist = selStats.remaining < (parseInt(draft.count, 10) || 1)

    html += '<h3 style="margin:18px 0 10px;font-size:0.94rem;">2. 参加者情報を入力</h3>'
    html +=
      '<form id="form-apply" class="form-grid">' +
      '<div class="form-field">' +
      '<label for="apply-name">お名前<span class="req">*</span></label>' +
      '<input id="apply-name" name="name" type="text" required placeholder="例：田中 一郎" value="' +
      escapeHtml(draft.name) +
      '" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="apply-kana">フリガナ</label>' +
      '<input id="apply-kana" name="kana" type="text" placeholder="例：タナカ イチロウ" value="' +
      escapeHtml(draft.kana) +
      '" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="apply-email">メールアドレス</label>' +
      '<input id="apply-email" name="email" type="email" placeholder="example@mail.com" value="' +
      escapeHtml(draft.email) +
      '" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="apply-phone">電話番号</label>' +
      '<input id="apply-phone" name="phone" type="tel" placeholder="090-0000-0000" value="' +
      escapeHtml(draft.phone) +
      '" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="apply-count">参加人数<span class="req">*</span></label>' +
      '<input id="apply-count" name="count" type="number" min="1" max="50" required value="' +
      escapeHtml(draft.count) +
      '" />' +
      '<span class="help-text">現在の残席：' +
      selStats.remaining +
      "名（不足時は自動でキャンセル待ち登録）</span>" +
      "</div>" +
      '<div class="form-field">' +
      '<label for="apply-payment">支払い区分</label>' +
      '<select id="apply-payment" name="paymentStatus">' +
      renderPaymentOptions(selectedEv.fee <= 0 ? "free" : draft.paymentStatus) +
      "</select>" +
      "</div>" +
      '<div class="form-field full">' +
      '<label for="apply-memo">備考・事前質問</label>' +
      '<textarea id="apply-memo" name="memo" placeholder="領収書の宛名、持ち物の質問、アレルギーなど">' +
      escapeHtml(draft.memo) +
      "</textarea>" +
      "</div>" +
      '<div class="form-field full">' +
      '<div class="btn-row">' +
      '<button type="submit" class="btn ' +
      (willWaitlist ? "btn-warning" : "btn-primary") +
      '">' +
      (willWaitlist ? "⏳ キャンセル待ちで登録する" : "✅ この内容で申込を登録する") +
      "</button>" +
      "</div>" +
      "</div>" +
      "</form>"

    html += "</div>"
    panel.innerHTML = html
  }

  function renderCategoryOptions(selected) {
    return CATEGORIES.map(function (cat) {
      return (
        '<option value="' +
        escapeHtml(cat) +
        '"' +
        (cat === selected ? " selected" : "") +
        ">" +
        escapeHtml(cat) +
        "</option>"
      )
    }).join("")
  }

  function renderPaymentOptions(selected) {
    var keys = ["unpaid", "paid_onsite", "paid_pre", "free"]
    return keys
      .map(function (k) {
        return (
          '<option value="' +
          k +
          '"' +
          (k === selected ? " selected" : "") +
          ">" +
          escapeHtml(PAYMENT_LABELS[k]) +
          "</option>"
        )
      })
      .join("")
  }

  function renderBookingStatusOptions(selected) {
    var keys = ["confirmed", "checked_in", "waitlist", "cancelled"]
    return keys
      .map(function (k) {
        return (
          '<option value="' +
          k +
          '"' +
          (k === selected ? " selected" : "") +
          ">" +
          escapeHtml(STATUS_LABELS[k]) +
          "</option>"
        )
      })
      .join("")
  }

  function renderEventsTab() {
    var panel = document.getElementById("tab-events")
    if (!panel) return

    var defaultDate = addDaysYMD(new Date(), 7)
    var html = ""

    // Add new event card
    html +=
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">➕ 新しい開催枠・講座を追加</h2>' +
      '<p class="card-subtitle">セミナー・教室・ワークショップの開催枠を件数制限なしで登録できます。</p></div>' +
      "</div>" +
      '<form id="form-add-event" class="form-grid">' +
      '<div class="form-field full">' +
      '<label for="ev-title">講座・イベント名<span class="req">*</span></label>' +
      '<input id="ev-title" name="title" type="text" required placeholder="例：初心者向けCanvaデザイン実践講座" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="ev-category">カテゴリ</label>' +
      '<select id="ev-category" name="category">' +
      renderCategoryOptions("セミナー") +
      "</select>" +
      "</div>" +
      '<div class="form-field">' +
      '<label for="ev-status">受付ステータス</label>' +
      '<select id="ev-status" name="status">' +
      '<option value="open" selected>受付中</option>' +
      '<option value="closed">受付終了</option>' +
      "</select>" +
      "</div>" +
      '<div class="form-field">' +
      '<label for="ev-date">開催日<span class="req">*</span></label>' +
      '<input id="ev-date" name="date" type="date" required value="' +
      escapeHtml(defaultDate) +
      '" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="ev-start">開始〜終了時刻</label>' +
      '<div class="btn-row" style="flex-wrap:nowrap;">' +
      '<input id="ev-start" name="startTime" type="time" value="10:00" required />' +
      "<span>〜</span>" +
      '<input id="ev-end" name="endTime" type="time" value="12:00" required />' +
      "</div>" +
      "</div>" +
      '<div class="form-field">' +
      '<label for="ev-capacity">定員（名）<span class="req">*</span></label>' +
      '<input id="ev-capacity" name="capacity" type="number" min="1" max="999" required value="10" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="ev-fee">参加費（税込・円、無料は0）</label>' +
      '<input id="ev-fee" name="fee" type="number" min="0" step="100" value="3000" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="ev-location">会場・開催形式</label>' +
      '<input id="ev-location" name="location" type="text" placeholder="例：第2会議室／オンラインZoom" />' +
      "</div>" +
      '<div class="form-field">' +
      '<label for="ev-instructor">担当講師・主催者</label>' +
      '<input id="ev-instructor" name="instructor" type="text" placeholder="例：山田 太郎" />' +
      "</div>" +
      '<div class="form-field full">' +
      '<label for="ev-desc">案内メモ・持ち物</label>' +
      '<textarea id="ev-desc" name="description" placeholder="持ち物や事前案内など"></textarea>' +
      "</div>" +
      '<div class="form-field full">' +
      '<button type="submit" class="btn btn-primary">＋ 開催枠を登録する</button>' +
      "</div>" +
      "</form>" +
      "</div>"

    // List of events
    html += '<div class="card">'
    html +=
      '<div class="card-header">' +
      '<div><h2 class="card-title">📅 登録済みの開催枠・定員一覧（' +
      appState.events.length +
      "件）</h2>" +
      '<p class="card-subtitle">全項目の編集・受付締切・削除に対応しています。</p></div>' +
      "</div>"

    if (appState.events.length === 0) {
      html +=
        '<div class="empty-state">開催枠がまだ登録されていません。上のフォームから追加するか、「⚙️ データ管理」でサンプルデータを投入してください。</div></div>'
      panel.innerHTML = html
      return
    }

    html += '<div class="item-list">'
    for (var i = 0; i < appState.events.length; i++) {
      var ev = appState.events[i]
      var stats = getEventStats(ev.id)
      var pct = Math.min(100, Math.round((stats.confirmedSeats / Math.max(1, ev.capacity)) * 100))

      if (ui.editingEventId === ev.id) {
        html +=
          '<div class="item-card is-editing">' +
          '<h3 style="margin:0 0 10px;font-size:0.96rem;">✏️ 開催枠を編集（全項目変更可）</h3>' +
          '<form class="form-grid form-edit-event" data-event-id="' +
          escapeHtml(ev.id) +
          '">' +
          '<div class="form-field full">' +
          '<label>講座・イベント名<span class="req">*</span></label>' +
          '<input name="title" type="text" required value="' +
          escapeHtml(ev.title) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>カテゴリ</label>" +
          '<select name="category">' +
          renderCategoryOptions(ev.category) +
          "</select>" +
          "</div>" +
          '<div class="form-field">' +
          "<label>受付ステータス</label>" +
          '<select name="status">' +
          '<option value="open"' +
          (ev.status === "open" ? " selected" : "") +
          ">受付中</option>" +
          '<option value="closed"' +
          (ev.status === "closed" ? " selected" : "") +
          ">受付終了</option>" +
          "</select>" +
          "</div>" +
          '<div class="form-field">' +
          '<label>開催日<span class="req">*</span></label>' +
          '<input name="date" type="date" required value="' +
          escapeHtml(ev.date) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>開始〜終了時刻</label>" +
          '<div class="btn-row" style="flex-wrap:nowrap;">' +
          '<input name="startTime" type="time" required value="' +
          escapeHtml(ev.startTime) +
          '" />' +
          "<span>〜</span>" +
          '<input name="endTime" type="time" required value="' +
          escapeHtml(ev.endTime) +
          '" />' +
          "</div>" +
          "</div>" +
          '<div class="form-field">' +
          '<label>定員（名）<span class="req">*</span></label>' +
          '<input name="capacity" type="number" min="1" max="999" required value="' +
          escapeHtml(ev.capacity) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>参加費（円）</label>" +
          '<input name="fee" type="number" min="0" step="100" value="' +
          escapeHtml(ev.fee) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>会場・開催形式</label>" +
          '<input name="location" type="text" value="' +
          escapeHtml(ev.location) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>担当講師・主催者</label>" +
          '<input name="instructor" type="text" value="' +
          escapeHtml(ev.instructor) +
          '" />' +
          "</div>" +
          '<div class="form-field full">' +
          "<label>案内メモ・持ち物</label>" +
          '<textarea name="description">' +
          escapeHtml(ev.description) +
          "</textarea>" +
          "</div>" +
          '<div class="form-field full btn-row">' +
          '<button type="submit" class="btn btn-primary">💾 変更を保存</button>' +
          '<button type="button" class="btn" data-action="cancel-edit-event">キャンセル</button>' +
          "</div>" +
          "</form>" +
          "</div>"
      } else {
        var statusBadge =
          ev.status === "closed"
            ? '<span class="badge badge-closed">受付終了</span>'
            : stats.isFull
              ? '<span class="badge badge-full">満席（残0名）</span>'
              : '<span class="badge badge-open">受付中（残' + stats.remaining + "名）</span>"

        html +=
          '<div class="item-card">' +
          '<div class="item-top">' +
          "<div>" +
          '<div class="btn-row" style="margin-bottom:5px;">' +
          '<span class="badge badge-cat">' +
          escapeHtml(ev.category) +
          "</span>" +
          statusBadge +
          "</div>" +
          '<h3 class="item-title">' +
          escapeHtml(ev.title) +
          "</h3>" +
          "</div>" +
          '<div style="font-weight:700;font-size:0.95rem;color:var(--primary);">' +
          escapeHtml(formatYen(ev.fee)) +
          "</div>" +
          "</div>" +
          '<div class="item-meta">' +
          "<span>🗓️ " +
          escapeHtml(ev.date) +
          " " +
          escapeHtml(ev.startTime) +
          "〜" +
          escapeHtml(ev.endTime) +
          "</span>" +
          "<span>👥 確定 " +
          stats.confirmedSeats +
          " / 定員 " +
          ev.capacity +
          "名（受付済 " +
          stats.checkedInSeats +
          "名" +
          (stats.waitlistSeats > 0 ? "・待ち " + stats.waitlistSeats + "名" : "") +
          "）</span>" +
          (ev.location ? "<span>📍 " + escapeHtml(ev.location) + "</span>" : "") +
          (ev.instructor ? "<span>👤 講師：" + escapeHtml(ev.instructor) + "</span>" : "") +
          "</div>" +
          '<div class="cap-bar-wrap"><div class="cap-bar-fill' +
          (stats.isFull ? " is-full" : "") +
          '" style="width:' +
          pct +
          '%"></div></div>' +
          (ev.description ? '<p class="item-desc">' + escapeHtml(ev.description) + "</p>" : "") +
          '<div class="item-actions">' +
          '<button type="button" class="btn btn-sm" data-action="filter-event-attendees" data-event-id="' +
          escapeHtml(ev.id) +
          '">🙋 参加者を見る</button>' +
          '<button type="button" class="btn btn-sm" data-action="edit-event" data-event-id="' +
          escapeHtml(ev.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-action="delete-event" data-event-id="' +
          escapeHtml(ev.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>"
      }
    }
    html += "</div></div>"
    panel.innerHTML = html
  }

  function renderAttendeesTab() {
    var panel = document.getElementById("tab-attendees")
    if (!panel) return

    var query = (ui.filterQuery || "").trim().toLowerCase()
    var filtered = appState.bookings.filter(function (bk) {
      if (ui.filterEventId !== "all" && bk.eventId !== ui.filterEventId) return false
      if (ui.filterStatus !== "all" && bk.status !== ui.filterStatus) return false
      if (query) {
        var hay = (
          bk.name +
          " " +
          bk.kana +
          " " +
          bk.email +
          " " +
          bk.phone +
          " " +
          bk.code +
          " " +
          bk.memo
        ).toLowerCase()
        if (hay.indexOf(query) === -1) return false
      }
      return true
    })

    var activeSeats = 0
    var checkedInSeats = 0
    var notCheckedInSeats = 0
    var waitlistSeats = 0
    for (var i = 0; i < filtered.length; i++) {
      var b = filtered[i]
      if (b.status === "confirmed") {
        activeSeats += b.count
        notCheckedInSeats += b.count
      } else if (b.status === "checked_in") {
        activeSeats += b.count
        checkedInSeats += b.count
      } else if (b.status === "waitlist") {
        waitlistSeats += b.count
      }
    }

    var eventOptions = '<option value="all">すべての講座・イベント</option>'
    for (var j = 0; j < appState.events.length; j++) {
      var ev = appState.events[j]
      eventOptions +=
        '<option value="' +
        escapeHtml(ev.id) +
        '"' +
        (ui.filterEventId === ev.id ? " selected" : "") +
        ">" +
        escapeHtml(ev.date + " " + ev.title) +
        "</option>"
    }

    var html = '<div class="card">'
    html +=
      '<div class="card-header">' +
      '<div><h2 class="card-title">🙋 参加者受付・出欠台帳（' +
      filtered.length +
      "件表示 / 全" +
      appState.bookings.length +
      "件）</h2>" +
      '<p class="card-subtitle">当日の1タップ受付チェック、全項目編集、リマインド文面コピー、キャンセル時の待ち繰り上げに対応しています。</p></div>' +
      "</div>"

    if (ui.lastPromotion) {
      html +=
        '<div class="promotion-banner">' +
        "<div><strong>🎉 自動繰り上げ完了：</strong>" +
        escapeHtml(ui.lastPromotion.name) +
        " 様（" +
        escapeHtml(ui.lastPromotion.eventTitle) +
        "）をキャンセル待ちから「申込確定」へ繰り上げました。</div>" +
        '<div class="btn-row">' +
        '<button type="button" class="btn btn-sm btn-success" data-action="copy-promotion">📋 繰り上げ案内文をコピー</button>' +
        '<button type="button" class="btn btn-sm" data-action="dismiss-promotion">閉じる</button>' +
        "</div>" +
        "</div>"
    }

    html +=
      '<div class="filter-bar">' +
      '<div class="form-field">' +
      '<label for="filter-event">講座・イベントで絞込</label>' +
      '<select id="filter-event">' +
      eventOptions +
      "</select>" +
      "</div>" +
      '<div class="form-field">' +
      '<label for="filter-status">ステータスで絞込</label>' +
      '<select id="filter-status">' +
      '<option value="all"' +
      (ui.filterStatus === "all" ? " selected" : "") +
      ">すべて</option>" +
      renderBookingStatusOptions(ui.filterStatus === "all" ? "" : ui.filterStatus) +
      "</select>" +
      "</div>" +
      '<div class="form-field">' +
      '<label for="filter-query">名前・受付番号・連絡先検索</label>' +
      '<input id="filter-query" type="search" placeholder="例：山田 / RSV-" value="' +
      escapeHtml(ui.filterQuery) +
      '" />' +
      "</div>" +
      "</div>"

    html +=
      '<div class="stat-grid">' +
      '<div class="stat-box"><div class="stat-label">確定参加（計）</div><div class="stat-value">' +
      activeSeats +
      "名</div></div>" +
      '<div class="stat-box"><div class="stat-label">当日受付済</div><div class="stat-value" style="color:var(--success);">' +
      checkedInSeats +
      "名</div></div>" +
      '<div class="stat-box"><div class="stat-label">未受付</div><div class="stat-value" style="color:var(--primary);">' +
      notCheckedInSeats +
      "名</div></div>" +
      '<div class="stat-box"><div class="stat-label">キャンセル待ち</div><div class="stat-value" style="color:var(--warning);">' +
      waitlistSeats +
      "名</div></div>" +
      "</div>"

    if (filtered.length === 0) {
      html +=
        '<div class="empty-state">該当する参加者データがありません。条件を変えるか、「📝 講座・イベント申込」から登録してください。</div></div>'
      panel.innerHTML = html
      return
    }

    html += '<div class="item-list">'
    for (var k = 0; k < filtered.length; k++) {
      var bk = filtered[k]
      var bkEv = getEventById(bk.eventId)

      if (ui.editingBookingId === bk.id) {
        var evSelectOpts = appState.events
          .map(function (eItem) {
            return (
              '<option value="' +
              escapeHtml(eItem.id) +
              '"' +
              (eItem.id === bk.eventId ? " selected" : "") +
              ">" +
              escapeHtml(eItem.date + " " + eItem.title) +
              "</option>"
            )
          })
          .join("")

        html +=
          '<div class="item-card is-editing">' +
          '<h3 style="margin:0 0 10px;font-size:0.96rem;">✏️ 参加者情報を編集（受付番号：' +
          escapeHtml(bk.code) +
          "）</h3>" +
          '<form class="form-grid form-edit-booking" data-booking-id="' +
          escapeHtml(bk.id) +
          '">' +
          '<div class="form-field full">' +
          "<label>講座・イベント</label>" +
          '<select name="eventId">' +
          evSelectOpts +
          "</select>" +
          "</div>" +
          '<div class="form-field">' +
          '<label>お名前<span class="req">*</span></label>' +
          '<input name="name" type="text" required value="' +
          escapeHtml(bk.name) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>フリガナ</label>" +
          '<input name="kana" type="text" value="' +
          escapeHtml(bk.kana) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>メールアドレス</label>" +
          '<input name="email" type="email" value="' +
          escapeHtml(bk.email) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>電話番号</label>" +
          '<input name="phone" type="tel" value="' +
          escapeHtml(bk.phone) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          '<label>参加人数<span class="req">*</span></label>' +
          '<input name="count" type="number" min="1" max="50" required value="' +
          escapeHtml(bk.count) +
          '" />' +
          "</div>" +
          '<div class="form-field">' +
          "<label>ステータス</label>" +
          '<select name="status">' +
          renderBookingStatusOptions(bk.status) +
          "</select>" +
          "</div>" +
          '<div class="form-field">' +
          "<label>支払い区分</label>" +
          '<select name="paymentStatus">' +
          renderPaymentOptions(bk.paymentStatus) +
          "</select>" +
          "</div>" +
          '<div class="form-field full">' +
          "<label>備考・メモ</label>" +
          '<textarea name="memo">' +
          escapeHtml(bk.memo) +
          "</textarea>" +
          "</div>" +
          '<div class="form-field full btn-row">' +
          '<button type="submit" class="btn btn-primary">💾 変更を保存</button>' +
          '<button type="button" class="btn" data-action="cancel-edit-booking">キャンセル</button>' +
          "</div>" +
          "</form>" +
          "</div>"
      } else {
        var canToggleCheckin = bk.status === "confirmed" || bk.status === "checked_in"
        var canCancel = bk.status !== "cancelled"

        html +=
          '<div class="item-card">' +
          '<div class="item-top">' +
          "<div>" +
          '<div class="btn-row" style="margin-bottom:5px;">' +
          '<span class="badge badge-' +
          escapeHtml(bk.status) +
          '">' +
          escapeHtml(STATUS_LABELS[bk.status] || bk.status) +
          "</span>" +
          '<span class="badge badge-cat">' +
          escapeHtml(bk.code) +
          "</span>" +
          '<span class="badge badge-cat">' +
          escapeHtml(PAYMENT_LABELS[bk.paymentStatus] || "") +
          "</span>" +
          "</div>" +
          '<h3 class="item-title">' +
          escapeHtml(bk.name) +
          (bk.kana
            ? ' <span style="font-size:0.8rem;font-weight:400;color:var(--text-muted);">(' +
              escapeHtml(bk.kana) +
              ")</span>"
            : "") +
          " — " +
          bk.count +
          "名</h3>" +
          "</div>" +
          (bk.checkedInAt
            ? '<span style="font-size:0.78rem;color:var(--success);font-weight:700;">✓ 受付：' +
              escapeHtml(bk.checkedInAt) +
              "</span>"
            : "") +
          "</div>" +
          '<div class="item-meta">' +
          "<span>📅 " +
          escapeHtml(
            bkEv ? bkEv.date + " " + bkEv.startTime + " " + bkEv.title : "（削除された開催枠）",
          ) +
          "</span>" +
          (bk.phone ? "<span>📞 " + escapeHtml(bk.phone) + "</span>" : "") +
          (bk.email ? "<span>✉️ " + escapeHtml(bk.email) + "</span>" : "") +
          "</div>" +
          (bk.memo ? '<p class="item-desc">📝 ' + escapeHtml(bk.memo) + "</p>" : "") +
          '<div class="item-actions">' +
          (canToggleCheckin
            ? '<button type="button" class="btn btn-sm ' +
              (bk.status === "checked_in" ? "" : "btn-success") +
              '" data-action="toggle-checkin" data-booking-id="' +
              escapeHtml(bk.id) +
              '">' +
              (bk.status === "checked_in" ? "↩️ 受付済を取り消す" : "✅ 受付済にする") +
              "</button>"
            : "") +
          '<button type="button" class="btn btn-sm" data-action="copy-reminder" data-booking-id="' +
          escapeHtml(bk.id) +
          '">📩 リマインド文コピー</button>' +
          '<button type="button" class="btn btn-sm" data-action="edit-booking" data-booking-id="' +
          escapeHtml(bk.id) +
          '">✏️ 編集</button>' +
          (canCancel
            ? '<button type="button" class="btn btn-sm btn-warning" data-action="cancel-booking" data-booking-id="' +
              escapeHtml(bk.id) +
              '">🚫 キャンセル</button>'
            : "") +
          '<button type="button" class="btn btn-sm btn-danger" data-action="delete-booking" data-booking-id="' +
          escapeHtml(bk.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>"
      }
    }
    html += "</div></div>"
    panel.innerHTML = html
  }

  function renderDataTab() {
    var panel = document.getElementById("tab-data")
    if (!panel) return

    var html =
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">🏫 主催者・教室名の設定</h2>' +
      '<p class="card-subtitle">ヘッダーや申込控え・リマインド文面に自動で反映されます。</p></div>' +
      "</div>" +
      '<form id="form-org-name" class="btn-row" style="align-items:flex-end;">' +
      '<div class="form-field" style="flex:1;min-width:220px;">' +
      '<label for="org-name-input">主催者・教室名</label>' +
      '<input id="org-name-input" name="orgName" type="text" required value="' +
      escapeHtml(appState.orgName) +
      '" />' +
      "</div>" +
      '<button type="submit" class="btn btn-primary">💾 名称を保存</button>' +
      "</form>" +
      "</div>"

    html += '<div class="card">'
    html +=
      '<div class="card-header">' +
      '<div><h2 class="card-title">⚙️ データ保存・バックアップ・CSV出力</h2>' +
      '<p class="card-subtitle">すべてのデータはお使いの端末内だけに保存されます。外部サーバーへの送信は一切ありません。</p></div>' +
      "</div>"

    html += '<div class="grid-2">'

    // PC Folder Auto Save
    html +=
      '<div class="data-box">' +
      "<h3>📁 PCフォルダ自動保存（Chrome / Edge）</h3>" +
      "<p>パソコン内の指定フォルダに <code>" +
      DATA_FILE_NAME +
      "</code> を自動で書き出します。ブラウザの履歴やキャッシュを消してもデータが残ります。</p>" +
      '<div class="btn-row">' +
      (fsState.dirHandle
        ? '<button type="button" class="btn btn-danger btn-sm" data-action="fs-disconnect">連携を解除</button>'
        : '<button type="button" class="btn btn-teal btn-sm" data-action="fs-connect"' +
          (fsState.supported ? "" : " disabled") +
          ">📁 保存フォルダを選択</button>") +
      "</div>" +
      (fsState.supported
        ? ""
        : '<p class="help-text">※現在お使いのブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</p>') +
      "</div>"

    // JSON Export / Import
    html +=
      '<div class="data-box">' +
      "<h3>💾 JSONバックアップ・復元</h3>" +
      "<p>全データ（開催枠・参加者・設定）を1つのJSONファイルに保存したり、別PCへ移行したりできます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="export-json">⬇️ JSONを保存</button>' +
      '<label class="btn btn-sm" style="cursor:pointer;">⬆️ JSONから復元<input type="file" id="input-import-json" accept="application/json,.json" class="hidden" /></label>' +
      "</div>" +
      "</div>"

    // CSV Export
    html +=
      '<div class="data-box">' +
      "<h3>📊 Excel対応CSVダウンロード</h3>" +
      "<p>文字化けしにくいUTF-8（BOM付き）形式で、開催枠一覧や参加者台帳をそのままExcelで開けます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-sm" data-action="export-csv-attendees">⬇️ 参加者台帳CSV</button>' +
      '<button type="button" class="btn btn-sm" data-action="export-csv-events">⬇️ 開催枠一覧CSV</button>' +
      "</div>" +
      "</div>"

    // Sample & Reset
    html +=
      '<div class="data-box">' +
      "<h3>🔄 サンプル再投入・全データ初期化</h3>" +
      "<p>動作テスト用にサンプルデータを入れ直すか、本番利用を始めるために全データを0件へ初期化します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning btn-sm" data-action="load-sample">🧪 サンプル再投入</button>' +
      '<button type="button" class="btn btn-danger btn-sm" data-action="reset-all">🗑️ 全データを初期化（0件）</button>' +
      "</div>" +
      "</div>"

    html += "</div></div>"
    panel.innerHTML = html
  }

  function renderActiveTab() {
    var tabs = ["apply", "events", "attendees", "data"]
    for (var i = 0; i < tabs.length; i++) {
      var id = tabs[i]
      var el = document.getElementById("tab-" + id)
      if (!el) continue
      if (id === ui.activeTab) {
        el.classList.remove("hidden")
      } else {
        el.classList.add("hidden")
      }
    }

    if (ui.activeTab === "apply") renderApplyTab()
    else if (ui.activeTab === "events") renderEventsTab()
    else if (ui.activeTab === "attendees") renderAttendeesTab()
    else if (ui.activeTab === "data") renderDataTab()
  }

  function renderAll() {
    ensureValidSelections()
    renderHeader()
    renderStorageBar()
    renderActiveTab()
  }

  // --- Downloads ---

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

  function csvCell(val) {
    var s = String(val == null ? "" : val).replace(/"/g, '""')
    return '"' + s + '"'
  }

  function exportAttendeesCsv() {
    var headers = [
      "受付番号",
      "ステータス",
      "講座・イベント名",
      "開催日",
      "開始時刻",
      "お名前",
      "フリガナ",
      "人数",
      "支払い区分",
      "電話番号",
      "メール",
      "受付日時",
      "備考",
      "登録日時",
    ]
    var rows = [headers.map(csvCell).join(",")]
    for (var i = 0; i < appState.bookings.length; i++) {
      var bk = appState.bookings[i]
      var ev = getEventById(bk.eventId)
      rows.push(
        [
          bk.code,
          STATUS_LABELS[bk.status] || bk.status,
          ev ? ev.title : "",
          ev ? ev.date : "",
          ev ? ev.startTime : "",
          bk.name,
          bk.kana,
          bk.count,
          PAYMENT_LABELS[bk.paymentStatus] || bk.paymentStatus,
          bk.phone,
          bk.email,
          bk.checkedInAt,
          bk.memo,
          bk.createdAt,
        ]
          .map(csvCell)
          .join(","),
      )
    }
    var bom = "\uFEFF"
    downloadBlob(
      bom + rows.join("\r\n"),
      "attendees_" + formatDateYMD(new Date()) + ".csv",
      "text/csv;charset=utf-8;",
    )
    showToast("参加者台帳CSVをダウンロードしました")
  }

  function exportEventsCsv() {
    var headers = [
      "開催日",
      "開始",
      "終了",
      "カテゴリ",
      "講座・イベント名",
      "ステータス",
      "定員",
      "確定人数",
      "受付済人数",
      "キャンセル待ち",
      "参加費",
      "会場",
      "講師",
      "説明",
    ]
    var rows = [headers.map(csvCell).join(",")]
    for (var i = 0; i < appState.events.length; i++) {
      var ev = appState.events[i]
      var st = getEventStats(ev.id)
      rows.push(
        [
          ev.date,
          ev.startTime,
          ev.endTime,
          ev.category,
          ev.title,
          ev.status === "open" ? "受付中" : "受付終了",
          ev.capacity,
          st.confirmedSeats,
          st.checkedInSeats,
          st.waitlistSeats,
          ev.fee,
          ev.location,
          ev.instructor,
          ev.description,
        ]
          .map(csvCell)
          .join(","),
      )
    }
    var bom = "\uFEFF"
    downloadBlob(
      bom + rows.join("\r\n"),
      "events_" + formatDateYMD(new Date()) + ".csv",
      "text/csv;charset=utf-8;",
    )
    showToast("開催枠一覧CSVをダウンロードしました")
  }

  // --- Event Listeners ---

  document.getElementById("main-tabs").addEventListener("click", function (e) {
    var btn = e.target.closest(".tab-btn")
    if (!btn) return
    var nextTab = btn.getAttribute("data-tab")
    if (!nextTab) return
    ui.activeTab = nextTab
    renderAll()
  })

  document.body.addEventListener("click", function (e) {
    var target = e.target.closest("[data-action]")
    if (!target) return
    var action = target.getAttribute("data-action")

    if (action === "fs-connect") {
      connectPcFolder()
      return
    }
    if (action === "fs-reconnect") {
      reconnectPcFolder()
      return
    }
    if (action === "fs-disconnect") {
      disconnectPcFolder()
      return
    }
    if (action === "goto-data") {
      ui.activeTab = "data"
      renderAll()
      return
    }
    if (action === "goto-events") {
      ui.activeTab = "events"
      renderAll()
      return
    }
    if (action === "goto-attendees") {
      ui.activeTab = "attendees"
      renderAll()
      return
    }
    if (action === "select-apply-event") {
      ui.selectedEventId = target.getAttribute("data-event-id") || ""
      renderApplyTab()
      return
    }
    if (action === "copy-last-booking") {
      var doneBk = appState.bookings.find(function (b) {
        return b.id === ui.lastBookingId
      })
      if (doneBk) {
        copyToClipboard(
          buildConfirmationText(doneBk, getEventById(doneBk.eventId)),
          "申込控えをコピーしました",
        )
      }
      return
    }
    if (action === "new-apply") {
      ui.lastBookingId = ""
      renderApplyTab()
      return
    }
    if (action === "filter-event-attendees") {
      ui.filterEventId = target.getAttribute("data-event-id") || "all"
      ui.filterStatus = "all"
      ui.activeTab = "attendees"
      renderAll()
      return
    }
    if (action === "edit-event") {
      ui.editingEventId = target.getAttribute("data-event-id") || ""
      renderEventsTab()
      return
    }
    if (action === "cancel-edit-event") {
      ui.editingEventId = ""
      renderEventsTab()
      return
    }
    if (action === "delete-event") {
      var evId = target.getAttribute("data-event-id")
      var ev = getEventById(evId)
      if (!ev) return
      var linkedCount = appState.bookings.filter(function (b) {
        return b.eventId === evId
      }).length
      var msg =
        "開催枠「" +
        ev.title +
        "」を削除しますか？" +
        (linkedCount > 0
          ? "\n※この枠に紐づく参加者データ " + linkedCount + "件 もあわせて削除されます。"
          : "")
      if (!window.confirm(msg)) return
      appState.events = appState.events.filter(function (item) {
        return item.id !== evId
      })
      appState.bookings = appState.bookings.filter(function (b) {
        return b.eventId !== evId
      })
      saveState()
      renderAll()
      showToast("開催枠を削除しました")
      return
    }
    if (action === "toggle-checkin") {
      var bkId = target.getAttribute("data-booking-id")
      var bk = appState.bookings.find(function (b) {
        return b.id === bkId
      })
      if (!bk) return
      if (bk.status === "checked_in") {
        bk.status = "confirmed"
        bk.checkedInAt = ""
        showToast(bk.name + " 様の受付を取り消しました")
      } else {
        bk.status = "checked_in"
        var now = new Date()
        bk.checkedInAt =
          formatDateYMD(now) +
          " " +
          String(now.getHours()).padStart(2, "0") +
          ":" +
          String(now.getMinutes()).padStart(2, "0")
        showToast(bk.name + " 様を受付済にしました")
      }
      saveState()
      renderAll()
      return
    }
    if (action === "copy-reminder") {
      var rBkId = target.getAttribute("data-booking-id")
      var rBk = appState.bookings.find(function (b) {
        return b.id === rBkId
      })
      if (rBk) {
        copyToClipboard(
          buildReminderText(rBk, getEventById(rBk.eventId)),
          "リマインド文面をコピーしました",
        )
      }
      return
    }
    if (action === "edit-booking") {
      ui.editingBookingId = target.getAttribute("data-booking-id") || ""
      renderAttendeesTab()
      return
    }
    if (action === "cancel-edit-booking") {
      ui.editingBookingId = ""
      renderAttendeesTab()
      return
    }
    if (action === "cancel-booking") {
      var cBkId = target.getAttribute("data-booking-id")
      var cBk = appState.bookings.find(function (b) {
        return b.id === cBkId
      })
      if (!cBk) return
      if (
        !window.confirm(
          cBk.name +
            " 様（" +
            cBk.code +
            "）の申込をキャンセルにしますか？\nキャンセル待ちがいる場合、空き枠に応じて自動で繰り上がります。",
        )
      ) {
        return
      }
      var wasActive = cBk.status === "confirmed" || cBk.status === "checked_in"
      cBk.status = "cancelled"
      cBk.checkedInAt = ""
      if (wasActive) {
        var promoted = tryAutoPromoteWaitlist(cBk.eventId)
        if (promoted) {
          ui.lastPromotion = promoted
        }
      }
      saveState()
      renderAll()
      showToast(cBk.name + " 様の申込をキャンセルしました")
      return
    }
    if (action === "delete-booking") {
      var dBkId = target.getAttribute("data-booking-id")
      var dBk = appState.bookings.find(function (b) {
        return b.id === dBkId
      })
      if (!dBk) return
      if (
        !window.confirm(
          dBk.name +
            " 様（" +
            dBk.code +
            "）のデータを台帳から完全に削除しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      var wasActiveDel = dBk.status === "confirmed" || dBk.status === "checked_in"
      var evIdDel = dBk.eventId
      appState.bookings = appState.bookings.filter(function (b) {
        return b.id !== dBkId
      })
      if (wasActiveDel) {
        var promotedDel = tryAutoPromoteWaitlist(evIdDel)
        if (promotedDel) {
          ui.lastPromotion = promotedDel
        }
      }
      saveState()
      renderAll()
      showToast("参加者データを削除しました")
      return
    }
    if (action === "copy-promotion") {
      if (ui.lastPromotion) {
        copyToClipboard(ui.lastPromotion.text, "繰り上げ案内文をコピーしました")
      }
      return
    }
    if (action === "dismiss-promotion") {
      ui.lastPromotion = null
      renderAttendeesTab()
      return
    }
    if (action === "export-json") {
      downloadBlob(
        JSON.stringify(appState, null, 2),
        "reserva-daitai-backup_" + formatDateYMD(new Date()) + ".json",
        "application/json",
      )
      showToast("JSONバックアップを保存しました")
      return
    }
    if (action === "export-csv-attendees") {
      exportAttendeesCsv()
      return
    }
    if (action === "export-csv-events") {
      exportEventsCsv()
      return
    }
    if (action === "load-sample") {
      if (
        !window.confirm(
          "現在のデータを上書きして、サンプルデータ（3講座・5申込）を再投入しますか？",
        )
      ) {
        return
      }
      appState = createSampleState()
      ui.lastBookingId = ""
      ui.lastPromotion = null
      ui.editingEventId = ""
      ui.editingBookingId = ""
      ui.filterEventId = "all"
      ui.filterStatus = "all"
      ui.filterQuery = ""
      saveState()
      renderAll()
      showToast("サンプルデータを再投入しました")
      return
    }
    if (action === "reset-all") {
      if (
        !window.confirm(
          "登録されている開催枠・参加者データをすべて削除し、0件に初期化しますか？\n（必要に応じて事前にJSONバックアップを保存してください）",
        )
      ) {
        return
      }
      appState = {
        version: 1,
        orgName: appState.orgName,
        events: [],
        bookings: [],
      }
      ui.selectedEventId = ""
      ui.lastBookingId = ""
      ui.lastPromotion = null
      ui.editingEventId = ""
      ui.editingBookingId = ""
      ui.filterEventId = "all"
      ui.filterStatus = "all"
      ui.filterQuery = ""
      saveState()
      renderAll()
      showToast("全データを0件に初期化しました")
      return
    }
  })

  // Input / Change delegation
  document.body.addEventListener("input", function (e) {
    var id = e.target.id
    if (id === "apply-name") ui.applyDraft.name = e.target.value
    else if (id === "apply-kana") ui.applyDraft.kana = e.target.value
    else if (id === "apply-email") ui.applyDraft.email = e.target.value
    else if (id === "apply-phone") ui.applyDraft.phone = e.target.value
    else if (id === "apply-memo") ui.applyDraft.memo = e.target.value
    else if (id === "apply-count") {
      ui.applyDraft.count = Math.max(1, parseInt(e.target.value, 10) || 1)
    } else if (id === "filter-query") {
      ui.filterQuery = e.target.value
      renderAttendeesTab()
      var qInput = document.getElementById("filter-query")
      if (qInput) {
        qInput.focus()
        qInput.setSelectionRange(qInput.value.length, qInput.value.length)
      }
    }
  })

  document.body.addEventListener("change", function (e) {
    var id = e.target.id
    if (id === "apply-payment") {
      ui.applyDraft.paymentStatus = e.target.value
    } else if (id === "apply-count") {
      ui.applyDraft.count = Math.max(1, parseInt(e.target.value, 10) || 1)
      renderApplyTab()
    } else if (id === "filter-event") {
      ui.filterEventId = e.target.value
      renderAttendeesTab()
    } else if (id === "filter-status") {
      ui.filterStatus = e.target.value
      renderAttendeesTab()
    } else if (id === "input-import-json") {
      var file = e.target.files && e.target.files[0]
      if (!file) return
      var reader = new FileReader()
      reader.onload = function () {
        try {
          var parsed = sanitizeState(JSON.parse(String(reader.result || "")))
          if (!parsed) {
            showToast("JSONの形式が正しくありません")
            return
          }
          if (
            !window.confirm(
              "選択したJSONファイル（開催枠 " +
                parsed.events.length +
                "件・参加者 " +
                parsed.bookings.length +
                "件）で現在のデータを上書き復元しますか？",
            )
          ) {
            return
          }
          appState = parsed
          ui.lastBookingId = ""
          ui.lastPromotion = null
          ui.editingEventId = ""
          ui.editingBookingId = ""
          saveState()
          renderAll()
          showToast("JSONからデータを復元しました")
        } catch (err) {
          showToast("JSONファイルの読み込みに失敗しました")
        }
      }
      reader.readAsText(file)
      e.target.value = ""
    }
  })

  // Submit delegation
  document.body.addEventListener("submit", function (e) {
    var form = e.target
    if (!form) return

    if (form.id === "form-apply") {
      e.preventDefault()
      var ev = getEventById(ui.selectedEventId)
      if (!ev) {
        showToast("講座・イベントを選択してください")
        return
      }
      var fd = new FormData(form)
      var name = String(fd.get("name") || "").trim()
      if (!name) {
        showToast("お名前を入力してください")
        return
      }
      var count = Math.max(1, parseInt(fd.get("count"), 10) || 1)
      var stats = getEventStats(ev.id)
      var status = stats.remaining >= count ? "confirmed" : "waitlist"
      var now = new Date()

      var newBooking = {
        id: generateId("bk"),
        code: generateBookingCode(),
        eventId: ev.id,
        name: name,
        kana: String(fd.get("kana") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        count: count,
        status: status,
        paymentStatus: String(fd.get("paymentStatus") || (ev.fee <= 0 ? "free" : "unpaid")),
        checkedInAt: "",
        memo: String(fd.get("memo") || "").trim(),
        createdAt:
          formatDateYMD(now) +
          " " +
          String(now.getHours()).padStart(2, "0") +
          ":" +
          String(now.getMinutes()).padStart(2, "0"),
      }

      appState.bookings.push(newBooking)
      ui.lastBookingId = newBooking.id
      ui.applyDraft = {
        name: "",
        kana: "",
        email: "",
        phone: "",
        count: 1,
        paymentStatus: "unpaid",
        memo: "",
      }
      saveState()
      renderAll()
      showToast(
        status === "waitlist" ? "キャンセル待ちとして登録しました" : "申込を台帳に登録しました",
      )
      return
    }

    if (form.id === "form-add-event") {
      e.preventDefault()
      var efd = new FormData(form)
      var title = String(efd.get("title") || "").trim()
      if (!title) {
        showToast("講座・イベント名を入力してください")
        return
      }
      var newEv = {
        id: generateId("ev"),
        title: title,
        category: String(efd.get("category") || "セミナー"),
        date: String(efd.get("date") || formatDateYMD(new Date())),
        startTime: String(efd.get("startTime") || "10:00"),
        endTime: String(efd.get("endTime") || "12:00"),
        capacity: Math.max(1, parseInt(efd.get("capacity"), 10) || 1),
        fee: Math.max(0, parseInt(efd.get("fee"), 10) || 0),
        location: String(efd.get("location") || "").trim(),
        instructor: String(efd.get("instructor") || "").trim(),
        status: efd.get("status") === "closed" ? "closed" : "open",
        description: String(efd.get("description") || "").trim(),
      }
      appState.events.push(newEv)
      saveState()
      renderAll()
      showToast("新しい開催枠を追加しました")
      return
    }

    if (form.classList.contains("form-edit-event")) {
      e.preventDefault()
      var editEvId = form.getAttribute("data-event-id")
      var targetEv = getEventById(editEvId)
      if (!targetEv) return
      var ufd = new FormData(form)
      targetEv.title = String(ufd.get("title") || "").trim() || targetEv.title
      targetEv.category = String(ufd.get("category") || "セミナー")
      targetEv.status = ufd.get("status") === "closed" ? "closed" : "open"
      targetEv.date = String(ufd.get("date") || targetEv.date)
      targetEv.startTime = String(ufd.get("startTime") || targetEv.startTime)
      targetEv.endTime = String(ufd.get("endTime") || targetEv.endTime)
      targetEv.capacity = Math.max(1, parseInt(ufd.get("capacity"), 10) || 1)
      targetEv.fee = Math.max(0, parseInt(ufd.get("fee"), 10) || 0)
      targetEv.location = String(ufd.get("location") || "").trim()
      targetEv.instructor = String(ufd.get("instructor") || "").trim()
      targetEv.description = String(ufd.get("description") || "").trim()

      ui.editingEventId = ""
      saveState()
      renderAll()
      showToast("開催枠の変更を保存しました")
      return
    }

    if (form.classList.contains("form-edit-booking")) {
      e.preventDefault()
      var editBkId = form.getAttribute("data-booking-id")
      var targetBk = appState.bookings.find(function (b) {
        return b.id === editBkId
      })
      if (!targetBk) return
      var bfd = new FormData(form)
      targetBk.eventId = String(bfd.get("eventId") || targetBk.eventId)
      targetBk.name = String(bfd.get("name") || "").trim() || targetBk.name
      targetBk.kana = String(bfd.get("kana") || "").trim()
      targetBk.email = String(bfd.get("email") || "").trim()
      targetBk.phone = String(bfd.get("phone") || "").trim()
      targetBk.count = Math.max(1, parseInt(bfd.get("count"), 10) || 1)
      var nextStatus = String(bfd.get("status") || targetBk.status)
      if (nextStatus === "checked_in" && !targetBk.checkedInAt) {
        var nowEdit = new Date()
        targetBk.checkedInAt =
          formatDateYMD(nowEdit) +
          " " +
          String(nowEdit.getHours()).padStart(2, "0") +
          ":" +
          String(nowEdit.getMinutes()).padStart(2, "0")
      } else if (nextStatus !== "checked_in") {
        targetBk.checkedInAt = ""
      }
      targetBk.status = nextStatus
      targetBk.paymentStatus = String(bfd.get("paymentStatus") || targetBk.paymentStatus)
      targetBk.memo = String(bfd.get("memo") || "").trim()

      ui.editingBookingId = ""
      saveState()
      renderAll()
      showToast("参加者情報を更新しました")
      return
    }

    if (form.id === "form-org-name") {
      e.preventDefault()
      var ofd = new FormData(form)
      var nextOrg = String(ofd.get("orgName") || "").trim()
      if (!nextOrg) return
      appState.orgName = nextOrg
      saveState()
      renderAll()
      showToast("主催者・教室名を保存しました")
      return
    }
  })

  // Init
  renderAll()
  loadPersistedDirHandle().then(function (saved) {
    if (saved) {
      fsState.savedHandle = saved
      renderStorageBar()
    }
  })
})()
