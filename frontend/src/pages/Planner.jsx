
import { useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";

const interestsList = [
  "Food",
  "Sightseeing",
  "Culture",
  "Adventure",
  "Nature",
  "Shopping",
  "History",
  "Photography"
];

function Planner({ onBack }) {
  const [form, setForm] = useState({
    destination: "",
    country: "India",
    days: 2,
    travelers: 1,
    budget: "Modest",
    interests: ["Food", "Sightseeing", "Culture"],
    notes: ""
  });

  const [itinerary, setItinerary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateField = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleInterest = (interest) => {
    setForm((previous) => ({
      ...previous,
      interests: previous.interests.includes(interest)
        ? previous.interests.filter((item) => item !== interest)
        : [...previous.interests, interest]
    }));
  };

  const generateItinerary = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setItinerary(null);

    try {
      const response = await axios.post(
        "http://127.0.0.1:8000/api/itinerary/generate",
        {
          ...form,
          days: Number(form.days),
          travelers: Number(form.travelers)
        }
      );

      setItinerary(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to generate your itinerary. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar onHome={onBack} />

      <main className="planner-container">
        <button className="interest-chip" onClick={onBack}>
          ← Back to Home
        </button>

        <div className="planner-heading">
          <span className="eyebrow">YOUR NEXT ADVENTURE STARTS HERE</span>
          <h1>Let's plan your getaway.</h1>
          <p>Tell us what you love. We'll create a journey around you.</p>
        </div>

        <form className="planner-card" onSubmit={generateItinerary}>
          <div className="form-grid">
            <div className="form-group">
              <label>Where do you want to go?</label>
              <input
                name="destination"
                placeholder="e.g. Jaipur"
                value={form.destination}
                onChange={updateField}
                required
              />
            </div>

            <div className="form-group">
              <label>Country</label>
              <input
                name="country"
                value={form.country}
                onChange={updateField}
                required
              />
            </div>

            <div className="form-group">
              <label>Duration (days)</label>
              <input
                type="number"
                name="days"
                min="1"
                max="14"
                value={form.days}
                onChange={updateField}
                required
              />
            </div>

            <div className="form-group">
              <label>Number of travellers</label>
              <input
                type="number"
                name="travelers"
                min="1"
                value={form.travelers}
                onChange={updateField}
                required
              />
            </div>

            <div className="form-group">
              <label>Your budget</label>
              <select
                name="budget"
                value={form.budget}
                onChange={updateField}
              >
                <option value="Budget">Budget</option>
                <option value="Modest">Modest</option>
                <option value="Comfortable">Comfortable</option>
                <option value="Luxury">Luxury</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>What are you interested in?</label>
            <div className="interest-options">
              {interestsList.map((interest) => (
                <button
                  type="button"
                  key={interest}
                  className={`interest-chip ${
                    form.interests.includes(interest) ? "selected" : ""
                  }`}
                  onClick={() => toggleInterest(interest)}
                >
                  {interest}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Anything else we should know?</label>
            <textarea
              name="notes"
              placeholder="Tell us about your travel preferences, pace, safety needs or special requirements..."
              value={form.notes}
              onChange={updateField}
            />
          </div>

          <button
            className="primary-btn generate-btn"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "✨ Creating your itinerary..."
              : "✨ Generate My Itinerary"}
          </button>
        </form>

        {error && <div className="error-message">{String(error)}</div>}

        {loading && (
          <p className="loading-message">
            ✨ Our AI travel planner is creating your personalized journey...
          </p>
        )}

        {itinerary && (
          <section className="result-section">
            <div className="result-card">
              <span className="eyebrow">YOUR PERSONALIZED GETAWAY</span>
              <h2>{itinerary.destination}</h2>
              <p>{itinerary.overview}</p>
            </div>

            <div className="budget-box">
              <strong>Estimated total budget</strong>
              <p>{itinerary.total_estimated_budget}</p>
            </div>

            {itinerary.itinerary.map((day) => (
              <div className="day-card" key={day.day}>
                <h3>Day {day.day}: {day.title}</h3>

                <h4>Things to do</h4>
                <ul>
                  {day.activities.map((activity, index) => (
                    <li key={index}>{activity}</li>
                  ))}
                </ul>

                <h4>Food suggestions</h4>
                <ul>
                  {day.food_suggestions.map((food, index) => (
                    <li key={index}>{food}</li>
                  ))}
                </ul>

                <p>
                  <strong>Estimated cost:</strong> {day.estimated_cost}
                </p>
              </div>
            ))}

            <div className="result-card">
              <h2>Travel Tips</h2>
              <ul>
                {itinerary.travel_tips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
    </>
  );
}

export default Planner;
