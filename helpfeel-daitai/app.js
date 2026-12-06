;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_helpfeel_daitai_v1"
  const FS_DB_NAME = "helpfeel-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "helpfeel-daitai-data.json"

  // Built-in synonym expansion groups for Japanese orthographic / spoken-language normalization
  const SYNONYM_GROUPS = [
    ["領収書", "りょうしゅうしょ", "レシート", "インボイス", "適格請求書", "請求書", "明細"],
    [
      "解約",
      "かいやく",
      "退会",
      "たいかい",
      "キャンセル",
      "やめたい",
      "辞めたい",
      "停止",
      "解約したい",
    ],
    [
      "ログイン",
      "ろぐいん",
      "サインイン",
      "入れない",
      "はいれない",
      "パスワード",
      "パス忘れ",
      "PW",
      "認証",
    ],
    [
      "クレジットカード",
      "クレカ",
      "カード",
      "支払",
      "しはらい",
      "決済",
      "けっさい",
      "引き落とし",
      "口座振替",
      "請求払",
    ],
    [
      "プラン変更",
      "アップグレード",
      "ダウングレード",
      "人数追加",
      "アカウント追加",
      "ID追加",
      "料金変更",
    ],
    ["返金", "へんきん", "日割り", "ひわり", "キャンセル料", "払い戻し"],
    ["データ移行", "インポート", "CSV", "エクスポート", "バックアップ", "引き継ぎ", "ダウンロード"],
    ["スマホ", "スマートフォン", "iPhone", "Android", "アプリ", "モバイル", "携帯"],
  ]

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

  function normalizeText(str) {
    return String(str || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
      .replace(/[？?！!。、.,・／/「」『』（）()【】\s　]+/g, " ")
      .trim()
  }

  function expandQueryTokens(rawQuery) {
    const norm = normalizeText(rawQuery)
    if (!norm) return []
    const baseTokens = norm.split(" ").filter(Boolean)
    const expanded = new Set(baseTokens)
    for (const token of baseTokens) {
      for (const group of SYNONYM_GROUPS) {
        const normGroup = group.map(normalizeText)
        if (normGroup.some((g) => token.includes(g) || g.includes(token))) {
          normGroup.forEach((g) => expanded.add(g))
        }
      }
    }
    return [...expanded]
  }

  function createSampleData() {
    const today = todayIso()
    return {
      version: 1,
      updatedAt: today,
      costConfig: {
        monthlyInquiries: 320,
        deflectionPct: 45,
        costPerTicketYen: 850,
      },
      faqs: [
        {
          id: "faq-1",
          category: "請求・領収書",
          title: "インボイス対応の領収書・請求書はどこから発行できますか？",
          answer:
            "管理画面の「契約・お支払い」→「請求履歴」から、適格請求書発行事業者登録番号（T番号）入りのPDFをいつでもダウンロードできます。\n宛名変更が必要な場合は、同画面の「請求先情報」を更新したあとに再発行ボタンを押してください。",
          variants: [
            "領収書が出ない",
            "領収書を発行したい",
            "インボイス番号が載ったレシート",
            "適格請求書のPDFダウンロード",
            "経理に提出する明細がほしい",
          ],
          status: "published",
          views: 412,
          helpful: 148,
          unhelpful: 9,
          updatedAt: today,
        },
        {
          id: "faq-2",
          category: "ログイン・アカウント",
          title: "パスワードを忘れてログインできない場合の再設定手順",
          answer:
            "ログイン画面の下部にある「パスワードをお忘れですか？」から登録メールアドレスを入力してください。\n5分以内に再設定リンクが届きます。届かない場合は迷惑メールフォルダと、旧メールアドレスで登録していないかをご確認ください。",
          variants: [
            "ログインできない",
            "パス忘れ",
            "PWリセットしたい",
            "サインインエラーで入れない",
            "認証メールが届かない",
          ],
          status: "published",
          views: 365,
          helpful: 118,
          unhelpful: 14,
          updatedAt: today,
        },
        {
          id: "faq-3",
          category: "契約・解約",
          title: "解約（退会）の手続き方法と日割り返金の有無について",
          answer:
            "解約は管理画面の「契約設定」→「プラン解約」から、次回更新日の3営業日前までオンラインで完結できます（電話連絡は不要です）。\n月額プランの途中解約による日割り返金は行っておりませんが、契約期間満了日までは引き続き全機能をご利用いただけます。",
          variants: [
            "やめたい",
            "解約したい",
            "退会手続きはどこ",
            "キャンセル方法",
            "今月で止めると日割りになるか",
          ],
          status: "published",
          views: 298,
          helpful: 102,
          unhelpful: 11,
          updatedAt: today,
        },
        {
          id: "faq-4",
          category: "お支払い",
          title: "クレジットカードの変更や請求書払い（銀行振込）への切替方法",
          answer:
            "「契約・お支払い」→「支払い方法」から新しいクレジットカードを登録できます。VISA・Mastercard・JCB・AMEXに対応しています。\n法人向け年額プランでは請求書払い（翌月末銀行振込）への切替も可能です。",
          variants: [
            "クレカ変更したい",
            "カードの有効期限切れ",
            "決済エラーになった",
            "銀行振込に切り替えたい",
            "請求書払いはできるか",
          ],
          status: "published",
          views: 244,
          helpful: 89,
          unhelpful: 6,
          updatedAt: today,
        },
        {
          id: "faq-5",
          category: "プラン・人数追加",
          title: "社員やアルバイトのアカウント（ID）を追加・削除する方法",
          answer:
            "管理者権限で「メンバー管理」→「メンバーを招待」からメールアドレスを入力すると即座に招待リンクが送られます。\n退職された方のアカウントを無効化すると、翌月の課金対象ID数から自動的に外れます。",
          variants: [
            "人数を増やしたい",
            "アカウント追加",
            "新入社員のID発行",
            "退職者のアカウント削除",
            "プランアップグレードの料金",
          ],
          status: "published",
          views: 196,
          helpful: 74,
          unhelpful: 8,
          updatedAt: today,
        },
        {
          id: "faq-6",
          category: "データ管理・CSV",
          title: "CSVデータの取り込み（インポート）で文字化けするときの対処法",
          answer:
            "Excelで作成したCSVはShift-JIS形式で保存されることがあるため、「CSV UTF-8（コンマ区切り）」形式で保存し直してからアップロードしてください。\n1行目の見出し名に余計なスペースが入っているとエラーになるため、テンプレートCSVの利用を推奨します。",
          variants: [
            "CSVアップロードエラー",
            "Excel取り込みで文字化けする",
            "データのエクスポート方法",
            "バックアップを取りたい",
            "他社ツールからのデータ移行",
          ],
          status: "published",
          views: 184,
          helpful: 51,
          unhelpful: 19,
          updatedAt: today,
        },
      ],
      searchLogs: [
        { id: "lg-1", query: "領収書出ない", hits: 1, date: today, resolved: true },
        { id: "lg-2", query: "やめたい", hits: 1, date: today, resolved: true },
        { id: "lg-3", query: "二段階認証 解除 機種変更", hits: 0, date: today, resolved: false },
        { id: "lg-4", query: "APIキー 発行 権限", hits: 0, date: today, resolved: false },
        { id: "lg-5", query: "SSO SAML 連携 対応", hits: 0, date: today, resolved: false },
        { id: "lg-6", query: "クレカ変更", hits: 1, date: today, resolved: true },
      ],
    }
  }

  let state = createSampleData()
  let activeTab = "search"
  let searchQuery = ""
  let openFaqId = "faq-1"
  let articleCatFilter = "all"
  let dirHandle = null
  let fsConnected = false
  let fsNeedsReconnect = false
  let lastSavedTime = ""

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
      const fh = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
      const w = await fh.createWritable()
      await w.write(JSON.stringify(state, null, 2))
      await w.close()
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
      if (parsed && Array.isArray(parsed.faqs)) {
        state = { ...createSampleData(), ...parsed }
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
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.faqs)) {
            state = { ...createSampleData(), ...parsed }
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
    showToast("PCフォルダ連携を解除しました")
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

  function exportFaqCsv() {
    const header = [
      "カテゴリ",
      "質問タイトル",
      "回答本文",
      "言い換えパターン（|区切り）",
      "ステータス",
      "閲覧数",
      "解決",
      "未解決",
    ]
    const rows = state.faqs.map((f) =>
      [
        f.category,
        f.title,
        f.answer,
        (f.variants || []).join("|"),
        f.status,
        f.views,
        f.helpful,
        f.unhelpful,
      ]
        .map(toCsvCell)
        .join(","),
    )
    downloadBlob(
      `helpfeel-faq-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    )
    showToast("FAQ記事＆言い換え辞書CSVを出力しました")
  }

  function exportLogsCsv() {
    const header = ["日付", "検索キーワード", "ヒット数", "判定"]
    const rows = state.searchLogs.map((l) =>
      [l.date, l.query, l.hits, l.hits === 0 ? "0件ヒット（要追加）" : "ヒット済"]
        .map(toCsvCell)
        .join(","),
    )
    downloadBlob(
      `helpfeel-search-logs-${todayIso()}.csv`,
      "\uFEFF" + [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    )
    showToast("検索ログCSVを出力しました")
  }

  function importFaqCsv(text) {
    const rows = parseCsvRows(text)
    if (rows.length < 2) {
      showToast("CSVにデータ行が見つかりません")
      return
    }
    let added = 0
    for (let i = 1; i < rows.length; i++) {
      const [category, title, answer, variantsStr, status, views, helpful, unhelpful] = rows[i]
      if (!title) continue
      state.faqs.push({
        id: uid("faq"),
        category: (category || "一般").trim(),
        title: title.trim(),
        answer: (answer || "").trim(),
        variants: (variantsStr || "")
          .split(/[|｜、,]/)
          .map((s) => s.trim())
          .filter(Boolean),
        status: status === "draft" ? "draft" : "published",
        views: num(views),
        helpful: num(helpful),
        unhelpful: num(unhelpful),
        updatedAt: todayIso(),
      })
      added++
    }
    persistState()
    renderAll()
    showToast(`CSVから ${added} 件のFAQを取り込みました`)
  }

  function scoreFaq(faq, rawQuery) {
    const qNorm = normalizeText(rawQuery)
    if (!qNorm) return { score: 1, reason: "" }
    const tokens = expandQueryTokens(rawQuery)
    const titleNorm = normalizeText(faq.title)
    const ansNorm = normalizeText(faq.answer)
    const catNorm = normalizeText(faq.category)
    const variantNorms = (faq.variants || []).map((v) => ({ raw: v, norm: normalizeText(v) }))

    let score = 0
    let matchedVariant = ""

    for (const v of variantNorms) {
      if (v.norm.includes(qNorm) || qNorm.includes(v.norm)) {
        score += 45
        matchedVariant = v.raw
      }
    }
    if (titleNorm.includes(qNorm)) score += 40
    if (ansNorm.includes(qNorm)) score += 20

    for (const tk of tokens) {
      if (tk.length < 2) continue
      if (titleNorm.includes(tk)) score += 16
      for (const v of variantNorms) {
        if (v.norm.includes(tk)) {
          score += 18
          if (!matchedVariant) matchedVariant = v.raw
        }
      }
      if (ansNorm.includes(tk)) score += 8
      if (catNorm.includes(tk)) score += 6
    }

    const reason = matchedVariant
      ? `言い換え一致：「${matchedVariant}」`
      : score > 0
        ? "タイトル・本文・同義語一致"
        : ""
    return { score, reason }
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
        <div class="storage-status"><span class="${dotClass}"></span><span>${label}</span></div>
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

  function recordSearch(q, hitCount) {
    const trimmed = String(q || "").trim()
    if (!trimmed) return
    state.searchLogs.unshift({
      id: uid("lg"),
      query: trimmed,
      hits: hitCount,
      date: todayIso(),
      resolved: hitCount > 0,
    })
    if (state.searchLogs.length > 60) state.searchLogs = state.searchLogs.slice(0, 60)
    persistState()
    renderAnalyticsTab()
  }

  function renderSearchResultsOnly() {
    const listEl = document.getElementById("search-results-area")
    if (!listEl) return
    const published = state.faqs.filter((f) => f.status === "published")
    const scored = published
      .map((f) => ({ faq: f, ...scoreFaq(f, searchQuery) }))
      .filter((x) => (searchQuery.trim() ? x.score > 0 : true))
      .sort((a, b) =>
        searchQuery.trim() ? b.score - a.score : num(b.faq.views) - num(a.faq.views),
      )

    if (scored.length === 0) {
      listEl.innerHTML = `
        <div class="card" style="border-color:var(--danger);background:#fff5f5;">
          <h3 class="card-title" style="color:var(--danger);">「${esc(searchQuery)}」に一致するFAQが見つかりませんでした（0件ヒット）</h3>
          <p class="card-subtitle" style="margin-bottom:12px;">この検索語を「0件検索ログ」に記録し、新しいFAQまたは既存FAQの言い換え辞書へ追加すると自己解決率が上がります。</p>
          <div class="filter-group">
            <button type="button" class="btn btn-primary" id="btn-zero-log-add">＋ この検索語からFAQを新規作成</button>
            <button type="button" class="btn" id="btn-zero-record-only">📝 0件ログに記録する</button>
          </div>
        </div>
      `
      document.getElementById("btn-zero-log-add").onclick = () => {
        recordSearch(searchQuery, 0)
        openFaqModal(null, searchQuery)
      }
      document.getElementById("btn-zero-record-only").onclick = () => {
        recordSearch(searchQuery, 0)
        showToast(`「${searchQuery}」を0件検索ログへ記録しました`)
      }
      return
    }

    listEl.innerHTML = `
      <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:10px;">
        ${searchQuery.trim() ? `「<strong>${esc(searchQuery)}</strong>」の検索結果：<strong>${scored.length}件</strong>ヒット（表記ゆれ・同義語展開あり）` : `よく見られている公開FAQ：<strong>${scored.length}件</strong>`}
      </div>
      <div class="faq-list">
        ${scored
          .map(({ faq, reason }) => {
            const isOpen = openFaqId === faq.id || (searchQuery.trim() && scored.length <= 2)
            const totalFb = num(faq.helpful) + num(faq.unhelpful)
            const resRate = pct(faq.helpful, totalFb)
            return `
              <div class="faq-card ${isOpen ? "is-open" : ""}">
                <div class="faq-header" data-toggle-faq="${esc(faq.id)}">
                  <div style="min-width:0;flex:1;">
                    <div class="filter-group" style="margin-bottom:4px;">
                      <span class="badge badge-info">${esc(faq.category)}</span>
                      ${reason ? `<span class="badge badge-success">${esc(reason)}</span>` : ""}
                      <span class="badge badge-muted">解決率 ${totalFb > 0 ? resRate.toFixed(0) : "-"}%</span>
                    </div>
                    <div class="faq-title">${esc(faq.title)}</div>
                  </div>
                  <span style="font-size:0.82rem;color:var(--primary);font-weight:700;">${isOpen ? "▲ 閉じる" : "▼ 回答を見る"}</span>
                </div>
                ${
                  isOpen
                    ? `
                  <div class="faq-answer">${esc(faq.answer)}</div>
                  <div class="variant-tags">
                    <span style="font-size:0.74rem;color:var(--text-muted);font-weight:700;">ヒットする言い換え例：</span>
                    ${(faq.variants || []).map((v) => `<span class="variant-tag">${esc(v)}</span>`).join("")}
                  </div>
                  <div class="feedback-row">
                    <span>この回答で解決しましたか？（閲覧 ${fmtInt(faq.views)}回）</span>
                    <div class="filter-group">
                      <button type="button" class="btn btn-sm" data-fb-yes="${esc(faq.id)}">👍 解決した（${fmtInt(faq.helpful)}）</button>
                      <button type="button" class="btn btn-sm" data-fb-no="${esc(faq.id)}">👎 解決しない（${fmtInt(faq.unhelpful)}）</button>
                    </div>
                  </div>
                `
                    : ""
                }
              </div>
            `
          })
          .join("")}
      </div>
    `

    listEl.querySelectorAll("[data-toggle-faq]").forEach((el) => {
      el.onclick = () => {
        const id = el.dataset.toggleFaq
        openFaqId = openFaqId === id ? "" : id
        if (openFaqId) {
          state.faqs = state.faqs.map((f) => (f.id === id ? { ...f, views: num(f.views) + 1 } : f))
          persistState()
        }
        renderSearchResultsOnly()
      }
    })
    listEl.querySelectorAll("[data-fb-yes]").forEach((btn) => {
      btn.onclick = () => {
        state.faqs = state.faqs.map((f) =>
          f.id === btn.dataset.fbYes ? { ...f, helpful: num(f.helpful) + 1 } : f,
        )
        persistState()
        renderAll()
        showToast("「解決した」フィードバックを反映しました")
      }
    })
    listEl.querySelectorAll("[data-fb-no]").forEach((btn) => {
      btn.onclick = () => {
        state.faqs = state.faqs.map((f) =>
          f.id === btn.dataset.fbNo ? { ...f, unhelpful: num(f.unhelpful) + 1 } : f,
        )
        persistState()
        renderAll()
        showToast("「解決しない」を記録しました（改善対象リストに反映）")
      }
    })
  }

  function renderSearchTab() {
    const container = document.getElementById("tab-search")
    const totalVariants = state.faqs.reduce((s, f) => s + (f.variants || []).length, 0)
    const totalHelpful = state.faqs.reduce((s, f) => s + num(f.helpful), 0)
    const totalUnhelpful = state.faqs.reduce((s, f) => s + num(f.unhelpful), 0)
    const selfSolveRate = pct(totalHelpful, totalHelpful + totalUnhelpful)
    const zeroCount = state.searchLogs.filter((l) => l.hits === 0).length

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">公開FAQ記事数</div>
          <div class="kpi-value primary">${fmtInt(state.faqs.filter((f) => f.status === "published").length)} 記事</div>
          <div class="kpi-sub">記事単価課金なし・無制限登録</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">登録言い換えフレーズ</div>
          <div class="kpi-value">${fmtInt(totalVariants)} 表現</div>
          <div class="kpi-sub">＋同義語辞書で表記ゆれ吸収</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">FAQ自己解決率</div>
          <div class="kpi-value success">${selfSolveRate.toFixed(1)}%</div>
          <div class="kpi-sub">解決${fmtInt(totalHelpful)} / 未解決${fmtInt(totalUnhelpful)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">要改善（0件検索ログ）</div>
          <div class="kpi-value ${zeroCount > 0 ? "danger" : "success"}">${fmtInt(zeroCount)} 件</div>
          <div class="kpi-sub">分析タブから即FAQ追加可能</div>
        </div>
      </div>

      <div class="search-hero">
        <h2 class="card-title">🔍 話し言葉・表記ゆれで今すぐ検索を試す</h2>
        <p class="card-subtitle">「領収書出ない」「やめたい」「パス忘れ」「クレカ変更」など曖昧な言葉でも、同義語展開と言い換え辞書でリアルタイムにヒットします。</p>
        <div class="search-bar-row">
          <input
            type="text"
            id="faq-search-input"
            class="search-input"
            value="${esc(searchQuery)}"
            placeholder="困っていることをそのまま入力（例：領収書出ない、やめたい、文字化け）"
          />
          <button type="button" class="btn btn-primary" id="btn-log-search">検索ログに記録</button>
          ${searchQuery ? `<button type="button" class="btn" id="btn-clear-search">クリア</button>` : ""}
        </div>
        <div class="chip-row">
          <span style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">お試し検索：</span>
          ${["領収書出ない", "やめたい", "パス忘れ", "クレカ変更", "文字化け", "二段階認証"]
            .map(
              (w) => `<button type="button" class="chip" data-chip="${esc(w)}">${esc(w)}</button>`,
            )
            .join("")}
        </div>
      </div>

      <div id="search-results-area"></div>
    `

    const input = document.getElementById("faq-search-input")
    input.oninput = () => {
      searchQuery = input.value
      renderSearchResultsOnly()
    }
    document.getElementById("btn-log-search").onclick = () => {
      if (!searchQuery.trim()) return
      const hits = state.faqs.filter(
        (f) => f.status === "published" && scoreFaq(f, searchQuery).score > 0,
      ).length
      recordSearch(searchQuery, hits)
      showToast(`検索語「${searchQuery}」（${hits}件ヒット）をログに記録しました`)
    }
    const clearBtn = document.getElementById("btn-clear-search")
    if (clearBtn) {
      clearBtn.onclick = () => {
        searchQuery = ""
        renderSearchTab()
      }
    }
    container.querySelectorAll("[data-chip]").forEach((btn) => {
      btn.onclick = () => {
        searchQuery = btn.dataset.chip
        renderSearchTab()
      }
    })

    renderSearchResultsOnly()
  }

  function renderArticlesTab() {
    const container = document.getElementById("tab-articles")
    const categories = [...new Set(state.faqs.map((f) => f.category))]
    const filtered = state.faqs.filter((f) =>
      articleCatFilter === "all" ? true : f.category === articleCatFilter,
    )

    container.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <div class="filter-group">
            <label for="cat-filter" style="font-weight:700;font-size:0.86rem;">カテゴリ：</label>
            <select id="cat-filter">
              <option value="all" ${articleCatFilter === "all" ? "selected" : ""}>すべて（${state.faqs.length}件）</option>
              ${categories
                .map(
                  (c) =>
                    `<option value="${esc(c)}" ${articleCatFilter === c ? "selected" : ""}>${esc(c)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-faq">＋ FAQ記事を新規作成</button>
        </div>

        <div class="faq-list">
          ${filtered
            .map((f) => {
              const totalFb = num(f.helpful) + num(f.unhelpful)
              const rate = totalFb > 0 ? pct(f.helpful, totalFb).toFixed(0) : "-"
              return `
                <div class="faq-card">
                  <div class="toolbar" style="margin-bottom:6px;">
                    <div class="filter-group">
                      <span class="badge badge-info">${esc(f.category)}</span>
                      <span class="badge ${f.status === "published" ? "badge-success" : "badge-muted"}">${f.status === "published" ? "公開中" : "下書き"}</span>
                      <span class="badge badge-muted">閲覧 ${fmtInt(f.views)} ／ 解決率 ${rate}%</span>
                    </div>
                    <div class="filter-group">
                      <button type="button" class="btn btn-sm" data-edit-faq="${esc(f.id)}">編集・言い換え追加</button>
                      <button type="button" class="btn btn-sm btn-danger" data-del-faq="${esc(f.id)}">削除</button>
                    </div>
                  </div>
                  <div class="faq-title">${esc(f.title)}</div>
                  <div style="font-size:0.83rem;color:var(--text-muted);margin-top:4px;">${esc(f.answer.slice(0, 110))}${f.answer.length > 110 ? "…" : ""}</div>
                  <div class="variant-tags">
                    ${(f.variants || []).map((v) => `<span class="variant-tag">${esc(v)}</span>`).join("")}
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
      </div>
    `

    document.getElementById("cat-filter").onchange = (e) => {
      articleCatFilter = e.target.value
      renderArticlesTab()
    }
    document.getElementById("btn-add-faq").onclick = () => openFaqModal(null, "")
    container.querySelectorAll("[data-edit-faq]").forEach((btn) => {
      btn.onclick = () => {
        const faq = state.faqs.find((x) => x.id === btn.dataset.editFaq)
        if (faq) openFaqModal(faq, "")
      }
    })
    container.querySelectorAll("[data-del-faq]").forEach((btn) => {
      btn.onclick = () => {
        if (!confirm("このFAQ記事を削除しますか？")) return
        state.faqs = state.faqs.filter((x) => x.id !== btn.dataset.delFaq)
        persistState()
        renderAll()
        showToast("FAQ記事を削除しました")
      }
    })
  }

  function openFaqModal(faq, prefillQuery) {
    const isEdit = Boolean(faq)
    openModal(
      isEdit ? "FAQ記事と言い換え辞書を編集" : "FAQ記事を新規作成",
      `
        <form id="faq-form" class="form-grid">
          <div class="form-row">
            <div class="form-field">
              <label>カテゴリ *</label>
              <input type="text" name="category" required value="${esc(faq ? faq.category : "一般・操作方法")}" />
            </div>
            <div class="form-field">
              <label>公開ステータス</label>
              <select name="status">
                <option value="published" ${!faq || faq.status === "published" ? "selected" : ""}>公開中</option>
                <option value="draft" ${faq && faq.status === "draft" ? "selected" : ""}>下書き</option>
              </select>
            </div>
          </div>
          <div class="form-field">
            <label>質問タイトル *</label>
            <input type="text" name="title" required value="${esc(faq ? faq.title : prefillQuery ? `${prefillQuery}について教えてください` : "")}" placeholder="例：二段階認証の解除・機種変更時の引き継ぎ方法" />
          </div>
          <div class="form-field">
            <label>回答本文 *</label>
            <textarea name="answer" rows="4" required placeholder="手順をわかりやすく記入してください">${esc(faq ? faq.answer : "")}</textarea>
          </div>
          <div class="form-field">
            <label>言い換えパターン（1行に1つ入力｜話し言葉・誤表記・略称を登録）</label>
            <textarea name="variants" rows="4" placeholder="例：\n領収書が出ない\nレシート欲しい\nインボイスPDF">${esc(faq ? (faq.variants || []).join("\n") : prefillQuery || "")}</textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" id="btn-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">保存する</button>
          </div>
        </form>
      `,
      () => {
        document.getElementById("btn-cancel").onclick = closeModal
        document.getElementById("faq-form").onsubmit = (e) => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const variants = String(fd.get("variants") || "")
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean)
          const item = {
            id: isEdit ? faq.id : uid("faq"),
            category: String(fd.get("category")).trim() || "一般",
            title: String(fd.get("title")).trim(),
            answer: String(fd.get("answer")).trim(),
            variants,
            status: String(fd.get("status")),
            views: isEdit ? num(faq.views) : 0,
            helpful: isEdit ? num(faq.helpful) : 0,
            unhelpful: isEdit ? num(faq.unhelpful) : 0,
            updatedAt: todayIso(),
          }
          if (isEdit) {
            state.faqs = state.faqs.map((x) => (x.id === faq.id ? item : x))
          } else {
            state.faqs.unshift(item)
          }
          if (prefillQuery) {
            state.searchLogs = state.searchLogs.map((l) =>
              l.query === prefillQuery ? { ...l, hits: 1, resolved: true } : l,
            )
          }
          persistState()
          closeModal()
          renderAll()
          showToast(isEdit ? "FAQ記事を更新しました" : "FAQ記事を作成しました")
        }
      },
    )
  }

  function renderAnalyticsTab() {
    const container = document.getElementById("tab-analytics")
    const cc = state.costConfig
    const deflectedTickets = (num(cc.monthlyInquiries) * num(cc.deflectionPct)) / 100
    const monthlySavedYen = deflectedTickets * num(cc.costPerTicketYen)
    const zeroLogs = state.searchLogs.filter((l) => l.hits === 0)
    const lowRateFaqs = [...state.faqs]
      .filter((f) => num(f.helpful) + num(f.unhelpful) > 0)
      .sort(
        (a, b) => pct(a.helpful, a.helpful + a.unhelpful) - pct(b.helpful, b.helpful + b.unhelpful),
      )
      .slice(0, 4)

    container.innerHTML = `
      <div class="calc-box">
        <div class="toolbar" style="margin-bottom:8px;">
          <div>
            <strong style="color:var(--success);font-size:0.96rem;">💰 問い合わせ削減コスト試算シミュレーター</strong>
            <div style="font-size:0.83rem;color:var(--text-muted);">
              月間 <strong>${fmtInt(cc.monthlyInquiries)}件</strong> の問い合わせのうち <strong>${num(cc.deflectionPct)}%（約${Math.round(deflectedTickets)}件）</strong> をFAQで自己解決できると、1件単価 ${fmtInt(cc.costPerTicketYen)}円換算で <strong>月 ${fmtInt(monthlySavedYen)}円（年 ${fmtInt(monthlySavedYen * 12)}円）</strong> の対応コスト削減になります。
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-edit-cost">試算条件を変更</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">🚨 0件検索ログ（答えが見つからなかった言葉）</h2>
          <p class="card-subtitle" style="margin-bottom:12px;">ここからワンクリックでFAQを新規作成するか、既存FAQの言い換え辞書へ追加できます。</p>
          <div class="faq-list">
            ${
              zeroLogs.length === 0
                ? `<p style="color:var(--success);font-size:0.86rem;">🎉 未対応の0件検索ログはありません！</p>`
                : zeroLogs
                    .map(
                      (l) => `
                  <div class="log-row is-zero">
                    <div>
                      <strong>「${esc(l.query)}」</strong>
                      <div style="font-size:0.76rem;color:var(--text-muted);">記録日：${esc(l.date)} ／ ヒット0件</div>
                    </div>
                    <div class="filter-group">
                      <button type="button" class="btn btn-sm btn-primary" data-create-from-zero="${esc(l.query)}">＋ FAQ作成</button>
                      <button type="button" class="btn btn-sm" data-del-log="${esc(l.id)}">除外</button>
                    </div>
                  </div>
                `,
                    )
                    .join("")
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">📉 解決率が低いFAQ（優先リライト候補）</h2>
          <p class="card-subtitle" style="margin-bottom:12px;">「解決しない👎」が多い記事から本文や画像手順を補強すると、問い合わせが減りやすくなります。</p>
          <div class="faq-list">
            ${lowRateFaqs
              .map((f) => {
                const rate = pct(f.helpful, num(f.helpful) + num(f.unhelpful))
                return `
                  <div class="log-row">
                    <div style="min-width:0;flex:1;">
                      <div style="font-weight:700;font-size:0.88rem;">${esc(f.title)}</div>
                      <div style="font-size:0.76rem;color:var(--text-muted);">解決率：<strong>${rate.toFixed(1)}%</strong>（👍${fmtInt(f.helpful)} ／ 👎${fmtInt(f.unhelpful)}）</div>
                    </div>
                    <button type="button" class="btn btn-sm" data-rewrite-faq="${esc(f.id)}">記事を直す</button>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>
      </div>
    `

    document.getElementById("btn-edit-cost").onclick = () => {
      openModal(
        "問い合わせ削減試算条件を編集",
        `
          <form id="cost-form" class="form-grid">
            <div class="form-field">
              <label>月間問い合わせ件数（電話・メール・チャット合計）</label>
              <input type="number" name="monthlyInquiries" min="0" value="${num(cc.monthlyInquiries)}" />
            </div>
            <div class="form-row">
              <div class="form-field">
                <label>FAQでの自己解決目標（%）</label>
                <input type="number" name="deflectionPct" min="0" max="100" value="${num(cc.deflectionPct)}" />
              </div>
              <div class="form-field">
                <label>1件あたり平均対応コスト（円）</label>
                <input type="number" name="costPerTicketYen" min="0" step="50" value="${num(cc.costPerTicketYen)}" />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn" id="btn-cancel">キャンセル</button>
              <button type="submit" class="btn btn-primary">再計算する</button>
            </div>
          </form>
        `,
        () => {
          document.getElementById("btn-cancel").onclick = closeModal
          document.getElementById("cost-form").onsubmit = (e) => {
            e.preventDefault()
            const fd = new FormData(e.target)
            state.costConfig = {
              monthlyInquiries: num(fd.get("monthlyInquiries")),
              deflectionPct: Math.max(0, Math.min(100, num(fd.get("deflectionPct")))),
              costPerTicketYen: num(fd.get("costPerTicketYen")),
            }
            persistState()
            closeModal()
            renderAnalyticsTab()
            showToast("削減コスト試算を更新しました")
          }
        },
      )
    }

    container.querySelectorAll("[data-create-from-zero]").forEach((btn) => {
      btn.onclick = () => openFaqModal(null, btn.dataset.createFromZero)
    })
    container.querySelectorAll("[data-del-log]").forEach((btn) => {
      btn.onclick = () => {
        state.searchLogs = state.searchLogs.filter((l) => l.id !== btn.dataset.delLog)
        persistState()
        renderAll()
        showToast("検索ログから除外しました")
      }
    })
    container.querySelectorAll("[data-rewrite-faq]").forEach((btn) => {
      btn.onclick = () => {
        const f = state.faqs.find((x) => x.id === btn.dataset.rewriteFaq)
        if (f) openFaqModal(f, "")
      }
    })
  }

  function buildEmbedHtmlSnippet() {
    const published = state.faqs
      .filter((f) => f.status === "published")
      .map((f) => ({ q: f.title, a: f.answer, v: f.variants || [] }))
    return `<!-- 自社サイト貼付用・軽量表記ゆれFAQウィジェット（記事課金0円） -->
<div id="jg-faq-widget" style="max-width:720px;margin:0 auto;font-family:sans-serif;">
  <input id="jg-faq-q" type="text" placeholder="お困りごとを検索..." style="width:100%;padding:10px 12px;border:2px solid #6d28d9;border-radius:8px;box-sizing:border-box;" />
  <div id="jg-faq-list" style="margin-top:12px;display:grid;gap:8px;"></div>
</div>
<script>
(function(){
  var data = ${JSON.stringify(published)};
  var qEl = document.getElementById("jg-faq-q");
  var listEl = document.getElementById("jg-faq-list");
  function norm(s){ return String(s||"").normalize("NFKC").toLowerCase(); }
  function render(){
    var q = norm(qEl.value).trim();
    var items = data.filter(function(d){
      if(!q) return true;
      return norm(d.q + " " + d.a + " " + d.v.join(" ")).indexOf(q) >= 0;
    });
    listEl.innerHTML = items.length ? items.map(function(d){
      return '<details style="border:1px solid #d9d6e5;border-radius:8px;padding:10px 12px;background:#fff;"><summary style="font-weight:700;cursor:pointer;">' + d.q + '</summary><p style="margin:8px 0 0;font-size:14px;white-space:pre-line;">' + d.a + '</p></details>';
    }).join("") : '<p style="color:#b91c1c;">該当するFAQが見つかりませんでした。</p>';
  }
  qEl.addEventListener("input", render);
  render();
})();
</script>`
  }

  function renderDataTab() {
    const container = document.getElementById("tab-data")
    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">📁 PCフォルダへの自動保存（Chrome／Edge対応）</h2>
          <p class="card-subtitle">ブラウザ履歴削除による消失を防ぐため、指定フォルダへ <code>${SAVE_FILENAME}</code> を毎回自動保存できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn btn-primary" id="btn-data-pick">📁 保存先フォルダを選ぶ</button>
            ${fsConnected ? `<button type="button" class="btn" id="btn-data-disconnect">連携を解除</button>` : ""}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">📊 Excel対応CSV出力＆一括取込</h2>
          <p class="card-subtitle">UTF-8（BOM付き）でFAQと言い換え辞書を書き出し・一括インポートできます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn" id="btn-csv-faq">📝 FAQ辞書CSV出力</button>
            <button type="button" class="btn" id="btn-csv-logs">📊 検索ログCSV出力</button>
            <label class="btn btn-primary" style="cursor:pointer;">
              ⬆️ FAQ CSV一括取込
              <input type="file" id="input-csv-import" accept=".csv,text/csv" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">💾 JSONバックアップ＆埋め込みHTML生成</h2>
          <p class="card-subtitle">全データのバックアップ復元に加え、自社サイトへそのまま貼れる軽量FAQ検索HTMLも生成できます。</p>
          <div style="margin-top:12px;" class="filter-group">
            <button type="button" class="btn btn-primary" id="btn-json-export">⬇️ JSON保存</button>
            <label class="btn" style="cursor:pointer;">
              ⬆️ JSON復元
              <input type="file" id="input-json-import" accept=".json,application/json" style="display:none;" />
            </label>
            <button type="button" class="btn" id="btn-embed-code">📋 サイト埋込HTML生成</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">🔄 サンプル再投入・データ初期化</h2>
          <p class="card-subtitle">テスト用サンプルに戻すか、自社FAQ入力用に全データを初期化します。</p>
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
    document.getElementById("btn-csv-faq").onclick = exportFaqCsv
    document.getElementById("btn-csv-logs").onclick = exportLogsCsv
    document.getElementById("input-csv-import").onchange = (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => importFaqCsv(String(reader.result || ""))
      reader.readAsText(file)
      e.target.value = ""
    }
    document.getElementById("btn-json-export").onclick = () => {
      downloadBlob(
        `helpfeel-daitai-backup-${todayIso()}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを保存しました")
    }
    document.getElementById("input-json-import").onchange = (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result))
          if (!parsed || !Array.isArray(parsed.faqs)) {
            showToast("JSON形式が正しくありません")
            return
          }
          state = { ...createSampleData(), ...parsed }
          persistState()
          renderAll()
          showToast("JSONバックアップから復元しました")
        } catch (_) {
          showToast("JSONの読み込みに失敗しました")
        }
      }
      reader.readAsText(file)
      e.target.value = ""
    }
    document.getElementById("btn-embed-code").onclick = () => {
      const code = buildEmbedHtmlSnippet()
      openModal(
        "自社サイト貼付用・軽量FAQ検索ウィジェット",
        `
          <p style="font-size:0.84rem;color:var(--text-muted);margin-top:0;">現在公開中のFAQ記事と言い換えデータを埋め込んだ単独HTMLスニペットです。WordPressや静的サイトのFAQページに貼るだけで動きます。</p>
          <pre class="code-block">${esc(code)}</pre>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary" id="btn-copy-embed">📋 HTMLをコピー</button>
            <button type="button" class="btn" id="btn-close-embed">閉じる</button>
          </div>
        `,
        () => {
          document.getElementById("btn-close-embed").onclick = closeModal
          document.getElementById("btn-copy-embed").onclick = async () => {
            try {
              await navigator.clipboard.writeText(code)
              showToast("埋め込みHTMLをコピーしました")
            } catch (_) {
              showToast("手動で選択してコピーしてください")
            }
          }
        },
      )
    }
    document.getElementById("btn-load-sample").onclick = () => {
      if (!confirm("現在のデータを上書きしてサンプルデータを再投入しますか？")) return
      state = createSampleData()
      persistState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    }
    document.getElementById("btn-reset-all").onclick = () => {
      if (!confirm("本当に全データを初期化しますか？")) return
      state = {
        ...createSampleData(),
        faqs: [],
        searchLogs: [],
      }
      persistState()
      renderAll()
      showToast("全データを初期化しました")
    }
  }

  function renderAll() {
    renderStorageBar()
    renderSearchTab()
    renderArticlesTab()
    renderAnalyticsTab()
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
