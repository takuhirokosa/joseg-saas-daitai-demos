const STORAGE_KEY = "joseg_nittei_chosei_kojin_daitai_v1"
const WD = ["日", "月", "火", "水", "木", "金", "土"]

let memoryStore = null
let state = null
let selDate = ""
let selTime = ""
let selLen = 60
let lastBookingId = ""
let toastTimer = null

const $ = (id) => document.getElementById(id)

function esc(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  )
}
const pad = (n) => String(n).padStart(2, "0")
function fmtDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function parseDate(s) {
  const [y, m, d] = s.split("-").map(Number)
  return new Date(y, m - 1, d)
}
function dateLabel(s) {
  const d = parseDate(s)
  return `${d.getMonth() + 1}月${d.getDate()}日（${WD[d.getDay()]}）`
}
function toMin(t) {
  const [h, m] = t.split(":").map(Number)
  return h * 60 + m
}
function toTime(min) {
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
}
function uid() {
  return "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}
const todayStr = () => fmtDate(new Date())
function nowMin() {
  const n = new Date()
  return n.getHours() * 60 + n.getMinutes()
}

/* ---------- storage ---------- */
function defaultSettings() {
  return {
    title: "初回相談（オンライン）",
    host: "山田 ひろみ",
    place: "Zoom（確定後に参加URLをお送りします）",
    lead: 21,
  }
}
function defaultRules() {
  return [
    { id: "r1", days: [1, 3, 5], start: "10:00", end: "12:00", len: 60 },
    { id: "r2", days: [2, 4], start: "14:00", end: "17:00", len: 30 },
  ]
}
function makeSample() {
  const s = { settings: defaultSettings(), rules: defaultRules(), bookings: [] }
  const picks = [
    {
      name: "田中 美咲",
      contact: "misaki.tanaka@example.com",
      memo: "ホームページの相談をしたいです",
      status: "確定",
    },
    { name: "佐藤 健", contact: "LINE：ken_sato", memo: "", status: "確定" },
    {
      name: "鈴木 玲奈",
      contact: "reina.suzuki@example.com",
      memo: "料金プランについて",
      status: "確定",
    },
    {
      name: "高橋 誠",
      contact: "makoto.t@example.com",
      memo: "都合が悪くなったとのこと",
      status: "キャンセル",
    },
  ]
  const pool = []
  for (let i = 1; i <= 21 && pool.length < 12; i++) {
    const d = new Date()
    d.setDate(d.getDate() + i)
    const ds = fmtDate(d)
    const sl = slotsFor(ds, "", s)
    if (sl.length) pool.push({ date: ds, slot: sl[0] })
  }
  const idx = [0, 2, 5, 7]
  picks.forEach((p, i) => {
    const hit = pool[idx[i]] || pool[i]
    if (!hit) return
    s.bookings.push({
      id: uid() + i,
      date: hit.date,
      time: hit.slot.time,
      len: hit.slot.len,
      name: p.name,
      contact: p.contact,
      memo: p.memo,
      status: p.status,
      createdAt: new Date().toISOString(),
    })
  })
  return s
}
function load() {
  let raw = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch (e) {
    raw = memoryStore
  }
  if (raw) {
    try {
      const o = JSON.parse(raw)
      if (o && o.settings && Array.isArray(o.rules) && Array.isArray(o.bookings)) return o
    } catch (e) {
      /* fallthrough */
    }
  }
  return makeSample()
}
function save() {
  const raw = JSON.stringify(state)
  try {
    localStorage.setItem(STORAGE_KEY, raw)
    $("saveStatus").textContent = "ローカル保存中"
  } catch (e) {
    memoryStore = raw
    $("saveStatus").textContent = "この画面内のみ保持"
  }
}

/* ---------- slots ---------- */
function overlaps(aStart, aLen, bStart, bLen) {
  return aStart < bStart + bLen && bStart < aStart + aLen
}
function buildSlots(ds, S, ignoreId) {
  const d = parseDate(ds)
  const out = []
  const today = todayStr()
  S.rules.forEach((r) => {
    if (!r.days.includes(d.getDay())) return
    for (let m = toMin(r.start); m + r.len <= toMin(r.end); m += r.len) {
      if (ds === today && m <= nowMin()) continue
      const taken = S.bookings.some(
        (b) =>
          b.status === "確定" &&
          b.id !== ignoreId &&
          b.date === ds &&
          overlaps(m, r.len, toMin(b.time), b.len),
      )
      if (!out.some((o) => o.time === toTime(m))) out.push({ time: toTime(m), len: r.len, taken })
    }
  })
  return out.sort((a, b) => a.time.localeCompare(b.time))
}
// 空きだけ
function slotsFor(ds, ignoreId, st) {
  return buildSlots(ds, st || state, ignoreId).filter((s) => !s.taken)
}
// 予約済みも含めて表示用
function allSlotsFor(ds) {
  return buildSlots(ds, state, "")
}

/* ---------- toast / clipboard ---------- */
function toast(msg) {
  const t = $("toast")
  t.textContent = msg
  t.classList.remove("hidden")
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => t.classList.add("hidden"), 2600)
}
async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text)
  } catch (e) {
    const ta = document.createElement("textarea")
    ta.value = text
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    try {
      document.execCommand("copy")
    } catch (e2) {
      /* ignore */
    }
    ta.remove()
  }
  toast(`${label}をコピーしました`)
}
function download(filename, mime, content, bom) {
  const blob = new Blob([bom ? "﻿" + content : content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/* ---------- notification text ---------- */
function bookingText(b, kind) {
  const s = state.settings
  const when = `${dateLabel(b.date)} ${b.time}〜${toTime(toMin(b.time) + b.len)}（${b.len}分）`
  if (kind === "email") {
    return [
      `件名：【ご予約確定】${s.title}｜${dateLabel(b.date)} ${b.time}〜`,
      "",
      `${b.name} 様`,
      "",
      "このたびはご予約ありがとうございます。",
      "以下の内容で承りました。",
      "",
      `■日時：${when}`,
      `■内容：${s.title}`,
      `■場所：${s.place}`,
      "",
      "日時の変更・キャンセルは、このメールへの返信でお知らせください。",
      "当日お会いできるのを楽しみにしております。",
      "",
      s.host,
    ].join("\n")
  }
  if (kind === "line") {
    return [
      `${b.name}様`,
      "ご予約ありがとうございます！下記で確定しました。",
      `日時：${when}`,
      `内容：${s.title}`,
      `場所：${s.place}`,
      "変更・キャンセルはこのLINEにご返信ください。",
      `${s.host}`,
    ].join("\n")
  }
  return [
    `${b.name}様`,
    "明日のご予約のリマインドです。",
    `日時：${when}`,
    `場所：${s.place}`,
    "ご都合が変わった場合は、早めにご連絡ください。",
    `${s.host}`,
  ].join("\n")
}

/* ---------- ics ---------- */
function icsEscape(s) {
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n")
}
function icsStamp(ds, tm) {
  return ds.replace(/-/g, "") + "T" + tm.replace(":", "") + "00"
}
function icsEvent(b) {
  const end = toTime(Math.min(toMin(b.time) + b.len, 24 * 60 - 1))
  const now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")
  return [
    "BEGIN:VEVENT",
    `UID:${b.id}@nittei-chosei-kojin-daitai`,
    `DTSTAMP:${now}`,
    `DTSTART:${icsStamp(b.date, b.time)}`,
    `DTEND:${icsStamp(b.date, end)}`,
    `SUMMARY:${icsEscape(`${state.settings.title}（${b.name}様）`)}`,
    `LOCATION:${icsEscape(state.settings.place)}`,
    `DESCRIPTION:${icsEscape(`連絡先：${b.contact}\n${b.memo || ""}`)}`,
    `STATUS:${b.status === "確定" ? "CONFIRMED" : "CANCELLED"}`,
    "END:VEVENT",
  ].join("\r\n")
}
function icsFile(list) {
  const head = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//joseg//nittei-chosei-kojin-daitai//JA",
    "CALSCALE:GREGORIAN",
  ].join("\r\n")
  return head + "\r\n" + list.map(icsEvent).join("\r\n") + "\r\nEND:VCALENDAR\r\n"
}
function downloadIcs(b) {
  download(
    `yoyaku-${b.date}-${b.time.replace(":", "")}.ics`,
    "text/calendar;charset=utf-8",
    icsFile([b]),
  )
  toast(".icsを保存しました（カレンダーアプリで開けます）")
}

/* ---------- tabs ---------- */
function showTab(id) {
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === id))
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const on = b.dataset.tab === id
    b.classList.toggle("active", on)
    b.setAttribute("aria-selected", on ? "true" : "false")
  })
  renderAll()
}

