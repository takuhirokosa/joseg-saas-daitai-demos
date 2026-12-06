/* 課題・スプリント管理ボード（無料体験版）: ブラウザ内保存のみ・外部送信なし */
function D(n) {
  var d = new Date()
  d.setDate(d.getDate() + n)
  return (
    d.getFullYear() +
    "-" +
    ("0" + (d.getMonth() + 1)).slice(-2) +
    "-" +
    ("0" + d.getDate()).slice(-2)
  )
}
function isOpen(it) {
  return it.status !== "Done" && it.status !== "Canceled"
}
function pts(arr) {
  return arr.reduce(function (s, i) {
    return s + (Number(i.estimate) || 0)
  }, 0)
}
var CONFIG = {
  key: "linear-daitai",
  tabs: [
    {
      id: "issues",
      label: "課題ボード",
      heading: "課題ボード",
      lead: "課題をステータス・優先度・見積もりポイントで管理します。期限を過ぎた未完了の課題は赤く表示されます。",
      addLabel: "課題を追加",
      titleField: "title",
      filterField: "status",
      fields: [
        { k: "title", label: "課題タイトル", type: "text", req: true },
        {
          k: "status",
          label: "ステータス",
          type: "select",
          options: ["Backlog", "Todo", "In Progress", "In Review", "Done", "Canceled"],
          def: "Todo",
        },
        {
          k: "priority",
          label: "優先度",
          type: "select",
          options: ["Urgent", "High", "Medium", "Low", "なし"],
          def: "Medium",
        },
        { k: "assignee", label: "担当者", type: "text" },
        { k: "estimate", label: "見積もり", type: "number", def: 1, unit: "ポイント" },
        { k: "cycle", label: "サイクル名", type: "text" },
        { k: "project", label: "プロジェクト名", type: "text" },
        { k: "due", label: "期限", type: "date" },
      ],
      cardFields: ["priority", "assignee", "estimate", "cycle", "project", "due"],
      badge: function (it) {
        var m = {
          Backlog: "mute",
          Todo: "info",
          "In Progress": "warn",
          "In Review": "warn",
          Done: "ok",
          Canceled: "mute",
        }
        return { text: it.status, cls: m[it.status] || "mute" }
      },
      derived: function (it, S, H) {
        if (it.due && isOpen(it) && it.due < H.today())
          return [{ label: "期限", value: "期限超過（" + it.due + "）", cls: "ng" }]
        if (it.priority === "Urgent" && isOpen(it))
          return [{ label: "注意", value: "Urgent：最優先で着手", cls: "warn" }]
        return []
      },
      summary: function (items, S, H) {
        var open = items.filter(isOpen)
        var done = items.filter(function (i) {
          return i.status === "Done"
        })
        var over = open.filter(function (i) {
          return i.due && i.due < H.today()
        }).length
        var total = items.filter(function (i) {
          return i.status !== "Canceled"
        })
        return [
          { label: "未完了の課題", value: open.length + " 件" },
          {
            label: "完了率",
            value: (total.length ? Math.round((done.length / total.length) * 100) : 0) + "%",
            cls: "ok",
            sub: "Canceledを除く",
          },
          { label: "期限超過", value: over + " 件", cls: over ? "ng" : "" },
          { label: "未完了ポイント", value: pts(open) + " pt" },
        ]
      },
      sample: function () {
        return [
          {
            title: "ログイン後に画面が真っ白になる",
            status: "In Progress",
            priority: "Urgent",
            assignee: "山田",
            estimate: 3,
            cycle: "サイクル12",
            project: "アプリ品質改善",
            due: D(1),
          },
          {
            title: "請求書PDFの文言を修正",
            status: "Todo",
            priority: "Medium",
            assignee: "佐藤",
            estimate: 1,
            cycle: "サイクル12",
            project: "請求機能",
            due: D(-2),
          },
          {
            title: "検索の絞り込み条件を追加",
            status: "In Review",
            priority: "High",
            assignee: "田中",
            estimate: 5,
            cycle: "サイクル12",
            project: "検索改善",
            due: D(3),
          },
          {
            title: "新規登録フローのA/Bテスト設計",
            status: "Backlog",
            priority: "Low",
            assignee: "",
            estimate: 8,
            cycle: "",
            project: "検索改善",
            due: "",
          },
          {
            title: "通知メールの文面見直し",
            status: "Done",
            priority: "Medium",
            assignee: "佐藤",
            estimate: 2,
            cycle: "サイクル11",
            project: "請求機能",
            due: D(-8),
          },
          {
            title: "管理画面のCSV出力",
            status: "Done",
            priority: "High",
            assignee: "山田",
            estimate: 3,
            cycle: "サイクル11",
            project: "請求機能",
            due: D(-9),
          },
          {
            title: "旧API仕様の廃止",
            status: "Canceled",
            priority: "なし",
            assignee: "田中",
            estimate: 2,
            cycle: "",
            project: "アプリ品質改善",
            due: "",
          },
        ]
      },
    },
    {
      id: "cycles",
      label: "サイクル",
      heading: "サイクル（スプリント）",
      lead: "期間ごとの計画ポイントと消化ポイントを、課題ボードの内容から自動で集計します（サイクル名が一致する課題が対象）。",
      addLabel: "サイクルを追加",
      titleField: "name",
      filterField: "status",
      fields: [
        { k: "name", label: "サイクル名", type: "text", req: true },
        { k: "start", label: "開始日", type: "date", def: D(0) },
        { k: "end", label: "終了日", type: "date", def: D(14) },
        { k: "goal", label: "ゴール", type: "text" },
        { k: "capacity", label: "チームの容量", type: "number", def: 20, unit: "ポイント" },
        {
          k: "status",
          label: "状態",
          type: "select",
          options: ["予定", "進行中", "完了"],
          def: "予定",
        },
      ],
      cardFields: ["start", "end", "goal", "capacity"],
      badge: function (it) {
        var m = { 予定: "info", 進行中: "warn", 完了: "ok" }
        return { text: it.status, cls: m[it.status] || "mute" }
      },
      derived: function (it, S) {
        var mine = (S.issues || []).filter(function (i) {
          return i.cycle === it.name && i.status !== "Canceled"
        })
        var plan = pts(mine)
        var done = pts(
          mine.filter(function (i) {
            return i.status === "Done"
          }),
        )
        var rate = plan ? Math.round((done / plan) * 100) : 0
        var cap = Number(it.capacity) || 0
        return [
          { label: "計画 / 消化", value: plan + " pt / " + done + " pt" },
          {
            label: "進捗",
            html: rate + '%<span class="bar"><i style="left:0;width:' + rate + '%"></i></span>',
            cls: rate >= 80 ? "ok" : "",
          },
          {
            label: "容量に対する計画",
            value: cap
              ? Math.round((plan / cap) * 100) + "%" + (plan > cap ? "（積みすぎ）" : "")
              : "—",
            cls: plan > cap ? "warn" : "",
          },
        ]
      },
      summary: function (items, S) {
        var run = items.filter(function (i) {
          return i.status === "進行中"
        })
        var cur = run[0]
        var mine = cur
          ? (S.issues || []).filter(function (i) {
              return i.cycle === cur.name && i.status !== "Canceled"
            })
          : []
        return [
          { label: "サイクル数", value: items.length + " 件" },
          { label: "進行中", value: run.length + " 件", cls: "ok" },
          { label: "進行中の計画", value: pts(mine) + " pt", sub: cur ? cur.name : "なし" },
          {
            label: "完了サイクル",
            value:
              items.filter(function (i) {
                return i.status === "完了"
              }).length + " 件",
          },
        ]
      },
      sample: function () {
        return [
          {
            name: "サイクル11",
            start: D(-28),
            end: D(-14),
            goal: "請求まわりの小さな不具合を片付ける",
            capacity: 12,
            status: "完了",
          },
          {
            name: "サイクル12",
            start: D(-13),
            end: D(1),
            goal: "品質改善と検索の絞り込み",
            capacity: 12,
            status: "進行中",
          },
          {
            name: "サイクル13",
            start: D(2),
            end: D(16),
            goal: "新規登録フローの改善",
            capacity: 14,
            status: "予定",
          },
        ]
      },
    },
    {
      id: "projects",
      label: "ロードマップ",
      heading: "プロジェクト・ロードマップ",
      lead: "プロジェクトごとの期限・健康状態・関連課題の完了状況を一覧します（プロジェクト名が一致する課題が対象）。",
      addLabel: "プロジェクトを追加",
      titleField: "name",
      filterField: "health",
      fields: [
        { k: "name", label: "プロジェクト名", type: "text", req: true },
        { k: "lead", label: "リード", type: "text" },
        {
          k: "status",
          label: "状態",
          type: "select",
          options: ["計画中", "進行中", "保留", "完了"],
          def: "計画中",
        },
        {
          k: "health",
          label: "健康状態",
          type: "select",
          options: ["順調", "注意", "遅延"],
          def: "順調",
        },
        { k: "target", label: "目標日", type: "date" },
        { k: "note", label: "メモ", type: "textarea" },
      ],
      cardFields: ["lead", "status", "target", "note"],
      badge: function (it) {
        var m = { 順調: "ok", 注意: "warn", 遅延: "ng" }
        return { text: it.health, cls: m[it.health] || "mute" }
      },
      derived: function (it, S) {
        var mine = (S.issues || []).filter(function (i) {
          return i.project === it.name && i.status !== "Canceled"
        })
        var done = mine.filter(function (i) {
          return i.status === "Done"
        }).length
        var rate = mine.length ? Math.round((done / mine.length) * 100) : 0
        return [
          { label: "関連課題（完了/全体）", value: done + " / " + mine.length + " 件" },
          {
            label: "課題の完了率",
            html: rate + '%<span class="bar"><i style="left:0;width:' + rate + '%"></i></span>',
          },
        ]
      },
      summary: function (items) {
        var c = function (h) {
          return items.filter(function (i) {
            return i.health === h
          }).length
        }
        return [
          { label: "プロジェクト数", value: items.length + " 件" },
          { label: "順調", value: c("順調") + " 件", cls: "ok" },
          { label: "注意", value: c("注意") + " 件", cls: c("注意") ? "warn" : "" },
          { label: "遅延", value: c("遅延") + " 件", cls: c("遅延") ? "ng" : "" },
        ]
      },
      sample: function () {
        return [
          {
            name: "アプリ品質改善",
            lead: "山田",
            status: "進行中",
            health: "注意",
            target: D(20),
            note: "不具合の再現手順の整理が追いついていない",
          },
          {
            name: "請求機能",
            lead: "佐藤",
            status: "進行中",
            health: "順調",
            target: D(10),
            note: "PDF出力とCSV出力は完了。文言の最終確認待ち",
          },
          {
            name: "検索改善",
            lead: "田中",
            status: "計画中",
            health: "順調",
            target: D(45),
            note: "絞り込み条件の追加とA/Bテスト設計",
          },
        ]
      },
    },
  ],
}

