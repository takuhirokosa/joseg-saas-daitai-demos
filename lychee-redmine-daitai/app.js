/* 工数・リソース・プロジェクト収支ボード（無料体験版）: ブラウザ内保存のみ・外部送信なし */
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
function yen(n) {
  return Math.round(n).toLocaleString("ja-JP") + "円"
}
function memberCost(S, name) {
  var m = (S.members || []).filter(function (x) {
    return x.name === name
  })[0]
  return m ? Number(m.unitCost) || 0 : 0
}
function projectCost(S, name) {
  return (S.tickets || [])
    .filter(function (t) {
      return t.project === name
    })
    .reduce(function (s, t) {
      return s + (Number(t.actual) || 0) * memberCost(S, t.assignee)
    }, 0)
}
var CONFIG = {
  key: "lychee-redmine-daitai",
  tabs: [
    {
      id: "tickets",
      label: "チケット・工数",
      heading: "チケット・工数",
      lead: "チケットごとに予定工数と実績工数を記録します。実績が予定を超えたチケットは赤で表示されます。",
      addLabel: "チケットを追加",
      titleField: "subject",
      filterField: "status",
      fields: [
        { k: "subject", label: "チケット名", type: "text", req: true },
        { k: "project", label: "プロジェクト名", type: "text" },
        { k: "assignee", label: "担当者（メンバー名）", type: "text" },
        {
          k: "status",
          label: "ステータス",
          type: "select",
          options: ["新規", "進行中", "レビュー", "完了"],
          def: "新規",
        },
        { k: "estimate", label: "予定工数", type: "number", def: 0, unit: "時間" },
        { k: "actual", label: "実績工数", type: "number", def: 0, unit: "時間" },
        { k: "due", label: "期限", type: "date" },
      ],
      cardFields: ["project", "assignee", "estimate", "actual", "due"],
      badge: function (it) {
        var m = { 新規: "info", 進行中: "warn", レビュー: "warn", 完了: "ok" }
        return { text: it.status, cls: m[it.status] || "mute" }
      },
      derived: function (it) {
        var e = Number(it.estimate) || 0
        var a = Number(it.actual) || 0
        var r = e ? Math.round((a / e) * 100) : 0
        return [
          {
            label: "工数の消化率",
            html:
              r +
              "%" +
              (a > e ? "（超過）" : "") +
              '<span class="bar"><i style="left:0;width:' +
              Math.min(r, 100) +
              '%"></i></span>',
            cls: a > e ? "ng" : r >= 80 ? "warn" : "",
          },
        ]
      },
      summary: function (items) {
        var e = items.reduce(function (s, i) {
          return s + (Number(i.estimate) || 0)
        }, 0)
        var a = items.reduce(function (s, i) {
          return s + (Number(i.actual) || 0)
        }, 0)
        var over = items.filter(function (i) {
          return Number(i.actual) > Number(i.estimate)
        }).length
        return [
          { label: "チケット数", value: items.length + " 件" },
          { label: "予定工数 合計", value: e + " 時間" },
          { label: "実績工数 合計", value: a + " 時間" },
          { label: "予定超過", value: over + " 件", cls: over ? "ng" : "ok" },
        ]
      },
      sample: function () {
        return [
          {
            subject: "要件ヒアリングと整理",
            project: "A社 会員サイト",
            assignee: "山田",
            status: "完了",
            estimate: 12,
            actual: 14,
            due: D(-10),
          },
          {
            subject: "画面デザイン（トップ・マイページ）",
            project: "A社 会員サイト",
            assignee: "佐藤",
            status: "進行中",
            estimate: 24,
            actual: 18,
            due: D(5),
          },
          {
            subject: "会員登録APIの実装",
            project: "A社 会員サイト",
            assignee: "田中",
            status: "進行中",
            estimate: 30,
            actual: 22,
            due: D(9),
          },
          {
            subject: "月次レポートの自動化",
            project: "B社 業務改善",
            assignee: "山田",
            status: "レビュー",
            estimate: 16,
            actual: 15,
            due: D(2),
          },
          {
            subject: "現場ヒアリング同行",
            project: "B社 業務改善",
            assignee: "鈴木",
            status: "完了",
            estimate: 8,
            actual: 8,
            due: D(-6),
          },
          {
            subject: "運用マニュアル作成",
            project: "B社 業務改善",
            assignee: "鈴木",
            status: "新規",
            estimate: 10,
            actual: 0,
            due: D(14),
          },
        ]
      },
    },
    {
      id: "members",
      label: "メンバー・稼働",
      heading: "メンバー・稼働",
      lead: "メンバーごとに月の稼働可能時間と原価単価を登録すると、残りの予定工数による稼働率と実績原価が自動計算されます。",
      addLabel: "メンバーを追加",
      titleField: "name",
      fields: [
        { k: "name", label: "メンバー名（チケットの担当者名と同じ）", type: "text", req: true },
        { k: "role", label: "役割", type: "text" },
        { k: "capacity", label: "今月の稼働可能時間", type: "number", def: 120, unit: "時間" },
        { k: "unitCost", label: "原価単価", type: "number", def: 4000, unit: "円/時間" },
      ],
      cardFields: ["role", "capacity", "unitCost"],
      badge: function (it, S) {
        var l = loadRate(it, S)
        if (l > 100) return { text: "過負荷", cls: "ng" }
        if (l >= 80) return { text: "高め", cls: "warn" }
        return { text: "余裕あり", cls: "ok" }
      },
      derived: function (it, S) {
        var mine = (S.tickets || []).filter(function (t) {
          return t.assignee === it.name
        })
        var left = mine
          .filter(function (t) {
            return t.status !== "完了"
          })
          .reduce(function (s, t) {
            return s + Math.max((Number(t.estimate) || 0) - (Number(t.actual) || 0), 0)
          }, 0)
        var act = mine.reduce(function (s, t) {
          return s + (Number(t.actual) || 0)
        }, 0)
        var l = loadRate(it, S)
        return [
          { label: "残り予定工数", value: left + " 時間" },
          {
            label: "稼働率（残り÷稼働可能）",
            html:
              l +
              '%<span class="bar"><i style="left:0;width:' +
              Math.min(l, 100) +
              '%"></i></span>',
            cls: l > 100 ? "ng" : l >= 80 ? "warn" : "",
          },
          { label: "実績原価", value: yen(act * (Number(it.unitCost) || 0)) },
        ]
      },
      summary: function (items, S) {
        var over = items.filter(function (i) {
          return loadRate(i, S) > 100
        }).length
        var cap = items.reduce(function (s, i) {
          return s + (Number(i.capacity) || 0)
        }, 0)
        return [
          { label: "メンバー数", value: items.length + " 人" },
          { label: "稼働可能時間 合計", value: cap + " 時間" },
          { label: "過負荷", value: over + " 人", cls: over ? "ng" : "ok" },
          {
            label: "実績原価 合計",
            value: yen(
              items.reduce(function (s, i) {
                return (
                  s +
                  (S.tickets || [])
                    .filter(function (t) {
                      return t.assignee === i.name
                    })
                    .reduce(function (q, t) {
                      return q + (Number(t.actual) || 0) * (Number(i.unitCost) || 0)
                    }, 0)
                )
              }, 0),
            ),
          },
        ]
      },
      sample: function () {
        return [
          { name: "山田", role: "ディレクター", capacity: 120, unitCost: 5500 },
          { name: "佐藤", role: "デザイナー", capacity: 100, unitCost: 4500 },
          { name: "田中", role: "エンジニア", capacity: 140, unitCost: 5000 },
          { name: "鈴木", role: "営業・サポート", capacity: 60, unitCost: 3500 },
        ]
      },
    },
    {
      id: "projects",
      label: "プロジェクト収支",
      heading: "プロジェクト収支",
      lead: "プロジェクトごとの売上予算と、実績工数×メンバー原価で積み上げた原価から、粗利と粗利率を自動計算します。",
      addLabel: "プロジェクトを追加",
      titleField: "name",
      filterField: "status",
      fields: [
        { k: "name", label: "プロジェクト名（チケットと同じ）", type: "text", req: true },
        { k: "client", label: "取引先", type: "text" },
        { k: "budget", label: "売上予算", type: "number", def: 0, unit: "円" },
        {
          k: "status",
          label: "状態",
          type: "select",
          options: ["進行中", "完了", "見積中"],
          def: "進行中",
        },
      ],
      cardFields: ["client", "budget"],
      badge: function (it, S) {
        var g = gross(it, S)
        if (!it.budget) return { text: it.status, cls: "mute" }
        if (g.rate < 0) return { text: "赤字", cls: "ng" }
        if (g.rate < 20) return { text: "低粗利", cls: "warn" }
        return { text: "健全", cls: "ok" }
      },
      derived: function (it, S) {
        var g = gross(it, S)
        return [
          { label: "実績工数", value: g.hours + " 時間" },
          { label: "積み上げ原価", value: yen(g.cost) },
          { label: "粗利", value: yen(g.profit), cls: g.profit < 0 ? "ng" : "ok" },
          {
            label: "粗利率",
            value: it.budget ? Math.round(g.rate) + "%" : "—",
            cls: g.rate < 20 ? "warn" : "ok",
          },
        ]
      },
      summary: function (items, S) {
        var b = items.reduce(function (s, i) {
          return s + (Number(i.budget) || 0)
        }, 0)
        var c = items.reduce(function (s, i) {
          return s + projectCost(S, i.name)
        }, 0)
        var low = items.filter(function (i) {
          var g = gross(i, S)
          return i.budget && g.rate < 20
        }).length
        return [
          { label: "売上予算 合計", value: yen(b) },
          { label: "原価 合計", value: yen(c) },
          { label: "粗利", value: yen(b - c), cls: b - c < 0 ? "ng" : "ok" },
          { label: "低粗利・赤字", value: low + " 件", cls: low ? "warn" : "ok" },
        ]
      },
      sample: function () {
        return [
          { name: "A社 会員サイト", client: "A社", budget: 700000, status: "進行中" },
          { name: "B社 業務改善", client: "B社", budget: 135000, status: "進行中" },
          { name: "C社 保守サポート", client: "C社", budget: 360000, status: "見積中" },
        ]
      },
    },
  ],
}
function loadRate(it, S) {
  var left = (S.tickets || [])
    .filter(function (t) {
      return t.assignee === it.name && t.status !== "完了"
    })
    .reduce(function (s, t) {
      return s + Math.max((Number(t.estimate) || 0) - (Number(t.actual) || 0), 0)
    }, 0)
  var cap = Number(it.capacity) || 0
  return cap ? Math.round((left / cap) * 100) : 0
}
function gross(it, S) {
  var cost = projectCost(S, it.name)
  var hours = (S.tickets || [])
    .filter(function (t) {
      return t.project === it.name
    })
    .reduce(function (s, t) {
      return s + (Number(t.actual) || 0)
    }, 0)
  var b = Number(it.budget) || 0
  return { cost: cost, hours: hours, profit: b - cost, rate: b ? ((b - cost) / b) * 100 : 0 }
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
