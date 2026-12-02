;(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory()
  } else {
    root.BookingLogic = factory()
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict"

  var STORAGE_KEY = "local_booking_app_v1"
  var SCHEMA_VERSION = 1

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj))
  }

  function pad2(n) {
    return String(n).padStart(2, "0")
  }

  function timeToMinutes(timeStr) {
    if (typeof timeStr === "number") return timeStr
    var parts = String(timeStr || "00:00").split(":")
    var h = parseInt(parts[0], 10) || 0
    var m = parseInt(parts[1], 10) || 0
    return h * 60 + m
  }

  function minutesToTime(totalMin) {
    var h = Math.floor(totalMin / 60)
    var m = totalMin % 60
    return pad2(h) + ":" + pad2(m)
  }

  function isOverlapping(startA, endA, startB, endB) {
    var sA = timeToMinutes(startA)
    var eA = timeToMinutes(endA)
    var sB = timeToMinutes(startB)
    var eB = timeToMinutes(endB)
    return sA < eB && sB < eA
  }

  function formatDateYMD(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date(dateObj)
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate())
  }

  function parseDateYMD(ymd) {
    var parts = String(ymd || "").split("-")
    if (parts.length !== 3) return new Date(NaN)
    return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10))
  }

  function getWeekday(ymd) {
    return parseDateYMD(ymd).getDay()
  }

  function addDays(ymd, days) {
    var d = parseDateYMD(ymd)
    d.setDate(d.getDate() + days)
    return formatDateYMD(d)
  }

  function isDateExpired(expiresAt, referenceDateYMD) {
    if (!expiresAt) return false
    var ref = referenceDateYMD || formatDateYMD(new Date())
    return String(expiresAt) < String(ref)
  }

  function normalizePhone(phone) {
    return String(phone || "").replace(/[^0-9]/g, "")
  }

  function normalizeEmail(email) {
    return String(email || "")
      .trim()
      .toLowerCase()
  }

  function generateId(prefix) {
    var rand = Math.random().toString(36).slice(2, 8)
    var ts = Date.now().toString(36)
    return prefix + "_" + ts + "_" + rand
  }

  function generateReservationCode(reservations, dateYMD) {
    var compact = String(dateYMD || "").replace(/-/g, "")
    var prefix = "RES-" + compact + "-"
    var maxSeq = 0
    ;(reservations || []).forEach(function (r) {
      if (r.reservationCode && r.reservationCode.indexOf(prefix) === 0) {
        var seq = parseInt(r.reservationCode.slice(prefix.length), 10)
        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq
      }
    })
    return prefix + String(maxSeq + 1).padStart(3, "0")
  }

  function createEmptyState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      settings: {
        shopName: "さくら整体院＆少人数ヨガ",
        invoiceNumber: "T1234567890123",
        address: "東京都渋谷区〇〇 1-2-3",
        phone: "03-0000-0000",
        openTime: "09:00",
        closeTime: "20:00",
        slotStepMin: 30,
        closedWeekdays: [3],
      },
      staffs: [],
      menus: [],
      customers: [],
      tickets: [],
      reservations: [],
      externalBlocks: [],
    }
  }

  function findNextOpenDate(baseDateYMD, closedWeekdays) {
    var d = baseDateYMD || formatDateYMD(new Date())
    var closed = closedWeekdays || []
    for (var i = 0; i < 14; i++) {
      var candidate = addDays(d, i)
      if (closed.indexOf(getWeekday(candidate)) === -1) {
        return candidate
      }
    }
    return d
  }

  function createSampleData(baseDateYMD) {
    var today = baseDateYMD || formatDateYMD(new Date())
    var tomorrow = addDays(today, 1)
    var sampleDate = findNextOpenDate(tomorrow, [3])
    var expireDate = addDays(today, 180)
    var nowISO = new Date().toISOString()

    return {
      schemaVersion: SCHEMA_VERSION,
      settings: {
        shopName: "さくら整体院＆少人数ヨガ",
        invoiceNumber: "T1234567890123",
        address: "東京都渋谷区桜丘町 1-2-3 さくらビル2F",
        phone: "03-0000-0000",
        openTime: "09:00",
        closeTime: "20:00",
        slotStepMin: 30,
        closedWeekdays: [3],
      },
      staffs: [
        { id: "stf_1", name: "山田 太郎", role: "院長・整体", active: true },
        { id: "stf_2", name: "鈴木 花", role: "整体・ピラティス", active: true },
        { id: "stf_3", name: "佐藤 健", role: "ヨガインストラクター", active: true },
      ],
      menus: [
        {
          id: "mnu_1",
          name: "全身整体 60分",
          durationMin: 60,
          price: 6600,
          taxRate: 10,
          capacity: 1,
          allowStaffChoice: true,
          ticketEligible: true,
          paymentUrl: "https://buy.stripe.com/test_example_seitai",
          meetingUrl: "",
          description: "慢性的な肩こり・腰痛向けの全身バランス調整（個人施術）",
          active: true,
        },
        {
          id: "mnu_2",
          name: "少人数ヨガ 60分",
          durationMin: 60,
          price: 2200,
          taxRate: 10,
          capacity: 2,
          allowStaffChoice: true,
          ticketEligible: true,
          paymentUrl: "",
          meetingUrl: "https://meet.google.com/example-yoga-room",
          description: "定員2名の少人数クラス。満席時は自動繰り上げキャンセル待ちに対応。",
          active: true,
        },
        {
          id: "mnu_3",
          name: "姿勢チェック＆相談 30分",
          durationMin: 30,
          price: 3300,
          taxRate: 10,
          capacity: 1,
          allowStaffChoice: true,
          ticketEligible: false,
          paymentUrl: "",
          meetingUrl: "",
          description: "初回おすすめの姿勢分析とセルフケア提案",
          active: true,
        },
      ],
      customers: [
        {
          id: "cus_1",
          name: "佐藤 花子",
          kana: "サトウ ハナコ",
          phone: "090-1111-2222",
          email: "hanako@example.com",
          memo: "右肩に張りあり。強圧NG。次回は首まわり中心に施術予定。",
          createdAt: nowISO,
        },
        {
          id: "cus_2",
          name: "高橋 健太",
          kana: "タカハシ ケンタ",
          phone: "090-3333-4444",
          email: "kenta@example.com",
          memo: "少人数ヨガに週1回参加中。",
          createdAt: nowISO,
        },
      ],
      tickets: [
        {
          id: "tkt_1",
          customerId: "cus_1",
          name: "整体 5回回数券",
          totalCount: 5,
          remainingCount: 4,
          expiresAt: expireDate,
          price: 30000,
          purchasedAt: today,
          history: [
            {
              at: nowISO,
              delta: -1,
              reason: "予約消化 (RES-" + sampleDate.replace(/-/g, "") + "-001)",
              reservationId: "res_1",
            },
          ],
        },
        {
          id: "tkt_2",
          customerId: "cus_2",
          name: "ヨガ 10回回数券",
          totalCount: 10,
          remainingCount: 10,
          expiresAt: "",
          price: 20000,
          purchasedAt: today,
          history: [],
        },
      ],
      reservations: [
        {
          id: "res_1",
          reservationCode: "RES-" + sampleDate.replace(/-/g, "") + "-001",
          menuId: "mnu_1",
          staffId: "stf_1",
          customerId: "cus_1",
          date: sampleDate,
          startTime: "10:00",
          endTime: "11:00",
          status: "confirmed",
          waitlistPosition: null,
          usedTicketId: "tkt_1",
          wantsTicketId: null,
          paymentMethod: "ticket",
          paymentStatus: "paid",
          note: "腰を中心に希望",
          createdAt: nowISO,
          updatedAt: nowISO,
        },
      ],
      externalBlocks: [
        {
          id: "blk_1",
          staffId: "stf_1",
          date: sampleDate,
          startTime: "13:00",
          endTime: "14:00",
          title: "外部研修（Googleカレンダー取込）",
          source: "ics",
          uid: "sample-event-001@google.com",
        },
      ],
    }
  }

  function getActiveStaffs(state) {
    return (state.staffs || []).filter(function (s) {
      return s.active !== false
    })
  }

  function getMenuById(state, menuId) {
    return (
      (state.menus || []).find(function (m) {
        return m.id === menuId
      }) || null
    )
  }

  function getStaffById(state, staffId) {
    return (
      (state.staffs || []).find(function (s) {
        return s.id === staffId
      }) || null
    )
  }

  function getCustomerById(state, customerId) {
    return (
      (state.customers || []).find(function (c) {
        return c.id === customerId
      }) || null
    )
  }

  function getTicketById(state, ticketId) {
    return (
      (state.tickets || []).find(function (t) {
        return t.id === ticketId
      }) || null
    )
  }

  function getReservationById(state, reservationId) {
    return (
      (state.reservations || []).find(function (r) {
        return r.id === reservationId
      }) || null
    )
  }

  function hasExternalBlockOverlap(state, staffId, date, startMin, endMin) {
    return (state.externalBlocks || []).some(function (b) {
      if (b.date !== date) return false
      if (b.staffId !== staffId && b.staffId !== "all") return false
      return isOverlapping(startMin, endMin, b.startTime, b.endTime)
    })
  }

  function evaluateStaffSlot(state, menu, staffId, date, startTime) {
    var staff = getStaffById(state, staffId)
    if (!staff || staff.active === false) {
      return {
        status: "unavailable",
        label: "× 不可",
        remaining: 0,
        capacity: menu.capacity || 1,
        confirmedCount: 0,
        waitlistCount: 0,
        assignedStaffId: null,
        reason: "スタッフ無効",
      }
    }

    var startMin = timeToMinutes(startTime)
    var endMin = startMin + (menu.durationMin || 60)
    var capacity = Math.max(1, parseInt(menu.capacity, 10) || 1)

    if (hasExternalBlockOverlap(state, staffId, date, startMin, endMin)) {
      return {
        status: "unavailable",
        label: "× 不可",
        remaining: 0,
        capacity: capacity,
        confirmedCount: 0,
        waitlistCount: 0,
        assignedStaffId: null,
        reason: "外部予定ブロック",
      }
    }

    var confirmedSameSlot = []
    var hasConflictingReservation = false
    var waitlistCount = 0

    ;(state.reservations || []).forEach(function (r) {
      if (r.date !== date || r.staffId !== staffId) return
      if (r.status === "cancelled") return

      if (r.status === "waitlisted") {
        if (r.menuId === menu.id && r.startTime === startTime) {
          waitlistCount += 1
        }
        return
      }

      if (r.status === "confirmed") {
        if (!isOverlapping(startMin, endMin, r.startTime, r.endTime)) return
        if (r.menuId === menu.id && r.startTime === startTime) {
          confirmedSameSlot.push(r)
        } else {
          hasConflictingReservation = true
        }
      }
    })

    if (hasConflictingReservation) {
      return {
        status: "unavailable",
        label: "× 不可",
        remaining: 0,
        capacity: capacity,
        confirmedCount: confirmedSameSlot.length,
        waitlistCount: waitlistCount,
        assignedStaffId: null,
        reason: "別枠の予約と重複",
      }
    }

    var confirmedCount = confirmedSameSlot.length
    var remaining = capacity - confirmedCount

    if (remaining > 0) {
      var isFew = capacity > 1 && remaining === 1
      return {
        status: isFew ? "few" : "available",
        label: isFew ? "△ 残りわずか" : "◎ 空き",
        remaining: remaining,
        capacity: capacity,
        confirmedCount: confirmedCount,
        waitlistCount: waitlistCount,
        assignedStaffId: staffId,
        reason: "",
      }
    }

    return {
      status: "waitlist",
      label: "⏳ キャンセル待ち可",
      remaining: 0,
      capacity: capacity,
      confirmedCount: confirmedCount,
      waitlistCount: waitlistCount,
      assignedStaffId: staffId,
      reason: "満席",
    }
  }

  function getSlotAvailability(state, params) {
    var menu = getMenuById(state, params.menuId)
    if (!menu || menu.active === false) {
      return {
        status: "unavailable",
        label: "× 不可",
        remaining: 0,
        capacity: 1,
        confirmedCount: 0,
        waitlistCount: 0,
        assignedStaffId: null,
        reason: "メニュー無効",
      }
    }

    var closedWeekdays = (state.settings && state.settings.closedWeekdays) || []
    if (closedWeekdays.indexOf(getWeekday(params.date)) !== -1) {
      return {
        status: "unavailable",
        label: "× 定休日",
        remaining: 0,
        capacity: menu.capacity || 1,
        confirmedCount: 0,
        waitlistCount: 0,
        assignedStaffId: null,
        reason: "定休日",
      }
    }

    var openMin = timeToMinutes(state.settings.openTime || "09:00")
    var closeMin = timeToMinutes(state.settings.closeTime || "20:00")
    var startMin = timeToMinutes(params.startTime)
    var endMin = startMin + (menu.durationMin || 60)

    if (startMin < openMin || endMin > closeMin) {
      return {
        status: "unavailable",
        label: "× 営業時間外",
        remaining: 0,
        capacity: menu.capacity || 1,
        confirmedCount: 0,
        waitlistCount: 0,
        assignedStaffId: null,
        reason: "営業時間外",
      }
    }

    var isAnyStaff = !params.staffId || params.staffId === "any"
    if (!isAnyStaff) {
      return evaluateStaffSlot(state, menu, params.staffId, params.date, params.startTime)
    }

    var activeStaffs = getActiveStaffs(state)
    if (activeStaffs.length === 0) {
      return {
        status: "unavailable",
        label: "× 不可",
        remaining: 0,
        capacity: menu.capacity || 1,
        confirmedCount: 0,
        waitlistCount: 0,
        assignedStaffId: null,
        reason: "有効スタッフなし",
      }
    }

    var evaluations = activeStaffs.map(function (stf) {
      return evaluateStaffSlot(state, menu, stf.id, params.date, params.startTime)
    })

    var availableList = evaluations.filter(function (ev) {
      return ev.status === "available" || ev.status === "few"
    })

    if (availableList.length > 0) {
      var totalRemaining = availableList.reduce(function (sum, ev) {
        return sum + ev.remaining
      }, 0)
      var first = availableList[0]
      var fewFlag = totalRemaining === 1 && (activeStaffs.length > 1 || (menu.capacity || 1) > 1)
      return {
        status: fewFlag ? "few" : "available",
        label: fewFlag ? "△ 残りわずか" : "◎ 空き",
        remaining: totalRemaining,
        capacity: (menu.capacity || 1) * activeStaffs.length,
        confirmedCount: first.confirmedCount,
        waitlistCount: first.waitlistCount,
        assignedStaffId: first.assignedStaffId,
        reason: "",
      }
    }

    var waitlistList = evaluations.filter(function (ev) {
      return ev.status === "waitlist"
    })
    if (waitlistList.length > 0) {
      var chosen = waitlistList[0]
      return {
        status: "waitlist",
        label: "⏳ キャンセル待ち可",
        remaining: 0,
        capacity: chosen.capacity,
        confirmedCount: chosen.confirmedCount,
        waitlistCount: chosen.waitlistCount,
        assignedStaffId: chosen.assignedStaffId,
        reason: "満席",
      }
    }

    return {
      status: "unavailable",
      label: "× 不可",
      remaining: 0,
      capacity: menu.capacity || 1,
      confirmedCount: 0,
      waitlistCount: 0,
      assignedStaffId: null,
      reason: "空き枠なし",
    }
  }

  function generateDaySlots(state, params) {
    var menu = getMenuById(state, params.menuId)
    if (!menu || menu.active === false) return []

    var closedWeekdays = (state.settings && state.settings.closedWeekdays) || []
    if (closedWeekdays.indexOf(getWeekday(params.date)) !== -1) {
      return []
    }

    var openMin = timeToMinutes(state.settings.openTime || "09:00")
    var closeMin = timeToMinutes(state.settings.closeTime || "20:00")
    var step = Math.max(5, parseInt(state.settings.slotStepMin, 10) || 30)
    var dur = Math.max(5, parseInt(menu.durationMin, 10) || 60)
    var slots = []

    for (var m = openMin; m + dur <= closeMin; m += step) {
      var startTime = minutesToTime(m)
      var endTime = minutesToTime(m + dur)
      var avail = getSlotAvailability(state, {
        menuId: params.menuId,
        staffId: params.staffId,
        date: params.date,
        startTime: startTime,
      })
      slots.push({
        date: params.date,
        startTime: startTime,
        endTime: endTime,
        status: avail.status,
        label: avail.label,
        remaining: avail.remaining,
        capacity: avail.capacity,
        confirmedCount: avail.confirmedCount,
        waitlistCount: avail.waitlistCount,
        assignedStaffId: avail.assignedStaffId,
        reason: avail.reason,
      })
    }

    return slots
  }

  function getDateSummaryStatus(state, params) {
    var closedWeekdays = (state.settings && state.settings.closedWeekdays) || []
    if (closedWeekdays.indexOf(getWeekday(params.date)) !== -1) {
      return { status: "closed", mark: "休", label: "定休日" }
    }
    var slots = generateDaySlots(state, params)
    if (slots.length === 0) {
      return { status: "unavailable", mark: "×", label: "不可" }
    }
    if (
      slots.some(function (s) {
        return s.status === "available"
      })
    ) {
      return { status: "available", mark: "◎", label: "空き" }
    }
    if (
      slots.some(function (s) {
        return s.status === "few"
      })
    ) {
      return { status: "few", mark: "△", label: "残りわずか" }
    }
    if (
      slots.some(function (s) {
        return s.status === "waitlist"
      })
    ) {
      return { status: "waitlist", mark: "⏳", label: "待ち可" }
    }
    return { status: "unavailable", mark: "×", label: "不可" }
  }

  function isTicketUsable(ticket, referenceDateYMD) {
    if (!ticket) return false
    if ((ticket.remainingCount || 0) < 1) return false
    if (isDateExpired(ticket.expiresAt, referenceDateYMD)) return false
    return true
  }

  function getUsableTicketsForCustomer(state, customerId, referenceDateYMD) {
    return (state.tickets || []).filter(function (t) {
      return t.customerId === customerId && isTicketUsable(t, referenceDateYMD)
    })
  }

  function findCustomerByContact(state, phone, email) {
    var normPhone = normalizePhone(phone)
    var normEmail = normalizeEmail(email)
    if (!normPhone && !normEmail) return null
    return (
      (state.customers || []).find(function (c) {
        if (normPhone && normalizePhone(c.phone) === normPhone) return true
        if (normEmail && normalizeEmail(c.email) === normEmail) return true
        return false
      }) || null
    )
  }

  function issueTicket(state, payload) {
    var next = deepClone(state)
    var customer = getCustomerById(next, payload.customerId)
    if (!customer) return { ok: false, error: "顧客が見つかりません。" }
    var totalCount = parseInt(payload.totalCount, 10)
    if (isNaN(totalCount) || totalCount < 1) {
      return { ok: false, error: "回数は1以上で指定してください。" }
    }
    var name = String(payload.name || "").trim()
    if (!name) return { ok: false, error: "回数券名称を入力してください。" }

    var ticket = {
      id: generateId("tkt"),
      customerId: customer.id,
      name: name,
      totalCount: totalCount,
      remainingCount: totalCount,
      expiresAt: String(payload.expiresAt || "").trim(),
      price: Math.max(0, parseInt(payload.price, 10) || 0),
      purchasedAt: payload.purchasedAt || formatDateYMD(new Date()),
      history: [],
    }
    next.tickets.push(ticket)
    return { ok: true, state: next, ticket: ticket }
  }

  function adjustTicketCount(state, ticketId, delta, reason, reservationId, nowISO) {
    var next = deepClone(state)
    var ticket = getTicketById(next, ticketId)
    if (!ticket) return { ok: false, error: "回数券が見つかりません。" }
    var newRemaining = (ticket.remainingCount || 0) + delta
    if (newRemaining < 0) {
      return { ok: false, error: "残数が0未満になるため調整できません。" }
    }
    if (newRemaining > ticket.totalCount) {
      ticket.totalCount = newRemaining
    }
    ticket.remainingCount = newRemaining
    ticket.history = ticket.history || []
    ticket.history.push({
      at: nowISO || new Date().toISOString(),
      delta: delta,
      reason: reason || (delta > 0 ? "手動加算" : "手動減算"),
      reservationId: reservationId || null,
    })
    return { ok: true, state: next, ticket: ticket }
  }

  function createReservation(state, payload) {
    var next = deepClone(state)
    var nowISO = payload.nowISO || new Date().toISOString()
    var refDate = payload.referenceDateYMD || nowISO.slice(0, 10)

    var menu = getMenuById(next, payload.menuId)
    if (!menu || menu.active === false) {
      return { ok: false, error: "指定されたメニューが見つかりません。" }
    }

    var availability = getSlotAvailability(next, {
      menuId: payload.menuId,
      staffId: payload.staffId,
      date: payload.date,
      startTime: payload.startTime,
    })

    if (availability.status === "unavailable" || !availability.assignedStaffId) {
      return {
        ok: false,
        error: "選択された日時は予約できません（" + (availability.reason || "不可") + "）。",
      }
    }

    var customer = null
    if (payload.customerId) {
      customer = getCustomerById(next, payload.customerId)
      if (!customer) return { ok: false, error: "指定された顧客が見つかりません。" }
    } else if (payload.customer) {
      var cName = String(payload.customer.name || "").trim()
      var cPhone = String(payload.customer.phone || "").trim()
      var cEmail = String(payload.customer.email || "").trim()
      if (!cName) return { ok: false, error: "お名前を入力してください。" }
      if (!cPhone && !cEmail)
        return { ok: false, error: "電話番号またはメールアドレスを入力してください。" }

      customer = findCustomerByContact(next, cPhone, cEmail)
      if (!customer) {
        customer = {
          id: generateId("cus"),
          name: cName,
          kana: String(payload.customer.kana || "").trim(),
          phone: cPhone,
          email: cEmail,
          memo: "",
          createdAt: nowISO,
        }
        next.customers.push(customer)
      } else {
        if (!customer.kana && payload.customer.kana)
          customer.kana = String(payload.customer.kana).trim()
        if (!customer.email && cEmail) customer.email = cEmail
        if (!customer.phone && cPhone) customer.phone = cPhone
      }
    } else {
      return { ok: false, error: "顧客情報が指定されていません。" }
    }

    var assignedStaffId = availability.assignedStaffId
    var isWaitlist = availability.status === "waitlist"
    var ticketId = payload.ticketId || null
    var ticket = null

    if (ticketId) {
      if (!menu.ticketEligible) {
        return { ok: false, error: "このメニューは回数券に対応していません。" }
      }
      ticket = getTicketById(next, ticketId)
      if (!ticket || ticket.customerId !== customer.id) {
        return { ok: false, error: "指定された回数券は利用できません。" }
      }
      if (!isTicketUsable(ticket, refDate)) {
        return {
          ok: false,
          error: "残数不足または有効期限切れのため、この回数券は利用できません。",
        }
      }
    }

    var startMin = timeToMinutes(payload.startTime)
    var endTime = minutesToTime(startMin + (menu.durationMin || 60))
    var code = generateReservationCode(next.reservations, payload.date)
    var resId = generateId("res")

    var waitlistPosition = null
    if (isWaitlist) {
      var maxPos = 0
      next.reservations.forEach(function (r) {
        if (
          r.status === "waitlisted" &&
          r.menuId === menu.id &&
          r.date === payload.date &&
          r.startTime === payload.startTime &&
          r.staffId === assignedStaffId
        ) {
          if ((r.waitlistPosition || 0) > maxPos) maxPos = r.waitlistPosition
        }
      })
      waitlistPosition = maxPos + 1
    }

    var usedTicketId = null
    var wantsTicketId = null
    var paymentMethod = payload.paymentMethod || "onsite"
    var paymentStatus = "unpaid"

    if (!isWaitlist && ticket) {
      ticket.remainingCount -= 1
      ticket.history = ticket.history || []
      ticket.history.push({
        at: nowISO,
        delta: -1,
        reason: "予約消化 (" + code + ")",
        reservationId: resId,
      })
      usedTicketId = ticket.id
      paymentMethod = "ticket"
      paymentStatus = "paid"
    } else if (isWaitlist && ticket) {
      wantsTicketId = ticket.id
      paymentMethod = "ticket"
      paymentStatus = "unpaid"
    }

    var reservation = {
      id: resId,
      reservationCode: code,
      menuId: menu.id,
      staffId: assignedStaffId,
      customerId: customer.id,
      date: payload.date,
      startTime: payload.startTime,
      endTime: endTime,
      status: isWaitlist ? "waitlisted" : "confirmed",
      waitlistPosition: waitlistPosition,
      usedTicketId: usedTicketId,
      wantsTicketId: wantsTicketId,
      paymentMethod: paymentMethod,
      paymentStatus: paymentStatus,
      note: String(payload.note || "").trim(),
      createdAt: nowISO,
      updatedAt: nowISO,
    }

    next.reservations.push(reservation)

    return {
      ok: true,
      state: next,
      reservation: reservation,
      customer: customer,
      ticket: ticket,
    }
  }

  function cancelReservation(state, reservationId, nowISO) {
    var next = deepClone(state)
    var ts = nowISO || new Date().toISOString()
    var refDate = ts.slice(0, 10)
    var target = getReservationById(next, reservationId)
    if (!target) return { ok: false, error: "予約が見つかりません。" }
    if (target.status === "cancelled") return { ok: false, error: "すでにキャンセル済みです。" }

    var wasConfirmed = target.status === "confirmed"
    var refundedTicket = null
    var promotedReservation = null
    var promotionWarning = null

    target.status = "cancelled"
    target.waitlistPosition = null
    target.updatedAt = ts

    if (wasConfirmed && target.usedTicketId) {
      var ticket = getTicketById(next, target.usedTicketId)
      if (ticket) {
        var nextRemaining = Math.min(ticket.totalCount, (ticket.remainingCount || 0) + 1)
        var actualDelta = nextRemaining - (ticket.remainingCount || 0)
        ticket.remainingCount = nextRemaining
        ticket.history = ticket.history || []
        ticket.history.push({
          at: ts,
          delta: actualDelta > 0 ? actualDelta : 0,
          reason: "キャンセル返還 (" + target.reservationCode + ")",
          reservationId: target.id,
        })
        refundedTicket = ticket
      }
    }

    var waitlistedSameSlot = next.reservations
      .filter(function (r) {
        return (
          r.status === "waitlisted" &&
          r.menuId === target.menuId &&
          r.date === target.date &&
          r.startTime === target.startTime &&
          r.staffId === target.staffId
        )
      })
      .sort(function (a, b) {
        return (a.waitlistPosition || 9999) - (b.waitlistPosition || 9999)
      })

    if (wasConfirmed && waitlistedSameSlot.length > 0) {
      var firstWaiting = waitlistedSameSlot.shift()
      firstWaiting.status = "confirmed"
      firstWaiting.waitlistPosition = null
      firstWaiting.updatedAt = ts

      if (firstWaiting.wantsTicketId) {
        var wTicket = getTicketById(next, firstWaiting.wantsTicketId)
        if (wTicket && isTicketUsable(wTicket, refDate)) {
          wTicket.remainingCount -= 1
          wTicket.history = wTicket.history || []
          wTicket.history.push({
            at: ts,
            delta: -1,
            reason: "キャンセル待ち繰り上げ消化 (" + firstWaiting.reservationCode + ")",
            reservationId: firstWaiting.id,
          })
          firstWaiting.usedTicketId = wTicket.id
          firstWaiting.paymentMethod = "ticket"
          firstWaiting.paymentStatus = "paid"
        } else {
          firstWaiting.usedTicketId = null
          firstWaiting.paymentMethod = "onsite"
          firstWaiting.paymentStatus = "unpaid"
          promotionWarning =
            "繰り上げ確定した予約の希望回数券が残数不足または期限切れのため、店頭決済へ切替えました。"
        }
      }
      promotedReservation = firstWaiting
    }

    waitlistedSameSlot.forEach(function (r, idx) {
      r.waitlistPosition = idx + 1
      r.updatedAt = ts
    })

    return {
      ok: true,
      state: next,
      cancelledReservation: target,
      refundedTicket: refundedTicket,
      promotedReservation: promotedReservation,
      promotionWarning: promotionWarning,
    }
  }

  function calculateInvoiceTax(price, taxRate) {
    var total = Math.max(0, Math.round(Number(price) || 0))
    var rate = Number(taxRate)
    if (isNaN(rate) || rate < 0) rate = 10
    var tax = Math.floor((total * rate) / (100 + rate))
    var net = total - tax
    return {
      total: total,
      taxRate: rate,
      tax: tax,
      net: net,
    }
  }

  function parseICSDateTime(rawValue) {
    var val = String(rawValue || "").trim()
    var mDateOnly = val.match(/^(\d{4})(\d{2})(\d{2})$/)
    if (mDateOnly) {
      return {
        date: mDateOnly[1] + "-" + mDateOnly[2] + "-" + mDateOnly[3],
        time: null,
        isAllDay: true,
      }
    }

    var mDateTime = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/)
    if (!mDateTime) return null

    var y = parseInt(mDateTime[1], 10)
    var mo = parseInt(mDateTime[2], 10)
    var d = parseInt(mDateTime[3], 10)
    var hh = parseInt(mDateTime[4], 10)
    var mm = parseInt(mDateTime[5], 10)
    var ss = parseInt(mDateTime[6] || "0", 10)
    var isUtc = Boolean(mDateTime[7])

    if (isUtc) {
      var dt = new Date(Date.UTC(y, mo - 1, d, hh, mm, ss))
      return {
        date: formatDateYMD(dt),
        time: pad2(dt.getHours()) + ":" + pad2(dt.getMinutes()),
        isAllDay: false,
      }
    }

    return {
      date: mDateTime[1] + "-" + mDateTime[2] + "-" + mDateTime[3],
      time: mDateTime[4] + ":" + mDateTime[5],
      isAllDay: false,
    }
  }

  function parseICS(icsText, staffId) {
    var normalized = String(icsText || "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
    var unfolded = normalized.replace(/\n[ \t]/g, "")
    var lines = unfolded.split("\n")

    var events = []
    var current = null

    lines.forEach(function (line) {
      var trimmed = line.trim()
      if (trimmed === "BEGIN:VEVENT") {
        current = {}
        return
      }
      if (trimmed === "END:VEVENT") {
        if (current && current.dtstart) {
          var startParsed = parseICSDateTime(current.dtstart)
          var endParsed = current.dtend ? parseICSDateTime(current.dtend) : null
          if (startParsed) {
            var startTime = startParsed.isAllDay ? "00:00" : startParsed.time
            var endTime = startParsed.isAllDay
              ? "23:59"
              : endParsed && endParsed.time
                ? endParsed.time
                : minutesToTime(timeToMinutes(startTime) + 60)
            events.push({
              id: generateId("blk"),
              staffId: staffId || "all",
              date: startParsed.date,
              startTime: startTime,
              endTime: endTime,
              title: (current.summary || "外部予定").replace(/\\,/g, ",").replace(/\\n/g, " "),
              source: "ics",
              uid: current.uid || "",
            })
          }
        }
        current = null
        return
      }
      if (!current) return

      var colonIdx = line.indexOf(":")
      if (colonIdx === -1) return
      var rawKey = line.slice(0, colonIdx).toUpperCase()
      var value = line.slice(colonIdx + 1).trim()
      var baseKey = rawKey.split(";")[0]

      if (baseKey === "DTSTART") current.dtstart = value
      else if (baseKey === "DTEND") current.dtend = value
      else if (baseKey === "SUMMARY") current.summary = value
      else if (baseKey === "UID") current.uid = value
    })

    return events
  }

  function importICSBlocks(state, icsText, staffId) {
    var next = deepClone(state)
    var parsed = parseICS(icsText, staffId)
    var existingUids = {}
    ;(next.externalBlocks || []).forEach(function (b) {
      if (b.uid) existingUids[b.uid] = true
    })

    var addedBlocks = []
    var skippedCount = 0

    parsed.forEach(function (ev) {
      if (ev.uid && existingUids[ev.uid]) {
        skippedCount += 1
        return
      }
      if (ev.uid) existingUids[ev.uid] = true
      next.externalBlocks.push(ev)
      addedBlocks.push(ev)
    })

    return {
      ok: true,
      state: next,
      addedCount: addedBlocks.length,
      skippedCount: skippedCount,
      addedBlocks: addedBlocks,
    }
  }

  function escapeICSText(str) {
    return String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;")
  }

  function formatICSTimestampLocal(dateYMD, timeHM) {
    var d = String(dateYMD || "").replace(/-/g, "")
    var t = String(timeHM || "00:00").replace(/:/g, "") + "00"
    return d + "T" + t
  }

  function generateReservationICS(state, reservationId) {
    var res = getReservationById(state, reservationId)
    if (!res) return ""
    var menu = getMenuById(state, res.menuId)
    var staff = getStaffById(state, res.staffId)
    var customer = getCustomerById(state, res.customerId)
    var shopName = (state.settings && state.settings.shopName) || "予約管理"

    var now = new Date()
    var dtstamp =
      now.getUTCFullYear() +
      pad2(now.getUTCMonth() + 1) +
      pad2(now.getUTCDate()) +
      "T" +
      pad2(now.getUTCHours()) +
      pad2(now.getUTCMinutes()) +
      pad2(now.getUTCSeconds()) +
      "Z"

    var summary = (menu ? menu.name : "ご予約") + "（" + shopName + "）"
    var descParts = [
      "予約番号: " + res.reservationCode,
      "お客様: " + (customer ? customer.name : ""),
      "担当: " + (staff ? staff.name : ""),
    ]
    if (menu && menu.meetingUrl) descParts.push("オンラインURL: " + menu.meetingUrl)
    if (res.note) descParts.push("メモ: " + res.note)

    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//KarteYoyakuNote//LocalBooking//JP",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:" + res.reservationCode + "@local-booking-app",
      "DTSTAMP:" + dtstamp,
      "DTSTART:" + formatICSTimestampLocal(res.date, res.startTime),
      "DTEND:" + formatICSTimestampLocal(res.date, res.endTime),
      "SUMMARY:" + escapeICSText(summary),
      "DESCRIPTION:" + escapeICSText(descParts.join("\n")),
      "LOCATION:" + escapeICSText((state.settings && state.settings.address) || ""),
      "END:VEVENT",
      "END:VCALENDAR",
    ]

    return lines.join("\r\n")
  }

  function buildConfirmationMessage(state, reservationId) {
    var res = getReservationById(state, reservationId)
    if (!res) return ""
    var menu = getMenuById(state, res.menuId)
    var staff = getStaffById(state, res.staffId)
    var customer = getCustomerById(state, res.customerId)
    var shop = state.settings || {}

    var statusText =
      res.status === "waitlisted"
        ? "キャンセル待ち受付（待ち順: " + res.waitlistPosition + "番目）"
        : "予約確定"

    var lines = [
      customer ? customer.name + " 様" : "",
      "",
      "【" + (shop.shopName || "ご予約控え") + "】" + statusText + "のお知らせ",
      "予約番号: " + res.reservationCode,
      "メニュー: " + (menu ? menu.name : ""),
      "日時: " + res.date + " " + res.startTime + "〜" + res.endTime,
      "担当: " + (staff ? staff.name : ""),
      "料金: " + (menu ? Number(menu.price).toLocaleString() + "円（税込）" : ""),
    ]
    if (res.usedTicketId) {
      var tkt = getTicketById(state, res.usedTicketId)
      if (tkt)
        lines.push("お支払い: 回数券利用（" + tkt.name + " / 残数 " + tkt.remainingCount + "回）")
    }
    if (menu && menu.paymentUrl) lines.push("事前決済URL: " + menu.paymentUrl)
    if (menu && menu.meetingUrl) lines.push("オンライン参加URL: " + menu.meetingUrl)
    if (shop.phone) lines.push("お問い合わせ: " + shop.phone)

    return lines.join("\n")
  }

  function buildReminderMessage(state, reservationId) {
    var res = getReservationById(state, reservationId)
    if (!res) return ""
    var menu = getMenuById(state, res.menuId)
    var staff = getStaffById(state, res.staffId)
    var customer = getCustomerById(state, res.customerId)
    var shop = state.settings || {}

    var lines = [
      customer ? customer.name + " 様" : "",
      "",
      "いつもご利用ありがとうございます。" + (shop.shopName || "") + "です。",
      "ご予約日時が近づいておりますのでご連絡いたします。",
      "",
      "■ 予約番号: " + res.reservationCode,
      "■ 日時: " + res.date + " " + res.startTime + "〜" + res.endTime,
      "■ メニュー: " + (menu ? menu.name : ""),
      "■ 担当: " + (staff ? staff.name : ""),
    ]
    if (menu && menu.meetingUrl) lines.push("■ オンラインURL: " + menu.meetingUrl)
    if (shop.address) lines.push("■ 場所: " + shop.address)
    lines.push(
      "",
      "お会いできるのを楽しみにしております。変更等ございましたらお気軽にご連絡ください。",
    )
    return lines.join("\n")
  }

  function buildPromotionMessage(state, reservationId) {
    var res = getReservationById(state, reservationId)
    if (!res) return ""
    var menu = getMenuById(state, res.menuId)
    var staff = getStaffById(state, res.staffId)
    var customer = getCustomerById(state, res.customerId)
    var shop = state.settings || {}

    var lines = [
      customer ? customer.name + " 様" : "",
      "",
      (shop.shopName || "") + "です。",
      "キャンセル待ちでお申し込みいただいていた下記のご予約に空きが出たため、ご予約が確定いたしました。",
      "",
      "■ 予約番号: " + res.reservationCode,
      "■ 日時: " + res.date + " " + res.startTime + "〜" + res.endTime,
      "■ メニュー: " + (menu ? menu.name : ""),
      "■ 担当: " + (staff ? staff.name : ""),
    ]
    if (res.usedTicketId) {
      var tkt = getTicketById(state, res.usedTicketId)
      if (tkt) lines.push("■ 回数券: 自動消化済み（残数 " + tkt.remainingCount + "回）")
    }
    if (menu && menu.meetingUrl) lines.push("■ オンラインURL: " + menu.meetingUrl)
    lines.push("", "もしご都合が合わなくなりましたら、お早めにご連絡くださいませ。")
    return lines.join("\n")
  }

  function escapeCSVField(value) {
    var str = value === null || value === undefined ? "" : String(value)
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"'
    }
    return str
  }

  function toCSV(headers, rows) {
    var lines = [headers.map(escapeCSVField).join(",")]
    rows.forEach(function (row) {
      lines.push(row.map(escapeCSVField).join(","))
    })
    return "\uFEFF" + lines.join("\r\n")
  }

  function exportReservationsCSV(state) {
    var headers = [
      "予約番号",
      "日付",
      "開始時刻",
      "終了時刻",
      "ステータス",
      "待ち順",
      "メニュー名",
      "税込金額",
      "担当スタッフ",
      "顧客名",
      "電話番号",
      "支払方法",
      "利用回数券ID",
      "備考",
    ]
    var rows = (state.reservations || []).map(function (r) {
      var menu = getMenuById(state, r.menuId)
      var staff = getStaffById(state, r.staffId)
      var customer = getCustomerById(state, r.customerId)
      return [
        r.reservationCode,
        r.date,
        r.startTime,
        r.endTime,
        r.status,
        r.waitlistPosition !== null ? r.waitlistPosition : "",
        menu ? menu.name : "",
        menu ? menu.price : "",
        staff ? staff.name : "",
        customer ? customer.name : "",
        customer ? customer.phone : "",
        r.paymentMethod,
        r.usedTicketId || "",
        r.note || "",
      ]
    })
    return toCSV(headers, rows)
  }

  function exportCustomersCSV(state) {
    var headers = [
      "顧客ID",
      "氏名",
      "フリガナ",
      "電話番号",
      "メールアドレス",
      "カルテメモ",
      "登録日時",
    ]
    var rows = (state.customers || []).map(function (c) {
      return [
        c.id,
        c.name,
        c.kana || "",
        c.phone || "",
        c.email || "",
        c.memo || "",
        c.createdAt || "",
      ]
    })
    return toCSV(headers, rows)
  }

  function exportTicketsCSV(state) {
    var headers = [
      "回数券ID",
      "顧客名",
      "回数券名",
      "総回数",
      "残回数",
      "有効期限",
      "販売金額",
      "購入日",
    ]
    var rows = (state.tickets || []).map(function (t) {
      var customer = getCustomerById(state, t.customerId)
      return [
        t.id,
        customer ? customer.name : "",
        t.name,
        t.totalCount,
        t.remainingCount,
        t.expiresAt || "無期限",
        t.price,
        t.purchasedAt || "",
      ]
    })
    return toCSV(headers, rows)
  }

  function exportStateJSON(state) {
    return JSON.stringify(state, null, 2)
  }

  function importStateJSON(jsonText) {
    if (typeof jsonText !== "string" || !jsonText.trim()) {
      return { ok: false, error: "JSONデータが空です。" }
    }
    var parsed
    try {
      parsed = JSON.parse(jsonText)
    } catch (e) {
      return { ok: false, error: "JSONの形式が不正です: " + e.message }
    }
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "JSONルートがオブジェクトではありません。" }
    }
    var requiredArrays = [
      "staffs",
      "menus",
      "customers",
      "tickets",
      "reservations",
      "externalBlocks",
    ]
    for (var i = 0; i < requiredArrays.length; i++) {
      if (!Array.isArray(parsed[requiredArrays[i]])) {
        return {
          ok: false,
          error: "必須フィールド「" + requiredArrays[i] + "」が配列ではありません。",
        }
      }
    }
    if (!parsed.settings || typeof parsed.settings !== "object") {
      return { ok: false, error: "必須フィールド「settings」が見つかりません。" }
    }
    parsed.schemaVersion = parsed.schemaVersion || SCHEMA_VERSION
    return { ok: true, state: parsed }
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    deepClone: deepClone,
    timeToMinutes: timeToMinutes,
    minutesToTime: minutesToTime,
    isOverlapping: isOverlapping,
    formatDateYMD: formatDateYMD,
    parseDateYMD: parseDateYMD,
    getWeekday: getWeekday,
    addDays: addDays,
    isDateExpired: isDateExpired,
    normalizePhone: normalizePhone,
    normalizeEmail: normalizeEmail,
    generateId: generateId,
    generateReservationCode: generateReservationCode,
    createEmptyState: createEmptyState,
    createSampleData: createSampleData,
    getActiveStaffs: getActiveStaffs,
    getMenuById: getMenuById,
    getStaffById: getStaffById,
    getCustomerById: getCustomerById,
    getTicketById: getTicketById,
    getReservationById: getReservationById,
    hasExternalBlockOverlap: hasExternalBlockOverlap,
    getSlotAvailability: getSlotAvailability,
    generateDaySlots: generateDaySlots,
    getDateSummaryStatus: getDateSummaryStatus,
    isTicketUsable: isTicketUsable,
    getUsableTicketsForCustomer: getUsableTicketsForCustomer,
    findCustomerByContact: findCustomerByContact,
    issueTicket: issueTicket,
    adjustTicketCount: adjustTicketCount,
    createReservation: createReservation,
    cancelReservation: cancelReservation,
    calculateInvoiceTax: calculateInvoiceTax,
    parseICS: parseICS,
    importICSBlocks: importICSBlocks,
    generateReservationICS: generateReservationICS,
    buildConfirmationMessage: buildConfirmationMessage,
    buildReminderMessage: buildReminderMessage,
    buildPromotionMessage: buildPromotionMessage,
    escapeCSVField: escapeCSVField,
    toCSV: toCSV,
    exportReservationsCSV: exportReservationsCSV,
    exportCustomersCSV: exportCustomersCSV,
    exportTicketsCSV: exportTicketsCSV,
    exportStateJSON: exportStateJSON,
    importStateJSON: importStateJSON,
  }
})
