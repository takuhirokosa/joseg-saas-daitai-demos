;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_zohoforms_daitai_v1"
  const FS_DB_NAME = "zohoforms-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "zohoforms-daitai-data.json"

  const FORM_STATUS_META = {
    active: { label: "公開中", badgeClass: "badge-active" },
    draft: { label: "下書き", badgeClass: "badge-draft" },
    closed: { label: "受付終了", badgeClass: "badge-closed" },
  }

  const RESPONSE_STATUS_META = {
    new: { label: "未対応", badgeClass: "badge-new" },
    in_progress: { label: "確認中", badgeClass: "badge-progress" },
    done: { label: "対応済", badgeClass: "badge-done" },
  }

  const FIELD_TYPE_LABELS = {
    text: "1行テキスト",
    email: "メールアドレス",
    tel: "電話番号",
    select: "プルダウン選択",
    textarea: "複数行テキスト",
    date: "日付",
    number: "数値",
  }

  function createSampleForms() {
    return [
      {
        id: "zf-1",
        title: "法人向けDX導入・資料請求フォーム",
        category: "営業・リード獲得",
        description: "製品カタログおよび導入事例集をお送りします。必要事項をご入力ください。",
        thanksMessage: "資料請求を受け付けました。担当者より1営業日以内にご連絡いたします。",
        status: "active",
        views: 420,
        owner: "マーケティング部・佐々木",
        updatedAt: "2026-12-01",
        fields: [
          { id: "f1", label: "貴社名", type: "text", required: true, options: "" },
          { id: "f2", label: "ご担当者名", type: "text", required: true, options: "" },
          { id: "f3", label: "メールアドレス", type: "email", required: true, options: "" },
          {
            id: "f4",
            label: "導入検討時期",
            type: "select",
            required: true,
            options: "今すぐ,3ヶ月以内,半年以内,情報収集",
          },
          { id: "f5", label: "現在の課題・ご要望", type: "textarea", required: false, options: "" },
        ],
      },
      {
        id: "zf-2",
        title: "展示会ブース来場者アンケート（東京ビッグサイト）",
        category: "イベント・展示会",
        description:
          "ブースへお立ち寄りいただきありがとうございます。簡単なアンケートにご協力ください。",
        thanksMessage:
          "ご回答ありがとうございました。ノベルティ引換画面をスタッフへご提示ください。",
        status: "active",
        views: 310,
        owner: "営業企画・高橋",
        updatedAt: "2026-11-28",
        fields: [
          { id: "f1", label: "貴社名", type: "text", required: true, options: "" },
          { id: "f2", label: "お名前", type: "text", required: true, options: "" },
          {
            id: "f3",
            label: "関心のあるソリューション",
            type: "select",
            required: true,
            options: "業務自動化,在庫管理,顧客CRM,BI分析",
          },
          { id: "f4", label: "個別デモ希望日", type: "date", required: false, options: "" },
        ],
      },
      {
        id: "zf-3",
        title: "オンライン個別相談・お見積り依頼",
        category: "商談予約",
        description: "要件に合わせた概算お見積りと30分オンライン相談を受け付けています。",
        thanksMessage: "お申し込みありがとうございます。日程調整URLをメールにてお送りしました。",
        status: "active",
        views: 245,
        owner: "インサイドセールス・田中",
        updatedAt: "2026-12-03",
        fields: [
          { id: "f1", label: "貴社名", type: "text", required: true, options: "" },
          { id: "f2", label: "ご担当者名", type: "text", required: true, options: "" },
          { id: "f3", label: "電話番号", type: "tel", required: false, options: "" },
          { id: "f4", label: "想定利用人数", type: "number", required: true, options: "" },
          { id: "f5", label: "ご相談内容", type: "textarea", required: true, options: "" },
        ],
      },
      {
        id: "zf-4",
        title: "既存顧客向け 保守・技術サポート窓口",
        category: "カスタマーサポート",
        description: "システム不具合・設定変更・アカウント追加のご依頼はこちらからお送りください。",
        thanksMessage: "サポートチケットを発行しました。優先度に応じて順次対応いたします。",
        status: "active",
        views: 190,
        owner: "CS部・渡辺",
        updatedAt: "2026-12-02",
        fields: [
          { id: "f1", label: "契約企業名", type: "text", required: true, options: "" },
          { id: "f2", label: "ご連絡先メール", type: "email", required: true, options: "" },
          {
            id: "f3",
            label: "お問い合わせ種別",
            type: "select",
            required: true,
            options: "操作方法,不具合報告,権限・アカウント変更,請求・契約",
          },
          { id: "f4", label: "詳細内容", type: "textarea", required: true, options: "" },
        ],
      },
      {
        id: "zf-5",
        title: "中途採用エントリーシート（営業・エンジニア職）",
        category: "採用・人事",
        description: "カジュアル面談および本選考のエントリーを受け付けております。",
        thanksMessage: "エントリーを受け付けました。採用担当より3営業日以内にご連絡します。",
        status: "draft",
        views: 120,
        owner: "人事総務部・伊藤",
        updatedAt: "2026-11-25",
        fields: [
          { id: "f1", label: "お名前", type: "text", required: true, options: "" },
          { id: "f2", label: "メールアドレス", type: "email", required: true, options: "" },
          {
            id: "f3",
            label: "希望職種",
            type: "select",
            required: true,
            options: "法人営業,カスタマーサクセス,Webエンジニア,バックオフィス",
          },
          { id: "f4", label: "志望動機・自己PR", type: "textarea", required: false, options: "" },
        ],
      },
      {
        id: "zf-6",
        title: "2026年秋 業務自動化ウェビナー参加申込",
        category: "セミナー・集客",
        description: "中小企業の脱Excel・業務効率化をテーマにした無料オンラインセミナーです。",
        thanksMessage: "お申し込みが完了しました。視聴用URLは開催前日にメールでご案内します。",
        status: "closed",
        views: 540,
        owner: "マーケティング部・佐々木",
        updatedAt: "2026-11-15",
        fields: [
          { id: "f1", label: "貴社名", type: "text", required: true, options: "" },
          { id: "f2", label: "参加者氏名", type: "text", required: true, options: "" },
          { id: "f3", label: "メールアドレス", type: "email", required: true, options: "" },
        ],
      },
    ]
  }

  function createSampleResponses() {
    return [
      {
        id: "zr-101",
        formId: "zf-1",
        submittedAt: "2026-12-06 10:15",
        company: "株式会社ミライ製作所",
        respondent: "小林 健一",
        email: "kobayashi@mirai-mfg.co.jp",
        status: "new",
        assignee: "佐々木",
        memo: "3ヶ月以内の導入希望。営業部50名規模での利用想定。",
        answers: {
          貴社名: "株式会社ミライ製作所",
          ご担当者名: "小林 健一",
          メールアドレス: "kobayashi@mirai-mfg.co.jp",
          導入検討時期: "3ヶ月以内",
          "現在の課題・ご要望": "紙の点検表とExcel集計をWebフォーム化したい。",
        },
      },
      {
        id: "zr-102",
        formId: "zf-3",
        submittedAt: "2026-12-06 09:40",
        company: "大和ロジスティクス株式会社",
        respondent: "森田 裕子",
        email: "morita@yamato-logi.example.jp",
        status: "in_progress",
        assignee: "田中",
        memo: "12/9 14:00にオンラインデモ予定。概算見積り作成中。",
        answers: {
          貴社名: "大和ロジスティクス株式会社",
          ご担当者名: "森田 裕子",
          電話番号: "03-5555-0192",
          想定利用人数: "35",
          ご相談内容: "拠点間の配送日報フォームを一元化し、CSVで基幹へ取り込みたい。",
        },
      },
      {
        id: "zr-103",
        formId: "zf-2",
        submittedAt: "2026-12-05 16:22",
        company: "中部フーズ産業株式会社",
        respondent: "加藤 誠",
        email: "kato@chubu-foods.example.jp",
        status: "done",
        assignee: "高橋",
        memo: "お礼メール＋事例PDF送付完了。来週フォロー架電予定。",
        answers: {
          貴社名: "中部フーズ産業株式会社",
          お名前: "加藤 誠",
          関心のあるソリューション: "業務自動化",
          個別デモ希望日: "2026-12-12",
        },
      },
      {
        id: "zr-104",
        formId: "zf-4",
        submittedAt: "2026-12-05 14:08",
        company: "さくら医療法人グループ",
        respondent: "藤本 美咲",
        email: "fujimoto@sakura-med.example.jp",
        status: "new",
        assignee: "渡辺",
        memo: "新入職員3名分のアカウント追加依頼。権限確認中。",
        answers: {
          契約企業名: "さくら医療法人グループ",
          ご連絡先メール: "fujimoto@sakura-med.example.jp",
          お問い合わせ種別: "権限・アカウント変更",
          詳細内容: "12月入社スタッフ3名の閲覧権限追加をお願いします。",
        },
      },
      {
        id: "zr-105",
        formId: "zf-1",
        submittedAt: "2026-12-04 18:05",
        company: "北陸精密工業株式会社",
        respondent: "西村 剛",
        email: "nishimura@hokuriku-seimitsu.example.jp",
        status: "done",
        assignee: "佐々木",
        memo: "資料送付済み。情報収集フェーズのためメルマガ配信対象へ。",
        answers: {
          貴社名: "北陸精密工業株式会社",
          ご担当者名: "西村 剛",
          メールアドレス: "nishimura@hokuriku-seimitsu.example.jp",
          導入検討時期: "半年以内",
          "現在の課題・ご要望": "Zoho Formsの月額見直しと社内フォーム統一を検討中。",
        },
      },
      {
        id: "zr-106",
        formId: "zf-6",
        submittedAt: "2026-12-03 11:30",
        company: "株式会社ネクスト不動産販売",
        respondent: "吉田 直樹",
        email: "yoshida@next-re.example.jp",
        status: "done",
        assignee: "佐々木",
        memo: "ウェビナー出席確認済。アンケート回答あり。",
        answers: {
          貴社名: "株式会社ネクスト不動産販売",
          参加者氏名: "吉田 直樹",
          メールアドレス: "yoshida@next-re.example.jp",
        },
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "dashboard",
      selectedFormId: "zf-1",
      forms: createSampleForms(),
      responses: createSampleResponses(),
      filters: {
        formId: "all",
        status: "all",
        query: "",
      },
    }
  }

  let state = loadState()
  const fsSupported = typeof window.showDirectoryPicker === "function"
  let dirHandle = null
  let folderConnected = false
  let folderNeedsReconnect = false
  let lastSavedAt = null

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createDefaultState()
      const parsed = JSON.parse(raw)
      const base = createDefaultState()
      return {
        ...base,
        ...parsed,
        forms: Array.isArray(parsed.forms) ? parsed.forms : base.forms,
        responses: Array.isArray(parsed.responses) ? parsed.responses : base.responses,
        filters: { ...base.filters, ...(parsed.filters || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB for FileSystemDirectoryHandle
  function openHandleDb() {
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
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).put(handle, FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function loadHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readonly")
      const req = tx.objectStore(FS_STORE_NAME).get(FS_HANDLE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  }

  async function deleteHandleFromDb() {
    const db = await openHandleDb()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE_NAME, "readwrite")
      tx.objectStore(FS_STORE_NAME).delete(FS_HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  }

  async function writeStateToFolder() {
    if (!dirHandle) return
    const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(JSON.stringify(state, null, 2))
    await writable.close()
  }

  async function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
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
        folderNeedsReconnect = false
        try {
          const fh = await dirHandle.getFileHandle(SAVE_FILENAME)
          const f = await fh.getFile()
          const parsed = JSON.parse(await f.text())
          if (parsed && Array.isArray(parsed.forms) && Array.isArray(parsed.responses)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // File not yet created
        }
      } else {
        folderConnected = false
        folderNeedsReconnect = true
      }
    } catch {
      folderConnected = false
      folderNeedsReconnect = false
    }
    renderStorageBar()
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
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

  function nowTimestamp() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  function getFormById(id) {
    return state.forms.find((f) => f.id === id) || state.forms[0] || null
  }

  function getResponseCountForForm(formId) {
    return state.responses.filter((r) => r.formId === formId).length
  }

  // Folder connection
  async function connectFolder() {
    if (!fsSupported) {
      showToast("このブラウザはフォルダ自動保存に非対応です（ブラウザ内保存で継続します）。")
      return
    }
    try {
      const picked = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = picked
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ連携に失敗しました。")
      }
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) {
      await connectFolder()
      return
    }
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

    const dotClass = folderConnected
      ? "storage-dot connected"
      : folderNeedsReconnect
        ? "storage-dot reconnect"
        : "storage-dot"

    let statusText = "保存先：ブラウザ内（localStorage）"
    if (folderConnected && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}/${SAVE_FILENAME}」＋ブラウザ内（自動保存ON）`
    } else if (folderNeedsReconnect && dirHandle) {
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です（現在はブラウザ内保存）`
    }
    if (lastSavedAt) {
      statusText += `（最終保存 ${lastSavedAt}）`
    }

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="${dotClass}"></span>
          <span>${statusText}</span>
        </div>
        <div class="btn-row">
          ${
            fsSupported
              ? folderConnected
                ? `<button type="button" class="btn btn-sm" id="btn-disconnect-folder">フォルダ連携を解除</button>`
                : folderNeedsReconnect
                  ? `<button type="button" class="btn btn-sm btn-warning" id="btn-reconnect-folder">フォルダを再接続</button>
                     <button type="button" class="btn btn-sm" id="btn-disconnect-folder">解除</button>`
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ自動保存を設定</button>`
              : `<span style="font-size:0.78rem;">※フォルダ自動保存はChrome/Edge対応</span>`
          }
        </div>
      </div>
    `

    const connectBtn = document.getElementById("btn-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const reconnectBtn = document.getElementById("btn-reconnect-folder")
    if (reconnectBtn) reconnectBtn.addEventListener("click", reconnectFolder)
    const disconnectBtn = document.getElementById("btn-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)
  }

  // Tab 1: Dashboard & Forms List
  function renderDashboardTab() {
    const panel = document.getElementById("tab-dashboard")
    const activeForms = state.forms.filter((f) => f.status === "active").length
    const totalResponses = state.responses.length
    const newResponses = state.responses.filter((r) => r.status === "new").length
    const doneResponses = state.responses.filter((r) => r.status === "done").length
    const completionRate =
      totalResponses > 0 ? Math.round((doneResponses / totalResponses) * 100) : 0
    const maxCount = Math.max(1, ...state.forms.map((f) => getResponseCountForForm(f.id)))

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録フォーム数</div>
          <div class="kpi-value primary">${state.forms.length}件</div>
          <div class="kpi-sub">公開中 ${activeForms}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計受信回答</div>
          <div class="kpi-value accent">${totalResponses}件</div>
          <div class="kpi-sub">全フォーム合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未対応の回答</div>
          <div class="kpi-value warning">${newResponses}件</div>
          <div class="kpi-sub">要確認・返信待ち</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">対応完了率</div>
          <div class="kpi-value">${completionRate}%</div>
          <div class="kpi-sub">完了 ${doneResponses} / ${totalResponses}件</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">フォーム別 回答件数バランス</h2>
            <p class="card-subtitle">どのフォームから問い合わせ・申込が集まっているかを一覧で比較できます。</p>
          </div>
        </div>
        ${
          state.forms.length === 0
            ? `<div class="empty-state"><h3>フォームがまだありません</h3><p>下の「新規フォーム作成」ボタンからフォームを追加してください。</p></div>`
            : `<div class="bar-chart">
                ${state.forms
                  .map((f) => {
                    const cnt = getResponseCountForForm(f.id)
                    const pct = Math.max(4, Math.round((cnt / maxCount) * 100))
                    return `
                      <div class="bar-row">
                        <div class="bar-row-label">
                          <span>${escapeHtml(f.title)}</span>
                          <span>${cnt}件（閲覧 ${Number(f.views || 0)}回）</span>
                        </div>
                        <div class="bar-track">
                          <div class="bar-fill" style="width:${cnt === 0 ? 2 : pct}%"></div>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">管理フォーム一覧</h2>
            <p class="card-subtitle">フォームの作成・公開切替・ビルダー編集・回答確認へすぐ移動できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-form">＋ 新規フォーム作成</button>
        </div>

        ${
          state.forms.length === 0
            ? `<div class="empty-state"><h3>フォームが登録されていません</h3><p>サンプル復元または新規フォーム作成で開始できます。</p></div>`
            : `<div class="item-list">
                ${state.forms
                  .map((f) => {
                    const meta = FORM_STATUS_META[f.status] || FORM_STATUS_META.draft
                    const cnt = getResponseCountForForm(f.id)
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h3 class="item-name">${escapeHtml(f.title)}</h3>
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                          </div>
                          <span class="badge badge-progress">回答 ${cnt}件</span>
                        </div>
                        <div class="item-meta">
                          <span>カテゴリ：<strong>${escapeHtml(f.category || "未設定")}</strong></span>
                          <span>項目数：<strong>${(f.fields || []).length}項目</strong></span>
                          <span>担当：<strong>${escapeHtml(f.owner || "未設定")}</strong></span>
                          <span>更新日：<strong>${escapeHtml(f.updatedAt || "-")}</strong></span>
                        </div>
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm btn-primary" data-action="open-builder" data-id="${escapeHtml(f.id)}">項目編集＆プレビュー</button>
                          <button type="button" class="btn btn-sm btn-accent" data-action="open-responses" data-id="${escapeHtml(f.id)}">回答を見る</button>
                          <button type="button" class="btn btn-sm" data-action="toggle-form-status" data-id="${escapeHtml(f.id)}">ステータス切替</button>
                          <button type="button" class="btn btn-sm btn-danger" data-action="delete-form" data-id="${escapeHtml(f.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-form").addEventListener("click", () => openFormModal())

    panel.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-action")
        const id = btn.getAttribute("data-id")
        if (action === "open-builder") {
          state.selectedFormId = id
          switchTab("builder")
        } else if (action === "open-responses") {
          state.filters.formId = id
          switchTab("responses")
        } else if (action === "toggle-form-status") {
          const order = ["active", "draft", "closed"]
          state.forms = state.forms.map((f) => {
            if (f.id !== id) return f
            const next = order[(order.indexOf(f.status) + 1) % order.length]
            return { ...f, status: next, updatedAt: new Date().toISOString().slice(0, 10) }
          })
          persistState()
          renderDashboardTab()
          showToast("フォームの公開ステータスを切り替えました")
        } else if (action === "delete-form") {
          const target = state.forms.find((f) => f.id === id)
          if (!target) return
          if (!window.confirm(`フォーム「${target.title}」を削除しますか？`)) return
          state.forms = state.forms.filter((f) => f.id !== id)
          if (state.selectedFormId === id) {
            state.selectedFormId = state.forms[0] ? state.forms[0].id : ""
          }
          persistState()
          renderDashboardTab()
          showToast("フォームを削除しました")
        }
      })
    })
  }

  function openFormModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">新規フォーム作成</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="new-form-modal">
          <div class="form-group">
            <label class="form-label" for="nf-title">フォーム名<span class="required-mark">*必須</span></label>
            <input type="text" id="nf-title" class="form-input" required placeholder="例：製品デモ申込フォーム" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="nf-category">カテゴリ</label>
              <input type="text" id="nf-category" class="form-input" placeholder="例：営業・リード獲得" />
            </div>
            <div class="form-group">
              <label class="form-label" for="nf-owner">担当者</label>
              <input type="text" id="nf-owner" class="form-input" placeholder="例：営業部・佐藤" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="nf-desc">フォーム説明文</label>
            <textarea id="nf-desc" class="form-textarea" placeholder="回答者へ表示する案内文を入力"></textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">作成してビルダーへ</button>
          </div>
        </form>
      </div>
    `

    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }

    document.getElementById("new-form-modal").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = document.getElementById("nf-title").value.trim()
      if (!title) return
      const newForm = {
        id: `zf-${Date.now()}`,
        title,
        category: document.getElementById("nf-category").value.trim() || "一般受付",
        description:
          document.getElementById("nf-desc").value.trim() ||
          "必要事項をご入力のうえ送信してください。",
        thanksMessage: "ご回答ありがとうございました。担当者より折り返しご連絡いたします。",
        status: "active",
        views: 1,
        owner: document.getElementById("nf-owner").value.trim() || "未設定",
        updatedAt: new Date().toISOString().slice(0, 10),
        fields: [
          { id: "f1", label: "貴社名", type: "text", required: true, options: "" },
          { id: "f2", label: "お名前", type: "text", required: true, options: "" },
          { id: "f3", label: "メールアドレス", type: "email", required: true, options: "" },
          { id: "f4", label: "お問い合わせ内容", type: "textarea", required: false, options: "" },
        ],
      }
      state.forms.unshift(newForm)
      state.selectedFormId = newForm.id
      persistState()
      closeModal()
      showToast("新しいフォームを作成しました")
      switchTab("builder")
    })
  }

  // Tab 2: Field Builder & Live Preview
  function renderBuilderTab() {
    const panel = document.getElementById("tab-builder")
    if (state.forms.length === 0) {
      panel.innerHTML = `
        <div class="card">
          <div class="empty-state">
            <h3>編集するフォームがありません</h3>
            <p>「フォーム一覧＆集計」タブから新しいフォームを作成してください。</p>
            <button type="button" class="btn btn-primary btn-sm" id="btn-go-dashboard">フォーム一覧へ戻る</button>
          </div>
        </div>
      `
      document
        .getElementById("btn-go-dashboard")
        .addEventListener("click", () => switchTab("dashboard"))
      return
    }

    const form = getFormById(state.selectedFormId)
    state.selectedFormId = form.id

    panel.innerHTML = `
      <div class="card">
        <div class="form-row">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="builder-select-form">編集対象のフォーム</label>
            <select id="builder-select-form" class="form-select">
              ${state.forms
                .map(
                  (f) =>
                    `<option value="${escapeHtml(f.id)}" ${f.id === form.id ? "selected" : ""}>${escapeHtml(f.title)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="builder-form-title">フォームタイトル</label>
            <input type="text" id="builder-form-title" class="form-input" value="${escapeHtml(form.title)}" />
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. 項目ビルダー</h2>
              <p class="card-subtitle">設問の追加・必須切替・並び替えが右側のプレビューへ即時反映されます。</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="builder-form-desc">説明文</label>
            <textarea id="builder-form-desc" class="form-textarea">${escapeHtml(form.description || "")}</textarea>
          </div>

          <div class="form-group">
            <label class="form-label">登録済み項目（${form.fields.length}件）</label>
            ${form.fields
              .map(
                (field, idx) => `
              <div class="field-item">
                <div class="field-item-top">
                  <div>
                    <strong>${idx + 1}. ${escapeHtml(field.label)}</strong>
                    <span class="field-tag">${FIELD_TYPE_LABELS[field.type] || field.type}</span>
                    ${field.required ? `<span class="required-mark">必須</span>` : ""}
                  </div>
                  <div class="btn-row">
                    <button type="button" class="btn btn-sm" data-field-act="req" data-idx="${idx}">${field.required ? "任意にする" : "必須にする"}</button>
                    <button type="button" class="btn btn-sm" data-field-act="up" data-idx="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
                    <button type="button" class="btn btn-sm" data-field-act="down" data-idx="${idx}" ${idx === form.fields.length - 1 ? "disabled" : ""}>↓</button>
                    <button type="button" class="btn btn-sm btn-danger" data-field-act="del" data-idx="${idx}">削除</button>
                  </div>
                </div>
                ${field.type === "select" ? `<div class="form-hint">選択肢：${escapeHtml(field.options || "選択肢1,選択肢2")}</div>` : ""}
              </div>
            `,
              )
              .join("")}
          </div>

          <div class="item-box">
            <div class="form-label">＋ 新しい設問を追加</div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="new-field-label">項目名</label>
                <input type="text" id="new-field-label" class="form-input" placeholder="例：部署名・役職" />
              </div>
              <div class="form-group">
                <label class="form-label" for="new-field-type">入力タイプ</label>
                <select id="new-field-type" class="form-select">
                  ${Object.entries(FIELD_TYPE_LABELS)
                    .map(([k, v]) => `<option value="${k}">${v}</option>`)
                    .join("")}
                </select>
              </div>
            </div>
            <div class="form-group" id="new-field-options-wrap" style="display:none;">
              <label class="form-label" for="new-field-options">プルダウン選択肢（カンマ区切り）</label>
              <input type="text" id="new-field-options" class="form-input" placeholder="例：すぐ導入したい,半年以内,情報収集" />
            </div>
            <div class="btn-row" style="align-items:center;justify-content:space-between;">
              <label style="font-size:0.84rem;display:flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="checkbox" id="new-field-req" checked /> 必須項目にする
              </label>
              <button type="button" class="btn btn-primary btn-sm" id="btn-add-field">項目を追加</button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">2. リアルタイム・フォームプレビュー</h2>
              <p class="card-subtitle">テスト送信すると「受信回答一覧」へ即座に記録されます。</p>
            </div>
          </div>

          <div class="preview-shell">
            <div class="preview-header">
              <h3>${escapeHtml(form.title)}</h3>
              <p>${escapeHtml(form.description || "")}</p>
            </div>
            <form id="preview-submit-form">
              ${form.fields
                .map((field) => {
                  const reqAttr = field.required ? "required" : ""
                  const reqBadge = field.required ? `<span class="required-mark">*必須</span>` : ""
                  const nameAttr = `data-field-label="${escapeHtml(field.label)}"`
                  let inputHtml = ""
                  if (field.type === "textarea") {
                    inputHtml = `<textarea class="form-textarea preview-input" ${nameAttr} ${reqAttr} placeholder="${escapeHtml(field.label)}を入力"></textarea>`
                  } else if (field.type === "select") {
                    const opts = (field.options || "選択肢1,選択肢2")
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean)
                    inputHtml = `
                      <select class="form-select preview-input" ${nameAttr} ${reqAttr}>
                        <option value="">選択してください</option>
                        ${opts.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")}
                      </select>
                    `
                  } else {
                    inputHtml = `<input type="${escapeHtml(field.type)}" class="form-input preview-input" ${nameAttr} ${reqAttr} placeholder="${escapeHtml(field.label)}を入力" />`
                  }
                  return `
                    <div class="form-group">
                      <label class="form-label">${escapeHtml(field.label)}${reqBadge}</label>
                      ${inputHtml}
                    </div>
                  `
                })
                .join("")}
              <button type="submit" class="btn btn-primary" style="width:100%;">テスト回答を送信する（ブラウザ内保存）</button>
            </form>
          </div>
        </div>
      </div>
    `

    document.getElementById("builder-select-form").addEventListener("change", (e) => {
      state.selectedFormId = e.target.value
      persistState()
      renderBuilderTab()
    })

    document.getElementById("builder-form-title").addEventListener("change", (e) => {
      const val = e.target.value.trim()
      if (!val) return
      form.title = val
      form.updatedAt = new Date().toISOString().slice(0, 10)
      persistState()
      renderBuilderTab()
    })

    document.getElementById("builder-form-desc").addEventListener("change", (e) => {
      form.description = e.target.value
      form.updatedAt = new Date().toISOString().slice(0, 10)
      persistState()
      renderBuilderTab()
    })

    const typeSel = document.getElementById("new-field-type")
    const optWrap = document.getElementById("new-field-options-wrap")
    typeSel.addEventListener("change", () => {
      optWrap.style.display = typeSel.value === "select" ? "block" : "none"
    })

    document.getElementById("btn-add-field").addEventListener("click", () => {
      const label = document.getElementById("new-field-label").value.trim()
      if (!label) {
        showToast("項目名を入力してください")
        return
      }
      const type = typeSel.value
      const options = document.getElementById("new-field-options").value.trim()
      const required = document.getElementById("new-field-req").checked
      form.fields.push({
        id: `f-${Date.now()}`,
        label,
        type,
        required,
        options: type === "select" ? options || "選択肢A,選択肢B" : "",
      })
      form.updatedAt = new Date().toISOString().slice(0, 10)
      persistState()
      renderBuilderTab()
      showToast(`項目「${label}」を追加しました`)
    })

    panel.querySelectorAll("[data-field-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-field-act")
        const idx = Number(btn.getAttribute("data-idx"))
        if (act === "req") {
          form.fields[idx].required = !form.fields[idx].required
        } else if (act === "up" && idx > 0) {
          const tmp = form.fields[idx - 1]
          form.fields[idx - 1] = form.fields[idx]
          form.fields[idx] = tmp
        } else if (act === "down" && idx < form.fields.length - 1) {
          const tmp = form.fields[idx + 1]
          form.fields[idx + 1] = form.fields[idx]
          form.fields[idx] = tmp
        } else if (act === "del") {
          if (form.fields.length <= 1) {
            showToast("最低1項目は残す必要があります")
            return
          }
          form.fields.splice(idx, 1)
        }
        form.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        renderBuilderTab()
      })
    })

    document.getElementById("preview-submit-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const answers = {}
      let company = ""
      let respondent = ""
      let email = ""
      panel.querySelectorAll(".preview-input").forEach((el) => {
        const lbl = el.getAttribute("data-field-label")
        const val = el.value.trim()
        answers[lbl] = val
        if (!company && /社|企業/.test(lbl)) company = val
        if (!respondent && /名|担当/.test(lbl)) respondent = val
        if (!email && (el.type === "email" || /メール/.test(lbl))) email = val
      })
      state.responses.unshift({
        id: `zr-${Date.now()}`,
        formId: form.id,
        submittedAt: nowTimestamp(),
        company: company || "テスト送信企業",
        respondent: respondent || "テスト回答者",
        email: email || "test@example.co.jp",
        status: "new",
        assignee: form.owner ? form.owner.split("・").pop() : "未割当",
        memo: "プレビュー画面からのテスト回答",
        answers,
      })
      form.views = Number(form.views || 0) + 1
      persistState()
      e.target.reset()
      showToast(form.thanksMessage || "テスト回答を受信回答一覧へ保存しました")
    })
  }

  // Tab 3: Responses List & Status Update
  function renderResponsesTab() {
    const panel = document.getElementById("tab-responses")
    const { formId, status, query } = state.filters
    const q = (query || "").toLowerCase()

    const filtered = state.responses.filter((r) => {
      if (formId !== "all" && r.formId !== formId) return false
      if (status !== "all" && r.status !== status) return false
      if (q) {
        const formTitle = (state.forms.find((f) => f.id === r.formId) || {}).title || ""
        const hay =
          `${r.company} ${r.respondent} ${r.email} ${r.memo} ${formTitle} ${JSON.stringify(r.answers || {})}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">受信回答一覧（${filtered.length} / ${state.responses.length}件）</h2>
            <p class="card-subtitle">フォーム別・ステータス別に絞り込み、対応状況やメモをその場で更新できます。</p>
          </div>
        </div>

        <div class="filter-bar">
          <input type="text" id="res-search" class="form-input" placeholder="企業名・回答者・回答内容で検索..." value="${escapeHtml(query)}" />
          <select id="res-form-filter" class="form-select">
            <option value="all">すべてのフォーム</option>
            ${state.forms
              .map(
                (f) =>
                  `<option value="${escapeHtml(f.id)}" ${formId === f.id ? "selected" : ""}>${escapeHtml(f.title)}</option>`,
              )
              .join("")}
          </select>
          <select id="res-status-filter" class="form-select">
            <option value="all" ${status === "all" ? "selected" : ""}>すべてのステータス</option>
            <option value="new" ${status === "new" ? "selected" : ""}>未対応</option>
            <option value="in_progress" ${status === "in_progress" ? "selected" : ""}>確認中</option>
            <option value="done" ${status === "done" ? "selected" : ""}>対応済</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する回答がありません</h3><p>検索条件を変えるか、ビルダー画面からテスト回答を送信してみてください。</p></div>`
            : `<div class="item-list">
                ${filtered
                  .map((r) => {
                    const meta = RESPONSE_STATUS_META[r.status] || RESPONSE_STATUS_META.new
                    const formObj = state.forms.find((f) => f.id === r.formId)
                    const formTitle = formObj ? formObj.title : "削除済みフォーム"
                    const answerEntries = Object.entries(r.answers || {})
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h3 class="item-name">${escapeHtml(r.company)} / ${escapeHtml(r.respondent)}</h3>
                            <span class="badge ${meta.badgeClass}">${meta.label}</span>
                          </div>
                          <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(r.submittedAt)}</span>
                        </div>
                        <div class="item-meta">
                          <span>フォーム：<strong>${escapeHtml(formTitle)}</strong></span>
                          <span>メール：<strong>${escapeHtml(r.email || "-")}</strong></span>
                          <span>担当：<strong>${escapeHtml(r.assignee || "未割当")}</strong></span>
                        </div>
                        <div class="item-box">
                          <div class="answer-grid">
                            ${answerEntries
                              .map(
                                ([k, v]) =>
                                  `<div class="answer-pair"><span>${escapeHtml(k)}：</span>${escapeHtml(v || "-")}</div>`,
                              )
                              .join("")}
                          </div>
                        </div>
                        ${r.memo ? `<div class="form-hint">対応メモ：${escapeHtml(r.memo)}</div>` : ""}
                        <div class="item-actions">
                          <select class="form-select btn-sm" style="width:auto;padding:5px 8px;font-size:0.8rem;" data-res-status="${escapeHtml(r.id)}">
                            <option value="new" ${r.status === "new" ? "selected" : ""}>未対応</option>
                            <option value="in_progress" ${r.status === "in_progress" ? "selected" : ""}>確認中</option>
                            <option value="done" ${r.status === "done" ? "selected" : ""}>対応済</option>
                          </select>
                          <button type="button" class="btn btn-sm" data-res-memo="${escapeHtml(r.id)}">メモ編集</button>
                          <button type="button" class="btn btn-sm btn-danger" data-res-del="${escapeHtml(r.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("res-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderResponsesTab()
    })
    document.getElementById("res-form-filter").addEventListener("change", (e) => {
      state.filters.formId = e.target.value
      persistState()
      renderResponsesTab()
    })
    document.getElementById("res-status-filter").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      persistState()
      renderResponsesTab()
    })

    panel.querySelectorAll("[data-res-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const id = sel.getAttribute("data-res-status")
        state.responses = state.responses.map((r) =>
          r.id === id ? { ...r, status: sel.value } : r,
        )
        persistState()
        renderResponsesTab()
        showToast("対応ステータスを更新しました")
      })
    })

    panel.querySelectorAll("[data-res-memo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-res-memo")
        const target = state.responses.find((r) => r.id === id)
        if (!target) return
        const nextMemo = window.prompt("対応メモを入力してください", target.memo || "")
        if (nextMemo === null) return
        target.memo = nextMemo.trim()
        persistState()
        renderResponsesTab()
        showToast("対応メモを更新しました")
      })
    })

    panel.querySelectorAll("[data-res-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-res-del")
        if (!window.confirm("この回答データを削除しますか？")) return
        state.responses = state.responses.filter((r) => r.id !== id)
        persistState()
        renderResponsesTab()
        showToast("回答データを削除しました")
      })
    })
  }

  // Tab 4: Data Management
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ自動保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" id="data-save-now">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" id="data-disconnect-folder">連携を解除</button>` : ""}
            `
                : `<span class="form-hint">現在のブラウザはフォルダ自動保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">
            受信回答の全件をExcelで文字化けしにくいUTF-8（BOM付き）CSVとしてダウンロードします。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">回答一覧CSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            フォーム定義・項目設計・受信回答をまとめてJSONファイルへ保存・復元できます。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card" style="border-color:#fecaca;background:#fff5f5;">
          <h2 class="card-title" style="color:var(--danger);">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            日本企業向けのフォーム6件・回答6件のサンプルを復元するか、全データを0件へ初期化します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6件を復元</button>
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

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = [
        "回答ID",
        "受信日時",
        "フォーム名",
        "企業名",
        "回答者",
        "メールアドレス",
        "ステータス",
        "担当者",
        "対応メモ",
        "回答内容",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.responses.map((r) => {
        const f = state.forms.find((item) => item.id === r.formId)
        const ansText = Object.entries(r.answers || {})
          .map(([k, v]) => `${k}: ${v}`)
          .join(" / ")
        return [
          r.id,
          r.submittedAt,
          f ? f.title : "",
          r.company,
          r.respondent,
          r.email,
          (RESPONSE_STATUS_META[r.status] && RESPONSE_STATUS_META[r.status].label) || r.status,
          r.assignee,
          r.memo,
          ansText,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`zohoforms-daitai-responses-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `zohoforms-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.forms) || !Array.isArray(parsed.responses)) {
          showToast("有効なバックアップJSONではありません。")
          return
        }
        state = { ...createDefaultState(), ...parsed }
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (
        !window.confirm("現在のデータをサンプル6件（フォーム6件・回答6件）で上書き復元しますか？")
      )
        return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm("フォームと受信回答をすべて0件に初期化しますか？この操作は元に戻せません。")
      )
        return
      state.forms = []
      state.responses = []
      state.selectedFormId = ""
      persistState()
      renderAll()
      showToast("全データを0件に初期化しました")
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
    if (tabName === "dashboard") renderDashboardTab()
    if (tabName === "builder") renderBuilderTab()
    if (tabName === "responses") renderResponsesTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderDashboardTab()
    renderBuilderTab()
    renderResponsesTab()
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
