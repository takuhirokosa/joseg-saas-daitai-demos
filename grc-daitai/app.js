;(function () {
  "use strict"

  var STORAGE_KEY = "grc_daitai_board_v1"
  var DATA_FILE_NAME = "grc-daitai-data.json"
  var FS_DB_NAME = "grc_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var ENGINES = ["Google", "Yahoo!", "Bing"]

  var currentTab = "list"
  var editingKeywordId = null
  var editingSiteId = null
  var editingGroupId = null

  var filters = {
    query: "",
    siteId: "all",
    engine: "all",
    movement: "all",
    sortBy: "rank_asc",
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

  function formatShortDate(iso) {
    var parts = String(iso || "").split("-")
    if (parts.length !== 3) return iso || ""
    return Number(parts[1]) + "/" + Number(parts[2])
  }

  function formatTimeHMS(date) {
    var d = date || new Date()
    var pad = function (n) {
      return String(n).padStart(2, "0")
    }
    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds())
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function isSafeHttpUrl(url) {
    if (!url || typeof url !== "string") return false
    return /^https?:\/\/[^\s]+$/i.test(url.trim())
  }

  function makeId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  function sanitizeRank(val) {
    if (val === "" || val === null || val === undefined) return 0
    var n = parseInt(val, 10)
    if (isNaN(n) || n <= 0) return 0
    return Math.min(300, n)
  }

  function sortHistory(history) {
    return history
      .filter(function (h) {
        return h && typeof h.date === "string" && h.date.trim()
      })
      .map(function (h) {
        return { date: h.date.trim(), rank: sanitizeRank(h.rank) }
      })
      .sort(function (a, b) {
        return a.date.localeCompare(b.date)
      })
  }

  function getLatestAndPrev(record) {
    var hist = record.history || []
    if (!hist.length) {
      return { latest: null, prev: null, best: null }
    }
    var latest = hist[hist.length - 1]
    var prev = hist.length >= 2 ? hist[hist.length - 2] : null
    var best = null
    for (var i = 0; i < hist.length; i++) {
      if (hist[i].rank > 0 && (best === null || hist[i].rank < best)) {
        best = hist[i].rank
      }
    }
    return { latest: latest, prev: prev, best: best }
  }

  function calcDiffInfo(latest, prev) {
    if (!latest) {
      return { type: "flat", label: "未計測", delta: 0, badgeClass: "badge-diff-flat" }
    }
    if (!prev) {
      return { type: "flat", label: "初回記録", delta: 0, badgeClass: "badge-diff-flat" }
    }
    var c = latest.rank
    var p = prev.rank
    if (c > 0 && p > 0) {
      var diff = p - c
      if (diff > 0) {
        return {
          type: "up",
          label: "▲ +" + diff,
          delta: diff,
          badgeClass: "badge-diff-up",
        }
      }
      if (diff < 0) {
        return {
          type: "down",
          label: "▼ " + diff,
          delta: diff,
          badgeClass: "badge-diff-down",
        }
      }
      return { type: "flat", label: "→ ±0", delta: 0, badgeClass: "badge-diff-flat" }
    }
    if (c > 0 && p === 0) {
      return {
        type: "up",
        label: "▲ 圏外→" + c + "位",
        delta: 100 - c,
        badgeClass: "badge-diff-up",
      }
    }
    if (c === 0 && p > 0) {
      return {
        type: "down",
        label: "▼ " + p + "位→圏外",
        delta: -(100 - p),
        badgeClass: "badge-diff-down",
      }
    }
    return { type: "flat", label: "→ 圏外継続", delta: 0, badgeClass: "badge-diff-flat" }
  }

  function formatRankLabel(rank) {
    return rank > 0 ? rank + "位" : "圏外"
  }

  function createSampleData() {
    return {
      version: 1,
      sites: [
        {
          id: "site-aoba",
          name: "株式会社アオバ工務店",
          domain: "aozora-koumuten.example",
          color: "#0f766e",
          memo: "名古屋エリアの注文住宅・工場改善事例サイト",
        },
        {
          id: "site-midori",
          name: "有限会社みどり食品",
          domain: "midori-foods.example",
          color: "#15803d",
          memo: "業務用冷凍惣菜の法人向けEC・卸売サイト",
        },
        {
          id: "site-wakaba",
          name: "株式会社わかば物流",
          domain: "wakaba-logi.example",
          color: "#0369a1",
          memo: "中小企業向け倉庫保管・発送代行サービスサイト",
        },
        {
          id: "site-sakura",
          name: "さくら整体院・ひまわりベーカリー（店舗）",
          domain: "local-stores.example",
          color: "#b45309",
          memo: "地域店舗・法人宅配向けのローカルSEO案件",
        },
      ],
      groups: [
        {
          id: "grp-local",
          name: "地域SEO・ローカル",
          color: "#0f766e",
          description: "エリア名×業種の来店・問い合わせ直結キーワード",
        },
        {
          id: "grp-compare",
          name: "比較・検討軸",
          color: "#0369a1",
          description: "費用・小ロット・導入比較などCVに近いキーワード",
        },
        {
          id: "grp-column",
          name: "課題解決コラム",
          color: "#b45309",
          description: "ノウハウ・事例記事で認知を取る集客キーワード",
        },
      ],
      records: [
        {
          id: "GRC-001",
          keyword: "名古屋 注文住宅 自然素材",
          siteId: "site-aoba",
          engine: "Google",
          groupId: "grp-local",
          targetRank: 3,
          targetUrl: "https://aozora-koumuten.example/custom-home/natural",
          assignee: "佐藤",
          memo: "3日前に施工事例写真と坪単価の目安表をリライト追記。7位→4位へ順調に上昇中。",
          history: [
            { date: todayIso(-6), rank: 9 },
            { date: todayIso(-5), rank: 8 },
            { date: todayIso(-4), rank: 8 },
            { date: todayIso(-3), rank: 7 },
            { date: todayIso(-2), rank: 6 },
            { date: todayIso(-1), rank: 7 },
            { date: todayIso(0), rank: 4 },
          ],
        },
        {
          id: "GRC-002",
          keyword: "業務用 冷凍惣菜 仕入れ 小ロット",
          siteId: "site-midori",
          engine: "Google",
          groupId: "grp-compare",
          targetRank: 3,
          targetUrl: "https://midori-foods.example/b2b/frozen-deli",
          assignee: "鈴木",
          memo: "目標3位以内を安定維持。サンプル請求ボタンのクリック率改善を来週実施予定。",
          history: [
            { date: todayIso(-6), rank: 2 },
            { date: todayIso(-5), rank: 1 },
            { date: todayIso(-4), rank: 2 },
            { date: todayIso(-3), rank: 2 },
            { date: todayIso(-2), rank: 3 },
            { date: todayIso(-1), rank: 2 },
            { date: todayIso(0), rank: 2 },
          ],
        },
        {
          id: "GRC-003",
          keyword: "中小企業 物流アウトソーシング 費用",
          siteId: "site-wakaba",
          engine: "Google",
          groupId: "grp-compare",
          targetRank: 5,
          targetUrl: "https://wakaba-logi.example/service/cost-guide",
          assignee: "高橋",
          memo: "8位→11位で2ページ目へ陥落。競合が2026年料金シミュレーションを追加していたため今週リライト要。",
          history: [
            { date: todayIso(-6), rank: 6 },
            { date: todayIso(-5), rank: 7 },
            { date: todayIso(-4), rank: 7 },
            { date: todayIso(-3), rank: 8 },
            { date: todayIso(-2), rank: 9 },
            { date: todayIso(-1), rank: 8 },
            { date: todayIso(0), rank: 11 },
          ],
        },
        {
          id: "GRC-004",
          keyword: "整体 骨盤矯正 名古屋駅 口コミ",
          siteId: "site-sakura",
          engine: "Yahoo!",
          groupId: "grp-local",
          targetRank: 5,
          targetUrl: "https://local-stores.example/sakura-seitai/pelvis",
          assignee: "鈴木",
          memo: "初回カウンセリングの流れとFAQ構造化データを追記後、9位→6位へ回復。",
          history: [
            { date: todayIso(-6), rank: 12 },
            { date: todayIso(-5), rank: 11 },
            { date: todayIso(-4), rank: 10 },
            { date: todayIso(-3), rank: 9 },
            { date: todayIso(-2), rank: 8 },
            { date: todayIso(-1), rank: 9 },
            { date: todayIso(0), rank: 6 },
          ],
        },
        {
          id: "GRC-005",
          keyword: "法人向け パン 定期配達 オフィス",
          siteId: "site-sakura",
          engine: "Google",
          groupId: "grp-column",
          targetRank: 10,
          targetUrl: "https://local-stores.example/himawari/office-delivery",
          assignee: "佐藤",
          memo: "新規LP公開から2週間。24位→18位へ上昇。導入企業の声セクションを追加予定。",
          history: [
            { date: todayIso(-6), rank: 38 },
            { date: todayIso(-5), rank: 34 },
            { date: todayIso(-4), rank: 29 },
            { date: todayIso(-3), rank: 27 },
            { date: todayIso(-2), rank: 25 },
            { date: todayIso(-1), rank: 24 },
            { date: todayIso(0), rank: 18 },
          ],
        },
        {
          id: "GRC-006",
          keyword: "工場 作業日報 デジタル化 事例",
          siteId: "site-aoba",
          engine: "Bing",
          groupId: "grp-column",
          targetRank: 10,
          targetUrl: "https://aozora-koumuten.example/column/factory-report-dx",
          assignee: "田中",
          memo: "URLスラッグ変更後に42位→圏外へ一時下落。301リダイレクトと内部リンクを確認中。",
          history: [
            { date: todayIso(-6), rank: 29 },
            { date: todayIso(-5), rank: 31 },
            { date: todayIso(-4), rank: 33 },
            { date: todayIso(-3), rank: 36 },
            { date: todayIso(-2), rank: 40 },
            { date: todayIso(-1), rank: 42 },
            { date: todayIso(0), rank: 0 },
          ],
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      sites: [
        {
          id: "site-default",
          name: "自社サイト",
          domain: "example.com",
          color: "#0f766e",
          memo: "標準サイト",
        },
      ],
      groups: [
        {
          id: "grp-default",
          name: "主要キーワード",
          color: "#0369a1",
          description: "標準グループ",
        },
      ],
      records: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSampleData()
    var sites = Array.isArray(raw.sites) ? raw.sites : []
    var groups = Array.isArray(raw.groups) ? raw.groups : []
    var records = Array.isArray(raw.records) ? raw.records : []

    return {
      version: 1,
      sites: sites
        .filter(function (s) {
          return s && typeof s === "object" && typeof s.name === "string" && s.name.trim()
        })
        .map(function (s, idx) {
          return {
            id: typeof s.id === "string" && s.id.trim() ? s.id.trim() : "site-" + (idx + 1),
            name: s.name.trim(),
            domain: typeof s.domain === "string" ? s.domain.trim() : "",
            color: typeof s.color === "string" && s.color.trim() ? s.color.trim() : "#0f766e",
            memo: typeof s.memo === "string" ? s.memo.trim() : "",
          }
        }),
      groups: groups
        .filter(function (g) {
          return g && typeof g === "object" && typeof g.name === "string" && g.name.trim()
        })
        .map(function (g, idx) {
          return {
            id: typeof g.id === "string" && g.id.trim() ? g.id.trim() : "grp-" + (idx + 1),
            name: g.name.trim(),
            color: typeof g.color === "string" && g.color.trim() ? g.color.trim() : "#0369a1",
            description: typeof g.description === "string" ? g.description.trim() : "",
          }
        }),
      records: records
        .filter(function (r) {
          return r && typeof r === "object" && typeof r.keyword === "string" && r.keyword.trim()
        })
        .map(function (r, idx) {
          var engine = ENGINES.indexOf(r.engine) !== -1 ? r.engine : "Google"
          var hist = Array.isArray(r.history) ? sortHistory(r.history) : []
          if (!hist.length) {
            hist = [{ date: todayIso(0), rank: sanitizeRank(r.currentRank) }]
          }
          return {
            id:
              typeof r.id === "string" && r.id.trim()
                ? r.id.trim()
                : "GRC-" + String(idx + 1).padStart(3, "0"),
            keyword: r.keyword.trim(),
            siteId: typeof r.siteId === "string" ? r.siteId.trim() : "",
            engine: engine,
            groupId: typeof r.groupId === "string" ? r.groupId.trim() : "",
            targetRank: Math.max(1, parseInt(r.targetRank, 10) || 10),
            targetUrl: typeof r.targetUrl === "string" ? r.targetUrl.trim() : "",
            assignee: typeof r.assignee === "string" ? r.assignee.trim() : "",
            memo: typeof r.memo === "string" ? r.memo.trim() : "",
            history: hist,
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

  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")

    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusHtml =
        "<strong>📁 PCフォルダ自動保存中：</strong>" +
        escapeHtml(fsState.folderName) +
        " / " +
        escapeHtml(DATA_FILE_NAME) +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "") +
        (fsState.error ? " — ⚠️ " + escapeHtml(fsState.error) : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" id="btn-bar-disconnect">接続解除</button>'
    } else if (fsState.savedHandle) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "<strong>⚠️ 前回のPCフォルダ「" +
        escapeHtml(fsState.folderName) +
        "」が未接続です。</strong>現在はブラウザ内（localStorage）に保存しています。"
      actionsHtml =
        '<button type="button" class="btn btn-warning btn-sm" id="btn-bar-reconnect">フォルダへ再接続</button>' +
        '<button type="button" class="btn btn-sm" id="btn-bar-connect">別フォルダを選ぶ</button>'
    } else if (fsState.supported) {
      statusHtml =
        "<strong>💾 保存先：</strong>ブラウザ内（localStorage）に自動保存中。PC版Chrome／EdgeではPCフォルダ自動保存も接続できます。"
      actionsHtml =
        '<button type="button" class="btn btn-sm" id="btn-bar-connect">📁 PCフォルダ自動保存を接続</button>'
    } else {
      statusHtml =
        "<strong>💾 保存先：</strong>ブラウザ内（localStorage）に自動保存中（このブラウザはPCフォルダ自動保存非対応のため、定期的なJSON出力をおすすめします）。"
      actionsHtml = ""
    }

    bar.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status-text">' +
      statusHtml +
      "</div>" +
      (actionsHtml ? '<div class="storage-actions">' + actionsHtml + "</div>" : "") +
      "</div>"

    var btnConnect = document.getElementById("btn-bar-connect")
    if (btnConnect) btnConnect.addEventListener("click", connectPcFolder)
    var btnReconnect = document.getElementById("btn-bar-reconnect")
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectPcFolder)
    var btnDisconnect = document.getElementById("btn-bar-disconnect")
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectPcFolder)
  }

  function getSiteById(id) {
    for (var i = 0; i < state.sites.length; i++) {
      if (state.sites[i].id === id) return state.sites[i]
    }
    return null
  }

  function getGroupById(id) {
    for (var i = 0; i < state.groups.length; i++) {
      if (state.groups[i].id === id) return state.groups[i]
    }
    return null
  }

  function recordRankForKeyword(recordId, dateStr, rankVal) {
    for (var i = 0; i < state.records.length; i++) {
      var rec = state.records[i]
      if (rec.id !== recordId) continue
      var date = dateStr && dateStr.trim() ? dateStr.trim() : todayIso(0)
      var rank = sanitizeRank(rankVal)
      var found = false
      for (var j = 0; j < rec.history.length; j++) {
        if (rec.history[j].date === date) {
          rec.history[j].rank = rank
          found = true
          break
        }
      }
      if (!found) {
        rec.history.push({ date: date, rank: rank })
      }
      rec.history = sortHistory(rec.history)
      saveState()
      showToast(
        "「" +
          rec.keyword +
          "」の " +
          date +
          " 順位を「" +
          formatRankLabel(rank) +
          "」で記録しました。",
      )
      renderCurrentTab()
      return
    }
  }

  function getFilteredRecords() {
    var q = filters.query.trim().toLowerCase()
    var list = state.records.filter(function (r) {
      var stats = getLatestAndPrev(r)
      var diff = calcDiffInfo(stats.latest, stats.prev)
      if (filters.siteId !== "all" && r.siteId !== filters.siteId) return false
      if (filters.engine !== "all" && r.engine !== filters.engine) return false
      if (filters.movement === "up" && diff.type !== "up") return false
      if (filters.movement === "down" && diff.type !== "down") return false
      if (filters.movement === "flat" && diff.type !== "flat") return false
      if (
        filters.movement === "top10" &&
        !(stats.latest && stats.latest.rank > 0 && stats.latest.rank <= 10)
      ) {
        return false
      }
      if (filters.movement === "out" && !(stats.latest && stats.latest.rank === 0)) return false
      if (q) {
        var site = getSiteById(r.siteId)
        var grp = getGroupById(r.groupId)
        var hay = [
          r.id,
          r.keyword,
          r.targetUrl,
          r.assignee,
          r.memo,
          site ? site.name + " " + site.domain : "",
          grp ? grp.name : "",
        ]
          .join(" ")
          .toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })

    list.sort(function (a, b) {
      var sa = getLatestAndPrev(a)
      var sb = getLatestAndPrev(b)
      var da = calcDiffInfo(sa.latest, sa.prev)
      var db = calcDiffInfo(sb.latest, sb.prev)
      var ra = sa.latest && sa.latest.rank > 0 ? sa.latest.rank : 999
      var rb = sb.latest && sb.latest.rank > 0 ? sb.latest.rank : 999

      if (filters.sortBy === "diff_up") {
        if (db.delta !== da.delta) return db.delta - da.delta
        return ra - rb
      }
      if (filters.sortBy === "diff_down") {
        if (da.delta !== db.delta) return da.delta - db.delta
        return ra - rb
      }
      if (filters.sortBy === "date_desc") {
        var dateA = sa.latest ? sa.latest.date : ""
        var dateB = sb.latest ? sb.latest.date : ""
        return dateB.localeCompare(dateA)
      }
      if (ra !== rb) return ra - rb
      return a.keyword.localeCompare(b.keyword, "ja")
    })
    return list
  }

  function renderListTab(container) {
    var totalCount = state.records.length
    var top10Count = 0
    var upCount = 0
    var downCount = 0

    state.records.forEach(function (r) {
      var s = getLatestAndPrev(r)
      var d = calcDiffInfo(s.latest, s.prev)
      if (s.latest && s.latest.rank > 0 && s.latest.rank <= 10) top10Count++
      if (d.type === "up") upCount++
      if (d.type === "down") downCount++
    })

    var siteOptions = ['<option value="all">すべてのサイト</option>']
      .concat(
        state.sites.map(function (s) {
          return (
            '<option value="' +
            escapeHtml(s.id) +
            '"' +
            (filters.siteId === s.id ? " selected" : "") +
            ">" +
            escapeHtml(s.name) +
            "</option>"
          )
        }),
      )
      .join("")

    var filtered = getFilteredRecords()
    var today = todayIso(0)

    var cardsHtml = ""
    if (!filtered.length) {
      cardsHtml =
        '<div class="empty-state">' +
        "<p>条件に一致する計測キーワードがありません。</p>" +
        '<div class="btn-row" style="justify-content:center;">' +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-empty-new">➕ 新規キーワードを登録</button>' +
        (state.records.length
          ? '<button type="button" class="btn btn-sm" id="btn-empty-clear">絞り込みを解除</button>'
          : "") +
        "</div></div>"
    } else {
      cardsHtml =
        '<div class="rank-list">' +
        filtered
          .map(function (r) {
            var site = getSiteById(r.siteId)
            var grp = getGroupById(r.groupId)
            var stats = getLatestAndPrev(r)
            var diff = calcDiffInfo(stats.latest, stats.prev)
            var currRank = stats.latest ? stats.latest.rank : 0
            var rankClass =
              currRank === 0
                ? "is-out"
                : currRank <= 3
                  ? "is-top3"
                  : currRank <= 10
                    ? "is-top10"
                    : ""
            var targetHit = currRank > 0 && currRank <= r.targetRank

            var recentHist = (r.history || []).slice(-7)
            var trendCells = recentHist
              .map(function (h, idx) {
                var isLatest = idx === recentHist.length - 1
                return (
                  '<div class="trend-cell' +
                  (isLatest ? " is-latest" : "") +
                  '">' +
                  '<div class="trend-date">' +
                  escapeHtml(formatShortDate(h.date)) +
                  "</div>" +
                  '<div class="trend-rank' +
                  (h.rank === 0 ? " is-out" : "") +
                  '">' +
                  escapeHtml(formatRankLabel(h.rank)) +
                  "</div>" +
                  "</div>"
                )
              })
              .join("")

            var borderColor = site ? site.color : "#0f766e"

            return (
              '<article class="rank-card" style="border-left-color:' +
              escapeHtml(borderColor) +
              ';">' +
              '<div class="rank-card-top">' +
              '<div class="rank-title-area">' +
              '<div class="rank-badges">' +
              (site
                ? '<span class="badge" style="background:' +
                  escapeHtml(site.color) +
                  "1a;color:" +
                  escapeHtml(site.color) +
                  ';">' +
                  escapeHtml(site.name) +
                  "</span>"
                : "") +
              '<span class="badge badge-engine">' +
              escapeHtml(r.engine) +
              "</span>" +
              (grp
                ? '<span class="badge" style="background:' +
                  escapeHtml(grp.color) +
                  "1a;color:" +
                  escapeHtml(grp.color) +
                  ';">' +
                  escapeHtml(grp.name) +
                  "</span>"
                : "") +
              (targetHit ? '<span class="badge badge-target-hit">🎯 目標達成</span>' : "") +
              "</div>" +
              '<h3 class="rank-keyword">' +
              escapeHtml(r.keyword) +
              "</h3>" +
              (isSafeHttpUrl(r.targetUrl)
                ? '<a class="rank-url" href="' +
                  escapeHtml(r.targetUrl) +
                  '" target="_blank" rel="noopener noreferrer">🔗 ' +
                  escapeHtml(r.targetUrl) +
                  "</a>"
                : "") +
              "</div>" +
              '<div class="rank-score-box">' +
              '<div class="rank-current-num ' +
              rankClass +
              '">' +
              escapeHtml(formatRankLabel(currRank)) +
              "</div>" +
              '<div class="rank-score-sub">' +
              '<span class="badge ' +
              diff.badgeClass +
              '">' +
              escapeHtml(diff.label) +
              "</span>" +
              "<span>前回：" +
              escapeHtml(stats.prev ? formatRankLabel(stats.prev.rank) : "—") +
              "</span>" +
              "</div>" +
              "</div>" +
              "</div>" +
              '<div class="record-meta">' +
              '<div class="meta-item"><div class="meta-label">過去最高順位</div><div class="meta-val">' +
              escapeHtml(stats.best ? stats.best + "位" : "圏外のみ") +
              "</div></div>" +
              '<div class="meta-item"><div class="meta-label">目標順位</div><div class="meta-val">' +
              escapeHtml(r.targetRank + "位以内") +
              "</div></div>" +
              '<div class="meta-item"><div class="meta-label">担当者</div><div class="meta-val">' +
              escapeHtml(r.assignee || "未設定") +
              "</div></div>" +
              '<div class="meta-item"><div class="meta-label">最終計測日</div><div class="meta-val">' +
              escapeHtml(stats.latest ? stats.latest.date : "—") +
              "</div></div>" +
              "</div>" +
              '<div class="trend-section">' +
              '<div class="trend-label">📅 直近の順位推移（最大7回分）</div>' +
              '<div class="trend-strip">' +
              trendCells +
              "</div>" +
              "</div>" +
              '<div class="quick-log-bar">' +
              '<span class="quick-log-label">📝 日次順位を記録：</span>' +
              '<input type="date" class="quick-log-date" data-log-date="' +
              escapeHtml(r.id) +
              '" value="' +
              escapeHtml(today) +
              '" aria-label="計測日" />' +
              '<input type="number" class="quick-log-input" min="0" max="300" placeholder="0=圏外" data-log-rank="' +
              escapeHtml(r.id) +
              '" value="' +
              escapeHtml(currRank) +
              '" aria-label="順位（0で圏外）" />' +
              '<button type="button" class="btn btn-primary btn-sm" data-log-submit="' +
              escapeHtml(r.id) +
              '">順位を記録</button>' +
              "</div>" +
              (r.memo
                ? '<div class="rank-memo"><strong>施策・変動メモ：</strong>' +
                  escapeHtml(r.memo) +
                  "</div>"
                : "") +
              '<div class="rank-card-footer">' +
              '<span class="field-help">ID：' +
              escapeHtml(r.id) +
              " ／ 記録数：" +
              r.history.length +
              "日分</span>" +
              '<div class="btn-row">' +
              '<button type="button" class="btn btn-sm" data-edit-rec="' +
              escapeHtml(r.id) +
              '">✏️ 編集・履歴管理</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-rec="' +
              escapeHtml(r.id) +
              '">🗑️ 削除</button>' +
              "</div>" +
              "</div>" +
              "</article>"
            )
          })
          .join("") +
        "</div>"
    }

    container.innerHTML =
      '<div class="kpi-grid" aria-label="検索順位サマリー">' +
      '<div class="kpi-card"><div class="kpi-label">計測キーワード数</div><div class="kpi-value is-primary">' +
      totalCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">10位以内（1ページ目）</div><div class="kpi-value">' +
      top10Count +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">前日比 上昇</div><div class="kpi-value is-success">▲ ' +
      upCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">前日比 下落・要確認</div><div class="kpi-value is-danger">▼ ' +
      downCount +
      "件</div></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-query">フリーワード検索</label>' +
      '<input type="text" id="filter-query" placeholder="キーワード・サイト名・URL・施策メモ..." value="' +
      escapeHtml(filters.query) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-site">対象サイト</label>' +
      '<select id="filter-site">' +
      siteOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-engine">検索エンジン</label>' +
      '<select id="filter-engine">' +
      '<option value="all"' +
      (filters.engine === "all" ? " selected" : "") +
      ">すべて</option>" +
      ENGINES.map(function (eng) {
        return (
          '<option value="' +
          eng +
          '"' +
          (filters.engine === eng ? " selected" : "") +
          ">" +
          eng +
          "</option>"
        )
      }).join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-movement">変動・順位帯</label>' +
      '<select id="filter-movement">' +
      '<option value="all"' +
      (filters.movement === "all" ? " selected" : "") +
      ">すべて</option>" +
      '<option value="up"' +
      (filters.movement === "up" ? " selected" : "") +
      ">前日比 上昇（▲）</option>" +
      '<option value="down"' +
      (filters.movement === "down" ? " selected" : "") +
      ">前日比 下落（▼）</option>" +
      '<option value="flat"' +
      (filters.movement === "flat" ? " selected" : "") +
      ">横ばい（→）</option>" +
      '<option value="top10"' +
      (filters.movement === "top10" ? " selected" : "") +
      ">10位以内（1ページ目）</option>" +
      '<option value="out"' +
      (filters.movement === "out" ? " selected" : "") +
      ">圏外（100位外）</option>" +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="filter-sort">並び順</label>' +
      '<select id="filter-sort">' +
      '<option value="rank_asc"' +
      (filters.sortBy === "rank_asc" ? " selected" : "") +
      ">現在順位（良い順）</option>" +
      '<option value="diff_up"' +
      (filters.sortBy === "diff_up" ? " selected" : "") +
      ">上昇幅（大きい順）</option>" +
      '<option value="diff_down"' +
      (filters.sortBy === "diff_down" ? " selected" : "") +
      ">下落幅（大きい順）</option>" +
      '<option value="date_desc"' +
      (filters.sortBy === "date_desc" ? " selected" : "") +
      ">最終計測日（新しい順）</option>" +
      "</select>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="list-toolbar">' +
      "<span>表示件数：<strong>" +
      filtered.length +
      "件</strong>（全 " +
      totalCount +
      "件中）</span>" +
      '<button type="button" class="btn btn-sm" id="btn-reset-filters">絞り込み解除</button>' +
      "</div>" +
      cardsHtml

    var fq = document.getElementById("filter-query")
    if (fq) {
      fq.addEventListener("input", function (e) {
        filters.query = e.target.value
        renderCurrentTab()
      })
    }
    var fs = document.getElementById("filter-site")
    if (fs) {
      fs.addEventListener("change", function (e) {
        filters.siteId = e.target.value
        renderCurrentTab()
      })
    }
    var fe = document.getElementById("filter-engine")
    if (fe) {
      fe.addEventListener("change", function (e) {
        filters.engine = e.target.value
        renderCurrentTab()
      })
    }
    var fm = document.getElementById("filter-movement")
    if (fm) {
      fm.addEventListener("change", function (e) {
        filters.movement = e.target.value
        renderCurrentTab()
      })
    }
    var fsort = document.getElementById("filter-sort")
    if (fsort) {
      fsort.addEventListener("change", function (e) {
        filters.sortBy = e.target.value
        renderCurrentTab()
      })
    }

    var btnResetF = document.getElementById("btn-reset-filters")
    if (btnResetF) {
      btnResetF.addEventListener("click", function () {
        filters.query = ""
        filters.siteId = "all"
        filters.engine = "all"
        filters.movement = "all"
        filters.sortBy = "rank_asc"
        renderCurrentTab()
      })
    }

    var btnEmptyNew = document.getElementById("btn-empty-new")
    if (btnEmptyNew) {
      btnEmptyNew.addEventListener("click", function () {
        editingKeywordId = null
        switchTab("form")
      })
    }
    var btnEmptyClear = document.getElementById("btn-empty-clear")
    if (btnEmptyClear) {
      btnEmptyClear.addEventListener("click", function () {
        filters.query = ""
        filters.siteId = "all"
        filters.engine = "all"
        filters.movement = "all"
        renderCurrentTab()
      })
    }

    container.querySelectorAll("[data-log-submit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var recId = btn.getAttribute("data-log-submit")
        var dateInput = container.querySelector('[data-log-date="' + recId + '"]')
        var rankInput = container.querySelector('[data-log-rank="' + recId + '"]')
        recordRankForKeyword(
          recId,
          dateInput ? dateInput.value : todayIso(0),
          rankInput ? rankInput.value : 0,
        )
      })
    })

    container.querySelectorAll("[data-edit-rec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingKeywordId = btn.getAttribute("data-edit-rec")
        switchTab("form")
      })
    })

    container.querySelectorAll("[data-del-rec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var recId = btn.getAttribute("data-del-rec")
        var target = null
        for (var i = 0; i < state.records.length; i++) {
          if (state.records[i].id === recId) {
            target = state.records[i]
            break
          }
        }
        if (!target) return
        if (
          !window.confirm(
            "計測キーワード「" + target.keyword + "」とその順位履歴を削除してもよろしいですか？",
          )
        ) {
          return
        }
        state.records = state.records.filter(function (r) {
          return r.id !== recId
        })
        if (editingKeywordId === recId) editingKeywordId = null
        saveState()
        showToast("「" + target.keyword + "」を削除しました。")
        renderCurrentTab()
      })
    })
  }

  function renderFormTab(container) {
    var target = null
    if (editingKeywordId) {
      for (var i = 0; i < state.records.length; i++) {
        if (state.records[i].id === editingKeywordId) {
          target = state.records[i]
          break
        }
      }
    }
    var isEdit = Boolean(target)
    var stats = target ? getLatestAndPrev(target) : { latest: null, prev: null }
    var val = target || {
      keyword: "",
      siteId: state.sites[0] ? state.sites[0].id : "",
      engine: "Google",
      groupId: state.groups[0] ? state.groups[0].id : "",
      targetRank: 10,
      targetUrl: "",
      assignee: "",
      memo: "",
      history: [],
    }

    var siteOptions = ['<option value="">（サイト未指定）</option>']
      .concat(
        state.sites.map(function (s) {
          return (
            '<option value="' +
            escapeHtml(s.id) +
            '"' +
            (val.siteId === s.id ? " selected" : "") +
            ">" +
            escapeHtml(s.name) +
            "</option>"
          )
        }),
      )
      .join("")

    var groupOptions = ['<option value="">（グループ未指定）</option>']
      .concat(
        state.groups.map(function (g) {
          return (
            '<option value="' +
            escapeHtml(g.id) +
            '"' +
            (val.groupId === g.id ? " selected" : "") +
            ">" +
            escapeHtml(g.name) +
            "</option>"
          )
        }),
      )
      .join("")

    var historySectionHtml = ""
    if (isEdit) {
      var rows = val.history
        .slice()
        .reverse()
        .map(function (h) {
          return (
            '<div class="history-edit-row">' +
            "<span><strong>" +
            escapeHtml(h.date) +
            "</strong> ： " +
            escapeHtml(formatRankLabel(h.rank)) +
            "</span>" +
            '<button type="button" class="btn btn-danger btn-sm" data-del-hist-date="' +
            escapeHtml(h.date) +
            '">この日の記録を削除</button>' +
            "</div>"
          )
        })
        .join("")

      historySectionHtml =
        '<div class="card">' +
        '<div class="card-header"><div>' +
        '<h3 class="card-title">📅 順位履歴の管理（' +
        val.history.length +
        "日分）</h3>" +
        '<p class="card-subtitle">日付を指定して順位を追記・修正したり、誤登録した日付を削除できます。</p>' +
        "</div></div>" +
        '<div class="quick-log-bar">' +
        '<span class="quick-log-label">履歴を追記／上書き：</span>' +
        '<input type="date" id="edit-hist-date" class="quick-log-date" value="' +
        escapeHtml(todayIso(0)) +
        '" />' +
        '<input type="number" id="edit-hist-rank" class="quick-log-input" min="0" max="300" placeholder="0=圏外" value="' +
        escapeHtml(stats.latest ? stats.latest.rank : 0) +
        '" />' +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-add-hist">履歴へ追加</button>' +
        "</div>" +
        '<div class="history-edit-list">' +
        (rows || '<p class="field-help">履歴がありません。</p>') +
        "</div>" +
        "</div>"
    }

    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (isEdit ? "✏️ 計測キーワードを編集" : "➕ 新規計測キーワードを登録") +
      "</h2>" +
      '<p class="card-subtitle">順位は半角数字（1〜300）、圏外は 0（または空欄）で登録できます。</p>' +
      "</div>" +
      (isEdit
        ? '<button type="button" class="btn btn-sm" id="btn-cancel-edit">新規登録へ切替</button>'
        : "") +
      "</div>" +
      '<form id="grc-form">' +
      '<div class="form-grid">' +
      '<div class="field-group span-2">' +
      '<label class="field-label" for="f-keyword">計測キーワード<span class="req">*</span></label>' +
      '<input type="text" id="f-keyword" required placeholder="例：名古屋 注文住宅 自然素材" value="' +
      escapeHtml(val.keyword) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-site">対象サイト</label>' +
      '<select id="f-site">' +
      siteOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-engine">検索エンジン</label>' +
      '<select id="f-engine">' +
      ENGINES.map(function (eng) {
        return (
          '<option value="' +
          eng +
          '"' +
          (val.engine === eng ? " selected" : "") +
          ">" +
          eng +
          "</option>"
        )
      }).join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-group">キーワードグループ</label>' +
      '<select id="f-group">' +
      groupOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-target-rank">目標順位（位以内）</label>' +
      '<input type="number" id="f-target-rank" min="1" max="100" value="' +
      escapeHtml(val.targetRank) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-assignee">担当者</label>' +
      '<input type="text" id="f-assignee" placeholder="例：佐藤" value="' +
      escapeHtml(val.assignee) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="f-url">対象ページURL（任意）</label>' +
      '<input type="url" id="f-url" placeholder="https://example.com/..." value="' +
      escapeHtml(val.targetUrl) +
      '" />' +
      "</div>" +
      (!isEdit
        ? '<div class="field-group">' +
          '<label class="field-label" for="f-init-rank">本日の現在順位（0または空欄=圏外）</label>' +
          '<input type="number" id="f-init-rank" min="0" max="300" placeholder="例：12" value="" />' +
          "</div>" +
          '<div class="field-group">' +
          '<label class="field-label" for="f-prev-rank">前日の順位（任意・前日比表示用）</label>' +
          '<input type="number" id="f-prev-rank" min="0" max="300" placeholder="例：15（空欄可）" value="" />' +
          "</div>"
        : "") +
      '<div class="field-group span-2">' +
      '<label class="field-label" for="f-memo">リライト・SEO施策メモ</label>' +
      '<textarea id="f-memo" rows="3" placeholder="例：H2見出しに料金表を追記。来週に順位変化を確認。">' +
      escapeHtml(val.memo) +
      "</textarea>" +
      "</div>" +
      "</div>" +
      '<div class="btn-row" style="margin-top:16px;">' +
      '<button type="submit" class="btn btn-primary">' +
      (isEdit ? "💾 変更を保存する" : "➕ キーワードを登録する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-back-list">一覧に戻る</button>' +
      "</div>" +
      "</form>" +
      "</div>" +
      historySectionHtml

    var btnCancel = document.getElementById("btn-cancel-edit")
    if (btnCancel) {
      btnCancel.addEventListener("click", function () {
        editingKeywordId = null
        renderCurrentTab()
      })
    }

    var btnBack = document.getElementById("btn-back-list")
    if (btnBack) {
      btnBack.addEventListener("click", function () {
        editingKeywordId = null
        switchTab("list")
      })
    }

    if (isEdit) {
      var btnAddHist = document.getElementById("btn-add-hist")
      if (btnAddHist) {
        btnAddHist.addEventListener("click", function () {
          var dVal = document.getElementById("edit-hist-date").value
          var rVal = document.getElementById("edit-hist-rank").value
          recordRankForKeyword(target.id, dVal, rVal)
        })
      }
      container.querySelectorAll("[data-del-hist-date]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var d = btn.getAttribute("data-del-hist-date")
          if (target.history.length <= 1) {
            showToast("最低1件の順位記録は残す必要があります。")
            return
          }
          if (!window.confirm(d + " の順位記録を削除してもよろしいですか？")) return
          target.history = target.history.filter(function (h) {
            return h.date !== d
          })
          saveState()
          showToast(d + " の順位記録を削除しました。")
          renderCurrentTab()
        })
      })
    }

    var form = document.getElementById("grc-form")
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault()
        var kw = document.getElementById("f-keyword").value.trim()
        if (!kw) {
          showToast("計測キーワードを入力してください。")
          return
        }
        var urlVal = document.getElementById("f-url").value.trim()
        if (urlVal && !isSafeHttpUrl(urlVal)) {
          showToast("対象ページURLは https:// または http:// から始まる形式で入力してください。")
          return
        }

        if (isEdit) {
          target.keyword = kw
          target.siteId = document.getElementById("f-site").value
          target.engine = document.getElementById("f-engine").value
          target.groupId = document.getElementById("f-group").value
          target.targetRank = Math.max(
            1,
            parseInt(document.getElementById("f-target-rank").value, 10) || 10,
          )
          target.assignee = document.getElementById("f-assignee").value.trim()
          target.targetUrl = urlVal
          target.memo = document.getElementById("f-memo").value.trim()
          showToast("「" + kw + "」を更新しました。")
        } else {
          var initRank = sanitizeRank(document.getElementById("f-init-rank").value)
          var prevRaw = document.getElementById("f-prev-rank").value.trim()
          var hist = []
          if (prevRaw !== "") {
            hist.push({ date: todayIso(-1), rank: sanitizeRank(prevRaw) })
          }
          hist.push({ date: todayIso(0), rank: initRank })
          state.records.unshift({
            id: makeId("GRC"),
            keyword: kw,
            siteId: document.getElementById("f-site").value,
            engine: document.getElementById("f-engine").value,
            groupId: document.getElementById("f-group").value,
            targetRank: Math.max(
              1,
              parseInt(document.getElementById("f-target-rank").value, 10) || 10,
            ),
            targetUrl: urlVal,
            assignee: document.getElementById("f-assignee").value.trim(),
            memo: document.getElementById("f-memo").value.trim(),
            history: sortHistory(hist),
          })
          showToast("「" + kw + "」を登録しました。")
        }

        editingKeywordId = null
        saveState()
        switchTab("list")
      })
    }
  }

  function renderMasterTab(container) {
    var editSite = editingSiteId ? getSiteById(editingSiteId) : null
    var editGroup = editingGroupId ? getGroupById(editingGroupId) : null

    var sitesHtml = state.sites.length
      ? state.sites
          .map(function (s) {
            var count = state.records.filter(function (r) {
              return r.siteId === s.id
            }).length
            return (
              '<div class="master-item">' +
              '<div class="master-info">' +
              '<span class="master-swatch" style="background:' +
              escapeHtml(s.color) +
              ';"></span>' +
              '<span class="master-name">' +
              escapeHtml(s.name) +
              "（" +
              count +
              "件）</span>" +
              '<div class="master-desc">' +
              escapeHtml(s.domain || "ドメイン未設定") +
              (s.memo ? " ／ " + escapeHtml(s.memo) : "") +
              "</div>" +
              "</div>" +
              '<div class="btn-row">' +
              '<button type="button" class="btn btn-sm" data-edit-site="' +
              escapeHtml(s.id) +
              '">編集</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-site="' +
              escapeHtml(s.id) +
              '">削除</button>' +
              "</div>" +
              "</div>"
            )
          })
          .join("")
      : '<p class="field-help">対象サイトが登録されていません。</p>'

    var groupsHtml = state.groups.length
      ? state.groups
          .map(function (g) {
            var count = state.records.filter(function (r) {
              return r.groupId === g.id
            }).length
            return (
              '<div class="master-item">' +
              '<div class="master-info">' +
              '<span class="master-swatch" style="background:' +
              escapeHtml(g.color) +
              ';"></span>' +
              '<span class="master-name">' +
              escapeHtml(g.name) +
              "（" +
              count +
              "件）</span>" +
              (g.description
                ? '<div class="master-desc">' + escapeHtml(g.description) + "</div>"
                : "") +
              "</div>" +
              '<div class="btn-row">' +
              '<button type="button" class="btn btn-sm" data-edit-grp="' +
              escapeHtml(g.id) +
              '">編集</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-del-grp="' +
              escapeHtml(g.id) +
              '">削除</button>' +
              "</div>" +
              "</div>"
            )
          })
          .join("")
      : '<p class="field-help">キーワードグループが登録されていません。</p>'

    container.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">🌐 対象サイト管理</h2><p class="card-subtitle">自社サイトやクライアント別サイトを登録・色分けできます。</p></div></div>' +
      '<div class="master-list">' +
      sitesHtml +
      "</div>" +
      '<form id="site-form" class="master-form">' +
      '<div class="master-form-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="m-site-name">' +
      (editSite ? "サイト名を編集" : "新しいサイト名") +
      '<span class="req">*</span></label>' +
      '<input type="text" id="m-site-name" required placeholder="例：株式会社〇〇 コーポレート" value="' +
      escapeHtml(editSite ? editSite.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-site-color">色</label>' +
      '<input type="color" id="m-site-color" value="' +
      escapeHtml(editSite ? editSite.color : "#0f766e") +
      '" />' +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-site-domain">ドメイン</label>' +
      '<input type="text" id="m-site-domain" placeholder="example.co.jp" value="' +
      escapeHtml(editSite ? editSite.domain : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-site-memo">メモ</label>' +
      '<input type="text" id="m-site-memo" placeholder="サイトの用途や担当案件など" value="' +
      escapeHtml(editSite ? editSite.memo : "") +
      '" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editSite ? "更新する" : "＋ サイトを追加") +
      "</button>" +
      (editSite
        ? '<button type="button" class="btn btn-sm" id="btn-site-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">🏷️ キーワードグループ管理</h2><p class="card-subtitle">対策軸（地域SEO・比較記事・コラム等）で分類できます。</p></div></div>' +
      '<div class="master-list">' +
      groupsHtml +
      "</div>" +
      '<form id="group-form" class="master-form">' +
      '<div class="master-form-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="m-grp-name">' +
      (editGroup ? "グループ名を編集" : "新しいグループ名") +
      '<span class="req">*</span></label>' +
      '<input type="text" id="m-grp-name" required placeholder="例：指名・ブランド軸" value="' +
      escapeHtml(editGroup ? editGroup.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-grp-color">色</label>' +
      '<input type="color" id="m-grp-color" value="' +
      escapeHtml(editGroup ? editGroup.color : "#0369a1") +
      '" />' +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="m-grp-desc">説明</label>' +
      '<input type="text" id="m-grp-desc" placeholder="このグループの目的や基準" value="' +
      escapeHtml(editGroup ? editGroup.description : "") +
      '" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editGroup ? "更新する" : "＋ グループを追加") +
      "</button>" +
      (editGroup
        ? '<button type="button" class="btn btn-sm" id="btn-grp-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"

    container.querySelectorAll("[data-edit-site]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingSiteId = btn.getAttribute("data-edit-site")
        renderCurrentTab()
      })
    })
    container.querySelectorAll("[data-del-site]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sid = btn.getAttribute("data-del-site")
        var site = getSiteById(sid)
        if (!site) return
        if (
          !window.confirm(
            "サイト「" +
              site.name +
              "」を削除してもよろしいですか？（紐づくキーワードはサイト未指定になります）",
          )
        ) {
          return
        }
        state.sites = state.sites.filter(function (s) {
          return s.id !== sid
        })
        state.records.forEach(function (r) {
          if (r.siteId === sid) r.siteId = ""
        })
        if (editingSiteId === sid) editingSiteId = null
        saveState()
        showToast("サイト「" + site.name + "」を削除しました。")
        renderCurrentTab()
      })
    })
    var btnSiteCancel = document.getElementById("btn-site-cancel")
    if (btnSiteCancel) {
      btnSiteCancel.addEventListener("click", function () {
        editingSiteId = null
        renderCurrentTab()
      })
    }
    var siteForm = document.getElementById("site-form")
    if (siteForm) {
      siteForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("m-site-name").value.trim()
        if (!name) return
        var color = document.getElementById("m-site-color").value || "#0f766e"
        var domain = document.getElementById("m-site-domain").value.trim()
        var memo = document.getElementById("m-site-memo").value.trim()
        if (editSite) {
          editSite.name = name
          editSite.color = color
          editSite.domain = domain
          editSite.memo = memo
          showToast("サイト「" + name + "」を更新しました。")
        } else {
          state.sites.push({
            id: makeId("site"),
            name: name,
            domain: domain,
            color: color,
            memo: memo,
          })
          showToast("サイト「" + name + "」を追加しました。")
        }
        editingSiteId = null
        saveState()
        renderCurrentTab()
      })
    }

    container.querySelectorAll("[data-edit-grp]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingGroupId = btn.getAttribute("data-edit-grp")
        renderCurrentTab()
      })
    })
    container.querySelectorAll("[data-del-grp]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var gid = btn.getAttribute("data-del-grp")
        var grp = getGroupById(gid)
        if (!grp) return
        if (
          !window.confirm(
            "グループ「" +
              grp.name +
              "」を削除してもよろしいですか？（紐づくキーワードはグループ未指定になります）",
          )
        ) {
          return
        }
        state.groups = state.groups.filter(function (g) {
          return g.id !== gid
        })
        state.records.forEach(function (r) {
          if (r.groupId === gid) r.groupId = ""
        })
        if (editingGroupId === gid) editingGroupId = null
        saveState()
        showToast("グループ「" + grp.name + "」を削除しました。")
        renderCurrentTab()
      })
    })
    var btnGrpCancel = document.getElementById("btn-grp-cancel")
    if (btnGrpCancel) {
      btnGrpCancel.addEventListener("click", function () {
        editingGroupId = null
        renderCurrentTab()
      })
    }
    var groupForm = document.getElementById("group-form")
    if (groupForm) {
      groupForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("m-grp-name").value.trim()
        if (!name) return
        var color = document.getElementById("m-grp-color").value || "#0369a1"
        var desc = document.getElementById("m-grp-desc").value.trim()
        if (editGroup) {
          editGroup.name = name
          editGroup.color = color
          editGroup.description = desc
          showToast("グループ「" + name + "」を更新しました。")
        } else {
          state.groups.push({ id: makeId("grp"), name: name, color: color, description: desc })
          showToast("グループ「" + name + "」を追加しました。")
        }
        editingGroupId = null
        saveState()
        renderCurrentTab()
      })
    }
  }

  function downloadTextFile(filename, content, mimeType) {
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

  function exportJson() {
    var filename = "grc-daitai-backup-" + todayIso(0) + ".json"
    downloadTextFile(filename, JSON.stringify(state, null, 2), "application/json;charset=utf-8")
    showToast("全データ（JSON）を出力しました。")
  }

  function csvCell(val) {
    var s = String(val == null ? "" : val).replace(/"/g, '""')
    return '"' + s + '"'
  }

  function exportCsv() {
    var headers = [
      "ID",
      "計測キーワード",
      "対象サイト",
      "検索エンジン",
      "グループ",
      "最新計測日",
      "現在順位",
      "前回順位",
      "前日比変動",
      "過去最高順位",
      "目標順位",
      "担当者",
      "対象URL",
      "直近推移（最大7日）",
      "施策メモ",
    ]
    var lines = [headers.map(csvCell).join(",")]
    state.records.forEach(function (r) {
      var site = getSiteById(r.siteId)
      var grp = getGroupById(r.groupId)
      var stats = getLatestAndPrev(r)
      var diff = calcDiffInfo(stats.latest, stats.prev)
      var histSummary = (r.history || [])
        .slice(-7)
        .map(function (h) {
          return h.date + ":" + formatRankLabel(h.rank)
        })
        .join(" / ")

      lines.push(
        [
          r.id,
          r.keyword,
          site ? site.name : "",
          r.engine,
          grp ? grp.name : "",
          stats.latest ? stats.latest.date : "",
          stats.latest ? formatRankLabel(stats.latest.rank) : "",
          stats.prev ? formatRankLabel(stats.prev.rank) : "",
          diff.label,
          stats.best ? stats.best + "位" : "圏外のみ",
          r.targetRank + "位以内",
          r.assignee,
          r.targetUrl,
          histSummary,
          r.memo,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    var filename = "grc-daitai-ranks-" + todayIso(0) + ".csv"
    downloadTextFile(filename, "\uFEFF" + lines.join("\r\n"), "text/csv;charset=utf-8")
    showToast("Excel対応CSV（" + state.records.length + "件）を出力しました。")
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
      '<div class="card-header"><div>' +
      '<h2 class="card-title">⚙️ データ管理・バックアップ</h2>' +
      '<p class="card-subtitle">現在の登録件数：計測キーワード ' +
      state.records.length +
      "件 ／ 対象サイト " +
      state.sites.length +
      "件 ／ グループ " +
      state.groups.length +
      "件</p>" +
      "</div></div>" +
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
      "<p>全キーワードの順位履歴・サイト・グループをまるごと1つのJSONファイルで保存・復元できます。別PCへの移行やチーム共有にも使えます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-json">⬇️ JSONを出力</button>' +
      '<label class="btn btn-sm" for="input-import-json" style="cursor:pointer;">⬆️ JSONから復元</label>' +
      '<input type="file" id="input-import-json" accept="application/json,.json" class="hidden" />' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📊 CSV出力（Excel・スプレッドシート用）</h3>" +
      "<p>文字化けしないUTF-8（BOM付き）形式で現在順位・前日比・過去最高順位・直近推移を出力します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-csv">⬇️ CSVを出力（' +
      state.records.length +
      "件）</button>" +
      "</div>" +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>🔄 サンプル再投入・全データ初期化</h3>" +
      "<p>動作確認用のサンプルデータ（6件・7日分推移付き）へ戻すか、キーワード0件のまっさらな状態から使い始められます。</p>" +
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
            if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.records)) {
              showToast("対応していないJSON形式です。本アプリで出力したJSONを選択してください。")
              return
            }
            if (
              !window.confirm(
                "現在のデータを上書きして「" +
                  file.name +
                  "」（計測キーワード " +
                  parsed.records.length +
                  "件）を復元してもよろしいですか？",
              )
            ) {
              return
            }
            state = normalizeState(parsed)
            editingKeywordId = null
            editingSiteId = null
            editingGroupId = null
            filters.query = ""
            filters.siteId = "all"
            filters.engine = "all"
            filters.movement = "all"
            saveState()
            showToast(
              "JSONからデータを復元しました（計測キーワード " + state.records.length + "件）。",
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
            "現在の順位データ・サイト・グループをすべて上書きして、初期サンプルデータ（6件）を再投入してもよろしいですか？",
          )
        ) {
          return
        }
        state = createSampleData()
        editingKeywordId = null
        editingSiteId = null
        editingGroupId = null
        filters.query = ""
        filters.siteId = "all"
        filters.engine = "all"
        filters.movement = "all"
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
            "すべての計測キーワードを削除して0件（初期状態）に戻してもよろしいですか？\n必要な場合は先にJSON出力でバックアップを取ってください。",
          )
        ) {
          return
        }
        state = createEmptyData()
        editingKeywordId = null
        editingSiteId = null
        editingGroupId = null
        filters.query = ""
        filters.siteId = "all"
        filters.engine = "all"
        filters.movement = "all"
        saveState()
        showToast("全データを初期化（計測キーワード0件）しました。")
        renderAll()
      })
    }
  }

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
          editingKeywordId = null
        }
        switchTab(nextTab)
      })
    })

    var quickAdd = document.getElementById("btn-quick-add")
    if (quickAdd) {
      quickAdd.addEventListener("click", function () {
        editingKeywordId = null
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
