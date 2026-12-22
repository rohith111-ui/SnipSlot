"use client";

import { useEffect, useState } from "react";
import { getSchedule, saveSchedule } from "../../../lib/store";
import AdminShell from "../adminShell";
import styles from "./schedule.module.css";

type DayHours = {
  open: string;
  close: string;
  closed: boolean;
};

type Break = {
  label: string;
  start: string;
  end: string;
};

type Schedule = {
  slotLengthMin: number;
  workingHours: Record<string, DayHours>;
  breaks: Break[];
  holidays: string[];
  bannerOffer?: string;
};

const days = [
  { key: "mon", name: "Monday" },
  { key: "tue", name: "Tuesday" },
  { key: "wed", name: "Wednesday" },
  { key: "thu", name: "Thursday" },
  { key: "fri", name: "Friday" },
  { key: "sat", name: "Saturday" },
  { key: "sun", name: "Sunday" },
];

export default function AdminSchedule() {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [message, setMessage] = useState("");
  const [holidayDate, setHolidayDate] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSchedule(getSchedule());
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  function updateDay(
    day: string,
    field: keyof DayHours,
    value: string | boolean
  ) {
    setSchedule((current) => {
      if (!current) return current;

      return {
        ...current,
        workingHours: {
          ...current.workingHours,
          [day]: {
            ...current.workingHours[day],
            [field]: value,
          },
        },
      };
    });

    setMessage("");
  }

  function updateBreak(
    index: number,
    field: keyof Break,
    value: string
  ) {
    setSchedule((current) => {
      if (!current) return current;

      return {
        ...current,
        breaks: current.breaks.map((item, i) =>
          i === index ? { ...item, [field]: value } : item
        ),
      };
    });

    setMessage("");
  }

  function addBreak() {
    setSchedule((current) => {
      if (!current) return current;

      return {
        ...current,
        breaks: [
          ...current.breaks,
          { label: "New break", start: "13:00", end: "14:00" },
        ],
      };
    });

    setMessage("");
  }

  function removeBreak(index: number) {
    setSchedule((current) => {
      if (!current) return current;

      return {
        ...current,
        breaks: current.breaks.filter((_, i) => i !== index),
      };
    });

    setMessage("");
  }

  function addHoliday() {
    if (!schedule || !holidayDate) {
      setMessage("Select a holiday date first.");
      return;
    }

    if (schedule.holidays.includes(holidayDate)) {
      setMessage("This holiday already exists.");
      return;
    }

    setSchedule({
      ...schedule,
      holidays: [...schedule.holidays, holidayDate].sort(),
    });

    setHolidayDate("");
    setMessage("");
  }

  function removeHoliday(date: string) {
    setSchedule((current) => {
      if (!current) return current;

      return {
        ...current,
        holidays: current.holidays.filter((item) => item !== date),
      };
    });

    setMessage("");
  }

  function handleSave() {
    if (!schedule) return;

    for (const day of days) {
      const hours = schedule.workingHours[day.key];

      if (!hours) {
        setMessage(`Missing working hours for ${day.name}.`);
        return;
      }

      if (
        !hours.closed &&
        (!hours.open || !hours.close || hours.open >= hours.close)
      ) {
        setMessage(
          `${day.name}: closing time must be after opening time.`
        );
        return;
      }
    }

    for (const item of schedule.breaks) {
      if (!item.label.trim()) {
        setMessage("Enter a name for every break.");
        return;
      }

      if (!item.start || !item.end || item.start >= item.end) {
        setMessage("Break end must be after break start.");
        return;
      }
    }

    try {
      saveSchedule(schedule);
      setMessage("Schedule saved successfully!");
    } catch {
      setMessage("Could not save the schedule. Please try again.");
    }
  }

  return (
    <AdminShell>
      <div className={styles.page}>
        <header className={styles.header}>
          <h1>Schedule</h1>
          <p>Manage salon hours, breaks and holidays.</p>
        </header>

        {schedule && (
          <>
            <section className={styles.card}>
              <h2>Working hours</h2>
              <p>Set your salon opening and closing times.</p>

              {days.map((day) => {
                const hours = schedule.workingHours[day.key];

                if (!hours) return null;

                return (
                  <div key={day.key} className={styles.dayRow}>
                    <strong>{day.name}</strong>

                    <input
                      type="time"
                      aria-label={`${day.name} opening time`}
                      value={hours.open}
                      disabled={hours.closed}
                      onChange={(e) =>
                        updateDay(day.key, "open", e.target.value)
                      }
                    />

                    <span>to</span>

                    <input
                      type="time"
                      aria-label={`${day.name} closing time`}
                      value={hours.close}
                      disabled={hours.closed}
                      onChange={(e) =>
                        updateDay(day.key, "close", e.target.value)
                      }
                    />

                    <label className={styles.closedLabel}>
                      <input
                        type="checkbox"
                        className={styles.switch}
                        checked={hours.closed}
                        onChange={(e) =>
                          updateDay(day.key, "closed", e.target.checked)
                        }
                      />
                      Closed
                    </label>
                  </div>
                );
              })}
            </section>

            <section className={styles.card}>
              <h2>Break times</h2>
              <p>Breaks apply to all working days.</p>

              {schedule.breaks.map((item, index) => (
                <div key={index} className={styles.breakRow}>
                  <input
                    type="text"
                    aria-label="Break name"
                    placeholder="Break name"
                    value={item.label}
                    onChange={(e) =>
                      updateBreak(index, "label", e.target.value)
                    }
                  />

                  <input
                    type="time"
                    aria-label="Break start"
                    value={item.start}
                    onChange={(e) =>
                      updateBreak(index, "start", e.target.value)
                    }
                  />

                  <span>to</span>

                  <input
                    type="time"
                    aria-label="Break end"
                    value={item.end}
                    onChange={(e) =>
                      updateBreak(index, "end", e.target.value)
                    }
                  />

                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={() => removeBreak(index)}
                  >
                    Remove
                  </button>
                </div>
              ))}

              <button
                type="button"
                className={styles.addButton}
                onClick={addBreak}
              >
                + Add break
              </button>
            </section>

            <section className={styles.card}>
              <h2>Holidays</h2>
              <p>Block bookings for a full day.</p>

              <div className={styles.holidayRow}>
                <input
                  type="date"
                  aria-label="Holiday date"
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                />

                <button
                  type="button"
                  className={styles.addButton}
                  onClick={addHoliday}
                >
                  + Add holiday
                </button>
              </div>

              {schedule.holidays.length === 0 && (
                <p>No holidays added yet.</p>
              )}

              {schedule.holidays.map((date) => (
                <div key={date} className={styles.holidayItem}>
                  <strong>{date}</strong>

                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={() => removeHoliday(date)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </section>

            <button
              type="button"
              className={styles.saveButton}
              onClick={handleSave}
            >
              Save Schedule
            </button>

            {message && (
              <p role="status" className={styles.message}>
                {message}
              </p>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}