/* ---------- tab1: list ---------- */
function bookingKey(b) {
  return b.date + " " + b.time
}
function renderList() {
  const upcoming = state.bookings.filter((b) => b.status === "確定" && b.date >= todayStr())
  const tmr = new Date()
  tmr.setDate(tmr.getDate() + 1)
  $("kpiUpcoming").textContent = `${upcoming.length}件`
  $("kpiSoon").textContent =
    `${upcoming.filter((b) => b.date === todayStr() || b.date === fmtDate(tmr)).length}件`
  $("kpiCancel").textContent = `${state.bookings.filter((b) => b.status === "キャンセル").length}件`

  const q = $("searchInput").value.trim().toLowerCase()
  const sf = $("statusFilter").value
  const rows = state.bookings
    .filter((b) => (sf === "ALL" ? true : b.status === sf))
    .filter((b) => !q || `${b.name} ${b.contact} ${b.memo}`.toLowerCase().includes(q))
    .sort((a, b) => bookingKey(a).localeCompare(bookingKey(b)))
  const box = $("bookingList")
  if (state.bookings.length === 0) {
    box.innerHTML = `<div class="empty">予約はまだ0件です。「予約ページ」タブから体験予約を入れるか、「データ管理」タブでサンプルを復旧できます。</div>`
    return
  }
  if (rows.length === 0) {
    box.innerHTML = `<div class="empty">条件に合う予約がありません。</div>`
    return
  }
  box.innerHTML = rows
    .map((b) => {
      const past = b.date < todayStr()
      const cancelled = b.status === "キャンセル"
      return `<article class="item ${cancelled ? "cancelled" : ""}" data-id="${esc(b.id)}">
        <div class="item-head">
          <div class="item-when">${esc(dateLabel(b.date))} ${esc(b.time)}〜${esc(toTime(toMin(b.time) + b.len))}</div>
          <span class="badge ${cancelled ? "danger" : past ? "muted" : "ok"}">${cancelled ? "キャンセル" : past ? "終了" : "確定"}</span>
        </div>
        <div class="item-name">${esc(b.name)} 様<span class="item-contact">${esc(b.contact)}</span></div>
        ${b.memo ? `<div class="item-memo">${esc(b.memo)}</div>` : ""}
        <div class="btn-row small">
          ${
            cancelled
              ? ""
              : `<button class="btn sm" data-act="copy-email">メール文をコピー</button>
          <button class="btn sm" data-act="copy-line">LINE文をコピー</button>
          <button class="btn sm" data-act="copy-remind">前日リマインド文</button>
          <button class="btn sm" data-act="ics">.ics保存</button>`
          }
          <button class="btn sm" data-act="edit">編集</button>
          ${cancelled ? "" : `<button class="btn sm warn" data-act="cancel">キャンセルにする</button>`}
          <button class="btn sm danger" data-act="delete">削除</button>
        </div>
      </article>`
    })
    .join("")
}
$("bookingList").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]")
  if (!btn) return
  const id = btn.closest(".item").dataset.id
  const b = state.bookings.find((x) => x.id === id)
  if (!b) return
  const act = btn.dataset.act
  if (act === "copy-email") copyText(bookingText(b, "email"), "メール用の文面")
  else if (act === "copy-line") copyText(bookingText(b, "line"), "LINE用の文面")
  else if (act === "copy-remind") copyText(bookingText(b, "remind"), "リマインド文")
  else if (act === "ics") downloadIcs(b)
  else if (act === "edit") openEdit(b)
  else if (act === "cancel") {
    if (
      !confirm(
        `${b.name}様の${dateLabel(b.date)} ${b.time}の予約をキャンセルにします。よろしいですか？\n（枠は空きに戻ります。お客様への連絡は別途お送りください）`,
      )
    )
      return
    b.status = "キャンセル"
    save()
    renderAll()
    toast("キャンセルにしました")
  } else if (act === "delete") {
    if (!confirm(`${b.name}様の予約を一覧から完全に削除します。元に戻せません。よろしいですか？`))
      return
    state.bookings = state.bookings.filter((x) => x.id !== id)
    if (lastBookingId === id) lastBookingId = ""
    save()
    renderAll()
    toast("削除しました")
  }
})
$("searchInput").addEventListener("input", renderList)
$("statusFilter").addEventListener("change", renderList)

