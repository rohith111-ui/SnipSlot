import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./adminShell.module.css";

export default function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <h2>Snip<span>S</span>lot</h2>
        <p className={styles.para}>Admin Panel</p>

        <nav className={styles.nav}>
          <Link href="/admin"> Dashboard</Link>
          <Link href="/admin/bookings">Bookings</Link>
          <Link href="/admin/services">Services</Link>
          <Link href="/admin/schedule"> Schedule</Link>
        </nav>
      </aside>

      <main className={styles.content}>{children}</main>
    </div>
  );
}