"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Bell, CalendarDays, CheckCircle2, Home, TicketX } from "lucide-react";
import {
  addNotification,
  getBookings,
  getCurrentUser,
  getNotifications,
  markAllNotificationsRead,
} from "../../lib/store";
import styles from "./notifications.module.css";

type Notification = {
  id: string;
  phone: string;
  bookingId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
};

function relativeTime(createdAt: string, nowMs: number) {
  if (!nowMs) return "Just now";
  const elapsed = nowMs - new Date(createdAt).getTime();
  const minutes = Math.max(0, Math.floor(elapsed / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const currentTime = Date.now();
      setNowMs(currentTime);
      const user = getCurrentUser();
      if (!user?.phone) {
        setNotifications([]);
        return;
      }

      const phone = String(user.phone);
      const existing = (getNotifications() as Notification[]).filter(
        (notification) => notification.phone === phone
      );

      getBookings()
        .filter((booking: { phone: string }) => String(booking.phone) === phone)
        .filter((booking: { status: string }) => booking.status === "confirmed")
        .forEach((booking: { id: string; date: string; startTime: string; phone: string }) => {
          const slot = new Date(`${booking.date}T${booking.startTime}:00`);
          const minutesUntil = Math.ceil((slot.getTime() - currentTime) / 60000);
          const alreadyAdded = existing.some(
            (notification) =>
              notification.bookingId === booking.id &&
              notification.title === "Upcoming appointment reminder"
          );

          if (!alreadyAdded && minutesUntil > 0 && minutesUntil <= 60) {
            addNotification({
              phone,
              bookingId: booking.id,
              title: "Upcoming appointment reminder",
              message: `Reminder: your appointment #${booking.id} starts in ${minutesUntil} minute${minutesUntil === 1 ? "" : "s"}.`,
            });
          }
        });

      setNotifications(
        (getNotifications() as Notification[]).filter(
          (notification) => notification.phone === phone
        )
      );
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  function markRead() {
    const user = getCurrentUser();
    if (!user?.phone) return;
    markAllNotificationsRead(String(user.phone));
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, read: true }))
    );
  }

  function alertIcon(title: string) {
    if (title === "Booking cancelled" || title === "Booking rejected") {
      return <TicketX size={25} />;
    }
    if (title === "Upcoming appointment reminder") {
      return <Bell size={25} />;
    }
    return <CheckCircle2 size={25} />;
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.topBar}>
          <Link href="/" className={styles.circleButton} aria-label="Go back">
            <ArrowLeft size={20} />
          </Link>
          <Link href="/" className={styles.brand} aria-label="SnipSlot home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/FullLogo1.png" alt="" className={styles.brandMark} />
            <span>Sni<span>p</span>Slot</span>
          </Link>
          <button type="button" className={styles.bellWrap} aria-label="Mark alerts read" onClick={markRead}>
            <Bell size={23} />
            {notifications.some((notification) => !notification.read) && <i />}
          </button>
        </header>

        <section className={styles.heading}>
          <h1>Your<br /><strong>alerts.</strong></h1>
          <p>Stay Updated</p>
        </section>

        <svg className={styles.wave} viewBox="0 0 440 56" role="presentation" aria-hidden="true">
          <path d="M2 42 C78 50 112 1 198 17 C278 31 298 51 438 34" />
          <path d="M2 48 C84 60 116 35 203 29 C278 24 306 45 438 23" />
        </svg>

        <section className={styles.alertList} aria-label="Alerts">
          {notifications.length === 0 ? (
            <p className={styles.empty}>No alerts yet.</p>
          ) : (
            notifications.map((notification) => (
              <article className={styles.alertCard} key={notification.id}>
                <span className={styles.icon}>{alertIcon(notification.title)}</span>
                <div className={styles.alertBody}>
                  <div className={styles.alertTitleRow}>
                    <h2>{notification.title}</h2>
                    <time>{relativeTime(notification.createdAt, nowMs)}</time>
                  </div>
                  <p>{notification.message}</p>
                  {notification.bookingId && (
                    <Link
                      href={`/BookingStatus?bookingId=${encodeURIComponent(notification.bookingId)}`}
                      className={styles.detailsLink}
                    >
                      View booking details →
                    </Link>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
        {notifications.length > 0 && (
          <button type="button" className={styles.markReadButton} onClick={markRead}>
            Mark all read
          </button>
        )}
      </div>

      <nav className={styles.bottomNav} aria-label="Primary navigation">
        <Link href="/"><Home size={20} /><span>Home</span></Link>
        <Link href="/bookings"><CalendarDays size={20} /><span>Bookings</span></Link>
        <Link href="/notifications" className={styles.activeNav}><Bell size={20} /><span>Alerts</span></Link>
      </nav>
    </main>
  );
}
