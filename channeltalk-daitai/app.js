;(() => {
  "use strict"

  const STORAGE_KEY = "channeltalk_daitai_v1"
  const BACKUP_FILENAME = "channeltalk-daitai-data.json"

  const STATUS_LIST = [
    { value: "new", label: "未対応" },
    { value: "in_progress", label: "対応中" },
    { value: "waiting", label: "お客様返信待ち" },
    { value: "done", label: "完了" },
  ]

  const CHANNEL_LIST = [
    "LINE",
    "メール",
    "問い合わせフォーム",
    "電話",
    "Instagram DM",
    "店頭・その他",
  ]

  const PRIORITY_LIST = [
    { value: "high", label: "高" },
    { value: "normal", label: "中" },
    { value: "low", label: "低" },
  ]

  const DEFAULT_CATEGORIES = [
    "配送・納期",
    "返品・交換",
    "料金・支払い",
    "予約・変更",
    "商品・サービス",
    "その他",
  ]

  function createId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
  }

  function nowLocalInput() {
    const d = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours(),
    )}:${pad(d.getMinutes())}`
  }

  function formatDateTime(val) {
    if (!val) return "未設定"
    return String(val).replace("T", " ")
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function getSampleState() {
    const faq1 = {
      id: "faq_sample_1",
      category: "配送・納期",
      question: "注文してから何日で届きますか？",
      keywords: ["発送", "納期", "いつ届く", "配送", "到着"],
      answer:
        "通常、ご注文（ご入金）確認後2〜3営業日以内に発送しております。\n発送が完了しましたら、追跡番号を記載したご案内メールをお送りいたします。\nお急ぎのご事情がございましたら、ご希望のお届け日をお知らせくださいませ。",
      internalNote:
        "土日祝は発送休業。北海道・沖縄・離島は発送から3〜4日かかる旨を必要に応じて追記する。",
      updatedAt: "2026-12-01 10:00",
    }

    const faq2 = {
      id: "faq_sample_2",
      category: "返品・交換",
      question: "サイズ交換や返品はできますか？",
      keywords: ["返品", "交換", "サイズ", "不良品", "キャンセル"],
      answer:
        "商品到着後7日以内で、未使用・タグ付きの状態であればサイズ交換・返品を承っております。\n恐れ入りますが、ご注文番号とご希望の内容（交換サイズまたは返品希望）をお知らせいただけますでしょうか。\n※初期不良・誤配送の場合は送料当店負担ですぐに交換手配いたします。",
      internalNote:
        "お客様都合の返品送料はお客様負担。不良品は写真送付をお願いして着払い返送で案内。",
      updatedAt: "2026-12-01 10:05",
    }

    const faq3 = {
      id: "faq_sample_3",
      category: "料金・支払い",
      question: "領収書（インボイス対応）は発行できますか？",
      keywords: ["領収書", "インボイス", "請求書", "適格請求書", "宛名"],
      answer:
        "はい、適格請求書（インボイス）対応のPDF領収書を発行しております。\nご希望の「宛名」と「但し書き」をお知らせいただけましたら、確認後1営業日以内にメールまたはLINEにてPDFをお送りいたします。",
      internalNote:
        "登録番号記載済みのひな形を使用。代引きの場合は配送業者の控えが正式領収書となる。",
      updatedAt: "2026-12-01 10:10",
    }

    const faq4 = {
      id: "faq_sample_4",
      category: "予約・変更",
      question: "予約の日時変更やキャンセルはいつまで可能ですか？",
      keywords: ["予約変更", "キャンセル", "当日", "日程変更", "遅刻"],
      answer:
        "ご予約日の前日18時まで、変更・キャンセルを無料で承っております。\nご希望の別日程がございましたら、第2希望までお知らせいただけますとスムーズに調整可能です。\nなお、当日キャンセルや15分以上の遅刻が見込まれる場合は、お早めにご連絡くださいませ。",
      internalNote: "無断キャンセル2回以上の顧客は事前確認メモを残す。",
      updatedAt: "2026-12-01 10:15",
    }

    const faq5 = {
      id: "faq_sample_5",
      category: "商品・サービス",
      question: "法人向けのまとめ買い・見積書発行は対応していますか？",
      keywords: ["法人", "見積書", "まとめ買い", "大口", "請求書払い"],
      answer:
        "はい、法人・店舗様向けのまとめ買いおよびお見積書の発行に対応しております。\nご希望の商品名・数量・納期・納品先都道府県をお知らせいただけましたら、通常1営業日以内にお見積書（PDF）をお送りいたします。",
      internalNote: "10点以上は法人割引テーブルを確認して上長承認後に送付。",
      updatedAt: "2026-12-01 10:20",
    }

    return {
      settings: {
        shopName: "こもれび雑貨＆オンラインストア",
        defaultAssignee: "佐藤",
      },
      faqs: [faq1, faq2, faq3, faq4, faq5],
      inquiries: [
        {
          id: "inq_sample_1",
          receivedAt: "2026-12-01T09:40",
          channel: "LINE",
          status: "new",
          priority: "high",
          customerName: "山田 花子",
          contact: "LINE: はなこ",
          assignee: "佐藤",
          subject: "注文したギフトが金曜日までに届くか確認したい",
          body: "昨日注文したマグカップセット（注文番号 #4082）ですが、今週金曜日に渡したいため木曜までに届きますでしょうか？",
          linkedFaqId: "faq_sample_1",
          replyText: "",
          memo: "倉庫に本日出荷できるか確認してから返信する。",
        },
        {
          id: "inq_sample_2",
          receivedAt: "2026-12-01T11:15",
          channel: "メール",
          status: "in_progress",
          priority: "normal",
          customerName: "株式会社あおぞら企画 鈴木",
          contact: "suzuki@example.co.jp",
          assignee: "高橋",
          subject: "インボイス対応の領収書発行のお願い",
          body: "先月28日に購入した備品一式の領収書を、会社名宛て（インボイス番号入り）でPDF送付お願いできますでしょうか。",
          linkedFaqId: "faq_sample_3",
          replyText:
            "株式会社あおぞら企画 鈴木様\n\nお問い合わせありがとうございます。こもれび雑貨＆オンラインストアの高橋です。\n適格請求書（インボイス）対応のPDF領収書を発行いたします。但し書きのご指定がございましたらお知らせくださいませ。",
          memo: "宛名確認済み。但し書きの返答待ち。",
        },
        {
          id: "inq_sample_3",
          receivedAt: "2026-11-30T16:20",
          channel: "問い合わせフォーム",
          status: "waiting",
          priority: "normal",
          customerName: "田中 健太",
          contact: "090-1234-5678",
          assignee: "佐藤",
          subject: "エプロンのMからLへのサイズ交換希望",
          body: "本日届いたエプロンが少し小さかったため、Lサイズへ交換をお願いしたいです。袋は開けましたが未使用です。",
          linkedFaqId: "faq_sample_2",
          replyText:
            "田中 健太様\n\nお問い合わせありがとうございます。未使用・タグ付きであれば交換可能です。ご注文番号をお知らせいただけますでしょうか。",
          memo: "注文番号の返信待ち。Lサイズ在庫は3点あり。",
        },
        {
          id: "inq_sample_4",
          receivedAt: "2026-11-29T14:05",
          channel: "電話",
          status: "done",
          priority: "low",
          customerName: "中村 美咲",
          contact: "080-9876-5432",
          assignee: "高橋",
          subject: "ワークショップ予約の日時変更",
          body: "12月5日の予約を12月12日の同じ時間に変更してほしい。",
          linkedFaqId: "faq_sample_4",
          replyText: "電話口にて12月12日14:00へ変更完了。確認LINEも送付済み。",
          memo: "予約台帳も更新済み。",
        },
      ],
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return getSampleState()
      const parsed = JSON.parse(raw)
      if (!parsed || !Array.isArray(parsed.faqs) || !Array.isArray(parsed.inquiries)) {
        return getSampleState()
      }
      return {
        settings: {
          shopName: parsed.settings?.shopName || "こもれび雑貨＆オンラインストア",
          defaultAssignee: parsed.settings?.defaultAssignee || "佐藤",
        },
        faqs: parsed.faqs,
        inquiries: parsed.inquiries,
      }
    } catch {
      return getSampleState()
    }
  }

  let state = loadState()

  // UI transient state
  const ui = {
    activeTab: "builder",
    builderSearch: "",
    builderCategory: "all",
    selectedFaqId: state.faqs[0]?.id || null,
    builderCustomerName: "",
    builderStyle: "polite", // polite | line
    builderExtraNote: "",
    builderDraftText: "",
    builderDraftDirty: false,

    inquirySearch: "",
    inquiryStatus: "all",
    inquiryChannel: "all",

    faqSearch: "",
    faqCategory: "all",

    dirHandle: null,
    dirName: "",
    lastSavedAt: "",
  }

  function getCategories() {
    const set = new Set(DEFAULT_CATEGORIES)
    state.faqs.forEach((f) => {
      if (f.category && f.category.trim()) set.add(f.category.trim())
    })
    return Array.from(set)
  }

  function statusLabel(val) {
    return STATUS_LIST.find((s) => s.value === val)?.label || val
  }

  function priorityLabel(val) {
    return PRIORITY_LIST.find((p) => p.value === val)?.label || val
  }

  function showToast(msg) {
    const el = document.getElementById("toast")
    if (!el) return
    el.textContent = msg
    el.classList.remove("hidden")
    clearTimeout(showToast._timer)
    showToast._timer = setTimeout(() => {
      el.classList.add("hidden")
    }, 2800)
  }

  async function saveToFolderIfConnected() {
    if (!ui.dirHandle) return
    try {
      const fileHandle = await ui.dirHandle.getFileHandle(BACKUP_FILENAME, { create: true })
      const writable = await fileHandle.createWritable()
      await writable.write(JSON.stringify(state, null, 2))
      await writable.close()
      ui.lastSavedAt = formatDateTime(nowLocalInput())
      renderStorageBar()
    } catch (err) {
      console.error("Folder auto-save failed:", err)
      showToast("PCフォルダへの自動保存に失敗しました（権限を再確認してください）")
    }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      ui.lastSavedAt = formatDateTime(nowLocalInput())
    } catch (err) {
      console.error("localStorage save failed:", err)
      showToast("ブラウザ保存に失敗しました（容量上限を確認してください）")
    }
    saveToFolderIfConnected()
    renderStorageBar()
  }

  function buildReplyText(faq) {
    const customer = ui.builderCustomerName.trim() || "お客様"
    const shop = state.settings.shopName.trim() || "当店"
    const staff = state.settings.defaultAssignee.trim() || "担当"
    const extra = ui.builderExtraNote.trim()

    if (!faq) {
      const greeting =
        ui.builderStyle === "line"
          ? `${customer}様\nご連絡ありがとうございます！${shop}の${staff}です。`
          : `${customer}様\n\nいつもお世話になっております。${shop}の${staff}でございます。\nお問い合わせいただきありがとうございます。`
      return extra ? `${greeting}\n\n${extra}` : greeting
    }

    const replacedBody = String(faq.answer || "")
      .replace(/\{\{お客様名\}\}/g, customer)
      .replace(/\{\{店舗名\}\}/g, shop)
      .replace(/\{\{担当者名\}\}/g, staff)

    let text = ""
    if (ui.builderStyle === "line") {
      text = `${customer}様\nお問い合わせありがとうございます！${shop}の${staff}です。\n\n${replacedBody}`
      if (extra) text += `\n\n${extra}`
      text += `\n\nご不明点があれば、このまま返信でお知らせください。`
    } else {
      text = `${customer}様\n\nいつもお世話になっております。${shop}の${staff}でございます。\nお問い合わせいただきありがとうございます。\n\n${replacedBody}`
      if (extra) text += `\n\n${extra}`
      text += `\n\nその他ご不明な点がございましたら、お気軽にご連絡くださいませ。\n引き続きよろしくお願いいたします。\n\n――――――――――\n${shop}\n担当：${staff}`
    }
    return text
  }

  function syncBuilderDraft(force = false) {
    if (ui.selectedFaqId && !state.faqs.some((f) => f.id === ui.selectedFaqId)) {
      ui.selectedFaqId = state.faqs[0]?.id || null
    }
    if (!ui.builderDraftDirty || force) {
      const faq = state.faqs.find((f) => f.id === ui.selectedFaqId) || null
      ui.builderDraftText = buildReplyText(faq)
      ui.builderDraftDirty = false
    }
  }

  async function copyText(text) {
    if (!text) {
      showToast("コピーする文章が空です")
      return
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement("textarea")
        ta.value = text
        ta.style.position = "fixed"
        ta.style.opacity = "0"
        document.body.appendChild(ta)
        ta.select()
        document.execCommand("copy")
        document.body.removeChild(ta)
      }
      showToast("返信文面をクリップボードへコピーしました")
    } catch {
      showToast("コピーに失敗しました。テキストを手動で選択してコピーしてください")
    }
  }

  // Storage bar
  function renderStorageBar() {
    const bar = document.getElementById("storage-bar")
    if (!bar) return
    const supportsPicker = typeof window.showDirectoryPicker === "function"
    const pillClass = ui.dirHandle ? "folder" : "local"
    const pillText = ui.dirHandle
      ? `📁 PCフォルダ自動保存中：${ui.dirName}/${BACKUP_FILENAME}`
      : "💾 ブラウザ内保存（localStorage）"
    const counts = `問い合わせ ${state.inquiries.length}件 ／ FAQ ${state.faqs.length}件`

    bar.innerHTML = `
      <div class="storage-bar-inner">
        <div class="storage-status">
          <span class="storage-pill ${pillClass}">${escapeHtml(pillText)}</span>
          <span>${escapeHtml(counts)}</span>
          ${ui.lastSavedAt ? `<span>最終保存：${escapeHtml(ui.lastSavedAt)}</span>` : ""}
        </div>
        <div class="storage-actions">
          ${
            supportsPicker
              ? ui.dirHandle
                ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-bar-disconnect-folder">フォルダ連携を解除</button>`
                : `<button type="button" class="btn btn-secondary btn-sm" id="btn-bar-connect-folder">📁 PCフォルダへ自動保存</button>`
              : `<span class="form-hint">※PCフォルダ自動保存はPC版Chrome/Edge対応</span>`
          }
          <button type="button" class="btn btn-secondary btn-sm" id="btn-bar-export-json">⬇️ JSON保存</button>
        </div>
      </div>
    `

    const connectBtn = document.getElementById("btn-bar-connect-folder")
    if (connectBtn) connectBtn.addEventListener("click", connectFolder)
    const disconnectBtn = document.getElementById("btn-bar-disconnect-folder")
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectFolder)
    const exportBtn = document.getElementById("btn-bar-export-json")
    if (exportBtn) exportBtn.addEventListener("click", exportJson)
  }

  async function connectFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      showToast(
        "お使いのブラウザはPCフォルダ自動保存に非対応です（JSONバックアップをご利用ください）",
      )
      return
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" })
      ui.dirHandle = handle
      ui.dirName = handle.name || "選択フォルダ"
      await saveToFolderIfConnected()
      showToast(`「${ui.dirName}」へ自動保存を接続しました`)
      renderActiveTab()
    } catch (err) {
      if (err && err.name === "AbortError") return
      showToast("フォルダ接続がキャンセルまたは拒否されました")
    }
  }

  function disconnectFolder() {
    ui.dirHandle = null
    ui.dirName = ""
    renderStorageBar()
    showToast("PCフォルダ自動保存を解除しました（ブラウザ内保存は継続）")
    if (ui.activeTab === "data") renderDataTab()
  }

  // Tab 1: FAQ Search & Reply Builder
  function filterFaqs(keyword, category) {
    const q = keyword.trim().toLowerCase()
    return state.faqs.filter((f) => {
      if (category !== "all" && f.category !== category) return false
      if (!q) return true
      const haystack = [
        f.category,
        f.question,
        f.answer,
        f.internalNote,
        ...(Array.isArray(f.keywords) ? f.keywords : []),
      ]
        .join(" ")
        .toLowerCase()
      return q.split(/\s+/).every((token) => haystack.includes(token))
    })
  }

  function renderBuilderTab() {
    const container = document.getElementById("tab-builder")
    if (!container) return
    syncBuilderDraft(false)

    const categories = getCategories()
    const matched = filterFaqs(ui.builderSearch, ui.builderCategory)
    const selectedFaq = state.faqs.find((f) => f.id === ui.selectedFaqId) || null

    container.innerHTML = `
      <div class="panel-header">
        <div>
          <h1 class="panel-title">🔍 FAQ即検索＆返信文面ビルダー</h1>
          <p class="panel-subtitle">届いた質問のキーワードでFAQを検索し、お客様名や補足を差し込んだ返信文面を1クリックでコピーできます。</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-secondary" id="btn-builder-add-faq">＋ 新しいFAQを登録</button>
        </div>
      </div>

      <div class="builder-grid">
        <div class="card">
          <h2 class="card-title">1. FAQ候補を検索・選択（${matched.length}件）</h2>
          <div class="filter-bar">
            <input
              type="search"
              id="builder-search-input"
              class="input"
              placeholder="キーワード検索（例：領収書、納期、交換、キャンセル）"
              value="${escapeHtml(ui.builderSearch)}"
            />
            <select id="builder-category-select" class="select" aria-label="カテゴリ絞り込み">
              <option value="all"${ui.builderCategory === "all" ? " selected" : ""}>すべてのカテゴリ</option>
              ${categories
                .map(
                  (c) =>
                    `<option value="${escapeHtml(c)}"${
                      ui.builderCategory === c ? " selected" : ""
                    }>${escapeHtml(c)}</option>`,
                )
                .join("")}
            </select>
          </div>

          <div class="faq-results-list" id="builder-faq-list">
            ${
              matched.length === 0
                ? `<div class="empty-state">
                    <p>${
                      state.faqs.length === 0
                        ? "FAQが0件です。「新しいFAQを登録」または「データ管理」からサンプルを再投入してください。"
                        : "条件に合うFAQが見つかりませんでした。"
                    }</p>
                    <button type="button" class="btn btn-primary btn-sm" id="btn-builder-empty-add">＋ FAQを追加する</button>
                  </div>`
                : matched
                    .map((faq) => {
                      const isSelected = faq.id === ui.selectedFaqId
                      return `
                        <article class="faq-card${isSelected ? " selected" : ""}" data-faq-id="${escapeHtml(
                          faq.id,
                        )}">
                          <div class="faq-card-top">
                            <span class="cat-badge">${escapeHtml(faq.category || "その他")}</span>
                            ${
                              isSelected
                                ? `<span class="status-badge status-done">選択中</span>`
                                : `<button type="button" class="btn btn-primary btn-sm btn-select-faq" data-faq-id="${escapeHtml(
                                    faq.id,
                                  )}">この回答を使う</button>`
                            }
                          </div>
                          <h3 class="faq-question">${escapeHtml(faq.question)}</h3>
                          <p class="faq-preview">${escapeHtml(faq.answer)}</p>
                          ${
                            Array.isArray(faq.keywords) && faq.keywords.length > 0
                              ? `<div class="tag-list">${faq.keywords
                                  .map((k) => `<span class="tag">#${escapeHtml(k)}</span>`)
                                  .join("")}</div>`
                              : ""
                          }
                          ${
                            faq.internalNote
                              ? `<div class="form-hint">📝 社内メモ：${escapeHtml(faq.internalNote)}</div>`
                              : ""
                          }
                        </article>
                      `
                    })
                    .join("")
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. 返信文面を調整して1クリックコピー</h2>
          <div class="form-grid" style="margin-bottom: 12px;">
            <div class="form-group">
              <label class="form-label" for="builder-customer-name">お客様名（敬称なし）</label>
              <input
                type="text"
                id="builder-customer-name"
                class="input"
                placeholder="例：山田 花子"
                value="${escapeHtml(ui.builderCustomerName)}"
              />
            </div>
            <div class="form-group">
              <label class="form-label" for="builder-style-select">文面トーン</label>
              <select id="builder-style-select" class="select">
                <option value="polite"${ui.builderStyle === "polite" ? " selected" : ""}>メール向け（丁寧＋署名）</option>
                <option value="line"${ui.builderStyle === "line" ? " selected" : ""}>LINE・DM向け（簡潔）</option>
              </select>
            </div>
            <div class="form-group full">
              <label class="form-label" for="builder-extra-note">個別追記メモ（納期回答・金額など）</label>
              <input
                type="text"
                id="builder-extra-note"
                class="input"
                placeholder="例：ご注文 #4082 は本日発送予定のため、木曜までにお届け可能です。"
                value="${escapeHtml(ui.builderExtraNote)}"
              />
            </div>
            <div class="form-group full">
              <label class="form-label" for="builder-reply-textarea">
                生成された返信文面（直接編集OK）
                ${
                  selectedFaq
                    ? `<span class="form-hint">／ 参照FAQ：${escapeHtml(selectedFaq.question)}</span>`
                    : `<span class="form-hint">／ FAQ未選択（汎用あいさつのみ）</span>`
                }
              </label>
              <textarea id="builder-reply-textarea" class="textarea" rows="11">${escapeHtml(
                ui.builderDraftText,
              )}</textarea>
            </div>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-copy-reply">📋 返信文面を1クリックコピー</button>
            <button type="button" class="btn btn-success" id="btn-log-from-builder">📥 この内容で問い合わせ台帳へ記録</button>
            <button type="button" class="btn btn-secondary" id="btn-rebuild-reply">🔄 テンプレートを再反映</button>
          </div>
        </div>
      </div>
    `

    // Bind builder events
    document.getElementById("btn-builder-add-faq")?.addEventListener("click", () => {
      openFaqModal(null)
    })
    document.getElementById("btn-builder-empty-add")?.addEventListener("click", () => {
      openFaqModal(null)
    })

    document.getElementById("builder-search-input")?.addEventListener("input", (e) => {
      ui.builderSearch = e.target.value
      renderBuilderFaqListOnly()
    })
    document.getElementById("builder-category-select")?.addEventListener("change", (e) => {
      ui.builderCategory = e.target.value
      renderBuilderTab()
    })

    bindBuilderFaqSelectButtons()

    document.getElementById("builder-customer-name")?.addEventListener("input", (e) => {
      ui.builderCustomerName = e.target.value
      if (!ui.builderDraftDirty) {
        syncBuilderDraft(true)
        const ta = document.getElementById("builder-reply-textarea")
        if (ta) ta.value = ui.builderDraftText
      }
    })

    document.getElementById("builder-style-select")?.addEventListener("change", (e) => {
      ui.builderStyle = e.target.value
      syncBuilderDraft(true)
      const ta = document.getElementById("builder-reply-textarea")
      if (ta) ta.value = ui.builderDraftText
    })

    document.getElementById("builder-extra-note")?.addEventListener("input", (e) => {
      ui.builderExtraNote = e.target.value
      if (!ui.builderDraftDirty) {
        syncBuilderDraft(true)
        const ta = document.getElementById("builder-reply-textarea")
        if (ta) ta.value = ui.builderDraftText
      }
    })

    document.getElementById("builder-reply-textarea")?.addEventListener("input", (e) => {
      ui.builderDraftText = e.target.value
      ui.builderDraftDirty = true
    })

    document.getElementById("btn-copy-reply")?.addEventListener("click", () => {
      copyText(ui.builderDraftText)
    })

    document.getElementById("btn-rebuild-reply")?.addEventListener("click", () => {
      syncBuilderDraft(true)
      const ta = document.getElementById("builder-reply-textarea")
      if (ta) ta.value = ui.builderDraftText
      showToast("選択中FAQのテンプレートを再反映しました")
    })

    document.getElementById("btn-log-from-builder")?.addEventListener("click", () => {
      const faq = state.faqs.find((f) => f.id === ui.selectedFaqId) || null
      openInquiryModal(null, {
        customerName: ui.builderCustomerName.trim(),
        subject: faq ? faq.question : "",
        linkedFaqId: faq ? faq.id : "",
        replyText: ui.builderDraftText,
        status: "done",
      })
    })
  }

  function renderBuilderFaqListOnly() {
    const listEl = document.getElementById("builder-faq-list")
    if (!listEl) return
    const matched = filterFaqs(ui.builderSearch, ui.builderCategory)
    const heading = listEl.previousElementSibling?.previousElementSibling
    if (heading && heading.classList.contains("card-title")) {
      heading.textContent = `1. FAQ候補を検索・選択（${matched.length}件）`
    }
    if (matched.length === 0) {
      listEl.innerHTML = `<div class="empty-state">
        <p>${
          state.faqs.length === 0
            ? "FAQが0件です。「新しいFAQを登録」または「データ管理」からサンプルを再投入してください。"
            : "条件に合うFAQが見つかりませんでした。"
        }</p>
        <button type="button" class="btn btn-primary btn-sm" id="btn-builder-empty-add">＋ FAQを追加する</button>
      </div>`
      document.getElementById("btn-builder-empty-add")?.addEventListener("click", () => {
        openFaqModal(null)
      })
      return
    }

    listEl.innerHTML = matched
      .map((faq) => {
        const isSelected = faq.id === ui.selectedFaqId
        return `
          <article class="faq-card${isSelected ? " selected" : ""}" data-faq-id="${escapeHtml(
            faq.id,
          )}">
            <div class="faq-card-top">
              <span class="cat-badge">${escapeHtml(faq.category || "その他")}</span>
              ${
                isSelected
                  ? `<span class="status-badge status-done">選択中</span>`
                  : `<button type="button" class="btn btn-primary btn-sm btn-select-faq" data-faq-id="${escapeHtml(
                      faq.id,
                    )}">この回答を使う</button>`
              }
            </div>
            <h3 class="faq-question">${escapeHtml(faq.question)}</h3>
            <p class="faq-preview">${escapeHtml(faq.answer)}</p>
            ${
              Array.isArray(faq.keywords) && faq.keywords.length > 0
                ? `<div class="tag-list">${faq.keywords
                    .map((k) => `<span class="tag">#${escapeHtml(k)}</span>`)
                    .join("")}</div>`
                : ""
            }
            ${
              faq.internalNote
                ? `<div class="form-hint">📝 社内メモ：${escapeHtml(faq.internalNote)}</div>`
                : ""
            }
          </article>
        `
      })
      .join("")
    bindBuilderFaqSelectButtons()
  }

  function bindBuilderFaqSelectButtons() {
    document.querySelectorAll(".btn-select-faq").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.selectedFaqId = btn.dataset.faqId || null
        syncBuilderDraft(true)
        renderBuilderTab()
        showToast("返信文面を生成しました")
      })
    })
  }

  // Tab 2: Inquiry Logbook
  function filterInquiries() {
    const q = ui.inquirySearch.trim().toLowerCase()
    return state.inquiries
      .filter((item) => {
        if (ui.inquiryStatus !== "all" && item.status !== ui.inquiryStatus) return false
        if (ui.inquiryChannel !== "all" && item.channel !== ui.inquiryChannel) return false
        if (!q) return true
        const haystack = [
          item.customerName,
          item.contact,
          item.subject,
          item.body,
          item.assignee,
          item.replyText,
          item.memo,
          item.channel,
        ]
          .join(" ")
          .toLowerCase()
        return q.split(/\s+/).every((token) => haystack.includes(token))
      })
      .sort((a, b) => String(b.receivedAt || "").localeCompare(String(a.receivedAt || "")))
  }

  function renderInquiriesTab() {
    const container = document.getElementById("tab-inquiries")
    if (!container) return

    const total = state.inquiries.length
    const countNew = state.inquiries.filter((i) => i.status === "new").length
    const countActive = state.inquiries.filter(
      (i) => i.status === "in_progress" || i.status === "waiting",
    ).length
    const countDone = state.inquiries.filter((i) => i.status === "done").length

    const list = filterInquiries()

    container.innerHTML = `
      <div class="panel-header">
        <div>
          <h1 class="panel-title">📥 問い合わせ対応台帳</h1>
          <p class="panel-subtitle">LINE・メール・電話・フォームで届いた質問を一元管理。ステータス変更・全項目編集・削除ができます。</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-add-inquiry">＋ 問い合わせを追加</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">全問い合わせ</div>
          <div class="stat-value">${total}件</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">未対応</div>
          <div class="stat-value" style="color: var(--danger);">${countNew}件</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">対応中・返信待ち</div>
          <div class="stat-value" style="color: var(--warning);">${countActive}件</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">完了</div>
          <div class="stat-value" style="color: var(--success);">${countDone}件</div>
        </div>
      </div>

      <div class="card" style="margin-bottom: 14px;">
        <div class="filter-bar" style="margin-bottom: 0;">
          <input
            type="search"
            id="inq-search-input"
            class="input"
            placeholder="お客様名・件名・内容・担当者で絞り込み"
            value="${escapeHtml(ui.inquirySearch)}"
          />
          <select id="inq-status-filter" class="select" aria-label="ステータス絞り込み">
            <option value="all"${ui.inquiryStatus === "all" ? " selected" : ""}>全ステータス</option>
            ${STATUS_LIST.map(
              (s) =>
                `<option value="${s.value}"${ui.inquiryStatus === s.value ? " selected" : ""}>${
                  s.label
                }</option>`,
            ).join("")}
          </select>
          <select id="inq-channel-filter" class="select" aria-label="チャネル絞り込み">
            <option value="all"${ui.inquiryChannel === "all" ? " selected" : ""}>全チャネル</option>
            ${CHANNEL_LIST.map(
              (ch) =>
                `<option value="${escapeHtml(ch)}"${
                  ui.inquiryChannel === ch ? " selected" : ""
                }>${escapeHtml(ch)}</option>`,
            ).join("")}
          </select>
        </div>
      </div>

      <div class="record-list" id="inquiry-record-list">
        ${renderInquiryCardsHtml(list)}
      </div>
    `

    document.getElementById("btn-add-inquiry")?.addEventListener("click", () => {
      openInquiryModal(null)
    })

    document.getElementById("inq-search-input")?.addEventListener("input", (e) => {
      ui.inquirySearch = e.target.value
      const listEl = document.getElementById("inquiry-record-list")
      if (listEl) {
        listEl.innerHTML = renderInquiryCardsHtml(filterInquiries())
        bindInquiryCardEvents()
      }
    })

    document.getElementById("inq-status-filter")?.addEventListener("change", (e) => {
      ui.inquiryStatus = e.target.value
      renderInquiriesTab()
    })

    document.getElementById("inq-channel-filter")?.addEventListener("change", (e) => {
      ui.inquiryChannel = e.target.value
      renderInquiriesTab()
    })

    bindInquiryCardEvents()
  }

  function renderInquiryCardsHtml(list) {
    if (list.length === 0) {
      return `
        <div class="empty-state">
          <p>${
            state.inquiries.length === 0
              ? "問い合わせはまだ登録されていません。「＋ 問い合わせを追加」から登録できます。"
              : "絞り込み条件に一致する問い合わせがありません。"
          }</p>
          <button type="button" class="btn btn-primary btn-sm" id="btn-inq-empty-add">＋ 問い合わせを追加</button>
        </div>
      `
    }

    return list
      .map((item) => {
        const linkedFaq = state.faqs.find((f) => f.id === item.linkedFaqId)
        return `
          <article class="record-card" data-inq-id="${escapeHtml(item.id)}">
            <div class="record-top">
              <div class="record-badges">
                <span class="status-badge status-${escapeHtml(item.status)}">${escapeHtml(
                  statusLabel(item.status),
                )}</span>
                <span class="cat-badge">${escapeHtml(item.channel || "その他")}</span>
                <span class="priority-badge priority-${escapeHtml(
                  item.priority || "normal",
                )}">優先度：${escapeHtml(priorityLabel(item.priority || "normal"))}</span>
              </div>
              <span class="form-hint">受付：${escapeHtml(formatDateTime(item.receivedAt))}</span>
            </div>

            <h3 class="record-subject">${escapeHtml(item.subject || "（件名なし）")}</h3>

            <div class="record-meta">
              <span>👤 お客様：<strong>${escapeHtml(item.customerName || "未入力")}</strong></span>
              ${item.contact ? `<span>📞 連絡先：${escapeHtml(item.contact)}</span>` : ""}
              <span>🧑‍💻 担当：${escapeHtml(item.assignee || "未割当")}</span>
              ${linkedFaq ? `<span>📚 参照FAQ：${escapeHtml(linkedFaq.question)}</span>` : ""}
            </div>

            <div class="record-body">${escapeHtml(item.body || "（問い合わせ本文なし）")}</div>

            ${
              item.replyText
                ? `<div class="record-reply-box"><strong>返信文面・回答内容：</strong>\n${escapeHtml(
                    item.replyText,
                  )}</div>`
                : ""
            }
            ${
              item.memo
                ? `<div class="form-hint" style="margin-bottom: 8px;">📝 社内メモ：${escapeHtml(
                    item.memo,
                  )}</div>`
                : ""
            }

            <div class="record-actions">
              <div class="quick-status">
                <label class="form-hint" for="status-sel-${escapeHtml(item.id)}">ステータス：</label>
                <select
                  id="status-sel-${escapeHtml(item.id)}"
                  class="select sel-quick-status"
                  data-inq-id="${escapeHtml(item.id)}"
                >
                  ${STATUS_LIST.map(
                    (s) =>
                      `<option value="${s.value}"${item.status === s.value ? " selected" : ""}>${
                        s.label
                      }</option>`,
                  ).join("")}
                </select>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm btn-inq-to-builder" data-inq-id="${escapeHtml(
                  item.id,
                )}">🔍 FAQビルダーで返信</button>
                <button type="button" class="btn btn-secondary btn-sm btn-edit-inq" data-inq-id="${escapeHtml(
                  item.id,
                )}">✏️ 全項目編集</button>
                <button type="button" class="btn btn-danger-outline btn-sm btn-delete-inq" data-inq-id="${escapeHtml(
                  item.id,
                )}">🗑️ 削除</button>
              </div>
            </div>
          </article>
        `
      })
      .join("")
  }

  function bindInquiryCardEvents() {
    document.getElementById("btn-inq-empty-add")?.addEventListener("click", () => {
      openInquiryModal(null)
    })

    document.querySelectorAll(".sel-quick-status").forEach((sel) => {
      sel.addEventListener("change", () => {
        const target = state.inquiries.find((i) => i.id === sel.dataset.inqId)
        if (!target) return
        target.status = sel.value
        persistState()
        renderInquiriesTab()
        showToast(`ステータスを「${statusLabel(target.status)}」に変更しました`)
      })
    })

    document.querySelectorAll(".btn-inq-to-builder").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.inquiries.find((i) => i.id === btn.dataset.inqId)
        if (!item) return
        ui.builderCustomerName = item.customerName || ""
        ui.builderStyle =
          item.channel === "LINE" || item.channel === "Instagram DM" ? "line" : "polite"
        if (item.linkedFaqId && state.faqs.some((f) => f.id === item.linkedFaqId)) {
          ui.selectedFaqId = item.linkedFaqId
          ui.builderSearch = ""
        } else {
          ui.builderSearch = item.subject || ""
        }
        ui.builderExtraNote = ""
        syncBuilderDraft(true)
        switchTab("builder")
        showToast("お客様名と参照FAQを返信ビルダーへ読み込みました")
      })
    })

    document.querySelectorAll(".btn-edit-inq").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.inquiries.find((i) => i.id === btn.dataset.inqId)
        if (item) openInquiryModal(item)
      })
    })

    document.querySelectorAll(".btn-delete-inq").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.inquiries.find((i) => i.id === btn.dataset.inqId)
        if (!item) return
        const ok = window.confirm(
          `問い合わせ「${item.subject || item.customerName}」を削除しますか？\nこの操作は取り消せません。`,
        )
        if (!ok) return
        state.inquiries = state.inquiries.filter((i) => i.id !== item.id)
        persistState()
        renderInquiriesTab()
        showToast("問い合わせを削除しました")
      })
    })
  }

  // Tab 3: FAQ Knowledge Management
  function renderFaqsTab() {
    const container = document.getElementById("tab-faqs")
    if (!container) return

    const categories = getCategories()
    const list = filterFaqs(ui.faqSearch, ui.faqCategory)

    container.innerHTML = `
      <div class="panel-header">
        <div>
          <h1 class="panel-title">📚 FAQナレッジ管理（${state.faqs.length}件）</h1>
          <p class="panel-subtitle">よくある質問・検索キーワード・標準回答テンプレートを登録・全項目編集・削除できます。</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-add-faq">＋ FAQを追加</button>
        </div>
      </div>

      <div class="card" style="margin-bottom: 14px;">
        <div class="filter-bar" style="margin-bottom: 0;">
          <input
            type="search"
            id="faq-search-input"
            class="input"
            placeholder="質問・回答・キーワードで検索"
            value="${escapeHtml(ui.faqSearch)}"
          />
          <select id="faq-category-filter" class="select" aria-label="カテゴリ絞り込み">
            <option value="all"${ui.faqCategory === "all" ? " selected" : ""}>すべてのカテゴリ</option>
            ${categories
              .map(
                (c) =>
                  `<option value="${escapeHtml(c)}"${
                    ui.faqCategory === c ? " selected" : ""
                  }>${escapeHtml(c)}</option>`,
              )
              .join("")}
          </select>
        </div>
      </div>

      <div class="record-list" id="faq-record-list">
        ${renderFaqManageCardsHtml(list)}
      </div>
    `

    document.getElementById("btn-add-faq")?.addEventListener("click", () => {
      openFaqModal(null)
    })

    document.getElementById("faq-search-input")?.addEventListener("input", (e) => {
      ui.faqSearch = e.target.value
      const listEl = document.getElementById("faq-record-list")
      if (listEl) {
        listEl.innerHTML = renderFaqManageCardsHtml(filterFaqs(ui.faqSearch, ui.faqCategory))
        bindFaqManageEvents()
      }
    })

    document.getElementById("faq-category-filter")?.addEventListener("change", (e) => {
      ui.faqCategory = e.target.value
      renderFaqsTab()
    })

    bindFaqManageEvents()
  }

  function renderFaqManageCardsHtml(list) {
    if (list.length === 0) {
      return `
        <div class="empty-state">
          <p>${
            state.faqs.length === 0
              ? "FAQが0件です。「＋ FAQを追加」から新しい回答テンプレートを登録できます。"
              : "条件に一致するFAQが見つかりませんでした。"
          }</p>
          <button type="button" class="btn btn-primary btn-sm" id="btn-faq-empty-add">＋ FAQを追加</button>
        </div>
      `
    }

    return list
      .map(
        (faq) => `
          <article class="record-card" data-faq-id="${escapeHtml(faq.id)}">
            <div class="record-top">
              <div class="record-badges">
                <span class="cat-badge">${escapeHtml(faq.category || "その他")}</span>
              </div>
              <span class="form-hint">更新：${escapeHtml(faq.updatedAt || "未記録")}</span>
            </div>

            <h3 class="record-subject">Q. ${escapeHtml(faq.question)}</h3>

            ${
              Array.isArray(faq.keywords) && faq.keywords.length > 0
                ? `<div class="tag-list">${faq.keywords
                    .map((k) => `<span class="tag">#${escapeHtml(k)}</span>`)
                    .join("")}</div>`
                : ""
            }

            <div class="record-body">${escapeHtml(faq.answer)}</div>

            ${
              faq.internalNote
                ? `<div class="form-hint" style="margin-bottom: 8px;">📝 社内メモ・注意点：${escapeHtml(
                    faq.internalNote,
                  )}</div>`
                : ""
            }

            <div class="record-actions">
              <span class="form-hint">差込タグ：{{お客様名}} {{店舗名}} {{担当者名}}</span>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm btn-use-faq-in-builder" data-faq-id="${escapeHtml(
                  faq.id,
                )}">🔍 返信ビルダーで使う</button>
                <button type="button" class="btn btn-secondary btn-sm btn-edit-faq" data-faq-id="${escapeHtml(
                  faq.id,
                )}">✏️ 全項目編集</button>
                <button type="button" class="btn btn-danger-outline btn-sm btn-delete-faq" data-faq-id="${escapeHtml(
                  faq.id,
                )}">🗑️ 削除</button>
              </div>
            </div>
          </article>
        `,
      )
      .join("")
  }

  function bindFaqManageEvents() {
    document.getElementById("btn-faq-empty-add")?.addEventListener("click", () => {
      openFaqModal(null)
    })

    document.querySelectorAll(".btn-use-faq-in-builder").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.selectedFaqId = btn.dataset.faqId || null
        syncBuilderDraft(true)
        switchTab("builder")
        showToast("選択したFAQを返信ビルダーに反映しました")
      })
    })

    document.querySelectorAll(".btn-edit-faq").forEach((btn) => {
      btn.addEventListener("click", () => {
        const faq = state.faqs.find((f) => f.id === btn.dataset.faqId)
        if (faq) openFaqModal(faq)
      })
    })

    document.querySelectorAll(".btn-delete-faq").forEach((btn) => {
      btn.addEventListener("click", () => {
        const faq = state.faqs.find((f) => f.id === btn.dataset.faqId)
        if (!faq) return
        const ok = window.confirm(
          `FAQ「${faq.question}」を削除しますか？\nこの操作は取り消せません。`,
        )
        if (!ok) return
        state.faqs = state.faqs.filter((f) => f.id !== faq.id)
        state.inquiries.forEach((inq) => {
          if (inq.linkedFaqId === faq.id) inq.linkedFaqId = ""
        })
        if (ui.selectedFaqId === faq.id) {
          ui.selectedFaqId = state.faqs[0]?.id || null
          ui.builderDraftDirty = false
        }
        persistState()
        renderFaqsTab()
        showToast("FAQを削除しました")
      })
    })
  }

  // Tab 4: Data Management
  function renderDataTab() {
    const container = document.getElementById("tab-data")
    if (!container) return
    const supportsPicker = typeof window.showDirectoryPicker === "function"

    container.innerHTML = `
      <div class="panel-header">
        <div>
          <h1 class="panel-title">⚙️ データ管理・設定</h1>
          <p class="panel-subtitle">PCフォルダ自動保存、JSONバックアップ／復元、CSV出力、サンプル再投入・全初期化が行えます。</p>
        </div>
      </div>

      <div class="data-grid">
        <div class="card">
          <h2 class="card-title">🏪 店舗・担当者デフォルト設定</h2>
          <form id="settings-form" class="form-grid">
            <div class="form-group full">
              <label class="form-label" for="setting-shop-name">店舗名・会社名（返信文面の署名に使用）</label>
              <input
                type="text"
                id="setting-shop-name"
                class="input"
                value="${escapeHtml(state.settings.shopName)}"
                required
              />
            </div>
            <div class="form-group full">
              <label class="form-label" for="setting-default-assignee">デフォルト担当者名</label>
              <input
                type="text"
                id="setting-default-assignee"
                class="input"
                value="${escapeHtml(state.settings.defaultAssignee)}"
                required
              />
            </div>
            <div class="form-group full">
              <button type="submit" class="btn btn-primary">設定を保存する</button>
            </div>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title">📁 PCフォルダ自動保存（File System Access API）</h2>
          <p class="panel-subtitle" style="margin-bottom: 12px;">
            PC版Chrome／Edgeでパソコン内のフォルダを選ぶと、更新のたびに <code>${escapeHtml(
              BACKUP_FILENAME,
            )}</code> へ自動保存します（サーバー送信なし）。
          </p>
          <p style="font-size: 0.86rem; margin: 0 0 12px;">
            現在の状態：<strong>${
              ui.dirHandle ? `連携中（${escapeHtml(ui.dirName)}）` : "未連携（ブラウザ内保存のみ）"
            }</strong>
          </p>
          <div class="btn-row">
            ${
              supportsPicker
                ? ui.dirHandle
                  ? `<button type="button" class="btn btn-secondary" id="btn-data-disconnect-folder">フォルダ連携を解除</button>`
                  : `<button type="button" class="btn btn-primary" id="btn-data-connect-folder">📁 保存先フォルダを選ぶ</button>`
                : `<span class="form-hint">お使いのブラウザでは非対応です。下のJSON保存をご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">💾 JSONバックアップ・CSV出力</h2>
          <p class="panel-subtitle" style="margin-bottom: 12px;">
            別PCへの移行や定期バックアップにはJSON、Excelでの集計・共有にはCSVをご利用ください。
          </p>
          <div class="btn-row" style="margin-bottom: 12px;">
            <button type="button" class="btn btn-primary" id="btn-export-json">⬇️ JSONバックアップ保存</button>
            <label class="btn btn-secondary" for="input-import-json" style="cursor: pointer;">
              ⬆️ JSONから復元
              <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
            </label>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary" id="btn-export-inquiries-csv">📄 問い合わせ台帳CSV出力</button>
            <button type="button" class="btn btn-secondary" id="btn-export-faqs-csv">📄 FAQ一覧CSV出力</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">⚠️ サンプル再投入・全データ初期化</h2>
          <p class="panel-subtitle" style="margin-bottom: 12px;">
            動作テスト用のサンプルに戻す、または全データを0件にして自社用にまっさらから始められます。
          </p>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary" id="btn-restore-sample">🔄 サンプルデータを再投入</button>
            <button type="button" class="btn btn-danger" id="btn-reset-all">🗑️ 全データを初期化（0件にする）</button>
          </div>
        </div>
      </div>
    `

    document.getElementById("settings-form")?.addEventListener("submit", (e) => {
      e.preventDefault()
      state.settings.shopName = document.getElementById("setting-shop-name")?.value.trim() || "当店"
      state.settings.defaultAssignee =
        document.getElementById("setting-default-assignee")?.value.trim() || "担当"
      ui.builderDraftDirty = false
      persistState()
      showToast("店舗・担当者設定を保存しました")
    })

    document.getElementById("btn-data-connect-folder")?.addEventListener("click", connectFolder)
    document
      .getElementById("btn-data-disconnect-folder")
      ?.addEventListener("click", disconnectFolder)
    document.getElementById("btn-export-json")?.addEventListener("click", exportJson)
    document.getElementById("input-import-json")?.addEventListener("change", importJson)
    document
      .getElementById("btn-export-inquiries-csv")
      ?.addEventListener("click", exportInquiriesCsv)
    document.getElementById("btn-export-faqs-csv")?.addEventListener("click", exportFaqsCsv)

    document.getElementById("btn-restore-sample")?.addEventListener("click", () => {
      const ok = window.confirm(
        "現在の問い合わせ・FAQデータを上書きし、サンプルデータを再投入しますか？",
      )
      if (!ok) return
      state = getSampleState()
      ui.selectedFaqId = state.faqs[0]?.id || null
      ui.builderDraftDirty = false
      ui.builderSearch = ""
      ui.builderCategory = "all"
      ui.inquirySearch = ""
      ui.inquiryStatus = "all"
      ui.inquiryChannel = "all"
      ui.faqSearch = ""
      ui.faqCategory = "all"
      persistState()
      renderDataTab()
      showToast("サンプルデータを再投入しました")
    })

    document.getElementById("btn-reset-all")?.addEventListener("click", () => {
      const ok = window.confirm(
        "登録済みの問い合わせ台帳・FAQナレッジをすべて削除し、0件に初期化しますか？\n必要であれば先にJSONバックアップを保存してください。",
      )
      if (!ok) return
      state.faqs = []
      state.inquiries = []
      ui.selectedFaqId = null
      ui.builderDraftDirty = false
      ui.builderDraftText = ""
      ui.builderSearch = ""
      ui.builderCategory = "all"
      ui.inquirySearch = ""
      ui.inquiryStatus = "all"
      ui.inquiryChannel = "all"
      ui.faqSearch = ""
      ui.faqCategory = "all"
      persistState()
      renderDataTab()
      showToast("全データを0件に初期化しました")
    })
  }

  // Export / Import helpers
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    downloadBlob(blob, BACKUP_FILENAME)
    showToast("JSONバックアップをダウンロードしました")
  }

  function importJson(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""))
        if (!parsed || !Array.isArray(parsed.faqs) || !Array.isArray(parsed.inquiries)) {
          showToast("無効なJSON形式です（faqs / inquiries が見つかりません）")
          return
        }
        const ok = window.confirm(
          `JSONファイル（問い合わせ ${parsed.inquiries.length}件・FAQ ${parsed.faqs.length}件）で現在のデータを上書き復元しますか？`,
        )
        if (!ok) return
        state = {
          settings: {
            shopName: parsed.settings?.shopName || state.settings.shopName,
            defaultAssignee: parsed.settings?.defaultAssignee || state.settings.defaultAssignee,
          },
          faqs: parsed.faqs,
          inquiries: parsed.inquiries,
        }
        ui.selectedFaqId = state.faqs[0]?.id || null
        ui.builderDraftDirty = false
        persistState()
        renderActiveTab()
        showToast("JSONデータから復元しました")
      } catch {
        showToast("JSONファイルの読み込みに失敗しました")
      } finally {
        e.target.value = ""
      }
    }
    reader.readAsText(file, "utf-8")
  }

  function toCsvCell(val) {
    const s = String(val ?? "")
    return `"${s.replace(/"/g, '""')}"`
  }

  function exportInquiriesCsv() {
    const headers = [
      "ID",
      "受付日時",
      "チャネル",
      "ステータス",
      "優先度",
      "お客様名",
      "連絡先",
      "担当者",
      "件名",
      "問い合わせ内容",
      "参照FAQ",
      "返信内容",
      "社内メモ",
    ]
    const rows = state.inquiries.map((item) => {
      const faq = state.faqs.find((f) => f.id === item.linkedFaqId)
      return [
        item.id,
        formatDateTime(item.receivedAt),
        item.channel,
        statusLabel(item.status),
        priorityLabel(item.priority),
        item.customerName,
        item.contact,
        item.assignee,
        item.subject,
        item.body,
        faq ? faq.question : "",
        item.replyText,
        item.memo,
      ].map(toCsvCell)
    })
    const csv =
      "\uFEFF" + [headers.map(toCsvCell).join(","), ...rows.map((r) => r.join(","))].join("\r\n")
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), "inquiries-logbook.csv")
    showToast("問い合わせ対応台帳をCSV出力しました")
  }

  function exportFaqsCsv() {
    const headers = [
      "ID",
      "カテゴリ",
      "質問",
      "検索キーワード",
      "標準回答テンプレート",
      "社内メモ",
      "更新日時",
    ]
    const rows = state.faqs.map((faq) =>
      [
        faq.id,
        faq.category,
        faq.question,
        Array.isArray(faq.keywords) ? faq.keywords.join(" / ") : "",
        faq.answer,
        faq.internalNote,
        faq.updatedAt,
      ].map(toCsvCell),
    )
    const csv =
      "\uFEFF" + [headers.map(toCsvCell).join(","), ...rows.map((r) => r.join(","))].join("\r\n")
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), "faq-knowledge.csv")
    showToast("FAQ一覧をCSV出力しました")
  }

  // Modals
  function closeModal() {
    const root = document.getElementById("modal-root")
    if (!root) return
    root.classList.add("hidden")
    root.innerHTML = ""
  }

  function openInquiryModal(existingItem, prefill = {}) {
    const root = document.getElementById("modal-root")
    if (!root) return

    const isEdit = Boolean(existingItem)
    const data = isEdit
      ? existingItem
      : {
          receivedAt: nowLocalInput(),
          channel: prefill.channel || "LINE",
          status: prefill.status || "new",
          priority: prefill.priority || "normal",
          customerName: prefill.customerName || "",
          contact: prefill.contact || "",
          assignee: state.settings.defaultAssignee || "",
          subject: prefill.subject || "",
          body: prefill.body || "",
          linkedFaqId: prefill.linkedFaqId || "",
          replyText: prefill.replyText || "",
          memo: prefill.memo || "",
        }

    root.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header">
          <h2 class="modal-title">${isEdit ? "✏️ 問い合わせの全項目編集" : "＋ 問い合わせを台帳へ追加"}</h2>
          <button type="button" class="modal-close" id="btn-modal-close" aria-label="閉じる">×</button>
        </div>
        <form id="inquiry-modal-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="m-inq-received">受付日時</label>
              <input type="datetime-local" id="m-inq-received" class="input" value="${escapeHtml(
                data.receivedAt || nowLocalInput(),
              )}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-inq-channel">チャネル</label>
              <select id="m-inq-channel" class="select">
                ${CHANNEL_LIST.map(
                  (ch) =>
                    `<option value="${escapeHtml(ch)}"${
                      data.channel === ch ? " selected" : ""
                    }>${escapeHtml(ch)}</option>`,
                ).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-inq-status">ステータス</label>
              <select id="m-inq-status" class="select">
                ${STATUS_LIST.map(
                  (s) =>
                    `<option value="${s.value}"${data.status === s.value ? " selected" : ""}>${
                      s.label
                    }</option>`,
                ).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-inq-priority">優先度</label>
              <select id="m-inq-priority" class="select">
                ${PRIORITY_LIST.map(
                  (p) =>
                    `<option value="${p.value}"${data.priority === p.value ? " selected" : ""}>${
                      p.label
                    }</option>`,
                ).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-inq-customer">お客様名 *</label>
              <input type="text" id="m-inq-customer" class="input" value="${escapeHtml(
                data.customerName,
              )}" placeholder="例：山田 花子" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-inq-contact">連絡先（メール・電話・LINE名）</label>
              <input type="text" id="m-inq-contact" class="input" value="${escapeHtml(
                data.contact,
              )}" placeholder="例：yamada@example.com" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-inq-assignee">担当者</label>
              <input type="text" id="m-inq-assignee" class="input" value="${escapeHtml(
                data.assignee,
              )}" placeholder="例：佐藤" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-inq-faq">参照したFAQ</label>
              <select id="m-inq-faq" class="select">
                <option value="">（なし）</option>
                ${state.faqs
                  .map(
                    (f) =>
                      `<option value="${escapeHtml(f.id)}"${
                        data.linkedFaqId === f.id ? " selected" : ""
                      }>[${escapeHtml(f.category)}] ${escapeHtml(f.question)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group full">
              <label class="form-label" for="m-inq-subject">件名・質問の要約 *</label>
              <input type="text" id="m-inq-subject" class="input" value="${escapeHtml(
                data.subject,
              )}" placeholder="例：発送日と到着予定日の確認" required />
            </div>
            <div class="form-group full">
              <label class="form-label" for="m-inq-body">問い合わせ内容</label>
              <textarea id="m-inq-body" class="textarea" rows="3" placeholder="お客様から届いた質問内容">${escapeHtml(
                data.body,
              )}</textarea>
            </div>
            <div class="form-group full">
              <label class="form-label" for="m-inq-reply">返信文面・回答記録</label>
              <textarea id="m-inq-reply" class="textarea" rows="4" placeholder="お客様へ送った返信内容">${escapeHtml(
                data.replyText,
              )}</textarea>
            </div>
            <div class="form-group full">
              <label class="form-label" for="m-inq-memo">社内メモ・引き継ぎ事項</label>
              <input type="text" id="m-inq-memo" class="input" value="${escapeHtml(
                data.memo,
              )}" placeholder="例：出荷手配済み。明日追跡番号を送る" />
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="btn-modal-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "変更を保存" : "台帳へ登録"}</button>
          </div>
        </form>
      </div>
    `

    root.classList.remove("hidden")
    document.getElementById("btn-modal-close")?.addEventListener("click", closeModal)
    document.getElementById("btn-modal-cancel")?.addEventListener("click", closeModal)
    root.onclick = (ev) => {
      if (ev.target === root) closeModal()
    }

    document.getElementById("inquiry-modal-form")?.addEventListener("submit", (ev) => {
      ev.preventDefault()
      const payload = {
        id: isEdit ? existingItem.id : createId("inq"),
        receivedAt: document.getElementById("m-inq-received").value || nowLocalInput(),
        channel: document.getElementById("m-inq-channel").value,
        status: document.getElementById("m-inq-status").value,
        priority: document.getElementById("m-inq-priority").value,
        customerName: document.getElementById("m-inq-customer").value.trim(),
        contact: document.getElementById("m-inq-contact").value.trim(),
        assignee: document.getElementById("m-inq-assignee").value.trim(),
        linkedFaqId: document.getElementById("m-inq-faq").value,
        subject: document.getElementById("m-inq-subject").value.trim(),
        body: document.getElementById("m-inq-body").value.trim(),
        replyText: document.getElementById("m-inq-reply").value.trim(),
        memo: document.getElementById("m-inq-memo").value.trim(),
      }

      if (isEdit) {
        const idx = state.inquiries.findIndex((i) => i.id === existingItem.id)
        if (idx >= 0) state.inquiries[idx] = payload
        showToast("問い合わせ内容を更新しました")
      } else {
        state.inquiries.unshift(payload)
        showToast("問い合わせを台帳へ登録しました")
      }

      persistState()
      closeModal()
      if (ui.activeTab === "inquiries") {
        renderInquiriesTab()
      } else {
        switchTab("inquiries")
      }
    })
  }

  function openFaqModal(existingFaq) {
    const root = document.getElementById("modal-root")
    if (!root) return

    const isEdit = Boolean(existingFaq)
    const data = isEdit
      ? existingFaq
      : {
          category: DEFAULT_CATEGORIES[0],
          question: "",
          keywords: [],
          answer: "",
          internalNote: "",
        }

    const categories = getCategories()

    root.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header">
          <h2 class="modal-title">${isEdit ? "✏️ FAQナレッジの全項目編集" : "＋ FAQナレッジを追加"}</h2>
          <button type="button" class="modal-close" id="btn-modal-close" aria-label="閉じる">×</button>
        </div>
        <form id="faq-modal-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="m-faq-category">カテゴリ *</label>
              <input
                type="text"
                id="m-faq-category"
                class="input"
                list="faq-category-datalist"
                value="${escapeHtml(data.category)}"
                placeholder="例：配送・納期"
                required
              />
              <datalist id="faq-category-datalist">
                ${categories.map((c) => `<option value="${escapeHtml(c)}"></option>`).join("")}
              </datalist>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-faq-keywords">検索キーワード（カンマ区切り）</label>
              <input
                type="text"
                id="m-faq-keywords"
                class="input"
                value="${escapeHtml(Array.isArray(data.keywords) ? data.keywords.join(", ") : "")}"
                placeholder="例：発送, 納期, いつ届く"
              />
            </div>
            <div class="form-group full">
              <label class="form-label" for="m-faq-question">よくある質問（タイトル）*</label>
              <input
                type="text"
                id="m-faq-question"
                class="input"
                value="${escapeHtml(data.question)}"
                placeholder="例：注文してから何日で届きますか？"
                required
              />
            </div>
            <div class="form-group full">
              <label class="form-label" for="m-faq-answer">標準回答テンプレート *</label>
              <textarea
                id="m-faq-answer"
                class="textarea"
                rows="6"
                placeholder="回答本文を入力してください（{{お客様名}} {{店舗名}} {{担当者名}} も使えます）"
                required
              >${escapeHtml(data.answer)}</textarea>
            </div>
            <div class="form-group full">
              <label class="form-label" for="m-faq-note">社内向け注意点・補足メモ</label>
              <input
                type="text"
                id="m-faq-note"
                class="input"
                value="${escapeHtml(data.internalNote || "")}"
                placeholder="例：離島の場合は別途3〜4日かかる旨を伝える"
              />
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="btn-modal-cancel">キャンセル</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "変更を保存" : "FAQを登録"}</button>
          </div>
        </form>
      </div>
    `

    root.classList.remove("hidden")
    document.getElementById("btn-modal-close")?.addEventListener("click", closeModal)
    document.getElementById("btn-modal-cancel")?.addEventListener("click", closeModal)
    root.onclick = (ev) => {
      if (ev.target === root) closeModal()
    }

    document.getElementById("faq-modal-form")?.addEventListener("submit", (ev) => {
      ev.preventDefault()
      const rawKw = document.getElementById("m-faq-keywords").value
      const keywords = rawKw
        .split(/[,、\s]+/)
        .map((s) => s.trim())
        .filter(Boolean)

      const payload = {
        id: isEdit ? existingFaq.id : createId("faq"),
        category: document.getElementById("m-faq-category").value.trim() || "その他",
        question: document.getElementById("m-faq-question").value.trim(),
        keywords,
        answer: document.getElementById("m-faq-answer").value.trim(),
        internalNote: document.getElementById("m-faq-note").value.trim(),
        updatedAt: formatDateTime(nowLocalInput()),
      }

      if (isEdit) {
        const idx = state.faqs.findIndex((f) => f.id === existingFaq.id)
        if (idx >= 0) state.faqs[idx] = payload
        if (ui.selectedFaqId === payload.id) {
          ui.builderDraftDirty = false
        }
        showToast("FAQナレッジを更新しました")
      } else {
        state.faqs.unshift(payload)
        if (!ui.selectedFaqId) {
          ui.selectedFaqId = payload.id
          ui.builderDraftDirty = false
        }
        showToast("新しいFAQを登録しました")
      }

      persistState()
      closeModal()
      renderActiveTab()
    })
  }

  // Tab switching
  function switchTab(tabName) {
    ui.activeTab = tabName
    document.querySelectorAll("#main-tabs .tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`)
    })
    renderActiveTab()
  }

  function renderActiveTab() {
    if (ui.activeTab === "builder") renderBuilderTab()
    else if (ui.activeTab === "inquiries") renderInquiriesTab()
    else if (ui.activeTab === "faqs") renderFaqsTab()
    else if (ui.activeTab === "data") renderDataTab()
  }

  function init() {
    document.querySelectorAll("#main-tabs .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab)
      })
    })
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal()
    })
    renderStorageBar()
    switchTab("builder")
  }

  init()
})()
