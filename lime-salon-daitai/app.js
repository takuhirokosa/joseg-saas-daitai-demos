;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_lime_salon_daitai_v1"
  const FS_DB_NAME = "lime-salon-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "lime-salon-daitai-data.json"
  const FILE_PREFIX = "lime-salon-daitai"
  const JSON_DESCRIPTION =
    "顧客カルテ・施術履歴・予約をまとめてJSON形式で保存・復元できます。機種変更やブラウザ初期化の前にバックアップしてください。"
  const TAB_IDS = ["customers", "treatments", "today"]

  const RANKS = ["新規", "常連", "VIP"]
  const MENUS = [
    "カット",
    "カラー",
    "パーマ",
    "縮毛矯正",
    "トリートメント",
    "ブリーチ",
    "ヘッドスパ",
    "カット＋カラー",
  ]
  const STYLISTS = ["山本", "小林", "松本", "清水"]
  const RES_STATUS = ["予約済", "来店済", "キャンセル"]
  const DEFAULT_CYCLE = {
    カット: 35,
    カラー: 50,
    パーマ: 75,
    縮毛矯正: 120,
    トリートメント: 40,
    ブリーチ: 45,
    ヘッドスパ: 45,
    "カット＋カラー": 50,
  }

  function createSampleCustomers() {
    const today = todayISO()
    return [
      {
        id: "c-1",
        name: "佐藤 美咲",
        kana: "さとう みさき",
        phone: "090-1234-5601",
        birthday: "1996-04-12",
        rank: "常連",
        mainMenu: "カラー",
        stylist: "山本",
        cycleDays: 50,
        allergy: "ジアミン系で頭皮がかゆくなる傾向。パッチテスト済（要・毎回問診）",
        memo: "トーンダウンしたアッシュ系が好み。前髪は薄めに。",
        createdAt: addDays(today, -540),
      },
      {
        id: "c-2",
        name: "高橋 結衣",
        kana: "たかはし ゆい",
        phone: "080-2345-6702",
        birthday: "1991-09-03",
        rank: "VIP",
        mainMenu: "パーマ",
        stylist: "小林",
        cycleDays: 75,
        allergy: "",
        memo: "ゆるめのデジタルパーマ。ケア用品は店販のオイルを継続使用。",
        createdAt: addDays(today, -900),
      },
      {
        id: "c-3",
        name: "田中 健一",
        kana: "たなか けんいち",
        phone: "090-3456-7803",
        birthday: "1988-01-25",
        rank: "常連",
        mainMenu: "カット",
        stylist: "松本",
        cycleDays: 28,
        allergy: "",
        memo: "サイド6mm、トップ7cm。月イチ来店。仕事帰りの19時枠が多い。",
        createdAt: addDays(today, -700),
      },
      {
        id: "c-4",
        name: "伊藤 由美",
        kana: "いとう ゆみ",
        phone: "070-4567-8904",
        birthday: "1983-11-17",
        rank: "常連",
        mainMenu: "縮毛矯正",
        stylist: "山本",
        cycleDays: 120,
        allergy: "アルカリ剤で頭皮が赤くなりやすい（低アルカリ薬剤・放置短め）",
        memo: "前髪のみ3か月ごとの部分矯正も相談あり。",
        createdAt: addDays(today, -800),
      },
      {
        id: "c-5",
        name: "渡辺 凛",
        kana: "わたなべ りん",
        phone: "080-5678-9005",
        birthday: "2005-06-30",
        rank: "新規",
        mainMenu: "ブリーチ",
        stylist: "清水",
        cycleDays: 45,
        allergy: "",
        memo: "ピンクベージュのハイトーン希望。ブリーチ2回済み。ダメージ要チェック。",
        createdAt: addDays(today, -120),
      },
      {
        id: "c-6",
        name: "中村 恭子",
        kana: "なかむら きょうこ",
        phone: "090-6789-0106",
        birthday: "1975-02-08",
        rank: "常連",
        mainMenu: "カラー",
        stylist: "小林",
        cycleDays: 40,
        allergy: "ヘアカラーの染みやすさ：頭皮ピリつき時は即流す",
        memo: "白髪染めは根元のみ。トリートメント併用で艶出し。",
        createdAt: addDays(today, -1200),
      },
    ]
  }

  function createSampleTreatments() {
    const today = todayISO()
    return [
      {
        id: "t-1",
        customerId: "c-1",
        date: addDays(today, -58),
        menu: "カラー",
        stylist: "山本",
        price: 9800,
        formula:
          "根元：7レベル アッシュ30g＋ブルー3g／2剤OX3% 49.5g（1:1.5）／20分放置。中間〜毛先は残液を水で薄めて10分追加。",
        notes: "ジアミン対策に頭皮保護オイルを先塗り。かゆみなし。",
      },
      {
        id: "t-2",
        customerId: "c-2",
        date: addDays(today, -70),
        menu: "パーマ",
        stylist: "小林",
        price: 13200,
        formula:
          "デジタルパーマ 1剤（弱還元）60g／ロッド18mm／加温12分／2剤放置10分。仕上げにミニマムオイル。",
        notes: "次回は毛先のみ巻き直しを提案。",
      },
      {
        id: "t-3",
        customerId: "c-3",
        date: addDays(today, -20),
        menu: "カット",
        stylist: "松本",
        price: 4400,
        formula: "（薬剤なし）クリッパー6mm→サイドはグラデーション、トップはレザーで量感調整。",
        notes: "ワックスはマット系を推奨。店販のスタイリング剤を案内。",
      },
      {
        id: "t-4",
        customerId: "c-4",
        date: addDays(today, -126),
        menu: "縮毛矯正",
        stylist: "山本",
        price: 22000,
        formula:
          "低アルカリ1剤 80g（根元1cmあけて塗布）／自然放置15分＋加温5分／アイロン180℃／2剤放置10分。",
        notes: "頭皮の赤みなし。次回は前髪のみ部分矯正を検討。",
      },
      {
        id: "t-5",
        customerId: "c-5",
        date: addDays(today, -40),
        menu: "ブリーチ",
        stylist: "清水",
        price: 16500,
        formula:
          "ブリーチ剤30g＋OX6% 60g（1:2）／放置25分→一度流して再塗布。ピンクベージュはカラー剤8g＋ピンク4g＋OX3% 18g。",
        notes: "ダメージ大のためトリートメント同時施術。自宅ケアシャンプーを案内。",
      },
      {
        id: "t-6",
        customerId: "c-6",
        date: addDays(today, -39),
        menu: "カラー",
        stylist: "小林",
        price: 8800,
        formula:
          "グレイカラー（根元のみ）7レベル ナチュラルブラウン40g／OX3% 60g（1:1.5）／30分放置。",
        notes: "艶出しトリートメントを併用。次回は明るめも検討。",
      },
    ]
  }

  function createSampleReservations() {
    const today = todayISO()
    return [
      {
        id: "r-1",
        date: today,
        time: "10:00",
        customerId: "c-3",
        menu: "カット",
        stylist: "松本",
        status: "来店済",
        notes: "",
      },
      {
        id: "r-2",
        date: today,
        time: "11:30",
        customerId: "c-1",
        menu: "カラー",
        stylist: "山本",
        status: "予約済",
        notes: "ジアミン問診を忘れず。パッチテストは前回済。",
      },
      {
        id: "r-3",
        date: today,
        time: "13:00",
        customerId: "c-6",
        menu: "カラー",
        stylist: "小林",
        status: "予約済",
        notes: "トリートメント追加希望あり。",
      },
      {
        id: "r-4",
        date: today,
        time: "15:00",
        customerId: "c-5",
        menu: "トリートメント",
        stylist: "清水",
        status: "予約済",
        notes: "ブリーチ後ケア。",
      },
      {
        id: "r-5",
        date: today,
        time: "17:30",
        customerId: "c-2",
        menu: "パーマ",
        stylist: "小林",
        status: "キャンセル",
        notes: "体調不良のため前日連絡あり。別日に再調整。",
      },
      {
        id: "r-6",
        date: addDays(today, 1),
        time: "14:00",
        customerId: "c-4",
        menu: "縮毛矯正",
        stylist: "山本",
        status: "予約済",
        notes: "約4時間コース。前髪の状態を要確認。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "customers",
      customers: createSampleCustomers(),
      treatments: createSampleTreatments(),
      reservations: createSampleReservations(),
      filters: { query: "", rank: "all" },
      treatFilter: "all",
      resDate: "",
      followFilter: "all",
    }
  }

  function normalizeState(parsed) {
    const base = createDefaultState()
    return {
      ...base,
      ...parsed,
      customers: Array.isArray(parsed.customers) ? parsed.customers : base.customers,
      treatments: Array.isArray(parsed.treatments) ? parsed.treatments : base.treatments,
      reservations: Array.isArray(parsed.reservations) ? parsed.reservations : base.reservations,
      filters: { ...base.filters, ...(parsed.filters || {}) },
    }
  }

  function isValidBackup(parsed) {
    return !!parsed && Array.isArray(parsed.customers)
  }

  function clearAllData(s) {
    s.customers = []
    s.treatments = []
    s.reservations = []
    s.treatFilter = "all"
    s.followFilter = "all"
  }

  function customerName(id) {
    const c = state.customers.find((x) => x.id === id)
    return c ? c.name : "（削除済みの顧客）"
  }

  function lastVisitOf(c) {
    const dates = state.treatments.filter((t) => t.customerId === c.id).map((t) => t.date)
    return dates.length ? dates.sort().slice(-1)[0] : ""
  }

  function rankBadgeClass(rank) {
    return rank === "VIP" ? "badge-keep" : rank === "新規" ? "badge-candidate" : "badge-done"
  }

  // ===== 画面1：顧客カルテ一覧＆検索 =====
  function renderCustomersTab() {
    const panel = document.getElementById("tab-customers")
    const total = state.customers.length
    const vip = state.customers.filter((c) => c.rank === "VIP").length
    const allergy = state.customers.filter((c) => c.allergy).length
    panel.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">登録顧客</div><div class="kpi-value primary">${total}名</div></div>
        <div class="kpi-card"><div class="kpi-label">VIP</div><div class="kpi-value">${vip}名</div></div>
        <div class="kpi-card"><div class="kpi-label">アレルギー・注意あり</div><div class="kpi-value danger">${allergy}名</div></div>
        <div class="kpi-card"><div class="kpi-label">施術履歴</div><div class="kpi-value accent">${state.treatments.length}件</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">顧客カルテ一覧</h2>
            <p class="card-subtitle">名前・読み・電話・メモ・アレルギーで横断検索できます。</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-customer">＋ 新規カルテ</button>
        </div>
        <div class="filter-bar">
          <input type="search" id="cust-q" class="form-input" placeholder="例：佐藤／ジアミン／090" value="${escapeHtml(state.filters.query)}" />
          <select id="cust-rank" class="form-select">
            <option value="all">すべての区分</option>
            ${optionsHtml(RANKS, state.filters.rank)}
          </select>
        </div>
        <div id="cust-list" class="item-list"></div>
      </div>
    `
    document.getElementById("cust-rank").value = state.filters.rank
    document.getElementById("cust-q").addEventListener("input", (e) => {
      state.filters.query = e.target.value
      renderCustomerList()
    })
    document.getElementById("cust-rank").addEventListener("change", (e) => {
      state.filters.rank = e.target.value
      persistState()
      renderCustomerList()
    })
    document
      .getElementById("btn-add-customer")
      .addEventListener("click", () => openCustomerModal(null))
    renderCustomerList()
  }

  function renderCustomerList() {
    const box = document.getElementById("cust-list")
    if (!box) return
    const q = state.filters.query.trim().toLowerCase()
    const list = state.customers.filter((c) => {
      if (state.filters.rank !== "all" && c.rank !== state.filters.rank) return false
      if (!q) return true
      return [c.name, c.kana, c.phone, c.memo, c.allergy, c.mainMenu, c.stylist]
        .join(" ")
        .toLowerCase()
        .includes(q)
    })
    if (!list.length) {
      box.innerHTML = `<div class="empty-state"><h3>該当するカルテがありません</h3><p>条件を変えるか、「＋ 新規カルテ」から登録してください。</p></div>`
      return
    }
    box.innerHTML = list
      .map((c) => {
        const last = lastVisitOf(c)
        const count = state.treatments.filter((t) => t.customerId === c.id).length
        return `
        <article class="item-card">
          <div class="item-top">
            <div class="item-title-wrap">
              <h3 class="item-title">${escapeHtml(c.name)}</h3>
              <span class="item-sub">${escapeHtml(c.kana)}</span>
              <span class="badge ${rankBadgeClass(c.rank)}">${escapeHtml(c.rank)}</span>
            </div>
          </div>
          <div class="item-meta">
            <span>📞 <strong>${escapeHtml(c.phone)}</strong></span>
            <span>主なメニュー：<strong>${escapeHtml(c.mainMenu)}</strong></span>
            <span>担当：<strong>${escapeHtml(c.stylist)}</strong></span>
            <span>最終来店：<strong>${last ? escapeHtml(last) : "未登録"}</strong>（施術${count}回）</span>
          </div>
          ${c.allergy ? `<p class="item-note note-danger">⚠ ${escapeHtml(c.allergy)}</p>` : ""}
          ${c.memo ? `<p class="item-note">${escapeHtml(c.memo)}</p>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm" data-act="history" data-id="${escapeHtml(c.id)}">施術履歴を見る</button>
            <button type="button" class="btn btn-sm" data-act="edit" data-id="${escapeHtml(c.id)}">編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="${escapeHtml(c.id)}">削除</button>
          </div>
        </article>`
      })
      .join("")
    box.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        const act = btn.getAttribute("data-act")
        const c = state.customers.find((x) => x.id === id)
        if (!c) return
        if (act === "edit") openCustomerModal(c)
        if (act === "history") {
          state.treatFilter = c.id
          switchTab("treatments")
        }
        if (act === "del") {
          if (
            !window.confirm(
              `「${c.name}」さんのカルテを削除しますか？（施術履歴・予約は残りますが顧客名が表示されなくなります）`,
            )
          )
            return
          state.customers = state.customers.filter((x) => x.id !== id)
          commit("カルテを削除しました")
        }
      })
    })
  }

  function openCustomerModal(c) {
    openModal({
      title: c ? "顧客カルテを編集" : "新規顧客カルテを登録",
      submitLabel: c ? "更新する" : "登録する",
      bodyHtml: `
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-name">お名前 *</label>
            <input id="m-name" class="form-input" required value="${escapeHtml(c ? c.name : "")}" placeholder="例：山田 花子" /></div>
          <div class="form-group"><label class="form-label" for="m-kana">ふりがな</label>
            <input id="m-kana" class="form-input" value="${escapeHtml(c ? c.kana : "")}" placeholder="やまだ はなこ" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-phone">電話番号</label>
            <input id="m-phone" class="form-input" value="${escapeHtml(c ? c.phone : "")}" placeholder="090-0000-0000" /></div>
          <div class="form-group"><label class="form-label" for="m-birthday">誕生日</label>
            <input id="m-birthday" type="date" class="form-input" value="${escapeHtml(c ? c.birthday : "")}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-rank">区分</label>
            <select id="m-rank" class="form-select">${optionsHtml(RANKS, c ? c.rank : "新規")}</select></div>
          <div class="form-group"><label class="form-label" for="m-menu">主なメニュー</label>
            <select id="m-menu" class="form-select">${optionsHtml(MENUS, c ? c.mainMenu : "カット")}</select></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-stylist">担当スタイリスト</label>
            <select id="m-stylist" class="form-select">${optionsHtml(STYLISTS, c ? c.stylist : STYLISTS[0])}</select></div>
          <div class="form-group"><label class="form-label" for="m-cycle">来店サイクル（日）</label>
            <input id="m-cycle" type="number" min="7" max="365" class="form-input" value="${c ? Number(c.cycleDays) : 45}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="m-allergy">アレルギー・注意事項</label>
          <textarea id="m-allergy" class="form-textarea" placeholder="例：ジアミンで頭皮がかゆくなる">${escapeHtml(c ? c.allergy : "")}</textarea></div>
        <div class="form-group"><label class="form-label" for="m-memo">カルテメモ</label>
          <textarea id="m-memo" class="form-textarea" placeholder="好みのスタイル・会話メモなど">${escapeHtml(c ? c.memo : "")}</textarea></div>
      `,
      onSubmit: (v) => {
        const name = v("m-name")
        if (!name) return false
        const payload = {
          id: c ? c.id : uid("c"),
          name,
          kana: v("m-kana"),
          phone: v("m-phone"),
          birthday: v("m-birthday"),
          rank: v("m-rank") || "新規",
          mainMenu: v("m-menu") || "カット",
          stylist: v("m-stylist") || STYLISTS[0],
          cycleDays: Math.min(365, Math.max(7, Number(v("m-cycle")) || 45)),
          allergy: v("m-allergy"),
          memo: v("m-memo"),
          createdAt: c ? c.createdAt : todayISO(),
        }
        if (c) {
          state.customers = state.customers.map((x) => (x.id === c.id ? payload : x))
          commit("カルテを更新しました")
        } else {
          state.customers.unshift(payload)
          commit("新規カルテを登録しました")
        }
      },
    })
  }

  // ===== 画面2：施術履歴・薬剤配合メモ登録 =====
  function renderTreatmentsTab() {
    const panel = document.getElementById("tab-treatments")
    const custOptions = state.customers.length
      ? state.customers
          .map(
            (c) =>
              `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（${escapeHtml(c.kana)}）</option>`,
          )
          .join("")
      : `<option value="">顧客カルテを先に登録してください</option>`
    const defaultCust = state.treatFilter !== "all" ? state.treatFilter : ""
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">施術履歴を登録</h2>
          <p class="card-subtitle">薬剤の配合・放置時間・塗り分けは次回の再現に役立ちます。</p>
          <form id="treat-form" class="form-spacer">
            <div class="form-group"><label class="form-label" for="tf-cust">顧客 *</label>
              <select id="tf-cust" class="form-select" required>${custOptions}</select></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="tf-date">施術日</label>
                <input id="tf-date" type="date" class="form-input" value="${todayISO()}" /></div>
              <div class="form-group"><label class="form-label" for="tf-menu">メニュー</label>
                <select id="tf-menu" class="form-select">${optionsHtml(MENUS, "カラー")}</select></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="tf-stylist">担当</label>
                <select id="tf-stylist" class="form-select">${optionsHtml(STYLISTS, STYLISTS[0])}</select></div>
              <div class="form-group"><label class="form-label" for="tf-price">料金（円）</label>
                <input id="tf-price" type="number" min="0" class="form-input" value="8800" /></div>
            </div>
            <div class="form-group"><label class="form-label" for="tf-formula">薬剤配合メモ</label>
              <textarea id="tf-formula" class="form-textarea" placeholder="例：根元 7レベル アッシュ30g＋OX3% 45g（1:1.5）／20分放置"></textarea></div>
            <div class="form-group"><label class="form-label" for="tf-notes">所見・次回への申し送り</label>
              <textarea id="tf-notes" class="form-textarea" placeholder="頭皮の状態・ダメージ・次回の提案など"></textarea></div>
            <button type="submit" class="btn btn-primary">施術履歴を登録する</button>
          </form>
        </div>
        <div>
          <div class="card">
            <h2 class="card-title">配合量かんたん計算</h2>
            <p class="card-subtitle">1剤の量と混合比から2剤の量を計算し、配合メモへ挿入できます。</p>
            <div class="form-row calc-row">
              <div class="form-group"><label class="form-label" for="calc-g1">1剤（g）</label>
                <input id="calc-g1" type="number" min="0" step="0.5" class="form-input" value="30" /></div>
              <div class="form-group"><label class="form-label" for="calc-ratio">2剤の比率（1剤を1として）</label>
                <input id="calc-ratio" type="number" min="0" step="0.1" class="form-input" value="1.5" /></div>
            </div>
            <div class="form-row calc-row">
              <div class="form-group"><label class="form-label" for="calc-ox">2剤の濃度（%）</label>
                <select id="calc-ox" class="form-select">${optionsHtml(["1.5", "3", "4.5", "6"], "3")}</select></div>
              <div class="form-group"><label class="form-label" for="calc-min">放置時間（分）</label>
                <input id="calc-min" type="number" min="0" class="form-input" value="20" /></div>
            </div>
            <p class="info-box" id="calc-result"></p>
            <button type="button" class="btn btn-sm" id="btn-insert-calc">計算結果を配合メモへ挿入</button>
          </div>
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">施術履歴</h2>
              <select id="treat-filter" class="form-select filter-select">
                <option value="all">全員の履歴</option>
                ${state.customers.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join("")}
              </select>
            </div>
            <div id="treat-list" class="item-list"></div>
          </div>
        </div>
      </div>
    `
    const tf = document.getElementById("treat-filter")
    tf.value = state.treatFilter
    if (tf.value !== state.treatFilter) {
      state.treatFilter = "all"
      tf.value = "all"
    }
    if (defaultCust) document.getElementById("tf-cust").value = defaultCust
    tf.addEventListener("change", (e) => {
      state.treatFilter = e.target.value
      persistState()
      renderTreatmentList()
    })

    const calc = () => {
      const g1 = Math.max(0, Number(document.getElementById("calc-g1").value) || 0)
      const ratio = Math.max(0, Number(document.getElementById("calc-ratio").value) || 0)
      const ox = document.getElementById("calc-ox").value
      const min = Math.max(0, Number(document.getElementById("calc-min").value) || 0)
      const g2 = Math.round(g1 * ratio * 10) / 10
      const text = `1剤 ${g1}g＋2剤OX${ox}% ${g2}g（1:${ratio}）／合計${Math.round((g1 + g2) * 10) / 10}g／${min}分放置`
      document.getElementById("calc-result").textContent = text
      return text
    }
    ;["calc-g1", "calc-ratio", "calc-ox", "calc-min"].forEach((id) => {
      document.getElementById(id).addEventListener("input", calc)
    })
    calc()
    document.getElementById("btn-insert-calc").addEventListener("click", () => {
      const ta = document.getElementById("tf-formula")
      ta.value = (ta.value ? `${ta.value}\n` : "") + calc()
      showToast("配合メモへ挿入しました")
    })

    document.getElementById("treat-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const customerId = document.getElementById("tf-cust").value
      if (!customerId) {
        showToast("先に顧客カルテを登録してください。")
        return
      }
      state.treatments.unshift({
        id: uid("t"),
        customerId,
        date: document.getElementById("tf-date").value || todayISO(),
        menu: document.getElementById("tf-menu").value,
        stylist: document.getElementById("tf-stylist").value,
        price: Math.max(0, Number(document.getElementById("tf-price").value) || 0),
        formula: document.getElementById("tf-formula").value.trim(),
        notes: document.getElementById("tf-notes").value.trim(),
      })
      state.treatFilter = customerId
      commit("施術履歴を登録しました")
    })
    renderTreatmentList()
  }

  function renderTreatmentList() {
    const box = document.getElementById("treat-list")
    if (!box) return
    const list = state.treatments
      .filter((t) => state.treatFilter === "all" || t.customerId === state.treatFilter)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
    if (!list.length) {
      box.innerHTML = `<div class="empty-state"><h3>履歴がありません</h3><p>左のフォームから施術履歴を登録してください。</p></div>`
      return
    }
    box.innerHTML = list
      .map(
        (t) => `
      <article class="item-card">
        <div class="item-top">
          <div class="item-title-wrap">
            <h3 class="item-title">${escapeHtml(customerName(t.customerId))}</h3>
            <span class="badge badge-candidate">${escapeHtml(t.menu)}</span>
          </div>
          <span class="item-sub">${escapeHtml(t.date)}</span>
        </div>
        <div class="item-meta">
          <span>担当：<strong>${escapeHtml(t.stylist)}</strong></span>
          <span>料金：<strong>${formatYen(t.price)}</strong></span>
        </div>
        ${t.formula ? `<p class="item-note note-formula">🧪 ${escapeHtml(t.formula)}</p>` : ""}
        ${t.notes ? `<p class="item-note">${escapeHtml(t.notes)}</p>` : ""}
        <div class="item-actions">
          <button type="button" class="btn btn-sm" data-act="copy" data-id="${escapeHtml(t.id)}">配合メモをコピー</button>
          <button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="${escapeHtml(t.id)}">削除</button>
        </div>
      </article>`,
      )
      .join("")
    box.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = state.treatments.find((x) => x.id === btn.getAttribute("data-id"))
        if (!t) return
        if (btn.getAttribute("data-act") === "copy") {
          copyToClipboard(
            `【${customerName(t.customerId)}様 ${t.date} ${t.menu}】\n${t.formula || "（配合メモなし）"}`,
            "配合メモをコピーしました",
          )
        } else if (window.confirm("この施術履歴を削除しますか？")) {
          state.treatments = state.treatments.filter((x) => x.id !== t.id)
          commit("施術履歴を削除しました")
        }
      })
    })
  }

  // ===== 画面3：本日の予約＆次回フォロー目安 =====
  function followRows() {
    const today = todayISO()
    return state.customers
      .map((c) => {
        const last = lastVisitOf(c)
        if (!last) return null
        const due = addDays(last, Number(c.cycleDays) || 45)
        return { c, last, due, left: diffDays(today, due) }
      })
      .filter(Boolean)
      .sort((a, b) => a.left - b.left)
  }

  function renderTodayTab() {
    const panel = document.getElementById("tab-today")
    if (!state.resDate) state.resDate = todayISO()
    const follow = followRows()
    const overdue = follow.filter((f) => f.left < 0).length
    const soon = follow.filter((f) => f.left >= 0 && f.left <= 14).length
    panel.innerHTML = `
      <div class="kpi-grid" id="res-kpi"></div>
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">本日の予約</h2>
              <p class="card-subtitle" id="res-date-label"></p></div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-res">＋ 予約を追加</button>
          </div>
          <div class="form-group"><label class="form-label" for="res-date">表示する日付</label>
            <input id="res-date" type="date" class="form-input" value="${escapeHtml(state.resDate)}" /></div>
          <div id="res-list" class="item-list"></div>
        </div>
        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">次回来店のフォロー目安</h2>
              <p class="card-subtitle">超過 ${overdue}名／14日以内 ${soon}名（最終来店＋来店サイクルで算出）</p></div>
            <select id="follow-filter" class="form-select filter-select">
              ${optionsHtml(
                [
                  { value: "all", label: "全員" },
                  { value: "overdue", label: "超過のみ" },
                  { value: "soon", label: "14日以内" },
                ],
                state.followFilter,
              )}
            </select>
          </div>
          <div id="follow-list" class="item-list"></div>
        </div>
      </div>
    `
    document.getElementById("res-date").addEventListener("change", (e) => {
      state.resDate = e.target.value || todayISO()
      persistState()
      renderReservationList()
    })
    document.getElementById("btn-add-res").addEventListener("click", openReservationModal)
    document.getElementById("follow-filter").addEventListener("change", (e) => {
      state.followFilter = e.target.value
      persistState()
      renderFollowList()
    })
    renderReservationList()
    renderFollowList()
  }

  function renderReservationList() {
    const box = document.getElementById("res-list")
    if (!box) return
    const date = state.resDate
    document.getElementById("res-date-label").textContent = formatDateJa(date)
    const list = state.reservations
      .filter((r) => r.date === date)
      .sort((a, b) => (a.time < b.time ? -1 : 1))
    const done = list.filter((r) => r.status === "来店済").length
    const wait = list.filter((r) => r.status === "予約済").length
    const cancel = list.filter((r) => r.status === "キャンセル").length
    document.getElementById("res-kpi").innerHTML = `
      <div class="kpi-card"><div class="kpi-label">予約合計</div><div class="kpi-value primary">${list.length}件</div></div>
      <div class="kpi-card"><div class="kpi-label">来店済</div><div class="kpi-value success">${done}件</div></div>
      <div class="kpi-card"><div class="kpi-label">これから来店</div><div class="kpi-value accent">${wait}件</div></div>
      <div class="kpi-card"><div class="kpi-label">キャンセル</div><div class="kpi-value danger">${cancel}件</div></div>
    `
    if (!list.length) {
      box.innerHTML = `<div class="empty-state"><h3>この日の予約はありません</h3><p>「＋ 予約を追加」から登録できます。</p></div>`
      return
    }
    box.innerHTML = list
      .map((r) => {
        const cls =
          r.status === "来店済"
            ? "badge-done"
            : r.status === "キャンセル"
              ? "badge-danger"
              : "badge-candidate"
        const c = state.customers.find((x) => x.id === r.customerId)
        return `
        <article class="item-card">
          <div class="item-top">
            <div class="item-title-wrap">
              <span class="time-chip">${escapeHtml(r.time)}</span>
              <h3 class="item-title">${escapeHtml(customerName(r.customerId))}</h3>
              <span class="badge ${cls}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          <div class="item-meta">
            <span>メニュー：<strong>${escapeHtml(r.menu)}</strong></span>
            <span>担当：<strong>${escapeHtml(r.stylist)}</strong></span>
          </div>
          ${c && c.allergy ? `<p class="item-note note-danger">⚠ ${escapeHtml(c.allergy)}</p>` : ""}
          ${r.notes ? `<p class="item-note">${escapeHtml(r.notes)}</p>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm" data-act="visit" data-id="${escapeHtml(r.id)}">来店済にする</button>
            <button type="button" class="btn btn-sm" data-act="cancel" data-id="${escapeHtml(r.id)}">キャンセル</button>
            <button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="${escapeHtml(r.id)}">削除</button>
          </div>
        </article>`
      })
      .join("")
    box.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id")
        const act = btn.getAttribute("data-act")
        const r = state.reservations.find((x) => x.id === id)
        if (!r) return
        if (act === "del") {
          if (!window.confirm("この予約を削除しますか？")) return
          state.reservations = state.reservations.filter((x) => x.id !== id)
          commit("予約を削除しました")
          return
        }
        r.status = act === "visit" ? "来店済" : "キャンセル"
        commit(act === "visit" ? "来店済に更新しました" : "キャンセルに更新しました")
      })
    })
  }

  function renderFollowList() {
    const box = document.getElementById("follow-list")
    if (!box) return
    let rows = followRows()
    if (state.followFilter === "overdue") rows = rows.filter((f) => f.left < 0)
    if (state.followFilter === "soon") rows = rows.filter((f) => f.left >= 0 && f.left <= 14)
    if (!rows.length) {
      box.innerHTML = `<div class="empty-state"><h3>該当のお客様はいません</h3><p>施術履歴を登録すると、次回来店の目安が自動計算されます。</p></div>`
      return
    }
    box.innerHTML = rows
      .map((f) => {
        const label =
          f.left < 0 ? `${Math.abs(f.left)}日超過` : f.left === 0 ? "本日が目安" : `あと${f.left}日`
        const cls = f.left < 0 ? "badge-danger" : f.left <= 7 ? "badge-keep" : "badge-done"
        return `
        <article class="item-card">
          <div class="item-top">
            <div class="item-title-wrap">
              <h3 class="item-title">${escapeHtml(f.c.name)}</h3>
              <span class="badge ${cls}">${escapeHtml(label)}</span>
            </div>
          </div>
          <div class="item-meta">
            <span>最終来店：<strong>${escapeHtml(f.last)}</strong></span>
            <span>目安日：<strong>${escapeHtml(f.due)}</strong>（${Number(f.c.cycleDays)}日サイクル）</span>
          </div>
          <div class="item-actions">
            <button type="button" class="btn btn-sm" data-id="${escapeHtml(f.c.id)}">フォロー文をコピー</button>
          </div>
        </article>`
      })
      .join("")
    box.querySelectorAll("button[data-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = rows.find((x) => x.c.id === btn.getAttribute("data-id"))
        if (!f) return
        const text = `${f.c.name}様\nいつもありがとうございます。担当の${f.c.stylist}です。\n前回のご来店（${f.last}）から${diffDays(f.last, todayISO())}日がたちました。${f.c.mainMenu}のタイミングが近づいていますので、ご都合のよい日があればご予約をお待ちしております。\n${f.due}頃がおすすめです。`
        copyToClipboard(text, "フォロー文をコピーしました")
      })
    })
  }

  function openReservationModal() {
    if (!state.customers.length) {
      showToast("先に顧客カルテを登録してください。")
      return
    }
    openModal({
      title: "予約を追加",
      submitLabel: "追加する",
      bodyHtml: `
        <div class="form-group"><label class="form-label" for="m-cust">顧客 *</label>
          <select id="m-cust" class="form-select">${state.customers.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join("")}</select></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-date">日付</label>
            <input id="m-date" type="date" class="form-input" value="${escapeHtml(state.resDate)}" /></div>
          <div class="form-group"><label class="form-label" for="m-time">時刻</label>
            <input id="m-time" type="time" class="form-input" value="10:00" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-menu">メニュー</label>
            <select id="m-menu" class="form-select">${optionsHtml(MENUS, "カット")}</select></div>
          <div class="form-group"><label class="form-label" for="m-stylist">担当</label>
            <select id="m-stylist" class="form-select">${optionsHtml(STYLISTS, STYLISTS[0])}</select></div>
        </div>
        <div class="form-group"><label class="form-label" for="m-notes">メモ</label>
          <textarea id="m-notes" class="form-textarea"></textarea></div>
      `,
      onSubmit: (v) => {
        state.reservations.push({
          id: uid("r"),
          date: v("m-date") || todayISO(),
          time: v("m-time") || "10:00",
          customerId: v("m-cust"),
          menu: v("m-menu"),
          stylist: v("m-stylist"),
          status: "予約済",
          notes: v("m-notes"),
        })
        state.resDate = v("m-date") || todayISO()
        commit("予約を追加しました")
      },
    })
  }

  const TAB_FUNCS = [renderCustomersTab, renderTreatmentsTab, renderTodayTab]

  const CSV_SETS = [
    {
      key: "customers",
      label: "顧客カルテCSV",
      headers: [
        "ID",
        "お名前",
        "ふりがな",
        "電話番号",
        "誕生日",
        "区分",
        "主なメニュー",
        "担当",
        "来店サイクル日数",
        "最終来店日",
        "アレルギー・注意",
        "カルテメモ",
      ],
      rows: () =>
        state.customers.map((c) => [
          c.id,
          c.name,
          c.kana,
          c.phone,
          c.birthday,
          c.rank,
          c.mainMenu,
          c.stylist,
          c.cycleDays,
          lastVisitOf(c),
          c.allergy,
          c.memo,
        ]),
    },
    {
      key: "treatments",
      label: "施術履歴CSV",
      headers: ["ID", "顧客名", "施術日", "メニュー", "担当", "料金", "薬剤配合メモ", "所見"],
      rows: () =>
        state.treatments.map((t) => [
          t.id,
          customerName(t.customerId),
          t.date,
          t.menu,
          t.stylist,
          t.price,
          t.formula,
          t.notes,
        ]),
    },
    {
      key: "reservations",
      label: "予約CSV",
      headers: ["ID", "日付", "時刻", "顧客名", "メニュー", "担当", "状態", "メモ"],
      rows: () =>
        state.reservations.map((r) => [
          r.id,
          r.date,
          r.time,
          customerName(r.customerId),
          r.menu,
          r.stylist,
          r.status,
          r.notes,
        ]),
    },
  ]

  // ===== 共通基盤（保存・フォルダ連携・CSV・JSON・データ管理） =====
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
      return normalizeState(JSON.parse(raw))
    } catch {
      return createDefaultState()
    }
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function toISO(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  }

  function todayISO() {
    return toISO(new Date())
  }

  function addDays(iso, n) {
    const d = new Date(`${iso}T00:00:00`)
    d.setDate(d.getDate() + n)
    return toISO(d)
  }

  function diffDays(fromIso, toIso) {
    const a = new Date(`${fromIso}T00:00:00`)
    const b = new Date(`${toIso}T00:00:00`)
    return Math.round((b - a) / 86400000)
  }

  function nowHHMM() {
    const d = new Date()
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }

  function currentMonth() {
    return todayISO().slice(0, 7)
  }

  function weekdayJa(iso) {
    return ["日", "月", "火", "水", "木", "金", "土"][new Date(`${iso}T00:00:00`).getDay()]
  }

  function formatDateJa(iso) {
    if (!iso) return "-"
    const [y, m, d] = iso.split("-")
    return `${y}年${Number(m)}月${Number(d)}日（${weekdayJa(iso)}）`
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  function formatYen(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("ja-JP")}円`
  }

  function optionsHtml(items, selected) {
    return items
      .map((it) => {
        const value = typeof it === "string" ? it : it.value
        const label = typeof it === "string" ? it : it.label
        return `<option value="${escapeHtml(value)}" ${String(value) === String(selected) ? "selected" : ""}>${escapeHtml(label)}</option>`
      })
      .join("")
  }

  // ---- IndexedDB（フォルダハンドル保持） ----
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
          if (isValidBackup(parsed)) {
            state = normalizeState(parsed)
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
            } catch {
              // 保存容量超過は無視
            }
            renderAll()
          }
        } catch {
          // まだ保存ファイルが無い場合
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

  // ---- トースト・コピー・ダウンロード ----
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
      showToast(message || "クリップボードへコピーしました")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand("copy")
        showToast(message || "クリップボードへコピーしました")
      } catch {
        showToast("コピーに失敗しました。手動で選択してください。")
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

  function buildCsv(headers, rows) {
    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`
    return "﻿" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n")
  }

  function stampNow() {
    return todayISO().replace(/-/g, "")
  }

  // ---- 確認付きモーダル ----
  function closeModal() {
    const root = document.getElementById("modal-root")
    root.classList.add("hidden")
    root.innerHTML = ""
    root.onclick = null
  }

  function openModal(opts) {
    const root = document.getElementById("modal-root")
    root.classList.remove("hidden")
    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(opts.title)}</h3>
          <button type="button" class="modal-close" id="modal-close-btn" aria-label="閉じる">×</button>
        </div>
        <form id="modal-form">
          ${opts.bodyHtml}
          <div class="btn-row btn-row-end">
            <button type="button" class="btn" id="modal-cancel-btn">キャンセル</button>
            <button type="submit" class="btn btn-primary">${escapeHtml(opts.submitLabel || "保存する")}</button>
          </div>
        </form>
      </div>
    `
    document.getElementById("modal-close-btn").addEventListener("click", closeModal)
    document.getElementById("modal-cancel-btn").addEventListener("click", closeModal)
    root.onclick = (e) => {
      if (e.target === root) closeModal()
    }
    document.getElementById("modal-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const v = (id) => {
        const el = document.getElementById(id)
        return el ? el.value.trim() : ""
      }
      const ok = opts.onSubmit(v)
      if (ok !== false) closeModal()
    })
  }

  function commit(message) {
    persistState()
    renderTab(state.activeTab)
    if (message) showToast(message)
  }

  // ---- フォルダ連携 ----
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
      if (state.activeTab === "data") renderDataTab()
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
        if (state.activeTab === "data") renderDataTab()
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
    if (state.activeTab === "data") renderDataTab()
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

    let statusText = "保存先：ブラウザ内（localStorage・自動保存）"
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
                  : `<button type="button" class="btn btn-sm btn-primary" id="btn-connect-folder">PCフォルダ保存を設定</button>`
              : `<span class="form-hint">※フォルダ保存はChrome/Edge対応</span>`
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

  // ---- データ管理タブ（共通） ----
  function renderDataTab() {
    const panel = document.getElementById("tab-data")
    const csvButtons = CSV_SETS.map(
      (set, i) =>
        `<button type="button" class="btn btn-accent btn-sm" data-csv-index="${i}">${escapeHtml(set.label)}（${set.rows().length}件）</button>`,
    ).join("")

    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <h2 class="card-title">1. PCフォルダ保存（File System Access API）</h2>
          <p class="card-subtitle">
            Chrome / Edge では、PC内のフォルダを選ぶと <code>${SAVE_FILENAME}</code> へ変更のたびに自動保存できます。非対応ブラウザでは自動的にブラウザ内保存（localStorage）が使われます。
          </p>
          <div class="btn-row card-actions">
            ${
              fsSupported
                ? `
              <button type="button" class="btn btn-primary btn-sm" id="data-connect-folder">保存フォルダを選ぶ</button>
              ${folderNeedsReconnect ? `<button type="button" class="btn btn-warning btn-sm" id="data-reconnect-folder">フォルダを再接続</button>` : ""}
              ${folderConnected ? `<button type="button" class="btn btn-sm" id="data-save-now">今すぐ保存</button>` : ""}
              ${folderConnected || folderNeedsReconnect ? `<button type="button" class="btn btn-sm" id="data-disconnect-folder">連携を解除</button>` : ""}
            `
                : `<span class="form-hint">現在のブラウザはフォルダ保存に非対応です。下のJSONバックアップをご利用ください。</span>`
            }
          </div>
        </div>

        <div class="card">
          <h2 class="card-title">2. CSV出力（UTF-8 BOM付）</h2>
          <p class="card-subtitle">
            Excelで文字化けしにくいUTF-8（BOM付き）CSVとして書き出します。
          </p>
          <div class="btn-row card-actions">${csvButtons}</div>
        </div>

        <div class="card">
          <h2 class="card-title">3. JSONバックアップ保存・復元</h2>
          <p class="card-subtitle">${escapeHtml(JSON_DESCRIPTION)}</p>
          <div class="btn-row card-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSONを保存</button>
            <label class="btn btn-sm" for="input-import-json">JSONから復元</label>
            <input type="file" id="input-import-json" accept=".json,application/json" class="hidden" />
          </div>
        </div>

        <div class="card card-danger">
          <h2 class="card-title danger-title">4. サンプル復元・全データ初期化</h2>
          <p class="card-subtitle">
            サンプルデータ（各6件）を復元するか、全データを0件に初期化します（実行前に確認ダイアログが表示されます）。
          </p>
          <div class="btn-row card-actions">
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

    panel.querySelectorAll("[data-csv-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const set = CSV_SETS[Number(btn.getAttribute("data-csv-index"))]
        downloadFile(
          `${FILE_PREFIX}-${set.key}-${stampNow()}.csv`,
          buildCsv(set.headers, set.rows()),
          "text/csv;charset=utf-8",
        )
        showToast(`${set.label}のCSVをダウンロードしました`)
      })
    })

    document.getElementById("btn-export-json").addEventListener("click", () => {
      downloadFile(
        `${FILE_PREFIX}-backup-${stampNow()}.json`,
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
        if (!isValidBackup(parsed)) {
          showToast("有効なバックアップJSONではありません。")
          e.target.value = ""
          return
        }
        if (!window.confirm("現在のデータをバックアップの内容で置き換えて復元しますか？")) {
          e.target.value = ""
          return
        }
        state = normalizeState(parsed)
        state.activeTab = "data"
        await persistState()
        renderAll()
        showToast("JSONからデータを復元しました")
      } catch {
        showToast("JSONの読み込みに失敗しました。")
      }
      e.target.value = ""
    })

    document.getElementById("btn-restore-sample").addEventListener("click", () => {
      if (!window.confirm("現在のデータをサンプルデータ（各6件）で上書き復元しますか？")) return
      state = createDefaultState()
      state.activeTab = "data"
      persistState()
      renderAll()
      showToast("サンプルデータを復元しました")
    })

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (!window.confirm("登録済みの全データを0件に初期化しますか？この操作は元に戻せません。")) {
        return
      }
      state = createDefaultState()
      clearAllData(state)
      state.activeTab = "data"
      persistState()
      renderAll()
      showToast("全データを0件に初期化しました")
    })
  }

  // ---- タブ制御 ----
  const TAB_RENDERERS = {
    [TAB_IDS[0]]: () => TAB_FUNCS[0](),
    [TAB_IDS[1]]: () => TAB_FUNCS[1](),
    [TAB_IDS[2]]: () => TAB_FUNCS[2](),
    data: () => renderDataTab(),
  }

  function renderTab(tabName) {
    const fn = TAB_RENDERERS[tabName]
    if (fn) fn()
  }

  function applyTabVisibility() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab)
    })
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`)
    })
  }

  function switchTab(tabName) {
    if (!TAB_RENDERERS[tabName]) return
    state.activeTab = tabName
    applyTabVisibility()
    renderTab(tabName)
    persistState()
  }

  function renderAll() {
    renderStorageBar()
    Object.keys(TAB_RENDERERS).forEach(renderTab)
    if (!TAB_RENDERERS[state.activeTab]) state.activeTab = TAB_IDS[0]
    applyTabVisibility()
  }

  document.getElementById("main-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn")
    if (!btn) return
    switchTab(btn.getAttribute("data-tab"))
  })

  renderAll()
  initFolderHandle()
})()
