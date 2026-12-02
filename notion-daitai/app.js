;(function () {
  "use strict"

  var STORAGE_KEY = "notion_daitai_board_v1"
  var DATA_FILE_NAME = "notion-daitai-data.json"
  var FS_DB_NAME = "notion_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var STATUS_META = {
    published: {
      label: "公開中",
      badgeClass: "badge-published",
      cardClass: "is-status-published",
      dotColor: "#0f766e",
    },
    draft: {
      label: "下書き",
      badgeClass: "badge-draft",
      cardClass: "is-status-draft",
      dotColor: "#0369a1",
    },
    review: {
      label: "要見直し",
      badgeClass: "badge-review",
      cardClass: "is-status-review",
      dotColor: "#b45309",
    },
  }

  function formatDateYMD(date) {
    var d = date || new Date()
    var y = d.getFullYear()
    var m = String(d.getMonth() + 1).padStart(2, "0")
    var day = String(d.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + day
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
    var trimmed = url.trim()
    return /^https?:\/\/[^\s]+$/i.test(trimmed)
  }

  function createSampleData() {
    return {
      version: 1,
      categories: [
        {
          id: "cat-onboarding",
          name: "業務マニュアル・入社案内",
          icon: "🧭",
          description: "新入社員のオンボーディング手順や社内基本ルール",
        },
        {
          id: "cat-backoffice",
          name: "総務・経理・申請手続き",
          icon: "🧾",
          description: "経費精算・勤怠申請・備品購入・有給手続きなど",
        },
        {
          id: "cat-sales",
          name: "営業・案件管理DB",
          icon: "🤝",
          description: "商談フロー・見積作成・顧客引き継ぎ・案件チェックリスト",
        },
        {
          id: "cat-it",
          name: "IT・ツール運用・トラブル対応",
          icon: "💻",
          description: "PCセットアップ・アカウント管理・AI活用ガイドライン",
        },
      ],
      templates: [
        {
          id: "tpl-manual",
          name: "業務マニュアル標準ひな形",
          defaultCategoryId: "cat-onboarding",
          body: "## 目的・対象者\n- 対象者：\n- 想定所要時間：約15分\n\n## 事前準備\n- [ ] 必要なアカウント・権限の確認\n- [ ] 関連資料のダウンロード\n\n## 作業手順\n- 1. 管理画面にログインする\n- 2. 所定の項目を入力して保存する\n- 3. 上長へ完了報告を送る\n\n## よくある質問・注意点\n- 入力ミスに気づいた場合は、当日中に担当者へ連絡してください。",
        },
        {
          id: "tpl-meeting",
          name: "案件進捗・商談議事録",
          defaultCategoryId: "cat-sales",
          body: "## 案件概要\n- 顧客名：\n- 商談日：\n- 参加者：\n\n## 確認・決定事項\n- 課題と要望：\n- 提案方針・見積条件：\n\n## ネクストアクション\n- [ ] 見積書・提案書の送付（担当：／期限：）\n- [ ] 次回打ち合わせ日程の確定",
        },
        {
          id: "tpl-incident",
          name: "トラブル・障害対応ログ",
          defaultCategoryId: "cat-it",
          body: "## 発生事象\n- 発生日時：\n- 影響範囲：\n\n## 原因と暫定対応\n- 推定原因：\n- 実施した切り分け：\n\n## 再発防止チェックリスト\n- [ ] 関係者への復旧連絡\n- [ ] マニュアル・FAQへの追記",
        },
      ],
      pages: [
        {
          id: "KB-001",
          title: "新入社員 初日オンボーディング手順書",
          categoryId: "cat-onboarding",
          status: "published",
          author: "総務部 佐藤",
          tags: ["新入社員", "入社手続き", "必須"],
          pinned: true,
          relatedUrl: "https://example.com/internal/onboarding",
          updatedAt: "2026-03-18",
          body: "## 入社初日のゴール\n業務PC・メール・チャットの基本設定を終え、チームメンバーへの挨拶まで完了させる。\n\n## 初日チェックリスト\n- [x] 社用PC・モニター・社員証の受け取り\n- [x] 社内メールアドレスとパスワード初期設定\n- [ ] チャットツールで自己紹介を投稿\n- [ ] 勤怠打刻テストと有給ルールの確認\n\n## 困ったときの連絡先\n- PC・アカウント関連：情報システム担当（内線 204）\n- 勤怠・労務関連：総務部 佐藤",
        },
        {
          id: "KB-002",
          title: "交通費・立替経費の精算ルール（毎月25日締め）",
          categoryId: "cat-backoffice",
          status: "published",
          author: "経理部 鈴木",
          tags: ["経費精算", "領収書", "インボイス"],
          pinned: true,
          relatedUrl: "https://example.com/internal/expense-guide",
          updatedAt: "2026-03-15",
          body: "## 申請スケジュール\n- 毎月25日 17:00 締め（休日の場合は前営業日）\n- 翌月10日に給与口座へ振込\n\n## 提出前の必須確認\n- [ ] 領収書に適格請求書発行事業者番号（T番号）の記載があるか\n- [ ] 宛名が「会社名」になっているか（上様・空欄は不可）\n- [ ] 1万円以上の備品購入は事前稟議が承認済みか\n\n## 注意事項\n- 交通系ICカード利用分は利用履歴PDFを添付してください。",
        },
        {
          id: "KB-003",
          title: "【案件DB】株式会社アオバ製作所 業務改善システム導入案件",
          categoryId: "cat-sales",
          status: "published",
          author: "営業部 高橋",
          tags: ["案件DB", "製造業", "進行中"],
          pinned: false,
          relatedUrl: "https://example.com/crm/deal-aoba",
          updatedAt: "2026-03-20",
          body: "## 案件ステータス・基本情報\n- 導入予定：2026年5月\n- 見積金額：180万円（税別）\n- 先方窓口：生産管理課 山田課長\n\n## 現在の課題とヒアリング内容\n- 紙の作業日報とExcel転記に月40時間かかっている\n- 現場タブレットから直接入力できるシンプルな画面を希望\n\n## ネクストアクション\n- [x] 初回デモ画面の提示\n- [ ] 現場ヒアリング日程の確定（4月上旬）\n- [ ] 正式見積書・スケジュール表の提出",
        },
        {
          id: "KB-004",
          title: "社内AIツール（ChatGPT / Gemini）利用ガイドライン",
          categoryId: "cat-it",
          status: "review",
          author: "情シス 田中",
          tags: ["AI活用", "セキュリティ", "ガイドライン"],
          pinned: false,
          relatedUrl: "",
          updatedAt: "2026-02-28",
          body: "## 入力禁止データ\n- 顧客の個人情報（氏名・電話番号・住所・メールアドレス）\n- 未公開の決算情報・契約書原本・パスワード情報\n\n## 推奨される活用例\n- 社内マニュアルのたたき台作成・要約\n- 議事録の構造化とネクストアクション抽出\n- Excel数式や簡易業務ツールの作成補助\n\n## 見直しメモ\n- [ ] 2026年度の法人プラン契約更新に合わせて追記予定",
        },
        {
          id: "KB-005",
          title: "新規問い合わせ〜見積提出までの標準営業フロー（改訂案）",
          categoryId: "cat-sales",
          status: "draft",
          author: "営業部 高橋",
          tags: ["営業フロー", "見積", "改訂案"],
          pinned: false,
          relatedUrl: "",
          updatedAt: "2026-03-21",
          body: "## 初回対応ルール\n- フォーム問い合わせ受信から2営業時間以内に一次返信を行う\n- ヒアリングシートを使って「現状課題・予算感・希望時期」を確認\n\n## 見積作成チェック\n- [ ] 粗利率が社内基準を満たしているか\n- [ ] 保守・サポート範囲の明記漏れがないか\n- [ ] 上長レビュー完了後にPDF送付",
        },
        {
          id: "KB-006",
          title: "リモートワーク・直行直帰時の勤怠打刻と連絡ルール",
          categoryId: "cat-backoffice",
          status: "review",
          author: "総務部 佐藤",
          tags: ["勤怠", "リモートワーク", "労務"],
          pinned: false,
          relatedUrl: "https://example.com/internal/attendance",
          updatedAt: "2026-01-30",
          body: "## 始業・終業時のルール\n- 始業5分前までに勤怠システムで打刻し、チャットに「業務開始」を投稿\n- 中抜け（私用外出）は15分単位で申請すること\n\n## 直行直帰時の注意点\n- 前日17時までに上長へ予定共有する\n- [ ] 新しい勤怠アプリ移行に伴う画面スクショ差し替えが必要",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      categories: [],
      templates: [],
      pages: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return null
    if (
      !Array.isArray(raw.pages) ||
      !Array.isArray(raw.categories) ||
      !Array.isArray(raw.templates)
    ) {
      return null
    }
    var categories = raw.categories
      .filter(function (c) {
        return c && typeof c === "object" && typeof c.name === "string" && c.name.trim()
      })
      .map(function (c, idx) {
        return {
          id: typeof c.id === "string" && c.id.trim() ? c.id.trim() : "cat-" + (idx + 1),
          name: c.name.trim(),
          icon: typeof c.icon === "string" && c.icon.trim() ? c.icon.trim() : "📁",
          description: typeof c.description === "string" ? c.description.trim() : "",
        }
      })

    var templates = raw.templates
      .filter(function (t) {
        return t && typeof t === "object" && typeof t.name === "string" && t.name.trim()
      })
      .map(function (t, idx) {
        return {
          id: typeof t.id === "string" && t.id.trim() ? t.id.trim() : "tpl-" + (idx + 1),
          name: t.name.trim(),
          defaultCategoryId:
            typeof t.defaultCategoryId === "string" ? t.defaultCategoryId.trim() : "",
          body: typeof t.body === "string" ? t.body : "",
        }
      })

    var pages = raw.pages
      .filter(function (p) {
        return p && typeof p === "object" && typeof p.title === "string" && p.title.trim()
      })
      .map(function (p, idx) {
        var st = STATUS_META[p.status] ? p.status : "published"
        var tags = Array.isArray(p.tags)
          ? p.tags
              .map(function (x) {
                return String(x).trim()
              })
              .filter(Boolean)
          : []
        return {
          id:
            typeof p.id === "string" && p.id.trim()
              ? p.id.trim()
              : "KB-" + String(idx + 1).padStart(3, "0"),
          title: p.title.trim(),
          categoryId: typeof p.categoryId === "string" ? p.categoryId.trim() : "",
          status: st,
          author: typeof p.author === "string" ? p.author.trim() : "",
          tags: tags,
          pinned: Boolean(p.pinned),
          relatedUrl: typeof p.relatedUrl === "string" ? p.relatedUrl.trim() : "",
          updatedAt:
            typeof p.updatedAt === "string" && p.updatedAt.trim()
              ? p.updatedAt.trim()
              : formatDateYMD(new Date()),
          body: typeof p.body === "string" ? p.body : "",
        }
      })

    return {
      version: 1,
      categories: categories,
      templates: templates,
      pages: pages,
    }
  }

  function loadInitialState() {
    try {
      var rawText = window.localStorage.getItem(STORAGE_KEY)
      if (rawText) {
        var parsed = JSON.parse(rawText)
        var normalized = normalizeState(parsed)
        if (normalized) return normalized
      }
    } catch (e) {
      // Fallback to sample data
    }
    var sample = createSampleData()
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sample))
    } catch (e) {
      // Ignore storage quota/privacy errors
    }
    return sample
  }

  var state = loadInitialState()
  var activeTab = "list"
  var toastTimer = null

  var ui = {
    search: "",
    filterCategory: "all",
    filterStatus: "all",
    filterPinnedOnly: false,
    sortBy: "pinned_updated",
    expandedPageIds: {},
    editingPageId: null,
    formDraft: null,
    editingCategoryId: null,
    editingTemplateId: null,
  }

  // File System Access API state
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

  function saveState() {
    var jsonText = JSON.stringify(state, null, 2)
    try {
      window.localStorage.setItem(STORAGE_KEY, jsonText)
    } catch (e) {
      // Ignore localStorage errors
    }
    if (fsState.dirHandle) {
      queueWriteToPcFolder(jsonText)
    }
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
        var parsed = JSON.parse(text)
        var normalized = normalizeState(parsed)
        if (normalized) {
          state = normalized
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state, null, 2))
          } catch (e) {
            // Ignore
          }
        }
        fsState.dirHandle = handle
        fsState.savedHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        fsState.lastSavedAt = formatTimeHMS(new Date())
        fsState.error = ""
        return persistDirHandle(handle).then(function () {
          renderAll()
          showToast(
            isReconnect
              ? "フォルダ「" + fsState.folderName + "」に再接続し、最新データを読み込みました。"
              : "フォルダ「" + fsState.folderName + "」内の既存データを読み込みました。",
          )
        })
      })
      .catch(function () {
        // File does not exist yet in folder: write current state
        fsState.dirHandle = handle
        fsState.savedHandle = handle
        fsState.folderName = handle.name || "選択フォルダ"
        fsState.error = ""
        return persistDirHandle(handle).then(function () {
          saveState()
          renderAll()
          showToast("フォルダ「" + fsState.folderName + "」へ自動保存を開始しました。")
        })
      })
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に未対応です。JSONバックアップをご利用ください。")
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
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      })
      .catch(function () {
        showToast("再接続に失敗しました。フォルダを選び直してください。")
      })
  }

  function disconnectPcFolder() {
    if (
      !window.confirm(
        "PCフォルダ自動保存の連携を解除しますか？（保存済みファイルは削除されません）",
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
      renderStorageBar()
      if (activeTab === "data") renderDataPanel()
      showToast("PCフォルダ連携を解除し、ブラウザ内保存へ戻しました。")
    })
  }

  function showToast(message) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = message
    el.classList.remove("hidden")
    if (toastTimer) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(function () {
      el.classList.add("hidden")
    }, 3400)
  }

  function getCategoryById(id) {
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].id === id) return state.categories[i]
    }
    return null
  }

  function getCategoryLabel(id) {
    var cat = getCategoryById(id)
    if (!cat) return "📁 未分類"
    return (cat.icon ? cat.icon + " " : "") + cat.name
  }

  function generateNextPageId() {
    var maxNum = 0
    state.pages.forEach(function (p) {
      var m = /^KB-(\d+)$/.exec(p.id)
      if (m) {
        var n = parseInt(m[1], 10)
        if (n > maxNum) maxNum = n
      }
    })
    return "KB-" + String(maxNum + 1).padStart(3, "0")
  }

  function generateUniqueId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6)
  }

  function formatWikiBodyHtml(bodyText) {
    if (!bodyText || !bodyText.trim()) {
      return '<p class="field-help">（本文は未入力です）</p>'
    }
    var lines = bodyText.replace(/\r\n/g, "\n").split("\n")
    var html = []
    var inList = false

    function closeList() {
      if (inList) {
        html.push("</ul>")
        inList = false
      }
    }

    lines.forEach(function (rawLine) {
      var line = rawLine.trim()
      if (!line) {
        closeList()
        return
      }
      if (/^#{1,3}\s+/.test(line)) {
        closeList()
        html.push("<h4>" + escapeHtml(line.replace(/^#{1,3}\s+/, "")) + "</h4>")
        return
      }
      if (/^-\s*\[[xX]\]\s+/.test(line)) {
        if (!inList) {
          html.push("<ul>")
          inList = true
        }
        html.push(
          '<li class="wiki-check wiki-check-done">☑ ' +
            escapeHtml(line.replace(/^-\s*\[[xX]\]\s+/, "")) +
            "</li>",
        )
        return
      }
      if (/^-\s*\[\s*\]\s+/.test(line)) {
        if (!inList) {
          html.push("<ul>")
          inList = true
        }
        html.push(
          '<li class="wiki-check">☐ ' + escapeHtml(line.replace(/^-\s*\[\s*\]\s+/, "")) + "</li>",
        )
        return
      }
      if (/^[-・*]\s+/.test(line)) {
        if (!inList) {
          html.push("<ul>")
          inList = true
        }
        html.push("<li>" + escapeHtml(line.replace(/^[-・*]\s+/, "")) + "</li>")
        return
      }
      closeList()
      html.push("<p>" + escapeHtml(line) + "</p>")
    })
    closeList()
    return html.join("")
  }

  function createBodySnippet(bodyText) {
    if (!bodyText || !bodyText.trim()) return "（本文は未入力です）"
    var flat = bodyText
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map(function (l) {
        return l.trim()
      })
      .filter(Boolean)
      .join(" / ")
    if (flat.length > 110) {
      return flat.slice(0, 110) + "…"
    }
    return flat
  }

  function renderStorageBar() {
    var bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.className = "storage-bar"

    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      bar.classList.add("is-connected")
      statusHtml =
        "💾 <strong>PCフォルダ自動保存中：</strong>" +
        escapeHtml(fsState.folderName) +
        " / " +
        escapeHtml(DATA_FILE_NAME) +
        (fsState.lastSavedAt ? "（最終保存 " + escapeHtml(fsState.lastSavedAt) + "）" : "")
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="fs-disconnect">連携解除</button>'
    } else if (fsState.savedHandle && fsState.supported) {
      bar.classList.add("is-reconnect")
      statusHtml =
        "⚠️ <strong>前回のPCフォルダ（「" +
        escapeHtml(fsState.savedHandle.name || "保存フォルダ") +
        "」）が未接続です。</strong> 再接続するかブラウザ内保存のまま利用できます。"
      actionsHtml =
        '<button type="button" class="btn btn-warning btn-sm" data-action="fs-reconnect">🔄 フォルダへ再接続</button>' +
        '<button type="button" class="btn btn-sm" data-action="fs-connect">別フォルダを選択</button>'
    } else if (fsState.supported) {
      statusHtml =
        "🗂️ <strong>保存先：このブラウザ内（localStorage）</strong>" +
        (fsState.error
          ? " — " + escapeHtml(fsState.error)
          : " — PCフォルダ自動保存にも対応しています")
      actionsHtml =
        '<button type="button" class="btn btn-secondary btn-sm" data-action="fs-connect">📁 PCフォルダ自動保存を設定</button>'
    } else {
      statusHtml =
        "🗂️ <strong>保存先：このブラウザ内（localStorage）</strong> — データの保護には「データ管理」タブのJSONバックアップをご利用ください"
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="goto-data">⚙️ バックアップを開く</button>'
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

  function switchTab(tabName) {
    activeTab = tabName
    var buttons = document.querySelectorAll("#tab-nav .tab-btn")
    buttons.forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    var panels = document.querySelectorAll(".tab-panel")
    panels.forEach(function (panel) {
      panel.classList.toggle("hidden", panel.getAttribute("data-panel") !== tabName)
    })
    renderActivePanel()
  }

  function renderActivePanel() {
    if (activeTab === "list") {
      renderListPanel()
    } else if (activeTab === "form") {
      renderFormPanel()
    } else if (activeTab === "master") {
      renderMasterPanel()
    } else if (activeTab === "data") {
      renderDataPanel()
    }
  }

  function renderAll() {
    renderStorageBar()
    renderActivePanel()
  }

  function getFilteredPages() {
    var q = ui.search.trim().toLowerCase()
    var list = state.pages.filter(function (p) {
      if (ui.filterCategory !== "all") {
        if (ui.filterCategory === "__uncategorized__") {
          if (getCategoryById(p.categoryId)) return false
        } else if (p.categoryId !== ui.filterCategory) {
          return false
        }
      }
      if (ui.filterStatus !== "all" && p.status !== ui.filterStatus) {
        return false
      }
      if (ui.filterPinnedOnly && !p.pinned) {
        return false
      }
      if (q) {
        var catName = getCategoryLabel(p.categoryId).toLowerCase()
        var haystack = [
          p.id,
          p.title,
          p.body,
          p.author,
          p.relatedUrl,
          catName,
          (p.tags || []).join(" "),
        ]
          .join(" ")
          .toLowerCase()
        if (haystack.indexOf(q) === -1) return false
      }
      return true
    })

    list.sort(function (a, b) {
      if (ui.sortBy === "pinned_updated") {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
        return (
          String(b.updatedAt).localeCompare(String(a.updatedAt)) ||
          String(b.id).localeCompare(String(a.id))
        )
      }
      if (ui.sortBy === "updated_desc") {
        return (
          String(b.updatedAt).localeCompare(String(a.updatedAt)) ||
          String(b.id).localeCompare(String(a.id))
        )
      }
      return String(a.title).localeCompare(String(b.title), "ja")
    })
    return list
  }

  function renderListPanel() {
    var panel = document.getElementById("panel-list")
    if (!panel) return

    var totalCount = state.pages.length
    var publishedCount = 0
    var draftCount = 0
    var reviewCount = 0
    var pinnedCount = 0

    state.pages.forEach(function (p) {
      if (p.status === "published") publishedCount++
      else if (p.status === "draft") draftCount++
      else if (p.status === "review") reviewCount++
      if (p.pinned) pinnedCount++
    })

    var filtered = getFilteredPages()

    var categoryOptions = ['<option value="all">すべてのカテゴリ</option>']
    state.categories.forEach(function (c) {
      categoryOptions.push(
        '<option value="' +
          escapeHtml(c.id) +
          '"' +
          (ui.filterCategory === c.id ? " selected" : "") +
          ">" +
          escapeHtml((c.icon ? c.icon + " " : "") + c.name) +
          "</option>",
      )
    })
    categoryOptions.push(
      '<option value="__uncategorized__"' +
        (ui.filterCategory === "__uncategorized__" ? " selected" : "") +
        ">📁 未分類のみ</option>",
    )

    var kpiHtml =
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">総ページ数</div><div class="kpi-value">' +
      totalCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">公開中</div><div class="kpi-value is-primary">' +
      publishedCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">要見直し</div><div class="kpi-value is-warning">' +
      reviewCount +
      "件</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">ピン留め</div><div class="kpi-value is-accent">' +
      pinnedCount +
      "件</div></div>" +
      "</div>"

    var filterHtml =
      '<div class="card">' +
      '<div class="filter-grid">' +
      '<div class="field-group">' +
      '<label class="field-label" for="list-search">全文検索（タイトル・本文・担当・タグ）</label>' +
      '<input type="text" id="list-search" placeholder="例：経費精算、オンボーディング、アオバ..." value="' +
      escapeHtml(ui.search) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="list-category">カテゴリ</label>' +
      '<select id="list-category">' +
      categoryOptions.join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="list-status">ステータス</label>' +
      '<select id="list-status">' +
      '<option value="all"' +
      (ui.filterStatus === "all" ? " selected" : "") +
      ">すべて</option>" +
      '<option value="published"' +
      (ui.filterStatus === "published" ? " selected" : "") +
      ">公開中</option>" +
      '<option value="draft"' +
      (ui.filterStatus === "draft" ? " selected" : "") +
      ">下書き</option>" +
      '<option value="review"' +
      (ui.filterStatus === "review" ? " selected" : "") +
      ">要見直し</option>" +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="list-sort">並び順</label>' +
      '<select id="list-sort">' +
      '<option value="pinned_updated"' +
      (ui.sortBy === "pinned_updated" ? " selected" : "") +
      ">ピン優先・更新日順</option>" +
      '<option value="updated_desc"' +
      (ui.sortBy === "updated_desc" ? " selected" : "") +
      ">更新日が新しい順</option>" +
      '<option value="title_asc"' +
      (ui.sortBy === "title_asc" ? " selected" : "") +
      ">タイトル順</option>" +
      "</select>" +
      "</div>" +
      '<div><button type="button" id="btn-filter-reset" class="btn">条件クリア</button></div>' +
      "</div>" +
      '<div class="status-chips" role="group" aria-label="クイック絞り込み">' +
      '<button type="button" class="chip-btn' +
      (ui.filterStatus === "all" && !ui.filterPinnedOnly ? " active" : "") +
      '" data-chip="all">すべて (' +
      totalCount +
      ")</button>" +
      '<button type="button" class="chip-btn' +
      (ui.filterStatus === "published" && !ui.filterPinnedOnly ? " active" : "") +
      '" data-chip="published"><span class="chip-dot" style="background:#0f766e"></span>公開中 (' +
      publishedCount +
      ")</button>" +
      '<button type="button" class="chip-btn' +
      (ui.filterStatus === "draft" && !ui.filterPinnedOnly ? " active" : "") +
      '" data-chip="draft"><span class="chip-dot" style="background:#0369a1"></span>下書き (' +
      draftCount +
      ")</button>" +
      '<button type="button" class="chip-btn' +
      (ui.filterStatus === "review" && !ui.filterPinnedOnly ? " active" : "") +
      '" data-chip="review"><span class="chip-dot" style="background:#b45309"></span>要見直し (' +
      reviewCount +
      ")</button>" +
      '<button type="button" class="chip-btn' +
      (ui.filterPinnedOnly ? " active" : "") +
      '" data-chip="pinned">📌 ピン留めのみ (' +
      pinnedCount +
      ")</button>" +
      "</div>" +
      "</div>"

    var listBodyHtml = ""
    if (totalCount === 0) {
      listBodyHtml =
        '<div class="empty-state">' +
        "<p><strong>まだナレッジ・マニュアルが登録されていません。</strong><br />新規ページを作成するか、サンプルデータを再投入してお試しください。</p>" +
        '<div class="btn-row" style="justify-content:center">' +
        '<button type="button" class="btn btn-primary" data-action="new-page">＋ 最初のページを作成</button>' +
        '<button type="button" class="btn btn-secondary" data-action="restore-sample">🔁 サンプルデータを再投入</button>' +
        "</div>" +
        "</div>"
    } else if (filtered.length === 0) {
      listBodyHtml =
        '<div class="empty-state">' +
        "<p>検索・絞り込み条件に一致するページはありません。</p>" +
        '<button type="button" class="btn" data-action="reset-filters">絞り込み条件をクリア</button>' +
        "</div>"
    } else {
      var cards = filtered.map(function (p) {
        var stMeta = STATUS_META[p.status] || STATUS_META.published
        var isExpanded = Boolean(ui.expandedPageIds[p.id])
        var tagsHtml =
          p.tags && p.tags.length > 0
            ? '<div class="tag-list">' +
              p.tags
                .map(function (t) {
                  return '<span class="tag-pill">#' + escapeHtml(t) + "</span>"
                })
                .join("") +
              "</div>"
            : '<span class="field-help">なし</span>'

        var urlHtml = isSafeHttpUrl(p.relatedUrl)
          ? '<a class="meta-link" href="' +
            escapeHtml(p.relatedUrl) +
            '" target="_blank" rel="noopener noreferrer">' +
            escapeHtml(p.relatedUrl) +
            "</a>"
          : '<span class="field-help">未設定</span>'

        var bodySection = isExpanded
          ? '<div class="record-body-full">' + formatWikiBodyHtml(p.body) + "</div>"
          : '<p class="record-body-snippet">' + escapeHtml(createBodySnippet(p.body)) + "</p>"

        return (
          '<article class="record-card ' +
          stMeta.cardClass +
          (p.pinned ? " is-pinned" : "") +
          '" data-page-id="' +
          escapeHtml(p.id) +
          '">' +
          '<div class="record-top">' +
          '<div class="record-title-wrap">' +
          '<div class="record-id-row">' +
          '<span class="record-id">' +
          escapeHtml(p.id) +
          "</span>" +
          '<span class="badge badge-category">' +
          escapeHtml(getCategoryLabel(p.categoryId)) +
          "</span>" +
          "</div>" +
          '<h2 class="record-title">' +
          (p.pinned ? "📌 " : "") +
          escapeHtml(p.title) +
          "</h2>" +
          "</div>" +
          '<div class="record-badges">' +
          (p.pinned ? '<span class="badge badge-pin">📌 ピン留め</span>' : "") +
          '<span class="badge ' +
          stMeta.badgeClass +
          '">' +
          escapeHtml(stMeta.label) +
          "</span>" +
          "</div>" +
          "</div>" +
          '<div class="record-meta">' +
          '<div class="meta-item"><span class="meta-label">作成・更新担当</span><span class="meta-value">' +
          escapeHtml(p.author || "未設定") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">最終更新日</span><span class="meta-value">' +
          escapeHtml(p.updatedAt || "-") +
          "</span></div>" +
          '<div class="meta-item"><span class="meta-label">タグ</span>' +
          tagsHtml +
          "</div>" +
          '<div class="meta-item"><span class="meta-label">関連URL</span>' +
          urlHtml +
          "</div>" +
          "</div>" +
          '<div class="record-body-wrap">' +
          bodySection +
          '<div class="body-toggle-row">' +
          '<button type="button" class="btn btn-sm" data-action="toggle-expand" data-id="' +
          escapeHtml(p.id) +
          '">' +
          (isExpanded ? "▲ 本文を折りたたむ" : "▼ 本文をすべて見る") +
          "</button>" +
          "</div>" +
          "</div>" +
          '<div class="record-footer">' +
          '<div class="quick-status-wrap">' +
          '<label class="field-label" for="qs-' +
          escapeHtml(p.id) +
          '">ステータス変更：</label>' +
          '<select id="qs-' +
          escapeHtml(p.id) +
          '" class="quick-status-select" data-action="quick-status" data-id="' +
          escapeHtml(p.id) +
          '">' +
          '<option value="published"' +
          (p.status === "published" ? " selected" : "") +
          ">公開中</option>" +
          '<option value="draft"' +
          (p.status === "draft" ? " selected" : "") +
          ">下書き</option>" +
          '<option value="review"' +
          (p.status === "review" ? " selected" : "") +
          ">要見直し</option>" +
          "</select>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm' +
          (p.pinned ? " btn-warning" : "") +
          '" data-action="toggle-pin" data-id="' +
          escapeHtml(p.id) +
          '">' +
          (p.pinned ? "📌 ピン解除" : "📌 ピン留め") +
          "</button>" +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-page" data-id="' +
          escapeHtml(p.id) +
          '">✏️ 編集</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-action="delete-page" data-id="' +
          escapeHtml(p.id) +
          '">🗑️ 削除</button>' +
          "</div>" +
          "</div>" +
          "</article>"
        )
      })

      listBodyHtml =
        '<div class="result-summary">' +
        "<span>表示件数：<strong>" +
        filtered.length +
        "</strong> / " +
        totalCount +
        " 件</span>" +
        '<button type="button" class="btn btn-primary btn-sm" data-action="new-page">＋ 新規ページ作成</button>' +
        "</div>" +
        '<div class="record-list">' +
        cards.join("") +
        "</div>"
    }

    panel.innerHTML = kpiHtml + filterHtml + listBodyHtml
    bindListPanelEvents()
  }

  function bindListPanelEvents() {
    var searchInput = document.getElementById("list-search")
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        ui.search = searchInput.value
        var cursorPos = searchInput.selectionStart
        renderListPanel()
        var nextInput = document.getElementById("list-search")
        if (nextInput) {
          nextInput.focus()
          try {
            nextInput.setSelectionRange(cursorPos, cursorPos)
          } catch (e) {
            // Ignore
          }
        }
      })
    }

    var catSelect = document.getElementById("list-category")
    if (catSelect) {
      catSelect.addEventListener("change", function () {
        ui.filterCategory = catSelect.value
        renderListPanel()
      })
    }

    var statusSelect = document.getElementById("list-status")
    if (statusSelect) {
      statusSelect.addEventListener("change", function () {
        ui.filterStatus = statusSelect.value
        ui.filterPinnedOnly = false
        renderListPanel()
      })
    }

    var sortSelect = document.getElementById("list-sort")
    if (sortSelect) {
      sortSelect.addEventListener("change", function () {
        ui.sortBy = sortSelect.value
        renderListPanel()
      })
    }

    var resetBtn = document.getElementById("btn-filter-reset")
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        resetFilters()
      })
    }

    var panel = document.getElementById("panel-list")
    if (!panel) return

    panel.querySelectorAll("[data-chip]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var val = chip.getAttribute("data-chip")
        if (val === "pinned") {
          ui.filterPinnedOnly = !ui.filterPinnedOnly
        } else {
          ui.filterStatus = val
          ui.filterPinnedOnly = false
        }
        renderListPanel()
      })
    })

    panel.querySelectorAll("[data-action='quick-status']").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var id = sel.getAttribute("data-id")
        var page = state.pages.find(function (p) {
          return p.id === id
        })
        if (!page) return
        page.status = sel.value
        page.updatedAt = formatDateYMD(new Date())
        saveState()
        renderListPanel()
        showToast(
          "「" +
            page.title +
            "」のステータスを「" +
            STATUS_META[page.status].label +
            "」に変更しました。",
        )
      })
    })

    panel.querySelectorAll("[data-action='toggle-expand']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id")
        ui.expandedPageIds[id] = !ui.expandedPageIds[id]
        renderListPanel()
      })
    })

    panel.querySelectorAll("[data-action='toggle-pin']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id")
        var page = state.pages.find(function (p) {
          return p.id === id
        })
        if (!page) return
        page.pinned = !page.pinned
        saveState()
        renderListPanel()
        showToast(
          page.pinned ? "「" + page.title + "」をピン留めしました。" : "ピン留めを解除しました。",
        )
      })
    })

    panel.querySelectorAll("[data-action='edit-page']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id")
        startEditPage(id)
      })
    })

    panel.querySelectorAll("[data-action='delete-page']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id")
        var page = state.pages.find(function (p) {
          return p.id === id
        })
        if (!page) return
        if (
          !window.confirm(
            "ページ「" +
              page.title +
              "」（" +
              page.id +
              "）を削除しますか？\nこの操作は取り消せません。",
          )
        ) {
          return
        }
        state.pages = state.pages.filter(function (p) {
          return p.id !== id
        })
        delete ui.expandedPageIds[id]
        if (ui.editingPageId === id) {
          ui.editingPageId = null
          ui.formDraft = null
        }
        saveState()
        renderListPanel()
        showToast("ページ「" + page.title + "」を削除しました。")
      })
    })

    panel.querySelectorAll("[data-action='new-page']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        startNewPage()
      })
    })

    panel.querySelectorAll("[data-action='reset-filters']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        resetFilters()
      })
    })

    panel.querySelectorAll("[data-action='restore-sample']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        restoreSampleData()
      })
    })
  }

  function resetFilters() {
    ui.search = ""
    ui.filterCategory = "all"
    ui.filterStatus = "all"
    ui.filterPinnedOnly = false
    ui.sortBy = "pinned_updated"
    renderListPanel()
  }

  function startNewPage() {
    ui.editingPageId = null
    ui.formDraft = null
    switchTab("form")
  }

  function startEditPage(pageId) {
    var page = state.pages.find(function (p) {
      return p.id === pageId
    })
    if (!page) return
    ui.editingPageId = page.id
    ui.formDraft = {
      title: page.title,
      categoryId: page.categoryId,
      status: page.status,
      author: page.author,
      tagsText: (page.tags || []).join(", "),
      pinned: Boolean(page.pinned),
      relatedUrl: page.relatedUrl || "",
      body: page.body || "",
    }
    switchTab("form")
  }

  function getActiveFormValues() {
    if (ui.formDraft) return ui.formDraft
    return {
      title: "",
      categoryId: state.categories[0] ? state.categories[0].id : "",
      status: "published",
      author: "",
      tagsText: "",
      pinned: false,
      relatedUrl: "",
      body: "",
    }
  }

  function renderFormPanel() {
    var panel = document.getElementById("panel-form")
    if (!panel) return

    // If editing target was deleted externally, clear edit mode
    if (
      ui.editingPageId &&
      !state.pages.some(function (p) {
        return p.id === ui.editingPageId
      })
    ) {
      ui.editingPageId = null
      ui.formDraft = null
    }

    var values = getActiveFormValues()
    var isEditing = Boolean(ui.editingPageId)

    var categoryOptions = []
    if (state.categories.length === 0) {
      categoryOptions.push('<option value="">（カテゴリ未登録：未分類として保存）</option>')
    } else {
      categoryOptions.push('<option value="">（未分類）</option>')
      state.categories.forEach(function (c) {
        categoryOptions.push(
          '<option value="' +
            escapeHtml(c.id) +
            '"' +
            (values.categoryId === c.id ? " selected" : "") +
            ">" +
            escapeHtml((c.icon ? c.icon + " " : "") + c.name) +
            "</option>",
        )
      })
    }

    var templateOptions = []
    if (state.templates.length === 0) {
      templateOptions.push('<option value="">（テンプレート未登録）</option>')
    } else {
      state.templates.forEach(function (t) {
        templateOptions.push(
          '<option value="' + escapeHtml(t.id) + '">' + escapeHtml(t.name) + "</option>",
        )
      })
    }

    var editBannerHtml = isEditing
      ? '<div class="edit-banner">' +
        "<span>✏️ 編集中：<strong>" +
        escapeHtml(ui.editingPageId) +
        " / " +
        escapeHtml(values.title) +
        "</strong></span>" +
        '<button type="button" id="btn-cancel-edit-page" class="btn btn-sm">新規作成に戻る</button>' +
        "</div>"
      : ""

    panel.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">' +
      (isEditing ? "✏️ ページを編集" : "✏️ 新規ナレッジ・マニュアルを作成") +
      "</h2>" +
      '<p class="card-subtitle">見出し（##）・箇条書き（-）・チェックリスト（- [ ]）をそのまま書いて社内Wikiとして管理できます。</p>' +
      "</div>" +
      "</div>" +
      editBannerHtml +
      '<div class="template-bar">' +
      '<div class="field-group">' +
      '<label class="field-label" for="form-template-select">テンプレートからひな形を挿入</label>' +
      '<select id="form-template-select"' +
      (state.templates.length === 0 ? " disabled" : "") +
      ">" +
      templateOptions.join("") +
      "</select>" +
      "</div>" +
      '<button type="button" id="btn-insert-template" class="btn btn-secondary"' +
      (state.templates.length === 0 ? " disabled" : "") +
      ">📄 テンプレートから挿入</button>" +
      "</div>" +
      '<form id="page-form" class="form-grid">' +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="form-title">タイトル<span class="req">*</span></label>' +
      '<input type="text" id="form-title" required placeholder="例：新入社員オンボーディング手順書" value="' +
      escapeHtml(values.title) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="form-category">カテゴリ</label>' +
      '<select id="form-category">' +
      categoryOptions.join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="form-status">ステータス<span class="req">*</span></label>' +
      '<select id="form-status">' +
      '<option value="published"' +
      (values.status === "published" ? " selected" : "") +
      ">公開中</option>" +
      '<option value="draft"' +
      (values.status === "draft" ? " selected" : "") +
      ">下書き</option>" +
      '<option value="review"' +
      (values.status === "review" ? " selected" : "") +
      ">要見直し</option>" +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="form-author">作成・更新担当</label>' +
      '<input type="text" id="form-author" placeholder="例：総務部 佐藤" value="' +
      escapeHtml(values.author) +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="form-tags">タグ（カンマ区切り）</label>' +
      '<input type="text" id="form-tags" placeholder="例：新入社員, 必須, マニュアル" value="' +
      escapeHtml(values.tagsText) +
      '" />' +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="form-url">関連URL（任意）</label>' +
      '<input type="url" id="form-url" placeholder="https://example.com/..." value="' +
      escapeHtml(values.relatedUrl) +
      '" />' +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="checkbox-row">' +
      '<input type="checkbox" id="form-pinned"' +
      (values.pinned ? " checked" : "") +
      " />" +
      "<span>📌 一覧の上部にピン留めして固定表示する</span>" +
      "</label>" +
      "</div>" +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="form-body">本文（見出し・箇条書き・チェックリスト対応）</label>' +
      '<div class="editor-toolbar">' +
      '<button type="button" class="btn btn-sm" data-snippet="heading">＋ ## 見出し</button>' +
      '<button type="button" class="btn btn-sm" data-snippet="bullet">＋ 箇条書き</button>' +
      '<button type="button" class="btn btn-sm" data-snippet="check">＋ チェックリスト</button>' +
      "</div>" +
      '<textarea id="form-body" class="body-textarea" placeholder="## 目的&#10;- 箇条書き&#10;- [ ] チェック項目">' +
      escapeHtml(values.body) +
      "</textarea>" +
      "</div>" +
      '<div class="btn-row form-full">' +
      '<button type="submit" class="btn btn-primary">' +
      (isEditing ? "💾 変更を更新する" : "💾 ページを保存する") +
      "</button>" +
      '<button type="button" id="btn-form-clear" class="btn">入力をクリア</button>' +
      "</div>" +
      "</form>" +
      "</div>"

    bindFormPanelEvents()
  }

  function readFormInputs() {
    var titleEl = document.getElementById("form-title")
    var catEl = document.getElementById("form-category")
    var statusEl = document.getElementById("form-status")
    var authorEl = document.getElementById("form-author")
    var tagsEl = document.getElementById("form-tags")
    var urlEl = document.getElementById("form-url")
    var pinnedEl = document.getElementById("form-pinned")
    var bodyEl = document.getElementById("form-body")

    return {
      title: titleEl ? titleEl.value : "",
      categoryId: catEl ? catEl.value : "",
      status: statusEl ? statusEl.value : "published",
      author: authorEl ? authorEl.value : "",
      tagsText: tagsEl ? tagsEl.value : "",
      relatedUrl: urlEl ? urlEl.value : "",
      pinned: pinnedEl ? pinnedEl.checked : false,
      body: bodyEl ? bodyEl.value : "",
    }
  }

  function bindFormPanelEvents() {
    var form = document.getElementById("page-form")
    var cancelEditBtn = document.getElementById("btn-cancel-edit-page")
    var clearBtn = document.getElementById("btn-form-clear")
    var insertTplBtn = document.getElementById("btn-insert-template")

    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", function () {
        if (!window.confirm("編集を中止して新規作成フォームへ戻りますか？")) return
        ui.editingPageId = null
        ui.formDraft = null
        renderFormPanel()
      })
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        var cur = readFormInputs()
        var hasContent =
          cur.title.trim() || cur.body.trim() || cur.author.trim() || cur.tagsText.trim()
        if (hasContent && !window.confirm("入力中の内容をクリアしますか？")) return
        ui.editingPageId = null
        ui.formDraft = null
        renderFormPanel()
        showToast("入力フォームをクリアしました。")
      })
    }

    if (insertTplBtn) {
      insertTplBtn.addEventListener("click", function () {
        var sel = document.getElementById("form-template-select")
        if (!sel || !sel.value) return
        var tpl = state.templates.find(function (t) {
          return t.id === sel.value
        })
        if (!tpl) return
        var bodyEl = document.getElementById("form-body")
        var catEl = document.getElementById("form-category")
        if (bodyEl && bodyEl.value.trim()) {
          if (
            !window.confirm("現在の本文にテンプレート「" + tpl.name + "」を上書き挿入しますか？")
          ) {
            return
          }
        }
        if (bodyEl) bodyEl.value = tpl.body
        if (catEl && tpl.defaultCategoryId && getCategoryById(tpl.defaultCategoryId)) {
          catEl.value = tpl.defaultCategoryId
        }
        ui.formDraft = readFormInputs()
        showToast("テンプレート「" + tpl.name + "」を挿入しました。")
      })
    }

    var panel = document.getElementById("panel-form")
    if (panel) {
      panel.querySelectorAll("[data-snippet]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var kind = btn.getAttribute("data-snippet")
          var bodyEl = document.getElementById("form-body")
          if (!bodyEl) return
          var snippet =
            kind === "heading"
              ? "## 見出しタイトル\n"
              : kind === "bullet"
                ? "- 箇条書き項目\n"
                : "- [ ] チェック項目\n"
          var start = bodyEl.selectionStart || bodyEl.value.length
          var end = bodyEl.selectionEnd || bodyEl.value.length
          var before = bodyEl.value.slice(0, start)
          var after = bodyEl.value.slice(end)
          var prefix = before && !before.endsWith("\n") ? "\n" : ""
          bodyEl.value = before + prefix + snippet + after
          bodyEl.focus()
          var newPos = (before + prefix + snippet).length
          try {
            bodyEl.setSelectionRange(newPos, newPos)
          } catch (e) {
            // Ignore
          }
          ui.formDraft = readFormInputs()
        })
      })
    }

    if (form) {
      form.addEventListener("input", function () {
        ui.formDraft = readFormInputs()
      })
      form.addEventListener("change", function () {
        ui.formDraft = readFormInputs()
      })
      form.addEventListener("submit", function (e) {
        e.preventDefault()
        var vals = readFormInputs()
        var title = vals.title.trim()
        if (!title) {
          showToast("タイトルを入力してください。")
          return
        }
        var relatedUrl = vals.relatedUrl.trim()
        if (relatedUrl && !isSafeHttpUrl(relatedUrl)) {
          showToast("関連URLは http:// または https:// から始まる形式で入力してください。")
          return
        }
        var tags = vals.tagsText
          .split(/[,、]/)
          .map(function (t) {
            return t.trim()
          })
          .filter(Boolean)

        var today = formatDateYMD(new Date())

        if (ui.editingPageId) {
          var target = state.pages.find(function (p) {
            return p.id === ui.editingPageId
          })
          if (target) {
            target.title = title
            target.categoryId = vals.categoryId
            target.status = STATUS_META[vals.status] ? vals.status : "published"
            target.author = vals.author.trim()
            target.tags = tags
            target.pinned = Boolean(vals.pinned)
            target.relatedUrl = relatedUrl
            target.body = vals.body
            target.updatedAt = today
            saveState()
            ui.editingPageId = null
            ui.formDraft = null
            switchTab("list")
            showToast("ページ「" + title + "」を更新しました。")
            return
          }
        }

        var newPage = {
          id: generateNextPageId(),
          title: title,
          categoryId: vals.categoryId,
          status: STATUS_META[vals.status] ? vals.status : "published",
          author: vals.author.trim(),
          tags: tags,
          pinned: Boolean(vals.pinned),
          relatedUrl: relatedUrl,
          updatedAt: today,
          body: vals.body,
        }
        state.pages.unshift(newPage)
        saveState()
        ui.editingPageId = null
        ui.formDraft = null
        switchTab("list")
        showToast("新規ページ「" + title + "」（" + newPage.id + "）を保存しました。")
      })
    }
  }

  function renderMasterPanel() {
    var panel = document.getElementById("panel-master")
    if (!panel) return

    var editingCat = ui.editingCategoryId
      ? state.categories.find(function (c) {
          return c.id === ui.editingCategoryId
        }) || null
      : null
    if (ui.editingCategoryId && !editingCat) ui.editingCategoryId = null

    var editingTpl = ui.editingTemplateId
      ? state.templates.find(function (t) {
          return t.id === ui.editingTemplateId
        }) || null
      : null
    if (ui.editingTemplateId && !editingTpl) ui.editingTemplateId = null

    // Category list
    var catItemsHtml =
      state.categories.length === 0
        ? '<div class="empty-state"><p>カテゴリが登録されていません。下のフォームから追加してください。</p></div>'
        : '<div class="master-list">' +
          state.categories
            .map(function (c) {
              var usedCount = state.pages.filter(function (p) {
                return p.categoryId === c.id
              }).length
              return (
                '<div class="master-item" data-cat-id="' +
                escapeHtml(c.id) +
                '">' +
                '<div class="master-info">' +
                '<div class="master-title-row">' +
                '<span class="master-icon">' +
                escapeHtml(c.icon || "📁") +
                "</span>" +
                '<span class="master-name">' +
                escapeHtml(c.name) +
                "</span>" +
                '<span class="badge badge-category">' +
                usedCount +
                "件</span>" +
                "</div>" +
                '<div class="master-desc">' +
                escapeHtml(c.description || "（説明なし）") +
                "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-cat" data-id="' +
                escapeHtml(c.id) +
                '">編集</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-cat" data-id="' +
                escapeHtml(c.id) +
                '">削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"

    // Template list
    var tplItemsHtml =
      state.templates.length === 0
        ? '<div class="empty-state"><p>テンプレートが登録されていません。下のフォームから追加してください。</p></div>'
        : '<div class="master-list">' +
          state.templates
            .map(function (t) {
              var defCatLabel = t.defaultCategoryId
                ? getCategoryLabel(t.defaultCategoryId)
                : "指定なし"
              return (
                '<div class="master-item" data-tpl-id="' +
                escapeHtml(t.id) +
                '">' +
                '<div class="master-info">' +
                '<div class="master-title-row">' +
                '<span class="master-name">📄 ' +
                escapeHtml(t.name) +
                "</span>" +
                '<span class="badge badge-category">' +
                escapeHtml(defCatLabel) +
                "</span>" +
                "</div>" +
                '<div class="master-desc">' +
                escapeHtml(createBodySnippet(t.body)) +
                "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                '<button type="button" class="btn btn-secondary btn-sm" data-action="edit-tpl" data-id="' +
                escapeHtml(t.id) +
                '">編集</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-action="delete-tpl" data-id="' +
                escapeHtml(t.id) +
                '">削除</button>' +
                "</div>" +
                "</div>"
              )
            })
            .join("") +
          "</div>"

    var tplCatOptions = ['<option value="">指定なし</option>']
    state.categories.forEach(function (c) {
      tplCatOptions.push(
        '<option value="' +
          escapeHtml(c.id) +
          '"' +
          (editingTpl && editingTpl.defaultCategoryId === c.id ? " selected" : "") +
          ">" +
          escapeHtml((c.icon ? c.icon + " " : "") + c.name) +
          "</option>",
      )
    })

    panel.innerHTML =
      '<div class="master-grid">' +
      // Left: Category Master
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">🗂️ カテゴリマスタ</h2>' +
      '<p class="card-subtitle">部署別・業務別のカテゴリを追加・編集・削除できます。</p>' +
      "</div>" +
      "</div>" +
      catItemsHtml +
      (editingCat
        ? '<div class="edit-banner"><span>編集中：<strong>' +
          escapeHtml(editingCat.name) +
          '</strong></span><button type="button" id="btn-cancel-cat" class="btn btn-sm">キャンセル</button></div>'
        : "") +
      '<form id="cat-form" class="master-form">' +
      '<div class="master-form-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="cat-name">カテゴリ名<span class="req">*</span></label>' +
      '<input type="text" id="cat-name" required placeholder="例：総務・経理・申請手続き" value="' +
      escapeHtml(editingCat ? editingCat.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cat-icon">アイコン絵文字</label>' +
      '<input type="text" id="cat-icon" placeholder="📁" maxlength="4" value="' +
      escapeHtml(editingCat ? editingCat.icon : "📁") +
      '" />' +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="cat-desc">説明</label>' +
      '<input type="text" id="cat-desc" placeholder="このカテゴリに含めるドキュメントの説明" value="' +
      escapeHtml(editingCat ? editingCat.description : "") +
      '" />' +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingCat ? "💾 カテゴリを更新" : "＋ カテゴリを追加") +
      "</button>" +
      (editingCat
        ? '<button type="button" id="btn-cancel-cat-2" class="btn">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      // Right: Page Templates
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">📄 ページテンプレート</h2>' +
      '<p class="card-subtitle">議事録・マニュアル等のひな形を登録すると作成時にワンクリック挿入できます。</p>' +
      "</div>" +
      "</div>" +
      tplItemsHtml +
      (editingTpl
        ? '<div class="edit-banner"><span>編集中：<strong>' +
          escapeHtml(editingTpl.name) +
          '</strong></span><button type="button" id="btn-cancel-tpl" class="btn btn-sm">キャンセル</button></div>'
        : "") +
      '<form id="tpl-form" class="master-form">' +
      '<div class="field-group">' +
      '<label class="field-label" for="tpl-name">テンプレート名<span class="req">*</span></label>' +
      '<input type="text" id="tpl-name" required placeholder="例：業務マニュアル標準ひな形" value="' +
      escapeHtml(editingTpl ? editingTpl.name : "") +
      '" />' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tpl-cat">デフォルトカテゴリ</label>' +
      '<select id="tpl-cat">' +
      tplCatOptions.join("") +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="tpl-body">ひな形本文<span class="req">*</span></label>' +
      '<textarea id="tpl-body" required placeholder="## 見出し&#10;- [ ] チェック項目">' +
      escapeHtml(editingTpl ? editingTpl.body : "") +
      "</textarea>" +
      "</div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary">' +
      (editingTpl ? "💾 テンプレートを更新" : "＋ テンプレートを追加") +
      "</button>" +
      (editingTpl
        ? '<button type="button" id="btn-cancel-tpl-2" class="btn">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"

    bindMasterPanelEvents()
  }

  function bindMasterPanelEvents() {
    var panel = document.getElementById("panel-master")
    if (!panel) return

    panel.querySelectorAll("[data-action='edit-cat']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.editingCategoryId = btn.getAttribute("data-id")
        renderMasterPanel()
      })
    })

    panel.querySelectorAll("[data-action='delete-cat']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id")
        var cat = getCategoryById(id)
        if (!cat) return
        var usedCount = state.pages.filter(function (p) {
          return p.categoryId === id
        }).length
        var msg =
          "カテゴリ「" +
          cat.name +
          "」を削除しますか？" +
          (usedCount > 0
            ? "\n※このカテゴリが設定されたページが " +
              usedCount +
              " 件あります（削除後は「未分類」表示になります）。"
            : "")
        if (!window.confirm(msg)) return
        state.categories = state.categories.filter(function (c) {
          return c.id !== id
        })
        if (ui.editingCategoryId === id) ui.editingCategoryId = null
        if (ui.filterCategory === id) ui.filterCategory = "all"
        saveState()
        renderMasterPanel()
        showToast("カテゴリ「" + cat.name + "」を削除しました。")
      })
    })

    var cancelCatHandler = function () {
      ui.editingCategoryId = null
      renderMasterPanel()
    }
    var cancelCat1 = document.getElementById("btn-cancel-cat")
    var cancelCat2 = document.getElementById("btn-cancel-cat-2")
    if (cancelCat1) cancelCat1.addEventListener("click", cancelCatHandler)
    if (cancelCat2) cancelCat2.addEventListener("click", cancelCatHandler)

    var catForm = document.getElementById("cat-form")
    if (catForm) {
      catForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("cat-name").value.trim()
        var icon = document.getElementById("cat-icon").value.trim() || "📁"
        var desc = document.getElementById("cat-desc").value.trim()
        if (!name) {
          showToast("カテゴリ名を入力してください。")
          return
        }
        if (ui.editingCategoryId) {
          var target = getCategoryById(ui.editingCategoryId)
          if (target) {
            target.name = name
            target.icon = icon
            target.description = desc
            saveState()
            ui.editingCategoryId = null
            renderMasterPanel()
            showToast("カテゴリ「" + name + "」を更新しました。")
            return
          }
        }
        state.categories.push({
          id: generateUniqueId("cat"),
          name: name,
          icon: icon,
          description: desc,
        })
        saveState()
        renderMasterPanel()
        showToast("カテゴリ「" + name + "」を追加しました。")
      })
    }

    panel.querySelectorAll("[data-action='edit-tpl']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.editingTemplateId = btn.getAttribute("data-id")
        renderMasterPanel()
      })
    })

    panel.querySelectorAll("[data-action='delete-tpl']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id")
        var tpl = state.templates.find(function (t) {
          return t.id === id
        })
        if (!tpl) return
        if (!window.confirm("テンプレート「" + tpl.name + "」を削除しますか？")) return
        state.templates = state.templates.filter(function (t) {
          return t.id !== id
        })
        if (ui.editingTemplateId === id) ui.editingTemplateId = null
        saveState()
        renderMasterPanel()
        showToast("テンプレート「" + tpl.name + "」を削除しました。")
      })
    })

    var cancelTplHandler = function () {
      ui.editingTemplateId = null
      renderMasterPanel()
    }
    var cancelTpl1 = document.getElementById("btn-cancel-tpl")
    var cancelTpl2 = document.getElementById("btn-cancel-tpl-2")
    if (cancelTpl1) cancelTpl1.addEventListener("click", cancelTplHandler)
    if (cancelTpl2) cancelTpl2.addEventListener("click", cancelTplHandler)

    var tplForm = document.getElementById("tpl-form")
    if (tplForm) {
      tplForm.addEventListener("submit", function (e) {
        e.preventDefault()
        var name = document.getElementById("tpl-name").value.trim()
        var defaultCategoryId = document.getElementById("tpl-cat").value
        var body = document.getElementById("tpl-body").value
        if (!name || !body.trim()) {
          showToast("テンプレート名とひな形本文を入力してください。")
          return
        }
        if (ui.editingTemplateId) {
          var target = state.templates.find(function (t) {
            return t.id === ui.editingTemplateId
          })
          if (target) {
            target.name = name
            target.defaultCategoryId = defaultCategoryId
            target.body = body
            saveState()
            ui.editingTemplateId = null
            renderMasterPanel()
            showToast("テンプレート「" + name + "」を更新しました。")
            return
          }
        }
        state.templates.push({
          id: generateUniqueId("tpl"),
          name: name,
          defaultCategoryId: defaultCategoryId,
          body: body,
        })
        saveState()
        renderMasterPanel()
        showToast("テンプレート「" + name + "」を追加しました。")
      })
    }
  }

  function renderDataPanel() {
    var panel = document.getElementById("panel-data")
    if (!panel) return

    var fsDesc = fsState.supported
      ? fsState.dirHandle
        ? "現在フォルダ「" +
          escapeHtml(fsState.folderName) +
          "」内の " +
          escapeHtml(DATA_FILE_NAME) +
          " に自動保存しています。"
        : "PC版 Chrome / Edge では、パソコン内のフォルダを指定すると変更のたびにJSONファイルへ自動保存できます（ブラウザ履歴削除でもデータが消えません）。"
      : "現在ご利用のブラウザはフォルダ自動保存に未対応のため、ブラウザ内（localStorage）に自動保存しています。定期的なJSONバックアップをご利用ください。"

    var fsButtons = fsState.supported
      ? '<div class="btn-row">' +
        '<button type="button" id="btn-data-fs-connect" class="btn btn-primary">📁 保存先フォルダを選択</button>' +
        (fsState.savedHandle && !fsState.dirHandle
          ? '<button type="button" id="btn-data-fs-reconnect" class="btn btn-warning">🔄 前回フォルダへ再接続</button>'
          : "") +
        (fsState.dirHandle || fsState.savedHandle
          ? '<button type="button" id="btn-data-fs-disconnect" class="btn">🔌 連携を解除</button>'
          : "") +
        "</div>"
      : ""

    panel.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      "<div>" +
      '<h2 class="card-title">⚙️ データ管理・バックアップ</h2>' +
      '<p class="card-subtitle">現在の登録件数：ページ ' +
      state.pages.length +
      " 件 ／ カテゴリ " +
      state.categories.length +
      " 件 ／ テンプレート " +
      state.templates.length +
      " 件</p>" +
      "</div>" +
      "</div>" +
      '<div class="data-grid">' +
      '<div class="data-box">' +
      "<h3>📁 PCフォルダ自動保存（Chrome / Edge）</h3>" +
      "<p>" +
      fsDesc +
      "</p>" +
      fsButtons +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📊 CSVエクスポート（Excel対応・UTF-8 BOM付）</h3>" +
      "<p>現在登録されているすべてのナレッジ・マニュアル一覧を、Excelで文字化けせずに開けるCSVファイルとして出力します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-export-csv" class="btn btn-secondary">📊 CSVをダウンロード</button>' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>💾 JSONバックアップ出力・復元</h3>" +
      "<p>ページ・カテゴリ・テンプレートの全データを1つのJSONファイルで保存・復元できます。別PCへの移行や社員への配布にも使えます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-export-json" class="btn btn-primary">⬇️ JSONバックアップを保存</button>' +
      '<label class="btn file-input-label">' +
      "⬆️ JSONファイルを読み込む" +
      '<input type="file" id="input-import-json" class="file-input-hidden" accept=".json,application/json" />' +
      "</label>" +
      "</div>" +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>⚠️ サンプル再投入・データ初期化</h3>" +
      "<p>体験用の初期サンプル（ページ6件・カテゴリ4件・テンプレート3件）へ戻すか、全データを0件に初期化します。</p>" +
      '<div class="btn-row">' +
      '<button type="button" id="btn-restore-sample" class="btn btn-warning">🔁 サンプルデータを再投入</button>' +
      '<button type="button" id="btn-clear-all" class="btn btn-danger">🗑️ 全データを初期化</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>"

    bindDataPanelEvents()
  }

  function downloadFile(filename, content, mimeType) {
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

  function escapeCsvCell(val) {
    var s = String(val == null ? "" : val)
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"'
    }
    return s
  }

  function exportCsv() {
    var headers = [
      "ID",
      "タイトル",
      "カテゴリ",
      "ステータス",
      "担当",
      "ピン留め",
      "タグ",
      "関連URL",
      "更新日",
      "本文",
    ]
    var rows = [headers.map(escapeCsvCell).join(",")]
    state.pages.forEach(function (p) {
      var stLabel = STATUS_META[p.status] ? STATUS_META[p.status].label : p.status
      var row = [
        p.id,
        p.title,
        getCategoryLabel(p.categoryId),
        stLabel,
        p.author || "",
        p.pinned ? "ピン留め" : "",
        (p.tags || []).join(" / "),
        p.relatedUrl || "",
        p.updatedAt || "",
        p.body || "",
      ]
      rows.push(row.map(escapeCsvCell).join(","))
    })
    var bom = "\uFEFF"
    var stamp = formatDateYMD(new Date()).replace(/-/g, "")
    downloadFile(
      "notion-daitai-pages-" + stamp + ".csv",
      bom + rows.join("\r\n"),
      "text/csv;charset=utf-8",
    )
    showToast("CSVファイル（" + state.pages.length + "件）をダウンロードしました。")
  }

  function exportJson() {
    var payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      categories: state.categories,
      templates: state.templates,
      pages: state.pages,
    }
    var stamp = formatDateYMD(new Date()).replace(/-/g, "")
    downloadFile(
      "notion-daitai-backup-" + stamp + ".json",
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップをダウンロードしました。")
  }

  function restoreSampleData() {
    if (
      !window.confirm(
        "現在のデータを上書きして、サンプルデータ（ページ6件・カテゴリ4件・テンプレート3件）を再投入しますか？",
      )
    ) {
      return
    }
    state = createSampleData()
    ui.search = ""
    ui.filterCategory = "all"
    ui.filterStatus = "all"
    ui.filterPinnedOnly = false
    ui.expandedPageIds = {}
    ui.editingPageId = null
    ui.formDraft = null
    ui.editingCategoryId = null
    ui.editingTemplateId = null
    saveState()
    renderAll()
    showToast("サンプルデータを再投入しました。")
  }

  function clearAllData() {
    if (
      !window.confirm(
        "登録されているすべてのページ・カテゴリ・テンプレートを完全に削除し、0件に初期化しますか？\n必要であれば先にJSONバックアップを保存してください。",
      )
    ) {
      return
    }
    state = createEmptyData()
    ui.search = ""
    ui.filterCategory = "all"
    ui.filterStatus = "all"
    ui.filterPinnedOnly = false
    ui.expandedPageIds = {}
    ui.editingPageId = null
    ui.formDraft = null
    ui.editingCategoryId = null
    ui.editingTemplateId = null
    saveState()
    renderAll()
    showToast("全データを初期化しました（0件）。")
  }

  function bindDataPanelEvents() {
    var btnConnect = document.getElementById("btn-data-fs-connect")
    var btnReconnect = document.getElementById("btn-data-fs-reconnect")
    var btnDisconnect = document.getElementById("btn-data-fs-disconnect")
    var btnCsv = document.getElementById("btn-export-csv")
    var btnJson = document.getElementById("btn-export-json")
    var inputImport = document.getElementById("input-import-json")
    var btnSample = document.getElementById("btn-restore-sample")
    var btnClear = document.getElementById("btn-clear-all")

    if (btnConnect) btnConnect.addEventListener("click", connectPcFolder)
    if (btnReconnect) btnReconnect.addEventListener("click", reconnectPcFolder)
    if (btnDisconnect) btnDisconnect.addEventListener("click", disconnectPcFolder)
    if (btnCsv) btnCsv.addEventListener("click", exportCsv)
    if (btnJson) btnJson.addEventListener("click", exportJson)
    if (btnSample) btnSample.addEventListener("click", restoreSampleData)
    if (btnClear) btnClear.addEventListener("click", clearAllData)

    if (inputImport) {
      inputImport.addEventListener("change", function () {
        var file = inputImport.files && inputImport.files[0]
        if (!file) return
        var reader = new FileReader()
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || ""))
            var normalized = normalizeState(parsed)
            if (!normalized) {
              showToast("JSONファイルの形式が正しくありません。")
              inputImport.value = ""
              return
            }
            if (
              !window.confirm(
                "JSONバックアップ（ページ " +
                  normalized.pages.length +
                  " 件・カテゴリ " +
                  normalized.categories.length +
                  " 件・テンプレート " +
                  normalized.templates.length +
                  " 件）で現在のデータを上書き復元しますか？",
              )
            ) {
              inputImport.value = ""
              return
            }
            state = normalized
            ui.editingPageId = null
            ui.formDraft = null
            ui.editingCategoryId = null
            ui.editingTemplateId = null
            ui.expandedPageIds = {}
            saveState()
            renderAll()
            showToast("JSONバックアップを復元しました。")
          } catch (err) {
            showToast("JSONファイルの読み込みに失敗しました。")
          }
          inputImport.value = ""
        }
        reader.readAsText(file, "utf-8")
      })
    }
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

    var headerNewBtn = document.getElementById("btn-header-new")
    if (headerNewBtn) {
      headerNewBtn.addEventListener("click", function () {
        startNewPage()
      })
    }

    var storageBar = document.getElementById("storage-bar")
    if (storageBar) {
      storageBar.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-action]")
        if (!btn) return
        var action = btn.getAttribute("data-action")
        if (action === "fs-connect") connectPcFolder()
        else if (action === "fs-reconnect") reconnectPcFolder()
        else if (action === "fs-disconnect") disconnectPcFolder()
        else if (action === "goto-data") switchTab("data")
      })
    }
  }

  // Initialize
  bindGlobalEvents()
  renderAll()

  loadPersistedDirHandle().then(function (saved) {
    if (saved) {
      fsState.savedHandle = saved
      renderStorageBar()
      if (activeTab === "data") renderDataPanel()
    }
  })
})()
