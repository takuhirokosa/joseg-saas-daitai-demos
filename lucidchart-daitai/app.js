;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_lucidchart_daitai_v1"
  const FS_DB_NAME = "lucidchart-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "lucidchart-daitai-data.json"

  const STEP_TYPES = {
    process: { label: "処理・作業", badgeClass: "badge-process" },
    decision: { label: "判断・分岐", badgeClass: "badge-decision" },
    handoff: { label: "引継・承認", badgeClass: "badge-handoff" },
    terminal: { label: "開始・完了", badgeClass: "badge-terminal" },
  }

  const DIAGRAM_CATEGORIES = [
    "業務フロー（スイムレーン）",
    "問い合わせ・一次対応",
    "承認・稟議フロー",
    "採用・オンボーディング",
    "システム構成・データ連携",
  ]

  function getTodayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function createId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function createSampleDiagrams() {
    const today = getTodayIso()
    return [
      {
        id: "dg-sales-flow",
        title: "受注〜請求・入金確認 業務フロー（標準版）",
        category: "業務フロー（スイムレーン）",
        owner: "業務改善担当・佐藤",
        description:
          "問い合わせ受付から見積作成、受注処理、納品、請求書発行、入金消込までの標準フロー。経理と営業の二重転記箇所を可視化。",
        updatedAt: today,
        steps: [
          {
            id: "st-101",
            order: 1,
            role: "営業担当",
            type: "terminal",
            title: "問い合わせ受付・ヒアリング記録",
            tool: "問い合わせフォーム / 社内メモ",
            durationMin: 15,
            nextStepText: "見積作成へ進む",
            branchCondition: "",
            detail: "顧客名・希望納期・予算感・既存課題を確認し、案件管理台帳へ登録する。",
            isBottleneck: false,
          },
          {
            id: "st-102",
            order: 2,
            role: "営業担当",
            type: "process",
            title: "見積書ドラフト作成",
            tool: "見積テンプレート",
            durationMin: 25,
            nextStepText: "金額チェック分岐へ",
            branchCondition: "",
            detail: "単価表をもとに見積書を作成。値引きや特注要件がある場合は備考へ明記。",
            isBottleneck: false,
          },
          {
            id: "st-103",
            order: 3,
            role: "社長・責任者",
            type: "decision",
            title: "見積金額50万円以上または値引きあり？",
            tool: "社内チャット",
            durationMin: 10,
            nextStepText: "YES: 事前承認後に送付 / NO: 営業判断で送付",
            branchCondition: "YES → 粗利率チェック＆承認 / NO → そのまま顧客送付",
            detail: "粗利率30%未満になる案件は必ず事前承認を通すルール。",
            isBottleneck: true,
          },
          {
            id: "st-104",
            order: 4,
            role: "営業担当",
            type: "handoff",
            title: "受注確定・制作/現場へ案件引継ぎ",
            tool: "案件管理ボード",
            durationMin: 20,
            nextStepText: "納品・検収へ",
            branchCondition: "",
            detail: "発注書（または申込メール）を受領したら、仕様と納期を制作担当へ引き継ぐ。",
            isBottleneck: true,
          },
          {
            id: "st-105",
            order: 5,
            role: "制作・現場担当",
            type: "process",
            title: "納品作業・完了報告書の送付",
            tool: "メール / 共有フォルダ",
            durationMin: 40,
            nextStepText: "経理へ請求依頼",
            branchCondition: "",
            detail: "顧客検収OKをもらったら完了日を台帳へ入力し、経理へ請求可能ステータスで通知。",
            isBottleneck: false,
          },
          {
            id: "st-106",
            order: 6,
            role: "経理・バックオフィス",
            type: "terminal",
            title: "請求書発行・月末入金消込",
            tool: "会計ソフト / ネットバンキング",
            durationMin: 15,
            nextStepText: "完了（未入金時は翌営業日リマインド）",
            branchCondition: "",
            detail: "インボイス対応請求書を発行し、翌月末の着金を確認して案件クローズ。",
            isBottleneck: false,
          },
        ],
      },
      {
        id: "dg-support-flow",
        title: "顧客問い合わせ・クレーム一次対応フロー",
        category: "問い合わせ・一次対応",
        owner: "カスタマー担当・鈴木",
        description:
          "電話・メール・LINEで届く問い合わせを一次切り分けし、2時間以内に初動返信するための社内フロー。",
        updatedAt: today,
        steps: [
          {
            id: "st-201",
            order: 1,
            role: "受付・事務スタッフ",
            type: "terminal",
            title: "問い合わせ受領・緊急度チェック",
            tool: "共有メール / LINE公式",
            durationMin: 5,
            nextStepText: "種別判定へ",
            branchCondition: "",
            detail: "顧客名・契約プラン・発生時刻を聞き取り、対応チケットへ起票する。",
            isBottleneck: false,
          },
          {
            id: "st-202",
            order: 2,
            role: "受付・事務スタッフ",
            type: "decision",
            title: "FAQで即答できる定型質問か？",
            tool: "社内マニュアル",
            durationMin: 5,
            nextStepText: "YES: テンプレ返信で完了 / NO: 担当者へエスカレ",
            branchCondition: "YES → テンプレ案内して終了 / NO → 専門担当へ引き継ぎ",
            detail: "請求書再発行や営業時間などは受付で完結させる。",
            isBottleneck: false,
          },
          {
            id: "st-203",
            order: 3,
            role: "専門担当・責任者",
            type: "handoff",
            title: "原因調査・対応方針の確定",
            tool: "社内チャット / 対応履歴表",
            durationMin: 30,
            nextStepText: "回答送付＆再発防止メモ登録",
            branchCondition: "",
            detail: "返金や納期変更を伴う場合は責任者確認を取り、顧客へ誠実に状況共有する。",
            isBottleneck: true,
          },
          {
            id: "st-204",
            order: 4,
            role: "受付・事務スタッフ",
            type: "terminal",
            title: "解決確認・FAQへ追記してクローズ",
            tool: "FAQ管理表",
            durationMin: 10,
            nextStepText: "完了",
            branchCondition: "",
            detail: "同じ質問が2回続いたらFAQへ追記し、次回から受付完結できるようにする。",
            isBottleneck: false,
          },
        ],
      },
      {
        id: "dg-hiring-flow",
        title: "採用応募〜入社オンボーディング手順図",
        category: "採用・オンボーディング",
        owner: "採用担当・高橋",
        description:
          "応募受付から書類選考、面接、内定承諾、PC・アカウント準備までの抜け漏れを防ぐ手順図。",
        updatedAt: today,
        steps: [
          {
            id: "st-301",
            order: 1,
            role: "採用担当",
            type: "terminal",
            title: "応募受付・24時間以内の受領連絡",
            tool: "採用管理シート / メール",
            durationMin: 10,
            nextStepText: "書類選考へ",
            branchCondition: "",
            detail: "履歴書・職務経歴書を社内共有フォルダへ格納し、面接官へレビュー依頼。",
            isBottleneck: false,
          },
          {
            id: "st-302",
            order: 2,
            role: "現場マネージャー",
            type: "decision",
            title: "書類通過・面接設定の可否判断",
            tool: "評価シート",
            durationMin: 15,
            nextStepText: "通過: 候補日提示 / 見送り: お祈り連絡",
            branchCondition: "通過 → 1次面接日程調整 / 見送り → 3営業日以内に通知",
            detail: "必須スキルとカルチャーフィットの2軸でA/B/C評価を付ける。",
            isBottleneck: true,
          },
          {
            id: "st-303",
            order: 3,
            role: "社長・責任者",
            type: "handoff",
            title: "最終面接・条件通知書（オファー）作成",
            tool: "条件通知書テンプレ",
            durationMin: 45,
            nextStepText: "内定承諾後に総務へ引継",
            branchCondition: "",
            detail: "入社日・年収・試用期間条件を明文化して送付する。",
            isBottleneck: false,
          },
          {
            id: "st-304",
            order: 4,
            role: "総務・バックオフィス",
            type: "terminal",
            title: "PC手配・アカウント発行・初日オリエン実施",
            tool: "入社チェックリスト",
            durationMin: 60,
            nextStepText: "入社初日オンボーディング完了",
            branchCondition: "",
            detail: "メール・チャット・勤怠アカウントを入社3営業日前までに用意する。",
            isBottleneck: false,
          },
        ],
      },
      {
        id: "dg-webinar-flow",
        title: "UTAGE・オートウェビナー集客〜個別相談フロー",
        category: "システム構成・データ連携",
        owner: "マーケ担当・小宇佐",
        description:
          "SNS・ブログ流入からUTAGE登録、ステップ配信、ウェビナー視聴、個別相談予約までの導線設計図。",
        updatedAt: today,
        steps: [
          {
            id: "st-401",
            order: 1,
            role: "集客チャネル（SNS/記事）",
            type: "terminal",
            title: "解説記事・体験版から登録LPへ送客",
            tool: "ブログ / SNS",
            durationMin: 5,
            nextStepText: "UTAGE登録フォームへ",
            branchCondition: "",
            detail: "課題に気づいた読者へ無料特典・体験版の導線を提示する。",
            isBottleneck: false,
          },
          {
            id: "st-402",
            order: 2,
            role: "UTAGE（自動配信基盤）",
            type: "process",
            title: "メール・LINE自動登録＆特典配布",
            tool: "UTAGE",
            durationMin: 1,
            nextStepText: "ウェビナー視聴案内へ",
            branchCondition: "",
            detail: "登録直後に特典リンクと視聴URLを自動送付し、リマインド配信を予約。",
            isBottleneck: false,
          },
          {
            id: "st-403",
            order: 3,
            role: "UTAGE（自動配信基盤）",
            type: "decision",
            title: "ウェビナー視聴完了・相談申込あり？",
            tool: "UTAGE シナリオ分岐",
            durationMin: 1,
            nextStepText: "申込あり: 日程確定 / 未申込: フォロー配信",
            branchCondition: "申込あり → 事前ヒアリング送信 / 未申込 → 事例紹介ステップへ",
            detail: "視聴状況に応じて適切なフォローメッセージを出し分ける。",
            isBottleneck: false,
          },
          {
            id: "st-404",
            order: 4,
            role: "コンサル・営業担当",
            type: "terminal",
            title: "個別相談実施・提案書提示",
            tool: "オンライン会議 / 提案資料",
            durationMin: 45,
            nextStepText: "成約または継続フォローへ",
            branchCondition: "",
            detail: "事前アンケートをもとに現状課題を整理し、最適な導入プランを提案。",
            isBottleneck: false,
          },
        ],
      },
    ]
  }

  function createDefaultState() {
    const diagrams = createSampleDiagrams()
    return {
      activeTab: "board",
      selectedDiagramId: diagrams[0].id,
      boardViewMode: "swimlane",
      roleFilter: "ALL",
      onlyBottleneck: false,
      searchQuery: "",
      exportFormat: "mermaid",
      diagrams,
    }
  }

  function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      if (!parsed || !Array.isArray(parsed.diagrams) || parsed.diagrams.length === 0) {
        return createDefaultState()
      }
      const merged = { ...createDefaultState(), ...parsed }
      if (!merged.diagrams.some((d) => d.id === merged.selectedDiagramId)) {
        merged.selectedDiagramId = merged.diagrams[0].id
      }
      return merged
    } catch {
      return createDefaultState()
    }
  }

  let state = loadInitialState()
  let directoryHandle = null
  let folderStatus = "local"
  let folderName = ""
  let lastSavedAt = ""

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(showToast._timer)
    showToast._timer = setTimeout(() => {
      el.classList.add("hidden")
    }, 2800)
  }

  // IndexedDB helpers for File System Access API
  function openFsDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"))
        return
      }
      const req = indexedDB.open(FS_DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(FS_STORE_NAME)) {
          db.createObjectStore(FS_STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToDb(handle) {
    const db = await openFsDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function getHandleFromDb() {
    const db = await openFsDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function clearHandleFromDb() {
    const db = await openFsDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!directoryHandle) return false
    try {
      const perm = await directoryHandle.queryPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        folderStatus = "needs_permission"
        renderStorageBar()
        return false
      }
      const fileHandle = await directoryHandle.getFileHandle(SAVE_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      folderStatus = "connected"
      lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
      renderStorageBar()
      return true
    } catch {
      folderStatus = "needs_permission"
      renderStorageBar()
      return false
    }
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore storage quota errors
    }
    if (directoryHandle) {
      await writeStateToFolder()
    }
  }

  async function initFolderHandle() {
    if (!("showDirectoryPicker" in window)) return
    try {
      const saved = await getHandleFromDb()
      if (!saved) return
      directoryHandle = saved
      folderName = saved.name || "選択フォルダ"
      const perm = await saved.queryPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderStatus = "connected"
      } else {
        folderStatus = "needs_permission"
      }
      renderStorageBar()
      if (state.activeTab === "data") renderDataTab()
    } catch {
      // ignore
    }
  }

  async function connectFolder() {
    if (!("showDirectoryPicker" in window)) {
      showToast("PCフォルダ自動保存はPC版Chrome／Edgeでご利用いただけます。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      directoryHandle = handle
      folderName = handle.name || "選択フォルダ"
      await saveHandleToDb(handle)
      folderStatus = "connected"
      await writeStateToFolder()
      renderStorageBar()
      if (state.activeTab === "data") renderDataTab()
      showToast(`フォルダ「${folderName}」へ自動保存を開始しました`)
    } catch {
      showToast("フォルダの接続をキャンセルしました")
    }
  }

  async function reconnectFolder() {
    if (!directoryHandle) return connectFolder()
    try {
      const perm = await directoryHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderStatus = "connected"
        await writeStateToFolder()
        renderStorageBar()
        if (state.activeTab === "data") renderDataTab()
        showToast(`フォルダ「${folderName}」へ再接続しました`)
      }
    } catch {
      showToast("再接続に失敗しました。フォルダを選び直してください。")
    }
  }

  async function disconnectFolder() {
    directoryHandle = null
    folderName = ""
    folderStatus = "local"
    lastSavedAt = ""
    try {
      await clearHandleFromDb()
    } catch {
      // ignore
    }
    renderStorageBar()
    if (state.activeTab === "data") renderDataTab()
    showToast("PCフォルダ連携を解除しました（ブラウザ保存のみ継続）")
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function getSelectedDiagram() {
    if (!state.diagrams.length) return null
    return state.diagrams.find((d) => d.id === state.selectedDiagramId) || state.diagrams[0]
  }

  function normalizeStepOrders(diagram) {
    if (!diagram) return
    diagram.steps.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
    diagram.steps.forEach((s, idx) => {
      s.order = idx + 1
    })
    diagram.updatedAt = getTodayIso()
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    const supported = "showDirectoryPicker" in window
    let pillClass = "local"
    let pillText = "ブラウザ内保存（localStorage）"
    let detail =
      "編集内容は自動でブラウザに保存されます。PC版Chrome／Edgeなら指定フォルダへの自動保存も可能です。"
    let actionHtml = supported
      ? `<button type="button" class="btn btn-xs btn-primary" id="bar-connect-folder">PCフォルダへ自動保存</button>`
      : `<span style="font-size:0.75rem;color:var(--text-muted);">※JSON／CSV書き出しはデータ管理タブから実行できます</span>`

    if (folderStatus === "connected") {
      pillClass = "connected"
      pillText = `PCフォルダ自動保存中：${escapeHtml(folderName)}`
      detail = lastSavedAt
        ? `最終保存 ${escapeHtml(lastSavedAt)}（ファイル名：${SAVE_FILENAME}）`
        : `編集のたびに「${SAVE_FILENAME}」へ自動保存されます`
      actionHtml = `<button type="button" class="btn btn-xs" id="bar-disconnect-folder">連携解除</button>`
    } else if (folderStatus === "needs_permission") {
      pillClass = "warning"
      pillText = `再接続が必要：${escapeHtml(folderName)}`
      detail = "ブラウザ再起動後は再許可ボタンを押すと自動保存が再開されます。"
      actionHtml = `<button type="button" class="btn btn-xs btn-warning" id="bar-reconnect-folder">フォルダ再接続</button>`
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="storage-pill ${pillClass}">${pillText}</span>
          <span style="color:var(--text-muted);">${detail}</span>
        </div>
        <div class="btn-row">${actionHtml}</div>
      </div>
    `

    const cBtn = document.getElementById("bar-connect-folder")
    if (cBtn) cBtn.addEventListener("click", connectFolder)
    const rBtn = document.getElementById("bar-reconnect-folder")
    if (rBtn) rBtn.addEventListener("click", reconnectFolder)
    const dBtn = document.getElementById("bar-disconnect-folder")
    if (dBtn) dBtn.addEventListener("click", disconnectFolder)
  }

  function renderBoardTab() {
    const container = document.getElementById("tab-board")
    if (!container) return
    const diagram = getSelectedDiagram()

    if (!diagram) {
      container.innerHTML = `
        <div class="card empty-state">
          図面がまだ登録されていません。「図面一覧＆テンプレ」タブから新しい業務フローを作成するか、サンプルを復元してください。
          <div style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-empty-new-diagram">新しい図面を作る</button>
          </div>
        </div>
      `
      const btn = document.getElementById("btn-empty-new-diagram")
      if (btn) btn.addEventListener("click", () => openDiagramModal(null))
      return
    }

    const steps = diagram.steps || []
    const roles = Array.from(new Set(steps.map((s) => s.role || "未設定")))
    const decisionCount = steps.filter((s) => s.type === "decision").length
    const bottleneckCount = steps.filter((s) => s.isBottleneck).length
    const totalMinutes = steps.reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0)

    const filteredSteps = steps.filter((s) => {
      if (state.roleFilter !== "ALL" && s.role !== state.roleFilter) return false
      if (state.onlyBottleneck && !s.isBottleneck) return false
      return true
    })

    const diagramOptions = state.diagrams
      .map(
        (d) =>
          `<option value="${escapeHtml(d.id)}" ${d.id === diagram.id ? "selected" : ""}>${escapeHtml(d.title)}（${d.steps.length}ステップ）</option>`,
      )
      .join("")

    const roleOptions = [
      `<option value="ALL" ${state.roleFilter === "ALL" ? "selected" : ""}>全担当ロール（${roles.length}）</option>`,
      ...roles.map(
        (r) =>
          `<option value="${escapeHtml(r)}" ${state.roleFilter === r ? "selected" : ""}>${escapeHtml(r)}</option>`,
      ),
    ].join("")

    let boardContentHtml = ""
    if (!filteredSteps.length) {
      boardContentHtml = `<div class="empty-state">絞り込み条件に一致するステップがありません。フィルタを解除するか、新しいステップを追加してください。</div>`
    } else if (state.boardViewMode === "swimlane") {
      const groupedRoles = Array.from(new Set(filteredSteps.map((s) => s.role || "未設定")))
      boardContentHtml = `
        <div class="swimlane-list">
          ${groupedRoles
            .map((role) => {
              const roleSteps = filteredSteps.filter((s) => (s.role || "未設定") === role)
              const roleMins = roleSteps.reduce((acc, s) => acc + (Number(s.durationMin) || 0), 0)
              return `
                <div class="swimlane">
                  <div class="swimlane-header">
                    <span class="swimlane-role">👤 担当レーン：${escapeHtml(role)}</span>
                    <span class="swimlane-count">${roleSteps.length}ステップ ／ 目安合計 ${roleMins}分</span>
                  </div>
                  <div class="swimlane-body">
                    ${roleSteps.map((s) => renderStepCardHtml(s, steps.length)).join("")}
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
      `
    } else {
      boardContentHtml = `
        <div class="sequence-flow">
          ${filteredSteps
            .map((s, idx) => {
              const card = renderStepCardHtml(s, steps.length)
              const arrow =
                idx < filteredSteps.length - 1
                  ? `<div class="flow-connector">↓ ${escapeHtml(s.nextStepText || "次のステップへ進む")}</div>`
                  : ""
              return card + arrow
            })
            .join("")}
        </div>
      `
    }

    container.innerHTML = `
      <div class="diagram-banner">
        <div class="diagram-meta">
          <div class="diagram-title-row">
            <span class="badge badge-process">${escapeHtml(diagram.category)}</span>
            <strong style="font-size:1.02rem;">${escapeHtml(diagram.title)}</strong>
          </div>
          <p class="diagram-desc">管理責任者：${escapeHtml(diagram.owner || "未設定")} ／ 更新日：${escapeHtml(diagram.updatedAt || getTodayIso())} ／ ${escapeHtml(diagram.description || "")}</p>
        </div>
        <div class="toolbar-group">
          <select id="select-active-diagram" class="select" aria-label="表示する図面を切替">${diagramOptions}</select>
          <button type="button" class="btn btn-sm" id="btn-edit-current-diagram">図面設定</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-step">＋ ステップ追加</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">総ステップ数（上限なし）</div>
          <div class="kpi-value primary">${steps.length}件</div>
          <div class="kpi-sub">担当ロール ${roles.length}区分</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">合計標準所要時間</div>
          <div class="kpi-value accent">${totalMinutes}分</div>
          <div class="kpi-sub">1回あたりの目安工数</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">判断・条件分岐</div>
          <div class="kpi-value warning">${decisionCount}箇所</div>
          <div class="kpi-sub">承認・切り分けポイント</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">要改善・ボトルネック</div>
          <div class="kpi-value ${bottleneckCount > 0 ? "danger" : ""}">${bottleneckCount}件</div>
          <div class="kpi-sub">属人化・転記待ちの見直し対象</div>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <div class="view-mode-switch" role="group" aria-label="表示形式切替">
            <button type="button" class="view-mode-btn ${state.boardViewMode === "swimlane" ? "active" : ""}" data-view="swimlane">スイムレーン別</button>
            <button type="button" class="view-mode-btn ${state.boardViewMode === "sequence" ? "active" : ""}" data-view="sequence">時系列フロー順</button>
          </div>
          <select id="filter-role" class="select" aria-label="担当ロールで絞り込み">${roleOptions}</select>
          <label class="checkbox-row">
            <input type="checkbox" id="filter-bottleneck" ${state.onlyBottleneck ? "checked" : ""} />
            要改善のみ表示
          </label>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm btn-accent" id="btn-goto-outline">📝 手順書＆Mermaid出力へ</button>
        </div>
      </div>

      ${boardContentHtml}
    `

    document.getElementById("select-active-diagram").addEventListener("change", (e) => {
      state.selectedDiagramId = e.target.value
      state.roleFilter = "ALL"
      persistState()
      renderBoardTab()
    })

    document.getElementById("btn-edit-current-diagram").addEventListener("click", () => {
      openDiagramModal(diagram)
    })

    document.getElementById("btn-add-step").addEventListener("click", () => {
      openStepModal(diagram, null)
    })

    container.querySelectorAll(".view-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.boardViewMode = btn.getAttribute("data-view")
        persistState()
        renderBoardTab()
      })
    })

    document.getElementById("filter-role").addEventListener("change", (e) => {
      state.roleFilter = e.target.value
      persistState()
      renderBoardTab()
    })

    document.getElementById("filter-bottleneck").addEventListener("change", (e) => {
      state.onlyBottleneck = e.target.checked
      persistState()
      renderBoardTab()
    })

    document.getElementById("btn-goto-outline").addEventListener("click", () => {
      switchTab("outline")
    })

    container.querySelectorAll("[data-step-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-step-action")
        const stepId = btn.getAttribute("data-step-id")
        handleStepAction(diagram, stepId, action)
      })
    })
  }

  function renderStepCardHtml(step, totalCount) {
    const meta = STEP_TYPES[step.type] || STEP_TYPES.process
    const typeClass = `type-${step.type || "process"}`
    const bnClass = step.isBottleneck ? "is-bottleneck" : ""
    const canUp = step.order > 1
    const canDown = step.order < totalCount
    return `
      <article class="step-card ${typeClass} ${bnClass}">
        <div class="step-top">
          <div class="toolbar-group" style="gap:5px;">
            <span class="step-num">STEP ${step.order}</span>
            <span class="badge ${meta.badgeClass}">${meta.label}</span>
            ${step.isBottleneck ? `<span class="badge badge-bottleneck">要改善</span>` : ""}
          </div>
          <span style="font-size:0.74rem;color:var(--text-muted);font-weight:600;">約${Number(step.durationMin) || 0}分</span>
        </div>
        <h3 class="step-title">${escapeHtml(step.title)}</h3>
        <p class="step-detail">${escapeHtml(step.detail || "手順メモなし")}</p>
        <div class="step-meta-row">
          <span class="step-chip">👤 ${escapeHtml(step.role || "未設定")}</span>
          <span class="step-chip">🧰 ${escapeHtml(step.tool || "ツール指定なし")}</span>
        </div>
        ${
          step.branchCondition
            ? `<div class="step-branch-box">🔀 分岐ルール：${escapeHtml(step.branchCondition)}</div>`
            : ""
        }
        ${
          step.nextStepText
            ? `<div style="font-size:0.76rem;color:var(--primary);font-weight:600;word-break:break-word;">→ 次工程：${escapeHtml(step.nextStepText)}</div>`
            : ""
        }
        <div class="step-actions">
          <div class="btn-row" style="gap:4px;">
            <button type="button" class="btn btn-xs" data-step-action="up" data-step-id="${escapeHtml(step.id)}" ${canUp ? "" : "disabled"}>↑</button>
            <button type="button" class="btn btn-xs" data-step-action="down" data-step-id="${escapeHtml(step.id)}" ${canDown ? "" : "disabled"}>↓</button>
            <button type="button" class="btn btn-xs ${step.isBottleneck ? "btn-warning" : ""}" data-step-action="toggle-bn" data-step-id="${escapeHtml(step.id)}">${step.isBottleneck ? "改善済にする" : "要改善マーク"}</button>
          </div>
          <div class="btn-row" style="gap:4px;">
            <button type="button" class="btn btn-xs" data-step-action="edit" data-step-id="${escapeHtml(step.id)}">編集</button>
            <button type="button" class="btn btn-xs btn-danger" data-step-action="delete" data-step-id="${escapeHtml(step.id)}">削除</button>
          </div>
        </div>
      </article>
    `
  }

  function handleStepAction(diagram, stepId, action) {
    const idx = diagram.steps.findIndex((s) => s.id === stepId)
    if (idx === -1) return
    const step = diagram.steps[idx]

    if (action === "up" && idx > 0) {
      const prev = diagram.steps[idx - 1]
      const tmp = prev.order
      prev.order = step.order
      step.order = tmp
      normalizeStepOrders(diagram)
      persistState()
      renderBoardTab()
      showToast(`STEP「${step.title}」を1つ前へ移動しました`)
      return
    }
    if (action === "down" && idx < diagram.steps.length - 1) {
      const next = diagram.steps[idx + 1]
      const tmp = next.order
      next.order = step.order
      step.order = tmp
      normalizeStepOrders(diagram)
      persistState()
      renderBoardTab()
      showToast(`STEP「${step.title}」を1つ後ろへ移動しました`)
      return
    }
    if (action === "toggle-bn") {
      step.isBottleneck = !step.isBottleneck
      diagram.updatedAt = getTodayIso()
      persistState()
      renderBoardTab()
      showToast(
        step.isBottleneck ? "要改善ボトルネックに設定しました" : "要改善マークを解除しました",
      )
      return
    }
    if (action === "edit") {
      openStepModal(diagram, step)
      return
    }
    if (action === "delete") {
      if (!window.confirm(`ステップ「${step.title}」を削除しますか？`)) return
      diagram.steps.splice(idx, 1)
      normalizeStepOrders(diagram)
      persistState()
      renderBoardTab()
      showToast("ステップを削除しました")
    }
  }

  function renderDiagramsTab() {
    const container = document.getElementById("tab-diagrams")
    if (!container) return
    const q = (state.searchQuery || "").trim().toLowerCase()
    const filtered = state.diagrams.filter((d) => {
      if (!q) return true
      return (
        (d.title || "").toLowerCase().includes(q) ||
        (d.category || "").toLowerCase().includes(q) ||
        (d.owner || "").toLowerCase().includes(q) ||
        (d.description || "").toLowerCase().includes(q)
      )
    })

    const totalStepsAll = state.diagrams.reduce((sum, d) => sum + (d.steps ? d.steps.length : 0), 0)

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-heading">📚 図面一覧＆テンプレート管理（ドキュメント数・図形数の上限なし）</h2>
          <p class="card-subtitle">現在 ${state.diagrams.length}枚の図面・合計 ${totalStepsAll}ステップを保存中。無料枠の上限（3図面・75図形）を気にせず社内の全フローを棚卸しできます。</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-diagram">＋ 新規図面を作成</button>
          <button type="button" class="btn btn-accent btn-sm" id="btn-add-approval-tpl">＋ 稟議承認テンプレ追加</button>
        </div>
      </div>

      <div class="toolbar">
        <input type="search" id="input-diagram-search" class="input" style="min-width:240px;flex:1 1 260px;" placeholder="図面名・カテゴリ・管理責任者で検索..." value="${escapeHtml(state.searchQuery)}" />
      </div>

      ${
        filtered.length
          ? `<div class="grid-2">
              ${filtered
                .map((d) => {
                  const active = d.id === state.selectedDiagramId
                  const rolesCount = new Set((d.steps || []).map((s) => s.role || "未設定")).size
                  const bnCount = (d.steps || []).filter((s) => s.isBottleneck).length
                  return `
                    <article class="diagram-card ${active ? "active" : ""}">
                      <div class="step-top">
                        <span class="badge badge-process">${escapeHtml(d.category)}</span>
                        ${active ? `<span class="badge badge-terminal">表示中</span>` : ""}
                      </div>
                      <h3 class="diagram-card-title">${escapeHtml(d.title)}</h3>
                      <p class="step-detail">${escapeHtml(d.description || "説明未設定")}</p>
                      <div class="step-meta-row">
                        <span class="step-chip">ステップ ${d.steps.length}件</span>
                        <span class="step-chip">ロール ${rolesCount}区分</span>
                        <span class="step-chip">要改善 ${bnCount}件</span>
                        <span class="step-chip">更新 ${escapeHtml(d.updatedAt || "")}</span>
                      </div>
                      <div class="step-actions">
                        <button type="button" class="btn btn-xs btn-primary" data-dg-action="open" data-dg-id="${escapeHtml(d.id)}">ボードで開く</button>
                        <div class="btn-row" style="gap:5px;">
                          <button type="button" class="btn btn-xs" data-dg-action="duplicate" data-dg-id="${escapeHtml(d.id)}">複製</button>
                          <button type="button" class="btn btn-xs" data-dg-action="edit" data-dg-id="${escapeHtml(d.id)}">編集</button>
                          <button type="button" class="btn btn-xs btn-danger" data-dg-action="delete" data-dg-id="${escapeHtml(d.id)}">削除</button>
                        </div>
                      </div>
                    </article>
                  `
                })
                .join("")}
            </div>`
          : `<div class="empty-state">検索条件に一致する図面がありません。</div>`
      }
    `

    document.getElementById("input-diagram-search").addEventListener("input", (e) => {
      state.searchQuery = e.target.value
      renderDiagramsTab()
    })

    document.getElementById("btn-new-diagram").addEventListener("click", () => {
      openDiagramModal(null)
    })

    document.getElementById("btn-add-approval-tpl").addEventListener("click", () => {
      const tpl = {
        id: createId("dg"),
        title: "経費精算・備品購入 稟議承認フロー",
        category: "承認・稟議フロー",
        owner: "総務経理・田中",
        description:
          "1万円未満の即時購入と1万円以上の事前稟議を切り分けるシンプルな社内承認フロー。",
        updatedAt: getTodayIso(),
        steps: [
          {
            id: createId("st"),
            order: 1,
            role: "申請者",
            type: "terminal",
            title: "購入目的・見積金額を申請シートへ入力",
            tool: "社内申請フォーム",
            durationMin: 5,
            nextStepText: "金額チェック分岐へ",
            branchCondition: "",
            detail: "領収書予定額・購入URL・使用目的を1行で入力する。",
            isBottleneck: false,
          },
          {
            id: createId("st"),
            order: 2,
            role: "部門責任者",
            type: "decision",
            title: "金額は3万円以上か？",
            tool: "社内チャット",
            durationMin: 5,
            nextStepText: "YES: 社長決裁へ / NO: 責任者承認で発注",
            branchCondition: "3万円以上 → 社長承認必須 / 3万円未満 → 責任者決裁で即発注",
            detail: "少額備品で社長承認待ちの停滞が起きないように切り分ける。",
            isBottleneck: false,
          },
          {
            id: createId("st"),
            order: 3,
            role: "経理・バックオフィス",
            type: "terminal",
            title: "領収書受領・月末精算処理",
            tool: "会計ソフト",
            durationMin: 10,
            nextStepText: "完了",
            branchCondition: "",
            detail: "電帳法対応フォルダへ領収書PDFを保管し、翌月給与または振込で精算。",
            isBottleneck: false,
          },
        ],
      }
      state.diagrams.unshift(tpl)
      state.selectedDiagramId = tpl.id
      persistState()
      renderDiagramsTab()
      showToast("「経費精算・備品購入 稟議承認フロー」テンプレートを追加しました")
    })

    container.querySelectorAll("[data-dg-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-dg-action")
        const id = btn.getAttribute("data-dg-id")
        const target = state.diagrams.find((d) => d.id === id)
        if (!target) return

        if (action === "open") {
          state.selectedDiagramId = target.id
          state.roleFilter = "ALL"
          switchTab("board")
          return
        }
        if (action === "duplicate") {
          const copy = JSON.parse(JSON.stringify(target))
          copy.id = createId("dg")
          copy.title = `${target.title}（コピー）`
          copy.updatedAt = getTodayIso()
          copy.steps.forEach((s) => {
            s.id = createId("st")
          })
          state.diagrams.unshift(copy)
          state.selectedDiagramId = copy.id
          persistState()
          renderDiagramsTab()
          showToast("図面を複製しました")
          return
        }
        if (action === "edit") {
          openDiagramModal(target)
          return
        }
        if (action === "delete") {
          if (!window.confirm(`図面「${target.title}」を削除しますか？`)) return
          state.diagrams = state.diagrams.filter((d) => d.id !== id)
          if (state.selectedDiagramId === id) {
            state.selectedDiagramId = state.diagrams[0] ? state.diagrams[0].id : ""
          }
          persistState()
          renderDiagramsTab()
          showToast("図面を削除しました")
        }
      })
    })
  }

  function buildMermaidText(diagram) {
    if (!diagram) return ""
    const lines = ["flowchart TD"]
    const steps = diagram.steps || []
    steps.forEach((s, idx) => {
      const nodeId = `S${idx + 1}`
      const safeTitle = String(s.title || "").replace(/"/g, "'")
      const safeRole = String(s.role || "未設定").replace(/"/g, "'")
      const label = `${s.order}. [${safeRole}] ${safeTitle}`
      if (s.type === "decision") {
        lines.push(`  ${nodeId}{"${label}"}`)
      } else if (s.type === "terminal") {
        lines.push(`  ${nodeId}(["${label}"])`)
      } else {
        lines.push(`  ${nodeId}["${label}"]`)
      }
      if (idx > 0) {
        const prev = steps[idx - 1]
        const edgeLabel = String(prev.branchCondition || prev.nextStepText || "")
          .replace(/"/g, "'")
          .slice(0, 36)
        if (edgeLabel) {
          lines.push(`  S${idx} -->|"${edgeLabel}"| ${nodeId}`)
        } else {
          lines.push(`  S${idx} --> ${nodeId}`)
        }
      }
    })
    return lines.join("\n")
  }

  function buildMarkdownManual(diagram) {
    if (!diagram) return ""
    const steps = diagram.steps || []
    const totalMin = steps.reduce((acc, s) => acc + (Number(s.durationMin) || 0), 0)
    const lines = [
      `# ${diagram.title}`,
      "",
      `- カテゴリ：${diagram.category}`,
      `- 管理責任者：${diagram.owner || "未設定"}`,
      `- 更新日：${diagram.updatedAt || getTodayIso()}`,
      `- 合計ステップ数：${steps.length}件（目安所要時間：合計 ${totalMin}分）`,
      "",
      diagram.description ? `> ${diagram.description}\n` : "",
      "## 業務手順一覧",
      "",
    ]
    steps.forEach((s) => {
      const typeLabel = (STEP_TYPES[s.type] && STEP_TYPES[s.type].label) || s.type
      lines.push(`### STEP ${s.order}. ${s.title}${s.isBottleneck ? " 【要改善】" : ""}`)
      lines.push(`- 担当ロール：${s.role || "未設定"}`)
      lines.push(`- 種別：${typeLabel} ／ 所要目安：約${Number(s.durationMin) || 0}分`)
      lines.push(`- 使用ツール：${s.tool || "なし"}`)
      if (s.branchCondition) lines.push(`- 分岐条件：${s.branchCondition}`)
      if (s.nextStepText) lines.push(`- 次工程：${s.nextStepText}`)
      lines.push(`- 実務メモ：${s.detail || "特になし"}`)
      lines.push("")
    })
    return lines.join("\n")
  }

  function renderOutlineTab() {
    const container = document.getElementById("tab-outline")
    if (!container) return
    const diagram = getSelectedDiagram()
    if (!diagram) {
      container.innerHTML = `<div class="empty-state">出力対象の図面がありません。</div>`
      return
    }

    const codeText =
      state.exportFormat === "mermaid" ? buildMermaidText(diagram) : buildMarkdownManual(diagram)

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-heading">📝 社内マニュアル手順書＆Mermaid記法出力</h2>
          <p class="card-subtitle">選択中の図面「${escapeHtml(diagram.title)}」を、Notion・Obsidian・GitHubや社内マニュアルへそのまま貼れるテキストへ自動変換します。</p>
        </div>
        <div class="btn-row">
          <div class="view-mode-switch" role="group" aria-label="出力フォーマット切替">
            <button type="button" class="view-mode-btn ${state.exportFormat === "mermaid" ? "active" : ""}" data-fmt="mermaid">Mermaidフロー記法</button>
            <button type="button" class="view-mode-btn ${state.exportFormat === "markdown" ? "active" : ""}" data-fmt="markdown">Markdown手順書</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-copy-outline">クリップボードへコピー</button>
          <button type="button" class="btn btn-accent btn-sm" id="btn-dl-outline">.mdファイル保存</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:14px;">
        <pre class="export-code" id="outline-code-box">${escapeHtml(codeText)}</pre>
      </div>

      <div class="card">
        <h3 class="card-title">📋 引き継ぎ・抜け漏れ確認テーブル（全${diagram.steps.length}ステップ）</h3>
        <div class="table-wrap" style="margin-top:10px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>順</th>
                <th>担当ロール</th>
                <th>種別</th>
                <th>ステップ名</th>
                <th>使用ツール</th>
                <th>目安</th>
                <th>状態</th>
              </tr>
            </thead>
            <tbody>
              ${diagram.steps
                .map((s) => {
                  const meta = STEP_TYPES[s.type] || STEP_TYPES.process
                  return `
                    <tr>
                      <td><strong>${s.order}</strong></td>
                      <td>${escapeHtml(s.role)}</td>
                      <td><span class="badge ${meta.badgeClass}">${meta.label}</span></td>
                      <td><strong>${escapeHtml(s.title)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(s.branchCondition || s.nextStepText || "")}</div></td>
                      <td>${escapeHtml(s.tool || "-")}</td>
                      <td>${Number(s.durationMin) || 0}分</td>
                      <td>${s.isBottleneck ? `<span class="badge badge-bottleneck">要改善</span>` : `<span class="badge badge-muted">通常</span>`}</td>
                    </tr>
                  `
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `

    container.querySelectorAll("[data-fmt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.exportFormat = btn.getAttribute("data-fmt")
        persistState()
        renderOutlineTab()
      })
    })

    document.getElementById("btn-copy-outline").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(codeText)
        showToast("テキストをクリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。テキスト欄から手動で選択してください。")
      }
    })

    document.getElementById("btn-dl-outline").addEventListener("click", () => {
      const stamp = getTodayIso().replace(/-/g, "")
      const wrapped =
        state.exportFormat === "mermaid"
          ? `# ${diagram.title}\n\n\`\`\`mermaid\n${codeText}\n\`\`\`\n`
          : codeText
      downloadFile(`lucidchart-daitai-manual-${stamp}.md`, wrapped, "text/markdown;charset=utf-8")
      showToast("Markdown手順書ファイルを保存しました")
    })
  }

  function parseCsvRows(text) {
    const clean = text.replace(/^\uFEFF/, "")
    const rows = []
    let row = []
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
        row.push(cell)
        cell = ""
      } else if (ch === "\r" && clean[i + 1] === "\n") {
        row.push(cell)
        rows.push(row)
        row = []
        cell = ""
        i++
      } else if (ch === "\n") {
        row.push(cell)
        rows.push(row)
        row = []
        cell = ""
      } else {
        cell += ch
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell)
      rows.push(row)
    }
    return rows.filter((r) => r.some((c) => c.trim() !== ""))
  }

  function renderDataTab() {
    const container = document.getElementById("tab-data")
    if (!container) return
    const supported = "showDirectoryPicker" in window

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-heading">⚙️ データ管理（PC自動保存・CSV／JSON入出力・初期化）</h2>
          <p class="card-subtitle">作成した業務フロー図や手順データはすべて手元の端末内だけで完結します。</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 class="card-title">1. PCフォルダへの自動保存（Chrome／Edge対応）</h3>
          <p class="card-subtitle">
            指定したパソコン内のフォルダへ「${SAVE_FILENAME}」を毎回自動上書き保存します。ブラウザ履歴を消しても手元にデータが残ります。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            ${
              supported
                ? folderStatus === "connected"
                  ? `<button type="button" class="btn btn-primary btn-sm" id="data-save-now">今すぐフォルダへ保存</button>
                     <button type="button" class="btn btn-sm" id="data-disconnect-folder">フォルダ連携を解除</button>`
                  : folderStatus === "needs_permission"
                    ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダへ再接続</button>
                       <button type="button" class="btn btn-sm" id="data-connect-folder">別フォルダを選び直す</button>`
                    : `<button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存先フォルダを選ぶ</button>`
                : `<span style="font-size:0.8rem;color:var(--text-muted);">※お使いのブラウザはフォルダ直接保存に未対応です。下のJSON保存をご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">2. CSV入出力（UTF-8 BOM付・Excel対応）</h3>
          <p class="card-subtitle">
            選択中の業務フローをExcel対応CSVとして書き出したり、CSVから現在の図面へステップを一括追加（取込）できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-steps-csv">選択中フローをCSV出力</button>
            <button type="button" class="btn btn-sm" id="btn-export-all-csv">全図面ステップ一覧CSV</button>
            <label class="btn btn-sm" for="input-import-csv">CSVからステップ取込</label>
            <input type="file" id="input-import-csv" accept=".csv,text/csv" class="hidden" />
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">3. JSONバックアップ保存・復元</h3>
          <p class="card-subtitle">
            全図面・全スイムレーン・分岐設定を丸ごと1つのJSONファイルへ書き出し、別PCへの引っ越しや復元に利用できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONバックアップ保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h3 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h3>
          <p class="card-subtitle">
            小さな会社向けのサンプル業務フロー4件（受注〜請求・問い合わせ対応・採用・UTAGE導線）を復元するか、全データを0件へ初期化します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル4図面を復元</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all">全データを0件に初期化</button>
          </div>
        </div>
      </div>
    `

    const dConnect = document.getElementById("data-connect-folder")
    if (dConnect) dConnect.addEventListener("click", connectFolder)
    const dReconnect = document.getElementById("data-reconnect-folder")
    if (dReconnect) dReconnect.addEventListener("click", reconnectFolder)
    const dDisconnect = document.getElementById("data-disconnect-folder")
    if (dDisconnect) dDisconnect.addEventListener("click", disconnectFolder)
    const dSaveNow = document.getElementById("data-save-now")
    if (dSaveNow) {
      dSaveNow.addEventListener("click", async () => {
        await persistState()
        showToast("PCフォルダへ最新データを保存しました")
      })
    }

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-steps-csv").addEventListener("click", () => {
      const dg = getSelectedDiagram()
      if (!dg) {
        showToast("出力できる図面がありません")
        return
      }
      const headers = [
        "順序",
        "担当ロール",
        "種別",
        "ステップ名",
        "使用ツール",
        "所要時間(分)",
        "分岐条件",
        "次工程",
        "要改善",
        "詳細メモ",
      ]
      const rows = dg.steps.map((s) => [
        s.order,
        s.role,
        (STEP_TYPES[s.type] && STEP_TYPES[s.type].label) || s.type,
        s.title,
        s.tool,
        s.durationMin,
        s.branchCondition,
        s.nextStepText,
        s.isBottleneck ? "要改善" : "通常",
        s.detail,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`lucidchart-flow-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("選択中の業務フローCSVを書き出しました")
    })

    document.getElementById("btn-export-all-csv").addEventListener("click", () => {
      const headers = [
        "図面名",
        "カテゴリ",
        "順序",
        "担当ロール",
        "種別",
        "ステップ名",
        "使用ツール",
        "所要時間(分)",
        "分岐条件",
        "要改善",
        "詳細メモ",
      ]
      const rows = []
      state.diagrams.forEach((dg) => {
        ;(dg.steps || []).forEach((s) => {
          rows.push([
            dg.title,
            dg.category,
            s.order,
            s.role,
            (STEP_TYPES[s.type] && STEP_TYPES[s.type].label) || s.type,
            s.title,
            s.tool,
            s.durationMin,
            s.branchCondition,
            s.isBottleneck ? "要改善" : "通常",
            s.detail,
          ])
        })
      })
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`lucidchart-all-diagrams-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("全図面ステップ一覧CSVを書き出しました")
    })

    document.getElementById("input-import-csv").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const dg = getSelectedDiagram()
      if (!dg) {
        showToast("取込先の図面を先に作成してください")
        e.target.value = ""
        return
      }
      try {
        const text = await file.text()
        const rows = parseCsvRows(text)
        if (rows.length < 2) {
          showToast("取り込めるデータ行がCSV内に見つかりませんでした")
          e.target.value = ""
          return
        }
        const typeReverse = {
          "処理・作業": "process",
          "判断・分岐": "decision",
          "引継・承認": "handoff",
          "開始・完了": "terminal",
        }
        let added = 0
        for (let i = 1; i < rows.length; i++) {
          const r = rows[i]
          const title = (r[3] || "").trim()
          if (!title) continue
          dg.steps.push({
            id: createId("st"),
            order: dg.steps.length + 1,
            role: (r[1] || "担当者").trim(),
            type: typeReverse[(r[2] || "").trim()] || "process",
            title,
            tool: (r[4] || "").trim(),
            durationMin: Math.max(0, Number(r[5]) || 10),
            branchCondition: (r[6] || "").trim(),
            nextStepText: (r[7] || "").trim(),
            isBottleneck: (r[8] || "").includes("要改善"),
            detail: (r[9] || "").trim(),
          })
          added++
        }
        normalizeStepOrders(dg)
        await persistState()
        renderAll()
        showToast(`CSVから${added}件のステップを取り込みました`)
      } catch {
        showToast("CSVの読み込みに失敗しました")
      }
      e.target.value = ""
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(
        `lucidchart-daitai-backup-${stamp}.json`,
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8",
      )
      showToast("JSONバックアップを保存しました")
    })

    document.getElementById("input-import-json").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      try {
        const parsed = JSON.parse(await file.text())
        if (!parsed || !Array.isArray(parsed.diagrams)) {
          showToast("有効なバックアップJSONではありません")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        if (
          state.diagrams.length &&
          !state.diagrams.some((d) => d.id === state.selectedDiagramId)
        ) {
          state.selectedDiagramId = state.diagrams[0].id
        }
        await persistState()
        renderAll()
        showToast("JSONバックアップから復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在の図面データをサンプル4件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプル4図面を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("全図面データを0件に初期化しますか？この操作は元に戻せません。")) {
        return
      }
      state.diagrams = []
      state.selectedDiagramId = ""
      persistState()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    if (!root) return
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openStepModal(diagram, existingStep) {
    const root = document.getElementById("modal-root")
    if (!root) return
    const isEdit = Boolean(existingStep)
    const step = existingStep || {
      role: "営業担当",
      type: "process",
      title: "",
      tool: "",
      durationMin: 15,
      branchCondition: "",
      nextStepText: "",
      detail: "",
      isBottleneck: false,
    }

    const typeOptions = Object.entries(STEP_TYPES)
      .map(
        ([k, v]) =>
          `<option value="${k}" ${step.type === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`,
      )
      .join("")

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? "ステップを編集" : "新しいステップを追加"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="step-form" class="form-grid">
          <div class="field">
            <label for="f-step-title">ステップ名（必須）</label>
            <input type="text" id="f-step-title" class="input" required placeholder="例：見積書の作成・社内確認" value="${escapeHtml(step.title)}" />
          </div>
          <div class="form-row">
            <div class="field">
              <label for="f-step-role">担当ロール（スイムレーン名）</label>
              <input type="text" id="f-step-role" class="input" required placeholder="例：営業担当 / 経理 / 社長" value="${escapeHtml(step.role)}" />
            </div>
            <div class="field">
              <label for="f-step-type">ステップ種別</label>
              <select id="f-step-type" class="select">${typeOptions}</select>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="f-step-tool">使用ツール・システム</label>
              <input type="text" id="f-step-tool" class="input" placeholder="例：会計ソフト / UTAGE / メール" value="${escapeHtml(step.tool)}" />
            </div>
            <div class="field">
              <label for="f-step-min">標準所要時間（分）</label>
              <input type="number" id="f-step-min" class="input" min="0" max="999" value="${Number(step.durationMin) || 0}" />
            </div>
          </div>
          <div class="field">
            <label for="f-step-next">次の工程・矢印ラベル</label>
            <input type="text" id="f-step-next" class="input" placeholder="例：承認後に顧客へ送付" value="${escapeHtml(step.nextStepText)}" />
          </div>
          <div class="field">
            <label for="f-step-branch">条件分岐ルール（判断ステップ時）</label>
            <input type="text" id="f-step-branch" class="input" placeholder="例：YES → 社長決裁 / NO → 即時実行" value="${escapeHtml(step.branchCondition)}" />
          </div>
          <div class="field">
            <label for="f-step-detail">実務メモ・注意点</label>
            <textarea id="f-step-detail" class="textarea" placeholder="引き継ぎ時の注意点やチェック観点を記入">${escapeHtml(step.detail)}</textarea>
          </div>
          <label class="checkbox-row">
            <input type="checkbox" id="f-step-bn" ${step.isBottleneck ? "checked" : ""} />
            要改善・ボトルネック（属人化・転記待ち等）としてマークする
          </label>
          <div class="btn-row" style="justify-content:flex-end;margin-top:6px;">
            <button type="button" class="btn btn-sm" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "更新する" : "追加する"}</button>
          </div>
        </form>
      </div>
    `
    root.classList.remove("hidden")

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.addEventListener("click", (e) => {
      if (e.target === root) closeModal()
    })

    document.getElementById("step-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        title: document.getElementById("f-step-title").value.trim(),
        role: document.getElementById("f-step-role").value.trim() || "未設定",
        type: document.getElementById("f-step-type").value,
        tool: document.getElementById("f-step-tool").value.trim(),
        durationMin: Math.max(0, Number(document.getElementById("f-step-min").value) || 0),
        nextStepText: document.getElementById("f-step-next").value.trim(),
        branchCondition: document.getElementById("f-step-branch").value.trim(),
        detail: document.getElementById("f-step-detail").value.trim(),
        isBottleneck: document.getElementById("f-step-bn").checked,
      }
      if (!payload.title) return

      if (isEdit) {
        Object.assign(existingStep, payload)
      } else {
        diagram.steps.push({
          id: createId("st"),
          order: diagram.steps.length + 1,
          ...payload,
        })
      }
      normalizeStepOrders(diagram)
      persistState()
      closeModal()
      renderBoardTab()
      showToast(isEdit ? "ステップを更新しました" : "新しいステップを追加しました")
    })
  }

  function openDiagramModal(existingDiagram) {
    const root = document.getElementById("modal-root")
    if (!root) return
    const isEdit = Boolean(existingDiagram)
    const dg = existingDiagram || {
      title: "",
      category: DIAGRAM_CATEGORIES[0],
      owner: "",
      description: "",
    }

    const catOptions = DIAGRAM_CATEGORIES.map(
      (c) =>
        `<option value="${escapeHtml(c)}" ${dg.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`,
    ).join("")

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? "図面の基本情報を編集" : "新しい業務フロー図を作成"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="diagram-form" class="form-grid">
          <div class="field">
            <label for="f-dg-title">図面タイトル（必須）</label>
            <input type="text" id="f-dg-title" class="input" required placeholder="例：月次締め・請求書発行フロー" value="${escapeHtml(dg.title)}" />
          </div>
          <div class="form-row">
            <div class="field">
              <label for="f-dg-category">カテゴリ</label>
              <select id="f-dg-category" class="select">${catOptions}</select>
            </div>
            <div class="field">
              <label for="f-dg-owner">管理責任者</label>
              <input type="text" id="f-dg-owner" class="input" placeholder="例：バックオフィス担当・山田" value="${escapeHtml(dg.owner)}" />
            </div>
          </div>
          <div class="field">
            <label for="f-dg-desc">目的・対象範囲</label>
            <textarea id="f-dg-desc" class="textarea" placeholder="誰がいつ使う業務フローか記入">${escapeHtml(dg.description)}</textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;margin-top:6px;">
            <button type="button" class="btn btn-sm" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "保存する" : "作成して開く"}</button>
          </div>
        </form>
      </div>
    `
    root.classList.remove("hidden")

    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.addEventListener("click", (e) => {
      if (e.target === root) closeModal()
    })

    document.getElementById("diagram-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = document.getElementById("f-dg-title").value.trim()
      if (!title) return
      const category = document.getElementById("f-dg-category").value
      const owner = document.getElementById("f-dg-owner").value.trim()
      const description = document.getElementById("f-dg-desc").value.trim()

      if (isEdit) {
        existingDiagram.title = title
        existingDiagram.category = category
        existingDiagram.owner = owner
        existingDiagram.description = description
        existingDiagram.updatedAt = getTodayIso()
      } else {
        const created = {
          id: createId("dg"),
          title,
          category,
          owner,
          description,
          updatedAt: getTodayIso(),
          steps: [
            {
              id: createId("st"),
              order: 1,
              role: "担当者",
              type: "terminal",
              title: "開始トリガー（受付・発生）",
              tool: "メール / フォーム",
              durationMin: 5,
              nextStepText: "次の処理へ進む",
              branchCondition: "",
              detail: "最初のステップ内容を編集してください。",
              isBottleneck: false,
            },
          ],
        }
        state.diagrams.unshift(created)
        state.selectedDiagramId = created.id
      }
      persistState()
      closeModal()
      renderAll()
      if (!isEdit) switchTab("board")
      showToast(isEdit ? "図面情報を更新しました" : "新しい業務フロー図を作成しました")
    })
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    if (tabName === "board") renderBoardTab()
    if (tabName === "diagrams") renderDiagramsTab()
    if (tabName === "outline") renderOutlineTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderBoardTab()
    renderDiagramsTab()
    renderOutlineTab()
    renderDataTab()
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  renderAll()
  initFolderHandle()
})()
