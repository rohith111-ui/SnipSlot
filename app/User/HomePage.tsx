"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./HomePage.module.css";
import {
  HomeIcon,Calendar,BellIcon,ArrowRight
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
    image: "/Hair.jpg",
    count: 3,
  },
  {
    id: "skin",
    title: "Skin",
    subtitle: "Facials",
    href: "/services?category=skin",
    image: "/Skin.jpg",
    count: 1,
  },
  {
    id: "beard",
    title: "Beard",
    subtitle: "Trim, shape",
    href: "/services?category=beard",
    image: "/Beard.jpg",
    count: 1,
  },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatTime12h(time24: string) {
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
  const [user, setUser] = useState<{ name?: string; phone?: string } | null>(null);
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
    const notifications: { read: boolean }[] = getNotifications(activeUser.phone);
    setUnreadCount(notifications.filter((n) => !n.read).length);

    setLoading(false);
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(loadHomeData, 0);

    // Sync across tabs when focus returns or localStorage updates
    window.addEventListener("focus", loadHomeData);
    window.addEventListener("storage", loadHomeData);
    return () => {
      window.clearTimeout(timer);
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
              <Link
                href="/notifications"
                className={styles.notificationButton}
                aria-label={
                  unreadCount
                    ? `Notifications, ${unreadCount} unread`
                    : "Notifications"
                }
              >
                <BellIcon  size = {20}/>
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
            <div className={styles.servicesHeading}>
              <div>
                <h2 className={styles.sectionTitle}>Services</h2>
              </div>
              <Link href="/services" className={styles.viewAllServices}>
                View all services
              </Link>
            </div>

            <div className={styles.serviceGrid}>
              {SERVICE_CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  href={cat.href}
                  className={styles.serviceCard}
                >
                  <div className={styles.serviceImageWrap}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.image}
                      alt={`${cat.title} services`}
                      className={styles.serviceImage}
                    />
                  </div>
                  <div className={styles.serviceDetails}>
                    <span className={styles.serviceTitle}>{cat.title}</span>
                    <span className={styles.serviceSubtitle}>{cat.subtitle}</span>
                    <div className={styles.serviceFooter}>
                      <span className={styles.treatmentCount}>
                        {cat.count} treatments
                      </span>
                      <span className={styles.serviceArrow} aria-hidden="true">
                        <ArrowRight size = {10}/>
                      </span>
                    </div>
                  </div>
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
