"use client";

import { useEffect, useState } from "react";
import { deleteBooking, getServices, getBookings } from "../../lib/store";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./bookingStatus.module.css";
import { ArrowLeft, Home ,CalendarDays,Bell, DeleteIcon } from "lucide-react";

type Service = {
  id: string;
  name: string;
  price: number;
};

type Booking = {
  id: string;
  serviceIds: string[];
  date: string;
  startTime: string;
  durationMin: number;
  total: number;
  status: string;
};

export default function BookingStatusPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const bookingId = new URLSearchParams(window.location.search).get("bookingId");
      if (!bookingId) return;

      const savedBooking = getBookings().find((item: Booking) => item.id === bookingId);
      if (!savedBooking) return;

      setBooking(savedBooking);
      setServices(
        getServices().filter((service) =>
          savedBooking.serviceIds.includes(service.id)
        )
      );
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const total = services.reduce((sum, service) => sum + service.price, 0);

  async function cancelBooking() {
    if (!booking) return;
    if (!window.confirm("Cancel this booking? It will be removed.")) return;

    const result = await deleteBooking(booking.id);
    if (!result.ok) {
      setMessage(result.error || "Unable to cancel booking.");
      return;
    }

    window.alert("Booking cancelled successfully.");
    router.push("/bookings");
  }

  const formattedDate = booking
    ? new Date(`${booking.date}T${booking.startTime}:00`).toLocaleString("en-US", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <Link href="/bookings" className={styles.backButton} aria-label="Back to bookings">
          <ArrowLeft size={20} />
        </Link>
        <Link href="/" className={styles.brandHeader} aria-label="SnipSlot home">
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/FullLogo1.png"
              alt="SnipSlot logo"
              className={styles.brandBadge}
            />
          </span>
          <span className={styles.brandName}>
            Sni<span className={styles.porange}>p</span>Slot
          </span>
        </Link>
        <h1 className={styles.title}>
          Booking <br /><span className={styles.accent}>Status.</span>
        </h1>

        <p className={styles.subtitle}>
          Review your services and timing before confirming.
        </p>
        <label className={styles.paymentNotice}>        
        <span>
            <strong className={styles.pending}></strong>
            <i aria-hidden="true" />
            {booking?.status || "pending"}
            
        </span>
        </label>
        <svg
          className={styles.waveDivider}
          viewBox="0 0 300 32"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 24 C42 23 62 8 108 8 S176 27 215 20 S265 7 300 8" />
          <path d="M0 27 C54 27 82 18 123 17 S190 28 228 23 S274 14 300 15" />
        </svg>
        <h1 className={styles.slotdetails}>Slot details</h1>
        <section className={styles.card}>
            {booking && (
            <div className={styles.row} key={booking.id}>
              <span>Booking ID </span>
              <span>{booking.id}</span>
            </div>
          )}

          {services.map((service) => (
            <div className={styles.row} key={service.id}>
             
              <span>{service.name}</span>               
              <span>₹{service.price}</span>
              
            </div>
          ))}
          
          <div>
            <hr className={styles.divider} />
          </div>

          <div className={styles.row}>
            <span>Duration</span>
            <span>{booking?.durationMin} min</span>
          </div>

          {booking && (
            <div className={styles.row}>
              <span>Slot</span>
              <span>{formattedDate}</span>
            </div>
          )}

          <div className={styles.row}>
            <strong>Total amount</strong>
            <strong className={styles.total}>₹{total}</strong>
          </div>
        </section>
        <section>
        <button
            type="button"
            className={styles.cancelButton}
            onClick={cancelBooking}
             > 
            Cancel booking <DeleteIcon size={22}/>
          </button>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={() => router.push("/bookings")}
          >
            <span>My Bookings</span>
          </button>
      </section>
      <section>
        <p className={styles.cancelDes}>Free cancellation up to 2 hours before your slot.</p>
        {message && <p role="alert">{message}</p>}
      </section>
        <nav className={styles.bottomNav} aria-label="Bottom navigation">
          <Link href="/" className={styles.activeNav}>
            <Home size={18} />
            <span>Home</span>
          </Link>
          <Link href="/bookings">
            <CalendarDays size={18} />
            <span>Bookings</span>
          </Link>
          <Link href="/bookings">
            <Bell size={18} />
            <span>Alerts</span>
          </Link>
        </nav>
      </div>
    </main>
  );
}