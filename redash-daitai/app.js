/* KPIダッシュボード＆クエリ台帳（無料体験版）: ブラウザ内保存のみ・外部送信なし */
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
function kpiRate(it) {
  var c = Number(it.current) || 0
  var t = Number(it.target) || 0
  if (!t || !c) return 0
  return it.direction === "低いほど良い" ? t / c : c / t
}
var CONFIG = {
  key: "redash-daitai",
  tabs: [
    {
      id: "kpi",
      label: "KPIダッシュボード",
      heading: "KPIダッシュボード",
      lead: "集計済みの指標を登録すると、目標に対する達成率を色付きで一覧できます（数値は手入力・CSV取込）。",
      addLabel: "KPIを追加",
      titleField: "name",
      filterField: "category",
      fields: [
        { k: "name", label: "KPI名", type: "text", req: true },
        {
          k: "category",
          label: "カテゴリ",
          type: "select",
          options: ["売上", "集客", "サポート", "開発", "運用"],
          def: "売上",
        },
        { k: "current", label: "現在値", type: "number", def: 0 },
        { k: "target", label: "目標値", type: "number", def: 0 },
        {
          k: "unit",
          label: "単位",
          type: "select",
          options: ["円", "件", "%", "人", "時間"],
          def: "円",
        },
        {
          k: "direction",
          label: "良い方向",
          type: "select",
          options: ["高いほど良い", "低いほど良い"],
          def: "高いほど良い",
        },
        { k: "source", label: "集計元クエリ名", type: "text" },
        { k: "updated", label: "更新日", type: "date", def: D(0) },
      ],
      cardFields: ["category", "current", "target", "direction", "source", "updated"],
      badge: function (it) {
        var r = kpiRate(it)
        if (r >= 1) return { text: "達成", cls: "ok" }
        if (r >= 0.8) return { text: "あと一歩", cls: "warn" }
        return { text: "要対策", cls: "ng" }
      },
      derived: function (it) {
        var r = Math.round(kpiRate(it) * 100)
        var w = Math.min(r, 100)
        return [
          {
            label: "達成率",
            html: r + '%<span class="bar"><i style="left:0;width:' + w + '%"></i></span>',
            cls: r >= 100 ? "ok" : r >= 80 ? "warn" : "ng",
          },
        ]
      },
      summary: function (items) {
        var n = items.length
        var ok = items.filter(function (i) {
          return kpiRate(i) >= 1
        }).length
        var ng = items.filter(function (i) {
          return kpiRate(i) < 0.8
        }).length
        var avg = n
          ? Math.round(
              (items.reduce(function (s, i) {
                return s + Math.min(kpiRate(i), 1.5)
              }, 0) /
                n) *
                100,
            )
          : 0
        return [
          { label: "登録KPI数", value: n + " 件" },
          { label: "目標達成", value: ok + " 件", cls: "ok" },
          { label: "要対策（80%未満）", value: ng + " 件", cls: ng ? "ng" : "" },
          { label: "平均達成率", value: avg + "%", sub: "150%を上限に平均" },
        ]
      },
      sample: function () {
        return [
          {
            name: "月間売上",
            category: "売上",
            current: 4820000,
            target: 5000000,
            unit: "円",
            direction: "高いほど良い",
            source: "monthly_sales",
            updated: D(-1),
          },
          {
            name: "新規リード数",
            category: "集客",
            current: 138,
            target: 120,
            unit: "件",
            direction: "高いほど良い",
            source: "leads_by_channel",
            updated: D(-1),
          },
          {
            name: "問い合わせ初回返信時間",
            category: "サポート",
            current: 5.5,
            target: 4,
            unit: "時間",
            direction: "低いほど良い",
            source: "support_first_reply",
            updated: D(-2),
          },
          {
            name: "解約率",
            category: "運用",
            current: 2.1,
            target: 2,
            unit: "%",
            direction: "低いほど良い",
            source: "churn_monthly",
            updated: D(-1),
          },
          {
            name: "リリース回数",
            category: "開発",
            current: 9,
            target: 12,
            unit: "件",
            direction: "高いほど良い",
            source: "deploy_log",
            updated: D(-3),
          },
          {
            name: "広告費",
            category: "集客",
            current: 612000,
            target: 600000,
            unit: "円",
            direction: "低いほど良い",
            source: "ad_spend",
            updated: D(-1),
          },
        ]
      },
    },
    {
      id: "query",
      label: "クエリ・レポート台帳",
      heading: "クエリ・レポート台帳",
      lead: "誰がどのデータを何のために集計しているかを残す台帳です。SQLは「メモ」として保存するだけで、ここでは実行されません。",
      addLabel: "クエリを追加",
      titleField: "name",
      filterField: "status",
      fields: [
        { k: "name", label: "クエリ名", type: "text", req: true },
        { k: "owner", label: "担当者", type: "text" },
        {
          k: "datasource",
          label: "データソース",
          type: "select",
          options: ["PostgreSQL", "MySQL", "BigQuery", "スプレッドシート", "CSV"],
          def: "PostgreSQL",
        },
        {
          k: "refresh",
          label: "更新サイクル",
          type: "select",
          options: ["毎時", "毎日", "毎週", "手動"],
          def: "毎日",
        },
        { k: "lastRun", label: "最終更新日", type: "date", def: D(0) },
        { k: "rows", label: "結果行数", type: "number", def: 0, unit: "行" },
        {
          k: "status",
          label: "状態",
          type: "select",
          options: ["稼働中", "要見直し", "停止中"],
          def: "稼働中",
        },
        { k: "sqlMemo", label: "SQLメモ（実行されません）", type: "textarea" },
      ],
      cardFields: ["owner", "datasource", "refresh", "lastRun", "rows", "sqlMemo"],
      badge: function (it) {
        var m = { 稼働中: "ok", 要見直し: "warn", 停止中: "mute" }
        return { text: it.status, cls: m[it.status] || "mute" }
      },
      derived: function (it, S, H) {
        if (!it.lastRun) return []
        var days = Math.floor((new Date(H.today()) - new Date(it.lastRun)) / 86400000)
        var limit = { 毎時: 1, 毎日: 2, 毎週: 8, 手動: 9999 }[it.refresh]
        var stale = it.status === "稼働中" && days > limit
        return [
          {
            label: "更新からの経過",
            value: days + " 日" + (stale ? "（更新が止まっている可能性）" : ""),
            cls: stale ? "warn" : "",
          },
        ]
      },
      summary: function (items, S, H) {
        var run = items.filter(function (i) {
          return i.status === "稼働中"
        }).length
        var rv = items.filter(function (i) {
          return i.status === "要見直し"
        }).length
        var stale = items.filter(function (i) {
          var days = Math.floor((new Date(H.today()) - new Date(i.lastRun)) / 86400000)
          return (
            i.status === "稼働中" && days > { 毎時: 1, 毎日: 2, 毎週: 8, 手動: 9999 }[i.refresh]
          )
        }).length
        return [
          { label: "登録クエリ", value: items.length + " 件" },
          { label: "稼働中", value: run + " 件", cls: "ok" },
          { label: "要見直し", value: rv + " 件", cls: rv ? "warn" : "" },
          { label: "更新が止まっている疑い", value: stale + " 件", cls: stale ? "warn" : "" },
        ]
      },
      sample: function () {
        return [
          {
            name: "monthly_sales",
            owner: "経理 佐藤",
            datasource: "PostgreSQL",
            refresh: "毎日",
            lastRun: D(-1),
            rows: 31,
            status: "稼働中",
            sqlMemo: "月ごと・店舗ごとの売上合計。取引テーブルを日付で集計",
          },
          {
            name: "leads_by_channel",
            owner: "営業 田中",
            datasource: "BigQuery",
            refresh: "毎日",
            lastRun: D(-1),
            rows: 240,
            status: "稼働中",
            sqlMemo: "流入元別のリード件数。広告・紹介・自然検索を分ける",
          },
          {
            name: "support_first_reply",
            owner: "CS 鈴木",
            datasource: "スプレッドシート",
            refresh: "毎週",
            lastRun: D(-2),
            rows: 52,
            status: "稼働中",
            sqlMemo: "問い合わせ受付から初回返信までの時間",
          },
          {
            name: "churn_monthly",
            owner: "経営企画",
            datasource: "MySQL",
            refresh: "毎週",
            lastRun: D(-20),
            rows: 12,
            status: "要見直し",
            sqlMemo: "解約理由の分類が古い。見直し予定",
          },
          {
            name: "ad_spend",
            owner: "マーケ 高橋",
            datasource: "CSV",
            refresh: "手動",
            lastRun: D(-1),
            rows: 30,
            status: "稼働中",
            sqlMemo: "広告管理画面から出力したCSVを貼り付け",
          },
        ]
      },
    },
    {
      id: "alert",
      label: "アラート設定",
      heading: "アラート・共有設定",
      lead: "KPIがしきい値を超えたら「発火中」と表示します。ここでは通知は送られず、画面上の判定のみです。",
      addLabel: "アラートを追加",
      titleField: "name",
      filterField: "status",
      fields: [
        { k: "name", label: "アラート名", type: "text", req: true },
        { k: "kpi", label: "対象KPI名（KPI一覧と同じ名前）", type: "text", req: true },
        { k: "cond", label: "条件", type: "select", options: ["以上", "以下"], def: "以上" },
        { k: "threshold", label: "しきい値", type: "number", def: 0 },
        { k: "notify", label: "通知先（メモ）", type: "text" },
        {
          k: "channel",
          label: "通知手段（メモ）",
          type: "select",
          options: ["メール", "Slack", "チャット", "画面のみ"],
          def: "メール",
        },
        { k: "status", label: "状態", type: "select", options: ["有効", "一時停止"], def: "有効" },
      ],
      cardFields: ["kpi", "cond", "threshold", "notify", "channel"],
      badge: function (it, S) {
        if (it.status !== "有効") return { text: "一時停止", cls: "mute" }
        var f = alertFired(it, S)
        if (f === null) return { text: "KPI未登録", cls: "warn" }
        return f ? { text: "発火中", cls: "ng" } : { text: "正常", cls: "ok" }
      },
      derived: function (it, S) {
        var k = (S.kpi || []).filter(function (x) {
          return x.name === it.kpi
        })[0]
        return [
          {
            label: "対象KPIの現在値",
            value: k
              ? Number(k.current).toLocaleString("ja-JP") + " " + k.unit
              : "（KPI一覧に同名なし）",
          },
        ]
      },
      summary: function (items, S) {
        var on = items.filter(function (i) {
          return i.status === "有効"
        })
        var fired = on.filter(function (i) {
          return alertFired(i, S) === true
        }).length
        return [
          { label: "登録アラート", value: items.length + " 件" },
          { label: "有効", value: on.length + " 件" },
          { label: "発火中", value: fired + " 件", cls: fired ? "ng" : "ok" },
          { label: "一時停止", value: items.length - on.length + " 件" },
        ]
      },
      sample: function () {
        return [
          {
            name: "売上が目標を割りそう",
            kpi: "月間売上",
            cond: "以下",
            threshold: 4900000,
            notify: "社長・経理",
            channel: "メール",
            status: "有効",
          },
          {
            name: "返信が遅い",
            kpi: "問い合わせ初回返信時間",
            cond: "以上",
            threshold: 5,
            notify: "CSリーダー",
            channel: "Slack",
            status: "有効",
          },
          {
            name: "解約率の警戒ライン",
            kpi: "解約率",
            cond: "以上",
            threshold: 3,
            notify: "経営企画",
            channel: "メール",
            status: "有効",
          },
          {
            name: "広告費の使いすぎ",
            kpi: "広告費",
            cond: "以上",
            threshold: 700000,
            notify: "マーケ担当",
            channel: "チャット",
            status: "一時停止",
          },
        ]
      },
    },
  ],
}
function alertFired(it, S) {
  var k = (S.kpi || []).filter(function (x) {
    return x.name === it.kpi
  })[0]
  if (!k) return null
  return it.cond === "以上"
    ? Number(k.current) >= Number(it.threshold)
    : Number(k.current) <= Number(it.threshold)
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
