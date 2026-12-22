"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  Clock3,
  Home,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteBooking, getBookings, getCurrentUser, getServices } from "../../lib/store";
import styles from "./Bookings.module.css";

type Booking = {
  id: string;
  title: string;
  summary: string;
  date: string;
  status: "Pending" | "Confirmed" | "Other";
  serviceIds: string[];
};

type StoredBooking = {
  id: string;
  serviceIds: string[];
  date: string;
  startTime: string;
  durationMin: number;
  total: number;
  status: string;
  phone: string;
};

type Service = {
  id: string;
  name: string;
};

function formatTime(time: string) {
  const [hourValue, minute] = time.split(":").map(Number);
  const hour = hourValue % 12 || 12;
  return `${hour}:${String(minute).padStart(2, "0")} ${hourValue >= 12 ? "PM" : "AM"}`;
}

function formatBookingDate(date: string, startTime: string, durationMin: number) {
  const start = new Date(`${date}T${startTime}:00`);
  const end = new Date(start.getTime() + durationMin * 60_000);
  const dateText = start.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `${dateText} • ${formatTime(startTime)} - ${formatTime(
    `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`
  )}`;
}

export default function BookingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [storedBookings, setStoredBookings] = useState<StoredBooking[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNowMs(Date.now());
      const user = getCurrentUser();
      if (!user?.phone) {
        setStoredBookings([]);
        setServices(getServices());
        return;
      }
      const phone = String(user.phone).replace(/\D/g, "");
      const phoneBookings = getBookings().filter(
        (booking: StoredBooking) =>
          String(booking.phone || "").replace(/\D/g, "") === phone
      );
      setStoredBookings(phoneBookings);
      setServices(getServices());
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  function rebook(booking: Booking) {
    sessionStorage.setItem(
      "snipslot_selected_service_ids",
      JSON.stringify(booking.serviceIds)
    );
    router.push("/pick-slot");
  }

  async function cancelBooking(bookingId: string) {
    if (!window.confirm("Cancel Booking")) return;
    const result = await deleteBooking(bookingId);
    if (!result.ok) {
      window.alert(result.error || "Unable to cancel booking.");
      return;
    }
    setStoredBookings((current) => current.filter((booking) => booking.id !== bookingId));
    window.alert("Booking cancelled successfully.");
  }

  const bookings = useMemo<Booking[]>(() => {
    const serviceNames = new Map(services.map((service) => [service.id, service.name]));

    return storedBookings.map((booking) => {
      const names = booking.serviceIds
        .map((id) => serviceNames.get(id))
        .filter((name): name is string => Boolean(name));
      const status =
        booking.status === "pending"
          ? "Pending"
          : booking.status === "confirmed"
            ? "Confirmed"
            : "Other";

      return {
        id: booking.id,
        title: names.join(" & ") || "Salon services",
        summary: `${names.length} ${names.length === 1 ? "service" : "services"} • ${booking.durationMin} min • Total ₹${booking.total}`,
        date: formatBookingDate(booking.date, booking.startTime, booking.durationMin),
        status,
        serviceIds: booking.serviceIds,
      };
    });
  }, [services, storedBookings]);

  const upcomingBookings = bookings.filter((booking) => {
    const stored = storedBookings.find((item) => item.id === booking.id);
    if (!stored) return false;
    const bookingDate = new Date(`${stored.date}T${stored.startTime}:00`);
    return nowMs > 0 && bookingDate.getTime() >= nowMs &&
      !["completed", "cancelled", "rejected", "no-show"].includes(stored.status);
  });
  const pastBookings = bookings.filter((booking) => {
    const stored = storedBookings.find((item) => item.id === booking.id);
    if (!stored) return false;
    const bookingDate = new Date(`${stored.date}T${stored.startTime}:00`);
    return ["completed", "cancelled", "rejected", "no-show"].includes(stored.status) ||
      (nowMs > 0 && bookingDate.getTime() < nowMs);
  });
  const visibleBookings = tab === "upcoming" ? upcomingBookings : pastBookings;

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.topBar}>
          <Link href="/" className={styles.circleButton} aria-label="Go back">
            <ArrowLeft size={20} strokeWidth={1.8} />
          </Link>

          <Link href="/" className={styles.brand} aria-label="SnipSlot home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/FullLogo1.png" alt="" className={styles.brandMark} />
            <span>
              Sni<span>p</span>Slot
            </span>
          </Link>
        </header>

        <section className={styles.heading}>
         
          <h1>
            My
            <br />
            <strong>bookings.</strong>
          </h1>
           <p>Your Appointments</p>
        </section>

        <svg
          className={styles.wave}
          viewBox="0 0 440 56"
          role="presentation"
          aria-hidden="true"
        >
          <path d="M2 42 C78 50 112 1 198 17 C278 31 298 51 438 34" />
          <path d="M2 48 C84 60 116 35 203 29 C278 24 306 45 438 23" />
        </svg>

        <div className={styles.tabs} role="tablist" aria-label="Booking status">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "upcoming"}
            className={tab === "upcoming" ? styles.activeTab : ""}
            onClick={() => setTab("upcoming")}
          >
            Upcoming <span>{upcomingBookings.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "past"}
            className={tab === "past" ? styles.activeTab : ""}
            onClick={() => setTab("past")}
          >
            Past <span>{pastBookings.length}</span>
          </button>
        </div>

        {tab === "upcoming" ? (
          <section className={styles.bookingList} aria-label="Upcoming bookings">
            {visibleBookings.map((booking) => (
              <article className={styles.bookingCard} key={booking.id}>
                <div className={styles.cardTop}>
                  <span>Booking #{booking.id}</span>
                  <span
                    className={
                      booking.status === "Pending"
                        ? styles.pending
                        : styles.confirmed
                    }
                  >
                    <i aria-hidden="true" />
                    {booking.status}
                  </span>
                </div>
                <h2>{booking.title}</h2>
                <p className={styles.summary}>{booking.summary}</p>
                <p className={styles.date}>
                  <Clock3 size={16} strokeWidth={1.8} />
                  {booking.date}
                </p>

                {booking.status === "Pending" ? (
                  <div className={styles.cardActions}>
                    <button
                      className={styles.cancelButton}
                      type="button"
                      onClick={() => cancelBooking(booking.id)}
                    >
                      Cancel booking
                    </button>
                    <Link
                      href={`/BookingStatus?bookingId=${encodeURIComponent(booking.id)}`}
                      className={styles.TrackButton}
                    >
                      Track status
                    </Link>
                  </div>
                ) : (
                  <div className={styles.cardActions}>
                    <button
                      className={styles.cancelButton}
                      type="button"
                      onClick={() => cancelBooking(booking.id)}
                    >
                      Cancel booking
                    </button>
                    <Link
                      href={`/BookingStatus?bookingId=${encodeURIComponent(booking.id)}`}
                      className={styles.TrackButton}
                    >
                      View details
                    </Link>
                  </div>
                )}
              </article>
            ))}
            {visibleBookings.length === 0 && (
              <p className={styles.emptyState}>No upcoming bookings.</p>
            )}
            <section>
              <p className={styles.cancelNote}>
                        Can be cancelled up to 2 hours before slot.
                      </p>
            </section>

          </section>
          
        ) : (
          <section className={visibleBookings.length > 0 ? styles.bookingList : styles.emptyState}>
            {visibleBookings.length > 0 ? (
              visibleBookings.map((booking) => (
                <article className={styles.bookingCard} key={booking.id}>
                  <div className={styles.cardTop}><span>Booking #{booking.id}</span></div>
                  <h2>{booking.title}</h2>
                  <p className={styles.summary}>{booking.summary}</p>
                  <p className={styles.date}><Clock3 size={16} />{booking.date}</p>
                  <button
                    type="button"
                    className={styles.rebookButton}
                    onClick={() => rebook(booking)}
                  >
                    Rebook
                  </button>
                </article>
              ))
            ) : (
              <p>No past bookings.</p>
            )}
          </section>
        )}
        

      </div>

      <nav className={styles.bottomNav} aria-label="Primary navigation">
        <Link href="/">
          <Home size={20} strokeWidth={1.8} />
          <span>Home</span>
        </Link>
        <Link href="/bookings" className={styles.activeNav}>
          <CalendarDays size={20} strokeWidth={1.8} />
          <span>Bookings</span>
        </Link>
        <Link href="/notifications">
          <Bell size={20} strokeWidth={1.8} />
          <span>Alerts</span>
        </Link>
      </nav>
    </main>
  );
}
