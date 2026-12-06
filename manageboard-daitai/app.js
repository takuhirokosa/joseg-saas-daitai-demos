;(() => {
  "use strict"

  const DEMO_CONFIG = {
    id: "manageboard-daitai",
    storageKey: "joseg_manageboard_daitai_v1",
    fsDbName: "manageboard-daitai-fs-db",
    saveFile: "manageboard-daitai-data.json",
    tabs: [
      {
        id: "budget",
        icon: "📊",
        label: "予実管理",
        title: "月次の予実管理ボード",
        subtitle: "科目ごとの予算と実績を並べ、売上の未達と費用の使いすぎを月の途中で見つけます。",
        addLabel: "科目を追加",
        recordLabel: "予実の科目",
        searchPlaceholder: "科目名・部門で検索",
        statusLabel: "区分",
        statusField: "kind",
        statuses: { rev: { label: "収益（売上）" }, cost: { label: "費用" } },
        searchKeys: ["account", "dept"],
        fields: [
          { key: "account", label: "科目名", type: "text", required: true },
          {
            key: "kind",
            label: "区分",
            type: "select",
            half: true,
            options: [
              ["rev", "収益（売上）"],
              ["cost", "費用"],
            ],
          },
          { key: "dept", label: "部門", type: "text", half: true },
          { key: "budget", label: "今月の予算（円）", type: "number", required: true, half: true },
          { key: "actual", label: "今月の実績（円）", type: "number", required: true, half: true },
          { key: "notes", label: "メモ・差異の理由", type: "textarea" },
        ],
        newRecord: () => ({
          account: "",
          kind: "cost",
          dept: "",
          budget: "",
          actual: "",
          notes: "",
        }),
        preview: (v) => {
          const b = num(v.budget)
          const a = num(v.actual)
          return `<div class="margin-preview-row"><span>予算との差</span><strong>${yen(a - b)}</strong></div><div class="margin-preview-row"><span>${v.kind === "rev" ? "達成率" : "消化率"}</span><strong>${b > 0 ? pct((a / b) * 100) : "-"}</strong></div>`
        },
        sample: () => [
          {
            id: "b-1",
            account: "サブスク売上（月額）",
            kind: "rev",
            dept: "営業部",
            budget: 18500000,
            actual: 17920000,
            notes: "解約が2件発生。新規は計画どおり。",
          },
          {
            id: "b-2",
            account: "導入支援売上",
            kind: "rev",
            dept: "営業部",
            budget: 6200000,
            actual: 7340000,
            notes: "大型の導入案件が前倒しで検収された。",
          },
          {
            id: "b-3",
            account: "クラウド利用料（売上原価）",
            kind: "cost",
            dept: "開発部",
            budget: 4100000,
            actual: 4380000,
            notes: "利用量の増加に伴い上振れ。",
          },
          {
            id: "b-4",
            account: "人件費",
            kind: "cost",
            dept: "全社",
            budget: 13800000,
            actual: 13650000,
            notes: "",
          },
          {
            id: "b-5",
            account: "広告宣伝費",
            kind: "cost",
            dept: "マーケ部",
            budget: 2400000,
            actual: 2910000,
            notes: "展示会の出展費用が計画外で発生。",
          },
          {
            id: "b-6",
            account: "地代家賃・光熱費",
            kind: "cost",
            dept: "管理部",
            budget: 1350000,
            actual: 1350000,
            notes: "",
          },
        ],
        rowClass: (r) =>
          budgetLevel(r) === "danger"
            ? "alert-danger"
            : budgetLevel(r) === "warning"
              ? "alert-warning"
              : "",
        badges: (r) => {
          const lv = budgetLevel(r)
          const base = [badge(r.kind === "rev" ? "収益" : "費用", "badge-info")]
          if (lv === "danger")
            base.push(badge(r.kind === "rev" ? "大幅未達" : "予算超過", "badge-danger"))
          else if (lv === "warning")
            base.push(badge(r.kind === "rev" ? "やや未達" : "超過気味", "badge-warning"))
          else base.push(badge("順調", "badge-success"))
          return base
        },
        cardTitle: (r) => r.account,
        meta: (r) => [
          ["部門", esc(r.dept || "-")],
          ["予算", yen(r.budget)],
          ["実績", yen(r.actual)],
          ["差異", yen(num(r.actual) - num(r.budget))],
        ],
        bar: (r) => {
          const p = num(r.budget) > 0 ? (num(r.actual) / num(r.budget)) * 100 : 0
          const lv = budgetLevel(r)
          return {
            label: r.kind === "rev" ? "予算に対する達成率" : "予算に対する消化率",
            valueText: pct(p),
            pct: p,
            cls: lv === "danger" ? "danger" : lv === "warning" ? "warning" : "success",
          }
        },
        kpis: (st) => {
          const list = st.collections.budget
          const sum = (kind, key) =>
            list.filter((r) => r.kind === kind).reduce((s, r) => s + num(r[key]), 0)
          const revB = sum("rev", "budget")
          const revA = sum("rev", "actual")
          const profitA = revA - sum("cost", "actual")
          const profitB = revB - sum("cost", "budget")
          return [
            {
              label: "売上の達成率",
              value: revB > 0 ? pct((revA / revB) * 100) : "-",
              cls: revA >= revB ? "success" : "warning",
              sub: `実績 ${yen(revA)}`,
            },
            {
              label: "費用の実績",
              value: yen(sum("cost", "actual")),
              cls: "primary",
              sub: `予算 ${yen(sum("cost", "budget"))}`,
            },
            {
              label: "営業利益（実績）",
              value: yen(profitA),
              cls: profitA >= 0 ? "success" : "danger",
              sub: `売上 − 費用`,
            },
            {
              label: "利益の計画差",
              value: yen(profitA - profitB),
              cls: profitA >= profitB ? "success" : "danger",
              sub: `計画 ${yen(profitB)}`,
            },
          ]
        },
        alerts: (st) => {
          const bad = st.collections.budget.filter((r) => budgetLevel(r) === "danger")
          return bad.length
            ? [
                {
                  cls: "danger",
                  text: `要対応の科目：${bad.map((r) => r.account).join("、")}。差異の理由をメモに残し、来月の予算や施策へ反映してください。`,
                },
              ]
            : []
        },
      },
      {
        id: "cash",
        icon: "💰",
        label: "資金繰り",
        title: "資金繰り予定表",
        subtitle: "入金・出金の予定を日付順に並べ、残高が下限を割る日を事前に見つけます。",
        addLabel: "予定を追加",
        recordLabel: "資金繰り予定",
        searchPlaceholder: "内容で検索",
        statusLabel: "区分",
        statusField: "direction",
        statuses: { in: { label: "入金" }, out: { label: "出金" } },
        searchKeys: ["label"],
        settingsTitle: "資金繰りの前提",
        settingsNote: "期首の現預金と、最低限は持っておきたい残高を入れてください。",
        settings: [
          { key: "openingCash", label: "現在の現預金残高（円）", default: 12000000 },
          { key: "safetyLine", label: "最低維持ライン（円）", default: 5000000 },
        ],
        sort: (a, b) => String(a.date).localeCompare(String(b.date)),
        fields: [
          { key: "label", label: "内容", type: "text", required: true },
          {
            key: "direction",
            label: "区分",
            type: "select",
            half: true,
            options: [
              ["in", "入金"],
              ["out", "出金"],
            ],
          },
          {
            key: "certainty",
            label: "確度",
            type: "select",
            half: true,
            options: [
              ["planned", "予定"],
              ["fixed", "確定"],
            ],
          },
          { key: "date", label: "日付", type: "date", half: true },
          { key: "amount", label: "金額（円）", type: "number", required: true, half: true },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          label: "",
          direction: "out",
          certainty: "planned",
          date: dateOff(7),
          amount: "",
          notes: "",
        }),
        sample: () => [
          {
            id: "c-1",
            label: "既存顧客の月額売上（口座入金）",
            direction: "in",
            certainty: "fixed",
            date: dateOff(4),
            amount: 17900000,
            notes: "請求ベースで確定済み。",
          },
          {
            id: "c-2",
            label: "給与・社会保険料",
            direction: "out",
            certainty: "fixed",
            date: dateOff(8),
            amount: 13600000,
            notes: "",
          },
          {
            id: "c-3",
            label: "クラウド利用料の引き落とし",
            direction: "out",
            certainty: "fixed",
            date: dateOff(12),
            amount: 4380000,
            notes: "",
          },
          {
            id: "c-4",
            label: "導入支援案件の入金",
            direction: "in",
            certainty: "planned",
            date: dateOff(20),
            amount: 7300000,
            notes: "検収が遅れると翌月にずれる。",
          },
          {
            id: "c-5",
            label: "展示会の出展費・協賛費",
            direction: "out",
            certainty: "planned",
            date: dateOff(24),
            amount: 2900000,
            notes: "",
          },
          {
            id: "c-6",
            label: "賞与（夏冬のうち冬分の積立）",
            direction: "out",
            certainty: "planned",
            date: dateOff(33),
            amount: 6200000,
            notes: "借入返済と時期が重なる点に注意。",
          },
        ],
        badges: (r) => [
          badge(
            r.direction === "in" ? "入金" : "出金",
            r.direction === "in" ? "badge-success" : "badge-warning",
          ),
          badge(
            r.certainty === "fixed" ? "確定" : "予定",
            r.certainty === "fixed" ? "badge-info" : "badge-muted",
          ),
        ],
        rowClass: (r, st) =>
          balanceAfter(st, r) < num(st.settings.safetyLine) ? "alert-danger" : "",
        cardTitle: (r) => r.label,
        meta: (r, st) => [
          ["日付", esc(r.date || "-")],
          ["金額", `${r.direction === "in" ? "+" : "−"}${yen(r.amount)}`],
          ["この日の残高", yen(balanceAfter(st, r))],
        ],
        kpis: (st) => {
          const list = st.collections.cash
          const ins = list
            .filter((r) => r.direction === "in")
            .reduce((s, r) => s + num(r.amount), 0)
          const outs = list
            .filter((r) => r.direction === "out")
            .reduce((s, r) => s + num(r.amount), 0)
          const minInfo = minBalance(st)
          return [
            {
              label: "現在の残高",
              value: yen(st.settings.openingCash),
              cls: "primary",
              sub: "入力した前提",
            },
            { label: "入金予定の合計", value: yen(ins), cls: "success", sub: "" },
            { label: "出金予定の合計", value: yen(outs), cls: "warning", sub: "" },
            {
              label: "期間中の最低残高",
              value: yen(minInfo.value),
              cls: minInfo.value < num(st.settings.safetyLine) ? "danger" : "success",
              sub: minInfo.date ? `${minInfo.date} 時点` : "",
            },
          ]
        },
        alerts: (st) => {
          const m = minBalance(st)
          return m.value < num(st.settings.safetyLine)
            ? [
                {
                  cls: "danger",
                  text: `${m.date} 頃に残高が最低維持ラインを下回る見込みです。入金の前倒し交渉・支払時期の調整・借入枠の確認を早めに検討してください。`,
                },
              ]
            : []
        },
      },
      {
        id: "kpi",
        icon: "🎯",
        label: "KPI・部門目標",
        title: "KPI・部門目標ボード",
        subtitle: "部門ごとの目標と実績を並べて、達成率を毎月の会議でそのまま使える形にします。",
        addLabel: "KPIを追加",
        recordLabel: "KPI",
        searchPlaceholder: "KPI名で検索",
        statusLabel: "部門",
        statusField: "dept",
        statuses: {
          sales: { label: "営業部" },
          mkt: { label: "マーケ部" },
          cs: { label: "CS部" },
          admin: { label: "管理部" },
        },
        searchKeys: ["name"],
        fields: [
          { key: "name", label: "KPI名", type: "text", required: true },
          {
            key: "dept",
            label: "部門",
            type: "select",
            half: true,
            options: [
              ["sales", "営業部"],
              ["mkt", "マーケ部"],
              ["cs", "CS部"],
              ["admin", "管理部"],
            ],
          },
          {
            key: "direction",
            label: "良い方向",
            type: "select",
            half: true,
            options: [
              ["up", "高いほど良い"],
              ["down", "低いほど良い"],
            ],
          },
          { key: "unit", label: "単位", type: "text", half: true },
          {
            key: "target",
            label: "目標値",
            type: "number",
            required: true,
            half: true,
            step: "any",
          },
          { key: "actual", label: "実績値", type: "number", required: true, step: "any" },
          { key: "notes", label: "メモ", type: "textarea" },
        ],
        newRecord: () => ({
          name: "",
          dept: "sales",
          direction: "up",
          unit: "",
          target: "",
          actual: "",
          notes: "",
        }),
        sample: () => [
          {
            id: "k-1",
            name: "新規商談数",
            dept: "sales",
            direction: "up",
            unit: "件",
            target: 40,
            actual: 46,
            notes: "展示会の流入が効いた。",
          },
          {
            id: "k-2",
            name: "受注率",
            dept: "sales",
            direction: "up",
            unit: "%",
            target: 25,
            actual: 21,
            notes: "価格競合で失注が増加。",
          },
          {
            id: "k-3",
            name: "問い合わせ1件あたり獲得単価",
            dept: "mkt",
            direction: "down",
            unit: "円",
            target: 12000,
            actual: 14800,
            notes: "",
          },
          {
            id: "k-4",
            name: "月次解約率",
            dept: "cs",
            direction: "down",
            unit: "%",
            target: 1.5,
            actual: 1.2,
            notes: "オンボーディング強化の効果。",
          },
          {
            id: "k-5",
            name: "月次決算の締め日数",
            dept: "admin",
            direction: "down",
            unit: "営業日",
            target: 5,
            actual: 7,
            notes: "証憑の回収遅れが原因。",
          },
        ],
        badges: (r) => {
          const a = achievement(r)
          return [
            badge(
              a >= 100 ? "達成" : a >= 90 ? "あと一歩" : "未達",
              a >= 100 ? "badge-success" : a >= 90 ? "badge-warning" : "badge-danger",
            ),
          ]
        },
        cardTitle: (r) => r.name,
        meta: (r) => [
          ["目標", `${esc(r.target)}${esc(r.unit)}`],
          ["実績", `${esc(r.actual)}${esc(r.unit)}`],
          ["方向", r.direction === "up" ? "高いほど良い" : "低いほど良い"],
        ],
        bar: (r) => {
          const a = achievement(r)
          return {
            label: "達成率",
            valueText: pct(a),
            pct: a,
            cls: a >= 100 ? "success" : a >= 90 ? "warning" : "danger",
          }
        },
        kpis: (st) => {
          const list = st.collections.kpi
          const ok = list.filter((r) => achievement(r) >= 100).length
          const ng = list.filter((r) => achievement(r) < 90).length
          const avg = list.length
            ? list.reduce((s, r) => s + Math.min(achievement(r), 150), 0) / list.length
            : 0
          return [
            { label: "KPI数", value: `${list.length}件`, cls: "primary", sub: "" },
            { label: "達成", value: `${ok}件`, cls: "success", sub: "達成率100%以上" },
            { label: "未達（90%未満）", value: `${ng}件`, cls: ng ? "danger" : "success", sub: "" },
            { label: "平均達成率", value: list.length ? pct(avg) : "-", sub: "150%を上限に平均" },
          ]
        },
      },
    ],
  }

  function budgetLevel(r) {
    const b = num(r.budget)
    if (b <= 0) return "ok"
    const p = (num(r.actual) / b) * 100
    if (r.kind === "rev") return p < 90 ? "danger" : p < 100 ? "warning" : "ok"
    return p > 110 ? "danger" : p > 100 ? "warning" : "ok"
  }

  function achievement(r) {
    const t = num(r.target)
    const a = num(r.actual)
    if (r.direction === "down") return a > 0 ? (t / a) * 100 : 100
    return t > 0 ? (a / t) * 100 : 0
  }

  function sortedCash(st) {
    return [...st.collections.cash].sort((a, b) => String(a.date).localeCompare(String(b.date)))
  }

  function balanceAfter(st, rec) {
    let bal = num(st.settings.openingCash)
    for (const r of sortedCash(st)) {
      bal += r.direction === "in" ? num(r.amount) : -num(r.amount)
      if (r.id === rec.id) break
    }
    return bal
  }

  function minBalance(st) {
    let bal = num(st.settings.openingCash)
    let min = { value: bal, date: "" }
    for (const r of sortedCash(st)) {
      bal += r.direction === "in" ? num(r.amount) : -num(r.amount)
      if (bal < min.value) min = { value: bal, date: r.date }
    }
    return min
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
