 "use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock4, Bell, CalendarDays, Home, ArrowRight } from "lucide-react";
import { getServices } from "../../lib/store";
import styles from "./Services.module.css";

type Service = {
  id: string;
  name: string;
  category: string;
  price: number;
  durationMin: number;
  description: string;
  active: boolean;
  image?: string;
};

const CATEGORIES = ["all", "hair", "skin", "beard"];

const serviceImages: Record<string, string> = {
  s1: "/Hair.jpg",
  s2: "/HairSpa.jpg",
  s3: "/Beard.jpg",
  s4: "/Headmassage.jpg",
  s5: "/Skin.jpg",
  s6: "/Skin.jpg",
  s7: "/Skin.jpg",
};

const SELECTED_SERVICES_KEY = "snipslot_selected_service_ids";

export default function ServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setServices(getServices().filter((service: Service) => service.active));
      const savedIds = sessionStorage.getItem(SELECTED_SERVICES_KEY);
      if (savedIds) {
        const parsedIds: unknown = JSON.parse(savedIds);
        if (Array.isArray(parsedIds) && parsedIds.every((id) => typeof id === "string")) {
          setSelectedIds(parsedIds);
        }
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
      function refreshServices() {
        setServices(
          getServices().filter((service: Service) => service.active)
        );
      }

      window.addEventListener("storage", refreshServices);
      window.addEventListener("focus", refreshServices);

      return () => {
        window.removeEventListener("storage", refreshServices);
        window.removeEventListener("focus", refreshServices);
      };
    }, []);

  function toggleService(id: string) {
    const nextIds = selectedIds.includes(id)
      ? selectedIds.filter((selectedId) => selectedId !== id)
      : [...selectedIds, id];
    setSelectedIds(nextIds);
    sessionStorage.setItem(SELECTED_SERVICES_KEY, JSON.stringify(nextIds));
  }

  function goToPickSlot() {
    if (!selectedIds.length) return;
    sessionStorage.setItem(SELECTED_SERVICES_KEY, JSON.stringify(selectedIds));
    router.push("/pick-slot");
  }

  const visibleServices = services.filter((service) => {
    const matchesCategory =
      category === "all" || service.category === category;
    return matchesCategory;
  });

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.titleRow}>
            <Link href="/" className={styles.backButton} aria-label="Back to home">
              <ArrowLeft size={30} strokeWidth={1.8} />
            </Link>
            <h1>Services</h1>
          </div>
        </header>
        <nav className={styles.categories} aria-label="Service categories">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              className={`${styles.category} ${
                category === item ? styles.activeCategory : ""
              }`}
              onClick={() => setCategory(item)}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </button>
          ))}
        </nav>

        <section className={styles.serviceList}>
          {visibleServices.map((service) => (
            <article className={styles.serviceCard} key={service.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={styles.serviceImage}
              src={service.image || serviceImages[service.id] || "/FullLogo1.png"}
                alt=""
              />
              <div className={styles.serviceInfo}>
                <h2>{service.name}</h2>
                <p className={styles.duration}>
                  <Clock4 size={20} strokeWidth={1.8} />
                  <span>Duration {service.durationMin} min</span>
                </p>
              </div>
              <div className={styles.serviceAction}>
                <strong>₹{service.price}</strong>
                <button
                  type="button"
                  className={styles.addButton}
                  aria-pressed={selectedIds.includes(service.id)}
                  onClick={() => toggleService(service.id)}
                >
                    <span>{selectedIds.includes(service.id) ? "Remove" : "Add"}</span>
                </button>
              </div>
            </article>
          ))}
        </section>

        <button
          type="button"
          className={styles.pickSlotButton}
          disabled={!selectedIds.length}
          onClick={goToPickSlot}
        >
          <span>
            {selectedIds.length
              ? `Pick a slot`
              : "Add a service to continue"}
          </span>
          <span aria-hidden="true"><ArrowRight size={20} /></span>
        </button>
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