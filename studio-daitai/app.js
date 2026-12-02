;(() => {
  "use strict"

  const STORAGE_KEY = "studio_daitai_board_v1"
  const DATA_FILENAME = "studio-daitai-data.json"
  const PAGE_TYPES = ["トップ", "サービス紹介", "会社概要", "採用", "お知らせ"]
  const PAGE_STATUSES = ["公開準備完了", "作成中", "下書き"]
  const FONT_FAMILIES = {
    "ゴシック体（モダン）":
      '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", Meiryo, sans-serif',
    "明朝体（誠実・信頼）": '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", Georgia, serif',
    "丸ゴシック（親しみ）": '"Hiragino Maru Gothic ProN", "BIZ UDPGothic", "Yu Gothic", sans-serif',
    システム標準: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  }

  function createSeedState() {
    return {
      siteSettings: {
        siteName: "株式会社蒼穹デジタル",
        tagline: "中小企業のための現場DX・業務自動化パートナー",
        copyright: "© 2026 Sokyu Digital Inc. All Rights Reserved.",
      },
      activePresetId: "preset-1",
      pages: [
        {
          id: "page-1",
          title: "トップページ",
          slug: "index",
          type: "トップ",
          status: "公開準備完了",
          headline: "毎月のSaaS固定費を抑え、自社にフィットする業務システムを最短2週間で。",
          lead: "株式会社蒼穹デジタルは、年商1億〜30億円の中小企業に向けて、ノーコード依存から脱却する内製化支援・静的Web刷新・軽量業務アプリ開発を提供しています。",
          sections: [
            "課題解決アプローチ｜高額な月額SaaSや制作会社の保守費を見直し、運用コストを最大70%削減します。",
            "スピード導入｜テンプレートとAI生成を活用し、要件定義から初回公開まで最短14日で立ち上げます。",
            "自社運用サポート｜公開後はHTML・テキスト更新を社内担当者だけで完結できる構成でお渡しします。",
          ].join("\n"),
          ctaText: "無料相談・構成診断を申し込む",
          ctaUrl: "/services.html",
          updatedAt: "2026-04-12",
        },
        {
          id: "page-2",
          title: "サービス紹介",
          slug: "services",
          type: "サービス紹介",
          status: "公開準備完了",
          headline: "コーポレートサイト刷新から社内ツール内製化までワンストップで支援。",
          lead: "月額課金に縛られず、自社資産として長く使えるWebサイトと業務基盤を設計・構築します。",
          sections: [
            "静的コーポレートサイト構築｜STUDIO・WordPressからの移行に対応。Cloudflare Pages等で月額0円運用を実現します。",
            "業務管理ツール自作支援｜予約・顧客・案件管理など、現場のエクセル業務をブラウザ完結アプリへ置き換えます。",
            "社内内製化トレーニング｜AIツールを使った更新・改善フローをマニュアル化し、外注依存を解消します。",
          ].join("\n"),
          ctaText: "料金プラン・導入事例を問い合わせる",
          ctaUrl: "/company.html",
          updatedAt: "2026-04-14",
        },
        {
          id: "page-3",
          title: "会社概要",
          slug: "company",
          type: "会社概要",
          status: "公開準備完了",
          headline: "「現場で本当に使われる仕組み」を、誠実な技術と適正価格で。",
          lead: "2021年創業。製造業・医療・士業・地域サービス業を中心に、120社以上のWeb刷新と業務デジタル化を支援してきました。",
          sections: [
            "会社名｜株式会社蒼穹デジタル（Sokyu Digital Inc.）",
            "所在地｜〒101-0054 東京都千代田区神田錦町2-4-8 蒼穹ビル5F",
            "代表者・設立｜代表取締役 佐藤 健一 / 2021年4月設立（資本金 1,000万円）",
            "主な事業内容｜静的Webサイト設計・業務アプリ内製化支援・生成AI活用コンサルティング",
          ].join("\n"),
          ctaText: "採用情報を見る",
          ctaUrl: "/recruit.html",
          updatedAt: "2026-04-10",
        },
        {
          id: "page-4",
          title: "採用情報",
          slug: "recruit",
          type: "採用",
          status: "作成中",
          headline: "顧客の経営課題にまっすぐ向き合う実装パートナーを募集しています。",
          lead: "フルリモート・フレックス勤務。受託の下請けではなく、中小企業の経営者や現場担当者と直接対話しながら成果を届ける仕事です。",
          sections: [
            "募集職種（フロントエンド・業務設計）｜HTML/CSS/JavaScriptを用いた軽量Webアプリおよび静的サイト構築を担当します。",
            "募集職種（DX導入コンサルタント）｜業務ヒアリングから要件整理、公開後の定着支援まで伴走します。",
            "働き方・待遇｜フルリモート可・土日祝休み・書籍購入およびAIツール利用料を全額会社負担。",
          ].join("\n"),
          ctaText: "カジュアル面談に応募する",
          ctaUrl: "mailto:recruit@example.com",
          updatedAt: "2026-04-15",
        },
        {
          id: "page-5",
          title: "お知らせ・導入事例",
          slug: "news",
          type: "お知らせ",
          status: "下書き",
          headline: "最新のお知らせ・導入企業様のインタビューを公開しています。",
          lead: "コーポレートサイト刷新や月額ツール削減の最新事例・セミナー開催情報をご案内します。",
          sections: [
            "2026.04.10｜【導入事例】精密部品メーカーA社様：コーポレートサイト刷新で年間保守費を36万円削減。",
            "2026.03.24｜【お知らせ】中小企業向け「脱・高額SaaS」無料オンライン相談会を毎月第2水曜日に開催します。",
          ].join("\n"),
          ctaText: "トップページへ戻る",
          ctaUrl: "/index.html",
          updatedAt: "2026-04-16",
        },
      ],
      navItems: [
        { id: "nav-1", label: "ホーム", slug: "/index.html", order: 10 },
        { id: "nav-2", label: "サービス", slug: "/services.html", order: 20 },
        { id: "nav-3", label: "会社概要", slug: "/company.html", order: 30 },
        { id: "nav-4", label: "採用情報", slug: "/recruit.html", order: 40 },
      ],
      presets: [
        {
          id: "preset-1",
          name: "コーポレートティール",
          colorHex: "#0f766e",
          fontType: "ゴシック体（モダン）",
        },
        {
          id: "preset-2",
          name: "トラストネイビー",
          colorHex: "#1d4ed8",
          fontType: "明朝体（誠実・信頼）",
        },
        {
          id: "preset-3",
          name: "クリエイティブアンバー",
          colorHex: "#b45309",
          fontType: "丸ゴシック（親しみ）",
        },
      ],
    }
  }

  let state = loadInitialState()
  let activeTab = "list"
  let filters = {
    search: "",
    type: "all",
    status: "all",
  }
  let editingPageId = null
  let editingNavId = null
  let editingPresetId = null
  let previewPageId = null
  let previewHtmlCache = ""
  let dirHandle = null
  let toastTimer = null

  // DOM references
  const els = {
    headerNewPageBtn: document.getElementById("headerNewPageBtn"),
    storageBar: document.getElementById("storageBar"),
    storageStatusText: document.getElementById("storageStatusText"),
    barConnectFolderBtn: document.getElementById("barConnectFolderBtn"),
    barOpenDataTabBtn: document.getElementById("barOpenDataTabBtn"),
    tabBtns: Array.from(document.querySelectorAll(".tab-btn[data-tab]")),
    tabPanels: Array.from(document.querySelectorAll(".tab-panel[data-panel]")),

    // Tab 1
    kpiTotalPages: document.getElementById("kpiTotalPages"),
    kpiReadyPages: document.getElementById("kpiReadyPages"),
    kpiEditingPages: document.getElementById("kpiEditingPages"),
    kpiTotalSections: document.getElementById("kpiTotalSections"),
    listPresetSelect: document.getElementById("listPresetSelect"),
    filterSearch: document.getElementById("filterSearch"),
    filterType: document.getElementById("filterType"),
    filterStatus: document.getElementById("filterStatus"),
    clearFilterBtn: document.getElementById("clearFilterBtn"),
    statusChips: document.getElementById("statusChips"),
    listCountText: document.getElementById("listCountText"),
    exportAllReadyBtn: document.getElementById("exportAllReadyBtn"),
    pageListContainer: document.getElementById("pageListContainer"),

    // Tab 2
    formHeading: document.getElementById("formHeading"),
    pageEditBanner: document.getElementById("pageEditBanner"),
    pageEditBannerText: document.getElementById("pageEditBannerText"),
    cancelPageEditBtn: document.getElementById("cancelPageEditBtn"),
    pageForm: document.getElementById("pageForm"),
    pageIdInput: document.getElementById("pageIdInput"),
    pageTitleInput: document.getElementById("pageTitleInput"),
    pageSlugInput: document.getElementById("pageSlugInput"),
    pageTypeInput: document.getElementById("pageTypeInput"),
    pageStatusInput: document.getElementById("pageStatusInput"),
    pageHeadlineInput: document.getElementById("pageHeadlineInput"),
    pageLeadInput: document.getElementById("pageLeadInput"),
    pageSectionsInput: document.getElementById("pageSectionsInput"),
    pageCtaTextInput: document.getElementById("pageCtaTextInput"),
    pageCtaUrlInput: document.getElementById("pageCtaUrlInput"),
    pageSubmitBtn: document.getElementById("pageSubmitBtn"),
    pageResetBtn: document.getElementById("pageResetBtn"),

    // Tab 3
    siteSettingsForm: document.getElementById("siteSettingsForm"),
    siteNameInput: document.getElementById("siteNameInput"),
    siteTaglineInput: document.getElementById("siteTaglineInput"),
    siteCopyrightInput: document.getElementById("siteCopyrightInput"),
    navListContainer: document.getElementById("navListContainer"),
    navEditBanner: document.getElementById("navEditBanner"),
    navEditBannerText: document.getElementById("navEditBannerText"),
    cancelNavEditBtn: document.getElementById("cancelNavEditBtn"),
    navForm: document.getElementById("navForm"),
    navIdInput: document.getElementById("navIdInput"),
    navLabelInput: document.getElementById("navLabelInput"),
    navSlugInput: document.getElementById("navSlugInput"),
    navOrderInput: document.getElementById("navOrderInput"),
    navSubmitBtn: document.getElementById("navSubmitBtn"),

    presetListContainer: document.getElementById("presetListContainer"),
    presetEditBanner: document.getElementById("presetEditBanner"),
    presetEditBannerText: document.getElementById("presetEditBannerText"),
    cancelPresetEditBtn: document.getElementById("cancelPresetEditBtn"),
    presetForm: document.getElementById("presetForm"),
    presetIdInput: document.getElementById("presetIdInput"),
    presetNameInput: document.getElementById("presetNameInput"),
    presetColorPicker: document.getElementById("presetColorPicker"),
    presetColorHex: document.getElementById("presetColorHex"),
    presetFontInput: document.getElementById("presetFontInput"),
    presetSubmitBtn: document.getElementById("presetSubmitBtn"),

    // Tab 4
    fsApiDescription: document.getElementById("fsApiDescription"),
    connectFolderBtn: document.getElementById("connectFolderBtn"),
    writeHtmlToFolderBtn: document.getElementById("writeHtmlToFolderBtn"),
    disconnectFolderBtn: document.getElementById("disconnectFolderBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    reseedSampleBtn: document.getElementById("reseedSampleBtn"),
    resetAllDataBtn: document.getElementById("resetAllDataBtn"),

    // Preview modal
    previewModal: document.getElementById("previewModal"),
    previewModalTitle: document.getElementById("previewModalTitle"),
    previewModalMeta: document.getElementById("previewModalMeta"),
    previewDesktopBtn: document.getElementById("previewDesktopBtn"),
    previewMobileBtn: document.getElementById("previewMobileBtn"),
    previewCopyHtmlBtn: document.getElementById("previewCopyHtmlBtn"),
    previewDownloadHtmlBtn: document.getElementById("previewDownloadHtmlBtn"),
    closePreviewModalBtn: document.getElementById("closePreviewModalBtn"),
    previewFrameShell: document.getElementById("previewFrameShell"),
    previewIframe: document.getElementById("previewIframe"),

    toast: document.getElementById("toast"),
  }

  // Helpers
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function sanitizeHex(hex) {
    const cleaned = String(hex ?? "").trim()
    return /^#[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned.toLowerCase() : "#0f766e"
  }

  function sanitizeUrl(url) {
    const raw = String(url ?? "").trim()
    if (!raw) return "#"
    if (
      raw.startsWith("/") ||
      raw.startsWith("#") ||
      raw.startsWith("./") ||
      raw.startsWith("https://") ||
      raw.startsWith("http://") ||
      raw.startsWith("mailto:") ||
      raw.startsWith("tel:")
    ) {
      return raw
    }
    return "#"
  }

  function normalizeSlug(raw) {
    const cleaned = String(raw ?? "")
      .trim()
      .replace(/^\/+/, "")
      .replace(/\.html$/i, "")
      .replace(/[^a-zA-Z0-9/_-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
    return cleaned || "page"
  }

  function todayIso() {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }

  function makeId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  }

  function parseSections(rawText) {
    return String(rawText ?? "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => {
        const sepIdx = line.indexOf("｜") !== -1 ? line.indexOf("｜") : line.indexOf("|")
        if (sepIdx > 0) {
          return {
            title: line.slice(0, sepIdx).trim(),
            body: line.slice(sepIdx + 1).trim(),
          }
        }
        return {
          title: "",
          body: line,
        }
      })
  }

  function countPageSections(page) {
    return parseSections(page.sections).length
  }

  function getActivePreset() {
    if (!Array.isArray(state.presets) || state.presets.length === 0) {
      return {
        id: "default-fallback",
        name: "標準テーマ（未設定）",
        colorHex: "#0f766e",
        fontType: "ゴシック体（モダン）",
      }
    }
    return state.presets.find((p) => p.id === state.activePresetId) || state.presets[0]
  }

  function showToast(message) {
    els.toast.textContent = message
    els.toast.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden")
    }, 3200)
  }

  // Persistence
  function normalizeState(raw) {
    const seed = createSeedState()
    if (!raw || typeof raw !== "object") return seed

    const siteSettings = {
      siteName:
        typeof raw.siteSettings?.siteName === "string"
          ? raw.siteSettings.siteName
          : seed.siteSettings.siteName,
      tagline:
        typeof raw.siteSettings?.tagline === "string"
          ? raw.siteSettings.tagline
          : seed.siteSettings.tagline,
      copyright:
        typeof raw.siteSettings?.copyright === "string"
          ? raw.siteSettings.copyright
          : seed.siteSettings.copyright,
    }

    const pages = Array.isArray(raw.pages)
      ? raw.pages.map((p) => ({
          id: String(p.id || makeId("page")),
          title: String(p.title || "無題ページ"),
          slug: normalizeSlug(p.slug || "page"),
          type: PAGE_TYPES.includes(p.type) ? p.type : "その他",
          status: PAGE_STATUSES.includes(p.status) ? p.status : "下書き",
          headline: String(p.headline || ""),
          lead: String(p.lead || ""),
          sections: String(p.sections || ""),
          ctaText: String(p.ctaText || ""),
          ctaUrl: String(p.ctaUrl || ""),
          updatedAt: String(p.updatedAt || todayIso()),
        }))
      : []

    const navItems = Array.isArray(raw.navItems)
      ? raw.navItems.map((n) => ({
          id: String(n.id || makeId("nav")),
          label: String(n.label || "リンク"),
          slug: String(n.slug || "/"),
          order: Number.isFinite(Number(n.order)) ? Number(n.order) : 50,
        }))
      : []

    const presets = Array.isArray(raw.presets)
      ? raw.presets.map((pr) => ({
          id: String(pr.id || makeId("preset")),
          name: String(pr.name || "カスタムテーマ"),
          colorHex: sanitizeHex(pr.colorHex),
          fontType: FONT_FAMILIES[pr.fontType] ? pr.fontType : "ゴシック体（モダン）",
        }))
      : []

    const activePresetId = presets.some((p) => p.id === raw.activePresetId)
      ? raw.activePresetId
      : presets[0]?.id || null

    return {
      siteSettings,
      activePresetId,
      pages,
      navItems,
      presets,
    }
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) {
        const seed = createSeedState()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
        return seed
      }
      const parsed = JSON.parse(saved)
      return normalizeState(parsed)
    } catch {
      return createSeedState()
    }
  }

  async function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      showToast("ブラウザ保存容量の上限に達しました。JSONバックアップを推奨します。")
    }

    if (dirHandle) {
      try {
        const fileHandle = await dirHandle.getFileHandle(DATA_FILENAME, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(JSON.stringify(state, null, 2))
        await writable.close()
        updateStorageUI()
      } catch {
        els.storageBar.classList.remove("is-connected")
        els.storageBar.classList.add("is-reconnect")
        els.storageStatusText.textContent =
          "フォルダ保存権限が切れています（localStorageには保存済み）。再接続してください。"
      }
    }
  }

  function updateStorageUI() {
    const fsSupported = typeof window.showDirectoryPicker === "function"

    if (!fsSupported) {
      els.barConnectFolderBtn.classList.add("hidden")
      els.connectFolderBtn.disabled = true
      els.connectFolderBtn.textContent = "非対応ブラウザ（localStorage保存中）"
      els.fsApiDescription.textContent =
        "現在お使いのブラウザは File System Access API に非対応のため、自動的にブラウザ内保存（localStorage）で動作しています。PC間の移行はJSONバックアップをご利用ください。"
    }

    if (dirHandle) {
      els.storageBar.classList.add("is-connected")
      els.storageBar.classList.remove("is-reconnect")
      els.storageStatusText.textContent = `保存先：フォルダ自動保存中（${dirHandle.name} / ${DATA_FILENAME}）＋ localStorage`
      els.barConnectFolderBtn.textContent = "📁 フォルダ変更"
      els.writeHtmlToFolderBtn.classList.remove("hidden")
      els.disconnectFolderBtn.classList.remove("hidden")
    } else {
      els.storageBar.classList.remove("is-connected", "is-reconnect")
      els.storageStatusText.textContent = "保存先：ブラウザ内保存（localStorage・外部送信なし）"
      els.barConnectFolderBtn.textContent = "📁 フォルダ自動保存を接続"
      els.writeHtmlToFolderBtn.classList.add("hidden")
      els.disconnectFolderBtn.classList.add("hidden")
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("このブラウザはフォルダ自動保存に非対応です（localStorageへ自動保存中）")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      dirHandle = handle

      // Check if existing data file exists
      try {
        const existingHandle = await dirHandle.getFileHandle(DATA_FILENAME)
        const existingFile = await existingHandle.getFile()
        const existingText = await existingFile.text()
        if (existingText.trim()) {
          const parsed = JSON.parse(existingText)
          if (
            window.confirm(
              `選択したフォルダ内に既存の「${DATA_FILENAME}」が見つかりました。\nフォルダ内のデータを読み込みますか？（キャンセルを押すと現在の画面データで上書き保存します）`,
            )
          ) {
            state = normalizeState(parsed)
            resetAllEditStates()
            renderAll()
          }
        }
      } catch {
        // File does not exist yet — create on saveState
      }

      await saveState()
      updateStorageUI()
      showToast(`フォルダ「${dirHandle.name}」への自動保存を接続しました`)
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("フォルダ接続に失敗しました。localStorage保存を継続します。")
      }
    }
  }

  function disconnectFolder() {
    dirHandle = null
    updateStorageUI()
    showToast("フォルダ自動保存を解除しました（localStorage保存は継続します）")
  }

  // Standalone HTML Generator
  function generateStandaloneHtml(page) {
    const preset = getActivePreset()
    const brandColor = sanitizeHex(preset.colorHex)
    const fontFamily = FONT_FAMILIES[preset.fontType] || FONT_FAMILIES["ゴシック体（モダン）"]
    const siteName = state.siteSettings.siteName || "コーポレートサイト"
    const tagline = state.siteSettings.tagline || ""
    const copyright = state.siteSettings.copyright || `© ${new Date().getFullYear()} ${siteName}`
    const sortedNav = [...state.navItems].sort((a, b) => a.order - b.order)
    const sections = parseSections(page.sections)

    const navHtml = sortedNav
      .map(
        (item) => `<a href="${escapeHtml(sanitizeUrl(item.slug))}">${escapeHtml(item.label)}</a>`,
      )
      .join("\n          ")

    const sectionsHtml =
      sections.length > 0
        ? sections
            .map(
              (sec, idx) => `
          <article class="sec-card">
            <div class="sec-num">0${idx + 1}</div>
            ${sec.title ? `<h2>${escapeHtml(sec.title)}</h2>` : ""}
            <p>${escapeHtml(sec.body)}</p>
          </article>`,
            )
            .join("\n")
        : `<p class="empty-copy">本文セクションは現在準備中です。</p>`

    const ctaHtml =
      page.ctaText && page.ctaText.trim()
        ? `<div class="cta-wrap"><a class="cta-btn" href="${escapeHtml(sanitizeUrl(page.ctaUrl))}">${escapeHtml(page.ctaText)}</a></div>`
        : ""

    return `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(page.title)}｜${escapeHtml(siteName)}</title>
    <meta name="description" content="${escapeHtml(page.lead || page.headline)}" />
    <style>
      :root {
        --brand: ${brandColor};
        --bg: #f8fafc;
        --surface: #ffffff;
        --text: #1e293b;
        --muted: #5b6b79;
        --border: #e2e8f0;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: ${fontFamily};
        color: var(--text);
        background: var(--bg);
        line-height: 1.75;
      }
      header {
        background: var(--surface);
        border-bottom: 1px solid var(--border);
      }
      .wrap {
        max-width: 960px;
        margin: 0 auto;
        padding: 0 20px;
      }
      .header-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding: 16px 0;
      }
      .logo {
        font-weight: 800;
        font-size: 1.08rem;
        color: var(--brand);
        text-decoration: none;
      }
      .tagline {
        font-size: 0.78rem;
        color: var(--muted);
        display: block;
        font-weight: 400;
      }
      nav {
        display: flex;
        gap: 16px;
        flex-wrap: wrap;
      }
      nav a {
        color: var(--text);
        text-decoration: none;
        font-size: 0.9rem;
        font-weight: 600;
      }
      nav a:hover {
        color: var(--brand);
      }
      .hero {
        background: linear-gradient(135deg, var(--brand) 0%, #0f172a 100%);
        color: #ffffff;
        padding: 56px 0;
      }
      .hero-badge {
        display: inline-block;
        background: rgba(255, 255, 255, 0.18);
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 0.8rem;
        font-weight: 700;
        margin-bottom: 14px;
      }
      .hero h1 {
        margin: 0 0 14px;
        font-size: clamp(1.5rem, 3.2vw, 2.2rem);
        line-height: 1.35;
      }
      .hero p {
        margin: 0;
        max-width: 720px;
        opacity: 0.92;
        font-size: 1rem;
      }
      main {
        padding: 44px 0 64px;
      }
      .sec-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 18px;
      }
      .sec-card {
        background: var(--surface);
        border: 1px solid var(--border);
        border-top: 4px solid var(--brand);
        border-radius: 10px;
        padding: 20px;
      }
      .sec-num {
        font-size: 0.78rem;
        font-weight: 800;
        color: var(--brand);
        margin-bottom: 6px;
      }
      .sec-card h2 {
        margin: 0 0 8px;
        font-size: 1.05rem;
      }
      .sec-card p {
        margin: 0;
        font-size: 0.92rem;
        color: var(--muted);
      }
      .cta-wrap {
        margin-top: 36px;
        text-align: center;
      }
      .cta-btn {
        display: inline-block;
        background: var(--brand);
        color: #ffffff;
        text-decoration: none;
        font-weight: 700;
        padding: 14px 28px;
        border-radius: 999px;
      }
      footer {
        background: var(--surface);
        border-top: 1px solid var(--border);
        padding: 24px 0;
        text-align: center;
        font-size: 0.82rem;
        color: var(--muted);
      }
    </style>
  </head>
  <body>
    <header>
      <div class="wrap header-inner">
        <a class="logo" href="/index.html">
          ${escapeHtml(siteName)}
          ${tagline ? `<span class="tagline">${escapeHtml(tagline)}</span>` : ""}
        </a>
        <nav aria-label="グローバルナビゲーション">
          ${navHtml}
        </nav>
      </div>
    </header>
    <section class="hero">
      <div class="wrap">
        <span class="hero-badge">${escapeHtml(page.type)}</span>
        <h1>${escapeHtml(page.headline || page.title)}</h1>
        ${page.lead ? `<p>${escapeHtml(page.lead)}</p>` : ""}
      </div>
    </section>
    <main>
      <div class="wrap">
        <div class="sec-grid">
          ${sectionsHtml}
        </div>
        ${ctaHtml}
      </div>
    </main>
    <footer>
      <div class="wrap">${escapeHtml(copyright)}</div>
    </footer>
  </body>
</html>
`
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
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function downloadPageHtml(page) {
    const html = generateStandaloneHtml(page)
    const filename = `${normalizeSlug(page.slug).replace(/\//g, "-")}.html`
    downloadFile(filename, html, "text/html;charset=utf-8")
    showToast(`「${filename}」を静的HTMLとして書き出しました`)
  }

  // Tab switching
  function switchTab(tabName) {
    activeTab = tabName
    els.tabBtns.forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName
      btn.classList.toggle("active", isMatch)
      btn.setAttribute("aria-selected", String(isMatch))
    })
    els.tabPanels.forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  // Renderers
  function renderKpis() {
    const total = state.pages.length
    const ready = state.pages.filter((p) => p.status === "公開準備完了").length
    const editing = total - ready
    const totalSections = state.pages.reduce((sum, p) => sum + countPageSections(p), 0)

    els.kpiTotalPages.textContent = `${total}ページ`
    els.kpiReadyPages.textContent = `${ready}ページ`
    els.kpiEditingPages.textContent = `${editing}ページ`
    els.kpiTotalSections.textContent = `${totalSections}件`
  }

  function renderPresetSelector() {
    const active = getActivePreset()
    if (state.presets.length === 0) {
      els.listPresetSelect.innerHTML = `<option value="">標準テーマ（プリセット未登録）</option>`
      els.listPresetSelect.disabled = true
      return
    }
    els.listPresetSelect.disabled = false
    els.listPresetSelect.innerHTML = state.presets
      .map(
        (pr) =>
          `<option value="${escapeHtml(pr.id)}" ${pr.id === active.id ? "selected" : ""}>${escapeHtml(pr.name)}（${escapeHtml(pr.colorHex)}）</option>`,
      )
      .join("")
  }

  function renderStatusChips() {
    const counts = {
      all: state.pages.length,
      公開準備完了: state.pages.filter((p) => p.status === "公開準備完了").length,
      作成中: state.pages.filter((p) => p.status === "作成中").length,
      下書き: state.pages.filter((p) => p.status === "下書き").length,
    }

    const defs = [
      { value: "all", label: "すべて", dot: "#0f766e" },
      { value: "公開準備完了", label: "公開準備完了", dot: "#15803d" },
      { value: "作成中", label: "作成中", dot: "#b45309" },
      { value: "下書き", label: "下書き", dot: "#64748b" },
    ]

    els.statusChips.innerHTML = defs
      .map(
        (d) => `
        <button type="button" class="chip-btn ${filters.status === d.value ? "active" : ""}" data-status-chip="${escapeHtml(d.value)}">
          <span class="chip-dot" style="background:${d.dot}"></span>
          ${escapeHtml(d.label)} (${counts[d.value]})
        </button>`,
      )
      .join("")
  }

  function getFilteredPages() {
    const q = filters.search.trim().toLowerCase()
    return state.pages.filter((page) => {
      if (filters.type !== "all" && page.type !== filters.type) return false
      if (filters.status !== "all" && page.status !== filters.status) return false
      if (q) {
        const hay = [
          page.title,
          page.slug,
          page.type,
          page.status,
          page.headline,
          page.lead,
          page.sections,
          page.ctaText,
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  function renderPageList() {
    renderKpis()
    renderPresetSelector()
    renderStatusChips()

    const filtered = getFilteredPages()
    els.listCountText.textContent = `表示中：${filtered.length}件（全${state.pages.length}件）`

    if (state.pages.length === 0) {
      els.pageListContainer.innerHTML = `
        <div class="empty-state">
          <p><strong>管理ページがまだ登録されていません（0件）</strong></p>
          <p>「新規ページ作成」からページを追加するか、サンプルデータを再投入してお試しください。</p>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-primary btn-sm" data-empty-action="create">＋ 新規ページを作成</button>
            <button type="button" class="btn btn-warning btn-sm" data-empty-action="reseed">サンプルデータを再投入</button>
          </div>
        </div>
      `
      return
    }

    if (filtered.length === 0) {
      els.pageListContainer.innerHTML = `
        <div class="empty-state">
          <p>検索・絞り込み条件に一致するページがありません。</p>
          <button type="button" class="btn btn-sm" data-empty-action="clear-filter">条件をクリア</button>
        </div>
      `
      return
    }

    els.pageListContainer.innerHTML = filtered
      .map((page) => {
        const sections = parseSections(page.sections)
        const statusClass =
          page.status === "公開準備完了"
            ? "badge-status-ready"
            : page.status === "作成中"
              ? "badge-status-wip"
              : "badge-status-draft"
        const cardClass =
          page.status === "作成中" ? "is-wip" : page.status === "下書き" ? "is-draft" : ""
        const sectionPills = sections
          .slice(0, 4)
          .map(
            (s, i) =>
              `<span class="section-pill">${i + 1}. ${escapeHtml(s.title || s.body.slice(0, 28))}</span>`,
          )
          .join("")
        const moreSections =
          sections.length > 4
            ? `<span class="section-pill">ほか +${sections.length - 4}件</span>`
            : ""

        return `
        <article class="record-card ${cardClass}" data-page-id="${escapeHtml(page.id)}">
          <div class="record-top">
            <div class="record-title-wrap">
              <div class="record-id">/${escapeHtml(page.slug)}.html</div>
              <h3 class="record-title">${escapeHtml(page.title)}</h3>
            </div>
            <div class="record-badges">
              <span class="badge badge-type">${escapeHtml(page.type)}</span>
              <span class="badge ${statusClass}">${escapeHtml(page.status)}</span>
            </div>
          </div>

          <div class="record-meta">
            <div class="meta-item">
              <span class="meta-label">スラッグURL</span>
              <span class="meta-value">/${escapeHtml(page.slug)}.html</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">セクション数</span>
              <span class="meta-value">${sections.length}セクション</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">CTAボタン</span>
              <span class="meta-value">${escapeHtml(page.ctaText || "未設定")}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">最終更新</span>
              <span class="meta-value">${escapeHtml(page.updatedAt)}</span>
            </div>
          </div>

          <div class="record-memo">
            <p class="record-headline">${escapeHtml(page.headline || "（見出し未設定）")}</p>
            ${page.lead ? `<p class="record-lead">${escapeHtml(page.lead)}</p>` : ""}
            <div class="section-pill-list">
              ${sectionPills || '<span class="section-pill">本文セクションなし</span>'}
              ${moreSections}
            </div>
          </div>

          <div class="record-footer">
            <div class="quick-status-wrap">
              <label class="field-label" for="qs-${escapeHtml(page.id)}">状態変更:</label>
              <select
                id="qs-${escapeHtml(page.id)}"
                class="quick-status-select"
                data-quick-status="${escapeHtml(page.id)}"
              >
                ${PAGE_STATUSES.map(
                  (st) =>
                    `<option value="${escapeHtml(st)}" ${page.status === st ? "selected" : ""}>${escapeHtml(st)}</option>`,
                ).join("")}
              </select>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm" data-action="preview" data-id="${escapeHtml(page.id)}">
                👁 プレビュー
              </button>
              <button type="button" class="btn btn-primary btn-sm" data-action="export-html" data-id="${escapeHtml(page.id)}">
                ⬇️ HTML書き出し
              </button>
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(page.id)}">
                ✏️ 編集
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(page.id)}">
                🗑 削除
              </button>
            </div>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasterTab() {
    // Site settings
    els.siteNameInput.value = state.siteSettings.siteName || ""
    els.siteTaglineInput.value = state.siteSettings.tagline || ""
    els.siteCopyrightInput.value = state.siteSettings.copyright || ""

    // Nav menu list
    const sortedNav = [...state.navItems].sort((a, b) => a.order - b.order)
    if (sortedNav.length === 0) {
      els.navListContainer.innerHTML = `
        <div class="empty-state empty-state-compact">
          ナビメニューが未登録です（0件）。下のフォームから追加できます。
        </div>
      `
    } else {
      els.navListContainer.innerHTML = sortedNav
        .map(
          (item) => `
          <div class="master-item">
            <div class="master-info">
              <span class="master-order">#${escapeHtml(item.order)}</span>
              <span class="master-name">${escapeHtml(item.label)}</span>
              <span class="master-desc">${escapeHtml(item.slug)}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" data-nav-action="edit" data-id="${escapeHtml(item.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-nav-action="delete" data-id="${escapeHtml(item.id)}">削除</button>
            </div>
          </div>`,
        )
        .join("")
    }

    // Design presets list
    if (state.presets.length === 0) {
      els.presetListContainer.innerHTML = `
        <div class="empty-state empty-state-compact">
          デザインプリセットが未登録です（0件）。下のフォームから追加できます。
        </div>
      `
    } else {
      const active = getActivePreset()
      els.presetListContainer.innerHTML = state.presets
        .map((pr) => {
          const isActive = pr.id === active.id
          return `
          <div class="master-item ${isActive ? "is-active" : ""}">
            <div class="master-info">
              <span class="master-swatch" style="background:${sanitizeHex(pr.colorHex)}"></span>
              <div>
                <div class="master-name">
                  ${escapeHtml(pr.name)}
                  ${isActive ? '<span class="badge badge-active-preset">適用中</span>' : ""}
                </div>
                <div class="master-desc">${escapeHtml(pr.colorHex)} / ${escapeHtml(pr.fontType)}</div>
              </div>
            </div>
            <div class="btn-row">
              ${
                isActive
                  ? ""
                  : `<button type="button" class="btn btn-secondary btn-sm" data-preset-action="apply" data-id="${escapeHtml(pr.id)}">適用</button>`
              }
              <button type="button" class="btn btn-sm" data-preset-action="edit" data-id="${escapeHtml(pr.id)}">編集</button>
              <button type="button" class="btn btn-danger btn-sm" data-preset-action="delete" data-id="${escapeHtml(pr.id)}">削除</button>
            </div>
          </div>`
        })
        .join("")
    }
  }

  function renderAll() {
    renderPageList()
    renderMasterTab()
    updateStorageUI()
  }

  // Page Form Helpers
  function resetPageForm() {
    editingPageId = null
    els.pageForm.reset()
    els.pageIdInput.value = ""
    els.pageTypeInput.value = "トップ"
    els.pageStatusInput.value = "公開準備完了"
    els.formHeading.textContent = "新規ページ作成"
    els.pageSubmitBtn.textContent = "ページを登録する"
    els.pageEditBanner.classList.add("hidden")
  }

  function startEditPage(pageId) {
    const page = state.pages.find((p) => p.id === pageId)
    if (!page) return
    editingPageId = page.id
    els.pageIdInput.value = page.id
    els.pageTitleInput.value = page.title
    els.pageSlugInput.value = page.slug
    els.pageTypeInput.value = PAGE_TYPES.includes(page.type) ? page.type : "トップ"
    els.pageStatusInput.value = PAGE_STATUSES.includes(page.status) ? page.status : "作成中"
    els.pageHeadlineInput.value = page.headline
    els.pageLeadInput.value = page.lead
    els.pageSectionsInput.value = page.sections
    els.pageCtaTextInput.value = page.ctaText
    els.pageCtaUrlInput.value = page.ctaUrl

    els.formHeading.textContent = `ページ編集：${page.title}`
    els.pageSubmitBtn.textContent = "変更を保存する"
    els.pageEditBannerText.textContent = `「${page.title}（/${page.slug}.html）」を編集中です`
    els.pageEditBanner.classList.remove("hidden")
    switchTab("form")
    els.pageTitleInput.focus()
  }

  // Nav Form Helpers
  function resetNavForm() {
    editingNavId = null
    els.navForm.reset()
    els.navIdInput.value = ""
    const maxOrder = state.navItems.reduce((m, n) => Math.max(m, Number(n.order) || 0), 0)
    els.navOrderInput.value = String(maxOrder + 10)
    els.navSubmitBtn.textContent = "＋ メニューを追加"
    els.navEditBanner.classList.add("hidden")
  }

  function startEditNav(navId) {
    const item = state.navItems.find((n) => n.id === navId)
    if (!item) return
    editingNavId = item.id
    els.navIdInput.value = item.id
    els.navLabelInput.value = item.label
    els.navSlugInput.value = item.slug
    els.navOrderInput.value = String(item.order)
    els.navSubmitBtn.textContent = "変更を保存"
    els.navEditBannerText.textContent = `ナビ項目「${item.label}」を編集中`
    els.navEditBanner.classList.remove("hidden")
    els.navLabelInput.focus()
  }

  // Preset Form Helpers
  function resetPresetForm() {
    editingPresetId = null
    els.presetForm.reset()
    els.presetIdInput.value = ""
    els.presetColorPicker.value = "#0f766e"
    els.presetColorHex.value = "#0f766e"
    els.presetFontInput.value = "ゴシック体（モダン）"
    els.presetSubmitBtn.textContent = "＋ プリセットを追加"
    els.presetEditBanner.classList.add("hidden")
  }

  function startEditPreset(presetId) {
    const preset = state.presets.find((p) => p.id === presetId)
    if (!preset) return
    editingPresetId = preset.id
    els.presetIdInput.value = preset.id
    els.presetNameInput.value = preset.name
    const hex = sanitizeHex(preset.colorHex)
    els.presetColorPicker.value = hex
    els.presetColorHex.value = hex
    els.presetFontInput.value = FONT_FAMILIES[preset.fontType]
      ? preset.fontType
      : "ゴシック体（モダン）"
    els.presetSubmitBtn.textContent = "変更を保存"
    els.presetEditBannerText.textContent = `プリセット「${preset.name}」を編集中`
    els.presetEditBanner.classList.remove("hidden")
    els.presetNameInput.focus()
  }

  function resetAllEditStates() {
    resetPageForm()
    resetNavForm()
    resetPresetForm()
    closePreviewModal()
  }

  // Preview Modal
  function openPreviewModal(pageId) {
    const page = state.pages.find((p) => p.id === pageId)
    if (!page) return
    previewPageId = page.id
    const preset = getActivePreset()
    previewHtmlCache = generateStandaloneHtml(page)
    els.previewModalTitle.textContent = `プレビュー：${page.title}`
    els.previewModalMeta.textContent = `/${page.slug}.html ・ 適用デザイン：${preset.name}（${preset.colorHex}）`
    els.previewIframe.srcdoc = previewHtmlCache
    els.previewFrameShell.classList.remove("is-mobile")
    els.previewDesktopBtn.classList.add("active-view-btn")
    els.previewMobileBtn.classList.remove("active-view-btn")
    els.previewModal.classList.remove("hidden")
  }

  function closePreviewModal() {
    previewPageId = null
    previewHtmlCache = ""
    els.previewModal.classList.add("hidden")
    els.previewIframe.srcdoc = ""
  }

  // CSV Export (UTF-8 BOM)
  function csvCell(val) {
    const str = String(val ?? "")
    return `"${str.replace(/"/g, '""')}"`
  }

  function exportCsv() {
    const headers = [
      "ID",
      "ページ名",
      "スラッグURL",
      "種別",
      "ステータス",
      "見出しキャッチ",
      "リード文",
      "セクション数",
      "本文セクション",
      "CTA文言",
      "CTA URL",
      "最終更新日",
    ]
    const rows = state.pages.map((p) => [
      p.id,
      p.title,
      `/${p.slug}.html`,
      p.type,
      p.status,
      p.headline,
      p.lead,
      countPageSections(p),
      p.sections,
      p.ctaText,
      p.ctaUrl,
      p.updatedAt,
    ])
    const csvBody = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")
    const bom = "\uFEFF"
    downloadFile(`studio-daitai-pages-${todayIso()}.csv`, bom + csvBody, "text/csv;charset=utf-8")
    showToast(`UTF-8 BOM付きCSV（${state.pages.length}件）をダウンロードしました`)
  }

  // JSON Export / Import
  function exportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "studio-daitai",
      version: 1,
      ...state,
    }
    downloadFile(
      `studio-daitai-backup-${todayIso()}.json`,
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました")
  }

  async function importJsonFile(file) {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.pages)) {
        showToast("JSON形式が正しくありません（pages配列が見つかりません）")
        return
      }
      if (
        !window.confirm(
          `選択したJSONバックアップ（${parsed.pages.length}ページ）を復元します。\n現在のデータは上書きされます。よろしいですか？`,
        )
      ) {
        return
      }
      state = normalizeState(parsed)
      resetAllEditStates()
      await saveState()
      renderAll()
      showToast(`JSONから復元しました（${state.pages.length}ページ）`)
    } catch {
      showToast("JSONファイルの読み込みに失敗しました")
    } finally {
      els.importJsonInput.value = ""
    }
  }

  async function reseedSampleData() {
    if (
      !window.confirm(
        "サンプルデータ（5ページ・4ナビメニュー・3デザインプリセット）を再投入します。\n現在のデータは上書きされます。よろしいですか？",
      )
    ) {
      return
    }
    state = createSeedState()
    filters = { search: "", type: "all", status: "all" }
    els.filterSearch.value = ""
    els.filterType.value = "all"
    els.filterStatus.value = "all"
    resetAllEditStates()
    await saveState()
    renderAll()
    showToast("サンプルデータを再投入しました")
  }

  async function resetAllData() {
    if (
      !window.confirm(
        "全データ（ページ・ナビメニュー・デザインプリセット）を0件に初期化します。\nこの操作は取り消せません。本当によろしいですか？",
      )
    ) {
      return
    }
    state = {
      siteSettings: {
        siteName: "新規コーポレートサイト",
        tagline: "",
        copyright: `© ${new Date().getFullYear()}`,
      },
      activePresetId: null,
      pages: [],
      navItems: [],
      presets: [],
    }
    filters = { search: "", type: "all", status: "all" }
    els.filterSearch.value = ""
    els.filterType.value = "all"
    els.filterStatus.value = "all"
    resetAllEditStates()
    await saveState()
    renderAll()
    showToast("全データを0件に初期化しました")
  }

  async function writeAllHtmlToFolder() {
    if (!dirHandle) {
      showToast("先に保存先フォルダを接続してください")
      return
    }
    if (state.pages.length === 0) {
      showToast("書き出すページがありません")
      return
    }
    try {
      for (const page of state.pages) {
        const filename = `${normalizeSlug(page.slug).replace(/\//g, "-")}.html`
        const fh = await dirHandle.getFileHandle(filename, { create: true })
        const writable = await fh.createWritable()
        await writable.write(generateStandaloneHtml(page))
        await writable.close()
      }
      showToast(`接続フォルダへ全${state.pages.length}ページのHTMLを書き出しました`)
    } catch {
      showToast("フォルダへのHTML書き出しに失敗しました")
    }
  }

  // Event Wiring
  els.tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  })

  els.headerNewPageBtn.addEventListener("click", () => {
    resetPageForm()
    switchTab("form")
    els.pageTitleInput.focus()
  })

  els.barConnectFolderBtn.addEventListener("click", connectFolder)
  els.barOpenDataTabBtn.addEventListener("click", () => switchTab("data"))

  // List filters
  els.filterSearch.addEventListener("input", () => {
    filters.search = els.filterSearch.value
    renderPageList()
  })

  els.filterType.addEventListener("change", () => {
    filters.type = els.filterType.value
    renderPageList()
  })

  els.filterStatus.addEventListener("change", () => {
    filters.status = els.filterStatus.value
    renderPageList()
  })

  els.clearFilterBtn.addEventListener("click", () => {
    filters = { search: "", type: "all", status: "all" }
    els.filterSearch.value = ""
    els.filterType.value = "all"
    els.filterStatus.value = "all"
    renderPageList()
  })

  els.statusChips.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-status-chip]")
    if (!btn) return
    filters.status = btn.dataset.statusChip
    els.filterStatus.value = filters.status
    renderPageList()
  })

  els.listPresetSelect.addEventListener("change", async () => {
    state.activePresetId = els.listPresetSelect.value || null
    await saveState()
    renderMasterTab()
    const active = getActivePreset()
    showToast(`適用デザインを「${active.name}」に変更しました`)
  })

  els.exportAllReadyBtn.addEventListener("click", () => {
    const readyPages = state.pages.filter((p) => p.status === "公開準備完了")
    if (readyPages.length === 0) {
      showToast("「公開準備完了」ステータスのページがありません")
      return
    }
    readyPages.forEach((p, idx) => {
      setTimeout(() => downloadPageHtml(p), idx * 180)
    })
    showToast(`公開準備完了の${readyPages.length}ページを順次HTML出力しています`)
  })

  // Page list delegated events
  els.pageListContainer.addEventListener("click", async (e) => {
    const emptyBtn = e.target.closest("[data-empty-action]")
    if (emptyBtn) {
      const act = emptyBtn.dataset.emptyAction
      if (act === "create") {
        resetPageForm()
        switchTab("form")
      } else if (act === "reseed") {
        await reseedSampleData()
      } else if (act === "clear-filter") {
        filters = { search: "", type: "all", status: "all" }
        els.filterSearch.value = ""
        els.filterType.value = "all"
        els.filterStatus.value = "all"
        renderPageList()
      }
      return
    }

    const actionBtn = e.target.closest("[data-action]")
    if (!actionBtn) return
    const action = actionBtn.dataset.action
    const id = actionBtn.dataset.id
    const page = state.pages.find((p) => p.id === id)
    if (!page) return

    if (action === "preview") {
      openPreviewModal(id)
    } else if (action === "export-html") {
      downloadPageHtml(page)
    } else if (action === "edit") {
      startEditPage(id)
    } else if (action === "delete") {
      if (
        !window.confirm(
          `ページ「${page.title}（/${page.slug}.html）」を削除しますか？\nこの操作は取り消せません。`,
        )
      ) {
        return
      }
      state.pages = state.pages.filter((p) => p.id !== id)
      if (editingPageId === id) resetPageForm()
      if (previewPageId === id) closePreviewModal()
      await saveState()
      renderPageList()
      showToast(`ページ「${page.title}」を削除しました`)
    }
  })

  els.pageListContainer.addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-quick-status]")
    if (!sel) return
    const id = sel.dataset.quickStatus
    const page = state.pages.find((p) => p.id === id)
    if (!page) return
    page.status = sel.value
    page.updatedAt = todayIso()
    await saveState()
    renderPageList()
    showToast(`「${page.title}」のステータスを「${page.status}」へ変更しました`)
  })

  // Page Form submit & cancel
  els.pageForm.addEventListener("submit", async (e) => {
    e.preventDefault()
    const title = els.pageTitleInput.value.trim()
    const rawSlug = els.pageSlugInput.value.trim()
    const headline = els.pageHeadlineInput.value.trim()

    if (!title || !rawSlug || !headline) {
      showToast("ページ名・スラッグURL・見出しキャッチは必須です")
      return
    }

    const slug = normalizeSlug(rawSlug)
    const duplicate = state.pages.find((p) => p.slug === slug && p.id !== editingPageId)
    if (duplicate) {
      showToast(`スラッグ「${slug}」は別ページ（${duplicate.title}）で使用済みです`)
      return
    }

    const payload = {
      id: editingPageId || makeId("page"),
      title,
      slug,
      type: els.pageTypeInput.value,
      status: els.pageStatusInput.value,
      headline,
      lead: els.pageLeadInput.value.trim(),
      sections: els.pageSectionsInput.value.trim(),
      ctaText: els.pageCtaTextInput.value.trim(),
      ctaUrl: els.pageCtaUrlInput.value.trim(),
      updatedAt: todayIso(),
    }

    if (editingPageId) {
      state.pages = state.pages.map((p) => (p.id === editingPageId ? payload : p))
      showToast(`ページ「${payload.title}」を更新しました`)
    } else {
      state.pages.unshift(payload)
      showToast(`新規ページ「${payload.title}」を登録しました`)
    }

    resetPageForm()
    await saveState()
    renderPageList()
    switchTab("list")
  })

  els.cancelPageEditBtn.addEventListener("click", () => {
    if (!window.confirm("編集内容を破棄して新規作成モードに戻りますか？")) return
    resetPageForm()
    showToast("ページ編集をキャンセルしました")
  })

  els.pageResetBtn.addEventListener("click", () => {
    if (!window.confirm("入力中のフォーム内容をクリアしますか？")) return
    resetPageForm()
  })

  // Master Tab: Site Settings
  els.siteSettingsForm.addEventListener("submit", async (e) => {
    e.preventDefault()
    const siteName = els.siteNameInput.value.trim()
    if (!siteName) {
      showToast("サイト名・会社名を入力してください")
      return
    }
    state.siteSettings = {
      siteName,
      tagline: els.siteTaglineInput.value.trim(),
      copyright: els.siteCopyrightInput.value.trim(),
    }
    await saveState()
    showToast("サイト共通基本情報を保存しました")
  })

  // Master Tab: Nav Menu CRUD
  els.navForm.addEventListener("submit", async (e) => {
    e.preventDefault()
    const label = els.navLabelInput.value.trim()
    const slug = els.navSlugInput.value.trim()
    const order = Number(els.navOrderInput.value)

    if (!label || !slug) {
      showToast("メニュー名とリンク先スラッグは必須です")
      return
    }

    const payload = {
      id: editingNavId || makeId("nav"),
      label,
      slug,
      order: Number.isFinite(order) && order > 0 ? order : 50,
    }

    if (editingNavId) {
      state.navItems = state.navItems.map((n) => (n.id === editingNavId ? payload : n))
      showToast(`ナビ項目「${payload.label}」を更新しました`)
    } else {
      state.navItems.push(payload)
      showToast(`ナビ項目「${payload.label}」を追加しました`)
    }

    resetNavForm()
    await saveState()
    renderMasterTab()
  })

  els.cancelNavEditBtn.addEventListener("click", () => {
    if (!window.confirm("ナビ項目の編集をキャンセルしますか？")) return
    resetNavForm()
  })

  els.navListContainer.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-nav-action]")
    if (!btn) return
    const action = btn.dataset.navAction
    const id = btn.dataset.id
    const item = state.navItems.find((n) => n.id === id)
    if (!item) return

    if (action === "edit") {
      startEditNav(id)
    } else if (action === "delete") {
      if (!window.confirm(`ナビ項目「${item.label}（${item.slug}）」を削除しますか？`)) {
        return
      }
      state.navItems = state.navItems.filter((n) => n.id !== id)
      if (editingNavId === id) resetNavForm()
      await saveState()
      renderMasterTab()
      showToast(`ナビ項目「${item.label}」を削除しました`)
    }
  })

  // Master Tab: Design Preset CRUD
  els.presetColorPicker.addEventListener("input", () => {
    els.presetColorHex.value = els.presetColorPicker.value.toLowerCase()
  })

  els.presetColorHex.addEventListener("input", () => {
    const val = els.presetColorHex.value.trim()
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      els.presetColorPicker.value = val.toLowerCase()
    }
  })

  els.presetForm.addEventListener("submit", async (e) => {
    e.preventDefault()
    const name = els.presetNameInput.value.trim()
    const hexRaw = els.presetColorHex.value.trim()
    const fontType = els.presetFontInput.value

    if (!name) {
      showToast("プリセット名を入力してください")
      return
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(hexRaw)) {
      showToast("メイン色HEXは #0f766e のように6桁HEX形式で入力してください")
      return
    }

    const payload = {
      id: editingPresetId || makeId("preset"),
      name,
      colorHex: hexRaw.toLowerCase(),
      fontType,
    }

    if (editingPresetId) {
      state.presets = state.presets.map((p) => (p.id === editingPresetId ? payload : p))
      showToast(`デザインプリセット「${payload.name}」を更新しました`)
    } else {
      state.presets.push(payload)
      if (!state.activePresetId) {
        state.activePresetId = payload.id
      }
      showToast(`デザインプリセット「${payload.name}」を追加しました`)
    }

    resetPresetForm()
    await saveState()
    renderAll()
  })

  els.cancelPresetEditBtn.addEventListener("click", () => {
    if (!window.confirm("デザインプリセットの編集をキャンセルしますか？")) return
    resetPresetForm()
  })

  els.presetListContainer.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-preset-action]")
    if (!btn) return
    const action = btn.dataset.presetAction
    const id = btn.dataset.id
    const preset = state.presets.find((p) => p.id === id)
    if (!preset) return

    if (action === "apply") {
      state.activePresetId = id
      await saveState()
      renderAll()
      showToast(`デザイン「${preset.name}」を適用しました`)
    } else if (action === "edit") {
      startEditPreset(id)
    } else if (action === "delete") {
      if (!window.confirm(`デザインプリセット「${preset.name}」を削除しますか？`)) {
        return
      }
      state.presets = state.presets.filter((p) => p.id !== id)
      if (editingPresetId === id) resetPresetForm()
      if (state.activePresetId === id) {
        state.activePresetId = state.presets[0]?.id || null
      }
      await saveState()
      renderAll()
      showToast(`デザインプリセット「${preset.name}」を削除しました`)
    }
  })

  // Tab 4: Data actions
  els.connectFolderBtn.addEventListener("click", connectFolder)
  els.writeHtmlToFolderBtn.addEventListener("click", writeAllHtmlToFolder)
  els.disconnectFolderBtn.addEventListener("click", disconnectFolder)
  els.exportCsvBtn.addEventListener("click", exportCsv)
  els.exportJsonBtn.addEventListener("click", exportJson)
  els.importJsonInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0]
    if (file) importJsonFile(file)
  })
  els.reseedSampleBtn.addEventListener("click", reseedSampleData)
  els.resetAllDataBtn.addEventListener("click", resetAllData)

  // Preview modal events
  els.previewDesktopBtn.addEventListener("click", () => {
    els.previewFrameShell.classList.remove("is-mobile")
    els.previewDesktopBtn.classList.add("active-view-btn")
    els.previewMobileBtn.classList.remove("active-view-btn")
  })

  els.previewMobileBtn.addEventListener("click", () => {
    els.previewFrameShell.classList.add("is-mobile")
    els.previewMobileBtn.classList.add("active-view-btn")
    els.previewDesktopBtn.classList.remove("active-view-btn")
  })

  els.previewCopyHtmlBtn.addEventListener("click", async () => {
    if (!previewHtmlCache) return
    try {
      await navigator.clipboard.writeText(previewHtmlCache)
      showToast("生成された静的HTMLコードをクリップボードへコピーしました")
    } catch {
      showToast("コピーに失敗しました。HTML書き出しボタンをご利用ください。")
    }
  })

  els.previewDownloadHtmlBtn.addEventListener("click", () => {
    const page = state.pages.find((p) => p.id === previewPageId)
    if (page) downloadPageHtml(page)
  })

  els.closePreviewModalBtn.addEventListener("click", closePreviewModal)
  els.previewModal.addEventListener("click", (e) => {
    if (e.target === els.previewModal) closePreviewModal()
  })
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.previewModal.classList.contains("hidden")) {
      closePreviewModal()
    }
  })

  // Initial render
  resetNavForm()
  resetPresetForm()
  renderAll()
})()
