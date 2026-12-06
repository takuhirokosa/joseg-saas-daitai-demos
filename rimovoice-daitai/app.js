;(() => {
  "use strict"

  const STORAGE_KEY = "rimovoice_daitai_board_v1"
  const FILE_NAME = "rimovoice-daitai-data.json"
  const IDB_NAME = "rimovoice_daitai_fs_handles_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directoryHandle"

  const STATUS_LIST = ["共有完了", "要約確認中", "未整理"]

  function getTodayString() {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  }

  function createSampleData() {
    return {
      version: 1,
      templates: [
        {
          id: "TPL-001",
          name: "商談",
          prompt:
            "以下の日本語商談文字起こしから、①顧客の現行課題、②提案・合意事項、③予算・スケジュール感、④次回までの宿題（担当者・期限）を簡潔な箇条書きで要約してください。",
        },
        {
          id: "TPL-002",
          name: "経営・定例",
          prompt:
            "以下の日本語会議文字起こしから、①数値・進捗サマリー、②主要な決定事項、③保留・リスク項目、④担当者別アクションを整理してください。",
        },
        {
          id: "TPL-003",
          name: "顧客ヒアリング",
          prompt:
            "以下のヒアリング録音文字起こしから、①現場の業務フローとボトルネック、②必須要件と希望要件、③導入時の懸念点を整理してください。",
        },
        {
          id: "TPL-004",
          name: "1on1",
          prompt:
            "以下の1on1面談メモから、①今期の振り返り・成果、②課題とサポート要望、③次回1on1までの目標アクションをまとめてください。",
        },
      ],
      members: [
        { id: "MEM-001", name: "渡辺 拓海", role: "法人営業部 課長" },
        { id: "MEM-002", name: "小林 恵理", role: "DXコンサルタント" },
        { id: "MEM-003", name: "中村 隆司", role: "代表取締役" },
        { id: "MEM-004", name: "伊藤 沙織", role: "広報・マーケティング" },
        { id: "MEM-005", name: "加藤 悠真", role: "開発リーダー" },
      ],
      memos: [
        {
          id: "MEMO-001",
          title: "株式会社青葉不動産様 賃貸管理システム入替のご提案商談",
          date: "2026-04-14",
          minutes: 48,
          audioRef: "20260414_aoba_fudosan.m4a（社内共有/商談録音）",
          category: "商談",
          status: "共有完了",
          participants: "渡辺 拓海, 小林 恵理, 青葉不動産・森田様",
          summary: [
            "現行の賃貸管理ソフトの月額費用（月9.8万円）と更新案内ハガキ作成の手作業が最大の課題。",
            "管理物件320戸の契約一覧・更新アラート機能を第1フェーズとして6月切替で合意。",
            "標準移行プランとデータクレンジング込みプランの2案で概算見積を提出する流れ。",
          ].join("\n"),
          decisions: [
            "第1フェーズの対象範囲は「契約台帳・更新通知・家賃入金チェック」の3機能とする",
            "次回デモ確認ミーティングは4月22日（水）15:00に確定",
          ].join("\n"),
          todos: [
            { text: "渡辺：概算見積書2パターンを4/17までにメール送付", done: false },
            { text: "小林：現行ソフトのCSVエクスポート見本を受領・項目確認", done: true },
            { text: "加藤：更新3ヶ月前アラート画面のモックを4/21までに準備", done: false },
          ],
          transcript:
            "森田様：今は毎月初めにExcelへ契約データを移して、更新3ヶ月前のオーナー様と入居者様を手作業で抽出しています。これだけで毎月2日かかっています。\n渡辺：管理物件320戸のデータ移行と自動抽出画面を組み合わせれば、月次確認を15分程度まで短縮できます。まずは概算見積を2パターンお出しします。",
          updatedAt: "2026-04-14",
        },
        {
          id: "MEMO-002",
          title: "月次経営会議：第3四半期売上見込みと採用計画の確認",
          date: "2026-04-13",
          minutes: 62,
          audioRef: "20260413_monthly_board.wav（経営フォルダ）",
          category: "経営・定例",
          status: "共有完了",
          participants: "中村 隆司, 渡辺 拓海, 伊藤 沙織, 加藤 悠真",
          summary: [
            "4月時点の受注残は計画比108%で順調に推移。既存顧客からの追加開発案件が3件確定。",
            "6月以降のデリバリー余力を確保するため、フロントエンド兼業務設計担当を1名採用する方針を決定。",
            "オウンドメディア経由の問い合わせが前月比1.4倍となり、導入事例記事を月2本ペースへ強化。",
          ].join("\n"),
          decisions: [
            "中途採用（フロントエンド・業務設計）1名の募集要項を4月中に公開する",
            "導入事例インタビュー記事の制作予算を四半期30万円で承認",
          ].join("\n"),
          todos: [
            { text: "加藤：募集要項の技術要件ドラフトを4/18までに作成", done: true },
            { text: "伊藤：導入事例インタビュー候補の3社へ打診連絡", done: false },
          ],
          transcript:
            "中村：第3四半期の見込みは堅調ですが、6月納期の案件が重なるため開発体制の強化が必要です。\n加藤：業務要件のヒアリングと画面実装を兼任できるメンバーが1名入ると、同時並行できる案件数が2件増やせます。",
          updatedAt: "2026-04-13",
        },
        {
          id: "MEMO-003",
          title: "医療法人さくら会様 Web問診・予約導入ヒアリング録音メモ",
          date: "2026-04-15",
          minutes: 40,
          audioRef: "20260415_sakurakai_hearing.m4a",
          category: "顧客ヒアリング",
          status: "要約確認中",
          participants: "小林 恵理, 渡辺 拓海, さくら会・事務長様",
          summary: [
            "午前9時台の電話予約が集中し、受付スタッフ2名が電話対応に追われて会計待ちが発生している。",
            "高齢の患者様も多いため、電話予約は残しつつスマホからの事前問診・再診予約を併用したい。",
            "院内電子カルテへの転記を減らすため、問診結果のテキストコピー機能を重視。",
          ].join("\n"),
          decisions: [
            "電話予約窓口は継続し、Web予約枠を1時間あたり4枠から試験導入する",
            "個人情報はブラウザ内一時利用とし、外部クラウドへ保存しない設計を優先検討",
          ].join("\n"),
          todos: [
            { text: "小林：現行の紙問診票（初診・再診）をスキャンして項目整理", done: false },
            { text: "渡辺：来週月曜までに導入スケジュール案を提示", done: false },
          ],
          transcript:
            "事務長様：朝の受付で電話が鳴りやまず、来院された患者様をお待たせするのが一番の悩みです。スマホに不慣れな方も多いので、簡単な画面で再診予約だけでもWeb化したいと考えています。",
          updatedAt: "2026-04-15",
        },
        {
          id: "MEMO-004",
          title: "広報・マーケ定例：導入事例インタビュー記事の制作進行",
          date: "2026-04-11",
          minutes: 30,
          audioRef: "20260411_pr_weekly.m4a",
          category: "経営・定例",
          status: "共有完了",
          participants: "伊藤 沙織, 渡辺 拓海",
          summary: [
            "東都精密製作所様の導入事例記事が先方チェック完了。来週火曜に公式サイトとSNSで公開予定。",
            "5月公開予定の2社目は製造・物流系を中心に選定し、定量効果（削減時間・コスト）を冒頭で訴求する。",
          ].join("\n"),
          decisions: [
            "東都精密製作所様の事例記事は4月21日（火）10:00に公開する",
            "営業資料用PDF版も同じ構成で同時作成する",
          ].join("\n"),
          todos: [
            { text: "伊藤：事例記事の公開予約とSNS告知文を作成", done: true },
            { text: "渡辺：営業チームへPDF版事例集の配布リンクを共有", done: true },
          ],
          transcript:
            "伊藤：東都精密製作所様の原稿確認が完了しました。月40時間削減という数字がわかりやすいので、見出しと冒頭サマリーに明記しています。",
          updatedAt: "2026-04-11",
        },
        {
          id: "MEMO-005",
          title: "1on1面談：法人営業チーム リーダー昇格に向けた四半期振り返り",
          date: "2026-04-15",
          minutes: 35,
          audioRef: "20260415_1on1_watanabe.m4a（本人限定）",
          category: "1on1",
          status: "要約確認中",
          participants: "中村 隆司, 渡辺 拓海",
          summary: [
            "今期は新規開拓6件・既存アップセル3件を達成。提案書テンプレート標準化もチームへ定着。",
            "今後はメンバー2名の商談同席・レビュー比率を増やし、属人化解消に取り組む方針。",
          ].join("\n"),
          decisions: ["毎週木曜午前に30分の営業パイプライン振り返り会を新設する"].join("\n"),
          todos: [{ text: "渡辺：商談レビュー用チェック項目5点を4/20までに作成", done: false }],
          transcript:
            "渡辺：今期は自分の数字だけでなく、後輩メンバーの提案書レビューにも時間を割けました。来期は初回ヒアリングの型を共有して成約率を底上げしたいです。",
          updatedAt: "2026-04-15",
        },
        {
          id: "MEMO-006",
          title: "株式会社瀬戸内クラフト様 ECサイトリニューアル要件定義メモ",
          date: "2026-04-16",
          minutes: 55,
          audioRef: "20260416_setouchi_ec.m4a",
          category: "顧客ヒアリング",
          status: "未整理",
          participants: "小林 恵理, 加藤 悠真, 瀬戸内クラフト・高橋様",
          summary: [
            "ギフト需要の多い夏のお中元商戦（6月中旬）までに、スマホ購入導線とのし・包装指定画面を改善したい。",
            "商品点数約80点のCSV一括更新と、リピーター向けお知らせページの更新簡略化が希望。",
          ].join("\n"),
          decisions: ["お中元特設ページの公開目標を6月10日に設定する"].join("\n"),
          todos: [
            { text: "加藤：現行ECの商品CSVフォーマットを確認し移行工数を算出", done: false },
            { text: "小林：のし・包装オプションのパターン一覧を4/20までに整理", done: false },
          ],
          transcript:
            "高橋様：スマホからの注文が全体の7割を超えていますが、今のサイトでは熨斗（のし）の種類を選ぶ画面が見づらく離脱が多いのが課題です。",
          updatedAt: "2026-04-16",
        },
      ],
    }
  }

  let state = createSampleData()
  let activeTab = "list"
  let expandedIds = new Set(["MEMO-001"])
  let filters = { search: "", category: "", status: "", todo: "" }
  let directoryHandle = null
  let hasStoredHandleNeedsReconnect = false
  let lastSavedAt = ""
  let toastTimer = null

  /* ---------- IndexedDB ---------- */
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        resolve(null)
        return
      }
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return null
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  /* ---------- Helpers ---------- */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function splitLines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
  }

  function parseTodosFromTextarea(text) {
    return splitLines(text).map((line) => {
      const doneMatch = line.match(/^\[[xX]\]\s*(.+)$/)
      if (doneMatch) return { text: doneMatch[1].trim(), done: true }
      const openMatch = line.match(/^\[\s*\]\s*(.+)$/)
      if (openMatch) return { text: openMatch[1].trim(), done: false }
      return { text: line, done: false }
    })
  }

  function formatTodosForTextarea(todos) {
    if (!Array.isArray(todos)) return ""
    return todos.map((t) => (t.done ? `[x] ${t.text}` : t.text)).join("\n")
  }

  function nextId(prefix, list) {
    let max = 0
    list.forEach((item) => {
      const m = String(item.id || "").match(/(\d+)$/)
      if (m) max = Math.max(max, Number(m[1]))
    })
    return `${prefix}-${String(max + 1).padStart(3, "0")}`
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  function formatTimeNow() {
    const d = new Date()
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`
  }

  /* ---------- Persistence ---------- */
  function normalizeState(raw) {
    const fb = createSampleData()
    return {
      version: 1,
      templates: Array.isArray(raw?.templates) ? raw.templates : fb.templates,
      members: Array.isArray(raw?.members) ? raw.members : fb.members,
      memos: Array.isArray(raw?.memos) ? raw.memos : [],
    }
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatTimeNow()
    } catch {
      showToast("localStorage容量上限です。JSONバックアップをご検討ください。")
    }
  }

  async function writeStateToFolder() {
    if (!directoryHandle) return false
    try {
      const fh = await directoryHandle.getFileHandle(FILE_NAME, { create: true })
      const w = await fh.createWritable()
      await w.write(JSON.stringify(state, null, 2))
      await w.close()
      lastSavedAt = formatTimeNow()
      return true
    } catch {
      hasStoredHandleNeedsReconnect = true
      directoryHandle = null
      updateStorageUI()
      return false
    }
  }

  async function persistState() {
    saveToLocalStorage()
    if (directoryHandle) await writeStateToFolder()
    updateStorageUI()
  }

  function updateStorageUI() {
    const bar = document.getElementById("storageBar")
    const statusText = document.getElementById("storageStatusText")
    const fsLine = document.getElementById("fsStateLine")
    const barConnect = document.getElementById("barConnectBtn")
    const barReconnect = document.getElementById("barReconnectBtn")
    const dataReconnect = document.getElementById("dataReconnectFolderBtn")
    const dataDisconnect = document.getElementById("dataDisconnectBtn")
    const supported = typeof window.showDirectoryPicker === "function"

    bar.classList.remove("is-connected", "is-warning")
    if (directoryHandle) {
      bar.classList.add("is-connected")
      const msg = `保存先：PCフォルダ「${directoryHandle.name}」/${FILE_NAME} に自動保存中${lastSavedAt ? `（${lastSavedAt}）` : ""}`
      statusText.textContent = msg
      fsLine.textContent = msg
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.remove("hidden")
    } else if (hasStoredHandleNeedsReconnect && supported) {
      bar.classList.add("is-warning")
      const msg = "保存先：ブラウザ内（localStorage）／前回フォルダへ再接続できます"
      statusText.textContent = msg
      fsLine.textContent = msg
      barConnect.classList.remove("hidden")
      barReconnect.classList.remove("hidden")
      dataReconnect.classList.remove("hidden")
      dataDisconnect.classList.add("hidden")
    } else {
      const msg = supported
        ? `保存先：ブラウザ内（localStorage）に自動保存中${lastSavedAt ? `（${lastSavedAt}）` : ""}`
        : "保存先：ブラウザ内（localStorage）に自動保存中（フォルダAPI非対応ブラウザ）"
      statusText.textContent = msg
      fsLine.textContent = msg
      barConnect.classList.toggle("hidden", !supported)
      barReconnect.classList.add("hidden")
      dataReconnect.classList.add("hidden")
      dataDisconnect.classList.add("hidden")
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("お使いのブラウザはフォルダ自動保存に非対応のためlocalStorageを使用します。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const perm = await handle.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") return
      directoryHandle = handle
      hasStoredHandleNeedsReconnect = false
      await saveHandleToIdb(handle)

      try {
        const fh = await handle.getFileHandle(FILE_NAME)
        const parsed = JSON.parse(await (await fh.getFile()).text())
        if (parsed && Array.isArray(parsed.memos)) {
          if (
            confirm(
              `フォルダ内に既存の ${FILE_NAME}（${parsed.memos.length}件）が見つかりました。読み込みますか？`,
            )
          ) {
            state = normalizeState(parsed)
            saveToLocalStorage()
            renderAll()
            updateStorageUI()
            showToast(`フォルダ「${handle.name}」から読み込みました。`)
            return
          }
        }
      } catch {
        // new file
      }
      await writeStateToFolder()
      updateStorageUI()
      showToast(`フォルダ「${handle.name}」へ自動保存を接続しました。`)
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ接続に失敗しました。")
    }
  }

  async function reconnectFolder() {
    const saved = await loadHandleFromIdb()
    if (!saved) {
      await connectFolder()
      return
    }
    try {
      const perm = await saved.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        directoryHandle = saved
        hasStoredHandleNeedsReconnect = false
        await writeStateToFolder()
        updateStorageUI()
        showToast(`フォルダ「${saved.name}」へ再接続しました。`)
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    directoryHandle = null
    hasStoredHandleNeedsReconnect = false
    await clearHandleFromIdb()
    updateStorageUI()
    showToast("フォルダ接続を解除しました。")
  }

  async function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) state = normalizeState(JSON.parse(raw))
      else {
        state = createSampleData()
        saveToLocalStorage()
      }
    } catch {
      state = createSampleData()
      saveToLocalStorage()
    }

    if (typeof window.showDirectoryPicker === "function") {
      const saved = await loadHandleFromIdb()
      if (saved) {
        try {
          const perm = await saved.queryPermission({ mode: "readwrite" })
          if (perm === "granted") directoryHandle = saved
          else hasStoredHandleNeedsReconnect = true
        } catch {
          hasStoredHandleNeedsReconnect = true
        }
      }
    }
    updateStorageUI()
  }

  /* ---------- Render ---------- */
  function renderKpis() {
    const total = state.memos.length
    const done = state.memos.filter((m) => m.status === "共有完了").length
    const openTodos = state.memos.reduce(
      (sum, m) => sum + (Array.isArray(m.todos) ? m.todos.filter((t) => !t.done).length : 0),
      0,
    )
    const minutes = state.memos.reduce((sum, m) => sum + (Number(m.minutes) || 0), 0)

    document.getElementById("kpiTotal").textContent = `${total}件`
    document.getElementById("kpiDone").textContent = `${done}件`
    document.getElementById("kpiOpenTodos").textContent = `${openTodos}件`
    document.getElementById("kpiMinutes").textContent = `${minutes}分`
  }

  function renderSelectors() {
    const cats = Array.from(
      new Set([
        "商談",
        "経営・定例",
        "顧客ヒアリング",
        "1on1",
        ...state.templates.map((t) => t.name),
        ...state.memos.map((m) => m.category),
      ]),
    ).filter(Boolean)

    const fCat = document.getElementById("filterCategory")
    const prevFCat = fCat.value
    fCat.innerHTML =
      '<option value="">すべて</option>' +
      cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")
    fCat.value = cats.includes(prevFCat) ? prevFCat : ""

    const iCat = document.getElementById("inputCategory")
    const prevICat = iCat.value
    iCat.innerHTML = cats
      .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join("")
    if (cats.includes(prevICat)) iCat.value = prevICat

    const tplSel = document.getElementById("templateApplySelect")
    tplSel.innerHTML =
      '<option value="">テンプレートを選択...</option>' +
      state.templates
        .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`)
        .join("")

    const chips = document.getElementById("statusChips")
    const counts = {
      "": state.memos.length,
      共有完了: state.memos.filter((m) => m.status === "共有完了").length,
      要約確認中: state.memos.filter((m) => m.status === "要約確認中").length,
      未整理: state.memos.filter((m) => m.status === "未整理").length,
    }
    chips.innerHTML = ["", ...STATUS_LIST]
      .map((st) => {
        const label = st || "すべて"
        return `<button type="button" class="chip ${filters.status === st ? "active" : ""}" data-chip-status="${escapeHtml(st)}">${escapeHtml(label)}（${counts[st]}）</button>`
      })
      .join("")

    const picker = document.getElementById("memberPicker")
    picker.innerHTML = state.members
      .map(
        (m) =>
          `<button type="button" class="member-chip" data-pick-member="${escapeHtml(m.name)}">＋ ${escapeHtml(m.name)}（${escapeHtml(m.role)}）</button>`,
      )
      .join("")
  }

  function getFilteredMemos() {
    const q = filters.search.trim().toLowerCase()
    return state.memos.filter((m) => {
      if (filters.category && m.category !== filters.category) return false
      if (filters.status && m.status !== filters.status) return false
      const openCount = (m.todos || []).filter((t) => !t.done).length
      if (filters.todo === "open" && openCount === 0) return false
      if (filters.todo === "done" && openCount > 0) return false
      if (q) {
        const hay = [
          m.title,
          m.category,
          m.audioRef,
          m.participants,
          m.summary,
          m.decisions,
          m.transcript,
          (m.todos || []).map((t) => t.text).join(" "),
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  function renderMemoList() {
    const container = document.getElementById("recordList")
    const items = getFilteredMemos()
    document.getElementById("listCountText").textContent = `表示中：${items.length}件`

    if (!items.length) {
      container.innerHTML =
        '<div class="empty-state">該当する録音メモがありません。条件を変更するか新規登録してください。</div>'
      return
    }

    container.innerHTML = items
      .map((m) => {
        const expanded = expandedIds.has(m.id)
        const stClass =
          m.status === "共有完了"
            ? "badge-done"
            : m.status === "要約確認中"
              ? "badge-review"
              : "badge-raw"
        const todos = Array.isArray(m.todos) ? m.todos : []
        const openCount = todos.filter((t) => !t.done).length
        const summaryLines = splitLines(m.summary)
        const decisionLines = splitLines(m.decisions)

        return `
        <article class="record-card">
          <div class="record-header">
            <div class="record-header-main">
              <div class="record-badges">
                <span class="badge ${stClass}">${escapeHtml(m.status)}</span>
                <span class="badge badge-muted">${escapeHtml(m.category)}</span>
                <span class="badge badge-muted">${escapeHtml(m.date)}（録音 ${escapeHtml(m.minutes || 0)}分）</span>
                <span class="badge ${openCount > 0 ? "badge-open" : "badge-done"}">
                  宿題 未完了 ${openCount}/${todos.length}件
                </span>
              </div>
              <h3 class="record-title">${escapeHtml(m.title)}</h3>
              ${m.audioRef ? `<div class="audio-meta">🎧 音声メモ：${escapeHtml(m.audioRef)}</div>` : ""}
            </div>
            <button type="button" class="btn btn-sm" data-action="toggle" data-id="${escapeHtml(m.id)}">
              ${expanded ? "▲ 折りたたむ" : "▼ 決定事項・宿題・文字起こしを見る"}
            </button>
          </div>

          ${
            summaryLines.length
              ? `
            <div class="ai-summary-box">
              <div class="ai-summary-label">✨ AI要約ポイント</div>
              <ul>${summaryLines.map((line) => `<li>${escapeHtml(line.replace(/^[・\-*]\s*/, ""))}</li>`).join("")}</ul>
            </div>`
              : ""
          }

          ${
            expanded
              ? `
            <div class="record-detail">
              ${
                m.participants
                  ? `<div style="font-size:12px;color:#475569;"><strong>参加者：</strong>${escapeHtml(m.participants)}</div>`
                  : ""
              }
              <div class="detail-grid">
                <div>
                  <div class="detail-section-title">決定事項（${decisionLines.length}件）</div>
                  ${
                    decisionLines.length
                      ? `<ol class="decision-list">${decisionLines.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}</ol>`
                      : '<span style="font-size:12px;color:#64748b;">決定事項なし</span>'
                  }
                </div>
                <div>
                  <div class="detail-section-title">次回アクション・宿題（クリックで完了切替）</div>
                  <div class="todo-checklist">
                    ${
                      todos.length
                        ? todos
                            .map(
                              (t, idx) => `
                        <label class="todo-item ${t.done ? "is-done" : ""}">
                          <input type="checkbox" data-toggle-todo="${escapeHtml(m.id)}" data-idx="${idx}" ${t.done ? "checked" : ""} />
                          <span>${escapeHtml(t.text)}</span>
                        </label>`,
                            )
                            .join("")
                        : '<span style="font-size:12px;color:#64748b;">宿題なし</span>'
                    }
                  </div>
                </div>
              </div>
              <div>
                <div class="detail-section-title">日本語文字起こし本文</div>
                <div class="transcript-box">${escapeHtml(m.transcript || "（文字起こし本文未入力）")}</div>
              </div>
            </div>`
              : ""
          }

          <div class="record-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-action="copy-share" data-id="${escapeHtml(m.id)}">📋 共有用要約コピー</button>
            <button type="button" class="btn btn-sm" data-action="copy-prompt" data-id="${escapeHtml(m.id)}">🤖 AI要約プロンプトコピー</button>
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(m.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm" data-action="duplicate" data-id="${escapeHtml(m.id)}">📑 複製</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(m.id)}">🗑 削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasters() {
    const tplList = document.getElementById("templateList")
    tplList.innerHTML = state.templates.length
      ? state.templates
          .map(
            (t) => `
        <div class="master-item">
          <div class="master-item-info">
            <div class="master-item-title">${escapeHtml(t.name)}</div>
            <div class="master-item-sub">${escapeHtml(t.prompt)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-tpl-action="edit" data-id="${escapeHtml(t.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-tpl-action="delete" data-id="${escapeHtml(t.id)}">削除</button>
          </div>
        </div>`,
          )
          .join("")
      : '<div class="empty-state">テンプレートがありません。</div>'

    const memList = document.getElementById("memberList")
    memList.innerHTML = state.members.length
      ? state.members
          .map(
            (m) => `
        <div class="master-item">
          <div class="master-item-info">
            <div class="master-item-title">${escapeHtml(m.name)}</div>
            <div class="master-item-sub">${escapeHtml(m.role)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-mem-action="edit" data-id="${escapeHtml(m.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-mem-action="delete" data-id="${escapeHtml(m.id)}">削除</button>
          </div>
        </div>`,
          )
          .join("")
      : '<div class="empty-state">メンバーがありません。</div>'
  }

  function renderAll() {
    renderKpis()
    renderSelectors()
    renderMemoList()
    renderMasters()
  }

  /* ---------- Prompt & Share Builders ---------- */
  function buildAiPrompt(title, category, transcript) {
    const tpl = state.templates.find((t) => t.name === category)
    const instruction =
      tpl?.prompt ||
      "以下の日本語会議の文字起こしから、①3行要約、②決定事項、③次回アクション・宿題（担当者・期限）を箇条書きで整理してください。"
    return [
      instruction,
      "",
      `【会議名】${title || "無題の会議"}`,
      "【文字起こし本文】",
      transcript || "（ここに文字起こしテキストを貼り付けてください）",
    ].join("\n")
  }

  function buildShareText(m) {
    const summary = splitLines(m.summary)
      .map((l) => `・${l.replace(/^[・\-*]\s*/, "")}`)
      .join("\n")
    const decisions = splitLines(m.decisions)
      .map((d, i) => `${i + 1}. ${d}`)
      .join("\n")
    const todos = (m.todos || []).map((t) => `- [${t.done ? "x" : " "}] ${t.text}`).join("\n")

    return [
      `■ ${m.title}`,
      `録音日：${m.date}（${m.minutes || 0}分） ／ カテゴリ：${m.category}`,
      `参加者：${m.participants || "未設定"}`,
      m.audioRef ? `音声メモ：${m.audioRef}` : "",
      "",
      "【AI要約】",
      summary || "（未入力）",
      "",
      "【決定事項】",
      decisions || "なし",
      "",
      "【次回アクション・宿題】",
      todos || "なし",
    ]
      .filter((line) => line !== null)
      .join("\n")
  }

  /* ---------- Form ---------- */
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function resetMemoForm() {
    document.getElementById("memoForm").reset()
    document.getElementById("memoId").value = ""
    document.getElementById("inputDate").value = getTodayString()
    document.getElementById("inputMinutes").value = "35"
    document.getElementById("formHeading").textContent = "新規録音メモ・AI要約の登録"
    document.getElementById("submitMemoBtn").textContent = "録音メモを保存する"
    document.getElementById("editBanner").classList.add("hidden")
  }

  function loadMemoIntoForm(m) {
    document.getElementById("memoId").value = m.id
    document.getElementById("inputTitle").value = m.title || ""
    document.getElementById("inputDate").value = m.date || getTodayString()
    document.getElementById("inputMinutes").value = String(m.minutes || 30)
    document.getElementById("inputAudioRef").value = m.audioRef || ""
    document.getElementById("inputCategory").value = m.category || ""
    document.getElementById("inputStatus").value = m.status || "未整理"
    document.getElementById("inputParticipants").value = m.participants || ""
    document.getElementById("inputTranscript").value = m.transcript || ""
    document.getElementById("inputSummary").value = m.summary || ""
    document.getElementById("inputDecisions").value = m.decisions || ""
    document.getElementById("inputTodos").value = formatTodosForTextarea(m.todos)
    document.getElementById("formHeading").textContent = "録音メモ・AI要約を編集"
    document.getElementById("submitMemoBtn").textContent = "変更を保存する"
    document.getElementById("editBannerText").textContent = `編集中：${m.title}`
    document.getElementById("editBanner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  /* ---------- CSV / JSON ---------- */
  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function escapeCsvCell(val) {
    const str = String(val ?? "").replace(/\r?\n/g, " / ")
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
    return str
  }

  function exportCsv() {
    const headers = [
      "ID",
      "タイトル",
      "録音日",
      "録音時間(分)",
      "音声ファイルメモ",
      "カテゴリ",
      "ステータス",
      "参加者",
      "AI要約",
      "決定事項",
      "宿題",
    ]
    const rows = state.memos.map((m) => [
      m.id,
      m.title,
      m.date,
      m.minutes || 0,
      m.audioRef,
      m.category,
      m.status,
      m.participants,
      m.summary,
      m.decisions,
      (m.todos || []).map((t) => `${t.done ? "[済]" : "[未]"}${t.text}`).join(" / "),
    ])
    const csv =
      "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")
    downloadFile(`rimovoice-daitai-memos-${getTodayString()}.csv`, csv, "text/csv;charset=utf-8")
    showToast("UTF-8 BOM付きCSVをダウンロードしました。")
  }

  function exportJson() {
    downloadFile(
      `rimovoice-daitai-backup-${getTodayString()}.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました。")
  }

  async function importJson(file) {
    try {
      const parsed = JSON.parse(await file.text())
      if (!parsed || !Array.isArray(parsed.memos)) {
        showToast("有効なバックアップJSONではありません。")
        return
      }
      if (!confirm(`JSONファイル（${parsed.memos.length}件）で上書き復元しますか？`)) return
      state = normalizeState(parsed)
      await persistState()
      renderAll()
      resetMemoForm()
      showToast("JSONバックアップから復元しました。")
    } catch {
      showToast("JSONの読み込みに失敗しました。")
    }
  }

  /* ---------- Events ---------- */
  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("headerNewBtn").addEventListener("click", () => {
      resetMemoForm()
      switchTab("form")
    })

    document.getElementById("barConnectBtn").addEventListener("click", connectFolder)
    document.getElementById("dataConnectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("barReconnectBtn").addEventListener("click", reconnectFolder)
    document.getElementById("dataReconnectFolderBtn").addEventListener("click", reconnectFolder)
    document.getElementById("dataDisconnectBtn").addEventListener("click", disconnectFolder)

    // Filters
    document.getElementById("searchInput").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderMemoList()
    })
    document.getElementById("filterCategory").addEventListener("change", (e) => {
      filters.category = e.target.value
      renderMemoList()
    })
    document.getElementById("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderSelectors()
      renderMemoList()
    })
    document.getElementById("filterTodo").addEventListener("change", (e) => {
      filters.todo = e.target.value
      renderMemoList()
    })
    document.getElementById("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      document.getElementById("filterStatus").value = filters.status
      renderSelectors()
      renderMemoList()
    })
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      filters = { search: "", category: "", status: "", todo: "" }
      document.getElementById("searchInput").value = ""
      document.getElementById("filterCategory").value = ""
      document.getElementById("filterStatus").value = ""
      document.getElementById("filterTodo").value = ""
      renderSelectors()
      renderMemoList()
    })

    document.getElementById("expandAllBtn").addEventListener("click", () => {
      state.memos.forEach((m) => expandedIds.add(m.id))
      renderMemoList()
    })
    document.getElementById("collapseAllBtn").addEventListener("click", () => {
      expandedIds.clear()
      renderMemoList()
    })

    // Record interactions
    document.getElementById("recordList").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const m = state.memos.find((item) => item.id === btn.dataset.id)
      if (!m) return
      const action = btn.dataset.action
      if (action === "toggle") {
        if (expandedIds.has(m.id)) expandedIds.delete(m.id)
        else expandedIds.add(m.id)
        renderMemoList()
      } else if (action === "copy-share") {
        try {
          await navigator.clipboard.writeText(buildShareText(m))
          showToast("共有用サマリー・決定事項テキストをコピーしました。")
        } catch {
          showToast("コピーに失敗しました。")
        }
      } else if (action === "copy-prompt") {
        try {
          await navigator.clipboard.writeText(buildAiPrompt(m.title, m.category, m.transcript))
          showToast(
            "AI要約用プロンプトをコピーしました。ChatGPT/Claude/Gemini等へ貼り付けて使えます。",
          )
        } catch {
          showToast("コピーに失敗しました。")
        }
      } else if (action === "edit") {
        loadMemoIntoForm(m)
      } else if (action === "duplicate") {
        const copy = {
          ...m,
          id: nextId("MEMO", state.memos),
          title: `${m.title}（コピー）`,
          status: "未整理",
          todos: (m.todos || []).map((t) => ({ ...t })),
          updatedAt: getTodayString(),
        }
        state.memos.unshift(copy)
        expandedIds.add(copy.id)
        await persistState()
        renderAll()
        showToast("録音メモを複製しました。")
      } else if (action === "delete") {
        if (!confirm(`「${m.title}」を削除しますか？`)) return
        state.memos = state.memos.filter((item) => item.id !== m.id)
        expandedIds.delete(m.id)
        await persistState()
        renderAll()
        showToast("録音メモを削除しました。")
      }
    })

    document.getElementById("recordList").addEventListener("change", async (e) => {
      const cb = e.target.closest("[data-toggle-todo]")
      if (!cb) return
      const m = state.memos.find((item) => item.id === cb.dataset.toggleTodo)
      const idx = Number(cb.dataset.idx)
      if (!m || !m.todos || !m.todos[idx]) return
      m.todos[idx].done = cb.checked
      m.updatedAt = getTodayString()
      await persistState()
      renderKpis()
      renderMemoList()
    })

    // Form helpers
    document.getElementById("memberPicker").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pick-member]")
      if (!btn) return
      const name = btn.dataset.pickMember
      const input = document.getElementById("inputParticipants")
      const list = input.value
        .split(/[,、]/)
        .map((s) => s.trim())
        .filter(Boolean)
      if (!list.includes(name)) {
        list.push(name)
        input.value = list.join(", ")
      }
    })

    document.getElementById("applyTemplateBtn").addEventListener("click", () => {
      const id = document.getElementById("templateApplySelect").value
      const tpl = state.templates.find((t) => t.id === id)
      if (!tpl) {
        showToast("テンプレートを選択してください。")
        return
      }
      document.getElementById("inputCategory").value = tpl.name
      const sum = document.getElementById("inputSummary")
      if (!sum.value.trim()) {
        sum.value = "・背景・議題：\n・主な合意点：\n・次のステップ："
      }
      showToast(`カテゴリ「${tpl.name}」のテンプレートを適用しました。`)
    })

    document.getElementById("copyAiPromptBtn").addEventListener("click", async () => {
      const title = document.getElementById("inputTitle").value.trim()
      const category = document.getElementById("inputCategory").value
      const transcript = document.getElementById("inputTranscript").value.trim()
      try {
        await navigator.clipboard.writeText(buildAiPrompt(title, category, transcript))
        showToast("AI要約用プロンプトをクリップボードへコピーしました。")
      } catch {
        showToast("コピーに失敗しました。")
      }
    })

    document.getElementById("cancelEditBtn").addEventListener("click", resetMemoForm)
    document.getElementById("resetFormBtn").addEventListener("click", resetMemoForm)

    document.getElementById("memoForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const title = document.getElementById("inputTitle").value.trim()
      const date = document.getElementById("inputDate").value
      if (!title || !date) {
        showToast("会議・録音タイトルと録音日は必須です。")
        return
      }
      const existingId = document.getElementById("memoId").value.trim()
      const payload = {
        id: existingId || nextId("MEMO", state.memos),
        title,
        date,
        minutes: Number(document.getElementById("inputMinutes").value) || 0,
        audioRef: document.getElementById("inputAudioRef").value.trim(),
        category: document.getElementById("inputCategory").value || "商談",
        status: document.getElementById("inputStatus").value,
        participants: document.getElementById("inputParticipants").value.trim(),
        transcript: document.getElementById("inputTranscript").value.trim(),
        summary: document.getElementById("inputSummary").value.trim(),
        decisions: document.getElementById("inputDecisions").value.trim(),
        todos: parseTodosFromTextarea(document.getElementById("inputTodos").value),
        updatedAt: getTodayString(),
      }
      if (existingId) {
        const idx = state.memos.findIndex((m) => m.id === existingId)
        if (idx >= 0) state.memos[idx] = payload
        showToast("録音メモを更新しました。")
      } else {
        state.memos.unshift(payload)
        expandedIds.add(payload.id)
        showToast("録音メモを登録しました。")
      }
      await persistState()
      renderAll()
      resetMemoForm()
      switchTab("list")
    })

    // Template Master
    const resetTplForm = () => {
      document.getElementById("templateForm").reset()
      document.getElementById("templateId").value = ""
      document.getElementById("templateEditBanner").classList.add("hidden")
      document.getElementById("submitTemplateBtn").textContent = "テンプレートを追加"
    }
    document.getElementById("cancelTemplateEditBtn").addEventListener("click", resetTplForm)
    document.getElementById("resetTemplateBtn").addEventListener("click", resetTplForm)
    document.getElementById("templateList").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-tpl-action]")
      if (!btn) return
      const t = state.templates.find((item) => item.id === btn.dataset.id)
      if (!t) return
      if (btn.dataset.tplAction === "edit") {
        document.getElementById("templateId").value = t.id
        document.getElementById("templateName").value = t.name
        document.getElementById("templatePrompt").value = t.prompt
        document.getElementById("templateEditBannerText").textContent = `編集中：${t.name}`
        document.getElementById("templateEditBanner").classList.remove("hidden")
        document.getElementById("submitTemplateBtn").textContent = "変更を保存"
      } else if (btn.dataset.tplAction === "delete") {
        if (!confirm(`テンプレート「${t.name}」を削除しますか？`)) return
        state.templates = state.templates.filter((item) => item.id !== t.id)
        await persistState()
        renderAll()
        showToast("テンプレートを削除しました。")
      }
    })
    document.getElementById("templateForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("templateName").value.trim()
      const prompt = document.getElementById("templatePrompt").value.trim()
      if (!name || !prompt) {
        showToast("カテゴリ名とプロンプト指示は必須です。")
        return
      }
      const id = document.getElementById("templateId").value.trim()
      if (id) {
        const idx = state.templates.findIndex((t) => t.id === id)
        if (idx >= 0) state.templates[idx] = { id, name, prompt }
        showToast("テンプレートを更新しました。")
      } else {
        state.templates.push({ id: nextId("TPL", state.templates), name, prompt })
        showToast("テンプレートを追加しました。")
      }
      await persistState()
      renderAll()
      resetTplForm()
    })

    // Member Master
    const resetMemForm = () => {
      document.getElementById("memberForm").reset()
      document.getElementById("memberId").value = ""
      document.getElementById("memberEditBanner").classList.add("hidden")
      document.getElementById("submitMemberBtn").textContent = "メンバーを追加"
    }
    document.getElementById("cancelMemberEditBtn").addEventListener("click", resetMemForm)
    document.getElementById("resetMemberBtn").addEventListener("click", resetMemForm)
    document.getElementById("memberList").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-mem-action]")
      if (!btn) return
      const m = state.members.find((item) => item.id === btn.dataset.id)
      if (!m) return
      if (btn.dataset.memAction === "edit") {
        document.getElementById("memberId").value = m.id
        document.getElementById("memberName").value = m.name
        document.getElementById("memberRole").value = m.role
        document.getElementById("memberEditBannerText").textContent = `編集中：${m.name}`
        document.getElementById("memberEditBanner").classList.remove("hidden")
        document.getElementById("submitMemberBtn").textContent = "変更を保存"
      } else if (btn.dataset.memAction === "delete") {
        if (!confirm(`メンバー「${m.name}」を削除しますか？`)) return
        state.members = state.members.filter((item) => item.id !== m.id)
        await persistState()
        renderAll()
        showToast("メンバーを削除しました。")
      }
    })
    document.getElementById("memberForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("memberName").value.trim()
      const role = document.getElementById("memberRole").value.trim()
      if (!name || !role) {
        showToast("氏名と部署・役職は必須です。")
        return
      }
      const id = document.getElementById("memberId").value.trim()
      if (id) {
        const idx = state.members.findIndex((m) => m.id === id)
        if (idx >= 0) state.members[idx] = { id, name, role }
        showToast("メンバーを更新しました。")
      } else {
        state.members.push({ id: nextId("MEM", state.members), name, role })
        showToast("メンバーを追加しました。")
      }
      await persistState()
      renderAll()
      resetMemForm()
    })

    // Data tab
    document.getElementById("exportCsvBtn").addEventListener("click", exportCsv)
    document.getElementById("exportJsonBtn").addEventListener("click", exportJson)
    document.getElementById("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (file) importJson(file)
      e.target.value = ""
    })
    document.getElementById("reseedSampleBtn").addEventListener("click", async () => {
      if (!confirm("現在のデータを上書きし、サンプルデータ（録音メモ6件）を再投入しますか？")) {
        return
      }
      state = createSampleData()
      expandedIds = new Set(["MEMO-001"])
      await persistState()
      renderAll()
      resetMemoForm()
      showToast("サンプルデータ（6件）を再投入しました。")
    })
    document.getElementById("resetAllDataBtn").addEventListener("click", async () => {
      if (
        !confirm(
          "すべての録音メモ・要約テンプレート・メンバーを0件に初期化します。よろしいですか？",
        )
      ) {
        return
      }
      state = { version: 1, templates: [], members: [], memos: [] }
      expandedIds.clear()
      await persistState()
      renderAll()
      resetMemoForm()
      showToast("全データを0件に初期化しました。")
    })
  }

  async function init() {
    await loadInitialState()
    bindEvents()
    renderAll()
    resetMemoForm()
    switchTab(activeTab)
  }

  document.addEventListener("DOMContentLoaded", init)
})()
