
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const navigation = [
  { icon: "⌂", name: "Dashboard", href: "/dashboard", active: true },
  { icon: "▦", name: "Food Diary", href: "/food-diary" },
  { icon: "✉", name: "Nutrition Chatbot", href: "/chatbot" },
  { icon: "♙", name: "My Profile", href: "/profile" },
  { icon: "↗", name: "Progress Reports", href: "/reports" },
];

const features = [
  {
    icon: "📅",
    title: "Food Diary",
    description: "Track meals with a daily calendar.",
    href: "/food-diary",
  },
  {
    icon: "💬",
    title: "Nutrition Chatbot",
    description: "Get answers to food questions.",
    href: "/chatbot",
  },
  {
    icon: "📊",
    title: "Progress Reports",
    description: "Understand your nutrition trends.",
    href: "/reports",
  },
];

const goalNames = {
  lose_weight: "Lose Weight",
  maintain_weight: "Maintain Weight",
  gain_weight: "Gain Weight",
};

const API = "http://127.0.0.1:8000";

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const savedUser = JSON.parse(
          sessionStorage.getItem("nutriai_user") || "null"
        );

        if (!savedUser?.id) {
          window.location.replace("/login");
          return;
        }

        setUser(savedUser);

        // Fetch nutrition profile and today's food logs
        const [profileResponse, foodResponse] =
          await Promise.all([
            fetch(`${API}/profile/${savedUser.id}`),
            fetch(`${API}/food-logs/?user_id=${savedUser.id}`),
          ]);

        // Load profile if it exists
        if (profileResponse.status === 404) {
          setProfile(null);
        } else {
          const profileData = await profileResponse.json();

          if (!profileResponse.ok) {
            throw new Error(
              profileData.detail ||
                "Could not load your nutrition profile."
            );
          }

          setProfile(profileData);
        }

        // Load today's meals
        const foodData = await foodResponse.json();

        if (!foodResponse.ok) {
          throw new Error(
            foodData.detail || "Could not load today's meals."
          );
        }

        setFoods(Array.isArray(foodData) ? foodData : []);
      } catch (err) {
        setError(
          err.message || "Unable to connect to the backend."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <main className="app-shell">
        <section className="main-content">
          <h2>Loading your NutriAI dashboard...</h2>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="app-shell">
        <section className="main-content">
          <h1>Welcome to NutriAI</h1>
          <p>{error}</p>
          <Link href="/dashboard" className="primary-button">
            Try Again →
          </Link>
        </section>
      </main>
    );
  }

  // Calculate today's nutrition totals
  const totals = foods.reduce(
    (sum, food) => ({
      calories: sum.calories + Number(food.calories || 0),
      protein: sum.protein + Number(food.protein || 0),
      carbohydrates:
        sum.carbohydrates + Number(food.carbohydrates || 0),
      fat: sum.fat + Number(food.fat || 0),
    }),
    {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
    }
  );

  const calorieTarget = Number(
    profile?.daily_calorie_target || 0
  );

  const calorieProgress =
    calorieTarget > 0
      ? Math.min(
          100,
          Math.round((totals.calories / calorieTarget) * 100)
        )
      : 0;

  const nutrition = [
    {
      name: "Calories",
      target: profile?.daily_calorie_target,
      consumed: Math.round(totals.calories),
      unit: "kcal",
      color: "#6aaf83",
    },
    {
      name: "Protein",
      target: profile?.daily_protein_target,
      consumed: totals.protein,
      unit: "g",
      color: "#e5aa65",
    },
    {
      name: "Carbohydrates",
      target: profile?.daily_carbs_target,
      consumed: totals.carbohydrates,
      unit: "g",
      color: "#7b9ed5",
    },
    {
      name: "Fat",
      target: profile?.daily_fat_target,
      consumed: totals.fat,
      unit: "g",
      color: "#bd8bc7",
    },
  ];

  const goal = profile
    ? goalNames[profile.health_goal] || profile.health_goal
    : null;

  // Group meals by meal type
  const mealTypes = ["Breakfast", "Lunch", "Dinner", "Snacks"];

  const groupedMeals = mealTypes
    .map((type) => ({
      type,
      items: foods.filter(
        (food) =>
          String(food.meal_type || "").toLowerCase() ===
          type.toLowerCase()
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <main className="app-shell">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <Link href="/dashboard" className="brand">
          <span className="brand-icon">✳</span>
          <span>
            Nutri<span className="brand-light">AI</span>
          </span>
        </Link>

        <p className="menu-label">MENU</p>

        <nav className="navigation">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`nav-item ${
                item.active ? "nav-active" : ""
              }`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon">🌱</span>
            <h3>Small steps matter!</h3>
            <p>Build healthy habits one meal at a time.</p>
          </div>

          <div className="user-mini">
            <div className="avatar">
              {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div>
              <p className="user-name">{user?.full_name}</p>
              <p className="user-email">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <section className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">
              YOUR PERSONAL NUTRITION SPACE
            </p>
            <h1>Dashboard</h1>
          </div>

          <div className="topbar-right">
            <span className="today-label">
              📅 Today's Overview
            </span>

            <div className="avatar top-avatar">
              {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
            </div>
          </div>
        </header>

        {/* WELCOME */}
        <div className="welcome-section">
          <div>
            <p className="welcome-small">WELCOME TO NUTRIAI</p>

            <h2>
              Hello, {user?.full_name?.split(" ")[0]}! 👋
            </h2>

            <p>Let's make today a healthier day.</p>
          </div>

          <div className="welcome-decoration">🌿</div>
        </div>

        {/* HEALTH GOAL */}
        <section
          className="panel"
          style={{ marginBottom: "30px" }}
        >
          <div className="section-heading">
            <div>
              <h2>Your Health Goal 🎯</h2>
              <p>
                {profile
                  ? "Your goal selected in your nutrition profile"
                  : "Set your personal nutrition goal"}
              </p>
            </div>

            <Link href="/profile" className="text-link">
              {profile ? "View Profile →" : "Complete Profile →"}
            </Link>
          </div>

          <h2
            style={{
              color: "#52765d",
              fontSize: "28px",
            }}
          >
            {goal || "Not set yet"}
          </h2>

          <p style={{ color: "#849087", fontSize: "14px" }}>
            {profile
              ? "Your nutrition recommendations are based on this goal."
              : "Add your personal details to receive nutrition targets."}
          </p>
        </section>

        {/* NUTRITION OVERVIEW */}
        <section className="section">
          <div className="section-heading">
            <div>
              <h2>Nutrition Overview</h2>
              <p>Your personalized daily nutrition targets</p>
            </div>

            <span className="sample-label">
              {profile ? "SAVED PROFILE DATA" : "PROFILE NOT COMPLETED"}
            </span>
          </div>

          <div className="nutrition-grid">
            {nutrition.map((item) => {
              const progress =
                Number(item.target) > 0
                  ? Math.min(
                      100,
                      (item.consumed / Number(item.target)) * 100
                    )
                  : 0;

              return (
                <article
                  className="nutrition-card"
                  key={item.name}
                >
                  <div className="card-top">
                    <span>{item.name}</span>
                    <span
                      className="card-dot"
                      style={{ background: item.color }}
                    />
                  </div>

                  <div className="nutrition-value">
                    {item.target ?? "—"}
                    <span> {item.unit} / day</span>
                  </div>

                  <p style={{ fontSize: "13px", color: "#718078" }}>
                    Consumed: {Number(item.consumed.toFixed(1))}{" "}
                    {item.unit}
                  </p>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${progress}%`,
                        background: item.color,
                      }}
                    />
                  </div>

                  <p className="card-caption">
                    {profile
                      ? "Daily recommended target"
                      : "Complete your profile to calculate"}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* TODAY'S MEALS */}
        <div className="dashboard-columns">
          <section className="panel">
            <div className="section-heading">
              <div>
                <h2>Today's Meals</h2>
                <p>Your daily meal summary</p>
              </div>

              <Link href="/food-diary" className="text-link">
                View diary →
              </Link>
            </div>

            <div className="meal-list">
              {foods.length === 0 ? (
                <>
                  <p>No meals recorded yet today.</p>
                  <Link href="/food-diary" className="text-link">
                    Add your first meal →
                  </Link>
                </>
              ) : (
                <>
                  {groupedMeals.map((group) => (
                    <div key={group.type} style={{ marginBottom: "18px" }}>
                      <h3 style={{ color: "#52765d" }}>
                        {group.type}
                      </h3>

                      {group.items.map((food) => (
                        <div
                          key={food.id}
                          style={{
                            background: "#f0f6f0",
                            padding: "14px",
                            borderRadius: "12px",
                            marginTop: "10px",
                          }}
                        >
                          <strong>{food.food_name}</strong>

                          <p style={{ margin: "5px 0", color: "#718078" }}>
                            {food.quantity_grams} g ·{" "}
                            {Number(food.calories || 0).toFixed(1)} kcal
                          </p>

                          <p style={{ fontSize: "13px", color: "#718078" }}>
                            Protein: {Number(food.protein || 0).toFixed(1)} g
                            {" · "}Carbs:{" "}
                            {Number(food.carbohydrates || 0).toFixed(1)} g
                            {" · "}Fat:{" "}
                            {Number(food.fat || 0).toFixed(1)} g
                          </p>
                        </div>
                      ))}
                    </div>
                  ))}

                  <div
                    style={{
                      borderTop: "1px solid #e5ebe5",
                      paddingTop: "14px",
                      marginTop: "12px",
                    }}
                  >
                    <strong>
                      Total: {Math.round(totals.calories)} kcal
                    </strong>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* DAILY GOAL */}
          <section className="panel goal-panel">
            <div className="section-heading">
              <div>
                <h2>Daily Goal</h2>
                <p>Your calorie target</p>
              </div>
              <span>🎯</span>
            </div>

            <div className="goal-circle">
              <div>
                <strong>{calorieProgress}%</strong>
                <span>Completed</span>
              </div>
            </div>

            <h3>
              {foods.length > 0
                ? "Keep tracking your meals!"
                : "Start your nutrition journey!"}
            </h3>

            <p className="goal-description">
              {Math.round(totals.calories)} kcal consumed
              {calorieTarget > 0
                ? ` out of ${calorieTarget} kcal`
                : ". Complete your profile to set a calorie target."}
            </p>

            <Link href="/food-diary" className="primary-button">
              Open Food Diary →
            </Link>
          </section>
        </div>

        {/* EXPLORE NUTRIAI */}
        <section className="section explore-section">
          <div className="section-heading">
            <div>
              <h2>Explore NutriAI</h2>
              <p>Your nutrition tools in one place</p>
            </div>
          </div>

          <div className="feature-grid">
            {features.map((feature) => (
              <Link
                href={feature.href}
                className="feature-card"
                key={feature.title}
              >
                <span className="feature-icon">
                  {feature.icon}
                </span>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>

                <span className="feature-arrow">
                  Explore →
                </span>
              </Link>
            ))}
          </div>
        </section>

        <footer className="footer">
          NutriAI © 2026 · Your health, your journey 🌿
        </footer>
      </section>
    </main>
  );
}
