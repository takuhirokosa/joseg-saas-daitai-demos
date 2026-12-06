;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_talentpalette_daitai_v1"
  const FS_DB_NAME = "talentpalette-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "talentpalette-daitai-data.json"

  const DEPARTMENTS = [
    "営業部",
    "開発部",
    "マーケティング部",
    "カスタマーサクセス部",
    "コーポレート部",
  ]

  const RISK_META = {
    low: { label: "リスク低", badgeClass: "badge-success" },
    medium: { label: "要注意（中）", badgeClass: "badge-warning" },
    high: { label: "要フォロー（高）", badgeClass: "badge-danger" },
  }

  function createSampleEmployees() {
    return [
      {
        id: "emp-1",
        name: "佐藤 健一",
        department: "営業部",
        plannedDept: "営業部",
        role: "エンタープライズ営業リーダー",
        joinYear: 2021,
        grade: "S",
        risk: "low",
        riskMemo: "モチベーション良好。来期マネージャー登用候補として本人とも合意形成済。",
        skills: [
          { name: "法人提案営業", level: 5 },
          { name: "商談設計", level: 5 },
          { name: "チームマネジメント", level: 4 },
        ],
        oneOnOnes: [
          {
            date: "2026-11-28",
            mood: "好調",
            memo: "大型案件2社を受注。後輩2名の商談同行体制を仕組み化したいとの提案あり。",
          },
        ],
      },
      {
        id: "emp-2",
        name: "高橋 美穂",
        department: "開発部",
        plannedDept: "開発部",
        role: "シニアフロントエンドエンジニア",
        joinYear: 2022,
        grade: "A",
        risk: "medium",
        riskMemo:
          "仕様変更の割り込みが続いて疲労感あり。12月は技術的負債解消スプリントを優先配置予定。",
        skills: [
          { name: "TypeScript", level: 5 },
          { name: "React / Next.js", level: 5 },
          { name: "UI設計", level: 4 },
        ],
        oneOnOnes: [
          {
            date: "2026-12-02",
            mood: "やや疲れ",
            memo: "デザインシステム刷新に集中できる時間を確保してほしいと要望。PMと調整中。",
          },
        ],
      },
      {
        id: "emp-3",
        name: "鈴木 大樹",
        department: "マーケティング部",
        plannedDept: "営業部",
        role: "デジタルマーケティング担当",
        joinYear: 2023,
        grade: "A",
        risk: "low",
        riskMemo: "インサイドセールス立ち上げへの兼務異動を希望。営業部との橋渡し役として最適。",
        skills: [
          { name: "SEO / コンテンツ", level: 4 },
          { name: "Web広告運用", level: 4 },
          { name: "GA4データ分析", level: 4 },
        ],
        oneOnOnes: [
          {
            date: "2026-11-25",
            mood: "好調",
            memo: "ウェビナー経由の商談化率が前月比130%へ改善。来期は営業現場も経験したい。",
          },
        ],
      },
      {
        id: "emp-4",
        name: "田中 梨花",
        department: "カスタマーサクセス部",
        plannedDept: "カスタマーサクセス部",
        role: "オンボーディング担当",
        joinYear: 2024,
        grade: "B",
        risk: "high",
        riskMemo:
          "担当社数が上限超過（38社）。12月中に8社を他メンバーへ再配分し業務負荷を軽減する必要あり。",
        skills: [
          { name: "顧客折衝", level: 4 },
          { name: "業務マニュアル作成", level: 4 },
          { name: "SQL基礎", level: 2 },
        ],
        oneOnOnes: [
          {
            date: "2026-12-03",
            mood: "要注意",
            memo: "残業が月35時間を超えておりキャリア不安を吐露。部長面談を12/08に設定済。",
          },
        ],
      },
      {
        id: "emp-5",
        name: "伊藤 隆史",
        department: "開発部",
        plannedDept: "開発部",
        role: "バックエンド＆インフラエンジニア",
        joinYear: 2020,
        grade: "S",
        risk: "low",
        riskMemo: "技術顧問的ポジションで安定稼働。若手エンジニアのコードレビュー育成にも貢献。",
        skills: [
          { name: "Go / Node.js", level: 5 },
          { name: "AWS / Terraform", level: 5 },
          { name: "DB設計", level: 5 },
        ],
        oneOnOnes: [
          {
            date: "2026-11-20",
            mood: "好調",
            memo: "AI活用によるCI高速化プロジェクトを主導。次期アーキテクチャ方針も合意済。",
          },
        ],
      },
      {
        id: "emp-6",
        name: "中村 恵子",
        department: "コーポレート部",
        plannedDept: "コーポレート部",
        role: "労務・採用オペレーション担当",
        joinYear: 2022,
        grade: "A",
        risk: "medium",
        riskMemo: "年末調整と中途採用繁忙期が重複。業務自動化ツール導入で定型作業を削減予定。",
        skills: [
          { name: "給与計算・労務", level: 5 },
          { name: "採用日程調整", level: 4 },
          { name: "GAS / スプレッドシート", level: 3 },
        ],
        oneOnOnes: [
          {
            date: "2026-12-01",
            mood: "普通",
            memo: "勤怠集計のGAS自動化に興味あり。外部研修の受講費補助を申請予定。",
          },
        ],
      },
    ]
  }

  function createDefaultState() {
    const sample = createSampleEmployees()
    return {
      activeTab: "directory",
      employees: sample,
      selectedEmployeeId: sample[0].id,
      filter: {
        query: "",
        department: "all",
        grade: "all",
        risk: "all",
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
        employees: Array.isArray(parsed.employees) ? parsed.employees : base.employees,
        filter: { ...base.filter, ...(parsed.filter || {}) },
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
          if (parsed && Array.isArray(parsed.employees)) {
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

  function gradeBadgeClass(grade) {
    if (grade === "S") return "badge-primary"
    if (grade === "A") return "badge-success"
    if (grade === "B") return "badge-warning"
    return "badge-muted"
  }

  // Tab 1: Talent Directory & Skill Search
  function renderDirectoryTab() {
    const panel = document.getElementById("tab-directory")
    const total = state.employees.length
    const highPerf = state.employees.filter((e) => e.grade === "S" || e.grade === "A").length
    const highRisk = state.employees.filter((e) => e.risk === "high" || e.risk === "medium").length
    const has1on1 = state.employees.filter((e) => (e.oneOnOnes || []).length > 0).length

    const q = state.filter.query.trim().toLowerCase()
    const filtered = state.employees.filter((e) => {
      if (state.filter.department !== "all" && e.department !== state.filter.department)
        return false
      if (state.filter.grade !== "all" && e.grade !== state.filter.grade) return false
      if (state.filter.risk !== "all" && e.risk !== state.filter.risk) return false
      if (!q) return true
      const skillsText = (e.skills || []).map((s) => s.name).join(" ")
      return `${e.name} ${e.department} ${e.role} ${skillsText}`.toLowerCase().includes(q)
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">登録社員数</div>
          <div class="kpi-value primary">${total}名</div>
          <div class="kpi-sub">全部署合計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">高評価（S・Aランク）</div>
          <div class="kpi-value success">${highPerf}名</div>
          <div class="kpi-sub">全体の ${total ? Math.round((highPerf / total) * 100) : 0}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">離職リスク要注意・高</div>
          <div class="kpi-value danger">${highRisk}名</div>
          <div class="kpi-sub">フォロー対象</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">1on1記録あり</div>
          <div class="kpi-value">${has1on1}名</div>
          <div class="kpi-sub">面談ログ登録済</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">社員タレント一覧＆スキル検索</h2>
            <p class="card-subtitle">保有スキル・部署・評価ランク・離職リスクで社内人材を瞬時に検索できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-emp">＋ 社員を登録</button>
        </div>

        <div class="filter-bar">
          <input type="text" id="emp-search" class="form-input" value="${escapeHtml(state.filter.query)}" placeholder="氏名・スキル名（例: TypeScript, 営業, GAS）で検索..." />
          <select id="emp-dept-filter" class="form-select">
            <option value="all">すべての部署</option>
            ${DEPARTMENTS.map(
              (d) =>
                `<option value="${d}" ${state.filter.department === d ? "selected" : ""}>${d}</option>`,
            ).join("")}
          </select>
          <select id="emp-grade-filter" class="form-select">
            <option value="all">すべての評価</option>
            ${["S", "A", "B", "C"]
              .map(
                (g) =>
                  `<option value="${g}" ${state.filter.grade === g ? "selected" : ""}>評価 ${g}</option>`,
              )
              .join("")}
          </select>
          <select id="emp-risk-filter" class="form-select">
            <option value="all">離職リスクすべて</option>
            <option value="high" ${state.filter.risk === "high" ? "selected" : ""}>要フォロー（高）</option>
            <option value="medium" ${state.filter.risk === "medium" ? "selected" : ""}>要注意（中）</option>
            <option value="low" ${state.filter.risk === "low" ? "selected" : ""}>リスク低</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">条件に一致する社員が見つかりません。</div>`
            : `<div class="emp-grid">
                ${filtered
                  .map((e) => {
                    const rm = RISK_META[e.risk] || RISK_META.low
                    return `
                      <article class="emp-card">
                        <div class="emp-top">
                          <div>
                            <h3 class="emp-name">${escapeHtml(e.name)}</h3>
                            <div class="emp-meta">${escapeHtml(e.department)} ／ ${escapeHtml(e.role)}（${escapeHtml(e.joinYear)}年入社）</div>
                          </div>
                          <div class="btn-row">
                            <span class="badge ${gradeBadgeClass(e.grade)}">評価 ${escapeHtml(e.grade)}</span>
                            <span class="badge ${rm.badgeClass}">${rm.label}</span>
                          </div>
                        </div>

                        <div class="skill-tags">
                          ${(e.skills || [])
                            .map(
                              (s) =>
                                `<span class="skill-pill">${escapeHtml(s.name)} Lv.${s.level}</span>`,
                            )
                            .join("")}
                        </div>

                        <div class="emp-meta">
                          最新1on1: ${
                            e.oneOnOnes && e.oneOnOnes[0]
                              ? `${escapeHtml(e.oneOnOnes[0].date)}（${escapeHtml(e.oneOnOnes[0].mood)}）`
                              : "未記録"
                          }
                        </div>

                        <div class="btn-row" style="justify-content:flex-end;margin-top:auto;">
                          <button type="button" class="btn btn-sm btn-primary" data-open-rec="${e.id}">スキル・1on1記録</button>
                          <button type="button" class="btn btn-sm" data-open-sim="${e.id}">配置・リスク確認</button>
                        </div>
                      </article>
                    `
                  })
                  .join("")}
              </div>`
        }
      </div>
    `

    document.getElementById("btn-add-emp").addEventListener("click", () => openEmployeeModal())
    document.getElementById("emp-search").addEventListener("input", (e) => {
      state.filter.query = e.target.value
      renderDirectoryTab()
    })
    document.getElementById("emp-dept-filter").addEventListener("change", (e) => {
      state.filter.department = e.target.value
      renderDirectoryTab()
    })
    document.getElementById("emp-grade-filter").addEventListener("change", (e) => {
      state.filter.grade = e.target.value
      renderDirectoryTab()
    })
    document.getElementById("emp-risk-filter").addEventListener("change", (e) => {
      state.filter.risk = e.target.value
      renderDirectoryTab()
    })

    panel.querySelectorAll("[data-open-rec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedEmployeeId = btn.getAttribute("data-open-rec")
        switchTab("records")
      })
    })
    panel.querySelectorAll("[data-open-sim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedEmployeeId = btn.getAttribute("data-open-sim")
        switchTab("simulation")
      })
    })
  }

  // Tab 2: Skills, Evaluation & 1on1 Records
  function renderRecordsTab() {
    const panel = document.getElementById("tab-records")
    const selected =
      state.employees.find((e) => e.id === state.selectedEmployeeId) || state.employees[0] || null
    if (selected) state.selectedEmployeeId = selected.id

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">社員を選択</h2>
              <p class="card-subtitle">選択した社員のスキル・評価・1on1記録を編集します。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-rec-add-emp">＋ 社員登録</button>
          </div>
          ${
            state.employees.length === 0
              ? `<div class="empty-state">社員が登録されていません。</div>`
              : `<div class="select-list">
                  ${state.employees
                    .map(
                      (e) => `
                      <button type="button" class="select-item ${selected && selected.id === e.id ? "active" : ""}" data-emp-id="${e.id}">
                        <div class="emp-top">
                          <strong>${escapeHtml(e.name)}</strong>
                          <span class="badge ${gradeBadgeClass(e.grade)}">評価 ${escapeHtml(e.grade)}</span>
                        </div>
                        <div class="emp-meta">${escapeHtml(e.department)} ／ ${escapeHtml(e.role)}</div>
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
              ? `<div class="empty-state">社員を選択してください。</div>`
              : `
                <div class="card-header">
                  <div>
                    <h2 class="card-title">${escapeHtml(selected.name)} のスキル・評価・1on1記録</h2>
                    <p class="card-subtitle">${escapeHtml(selected.department)} ／ ${escapeHtml(selected.role)}</p>
                  </div>
                  <button type="button" class="btn btn-danger btn-sm" id="btn-del-emp">社員を削除</button>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="r-grade">半期評価ランク</label>
                    <select id="r-grade" class="form-select">
                      ${["S", "A", "B", "C"]
                        .map(
                          (g) =>
                            `<option value="${g}" ${selected.grade === g ? "selected" : ""}>${g}ランク</option>`,
                        )
                        .join("")}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="r-role">役職・担当</label>
                    <input type="text" id="r-role" class="form-input" value="${escapeHtml(selected.role)}" />
                  </div>
                </div>
                <div class="btn-row" style="margin-bottom:16px;">
                  <button type="button" class="btn btn-primary btn-sm" id="btn-save-grade">評価・役職を保存</button>
                </div>

                <hr style="border:none;border-top:1px solid var(--border);margin:14px 0;" />

                <h3 class="card-title" style="font-size:0.95rem;margin-bottom:8px;">保有スキル一覧</h3>
                <div class="skill-tags" style="margin-bottom:10px;">
                  ${(selected.skills || [])
                    .map(
                      (s, idx) => `
                      <span class="skill-pill">
                        ${escapeHtml(s.name)} Lv.${s.level}
                        <button type="button" data-del-skill="${idx}" style="border:none;background:none;color:var(--danger);cursor:pointer;font-weight:700;margin-left:4px;">×</button>
                      </span>
                    `,
                    )
                    .join("")}
                </div>
                <form id="skill-add-form" class="form-row" style="align-items:end;margin-bottom:14px;">
                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" for="sk-name">追加スキル名</label>
                    <input type="text" id="sk-name" class="form-input" placeholder="例：プロジェクト管理" required />
                  </div>
                  <div style="display:flex;gap:8px;align-items:end;">
                    <div class="form-group" style="margin-bottom:0;flex:1;">
                      <label class="form-label" for="sk-lv">習熟度</label>
                      <select id="sk-lv" class="form-select">
                        <option value="5">Lv.5（指導可）</option>
                        <option value="4" selected>Lv.4（独走可）</option>
                        <option value="3">Lv.3（実務可）</option>
                        <option value="2">Lv.2（基礎）</option>
                        <option value="1">Lv.1（学習中）</option>
                      </select>
                    </div>
                    <button type="submit" class="btn btn-accent btn-sm">追加</button>
                  </div>
                </form>

                <hr style="border:none;border-top:1px solid var(--border);margin:14px 0;" />

                <h3 class="card-title" style="font-size:0.95rem;margin-bottom:8px;">1on1面談記録 (${(selected.oneOnOnes || []).length}件)</h3>
                <div class="log-list">
                  ${
                    (selected.oneOnOnes || []).length === 0
                      ? `<div class="empty-state">1on1記録がまだありません。</div>`
                      : selected.oneOnOnes
                          .map(
                            (log) => `
                            <div class="log-item">
                              <div class="log-head">
                                <strong>${escapeHtml(log.date)}</strong>
                                <span class="badge badge-primary">コンディション：${escapeHtml(log.mood)}</span>
                              </div>
                              <div>${escapeHtml(log.memo)}</div>
                            </div>
                          `,
                          )
                          .join("")
                  }
                </div>

                <form id="one-on-one-form" style="background:var(--surface-muted);padding:12px;border-radius:8px;border:1px solid var(--border);">
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="oo-date">面談日</label>
                      <input type="date" id="oo-date" class="form-input" value="${new Date().toISOString().slice(0, 10)}" required />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="oo-mood">コンディション</label>
                      <select id="oo-mood" class="form-select">
                        <option value="好調">好調</option>
                        <option value="普通">普通</option>
                        <option value="やや疲れ">やや疲れ</option>
                        <option value="要注意">要注意</option>
                      </select>
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="oo-memo">面談内容・ネクストアクション</label>
                    <textarea id="oo-memo" class="form-textarea" placeholder="業務の詰まり・キャリア希望・上司からのフォロー方針を記録" required></textarea>
                  </div>
                  <div class="btn-row" style="justify-content:flex-end;">
                    <button type="submit" class="btn btn-primary btn-sm">1on1記録を追記</button>
                  </div>
                </form>
              `
          }
        </div>
      </div>
    `

    document.getElementById("btn-rec-add-emp").addEventListener("click", () => openEmployeeModal())
    panel.querySelectorAll("[data-emp-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedEmployeeId = btn.getAttribute("data-emp-id")
        renderRecordsTab()
      })
    })

    if (!selected) return

    document.getElementById("btn-save-grade").addEventListener("click", () => {
      selected.grade = document.getElementById("r-grade").value
      selected.role = document.getElementById("r-role").value.trim() || selected.role
      persistState()
      renderAll()
      showToast(`${selected.name}さんの評価・役職を更新しました`)
    })

    document.getElementById("btn-del-emp").addEventListener("click", () => {
      if (!window.confirm(`${selected.name}さんの社員データを削除しますか？`)) return
      state.employees = state.employees.filter((e) => e.id !== selected.id)
      state.selectedEmployeeId = state.employees[0] ? state.employees[0].id : null
      persistState()
      renderAll()
      showToast("社員データを削除しました")
    })

    panel.querySelectorAll("[data-del-skill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-del-skill"))
        selected.skills.splice(idx, 1)
        persistState()
        renderRecordsTab()
        showToast("スキルを削除しました")
      })
    })

    document.getElementById("skill-add-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("sk-name").value.trim()
      if (!name) return
      selected.skills = selected.skills || []
      selected.skills.push({
        name,
        level: Number(document.getElementById("sk-lv").value) || 3,
      })
      persistState()
      renderRecordsTab()
      showToast(`スキル「${name}」を追加しました`)
    })

    document.getElementById("one-on-one-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const memo = document.getElementById("oo-memo").value.trim()
      if (!memo) return
      selected.oneOnOnes = selected.oneOnOnes || []
      selected.oneOnOnes.unshift({
        date: document.getElementById("oo-date").value || new Date().toISOString().slice(0, 10),
        mood: document.getElementById("oo-mood").value,
        memo,
      })
      persistState()
      renderRecordsTab()
      showToast("1on1面談記録を追記しました")
    })
  }

  // Tab 3: Placement Simulation & Attrition Risk Memo
  function renderSimulationTab() {
    const panel = document.getElementById("tab-simulation")
    const movingCount = state.employees.filter((e) => e.plannedDept !== e.department).length

    panel.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">異動・配置シミュレーション（異動案 ${movingCount}名）</h2>
            <p class="card-subtitle">各社員の「次期配置案」を変更すると部署別体制がリアルタイム更新されます。「異動案を確定反映」で正式所属へ一括反映できます。</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-apply-moves">異動案を正式所属へ反映</button>
        </div>

        <div class="dept-grid">
          ${DEPARTMENTS.map((dept) => {
            const members = state.employees.filter((e) => (e.plannedDept || e.department) === dept)
            return `
              <div class="dept-box">
                <h3 class="dept-title">
                  <span>${dept}</span>
                  <span class="badge badge-primary">${members.length}名</span>
                </h3>
                ${
                  members.length === 0
                    ? `<div class="empty-state" style="padding:14px;">配置メンバーなし</div>`
                    : members
                        .map((m) => {
                          const isMoved = m.plannedDept && m.plannedDept !== m.department
                          const rm = RISK_META[m.risk] || RISK_META.low
                          return `
                            <div class="dept-member">
                              <div class="emp-top">
                                <strong>${escapeHtml(m.name)}</strong>
                                <span class="badge ${rm.badgeClass}">${rm.label}</span>
                              </div>
                              <div class="emp-meta" style="margin:3px 0 6px;">
                                ${isMoved ? `<span style="color:var(--primary);font-weight:700;">[異動案: ${escapeHtml(m.department)} → ${escapeHtml(m.plannedDept)}]</span>` : escapeHtml(m.role)}
                              </div>
                              <select class="form-select" style="padding:5px 8px;font-size:0.8rem;" data-sim-dept="${m.id}">
                                ${DEPARTMENTS.map(
                                  (d) =>
                                    `<option value="${d}" ${(m.plannedDept || m.department) === d ? "selected" : ""}>配置先：${d}</option>`,
                                ).join("")}
                              </select>
                            </div>
                          `
                        })
                        .join("")
                }
              </div>
            `
          }).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">離職リスク・フォロー施策メモ</h2>
            <p class="card-subtitle">リスク度合い（高・中・低）と具体的な引き留め・負荷調整メモを管理します。</p>
          </div>
        </div>

        <div class="select-list">
          ${state.employees
            .map((e) => {
              const rm = RISK_META[e.risk] || RISK_META.low
              return `
                <div class="emp-card">
                  <div class="emp-top">
                    <div>
                      <strong>${escapeHtml(e.name)}</strong>
                      <span class="emp-meta" style="margin-left:8px;">${escapeHtml(e.department)} ／ 評価 ${escapeHtml(e.grade)}</span>
                    </div>
                    <span class="badge ${rm.badgeClass}">${rm.label}</span>
                  </div>
                  <div class="form-row">
                    <div class="form-group" style="margin-bottom:0;">
                      <label class="form-label" for="risk-sel-${e.id}">離職リスク判定</label>
                      <select id="risk-sel-${e.id}" class="form-select" data-risk-sel="${e.id}">
                        <option value="low" ${e.risk === "low" ? "selected" : ""}>リスク低（安定）</option>
                        <option value="medium" ${e.risk === "medium" ? "selected" : ""}>要注意（中）</option>
                        <option value="high" ${e.risk === "high" ? "selected" : ""}>要フォロー（高）</option>
                      </select>
                    </div>
                    <div class="form-group" style="margin-bottom:0;">
                      <label class="form-label" for="risk-memo-${e.id}">フォロー施策・懸念メモ</label>
                      <input type="text" id="risk-memo-${e.id}" class="form-input" value="${escapeHtml(e.riskMemo || "")}" data-risk-memo="${e.id}" />
                    </div>
                  </div>
                </div>
              `
            })
            .join("")}
        </div>
      </div>
    `

    panel.querySelectorAll("[data-sim-dept]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const id = sel.getAttribute("data-sim-dept")
        const emp = state.employees.find((e) => e.id === id)
        if (!emp) return
        emp.plannedDept = sel.value
        persistState()
        renderSimulationTab()
        showToast(`${emp.name}さんの配置案を「${sel.value}」へ変更しました`)
      })
    })

    document.getElementById("btn-apply-moves").addEventListener("click", () => {
      const movers = state.employees.filter((e) => e.plannedDept && e.plannedDept !== e.department)
      if (movers.length === 0) {
        showToast("現在、異動案が設定されている社員はいません。")
        return
      }
      if (!window.confirm(`${movers.length}名の配置案を正式な所属部署へ反映しますか？`)) return
      movers.forEach((m) => {
        m.department = m.plannedDept
      })
      persistState()
      renderAll()
      showToast(`${movers.length}名の異動を正式所属へ反映しました`)
    })

    panel.querySelectorAll("[data-risk-sel]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const id = sel.getAttribute("data-risk-sel")
        const emp = state.employees.find((e) => e.id === id)
        if (!emp) return
        emp.risk = sel.value
        persistState()
        renderSimulationTab()
        showToast(`${emp.name}さんの離職リスク判定を更新しました`)
      })
    })

    panel.querySelectorAll("[data-risk-memo]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const id = inp.getAttribute("data-risk-memo")
        const emp = state.employees.find((e) => e.id === id)
        if (!emp) return
        emp.riskMemo = inp.value.trim()
        persistState()
        showToast(`${emp.name}さんのフォローメモを保存しました`)
      })
    })
  }

  function openEmployeeModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">新しい社員タレントを登録</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="emp-modal-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="me-name">社員氏名</label>
              <input type="text" id="me-name" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="me-dept">所属部署</label>
              <select id="me-dept" class="form-select">
                ${DEPARTMENTS.map((d) => `<option value="${d}">${d}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="me-role">役職・担当</label>
              <input type="text" id="me-role" class="form-input" placeholder="例：法人営業担当" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="me-year">入社年</label>
              <input type="number" id="me-year" class="form-input" value="2026" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="me-grade">評価ランク</label>
              <select id="me-grade" class="form-select">
                <option value="S">S</option>
                <option value="A">A</option>
                <option value="B" selected>B</option>
                <option value="C">C</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="me-risk">離職リスク</label>
              <select id="me-risk" class="form-select">
                <option value="low" selected>リスク低</option>
                <option value="medium">要注意（中）</option>
                <option value="high">要フォロー（高）</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="me-skills">初期スキル（カンマ区切り）</label>
            <input type="text" id="me-skills" class="form-input" placeholder="例：法人営業, Excel, プレゼン" />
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

    document.getElementById("emp-modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const name = document.getElementById("me-name").value.trim()
      if (!name) return
      const dept = document.getElementById("me-dept").value
      const skillRaw = document.getElementById("me-skills").value.trim()
      const skills = skillRaw
        ? skillRaw
            .split(/[,、]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s) => ({ name: s, level: 3 }))
        : []
      const emp = {
        id: `emp-${Date.now()}`,
        name,
        department: dept,
        plannedDept: dept,
        role: document.getElementById("me-role").value.trim() || "メンバー",
        joinYear: Number(document.getElementById("me-year").value) || 2026,
        grade: document.getElementById("me-grade").value,
        risk: document.getElementById("me-risk").value,
        riskMemo: "",
        skills,
        oneOnOnes: [],
      }
      state.employees.unshift(emp)
      state.selectedEmployeeId = emp.id
      persistState()
      closeModal()
      renderAll()
      showToast(`${emp.name}さんを登録しました`)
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
            社員タレント一覧・保有スキル・評価・離職リスクメモをExcel対応のUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">社員タレントCSVを出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            社員データ・スキル・1on1履歴・配置シミュレーション案をまとめてJSON形式で保存・復元できます。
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
            日本企業向けのサンプル社員6名を復元するか、全データを0件へ初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプル6名を復元</button>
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
        "社員ID",
        "氏名",
        "現所属",
        "次期配置案",
        "役職・担当",
        "入社年",
        "評価",
        "離職リスク",
        "保有スキル",
        "1on1件数",
        "フォローメモ",
      ]
      const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
      const rows = state.employees.map((e) => [
        e.id,
        e.name,
        e.department,
        e.plannedDept || e.department,
        e.role,
        e.joinYear,
        e.grade,
        (RISK_META[e.risk] && RISK_META[e.risk].label) || e.risk,
        (e.skills || []).map((s) => `${s.name}(Lv.${s.level})`).join(" / "),
        (e.oneOnOnes || []).length,
        e.riskMemo || "",
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`talentpalette-daitai-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("社員タレントCSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `talentpalette-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.employees)) {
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
      if (!window.confirm("現在の社員データをサンプル6名で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6名を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "登録されている全社員データを0件に初期化しますか？この操作は元に戻せません。",
        )
      ) {
        return
      }
      state.employees = []
      state.selectedEmployeeId = null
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
    if (tabName === "directory") renderDirectoryTab()
    if (tabName === "records") renderRecordsTab()
    if (tabName === "simulation") renderSimulationTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderDirectoryTab()
    renderRecordsTab()
    renderSimulationTab()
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
