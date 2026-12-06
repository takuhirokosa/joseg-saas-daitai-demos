;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_flipdesk_daitai_v1"
  const FS_DB_NAME = "flipdesk-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "flipdesk-daitai-data.json"

  const TARGET_LABELS = {
    first_visit: "初回訪問者",
    cart_threshold: "カート金額（送料無料あと少し）",
    exit_cart: "カート画面の離脱防止",
    sns_referrer: "SNS流入（Instagram等）",
    repeat_visitor: "2回目以降の再訪問者",
  }

  function getTodayIso() {
    return new Date().toISOString().slice(0, 10)
  }

  function formatYen(n) {
    return `${Math.round(Number(n) || 0).toLocaleString("ja-JP")}円`
  }

  function createSampleCampaigns() {
    return [
      {
        id: "ec-1",
        name: "初回訪問者限定・500円OFFウェルカムクーポン",
        targetType: "first_visit",
        pagePath: "/",
        freeShipThreshold: 0,
        badgeText: "初回限定特典",
        headline: "はじめての方へ 500円OFFクーポン進呈中！",
        body: "税込3,980円以上のご注文で今すぐ使えます。決済画面で下のコードをご入力ください。",
        couponCode: "WELCOME500",
        ctaLabel: "人気商品ランキングを見る",
        ctaUrl: "/collections/ranking",
        active: true,
        monthlyImpressions: 6200,
        couponUsed: 118,
        estSalesYen: 566400,
      },
      {
        id: "ec-2",
        name: "送料無料ライン（5,500円）あと少し！ついで買い案内",
        targetType: "cart_threshold",
        pagePath: "/cart",
        freeShipThreshold: 5500,
        badgeText: "送料無料ガイド",
        headline: "あと {{残額}} 円で送料無料になります！",
        body: "送料660円を浮かすなら、1,000円以下の定番プチギフト・お試し品を追加するのがお得です。",
        couponCode: "",
        ctaLabel: "1,000円以下の追加おすすめ品",
        ctaUrl: "/collections/under-1000",
        active: true,
        monthlyImpressions: 2480,
        couponUsed: 94,
        estSalesYen: 214000,
      },
      {
        id: "ec-3",
        name: "カート画面の離脱防止・今だけ送料無料コード",
        targetType: "exit_cart",
        pagePath: "/cart",
        freeShipThreshold: 0,
        badgeText: "カゴ落ち防止",
        headline: "ちょっと待って！本日限定で送料無料でお届け",
        body: "迷われている商品はありませんか？今すぐ使える送料無料コードをお渡しします。",
        couponCode: "FREESHIP24",
        ctaLabel: "コードをコピーして購入へ",
        ctaUrl: "/checkout",
        active: true,
        monthlyImpressions: 920,
        couponUsed: 41,
        estSalesYen: 241900,
      },
      {
        id: "ec-4",
        name: "Instagram流入ユーザー向け・10%OFF限定バナー",
        targetType: "sns_referrer",
        pagePath: "/products",
        freeShipThreshold: 0,
        badgeText: "SNSフォロワー特典",
        headline: "Instagramからご来店ありがとうございます！",
        body: "フォロワー様限定の10%OFFクーポンをご用意しました。対象アイテム全品に使えます。",
        couponCode: "IG10OFF",
        ctaLabel: "対象アイテムを見る",
        ctaUrl: "/collections/sns-special",
        active: true,
        monthlyImpressions: 3150,
        couponUsed: 63,
        estSalesYen: 340200,
      },
      {
        id: "ec-5",
        name: "休止中：月末ポイント2倍キャンペーン告知",
        targetType: "repeat_visitor",
        pagePath: "/",
        freeShipThreshold: 0,
        badgeText: "リピーター特典",
        headline: "月末3日間限定・会員ポイント2倍キャンペーン",
        body: "まとめ買いのチャンス！30日23:59までのご注文が対象です。",
        couponCode: "POINT2X",
        ctaLabel: "キャンペーン詳細",
        ctaUrl: "/pages/campaign",
        active: false,
        monthlyImpressions: 1800,
        couponUsed: 29,
        estSalesYen: 159500,
      },
    ]
  }

  function createSampleCoupons() {
    return [
      {
        id: "cp-1",
        code: "WELCOME500",
        discountLabel: "500円OFF",
        minOrderYen: 3980,
        expiryDate: "2026-12-31",
        usedCount: 118,
        memo: "初回購入限定（1人1回）",
      },
      {
        id: "cp-2",
        code: "FREESHIP24",
        discountLabel: "送料無料（660円相当）",
        minOrderYen: 2000,
        expiryDate: "2026-12-31",
        usedCount: 41,
        memo: "カート離脱防止ポップアップ専用",
      },
      {
        id: "cp-3",
        code: "IG10OFF",
        discountLabel: "10%OFF",
        minOrderYen: 3000,
        expiryDate: "2026-12-31",
        usedCount: 63,
        memo: "Instagram経由の流入計測用",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "campaigns",
      campaigns: createSampleCampaigns(),
      coupons: createSampleCoupons(),
      selectedCampaignId: "ec-2",
      simCartYen: 4200,
      roi: {
        monthlyPv: 35000,
        aovYen: 5200,
        baseCvr: 1.5,
        liftPct: 12,
      },
      filters: {
        query: "",
        status: "all",
        targetType: "all",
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
        roi: { ...base.roi, ...(parsed.roi || {}) },
        filters: { ...base.filters, ...(parsed.filters || {}) },
        campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : base.campaigns,
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : base.coupons,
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
      showToast("ブラウザ保存に失敗しました。")
    }
    if (folderConnected && dirHandle) {
      try {
        await writeStateToFolder()
      } catch {
        folderConnected = false
        folderNeedsReconnect = true
        showToast("PCフォルダへの自動書き込みに失敗しました。")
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
          if (parsed && Array.isArray(parsed.campaigns)) {
            state = { ...createDefaultState(), ...parsed }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            renderAll()
          }
        } catch {
          // ignore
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

  async function copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(message || "コピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "コピーしました")
      } catch {
        showToast("コピーに失敗しました。")
      }
      document.body.removeChild(ta)
    }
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
    if (!fsSupported) return showToast("このブラウザはフォルダ自動保存に非対応です。")
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" })
      folderConnected = true
      folderNeedsReconnect = false
      await saveHandleToDb(dirHandle).catch(() => {})
      await writeStateToFolder()
      showToast(`フォルダ「${dirHandle.name}」と自動保存連携しました`)
      renderStorageBar()
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ連携に失敗しました。")
    }
  }

  async function reconnectFolder() {
    if (!dirHandle) return connectFolder()
    try {
      const perm = await dirHandle.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        folderConnected = true
        folderNeedsReconnect = false
        await writeStateToFolder()
        showToast(`フォルダ「${dirHandle.name}」へ再接続しました`)
        renderStorageBar()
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
    showToast("PCフォルダ連携を解除しました")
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
      statusText = `保存先：PCフォルダ「${escapeHtml(dirHandle.name)}」は再接続が必要です`
    }
    if (lastSavedAt) statusText += `（最終保存 ${lastSavedAt}）`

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
    const cBtn = document.getElementById("btn-connect-folder")
    if (cBtn) cBtn.addEventListener("click", connectFolder)
    const rBtn = document.getElementById("btn-reconnect-folder")
    if (rBtn) rBtn.addEventListener("click", reconnectFolder)
    const dBtn = document.getElementById("btn-disconnect-folder")
    if (dBtn) dBtn.addEventListener("click", disconnectFolder)
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openCampaignModal(campaignId) {
    const editing = campaignId ? state.campaigns.find((c) => c.id === campaignId) : null
    const c = editing || {
      id: "",
      name: "",
      targetType: "first_visit",
      pagePath: "/",
      freeShipThreshold: 5500,
      badgeText: "限定特典",
      headline: "",
      body: "",
      couponCode: "",
      ctaLabel: "対象商品を見る",
      ctaUrl: "/collections/all",
      active: true,
      monthlyImpressions: 0,
      couponUsed: 0,
      estSalesYen: 0,
    }
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${editing ? "EC接客ルールを編集" : "新しいEC接客ルールを作成"}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="campaign-form">
          <div class="form-group">
            <label class="form-label" for="cp-name">ルール名 *</label>
            <input id="cp-name" class="form-input" required value="${escapeHtml(c.name)}" placeholder="例：初回訪問者向け500円OFFクーポン" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cp-target">ターゲティング条件</label>
              <select id="cp-target" class="form-select">
                <option value="first_visit" ${c.targetType === "first_visit" ? "selected" : ""}>初回訪問者</option>
                <option value="cart_threshold" ${c.targetType === "cart_threshold" ? "selected" : ""}>カート金額（送料無料あと少し）</option>
                <option value="exit_cart" ${c.targetType === "exit_cart" ? "selected" : ""}>カート画面の離脱防止</option>
                <option value="sns_referrer" ${c.targetType === "sns_referrer" ? "selected" : ""}>SNS流入（Instagram等）</option>
                <option value="repeat_visitor" ${c.targetType === "repeat_visitor" ? "selected" : ""}>2回目以降の再訪問者</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="cp-path">表示ページURLパス</label>
              <input id="cp-path" class="form-input" value="${escapeHtml(c.pagePath)}" placeholder="例：/cart" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cp-badge">上部ラベル</label>
              <input id="cp-badge" class="form-input" value="${escapeHtml(c.badgeText)}" placeholder="例：初回限定特典" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cp-code">表示するクーポンコード（任意）</label>
              <input id="cp-code" class="form-input" value="${escapeHtml(c.couponCode)}" placeholder="例：WELCOME500" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-ship">送料無料ライン金額（円・送料無料案内時のみ）</label>
            <input id="cp-ship" type="number" min="0" step="100" class="form-input" value="${Number(c.freeShipThreshold) || 0}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-head">見出しコピー *</label>
            <input id="cp-head" class="form-input" required value="${escapeHtml(c.headline)}" placeholder="例：あと {{残額}} 円で送料無料になります！" />
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-body">説明文</label>
            <textarea id="cp-body" class="form-textarea">${escapeHtml(c.body)}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cp-cta">ボタン文言</label>
              <input id="cp-cta" class="form-input" value="${escapeHtml(c.ctaLabel)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cp-url">遷移先URL</label>
              <input id="cp-url" class="form-input" value="${escapeHtml(c.ctaUrl)}" />
            </div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${editing ? "変更を保存" : "ルールを登録"}</button>
          </div>
        </form>
      </div>
    `
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("campaign-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const payload = {
        id: editing ? editing.id : `ec-${Date.now()}`,
        name: document.getElementById("cp-name").value.trim(),
        targetType: document.getElementById("cp-target").value,
        pagePath: document.getElementById("cp-path").value.trim() || "/",
        freeShipThreshold: Math.max(0, Number(document.getElementById("cp-ship").value) || 0),
        badgeText: document.getElementById("cp-badge").value.trim() || "お知らせ",
        headline: document.getElementById("cp-head").value.trim(),
        body: document.getElementById("cp-body").value.trim(),
        couponCode: document.getElementById("cp-code").value.trim().toUpperCase(),
        ctaLabel: document.getElementById("cp-cta").value.trim() || "詳しく見る",
        ctaUrl: document.getElementById("cp-url").value.trim() || "#",
        active: editing ? editing.active : true,
        monthlyImpressions: editing ? editing.monthlyImpressions : 0,
        couponUsed: editing ? editing.couponUsed : 0,
        estSalesYen: editing ? editing.estSalesYen : 0,
      }
      if (!payload.name || !payload.headline) return
      if (editing) {
        state.campaigns = state.campaigns.map((x) => (x.id === editing.id ? payload : x))
        showToast("EC接客ルールを更新しました")
      } else {
        state.campaigns.unshift(payload)
        state.selectedCampaignId = payload.id
        showToast("新しいEC接客ルールを登録しました")
      }
      closeModal()
      persistState()
      renderAll()
    })
  }

  function openCouponModal() {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">クーポン台帳へ新規追加</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="coupon-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="nc-code">クーポンコード *</label>
              <input id="nc-code" class="form-input" required placeholder="例：SUMMER10" />
            </div>
            <div class="form-group">
              <label class="form-label" for="nc-disc">割引内容 *</label>
              <input id="nc-disc" class="form-input" required placeholder="例：10%OFF / 500円OFF" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="nc-min">最低注文金額（円）</label>
              <input id="nc-min" type="number" min="0" step="100" class="form-input" value="3000" />
            </div>
            <div class="form-group">
              <label class="form-label" for="nc-exp">有効期限</label>
              <input id="nc-exp" type="date" class="form-input" value="2026-12-31" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="nc-memo">利用条件メモ</label>
            <input id="nc-memo" class="form-input" placeholder="例：初回購入のみ・他クーポン併用不可" />
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">クーポンを登録</button>
          </div>
        </form>
      </div>
    `
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("coupon-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const item = {
        id: `cp-${Date.now()}`,
        code: document.getElementById("nc-code").value.trim().toUpperCase(),
        discountLabel: document.getElementById("nc-disc").value.trim(),
        minOrderYen: Math.max(0, Number(document.getElementById("nc-min").value) || 0),
        expiryDate: document.getElementById("nc-exp").value,
        usedCount: 0,
        memo: document.getElementById("nc-memo").value.trim(),
      }
      if (!item.code || !item.discountLabel) return
      state.coupons.unshift(item)
      closeModal()
      persistState()
      renderCouponsTab()
      showToast("クーポンを台帳へ追加しました")
    })
  }

  function renderHeadlineWithCart(c) {
    if (c.targetType === "cart_threshold" && c.freeShipThreshold > 0) {
      const rem = Math.max(0, c.freeShipThreshold - (Number(state.simCartYen) || 0))
      if (rem === 0) return "送料無料ライン達成！そのままお得にご注文いただけます"
      return c.headline.replace(/\{\{残額\}\}/g, rem.toLocaleString("ja-JP"))
    }
    return c.headline
  }

  function buildEcEmbedTag(c) {
    const headlineText = renderHeadlineWithCart(c)
    let condition = `setTimeout(openPopup, 2500);`
    if (c.targetType === "first_visit") {
      condition = `if (!localStorage.getItem("ec_visited_before")) { localStorage.setItem("ec_visited_before", "1"); setTimeout(openPopup, 3000); }`
    } else if (c.targetType === "repeat_visitor") {
      condition = `var n = Number(localStorage.getItem("ec_visit_cnt") || "0") + 1; localStorage.setItem("ec_visit_cnt", String(n)); if (n >= 2) setTimeout(openPopup, 2000);`
    } else if (c.targetType === "exit_cart") {
      condition = `document.addEventListener("mouseout", function onEx(e) { if (e.clientY <= 0) { document.removeEventListener("mouseout", onEx); openPopup(); } });`
    } else if (c.targetType === "sns_referrer") {
      condition = `if (/instagram|t\\.co|facebook|tiktok/i.test(document.referrer + location.search)) setTimeout(openPopup, 2000);`
    }

    return `<script>
/* 自社EC Web接客ポップアップ（${c.name}）※月額0円・外部サーバー依存なし */
(function () {
  var key = "ec_banner_${c.id}";
  if (sessionStorage.getItem(key)) return;
  if (${JSON.stringify(c.pagePath)} !== "/" && location.pathname.indexOf(${JSON.stringify(c.pagePath)}) === -1) return;
  function openPopup() {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    var el = document.createElement("div");
    el.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:9999;max-width:330px;width:calc(100vw - 32px);background:#fff;border:2px solid #c2410c;border-radius:12px;padding:15px;box-shadow:0 10px 24px rgba(0,0,0,.18);font-family:sans-serif;color:#1e293b;";
    var badge = document.createElement("div");
    badge.textContent = ${JSON.stringify(c.badgeText)};
    badge.style.cssText = "display:inline-block;background:#fff1e8;color:#c2410c;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;margin-bottom:6px;";
    var title = document.createElement("div");
    title.textContent = ${JSON.stringify(headlineText)};
    title.style.cssText = "font-size:15px;font-weight:800;margin-bottom:6px;";
    var desc = document.createElement("div");
    desc.textContent = ${JSON.stringify(c.body)};
    desc.style.cssText = "font-size:13px;color:#57534e;margin-bottom:10px;line-height:1.5;";
    el.append(badge, title, desc);
    ${
      c.couponCode
        ? `var codeBox = document.createElement("div");
    codeBox.textContent = "クーポンコード: " + ${JSON.stringify(c.couponCode)};
    codeBox.style.cssText = "border:1.5px dashed #c2410c;background:#fff1e8;color:#c2410c;padding:7px 10px;border-radius:8px;font-weight:800;font-size:13px;margin-bottom:10px;text-align:center;";
    el.appendChild(codeBox);`
        : ""
    }
    var a = document.createElement("a");
    a.href = ${JSON.stringify(c.ctaUrl)};
    a.textContent = ${JSON.stringify(c.ctaLabel)};
    a.style.cssText = "display:inline-block;background:#c2410c;color:#fff;padding:7px 14px;border-radius:7px;font-size:13px;font-weight:700;text-decoration:none;margin-right:8px;";
    var cls = document.createElement("button");
    cls.type = "button";
    cls.textContent = "閉じる";
    cls.style.cssText = "border:1px solid #d6d3d1;background:#fff;color:#44403c;padding:6px 10px;border-radius:7px;font-size:12px;cursor:pointer;";
    cls.onclick = function () { el.remove(); };
    el.append(a, cls);
    document.body.appendChild(el);
  }
  ${condition}
})();
</script>`
  }

  // Tab 1: Campaigns
  function renderCampaignsTab() {
    const panel = document.getElementById("tab-campaigns")
    const activeCount = state.campaigns.filter((c) => c.active).length
    const totalSales = state.campaigns.reduce((s, c) => s + (Number(c.estSalesYen) || 0), 0)
    const totalUsed = state.campaigns.reduce((s, c) => s + (Number(c.couponUsed) || 0), 0)
    const totalImp = state.campaigns.reduce((s, c) => s + (Number(c.monthlyImpressions) || 0), 0)

    const q = (state.filters.query || "").trim().toLowerCase()
    const filtered = state.campaigns.filter((c) => {
      if (state.filters.status === "active" && !c.active) return false
      if (state.filters.status === "paused" && c.active) return false
      if (state.filters.targetType !== "all" && c.targetType !== state.filters.targetType)
        return false
      if (q) {
        const hay = `${c.name} ${c.headline} ${c.couponCode} ${c.pagePath}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">稼働中のEC接客ルール</div>
          <div class="kpi-value primary">${activeCount}本</div>
          <div class="kpi-sub">登録計 ${state.campaigns.length}本（本数無制限）</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">月間経由売上（目安）</div>
          <div class="kpi-value success">${formatYen(totalSales)}</div>
          <div class="kpi-sub">クーポン・案内経由の試算計</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">クーポン・案内反応数</div>
          <div class="kpi-value accent">${totalUsed}件</div>
          <div class="kpi-sub">累計表示 ${totalImp.toLocaleString("ja-JP")}回</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">ツール月額固定費</div>
          <div class="kpi-value">0円</div>
          <div class="kpi-sub">自社埋込タグなら80万PV超も追加費なし</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ECクーポン＆カゴ落ち防止・接客ルール一覧</h2>
            <p class="card-subtitle">初回クーポン・送料無料ライン・カート離脱防止・SNS流入別の接客バナーを管理します</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-add-campaign">＋ 新規EC接客ルール</button>
          </div>
        </div>

        <div class="filter-bar">
          <input id="ec-search" class="form-input" placeholder="ルール名・クーポンコード・URLで検索..." value="${escapeHtml(state.filters.query)}" />
          <select id="ec-status-filter" class="form-select" aria-label="ステータス絞込">
            <option value="all" ${state.filters.status === "all" ? "selected" : ""}>全ステータス</option>
            <option value="active" ${state.filters.status === "active" ? "selected" : ""}>稼働中のみ</option>
            <option value="paused" ${state.filters.status === "paused" ? "selected" : ""}>休止中のみ</option>
          </select>
          <select id="ec-target-filter" class="form-select" aria-label="ターゲット絞込">
            <option value="all" ${state.filters.targetType === "all" ? "selected" : ""}>全ターゲティング</option>
            <option value="first_visit" ${state.filters.targetType === "first_visit" ? "selected" : ""}>初回訪問者</option>
            <option value="cart_threshold" ${state.filters.targetType === "cart_threshold" ? "selected" : ""}>送料無料ライン案内</option>
            <option value="exit_cart" ${state.filters.targetType === "exit_cart" ? "selected" : ""}>カート離脱防止</option>
            <option value="sns_referrer" ${state.filters.targetType === "sns_referrer" ? "selected" : ""}>SNS流入</option>
            <option value="repeat_visitor" ${state.filters.targetType === "repeat_visitor" ? "selected" : ""}>再訪問者</option>
          </select>
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state"><h3>該当する接客ルールがありません</h3></div>`
            : `<div class="record-list">
                ${filtered
                  .map(
                    (c) => `
                  <div class="record-item">
                    <div class="record-top">
                      <div class="record-title-wrap">
                        <span class="badge ${c.active ? "badge-success" : "badge-muted"}">${c.active ? "稼働中" : "休止中"}</span>
                        <span class="badge badge-primary">${TARGET_LABELS[c.targetType] || c.targetType}</span>
                        ${c.couponCode ? `<span class="badge badge-accent">コード: ${escapeHtml(c.couponCode)}</span>` : ""}
                        <h3 class="record-name">${escapeHtml(c.name)}</h3>
                      </div>
                    </div>
                    <div class="record-meta">
                      <span>対象URL：<strong>${escapeHtml(c.pagePath)}</strong></span>
                      <span>月間表示目安：<strong>${Number(c.monthlyImpressions).toLocaleString("ja-JP")}回</strong></span>
                      <span>利用・反応：<strong>${Number(c.couponUsed)}件</strong></span>
                      <span>経由売上目安：<strong>${formatYen(c.estSalesYen)}</strong></span>
                    </div>
                    <p class="record-notes"><strong>コピー：</strong>${escapeHtml(c.headline)} ／ ${escapeHtml(c.body)}</p>
                    <div class="record-actions">
                      <button type="button" class="btn btn-sm" data-toggle-ec="${escapeHtml(c.id)}">${c.active ? "⏸ 休止" : "▶ 稼働"}</button>
                      <button type="button" class="btn btn-primary btn-sm" data-open-sim="${escapeHtml(c.id)}">🎨 試作＆タグ発行</button>
                      <button type="button" class="btn btn-sm" data-edit-ec="${escapeHtml(c.id)}">編集</button>
                      <button type="button" class="btn btn-danger btn-sm" data-del-ec="${escapeHtml(c.id)}">削除</button>
                    </div>
                  </div>
                `,
                  )
                  .join("")}
              </div>`
        }
      </div>
    `

    document
      .getElementById("btn-add-campaign")
      .addEventListener("click", () => openCampaignModal(null))
    document.getElementById("ec-search").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderCampaignsTab()
    })
    document.getElementById("ec-status-filter").addEventListener("change", (e) => {
      state.filters.status = e.target.value
      renderCampaignsTab()
    })
    document.getElementById("ec-target-filter").addEventListener("change", (e) => {
      state.filters.targetType = e.target.value
      renderCampaignsTab()
    })
    panel.querySelectorAll("[data-toggle-ec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = state.campaigns.find((x) => x.id === btn.getAttribute("data-toggle-ec"))
        if (!c) return
        c.active = !c.active
        persistState()
        renderCampaignsTab()
        showToast(c.active ? "接客ルールを稼働にしました" : "接客ルールを休止にしました")
      })
    })
    panel.querySelectorAll("[data-open-sim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCampaignId = btn.getAttribute("data-open-sim")
        switchTab("simulator")
      })
    })
    panel.querySelectorAll("[data-edit-ec]").forEach((btn) => {
      btn.addEventListener("click", () => openCampaignModal(btn.getAttribute("data-edit-ec")))
    })
    panel.querySelectorAll("[data-del-ec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("このEC接客ルールを削除しますか？")) return
        const id = btn.getAttribute("data-del-ec")
        state.campaigns = state.campaigns.filter((x) => x.id !== id)
        if (state.selectedCampaignId === id) {
          state.selectedCampaignId = state.campaigns[0] ? state.campaigns[0].id : ""
        }
        persistState()
        renderAll()
        showToast("ルールを削除しました")
      })
    })
  }

  // Tab 2: Banner Simulator & Tag Generator
  function renderSimulatorTab() {
    const panel = document.getElementById("tab-simulator")
    if (state.campaigns.length === 0) {
      panel.innerHTML = `<div class="card"><div class="empty-state"><h3>接客ルールがまだありません</h3></div></div>`
      return
    }
    const c = state.campaigns.find((x) => x.id === state.selectedCampaignId) || state.campaigns[0]
    state.selectedCampaignId = c.id
    const resolvedHeadline = renderHeadlineWithCart(c)
    const snippet = buildEcEmbedTag(c)

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">EC接客バナー実寸シミュレーター</h2>
              <p class="card-subtitle">カート金額を変えると送料無料ラインの残額表示もリアルタイムに変わります</p>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="sim-campaign-select">プレビューする接客ルール</label>
            <select id="sim-campaign-select" class="form-select">
              ${state.campaigns
                .map(
                  (x) =>
                    `<option value="${escapeHtml(x.id)}" ${x.id === c.id ? "selected" : ""}>${escapeHtml(x.name)}</option>`,
                )
                .join("")}
            </select>
          </div>

          ${
            c.targetType === "cart_threshold"
              ? `
            <div class="form-group">
              <label class="form-label" for="sim-cart-yen">テスト用：現在のカート金額（円）※送料無料ライン ${formatYen(c.freeShipThreshold)}</label>
              <input id="sim-cart-yen" type="number" min="0" step="100" class="form-input" value="${Number(state.simCartYen) || 0}" />
            </div>
          `
              : ""
          }

          <div class="ec-stage">
            <div class="ec-stage-bar">https://your-ec-shop.example.jp${escapeHtml(c.pagePath)}</div>
            <div class="ec-stage-body">
              <div style="font-size:0.8rem;color:var(--text-muted);">
                条件：<strong>${TARGET_LABELS[c.targetType] || c.targetType}</strong>
              </div>
              <div class="ec-popup-card">
                <span class="ec-popup-badge">${escapeHtml(c.badgeText)}</span>
                <h3 class="ec-popup-title">${escapeHtml(resolvedHeadline)}</h3>
                <p class="ec-popup-body">${escapeHtml(c.body)}</p>
                ${
                  c.couponCode
                    ? `
                  <div class="coupon-pill">
                    <span>${escapeHtml(c.couponCode)}</span>
                    <button type="button" class="btn btn-sm btn-primary" id="btn-copy-preview-code">コピー</button>
                  </div>
                `
                    : ""
                }
                <div class="btn-row">
                  <span class="btn btn-primary btn-sm" style="pointer-events:none;">${escapeHtml(c.ctaLabel)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">自社EC埋込用・軽量JavaScriptタグ</h2>
              <p class="card-subtitle">Shopify／MakeShop／カラーミー／WordPressのフッター欄へ貼るだけで動作します</p>
            </div>
          </div>
          <textarea class="code-block" readonly>${escapeHtml(snippet)}</textarea>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary" id="btn-copy-ec-tag">📋 埋込タグをコピー</button>
            <button type="button" class="btn btn-sm" id="btn-edit-sim-campaign">このルールを編集</button>
          </div>
          <p class="form-hint">※ クーポン割引の適用判定自体は、お使いのECカート管理画面側で同一コードを作成してご利用ください。</p>
        </div>
      </div>
    `

    document.getElementById("sim-campaign-select").addEventListener("change", (e) => {
      state.selectedCampaignId = e.target.value
      persistState()
      renderSimulatorTab()
    })
    const cartInput = document.getElementById("sim-cart-yen")
    if (cartInput) {
      cartInput.addEventListener("input", (e) => {
        state.simCartYen = Math.max(0, Number(e.target.value) || 0)
        persistState()
        renderSimulatorTab()
      })
    }
    const copyCodeBtn = document.getElementById("btn-copy-preview-code")
    if (copyCodeBtn) {
      copyCodeBtn.addEventListener("click", () => {
        copyToClipboard(c.couponCode, `クーポンコード「${c.couponCode}」をコピーしました`)
      })
    }
    document.getElementById("btn-copy-ec-tag").addEventListener("click", () => {
      copyToClipboard(snippet, "自社EC埋込用タグをコピーしました")
    })
    document.getElementById("btn-edit-sim-campaign").addEventListener("click", () => {
      openCampaignModal(c.id)
    })
  }

  // Tab 3: Coupons & ROI Simulator
  function renderCouponsTab() {
    const panel = document.getElementById("tab-coupons")
    const r = state.roi
    const baseOrders = (Number(r.monthlyPv) || 0) * ((Number(r.baseCvr) || 0) / 100) * 0.25
    const extraOrders = baseOrders * ((Number(r.liftPct) || 0) / 100)
    const extraSales = extraOrders * (Number(r.aovYen) || 0)
    const flipdeskYearCost = 50000 + 50000 * 12 // 初期5万＋月額5万×12（税抜目安）
    const selfYearCost = 0

    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Flipdesk（月額5万円）対比・ROI試算機</h2>
              <p class="card-subtitle">自社ECの月間PVと客単価から、初年度コスト差を自動試算します</p>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="roi-pv">月間PV数</label>
              <input id="roi-pv" type="number" min="1000" step="5000" class="form-input" value="${Number(r.monthlyPv) || 35000}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="roi-aov">平均注文単価（円）</label>
              <input id="roi-aov" type="number" min="500" step="500" class="form-input" value="${Number(r.aovYen) || 5200}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="roi-cvr">現在の購入率（%）</label>
              <input id="roi-cvr" type="number" min="0.1" max="20" step="0.1" class="form-input" value="${Number(r.baseCvr) || 1.5}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="roi-lift">接客による改善見込（%）</label>
              <input id="roi-lift" type="number" min="1" max="50" step="1" class="form-input" value="${Number(r.liftPct) || 12}" />
            </div>
          </div>

          <div class="roi-box">
            <div class="roi-row"><span>想定される月間追加売上（目安）</span><strong>＋${formatYen(extraSales)} / 月</strong></div>
            <div class="roi-row"><span>Flipdesk標準プラン初年度目安（初期5万＋月5万×12・税抜）</span><strong>${formatYen(flipdeskYearCost)} / 年</strong></div>
            <div class="roi-row"><span>AI自作・自社埋込タグ運用（ツール固定費）</span><strong style="color:var(--success);">${formatYen(selfYearCost)} / 年</strong></div>
            <div class="roi-row" style="border-top:1px solid #fdba74;padding-top:6px;margin-top:6px;">
              <span>初年度固定費の差額目安</span><strong style="color:var(--primary);">${formatYen(flipdeskYearCost - selfYearCost)} 削減</strong>
            </div>
          </div>
          <p class="form-hint">※ 1訪問あたり平均4PV換算の簡易試算です。80万PV超やコンサル支援追加時はFlipdesk側の費用がさらに上乗せされます。</p>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">発行クーポンコード台帳（${state.coupons.length}件）</h2>
              <p class="card-subtitle">ECカート側と照合するコード・割引条件・有効期限を一覧管理</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-coupon">＋ クーポン追加</button>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>コード</th>
                  <th>割引内容</th>
                  <th class="text-right">最低金額</th>
                  <th>有効期限</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${state.coupons
                  .map(
                    (cp) => `
                  <tr>
                    <td><strong>${escapeHtml(cp.code)}</strong><div style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(cp.memo)}</div></td>
                    <td>${escapeHtml(cp.discountLabel)}</td>
                    <td class="text-right">${formatYen(cp.minOrderYen)}</td>
                    <td style="white-space:nowrap;">${escapeHtml(cp.expiryDate)}</td>
                    <td style="white-space:nowrap;">
                      <button type="button" class="btn btn-sm" data-copy-cp="${escapeHtml(cp.code)}">コピー</button>
                      <button type="button" class="btn btn-danger btn-sm" data-del-cp="${escapeHtml(cp.id)}">削除</button>
                    </td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `

    const bindRoi = (id, key) => {
      document.getElementById(id).addEventListener("change", (e) => {
        state.roi[key] = Number(e.target.value) || 0
        persistState()
        renderCouponsTab()
      })
    }
    bindRoi("roi-pv", "monthlyPv")
    bindRoi("roi-aov", "aovYen")
    bindRoi("roi-cvr", "baseCvr")
    bindRoi("roi-lift", "liftPct")

    document.getElementById("btn-add-coupon").addEventListener("click", openCouponModal)
    panel.querySelectorAll("[data-copy-cp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.getAttribute("data-copy-cp")
        copyToClipboard(code, `コード「${code}」をコピーしました`)
      })
    })
    panel.querySelectorAll("[data-del-cp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.confirm("このクーポンを台帳から削除しますか？")) return
        const id = btn.getAttribute("data-del-cp")
        state.coupons = state.coupons.filter((x) => x.id !== id)
        persistState()
        renderCouponsTab()
        showToast("クーポンを削除しました")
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
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザではブラウザ内保存（localStorage）が使われます。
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
            EC接客ルール一覧やクーポンコード台帳をExcel対応のUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-accent btn-sm" id="btn-export-ec-csv">EC接客ルールCSV</button>
            <button type="button" class="btn btn-sm" id="btn-export-cp-csv">クーポン台帳CSV</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">
            全EC接客ルールとクーポン台帳・ROI設定をまとめてJSON形式で保存・復元できます。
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
            中小ECショップ向けサンプル（接客ルール5本・クーポン3件）を復元するか、全データを0件へ初期化します。
          </p>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-warning btn-sm" id="btn-restore-sample">サンプルを復元</button>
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

    document.getElementById("btn-export-ec-csv").addEventListener("click", () => {
      const headers = [
        "ルール名",
        "状態",
        "ターゲティング",
        "対象URL",
        "クーポンコード",
        "見出し",
        "月間表示目安",
        "利用数",
        "経由売上目安",
      ]
      const rows = state.campaigns.map((c) => [
        c.name,
        c.active ? "稼働中" : "休止中",
        TARGET_LABELS[c.targetType] || c.targetType,
        c.pagePath,
        c.couponCode,
        c.headline,
        c.monthlyImpressions,
        c.couponUsed,
        c.estSalesYen,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`flipdesk-campaigns-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("EC接客ルールCSVをダウンロードしました")
    })

    document.getElementById("btn-export-cp-csv").addEventListener("click", () => {
      const headers = ["クーポンコード", "割引内容", "最低注文金額", "有効期限", "利用回数", "メモ"]
      const rows = state.coupons.map((cp) => [
        cp.code,
        cp.discountLabel,
        cp.minOrderYen,
        cp.expiryDate,
        cp.usedCount,
        cp.memo,
      ])
      const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(`flipdesk-coupons-${stamp}.csv`, csv, "text/csv;charset=utf-8")
      showToast("クーポン台帳CSVをダウンロードしました")
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const stamp = getTodayIso().replace(/-/g, "")
      downloadFile(
        `flipdesk-daitai-backup-${stamp}.json`,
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
        if (!parsed || !Array.isArray(parsed.campaigns)) {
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
      if (!window.confirm("現在のデータをサンプルで上書き復元しますか？")) return
      state = createDefaultState()
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (
        !window.confirm(
          "全EC接客ルールとクーポン台帳を0件に初期化しますか？この操作は元に戻せません。",
        )
      )
        return
      state.campaigns = []
      state.coupons = []
      state.selectedCampaignId = ""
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
    if (tabName === "campaigns") renderCampaignsTab()
    if (tabName === "simulator") renderSimulatorTab()
    if (tabName === "coupons") renderCouponsTab()
    if (tabName === "data") renderDataTab()
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    renderCampaignsTab()
    renderSimulatorTab()
    renderCouponsTab()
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
