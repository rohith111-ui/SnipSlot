"use client";
import styles from "./adminLogin.module.css";
export default function adminLogin() {
    return (
  <main className={styles.page}>
    <h1  className={styles.title2}> Snip<span className={styles.sorange}>S</span>lot</h1>
    <h1 className={styles.title}>
        Admin <span className={styles.accent}>login.</span>

      </h1>
      <p className={styles.subtitle}>
        Sign in to manage your salon.
      </p>
    <section className={styles.card}>

      

      <form action="/admin">
        <div className={styles.field}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="Enter admin email"
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter password"
            required
          />
        </div>

        <button className={styles.button} type="submit">
          Login
        </button>
      </form>
    </section>
  </main>
);
}