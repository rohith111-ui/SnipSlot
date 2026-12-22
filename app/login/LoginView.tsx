"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ensureSeeded, getCurrentUser, saveCurrentUser } from "../../lib/store";
import styles from "./LoginPage.module.css";

const DEMO_OTP = ["1", "2", "3", "4"];

export default function LoginView() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", ""]);
  const [name, setName] = useState("");
  const [showNameField, setShowNameField] = useState(false);
  const [error, setError] = useState("");

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const isExpanded = Boolean(error || showNameField || name.length > 0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      ensureSeeded();
      const existingUser = getCurrentUser();
      if (existingUser?.phone) {
        setPhone(existingUser.phone);
        if (existingUser.name) {
          setName(existingUser.name);
        }
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPhone(digitsOnly);
    setError("");
  }

  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const nextOtp = [...otp];
    nextOtp[index] = digit;
    setOtp(nextOtp);
    setError("");

    if (digit && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (phone.length !== 10) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    const enteredOtp = otp.join("");
    const expectedOtp = DEMO_OTP.join("");

    if (enteredOtp !== expectedOtp) {
      setError("Enter the 4-digit OTP 1234 to continue.");
      return;
    }

    const existing = getCurrentUser();
    const savedName = existing?.phone === phone ? existing?.name : "";
    const finalName = (name || savedName || "").trim();

    if (!finalName) {
      setShowNameField(true);
      setError("New here? Enter your name to complete login.");
      return;
    }

    saveCurrentUser({
      name: finalName,
      phone,
    });

    router.push("/");
  }

  return (
    <div className={styles.page}>
      <svg
        className={styles.insightsWave}
        viewBox="0 0 300 110"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 100 C40 90 55 30 110 42 S180 104 220 54 S270 20 300 30" />
        <path d="M0 108 C60 84 90 72 130 78 S210 50 245 45 S280 55 300 10" />
      </svg>
      <div
        className={`${styles.container} ${
          isExpanded ? styles.containerExpanded : ""
        }`}
      >
        <div>
          <div className={styles.brandHeader} style = {{marginTop :"15px"}}>
            
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/FullLogo1.png"
              alt="SnipSlot logo"
              className={styles.brandBadge}
            />
            <span className={styles.brandName}>Sni<span className={styles.porange}>p</span>Slot</span>
          </div>


          <div className={styles.hero}>
            <h1 className={styles.title}>Your chair is<br /><h1 className={styles.waiting}>waiting.</h1></h1>
            <p className={styles.subtitle}>
              Book a slot in under a minute. Verify your number and you are in.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className={styles.card} noValidate >
          <div className={styles.fieldGroup}>
            <label htmlFor="phone-input" className={styles.label}>
              Phone number
            </label>
            <div className={styles.phoneRow}>
              <span className={styles.countryCode}>+91</span>
              <input
                id="phone-input"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={handlePhoneChange}
                placeholder="90144 3XXXX"
                className={styles.phoneInput}
                maxLength={10}
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Enter OTP</label>
            <div className={styles.otpRow}>
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  aria-label={`OTP digit ${idx + 1}`}
                  className={styles.otpBox}
                />
              ))}
            </div>
            <p className={styles.hint}>
              New here? We will ask your name after verifying.
            </p>
          </div>

          {(showNameField || name.length > 0) && (
            <div className={styles.fieldGroup}>
              <label htmlFor="customer-name" className={styles.label}>
                Your name
              </label>
              <input
                id="customer-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                placeholder="Enter your name"
                className={styles.nameInput}
              />
            </div>
          )}

          {error && <p className={styles.error}>{error}</p>}

          <button type="submit" className={styles.submitBtn}>
            Verify and continue
          </button>
        </form>
      </div>
    </div>
  );
}
