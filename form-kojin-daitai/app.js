;(function () {
  "use strict"

  var KEY = "formKojinDaitai.v1"
  var TYPE_LABELS = {
    short: "短い文章",
    long: "長い文章",
    select: "選択（1つ）",
    multi: "複数選択",
    email: "メールアドレス",
    date: "日付",
  }

  var state = { form: {}, fields: [], responses: [] }
  var editingId = null // null=非表示 / "new"=追加 / 項目id=編集中
  var submittedView = false

  function $(id) {
    return document.getElementById(id)
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  }

  /* ---------- 保存 ---------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      $("saveStatus").textContent = "ブラウザ内に保存中"
      $("saveStatus").classList.remove("warn")
    } catch (e) {
      $("saveStatus").textContent = "保存できません（この画面を閉じると消えます）"
      $("saveStatus").classList.add("warn")
    }
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY)
      if (raw) {
        var data = JSON.parse(raw)
        if (isValidState(data)) {
          state = data
          return
        }
      }
    } catch (e) {
      /* 読めなければサンプルから始める */
    }
    state = sampleState()
  }

  function isValidState(d) {
    return (
      d &&
      typeof d === "object" &&
      d.form &&
      typeof d.form === "object" &&
      Array.isArray(d.fields) &&
      Array.isArray(d.responses)
    )
  }

  /* ---------- サンプル ---------- */
  function sampleState() {
    var fields = [
      { id: "f_name", label: "お名前", type: "short", required: true, help: "", options: [] },
      {
        id: "f_mail",
        label: "メールアドレス",
        type: "email",
        required: true,
        help: "返信先として使います",
        options: [],
      },
      {
        id: "f_kind",
        label: "ご相談の種類",
        type: "select",
        required: true,
        help: "",
        options: ["ホームページ制作", "SNS運用", "動画編集", "その他"],
      },
      {
        id: "f_from",
        label: "このフォームを知ったきっかけ",
        type: "multi",
        required: false,
        help: "当てはまるものをすべて選んでください",
        options: ["X", "Threads", "ブログ", "知人の紹介", "その他"],
      },
      {
        id: "f_date",
        label: "ご希望の相談日",
        type: "date",
        required: false,
        help: "",
        options: [],
      },
      {
        id: "f_body",
        label: "ご相談の内容",
        type: "long",
        required: false,
        help: "わかる範囲で大丈夫です",
        options: [],
      },
    ]
    var samples = [
      [
        "佐藤 花子",
        "hanako@example.com",
        "ホームページ制作",
        ["X", "ブログ"],
        0,
        "名刺代わりのサイトを作りたいです。",
      ],
      ["鈴木 健", "ken@example.com", "SNS運用", ["Threads"], 1, "投稿の予約を楽にしたいです。"],
      [
        "田中 美咲",
        "misaki@example.com",
        "動画編集",
        ["知人の紹介"],
        2,
        "セミナー動画の字幕付けについて相談したいです。",
      ],
      [
        "高橋 翔",
        "sho@example.com",
        "ホームページ制作",
        ["ブログ", "X"],
        3,
        "予約フォームを付けたいです。",
      ],
      [
        "伊藤 まり",
        "mari@example.com",
        "その他",
        ["その他"],
        5,
        "請求書の作り方について聞きたいです。",
      ],
      ["渡辺 大輔", "daisuke@example.com", "SNS運用", ["X"], 6, ""],
    ]
    var now = Date.now()
    var responses = samples.map(function (s, i) {
      var at = new Date(now - s[4] * 86400000 - i * 1800000).toISOString()
      var d = new Date(now + (i + 3) * 86400000)
      var ymd = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate())
      return {
        id: "r_sample" + i,
        at: at,
        answers: {
          f_name: s[0],
          f_mail: s[1],
          f_kind: s[2],
          f_from: s[3],
          f_date: ymd,
          f_body: s[5],
        },
        labels: {},
      }
    })
    return {
      form: {
        title: "個別相談のお申し込み",
        desc: "ご相談内容を教えてください。2営業日以内にご連絡します。",
        submitLabel: "申し込む",
        thanks: "お申し込みありがとうございました。",
      },
      fields: fields,
      responses: responses,
    }
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n)
  }

  function fmtDate(iso) {
    var d = new Date(iso)
    if (isNaN(d.getTime())) return ""
    return (
      d.getFullYear() +
      "/" +
      pad(d.getMonth() + 1) +
      "/" +
      pad(d.getDate()) +
      " " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes())
    )
  }

  /* ---------- 共通UI ---------- */
  var toastTimer = null
  function toast(msg) {
    var t = $("toast")
    t.textContent = msg
    t.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () {
      t.classList.add("hidden")
    }, 2600)
  }

  var modalResolve = null
  function confirmDialog(message, okLabel) {
    return new Promise(function (resolve) {
      $("modalMsg").textContent = message
      $("modalOk").textContent = okLabel || "実行する"
      $("modal").classList.remove("hidden")
      modalResolve = resolve
      $("modalCancel").focus()
    })
  }
  function closeModal(result) {
    $("modal").classList.add("hidden")
    if (modalResolve) {
      var r = modalResolve
      modalResolve = null
      r(result)
    }
  }

  function showTab(id) {
    document.querySelectorAll(".tab-panel").forEach(function (p) {
      p.classList.toggle("active", p.id === id)
    })
    document.querySelectorAll(".tab-btn").forEach(function (b) {
      var on = b.getAttribute("data-tab") === id
      b.classList.toggle("active", on)
      b.setAttribute("aria-selected", on ? "true" : "false")
    })
    if (id === "tab2") {
      submittedView = false
      renderPublic()
    }
    if (id === "tab3") renderResponses()
    window.scrollTo(0, 0)
  }

  /* ---------- フォーム基本設定 ---------- */
  function renderFormSettings() {
    $("formTitle").value = state.form.title || ""
    $("formDesc").value = state.form.desc || ""
    $("formSubmit").value = state.form.submitLabel || ""
    $("formThanks").value = state.form.thanks || ""
  }

  function bindFormSettings() {
    ;[
      ["formTitle", "title"],
      ["formDesc", "desc"],
      ["formSubmit", "submitLabel"],
      ["formThanks", "thanks"],
    ].forEach(function (p) {
      $(p[0]).addEventListener("input", function () {
        state.form[p[1]] = $(p[0]).value
        save()
      })
    })
  }

  /* ---------- 項目の一覧・編集 ---------- */
  function renderFields() {
    $("fieldCount").textContent = state.fields.length
    var list = $("fieldList")
    list.innerHTML = state.fields
      .map(function (f, i) {
        var opts =
          f.options && f.options.length
            ? '<span class="opts">選択肢：' + esc(f.options.join(" / ")) + "</span>"
            : ""
        return (
          '<li class="field-item' +
          (editingId === f.id ? " editing" : "") +
          '" data-id="' +
          esc(f.id) +
          '">' +
          '<div class="field-main"><span class="field-no">' +
          (i + 1) +
          "</span>" +
          '<div class="field-text"><strong class="field-label">' +
          esc(f.label) +
          "</strong>" +
          '<span class="badges"><span class="badge">' +
          esc(TYPE_LABELS[f.type] || f.type) +
          "</span>" +
          (f.required ? '<span class="badge req">必須</span>' : "") +
          "</span>" +
          opts +
          "</div></div>" +
          '<div class="field-actions">' +
          '<button type="button" class="btn btn-ghost btn-xs" data-act="up"' +
          (i === 0 ? " disabled" : "") +
          ' aria-label="上へ">↑ 上へ</button>' +
          '<button type="button" class="btn btn-ghost btn-xs" data-act="down"' +
          (i === state.fields.length - 1 ? " disabled" : "") +
          ' aria-label="下へ">↓ 下へ</button>' +
          '<button type="button" class="btn btn-ghost btn-xs" data-act="edit">編集</button>' +
          '<button type="button" class="btn btn-danger-ghost btn-xs" data-act="delete">削除</button>' +
          "</div></li>"
        )
      })
      .join("")
    $("fieldEmpty").classList.toggle("hidden", state.fields.length > 0)
  }

  function openEditor(id) {
    editingId = id
    var f =
      id === "new"
        ? { label: "", type: "short", required: false, help: "", options: [] }
        : findField(id)
    if (!f) return
    $("editorHeading").textContent = id === "new" ? "項目を追加" : "項目を編集"
    $("fLabel").value = f.label
    $("fType").value = f.type
    $("fHelp").value = f.help || ""
    $("fOptions").value = (f.options || []).join("\n")
    $("fRequired").checked = !!f.required
    $("editorError").classList.add("hidden")
    syncOptionsVisibility()
    $("fieldEditor").classList.remove("hidden")
    renderFields()
    $("fLabel").focus()
    $("fieldEditor").scrollIntoView({ block: "nearest" })
  }

  function closeEditor() {
    editingId = null
    $("fieldEditor").classList.add("hidden")
    renderFields()
  }

  function syncOptionsVisibility() {
    var t = $("fType").value
    $("fOptionsWrap").classList.toggle("hidden", t !== "select" && t !== "multi")
  }

  function findField(id) {
    for (var i = 0; i < state.fields.length; i++)
      if (state.fields[i].id === id) return state.fields[i]
    return null
  }

  function saveField() {
    var label = $("fLabel").value.trim()
    var type = $("fType").value
    var options = []
    if (type === "select" || type === "multi") {
      $("fOptions")
        .value.split(/\r?\n/)
        .forEach(function (line) {
          var v = line.trim()
          if (v && options.indexOf(v) < 0) options.push(v)
        })
    }
    var err = ""
    if (!label) err = "質問文を入力してください。"
    else if ((type === "select" || type === "multi") && options.length < 2)
      err = "選択肢は2つ以上、1行に1つずつ入力してください。"
    if (err) {
      $("editorError").textContent = err
      $("editorError").classList.remove("hidden")
      return
    }
    var data = {
      label: label,
      type: type,
      required: $("fRequired").checked,
      help: $("fHelp").value.trim(),
      options: options,
    }
    if (editingId === "new") {
      data.id = uid("f_")
      state.fields.push(data)
      toast("項目を追加しました")
    } else {
      var f = findField(editingId)
      if (f) {
        f.label = data.label
        f.type = data.type
        f.required = data.required
        f.help = data.help
        f.options = data.options
        toast("項目を更新しました")
      }
    }
    save()
    closeEditor()
  }

  function moveField(id, dir) {
    var i = state.fields.findIndex(function (f) {
      return f.id === id
    })
    var j = i + dir
    if (i < 0 || j < 0 || j >= state.fields.length) return
    var tmp = state.fields[i]
    state.fields[i] = state.fields[j]
    state.fields[j] = tmp
    save()
    renderFields()
  }

  function deleteField(id) {
    var f = findField(id)
    if (!f) return
    var n = state.responses.filter(function (r) {
      return r.answers && r.answers[id] != null && r.answers[id] !== ""
    }).length
    var msg =
      "「" +
      f.label +
      "」を削除します。" +
      (n > 0
        ? "この項目に答えた回答が" +
          n +
          "件あります。回答一覧の表からは消えます（CSVには削除済み項目として残ります）。"
        : "") +
      "よろしいですか？"
    confirmDialog(msg, "削除する").then(function (ok) {
      if (!ok) return
      // 回答に項目名を残しておく（CSVで「削除済み項目」として出力するため）
      state.responses.forEach(function (r) {
        if (r.answers && r.answers[id] != null) {
          r.labels = r.labels || {}
          r.labels[id] = f.label
        }
      })
      state.fields = state.fields.filter(function (x) {
        return x.id !== id
      })
      if (editingId === id) {
        editingId = null
        $("fieldEditor").classList.add("hidden")
      }
      save()
      renderFields()
      toast("項目を削除しました")
    })
  }

  /* ---------- 回答画面（公開フォーム風） ---------- */
  function renderPublic() {
    var card = $("publicCard")
    if (submittedView) {
      card.innerHTML =
        '<div class="thanks"><div class="thanks-mark" aria-hidden="true">✓</div>' +
        "<h2>" +
        esc(state.form.thanks || "送信しました。") +
        "</h2>" +
        '<p class="hint">体験版のため、この回答はあなたのブラウザの「回答一覧」にだけ追加されました。</p>' +
        '<div class="btn-row center"><button type="button" class="btn btn-primary" id="againBtn">もう1件回答する</button>' +
        '<button type="button" class="btn btn-ghost" id="toListBtn">回答一覧を見る</button></div></div>'
      $("againBtn").addEventListener("click", function () {
        submittedView = false
        renderPublic()
      })
      $("toListBtn").addEventListener("click", function () {
        showTab("tab3")
      })
      return
    }
    if (state.fields.length === 0) {
      card.innerHTML =
        '<h2 class="pub-title">' +
        esc(state.form.title || "フォーム") +
        '</h2><div class="empty"><p>質問項目がないため、回答画面を表示できません。「フォーム作成」タブで項目を追加してください。</p>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="restore-sample">サンプルを復旧する</button></div>'
      return
    }
    var html =
      '<h2 class="pub-title">' +
      esc(state.form.title || "フォーム") +
      "</h2>" +
      (state.form.desc ? '<p class="pub-desc">' + esc(state.form.desc) + "</p>" : "") +
      '<form id="publicForm" novalidate>'
    state.fields.forEach(function (f) {
      var id = "pf_" + f.id
      html += '<div class="pub-field" data-fid="' + esc(f.id) + '">'
      var legend = esc(f.label) + (f.required ? ' <span class="req-mark">必須</span>' : "")
      if (f.type === "select" || f.type === "multi") {
        html += "<fieldset><legend>" + legend + "</legend>"
        if (f.help) html += '<p class="pub-help">' + esc(f.help) + "</p>"
        f.options.forEach(function (o, i) {
          html +=
            '<label class="choice"><input type="' +
            (f.type === "select" ? "radio" : "checkbox") +
            '" name="' +
            esc(id) +
            '" value="' +
            esc(o) +
            '" /><span>' +
            esc(o) +
            "</span></label>"
        })
        html += "</fieldset>"
      } else {
        html += '<label for="' + esc(id) + '">' + legend + "</label>"
        if (f.help) html += '<p class="pub-help">' + esc(f.help) + "</p>"
        if (f.type === "long") html += '<textarea id="' + esc(id) + '" rows="4"></textarea>'
        else
          html +=
            '<input id="' +
            esc(id) +
            '" type="' +
            (f.type === "email" ? "email" : f.type === "date" ? "date" : "text") +
            '" />'
      }
      html += '<p class="form-error hidden" role="alert"></p></div>'
    })
    html +=
      '<button type="submit" class="btn btn-primary btn-block">' +
      esc(state.form.submitLabel || "送信") +
      "</button></form>"
    card.innerHTML = html
    $("publicForm").addEventListener("submit", onPublicSubmit)
  }

  function collectAnswer(f) {
    var id = "pf_" + f.id
    if (f.type === "select") {
      var r = document.querySelector('input[name="' + id + '"]:checked')
      return r ? r.value : ""
    }
    if (f.type === "multi") {
      return Array.prototype.map.call(
        document.querySelectorAll('input[name="' + id + '"]:checked'),
        function (c) {
          return c.value
        },
      )
    }
    return $(id).value.trim()
  }

  function isEmpty(v) {
    return Array.isArray(v) ? v.length === 0 : v === ""
  }

  function onPublicSubmit(ev) {
    ev.preventDefault()
    var answers = {}
    var firstBad = null
    state.fields.forEach(function (f) {
      var v = collectAnswer(f)
      answers[f.id] = v
      var msg = ""
      if (f.required && isEmpty(v)) msg = "この項目は必須です。"
      else if (f.type === "email" && v !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
        msg = "メールアドレスの形式で入力してください。"
      else if (f.type === "date" && v !== "" && isNaN(new Date(v).getTime()))
        msg = "日付の形式で入力してください。"
      var box = document.querySelector('.pub-field[data-fid="' + f.id + '"] .form-error')
      if (box) {
        box.textContent = msg
        box.classList.toggle("hidden", !msg)
      }
      if (msg && !firstBad) firstBad = box
    })
    if (firstBad) {
      firstBad.scrollIntoView({ block: "center" })
      return
    }
    state.responses.push({
      id: uid("r_"),
      at: new Date().toISOString(),
      answers: answers,
      labels: {},
    })
    save()
    submittedView = true
    renderPublic()
    toast("回答を保存しました（このブラウザの中だけ）")
  }

  /* ---------- 回答一覧 ---------- */
  function ansText(v) {
    if (Array.isArray(v)) return v.join("、")
    return v == null ? "" : String(v)
  }

  function renderResponses() {
    var rs = state.responses
    var now = new Date()
    var startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    var weekAgo = startToday - 6 * 86400000
    var today = 0
    var week = 0
    var latest = 0
    rs.forEach(function (r) {
      var t = new Date(r.at).getTime()
      if (t >= startToday) today++
      if (t >= weekAgo) week++
      if (t > latest) latest = t
    })
    $("kpiTotal").textContent = rs.length
    $("kpiToday").textContent = today
    $("kpiWeek").textContent = week
    $("kpiLatest").textContent = latest ? fmtDate(new Date(latest).toISOString()) : "なし"

    // 選択式の集計
    var choiceFields = state.fields.filter(function (f) {
      return f.type === "select" || f.type === "multi"
    })
    var tb = $("tallyBody")
    if (choiceFields.length === 0) {
      tb.innerHTML = '<p class="hint">選択式の質問がないため、集計はありません。</p>'
    } else if (rs.length === 0) {
      tb.innerHTML = '<p class="hint">回答が集まると、ここに選択肢ごとの件数が出ます。</p>'
    } else {
      tb.innerHTML = choiceFields
        .map(function (f) {
          var counts = {}
          f.options.forEach(function (o) {
            counts[o] = 0
          })
          rs.forEach(function (r) {
            var v = r.answers ? r.answers[f.id] : null
            var arr = Array.isArray(v) ? v : v ? [v] : []
            arr.forEach(function (x) {
              if (counts[x] != null) counts[x]++
            })
          })
          var max = Math.max.apply(
            null,
            f.options
              .map(function (o) {
                return counts[o]
              })
              .concat([1]),
          )
          return (
            '<div class="tally-block"><h3>' +
            esc(f.label) +
            "</h3>" +
            f.options
              .map(function (o) {
                var w = Math.round((counts[o] / max) * 100)
                return (
                  '<div class="bar-row"><span class="bar-label">' +
                  esc(o) +
                  '</span><span class="bar-track"><span class="bar-fill" style="width:' +
                  w +
                  '%"></span></span><span class="bar-num">' +
                  counts[o] +
                  "件</span></div>"
                )
              })
              .join("") +
            "</div>"
          )
        })
        .join("")
    }

    // 一覧テーブル
    var wrap = $("respWrap")
    $("respEmpty").classList.toggle("hidden", rs.length > 0)
    $("csvBtn").disabled = rs.length === 0
    if (rs.length === 0) {
      wrap.innerHTML = ""
      return
    }
    var sorted = rs.slice().sort(function (a, b) {
      return new Date(b.at) - new Date(a.at)
    })
    var head = "<th>受信日時</th>"
    state.fields.forEach(function (f) {
      head += "<th>" + esc(f.label) + "</th>"
    })
    head += "<th>操作</th>"
    var body = sorted
      .map(function (r) {
        var tds = '<td data-label="受信日時">' + esc(fmtDate(r.at)) + "</td>"
        state.fields.forEach(function (f) {
          var t = ansText(r.answers ? r.answers[f.id] : "")
          tds +=
            '<td data-label="' +
            esc(f.label) +
            '">' +
            (t ? esc(t) : '<span class="dim">未回答</span>') +
            "</td>"
        })
        tds +=
          '<td data-label="操作"><button type="button" class="btn btn-danger-ghost btn-xs" data-del-resp="' +
          esc(r.id) +
          '">削除</button></td>'
        return "<tr>" + tds + "</tr>"
      })
      .join("")
    wrap.innerHTML =
      '<table class="resp-table"><thead><tr>' +
      head +
      "</tr></thead><tbody>" +
      body +
      "</tbody></table>"
  }

  function deleteResponse(id) {
    var r = state.responses.find(function (x) {
      return x.id === id
    })
    if (!r) return
    confirmDialog(
      "この回答（" + fmtDate(r.at) + " 受信）を削除します。元に戻せません。よろしいですか？",
      "削除する",
    ).then(function (ok) {
      if (!ok) return
      state.responses = state.responses.filter(function (x) {
        return x.id !== id
      })
      save()
      renderResponses()
      toast("回答を削除しました")
    })
  }

  /* ---------- CSV ---------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v)
    // 表計算ソフトで式として実行されないよう先頭を無害化
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
    return '"' + s.replace(/"/g, '""') + '"'
  }

  function buildCsv() {
    var cols = state.fields.map(function (f) {
      return { id: f.id, label: f.label }
    })
    var known = {}
    cols.forEach(function (c) {
      known[c.id] = true
    })
    state.responses.forEach(function (r) {
      Object.keys(r.answers || {}).forEach(function (id) {
        if (!known[id]) {
          known[id] = true
          cols.push({ id: id, label: ((r.labels && r.labels[id]) || id) + "（削除済み項目）" })
        }
      })
    })
    var lines = [
      ["受信日時"]
        .concat(
          cols.map(function (c) {
            return c.label
          }),
        )
        .map(csvCell)
        .join(","),
    ]
    state.responses
      .slice()
      .sort(function (a, b) {
        return new Date(a.at) - new Date(b.at)
      })
      .forEach(function (r) {
        var row = [fmtDate(r.at)].concat(
          cols.map(function (c) {
            return ansText(r.answers ? r.answers[c.id] : "")
          }),
        )
        lines.push(row.map(csvCell).join(","))
      })
    return "﻿" + lines.join("\r\n")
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

  function today8() {
    var d = new Date()
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate())
  }

  /* ---------- データ管理 ---------- */
  function refreshAll() {
    editingId = null
    $("fieldEditor").classList.add("hidden")
    renderFormSettings()
    renderFields()
    renderResponses()
    renderPublic()
  }

  function restoreSample() {
    confirmDialog(
      "今のフォームと回答をすべて消して、サンプルに置き換えます。よろしいですか？",
      "サンプルに置き換える",
    ).then(function (ok) {
      if (!ok) return
      state = sampleState()
      save()
      submittedView = false
      refreshAll()
      toast("サンプルを復旧しました")
    })
  }

  function bindDataTab() {
    $("clearRespBtn").addEventListener("click", function () {
      if (state.responses.length === 0) {
        toast("削除する回答がありません")
        return
      }
      confirmDialog(
        "回答" + state.responses.length + "件をすべて削除します。元に戻せません。よろしいですか？",
        "全削除する",
      ).then(function (ok) {
        if (!ok) return
        state.responses = []
        save()
        refreshAll()
        toast("回答をすべて削除しました")
      })
    })
    $("resetAllBtn").addEventListener("click", function () {
      confirmDialog(
        "フォームの項目も回答もすべて消して空にします。元に戻せません。よろしいですか？",
        "空にする",
      ).then(function (ok) {
        if (!ok) return
        state = {
          form: {
            title: "新しいフォーム",
            desc: "",
            submitLabel: "送信",
            thanks: "送信しました。",
          },
          fields: [],
          responses: [],
        }
        save()
        submittedView = false
        refreshAll()
        toast("すべて空にしました")
      })
    })
    $("sampleBtn").addEventListener("click", restoreSample)
    $("exportJsonBtn").addEventListener("click", function () {
      download(
        "form-kojin-backup-" + today8() + ".json",
        JSON.stringify(state, null, 2),
        "application/json",
      )
    })
    $("importJsonInput").addEventListener("change", function (ev) {
      var file = ev.target.files && ev.target.files[0]
      ev.target.value = ""
      if (!file) return
      var reader = new FileReader()
      reader.onload = function () {
        var data
        try {
          data = JSON.parse(String(reader.result))
        } catch (e) {
          toast("JSONとして読めませんでした")
          return
        }
        if (!isValidState(data)) {
          toast("このアプリのバックアップ形式ではありません")
          return
        }
        confirmDialog(
          "バックアップの内容で、今のフォームと回答を上書きします。よろしいですか？",
          "上書きして復元",
        ).then(function (ok) {
          if (!ok) return
          state = data
          save()
          submittedView = false
          refreshAll()
          toast("バックアップから復元しました")
        })
      }
      reader.readAsText(file)
    })
  }

  /* ---------- 起動 ---------- */
  function init() {
    load()
    renderFormSettings()
    renderFields()
    bindFormSettings()
    bindDataTab()

    document.querySelectorAll(".tab-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        showTab(b.getAttribute("data-tab"))
      })
    })
    $("addFieldBtn").addEventListener("click", function () {
      openEditor("new")
    })
    $("cancelFieldBtn").addEventListener("click", closeEditor)
    $("saveFieldBtn").addEventListener("click", saveField)
    $("fType").addEventListener("change", syncOptionsVisibility)
    $("fieldList").addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-act]")
      if (!btn) return
      var li = btn.closest(".field-item")
      var id = li.getAttribute("data-id")
      var act = btn.getAttribute("data-act")
      if (act === "up") moveField(id, -1)
      else if (act === "down") moveField(id, 1)
      else if (act === "edit") openEditor(id)
      else if (act === "delete") deleteField(id)
    })
    $("respWrap").addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-del-resp]")
      if (btn) deleteResponse(btn.getAttribute("data-del-resp"))
    })
    $("csvBtn").addEventListener("click", function () {
      download("form-responses-" + today8() + ".csv", buildCsv(), "text/csv;charset=utf-8")
      toast("CSVをダウンロードしました")
    })
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest('[data-action="restore-sample"]')
      if (b) restoreSample()
    })
    $("modalOk").addEventListener("click", function () {
      closeModal(true)
    })
    $("modalCancel").addEventListener("click", function () {
      closeModal(false)
    })
    $("modal").addEventListener("click", function (ev) {
      if (ev.target === $("modal")) closeModal(false)
    })
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !$("modal").classList.contains("hidden")) closeModal(false)
    })
    save()
  }

  init()
})()
