;(function () {
  "use strict"

  var STORAGE_KEY = "mieruca_seo_daitai_v1"
  var DATA_FILE_NAME = "mieruca-seo-daitai-data.json"
  var FS_DB_NAME = "mieruca_seo_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var STATUS_LIST = [
    { id: "st-plan", name: "構成案作成中", color: "#0369a1", isDone: false },
    { id: "st-rewrite", name: "要リライト", color: "#b91c1c", isDone: false },
    { id: "st-writing", name: "執筆・改修中", color: "#b45309", isDone: false },
    { id: "st-review", name: "共起語チェック待ち", color: "#7c3aed", isDone: false },
    { id: "st-done", name: "公開・リライト完了", color: "#15803d", isDone: true },
  ]

  var currentTab = "list"
  var editingArticleId = null
  var editingCatId = null
  var editingTplId = null
  var expandedOutlineIds = {}

  var filters = {
    query: "",
    statusId: "all",
    categoryId: "all",
    priority: "all",
    sortBy: "priority_desc",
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

  function parseCoocList(raw) {
    return String(raw || "")
      .split(/[,、\n]+/)
      .map(function (w) {
        return w.trim()
      })
      .filter(function (w, idx, arr) {
        return w.length > 0 && arr.indexOf(w) === idx
      })
  }

  function evaluateCooc(coocText, outline, bodyNotes, title) {
    var words = parseCoocList(coocText)
    var haystack = (
      String(title || "") +
      "\n" +
      String(outline || "") +
      "\n" +
      String(bodyNotes || "")
    ).toLowerCase()
    var hit = []
    var miss = []
    words.forEach(function (w) {
      if (haystack.indexOf(w.toLowerCase()) !== -1) {
        hit.push(w)
      } else {
        miss.push(w)
      }
    })
    var rate = words.length > 0 ? Math.round((hit.length / words.length) * 100) : 0
    return { total: words.length, hit: hit, miss: miss, rate: rate }
  }

  function createSampleData() {
    var now = nowIso()
    return {
      version: 1,
      categories: [
        {
          id: "cat-guide",
          name: "ハウツー・解説記事",
          color: "#1d4ed8",
          description: "基礎知識・手順を網羅する集客記事",
        },
        {
          id: "cat-compare",
          name: "比較・選び方記事",
          color: "#0f766e",
          description: "複数サービスや相場を比較する検討層向け記事",
        },
        {
          id: "cat-price",
          name: "料金相場・見積ガイド",
          color: "#b45309",
          description: "費用感や内訳を明確にし問い合わせへ繋ぐ記事",
        },
        {
          id: "cat-case",
          name: "事例・よくある悩み解決",
          color: "#7c3aed",
          description: "導入事例や具体的なお悩み解決記事",
        },
      ],
      templates: [
        {
          id: "tpl-compare",
          name: "比較・選び方記事テンプレート",
          categoryId: "cat-compare",
          coocHint: "料金相場, 比較表, 選び方, デメリット, 口コミ, 無料相談, 事例",
          outline:
            "H2: 結論：失敗しない選び方の3つの基準\nH2: 主要サービス・業者の比較表（料金・特徴）\nH3: 費用を抑えたい方向けの選択肢\nH3: サポート重視の方向けの選択肢\nH2: 見積もり前に確認すべき注意点・デメリット\nH2: よくある質問（FAQ）\nH2: まとめ・無料相談のご案内",
        },
        {
          id: "tpl-howto",
          name: "ハウツー・手順解説テンプレート",
          categoryId: "cat-guide",
          coocHint: "手順, テンプレート, 必要書類, NG例, 期間, チェックリスト",
          outline:
            "H2: まず押さえるべき全体像とスケジュール\nH2: 実践ステップ（1〜5）\nH3: 事前準備とチェックリスト\nH3: つまずきやすいポイントと対策\nH2: よくある失敗・NG例\nH2: まとめと次のアクション",
        },
        {
          id: "tpl-price",
          name: "料金相場・内訳ガイドテンプレート",
          categoryId: "cat-price",
          coocHint: "費用内訳, 坪単価, 追加費用, 補助金, 分割払い, 見積書",
          outline:
            "H2: 料金相場の目安（規模・プラン別）\nH2: 見積もりの内訳と追加費用が発生するケース\nH2: 費用を抑えるための補助金・割引制度\nH2: 相見積もり時のチェックポイント\nH2: 無料見積もりの流れ",
        },
      ],
      articles: [
        {
          id: "ART-001",
          title: "名古屋で冬暖かい注文住宅を建てる断熱等級6の費用と補助金まとめ",
          keyword: "名古屋 注文住宅 断熱等級6",
          company: "株式会社あおぞら工務店",
          url: "https://aozora-koumuten.example/column/insulation-grade6",
          categoryId: "cat-price",
          statusId: "st-rewrite",
          priority: "高",
          assignee: "佐藤",
          currentRank: 7,
          monthlyPv: 1850,
          targetChars: 5500,
          rewriteDate: todayIso(2),
          coocWords: "UA値, 補助金, 坪単価, 光熱費, 気密測定, トリプルガラス, 工務店, 施工事例",
          outline:
            "H2: 名古屋の気候に断熱等級6が必要な理由とUA値の基準\nH2: 断熱等級6の坪単価と追加費用の目安\nH2: 2026年に使える住宅補助金と申請スケジュール\nH2: 断熱等級5と6で光熱費はいくら変わる？\nH2: あおぞら工務店の施工事例とオーナーの声",
          bodyNotes:
            "現状は気密測定（C値）とトリプルガラス採用時のコスト比較が抜けており、共起語カバー率が不足。次回リライトでH3見出しを追加して1〜3位を狙う。",
          updatedAt: now,
        },
        {
          id: "ART-002",
          title: "創業融資の事業計画書テンプレートと面談で落ちる5つのNG例",
          keyword: "創業融資 事業計画書 書き方",
          company: "株式会社カエデ税理士法人",
          url: "https://kaede-tax.example/guide/startup-loan",
          categoryId: "cat-guide",
          statusId: "st-done",
          priority: "低",
          assignee: "高橋",
          currentRank: 3,
          monthlyPv: 4200,
          targetChars: 6500,
          rewriteDate: todayIso(20),
          coocWords: "日本政策金融公庫, 自己資金, 売上予測, 返済計画, 面談, 資金使途, 税理士",
          outline:
            "H2: 日本政策金融公庫の創業融資で事業計画書が重視される理由\nH2: 項目別の書き方（自己資金・資金使途・売上予測・返済計画）\nH2: 面談で落ちやすい5つのNG例と改善策\nH2: 税理士に相談すべきタイミングと無料診断",
          bodyNotes:
            "主要共起語をすべて見出し・本文で網羅済み。記入例PDFダウンロード導線も設置し、CVR 2.4%を維持中。",
          updatedAt: now,
        },
        {
          id: "ART-003",
          title: "デスクワークの慢性腰痛が改善しない原因と自宅でできる3分ストレッチ",
          keyword: "腰痛 改善 ストレッチ デスクワーク",
          company: "さくら整体院",
          url: "https://sakura-seitai.example/column/deskwork-yotsu",
          categoryId: "cat-case",
          statusId: "st-writing",
          priority: "中",
          assignee: "鈴木",
          currentRank: 11,
          monthlyPv: 960,
          targetChars: 4200,
          rewriteDate: todayIso(4),
          coocWords: "骨盤, 反り腰, 腸腰筋, 姿勢, 整体, 接骨院, 通院頻度",
          outline:
            "H2: デスクワークで慢性腰痛が起きる原因は骨盤と姿勢の崩れ\nH2: 自宅でできる3分ストレッチ（腸腰筋・股関節）\nH3: 椅子に座ったままできるリセット法\nH2: 整体と接骨院の違い・受診の目安\nH2: さくら整体院の初回カウンセリング案内",
          bodyNotes:
            "反り腰タイプ別の注意点と、改善までの通院頻度の目安を追記予定。スマホで読みやすい手順リストへ改修中。",
          updatedAt: now,
        },
        {
          id: "ART-004",
          title: "介護施設・飲食店向け冷凍惣菜の仕入れ比較｜小ロット対応業者の選び方",
          keyword: "業務用 冷凍惣菜 小ロット",
          company: "有限会社みどり食品",
          url: "https://midori-foods.example/b2b/small-lot-guide",
          categoryId: "cat-compare",
          statusId: "st-rewrite",
          priority: "高",
          assignee: "高橋",
          currentRank: 12,
          monthlyPv: 640,
          targetChars: 5000,
          rewriteDate: todayIso(-1),
          coocWords: "サンプル, 賞味期限, 湯煎, 原価率, 配送エリア, アレルギー表示, 衛生管理",
          outline:
            "H2: 小ロット対応の業務用冷凍惣菜を選ぶ4つのポイント\nH2: 湯煎・自然解凍で人件費と原価率を下げる運用事例\nH2: 賞味期限と在庫ロスの管理方法\nH2: 無料サンプル請求から納品までの流れ",
          bodyNotes:
            "配送エリア表・アレルギー表示対応・HACCP衛生管理の3点が不足しているため優先度高でリライト。法人問い合わせ増を狙う。",
          updatedAt: now,
        },
        {
          id: "ART-005",
          title: "EC発送代行の料金相場と自社発送から切り替える損益分岐点",
          keyword: "EC 発送代行 料金 相場",
          company: "株式会社わかば物流",
          url: "https://wakaba-logi.example/column/ec-fulfillment-price",
          categoryId: "cat-price",
          statusId: "st-review",
          priority: "中",
          assignee: "鈴木",
          currentRank: 9,
          monthlyPv: 1520,
          targetChars: 5800,
          rewriteDate: todayIso(5),
          coocWords: "保管料, ピッキング, 梱包資材, 在庫管理, WMS, 誤出荷, リードタイム",
          outline:
            "H2: EC発送代行の料金体系（保管料・ピッキング・梱包資材）\nH2: 月間出荷件数別の損益分岐点シミュレーション\nH2: WMSによる在庫管理と誤出荷防止の仕組み\nH2: 見積もり依頼時に伝えるべき5項目",
          bodyNotes:
            "出荷リードタイム（当日出荷締切時刻）の比較表を最終チェック中。レビュー完了後に公開反映予定。",
          updatedAt: now,
        },
        {
          id: "ART-006",
          title: "大人のマウスピース矯正はいくら？費用の内訳と医療費控除の申請手順",
          keyword: "マウスピース矯正 費用 内訳",
          company: "ひまわり歯科クリニック",
          url: "https://himawari-dental.example/column/mouthpiece-cost-detail",
          categoryId: "cat-price",
          statusId: "st-plan",
          priority: "高",
          assignee: "佐藤",
          currentRank: 19,
          monthlyPv: 2100,
          targetChars: 6000,
          rewriteDate: todayIso(3),
          coocWords: "インビザライン, 調整料, 保定装置, 分割払い, デンタルローン, 医療費控除, 期間",
          outline:
            "H2: マウスピース矯正の全体費用とインビザラインの相場\nH2: 追加でかかりやすい費用（調整料・保定装置）\nH2: 医療費控除の対象条件と還付シミュレーション\nH2: 無料カウンセリングで確認すべき質問リスト",
          bodyNotes:
            "分割払い・デンタルローンの月額例と、症例ごとの治療期間の目安を新規セクションとして構成案に追加する。",
          updatedAt: now,
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      categories: [
        { id: "cat-general", name: "一般記事", color: "#1d4ed8", description: "標準カテゴリ" },
      ],
      templates: [],
      articles: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return createSampleData()
    var categories =
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories
        : createSampleData().categories
    var templates = Array.isArray(raw.templates) ? raw.templates : []
    var articles = Array.isArray(raw.articles) ? raw.articles : []
    return {
      version: 1,
      categories: categories.map(function (c, i) {
        return {
          id: String(c.id || "cat-" + (i + 1)),
          name: String(c.name || "未設定"),
          color: sanitizeHex(c.color, "#1d4ed8"),
          description: String(c.description || ""),
        }
      }),
      templates: templates.map(function (t, i) {
        return {
          id: String(t.id || "tpl-" + (i + 1)),
          name: String(t.name || "無題テンプレート"),
          categoryId: String(t.categoryId || categories[0].id),
          coocHint: String(t.coocHint || ""),
          outline: String(t.outline || ""),
        }
      }),
      articles: articles.map(function (a, i) {
        return {
          id: String(a.id || "ART-" + String(i + 1).padStart(3, "0")),
          title: String(a.title || ""),
          keyword: String(a.keyword || ""),
          company: String(a.company || ""),
          url: String(a.url || ""),
          categoryId: String(a.categoryId || categories[0].id),
          statusId: STATUS_LIST.some(function (s) {
            return s.id === a.statusId
          })
            ? a.statusId
            : STATUS_LIST[0].id,
          priority: a.priority === "高" || a.priority === "低" ? a.priority : "中",
          assignee: String(a.assignee || ""),
          currentRank: Math.max(0, Number(a.currentRank) || 0),
          monthlyPv: Math.max(0, Number(a.monthlyPv) || 0),
          targetChars: Math.max(0, Number(a.targetChars) || 0),
          rewriteDate: String(a.rewriteDate || ""),
          coocWords: String(a.coocWords || ""),
          outline: String(a.outline || ""),
          bodyNotes: String(a.bodyNotes || ""),
          updatedAt: String(a.updatedAt || nowIso()),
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
      // ignore
    }
  }

  // IndexedDB handle persistence
  function openHandleDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"))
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
        showToast("PCフォルダ自動保存を解除しました")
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
      STATUS_LIST.find(function (s) {
        return s.id === id
      }) || STATUS_LIST[0]
    )
  }

  function getCategoryById(id) {
    return (
      state.categories.find(function (c) {
        return c.id === id
      }) || state.categories[0]
    )
  }

  function rateColor(rate) {
    if (rate >= 80) return "#15803d"
    if (rate >= 50) return "#b45309"
    return "#b91c1c"
  }

  function priorityRank(p) {
    if (p === "高") return 3
    if (p === "中") return 2
    return 1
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

  function getFilteredArticles() {
    var q = filters.query.trim().toLowerCase()
    var list = state.articles.filter(function (a) {
      if (filters.statusId !== "all" && a.statusId !== filters.statusId) return false
      if (filters.categoryId !== "all" && a.categoryId !== filters.categoryId) return false
      if (filters.priority !== "all" && a.priority !== filters.priority) return false
      if (q) {
        var hay = (
          a.title +
          " " +
          a.keyword +
          " " +
          a.company +
          " " +
          a.coocWords +
          " " +
          a.outline +
          " " +
          a.bodyNotes
        ).toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })

    list.sort(function (a, b) {
      if (filters.sortBy === "priority_desc") {
        var diff = priorityRank(b.priority) - priorityRank(a.priority)
        if (diff !== 0) return diff
        return (
          evaluateCooc(a.coocWords, a.outline, a.bodyNotes, a.title).rate -
          evaluateCooc(b.coocWords, b.outline, b.bodyNotes, b.title).rate
        )
      }
      if (filters.sortBy === "coverage_asc") {
        return (
          evaluateCooc(a.coocWords, a.outline, a.bodyNotes, a.title).rate -
          evaluateCooc(b.coocWords, b.outline, b.bodyNotes, b.title).rate
        )
      }
      if (filters.sortBy === "pv_desc") {
        return b.monthlyPv - a.monthlyPv
      }
      return String(b.updatedAt).localeCompare(String(a.updatedAt))
    })
    return list
  }

  function renderCoocPanelHtml(cooc) {
    if (cooc.total === 0) {
      return '<div class="cooc-box"><div class="field-hint">共起語が未登録です。編集画面で共起語を入力すると網羅率を自動判定します。</div></div>'
    }
    var tagsHtml =
      cooc.hit
        .map(function (w) {
          return '<span class="cooc-tag cooc-hit">✅ ' + escapeHtml(w) + "</span>"
        })
        .join("") +
      cooc.miss
        .map(function (w) {
          return '<span class="cooc-tag cooc-miss">⚠️ 不足：' + escapeHtml(w) + "</span>"
        })
        .join("")

    return (
      '<div class="cooc-box">' +
      '<div class="cooc-header">' +
      "<strong>🔎 共起語カバー率：" +
      cooc.hit.length +
      " / " +
      cooc.total +
      "語（" +
      cooc.rate +
      "%）</strong>" +
      '<span class="field-hint">' +
      (cooc.miss.length === 0
        ? "全共起語を網羅済み"
        : "残り " + cooc.miss.length + "語を見出し・本文に追加推奨") +
      "</span>" +
      "</div>" +
      '<div class="cooc-bar-track"><div class="cooc-bar-fill" style="width:' +
      cooc.rate +
      "%;background:" +
      rateColor(cooc.rate) +
      ';"></div></div>' +
      '<div class="cooc-tags">' +
      tagsHtml +
      "</div>" +
      "</div>"
    )
  }

  function renderListTab() {
    var total = state.articles.length
    var highPriority = state.articles.filter(function (a) {
      var st = getStatusById(a.statusId)
      return a.priority === "高" && !st.isDone
    }).length
    var avgCoverage = total
      ? Math.round(
          state.articles.reduce(function (sum, a) {
            return sum + evaluateCooc(a.coocWords, a.outline, a.bodyNotes, a.title).rate
          }, 0) / total,
        )
      : 0
    var doneCount = state.articles.filter(function (a) {
      return getStatusById(a.statusId).isDone
    }).length

    var filtered = getFilteredArticles()
    var today = todayIso(0)

    var catOptions =
      '<option value="all">すべて</option>' +
      state.categories
        .map(function (c) {
          return (
            '<option value="' +
            escapeHtml(c.id) +
            '"' +
            (filters.categoryId === c.id ? " selected" : "") +
            ">" +
            escapeHtml(c.name) +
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
      STATUS_LIST.map(function (s) {
        var cnt = state.articles.filter(function (a) {
          return a.statusId === s.id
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
      }).join("")

    var cardsHtml = ""
    if (filtered.length === 0) {
      cardsHtml =
        '<div class="empty-state">' +
        "<p>条件に一致する記事構成案がありません。</p>" +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-empty-add">＋ 新規記事構成を作成</button>' +
        "</div>"
    } else {
      cardsHtml = filtered
        .map(function (a) {
          var st = getStatusById(a.statusId)
          var cat = getCategoryById(a.categoryId)
          var cooc = evaluateCooc(a.coocWords, a.outline, a.bodyNotes, a.title)
          var isExpanded = Boolean(expandedOutlineIds[a.id])
          var isOverdue = a.rewriteDate && a.rewriteDate < today && !st.isDone
          var pClass =
            a.priority === "高"
              ? "badge-priority-high"
              : a.priority === "低"
                ? "badge-priority-low"
                : "badge-priority-mid"

          var quickStatusOptions = STATUS_LIST.map(function (s) {
            return (
              '<option value="' +
              escapeHtml(s.id) +
              '"' +
              (s.id === a.statusId ? " selected" : "") +
              ">" +
              escapeHtml(s.name) +
              "</option>"
            )
          }).join("")

          return (
            '<article class="record-card" style="border-left-color:' +
            escapeHtml(st.color) +
            '">' +
            '<div class="record-top">' +
            '<div class="record-title-wrap">' +
            '<div class="record-badges">' +
            '<span class="badge" style="background:' +
            escapeHtml(st.color) +
            ';color:#fff;border-color:transparent;">' +
            escapeHtml(st.name) +
            "</span>" +
            '<span class="badge">' +
            escapeHtml(cat ? cat.name : "一般") +
            "</span>" +
            '<span class="badge ' +
            pClass +
            '">リライト優先度：' +
            escapeHtml(a.priority) +
            "</span>" +
            "</div>" +
            '<h3 class="record-title">' +
            escapeHtml(a.title) +
            "</h3>" +
            '<div class="record-sub">KW：<strong>' +
            escapeHtml(a.keyword) +
            "</strong> ／ " +
            escapeHtml(a.company) +
            (a.url ? " ／ " + escapeHtml(a.url) : "") +
            "</div>" +
            "</div>" +
            '<div class="btn-row">' +
            '<select class="quick-status-select" data-quick-status="' +
            escapeHtml(a.id) +
            '" aria-label="ステータス変更">' +
            quickStatusOptions +
            "</select>" +
            "</div>" +
            "</div>" +
            '<div class="record-meta">' +
            '<div class="meta-box"><div class="meta-label">現在順位</div><div class="meta-val">' +
            (a.currentRank > 0 ? a.currentRank + "位" : "圏外") +
            "</div></div>" +
            '<div class="meta-box"><div class="meta-label">月間PV</div><div class="meta-val">' +
            Number(a.monthlyPv || 0).toLocaleString("ja-JP") +
            " PV</div></div>" +
            '<div class="meta-box"><div class="meta-label">目標文字数</div><div class="meta-val">' +
            Number(a.targetChars || 0).toLocaleString("ja-JP") +
            " 字</div></div>" +
            '<div class="meta-box"><div class="meta-label">リライト予定日</div><div class="meta-val ' +
            (isOverdue ? "overdue-text" : "") +
            '">' +
            escapeHtml(a.rewriteDate || "未設定") +
            (isOverdue ? "（超過）" : "") +
            "</div></div>" +
            "</div>" +
            renderCoocPanelHtml(cooc) +
            (isExpanded
              ? '<div class="outline-preview"><strong>📝 H2・H3構成案：</strong>\n' +
                escapeHtml(a.outline || "（未入力）") +
                (a.bodyNotes
                  ? "\n\n<strong>💡 リライト方針メモ：</strong>\n" + escapeHtml(a.bodyNotes)
                  : "") +
                "</div>"
              : "") +
            '<div class="record-footer">' +
            '<div class="record-info-line">' +
            "<span>担当：" +
            escapeHtml(a.assignee || "未設定") +
            "</span>" +
            "</div>" +
            '<div class="btn-row">' +
            '<button type="button" class="btn btn-sm" data-toggle-outline="' +
            escapeHtml(a.id) +
            '">' +
            (isExpanded ? "▲ 構成案を閉じる" : "▼ 構成案・メモを見る") +
            "</button>" +
            '<button type="button" class="btn btn-sm btn-secondary" data-edit-id="' +
            escapeHtml(a.id) +
            '">✏️ 編集・共起語チェック</button>' +
            '<button type="button" class="btn btn-sm" data-dup-id="' +
            escapeHtml(a.id) +
            '">📋 複製</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-del-id="' +
            escapeHtml(a.id) +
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
      '<div class="kpi-card"><div class="kpi-label">管理記事数</div><div class="kpi-value is-primary">' +
      total +
      "本</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">要リライト（優先度：高）</div><div class="kpi-value is-warning">' +
      highPriority +
      "本</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">平均共起語カバー率</div><div class="kpi-value">' +
      avgCoverage +
      "%</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">公開・リライト完了</div><div class="kpi-value is-success">' +
      doneCount +
      "本</div></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">記事検索・リライト優先度フィルタ</h2><p class="card-subtitle">記事タイトル・対策KW・共起語・企業名から横断検索できます</p></div>' +
      '<button type="button" class="btn btn-sm" id="btn-filter-clear">条件をクリア</button>' +
      "</div>" +
      '<div class="filter-grid">' +
      '<div class="field-group"><label class="field-label" for="f-query">キーワード検索</label><input type="text" id="f-query" value="' +
      escapeHtml(filters.query) +
      '" placeholder="例：断熱、創業融資、共起語..." /></div>' +
      '<div class="field-group"><label class="field-label" for="f-cat">カテゴリ</label><select id="f-cat">' +
      catOptions +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="f-prio">リライト優先度</label><select id="f-prio">' +
      '<option value="all"' +
      (filters.priority === "all" ? " selected" : "") +
      ">すべて</option>" +
      '<option value="高"' +
      (filters.priority === "高" ? " selected" : "") +
      ">高</option>" +
      '<option value="中"' +
      (filters.priority === "中" ? " selected" : "") +
      ">中</option>" +
      '<option value="低"' +
      (filters.priority === "低" ? " selected" : "") +
      ">低</option>" +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="f-sort">並び替え</label><select id="f-sort">' +
      '<option value="priority_desc"' +
      (filters.sortBy === "priority_desc" ? " selected" : "") +
      ">リライト優先度が高い順</option>" +
      '<option value="coverage_asc"' +
      (filters.sortBy === "coverage_asc" ? " selected" : "") +
      ">共起語カバー率が低い順</option>" +
      '<option value="pv_desc"' +
      (filters.sortBy === "pv_desc" ? " selected" : "") +
      ">月間PVが多い順</option>" +
      '<option value="updated_desc"' +
      (filters.sortBy === "updated_desc" ? " selected" : "") +
      ">更新が新しい順</option>" +
      "</select></div>" +
      "</div>" +
      '<div class="status-chips">' +
      chipsHtml +
      "</div>" +
      "</div>" +
      '<div class="record-list">' +
      cardsHtml +
      "</div>"

    document.getElementById("f-query").addEventListener("input", function (e) {
      filters.query = e.target.value
      renderListTab()
    })
    document.getElementById("f-cat").addEventListener("change", function (e) {
      filters.categoryId = e.target.value
      renderListTab()
    })
    document.getElementById("f-prio").addEventListener("change", function (e) {
      filters.priority = e.target.value
      renderListTab()
    })
    document.getElementById("f-sort").addEventListener("change", function (e) {
      filters.sortBy = e.target.value
      renderListTab()
    })
    document.getElementById("btn-filter-clear").addEventListener("click", function () {
      filters = {
        query: "",
        statusId: "all",
        categoryId: "all",
        priority: "all",
        sortBy: "priority_desc",
      }
      renderListTab()
    })

    var btnEmptyAdd = document.getElementById("btn-empty-add")
    if (btnEmptyAdd) {
      btnEmptyAdd.addEventListener("click", function () {
        editingArticleId = null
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
        var art = state.articles.find(function (a) {
          return a.id === id
        })
        if (!art) return
        art.statusId = sel.value
        art.updatedAt = nowIso()
        persistState()
        renderListTab()
        showToast("ステータスを更新しました")
      })
    })

    container.querySelectorAll("[data-toggle-outline]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-toggle-outline")
        expandedOutlineIds[id] = !expandedOutlineIds[id]
        renderListTab()
      })
    })

    container.querySelectorAll("[data-edit-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingArticleId = btn.getAttribute("data-edit-id")
        switchTab("form")
      })
    })

    container.querySelectorAll("[data-dup-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-dup-id")
        var orig = state.articles.find(function (a) {
          return a.id === id
        })
        if (!orig) return
        var copy = Object.assign({}, orig, {
          id: makeId("ART"),
          title: orig.title + "（複製）",
          updatedAt: nowIso(),
        })
        state.articles.unshift(copy)
        persistState()
        renderListTab()
        showToast("記事構成案を複製しました")
      })
    })

    container.querySelectorAll("[data-del-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-del-id")
        var art = state.articles.find(function (a) {
          return a.id === id
        })
        if (!art) return
        if (!window.confirm("「" + art.title + "」を削除しますか？")) return
        state.articles = state.articles.filter(function (a) {
          return a.id !== id
        })
        persistState()
        renderListTab()
        showToast("記事構成案を削除しました")
      })
    })
  }

  function renderFormTab() {
    var art = editingArticleId
      ? state.articles.find(function (a) {
          return a.id === editingArticleId
        })
      : null

    var catOpts = state.categories
      .map(function (c) {
        return (
          '<option value="' +
          escapeHtml(c.id) +
          '"' +
          (art && art.categoryId === c.id ? " selected" : "") +
          ">" +
          escapeHtml(c.name) +
          "</option>"
        )
      })
      .join("")

    var statusOpts = STATUS_LIST.map(function (s) {
      return (
        '<option value="' +
        escapeHtml(s.id) +
        '"' +
        (art && art.statusId === s.id ? " selected" : "") +
        ">" +
        escapeHtml(s.name) +
        "</option>"
      )
    }).join("")

    var tplOpts =
      '<option value="">構成テンプレートを選択...</option>' +
      state.templates
        .map(function (t) {
          return '<option value="' + escapeHtml(t.id) + '">' + escapeHtml(t.name) + "</option>"
        })
        .join("")

    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="card">' +
      '<div class="card-header">' +
      '<div><h2 class="card-title">' +
      (art ? "記事構成案・共起語チェックを編集" : "新規記事構成案を作成") +
      '</h2><p class="card-subtitle">共起語リストと見出し・メモを入力すると、下にリアルタイムで網羅率が表示されます</p></div>' +
      "</div>" +
      (art
        ? '<div class="edit-banner"><span>編集中：<strong>' +
          escapeHtml(art.title) +
          '</strong></span><button type="button" class="btn btn-sm" id="btn-cancel-edit">新規作成へ切替</button></div>'
        : "") +
      '<div class="template-helper">' +
      '<label class="field-label" for="sel-tpl">構成テンプレートを反映（任意）</label>' +
      '<div class="template-helper-row" style="margin-top:6px;">' +
      '<select id="sel-tpl">' +
      tplOpts +
      "</select>" +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-apply-tpl">テンプレートを適用</button>' +
      "</div>" +
      "</div>" +
      '<form id="art-form">' +
      '<div class="form-grid">' +
      '<div class="field-group full-span"><label class="field-label" for="in-title">記事タイトル *</label><input type="text" id="in-title" required value="' +
      escapeHtml(art ? art.title : "") +
      '" placeholder="例：名古屋で冬暖かい注文住宅を建てる断熱等級6の費用と補助金まとめ" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-kw">対策キーワード *</label><input type="text" id="in-kw" required value="' +
      escapeHtml(art ? art.keyword : "") +
      '" placeholder="例：名古屋 注文住宅 断熱等級6" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-company">企業・サイト名</label><input type="text" id="in-company" value="' +
      escapeHtml(art ? art.company : "") +
      '" placeholder="例：株式会社あおぞら工務店" /></div>' +
      '<div class="field-group full-span"><label class="field-label" for="in-url">公開予定／既存記事URL</label><input type="url" id="in-url" value="' +
      escapeHtml(art ? art.url : "") +
      '" placeholder="https://example.com/column/..." /></div>' +
      '<div class="field-group"><label class="field-label" for="in-cat">カテゴリ</label><select id="in-cat">' +
      catOpts +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="in-status">ステータス</label><select id="in-status">' +
      statusOpts +
      "</select></div>" +
      "</div>" +
      '<div class="form-grid-3" style="margin-top:12px;">' +
      '<div class="field-group"><label class="field-label" for="in-prio">リライト優先度</label><select id="in-prio">' +
      '<option value="高"' +
      (art && art.priority === "高" ? " selected" : "") +
      ">高</option>" +
      '<option value="中"' +
      (!art || art.priority === "中" ? " selected" : "") +
      ">中</option>" +
      '<option value="低"' +
      (art && art.priority === "低" ? " selected" : "") +
      ">低</option>" +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="in-assignee">担当者</label><input type="text" id="in-assignee" value="' +
      escapeHtml(art ? art.assignee : "") +
      '" placeholder="例：佐藤" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-date">リライト予定日</label><input type="date" id="in-date" value="' +
      escapeHtml(art ? art.rewriteDate : todayIso(5)) +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-rank">現在順位（0で圏外）</label><input type="number" id="in-rank" min="0" max="200" value="' +
      escapeHtml(art ? String(art.currentRank) : "0") +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-pv">月間PV</label><input type="number" id="in-pv" min="0" step="10" value="' +
      escapeHtml(art ? String(art.monthlyPv) : "500") +
      '" /></div>' +
      '<div class="field-group"><label class="field-label" for="in-chars">目標文字数</label><input type="number" id="in-chars" min="0" step="100" value="' +
      escapeHtml(art ? String(art.targetChars) : "4500") +
      '" /></div>' +
      "</div>" +
      '<div class="field-group" style="margin-top:12px;">' +
      '<label class="field-label" for="in-cooc">共起語リスト（カンマ・読点・改行区切り）</label>' +
      '<input type="text" id="in-cooc" value="' +
      escapeHtml(art ? art.coocWords : "") +
      '" placeholder="例：UA値, 補助金, 坪単価, 光熱費, 気密測定, 施工事例" />' +
      "</div>" +
      '<div id="live-cooc-panel" style="margin-top:10px;"></div>' +
      '<div class="field-group" style="margin-top:12px;">' +
      '<label class="field-label" for="in-outline">H2・H3見出し構成案</label>' +
      '<textarea id="in-outline" rows="6" placeholder="H2: 見出し1\nH3: 小見出し1-1\nH2: 見出し2">' +
      escapeHtml(art ? art.outline : "") +
      "</textarea>" +
      "</div>" +
      '<div class="field-group" style="margin-top:12px;">' +
      '<label class="field-label" for="in-notes">本文ドラフト・リライト方針メモ</label>' +
      '<textarea id="in-notes" rows="4" placeholder="不足している共起語の入れ方や、競合との差別化ポイントを記入">' +
      escapeHtml(art ? art.bodyNotes : "") +
      "</textarea>" +
      "</div>" +
      '<div class="btn-row" style="margin-top:16px;">' +
      '<button type="submit" class="btn btn-primary">' +
      (art ? "💾 更新を保存する" : "💾 記事構成案を保存する") +
      "</button>" +
      '<button type="button" class="btn" id="btn-back-list">一覧へ戻る</button>' +
      "</div>" +
      "</form>" +
      "</div>"

    function updateLiveCooc() {
      var cooc = evaluateCooc(
        document.getElementById("in-cooc").value,
        document.getElementById("in-outline").value,
        document.getElementById("in-notes").value,
        document.getElementById("in-title").value,
      )
      document.getElementById("live-cooc-panel").innerHTML = renderCoocPanelHtml(cooc)
    }

    ;["in-cooc", "in-outline", "in-notes", "in-title"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", updateLiveCooc)
    })
    updateLiveCooc()

    document.getElementById("btn-apply-tpl").addEventListener("click", function () {
      var tplId = document.getElementById("sel-tpl").value
      var tpl = state.templates.find(function (t) {
        return t.id === tplId
      })
      if (!tpl) {
        showToast("テンプレートを選択してください")
        return
      }
      document.getElementById("in-cat").value = tpl.categoryId
      if (!document.getElementById("in-cooc").value.trim()) {
        document.getElementById("in-cooc").value = tpl.coocHint
      }
      document.getElementById("in-outline").value = tpl.outline
      updateLiveCooc()
      showToast("テンプレート「" + tpl.name + "」を反映しました")
    })

    var btnCancel = document.getElementById("btn-cancel-edit")
    if (btnCancel) {
      btnCancel.addEventListener("click", function () {
        editingArticleId = null
        renderFormTab()
      })
    }
    document.getElementById("btn-back-list").addEventListener("click", function () {
      editingArticleId = null
      switchTab("list")
    })

    document.getElementById("art-form").addEventListener("submit", function (e) {
      e.preventDefault()
      var title = document.getElementById("in-title").value.trim()
      var keyword = document.getElementById("in-kw").value.trim()
      if (!title || !keyword) {
        showToast("記事タイトルと対策キーワードは必須です")
        return
      }
      var payload = {
        title: title,
        keyword: keyword,
        company: document.getElementById("in-company").value.trim(),
        url: document.getElementById("in-url").value.trim(),
        categoryId: document.getElementById("in-cat").value,
        statusId: document.getElementById("in-status").value,
        priority: document.getElementById("in-prio").value,
        assignee: document.getElementById("in-assignee").value.trim(),
        rewriteDate: document.getElementById("in-date").value,
        currentRank: Math.max(0, Number(document.getElementById("in-rank").value) || 0),
        monthlyPv: Math.max(0, Number(document.getElementById("in-pv").value) || 0),
        targetChars: Math.max(0, Number(document.getElementById("in-chars").value) || 0),
        coocWords: document.getElementById("in-cooc").value.trim(),
        outline: document.getElementById("in-outline").value.trim(),
        bodyNotes: document.getElementById("in-notes").value.trim(),
        updatedAt: nowIso(),
      }
      if (art) {
        Object.assign(art, payload)
        showToast("記事構成案を更新しました")
      } else {
        state.articles.unshift(Object.assign({ id: makeId("ART") }, payload))
        showToast("新規記事構成案を登録しました")
      }
      editingArticleId = null
      persistState()
      switchTab("list")
    })
  }

  function renderMasterTab() {
    var editCat = editingCatId
      ? state.categories.find(function (c) {
          return c.id === editingCatId
        })
      : null
    var editTpl = editingTplId
      ? state.templates.find(function (t) {
          return t.id === editingTplId
        })
      : null

    var catListHtml = state.categories
      .map(function (c) {
        return (
          '<div class="master-item">' +
          '<div class="master-item-main">' +
          '<span class="master-swatch" style="background:' +
          escapeHtml(c.color) +
          '"></span>' +
          '<div><div class="master-name">' +
          escapeHtml(c.name) +
          '</div><div class="master-desc">' +
          escapeHtml(c.description) +
          "</div></div>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm" data-cat-edit="' +
          escapeHtml(c.id) +
          '">編集</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-cat-del="' +
          escapeHtml(c.id) +
          '">削除</button>' +
          "</div>" +
          "</div>"
        )
      })
      .join("")

    var tplListHtml = state.templates
      .map(function (t) {
        var cat = getCategoryById(t.categoryId)
        return (
          '<div class="master-item">' +
          '<div class="master-item-main">' +
          '<div><div class="master-name">' +
          escapeHtml(t.name) +
          '</div><div class="master-desc">カテゴリ：' +
          escapeHtml(cat ? cat.name : "") +
          " ／ 推奨共起語：" +
          escapeHtml(t.coocHint || "なし") +
          "</div></div>" +
          "</div>" +
          '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm" data-tpl-edit="' +
          escapeHtml(t.id) +
          '">編集</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-tpl-del="' +
          escapeHtml(t.id) +
          '">削除</button>' +
          "</div>" +
          "</div>"
        )
      })
      .join("")

    var catOptions = state.categories
      .map(function (c) {
        return (
          '<option value="' +
          escapeHtml(c.id) +
          '"' +
          (editTpl && editTpl.categoryId === c.id ? " selected" : "") +
          ">" +
          escapeHtml(c.name) +
          "</option>"
        )
      })
      .join("")

    var container = document.getElementById("tab-content")
    container.innerHTML =
      '<div class="master-grid">' +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">記事カテゴリ設定</h2><p class="card-subtitle">記事タイプ（比較・解説・料金・事例など）を管理します</p></div></div>' +
      '<div class="master-list">' +
      catListHtml +
      "</div>" +
      '<form id="cat-form" class="master-form">' +
      '<div class="master-form-row">' +
      '<div class="field-group"><label class="field-label" for="cat-name">カテゴリ名</label><input type="text" id="cat-name" required value="' +
      escapeHtml(editCat ? editCat.name : "") +
      '" placeholder="例：用語集・基礎解説" /></div>' +
      '<div class="field-group"><label class="field-label" for="cat-color">色</label><input type="color" id="cat-color" value="' +
      escapeHtml(editCat ? editCat.color : "#1d4ed8") +
      '" /></div>' +
      "</div>" +
      '<div class="field-group"><label class="field-label" for="cat-desc">説明メモ</label><input type="text" id="cat-desc" value="' +
      escapeHtml(editCat ? editCat.description : "") +
      '" placeholder="例：検索ボリュームが大きい入門キーワード向け" /></div>' +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editCat ? "カテゴリを更新" : "＋ カテゴリを追加") +
      "</button>" +
      (editCat
        ? '<button type="button" class="btn btn-sm" id="btn-cat-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">記事構成テンプレート設定</h2><p class="card-subtitle">よく使うH2/H3の型と推奨共起語を登録できます</p></div></div>' +
      '<div class="master-list">' +
      (tplListHtml || '<div class="field-hint">テンプレートはまだありません</div>') +
      "</div>" +
      '<form id="tpl-form" class="master-form">' +
      '<div class="field-group"><label class="field-label" for="tpl-name">テンプレート名</label><input type="text" id="tpl-name" required value="' +
      escapeHtml(editTpl ? editTpl.name : "") +
      '" placeholder="例：導入事例インタビュー記事型" /></div>' +
      '<div class="field-group"><label class="field-label" for="tpl-cat">紐づくカテゴリ</label><select id="tpl-cat">' +
      catOptions +
      "</select></div>" +
      '<div class="field-group"><label class="field-label" for="tpl-cooc">推奨共起語ヒント</label><input type="text" id="tpl-cooc" value="' +
      escapeHtml(editTpl ? editTpl.coocHint : "") +
      '" placeholder="例：導入前の課題, 選定理由, 導入効果, コスト削減" /></div>' +
      '<div class="field-group"><label class="field-label" for="tpl-outline">標準H2・H3見出し構成</label><textarea id="tpl-outline" rows="5" required placeholder="H2: 導入前の課題\nH2: 導入の決め手\nH2: 導入後の効果">' +
      escapeHtml(editTpl ? editTpl.outline : "") +
      "</textarea></div>" +
      '<div class="btn-row">' +
      '<button type="submit" class="btn btn-primary btn-sm">' +
      (editTpl ? "テンプレートを更新" : "＋ テンプレートを追加") +
      "</button>" +
      (editTpl
        ? '<button type="button" class="btn btn-sm" id="btn-tpl-cancel">キャンセル</button>'
        : "") +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>"

    container.querySelectorAll("[data-cat-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingCatId = btn.getAttribute("data-cat-edit")
        renderMasterTab()
      })
    })
    container.querySelectorAll("[data-cat-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (state.categories.length <= 1) {
          showToast("カテゴリは最低1つ必要です")
          return
        }
        var id = btn.getAttribute("data-cat-del")
        if (!window.confirm("このカテゴリを削除しますか？")) return
        state.categories = state.categories.filter(function (c) {
          return c.id !== id
        })
        state.articles.forEach(function (a) {
          if (a.categoryId === id) a.categoryId = state.categories[0].id
        })
        if (editingCatId === id) editingCatId = null
        persistState()
        renderMasterTab()
        showToast("カテゴリを削除しました")
      })
    })
    var catCancel = document.getElementById("btn-cat-cancel")
    if (catCancel) {
      catCancel.addEventListener("click", function () {
        editingCatId = null
        renderMasterTab()
      })
    }
    document.getElementById("cat-form").addEventListener("submit", function (e) {
      e.preventDefault()
      var name = document.getElementById("cat-name").value.trim()
      if (!name) return
      var color = sanitizeHex(document.getElementById("cat-color").value, "#1d4ed8")
      var desc = document.getElementById("cat-desc").value.trim()
      if (editCat) {
        editCat.name = name
        editCat.color = color
        editCat.description = desc
        editingCatId = null
        showToast("カテゴリを更新しました")
      } else {
        state.categories.push({ id: makeId("cat"), name: name, color: color, description: desc })
        showToast("カテゴリを追加しました")
      }
      persistState()
      renderMasterTab()
    })

    container.querySelectorAll("[data-tpl-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        editingTplId = btn.getAttribute("data-tpl-edit")
        renderMasterTab()
      })
    })
    container.querySelectorAll("[data-tpl-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-tpl-del")
        if (!window.confirm("このテンプレートを削除しますか？")) return
        state.templates = state.templates.filter(function (t) {
          return t.id !== id
        })
        if (editingTplId === id) editingTplId = null
        persistState()
        renderMasterTab()
        showToast("テンプレートを削除しました")
      })
    })
    var tplCancel = document.getElementById("btn-tpl-cancel")
    if (tplCancel) {
      tplCancel.addEventListener("click", function () {
        editingTplId = null
        renderMasterTab()
      })
    }
    document.getElementById("tpl-form").addEventListener("submit", function (e) {
      e.preventDefault()
      var name = document.getElementById("tpl-name").value.trim()
      var outline = document.getElementById("tpl-outline").value.trim()
      if (!name || !outline) return
      var payload = {
        name: name,
        categoryId: document.getElementById("tpl-cat").value,
        coocHint: document.getElementById("tpl-cooc").value.trim(),
        outline: outline,
      }
      if (editTpl) {
        Object.assign(editTpl, payload)
        editingTplId = null
        showToast("テンプレートを更新しました")
      } else {
        state.templates.push(Object.assign({ id: makeId("tpl") }, payload))
        showToast("テンプレートを追加しました")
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
      "mieruca-seo-daitai-" + todayIso(0) + ".json",
      "application/json",
    )
    showToast("JSONファイルを書き出しました")
  }

  function exportCsv() {
    var headers = [
      "ID",
      "記事タイトル",
      "対策キーワード",
      "企業・サイト名",
      "URL",
      "カテゴリ",
      "ステータス",
      "リライト優先度",
      "現在順位",
      "月間PV",
      "目標文字数",
      "共起語カバー率(%)",
      "不足共起語",
      "担当者",
      "リライト予定日",
    ]
    var rows = [headers.map(csvEscape).join(",")]
    state.articles.forEach(function (a) {
      var st = getStatusById(a.statusId)
      var cat = getCategoryById(a.categoryId)
      var cooc = evaluateCooc(a.coocWords, a.outline, a.bodyNotes, a.title)
      rows.push(
        [
          a.id,
          a.title,
          a.keyword,
          a.company,
          a.url,
          cat ? cat.name : "",
          st ? st.name : "",
          a.priority,
          a.currentRank || "圏外",
          a.monthlyPv,
          a.targetChars,
          cooc.rate,
          cooc.miss.join(" / "),
          a.assignee,
          a.rewriteDate,
        ]
          .map(csvEscape)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + rows.join("\r\n"),
      "mieruca-seo-daitai-" + todayIso(0) + ".csv",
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
      "<p>パソコン内のフォルダを接続すると、変更のたびに <code>" +
      escapeHtml(DATA_FILE_NAME) +
      "</code> へ自動上書き保存します。</p>" +
      '<div class="btn-row">' +
      (fsState.supported
        ? '<button type="button" class="btn btn-primary btn-sm" id="btn-data-connect">📁 フォルダを選択・接続</button>' +
          (fsState.dirHandle
            ? '<button type="button" class="btn btn-sm" id="btn-data-disconnect">連携を解除</button>'
            : "")
        : '<span class="field-hint">※現在のブラウザはPCフォルダ自動保存に非対応です。JSON書き出しをご利用ください。</span>') +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📤 バックアップ書き出し（JSON／CSV）</h3>" +
      "<p>JSONは構成案・テンプレート込みで完全復元、CSVは共起語カバー率と不足語を一覧集計できます。</p>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="btn-export-json">⬇ JSON書き出し</button>' +
      '<button type="button" class="btn btn-sm" id="btn-export-csv">⬇ CSV書き出し（Excel用）</button>' +
      "</div>" +
      "</div>" +
      '<div class="data-box">' +
      "<h3>📥 JSONファイルから復元・読み込み</h3>" +
      "<p>保存済みのJSONファイルを読み込んで復元します（現在のデータは上書きされます）。</p>" +
      '<input type="file" id="input-import-json" accept="application/json,.json" />' +
      "</div>" +
      '<div class="data-box danger-zone">' +
      "<h3>🧹 データの初期化（確認あり）</h3>" +
      "<p>日本企業サンプル6件の初期状態に戻すか、全記事データを空にして始められます。</p>" +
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
      editingArticleId = null
      persistState()
      renderAll()
      showToast("サンプル6件の初期状態に戻しました")
    })

    document.getElementById("btn-reset-empty").addEventListener("click", function () {
      if (!window.confirm("登録済みの記事構成案をすべて削除して空にしますか？")) {
        return
      }
      state = createEmptyData()
      editingArticleId = null
      persistState()
      renderAll()
      showToast("全データを空に初期化しました")
    })
  }

  function switchTab(tabName) {
    currentTab = tabName
    document.querySelectorAll("#tab-nav .tab-btn").forEach(function (btn) {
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

  document.querySelectorAll("#tab-nav .tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-tab")
      if (tab === "form" && currentTab !== "form") {
        editingArticleId = null
      }
      switchTab(tab)
    })
  })

  var btnNew = document.getElementById("btn-header-new")
  if (btnNew) {
    btnNew.addEventListener("click", function () {
      editingArticleId = null
      switchTab("form")
    })
  }

  initFolderHandle()
  renderAll()
})()
