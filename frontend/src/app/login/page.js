
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      // Send login details to FastAPI backend
      const response = await fetch(
        "http://127.0.0.1:8000/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password: password,
          }),
        }
      );

      // Convert backend response into JSON
      const data = await response.json();

      // Check whether login was successful
      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Invalid email or password."
        );
      }

      // Save logged-in user information temporarily
      sessionStorage.setItem(
        "nutriai_user",
        JSON.stringify(data.user)
      );

      // Redirect user to dashboard after successful login
      router.push("/dashboard");

    } catch (err) {
      // Display login or server error
      setError(
        err.message ||
        "Unable to connect to the server. Please try again."
      );
    } finally {
      // Stop loading indicator
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">

        {/* NutriAI brand */}
        <Link href="/" className="auth-brand">
          ✳ NutriAI
        </Link>

        {/* Login heading */}
        <div className="auth-heading">
          <span>WELCOME BACK</span>
          <h1>Login to your account</h1>
          <p>
            Continue your journey towards healthier habits.
          </p>
        </div>

        {/* Login form */}
        <form onSubmit={handleSubmit} className="auth-form">

          <label>Email address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {/* Show error if login fails */}
          {error && (
            <p
              role="alert"
              style={{
                color: "#dc2626",
                fontSize: "14px",
                marginTop: "8px",
              }}
            >
              {error}
            </p>
          )}

          {/* Login button */}
          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login →"}
          </button>

        </form>

        {/* Link to registration */}
        <p className="auth-switch">
          Don't have an account?{" "}
          <Link href="/register">
            Create account
          </Link>
        </p>

        {/* Back to homepage */}
        <Link href="/" className="back-home">
          ← Back to homepage
        </Link>

      </section>
    </main>
  );
}
