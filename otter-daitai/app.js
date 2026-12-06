;(() => {
  "use strict"

  const STORAGE_KEY = "otter_daitai_board_v1"
  const FILE_NAME = "otter-daitai-data.json"
  const IDB_NAME = "otter_daitai_fs_handles_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directoryHandle"

  const STATUS_LIST = ["共有済", "レビュー中", "下書き"]
  const FALLBACK_COLORS = ["#0f766e", "#0369a1", "#7c3aed", "#b45309", "#be123c", "#15803d"]

  function getTodayString() {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  }

  function createSampleData() {
    return {
      version: 1,
      speakers: [
        { id: "SPK-001", name: "佐藤 健一", role: "営業部 マネージャー", color: "#0f766e" },
        { id: "SPK-002", name: "田中 美由紀", role: "プロダクト企画 PM", color: "#0369a1" },
        {
          id: "SPK-003",
          name: "山本 大輔",
          role: "システム開発 リードエンジニア",
          color: "#7c3aed",
        },
        { id: "SPK-004", name: "鈴木 彩香", role: "カスタマーサクセス", color: "#b45309" },
        { id: "SPK-005", name: "高橋 誠", role: "人事・採用担当", color: "#be123c" },
      ],
      templates: [
        {
          id: "TPL-001",
          name: "顧客商談",
          body: "【顧客の課題】\n【提案・合意内容】\n【次回までの確認事項】",
        },
        {
          id: "TPL-002",
          name: "定例会議",
          body: "【前回アクション進捗】\n【今週の主要トピック】\n【課題・決定事項】",
        },
        {
          id: "TPL-003",
          name: "社内MTG",
          body: "【目的】\n【議論のポイント】\n【合意事項とネクストアクション】",
        },
        {
          id: "TPL-004",
          name: "採用面談",
          body: "【候補者の強み】\n【懸念点・確認事項】\n【次回選考の申し送り】",
        },
      ],
      meetings: [
        {
          id: "MTG-001",
          title: "株式会社大和ロジスティクス様 倉庫WMS連携キックオフMTG",
          date: "2026-04-14",
          durationMin: 60,
          category: "顧客商談",
          status: "共有済",
          speakers: "佐藤 健一, 山本 大輔, 大和ロジ・中村様",
          summary:
            "千葉第2倉庫の出荷CSV連携について、5月第2週の本番切替で合意。まずはテスト環境で1日3回の自動取込検証を進める方針。",
          transcript: [
            "00:02 [佐藤 健一] 本日は千葉第2倉庫様のWMS連携キックオフにお時間をいただきありがとうございます。",
            "00:08 [大和ロジ・中村様] 現在は毎夕17時に手作業でCSV変換していますが、出荷量が増えて残業の原因になっています。",
            "00:18 [山本 大輔] APIまたはSFTP経由の自動取込に対応できます。出荷項目のマッピング表を今週金曜までに作成します。",
            "00:34 [大和ロジ・中村様] 助かります。こちらからはテスト用のダミー出荷データ50件を明日中に送付します。",
            "00:48 [佐藤 健一] では4月24日に検証結果レビューの定例を設定して、本番移行チェックリストを確定しましょう。",
          ].join("\n"),
          actions: [
            { text: "山本：出荷CSV項目マッピング表を4/17までに作成・共有", done: false },
            { text: "大和ロジ・中村様：ダミー出荷データ50件を4/15までに送付", done: true },
            { text: "佐藤：4/24 14:00の検証レビューMTG招待を送付", done: true },
          ],
          updatedAt: "2026-04-14",
        },
        {
          id: "MTG-002",
          title: "週次プロダクトスプリントレビュー（決済導線＆請求書出力改善）",
          date: "2026-04-15",
          durationMin: 45,
          category: "定例会議",
          status: "共有済",
          speakers: "田中 美由紀, 山本 大輔, 鈴木 彩香",
          summary:
            "請求書PDFの一括ダウンロード機能がステージング完了。スマホ画面でのボタン折り返し崩れを修正し、来週火曜に本番リリース予定。",
          transcript: [
            "00:01 [田中 美由紀] 今週のスプリント成果を確認します。請求書一括出力の実装状況を教えてください。",
            "00:07 [山本 大輔] バックエンドとPC画面は完了しました。375pxのスマホ幅でボタンが少し詰まるので今日中に調整します。",
            "00:21 [鈴木 彩香] 先行モニターの3社様から「経理の月末処理が20分短縮できた」と好評をいただいています。",
            "00:32 [田中 美由紀] 素晴らしいですね。リリースノートと操作ガイドの更新を月曜午前までにお願いします。",
          ].join("\n"),
          actions: [
            { text: "山本：スマホ375px幅のボタン余白修正を4/15中に完了", done: true },
            { text: "鈴木：操作ガイドとリリースノート案を4/20午前までに作成", done: false },
            { text: "田中：本番リリース告知メールを下書き準備", done: false },
          ],
          updatedAt: "2026-04-15",
        },
        {
          id: "MTG-003",
          title: "株式会社北陸食品加工様 受注FAX自動化ヒアリング",
          date: "2026-04-13",
          durationMin: 50,
          category: "顧客商談",
          status: "レビュー中",
          speakers: "佐藤 健一, 田中 美由紀, 北陸食品・小林様",
          summary:
            "月間約1,200枚の受注FAX手入力がボトルネック。主要取引先15社の定型フォーマットから段階的にOCR＋確認画面へ移行する提案を作成へ。",
          transcript: [
            "00:03 [北陸食品・小林様] 朝8時から10時まで事務員3名がかりでFAX注文書をシステムへ打ち込んでいます。",
            "00:15 [佐藤 健一] 上位15社で全体の何割くらいの枚数になりますか？",
            "00:20 [北陸食品・小林様] 上位15社で約75%です。手書きの備考欄だけ人が目視確認できれば十分です。",
            "00:35 [田中 美由紀] 実際のFAXサンプルを5社分ほどいただければ、読取精度の事前検証と概算見積を作成します。",
          ].join("\n"),
          actions: [
            { text: "佐藤：秘密保持契約書（NDA）ひな形を4/16までに送付", done: false },
            { text: "田中：FAX読取検証のデモ画面構成案を4/21までに作成", done: false },
          ],
          updatedAt: "2026-04-13",
        },
        {
          id: "MTG-004",
          title: "カスタマーサクセス定例：解約率改善とオンボーディング見直し",
          date: "2026-04-10",
          durationMin: 40,
          category: "社内MTG",
          status: "共有済",
          speakers: "鈴木 彩香, 田中 美由紀, 佐藤 健一",
          summary:
            "導入初月のログイン頻度が低い顧客ほど3ヶ月以内の解約率が高いことが判明。初回セットアップ伴走チェックリストを標準化する。",
          transcript: [
            "00:02 [鈴木 彩香] 第1四半期のチャーン分析を共有します。初回データ取込でつまずいた顧客の定着率が低めでした。",
            "00:14 [佐藤 健一] 契約直後のキックオフ時に、サンプルデータではなく実データ10件をその場で一緒に入れる運用にしましょう。",
            "00:28 [田中 美由紀] 管理画面側にも「初回設定3ステップ」のガイドを出せるように次スプリントで検討します。",
          ].join("\n"),
          actions: [
            { text: "鈴木：導入初回セットアップチェックリストを4/17までに整備", done: true },
            { text: "田中：初回設定ガイドUIのワイヤーフレームを作成", done: false },
          ],
          updatedAt: "2026-04-10",
        },
        {
          id: "MTG-005",
          title: "中途採用（フロントエンドエンジニア）一次面接フィードバック会議",
          date: "2026-04-16",
          durationMin: 30,
          category: "採用面談",
          status: "レビュー中",
          speakers: "高橋 誠, 山本 大輔",
          summary:
            "候補者A様はレスポンシブ設計とアクセシビリティの実務経験が豊富。二次面接（技術ディスカッション）へ進める方向で調整。",
          transcript: [
            "00:01 [高橋 誠] 本日午前の候補者A様の一次面接について所感をすり合わせます。",
            "00:06 [山本 大輔] UI設計の意図を言語化する力が高く、既存レガシーコードの改善経験も具体的で即戦力と感じました。",
            "00:18 [高橋 誠] では二次面接の日程候補を3案ピックアップして、明日午前中にエージェント経由でご連絡します。",
          ].join("\n"),
          actions: [
            { text: "高橋：二次面接の日程候補を4/17午前までに連絡", done: false },
            { text: "山本：二次面接用の技術ディスカッションお題を共有", done: false },
          ],
          updatedAt: "2026-04-16",
        },
        {
          id: "MTG-006",
          title: "営業部・開発部合同 見積書テンプレート刷新ブレスト",
          date: "2026-04-16",
          durationMin: 35,
          category: "社内MTG",
          status: "下書き",
          speakers: "佐藤 健一, 山本 大輔, 鈴木 彩香",
          summary:
            "案件ごとの見積項目バラつきをなくすため、初期導入・カスタマイズ・保守の3区分テンプレートを統一する方向で議論。",
          transcript: [
            "00:02 [佐藤 健一] 営業担当ごとに見積書の項目粒度が異なり、受注後の開発引き継ぎ時に認識ズレが起きています。",
            "00:14 [山本 大輔] 前提条件と対象外範囲（スコープ外）を必ず明記する欄を固定で入れたいです。",
            "00:25 [鈴木 彩香] 運用開始後のサポート回数も見積段階から明記しておくと、導入後の問い合わせがスムーズになります。",
          ].join("\n"),
          actions: [
            { text: "佐藤：新見積書テンプレートのたたき台を来週水曜までに共有", done: false },
          ],
          updatedAt: "2026-04-16",
        },
      ],
    }
  }

  let state = createSampleData()
  let activeTab = "list"
  let expandedIds = new Set(["MTG-001"])
  let filters = { search: "", category: "", status: "", action: "" }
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

  /* ---------- Utilities ---------- */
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

  function parseActionsFromTextarea(text) {
    return splitLines(text).map((line) => {
      const doneMatch = line.match(/^\[[xX]\]\s*(.+)$/)
      if (doneMatch) return { text: doneMatch[1].trim(), done: true }
      const openMatch = line.match(/^\[\s*\]\s*(.+)$/)
      if (openMatch) return { text: openMatch[1].trim(), done: false }
      return { text: line, done: false }
    })
  }

  function formatActionsForTextarea(actions) {
    if (!Array.isArray(actions)) return ""
    return actions.map((a) => (a.done ? `[x] ${a.text}` : a.text)).join("\n")
  }

  function parseUtteranceLine(line) {
    const m = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)?\s*[\[【]([^\]】]+)[\]】]\s*(.+)$/)
    if (m) {
      return { time: m[1] || "--:--", speaker: m[2].trim(), text: m[3].trim() }
    }
    const colon = line.match(/^([^：:]{1,18})[：:]\s*(.+)$/)
    if (colon) {
      return { time: "--:--", speaker: colon[1].trim(), text: colon[2].trim() }
    }
    return { time: "--:--", speaker: "メモ", text: line }
  }

  function getSpeakerColor(speakerName) {
    const found = state.speakers.find(
      (s) =>
        s.name === speakerName || s.name.startsWith(speakerName) || speakerName.includes(s.name),
    )
    if (found && found.color) return found.color
    let hash = 0
    for (let i = 0; i < speakerName.length; i++) {
      hash = (hash * 31 + speakerName.charCodeAt(i)) % FALLBACK_COLORS.length
    }
    return FALLBACK_COLORS[Math.abs(hash) % FALLBACK_COLORS.length]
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
      speakers: Array.isArray(raw?.speakers) ? raw.speakers : fb.speakers,
      templates: Array.isArray(raw?.templates) ? raw.templates : fb.templates,
      meetings: Array.isArray(raw?.meetings) ? raw.meetings : [],
    }
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatTimeNow()
    } catch {
      showToast("localStorage容量上限です。JSONバックアップを保存してください。")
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
        if (parsed && Array.isArray(parsed.meetings)) {
          if (
            confirm(
              `フォルダ内に既存の ${FILE_NAME}（${parsed.meetings.length}件）が見つかりました。読み込みますか？`,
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
    const total = state.meetings.length
    const shared = state.meetings.filter((m) => m.status === "共有済").length
    const openActions = state.meetings.reduce(
      (sum, m) => sum + (Array.isArray(m.actions) ? m.actions.filter((a) => !a.done).length : 0),
      0,
    )
    const utterances = state.meetings.reduce((sum, m) => sum + splitLines(m.transcript).length, 0)

    document.getElementById("kpiTotal").textContent = `${total}件`
    document.getElementById("kpiShared").textContent = `${shared}件`
    document.getElementById("kpiOpenActions").textContent = `${openActions}件`
    document.getElementById("kpiUtterances").textContent = `${utterances}件`
  }

  function renderSelectors() {
    const cats = Array.from(
      new Set([
        "顧客商談",
        "定例会議",
        "社内MTG",
        "採用面談",
        ...state.templates.map((t) => t.name),
        ...state.meetings.map((m) => m.category),
      ]),
    ).filter(Boolean)

    const fCat = document.getElementById("filterCategory")
    const prevFCat = fCat.value
    fCat.innerHTML =
      '<option value="">すべての種別</option>' +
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
      "": state.meetings.length,
      共有済: state.meetings.filter((m) => m.status === "共有済").length,
      レビュー中: state.meetings.filter((m) => m.status === "レビュー中").length,
      下書き: state.meetings.filter((m) => m.status === "下書き").length,
    }
    chips.innerHTML = ["", ...STATUS_LIST]
      .map((st) => {
        const label = st || "すべて"
        return `<button type="button" class="chip ${filters.status === st ? "active" : ""}" data-chip-status="${escapeHtml(st)}">${escapeHtml(label)}（${counts[st]}）</button>`
      })
      .join("")

    const picker = document.getElementById("speakerPicker")
    picker.innerHTML = state.speakers
      .map(
        (s) => `
      <button type="button" class="speaker-chip" data-pick-speaker="${escapeHtml(s.name)}">
        <span class="speaker-dot" style="background:${escapeHtml(s.color || "#0f766e")}"></span>
        ＋ ${escapeHtml(s.name)}
      </button>`,
      )
      .join("")
  }

  function getFilteredMeetings() {
    const q = filters.search.trim().toLowerCase()
    return state.meetings.filter((m) => {
      if (filters.category && m.category !== filters.category) return false
      if (filters.status && m.status !== filters.status) return false
      const openCount = (m.actions || []).filter((a) => !a.done).length
      if (filters.action === "open" && openCount === 0) return false
      if (filters.action === "done" && openCount > 0) return false
      if (q) {
        const hay = [
          m.title,
          m.category,
          m.speakers,
          m.summary,
          m.transcript,
          (m.actions || []).map((a) => a.text).join(" "),
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  function renderMeetingList() {
    const container = document.getElementById("recordList")
    const items = getFilteredMeetings()
    document.getElementById("listCountText").textContent = `表示中：${items.length}件`

    if (!items.length) {
      container.innerHTML =
        '<div class="empty-state">該当する会議ログがありません。条件を変更するか新規作成してください。</div>'
      return
    }

    container.innerHTML = items
      .map((m) => {
        const expanded = expandedIds.has(m.id)
        const stClass =
          m.status === "共有済"
            ? "badge-shared"
            : m.status === "レビュー中"
              ? "badge-review"
              : "badge-draft"
        const actions = Array.isArray(m.actions) ? m.actions : []
        const openCount = actions.filter((a) => !a.done).length
        const utterances = splitLines(m.transcript).map(parseUtteranceLine)

        return `
        <article class="record-card">
          <div class="record-header">
            <div class="record-header-main">
              <div class="record-badges">
                <span class="badge ${stClass}">${escapeHtml(m.status)}</span>
                <span class="badge badge-muted">${escapeHtml(m.category)}</span>
                <span class="badge badge-muted">${escapeHtml(m.date)}（${escapeHtml(m.durationMin || 30)}分）</span>
                <span class="badge ${openCount > 0 ? "badge-open" : "badge-shared"}">
                  アクション未完了 ${openCount}/${actions.length}件
                </span>
              </div>
              <h3 class="record-title">${escapeHtml(m.title)}</h3>
              ${m.summary ? `<p class="record-summary-preview">${escapeHtml(m.summary)}</p>` : ""}
            </div>
            <button type="button" class="btn btn-sm" data-action="toggle" data-id="${escapeHtml(m.id)}">
              ${expanded ? "▲ 折りたたむ" : "▼ 発言ログ・アクションを見る"}
            </button>
          </div>

          ${
            expanded
              ? `
            <div class="record-detail">
              ${
                m.speakers
                  ? `<div><div class="detail-section-title">参加話者</div><div style="font-size:13px;">${escapeHtml(m.speakers)}</div></div>`
                  : ""
              }
              <div>
                <div class="detail-section-title">話者別タイムスタンプ発言ログ（${utterances.length}件）</div>
                <div class="utterance-list">
                  ${
                    utterances.length
                      ? utterances
                          .map(
                            (u) => `
                      <div class="utterance-row">
                        <span class="utterance-time">${escapeHtml(u.time)}</span>
                        <span class="utterance-speaker" style="background:${escapeHtml(getSpeakerColor(u.speaker))}">${escapeHtml(u.speaker)}</span>
                        <span class="utterance-text">${escapeHtml(u.text)}</span>
                      </div>`,
                          )
                          .join("")
                      : '<span style="font-size:12px;color:#64748b;">発言ログ未入力</span>'
                  }
                </div>
              </div>
              <div>
                <div class="detail-section-title">抽出アクションアイテム（クリックで完了切替）</div>
                <div class="action-checklist">
                  ${
                    actions.length
                      ? actions
                          .map(
                            (a, idx) => `
                      <label class="action-item ${a.done ? "is-done" : ""}">
                        <input type="checkbox" data-toggle-action="${escapeHtml(m.id)}" data-idx="${idx}" ${a.done ? "checked" : ""} />
                        <span>${escapeHtml(a.text)}</span>
                      </label>`,
                          )
                          .join("")
                      : '<span style="font-size:12px;color:#64748b;">アクション未登録</span>'
                  }
                </div>
              </div>
            </div>`
              : ""
          }

          <div class="record-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-action="copy-md" data-id="${escapeHtml(m.id)}">📋 Markdownコピー</button>
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(m.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm" data-action="duplicate" data-id="${escapeHtml(m.id)}">📑 複製</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(m.id)}">🗑 削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasters() {
    const spkList = document.getElementById("speakerList")
    spkList.innerHTML = state.speakers.length
      ? state.speakers
          .map(
            (s) => `
        <div class="master-item">
          <div class="master-item-info">
            <div class="master-item-title">
              <span class="speaker-dot" style="background:${escapeHtml(s.color || "#0f766e")}"></span>
              ${escapeHtml(s.name)}
            </div>
            <div class="master-item-sub">${escapeHtml(s.role)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-spk-action="edit" data-id="${escapeHtml(s.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-spk-action="delete" data-id="${escapeHtml(s.id)}">削除</button>
          </div>
        </div>`,
          )
          .join("")
      : '<div class="empty-state">話者マスタがありません。</div>'

    const tplList = document.getElementById("templateList")
    tplList.innerHTML = state.templates.length
      ? state.templates
          .map(
            (t) => `
        <div class="master-item">
          <div class="master-item-info">
            <div class="master-item-title">${escapeHtml(t.name)}</div>
            <div class="master-item-sub">${escapeHtml(t.body).replace(/\n/g, " / ")}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-tpl-action="edit" data-id="${escapeHtml(t.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-tpl-action="delete" data-id="${escapeHtml(t.id)}">削除</button>
          </div>
        </div>`,
          )
          .join("")
      : '<div class="empty-state">テンプレートがありません。</div>'
  }

  function renderAll() {
    renderKpis()
    renderSelectors()
    renderMeetingList()
    renderMasters()
  }

  /* ---------- Form & Markdown ---------- */
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function resetMeetingForm() {
    document.getElementById("meetingForm").reset()
    document.getElementById("meetingId").value = ""
    document.getElementById("inputDate").value = getTodayString()
    document.getElementById("inputDuration").value = "45"
    document.getElementById("formHeading").textContent = "新規会議ログの作成"
    document.getElementById("submitMeetingBtn").textContent = "会議ログを保存する"
    document.getElementById("editBanner").classList.add("hidden")
  }

  function loadMeetingIntoForm(m) {
    document.getElementById("meetingId").value = m.id
    document.getElementById("inputTitle").value = m.title || ""
    document.getElementById("inputDate").value = m.date || getTodayString()
    document.getElementById("inputDuration").value = String(m.durationMin || 45)
    document.getElementById("inputCategory").value = m.category || ""
    document.getElementById("inputStatus").value = m.status || "下書き"
    document.getElementById("inputSpeakers").value = m.speakers || ""
    document.getElementById("inputSummary").value = m.summary || ""
    document.getElementById("inputTranscript").value = m.transcript || ""
    document.getElementById("inputActions").value = formatActionsForTextarea(m.actions)
    document.getElementById("formHeading").textContent = "会議ログを編集"
    document.getElementById("submitMeetingBtn").textContent = "変更を保存する"
    document.getElementById("editBannerText").textContent = `編集中：${m.title}`
    document.getElementById("editBanner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function buildMarkdown(m) {
    const actions = (m.actions || []).map((a) => `- [${a.done ? "x" : " "}] ${a.text}`).join("\n")
    return [
      `# ${m.title}`,
      `- 開催日：${m.date}（${m.durationMin || 30}分）`,
      `- 種別：${m.category} ／ ステータス：${m.status}`,
      `- 参加話者：${m.speakers || "未設定"}`,
      "",
      "## サマリー",
      m.summary || "（未入力）",
      "",
      "## アクションアイテム",
      actions || "- なし",
      "",
      "## 話者別発言ログ",
      m.transcript || "（未入力）",
    ].join("\n")
  }

  function extractActionCandidates() {
    const lines = splitLines(document.getElementById("inputTranscript").value)
    if (!lines.length) {
      showToast("先に発言ログを入力してください。")
      return
    }
    const keywords =
      /(までに|お願いします|対応します|作成します|送付します|確認します|共有します|調整します|準備|TODO|宿題)/i
    const existing = new Set(splitLines(document.getElementById("inputActions").value))
    const extracted = []

    lines.forEach((line) => {
      const u = parseUtteranceLine(line)
      if (keywords.test(u.text)) {
        const candidate = `${u.speaker}：${u.text}`
        if (!existing.has(candidate)) {
          extracted.push(candidate)
          existing.add(candidate)
        }
      }
    })

    if (!extracted.length) {
      showToast("「までに」「お願いします」「作成します」等を含む候補行が見つかりませんでした。")
      return
    }
    const actionArea = document.getElementById("inputActions")
    actionArea.value = [actionArea.value.trim(), ...extracted].filter(Boolean).join("\n")
    showToast(`発言ログから ${extracted.length}件のアクション候補を追加しました。`)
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
      "会議タイトル",
      "開催日",
      "所要時間(分)",
      "種別",
      "ステータス",
      "参加話者",
      "サマリー",
      "未完了アクション数",
      "アクション一覧",
    ]
    const rows = state.meetings.map((m) => {
      const actions = Array.isArray(m.actions) ? m.actions : []
      const openCount = actions.filter((a) => !a.done).length
      return [
        m.id,
        m.title,
        m.date,
        m.durationMin || "",
        m.category,
        m.status,
        m.speakers,
        m.summary,
        openCount,
        actions.map((a) => `${a.done ? "[済]" : "[未]"}${a.text}`).join(" / "),
      ]
    })
    const csv =
      "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")
    downloadFile(`otter-daitai-meetings-${getTodayString()}.csv`, csv, "text/csv;charset=utf-8")
    showToast("UTF-8 BOM付きCSVをダウンロードしました。")
  }

  function exportJson() {
    downloadFile(
      `otter-daitai-backup-${getTodayString()}.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました。")
  }

  async function importJson(file) {
    try {
      const parsed = JSON.parse(await file.text())
      if (!parsed || !Array.isArray(parsed.meetings)) {
        showToast("有効なバックアップJSONではありません。")
        return
      }
      if (!confirm(`JSONファイル（${parsed.meetings.length}件）で上書き復元しますか？`)) return
      state = normalizeState(parsed)
      await persistState()
      renderAll()
      resetMeetingForm()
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
      resetMeetingForm()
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
      renderMeetingList()
    })
    document.getElementById("filterCategory").addEventListener("change", (e) => {
      filters.category = e.target.value
      renderMeetingList()
    })
    document.getElementById("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderSelectors()
      renderMeetingList()
    })
    document.getElementById("filterAction").addEventListener("change", (e) => {
      filters.action = e.target.value
      renderMeetingList()
    })
    document.getElementById("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      document.getElementById("filterStatus").value = filters.status
      renderSelectors()
      renderMeetingList()
    })
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      filters = { search: "", category: "", status: "", action: "" }
      document.getElementById("searchInput").value = ""
      document.getElementById("filterCategory").value = ""
      document.getElementById("filterStatus").value = ""
      document.getElementById("filterAction").value = ""
      renderSelectors()
      renderMeetingList()
    })

    document.getElementById("expandAllBtn").addEventListener("click", () => {
      state.meetings.forEach((m) => expandedIds.add(m.id))
      renderMeetingList()
    })
    document.getElementById("collapseAllBtn").addEventListener("click", () => {
      expandedIds.clear()
      renderMeetingList()
    })

    // List interactions
    document.getElementById("recordList").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const m = state.meetings.find((item) => item.id === btn.dataset.id)
      if (!m) return
      const action = btn.dataset.action
      if (action === "toggle") {
        if (expandedIds.has(m.id)) expandedIds.delete(m.id)
        else expandedIds.add(m.id)
        renderMeetingList()
      } else if (action === "copy-md") {
        try {
          await navigator.clipboard.writeText(buildMarkdown(m))
          showToast("Markdown議事録をクリップボードにコピーしました。")
        } catch {
          showToast("コピーに失敗しました。")
        }
      } else if (action === "edit") {
        loadMeetingIntoForm(m)
      } else if (action === "duplicate") {
        const copy = {
          ...m,
          id: nextId("MTG", state.meetings),
          title: `${m.title}（コピー）`,
          status: "下書き",
          actions: (m.actions || []).map((a) => ({ ...a })),
          updatedAt: getTodayString(),
        }
        state.meetings.unshift(copy)
        expandedIds.add(copy.id)
        await persistState()
        renderAll()
        showToast("会議ログを複製しました。")
      } else if (action === "delete") {
        if (!confirm(`「${m.title}」を削除しますか？`)) return
        state.meetings = state.meetings.filter((item) => item.id !== m.id)
        expandedIds.delete(m.id)
        await persistState()
        renderAll()
        showToast("会議ログを削除しました。")
      }
    })

    document.getElementById("recordList").addEventListener("change", async (e) => {
      const cb = e.target.closest("[data-toggle-action]")
      if (!cb) return
      const m = state.meetings.find((item) => item.id === cb.dataset.toggleAction)
      const idx = Number(cb.dataset.idx)
      if (!m || !m.actions || !m.actions[idx]) return
      m.actions[idx].done = cb.checked
      m.updatedAt = getTodayString()
      await persistState()
      renderKpis()
      renderMeetingList()
    })

    // Form helpers
    document.getElementById("speakerPicker").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pick-speaker]")
      if (!btn) return
      const name = btn.dataset.pickSpeaker
      const input = document.getElementById("inputSpeakers")
      const list = input.value
        .split(/[,、]/)
        .map((s) => s.trim())
        .filter(Boolean)
      if (!list.includes(name)) {
        list.push(name)
        input.value = list.join(", ")
      }
      const tr = document.getElementById("inputTranscript")
      const prefix = tr.value.trim() ? "\n" : ""
      tr.value = `${tr.value.trim()}${prefix}00:00 [${name}] `
      tr.focus()
    })

    document.getElementById("applyTemplateBtn").addEventListener("click", () => {
      const id = document.getElementById("templateApplySelect").value
      const tpl = state.templates.find((t) => t.id === id)
      if (!tpl) {
        showToast("挿入するテンプレートを選択してください。")
        return
      }
      document.getElementById("inputCategory").value = tpl.name
      const sum = document.getElementById("inputSummary")
      sum.value = sum.value.trim() ? `${sum.value.trim()}\n${tpl.body}` : tpl.body
      showToast(`テンプレート「${tpl.name}」を挿入しました。`)
    })

    document.getElementById("extractActionsBtn").addEventListener("click", extractActionCandidates)
    document.getElementById("cancelEditBtn").addEventListener("click", resetMeetingForm)
    document.getElementById("resetFormBtn").addEventListener("click", resetMeetingForm)

    document.getElementById("meetingForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const title = document.getElementById("inputTitle").value.trim()
      const date = document.getElementById("inputDate").value
      if (!title || !date) {
        showToast("会議タイトルと開催日は必須です。")
        return
      }
      const existingId = document.getElementById("meetingId").value.trim()
      const payload = {
        id: existingId || nextId("MTG", state.meetings),
        title,
        date,
        durationMin: Number(document.getElementById("inputDuration").value) || 30,
        category: document.getElementById("inputCategory").value || "社内MTG",
        status: document.getElementById("inputStatus").value,
        speakers: document.getElementById("inputSpeakers").value.trim(),
        summary: document.getElementById("inputSummary").value.trim(),
        transcript: document.getElementById("inputTranscript").value.trim(),
        actions: parseActionsFromTextarea(document.getElementById("inputActions").value),
        updatedAt: getTodayString(),
      }

      if (existingId) {
        const idx = state.meetings.findIndex((m) => m.id === existingId)
        if (idx >= 0) state.meetings[idx] = payload
        showToast("会議ログを更新しました。")
      } else {
        state.meetings.unshift(payload)
        expandedIds.add(payload.id)
        showToast("会議ログを登録しました。")
      }
      await persistState()
      renderAll()
      resetMeetingForm()
      switchTab("list")
    })

    // Speaker Master
    const resetSpkForm = () => {
      document.getElementById("speakerForm").reset()
      document.getElementById("speakerId").value = ""
      document.getElementById("speakerColor").value = "#0f766e"
      document.getElementById("speakerEditBanner").classList.add("hidden")
      document.getElementById("submitSpeakerBtn").textContent = "話者を追加"
    }
    document.getElementById("cancelSpeakerEditBtn").addEventListener("click", resetSpkForm)
    document.getElementById("resetSpeakerBtn").addEventListener("click", resetSpkForm)
    document.getElementById("speakerList").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-spk-action]")
      if (!btn) return
      const s = state.speakers.find((item) => item.id === btn.dataset.id)
      if (!s) return
      if (btn.dataset.spkAction === "edit") {
        document.getElementById("speakerId").value = s.id
        document.getElementById("speakerName").value = s.name
        document.getElementById("speakerRole").value = s.role
        document.getElementById("speakerColor").value = s.color || "#0f766e"
        document.getElementById("speakerEditBannerText").textContent = `編集中：${s.name}`
        document.getElementById("speakerEditBanner").classList.remove("hidden")
        document.getElementById("submitSpeakerBtn").textContent = "変更を保存"
      } else if (btn.dataset.spkAction === "delete") {
        if (!confirm(`話者「${s.name}」を削除しますか？`)) return
        state.speakers = state.speakers.filter((item) => item.id !== s.id)
        await persistState()
        renderAll()
        showToast("話者を削除しました。")
      }
    })
    document.getElementById("speakerForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("speakerName").value.trim()
      const role = document.getElementById("speakerRole").value.trim()
      const color = document.getElementById("speakerColor").value || "#0f766e"
      if (!name || !role) {
        showToast("話者名と所属・役割は必須です。")
        return
      }
      const id = document.getElementById("speakerId").value.trim()
      if (id) {
        const idx = state.speakers.findIndex((s) => s.id === id)
        if (idx >= 0) state.speakers[idx] = { id, name, role, color }
        showToast("話者を更新しました。")
      } else {
        state.speakers.push({ id: nextId("SPK", state.speakers), name, role, color })
        showToast("話者を追加しました。")
      }
      await persistState()
      renderAll()
      resetSpkForm()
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
        document.getElementById("templateBody").value = t.body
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
      const body = document.getElementById("templateBody").value.trim()
      if (!name || !body) {
        showToast("会議種別名とひな形本文は必須です。")
        return
      }
      const id = document.getElementById("templateId").value.trim()
      if (id) {
        const idx = state.templates.findIndex((t) => t.id === id)
        if (idx >= 0) state.templates[idx] = { id, name, body }
        showToast("テンプレートを更新しました。")
      } else {
        state.templates.push({ id: nextId("TPL", state.templates), name, body })
        showToast("テンプレートを追加しました。")
      }
      await persistState()
      renderAll()
      resetTplForm()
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
      if (!confirm("現在のデータを上書きし、サンプルデータ（会議ログ6件）を再投入しますか？")) {
        return
      }
      state = createSampleData()
      expandedIds = new Set(["MTG-001"])
      await persistState()
      renderAll()
      resetMeetingForm()
      showToast("サンプルデータ（6件）を再投入しました。")
    })
    document.getElementById("resetAllDataBtn").addEventListener("click", async () => {
      if (!confirm("すべての会議ログ・話者・テンプレートを0件に初期化します。よろしいですか？")) {
        return
      }
      state = { version: 1, speakers: [], templates: [], meetings: [] }
      expandedIds.clear()
      await persistState()
      renderAll()
      resetMeetingForm()
      showToast("全データを0件に初期化しました。")
    })
  }

  async function init() {
    await loadInitialState()
    bindEvents()
    renderAll()
    resetMeetingForm()
    switchTab(activeTab)
  }

  document.addEventListener("DOMContentLoaded", init)
})()
