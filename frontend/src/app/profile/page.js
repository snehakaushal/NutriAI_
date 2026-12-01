
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const initialForm = {
  age: "",
  gender: "female",
  height_cm: "",
  current_weight_kg: "",
  activity_level: "moderately_active",
  dietary_preference: "vegetarian",
  health_goal: "maintain_weight",
};

const goalNames = {
  lose_weight: "Lose Weight",
  maintain_weight: "Maintain Weight",
  gain_weight: "Gain Weight",
};

const activityMultipliers = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  extra_active: 1.9,
};

export default function ProfilePage() {
  const [form, setForm] = useState(initialForm);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [existingProfile, setExistingProfile] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const savedUser = JSON.parse(
          sessionStorage.getItem("nutriai_user") || "null"
        );

        if (!savedUser?.id) {
          window.location.replace("/login");
          return;
        }

        setUser(savedUser);

        const response = await fetch(
          `http://127.0.0.1:8000/profile/${savedUser.id}`
        );

        if (response.status === 404) {
          setExistingProfile(false);
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Could not load your profile."
          );
        }

        setForm({
          age: data.age ?? "",
          gender: data.gender ?? "female",
          height_cm: data.height_cm ?? "",
          current_weight_kg: data.current_weight_kg ?? "",
          activity_level: data.activity_level ?? "moderately_active",
          dietary_preference: data.dietary_preference ?? "vegetarian",
          health_goal: data.health_goal ?? "maintain_weight",
        });

        setResult(data);
        setExistingProfile(true);

      } catch (err) {
        setError(err.message || "Unable to load your profile.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function getFormValues(profile) {
    return {
      age: profile.age ?? "",
      gender: profile.gender ?? "female",
      height_cm: profile.height_cm ?? "",
      current_weight_kg: profile.current_weight_kg ?? "",
      activity_level: profile.activity_level ?? "moderately_active",
      dietary_preference: profile.dietary_preference ?? "vegetarian",
      health_goal: profile.health_goal ?? "maintain_weight",
    };
  }

  function handleCancelEdit() {
    if (result) {
      setForm(getFormValues(result));
    }

    setIsEditing(false);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      if (!user?.id) {
        throw new Error("Please log in first.");
      }

      const payload = {
        ...form,
        age: Number(form.age),
        height_cm: Number(form.height_cm),
        current_weight_kg: Number(form.current_weight_kg),
      };

      const url = existingProfile
        ? `http://127.0.0.1:8000/profile/${user.id}`
        : `http://127.0.0.1:8000/profile/?user_id=${user.id}`;

      const response = await fetch(url, {
        method: existingProfile ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Unable to save your profile."
        );
      }

      setResult(data);
      setForm(getFormValues(data));
      setExistingProfile(true);
      setIsEditing(false);

      setSuccess(
        existingProfile
          ? "Your nutrition profile has been updated successfully!"
          : "Your nutrition profile has been saved successfully!"
      );

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="profile-page">
        <div className="profile-container">
          <h2>Loading your saved profile...</h2>
        </div>
      </main>
    );
  }

  // Calculate health metrics from the saved profile.
  const age = Number(result?.age ?? form.age);
  const gender = result?.gender ?? form.gender;
  const height = Number(result?.height_cm ?? form.height_cm);
  const weight = Number(
    result?.current_weight_kg ?? form.current_weight_kg
  );

  const validMeasurements =
    height > 0 && weight > 0 && age > 0;

  const heightInMeters = height / 100;

  const bmi = validMeasurements
    ? weight / (heightInMeters * heightInMeters)
    : 0;

  let bmiCategory = "";
  let bmiColor = "#52765d";
  let bmiDescription = "";

  if (bmi > 0 && age >= 20) {
    if (bmi < 18.5) {
      bmiCategory = "Underweight";
      bmiColor = "#D49A36";
      bmiDescription =
        "Your BMI is below the standard adult healthy range.";
    } else if (bmi < 25) {
      bmiCategory = "Normal";
      bmiColor = "#39865A";
      bmiDescription =
        "Your BMI is within the standard adult healthy range.";
    } else if (bmi < 30) {
      bmiCategory = "Overweight";
      bmiColor = "#D49A36";
      bmiDescription =
        "Your BMI is above the standard adult healthy range.";
    } else {
      bmiCategory = "Obese";
      bmiColor = "#CC5A50";
      bmiDescription =
        "Your BMI is in the adult obesity category.";
    }
  }

  const minimumHealthyWeight = heightInMeters
    ? 18.5 * heightInMeters * heightInMeters
    : 0;

  const maximumHealthyWeight = heightInMeters
    ? 24.9 * heightInMeters * heightInMeters
    : 0;

  // Mifflin-St Jeor estimated resting energy expenditure.
  const bmr = validMeasurements
    ? gender === "male"
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161
    : 0;

  const currentActivityLevel =
    result?.activity_level ?? form.activity_level;

  const tdee = bmr
    ? bmr * (activityMultipliers[currentActivityLevel] || 1.2)
    : 0;

  return (
    <main className="profile-page">
      <div className="profile-container">

        {/* Corrected: return to dashboard, not homepage */}
        <Link href="/dashboard" className="profile-back">
          ← Back to Dashboard
        </Link>

        <div className="profile-heading">
          <span>YOUR PERSONAL DETAILS</span>
          <h1>My Nutrition Profile</h1>
          <p>
            Manage your personal information and nutrition goals.
          </p>
        </div>

        {existingProfile && (
          <div
            style={{
              padding: "16px",
              marginBottom: "20px",
              background: "#eaf3eb",
              color: "#365b43",
              borderRadius: "10px",
            }}
          >
            ✓ Your nutrition profile is saved successfully.
          </div>
        )}

        <form onSubmit={handleSubmit} className="profile-form">

          <h2>Basic Information</h2>

          <div className="profile-grid">
            <div>
              <label>Age</label>
              <input
                type="number"
                name="age"
                min="1"
                max="120"
                value={form.age}
                onChange={handleChange}
                required
                disabled={existingProfile && !isEditing}
              />
            </div>

            <div>
              <label>Gender</label>
              <select
                name="gender"
                value={form.gender}
                onChange={handleChange}
                disabled={existingProfile && !isEditing}
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>

            <div>
              <label>Height (cm)</label>
              <input
                type="number"
                name="height_cm"
                value={form.height_cm}
                onChange={handleChange}
                required
                disabled={existingProfile && !isEditing}
              />
            </div>

            <div>
              <label>Current Weight (kg)</label>
              <input
                type="number"
                name="current_weight_kg"
                step="0.1"
                value={form.current_weight_kg}
                onChange={handleChange}
                required
                disabled={existingProfile && !isEditing}
              />
            </div>
          </div>

          <h2>Lifestyle</h2>

          <div className="profile-grid">
            <div>
              <label>Activity Level</label>
              <select
                name="activity_level"
                value={form.activity_level}
                onChange={handleChange}
                disabled={existingProfile && !isEditing}
              >
                <option value="sedentary">Sedentary</option>
                <option value="lightly_active">Lightly Active</option>
                <option value="moderately_active">
                  Moderately Active
                </option>
                <option value="very_active">Very Active</option>
                <option value="extra_active">Extra Active</option>
              </select>
            </div>

            <div>
              <label>Dietary Preference</label>
              <select
                name="dietary_preference"
                value={form.dietary_preference}
                onChange={handleChange}
                disabled={existingProfile && !isEditing}
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non_vegetarian">Non-Vegetarian</option>
              </select>
            </div>
          </div>

          <h2>Your Health Goal</h2>

          <div className="profile-grid">
            <div className="full-width">
              <label>Choose Your Goal</label>
              <select
                name="health_goal"
                value={form.health_goal}
                onChange={handleChange}
                disabled={existingProfile && !isEditing}
              >
                <option value="lose_weight">Lose Weight</option>
                <option value="maintain_weight">
                  Maintain Weight
                </option>
                <option value="gain_weight">Gain Weight</option>
              </select>
            </div>
          </div>

          {error && (
            <p style={{ color: "#dc2626" }}>{error}</p>
          )}

          {success && (
            <p style={{ color: "#287544" }}>{success}</p>
          )}

          {!existingProfile && (
            <button
              type="submit"
              className="profile-submit"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : "Save My Nutrition Profile →"}
            </button>
          )}

          {existingProfile && !isEditing && (
            <button
              type="button"
              className="profile-submit"
              onClick={() => {
                setIsEditing(true);
                setError("");
                setSuccess("");
              }}
            >
              Edit Profile ✎
            </button>
          )}

          {existingProfile && isEditing && (
            <div
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="submit"
                className="profile-submit"
                disabled={saving}
              >
                {saving ? "Saving Changes..." : "Save Changes →"}
              </button>

              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                style={{
                  padding: "12px 22px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5cc",
                  background: "#ffffff",
                  color: "#365b43",
                  cursor: saving ? "not-allowed" : "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          )}

        </form>

        {result && (
          <>
            <section className="profile-results">
              <h2>Your Nutrition Targets</h2>

              <div className="profile-grid">
                <div className="result-card">
                  <span>Daily Calories</span>
                  <strong>
                    {result.daily_calorie_target} kcal
                  </strong>
                </div>

                <div className="result-card">
                  <span>Protein</span>
                  <strong>
                    {result.daily_protein_target} g
                  </strong>
                </div>

                <div className="result-card">
                  <span>Carbohydrates</span>
                  <strong>
                    {result.daily_carbs_target} g
                  </strong>
                </div>

                <div className="result-card">
                  <span>Fat</span>
                  <strong>
                    {result.daily_fat_target} g
                  </strong>
                </div>
              </div>

              <h3
                style={{
                  color: "#52765d",
                  marginTop: "25px",
                }}
              >
                Your Goal:{" "}
                {goalNames[result.health_goal] || result.health_goal}
              </h3>
            </section>

            {/* HEALTH ASSESSMENT */}
            <section
              className="profile-results"
              style={{ marginTop: "30px" }}
            >
              <h2>Your Health Assessment</h2>

              {validMeasurements ? (
                age >= 20 ? (
                  <>
                    <div className="profile-grid">
                      <div className="result-card">
                        <span>Your BMI</span>
                        <strong>{bmi.toFixed(1)}</strong>

                        <span
                          style={{
                            color: bmiColor,
                            fontWeight: "700",
                            marginTop: "8px",
                          }}
                        >
                          {bmiCategory}
                        </span>
                      </div>

                      <div className="result-card">
                        <span>Adult BMI Reference</span>
                        <strong>18.5 – 24.9</strong>
                        <span style={{ marginTop: "8px" }}>
                          Standard healthy BMI range
                        </span>
                      </div>

                      <div className="result-card">
                        <span>Minimum Healthy Weight</span>
                        <strong>
                          {minimumHealthyWeight.toFixed(1)} kg
                        </strong>
                      </div>

                      <div className="result-card">
                        <span>Maximum Healthy Weight</span>
                        <strong>
                          {maximumHealthyWeight.toFixed(1)} kg
                        </strong>
                      </div>

                      <div className="result-card">
                        <span>BMR</span>
                        <strong>{Math.round(bmr)} kcal/day</strong>
                        <span style={{ marginTop: "8px" }}>
                          Estimated calories burned at rest
                        </span>
                      </div>

                      <div className="result-card">
                        <span>TDEE</span>
                        <strong>{Math.round(tdee)} kcal/day</strong>
                        <span style={{ marginTop: "8px" }}>
                          Estimated daily energy expenditure
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: "25px",
                        padding: "18px",
                        borderRadius: "12px",
                        background: "#f0f6f1",
                        color: "#365b43",
                      }}
                    >
                      <h3 style={{ marginBottom: "8px" }}>
                        BMI Interpretation
                      </h3>
                      <p>{bmiDescription}</p>
                    </div>

                    <div style={{ marginTop: "25px" }}>
                      <h3 style={{ color: "#365b43" }}>
                        Adult BMI Categories
                      </h3>

                      <div className="profile-grid">
                        {[
                          ["Underweight", "Below 18.5", "#D49A36"],
                          ["Normal", "18.5 – 24.9", "#39865A"],
                          ["Overweight", "25 – 29.9", "#D49A36"],
                          ["Obese", "30 or above", "#CC5A50"],
                        ].map(([name, range, color]) => (
                          <div
                            className="result-card"
                            key={name}
                            style={{
                              borderLeft: `4px solid ${color}`,
                            }}
                          >
                            <span>{name}</span>
                            <strong>{range}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      padding: "18px",
                      background: "#fff6e7",
                      color: "#76551e",
                      borderRadius: "12px",
                    }}
                  >
                    Adult BMI categories are not suitable for people
                    under 20. An age- and sex-specific BMI assessment
                    is needed.
                  </div>
                )
              ) : (
                <p>
                  Complete your age, height and weight information to
                  calculate your health metrics.
                </p>
              )}

              <p
                style={{
                  color: "#849087",
                  fontSize: "13px",
                  marginTop: "22px",
                  lineHeight: "1.6",
                }}
              >
                Note: BMI is a screening measure, not a diagnosis. BMR
                and TDEE are estimates. Individual health assessment
                may require additional measurements and professional
                advice. BMI risk thresholds can also differ across
                populations.
              </p>
            </section>
          </>
        )}

      </div>
    </main>
  );
}
