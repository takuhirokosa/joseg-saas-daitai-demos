;(function () {
  "use strict"

  const STORAGE_KEY = "socialdog_daitai_v1"
  const AUTOSAVE_FILENAME = "socialdog-daitai-data.json"

  const PLATFORMS = {
    x: { label: "X (旧Twitter)", short: "X", limit: 140, badgeClass: "badge-x" },
    threads: { label: "Threads", short: "Threads", limit: 500, badgeClass: "badge-threads" },
    both: {
      label: "X + Threads 両用",
      short: "X+Threads",
      limit: 140,
      badgeClass: "badge-both",
    },
  }

  const STATUSES = {
    queued: { label: "予約待ち", badgeClass: "badge-status-queued" },
    draft: { label: "下書き", badgeClass: "badge-status-draft" },
    posted: { label: "投稿済み", badgeClass: "badge-status-posted" },
    archived: { label: "ボツ・保留", badgeClass: "badge-status-archived" },
  }

  const CATEGORIES = ["ノウハウ", "実録・実績", "告知・導線", "日常・気づき", "FAQ"]

  const IDEA_TYPES = {
    idea: { label: "ネタメモ", badgeClass: "badge-type-idea" },
    template: { label: "定型テンプレート", badgeClass: "badge-type-template" },
  }

  let state = {
    activeTab: "compose",
    posts: [],
    ideas: [],
    composer: {
      platform: "x",
      scheduledDate: getOffsetDateStr(1),
      scheduledTime: "08:00",
      status: "queued",
      category: "ノウハウ",
      title: "",
      body: "",
      replyMemo: "",
      note: "",
    },
    queueFilter: {
      platform: "all",
      status: "all",
      category: "all",
      query: "",
      sort: "schedule_asc",
    },
    ideaFilter: {
      type: "all",
      category: "all",
      query: "",
    },
    csvFilter: "all",
    directoryHandle: null,
    lastSavedAt: null,
    modal: null,
  }

  let toastTimer = null

  function getOffsetDateStr(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    return `${yyyy}-${mm}-${dd}`
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function countChars(text) {
    return Array.from(String(text || "")).length
  }

  function getPlatformLimit(platform) {
    return (PLATFORMS[platform] || PLATFORMS.x).limit
  }

  function createSampleData() {
    const d0 = getOffsetDateStr(0)
    const d1 = getOffsetDateStr(1)
    const d2 = getOffsetDateStr(2)
    const d3 = getOffsetDateStr(3)
    const dMinus1 = getOffsetDateStr(-1)
    const nowIso = new Date().toISOString()

    return {
      posts: [
        {
          id: "post_sample_1",
          platform: "x",
          scheduledDate: d1,
          scheduledTime: "07:30",
          status: "queued",
          category: "ノウハウ",
          title: "予約投稿は時短ではなく在庫経営",
          body: "SNS発信が止まるのは「書けない日」ではなく「出せない日」。\n\n日曜の30分で1週間分（7本）をまとめて仕込み、予約キューに並べておくだけで、忙しい平日も発信が止まらなくなる。\n\n発信は気合いではなく「在庫経営」じゃ。",
          replyMemo: "詳しい手順はブログにまとめたぞい→ https://ob.ggvibeai.com/threads-yoyaku",
          note: "朝の通勤時間帯に反応が良い切り口",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: "post_sample_2",
          platform: "threads",
          scheduledDate: d1,
          scheduledTime: "12:15",
          status: "queued",
          category: "実録・実績",
          title: "SNS管理ツール月額の見直し実録",
          body: "毎月5,000円〜3万円払っているSNS管理ツール、本当に全部の機能を使っていますか？\n\n現場で毎日使うのは実はこの3つだけが多いです。\n① 投稿ネタのストック\n② 文字数チェック＆下書き\n③ 決まった日時の予約投稿\n\n「高度なX分析」はプロに任せつつ、毎日の投稿キューとネタ帳だけは自作＋スプレッドシート（GAS）に逃がすだけでも、年間の固定費と手作業がぐっと軽くなります。\n\nまずは自分が今どの機能にいくら払っているか、棚卸しから始めてみてください。",
          replyMemo:
            "体験版デモと解説記事はこちら：https://ob.ggvibeai.com/socialdog-ai-jisaku-daitai",
          note: "Threadsは500文字まで余裕があるので具体例を3点列挙",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: "post_sample_3",
          platform: "both",
          scheduledDate: d2,
          scheduledTime: "18:30",
          status: "queued",
          category: "告知・導線",
          title: "無料体験版アプリ公開のお知らせ",
          body: "SocialDogの代わりに使える「SNS投稿キュー＆ネタ帳」の無料体験版を作りました。\n\n・X(140字)/Threads(500字)文字数カウント\n・1クリックコピー\n・GAS自動投稿用のCSV書き出し\n\nログイン不要でそのまま触れます。",
          replyMemo: "体験版URL：/static/demo/socialdog-daitai/",
          note: "X・Threads両用なので140文字以内に収めた",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: "post_sample_4",
          platform: "x",
          scheduledDate: d3,
          scheduledTime: "20:00",
          status: "draft",
          category: "FAQ",
          title: "Xの公式API連携を自作しない理由",
          body: "「Xのフォロワー分析まで全部AI自作できませんか？」とよく聞かれる。\n\n正直に言うと、XのAPI有料枠はそれだけで月200ドル規模になる。分析まで自作すると既製品より高くなるんじゃ。\n\n置き換える物と払い続ける物の仕分けが一番大事。",
          replyMemo: "",
          note: "投稿前に言い回しを最終チェック",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: "post_sample_5",
          platform: "threads",
          scheduledDate: dMinus1,
          scheduledTime: "08:00",
          status: "posted",
          category: "日常・気づき",
          title: "46歳未経験からThreads予約ツールを自作した話",
          body: "46歳・プログラミング未経験からAIと対話して、自分用のThreads予約投稿ツールを2.5か月で作った。\n\n本気で回した2か月半は毎日50本前後を出し続けられたが、それは根性じゃない。「作る日」と「出す日」を分けた仕組みのおかげじゃ。\n\nまずは1日1本、週7本の在庫づくりからで十分じゃぞい。",
          replyMemo: "",
          note: "保存数が多かったので来月リライトして再投稿予定",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: "post_sample_6",
          platform: "x",
          scheduledDate: d0,
          scheduledTime: "21:00",
          status: "queued",
          category: "ノウハウ",
          title: "スプレッドシート＋GASで予約投稿する流れ",
          body: "投稿キューをCSVで書き出し→Googleスプレッドシートへ貼る→GASのトリガーで毎時チェックして予約時刻が来た行だけ自動投稿。\n\nこれなら月額0円から動くし、投稿履歴も全部手元に残る。",
          replyMemo: "",
          note: "夜間の運用ノウハウ枠",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      ],
      ideas: [
        {
          id: "idea_sample_1",
          type: "template",
          platform: "x",
          category: "ノウハウ",
          title: "結論→3点箇条書き→まとめ型（X 140字向け）",
          body: "【結論】〇〇で一番大事なのは△△。\n\n現場で効くのはこの3つ：\n・ポイント1\n・ポイント2\n・ポイント3\n\nまずは今日、1つ目だけ試してみてくれい。",
          memo: "140字に収まりやすく、保存されやすい王道フォーマット",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: "idea_sample_2",
          type: "template",
          platform: "threads",
          category: "実録・実績",
          title: "悩み共感→実録→学び型（Threads 500字向け）",
          body: "「〇〇が毎月高くて困っている…」という相談をよく受けます。\n\n実際に現場で検証してみた結果、わかったことが3つあります。\n\n1. 〇〇はAI自作で十分置き換えられる\n2. △△はあえて既存サービスに残した方が安い\n3. 最初にやるべきは機能一覧の棚卸し\n\n全部を自作しようとせず、「やめる物」と「残す物」を分けるのが一番損をしないやり方です。",
          memo: "Threadsで反応が取りやすい共感＋構造化テンプレ",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: "idea_sample_3",
          type: "idea",
          platform: "both",
          category: "FAQ",
          title: "予約投稿だとリアルタイム感が消えないか？への回答",
          body: "予約投稿はリアルタイム発信を禁止する仕組みではない。\n毎日の土台を予約で回しつつ、今思いついた生の声だけ手動で足すのが一番続く。",
          memo: "よくある質問から切り出し。XでもThreadsでも使える",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        {
          id: "idea_sample_4",
          type: "idea",
          platform: "x",
          category: "告知・導線",
          title: "業務サブスク見直しチェックリストの案内",
          body: "毎月のSaaS固定費、気づけば月5万円超えておらんか？\n予約・フォーム・SNS管理・社内台帳のうち「自作できる物」と「残すべき物」を整理した記事を公開したぞい。",
          memo: "リプ欄にブログURLを添える前提",
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      ],
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && Array.isArray(parsed.posts) && Array.isArray(parsed.ideas)) {
          state.posts = parsed.posts
          state.ideas = parsed.ideas
          return
        }
      }
    } catch (err) {
      console.warn("localStorage load error:", err)
    }
    const sample = createSampleData()
    state.posts = sample.posts
    state.ideas = sample.ideas
    saveState(false)
  }

  function persistPayload() {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      posts: state.posts,
      ideas: state.ideas,
    }
  }

  async function saveState(triggerFileSync = true) {
    const payload = persistPayload()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      state.lastSavedAt = new Date()
    } catch (err) {
      console.warn("localStorage save error:", err)
      showToast("ブラウザへの保存に失敗しました（容量上限の可能性があります）")
    }

    if (triggerFileSync && state.directoryHandle) {
      try {
        const fileHandle = await state.directoryHandle.getFileHandle(AUTOSAVE_FILENAME, {
          create: true,
        })
        const writable = await fileHandle.createWritable()
        await writable.write(JSON.stringify(payload, null, 2))
        await writable.close()
      } catch (err) {
        console.warn("Auto-save to folder failed:", err)
        showToast("PCフォルダへの自動保存に失敗しました。再接続してください。")
      }
    }
    renderStorageBar()
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      el.classList.add("hidden")
    }, 2800)
  }

  async function copyToClipboard(text, label) {
    const str = String(text || "")
    if (!str.trim()) {
      showToast("コピーする本文が空です")
      return
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(str)
      } else {
        fallbackCopy(str)
      }
      showToast(label || "本文をクリップボードにコピーしました")
    } catch (_err) {
      try {
        fallbackCopy(str)
        showToast(label || "本文をクリップボードにコピーしました")
      } catch (_err2) {
        showToast("コピーに失敗しました。手動で選択してコピーしてください")
      }
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.left = "-9999px"
    document.body.appendChild(ta)
    ta.select()
    document.execCommand("copy")
    document.body.removeChild(ta)
  }

  function formatDateTime(dateStr, timeStr) {
    if (!dateStr) return "日時未設定"
    return `${dateStr} ${timeStr || "00:00"}`
  }

  function getCharMeterInfo(text, platform) {
    const len = countChars(text)
    const limit = getPlatformLimit(platform)
    const remain = limit - len
    const pct = Math.min(100, Math.round((len / limit) * 100))
    let level = "ok"
    if (len > limit) {
      level = "over"
    } else if (len >= Math.floor(limit * 0.85)) {
      level = "warn"
    }
    return { len, limit, remain, pct, level }
  }

  function switchTab(tabName) {
    state.activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    renderActiveTab()
  }

  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    const hasPicker = typeof window.showDirectoryPicker === "function"
    const connected = Boolean(state.directoryHandle)
    const timeText = state.lastSavedAt
      ? state.lastSavedAt.toLocaleTimeString("ja-JP", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : "未保存"

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="storage-dot ${connected ? "connected" : ""}"></span>
          <span>
            保存先：<strong>${connected ? `PCフォルダ（${escapeHtml(state.directoryHandle.name)} / ${AUTOSAVE_FILENAME}）` : "ブラウザ内保存（localStorage）"}</strong>
            ｜投稿 ${state.posts.length}件・ネタ/テンプレ ${state.ideas.length}件（最終保存 ${escapeHtml(timeText)}）
          </span>
        </div>
        <div class="btn-row">
          ${
            hasPicker
              ? connected
                ? `<button type="button" class="btn btn-sm" id="btn-bar-disconnect">📁 フォルダ連携を解除</button>`
                : `<button type="button" class="btn btn-sm btn-soft" id="btn-bar-connect">📁 PCフォルダへ自動保存</button>`
              : `<span style="font-size:0.76rem;">※PCフォルダ自動保存はPC版Chrome/Edge対応</span>`
          }
        </div>
      </div>
    `

    const connectBtn = document.getElementById("btn-bar-connect")
    if (connectBtn) connectBtn.addEventListener("click", connectDirectory)
    const disconnectBtn = document.getElementById("btn-bar-disconnect")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectDirectory)
  }

  async function connectDirectory() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("このブラウザはPCフォルダ自動保存に非対応です。JSONバックアップをご利用ください。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      state.directoryHandle = handle
      await saveState(true)
      showToast(`「${handle.name}」へ自動保存を接続しました`)
      if (state.activeTab === "data") renderDataTab()
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続をキャンセルまたは失敗しました")
      }
    }
  }

  function disconnectDirectory() {
    state.directoryHandle = null
    renderStorageBar()
    if (state.activeTab === "data") renderDataTab()
    showToast("PCフォルダ自動保存を解除しました（ブラウザ内保存は継続します）")
  }

  function renderActiveTab() {
    if (state.activeTab === "compose") renderComposeTab()
    if (state.activeTab === "queue") renderQueueTab()
    if (state.activeTab === "ideas") renderIdeasTab()
    if (state.activeTab === "data") renderDataTab()
  }

  /* =========================
     TAB 1: COMPOSE
  ========================== */
  function renderComposeTab() {
    const root = document.getElementById("tab-compose")
    if (!root) return
    const c = state.composer
    const meter = getCharMeterInfo(c.body, c.platform)

    const ideaOptions = state.ideas
      .map(
        (item) =>
          `<option value="${escapeHtml(item.id)}">[${escapeHtml(
            (IDEA_TYPES[item.type] || IDEA_TYPES.idea).label,
          )}] ${escapeHtml(item.title)}</option>`,
      )
      .join("")

    root.innerHTML = `
      <div class="panel-grid">
        <div class="card">
          <h2 class="card-title">
            <span>✍️ 投稿作成・予約キュー登録</span>
            <span class="badge ${PLATFORMS[c.platform].badgeClass}">上限 ${meter.limit}文字</span>
          </h2>
          <p class="card-sub">投稿文を作成し、X（140文字）やThreads（500文字）の文字数を確かめながら予約キューへストックできます。</p>

          <div class="quick-insert-bar">
            <label for="quick-idea-select">💡 ネタ・テンプレから挿入</label>
            <select id="quick-idea-select">
              <option value="">-- ネタ帳・定型テンプレートを選択 --</option>
              ${ideaOptions}
            </select>
            <button type="button" class="btn btn-sm btn-soft" id="btn-quick-insert">本文へ挿入</button>
          </div>

          <form id="compose-form">
            <div class="form-grid-3">
              <div class="form-group">
                <label for="comp-platform">投稿媒体<span class="required-mark">*</span></label>
                <select id="comp-platform">
                  <option value="x" ${c.platform === "x" ? "selected" : ""}>X (旧Twitter / 140字)</option>
                  <option value="threads" ${c.platform === "threads" ? "selected" : ""}>Threads (500字)</option>
                  <option value="both" ${c.platform === "both" ? "selected" : ""}>X + Threads 両用 (140字基準)</option>
                </select>
              </div>
              <div class="form-group">
                <label for="comp-date">予約日<span class="required-mark">*</span></label>
                <input type="date" id="comp-date" value="${escapeHtml(c.scheduledDate)}" required />
              </div>
              <div class="form-group">
                <label for="comp-time">予約時刻<span class="required-mark">*</span></label>
                <input type="time" id="comp-time" value="${escapeHtml(c.scheduledTime)}" required />
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label for="comp-status">ステータス</label>
                <select id="comp-status">
                  ${Object.entries(STATUSES)
                    .map(
                      ([k, v]) =>
                        `<option value="${k}" ${c.status === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`,
                    )
                    .join("")}
                </select>
              </div>
              <div class="form-group">
                <label for="comp-category">カテゴリ</label>
                <select id="comp-category">
                  ${CATEGORIES.map(
                    (cat) =>
                      `<option value="${escapeHtml(cat)}" ${c.category === cat ? "selected" : ""}>${escapeHtml(cat)}</option>`,
                  ).join("")}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="comp-title">管理用タイトル・切り口メモ</label>
              <input
                type="text"
                id="comp-title"
                placeholder="例：日曜30分で1週間分を仕込む在庫経営の話"
                value="${escapeHtml(c.title)}"
              />
            </div>

            <div class="form-group">
              <label for="comp-body">投稿本文<span class="required-mark">*</span></label>
              <textarea
                id="comp-body"
                rows="7"
                placeholder="ここに投稿文を入力してください..."
                required
              >${escapeHtml(c.body)}</textarea>
              <div class="char-meter-box" id="compose-char-meter">
                ${buildCharMeterInnerHtml(c.body, c.platform)}
              </div>
            </div>

            <div class="form-group">
              <label for="comp-reply">リプライ欄・誘導リンクメモ（任意）</label>
              <input
                type="text"
                id="comp-reply"
                placeholder="例：解説記事はこちら https://ob.ggvibeai.com/..."
                value="${escapeHtml(c.replyMemo)}"
              />
            </div>

            <div class="form-group">
              <label for="comp-note">運用メモ（任意）</label>
              <input
                type="text"
                id="comp-note"
                placeholder="例：反応が良ければ来月リライト再投稿"
                value="${escapeHtml(c.note)}"
              />
            </div>

            <div class="btn-row">
              <button type="submit" class="btn btn-primary">📅 予約キューへ登録する</button>
              <button type="button" class="btn btn-soft" id="btn-comp-copy">📋 本文を1クリックコピー</button>
              <button type="button" class="btn" id="btn-comp-clear">クリア</button>
            </div>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title">👀 投稿プレビュー＆文字数チェック</h2>
          <p class="card-sub">実際の投稿イメージと、X（140字）・Threads（500字）の両基準を同時に確認できます。</p>
          <div id="compose-preview-box">
            ${buildPreviewHtml(c)}
          </div>
        </div>
      </div>
    `

    bindComposeEvents()
  }

  function buildCharMeterInnerHtml(body, platform) {
    const meter = getCharMeterInfo(body, platform)
    const xLen = countChars(body)
    const countClass =
      meter.level === "over"
        ? "char-count-over"
        : meter.level === "warn"
          ? "char-count-warn"
          : "char-count-ok"
    const statusMsg =
      meter.remain >= 0
        ? `残り ${meter.remain}文字`
        : `${Math.abs(meter.remain)}文字オーバーしています`

    return `
      <div class="char-meter-head">
        <span>現在 <strong class="${countClass}">${meter.len}</strong> / ${meter.limit}文字</span>
        <span class="${countClass}">${escapeHtml(statusMsg)}</span>
      </div>
      <div class="char-bar-track">
        <div class="char-bar-fill ${meter.level === "ok" ? "" : meter.level}" style="width:${meter.pct}%"></div>
      </div>
      <div class="char-sub-note">
        同時チェック：X基準（140字）${xLen <= 140 ? `OK（残${140 - xLen}）` : `${xLen - 140}字超過`} ／ Threads基準（500字）${xLen <= 500 ? `OK（残${500 - xLen}）` : `${xLen - 500}字超過`}
      </div>
    `
  }

  function buildPreviewHtml(c) {
    const plat = PLATFORMS[c.platform] || PLATFORMS.x
    const st = STATUSES[c.status] || STATUSES.queued
    const bodyText = c.body.trim()
      ? escapeHtml(c.body)
      : '<span style="color:#94a3b8;">ここに投稿本文のプレビューが表示されます。</span>'

    return `
      <div class="sns-preview">
        <div class="sns-preview-head">
          <div class="sns-avatar-wrap">
            <div class="sns-avatar">JG</div>
            <div>
              <div class="sns-account-name">自社アカウント（プレビュー）</div>
              <div class="sns-account-handle">@your_account ・ ${escapeHtml(plat.label)}</div>
            </div>
          </div>
          <span class="badge ${st.badgeClass}">${escapeHtml(st.label)}</span>
        </div>
        <div class="sns-preview-body">${bodyText}</div>
        ${
          c.replyMemo.trim()
            ? `<div class="sns-preview-reply"><strong>↪ リプライ欄メモ：</strong>\n${escapeHtml(c.replyMemo)}</div>`
            : ""
        }
        <div class="sns-preview-meta">
          <span>📅 予定：${escapeHtml(formatDateTime(c.scheduledDate, c.scheduledTime))}</span>
          <span>🏷️ ${escapeHtml(c.category)}</span>
        </div>
      </div>
    `
  }

  function updateComposeLiveUI() {
    const meterEl = document.getElementById("compose-char-meter")
    if (meterEl) {
      meterEl.innerHTML = buildCharMeterInnerHtml(state.composer.body, state.composer.platform)
    }
    const previewEl = document.getElementById("compose-preview-box")
    if (previewEl) {
      previewEl.innerHTML = buildPreviewHtml(state.composer)
    }
  }

  function bindComposeEvents() {
    const platformEl = document.getElementById("comp-platform")
    const dateEl = document.getElementById("comp-date")
    const timeEl = document.getElementById("comp-time")
    const statusEl = document.getElementById("comp-status")
    const categoryEl = document.getElementById("comp-category")
    const titleEl = document.getElementById("comp-title")
    const bodyEl = document.getElementById("comp-body")
    const replyEl = document.getElementById("comp-reply")
    const noteEl = document.getElementById("comp-note")

    if (platformEl) {
      platformEl.addEventListener("change", (e) => {
        state.composer.platform = e.target.value
        renderComposeTab()
      })
    }
    if (dateEl) {
      dateEl.addEventListener("input", (e) => {
        state.composer.scheduledDate = e.target.value
        updateComposeLiveUI()
      })
    }
    if (timeEl) {
      timeEl.addEventListener("input", (e) => {
        state.composer.scheduledTime = e.target.value
        updateComposeLiveUI()
      })
    }
    if (statusEl) {
      statusEl.addEventListener("change", (e) => {
        state.composer.status = e.target.value
        updateComposeLiveUI()
      })
    }
    if (categoryEl) {
      categoryEl.addEventListener("change", (e) => {
        state.composer.category = e.target.value
        updateComposeLiveUI()
      })
    }
    if (titleEl) {
      titleEl.addEventListener("input", (e) => {
        state.composer.title = e.target.value
      })
    }
    if (bodyEl) {
      bodyEl.addEventListener("input", (e) => {
        state.composer.body = e.target.value
        updateComposeLiveUI()
      })
    }
    if (replyEl) {
      replyEl.addEventListener("input", (e) => {
        state.composer.replyMemo = e.target.value
        updateComposeLiveUI()
      })
    }
    if (noteEl) {
      noteEl.addEventListener("input", (e) => {
        state.composer.note = e.target.value
      })
    }

    const insertBtn = document.getElementById("btn-quick-insert")
    if (insertBtn) {
      insertBtn.addEventListener("click", () => {
        const selectEl = document.getElementById("quick-idea-select")
        const ideaId = selectEl ? selectEl.value : ""
        if (!ideaId) {
          showToast("挿入するネタ・テンプレートを選んでください")
          return
        }
        const idea = state.ideas.find((item) => item.id === ideaId)
        if (!idea) return
        if (
          state.composer.body.trim() &&
          !window.confirm(
            "現在入力中の投稿本文を上書きして、選んだネタ・テンプレートを挿入しますか？",
          )
        ) {
          return
        }
        state.composer.platform = idea.platform || state.composer.platform
        state.composer.category = idea.category || state.composer.category
        state.composer.title = idea.title || ""
        state.composer.body = idea.body || ""
        renderComposeTab()
        showToast("ネタ・テンプレートを投稿フォームへ挿入しました")
      })
    }

    const copyBtn = document.getElementById("btn-comp-copy")
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyToClipboard(state.composer.body, "作成中の投稿本文をコピーしました")
      })
    }

    const clearBtn = document.getElementById("btn-comp-clear")
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        const hasText =
          state.composer.title.trim() ||
          state.composer.body.trim() ||
          state.composer.replyMemo.trim() ||
          state.composer.note.trim()
        if (hasText && !window.confirm("入力中の内容をクリアしますか？")) {
          return
        }
        state.composer.title = ""
        state.composer.body = ""
        state.composer.replyMemo = ""
        state.composer.note = ""
        renderComposeTab()
        showToast("入力フォームをクリアしました")
      })
    }

    const formEl = document.getElementById("compose-form")
    if (formEl) {
      formEl.addEventListener("submit", (e) => {
        e.preventDefault()
        const body = state.composer.body.trim()
        if (!body) {
          showToast("投稿本文を入力してください")
          return
        }
        const limit = getPlatformLimit(state.composer.platform)
        const len = countChars(body)
        if (
          len > limit &&
          !window.confirm(
            `文字数が上限（${limit}文字）を${len - limit}文字超えています。このまま予約キューへ登録しますか？`,
          )
        ) {
          return
        }
        const nowIso = new Date().toISOString()
        const newPost = {
          id: generateId("post"),
          platform: state.composer.platform,
          scheduledDate: state.composer.scheduledDate || getOffsetDateStr(1),
          scheduledTime: state.composer.scheduledTime || "08:00",
          status: state.composer.status || "queued",
          category: state.composer.category || "ノウハウ",
          title: state.composer.title.trim() || body.slice(0, 24).replace(/\n/g, " "),
          body: body,
          replyMemo: state.composer.replyMemo.trim(),
          note: state.composer.note.trim(),
          createdAt: nowIso,
          updatedAt: nowIso,
        }
        state.posts.unshift(newPost)
        saveState(true)
        state.composer.title = ""
        state.composer.body = ""
        state.composer.replyMemo = ""
        state.composer.note = ""
        showToast("予約キューへ登録しました")
        switchTab("queue")
      })
    }
  }

  /* =========================
     TAB 2: QUEUE LIST
  ========================== */
  function getFilteredPosts() {
    const f = state.queueFilter
    const q = f.query.trim().toLowerCase()
    const list = state.posts.filter((p) => {
      if (f.platform !== "all" && p.platform !== f.platform) return false
      if (f.status !== "all" && p.status !== f.status) return false
      if (f.category !== "all" && p.category !== f.category) return false
      if (q) {
        const hay = `${p.title} ${p.body} ${p.replyMemo} ${p.note} ${p.category}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    list.sort((a, b) => {
      const dtA = `${a.scheduledDate || "9999-99-99"} ${a.scheduledTime || "99:99"}`
      const dtB = `${b.scheduledDate || "9999-99-99"} ${b.scheduledTime || "99:99"}`
      if (f.sort === "schedule_desc") return dtB.localeCompare(dtA)
      if (f.sort === "created_desc")
        return String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
      return dtA.localeCompare(dtB)
    })
    return list
  }

  function countNext7DaysQueued() {
    const today = getOffsetDateStr(0)
    const weekLater = getOffsetDateStr(7)
    return state.posts.filter(
      (p) => p.status === "queued" && p.scheduledDate >= today && p.scheduledDate <= weekLater,
    ).length
  }

  function renderQueueTab() {
    const root = document.getElementById("tab-queue")
    if (!root) return

    const total = state.posts.length
    const queuedCount = state.posts.filter((p) => p.status === "queued").length
    const draftCount = state.posts.filter((p) => p.status === "draft").length
    const postedCount = state.posts.filter((p) => p.status === "posted").length
    const weekStock = countNext7DaysQueued()
    const filtered = getFilteredPosts()
    const f = state.queueFilter

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">全ストック件数</div>
          <div class="kpi-value">${total}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">予約待ち</div>
          <div class="kpi-value accent">${queuedCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">今週7日間の予約在庫</div>
          <div class="kpi-value accent">${weekStock}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">下書き</div>
          <div class="kpi-value">${draftCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">投稿済み</div>
          <div class="kpi-value">${postedCount}</div>
        </div>
      </div>

      <div class="filter-bar">
        <div class="filter-item">
          <label for="q-filter-platform">媒体で絞込</label>
          <select id="q-filter-platform">
            <option value="all" ${f.platform === "all" ? "selected" : ""}>すべての媒体</option>
            <option value="x" ${f.platform === "x" ? "selected" : ""}>X (旧Twitter)</option>
            <option value="threads" ${f.platform === "threads" ? "selected" : ""}>Threads</option>
            <option value="both" ${f.platform === "both" ? "selected" : ""}>X + Threads 両用</option>
          </select>
        </div>
        <div class="filter-item">
          <label for="q-filter-status">ステータスで絞込</label>
          <select id="q-filter-status">
            <option value="all" ${f.status === "all" ? "selected" : ""}>すべて</option>
            ${Object.entries(STATUSES)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${f.status === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`,
              )
              .join("")}
          </select>
        </div>
        <div class="filter-item">
          <label for="q-filter-cat">カテゴリで絞込</label>
          <select id="q-filter-cat">
            <option value="all" ${f.category === "all" ? "selected" : ""}>すべて</option>
            ${CATEGORIES.map(
              (cat) =>
                `<option value="${escapeHtml(cat)}" ${f.category === cat ? "selected" : ""}>${escapeHtml(cat)}</option>`,
            ).join("")}
          </select>
        </div>
        <div class="filter-item">
          <label for="q-filter-sort">並び順</label>
          <select id="q-filter-sort">
            <option value="schedule_asc" ${f.sort === "schedule_asc" ? "selected" : ""}>予約日時が近い順</option>
            <option value="schedule_desc" ${f.sort === "schedule_desc" ? "selected" : ""}>予約日時が新しい順</option>
            <option value="created_desc" ${f.sort === "created_desc" ? "selected" : ""}>登録が新しい順</option>
          </select>
        </div>
        <div class="filter-item">
          <label for="q-filter-query">キーワード検索</label>
          <input type="search" id="q-filter-query" placeholder="本文・タイトル検索..." value="${escapeHtml(f.query)}" />
        </div>
      </div>

      <div class="btn-row" style="justify-content:space-between; margin-bottom:12px;">
        <span style="font-size:0.85rem; color:var(--text-muted);">
          表示中：<strong>${filtered.length}件</strong>（全 ${total}件）
        </span>
        <div class="btn-row">
          <button type="button" class="btn btn-sm btn-primary" id="btn-queue-new">✍️ 新規投稿を作成</button>
          <button type="button" class="btn btn-sm btn-soft" id="btn-queue-export-csv">📥 表示条件に関わらずCSV書き出し（GAS用）</button>
        </div>
      </div>

      <div class="queue-list" id="queue-list-container">
        ${
          filtered.length === 0
            ? `<div class="empty-state">
                <p>${total === 0 ? "予約キューに投稿がまだありません。" : "絞り込み条件に一致する投稿がありません。"}</p>
                <div class="btn-row" style="justify-content:center;">
                  ${
                    total > 0
                      ? `<button type="button" class="btn btn-sm" id="btn-queue-reset-filter">絞り込みをリセット</button>`
                      : ""
                  }
                  <button type="button" class="btn btn-sm btn-primary" id="btn-queue-empty-new">✍️ 投稿を作成する</button>
                </div>
              </div>`
            : filtered.map((p) => buildQueueCardHtml(p)).join("")
        }
      </div>
    `

    bindQueueEvents()
  }

  function buildQueueCardHtml(p) {
    const plat = PLATFORMS[p.platform] || PLATFORMS.x
    const st = STATUSES[p.status] || STATUSES.queued
    const len = countChars(p.body)
    const isOver = len > plat.limit

    return `
      <article class="item-card ${isOver ? "over-limit" : ""}" data-post-id="${escapeHtml(p.id)}">
        <div class="item-top">
          <div class="badge-group">
            <span class="badge ${plat.badgeClass}">${escapeHtml(plat.short)}</span>
            <span class="badge ${st.badgeClass}">${escapeHtml(st.label)}</span>
            <span class="badge badge-cat">${escapeHtml(p.category)}</span>
            <span class="badge ${isOver ? "badge-char-over" : "badge-char-ok"}">
              ${len} / ${plat.limit}字${isOver ? "（超過）" : ""}
            </span>
          </div>
          <span class="schedule-time">📅 ${escapeHtml(formatDateTime(p.scheduledDate, p.scheduledTime))}</span>
        </div>

        <h3 class="item-title">${escapeHtml(p.title || "（無題の投稿）")}</h3>
        <div class="item-body">${escapeHtml(p.body)}</div>

        ${
          p.replyMemo || p.note
            ? `<div class="item-sub-meta">
                ${p.replyMemo ? `<div><strong>↪ リプライ・誘導メモ：</strong>${escapeHtml(p.replyMemo)}</div>` : ""}
                ${p.note ? `<div><strong>📝 運用メモ：</strong>${escapeHtml(p.note)}</div>` : ""}
              </div>`
            : ""
        }

        <div class="item-actions">
          <div class="btn-row">
            <label style="font-size:0.78rem; color:var(--text-muted);">状態変更：</label>
            <select class="inline-status-select" data-action="status" data-id="${escapeHtml(p.id)}" aria-label="ステータス変更">
              ${Object.entries(STATUSES)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${p.status === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm btn-soft" data-action="copy" data-id="${escapeHtml(p.id)}">📋 本文コピー</button>
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(p.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm" data-action="dup" data-id="${escapeHtml(p.id)}">📄 複製</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${escapeHtml(p.id)}">🗑️ 削除</button>
          </div>
        </div>
      </article>
    `
  }

  function bindQueueEvents() {
    const platEl = document.getElementById("q-filter-platform")
    const statusEl = document.getElementById("q-filter-status")
    const catEl = document.getElementById("q-filter-cat")
    const sortEl = document.getElementById("q-filter-sort")
    const queryEl = document.getElementById("q-filter-query")

    if (platEl) {
      platEl.addEventListener("change", (e) => {
        state.queueFilter.platform = e.target.value
        renderQueueTab()
      })
    }
    if (statusEl) {
      statusEl.addEventListener("change", (e) => {
        state.queueFilter.status = e.target.value
        renderQueueTab()
      })
    }
    if (catEl) {
      catEl.addEventListener("change", (e) => {
        state.queueFilter.category = e.target.value
        renderQueueTab()
      })
    }
    if (sortEl) {
      sortEl.addEventListener("change", (e) => {
        state.queueFilter.sort = e.target.value
        renderQueueTab()
      })
    }
    if (queryEl) {
      queryEl.addEventListener("input", (e) => {
        state.queueFilter.query = e.target.value
        renderQueueTab()
      })
    }

    const newBtn = document.getElementById("btn-queue-new")
    if (newBtn) newBtn.addEventListener("click", () => switchTab("compose"))
    const emptyNewBtn = document.getElementById("btn-queue-empty-new")
    if (emptyNewBtn) emptyNewBtn.addEventListener("click", () => switchTab("compose"))
    const resetFilterBtn = document.getElementById("btn-queue-reset-filter")
    if (resetFilterBtn) {
      resetFilterBtn.addEventListener("click", () => {
        state.queueFilter = {
          platform: "all",
          status: "all",
          category: "all",
          query: "",
          sort: "schedule_asc",
        }
        renderQueueTab()
      })
    }
    const csvBtn = document.getElementById("btn-queue-export-csv")
    if (csvBtn) csvBtn.addEventListener("click", () => exportPostsCsv("all"))

    const container = document.getElementById("queue-list-container")
    if (!container) return

    container.addEventListener("change", (e) => {
      const target = e.target
      if (target && target.dataset.action === "status") {
        const post = state.posts.find((p) => p.id === target.dataset.id)
        if (!post) return
        post.status = target.value
        post.updatedAt = new Date().toISOString()
        saveState(true)
        renderQueueTab()
        showToast(`ステータスを「${STATUSES[post.status].label}」に変更しました`)
      }
    })

    container.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      const post = state.posts.find((p) => p.id === id)
      if (!post) return

      if (action === "copy") {
        copyToClipboard(post.body, `「${post.title}」の本文をコピーしました`)
      } else if (action === "edit") {
        openPostEditModal(post.id)
      } else if (action === "dup") {
        const nowIso = new Date().toISOString()
        const copy = {
          ...post,
          id: generateId("post"),
          title: `${post.title}（コピー）`,
          status: "draft",
          createdAt: nowIso,
          updatedAt: nowIso,
        }
        state.posts.unshift(copy)
        saveState(true)
        renderQueueTab()
        showToast("投稿を下書きとして複製しました")
      } else if (action === "delete") {
        if (!window.confirm(`「${post.title}」を予約キューから削除してもよろしいですか？`)) {
          return
        }
        state.posts = state.posts.filter((p) => p.id !== id)
        saveState(true)
        renderQueueTab()
        showToast("投稿を削除しました")
      }
    })
  }

  function openPostEditModal(postId) {
    const post = state.posts.find((p) => p.id === postId)
    if (!post) return
    const root = document.getElementById("modal-root")
    if (!root) return

    root.innerHTML = `
      <div class="modal-box">
        <div class="modal-header">
          <h2>✏️ 予約投稿の全項目編集</h2>
          <button type="button" class="modal-close" id="btn-modal-close" aria-label="閉じる">×</button>
        </div>
        <form id="edit-post-form">
          <div class="form-grid-3">
            <div class="form-group">
              <label for="edit-post-platform">媒体</label>
              <select id="edit-post-platform">
                <option value="x" ${post.platform === "x" ? "selected" : ""}>X (140字)</option>
                <option value="threads" ${post.platform === "threads" ? "selected" : ""}>Threads (500字)</option>
                <option value="both" ${post.platform === "both" ? "selected" : ""}>X + Threads 両用 (140字)</option>
              </select>
            </div>
            <div class="form-group">
              <label for="edit-post-date">予約日</label>
              <input type="date" id="edit-post-date" value="${escapeHtml(post.scheduledDate)}" required />
            </div>
            <div class="form-group">
              <label for="edit-post-time">予約時刻</label>
              <input type="time" id="edit-post-time" value="${escapeHtml(post.scheduledTime)}" required />
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label for="edit-post-status">ステータス</label>
              <select id="edit-post-status">
                ${Object.entries(STATUSES)
                  .map(
                    ([k, v]) =>
                      `<option value="${k}" ${post.status === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label for="edit-post-category">カテゴリ</label>
              <select id="edit-post-category">
                ${CATEGORIES.map(
                  (cat) =>
                    `<option value="${escapeHtml(cat)}" ${post.category === cat ? "selected" : ""}>${escapeHtml(cat)}</option>`,
                ).join("")}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="edit-post-title">管理用タイトル</label>
            <input type="text" id="edit-post-title" value="${escapeHtml(post.title)}" required />
          </div>

          <div class="form-group">
            <label for="edit-post-body">投稿本文</label>
            <textarea id="edit-post-body" rows="6" required>${escapeHtml(post.body)}</textarea>
            <div class="char-meter-box" id="edit-post-meter">
              ${buildCharMeterInnerHtml(post.body, post.platform)}
            </div>
          </div>

          <div class="form-group">
            <label for="edit-post-reply">リプライ欄・誘導リンクメモ</label>
            <input type="text" id="edit-post-reply" value="${escapeHtml(post.replyMemo || "")}" />
          </div>

          <div class="form-group">
            <label for="edit-post-note">運用メモ</label>
            <input type="text" id="edit-post-note" value="${escapeHtml(post.note || "")}" />
          </div>

          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="btn-modal-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">変更を保存する</button>
          </div>
        </form>
      </div>
    `

    root.classList.remove("hidden")

    const close = () => closeModal()
    document.getElementById("btn-modal-close").addEventListener("click", close)
    document.getElementById("btn-modal-cancel").addEventListener("click", close)

    const updateEditMeter = () => {
      const b = document.getElementById("edit-post-body").value
      const pl = document.getElementById("edit-post-platform").value
      document.getElementById("edit-post-meter").innerHTML = buildCharMeterInnerHtml(b, pl)
    }
    document.getElementById("edit-post-body").addEventListener("input", updateEditMeter)
    document.getElementById("edit-post-platform").addEventListener("change", updateEditMeter)

    document.getElementById("edit-post-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const body = document.getElementById("edit-post-body").value.trim()
      if (!body) {
        showToast("投稿本文を入力してください")
        return
      }
      post.platform = document.getElementById("edit-post-platform").value
      post.scheduledDate = document.getElementById("edit-post-date").value
      post.scheduledTime = document.getElementById("edit-post-time").value
      post.status = document.getElementById("edit-post-status").value
      post.category = document.getElementById("edit-post-category").value
      post.title = document.getElementById("edit-post-title").value.trim() || body.slice(0, 24)
      post.body = body
      post.replyMemo = document.getElementById("edit-post-reply").value.trim()
      post.note = document.getElementById("edit-post-note").value.trim()
      post.updatedAt = new Date().toISOString()
      saveState(true)
      closeModal()
      renderQueueTab()
      showToast("予約投稿を更新しました")
    })
  }

  /* =========================
     TAB 3: IDEAS & TEMPLATES
  ========================== */
  function getFilteredIdeas() {
    const f = state.ideaFilter
    const q = f.query.trim().toLowerCase()
    return state.ideas.filter((item) => {
      if (f.type !== "all" && item.type !== f.type) return false
      if (f.category !== "all" && item.category !== f.category) return false
      if (q) {
        const hay = `${item.title} ${item.body} ${item.memo} ${item.category}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  function renderIdeasTab() {
    const root = document.getElementById("tab-ideas")
    if (!root) return
    const f = state.ideaFilter
    const filtered = getFilteredIdeas()

    root.innerHTML = `
      <div class="panel-grid">
        <div class="card">
          <h2 class="card-title">💡 ネタ帳・定型テンプレート一覧（${filtered.length}件）</h2>
          <p class="card-sub">思いついたネタや繰り返し使う型をストックしておき、「投稿フォームへ挿入」で1クリック展開できます。</p>

          <div class="filter-bar" style="grid-template-columns: repeat(3, minmax(0, 1fr));">
            <div class="filter-item">
              <label for="idea-filter-type">種別</label>
              <select id="idea-filter-type">
                <option value="all" ${f.type === "all" ? "selected" : ""}>すべて</option>
                <option value="idea" ${f.type === "idea" ? "selected" : ""}>ネタメモ</option>
                <option value="template" ${f.type === "template" ? "selected" : ""}>定型テンプレート</option>
              </select>
            </div>
            <div class="filter-item">
              <label for="idea-filter-cat">カテゴリ</label>
              <select id="idea-filter-cat">
                <option value="all" ${f.category === "all" ? "selected" : ""}>すべて</option>
                ${CATEGORIES.map(
                  (cat) =>
                    `<option value="${escapeHtml(cat)}" ${f.category === cat ? "selected" : ""}>${escapeHtml(cat)}</option>`,
                ).join("")}
              </select>
            </div>
            <div class="filter-item">
              <label for="idea-filter-query">検索</label>
              <input type="search" id="idea-filter-query" placeholder="キーワード検索..." value="${escapeHtml(f.query)}" />
            </div>
          </div>

          <div class="idea-list" id="idea-list-container">
            ${
              filtered.length === 0
                ? `<div class="empty-state">
                    <p>${state.ideas.length === 0 ? "ネタ帳・テンプレートがまだありません。右のフォームから追加してください。" : "条件に一致するネタ・テンプレートがありません。"}</p>
                    ${
                      state.ideas.length > 0
                        ? `<button type="button" class="btn btn-sm" id="btn-idea-reset-filter">絞り込みをリセット</button>`
                        : ""
                    }
                  </div>`
                : filtered.map((item) => buildIdeaCardHtml(item)).join("")
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">➕ 新しいネタ・テンプレートを追加</h2>
          <p class="card-sub">よく使う導入文・締めの導線・思いついた切り口をすぐメモできます。</p>
          <form id="idea-create-form">
            <div class="form-grid">
              <div class="form-group">
                <label for="idea-type">種別</label>
                <select id="idea-type">
                  <option value="idea">ネタメモ</option>
                  <option value="template">定型テンプレート</option>
                </select>
              </div>
              <div class="form-group">
                <label for="idea-platform">想定媒体</label>
                <select id="idea-platform">
                  <option value="x">X (140字)</option>
                  <option value="threads">Threads (500字)</option>
                  <option value="both">X + Threads 両用</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="idea-category">カテゴリ</label>
              <select id="idea-category">
                ${CATEGORIES.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join("")}
              </select>
            </div>

            <div class="form-group">
              <label for="idea-title">タイトル<span class="required-mark">*</span></label>
              <input type="text" id="idea-title" placeholder="例：よくある誤解→結論の切り返しテンプレ" required />
            </div>

            <div class="form-group">
              <label for="idea-body">本文・ひな形<span class="required-mark">*</span></label>
              <textarea id="idea-body" rows="6" placeholder="投稿のタネやテンプレート本文を入力..." required></textarea>
            </div>

            <div class="form-group">
              <label for="idea-memo">使いどころ・メモ（任意）</label>
              <input type="text" id="idea-memo" placeholder="例：日曜夜のまとめ仕込みで使う" />
            </div>

            <button type="submit" class="btn btn-primary">💡 ネタ帳へ保存する</button>
          </form>
        </div>
      </div>
    `

    bindIdeasEvents()
  }

  function buildIdeaCardHtml(item) {
    const typeInfo = IDEA_TYPES[item.type] || IDEA_TYPES.idea
    const plat = PLATFORMS[item.platform] || PLATFORMS.x
    const len = countChars(item.body)

    return `
      <article class="item-card" data-idea-id="${escapeHtml(item.id)}">
        <div class="item-top">
          <div class="badge-group">
            <span class="badge ${typeInfo.badgeClass}">${escapeHtml(typeInfo.label)}</span>
            <span class="badge ${plat.badgeClass}">${escapeHtml(plat.short)}</span>
            <span class="badge badge-cat">${escapeHtml(item.category)}</span>
            <span class="badge badge-char-ok">${len}文字</span>
          </div>
        </div>
        <h3 class="item-title">${escapeHtml(item.title)}</h3>
        <div class="item-body">${escapeHtml(item.body)}</div>
        ${
          item.memo
            ? `<div class="item-sub-meta"><div><strong>📝 メモ：</strong>${escapeHtml(item.memo)}</div></div>`
            : ""
        }
        <div class="item-actions">
          <div class="btn-row">
            <button type="button" class="btn btn-sm btn-primary" data-action="insert" data-id="${escapeHtml(item.id)}">✍️ 投稿フォームへ挿入</button>
            <button type="button" class="btn btn-sm btn-soft" data-action="copy" data-id="${escapeHtml(item.id)}">📋 コピー</button>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(item.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${escapeHtml(item.id)}">🗑️ 削除</button>
          </div>
        </div>
      </article>
    `
  }

  function bindIdeasEvents() {
    const typeEl = document.getElementById("idea-filter-type")
    const catEl = document.getElementById("idea-filter-cat")
    const queryEl = document.getElementById("idea-filter-query")

    if (typeEl) {
      typeEl.addEventListener("change", (e) => {
        state.ideaFilter.type = e.target.value
        renderIdeasTab()
      })
    }
    if (catEl) {
      catEl.addEventListener("change", (e) => {
        state.ideaFilter.category = e.target.value
        renderIdeasTab()
      })
    }
    if (queryEl) {
      queryEl.addEventListener("input", (e) => {
        state.ideaFilter.query = e.target.value
        renderIdeasTab()
      })
    }

    const resetBtn = document.getElementById("btn-idea-reset-filter")
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.ideaFilter = { type: "all", category: "all", query: "" }
        renderIdeasTab()
      })
    }

    const formEl = document.getElementById("idea-create-form")
    if (formEl) {
      formEl.addEventListener("submit", (e) => {
        e.preventDefault()
        const title = document.getElementById("idea-title").value.trim()
        const body = document.getElementById("idea-body").value.trim()
        if (!title || !body) {
          showToast("タイトルと本文を入力してください")
          return
        }
        const nowIso = new Date().toISOString()
        state.ideas.unshift({
          id: generateId("idea"),
          type: document.getElementById("idea-type").value,
          platform: document.getElementById("idea-platform").value,
          category: document.getElementById("idea-category").value,
          title,
          body,
          memo: document.getElementById("idea-memo").value.trim(),
          createdAt: nowIso,
          updatedAt: nowIso,
        })
        saveState(true)
        renderIdeasTab()
        showToast("ネタ帳・テンプレートへ保存しました")
      })
    }

    const listEl = document.getElementById("idea-list-container")
    if (!listEl) return
    listEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]")
      if (!btn) return
      const action = btn.dataset.action
      const id = btn.dataset.id
      const item = state.ideas.find((x) => x.id === id)
      if (!item) return

      if (action === "insert") {
        if (
          state.composer.body.trim() &&
          !window.confirm("投稿作成フォームに入力中の本文を上書きして挿入しますか？")
        ) {
          return
        }
        state.composer.platform = item.platform || "x"
        state.composer.category = item.category || "ノウハウ"
        state.composer.title = item.title
        state.composer.body = item.body
        switchTab("compose")
        showToast(`「${item.title}」を投稿フォームへ挿入しました`)
      } else if (action === "copy") {
        copyToClipboard(item.body, `「${item.title}」をコピーしました`)
      } else if (action === "edit") {
        openIdeaEditModal(item.id)
      } else if (action === "delete") {
        if (!window.confirm(`「${item.title}」をネタ帳から削除してもよろしいですか？`)) {
          return
        }
        state.ideas = state.ideas.filter((x) => x.id !== id)
        saveState(true)
        renderIdeasTab()
        showToast("ネタ・テンプレートを削除しました")
      }
    })
  }

  function openIdeaEditModal(ideaId) {
    const item = state.ideas.find((x) => x.id === ideaId)
    if (!item) return
    const root = document.getElementById("modal-root")
    if (!root) return

    root.innerHTML = `
      <div class="modal-box">
        <div class="modal-header">
          <h2>✏️ ネタ・テンプレートの全項目編集</h2>
          <button type="button" class="modal-close" id="btn-modal-close" aria-label="閉じる">×</button>
        </div>
        <form id="edit-idea-form">
          <div class="form-grid-3">
            <div class="form-group">
              <label for="edit-idea-type">種別</label>
              <select id="edit-idea-type">
                <option value="idea" ${item.type === "idea" ? "selected" : ""}>ネタメモ</option>
                <option value="template" ${item.type === "template" ? "selected" : ""}>定型テンプレート</option>
              </select>
            </div>
            <div class="form-group">
              <label for="edit-idea-platform">想定媒体</label>
              <select id="edit-idea-platform">
                <option value="x" ${item.platform === "x" ? "selected" : ""}>X (140字)</option>
                <option value="threads" ${item.platform === "threads" ? "selected" : ""}>Threads (500字)</option>
                <option value="both" ${item.platform === "both" ? "selected" : ""}>X + Threads 両用</option>
              </select>
            </div>
            <div class="form-group">
              <label for="edit-idea-category">カテゴリ</label>
              <select id="edit-idea-category">
                ${CATEGORIES.map(
                  (cat) =>
                    `<option value="${escapeHtml(cat)}" ${item.category === cat ? "selected" : ""}>${escapeHtml(cat)}</option>`,
                ).join("")}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="edit-idea-title">タイトル</label>
            <input type="text" id="edit-idea-title" value="${escapeHtml(item.title)}" required />
          </div>

          <div class="form-group">
            <label for="edit-idea-body">本文・ひな形</label>
            <textarea id="edit-idea-body" rows="6" required>${escapeHtml(item.body)}</textarea>
          </div>

          <div class="form-group">
            <label for="edit-idea-memo">使いどころ・メモ</label>
            <input type="text" id="edit-idea-memo" value="${escapeHtml(item.memo || "")}" />
          </div>

          <div class="btn-row" style="justify-content:flex-end;">
            <button type="button" class="btn" id="btn-modal-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">変更を保存する</button>
          </div>
        </form>
      </div>
    `

    root.classList.remove("hidden")
    document.getElementById("btn-modal-close").addEventListener("click", closeModal)
    document.getElementById("btn-modal-cancel").addEventListener("click", closeModal)

    document.getElementById("edit-idea-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const title = document.getElementById("edit-idea-title").value.trim()
      const body = document.getElementById("edit-idea-body").value.trim()
      if (!title || !body) {
        showToast("タイトルと本文を入力してください")
        return
      }
      item.type = document.getElementById("edit-idea-type").value
      item.platform = document.getElementById("edit-idea-platform").value
      item.category = document.getElementById("edit-idea-category").value
      item.title = title
      item.body = body
      item.memo = document.getElementById("edit-idea-memo").value.trim()
      item.updatedAt = new Date().toISOString()
      saveState(true)
      closeModal()
      renderIdeasTab()
      showToast("ネタ・テンプレートを更新しました")
    })
  }

  function closeModal() {
    const root = document.getElementById("modal-root")
    if (root) {
      root.classList.add("hidden")
      root.innerHTML = ""
    }
  }

  /* =========================
     TAB 4: DATA MANAGEMENT
  ========================== */
  function renderDataTab() {
    const root = document.getElementById("tab-data")
    if (!root) return
    const hasPicker = typeof window.showDirectoryPicker === "function"
    const connected = Boolean(state.directoryHandle)

    root.innerHTML = `
      <div class="panel-grid-equal">
        <div class="card">
          <h2 class="card-title">📁 PCフォルダ自動保存＆JSONバックアップ</h2>
          <p class="card-sub">ブラウザ履歴削除による消失を防ぐため、PC内フォルダへの自動保存またはJSON書き出しをご利用ください。</p>

          <div class="data-box">
            <h3>1. PCの指定フォルダへ自動保存（Chrome / Edge対応）</h3>
            <p>
              ${
                connected
                  ? `現在 <strong>${escapeHtml(state.directoryHandle.name)}/${AUTOSAVE_FILENAME}</strong> へ変更のたびに自動保存しています。`
                  : "パソコン内の任意のフォルダを選ぶと、投稿やネタを更新するたびに自動でJSONファイルへ上書き保存します。"
              }
            </p>
            <div class="btn-row">
              ${
                hasPicker
                  ? connected
                    ? `<button type="button" class="btn btn-sm" id="btn-data-disconnect">フォルダ連携を解除</button>`
                    : `<button type="button" class="btn btn-primary" id="btn-data-connect">📁 保存先フォルダを選ぶ</button>`
                  : `<span style="font-size:0.82rem; color:var(--warning);">※現在のブラウザは非対応です。下のJSONダウンロードをご利用ください。</span>`
              }
            </div>
          </div>

          <div class="data-box">
            <h3>2. JSONバックアップの書き出し・復元</h3>
            <p>予約キュー（${state.posts.length}件）とネタ帳（${state.ideas.length}件）を1つのJSONファイルで保存・復元できます。</p>
            <div class="btn-row">
              <button type="button" class="btn btn-soft" id="btn-export-json">💾 全データをJSON保存</button>
              <label class="btn" for="input-import-json" style="cursor:pointer;">📂 JSONから復元</label>
              <input type="file" id="input-import-json" accept="application/json,.json" class="hidden" />
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">📊 GAS・スプレッドシート連携用 CSV書き出し</h2>
          <p class="card-sub">ExcelやGoogleスプレッドシートでそのまま開けるUTF-8（BOM付き）CSVを出力します。</p>

          <div class="data-box">
            <h3>1. 予約キューCSV（スプレッドシート＋GAS自動投稿用）</h3>
            <p>書き出したCSVをGoogleスプレッドシートへ取り込み、GASの時間主導トリガー（例：15分おき）で「予約待ち」かつ予定時刻を過ぎた行をThreads API等へ投稿する運用にそのまま使えます。</p>
            <div class="btn-row" style="margin-bottom:8px;">
              <button type="button" class="btn btn-primary" id="btn-csv-queued">📥 「予約待ち」のみCSV出力</button>
              <button type="button" class="btn btn-soft" id="btn-csv-all">📥 全投稿をCSV出力</button>
            </div>
            <div class="code-hint">列構成：id, platform, scheduled_datetime, status, category, title, body, reply_memo, char_count, note</div>
          </div>

          <div class="data-box">
            <h3>2. ネタ帳・定型テンプレートCSV</h3>
            <p>ストックしたネタやテンプレート一覧をCSVで書き出します。</p>
            <button type="button" class="btn" id="btn-csv-ideas">📥 ネタ帳・テンプレをCSV出力</button>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">⚠️ サンプルデータ再投入・全データ初期化</h2>
        <p class="card-sub">動作テストのやり直しや、本番利用前にサンプルをすべて消して0件から始めたい時に使います。</p>
        <div class="btn-row">
          <button type="button" class="btn" id="btn-reload-sample">🔄 サンプルデータを再投入する（上書き）</button>
          <button type="button" class="btn btn-danger" id="btn-reset-all">🗑️ 全データを初期化する（0件リセット）</button>
        </div>
      </div>
    `

    bindDataEvents()
  }

  function bindDataEvents() {
    const connectBtn = document.getElementById("btn-data-connect")
    if (connectBtn) connectBtn.addEventListener("click", connectDirectory)
    const disconnectBtn = document.getElementById("btn-data-disconnect")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectDirectory)

    const exportJsonBtn = document.getElementById("btn-export-json")
    if (exportJsonBtn) {
      exportJsonBtn.addEventListener("click", () => {
        const json = JSON.stringify(persistPayload(), null, 2)
        downloadFile(
          json,
          `socialdog-daitai-backup-${getOffsetDateStr(0)}.json`,
          "application/json",
        )
        showToast("JSONバックアップをダウンロードしました")
      })
    }

    const importInput = document.getElementById("input-import-json")
    if (importInput) {
      importInput.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""))
            if (!parsed || !Array.isArray(parsed.posts) || !Array.isArray(parsed.ideas)) {
              showToast("JSONファイルの形式が正しくありません")
              return
            }
            if (
              !window.confirm(
                `現在のデータ（投稿${state.posts.length}件・ネタ${state.ideas.length}件）を上書きして、JSONファイル（投稿${parsed.posts.length}件・ネタ${parsed.ideas.length}件）を復元しますか？`,
              )
            ) {
              return
            }
            state.posts = parsed.posts
            state.ideas = parsed.ideas
            saveState(true)
            renderDataTab()
            showToast("JSONバックアップからデータを復元しました")
          } catch (_err) {
            showToast("JSONの読み込みに失敗しました")
          } finally {
            importInput.value = ""
          }
        }
        reader.readAsText(file, "utf-8")
      })
    }

    const csvQueuedBtn = document.getElementById("btn-csv-queued")
    if (csvQueuedBtn) csvQueuedBtn.addEventListener("click", () => exportPostsCsv("queued"))
    const csvAllBtn = document.getElementById("btn-csv-all")
    if (csvAllBtn) csvAllBtn.addEventListener("click", () => exportPostsCsv("all"))
    const csvIdeasBtn = document.getElementById("btn-csv-ideas")
    if (csvIdeasBtn) csvIdeasBtn.addEventListener("click", exportIdeasCsv)

    const sampleBtn = document.getElementById("btn-reload-sample")
    if (sampleBtn) {
      sampleBtn.addEventListener("click", () => {
        if (
          !window.confirm(
            "現在の投稿キューとネタ帳をすべて上書きして、サンプルデータを再投入しますか？",
          )
        ) {
          return
        }
        const sample = createSampleData()
        state.posts = sample.posts
        state.ideas = sample.ideas
        saveState(true)
        renderDataTab()
        showToast("サンプルデータを再投入しました")
      })
    }

    const resetBtn = document.getElementById("btn-reset-all")
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (
          !window.confirm(
            "すべての予約投稿・ネタ帳・テンプレートを完全に削除して0件に初期化します。よろしいですか？（元に戻せません）",
          )
        ) {
          return
        }
        state.posts = []
        state.ideas = []
        state.composer.title = ""
        state.composer.body = ""
        state.composer.replyMemo = ""
        state.composer.note = ""
        saveState(true)
        renderDataTab()
        showToast("全データを初期化しました（0件）")
      })
    }
  }

  function csvEscape(val) {
    const s = String(val == null ? "" : val).replace(/"/g, '""')
    return `"${s}"`
  }

  function exportPostsCsv(mode) {
    const rows = mode === "queued" ? state.posts.filter((p) => p.status === "queued") : state.posts
    if (rows.length === 0) {
      showToast("書き出す対象の投稿がありません")
      return
    }
    const header = [
      "id",
      "platform",
      "scheduled_datetime",
      "status",
      "category",
      "title",
      "body",
      "reply_memo",
      "char_count",
      "note",
    ]
    const lines = [header.join(",")]
    rows.forEach((p) => {
      lines.push(
        [
          p.id,
          p.platform,
          formatDateTime(p.scheduledDate, p.scheduledTime),
          p.status,
          p.category,
          p.title,
          p.body,
          p.replyMemo || "",
          countChars(p.body),
          p.note || "",
        ]
          .map(csvEscape)
          .join(","),
      )
    })
    const bom = "\uFEFF"
    const suffix = mode === "queued" ? "queued" : "all"
    downloadFile(
      bom + lines.join("\r\n"),
      `sns-queue-${suffix}-${getOffsetDateStr(0)}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`予約キューCSV（${rows.length}件）を書き出しました`)
  }

  function exportIdeasCsv() {
    if (state.ideas.length === 0) {
      showToast("書き出すネタ・テンプレートがありません")
      return
    }
    const header = ["id", "type", "platform", "category", "title", "body", "memo", "char_count"]
    const lines = [header.join(",")]
    state.ideas.forEach((item) => {
      lines.push(
        [
          item.id,
          item.type,
          item.platform,
          item.category,
          item.title,
          item.body,
          item.memo || "",
          countChars(item.body),
        ]
          .map(csvEscape)
          .join(","),
      )
    })
    const bom = "\uFEFF"
    downloadFile(
      bom + lines.join("\r\n"),
      `sns-ideas-${getOffsetDateStr(0)}.csv`,
      "text/csv;charset=utf-8",
    )
    showToast(`ネタ帳・テンプレCSV（${state.ideas.length}件）を書き出しました`)
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  /* =========================
     INIT
  ========================== */
  function init() {
    loadState()
    renderStorageBar()

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })

    const modalRoot = document.getElementById("modal-root")
    if (modalRoot) {
      modalRoot.addEventListener("click", (e) => {
        if (e.target === modalRoot) closeModal()
      })
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal()
    })

    renderActiveTab()
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
