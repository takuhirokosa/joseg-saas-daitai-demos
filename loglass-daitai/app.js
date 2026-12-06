;(() => {
  "use strict"

  const DEMO_CONFIG = {
    id: "loglass-daitai",
    storageKey: "joseg_loglass_daitai_v1",
    fsDbName: "loglass-daitai-fs-db",
    saveFile: "loglass-daitai-data.json",
    tabs: [
      {
        id: "dept",
        icon: "🏢",
        label: "部門別予実",
        title: "部門別の予算消化ボード（年間）",
        subtitle:
          "部門・科目ごとに「通期予算」「ここまでの実績」「着地見込」を並べ、使うペースが速すぎる科目を早めに見つけます。",
        addLabel: "科目を追加",
        recordLabel: "部門別の予算科目",
        searchPlaceholder: "科目名で検索",
        statusLabel: "部門",
        statusField: "dept",
        statuses: {
          sales: { label: "営業部" },
          mkt: { label: "マーケ部" },
          dev: { label: "開発部" },
          cs: { label: "CS部" },
          admin: { label: "管理部" },
        },
        searchKeys: ["account"],
        settingsTitle: "期間の前提",
        settingsNote: "決算を12か月として、何か月目まで終わっているかを入れてください。",
        settings: [{ key: "elapsedMonths", label: "経過月数（1〜12）", default: 9 }],
        fields: [
          {
            key: "dept",
            label: "部門",
            type: "select",
            half: true,
            options: [
              ["sales", "営業部"],
              ["mkt", "マーケ部"],
              ["dev", "開発部"],
              ["cs", "CS部"],
              ["admin", "管理部"],
            ],
          },
          { key: "account", label: "科目名（費用）", type: "text", required: true, half: true },
          { key: "annualBudget", label: "通期予算（円）", type: "number", required: true },
          { key: "ytd", label: "ここまでの実績（円）", type: "number", required: true, half: true },
          { key: "forecast", label: "着地見込（円）", type: "number", required: true, half: true },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          dept: "sales",
          account: "",
          annualBudget: "",
          ytd: "",
          forecast: "",
          notes: "",
        }),
        preview: (v, st) => {
          const b = num(v.annualBudget)
          const pace = paceOf(v, st)
          return `<div class="margin-preview-row"><span>着地見込と予算の差</span><strong>${yen(num(v.forecast) - b)}</strong></div><div class="margin-preview-row"><span>予算の消化率／経過率</span><strong>${b > 0 ? pct((num(v.ytd) / b) * 100, 0) : "-"}／${pct(pace, 0)}</strong></div>`
        },
        sample: () => [
          {
            id: "d-1",
            dept: "sales",
            account: "営業人件費",
            annualBudget: 96000000,
            ytd: 71500000,
            forecast: 95200000,
            notes: "",
          },
          {
            id: "d-2",
            dept: "sales",
            account: "出張・交通費",
            annualBudget: 7200000,
            ytd: 6480000,
            forecast: 8900000,
            notes: "後半に大型出張が集中。見込を上方修正。",
          },
          {
            id: "d-3",
            dept: "mkt",
            account: "広告宣伝費",
            annualBudget: 36000000,
            ytd: 33100000,
            forecast: 44000000,
            notes: "第3四半期の追加出稿で予算を超過ペース。",
          },
          {
            id: "d-4",
            dept: "dev",
            account: "外注開発費",
            annualBudget: 48000000,
            ytd: 34200000,
            forecast: 46500000,
            notes: "",
          },
          {
            id: "d-5",
            dept: "cs",
            account: "サポート委託費",
            annualBudget: 12000000,
            ytd: 8300000,
            forecast: 11200000,
            notes: "問い合わせ件数は想定内。",
          },
          {
            id: "d-6",
            dept: "admin",
            account: "地代家賃・設備費",
            annualBudget: 24000000,
            ytd: 18000000,
            forecast: 24000000,
            notes: "固定費。見込どおり。",
          },
        ],
        rowClass: (r, st) =>
          paceLevel(r, st) === "danger"
            ? "alert-danger"
            : paceLevel(r, st) === "warning"
              ? "alert-warning"
              : "",
        badges: (r, st) => {
          const lv = paceLevel(r, st)
          return [
            badge(deptLabel(r.dept), "badge-info"),
            lv === "danger"
              ? badge("見込が予算超過", "badge-danger")
              : lv === "warning"
                ? badge("消化が速い", "badge-warning")
                : badge("想定内", "badge-success"),
          ]
        },
        cardTitle: (r) => r.account,
        meta: (r) => [
          ["通期予算", yen(r.annualBudget)],
          ["実績累計", yen(r.ytd)],
          ["着地見込", yen(r.forecast)],
          ["見込−予算", yen(num(r.forecast) - num(r.annualBudget))],
        ],
        bar: (r, st) => {
          const b = num(r.annualBudget)
          const p = b > 0 ? (num(r.ytd) / b) * 100 : 0
          const lv = paceLevel(r, st)
          return {
            label: `予算の消化率（期間の経過は${pct(paceOf(r, st), 0)}）`,
            valueText: pct(p, 0),
            pct: p,
            cls: lv === "danger" ? "danger" : lv === "warning" ? "warning" : "success",
          }
        },
        kpis: (st) => {
          const list = st.collections.dept
          const sum = (k) => list.reduce((s, r) => s + num(r[k]), 0)
          const over = list.filter((r) => num(r.forecast) > num(r.annualBudget)).length
          return [
            {
              label: "通期予算（合計）",
              value: yen(sum("annualBudget")),
              cls: "primary",
              sub: `${list.length}科目`,
            },
            {
              label: "実績累計（合計）",
              value: yen(sum("ytd")),
              sub: `期間の${pct(paceOf({}, st), 0)}が経過`,
            },
            {
              label: "着地見込（合計）",
              value: yen(sum("forecast")),
              cls: sum("forecast") > sum("annualBudget") ? "danger" : "success",
              sub: `予算差 ${yen(sum("forecast") - sum("annualBudget"))}`,
            },
            {
              label: "見込が予算超過の科目",
              value: `${over}件`,
              cls: over ? "warning" : "success",
              sub: "",
            },
          ]
        },
        alerts: (st) => {
          const bad = st.collections.dept.filter((r) => paceLevel(r, st) === "danger")
          return bad.length
            ? [
                {
                  cls: "danger",
                  text: `着地見込が予算を超える見込みの科目：${bad.map((r) => `${deptLabel(r.dept)}／${r.account}`).join("、")}。支出の見直しか予算の組み替えを検討してください。`,
                },
              ]
            : []
        },
      },
      {
        id: "scenario",
        icon: "🔮",
        label: "着地見込シナリオ",
        title: "着地見込シミュレーター",
        subtitle:
          "売上の伸び・原価率・人員・追加投資を変えたときの営業利益を、シナリオ別に比べます。",
        addLabel: "シナリオを追加",
        recordLabel: "シナリオ",
        searchPlaceholder: "シナリオ名で検索",
        statusLabel: "種類",
        statusField: "kind",
        statuses: { base: { label: "標準" }, up: { label: "強気" }, down: { label: "慎重" } },
        searchKeys: ["name"],
        settingsTitle: "基準となる前提（年間）",
        settingsNote: "会社の今の姿を入れると、各シナリオの営業利益が自動計算されます。",
        settings: [
          { key: "baseRevenue", label: "基準の年間売上（円）", default: 480000000 },
          { key: "headcount", label: "現在の人員（人）", default: 30 },
          { key: "laborPerHead", label: "1人あたり年間人件費（円）", default: 6200000 },
          { key: "fixedCost", label: "その他の年間固定費（円）", default: 55000000 },
        ],
        fields: [
          { key: "name", label: "シナリオ名", type: "text", required: true },
          {
            key: "kind",
            label: "種類",
            type: "select",
            half: true,
            options: [
              ["base", "標準"],
              ["up", "強気"],
              ["down", "慎重"],
            ],
          },
          { key: "growth", label: "売上の伸び（%）", type: "number", half: true, step: "any" },
          { key: "costRate", label: "原価率（%）", type: "number", half: true, step: "any" },
          { key: "addHead", label: "人員の増減（人）", type: "number", half: true },
          { key: "invest", label: "追加投資額（円）", type: "number" },
          { key: "notes", label: "前提・メモ", type: "textarea" },
        ],
        newRecord: () => ({
          name: "",
          kind: "base",
          growth: 0,
          costRate: 38,
          addHead: 0,
          invest: 0,
          notes: "",
        }),
        preview: (v, st) => {
          const r = simulate(v, st)
          return `<div class="margin-preview-row"><span>売上</span><strong>${yen(r.revenue)}</strong></div><div class="margin-preview-row"><span>営業利益</span><strong>${yen(r.profit)}（${pct(r.margin)}）</strong></div>`
        },
        sample: () => [
          {
            id: "s-1",
            name: "標準：現状維持",
            kind: "base",
            growth: 0,
            costRate: 38,
            addHead: 0,
            invest: 0,
            notes: "今期の延長。人員も投資も変えない。",
          },
          {
            id: "s-2",
            name: "強気：新サービス投入",
            kind: "up",
            growth: 18,
            costRate: 40,
            addHead: 5,
            invest: 30000000,
            notes: "開発と営業を増員。原価率はやや悪化する想定。",
          },
          {
            id: "s-3",
            name: "慎重：大口顧客が1社離脱",
            kind: "down",
            growth: -8,
            costRate: 38,
            addHead: 0,
            invest: 0,
            notes: "売上の1割弱が消えるケース。",
          },
          {
            id: "s-4",
            name: "守り：採用を止めて利益確保",
            kind: "down",
            growth: 3,
            costRate: 37,
            addHead: -3,
            invest: 0,
            notes: "退職の補充をしない場合。",
          },
          {
            id: "s-5",
            name: "最悪：大口2社離脱＋原価高騰",
            kind: "down",
            growth: -20,
            costRate: 42,
            addHead: 0,
            invest: 0,
            notes: "資金手当てを先に決めておくための想定。",
          },
        ],
        rowClass: (r, st) => (simulate(r, st).profit < 0 ? "alert-danger" : ""),
        badges: (r, st) => [
          badge(
            { base: "標準", up: "強気", down: "慎重" }[r.kind] || "",
            r.kind === "up" ? "badge-success" : r.kind === "down" ? "badge-warning" : "badge-info",
          ),
          simulate(r, st).profit < 0
            ? badge("赤字", "badge-danger")
            : badge("黒字", "badge-success"),
        ],
        cardTitle: (r) => r.name,
        meta: (r, st) => {
          const s = simulate(r, st)
          return [
            ["売上", yen(s.revenue)],
            ["原価", yen(s.cost)],
            ["人件費", yen(s.labor)],
            ["営業利益", yen(s.profit)],
          ]
        },
        bar: (r, st) => {
          const s = simulate(r, st)
          return {
            label: "営業利益率",
            valueText: pct(s.margin),
            pct: (Math.max(0, s.margin) / 20) * 100,
            cls: s.margin >= 8 ? "success" : s.margin >= 0 ? "warning" : "danger",
          }
        },
        kpis: (st) => {
          const list = st.collections.scenario
          const profits = list.map((r) => simulate(r, st).profit)
          const base = simulate({ growth: 0, costRate: 38, addHead: 0, invest: 0 }, st)
          return [
            { label: "シナリオ数", value: `${list.length}件`, cls: "primary", sub: "" },
            {
              label: "最高の営業利益",
              value: profits.length ? yen(Math.max(...profits)) : "-",
              cls: "success",
              sub: "",
            },
            {
              label: "最低の営業利益",
              value: profits.length ? yen(Math.min(...profits)) : "-",
              cls: profits.length && Math.min(...profits) < 0 ? "danger" : "warning",
              sub: "",
            },
            {
              label: "参考：現状のまま",
              value: yen(base.profit),
              sub: "原価率38%・増減なしの場合",
            },
          ]
        },
        alerts: (st) => {
          const bad = st.collections.scenario.filter((r) => simulate(r, st).profit < 0)
          return bad.length
            ? [
                {
                  cls: "warning",
                  text: `赤字になるシナリオ：${bad.map((r) => r.name).join("、")}。起きたときの打ち手（コスト削減・資金手当て）を先に決めておくと慌てません。`,
                },
              ]
            : []
        },
      },
      {
        id: "request",
        icon: "📝",
        label: "予算申請・承認",
        title: "予算申請・承認フロー",
        subtitle:
          "部門からの追加予算の申請を一覧にし、承認待ちの滞留と承認済みの合計を管理します。",
        addLabel: "申請を追加",
        recordLabel: "予算申請",
        searchPlaceholder: "件名・申請者で検索",
        statusLabel: "状況",
        statusField: "status",
        statuses: {
          pending: { label: "申請中" },
          approved: { label: "承認" },
          rejected: { label: "差戻し" },
        },
        searchKeys: ["title", "applicant"],
        fields: [
          { key: "title", label: "件名", type: "text", required: true },
          {
            key: "dept",
            label: "部門",
            type: "select",
            half: true,
            options: [
              ["sales", "営業部"],
              ["mkt", "マーケ部"],
              ["dev", "開発部"],
              ["cs", "CS部"],
              ["admin", "管理部"],
            ],
          },
          { key: "applicant", label: "申請者", type: "text", half: true },
          { key: "amount", label: "申請額（円）", type: "number", required: true, half: true },
          { key: "submitted", label: "申請日", type: "date", half: true },
          {
            key: "status",
            label: "状況",
            type: "select",
            options: [
              ["pending", "申請中"],
              ["approved", "承認"],
              ["rejected", "差戻し"],
            ],
          },
          { key: "notes", label: "理由・メモ", type: "textarea" },
        ],
        newRecord: () => ({
          title: "",
          dept: "sales",
          applicant: "",
          amount: "",
          submitted: todayIso(),
          status: "pending",
          notes: "",
        }),
        sample: () => [
          {
            id: "r-1",
            title: "第4四半期の広告追加出稿",
            dept: "mkt",
            applicant: "松本",
            amount: 6000000,
            submitted: dateOff(-7),
            status: "pending",
            notes: "問い合わせ獲得単価が悪化しているため、媒体の入れ替えとセットで申請。",
          },
          {
            id: "r-2",
            title: "開発メンバー2名の増員",
            dept: "dev",
            applicant: "岡田",
            amount: 12400000,
            submitted: dateOff(-2),
            status: "pending",
            notes: "新サービスの立ち上げに必要。年間の人件費ベース。",
          },
          {
            id: "r-3",
            title: "営業支援ツールの入れ替え",
            dept: "sales",
            applicant: "井上",
            amount: 1800000,
            submitted: dateOff(-20),
            status: "approved",
            notes: "旧ツールの契約満了に合わせて切替。",
          },
          {
            id: "r-4",
            title: "オフィスの会議室拡張",
            dept: "admin",
            applicant: "山口",
            amount: 4500000,
            submitted: dateOff(-15),
            status: "rejected",
            notes: "来期の移転計画と合わせて再検討。",
          },
        ],
        rowClass: (r) => (stalePending(r) ? "alert-warning" : ""),
        badges: (r) => [
          badge(deptLabel(r.dept), "badge-info"),
          r.status === "approved"
            ? badge("承認", "badge-success")
            : r.status === "rejected"
              ? badge("差戻し", "badge-danger")
              : stalePending(r)
                ? badge("承認待ちが長い", "badge-warning")
                : badge("申請中", "badge-muted"),
        ],
        cardTitle: (r) => r.title,
        meta: (r) => [
          ["申請額", yen(r.amount)],
          ["申請者", esc(r.applicant || "-")],
          ["申請日", esc(r.submitted || "-")],
        ],
        kpis: (st) => {
          const list = st.collections.request
          const pend = list.filter((r) => r.status === "pending")
          return [
            {
              label: "承認待ち",
              value: `${pend.length}件`,
              cls: "warning",
              sub: yen(pend.reduce((s, r) => s + num(r.amount), 0)),
            },
            {
              label: "承認済みの合計",
              value: yen(
                list.filter((r) => r.status === "approved").reduce((s, r) => s + num(r.amount), 0),
              ),
              cls: "success",
              sub: "",
            },
            {
              label: "差戻し",
              value: `${list.filter((r) => r.status === "rejected").length}件`,
              sub: "",
            },
            {
              label: "5日以上の滞留",
              value: `${list.filter(stalePending).length}件`,
              cls: list.some(stalePending) ? "danger" : "success",
              sub: "承認待ちのまま",
            },
          ]
        },
        alerts: (st) => {
          const n = st.collections.request.filter(stalePending).length
          return n
            ? [
                {
                  cls: "warning",
                  text: `申請から5日以上たっても承認待ちの案件が${n}件あります。判断を急ぐか、差戻しの理由を返してください。`,
                },
              ]
            : []
        },
      },
    ],
  }

  function deptLabel(k) {
    return (
      { sales: "営業部", mkt: "マーケ部", dev: "開発部", cs: "CS部", admin: "管理部" }[k] || k || ""
    )
  }

  function paceOf(r, st) {
    const m = Math.min(12, Math.max(0, num(st.settings.elapsedMonths)))
    return (m / 12) * 100
  }

  function paceLevel(r, st) {
    const b = num(r.annualBudget)
    if (b <= 0) return "ok"
    if (num(r.forecast) > b) return "danger"
    const used = (num(r.ytd) / b) * 100
    return used > paceOf(r, st) + 10 ? "warning" : "ok"
  }

  function simulate(r, st) {
    const base = num(st.settings.baseRevenue)
    const revenue = base * (1 + num(r.growth) / 100)
    const cost = revenue * (num(r.costRate) / 100)
    const labor = (num(st.settings.headcount) + num(r.addHead)) * num(st.settings.laborPerHead)
    const profit = revenue - cost - labor - num(st.settings.fixedCost) - num(r.invest)
    return { revenue, cost, labor, profit, margin: revenue > 0 ? (profit / revenue) * 100 : 0 }
  }

  function stalePending(r) {
    return r.status === "pending" && r.submitted && daysBetween(r.submitted, todayIso()) >= 5
  }

  // ===== 共通エンジン（設定 DEMO_CONFIG に従い4タブ構成の体験版を動かす） =====
  const CFG = DEMO_CONFIG
  const TABS = CFG.tabs

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function isoOf(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function dateOff(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return isoOf(d)
  }

  function todayIso() {
    return isoOf(new Date())
  }

  function daysBetween(fromIso, toIso) {
    const a = new Date(`${fromIso}T00:00:00`)
    const b = new Date(`${toIso}T00:00:00`)
    return Math.round((b - a) / 86400000)
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function num(v) {
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
  }

  function yen(amount) {
    return `${Math.round(num(amount)).toLocaleString("ja-JP")}円`
  }

  function pct(value, digits) {
    return `${num(value).toFixed(digits == null ? 1 : digits)}%`
  }

  function badge(text, cls) {
    return { text, cls: cls || "badge-muted" }
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  }

  function createDefaultState() {
    const collections = {}
    TABS.forEach((t) => {
      collections[t.id] = t.sample()
    })
    const settings = {}
    TABS.forEach((t) => {
      ;(t.settings || []).forEach((s) => {
        settings[s.key] = s.default
      })
    })
    return { version: 1, collections, settings }
  }

  function normalizeState(parsed) {
    const base = createDefaultState()
    if (!parsed || typeof parsed !== "object" || !parsed.collections) return null
    TABS.forEach((t) => {
      if (Array.isArray(parsed.collections[t.id])) base.collections[t.id] = parsed.collections[t.id]
    })
    base.settings = { ...base.settings, ...(parsed.settings || {}) }
    return base
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(CFG.storageKey)
      if (!raw) return createDefaultState()
      return normalizeState(JSON.parse(raw)) || createDefaultState()
    } catch {
      return createDefaultState()
    }
  }

  let state = loadState()
  const ui = { activeTab: TABS[0].id, query: {}, status: {} }
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null
  let toastTimer = null

  // ----- IndexedDB（フォルダハンドル保存） -----
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(CFG.fsDbName, 1)
      req.onupgradeneeded = () => req.result.createObjectStore("handles")
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToDb(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite")
      tx.objectStore("handles").put(handle, "directoryHandle")
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const req = db
        .transaction("handles", "readonly")
        .objectStore("handles")
        .get("directoryHandle")
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function deleteHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite")
      tx.objectStore("handles").delete("directoryHandle")
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fh = await dirHandle.getFileHandle(CFG.saveFile, { create: true })
    const w = await fh.createWritable()
    await w.write(JSON.stringify(state, null, 2))
    await w.close()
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
          // まだ保存ファイルが無い場合は何もしない
        }
      } else {
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
    }
    renderStorageBar()
  }

  // ----- 共通UI部品 -----
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 500)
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
    let actions = `<span class="storage-note">※フォルダ自動保存はPC版Chrome／Edge対応</span>`
    if (fsSupported) {
      if (folderConnected) {
        actions = `<button type="button" class="btn btn-sm" data-action="folder-disconnect">フォルダ連携を解除</button>`
      } else if (folderNeedsReconnect) {
        actions = `<button type="button" class="btn btn-sm btn-warning" data-action="folder-reconnect">フォルダを再接続</button>
          <button type="button" class="btn btn-sm" data-action="folder-disconnect">解除</button>`
      } else {
        actions = `<button type="button" class="btn btn-sm btn-primary" data-action="folder-connect">PCフォルダ自動保存を設定</button>`
      }
    }
    bar.innerHTML = `<div class="storage-bar-inner"><div class="storage-status"><span class="${dot}"></span><span>${text}</span></div><div class="btn-row">${actions}</div></div>`
  }

  // ----- フォーム生成 -----
  function optionList(field, rec) {
    const raw =
      typeof field.options === "function" ? field.options(state, rec) : field.options || []
    return raw.map((o) => (Array.isArray(o) ? o : [o, o]))
  }

  function fieldHtml(field, rec) {
    const val = rec[field.key] == null ? "" : rec[field.key]
    const id = `f-${field.key}`
    const label = `<label class="form-label" for="${id}">${esc(field.label)}${field.required ? " *" : ""}</label>`
    const hint = field.hint ? `<div class="form-hint">${esc(field.hint)}</div>` : ""
    let control = ""
    if (field.type === "select") {
      control = `<select class="form-select" id="${id}" data-field="${field.key}">${optionList(
        field,
        rec,
      )
        .map(
          ([v, l]) =>
            `<option value="${esc(v)}"${String(v) === String(val) ? " selected" : ""}>${esc(l)}</option>`,
        )
        .join("")}</select>`
    } else if (field.type === "textarea") {
      control = `<textarea class="form-textarea" id="${id}" data-field="${field.key}">${esc(val)}</textarea>`
    } else {
      const type = field.type === "number" ? "number" : field.type === "date" ? "date" : "text"
      const extra = field.type === "number" ? ` inputmode="decimal" step="${field.step || 1}"` : ""
      control = `<input class="form-input" id="${id}" data-field="${field.key}" type="${type}" value="${esc(val)}"${extra} />`
    }
    return `<div class="form-group">${label}${control}${hint}</div>`
  }

  function formFieldsHtml(fields, rec) {
    let html = ""
    let i = 0
    while (i < fields.length) {
      const f = fields[i]
      const next = fields[i + 1]
      if (f.half && next && next.half) {
        html += `<div class="form-row">${fieldHtml(f, rec)}${fieldHtml(next, rec)}</div>`
        i += 2
      } else {
        html += fieldHtml(f, rec)
        i += 1
      }
    }
    return html
  }

  function readForm(tab, root, base) {
    const rec = { ...base }
    tab.fields.forEach((f) => {
      const el = root.querySelector(`[data-field="${f.key}"]`)
      if (!el) return
      rec[f.key] = f.type === "number" ? (el.value === "" ? "" : num(el.value)) : el.value.trim()
    })
    return rec
  }

  function getTab(id) {
    return TABS.find((t) => t.id === id)
  }

  // ----- モーダル -----
  let modalCtx = null

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
    modalCtx = null
  }

  function openModal(tabId, recordId) {
    const tab = getTab(tabId)
    const list = state.collections[tabId]
    const existing = recordId ? list.find((r) => r.id === recordId) : null
    const rec = existing ? { ...existing } : { id: uid(tabId), ...tab.newRecord() }
    modalCtx = { tab, rec, isNew: !existing }
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${existing ? "編集" : "新規登録"}｜${esc(tab.recordLabel)}</h3>
          <button type="button" class="modal-close" data-action="modal-close" aria-label="閉じる">×</button>
        </div>
        <div id="modal-form">${formFieldsHtml(tab.fields, rec)}</div>
        ${tab.preview ? `<div id="modal-preview" class="margin-preview"></div>` : ""}
        <div class="btn-row" style="justify-content:flex-end;margin-top:6px;">
          <button type="button" class="btn" data-action="modal-close">キャンセル</button>
          <button type="button" class="btn btn-primary" data-action="modal-save">保存する</button>
        </div>
      </div>`
    updatePreview()
  }

  function updatePreview() {
    if (!modalCtx || !modalCtx.tab.preview) return
    const box = document.getElementById("modal-preview")
    if (!box) return
    const vals = readForm(modalCtx.tab, document.getElementById("modal-form"), modalCtx.rec)
    box.innerHTML = modalCtx.tab.preview(vals, state)
  }

  function saveModal() {
    const { tab, rec, isNew } = modalCtx
    const vals = readForm(tab, document.getElementById("modal-form"), rec)
    for (const f of tab.fields) {
      if (f.required && (vals[f.key] === "" || vals[f.key] == null)) {
        showToast(`「${f.label}」を入力してください`)
        return
      }
    }
    const list = state.collections[tab.id]
    if (isNew) list.unshift(vals)
    else {
      const idx = list.findIndex((r) => r.id === vals.id)
      if (idx >= 0) list[idx] = vals
    }
    closeModal()
    persistState()
    renderAll()
    showToast("保存しました")
  }

  // ----- タブ描画 -----
  function filterRecords(tab) {
    const q = (ui.query[tab.id] || "").trim().toLowerCase()
    const st = ui.status[tab.id] || "all"
    return state.collections[tab.id].filter((r) => {
      if (st !== "all" && String(r[tab.statusField]) !== st) return false
      if (!q) return true
      return tab.searchKeys.some((k) =>
        String(r[k] == null ? "" : r[k])
          .toLowerCase()
          .includes(q),
      )
    })
  }

  function renderRecord(tab, r) {
    const badges = (tab.badges ? tab.badges(r, state) : [])
      .map((b) => `<span class="badge ${b.cls}">${esc(b.text)}</span>`)
      .join("")
    const meta = (tab.meta ? tab.meta(r, state) : [])
      .map(([l, v]) => `<span>${esc(l)}：<strong>${v}</strong></span>`)
      .join("")
    const bar = tab.bar ? tab.bar(r, state) : null
    const barHtml = bar
      ? `<div><div class="bar-label"><span>${esc(bar.label)}</span><span>${esc(bar.valueText)}</span></div><div class="bar-track"><div class="bar-fill ${bar.cls || ""}" style="width:${Math.max(0, Math.min(100, bar.pct))}%"></div></div></div>`
      : ""
    const notes = r[tab.notesKey || "notes"]
    const rowCls = tab.rowClass ? tab.rowClass(r, state) : ""
    return `<div class="record-item ${rowCls}">
      <div class="record-top">
        <div class="record-title-wrap"><h3 class="record-name">${esc(tab.cardTitle(r, state))}</h3>${badges}</div>
        <div class="record-actions">
          <button type="button" class="btn btn-sm" data-action="edit" data-tab="${tab.id}" data-id="${esc(r.id)}">編集</button>
          <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-tab="${tab.id}" data-id="${esc(r.id)}">削除</button>
        </div>
      </div>
      <div class="record-meta">${meta}</div>
      ${barHtml}
      ${notes ? `<p class="record-notes">${esc(notes)}</p>` : ""}
    </div>`
  }

  function renderDynamic(tab) {
    const box = document.getElementById(`dyn-${tab.id}`)
    if (!box) return
    const kpis = tab
      .kpis(state)
      .map(
        (k) =>
          `<div class="kpi-card"><div class="kpi-label">${esc(k.label)}</div><div class="kpi-value ${k.cls || ""}">${esc(k.value)}</div><div class="kpi-sub">${esc(k.sub || "")}</div></div>`,
      )
      .join("")
    const alerts = (tab.alerts ? tab.alerts(state) : [])
      .map((a) => `<div class="alert-box ${a.cls}">${esc(a.text)}</div>`)
      .join("")
    const extra = tab.extra ? tab.extra(state) : ""
    const records = filterRecords(tab)
    if (tab.sort) records.sort(tab.sort)
    const listHtml = records.length
      ? `<div class="record-list">${records.map((r) => renderRecord(tab, r)).join("")}</div>`
      : `<div class="empty-state"><h3>該当するデータがありません</h3><p>検索条件を変えるか、「＋ ${esc(tab.addLabel)}」から登録してください。</p></div>`
    box.innerHTML = `<div class="kpi-grid">${kpis}</div>${alerts}${extra}${listHtml}`
  }

  function renderTab(tab) {
    const section = document.getElementById(`tab-${tab.id}`)
    const statusOptions = [`<option value="all">すべての${esc(tab.statusLabel)}</option>`]
      .concat(
        Object.entries(tab.statuses).map(
          ([k, m]) =>
            `<option value="${esc(k)}"${(ui.status[tab.id] || "all") === k ? " selected" : ""}>${esc(m.label)}</option>`,
        ),
      )
      .join("")
    const settings = (tab.settings || []).length
      ? `<div class="card"><div class="card-header"><div><h2 class="card-title">${esc(tab.settingsTitle || "前提条件")}</h2><p class="card-subtitle">${esc(tab.settingsNote || "数値を変えると下の計算結果へすぐ反映されます。")}</p></div></div><div class="settings-grid">${tab.settings
          .map(
            (s) =>
              `<div class="form-group"><label class="form-label" for="s-${s.key}">${esc(s.label)}</label><input class="form-input" id="s-${s.key}" data-setting="${s.key}" type="number" inputmode="decimal" step="${s.step || 1}" value="${esc(state.settings[s.key])}" /></div>`,
          )
          .join("")}</div></div>`
      : ""
    section.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">${esc(tab.title)}</h2><p class="card-subtitle">${esc(tab.subtitle)}</p></div>
          <button type="button" class="btn btn-primary" data-action="add" data-tab="${tab.id}">＋ ${esc(tab.addLabel)}</button>
        </div>
        <div class="filter-bar">
          <input class="form-input" type="search" placeholder="${esc(tab.searchPlaceholder)}" value="${esc(ui.query[tab.id] || "")}" data-search="${tab.id}" aria-label="検索" />
          <select class="form-select" data-statusfilter="${tab.id}" aria-label="絞り込み">${statusOptions}</select>
        </div>
      </div>
      ${settings}
      <div id="dyn-${tab.id}"></div>`
    renderDynamic(tab)
  }

  // ----- データ管理タブ -----
  function renderDataTab() {
    const section = document.getElementById("tab-data")
    const rows = TABS.map((t) => {
      const n = state.collections[t.id].length
      return `<div class="data-row"><div><strong>${esc(t.icon)} ${esc(t.label)}</strong><div class="form-hint">${n}件</div></div><div class="btn-row"><button type="button" class="btn btn-sm" data-action="csv-export" data-tab="${t.id}">CSV出力</button><button type="button" class="btn btn-sm" data-action="csv-import" data-tab="${t.id}">CSV取込</button></div></div>`
    }).join("")
    section.innerHTML = `
      <div class="card">
        <div class="card-header"><div><h2 class="card-title">保存先とバックアップ</h2><p class="card-subtitle">入力データはこのブラウザ内（またはPC版Chrome／Edgeで選んだフォルダ）だけに保存され、外部へ送信されません。</p></div></div>
        <div class="alert-box info">ブラウザの履歴やサイトデータを消すと、ブラウザ内の保存データも消えます。大切な場合は、下の「PCフォルダ自動保存」か「JSONバックアップ」を使ってください。</div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" data-action="json-export">JSONバックアップを出力</button>
          <button type="button" class="btn" data-action="json-import">JSONバックアップから復元</button>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><div><h2 class="card-title">Excel対応CSV（UTF-8・BOM付き）</h2><p class="card-subtitle">見出し行付きで出力します。取込時は同じ見出しのCSVを選んでください（取込は現在のデータを置き換えます）。</p></div></div>
        <div class="data-rows">${rows}</div>
      </div>
      <div class="card">
        <div class="card-header"><div><h2 class="card-title">サンプルデータと初期化</h2><p class="card-subtitle">どちらも実行前に確認が出ます。</p></div></div>
        <div class="btn-row">
          <button type="button" class="btn btn-warning" data-action="reset-sample">サンプルデータを再投入</button>
          <button type="button" class="btn btn-danger" data-action="reset-all">すべて空にして初期化</button>
        </div>
      </div>
      <input type="file" id="file-json" accept="application/json,.json" class="hidden" />
      <input type="file" id="file-csv" accept=".csv,text/csv" class="hidden" />`
  }

  // ----- CSV -----
  function csvCell(v) {
    const s = String(v == null ? "" : v)
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  function exportCsv(tab) {
    const header = tab.fields.map((f) => csvCell(f.label)).join(",")
    const lines = state.collections[tab.id].map((r) =>
      tab.fields
        .map((f) => {
          if (f.type === "select" && Array.isArray(f.options)) {
            const hit = optionList(f, r).find(([v]) => String(v) === String(r[f.key]))
            return csvCell(hit ? hit[1] : r[f.key])
          }
          return csvCell(r[f.key])
        })
        .join(","),
    )
    downloadFile(
      `${CFG.id}-${tab.id}-${todayIso()}.csv`,
      `﻿${[header, ...lines].join("\r\n")}`,
      "text/csv;charset=utf-8",
    )
    showToast(`${tab.label}をCSV出力しました`)
  }

  function parseCsv(text) {
    const rows = []
    let row = []
    let cell = ""
    let inQ = false
    const src = text.replace(/^﻿/, "")
    for (let i = 0; i < src.length; i++) {
      const c = src[i]
      if (inQ) {
        if (c === '"' && src[i + 1] === '"') {
          cell += '"'
          i++
        } else if (c === '"') inQ = false
        else cell += c
      } else if (c === '"') inQ = true
      else if (c === ",") {
        row.push(cell)
        cell = ""
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && src[i + 1] === "\n") i++
        row.push(cell)
        rows.push(row)
        row = []
        cell = ""
      } else cell += c
    }
    if (cell !== "" || row.length) {
      row.push(cell)
      rows.push(row)
    }
    return rows.filter((r) => r.some((x) => x !== ""))
  }

  function importCsv(tab, text) {
    const rows = parseCsv(text)
    if (rows.length < 2) {
      showToast("CSVにデータ行がありません")
      return
    }
    const head = rows[0].map((h) => h.trim())
    const idx = tab.fields.map((f) => head.indexOf(f.label))
    if (idx.every((i) => i < 0)) {
      showToast("見出し行がこのタブのCSVと一致しません")
      return
    }
    const out = rows.slice(1).map((cells) => {
      const rec = { id: uid(tab.id), ...tab.newRecord() }
      tab.fields.forEach((f, k) => {
        if (idx[k] < 0) return
        let v = (cells[idx[k]] || "").trim()
        if (f.type === "number") v = v === "" ? "" : num(v)
        else if (f.type === "select" && Array.isArray(f.options)) {
          const hit = optionList(f, rec).find(([val, lab]) => lab === v || String(val) === v)
          v = hit ? hit[0] : rec[f.key]
        }
        rec[f.key] = v
      })
      return rec
    })
    if (!window.confirm(`${tab.label}を CSVの${out.length}件で置き換えます。よろしいですか？`))
      return
    state.collections[tab.id] = out
    persistState()
    renderAll()
    showToast(`${out.length}件を取り込みました`)
  }

  let csvTarget = null

  // ----- 画面全体 -----
  function switchTab(id) {
    ui.activeTab = id
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.toggle("active", b.dataset.tab === id))
    document
      .querySelectorAll(".tab-panel")
      .forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${id}`))
  }

  function renderAll() {
    TABS.forEach(renderTab)
    renderDataTab()
    switchTab(ui.activeTab)
  }

  // ----- イベント -----
  document.addEventListener("click", async (e) => {
    const tabBtn = e.target.closest(".tab-btn")
    if (tabBtn) {
      switchTab(tabBtn.dataset.tab)
      return
    }
    const el = e.target.closest("[data-action]")
    if (!el) {
      if (e.target.id === "modal-root") closeModal()
      return
    }
    const action = el.dataset.action
    const tabId = el.dataset.tab
    if (action === "add") openModal(tabId, null)
    else if (action === "edit") openModal(tabId, el.dataset.id)
    else if (action === "delete") {
      if (!window.confirm("このデータを削除します。よろしいですか？")) return
      state.collections[tabId] = state.collections[tabId].filter((r) => r.id !== el.dataset.id)
      persistState()
      renderAll()
      showToast("削除しました")
    } else if (action === "modal-close") closeModal()
    else if (action === "modal-save") saveModal()
    else if (action === "folder-connect") connectFolder()
    else if (action === "folder-reconnect") reconnectFolder()
    else if (action === "folder-disconnect") disconnectFolder()
    else if (action === "json-export") {
      downloadFile(
        `${CFG.id}-backup-${todayIso()}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを出力しました")
    } else if (action === "json-import") document.getElementById("file-json").click()
    else if (action === "csv-export") exportCsv(getTab(tabId))
    else if (action === "csv-import") {
      csvTarget = tabId
      document.getElementById("file-csv").click()
    } else if (action === "reset-sample") {
      if (!window.confirm("現在のデータをサンプルデータで置き換えます。よろしいですか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    } else if (action === "reset-all") {
      if (!window.confirm("すべてのデータを削除して空にします。元に戻せません。よろしいですか？"))
        return
      TABS.forEach((t) => {
        state.collections[t.id] = []
      })
      persistState()
      renderAll()
      showToast("すべて初期化しました")
    }
  })

  document.addEventListener("input", (e) => {
    const t = e.target
    if (t.dataset.search) {
      ui.query[t.dataset.search] = t.value
      renderDynamic(getTab(t.dataset.search))
    } else if (t.dataset.setting) {
      state.settings[t.dataset.setting] = t.value === "" ? 0 : num(t.value)
      persistState()
      TABS.forEach(renderDynamic)
    } else if (modalCtx && t.closest("#modal-form")) {
      updatePreview()
    }
  })

  document.addEventListener("change", async (e) => {
    const t = e.target
    if (t.dataset.statusfilter) {
      ui.status[t.dataset.statusfilter] = t.value
      renderDynamic(getTab(t.dataset.statusfilter))
    } else if (t.id === "file-json" && t.files[0]) {
      try {
        const parsed = normalizeState(JSON.parse(await t.files[0].text()))
        if (!parsed) throw new Error("bad")
        if (!window.confirm("現在のデータをバックアップの内容で置き換えます。よろしいですか？"))
          return
        state = parsed
        persistState()
        renderAll()
        showToast("バックアップから復元しました")
      } catch {
        showToast("JSONの形式が正しくありません")
      }
      t.value = ""
    } else if (t.id === "file-csv" && t.files[0]) {
      const tab = getTab(csvTarget)
      if (tab) importCsv(tab, await t.files[0].text())
      t.value = ""
    }
  })

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalCtx) closeModal()
  })

  // ----- 起動 -----
  const hashTab = (location.hash.match(/tab=([a-z0-9]+)/) || [])[1]
  if (hashTab === "data" || TABS.some((t) => t.id === hashTab)) ui.activeTab = hashTab
  renderAll()
  renderStorageBar()
  initFolderHandle()
})()