/* ---------- edit modal ---------- */
function openEdit(b) {
  $("editId").value = b.id
  $("editDate").value = b.date
  $("editTime").value = b.time
  $("editLen").value = b.len
  $("editName").value = b.name
  $("editContact").value = b.contact
  $("editStatus").value = b.status
  $("editMemo").value = b.memo || ""
  $("editError").textContent = ""
  $("editModal").classList.remove("hidden")
  $("editName").focus()
}
function closeEdit() {
  $("editModal").classList.add("hidden")
}
$("editCancel").addEventListener("click", closeEdit)
$("editForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const id = $("editId").value
  const b = state.bookings.find((x) => x.id === id)
  if (!b) return closeEdit()
  const date = $("editDate").value
  const time = $("editTime").value
  const len = Number($("editLen").value)
  const name = $("editName").value.trim()
  const contact = $("editContact").value.trim()
  const status = $("editStatus").value
  if (!date || !time || !len || len < 5)
    return ($("editError").textContent = "日付・開始時刻・長さを入力してください。")
  if (!name) return ($("editError").textContent = "お名前を入力してください。")
  if (!contact) return ($("editError").textContent = "連絡先を入力してください。")
  if (
    status === "確定" &&
    state.bookings.some(
      (o) =>
        o.id !== id &&
        o.status === "確定" &&
        o.date === date &&
        overlaps(toMin(time), len, toMin(o.time), o.len),
    )
  )
    return ($("editError").textContent =
      "その時間は別の予約と重なっています。時間をずらしてください。")
  Object.assign(b, { date, time, len, name, contact, status, memo: $("editMemo").value.trim() })
  save()
  closeEdit()
  renderAll()
  toast("予約を更新しました")
})
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("editModal").classList.contains("hidden")) closeEdit()
})

