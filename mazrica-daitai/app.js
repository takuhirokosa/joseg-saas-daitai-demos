const STORAGE_KEY = "joseg_mazrica_daitai_v1"

const SAMPLE_DATA = {
  owners: ["佐藤 翔太", "鈴木 彩香", "高橋 大輔"],
  stages: ["初回接触", "ヒアリング", "提案・見積", "稟議・最終調整", "受注", "失注"],
  deals: [
    {
      id: "m1",
      company: "株式会社ミライ製作所",
      name: "生産計画・納期管理アプリ自社構築",
      stage: "稟議・最終調整",
      owner: "佐藤 翔太",
      probability: 80,
      amount: 680000,
      closeDate: "2026-12-18",
      lastContact: "2026-12-01",
      nextAction: "12/8に役員稟議の最終確認コールを実施",
      memo: "kintone月額からの乗り換え検討。現場リーダーは賛成済",
    },
    {
      id: "m2",
      company: "あおぞら整骨院グループ",
      name: "複数店舗シフト＆回数券管理ボード導入",
      stage: "提案・見積",
      owner: "鈴木 彩香",
      probability: 50,
      amount: 420000,
      closeDate: "2026-12-25",
      lastContact: "2026-11-18",
      nextAction: "見積提示から14日経過。院長へフォロー電話とデモ再送",
      memo: "放置リスク案件。3店舗展開で現場スタッフ12名利用予定",
    },
    {
      id: "m3",
      company: "合同会社ネクスト物流",
      name: "配車日報・ドライバー点呼アプリ",
      stage: "ヒアリング",
      owner: "高橋 大輔",
      probability: 30,
      amount: 540000,
      closeDate: "2027-01-20",
      lastContact: "2026-11-30",
      nextAction: "12/10に現行Excel日報のサンプルを受領し試作画面を作成",
      memo: "スマホ375pxでの片手入力を最重視",
    },
    {
      id: "m4",
      company: "株式会社サンライズ食品",
      name: "卸先別・受発注CSV自動変換システム",
      stage: "受注",
      owner: "佐藤 翔太",
      probability: 100,
      amount: 350000,
      closeDate: "2026-11-28",
      lastContact: "2026-11-29",
      nextAction: "キックオフMTG完了。12/15初版納品予定",
      memo: "契約書締結・着手金入金確認済",
    },
    {
      id: "m5",
      company: "さくら不動産販売株式会社",
      name: "反響顧客フォロー＆内見日程ボード",
      stage: "初回接触",
      owner: "鈴木 彩香",
      probability: 10,
      amount: 480000,
      closeDate: "2027-02-10",
      lastContact: "2026-12-02",
      nextAction: "12/9 14:00 オンライン初回ヒアリング",
      memo: "ブログ記事からの問い合わせ。営業4名体制",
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

function yen(n) {
  return `¥${Number(n || 0).toLocaleString("ja-JP")}`
}

function daysSince(dateStr) {
  if (!dateStr) return 0
  const d = new Date(dateStr + "T00:00:00")
  const now = new Date()
  return Math.floor((now - d) / (1000 * 60 * 60 * 24))
}

function isStale(deal) {
  if (deal.stage === "受注" || deal.stage === "失注") return false
  return daysSince(deal.lastContact) >= 10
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
  const sf = document.getElementById("stageFilter")
  const prevS = sf.value
  sf.innerHTML =
    `<option value="ALL">すべて</option>` +
    state.stages.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("")
  if (state.stages.includes(prevS)) sf.value = prevS

  const of = document.getElementById("ownerFilter")
  const prevO = of.value
  of.innerHTML =
    `<option value="ALL">すべて</option>` +
    state.owners.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")
  if (state.owners.includes(prevO)) of.value = prevO

  document.getElementById("stageSelect").innerHTML = state.stages
    .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
    .join("")
  document.getElementById("ownerSelect").innerHTML = state.owners
    .map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`)
    .join("")
}

function renderKpis() {
  let total = 0,
    totalCnt = 0
  let weighted = 0
  let won = 0,
    wonCnt = 0
  let staleCnt = 0

  for (const d of state.deals) {
    const amt = Number(d.amount) || 0
    if (d.stage === "受注") {
      won += amt
      wonCnt++
    } else if (d.stage !== "失注") {
      total += amt
      totalCnt++
      weighted += Math.round((amt * (Number(d.probability) || 0)) / 100)
      if (isStale(d)) staleCnt++
    }
  }

  document.getElementById("kpiTotal").textContent = yen(total)
  document.getElementById("kpiTotalCount").textContent = `${totalCnt}件`
  document.getElementById("kpiWeighted").textContent = yen(weighted)
  document.getElementById("kpiWon").textContent = yen(won)
  document.getElementById("kpiWonCount").textContent = `${wonCnt}件`
  document.getElementById("kpiStale").textContent = `${staleCnt}件`
}

function renderList() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase()
  const st = document.getElementById("stageFilter").value
  const ow = document.getElementById("ownerFilter").value

  const filtered = state.deals.filter((d) => {
    if (st !== "ALL" && d.stage !== st) return false
    if (ow !== "ALL" && d.owner !== ow) return false
    if (q) {
      const hay = `${d.company} ${d.name} ${d.owner} ${d.nextAction} ${d.memo}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const container = document.getElementById("dealList")
  if (filtered.length === 0) {
    container.innerHTML = `<p class="muted-text">条件に一致する案件がありません。</p>`
    return
  }

  container.innerHTML = filtered
    .map((d) => {
      const stale = isStale(d)
      const days = daysSince(d.lastContact)
      const idx = state.stages.indexOf(d.stage)
      const nextStage = idx >= 0 && idx < state.stages.length - 2 ? state.stages[idx + 1] : null
      return `
        <article class="deal-item ${stale ? "stale" : ""}">
          <div class="deal-top">
            <div class="deal-meta-left">
              <span class="stage-badge stage-${escapeHtml(d.stage)}">${escapeHtml(d.stage)}</span>
              <span class="prob-pill">確度 ${d.probability}%</span>
              ${stale ? `<span class="stale-badge">放置 ${days}日</span>` : ""}
            </div>
            <div class="deal-amount">${yen(d.amount)}</div>
          </div>
          <h3 class="deal-title">${escapeHtml(d.company)}｜${escapeHtml(d.name)}</h3>
          <div class="next-action-box"><strong>次の一手：</strong>${escapeHtml(d.nextAction)}</div>
          <div class="deal-sub">
            <span>担当：${escapeHtml(d.owner)}</span>
            <span>受注予定：${escapeHtml(d.closeDate)}</span>
            <span>最終接触：${escapeHtml(d.lastContact)}</span>
          </div>
          <div class="deal-actions">
            ${nextStage ? `<button type="button" class="btn btn-primary btn-sm" data-advance="${d.id}" data-next="${escapeHtml(nextStage)}">「${escapeHtml(nextStage)}」へ進める</button>` : ""}
            <button type="button" class="btn btn-outline btn-sm" data-touch="${d.id}">今日接触を記録</button>
            <button type="button" class="btn btn-outline btn-sm" data-edit="${d.id}">編集</button>
            <button type="button" class="btn btn-ghost btn-sm" data-del="${d.id}">削除</button>
          </div>
        </article>
      `
    })
    .join("")
}

function renderMasters() {
  document.getElementById("ownerList").innerHTML = state.owners
    .map(
      (o) => `
      <div class="master-item">
        <strong>${escapeHtml(o)}</strong>
        <button type="button" class="btn btn-ghost btn-sm" data-del-owner="${escapeHtml(o)}">削除</button>
      </div>
    `,
    )
    .join("")

  document.getElementById("stageList").innerHTML = state.stages
    .map(
      (s, i) => `
      <div class="master-item">
        <strong>${i + 1}. ${escapeHtml(s)}</strong>
        <button type="button" class="btn btn-ghost btn-sm" data-del-stage="${escapeHtml(s)}">削除</button>
      </div>
    `,
    )
    .join("")
}

function resetForm() {
  document.getElementById("dealForm").reset()
  document.getElementById("editId").value = ""
  document.getElementById("formHeading").textContent = "営業案件の新規登録"
  document.getElementById("cancelEditBtn").classList.add("hidden")
  const today = new Date().toISOString().slice(0, 10)
  document.getElementById("closeDate").value = today
  document.getElementById("lastContact").value = today
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab))
})

