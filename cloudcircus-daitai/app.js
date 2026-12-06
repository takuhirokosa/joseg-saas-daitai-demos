;(function () {
  "use strict"
  // ===== Cloud CIRCUS（BowNow型MA）代替｜リード・メール配信・商談化ボード 設定 =====
  const STATUS_META = {
    new: { label: "新規", cls: "info" },
    nurture: { label: "育成中", cls: "warning" },
    deal: { label: "商談化", cls: "success" },
    lost: { label: "失注・休眠", cls: "muted" },
  }
  const STAGE_ORDER = ["apo", "first", "proposal", "quote", "won", "lost"]
  const STAGE_META = {
    apo: { label: "アポ調整", cls: "muted" },
    first: { label: "初回商談", cls: "info" },
    proposal: { label: "提案中", cls: "info" },
    quote: { label: "見積提出", cls: "warning" },
    won: { label: "受注", cls: "success" },
    lost: { label: "失注", cls: "danger" },
  }
  const KIND_LABELS = {
    step: "ステップメール",
    segment: "セグメント配信",
    all: "一斉配信",
    trigger: "トリガー配信",
  }
  const SEGMENTS = [
    ["mfg", "製造業"],
    ["estate", "不動産・建設"],
    ["it", "IT・通信"],
    ["service", "小売・サービス"],
    ["other", "その他"],
  ]
  const FORMS = [
    ["doc", "資料請求"],
    ["seminar", "セミナー申込"],
    ["inquiry", "お問い合わせ"],
    ["wp", "ホワイトペーパーDL"],
    ["expo", "展示会名刺"],
  ]

  const leadOptions = (state) => state.data.leads.map((l) => [l.id, `${l.company}（${l.name}）`])
  function leadName(state, id) {
    const l = state.data.leads.find((x) => x.id === id)
    return l ? l.company : "（削除済みのリード）"
  }
  function rates(c) {
    const sent = Number(c.sentCount) || 0
    return {
      open: H.pct(Number(c.openCount) || 0, sent),
      click: H.pct(Number(c.clickCount) || 0, sent),
      cv: H.pct(Number(c.cvCount) || 0, sent),
    }
  }
  function prob(state, stage) {
    return Number(state.settings.prob[stage]) || 0
  }
  function isOpenStage(stage) {
    return stage !== "won" && stage !== "lost"
  }

  const CFG = {
    storageKey: "joseg_cloudcircus_daitai_v1",
    dbName: "cloudcircus-daitai-fs-db",
    saveFile: "cloudcircus-daitai-data.json",
    csvPrefix: "cloudcircus",
    settings: {
      targetOpen: 30,
      targetClick: 3,
      prob: { apo: 10, first: 25, proposal: 50, quote: 70, won: 100, lost: 0 },
    },
    tabs: [
      {
        id: "leads",
        coll: "leads",
        title: "リード（フォーム回答）一覧",
        subtitle:
          "資料請求・セミナー申込・問い合わせなどで集めた見込み客を、育成の段階ごとに管理します。",
        searchPlaceholder: "会社名・氏名・メールで検索",
        filter: {
          label: "段階",
          options: Object.keys(STATUS_META).map((k) => [k, STATUS_META[k].label]),
          match: (r, state, v) => r.status === v,
        },
        kpis: (state, h) => {
          const ls = state.data.leads
          const mk = h.monthKey(0)
          const deal = ls.filter((l) => l.status === "deal").length
          return [
            {
              label: "リード総数",
              value: `${ls.length}件`,
              cls: "primary",
              sub: "フォーム回答の累計",
            },
            {
              label: "今月の新規",
              value: `${ls.filter((l) => (l.createdAt || "").startsWith(mk)).length}件`,
              sub: `${mk.replace("-", "年")}月に登録`,
            },
            {
              label: "育成中",
              value: `${ls.filter((l) => l.status === "nurture").length}件`,
              cls: "warning",
              sub: "メールで温めている途中",
            },
            {
              label: "商談化率",
              value: `${h.pct(deal, ls.length)}%`,
              cls: "success",
              sub: `${deal}件が商談化`,
            },
          ]
        },
        extra: (state) => {
          const segs = SEGMENTS.map((s) => [
            s[1],
            state.data.leads.filter((l) => l.segment === s[0]).length,
          ])
          return `<div class="card"><h2 class="card-title">セグメント別のリード数</h2><p class="card-subtitle">配信先を絞り込むときの目安です（業種タグごとの件数）。</p><div class="grid-3" style="margin:12px 0 0;">${segs
            .filter((s) => s[1] > 0)
            .map(
              (s) =>
                `<div class="vendor-card"><p class="vendor-name">${esc(s[0])}</p><div class="vendor-stat"><span>リード数</span><strong>${s[1]}件</strong></div></div>`,
            )
            .join("")}</div></div>`
        },
      },
      {
        id: "campaigns",
        coll: "campaigns",
        title: "メール配信の実績",
        subtitle: "配信ごとの開封率・クリック率・申込率を自動計算し、目標に届いたかを判定します。",
        searchPlaceholder: "配信名で検索",
        filter: {
          label: "配信タイプ",
          options: Object.keys(KIND_LABELS).map((k) => [k, KIND_LABELS[k]]),
          match: (r, state, v) => r.kind === v,
        },
        kpis: (state) => {
          const cs = state.data.campaigns
          const sent = cs.reduce((s, c) => s + (Number(c.sentCount) || 0), 0)
          const open = cs.reduce((s, c) => s + (Number(c.openCount) || 0), 0)
          const click = cs.reduce((s, c) => s + (Number(c.clickCount) || 0), 0)
          const cv = cs.reduce((s, c) => s + (Number(c.cvCount) || 0), 0)
          return [
            {
              label: "累計配信数",
              value: `${H.num(sent)}通`,
              cls: "primary",
              sub: `${cs.length}本の配信`,
            },
            {
              label: "平均開封率",
              value: `${H.pct(open, sent)}%`,
              cls: H.pct(open, sent) >= state.settings.targetOpen ? "success" : "warning",
              sub: `目標${state.settings.targetOpen}%`,
            },
            {
              label: "平均クリック率",
              value: `${H.pct(click, sent)}%`,
              sub: `目標${state.settings.targetClick}%`,
            },
            {
              label: "申込・DL件数",
              value: `${H.num(cv)}件`,
              cls: "success",
              sub: "メール経由のコンバージョン",
            },
          ]
        },
        extra: (state) => {
          const kinds = Object.keys(KIND_LABELS)
            .map((k) => {
              const cs = state.data.campaigns.filter((c) => c.kind === k)
              const sent = cs.reduce((s, c) => s + (Number(c.sentCount) || 0), 0)
              const open = cs.reduce((s, c) => s + (Number(c.openCount) || 0), 0)
              return { k, n: cs.length, rate: H.pct(open, sent) }
            })
            .filter((x) => x.n > 0)
          if (!kinds.length) return ""
          return `<div class="card"><h2 class="card-title">配信タイプ別の開封率</h2><p class="card-subtitle">どの配信方法が読まれているかを比べます。</p><div class="grid-3" style="margin:12px 0 0;">${kinds
            .map(
              (x) =>
                `<div class="vendor-card"><p class="vendor-name">${esc(KIND_LABELS[x.k])}</p><div class="vendor-stat"><span>配信本数</span><strong>${x.n}本</strong></div><div class="vendor-stat"><span>開封率</span><strong>${x.rate}%</strong></div></div>`,
            )
            .join("")}</div></div>`
        },
      },
      {
        id: "deals",
        coll: "deals",
        title: "商談パイプライン",
        subtitle:
          "リードから生まれた商談を段階ごとに管理し、受注確率から見込み売上を自動計算します。",
        searchPlaceholder: "案件名・会社名・担当で検索",
        filter: {
          label: "ステージ",
          options: STAGE_ORDER.map((k) => [k, STAGE_META[k].label]),
          match: (r, state, v) => r.stage === v,
        },
        kpis: (state, h) => {
          const ds = state.data.deals
          const open = ds.filter((d) => isOpenStage(d.stage))
          const pipeline = open.reduce((s, d) => s + (Number(d.amountYen) || 0), 0)
          const weighted = open.reduce(
            (s, d) => s + (Number(d.amountYen) || 0) * (prob(state, d.stage) / 100),
            0,
          )
          const won = ds.filter((d) => d.stage === "won")
          const lost = ds.filter((d) => d.stage === "lost")
          return [
            {
              label: "商談中の総額",
              value: h.yen(pipeline),
              cls: "primary",
              sub: `${open.length}件が進行中`,
            },
            {
              label: "見込み売上（加重）",
              value: h.yen(weighted),
              cls: "warning",
              sub: "金額×受注確率の合計",
            },
            {
              label: "受注額（累計）",
              value: h.yen(won.reduce((s, d) => s + (Number(d.amountYen) || 0), 0)),
              cls: "success",
              sub: `${won.length}件受注`,
            },
            {
              label: "受注率",
              value: `${h.pct(won.length, won.length + lost.length)}%`,
              sub: "受注÷（受注＋失注）",
            },
          ]
        },
        extra: (state, h) => {
          const cards = STAGE_ORDER.map((st) => {
            const ds = state.data.deals.filter((d) => d.stage === st)
            return `<div class="vendor-card"><p class="vendor-name">${esc(STAGE_META[st].label)}（確率${prob(state, st)}%）</p><div class="vendor-stat"><span>件数</span><strong>${ds.length}件</strong></div><div class="vendor-stat"><span>金額</span><strong>${h.yen(ds.reduce((s, d) => s + (Number(d.amountYen) || 0), 0))}</strong></div></div>`
          }).join("")
          return `<div class="card"><h2 class="card-title">ステージ別の件数と金額</h2><p class="card-subtitle">どの段階で案件が詰まっているかを一目で確認できます。</p><div class="grid-3" style="margin:12px 0 0;">${cards}</div></div>`
        },
      },
    ],
    collections: {
      leads: {
        idPrefix: "cl",
        label: "リード",
        singular: "リード",
        cascade: [{ coll: "deals", refKey: "leadId" }],
        fields: [
          {
            key: "company",
            label: "会社名",
            type: "text",
            required: true,
            placeholder: "例：北斗精機株式会社",
          },
          {
            key: "name",
            label: "氏名",
            type: "text",
            required: true,
            placeholder: "例：山田 太郎",
          },
          {
            key: "email",
            label: "メールアドレス",
            type: "email",
            placeholder: "例：yamada@example.co.jp",
          },
          { key: "form", label: "獲得フォーム", type: "select", options: FORMS },
          { key: "segment", label: "業種セグメント", type: "select", options: SEGMENTS },
          {
            key: "status",
            label: "段階",
            type: "select",
            options: Object.keys(STATUS_META).map((k) => [k, STATUS_META[k].label]),
          },
          { key: "createdAt", label: "登録日", type: "date" },
          {
            key: "memo",
            label: "メモ",
            type: "textarea",
            full: true,
            placeholder: "関心のあるテーマ・導入時期など",
          },
        ],
        defaults: (state, h) => ({
          form: "doc",
          segment: "mfg",
          status: "new",
          createdAt: h.today(),
        }),
        title: (r) => `${r.company}｜${r.name}`,
        search: (r) => `${r.company} ${r.name} ${r.email} ${r.memo}`,
        sort: (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0),
        badges: (r) => {
          const m = STATUS_META[r.status] || STATUS_META.new
          return [{ cls: m.cls, text: m.label }]
        },
        meta: (r, state) => [
          ["獲得フォーム", optionLabel(fieldByKey("leads", "form"), r.form)],
          ["業種", optionLabel(fieldByKey("leads", "segment"), r.segment)],
          ["登録日", r.createdAt || "－"],
          ["メール", r.email || "未登録"],
          ["商談", `${state.data.deals.filter((d) => d.leadId === r.id).length}件`],
        ],
        note: (r) => r.memo,
        actions: [
          {
            id: "next",
            label: "次の段階へ",
            cls: "btn-primary",
            show: (r) => r.status === "new" || r.status === "nurture",
            run: (r) => {
              r.status = r.status === "new" ? "nurture" : "deal"
              return r.status === "deal"
                ? "商談化しました。商談パイプラインに案件を登録しましょう。"
                : "育成中にしました。メール配信で温めていきます。"
            },
          },
        ],
        quick: (r) => [
          {
            label: "商談を登録",
            coll: "deals",
            preset: { leadId: r.id, title: `${r.company} 導入提案` },
          },
        ],
        csvExtra: [],
      },
      campaigns: {
        idPrefix: "mc",
        label: "メール配信",
        singular: "メール配信",
        fields: [
          {
            key: "name",
            label: "配信名",
            type: "text",
            required: true,
            placeholder: "例：展示会フォローメール第1通",
          },
          {
            key: "kind",
            label: "配信タイプ",
            type: "select",
            options: Object.keys(KIND_LABELS).map((k) => [k, KIND_LABELS[k]]),
          },
          {
            key: "segment",
            label: "配信先",
            type: "select",
            options: [["all", "全リード"]].concat(SEGMENTS),
          },
          { key: "sentAt", label: "配信日", type: "date", required: true },
          { key: "sentCount", label: "配信数（通）", type: "number", required: true, min: 1 },
          { key: "openCount", label: "開封数（通）", type: "number" },
          { key: "clickCount", label: "クリック数（件）", type: "number" },
          { key: "cvCount", label: "申込・DL数（件）", type: "number" },
        ],
        defaults: (state, h) => ({
          kind: "segment",
          segment: "all",
          sentAt: h.today(),
          sentCount: 100,
          openCount: 0,
          clickCount: 0,
          cvCount: 0,
        }),
        validate: (v) => {
          if (v.openCount > v.sentCount) return "開封数は配信数以下にしてください。"
          if (v.clickCount > v.openCount) return "クリック数は開封数以下にしてください。"
          return ""
        },
        title: (r) => r.name,
        search: (r) => `${r.name} ${KIND_LABELS[r.kind] || ""}`,
        sort: (a, b) => (a.sentAt < b.sentAt ? 1 : a.sentAt > b.sentAt ? -1 : 0),
        badges: (r, state) => {
          const rt = rates(r)
          const good = rt.open >= state.settings.targetOpen
          return [
            { cls: "info", text: KIND_LABELS[r.kind] || r.kind },
            { cls: good ? "success" : "warning", text: good ? "開封率 目標達成" : "開封率 要改善" },
          ]
        },
        alert: (r, state) => (rates(r).open < state.settings.targetOpen ? "warning" : ""),
        meta: (r) => {
          const rt = rates(r)
          return [
            ["配信日", r.sentAt],
            ["配信先", optionLabel(fieldByKey("campaigns", "segment"), r.segment)],
            ["配信数", `${H.num(r.sentCount)}通`],
            ["開封率", `${rt.open}%`],
            ["クリック率", `${rt.click}%`],
            ["申込率", `${rt.cv}%`],
          ]
        },
        bar: (r, state) => {
          const rt = rates(r)
          return {
            pct: (rt.open / Math.max(1, state.settings.targetOpen * 1.6)) * 100,
            cls: rt.open >= state.settings.targetOpen ? "success" : "warning",
            label: `開封率${rt.open}%（目標${state.settings.targetOpen}%）`,
          }
        },
        csvExtra: [
          { h: "開封率(%)", v: (r) => rates(r).open },
          { h: "クリック率(%)", v: (r) => rates(r).click },
          { h: "申込率(%)", v: (r) => rates(r).cv },
        ],
      },
      deals: {
        idPrefix: "dl",
        label: "商談",
        singular: "商談",
        needs: [{ coll: "leads", message: "先に「リード」を1件以上登録してください。" }],
        fields: [
          {
            key: "title",
            label: "案件名",
            type: "text",
            required: true,
            placeholder: "例：北斗精機 導入提案",
          },
          {
            key: "leadId",
            label: "リード（会社）",
            type: "select",
            ref: true,
            required: true,
            options: leadOptions,
          },
          {
            key: "stage",
            label: "ステージ",
            type: "select",
            options: STAGE_ORDER.map((k) => [k, STAGE_META[k].label]),
          },
          { key: "amountYen", label: "見込み金額（円）", type: "number", min: 0, step: 1000 },
          { key: "closeDate", label: "受注予定日", type: "date" },
          { key: "owner", label: "担当営業", type: "text", placeholder: "例：佐藤" },
          {
            key: "memo",
            label: "メモ",
            type: "textarea",
            full: true,
            placeholder: "決裁者・競合・懸念点など",
          },
        ],
        defaults: (state, h) => ({
          stage: "apo",
          amountYen: 600000,
          closeDate: h.daysAhead(45),
          leadId: state.data.leads[0] ? state.data.leads[0].id : "",
        }),
        title: (r) => r.title,
        search: (r, state) => `${r.title} ${leadName(state, r.leadId)} ${r.owner} ${r.memo}`,
        sort: (a, b) =>
          STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) ||
          (Number(b.amountYen) || 0) - (Number(a.amountYen) || 0),
        badges: (r, state) => {
          const m = STAGE_META[r.stage] || STAGE_META.apo
          return [
            { cls: m.cls, text: m.label },
            { cls: "muted", text: `確率${prob(state, r.stage)}%` },
          ]
        },
        meta: (r, state) => [
          ["会社", leadName(state, r.leadId)],
          ["見込み金額", H.yen(r.amountYen)],
          ["加重見込み", H.yen((Number(r.amountYen) || 0) * (prob(state, r.stage) / 100))],
          ["受注予定日", r.closeDate || "未設定"],
          ["担当", r.owner || "未入力"],
        ],
        bar: (r, state) => ({
          pct: prob(state, r.stage),
          cls: r.stage === "won" ? "success" : r.stage === "lost" ? "danger" : "",
          label: `受注確率${prob(state, r.stage)}%`,
        }),
        note: (r) => r.memo,
        actions: [
          {
            id: "advance",
            label: "ステージを進める",
            cls: "btn-primary",
            show: (r) => ["apo", "first", "proposal", "quote"].includes(r.stage),
            run: (r) => {
              const next = STAGE_ORDER[STAGE_ORDER.indexOf(r.stage) + 1]
              r.stage = next
              return `「${STAGE_META[next].label}」に進めました`
            },
          },
        ],
        csvExtra: [
          { h: "会社名", v: (r, state) => leadName(state, r.leadId) },
          { h: "受注確率(%)", v: (r, state) => prob(state, r.stage) },
          {
            h: "加重見込み額",
            v: (r, state) => Math.round((Number(r.amountYen) || 0) * (prob(state, r.stage) / 100)),
          },
        ],
      },
    },
    settingsCard: (state) => {
      const inp = (id, label, val) =>
        `<div class="form-group"><label class="form-label" for="${id}">${label}</label><input id="${id}" type="number" min="0" max="100" step="1" inputmode="numeric" class="form-input" value="${esc(val)}" /></div>`
      return `<div class="card"><h2 class="card-title">目標値・受注確率の設定</h2><p class="card-subtitle">メールの目標開封率・クリック率と、ステージごとの受注確率を自社の実績に合わせて変更できます。</p><div class="form-grid" style="margin-top:12px;">${inp("st-open", "目標開封率（%）", state.settings.targetOpen)}${inp("st-click", "目標クリック率（%）", state.settings.targetClick)}${inp("st-p-apo", "アポ調整の受注確率（%）", state.settings.prob.apo)}${inp("st-p-first", "初回商談の受注確率（%）", state.settings.prob.first)}${inp("st-p-proposal", "提案中の受注確率（%）", state.settings.prob.proposal)}${inp("st-p-quote", "見積提出の受注確率（%）", state.settings.prob.quote)}</div></div>`
    },
    bindSettings: (state, api) => {
      const map = {
        "st-open": ["targetOpen"],
        "st-click": ["targetClick"],
        "st-p-apo": ["prob", "apo"],
        "st-p-first": ["prob", "first"],
        "st-p-proposal": ["prob", "proposal"],
        "st-p-quote": ["prob", "quote"],
      }
      Object.keys(map).forEach((id) => {
        const el = document.getElementById(id)
        if (!el) return
        el.addEventListener("change", () => {
          const v = Math.min(100, Math.max(0, Number(el.value) || 0))
          if (map[id].length === 1) state.settings[map[id][0]] = v
          else state.settings[map[id][0]][map[id][1]] = v
          api.persist()
          api.renderAll()
          api.showToast("設定を更新しました")
        })
      })
    },
    sample: (h) => {
      const mk = (n, company, name, email, form, segment, status, d, memo) => ({
        id: `cl-${n}`,
        company,
        name,
        email,
        form,
        segment,
        status,
        createdAt: h.daysAgo(d),
        memo,
      })
      const leads = [
        mk(
          1,
          "北斗精機株式会社",
          "山田 太郎",
          "yamada@example.co.jp",
          "doc",
          "mfg",
          "deal",
          40,
          "資料請求後にセミナーも参加。決裁者。",
        ),
        mk(
          2,
          "あおぞら不動産株式会社",
          "鈴木 花子",
          "suzuki@example.co.jp",
          "seminar",
          "estate",
          "nurture",
          26,
          "反響対応を自動化したいとのこと。",
        ),
        mk(
          3,
          "ミナト物流株式会社",
          "高橋 健",
          "takahashi@example.co.jp",
          "wp",
          "service",
          "nurture",
          18,
          "ホワイトペーパー2本ダウンロード。",
        ),
        mk(
          4,
          "ヒカリ食品工業株式会社",
          "伊藤 美咲",
          "ito@example.co.jp",
          "expo",
          "mfg",
          "new",
          9,
          "展示会で名刺交換。",
        ),
        mk(
          5,
          "ツバサ情報システム株式会社",
          "渡辺 誠",
          "watanabe@example.co.jp",
          "inquiry",
          "it",
          "deal",
          33,
          "自社サイトからの問い合わせ。",
        ),
        mk(
          6,
          "ワカバ介護サービス株式会社",
          "小林 優",
          "kobayashi@example.co.jp",
          "doc",
          "service",
          "new",
          4,
          "資料請求のみ。",
        ),
        mk(
          7,
          "さくら建材商事株式会社",
          "加藤 修",
          "kato@example.co.jp",
          "seminar",
          "estate",
          "lost",
          70,
          "予算化が先送りになった。",
        ),
        mk(
          8,
          "大和メンテナンス株式会社",
          "吉田 恵",
          "yoshida@example.co.jp",
          "wp",
          "other",
          "new",
          2,
          "メルマガ経由でダウンロード。",
        ),
      ]
      const campaigns = [
        {
          id: "mc-1",
          name: "資料請求後のお礼（ステップ1通目）",
          kind: "step",
          segment: "all",
          sentAt: h.daysAgo(50),
          sentCount: 420,
          openCount: 189,
          clickCount: 38,
          cvCount: 9,
        },
        {
          id: "mc-2",
          name: "事例紹介メール（製造業向け）",
          kind: "segment",
          segment: "mfg",
          sentAt: h.daysAgo(32),
          sentCount: 180,
          openCount: 63,
          clickCount: 11,
          cvCount: 4,
        },
        {
          id: "mc-3",
          name: "月次ニュースレター 先月号",
          kind: "all",
          segment: "all",
          sentAt: h.daysAgo(21),
          sentCount: 980,
          openCount: 245,
          clickCount: 20,
          cvCount: 5,
        },
        {
          id: "mc-4",
          name: "セミナー申込のリマインド",
          kind: "trigger",
          segment: "estate",
          sentAt: h.daysAgo(14),
          sentCount: 64,
          openCount: 41,
          clickCount: 17,
          cvCount: 12,
        },
        {
          id: "mc-5",
          name: "料金ページ閲覧者へのフォロー",
          kind: "trigger",
          segment: "all",
          sentAt: h.daysAgo(7),
          sentCount: 75,
          openCount: 52,
          clickCount: 21,
          cvCount: 8,
        },
        {
          id: "mc-6",
          name: "月次ニュースレター 今月号",
          kind: "all",
          segment: "all",
          sentAt: h.daysAgo(2),
          sentCount: 1010,
          openCount: 262,
          clickCount: 26,
          cvCount: 6,
        },
      ]
      const dl = (n, title, leadId, stage, amountYen, ahead, owner, memo) => ({
        id: `dl-${n}`,
        title,
        leadId,
        stage,
        amountYen,
        closeDate: h.daysAhead(ahead),
        owner,
        memo,
      })
      const deals = [
        dl(
          1,
          "北斗精機 導入提案",
          "cl-1",
          "quote",
          840000,
          21,
          "佐藤",
          "見積提出済み。来週回答予定。",
        ),
        dl(
          2,
          "ツバサ情報システム 年間契約",
          "cl-5",
          "won",
          1200000,
          -10,
          "田中",
          "先月受注。運用定着を支援中。",
        ),
        dl(
          3,
          "あおぞら不動産 反響対応の自動化",
          "cl-2",
          "proposal",
          600000,
          35,
          "佐藤",
          "競合1社と比較中。",
        ),
        dl(
          4,
          "ミナト物流 試験導入",
          "cl-3",
          "first",
          360000,
          50,
          "田中",
          "情報システム担当と初回面談済み。",
        ),
        dl(
          5,
          "さくら建材商事 提案",
          "cl-7",
          "lost",
          480000,
          -30,
          "佐藤",
          "予算が取れず失注。来期に再アプローチ。",
        ),
      ]
      return { leads, campaigns, deals }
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
