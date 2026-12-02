;(function () {
  "use strict"

  var STORAGE_KEY = "lstep_daitai_state_v1"
  var DATA_FILE_NAME = "lstep-daitai-data.json"
  var FS_DB_NAME = "lstep_daitai_fs_v1"
  var FS_STORE_NAME = "handles"
  var FS_KEY = "dir_handle"

  var STATUS_OPTIONS = [
    { value: "new", label: "新規登録", cls: "status-new" },
    { value: "considering", label: "検討中・要フォロー", cls: "status-considering" },
    { value: "customer", label: "成約・リピーター", cls: "status-customer" },
    { value: "dormant", label: "休眠・見送り", cls: "status-dormant" },
  ]

  var TAG_COLORS = [
    { value: "green", label: "グリーン", bg: "#e6f7ef", text: "#047849", border: "#99e2c1" },
    { value: "blue", label: "ブルー", bg: "#e0f2fe", text: "#0369a1", border: "#93c5fd" },
    { value: "amber", label: "アンバー", bg: "#fef3c7", text: "#b45309", border: "#fcd34d" },
    { value: "purple", label: "パープル", bg: "#f3e8ff", text: "#6b21a8", border: "#d8b4fe" },
    { value: "rose", label: "ローズ", bg: "#ffe4e6", text: "#be123c", border: "#fda4af" },
    { value: "slate", label: "グレー", bg: "#f1f5f9", text: "#334155", border: "#cbd5e1" },
  ]

  var QUIZ_QUESTIONS = [
    {
      id: "q1",
      title: "Q1. いま一番相談したいテーマを選んでください",
      options: [
        {
          id: "q1_cost",
          label: "毎月の固定費・ツール代を下げたい",
          sub: "使っていない高機能プランを見直したい",
          tagName: "固定費削減",
          tagColor: "green",
        },
        {
          id: "q1_sales",
          label: "新規の問い合わせ・来店を増やしたい",
          sub: "LINE登録後のフォローや診断導線を作りたい",
          tagName: "集客・導線改善",
          tagColor: "blue",
        },
        {
          id: "q1_ops",
          label: "手作業の顧客管理・連絡をラクにしたい",
          sub: "返信テンプレートや台帳を整えたい",
          tagName: "業務効率化",
          tagColor: "purple",
        },
        {
          id: "q1_learn",
          label: "まずはAI自作のやり方を知りたい",
          sub: "外注の前に自分で作れる範囲を確かめたい",
          tagName: "AI自作に興味",
          tagColor: "amber",
        },
      ],
    },
    {
      id: "q2",
      title: "Q2. いつ頃の改善・導入を考えていますか？",
      options: [
        {
          id: "q2_now",
          label: "できるだけ早く（今月〜来月）",
          sub: "更新時期が近い・すぐ動きたい",
          tagName: "優先度・高",
          tagColor: "rose",
        },
        {
          id: "q2_soon",
          label: "2〜3か月以内を目安に検討",
          sub: "比較しながら進めたい",
          tagName: "検討中",
          tagColor: "amber",
        },
        {
          id: "q2_later",
          label: "時期は未定（まずは情報収集）",
          sub: "事例や費用感を見てから判断したい",
          tagName: "情報収集",
          tagColor: "slate",
        },
      ],
    },
    {
      id: "q3",
      title: "Q3. ご希望の案内スタイルはどれに近いですか？",
      options: [
        {
          id: "q3_chat",
          label: "LINEチャットで気軽に質問したい",
          sub: "まずはテキストでやり取りしたい",
          tagName: "チャット希望",
          tagColor: "green",
        },
        {
          id: "q3_call",
          label: "個別相談（30分）で整理してほしい",
          sub: "自社の状況に合わせて仕分けてほしい",
          tagName: "個別相談希望",
          tagColor: "blue",
        },
        {
          id: "q3_doc",
          label: "まずは事例と料金表を見たい",
          sub: "自分のペースで読み込みたい",
          tagName: "資料希望",
          tagColor: "slate",
        },
      ],
    },
  ]

  function uid(prefix) {
    return prefix + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7)
  }

  function todayYMD() {
    var d = new Date()
    var y = d.getFullYear()
    var m = String(d.getMonth() + 1).padStart(2, "0")
    var day = String(d.getDate()).padStart(2, "0")
    return y + "-" + m + "-" + day
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function createSampleData() {
    var today = todayYMD()
    return {
      version: 1,
      tags: [
        {
          id: "tag_cost",
          name: "固定費削減",
          color: "green",
          description: "月額サブスク見直し・自作代替に関心あり",
        },
        {
          id: "tag_sales",
          name: "集客・導線改善",
          color: "blue",
          description: "診断フォームやLINE登録後の導線を強化したい層",
        },
        {
          id: "tag_ops",
          name: "業務効率化",
          color: "purple",
          description: "手作業の台帳管理や返信テンプレ化を希望",
        },
        {
          id: "tag_high",
          name: "優先度・高",
          color: "rose",
          description: "今月〜来月中の導入・乗り換えを検討中",
        },
        {
          id: "tag_learn",
          name: "AI自作に興味",
          color: "amber",
          description: "まずは自分でバイブコーディングを試したい層",
        },
      ],
      friends: [
        {
          id: "fr_01",
          name: "佐藤 健太",
          lineHandle: "@sato_seitai",
          status: "considering",
          source: "Web診断フォーム",
          tagIds: ["tag_cost", "tag_high"],
          nextActionDate: today,
          memo: "整体院オーナー。現在Lステップ月21,780円＋予約ツールを利用中。来月の更新前に見直したい。",
          createdAt: "2026-11-24",
          updatedAt: today,
        },
        {
          id: "fr_02",
          name: "鈴木 美咲",
          lineHandle: "@misaki_salon",
          status: "new",
          source: "Instagramプロフィール",
          tagIds: ["tag_sales"],
          nextActionDate: today,
          memo: "個人ネイルサロン。登録直後の案内文とメニュー診断を作りたい。",
          createdAt: "2026-11-26",
          updatedAt: today,
        },
        {
          id: "fr_03",
          name: "高橋 誠",
          lineHandle: "@takahashi_school",
          status: "customer",
          source: "紹介",
          tagIds: ["tag_ops", "tag_cost"],
          nextActionDate: "",
          memo: "英会話教室。体験申込後のフォロー文面をテンプレ化して運用中。",
          createdAt: "2026-11-18",
          updatedAt: today,
        },
        {
          id: "fr_04",
          name: "田中 陽子",
          lineHandle: "@yoko_yoga",
          status: "considering",
          source: "ブログ記事",
          tagIds: ["tag_learn"],
          nextActionDate: today,
          memo: "ヨガ講師。まずは無料デモを触ってから、自分で改造するか相談したいとのこと。",
          createdAt: "2026-11-28",
          updatedAt: today,
        },
        {
          id: "fr_05",
          name: "伊藤 大輔",
          lineHandle: "@ito_koumuten",
          status: "dormant",
          source: "QRコード（名刺）",
          tagIds: ["tag_ops"],
          nextActionDate: "",
          memo: "繁忙期のため来春に再連絡予定。",
          createdAt: "2026-11-10",
          updatedAt: today,
        },
      ],
      templates: [
        {
          id: "tpl_01",
          title: "登録直後・診断お礼メッセージ",
          timing: "Day 0（登録直後）",
          targetTagId: "",
          body: "{{name}}さん、ご登録ありがとうございます！\n\n診断へのご回答を確認いたしました。まずはご状況に合う事例とチェックリストをお送りします。\n気になることがあれば、このままLINEで一言返信してくださいね。",
          note: "全友だち共通の初回あいさつ",
        },
        {
          id: "tpl_02",
          title: "固定費見直し・損得シミュレーション案内",
          timing: "診断結果別（固定費削減）",
          targetTagId: "tag_cost",
          body: "{{name}}さん、診断のご回答ありがとうございます！\n\n「毎月のツール固定費を下げたい」とのことでしたので、今お使いの月額ツールを【残すべき物／AI自作に置き換えられる物】に仕分けるチェック表をご案内します。\n現在お使いのツール名と月額をざっくり教えていただければ、目安をお返しできます。",
          note: "Lステップや予約システムの見直し層向け",
        },
        {
          id: "tpl_03",
          title: "集客・診断導線の設計例",
          timing: "Day 3（3日後フォロー）",
          targetTagId: "tag_sales",
          body: "{{name}}さん、こんにちは！\n\n先日お話しした「LINE登録後の診断導線」ですが、高額な配信ツールを入れなくても、Web診断＋タグ別テンプレ運用だけで初回返信の手間をかなり減らせます。\nよろしければ、{{name}}さんの業種に合わせた3問診断の案をお作りしましょうか？",
          note: "集客・導線改善タグ向けフォロー",
        },
        {
          id: "tpl_04",
          title: "優先度・高向け：個別相談の日程案内",
          timing: "優先フォロー",
          targetTagId: "tag_high",
          body: "{{name}}さん、お忙しい中ありがとうございます！\n\n今月〜来月中の見直しをご検討とのことでしたので、30分の無料整理枠をご用意しております。\nご都合のよい曜日・時間帯を2つほど返信いただければ調整いたします。",
          note: "今月〜来月導入希望のホットリード向け",
        },
        {
          id: "tpl_05",
          title: "AI自作・バイブコーディング入門案内",
          timing: "Day 7（7日後フォロー）",
          targetTagId: "tag_learn",
          body: "{{name}}さん、こんにちは！\n\nその後、体験版アプリは触ってみましたか？\n「自分の業種用に少し改造してみたい」「どこまで自分で作れるか知りたい」という場合は、まず最初に試すべき3ステップをお送りしますので気軽に返信してください。",
          note: "AI自作に興味タグ向け",
        },
      ],
    }
  }

  function createEmptyData() {
    return {
      version: 1,
      tags: [],
      friends: [],
      templates: [],
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return null
    var tags = Array.isArray(raw.tags) ? raw.tags : []
    var friends = Array.isArray(raw.friends) ? raw.friends : []
    var templates = Array.isArray(raw.templates) ? raw.templates : []
    return {
      version: 1,
      tags: tags.map(function (t) {
        return {
          id: String(t.id || uid("tag")),
          name: String(t.name || "無題タグ"),
          color: String(t.color || "green"),
          description: String(t.description || ""),
        }
      }),
      friends: friends.map(function (f) {
        return {
          id: String(f.id || uid("fr")),
          name: String(f.name || "名前未設定"),
          lineHandle: String(f.lineHandle || ""),
          status: String(f.status || "new"),
          source: String(f.source || ""),
          tagIds: Array.isArray(f.tagIds) ? f.tagIds.map(String) : [],
          nextActionDate: String(f.nextActionDate || ""),
          memo: String(f.memo || ""),
          createdAt: String(f.createdAt || todayYMD()),
          updatedAt: String(f.updatedAt || todayYMD()),
        }
      }),
      templates: templates.map(function (tpl) {
        return {
          id: String(tpl.id || uid("tpl")),
          title: String(tpl.title || "無題テンプレート"),
          timing: String(tpl.timing || "随時"),
          targetTagId: String(tpl.targetTagId || ""),
          body: String(tpl.body || ""),
          note: String(tpl.note || ""),
        }
      }),
    }
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        var parsed = JSON.parse(raw)
        var norm = normalizeState(parsed)
        if (norm) return norm
      }
    } catch (e) {
      // Fallback to sample data
    }
    var sample = createSampleData()
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sample))
    } catch (e2) {
      // Ignore storage quota errors
    }
    return sample
  }

  var appState = loadState()
  var currentTab = "diagnosis"
  var toastTimer = null

  var ui = {
    // Diagnosis tab
    quizAnswers: {},
    quizFriendName: "",
    quizLineHandle: "",
    quizMemo: "",
    // Friends tab
    friendSearch: "",
    friendTagFilter: "all",
    friendStatusFilter: "all",
    showAddFriendForm: false,
    editingFriendId: null,
    // Templates & Tags tab
    previewFriendId: "",
    showAddTemplateForm: false,
    editingTemplateId: null,
    showAddTagForm: false,
    editingTagId: null,
  }

  // PC Folder Auto-save (File System Access API + IndexedDB)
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

  function formatTimeHMS(date) {
    return (
      String(date.getHours()).padStart(2, "0") +
      ":" +
      String(date.getMinutes()).padStart(2, "0") +
      ":" +
      String(date.getSeconds()).padStart(2, "0")
    )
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
            "PCフォルダへの書き込みに失敗しました: " +
            (err && err.message ? err.message : "不明なエラー")
          renderStorageBar()
        })
    })
  }

  function saveState() {
    var jsonText = JSON.stringify(appState, null, 2)
    try {
      window.localStorage.setItem(STORAGE_KEY, jsonText)
    } catch (e) {
      // Ignore storage quota error
    }
    if (fsState.dirHandle) {
      queueWriteToPcFolder(jsonText)
    }
    renderHeaderStats()
  }

  function connectPcFolder() {
    if (!fsState.supported) {
      showToast("このブラウザはPCフォルダ自動保存に未対応です（PC版Chrome／Edge推奨）")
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
          return handle
            .getFileHandle(DATA_FILE_NAME)
            .then(function (fh) {
              return fh.getFile()
            })
            .then(function (file) {
              return file.text()
            })
            .then(function (text) {
              var parsed = normalizeState(JSON.parse(text))
              if (
                parsed &&
                window.confirm(
                  "選択したフォルダ内に既存の保存ファイル（" +
                    DATA_FILE_NAME +
                    "）が見つかりました。\nフォルダ内のデータを読み込みますか？\n（「キャンセル」を押すと現在の画面データで上書き保存します）",
                )
              ) {
                appState = parsed
                try {
                  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appState, null, 2))
                } catch (e) {}
                fsState.lastSavedAt = formatTimeHMS(new Date())
                renderAll()
                showToast("PCフォルダからデータを読み込みました")
              } else {
                queueWriteToPcFolder(JSON.stringify(appState, null, 2))
                renderStorageBar()
                showToast("PCフォルダ「" + fsState.folderName + "」へ自動保存を開始しました")
              }
            })
            .catch(function () {
              queueWriteToPcFolder(JSON.stringify(appState, null, 2))
              renderStorageBar()
              showToast("PCフォルダ「" + fsState.folderName + "」へ自動保存を開始しました")
            })
        })
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return
        fsState.error = "フォルダ選択に失敗しました"
        renderStorageBar()
      })
  }

  function reconnectSavedFolder() {
    if (!fsState.savedHandle) {
      connectPcFolder()
      return
    }
    var handle = fsState.savedHandle
    Promise.resolve(
      handle.requestPermission ? handle.requestPermission({ mode: "readwrite" }) : "granted",
    )
      .then(function (perm) {
        if (perm === "granted") {
          fsState.dirHandle = handle
          fsState.folderName = handle.name || "選択フォルダ"
          fsState.error = ""
          queueWriteToPcFolder(JSON.stringify(appState, null, 2))
          renderStorageBar()
          showToast("PCフォルダ「" + fsState.folderName + "」へ再接続しました")
        } else {
          showToast("フォルダへのアクセス許可が得られませんでした")
        }
      })
      .catch(function () {
        connectPcFolder()
      })
  }

  function disconnectPcFolder() {
    if (
      !window.confirm(
        "PCフォルダとの自動保存連携を解除しますか？（フォルダ内のファイル自体は消えません）",
      )
    ) {
      return
    }
    fsState.dirHandle = null
    fsState.savedHandle = null
    fsState.folderName = ""
    fsState.lastSavedAt = ""
    fsState.error = ""
    persistDirHandle(null)
    renderStorageBar()
    if (currentTab === "data") renderTabContent()
    showToast("PCフォルダ連携を解除しました")
  }

  function showToast(msg) {
    var el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(function () {
      el.classList.add("hidden")
    }, 2800)
  }

  function copyText(text, successMsg) {
    var msg =
      successMsg || "クリップボードにコピーしました（LINE公式チャットにそのまま貼り付けできます）"
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast(msg)
        })
        .catch(function () {
          fallbackCopy(text, msg)
        })
    } else {
      fallbackCopy(text, msg)
    }
  }

  function fallbackCopy(text, msg) {
    var ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.left = "-9999px"
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand("copy")
      showToast(msg)
    } catch (e) {
      showToast("コピーに失敗しました。手動で選択してコピーしてください。")
    }
    document.body.removeChild(ta)
  }

  function getTagById(id) {
    return appState.tags.find(function (t) {
      return t.id === id
    })
  }

  function getTagColorSpec(colorKey) {
    return (
      TAG_COLORS.find(function (c) {
        return c.value === colorKey
      }) || TAG_COLORS[0]
    )
  }

  function renderTagChip(tag) {
    if (!tag) return ""
    var spec = getTagColorSpec(tag.color)
    return (
      '<span class="tag-chip" style="background:' +
      spec.bg +
      ";color:" +
      spec.text +
      ";border-color:" +
      spec.border +
      ';">#' +
      esc(tag.name) +
      "</span>"
    )
  }

  function renderStatusBadge(statusVal) {
    var spec =
      STATUS_OPTIONS.find(function (s) {
        return s.value === statusVal
      }) || STATUS_OPTIONS[0]
    return '<span class="status-badge ' + spec.cls + '">' + esc(spec.label) + "</span>"
  }

  function formatTemplateBody(body, friendName) {
    var name = friendName && friendName.trim() ? friendName.trim() : "お客様"
    return String(body || "").replace(/\{\{\s*name\s*\}\}/g, name)
  }

  function renderHeaderStats() {
    var el = document.getElementById("header-stats")
    if (!el) return
    el.innerHTML =
      '<span class="stat-pill">👥 友だち ' +
      appState.friends.length +
      "名</span>" +
      '<span class="stat-pill">🏷️ タグ ' +
      appState.tags.length +
      "件</span>" +
      '<span class="stat-pill">✉️ 文面 ' +
      appState.templates.length +
      "件</span>"
  }

  function renderStorageBar() {
    var el = document.getElementById("storage-bar")
    if (!el) return
    var statusHtml = ""
    var actionsHtml = ""

    if (fsState.dirHandle) {
      statusHtml =
        '<span class="storage-dot"></span>' +
        "<span>保存先：<strong>PCフォルダ「" +
        esc(fsState.folderName) +
        "」へ自動保存中</strong>" +
        (fsState.lastSavedAt ? "（最終保存 " + esc(fsState.lastSavedAt) + "）" : "") +
        "</span>"
      actionsHtml =
        '<button type="button" class="btn btn-sm" data-action="fs-disconnect">連携解除</button>'
    } else if (fsState.savedHandle) {
      statusHtml =
        '<span class="storage-dot warn"></span>' +
        "<span>保存先：ブラウザ内（前回フォルダ「" +
        esc(fsState.savedHandle.name || "選択済み") +
        "」へ再接続できます）</span>"
      actionsHtml =
        '<button type="button" class="btn btn-sm btn-soft" data-action="fs-reconnect">📁 前回フォルダへ再接続</button>'
    } else {
      statusHtml =
        '<span class="storage-dot"></span>' +
        "<span>保存先：ブラウザ内（localStorage）" +
        (fsState.supported
          ? " — PC版Chrome／EdgeならPCフォルダ自動保存も使えます"
          : " — データ管理タブからJSONバックアップ可能") +
        "</span>"
      if (fsState.supported) {
        actionsHtml =
          '<button type="button" class="btn btn-sm btn-soft" data-action="fs-connect">📁 PCフォルダへ自動保存</button>'
      }
    }

    if (fsState.error) {
      statusHtml +=
        ' <span style="color:var(--danger);font-weight:700;">' + esc(fsState.error) + "</span>"
    }

    el.innerHTML =
      '<div class="storage-bar-inner">' +
      '<div class="storage-status">' +
      statusHtml +
      "</div>" +
      '<div class="storage-actions">' +
      actionsHtml +
      "</div>" +
      "</div>"
  }

  function renderMainTabs() {
    var btns = document.querySelectorAll("#main-tabs .tab-btn")
    btns.forEach(function (btn) {
      var tab = btn.getAttribute("data-tab")
      btn.classList.toggle("active", tab === currentTab)
    })
  }

  // ==================== TAB 1: DIAGNOSIS QUIZ ====================
  function getDiagnosisResult() {
    var selectedOptions = []
    QUIZ_QUESTIONS.forEach(function (q) {
      var ansId = ui.quizAnswers[q.id]
      if (ansId) {
        var opt = q.options.find(function (o) {
          return o.id === ansId
        })
        if (opt) selectedOptions.push({ question: q, option: opt })
      }
    })
    var completed = selectedOptions.length === QUIZ_QUESTIONS.length

    var matchedTagIds = []
    var suggestedTagSpecs = []
    selectedOptions.forEach(function (item) {
      var existing = appState.tags.find(function (t) {
        return t.name === item.option.tagName
      })
      if (existing) {
        if (matchedTagIds.indexOf(existing.id) === -1) matchedTagIds.push(existing.id)
      }
      suggestedTagSpecs.push({
        name: item.option.tagName,
        color: item.option.tagColor,
        existingId: existing ? existing.id : null,
      })
    })

    // Match templates: targetTagId in matchedTagIds OR common ("")
    var matchedTemplates = appState.templates.filter(function (tpl) {
      if (!tpl.targetTagId) return true
      return matchedTagIds.indexOf(tpl.targetTagId) !== -1
    })
    // Sort tag-specific templates first
    matchedTemplates.sort(function (a, b) {
      var aSpec = a.targetTagId ? 0 : 1
      var bSpec = b.targetTagId ? 0 : 1
      return aSpec - bSpec
    })

    return {
      completed: completed,
      selectedOptions: selectedOptions,
      matchedTagIds: matchedTagIds,
      suggestedTagSpecs: suggestedTagSpecs,
      matchedTemplates: matchedTemplates,
    }
  }

  function renderDiagnosisTab() {
    var res = getDiagnosisResult()
    var answeredCount = res.selectedOptions.length

    var progressHtml = '<div class="quiz-progress">'
    QUIZ_QUESTIONS.forEach(function (q, idx) {
      var isDone = Boolean(ui.quizAnswers[q.id])
      var cls = isDone ? "done" : idx === answeredCount ? "active" : ""
      progressHtml +=
        '<div class="quiz-step-pill ' +
        cls +
        '">設問 ' +
        (idx + 1) +
        (isDone ? " ✓" : "") +
        "</div>"
    })
    progressHtml += "</div>"

    var questionsHtml = ""
    QUIZ_QUESTIONS.forEach(function (q) {
      var currentAns = ui.quizAnswers[q.id] || ""
      questionsHtml +=
        '<div class="quiz-question-box">' +
        '<h3 class="quiz-q-title">' +
        esc(q.title) +
        "</h3>" +
        '<div class="quiz-options">'
      q.options.forEach(function (opt) {
        var sel = currentAns === opt.id ? " selected" : ""
        questionsHtml +=
          '<button type="button" class="quiz-option-btn' +
          sel +
          '" data-action="quiz-select" data-qid="' +
          esc(q.id) +
          '" data-oid="' +
          esc(opt.id) +
          '">' +
          '<span class="quiz-opt-main">' +
          esc(opt.label) +
          "</span>" +
          '<span class="quiz-opt-sub">' +
          esc(opt.sub) +
          " → 自動タグ：#" +
          esc(opt.tagName) +
          "</span>" +
          "</button>"
      })
      questionsHtml += "</div></div>"
    })

    var resultHtml = ""
    if (res.completed) {
      var tagsHtml = '<div class="tag-list">'
      res.suggestedTagSpecs.forEach(function (sp) {
        var colorSpec = getTagColorSpec(sp.color)
        tagsHtml +=
          '<span class="tag-chip" style="background:' +
          colorSpec.bg +
          ";color:" +
          colorSpec.text +
          ";border-color:" +
          colorSpec.border +
          ';">#' +
          esc(sp.name) +
          (sp.existingId ? "" : "（新規自動作成）") +
          "</span>"
      })
      tagsHtml += "</div>"

      var tplHtml = ""
      if (res.matchedTemplates.length === 0) {
        tplHtml =
          '<div class="empty-state">該当するステップ文面がまだ登録されていません。「✉️ ステップ文面・タグ管理」タブから文面を追加してください。</div>'
      } else {
        res.matchedTemplates.forEach(function (tpl) {
          var tagObj = tpl.targetTagId ? getTagById(tpl.targetTagId) : null
          var renderedBody = formatTemplateBody(tpl.body, ui.quizFriendName)
          tplHtml +=
            '<div class="item-card">' +
            '<div class="item-top">' +
            '<div><div class="item-title">' +
            esc(tpl.title) +
            '</div><div class="item-meta"><span>タイミング：' +
            esc(tpl.timing) +
            "</span><span>対象：" +
            (tagObj ? "#" + esc(tagObj.name) : "全友だち共通") +
            "</span></div></div>" +
            '<button type="button" class="btn btn-primary btn-sm" data-action="copy-quiz-tpl" data-tpl-id="' +
            esc(tpl.id) +
            '">📋 案内文を1クリックコピー</button>' +
            "</div>" +
            '<div class="message-preview-box">' +
            esc(renderedBody) +
            "</div>" +
            "</div>"
        })
      }

      resultHtml =
        '<div class="card">' +
        '<div class="card-header">' +
        '<h2 class="card-title">✅ 診断結果：自動判定されたタグ＆おすすめ返信文面</h2>' +
        '<button type="button" class="btn btn-sm" data-action="quiz-reset">🔄 診断をやり直す</button>' +
        "</div>" +
        '<div class="result-highlight">' +
        '<div class="sub-title">自動判定されたタグ（' +
        res.suggestedTagSpecs.length +
        "件）</div>" +
        tagsHtml +
        '<p class="muted" style="margin:10px 0 0;">友だち名を入れると下の案内文の「お客様」部分が自動で差し替わり、そのまま台帳へ登録できます。</p>' +
        "</div>" +
        '<form id="quiz-register-form" class="form-grid" style="margin-bottom:16px;">' +
        '<div class="form-group">' +
        '<label class="form-label" for="quiz-friend-name">友だち名（LINE表示名）</label>' +
        '<input type="text" id="quiz-friend-name" class="form-input" placeholder="例：山田 太郎" value="' +
        esc(ui.quizFriendName) +
        '" />' +
        "</div>" +
        '<div class="form-group">' +
        '<label class="form-label" for="quiz-line-handle">LINE ID / メモ用識別子（任意）</label>' +
        '<input type="text" id="quiz-line-handle" class="form-input" placeholder="例：@yamada_shop" value="' +
        esc(ui.quizLineHandle) +
        '" />' +
        "</div>" +
        '<div class="form-group full">' +
        '<label class="form-label" for="quiz-memo">ヒアリングメモ（任意）</label>' +
        '<input type="text" id="quiz-memo" class="form-input" placeholder="例：HPの診断から流入。来月更新予定。" value="' +
        esc(ui.quizMemo) +
        '" />' +
        "</div>" +
        '<div class="form-group full">' +
        '<div class="btn-row">' +
        '<button type="submit" class="btn btn-primary">👥 この診断結果とタグを友だち台帳へ登録する</button>' +
        "</div>" +
        "</div>" +
        "</form>" +
        '<h3 class="sub-title">LINE公式チャットへ貼って送れるおすすめ案内文（' +
        res.matchedTemplates.length +
        "件）</h3>" +
        '<div class="item-list">' +
        tplHtml +
        "</div>" +
        "</div>"
    } else {
      resultHtml =
        '<div class="card"><div class="empty-state">上の3つの設問を選ぶと、ここに<strong>自動判定されたタグ</strong>と<strong>1クリックでコピーできるLINE案内文</strong>が表示されます。</div></div>'
    }

    return (
      '<div class="card">' +
      '<div class="card-header">' +
      '<h2 class="card-title">🎯 インタラクティブ診断フォーム体験（タグ自動判定）</h2>' +
      (answeredCount > 0
        ? '<button type="button" class="btn btn-sm" data-action="quiz-reset">選択をクリア</button>'
        : "") +
      "</div>" +
      '<p class="muted" style="margin-top:0;">Lステップの「回答フォーム＋自動タグ付け＋出し分け案内」を、ブラウザ完結のWeb診断で再現したデモです。3問選ぶだけでタグと案内文が自動で切り替わります。</p>' +
      progressHtml +
      questionsHtml +
      "</div>" +
      resultHtml
    )
  }

  // ==================== TAB 2: FRIENDS & TAG CRM ====================
  function getFilteredFriends() {
    var q = ui.friendSearch.trim().toLowerCase()
    return appState.friends.filter(function (f) {
      if (ui.friendTagFilter !== "all") {
        if (f.tagIds.indexOf(ui.friendTagFilter) === -1) return false
      }
      if (ui.friendStatusFilter !== "all" && f.status !== ui.friendStatusFilter) {
        return false
      }
      if (q) {
        var hay = (f.name + " " + f.lineHandle + " " + f.source + " " + f.memo).toLowerCase()
        if (hay.indexOf(q) === -1) return false
      }
      return true
    })
  }

  function renderTagCheckboxes(prefix, selectedIds) {
    if (appState.tags.length === 0) {
      return '<div class="muted">タグがありません（「✉️ ステップ文面・タグ管理」タブで作成できます）</div>'
    }
    var html = '<div class="tag-check-group">'
    appState.tags.forEach(function (t) {
      var checked = selectedIds.indexOf(t.id) !== -1 ? " checked" : ""
      html +=
        '<label class="tag-check-label">' +
        '<input type="checkbox" name="' +
        esc(prefix) +
        '_tags" value="' +
        esc(t.id) +
        '"' +
        checked +
        " /> #" +
        esc(t.name) +
        "</label>"
    })
    html += "</div>"
    return html
  }

  function renderStatusSelectOptions(selectedVal) {
    return STATUS_OPTIONS.map(function (s) {
      var sel = s.value === selectedVal ? " selected" : ""
      return '<option value="' + esc(s.value) + '"' + sel + ">" + esc(s.label) + "</option>"
    }).join("")
  }

  function getBestTemplateForFriend(friend) {
    var matched = appState.templates.find(function (tpl) {
      return tpl.targetTagId && friend.tagIds.indexOf(tpl.targetTagId) !== -1
    })
    if (matched) return matched
    var common = appState.templates.find(function (tpl) {
      return !tpl.targetTagId
    })
    return common || appState.templates[0] || null
  }

  function renderFriendsTab() {
    var totalFriends = appState.friends.length
    var followCount = appState.friends.filter(function (f) {
      return f.status === "considering" || f.status === "new"
    }).length
    var filtered = getFilteredFriends()

    var kpiHtml =
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">登録友だち数</div><div class="kpi-value">' +
      totalFriends +
      " 名</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">新規・検討中（要フォロー）</div><div class="kpi-value">' +
      followCount +
      " 名</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">管理中のタグ数</div><div class="kpi-value">' +
      appState.tags.length +
      " 件</div></div>" +
      "</div>"

    var addFormHtml = ""
    if (ui.showAddFriendForm) {
      addFormHtml =
        '<div class="card" style="border-color:var(--primary);background:#f7fcf9;">' +
        '<div class="card-header"><h3 class="card-title">＋ 新しい友だちを登録</h3>' +
        '<button type="button" class="btn btn-sm" data-action="toggle-add-friend">閉じる</button></div>' +
        '<form id="add-friend-form" class="form-grid">' +
        '<div class="form-group"><label class="form-label" for="add-fr-name">友だち名（必須）</label>' +
        '<input type="text" id="add-fr-name" class="form-input" required placeholder="例：山田 花子" /></div>' +
        '<div class="form-group"><label class="form-label" for="add-fr-handle">LINE ID / 表示名メモ</label>' +
        '<input type="text" id="add-fr-handle" class="form-input" placeholder="例：@yamada_hanako" /></div>' +
        '<div class="form-group"><label class="form-label" for="add-fr-status">ステータス</label>' +
        '<select id="add-fr-status" class="form-select">' +
        renderStatusSelectOptions("new") +
        "</select></div>" +
        '<div class="form-group"><label class="form-label" for="add-fr-source">流入経路</label>' +
        '<input type="text" id="add-fr-source" class="form-input" placeholder="例：Web診断 / Instagram / 店頭QR" /></div>' +
        '<div class="form-group"><label class="form-label" for="add-fr-next">次回連絡予定日</label>' +
        '<input type="date" id="add-fr-next" class="form-input" /></div>' +
        '<div class="form-group full"><label class="form-label">付与するタグ</label>' +
        renderTagCheckboxes("add_fr", []) +
        "</div>" +
        '<div class="form-group full"><label class="form-label" for="add-fr-memo">対応メモ</label>' +
        '<textarea id="add-fr-memo" class="form-textarea" placeholder="ヒアリング内容や検討中のメニューなど"></textarea></div>' +
        '<div class="form-group full"><div class="btn-row">' +
        '<button type="submit" class="btn btn-primary">友だちを登録する</button>' +
        '<button type="button" class="btn" data-action="toggle-add-friend">キャンセル</button>' +
        "</div></div>" +
        "</form></div>"
    }

    var tagFilterOpts = '<option value="all">すべてのタグ</option>'
    appState.tags.forEach(function (t) {
      var sel = ui.friendTagFilter === t.id ? " selected" : ""
      tagFilterOpts += '<option value="' + esc(t.id) + '"' + sel + ">#" + esc(t.name) + "</option>"
    })

    var statusFilterOpts = '<option value="all">すべてのステータス</option>'
    STATUS_OPTIONS.forEach(function (s) {
      var sel = ui.friendStatusFilter === s.value ? " selected" : ""
      statusFilterOpts +=
        '<option value="' + esc(s.value) + '"' + sel + ">" + esc(s.label) + "</option>"
    })

    var listHtml = ""
    if (filtered.length === 0) {
      listHtml =
        '<div class="empty-state">' +
        (totalFriends === 0
          ? "友だちデータがまだありません。「＋ 友だちを追加」または「🎯 診断フォーム体験」から登録してください。"
          : "条件に一致する友だちが見つかりませんでした。検索条件を緩めてみてください。") +
        "</div>"
    } else {
      listHtml = '<div class="item-list">'
      filtered.forEach(function (f) {
        if (ui.editingFriendId === f.id) {
          listHtml +=
            '<div class="item-card editing">' +
            '<div class="card-header"><div class="item-title">✏️ 友だち情報を編集：' +
            esc(f.name) +
            "</div></div>" +
            '<form class="edit-friend-form form-grid" data-id="' +
            esc(f.id) +
            '">' +
            '<div class="form-group"><label class="form-label">友だち名（必須）</label>' +
            '<input type="text" name="name" class="form-input" required value="' +
            esc(f.name) +
            '" /></div>' +
            '<div class="form-group"><label class="form-label">LINE ID / 表示名メモ</label>' +
            '<input type="text" name="lineHandle" class="form-input" value="' +
            esc(f.lineHandle) +
            '" /></div>' +
            '<div class="form-group"><label class="form-label">ステータス</label>' +
            '<select name="status" class="form-select">' +
            renderStatusSelectOptions(f.status) +
            "</select></div>" +
            '<div class="form-group"><label class="form-label">流入経路</label>' +
            '<input type="text" name="source" class="form-input" value="' +
            esc(f.source) +
            '" /></div>' +
            '<div class="form-group"><label class="form-label">次回連絡予定日</label>' +
            '<input type="date" name="nextActionDate" class="form-input" value="' +
            esc(f.nextActionDate) +
            '" /></div>' +
            '<div class="form-group full"><label class="form-label">付与タグ</label>' +
            renderTagCheckboxes("edit_fr", f.tagIds) +
            "</div>" +
            '<div class="form-group full"><label class="form-label">対応メモ</label>' +
            '<textarea name="memo" class="form-textarea">' +
            esc(f.memo) +
            "</textarea></div>" +
            '<div class="form-group full"><div class="btn-row">' +
            '<button type="submit" class="btn btn-primary btn-sm">変更を保存</button>' +
            '<button type="button" class="btn btn-sm" data-action="cancel-edit-friend">キャンセル</button>' +
            "</div></div>" +
            "</form></div>"
        } else {
          var tagsRendered = f.tagIds
            .map(function (tid) {
              return renderTagChip(getTagById(tid))
            })
            .join("")
          var bestTpl = getBestTemplateForFriend(f)

          listHtml +=
            '<div class="item-card">' +
            '<div class="item-top">' +
            "<div>" +
            '<div class="item-title">' +
            esc(f.name) +
            " " +
            renderStatusBadge(f.status) +
            "</div>" +
            '<div class="item-meta">' +
            (f.lineHandle ? "<span>LINE: " + esc(f.lineHandle) + "</span>" : "") +
            (f.source ? "<span>流入: " + esc(f.source) + "</span>" : "") +
            (f.nextActionDate ? "<span>次回連絡: " + esc(f.nextActionDate) + "</span>" : "") +
            "<span>登録日: " +
            esc(f.createdAt) +
            "</span>" +
            "</div>" +
            "</div>" +
            '<div class="btn-row">' +
            (bestTpl
              ? '<button type="button" class="btn btn-soft btn-sm" data-action="copy-friend-tpl" data-id="' +
                esc(f.id) +
                '" title="該当タグのおすすめ案内文をコピー">📋 案内文コピー</button>'
              : "") +
            '<button type="button" class="btn btn-sm" data-action="edit-friend" data-id="' +
            esc(f.id) +
            '">✏️ 編集</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-action="delete-friend" data-id="' +
            esc(f.id) +
            '">🗑️ 削除</button>' +
            "</div>" +
            "</div>" +
            '<div class="tag-list">' +
            (tagsRendered || '<span class="muted">タグなし</span>') +
            "</div>" +
            (f.memo ? '<div class="item-memo">' + esc(f.memo) + "</div>" : "") +
            "</div>"
        }
      })
      listHtml += "</div>"
    }

    return (
      kpiHtml +
      addFormHtml +
      '<div class="card">' +
      '<div class="card-header">' +
      '<h2 class="card-title">👥 友だち・タグ台帳（' +
      filtered.length +
      " / " +
      totalFriends +
      "件表示）</h2>" +
      '<button type="button" class="btn btn-primary btn-sm" data-action="toggle-add-friend">' +
      (ui.showAddFriendForm ? "追加フォームを閉じる" : "＋ 友だちを追加") +
      "</button>" +
      "</div>" +
      '<div class="filter-bar">' +
      '<input type="search" id="friend-search" class="form-input" placeholder="名前・LINE ID・流入経路・メモで検索..." value="' +
      esc(ui.friendSearch) +
      '" />' +
      '<select id="friend-tag-filter" class="form-select" aria-label="タグで絞り込み">' +
      tagFilterOpts +
      "</select>" +
      '<select id="friend-status-filter" class="form-select" aria-label="ステータスで絞り込み">' +
      statusFilterOpts +
      "</select>" +
      "</div>" +
      listHtml +
      "</div>"
    )
  }

  // ==================== TAB 3: TEMPLATES & TAGS ====================
  function renderTagSelectOptions(selectedId) {
    var html = '<option value="">全友だち共通（タグ指定なし）</option>'
    appState.tags.forEach(function (t) {
      var sel = selectedId === t.id ? " selected" : ""
      html += '<option value="' + esc(t.id) + '"' + sel + ">#" + esc(t.name) + "</option>"
    })
    return html
  }

  function renderColorSelectOptions(selectedColor) {
    return TAG_COLORS.map(function (c) {
      var sel = c.value === selectedColor ? " selected" : ""
      return '<option value="' + esc(c.value) + '"' + sel + ">" + esc(c.label) + "</option>"
    }).join("")
  }

  function renderTemplatesTab() {
    var previewFriend = appState.friends.find(function (f) {
      return f.id === ui.previewFriendId
    })
    var previewName = previewFriend ? previewFriend.name : ""

    var friendPreviewOpts = '<option value="">差込プレビュー：お客様（デフォルト）</option>'
    appState.friends.forEach(function (f) {
      var sel = ui.previewFriendId === f.id ? " selected" : ""
      friendPreviewOpts +=
        '<option value="' + esc(f.id) + '"' + sel + ">" + esc(f.name) + "さん</option>"
    })

    // Left: Templates
    var addTplHtml = ""
    if (ui.showAddTemplateForm) {
      addTplHtml =
        '<div class="item-card editing" style="margin-bottom:12px;">' +
        '<div class="sub-title">＋ 新しいステップ配信文面を追加</div>' +
        '<form id="add-tpl-form" class="form-grid">' +
        '<div class="form-group"><label class="form-label">テンプレート名（必須）</label>' +
        '<input type="text" name="title" class="form-input" required placeholder="例：来店3日後のお礼メッセージ" /></div>' +
        '<div class="form-group"><label class="form-label">配信タイミング</label>' +
        '<input type="text" name="timing" class="form-input" placeholder="例：Day 3（3日後）" /></div>' +
        '<div class="form-group full"><label class="form-label">対象タグ</label>' +
        '<select name="targetTagId" class="form-select">' +
        renderTagSelectOptions("") +
        "</select></div>" +
        '<div class="form-group full"><label class="form-label">本文（必須・{{name}}で友だち名を自動差込）</label>' +
        '<textarea name="body" class="form-textarea" required placeholder="{{name}}さん、こんにちは！"></textarea></div>' +
        '<div class="form-group full"><label class="form-label">運用メモ（任意）</label>' +
        '<input type="text" name="note" class="form-input" placeholder="例：体験レッスン後に手動送信" /></div>' +
        '<div class="form-group full"><div class="btn-row">' +
        '<button type="submit" class="btn btn-primary btn-sm">文面を登録</button>' +
        '<button type="button" class="btn btn-sm" data-action="toggle-add-tpl">キャンセル</button>' +
        "</div></div></form></div>"
    }

    var tplListHtml = ""
    if (appState.templates.length === 0) {
      tplListHtml =
        '<div class="empty-state">ステップ配信文面がまだありません。「＋ 文面を追加」から作成してください。</div>'
    } else {
      tplListHtml = '<div class="item-list">'
      appState.templates.forEach(function (tpl) {
        if (ui.editingTemplateId === tpl.id) {
          tplListHtml +=
            '<div class="item-card editing">' +
            '<div class="sub-title">✏️ 文面を編集</div>' +
            '<form class="edit-tpl-form form-grid" data-id="' +
            esc(tpl.id) +
            '">' +
            '<div class="form-group"><label class="form-label">テンプレート名（必須）</label>' +
            '<input type="text" name="title" class="form-input" required value="' +
            esc(tpl.title) +
            '" /></div>' +
            '<div class="form-group"><label class="form-label">配信タイミング</label>' +
            '<input type="text" name="timing" class="form-input" value="' +
            esc(tpl.timing) +
            '" /></div>' +
            '<div class="form-group full"><label class="form-label">対象タグ</label>' +
            '<select name="targetTagId" class="form-select">' +
            renderTagSelectOptions(tpl.targetTagId) +
            "</select></div>" +
            '<div class="form-group full"><label class="form-label">本文（必須・{{name}}対応）</label>' +
            '<textarea name="body" class="form-textarea" required>' +
            esc(tpl.body) +
            "</textarea></div>" +
            '<div class="form-group full"><label class="form-label">運用メモ</label>' +
            '<input type="text" name="note" class="form-input" value="' +
            esc(tpl.note) +
            '" /></div>' +
            '<div class="form-group full"><div class="btn-row">' +
            '<button type="submit" class="btn btn-primary btn-sm">変更を保存</button>' +
            '<button type="button" class="btn btn-sm" data-action="cancel-edit-tpl">キャンセル</button>' +
            "</div></div></form></div>"
        } else {
          var targetTag = tpl.targetTagId ? getTagById(tpl.targetTagId) : null
          var previewBody = formatTemplateBody(tpl.body, previewName)
          tplListHtml +=
            '<div class="item-card">' +
            '<div class="item-top">' +
            '<div><div class="item-title">' +
            esc(tpl.title) +
            '</div><div class="item-meta"><span>タイミング：' +
            esc(tpl.timing || "随時") +
            "</span><span>対象：" +
            (targetTag ? renderTagChip(targetTag) : "全友だち共通") +
            "</span></div></div>" +
            '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary btn-sm" data-action="copy-tpl" data-id="' +
            esc(tpl.id) +
            '">📋 コピー</button>' +
            '<button type="button" class="btn btn-sm" data-action="edit-tpl" data-id="' +
            esc(tpl.id) +
            '">✏️ 編集</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-action="delete-tpl" data-id="' +
            esc(tpl.id) +
            '">🗑️ 削除</button>' +
            "</div></div>" +
            '<div class="message-preview-box">' +
            esc(previewBody) +
            "</div>" +
            (tpl.note ? '<div class="muted">メモ：' + esc(tpl.note) + "</div>" : "") +
            "</div>"
        }
      })
      tplListHtml += "</div>"
    }

    // Right: Tags
    var addTagHtml = ""
    if (ui.showAddTagForm) {
      addTagHtml =
        '<div class="item-card editing" style="margin-bottom:12px;">' +
        '<div class="sub-title">＋ 新しいタグを作成</div>' +
        '<form id="add-tag-form" class="form-grid">' +
        '<div class="form-group full"><label class="form-label">タグ名（必須）</label>' +
        '<input type="text" name="name" class="form-input" required placeholder="例：体験申込済み" /></div>' +
        '<div class="form-group full"><label class="form-label">色</label>' +
        '<select name="color" class="form-select">' +
        renderColorSelectOptions("green") +
        "</select></div>" +
        '<div class="form-group full"><label class="form-label">説明（任意）</label>' +
        '<input type="text" name="description" class="form-input" placeholder="このタグの付与条件など" /></div>' +
        '<div class="form-group full"><div class="btn-row">' +
        '<button type="submit" class="btn btn-primary btn-sm">タグを追加</button>' +
        '<button type="button" class="btn btn-sm" data-action="toggle-add-tag">キャンセル</button>' +
        "</div></div></form></div>"
    }

    var tagListHtml = ""
    if (appState.tags.length === 0) {
      tagListHtml =
        '<div class="empty-state">タグがまだありません。「＋ タグ追加」から作成してください。</div>'
    } else {
      tagListHtml = '<div class="item-list">'
      appState.tags.forEach(function (t) {
        var count = appState.friends.filter(function (f) {
          return f.tagIds.indexOf(t.id) !== -1
        }).length
        if (ui.editingTagId === t.id) {
          tagListHtml +=
            '<div class="item-card editing">' +
            '<form class="edit-tag-form form-grid" data-id="' +
            esc(t.id) +
            '">' +
            '<div class="form-group full"><label class="form-label">タグ名（必須）</label>' +
            '<input type="text" name="name" class="form-input" required value="' +
            esc(t.name) +
            '" /></div>' +
            '<div class="form-group full"><label class="form-label">色</label>' +
            '<select name="color" class="form-select">' +
            renderColorSelectOptions(t.color) +
            "</select></div>" +
            '<div class="form-group full"><label class="form-label">説明</label>' +
            '<input type="text" name="description" class="form-input" value="' +
            esc(t.description) +
            '" /></div>' +
            '<div class="form-group full"><div class="btn-row">' +
            '<button type="submit" class="btn btn-primary btn-sm">保存</button>' +
            '<button type="button" class="btn btn-sm" data-action="cancel-edit-tag">キャンセル</button>' +
            "</div></div></form></div>"
        } else {
          tagListHtml +=
            '<div class="item-card">' +
            '<div class="item-top">' +
            "<div>" +
            renderTagChip(t) +
            ' <span class="muted">（' +
            count +
            "名）</span></div>" +
            '<div class="btn-row">' +
            '<button type="button" class="btn btn-sm" data-action="edit-tag" data-id="' +
            esc(t.id) +
            '">✏️</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-action="delete-tag" data-id="' +
            esc(t.id) +
            '">🗑️</button>' +
            "</div></div>" +
            (t.description ? '<div class="muted">' + esc(t.description) + "</div>" : "") +
            "</div>"
        }
      })
      tagListHtml += "</div>"
    }

    return (
      '<div class="split-grid">' +
      '<div class="card">' +
      '<div class="card-header">' +
      '<h2 class="card-title">✉️ ステップ配信文面（' +
      appState.templates.length +
      "件）</h2>" +
      '<button type="button" class="btn btn-primary btn-sm" data-action="toggle-add-tpl">' +
      (ui.showAddTemplateForm ? "閉じる" : "＋ 文面を追加") +
      "</button>" +
      "</div>" +
      '<div class="form-group" style="margin-bottom:12px;">' +
      '<label class="form-label" for="tpl-preview-friend">宛名（{{name}}）の差込プレビュー</label>' +
      '<select id="tpl-preview-friend" class="form-select">' +
      friendPreviewOpts +
      "</select>" +
      "</div>" +
      addTplHtml +
      tplListHtml +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header">' +
      '<h2 class="card-title">🏷️ タグ管理（' +
      appState.tags.length +
      "件）</h2>" +
      '<button type="button" class="btn btn-soft btn-sm" data-action="toggle-add-tag">' +
      (ui.showAddTagForm ? "閉じる" : "＋ タグ追加") +
      "</button>" +
      "</div>" +
      addTagHtml +
      tagListHtml +
      "</div>" +
      "</div>"
    )
  }

  // ==================== TAB 4: DATA MANAGEMENT ====================
  function renderDataTab() {
    var pcStatus = fsState.dirHandle
      ? "接続中：フォルダ「" +
        esc(fsState.folderName) +
        "」内の " +
        esc(DATA_FILE_NAME) +
        " へ自動保存中" +
        (fsState.lastSavedAt ? "（最終保存 " + esc(fsState.lastSavedAt) + "）" : "")
      : fsState.supported
        ? "未接続（現在はブラウザ内 localStorage にのみ保存されています）"
        : "お使いのブラウザは File System Access API に未対応です（PC版Chrome／Edgeで自動保存が使えます）"

    return (
      '<div class="data-grid">' +
      '<div class="card">' +
      '<h2 class="card-title" style="margin-bottom:8px;">📁 PCフォルダへ自動保存（推奨）</h2>' +
      '<p class="muted">PC版Chrome／Edgeなら、パソコン内の任意のフォルダを指定しておくだけで、変更のたびに <code>' +
      esc(DATA_FILE_NAME) +
      "</code> へ自動で書き出されます。ブラウザ履歴を削除してもデータが残り安全です。</p>" +
      '<div class="item-memo">' +
      pcStatus +
      "</div>" +
      '<div class="btn-row">' +
      (fsState.supported
        ? '<button type="button" class="btn btn-primary" data-action="fs-connect">📁 保存フォルダを選択</button>'
        : "") +
      (fsState.dirHandle
        ? '<button type="button" class="btn" data-action="fs-save-now">💾 今すぐ手動保存</button>' +
          '<button type="button" class="btn btn-danger" data-action="fs-disconnect">連携解除</button>'
        : fsState.savedHandle
          ? '<button type="button" class="btn btn-soft" data-action="fs-reconnect">🔄 前回フォルダへ再接続</button>'
          : "") +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title" style="margin-bottom:8px;">💾 JSONバックアップ＆復元</h2>' +
      '<p class="muted">全データ（友だち・タグ・ステップ文面）を1つのJSONファイルとして保存・復元できます。別PCへの引っ越しにも使えます。</p>' +
      '<div class="btn-row" style="margin-bottom:10px;">' +
      '<button type="button" class="btn btn-primary" data-action="export-json">⬇️ JSONを書き出す</button>' +
      '<label class="btn" style="cursor:pointer;">⬆️ JSONを読み込んで復元' +
      '<input type="file" id="import-json-input" accept=".json,application/json" style="display:none;" />' +
      "</label>" +
      "</div>" +
      "</div>" +
      '<div class="card">' +
      '<h2 class="card-title" style="margin-bottom:8px;">📊 Excel用CSV書き出し</h2>' +
      '<p class="muted">UTF-8（BOM付き）で書き出すため、Excelでそのまま開いても文字化けしません。</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-soft" data-action="export-csv-friends">📄 友だち・タグ台帳CSV</button>' +
      '<button type="button" class="btn btn-soft" data-action="export-csv-templates">📄 ステップ文面CSV</button>' +
      "</div>" +
      "</div>" +
      '<div class="card danger-zone">' +
      '<h2 class="card-title" style="margin-bottom:8px;color:var(--danger);">⚠️ サンプル再投入・全データ初期化</h2>' +
      '<p class="muted">誤操作防止のため、どちらも実行前に確認ダイアログが表示されます。</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn" data-action="reload-sample">🔄 サンプルデータを再投入</button>' +
      '<button type="button" class="btn btn-danger" data-action="reset-empty">🗑️ 全データを空に初期化</button>' +
      "</div>" +
      "</div>" +
      "</div>"
    )
  }

  function renderTabContent() {
    var container = document.getElementById("tab-content")
    if (!container) return
    if (currentTab === "diagnosis") {
      container.innerHTML = renderDiagnosisTab()
    } else if (currentTab === "friends") {
      container.innerHTML = renderFriendsTab()
    } else if (currentTab === "templates") {
      container.innerHTML = renderTemplatesTab()
    } else if (currentTab === "data") {
      container.innerHTML = renderDataTab()
    }
  }

  function renderAll() {
    renderHeaderStats()
    renderStorageBar()
    renderMainTabs()
    renderTabContent()
  }

  // ==================== EXPORT HELPERS ====================
  function downloadBlob(content, filename, mimeType) {
    var blob = new Blob([content], { type: mimeType })
    var url = URL.createObjectURL(blob)
    var a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function csvCell(val) {
    var s = String(val == null ? "" : val).replace(/"/g, '""')
    return '"' + s + '"'
  }

  function exportFriendsCsv() {
    var header = [
      "友だち名",
      "LINE ID",
      "ステータス",
      "流入経路",
      "タグ",
      "次回連絡予定日",
      "メモ",
      "登録日",
    ]
    var rows = [header.map(csvCell).join(",")]
    appState.friends.forEach(function (f) {
      var st = STATUS_OPTIONS.find(function (s) {
        return s.value === f.status
      })
      var tagNames = f.tagIds
        .map(function (tid) {
          var t = getTagById(tid)
          return t ? t.name : ""
        })
        .filter(Boolean)
        .join(" / ")
      rows.push(
        [
          f.name,
          f.lineHandle,
          st ? st.label : f.status,
          f.source,
          tagNames,
          f.nextActionDate,
          f.memo,
          f.createdAt,
        ]
          .map(csvCell)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + rows.join("\r\n"),
      "line-friends-" + todayYMD() + ".csv",
      "text/csv;charset=utf-8",
    )
    showToast("友だち・タグ台帳CSVを書き出しました")
  }

  function exportTemplatesCsv() {
    var header = ["テンプレート名", "配信タイミング", "対象タグ", "本文", "メモ"]
    var rows = [header.map(csvCell).join(",")]
    appState.templates.forEach(function (tpl) {
      var t = tpl.targetTagId ? getTagById(tpl.targetTagId) : null
      rows.push(
        [tpl.title, tpl.timing, t ? t.name : "全友だち共通", tpl.body, tpl.note]
          .map(csvCell)
          .join(","),
      )
    })
    downloadBlob(
      "\uFEFF" + rows.join("\r\n"),
      "line-templates-" + todayYMD() + ".csv",
      "text/csv;charset=utf-8",
    )
    showToast("ステップ文面CSVを書き出しました")
  }

  // ==================== EVENT HANDLERS ====================
  function bindEvents() {
    document.getElementById("main-tabs").addEventListener("click", function (e) {
      var btn = e.target.closest(".tab-btn")
      if (!btn) return
      var tab = btn.getAttribute("data-tab")
      if (tab && tab !== currentTab) {
        currentTab = tab
        renderMainTabs()
        renderTabContent()
      }
    })

    document.addEventListener("click", function (e) {
      var target = e.target.closest("[data-action]")
      if (!target) return
      var action = target.getAttribute("data-action")

      if (action === "fs-connect") {
        connectPcFolder()
      } else if (action === "fs-reconnect") {
        reconnectSavedFolder()
      } else if (action === "fs-disconnect") {
        disconnectPcFolder()
      } else if (action === "fs-save-now") {
        queueWriteToPcFolder(JSON.stringify(appState, null, 2))
        showToast("PCフォルダへ保存しました")
      } else if (action === "quiz-select") {
        var qid = target.getAttribute("data-qid")
        var oid = target.getAttribute("data-oid")
        ui.quizAnswers[qid] = oid
        renderTabContent()
      } else if (action === "quiz-reset") {
        ui.quizAnswers = {}
        ui.quizFriendName = ""
        ui.quizLineHandle = ""
        ui.quizMemo = ""
        renderTabContent()
      } else if (action === "copy-quiz-tpl") {
        var tplId = target.getAttribute("data-tpl-id")
        var tpl = appState.templates.find(function (t) {
          return t.id === tplId
        })
        if (tpl) {
          copyText(formatTemplateBody(tpl.body, ui.quizFriendName))
        }
      } else if (action === "toggle-add-friend") {
        ui.showAddFriendForm = !ui.showAddFriendForm
        renderTabContent()
      } else if (action === "edit-friend") {
        ui.editingFriendId = target.getAttribute("data-id")
        renderTabContent()
      } else if (action === "cancel-edit-friend") {
        ui.editingFriendId = null
        renderTabContent()
      } else if (action === "delete-friend") {
        var frId = target.getAttribute("data-id")
        var fr = appState.friends.find(function (x) {
          return x.id === frId
        })
        if (!fr) return
        if (
          !window.confirm(
            "友だち「" + fr.name + "」を台帳から削除しますか？この操作は元に戻せません。",
          )
        ) {
          return
        }
        appState.friends = appState.friends.filter(function (x) {
          return x.id !== frId
        })
        if (ui.editingFriendId === frId) ui.editingFriendId = null
        if (ui.previewFriendId === frId) ui.previewFriendId = ""
        saveState()
        renderTabContent()
        showToast("友だち「" + fr.name + "」を削除しました")
      } else if (action === "copy-friend-tpl") {
        var copyFrId = target.getAttribute("data-id")
        var copyFr = appState.friends.find(function (x) {
          return x.id === copyFrId
        })
        if (!copyFr) return
        var best = getBestTemplateForFriend(copyFr)
        if (best) {
          copyText(
            formatTemplateBody(best.body, copyFr.name),
            "「" + best.title + "」を" + copyFr.name + "さん向けにコピーしました",
          )
        }
      } else if (action === "toggle-add-tpl") {
        ui.showAddTemplateForm = !ui.showAddTemplateForm
        renderTabContent()
      } else if (action === "edit-tpl") {
        ui.editingTemplateId = target.getAttribute("data-id")
        renderTabContent()
      } else if (action === "cancel-edit-tpl") {
        ui.editingTemplateId = null
        renderTabContent()
      } else if (action === "delete-tpl") {
        var delTplId = target.getAttribute("data-id")
        var delTpl = appState.templates.find(function (x) {
          return x.id === delTplId
        })
        if (!delTpl) return
        if (!window.confirm("ステップ文面「" + delTpl.title + "」を削除しますか？")) {
          return
        }
        appState.templates = appState.templates.filter(function (x) {
          return x.id !== delTplId
        })
        if (ui.editingTemplateId === delTplId) ui.editingTemplateId = null
        saveState()
        renderTabContent()
        showToast("ステップ文面を削除しました")
      } else if (action === "copy-tpl") {
        var cTplId = target.getAttribute("data-id")
        var cTpl = appState.templates.find(function (x) {
          return x.id === cTplId
        })
        if (cTpl) {
          var pf = appState.friends.find(function (f) {
            return f.id === ui.previewFriendId
          })
          copyText(formatTemplateBody(cTpl.body, pf ? pf.name : ""))
        }
      } else if (action === "toggle-add-tag") {
        ui.showAddTagForm = !ui.showAddTagForm
        renderTabContent()
      } else if (action === "edit-tag") {
        ui.editingTagId = target.getAttribute("data-id")
        renderTabContent()
      } else if (action === "cancel-edit-tag") {
        ui.editingTagId = null
        renderTabContent()
      } else if (action === "delete-tag") {
        var delTagId = target.getAttribute("data-id")
        var delTag = getTagById(delTagId)
        if (!delTag) return
        if (
          !window.confirm(
            "タグ「#" +
              delTag.name +
              "」を削除しますか？\n（友だちからこのタグが外れ、このタグ指定の文面は「全友だち共通」に戻ります）",
          )
        ) {
          return
        }
        appState.tags = appState.tags.filter(function (t) {
          return t.id !== delTagId
        })
        appState.friends.forEach(function (f) {
          f.tagIds = f.tagIds.filter(function (tid) {
            return tid !== delTagId
          })
        })
        appState.templates.forEach(function (tpl) {
          if (tpl.targetTagId === delTagId) tpl.targetTagId = ""
        })
        if (ui.editingTagId === delTagId) ui.editingTagId = null
        if (ui.friendTagFilter === delTagId) ui.friendTagFilter = "all"
        saveState()
        renderTabContent()
        showToast("タグ「#" + delTag.name + "」を削除しました")
      } else if (action === "export-json") {
        downloadBlob(
          JSON.stringify(appState, null, 2),
          "lstep-daitai-backup-" + todayYMD() + ".json",
          "application/json",
        )
        showToast("JSONバックアップを書き出しました")
      } else if (action === "export-csv-friends") {
        exportFriendsCsv()
      } else if (action === "export-csv-templates") {
        exportTemplatesCsv()
      } else if (action === "reload-sample") {
        if (
          !window.confirm(
            "現在のデータを上書きして、サンプルデータを再投入しますか？\n（必要な場合は先にJSONバックアップを書き出してください）",
          )
        ) {
          return
        }
        appState = createSampleData()
        ui.editingFriendId = null
        ui.editingTemplateId = null
        ui.editingTagId = null
        ui.friendTagFilter = "all"
        ui.friendStatusFilter = "all"
        ui.friendSearch = ""
        ui.previewFriendId = ""
        saveState()
        renderTabContent()
        showToast("サンプルデータを再投入しました")
      } else if (action === "reset-empty") {
        if (
          !window.confirm(
            "友だち・タグ・ステップ文面をすべて空に初期化しますか？\nこの操作は元に戻せません。",
          )
        ) {
          return
        }
        appState = createEmptyData()
        ui.editingFriendId = null
        ui.editingTemplateId = null
        ui.editingTagId = null
        ui.friendTagFilter = "all"
        ui.friendStatusFilter = "all"
        ui.friendSearch = ""
        ui.previewFriendId = ""
        saveState()
        renderTabContent()
        showToast("全データを空に初期化しました")
      }
    })

    // Input & Change events
    document.addEventListener("input", function (e) {
      var id = e.target.id
      if (id === "friend-search") {
        ui.friendSearch = e.target.value
        renderTabContent()
        var el = document.getElementById("friend-search")
        if (el) {
          el.focus()
          el.setSelectionRange(el.value.length, el.value.length)
        }
      } else if (id === "quiz-friend-name") {
        ui.quizFriendName = e.target.value
        // Update message previews in-place without losing input focus
        var res = getDiagnosisResult()
        var boxes = document.querySelectorAll(".message-preview-box")
        boxes.forEach(function (box, idx) {
          if (res.matchedTemplates[idx]) {
            box.textContent = formatTemplateBody(res.matchedTemplates[idx].body, ui.quizFriendName)
          }
        })
      } else if (id === "quiz-line-handle") {
        ui.quizLineHandle = e.target.value
      } else if (id === "quiz-memo") {
        ui.quizMemo = e.target.value
      }
    })

    document.addEventListener("change", function (e) {
      var id = e.target.id
      if (id === "friend-tag-filter") {
        ui.friendTagFilter = e.target.value
        renderTabContent()
      } else if (id === "friend-status-filter") {
        ui.friendStatusFilter = e.target.value
        renderTabContent()
      } else if (id === "tpl-preview-friend") {
        ui.previewFriendId = e.target.value
        renderTabContent()
      } else if (id === "import-json-input") {
        var file = e.target.files && e.target.files[0]
        if (!file) return
        var reader = new FileReader()
        reader.onload = function () {
          try {
            var parsed = normalizeState(JSON.parse(String(reader.result || "")))
            if (!parsed) throw new Error("Invalid JSON structure")
            if (
              !window.confirm(
                "現在のデータを上書きして、選択したJSONファイル（友だち" +
                  parsed.friends.length +
                  "名・タグ" +
                  parsed.tags.length +
                  "件・文面" +
                  parsed.templates.length +
                  "件）を復元しますか？",
              )
            ) {
              return
            }
            appState = parsed
            ui.editingFriendId = null
            ui.editingTemplateId = null
            ui.editingTagId = null
            ui.friendTagFilter = "all"
            ui.friendStatusFilter = "all"
            ui.previewFriendId = ""
            saveState()
            renderTabContent()
            showToast("JSONファイルからデータを復元しました")
          } catch (err) {
            showToast("JSONファイルの読み込みに失敗しました。形式を確認してください。")
          }
        }
        reader.readAsText(file)
        e.target.value = ""
      }
    })

    // Form submissions
    document.addEventListener("submit", function (e) {
      var form = e.target

      if (form.id === "quiz-register-form") {
        e.preventDefault()
        var res = getDiagnosisResult()
        if (!res.completed) return
        var nameVal = ui.quizFriendName.trim() || "診断テスト友だち"
        var finalTagIds = []
        res.suggestedTagSpecs.forEach(function (sp) {
          var existing = appState.tags.find(function (t) {
            return t.name === sp.name
          })
          if (!existing) {
            existing = {
              id: uid("tag"),
              name: sp.name,
              color: sp.color,
              description: "診断フォームから自動作成",
            }
            appState.tags.push(existing)
          }
          if (finalTagIds.indexOf(existing.id) === -1) {
            finalTagIds.push(existing.id)
          }
        })

        var answerSummary = res.selectedOptions
          .map(function (item) {
            return item.option.label
          })
          .join(" / ")

        appState.friends.unshift({
          id: uid("fr"),
          name: nameVal,
          lineHandle: ui.quizLineHandle.trim(),
          status: "new",
          source: "Web診断フォーム",
          tagIds: finalTagIds,
          nextActionDate: todayYMD(),
          memo:
            (ui.quizMemo.trim() ? ui.quizMemo.trim() + "\n" : "") + "【診断回答】" + answerSummary,
          createdAt: todayYMD(),
          updatedAt: todayYMD(),
        })
        saveState()
        ui.quizFriendName = ""
        ui.quizLineHandle = ""
        ui.quizMemo = ""
        currentTab = "friends"
        renderMainTabs()
        renderTabContent()
        showToast("「" + nameVal + "」さんをタグ付きで友だち台帳へ登録しました")
      } else if (form.id === "add-friend-form") {
        e.preventDefault()
        var name = document.getElementById("add-fr-name").value.trim()
        if (!name) return
        var checkedTags = Array.prototype.slice
          .call(form.querySelectorAll('input[name="add_fr_tags"]:checked'))
          .map(function (el) {
            return el.value
          })
        appState.friends.unshift({
          id: uid("fr"),
          name: name,
          lineHandle: document.getElementById("add-fr-handle").value.trim(),
          status: document.getElementById("add-fr-status").value,
          source: document.getElementById("add-fr-source").value.trim(),
          tagIds: checkedTags,
          nextActionDate: document.getElementById("add-fr-next").value,
          memo: document.getElementById("add-fr-memo").value.trim(),
          createdAt: todayYMD(),
          updatedAt: todayYMD(),
        })
        ui.showAddFriendForm = false
        saveState()
        renderTabContent()
        showToast("友だち「" + name + "」を登録しました")
      } else if (form.classList.contains("edit-friend-form")) {
        e.preventDefault()
        var fid = form.getAttribute("data-id")
        var fObj = appState.friends.find(function (x) {
          return x.id === fid
        })
        if (!fObj) return
        var newName = form.querySelector('[name="name"]').value.trim()
        if (!newName) return
        fObj.name = newName
        fObj.lineHandle = form.querySelector('[name="lineHandle"]').value.trim()
        fObj.status = form.querySelector('[name="status"]').value
        fObj.source = form.querySelector('[name="source"]').value.trim()
        fObj.nextActionDate = form.querySelector('[name="nextActionDate"]').value
        fObj.memo = form.querySelector('[name="memo"]').value.trim()
        fObj.tagIds = Array.prototype.slice
          .call(form.querySelectorAll('input[name="edit_fr_tags"]:checked'))
          .map(function (el) {
            return el.value
          })
        fObj.updatedAt = todayYMD()
        ui.editingFriendId = null
        saveState()
        renderTabContent()
        showToast("友だち情報を更新しました")
      } else if (form.id === "add-tpl-form") {
        e.preventDefault()
        var tTitle = form.querySelector('[name="title"]').value.trim()
        var tBody = form.querySelector('[name="body"]').value.trim()
        if (!tTitle || !tBody) return
        appState.templates.push({
          id: uid("tpl"),
          title: tTitle,
          timing: form.querySelector('[name="timing"]').value.trim() || "随時",
          targetTagId: form.querySelector('[name="targetTagId"]').value,
          body: tBody,
          note: form.querySelector('[name="note"]').value.trim(),
        })
        ui.showAddTemplateForm = false
        saveState()
        renderTabContent()
        showToast("ステップ文面「" + tTitle + "」を追加しました")
      } else if (form.classList.contains("edit-tpl-form")) {
        e.preventDefault()
        var tid = form.getAttribute("data-id")
        var tplObj = appState.templates.find(function (x) {
          return x.id === tid
        })
        if (!tplObj) return
        var eTitle = form.querySelector('[name="title"]').value.trim()
        var eBody = form.querySelector('[name="body"]').value.trim()
        if (!eTitle || !eBody) return
        tplObj.title = eTitle
        tplObj.timing = form.querySelector('[name="timing"]').value.trim() || "随時"
        tplObj.targetTagId = form.querySelector('[name="targetTagId"]').value
        tplObj.body = eBody
        tplObj.note = form.querySelector('[name="note"]').value.trim()
        ui.editingTemplateId = null
        saveState()
        renderTabContent()
        showToast("ステップ文面を更新しました")
      } else if (form.id === "add-tag-form") {
        e.preventDefault()
        var tagName = form.querySelector('[name="name"]').value.trim()
        if (!tagName) return
        appState.tags.push({
          id: uid("tag"),
          name: tagName,
          color: form.querySelector('[name="color"]').value,
          description: form.querySelector('[name="description"]').value.trim(),
        })
        ui.showAddTagForm = false
        saveState()
        renderTabContent()
        showToast("タグ「#" + tagName + "」を追加しました")
      } else if (form.classList.contains("edit-tag-form")) {
        e.preventDefault()
        var editTid = form.getAttribute("data-id")
        var tagObj = getTagById(editTid)
        if (!tagObj) return
        var newTagName = form.querySelector('[name="name"]').value.trim()
        if (!newTagName) return
        tagObj.name = newTagName
        tagObj.color = form.querySelector('[name="color"]').value
        tagObj.description = form.querySelector('[name="description"]').value.trim()
        ui.editingTagId = null
        saveState()
        renderTabContent()
        showToast("タグ「#" + newTagName + "」を更新しました")
      }
    })
  }

  // Init
  bindEvents()
  renderAll()
  loadPersistedDirHandle().then(function (handle) {
    if (handle) {
      fsState.savedHandle = handle
      renderStorageBar()
    }
  })
})()