document.getElementById("quickNewBtn").addEventListener("click", () => {
  resetForm()
  switchTab("tab2")
})

document.getElementById("searchInput").addEventListener("input", renderList)
document.getElementById("stageFilter").addEventListener("change", renderList)
document.getElementById("ownerFilter").addEventListener("change", renderList)

document.getElementById("dealList").addEventListener("click", (e) => {
  const adv = e.target.closest("[data-advance]")
  if (adv) {
    const deal = state.deals.find((d) => d.id === adv.dataset.advance)
    if (deal) {
      deal.stage = adv.dataset.next
      if (deal.stage === "受注") deal.probability = 100
      deal.lastContact = new Date().toISOString().slice(0, 10)
      saveState(`フェーズを「${deal.stage}」へ進めました`)
      renderAll()
    }
    return
  }
  const touch = e.target.closest("[data-touch]")
  if (touch) {
    const deal = state.deals.find((d) => d.id === touch.dataset.touch)
    if (deal) {
      deal.lastContact = new Date().toISOString().slice(0, 10)
      saveState("最終接触日を今日に更新しました")
      renderAll()
    }
    return
  }
  const ed = e.target.closest("[data-edit]")
  if (ed) {
    const deal = state.deals.find((d) => d.id === ed.dataset.edit)
    if (deal) {
      document.getElementById("editId").value = deal.id
      document.getElementById("companyName").value = deal.company
      document.getElementById("dealName").value = deal.name
      document.getElementById("stageSelect").value = deal.stage
      document.getElementById("ownerSelect").value = deal.owner
      document.getElementById("probability").value = String(deal.probability)
      document.getElementById("amount").value = deal.amount
      document.getElementById("closeDate").value = deal.closeDate
      document.getElementById("lastContact").value = deal.lastContact
      document.getElementById("nextAction").value = deal.nextAction
      document.getElementById("dealMemo").value = deal.memo || ""
      document.getElementById("formHeading").textContent = `案件を編集：${deal.company}`
      document.getElementById("cancelEditBtn").classList.remove("hidden")
      switchTab("tab2")
    }
    return
  }
  const del = e.target.closest("[data-del]")
  if (del) {
    state.deals = state.deals.filter((d) => d.id !== del.dataset.del)
    saveState("案件を削除しました")
    renderAll()
  }
})

