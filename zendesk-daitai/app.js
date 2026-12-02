;(function () {
  "use strict"

  var STORAGE_KEY = "zendesk_daitai_state_v1"
  var DATA_FILE_NAME = "zendesk-daitai-data.json"
  var FS_DB_NAME = "zendesk_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var STATUS_LIST = ["未対応", "対応中", "顧客待ち", "解決済"]
  var PRIORITY_LIST = ["緊急", "高", "中", "低"]
  var CHANNEL_LIST = ["メール", "フォーム", "電話", "チャット"]

  var STATUS_COLORS = {
    未対応: "#b91c1c",
    対応中: "#0369a1",
    顧客待ち: "#b45309",
    解決済: "#15803d",
  }

  var STATUS_ORDER = {
    未対応: 0,
    対応中: 1,
    顧客待ち: 2,
    解決済: 3,
  }

  var PRIORITY_ORDER = {
    緊急: 0,
    高: 1,
    中: 2,
    低: 3,
  }

  var appState = null
  var currentTab = "list"
  var editingTicketId = null
  var editingMacroId = null
  var editingAgentId = null
  var toastTimer = null

  var filters = {
    search: "",
    status: "all",
    priority: "all",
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

  /* ---------- Utilities ---------- */

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function formatDateYMD(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate())
  }

  function offsetDateYMD(days) {
    var d = new Date()
    d.setDate(d.getDate() + days)
    return formatDateYMD(d)
  }

  function formatDateTimeNow() {
    var d = new Date()
    return (
      formatDateYMD(d) +
      " " +
      pad2(d.getHours()) +
      ":" +
      pad2(d.getMinutes()) +
      ":" +
      pad2(d.getSeconds())
    )
  }

  function formatTimeHMS(date) {
    return pad2(date.getHours()) + ":" + pad2(date.getMinutes()) + ":" + pad2(date.getSeconds())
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
    if (toastTimer) {
      window.clearTimeout(toastTimer)
    }
    toastTimer = window.setTimeout(function () {
      el.classList.add("hidden")
    }, 3400)
  }

  function isTicketOverdue(ticket) {
    if (!ticket || ticket.status === "解決済" || !ticket.slaDueDate) {
      return false
    }
    var today = formatDateYMD(new Date())
    return ticket.slaDueDate < today
  }

  function getStatusBadgeClass(status) {
    if (status === "未対応") return "badge-status-open"
    if (status === "対応中") return "badge-status-progress"
    if (status === "顧客待ち") return "badge-status-pending"
    return "badge-status-solved"
  }

  function getPriorityBadgeClass(priority) {
    if (priority === "緊急") return "badge-priority-urgent"
    if (priority === "高") return "badge-priority-high"
    if (priority === "中") return "badge-priority-mid"
    return "badge-priority-low"
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopyText(text)
      })
    }
    return Promise.resolve(fallbackCopyText(text))
  }

  function fallbackCopyText(text) {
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
  }

  function downloadBlob(content, mimeType, filename) {
    var blob = new Blob([content], { type: mimeType })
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

  /* ---------- Sample Data & Normalization ---------- */

  function createSampleData() {
    var now = formatDateTimeNow()
    return {
      version: 1,
      nextTicketSeq: 1007,
      nextMacroSeq: 5,
      nextAgentSeq: 4,
      tickets: [
        {
          id: "TKT-1001",
          subject: "請求書PDFの宛名変更と再発行のお願い",
          customerName: "佐藤 健一",
          company: "株式会社ネクスト物流",
          email: "k.sato@next-logistics.example.jp",
          channel: "メール",
          priority: "緊急",
          status: "未対応",
          assignee: "山田 彩香",
          slaDueDate: offsetDateYMD(-2),
          memo: "今月分の請求書（No.2026-0412）の宛名が旧社名のままになっています。経理締めの都合上、新社名「株式会社ネクスト物流ホールディングス」へ変更したPDFを至急再発行してほしいとのご要望。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "TKT-1002",
          subject: "SSOログイン時に「認証エラー403」が表示される",
          customerName: "高橋 美咲",
          company: "青葉クラウド株式会社",
          email: "m.takahashi@aoba-cloud.example.jp",
          channel: "チャット",
          priority: "高",
          status: "対応中",
          assignee: "鈴木 拓海",
          slaDueDate: offsetDateYMD(0),
          memo: "今朝9時頃からGoogle Workspace連携でのSSOログインに失敗。新規追加したメンバー3名のみ発生しているため、IdP側の属性マッピングとグループ権限を確認中。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "TKT-1003",
          subject: "プラン変更（月額→年額）の見積書と切替時期について",
          customerName: "伊藤 誠",
          company: "株式会社クラフトデザイン",
          email: "m.ito@craft-design.example.jp",
          channel: "フォーム",
          priority: "中",
          status: "顧客待ち",
          assignee: "山田 彩香",
          slaDueDate: offsetDateYMD(2),
          memo: "来月から20ユーザー分の年額プランへ切り替え検討中。見積書PDFを送付済みで、先方の社内稟議結果待ち。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "TKT-1004",
          subject: "CSVエクスポート時にExcelで文字化けが発生する",
          customerName: "渡辺 裕子",
          company: "みらい会計事務所",
          email: "y.watanabe@mirai-tax.example.jp",
          channel: "電話",
          priority: "高",
          status: "未対応",
          assignee: "鈴木 拓海",
          slaDueDate: offsetDateYMD(1),
          memo: "Excelで直接開いた際に顧客名の漢字が文字化けするとの入電。UTF-8 BOM対応状況の確認とExcel取り込み手順の案内が必要。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "TKT-1005",
          subject: "退職メンバーのアカウント削除と管理者権限の引き継ぎ手順",
          customerName: "中村 大輔",
          company: "株式会社サンライズ企画",
          email: "d.nakamura@sunrise-plan.example.jp",
          channel: "メール",
          priority: "低",
          status: "対応中",
          assignee: "田中 翔太",
          slaDueDate: offsetDateYMD(4),
          memo: "月末退職予定の管理者アカウントを停止し、後任者へ管理者権限を移管したい。手順書と引き継ぎチェックリストを送付予定。",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "TKT-1006",
          subject: "二段階認証のリセット依頼（スマートフォン機種変更）",
          customerName: "小林 真理",
          company: "株式会社ハーモニー工房",
          email: "m.kobayashi@harmony-works.example.jp",
          channel: "フォーム",
          priority: "中",
          status: "解決済",
          assignee: "田中 翔太",
          slaDueDate: offsetDateYMD(-1),
          memo: "本人確認完了後、管理画面から二段階認証をリセット済み。新端末での再登録とログイン成功を確認してクローズ。",
          createdAt: now,
          updatedAt: now,
        },
      ],
      macros: [
        {
          id: "MAC-001",
          title: "初回受付・確認中（一次返信）",
          category: "一次返信",
          body: "{{顧客名}} 様\n\nいつもお世話になっております。サポート担当の{{担当者}}です。\nお問い合わせいただきありがとうございます。\n\nご依頼いただいた「{{件名}}」について、ただいま担当部署にて状況を確認しております。\n確認が完了次第、{{SLA期限}}までにご連絡いたしますので、今しばらくお待ちくださいませ。",
        },
        {
          id: "MAC-002",
          title: "請求書再発行・宛名変更の完了案内",
          category: "請求・契約",
          body: "{{顧客名}} 様\n\nお待たせいたしました。ご依頼いただいた請求書の宛名修正および再発行が完了いたしました。\n本メールに修正版PDFを添付しておりますので、ご確認をお願いいたします。\n\nご不明点がございましたらお気軽にご返信ください。",
        },
        {
          id: "MAC-003",
          title: "CSV文字化け解消（Excel取り込み手順）",
          category: "技術サポート",
          body: "{{顧客名}} 様\n\nCSVファイルの文字化けについてご案内いたします。\nExcelで直接開くと文字コードの判定により文字化けする場合がございます。\n\n【対処手順】\n1. Excelの新規ブックを開き「データ」→「テキストまたはCSVから」を選択\n2. 対象CSVを選び、元のファイルに「65001: Unicode (UTF-8)」を指定して「読み込み」をクリック\n\n上記で解消しない場合は、ご利用環境（OS・Excelバージョン）をお知らせください。",
        },
        {
          id: "MAC-004",
          title: "解決確認・クローズのご案内",
          category: "クローズ",
          body: "{{顧客名}} 様\n\nその後、ご利用状況はいかがでしょうか。\n本件「{{件名}}」につきまして問題が解消しているようでしたら、いったん対応完了（解決済）とさせていただきます。\n\n追加のご質問がございましたら、いつでもご連絡くださいませ。",
        },
      ],
      agents: [
        {
          id: "AGT-001",
          name: "山田 彩香",
          area: "請求・契約・オンボーディング",
        },
        {
          id: "AGT-002",
          name: "鈴木 拓海",
          area: "技術サポート・SSO・API連携",
        },
        {
          id: "AGT-003",
          name: "田中 翔太",
          area: "アカウント管理・一般問い合わせ",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      nextTicketSeq: 1001,
      nextMacroSeq: 1,
      nextAgentSeq: 1,
      tickets: [],
      macros: [],
      agents: [],
    }
  }

  function extractMaxSeq(items, prefix, fallback) {
    var max = fallback - 1
    for (var i = 0; i < items.length; i++) {
      var id = String(items[i].id || "")
      if (id.indexOf(prefix) === 0) {
        var num = parseInt(id.slice(prefix.length), 10)
        if (!isNaN(num) && num > max) {
          max = num
        }
      }
    }
    return max + 1
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return null
    }
    if (!Array.isArray(raw.tickets) || !Array.isArray(raw.macros) || !Array.isArray(raw.agents)) {
      return null
    }

    var now = formatDateTimeNow()
    var tickets = raw.tickets.map(function (t, idx) {
      var status = STATUS_LIST.indexOf(t.status) >= 0 ? t.status : "未対応"
      var priority = PRIORITY_LIST.indexOf(t.priority) >= 0 ? t.priority : "中"
      var channel = CHANNEL_LIST.indexOf(t.channel) >= 0 ? t.channel : "メール"
      return {
        id: String(t.id || "TKT-" + (1001 + idx)),
        subject: String(t.subject || "（件名なし）"),
        customerName: String(t.customerName || "（顧客名なし）"),
        company: String(t.company || ""),
        email: String(t.email || ""),
        channel: channel,
        priority: priority,
        status: status,
        assignee: String(t.assignee || ""),
        slaDueDate: String(t.slaDueDate || ""),
        memo: String(t.memo || ""),
        createdAt: String(t.createdAt || now),
        updatedAt: String(t.updatedAt || now),
      }
    })

    var macros = raw.macros.map(function (m, idx) {
      return {
        id: String(m.id || "MAC-" + String(idx + 1).padStart(3, "0")),
        title: String(m.title || "（無題マクロ）"),
        category: String(m.category || "一般"),
        body: String(m.body || ""),
      }
    })

    var agents = raw.agents.map(function (a, idx) {
      return {
        id: String(a.id || "AGT-" + String(idx + 1).padStart(3, "0")),
        name: String(a.name || "担当者" + (idx + 1)),
        area: String(a.area || ""),
      }
    })

    var nextTicketSeq = Math.max(
      Number(raw.nextTicketSeq) || 1001,
      extractMaxSeq(tickets, "TKT-", 1001),
    )
    var nextMacroSeq = Math.max(Number(raw.nextMacroSeq) || 1, extractMaxSeq(macros, "MAC-", 1))
    var nextAgentSeq = Math.max(Number(raw.nextAgentSeq) || 1, extractMaxSeq(agents, "AGT-", 1))

    return {
      version: 1,
      nextTicketSeq: nextTicketSeq,
      nextMacroSeq: nextMacroSeq,
      nextAgentSeq: nextAgentSeq,
      tickets: tickets,
      macros: macros,
      agents: agents,
    }
  }

  function exportStateJSON(state) {
    return JSON.stringify(state, null, 2)
  }

  function importStateJSON(jsonText) {
    try {
      var parsed = JSON.parse(jsonText)
      var normalized = normalizeState(parsed)
      if (!normalized) {
        return {
          ok: false,
          error: "JSONの形式が正しくありません（tickets / macros / agents が必要です）。",
        }
      }
      return { ok: true, state: normalized }
    } catch (e) {
      return { ok: false, error: "JSONファイルの解析に失敗しました。" }
    }
  }

  function loadInitialState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        var imported = importStateJSON(raw)
        if (imported.ok) {
          return imported.state
        }
      }
    } catch (e) {
      // localStorage unavailable or corrupted
    }
    var sample = createSampleData()
    try {
      window.localStorage.setItem(STORAGE_KEY, exportStateJSON(sample))
    } catch (e) {
      // noop
    }
    return sample
  }

  function saveState() {
    var jsonText = exportStateJSON(appState)
    try {
      window.localStorage.setItem(STORAGE_KEY, jsonText)
    } catch (e) {
      // noop
    }
    if (fsState.dirHandle) {
      queueWriteToPcFolder(jsonText)
    }
  }

  /* ---------- File System Access API (PC Folder Auto-Save) ---------- */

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
          if (currentTab === "data") {
            renderDataPanel()
          }
        })
        .catch(function (err) {
          fsState.error = "フォルダへの自動保存に失敗しました（再接続してください）"
          fsState.dirHandle = null
          renderStorageBar()
          if (currentTab === "data") {
            renderDataPanel()
          }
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
                  "「OK」：既存のデータを読み込んで続ける\n" +
                  "「キャンセル」：現在の画面データで上書き保存する",
              )
          if (shouldLoad) {
            appState = imported.state
            editingTicketId = null
            editingMacroId = null
            editingAgentId = null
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
            showToast("フォルダ「" + fsState.folderName + "」を接続し、自動保存を開始しました。")
            renderStorageBar()
            if (currentTab === "data") {
              renderDataPanel()
            }
          }
        })
      })
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に未対応です。Chrome / Edgeをご利用ください。")
      return
    }
    window
      .showDirectoryPicker({ mode: "readwrite" })
      .then(function (handle) {
        return activateDirHandle(handle, false)
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダの選択を完了できませんでした。")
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
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    persistDirHandle(null).then(function () {
      renderStorageBar()
      if (currentTab === "data") {
        renderDataPanel()
      }
      showToast("PCフォルダ接続を解除しました（以降はブラウザ内localStorageに保存されます）。")
    })
  }

  function initPersistedFolder() {
    loadPersistedDirHandle().then(function (handle) {
      if (!handle) {
        renderStorageBar()
        return
      }
      fsState.savedHandle = handle
      fsState.folderName = handle.name || "前回フォルダ"
      if (typeof handle.queryPermission === "function") {
        handle
          .queryPermission({ mode: "readwrite" })
          .then(function (perm) {
            if (perm === "granted") {
              return activateDirHandle(handle, true)
            }
            renderStorageBar()
            if (currentTab === "data") {
              renderDataPanel()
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

  /* ---------- Storage Bar ---------- */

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
        " / " +
        DATA_FILE_NAME +
        "」" +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-fs-action="connect">フォルダ変更</button>' +
        '<button type="button" class="btn btn-sm" data-fs-action="disconnect">接続解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "⚠️ <strong>前回の保存フォルダ「" +
        escapeHtml(fsState.folderName) +
        "」が未接続です：</strong>再接続すると自動保存が再開されます（現在はブラウザ内保存）。"
      actionsHtml =
        '<button type="button" class="btn btn-warning btn-sm" data-fs-action="reconnect">🔄 フォルダに再接続</button>' +
        '<button type="button" class="btn btn-sm" data-fs-action="disconnect">解除</button>'
    } else if (fsState.supported) {
      statusHtml =
        "💾 <strong>保存先：ブラウザ内（localStorage）</strong>" +
        (fsState.error
          ? " — " + escapeHtml(fsState.error)
          : " — PCフォルダ自動保存にも対応（Chrome / Edge）")
      actionsHtml =
        '<button type="button" class="btn btn-secondary btn-sm" data-fs-action="connect">📁 PCフォルダ自動保存を設定</button>'
    } else {
      statusHtml =
        "💾 <strong>保存先：ブラウザ内（localStorage）</strong> — このブラウザはフォルダ自動保存に未対応のため、定期的なJSONバックアップを推奨します。"
      actionsHtml = ""
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status-text">' +
      statusHtml +
      "</div>" +
      (actionsHtml ? '<div class="storage-actions">' + actionsHtml + "</div>" : "") +
      "</div>"
  }

  /* ---------- Tab Switching ---------- */

  function switchTab(tabName) {
    currentTab = tabName
    var buttons = document.querySelectorAll("#main-tabs .tab-btn")
    for (var i = 0; i < buttons.length; i++) {
      var isActive = buttons[i].getAttribute("data-tab") === tabName
      buttons[i].classList.toggle("active", isActive)
      buttons[i].setAttribute("aria-selected", isActive ? "true" : "false")
    }
    var panels = document.querySelectorAll(".tab-panel")
    for (var j = 0; j < panels.length; j++) {
      var isPanelActive = panels[j].getAttribute("data-panel") === tabName
      panels[j].classList.toggle("hidden", !isPanelActive)
    }

    if (tabName === "list") {
      renderListPanel()
    } else if (tabName === "form") {
      renderFormPanel()
    } else if (tabName === "master") {
      renderMasterPanel()
    } else if (tabName === "data") {
      renderDataPanel()
    }
  }

  /* ---------- Tab 1: Ticket List & SLA Monitor ---------- */

  function getFilteredSortedTickets() {
    var q = filters.search.trim().toLowerCase()
    var list = appState.tickets.filter(function (t) {
      if (filters.status !== "all" && t.status !== filters.status) return false
      if (filters.priority !== "all" && t.priority !== filters.priority) return false
      if (q) {
        var hay = [
          t.id,
          t.subject,
          t.customerName,
          t.company,
          t.email,
          t.assignee,
          t.channel,
          t.memo,
        ]
          .join(" ")
          .toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })

    list.sort(function (a, b) {
      var aSolved = a.status === "解決済" ? 1 : 0
      var bSolved = b.status === "解決済" ? 1 : 0
      if (aSolved !== bSolved) return aSolved - bSolved

      var aOver = isTicketOverdue(a) ? 0 : 1
      var bOver = isTicketOverdue(b) ? 0 : 1
      if (aOver !== bOver) return aOver - bOver

      var aPri = PRIORITY_ORDER[a.priority] !== undefined ? PRIORITY_ORDER[a.priority] : 9
      var bPri = PRIORITY_ORDER[b.priority] !== undefined ? PRIORITY_ORDER[b.priority] : 9
      if (aPri !== bPri) return aPri - bPri

      var aDue = a.slaDueDate || "9999-12-31"
      var bDue = b.slaDueDate || "9999-12-31"
      if (aDue !== bDue) return aDue < bDue ? -1 : 1

      var aSt = STATUS_ORDER[a.status] !== undefined ? STATUS_ORDER[a.status] : 9
      var bSt = STATUS_ORDER[b.status] !== undefined ? STATUS_ORDER[b.status] : 9
      return aSt - bSt
    })

    return list
  }

  function buildKpiHtml() {
    var total = appState.tickets.length
    var openCount = 0
    var activeCount = 0
    var overdueCount = 0

    for (var i = 0; i < appState.tickets.length; i++) {
      var t = appState.tickets[i]
      if (t.status === "未対応") openCount++
      if (t.status === "対応中" || t.status === "顧客待ち") activeCount++
      if (isTicketOverdue(t)) overdueCount++
    }

    return (
      '<div class="kpi-grid">' +
      '<div class="kpi-card">' +
      '<div class="kpi-label">総チケット数</div>' +
      '<div class="kpi-value">' +
      total +
      " 件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">未対応</div>' +
      '<div class="kpi-value ' +
      (openCount > 0 ? "is-warning" : "") +
      '">' +
      openCount +
      " 件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">対応中 / 顧客待ち</div>' +
      '<div class="kpi-value is-primary">' +
      activeCount +
      " 件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">SLA期限超過</div>' +
      '<div class="kpi-value ' +
      (overdueCount > 0 ? "is-danger" : "") +
      '">' +
      overdueCount +
      " 件</div>" +
      "</div>" +
      "</div>"
    )
  }

  function buildStatusChipsHtml() {
    var counts = { all: appState.tickets.length }
    for (var i = 0; i < STATUS_LIST.length; i++) {
      counts[STATUS_LIST[i]] = 0
    }
    for (var j = 0; j < appState.tickets.length; j++) {
      var st = appState.tickets[j].status
      if (counts[st] !== undefined) counts[st]++
    }

    var html =
      '<button type="button" class="chip-btn ' +
      (filters.status === "all" ? "active" : "") +
      '" data-chip-status="all">すべて（' +
      counts.all +
      "）</button>"

    for (var k = 0; k < STATUS_LIST.length; k++) {
      var name = STATUS_LIST[k]
      html +=
        '<button type="button" class="chip-btn ' +
        (filters.status === name ? "active" : "") +
        '" data-chip-status="' +
        escapeHtml(name) +
        '">' +
        '<span class="chip-dot" style="background:' +
        STATUS_COLORS[name] +
        '"></span>' +
        escapeHtml(name) +
        "（" +
        counts[name] +
        "）</button>"
    }
    return html
  }

  function buildTicketCardsHtml() {
    if (appState.tickets.length === 0) {
      return (
        '<div class="empty-state">' +
        "<p>チケットがまだ登録されていません。</p>" +
        '<div class="btn-row" style="justify-content:center;">' +
        '<button type="button" class="btn btn-primary" data-list-action="go-new">➕ 最初のチケットを登録する</button>' +
        '<button type="button" class="btn" data-list-action="seed-sample">📦 サンプルデータを再投入</button>' +
        "</div>" +
        "</div>"
      )
    }

    var filtered = getFilteredSortedTickets()
    if (filtered.length === 0) {
      return (
        '<div class="empty-state">' +
        "<p>検索・絞り込み条件に一致するチケットがありません。</p>" +
        '<button type="button" class="btn" data-list-action="reset-filters">絞り込み条件をリセット</button>' +
        "</div>"
      )
    }

    var html = '<div class="record-list">'
    for (var i = 0; i < filtered.length; i++) {
      var t = filtered[i]
      var overdue = isTicketOverdue(t)
      var borderColor = overdue ? "#b91c1c" : STATUS_COLORS[t.status] || "#0f766e"
      var customerDisplay = t.company ? t.customerName + "（" + t.company + "）" : t.customerName

      var statusOptions = STATUS_LIST.map(function (st) {
        return (
          '<option value="' +
          escapeHtml(st) +
          '"' +
          (t.status === st ? " selected" : "") +
          ">" +
          escapeHtml(st) +
          "</option>"
        )
      }).join("")

      html +=
        '<article class="record-card ' +
        (overdue ? "is-overdue-card" : "") +
        '" style="border-left-color:' +
        borderColor +
        '">' +
        '<div class="record-top">' +
        '<div class="record-title-wrap">' +
        '<div class="record-id">' +
        escapeHtml(t.id) +
        "</div>" +
        '<h3 class="record-title">' +
        escapeHtml(t.subject) +
        "</h3>" +
        "</div>" +
        '<div class="record-badges">' +
        (overdue ? '<span class="badge badge-sla-overdue">⚠️ SLA期限超過</span>' : "") +
        '<span class="badge ' +
        getStatusBadgeClass(t.status) +
        '">' +
        escapeHtml(t.status) +
        "</span>" +
        '<span class="badge ' +
        getPriorityBadgeClass(t.priority) +
        '">優先度：' +
        escapeHtml(t.priority) +
        "</span>" +
        '<span class="badge badge-channel">' +
        escapeHtml(t.channel) +
        "</span>" +
        "</div>" +
        "</div>" +
        '<div class="record-meta">' +
        '<div class="meta-item">' +
        '<span class="meta-label">顧客名 / 会社名</span>' +
        '<span class="meta-value">' +
        escapeHtml(customerDisplay) +
        "</span>" +
        "</div>" +
        '<div class="meta-item">' +
        '<span class="meta-label">担当者</span>' +
        '<span class="meta-value">' +
        escapeHtml(t.assignee || "未割当") +
        "</span>" +
        "</div>" +
        '<div class="meta-item">' +
        '<span class="meta-label">SLA返信期限日</span>' +
        '<span class="meta-value ' +
        (overdue ? "is-overdue" : "") +
        '">' +
        escapeHtml(t.slaDueDate || "未設定") +
        (overdue ? "（期限超過）" : "") +
        "</span>" +
        "</div>" +
        '<div class="meta-item">' +
        '<span class="meta-label">メールアドレス</span>' +
        '<span class="meta-value">' +
        escapeHtml(t.email || "—") +
        "</span>" +
        "</div>" +
        "</div>" +
        (t.memo ? '<div class="record-memo">' + escapeHtml(t.memo) + "</div>" : "") +
        '<div class="record-footer">' +
        '<div class="quick-status-wrap">' +
        '<label class="field-label" for="qs-' +
        escapeHtml(t.id) +
        '">ステータス変更：</label>' +
        '<select id="qs-' +
        escapeHtml(t.id) +
        '" class="quick-status-select" data-action="quick-status" data-id="' +
        escapeHtml(t.id) +
        '">' +
        statusOptions +
        "</select>" +
        "</div>" +
        '<div class="btn-row">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-ticket" data-id="' +
        escapeHtml(t.id) +
        '">✏️ 編集</button>' +
        '<button type="button" class="btn btn-danger btn-sm" data-action="delete-ticket" data-id="' +
        escapeHtml(t.id) +
        '">🗑️ 削除</button>' +
        "</div>" +
        "</div>" +
        "</article>"
    }
    html += "</div>"
    return html
  }

  function updateListDynamicParts() {
    var kpiWrap = document.getElementById("list-kpi-wrap")
    var chipsWrap = document.getElementById("list-chips-wrap")
    var cardsWrap = document.getElementById("list-cards-wrap")
    if (kpiWrap) kpiWrap.innerHTML = buildKpiHtml()
    if (chipsWrap) chipsWrap.innerHTML = buildStatusChipsHtml()
    if (cardsWrap) cardsWrap.innerHTML = buildTicketCardsHtml()
  }

  function renderListPanel() {
    var panel = document.getElementById("panel-list")
    if (!panel) return

    var statusOpts =
      '<option value="all"' +
      (filters.status === "all" ? " selected" : "") +
      ">すべて</option>" +
      STATUS_LIST.map(function (st) {
        return (
          '<option value="' +
          escapeHtml(st) +
          '"' +
          (filters.status === st ? " selected" : "") +
          ">" +
          escapeHtml(st) +
          "</option>"
        )
      }).join("")

    var priorityOpts =
      '<option value="all"' +
      (filters.priority === "all" ? " selected" : "") +
      ">すべて</option>" +
      PRIORITY_LIST.map(function (p) {
        return (
          '<option value="' +
          escapeHtml(p) +
          '"' +
          (filters.priority === p ? " selected" : "") +
          ">" +
          escapeHtml(p) +
          "</option>"
        )
      }).join("")

    panel.innerHTML =
      '<div id="list-kpi-wrap">' +
      buildKpiHtml() +
      "</div>" +
      '<div class="card">' +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-search">キーワード検索</label>' +
      '<input type="text" id="filter-search" placeholder="件名・顧客名・会社名・担当者・IDで検索" value="' +
      escapeHtml(filters.search) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-status">ステータス</label>' +
      '<select id="filter-status">' +
      statusOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-priority">優先度</label>' +
      '<select id="filter-priority">' +
      priorityOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<button type="button" id="btn-reset-filters" class="btn">条件クリア</button>' +
      "</div>" +
      "</div>" +
      '<div id="list-chips-wrap" class="status-chips">' +
      buildStatusChipsHtml() +
      "</div>" +
      "</div>" +
      '<div id="list-cards-wrap">' +
      buildTicketCardsHtml() +
      "</div>"
  }

  /* ---------- Tab 2: Ticket Create / Edit Form ---------- */

  function renderFormPanel() {
    var panel = document.getElementById("panel-form")
    if (!panel) return

    var editing = null
    if (editingTicketId) {
      editing = appState.tickets.find(function (t) {
        return t.id === editingTicketId
      })
      if (!editing) {
        editingTicketId = null
      }
    }

    var values = editing || {
      id: "",
      subject: "",
      customerName: "",
      company: "",
      email: "",
      channel: "メール",
      priority: "中",
      status: "未対応",
      assignee: appState.agents.length > 0 ? appState.agents[0].name : "",
      slaDueDate: offsetDateYMD(1),
      memo: "",
    }

    var channelOpts = CHANNEL_LIST.map(function (ch) {
      return (
        '<option value="' +
        escapeHtml(ch) +
        '"' +
        (values.channel === ch ? " selected" : "") +
        ">" +
        escapeHtml(ch) +
        "</option>"
      )
    }).join("")

    var priorityOpts = PRIORITY_LIST.map(function (p) {
      return (
        '<option value="' +
        escapeHtml(p) +
        '"' +
        (values.priority === p ? " selected" : "") +
        ">" +
        escapeHtml(p) +
        "</option>"
      )
    }).join("")

    var statusOpts = STATUS_LIST.map(function (st) {
      return (
        '<option value="' +
        escapeHtml(st) +
        '"' +
        (values.status === st ? " selected" : "") +
        ">" +
        escapeHtml(st) +
        "</option>"
      )
    }).join("")

    var agentNames = appState.agents.map(function (a) {
      return a.name
    })
    var assigneeOpts =
      '<option value=""' +
      (!values.assignee ? " selected" : "") +
      ">未割当</option>" +
      agentNames
        .map(function (name) {
          return (
            '<option value="' +
            escapeHtml(name) +
            '"' +
            (values.assignee === name ? " selected" : "") +
            ">" +
            escapeHtml(name) +
            "</option>"
          )
        })
        .join("")

    if (values.assignee && agentNames.indexOf(values.assignee) === -1) {
      assigneeOpts +=
        '<option value="' +
        escapeHtml(values.assignee) +
        '" selected>' +
        escapeHtml(values.assignee) +
        "（マスタ外）</option>"
    }

    var bannerHtml = editing
      ? '<div class="edit-banner">' +
        "<span>✏️ チケット編集中：<strong>" +
        escapeHtml(editing.id) +
        "</strong>（" +
        escapeHtml(editing.subject) +
        "）</span>" +
        '<button type="button" id="btn-cancel-ticket-edit" class="btn btn-sm">新規登録モードに戻る</button>' +
        "</div>"
      : ""

    panel.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (editing ? "✏️ チケットを編集" : "➕ 新規チケットを登録") +
      "</h2>" +
      '<p class="card-subtitle">問い合わせ内容とSLA返信期限を登録すると、一覧ボードに即時反映されます。</p>' +
      "</div>" +
      "</div>" +
      bannerHtml +
      '<form id="ticket-form" novalidate>' +
      '<div class="form-grid">' +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="tf-subject">件名<span class="req">*</span></label>' +
      '<input type="text" id="tf-subject" name="subject" required placeholder="例：請求書PDFの宛名変更のお願い" value="' +
      escapeHtml(values.subject) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tf-customerName">顧客名<span class="req">*</span></label>' +
      '<input type="text" id="tf-customerName" name="customerName" required placeholder="例：佐藤 健一" value="' +
      escapeHtml(values.customerName) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tf-company">会社名</label>' +
      '<input type="text" id="tf-company" name="company" placeholder="例：株式会社ネクスト物流" value="' +
      escapeHtml(values.company) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tf-email">メールアドレス</label>' +
      '<input type="email" id="tf-email" name="email" placeholder="example@company.co.jp" value="' +
      escapeHtml(values.email) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tf-channel">チャネル</label>' +
      '<select id="tf-channel" name="channel">' +
      channelOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tf-priority">優先度</label>' +
      '<select id="tf-priority" name="priority">' +
      priorityOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tf-status">ステータス</label>' +
      '<select id="tf-status" name="status">' +
      statusOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tf-assignee">担当者</label>' +
      '<select id="tf-assignee" name="assignee">' +
      assigneeOpts +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tf-slaDueDate">SLA返信期限日</label>' +
      '<input type="date" id="tf-slaDueDate" name="slaDueDate" value="' +
      escapeHtml(values.slaDueDate) +
      '" />' +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="tf-memo">問い合わせ内容・対応メモ</label>' +
      '<textarea id="tf-memo" name="memo" rows="5" placeholder="お客様からの問い合わせ内容や対応履歴・申し送り事項を入力してください">' +
      escapeHtml(values.memo) +
      "</textarea>" +
      "</div>" +
      "</div>" +
      '<div class="btn-row" style="margin-top:16px;">' +
      '<button type="submit" class="btn btn-primary">' +
      (editing ? "💾 変更を保存する" : "➕ チケットを登録する") +
      "</button>" +
      '<button type="button" id="btn-reset-ticket-form" class="btn">' +
      (editing ? "編集をキャンセル" : "入力をクリア") +
      "</button>" +
      "</div>" +
      "</form>" +
      "</div>"
  }

  /* ---------- Tab 3: Macros & Agents Master ---------- */

  function renderMasterPanel() {
    var panel = document.getElementById("panel-master")
    if (!panel) return

    var editingMacro = editingMacroId
      ? appState.macros.find(function (m) {
          return m.id === editingMacroId
        })
      : null
    if (editingMacroId && !editingMacro) editingMacroId = null

    var editingAgent = editingAgentId
      ? appState.agents.find(function (a) {
          return a.id === editingAgentId
        })
      : null
    if (editingAgentId && !editingAgent) editingAgentId = null

    /* Macros list */
    var macrosListHtml = ""
    if (appState.macros.length === 0) {
      macrosListHtml =
        '<div class="empty-state" style="padding:20px 12px;margin-bottom:12px;">' +
        '<p style="margin:0;">返信マクロが登録されていません。下のフォームから追加できます。</p>' +
        "</div>"
    } else {
      macrosListHtml = '<div class="master-list">'
      for (var i = 0; i < appState.macros.length; i++) {
        var m = appState.macros[i]
        macrosListHtml +=
          '<div class="master-item">' +
          '<div class="master-item-row">' +
          '<div class="master-info">' +
          '<span class="badge badge-category">' +
          escapeHtml(m.category || "一般") +
          "</span>" +
          '<span class="master-name">' +
          escapeHtml(m.title) +
          "</span>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="copy-macro" data-id="' +
          escapeHtml(m.id) +
          '">📋 1クリックコピー</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-macro" data-id="' +
          escapeHtml(m.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-action="delete-macro" data-id="' +
          escapeHtml(m.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>" +
          '<div class="macro-body-preview">' +
          escapeHtml(m.body) +
          "</div>" +
          "</div>"
      }
      macrosListHtml += "</div>"
    }

    /* Agents list */
    var agentsListHtml = ""
    if (appState.agents.length === 0) {
      agentsListHtml =
        '<div class="empty-state" style="padding:20px 12px;margin-bottom:12px;">' +
        '<p style="margin:0;">担当者が登録されていません。下のフォームから追加できます。</p>' +
        "</div>"
    } else {
      agentsListHtml = '<div class="master-list">'
      for (var j = 0; j < appState.agents.length; j++) {
        var a = appState.agents[j]
        var assignedCount = appState.tickets.filter(function (t) {
          return t.assignee === a.name && t.status !== "解決済"
        }).length
        agentsListHtml +=
          '<div class="master-item">' +
          '<div class="master-item-row">' +
          '<div class="master-info">' +
          '<span class="master-name">' +
          escapeHtml(a.name) +
          "</span>" +
          '<span class="badge badge-channel">未解決 ' +
          assignedCount +
          "件</span>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-agent" data-id="' +
          escapeHtml(a.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-action="delete-agent" data-id="' +
          escapeHtml(a.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>" +
          '<div class="master-desc">担当領域：' +
          escapeHtml(a.area || "未設定") +
          "</div>" +
          "</div>"
      }
      agentsListHtml += "</div>"
    }

    panel.innerHTML =
      '<div class="master-grid">' +
      /* Left: Macros */
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">📝 返信マクロ・FAQテンプレート</h2>' +
      '<p class="card-subtitle">よく使う返信文を登録し、1クリックでコピーできます（{{顧客名}}等の変数利用可）。</p>' +
      "</div>" +
      "</div>" +
      macrosListHtml +
      '<form id="macro-form" class="master-form" novalidate>' +
      '<h3 class="master-form-title">' +
      (editingMacro
        ? "✏️ マクロ編集中：" + escapeHtml(editingMacro.title)
        : "➕ 返信マクロを追加") +
      "</h3>" +
      '<div class="field-group">' +
      '<label class="field-label" for="mf-title">タイトル<span class="req">*</span></label>' +
      '<input type="text" id="mf-title" name="title" required placeholder="例：初回受付・確認中（一次返信）" value="' +
      escapeHtml(editingMacro ? editingMacro.title : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="mf-category">カテゴリ</label>' +
      '<input type="text" id="mf-category" name="category" placeholder="例：一次返信、請求・契約、技術サポート" value="' +
      escapeHtml(editingMacro ? editingMacro.category : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="mf-body">本文<span class="req">*</span></label>' +
      '<textarea id="mf-body" name="body" rows="5" required placeholder="{{顧客名}} 様&#10;お問い合わせいただきありがとうございます。">' +
      escapeHtml(editingMacro ? editingMacro.body : "") +
      "</textarea>" +
      '<span class="field-hint">変数例：{{顧客名}} {{件名}} {{担当者}} {{SLA期限}}</span>' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editingMacro ? "💾 マクロを更新" : "➕ マクロを追加") +
      "</button>" +
      (editingMacro
        ? '<button type="button" id="btn-cancel-macro-edit" class="btn btn-sm">編集をキャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      /* Right: Agents */
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">👥 担当者マスタ</h2>' +
      '<p class="card-subtitle">チケット登録・編集画面の「担当者」プルダウンに即時反映されます。</p>' +
      "</div>" +
      "</div>" +
      agentsListHtml +
      '<form id="agent-form" class="master-form" novalidate>' +
      '<h3 class="master-form-title">' +
      (editingAgent ? "✏️ 担当者編集中：" + escapeHtml(editingAgent.name) : "➕ 担当者を追加") +
      "</h3>" +
      '<div class="field-group">' +
      '<label class="field-label" for="af-name">担当者名<span class="req">*</span></label>' +
      '<input type="text" id="af-name" name="name" required placeholder="例：山田 彩香" value="' +
      escapeHtml(editingAgent ? editingAgent.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="af-area">担当領域</label>' +
      '<input type="text" id="af-area" name="area" placeholder="例：技術サポート・SSO・API連携" value="' +
      escapeHtml(editingAgent ? editingAgent.area : "") +
      '" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editingAgent ? "💾 担当者を更新" : "➕ 担当者を追加") +
      "</button>" +
      (editingAgent
        ? '<button type="button" id="btn-cancel-agent-edit" class="btn btn-sm">編集をキャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"
  }

  /* ---------- Tab 4: Data Management ---------- */

  function renderDataPanel() {
    var panel = document.getElementById("panel-data")
    if (!panel) return

    var fsDesc = ""
    var fsBtns = ""
    if (fsState.dirHandle) {
      fsDesc =
        "現在、フォルダ「" +
        escapeHtml(fsState.folderName) +
        "」内の <code>" +
        DATA_FILE_NAME +
        "</code> へ自動保存しています。" +
        (fsState.lastSavedAt ? "（最終保存：" + escapeHtml(fsState.lastSavedAt) + "）" : "")
      fsBtns =
        '<button type="button" class="btn btn-secondary btn-sm" data-fs-action="connect">📁 フォルダを変更</button>' +
        '<button type="button" class="btn btn-sm" data-fs-action="disconnect">🔌 接続を解除</button>'
    } else if (fsState.savedHandle) {
      fsDesc =
        "前回のフォルダ「" +
        escapeHtml(fsState.folderName) +
        "」への再接続待ちです。再接続すると自動保存が再開されます。"
      fsBtns =
        '<button type="button" class="btn btn-warning btn-sm" data-fs-action="reconnect">🔄 フォルダに再接続</button>' +
        '<button type="button" class="btn btn-sm" data-fs-action="connect">📁 別フォルダを選択</button>' +
        '<button type="button" class="btn btn-sm" data-fs-action="disconnect">解除</button>'
    } else if (fsState.supported) {
      fsDesc =
        "PC版 Chrome / Edge では、ローカルフォルダを指定すると変更のたびに <code>" +
        DATA_FILE_NAME +
        "</code> へ自動保存されます。未接続時はブラウザ内（localStorage）に保存されます。"
      fsBtns =
        '<button type="button" class="btn btn-primary btn-sm" data-fs-action="connect">📁 保存先フォルダを選択</button>'
    } else {
      fsDesc =
        "現在お使いのブラウザは File System Access API に未対応のため、ブラウザ内（localStorage）のみで自動保存されています。消去対策として下のJSONバックアップをご利用ください。"
      fsBtns = ""
    }

    panel.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">⚙️ データ管理・バックアップ</h2>' +
      '<p class="card-subtitle">現在の登録件数：チケット ' +
      appState.tickets.length +
      "件 ／ 返信マクロ " +
      appState.macros.length +
      "件 ／ 担当者 " +
      appState.agents.length +
      "名</p>" +
      "</div>" +
      "</div>" +
      '<div class="data-grid">' +
      /* Box 1: PC Folder Auto-Save */
      '<div class="data-box">' +
      "<h3>📁 PCフォルダ自動保存（Chrome / Edge）</h3>" +
      "<p>" +
      fsDesc +
      "</p>" +
      (fsBtns ? '<div class="btn-row">' + fsBtns + "</div>" : "") +
      "</div>" +
      /* Box 2: CSV Export */
      '<div class="data-box">' +
      "<h3>📊 CSVエクスポート（UTF-8 BOM付き）</h3>" +
      "<p>チケット一覧をExcelで文字化けせずにそのまま開けるUTF-8 BOM付きCSV形式でダウンロードします。</p>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-export-csv" class="btn btn-primary btn-sm">📊 チケット一覧をCSV出力</button>' +
      "</div>" +
      "</div>" +
      /* Box 3: JSON Export & Import */
      '<div class="data-box">' +
      "<h3>💾 JSONバックアップ出力・復元</h3>" +
      "<p>チケット・返信マクロ・担当者の全データをJSONファイルとして保存・復元できます。他メンバーへのデータ受け渡しにも使えます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-export-json" class="btn btn-secondary btn-sm">💾 JSONバックアップを保存</button>' +
      "</div>" +
      '<div class="field-group" style="margin-top:4px;">' +
      '<label class="field-label" for="input-import-json">JSONファイルから復元（上書き）</label>' +
      '<input type="file" id="input-import-json" accept=".json,application/json" />' +
      "</div>" +
      "</div>" +
      /* Box 4: Danger Zone */
      '<div class="data-box danger-zone">' +
      "<h3>⚠️ サンプル再投入・データ初期化</h3>" +
      "<p>動作テストをやり直したい場合や、本番入力を始める前にデモデータを一括クリアしたい場合に使用します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-seed-sample" class="btn btn-warning btn-sm">📦 サンプルデータを再投入</button>' +
      '<button type="button" id="btn-clear-all" class="btn btn-danger btn-sm">🗑️ 全データを初期化</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>"
  }

  /* ---------- Actions ---------- */

  function handleExportCsv() {
    var headers = [
      "チケットID",
      "件名",
      "顧客名",
      "会社名",
      "メールアドレス",
      "チャネル",
      "優先度",
      "ステータス",
      "担当者",
      "SLA返信期限日",
      "SLA期限超過",
      "問い合わせ内容・対応メモ",
      "作成日時",
      "更新日時",
    ]

    function csvCell(val) {
      var s = val === null || val === undefined ? "" : String(val)
      return '"' + s.replace(/"/g, '""') + '"'
    }

    var rows = [headers.map(csvCell).join(",")]
    for (var i = 0; i < appState.tickets.length; i++) {
      var t = appState.tickets[i]
      rows.push(
        [
          t.id,
          t.subject,
          t.customerName,
          t.company,
          t.email,
          t.channel,
          t.priority,
          t.status,
          t.assignee || "未割当",
          t.slaDueDate,
          isTicketOverdue(t) ? "超過" : "",
          t.memo,
          t.createdAt,
          t.updatedAt,
        ]
          .map(csvCell)
          .join(","),
      )
    }

    var bom = "\uFEFF"
    var filename = "zendesk-tickets-" + formatDateYMD(new Date()).replace(/-/g, "") + ".csv"
    downloadBlob(bom + rows.join("\r\n"), "text/csv;charset=utf-8;", filename)
    showToast("CSVファイル（" + appState.tickets.length + "件）を出力しました。")
  }

  function handleExportJson() {
    var filename = "zendesk-daitai-backup-" + formatDateYMD(new Date()).replace(/-/g, "") + ".json"
    downloadBlob(exportStateJSON(appState), "application/json;charset=utf-8;", filename)
    showToast("JSONバックアップを保存しました。")
  }

  function handleImportJsonFile(file) {
    if (!file) return
    var reader = new FileReader()
    reader.onload = function () {
      var imported = importStateJSON(String(reader.result || ""))
      if (!imported.ok) {
        showToast(imported.error)
        return
      }
      var ok = window.confirm(
        "現在のデータを破棄し、JSONファイルの内容（チケット " +
          imported.state.tickets.length +
          "件・マクロ " +
          imported.state.macros.length +
          "件・担当者 " +
          imported.state.agents.length +
          "名）で上書き復元しますか？",
      )
      if (!ok) return
      appState = imported.state
      editingTicketId = null
      editingMacroId = null
      editingAgentId = null
      filters = { search: "", status: "all", priority: "all" }
      saveState()
      renderAll()
      showToast("JSONファイルからデータを復元しました。")
    }
    reader.onerror = function () {
      showToast("ファイルの読み込みに失敗しました。")
    }
    reader.readAsText(file, "UTF-8")
  }

  function handleSeedSample() {
    var ok = window.confirm(
      "現在のデータをすべて破棄し、初期サンプルデータ（チケット6件・マクロ4件・担当者3名）を再投入しますか？",
    )
    if (!ok) return
    appState = createSampleData()
    editingTicketId = null
    editingMacroId = null
    editingAgentId = null
    filters = { search: "", status: "all", priority: "all" }
    saveState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  function handleClearAll() {
    var ok = window.confirm(
      "チケット・返信マクロ・担当者のすべてのデータを完全に削除（0件に初期化）しますか？\nこの操作は取り消せません。",
    )
    if (!ok) return
    appState = createEmptyData()
    editingTicketId = null
    editingMacroId = null
    editingAgentId = null
    filters = { search: "", status: "all", priority: "all" }
    saveState()
    renderAll()
    showToast("全データを初期化しました（0件）。")
  }

  function renderAll() {
    renderStorageBar()
    if (currentTab === "list") {
      renderListPanel()
    } else if (currentTab === "form") {
      renderFormPanel()
    } else if (currentTab === "master") {
      renderMasterPanel()
    } else if (currentTab === "data") {
      renderDataPanel()
    }
  }

  /* ---------- Event Delegation ---------- */

  function bindEvents() {
    /* Header quick new ticket button */
    var headerNewBtn = document.getElementById("btn-header-new")
    if (headerNewBtn) {
      headerNewBtn.addEventListener("click", function () {
        editingTicketId = null
        switchTab("form")
        window.scrollTo({ top: 0, behavior: "smooth" })
      })
    }

    /* Main tabs */
    var tabNav = document.getElementById("main-tabs")
    if (tabNav) {
      tabNav.addEventListener("click", function (e) {
        var btn = e.target.closest(".tab-btn")
        if (!btn) return
        var tab = btn.getAttribute("data-tab")
        if (tab) {
          switchTab(tab)
        }
      })
    }

    /* Global click delegation for storage bar & panels */
    document.addEventListener("click", function (e) {
      var fsBtn = e.target.closest("[data-fs-action]")
      if (fsBtn) {
        var fsAction = fsBtn.getAttribute("data-fs-action")
        if (fsAction === "connect") connectPcFolder()
        if (fsAction === "reconnect") reconnectPcFolder()
        if (fsAction === "disconnect") disconnectPcFolder()
        return
      }

      /* Status filter chips */
      var chipBtn = e.target.closest("[data-chip-status]")
      if (chipBtn) {
        filters.status = chipBtn.getAttribute("data-chip-status") || "all"
        var statusSelect = document.getElementById("filter-status")
        if (statusSelect) statusSelect.value = filters.status
        updateListDynamicParts()
        return
      }

      /* List empty-state / filter reset actions */
      var listActBtn = e.target.closest("[data-list-action]")
      if (listActBtn) {
        var la = listActBtn.getAttribute("data-list-action")
        if (la === "go-new") {
          editingTicketId = null
          switchTab("form")
        } else if (la === "seed-sample") {
          handleSeedSample()
        } else if (la === "reset-filters") {
          filters = { search: "", status: "all", priority: "all" }
          renderListPanel()
        }
        return
      }

      if (e.target.closest("#btn-reset-filters")) {
        filters = { search: "", status: "all", priority: "all" }
        renderListPanel()
        return
      }

      if (
        e.target.closest("#btn-cancel-ticket-edit") ||
        e.target.closest("#btn-reset-ticket-form")
      ) {
        editingTicketId = null
        renderFormPanel()
        return
      }

      if (e.target.closest("#btn-cancel-macro-edit")) {
        editingMacroId = null
        renderMasterPanel()
        return
      }

      if (e.target.closest("#btn-cancel-agent-edit")) {
        editingAgentId = null
        renderMasterPanel()
        return
      }

      if (e.target.closest("#btn-export-csv")) {
        handleExportCsv()
        return
      }

      if (e.target.closest("#btn-export-json")) {
        handleExportJson()
        return
      }

      if (e.target.closest("#btn-seed-sample")) {
        handleSeedSample()
        return
      }

      if (e.target.closest("#btn-clear-all")) {
        handleClearAll()
        return
      }

      /* CRUD action buttons */
      var actBtn = e.target.closest("[data-action]")
      if (!actBtn) return
      var action = actBtn.getAttribute("data-action")
      var id = actBtn.getAttribute("data-id")

      if (action === "edit-ticket") {
        editingTicketId = id
        switchTab("form")
        window.scrollTo({ top: 0, behavior: "smooth" })
      } else if (action === "delete-ticket") {
        var targetTicket = appState.tickets.find(function (t) {
          return t.id === id
        })
        if (!targetTicket) return
        if (
          !window.confirm(
            "チケット「" + targetTicket.id + "：" + targetTicket.subject + "」を削除しますか？",
          )
        ) {
          return
        }
        appState.tickets = appState.tickets.filter(function (t) {
          return t.id !== id
        })
        if (editingTicketId === id) {
          editingTicketId = null
        }
        saveState()
        updateListDynamicParts()
        showToast("チケット「" + targetTicket.id + "」を削除しました。")
      } else if (action === "copy-macro") {
        var macroToCopy = appState.macros.find(function (m) {
          return m.id === id
        })
        if (!macroToCopy) return
        copyToClipboard(macroToCopy.body).then(function () {
          showToast("マクロ「" + macroToCopy.title + "」をクリップボードにコピーしました。")
        })
      } else if (action === "edit-macro") {
        editingMacroId = id
        renderMasterPanel()
        var mfTitle = document.getElementById("mf-title")
        if (mfTitle) mfTitle.focus()
      } else if (action === "delete-macro") {
        var targetMacro = appState.macros.find(function (m) {
          return m.id === id
        })
        if (!targetMacro) return
        if (!window.confirm("返信マクロ「" + targetMacro.title + "」を削除しますか？")) {
          return
        }
        appState.macros = appState.macros.filter(function (m) {
          return m.id !== id
        })
        if (editingMacroId === id) {
          editingMacroId = null
        }
        saveState()
        renderMasterPanel()
        showToast("返信マクロ「" + targetMacro.title + "」を削除しました。")
      } else if (action === "edit-agent") {
        editingAgentId = id
        renderMasterPanel()
        var afName = document.getElementById("af-name")
        if (afName) afName.focus()
      } else if (action === "delete-agent") {
        var targetAgent = appState.agents.find(function (a) {
          return a.id === id
        })
        if (!targetAgent) return
        if (!window.confirm("担当者「" + targetAgent.name + "」を削除しますか？")) {
          return
        }
        appState.agents = appState.agents.filter(function (a) {
          return a.id !== id
        })
        if (editingAgentId === id) {
          editingAgentId = null
        }
        saveState()
        renderMasterPanel()
        showToast("担当者「" + targetAgent.name + "」を削除しました。")
      }
    })

    /* Input & change delegation */
    document.addEventListener("input", function (e) {
      if (e.target && e.target.id === "filter-search") {
        filters.search = e.target.value
        updateListDynamicParts()
      }
    })

    document.addEventListener("change", function (e) {
      var target = e.target
      if (!target) return

      if (target.id === "filter-status") {
        filters.status = target.value
        updateListDynamicParts()
        return
      }

      if (target.id === "filter-priority") {
        filters.priority = target.value
        updateListDynamicParts()
        return
      }

      if (target.getAttribute("data-action") === "quick-status") {
        var ticketId = target.getAttribute("data-id")
        var newStatus = target.value
        var ticket = appState.tickets.find(function (t) {
          return t.id === ticketId
        })
        if (!ticket) return
        ticket.status = newStatus
        ticket.updatedAt = formatDateTimeNow()
        saveState()
        updateListDynamicParts()
        showToast(
          "チケット「" + ticket.id + "」のステータスを「" + newStatus + "」に更新しました。",
        )
        return
      }

      if (target.id === "input-import-json") {
        var file = target.files && target.files[0]
        if (file) {
          handleImportJsonFile(file)
        }
        target.value = ""
      }
    })

    /* Form submissions */
    document.addEventListener("submit", function (e) {
      var form = e.target
      if (!form) return

      if (form.id === "ticket-form") {
        e.preventDefault()
        var subject = (document.getElementById("tf-subject").value || "").trim()
        var customerName = (document.getElementById("tf-customerName").value || "").trim()
        if (!subject || !customerName) {
          showToast("「件名」と「顧客名」は必須項目です。")
          return
        }

        var now = formatDateTimeNow()
        var payload = {
          subject: subject,
          customerName: customerName,
          company: (document.getElementById("tf-company").value || "").trim(),
          email: (document.getElementById("tf-email").value || "").trim(),
          channel: document.getElementById("tf-channel").value || "メール",
          priority: document.getElementById("tf-priority").value || "中",
          status: document.getElementById("tf-status").value || "未対応",
          assignee: document.getElementById("tf-assignee").value || "",
          slaDueDate: document.getElementById("tf-slaDueDate").value || "",
          memo: (document.getElementById("tf-memo").value || "").trim(),
        }

        if (editingTicketId) {
          var existing = appState.tickets.find(function (t) {
            return t.id === editingTicketId
          })
          if (existing) {
            existing.subject = payload.subject
            existing.customerName = payload.customerName
            existing.company = payload.company
            existing.email = payload.email
            existing.channel = payload.channel
            existing.priority = payload.priority
            existing.status = payload.status
            existing.assignee = payload.assignee
            existing.slaDueDate = payload.slaDueDate
            existing.memo = payload.memo
            existing.updatedAt = now
            showToast("チケット「" + existing.id + "」を更新しました。")
          }
          editingTicketId = null
        } else {
          var newId = "TKT-" + appState.nextTicketSeq
          appState.nextTicketSeq += 1
          appState.tickets.unshift({
            id: newId,
            subject: payload.subject,
            customerName: payload.customerName,
            company: payload.company,
            email: payload.email,
            channel: payload.channel,
            priority: payload.priority,
            status: payload.status,
            assignee: payload.assignee,
            slaDueDate: payload.slaDueDate,
            memo: payload.memo,
            createdAt: now,
            updatedAt: now,
          })
          showToast("新規チケット「" + newId + "」を登録しました。")
        }

        saveState()
        switchTab("list")
        window.scrollTo({ top: 0, behavior: "smooth" })
        return
      }

      if (form.id === "macro-form") {
        e.preventDefault()
        var title = (document.getElementById("mf-title").value || "").trim()
        var category = (document.getElementById("mf-category").value || "").trim() || "一般"
        var body = (document.getElementById("mf-body").value || "").trim()
        if (!title || !body) {
          showToast("マクロの「タイトル」と「本文」は必須項目です。")
          return
        }

        if (editingMacroId) {
          var targetMacro = appState.macros.find(function (m) {
            return m.id === editingMacroId
          })
          if (targetMacro) {
            targetMacro.title = title
            targetMacro.category = category
            targetMacro.body = body
            showToast("返信マクロ「" + title + "」を更新しました。")
          }
          editingMacroId = null
        } else {
          var newMacroId = "MAC-" + String(appState.nextMacroSeq).padStart(3, "0")
          appState.nextMacroSeq += 1
          appState.macros.push({
            id: newMacroId,
            title: title,
            category: category,
            body: body,
          })
          showToast("返信マクロ「" + title + "」を追加しました。")
        }

        saveState()
        renderMasterPanel()
        return
      }

      if (form.id === "agent-form") {
        e.preventDefault()
        var name = (document.getElementById("af-name").value || "").trim()
        var area = (document.getElementById("af-area").value || "").trim()
        if (!name) {
          showToast("「担当者名」は必須項目です。")
          return
        }

        if (editingAgentId) {
          var targetAgent = appState.agents.find(function (a) {
            return a.id === editingAgentId
          })
          if (targetAgent) {
            var oldName = targetAgent.name
            targetAgent.name = name
            targetAgent.area = area
            if (oldName !== name) {
              for (var i = 0; i < appState.tickets.length; i++) {
                if (appState.tickets[i].assignee === oldName) {
                  appState.tickets[i].assignee = name
                }
              }
            }
            showToast("担当者「" + name + "」を更新しました。")
          }
          editingAgentId = null
        } else {
          var newAgentId = "AGT-" + String(appState.nextAgentSeq).padStart(3, "0")
          appState.nextAgentSeq += 1
          appState.agents.push({
            id: newAgentId,
            name: name,
            area: area,
          })
          showToast("担当者「" + name + "」を追加しました。")
        }

        saveState()
        renderMasterPanel()
      }
    })
  }

  /* ---------- Bootstrap ---------- */

  function init() {
    appState = loadInitialState()
    bindEvents()
    renderStorageBar()
    switchTab("list")
    initPersistedFolder()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
