;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_formmailer_daitai_v1"
  const FS_DB_NAME = "formmailer-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "formmailer-daitai-data.json"

  function createSampleForms() {
    return [
      {
        id: "fm-1",
        name: "法人お問い合わせフォーム（コーポレートサイト）",
        status: "open",
        notifyTo: "sales@shinkai-tech.example.jp",
        senderName: "株式会社シンカイテック 営業窓口",
        autoReplySubject: "【自動返信】お問い合わせを受け付けました（受付番号：{{受付番号}}）",
        autoReplyBody:
          "{{会社名}}\n{{お名前}} 様\n\nこの度はお問い合わせいただき誠にありがとうございます。\n以下の内容にて受け付けいたしました。\n\n■受付番号：{{受付番号}}\n■お問い合わせ内容：\n{{問い合わせ内容}}\n\n担当営業より1営業日以内にご連絡差し上げます。",
        fields: [
          { label: "会社名", required: true },
          { label: "お名前", required: true },
          { label: "メールアドレス", required: true },
          { label: "電話番号", required: false },
          { label: "お問い合わせ内容", required: true },
        ],
        updatedAt: "2026-12-03",
      },
      {
        id: "fm-2",
        name: "概算お見積り依頼フォーム",
        status: "open",
        notifyTo: "estimate@shinkai-tech.example.jp",
        senderName: "株式会社シンカイテック 見積担当",
        autoReplySubject: "【お見積り受付】ご依頼ありがとうございます（{{受付番号}}）",
        autoReplyBody:
          "{{会社名}} {{お名前}} 様\n\nお見積りのご依頼ありがとうございます。\nご記載いただいた要件を確認のうえ、2営業日以内に概算見積書をメールにてお送りいたします。\n\n■ご依頼概要：\n{{問い合わせ内容}}",
        fields: [
          { label: "会社名", required: true },
          { label: "お名前", required: true },
          { label: "メールアドレス", required: true },
          { label: "希望納期・予算感", required: false },
          { label: "ご依頼内容", required: true },
        ],
        updatedAt: "2026-12-02",
      },
      {
        id: "fm-3",
        name: "30分オンライン無料相談 予約受付",
        status: "open",
        notifyTo: "consult@shinkai-tech.example.jp",
        senderName: "無料相談事務局",
        autoReplySubject: "【予約受付】オンライン無料相談のお申し込み（{{受付番号}}）",
        autoReplyBody:
          "{{お名前}} 様\n\nオンライン無料相談へのお申し込みありがとうございます。\nご希望日時を調整のうえ、確定したZoom会議URLを別途ご案内いたします。\n\n■ご相談テーマ：\n{{問い合わせ内容}}",
        fields: [
          { label: "会社名", required: true },
          { label: "お名前", required: true },
          { label: "メールアドレス", required: true },
          { label: "希望候補日", required: true },
        ],
        updatedAt: "2026-12-01",
      },
      {
        id: "fm-4",
        name: "導入事例集・サービス資料ダウンロード受付",
        status: "open",
        notifyTo: "marketing@shinkai-tech.example.jp",
        senderName: "マーケティング担当",
        autoReplySubject: "【資料送付】サービス紹介資料ダウンロードのご案内",
        autoReplyBody:
          "{{会社名}} {{お名前}} 様\n\n資料請求ありがとうございます。\n下記URLよりPDF資料をダウンロードいただけます。\nhttps://example.co.jp/docs/service-guide.pdf\n\nご不明点があれば本メールへそのままご返信ください。",
        fields: [
          { label: "会社名", required: true },
          { label: "お名前", required: true },
          { label: "メールアドレス", required: true },
        ],
        updatedAt: "2026-11-29",
      },
      {
        id: "fm-5",
        name: "業務改善セミナー参加申込フォーム",
        status: "open",
        notifyTo: "seminar@shinkai-tech.example.jp",
        senderName: "セミナー運営事務局",
        autoReplySubject: "【参加確定】業務改善オンラインセミナーのご案内（{{受付番号}}）",
        autoReplyBody:
          "{{会社名}} {{お名前}} 様\n\nセミナーへのお申し込みありがとうございます。\n開催前日の15:00頃に視聴用URLをお送りいたします。\n\n■事前質問：\n{{問い合わせ内容}}",
        fields: [
          { label: "会社名", required: true },
          { label: "参加者名", required: true },
          { label: "メールアドレス", required: true },
          { label: "事前質問", required: false },
        ],
        updatedAt: "2026-11-26",
      },
      {
        id: "fm-6",
        name: "採用カジュアル面談・応募受付フォーム",
        status: "paused",
        notifyTo: "recruit@shinkai-tech.example.jp",
        senderName: "人事採用チーム",
        autoReplySubject: "【採用窓口】ご応募を受け付けました（{{受付番号}}）",
        autoReplyBody:
          "{{お名前}} 様\n\nこの度は弊社採用窓口へご応募いただきありがとうございます。\n書類・ご経歴を確認のうえ、3営業日以内に面談日程をご連絡いたします。",
        fields: [
          { label: "お名前", required: true },
          { label: "メールアドレス", required: true },
          { label: "希望職種・メッセージ", required: true },
        ],
        updatedAt: "2026-11-20",
      },
    ]
  }

  function createSampleInquiries() {
    return [
      {
        id: "INQ-261206-01",
        formId: "fm-1",
        receivedAt: "2026-12-06 11:05",
        company: "東洋電設エンジニアリング株式会社",
        name: "山本 浩二",
        email: "yamamoto@toyo-densetsu.example.jp",
        message: "現在利用中のフォームメーラー有料プランから自社管理へ移行できるか相談したいです。",
        done: false,
        assignee: "佐藤",
        note: "本日中に折り返しメール送信予定。",
      },
      {
        id: "INQ-261206-02",
        formId: "fm-2",
        receivedAt: "2026-12-06 09:20",
        company: "株式会社あおば食品",
        name: "中村 彩香",
        email: "nakamura@aoba-foods.example.jp",
        message: "店舗別の発注受付フォーム3本と自動返信メール設定の概算お見積りをお願いします。",
        done: false,
        assignee: "鈴木",
        note: "要件ヒアリングシートを添付して返信準備中。",
      },
      {
        id: "INQ-261205-03",
        formId: "fm-3",
        receivedAt: "2026-12-05 17:42",
        company: "関西建材リース株式会社",
        name: "松本 健太",
        email: "matsumoto@kansai-kenzai.example.jp",
        message: "12月10日（木）14:00〜16:00の間でオンライン相談を希望します。",
        done: true,
        assignee: "高橋",
        note: "Zoom URL送付済・カレンダー登録完了。",
      },
      {
        id: "INQ-261205-04",
        formId: "fm-4",
        receivedAt: "2026-12-05 13:18",
        company: "信州精密部品株式会社",
        name: "井上 智子",
        email: "inoue@shinshu-parts.example.jp",
        message: "製造業向けのフォーム自動化事例集を拝見したいです。",
        done: true,
        assignee: "佐々木",
        note: "自動返信でPDF送付済。来週フォローメール予定。",
      },
      {
        id: "INQ-261204-05",
        formId: "fm-5",
        receivedAt: "2026-12-04 15:50",
        company: "九州グリーン物流株式会社",
        name: "田村 誠一",
        email: "tamura@kyushu-green.example.jp",
        message: "営業所ごとに通知先メールアドレスを振り分ける方法について質問したいです。",
        done: false,
        assignee: "佐々木",
        note: "セミナーQ&Aスライドへ反映予定。",
      },
      {
        id: "INQ-261203-06",
        formId: "fm-1",
        receivedAt: "2026-12-03 10:12",
        company: "税理士法人みなと会計",
        name: "清水 裕介",
        email: "shimizu@minato-tax.example.jp",
        message: "顧問先向けの決算資料提出フォームに自動返信を付けたいと考えています。",
        done: true,
        assignee: "佐藤",
        note: "初回ヒアリング完了・提案書送付済。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "forms",
      selectedFormId: "fm-1",
      forms: createSampleForms(),
      inquiries: createSampleInquiries(),
      filters: {
        formId: "all",
        done: "all",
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
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : base.inquiries,
        filters: { ...base.filters, ...(parsed.filters || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

  // IndexedDB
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
          if (parsed && Array.isArray(parsed.forms) && Array.isArray(parsed.inquiries)) {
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

  function renderTemplate(template, vars) {
    return String(template || "")
      .replace(/\{\{会社名\}\}/g, vars.company || "株式会社サンプル商事")
      .replace(/\{\{お名前\}\}/g, vars.name || "山田 太郎")
      .replace(/\{\{受付番号\}\}/g, vars.id || "INQ-261206-99")
      .replace(
        /\{\{問い合わせ内容\}\}/g,
        vars.message || "料金プランと導入スケジュールについて相談したいです。",
      )
  }

  function getFormById(id) {
    return state.forms.find((f) => f.id === id) || state.forms[0] || null
  }

  function countInquiriesForForm(formId) {
    return state.inquiries.filter((i) => i.formId === formId).length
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

  // Tab 1: Forms & KPI
  function renderFormsTab() {
    const panel = document.getElementById("tab-forms")
    const openCount = state.forms.filter((f) => f.status === "open").length
    const totalInq = state.inquiries.length
    const pendingInq = state.inquiries.filter((i) => !i.done).length
    const doneInq = state.inquiries.filter((i) => i.done).length
    const doneRate = totalInq > 0 ? Math.round((doneInq / totalInq) * 100) : 0
    const maxCnt = Math.max(1, ...state.forms.map((f) => countInquiriesForForm(f.id)))

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働中フォーム</div>
          <div class="kpi-value primary">${openCount} / ${state.forms.length}件</div>
          <div class="kpi-sub">一時停止 ${state.forms.length - openCount}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">累計問い合わせ件数</div>
          <div class="kpi-value accent">${totalInq}件</div>
          <div class="kpi-sub">全受付フォーム合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未対応の問い合わせ</div>
          <div class="kpi-value warning">${pendingInq}件</div>
          <div class="kpi-sub">早急な返信が必要</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">対応済み率</div>
          <div class="kpi-value">${doneRate}%</div>
          <div class="kpi-sub">対応済 ${doneInq}件</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">フォーム別 問い合わせ件数</h2>
            <p class="card-subtitle">受付窓口ごとの問い合わせ集中度を一目で確認できます。</p>
          </div>
        </div>
        ${
          state.forms.length === 0
            ? `<div class="empty-state"><h3>受付フォームがありません</h3><p>下のボタンから新しい受付フォームを追加してください。</p></div>`
            : `<div class="bar-chart">
                ${state.forms
                  .map((f) => {
                    const cnt = countInquiriesForForm(f.id)
                    const pct = Math.max(4, Math.round((cnt / maxCnt) * 100))
                    return `
                      <div class="bar-row">
                        <div class="bar-row-label">
                          <span>${escapeHtml(f.name)}</span>
                          <span>${cnt}件</span>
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
            <h2 class="card-title">受付フォーム一覧</h2>
            <p class="card-subtitle">通知先メールアドレス・自動返信テンプレート設定・受付ON/OFFを管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-form">＋ 新規受付フォーム</button>
        </div>

        ${
          state.forms.length === 0
            ? `<div class="empty-state"><h3>フォームが登録されていません</h3><p>新規作成またはデータ管理タブからサンプル復元を行ってください。</p></div>`
            : `<div class="item-list">
                ${state.forms
                  .map((f) => {
                    const cnt = countInquiriesForForm(f.id)
                    const isOpen = f.status === "open"
                    return `
                      <div class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h3 class="item-name">${escapeHtml(f.name)}</h3>
                            <span class="badge ${isOpen ? "badge-open" : "badge-paused"}">${isOpen ? "受付中" : "一時停止"}</span>
                          </div>
                          <span class="badge badge-info">受付 ${cnt}件</span>
                        </div>
                        <div class="item-meta">
                          <span>通知先：<strong>${escapeHtml(f.notifyTo || "-")}</strong></span>
                          <span>差出人名：<strong>${escapeHtml(f.senderName || "-")}</strong></span>
                          <span>入力項目：<strong>${(f.fields || []).length}項目</strong></span>
                          <span>更新日：<strong>${escapeHtml(f.updatedAt || "-")}</strong></span>
                        </div>
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm btn-primary" data-form-act="design" data-id="${escapeHtml(f.id)}">設計＆自動返信を編集</button>
                          <button type="button" class="btn btn-sm btn-accent" data-form-act="inquiries" data-id="${escapeHtml(f.id)}">問い合わせを見る</button>
                          <button type="button" class="btn btn-sm" data-form-act="toggle" data-id="${escapeHtml(f.id)}">${isOpen ? "一時停止にする" : "受付を再開"}</button>
                          <button type="button" class="btn btn-sm btn-danger" data-form-act="delete" data-id="${escapeHtml(f.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-new-form").addEventListener("click", () => openNewFormModal())

    panel.querySelectorAll("[data-form-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-form-act")
        const id = btn.getAttribute("data-id")
        if (act === "design") {
          state.selectedFormId = id
          switchTab("designer")
        } else if (act === "inquiries") {
          state.filters.formId = id
          switchTab("inquiries")
        } else if (act === "toggle") {
          state.forms = state.forms.map((f) =>
            f.id === id
              ? {
                  ...f,
                  status: f.status === "open" ? "paused" : "open",
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : f,
          )
          persistState()
          renderFormsTab()
          showToast("フォームの受付状態を切り替えました")
        } else if (act === "delete") {
          const target = state.forms.find((f) => f.id === id)
          if (!target) return
          if (!window.confirm(`フォーム「${target.name}」を削除しますか？`)) return
          state.forms = state.forms.filter((f) => f.id !== id)
          if (state.selectedFormId === id) {
            state.selectedFormId = state.forms[0] ? state.forms[0].id : ""
          }
          persistState()
          renderFormsTab()
          showToast("受付フォームを削除しました")
        }
      })
    })
  }

  function openNewFormModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">新規受付フォーム作成</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="modal-new-form">
          <div class="form-group">
            <label class="form-label" for="mf-name">フォーム名 *</label>
            <input type="text" id="mf-name" class="form-input" required placeholder="例：製品サポートお問い合わせ窓口" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mf-notify">管理者通知先メール</label>
              <input type="email" id="mf-notify" class="form-input" placeholder="support@example.co.jp" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mf-sender">自動返信の差出人名</label>
              <input type="text" id="mf-sender" class="form-input" placeholder="サポート窓口" />
            </div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">作成して設計画面へ</button>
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
    document.getElementById("modal-new-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("mf-name").value.trim()
      if (!name) return
      const created = {
        id: `fm-${Date.now()}`,
        name,
        status: "open",
        notifyTo: document.getElementById("mf-notify").value.trim() || "info@example.co.jp",
        senderName: document.getElementById("mf-sender").value.trim() || "お問い合わせ窓口",
        autoReplySubject: "【自動返信】お問い合わせを受け付けました（{{受付番号}}）",
        autoReplyBody:
          "{{会社名}} {{お名前}} 様\n\nお問い合わせありがとうございます。\n内容を確認のうえ、担当者よりご連絡いたします。\n\n■お問い合わせ内容：\n{{問い合わせ内容}}",
        fields: [
          { label: "会社名", required: true },
          { label: "お名前", required: true },
          { label: "メールアドレス", required: true },
          { label: "お問い合わせ内容", required: true },
        ],
        updatedAt: new Date().toISOString().slice(0, 10),
      }
      state.forms.unshift(created)
      state.selectedFormId = created.id
      persistState()
      closeModal()
      showToast("新しい受付フォームを作成しました")
      switchTab("designer")
    })
  }

  // Tab 2: Designer & Auto-Reply Template
  function renderDesignerTab() {
    const panel = document.getElementById("tab-designer")
    if (state.forms.length === 0) {
      panel.innerHTML = `
        <div class="card">
          <div class="empty-state">
            <h3>設計するフォームがありません</h3>
            <p>「受付フォーム一覧」から新しいフォームを作成してください。</p>
            <button type="button" class="btn btn-primary btn-sm" id="btn-back-forms">フォーム一覧へ戻る</button>
          </div>
        </div>
      `
      document.getElementById("btn-back-forms").addEventListener("click", () => switchTab("forms"))
      return
    }

    const form = getFormById(state.selectedFormId)
    state.selectedFormId = form.id

    const sampleVars = {
      company: "株式会社サンプル商事",
      name: "山田 太郎",
      id: "INQ-261206-99",
      message: "導入スケジュールと月額費用の見積りについて相談希望です。",
    }

    panel.innerHTML = `
      <div class="card">
        <div class="form-row">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="des-select-form">設計対象の受付フォーム</label>
            <select id="des-select-form" class="form-select">
              ${state.forms
                .map(
                  (f) =>
                    `<option value="${escapeHtml(f.id)}" ${f.id === form.id ? "selected" : ""}>${escapeHtml(f.name)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="des-notify-to">管理者通知先メールアドレス</label>
            <input type="email" id="des-notify-to" class="form-input" value="${escapeHtml(form.notifyTo || "")}" />
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">1. 自動返信メール＆フォーム項目設計</h2>
              <p class="card-subtitle">差し込み変数を使って、受付直後の自動返信メール文面をカスタマイズできます。</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="des-sender">自動返信の差出人名</label>
            <input type="text" id="des-sender" class="form-input" value="${escapeHtml(form.senderName || "")}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="des-subject">自動返信メール件名</label>
            <input type="text" id="des-subject" class="form-input" value="${escapeHtml(form.autoReplySubject || "")}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="des-body">自動返信メール本文</label>
            <div class="btn-row" style="margin-bottom:6px;">
              <button type="button" class="token-chip" data-token="{{会社名}}">＋ {{会社名}}</button>
              <button type="button" class="token-chip" data-token="{{お名前}}">＋ {{お名前}}</button>
              <button type="button" class="token-chip" data-token="{{受付番号}}">＋ {{受付番号}}</button>
              <button type="button" class="token-chip" data-token="{{問い合わせ内容}}">＋ {{問い合わせ内容}}</button>
            </div>
            <textarea id="des-body" class="form-textarea">${escapeHtml(form.autoReplyBody || "")}</textarea>
          </div>

          <div class="form-group">
            <label class="form-label">受付項目（${form.fields.length}件）</label>
            ${form.fields
              .map(
                (fld, idx) => `
              <div class="field-pill">
                <span><strong>${escapeHtml(fld.label)}</strong> ${fld.required ? `<span style="color:var(--danger);font-size:0.75rem;">*必須</span>` : `<span style="color:var(--text-muted);font-size:0.75rem;">任意</span>`}</span>
                <div class="btn-row">
                  <button type="button" class="btn btn-sm" data-fld-toggle="${idx}">必須切替</button>
                  <button type="button" class="btn btn-sm btn-danger" data-fld-del="${idx}">削除</button>
                </div>
              </div>
            `,
              )
              .join("")}
            <div class="btn-row" style="margin-top:8px;">
              <input type="text" id="des-new-field" class="form-input" style="flex:1 1 160px;" placeholder="追加する項目名（例：部署名）" />
              <button type="button" class="btn btn-primary btn-sm" id="btn-des-add-field">項目追加</button>
            </div>
          </div>
        </div>

        <div>
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">2. 自動返信メール プレビュー</h2>
                <p class="card-subtitle">差し込み変数をサンプル値に展開した実際の見え方を確認できます。</p>
              </div>
            </div>
            <div class="mail-preview">
              <div class="mail-preview-head">
                <div><strong>差出人：</strong>${escapeHtml(form.senderName || "お問い合わせ窓口")} &lt;${escapeHtml(form.notifyTo || "noreply@example.co.jp")}&gt;</div>
                <div><strong>宛先：</strong>山田 太郎 &lt;yamada@sample.co.jp&gt;</div>
                <div><strong>件名：</strong>${escapeHtml(renderTemplate(form.autoReplySubject, sampleVars))}</div>
              </div>
              <div class="mail-preview-body" id="mail-preview-body">${escapeHtml(renderTemplate(form.autoReplyBody, sampleVars))}</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">3. テスト問い合わせ受付シミュレーター</h2>
                <p class="card-subtitle">送信すると「問い合わせ一覧」へ新規追加され、自動返信文面も確認できます。</p>
              </div>
            </div>
            <form id="test-inquiry-form">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="ti-company">会社名 *</label>
                  <input type="text" id="ti-company" class="form-input" required placeholder="株式会社テスト商事" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="ti-name">お名前 *</label>
                  <input type="text" id="ti-name" class="form-input" required placeholder="鈴木 一郎" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label" for="ti-email">メールアドレス *</label>
                <input type="email" id="ti-email" class="form-input" required placeholder="suzuki@test.example.jp" />
              </div>
              <div class="form-group">
                <label class="form-label" for="ti-msg">お問い合わせ内容 *</label>
                <textarea id="ti-msg" class="form-textarea" style="min-height:70px;" required placeholder="テスト問い合わせ内容を入力してください"></textarea>
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%;">テスト問い合わせを受付登録する</button>
            </form>
          </div>
        </div>
      </div>
    `

    document.getElementById("des-select-form").addEventListener("change", (e) => {
      state.selectedFormId = e.target.value
      persistState()
      renderDesignerTab()
    })

    const bindFormField = (id, key) => {
      document.getElementById(id).addEventListener("input", (e) => {
        form[key] = e.target.value
        form.updatedAt = new Date().toISOString().slice(0, 10)
        persistState()
        const bodyEl = document.getElementById("mail-preview-body")
        if (bodyEl) {
          bodyEl.textContent = renderTemplate(form.autoReplyBody, sampleVars)
        }
      })
    }
    bindFormField("des-notify-to", "notifyTo")
    bindFormField("des-sender", "senderName")
    bindFormField("des-subject", "autoReplySubject")
    bindFormField("des-body", "autoReplyBody")

    panel.querySelectorAll("[data-token]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const token = btn.getAttribute("data-token")
        const ta = document.getElementById("des-body")
        ta.value = `${ta.value}${ta.value.endsWith("\n") || ta.value === "" ? "" : " "}${token}`
        form.autoReplyBody = ta.value
        persistState()
        renderDesignerTab()
      })
    })

    document.getElementById("btn-des-add-field").addEventListener("click", () => {
      const val = document.getElementById("des-new-field").value.trim()
      if (!val) {
        showToast("追加する項目名を入力してください")
        return
      }
      form.fields.push({ label: val, required: false })
      persistState()
      renderDesignerTab()
      showToast(`項目「${val}」を追加しました`)
    })

    panel.querySelectorAll("[data-fld-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-fld-toggle"))
        form.fields[idx].required = !form.fields[idx].required
        persistState()
        renderDesignerTab()
      })
    })

    panel.querySelectorAll("[data-fld-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-fld-del"))
        if (form.fields.length <= 1) {
          showToast("最低1項目は必要です")
          return
        }
        form.fields.splice(idx, 1)
        persistState()
        renderDesignerTab()
      })
    })

    document.getElementById("test-inquiry-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "")
      const seq = String(state.inquiries.length + 1).padStart(2, "0")
      const newInq = {
        id: `INQ-${stamp}-${seq}`,
        formId: form.id,
        receivedAt: nowTimestamp(),
        company: document.getElementById("ti-company").value.trim(),
        name: document.getElementById("ti-name").value.trim(),
        email: document.getElementById("ti-email").value.trim(),
        message: document.getElementById("ti-msg").value.trim(),
        done: false,
        assignee: "未割当",
        note: "設計画面からのテスト受付",
      }
      state.inquiries.unshift(newInq)
      persistState()
      e.target.reset()
      showToast(`受付番号 ${newInq.id} で問い合わせ一覧へ登録しました`)
    })
  }

  // Tab 3: Inquiries List & Toggle Done
  function renderInquiriesTab() {
    const panel = document.getElementById("tab-inquiries")
    const { formId, done, query } = state.filters
    const q = (query || "").toLowerCase()

    const filtered = state.inquiries.filter((inq) => {
      if (formId !== "all" && inq.formId !== formId) return false
      if (done === "pending" && inq.done) return false
      if (done === "done" && !inq.done) return false
      if (q) {
        const hay =
          `${inq.id} ${inq.company} ${inq.name} ${inq.email} ${inq.message} ${inq.note}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">問い合わせ回答一覧（${filtered.length} / ${state.inquiries.length}件）</h2>
            <p class="card-subtitle">ワンクリックで「対応済み／未対応」を切り替え、自動返信文面の確認やメモ追記ができます。</p>
          </div>
        </div>

        <div class="filter-bar">
          <input type="text" id="inq-search" class="form-input" placeholder="受付番号・会社名・お名前・本文で検索..." value="${escapeHtml(query)}" />
          <select id="inq-form-filter" class="form-select">
            <option value="all">すべての受付フォーム</option>
            ${state.forms
              .map(
                (f) =>
                  `<option value="${escapeHtml(f.id)}" ${formId === f.id ? "selected" : ""}>${escapeHtml(f.name)}</option>`,
              )
              .join("")}
          </select>
          <select id="inq-done-filter" class="form-select">
            <option value="all" ${done === "all" ? "selected" : ""}>すべて（未対応＋対応済）</option>
            <option value="pending" ${done === "pending" ? "selected" : ""}>未対応のみ</option>
            <option value="done" ${done === "done" ? "selected" : ""}>対応済のみ</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する問い合わせがありません</h3><p>検索条件を変えるか、設計画面からテスト受付を実行してみてください。</p></div>`
            : `<div class="item-list">
                ${filtered
                  .map((inq) => {
                    const formObj = state.forms.find((f) => f.id === inq.formId)
                    const formName = formObj ? formObj.name : "削除済みフォーム"
                    return `
                      <div class="item-card ${inq.done ? "is-done" : ""}">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <h3 class="item-name">${escapeHtml(inq.company)} / ${escapeHtml(inq.name)}</h3>
                            <span class="badge ${inq.done ? "badge-done" : "badge-pending"}">${inq.done ? "対応済" : "未対応"}</span>
                            <span class="badge badge-info">${escapeHtml(inq.id)}</span>
                          </div>
                          <span style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(inq.receivedAt)}</span>
                        </div>
                        <div class="item-meta">
                          <span>フォーム：<strong>${escapeHtml(formName)}</strong></span>
                          <span>メール：<strong>${escapeHtml(inq.email)}</strong></span>
                          <span>担当：<strong>${escapeHtml(inq.assignee || "未割当")}</strong></span>
                        </div>
                        <div class="item-box">${escapeHtml(inq.message)}</div>
                        ${inq.note ? `<div class="form-hint">社内メモ：${escapeHtml(inq.note)}</div>` : ""}
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm ${inq.done ? "" : "btn-success"}" data-inq-act="toggle" data-id="${escapeHtml(inq.id)}">
                            ${inq.done ? "未対応に戻す" : "✓ 対応済みにする"}
                          </button>
                          <button type="button" class="btn btn-sm btn-accent" data-inq-act="reply" data-id="${escapeHtml(inq.id)}">自動返信プレビュー</button>
                          <button type="button" class="btn btn-sm" data-inq-act="note" data-id="${escapeHtml(inq.id)}">メモ編集</button>
                          <button type="button" class="btn btn-sm btn-danger" data-inq-act="del" data-id="${escapeHtml(inq.id)}">削除</button>
                        </div>
                      </div>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("inq-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderInquiriesTab()
    })
    document.getElementById("inq-form-filter").addEventListener("change", (e) => {
      state.filters.formId = e.target.value
      persistState()
      renderInquiriesTab()
    })
    document.getElementById("inq-done-filter").addEventListener("change", (e) => {
      state.filters.done = e.target.value
      persistState()
      renderInquiriesTab()
    })

    panel.querySelectorAll("[data-inq-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-inq-act")
        const id = btn.getAttribute("data-id")
        const target = state.inquiries.find((i) => i.id === id)
        if (!target) return
        if (act === "toggle") {
          target.done = !target.done
          persistState()
          renderInquiriesTab()
          showToast(target.done ? "対応済みに変更しました" : "未対応へ戻しました")
        } else if (act === "reply") {
          openReplyPreviewModal(target)
        } else if (act === "note") {
          const next = window.prompt("社内対応メモを入力してください", target.note || "")
          if (next === null) return
          target.note = next.trim()
          persistState()
          renderInquiriesTab()
          showToast("対応メモを保存しました")
        } else if (act === "del") {
          if (!window.confirm(`問い合わせ（${target.id}）を削除しますか？`)) return
          state.inquiries = state.inquiries.filter((i) => i.id !== id)
          persistState()
          renderInquiriesTab()
          showToast("問い合わせを削除しました")
        }
      })
    })
  }

  function openReplyPreviewModal(inq) {
    const form = state.forms.find((f) => f.id === inq.formId) || state.forms[0]
    const subject = form
      ? renderTemplate(form.autoReplySubject, inq)
      : `【自動返信】お問い合わせ受付（${inq.id}）`
    const body = form
      ? renderTemplate(form.autoReplyBody, inq)
      : `${inq.company} ${inq.name} 様\n\nお問い合わせを受け付けました。`

    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">自動返信メール内容プレビュー</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <div class="mail-preview">
          <div class="mail-preview-head">
            <div><strong>宛先：</strong>${escapeHtml(inq.name)} &lt;${escapeHtml(inq.email)}&gt;</div>
            <div><strong>件名：</strong>${escapeHtml(subject)}</div>
          </div>
          <div class="mail-preview-body">${escapeHtml(body)}</div>
        </div>
        <div class="btn-row" style="justify-content:flex-end;margin-top:14px;">
          <button type="button" class="btn btn-primary" id="modal-ok-btn">閉じる</button>
        </div>
      </div>
    `
    const closeModal = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-ok-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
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
            問い合わせ回答一覧の全件をExcelで文字化けしにくいUTF-8（BOM付き）CSVとして出力します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">問い合わせCSVをダウンロード</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            受付フォーム・自動返信テンプレート・問い合わせ一覧をまとめてJSON保存・復元できます。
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
            日本企業向けのフォーム6件・問い合わせ6件を復元するか、全データを0件へ初期化します。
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
        "受付番号",
        "受信日時",
        "受付フォーム",
        "会社名",
        "お名前",
        "メールアドレス",
        "対応状況",
        "担当者",
        "問い合わせ内容",
        "社内メモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.inquiries.map((inq) => {
        const f = state.forms.find((item) => item.id === inq.formId)
        return [
          inq.id,
          inq.receivedAt,
          f ? f.name : "",
          inq.company,
          inq.name,
          inq.email,
          inq.done ? "対応済" : "未対応",
          inq.assignee,
          inq.message,
          inq.note,
        ]
      })
      const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`formmailer-daitai-inquiries-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `formmailer-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.forms) || !Array.isArray(parsed.inquiries)) {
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
        !window.confirm(
          "現在のデータをサンプル6件（フォーム6件・問い合わせ6件）で上書き復元しますか？",
        )
      )
        return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "受付フォームと問い合わせ履歴をすべて0件に初期化しますか？この操作は元に戻せません。",
        )
      )
        return
      state.forms = []
      state.inquiries = []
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
    if (tabName === "forms") renderFormsTab()
    if (tabName === "designer") renderDesignerTab()
    if (tabName === "inquiries") renderInquiriesTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderFormsTab()
    renderDesignerTab()
    renderInquiriesTab()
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
