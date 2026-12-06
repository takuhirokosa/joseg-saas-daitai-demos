;(() => {
  "use strict"

  const STORAGE_KEY = "joseg_codmon_daitai_v1"
  const FS_DB_NAME = "codmon-daitai-fs-db"
  const FS_STORE_NAME = "handles"
  const FS_HANDLE_KEY = "directoryHandle"
  const SAVE_FILENAME = "codmon-daitai-data.json"
  const FILE_PREFIX = "codmon-daitai"
  const JSON_DESCRIPTION =
    "園児名簿・登降園記録・連絡帳・お知らせ下書き・延長保育設定をまとめてJSON形式で保存・復元できます。"
  const TAB_IDS = ["attendance", "contact", "notice"]
  const SCHOOL_NAME = "みどり保育園"

  const CLASSES = [
    "ひよこ組（0歳）",
    "りす組（1歳）",
    "うさぎ組（2歳）",
    "ぱんだ組（3歳）",
    "きりん組（4歳）",
    "ぞう組（5歳）",
  ]
  const ATT_STATUS = ["出席", "遅刻", "欠席"]
  const MOODS = ["元気", "ふつう", "ぐずり気味", "眠そう", "体調がすぐれない"]
  const MEALS = ["完食", "ふつう", "少なめ", "食べず"]
  const STOOLS = ["なし", "普通", "軟便", "下痢", "硬め"]
  const NOTICE_STATUS = ["下書き", "配信予約済", "配信済"]
  const PERIODS = [
    { value: "last30", label: "直近30日" },
    { value: "thisMonth", label: "今月" },
    { value: "lastMonth", label: "先月" },
  ]

  function createSampleChildren() {
    return [
      {
        id: "k-1",
        name: "佐々木 陽翔",
        kana: "ささき はると",
        className: "ひよこ組（0歳）",
        guardian: "佐々木 美穂",
        tel: "090-1111-2201",
        allergy: "卵アレルギー（除去食）",
        usualPickup: "17:00",
      },
      {
        id: "k-2",
        name: "山口 さくら",
        kana: "やまぐち さくら",
        className: "りす組（1歳）",
        guardian: "山口 真由美",
        tel: "080-2222-3302",
        allergy: "",
        usualPickup: "18:00",
      },
      {
        id: "k-3",
        name: "松田 大和",
        kana: "まつだ やまと",
        className: "うさぎ組（2歳）",
        guardian: "松田 智也",
        tel: "090-3333-4403",
        allergy: "乳アレルギー（代替ミルク対応）",
        usualPickup: "17:30",
      },
      {
        id: "k-4",
        name: "井上 芽依",
        kana: "いのうえ めい",
        className: "ぱんだ組（3歳）",
        guardian: "井上 香織",
        tel: "070-4444-5504",
        allergy: "",
        usualPickup: "18:30",
      },
      {
        id: "k-5",
        name: "木村 蒼",
        kana: "きむら あおい",
        className: "きりん組（4歳）",
        guardian: "木村 拓海",
        tel: "090-5555-6605",
        allergy: "",
        usualPickup: "17:00",
      },
      {
        id: "k-6",
        name: "林 詩織",
        kana: "はやし しおり",
        className: "ぞう組（5歳）",
        guardian: "林 恵子",
        tel: "080-6666-7706",
        allergy: "そばアレルギー（給食は除去対応）",
        usualPickup: "18:00",
      },
    ]
  }

  function createSampleAttendance() {
    const today = todayISO()
    const rec = (n, date, childId, status, arrive, leave, note) => ({
      id: `a-${n}`,
      date,
      childId,
      status,
      arriveTime: arrive,
      leaveTime: leave,
      note: note || "",
    })
    return [
      rec(1, today, "k-1", "出席", "08:20", "", ""),
      rec(2, today, "k-2", "出席", "08:45", "", ""),
      rec(3, today, "k-3", "欠席", "", "", "発熱37.9℃のため欠席。夕方に受診予定。"),
      rec(4, today, "k-4", "遅刻", "09:40", "", "通院後に登園。"),
      rec(5, today, "k-5", "出席", "08:10", "16:50", "習い事のため早めのお迎え。"),
      rec(6, addDays(today, -1), "k-4", "出席", "08:30", "18:45", ""),
      rec(7, addDays(today, -2), "k-4", "出席", "08:25", "19:00", ""),
      rec(8, addDays(today, -2), "k-6", "出席", "08:40", "18:40", ""),
      rec(9, addDays(today, -3), "k-2", "出席", "08:50", "18:30", ""),
      rec(10, addDays(today, -4), "k-4", "出席", "08:35", "18:35", ""),
      rec(11, addDays(today, -5), "k-3", "出席", "08:15", "18:05", ""),
      rec(12, addDays(today, -6), "k-1", "出席", "08:20", "17:50", ""),
      rec(13, addDays(today, -7), "k-4", "出席", "08:30", "18:20", ""),
      rec(14, addDays(today, -8), "k-2", "出席", "08:45", "18:15", ""),
      rec(15, addDays(today, -9), "k-4", "出席", "08:28", "19:00", ""),
    ]
  }

  function createSampleContacts() {
    const today = todayISO()
    return [
      {
        id: "n-1",
        date: today,
        childId: "k-1",
        from: "保育士",
        temp: 36.6,
        mood: "元気",
        meal: "完食",
        napMin: 90,
        stool: "普通",
        memo: "離乳食（中期）をよく食べました。お座りが安定してきました。",
      },
      {
        id: "n-2",
        date: today,
        childId: "k-2",
        from: "保育士",
        temp: 36.8,
        mood: "ふつう",
        meal: "ふつう",
        napMin: 75,
        stool: "なし",
        memo: "おもちゃの取り合いで少し泣きましたが、すぐ笑顔に戻りました。",
      },
      {
        id: "n-3",
        date: today,
        childId: "k-3",
        from: "保護者",
        temp: 37.9,
        mood: "体調がすぐれない",
        meal: "食べず",
        napMin: 0,
        stool: "軟便",
        memo: "朝から熱があり欠席します。夕方に小児科を受診予定です。",
      },
      {
        id: "n-4",
        date: addDays(today, -1),
        childId: "k-4",
        from: "保育士",
        temp: 36.5,
        mood: "元気",
        meal: "完食",
        napMin: 60,
        stool: "普通",
        memo: "お友だちと砂場でお山づくり。お迎え時に「また明日ね」と手を振っていました。",
      },
      {
        id: "n-5",
        date: addDays(today, -1),
        childId: "k-5",
        from: "保育士",
        temp: 36.7,
        mood: "元気",
        meal: "ふつう",
        napMin: 0,
        stool: "なし",
        memo: "発表会の歌の練習に積極的に参加。ひらがなの名前も上手に書けました。",
      },
      {
        id: "n-6",
        date: addDays(today, -2),
        childId: "k-6",
        from: "保護者",
        temp: 36.4,
        mood: "ふつう",
        meal: "完食",
        napMin: 0,
        stool: "普通",
        memo: "給食のそば除去の確認をお願いします。今週は遠足のお弁当も除去で準備します。",
      },
    ]
  }

  function createSampleNotices() {
    const today = todayISO()
    return [
      {
        id: "o-1",
        title: "秋の遠足のお知らせ",
        target: "全園",
        sendDate: addDays(today, 3),
        status: "配信予約済",
        body: "来週木曜日に近くの公園へ遠足に行きます。お弁当（アレルギーのあるお子さんは除去メニュー）、水筒、帽子をご用意ください。雨天時は園内で遊びます。",
      },
      {
        id: "o-2",
        title: "胃腸風邪の流行について",
        target: "全園",
        sendDate: today,
        status: "下書き",
        body: "園内で胃腸風邪の症状のお子さんが増えています。嘔吐・下痢の症状がある場合は登園をお控えいただき、治癒後は医師の登園許可をご確認ください。手洗い・うがいのご協力をお願いします。",
      },
      {
        id: "o-3",
        title: "発表会の衣装について",
        target: "きりん組（4歳）",
        sendDate: addDays(today, 5),
        status: "下書き",
        body: "発表会の衣装は上下の白い無地の服をご用意ください。ズボンはゴム入りで動きやすいものが望ましいです。サイズが合わない場合は園の貸出衣装もあります。",
      },
      {
        id: "o-4",
        title: "延長保育料の計算方法について",
        target: "全園",
        sendDate: addDays(today, -4),
        status: "配信済",
        body: "標準保育時間（18時まで）を超えるお預かりは、30分ごとに延長保育料が発生します。お迎えが遅れる場合はお早めにご連絡ください。",
      },
      {
        id: "o-5",
        title: "ひよこ組 離乳食面談のご案内",
        target: "ひよこ組（0歳）",
        sendDate: addDays(today, 7),
        status: "下書き",
        body: "離乳食の進み具合について、個別面談を行います。ご都合のよい日時を連絡帳またはアプリからご連絡ください。",
      },
      {
        id: "o-6",
        title: "お迎え時の駐輪場ご利用について",
        target: "全園",
        sendDate: addDays(today, -10),
        status: "配信済",
        body: "お迎え時の自転車は、指定の駐輪スペースへ停めてください。近隣の方のご迷惑にならないよう、路上駐輪はお控えください。",
      },
    ]
  }

  function createDefaultState() {
    return {
      activeTab: "attendance",
      children: createSampleChildren(),
      attendance: createSampleAttendance(),
      contacts: createSampleContacts(),
      notices: createSampleNotices(),
      settings: { baseEnd: "18:00", blockMin: 30, feePerBlock: 300, period: "last30" },
      attDate: "",
      contactFilter: "all",
    }
  }

  function normalizeState(parsed) {
    const base = createDefaultState()
    return {
      ...base,
      ...parsed,
      children: Array.isArray(parsed.children) ? parsed.children : base.children,
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : base.attendance,
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : base.contacts,
      notices: Array.isArray(parsed.notices) ? parsed.notices : base.notices,
      settings: { ...base.settings, ...(parsed.settings || {}) },
    }
  }

  function isValidBackup(parsed) {
    return !!parsed && Array.isArray(parsed.children)
  }

  function clearAllData(s) {
    s.children = []
    s.attendance = []
    s.contacts = []
    s.notices = []
    s.contactFilter = "all"
  }

  function childName(id) {
    const c = state.children.find((x) => x.id === id)
    return c ? c.name : "（削除済みの園児）"
  }

  function timeToMin(hhmm) {
    if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return null
    const [h, m] = hhmm.split(":").map(Number)
    return h * 60 + m
  }

  function extraMinutes(leaveTime) {
    const leave = timeToMin(leaveTime)
    const end = timeToMin(state.settings.baseEnd)
    if (leave == null || end == null) return 0
    return Math.max(0, leave - end)
  }

  function blocksOf(minutes) {
    const unit = Math.max(1, Number(state.settings.blockMin) || 30)
    return minutes > 0 ? Math.ceil(minutes / unit) : 0
  }

  function periodRange() {
    const today = todayISO()
    const now = new Date()
    const p = state.settings.period
    if (p === "thisMonth") return { from: `${today.slice(0, 8)}01`, to: today }
    if (p === "lastMonth") {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const last = new Date(now.getFullYear(), now.getMonth(), 0)
      return { from: toISO(first), to: toISO(last) }
    }
    return { from: addDays(today, -29), to: today }
  }

  function extendedSummary() {
    const { from, to } = periodRange()
    const map = new Map()
    state.attendance.forEach((a) => {
      if (a.date < from || a.date > to || a.status === "欠席") return
      const min = extraMinutes(a.leaveTime)
      if (min <= 0) return
      const cur = map.get(a.childId) || { childId: a.childId, days: 0, minutes: 0, blocks: 0 }
      cur.days += 1
      cur.minutes += min
      cur.blocks += blocksOf(min)
      map.set(a.childId, cur)
    })
    const feeUnit = Math.max(0, Number(state.settings.feePerBlock) || 0)
    return [...map.values()]
      .map((r) => ({ ...r, fee: r.blocks * feeUnit }))
      .sort((a, b) => b.fee - a.fee)
  }

  // ===== 画面1：本日の登降園一覧 =====
  function attRecord(childId, date) {
    return state.attendance.find((a) => a.childId === childId && a.date === date)
  }

  function renderAttendanceTab() {
    const panel = document.getElementById("tab-attendance")
    if (!state.attDate) state.attDate = todayISO()
    panel.innerHTML = `
      <div class="kpi-grid" id="att-kpi"></div>
      <div class="card">
        <div class="card-header">
          <div><h2 class="card-title">登降園一覧</h2>
            <p class="card-subtitle" id="att-date-label"></p></div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-child">＋ 園児を追加</button>
        </div>
        <div class="filter-bar">
          <input type="date" id="att-date" class="form-input" value="${escapeHtml(state.attDate)}" />
          <button type="button" class="btn btn-sm" id="btn-att-today">今日に戻す</button>
        </div>
        <div id="att-list" class="item-list"></div>
      </div>
    `
    document.getElementById("att-date").addEventListener("change", (e) => {
      state.attDate = e.target.value || todayISO()
      persistState()
      renderAttendanceList()
    })
    document.getElementById("btn-att-today").addEventListener("click", () => {
      state.attDate = todayISO()
      document.getElementById("att-date").value = state.attDate
      persistState()
      renderAttendanceList()
    })
    document.getElementById("btn-add-child").addEventListener("click", () => openChildModal(null))
    renderAttendanceList()
  }

  function renderAttendanceList() {
    const box = document.getElementById("att-list")
    if (!box) return
    const date = state.attDate
    document.getElementById("att-date-label").textContent = formatDateJa(date)
    let present = 0
    let left = 0
    let absent = 0
    let late = 0
    let none = 0
    state.children.forEach((c) => {
      const a = attRecord(c.id, date)
      if (!a) none += 1
      else if (a.status === "欠席") absent += 1
      else {
        if (a.status === "遅刻") late += 1
        if (a.leaveTime) left += 1
        else present += 1
      }
    })
    document.getElementById("att-kpi").innerHTML = `
      <div class="kpi-card"><div class="kpi-label">在園中</div><div class="kpi-value success">${present}名</div></div>
      <div class="kpi-card"><div class="kpi-label">降園済</div><div class="kpi-value accent">${left}名</div></div>
      <div class="kpi-card"><div class="kpi-label">欠席／遅刻</div><div class="kpi-value danger">${absent}名／${late}名</div></div>
      <div class="kpi-card"><div class="kpi-label">未登園</div><div class="kpi-value">${none}名</div></div>
    `
    if (!state.children.length) {
      box.innerHTML = `<div class="empty-state"><h3>園児が登録されていません</h3><p>「＋ 園児を追加」から登録してください。</p></div>`
      return
    }
    box.innerHTML = state.children
      .map((c) => {
        const a = attRecord(c.id, date)
        let badge = `<span class="badge badge-neutral">未登園</span>`
        if (a) {
          const cls =
            a.status === "欠席" ? "badge-danger" : a.status === "遅刻" ? "badge-keep" : "badge-done"
          const label = a.leaveTime && a.status !== "欠席" ? `${a.status}・降園済` : a.status
          badge = `<span class="badge ${cls}">${escapeHtml(label)}</span>`
        }
        const extra = a && a.leaveTime ? extraMinutes(a.leaveTime) : 0
        return `
        <article class="item-card">
          <div class="item-top">
            <div class="item-title-wrap">
              <h3 class="item-title">${escapeHtml(c.name)}</h3>
              <span class="item-sub">${escapeHtml(c.className)}</span>
              ${badge}
            </div>
          </div>
          <div class="item-meta">
            <span>登園：<strong>${a && a.arriveTime ? escapeHtml(a.arriveTime) : "-"}</strong></span>
            <span>降園：<strong>${a && a.leaveTime ? escapeHtml(a.leaveTime) : "-"}</strong></span>
            <span>お迎え予定：<strong>${escapeHtml(c.usualPickup)}</strong></span>
            <span>保護者：<strong>${escapeHtml(c.guardian)}</strong></span>
            ${extra > 0 ? `<span class="text-warn">延長 <strong>${extra}分</strong></span>` : ""}
          </div>
          ${c.allergy ? `<p class="item-note note-danger">⚠ ${escapeHtml(c.allergy)}</p>` : ""}
          ${a && a.note ? `<p class="item-note">${escapeHtml(a.note)}</p>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm btn-primary" data-act="arrive" data-id="${escapeHtml(c.id)}">登園</button>
            <button type="button" class="btn btn-sm" data-act="leave" data-id="${escapeHtml(c.id)}">降園</button>
            <button type="button" class="btn btn-sm" data-act="edit" data-id="${escapeHtml(c.id)}">出欠を修正</button>
            <button type="button" class="btn btn-sm" data-act="child" data-id="${escapeHtml(c.id)}">園児情報</button>
          </div>
        </article>`
      })
      .join("")
    box.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = state.children.find((x) => x.id === btn.getAttribute("data-id"))
        if (!c) return
        const act = btn.getAttribute("data-act")
        const a = attRecord(c.id, date)
        if (act === "arrive") {
          const time = nowHHMM()
          if (a) {
            a.status = a.status === "欠席" ? "出席" : a.status
            a.arriveTime = a.arriveTime || time
          } else {
            state.attendance.push({
              id: uid("a"),
              date,
              childId: c.id,
              status: "出席",
              arriveTime: time,
              leaveTime: "",
              note: "",
            })
          }
          commit(`${c.name}さんを登園にしました（${time}）`)
        } else if (act === "leave") {
          if (!a || a.status === "欠席" || !a.arriveTime) {
            showToast("先に登園を記録してください。")
            return
          }
          a.leaveTime = nowHHMM()
          const extra = extraMinutes(a.leaveTime)
          commit(
            extra > 0
              ? `${c.name}さんを降園にしました（延長${extra}分）`
              : `${c.name}さんを降園にしました`,
          )
        } else if (act === "edit") {
          openAttendanceModal(c, a, date)
        } else if (act === "child") {
          openChildModal(c)
        }
      })
    })
  }

  function openAttendanceModal(child, rec, date) {
    openModal({
      title: `${child.name}さんの出欠を修正`,
      submitLabel: "保存する",
      bodyHtml: `
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-status">出欠</label>
            <select id="m-status" class="form-select">${optionsHtml(ATT_STATUS, rec ? rec.status : "出席")}</select></div>
          <div class="form-group"><label class="form-label" for="m-arrive">登園時刻</label>
            <input id="m-arrive" type="time" class="form-input" value="${escapeHtml(rec ? rec.arriveTime : "")}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="m-leave">降園時刻</label>
          <input id="m-leave" type="time" class="form-input" value="${escapeHtml(rec ? rec.leaveTime : "")}" /></div>
        <div class="form-group"><label class="form-label" for="m-note">欠席理由・連絡事項</label>
          <textarea id="m-note" class="form-textarea" placeholder="例：発熱のため欠席／通院後に登園">${escapeHtml(rec ? rec.note : "")}</textarea></div>
        <div class="btn-row"><button type="button" class="btn btn-sm btn-danger" id="btn-clear-att">この日の記録を削除</button></div>
      `,
      onSubmit: (v) => {
        const status = v("m-status")
        const payload = {
          id: rec ? rec.id : uid("a"),
          date,
          childId: child.id,
          status,
          arriveTime: status === "欠席" ? "" : v("m-arrive"),
          leaveTime: status === "欠席" ? "" : v("m-leave"),
          note: v("m-note"),
        }
        if (rec) state.attendance = state.attendance.map((x) => (x.id === rec.id ? payload : x))
        else state.attendance.push(payload)
        commit("出欠を保存しました")
      },
    })
    const clr = document.getElementById("btn-clear-att")
    if (clr) {
      clr.addEventListener("click", () => {
        if (!rec) {
          closeModal()
          return
        }
        if (!window.confirm("この日の出欠記録を削除して「未登園」に戻しますか？")) return
        state.attendance = state.attendance.filter((x) => x.id !== rec.id)
        closeModal()
        commit("出欠記録を削除しました")
      })
    }
  }

  function openChildModal(c) {
    openModal({
      title: c ? "園児情報を編集" : "園児を追加",
      submitLabel: c ? "更新する" : "追加する",
      bodyHtml: `
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-name">お名前 *</label>
            <input id="m-name" class="form-input" required value="${escapeHtml(c ? c.name : "")}" placeholder="例：山田 太郎" /></div>
          <div class="form-group"><label class="form-label" for="m-kana">ふりがな</label>
            <input id="m-kana" class="form-input" value="${escapeHtml(c ? c.kana : "")}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-class">クラス</label>
            <select id="m-class" class="form-select">${optionsHtml(CLASSES, c ? c.className : CLASSES[0])}</select></div>
          <div class="form-group"><label class="form-label" for="m-pickup">通常のお迎え時刻</label>
            <input id="m-pickup" type="time" class="form-input" value="${escapeHtml(c ? c.usualPickup : "17:30")}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-guardian">保護者名</label>
            <input id="m-guardian" class="form-input" value="${escapeHtml(c ? c.guardian : "")}" /></div>
          <div class="form-group"><label class="form-label" for="m-tel">緊急連絡先</label>
            <input id="m-tel" class="form-input" value="${escapeHtml(c ? c.tel : "")}" placeholder="090-0000-0000" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="m-allergy">アレルギー・配慮事項</label>
          <textarea id="m-allergy" class="form-textarea">${escapeHtml(c ? c.allergy : "")}</textarea></div>
        ${c ? `<div class="btn-row"><button type="button" class="btn btn-sm btn-danger" id="btn-del-child">この園児を削除</button></div>` : ""}
      `,
      onSubmit: (v) => {
        const name = v("m-name")
        if (!name) return false
        const payload = {
          id: c ? c.id : uid("k"),
          name,
          kana: v("m-kana"),
          className: v("m-class"),
          guardian: v("m-guardian"),
          tel: v("m-tel"),
          allergy: v("m-allergy"),
          usualPickup: v("m-pickup") || "17:30",
        }
        if (c) {
          state.children = state.children.map((x) => (x.id === c.id ? payload : x))
          commit("園児情報を更新しました")
        } else {
          state.children.push(payload)
          commit("園児を追加しました")
        }
      },
    })
    const del = document.getElementById("btn-del-child")
    if (del && c) {
      del.addEventListener("click", () => {
        if (!window.confirm(`「${c.name}」さんを削除しますか？（出欠・連絡帳の記録は残ります）`))
          return
        state.children = state.children.filter((x) => x.id !== c.id)
        closeModal()
        commit("園児を削除しました")
      })
    }
  }

  // ===== 画面2：連絡帳・体調メモ登録 =====
  function renderContactTab() {
    const panel = document.getElementById("tab-contact")
    const childOptions = state.children.length
      ? state.children
          .map(
            (c) =>
              `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}（${escapeHtml(c.className)}）</option>`,
          )
          .join("")
      : `<option value="">先に園児を登録してください</option>`
    panel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h2 class="card-title">連絡帳・体調メモを登録</h2>
          <p class="card-subtitle">検温・食事・午睡・排便を記録し、保護者向けテキストをコピーできます。</p>
          <form id="contact-form" class="form-spacer">
            <div class="form-group"><label class="form-label" for="cf-child">園児 *</label>
              <select id="cf-child" class="form-select" required>${childOptions}</select></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="cf-date">日付</label>
                <input id="cf-date" type="date" class="form-input" value="${todayISO()}" /></div>
              <div class="form-group"><label class="form-label" for="cf-from">記入者</label>
                <select id="cf-from" class="form-select">${optionsHtml(["保育士", "保護者"], "保育士")}</select></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="cf-temp">体温（℃）</label>
                <input id="cf-temp" type="number" step="0.1" min="34" max="42" class="form-input" value="36.6" /></div>
              <div class="form-group"><label class="form-label" for="cf-mood">機嫌・様子</label>
                <select id="cf-mood" class="form-select">${optionsHtml(MOODS, "元気")}</select></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="cf-meal">食事</label>
                <select id="cf-meal" class="form-select">${optionsHtml(MEALS, "完食")}</select></div>
              <div class="form-group"><label class="form-label" for="cf-nap">午睡（分）</label>
                <input id="cf-nap" type="number" min="0" max="300" class="form-input" value="60" /></div>
            </div>
            <div class="form-group"><label class="form-label" for="cf-stool">排便</label>
              <select id="cf-stool" class="form-select">${optionsHtml(STOOLS, "普通")}</select></div>
            <div class="form-group"><label class="form-label" for="cf-memo">連絡事項・今日の様子</label>
              <textarea id="cf-memo" class="form-textarea" placeholder="今日の遊び、気になったこと、お迎え時の連絡など"></textarea></div>
            <p class="form-hint" id="cf-fever"></p>
            <button type="submit" class="btn btn-primary">連絡帳に登録する</button>
          </form>
        </div>
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">連絡帳の記録</h2>
            <select id="contact-filter" class="form-select filter-select">
              <option value="all">全園児</option>
              ${state.children.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join("")}
            </select>
          </div>
          <div id="contact-list" class="item-list"></div>
        </div>
      </div>
    `
    const cf = document.getElementById("contact-filter")
    cf.value = state.contactFilter
    if (cf.value !== state.contactFilter) {
      state.contactFilter = "all"
      cf.value = "all"
    }
    cf.addEventListener("change", (e) => {
      state.contactFilter = e.target.value
      persistState()
      renderContactList()
    })
    const tempInput = document.getElementById("cf-temp")
    const feverNote = () => {
      const t = Number(tempInput.value)
      document.getElementById("cf-fever").textContent =
        t >= 37.5 ? "⚠ 37.5℃以上です。園のルールに沿って保護者へ連絡してください。" : ""
    }
    tempInput.addEventListener("input", feverNote)
    feverNote()
    document.getElementById("contact-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const childId = document.getElementById("cf-child").value
      if (!childId) {
        showToast("先に園児を登録してください。")
        return
      }
      state.contacts.unshift({
        id: uid("n"),
        date: document.getElementById("cf-date").value || todayISO(),
        childId,
        from: document.getElementById("cf-from").value,
        temp: Number(document.getElementById("cf-temp").value) || 0,
        mood: document.getElementById("cf-mood").value,
        meal: document.getElementById("cf-meal").value,
        napMin: Math.max(0, Number(document.getElementById("cf-nap").value) || 0),
        stool: document.getElementById("cf-stool").value,
        memo: document.getElementById("cf-memo").value.trim(),
      })
      state.contactFilter = childId
      commit("連絡帳に登録しました")
    })
    renderContactList()
  }

  function contactShareText(n) {
    return `【${SCHOOL_NAME} 連絡帳】${formatDateJa(n.date)}\n${childName(n.childId)}さん（記入：${n.from}）\n体温：${Number(n.temp).toFixed(1)}℃／機嫌：${n.mood}\n食事：${n.meal}／午睡：${n.napMin}分／排便：${n.stool}\n${n.memo || "特記事項はありません。"}`
  }

  function renderContactList() {
    const box = document.getElementById("contact-list")
    if (!box) return
    const list = state.contacts
      .filter((n) => state.contactFilter === "all" || n.childId === state.contactFilter)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
    if (!list.length) {
      box.innerHTML = `<div class="empty-state"><h3>記録がありません</h3><p>左のフォームから連絡帳を登録してください。</p></div>`
      return
    }
    box.innerHTML = list
      .map((n) => {
        const fever = Number(n.temp) >= 37.5
        return `
        <article class="item-card">
          <div class="item-top">
            <div class="item-title-wrap">
              <h3 class="item-title">${escapeHtml(childName(n.childId))}</h3>
              <span class="badge ${n.from === "保護者" ? "badge-candidate" : "badge-done"}">${escapeHtml(n.from)}</span>
              ${fever ? `<span class="badge badge-danger">発熱注意</span>` : ""}
            </div>
            <span class="item-sub">${escapeHtml(n.date)}</span>
          </div>
          <div class="item-meta">
            <span>体温：<strong>${Number(n.temp).toFixed(1)}℃</strong></span>
            <span>機嫌：<strong>${escapeHtml(n.mood)}</strong></span>
            <span>食事：<strong>${escapeHtml(n.meal)}</strong></span>
            <span>午睡：<strong>${Number(n.napMin)}分</strong></span>
            <span>排便：<strong>${escapeHtml(n.stool)}</strong></span>
          </div>
          ${n.memo ? `<p class="item-note">${escapeHtml(n.memo)}</p>` : ""}
          <div class="item-actions">
            <button type="button" class="btn btn-sm" data-act="copy" data-id="${escapeHtml(n.id)}">保護者向けにコピー</button>
            <button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="${escapeHtml(n.id)}">削除</button>
          </div>
        </article>`
      })
      .join("")
    box.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const n = state.contacts.find((x) => x.id === btn.getAttribute("data-id"))
        if (!n) return
        if (btn.getAttribute("data-act") === "copy") {
          copyToClipboard(contactShareText(n), "保護者向けテキストをコピーしました")
        } else if (window.confirm("この連絡帳の記録を削除しますか？")) {
          state.contacts = state.contacts.filter((x) => x.id !== n.id)
          commit("連絡帳の記録を削除しました")
        }
      })
    })
  }

  // ===== 画面3：お知らせ配信下書き＆延長保育集計 =====
  function noticeText(n) {
    return `【${SCHOOL_NAME}からのお知らせ】\n■ ${n.title}\n対象：${n.target}／配信予定日：${n.sendDate}\n\n${n.body}\n\n${SCHOOL_NAME}`
  }

  function renderNoticeTab() {
    const panel = document.getElementById("tab-notice")
    const s = state.settings
    panel.innerHTML = `
      <div class="grid-2-equal">
        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">お知らせ配信の下書き</h2>
              <p class="card-subtitle">下書き・配信予約の管理と、文面のコピーができます（実際の配信は行いません）。</p></div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-notice">＋ 下書きを作成</button>
          </div>
          <div id="notice-list" class="item-list"></div>
        </div>
        <div class="card">
          <h2 class="card-title">延長保育の集計</h2>
          <p class="card-subtitle">登降園の降園時刻から、標準保育時間を超えた分を自動集計します。</p>
          <div class="form-row calc-row">
            <div class="form-group"><label class="form-label" for="ex-period">集計期間</label>
              <select id="ex-period" class="form-select">${optionsHtml(PERIODS, s.period)}</select></div>
            <div class="form-group"><label class="form-label" for="ex-end">標準保育の終了</label>
              <input id="ex-end" type="time" class="form-input" value="${escapeHtml(s.baseEnd)}" /></div>
          </div>
          <div class="form-row calc-row">
            <div class="form-group"><label class="form-label" for="ex-block">課金単位（分）</label>
              <input id="ex-block" type="number" min="5" max="120" class="form-input" value="${Number(s.blockMin)}" /></div>
            <div class="form-group"><label class="form-label" for="ex-fee">1単位あたり（円）</label>
              <input id="ex-fee" type="number" min="0" class="form-input" value="${Number(s.feePerBlock)}" /></div>
          </div>
          <div id="ex-result"></div>
        </div>
      </div>
    `
    document.getElementById("btn-add-notice").addEventListener("click", () => openNoticeModal(null))
    document.getElementById("ex-period").addEventListener("change", (e) => {
      state.settings.period = e.target.value
      persistState()
      renderExtendedResult()
    })
    ;[
      ["ex-end", "baseEnd", (v) => v || "18:00"],
      ["ex-block", "blockMin", (v) => Math.max(5, Number(v) || 30)],
      ["ex-fee", "feePerBlock", (v) => Math.max(0, Number(v) || 0)],
    ].forEach(([id, key, conv]) => {
      document.getElementById(id).addEventListener("input", (e) => {
        state.settings[key] = conv(e.target.value)
        persistState()
        renderExtendedResult()
      })
    })
    renderNoticeList()
    renderExtendedResult()
  }

  function renderNoticeList() {
    const box = document.getElementById("notice-list")
    if (!box) return
    const list = [...state.notices].sort((a, b) => (a.sendDate < b.sendDate ? 1 : -1))
    if (!list.length) {
      box.innerHTML = `<div class="empty-state"><h3>下書きがありません</h3><p>「＋ 下書きを作成」から作成してください。</p></div>`
      return
    }
    box.innerHTML = list
      .map((n) => {
        const cls =
          n.status === "配信済"
            ? "badge-done"
            : n.status === "配信予約済"
              ? "badge-candidate"
              : "badge-keep"
        return `
        <article class="item-card">
          <div class="item-top">
            <div class="item-title-wrap">
              <h3 class="item-title">${escapeHtml(n.title)}</h3>
              <span class="badge ${cls}">${escapeHtml(n.status)}</span>
            </div>
          </div>
          <div class="item-meta">
            <span>対象：<strong>${escapeHtml(n.target)}</strong></span>
            <span>配信予定：<strong>${escapeHtml(n.sendDate)}</strong></span>
          </div>
          <p class="item-note">${escapeHtml(n.body)}</p>
          <div class="item-actions">
            <button type="button" class="btn btn-sm" data-act="copy" data-id="${escapeHtml(n.id)}">本文をコピー</button>
            <button type="button" class="btn btn-sm" data-act="edit" data-id="${escapeHtml(n.id)}">編集</button>
            <button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="${escapeHtml(n.id)}">削除</button>
          </div>
        </article>`
      })
      .join("")
    box.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const n = state.notices.find((x) => x.id === btn.getAttribute("data-id"))
        if (!n) return
        const act = btn.getAttribute("data-act")
        if (act === "copy") copyToClipboard(noticeText(n), "お知らせ本文をコピーしました")
        if (act === "edit") openNoticeModal(n)
        if (act === "del" && window.confirm(`「${n.title}」を削除しますか？`)) {
          state.notices = state.notices.filter((x) => x.id !== n.id)
          commit("下書きを削除しました")
        }
      })
    })
  }

  function openNoticeModal(n) {
    openModal({
      title: n ? "お知らせを編集" : "お知らせの下書きを作成",
      submitLabel: n ? "更新する" : "作成する",
      bodyHtml: `
        <div class="form-group"><label class="form-label" for="m-title">件名 *</label>
          <input id="m-title" class="form-input" required value="${escapeHtml(n ? n.title : "")}" placeholder="例：運動会のお知らせ" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="m-target">配信対象</label>
            <select id="m-target" class="form-select">${optionsHtml(["全園", ...CLASSES], n ? n.target : "全園")}</select></div>
          <div class="form-group"><label class="form-label" for="m-send">配信予定日</label>
            <input id="m-send" type="date" class="form-input" value="${escapeHtml(n ? n.sendDate : todayISO())}" /></div>
        </div>
        <div class="form-group"><label class="form-label" for="m-status">状態</label>
          <select id="m-status" class="form-select">${optionsHtml(NOTICE_STATUS, n ? n.status : "下書き")}</select></div>
        <div class="form-group"><label class="form-label" for="m-body">本文</label>
          <textarea id="m-body" class="form-textarea tall">${escapeHtml(n ? n.body : "")}</textarea></div>
      `,
      onSubmit: (v) => {
        const title = v("m-title")
        if (!title) return false
        const payload = {
          id: n ? n.id : uid("o"),
          title,
          target: v("m-target"),
          sendDate: v("m-send") || todayISO(),
          status: v("m-status"),
          body: v("m-body"),
        }
        if (n) {
          state.notices = state.notices.map((x) => (x.id === n.id ? payload : x))
          commit("お知らせを更新しました")
        } else {
          state.notices.unshift(payload)
          commit("下書きを作成しました")
        }
      },
    })
  }

  function renderExtendedResult() {
    const box = document.getElementById("ex-result")
    if (!box) return
    const rows = extendedSummary()
    const { from, to } = periodRange()
    const totalFee = rows.reduce((sum, r) => sum + r.fee, 0)
    const totalMin = rows.reduce((sum, r) => sum + r.minutes, 0)
    if (!rows.length) {
      box.innerHTML = `<div class="empty-state"><h3>延長保育の利用はありません</h3><p>${escapeHtml(from)}〜${escapeHtml(to)} に標準保育時間を超えた降園記録がありません。</p></div>`
      return
    }
    box.innerHTML = `
      <p class="form-hint">対象期間：${escapeHtml(from)}〜${escapeHtml(to)}</p>
      <div class="table-scroll">
        <table class="quota-table">
          <thead><tr><th>園児</th><th>日数</th><th>延長</th><th>料金</th></tr></thead>
          <tbody>
            ${rows
              .map(
                (r) =>
                  `<tr><td>${escapeHtml(childName(r.childId))}</td><td>${r.days}日</td><td>${r.minutes}分（${r.blocks}単位）</td><td>${formatYen(r.fee)}</td></tr>`,
              )
              .join("")}
          </tbody>
          <tfoot><tr><th>合計</th><th>${rows.reduce((s, r) => s + r.days, 0)}日</th><th>${totalMin}分</th><th>${formatYen(totalFee)}</th></tr></tfoot>
        </table>
      </div>
      <div class="btn-row card-actions">
        <button type="button" class="btn btn-sm" id="btn-copy-extended">集計結果をコピー</button>
      </div>
    `
    document.getElementById("btn-copy-extended").addEventListener("click", () => {
      const lines = rows.map(
        (r) =>
          `${childName(r.childId)}：${r.days}日／延長${r.minutes}分（${r.blocks}単位）／${formatYen(r.fee)}`,
      )
      copyToClipboard(
        `【延長保育 集計】${from}〜${to}\n${lines.join("\n")}\n合計：${formatYen(totalFee)}`,
        "集計結果をコピーしました",
      )
    })
  }

  const TAB_FUNCS = [renderAttendanceTab, renderContactTab, renderNoticeTab]

  const CSV_SETS = [
    {
      key: "children",
      label: "園児名簿CSV",
      headers: [
        "ID",
        "お名前",
        "ふりがな",
        "クラス",
        "保護者",
        "緊急連絡先",
        "アレルギー・配慮",
        "通常お迎え",
      ],
      rows: () =>
        state.children.map((c) => [
          c.id,
          c.name,
          c.kana,
          c.className,
          c.guardian,
          c.tel,
          c.allergy,
          c.usualPickup,
        ]),
    },
    {
      key: "attendance",
      label: "登降園記録CSV",
      headers: ["ID", "日付", "園児名", "出欠", "登園", "降園", "延長分", "備考"],
      rows: () =>
        [...state.attendance]
          .sort((a, b) => (a.date < b.date ? 1 : -1))
          .map((a) => [
            a.id,
            a.date,
            childName(a.childId),
            a.status,
            a.arriveTime,
            a.leaveTime,
            extraMinutes(a.leaveTime),
            a.note,
          ]),
    },
    {
      key: "contacts",
      label: "連絡帳CSV",
      headers: [
        "ID",
        "日付",
        "園児名",
        "記入者",
        "体温",
        "機嫌",
        "食事",
        "午睡分",
        "排便",
        "連絡事項",
      ],
      rows: () =>
        state.contacts.map((n) => [
          n.id,
          n.date,
          childName(n.childId),
          n.from,
          n.temp,
          n.mood,
          n.meal,
          n.napMin,
          n.stool,
          n.memo,
        ]),
    },
    {
      key: "notices",
      label: "お知らせ下書きCSV",
      headers: ["ID", "件名", "配信対象", "配信予定日", "状態", "本文"],
      rows: () => state.notices.map((n) => [n.id, n.title, n.target, n.sendDate, n.status, n.body]),
    },
    {
      key: "extended",
      label: "延長保育集計CSV",
      headers: ["園児名", "延長日数", "延長分合計", "課金単位数", "延長保育料(円)"],
      rows: () =>
        extendedSummary().map((r) => [childName(r.childId), r.days, r.minutes, r.blocks, r.fee]),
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
