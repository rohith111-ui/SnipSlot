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

  function updateSlotLength(value: string) {
    setSchedule((current) => {
      if (!current) return current;

      return {
        ...current,
        slotLengthMin: Number(value),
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
        {schedule && (
          <>
            <header className={styles.header}>
              <div>
                <h1>Schedule</h1>
                <p>Working hours, slots, breaks and holidays</p>
              </div>
              <button
                type="button"
                className={styles.saveButton}
                onClick={handleSave}
              >
                Save changes
              </button>
            </header>

            <div className={styles.layout}>
              <section className={`${styles.card} ${styles.workingCard}`}>
                <h2>Working hours</h2>

                <div className={styles.dayList}>
                  {days.map((day) => {
                    const hours = schedule.workingHours[day.key];
                    if (!hours) return null;

                    return (
                      <div key={day.key} className={styles.dayRow}>
                        <strong className={styles.dayName}>{day.name}</strong>

                        <label className={styles.closedLabel}>
                          <input
                            type="checkbox"
                            className={styles.switch}
                            checked={!hours.closed}
                            aria-label={`${day.name} open`}
                            onChange={(e) =>
                              updateDay(day.key, "closed", !e.target.checked)
                            }
                          />
                        </label>

                        {hours.closed ? (
                          <span className={styles.closedText}>Closed</span>
                        ) : (
                          <>
                            <input
                              type="time"
                              className={styles.Worktime2}
                              aria-label={`${day.name} opening time`}
                              value={hours.open}
                              onChange={(e) =>
                                updateDay(day.key, "open", e.target.value)
                              }
                            />
                            <input
                              type="time"
                              className={styles.Worktime2}
                              aria-label={`${day.name} closing time`}
                              value={hours.close}
                              onChange={(e) =>
                                updateDay(day.key, "close", e.target.value)
                              }
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className={styles.rightColumn}>
                <section className={`${styles.card} ${styles.slotCard}`}>
                  <div>
                    <h2>Slot length</h2>
                    <p className={styles.cardSubtitle}>Fixed for all days</p>
                  </div>
                  <select
                    className={styles.slotSelect}
                    aria-label="Slot length"
                    value={schedule.slotLengthMin}
                    onChange={(e) => updateSlotLength(e.target.value)}
                  >
                    <option value="15">15 min</option>
                    <option value="30">30 min</option>
                    <option value="45">45 min</option>
                    <option value="60">60 min</option>
                    <option value="90">90 min</option>
                    <option value="120">120 min</option>
                  </select>
                </section>

                <section className={`${styles.card} ${styles.breakCard}`}>
                  <h2>Break time</h2>
                  {schedule.breaks.map((item, index) => (
                    <div key={index} className={styles.breakRow}>
                      <input
                        type="text"
                        aria-label="Break name"
                        value={item.label}
                        onChange={(e) =>
                          updateBreak(index, "label", e.target.value)
                        }
                      />
                      <div className={styles.breakTimes}>
                        <input
                          type="time"
                          className={styles.breaktime2}
                          aria-label={`${item.label} break start`}
                          value={item.start}
                          onChange={(e) =>
                            updateBreak(index, "start", e.target.value)
                          }
                        />
                        <input
                          type="time"
                          className={styles.breaktime2}
                          aria-label={`${item.label} break end`}
                          value={item.end}
                          onChange={(e) =>
                            updateBreak(index, "end", e.target.value)
                          }
                        />
                        {schedule.breaks.length > 1 && (
                          <button
                            type="button"
                            className={styles.inlineRemove}
                            onClick={() => removeBreak(index)}
                            aria-label={`Remove ${item.label}`}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    className={styles.addButton}
                    onClick={addBreak}
                  >
                    + Add
                  </button>
                </section>

                <section className={`${styles.card} ${styles.holidaysCard}`}>
                  <div className={styles.cardHeading}>
                    <h2>Holidays</h2>
                    <div className={styles.holidayControls}>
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
                        + Add
                      </button>
                    </div>
                  </div>

                  {schedule.holidays.length === 0 && (
                    <p className={styles.emptyText}>No holidays added yet.</p>
                  )}

                  {schedule.holidays.map((date) => (
                    <div key={date} className={styles.holidayItem}>
                      <strong>{new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
                        weekday: "short",
                        day: "2-digit",
                        month: "short",
                      })}</strong>
                      <button
                        type="button"
                        className={styles.inlineRemove}
                        onClick={() => removeHoliday(date)}
                        aria-label={`Remove holiday ${date}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </section>
              </div>
            </div>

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