"use client";

import { useEffect, useState } from "react";
import { addBooking, getCurrentUser, getServices, persistBookingToData } from "../../lib/store";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./ReviewConfirm.module.css";
import {
  Home,CalendarDays,Bell,ArrowRight,ArrowLeft
} from "lucide-react";

type Service = {
  id: string;
  name: string;
  price: number;
};

type BookingDraft = {
  serviceIds: string[];
  date: string;
  startTime: string;
  durationMin: number;
};
function formatTime(time: string) {
    const [hour,minute] = time.split(":").map(Number);
    const suffix = hour >= 12 ? "PM":"AM";
    const hour12 = hour %12 || 12;
    return `${hour12}:${String(minute).padStart(2,"0")}
    ${suffix}`;
}
export default function ReviewPage() {
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [payAtSalonAccepted, setPayAtSalonAccepted] = useState(false);
  const router = useRouter();
  const [message, setMessage] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedDraft = sessionStorage.getItem("snipslot_booking_draft");

      if (!savedDraft) return;

      const booking: BookingDraft = JSON.parse(savedDraft);
      setDraft(booking);

      const allServices: Service[] = getServices();
      setServices(
        allServices.filter((service) => booking.serviceIds.includes(service.id))
      );
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);
  const [note, setNote] = useState("");

  const total = services.reduce((sum, service) => sum + service.price, 0);

  if (!draft) {
    return <main><p>No booking draft found. Pick a slot first.</p></main>;
  }
  async function confirmBooking() {
  if (!draft || !payAtSalonAccepted) return;

  const user = getCurrentUser();

  if (!user) {
    router.push("/login");
    return;
  }

  const result = addBooking({
    customerName: user.name,
    phone: user.phone,
    serviceIds: draft.serviceIds,
    date: draft.date,
    startTime: draft.startTime,
    durationMin: draft.durationMin,
    total,
    note,
  });

  if (!result.ok) {
    setMessage(result.error ?? "Unable to create booking.");
    return;
  }

  const persisted = await persistBookingToData(result.booking);
  if (!persisted.ok) {
    setMessage(persisted.error ?? "Booking saved locally, but not to booking data.");
    return;
  }

  sessionStorage.removeItem("snipslot_booking_draft");
  router.push(`/BookingStatus?bookingId=${result.booking.id}`);
}

  return (
  <main className={styles.page}>
    <div className={styles.shell}>
            <Link href="/pick-slot" className={styles.backButton} aria-label="Back to services">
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
        Review &amp; <br /><span className={styles.accent}>confirm.</span>
      </h1>

      <p className={styles.subtitle}>
        Review your services and timing before confirming.
      </p>
      <svg
         className={styles.waveDivider}
            viewBox="0 0 300 32"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 24 C42 23 62 8 108 8 S176 27 215 20 S265 7 300 8" />
            <path d="M0 27 C54 27 82 18 123 17 S190 28 228 23 S274 14 300 15" />
          </svg>


      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Selected services</h2>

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
          <span>{draft.durationMin} min</span>
        </div>
        

        <div className={styles.row}>
          <strong>Total amount</strong>
          <strong className={styles.total}>₹{total}</strong>
        </div>
      </section>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Your slot</h2>
        <p className={styles.YourSlotDes}>
          {new Date(`${draft.date}T00:00:00`).toLocaleDateString("en-US", {
            weekday: "short",
            day: "numeric",
            month: "long",
          })}
          {" · "}
          {formatTime(draft.startTime)} · {draft.durationMin} min
        </p>
        <Link href="/pick-slot" className={styles.changeLink}>
          Change slot
        </Link>
      </section>

      <section className={styles.card}>
        <label className={styles.cardTitle} htmlFor="booking-note">
          Add a note (optional)
        </label>
        <textarea
          id="booking-note"
          className={styles.note}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Anything you'd like to know?"
        />
        
        
      </section>
      <label className={styles.paymentNotice}>
        <input
            type="checkbox"
            checked={payAtSalonAccepted}
            onChange={(event) => setPayAtSalonAccepted(event.target.checked)}
            
        />
        <span>
            <strong>Pay at salon</strong>
            <span>No online payment needed · Pay at the salon counter.</span>
        </span>
        </label>
      <section>
        <button
            type="button"
            className={styles.reviewButton}
            disabled={!payAtSalonAccepted}
            onClick={confirmBooking}
          >
            Confirm booking <ArrowRight size={20} />
          </button>
      {message && <p role="alert">{message}</p>}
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