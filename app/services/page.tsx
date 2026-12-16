 "use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock4, Plus, } from "lucide-react";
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

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setServices(getServices().filter((service: Service) => service.active));
  }, []);

  const visibleServices = services.filter((service) => {
    const matchesCategory =
      category === "all" || service.category === category;
    const matchesSearch = service.name
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchesCategory && matchesSearch;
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
              <img
                className={styles.serviceImage}
                src={serviceImages[service.id] || "/FullLogo1.png"}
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
                <button type="button" className={styles.addButton}>
                    <span>Add</span>
                   <Plus size={20} />
                </button>
              </div>
            </article>
          ))}
        </section>

        <button type="button" className={styles.pickSlotButton}>
          <span>Pick a slot</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </main>
  );
}