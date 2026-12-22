import seedData from "@/data/data.json";

const KEYS = {
  SERVICES: "snipslot_services_v1",
  BOOKINGS: "snipslot_bookings_v1",
  SCHEDULE: "snipslot_schedule_v1",
  USER: "snipslot_user_v1",
  ADMIN: "snipslot_admin_v1",
  NOTIFICATIONS: "snipslot_notifications_v1",
};

const ALLOWED_TRANSITIONS = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["completed", "no-show", "cancelled"],
  completed: [],
  "no-show": [],
  rejected: [],
  cancelled: [],
};

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson(key, fallback) {
  if (!isBrowser()) return structuredClone(fallback);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return structuredClone(fallback);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function writeJson(key, value) {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(totalMin) {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function ensureSeeded() {
  if (!isBrowser()) return;
  if (!window.localStorage.getItem(KEYS.SERVICES)) {
    writeJson(KEYS.SERVICES, seedData.services);
  }
  if (!window.localStorage.getItem(KEYS.BOOKINGS)) {
    writeJson(KEYS.BOOKINGS, seedData.bookings);
  }
  if (!window.localStorage.getItem(KEYS.SCHEDULE)) {
    writeJson(KEYS.SCHEDULE, seedData.schedule);
  }
  if (!window.localStorage.getItem(KEYS.NOTIFICATIONS)) {
    writeJson(KEYS.NOTIFICATIONS, []);
  }
}

// --- User & Admin Auth Helpers ---
export function getCurrentUser() {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveCurrentUser(user) {
  writeJson(KEYS.USER, user);
}

export function logoutUser() {
  if (!isBrowser()) return;
  window.localStorage.removeItem(KEYS.USER);
}

export function isAdminLoggedIn() {
  if (!isBrowser()) return false;
  try {
    const raw = window.localStorage.getItem(KEYS.ADMIN);
    return Boolean(raw && JSON.parse(raw)?.loggedIn);
  } catch {
    return false;
  }
}

export function setAdminSession(loggedIn, email = "admin@snipslot.com") {
  writeJson(KEYS.ADMIN, { loggedIn, email });
}

// --- Notifications ---
export function getNotifications(phone = null) {
  const all = readJson(KEYS.NOTIFICATIONS, []);
  if (!phone) return all;
  return all.filter((n) => n.phone === phone);
}

export function addNotification({ phone, bookingId, title, message }) {
  const all = readJson(KEYS.NOTIFICATIONS, []);
  const item = {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    phone,
    bookingId,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  };
  all.unshift(item);
  writeJson(KEYS.NOTIFICATIONS, all);
  return item;
}

export function markAllNotificationsRead(phone) {
  const all = readJson(KEYS.NOTIFICATIONS, []);
  const updated = all.map((n) => (!phone || n.phone === phone ? { ...n, read: true } : n));
  writeJson(KEYS.NOTIFICATIONS, updated);
}

// --- Services ---
export function getServices() {
  ensureSeeded();
  const savedServices = readJson(KEYS.SERVICES, seedData.services);
  const services = Array.isArray(savedServices)
    ? savedServices
    : [...seedData.services];
  const savedIds = new Set(services.map((service) => service.id));
  const missingSeedServices = seedData.services.filter(
    (service) => !savedIds.has(service.id)
  );

  if (missingSeedServices.length || !Array.isArray(savedServices)) {
    const mergedServices = [...services, ...missingSeedServices];
    writeJson(KEYS.SERVICES, mergedServices);
    return mergedServices;
  }

  return services;
}

export function saveService(service) {
  const services = getServices();
  if (service.price <= 0) {
    throw new Error("Price must be greater than 0.");
  }
  if (!service.durationMin || service.durationMin % 30 !== 0) {
    throw new Error("Duration must be a multiple of 30 minutes.");
  }

  const normalized = {
    active: true,
    description: "",
    ...service,
    id: service.id || `s_${Date.now()}`,
  };

  const idx = services.findIndex((s) => s.id === normalized.id);
  if (idx >= 0) {
    services[idx] = { ...services[idx], ...normalized };
  } else {
    services.push(normalized);
  }

  writeJson(KEYS.SERVICES, services);
  return normalized;
}

// --- Schedule & Slot Availability ---
export function getSchedule() {
  ensureSeeded();
  return readJson(KEYS.SCHEDULE, seedData.schedule);
}

export function saveSchedule(schedule) {
  writeJson(KEYS.SCHEDULE, schedule);
  return schedule;
}

export function getAvailableSlots(dateStr, durationMin = 30, ignoreBookingId = null) {
  const schedule = getSchedule();
  const bookings = getBookings();
  const step = schedule.slotLengthMin || 30;
  const neededSlots = Math.max(1, Math.ceil(durationMin / step));

  if (!dateStr || (schedule.holidays || []).includes(dateStr)) {
    return [];
  }

  const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const dayObj = new Date(`${dateStr}T00:00:00`);
  const dayKey = dayNames[dayObj.getDay()];
  const hours = schedule.workingHours?.[dayKey];

  if (!hours || hours.closed) {
    return [];
  }

  const openMin = timeToMinutes(hours.open);
  const closeMin = timeToMinutes(hours.close);

  // Collect busy intervals from active bookings (pending or confirmed)
  const busyIntervals = bookings
    .filter(
      (b) =>
        b.date === dateStr &&
        b.id !== ignoreBookingId &&
        (b.status === "pending" || b.status === "confirmed")
    )
    .map((b) => {
      const start = timeToMinutes(b.startTime);
      return { start, end: start + (b.durationMin || step) };
    });

  // Add break intervals
  for (const brk of schedule.breaks || []) {
    busyIntervals.push({
      start: timeToMinutes(brk.start),
      end: timeToMinutes(brk.end),
    });
  }

  const now = new Date();
  const isToday =
    now.getFullYear() === dayObj.getFullYear() &&
    now.getMonth() === dayObj.getMonth() &&
    now.getDate() === dayObj.getDate();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // Build candidate 30-min slots
  const candidates = [];
  for (let t = openMin; t + step <= closeMin; t += step) {
    const isPast = isToday && t <= nowMin;
    const overlapsBusy = busyIntervals.some((iv) => t < iv.end && t + step > iv.start);
    candidates.push({
      time: minutesToTime(t),
      startMin: t,
      freeSingle: !isPast && !overlapsBusy,
    });
  }

  // A booking of durationMin requires N consecutive free slots
  return candidates.map((slot, idx) => {
    let hasConsecutive = slot.freeSingle;
    if (hasConsecutive && neededSlots > 1) {
      for (let k = 1; k < neededSlots; k++) {
        const next = candidates[idx + k];
        if (!next || !next.freeSingle || next.startMin !== slot.startMin + k * step) {
          hasConsecutive = false;
          break;
        }
      }
    }
    return {
      time: slot.time,
      available: hasConsecutive,
    };
  });
}

// --- Bookings ---
export function getBookings() {
  ensureSeeded();
  return readJson(KEYS.BOOKINGS, seedData.bookings);
}

export function addBooking(booking) {
  // Re-check latest bookings right before saving to prevent double-booking
  const bookings = getBookings();
  const durationMin = booking.durationMin || 30;
  const slots = getAvailableSlots(booking.date, durationMin);
  const chosen = slots.find((s) => s.time === booking.startTime);

  if (!chosen || !chosen.available) {
    return {
      ok: false,
      error: "This slot was just booked, pick another.",
    };
  }

  const nowIso = new Date().toISOString();
  const newBooking = {
    ...booking,
    id: booking.id || `b${Date.now().toString().slice(-5)}`,
    durationMin,
    status: "pending",
    note: booking.note || "",
    rejectReason: "",
    createdAt: nowIso,
    history: [
      { status: "pending", at: nowIso, note: "Booking requested" },
    ],
  };

  bookings.unshift(newBooking);
  writeJson(KEYS.BOOKINGS, bookings);
  return { ok: true, booking: newBooking };
}

export async function persistBookingToData(booking) {
  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      return { ok: false, error: result.error || "Unable to save booking data." };
    }

    return await response.json();
  } catch {
    return { ok: false, error: "Unable to save booking data." };
  }
}

export async function deleteBooking(id) {
  try {
    const cancelledBooking = getBookings().find((booking) => booking.id === id);
    if (cancelledBooking) {
      const slotStart = new Date(
        `${cancelledBooking.date}T${cancelledBooking.startTime}:00`
      );
      const hoursUntilSlot =
        (slotStart.getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursUntilSlot < 2) {
        return {
          ok: false,
          error: "Bookings can only be cancelled up to 2 hours before the slot.",
        };
      }
    }
    const response = await fetch("/api/bookings", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      return { ok: false, error: result.error || "Unable to delete booking." };
    }

    const bookings = getBookings().filter((booking) => booking.id !== id);
    writeJson(KEYS.BOOKINGS, bookings);
    if (cancelledBooking) {
      addNotification({
        phone: cancelledBooking.phone,
        bookingId: cancelledBooking.id,
        title: "Booking cancelled",
        message: `Your booking #${cancelledBooking.id} for ${cancelledBooking.date} at ${cancelledBooking.startTime} has been cancelled.`,
      });
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Unable to delete booking." };
  }
}

export function updateBookingStatus(id, nextStatus, extra = {}) {
  const bookings = getBookings();
  const idx = bookings.findIndex((b) => b.id === id);
  if (idx === -1) {
    return { ok: false, error: "Booking not found." };
  }

  const current = bookings[idx];
  const allowed = ALLOWED_TRANSITIONS[current.status] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      error: `Cannot change status from ${current.status} to ${nextStatus}.`,
    };
  }

  // Enforce 2-hour cancellation cutoff for customer cancellations
  if (nextStatus === "cancelled" && extra.byCustomer) {
    const slotStart = new Date(`${current.date}T${current.startTime}:00`);
    const diffHours = (slotStart.getTime() - Date.now()) / (1000 * 60 * 60);
    if (diffHours < 2) {
      return {
        ok: false,
        error: "Bookings can only be cancelled up to 2 hours before the slot.",
      };
    }
  }

  const nowIso = new Date().toISOString();
  const updated = {
    ...current,
    status: nextStatus,
    rejectReason:
      nextStatus === "rejected"
        ? extra.rejectReason || "Slot unavailable"
        : current.rejectReason || "",
    history: [
      ...(current.history || []),
      {
        status: nextStatus,
        at: nowIso,
        note: extra.rejectReason
          ? `Rejected: ${extra.rejectReason}`
          : `Status updated to ${nextStatus}`,
      },
    ],
  };

  bookings[idx] = updated;
  writeJson(KEYS.BOOKINGS, bookings);

  // Create notification for the user on accept or reject
  if (nextStatus === "confirmed") {
    addNotification({
      phone: updated.phone,
      bookingId: updated.id,
      title: "Booking confirmed",
      message: `Your appointment on ${updated.date} at ${updated.startTime} is confirmed.`,
    });
  } else if (nextStatus === "rejected") {
    addNotification({
      phone: updated.phone,
      bookingId: updated.id,
      title: "Booking rejected",
      message: `Reason: ${updated.rejectReason}`,
    });
  } else if (nextStatus === "cancelled") {
    addNotification({
      phone: updated.phone,
      bookingId: updated.id,
      title: "Booking cancelled",
      message: `Your booking #${updated.id} has been cancelled.`,
    });
  }
  if (nextStatus === "completed" || nextStatus === "no-show") {
    addNotification({
      phone: updated.phone,
      bookingId: updated.id,
      title:
        nextStatus === "completed"
          ? "Booking completed"
          : "Booking marked as no-show",
      message:
        nextStatus === "completed"
          ? `Your booking #${updated.id} has been completed.`
          : `Your booking #${updated.id} was marked as no-show.`,
    });
  }

  return { ok: true, booking: updated };
}
