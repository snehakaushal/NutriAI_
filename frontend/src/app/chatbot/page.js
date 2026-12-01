
"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

export default function ChatbotPage() {
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! Welcome to NutriAI 🌿 Ask me anything about nutrition, healthy eating, calories or food choices!",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  // Automatically scroll to the latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  async function sendMessage(e) {
    e.preventDefault();

    const question = message.trim();

    if (!question || loading) return;

    setError("");

    // Keep previous conversation for Gemini
    const history = messages.map((item) => ({
      role: item.role,
      content: item.content,
    }));

    // Display user's message immediately
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: question,
      },
    ]);

    setMessage("");
    setLoading(true);

    try {
      // Connect to your actual FastAPI chatbot endpoint
      const response = await fetch(
        "http://127.0.0.1:8000/chatbot/message",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: question,
            history: history,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to get a chatbot response."
        );
      }

      // Your backend returns the AI answer in data.reply
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
        },
      ]);

    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to NutriAI chatbot."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f5f8f5",
        padding: "35px 20px",
      }}
    >
      <div
        style={{
          maxWidth: "900px",
          margin: "0 auto",
        }}
      >

        {/* Back to Dashboard */}
        <Link
          href="/dashboard"
          style={{
            color: "#52765d",
            textDecoration: "none",
            fontWeight: "600",
          }}
        >
          ← Back to Dashboard
        </Link>

        {/* Page heading */}
        <header style={{ margin: "30px 0" }}>
          <p
            style={{
              letterSpacing: "3px",
              color: "#819586",
              fontSize: "12px",
              fontWeight: "bold",
            }}
          >
            YOUR PERSONAL NUTRITION ASSISTANT
          </p>

          <h1
            style={{
              color: "#263d30",
              fontSize: "36px",
            }}
          >
            Nutrition Chatbot 💬
          </h1>

          <p style={{ color: "#718078" }}>
            Ask questions and learn more about healthy eating.
          </p>
        </header>

        {/* Chat container */}
        <section
          style={{
            background: "white",
            borderRadius: "18px",
            padding: "25px",
            minHeight: "550px",
            display: "flex",
            flexDirection: "column",
            boxShadow: "0 5px 25px rgba(0,0,0,0.04)",
          }}
        >

          {/* Messages */}
          <div
            style={{
              flex: 1,
              height: "400px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "15px",
              marginBottom: "20px",
            }}
          >
            {messages.map((item, index) => (
              <div
                key={index}
                style={{
                  alignSelf:
                    item.role === "user"
                      ? "flex-end"
                      : "flex-start",

                  background:
                    item.role === "user"
                      ? "#52765d"
                      : "#edf4ee",

                  color:
                    item.role === "user"
                      ? "white"
                      : "#304536",

                  padding: "14px 18px",
                  borderRadius: "14px",
                  maxWidth: "85%",
                  lineHeight: "1.6",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                }}
              >
                {item.content}
              </div>
            ))}

            {loading && (
              <p style={{ color: "#819586" }}>
                NutriAI is thinking...
              </p>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Error message */}
          {error && (
            <p
              role="alert"
              style={{
                color: "#dc2626",
                marginBottom: "12px",
                fontSize: "14px",
              }}
            >
              {error}
            </p>
          )}

          {/* Message input */}
          <form
            onSubmit={sendMessage}
            style={{
              display: "flex",
              gap: "10px",
            }}
          >
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about nutrition, calories, protein..."
              disabled={loading}
              style={{
                flex: 1,
                padding: "15px",
                border: "1px solid #dce5dd",
                borderRadius: "10px",
                outline: "none",
                fontSize: "15px",
              }}
            />

            <button
              type="submit"
              disabled={loading || !message.trim()}
              style={{
                background: "#52765d",
                color: "white",
                border: "none",
                borderRadius: "10px",
                padding: "0 24px",
                cursor: "pointer",
                fontWeight: "600",
              }}
            >
              {loading ? "Sending..." : "Send →"}
            </button>
          </form>

        </section>
      </div>
    </main>
  );
}
