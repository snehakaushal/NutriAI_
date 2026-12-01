
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API = "http://127.0.0.1:8000";

export default function ReportsPage() {
  const [logs, setLogs] = useState([]);
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadReports() {
      try {
        const user = JSON.parse(
          sessionStorage.getItem("nutriai_user") || "null"
        );

        if (!user?.id) {
          setError("Please log in to view your reports.");
          return;
        }

        const response = await fetch(
          `${API}/food-logs/?user_id=${user.id}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Could not load reports.");
        }

        const foodLogs = Array.isArray(data)
          ? data
          : data.food_logs || [];

        setLogs(foodLogs);

        // Calculate the last seven days in the browser.
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const weeklyData = Array.from({ length: 7 }, (_, index) => {
          const date = new Date(today);
          date.setDate(today.getDate() - (6 - index));

          const dayLogs = foodLogs.filter((item) => {
            const value = item.log_date || item.logged_at;
            if (!value) return false;

            const loggedDate = new Date(value);

            return (
              loggedDate.getFullYear() === date.getFullYear() &&
              loggedDate.getMonth() === date.getMonth() &&
              loggedDate.getDate() === date.getDate()
            );
          });

          return {
            label: date.toLocaleDateString("en-IN", {
              weekday: "short",
            }),
            calories: dayLogs.reduce(
              (sum, item) => sum + Number(item.calories || 0),
              0
            ),
          };
        });

        setDays(weeklyData);
      } catch (err) {
        setError(err.message || "Unable to load reports.");
      } finally {
        setLoading(false);
      }
    }

    loadReports();
  }, []);

  const totals = logs.reduce(
    (sum, item) => ({
      calories: sum.calories + Number(item.calories || 0),
      protein: sum.protein + Number(item.protein || 0),
      carbs: sum.carbs + Number(item.carbohydrates || 0),
      fat: sum.fat + Number(item.fat || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const maxCalories = Math.max(
    ...days.map((day) => day.calories),
    1
  );

  if (loading) {
    return (
      <main className="main-content">
        <h2>Loading reports...</h2>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-content">
        <h1>Progress Reports</h1>
        <p>{error}</p>
        <Link href="/login">Go to Login →</Link>
      </main>
    );
  }

  return (
    <main
      className="main-content"
      style={{
        maxWidth: "1100px",
        margin: "auto",
        padding: "35px 25px",
      }}
    >
     <Link href="/dashboard" className="text-link">
  ← Back to Dashboard
</Link>

      <p className="eyebrow" style={{ marginTop: "35px" }}>
        YOUR NUTRITION JOURNEY
      </p>

      <h1 style={{ fontSize: "36px", color: "#293a30" }}>
        Progress Reports 📊
      </h1>

      <p style={{ color: "#849087" }}>
        Review your recorded nutrition and recent activity.
      </p>

      <section
        className="nutrition-grid"
        style={{ marginTop: "30px" }}
      >
        {[
          ["Total Calories", totals.calories.toFixed(1), "kcal"],
          ["Total Protein", totals.protein.toFixed(1), "g"],
          ["Total Carbohydrates", totals.carbs.toFixed(1), "g"],
          ["Total Fat", totals.fat.toFixed(1), "g"],
        ].map(([title, value, unit]) => (
          <article className="nutrition-card" key={title}>
            <p>{title}</p>
            <h2 style={{ color: "#52765d", fontSize: "30px" }}>
              {value}{" "}
              <small style={{ fontSize: "14px" }}>{unit}</small>
            </h2>
          </article>
        ))}
      </section>

      <section
        className="panel"
        style={{ marginTop: "30px", padding: "25px" }}
      >
        <h2>Last 7 Days – Calorie Intake</h2>

        <p style={{ color: "#849087" }}>
          Calories from your recorded food entries.
        </p>

        <div
          style={{
            display: "flex",
            alignItems: "end",
            gap: "15px",
            height: "220px",
            marginTop: "30px",
          }}
        >
          {days.map((day, index) => (
            <div
              key={`${day.label}-${index}`}
              style={{
                flex: 1,
                textAlign: "center",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "end",
                alignItems: "center",
              }}
            >
              <small
                style={{
                  color: "#52765d",
                  marginBottom: "7px",
                }}
              >
                {Math.round(day.calories)}
              </small>

              <div
                style={{
                  width: "65%",
                  maxWidth: "55px",
                  height: `${(day.calories / maxCalories) * 145}px`,
                  minHeight: day.calories > 0 ? "5px" : "0",
                  background: "#78ae89",
                  borderRadius: "8px 8px 0 0",
                }}
              />

              <small style={{ marginTop: "10px" }}>
                {day.label}
              </small>
            </div>
          ))}
        </div>
      </section>

      <section
        className="panel"
        style={{ marginTop: "25px", padding: "25px" }}
      >
        <h2>Food Logging Summary</h2>

        <h3 style={{ color: "#52765d", fontSize: "28px" }}>
          {logs.length}
        </h3>

        <p style={{ color: "#849087" }}>
          Total food entries recorded in your diary.
        </p>

        <Link href="/food-diary" className="primary-button">
          Open Food Diary →
        </Link>
      </section>

      <footer className="footer" style={{ marginTop: "35px" }}>
        NutriAI © 2026 · Your health, your journey 🌿
      </footer>
    </main>
  );
}
