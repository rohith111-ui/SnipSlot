"use client";

import { useEffect, useState } from "react";
import { getBookings } from "../../lib/store";
import AdminShell from "./adminShell";
import styles from "./adminShell.module.css";
type Booking = {
  id: string;
  customerName: string;
  date: string;
  startTime: string;
  durationMin: number;
  total: number;
  status: string;
  services?: unknown;
  selectedServices?: unknown;
  serviceNames?: unknown;
};

function getServices(booking: Booking): string[] {
  const value =
    booking.services ?? booking.selectedServices ?? booking.serviceNames;

  if (Array.isArray(value)) {
    return value
      .flatMap((item) =>
        typeof item === "string"
          ? [item]
          : item && typeof item === "object" && "name" in item
            ? [String((item as { name: unknown }).name)]
            : []
      )
      .filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return value
      .split(/[,|]/)
      .map((service) => service.trim())
      .filter(Boolean);
  }

  return [];
}

export default function AdminDashboard() {
    const [bookings, setBookings] = useState<Booking[]>([]);

        const [now, setNow] = useState<Date | null>(null);

        useEffect(() => {
        function loadBookings() {
            setBookings(getBookings());
            setNow(new Date());
        }

        loadBookings();
        window.addEventListener("storage", loadBookings);
        window.addEventListener("focus", loadBookings);

        return () => {
            window.removeEventListener("storage", loadBookings);
            window.removeEventListener("focus", loadBookings);
        };
        }, []);

        if (now === null) {
            return (
                <AdminShell>
                    <h1>Dashboard</h1>
                    <p className={styles.para2}>Loading dashboard…</p>
                </AdminShell>
            );
        }

            const todayKey = now
            ? [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, "0"),
                String(now.getDate()).padStart(2, "0"),
                ].join("-")
            : "";

            const todayBookings = bookings.filter(
            (booking) =>
                booking.date === todayKey &&
       
            ["pending", "confirmed", "completed"].includes(booking.status)
            );

            const pendingRequests = bookings.filter(
            (booking) => booking.status === "pending"
            ).length;

            const expectedRevenue = todayBookings
            .filter((booking) => ["confirmed", "completed"].includes(booking.status))
            .reduce((sum, booking) => sum + booking.total, 0);

            const nextAppointments = bookings
            .filter(
                (booking) =>
                ["pending", "confirmed"].includes(booking.status) &&
                new Date(`${booking.date}T${booking.startTime}:00`).getTime() >= now.getTime()
            )
            .sort((a, b) =>
                `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
            )
            .slice(0, 5);
    return (
    <AdminShell>
      <h1>Dashboard</h1>
      <p className={styles.para2}>Here’s what’s happening at your salon today.</p>
        <div className={styles.metrics}>
        <section className={styles.metricCard}>
            <h2>Today&apos;s bookings</h2>
            <strong>{todayBookings.length}</strong>
        </section>

        <section className={styles.metricCard}>
            <h2>Pending requests</h2>
            <strong>{pendingRequests}</strong>
        </section>

        <section className={styles.metricCard}>
            <h2>Expected revenue</h2>
            <strong>₹{expectedRevenue}</strong>
        </section>

        <section className={styles.metricCard}>
            <h2>Next 5 appointments</h2>
            <strong>{nextAppointments.length}</strong>
        </section>

        </div>
        <section className={styles.appointments}>
  <h2>Upcoming appointments</h2>

  {nextAppointments.length === 0 ? (
    <p>No upcoming appointments.</p>
  ) : (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Customer</th>
          <th>Date &amp; time</th>
          <th>Duration</th>
          <th>Status</th>
          <th>Amount</th>

        </tr>
      </thead>

      <tbody>
        {nextAppointments.map((booking) => (
          <tr key={booking.id}>
            <td>{booking.customerName}</td>
            <td>{booking.date} · {booking.startTime}</td>
            <td>{booking.durationMin} min</td>
            <td>{booking.status}</td>
            <td>₹{booking.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )}
</section>
    </AdminShell>
  );
}