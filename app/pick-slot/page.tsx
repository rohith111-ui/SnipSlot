"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  Home,
} from "lucide-react";
import { getAvailableSlots, getSchedule, getServices } from "../../lib/store";
import styles from "./PickSlot.module.css";

type Service = {
  id: string;
  name: string;
  price: number;
  durationMin: number;
  active: boolean;
};

type Slot = { time: string; available: boolean };
type WorkingHours = { open: string; close: string; closed?: boolean };
type Schedule = {
  slotLengthMin?: number;
  workingHours?: Record<string, WorkingHours>;
};

const SELECTED_SERVICES_KEY = "snipslot_selected_service_ids";
const BOOKING_DRAFT_KEY = "snipslot_booking_draft";
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`);
}

function minutesFromTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function timeAtMinutes(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export default function PickSlotPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [dates, setDates] = useState<Date[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedTime, setSelectedTime] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const router = useRouter();
  const durationMin = services.reduce(
    (total, service) => total + service.durationMin,
    0
  );
  const bookingDuration = durationMin || 30;
  const totalPrice = services.reduce((total, service) => total + service.price, 0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const rawIds = sessionStorage.getItem(SELECTED_SERVICES_KEY);
      const ids: unknown = rawIds ? JSON.parse(rawIds) : [];
      const selectedIds = Array.isArray(ids)
        ? ids.filter((id): id is string => typeof id === "string")
        : [];
      const availableServices: Service[] = getServices();
      setServices(
        availableServices.filter(
          (service) => selectedIds.includes(service.id) && service.active
        )
      );
      setSchedule(getSchedule());

      const today = new Date();
      const nextDates = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(today);
        date.setHours(0, 0, 0, 0);
        date.setDate(today.getDate() + index);
        return date;
      });
      setDates(nextDates);
      setSelectedDate(toDateKey(nextDates[0]));
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
  if (!selectedDate) return;

  function refreshAvailability() {
    setSchedule(getSchedule());
    setSlots(getAvailableSlots(selectedDate, bookingDuration));
    setSelectedTime("");
  }

  const timer = window.setTimeout(refreshAvailability, 0);

  window.addEventListener("storage", refreshAvailability);
  window.addEventListener("focus", refreshAvailability);

  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("storage", refreshAvailability);
    window.removeEventListener("focus", refreshAvailability);
  };
}, [selectedDate, bookingDuration]);

  const selectedDateObject = selectedDate ? dateFromKey(selectedDate) : null;
  const dayHours =
    selectedDateObject && schedule?.workingHours
      ? schedule.workingHours[DAY_KEYS[selectedDateObject.getDay()]]
      : undefined;
  const slotLength = schedule?.slotLengthMin || 30;
  const selectedStart = selectedTime ? minutesFromTime(selectedTime) : -1;

  function reviewBooking() {
    if (!selectedTime || !selectedDate || services.length === 0) return;
    sessionStorage.setItem(
      BOOKING_DRAFT_KEY,
      JSON.stringify({
        serviceIds: services.map((service) => service.id),
        date: selectedDate,
        startTime: selectedTime,
        durationMin: bookingDuration,
      })
    );
    router.push("/ReviewConfirm");
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href="/services" className={styles.backButton} aria-label="Back to services">
            <ArrowLeft size={28} />
          </Link>
          <Link href="/" className={styles.brand} aria-label="SnipSlot home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/FullLogo1.png" alt="" />
            <span>
              Sni<span className={styles.brandAccent}>p</span>Slot
            </span>
          </Link>
        </header>

        <section className={styles.intro}>
          <h1>
            Pick a <span>slot.</span>
          </h1>
          <p className={styles.introText}>
            Choose a date from the next 7 days and an available time slot.
          </p>
        </section>

        <svg
          className={styles.wave}
          viewBox="0 0 700 74"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M2 50 C115 48 165 4 282 8 S403 74 510 42 S624 8 698 10" />
          <path d="M2 62 C115 60 165 25 282 26 S403 76 510 54 S624 28 698 30" />
        </svg>

        <section className={styles.dateSection} aria-labelledby="date-title">
          <h2 id="date-title">Select date</h2>
          <p className={styles.sectionHint}>Next 7 days from today</p>
          <div className={styles.dateList}>
            {dates.map((date) => {
              const dateKey = toDateKey(date);
              const active = dateKey === selectedDate;
              return (
                <button
                  type="button"
                  key={dateKey}
                  className={`${styles.dateButton} ${active ? styles.activeDate : ""}`}
                  aria-pressed={active}
                  onClick={() => setSelectedDate(dateKey)}
                >
                  <span>{date.toLocaleDateString("en-US", { weekday: "short" })}</span>
                  <strong>{date.getDate()}</strong>
                </button>
              );
            })}
          </div>
          {selectedDateObject && (
            <h3 className={styles.selectedDateTitle}>
              {selectedDateObject.toLocaleDateString("en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </h3>
          )}
        </section>

        <section className={styles.slotsSection} aria-labelledby="slots-title">
          <h2 id="slots-title">
            Available slots ({slotLength} min each)
          </h2>
          <p className={styles.sectionHint}>
            {dayHours && !dayHours.closed
              ? `Salon open ${formatTime(dayHours.open)} - ${formatTime(dayHours.close)}`
              : "Salon closed"}
          </p>
          <div className={styles.slotGrid}>
            {slots.map((slot) => {
              const slotStart = minutesFromTime(slot.time);
              const inSelectedRange =
                selectedStart >= 0 &&
                slotStart >= selectedStart &&
                slotStart < selectedStart + bookingDuration;
              const isStart = selectedTime === slot.time;
              return (
                <button
                  type="button"
                  key={slot.time}
                  className={`${styles.slotButton} ${
                    !slot.available ? styles.unavailableSlot : ""
                  } ${inSelectedRange ? styles.selectedSlot : ""}`}
                  disabled={!slot.available || services.length === 0}
                  aria-pressed={isStart}
                  onClick={() => {
                    setSelectedTime(slot.time);
                    setStatusMessage("");
                  }}
                >
                  {formatTime(slot.time)}
                  {isStart && <span className={styles.selectedCheck}><Check size={14} /></span>}
                </button>
              );
            })}
          </div>
          {slots.length === 0 && dayHours && !dayHours.closed && (
            <p className={styles.noSlots}>No slots are available on this date.</p>
          )}
          <div className={styles.legend}>
            <span><i className={styles.legendSelected} />Selected</span>
            <span><i className={styles.legendAvailable} />Available</span>
            <span><i className={styles.legendUnavailable} />Full / past</span>
          </div>
        </section>

        <section className={styles.bookingSummary} aria-label="Selected slot details">
          <p className={styles.summaryLabel}>Selected slot details</p>
          {selectedTime && selectedDateObject ? (
            <>
              <h2>
                {selectedDateObject.toLocaleDateString("en-US", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
                {" · "}
                {formatTime(selectedTime)} –{" "}
                {formatTime(timeAtMinutes(selectedStart + bookingDuration))}
              </h2>
              <p className={styles.summaryDetails}>
                {services.length
                  ? `${services.map((service) => service.name).join(" & ")} · ${bookingDuration} min · ₹${totalPrice}`
                  : "Choose services to continue"}
              </p>
            </>
          ) : (
            <>
              <h2>Select a time to continue</h2>
              <p className={styles.summaryDetails}>
                {services.length
                  ? `${services.map((service) => service.name).join(" & ")} · ${bookingDuration} min · ₹${totalPrice}`
                  : "Choose services first"}
              </p>
            </>
          )}
          <button
            type="button"
            className={styles.reviewButton}
            disabled={!selectedTime || services.length === 0}
            onClick={reviewBooking}
          >
            Review booking <ArrowRight size={22} />
          </button>
          {statusMessage && <p className={styles.statusMessage}>{statusMessage}</p>}
        </section>

        <nav className={styles.bottomNav} aria-label="Bottom navigation">
          <Link href="/" className={styles.activeNav}>
            <Home size={21} />
            <span>Home</span>
          </Link>
          <Link href="/bookings">
            <CalendarDays size={21} />
            <span>Bookings</span>
          </Link>
          <Link href="/bookings">
            <Bell size={21} />
            <span>Alerts</span>
          </Link>
        </nav>
      </div>
    </main>
  );
}
