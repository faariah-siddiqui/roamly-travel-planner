
import { useState } from "react";
import axios from "axios";

const API_URL = `${import.meta.env.VITE_API_URL}/api/packing`;

function PackingChecklist({ onBack }) {
  const [destination, setDestination] = useState("");
  const [country, setCountry] = useState("");
  const [days, setDays] = useState(3);
  const [season, setSeason] = useState("Normal");

  const [items, setItems] = useState([]);
  const [checkedItems, setCheckedItems] = useState([]);
  const [checklistId, setChecklistId] = useState(null);

  const [savedLists, setSavedLists] = useState([]);
  const [showSavedLists, setShowSavedLists] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [error, setError] = useState("");

  const getHeaders = () => {
    const token = localStorage.getItem("roamly_token");

    if (!token) {
      throw new Error("Please log in to access your packing checklists.");
    }

    return {
      Authorization: `Bearer ${token}`
    };
  };

  // Fetch all previously saved checklists
  const fetchSavedLists = async () => {
    setLoadingSaved(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_URL}/saved`,
        { headers: getHeaders() }
      );

      setSavedLists(Array.isArray(response.data) ? response.data : []);
      setShowSavedLists(true);
    } catch (err) {
      console.error("Fetch saved checklists error:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load your saved packing lists."
      );
    } finally {
      setLoadingSaved(false);
    }
  };

  // Open an existing saved checklist
  const openSavedChecklist = (list) => {
    setDestination(list.destination || "");
    setCountry(list.country || "");
    setDays(list.duration || 3);
    setSeason(list.season || "Normal");
    setItems(list.categories || []);
    setCheckedItems(list.checked_items || []);
    setChecklistId(list.id);

    setSaveMessage("✓ Your saved checklist has been reopened.");
    setError("");
    setShowSavedLists(false);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Delete a saved checklist
  const deleteSavedChecklist = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this packing checklist?"
    );

    if (!confirmed) return;

    try {
      await axios.delete(
        `${API_URL}/delete/${id}`,
        { headers: getHeaders() }
      );

      setSavedLists((previous) =>
        previous.filter((list) => list.id !== id)
      );

      if (checklistId === id) {
        setChecklistId(null);
        setItems([]);
        setCheckedItems([]);
      }
    } catch (err) {
      console.error("Delete checklist error:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to delete this checklist."
      );
    }
  };

  // Download checklist as a text file
  const downloadChecklist = (list) => {
    const categories = list.categories || [];

    let content = `ROAMLY - PACKING CHECKLIST\n`;
    content += `Destination: ${list.destination}, ${list.country}\n`;
    content += `Duration: ${list.duration} days\n`;
    content += `Season: ${list.season}\n\n`;

    categories.forEach((category) => {
      content += `${category.name}\n`;

      (category.items || []).forEach((item, index) => {
        const itemId = `${category.name}-${item.name}-${index}`;
        const checked = (list.checked_items || []).includes(itemId);

        content += `${checked ? "[✓]" : "[ ]"} ${item.name} - Quantity: ${item.quantity}\n`;

        if (item.reason) {
          content += `    ${item.reason}\n`;
        }
      });

      content += "\n";
    });

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Roamly-${list.destination}-Packing-Checklist.txt`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // Generate and automatically save a new checklist
  const generateChecklist = async () => {
    if (
      !destination.trim() ||
      !country.trim() ||
      Number(days) < 1 ||
      Number(days) > 365
    ) {
      setError("Please enter valid trip details.");
      return;
    }

    setLoading(true);
    setError("");
    setSaveMessage("");
    setItems([]);
    setCheckedItems([]);
    setChecklistId(null);

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/itinerary/packing-checklist`,
        {
          destination: destination.trim(),
          country: country.trim(),
          days: Number(days),
          season: season
        }
      );

      const categories = response.data.categories || [];

      if (!categories.length) {
        setError("No packing items were generated. Please try again.");
        return;
      }

      setItems(categories);
      setSaving(true);

      try {
        const saveResponse = await axios.post(
          `${API_URL}/save`,
          {
            destination: destination.trim(),
            country: country.trim(),
            duration: Number(days),
            season: season,
            categories: categories,
            checked_items: []
          },
          {
            headers: getHeaders()
          }
        );

        const savedId = saveResponse.data.data?.[0]?.id;

        if (!savedId) {
          throw new Error(
            "Checklist was generated, but its saved ID was not returned."
          );
        }

        setChecklistId(savedId);
        setSaveMessage("✓ Your packing checklist has been saved successfully!");
      } catch (saveError) {
        console.error("Checklist save error:", saveError);

        setSaveMessage(
          "⚠ Checklist generated, but automatic saving failed."
        );
      } finally {
        setSaving(false);
      }
    } catch (err) {
      console.error("Packing checklist error:", err);

      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to generate your packing checklist. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Update checkbox progress in the database
  const toggleItem = async (itemId) => {
    const updatedCheckedItems = checkedItems.includes(itemId)
      ? checkedItems.filter((value) => value !== itemId)
      : [...checkedItems, itemId];

    setCheckedItems(updatedCheckedItems);

    if (!checklistId) return;

    setSaveMessage("Saving your packing progress...");

    try {
      await axios.put(
        `${API_URL}/update/${checklistId}`,
        {
          destination: destination.trim(),
          country: country.trim(),
          duration: Number(days),
          season: season,
          categories: items,
          checked_items: updatedCheckedItems
        },
        {
          headers: getHeaders()
        }
      );

      setSaveMessage("✓ Packing progress saved!");
    } catch (err) {
      console.error("Progress update error:", err);

      setSaveMessage("⚠ Unable to save progress. Please try again.");
    }
  };

  const totalItems = items.reduce(
    (total, category) => total + (category.items || []).length,
    0
  );

  const progress =
    totalItems === 0
      ? 0
      : Math.round((checkedItems.length / totalItems) * 100);

  return (
    <div className="packing-page">

      <button className="packing-back-btn" onClick={onBack}>
        ← Back
      </button>

      <div className="packing-hero">
        <span>✦ YOUR SMART TRAVEL ASSISTANT</span>

        <h1>Pack Smart. Travel Light.</h1>

        <p>
          Your AI-powered packing assistant creates a personalized
          checklist based on your destination, trip duration and season.
        </p>
      </div>

      {/* Saved packing lists */}
      <div className="packing-form" style={{ marginBottom: "24px" }}>
        <h2>My Saved Packing Lists ♡</h2>

        <p>
          Revisit your previous checklists and continue where you left off.
        </p>

        <button
          className="packing-generate-btn"
          onClick={showSavedLists ? () => setShowSavedLists(false) : fetchSavedLists}
          disabled={loadingSaved}
        >
          {loadingSaved
            ? "Loading Your Checklists..."
            : showSavedLists
              ? "Hide Saved Checklists"
              : "♡ View My Saved Packing Lists"}
        </button>

        {showSavedLists && (
          <div style={{ marginTop: "22px" }}>

            {savedLists.length === 0 ? (
              <p style={{ textAlign: "center", color: "#8068bd" }}>
                No saved packing lists yet. Generate your first checklist!
              </p>
            ) : (
              savedLists.map((list) => {
                const total = (list.categories || []).reduce(
                  (sum, category) => sum + (category.items || []).length,
                  0
                );

                const packed = (list.checked_items || []).length;

                return (
                  <div
                    key={list.id}
                    style={{
                      padding: "18px",
                      marginBottom: "14px",
                      border: "1px solid #e6ddf5",
                      borderRadius: "14px",
                      background: "#faf8ff"
                    }}
                  >
                    <h3 style={{ color: "#8068bd" }}>
                      ✈ {list.destination}, {list.country}
                    </h3>

                    <p>
                      {list.duration} days · {list.season} · {packed}/{total} items packed
                    </p>

                    <p style={{ fontSize: "13px", color: "#777" }}>
                      Saved on: {list.created_at
                        ? new Date(list.created_at).toLocaleDateString()
                        : "Date unavailable"}
                    </p>

                    <div style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "10px",
                      marginTop: "12px"
                    }}>
                      <button
                        className="packing-generate-btn"
                        onClick={() => openSavedChecklist(list)}
                      >
                        Open Checklist
                      </button>

                      <button
                        className="packing-generate-btn"
                        onClick={() => downloadChecklist(list)}
                      >
                        ↓ Download
                      </button>

                      <button
                        className="packing-generate-btn"
                        onClick={() => deleteSavedChecklist(list.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      <div className="packing-form">

        <h2>Plan Your Packing</h2>

        <label>Destination</label>
        <input
          type="text"
          placeholder="e.g. Manali"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
        />

        <label>Country</label>
        <input
          type="text"
          placeholder="e.g. India"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
        />

        <label>Trip Duration (Days)</label>
        <input
          type="number"
          min="1"
          max="365"
          value={days}
          onChange={(e) => setDays(e.target.value)}
        />

        <label>Weather / Season</label>
        <select
          value={season}
          onChange={(e) => setSeason(e.target.value)}
        >
          <option value="Normal">Normal / Warm</option>
          <option value="Cold">Cold</option>
          <option value="Rainy">Rainy</option>
        </select>

        <button
          className="packing-generate-btn"
          onClick={generateChecklist}
          disabled={
            loading ||
            !destination.trim() ||
            !country.trim() ||
            Number(days) < 1 ||
            Number(days) > 365
          }
        >
          {loading
            ? "✨ Creating Your Packing List..."
            : "✨ Generate AI Packing Checklist"}
        </button>

        {error && (
          <p className="packing-error">{error}</p>
        )}

      </div>

      {loading && (
        <div className="packing-results">
          <p style={{ textAlign: "center", color: "#8068bd" }}>
            ✨ Gemini is preparing your personalized packing checklist...
          </p>
        </div>
      )}

      {items.length > 0 && (
        <div className="packing-results">

          <div className="packing-progress">

            <div>
              <h2>Your Packing Progress</h2>

              <p>
                {checkedItems.length} of {totalItems} items packed
              </p>
            </div>

            <strong>{progress}%</strong>

            <div className="packing-progress-track">
              <div style={{ width: `${progress}%` }} />
            </div>

          </div>

          {saveMessage && (
            <p
              style={{
                textAlign: "center",
                color: saveMessage.startsWith("⚠")
                  ? "#b7791f"
                  : "#8068bd",
                margin: "12px 0"
              }}
            >
              {saving ? "Saving checklist..." : saveMessage}
            </p>
          )}

          {items.map((category) => (
            <div className="packing-category" key={category.name}>

              <h3>{category.name}</h3>

              {category.items.map((item, index) => {
                const itemId = `${category.name}-${item.name}-${index}`;

                return (
                  <label
                    className="packing-item"
                    key={itemId}
                  >
                    <input
                      type="checkbox"
                      checked={checkedItems.includes(itemId)}
                      onChange={() => toggleItem(itemId)}
                    />

                    <div className="packing-item-details">

                      <span className={
                        checkedItems.includes(itemId)
                          ? "packing-item-checked"
                          : ""
                      }>
                        {item.name}
                      </span>

                      <small>
                        Quantity: {item.quantity}
                      </small>

                      {item.reason && (
                        <small className="packing-item-reason">
                          {item.reason}
                        </small>
                      )}

                    </div>

                  </label>
                );
              })}

            </div>
          ))}

          {progress === 100 && totalItems > 0 && (
            <p className="packing-complete">
              🎉 All packed! You're ready for your adventure.
            </p>
          )}

        </div>
      )}

    </div>
  );
}

export default PackingChecklist;