/* ---------- tab2: settings / rules ---------- */
function renderSettings() {
  const s = state.settings
  $("setTitle").value = s.title
  $("setHost").value = s.host
  $("setPlace").value = s.place
  $("setLead").value = s.lead
}
$("btnSaveSettings").addEventListener("click", () => {
  const title = $("setTitle").value.trim()
  const host = $("setHost").value.trim()
  const lead = Number($("setLead").value)
  if (!title || !host) return toast("メニュー名とお名前は必須です")
  if (!lead || lead < 1 || lead > 60) return toast("受付日数は1〜60日で入力してください")
  state.settings = { title, host, place: $("setPlace").value.trim(), lead }
  save()
  renderAll()
  toast("基本設定を保存しました")
})
function renderDayRow(selected) {
  $("dayRow").innerHTML = [1, 2, 3, 4, 5, 6, 0]
    .map(
      (d) =>
        `<label class="day-chip"><input type="checkbox" value="${d}" ${selected.includes(d) ? "checked" : ""} /><span>${WD[d]}</span></label>`,
    )
    .join("")
}
function resetRuleForm() {
  $("ruleId").value = ""
  $("ruleStart").value = "10:00"
  $("ruleEnd").value = "17:00"
  $("ruleLen").value = "60"
  $("ruleError").textContent = ""
  $("ruleFormTitle").textContent = "空き枠ルールを追加"
  $("btnRuleSubmit").textContent = "ルールを追加"
  $("btnRuleCancel").classList.add("hidden")
  renderDayRow([1, 3, 5])
}
$("btnRuleCancel").addEventListener("click", resetRuleForm)
$("ruleForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const days = [...$("dayRow").querySelectorAll("input:checked")].map((i) => Number(i.value))
  const start = $("ruleStart").value
  const end = $("ruleEnd").value
  const len = Number($("ruleLen").value)
  if (days.length === 0) return ($("ruleError").textContent = "曜日を1つ以上選んでください。")
  if (!start || !end) return ($("ruleError").textContent = "開始と終了の時刻を入力してください。")
  if (toMin(end) - toMin(start) < len)
    return ($("ruleError").textContent = "終了時刻は、開始時刻から1枠分以上あとにしてください。")
  const id = $("ruleId").value
  if (id) {
    const r = state.rules.find((x) => x.id === id)
    if (r) Object.assign(r, { days, start, end, len })
  } else {
    state.rules.push({ id: "r" + uid(), days, start, end, len })
  }
  save()
  resetRuleForm()
  renderAll()
  toast(id ? "ルールを更新しました" : "ルールを追加しました")
})
function renderRules() {
  const box = $("ruleList")
  if (state.rules.length === 0) {
    box.innerHTML = `<div class="empty">空き枠ルールが0件です。ルールを追加すると予約ページに枠が出ます。</div>`
    return
  }
  box.innerHTML = state.rules
    .map(
      (r) => `<article class="item" data-id="${esc(r.id)}">
      <div class="item-head"><div class="item-when">${[1, 2, 3, 4, 5, 6, 0]
        .filter((d) => r.days.includes(d))
        .map((d) => WD[d])
        .join("・")}曜</div>
      <span class="badge muted">${esc(r.len)}分枠</span></div>
      <div class="item-name">${esc(r.start)}〜${esc(r.end)}（${Math.floor((toMin(r.end) - toMin(r.start)) / r.len)}枠／日）</div>
      <div class="btn-row small"><button class="btn sm" data-act="edit">編集</button><button class="btn sm danger" data-act="delete">削除</button></div>
    </article>`,
    )
    .join("")
}
$("ruleList").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]")
  if (!btn) return
  const id = btn.closest(".item").dataset.id
  const r = state.rules.find((x) => x.id === id)
  if (!r) return
  if (btn.dataset.act === "edit") {
    $("ruleId").value = r.id
    $("ruleStart").value = r.start
    $("ruleEnd").value = r.end
    $("ruleLen").value = String(r.len)
    renderDayRow(r.days)
    $("ruleFormTitle").textContent = "空き枠ルールを編集"
    $("btnRuleSubmit").textContent = "変更を保存"
    $("btnRuleCancel").classList.remove("hidden")
    $("ruleForm").scrollIntoView({ block: "center" })
  } else if (btn.dataset.act === "delete") {
    if (
      !confirm(
        "この空き枠ルールを削除します。予約ページからこの枠が消えます（登録済みの予約は残ります）。よろしいですか？",
      )
    )
      return
    state.rules = state.rules.filter((x) => x.id !== id)
    if ($("ruleId").value === id) resetRuleForm()
    save()
    renderAll()
    toast("ルールを削除しました")
  }
})

