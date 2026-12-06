;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_jobcan_saiyo_daitai_v1"
  const FS_DB_NAME = "jobcan-saiyo-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "jobcan-saiyo-daitai-data.json"

  const STAGES = [
    { key: "applied", label: "応募・書類", colClass: "applied" },
    { key: "interview1", label: "一次面接", colClass: "interview1" },
    { key: "final", label: "最終面接", colClass: "final" },
    { key: "offer", label: "内定", colClass: "offer" },
  ]

  const MEDIA_LIST = [
    "Indeed",
    "doda",
    "リクナビNEXT",
    "自社採用サイト",
    "リファラル紹介",
    "人材紹介エージェント",
  ]

  function createSampleCandidates() {
    return [
      {
        id: "jc-1",
        name: "山本 拓也",
        position: "法人営業（アカウントエグゼクティブ）",
        media: "doda",
        stage: "offer",
        appliedAt: "2026-11-12",
        interviewer: "営業部長・佐藤",
        decision: "A",
        scores: { skill: 5, culture: 4, communication: 5, motivation: 5 },
        comment:
          "大手SIerでの提案営業6年。数字へのコミットメントが高く、最終面接でも即戦力として満場一致で内定。",
      },
      {
        id: "jc-2",
        name: "森田 彩花",
        position: "バックオフィス・経理リーダー候補",
        media: "リクナビNEXT",
        stage: "final",
        appliedAt: "2026-11-19",
        interviewer: "管理部長・鈴木",
        decision: "A",
        scores: { skill: 4, culture: 5, communication: 4, motivation: 4 },
        comment:
          "月次決算・請求管理・freee運用経験あり。一次面接の印象が非常に良く、役員最終面接へ進行。",
      },
      {
        id: "jc-3",
        name: "藤本 健司",
        position: "Webエンジニア（TypeScript / Node.js）",
        media: "自社採用サイト",
        stage: "interview1",
        appliedAt: "2026-11-28",
        interviewer: "CTO・高橋",
        decision: "B",
        scores: { skill: 4, culture: 4, communication: 3, motivation: 4 },
        comment:
          "技術課題のコード品質が良好。一次面接でアーキテクチャ設計の経験をさらに深掘り予定。",
      },
      {
        id: "jc-4",
        name: "岡田 真央",
        position: "カスタマーサクセス",
        media: "Indeed",
        stage: "interview1",
        appliedAt: "2026-12-01",
        interviewer: "CS責任者・田中",
        decision: "B",
        scores: { skill: 3, culture: 5, communication: 5, motivation: 4 },
        comment:
          "IT業界は未経験だが、法人コールセンターSVとしての顧客対応力が抜群。ポテンシャル採用枠で評価。",
      },
      {
        id: "jc-5",
        name: "清水 亮太",
        position: "法人営業（アカウントエグゼクティブ）",
        media: "リファラル紹介",
        stage: "applied",
        appliedAt: "2026-12-04",
        interviewer: "人事・伊藤",
        decision: "A",
        scores: { skill: 4, culture: 5, communication: 4, motivation: 5 },
        comment: "営業部メンバーの元同僚からの紹介。カジュアル面談済で志望度高く、書類通過確定。",
      },
      {
        id: "jc-6",
        name: "松本 奈々",
        position: "Webマーケター（広告・SNS運用）",
        media: "人材紹介エージェント",
        stage: "applied",
        appliedAt: "2026-12-05",
        interviewer: "マーケ責任者・中村",
        decision: "B",
        scores: { skill: 4, culture: 3, communication: 4, motivation: 3 },
        comment:
          "広告代理店でBtoBリード獲得を3年担当。事業会社でのキャリア形成意欲を一次面接で確認予定。",
      },
    ]
  }

  function createDefaultState() {
    const sample = createSampleCandidates()
    return {
      activeTab: "pipeline",
      candidates: sample,
      selectedCandidateId: sample[0].id,
      pipelineFilter: {
        query: "",
        media: "all",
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
        candidates: Array.isArray(parsed.candidates) ? parsed.candidates : base.candidates,
        pipelineFilter: { ...base.pipelineFilter, ...(parsed.pipelineFilter || {}) },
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

  function avgScore(scores) {
    const s = scores || { skill: 3, culture: 3, communication: 3, motivation: 3 }
    const sum =
      (Number(s.skill) || 0) +
      (Number(s.culture) || 0) +
      (Number(s.communication) || 0) +
      (Number(s.motivation) || 0)
    return (sum / 4).toFixed(1)
  }

  function decisionBadgeClass(dec) {
    if (dec === "A") return "badge-success"
    if (dec === "B") return "badge-primary"
    if (dec === "C") return "badge-warning"
    return "badge-danger"
  }

  function stageLabel(key) {
    const st = STAGES.find((s) => s.key === key)
    return st ? st.label : key
  }

  function nextStage(key) {
    const idx = STAGES.findIndex((s) => s.key === key)
    if (idx === -1 || idx >= STAGES.length - 1) return null
    return STAGES[idx + 1]
  }

  function prevStage(key) {
    const idx = STAGES.findIndex((s) => s.key === key)
    if (idx <= 0) return null
    return STAGES[idx - 1]
  }

  // Tab 1: Pipeline
  function renderPipelineTab() {
    const panel = document.getElementById("tab-pipeline")
    const total = state.candidates.length
    const interviewOrLater = state.candidates.filter((c) => c.stage !== "applied").length
    const finalOrLater = state.candidates.filter(
      (c) => c.stage === "final" || c.stage === "offer",
    ).length
    const offerCount = state.candidates.filter((c) => c.stage === "offer").length

    const q = state.pipelineFilter.query.trim().toLowerCase()
    const filtered = state.candidates.filter((c) => {
      if (state.pipelineFilter.media !== "all" && c.media !== state.pipelineFilter.media)
        return false
      if (!q) return true
      return `${c.name} ${c.position} ${c.media} ${c.interviewer}`.toLowerCase().includes(q)
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">全候補者数</div>
          <div class="kpi-value primary">${total}名</div>
          <div class="kpi-sub">選考パイプライン合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">一次面接以降</div>
          <div class="kpi-value">${interviewOrLater}名</div>
          <div class="kpi-sub">書類通過率 ${total ? Math.round((interviewOrLater / total) * 100) : 0}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">最終面接以降</div>
          <div class="kpi-value accent">${finalOrLater}名</div>
          <div class="kpi-sub">一次通過率 ${interviewOrLater ? Math.round((finalOrLater / interviewOrLater) * 100) : 0}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">内定獲得</div>
          <div class="kpi-value success">${offerCount}名</div>
          <div class="kpi-sub">内定率 ${total ? Math.round((offerCount / total) * 100) : 0}%</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">選考パイプライン（応募 → 一次 → 最終 → 内定）</h2>
            <p class="card-subtitle">候補者カードのボタンで選考フェーズをワンクリック移動できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-candidate">＋ 候補者を登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="pipe-search" class="form-input" value="${escapeHtml(state.pipelineFilter.query)}" placeholder="候補者名・募集職種・面接官で検索..." />
          <select id="pipe-media-filter" class="form-select">
            <option value="all">すべての求人媒体</option>
            ${MEDIA_LIST.map(
              (m) =>
                `<option value="${m}" ${state.pipelineFilter.media === m ? "selected" : ""}>${m}</option>`,
            ).join("")}
          </select>
        </div>

        <div class="pipeline-grid">
          ${STAGES.map((st) => {
            const list = filtered.filter((c) => c.stage === st.key)
            return `
              <div class="pipeline-col">
                <div class="pipeline-col-header ${st.colClass}">
                  <span>${st.label}</span>
                  <span class="badge badge-muted">${list.length}名</span>
                </div>
                <div class="pipeline-cards">
                  ${
                    list.length === 0
                      ? `<div class="empty-state">該当候補者なし</div>`
                      : list
                          .map((c) => {
                            const nxt = nextStage(c.stage)
                            const prv = prevStage(c.stage)
                            return `
                              <article class="cand-card">
                                <div class="cand-score-row">
                                  <span class="badge ${decisionBadgeClass(c.decision)}">判定 ${escapeHtml(c.decision)}</span>
                                  <span class="badge badge-primary">${escapeHtml(c.media)}</span>
                                </div>
                                <h3 class="cand-name">${escapeHtml(c.name)}</h3>
                                <div class="cand-meta">${escapeHtml(c.position)}</div>
                                <div class="cand-meta">評価平均: <strong>${avgScore(c.scores)} / 5.0</strong> ・ 担当: ${escapeHtml(c.interviewer)}</div>
                                <div class="btn-row" style="margin-top:4px;">
                                  ${
                                    prv
                                      ? `<button type="button" class="btn btn-sm" data-pipe="prev" data-id="${c.id}">← 戻す</button>`
                                      : ""
                                  }
                                  ${
                                    nxt
                                      ? `<button type="button" class="btn btn-primary btn-sm" data-pipe="next" data-id="${c.id}">${nxt.label}へ →</button>`
                                      : ""
                                  }
                                  <button type="button" class="btn btn-sm" data-pipe="eval" data-id="${c.id}">評価シート</button>
                                </div>
                              </article>
                            `
                          })
                          .join("")
                  }
                </div>
              </div>
            `
          }).join("")}
        </div>
      </div>
    `

    document
      .getElementById("btn-new-candidate")
      .addEventListener("click", () => openCandidateModal())
    document.getElementById("pipe-search").addEventListener("input", (e) => {
      state.pipelineFilter.query = e.target.value
      renderPipelineTab()
    })
    document.getElementById("pipe-media-filter").addEventListener("change", (e) => {
      state.pipelineFilter.media = e.target.value
      renderPipelineTab()
    })

    panel.querySelectorAll("[data-pipe]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        const action = btn.getAttribute("data-pipe")
        const cand = state.candidates.find((c) => c.id === id)
        if (!cand) return
        if (action === "next") {
          const nxt = nextStage(cand.stage)
          if (!nxt) return
          cand.stage = nxt.key
          persistState()
          renderPipelineTab()
          showToast(`${cand.name}さんを「${nxt.label}」へ移動しました`)
        } else if (action === "prev") {
          const prv = prevStage(cand.stage)
          if (!prv) return
          cand.stage = prv.key
          persistState()
          renderPipelineTab()
          showToast(`${cand.name}さんを「${prv.label}」へ戻しました`)
        } else if (action === "eval") {
          state.selectedCandidateId = id
          switchTab("evaluation")
        }
      })
    })
  }

  // Tab 2: Candidate Registration & Interview Evaluation Sheet
  function renderEvaluationTab() {
    const panel = document.getElementById("tab-evaluation")
    const selected =
      state.candidates.find((c) => c.id === state.selectedCandidateId) ||
      state.candidates[0] ||
      null
    if (selected) {
      state.selectedCandidateId = selected.id
    }

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">候補者一覧</h2>
              <p class="card-subtitle">クリックすると右側の面接評価シートを開きます。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-eval-add">＋ 候補者追加</button>
          </div>
          ${
            state.candidates.length === 0
              ? `<div class="empty-state">候補者が登録されていません。右上のボタンから追加してください。</div>`
              : `<div class="select-list">
                  ${state.candidates
                    .map(
                      (c) => `
                      <button type="button" class="select-item ${selected && selected.id === c.id ? "active" : ""}" data-select-id="${c.id}">
                        <div class="cand-score-row">
                          <strong>${escapeHtml(c.name)}</strong>
                          <span class="badge ${decisionBadgeClass(c.decision)}">判定 ${escapeHtml(c.decision)}</span>
                        </div>
                        <div class="cand-meta" style="margin-top:3px;">${escapeHtml(c.position)}</div>
                        <div class="cand-meta">${stageLabel(c.stage)} ／ ${escapeHtml(c.media)} ／ 平均 ${avgScore(c.scores)}点</div>
                      </button>
                    `,
                    )
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          ${
            !selected
              ? `<div class="empty-state">評価する候補者を選択してください。</div>`
              : `
                <div class="card-header">
                  <div>
                    <h2 class="card-title">面接評価シート：${escapeHtml(selected.name)}</h2>
                    <p class="card-subtitle">${escapeHtml(selected.position)}（応募日: ${escapeHtml(selected.appliedAt)}）</p>
                  </div>
                  <button type="button" class="btn btn-danger btn-sm" id="btn-delete-cand">この候補者を削除</button>
                </div>

                <form id="eval-form">
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="ev-stage">現在の選考ステージ</label>
                      <select id="ev-stage" class="form-select">
                        ${STAGES.map(
                          (s) =>
                            `<option value="${s.key}" ${selected.stage === s.key ? "selected" : ""}>${s.label}</option>`,
                        ).join("")}
                      </select>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="ev-decision">総合判定</label>
                      <select id="ev-decision" class="form-select">
                        ${["A", "B", "C", "D"]
                          .map(
                            (d) =>
                              `<option value="${d}" ${selected.decision === d ? "selected" : ""}>${d}判定</option>`,
                          )
                          .join("")}
                      </select>
                    </div>
                  </div>

                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="ev-media">応募媒体</label>
                      <select id="ev-media" class="form-select">
                        ${MEDIA_LIST.map(
                          (m) =>
                            `<option value="${m}" ${selected.media === m ? "selected" : ""}>${m}</option>`,
                        ).join("")}
                      </select>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="ev-interviewer">担当面接官</label>
                      <input type="text" id="ev-interviewer" class="form-input" value="${escapeHtml(selected.interviewer)}" />
                    </div>
                  </div>

                  <div class="score-grid">
                    <div class="score-box">
                      <label for="sc-skill"><span>スキル・実務適合</span><span id="val-skill">${selected.scores.skill} / 5</span></label>
                      <input type="range" id="sc-skill" min="1" max="5" step="1" value="${selected.scores.skill}" />
                    </div>
                    <div class="score-box">
                      <label for="sc-culture"><span>カルチャー適合</span><span id="val-culture">${selected.scores.culture} / 5</span></label>
                      <input type="range" id="sc-culture" min="1" max="5" step="1" value="${selected.scores.culture}" />
                    </div>
                    <div class="score-box">
                      <label for="sc-comm"><span>コミュニケーション</span><span id="val-comm">${selected.scores.communication} / 5</span></label>
                      <input type="range" id="sc-comm" min="1" max="5" step="1" value="${selected.scores.communication}" />
                    </div>
                    <div class="score-box">
                      <label for="sc-motiv"><span>志望度・意欲</span><span id="val-motiv">${selected.scores.motivation} / 5</span></label>
                      <input type="range" id="sc-motiv" min="1" max="5" step="1" value="${selected.scores.motivation}" />
                    </div>
                  </div>

                  <div class="form-group">
                    <label class="form-label" for="ev-comment">面接官フィードバック・所見</label>
                    <textarea id="ev-comment" class="form-textarea">${escapeHtml(selected.comment)}</textarea>
                  </div>

                  <div class="btn-row" style="justify-content:flex-end;">
                    <button type="submit" class="btn btn-primary">評価シートを保存する</button>
                  </div>
                </form>
              `
          }
        </div>
      </div>
    `

    document.getElementById("btn-eval-add").addEventListener("click", () => openCandidateModal())

    panel.querySelectorAll("[data-select-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCandidateId = btn.getAttribute("data-select-id")
        renderEvaluationTab()
      })
    })

    if (!selected) return

    const syncSlider = (inputId, labelId) => {
      const el = document.getElementById(inputId)
      const lb = document.getElementById(labelId)
      el.addEventListener("input", () => {
        lb.textContent = `${el.value} / 5`
      })
    }
    syncSlider("sc-skill", "val-skill")
    syncSlider("sc-culture", "val-culture")
    syncSlider("sc-comm", "val-comm")
    syncSlider("sc-motiv", "val-motiv")

    document.getElementById("eval-form").addEventListener("submit", (e) => {
      e.preventDefault()
      selected.stage = document.getElementById("ev-stage").value
      selected.decision = document.getElementById("ev-decision").value
      selected.media = document.getElementById("ev-media").value
      selected.interviewer = document.getElementById("ev-interviewer").value.trim()
      selected.scores = {
        skill: Number(document.getElementById("sc-skill").value) || 3,
        culture: Number(document.getElementById("sc-culture").value) || 3,
        communication: Number(document.getElementById("sc-comm").value) || 3,
        motivation: Number(document.getElementById("sc-motiv").value) || 3,
      }
      selected.comment = document.getElementById("ev-comment").value.trim()
      persistState()
      renderEvaluationTab()
      showToast(`${selected.name}さんの面接評価シートを保存しました`)
    })

    document.getElementById("btn-delete-cand").addEventListener("click", () => {
      if (!window.confirm(`${selected.name}さんの候補者データを削除しますか？`)) return
      state.candidates = state.candidates.filter((c) => c.id !== selected.id)
      state.selectedCandidateId = state.candidates[0] ? state.candidates[0].id : null
      persistState()
      renderEvaluationTab()
      showToast("候補者データを削除しました")
    })
  }

  function openCandidateModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">新しい候補者を登録</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="cand-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-name">候補者氏名</label>
              <input type="text" id="m-name" class="form-input" placeholder="例：山田 太郎" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-media">求人媒体</label>
              <select id="m-media" class="form-select">
                ${MEDIA_LIST.map((m) => `<option value="${m}">${m}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-pos">応募ポジション</label>
            <input type="text" id="m-pos" class="form-input" placeholder="例：法人営業（アカウントエグゼクティブ）" required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="m-stage">初期ステージ</label>
              <select id="m-stage" class="form-select">
                ${STAGES.map((s) => `<option value="${s.key}">${s.label}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-interviewer">担当面接官</label>
              <input type="text" id="m-interviewer" class="form-input" placeholder="例：人事・伊藤" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-comment">初期メモ</label>
            <textarea id="m-comment" class="form-textarea" placeholder="経歴要約や面接で確認したいポイント"></textarea>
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
      const name = document.getElementById("m-name").value.trim()
      if (!name) return
      const newCand = {
        id: `jc-${Date.now()}`,
        name,
        position: document.getElementById("m-pos").value.trim() || "一般職",
        media: document.getElementById("m-media").value,
        stage: document.getElementById("m-stage").value,
        appliedAt: new Date().toISOString().slice(0, 10),
        interviewer: document.getElementById("m-interviewer").value.trim() || "人事担当",
        decision: "B",
        scores: { skill: 3, culture: 3, communication: 3, motivation: 3 },
        comment: document.getElementById("m-comment").value.trim(),
      }
      state.candidates.unshift(newCand)
      state.selectedCandidateId = newCand.id
      persistState()
      closeModal()
      renderAll()
      showToast(`${newCand.name}さんを登録しました`)
    })
  }

  // Tab 3: Media & Funnel Analytics
  function renderAnalyticsTab() {
    const panel = document.getElementById("tab-analytics")
    const total = state.candidates.length
    const s1 = state.candidates.filter((c) => c.stage !== "applied").length
    const s2 = state.candidates.filter((c) => c.stage === "final" || c.stage === "offer").length
    const s3 = state.candidates.filter((c) => c.stage === "offer").length

    const funnel = [
      { label: "応募・書類受付", count: total, pct: total ? 100 : 0, cls: "" },
      {
        label: "一次面接到達",
        count: s1,
        pct: total ? Math.round((s1 / total) * 100) : 0,
        cls: "accent",
      },
      {
        label: "最終面接到達",
        count: s2,
        pct: total ? Math.round((s2 / total) * 100) : 0,
        cls: "accent",
      },
      {
        label: "内定獲得",
        count: s3,
        pct: total ? Math.round((s3 / total) * 100) : 0,
        cls: "success",
      },
    ]

    const mediaStats = MEDIA_LIST.map((m) => {
      const list = state.candidates.filter((c) => c.media === m)
      const passedDoc = list.filter((c) => c.stage !== "applied").length
      const offers = list.filter((c) => c.stage === "offer").length
      const avg =
        list.length > 0
          ? (list.reduce((acc, c) => acc + Number(avgScore(c.scores)), 0) / list.length).toFixed(1)
          : "-"
      return {
        media: m,
        count: list.length,
        passedDoc,
        passRate: list.length ? `${Math.round((passedDoc / list.length) * 100)}%` : "-",
        offers,
        avgScore: avg,
      }
    })

    panel.innerHTML = `
      <div class="card">
        <h2 class="card-title">選考ファネル歩留まり集計</h2>
        <p class="card-subtitle">現在の登録候補者データから、各ステップの到達率をリアルタイム算出しています。</p>
        <div class="bar-chart" style="margin-top:14px;">
          ${funnel
            .map(
              (f) => `
              <div class="bar-row">
                <div class="bar-row-label">
                  <span>${f.label}</span>
                  <span>${f.count}名（${f.pct}%）</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill ${f.cls}" style="width:${Math.max(f.count > 0 ? 4 : 0, f.pct)}%"></div>
                </div>
              </div>
            `,
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">求人媒体別 応募・通過率・評価スコア集計</h2>
        <p class="card-subtitle">どの媒体から評価の高い候補者が集まっているかを一目で比較できます。</p>
        <div class="table-scroll" style="margin-top:12px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>求人媒体</th>
                <th>応募数</th>
                <th>一次面接到達</th>
                <th>書類通過率</th>
                <th>内定数</th>
                <th>平均評価点</th>
              </tr>
            </thead>
            <tbody>
              ${mediaStats
                .map(
                  (row) => `
                  <tr>
                    <td><strong>${escapeHtml(row.media)}</strong></td>
                    <td>${row.count}名</td>
                    <td>${row.passedDoc}名</td>
                    <td>${row.passRate}</td>
                    <td>${row.offers}名</td>
                    <td>${row.avgScore}</td>
                  </tr>
                `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `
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
            候補者・選考ステージ・面接評価スコアの全件をExcel対応のUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">候補者・評価CSVを出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            候補者リストと面接評価シートの内容をまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプル候補者6件を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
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
        "候補者ID",
        "氏名",
        "募集ポジション",
        "求人媒体",
        "選考ステージ",
        "応募日",
        "担当面接官",
        "総合判定",
        "スキル",
        "カルチャー",
        "コミュニケーション",
        "志望度",
        "平均点",
        "評価コメント",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.candidates.map((c) => [
        c.id,
        c.name,
        c.position,
        c.media,
        stageLabel(c.stage),
        c.appliedAt,
        c.interviewer,
        c.decision,
        c.scores.skill,
        c.scores.culture,
        c.scores.communication,
        c.scores.motivation,
        avgScore(c.scores),
        c.comment,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`jobcan-saiyo-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("CSVファイルをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `jobcan-saiyo-daitai-backup-${stamp}.json`,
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
      if (!window.confirm("現在の候補者データをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全候補者データを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.candidates = []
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
    if (tabName === "pipeline") renderPipelineTab()
    if (tabName === "evaluation") renderEvaluationTab()
    if (tabName === "analytics") renderAnalyticsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderPipelineTab()
    renderEvaluationTab()
    renderAnalyticsTab()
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
