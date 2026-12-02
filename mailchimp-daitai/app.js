;(function () {
  "use strict"

  var STORAGE_KEY = "mailchimp_daitai_board_v1"
  var DATA_FILE_NAME = "mailchimp-daitai-data.json"
  var FS_DB_NAME = "mailchimp_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var SUBSCRIBER_STATUSES = [
    { value: "active", label: "配信OK", badgeClass: "badge-success", cardClass: "status-active" },
    {
      value: "unsubscribed",
      label: "配信停止",
      badgeClass: "badge-warning",
      cardClass: "status-unsubscribed",
    },
    {
      value: "bounced",
      label: "バウンス",
      badgeClass: "badge-danger",
      cardClass: "status-bounced",
    },
  ]

  var CAMPAIGN_STATUSES = [
    { value: "draft", label: "下書き", badgeClass: "badge-muted" },
    { value: "scheduled", label: "予約済", badgeClass: "badge-warning" },
    { value: "sent", label: "配信済", badgeClass: "badge-success" },
  ]

  var SOURCE_SUGGESTIONS = [
    "Webフォーム",
    "LP資料請求",
    "セミナー申込",
    "名刺交換",
    "紹介",
    "既存顧客",
  ]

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

  var ui = {
    activeTab: "list",
    search: "",
    filterTagId: "all",
    filterStatus: "all",
    editingSubscriberId: null,
    editingCampaignId: null,
    editingTagId: null,
  }

  var state = loadInitialState()

  /* ---------- Utilities ---------- */

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatDateYMD(date) {
    var d = date instanceof Date ? date : new Date()
    var y = d.getFullYear()
    var m = String(d.getMonth() + 1).padStart(2, "0")
    var day = String(d.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + day
  }

  function formatTimeHM(date) {
    var d = date instanceof Date ? date : new Date()
    var h = String(d.getHours()).padStart(2, "0")
    var m = String(d.getMinutes()).padStart(2, "0")
    var s = String(d.getSeconds()).padStart(2, "0")
    return h + ":" + m + ":" + s
  }

  function generateId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  function getSubscriberStatusMeta(status) {
    for (var i = 0; i < SUBSCRIBER_STATUSES.length; i++) {
      if (SUBSCRIBER_STATUSES[i].value === status) return SUBSCRIBER_STATUSES[i]
    }
    return SUBSCRIBER_STATUSES[0]
  }

  function getCampaignStatusMeta(status) {
    for (var i = 0; i < CAMPAIGN_STATUSES.length; i++) {
      if (CAMPAIGN_STATUSES[i].value === status) return CAMPAIGN_STATUSES[i]
    }
    return CAMPAIGN_STATUSES[0]
  }

  function findTagById(tagId) {
    for (var i = 0; i < state.tags.length; i++) {
      if (state.tags[i].id === tagId) return state.tags[i]
    }
    return null
  }

  function findSubscriberById(id) {
    for (var i = 0; i < state.subscribers.length; i++) {
      if (state.subscribers[i].id === id) return state.subscribers[i]
    }
    return null
  }

  function findCampaignById(id) {
    for (var i = 0; i < state.campaigns.length; i++) {
      if (state.campaigns[i].id === id) return state.campaigns[i]
    }
    return null
  }

  function countCampaignTargets(targetTagId) {
    var count = 0
    for (var i = 0; i < state.subscribers.length; i++) {
      var sub = state.subscribers[i]
      if (sub.status !== "active") continue
      if (targetTagId === "all" || sub.tagIds.indexOf(targetTagId) !== -1) {
        count++
      }
    }
    return count
  }

  function countTagSubscribers(tagId) {
    var count = 0
    for (var i = 0; i < state.subscribers.length; i++) {
      if (state.subscribers[i].tagIds.indexOf(tagId) !== -1) {
        count++
      }
    }
    return count
  }

  function showToast(message) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) {
      clearTimeout(toastTimer)
    }
    toastTimer = setTimeout(function () {
      el.classList.add("hidden")
    }, 3200)
  }

  /* ---------- Sample Data & Normalization ---------- */

  function createEmptyState() {
    return {
      version: 1,
      tags: [],
      subscribers: [],
      campaigns: [],
    }
  }

  function createSampleData() {
    return {
      version: 1,
      tags: [
        {
          id: "tag-vip",
          name: "VIP・既存顧客",
          description: "契約中またはリピート購入歴のある重要顧客",
        },
        {
          id: "tag-lead",
          name: "見込み客（資料請求）",
          description: "LPやホワイトペーパーから登録されたリード",
        },
        {
          id: "tag-webinar",
          name: "セミナー参加者",
          description: "オンライン勉強会・ウェビナー申込者",
        },
        {
          id: "tag-partner",
          name: "代理店・パートナー",
          description: "協業先・紹介パートナー企業の担当者",
        },
      ],
      subscribers: [
        {
          id: "sub-001",
          name: "佐藤 健太",
          email: "k.sato@example-aoba.jp",
          company: "青葉製造株式会社",
          tagIds: ["tag-vip"],
          status: "active",
          source: "既存顧客",
          memo: "月次レポート配信を希望。四半期ごとにオンライン定例あり。",
          createdAt: "2026-01-15",
          updatedAt: "2026-03-20",
        },
        {
          id: "sub-002",
          name: "鈴木 美咲",
          email: "m.suzuki@example-kaze.co.jp",
          company: "株式会社カゼデザイン",
          tagIds: ["tag-lead", "tag-webinar"],
          status: "active",
          source: "LP資料請求",
          memo: "ウェビナー参加後に資料ダウンロード。SaaS乗り換えを検討中。",
          createdAt: "2026-02-08",
          updatedAt: "2026-03-28",
        },
        {
          id: "sub-003",
          name: "高橋 誠",
          email: "takahashi@example-mirai.jp",
          company: "ミライ商事株式会社",
          tagIds: ["tag-partner"],
          status: "active",
          source: "名刺交換",
          memo: "紹介案件の窓口担当。新プラン案内を優先送付。",
          createdAt: "2026-02-19",
          updatedAt: "2026-03-10",
        },
        {
          id: "sub-004",
          name: "田中 陽子",
          email: "y.tanaka@example-hinata.jp",
          company: "ひなたクリニック",
          tagIds: ["tag-vip", "tag-webinar"],
          status: "active",
          source: "セミナー申込",
          memo: "院内向けニュースレター活用事例に関心あり。",
          createdAt: "2026-03-02",
          updatedAt: "2026-03-25",
        },
        {
          id: "sub-005",
          name: "伊藤 大輔",
          email: "d.ito@example-north.jp",
          company: "ノース物流有限会社",
          tagIds: ["tag-lead"],
          status: "unsubscribed",
          source: "Webフォーム",
          memo: "2026年3月に配信停止希望の連絡あり。再配信しないこと。",
          createdAt: "2025-12-10",
          updatedAt: "2026-03-14",
        },
        {
          id: "sub-006",
          name: "渡辺 翔太",
          email: "s.watanabe@example-olddomain.jp",
          company: "旧・ワタナベ商店",
          tagIds: ["tag-lead"],
          status: "bounced",
          source: "名刺交換",
          memo: "ドメイン変更により不達（ハードバウンス）。最新連絡先を確認中。",
          createdAt: "2025-11-22",
          updatedAt: "2026-03-05",
        },
      ],
      campaigns: [
        {
          id: "cmp-001",
          subject: "【4月最新号】メルマガ運用コストを抑える自社リスト管理術",
          targetTagId: "all",
          status: "sent",
          body: "いつもお世話になっております。\n\n今月号では、読者数の増加に伴うSaaS月額費用の見直し方法と、自社で読者リスト・タグを管理しながらResendやAmazon SESで低コストに配信する手順をまとめました。\n\nぜひ社内運用の参考にご活用ください。",
          updatedAt: "2026-04-01",
        },
        {
          id: "cmp-002",
          subject: "【ウェビナー参加者限定】アーカイブ動画とテンプレート配布のご案内",
          targetTagId: "tag-webinar",
          status: "scheduled",
          body: "先日はオンラインセミナーへご参加いただき、誠にありがとうございました。\n\n当日使用したスライド資料およびアーカイブ動画の視聴リンクをお送りいたします。CSV管理テンプレートも同梱しておりますので、ぜひお試しください。",
          updatedAt: "2026-04-05",
        },
        {
          id: "cmp-003",
          subject: "【VIP限定】個別DX相談会・優先枠のご案内",
          targetTagId: "tag-vip",
          status: "draft",
          body: "日頃より大変お世話になっております。\n\n既存のお客様限定で、来月の個別DX・業務自動化相談会の優先予約枠をご用意いたしました。配信基盤連携や社内ツール自作のご相談も承っております。",
          updatedAt: "2026-04-08",
        },
      ],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") {
      return null
    }
    if (
      !Array.isArray(raw.tags) ||
      !Array.isArray(raw.subscribers) ||
      !Array.isArray(raw.campaigns)
    ) {
      return null
    }

    var tags = []
    var tagIdSet = {}
    for (var i = 0; i < raw.tags.length; i++) {
      var t = raw.tags[i]
      if (!t || typeof t !== "object" || !String(t.name || "").trim()) continue
      var tid = String(t.id || generateId("tag"))
      if (tagIdSet[tid]) continue
      tagIdSet[tid] = true
      tags.push({
        id: tid,
        name: String(t.name).trim(),
        description: String(t.description || "").trim(),
      })
    }

    var validSubStatuses = { active: true, unsubscribed: true, bounced: true }
    var subscribers = []
    for (var j = 0; j < raw.subscribers.length; j++) {
      var s = raw.subscribers[j]
      if (!s || typeof s !== "object" || !String(s.name || "").trim()) continue
      var rawTagIds = Array.isArray(s.tagIds) ? s.tagIds : []
      var cleanTagIds = []
      for (var k = 0; k < rawTagIds.length; k++) {
        var refId = String(rawTagIds[k])
        if (tagIdSet[refId] && cleanTagIds.indexOf(refId) === -1) {
          cleanTagIds.push(refId)
        }
      }
      var status = validSubStatuses[s.status] ? s.status : "active"
      var today = formatDateYMD(new Date())
      subscribers.push({
        id: String(s.id || generateId("sub")),
        name: String(s.name).trim(),
        email: String(s.email || "").trim(),
        company: String(s.company || "").trim(),
        tagIds: cleanTagIds,
        status: status,
        source: String(s.source || "").trim(),
        memo: String(s.memo || "").trim(),
        createdAt: String(s.createdAt || today),
        updatedAt: String(s.updatedAt || today),
      })
    }

    var validCmpStatuses = { draft: true, scheduled: true, sent: true }
    var campaigns = []
    for (var c = 0; c < raw.campaigns.length; c++) {
      var cmp = raw.campaigns[c]
      if (!cmp || typeof cmp !== "object" || !String(cmp.subject || "").trim()) continue
      var targetTagId = String(cmp.targetTagId || "all")
      if (targetTagId !== "all" && !tagIdSet[targetTagId]) {
        targetTagId = "all"
      }
      var cStatus = validCmpStatuses[cmp.status] ? cmp.status : "draft"
      campaigns.push({
        id: String(cmp.id || generateId("cmp")),
        subject: String(cmp.subject).trim(),
        targetTagId: targetTagId,
        status: cStatus,
        body: String(cmp.body || ""),
        updatedAt: String(cmp.updatedAt || formatDateYMD(new Date())),
      })
    }

    return {
      version: 1,
      tags: tags,
      subscribers: subscribers,
      campaigns: campaigns,
    }
  }

  function loadInitialState() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        var parsed = JSON.parse(saved)
        var normalized = normalizeState(parsed)
        if (normalized) {
          return normalized
        }
      }
    } catch (e) {
      // Fall back to sample data if storage is unavailable or corrupted
    }
    var sample = createSampleData()
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sample))
    } catch (e) {
      // Ignore storage quota errors
    }
    return sample
  }

  /* ---------- File System Access API & Persistence ---------- */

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
        // Ignore IndexedDB errors gracefully
      })
  }

  function loadDirHandle() {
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

  function writeStateToFolder(dirHandle, snapshot) {
    fsWriteChain = fsWriteChain
      .then(function () {
        return dirHandle.getFileHandle(DATA_FILE_NAME, { create: true })
      })
      .then(function (fileHandle) {
        return fileHandle.createWritable()
      })
      .then(function (writable) {
        var payload = JSON.stringify(snapshot, null, 2)
        return writable.write(payload).then(function () {
          return writable.close()
        })
      })
      .then(function () {
        fsState.lastSavedAt = formatTimeHM(new Date())
        fsState.error = ""
        renderStorageBar()
        if (ui.activeTab === "data") {
          renderTabPanel()
        }
      })
      .catch(function (err) {
        fsState.error =
          "フォルダ保存に失敗しました: " + (err && err.message ? err.message : "権限エラー")
        renderStorageBar()
      })
  }

  function readStateFromFolder(dirHandle) {
    return dirHandle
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

  function persistState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      showToast("ブラウザ保存（localStorage）に失敗しました。")
    }
    if (fsState.dirHandle) {
      writeStateToFolder(fsState.dirHandle, state)
    }
  }

  function connectFolder() {
    if (!fsState.supported) {
      showToast(
        "このブラウザはPCフォルダ自動保存に対応していません。JSONバックアップをご利用ください。",
      )
      return
    }
    window
      .showDirectoryPicker({ mode: "readwrite" })
      .then(function (dirHandle) {
        fsState.dirHandle = dirHandle
        fsState.savedHandle = null
        fsState.folderName = dirHandle.name || "選択フォルダ"
        fsState.error = ""
        return persistDirHandle(dirHandle).then(function () {
          return readStateFromFolder(dirHandle)
        })
      })
      .then(function (existing) {
        if (existing) {
          var loadIt = window.confirm(
            "選択したフォルダ内に既存の保存ファイル（" +
              DATA_FILE_NAME +
              "）が見つかりました。\nファイルの内容を読み込みますか？\n（「キャンセル」を選ぶと現在の画面データをフォルダへ上書き保存します）",
          )
          if (loadIt) {
            state = existing
            resetEditAndFilters()
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            } catch (e) {
              // ignore
            }
            fsState.lastSavedAt = formatTimeHM(new Date())
            renderAll()
            showToast("フォルダ内のデータを読み込みました。")
            return
          }
        }
        writeStateToFolder(fsState.dirHandle, state)
        renderStorageBar()
        if (ui.activeTab === "data") {
          renderTabPanel()
        }
        showToast("PCフォルダ「" + fsState.folderName + "」へ自動保存を開始しました。")
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        showToast("フォルダ接続がキャンセルまたは拒否されました。")
      })
  }

  function reconnectFolder() {
    if (!fsState.savedHandle) return
    var handle = fsState.savedHandle
    Promise.resolve(
      typeof handle.requestPermission === "function"
        ? handle.requestPermission({ mode: "readwrite" })
        : "granted",
    )
      .then(function (perm) {
        if (perm !== "granted") {
          showToast("フォルダへのアクセス権限が許可されませんでした。")
          return
        }
        fsState.dirHandle = handle
        fsState.savedHandle = null
        fsState.folderName = handle.name || "選択フォルダ"
        fsState.error = ""
        writeStateToFolder(handle, state)
        renderStorageBar()
        if (ui.activeTab === "data") {
          renderTabPanel()
        }
        showToast("PCフォルダ「" + fsState.folderName + "」に再接続しました。")
      })
      .catch(function () {
        showToast("フォルダへの再接続に失敗しました。フォルダを選び直してください。")
      })
  }

  function disconnectFolder() {
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    persistDirHandle(null).then(function () {
      renderStorageBar()
      if (ui.activeTab === "data") {
        renderTabPanel()
      }
      showToast("PCフォルダ連携を解除しました（ブラウザ内保存に切り替えました）。")
    })
  }

  function initFsHandle() {
    if (!fsState.supported) {
      renderStorageBar()
      return
    }
    loadDirHandle().then(function (handle) {
      if (!handle) {
        renderStorageBar()
        return
      }
      Promise.resolve(
        typeof handle.queryPermission === "function"
          ? handle.queryPermission({ mode: "readwrite" })
          : "prompt",
      )
        .then(function (perm) {
          if (perm === "granted") {
            fsState.dirHandle = handle
            fsState.folderName = handle.name || "選択フォルダ"
          } else {
            fsState.savedHandle = handle
            fsState.folderName = handle.name || "選択フォルダ"
          }
          renderStorageBar()
        })
        .catch(function () {
          renderStorageBar()
        })
    })
  }

  /* ---------- CSV / JSON / Reset Actions ---------- */

  function csvCell(val) {
    var s = String(val == null ? "" : val)
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"'
    }
    return s
  }

  function exportCsv(onlyActive) {
    var rows = state.subscribers.filter(function (sub) {
      return onlyActive ? sub.status === "active" : true
    })

    if (rows.length === 0) {
      showToast(
        onlyActive
          ? "エクスポート対象の「配信OK」読者がいません。"
          : "エクスポートする読者データがありません。",
      )
      return
    }

    var header = [
      "ID",
      "氏名",
      "メールアドレス",
      "会社名",
      "セグメント・タグ",
      "ステータス",
      "登録経路",
      "メモ",
      "登録日",
      "更新日",
    ]
    var lines = [header.map(csvCell).join(",")]

    for (var i = 0; i < rows.length; i++) {
      var sub = rows[i]
      var tagNames = sub.tagIds
        .map(function (tid) {
          var t = findTagById(tid)
          return t ? t.name : ""
        })
        .filter(Boolean)
        .join(" / ")
      var statusLabel = getSubscriberStatusMeta(sub.status).label
      lines.push(
        [
          sub.id,
          sub.name,
          sub.email,
          sub.company,
          tagNames,
          statusLabel,
          sub.source,
          sub.memo,
          sub.createdAt,
          sub.updatedAt,
        ]
          .map(csvCell)
          .join(","),
      )
    }

    var csvContent = "\uFEFF" + lines.join("\r\n")
    var blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    var suffix = onlyActive ? "active" : "all"
    var filename =
      "subscribers-" + suffix + "-" + formatDateYMD(new Date()).replace(/-/g, "") + ".csv"
    triggerDownload(blob, filename)
    showToast(rows.length + "件の読者データをUTF-8 BOM CSVで出力しました。")
  }

  function exportJsonBackup() {
    var payload = JSON.stringify(state, null, 2)
    var blob = new Blob([payload], { type: "application/json;charset=utf-8;" })
    var filename =
      "mailchimp-daitai-backup-" + formatDateYMD(new Date()).replace(/-/g, "") + ".json"
    triggerDownload(blob, filename)
    showToast("JSONバックアップファイルを出力しました。")
  }

  function triggerDownload(blob, filename) {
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

  function handleJsonImportFile(file) {
    if (!file) return
    var reader = new FileReader()
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""))
        var normalized = normalizeState(parsed)
        if (!normalized) {
          showToast("JSONファイルの形式が正しくありません。")
          return
        }
        var ok = window.confirm(
          "選択したJSONファイルで現在のデータを上書き復元します。\n" +
            "（読者: " +
            normalized.subscribers.length +
            "件 / キャンペーン: " +
            normalized.campaigns.length +
            "件 / タグ: " +
            normalized.tags.length +
            "件）\nよろしいですか？",
        )
        if (!ok) return
        state = normalized
        resetEditAndFilters()
        persistState()
        renderAll()
        showToast("JSONバックアップからデータを復元しました。")
      } catch (e) {
        showToast("JSONファイルの読み込みに失敗しました。")
      }
    }
    reader.readAsText(file, "UTF-8")
  }

  function reseedSampleData() {
    var ok = window.confirm(
      "現在のデータを上書きし、サンプルデータ（読者6名・キャンペーン3件・タグ4件）を再投入します。よろしいですか？",
    )
    if (!ok) return
    state = createSampleData()
    resetEditAndFilters()
    persistState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  function resetAllDataToZero() {
    var ok = window.confirm(
      "すべての読者・配信キャンペーン文面・セグメントタグを削除し、0件に初期化します。\nこの操作は元に戻せません。よろしいですか？",
    )
    if (!ok) return
    state = createEmptyState()
    resetEditAndFilters()
    persistState()
    renderAll()
    showToast("全データを0件に初期化しました。")
  }

  function resetEditAndFilters() {
    ui.search = ""
    ui.filterTagId = "all"
    ui.filterStatus = "all"
    ui.editingSubscriberId = null
    ui.editingCampaignId = null
    ui.editingTagId = null
  }

  function copyCampaignText(campaign) {
    var text = "件名: " + campaign.subject + "\n\n" + campaign.body
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast("件名と本文をクリップボードにコピーしました。")
        })
        .catch(function () {
          fallbackCopyText(text)
        })
    } else {
      fallbackCopyText(text)
    }
  }

  function fallbackCopyText(text) {
    var ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.left = "-9999px"
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand("copy")
      showToast("件名と本文をクリップボードにコピーしました。")
    } catch (e) {
      showToast("コピーに失敗しました。手動で選択してコピーしてください。")
    }
    document.body.removeChild(ta)
  }

  /* ---------- Filtering ---------- */

  function getFilteredSubscribers() {
    var q = ui.search.trim().toLowerCase()
    return state.subscribers.filter(function (sub) {
      if (ui.filterStatus !== "all" && sub.status !== ui.filterStatus) {
        return false
      }
      if (ui.filterTagId !== "all" && sub.tagIds.indexOf(ui.filterTagId) === -1) {
        return false
      }
      if (q) {
        var haystack = [sub.name, sub.email, sub.company, sub.source, sub.memo, sub.id]
          .join(" ")
          .toLowerCase()
        if (haystack.indexOf(q) === -1) {
          return false
        }
      }
      return true
    })
  }

  /* ---------- Rendering ---------- */

  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")

    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusHtml =
        "📂 <strong>PCフォルダ自動保存中：</strong>" +
        escapeHtml(fsState.folderName) +
        " / " +
        escapeHtml(DATA_FILE_NAME) +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-fs-action="disconnect">連携解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "⚠️ <strong>前回のPCフォルダ（" +
        escapeHtml(fsState.folderName) +
        "）が再接続待ちです</strong>（現在はブラウザ内保存）"
      actionsHtml =
        '<button type="button" class="btn btn-warning btn-sm" data-fs-action="reconnect">フォルダに再接続</button>' +
        '<button type="button" class="btn btn-sm" data-fs-action="disconnect">解除</button>'
    } else if (fsState.supported) {
      statusHtml =
        "💾 <strong>ブラウザ内保存（localStorage）</strong>で動作中。PCフォルダを選ぶとJSONファイルへ自動保存できます。"
      actionsHtml =
        '<button type="button" class="btn btn-secondary btn-sm" data-fs-action="connect">PCフォルダ自動保存を設定</button>'
    } else {
      statusHtml =
        "💾 <strong>ブラウザ内保存（localStorage）</strong>で動作中（このブラウザはPCフォルダ自動保存非対応のため、定期的なJSONバックアップを推奨します）。"
    }

    if (fsState.error) {
      statusHtml +=
        ' <span style="color: var(--danger);">(' + escapeHtml(fsState.error) + ")</span>"
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status-text">' +
      statusHtml +
      "</div>" +
      (actionsHtml ? '<div class="storage-actions">' + actionsHtml + "</div>" : "") +
      "</div>"
  }

  function renderTabs() {
    var buttons = document.querySelectorAll("#tab-nav .tab-btn")
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i]
      var isActive = btn.getAttribute("data-tab") === ui.activeTab
      btn.classList.toggle("active", isActive)
      btn.setAttribute("aria-selected", isActive ? "true" : "false")
    }
  }

  function renderListTab() {
    var totalSubs = state.subscribers.length
    var activeSubs = state.subscribers.filter(function (s) {
      return s.status === "active"
    }).length
    var tagCount = state.tags.length
    var sentCampaigns = state.campaigns.filter(function (c) {
      return c.status === "sent"
    }).length

    var tagOptions = '<option value="all">すべてのセグメント</option>'
    for (var i = 0; i < state.tags.length; i++) {
      var t = state.tags[i]
      tagOptions +=
        '<option value="' +
        escapeHtml(t.id) +
        '"' +
        (ui.filterTagId === t.id ? " selected" : "") +
        ">" +
        escapeHtml(t.name) +
        "</option>"
    }

    var statusOptions = '<option value="all">すべてのステータス</option>'
    for (var j = 0; j < SUBSCRIBER_STATUSES.length; j++) {
      var st = SUBSCRIBER_STATUSES[j]
      statusOptions +=
        '<option value="' +
        escapeHtml(st.value) +
        '"' +
        (ui.filterStatus === st.value ? " selected" : "") +
        ">" +
        escapeHtml(st.label) +
        "</option>"
    }

    var chipsHtml =
      '<button type="button" class="chip-btn' +
      (ui.filterStatus === "all" ? " active" : "") +
      '" data-chip-status="all">すべて (' +
      totalSubs +
      ")</button>"
    for (var k = 0; k < SUBSCRIBER_STATUSES.length; k++) {
      var cst = SUBSCRIBER_STATUSES[k]
      var cnt = state.subscribers.filter(function (s) {
        return s.status === cst.value
      }).length
      chipsHtml +=
        '<button type="button" class="chip-btn' +
        (ui.filterStatus === cst.value ? " active" : "") +
        '" data-chip-status="' +
        escapeHtml(cst.value) +
        '">' +
        escapeHtml(cst.label) +
        " (" +
        cnt +
        ")</button>"
    }

    return (
      '<div class="kpi-grid">' +
      '<div class="kpi-card">' +
      '<div class="kpi-label">総読者数</div>' +
      '<div class="kpi-value">' +
      totalSubs +
      " 名</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">配信可能（配信OK）</div>' +
      '<div class="kpi-value is-primary">' +
      activeSubs +
      " 名</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">セグメント数</div>' +
      '<div class="kpi-value is-accent">' +
      tagCount +
      " 件</div>" +
      "</div>" +
      '<div class="kpi-card">' +
      '<div class="kpi-label">配信済みキャンペーン数</div>' +
      '<div class="kpi-value">' +
      sentCampaigns +
      " 件</div>" +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-search">キーワード検索</label>' +
      '<input type="text" id="filter-search" value="' +
      escapeHtml(ui.search) +
      '" placeholder="氏名・メール・会社名・メモで検索..." />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-tag">セグメント/タグ</label>' +
      '<select id="filter-tag">' +
      tagOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-status">配信ステータス</label>' +
      '<select id="filter-status">' +
      statusOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<button type="button" id="btn-filter-reset" class="btn">条件クリア</button>' +
      "</div>" +
      "</div>" +
      '<div class="status-chips">' +
      chipsHtml +
      "</div>" +
      "</div>" +
      '<div id="subscriber-list-container">' +
      renderSubscriberListInner() +
      "</div>"
    )
  }

  function renderSubscriberListInner() {
    var total = state.subscribers.length
    var filtered = getFilteredSubscribers()

    if (total === 0) {
      return (
        '<div class="empty-state">' +
        "<p><strong>読者データが0件です。</strong></p>" +
        "<p>「新規読者を登録」から追加するか、サンプルデータを再投入してお試しください。</p>" +
        '<div class="btn-row" style="justify-content: center;">' +
        '<button type="button" class="btn btn-primary" data-nav-tab="form">＋ 新規読者を登録</button>' +
        '<button type="button" class="btn btn-secondary" data-action="reseed-sample">サンプルデータを再投入</button>' +
        "</div>" +
        "</div>"
      )
    }

    if (filtered.length === 0) {
      return (
        '<div class="empty-state">' +
        "<p>現在の検索・フィルタ条件に一致する読者が見つかりませんでした。</p>" +
        '<button type="button" class="btn" id="btn-empty-clear-filter">フィルタを解除</button>' +
        "</div>"
      )
    }

    var cardsHtml = filtered
      .map(function (sub) {
        var st = getSubscriberStatusMeta(sub.status)
        var tagBadges =
          sub.tagIds.length > 0
            ? sub.tagIds
                .map(function (tid) {
                  var tag = findTagById(tid)
                  return tag
                    ? '<span class="badge badge-tag">🏷️ ' + escapeHtml(tag.name) + "</span>"
                    : ""
                })
                .join("")
            : '<span class="badge badge-muted">タグ未設定</span>'

        var quickOptions = SUBSCRIBER_STATUSES.map(function (opt) {
          return (
            '<option value="' +
            escapeHtml(opt.value) +
            '"' +
            (sub.status === opt.value ? " selected" : "") +
            ">" +
            escapeHtml(opt.label) +
            "</option>"
          )
        }).join("")

        return (
          '<article class="record-card ' +
          st.cardClass +
          '">' +
          '<div class="record-top">' +
          '<div class="record-title-wrap">' +
          '<div class="record-id">' +
          escapeHtml(sub.id) +
          "</div>" +
          '<h2 class="record-title">' +
          escapeHtml(sub.name) +
          "</h2>" +
          '<div class="record-email">' +
          escapeHtml(sub.email) +
          "</div>" +
          "</div>" +
          '<div class="record-badges">' +
          '<span class="badge ' +
          st.badgeClass +
          '">' +
          escapeHtml(st.label) +
          "</span>" +
          "</div>" +
          "</div>" +
          '<div class="tag-list">' +
          tagBadges +
          "</div>" +
          '<div class="record-meta">' +
          '<div class="meta-item"><span class="meta-label">会社名</span><span class="meta-value">' +
          escapeHtml(sub.company || "—") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">登録経路</span><span class="meta-value">' +
          escapeHtml(sub.source || "—") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">登録日 / 更新日</span><span class="meta-value">' +
          escapeHtml(sub.createdAt) +
          " / " +
          escapeHtml(sub.updatedAt) +
          "</span></div>" +
          "</div>" +
          (sub.memo ? '<div class="record-memo">' + escapeHtml(sub.memo) + "</div>" : "") +
          '<div class="record-footer">' +
          '<div class="quick-status-wrap">' +
          '<label class="quick-status-label" for="qs-' +
          escapeHtml(sub.id) +
          '">ステータス変更:</label>' +
          '<select id="qs-' +
          escapeHtml(sub.id) +
          '" class="quick-status-select" data-action="quick-status" data-id="' +
          escapeHtml(sub.id) +
          '">' +
          quickOptions +
          "</select>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-sub" data-id="' +
          escapeHtml(sub.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-action="delete-sub" data-id="' +
          escapeHtml(sub.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>" +
          "</article>"
        )
      })
      .join("")

    return (
      '<div class="list-summary-row">' +
      "<span>表示中：<strong>" +
      filtered.length +
      "</strong> / 全 <strong>" +
      total +
      "</strong> 件</span>" +
      '<button type="button" class="btn btn-primary btn-sm" data-nav-tab="form">＋ 新規読者を登録</button>' +
      "</div>" +
      '<div class="record-list">' +
      cardsHtml +
      "</div>"
    )
  }

  function renderFormTab() {
    var editing = ui.editingSubscriberId ? findSubscriberById(ui.editingSubscriberId) : null
    if (ui.editingSubscriberId && !editing) {
      ui.editingSubscriberId = null
    }

    var values = editing
      ? {
          name: editing.name,
          email: editing.email,
          company: editing.company,
          tagIds: editing.tagIds.slice(),
          status: editing.status,
          source: editing.source,
          memo: editing.memo,
        }
      : {
          name: "",
          email: "",
          company: "",
          tagIds: [],
          status: "active",
          source: "Webフォーム",
          memo: "",
        }

    var editBanner = editing
      ? '<div class="edit-banner">' +
        "<span>✏️ 読者「<strong>" +
        escapeHtml(editing.name) +
        "</strong>」（" +
        escapeHtml(editing.id) +
        "）を編集中です</span>" +
        '<button type="button" class="btn btn-sm" id="btn-cancel-sub-edit">編集をキャンセル</button>' +
        "</div>"
      : ""

    var statusOptions = SUBSCRIBER_STATUSES.map(function (st) {
      return (
        '<option value="' +
        escapeHtml(st.value) +
        '"' +
        (values.status === st.value ? " selected" : "") +
        ">" +
        escapeHtml(st.label) +
        "</option>"
      )
    }).join("")

    var sourceDatalist = SOURCE_SUGGESTIONS.map(function (src) {
      return '<option value="' + escapeHtml(src) + '"></option>'
    }).join("")

    var tagsHtml =
      state.tags.length > 0
        ? '<div class="tag-checkbox-grid">' +
          state.tags
            .map(function (tag) {
              var checked = values.tagIds.indexOf(tag.id) !== -1 ? " checked" : ""
              return (
                '<label class="tag-checkbox-item">' +
                '<input type="checkbox" name="sub-tags" value="' +
                escapeHtml(tag.id) +
                '"' +
                checked +
                " />" +
                "<span>" +
                escapeHtml(tag.name) +
                "</span>" +
                "</label>"
              )
            })
            .join("") +
          "</div>"
        : '<div class="field-hint">セグメントタグがまだ登録されていません。<button type="button" class="btn btn-sm" data-nav-tab="master" style="margin-left: 6px;">タグ管理へ</button></div>'

    return (
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (editing ? "読者情報の編集" : "新規読者の登録") +
      "</h2>" +
      '<p class="card-subtitle">読者の基本情報・セグメントタグ・配信ステータスを登録・更新します。</p>' +
      "</div>" +
      "</div>" +
      editBanner +
      '<form id="subscriber-form">' +
      '<div class="form-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="sub-name">氏名<span class="req">*</span></label>' +
      '<input type="text" id="sub-name" required value="' +
      escapeHtml(values.name) +
      '" placeholder="例：山田 太郎" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="sub-email">メールアドレス<span class="req">*</span></label>' +
      '<input type="email" id="sub-email" required value="' +
      escapeHtml(values.email) +
      '" placeholder="例：taro@example.jp" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="sub-company">会社名・屋号</label>' +
      '<input type="text" id="sub-company" value="' +
      escapeHtml(values.company) +
      '" placeholder="例：株式会社サンプル" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="sub-status">ステータス<span class="req">*</span></label>' +
      '<select id="sub-status">' +
      statusOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="sub-source">登録経路</label>' +
      '<input type="text" id="sub-source" list="source-suggestions" value="' +
      escapeHtml(values.source) +
      '" placeholder="例：LP資料請求 / セミナー申込 / 名刺交換" />' +
      '<datalist id="source-suggestions">' +
      sourceDatalist +
      "</datalist>" +
      "</div>" +
      '<div class="field-group form-full">' +
      '<span class="field-label">セグメント/タグ（複数選択可）</span>' +
      tagsHtml +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="sub-memo">メモ</label>' +
      '<textarea id="sub-memo" placeholder="商談履歴・興味関心・配信上の注意点などを記入">' +
      escapeHtml(values.memo) +
      "</textarea>" +
      "</div>" +
      "</div>" +
      '<div class="btn-row" style="margin-top: 16px;">' +
      '<button type="submit" class="btn btn-primary">' +
      (editing ? "💾 変更を保存する" : "➕ 読者を登録する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-reset-sub-form">' +
      (editing ? "キャンセルして戻る" : "入力をクリア") +
      "</button>" +
      "</div>" +
      "</form>" +
      "</div>"
    )
  }

  function renderMasterTab() {
    var editingCmp = ui.editingCampaignId ? findCampaignById(ui.editingCampaignId) : null
    if (ui.editingCampaignId && !editingCmp) {
      ui.editingCampaignId = null
    }
    var editingTag = ui.editingTagId ? findTagById(ui.editingTagId) : null
    if (ui.editingTagId && !editingTag) {
      ui.editingTagId = null
    }

    // Campaign list
    var campaignListHtml =
      state.campaigns.length > 0
        ? '<div class="master-list">' +
          state.campaigns
            .map(function (cmp) {
              var st = getCampaignStatusMeta(cmp.status)
              var targetTag = cmp.targetTagId === "all" ? null : findTagById(cmp.targetTagId)
              var targetLabel = targetTag ? targetTag.name : "全配信OK読者"
              var targetCount = countCampaignTargets(cmp.targetTagId)
              return (
                '<div class="master-item">' +
                '<div class="master-item-head">' +
                '<div class="master-info">' +
                '<div class="master-name">' +
                escapeHtml(cmp.subject) +
                "</div>" +
                '<div class="record-badges">' +
                '<span class="badge ' +
                st.badgeClass +
                '">' +
                escapeHtml(st.label) +
                "</span>" +
                '<span class="badge badge-tag">対象: ' +
                escapeHtml(targetLabel) +
                "（配信OK " +
                targetCount +
                "名）</span>" +
                '<span class="master-desc">更新: ' +
                escapeHtml(cmp.updatedAt) +
                "</span>" +
                "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-primary btn-sm" data-action="copy-cmp" data-id="' +
                escapeHtml(cmp.id) +
                '">📋 文面をコピー</button>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-cmp" data-id="' +
                escapeHtml(cmp.id) +
                '">✏️ 編集</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-cmp" data-id="' +
                escapeHtml(cmp.id) +
                '">🗑️ 削除</button>' +
                "</div>" +
                "</div>" +
                '<div class="campaign-body-preview">' +
                escapeHtml(cmp.body) +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"
        : '<div class="empty-state" style="margin-bottom: 14px;"><p>配信キャンペーン文面がまだ登録されていません。下のフォームから作成できます。</p></div>'

    var cmpTargetOptions =
      '<option value="all"' +
      ((editingCmp ? editingCmp.targetTagId : "all") === "all" ? " selected" : "") +
      ">全配信OK読者（現在 " +
      countCampaignTargets("all") +
      "名）</option>"
    for (var i = 0; i < state.tags.length; i++) {
      var tg = state.tags[i]
      cmpTargetOptions +=
        '<option value="' +
        escapeHtml(tg.id) +
        '"' +
        (editingCmp && editingCmp.targetTagId === tg.id ? " selected" : "") +
        ">" +
        escapeHtml(tg.name) +
        "（現在 " +
        countCampaignTargets(tg.id) +
        "名）</option>"
    }

    var cmpStatusOptions = CAMPAIGN_STATUSES.map(function (st) {
      var current = editingCmp ? editingCmp.status : "draft"
      return (
        '<option value="' +
        escapeHtml(st.value) +
        '"' +
        (current === st.value ? " selected" : "") +
        ">" +
        escapeHtml(st.label) +
        "</option>"
      )
    }).join("")

    var cmpEditBanner = editingCmp
      ? '<div class="edit-banner">' +
        "<span>✏️ キャンペーン「<strong>" +
        escapeHtml(editingCmp.subject) +
        "</strong>」を編集中です</span>" +
        '<button type="button" class="btn btn-sm" id="btn-cancel-cmp-edit">編集をキャンセル</button>' +
        "</div>"
      : ""

    // Tag list
    var tagListHtml =
      state.tags.length > 0
        ? '<div class="master-list">' +
          state.tags
            .map(function (tag) {
              var subCount = countTagSubscribers(tag.id)
              return (
                '<div class="master-item">' +
                '<div class="master-item-head">' +
                '<div class="master-info">' +
                '<div class="master-name">🏷️ ' +
                escapeHtml(tag.name) +
                ' <span class="badge badge-muted" style="margin-left: 4px;">' +
                subCount +
                "名</span></div>" +
                '<div class="master-desc">' +
                escapeHtml(tag.description || "説明なし") +
                "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-tag" data-id="' +
                escapeHtml(tag.id) +
                '">✏️ 編集</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-tag" data-id="' +
                escapeHtml(tag.id) +
                '">🗑️ 削除</button>' +
                "</div>" +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"
        : '<div class="empty-state" style="margin-bottom: 14px;"><p>セグメントタグがまだ登録されていません。下のフォームから追加できます。</p></div>'

    var tagEditBanner = editingTag
      ? '<div class="edit-banner">' +
        "<span>✏️ タグ「<strong>" +
        escapeHtml(editingTag.name) +
        "</strong>」を編集中です</span>" +
        '<button type="button" class="btn btn-sm" id="btn-cancel-tag-edit">編集をキャンセル</button>' +
        "</div>"
      : ""

    return (
      '<div class="master-stack">' +
      '<section class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">✉️ 配信キャンペーン文面管理（' +
      state.campaigns.length +
      "件）</h2>" +
      '<p class="card-subtitle">メルマガの件名・対象セグメント・本文を管理します。1クリックでコピーしてResend / SES等の配信ツールへ貼り付けできます。</p>' +
      "</div>" +
      "</div>" +
      campaignListHtml +
      '<form id="campaign-form" class="master-form">' +
      '<h3 class="master-form-title">' +
      (editingCmp ? "キャンペーン文面を編集" : "新しいキャンペーン文面を追加") +
      "</h3>" +
      cmpEditBanner +
      '<div class="form-grid">' +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="cmp-subject">件名<span class="req">*</span></label>' +
      '<input type="text" id="cmp-subject" required value="' +
      escapeHtml(editingCmp ? editingCmp.subject : "") +
      '" placeholder="例：【5月号】新サービスのご案内" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cmp-target">対象セグメント</label>' +
      '<select id="cmp-target">' +
      cmpTargetOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cmp-status">ステータス</label>' +
      '<select id="cmp-status">' +
      cmpStatusOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="cmp-body">本文<span class="req">*</span></label>' +
      '<textarea id="cmp-body" required placeholder="配信メールの本文を入力してください...">' +
      escapeHtml(editingCmp ? editingCmp.body : "") +
      "</textarea>" +
      "</div>" +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingCmp ? "💾 キャンペーンを更新" : "➕ キャンペーンを追加") +
      "</button>" +
      (editingCmp
        ? '<button type="button" class="btn" id="btn-reset-cmp-form">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</section>" +
      '<section class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">🏷️ セグメントタグマスタ管理（' +
      state.tags.length +
      "件）</h2>" +
      '<p class="card-subtitle">読者を分類するセグメントタグを追加・編集・削除できます。</p>' +
      "</div>" +
      "</div>" +
      tagListHtml +
      '<form id="tag-form" class="master-form">' +
      '<h3 class="master-form-title">' +
      (editingTag ? "セグメントタグを編集" : "新しいセグメントタグを追加") +
      "</h3>" +
      tagEditBanner +
      '<div class="form-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="tag-name">タグ名<span class="req">*</span></label>' +
      '<input type="text" id="tag-name" required value="' +
      escapeHtml(editingTag ? editingTag.name : "") +
      '" placeholder="例：休眠顧客フォロー" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tag-desc">説明</label>' +
      '<input type="text" id="tag-desc" value="' +
      escapeHtml(editingTag ? editingTag.description : "") +
      '" placeholder="例：最終反応から90日以上経過した読者" />' +
      "</div>" +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingTag ? "💾 タグを更新" : "➕ タグを追加") +
      "</button>" +
      (editingTag
        ? '<button type="button" class="btn" id="btn-reset-tag-form">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</section>" +
      "</div>"
    )
  }

  function renderDataTab() {
    var activeCount = state.subscribers.filter(function (s) {
      return s.status === "active"
    }).length

    var fsDesc = ""
    var fsButtons = ""
    if (fsState.dirHandle) {
      fsDesc =
        "現在、PCフォルダ「<strong>" +
        escapeHtml(fsState.folderName) +
        "</strong>」内の <code>" +
        escapeHtml(DATA_FILE_NAME) +
        "</code> へ変更のたびに自動保存しています。" +
        (fsState.lastSavedAt ? "（最終保存: " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      fsButtons =
        '<button type="button" class="btn" data-fs-action="connect">別のフォルダに変更</button>' +
        '<button type="button" class="btn btn-danger" data-fs-action="disconnect">フォルダ連携を解除</button>'
    } else if (fsState.savedHandle) {
      fsDesc =
        "前回連携したフォルダ「<strong>" +
        escapeHtml(fsState.folderName) +
        "</strong>」への再接続待ちです。下のボタンから権限を許可すると自動保存が再開されます。"
      fsButtons =
        '<button type="button" class="btn btn-warning" data-fs-action="reconnect">フォルダに再接続する</button>' +
        '<button type="button" class="btn" data-fs-action="connect">別のフォルダを選ぶ</button>'
    } else if (fsState.supported) {
      fsDesc =
        "Chrome / Edge 等の対応ブラウザでは、PC上の任意フォルダを選択すると変更のたびにJSONファイルへ自動保存できます（未設定時はブラウザ内 localStorage へ保存）。"
      fsButtons =
        '<button type="button" class="btn btn-primary" data-fs-action="connect">📂 保存フォルダを選択</button>'
    } else {
      fsDesc =
        "ご利用中のブラウザは File System Access API に対応していないため、ブラウザ内（localStorage）へ自動保存しています。データ保全のため下のJSONバックアップをご利用ください。"
    }

    return (
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">💾 データ保存・エクスポート・初期化</h2>' +
      '<p class="card-subtitle">現在保存中：読者 ' +
      state.subscribers.length +
      "名（うち配信OK " +
      activeCount +
      "名）／ キャンペーン " +
      state.campaigns.length +
      "件 ／ セグメントタグ " +
      state.tags.length +
      "件</p>" +
      "</div>" +
      "</div>" +
      '<div class="data-grid">' +
      '<div class="data-box">' +
      "<h3>📂 PCフォルダ自動保存</h3>" +
      "<p>" +
      fsDesc +
      "</p>" +
      (fsButtons ? '<div class="btn-row">' + fsButtons + "</div>" : "") +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📊 CSVエクスポート（UTF-8 BOM）</h3>" +
      "<p>Excelで文字化けしないUTF-8（BOM付き）形式で読者リストを出力します。ResendやAmazon SES等へのインポートにもそのまま活用できます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-primary" id="btn-export-csv-all">全読者をCSV出力（' +
      state.subscribers.length +
      "件）</button>" +
      '<button type="button" class="btn btn-secondary" id="btn-export-csv-active">配信OKのみCSV出力（' +
      activeCount +
      "件）</button>" +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>🔁 JSONバックアップ・復元</h3>" +
      "<p>読者・キャンペーン文面・セグメントタグを丸ごと1つのJSONファイルで保存・復元できます。別PCへの移行や定期バックアップに便利です。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary" id="btn-export-json">JSONバックアップを保存</button>' +
      '<button type="button" class="btn" id="btn-import-json-trigger">JSONファイルから復元</button>' +
      '<input type="file" id="input-import-json" class="file-input-hidden" accept=".json,application/json" />' +
      "</div>" +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>⚠️ サンプル再投入・全データ初期化</h3>" +
      "<p>体験用の初期サンプルデータへ戻す、または全データを0件にリセットします。誤操作防止のため実行前に確認ダイアログが表示されます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-warning" id="btn-reseed-sample">サンプルデータを再投入</button>' +
      '<button type="button" class="btn btn-danger" id="btn-reset-all">全データを初期化（0件）</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>"
    )
  }

  function renderTabPanel() {
    var panel = document.getElementById("tab-panel")
    if (!panel) return
    if (ui.activeTab === "list") {
      panel.innerHTML = renderListTab()
    } else if (ui.activeTab === "form") {
      panel.innerHTML = renderFormTab()
    } else if (ui.activeTab === "master") {
      panel.innerHTML = renderMasterTab()
    } else if (ui.activeTab === "data") {
      panel.innerHTML = renderDataTab()
    }
  }

  function renderSubscriberListOnly() {
    var container = document.getElementById("subscriber-list-container")
    if (!container) return
    container.innerHTML = renderSubscriberListInner()
  }

  function renderAll() {
    renderStorageBar()
    renderTabs()
    renderTabPanel()
  }

  function switchTab(tabName) {
    ui.activeTab = tabName
    renderTabs()
    renderTabPanel()
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  /* ---------- Event Handlers ---------- */

  function handleSubscriberSubmit(form) {
    var nameInput = form.querySelector("#sub-name")
    var emailInput = form.querySelector("#sub-email")
    var companyInput = form.querySelector("#sub-company")
    var statusInput = form.querySelector("#sub-status")
    var sourceInput = form.querySelector("#sub-source")
    var memoInput = form.querySelector("#sub-memo")

    var name = nameInput ? nameInput.value.trim() : ""
    var email = emailInput ? emailInput.value.trim() : ""
    var company = companyInput ? companyInput.value.trim() : ""
    var status = statusInput ? statusInput.value : "active"
    var source = sourceInput ? sourceInput.value.trim() : ""
    var memo = memoInput ? memoInput.value.trim() : ""

    if (!name) {
      showToast("氏名を入力してください。")
      if (nameInput) nameInput.focus()
      return
    }
    if (!email || email.indexOf("@") === -1) {
      showToast("有効なメールアドレスを入力してください。")
      if (emailInput) emailInput.focus()
      return
    }

    var duplicate = state.subscribers.find(function (s) {
      return s.email.toLowerCase() === email.toLowerCase() && s.id !== ui.editingSubscriberId
    })
    if (duplicate) {
      var proceed = window.confirm(
        "同じメールアドレス（" +
          email +
          "）が既に「" +
          duplicate.name +
          "」として登録されています。このまま保存しますか？",
      )
      if (!proceed) return
    }

    var tagIds = []
    var checkedBoxes = form.querySelectorAll('input[name="sub-tags"]:checked')
    for (var i = 0; i < checkedBoxes.length; i++) {
      tagIds.push(checkedBoxes[i].value)
    }

    var today = formatDateYMD(new Date())

    if (ui.editingSubscriberId) {
      var target = findSubscriberById(ui.editingSubscriberId)
      if (target) {
        target.name = name
        target.email = email
        target.company = company
        target.status = status
        target.source = source
        target.tagIds = tagIds
        target.memo = memo
        target.updatedAt = today
        showToast("読者「" + name + "」を更新しました。")
      }
      ui.editingSubscriberId = null
    } else {
      state.subscribers.unshift({
        id: generateId("sub"),
        name: name,
        email: email,
        company: company,
        tagIds: tagIds,
        status: status,
        source: source,
        memo: memo,
        createdAt: today,
        updatedAt: today,
      })
      showToast("読者「" + name + "」を登録しました。")
    }

    persistState()
    switchTab("list")
  }

  function handleCampaignSubmit(form) {
    var subjectInput = form.querySelector("#cmp-subject")
    var targetInput = form.querySelector("#cmp-target")
    var statusInput = form.querySelector("#cmp-status")
    var bodyInput = form.querySelector("#cmp-body")

    var subject = subjectInput ? subjectInput.value.trim() : ""
    var targetTagId = targetInput ? targetInput.value : "all"
    var status = statusInput ? statusInput.value : "draft"
    var body = bodyInput ? bodyInput.value.trim() : ""

    if (!subject) {
      showToast("キャンペーンの件名を入力してください。")
      if (subjectInput) subjectInput.focus()
      return
    }
    if (!body) {
      showToast("キャンペーンの本文を入力してください。")
      if (bodyInput) bodyInput.focus()
      return
    }

    var today = formatDateYMD(new Date())

    if (ui.editingCampaignId) {
      var target = findCampaignById(ui.editingCampaignId)
      if (target) {
        target.subject = subject
        target.targetTagId = targetTagId
        target.status = status
        target.body = body
        target.updatedAt = today
        showToast("キャンペーン「" + subject + "」を更新しました。")
      }
      ui.editingCampaignId = null
    } else {
      state.campaigns.unshift({
        id: generateId("cmp"),
        subject: subject,
        targetTagId: targetTagId,
        status: status,
        body: body,
        updatedAt: today,
      })
      showToast("キャンペーン「" + subject + "」を追加しました。")
    }

    persistState()
    renderTabPanel()
  }

  function handleTagSubmit(form) {
    var nameInput = form.querySelector("#tag-name")
    var descInput = form.querySelector("#tag-desc")

    var name = nameInput ? nameInput.value.trim() : ""
    var description = descInput ? descInput.value.trim() : ""

    if (!name) {
      showToast("タグ名を入力してください。")
      if (nameInput) nameInput.focus()
      return
    }

    var duplicate = state.tags.find(function (t) {
      return t.name === name && t.id !== ui.editingTagId
    })
    if (duplicate) {
      showToast("同じ名前のセグメントタグが既に存在します。")
      if (nameInput) nameInput.focus()
      return
    }

    if (ui.editingTagId) {
      var target = findTagById(ui.editingTagId)
      if (target) {
        target.name = name
        target.description = description
        showToast("セグメントタグ「" + name + "」を更新しました。")
      }
      ui.editingTagId = null
    } else {
      state.tags.push({
        id: generateId("tag"),
        name: name,
        description: description,
      })
      showToast("セグメントタグ「" + name + "」を追加しました。")
    }

    persistState()
    renderTabPanel()
  }

  function bindGlobalEvents() {
    // Header add button
    var btnHeaderAdd = document.getElementById("btn-header-add")
    if (btnHeaderAdd) {
      btnHeaderAdd.addEventListener("click", function () {
        ui.editingSubscriberId = null
        switchTab("form")
      })
    }

    // Tab navigation
    var tabNav = document.getElementById("tab-nav")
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

    // Storage bar actions
    var storageBar = document.getElementById("storage-bar")
    if (storageBar) {
      storageBar.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-fs-action]")
        if (!btn) return
        var action = btn.getAttribute("data-fs-action")
        if (action === "connect") connectFolder()
        else if (action === "reconnect") reconnectFolder()
        else if (action === "disconnect") disconnectFolder()
      })
    }

    // Delegated panel events
    var panel = document.getElementById("tab-panel")
    if (!panel) return

    panel.addEventListener("input", function (e) {
      if (e.target && e.target.id === "filter-search") {
        ui.search = e.target.value
        renderSubscriberListOnly()
      }
    })

    panel.addEventListener("change", function (e) {
      var target = e.target
      if (!target) return

      if (target.id === "filter-tag") {
        ui.filterTagId = target.value
        renderSubscriberListOnly()
        return
      }
      if (target.id === "filter-status") {
        ui.filterStatus = target.value
        renderTabPanel()
        return
      }
      if (target.getAttribute("data-action") === "quick-status") {
        var subId = target.getAttribute("data-id")
        var sub = findSubscriberById(subId)
        if (sub) {
          sub.status = target.value
          sub.updatedAt = formatDateYMD(new Date())
          persistState()
          renderTabPanel()
          showToast(
            "「" +
              sub.name +
              "」を「" +
              getSubscriberStatusMeta(sub.status).label +
              "」に変更しました。",
          )
        }
        return
      }
      if (target.id === "input-import-json") {
        var file = target.files && target.files[0]
        target.value = ""
        handleJsonImportFile(file)
      }
    })

    panel.addEventListener("submit", function (e) {
      var form = e.target
      if (!form) return
      if (form.id === "subscriber-form") {
        e.preventDefault()
        handleSubscriberSubmit(form)
      } else if (form.id === "campaign-form") {
        e.preventDefault()
        handleCampaignSubmit(form)
      } else if (form.id === "tag-form") {
        e.preventDefault()
        handleTagSubmit(form)
      }
    })

    panel.addEventListener("click", function (e) {
      var target = e.target
      if (!target) return

      // Quick navigation buttons inside panels
      var navBtn = target.closest("[data-nav-tab]")
      if (navBtn) {
        var nextTab = navBtn.getAttribute("data-nav-tab")
        if (nextTab === "form") {
          ui.editingSubscriberId = null
        }
        switchTab(nextTab)
        return
      }

      // FS actions in data tab
      var fsBtn = target.closest("[data-fs-action]")
      if (fsBtn) {
        var fsAction = fsBtn.getAttribute("data-fs-action")
        if (fsAction === "connect") connectFolder()
        else if (fsAction === "reconnect") reconnectFolder()
        else if (fsAction === "disconnect") disconnectFolder()
        return
      }

      // Status chips in list tab
      var chipBtn = target.closest("[data-chip-status]")
      if (chipBtn) {
        ui.filterStatus = chipBtn.getAttribute("data-chip-status")
        renderTabPanel()
        return
      }

      // Filter resets
      if (target.closest("#btn-filter-reset") || target.closest("#btn-empty-clear-filter")) {
        ui.search = ""
        ui.filterTagId = "all"
        ui.filterStatus = "all"
        renderTabPanel()
        return
      }

      // Form cancel / reset buttons
      if (target.closest("#btn-cancel-sub-edit")) {
        ui.editingSubscriberId = null
        renderTabPanel()
        return
      }
      if (target.closest("#btn-reset-sub-form")) {
        if (ui.editingSubscriberId) {
          ui.editingSubscriberId = null
          switchTab("list")
        } else {
          renderTabPanel()
        }
        return
      }
      if (target.closest("#btn-cancel-cmp-edit") || target.closest("#btn-reset-cmp-form")) {
        ui.editingCampaignId = null
        renderTabPanel()
        return
      }
      if (target.closest("#btn-cancel-tag-edit") || target.closest("#btn-reset-tag-form")) {
        ui.editingTagId = null
        renderTabPanel()
        return
      }

      // Data tab buttons
      if (target.closest("#btn-export-csv-all")) {
        exportCsv(false)
        return
      }
      if (target.closest("#btn-export-csv-active")) {
        exportCsv(true)
        return
      }
      if (target.closest("#btn-export-json")) {
        exportJsonBackup()
        return
      }
      if (target.closest("#btn-import-json-trigger")) {
        var fileInput = document.getElementById("input-import-json")
        if (fileInput) fileInput.click()
        return
      }
      if (target.closest("#btn-reseed-sample")) {
        reseedSampleData()
        return
      }
      if (target.closest("#btn-reset-all")) {
        resetAllDataToZero()
        return
      }

      // Record & master actions
      var actionBtn = target.closest("[data-action]")
      if (!actionBtn) return
      var action = actionBtn.getAttribute("data-action")
      var id = actionBtn.getAttribute("data-id")

      if (action === "reseed-sample") {
        reseedSampleData()
        return
      }

      if (action === "edit-sub") {
        ui.editingSubscriberId = id
        switchTab("form")
        return
      }

      if (action === "delete-sub") {
        var sub = findSubscriberById(id)
        if (!sub) return
        if (!window.confirm("読者「" + sub.name + "（" + sub.email + "）」を削除しますか？")) {
          return
        }
        state.subscribers = state.subscribers.filter(function (s) {
          return s.id !== id
        })
        if (ui.editingSubscriberId === id) {
          ui.editingSubscriberId = null
        }
        persistState()
        renderTabPanel()
        showToast("読者「" + sub.name + "」を削除しました。")
        return
      }

      if (action === "copy-cmp") {
        var cmpToCopy = findCampaignById(id)
        if (cmpToCopy) copyCampaignText(cmpToCopy)
        return
      }

      if (action === "edit-cmp") {
        ui.editingCampaignId = id
        renderTabPanel()
        var cmpForm = document.getElementById("campaign-form")
        if (cmpForm) cmpForm.scrollIntoView({ behavior: "smooth", block: "nearest" })
        return
      }

      if (action === "delete-cmp") {
        var cmp = findCampaignById(id)
        if (!cmp) return
        if (!window.confirm("キャンペーン文面「" + cmp.subject + "」を削除しますか？")) {
          return
        }
        state.campaigns = state.campaigns.filter(function (c) {
          return c.id !== id
        })
        if (ui.editingCampaignId === id) {
          ui.editingCampaignId = null
        }
        persistState()
        renderTabPanel()
        showToast("キャンペーン文面を削除しました。")
        return
      }

      if (action === "edit-tag") {
        ui.editingTagId = id
        renderTabPanel()
        var tagForm = document.getElementById("tag-form")
        if (tagForm) tagForm.scrollIntoView({ behavior: "smooth", block: "nearest" })
        return
      }

      if (action === "delete-tag") {
        var tag = findTagById(id)
        if (!tag) return
        var usedCount = countTagSubscribers(id)
        var msg =
          "セグメントタグ「" +
          tag.name +
          "」を削除しますか？" +
          (usedCount > 0 ? "\n（現在 " + usedCount + "名の読者からこのタグが外れます）" : "")
        if (!window.confirm(msg)) {
          return
        }
        state.tags = state.tags.filter(function (t) {
          return t.id !== id
        })
        for (var i = 0; i < state.subscribers.length; i++) {
          state.subscribers[i].tagIds = state.subscribers[i].tagIds.filter(function (tid) {
            return tid !== id
          })
        }
        for (var j = 0; j < state.campaigns.length; j++) {
          if (state.campaigns[j].targetTagId === id) {
            state.campaigns[j].targetTagId = "all"
          }
        }
        if (ui.filterTagId === id) {
          ui.filterTagId = "all"
        }
        if (ui.editingTagId === id) {
          ui.editingTagId = null
        }
        persistState()
        renderTabPanel()
        showToast("セグメントタグ「" + tag.name + "」を削除しました。")
      }
    })
  }

  /* ---------- Init ---------- */

  bindGlobalEvents()
  renderAll()
  initFsHandle()
})()
