;(() => {
  "use strict"

  const STORAGE_KEY = "wordpresscom_daitai_cms_v1"
  const FILE_NAME = "wordpresscom-daitai-data.json"
  const IDB_NAME = "wordpresscom_daitai_fs_handles_v1"
  const IDB_STORE = "handles"
  const IDB_KEY = "directoryHandle"

  const STATUS_LIST = ["公開済み", "レビュー待ち", "下書き"]

  function getTodayString() {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  }

  function createSampleData() {
    return {
      version: 1,
      siteSettings: {
        siteName: "株式会社みどりクラウド設計 公式ブログ＆サイト",
        tagline: "中小企業の現場DXと月額固定費ゼロの業務改善ノウハウを発信",
        copyright: "© 2026 Midori Cloud Design Inc.",
        activeThemeId: "THM-001",
      },
      categories: [
        { id: "CAT-001", name: "導入事例", slug: "case-study" },
        { id: "CAT-002", name: "業務ノウハウ", slug: "knowhow" },
        { id: "CAT-003", name: "技術ブログ", slug: "tech" },
        { id: "CAT-004", name: "企業情報", slug: "company" },
        { id: "CAT-005", name: "お知らせ", slug: "news" },
      ],
      themes: [
        {
          id: "THM-001",
          name: "クリーンメディア・ティール",
          colorHex: "#0f766e",
          fontFamily: "ゴシック体（読みやすい）",
        },
        {
          id: "THM-002",
          name: "エディトリアル明朝・ネイビー",
          colorHex: "#1e3a8a",
          fontFamily: "明朝体（記事・コラム向け）",
        },
        {
          id: "THM-003",
          name: "クラフトオウンド・アンバー",
          colorHex: "#b45309",
          fontFamily: "ゴシック体（読みやすい）",
        },
      ],
      contents: [
        {
          id: "CNT-001",
          title: "【導入事例】株式会社東都精密製作所様：在庫棚卸し工数を月40時間削減",
          slug: "case-toto-seimitsu",
          kind: "投稿記事",
          category: "導入事例",
          status: "公開済み",
          publishedAt: "2026-04-08",
          author: "導入支援部 高橋 健太",
          tags: "導入事例, 製造業, 在庫管理, 業務効率化",
          excerpt:
            "従業員45名の精密部品メーカー様にて、紙の棚卸し表からブラウザ完結の在庫管理アプリへ移行し、月間40時間の転記工数を削減した事例を紹介します。",
          body: [
            "導入前の課題｜毎月最終営業日に工場全体で紙の棚卸し表へ手書き記入し、事務担当者が3日かけてExcelへ転記していました。品番の読み間違いによる在庫差異も課題でした。",
            "実施した改善アプローチ｜既存のバーコードラベルをそのまま活かし、タブレットのブラウザからQR・バーコードを読み取ってCSV出力できる軽量ツールを構築しました。",
            "導入後の定量効果｜月間の棚卸し・集計工数が52時間から12時間へ（月40時間削減）。棚卸し差異件数も前年比で82%減少し、月額SaaS費用ゼロで運用できています。",
          ].join("\n"),
          ctaText: "製造業向けDX導入事例集をダウンロード",
          ctaUrl: "/contact.html",
          updatedAt: "2026-04-10",
        },
        {
          id: "CNT-002",
          title: "2026年版 中小製造業・卸売業向けIT導入補助金の申請ポイント解説",
          slug: "it-subsidy-2026-guide",
          kind: "投稿記事",
          category: "業務ノウハウ",
          status: "公開済み",
          publishedAt: "2026-04-11",
          author: "コンサルティング部 佐藤 彩",
          tags: "補助金, DX推進, 中小企業, 経営",
          excerpt:
            "2026年度のIT導入補助金・デジタル化基盤導入枠を活用する際のスケジュール、必要書類、採択率を高める業務フロー整理のコツをまとめました。",
          body: [
            "申請前に確認すべき3つの要件｜gBizIDプライムアカウントの取得、SECURITY ACTIONの宣言、直近の納税証明書の準備は締切の3週間前までに完了させましょう。",
            "採択されやすい事業計画の書き方｜「ツールを入れること」ではなく「受注から出荷までのリードタイムを何%短縮するか」という定量目標を明記することが重要です。",
            "補助金を使わない選択肢との比較｜月額課金のSaaSを長期契約するよりも、小規模な業務は自社専用の静的ツールで内製する方が3年総額で安く収まるケースも増えています。",
          ].join("\n"),
          ctaText: "30分無料オンライン相談を予約する",
          ctaUrl: "/contact.html",
          updatedAt: "2026-04-12",
        },
        {
          id: "CNT-003",
          title: "月額固定費ゼロで始める社内ポータル＆オウンドメディア構築ガイド",
          slug: "static-site-portal-guide",
          kind: "投稿記事",
          category: "技術ブログ",
          status: "公開済み",
          publishedAt: "2026-04-14",
          author: "技術開発部 鈴木 誠",
          tags: "静的サイト, Cloudflare Pages, セキュリティ, コスト削減",
          excerpt:
            "データベースやプラグイン更新の保守負担をなくし、表示速度とセキュリティを両立する静的HTML運用のメリットと移行手順を解説します。",
          body: [
            "なぜ今、静的HTML運用が選ばれるのか｜CMSのプラグイン脆弱性対応やサーバーの月次メンテナンスが不要になり、表示速度も高速化するためSEO面でも有利に働きます。",
            "運用ワークフローの全体像｜本CMSのようなブラウザ完結ツールで記事を作成・プレビューし、書き出したHTMLファイルをCloudflare Pages等へアップロードするだけで公開が完了します。",
            "バックアップと引き継ぎのしやすさ｜全記事データが1つのJSONファイルで管理できるため、担当者が交代してもローカルフォルダごと安全に引き継げます。",
          ].join("\n"),
          ctaText: "静的サイト移行チェックリストを見る",
          ctaUrl: "/services.html",
          updatedAt: "2026-04-14",
        },
        {
          id: "CNT-004",
          title: "会社概要・沿革・アクセス（株式会社みどりクラウド設計）",
          slug: "company",
          kind: "固定ページ",
          category: "企業情報",
          status: "公開済み",
          publishedAt: "2026-01-10",
          author: "管理部",
          tags: "会社概要, アクセス, 企業情報",
          excerpt:
            "株式会社みどりクラウド設計の企業理念、会社概要、主要取引先、東京本社へのアクセスをご案内します。",
          body: [
            "ミッション｜「ちょうどいいデジタル化で、日本の中小企業の現場にゆとりを届ける」を掲げ、高額なシステム投資に頼らない実用的なDXを支援しています。",
            "会社概要｜社名：株式会社みどりクラウド設計／設立：2019年6月／資本金：1,000万円／代表取締役：中村 隆司／所在地：東京都千代田区神田錦町3-14-2 ミドリビル4F",
            "主要事業内容｜中小企業向け業務アプリ内製支援、静的Webサイト構築・移行、クラウド会計・在庫管理ワークフロー設計。",
          ].join("\n"),
          ctaText: "お問い合わせフォームへ",
          ctaUrl: "/contact.html",
          updatedAt: "2026-04-01",
        },
        {
          id: "CNT-005",
          title: "サービス一覧・料金プランと導入までの流れ",
          slug: "services",
          kind: "固定ページ",
          category: "企業情報",
          status: "レビュー待ち",
          publishedAt: "2026-04-16",
          author: "営業企画部 渡辺 舞",
          tags: "サービス紹介, 料金プラン, DX支援",
          excerpt:
            "業務ヒアリングからプロトタイプ制作、社内定着支援まで3つの明朗プランをご用意しています。",
          body: [
            "ライト診断プラン（15万円・税別）｜現行のExcel・紙業務を棚卸しし、2週間で優先改善ロードマップと試作画面をご提示します。",
            "内製化伴走プラン（月額20万円・3ヶ月〜）｜御社担当者様と一緒にブラウザ業務ツールやオウンドメディアを構築し、自走運用できる体制まで仕上げます。",
            "導入までの流れ｜1. 無料オンライン相談 → 2. 現場業務ヒアリング → 3. 試作デモ確認 → 4. 本番公開・操作マニュアル納品。",
          ].join("\n"),
          ctaText: "お見積り・資料請求はこちら",
          ctaUrl: "/contact.html",
          updatedAt: "2026-04-16",
        },
        {
          id: "CNT-006",
          title: "ゴールデンウィーク期間の営業およびサポート窓口のご案内",
          slug: "gw-holiday-2026",
          kind: "投稿記事",
          category: "お知らせ",
          status: "下書き",
          publishedAt: "2026-04-20",
          author: "総務・広報チーム",
          tags: "お知らせ, 休業案内",
          excerpt:
            "2026年ゴールデンウィーク期間中の休業日程と、緊急保守サポートの連絡先についてお知らせいたします。",
          body: [
            "休業期間｜2026年5月2日（土）〜 2026年5月6日（水）まで休業とさせていただきます。5月7日（木）9:30より通常営業いたします。",
            "お問い合わせへの対応｜休業期間中にいただいたWebフォーム・メールでのお問い合わせは、5月7日（木）以降、順次ご回答いたします。",
          ].join("\n"),
          ctaText: "サポート窓口へのお問い合わせ",
          ctaUrl: "/contact.html",
          updatedAt: "2026-04-16",
        },
      ],
    }
  }

  let state = createSampleData()
  let activeTab = "list"
  let filters = { search: "", kind: "all", category: "all", status: "all" }
  let directoryHandle = null
  let hasStoredHandleNeedsReconnect = false
  let lastSavedAt = ""
  let currentPreviewContent = null
  let toastTimer = null

  /* ---------- IndexedDB ---------- */
  function openHandleDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        resolve(null)
        return
      }
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  async function saveHandleToIdb(handle) {
    try {
      const db = await openHandleDb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  async function loadHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return null
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly")
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  }

  async function clearHandleFromIdb() {
    try {
      const db = await openHandleDb()
      if (!db) return
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite")
        tx.objectStore(IDB_STORE).delete(IDB_KEY)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
    } catch {
      // ignore
    }
  }

  /* ---------- Helpers ---------- */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function sanitizeColor(hex, fallback) {
    const str = String(hex || "").trim()
    return /^#[0-9a-fA-F]{6}$/.test(str) ? str.toLowerCase() : fallback
  }

  function sanitizeSlug(slug) {
    const cleaned = String(slug || "")
      .trim()
      .toLowerCase()
      .replace(/^\/+|\/+$/g, "")
      .replace(/\.html$/i, "")
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/-+/g, "-")
    return cleaned || "page"
  }

  function sanitizeUrl(url) {
    const str = String(url || "").trim()
    if (!str) return "#"
    if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(str)) return str
    return "#"
  }

  function nextId(prefix, list) {
    let max = 0
    list.forEach((item) => {
      const m = String(item.id || "").match(/(\d+)$/)
      if (m) max = Math.max(max, Number(m[1]))
    })
    return `${prefix}-${String(max + 1).padStart(3, "0")}`
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3000)
  }

  function formatTimeNow() {
    const d = new Date()
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`
  }

  function getActiveTheme() {
    return (
      state.themes.find((t) => t.id === state.siteSettings.activeThemeId) ||
      state.themes[0] || {
        name: "標準",
        colorHex: "#0f766e",
        fontFamily: "ゴシック体（読みやすい）",
      }
    )
  }

  function resolveFontStack(fontLabel) {
    if (String(fontLabel).includes("明朝")) {
      return '"Hiragino Mincho ProN", "Yu Mincho", Georgia, serif'
    }
    return '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Yu Gothic", Meiryo, sans-serif'
  }

  function parseBodyBlocks(bodyText) {
    const lines = String(bodyText || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    const blocks = []
    let current = null
    lines.forEach((line) => {
      if (line.startsWith("## ")) {
        current = { heading: line.slice(3).trim(), paragraphs: [] }
        blocks.push(current)
      } else if (line.includes("｜") || line.includes("|")) {
        const sep = line.includes("｜") ? "｜" : "|"
        const idx = line.indexOf(sep)
        current = {
          heading: line.slice(0, idx).trim(),
          paragraphs: [line.slice(idx + 1).trim()],
        }
        blocks.push(current)
      } else if (current) {
        current.paragraphs.push(line)
      } else {
        blocks.push({ heading: "", paragraphs: [line] })
      }
    })
    return blocks
  }

  /* ---------- Persistence ---------- */
  function normalizeState(raw) {
    const fb = createSampleData()
    return {
      version: 1,
      siteSettings: { ...fb.siteSettings, ...(raw?.siteSettings || {}) },
      categories: Array.isArray(raw?.categories) ? raw.categories : fb.categories,
      themes: Array.isArray(raw?.themes) ? raw.themes : fb.themes,
      contents: Array.isArray(raw?.contents) ? raw.contents : [],
    }
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      lastSavedAt = formatTimeNow()
    } catch {
      showToast("localStorageの容量上限に達しました。JSONバックアップを保存してください。")
    }
  }

  async function writeStateToFolder() {
    if (!directoryHandle) return false
    try {
      const fh = await directoryHandle.getFileHandle(FILE_NAME, { create: true })
      const writable = await fh.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      lastSavedAt = formatTimeNow()
      return true
    } catch {
      hasStoredHandleNeedsReconnect = true
      directoryHandle = null
      updateStorageUI()
      return false
    }
  }

  async function persistState() {
    saveToLocalStorage()
    if (directoryHandle) await writeStateToFolder()
    updateStorageUI()
  }

  function updateStorageUI() {
    const bar = document.getElementById("storageBar")
    const statusText = document.getElementById("storageStatusText")
    const detail = document.getElementById("dataStorageDetail")
    const barConnect = document.getElementById("barConnectFolderBtn")
    const barReconnect = document.getElementById("barReconnectFolderBtn")
    const writeHtmlBtn = document.getElementById("writeHtmlToFolderBtn")
    const disconnectBtn = document.getElementById("disconnectFolderBtn")
    const supported = typeof window.showDirectoryPicker === "function"

    bar.classList.remove("is-connected", "is-warning")
    if (directoryHandle) {
      bar.classList.add("is-connected")
      const msg = `保存先：PCフォルダ「${directoryHandle.name}」/${FILE_NAME} に自動保存中${lastSavedAt ? `（${lastSavedAt}）` : ""}`
      statusText.textContent = msg
      detail.textContent = msg
      barConnect.classList.add("hidden")
      barReconnect.classList.add("hidden")
      writeHtmlBtn.classList.remove("hidden")
      disconnectBtn.classList.remove("hidden")
    } else if (hasStoredHandleNeedsReconnect && supported) {
      bar.classList.add("is-warning")
      const msg = "保存先：ブラウザ内（localStorage）／前回フォルダへ再接続できます"
      statusText.textContent = msg
      detail.textContent = msg
      barConnect.classList.remove("hidden")
      barReconnect.classList.remove("hidden")
      writeHtmlBtn.classList.add("hidden")
      disconnectBtn.classList.add("hidden")
    } else {
      const msg = supported
        ? `保存先：ブラウザ内（localStorage）に自動保存中${lastSavedAt ? `（${lastSavedAt}）` : ""}`
        : "保存先：ブラウザ内（localStorage）に自動保存中（フォルダAPI非対応ブラウザ）"
      statusText.textContent = msg
      detail.textContent = msg
      barConnect.classList.toggle("hidden", !supported)
      barReconnect.classList.add("hidden")
      writeHtmlBtn.classList.add("hidden")
      disconnectBtn.classList.add("hidden")
    }
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast("お使いのブラウザはフォルダ自動保存に非対応です。localStorageで保存されます。")
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      const perm = await handle.requestPermission({ mode: "readwrite" })
      if (perm !== "granted") {
        showToast("フォルダ書き込み権限が許可されませんでした。")
        return
      }
      directoryHandle = handle
      hasStoredHandleNeedsReconnect = false
      await saveHandleToIdb(handle)

      try {
        const fh = await handle.getFileHandle(FILE_NAME)
        const file = await fh.getFile()
        const parsed = JSON.parse(await file.text())
        if (parsed && Array.isArray(parsed.contents)) {
          if (
            confirm(
              `フォルダ内に既存の ${FILE_NAME}（${parsed.contents.length}件）が見つかりました。読み込みますか？（キャンセルで現在のデータを保存します）`,
            )
          ) {
            state = normalizeState(parsed)
            saveToLocalStorage()
            renderAll()
            updateStorageUI()
            showToast(`フォルダ「${handle.name}」から復元しました。`)
            return
          }
        }
      } catch {
        // new file
      }
      await writeStateToFolder()
      updateStorageUI()
      showToast(`フォルダ「${handle.name}」へ自動保存を接続しました。`)
    } catch (err) {
      if (err && err.name !== "AbortError") showToast("フォルダ接続に失敗しました。")
    }
  }

  async function reconnectFolder() {
    const saved = await loadHandleFromIdb()
    if (!saved) {
      await connectFolder()
      return
    }
    try {
      const perm = await saved.requestPermission({ mode: "readwrite" })
      if (perm === "granted") {
        directoryHandle = saved
        hasStoredHandleNeedsReconnect = false
        await writeStateToFolder()
        updateStorageUI()
        showToast(`フォルダ「${saved.name}」へ再接続しました。`)
      }
    } catch {
      await connectFolder()
    }
  }

  async function disconnectFolder() {
    directoryHandle = null
    hasStoredHandleNeedsReconnect = false
    await clearHandleFromIdb()
    updateStorageUI()
    showToast("フォルダ接続を解除しました。")
  }

  async function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        state = normalizeState(JSON.parse(raw))
      } else {
        state = createSampleData()
        saveToLocalStorage()
      }
    } catch {
      state = createSampleData()
      saveToLocalStorage()
    }

    if (typeof window.showDirectoryPicker === "function") {
      const saved = await loadHandleFromIdb()
      if (saved) {
        try {
          const perm = await saved.queryPermission({ mode: "readwrite" })
          if (perm === "granted") directoryHandle = saved
          else hasStoredHandleNeedsReconnect = true
        } catch {
          hasStoredHandleNeedsReconnect = true
        }
      }
    }
    updateStorageUI()
  }

  /* ---------- Static HTML Generator ---------- */
  function buildContentHtml(item) {
    const theme = getActiveTheme()
    const color = sanitizeColor(theme.colorHex, "#0f766e")
    const fontStack = resolveFontStack(theme.fontFamily)
    const blocks = parseBodyBlocks(item.body)
    const tags = String(item.tags || "")
      .split(/[,、]/)
      .map((t) => t.trim())
      .filter(Boolean)

    const navLinks = state.contents
      .filter((c) => c.kind === "固定ページ" && c.status === "公開済み")
      .slice(0, 4)
      .map((p) => `<a href="${escapeHtml(sanitizeSlug(p.slug))}.html">${escapeHtml(p.title)}</a>`)
      .join("")

    const bodyHtml = blocks
      .map(
        (b) => `
      <section class="article-section">
        ${b.heading ? `<h2>${escapeHtml(b.heading)}</h2>` : ""}
        ${b.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      </section>`,
      )
      .join("")

    return `<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(item.title)}｜${escapeHtml(state.siteSettings.siteName)}</title>
<meta name="description" content="${escapeHtml(item.excerpt || item.title)}" />
<style>
  :root { --accent: ${color}; --text: #1e293b; --muted: #526071; --border: #e2e8f0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; font-family: ${fontStack}; color: var(--text); background: #fff; line-height: 1.8; overflow-x: hidden; }
  header { border-bottom: 1px solid var(--border); background: #fff; }
  .hd-inner { max-width: 840px; margin: 0 auto; padding: 16px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
  .site-name { font-weight: 800; font-size: 16px; color: var(--accent); text-decoration: none; }
  nav { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; }
  nav a { color: var(--text); text-decoration: none; font-weight: 600; }
  main { max-width: 780px; margin: 0 auto; padding: 36px 16px 60px; }
  .meta { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 12px; color: var(--muted); margin-bottom: 12px; }
  .cat { background: var(--accent); color: #fff; padding: 2px 10px; border-radius: 999px; font-weight: 700; }
  h1 { margin: 0 0 16px; font-size: clamp(22px, 4vw, 32px); line-height: 1.4; }
  .lead { background: #f8fafc; border-left: 4px solid var(--accent); padding: 14px 16px; border-radius: 6px; margin: 0 0 28px; color: #334155; font-size: 15px; }
  .article-section { margin-bottom: 28px; }
  .article-section h2 { font-size: 20px; border-bottom: 2px solid var(--accent); padding-bottom: 6px; margin: 0 0 12px; }
  .article-section p { margin: 0 0 12px; font-size: 15px; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 28px 0; }
  .tag { font-size: 12px; background: #f1f5f9; color: #475569; padding: 3px 10px; border-radius: 999px; }
  .cta-box { background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 24px; text-align: center; margin-top: 36px; }
  .cta-btn { display: inline-block; background: var(--accent); color: #fff; font-weight: 700; padding: 12px 26px; border-radius: 8px; text-decoration: none; }
  footer { border-top: 1px solid var(--border); background: #f8fafc; padding: 24px 16px; text-align: center; font-size: 12px; color: var(--muted); }
</style>
</head>
<body>
  <header>
    <div class="hd-inner">
      <a class="site-name" href="index.html">${escapeHtml(state.siteSettings.siteName)}</a>
      <nav>${navLinks}</nav>
    </div>
  </header>
  <main>
    <article>
      <div class="meta">
        <span class="cat">${escapeHtml(item.category)}</span>
        <span>${escapeHtml(item.kind)}</span>
        ${item.publishedAt ? `<span>公開日：${escapeHtml(item.publishedAt)}</span>` : ""}
        ${item.author ? `<span>担当：${escapeHtml(item.author)}</span>` : ""}
      </div>
      <h1>${escapeHtml(item.title)}</h1>
      ${item.excerpt ? `<p class="lead">${escapeHtml(item.excerpt)}</p>` : ""}
      ${bodyHtml}
      ${tags.length ? `<div class="tags">${tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join("")}</div>` : ""}
      ${
        item.ctaText
          ? `<div class="cta-box"><a class="cta-btn" href="${escapeHtml(sanitizeUrl(item.ctaUrl))}">${escapeHtml(item.ctaText)}</a></div>`
          : ""
      }
    </article>
  </main>
  <footer>
    <div>${escapeHtml(state.siteSettings.tagline)}</div>
    <div style="margin-top:6px;">${escapeHtml(state.siteSettings.copyright)}</div>
  </footer>
</body>
</html>`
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

  function downloadContentHtml(item) {
    downloadFile(
      `${sanitizeSlug(item.slug)}.html`,
      buildContentHtml(item),
      "text/html;charset=utf-8",
    )
    showToast(`「${sanitizeSlug(item.slug)}.html」を書き出しました。`)
  }

  async function copyContentHtml(item) {
    try {
      await navigator.clipboard.writeText(buildContentHtml(item))
      showToast("静的HTMLコードをコピーしました。")
    } catch {
      showToast("クリップボードコピーに失敗しました。")
    }
  }

  /* ---------- Render ---------- */
  function renderKpis() {
    const total = state.contents.length
    const published = state.contents.filter((c) => c.status === "公開済み").length
    const draft = total - published
    const chars = state.contents.reduce((sum, c) => sum + String(c.body || "").length, 0)
    document.getElementById("kpiTotal").textContent = String(total)
    document.getElementById("kpiPublished").textContent = String(published)
    document.getElementById("kpiDraft").textContent = String(draft)
    document.getElementById("kpiChars").textContent = `${chars.toLocaleString()}字`
  }

  function renderSelectors() {
    const themeSel = document.getElementById("listThemeSelect")
    themeSel.innerHTML = state.themes
      .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`)
      .join("")
    themeSel.value = state.siteSettings.activeThemeId || state.themes[0]?.id || ""

    const catNames = Array.from(
      new Set([...state.categories.map((c) => c.name), ...state.contents.map((c) => c.category)]),
    ).filter(Boolean)

    const filterCat = document.getElementById("filterCategory")
    const prevFilterCat = filterCat.value
    filterCat.innerHTML =
      '<option value="all">すべて</option>' +
      catNames.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("")
    filterCat.value = catNames.includes(prevFilterCat) ? prevFilterCat : "all"

    const formCat = document.getElementById("contentCategoryInput")
    const prevFormCat = formCat.value
    formCat.innerHTML = catNames
      .map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`)
      .join("")
    if (catNames.includes(prevFormCat)) formCat.value = prevFormCat

    const chips = document.getElementById("statusChips")
    const counts = {
      all: state.contents.length,
      公開済み: state.contents.filter((c) => c.status === "公開済み").length,
      レビュー待ち: state.contents.filter((c) => c.status === "レビュー待ち").length,
      下書き: state.contents.filter((c) => c.status === "下書き").length,
    }
    chips.innerHTML = ["all", ...STATUS_LIST]
      .map((st) => {
        const label = st === "all" ? "すべて" : st
        return `<button type="button" class="chip ${filters.status === st ? "active" : ""}" data-chip-status="${escapeHtml(st)}">${escapeHtml(label)}（${counts[st]}）</button>`
      })
      .join("")
  }

  function getFilteredContents() {
    const q = filters.search.trim().toLowerCase()
    return state.contents.filter((c) => {
      if (filters.kind !== "all" && c.kind !== filters.kind) return false
      if (filters.category !== "all" && c.category !== filters.category) return false
      if (filters.status !== "all" && c.status !== filters.status) return false
      if (q) {
        const hay = [c.title, c.slug, c.category, c.tags, c.excerpt, c.body, c.author]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }

  function renderContentList() {
    const container = document.getElementById("contentListContainer")
    const items = getFilteredContents()
    document.getElementById("listCountText").textContent = `表示中：${items.length}件`

    if (!items.length) {
      container.innerHTML =
        '<div class="empty-state">該当する記事・固定ページがありません。条件を変更するか新規作成してください。</div>'
      return
    }

    container.innerHTML = items
      .map((item) => {
        const stClass =
          item.status === "公開済み"
            ? "badge-published"
            : item.status === "レビュー待ち"
              ? "badge-review"
              : "badge-draft"
        const kindClass = item.kind === "投稿記事" ? "badge-kind-post" : "badge-kind-page"
        const tags = String(item.tags || "")
          .split(/[,、]/)
          .map((t) => t.trim())
          .filter(Boolean)
        const nextToggleLabel = item.status === "公開済み" ? "下書きに戻す" : "公開済みにする"

        return `
        <article class="record-card">
          <div class="record-badges">
            <span class="badge ${stClass}">${escapeHtml(item.status)}</span>
            <span class="badge ${kindClass}">${escapeHtml(item.kind)}</span>
            <span class="badge badge-muted">${escapeHtml(item.category)}</span>
            <span class="badge badge-muted">公開日 ${escapeHtml(item.publishedAt || "-")}</span>
            ${item.author ? `<span class="badge badge-muted">${escapeHtml(item.author)}</span>` : ""}
          </div>
          <h3 class="record-title">${escapeHtml(item.title)}</h3>
          <div class="record-slug">/${escapeHtml(sanitizeSlug(item.slug))}.html（本文 ${String(item.body || "").length}文字）</div>
          ${item.excerpt ? `<p class="record-excerpt">${escapeHtml(item.excerpt)}</p>` : ""}
          ${tags.length ? `<div class="tag-row">${tags.map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`).join("")}</div>` : ""}
          <div class="record-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="preview" data-id="${escapeHtml(item.id)}">👁 プレビュー</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="download" data-id="${escapeHtml(item.id)}">⬇ HTML書き出し</button>
            <button type="button" class="btn btn-sm" data-action="copy" data-id="${escapeHtml(item.id)}">📋 HTMLコピー</button>
            <button type="button" class="btn btn-sm" data-action="toggle-status" data-id="${escapeHtml(item.id)}">🔄 ${nextToggleLabel}</button>
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(item.id)}">✏️ 編集</button>
            <button type="button" class="btn btn-sm" data-action="duplicate" data-id="${escapeHtml(item.id)}">📑 複製</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(item.id)}">🗑 削除</button>
          </div>
        </article>`
      })
      .join("")
  }

  function renderMasters() {
    document.getElementById("siteNameInput").value = state.siteSettings.siteName || ""
    document.getElementById("siteTaglineInput").value = state.siteSettings.tagline || ""
    document.getElementById("siteCopyrightInput").value = state.siteSettings.copyright || ""

    const catList = document.getElementById("categoryListContainer")
    catList.innerHTML = state.categories.length
      ? state.categories
          .map(
            (c) => `
        <div class="master-item">
          <div class="master-item-info">
            <div class="master-item-title">${escapeHtml(c.name)}</div>
            <div class="master-item-sub">スラッグ：/${escapeHtml(c.slug)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-cat-action="edit" data-id="${escapeHtml(c.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-cat-action="delete" data-id="${escapeHtml(c.id)}">削除</button>
          </div>
        </div>`,
          )
          .join("")
      : '<div class="empty-state">カテゴリがありません。</div>'

    const themeList = document.getElementById("themeListContainer")
    themeList.innerHTML = state.themes.length
      ? state.themes
          .map(
            (t) => `
        <div class="master-item">
          <div class="master-item-info">
            <div class="master-item-title">
              <span class="swatch-dot" style="background:${escapeHtml(t.colorHex)}"></span>
              ${escapeHtml(t.name)} ${t.id === state.siteSettings.activeThemeId ? "（適用中）" : ""}
            </div>
            <div class="master-item-sub">${escapeHtml(t.colorHex)} ／ ${escapeHtml(t.fontFamily)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary btn-sm" data-theme-action="apply" data-id="${escapeHtml(t.id)}">適用</button>
            <button type="button" class="btn btn-sm" data-theme-action="edit" data-id="${escapeHtml(t.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-theme-action="delete" data-id="${escapeHtml(t.id)}">削除</button>
          </div>
        </div>`,
          )
          .join("")
      : '<div class="empty-state">テーマがありません。</div>'
  }

  function renderAll() {
    renderKpis()
    renderSelectors()
    renderContentList()
    renderMasters()
  }

  /* ---------- Tabs & Form ---------- */
  function switchTab(tabName) {
    activeTab = tabName
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName)
    })
  }

  function resetContentForm() {
    document.getElementById("contentForm").reset()
    document.getElementById("contentIdInput").value = ""
    document.getElementById("contentDateInput").value = getTodayString()
    document.getElementById("formHeading").textContent = "新規記事・固定ページ作成"
    document.getElementById("contentSubmitBtn").textContent = "記事・ページを保存する"
    document.getElementById("contentEditBanner").classList.add("hidden")
  }

  function loadContentIntoForm(item) {
    document.getElementById("contentIdInput").value = item.id
    document.getElementById("contentTitleInput").value = item.title || ""
    document.getElementById("contentSlugInput").value = item.slug || ""
    document.getElementById("contentKindInput").value = item.kind || "投稿記事"
    document.getElementById("contentCategoryInput").value = item.category || ""
    document.getElementById("contentStatusInput").value = item.status || "下書き"
    document.getElementById("contentDateInput").value = item.publishedAt || getTodayString()
    document.getElementById("contentAuthorInput").value = item.author || ""
    document.getElementById("contentTagsInput").value = item.tags || ""
    document.getElementById("contentExcerptInput").value = item.excerpt || ""
    document.getElementById("contentBodyInput").value = item.body || ""
    document.getElementById("contentCtaTextInput").value = item.ctaText || ""
    document.getElementById("contentCtaUrlInput").value = item.ctaUrl || ""
    document.getElementById("formHeading").textContent = "記事・固定ページを編集"
    document.getElementById("contentSubmitBtn").textContent = "変更を保存する"
    document.getElementById("contentEditBannerText").textContent = `編集中：${item.title}`
    document.getElementById("contentEditBanner").classList.remove("hidden")
    switchTab("form")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function readContentFromForm() {
    return {
      id: document.getElementById("contentIdInput").value.trim() || "PREVIEW",
      title: document.getElementById("contentTitleInput").value.trim() || "無題の記事",
      slug: sanitizeSlug(document.getElementById("contentSlugInput").value.trim() || "untitled"),
      kind: document.getElementById("contentKindInput").value,
      category: document.getElementById("contentCategoryInput").value || "お知らせ",
      status: document.getElementById("contentStatusInput").value,
      publishedAt: document.getElementById("contentDateInput").value || getTodayString(),
      author: document.getElementById("contentAuthorInput").value.trim(),
      tags: document.getElementById("contentTagsInput").value.trim(),
      excerpt: document.getElementById("contentExcerptInput").value.trim(),
      body: document.getElementById("contentBodyInput").value.trim(),
      ctaText: document.getElementById("contentCtaTextInput").value.trim(),
      ctaUrl: document.getElementById("contentCtaUrlInput").value.trim(),
      updatedAt: getTodayString(),
    }
  }

  /* ---------- Preview ---------- */
  function openPreview(item) {
    currentPreviewContent = item
    document.getElementById("previewModalTitle").textContent = `プレビュー：${item.title}`
    document.getElementById("previewModalMeta").textContent =
      `/${sanitizeSlug(item.slug)}.html（${getActiveTheme().name}）`
    document.getElementById("previewIframe").srcdoc = buildContentHtml(item)
    document.getElementById("previewModal").classList.remove("hidden")
  }

  function closePreview() {
    document.getElementById("previewModal").classList.add("hidden")
    document.getElementById("previewIframe").srcdoc = ""
    currentPreviewContent = null
  }

  /* ---------- CSV / JSON ---------- */
  function escapeCsvCell(val) {
    const str = String(val ?? "").replace(/\r?\n/g, " / ")
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
    return str
  }

  function exportCsv() {
    const headers = [
      "ID",
      "タイトル",
      "スラッグ",
      "種別",
      "カテゴリ",
      "公開状態",
      "公開日",
      "著者",
      "タグ",
      "リード文",
      "更新日",
    ]
    const rows = state.contents.map((c) => [
      c.id,
      c.title,
      c.slug,
      c.kind,
      c.category,
      c.status,
      c.publishedAt,
      c.author,
      c.tags,
      c.excerpt,
      c.updatedAt,
    ])
    const csv =
      "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")
    downloadFile(
      `wordpresscom-daitai-contents-${getTodayString()}.csv`,
      csv,
      "text/csv;charset=utf-8",
    )
    showToast("UTF-8 BOM付きCSVをダウンロードしました。")
  }

  function exportJson() {
    downloadFile(
      `wordpresscom-daitai-backup-${getTodayString()}.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8",
    )
    showToast("JSONバックアップを保存しました。")
  }

  async function importJson(file) {
    try {
      const parsed = JSON.parse(await file.text())
      if (!parsed || !Array.isArray(parsed.contents)) {
        showToast("有効なバックアップJSONではありません。")
        return
      }
      if (
        !confirm(
          `JSONファイル（${parsed.contents.length}件の記事・ページ）で現在のデータを上書き復元しますか？`,
        )
      ) {
        return
      }
      state = normalizeState(parsed)
      await persistState()
      renderAll()
      resetContentForm()
      showToast("JSONバックアップから復元しました。")
    } catch {
      showToast("JSONの読み込みに失敗しました。")
    }
  }

  /* ---------- Events ---------- */
  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab))
    })

    document.getElementById("headerNewContentBtn").addEventListener("click", () => {
      resetContentForm()
      switchTab("form")
    })

    document.getElementById("barConnectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("connectFolderBtn").addEventListener("click", connectFolder)
    document.getElementById("barReconnectFolderBtn").addEventListener("click", reconnectFolder)
    document.getElementById("disconnectFolderBtn").addEventListener("click", disconnectFolder)

    document.getElementById("writeHtmlToFolderBtn").addEventListener("click", async () => {
      if (!directoryHandle) return
      const published = state.contents.filter((c) => c.status === "公開済み")
      if (!published.length) {
        showToast("公開済みの記事・ページがありません。")
        return
      }
      try {
        for (const item of published) {
          const fh = await directoryHandle.getFileHandle(`${sanitizeSlug(item.slug)}.html`, {
            create: true,
          })
          const w = await fh.createWritable()
          await w.write(buildContentHtml(item))
          await w.close()
        }
        showToast(
          `フォルダ「${directoryHandle.name}」へ${published.length}件のHTMLを書き出しました。`,
        )
      } catch {
        showToast("フォルダへのHTML書き出しに失敗しました。")
      }
    })

    document.getElementById("listThemeSelect").addEventListener("change", async (e) => {
      state.siteSettings.activeThemeId = e.target.value
      await persistState()
      renderMasters()
      showToast(`テーマ「${getActiveTheme().name}」を適用しました。`)
    })

    document.getElementById("filterSearch").addEventListener("input", (e) => {
      filters.search = e.target.value
      renderContentList()
    })
    document.getElementById("filterKind").addEventListener("change", (e) => {
      filters.kind = e.target.value
      renderContentList()
    })
    document.getElementById("filterCategory").addEventListener("change", (e) => {
      filters.category = e.target.value
      renderContentList()
    })
    document.getElementById("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value
      renderSelectors()
      renderContentList()
    })
    document.getElementById("statusChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip-status]")
      if (!btn) return
      filters.status = btn.dataset.chipStatus
      document.getElementById("filterStatus").value = filters.status
      renderSelectors()
      renderContentList()
    })
    document.getElementById("clearFilterBtn").addEventListener("click", () => {
      filters = { search: "", kind: "all", category: "all", status: "all" }
      document.getElementById("filterSearch").value = ""
      document.getElementById("filterKind").value = "all"
      document.getElementById("filterCategory").value = "all"
      document.getElementById("filterStatus").value = "all"
      renderSelectors()
      renderContentList()
    })

    document.getElementById("exportPublishedHtmlBtn").addEventListener("click", () => {
      const published = state.contents.filter((c) => c.status === "公開済み")
      if (!published.length) {
        showToast("公開済みの記事・固定ページがありません。")
        return
      }
      published.forEach((item, idx) => {
        setTimeout(() => downloadContentHtml(item), idx * 180)
      })
      showToast(`公開済み ${published.length}件のHTMLを順次書き出します。`)
    })

    document.getElementById("contentListContainer").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]")
      if (!btn) return
      const item = state.contents.find((c) => c.id === btn.dataset.id)
      if (!item) return
      const action = btn.dataset.action
      if (action === "preview") {
        openPreview(item)
      } else if (action === "download") {
        downloadContentHtml(item)
      } else if (action === "copy") {
        await copyContentHtml(item)
      } else if (action === "toggle-status") {
        item.status = item.status === "公開済み" ? "下書き" : "公開済み"
        item.updatedAt = getTodayString()
        await persistState()
        renderAll()
        showToast(`「${item.title}」を${item.status}に変更しました。`)
      } else if (action === "edit") {
        loadContentIntoForm(item)
      } else if (action === "duplicate") {
        state.contents.unshift({
          ...item,
          id: nextId("CNT", state.contents),
          title: `${item.title}（コピー）`,
          slug: `${sanitizeSlug(item.slug)}-copy`,
          status: "下書き",
          updatedAt: getTodayString(),
        })
        await persistState()
        renderAll()
        showToast("記事・ページを複製しました。")
      } else if (action === "delete") {
        if (!confirm(`「${item.title}」を削除しますか？`)) return
        state.contents = state.contents.filter((c) => c.id !== item.id)
        await persistState()
        renderAll()
        showToast("削除しました。")
      }
    })

    document.getElementById("formPreviewBtn").addEventListener("click", () => {
      openPreview(readContentFromForm())
    })
    document.getElementById("cancelContentEditBtn").addEventListener("click", resetContentForm)
    document.getElementById("contentResetBtn").addEventListener("click", resetContentForm)

    document.getElementById("contentForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const title = document.getElementById("contentTitleInput").value.trim()
      const slug = document.getElementById("contentSlugInput").value.trim()
      if (!title || !slug) {
        showToast("タイトルとスラッグは必須です。")
        return
      }
      const existingId = document.getElementById("contentIdInput").value.trim()
      const payload = readContentFromForm()
      if (existingId) {
        payload.id = existingId
        const idx = state.contents.findIndex((c) => c.id === existingId)
        if (idx >= 0) state.contents[idx] = payload
        showToast("記事・ページを更新しました。")
      } else {
        payload.id = nextId("CNT", state.contents)
        state.contents.unshift(payload)
        showToast("記事・ページを登録しました。")
      }
      await persistState()
      renderAll()
      resetContentForm()
      switchTab("list")
    })

    // Site settings
    document.getElementById("siteSettingsForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("siteNameInput").value.trim()
      if (!name) {
        showToast("サイト名を入力してください。")
        return
      }
      state.siteSettings.siteName = name
      state.siteSettings.tagline = document.getElementById("siteTaglineInput").value.trim()
      state.siteSettings.copyright = document.getElementById("siteCopyrightInput").value.trim()
      await persistState()
      showToast("サイト基本設定を保存しました。")
    })

    // Category master
    const resetCatForm = () => {
      document.getElementById("categoryForm").reset()
      document.getElementById("categoryIdInput").value = ""
      document.getElementById("categoryEditBanner").classList.add("hidden")
      document.getElementById("categorySubmitBtn").textContent = "＋ カテゴリを追加"
    }
    document.getElementById("cancelCategoryEditBtn").addEventListener("click", resetCatForm)
    document.getElementById("categoryListContainer").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-cat-action]")
      if (!btn) return
      const cat = state.categories.find((c) => c.id === btn.dataset.id)
      if (!cat) return
      if (btn.dataset.catAction === "edit") {
        document.getElementById("categoryIdInput").value = cat.id
        document.getElementById("categoryNameInput").value = cat.name
        document.getElementById("categorySlugInput").value = cat.slug
        document.getElementById("categoryEditBannerText").textContent = `編集中：${cat.name}`
        document.getElementById("categoryEditBanner").classList.remove("hidden")
        document.getElementById("categorySubmitBtn").textContent = "変更を保存"
      } else if (btn.dataset.catAction === "delete") {
        if (!confirm(`カテゴリ「${cat.name}」を削除しますか？`)) return
        state.categories = state.categories.filter((c) => c.id !== cat.id)
        await persistState()
        renderAll()
        showToast("カテゴリを削除しました。")
      }
    })
    document.getElementById("categoryForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("categoryNameInput").value.trim()
      const slug = sanitizeSlug(document.getElementById("categorySlugInput").value.trim())
      if (!name) {
        showToast("カテゴリ名を入力してください。")
        return
      }
      const id = document.getElementById("categoryIdInput").value.trim()
      if (id) {
        const idx = state.categories.findIndex((c) => c.id === id)
        if (idx >= 0) state.categories[idx] = { id, name, slug }
        showToast("カテゴリを更新しました。")
      } else {
        state.categories.push({ id: nextId("CAT", state.categories), name, slug })
        showToast("カテゴリを追加しました。")
      }
      await persistState()
      renderAll()
      resetCatForm()
    })

    // Theme master
    const colorPicker = document.getElementById("themeColorPicker")
    const colorHex = document.getElementById("themeColorHex")
    colorPicker.addEventListener("input", () => {
      colorHex.value = colorPicker.value
    })
    colorHex.addEventListener("input", () => {
      if (/^#[0-9a-fA-F]{6}$/.test(colorHex.value.trim())) colorPicker.value = colorHex.value.trim()
    })

    const resetThemeForm = () => {
      document.getElementById("themeForm").reset()
      document.getElementById("themeIdInput").value = ""
      colorPicker.value = "#0f766e"
      colorHex.value = "#0f766e"
      document.getElementById("themeEditBanner").classList.add("hidden")
      document.getElementById("themeSubmitBtn").textContent = "＋ テーマを追加"
    }
    document.getElementById("cancelThemeEditBtn").addEventListener("click", resetThemeForm)
    document.getElementById("themeListContainer").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-theme-action]")
      if (!btn) return
      const thm = state.themes.find((t) => t.id === btn.dataset.id)
      if (!thm) return
      if (btn.dataset.themeAction === "apply") {
        state.siteSettings.activeThemeId = thm.id
        await persistState()
        renderAll()
        showToast(`テーマ「${thm.name}」を適用しました。`)
      } else if (btn.dataset.themeAction === "edit") {
        document.getElementById("themeIdInput").value = thm.id
        document.getElementById("themeNameInput").value = thm.name
        colorPicker.value = thm.colorHex
        colorHex.value = thm.colorHex
        document.getElementById("themeFontInput").value = thm.fontFamily
        document.getElementById("themeEditBannerText").textContent = `編集中：${thm.name}`
        document.getElementById("themeEditBanner").classList.remove("hidden")
        document.getElementById("themeSubmitBtn").textContent = "変更を保存"
      } else if (btn.dataset.themeAction === "delete") {
        if (!confirm(`テーマ「${thm.name}」を削除しますか？`)) return
        state.themes = state.themes.filter((t) => t.id !== thm.id)
        await persistState()
        renderAll()
        showToast("テーマを削除しました。")
      }
    })
    document.getElementById("themeForm").addEventListener("submit", async (e) => {
      e.preventDefault()
      const name = document.getElementById("themeNameInput").value.trim()
      const hex = sanitizeColor(colorHex.value, "")
      const fontFamily = document.getElementById("themeFontInput").value
      if (!name || !hex) {
        showToast("テーマ名と有効なHEXカラーを入力してください。")
        return
      }
      const id = document.getElementById("themeIdInput").value.trim()
      if (id) {
        const idx = state.themes.findIndex((t) => t.id === id)
        if (idx >= 0) state.themes[idx] = { id, name, colorHex: hex, fontFamily }
        showToast("テーマを更新しました。")
      } else {
        state.themes.push({ id: nextId("THM", state.themes), name, colorHex: hex, fontFamily })
        showToast("テーマを追加しました。")
      }
      await persistState()
      renderAll()
      resetThemeForm()
    })

    // Preview Modal
    document.getElementById("closePreviewModalBtn").addEventListener("click", closePreview)
    document.getElementById("previewModal").addEventListener("click", (e) => {
      if (e.target.id === "previewModal") closePreview()
    })
    document.getElementById("previewDesktopBtn").addEventListener("click", () => {
      document.getElementById("previewFrameShell").classList.remove("is-mobile")
      document.getElementById("previewDesktopBtn").classList.add("active-view-btn")
      document.getElementById("previewMobileBtn").classList.remove("active-view-btn")
    })
    document.getElementById("previewMobileBtn").addEventListener("click", () => {
      document.getElementById("previewFrameShell").classList.add("is-mobile")
      document.getElementById("previewMobileBtn").classList.add("active-view-btn")
      document.getElementById("previewDesktopBtn").classList.remove("active-view-btn")
    })
    document.getElementById("previewDownloadHtmlBtn").addEventListener("click", () => {
      if (currentPreviewContent) downloadContentHtml(currentPreviewContent)
    })
    document.getElementById("previewCopyHtmlBtn").addEventListener("click", () => {
      if (currentPreviewContent) copyContentHtml(currentPreviewContent)
    })

    // Data tab
    document.getElementById("exportCsvBtn").addEventListener("click", exportCsv)
    document.getElementById("exportJsonBtn").addEventListener("click", exportJson)
    document.getElementById("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0]
      if (file) importJson(file)
      e.target.value = ""
    })
    document.getElementById("reseedSampleBtn").addEventListener("click", async () => {
      if (
        !confirm("現在のデータを上書きし、サンプルデータ（記事・固定ページ6件）を再投入しますか？")
      ) {
        return
      }
      state = createSampleData()
      await persistState()
      renderAll()
      resetContentForm()
      showToast("サンプルデータ（6件）を再投入しました。")
    })
    document.getElementById("resetAllDataBtn").addEventListener("click", async () => {
      if (
        !confirm("すべての記事・固定ページ・カテゴリ・テーマを0件に初期化します。よろしいですか？")
      ) {
        return
      }
      state = {
        version: 1,
        siteSettings: state.siteSettings,
        categories: [],
        themes: [],
        contents: [],
      }
      await persistState()
      renderAll()
      resetContentForm()
      showToast("全データを0件に初期化しました。")
    })
  }

  async function init() {
    await loadInitialState()
    bindEvents()
    renderAll()
    resetContentForm()
    switchTab(activeTab)
  }

  document.addEventListener("DOMContentLoaded", init)
})()