document.getElementById("dealForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = document.getElementById("editId").value || `m_${Date.now()}`
  const payload = {
    id,
    company: document.getElementById("companyName").value.trim(),
    name: document.getElementById("dealName").value.trim(),
    stage: document.getElementById("stageSelect").value,
    owner: document.getElementById("ownerSelect").value,
    probability: Number(document.getElementById("probability").value) || 0,
    amount: Number(document.getElementById("amount").value) || 0,
    closeDate: document.getElementById("closeDate").value,
    lastContact: document.getElementById("lastContact").value,
    nextAction: document.getElementById("nextAction").value.trim(),
    memo: document.getElementById("dealMemo").value.trim(),
  }
  const idx = state.deals.findIndex((d) => d.id === id)
  if (idx >= 0) {
    state.deals[idx] = payload
    saveState("案件を更新しました")
  } else {
    state.deals.unshift(payload)
    saveState("新規案件を登録しました")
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

document.getElementById("ownerForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const name = document.getElementById("newOwnerName").value.trim()
  if (name && !state.owners.includes(name)) {
    state.owners.push(name)
    document.getElementById("ownerForm").reset()
    saveState("営業担当を追加しました")
    renderAll()
  }
})

document.getElementById("ownerList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-owner]")
  if (!btn) return
  state.owners = state.owners.filter((o) => o !== btn.dataset.delOwner)
  saveState("営業担当を削除しました")
  renderAll()
})

document.getElementById("stageForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const name = document.getElementById("newStageName").value.trim()
  if (name && !state.stages.includes(name)) {
    state.stages.push(name)
    document.getElementById("stageForm").reset()
    saveState("フェーズを追加しました")
    renderAll()
  }
})

document.getElementById("stageList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-stage]")
  if (!btn) return
  state.stages = state.stages.filter((s) => s !== btn.dataset.delStage)
  saveState("フェーズを削除しました")
  renderAll()
})

document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const header = [
    "フェーズ",
    "会社名",
    "案件名",
    "営業担当",
    "確度%",
    "想定金額",
    "受注予定日",
    "最終接触日",
    "ネクストアクション",
    "メモ",
  ]
  const rows = state.deals.map((d) => [
    d.stage,
    d.company,
    d.name,
    d.owner,
    d.probability,
    d.amount,
    d.closeDate,
    d.lastContact,
    d.nextAction,
    d.memo,
  ])
  const csv = [header, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n")
  downloadBlob(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    "mazrica-daitai-pipeline.csv",
  )
  showToast("CSVをダウンロードしました")
})

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  downloadBlob(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    "mazrica-daitai-backup.json",
  )
  showToast("JSONバックアップを書き出しました")
})

document.getElementById("importJsonInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const parsed = JSON.parse(await file.text())
    if (Array.isArray(parsed.deals)) {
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
