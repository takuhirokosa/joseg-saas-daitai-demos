;(() => {
  "use strict"

  const DEMO_CONFIG = {
    id: "teamspirit-daitai",
    storageKey: "joseg_teamspirit_daitai_v1",
    fsDbName: "teamspirit-daitai-fs-db",
    saveFile: "teamspirit-daitai-data.json",
    tabs: [
      {
        id: "attendance",
        icon: "⏱️",
        label: "勤怠・残業",
        title: "月次の勤怠・残業ボード",
        subtitle:
          "メンバーごとの時間外労働と有休取得を一覧にし、働きすぎと取得不足を月の途中で見つけます。",
        addLabel: "メンバーを追加",
        recordLabel: "勤怠（月次）",
        searchPlaceholder: "氏名で検索",
        statusLabel: "部署",
        statusField: "dept",
        statuses: {
          dev: { label: "開発" },
          sales: { label: "営業" },
          cs: { label: "CS" },
          admin: { label: "管理" },
        },
        searchKeys: ["name"],
        settingsTitle: "社内の注意ライン（目安）",
        settingsNote:
          "法令の判定そのものではなく、社内で早めに声をかけるための目安です。36協定の上限や特別条項は社労士・顧問に確認してください。",
        settings: [
          { key: "warnLine", label: "注意ライン：時間外＋休日労働（時間／月）", default: 45 },
          { key: "dangerLine", label: "警戒ライン：時間外＋休日労働（時間／月）", default: 80 },
        ],
        fields: [
          { key: "name", label: "氏名", type: "text", required: true, half: true },
          {
            key: "dept",
            label: "部署",
            type: "select",
            half: true,
            options: [
              ["dev", "開発"],
              ["sales", "営業"],
              ["cs", "CS"],
              ["admin", "管理"],
            ],
          },
          { key: "workDays", label: "出勤日数（日）", type: "number", half: true },
          {
            key: "totalHours",
            label: "総労働時間（時間）",
            type: "number",
            half: true,
            step: "any",
          },
          { key: "overtime", label: "時間外労働（時間）", type: "number", half: true, step: "any" },
          {
            key: "holidayWork",
            label: "休日労働（時間）",
            type: "number",
            half: true,
            step: "any",
          },
          { key: "paidLeave", label: "今年度の有休取得日数（日）", type: "number", step: "any" },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          name: "",
          dept: "dev",
          workDays: 20,
          totalHours: 160,
          overtime: 0,
          holidayWork: 0,
          paidLeave: 0,
          notes: "",
        }),
        preview: (v, st) => {
          const t = num(v.overtime) + num(v.holidayWork)
          return `<div class="margin-preview-row"><span>時間外＋休日労働</span><strong>${t}時間</strong></div><div class="margin-preview-row"><span>判定</span><strong>${levelText(t, st)}</strong></div>`
        },
        sample: () => [
          {
            id: "a-1",
            name: "青木 智也",
            dept: "dev",
            workDays: 22,
            totalHours: 214,
            overtime: 52,
            holidayWork: 6,
            paidLeave: 3,
            notes: "リリース前で残業が増加。来週は調整予定。",
          },
          {
            id: "a-2",
            name: "石田 真由",
            dept: "sales",
            workDays: 21,
            totalHours: 178,
            overtime: 18,
            holidayWork: 0,
            paidLeave: 8,
            notes: "",
          },
          {
            id: "a-3",
            name: "内田 健",
            dept: "cs",
            workDays: 20,
            totalHours: 168,
            overtime: 8,
            holidayWork: 0,
            paidLeave: 2,
            notes: "有休の取得が少ない。声かけが必要。",
          },
          {
            id: "a-4",
            name: "遠藤 彩",
            dept: "dev",
            workDays: 22,
            totalHours: 238,
            overtime: 71,
            holidayWork: 12,
            paidLeave: 1,
            notes: "障害対応が続いた。上長と面談する。",
          },
          {
            id: "a-5",
            name: "大野 拓海",
            dept: "admin",
            workDays: 21,
            totalHours: 170,
            overtime: 10,
            holidayWork: 0,
            paidLeave: 6,
            notes: "月末の決算作業で一時的に増加。",
          },
        ],
        rowClass: (r, st) =>
          levelOf(r, st) === "danger"
            ? "alert-danger"
            : levelOf(r, st) === "warning"
              ? "alert-warning"
              : "",
        badges: (r, st) => {
          const lv = levelOf(r, st)
          const list = [
            badge(
              lv === "danger" ? "警戒ライン超" : lv === "warning" ? "注意ライン超" : "範囲内",
              lv === "danger"
                ? "badge-danger"
                : lv === "warning"
                  ? "badge-warning"
                  : "badge-success",
            ),
          ]
          if (num(r.paidLeave) < 5) list.push(badge("有休5日未満", "badge-muted"))
          return list
        },
        cardTitle: (r) =>
          `${r.name}（${{ dev: "開発", sales: "営業", cs: "CS", admin: "管理" }[r.dept] || ""}）`,
        meta: (r) => [
          ["出勤", `${esc(r.workDays)}日`],
          ["総労働", `${esc(r.totalHours)}時間`],
          ["時間外", `${esc(r.overtime)}時間`],
          ["休日労働", `${esc(r.holidayWork)}時間`],
          ["有休取得", `${esc(r.paidLeave)}日`],
        ],
        bar: (r, st) => {
          const t = num(r.overtime) + num(r.holidayWork)
          const lv = levelOf(r, st)
          return {
            label: `時間外＋休日労働（警戒ライン${st.settings.dangerLine}時間まで）`,
            valueText: `${t}時間`,
            pct: (t / Math.max(1, num(st.settings.dangerLine))) * 100,
            cls: lv === "danger" ? "danger" : lv === "warning" ? "warning" : "success",
          }
        },
        kpis: (st) => {
          const list = st.collections.attendance
          const total = list.reduce((s, r) => s + num(r.overtime) + num(r.holidayWork), 0)
          const warn = list.filter((r) => levelOf(r, st) !== "ok").length
          const low = list.filter((r) => num(r.paidLeave) < 5).length
          return [
            {
              label: "時間外＋休日の合計",
              value: `${total}時間`,
              cls: "primary",
              sub: `平均 ${list.length ? (total / list.length).toFixed(1) : 0}時間`,
            },
            {
              label: "注意ライン以上",
              value: `${warn}人`,
              cls: warn ? "warning" : "success",
              sub: `${st.settings.warnLine}時間以上`,
            },
            {
              label: "有休5日未満",
              value: `${low}人`,
              cls: low ? "warning" : "success",
              sub: "年5日の取得義務の確認用",
            },
            { label: "対象メンバー", value: `${list.length}人`, sub: "" },
          ]
        },
        alerts: (st) => {
          const bad = st.collections.attendance.filter((r) => levelOf(r, st) === "danger")
          return bad.length
            ? [
                {
                  cls: "danger",
                  text: `警戒ラインを超えているメンバー：${bad.map((r) => r.name).join("、")}。業務の再配分と面談を早めに検討してください。`,
                },
              ]
            : []
        },
      },
      {
        id: "timesheet",
        icon: "📈",
        label: "工数・プロジェクト",
        title: "プロジェクト別の工数ボード",
        subtitle: "プロジェクトごとの予算工数と実績工数を比べ、工数原価と超過を確認します。",
        addLabel: "工数を追加",
        recordLabel: "工数",
        searchPlaceholder: "プロジェクト名・メンバーで検索",
        statusLabel: "状況",
        statusField: "status",
        statuses: { active: { label: "進行中" }, done: { label: "完了" }, hold: { label: "保留" } },
        searchKeys: ["project", "member"],
        fields: [
          { key: "project", label: "プロジェクト名", type: "text", required: true },
          { key: "member", label: "メンバー", type: "text", half: true },
          {
            key: "status",
            label: "状況",
            type: "select",
            half: true,
            options: [
              ["active", "進行中"],
              ["done", "完了"],
              ["hold", "保留"],
            ],
          },
          {
            key: "hours",
            label: "実績工数（時間）",
            type: "number",
            required: true,
            half: true,
            step: "any",
          },
          {
            key: "budgetHours",
            label: "予算工数（時間）",
            type: "number",
            half: true,
            step: "any",
          },
          { key: "rate", label: "時間あたり原価（円）", type: "number" },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          project: "",
          member: "",
          status: "active",
          hours: "",
          budgetHours: "",
          rate: 4500,
          notes: "",
        }),
        preview: (v) =>
          `<div class="margin-preview-row"><span>工数原価</span><strong>${yen(num(v.hours) * num(v.rate))}</strong></div><div class="margin-preview-row"><span>予算工数に対する消化率</span><strong>${num(v.budgetHours) > 0 ? pct((num(v.hours) / num(v.budgetHours)) * 100, 0) : "-"}</strong></div>`,
        sample: () => [
          {
            id: "t-1",
            project: "会員サイト刷新",
            member: "青木 智也",
            status: "active",
            hours: 148,
            budgetHours: 160,
            rate: 5200,
            notes: "",
          },
          {
            id: "t-2",
            project: "会員サイト刷新",
            member: "遠藤 彩",
            status: "active",
            hours: 172,
            budgetHours: 140,
            rate: 4800,
            notes: "仕様変更で工数が膨らんだ。追加の見積りを検討。",
          },
          {
            id: "t-3",
            project: "基幹システム移行支援",
            member: "石田 真由",
            status: "active",
            hours: 64,
            budgetHours: 120,
            rate: 4300,
            notes: "",
          },
          {
            id: "t-4",
            project: "社内ヘルプデスク",
            member: "内田 健",
            status: "done",
            hours: 96,
            budgetHours: 100,
            rate: 3900,
            notes: "予定どおり完了。",
          },
          {
            id: "t-5",
            project: "基幹システム移行支援",
            member: "大野 拓海",
            status: "hold",
            hours: 20,
            budgetHours: 80,
            rate: 4100,
            notes: "顧客の都合で一時停止。",
          },
        ],
        extra: (st) => {
          const map = {}
          st.collections.timesheet.forEach((r) => {
            const key = r.project || "（未設定）"
            map[key] = map[key] || { hours: 0, cost: 0 }
            map[key].hours += num(r.hours)
            map[key].cost += num(r.hours) * num(r.rate)
          })
          const rows = Object.entries(map)
          if (!rows.length) return ""
          return `<div class="card"><div class="card-header"><div><h2 class="card-title">プロジェクト別の集計</h2></div></div><div class="vendor-grid">${rows
            .map(
              ([k, v]) =>
                `<div class="vendor-card"><h3 class="vendor-name">${esc(k)}</h3><div class="vendor-stat"><span>実績工数</span><strong>${v.hours}時間</strong></div><div class="vendor-stat"><span>工数原価</span><strong>${yen(v.cost)}</strong></div></div>`,
            )
            .join("")}</div></div>`
        },
        rowClass: (r) => (overBudget(r) ? "alert-danger" : ""),
        badges: (r) => [
          badge(
            { active: "進行中", done: "完了", hold: "保留" }[r.status] || "",
            r.status === "done"
              ? "badge-success"
              : r.status === "hold"
                ? "badge-muted"
                : "badge-info",
          ),
          ...(overBudget(r) ? [badge("予算工数超過", "badge-danger")] : []),
        ],
        cardTitle: (r) => `${r.project}｜${r.member || "担当未設定"}`,
        meta: (r) => [
          ["実績", `${esc(r.hours)}時間`],
          ["予算", `${esc(r.budgetHours)}時間`],
          ["工数原価", yen(num(r.hours) * num(r.rate))],
        ],
        bar: (r) => {
          const p = num(r.budgetHours) > 0 ? (num(r.hours) / num(r.budgetHours)) * 100 : 0
          return {
            label: "予算工数の消化率",
            valueText: pct(p, 0),
            pct: p,
            cls: p > 100 ? "danger" : p >= 85 ? "warning" : "success",
          }
        },
        kpis: (st) => {
          const list = st.collections.timesheet
          const h = list.reduce((s, r) => s + num(r.hours), 0)
          const c = list.reduce((s, r) => s + num(r.hours) * num(r.rate), 0)
          const over = list.filter(overBudget).length
          return [
            { label: "総工数", value: `${h}時間`, cls: "primary", sub: `${list.length}行` },
            { label: "工数原価の合計", value: yen(c), sub: "実績工数 × 時間原価" },
            {
              label: "予算工数の超過",
              value: `${over}件`,
              cls: over ? "danger" : "success",
              sub: "",
            },
            {
              label: "プロジェクト数",
              value: `${new Set(list.map((r) => r.project)).size}件`,
              sub: "",
            },
          ]
        },
        alerts: (st) => {
          const bad = st.collections.timesheet.filter(overBudget)
          return bad.length
            ? [
                {
                  cls: "warning",
                  text: `予算工数を超えている行：${bad.map((r) => `${r.project}／${r.member}`).join("、")}。追加見積りか作業範囲の見直しを検討してください。`,
                },
              ]
            : []
        },
      },
      {
        id: "workflow",
        icon: "✅",
        label: "申請・承認",
        title: "申請・承認ボード",
        subtitle: "残業・休暇・経費・出張の申請を一覧にし、承認待ちの滞留を防ぎます。",
        addLabel: "申請を追加",
        recordLabel: "申請",
        searchPlaceholder: "申請者・内容で検索",
        statusLabel: "状況",
        statusField: "status",
        statuses: {
          pending: { label: "承認待ち" },
          approved: { label: "承認済み" },
          rejected: { label: "差戻し" },
        },
        searchKeys: ["applicant", "title"],
        fields: [
          { key: "title", label: "申請内容", type: "text", required: true },
          {
            key: "kind",
            label: "種類",
            type: "select",
            half: true,
            options: [
              ["overtime", "残業申請"],
              ["leave", "休暇申請"],
              ["expense", "経費精算"],
              ["trip", "出張申請"],
            ],
          },
          { key: "applicant", label: "申請者", type: "text", half: true },
          { key: "amount", label: "金額（円）※残業・休暇は0でも可", type: "number", half: true },
          { key: "submitted", label: "申請日", type: "date", half: true },
          { key: "approver", label: "承認者", type: "text", half: true },
          {
            key: "status",
            label: "状況",
            type: "select",
            half: true,
            options: [
              ["pending", "承認待ち"],
              ["approved", "承認済み"],
              ["rejected", "差戻し"],
            ],
          },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          title: "",
          kind: "expense",
          applicant: "",
          amount: 0,
          submitted: todayIso(),
          approver: "",
          status: "pending",
          notes: "",
        }),
        sample: () => [
          {
            id: "w-1",
            title: "リリース作業の休日出勤",
            kind: "overtime",
            applicant: "遠藤 彩",
            amount: 0,
            submitted: dateOff(-5),
            approver: "開発部長",
            status: "pending",
            notes: "土日の2日間。代休の取得も同時に相談。",
          },
          {
            id: "w-2",
            title: "有休取得（3日間）",
            kind: "leave",
            applicant: "内田 健",
            amount: 0,
            submitted: dateOff(-1),
            approver: "CSリーダー",
            status: "pending",
            notes: "取得促進の声かけを受けて申請。",
          },
          {
            id: "w-3",
            title: "顧客先訪問の交通費精算",
            kind: "expense",
            applicant: "石田 真由",
            amount: 18400,
            submitted: dateOff(-8),
            approver: "営業部長",
            status: "approved",
            notes: "",
          },
          {
            id: "w-4",
            title: "大阪出張（展示会）",
            kind: "trip",
            applicant: "青木 智也",
            amount: 96000,
            submitted: dateOff(-12),
            approver: "開発部長",
            status: "rejected",
            notes: "日程の再調整が必要で差戻し。",
          },
        ],
        rowClass: (r) => (staleReq(r) ? "alert-warning" : ""),
        badges: (r) => [
          badge(
            { overtime: "残業", leave: "休暇", expense: "経費", trip: "出張" }[r.kind] || "",
            "badge-info",
          ),
          r.status === "approved"
            ? badge("承認済み", "badge-success")
            : r.status === "rejected"
              ? badge("差戻し", "badge-danger")
              : staleReq(r)
                ? badge("滞留中", "badge-warning")
                : badge("承認待ち", "badge-muted"),
        ],
        cardTitle: (r) => r.title,
        meta: (r) => [
          ["申請者", esc(r.applicant || "-")],
          ["承認者", esc(r.approver || "-")],
          ["金額", num(r.amount) > 0 ? yen(r.amount) : "-"],
          ["申請日", esc(r.submitted || "-")],
        ],
        kpis: (st) => {
          const list = st.collections.workflow
          const pend = list.filter((r) => r.status === "pending")
          const month = todayIso().slice(0, 7)
          return [
            { label: "承認待ち", value: `${pend.length}件`, cls: "warning", sub: "" },
            {
              label: "3日以上の滞留",
              value: `${list.filter(staleReq).length}件`,
              cls: list.some(staleReq) ? "danger" : "success",
              sub: "承認待ちのまま",
            },
            {
              label: "承認済みの経費・出張",
              value: yen(
                list
                  .filter(
                    (r) => r.status === "approved" && (r.kind === "expense" || r.kind === "trip"),
                  )
                  .reduce((s, r) => s + num(r.amount), 0),
              ),
              cls: "success",
              sub: `${month}までの合計`,
            },
            {
              label: "差戻し",
              value: `${list.filter((r) => r.status === "rejected").length}件`,
              sub: "",
            },
          ]
        },
        alerts: (st) => {
          const n = st.collections.workflow.filter(staleReq).length
          return n
            ? [
                {
                  cls: "warning",
                  text: `承認待ちが3日以上続いている申請が${n}件あります。承認者へ声をかけてください（通知メールの自動送信はこの体験版にはありません）。`,
                },
              ]
            : []
        },
      },
    ],
  }

  function otTotal(r) {
    return num(r.overtime) + num(r.holidayWork)
  }

  function levelOf(r, st) {
    const t = otTotal(r)
    if (t >= num(st.settings.dangerLine)) return "danger"
    if (t >= num(st.settings.warnLine)) return "warning"
    return "ok"
  }

  function levelText(t, st) {
    return t >= num(st.settings.dangerLine)
      ? "警戒ライン超"
      : t >= num(st.settings.warnLine)
        ? "注意ライン超"
        : "範囲内"
  }

  function overBudget(r) {
    return num(r.budgetHours) > 0 && num(r.hours) > num(r.budgetHours)
  }

  function staleReq(r) {
    return r.status === "pending" && r.submitted && daysBetween(r.submitted, todayIso()) >= 3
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
