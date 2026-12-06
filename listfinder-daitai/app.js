;(function () {
  "use strict"
  // ===== List Finder代替｜見込み客スコア＆アプローチ管理ボード 設定 =====
  const TYPE_META = {
    visit: { label: "サイト訪問", wkey: "visit" },
    price: { label: "料金ページ閲覧", wkey: "price" },
    pdf: { label: "資料PDF閲覧", wkey: "pdf" },
    mail: { label: "メール開封", wkey: "mail" },
    form: { label: "フォーム送信", wkey: "form" },
  }
  const RESULT_META = {
    none: { label: "不在・未接続", cls: "muted" },
    talk: { label: "接続・情報提供", cls: "info" },
    appo: { label: "アポ獲得", cls: "success" },
    ng: { label: "見送り", cls: "danger" },
  }
  const RANK_META = {
    hot: { label: "🔥 ホット", cls: "danger" },
    warm: { label: "温め中", cls: "warning" },
    cold: { label: "様子見", cls: "muted" },
  }

  function weightOf(state, type) {
    return Number(state.settings.weights[TYPE_META[type].wkey]) || 0
  }
  function leadLogs(state, leadId) {
    return state.data.logs.filter((l) => l.leadId === leadId)
  }
  function leadScore(state, lead) {
    return leadLogs(state, lead.id).reduce((s, l) => s + weightOf(state, l.type), 0)
  }
  function leadRank(state, lead) {
    const sc = leadScore(state, lead)
    if (sc >= Number(state.settings.hotLine)) return "hot"
    if (sc >= Number(state.settings.warmLine)) return "warm"
    return "cold"
  }
  function leadApproaches(state, leadId) {
    return state.data.approaches.filter((a) => a.leadId === leadId)
  }
  function lastDate(list, key) {
    return list.reduce((m, r) => (r[key] && r[key] > m ? r[key] : m), "")
  }
  function companyOf(state, leadId) {
    const l = state.data.leads.find((x) => x.id === leadId)
    return l ? l.company : "（削除済みの見込み客）"
  }
  function hotUntouched(state) {
    return state.data.leads.filter(
      (l) => leadRank(state, l) === "hot" && leadApproaches(state, l.id).length === 0,
    )
  }
  const leadOptions = (state) =>
    state.data.leads.map((l) => [l.id, `${l.company}（${l.person || "担当者未登録"}）`])

  const CFG = {
    storageKey: "joseg_listfinder_daitai_v1",
    dbName: "listfinder-daitai-fs-db",
    saveFile: "listfinder-daitai-data.json",
    csvPrefix: "listfinder",
    settings: {
      weights: { visit: 5, price: 15, pdf: 12, mail: 3, form: 30 },
      hotLine: 60,
      warmLine: 30,
    },
    tabs: [
      {
        id: "leads",
        coll: "leads",
        title: "見込み客とスコア",
        subtitle:
          "行動ログから自動でスコアを計算し、ホット（今すぐ連絡すべき相手）を上に並べます。",
        searchPlaceholder: "会社名・担当者名・メモで検索",
        filter: {
          label: "ランク",
          options: [
            ["hot", "🔥 ホット"],
            ["warm", "温め中"],
            ["cold", "様子見"],
          ],
          match: (r, state, v) => leadRank(state, r) === v,
        },
        kpis: (state) => {
          const ls = state.data.leads
          const scores = ls.map((l) => leadScore(state, l))
          const avg = ls.length ? Math.round(scores.reduce((a, b) => a + b, 0) / ls.length) : 0
          const hot = ls.filter((l) => leadRank(state, l) === "hot").length
          return [
            {
              label: "登録見込み客",
              value: `${ls.length}社`,
              cls: "primary",
              sub: "名刺・展示会・Web流入の合計",
            },
            {
              label: "🔥 ホット",
              value: `${hot}社`,
              cls: hot ? "danger" : "",
              sub: `スコア${state.settings.hotLine}点以上`,
            },
            { label: "平均スコア", value: `${avg}点`, sub: "全見込み客の平均" },
            {
              label: "ホット未アプローチ",
              value: `${hotUntouched(state).length}社`,
              cls: hotUntouched(state).length ? "warning" : "success",
              sub: "連絡の取りこぼし候補",
            },
          ]
        },
        extra: (state) => {
          const list = hotUntouched(state)
          if (!list.length) {
            return `<div class="alert-box info">ホットな見込み客は、すべてアプローチ記録があります。取りこぼしはありません。</div>`
          }
          return `<div class="alert-box danger"><strong>今日の優先連絡：</strong>ホットなのに、まだアプローチ記録がない見込み客が${list.length}社あります → ${list
            .map((l) => esc(l.company))
            .join("、")}</div>`
        },
      },
      {
        id: "logs",
        coll: "logs",
        title: "行動ログ（サイト訪問・資料閲覧・メール開封）",
        subtitle: "誰がいつ何をしたかを記録します。ログが増えるほど見込み客のスコアが上がります。",
        searchPlaceholder: "会社名・メモで検索",
        filter: {
          label: "行動の種類",
          options: Object.keys(TYPE_META).map((k) => [k, TYPE_META[k].label]),
          match: (r, state, v) => r.type === v,
        },
        kpis: (state, h) => {
          const logs = state.data.logs
          const since = h.daysAgo(7)
          return [
            { label: "行動ログ", value: `${logs.length}件`, cls: "primary", sub: "全期間の合計" },
            {
              label: "直近7日の行動",
              value: `${logs.filter((l) => l.date >= since).length}件`,
              sub: "動きが出ている見込み客を探す",
            },
            {
              label: "料金ページ閲覧",
              value: `${logs.filter((l) => l.type === "price").length}件`,
              cls: "warning",
              sub: "比較検討のサイン",
            },
            {
              label: "フォーム送信",
              value: `${logs.filter((l) => l.type === "form").length}件`,
              cls: "success",
              sub: "問い合わせ・資料請求",
            },
          ]
        },
        extra: (state) => {
          const counts = {}
          state.data.logs.forEach((l) => {
            counts[l.leadId] = (counts[l.leadId] || 0) + 1
          })
          const top = Object.keys(counts)
            .sort((a, b) => counts[b] - counts[a])
            .slice(0, 3)
          if (!top.length) return ""
          return `<div class="card"><h2 class="card-title">よく動いている企業 TOP${top.length}</h2><p class="card-subtitle">行動ログの件数が多い順です（企業解析のイメージ）。</p><div class="grid-3" style="margin:12px 0 0;">${top
            .map(
              (id, i) =>
                `<div class="vendor-card"><p class="vendor-name">${i + 1}位 ${esc(companyOf(state, id))}</p><div class="vendor-stat"><span>行動ログ</span><strong>${counts[id]}件</strong></div><div class="vendor-stat"><span>スコア</span><strong>${leadScore(state, state.data.leads.find((l) => l.id === id) || { id })}点</strong></div></div>`,
            )
            .join("")}</div></div>`
        },
      },
      {
        id: "approaches",
        coll: "approaches",
        title: "アプローチ管理（電話・メール・商談の記録）",
        subtitle:
          "営業が連絡した履歴と次回予定を残します。次回予定日を過ぎたものは上に警告が出ます。",
        searchPlaceholder: "会社名・担当営業・メモで検索",
        filter: {
          label: "結果",
          options: Object.keys(RESULT_META).map((k) => [k, RESULT_META[k].label]),
          match: (r, state, v) => r.result === v,
        },
        kpis: (state, h) => {
          const mk = h.monthKey(0)
          const ap = state.data.approaches
          const month = ap.filter((a) => (a.date || "").startsWith(mk))
          const appo = month.filter((a) => a.result === "appo").length
          const overdue = ap.filter(
            (a) =>
              a.nextDate && a.nextDate <= h.today() && a.result !== "appo" && a.result !== "ng",
          ).length
          return [
            {
              label: "今月のアプローチ",
              value: `${month.length}件`,
              cls: "primary",
              sub: `${mk.replace("-", "年")}月分`,
            },
            {
              label: "今月のアポ獲得",
              value: `${appo}件`,
              cls: "success",
              sub: "結果が「アポ獲得」の件数",
            },
            {
              label: "アポ獲得率",
              value: `${h.pct(appo, month.length)}%`,
              sub: "今月のアポ÷アプローチ",
            },
            {
              label: "要フォロー",
              value: `${overdue}件`,
              cls: overdue ? "danger" : "success",
              sub: "次回予定日が今日以前",
            },
          ]
        },
        extra: (state, h) => {
          const od = state.data.approaches.filter(
            (a) =>
              a.nextDate && a.nextDate <= h.today() && a.result !== "appo" && a.result !== "ng",
          )
          if (!od.length) return ""
          return `<div class="alert-box warning"><strong>フォロー期限です：</strong>${od
            .map((a) => `${esc(companyOf(state, a.leadId))}（${esc(a.nextDate)}）`)
            .join("、")}</div>`
        },
      },
    ],
    collections: {
      leads: {
        idPrefix: "ld",
        label: "見込み客",
        singular: "見込み客",
        cascade: [
          { coll: "logs", refKey: "leadId" },
          { coll: "approaches", refKey: "leadId" },
        ],
        fields: [
          {
            key: "company",
            label: "会社名",
            type: "text",
            required: true,
            placeholder: "例：北斗精機株式会社",
          },
          { key: "person", label: "担当者名", type: "text", placeholder: "例：山田 太郎" },
          { key: "position", label: "役職・部署", type: "text", placeholder: "例：購買部 課長" },
          {
            key: "source",
            label: "流入元",
            type: "select",
            options: [
              ["card", "名刺交換"],
              ["expo", "展示会"],
              ["web", "Webフォーム"],
              ["seminar", "セミナー"],
              ["intro", "紹介"],
            ],
          },
          { key: "owner", label: "担当営業", type: "text", placeholder: "例：佐藤" },
          {
            key: "memo",
            label: "メモ",
            type: "textarea",
            full: true,
            placeholder: "課題・導入時期・決裁者など",
          },
        ],
        defaults: () => ({ source: "web" }),
        title: (r) => r.company,
        search: (r) => `${r.company} ${r.person} ${r.position} ${r.owner} ${r.memo}`,
        sort: (a, b, state) => leadScore(state, b) - leadScore(state, a),
        badges: (r, state) => {
          const rk = RANK_META[leadRank(state, r)]
          return [
            { cls: rk.cls, text: rk.label },
            { cls: "info", text: `${leadScore(state, r)}点` },
          ]
        },
        alert: (r, state) =>
          leadRank(state, r) === "hot" && leadApproaches(state, r.id).length === 0 ? "danger" : "",
        meta: (r, state) => {
          const logs = leadLogs(state, r.id)
          const ap = leadApproaches(state, r.id)
          const srcField = fieldByKey("leads", "source")
          return [
            ["担当者", `${r.person || "－"}${r.position ? `（${r.position}）` : ""}`],
            ["流入元", optionLabel(srcField, r.source)],
            ["担当営業", r.owner || "未割当"],
            ["行動ログ", `${logs.length}件（最終 ${lastDate(logs, "date") || "なし"}）`],
            ["アプローチ", `${ap.length}件（最終 ${lastDate(ap, "date") || "未実施"}）`],
          ]
        },
        bar: (r, state) => {
          const sc = leadScore(state, r)
          const rk = leadRank(state, r)
          return {
            pct: (sc / Number(state.settings.hotLine || 1)) * 100,
            cls: rk === "hot" ? "danger" : rk === "warm" ? "warning" : "",
            label: `ホット判定ライン${state.settings.hotLine}点に対して${sc}点`,
          }
        },
        note: (r) => r.memo,
        quick: (r) => [
          { label: "行動ログを追加", coll: "logs", preset: { leadId: r.id } },
          {
            label: "アプローチを記録",
            coll: "approaches",
            preset: { leadId: r.id, owner: r.owner || "" },
          },
        ],
        csvExtra: [
          { h: "スコア", v: (r, state) => leadScore(state, r) },
          { h: "ランク", v: (r, state) => RANK_META[leadRank(state, r)].label },
        ],
      },
      logs: {
        idPrefix: "lg",
        label: "行動ログ",
        singular: "行動ログ",
        needs: [{ coll: "leads", message: "先に「見込み客」を1社以上登録してください。" }],
        fields: [
          { key: "date", label: "日付", type: "date", required: true },
          {
            key: "leadId",
            label: "見込み客",
            type: "select",
            ref: true,
            required: true,
            options: leadOptions,
          },
          {
            key: "type",
            label: "行動の種類",
            type: "select",
            options: Object.keys(TYPE_META).map((k) => [k, TYPE_META[k].label]),
          },
          {
            key: "memo",
            label: "メモ",
            type: "textarea",
            full: true,
            placeholder: "例：事例ページを3ページ閲覧",
          },
        ],
        defaults: (state, h) => ({
          date: h.today(),
          type: "visit",
          leadId: state.data.leads[0] ? state.data.leads[0].id : "",
        }),
        title: (r, state) =>
          `${companyOf(state, r.leadId)} ｜ ${TYPE_META[r.type] ? TYPE_META[r.type].label : r.type}`,
        search: (r, state) =>
          `${companyOf(state, r.leadId)} ${r.memo} ${TYPE_META[r.type] ? TYPE_META[r.type].label : ""}`,
        sort: (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0),
        badges: (r, state) => [{ cls: "info", text: `+${weightOf(state, r.type)}点` }],
        meta: (r) => [["日付", r.date]],
        note: (r) => r.memo,
        csvExtra: [
          { h: "会社名", v: (r, state) => companyOf(state, r.leadId) },
          { h: "加点", v: (r, state) => weightOf(state, r.type) },
        ],
      },
      approaches: {
        idPrefix: "ap",
        label: "アプローチ",
        singular: "アプローチ記録",
        needs: [{ coll: "leads", message: "先に「見込み客」を1社以上登録してください。" }],
        fields: [
          { key: "date", label: "実施日", type: "date", required: true },
          {
            key: "leadId",
            label: "見込み客",
            type: "select",
            ref: true,
            required: true,
            options: leadOptions,
          },
          {
            key: "channel",
            label: "手段",
            type: "select",
            options: [
              ["tel", "電話"],
              ["mail", "メール"],
              ["visit", "訪問"],
              ["web", "オンライン商談"],
            ],
          },
          {
            key: "result",
            label: "結果",
            type: "select",
            options: Object.keys(RESULT_META).map((k) => [k, RESULT_META[k].label]),
          },
          { key: "nextDate", label: "次回予定日", type: "date", hint: "空欄なら次回予定なし" },
          { key: "owner", label: "担当営業", type: "text", placeholder: "例：佐藤" },
          {
            key: "memo",
            label: "メモ",
            type: "textarea",
            full: true,
            placeholder: "話した内容・次にやること",
          },
        ],
        defaults: (state, h) => ({
          date: h.today(),
          channel: "tel",
          result: "none",
          leadId: state.data.leads[0] ? state.data.leads[0].id : "",
        }),
        title: (r, state) =>
          `${companyOf(state, r.leadId)} ｜ ${optionLabel(fieldByKey("approaches", "channel"), r.channel)}`,
        search: (r, state) => `${companyOf(state, r.leadId)} ${r.owner} ${r.memo}`,
        sort: (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0),
        badges: (r) => {
          const m = RESULT_META[r.result] || RESULT_META.none
          return [{ cls: m.cls, text: m.label }]
        },
        alert: (r) => {
          const t = H.today()
          return r.nextDate && r.nextDate <= t && r.result !== "appo" && r.result !== "ng"
            ? "warning"
            : ""
        },
        meta: (r) => [
          ["実施日", r.date],
          ["担当", r.owner || "未入力"],
          ["次回予定", r.nextDate || "なし"],
        ],
        note: (r) => r.memo,
        csvExtra: [{ h: "会社名", v: (r, state) => companyOf(state, r.leadId) }],
      },
    },
    settingsCard: (state) => {
      const w = state.settings.weights
      const inp = (id, label, val) =>
        `<div class="form-group"><label class="form-label" for="${id}">${label}</label><input id="${id}" type="number" min="0" step="1" inputmode="numeric" class="form-input" value="${esc(val)}" /></div>`
      return `<div class="card"><h2 class="card-title">スコアの点数設定</h2><p class="card-subtitle">行動ごとの加点とランクの境目を自社の営業感覚に合わせて変えられます（変更すると全見込み客のスコアが再計算されます）。</p><div class="form-grid" style="margin-top:12px;">${inp("st-visit", "サイト訪問（点）", w.visit)}${inp("st-price", "料金ページ閲覧（点）", w.price)}${inp("st-pdf", "資料PDF閲覧（点）", w.pdf)}${inp("st-mail", "メール開封（点）", w.mail)}${inp("st-form", "フォーム送信（点）", w.form)}${inp("st-hot", "ホット判定ライン（点以上）", state.settings.hotLine)}${inp("st-warm", "温め判定ライン（点以上）", state.settings.warmLine)}</div></div>`
    },
    bindSettings: (state, api) => {
      const map = {
        "st-visit": ["w", "visit"],
        "st-price": ["w", "price"],
        "st-pdf": ["w", "pdf"],
        "st-mail": ["w", "mail"],
        "st-form": ["w", "form"],
        "st-hot": ["s", "hotLine"],
        "st-warm": ["s", "warmLine"],
      }
      Object.keys(map).forEach((id) => {
        const el = document.getElementById(id)
        if (!el) return
        el.addEventListener("change", () => {
          const v = Math.max(0, Number(el.value) || 0)
          if (map[id][0] === "w") state.settings.weights[map[id][1]] = v
          else state.settings[map[id][1]] = v
          api.persist()
          api.renderAll()
          api.showToast("スコア設定を更新しました")
        })
      })
    },
    sample: (h) => {
      const leads = [
        {
          id: "ld-1",
          company: "北斗精機株式会社",
          person: "山田 太郎",
          position: "購買部 課長",
          source: "expo",
          owner: "佐藤",
          memo: "展示会で名刺交換。見積もり時期は来月と話していた。",
        },
        {
          id: "ld-2",
          company: "あおぞら不動産株式会社",
          person: "鈴木 花子",
          position: "営業企画 部長",
          source: "web",
          owner: "佐藤",
          memo: "資料請求フォームから流入。決裁者本人。",
        },
        {
          id: "ld-3",
          company: "ミナト物流株式会社",
          person: "高橋 健",
          position: "情報システム 担当",
          source: "seminar",
          owner: "田中",
          memo: "セミナー参加。比較検討中の様子。",
        },
        {
          id: "ld-4",
          company: "ヒカリ食品工業株式会社",
          person: "伊藤 美咲",
          position: "マーケ 担当",
          source: "card",
          owner: "田中",
          memo: "名刺交換のみ。まだ接点が薄い。",
        },
        {
          id: "ld-5",
          company: "ツバサ情報システム株式会社",
          person: "渡辺 誠",
          position: "代表取締役",
          source: "intro",
          owner: "佐藤",
          memo: "知人の紹介。メルマガをよく開封している。",
        },
        {
          id: "ld-6",
          company: "ワカバ介護サービス株式会社",
          person: "小林 優",
          position: "事業企画",
          source: "web",
          owner: "田中",
          memo: "ホワイトペーパーをダウンロード。",
        },
        {
          id: "ld-7",
          company: "さくら建材商事株式会社",
          person: "加藤 修",
          position: "総務部 部長",
          source: "expo",
          owner: "佐藤",
          memo: "展示会で話した。年度末までに決めたいとのこと。",
        },
        {
          id: "ld-8",
          company: "大和メンテナンス株式会社",
          person: "吉田 恵",
          position: "経営企画",
          source: "seminar",
          owner: "田中",
          memo: "セミナー後アンケートで興味ありと回答。",
        },
      ]
      const L = (n, leadId, type, d, memo) => ({
        id: `lg-${n}`,
        leadId,
        type,
        date: h.daysAgo(d),
        memo: memo || "",
      })
      const logs = [
        L(1, "ld-1", "visit", 9),
        L(2, "ld-1", "price", 7, "料金ページを2回閲覧"),
        L(3, "ld-1", "pdf", 6, "導入事例PDF"),
        L(4, "ld-1", "mail", 5),
        L(5, "ld-1", "price", 2, "再訪。比較表を閲覧"),
        L(6, "ld-1", "form", 1, "お問い合わせフォーム送信"),
        L(7, "ld-2", "visit", 12),
        L(8, "ld-2", "pdf", 10, "ホワイトペーパー閲覧"),
        L(9, "ld-2", "price", 3),
        L(10, "ld-2", "mail", 2),
        L(11, "ld-2", "form", 2, "資料請求"),
        L(12, "ld-3", "visit", 14),
        L(13, "ld-3", "mail", 8),
        L(14, "ld-3", "pdf", 4),
        L(15, "ld-3", "price", 3),
        L(16, "ld-4", "visit", 20),
        L(17, "ld-4", "mail", 15),
        L(18, "ld-5", "mail", 11),
        L(19, "ld-5", "mail", 6),
        L(20, "ld-5", "visit", 5),
        L(21, "ld-5", "pdf", 1),
        L(22, "ld-6", "pdf", 4, "ホワイトペーパーDL"),
        L(23, "ld-6", "visit", 4),
        L(24, "ld-7", "visit", 10),
        L(25, "ld-7", "price", 8),
        L(26, "ld-7", "price", 3, "料金ページ再訪"),
        L(27, "ld-7", "pdf", 3),
        L(28, "ld-7", "form", 1, "見積もり相談"),
        L(29, "ld-8", "mail", 7),
        L(30, "ld-8", "visit", 6),
      ]
      const A = (n, leadId, d, channel, result, next, owner, memo) => ({
        id: `ap-${n}`,
        leadId,
        date: h.daysAgo(d),
        channel,
        result,
        nextDate: next == null ? "" : next,
        owner,
        memo,
      })
      const approaches = [
        A(
          1,
          "ld-1",
          0,
          "tel",
          "talk",
          h.daysAhead(3),
          "佐藤",
          "料金表を送付。来週に再連絡する約束。",
        ),
        A(2, "ld-3", 5, "mail", "none", h.daysAgo(1), "田中", "メール送付。返信待ち。"),
        A(3, "ld-5", 8, "tel", "appo", "", "佐藤", "来月初旬にオンライン商談を設定。"),
        A(4, "ld-4", 12, "mail", "ng", "", "田中", "今期は予算なし。来年度に再提案。"),
        A(5, "ld-6", 2, "tel", "none", h.daysAhead(2), "田中", "不在。折り返し依頼。"),
        A(6, "ld-8", 4, "tel", "talk", h.daysAhead(7), "田中", "社内確認後に連絡をもらう予定。"),
      ]
      return { leads, logs, approaches }
    },
  }

  // ===== 共通エンジン（CRUD・ローカル保存・PCフォルダ自動保存・CSV/JSON入出力） =====
  const C = CFG.collections
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"

  const H = {
    iso(d) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    },
    today() {
      return H.iso(new Date())
    },
    daysAgo(n) {
      const d = new Date()
      d.setDate(d.getDate() - n)
      return H.iso(d)
    },
    daysAhead(n) {
      return H.daysAgo(-n)
    },
    monthKey(offset) {
      const d = new Date()
      d.setDate(1)
      d.setMonth(d.getMonth() + (offset || 0))
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    },
    yen(n) {
      return `${Math.round(Number(n) || 0).toLocaleString("ja-JP")}円`
    },
    num(n) {
      return Math.round(Number(n) || 0).toLocaleString("ja-JP")
    },
    pct(a, b) {
      return b > 0 ? Math.round((a / b) * 1000) / 10 : 0
    },
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function defaultState() {
    return {
      activeTab: CFG.tabs[0].id,
      data: CFG.sample(H),
      settings: JSON.parse(JSON.stringify(CFG.settings || {})),
      filters: {},
    }
  }

  function normalizeState(parsed) {
    const base = defaultState()
    if (!parsed || typeof parsed !== "object" || !parsed.data) return null
    const data = {}
    for (const k of Object.keys(C)) {
      if (!Array.isArray(parsed.data[k])) return null
      data[k] = parsed.data[k]
    }
    return {
      ...base,
      activeTab: parsed.activeTab || base.activeTab,
      data,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      filters: {},
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(CFG.storageKey)
      if (!raw) return defaultState()
      return normalizeState(JSON.parse(raw)) || defaultState()
    } catch {
      return defaultState()
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  // ----- IndexedDB（フォルダハンドル保持） -----
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(CFG.dbName, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(FS_STORE_NAME)) {
          req.result.createObjectStore(FS_STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }
  async function dbOp(mode, fn) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, mode)
      const req = fn(tx.objectStore(FS_STORE_NAME))
      tx.oncomplete = () => resolve(req && req.result !== undefined ? req.result : null)
      tx.onerror = () => reject(tx.error)
    })
  }
  const saveHandleToDb = (h) => dbOp("readwrite", (s) => s.put(h, FS_HANDLE_KEY))
  const loadHandleFromDb = () => dbOp("readonly", (s) => s.get(FS_HANDLE_KEY))
  const deleteHandleFromDb = () => dbOp("readwrite", (s) => s.delete(FS_HANDLE_KEY))

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fh = await dirHandle.getFileHandle(CFG.saveFile, { create: true })
    const w = await fh.createWritable()
    await w.write(JSON.stringify(state, null, 2))
    await w.close()
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
  }

  async function persistState() {
    try {
      localStorage.setItem(CFG.storageKey, JSON.stringify(state))
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch {
      showToast("ブラウザ保存に失敗しました。容量をご確認ください。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
        showToast("PCフォルダへの自動書き込みに失敗しました。再接続してください。")
      }
    }
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) {
      renderStorageBar()
      return
    }
    try {
      const saved = await loadHandleFromDb()
      if (!saved) {
        renderStorageBar()
        return
      }
      dirHandle = saved
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        try {
          const fh = await dirHandle.getFileHandle(CFG.saveFile)
          const parsed = normalizeState(JSON.parse(await (await fh.getFile()).text()))
          if (parsed) {
            state = parsed
            localStorage.setItem(CFG.storageKey, JSON.stringify(state))
            renderAll()
          }
        } catch {
          /* まだファイルがない */
        }
      } else {
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
    }
    renderStorageBar()
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
      renderDataTab()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
        renderDataTab()
      } else {
        showToast("フォルダへの書き込み権限が許可されませんでした。")
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    await deleteHandleFromDb().catch(() => {})
    showToast("PCフォルダ連携を解除しました（ブラウザ内保存は継続します）")
    renderStorageBar()
    renderDataTab()
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    bar.className =
      "storage-bar" +
      (folderConnected ? " is-connected" : folderNeedsReconnect ? " is-reconnect" : "")
    const dot = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"
    let text = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      text = `保存先：PCフォルダ「${esc(dirHandle.name)}/${CFG.saveFile}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      text = `保存先：PCフォルダ「${esc(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) text += `（最終保存 ${lastSavedAt}）`
    let btns = `<span class="form-hint" style="margin:0;">※フォルダ自動保存はPC版Chrome/Edge対応</span>`
    if (fsSupported) {
      btns = folderConnected
        ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
        : folderNeedsReconnect
          ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>
             <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
          : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
    }
    bar.innerHTML = `<div class="storage-bar-inner"><div class="storage-status"><span class="${dot}"></span><span>${text}</span></div><div class="btn-row">${btns}</div></div>`
    const bind = (id, fn) => {
      const el = document.getElementById(id)
      if (el) el.addEventListener("click", fn)
    }
    bind("btn-connect-folder", connectFolder)
    bind("btn-reconnect-folder", reconnectFolder)
    bind("btn-disconnect-folder", disconnectFolder)
  }

  // ----- 汎用ユーティリティ -----
  function nextId(coll) {
    const p = C[coll].idPrefix
    let max = 0
    state.data[coll].forEach((r) => {
      const n = parseInt(String(r.id).replace(`${p}-`, ""), 10)
      if (n > max) max = n
    })
    return `${p}-${max + 1}`
  }
  const findRec = (coll, id) => state.data[coll].find((r) => r.id === id)
  const fieldOptions = (f) => (typeof f.options === "function" ? f.options(state) : f.options || [])
  function optionLabel(f, value) {
    const hit = fieldOptions(f).find((o) => String(o[0]) === String(value))
    return hit ? hit[1] : value
  }
  const fieldByKey = (coll, key) => C[coll].fields.find((f) => f.key === key)

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openModal(coll, id, preset) {
    const def = C[coll]
    const editing = id ? findRec(coll, id) : null
    if (def.needs && !editing) {
      const miss = def.needs.find((n) => state.data[n.coll].length === 0)
      if (miss) {
        showToast(miss.message)
        return
      }
    }
    const rec = editing || { ...(def.defaults ? def.defaults(state, H) : {}), ...(preset || {}) }
    const fieldsHtml = def.fields
      .map((f) => {
        const val = rec[f.key] == null ? (f.default == null ? "" : f.default) : rec[f.key]
        let input = ""
        const common = `id="f-${f.key}" name="${f.key}"`
        if (f.type === "select") {
          const opts = fieldOptions(f)
            .map(
              (o) =>
                `<option value="${esc(o[0])}" ${String(o[0]) === String(val) ? "selected" : ""}>${esc(o[1])}</option>`,
            )
            .join("")
          input = `<select ${common} class="form-select">${opts}</select>`
        } else if (f.type === "textarea") {
          input = `<textarea ${common} class="form-textarea" placeholder="${esc(f.placeholder || "")}">${esc(val)}</textarea>`
        } else {
          const t =
            f.type === "number"
              ? "number"
              : f.type === "date"
                ? "date"
                : f.type === "email"
                  ? "email"
                  : "text"
          const extra =
            f.type === "number"
              ? ` min="${f.min == null ? 0 : f.min}" step="${f.step || 1}" inputmode="numeric"`
              : ""
          input = `<input ${common} type="${t}" class="form-input" value="${esc(val)}" placeholder="${esc(f.placeholder || "")}"${extra} ${f.required ? "required" : ""} />`
        }
        return `<div class="form-group${f.full ? " full" : ""}"><label class="form-label" for="f-${f.key}">${esc(f.label)}${f.required ? " *" : ""}</label>${input}${f.hint ? `<div class="form-hint">${esc(f.hint)}</div>` : ""}</div>`
      })
      .join("")
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${esc(def.singular)}を${editing ? "編集" : "登録"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="modal-form" novalidate>
          <div class="form-grid">${fieldsHtml}</div>
          <div class="btn-row" style="margin-top:6px;">
            <button type="submit" class="btn btn-primary">${editing ? "更新して保存" : "登録して保存"}</button>
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
          </div>
        </form>
      </div>`
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    document.getElementById("modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const out = {}
      for (const f of def.fields) {
        const el = document.getElementById(`f-${f.key}`)
        let v = el ? el.value.trim() : ""
        if (f.type === "number") v = v === "" ? 0 : Number(v)
        if (f.required && (v === "" || v == null)) {
          showToast(`「${f.label}」は必須です。`)
          if (el) el.focus()
          return
        }
        out[f.key] = v
      }
      if (def.validate) {
        const msg = def.validate(out, state)
        if (msg) {
          showToast(msg)
          return
        }
      }
      if (editing) Object.assign(editing, out)
      else state.data[coll].push({ id: nextId(coll), ...out })
      persistState()
      closeModal()
      renderAll()
      showToast(`${def.singular}を${editing ? "更新" : "登録"}しました`)
    })
  }

  function deleteRec(coll, id) {
    const def = C[coll]
    const rec = findRec(coll, id)
    if (!rec) return
    let linked = 0
    ;(def.cascade || []).forEach((c) => {
      linked += state.data[c.coll].filter((r) => r[c.refKey] === id).length
    })
    const msg =
      `「${def.title(rec, state)}」を削除しますか？` +
      (linked ? `\n関連する${linked}件の記録も一緒に削除されます。` : "") +
      "\nこの操作は元に戻せません。"
    if (!window.confirm(msg)) return
    state.data[coll] = state.data[coll].filter((r) => r.id !== id)
    ;(def.cascade || []).forEach((c) => {
      state.data[c.coll] = state.data[c.coll].filter((r) => r[c.refKey] !== id)
    })
    persistState()
    renderAll()
    showToast("削除しました")
  }

  // ----- タブ描画 -----
  function kpiHtml(list) {
    return `<div class="kpi-grid">${list
      .map(
        (k) =>
          `<div class="kpi-card"><div class="kpi-label">${esc(k.label)}</div><div class="kpi-value ${k.cls || ""}">${esc(k.value)}</div>${k.sub ? `<div class="kpi-sub">${esc(k.sub)}</div>` : ""}</div>`,
      )
      .join("")}</div>`
  }

  function getFilter(tab) {
    if (!state.filters[tab.id]) state.filters[tab.id] = { q: "", f: "all" }
    return state.filters[tab.id]
  }

  function recordHtml(coll, rec) {
    const def = C[coll]
    const alert = def.alert ? def.alert(rec, state) : ""
    const badges = (def.badges ? def.badges(rec, state) : [])
      .map((b) => `<span class="badge badge-${b.cls}">${esc(b.text)}</span>`)
      .join("")
    const meta = (def.meta ? def.meta(rec, state) : [])
      .map((m) => `<span>${esc(m[0])}：<strong>${esc(m[1])}</strong></span>`)
      .join("")
    const bar = def.bar ? def.bar(rec, state) : null
    const note = def.note ? def.note(rec, state) : ""
    const actions = (def.actions || [])
      .filter((a) => !a.show || a.show(rec, state))
      .map(
        (a) =>
          `<button type="button" class="btn btn-sm ${a.cls || ""}" data-action="act" data-coll="${coll}" data-id="${esc(rec.id)}" data-act="${a.id}">${esc(a.label)}</button>`,
      )
      .join("")
    const quick = (def.quick ? def.quick(rec, state) : [])
      .map(
        (q, i) =>
          `<button type="button" class="btn btn-sm btn-success" data-action="quick" data-coll="${coll}" data-id="${esc(rec.id)}" data-q="${i}">${esc(q.label)}</button>`,
      )
      .join("")
    return `
      <div class="record-item${alert ? ` alert-${alert}` : ""}">
        <div class="record-top">
          <div class="record-title-wrap"><h3 class="record-name">${esc(def.title(rec, state))}</h3>${badges}</div>
          <div class="record-actions">
            ${quick}${actions}
            <button type="button" class="btn btn-sm" data-action="edit" data-coll="${coll}" data-id="${esc(rec.id)}">編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="del" data-coll="${coll}" data-id="${esc(rec.id)}">削除</button>
          </div>
        </div>
        <div class="record-meta">${meta}</div>
        ${bar ? `<div><div class="bar-track"><div class="bar-fill ${bar.cls || ""}" style="width:${Math.max(0, Math.min(100, bar.pct))}%"></div></div><div class="form-hint">${esc(bar.label || "")}</div></div>` : ""}
        ${note ? `<p class="record-notes">${esc(note)}</p>` : ""}
      </div>`
  }

  function renderList(tab) {
    const el = document.getElementById(`list-${tab.id}`)
    if (!el) return
    const def = C[tab.coll]
    const flt = getFilter(tab)
    const q = (flt.q || "").trim().toLowerCase()
    let rows = state.data[tab.coll].filter((r) => {
      if (q && !String(def.search(r, state)).toLowerCase().includes(q)) return false
      if (tab.filter && flt.f !== "all" && !tab.filter.match(r, state, flt.f)) return false
      return true
    })
    if (def.sort) rows = rows.slice().sort((a, b) => def.sort(a, b, state))
    if (!state.data[tab.coll].length) {
      el.innerHTML = `<div class="empty-state"><h3>${esc(def.singular)}がまだ登録されていません</h3><p>${esc(tab.emptyText || "「追加」ボタンから登録するか、データ管理タブでサンプルを復元してください。")}</p></div>`
    } else if (!rows.length) {
      el.innerHTML = `<div class="empty-state"><h3>条件に合う${esc(def.singular)}がありません</h3><p>検索ワードや絞り込み条件を変えてみてください。</p></div>`
    } else {
      el.innerHTML = `<div class="record-list">${rows.map((r) => recordHtml(tab.coll, r)).join("")}</div>`
    }
    const cnt = document.getElementById(`count-${tab.id}`)
    if (cnt) cnt.textContent = `${rows.length}件表示 / 全${state.data[tab.coll].length}件`
  }

  function renderTab(tab) {
    const panel = document.getElementById(`tab-${tab.id}`)
    const def = C[tab.coll]
    const flt = getFilter(tab)
    const filterHtml = tab.filter
      ? `<select class="form-select" data-filter="${tab.id}" aria-label="${esc(tab.filter.label)}"><option value="all">${esc(tab.filter.label)}：すべて</option>${tab.filter.options
          .map(
            (o) =>
              `<option value="${esc(o[0])}" ${flt.f === o[0] ? "selected" : ""}>${esc(o[1])}</option>`,
          )
          .join("")}</select>`
      : ""
    panel.innerHTML = `
      ${kpiHtml(tab.kpis(state, H))}
      ${tab.extra ? tab.extra(state, H) : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${esc(tab.title)}</h2>
            <p class="card-subtitle">${esc(tab.subtitle)}</p>
          </div>
          <button type="button" class="btn btn-primary" data-action="add" data-coll="${tab.coll}">＋ ${esc(def.singular)}を追加</button>
        </div>
        <div class="filter-bar">
          <input type="search" class="form-input" data-search="${tab.id}" placeholder="${esc(tab.searchPlaceholder || "キーワードで検索")}" value="${esc(flt.q)}" aria-label="検索" />
          ${filterHtml}
        </div>
        <div class="form-hint" id="count-${tab.id}" style="margin:0 0 10px;"></div>
        <div id="list-${tab.id}"></div>
      </div>`
    renderList(tab)
  }

  // ----- CSV -----
  const csvEsc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
  function csvColumns(coll) {
    const def = C[coll]
    const cols = def.fields.map((f) => ({
      h: f.label,
      v: (r) => (f.type === "select" && !f.ref ? optionLabel(f, r[f.key]) : r[f.key]),
    }))
    return cols.concat(def.csvExtra || [])
  }
  function exportCsv(coll) {
    const cols = csvColumns(coll)
    const rows = state.data[coll].map((r) => cols.map((c) => c.v(r, state)))
    const csv =
      "﻿" + [cols.map((c) => c.h), ...rows].map((r) => r.map(csvEsc).join(",")).join("\r\n")
    downloadFile(
      `${CFG.csvPrefix}-${coll}-${H.today().replace(/-/g, "")}.csv`,
      csv,
      "text/csv;charset=utf-8",
    )
    showToast(`${C[coll].singular}のCSVをダウンロードしました`)
  }
  function parseCsv(text) {
    const rows = []
    let row = []
    let cell = ""
    let q = false
    const s = text.replace(/^﻿/, "")
    for (let i = 0; i < s.length; i++) {
      const ch = s[i]
      if (q) {
        if (ch === '"' && s[i + 1] === '"') {
          cell += '"'
          i++
        } else if (ch === '"') q = false
        else cell += ch
      } else if (ch === '"') q = true
      else if (ch === ",") {
        row.push(cell)
        cell = ""
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && s[i + 1] === "\n") i++
        row.push(cell)
        cell = ""
        if (row.some((c) => c !== "")) rows.push(row)
        row = []
      } else cell += ch
    }
    row.push(cell)
    if (row.some((c) => c !== "")) rows.push(row)
    return rows
  }
  async function importCsv(coll, file) {
    const def = C[coll]
    const rows = parseCsv(await file.text())
    if (rows.length < 2) {
      showToast("CSVにデータ行がありません。")
      return
    }
    const header = rows[0].map((h) => h.trim())
    const map = def.fields.map((f) => ({ f, idx: header.indexOf(f.label) }))
    const required = def.fields.filter((f) => f.required)
    if (required.some((f) => header.indexOf(f.label) < 0)) {
      showToast(`必須列（${required.map((f) => f.label).join("・")}）が見つかりません。`)
      return
    }
    let added = 0
    rows.slice(1).forEach((r) => {
      const rec = { ...(def.defaults ? def.defaults(state, H) : {}) }
      map.forEach(({ f, idx }) => {
        if (idx < 0) return
        let v = (r[idx] || "").trim()
        if (f.type === "number") v = Number(v.replace(/,/g, "")) || 0
        if (f.type === "select" && !f.ref) {
          const hit = fieldOptions(f).find((o) => o[1] === v || String(o[0]) === v)
          v = hit ? hit[0] : fieldOptions(f)[0][0]
        }
        rec[f.key] = v
      })
      if (required.some((f) => !rec[f.key])) return
      state.data[coll].push({ id: nextId(coll), ...rec })
      added++
    })
    persistState()
    renderAll()
    showToast(`${def.singular}を${added}件取り込みました`)
  }

  // ----- データ管理タブ -----
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    const collKeys = Object.keys(C)
    panel.innerHTML = `
      ${CFG.settingsCard ? CFG.settingsCard(state) : ""}
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存</h2>
          <p class="card-subtitle">PC版Chrome／Edgeなら、選んだフォルダの <code>${CFG.saveFile}</code> へ変更のたびに自動保存します。非対応ブラウザではブラウザ内保存（localStorage）で動きます。</p>
          <div class="btn-row" style="margin-top:12px;">
            ${
              fsSupported
                ? `<button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存フォルダを選ぶ</button>
                   ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダを再接続</button>` : ""}
                   ${folderConnected ? `<button type="button" class="btn btn-sm" id="data-save-now">今すぐ保存</button>` : ""}
                   ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" id="data-disconnect-folder">連携を解除</button>` : ""}`
                : `<span class="form-hint">このブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>
        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付・Excel対応）</h2>
          <p class="card-subtitle">各台帳をExcelで文字化けしにくいCSVとして書き出します。</p>
          <div class="btn-row" style="margin-top:12px;">
            ${collKeys.map((k) => `<button type="button" class="btn btn-accent btn-sm" data-csv-export="${k}">${esc(C[k].label)}CSV</button>`).join("")}
          </div>
        </div>
        <div class="card">
          <h2 class="card-title">3. CSV取り込み（追加登録）</h2>
          <p class="card-subtitle">Excelで作った一覧（1行目に項目名）を追加登録します。項目名は上のCSV出力と同じ列名にしてください。</p>
          <div class="btn-row" style="margin-top:12px;">
            ${collKeys.map((k) => `<label class="btn btn-sm" for="csv-in-${k}">${esc(C[k].label)}を取込</label><input type="file" id="csv-in-${k}" data-csv-import="${k}" accept=".csv,text/csv" class="hidden" />`).join("")}
          </div>
        </div>
        <div class="card">
          <h2 class="card-title">4. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">全データと設定をまとめてJSONで保存・復元できます。機種変更やブラウザ履歴削除への備えです。</p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>
        <div class="card" style="border-color:#fecaca;background:#fff5f5;grid-column:1 / -1;">
          <h2 class="card-title" style="color:var(--danger);">5. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">サンプルデータを復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。</p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプルを復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>`
    const bind = (id, fn) => {
      const el = document.getElementById(id)
      if (el) el.addEventListener("click", fn)
    }
    bind("data-connect-folder", connectFolder)
    bind("data-reconnect-folder", reconnectFolder)
    bind("data-disconnect-folder", disconnectFolder)
    bind("data-save-now", async () => {
      await persistState()
      showToast("PCフォルダへ最新データを保存しました")
    })
    panel
      .querySelectorAll("[data-csv-export]")
      .forEach((b) =>
        b.addEventListener("click", () => exportCsv(b.getAttribute("data-csv-export"))),
      )
    panel.querySelectorAll("[data-csv-import]").forEach((inp) =>
      inp.addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0]
        if (f) await importCsv(inp.getAttribute("data-csv-import"), f)
        e.target.value = ""
      }),
    )
    bind("btn-export-json", () => {
      downloadFile(
        `${CFG.csvPrefix}-backup-${H.today().replace(/-/g, "")}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました")
    })
    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = normalizeState(JSON.parse(await file.text()))
        if (!parsed) {
          showToast("有効なバックアップJSONではありません。")
        } else if (window.confirm("現在のデータをバックアップ内容で置き換えますか？")) {
          state = parsed
          await persistState()
          renderAll()
          showToast("JSONからデータを復元しました")
        }
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })
    bind("btn-restore-sample", () => {
      if (!window.confirm("現在のデータをサンプルデータで上書き復元しますか？")) return
      const keep = state.activeTab
      state = defaultState()
      state.activeTab = keep
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })
    bind("btn-reset-all", () => {
      if (
        !window.confirm("登録されている全データを0件に初期化しますか？この操作は元に戻せません。")
      )
        return
      Object.keys(C).forEach((k) => (state.data[k] = []))
      persistState()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
    if (CFG.bindSettings) CFG.bindSettings(state, { persist: persistState, renderAll, showToast })
  }

  function switchTab(id) {
    state.activeTab = id
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.toggle("active", b.getAttribute("data-tab") === id))
    document
      .querySelectorAll(".tab-panel")
      .forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${id}`))
    renderAll()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    CFG.tabs.forEach(renderTab)
    renderDataTab()
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.toggle("active", b.getAttribute("data-tab") === state.activeTab))
    document
      .querySelectorAll(".tab-panel")
      .forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${state.activeTab}`))
  }

  // ----- イベント -----
  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (btn) switchTab(btn.getAttribute("data-tab"))
  })
  document.querySelector(".app-main").addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]")
    if (!el) return
    const coll = el.getAttribute("data-coll")
    const id = el.getAttribute("data-id")
    const action = el.getAttribute("data-action")
    if (action === "add") openModal(coll, null)
    else if (action === "edit") openModal(coll, id)
    else if (action === "del") deleteRec(coll, id)
    else if (action === "quick") {
      const rec = findRec(coll, id)
      const q = C[coll].quick(rec, state)[Number(el.getAttribute("data-q"))]
      if (q) openModal(q.coll, null, q.preset)
    } else if (action === "act") {
      const rec = findRec(coll, id)
      const a = (C[coll].actions || []).find((x) => x.id === el.getAttribute("data-act"))
      if (rec && a) {
        const msg = a.run(rec, state, H)
        persistState()
        renderAll()
        if (msg) showToast(msg)
      }
    }
  })
  document.querySelector(".app-main").addEventListener("input", (e) => {
    const id = e.target.getAttribute && e.target.getAttribute("data-search")
    if (!id) return
    const tab = CFG.tabs.find((t) => t.id === id)
    getFilter(tab).q = e.target.value
    renderList(tab)
  })
  document.querySelector(".app-main").addEventListener("change", (e) => {
    const id = e.target.getAttribute && e.target.getAttribute("data-filter")
    if (!id) return
    const tab = CFG.tabs.find((t) => t.id === id)
    getFilter(tab).f = e.target.value
    renderList(tab)
  })
  document.getElementById("modal-root").addEventListener("mousedown", (e) => {
    if (e.target.id === "modal-root") closeModal()
  })
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal()
  })

  renderAll()
  initFolderHandle()
})()
