"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./HomePage.module.css";
import {
  HomeIcon,Calendar,BellIcon
} from "lucide-react";
import {
  getCurrentUser,
  getSchedule,
  getNotifications,
} from "../../lib/store";

const SERVICE_CATEGORIES = [
  {
    id: "hair",
    title: "Hair",
    subtitle: "Cuts, spa",
    href: "/services?category=hair",
    icon: (
      <svg
        className={styles.serviceIcon}
        viewBox="0 0 24 24"
      >
        <circle cx="6" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <line x1="20" y1="4" x2="8.12" y2="15.88" />
        <line x1="14.47" y1="14.48" x2="20" y2="20" />
        <line x1="8.12" y1="8.12" x2="12" y2="12" />
      </svg>
    ),
  },
  {
    id: "skin",
    title: "Skin",
    subtitle: "Facials",
    href: "/services?category=skin",
    icon: (
      <svg
        className={`${styles.serviceIcon} ${styles.roundedServiceIcon}`}
        viewBox="0 0 24 24"
      >
        <path
          d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.364-6.364-1.414 1.414M7.05 16.95l-1.414 1.414m12.728 0-1.414-1.414M7.05 7.05 5.636 5.636M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"
        />
      </svg>
    ),
  },
  {
    id: "beard",
    title: "Beard",
    subtitle: "Trim, shape",
    href: "/services?category=beard",
    icon: (
      <svg
        className={`${styles.serviceIcon} ${styles.roundedServiceIcon}`}
        viewBox="0 0 24 24"
      >
        <path
          d="M4 11c0 4.5 3.5 8 8 8s8-3.5 8-8v-1c-2 1.5-4.5 2-8 2s-6-.5-8-2v1Z"
        />
      </svg>
    ),
  },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatTime12h(time24) {
  if (!time24) return "";
  const [hStr, mStr] = time24.split(":");
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
}

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [todayHours, setTodayHours] = useState("10:00 AM - 8:00 PM");
  const [offerText, setOfferText] = useState(
    "Flat 20% off on Haircut + Beard combos this week"
  );
  const [unreadCount, setUnreadCount] = useState(0);

  const loadHomeData = useCallback(() => {
    const activeUser = getCurrentUser();
    if (!activeUser) {
      router.replace("/login");
      return;
    }

    setUser(activeUser);

    // Load today's schedule hours
    const schedule = getSchedule();
    const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const todayKey = days[new Date().getDay()];
    const dayConfig = schedule?.workingHours?.[todayKey];

    if (dayConfig && !dayConfig.closed) {
      setTodayHours(
        `${formatTime12h(dayConfig.open)} - ${formatTime12h(dayConfig.close)}`
      );
    } else if (dayConfig?.closed) {
      setTodayHours("Closed today");
    }

    if (schedule?.bannerOffer) {
      setOfferText(schedule.bannerOffer);
    }

    // Unread notifications count for bell badge
    const notifications = getNotifications(activeUser.phone);
    setUnreadCount(notifications.filter((n) => !n.read).length);

    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadHomeData();

    // Sync across tabs when focus returns or localStorage updates
    window.addEventListener("focus", loadHomeData);
    window.addEventListener("storage", loadHomeData);
    return () => {
      window.removeEventListener("focus", loadHomeData);
      window.removeEventListener("storage", loadHomeData);
    };
  }, [loadHomeData]);

  if (loading) {
    return (
      <div className={styles.homePage}>
        <div className={`${styles.pageContent} ${styles.loadingContent}`}>
          <div className={styles.loadingPulse}>
            <div className={styles.loadingHeading}>
              <div className={`${styles.skeleton} ${styles.skeletonGreeting}`} />
              <div className={`${styles.skeleton} ${styles.skeletonName}`} />
            </div>
            <div className={`${styles.skeleton} ${styles.skeletonSalon}`} />
            <div className={styles.skeletonGrid}>
              <div className={`${styles.skeleton} ${styles.skeletonService}`} />
              <div className={`${styles.skeleton} ${styles.skeletonService}`} />
              <div className={`${styles.skeleton} ${styles.skeletonService}`} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.homePage}>
      <div className={styles.pageContent}>
        <main className={styles.mainContent}>
          <header className={styles.greetingHeader}>
            <div className={styles.topBar}>
              <Link href="/" className={styles.brandHeader} aria-label="SnipSlot home">
                <span>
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
              <Link
                href="/bookings"
                className={styles.notificationButton}
                aria-label={
                  unreadCount
                    ? `Notifications, ${unreadCount} unread`
                    : "Notifications"
                }
              >
                <svg
                  className={styles.notificationIcon}
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
                </svg>
                {unreadCount > 0 && <span className={styles.notificationDot} />}
              </Link>
            </div>

            <div className={styles.greetingCopy}>
              <p className={styles.greeting}>
                {getGreeting()}, {user?.name || "Guest"}
              </p>
              <h1 className={styles.title}>
                Ready for a
                <br />
                <span className={styles.waiting}>fresh cut.</span>
              </h1>
              <p className={styles.openingHours}>
                <span
                  className={
                    todayHours === "Closed today"
                      ? styles.closedIndicator
                      : styles.openIndicator
                  }
                  aria-hidden="true"
                />
                {todayHours === "Closed today"
                  ? todayHours
                  : `Open today · ${todayHours}`}
              </p>
            </div>
          </header>

          <svg
            className={styles.waveDivider}
            viewBox="0 0 300 32"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 24 C42 23 62 8 108 8 S176 27 215 20 S265 7 300 8" />
            <path d="M0 27 C54 27 82 18 123 17 S190 28 228 23 S274 14 300 15" />
          </svg>

          <section className={styles.salonCard}>
            <p className={styles.offerLabel}>OFFER OF THE WEEK</p>
            <p className={styles.offerText}>{offerText}</p>
            <Link href="/services?category=hair" className={styles.bookNow}>
              Book now
            </Link>
          </section>

          <section className={styles.servicesSection}>
            <h2 className={styles.sectionTitle}>Services</h2>

            <div className={styles.serviceGrid}>
              {SERVICE_CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  href={cat.href}
                  className={styles.serviceCard}
                >
                  <div className={styles.serviceIconWrap}>{cat.icon}</div>
                  <span className={styles.serviceTitle}>{cat.title}</span>
                  <span className={styles.serviceSubtitle}>{cat.subtitle}</span>
                </Link>
              ))}
            </div>
          </section>
        </main>

        {/* Bottom Navigation Bar */}
        <nav
          aria-label="Bottom Navigation"
          className={styles.bottomNav}
        >
          <Link
            href="/"
            className={`${styles.navLink} ${styles.activeNavLink}`}
          >
            <HomeIcon size={20}/>
            <span className={styles.navLabelActive}>Home</span>
          </Link>

          <Link
            href="/bookings"
            className={styles.navLink}
          >
            <Calendar size = {20} />
            <span className={styles.navLabel}>Bookings</span>
          </Link>

          <Link
            href="/bookings"
            className={styles.navLink}
          >
            <BellIcon size = {20} />
            <span className={styles.navLabel}>Alerts</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}
