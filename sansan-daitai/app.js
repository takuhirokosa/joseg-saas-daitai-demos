const STORAGE_KEY = "joseg_sansan_daitai_v1"

const SAMPLE_DATA = {
  tags: ["決裁者・役員", "展示会リード", "既存取引先", "協業パートナー", "士業・紹介"],
  holders: ["高田 誠一", "佐藤 翔太", "鈴木 彩香"],
  contacts: [
    {
      id: "s1",
      company: "株式会社ファーストトレード",
      name: "伊藤 誠",
      department: "代表取締役",
      tag: "決裁者・役員",
      email: "m.ito@first-trade.example.jp",
      phone: "03-5555-1201",
      holder: "高田 誠一",
      exchangeDate: "2026-11-29",
      followStatus: "未連絡",
      optin: "可",
      memo: "東京DX展示会ブースにて名刺交換。月15万円のSaaS削減に関心あり。来週お礼メール送付予定",
    },
    {
      id: "s2",
      company: "株式会社あおぞら工務店",
      name: "渡辺 浩二",
      department: "常務取締役",
      tag: "既存取引先",
      email: "k.watanabe@aozora-koumuten.example.jp",
      phone: "045-321-8890",
      holder: "高田 誠一",
      exchangeDate: "2026-09-14",
      followStatus: "商談化",
      optin: "可",
      memo: "現場工程管理アプリ導入中。来年1月に協力業者向け追加案件の相談あり",
    },
    {
      id: "s3",
      company: "みどり歯科クリニック",
      name: "小林 恵理",
      department: "院長",
      tag: "決裁者・役員",
      email: "kobayashi@midori-dental.example.jp",
      phone: "06-6123-4567",
      holder: "鈴木 彩香",
      exchangeDate: "2026-11-12",
      followStatus: "お礼済",
      optin: "可",
      memo: "歯科経営勉強会にて紹介。予約リマインド自動化に興味",
    },
    {
      id: "s4",
      company: "さくら税理士法人",
      name: "木村 隆志",
      department: "代表社員・税理士",
      tag: "士業・紹介",
      email: "kimura@sakura-tax.example.jp",
      phone: "03-6789-3344",
      holder: "佐藤 翔太",
      exchangeDate: "2026-10-20",
      followStatus: "商談化",
      optin: "可",
      memo: "顧問先の中小企業向けDX支援で協業検討中",
    },
    {
      id: "s5",
      company: "株式会社サンライズ食品",
      name: "森田 健一",
      department: "業務管理部 課長",
      tag: "展示会リード",
      email: "morita@sunrise-foods.example.jp",
      phone: "052-777-2233",
      holder: "佐藤 翔太",
      exchangeDate: "2026-12-01",
      followStatus: "未連絡",
      optin: "不可",
      memo: "受発注CSV変換についてヒアリング希望。メルマガ配信は不要とのこと",
    },
  ],
}

let state = loadState()

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return structuredClone(SAMPLE_DATA)
}

function saveState(msg) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  const pill = document.getElementById("saveStatus")
  if (pill)
    pill.textContent = `保存済 (${new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })})`
  if (msg) showToast(msg)
}

function showToast(msg) {
  const el = document.getElementById("toast")
  el.textContent = msg
  el.classList.add("show")
  setTimeout(() => el.classList.remove("show"), 2400)
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const active = b.dataset.tab === tabId
    b.classList.toggle("active", active)
    b.setAttribute("aria-selected", active ? "true" : "false")
  })
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === tabId)
  })
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function renderAll() {
  renderSelects()
  renderKpis()
  renderList()
  renderMasters()
}

function renderSelects() {
  const tf = document.getElementById("tagFilter")
  const prevT = tf.value
  tf.innerHTML =
    `<option value="ALL">すべて</option>` +
    state.tags.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("")
  if (state.tags.includes(prevT)) tf.value = prevT

  const hf = document.getElementById("holderFilter")
  const prevH = hf.value
  hf.innerHTML =
    `<option value="ALL">すべて</option>` +
    state.holders.map((h) => `<option value="${escapeHtml(h)}">${escapeHtml(h)}</option>`).join("")
  if (state.holders.includes(prevH)) hf.value = prevH

  document.getElementById("tagSelect").innerHTML = state.tags
    .map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
    .join("")
  document.getElementById("holderSelect").innerHTML = state.holders
    .map((h) => `<option value="${escapeHtml(h)}">${escapeHtml(h)}</option>`)
    .join("")
}

