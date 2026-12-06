;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_sendy_daitai_v1"
  const FS_DB_NAME = "sendy-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "sendy-daitai-data.json"

  const BOUNCE_TYPE = {
    hard_bounce: { label: "ハードバウンス（宛先不明）", badge: "badge-danger" },
    complaint: { label: "迷惑メール報告（苦情）", badge: "badge-danger" },
    unsubscribed: { label: "配信停止希望", badge: "badge-warning" },
    soft_bounce: { label: "一時エラー（連続3回）", badge: "badge-muted" },
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function createSampleCampaigns() {
    const today = todayIso()
    return [
      {
        id: "sc-1",
        date: today,
        brand: "自社メイン媒体（BtoB通信）",
        subject: "【12月号】固定費を見直すAI自作ワークフロー特集",
        sent: 12000,
        opens: 4080,
        clicks: 744,
        bounces: 36,
        complaints: 2,
        memo: "バウンス率0.30%・苦情率0.017%でSES健全域を維持。",
      },
      {
        id: "sc-2",
        date: today,
        brand: "ECショップ公式ニュース",
        subject: "冬物セール先行案内｜会員様限定15%OFFコード",
        sent: 24000,
        opens: 6960,
        clicks: 1680,
        bounces: 118,
        complaints: 9,
        memo: "旧リスト混入でバウンス微増。ハードバウンス118件を即抑止リストへ登録済。",
      },
      {
        id: "sc-3",
        date: today,
        brand: "クライアントA社（運用代行）",
        subject: "年明けオンライン説明会のご案内（定員30名）",
        sent: 4500,
        opens: 1710,
        clicks: 382,
        bounces: 11,
        complaints: 0,
        memo: "開封率38%・苦情ゼロで非常に安定。",
      },
    ]
  }

  function createSampleBrands() {
    return [
      {
        id: "br-1",
        name: "自社メイン媒体（BtoB通信）",
        fromDomain: "mail.example-b2b.jp",
        listCount: 12400,
        spfOk: true,
        dkimOk: true,
        dmarcOk: true,
        sesRegion: "ap-northeast-1（東京）",
        memo: "本番解除済・1日5万通上限。毎月1日に休眠整理を実施。",
      },
      {
        id: "br-2",
        name: "ECショップ公式ニュース",
        fromDomain: "news.example-shop.jp",
        listCount: 24800,
        spfOk: true,
        dkimOk: true,
        dmarcOk: true,
        sesRegion: "ap-northeast-1（東京）",
        memo: "SNS経由のバウンス通知をWebhookで受ける設計。",
      },
      {
        id: "br-3",
        name: "クライアントA社（運用代行）",
        fromDomain: "info.client-a.co.jp",
        listCount: 4650,
        spfOk: true,
        dkimOk: true,
        dmarcOk: false,
        sesRegion: "us-east-1（バージニア）",
        memo: "DMARCレコード（p=none）を来週中にDNSへ追加予定。",
      },
    ]
  }

  function createSampleBounces() {
    const today = todayIso()
    return [
      {
        id: "bn-1",
        date: today,
        brand: "ECショップ公式ニュース",
        email: "old-user01@example.ne.jp",
        type: "hard_bounce",
        reason: "550 5.1.1 User unknown（キャリアメール変更済）",
        suppressed: true,
      },
      {
        id: "bn-2",
        date: today,
        brand: "ECショップ公式ニュース",
        email: "sample-complaint@example.com",
        type: "complaint",
        reason: "受信者による迷惑メール報告（SNS通知検知）",
        suppressed: true,
      },
      {
        id: "bn-3",
        date: today,
        brand: "自社メイン媒体（BtoB通信）",
        email: "retired-staff@example.co.jp",
        type: "hard_bounce",
        reason: "退職によりメールボックス削除済",
        suppressed: true,
      },
      {
        id: "bn-4",
        date: today,
        brand: "クライアントA社（運用代行）",
        email: "optout-user@example.jp",
        type: "unsubscribed",
        reason: "メール末尾のワンクリック配信停止リンクから解除",
        suppressed: true,
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "campaigns",
      usdToJpy: 155,
      serverMonthlyYen: 1500,
      compareSaasYen: 18000,
      campaigns: createSampleCampaigns(),
      brands: createSampleBrands(),
      bounces: createSampleBounces(),
      filters: {
        bnQuery: "",
        bnType: "all",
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
        filters: { ...base.filters, ...(parsed.filters || {}) },
        campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : base.campaigns,
        brands: Array.isArray(parsed.brands) ? parsed.brands : base.brands,
        bounces: Array.isArray(parsed.bounces) ? parsed.bounces : base.bounces,
      }
    } catch {
      return createDefaultState()
    }
  }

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

  async function writeToFolder(payloadStr) {
    if (!dirHandle || !folderConnected) return false
    try {
      const fileHandle = await dirHandle.getFileHandle(SAVE_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(payloadStr)
      await writable.close()
      return true
    } catch {
      folderConnected = false
      folderNeedsReconnect = true
      renderStorageBar()
      return false
    }
  }

  function persistState() {
    const serialized = JSON.stringify(state, null, 2)
    try {
      localStorage.setItem(STORAGE_KEY, serialized)
    } catch {
      showToast("ブラウザ保存容量が上限に近づいています。JSON出力をおすすめします。")
    }
    lastSavedAt = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })
    if (folderConnected && dirHandle) writeToFolder(serialized)
    renderStorageBar()
  }

  async function initFolderHandle() {
    if (!fsSupported) return
    try {
      const stored = await loadHandleFromDb()
      if (!stored) return
      dirHandle = stored
      const perm = await dirHandle.queryPermission({ mode: "readwrite" })
      folderConnected = perm === "granted"
      folderNeedsReconnect = !folderConnected
      renderStorageBar()
    } catch {
      // ignore
    }
  }

  async function connectFolder() {
    if (!fsSupported) return showToast("Chrome／Edgeでフォルダ自動保存をご利用ください。")
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(handle)
      await writeToFolder(JSON.stringify(state, null, 2))
      renderStorageBar()
      renderDataTab()
      showToast(`PCフォルダ「${handle.name}」への自動保存を接続しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ接続に失敗しました")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeToFolder(JSON.stringify(state, null, 2))
        renderStorageBar()
        renderDataTab()
        showToast("PCフォルダ自動保存を再開しました")
      }
    } catch {
      showToast("再接続できませんでした")
    }
  }

  async function disconnectFolder() {
    dirHandle = null
    folderConnected = false
    folderNeedsReconnect = false
    try {
      await deleteHandleFromDb()
    } catch {
      // ignore
    }
    renderStorageBar()
    renderDataTab()
    showToast("PCフォルダ連携を解除しました")
  }

  let toastTimer = null
  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200)
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    bar.classList.remove("is-connected", "is-reconnect")
    let dotClass = ""
    let statusText = "ブラウザ内（localStorage）に自動保存中"
    let actionHtml = ""
    if (folderConnected && dirHandle) {
      bar.classList.add("is-connected")
      dotClass = "connected"
      statusText = `PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」へ自動保存中`
      actionHtml = `<button type="button" class="btn btn-sm" id="btn-bar-disconnect">連携解除</button>`
    } else if (folderNeedsReconnect && dirHandle) {
      bar.classList.add("is-reconnect")
      dotClass = "reconnect"
      statusText = `PCフォルダ「${esc(dirHandle.name)}」の再許可が必要です`
      actionHtml = `<button type="button" class="btn btn-sm btn-warning" id="btn-bar-reconnect">再接続</button>`
    } else if (fsSupported) {
      actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="btn-bar-connect">📁 PCフォルダへ自動保存を接続</button>`
    }
    const savedNote = lastSavedAt ? `（最終保存 ${esc(lastSavedAt)}）` : ""
    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status"><span class="storage-dot ${dotClass}"></span><span>${statusText}${savedNote}</span></div>
        <div class="btn-row">${actionHtml}</div>
      </div>
    `
    bar.querySelector("#btn-bar-connect")?.addEventListener("click", connectFolder)
    bar.querySelector("#btn-bar-reconnect")?.addEventListener("click", reconnectFolder)
    bar.querySelector("#btn-bar-disconnect")?.addEventListener("click", disconnectFolder)
  }

  function renderCampaignsTab() {
    const root = document.getElementById("tab-campaigns")
    if (!root) return

    const totalSent = state.campaigns.reduce((s, c) => s + (Number(c.sent) || 0), 0)
    const totalOpens = state.campaigns.reduce((s, c) => s + (Number(c.opens) || 0), 0)
    const totalBounces = state.campaigns.reduce((s, c) => s + (Number(c.bounces) || 0), 0)
    const totalComplaints = state.campaigns.reduce((s, c) => s + (Number(c.complaints) || 0), 0)

    const sesUsd = (totalSent / 1000) * 0.1
    const rate = Number(state.usdToJpy) || 155
    const sesYen = Math.round(sesUsd * rate)
    const serverYen = Number(state.serverMonthlyYen) || 1500
    const totalOwnYen = sesYen + serverYen
    const saasYen = Number(state.compareSaasYen) || 18000
    const monthlyDiff = Math.max(0, saasYen - totalOwnYen)

    const bounceRate = totalSent > 0 ? ((totalBounces / totalSent) * 100).toFixed(2) : "0.00"
    const complaintRate = totalSent > 0 ? ((totalComplaints / totalSent) * 100).toFixed(3) : "0.000"
    const openRate = totalSent > 0 ? ((totalOpens / totalSent) * 100).toFixed(1) : "0.0"

    const bounceHealthy = Number(bounceRate) < 5
    const complaintHealthy = Number(complaintRate) < 0.1

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">月間送信合計・SES実費</div>
          <div class="kpi-value primary">${totalSent.toLocaleString()}通</div>
          <div class="kpi-sub">SES約 ${sesUsd.toFixed(2)} USD（約${sesYen.toLocaleString()}円）</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">月額SaaSとの差額（試算）</div>
          <div class="kpi-value success">月 ${monthlyDiff.toLocaleString()}円節減</div>
          <div class="kpi-sub">SES＋鯖費 ${totalOwnYen.toLocaleString()}円 vs SaaS ${saasYen.toLocaleString()}円</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">バウンス率（AWS目安5%未満）</div>
          <div class="kpi-value ${bounceHealthy ? "success" : "danger"}">${bounceRate}%</div>
          <div class="kpi-sub">${totalBounces}件 / 平均開封率 ${openRate}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">苦情率（AWS目安0.1%未満）</div>
          <div class="kpi-value ${complaintHealthy ? "success" : "danger"}">${complaintRate}%</div>
          <div class="kpi-sub">苦情 ${totalComplaints}件 / 抑止済 ${state.bounces.length}件</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🧮 SES実費シミュレーター＆配信記録追加</h2>
              <p class="card-subtitle">Amazon SES（1,000通あたり0.10ドル目安）と月額SaaSのコスト差をリアルタイム計算します。</p>
            </div>
          </div>
          <div class="calc-box">
            <div class="calc-row"><span>為替前提：1 USD = <strong>${rate}円</strong></span><span>サーバー維持費目安：<strong>${serverYen.toLocaleString()}円/月</strong></span></div>
            <div class="calc-row"><span>SES送信実費＋サーバー費合計</span><strong>${totalOwnYen.toLocaleString()}円／月（年 ${(totalOwnYen * 12).toLocaleString()}円）</strong></div>
            <div class="calc-row"><span>比較対象SaaS（月${saasYen.toLocaleString()}円想定）との年間差額</span><strong>年 ${(monthlyDiff * 12).toLocaleString()}円</strong></div>
          </div>

          <form id="sc-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="sc-brand">送信ブランド</label>
                <input id="sc-brand" class="form-input" required value="${esc(state.brands[0]?.name || "自社メイン媒体")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sc-date">配信日</label>
                <input type="date" id="sc-date" class="form-input" value="${todayIso()}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="sc-subject">件名</label>
              <input id="sc-subject" class="form-input" required placeholder="例：【重要】新機能リリースとメンテナンス予定" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="sc-sent">送信通数</label>
                <input type="number" id="sc-sent" class="form-input" min="1" value="10000" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sc-opens">開封数</label>
                <input type="number" id="sc-opens" class="form-input" min="0" value="3200" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="sc-bounces">バウンス件数</label>
                <input type="number" id="sc-bounces" class="form-input" min="0" value="25" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sc-complaints">苦情（スパム報告）件数</label>
                <input type="number" id="sc-complaints" class="form-input" min="0" value="1" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="sc-memo">配信ログメモ</label>
              <textarea id="sc-memo" class="form-textarea" placeholder="SES到達状況や改善メモを記入"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">配信記録を追加</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📬 ブランド別 配信キャンペーン実績（${state.campaigns.length}件）</h2>
              <p class="card-subtitle">Amazon SESのアカウント停止を防ぐため、配信ごとのバウンス率と苦情率を常に可視化します。</p>
            </div>
          </div>
          <div class="record-list">
            ${state.campaigns
              .map((c) => {
                const bRate =
                  Number(c.sent) > 0
                    ? ((Number(c.bounces) / Number(c.sent)) * 100).toFixed(2)
                    : "0.00"
                const cRate =
                  Number(c.sent) > 0
                    ? ((Number(c.complaints) / Number(c.sent)) * 100).toFixed(3)
                    : "0.000"
                const oRate =
                  Number(c.sent) > 0 ? ((Number(c.opens) / Number(c.sent)) * 100).toFixed(1) : "0.0"
                const costUsd = ((Number(c.sent) / 1000) * 0.1).toFixed(2)
                const warn = Number(bRate) >= 5 || Number(cRate) >= 0.1
                return `
                  <div class="record-item ${warn ? "alert-danger" : ""}">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge badge-info">${esc(c.brand)}</span>
                        <span class="badge ${warn ? "badge-danger" : "badge-success"}">${warn ? "SES要注意" : "健全"}</span>
                        <span class="record-meta">${esc(c.date)}</span>
                      </div>
                      <span class="record-meta">SES実費目安：<strong>${costUsd} USD</strong></span>
                    </div>
                    <h3 class="record-name">${esc(c.subject)}</h3>
                    <div class="record-meta">
                      <span>送信：<strong>${Number(c.sent).toLocaleString()}通</strong></span>
                      <span>開封率：<strong>${oRate}%</strong></span>
                      <span>バウンス率：<strong>${bRate}%</strong></span>
                      <span>苦情率：<strong>${cRate}%</strong></span>
                    </div>
                    ${c.memo ? `<p class="record-notes">${esc(c.memo)}</p>` : ""}
                    <div class="record-actions">
                      <button type="button" class="btn btn-sm btn-danger" data-sc-del="${esc(c.id)}">削除</button>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#sc-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.campaigns.unshift({
        id: "sc-" + Date.now(),
        brand: root.querySelector("#sc-brand").value.trim(),
        date: root.querySelector("#sc-date").value || todayIso(),
        subject: root.querySelector("#sc-subject").value.trim(),
        sent: Number(root.querySelector("#sc-sent").value) || 0,
        opens: Number(root.querySelector("#sc-opens").value) || 0,
        clicks: 0,
        bounces: Number(root.querySelector("#sc-bounces").value) || 0,
        complaints: Number(root.querySelector("#sc-complaints").value) || 0,
        memo: root.querySelector("#sc-memo").value.trim(),
      })
      persistState()
      renderCampaignsTab()
      showToast("配信実績とSES試算を更新しました")
    })
    root.querySelectorAll("[data-sc-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.campaigns = state.campaigns.filter((x) => x.id !== btn.getAttribute("data-sc-del"))
        persistState()
        renderCampaignsTab()
        showToast("配信記録を削除しました")
      })
    })
  }

  function renderBrandsTab() {
    const root = document.getElementById("tab-brands")
    if (!root) return

    root.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ ブランド・送信ドメインの追加</h2>
              <p class="card-subtitle">複数ブランドやクライアント別に、SPF／DKIM／DMARCの認証状況を管理します。</p>
            </div>
          </div>
          <form id="br-form">
            <div class="form-group">
              <label class="form-label" for="br-name">ブランド名／事業名</label>
              <input id="br-name" class="form-input" required placeholder="例：新規オンライン講座メルマガ" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="br-domain">送信ドメイン</label>
                <input id="br-domain" class="form-input" required placeholder="例：mail.mybrand.jp" />
              </div>
              <div class="form-group">
                <label class="form-label" for="br-count">保有リスト件数</label>
                <input type="number" id="br-count" class="form-input" min="0" value="3000" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="br-region">Amazon SESリージョン</label>
              <input id="br-region" class="form-input" value="ap-northeast-1（東京）" />
            </div>
            <div class="form-group">
              <label class="form-label" for="br-memo">運用・認証メモ</label>
              <textarea id="br-memo" class="form-textarea" placeholder="本番解除状況やDNS設定メモ"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">ブランドを登録</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🏷️ ブランド別ドメイン認証チェック一覧（${state.brands.length}ブランド）</h2>
              <p class="card-subtitle">Gmail／Yahoo!メール送信者ガイドラインに必須の3認証をワンクリックで管理できます。</p>
            </div>
          </div>
          <div class="record-list">
            ${state.brands
              .map(
                (b) => `
              <div class="record-item">
                <div class="record-top">
                  <div class="record-title-wrap">
                    <h3 class="record-name">${esc(b.name)}</h3>
                    <span class="badge badge-info">${esc(b.fromDomain)}</span>
                  </div>
                  <span class="record-meta">リスト：<strong>${Number(b.listCount).toLocaleString()}件</strong></span>
                </div>
                <div class="btn-row">
                  <button type="button" class="btn btn-sm ${b.spfOk ? "btn-success" : "btn-warning"}" data-br-toggle="${esc(b.id)}:spfOk">SPF：${b.spfOk ? "済" : "未設定"}</button>
                  <button type="button" class="btn btn-sm ${b.dkimOk ? "btn-success" : "btn-warning"}" data-br-toggle="${esc(b.id)}:dkimOk">DKIM：${b.dkimOk ? "済" : "未設定"}</button>
                  <button type="button" class="btn btn-sm ${b.dmarcOk ? "btn-success" : "btn-warning"}" data-br-toggle="${esc(b.id)}:dmarcOk">DMARC：${b.dmarcOk ? "済" : "未設定"}</button>
                </div>
                <div class="record-meta">SESリージョン：<strong>${esc(b.sesRegion)}</strong></div>
                ${b.memo ? `<p class="record-notes">${esc(b.memo)}</p>` : ""}
                <div class="record-actions">
                  <button type="button" class="btn btn-sm btn-danger" data-br-del="${esc(b.id)}">削除</button>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#br-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.brands.unshift({
        id: "br-" + Date.now(),
        name: root.querySelector("#br-name").value.trim(),
        fromDomain: root.querySelector("#br-domain").value.trim(),
        listCount: Number(root.querySelector("#br-count").value) || 0,
        sesRegion: root.querySelector("#br-region").value.trim() || "ap-northeast-1（東京）",
        spfOk: false,
        dkimOk: false,
        dmarcOk: false,
        memo: root.querySelector("#br-memo").value.trim(),
      })
      persistState()
      renderBrandsTab()
      showToast("ブランドを登録しました")
    })
    root.querySelectorAll("[data-br-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [id, key] = (btn.getAttribute("data-br-toggle") || "").split(":")
        const b = state.brands.find((x) => x.id === id)
        if (b && key) {
          b[key] = !b[key]
          persistState()
          renderBrandsTab()
          showToast("認証チェックを更新しました")
        }
      })
    })
    root.querySelectorAll("[data-br-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.brands = state.brands.filter((x) => x.id !== btn.getAttribute("data-br-del"))
        persistState()
        renderBrandsTab()
        showToast("ブランドを削除しました")
      })
    })
  }

  function renderBouncesTab() {
    const root = document.getElementById("tab-bounces")
    if (!root) return

    const q = state.filters.bnQuery.trim().toLowerCase()
    const tp = state.filters.bnType
    const filtered = state.bounces.filter((b) => {
      if (tp !== "all" && b.type !== tp) return false
      if (q && !`${b.email} ${b.brand} ${b.reason}`.toLowerCase().includes(q)) return false
      return true
    })

    root.innerHTML = `
      <div class="alert-box danger">
        重要：Amazon SESは<strong>バウンス率5%以上・苦情率0.1%以上</strong>になると送信一時停止（アカウント審査）の対象になります。ハードバウンス・苦情・解除アドレスは必ず抑止台帳へ入れて再送を防ぎましょう。
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">➕ バウンス・配信停止アドレスの登録</h2>
              <p class="card-subtitle">次回の一斉送信から確実に除外すべきアドレスを台帳化します。</p>
            </div>
          </div>
          <form id="bn-form">
            <div class="form-group">
              <label class="form-label" for="bn-email">除外対象メールアドレス</label>
              <input type="email" id="bn-email" class="form-input" required placeholder="bounced@example.co.jp" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="bn-brand">対象ブランド</label>
                <input id="bn-brand" class="form-input" value="${esc(state.brands[0]?.name || "自社メイン媒体")}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="bn-type">種別</label>
                <select id="bn-type" class="form-select">
                  ${Object.entries(BOUNCE_TYPE)
                    .map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`)
                    .join("")}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="bn-reason">エラー理由・経緯メモ</label>
              <textarea id="bn-reason" class="form-textarea" placeholder="例：550 User unknown / 配信停止リンク押下"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">抑止リストへ登録</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🚫 バウンス・配信停止抑止台帳（${filtered.length}件）</h2>
              <p class="card-subtitle">CSV出力して配信ツールやSESサプレッションリストの照合に使えます。</p>
            </div>
          </div>
          <div class="filter-bar">
            <input id="filter-bn-q" class="form-input" value="${esc(state.filters.bnQuery)}" placeholder="アドレス・ブランド・理由で検索..." />
            <select id="filter-bn-tp" class="form-select">
              <option value="all" ${tp === "all" ? "selected" : ""}>全種別</option>
              ${Object.entries(BOUNCE_TYPE)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${tp === k ? "selected" : ""}>${esc(v.label)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="record-list">
            ${filtered
              .map((b) => {
                const meta = BOUNCE_TYPE[b.type] || BOUNCE_TYPE.hard_bounce
                return `
                  <div class="record-item">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge ${meta.badge}">${esc(meta.label)}</span>
                        <span class="badge badge-info">${esc(b.brand)}</span>
                      </div>
                      <span class="record-meta">${esc(b.date)}</span>
                    </div>
                    <h3 class="record-name">${esc(b.email)}</h3>
                    ${b.reason ? `<p class="record-notes">${esc(b.reason)}</p>` : ""}
                    <div class="record-actions">
                      <button type="button" class="btn btn-sm btn-danger" data-bn-del="${esc(b.id)}">削除</button>
                    </div>
                  </div>
                `
              })
              .join("")}
          </div>
        </div>
      </div>
    `

    root.querySelector("#bn-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.bounces.unshift({
        id: "bn-" + Date.now(),
        date: todayIso(),
        brand: root.querySelector("#bn-brand").value.trim() || "共通",
        email: root.querySelector("#bn-email").value.trim(),
        type: root.querySelector("#bn-type").value,
        reason: root.querySelector("#bn-reason").value.trim(),
        suppressed: true,
      })
      persistState()
      renderBouncesTab()
      showToast("抑止台帳へ登録しました")
    })
    root.querySelector("#filter-bn-q")?.addEventListener("input", (e) => {
      state.filters.bnQuery = e.target.value
      renderBouncesTab()
    })
    root.querySelector("#filter-bn-tp")?.addEventListener("change", (e) => {
      state.filters.bnType = e.target.value
      renderBouncesTab()
    })
    root.querySelectorAll("[data-bn-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bounces = state.bounces.filter((x) => x.id !== btn.getAttribute("data-bn-del"))
        persistState()
        renderBouncesTab()
        showToast("抑止台帳から削除しました")
      })
    })
  }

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

  function csvEscape(v) {
    const s = String(v ?? "")
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  function parseCsvLine(line) {
    const res = []
    let cur = ""
    let q = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (q) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"'
          i++
        } else if (ch === '"') q = false
        else cur += ch
      } else {
        if (ch === '"') q = true
        else if (ch === ",") {
          res.push(cur)
          cur = ""
        } else cur += ch
      }
    }
    res.push(cur)
    return res
  }

  function renderDataTab() {
    const root = document.getElementById("tab-data")
    if (!root) return
    root.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📁 PCフォルダ自動保存（Chrome／Edge）</h2>
              <p class="card-subtitle">ローカルフォルダへ毎回自動書き出ししてデータ消失を防ぎます。</p>
            </div>
          </div>
          <div class="alert-box info">
            現在の保存先：<strong>${
              folderConnected && dirHandle
                ? `PCフォルダ「${esc(dirHandle.name)}/${SAVE_FILENAME}」`
                : "ブラウザ内（localStorage）"
            }</strong>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-data-connect">PCフォルダを接続</button>
            ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning" id="btn-data-reconnect">再接続</button>` : ""}
            ${folderConnected ? `<button type="button" class="btn" id="btn-data-disconnect">解除</button>` : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📊 Excel対応CSV出力・バウンスCSV取込</h2>
              <p class="card-subtitle">配信ログと抑止アドレス一覧をUTF-8 BOM付CSVで出力・一括取込できます。</p>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-csv-sc">配信実績CSV出力</button>
            <button type="button" class="btn btn-accent" id="btn-csv-bn">バウンス台帳CSV出力</button>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="input-csv-bn">バウンスCSVを取り込む（日付,ブランド,メール,種別,理由）</label>
            <input type="file" id="input-csv-bn" accept=".csv,text/csv" class="form-input" />
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">💾 JSONバックアップ＆試算条件設定</h2>
              <p class="card-subtitle">為替レート・サーバー費・比較対象SaaS月額を自社条件に合わせて変更できます。</p>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="set-rate">想定為替（円／USD）</label>
              <input type="number" id="set-rate" class="form-input" value="${Number(state.usdToJpy) || 155}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="set-saas">比較SaaS月額（円）</label>
              <input type="number" id="set-saas" class="form-input" value="${Number(state.compareSaasYen) || 18000}" />
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:12px;">
            <button type="button" class="btn btn-primary" id="btn-save-calc">試算条件を保存</button>
            <button type="button" class="btn" id="btn-json-out">JSONバックアップ保存</button>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="input-json-in">JSONファイルから復元</label>
            <input type="file" id="input-json-in" accept=".json,application/json" class="form-input" />
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🔄 サンプル再投入・データ初期化</h2>
              <p class="card-subtitle">サンプルへ戻すか、全データを空にして自社運用をスタートします。</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-warning" id="btn-reset-sample">サンプル再投入</button>
            <button type="button" class="btn btn-danger" id="btn-clear-all">全データを空にする</button>
          </div>
        </div>
      </div>
    `

    root.querySelector("#btn-data-connect")?.addEventListener("click", connectFolder)
    root.querySelector("#btn-data-reconnect")?.addEventListener("click", reconnectFolder)
    root.querySelector("#btn-data-disconnect")?.addEventListener("click", disconnectFolder)

    root.querySelector("#btn-csv-sc")?.addEventListener("click", () => {
      const h = ["日付", "ブランド", "件名", "送信数", "開封数", "バウンス数", "苦情数", "メモ"]
      const rows = state.campaigns.map((c) =>
        [c.date, c.brand, c.subject, c.sent, c.opens, c.bounces, c.complaints, c.memo]
          .map(csvEscape)
          .join(","),
      )
      downloadFile(
        `sendy-daitai-campaigns-${todayIso()}.csv`,
        "\uFEFF" + [h.join(","), ...rows].join("\r\n"),
        "text/csv;charset=utf-8",
      )
      showToast("配信実績CSVを出力しました")
    })

    root.querySelector("#btn-csv-bn")?.addEventListener("click", () => {
      const h = ["日付", "ブランド", "メールアドレス", "種別", "理由"]
      const rows = state.bounces.map((b) =>
        [b.date, b.brand, b.email, b.type, b.reason].map(csvEscape).join(","),
      )
      downloadFile(
        `sendy-daitai-bounces-${todayIso()}.csv`,
        "\uFEFF" + [h.join(","), ...rows].join("\r\n"),
        "text/csv;charset=utf-8",
      )
      showToast("バウンス台帳CSVを出力しました")
    })

    root.querySelector("#input-csv-bn")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const lines = String(reader.result || "")
          .replace(/^\uFEFF/, "")
          .split(/\r?\n/)
          .filter((l) => l.trim())
        let added = 0
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i])
          if (cols.length < 3 || !cols[2]?.trim()) continue
          state.bounces.unshift({
            id: "bn-csv-" + Date.now() + "-" + i,
            date: (cols[0] || todayIso()).trim(),
            brand: (cols[1] || "CSV取込").trim(),
            email: cols[2].trim(),
            type: BOUNCE_TYPE[cols[3]?.trim()] ? cols[3].trim() : "hard_bounce",
            reason: (cols[4] || "CSV取込").trim(),
            suppressed: true,
          })
          added++
        }
        persistState()
        renderDataTab()
        showToast(`CSVから${added}件の抑止アドレスを取り込みました`)
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    root.querySelector("#btn-save-calc")?.addEventListener("click", () => {
      state.usdToJpy = Math.max(50, Number(root.querySelector("#set-rate").value) || 155)
      state.compareSaasYen = Math.max(0, Number(root.querySelector("#set-saas").value) || 18000)
      persistState()
      showToast("SES試算条件を保存しました")
    })

    root.querySelector("#btn-json-out")?.addEventListener("click", () => {
      downloadFile(
        `sendy-daitai-backup-${todayIso()}.json`,
        JSON.stringify(state, null, 2),
        "application/json",
      )
      showToast("JSONバックアップを保存しました")
    })

    root.querySelector("#input-json-in")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"))
          if (!Array.isArray(parsed.campaigns) || !Array.isArray(parsed.bounces))
            throw new Error("invalid")
          state = { ...createDefaultState(), ...parsed }
          persistState()
          renderAll()
          showToast("JSONバックアップから復元しました")
        } catch {
          showToast("JSON形式が正しくありません")
        }
      }
      reader.readAsText(file, "utf-8")
      e.target.value = ""
    })

    root.querySelector("#btn-reset-sample")?.addEventListener("click", () => {
      if (!window.confirm("サンプルデータを再投入しますか？")) return
      state = createDefaultState()
      state.activeTab = "data"
      persistState()
      renderAll()
      showToast("サンプルデータを再投入しました")
    })

    root.querySelector("#btn-clear-all")?.addEventListener("click", () => {
      if (!window.confirm("全データを空にしますか？")) return
      state.campaigns = []
      state.brands = []
      state.bounces = []
      persistState()
      renderAll()
      showToast("全データを初期化しました")
    })
  }

  function switchTab(tabId) {
    state.activeTab = tabId
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabId}`)
    })
    if (tabId === "campaigns") renderCampaignsTab()
    else if (tabId === "brands") renderBrandsTab()
    else if (tabId === "bounces") renderBouncesTab()
    else if (tabId === "data") renderDataTab()
  }

  function renderAll() {
    renderStorageBar()
    switchTab(state.activeTab || "campaigns")
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab") || "campaigns"))
  })

  renderAll()
  initFolderHandle()
})()
