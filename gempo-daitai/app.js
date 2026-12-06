;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_gempo_daitai_v1"
  const FS_DB_NAME = "gempo-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "gempo-daitai-data.json"

  const REPORT_CATEGORIES = ["着工前", "施工中", "搬入・段取り", "是正・確認", "完工・引渡"]
  const CRAFT_TAGS = ["大工", "塗装", "防水", "電気", "水道設備", "内装クロス", "仮設足場"]

  function createSampleSites() {
    return [
      {
        id: "gp-1",
        name: "名古屋市昭和区 渡辺様邸 外壁塗装・屋根カバー",
        address: "愛知県名古屋市昭和区御器所2-14",
        supervisor: "松田 健司",
        status: "稼働中",
        period: "2026-11-20 〜 2026-12-18",
        keybox: "南側メーターBOX下（#4820）",
      },
      {
        id: "gp-2",
        name: "刈谷市東刈谷町 小林様邸 水廻り3点リフォーム",
        address: "愛知県刈谷市東刈谷町1-9",
        supervisor: "森田 翔",
        status: "稼働中",
        period: "2026-12-01 〜 2026-12-22",
        keybox: "玄関ポスト内（#1192）",
      },
      {
        id: "gp-3",
        name: "岐阜市茜部 メゾン茜部 共用廊下長尺シート張替",
        address: "岐阜県岐阜市茜部本郷3-41",
        supervisor: "松田 健司",
        status: "稼働中",
        period: "2026-11-28 〜 2026-12-15",
        keybox: "管理人室預かり",
      },
      {
        id: "gp-4",
        name: "四日市市諏訪栄町 居酒屋「炭火や」厨房改修",
        address: "三重県四日市市諏訪栄町8-3",
        supervisor: "西村 大輔",
        status: "稼働中",
        period: "2026-12-03 〜 2026-12-20",
        keybox: "勝手口キーボックス（#7731）",
      },
      {
        id: "gp-5",
        name: "瀬戸市効範町 吉田様邸 屋根漆喰補修・雨樋交換",
        address: "愛知県瀬戸市効範町2-22",
        supervisor: "森田 翔",
        status: "着工待",
        period: "2026-12-16 〜 2026-12-26",
        keybox: "施主様在宅対応",
      },
      {
        id: "gp-6",
        name: "名古屋市瑞穂区 桜山デンタルクリニック看板・外装塗替",
        address: "愛知県名古屋市瑞穂区桜山町5-11",
        supervisor: "西村 大輔",
        status: "完工済",
        period: "2026-11-05 〜 2026-11-29",
        keybox: "返却済",
      },
    ]
  }

  function createSamplePartners() {
    return [
      {
        id: "pt-1",
        company: "東海ペイント工業",
        trade: "塗装",
        contact: "林 職人長",
        phone: "090-1234-5501",
        area: "名古屋市・尾張一円",
        memo: "ラジカル・フッ素塗装対応。朝8:00現場入り厳守。",
      },
      {
        id: "pt-2",
        company: "三河水設サービス",
        trade: "水道設備",
        contact: "近藤 健",
        phone: "090-2345-6602",
        area: "刈谷・豊田・岡崎",
        memo: "UB・キッチン配管移設。緊急漏水も当日対応可。",
      },
      {
        id: "pt-3",
        company: "尾張仮設足場株式会社",
        trade: "仮設足場",
        contact: "大野 誠",
        phone: "090-3456-7703",
        area: "愛知・岐阜・三重",
        memo: "くさび式足場。2tロング進入不可の狭小地も相談可。",
      },
      {
        id: "pt-4",
        company: "加藤木工建装",
        trade: "大工",
        contact: "加藤 棟梁",
        phone: "090-4567-8804",
        area: "名古屋市・瀬戸・春日井",
        memo: "造作キッチン下地・フローリング上張り得意。",
      },
      {
        id: "pt-5",
        company: "中部電気ワークス",
        trade: "電気",
        contact: "斎藤 電気主任",
        phone: "090-5678-9905",
        area: "東海3県",
        memo: "分電盤交換・IH200V増設・ダウンライト施工。",
      },
      {
        id: "pt-6",
        company: "愛知シーリング防水",
        trade: "防水",
        contact: "藤井 職長",
        phone: "090-6789-1106",
        area: "愛知県全域",
        memo: "ベランダウレタン防水・外壁オートンイクシード打替え。",
      },
    ]
  }

  function createSampleTalks() {
    return [
      {
        id: "tk-1",
        siteId: "gp-1",
        sender: "林 職人長（東海ペイント工業）",
        time: "2026-12-06 08:15",
        tag: "入場連絡",
        isAlert: false,
        message: "おはようございます！本日2名で入場しました。東面・北面の中塗りから進めます。",
      },
      {
        id: "tk-2",
        siteId: "gp-1",
        sender: "松田 健司（監督）",
        time: "2026-12-06 09:40",
        tag: "注意事項",
        isAlert: true,
        message:
          "お隣様の軽自動車が13時頃に出入りされるとのことです。12:30までに前面道路の養生シート確認をお願いします。",
      },
      {
        id: "tk-3",
        siteId: "gp-1",
        sender: "林 職人長（東海ペイント工業）",
        time: "2026-12-06 16:50",
        tag: "作業完了",
        isAlert: false,
        message:
          "中塗り全面完了しました。明日は乾燥確認のうえ上塗り1回目に入ります。鍵は指定BOXへ戻しました。",
      },
      {
        id: "tk-4",
        siteId: "gp-2",
        sender: "近藤 健（三河水設サービス）",
        time: "2026-12-06 11:20",
        tag: "搬入確認",
        isAlert: false,
        message:
          "ユニットバス本体搬入完了。給湯追焚配管の切り回しを終えたので、明日の大工さん枠組みOKです。",
      },
      {
        id: "tk-5",
        siteId: "gp-3",
        sender: "松田 健司（監督）",
        time: "2026-12-05 17:10",
        tag: "住民周知",
        isAlert: true,
        message:
          "2階203号室は明朝9時〜11時は片側通行養生を広めに確保してください（車椅子外出あり）。",
      },
    ]
  }

  function createSampleReports() {
    return [
      {
        id: "gr-1",
        siteId: "gp-1",
        date: "2026-12-06",
        category: "施工中",
        crafts: ["塗装", "防水"],
        author: "林 職人長",
        photoLabel: "IMG_1206_外壁中塗り北面.jpg / IMG_1206_破風下塗り.jpg（2枚メモ）",
        memo: "外壁中塗り（日塗工19-85A）完了。サッシ廻りシーリングの養生撤去ラインも綺麗に出ています。",
      },
      {
        id: "gr-2",
        siteId: "gp-2",
        date: "2026-12-06",
        category: "搬入・段取り",
        crafts: ["水道設備", "電気"],
        author: "近藤 健",
        photoLabel: "IMG_1206_UB配管切り回し.jpg（1枚メモ）",
        memo: "在来浴室解体後の土間コンクリート打設確認済。電気配線（浴室乾燥機200V）も天井裏へ先行敷設完了。",
      },
      {
        id: "gr-3",
        siteId: "gp-3",
        date: "2026-12-05",
        category: "是正・確認",
        crafts: ["防水", "内装クロス"],
        author: "松田 健司",
        photoLabel: "IMG_1205_3F端部端末シール.jpg（1枚メモ）",
        memo: "3階階段踊り場の端部シールに気泡1箇所あり。明日午前中に打ち直し予定。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "talks",
      sites: createSampleSites(),
      partners: createSamplePartners(),
      talks: createSampleTalks(),
      reports: createSampleReports(),
      selectedSiteId: "gp-1",
      filters: {
        reportSiteId: "all",
        reportCategory: "all",
        partnerTrade: "all",
        partnerQuery: "",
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
        sites: Array.isArray(parsed.sites) ? parsed.sites : base.sites,
        partners: Array.isArray(parsed.partners) ? parsed.partners : base.partners,
        talks: Array.isArray(parsed.talks) ? parsed.talks : base.talks,
        reports: Array.isArray(parsed.reports) ? parsed.reports : base.reports,
        filters: { ...base.filters, ...(parsed.filters || {}) },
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
          if (parsed && Array.isArray(parsed.sites)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // Not yet written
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
    const c = document.getElementById("btn-connect-folder")
    if (c) c.addEventListener("click", connectFolder)
    const r = document.getElementById("btn-reconnect-folder")
    if (r) r.addEventListener("click", reconnectFolder)
    const d = document.getElementById("btn-disconnect-folder")
    if (d) d.addEventListener("click", disconnectFolder)
  }

  function getSiteName(siteId) {
    const s = state.sites.find((x) => x.id === siteId)
    return s ? s.name : "未選択の現場"
  }

  // Tab 1: Talks & Sites
  function renderTalksTab() {
    const panel = document.getElementById("tab-talks")
    if (state.sites.length > 0 && !state.sites.some((s) => s.id === state.selectedSiteId)) {
      state.selectedSiteId = state.sites[0].id
    }
    const activeSite = state.sites.find((s) => s.id === state.selectedSiteId) || null
    const siteTalks = activeSite ? state.talks.filter((t) => t.siteId === activeSite.id) : []
    const activeSitesCount = state.sites.filter((s) => s.status === "稼働中").length

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働中の現場</div>
          <div class="kpi-value primary">${activeSitesCount}件</div>
          <div class="kpi-sub">登録全 ${state.sites.length}現場</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">現場トーク累計</div>
          <div class="kpi-value">${state.talks.length}件</div>
          <div class="kpi-sub">現場別スレッド管理</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">日報・写真メモ</div>
          <div class="kpi-value accent">${state.reports.length}件</div>
          <div class="kpi-sub">カテゴリ・職人タグ付</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">協力業者マスタ</div>
          <div class="kpi-value">${state.partners.length}社</div>
          <div class="kpi-sub">職種別連絡先登録済</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">現場チャンネル一覧</h2>
              <p class="card-subtitle">現場を選ぶと右側のトーク履歴が切り替わります。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-site">＋ 現場を追加</button>
          </div>
          ${
            state.sites.length === 0
              ? `<div class="empty-state"><h3>現場がありません</h3><p>「現場を追加」から登録してください。</p></div>`
              : `<div class="site-selector-list">
                  ${state.sites
                    .map((s) => {
                      const count = state.talks.filter((t) => t.siteId === s.id).length
                      const badgeCls =
                        s.status === "稼働中"
                          ? "badge-active"
                          : s.status === "完工済"
                            ? "badge-neutral"
                            : "badge-warning"
                      return `
                        <button type="button" class="site-row ${s.id === state.selectedSiteId ? "active" : ""}" data-select-site="${s.id}">
                          <div class="site-row-title">${escapeHtml(s.name)}</div>
                          <div class="site-row-sub">
                            <span>担当：${escapeHtml(s.supervisor)} ／ トーク ${count}件</span>
                            <span class="badge ${badgeCls}">${escapeHtml(s.status)}</span>
                          </div>
                        </button>
                      `
                    })
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          ${
            !activeSite
              ? `<div class="empty-state"><h3>現場を選択してください</h3><p>左の一覧から現場を選ぶとトーク画面が開きます。</p></div>`
              : `
                <div class="card-header">
                  <div>
                    <h2 class="card-title">${escapeHtml(activeSite.name)}</h2>
                    <p class="card-subtitle">
                      住所：${escapeHtml(activeSite.address)} ／ キーBOX：${escapeHtml(activeSite.keybox || "未設定")}
                    </p>
                  </div>
                  <span class="badge badge-active">${escapeHtml(activeSite.period)}</span>
                </div>

                <div class="talk-feed">
                  ${
                    siteTalks.length === 0
                      ? `<div class="empty-state"><h3>まだ投稿がありません</h3><p>下のフォームから入場連絡や注意事項を投稿してください。</p></div>`
                      : siteTalks
                          .map(
                            (t) => `
                            <div class="talk-bubble ${t.isAlert ? "is-alert" : ""}">
                              <div class="talk-head">
                                <span class="talk-sender">${escapeHtml(t.sender)}</span>
                                <div class="btn-row" style="align-items:center;">
                                  <span class="badge ${t.isAlert ? "badge-warning" : "badge-neutral"}">${escapeHtml(t.tag)}</span>
                                  <span class="talk-time">${escapeHtml(t.time)}</span>
                                </div>
                              </div>
                              <p class="talk-body">${escapeHtml(t.message)}</p>
                            </div>
                          `,
                          )
                          .join("")
                  }
                </div>

                <form id="talk-form">
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="tk-sender">投稿者（監督・職人名）</label>
                      <input id="tk-sender" class="form-input" required value="${escapeHtml(activeSite.supervisor)}（監督）" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="tk-tag">連絡種別</label>
                      <select id="tk-tag" class="form-select">
                        <option value="入場連絡">入場連絡</option>
                        <option value="進捗報告">進捗報告</option>
                        <option value="搬入確認">搬入確認</option>
                        <option value="注意事項">注意事項（強調表示）</option>
                        <option value="作業完了">作業完了</option>
                      </select>
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="tk-msg">トーク本文</label>
                    <textarea id="tk-msg" class="form-textarea" required placeholder="鍵の場所・明日の搬入時間・近隣注意事項などを入力..."></textarea>
                  </div>
                  <button type="submit" class="btn btn-primary">現場トークに投稿</button>
                </form>
              `
          }
        </div>
      </div>
    `

    document.getElementById("btn-add-site").addEventListener("click", openSiteModal)
    panel.querySelectorAll("[data-select-site]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedSiteId = btn.getAttribute("data-select-site")
        persistState()
        renderTalksTab()
      })
    })

    const talkForm = document.getElementById("talk-form")
    if (talkForm && activeSite) {
      talkForm.addEventListener("submit", (e) => {
        e.preventDefault()
        const tag = document.getElementById("tk-tag").value
        const now = new Date()
        const stamp = `${now.toISOString().slice(0, 10)} ${now.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}`
        state.talks.push({
          id: `tk-${Date.now()}`,
          siteId: activeSite.id,
          sender: document.getElementById("tk-sender").value.trim(),
          tag,
          isAlert: tag === "注意事項",
          time: stamp,
          message: document.getElementById("tk-msg").value.trim(),
        })
        persistState()
        renderTalksTab()
        showToast("現場トークを投稿しました")
      })
    }
  }

  function openSiteModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">現場を新規登録</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="site-form">
          <div class="form-group">
            <label class="form-label" for="st-name">現場名</label>
            <input id="st-name" class="form-input" required placeholder="例：名古屋市天白区 木村様邸 外壁塗装工事" />
          </div>
          <div class="form-group">
            <label class="form-label" for="st-address">現場住所</label>
            <input id="st-address" class="form-input" required placeholder="例：愛知県名古屋市天白区植田1-5" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="st-sup">担当監督</label>
              <input id="st-sup" class="form-input" required value="松田 健司" />
            </div>
            <div class="form-group">
              <label class="form-label" for="st-status">ステータス</label>
              <select id="st-status" class="form-select">
                <option value="稼働中">稼働中</option>
                <option value="着工待">着工待</option>
                <option value="完工済">完工済</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="st-period">工期目安</label>
              <input id="st-period" class="form-input" value="2026-12-10 〜 2026-12-28" />
            </div>
            <div class="form-group">
              <label class="form-label" for="st-keybox">キーBOX・入室方法</label>
              <input id="st-keybox" class="form-input" placeholder="例：玄関横ガス管（#1234）" />
            </div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">現場を登録</button>
          </div>
        </form>
      </div>
    `
    const close = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("modal-close-btn").addEventListener("click", close)
    document.getElementById("modal-cancel-btn").addEventListener("click", close)
    root.onclick = (e) => {
      if (e.target === root) close()
    }
    document.getElementById("site-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const newId = `gp-${Date.now()}`
      state.sites.unshift({
        id: newId,
        name: document.getElementById("st-name").value.trim(),
        address: document.getElementById("st-address").value.trim(),
        supervisor: document.getElementById("st-sup").value.trim(),
        status: document.getElementById("st-status").value,
        period: document.getElementById("st-period").value.trim(),
        keybox: document.getElementById("st-keybox").value.trim(),
      })
      state.selectedSiteId = newId
      close()
      persistState()
      renderAll()
      showToast("新しい現場を登録しました")
    })
  }

  // Tab 2: Reports & Photo Memos
  function renderReportsTab() {
    const panel = document.getElementById("tab-reports")
    const fSite = state.filters.reportSiteId || "all"
    const fCat = state.filters.reportCategory || "all"

    const visible = state.reports.filter((r) => {
      if (fSite !== "all" && r.siteId !== fSite) return false
      if (fCat !== "all" && r.category !== fCat) return false
      return true
    })

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">日報＆写真メモを記録</h2>
              <p class="card-subtitle">工程カテゴリと職人タグを付けて、撮影写真のメモを台帳化します。</p>
            </div>
          </div>
          <form id="gempo-report-form">
            <div class="form-group">
              <label class="form-label" for="gr-site">対象現場</label>
              <select id="gr-site" class="form-select" required>
                ${state.sites
                  .map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="gr-date">日付</label>
                <input id="gr-date" type="date" class="form-input" value="${new Date().toISOString().slice(0, 10)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="gr-cat">工程カテゴリ</label>
                <select id="gr-cat" class="form-select">
                  ${REPORT_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="gr-author">記入者（職人・監督）</label>
              <input id="gr-author" class="form-input" required value="松田 健司" />
            </div>
            <div class="form-group">
              <label class="form-label">職人タグ（複数選択可）</label>
              <div class="tag-grid">
                ${CRAFT_TAGS.map(
                  (t, idx) => `
                  <label class="tag-chip ${idx === 0 ? "selected" : ""}">
                    <input type="checkbox" name="gr-craft" value="${t}" ${idx === 0 ? "checked" : ""} />
                    <span>${t}</span>
                  </label>
                `,
                ).join("")}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="gr-photo">写真ファイル名・撮影箇所メモ</label>
              <input id="gr-photo" class="form-input" placeholder="例：IMG_1206_南面下塗り完了.jpg（3枚）" />
              <div class="form-hint">※画像データ本体は外部送信されず、写真台帳用のテキストメモとして保存されます。</div>
            </div>
            <div class="form-group">
              <label class="form-label" for="gr-memo">作業内容・写真コメント</label>
              <textarea id="gr-memo" class="form-textarea" required placeholder="施工箇所・使用材料・確認事項を記入..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">日報・写真メモを保存</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">日報＆写真メモ一覧</h2>
              <p class="card-subtitle">${visible.length}件を表示中</p>
            </div>
          </div>
          <div class="filter-bar">
            <select id="gr-filter-site" class="form-select">
              <option value="all" ${fSite === "all" ? "selected" : ""}>全現場</option>
              ${state.sites
                .map(
                  (s) =>
                    `<option value="${s.id}" ${fSite === s.id ? "selected" : ""}>${escapeHtml(s.name)}</option>`,
                )
                .join("")}
            </select>
            <select id="gr-filter-cat" class="form-select">
              <option value="all" ${fCat === "all" ? "selected" : ""}>全カテゴリ</option>
              ${REPORT_CATEGORIES.map(
                (c) => `<option value="${c}" ${fCat === c ? "selected" : ""}>${c}</option>`,
              ).join("")}
            </select>
          </div>
          ${
            visible.length === 0
              ? `<div class="empty-state"><h3>該当する日報がありません</h3><p>条件を変更するか左のフォームから登録してください。</p></div>`
              : `<div class="item-list">
                  ${visible
                    .map(
                      (r) => `
                      <article class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="badge badge-neutral">${escapeHtml(r.date)}</span>
                            <span class="badge ${r.category === "是正・確認" ? "badge-danger" : "badge-active"}">${escapeHtml(r.category)}</span>
                            <h3 class="item-name">${escapeHtml(getSiteName(r.siteId))}</h3>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span>記入者：<strong>${escapeHtml(r.author)}</strong></span>
                          <span>職人タグ：<strong>${escapeHtml((r.crafts || []).join("・") || "なし")}</strong></span>
                        </div>
                        ${r.photoLabel ? `<div class="photo-memo-box">📷 写真メモ：${escapeHtml(r.photoLabel)}</div>` : ""}
                        <p class="item-notes">${escapeHtml(r.memo)}</p>
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm btn-danger" data-del-report="${r.id}">削除</button>
                        </div>
                      </article>
                    `,
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `

    panel.querySelectorAll('input[name="gr-craft"]').forEach((cb) => {
      cb.addEventListener("change", () => {
        cb.closest(".tag-chip").classList.toggle("selected", cb.checked)
      })
    })

    document.getElementById("gr-filter-site").addEventListener("change", (e) => {
      state.filters.reportSiteId = e.target.value
      persistState()
      renderReportsTab()
    })
    document.getElementById("gr-filter-cat").addEventListener("change", (e) => {
      state.filters.reportCategory = e.target.value
      persistState()
      renderReportsTab()
    })

    document.getElementById("gempo-report-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const siteId = document.getElementById("gr-site").value
      if (!siteId) {
        showToast("先に現場を登録してください")
        return
      }
      const crafts = Array.from(panel.querySelectorAll('input[name="gr-craft"]:checked')).map(
        (el) => el.value,
      )
      state.reports.unshift({
        id: `gr-${Date.now()}`,
        siteId,
        date: document.getElementById("gr-date").value,
        category: document.getElementById("gr-cat").value,
        author: document.getElementById("gr-author").value.trim(),
        crafts,
        photoLabel: document.getElementById("gr-photo").value.trim(),
        memo: document.getElementById("gr-memo").value.trim(),
      })
      persistState()
      renderAll()
      showToast("日報・写真メモを保存しました")
    })

    panel.querySelectorAll("[data-del-report]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-report")
        state.reports = state.reports.filter((r) => r.id !== id)
        persistState()
        renderAll()
        showToast("日報を削除しました")
      })
    })
  }

  // Tab 3: Partners & Site Master
  function renderPartnersTab() {
    const panel = document.getElementById("tab-partners")
    const q = (state.filters.partnerQuery || "").trim().toLowerCase()
    const trade = state.filters.partnerTrade || "all"

    const filteredPartners = state.partners.filter((p) => {
      if (trade !== "all" && p.trade !== trade) return false
      if (!q) return true
      return [p.company, p.trade, p.contact, p.area, p.memo].join(" ").toLowerCase().includes(q)
    })

    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">協力業者マスタ（${state.partners.length}社）</h2>
              <p class="card-subtitle">職種・職人長・対応エリアを一覧管理します。</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-partner">＋ 協力業者を登録</button>
          </div>
          <div class="filter-bar">
            <input type="search" id="pt-search" class="form-input" placeholder="会社名・職人名・エリア検索..." value="${escapeHtml(state.filters.partnerQuery)}" />
            <select id="pt-trade" class="form-select">
              <option value="all" ${trade === "all" ? "selected" : ""}>全職種</option>
              ${CRAFT_TAGS.map(
                (t) => `<option value="${t}" ${trade === t ? "selected" : ""}>${t}</option>`,
              ).join("")}
            </select>
          </div>
          ${
            filteredPartners.length === 0
              ? `<div class="empty-state"><h3>該当する協力業者がありません</h3></div>`
              : `<div class="item-list">
                  ${filteredPartners
                    .map(
                      (p) => `
                      <article class="item-card">
                        <div class="item-top">
                          <div class="item-title-wrap">
                            <span class="badge badge-active">${escapeHtml(p.trade)}</span>
                            <h3 class="item-name">${escapeHtml(p.company)}</h3>
                          </div>
                          <span style="font-size:0.8rem;font-weight:700;">${escapeHtml(p.phone)}</span>
                        </div>
                        <div class="item-meta">
                          <span>窓口：<strong>${escapeHtml(p.contact)}</strong></span>
                          <span>エリア：<strong>${escapeHtml(p.area)}</strong></span>
                        </div>
                        ${p.memo ? `<p class="item-notes">${escapeHtml(p.memo)}</p>` : ""}
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm btn-danger" data-del-partner="${p.id}">削除</button>
                        </div>
                      </article>
                    `,
                    )
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">現場マスタ一覧（${state.sites.length}件）</h2>
              <p class="card-subtitle">キーBOX番号・担当監督・工期を確認できます。</p>
            </div>
            <button type="button" class="btn btn-accent btn-sm" id="btn-add-site-master">＋ 現場を追加</button>
          </div>
          ${
            state.sites.length === 0
              ? `<div class="empty-state"><h3>登録された現場がありません</h3></div>`
              : `<div class="item-list">
                  ${state.sites
                    .map(
                      (s) => `
                      <article class="item-card">
                        <div class="item-top">
                          <h3 class="item-name">${escapeHtml(s.name)}</h3>
                          <span class="badge ${s.status === "稼働中" ? "badge-active" : "badge-neutral"}">${escapeHtml(s.status)}</span>
                        </div>
                        <div class="item-meta">
                          <span>担当：<strong>${escapeHtml(s.supervisor)}</strong></span>
                          <span>工期：<strong>${escapeHtml(s.period)}</strong></span>
                        </div>
                        <p class="item-notes">住所：${escapeHtml(s.address)} ／ キーBOX：${escapeHtml(s.keybox || "未設定")}</p>
                        <div class="item-actions">
                          <button type="button" class="btn btn-sm" data-open-talk="${s.id}">トークを開く</button>
                          <button type="button" class="btn btn-sm btn-danger" data-del-site="${s.id}">削除</button>
                        </div>
                      </article>
                    `,
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `

    document.getElementById("pt-search").addEventListener("input", (e) => {
      state.filters.partnerQuery = e.target.value
      persistState()
      renderPartnersTab()
    })
    document.getElementById("pt-trade").addEventListener("change", (e) => {
      state.filters.partnerTrade = e.target.value
      persistState()
      renderPartnersTab()
    })
    document.getElementById("btn-add-partner").addEventListener("click", openPartnerModal)
    document.getElementById("btn-add-site-master").addEventListener("click", openSiteModal)

    panel.querySelectorAll("[data-del-partner]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-partner")
        state.partners = state.partners.filter((p) => p.id !== id)
        persistState()
        renderAll()
        showToast("協力業者を削除しました")
      })
    })
    panel.querySelectorAll("[data-open-talk]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedSiteId = btn.getAttribute("data-open-talk")
        switchTab("talks")
      })
    })
    panel.querySelectorAll("[data-del-site]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-site")
        if (!window.confirm("この現場を削除しますか？")) return
        state.sites = state.sites.filter((s) => s.id !== id)
        state.talks = state.talks.filter((t) => t.siteId !== id)
        persistState()
        renderAll()
        showToast("現場を削除しました")
      })
    })
  }

  function openPartnerModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">協力業者を新規登録</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="partner-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pm-company">業者名・屋号</label>
              <input id="pm-company" class="form-input" required placeholder="例：名古屋板金工業" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pm-trade">職種</label>
              <select id="pm-trade" class="form-select">
                ${CRAFT_TAGS.map((t) => `<option value="${t}">${t}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pm-contact">担当者・職人長</label>
              <input id="pm-contact" class="form-input" required placeholder="例：山本 職人長" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pm-phone">連絡先電話</label>
              <input id="pm-phone" class="form-input" required placeholder="090-0000-0000" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pm-area">対応エリア</label>
            <input id="pm-area" class="form-input" value="愛知県全域" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pm-memo">得意工事・備考</label>
            <textarea id="pm-memo" class="form-textarea"></textarea>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">登録する</button>
          </div>
        </form>
      </div>
    `
    const close = () => {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
    document.getElementById("modal-close-btn").addEventListener("click", close)
    document.getElementById("modal-cancel-btn").addEventListener("click", close)
    root.onclick = (e) => {
      if (e.target === root) close()
    }
    document.getElementById("partner-form").addEventListener("submit", (e) => {
      e.preventDefault()
      state.partners.unshift({
        id: `pt-${Date.now()}`,
        company: document.getElementById("pm-company").value.trim(),
        trade: document.getElementById("pm-trade").value,
        contact: document.getElementById("pm-contact").value.trim(),
        phone: document.getElementById("pm-phone").value.trim(),
        area: document.getElementById("pm-area").value.trim(),
        memo: document.getElementById("pm-memo").value.trim(),
      })
      close()
      persistState()
      renderAll()
      showToast("協力業者を登録しました")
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
            日報＆写真メモと現場マスタをExcel対応のUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-csv">日報メモCSVをダウンロード</button>
            <button type="button" class="btn btn-sm" id="btn-export-partners-csv">協力業者CSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            現場一覧・現場トーク・日報メモ・協力業者マスタを一括でJSON保存・復元できます。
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
            工務店・塗装改修向けのサンプル現場6件＋協力業者6社を復元するか、全データを0件へ初期化します（確認ダイアログあり）。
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

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const headers = ["日付", "現場名", "カテゴリ", "職人タグ", "記入者", "写真メモ", "作業内容"]
      const rows = state.reports.map((r) => [
        r.date,
        getSiteName(r.siteId),
        r.category,
        (r.crafts || []).join(" / "),
        r.author,
        r.photoLabel,
        r.memo,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`gempo-daitai-reports-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("日報メモCSVをダウンロードしました")
    })

    document.getElementById("btn-export-partners-csv").addEventListener("click", () => {
      const headers = ["業者名", "職種", "担当者", "電話", "対応エリア", "備考"]
      const rows = state.partners.map((p) => [
        p.company,
        p.trade,
        p.contact,
        p.phone,
        p.area,
        p.memo,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(`gempo-daitai-partners-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("協力業者CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      downloadFile(
        `gempo-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.sites)) {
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
      if (!window.confirm("現在のデータをサンプル6件で上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータ6件を復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録されている全現場・トーク・日報・協力業者を0件に初期化しますか？")) {
        return
      }
      state.sites = []
      state.partners = []
      state.talks = []
      state.reports = []
      state.selectedSiteId = ""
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
    if (tabName === "talks") renderTalksTab()
    if (tabName === "reports") renderReportsTab()
    if (tabName === "partners") renderPartnersTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderTalksTab()
    renderReportsTab()
    renderPartnersTab()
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