function renderKpis() {
  const companies = new Set(state.contacts.map((c) => c.company)).size
  const decision = state.contacts.filter(
    (c) => c.tag === "決裁者・役員" || /代表|社長|取締役|院長/.test(c.department || ""),
  ).length
  const optin = state.contacts.filter((c) => c.optin === "可").length
  const follow = state.contacts.filter((c) => c.followStatus === "未連絡").length

  document.getElementById("kpiCards").textContent = `${state.contacts.length}枚`
  document.getElementById("kpiCompanies").textContent = `${companies}社`
  document.getElementById("kpiDecision").textContent = `${decision}名`
  document.getElementById("kpiOptin").textContent = `${optin}名`
  document.getElementById("kpiFollow").textContent = `${follow}名`
}

function renderList() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase()
  const tg = document.getElementById("tagFilter").value
  const hd = document.getElementById("holderFilter").value

  const filtered = state.contacts.filter((c) => {
    if (tg !== "ALL" && c.tag !== tg) return false
    if (hd !== "ALL" && c.holder !== hd) return false
    if (q) {
      const hay =
        `${c.company} ${c.name} ${c.department} ${c.email} ${c.phone} ${c.memo}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const container = document.getElementById("contactList")
  if (filtered.length === 0) {
    container.innerHTML = `<p class="muted-text">条件に一致する名刺データがありません。</p>`
    return
  }

  container.innerHTML = filtered
    .map(
      (c) => `
      <article class="contact-item">
        <div class="contact-top">
          <div class="contact-meta">
            <span class="tag-badge">${escapeHtml(c.tag)}</span>
            <span class="follow-badge follow-${escapeHtml(c.followStatus)}">${escapeHtml(c.followStatus)}</span>
            <span style="font-size:0.74rem;color:var(--text-muted);">案内:${escapeHtml(c.optin)}</span>
          </div>
          <span style="font-size:0.78rem;color:var(--text-muted);">交換日：${escapeHtml(c.exchangeDate)}</span>
        </div>
        <h3 class="contact-name">${escapeHtml(c.company)} ／ ${escapeHtml(c.name)} <span style="font-size:0.82rem;font-weight:500;color:var(--text-muted);">${escapeHtml(c.department)}</span></h3>
        <div class="contact-sub">
          ${c.email ? `<span>Email：${escapeHtml(c.email)}</span>` : ""}
          ${c.phone ? `<span>TEL：${escapeHtml(c.phone)}</span>` : ""}
          <span>所有者：${escapeHtml(c.holder)}</span>
        </div>
        ${c.memo ? `<div style="font-size:0.8rem;color:var(--text-muted);">メモ：${escapeHtml(c.memo)}</div>` : ""}
        <div class="contact-actions">
          ${c.followStatus === "未連絡" ? `<button type="button" class="btn btn-primary btn-sm" data-follow="${c.id}">お礼済にする</button>` : ""}
          <button type="button" class="btn btn-outline btn-sm" data-edit="${c.id}">編集</button>
          <button type="button" class="btn btn-ghost btn-sm" data-del="${c.id}">削除</button>
        </div>
      </article>
    `,
    )
    .join("")
}

function renderMasters() {
  document.getElementById("tagList").innerHTML = state.tags
    .map(
      (t) => `
      <div class="master-item">
        <strong>${escapeHtml(t)}</strong>
        <button type="button" class="btn btn-ghost btn-sm" data-del-tag="${escapeHtml(t)}">削除</button>
      </div>
    `,
    )
    .join("")

  document.getElementById("holderList").innerHTML = state.holders
    .map(
      (h) => `
      <div class="master-item">
        <strong>${escapeHtml(h)}</strong>
        <button type="button" class="btn btn-ghost btn-sm" data-del-holder="${escapeHtml(h)}">削除</button>
      </div>
    `,
    )
    .join("")
}

function resetForm() {
  document.getElementById("contactForm").reset()
  document.getElementById("editId").value = ""
  document.getElementById("formHeading").textContent = "名刺・取引先コンタクトの新規登録"
  document.getElementById("cancelEditBtn").classList.add("hidden")
  document.getElementById("exchangeDate").value = new Date().toISOString().slice(0, 10)
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab))
})

document.getElementById("quickNewBtn").addEventListener("click", () => {
  resetForm()
  switchTab("tab2")
})

document.getElementById("searchInput").addEventListener("input", renderList)
document.getElementById("tagFilter").addEventListener("change", renderList)
document.getElementById("holderFilter").addEventListener("change", renderList)

document.getElementById("contactList").addEventListener("click", (e) => {
  const fl = e.target.closest("[data-follow]")
  if (fl) {
    const item = state.contacts.find((c) => c.id === fl.dataset.follow)
    if (item) {
      item.followStatus = "お礼済"
      saveState("フォロー状況を「お礼済」に更新しました")
      renderAll()
    }
    return
  }
  const ed = e.target.closest("[data-edit]")
  if (ed) {
    const item = state.contacts.find((c) => c.id === ed.dataset.edit)
    if (item) {
      document.getElementById("editId").value = item.id
      document.getElementById("companyName").value = item.company
      document.getElementById("personName").value = item.name
      document.getElementById("department").value = item.department || ""
      document.getElementById("tagSelect").value = item.tag
      document.getElementById("email").value = item.email || ""
      document.getElementById("phone").value = item.phone || ""
      document.getElementById("holderSelect").value = item.holder
      document.getElementById("exchangeDate").value = item.exchangeDate
      document.getElementById("followStatus").value = item.followStatus
      document.getElementById("optinSelect").value = item.optin
      document.getElementById("contactMemo").value = item.memo || ""
      document.getElementById("formHeading").textContent = `名刺を編集：${item.name}`
      document.getElementById("cancelEditBtn").classList.remove("hidden")
      switchTab("tab2")
    }
    return
  }
  const del = e.target.closest("[data-del]")
  if (del) {
    state.contacts = state.contacts.filter((c) => c.id !== del.dataset.del)
    saveState("名刺データを削除しました")
    renderAll()
  }
})

document.getElementById("contactForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = document.getElementById("editId").value || `s_${Date.now()}`
  const payload = {
    id,
    company: document.getElementById("companyName").value.trim(),
    name: document.getElementById("personName").value.trim(),
    department: document.getElementById("department").value.trim(),
    tag: document.getElementById("tagSelect").value,
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    holder: document.getElementById("holderSelect").value,
    exchangeDate: document.getElementById("exchangeDate").value,
    followStatus: document.getElementById("followStatus").value,
    optin: document.getElementById("optinSelect").value,
    memo: document.getElementById("contactMemo").value.trim(),
  }
  const idx = state.contacts.findIndex((c) => c.id === id)
  if (idx >= 0) {
    state.contacts[idx] = payload
    saveState("名刺データを更新しました")
  } else {
    state.contacts.unshift(payload)
    saveState("新しい名刺を登録しました")
  }
  resetForm()
  renderAll()
  switchTab("tab1")
})

document.getElementById("resetFormBtn").addEventListener("click", resetForm)
document.getElementById("cancelEditBtn").addEventListener("click", () => {
  resetForm()
  switchTab("tab1")
})

document.getElementById("tagForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const name = document.getElementById("newTagName").value.trim()
  if (name && !state.tags.includes(name)) {
    state.tags.push(name)
    document.getElementById("tagForm").reset()
    saveState("タグを追加しました")
    renderAll()
  }
})

document.getElementById("tagList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-tag]")
  if (!btn) return
  state.tags = state.tags.filter((t) => t !== btn.dataset.delTag)
  saveState("タグを削除しました")
  renderAll()
})

document.getElementById("holderForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const name = document.getElementById("newHolderName").value.trim()
  if (name && !state.holders.includes(name)) {
    state.holders.push(name)
    document.getElementById("holderForm").reset()
    saveState("自社メンバーを追加しました")
    renderAll()
  }
})

document.getElementById("holderList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-holder]")
  if (!btn) return
  state.holders = state.holders.filter((h) => h !== btn.dataset.delHolder)
  saveState("自社メンバーを削除しました")
  renderAll()
})

document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const header = [
    "会社名",
    "氏名",
    "部署・役職",
    "タグ",
    "メール",
    "電話",
    "所有者",
    "名刺交換日",
    "フォロー状況",
    "案内配信",
    "メモ",
  ]
  const rows = state.contacts.map((c) => [
    c.company,
    c.name,
    c.department,
    c.tag,
    c.email,
    c.phone,
    c.holder,
    c.exchangeDate,
    c.followStatus,
    c.optin,
    c.memo,
  ])
  const csv = [header, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n")
  downloadBlob(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    "sansan-daitai-contacts.csv",
  )
  showToast("CSVをダウンロードしました")
})

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  downloadBlob(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    "sansan-daitai-backup.json",
  )
  showToast("JSONバックアップを書き出しました")
})

document.getElementById("importJsonInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const parsed = JSON.parse(await file.text())
    if (Array.isArray(parsed.contacts)) {
      state = parsed
      saveState("JSONからデータを復元しました")
      renderAll()
    }
  } catch {
    showToast("JSONの読み込みに失敗しました")
  }
  e.target.value = ""
})

document.getElementById("resetSampleBtn").addEventListener("click", () => {
  state = structuredClone(SAMPLE_DATA)
  saveState("初期サンプルデータへリセットしました")
  renderAll()
})

function downloadBlob(blob, filename) {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

resetForm()
renderAll()