/* ---------- tab3: booking page ---------- */
function renderBookingPage() {
  const s = state.settings
  $("bpHost").textContent = s.host
  $("bpTitle").textContent = s.title
  $("bpMeta").textContent = `${s.place}`
  const days = []
  for (let i = 0; i <= s.lead; i++) {
    const d = new Date()
    d.setDate(d.getDate() + i)
    const ds = fmtDate(d)
    const sl = allSlotsFor(ds)
    days.push({ ds, d, free: sl.filter((x) => !x.taken).length, total: sl.length })
  }
  const avail = days.filter((x) => x.total > 0)
  if (avail.length === 0) {
    $("bpDays").innerHTML =
      `<div class="empty">受け付けられる日がありません。「空き枠設定」でルールを追加してください。</div>`
    $("bpSlots").innerHTML = ""
    return
  }
  if (!avail.some((x) => x.ds === selDate)) {
    selDate = (avail.find((x) => x.free > 0) || avail[0]).ds
    selTime = ""
  }
  $("bpDays").innerHTML = avail
    .map(
      (x) =>
        `<button type="button" class="day-btn ${x.ds === selDate ? "sel" : ""} ${x.free === 0 ? "full" : ""}" data-date="${x.ds}"><span class="dd">${x.d.getMonth() + 1}/${x.d.getDate()}</span><span class="dw">${WD[x.d.getDay()]}</span><span class="dc">${x.free === 0 ? "満席" : "残" + x.free}</span></button>`,
    )
    .join("")
  const sl = allSlotsFor(selDate)
  $("bpSlots").innerHTML =
    sl
      .map(
        (x) =>
          `<button type="button" class="slot-btn ${x.taken ? "taken" : ""} ${x.time === selTime ? "sel" : ""}" data-time="${x.time}" data-len="${x.len}" ${x.taken ? "disabled" : ""}>${x.time}${x.taken ? "<small>予約済</small>" : ""}</button>`,
      )
      .join("") || `<div class="empty">この日の空き枠はありません。</div>`
}
$("bpDays").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-date]")
  if (!b) return
  selDate = b.dataset.date
  selTime = ""
  renderBookingPage()
})
$("bpSlots").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-time]")
  if (!b || b.disabled) return
  selTime = b.dataset.time
  selLen = Number(b.dataset.len)
  $("bpChosen").textContent =
    `選んだ日時：${dateLabel(selDate)} ${selTime}〜${toTime(toMin(selTime) + selLen)}（${selLen}分）`
  $("bpStep1").classList.add("hidden")
  $("bpForm").classList.remove("hidden")
  $("bpError").textContent = ""
  $("bpName").focus()
})
$("bpBack").addEventListener("click", () => {
  $("bpForm").classList.add("hidden")
  $("bpStep1").classList.remove("hidden")
  renderBookingPage()
})
$("bpForm").addEventListener("submit", (e) => {
  e.preventDefault()
  const name = $("bpName").value.trim()
  const contact = $("bpContact").value.trim()
  if (!name) return ($("bpError").textContent = "お名前を入力してください。")
  if (!contact) return ($("bpError").textContent = "メールアドレスまたはLINE名を入力してください。")
  if (!slotsFor(selDate).some((s) => s.time === selTime))
    return ($("bpError").textContent =
      "その枠は埋まったか、受付できなくなりました。日時を選び直してください。")
  const b = {
    id: uid(),
    date: selDate,
    time: selTime,
    len: selLen,
    name,
    contact,
    memo: $("bpMemo").value.trim(),
    status: "確定",
    createdAt: new Date().toISOString(),
  }
  state.bookings.push(b)
  lastBookingId = b.id
  save()
  $("bpForm").classList.add("hidden")
  $("bpDone").classList.remove("hidden")
  $("bpDoneText").textContent =
    `${name} 様　${dateLabel(b.date)} ${b.time}〜${toTime(toMin(b.time) + b.len)} で予約を登録しました。これは体験版のため、お客様への通知は送信されません。下のボタンで文面をコピーして、ご自身で送ってください。`
  $("bpDoneActions").innerHTML =
    `<button class="btn primary" data-act="copy-email">メール文をコピー</button><button class="btn primary" data-act="copy-line">LINE文をコピー</button><button class="btn" data-act="ics">.ics保存</button>`
  renderList()
})
$("bpDoneActions").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]")
  const b = state.bookings.find((x) => x.id === lastBookingId)
  if (!btn || !b) return
  if (btn.dataset.act === "copy-email") copyText(bookingText(b, "email"), "メール用の文面")
  else if (btn.dataset.act === "copy-line") copyText(bookingText(b, "line"), "LINE用の文面")
  else downloadIcs(b)
})
$("bpAgain").addEventListener("click", () => {
  $("bpDone").classList.add("hidden")
  $("bpStep1").classList.remove("hidden")
  $("bpName").value = ""
  $("bpContact").value = ""
  $("bpMemo").value = ""
  selTime = ""
  renderBookingPage()
})

