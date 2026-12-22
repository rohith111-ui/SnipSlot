"use client";

import { useEffect, useState } from "react";
import { getBookings, updateBookingStatus, getServices } from "../../../lib/store";
import AdminShell from "../adminShell";
import styles from "../adminShell.module.css";

type Booking = {
  id: string;
  customerName: string;
  phone: string;
  date: string;
  startTime: string;
  durationMin: number;
  total: number;
  status: string;
  serviceIds: string[];
  note?: string;
    history?: {
    status: string;
    at: string;
    note: string;
    }[];
};
type Service = {
  id: string;
  name: string;
};


export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  // Rejection and feedback
  const [rejectingId, setRejectingId] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [message, setMessage] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [services, setServices] = useState<Service[]>([]);
  const selectedBooking = bookings.find(
    (booking) => booking.id === selectedId
  );
  const selectedServiceIds = Array.isArray(selectedBooking?.serviceIds)
    ? selectedBooking.serviceIds
    : [];
  const selectedServices = services.filter((service) =>
    selectedServiceIds.includes(service.id)
  );

  useEffect(() => {
    function loadBookings() {
      setBookings(getBookings());
      const loadedServices = getServices();
      setServices(Array.isArray(loadedServices) ? loadedServices : []);
    }

    const timer = window.setTimeout(loadBookings, 0);

    window.addEventListener("storage", loadBookings);
    window.addEventListener("focus", loadBookings);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", loadBookings);
      window.removeEventListener("focus", loadBookings);
    };
  }, []);

  function changeStatus(
    id: string,
    status: "confirmed" | "rejected" | "completed" | "no-show",
    reason = ""
  ) {
    if (status === "rejected" && !reason.trim()) {
      setMessage("Enter a reason before rejecting the booking.");
      return;
    }

    const result = updateBookingStatus(id, status, {
      rejectReason: reason,
    });

    if (!result.ok) {
      setMessage(result.error || "Unable to update booking.");
      return;
    }

    setBookings(getBookings());
    setRejectingId("");
    setRejectReason("");

    setMessage(
      status === "confirmed"
        ? "Booking accepted successfully."
        : "Booking rejected successfully."
    );
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setDateFilter("");
  }

  const filteredBookings = bookings.filter((booking) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      booking.customerName.toLowerCase().includes(searchText) ||
      booking.id.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "all" || booking.status === statusFilter;

    const matchesDate =
      !dateFilter || booking.date === dateFilter;

    return matchesSearch && matchesStatus && matchesDate;
  });

  return (
    <AdminShell>
      <h1>Manage bookings</h1>
      <p>View and manage salon appointments.</p>

      {/* Filters */}
      <section className={styles.filters}>
        <label>
          Search
          <input
            type="search"
            placeholder="Customer name or booking ID"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <label>
          Status
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no-show">No-show</option>
          </select>
        </label>

        <label>
          Date
          <input
            type="date"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
          />
        </label>

        <button
          type="button"
          className={styles.clearButton}
          onClick={clearFilters}
        >
          Clear filters
        </button>
      </section>

      {/* Booking count */}
      <p>
        Showing {filteredBookings.length} of {bookings.length} bookings
      </p>

      {/* Bookings table */}
      {filteredBookings.length === 0 ? (
        <p>No bookings match your filters.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Phone</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.id}</td>
                  <td>{booking.customerName}</td>
                  <td>{booking.phone}</td>
                  <td>{booking.date}</td>
                  <td>{booking.startTime}</td>
                  <td>{booking.status}</td>
                  <td>₹{booking.total}</td>

                  <td>
                    {booking.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          className={styles.accept}
                          onClick={() =>
                            changeStatus(booking.id, "confirmed")
                          }
                        >
                          Accept
                        </button>

                        <button
                          type="button"
                          className={styles.reject}
                          onClick={() => {
                            setRejectingId(booking.id);
                            setRejectReason("");
                            setMessage("");
                          }}
                        >
                          Reject
                        </button>
                      </>
                    ) : booking.status === "confirmed" ? (
                      <>
                        <button
                          type="button"
                          className={styles.accept}
                          onClick={() =>
                            changeStatus(booking.id, "completed")
                          }
                        >
                          Completed
                        </button>

                      </>
                    ) : null}
                    <button
                      type="button"
                      className={styles.clearButton}
                      onClick={() => setSelectedId(booking.id)}
                    >
                      View details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rejectingId && (
        <div
          className={styles.overlay}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setRejectingId("");
              setRejectReason("");
            }
          }}
        >
          <section
            className={styles.rejectDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-dialog-title"
          >
            <h2 id="reject-dialog-title">Reject booking</h2>

            <label>
              Reason for rejection
              <textarea
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                placeholder="Enter a reason"
                rows={4}
                autoFocus
              />
            </label>

            <div className={styles.rejectDialogActions}>
              <button
                type="button"
                className={styles.clearButton}
                onClick={() => {
                  setRejectingId("");
                  setRejectReason("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className={styles.reject}
                disabled={!rejectReason.trim()}
                onClick={() =>
                  changeStatus(rejectingId, "rejected", rejectReason.trim())
                }
              >
                Confirm rejection
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Feedback */}
      {message && <p role="status">{message}</p>}
      {selectedBooking && (
        <div
          className={styles.overlay}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedId("");
          }}
        >
            <aside
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Booking details"
            onKeyDown={(event) => {
              if (event.key === "Escape") setSelectedId("");
            }}
            >
            <button
                type="button"
                className={styles.clearButton}
                onClick={() => setSelectedId("")}
                autoFocus
            >
                Close
            </button>

            <h2>Booking details</h2>

            <p>Booking ID - {selectedBooking.id}</p>
            <p>Customer - {selectedBooking.customerName}</p>
            <p>Phone - {selectedBooking.phone}</p>
            <p>Date - {selectedBooking.date}</p>
            <p>Time - {selectedBooking.startTime}</p>
            <p>Duration - {selectedBooking.durationMin} min</p>
            <p>Status - {selectedBooking.status}</p>
            <p>Amount - ₹{selectedBooking.total}</p>
            <p>Note - {selectedBooking.note || "No note"}</p>
            <p>serviceIds - {selectedBooking.serviceIds}</p>
            <div>
                <h3>Selected services</h3>
                {selectedServices.length > 0 ? (
                  selectedServices.map((service) => (
                    <p key={service.id}>{service.name}</p>
                  ))
                ) : (
                  <p>No services found.</p>
                )}
              </div>
            <h3>Status history</h3>
            {selectedBooking.history?.map((entry, index) => (
                <div key={index}>
                <strong>{entry.status}</strong>
                <p>{entry.note}</p>
                <small>{new Date(entry.at).toLocaleString()}</small>
                </div>
            ))}
            </aside>
        </div>
        )}
    </AdminShell>
  );
}