/* ===== 共通エンジン（設定駆動）。ブラウザ内保存のみ・外部送信なし ===== */
;(function () {
  "use strict"
  var C = CONFIG
  var LS_KEY = "joseg-" + C.key + "-v1"
  var state = load()
  var ui = { tab: C.tabs[0].id, q: {}, f: {} }
  var editing = null

  function uid() {
    return "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    })
  }
  function sample() {
    var o = {}
    C.tabs.forEach(function (t) {
      o[t.id] = t.sample().map(function (r) {
        return Object.assign({ id: uid() }, r)
      })
    })
    return o
  }
  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY)
      if (raw) {
        var o = JSON.parse(raw)
        if (o && typeof o === "object") {
          C.tabs.forEach(function (t) {
            if (!Array.isArray(o[t.id])) o[t.id] = []
          })
          return o
        }
      }
    } catch (e) {}
    return sample()
  }
  var lastSaved = ""
  function save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state))
      var d = new Date()
      lastSaved = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2)
    } catch (e) {
      toast("ブラウザへの保存に失敗しました。JSONバックアップを取ってください")
    }
    renderStorage()
  }
  function toast(msg) {
    var el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toast._t)
    toast._t = setTimeout(function () {
      el.classList.add("hidden")
    }, 2600)
  }
  function renderStorage() {
    var n = 0
    C.tabs.forEach(function (t) {
      n += (state[t.id] || []).length
    })
    document.getElementById("storage-bar").innerHTML =
      '<span class="storage-dot"></span>保存先：このブラウザ内（localStorage）／登録 ' +
      n +
      " 件" +
      (lastSaved ? "／最終保存 " + lastSaved : "")
  }
  function today() {
    var d = new Date()
    return (
      d.getFullYear() +
      "-" +
      ("0" + (d.getMonth() + 1)).slice(-2) +
      "-" +
      ("0" + d.getDate()).slice(-2)
    )
  }
  function fmtNum(n) {
    return Number(n || 0).toLocaleString("ja-JP")
  }
  var H = { today: today, fmt: fmtNum, esc: esc }

  function tabById(id) {
    return C.tabs.filter(function (t) {
      return t.id === id
    })[0]
  }

  /* ---------- 一覧タブ ---------- */
  function renderTab(t) {
    var panel = document.getElementById("tab-" + t.id)
    var items = state[t.id] || []
    var sums = t.summary(items, state, H)
    var opts = ""
    if (t.filterField) {
      var f = fieldOf(t, t.filterField)
      opts =
        '<select class="input" id="flt-' +
        t.id +
        '" aria-label="絞り込み"><option value="">すべて（' +
        esc(f.label) +
        "）</option>" +
        f.options
          .map(function (o) {
            return '<option value="' + esc(o) + '">' + esc(o) + "</option>"
          })
          .join("") +
        "</select>"
    }
    panel.innerHTML =
      '<div class="panel-head"><h2>' +
      esc(t.heading) +
      "</h2><p>" +
      esc(t.lead) +
      '</p></div><div class="summary-grid">' +
      sums
        .map(function (s) {
          return (
            '<div class="sum-card ' +
            (s.cls || "") +
            '"><div class="sum-label">' +
            esc(s.label) +
            '</div><div class="sum-value">' +
            esc(s.value) +
            '</div><div class="sum-sub">' +
            esc(s.sub || "") +
            "</div></div>"
          )
        })
        .join("") +
      '</div><div class="toolbar"><input class="input" id="q-' +
      t.id +
      '" type="search" placeholder="キーワードで検索" aria-label="検索">' +
      opts +
      '<button type="button" class="btn primary" data-act="add" data-tab="' +
      t.id +
      '">＋ ' +
      esc(t.addLabel) +
      '</button></div><div class="card-list" id="list-' +
      t.id +
      '"></div>'
    var qEl = document.getElementById("q-" + t.id)
    qEl.value = ui.q[t.id] || ""
    qEl.addEventListener("input", function () {
      ui.q[t.id] = qEl.value
      renderList(t)
    })
    var fEl = document.getElementById("flt-" + t.id)
    if (fEl) {
      fEl.value = ui.f[t.id] || ""
      fEl.addEventListener("change", function () {
        ui.f[t.id] = fEl.value
        renderList(t)
      })
    }
    renderList(t)
  }
  function fieldOf(t, k) {
    return t.fields.filter(function (f) {
      return f.k === k
    })[0]
  }
  function renderList(t) {
    var box = document.getElementById("list-" + t.id)
    var q = (ui.q[t.id] || "").toLowerCase()
    var f = ui.f[t.id] || ""
    var items = (state[t.id] || []).filter(function (it) {
      if (f && String(it[t.filterField]) !== f) return false
      if (q && JSON.stringify(Object.values(it)).toLowerCase().indexOf(q) < 0) return false
      return true
    })
    if (!items.length) {
      box.innerHTML =
        '<div class="empty">該当するデータがありません。「＋ ' +
        esc(t.addLabel) +
        "」から追加できます。</div>"
      return
    }
    box.innerHTML = items
      .map(function (it) {
        var b = t.badge ? t.badge(it, state, H) : null
        var rows = t.cardFields
          .map(function (k) {
            var fl = fieldOf(t, k)
            var v = it[k]
            if (v === "" || v == null) v = "—"
            else if (fl.type === "number") v = fmtNum(v) + (fl.unit ? " " + fl.unit : "")
            return (
              '<div class="row"><span class="k">' +
              esc(fl.label) +
              '</span><span class="v">' +
              esc(v) +
              "</span></div>"
            )
          })
          .join("")
        var dr = (t.derived ? t.derived(it, state, H) : [])
          .map(function (d) {
            return (
              '<div class="row derived ' +
              (d.cls || "") +
              (d.html ? " wide" : "") +
              '"><span class="k">' +
              esc(d.label) +
              '</span><span class="v">' +
              (d.html ? d.html : esc(d.value)) +
              "</span></div>"
            )
          })
          .join("")
        return (
          '<article class="item"><div class="item-head"><h3>' +
          esc(it[t.titleField]) +
          "</h3>" +
          (b ? '<span class="badge ' + b.cls + '">' + esc(b.text) + "</span>" : "") +
          "</div>" +
          rows +
          dr +
          '<div class="item-actions"><button type="button" class="btn" data-act="edit" data-tab="' +
          t.id +
          '" data-id="' +
          esc(it.id) +
          '">編集</button><button type="button" class="btn danger" data-act="del" data-tab="' +
          t.id +
          '" data-id="' +
          esc(it.id) +
          '">削除</button></div></article>'
        )
      })
      .join("")
  }

  /* ---------- 追加・編集モーダル ---------- */
  function openForm(t, id) {
    var it = id
      ? (state[t.id] || []).filter(function (x) {
          return x.id === id
        })[0]
      : null
    editing = { tab: t.id, id: id || null }
    var root = document.getElementById("modal-root")
    root.innerHTML =
      '<div class="modal"><h3>' +
      esc(it ? t.addLabel + "を編集" : t.addLabel + "を追加") +
      '</h3><form id="item-form" novalidate>' +
      t.fields
        .map(function (f) {
          var v = it
            ? it[f.k]
            : f.def != null
              ? typeof f.def === "function"
                ? f.def()
                : f.def
              : ""
          if (v == null) v = ""
          var ctl
          if (f.type === "select") {
            ctl =
              '<select class="input" name="' +
              f.k +
              '">' +
              f.options
                .map(function (o) {
                  return (
                    '<option value="' +
                    esc(o) +
                    '"' +
                    (String(v) === o ? " selected" : "") +
                    ">" +
                    esc(o) +
                    "</option>"
                  )
                })
                .join("") +
              "</select>"
          } else if (f.type === "textarea") {
            ctl = '<textarea class="input" rows="3" name="' + f.k + '">' + esc(v) + "</textarea>"
          } else {
            ctl =
              '<input class="input" name="' +
              f.k +
              '" type="' +
              (f.type === "number" ? "number" : f.type === "date" ? "date" : "text") +
              '"' +
              (f.type === "number" ? ' step="any" inputmode="decimal"' : "") +
              ' value="' +
              esc(v) +
              '">'
          }
          return (
            '<label class="fld"><span>' +
            esc(f.label) +
            (f.req ? " <em>必須</em>" : "") +
            (f.unit ? "（" + esc(f.unit) + "）" : "") +
            "</span>" +
            ctl +
            "</label>"
          )
        })
        .join("") +
      '<div class="form-actions"><button type="button" class="btn" data-act="cancel">キャンセル</button><button type="submit" class="btn primary">保存する</button></div></form></div>'
    root.classList.remove("hidden")
    document.getElementById("item-form").addEventListener("submit", function (e) {
      e.preventDefault()
      submitForm(t)
    })
  }
  function closeForm() {
    var root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
    editing = null
  }
  function submitForm(t) {
    var form = document.getElementById("item-form")
    var rec = {}
    for (var i = 0; i < t.fields.length; i++) {
      var f = t.fields[i]
      var raw = form.elements[f.k].value.trim()
      if (f.req && !raw) {
        toast(f.label + "を入力してください")
        return
      }
      if (f.type === "number") {
        if (raw === "") rec[f.k] = 0
        else {
          var n = Number(raw)
          if (!isFinite(n)) {
            toast(f.label + "は数字で入力してください")
            return
          }
          rec[f.k] = n
        }
      } else rec[f.k] = raw
    }
    var arr = state[t.id]
    if (editing && editing.id) {
      arr = arr.map(function (x) {
        return x.id === editing.id ? Object.assign({}, rec, { id: x.id }) : x
      })
    } else arr = arr.concat([Object.assign({ id: uid() }, rec)])
    state[t.id] = arr
    save()
    closeForm()
    renderAll()
    toast("保存しました")
  }

  /* ---------- データ管理 ---------- */
  function renderData() {
    var panel = document.getElementById("tab-data")
    panel.innerHTML =
      '<div class="panel-head"><h2>データ管理</h2><p>入力したデータはこのブラウザの中だけに保存されます。CSV出力・JSONバックアップ・復元でデータを持ち運べます。</p></div>' +
      '<div class="data-grid">' +
      '<section class="data-card"><h3>📤 CSV出力（Excel対応）</h3><p>一覧ごとに、文字化けしないUTF-8（BOM付き）で書き出します。</p><div class="btn-col">' +
      C.tabs
        .map(function (t) {
          return (
            '<button type="button" class="btn" data-act="csv-out" data-tab="' +
            t.id +
            '">' +
            esc(t.label) +
            "のCSVを出力</button>"
          )
        })
        .join("") +
      "</div></section>" +
      '<section class="data-card"><h3>📥 CSV取り込み</h3><p>出力したCSVと同じ見出しの表を、選んだ一覧へ取り込みます（その一覧は置き換わります）。</p><select class="input" id="csv-target">' +
      C.tabs
        .map(function (t) {
          return '<option value="' + t.id + '">' + esc(t.label) + "</option>"
        })
        .join("") +
      '</select><input class="input" id="csv-file" type="file" accept=".csv,text/csv"></section>' +
      '<section class="data-card"><h3>💾 JSONバックアップ・復元</h3><p>全データを1つのファイルに保存し、あとで復元できます。</p><div class="btn-col"><button type="button" class="btn primary" data-act="json-out">JSONバックアップを出力</button></div><input class="input" id="json-file" type="file" accept=".json,application/json"></section>' +
      '<section class="data-card"><h3>🧹 サンプル・初期化</h3><p>最初のサンプルデータへ戻す／すべて空にします。実行前に確認が出ます。</p><div class="btn-col"><button type="button" class="btn" data-act="sample">サンプルデータを入れ直す</button><button type="button" class="btn danger" data-act="reset">全データを初期化（空にする）</button></div></section>' +
      "</div>"
    document.getElementById("csv-file").addEventListener("change", importCsv)
    document.getElementById("json-file").addEventListener("change", importJson)
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type })
    var a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = name
    document.body.appendChild(a)
    a.click()
    setTimeout(function () {
      URL.revokeObjectURL(a.href)
      a.remove()
    }, 500)
  }
  function csvCell(v, isNum) {
    var s = String(v == null ? "" : v)
    if (!isNum && /^[=+\-@]/.test(s)) s = "'" + s
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  function exportCsv(t) {
    var head = t.fields
      .map(function (f) {
        return csvCell(f.label)
      })
      .join(",")
    var lines = (state[t.id] || []).map(function (it) {
      return t.fields
        .map(function (f) {
          return csvCell(it[f.k], f.type === "number")
        })
        .join(",")
    })
    download(
      C.key + "-" + t.id + ".csv",
      "﻿" + [head].concat(lines).join("\r\n"),
      "text/csv;charset=utf-8",
    )
    toast(t.label + "のCSVを出力しました")
  }
  function parseCsv(text) {
    var rows = [],
      row = [],
      cur = "",
      q = false
    text = text.replace(/^﻿/, "")
    for (var i = 0; i < text.length; i++) {
      var c = text[i]
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            cur += '"'
            i++
          } else q = false
        } else cur += c
      } else if (c === '"') q = true
      else if (c === ",") {
        row.push(cur)
        cur = ""
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++
        row.push(cur)
        rows.push(row)
        row = []
        cur = ""
      } else cur += c
    }
    if (cur !== "" || row.length) {
      row.push(cur)
      rows.push(row)
    }
    return rows.filter(function (r) {
      return r.some(function (x) {
        return x !== ""
      })
    })
  }
  function importCsv(e) {
    var file = e.target.files[0]
    if (!file) return
    var t = tabById(document.getElementById("csv-target").value)
    var rd = new FileReader()
    rd.onload = function () {
      try {
        var rows = parseCsv(String(rd.result))
        if (rows.length < 2) throw new Error("データ行がありません")
        var head = rows[0].map(function (x) {
          return x.trim()
        })
        var idx = t.fields.map(function (f) {
          return head.indexOf(f.label)
        })
        if (
          idx.some(function (n) {
            return n < 0
          })
        )
          throw new Error("見出しが一致しません（このアプリで出力したCSVを使ってください）")
        if (
          !confirm(t.label + "を " + (rows.length - 1) + " 件のCSVで置き換えます。よろしいですか？")
        )
          return
        state[t.id] = rows.slice(1).map(function (r) {
          var o = { id: uid() }
          t.fields.forEach(function (f, i) {
            var v = (r[idx[i]] || "").trim()
            o[f.k] = f.type === "number" ? Number(v) || 0 : v
          })
          return o
        })
        save()
        renderAll()
        toast("CSVを取り込みました")
      } catch (err) {
        toast("取り込めませんでした：" + err.message)
      }
      e.target.value = ""
    }
    rd.readAsText(file, "utf-8")
  }
  function importJson(e) {
    var file = e.target.files[0]
    if (!file) return
    var rd = new FileReader()
    rd.onload = function () {
      try {
        var o = JSON.parse(String(rd.result))
        var data = o && o.data ? o.data : null
        if (!data || o.app !== C.key) throw new Error("このアプリのバックアップではありません")
        if (!confirm("現在のデータをバックアップの内容で置き換えます。よろしいですか？")) return
        var next = {}
        C.tabs.forEach(function (t) {
          next[t.id] = Array.isArray(data[t.id]) ? data[t.id] : []
        })
        state = next
        save()
        renderAll()
        toast("バックアップから復元しました")
      } catch (err) {
        toast("復元できませんでした：" + err.message)
      }
      e.target.value = ""
    }
    rd.readAsText(file, "utf-8")
  }

  /* ---------- 全体 ---------- */
  function renderAll() {
    C.tabs.forEach(renderTab)
    renderData()
    renderStorage()
  }
  function showTab(id) {
    ui.tab = id
    Array.prototype.forEach.call(document.querySelectorAll(".tab-btn"), function (b) {
      b.classList.toggle("active", b.getAttribute("data-tab") === id)
    })
    Array.prototype.forEach.call(document.querySelectorAll(".tab-panel"), function (p) {
      p.classList.toggle("hidden", p.id !== "tab-" + id)
    })
  }
  document.addEventListener("click", function (e) {
    var tb = e.target.closest(".tab-btn")
    if (tb) return showTab(tb.getAttribute("data-tab"))
    var b = e.target.closest("[data-act]")
    if (!b) return
    var act = b.getAttribute("data-act")
    var t = tabById(b.getAttribute("data-tab"))
    if (act === "add") openForm(t, null)
    else if (act === "edit") openForm(t, b.getAttribute("data-id"))
    else if (act === "cancel") closeForm()
    else if (act === "del") {
      if (!confirm("この項目を削除します。よろしいですか？")) return
      var id = b.getAttribute("data-id")
      state[t.id] = state[t.id].filter(function (x) {
        return x.id !== id
      })
      save()
      renderAll()
      toast("削除しました")
    } else if (act === "csv-out") exportCsv(t)
    else if (act === "json-out") {
      download(
        C.key + "-backup.json",
        JSON.stringify({ app: C.key, exportedAt: new Date().toISOString(), data: state }, null, 2),
        "application/json",
      )
      toast("JSONバックアップを出力しました")
    } else if (act === "sample") {
      if (!confirm("現在のデータを破棄して、サンプルデータを入れ直します。よろしいですか？")) return
      state = sample()
      save()
      renderAll()
      toast("サンプルデータを入れ直しました")
    } else if (act === "reset") {
      if (!confirm("全データを削除して空にします。元に戻せません。よろしいですか？")) return
      var o = {}
      C.tabs.forEach(function (x) {
        o[x.id] = []
      })
      state = o
      save()
      renderAll()
      toast("初期化しました")
    }
  })
  document.getElementById("modal-root").addEventListener("click", function (e) {
    if (e.target.id === "modal-root") closeForm()
  })
  renderAll()
  showTab(ui.tab)
})()
