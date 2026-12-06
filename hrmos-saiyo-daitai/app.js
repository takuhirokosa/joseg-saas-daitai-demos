;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_hrmos_saiyo_daitai_v1"
  const FS_DB_NAME = "hrmos-saiyo-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "hrmos-saiyo-daitai-data.json"

  const STAGE_META = {
    document: { label: "書類選考", badgeClass: "badge-muted" },
    interview1: { label: "一次面接", badgeClass: "badge-accent" },
    final: { label: "最終面接", badgeClass: "badge-warning" },
    offer_pending: { label: "内定通知中", badgeClass: "badge-primary" },
    accepted: { label: "内定承諾", badgeClass: "badge-primary" },
    declined: { label: "辞退・見送り", badgeClass: "badge-danger" },
  }

  function createSamplePositions() {
    return [
      {
        id: "pos-1",
        title: "エンタープライズ法人営業",
        department: "営業本部",
        hiringManager: "営業本部長・佐藤",
        targetCount: 2,
        salaryRange: "600万〜850万円",
        priority: "高",
        status: "募集中",
      },
      {
        id: "pos-2",
        title: "プロダクトマネージャー（SaaS）",
        department: "プロダクト開発部",
        hiringManager: "VPoP・高橋",
        targetCount: 1,
        salaryRange: "700万〜950万円",
        priority: "高",
        status: "募集中",
      },
      {
        id: "pos-3",
        title: "バックエンドエンジニア（Go / TypeScript）",
        department: "エンジニアリング部",
        hiringManager: "CTO・鈴木",
        targetCount: 2,
        salaryRange: "650万〜900万円",
        priority: "高",
        status: "募集中",
      },
      {
        id: "pos-4",
        title: "経理・財務マネージャー候補",
        department: "コーポレート部",
        hiringManager: "CFO・田中",
        targetCount: 1,
        salaryRange: "550万〜750万円",
        priority: "中",
        status: "募集中",
      },
      {
        id: "pos-5",
        title: "インサイドセールス（BDR/SDR）",
        department: "マーケティング＆営業企画部",
        hiringManager: "ISマネージャー・伊藤",
        targetCount: 2,
        salaryRange: "420万〜560万円",
        priority: "中",
        status: "募集中",
      },
      {
        id: "pos-6",
        title: "人事・中途採用リクルーター",
        department: "人事総務部",
        hiringManager: "人事部長・中村",
        targetCount: 1,
        salaryRange: "480万〜650万円",
        priority: "低",
        status: "一時停止",
      },
    ]
  }

  function createSampleCandidates() {
    return [
      {
        id: "hr-1",
        name: "井上 誠",
        positionId: "pos-1",
        channel: "ビズリーチ・スカウト",
        stage: "accepted",
        appliedAt: "2026-10-28",
        offerAt: "2026-11-20",
        nextAction: "2027年1月入社オンボーディング準備",
        feedbacks: [
          {
            date: "2026-11-05",
            interviewer: "営業本部長・佐藤",
            rating: "5",
            comment: "大手製造業向け大型案件のクロージング実績が豊富。カルチャー適合も極めて高い。",
          },
          {
            date: "2026-11-16",
            interviewer: "代表取締役・小川",
            rating: "5",
            comment: "事業成長フェーズでの役割理解が明確。条件面談を経て無事内定承諾。",
          },
        ],
      },
      {
        id: "hr-2",
        name: "加藤 彩乃",
        positionId: "pos-2",
        channel: "人材紹介（リクルート）",
        stage: "accepted",
        appliedAt: "2026-11-01",
        offerAt: "2026-11-28",
        nextAction: "オファー面談済・入社手続き送付済",
        feedbacks: [
          {
            date: "2026-11-11",
            interviewer: "VPoP・高橋",
            rating: "5",
            comment: "BtoB SaaSでのロードマップ策定と顧客ヒアリングの言語化能力が非常に高い。",
          },
        ],
      },
      {
        id: "hr-3",
        name: "斉藤 悠真",
        positionId: "pos-3",
        channel: "自社採用サイト",
        stage: "offer_pending",
        appliedAt: "2026-11-10",
        offerAt: "2026-12-03",
        nextAction: "12/09 現場エンジニアとカジュアル条件面談",
        feedbacks: [
          {
            date: "2026-11-22",
            interviewer: "CTO・鈴木",
            rating: "4",
            comment:
              "Goでの高負荷API設計経験あり。他社選考も並行中のため開発環境の魅力を訴求したい。",
          },
        ],
      },
      {
        id: "hr-4",
        name: "吉田 麻衣",
        positionId: "pos-4",
        channel: "ビズリーチ・スカウト",
        stage: "final",
        appliedAt: "2026-11-18",
        offerAt: "",
        nextAction: "12/10 役員最終面接（オンライン）",
        feedbacks: [
          {
            date: "2026-11-27",
            interviewer: "CFO・田中",
            rating: "4",
            comment: "上場準備企業での開示・監査法人対応経験が強み。マネジメント志向も合致。",
          },
        ],
      },
      {
        id: "hr-5",
        name: "木村 駿",
        positionId: "pos-5",
        channel: "リファラル紹介",
        stage: "interview1",
        appliedAt: "2026-12-01",
        offerAt: "",
        nextAction: "12/08 一次面接（ISマネージャー）",
        feedbacks: [
          {
            date: "2026-12-03",
            interviewer: "人事・中村",
            rating: "4",
            comment: "現職でIS立ち上げ経験あり。数値管理への意識が高く書類即通過。",
          },
        ],
      },
      {
        id: "hr-6",
        name: "林 美穂",
        positionId: "pos-3",
        channel: "人材紹介（JAC）",
        stage: "declined",
        appliedAt: "2026-10-20",
        offerAt: "2026-11-15",
        nextAction: "他社オファー承諾により辞退（辞退理由：フルリモート条件）",
        feedbacks: [
          {
            date: "2026-11-04",
            interviewer: "CTO・鈴木",
            rating: "4",
            comment: "技術力十分だったが、出社頻度の希望条件が合わず内定辞退。",
          },
        ],
      },
    ]
  }

  function createDefaultState() {
    const cands = createSampleCandidates()
    return {
      activeTab: "dashboard",
      positions: createSamplePositions(),
      candidates: cands,
      selectedCandidateId: cands[0].id,
      candidateFilter: {
        query: "",
        stage: "all",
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
        positions: Array.isArray(parsed.positions) ? parsed.positions : base.positions,
        candidates: Array.isArray(parsed.candidates) ? parsed.candidates : base.candidates,
        candidateFilter: { ...base.candidateFilter, ...(parsed.candidateFilter || {}) },
      }
    } catch {
      return createDefaultState()
    }
  }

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
          if (parsed && Array.isArray(parsed.candidates)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // Not yet created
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

  function getPositionTitle(posId) {
    const pos = state.positions.find((p) => p.id === posId)
    return pos ? pos.title : "（未設定ポジション）"
  }

  function calcLeadTimeDays(appliedAt, offerAt) {
    if (!appliedAt || !offerAt) return null
    const d1 = new Date(appliedAt)
    const d2 = new Date(offerAt)
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return null
    return Math.max(0, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)))
  }

  // Tab 1: Dashboard
  function renderDashboardTab() {
    const panel = document.getElementById("tab-dashboard")
    const totalApps = state.candidates.length
    const offeredList = state.candidates.filter(
      (c) =>
        c.stage === "accepted" ||
        c.stage === "offer_pending" ||
        (c.stage === "declined" && c.offerAt),
    )
    const acceptedCount = state.candidates.filter((c) => c.stage === "accepted").length
    const acceptanceRate = offeredList.length
      ? Math.round((acceptedCount / offeredList.length) * 100)
      : 0

    const leadTimes = state.candidates
      .map((c) => calcLeadTimeDays(c.appliedAt, c.offerAt))
      .filter((v) => v !== null)
    const avgLeadDays = leadTimes.length
      ? Math.round(leadTimes.reduce((a, b) => a + b, 0) / leadTimes.length)
      : 0

    const activeInterviews = state.candidates.filter(
      (c) => c.stage === "interview1" || c.stage === "final" || c.stage === "offer_pending",
    ).length

    const stageCounts = [
      { key: "document", label: "書類選考" },
      { key: "interview1", label: "一次面接" },
      { key: "final", label: "最終面接" },
      { key: "offer_pending", label: "内定通知中" },
      { key: "accepted", label: "内定承諾" },
    ].map((s) => {
      const count = state.candidates.filter((c) => c.stage === s.key).length
      return {
        ...s,
        count,
        pct: totalApps ? Math.round((count / totalApps) * 100) : 0,
      }
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">総応募者数</div>
          <div class="kpi-value primary">${totalApps}名</div>
          <div class="kpi-sub">募集ポジション ${state.positions.filter((p) => p.status === "募集中").length}件</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">内定承諾率</div>
          <div class="kpi-value primary">${acceptanceRate}%</div>
          <div class="kpi-sub">承諾 ${acceptedCount}名 / 内定提示 ${offeredList.length}名</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均採用リードタイム</div>
          <div class="kpi-value accent">${avgLeadDays}日</div>
          <div class="kpi-sub">応募日〜内定通知日の平均</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">進行中の選考・面談</div>
          <div class="kpi-value warning">${activeInterviews}名</div>
          <div class="kpi-sub">一次・最終・オファー面談</div>
        </div>
      </div>

      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">ステージ別 候補者分布</h2>
          <p class="card-subtitle">現在の選考パイプラインの詰まり具合を把握できます。</p>
          <div class="bar-chart" style="margin-top:14px;">
            ${stageCounts
              .map(
                (st) => `
                <div class="bar-row">
                  <div class="bar-row-label">
                    <span>${st.label}</span>
                    <span>${st.count}名（${st.pct}%）</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill ${st.key === "accepted" ? "" : "accent"}" style="width:${Math.max(st.count > 0 ? 5 : 0, st.pct)}%"></div>
                  </div>
                </div>
              `,
              )
              .join("")}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">直近のアクション予定</h2>
          <p class="card-subtitle">候補者カルテに登録された次回アクション一覧です。</p>
          <div class="table-scroll" style="margin-top:12px;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>候補者</th>
                  <th>ステージ</th>
                  <th>次回アクション</th>
                </tr>
              </thead>
              <tbody>
                ${state.candidates
                  .map((c) => {
                    const st = STAGE_META[c.stage] || STAGE_META.document
                    return `
                      <tr>
                        <td><strong>${escapeHtml(c.name)}</strong></td>
                        <td><span class="badge ${st.badgeClass}">${st.label}</span></td>
                        <td>${escapeHtml(c.nextAction || "-")}</td>
                      </tr>
                    `
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `
  }

  // Tab 2: Candidate Karte & Interviewer Feedback
  function renderCandidatesTab() {
    const panel = document.getElementById("tab-candidates")
    const q = state.candidateFilter.query.trim().toLowerCase()
    const filtered = state.candidates.filter((c) => {
      if (state.candidateFilter.stage !== "all" && c.stage !== state.candidateFilter.stage)
        return false
      if (!q) return true
      return `${c.name} ${c.channel} ${getPositionTitle(c.positionId)} ${c.nextAction}`
        .toLowerCase()
        .includes(q)
    })

    const selected = filtered.find((c) => c.id === state.selectedCandidateId) || filtered[0] || null
    if (selected) state.selectedCandidateId = selected.id

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">候補者リスト</h2>
              <p class="card-subtitle">選択すると右側にカルテと面接官フィードバックを表示します。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-cand">＋ 候補者追加</button>
          </div>

          <div class="filter-bar">
            <input type="text" id="cand-search" class="form-input" value="${escapeHtml(state.candidateFilter.query)}" placeholder="氏名・職種・経路で検索..." />
            <select id="cand-stage-filter" class="form-select">
              <option value="all">全ステージ</option>
              ${Object.entries(STAGE_META)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${state.candidateFilter.stage === k ? "selected" : ""}>${v.label}</option>`,
                )
                .join("")}
            </select>
          </div>

          ${
            filtered.length === 0
              ? `<div class="empty-state">該当する候補者がいません。</div>`
              : `<div class="select-list">
                  ${filtered
                    .map((c) => {
                      const st = STAGE_META[c.stage] || STAGE_META.document
                      return `
                        <button type="button" class="select-item ${selected && selected.id === c.id ? "active" : ""}" data-cand-id="${c.id}">
                          <div class="fb-head" style="margin-bottom:3px;">
                            <strong>${escapeHtml(c.name)}</strong>
                            <span class="badge ${st.badgeClass}">${st.label}</span>
                          </div>
                          <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(getPositionTitle(c.positionId))}</div>
                          <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(c.channel)} ／ FB ${(c.feedbacks || []).length}件</div>
                        </button>
                      `
                    })
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          ${
            !selected
              ? `<div class="empty-state">候補者を選択してください。</div>`
              : `
                <div class="card-header">
                  <div>
                    <h2 class="card-title">候補者カルテ：${escapeHtml(selected.name)}</h2>
                    <p class="card-subtitle">${escapeHtml(getPositionTitle(selected.positionId))}</p>
                  </div>
                  <button type="button" class="btn btn-danger btn-sm" id="btn-del-cand">削除</button>
                </div>

                <div class="karte-meta">
                  <div><strong>応募経路：</strong>${escapeHtml(selected.channel)}</div>
                  <div><strong>応募日：</strong>${escapeHtml(selected.appliedAt)}</div>
                  <div><strong>内定日：</strong>${escapeHtml(selected.offerAt || "未確定")}</div>
                  <div><strong>リードタイム：</strong>${calcLeadTimeDays(selected.appliedAt, selected.offerAt) !== null ? `${calcLeadTimeDays(selected.appliedAt, selected.offerAt)}日` : "算出中"}</div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="k-stage">選考ステージ変更</label>
                    <select id="k-stage" class="form-select">
                      ${Object.entries(STAGE_META)
                        .map(
                          ([k, v]) =>
                            `<option value="${k}" ${selected.stage === k ? "selected" : ""}>${v.label}</option>`,
                        )
                        .join("")}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="k-offer-date">内定通知日（リードタイム算出用）</label>
                    <input type="date" id="k-offer-date" class="form-input" value="${escapeHtml(selected.offerAt || "")}" />
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label" for="k-next-action">次回アクション・申し送り</label>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <input type="text" id="k-next-action" class="form-input" style="flex:1 1 220px;" value="${escapeHtml(selected.nextAction || "")}" />
                    <button type="button" class="btn btn-primary btn-sm" id="btn-save-karte">基本情報を保存</button>
                  </div>
                </div>

                <hr style="border:none;border-top:1px solid var(--border);margin:16px 0;" />

                <h3 class="card-title" style="font-size:0.96rem;margin-bottom:10px;">面接官フィードバック履歴 (${(selected.feedbacks || []).length}件)</h3>
                <div class="fb-list">
                  ${
                    (selected.feedbacks || []).length === 0
                      ? `<div class="empty-state">まだフィードバックが記録されていません。</div>`
                      : selected.feedbacks
                          .map(
                            (fb) => `
                            <div class="fb-item">
                              <div class="fb-head">
                                <strong>${escapeHtml(fb.interviewer)}</strong>
                                <span>
                                  <span class="badge badge-primary">評価 ${escapeHtml(fb.rating)} / 5</span>
                                  <span style="margin-left:6px;color:var(--text-muted);">${escapeHtml(fb.date)}</span>
                                </span>
                              </div>
                              <p class="fb-body">${escapeHtml(fb.comment)}</p>
                            </div>
                          `,
                          )
                          .join("")
                  }
                </div>

                <form id="fb-form" style="background:var(--surface-muted);padding:12px;border-radius:8px;border:1px solid var(--border);">
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="fb-interviewer">面接官名</label>
                      <input type="text" id="fb-interviewer" class="form-input" placeholder="例：開発部長・鈴木" required />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="fb-rating">5段階評価</label>
                      <select id="fb-rating" class="form-select">
                        <option value="5">5（強く推薦）</option>
                        <option value="4" selected>4（推薦）</option>
                        <option value="3">3（条件付き検討）</option>
                        <option value="2">2（懸念あり）</option>
                        <option value="1">1（見送り推奨）</option>
                      </select>
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="fb-comment">フィードバックコメント</label>
                    <textarea id="fb-comment" class="form-textarea" placeholder="強み・懸念点・次面接官への申し送り事項" required></textarea>
                  </div>
                  <div class="btn-row" style="justify-content:flex-end;">
                    <button type="submit" class="btn btn-accent btn-sm">フィードバックを追記</button>
                  </div>
                </form>
              `
          }
        </div>
      </div>
    `

    document.getElementById("btn-add-cand").addEventListener("click", () => openCandidateModal())
    document.getElementById("cand-search").addEventListener("input", (e) => {
      state.candidateFilter.query = e.target.value
      renderCandidatesTab()
    })
    document.getElementById("cand-stage-filter").addEventListener("change", (e) => {
      state.candidateFilter.stage = e.target.value
      renderCandidatesTab()
    })

    panel.querySelectorAll("[data-cand-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCandidateId = btn.getAttribute("data-cand-id")
        renderCandidatesTab()
      })
    })

    if (!selected) return

    document.getElementById("btn-save-karte").addEventListener("click", () => {
      selected.stage = document.getElementById("k-stage").value
      selected.offerAt = document.getElementById("k-offer-date").value
      selected.nextAction = document.getElementById("k-next-action").value.trim()
      persistState()
      renderAll()
      showToast(`${selected.name}さんのカルテを更新しました`)
    })

    document.getElementById("btn-del-cand").addEventListener("click", () => {
      if (!window.confirm(`${selected.name}さんの候補者カルテを削除しますか？`)) return
      state.candidates = state.candidates.filter((c) => c.id !== selected.id)
      state.selectedCandidateId = state.candidates[0] ? state.candidates[0].id : null
      persistState()
      renderAll()
      showToast("候補者カルテを削除しました")
    })

    document.getElementById("fb-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const interviewer = document.getElementById("fb-interviewer").value.trim()
      const comment = document.getElementById("fb-comment").value.trim()
      if (!interviewer || !comment) return
      selected.feedbacks = selected.feedbacks || []
      selected.feedbacks.unshift({
        date: new Date().toISOString().slice(0, 10),
        interviewer,
        rating: document.getElementById("fb-rating").value,
        comment,
      })
      persistState()
      renderCandidatesTab()
      showToast("面接官フィードバックを追記しました")
    })
  }

  // Tab 3: Positions Management
  function renderPositionsTab() {
    const panel = document.getElementById("tab-positions")
    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">求人ポジション管理</h2>
            <p class="card-subtitle">ポジションごとの採用目標人数・充足進捗・採用責任者を管理します。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-pos">＋ ポジションを追加</button>
        </div>

        ${
          state.positions.length === 0
            ? `<div class="empty-state">求人ポジションが登録されていません。</div>`
            : `<div class="pos-list">
                ${state.positions
                  .map((p) => {
                    const apps = state.candidates.filter((c) => c.positionId === p.id)
                    const accepted = apps.filter((c) => c.stage === "accepted").length
                    const pct = p.targetCount
                      ? Math.min(100, Math.round((accepted / p.targetCount) * 100))
                      : 0
                    const statusBadge = p.status === "募集中" ? "badge-primary" : "badge-muted"
                    const prioBadge =
                      p.priority === "高"
                        ? "badge-danger"
                        : p.priority === "中"
                          ? "badge-warning"
                          : "badge-muted"

                    return `
                      <article class="pos-card">
                        <div class="pos-top">
                          <div class="btn-row" style="align-items:center;">
                            <span class="badge ${statusBadge}">${escapeHtml(p.status)}</span>
                            <span class="badge ${prioBadge}">優先度：${escapeHtml(p.priority)}</span>
                            <h3 style="margin:0;font-size:1rem;">${escapeHtml(p.title)}</h3>
                          </div>
                          <div class="btn-row">
                            <button type="button" class="btn btn-sm" data-pos-toggle="${p.id}">
                              ${p.status === "募集中" ? "一時停止にする" : "募集再開"}
                            </button>
                            <button type="button" class="btn btn-sm btn-danger" data-pos-del="${p.id}">削除</button>
                          </div>
                        </div>
                        <div class="pos-meta">
                          <span><strong>部門：</strong>${escapeHtml(p.department)}</span>
                          <span><strong>採用責任者：</strong>${escapeHtml(p.hiringManager)}</span>
                          <span><strong>想定年収：</strong>${escapeHtml(p.salaryRange)}</span>
                          <span><strong>応募者：</strong>${apps.length}名</span>
                        </div>
                        <div class="bar-row">
                          <div class="bar-row-label">
                            <span>採用充足率（内定承諾 ${accepted}名 / 目標 ${p.targetCount}名）</span>
                            <span>${pct}%</span>
                          </div>
                          <div class="bar-track">
                            <div class="bar-fill" style="width:${pct}%"></div>
                          </div>
                        </div>
                      </article>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-pos").addEventListener("click", () => openPositionModal())

    panel.querySelectorAll("[data-pos-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-pos-toggle")
        const pos = state.positions.find((p) => p.id === id)
        if (!pos) return
        pos.status = pos.status === "募集中" ? "一時停止" : "募集中"
        persistState()
        renderAll()
        showToast(`「${pos.title}」を${pos.status}に変更しました`)
      })
    })

    panel.querySelectorAll("[data-pos-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-pos-del")
        const pos = state.positions.find((p) => p.id === id)
        if (!pos) return
        if (!window.confirm(`ポジション「${pos.title}」を削除しますか？`)) return
        state.positions = state.positions.filter((p) => p.id !== id)
        persistState()
        renderAll()
        showToast("ポジションを削除しました")
      })
    })
  }

  function openCandidateModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">新しい候補者カルテを作成</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="cand-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-name">候補者氏名</label>
              <input type="text" id="mc-name" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-channel">応募経路</label>
              <input type="text" id="mc-channel" class="form-input" value="ビズリーチ・スカウト" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mc-pos">応募ポジション</label>
            <select id="mc-pos" class="form-select">
              ${state.positions
                .map((p) => `<option value="${p.id}">${escapeHtml(p.title)}</option>`)
                .join("")}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mc-stage">初期ステージ</label>
              <select id="mc-stage" class="form-select">
                ${Object.entries(STAGE_META)
                  .map(([k, v]) => `<option value="${k}">${v.label}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="mc-applied">応募日</label>
              <input type="date" id="mc-applied" class="form-input" value="${new Date().toISOString().slice(0, 10)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mc-next">次回アクション</label>
            <input type="text" id="mc-next" class="form-input" placeholder="例：書類確認依頼・一次面接日程調整" />
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">登録する</button>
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

    document.getElementById("cand-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("mc-name").value.trim()
      if (!name) return
      const cand = {
        id: `hr-${Date.now()}`,
        name,
        positionId: document.getElementById("mc-pos").value || "",
        channel: document.getElementById("mc-channel").value.trim() || "自社採用サイト",
        stage: document.getElementById("mc-stage").value,
        appliedAt:
          document.getElementById("mc-applied").value || new Date().toISOString().slice(0, 10),
        offerAt: "",
        nextAction: document.getElementById("mc-next").value.trim(),
        feedbacks: [],
      }
      state.candidates.unshift(cand)
      state.selectedCandidateId = cand.id
      persistState()
      closeModal()
      renderAll()
      showToast(`${cand.name}さんのカルテを登録しました`)
    })
  }

  function openPositionModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">新しい求人ポジションを追加</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="pos-modal-form">
          <div class="form-group">
            <label class="form-label" for="mp-title">ポジション名</label>
            <input type="text" id="mp-title" class="form-input" placeholder="例：データアナリスト" required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mp-dept">配属部門</label>
              <input type="text" id="mp-dept" class="form-input" placeholder="例：経営企画部" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="mp-hm">採用責任者</label>
              <input type="text" id="mp-hm" class="form-input" placeholder="例：企画部長・山田" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="mp-target">採用目標人数</label>
              <input type="number" id="mp-target" class="form-input" min="1" value="1" />
            </div>
            <div class="form-group">
              <label class="form-label" for="mp-prio">優先度</label>
              <select id="mp-prio" class="form-select">
                <option value="高">高</option>
                <option value="中" selected>中</option>
                <option value="低">低</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="mp-salary">想定年収レンジ</label>
            <input type="text" id="mp-salary" class="form-input" placeholder="例：550万〜750万円" />
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">追加する</button>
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

    document.getElementById("pos-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = document.getElementById("mp-title").value.trim()
      if (!title) return
      state.positions.unshift({
        id: `pos-${Date.now()}`,
        title,
        department: document.getElementById("mp-dept").value.trim() || "全社",
        hiringManager: document.getElementById("mp-hm").value.trim() || "人事部",
        targetCount: Math.max(1, Number(document.getElementById("mp-target").value) || 1),
        salaryRange: document.getElementById("mp-salary").value.trim() || "応相談",
        priority: document.getElementById("mp-prio").value,
        status: "募集中",
      })
      persistState()
      closeModal()
      renderAll()
      showToast(`ポジション「${title}」を追加しました`)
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
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）が使われます。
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
            候補者カルテ一覧・求人ポジション一覧をExcel対応のUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-cand-csv">候補者カルテCSVを出力</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-pos-csv">ポジション一覧CSVを出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            候補者カルテ・フィードバック履歴・求人ポジションをまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプル候補者6件・ポジション6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`

    document.getElementById("btn-export-cand-csv").addEventListener("click", () => {
      const headers = [
        "候補者ID",
        "氏名",
        "ポジション",
        "応募経路",
        "ステージ",
        "応募日",
        "内定日",
        "リードタイム(日)",
        "次回アクション",
        "FB件数",
      ]
      const rows = state.candidates.map((c) => [
        c.id,
        c.name,
        getPositionTitle(c.positionId),
        c.channel,
        (STAGE_META[c.stage] && STAGE_META[c.stage].label) || c.stage,
        c.appliedAt,
        c.offerAt || "",
        calcLeadTimeDays(c.appliedAt, c.offerAt) ?? "",
        c.nextAction,
        (c.feedbacks || []).length,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`hrmos-saiyo-candidates-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("候補者カルテCSVをダウンロードしました")
    })

    document.getElementById("btn-export-pos-csv").addEventListener("click", () => {
      const headers = [
        "ポジションID",
        "ポジション名",
        "部門",
        "採用責任者",
        "目標人数",
        "想定年収",
        "優先度",
        "ステータス",
      ]
      const rows = state.positions.map((p) => [
        p.id,
        p.title,
        p.department,
        p.hiringManager,
        p.targetCount,
        p.salaryRange,
        p.priority,
        p.status,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`hrmos-saiyo-positions-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("ポジション一覧CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `hrmos-saiyo-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.candidates)) {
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
      if (!window.confirm("現在のデータをサンプル候補者6件・ポジション6件で上書き復元しますか？"))
        return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全候補者・ポジションデータを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.candidates = []
      state.positions = []
      state.selectedCandidateId = null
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
    if (tabName === "candidates") renderCandidatesTab()
    if (tabName === "positions") renderPositionsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderDashboardTab()
    renderCandidatesTab()
    renderPositionsTab()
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
