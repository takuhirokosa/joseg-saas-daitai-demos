;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_ptengine_daitai_v1"
  const FS_DB_NAME = "ptengine-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "ptengine-daitai-data.json"

  const TEST_STATUS_META = {
    running: { label: "検証中", badgeClass: "badge-info" },
    winner: { label: "勝ちパターン確定", badgeClass: "badge-success" },
    planned: { label: "検証予定", badgeClass: "badge-muted" },
    stopped: { label: "中止・見送り", badgeClass: "badge-warning" },
  }

  const TRIGGER_LABELS = {
    exit_intent: "離脱意図（マウス上端・戻る直前）",
    scroll_50: "スクロール50%到達時",
    stay_25s: "料金エリア25秒以上滞在時",
    repeat_visit: "2回目以降の再訪問時",
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function num(val) {
    const n = Number(val)
    return Number.isFinite(n) ? n : 0
  }

  function pct(part, total) {
    if (!total || total <= 0) return 0
    return (part / total) * 100
  }

  function fmtInt(n) {
    return Math.round(num(n)).toLocaleString("ja-JP")
  }

  function fmtPct(n, digits = 1) {
    return `${num(n).toFixed(digits)}%`
  }

  function createSampleData() {
    const today = todayIso()
    return {
      version: 1,
      updatedAt: today,
      selectedPageId: "lp-1",
      pages: [
        {
          id: "lp-1",
          name: "BtoB業務自動化ツール｜無料相談LP（SPメイン）",
          url: "https://example.co.jp/lp/dx-consult",
          device: "スマホ（SP）",
          monthlyPv: 14800,
          monthlyCv: 218,
          updatedAt: today,
        },
        {
          id: "lp-2",
          name: "初回限定トライアル申込LP（検索広告経由）",
          url: "https://example.co.jp/lp/trial-offer",
          device: "PC＋スマホ合算",
          monthlyPv: 8600,
          monthlyCv: 163,
          updatedAt: today,
        },
        {
          id: "lp-3",
          name: "資料ダウンロード専用ページ（SEO記事導線）",
          url: "https://example.co.jp/whitepaper/cost-cut",
          device: "PCメイン",
          monthlyPv: 5200,
          monthlyCv: 134,
          updatedAt: today,
        },
      ],
      sections: [
        {
          id: "sec-1",
          pageId: "lp-1",
          order: 1,
          name: "01. ファーストビュー（キャッチ＋主要CTA）",
          reachRate: 100,
          avgStaySec: 9.4,
          clickCount: 640,
          dropRate: 24,
          memo: "FV直下ボタンのクリックは好調だが、SPで画像が縦長でCTAが少し見切れ気味。",
        },
        {
          id: "sec-2",
          pageId: "lp-1",
          order: 2,
          name: "02. よくある現場の悩み（3つの共感）",
          reachRate: 76,
          avgStaySec: 16.2,
          clickCount: 112,
          dropRate: 14,
          memo: "熟読率が高い。特に「Excel転記の手間」の箇所でスクロール停止が集中。",
        },
        {
          id: "sec-3",
          pageId: "lp-1",
          order: 3,
          name: "03. 導入事例＆ビフォーアフター比較",
          reachRate: 62,
          avgStaySec: 21.8,
          clickCount: 398,
          dropRate: 12,
          memo: "事例カードのアコーディオン開閉クリックが最多。数字の見せ方が効いている。",
        },
        {
          id: "sec-4",
          pageId: "lp-1",
          order: 4,
          name: "04. 料金プラン＆他社比較表",
          reachRate: 50,
          avgStaySec: 28.5,
          clickCount: 285,
          dropRate: 22,
          memo: "熟読時間は最長だが、ここで22%が離脱。初期費用の注記が不安材料の可能性。",
        },
        {
          id: "sec-5",
          pageId: "lp-1",
          order: 5,
          name: "05. よくある質問（FAQ）",
          reachRate: 28,
          avgStaySec: 11.0,
          clickCount: 174,
          dropRate: 8,
          memo: "「解約条件」「サポート範囲」の2項目にクリックが偏っている。",
        },
        {
          id: "sec-6",
          pageId: "lp-1",
          order: 6,
          name: "06. 申込フォーム＆最終CTA",
          reachRate: 20,
          avgStaySec: 34.1,
          clickCount: 312,
          dropRate: 5,
          memo: "到達すれば転換率が高い。料金表からの直通アンカーと途中CTA増設が有効。",
        },
        {
          id: "sec-7",
          pageId: "lp-2",
          order: 1,
          name: "01. ファーストビュー（特典訴求）",
          reachRate: 100,
          avgStaySec: 8.1,
          clickCount: 420,
          dropRate: 29,
          memo: "検索クエリとキャッチコピーの整合性をA/Bテスト中。",
        },
        {
          id: "sec-8",
          pageId: "lp-2",
          order: 2,
          name: "02. 3ステップ導入フロー",
          reachRate: 71,
          avgStaySec: 14.6,
          clickCount: 135,
          dropRate: 19,
          memo: "図解部分の熟読は良好。CTAボタンが遠いため中盤に1つ追加予定。",
        },
        {
          id: "sec-9",
          pageId: "lp-2",
          order: 3,
          name: "03. トライアル申込フォーム",
          reachRate: 52,
          avgStaySec: 27.4,
          clickCount: 268,
          dropRate: 14,
          memo: "電話番号の必須入力を外した後に完了率が上昇中。",
        },
        {
          id: "sec-10",
          pageId: "lp-3",
          order: 1,
          name: "01. 資料の目次プレビュー＆請求フォーム",
          reachRate: 100,
          avgStaySec: 19.2,
          clickCount: 290,
          dropRate: 21,
          memo: "目次サムネイルのクリックが多い。3ページ分のチラ見せ追加を検討。",
        },
      ],
      abTests: [
        {
          id: "ab-1",
          pageId: "lp-1",
          name: "FVのメインCTA文言テスト（「無料相談」vs「3分で料金試算」）",
          hypothesis:
            "「無料相談」は営業されそうな心理的ハードルが高いため、「3分で料金・削減額を試算」に変えるとクリック率とフォーム到達率が上がるはず。",
          status: "winner",
          variantAName: "A：現行「まずは無料相談を申し込む」",
          variantASessions: 2450,
          variantAConversions: 44,
          variantBName: "B：改善「3分で削減額を試算してみる」",
          variantBSessions: 2480,
          variantBConversions: 72,
          startDate: "2026-11-10",
          notes: "信頼度99%でB案が勝利。本採用して次テストへ移行。",
        },
        {
          id: "ab-2",
          pageId: "lp-1",
          name: "料金セクション直下に「よくある不安3点」を先出し表示",
          hypothesis:
            "料金表で22%離脱している原因が「最低契約期間・サポート費の不明瞭さ」にあるため、FAQ上位3問を料金表の直下へ配置すると離脱が減るはず。",
          status: "running",
          variantAName: "A：現行（料金表の後に導入フロー）",
          variantASessions: 1620,
          variantAConversions: 31,
          variantBName: "B：改善（料金表直下に不安解消3問）",
          variantBSessions: 1590,
          variantBConversions: 43,
          startDate: "2026-11-26",
          notes: "あと500セッションほど貯めて信頼度95%到達を確認予定。",
        },
        {
          id: "ab-3",
          pageId: "lp-2",
          name: "スマホ追従フッターCTAボタンの色・マイクロコピー検証",
          hypothesis:
            "追従バーに「クレカ登録不要・14日間無料」のマイクロコピーを添えると、SPの押しやすさとCVRが伸びるはず。",
          status: "running",
          variantAName: "A：ボタン単体「無料で試す」",
          variantASessions: 940,
          variantAConversions: 19,
          variantBName: "B：マイクロコピー付き「クレカ不要で14日間試す」",
          variantBSessions: 960,
          variantBConversions: 24,
          startDate: "2026-12-01",
          notes: "まだサンプル数が少なく有意差未達。1週間継続計測中。",
        },
      ],
      popups: [
        {
          id: "pop-1",
          name: "料金セクション熟読ユーザー向け｜比較表PDFダウンロード案内",
          pageUrlPattern: "/lp/dx-consult*",
          trigger: "stay_25s",
          headline: "他社比較・費用シミュレーション表（PDF）を今すぐ見ませんか？",
          body: "料金表を25秒以上ご覧の方へ。営業電話なしで社内稟議にそのまま使える比較資料をお渡しします。",
          ctaText: "比較表PDFを無料で受け取る",
          ctaUrl: "/whitepaper/cost-cut",
          impressions: 2140,
          clicks: 168,
          active: true,
        },
        {
          id: "pop-2",
          name: "離脱防止ポップアップ｜初回限定・無料デモ体験ガイド",
          pageUrlPattern: "/lp/trial-offer*",
          trigger: "exit_intent",
          headline: "ページを閉じる前に：ログイン不要で3分だけ触れる体験版があります",
          body: "いきなり無料相談はまだ早い…という方向けに、登録なしで動かせるデモ画面を用意しました。",
          ctaText: "登録なしで体験版を開く",
          ctaUrl: "/demo/sample",
          impressions: 3420,
          clicks: 249,
          active: true,
        },
        {
          id: "pop-3",
          name: "再訪問ユーザー限定｜導入事例スライド案内バー",
          pageUrlPattern: "/lp/*",
          trigger: "repeat_visit",
          headline: "おかえりなさい！同業種（社員5〜20名）の導入事例3選を公開中",
          body: "前回チェックいただいた内容に合わせて、小規模チームでの費用対効果まとめをご覧いただけます。",
          ctaText: "導入事例3選を見る",
          ctaUrl: "/cases/small-team",
          impressions: 980,
          clicks: 84,
          active: false,
        },
      ],
    }
  }

  let state = createSampleData()
  let activeTab = "heatmap"
  let abFilterStatus = "all"
  let dirHandle = null
  let fsConnected = false
  let fsNeedsReconnect = false
  let lastSavedTime = ""

  // Statistical two-proportion Z-test (normal approx)
  function evaluateAbTest(t) {
    const sA = num(t.variantASessions)
    const cA = num(t.variantAConversions)
    const sB = num(t.variantBSessions)
    const cB = num(t.variantBConversions)
    const rA = sA > 0 ? cA / sA : 0
    const rB = sB > 0 ? cB / sB : 0
    const liftPct = rA > 0 ? ((rB - rA) / rA) * 100 : 0

    if (sA < 100 || sB < 100) {
      return {
        rA: rA * 100,
        rB: rB * 100,
        liftPct,
        confidence: 0,
        label: "サンプル不足（各100件以上推奨）",
        badgeClass: "badge-muted",
        winner: null,
      }
    }
    const pPool = (cA + cB) / (sA + sB)
    const se = Math.sqrt(pPool * (1 - pPool) * (1 / sA + 1 / sB))
    if (se <= 0) {
      return {
        rA: rA * 100,
        rB: rB * 100,
        liftPct,
        confidence: 0,
        label: "差分なし",
        badgeClass: "badge-muted",
        winner: null,
      }
    }
    const z = Math.abs(rB - rA) / se
    // Two-tailed confidence approx using erf approximation
    const erf = (x) => {
      const sign = x >= 0 ? 1 : -1
      const ax = Math.abs(x)
      const a1 = 0.254829592
      const a2 = -0.284496736
      const a3 = 1.421413741
      const a4 = -1.453152027
      const a5 = 1.061405429
      const p = 0.3275911
      const tt = 1 / (1 + p * ax)
      const y = 1 - ((((a5 * tt + a4) * tt + a3) * tt + a2) * tt + a1) * tt * Math.exp(-ax * ax)
      return sign * y
    }
    const conf = erf(z / Math.SQRT2) * 100
    const winner = rB > rA ? "B" : rA > rB ? "A" : null

    if (conf >= 95) {
      return {
        rA: rA * 100,
        rB: rB * 100,
        liftPct,
        confidence: conf,
        label: `有意差あり（信頼度 ${conf.toFixed(1)}%・${winner}案優勢）`,
        badgeClass: "badge-success",
        winner,
      }
    }
    if (conf >= 80) {
      return {
        rA: rA * 100,
        rB: rB * 100,
        liftPct,
        confidence: conf,
        label: `傾向あり（信頼度 ${conf.toFixed(1)}%・継続推奨）`,
        badgeClass: "badge-warning",
        winner: null,
      }
    }
    return {
      rA: rA * 100,
      rB: rB * 100,
      liftPct,
      confidence: conf,
      label: `有意差なし（信頼度 ${conf.toFixed(1)}%）`,
      badgeClass: "badge-muted",
      winner: null,
    }
  }

  // IndexedDB helpers for File System Access API
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"))
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(FS_STORE_NAME)) {
          req.result.createObjectStore(FS_STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveDirHandle(handle) {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadDirHandle() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function clearDirHandle() {
    try {
      const db = await openHandleDb()
      await new Promise((resolve) => {
        const tx = db.transaction(FS_STORE_NAME, "readwrite")
        tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => resolve()
      })
    } catch (_) {}
  }

  async function writeToDisk() {
    if (!dirHandle || !fsConnected) return
    try {
      const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      lastSavedTime = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    } catch (_) {
      fsConnected = false
      fsNeedsReconnect = true
    }
  }

  function persistState() {
    state.updatedAt = todayIso()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (_) {}
    writeToDisk().then(() => renderStorageBar())
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.pages)) {
        state = {
          version: 1,
          updatedAt: parsed.updatedAt || todayIso(),
          selectedPageId: parsed.selectedPageId || (parsed.pages[0] && parsed.pages[0].id) || "",
          pages: parsed.pages || [],
          sections: parsed.sections || [],
          abTests: parsed.abTests || [],
          popups: parsed.popups || [],
        }
      }
    } catch (_) {}
  }

  async function initFolderHandle() {
    if (!("showDirectoryPicker" in window)) return
    try {
      const saved = await loadDirHandle()
      if (!saved) return
      dirHandle = saved
      const perm = await saved.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        fsNeedsReconnect = false
        try {
          const fh = await saved.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const text = await f.text()
          const parsed = JSON.parse(text)
          if (parsed && Array.isArray(parsed.pages)) {
            state = parsed
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch (_) {}
      } else {
        fsConnected = false
        fsNeedsReconnect = true
      }
      renderStorageBar()
    } catch (_) {}
  }

  async function pickFolder() {
    if (!("showDirectoryPicker" in window)) {
      showToast("PCフォルダ自動保存はPC版Chrome／Edgeでご利用いただけます")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      fsConnected = true
      fsNeedsReconnect = false
      await saveDirHandle(handle)
      await writeToDisk()
      renderStorageBar()
      showToast(`フォルダ「${handle.name}」への自動保存を設定しました`)
    } catch (_) {}
  }

  async function reconnectFolder() {
    if (!dirHandle) return pickFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        fsConnected = true
        fsNeedsReconnect = false
        await writeToDisk()
        renderStorageBar()
        showToast("PCフォルダ自動保存を再接続しました")
      }
    } catch (_) {}
  }

  async function disconnectFolder() {
    dirHandle = null
    fsConnected = false
    fsNeedsReconnect = false
    await clearDirHandle()
    renderStorageBar()
    showToast("PCフォルダ連携を解除しました（ブラウザ保存は継続します）")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function toCsvCell(val) {
    const s = String(val ?? "")
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }

  function exportSectionsCsv() {
    const header = [
      "LP名",
      "順番",
      "セクション名",
      "到達率(%)",
      "平均熟読秒数",
      "クリック数",
      "離脱率(%)",
      "メモ",
    ]
    const rows = state.sections.map((s) => {
      const p = state.pages.find((x) => x.id === s.pageId)
      return [
        p ? p.name : "",
        s.order,
        s.name,
        s.reachRate,
        s.avgStaySec,
        s.clickCount,
        s.dropRate,
        s.memo,
      ]
        .map(toCsvCell)
        .join(",")
    })
    downloadBlob(
      `ptengine-heatmap-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    )
    showToast("ヒートマップ分析CSVを書き出しました")
  }

  function exportAbCsv() {
    const header = [
      "テスト名",
      "対象LP",
      "ステータス",
      "A案名",
      "Aセッション",
      "ACV",
      "B案名",
      "Bセッション",
      "BCV",
      "判定",
      "開始日",
      "メモ",
    ]
    const rows = state.abTests.map((t) => {
      const p = state.pages.find((x) => x.id === t.pageId)
      const ev = evaluateAbTest(t)
      return [
        t.name,
        p ? p.name : "",
        (TEST_STATUS_META[t.status] || {}).label || t.status,
        t.variantAName,
        t.variantASessions,
        t.variantAConversions,
        t.variantBName,
        t.variantBSessions,
        t.variantBConversions,
        ev.label,
        t.startDate,
        t.notes,
      ]
        .map(toCsvCell)
        .join(",")
    })
    downloadBlob(
      `ptengine-abtest-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    )
    showToast("A/Bテスト結果CSVを書き出しました")
  }

  function exportPopupCsv() {
    const header = [
      "シナリオ名",
      "対象URL",
      "トリガー",
      "見出し",
      "CTA文言",
      "リンク先",
      "表示回数",
      "クリック数",
      "CTR(%)",
      "有効",
    ]
    const rows = state.popups.map((p) =>
      [
        p.name,
        p.pageUrlPattern,
        TRIGGER_LABELS[p.trigger] || p.trigger,
        p.headline,
        p.ctaText,
        p.ctaUrl,
        p.impressions,
        p.clicks,
        pct(p.clicks, p.impressions).toFixed(2),
        p.active ? "配信中" : "停止中",
      ]
        .map(toCsvCell)
        .join(","),
    )
    downloadBlob(
      `ptengine-popups-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    )
    showToast("Web接客シナリオCSVを書き出しました")
  }

  function parseCsvRows(text) {
    const clean = String(text || "").replace(/^\uFEFF/, "")
    const rows = []
    let cur = []
    let cell = ""
    let inQuotes = false
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i]
      if (inQuotes) {
        if (ch === '"' && clean[i + 1] === '"') {
          cell += '"'
          i++
        } else if (ch === '"') {
          inQuotes = false
        } else {
          cell += ch
        }
      } else if (ch === '"') {
        inQuotes = true
      } else if (ch === ",") {
        cur.push(cell)
        cell = ""
      } else if (ch === "\n") {
        cur.push(cell.replace(/\r$/, ""))
        if (cur.some((v) => v.trim() !== "")) rows.push(cur)
        cur = []
        cell = ""
      } else {
        cell += ch
      }
    }
    if (cell.length > 0 || cur.length > 0) {
      cur.push(cell.replace(/\r$/, ""))
      if (cur.some((v) => v.trim() !== "")) rows.push(cur)
    }
    return rows
  }

  function importSectionsCsv(text) {
    const rows = parseCsvRows(text)
    if (rows.length < 2) {
      showToast("CSVにデータ行が見つかりません")
      return
    }
    let added = 0
    for (let i = 1; i < rows.length; i++) {
      const [lpName, order, secName, reachRate, avgStaySec, clickCount, dropRate, memo] = rows[i]
      if (!secName) continue
      let page = state.pages.find((p) => p.name === lpName) || state.pages[0]
      if (!page) {
        page = {
          id: uid("lp"),
          name: lpName || "CSV取込LP",
          url: "https://example.co.jp/lp/",
          device: "PC＋スマホ合算",
          monthlyPv: 3000,
          monthlyCv: 45,
          updatedAt: todayIso(),
        }
        state.pages.push(page)
        state.selectedPageId = page.id
      }
      state.sections.push({
        id: uid("sec"),
        pageId: page.id,
        order: num(order) || i,
        name: secName.trim(),
        reachRate: Math.max(0, Math.min(100, num(reachRate))),
        avgStaySec: Math.max(0, num(avgStaySec)),
        clickCount: Math.max(0, num(clickCount)),
        dropRate: Math.max(0, Math.min(100, num(dropRate))),
        memo: (memo || "").trim(),
      })
      added++
    }
    persistState()
    renderAll()
    showToast(`CSVから ${added} 件のセクション計測を取り込みました`)
  }

  function exportJsonBackup() {
    downloadBlob(
      `ptengine-daitai-backup-${todayIso()}.json`,
      JSON.stringify(state, null, 2),
      "application/json",
    )
    showToast("JSONバックアップを保存しました")
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.className = "storage-bar"
    let dotClass = "storage-dot"
    let label =
      "ブラウザ内保存（localStorage）で動作中｜PC版Chrome／Edgeなら指定フォルダへ自動保存できます"
    let actions = `<button type="button" class="btn btn-sm" id="btn-bar-pick">📁 PCフォルダへ自動保存を設定</button>`

    if (fsConnected && dirHandle) {
      bar.classList.add("is-connected")
      dotClass = "storage-dot connected"
      label = `PCフォルダ「${esc(dirHandle.name)}」へ自動保存中（${SAVE_FILENAME}${lastSavedTime ? `・最終 ${lastSavedTime}` : ""}）`
      actions = `<button type="button" class="btn btn-sm" id="btn-bar-disconnect">連携解除</button>`
    } else if (fsNeedsReconnect && dirHandle) {
      bar.classList.add("is-reconnect")
      dotClass = "storage-dot reconnect"
      label = `前回フォルダ「${esc(dirHandle.name)}」の再許可が必要です`
      actions = `<button type="button" class="btn btn-sm btn-primary" id="btn-bar-reconnect">🔄 フォルダ再接続</button>`
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${label}</span>
        </div>
        <div class="filter-group">${actions}</div>
      </div>
    `
    const pickBtn = document.getElementById("btn-bar-pick")
    if (pickBtn) pickBtn.onclick = pickFolder
    const recBtn = document.getElementById("btn-bar-reconnect")
    if (recBtn) recBtn.onclick = reconnectFolder
    const disBtn = document.getElementById("btn-bar-disconnect")
    if (disBtn) disBtn.onclick = disconnectFolder
  }

  function openModal(title, bodyHtml, onMount) {
    const root = document.getElementById("modal-root")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${esc(title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <div id="modal-body">${bodyHtml}</div>
      </div>
    `
    root.classList.remove("hidden")
    document.getElementById("modal-close-btn").onclick = closeModal
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    if (onMount) onMount(root)
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function getHeatClass(dropRate, clickCount) {
    if (dropRate >= 22) return "heat-hot"
    if (clickCount >= 350) return "heat-warm"
    if (dropRate >= 14) return "heat-mid"
    return "heat-cool"
  }

  function renderHeatmapTab() {
    const container = document.getElementById("tab-heatmap")
    const totalPv = state.pages.reduce((s, p) => s + num(p.monthlyPv), 0)
    const totalCv = state.pages.reduce((s, p) => s + num(p.monthlyCv), 0)
    const avgCvr = pct(totalCv, totalPv)
    const selectedPage = state.pages.find((p) => p.id === state.selectedPageId) || state.pages[0]
    if (selectedPage) state.selectedPageId = selectedPage.id

    const pageSections = state.sections
      .filter((s) => selectedPage && s.pageId === selectedPage.id)
      .sort((a, b) => num(a.order) - num(b.order))

    const worstDrop = [...pageSections].sort((a, b) => num(b.dropRate) - num(a.dropRate))[0]
    const topClick = [...pageSections].sort((a, b) => num(b.clickCount) - num(a.clickCount))[0]
    const maxClicks = Math.max(1, ...pageSections.map((s) => num(s.clickCount)))

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">計測対象LP数</div>
          <div class="kpi-value primary">${fmtInt(state.pages.length)} ページ</div>
          <div class="kpi-sub">小規模サイトの主要LPを集約</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">月間合計PV</div>
          <div class="kpi-value">${fmtInt(totalPv)} PV</div>
          <div class="kpi-sub">GA4・軽量タグの計測値を整理</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">月間合計CV数</div>
          <div class="kpi-value success">${fmtInt(totalCv)} 件</div>
          <div class="kpi-sub">相談・資料請求・トライアル合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">全体平均CVR</div>
          <div class="kpi-value primary">${fmtPct(avgCvr, 2)}</div>
          <div class="kpi-sub">改善ターゲットの基準値</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="filter-group">
            <label for="lp-select" style="font-weight:700;font-size:0.86rem;">分析するLP：</label>
            <select id="lp-select">
              ${state.pages
                .map(
                  (p) =>
                    `<option value="${esc(p.id)}" ${selectedPage && p.id === selectedPage.id ? "selected" : ""}>${esc(p.name)}（${fmtInt(p.monthlyPv)}PV / CVR ${fmtPct(pct(p.monthlyCv, p.monthlyPv), 2)}）</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="filter-group">
            <button type="button" class="btn" id="btn-add-lp">＋ LPを追加</button>
            ${selectedPage ? `<button type="button" class="btn" id="btn-edit-lp">✏️ このLPを編集</button>` : ""}
            <button type="button" class="btn btn-primary" id="btn-add-section">＋ セクション計測を追加</button>
          </div>
        </div>

        ${
          selectedPage
            ? `
          <div class="insight-box">
            <strong>🔍 自動ボトルネック診断（${esc(selectedPage.device)}）：</strong>
            ${
              worstDrop
                ? `最大離脱箇所は「<strong>${esc(worstDrop.name)}</strong>」（離脱率 <strong>${fmtPct(worstDrop.dropRate, 0)}</strong>・熟読 ${num(worstDrop.avgStaySec).toFixed(1)}秒）。`
                : "セクションを登録すると離脱ボトルネックを自動表示します。"
            }
            ${
              topClick
                ? ` 最多クリック箇所は「<strong>${esc(topClick.name)}</strong>」（${fmtInt(topClick.clickCount)}クリック）。離脱の大きいセクション直前にA/BテストやWeb接客を仕込むのが最短ルートです。`
                : ""
            }
          </div>
        `
            : ""
        }

        <div class="heatmap-list">
          ${
            pageSections.length === 0
              ? `<p style="color:var(--text-muted);font-size:0.88rem;">このLPにはまだセクション計測が登録されていません。「＋ セクション計測を追加」から登録してください。</p>`
              : pageSections
                  .map((s) => {
                    const heatClass = getHeatClass(num(s.dropRate), num(s.clickCount))
                    const clickBarPct = Math.min(100, (num(s.clickCount) / maxClicks) * 100)
                    const dropBadge =
                      num(s.dropRate) >= 20
                        ? `<span class="badge badge-danger">離脱注意 ${fmtPct(s.dropRate, 0)}</span>`
                        : num(s.dropRate) >= 14
                          ? `<span class="badge badge-warning">要観察 ${fmtPct(s.dropRate, 0)}</span>`
                          : `<span class="badge badge-success">良好 ${fmtPct(s.dropRate, 0)}</span>`
                    return `
                      <div class="heat-row ${heatClass}">
                        <div>
                          <div class="heat-title">${esc(s.name)} ${dropBadge}</div>
                          <div class="heat-meta">
                            <span>到達率：<strong>${fmtPct(s.reachRate, 0)}</strong></span>
                            <span>平均熟読：<strong>${num(s.avgStaySec).toFixed(1)}秒</strong></span>
                            <span>クリック：<strong>${fmtInt(s.clickCount)}回</strong></span>
                          </div>
                          ${s.memo ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:4px;">💡 ${esc(s.memo)}</div>` : ""}
                        </div>
                        <div class="bar-stack">
                          <div class="bar-item">
                            <span>スクロール到達</span>
                            <div class="bar-track"><div class="bar-fill reach" style="width:${Math.min(100, num(s.reachRate))}%"></div></div>
                            <strong>${fmtPct(s.reachRate, 0)}</strong>
                          </div>
                          <div class="bar-item">
                            <span>クリック熱量</span>
                            <div class="bar-track"><div class="bar-fill click" style="width:${clickBarPct.toFixed(1)}%"></div></div>
                            <strong>${fmtInt(s.clickCount)}</strong>
                          </div>
                          <div class="bar-item">
                            <span>区間離脱率</span>
                            <div class="bar-track"><div class="bar-fill drop" style="width:${Math.min(100, num(s.dropRate) * 2.5)}%"></div></div>
                            <strong>${fmtPct(s.dropRate, 0)}</strong>
                          </div>
                        </div>
                        <div class="heat-actions">
                          <button type="button" class="btn btn-sm" data-edit-sec="${esc(s.id)}">編集</button>
                          <button type="button" class="btn btn-sm btn-danger" data-del-sec="${esc(s.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")
          }
        </div>
      </div>
    `

    const sel = document.getElementById("lp-select")
    if (sel) {
      sel.onchange = () => {
        state.selectedPageId = sel.value
        persistState()
        renderHeatmapTab()
      }
    }
    const addLpBtn = document.getElementById("btn-add-lp")
    if (addLpBtn) addLpBtn.onclick = () => openPageModal(null)
    const editLpBtn = document.getElementById("btn-edit-lp")
    if (editLpBtn && selectedPage) editLpBtn.onclick = () => openPageModal(selectedPage)
    const addSecBtn = document.getElementById("btn-add-section")
    if (addSecBtn) addSecBtn.onclick = () => openSectionModal(null)

    container.querySelectorAll("[data-edit-sec]").forEach((btn) => {
      btn.onclick = () => {
        const sec = state.sections.find((x) => x.id === btn.dataset.editSec)
        if (sec) openSectionModal(sec)
      }
    })
    container.querySelectorAll("[data-del-sec]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("このセクション計測を削除しますか？")) return
        state.sections = state.sections.filter((x) => x.id !== btn.dataset.delSec)
        persistState()
        renderHeatmapTab()
        showToast("セクション計測を削除しました")
      }
    })
  }

  function openPageModal(page) {
    const isEdit = Boolean(page)
    openModal(
      isEdit ? "LP設定を編集" : "計測対象LPを追加",
      `
        <form id="page-form" class="form-grid">
          <div class="form-field">
            <label>LP名 *</label>
            <input type="text" name="name" required value="${esc(page ? page.name : "")}" placeholder="例：無料相談LP（スマホ広告用）" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>URL</label>
              <input type="text" name="url" value="${esc(page ? page.url : "https://example.co.jp/lp/")}" />
            </div>
            <div class="form-field">
              <label>主なデバイス</label>
              <select name="device">
                ${["スマホ（SP）", "PCメイン", "PC＋スマホ合算"]
                  .map(
                    (d) =>
                      `<option value="${d}" ${page && page.device === d ? "selected" : ""}>${d}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>月間PV</label>
              <input type="number" name="monthlyPv" min="0" value="${page ? num(page.monthlyPv) : 5000}" />
            </div>
            <div class="form-field">
              <label>月間CV数</label>
              <input type="number" name="monthlyCv" min="0" value="${page ? num(page.monthlyCv) : 80}" />
            </div>
          </div>
          <div class="modal-actions">
            ${isEdit && state.pages.length > 1 ? `<button type="button" class="btn btn-danger" id="btn-del-page">このLPを削除</button>` : ""}
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        const delBtn = document.getElementById("btn-del-page")
        if (delBtn && page) {
          delBtn.onclick = () => {
            if (!confirm("このLPと紐づくセクション計測を削除しますか？")) return
            state.pages = state.pages.filter((x) => x.id !== page.id)
            state.sections = state.sections.filter((x) => x.pageId !== page.id)
            state.selectedPageId = state.pages[0] ? state.pages[0].id : ""
            persistState()
            closeModal()
            renderAll()
            showToast("LPを削除しました")
          }
        }
        document.getElementById("page-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const item = {
            id: isEdit ? page.id : uid("lp"),
            name: String(fd.get("name")).trim(),
            url: String(fd.get("url")).trim(),
            device: String(fd.get("device")),
            monthlyPv: num(fd.get("monthlyPv")),
            monthlyCv: num(fd.get("monthlyCv")),
            updatedAt: todayIso(),
          }
          if (isEdit) {
            state.pages = state.pages.map((x) => (x.id === page.id ? item : x))
          } else {
            state.pages.push(item)
            state.selectedPageId = item.id
          }
          persistState()
          closeModal()
          renderAll()
          showToast(isEdit ? "LP情報を更新しました" : "LPを追加しました")
        }
      },
    )
  }

  function openSectionModal(sec) {
    const isEdit = Boolean(sec)
    const nextOrder = state.sections.filter((s) => s.pageId === state.selectedPageId).length + 1
    openModal(
      isEdit ? "セクション計測値を編集" : "セクション計測値を追加",
      `
        <form id="sec-form" class="form-grid">
          <div class="form-row">
            <div class="form-field">
              <label>表示順</label>
              <input type="number" name="order" min="1" value="${sec ? num(sec.order) : nextOrder}" />
            </div>
            <div class="form-field">
              <label>セクション名 *</label>
              <input type="text" name="name" required value="${esc(sec ? sec.name : "")}" placeholder="例：04. 料金プラン比較表" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>スクロール到達率（%）</label>
              <input type="number" name="reachRate" min="0" max="100" step="1" value="${sec ? num(sec.reachRate) : 55}" />
            </div>
            <div class="form-field">
              <label>区間離脱率（%）</label>
              <input type="number" name="dropRate" min="0" max="100" step="1" value="${sec ? num(sec.dropRate) : 15}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>平均熟読時間（秒）</label>
              <input type="number" name="avgStaySec" min="0" step="0.1" value="${sec ? num(sec.avgStaySec) : 14.5}" />
            </div>
            <div class="form-field">
              <label>クリック数（回）</label>
              <input type="number" name="clickCount" min="0" value="${sec ? num(sec.clickCount) : 180}" />
            </div>
          </div>
          <div class="form-field">
            <label>気づき・改善メモ</label>
            <textarea name="memo" rows="3" placeholder="どこで手が止まっているか、次に試したい修正案など">${esc(sec ? sec.memo : "")}</textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("sec-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const item = {
            id: isEdit ? sec.id : uid("sec"),
            pageId: isEdit ? sec.pageId : state.selectedPageId,
            order: num(fd.get("order")) || 1,
            name: String(fd.get("name")).trim(),
            reachRate: Math.max(0, Math.min(100, num(fd.get("reachRate")))),
            dropRate: Math.max(0, Math.min(100, num(fd.get("dropRate")))),
            avgStaySec: Math.max(0, num(fd.get("avgStaySec"))),
            clickCount: Math.max(0, num(fd.get("clickCount"))),
            memo: String(fd.get("memo")).trim(),
          }
          if (isEdit) {
            state.sections = state.sections.map((x) => (x.id === sec.id ? item : x))
          } else {
            state.sections.push(item)
          }
          persistState()
          closeModal()
          renderHeatmapTab()
          showToast(isEdit ? "セクションを更新しました" : "セクションを追加しました")
        }
      },
    )
  }

  function renderAbTestTab() {
    const container = document.getElementById("tab-abtest")
    const runningCount = state.abTests.filter((t) => t.status === "running").length
    const winnerCount = state.abTests.filter((t) => t.status === "winner").length
    const totalSessions = state.abTests.reduce(
      (s, t) => s + num(t.variantASessions) + num(t.variantBSessions),
      0,
    )
    const lifts = state.abTests.map((t) => evaluateAbTest(t).liftPct)
    const avgLift = lifts.length ? lifts.reduce((a, b) => a + b, 0) / lifts.length : 0

    const filtered = state.abTests.filter((t) =>
      abFilterStatus === "all" ? true : t.status === abFilterStatus,
    )

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">検証中テスト</div>
          <div class="kpi-value primary">${fmtInt(runningCount)} 本</div>
          <div class="kpi-sub">同時進行中のA/B実験</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">勝ちパターン確定</div>
          <div class="kpi-value success">${fmtInt(winnerCount)} 本</div>
          <div class="kpi-sub">本番LPへ反映済み</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均CVR改善率（B/A比）</div>
          <div class="kpi-value ${avgLift >= 0 ? "success" : "danger"}">${avgLift >= 0 ? "+" : ""}${avgLift.toFixed(1)}%</div>
          <div class="kpi-sub">全テストの改善リフト平均</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計検証セッション</div>
          <div class="kpi-value">${fmtInt(totalSessions)}</div>
          <div class="kpi-sub">A案＋B案の合算</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="filter-group">
            <label for="ab-filter" style="font-weight:700;font-size:0.86rem;">ステータス絞込：</label>
            <select id="ab-filter">
              <option value="all" ${abFilterStatus === "all" ? "selected" : ""}>すべて（${state.abTests.length}）</option>
              <option value="running" ${abFilterStatus === "running" ? "selected" : ""}>検証中</option>
              <option value="winner" ${abFilterStatus === "winner" ? "selected" : ""}>勝ちパターン確定</option>
              <option value="planned" ${abFilterStatus === "planned" ? "selected" : ""}>検証予定</option>
              <option value="stopped" ${abFilterStatus === "stopped" ? "selected" : ""}>中止・見送り</option>
            </select>
          </div>
          <div class="filter-group">
            <button type="button" class="btn btn-primary" id="btn-add-ab">＋ 新規A/Bテストを登録</button>
          </div>
        </div>

        <div class="test-list">
          ${
            filtered.length === 0
              ? `<p style="color:var(--text-muted);font-size:0.88rem;">該当するA/Bテストがありません。</p>`
              : filtered
                  .map((t) => {
                    const page = state.pages.find((p) => p.id === t.pageId)
                    const ev = evaluateAbTest(t)
                    const st = TEST_STATUS_META[t.status] || TEST_STATUS_META.running
                    return `
                      <div class="test-card">
                        <div class="test-top">
                          <div>
                            <h3 class="test-title">${esc(t.name)}</h3>
                            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">
                              対象LP：${esc(page ? page.name : "未指定")} ／ 開始日：${esc(t.startDate)}
                            </div>
                          </div>
                          <div class="filter-group">
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                            <span class="badge ${ev.badgeClass}">${ev.label}</span>
                          </div>
                        </div>
                        <p class="test-hypothesis"><strong>仮説：</strong>${esc(t.hypothesis)}</p>
                        <div class="variant-grid">
                          <div class="variant-box ${ev.winner === "A" && ev.confidence >= 95 ? "is-winner" : ""}">
                            <div class="variant-name">${esc(t.variantAName)}</div>
                            <div class="variant-metrics">
                              <span>セッション：<strong>${fmtInt(t.variantASessions)}</strong></span>
                              <span>CV：<strong>${fmtInt(t.variantAConversions)}</strong></span>
                              <span class="variant-cvr">CVR ${fmtPct(ev.rA, 2)}</span>
                            </div>
                          </div>
                          <div class="variant-box ${ev.winner === "B" && ev.confidence >= 95 ? "is-winner" : ""}">
                            <div class="variant-name">${esc(t.variantBName)}</div>
                            <div class="variant-metrics">
                              <span>セッション：<strong>${fmtInt(t.variantBSessions)}</strong></span>
                              <span>CV：<strong>${fmtInt(t.variantBConversions)}</strong></span>
                              <span class="variant-cvr">CVR ${fmtPct(ev.rB, 2)}</span>
                            </div>
                          </div>
                        </div>
                        <div class="test-footer">
                          <div>
                            改善リフト：<strong>${ev.liftPct >= 0 ? "+" : ""}${ev.liftPct.toFixed(1)}%</strong>
                            ${t.notes ? ` ／ メモ：${esc(t.notes)}` : ""}
                          </div>
                          <div class="filter-group">
                            <button type="button" class="btn btn-sm" data-edit-ab="${esc(t.id)}">数値更新・編集</button>
                            <button type="button" class="btn btn-sm btn-danger" data-del-ab="${esc(t.id)}">削除</button>
                          </div>
                        </div>
                      </div>
                    `
                  })
                  .join("")
          }
        </div>
      </div>
    `

    document.getElementById("ab-filter").onchange = (e) => {
      abFilterStatus = e.target.value
      renderAbTestTab()
    }
    document.getElementById("btn-add-ab").onclick = () => openAbModal(null)
    container.querySelectorAll("[data-edit-ab]").forEach((btn) => {
      btn.onclick = () => {
        const item = state.abTests.find((x) => x.id === btn.dataset.editAb)
        if (item) openAbModal(item)
      }
    })
    container.querySelectorAll("[data-del-ab]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("このA/Bテストを削除しますか？")) return
        state.abTests = state.abTests.filter((x) => x.id !== btn.dataset.delAb)
        persistState()
        renderAbTestTab()
        showToast("A/Bテストを削除しました")
      }
    })
  }

  function openAbModal(test) {
    const isEdit = Boolean(test)
    openModal(
      isEdit ? "A/Bテストの数値を更新・編集" : "新規A/Bテストを登録",
      `
        <form id="ab-form" class="form-grid">
          <div class="form-field">
            <label>テスト名 *</label>
            <input type="text" name="name" required value="${esc(test ? test.name : "")}" placeholder="例：FVボタンの色・文言テスト" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>対象LP</label>
              <select name="pageId">
                ${state.pages
                  .map(
                    (p) =>
                      `<option value="${esc(p.id)}" ${test && test.pageId === p.id ? "selected" : ""}>${esc(p.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-field">
              <label>ステータス</label>
              <select name="status">
                ${Object.entries(TEST_STATUS_META)
                  .map(
                    ([k, v]) =>
                      `<option value="${k}" ${test && test.status === k ? "selected" : ""}>${v.label}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-field">
            <label>改善仮説</label>
            <textarea name="hypothesis" rows="2">${esc(test ? test.hypothesis : "")}</textarea>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>A案（現行）名</label>
              <input type="text" name="variantAName" value="${esc(test ? test.variantAName : "A：現行パターン")}" />
            </div>
            <div class="form-field">
              <label>B案（改善）名</label>
              <input type="text" name="variantBName" value="${esc(test ? test.variantBName : "B：改善パターン")}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>A案セッション数</label>
              <input type="number" name="variantASessions" min="0" value="${test ? num(test.variantASessions) : 1000}" />
            </div>
            <div class="form-field">
              <label>A案CV数</label>
              <input type="number" name="variantAConversions" min="0" value="${test ? num(test.variantAConversions) : 20}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>B案セッション数</label>
              <input type="number" name="variantBSessions" min="0" value="${test ? num(test.variantBSessions) : 1000}" />
            </div>
            <div class="form-field">
              <label>B案CV数</label>
              <input type="number" name="variantBConversions" min="0" value="${test ? num(test.variantBConversions) : 32}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>開始日</label>
              <input type="date" name="startDate" value="${esc(test ? test.startDate : todayIso())}" />
            </div>
            <div class="form-field">
              <label>検証メモ</label>
              <input type="text" name="notes" value="${esc(test ? test.notes : "")}" />
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存して有意差を再計算</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("ab-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const item = {
            id: isEdit ? test.id : uid("ab"),
            pageId: String(fd.get("pageId")),
            name: String(fd.get("name")).trim(),
            hypothesis: String(fd.get("hypothesis")).trim(),
            status: String(fd.get("status")),
            variantAName: String(fd.get("variantAName")).trim(),
            variantASessions: num(fd.get("variantASessions")),
            variantAConversions: num(fd.get("variantAConversions")),
            variantBName: String(fd.get("variantBName")).trim(),
            variantBSessions: num(fd.get("variantBSessions")),
            variantBConversions: num(fd.get("variantBConversions")),
            startDate: String(fd.get("startDate")) || todayIso(),
            notes: String(fd.get("notes")).trim(),
          }
          if (isEdit) {
            state.abTests = state.abTests.map((x) => (x.id === test.id ? item : x))
          } else {
            state.abTests.unshift(item)
          }
          persistState()
          closeModal()
          renderAbTestTab()
          showToast(isEdit ? "A/Bテストを更新しました" : "A/Bテストを登録しました")
        }
      },
    )
  }

  function buildPopupSnippet(p) {
    const triggerCode =
      p.trigger === "scroll_50"
        ? `window.addEventListener("scroll", function onS(){ if((window.scrollY+window.innerHeight)/document.body.scrollHeight > 0.5){ show(); window.removeEventListener("scroll", onS); }});`
        : p.trigger === "stay_25s"
          ? `setTimeout(show, 25000);`
          : p.trigger === "repeat_visit"
            ? `var k="seen_lp_v1"; if(localStorage.getItem(k)){ setTimeout(show, 3000); } localStorage.setItem(k,"1");`
            : `document.addEventListener("mouseleave", function onL(e){ if(e.clientY < 10){ show(); document.removeEventListener("mouseleave", onL); }});`

    return `<!-- 軽量Web接客ポップアップ：${p.name} -->
<script>
(function(){
  if (sessionStorage.getItem("popup_closed_${p.id}")) return;
  function show(){
    if (document.getElementById("jg-pop-${p.id}")) return;
    var box = document.createElement("div");
    box.id = "jg-pop-${p.id}";
    box.style.cssText = "position:fixed;right:16px;bottom:16px;max-width:340px;background:#fff;border:2px solid #0f766e;border-radius:12px;padding:16px;box-shadow:0 12px 28px rgba(0,0,0,.18);z-index:9999;font-family:sans-serif;";
    box.innerHTML = '<div style="font-weight:700;font-size:15px;margin-bottom:6px;">${p.headline.replace(/'/g, "\\'")}</div>'
      + '<div style="font-size:13px;color:#475569;margin-bottom:12px;">${p.body.replace(/'/g, "\\'")}</div>'
      + '<div style="display:flex;gap:8px;align-items:center;">'
      + '<a href="${p.ctaUrl}" style="flex:1;text-align:center;background:#0f766e;color:#fff;padding:8px 12px;border-radius:8px;text-decoration:none;font-weight:700;font-size:13px;">${p.ctaText.replace(/'/g, "\\'")}</a>'
      + '<button type="button" id="jg-close-${p.id}" style="border:1px solid #cbd5e1;background:#f8fafc;padding:8px 10px;border-radius:8px;cursor:pointer;">閉じる</button></div>';
    document.body.appendChild(box);
    document.getElementById("jg-close-${p.id}").onclick = function(){ sessionStorage.setItem("popup_closed_${p.id}","1"); box.remove(); };
  }
  ${triggerCode}
})();
</script>`
  }

  function renderPopupTab() {
    const container = document.getElementById("tab-popup")
    const activeCount = state.popups.filter((p) => p.active).length
    const totalImp = state.popups.reduce((s, p) => s + num(p.impressions), 0)
    const totalClicks = state.popups.reduce((s, p) => s + num(p.clicks), 0)
    const avgCtr = pct(totalClicks, totalImp)

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働中シナリオ</div>
          <div class="kpi-value primary">${fmtInt(activeCount)} / ${fmtInt(state.popups.length)} 本</div>
          <div class="kpi-sub">ON/OFFをワンクリック切替</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計表示回数</div>
          <div class="kpi-value">${fmtInt(totalImp)} 回</div>
          <div class="kpi-sub">対象LPでの接客表示合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計CTAクリック</div>
          <div class="kpi-value success">${fmtInt(totalClicks)} 回</div>
          <div class="kpi-sub">離脱ユーザーからの救済数</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均クリック率（CTR）</div>
          <div class="kpi-value primary">${fmtPct(avgCtr, 2)}</div>
          <div class="kpi-sub">目安5%以上で高反応</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div>
            <h2 class="card-title">Web接客・ポップアップ設計ボード</h2>
            <p class="card-subtitle">自社サイトに貼り付ける軽量ポップアップの条件・文言を管理し、コピペ用スニペットを即出力できます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-popup">＋ 接客シナリオを追加</button>
        </div>

        <div class="popup-list">
          ${state.popups
            .map((p) => {
              const ctr = pct(p.clicks, p.impressions)
              return `
                <div class="popup-card">
                  <div class="test-top">
                    <div>
                      <h3 class="test-title">${esc(p.name)}</h3>
                      <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">
                        表示条件：<strong>${esc(TRIGGER_LABELS[p.trigger] || p.trigger)}</strong> ／ 対象URL：<code>${esc(p.pageUrlPattern)}</code>
                      </div>
                    </div>
                    <div class="filter-group">
                      <span class="badge ${p.active ? "badge-success" : "badge-muted"}">${p.active ? "稼働中" : "一時停止"}</span>
                      <span class="badge badge-info">CTR ${fmtPct(ctr, 2)}（${fmtInt(p.clicks)}/${fmtInt(p.impressions)}）</span>
                    </div>
                  </div>
                  <div class="popup-preview">
                    <div class="popup-preview-head">${esc(p.headline)}</div>
                    <div class="popup-preview-body">${esc(p.body)}</div>
                    <span class="popup-preview-cta">${esc(p.ctaText)}</span>
                  </div>
                  <div class="filter-group" style="justify-content:flex-end;">
                    <button type="button" class="btn btn-sm" data-toggle-pop="${esc(p.id)}">${p.active ? "停止にする" : "稼働にする"}</button>
                    <button type="button" class="btn btn-sm btn-primary" data-code-pop="${esc(p.id)}">📋 設置タグを生成</button>
                    <button type="button" class="btn btn-sm" data-edit-pop="${esc(p.id)}">編集</button>
                    <button type="button" class="btn btn-sm btn-danger" data-del-pop="${esc(p.id)}">削除</button>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
      </div>
    `

    document.getElementById("btn-add-popup").onclick = () => openPopupModal(null)
    container.querySelectorAll("[data-toggle-pop]").forEach((btn) => {
      btn.onclick = () => {
        state.popups = state.popups.map((x) =>
          x.id === btn.dataset.togglePop ? { ...x, active: !x.active } : x,
        )
        persistState()
        renderPopupTab()
        showToast("稼働ステータスを切り替えました")
      }
    })
    container.querySelectorAll("[data-code-pop]").forEach((btn) => {
      btn.onclick = () => {
        const pop = state.popups.find((x) => x.id === btn.dataset.codePop)
        if (!pop) return
        const code = buildPopupSnippet(pop)
        openModal(
          `設置用軽量タグ：${pop.name}`,
          `
            <p style="font-size:0.84rem;color:var(--text-muted);margin-top:0;">自社LPの &lt;/body&gt; 直前に貼るだけで動作する軽量JavaScriptです（外部課金ゼロ・PV上限なし）。</p>
            <pre class="code-block" id="snippet-pre">${esc(code)}</pre>
            <div class="modal-actions">
              <button type="button" class="btn btn-primary" id="btn-copy-snip">📋 コードをコピー</button>
              <button type="button" class="btn" id="btn-close-snip">閉じる</button>
            </div>
          `,
          () => {
            document.getElementById("btn-close-snip").onclick = closeModal
            document.getElementById("btn-copy-snip").onclick = async () => {
              try {
                await navigator.clipboard.writeText(code)
                showToast("設置タグをクリップボードにコピーしました")
              } catch (_) {
                showToast("手動で選択してコピーしてください")
              }
            }
          },
        )
      }
    })
    container.querySelectorAll("[data-edit-pop]").forEach((btn) => {
      btn.onclick = () => {
        const pop = state.popups.find((x) => x.id === btn.dataset.editPop)
        if (pop) openPopupModal(pop)
      }
    })
    container.querySelectorAll("[data-del-pop]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("このWeb接客シナリオを削除しますか？")) return
        state.popups = state.popups.filter((x) => x.id !== btn.dataset.delPop)
        persistState()
        renderPopupTab()
        showToast("Web接客シナリオを削除しました")
      }
    })
  }

  function openPopupModal(pop) {
    const isEdit = Boolean(pop)
    openModal(
      isEdit ? "Web接客シナリオを編集" : "Web接客シナリオを追加",
      `
        <form id="pop-form" class="form-grid">
          <div class="form-field">
            <label>シナリオ名 *</label>
            <input type="text" name="name" required value="${esc(pop ? pop.name : "")}" placeholder="例：料金表離脱時の資料案内" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>対象URLパターン</label>
              <input type="text" name="pageUrlPattern" value="${esc(pop ? pop.pageUrlPattern : "/lp/*")}" />
            </div>
            <div class="form-field">
              <label>表示トリガー</label>
              <select name="trigger">
                ${Object.entries(TRIGGER_LABELS)
                  .map(
                    ([k, v]) =>
                      `<option value="${k}" ${pop && pop.trigger === k ? "selected" : ""}>${v}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="form-field">
            <label>ポップアップ見出し *</label>
            <input type="text" name="headline" required value="${esc(pop ? pop.headline : "")}" />
          </div>
          <div class="form-field">
            <label>本文</label>
            <textarea name="body" rows="2">${esc(pop ? pop.body : "")}</textarea>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>CTAボタン文言</label>
              <input type="text" name="ctaText" value="${esc(pop ? pop.ctaText : "無料で資料を受け取る")}" />
            </div>
            <div class="form-field">
              <label>遷移先URL</label>
              <input type="text" name="ctaUrl" value="${esc(pop ? pop.ctaUrl : "/contact")}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label>表示回数（実績）</label>
              <input type="number" name="impressions" min="0" value="${pop ? num(pop.impressions) : 500}" />
            </div>
            <div class="form-field">
              <label>クリック数（実績）</label>
              <input type="number" name="clicks" min="0" value="${pop ? num(pop.clicks) : 35}" />
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("pop-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const item = {
            id: isEdit ? pop.id : uid("pop"),
            name: String(fd.get("name")).trim(),
            pageUrlPattern: String(fd.get("pageUrlPattern")).trim() || "/lp/*",
            trigger: String(fd.get("trigger")),
            headline: String(fd.get("headline")).trim(),
            body: String(fd.get("body")).trim(),
            ctaText: String(fd.get("ctaText")).trim() || "詳細を見る",
            ctaUrl: String(fd.get("ctaUrl")).trim() || "/",
            impressions: num(fd.get("impressions")),
            clicks: num(fd.get("clicks")),
            active: isEdit ? pop.active : true,
          }
          if (isEdit) {
            state.popups = state.popups.map((x) => (x.id === pop.id ? item : x))
          } else {
            state.popups.unshift(item)
          }
          persistState()
          closeModal()
          renderPopupTab()
          showToast(isEdit ? "シナリオを更新しました" : "シナリオを追加しました")
        }
      },
    )
  }

  function renderDataTab() {
    const container = document.getElementById("tab-data")
    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">📁 PCフォルダへの自動保存（Chrome／Edge対応）</h2>
          <p class="card-subtitle">ブラウザの履歴削除による消失を防ぐため、指定フォルダに <code>${SAVE_FILENAME}</code> を毎回自動保存できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn btn-primary" id="btn-data-pick">📁 保存先フォルダを選ぶ</button>
            ${fsConnected ? `<button type="button" class="btn" id="btn-data-disconnect">連携を解除</button>` : ""}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">📊 Excel対応CSVエクスポート＆取込</h2>
          <p class="card-subtitle">UTF-8（BOM付き）で書き出し・取込できるため、Excelで加工したLP計測値もそのまま反映できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn" id="btn-csv-heat">🔥 ヒートマップCSV出力</button>
            <button type="button" class="btn" id="btn-csv-ab">🧪 A/BテストCSV出力</button>
            <button type="button" class="btn" id="btn-csv-pop">💬 Web接客CSV出力</button>
            <label class="btn btn-primary" style="cursor:pointer;">
              ⬆️ ヒートマップCSV取込
              <input type="file" id="input-csv-import" accept=".csv,text/csv" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">💾 JSONバックアップ＆復元</h2>
          <p class="card-subtitle">全LP・セクション・A/Bテスト・Web接客データを丸ごと保存し、別のPCやブラウザへ復元できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn btn-primary" id="btn-json-export">⬇️ JSONバックアップ保存</button>
            <label class="btn" style="cursor:pointer;">
              ⬆️ JSONファイルから復元
              <input type="file" id="input-json-import" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">🔄 サンプル再投入・データ初期化</h2>
          <p class="card-subtitle">動作検証用にサンプルデータを戻すか、自社データ入力用に空の状態へ初期化できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn" id="btn-load-sample">🧪 サンプルデータを再投入</button>
            <button type="button" class="btn btn-danger" id="btn-reset-all">🗑️ 全データを初期化</button>
          </div>
        </div>
      </div>
    `

    document.getElementById("btn-data-pick").onclick = pickFolder
    const disBtn = document.getElementById("btn-data-disconnect")
    if (disBtn) disBtn.onclick = disconnectFolder
    document.getElementById("btn-csv-heat").onclick = exportSectionsCsv
    document.getElementById("btn-csv-ab").onclick = exportAbCsv
    document.getElementById("btn-csv-pop").onclick = exportPopupCsv
    document.getElementById("input-csv-import").onchange = (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => importSectionsCsv(String(reader.result || ""))
      reader.readAsText(file)
      e.target.value = ""
    }
    document.getElementById("btn-json-export").onclick = exportJsonBackup

    document.getElementById("input-json-import").onchange = (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result))
          if (!parsed || !Array.isArray(parsed.pages)) {
            showToast("JSON形式が正しくありません")
            return
          }
          state = {
            version: 1,
            updatedAt: todayIso(),
            selectedPageId: parsed.selectedPageId || (parsed.pages[0] && parsed.pages[0].id) || "",
            pages: parsed.pages || [],
            sections: parsed.sections || [],
            abTests: parsed.abTests || [],
            popups: parsed.popups || [],
          }
          persistState()
          renderAll()
          showToast("JSONバックアップからデータを復元しました")
        } catch (_) {
          showToast("JSONの読み込みに失敗しました")
        }
      }
      reader.readAsText(file)
      e.target.value = ""
    }

    document.getElementById("btn-load-sample").onclick = () => {
      if (!confirm("現在のデータを上書きしてサンプルデータを再投入しますか？")) return
      state = createSampleData()
      persistState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    }

    document.getElementById("btn-reset-all").onclick = () => {
      if (!confirm("本当に全データを初期化しますか？（バックアップ済みかご確認ください）")) return
      state = {
        version: 1,
        updatedAt: todayIso(),
        selectedPageId: "",
        pages: [],
        sections: [],
        abTests: [],
        popups: [],
      }
      persistState()
      renderAll()
      showToast("全データを初期化しました")
    }
  }

  function renderAll() {
    renderStorageBar()
    renderHeatmapTab()
    renderAbTestTab()
    renderPopupTab()
    renderDataTab()
  }

  function initTabs() {
    const btns = document.querySelectorAll(".tab-btn")
    btns.forEach((btn) => {
      btn.onclick = () => {
        activeTab = btn.dataset.tab
        btns.forEach((b) => b.classList.toggle("active", b === btn))
        document.querySelectorAll(".tab-panel").forEach((panel) => {
          panel.classList.toggle("hidden", panel.id !== `tab-${activeTab}`)
        })
      }
    })
  }

  loadLocalState()
  initTabs()
  renderAll()
  initFolderHandle()
})()
