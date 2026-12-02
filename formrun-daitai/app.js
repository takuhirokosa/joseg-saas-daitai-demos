;(function () {
  "use strict"

  var STORAGE_KEY = "formrun_daitai_state_v1"
  var DATA_FILE_NAME = "formrun-daitai-data.json"
  var FS_DB_NAME = "formrun_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var STATUSES = [
    { id: "new", label: "未対応" },
    { id: "in_progress", label: "対応中" },
    { id: "waiting", label: "返信待ち" },
    { id: "done", label: "完了" },
  ]

  var CHANNELS = ["フォーム", "メール", "電話", "LINE", "その他"]
  var CATEGORIES = [
    "見積・料金相談",
    "導入・サービス質問",
    "サポート・不具合",
    "取材・提携",
    "その他",
  ]
  var PRIORITIES = [
    { id: "high", label: "高" },
    { id: "medium", label: "中" },
    { id: "low", label: "低" },
  ]

  var PLACEHOLDERS = [
    { token: "{{顧客名}}", desc: "顧客名" },
    { token: "{{会社名}}", desc: "会社名" },
    { token: "{{件名}}", desc: "件名" },
    { token: "{{担当者}}", desc: "担当者" },
    { token: "{{受付番号}}", desc: "受付番号" },
  ]

  function todayYMD() {
    var d = new Date()
    var y = d.getFullYear()
    var m = String(d.getMonth() + 1).padStart(2, "0")
    var day = String(d.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + day
  }

  function addDaysYMD(offsetDays) {
    var d = new Date()
    d.setDate(d.getDate() + offsetDays)
    var y = d.getFullYear()
    var m = String(d.getMonth() + 1).padStart(2, "0")
    var day = String(d.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + day
  }

  function nowISOShort() {
    var d = new Date()
    var pad = function (n) {
      return String(n).padStart(2, "0")
    }
    return (
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      " " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes())
    )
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

  function statusLabel(id) {
    for (var i = 0; i < STATUSES.length; i++) {
      if (STATUSES[i].id === id) return STATUSES[i].label
    }
    return "未対応"
  }

  function priorityLabel(id) {
    for (var i = 0; i < PRIORITIES.length; i++) {
      if (PRIORITIES[i].id === id) return PRIORITIES[i].label
    }
    return "中"
  }

  function createSampleState() {
    return {
      version: 1,
      nextSeq: 6,
      staffs: [
        { id: "stf_1", name: "佐藤 健太", role: "営業・見積担当" },
        { id: "stf_2", name: "鈴木 美咲", role: "カスタマーサポート" },
        { id: "stf_3", name: "高橋 誠", role: "代表・導入相談" },
      ],
      inquiries: [
        {
          id: "INQ-0001",
          subject: "月額プランの見積と導入時期について相談したい",
          customerName: "山田 太郎",
          company: "株式会社やまだ製作所",
          email: "yamada@example.co.jp",
          phone: "03-1234-5678",
          channel: "フォーム",
          category: "見積・料金相談",
          priority: "high",
          status: "new",
          assigneeId: "stf_1",
          dueDate: addDaysYMD(0),
          body: "現在スタッフ5名で問い合わせ対応をしています。月額費用を抑えつつ、担当者ごとの振り分けと返信テンプレ管理をしたいのですが、見積をお願いできますか。",
          memo: "本日17時までに一次返信＋オンライン日程候補を3つ送る",
          createdAt: addDaysYMD(0) + " 09:15",
          updatedAt: addDaysYMD(0) + " 09:15",
        },
        {
          id: "INQ-0002",
          subject: "LINEからの予約問い合わせを一覧化できるか知りたい",
          customerName: "中村 花子",
          company: "はなこ整体院",
          email: "hanako@example.jp",
          phone: "090-1111-2222",
          channel: "LINE",
          category: "導入・サービス質問",
          priority: "medium",
          status: "in_progress",
          assigneeId: "stf_3",
          dueDate: addDaysYMD(1),
          body: "電話とLINEの両方から問い合わせが来てしまい、誰が返事したか分からなくなります。今の運用に合う形を相談したいです。",
          memo: "デモ画面を共有しながら明日14時に電話予定",
          createdAt: addDaysYMD(-1) + " 14:20",
          updatedAt: addDaysYMD(0) + " 10:05",
        },
        {
          id: "INQ-0003",
          subject: "請求書の宛名変更と再発行のお願い",
          customerName: "伊藤 翔",
          company: "合同会社イトウ企画",
          email: "ito@example.net",
          phone: "06-9876-5432",
          channel: "メール",
          category: "サポート・不具合",
          priority: "medium",
          status: "waiting",
          assigneeId: "stf_2",
          dueDate: addDaysYMD(2),
          body: "今月分の請求書について、宛名を「合同会社イトウ企画 経理部」へ変更のうえ再発行いただけますでしょうか。",
          memo: "修正版PDFを送付済み。先方の受領確認待ち。",
          createdAt: addDaysYMD(-2) + " 11:40",
          updatedAt: addDaysYMD(-1) + " 16:30",
        },
        {
          id: "INQ-0004",
          subject: "CSVエクスポートの文字化け対策について",
          customerName: "小林 彩",
          company: "こばやし税理士事務所",
          email: "kobayashi@example.org",
          phone: "",
          channel: "電話",
          category: "サポート・不具合",
          priority: "low",
          status: "new",
          assigneeId: "",
          dueDate: addDaysYMD(3),
          body: "Excelで開いた時に文字化けしない形で問い合わせ一覧を書き出せるか確認したいです。",
          memo: "BOM付きUTF-8対応の旨を案内する",
          createdAt: addDaysYMD(-1) + " 16:50",
          updatedAt: addDaysYMD(-1) + " 16:50",
        },
        {
          id: "INQ-0005",
          subject: "Webメディア掲載・取材のご依頼",
          customerName: "渡辺 健司",
          company: "中小企業DX編集部",
          email: "watanabe@example.com",
          phone: "03-5555-7777",
          channel: "フォーム",
          category: "取材・提携",
          priority: "low",
          status: "done",
          assigneeId: "stf_3",
          dueDate: addDaysYMD(-2),
          body: "サブスク見直し事例として取材のお願いです。オンラインで30分ほどお時間をいただけますでしょうか。",
          memo: "日程確定・取材完了。掲載URL共有済み。",
          createdAt: addDaysYMD(-5) + " 10:00",
          updatedAt: addDaysYMD(-2) + " 15:10",
        },
      ],
      templates: [
        {
          id: "tpl_1",
          name: "一次受付・お礼（共通）",
          category: "共通",
          subjectTemplate: "【受付完了】{{件名}}（受付番号：{{受付番号}}）",
          bodyTemplate:
            "{{会社名}} {{顧客名}} 様\n\nお世話になっております。担当の{{担当者}}です。\nこの度は「{{件名}}」（受付番号：{{受付番号}}）につきましてお問い合わせいただき、ありがとうございます。\n\n内容を確認のうえ、1営業日以内に改めてご連絡いたします。\n今しばらくお待ちくださいませ。",
        },
        {
          id: "tpl_2",
          name: "見積・日程調整のご案内",
          category: "見積・料金相談",
          subjectTemplate: "Re: {{件名}}｜お見積り・打ち合わせ日程のご提案",
          bodyTemplate:
            "{{会社名}} {{顧客名}} 様\n\nお世話になっております。{{担当者}}です。\nお問い合わせいただいた「{{件名}}」の件、ぜひ詳しくお伺いできればと存じます。\n\n以下いずれかの日時でオンライン（30分程度）はいかがでしょうか。\n・第1候補：〇月〇日（〇）10:00〜\n・第2候補：〇月〇日（〇）14:00〜\n・第3候補：〇月〇日（〇）16:00〜\n\nご都合のよい枠をご返信ください。",
        },
        {
          id: "tpl_3",
          name: "確認待ち・リマインド",
          category: "フォローアップ",
          subjectTemplate: "【ご確認のお願い】{{件名}}（{{受付番号}}）",
          bodyTemplate:
            "{{会社名}} {{顧客名}} 様\n\nお世話になっております。{{担当者}}です。\n先日ご案内いたしました「{{件名}}」につきまして、その後ご状況はいかがでしょうか。\n\nご不明点や追加のご要望がございましたら、本メールへそのままご返信ください。",
        },
        {
          id: "tpl_4",
          name: "対応完了のご報告",
          category: "サポート・不具合",
          subjectTemplate: "【対応完了】{{件名}}（{{受付番号}}）",
          bodyTemplate:
            "{{会社名}} {{顧客名}} 様\n\nお世話になっております。{{担当者}}です。\nご依頼いただいた「{{件名}}」の対応が完了いたしました。\n\nお手数ですがご確認いただき、問題がある場合はお知らせください。\n今後ともよろしくお願いいたします。",
        },
      ],
    }
  }

  function createEmptyState() {
    return {
      version: 1,
      nextSeq: 1,
      staffs: [],
      inquiries: [],
      templates: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return null
    if (!Array.isArray(raw.inquiries) || !Array.isArray(raw.templates)) return null
    var staffs = Array.isArray(raw.staffs) ? raw.staffs : []
    var validStatuses = { new: 1, in_progress: 1, waiting: 1, done: 1 }
    var validPriorities = { high: 1, medium: 1, low: 1 }

    var cleanStaffs = staffs
      .filter(function (s) {
        return s && typeof s.id === "string" && typeof s.name === "string"
      })
      .map(function (s) {
        return {
          id: s.id,
          name: s.name.trim(),
          role: String(s.role || "").trim(),
        }
      })

    var cleanInquiries = raw.inquiries
      .filter(function (q) {
        return q && typeof q.id === "string"
      })
      .map(function (q) {
        return {
          id: q.id,
          subject: String(q.subject || "（件名なし）"),
          customerName: String(q.customerName || "（名前なし）"),
          company: String(q.company || ""),
          email: String(q.email || ""),
          phone: String(q.phone || ""),
          channel: String(q.channel || "フォーム"),
          category: String(q.category || "その他"),
          priority: validPriorities[q.priority] ? q.priority : "medium",
          status: validStatuses[q.status] ? q.status : "new",
          assigneeId: String(q.assigneeId || ""),
          dueDate: String(q.dueDate || ""),
          body: String(q.body || ""),
          memo: String(q.memo || ""),
          createdAt: String(q.createdAt || nowISOShort()),
          updatedAt: String(q.updatedAt || nowISOShort()),
        }
      })

    var cleanTemplates = raw.templates
      .filter(function (t) {
        return t && typeof t.id === "string"
      })
      .map(function (t) {
        return {
          id: t.id,
          name: String(t.name || "無題テンプレート"),
          category: String(t.category || "共通"),
          subjectTemplate: String(t.subjectTemplate || ""),
          bodyTemplate: String(t.bodyTemplate || ""),
        }
      })

    var nextSeq = Number(raw.nextSeq)
    if (!Number.isFinite(nextSeq) || nextSeq < 1) {
      nextSeq = cleanInquiries.length + 1
    }

    return {
      version: 1,
      nextSeq: Math.floor(nextSeq),
      staffs: cleanStaffs,
      inquiries: cleanInquiries,
      templates: cleanTemplates,
    }
  }

  function importStateJSON(jsonText) {
    try {
      var parsed = JSON.parse(jsonText)
      var normalized = normalizeState(parsed)
      if (!normalized) {
        return { ok: false, error: "データ形式が正しくありません。" }
      }
      return { ok: true, state: normalized }
    } catch (e) {
      return { ok: false, error: "JSONの読み込みに失敗しました。" }
    }
  }

  function exportStateJSON(state) {
    return JSON.stringify(state, null, 2)
  }

  // File System Access API (PC folder auto-save)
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
        // noop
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
                "選んだフォルダに既存データ（" +
                  DATA_FILE_NAME +
                  "）が見つかりました。\n\n" +
                  "「OK」：既存データを読み込んで続ける\n" +
                  "「キャンセル」：現在の画面データで上書き保存する",
              )
          if (shouldLoad) {
            appState = imported.state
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
          } else {
            queueWriteToPcFolder(exportStateJSON(appState))
            showToast(
              "フォルダ「" +
                fsState.folderName +
                "/" +
                DATA_FILE_NAME +
                "」への自動保存を開始しました。",
            )
          }
          renderAll()
        })
      })
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast(
        "お使いのブラウザはPCフォルダ自動保存に対応していません。Chrome/EdgeかJSONバックアップをご利用ください。",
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
        showToast("フォルダの選択をキャンセルまたは失敗しました。")
      })
  }

  function reconnectPcFolder() {
    if (!fsState.savedHandle) {
      connectPcFolder()
      return
    }
    fsState.savedHandle
      .requestPermission({ mode: "readwrite" })
      .then(function (perm) {
        if (perm === "granted") {
          return activateDirHandle(fsState.savedHandle, true)
        }
        showToast("フォルダへの書き込み許可が得られませんでした。")
      })
      .catch(function () {
        connectPcFolder()
      })
  }

  function disconnectPcFolder() {
    if (
      !window.confirm(
        "PCフォルダへの自動保存を解除しますか？（フォルダ内のファイル自体は削除されません）",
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
      if (ui.activeTab === "data") renderDataTab()
    })
  }

  // App state & UI state
  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        var imported = importStateJSON(raw)
        if (imported.ok) return imported.state
      }
    } catch (e) {
      // noop
    }
    var sample = createSampleState()
    saveState(sample)
    return sample
  }

  function saveState(state) {
    var jsonText = exportStateJSON(state)
    try {
      window.localStorage.setItem(STORAGE_KEY, jsonText)
    } catch (e) {
      // noop
    }
    if (fsState.dirHandle) {
      queueWriteToPcFolder(jsonText)
    }
  }

  var appState = loadState()

  var ui = {
    activeTab: "board", // intake | board | templates | data
    viewMode: "kanban", // kanban | list
    filterKeyword: "",
    filterStatus: "all",
    filterAssignee: "all",
    filterCategory: "all",
    filterPriority: "all",
    lastCreatedId: "",
    editingTemplateId: "",
    editingStaffId: "",
    modal: null, // { type: 'edit-inquiry' | 'reply', inquiryId: string, selectedTemplateId?: string }
  }

  var toastTimer = null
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

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast(successMsg || "クリップボードにコピーしました。")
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
    ta.style.left = "-9999px"
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand("copy")
      showToast(successMsg || "クリップボードにコピーしました。")
    } catch (e) {
      showToast("コピーに失敗しました。手動で選択してコピーしてください。")
    }
    document.body.removeChild(ta)
  }

  function getStaffName(staffId) {
    if (!staffId) return "未割当"
    for (var i = 0; i < appState.staffs.length; i++) {
      if (appState.staffs[i].id === staffId) return appState.staffs[i].name
    }
    return "未割当"
  }

  function findInquiry(id) {
    for (var i = 0; i < appState.inquiries.length; i++) {
      if (appState.inquiries[i].id === id) return appState.inquiries[i]
    }
    return null
  }

  function findTemplate(id) {
    for (var i = 0; i < appState.templates.length; i++) {
      if (appState.templates[i].id === id) return appState.templates[i]
    }
    return null
  }

  function findStaff(id) {
    for (var i = 0; i < appState.staffs.length; i++) {
      if (appState.staffs[i].id === id) return appState.staffs[i]
    }
    return null
  }

  function fillTemplateText(templateStr, inq) {
    var staffName = getStaffName(inq.assigneeId)
    if (staffName === "未割当") staffName = "担当スタッフ"
    var company = inq.company ? inq.company : ""
    return String(templateStr || "")
      .replace(/\{\{顧客名\}\}/g, inq.customerName || "お客様")
      .replace(/\{\{会社名\}\}/g, company)
      .replace(/\{\{件名\}\}/g, inq.subject || "")
      .replace(/\{\{担当者\}\}/g, staffName)
      .replace(/\{\{受付番号\}\}/g, inq.id || "")
      .replace(/^\s+/gm, function (m) {
        return m
      })
  }

  function isOverdue(inq) {
    if (!inq.dueDate || inq.status === "done") return false
    return inq.dueDate < todayYMD()
  }

  function getFilteredInquiries() {
    var kw = ui.filterKeyword.trim().toLowerCase()
    return appState.inquiries.filter(function (inq) {
      if (ui.filterStatus !== "all" && inq.status !== ui.filterStatus) return false
      if (ui.filterAssignee === "unassigned" && inq.assigneeId !== "") return false
      if (
        ui.filterAssignee !== "all" &&
        ui.filterAssignee !== "unassigned" &&
        inq.assigneeId !== ui.filterAssignee
      ) {
        return false
      }
      if (ui.filterCategory !== "all" && inq.category !== ui.filterCategory) return false
      if (ui.filterPriority !== "all" && inq.priority !== ui.filterPriority) return false
      if (kw) {
        var hay = [
          inq.id,
          inq.subject,
          inq.customerName,
          inq.company,
          inq.email,
          inq.phone,
          inq.body,
          inq.memo,
          inq.category,
          inq.channel,
          getStaffName(inq.assigneeId),
        ]
          .join(" ")
          .toLowerCase()
        if (hay.indexOf(kw) === -1) return false
      }
      return true
    })
  }

  // Render: Storage Bar
  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return
    var dotClass = "storage-dot"
    var statusText =
      "保存先：ブラウザ内のみ（履歴削除に備え、PCフォルダ自動保存またはJSON出力を推奨）"
    var actionsHtml = ""

    if (fsState.dirHandle) {
      dotClass += " connected"
      statusText =
        "保存先：PCフォルダ「" +
        escapeHtml(fsState.folderName) +
        "/" +
        DATA_FILE_NAME +
        "」へ自動保存中" +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-xs" id="btn-bar-disconnect">接続解除</button>'
    } else if (fsState.error) {
      dotClass += " error"
      statusText = escapeHtml(fsState.error)
      actionsHtml =
        '<button type="button" class="btn btn-xs btn-primary" id="btn-bar-reconnect">📁 再接続する</button>'
    } else if (fsState.savedHandle) {
      statusText =
        "前回のPCフォルダ「" +
        escapeHtml(fsState.savedHandle.name || "選択フォルダ") +
        "」へ再接続できます"
      actionsHtml =
        '<button type="button" class="btn btn-xs btn-primary" id="btn-bar-reconnect">📁 前回フォルダへ再接続</button>' +
        '<button type="button" class="btn btn-xs" id="btn-bar-connect">別フォルダを選ぶ</button>'
    } else if (fsState.supported) {
      actionsHtml =
        '<button type="button" class="btn btn-xs btn-primary" id="btn-bar-connect">📁 PCの指定フォルダへ自動保存</button>'
    } else {
      statusText =
        "保存先：ブラウザ内（PCフォルダ自動保存はChrome/Edge対応。データ管理タブからJSON出力できます）"
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status"><span class="' +
      dotClass +
      '"></span><span>' +
      statusText +
      "</span></div>" +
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

  // Render: Tab 1 (Intake)
  function renderIntakeTab() {
    var root = document.getElementById("tab-intake")
    if (!root) return

    var completeHtml = ""
    if (ui.lastCreatedId) {
      var created = findInquiry(ui.lastCreatedId)
      if (created) {
        var receiptText =
          "【問い合わせ受付控え】\n" +
          "受付番号：" +
          created.id +
          "\n" +
          "受付日時：" +
          created.createdAt +
          "\n" +
          "お名前：" +
          (created.company ? created.company + " " : "") +
          created.customerName +
          " 様\n" +
          "件名：" +
          created.subject +
          "\n" +
          "内容：" +
          created.body +
          "\n" +
          "担当：" +
          getStaffName(created.assigneeId)

        completeHtml =
          '<div class="complete-box">' +
          "<h2>✅ 問い合わせを登録しました（受付番号：" +
          escapeHtml(created.id) +
          "）</h2>" +
          '<div class="complete-summary">' +
          escapeHtml(receiptText) +
          "</div>" +
          '<div class="form-actions">' +
          '<button type="button" class="btn btn-primary" id="btn-copy-receipt">📋 受付控えをコピー（LINE・メール返信に貼付）</button>' +
          '<button type="button" class="btn btn-accent" id="btn-goto-board">📥 対応ボードで確認する</button>' +
          '<button type="button" class="btn" id="btn-dismiss-complete">続けて別件を登録する</button>' +
          "</div>" +
          "</div>"
      }
    }

    var staffOptions = '<option value="">未割当</option>'
    for (var i = 0; i < appState.staffs.length; i++) {
      staffOptions +=
        '<option value="' +
        escapeHtml(appState.staffs[i].id) +
        '">' +
        escapeHtml(appState.staffs[i].name) +
        (appState.staffs[i].role ? "（" + escapeHtml(appState.staffs[i].role) + "）" : "") +
        "</option>"
    }

    var channelOptions = CHANNELS.map(function (c) {
      return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + "</option>"
    }).join("")

    var catOptions = CATEGORIES.map(function (c) {
      return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + "</option>"
    }).join("")

    var prioOptions = PRIORITIES.map(function (p) {
      var sel = p.id === "medium" ? " selected" : ""
      return '<option value="' + p.id + '"' + sel + ">" + escapeHtml(p.label) + "</option>"
    }).join("")

    root.innerHTML =
      completeHtml +
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">📝 新規問い合わせを登録（スタッフ代理入力／デモ）</h2>' +
      '<p class="card-subtitle">電話・メール・LINE・店頭などで受けた問い合わせをここに登録すると、「対応ボード・一覧」の「未対応」列へ即座に追加されます。</p>' +
      "</div>" +
      "</div>" +
      '<form id="form-intake">' +
      '<div class="form-grid">' +
      '<div class="form-group full">' +
      '<label class="form-label" for="in-subject">件名<span class="req-mark">*</span></label>' +
      '<input class="form-input" id="in-subject" name="subject" type="text" required placeholder="例：月額プランの見積と導入時期について" />' +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-customer">顧客名・お名前<span class="req-mark">*</span></label>' +
      '<input class="form-input" id="in-customer" name="customerName" type="text" required placeholder="例：山田 太郎" />' +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-company">会社名・屋号</label>' +
      '<input class="form-input" id="in-company" name="company" type="text" placeholder="例：株式会社やまだ製作所" />' +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-email">メールアドレス</label>' +
      '<input class="form-input" id="in-email" name="email" type="email" placeholder="例：yamada@example.co.jp" />' +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-phone">電話番号</label>' +
      '<input class="form-input" id="in-phone" name="phone" type="tel" placeholder="例：03-1234-5678" />' +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-channel">受付チャネル</label>' +
      '<select class="form-select" id="in-channel" name="channel">' +
      channelOptions +
      "</select>" +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-category">問い合わせ種別</label>' +
      '<select class="form-select" id="in-category" name="category">' +
      catOptions +
      "</select>" +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-priority">優先度</label>' +
      '<select class="form-select" id="in-priority" name="priority">' +
      prioOptions +
      "</select>" +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-assignee">担当者</label>' +
      '<select class="form-select" id="in-assignee" name="assigneeId">' +
      staffOptions +
      "</select>" +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="in-due">返信期限</label>' +
      '<input class="form-input" id="in-due" name="dueDate" type="date" value="' +
      escapeHtml(addDaysYMD(1)) +
      '" />' +
      "</div>" +
      '<div class="form-group full">' +
      '<label class="form-label" for="in-body">問い合わせ内容<span class="req-mark">*</span></label>' +
      '<textarea class="form-textarea" id="in-body" name="body" required placeholder="お客様から受けた問い合わせ内容を入力してください"></textarea>' +
      "</div>" +
      '<div class="form-group full">' +
      '<label class="form-label" for="in-memo">社内メモ（引き継ぎ事項など）</label>' +
      '<textarea class="form-textarea" id="in-memo" name="memo" style="min-height:68px" placeholder="例：本日17時までに一次返信する"></textarea>' +
      "</div>" +
      "</div>" +
      '<div class="form-actions">' +
      '<button type="submit" class="btn btn-primary">📝 問い合わせを登録する</button>' +
      '<button type="reset" class="btn">入力をクリア</button>' +
      "</div>" +
      "</form>" +
      "</div>"

    var form = document.getElementById("form-intake")
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault()
        var fd = new FormData(form)
        var subject = String(fd.get("subject") || "").trim()
        var customerName = String(fd.get("customerName") || "").trim()
        var body = String(fd.get("body") || "").trim()
        if (!subject || !customerName || !body) {
          showToast("件名・顧客名・問い合わせ内容は必須です。")
          return
        }
        var seq = appState.nextSeq || appState.inquiries.length + 1
        var newId = "INQ-" + String(seq).padStart(4, "0")
        var now = nowISOShort()
        var item = {
          id: newId,
          subject: subject,
          customerName: customerName,
          company: String(fd.get("company") || "").trim(),
          email: String(fd.get("email") || "").trim(),
          phone: String(fd.get("phone") || "").trim(),
          channel: String(fd.get("channel") || "フォーム"),
          category: String(fd.get("category") || "その他"),
          priority: String(fd.get("priority") || "medium"),
          status: "new",
          assigneeId: String(fd.get("assigneeId") || ""),
          dueDate: String(fd.get("dueDate") || ""),
          body: body,
          memo: String(fd.get("memo") || "").trim(),
          createdAt: now,
          updatedAt: now,
        }
        appState.inquiries.unshift(item)
        appState.nextSeq = seq + 1
        ui.lastCreatedId = newId
        saveState(appState)
        showToast("問い合わせ " + newId + " を登録しました。")
        renderIntakeTab()
      })
    }

    var btnCopy = document.getElementById("btn-copy-receipt")
    if (btnCopy) {
      btnCopy.addEventListener("click", function () {
        var created = findInquiry(ui.lastCreatedId)
        if (!created) return
        var text =
          "【問い合わせ受付控え】\n" +
          "受付番号：" +
          created.id +
          "\n" +
          "受付日時：" +
          created.createdAt +
          "\n" +
          "お名前：" +
          (created.company ? created.company + " " : "") +
          created.customerName +
          " 様\n" +
          "件名：" +
          created.subject +
          "\n" +
          "内容：" +
          created.body +
          "\n" +
          "担当：" +
          getStaffName(created.assigneeId)
        copyText(text, "受付控えをコピーしました。")
      })
    }

    var btnGoto = document.getElementById("btn-goto-board")
    if (btnGoto) {
      btnGoto.addEventListener("click", function () {
        switchTab("board")
      })
    }

    var btnDismiss = document.getElementById("btn-dismiss-complete")
    if (btnDismiss) {
      btnDismiss.addEventListener("click", function () {
        ui.lastCreatedId = ""
        renderIntakeTab()
      })
    }
  }

  // Render: Tab 2 (Board & List)
  function renderBoardTab() {
    var root = document.getElementById("tab-board")
    if (!root) return

    var counts = { all: appState.inquiries.length, new: 0, in_progress: 0, waiting: 0, done: 0 }
    for (var i = 0; i < appState.inquiries.length; i++) {
      var st = appState.inquiries[i].status
      if (counts[st] != null) counts[st]++
    }

    var kpiItems = [
      { id: "all", label: "全件", count: counts.all },
      { id: "new", label: "🔴 未対応", count: counts.new },
      { id: "in_progress", label: "🔵 対応中", count: counts.in_progress },
      { id: "waiting", label: "🟡 返信待ち", count: counts.waiting },
      { id: "done", label: "🟢 完了", count: counts.done },
    ]

    var kpiHtml =
      '<div class="kpi-strip">' +
      kpiItems
        .map(function (k) {
          var active = ui.filterStatus === k.id ? " active" : ""
          return (
            '<button type="button" class="kpi-card' +
            active +
            '" data-kpi-status="' +
            k.id +
            '">' +
            '<div class="kpi-label">' +
            k.label +
            "</div>" +
            '<div class="kpi-count">' +
            k.count +
            "</div>" +
            "</button>"
          )
        })
        .join("") +
      "</div>"

    var assigneeFilterOpts =
      '<option value="all"' +
      (ui.filterAssignee === "all" ? " selected" : "") +
      ">担当者：すべて</option>" +
      '<option value="unassigned"' +
      (ui.filterAssignee === "unassigned" ? " selected" : "") +
      ">未割当のみ</option>" +
      appState.staffs
        .map(function (s) {
          var sel = ui.filterAssignee === s.id ? " selected" : ""
          return (
            '<option value="' +
            escapeHtml(s.id) +
            '"' +
            sel +
            ">" +
            escapeHtml(s.name) +
            "</option>"
          )
        })
        .join("")

    var statusFilterOpts =
      '<option value="all"' +
      (ui.filterStatus === "all" ? " selected" : "") +
      ">ステータス：すべて</option>" +
      STATUSES.map(function (s) {
        var sel = ui.filterStatus === s.id ? " selected" : ""
        return '<option value="' + s.id + '"' + sel + ">" + escapeHtml(s.label) + "</option>"
      }).join("")

    var catFilterOpts =
      '<option value="all"' +
      (ui.filterCategory === "all" ? " selected" : "") +
      ">種別：すべて</option>" +
      CATEGORIES.map(function (c) {
        var sel = ui.filterCategory === c ? " selected" : ""
        return '<option value="' + escapeHtml(c) + '"' + sel + ">" + escapeHtml(c) + "</option>"
      }).join("")

    var prioFilterOpts =
      '<option value="all"' +
      (ui.filterPriority === "all" ? " selected" : "") +
      ">優先度：すべて</option>" +
      PRIORITIES.map(function (p) {
        var sel = ui.filterPriority === p.id ? " selected" : ""
        return (
          '<option value="' + p.id + '"' + sel + ">優先度：" + escapeHtml(p.label) + "</option>"
        )
      }).join("")

    var filtered = getFilteredInquiries()

    var filterBarHtml =
      '<div class="filter-bar">' +
      '<div class="filter-row">' +
      '<input type="search" id="flt-keyword" class="form-input" placeholder="🔍 件名・顧客名・会社名・内容・受付番号で検索" value="' +
      escapeHtml(ui.filterKeyword) +
      '" />' +
      '<select id="flt-status" class="form-select" aria-label="ステータス絞込">' +
      statusFilterOpts +
      "</select>" +
      '<select id="flt-assignee" class="form-select" aria-label="担当者絞込">' +
      assigneeFilterOpts +
      "</select>" +
      '<select id="flt-category" class="form-select" aria-label="種別絞込">' +
      catFilterOpts +
      "</select>" +
      '<select id="flt-priority" class="form-select" aria-label="優先度絞込">' +
      prioFilterOpts +
      "</select>" +
      "</div>" +
      '<div class="filter-toolbar">' +
      '<div class="filter-summary">表示中：<strong>' +
      filtered.length +
      "</strong> 件 / 全 " +
      appState.inquiries.length +
      " 件" +
      ' <button type="button" class="btn btn-xs" id="btn-clear-filters" style="margin-left:6px">絞込リセット</button>' +
      ' <button type="button" class="btn btn-xs btn-primary" id="btn-quick-new" style="margin-left:4px">＋ 新規登録</button>' +
      "</div>" +
      '<div class="view-toggle" role="group" aria-label="表示切替">' +
      '<button type="button" class="view-toggle-btn' +
      (ui.viewMode === "kanban" ? " active" : "") +
      '" data-view-mode="kanban">📋 ボード表示</button>' +
      '<button type="button" class="view-toggle-btn' +
      (ui.viewMode === "list" ? " active" : "") +
      '" data-view-mode="list">📄 一覧表</button>' +
      "</div>" +
      "</div>" +
      "</div>"

    var bodyHtml = ""
    if (appState.inquiries.length === 0) {
      bodyHtml =
        '<div class="empty-state">' +
        "<h3>問い合わせデータがありません（0件）</h3>" +
        "<p>「📝 問い合わせ登録」から新しい問い合わせを登録するか、「⚙️ データ管理」からサンプルデータを再投入してください。</p>" +
        '<button type="button" class="btn btn-primary" id="btn-empty-new">📝 最初の問い合わせを登録する</button>' +
        "</div>"
    } else if (filtered.length === 0) {
      bodyHtml =
        '<div class="empty-state">' +
        "<h3>条件に一致する問い合わせがありません</h3>" +
        "<p>検索キーワードや絞込条件を緩めて再度お試しください。</p>" +
        '<button type="button" class="btn" id="btn-empty-reset-filter">絞込条件をリセット</button>' +
        "</div>"
    } else if (ui.viewMode === "kanban") {
      bodyHtml = renderKanbanHtml(filtered)
    } else {
      bodyHtml = renderListTableHtml(filtered)
    }

    root.innerHTML = kpiHtml + filterBarHtml + bodyHtml
    bindBoardEvents(root)
  }

  function renderStatusSelectHtml(inq) {
    return (
      '<select class="inq-mini-select" data-change-status="' +
      escapeHtml(inq.id) +
      '" aria-label="ステータス変更">' +
      STATUSES.map(function (s) {
        var sel = inq.status === s.id ? " selected" : ""
        return '<option value="' + s.id + '"' + sel + ">" + escapeHtml(s.label) + "</option>"
      }).join("") +
      "</select>"
    )
  }

  function renderAssigneeSelectHtml(inq) {
    return (
      '<select class="inq-mini-select" data-change-assignee="' +
      escapeHtml(inq.id) +
      '" aria-label="担当者変更">' +
      '<option value=""' +
      (inq.assigneeId === "" ? " selected" : "") +
      ">未割当</option>" +
      appState.staffs
        .map(function (s) {
          var sel = inq.assigneeId === s.id ? " selected" : ""
          return (
            '<option value="' +
            escapeHtml(s.id) +
            '"' +
            sel +
            ">" +
            escapeHtml(s.name) +
            "</option>"
          )
        })
        .join("") +
      "</select>"
    )
  }

  function renderKanbanHtml(list) {
    var byStatus = { new: [], in_progress: [], waiting: [], done: [] }
    for (var i = 0; i < list.length; i++) {
      var st = list[i].status
      if (!byStatus[st]) byStatus.new.push(list[i])
      else byStatus[st].push(list[i])
    }

    return (
      '<div class="kanban-board">' +
      STATUSES.map(function (col) {
        var items = byStatus[col.id] || []
        var cardsHtml =
          items.length === 0
            ? '<div class="kanban-empty">該当なし</div>'
            : items
                .map(function (inq) {
                  var overdue = isOverdue(inq)
                  return (
                    '<article class="inq-card">' +
                    '<div class="inq-card-top">' +
                    '<span class="inq-id">' +
                    escapeHtml(inq.id) +
                    "</span>" +
                    '<span class="badge badge-prio-' +
                    inq.priority +
                    '">優先：' +
                    escapeHtml(priorityLabel(inq.priority)) +
                    "</span>" +
                    "</div>" +
                    '<h3 class="inq-subject">' +
                    escapeHtml(inq.subject) +
                    "</h3>" +
                    '<div class="inq-customer">' +
                    escapeHtml(inq.customerName) +
                    (inq.company ? "（" + escapeHtml(inq.company) + "）" : "") +
                    "</div>" +
                    '<div class="inq-meta">' +
                    '<span class="badge badge-channel">' +
                    escapeHtml(inq.channel) +
                    "</span>" +
                    '<span class="badge badge-cat">' +
                    escapeHtml(inq.category) +
                    "</span>" +
                    (inq.dueDate
                      ? '<span class="badge badge-due' +
                        (overdue ? " overdue" : "") +
                        '">期限 ' +
                        escapeHtml(inq.dueDate) +
                        (overdue ? "（超過）" : "") +
                        "</span>"
                      : "") +
                    "</div>" +
                    '<p class="inq-body-preview">' +
                    escapeHtml(inq.body) +
                    "</p>" +
                    (inq.memo
                      ? '<div class="inq-memo-box">メモ：' + escapeHtml(inq.memo) + "</div>"
                      : "") +
                    '<div class="inq-controls">' +
                    renderStatusSelectHtml(inq) +
                    renderAssigneeSelectHtml(inq) +
                    "</div>" +
                    '<div class="inq-actions">' +
                    '<button type="button" class="btn btn-xs btn-accent" data-open-reply="' +
                    escapeHtml(inq.id) +
                    '">💬 返信コピー</button>' +
                    '<button type="button" class="btn btn-xs" data-open-edit="' +
                    escapeHtml(inq.id) +
                    '">✏️ 編集</button>' +
                    '<button type="button" class="btn btn-xs btn-danger" data-delete-inq="' +
                    escapeHtml(inq.id) +
                    '">🗑️ 削除</button>' +
                    "</div>" +
                    "</article>"
                  )
                })
                .join("")

        return (
          '<div class="kanban-col">' +
          '<div class="kanban-col-header status-' +
          col.id +
          '">' +
          '<span class="kanban-col-title">' +
          escapeHtml(col.label) +
          "</span>" +
          '<span class="kanban-col-count">' +
          items.length +
          "</span>" +
          "</div>" +
          '<div class="kanban-list">' +
          cardsHtml +
          "</div>" +
          "</div>"
        )
      }).join("") +
      "</div>"
    )
  }

  function renderListTableHtml(list) {
    return (
      '<div class="table-wrap">' +
      '<table class="data-table">' +
      "<thead><tr>" +
      "<th>受付番号 / 優先</th>" +
      "<th>件名・内容</th>" +
      "<th>顧客・連絡先</th>" +
      "<th>ステータス / 担当</th>" +
      "<th>期限 / 更新</th>" +
      "<th>操作</th>" +
      "</tr></thead>" +
      "<tbody>" +
      list
        .map(function (inq) {
          var overdue = isOverdue(inq)
          return (
            "<tr>" +
            '<td><div class="inq-id">' +
            escapeHtml(inq.id) +
            '</div><span class="badge badge-prio-' +
            inq.priority +
            '">' +
            escapeHtml(priorityLabel(inq.priority)) +
            "</span></td>" +
            "<td><strong>" +
            escapeHtml(inq.subject) +
            '</strong><div class="inq-meta" style="margin:4px 0">' +
            '<span class="badge badge-channel">' +
            escapeHtml(inq.channel) +
            '</span><span class="badge badge-cat">' +
            escapeHtml(inq.category) +
            '</span></div><div class="inq-body-preview">' +
            escapeHtml(inq.body) +
            "</div></td>" +
            "<td><strong>" +
            escapeHtml(inq.customerName) +
            "</strong>" +
            (inq.company ? "<div>" + escapeHtml(inq.company) + "</div>" : "") +
            (inq.email ? '<div class="form-help">' + escapeHtml(inq.email) + "</div>" : "") +
            (inq.phone ? '<div class="form-help">' + escapeHtml(inq.phone) + "</div>" : "") +
            "</td>" +
            '<td style="min-width:140px"><div style="display:flex;flex-direction:column;gap:5px">' +
            renderStatusSelectHtml(inq) +
            renderAssigneeSelectHtml(inq) +
            "</div></td>" +
            "<td>" +
            (inq.dueDate
              ? '<span class="badge badge-due' +
                (overdue ? " overdue" : "") +
                '">' +
                escapeHtml(inq.dueDate) +
                "</span>"
              : '<span class="form-help">期限なし</span>') +
            '<div class="form-help" style="margin-top:4px">' +
            escapeHtml(inq.updatedAt) +
            "</div></td>" +
            '<td><div style="display:flex;flex-direction:column;gap:5px">' +
            '<button type="button" class="btn btn-xs btn-accent" data-open-reply="' +
            escapeHtml(inq.id) +
            '">💬 返信コピー</button>' +
            '<button type="button" class="btn btn-xs" data-open-edit="' +
            escapeHtml(inq.id) +
            '">✏️ 編集</button>' +
            '<button type="button" class="btn btn-xs btn-danger" data-delete-inq="' +
            escapeHtml(inq.id) +
            '">🗑️ 削除</button>' +
            "</div></td>" +
            "</tr>"
          )
        })
        .join("") +
      "</tbody></table></div>"
    )
  }

  function bindBoardEvents(root) {
    root.querySelectorAll("[data-kpi-status]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.filterStatus = btn.getAttribute("data-kpi-status")
        renderBoardTab()
      })
    })

    var kw = document.getElementById("flt-keyword")
    if (kw) {
      kw.addEventListener("input", function () {
        ui.filterKeyword = kw.value
        renderBoardTab()
        var nextKw = document.getElementById("flt-keyword")
        if (nextKw) {
          nextKw.focus()
          nextKw.setSelectionRange(nextKw.value.length, nextKw.value.length)
        }
      })
    }

    var fltStatus = document.getElementById("flt-status")
    if (fltStatus) {
      fltStatus.addEventListener("change", function () {
        ui.filterStatus = fltStatus.value
        renderBoardTab()
      })
    }

    var fltAssignee = document.getElementById("flt-assignee")
    if (fltAssignee) {
      fltAssignee.addEventListener("change", function () {
        ui.filterAssignee = fltAssignee.value
        renderBoardTab()
      })
    }

    var fltCat = document.getElementById("flt-category")
    if (fltCat) {
      fltCat.addEventListener("change", function () {
        ui.filterCategory = fltCat.value
        renderBoardTab()
      })
    }

    var fltPrio = document.getElementById("flt-priority")
    if (fltPrio) {
      fltPrio.addEventListener("change", function () {
        ui.filterPriority = fltPrio.value
        renderBoardTab()
      })
    }

    var clearFilters = function () {
      ui.filterKeyword = ""
      ui.filterStatus = "all"
      ui.filterAssignee = "all"
      ui.filterCategory = "all"
      ui.filterPriority = "all"
      renderBoardTab()
    }

    var btnClear = document.getElementById("btn-clear-filters")
    if (btnClear) btnClear.addEventListener("click", clearFilters)
    var btnEmptyReset = document.getElementById("btn-empty-reset-filter")
    if (btnEmptyReset) btnEmptyReset.addEventListener("click", clearFilters)

    var btnQuickNew = document.getElementById("btn-quick-new")
    if (btnQuickNew)
      btnQuickNew.addEventListener("click", function () {
        switchTab("intake")
      })
    var btnEmptyNew = document.getElementById("btn-empty-new")
    if (btnEmptyNew)
      btnEmptyNew.addEventListener("click", function () {
        switchTab("intake")
      })

    root.querySelectorAll("[data-view-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.viewMode = btn.getAttribute("data-view-mode")
        renderBoardTab()
      })
    })

    root.querySelectorAll("[data-change-status]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var id = sel.getAttribute("data-change-status")
        var inq = findInquiry(id)
        if (!inq) return
        inq.status = sel.value
        inq.updatedAt = nowISOShort()
        saveState(appState)
        showToast(id + " のステータスを「" + statusLabel(inq.status) + "」へ変更しました。")
        renderBoardTab()
      })
    })

    root.querySelectorAll("[data-change-assignee]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var id = sel.getAttribute("data-change-assignee")
        var inq = findInquiry(id)
        if (!inq) return
        inq.assigneeId = sel.value
        inq.updatedAt = nowISOShort()
        saveState(appState)
        showToast(id + " の担当者を「" + getStaffName(inq.assigneeId) + "」へ変更しました。")
        renderBoardTab()
      })
    })

    root.querySelectorAll("[data-open-reply]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-open-reply")
        ui.modal = {
          type: "reply",
          inquiryId: id,
          selectedTemplateId: appState.templates[0] ? appState.templates[0].id : "",
        }
        renderModal()
      })
    })

    root.querySelectorAll("[data-open-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-open-edit")
        ui.modal = { type: "edit-inquiry", inquiryId: id }
        renderModal()
      })
    })

    root.querySelectorAll("[data-delete-inq]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-delete-inq")
        var inq = findInquiry(id)
        if (!inq) return
        if (
          !window.confirm(
            "問い合わせ「" +
              inq.id +
              "：" +
              inq.subject +
              "」を削除しますか？\nこの操作は取り消せません。",
          )
        ) {
          return
        }
        appState.inquiries = appState.inquiries.filter(function (item) {
          return item.id !== id
        })
        if (ui.lastCreatedId === id) ui.lastCreatedId = ""
        if (ui.modal && ui.modal.inquiryId === id) ui.modal = null
        saveState(appState)
        showToast("問い合わせ " + id + " を削除しました。")
        renderBoardTab()
        renderModal()
      })
    })
  }

  // Render: Modals (Edit Inquiry & Reply Template Copy)
  function renderModal() {
    var root = document.getElementById("modal-root")
    if (!root) return
    if (!ui.modal) {
      root.classList.add("hidden")
      root.innerHTML = ""
      return
    }

    var inq = findInquiry(ui.modal.inquiryId)
    if (!inq) {
      ui.modal = null
      root.classList.add("hidden")
      root.innerHTML = ""
      return
    }

    root.classList.remove("hidden")

    if (ui.modal.type === "edit-inquiry") {
      var staffOptions =
        '<option value=""' +
        (inq.assigneeId === "" ? " selected" : "") +
        ">未割当</option>" +
        appState.staffs
          .map(function (s) {
            var sel = inq.assigneeId === s.id ? " selected" : ""
            return (
              '<option value="' +
              escapeHtml(s.id) +
              '"' +
              sel +
              ">" +
              escapeHtml(s.name) +
              "</option>"
            )
          })
          .join("")

      root.innerHTML =
        '<div class="modal-panel">' +
        '<div class="modal-header">' +
        '<h2 class="modal-title">✏️ 問い合わせを編集（' +
        escapeHtml(inq.id) +
        "）</h2>" +
        '<button type="button" class="modal-close" id="btn-modal-close" aria-label="閉じる">×</button>' +
        "</div>" +
        '<form id="form-edit-inquiry">' +
        '<div class="form-grid">' +
        '<div class="form-group full">' +
        '<label class="form-label" for="ed-subject">件名<span class="req-mark">*</span></label>' +
        '<input class="form-input" id="ed-subject" name="subject" required value="' +
        escapeHtml(inq.subject) +
        '" />' +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-customer">顧客名・お名前<span class="req-mark">*</span></label>' +
        '<input class="form-input" id="ed-customer" name="customerName" required value="' +
        escapeHtml(inq.customerName) +
        '" />' +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-company">会社名・屋号</label>' +
        '<input class="form-input" id="ed-company" name="company" value="' +
        escapeHtml(inq.company) +
        '" />' +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-email">メールアドレス</label>' +
        '<input class="form-input" id="ed-email" name="email" type="email" value="' +
        escapeHtml(inq.email) +
        '" />' +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-phone">電話番号</label>' +
        '<input class="form-input" id="ed-phone" name="phone" value="' +
        escapeHtml(inq.phone) +
        '" />' +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-status">ステータス</label>' +
        '<select class="form-select" id="ed-status" name="status">' +
        STATUSES.map(function (s) {
          return (
            '<option value="' +
            s.id +
            '"' +
            (inq.status === s.id ? " selected" : "") +
            ">" +
            escapeHtml(s.label) +
            "</option>"
          )
        }).join("") +
        "</select>" +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-assignee">担当者</label>' +
        '<select class="form-select" id="ed-assignee" name="assigneeId">' +
        staffOptions +
        "</select>" +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-channel">受付チャネル</label>' +
        '<select class="form-select" id="ed-channel" name="channel">' +
        CHANNELS.map(function (c) {
          return (
            '<option value="' +
            escapeHtml(c) +
            '"' +
            (inq.channel === c ? " selected" : "") +
            ">" +
            escapeHtml(c) +
            "</option>"
          )
        }).join("") +
        "</select>" +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-category">問い合わせ種別</label>' +
        '<select class="form-select" id="ed-category" name="category">' +
        CATEGORIES.map(function (c) {
          return (
            '<option value="' +
            escapeHtml(c) +
            '"' +
            (inq.category === c ? " selected" : "") +
            ">" +
            escapeHtml(c) +
            "</option>"
          )
        }).join("") +
        "</select>" +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-priority">優先度</label>' +
        '<select class="form-select" id="ed-priority" name="priority">' +
        PRIORITIES.map(function (p) {
          return (
            '<option value="' +
            p.id +
            '"' +
            (inq.priority === p.id ? " selected" : "") +
            ">" +
            escapeHtml(p.label) +
            "</option>"
          )
        }).join("") +
        "</select>" +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="ed-due">返信期限</label>' +
        '<input class="form-input" id="ed-due" name="dueDate" type="date" value="' +
        escapeHtml(inq.dueDate) +
        '" />' +
        "</div>" +
        '<div class="form-group full">' +
        '<label class="form-label" for="ed-body">問い合わせ内容<span class="req-mark">*</span></label>' +
        '<textarea class="form-textarea" id="ed-body" name="body" required>' +
        escapeHtml(inq.body) +
        "</textarea>" +
        "</div>" +
        '<div class="form-group full">' +
        '<label class="form-label" for="ed-memo">社内メモ</label>' +
        '<textarea class="form-textarea" id="ed-memo" name="memo" style="min-height:68px">' +
        escapeHtml(inq.memo) +
        "</textarea>" +
        "</div>" +
        "</div>" +
        '<div class="form-actions">' +
        '<button type="submit" class="btn btn-primary">💾 変更を保存</button>' +
        '<button type="button" class="btn" id="btn-modal-cancel">キャンセル</button>' +
        "</div>" +
        "</form>" +
        "</div>"

      var closeModal = function () {
        ui.modal = null
        renderModal()
      }
      document.getElementById("btn-modal-close").addEventListener("click", closeModal)
      document.getElementById("btn-modal-cancel").addEventListener("click", closeModal)

      document.getElementById("form-edit-inquiry").addEventListener("submit", function (e) {
        e.preventDefault()
        var fd = new FormData(e.target)
        var subject = String(fd.get("subject") || "").trim()
        var customerName = String(fd.get("customerName") || "").trim()
        var body = String(fd.get("body") || "").trim()
        if (!subject || !customerName || !body) {
          showToast("件名・顧客名・問い合わせ内容は必須です。")
          return
        }
        inq.subject = subject
        inq.customerName = customerName
        inq.company = String(fd.get("company") || "").trim()
        inq.email = String(fd.get("email") || "").trim()
        inq.phone = String(fd.get("phone") || "").trim()
        inq.status = String(fd.get("status") || "new")
        inq.assigneeId = String(fd.get("assigneeId") || "")
        inq.channel = String(fd.get("channel") || "フォーム")
        inq.category = String(fd.get("category") || "その他")
        inq.priority = String(fd.get("priority") || "medium")
        inq.dueDate = String(fd.get("dueDate") || "")
        inq.body = body
        inq.memo = String(fd.get("memo") || "").trim()
        inq.updatedAt = nowISOShort()
        saveState(appState)
        ui.modal = null
        showToast("問い合わせ " + inq.id + " を更新しました。")
        renderModal()
        renderBoardTab()
      })
    } else if (ui.modal.type === "reply") {
      var tpl = findTemplate(ui.modal.selectedTemplateId) || appState.templates[0] || null
      var subjectText = tpl ? fillTemplateText(tpl.subjectTemplate, inq) : "Re: " + inq.subject
      var bodyText = tpl
        ? fillTemplateText(tpl.bodyTemplate, inq)
        : (inq.company ? inq.company + " " : "") +
          inq.customerName +
          " 様\n\nお問い合わせありがとうございます。"

      var tplOptions =
        appState.templates.length === 0
          ? '<option value="">（テンプレート未登録）</option>'
          : appState.templates
              .map(function (t) {
                var sel = tpl && tpl.id === t.id ? " selected" : ""
                return (
                  '<option value="' +
                  escapeHtml(t.id) +
                  '"' +
                  sel +
                  ">[" +
                  escapeHtml(t.category) +
                  "] " +
                  escapeHtml(t.name) +
                  "</option>"
                )
              })
              .join("")

      var mailtoHref = ""
      if (inq.email) {
        mailtoHref =
          "mailto:" +
          encodeURIComponent(inq.email) +
          "?subject=" +
          encodeURIComponent(subjectText) +
          "&body=" +
          encodeURIComponent(bodyText)
      }

      root.innerHTML =
        '<div class="modal-panel">' +
        '<div class="modal-header">' +
        '<h2 class="modal-title">💬 返信テンプレートをコピー（' +
        escapeHtml(inq.id) +
        "：" +
        escapeHtml(inq.customerName) +
        " 様）</h2>" +
        '<button type="button" class="modal-close" id="btn-modal-close" aria-label="閉じる">×</button>' +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="sel-reply-tpl">使用する返信テンプレート</label>' +
        '<select class="form-select" id="sel-reply-tpl">' +
        tplOptions +
        "</select>" +
        "</div>" +
        '<div class="reply-preview-box">' +
        '<div class="form-group" style="margin-bottom:10px">' +
        '<label class="form-label" for="reply-subject-out">生成された件名（コピー前に微調整可能）</label>' +
        '<input class="form-input" id="reply-subject-out" value="' +
        escapeHtml(subjectText) +
        '" />' +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="reply-body-out">生成された返信本文（コピー前に微調整可能）</label>' +
        '<textarea class="form-textarea" id="reply-body-out" style="min-height:170px">' +
        escapeHtml(bodyText) +
        "</textarea>" +
        "</div>" +
        "</div>" +
        '<div class="form-actions">' +
        '<button type="button" class="btn btn-primary" id="btn-copy-reply-body">📋 本文を1クリックコピー</button>' +
        '<button type="button" class="btn btn-accent" id="btn-copy-reply-all">📋 件名＋本文をコピー</button>' +
        (mailtoHref
          ? '<a class="btn" id="btn-open-mailto" href="' +
            escapeHtml(mailtoHref) +
            '">✉️ メールアプリで開く</a>'
          : "") +
        '<button type="button" class="btn" id="btn-mark-waiting">🟡 ステータスを「返信待ち」にする</button>' +
        '<button type="button" class="btn" id="btn-modal-cancel">閉じる</button>' +
        "</div>" +
        "</div>"

      var closeModal2 = function () {
        ui.modal = null
        renderModal()
      }
      document.getElementById("btn-modal-close").addEventListener("click", closeModal2)
      document.getElementById("btn-modal-cancel").addEventListener("click", closeModal2)

      var selTpl = document.getElementById("sel-reply-tpl")
      if (selTpl) {
        selTpl.addEventListener("change", function () {
          ui.modal.selectedTemplateId = selTpl.value
          renderModal()
        })
      }

      document.getElementById("btn-copy-reply-body").addEventListener("click", function () {
        var b = document.getElementById("reply-body-out").value
        copyText(b, "返信本文をコピーしました。")
      })

      document.getElementById("btn-copy-reply-all").addEventListener("click", function () {
        var s = document.getElementById("reply-subject-out").value
        var b = document.getElementById("reply-body-out").value
        copyText("件名：" + s + "\n\n" + b, "件名と本文をコピーしました。")
      })

      document.getElementById("btn-mark-waiting").addEventListener("click", function () {
        inq.status = "waiting"
        inq.updatedAt = nowISOShort()
        saveState(appState)
        showToast(inq.id + " を「返信待ち」に変更しました。")
        ui.modal = null
        renderModal()
        renderBoardTab()
      })
    }
  }

  // Render: Tab 3 (Templates Management)
  function renderTemplatesTab() {
    var root = document.getElementById("tab-templates")
    if (!root) return

    var editing = ui.editingTemplateId ? findTemplate(ui.editingTemplateId) : null
    if (ui.editingTemplateId && !editing) ui.editingTemplateId = ""

    var chipsHtml = PLACEHOLDERS.map(function (p) {
      return (
        '<button type="button" class="var-chip" data-insert-token="' +
        escapeHtml(p.token) +
        '">＋ ' +
        escapeHtml(p.token) +
        "（" +
        escapeHtml(p.desc) +
        "）</button>"
      )
    }).join("")

    var formHtml =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (editing ? "✏️ 返信テンプレートを編集" : "➕ 新しい返信テンプレートを追加") +
      "</h2>" +
      '<p class="card-subtitle">差し込み変数（{{顧客名}} など）を入れておくと、対応ボードから1クリックで顧客別の返信文を自動生成・コピーできます。</p>' +
      "</div>" +
      "</div>" +
      '<form id="form-template">' +
      '<div class="form-grid">' +
      '<div class="form-group">' +
      '<label class="form-label" for="tpl-name">テンプレート名<span class="req-mark">*</span></label>' +
      '<input class="form-input" id="tpl-name" name="name" required value="' +
      escapeHtml(editing ? editing.name : "") +
      '" placeholder="例：一次受付・お礼" />' +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="tpl-cat">カテゴリ</label>' +
      '<input class="form-input" id="tpl-cat" name="category" value="' +
      escapeHtml(editing ? editing.category : "共通") +
      '" placeholder="例：共通 / 見積・料金相談" />' +
      "</div>" +
      '<div class="form-group full">' +
      '<label class="form-label" for="tpl-subject">件名テンプレート</label>' +
      '<input class="form-input" id="tpl-subject" name="subjectTemplate" value="' +
      escapeHtml(editing ? editing.subjectTemplate : "") +
      '" placeholder="例：【受付完了】{{件名}}（{{受付番号}}）" />' +
      "</div>" +
      '<div class="form-group full">' +
      '<label class="form-label" for="tpl-body">本文テンプレート<span class="req-mark">*</span></label>' +
      '<div class="chip-row" style="margin-bottom:6px">' +
      chipsHtml +
      "</div>" +
      '<textarea class="form-textarea" id="tpl-body" name="bodyTemplate" required style="min-height:130px" placeholder="{{会社名}} {{顧客名}} 様&#10;&#10;お問い合わせありがとうございます。">' +
      escapeHtml(editing ? editing.bodyTemplate : "") +
      "</textarea>" +
      "</div>" +
      "</div>" +
      '<div class="form-actions">' +
      '<button type="submit" class="btn btn-primary">' +
      (editing ? "💾 テンプレートを更新" : "➕ テンプレートを追加") +
      "</button>" +
      (editing
        ? '<button type="button" class="btn" id="btn-cancel-tpl-edit">編集をキャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>"

    var listHtml = ""
    if (appState.templates.length === 0) {
      listHtml =
        '<div class="empty-state">' +
        "<h3>返信テンプレートがまだ登録されていません（0件）</h3>" +
        "<p>上のフォームからよく使う返信文を登録しておくと、対応ボードから1クリックでコピーできます。</p>" +
        "</div>"
    } else {
      listHtml =
        '<div class="template-grid">' +
        appState.templates
          .map(function (t) {
            return (
              '<div class="template-card">' +
              '<div class="inq-card-top">' +
              "<strong>" +
              escapeHtml(t.name) +
              "</strong>" +
              '<span class="badge badge-cat">' +
              escapeHtml(t.category) +
              "</span>" +
              "</div>" +
              (t.subjectTemplate
                ? '<div class="form-help">件名：' + escapeHtml(t.subjectTemplate) + "</div>"
                : "") +
              '<div class="template-preview">' +
              escapeHtml(t.bodyTemplate) +
              "</div>" +
              '<div class="inq-actions">' +
              '<button type="button" class="btn btn-xs btn-accent" data-copy-tpl="' +
              escapeHtml(t.id) +
              '">📋 本文をコピー</button>' +
              '<button type="button" class="btn btn-xs" data-edit-tpl="' +
              escapeHtml(t.id) +
              '">✏️ 編集</button>' +
              '<button type="button" class="btn btn-xs btn-danger" data-del-tpl="' +
              escapeHtml(t.id) +
              '">🗑️ 削除</button>' +
              "</div>" +
              "</div>"
            )
          })
          .join("") +
        "</div>"
    }

    root.innerHTML = formHtml + listHtml

    root.querySelectorAll("[data-insert-token]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var token = btn.getAttribute("data-insert-token")
        var ta = document.getElementById("tpl-body")
        if (!ta) return
        var start = ta.selectionStart != null ? ta.selectionStart : ta.value.length
        var end = ta.selectionEnd != null ? ta.selectionEnd : ta.value.length
        ta.value = ta.value.slice(0, start) + token + ta.value.slice(end)
        ta.focus()
        ta.setSelectionRange(start + token.length, start + token.length)
      })
    })

    var form = document.getElementById("form-template")
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault()
        var fd = new FormData(form)
        var name = String(fd.get("name") || "").trim()
        var category = String(fd.get("category") || "共通").trim() || "共通"
        var subjectTemplate = String(fd.get("subjectTemplate") || "").trim()
        var bodyTemplate = String(fd.get("bodyTemplate") || "").trim()
        if (!name || !bodyTemplate) {
          showToast("テンプレート名と本文は必須です。")
          return
        }
        if (ui.editingTemplateId) {
          var target = findTemplate(ui.editingTemplateId)
          if (target) {
            target.name = name
            target.category = category
            target.subjectTemplate = subjectTemplate
            target.bodyTemplate = bodyTemplate
          }
          ui.editingTemplateId = ""
          saveState(appState)
          showToast("テンプレート「" + name + "」を更新しました。")
        } else {
          appState.templates.push({
            id: "tpl_" + Date.now(),
            name: name,
            category: category,
            subjectTemplate: subjectTemplate,
            bodyTemplate: bodyTemplate,
          })
          saveState(appState)
          showToast("テンプレート「" + name + "」を追加しました。")
        }
        renderTemplatesTab()
      })
    }

    var btnCancelEdit = document.getElementById("btn-cancel-tpl-edit")
    if (btnCancelEdit) {
      btnCancelEdit.addEventListener("click", function () {
        ui.editingTemplateId = ""
        renderTemplatesTab()
      })
    }

    root.querySelectorAll("[data-copy-tpl]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var t = findTemplate(btn.getAttribute("data-copy-tpl"))
        if (!t) return
        copyText(t.bodyTemplate, "テンプレート「" + t.name + "」をコピーしました。")
      })
    })

    root.querySelectorAll("[data-edit-tpl]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.editingTemplateId = btn.getAttribute("data-edit-tpl")
        renderTemplatesTab()
        window.scrollTo({ top: 0, behavior: "smooth" })
      })
    })

    root.querySelectorAll("[data-del-tpl]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-del-tpl")
        var t = findTemplate(id)
        if (!t) return
        if (!window.confirm("返信テンプレート「" + t.name + "」を削除しますか？")) return
        appState.templates = appState.templates.filter(function (item) {
          return item.id !== id
        })
        if (ui.editingTemplateId === id) ui.editingTemplateId = ""
        saveState(appState)
        showToast("テンプレート「" + t.name + "」を削除しました。")
        renderTemplatesTab()
      })
    })
  }

  // Render: Tab 4 (Data & Staff Management)
  function renderDataTab() {
    var root = document.getElementById("tab-data")
    if (!root) return

    var editingStaff = ui.editingStaffId ? findStaff(ui.editingStaffId) : null
    if (ui.editingStaffId && !editingStaff) ui.editingStaffId = ""

    var staffRowsHtml =
      appState.staffs.length === 0
        ? '<div class="kanban-empty">担当者が未登録です（0名）。下のフォームから追加できます。</div>'
        : '<div class="staff-list">' +
          appState.staffs
            .map(function (s) {
              return (
                '<div class="staff-row">' +
                '<div class="staff-info">' +
                "<strong>" +
                escapeHtml(s.name) +
                "</strong>" +
                (s.role ? '<span class="badge badge-cat">' + escapeHtml(s.role) + "</span>" : "") +
                "</div>" +
                '<div class="storage-actions">' +
                '<button type="button" class="btn btn-xs" data-edit-staff="' +
                escapeHtml(s.id) +
                '">✏️ 編集</button>' +
                '<button type="button" class="btn btn-xs btn-danger" data-del-staff="' +
                escapeHtml(s.id) +
                '">🗑️ 削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"

    var fsDesc = fsState.supported
      ? fsState.dirHandle
        ? "現在、PCフォルダ「" +
          escapeHtml(fsState.folderName) +
          "/" +
          DATA_FILE_NAME +
          "」へ変更のたびに自動保存しています。"
        : "PC版Chrome／Edgeで任意のフォルダを選ぶと、更新のたびに「" +
          DATA_FILE_NAME +
          "」へ自動保存されます。ブラウザの履歴を消してもデータが残り安心です。"
      : "現在お使いのブラウザはフォルダ自動保存（File System Access API）に対応していません。JSON出力・復元をご利用ください。"

    root.innerHTML =
      '<div class="data-grid">' +
      '<div class="card">' +
      '<h2 class="card-title">📁 PCフォルダ自動保存（推奨）</h2>' +
      '<p class="card-subtitle">' +
      fsDesc +
      "</p>" +
      '<div class="form-actions">' +
      (fsState.supported
        ? '<button type="button" class="btn btn-primary" id="btn-data-connect">📁 保存フォルダを選ぶ</button>'
        : "") +
      (fsState.savedHandle && !fsState.dirHandle
        ? '<button type="button" class="btn btn-accent" id="btn-data-reconnect">🔄 前回フォルダへ再接続</button>'
        : "") +
      (fsState.dirHandle
        ? '<button type="button" class="btn" id="btn-data-disconnect">接続を解除する</button>'
        : "") +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title">💾 JSONバックアップ出力・復元 / CSV出力</h2>' +
      '<p class="card-subtitle">全データ（問い合わせ・返信テンプレ・担当者）をJSONで保存・復元できます。問い合わせ一覧はExcel対応のCSVでも書き出せます。</p>' +
      '<div class="form-actions">' +
      '<button type="button" class="btn btn-primary" id="btn-export-json">⬇️ JSON出力（全データ）</button>' +
      '<label class="btn btn-accent" for="input-import-json">⬆️ JSONから復元</label>' +
      '<input type="file" id="input-import-json" accept="application/json,.json" class="hidden" />' +
      '<button type="button" class="btn" id="btn-export-csv">📊 CSV出力（Excel対応）</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">👥 担当者マスタ管理（追加・編集・削除）</h2>' +
      '<p class="card-subtitle">問い合わせの振り分け先に選べるスタッフを管理します（人数上限なし）。</p>' +
      "</div>" +
      "</div>" +
      staffRowsHtml +
      '<form id="form-staff" style="margin-top:14px">' +
      '<div class="form-grid">' +
      '<div class="form-group">' +
      '<label class="form-label" for="stf-name">担当者名<span class="req-mark">*</span></label>' +
      '<input class="form-input" id="stf-name" name="name" required value="' +
      escapeHtml(editingStaff ? editingStaff.name : "") +
      '" placeholder="例：田中 一郎" />' +
      "</div>" +
      '<div class="form-group">' +
      '<label class="form-label" for="stf-role">役割・部署</label>' +
      '<input class="form-input" id="stf-role" name="role" value="' +
      escapeHtml(editingStaff ? editingStaff.role : "") +
      '" placeholder="例：営業 / サポート" />' +
      "</div>" +
      "</div>" +
      '<div class="form-actions">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingStaff ? "💾 担当者を更新" : "➕ 担当者を追加") +
      "</button>" +
      (editingStaff
        ? '<button type="button" class="btn" id="btn-cancel-staff-edit">編集をキャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card danger-zone">' +
      '<h2 class="card-title">⚠️ サンプル再投入・全データ初期化</h2>' +
      '<p class="card-subtitle">現在のデータを上書きまたは全消去します。必要なデータは先にJSONバックアップを保存してください。</p>' +
      '<div class="form-actions">' +
      '<button type="button" class="btn btn-warning" id="btn-reload-sample">🔄 サンプルデータを再投入</button>' +
      '<button type="button" class="btn btn-danger" id="btn-reset-empty">🗑️ 全データを初期化（0件にする）</button>' +
      "</div>" +
      "</div>"

    var btnConnect = document.getElementById("btn-data-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectPcFolder)
    var btnReconnect = document.getElementById("btn-data-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectPcFolder)
    var btnDisconnect = document.getElementById("btn-data-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectPcFolder)

    document.getElementById("btn-export-json").addEventListener("click", function () {
      var blob = new Blob([exportStateJSON(appState)], { type: "application/json;charset=utf-8" })
      downloadBlob(blob, "formrun-daitai-backup-" + todayYMD().replace(/-/g, "") + ".json")
      showToast("JSONバックアップを出力しました。")
    })

    document.getElementById("input-import-json").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0]
      if (!file) return
      var reader = new FileReader()
      reader.onload = function () {
        var result = importStateJSON(String(reader.result || ""))
        if (!result.ok) {
          showToast(result.error)
          return
        }
        if (
          !window.confirm(
            "ファイル「" +
              file.name +
              "」の内容で現在のデータを上書き復元しますか？（問い合わせ " +
              result.state.inquiries.length +
              " 件・テンプレート " +
              result.state.templates.length +
              " 件）",
          )
        ) {
          return
        }
        appState = result.state
        ui.lastCreatedId = ""
        ui.editingTemplateId = ""
        ui.editingStaffId = ""
        ui.modal = null
        saveState(appState)
        showToast("JSONからデータを復元しました。")
        renderAll()
      }
      reader.readAsText(file)
      e.target.value = ""
    })

    document.getElementById("btn-export-csv").addEventListener("click", function () {
      var headers = [
        "受付番号",
        "ステータス",
        "優先度",
        "担当者",
        "返信期限",
        "件名",
        "顧客名",
        "会社名",
        "メールアドレス",
        "電話番号",
        "受付チャネル",
        "種別",
        "問い合わせ内容",
        "社内メモ",
        "登録日時",
        "更新日時",
      ]
      var csvEscape = function (v) {
        var s = String(v == null ? "" : v).replace(/"/g, '""')
        return '"' + s + '"'
      }
      var rows = [headers.map(csvEscape).join(",")]
      for (var i = 0; i < appState.inquiries.length; i++) {
        var q = appState.inquiries[i]
        rows.push(
          [
            q.id,
            statusLabel(q.status),
            priorityLabel(q.priority),
            getStaffName(q.assigneeId),
            q.dueDate,
            q.subject,
            q.customerName,
            q.company,
            q.email,
            q.phone,
            q.channel,
            q.category,
            q.body,
            q.memo,
            q.createdAt,
            q.updatedAt,
          ]
            .map(csvEscape)
            .join(","),
        )
      }
      var bom = "\uFEFF"
      var blob = new Blob([bom + rows.join("\r\n")], { type: "text/csv;charset=utf-8" })
      downloadBlob(blob, "formrun-daitai-inquiries-" + todayYMD().replace(/-/g, "") + ".csv")
      showToast("問い合わせ一覧をCSV出力しました（" + appState.inquiries.length + "件）。")
    })

    var formStaff = document.getElementById("form-staff")
    if (formStaff) {
      formStaff.addEventListener("submit", function (e) {
        e.preventDefault()
        var fd = new FormData(formStaff)
        var name = String(fd.get("name") || "").trim()
        var role = String(fd.get("role") || "").trim()
        if (!name) {
          showToast("担当者名を入力してください。")
          return
        }
        if (ui.editingStaffId) {
          var s = findStaff(ui.editingStaffId)
          if (s) {
            s.name = name
            s.role = role
          }
          ui.editingStaffId = ""
          saveState(appState)
          showToast("担当者「" + name + "」を更新しました。")
        } else {
          appState.staffs.push({
            id: "stf_" + Date.now(),
            name: name,
            role: role,
          })
          saveState(appState)
          showToast("担当者「" + name + "」を追加しました。")
        }
        renderDataTab()
      })
    }

    var btnCancelStaff = document.getElementById("btn-cancel-staff-edit")
    if (btnCancelStaff) {
      btnCancelStaff.addEventListener("click", function () {
        ui.editingStaffId = ""
        renderDataTab()
      })
    }

    root.querySelectorAll("[data-edit-staff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.editingStaffId = btn.getAttribute("data-edit-staff")
        renderDataTab()
      })
    })

    root.querySelectorAll("[data-del-staff]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-del-staff")
        var s = findStaff(id)
        if (!s) return
        if (
          !window.confirm(
            "担当者「" +
              s.name +
              "」を削除しますか？\nこの担当者が割り当てられている問い合わせは「未割当」になります。",
          )
        ) {
          return
        }
        appState.staffs = appState.staffs.filter(function (item) {
          return item.id !== id
        })
        appState.inquiries.forEach(function (inq) {
          if (inq.assigneeId === id) inq.assigneeId = ""
        })
        if (ui.filterAssignee === id) ui.filterAssignee = "all"
        if (ui.editingStaffId === id) ui.editingStaffId = ""
        saveState(appState)
        showToast("担当者「" + s.name + "」を削除しました。")
        renderDataTab()
      })
    })

    document.getElementById("btn-reload-sample").addEventListener("click", function () {
      if (
        !window.confirm(
          "現在のデータを上書きして、サンプルデータ（問い合わせ5件・返信テンプレ4件・担当者3名）を再投入しますか？",
        )
      ) {
        return
      }
      appState = createSampleState()
      ui.lastCreatedId = ""
      ui.editingTemplateId = ""
      ui.editingStaffId = ""
      ui.modal = null
      ui.filterKeyword = ""
      ui.filterStatus = "all"
      ui.filterAssignee = "all"
      ui.filterCategory = "all"
      ui.filterPriority = "all"
      saveState(appState)
      showToast("サンプルデータを再投入しました。")
      renderAll()
    })

    document.getElementById("btn-reset-empty").addEventListener("click", function () {
      if (
        !window.confirm(
          "すべての問い合わせ・返信テンプレート・担当者を削除して0件に初期化しますか？\nこの操作は取り消せません。",
        )
      ) {
        return
      }
      appState = createEmptyState()
      ui.lastCreatedId = ""
      ui.editingTemplateId = ""
      ui.editingStaffId = ""
      ui.modal = null
      ui.filterKeyword = ""
      ui.filterStatus = "all"
      ui.filterAssignee = "all"
      ui.filterCategory = "all"
      ui.filterPriority = "all"
      saveState(appState)
      showToast("全データを初期化しました（0件）。")
      renderAll()
    })
  }

  function downloadBlob(blob, filename) {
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

  function switchTab(tabId) {
    ui.activeTab = tabId
    document.querySelectorAll("#main-tabs .tab-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId)
    })
    var tabs = ["intake", "board", "templates", "data"]
    tabs.forEach(function (t) {
      var sec = document.getElementById("tab-" + t)
      if (sec) sec.classList.toggle("hidden", t !== tabId)
    })
    renderActiveTab()
  }

  function renderActiveTab() {
    if (ui.activeTab === "intake") renderIntakeTab()
    else if (ui.activeTab === "board") renderBoardTab()
    else if (ui.activeTab === "templates") renderTemplatesTab()
    else if (ui.activeTab === "data") renderDataTab()
  }

  function renderAll() {
    renderStorageBar()
    renderActiveTab()
    renderModal()
  }

  // Global event wiring
  function init() {
    document.querySelectorAll("#main-tabs .tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"))
      })
    })

    var modalRoot = document.getElementById("modal-root")
    if (modalRoot) {
      modalRoot.addEventListener("click", function (e) {
        if (e.target === modalRoot) {
          ui.modal = null
          renderModal()
        }
      })
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && ui.modal) {
        ui.modal = null
        renderModal()
      }
    })

    renderAll()

    loadPersistedDirHandle().then(function (saved) {
      if (!saved) return
      fsState.savedHandle = saved
      if (typeof saved.queryPermission === "function") {
        saved
          .queryPermission({ mode: "readwrite" })
          .then(function (perm) {
            if (perm === "granted") {
              return activateDirHandle(saved, true)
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