/* ---------- tab4: data ---------- */
function csvCell(v) {
  return `"${String(v ?? "").replace(/"/g, '""')}"`
}
$("btnCsv").addEventListener("click", () => {
  if (state.bookings.length === 0) return toast("書き出す予約が0件です")
  const head = ["日付", "開始", "長さ(分)", "お名前", "連絡先", "状態", "メモ"]
  const rows = [...state.bookings]
    .sort((a, b) => bookingKey(a).localeCompare(bookingKey(b)))
    .map((b) => [b.date, b.time, b.len, b.name, b.contact, b.status, b.memo].map(csvCell).join(","))
  download(
    "yoyaku-list.csv",
    "text/csv;charset=utf-8",
    [head.map(csvCell).join(","), ...rows].join("\r\n"),
    true,
  )
  toast("CSVを保存しました")
})
$("btnIcsAll").addEventListener("click", () => {
  const list = state.bookings.filter((b) => b.status === "確定")
  if (list.length === 0) return toast("確定中の予約が0件です")
  download("yoyaku-all.ics", "text/calendar;charset=utf-8", icsFile(list))
  toast(".icsを保存しました")
})
$("btnBackup").addEventListener("click", () => {
  download("nittei-backup.json", "application/json;charset=utf-8", JSON.stringify(state, null, 2))
  toast("バックアップを保存しました")
})
$("fileRestore").addEventListener("change", (e) => {
  const f = e.target.files[0]
  if (!f) return
  const rd = new FileReader()
  rd.onload = () => {
    try {
      const o = JSON.parse(String(rd.result))
      if (!o || !o.settings || !Array.isArray(o.rules) || !Array.isArray(o.bookings))
        throw new Error("形式が違います")
      if (!confirm("バックアップの内容で今のデータを置き換えます。よろしいですか？")) {
        e.target.value = ""
        return
      }
      state = o
      save()
      renderAll()
      toast("復元しました")
    } catch (err) {
      toast("復元できませんでした（このアプリのJSONではありません）")
    }
    e.target.value = ""
  }
  rd.readAsText(f)
})
$("btnClear").addEventListener("click", () => {
  if (!confirm("予約・空き枠ルールをすべて削除して0件にします。元に戻せません。よろしいですか？"))
    return
  state = { settings: defaultSettings(), rules: [], bookings: [] }
  selDate = ""
  selTime = ""
  save()
  resetRuleForm()
  renderAll()
  toast("全データを削除しました")
})
$("btnSample").addEventListener("click", () => {
  if (!confirm("今のデータを消して、サンプルデータに置き換えます。よろしいですか？")) return
  state = makeSample()
  selDate = ""
  selTime = ""
  save()
  resetRuleForm()
  renderAll()
  toast("サンプルを復旧しました")
})

/* ---------- init ---------- */
function renderAll() {
  renderList()
  renderSettings()
  renderRules()
  renderBookingPage()
}
document
  .querySelectorAll(".tab-btn")
  .forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)))
state = load()
resetRuleForm()
renderAll()
save()
