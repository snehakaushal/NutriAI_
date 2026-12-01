
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const API = "http://127.0.0.1:8000";

const mealTypes = ["Breakfast", "Lunch", "Snacks", "Dinner"];

const emptyManualForm = {
  food_name: "",
  quantity_grams: "",
  calories: "",
  protein: "",
  carbohydrates: "",
  fat: "",
};

export default function FoodDiaryPage() {
  const [user, setUser] = useState(null);
  const [meals, setMeals] = useState([]);

  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);

  const [quantity, setQuantity] = useState("");
  const [mealType, setMealType] = useState("Breakfast");

  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState(emptyManualForm);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyManualForm);
  const [editSaving, setEditSaving] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const savedUser = JSON.parse(
      sessionStorage.getItem("nutriai_user") || "null"
    );

    if (!savedUser?.id) {
      setError("Please log in to use your Food Diary.");
      setLoading(false);
      return;
    }

    setUser(savedUser);
    loadMeals(savedUser.id);
  }, []);

  useEffect(() => {
    const term = search.trim();

    setSelectedFood(null);
    setQuantity("");
    setManualOpen(false);
    setSearchResults([]);

    if (!term) {
      setSearching(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setSearching(true);

      try {
        const response = await fetch(
          `${API}/foods/search?q=${encodeURIComponent(term)}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error("Food search failed.");
        }

        setSearchResults(data.foods || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  async function loadMeals(userId) {
    try {
      const response = await fetch(
        `${API}/food-logs/?user_id=${userId}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not load meals.");
      }

      setMeals(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function selectFood(food) {
    setSelectedFood(food);
    setSearch(food.name);
    setSearchResults([]);
    setQuantity("");
    setManualOpen(false);
    setError("");
    setSuccess("");
  }

  const selectedNutrition = useMemo(() => {
    if (!selectedFood || !Number(quantity) || Number(quantity) <= 0) {
      return null;
    }

    const multiplier = Number(quantity) / 100;

    return {
      calories: selectedFood.calories_per_100g * multiplier,
      protein: selectedFood.protein_per_100g * multiplier,
      carbohydrates: selectedFood.carbs_per_100g * multiplier,
      fat: selectedFood.fat_per_100g * multiplier,
    };
  }, [selectedFood, quantity]);

  async function saveFood(foodData) {
    if (!user?.id) {
      setError("Please log in first.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API}/food-logs/?user_id=${user.id}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(foodData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Could not save food."
        );
      }

      setSearch("");
      setSelectedFood(null);
      setQuantity("");
      setManualForm(emptyManualForm);
      setManualOpen(false);

      setSuccess("Food added successfully to your diary!");
      await loadMeals(user.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function addSelectedFood() {
    if (!selectedFood || !selectedNutrition || !quantity) {
      setError("Please select a food and enter its quantity.");
      return;
    }

    await saveFood({
      food_name: selectedFood.name,
      meal_type: mealType,
      quantity_grams: Number(quantity),
      calories: Number(selectedNutrition.calories.toFixed(2)),
      protein: Number(selectedNutrition.protein.toFixed(2)),
      carbohydrates: Number(selectedNutrition.carbohydrates.toFixed(2)),
      fat: Number(selectedNutrition.fat.toFixed(2)),
    });
  }

  async function addManualFood(e) {
    e.preventDefault();

    if (
      !manualForm.food_name.trim() ||
      !Number(manualForm.quantity_grams) ||
      Number(manualForm.quantity_grams) <= 0
    ) {
      setError("Please enter a food name and valid quantity.");
      return;
    }

    await saveFood({
      food_name: manualForm.food_name.trim(),
      meal_type: mealType,
      quantity_grams: Number(manualForm.quantity_grams),
      calories: Number(manualForm.calories),
      protein: Number(manualForm.protein),
      carbohydrates: Number(manualForm.carbohydrates),
      fat: Number(manualForm.fat),
    });
  }

  // Open an existing food entry for editing.
  function startEditing(meal) {
    setEditingId(meal.id);
    setEditForm({
      food_name: meal.food_name,
      quantity_grams: String(meal.quantity_grams),
      calories: String(meal.calories),
      protein: String(meal.protein),
      carbohydrates: String(meal.carbohydrates),
      fat: String(meal.fat),
    });
    setMealType(meal.meal_type);
    setError("");
    setSuccess("");
  }

  // Send the updated values to the backend PUT API.
  async function updateFood(e) {
    e.preventDefault();

    if (!user?.id || !editingId) return;

    if (
      !editForm.food_name.trim() ||
      !Number(editForm.quantity_grams) ||
      Number(editForm.quantity_grams) <= 0
    ) {
      setError("Please enter a valid food name and quantity.");
      return;
    }

    setEditSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API}/food-logs/${editingId}?user_id=${user.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            food_name: editForm.food_name.trim(),
            meal_type: mealType,
            quantity_grams: Number(editForm.quantity_grams),
            calories: Number(editForm.calories),
            protein: Number(editForm.protein),
            carbohydrates: Number(editForm.carbohydrates),
            fat: Number(editForm.fat),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Could not update food."
        );
      }

      setEditingId(null);
      setSuccess("Food entry updated successfully!");
      await loadMeals(user.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setEditSaving(false);
    }
  }

  async function deleteMeal(foodId) {
    if (!user?.id) return;

    if (!window.confirm("Delete this food entry?")) return;

    try {
      const response = await fetch(
        `${API}/food-logs/${foodId}?user_id=${user.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not delete food.");
      }

      if (editingId === foodId) setEditingId(null);

      await loadMeals(user.id);
      setSuccess("Food entry deleted.");
    } catch (err) {
      setError(err.message);
    }
  }

  const totals = {
    calories: meals.reduce((sum, m) => sum + Number(m.calories || 0), 0),
    protein: meals.reduce((sum, m) => sum + Number(m.protein || 0), 0),
    carbs: meals.reduce((sum, m) => sum + Number(m.carbohydrates || 0), 0),
    fat: meals.reduce((sum, m) => sum + Number(m.fat || 0), 0),
  };

  const inputStyle = {
    width: "100%",
    padding: "13px",
    border: "1px solid #dce5dd",
    borderRadius: "9px",
    background: "#fbfdfb",
    color: "#34453a",
    marginTop: "8px",
    boxSizing: "border-box",
  };

  const labelStyle = {
    display: "block",
    color: "#45584a",
    fontWeight: 600,
    fontSize: "14px",
  };

  function nutritionPreview(values) {
    return (
      <div className="nutrition-grid" style={{ marginTop: "18px" }}>
        {[
          ["Calories", values.calories, "kcal"],
          ["Protein", values.protein, "g"],
          ["Carbs", values.carbohydrates, "g"],
          ["Fat", values.fat, "g"],
        ].map(([name, value, unit]) => (
          <div className="nutrition-card" key={name}>
            <div className="card-top">{name}</div>
            <div className="nutrition-value">
              {Number(value).toFixed(1)}
              <span> {unit}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  function editInput(name, label) {
    return (
      <div>
        <label style={labelStyle}>{label}</label>
        <input
          style={inputStyle}
          type="number"
          min="0"
          step="0.01"
          required
          value={editForm[name]}
          onChange={(e) =>
            setEditForm((previous) => ({
              ...previous,
              [name]: e.target.value,
            }))
          }
        />
      </div>
    );
  }

  return (
    <main className="profile-page">
      <div style={{ maxWidth: "1000px", margin: "auto" }}>
      <Link href="/dashboard" className="text-link">
  ← Back to Dashboard
</Link>

        <div className="profile-heading">
          <span>YOUR DAILY FOOD TRACKER</span>
          <h1>My Food Diary 🍎</h1>
          <p>Search for your food and track your daily nutrition.</p>
        </div>

        <div className="nutrition-grid" style={{ marginBottom: "30px" }}>
          {[
            ["Calories", totals.calories, "kcal"],
            ["Protein", totals.protein, "g"],
            ["Carbohydrates", totals.carbs, "g"],
            ["Fat", totals.fat, "g"],
          ].map(([name, value, unit]) => (
            <div className="nutrition-card" key={name}>
              <div className="card-top">{name}</div>
              <div className="nutrition-value">
                {value.toFixed(1)}
                <span> {unit}</span>
              </div>
            </div>
          ))}
        </div>

        <section className="profile-form" style={{ marginBottom: "30px" }}>
          <h2>Add Food to Your Diary</h2>

          <div style={{ marginTop: "22px" }}>
            <label style={labelStyle}>Search for a food</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setError("");
                setSuccess("");
              }}
              placeholder="Type a food name, e.g. Paneer, Roti, Dal..."
            />
          </div>

          {searching && (
            <p style={{ color: "#718074", marginTop: "12px" }}>
              Searching food database...
            </p>
          )}

          {!searching && search.trim() && !selectedFood &&
            searchResults.length > 0 && (
              <div
                style={{
                  border: "1px solid #dce5dd",
                  borderRadius: "10px",
                  marginTop: "10px",
                  overflow: "hidden",
                }}
              >
                {searchResults.map((food, index) => (
                  <button
                    type="button"
                    key={`${food.name}-${index}`}
                    onClick={() => selectFood(food)}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "14px",
                      background: "#fff",
                      border: "none",
                      borderBottom: "1px solid #edf1ed",
                      cursor: "pointer",
                      color: "#34453a",
                    }}
                  >
                    <strong style={{ textTransform: "capitalize" }}>
                      {food.name}
                    </strong>
                    <span
                      style={{
                        display: "block",
                        color: "#718074",
                        fontSize: "13px",
                        marginTop: "5px",
                      }}
                    >
                      {food.calories_per_100g} kcal ·
                      Protein {food.protein_per_100g} g ·
                      Carbs {food.carbs_per_100g} g ·
                      Fat {food.fat_per_100g} g per 100 g
                    </span>
                  </button>
                ))}
              </div>
            )}

          {!searching &&
            search.trim() &&
            searchResults.length === 0 &&
            !selectedFood && (
              <div
                style={{
                  marginTop: "18px",
                  padding: "18px",
                  background: "#fff8ed",
                  border: "1px solid #f0dfc5",
                  borderRadius: "10px",
                }}
              >
                <strong style={{ color: "#9a5b16" }}>
                  Food does not exist in our database.
                </strong>
                <p style={{ color: "#765d3e", margin: "8px 0 14px" }}>
                  You can add this food manually with its nutrition details.
                </p>

                <button
                  type="button"
                  className="profile-submit"
                  onClick={() => {
                    setManualForm({
                      ...emptyManualForm,
                      food_name: search.trim(),
                    });
                    setManualOpen(true);
                    setSelectedFood(null);
                  }}
                >
                  + Add Manually
                </button>
              </div>
            )}

          {selectedFood && (
            <div
              style={{
                marginTop: "20px",
                padding: "20px",
                background: "#f0f7f0",
                border: "1px solid #d5e8d5",
                borderRadius: "12px",
              }}
            >
              <h3 style={{ color: "#345d3c", textTransform: "capitalize" }}>
                {selectedFood.name}
              </h3>

              <p style={{ color: "#617563", fontSize: "13px" }}>
                Nutrition per 100 grams
              </p>

              {nutritionPreview({
                calories: selectedFood.calories_per_100g,
                protein: selectedFood.protein_per_100g,
                carbohydrates: selectedFood.carbs_per_100g,
                fat: selectedFood.fat_per_100g,
              })}

              <div className="profile-grid" style={{ marginTop: "20px" }}>
                <div>
                  <label style={labelStyle}>Quantity (grams)</label>
                  <input
                    style={inputStyle}
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="Example: 150"
                  />
                </div>

                <div>
                  <label style={labelStyle}>Meal Type</label>
                  <select
                    style={inputStyle}
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value)}
                  >
                    {mealTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedNutrition && (
                <>
                  <h3 style={{ color: "#345d3c", marginTop: "22px" }}>
                    Your Quantity Nutrition
                  </h3>

                  {nutritionPreview(selectedNutrition)}

                  <button
                    type="button"
                    className="profile-submit"
                    onClick={addSelectedFood}
                    disabled={saving}
                    style={{ marginTop: "20px" }}
                  >
                    {saving ? "Adding Food..." : "Add Food to Diary"}
                  </button>
                </>
              )}
            </div>
          )}

          {manualOpen && (
            <div
              style={{
                marginTop: "22px",
                padding: "22px",
                border: "1px solid #dce5dd",
                borderRadius: "12px",
                background: "#fbfdfb",
              }}
            >
              <h3 style={{ color: "#345d3c" }}>Add Food Manually</h3>
              <p style={{ color: "#718074", fontSize: "13px" }}>
                Enter the nutrition values for the quantity you are eating.
              </p>

              <form onSubmit={addManualFood}>
                <div className="profile-grid" style={{ marginTop: "18px" }}>
                  <div>
                    <label style={labelStyle}>Food Name</label>
                    <input
                      style={inputStyle}
                      required
                      maxLength={150}
                      value={manualForm.food_name}
                      onChange={(e) =>
                        setManualForm({
                          ...manualForm,
                          food_name: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Quantity (grams)</label>
                    <input
                      style={inputStyle}
                      type="number"
                      min="0.1"
                      step="0.1"
                      required
                      value={manualForm.quantity_grams}
                      onChange={(e) =>
                        setManualForm({
                          ...manualForm,
                          quantity_grams: e.target.value,
                        })
                      }
                    />
                  </div>

                  {[
                    ["calories", "Calories (kcal)"],
                    ["protein", "Protein (g)"],
                    ["carbohydrates", "Carbohydrates (g)"],
                    ["fat", "Fat (g)"],
                  ].map(([name, label]) => (
                    <div key={name}>
                      <label style={labelStyle}>{label}</label>
                      <input
                        style={inputStyle}
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={manualForm[name]}
                        onChange={(e) =>
                          setManualForm({
                            ...manualForm,
                            [name]: e.target.value,
                          })
                        }
                      />
                    </div>
                  ))}

                  <div>
                    <label style={labelStyle}>Meal Type</label>
                    <select
                      style={inputStyle}
                      value={mealType}
                      onChange={(e) => setMealType(e.target.value)}
                    >
                      {mealTypes.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <p style={{ color: "#718074", fontSize: "12px", marginTop: "14px" }}>
                  Enter total nutrition values for the quantity specified above,
                  not values per 100 g.
                </p>

                <button
                  type="submit"
                  className="profile-submit"
                  disabled={saving}
                  style={{ marginTop: "18px" }}
                >
                  {saving ? "Saving..." : "Save Manually Added Food"}
                </button>

                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  style={{
                    marginLeft: "12px",
                    padding: "12px 16px",
                    border: "1px solid #dce5dd",
                    borderRadius: "9px",
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
              </form>
            </div>
          )}

          {error && (
            <p style={{ color: "#dc2626", marginTop: "18px" }}>
              {error}
            </p>
          )}

          {success && (
            <p style={{ color: "#16803d", marginTop: "18px" }}>
              {success}
            </p>
          )}
        </section>

        <section className="profile-results">
          <h2>Today's Meals</h2>

          {loading ? (
            <p>Loading your meals...</p>
          ) : meals.length === 0 ? (
            <p>No meals added yet. Start by recording your first meal!</p>
          ) : (
            mealTypes.map((type) => {
              const group = meals.filter(
                (meal) =>
                  meal.meal_type.toLowerCase() === type.toLowerCase()
              );

              if (group.length === 0) return null;

              return (
                <div key={type} style={{ marginBottom: "25px" }}>
                  <h3 style={{ color: "#52765d" }}>{type}</h3>

                  {group.map((meal) => (
                    <div
                      key={meal.id}
                      style={{
                        padding: "15px",
                        marginBottom: "10px",
                        background: "#f2f7f2",
                        borderRadius: "10px",
                      }}
                    >
                      {editingId === meal.id ? (
                        <form onSubmit={updateFood}>
                          <h4 style={{ color: "#345d3c", marginBottom: "15px" }}>
                            Edit Food Entry
                          </h4>

                          <div className="profile-grid">
                            <div>
                              <label style={labelStyle}>Food Name</label>
                              <input
                                style={inputStyle}
                                required
                                maxLength={150}
                                value={editForm.food_name}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    food_name: e.target.value,
                                  })
                                }
                              />
                            </div>

                            <div>
                              <label style={labelStyle}>Meal Type</label>
                              <select
                                style={inputStyle}
                                value={mealType}
                                onChange={(e) => setMealType(e.target.value)}
                              >
                                {mealTypes.map((option) => (
                                  <option key={option}>{option}</option>
                                ))}
                              </select>
                            </div>

                            {editInput("quantity_grams", "Quantity (g)")}
                            {editInput("calories", "Calories (kcal)")}
                            {editInput("protein", "Protein (g)")}
                            {editInput("carbohydrates", "Carbohydrates (g)")}
                            {editInput("fat", "Fat (g)")}
                          </div>

                          <button
                            type="submit"
                            className="profile-submit"
                            disabled={editSaving}
                            style={{ marginTop: "18px" }}
                          >
                            {editSaving ? "Updating..." : "Save Changes"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            style={{
                              marginLeft: "12px",
                              padding: "12px 16px",
                              border: "1px solid #dce5dd",
                              borderRadius: "9px",
                              background: "#fff",
                              cursor: "pointer",
                            }}
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "15px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div>
                            <strong style={{ textTransform: "capitalize" }}>
                              {meal.food_name}
                            </strong>
                            <p style={{ color: "#718074", fontSize: "13px" }}>
                              {meal.quantity_grams} g · {meal.calories} kcal
                            </p>
                            <p style={{ color: "#718074", fontSize: "12px" }}>
                              Protein: {meal.protein} g ·
                              Carbs: {meal.carbohydrates} g ·
                              Fat: {meal.fat} g
                            </p>
                          </div>

                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="button"
                              onClick={() => startEditing(meal)}
                              style={{
                                padding: "9px 13px",
                                border: "none",
                                borderRadius: "8px",
                                background: "#e3efe5",
                                color: "#345d3c",
                                cursor: "pointer",
                              }}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteMeal(meal.id)}
                              style={{
                                padding: "9px 13px",
                                border: "none",
                                borderRadius: "8px",
                                background: "#fce8e8",
                                color: "#b42318",
                                cursor: "pointer",
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })
          )}
        </section>
      </div>
    </main>
  );
}
