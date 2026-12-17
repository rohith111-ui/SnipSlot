"use client";

import { useEffect, useState } from "react";
import { getServices } from "../../lib/store";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./bookingStatus.module.css";
import { ArrowLeft } from "lucide-react";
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
    const [hour, minute] = time.split(":").map(Number);
    const suffix = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 || 12;
    return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export default function BookingStatusPage() {
    return (
        <main className={styles.page}>
    <div className={styles.shell}>
            <Link href="/pick-slot" className={styles.backButton} aria-label="Back to services">
            <ArrowLeft size={20} />
            </Link>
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
      <h1 className={styles.title}>
        Booking <br /><span className={styles.accent}>Status.</span>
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
          <h1 className={styles.slotdetails}>
                Slot details
            </h1>
          </div>
        </main>

    );
}